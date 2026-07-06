const User = require('../models/User');
const { sendBulkEmails } = require('./emailService');
const { createBulkNotifications } = require('./notificationService');

const getVerifiedRecipients = async ({ category, mbbsYear }) => {
  if (category === 'mdcat') {
    const users = await User.find({ role: 'mdcat', isVerified: true })
      .select('name email')
      .lean();
    return Array.isArray(users) ? users : users ? [users] : [];
  }

  if (category === 'mbbs') {
    const users = await User.find({
      role: 'mbbs',
      mbbsYear: parseInt(mbbsYear, 10),
      isVerified: true
    })
      .select('name email mbbsYear')
      .lean();
    return Array.isArray(users) ? users : users ? [users] : [];
  }

  return [];
};

const notifyUsersAboutContent = async ({
  recipients,
  subject,
  buildHtml,
  notification
}) => {
  if (!recipients.length) {
    return { sent: 0, failed: 0 };
  }

  const results = await sendBulkEmails(recipients, subject, buildHtml);
  const successEmails = new Set(results.filter((r) => r.success).map((r) => r.email));
  const notifiedUserIds = recipients
    .filter((r) => successEmails.has(r.email))
    .map((r) => r._id || r.id)
    .filter(Boolean);

  if (notifiedUserIds.length && notification) {
    await createBulkNotifications(notifiedUserIds, notification);
  }

  return {
    sent: results.filter((r) => r.success).length,
    failed: results.filter((r) => !r.success).length
  };
};

exports.notifyNewQuiz = async (quiz) => {
  try {
    const recipients = await getVerifiedRecipients({
      category: quiz.category,
      mbbsYear: quiz.mbbsYear
    });

    if (!recipients.length) {
      return;
    }

    const { buildNewQuizEmail } = require('./contentEmailTemplates');
    const subject = `🎯 New Quiz: ${quiz.title} — MedPrep Pakistan`;
    const quizId = quiz._id || quiz.id;
    const link = `${process.env.CLIENT_URL || 'http://localhost:3000'}/quiz/${quizId}`;

    await notifyUsersAboutContent({
      recipients,
      subject,
      buildHtml: (recipient) => buildNewQuizEmail({ recipient, quiz }),
      notification: {
        subject,
        preview: `${quiz.title} · ${quiz.subject} · Tap to view quiz`,
        type: 'quiz_reminder',
        link,
        mailtoSubject: subject
      }
    });
  } catch (err) {
    console.error('Notify new quiz failed:', err.message);
  }
};

exports.notifyNewBook = async (note) => {
  try {
    const recipients = await getVerifiedRecipients({
      category: note.category,
      mbbsYear: note.mbbsYear
    });

    if (!recipients.length) {
      return;
    }

    const { buildNewBookEmail } = require('./contentEmailTemplates');
    const subject = `📚 New Material: ${note.title} — MedPrep Pakistan`;
    const link =
      note.category === 'mbbs'
        ? `${process.env.CLIENT_URL || 'http://localhost:3000'}/mbbs/year/${note.mbbsYear}/subject/${encodeURIComponent(note.subject)}`
        : `${process.env.CLIENT_URL || 'http://localhost:3000'}/mdcat/subject/${encodeURIComponent(note.subject)}`;

    await notifyUsersAboutContent({
      recipients,
      subject,
      buildHtml: (recipient) => buildNewBookEmail({ recipient, note }),
      notification: {
        subject,
        preview: `${note.title} added to ${note.subject}. Tap to open library.`,
        type: 'general',
        link,
        mailtoSubject: subject
      }
    });
  } catch (err) {
    console.error('Notify new book failed:', err.message);
  }
};
