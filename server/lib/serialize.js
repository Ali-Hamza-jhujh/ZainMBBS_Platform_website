const crypto = require('crypto');

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date);

const toMongoId = (record) => {
  if (!record || typeof record !== 'object') {
    return record;
  }

  const mapped = { ...record };

  if (mapped.id !== undefined) {
    mapped._id = mapped.id;
    delete mapped.id;
  }

  const relationMap = {
    uploadedById: 'uploadedBy',
    subjectRefId: 'subjectRef',
    createdById: 'createdBy',
    userId: 'user',
    quizId: 'quiz',
    publishedBy: 'publisher'
  };

  Object.entries(relationMap).forEach(([foreignKey, relationKey]) => {
    if (mapped[foreignKey] !== undefined && mapped[relationKey] === undefined) {
      mapped[relationKey] = mapped[foreignKey];
    }
    delete mapped[foreignKey];
  });

  return mapped;
};

const toMongoDoc = (record) => {
  if (record === null || record === undefined) {
    return record;
  }

  if (Array.isArray(record)) {
    return record.map((item) => toMongoDoc(item));
  }

  if (!isPlainObject(record)) {
    return record;
  }

  const mapped = toMongoId(record);

  Object.keys(mapped).forEach((key) => {
    const value = mapped[key];
    if (Array.isArray(value)) {
      mapped[key] = value.map((item) => toMongoDoc(item));
    } else if (isPlainObject(value)) {
      mapped[key] = toMongoDoc(value);
    }
  });

  return mapped;
};

const toMongoDocs = (records) => (records || []).map((record) => toMongoDoc(record));

const isValidId = (value) =>
  typeof value === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

const stripQuizAnswers = (questions) =>
  (questions || []).map(({ correctAnswerIndex, explanation, ...rest }) => rest);

const assignQuestionIds = (questions) =>
  (questions || []).map((question) => ({
    _id: question._id || crypto.randomUUID(),
    questionText: question.questionText,
    options: question.options,
    correctAnswerIndex: question.correctAnswerIndex,
    explanation: question.explanation || ''
  }));

const computeQuizMarks = (questions) => {
  const totalMarks = questions.length;
  return {
    totalMarks,
    passingMarks: Math.ceil(totalMarks * 0.4)
  };
};

module.exports = {
  toMongoDoc,
  toMongoDocs,
  isValidId,
  stripQuizAnswers,
  assignQuestionIds,
  computeQuizMarks
};
