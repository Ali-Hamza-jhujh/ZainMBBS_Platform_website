const prisma = require('../lib/prisma');
const { toMongoDoc, toMongoDocs } = require('../lib/serialize');
const { buildWhereFromFilter, buildOrderBy } = require('../lib/queryHelpers');

const SATISFACTION_TO_DB = {
  'Very satisfied': 'Very_satisfied',
  Satisfied: 'Satisfied',
  Neutral: 'Neutral',
  Unsatisfied: 'Unsatisfied'
};

const SATISFACTION_FROM_DB = {
  Very_satisfied: 'Very satisfied',
  Satisfied: 'Satisfied',
  Neutral: 'Neutral',
  Unsatisfied: 'Unsatisfied'
};

const mapSurveyFromDb = (survey) => {
  const mapped = toMongoDoc(survey);
  if (mapped.satisfaction) {
    mapped.satisfaction = SATISFACTION_FROM_DB[mapped.satisfaction] || mapped.satisfaction;
  }
  if (mapped.user) {
    mapped.userId = toMongoDoc(mapped.user);
    delete mapped.user;
  }
  return mapped;
};

const getMonthYear = (date = new Date()) => ({
  month: date.toLocaleString('default', { month: 'long' }),
  year: date.getFullYear()
});

class SurveyDocument {
  constructor(data) {
    Object.assign(this, data);
  }

  async deleteOne() {
    await prisma.survey.delete({ where: { id: this.id || this._id } });
  }
}

class SurveyQuery {
  constructor(filter = {}, { single = false } = {}) {
    this.filter = filter;
    this.single = single;
    this.populateSpec = [];
    this.sortSpec = null;
    this.leanResult = false;
  }

  populate(path, fields) {
    this.populateSpec.push(fields ? `${path} ${fields}` : path);
    return this;
  }

  sort(spec) {
    this.sortSpec = spec;
    return this;
  }

  lean() {
    this.leanResult = true;
    return this;
  }

  async exec() {
    const where = buildWhereFromFilter(this.filter);
    const include = this.populateSpec.some((spec) => spec.startsWith('userId'))
      ? {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
              mbbsYear: true
            }
          }
        }
      : undefined;

    const surveys = this.single
      ? [await prisma.survey.findFirst({ where, include })].filter(Boolean)
      : await prisma.survey.findMany({
          where,
          include,
          orderBy: buildOrderBy(this.sortSpec || { submittedAt: 'desc' })
        });

    const docs = surveys.map(mapSurveyFromDb).map((survey) => ({
      ...survey,
      userId: survey.userId || survey.user
    }));

    const mappedDocs = this.leanResult ? docs : docs.map((doc) => new SurveyDocument(doc));
    return this.single ? mappedDocs[0] || null : mappedDocs;
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }
}

const aggregateSurveysWithUsers = async () => {
  const surveys = await prisma.survey.findMany({
    include: {
      user: {
        select: {
          id: true,
          role: true,
          mbbsYear: true
        }
      }
    }
  });

  return surveys.map((survey) => ({
    ...mapSurveyFromDb(survey),
    user: toMongoDoc(survey.user)
  }));
};

const Survey = {
  find(filter = {}) {
    return new SurveyQuery(filter);
  },

  findOne(filter = {}) {
    return new SurveyQuery(filter, { single: true });
  },

  findById(id) {
    return new SurveyQuery({ id }, { single: true });
  },

  async create(data) {
    const submittedAt = data.submittedAt ? new Date(data.submittedAt) : new Date();
    const { month, year } = getMonthYear(submittedAt);

    const survey = await prisma.survey.create({
      data: {
        userId: data.userId,
        satisfaction: SATISFACTION_TO_DB[data.satisfaction],
        subjectFeedback: data.subjectFeedback || [],
        suggestions: data.suggestions || null,
        rating: data.rating ?? null,
        wouldRecommend: data.wouldRecommend ?? null,
        submittedAt,
        month: data.month || month,
        year: data.year || year
      }
    });

    return new SurveyDocument(mapSurveyFromDb(survey));
  },

  async countDocuments(filter = {}) {
    return prisma.survey.count({ where: buildWhereFromFilter(filter) });
  },

  async aggregate(pipeline = []) {
    if (pipeline.some((stage) => stage.$lookup)) {
      const surveysWithUsers = await aggregateSurveysWithUsers();

      if (pipeline.some((stage) => stage.$match?.['user.role'] === 'mbbs')) {
        const grouped = {};
        surveysWithUsers
          .filter((survey) => survey.user?.role === 'mbbs')
          .forEach((survey) => {
            const year = survey.user.mbbsYear;
            grouped[year] = (grouped[year] || 0) + 1;
          });
        return Object.entries(grouped)
          .map(([year, count]) => ({ _id: Number(year), count }))
          .sort((a, b) => a._id - b._id);
      }

      const grouped = {};
      surveysWithUsers.forEach((survey) => {
        const role = survey.user?.role;
        if (role) {
          grouped[role] = (grouped[role] || 0) + 1;
        }
      });
      return Object.entries(grouped).map(([_id, count]) => ({ _id, count }));
    }

    if (pipeline.some((stage) => stage.$unwind === '$subjectFeedback')) {
      const surveys = await prisma.survey.findMany({ select: { subjectFeedback: true } });
      const counts = {};
      surveys.forEach((survey) => {
        (survey.subjectFeedback || []).forEach((subject) => {
          counts[subject] = (counts[subject] || 0) + 1;
        });
      });
      return Object.entries(counts)
        .map(([_id, count]) => ({ _id, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);
    }

    if (pipeline.some((stage) => stage.$group?.avgRating)) {
      const surveys = await prisma.survey.findMany({
        where: { rating: { not: null } },
        select: { rating: true }
      });
      const totalRatings = surveys.length;
      const avgRating =
        totalRatings > 0
          ? surveys.reduce((sum, survey) => sum + survey.rating, 0) / totalRatings
          : 0;
      return [{ _id: null, avgRating, totalRatings }];
    }

    if (pipeline.some((stage) => stage.$group?._id?.month)) {
      const surveys = await prisma.survey.groupBy({
        by: ['month', 'year'],
        _count: { _all: true },
        orderBy: [{ year: 'desc' }, { month: 'desc' }],
        take: 12
      });
      return surveys.map((item) => ({
        _id: { month: item.month, year: item.year },
        count: item._count._all
      }));
    }

    const grouped = await prisma.survey.groupBy({
      by: ['satisfaction'],
      _count: { _all: true }
    });

    return grouped.map((item) => ({
      _id: SATISFACTION_FROM_DB[item.satisfaction] || item.satisfaction,
      count: item._count._all
    }));
  }
};

module.exports = Survey;
