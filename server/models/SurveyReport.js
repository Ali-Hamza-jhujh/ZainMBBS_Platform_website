const prisma = require('../lib/prisma');
const { toMongoDoc, toMongoDocs } = require('../lib/serialize');
const { buildWhereFromFilter, buildOrderBy } = require('../lib/queryHelpers');

class SurveyReportQuery {
  constructor(filter = {}, { single = false } = {}) {
    this.filter = filter;
    this.single = single;
    this.sortSpec = null;
    this.selectString = null;
    this.leanResult = false;
  }

  sort(spec) {
    this.sortSpec = spec;
    return this;
  }

  select(fields) {
    this.selectString = fields;
    return this;
  }

  lean() {
    this.leanResult = true;
    return this;
  }

  async exec() {
    const where = buildWhereFromFilter(this.filter);
    if (this.filter._id) {
      where.id = this.filter._id;
      delete where._id;
    }

    if (this.single) {
      const report = await prisma.surveyReport.findFirst({
        where,
        orderBy: buildOrderBy(this.sortSpec || { createdAt: 'desc' })
      });
      if (!report) {
        return null;
      }
      let doc = toMongoDoc(report);
      if (this.selectString?.includes('-publishedBy')) {
        const { publishedBy, ...rest } = doc;
        doc = rest;
      }
      return this.leanResult ? doc : doc;
    }

    const reports = await prisma.surveyReport.findMany({
      where,
      orderBy: buildOrderBy(this.sortSpec || { createdAt: 'desc' })
    });

    let docs = toMongoDocs(reports);
    if (this.selectString?.includes('-publishedBy')) {
      docs = docs.map(({ publishedBy, ...rest }) => rest);
    }

    return this.leanResult ? docs : docs;
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }
}

const SurveyReport = {
  find(filter = {}) {
    return new SurveyReportQuery(filter);
  },

  findOne(filter = {}) {
    return new SurveyReportQuery(filter, { single: true });
  },

  async findOneAndUpdate(filter, data, options = {}) {
    const where = buildWhereFromFilter(filter);
    const existing = await prisma.surveyReport.findFirst({ where });

    const payload = {
      month: data.month,
      year: data.year,
      title: data.title,
      summary: data.summary ?? '',
      stats: data.stats ?? {},
      isPublished: data.isPublished ?? false,
      publishedAt: data.publishedAt ?? null,
      publishedBy: data.publishedBy ?? null
    };

    if (existing) {
      const updated = await prisma.surveyReport.update({
        where: { id: existing.id },
        data: payload
      });
      return toMongoDoc(updated);
    }

    if (options.upsert) {
      const created = await prisma.surveyReport.create({ data: payload });
      return toMongoDoc(created);
    }

    return null;
  }
};

module.exports = SurveyReport;
