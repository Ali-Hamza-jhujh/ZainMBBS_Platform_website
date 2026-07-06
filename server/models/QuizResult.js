const prisma = require('../lib/prisma');
const { toMongoDoc, toMongoDocs } = require('../lib/serialize');
const { buildWhereFromFilter, buildOrderBy } = require('../lib/queryHelpers');
const { recalculateRanksForQuiz } = require('../utils/quizRankUtils');

const applyPopulate = async (result, populateSpec) => {
  const mapped = { ...result };

  for (const spec of populateSpec || []) {
    const [path, fields] = String(spec).split(' ');
    if (path === 'userId') {
      const select = fields
        ? Object.fromEntries(fields.split(',').map((field) => [field.trim(), true]))
        : undefined;
      const userId = result.userId || result.user;
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: select || { id: true, name: true, email: true, role: true, mbbsYear: true }
      });
      mapped.userId = user ? toMongoDoc(user) : userId;
      mapped.user = mapped.userId;
    }

    if (path === 'quizId') {
      const select = fields
        ? Object.fromEntries(fields.split(',').map((field) => [field.trim(), true]))
        : undefined;
      const quizId = result.quizId || result.quiz;
      const quiz = await prisma.quiz.findUnique({
        where: { id: typeof quizId === 'object' ? quizId._id || quizId.id : quizId },
        select: select || undefined
      });
      mapped.quizId = quiz ? toMongoDoc(quiz) : quizId;
      mapped.quiz = mapped.quizId;
    }
  }

  return mapped;
};

class QuizResultDocument {
  constructor(data) {
    Object.assign(this, data);
  }

  async populate(path, fields) {
    const spec = fields ? `${path} ${fields}` : path;
    const populated = await applyPopulate(this, [spec]);
    Object.assign(this, populated);
    return this;
  }

  async save() {
    const updated = await prisma.quizResult.update({
      where: { id: this.id || this._id },
      data: {
        score: this.score,
        correctAnswers: this.correctAnswers,
        wrongAnswers: this.wrongAnswers,
        unanswered: this.unanswered,
        answers: this.answers,
        totalTimeTaken: this.totalTimeTaken,
        isPassed: this.isPassed,
        rank: this.rank,
        percentile: this.percentile
      }
    });
    Object.assign(this, toMongoDoc(updated));
    return this;
  }

  async deleteOne() {
    const quizId = this.quizId?.id || this.quizId?._id || this.quizId;
    await prisma.quizResult.delete({ where: { id: this.id || this._id } });
    await recalculateRanksForQuiz(quizId);
  }
}

class QuizResultQuery {
  constructor(filter = {}, { single = false } = {}) {
    this.filter = filter;
    this.single = single;
    this.selectString = null;
    this.populateSpec = [];
    this.sortSpec = null;
    this.skipValue = 0;
    this.limitValue = undefined;
  }

  select(fields) {
    this.selectString = fields;
    return this;
  }

  populate(path, fields) {
    this.populateSpec.push(fields ? `${path} ${fields}` : path);
    return this;
  }

  sort(spec) {
    this.sortSpec = spec;
    return this;
  }

  skip(value) {
    this.skipValue = value;
    return this;
  }

  limit(value) {
    this.limitValue = value;
    return this;
  }

  async exec() {
    const where = buildWhereFromFilter(this.filter);
    const select = this.selectString === 'quizId' ? { quizId: true } : undefined;

    if (this.single && this.filter.id !== undefined && !this.filter.id) {
      return null;
    }

    if (this.single) {
      const result = await prisma.quizResult.findFirst({ where, select });
      if (!result) {
        return null;
      }
      let doc = toMongoDoc(result);
      if (this.populateSpec.length) {
        doc = await applyPopulate(doc, this.populateSpec);
      }
      return new QuizResultDocument(doc);
    }

    const results = await prisma.quizResult.findMany({
      where,
      select,
      orderBy: buildOrderBy(this.sortSpec || { submittedAt: 'desc' }),
      skip: this.skipValue,
      take: this.limitValue
    });

    let docs = toMongoDocs(results);
    if (this.populateSpec.length) {
      docs = await Promise.all(docs.map((result) => applyPopulate(result, this.populateSpec)));
    }
    return docs.map((doc) => new QuizResultDocument(doc));
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }
}

const QuizResult = {
  find(filter = {}) {
    return new QuizResultQuery(filter);
  },

  findOne(filter = {}) {
    return new QuizResultQuery(filter, { single: true });
  },

  findById(id) {
    return new QuizResultQuery({ id }, { single: true });
  },

  async create(data) {
    const result = await prisma.quizResult.create({
      data: {
        userId: data.userId,
        quizId: data.quizId,
        score: data.score,
        correctAnswers: data.correctAnswers,
        wrongAnswers: data.wrongAnswers,
        unanswered: data.unanswered ?? 0,
        answers: data.answers,
        totalTimeTaken: data.totalTimeTaken,
        isPassed: data.isPassed ?? false
      }
    });

    await recalculateRanksForQuiz(data.quizId);
    return new QuizResultDocument(toMongoDoc(result));
  },

  async countDocuments(filter = {}) {
    return prisma.quizResult.count({ where: buildWhereFromFilter(filter) });
  },

  async findByIdAndUpdate(id, update) {
    const result = await prisma.quizResult.update({
      where: { id },
      data: update
    });
    return toMongoDoc(result);
  }
};

module.exports = QuizResult;
