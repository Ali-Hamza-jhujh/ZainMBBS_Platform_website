const bcrypt = require('bcryptjs');
const prisma = require('../lib/prisma');
const { toMongoDoc, toMongoDocs } = require('../lib/serialize');
const { buildWhereFromFilter, buildOrderBy } = require('../lib/queryHelpers');

const DEFAULT_PUBLIC_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  mbbsYear: true,
  profilePicture: true,
  isVerified: true,
  createdAt: true
};

const parseSelect = (selectString) => {
  if (!selectString) {
    return { ...DEFAULT_PUBLIC_SELECT, password: false };
  }

  const includeSensitive = selectString.includes('+password') ||
    selectString.includes('+resetPasswordToken') ||
    selectString.includes('+resetPasswordExpire');

  if (includeSensitive) {
    return {
      id: true,
      name: true,
      email: true,
      password: true,
      role: true,
      mbbsYear: true,
      profilePicture: true,
      isVerified: true,
      verificationToken: true,
      resetPasswordToken: true,
      resetPasswordExpire: true,
      createdAt: true
    };
  }

  const excluded = selectString
    .replace(/^-/, '')
    .split(' ')
    .filter(Boolean);

  const select = { ...DEFAULT_PUBLIC_SELECT };
  excluded.forEach((field) => {
    delete select[field];
  });

  return select;
};

class UserDocument {
  constructor(data, { isNew = false } = {}) {
    Object.assign(this, data);
    this._isNew = isNew;
    this._modified = new Set();
  }

  markModified(field) {
    this._modified.add(field);
  }

  async save(options = {}) {
    const data = {};

    if (this.password !== undefined) {
      if (!String(this.password).startsWith('$2')) {
        data.password = await bcrypt.hash(this.password, 10);
      } else {
        data.password = this.password;
      }
    }

    [
      'name',
      'email',
      'role',
      'mbbsYear',
      'profilePicture',
      'isVerified',
      'verificationToken',
      'resetPasswordToken',
      'resetPasswordExpire'
    ].forEach((field) => {
      if (this[field] !== undefined || field.startsWith('reset') || field === 'verificationToken') {
        let value = this[field] ?? null;
        if (field === 'resetPasswordExpire' && value != null) {
          value = value instanceof Date ? value : new Date(Number(value));
        }
        data[field] = value;
      }
    });

    if (this._isNew) {
      const created = await prisma.user.create({
        data: {
          name: this.name,
          email: String(this.email).toLowerCase(),
          password: data.password || this.password,
          role: this.role,
          mbbsYear: this.mbbsYear ?? null,
          profilePicture: this.profilePicture || '',
          isVerified: this.isVerified ?? false,
          verificationToken: this.verificationToken ?? null
        }
      });
      Object.assign(this, toMongoDoc(created));
      this._isNew = false;
      return this;
    }

    const updated = await prisma.user.update({
      where: { id: this.id || this._id },
      data
    });

    Object.assign(this, toMongoDoc(updated));
    return this;
  }

  async comparePassword(candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
  }

  async deleteOne() {
    await prisma.user.delete({ where: { id: this.id || this._id } });
  }
}

class UserQuery {
  constructor(filter = {}, { single = false } = {}) {
    this.filter = filter;
    this.single = single;
    this.selectString = null;
    this.sortSpec = null;
    this.skipValue = 0;
    this.limitValue = undefined;
    this.leanResult = false;
  }

  select(fields) {
    this.selectString = fields;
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
    const select = parseSelect(this.selectString);

    if (this.single && this.filter.id !== undefined && !this.filter.id) {
      return null;
    }

    if (this.single) {
      const user = await prisma.user.findFirst({ where, select });
      if (!user) {
        return null;
      }
      const doc = toMongoDoc(user);
      return this.leanResult ? doc : new UserDocument(doc);
    }

    const users = await prisma.user.findMany({
      where,
      select,
      orderBy: buildOrderBy(this.sortSpec || { createdAt: 'desc' }),
      skip: this.skipValue,
      take: this.limitValue
    });
    const docs = toMongoDocs(users);
    return this.leanResult ? docs : docs.map((doc) => new UserDocument(doc));
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }
}

const User = {
  findOne(filter) {
    return new UserQuery(filter, { single: true });
  },

  findById(id) {
    return new UserQuery({ id }, { single: true });
  },

  find(filter = {}) {
    return new UserQuery(filter);
  },

  async create(data) {
    const doc = new UserDocument(
      {
        ...data,
        email: String(data.email).toLowerCase()
      },
      { isNew: true }
    );
    doc.markModified('password');
    await doc.save();
    return doc;
  },

  async countDocuments(filter = {}) {
    return prisma.user.count({ where: buildWhereFromFilter(filter) });
  }
};

module.exports = User;
