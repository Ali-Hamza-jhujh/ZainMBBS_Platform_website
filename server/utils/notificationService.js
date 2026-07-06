const Notification = require('../models/Notification');

const createNotification = async ({
  userId,
  subject,
  preview = '',
  type = 'general',
  link = '',
  mailtoSubject = ''
}) => {
  if (!userId || !subject) return null;
  try {
    return await Notification.create({
      userId,
      subject,
      preview,
      type,
      link,
      mailtoSubject: mailtoSubject || subject
    });
  } catch (err) {
    console.error('Create notification failed:', err.message);
    return null;
  }
};

const createBulkNotifications = async (userIds, payload) => {
  if (!userIds?.length) return;
  const docs = userIds.map((userId) => ({
    userId,
    subject: payload.subject,
    preview: payload.preview || '',
    type: payload.type || 'general',
    link: payload.link || '',
    mailtoSubject: payload.mailtoSubject || payload.subject
  }));
  try {
    await Notification.insertMany(docs, { ordered: false });
  } catch (err) {
    console.error('Bulk notification failed:', err.message);
  }
};

module.exports = { createNotification, createBulkNotifications };
