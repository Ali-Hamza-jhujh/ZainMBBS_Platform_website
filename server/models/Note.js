const prisma = require('../lib/prisma');
const { toMongoDoc, toMongoDocs } = require('../lib/serialize');
const { buildWhereFromFilter, buildOrderBy, buildTextSearch } = require('../lib/queryHelpers');

const buildNoteWhere = (filter = {}) => {
  const where = buildWhereFromFilter(filter);

  if (filter.$or) {
    where.OR = filter.$or.map((clause) => {
      if (clause.subjectRef) {
        return { subjectRefId: clause.subjectRef };
      }
      if (clause.title?.$regex) {
        return buildTextSearch(['title'], clause.title.$regex);
      }
      if (clause.subject?.$regex) {
        return { subject: { contains: clause.subject.$regex, mode: 'insensitive' } };
      }
      if (clause.description?.$regex) {
        return { description: { contains: clause.description.$regex, mode: 'insensitive' } };
      }
      return buildWhereFromFilter(clause);
    });
    delete where.$or;
  }

  if (filter.subjectRef) {
    where.subjectRefId = filter.subjectRef;
    delete where.subjectRef;
  }

  return where;
};

class NoteDocument {
  constructor(data) {
    Object.assign(this, data);
  }

  toObject() {
    return { ...this };
  }

  async save() {
    const updated = await prisma.note.update({
      where: { id: this.id || this._id },
      data: {
        views: this.views,
        downloads: this.downloads,
        title: this.title,
        description: this.description
      }
    });
    Object.assign(this, toMongoDoc(updated));
    return this;
  }

  async deleteOne() {
    await prisma.note.delete({ where: { id: this.id || this._id } });
  }
}

class NoteQuery {
  constructor(filter = {}, { single = false } = {}) {
    this.filter = filter;
    this.single = single;
    this.populateSpec = null;
    this.sortSpec = null;
    this.skipValue = 0;
    this.limitValue = undefined;
    this.leanResult = false;
  }

  populate(path, fields) {
    this.populateSpec = { path, fields };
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
    const where = buildNoteWhere(this.filter);
    const include = this.populateSpec
      ? {
          uploadedBy: {
            select: { id: true, name: true, email: true }
          }
        }
      : undefined;

    if (this.single && this.filter.id !== undefined && !this.filter.id) {
      return null;
    }

    if (this.single) {
      const note = await prisma.note.findFirst({ where, include });
      if (!note) {
        return null;
      }
      const doc = toMongoDoc(note);
      return this.leanResult ? doc : new NoteDocument(doc);
    }

    const notes = await prisma.note.findMany({
      where,
      include,
      orderBy: buildOrderBy(this.sortSpec || { createdAt: 'desc' }),
      skip: this.skipValue,
      take: this.limitValue
    });

    const docs = toMongoDocs(notes).map((note) => ({
      ...note,
      uploadedBy: note.uploadedBy || note.uploadedById
    }));

    return this.leanResult ? docs : docs.map((doc) => new NoteDocument(doc));
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }
}

const Note = {
  find(filter = {}) {
    return new NoteQuery(filter);
  },

  findById(id) {
    return new NoteQuery({ id }, { single: true });
  },

  async create(data) {
    const note = await prisma.note.create({
      data: {
        title: data.title,
        subject: data.subject,
        subjectRefId: data.subjectRef || data.subjectRefId || null,
        category: data.category,
        mbbsYear: data.mbbsYear ?? null,
        fileUrl: data.fileUrl,
        filePublicId: data.filePublicId,
        fileSize: data.fileSize ?? null,
        fileType: data.fileType || 'pdf',
        mimeType: data.mimeType || 'application/pdf',
        originalFileName: data.originalFileName || '',
        pageCount: data.pageCount ?? null,
        uploadedById: data.uploadedBy,
        description: data.description || null
      }
    });

    return new NoteDocument(toMongoDoc(note));
  },

  async countDocuments(filter = {}) {
    return prisma.note.count({ where: buildNoteWhere(filter) });
  },

  async distinct(field, filter = {}) {
    const notes = await prisma.note.findMany({
      where: buildNoteWhere(filter),
      select: { [field]: true },
      distinct: [field]
    });
    return notes.map((item) => item[field]).filter(Boolean);
  }
};

module.exports = Note;
