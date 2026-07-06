const prisma = require('../lib/prisma');
const { toMongoDoc, toMongoDocs, assignQuestionIds, computeQuizMarks, stripQuizAnswers } = require('../lib/serialize');
const { buildWhereFromFilter, buildOrderBy } = require('../lib/queryHelpers');

const applyPopulate = async (quiz, populateSpec) => {
  if (!populateSpec?.length) {
    return quiz;
  }

  const mapped = { ...quiz };

  if (populateSpec.some((spec) => String(spec).startsWith('createdBy'))) {
    const creator = await prisma.user.findUnique({
      where: { id: quiz.createdBy || quiz.createdById },
      select: { id: true, name: true, email: true }
    });
    mapped.createdBy = creator ? toMongoDoc(creator) : quiz.createdBy;
  }

  return mapped;
};

const applySelect = (quiz, selectString) => {
  if (!quiz) {
    return quiz;
  }

  if (selectString?.includes('-questions.correctAnswerIndex')) {
    return {
      ...quiz,
      questions: stripQuizAnswers(quiz.questions)
    };
  }

  return quiz;
};

class QuizDocument {
  constructor(data) {
    Object.assign(this, data);
  }

  toObject() {
    return { ...this };
  }

  async deleteOne() {
    await prisma.quiz.delete({ where: { id: this.id || this._id } });
  }
}

class QuizQuery {
  constructor(filter = {}, { single = false } = {}) {
    this.filter = filter;
    this.single = single;
    this.selectString = null;
    this.populateSpec = null;
    this.sortSpec = null;
    this.skipValue = 0;
    this.limitValue = undefined;
    this.leanResult = false;
  }

  select(fields) {
    this.selectString = fields;
    return this;
  }

  populate(...args) {
    this.populateSpec = args;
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

  lean() {
    this.leanResult = true;
    return this;
  }

  async exec() {
    const where = buildWhereFromFilter(this.filter);

    if (this.single && this.filter.id !== undefined && !this.filter.id) {
      return null;
    }

    if (this.single) {
      const quiz = await prisma.quiz.findFirst({ where });
      if (!quiz) {
        return null;
      }
      let doc = applySelect(toMongoDoc(quiz), this.selectString);
      doc = await applyPopulate(doc, this.populateSpec);
      return this.leanResult ? doc : new QuizDocument(doc);
    }

    const quizzes = await prisma.quiz.findMany({
      where,
      orderBy: buildOrderBy(this.sortSpec || { scheduledDate: 'asc' }),
      skip: this.skipValue,
      take: this.limitValue
    });

    let docs = toMongoDocs(quizzes).map((quiz) => applySelect(quiz, this.selectString));

    if (this.populateSpec) {
      docs = await Promise.all(docs.map((quiz) => applyPopulate(quiz, this.populateSpec)));
    }

    return this.leanResult ? docs : docs.map((doc) => new QuizDocument(doc));
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }
}

const Quiz = {
  find(filter = {}) {
    return new QuizQuery(filter);
  },

  findById(id) {
    return new QuizQuery({ id }, { single: true });
  },

  async create(data) {
    const questions = assignQuestionIds(data.questions);
    const marks = computeQuizMarks(questions);

    const quiz = await prisma.quiz.create({
      data: {
        title: data.title,
        subject: data.subject,
        category: data.category,
        mbbsYear: data.mbbsYear ?? null,
        questions,
        scheduledDate: new Date(data.scheduledDate),
        durationMinutes: data.durationMinutes,
        instructions: data.instructions || null,
        createdById: data.createdBy,
        totalMarks: marks.totalMarks,
        passingMarks: marks.passingMarks
      }
    });

    return new QuizDocument(toMongoDoc(quiz));
  },

  async countDocuments(filter = {}) {
    return prisma.quiz.count({ where: buildWhereFromFilter(filter) });
  },

  async findByIdAndUpdate(id, update) {
    const data = { ...update };

    if (data.scheduledDate !== undefined) {
      data.scheduledDate = new Date(data.scheduledDate);
    }

    if (data.questions !== undefined) {
      data.questions = assignQuestionIds(data.questions);
      const marks = computeQuizMarks(data.questions);
      data.totalMarks = marks.totalMarks;
      data.passingMarks = marks.passingMarks;
    }

    const quiz = await prisma.quiz.update({
      where: { id },
      data
    });
    return toMongoDoc(quiz);
  }
};

module.exports = Quiz;
