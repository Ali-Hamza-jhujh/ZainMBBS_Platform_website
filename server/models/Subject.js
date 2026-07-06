const prisma = require('../lib/prisma');
const { toMongoDoc, toMongoDocs } = require('../lib/serialize');
const { buildWhereFromFilter, buildOrderBy } = require('../lib/queryHelpers');

class SubjectQuery {
  constructor(filter = {}, { single = false } = {}) {
    this.filter = filter;
    this.single = single;
    this.sortSpec = null;
    this.leanResult = false;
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

    if (this.single) {
      const subject = await prisma.subject.findFirst({
        where,
        orderBy: buildOrderBy(this.sortSpec || { name: 'asc' })
      });
      const doc = subject ? toMongoDoc(subject) : null;
      return this.leanResult ? doc : doc;
    }

    const subjects = await prisma.subject.findMany({
      where,
      orderBy: buildOrderBy(this.sortSpec || { name: 'asc' })
    });
    const docs = toMongoDocs(subjects);
    return this.leanResult ? docs : docs;
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }
}

const Subject = {
  find(filter = {}) {
    return new SubjectQuery(filter);
  },

  async findById(id) {
    const subject = await prisma.subject.findUnique({ where: { id } });
    return subject ? toMongoDoc(subject) : null;
  },

  findOne(filter = {}) {
    return new SubjectQuery(filter, { single: true });
  },

  async create(data) {
    const subject = await prisma.subject.create({
      data: {
        name: data.name,
        category: data.category,
        mbbsYear: data.mbbsYear ?? null,
        createdBy: data.createdBy || null
      }
    });
    return toMongoDoc(subject);
  },

  async findOneAndUpdate(filter, data, options = {}) {
    const where = buildWhereFromFilter(filter);
    const existing = await prisma.subject.findFirst({ where });

    if (existing) {
      const updated = await prisma.subject.update({
        where: { id: existing.id },
        data: {
          name: data.name ?? existing.name,
          category: data.category ?? existing.category,
          mbbsYear: data.mbbsYear ?? existing.mbbsYear,
          createdBy: data.createdBy ?? existing.createdBy
        }
      });
      return toMongoDoc(updated);
    }

    if (options.upsert) {
      const created = await prisma.subject.create({
        data: {
          name: data.name,
          category: data.category,
          mbbsYear: data.mbbsYear ?? null,
          createdBy: data.createdBy || null
        }
      });
      return toMongoDoc(created);
    }

    return null;
  }
};

module.exports = Subject;
