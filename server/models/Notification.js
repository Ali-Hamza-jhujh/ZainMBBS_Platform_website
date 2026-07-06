const prisma = require('../lib/prisma');
const { toMongoDoc, toMongoDocs } = require('../lib/serialize');
const { buildWhereFromFilter, buildOrderBy } = require('../lib/queryHelpers');

class NotificationDocument {
  constructor(data) {
    Object.assign(this, data);
  }

  async save() {
    const updated = await prisma.notification.update({
      where: { id: this.id || this._id },
      data: { isRead: this.isRead }
    });
    Object.assign(this, toMongoDoc(updated));
    return this;
  }
}

class NotificationQuery {
  constructor(filter = {}, { single = false } = {}) {
    this.filter = filter;
    this.single = single;
    this.sortSpec = null;
    this.limitValue = undefined;
    this.leanResult = false;
  }

  sort(spec) {
    this.sortSpec = spec;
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
    if (this.filter._id) {
      where.id = this.filter._id;
      delete where._id;
    }

    if (this.single) {
      const notification = await prisma.notification.findFirst({ where });
      if (!notification) {
        return null;
      }
      const doc = toMongoDoc(notification);
      return this.leanResult ? doc : new NotificationDocument(doc);
    }

    const notifications = await prisma.notification.findMany({
      where,
      orderBy: buildOrderBy(this.sortSpec || { createdAt: 'desc' }),
      take: this.limitValue
    });
    const docs = toMongoDocs(notifications);
    return this.leanResult ? docs : docs.map((doc) => new NotificationDocument(doc));
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }
}

const Notification = {
  find(filter = {}) {
    return new NotificationQuery(filter);
  },

  findOne(filter = {}) {
    return new NotificationQuery(filter, { single: true });
  },

  async create(data) {
    const notification = await prisma.notification.create({
      data: {
        userId: data.userId,
        subject: data.subject,
        preview: data.preview || '',
        type: data.type || 'general',
        link: data.link || '',
        mailtoSubject: data.mailtoSubject || ''
      }
    });
    return new NotificationDocument(toMongoDoc(notification));
  },

  async insertMany(docs, options = {}) {
    try {
      const created = await prisma.notification.createMany({
        data: docs.map((doc) => ({
          userId: doc.userId,
          subject: doc.subject,
          preview: doc.preview || '',
          type: doc.type || 'general',
          link: doc.link || '',
          mailtoSubject: doc.mailtoSubject || ''
        })),
        skipDuplicates: options.ordered === false
      });
      return created;
    } catch (error) {
      if (options.ordered === false) {
        return { count: 0 };
      }
      throw error;
    }
  },

  async countDocuments(filter = {}) {
    return prisma.notification.count({ where: buildWhereFromFilter(filter) });
  },

  async updateMany(filter, update) {
    return prisma.notification.updateMany({
      where: buildWhereFromFilter(filter),
      data: update
    });
  }
};

module.exports = Notification;
