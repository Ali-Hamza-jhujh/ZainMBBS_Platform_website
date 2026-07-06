const cron = require('node-cron');
const prisma = require('../lib/prisma');
const User = require('../models/User');
const Survey = require('../models/Survey');
const { sendBulkEmails } = require('../utils/emailService');
const { createBulkNotifications } = require('../utils/notificationService');
const {
  getMonthYear,
  getLastDayOfMonth,
  DEFAULT_SURVEY_QUESTIONS
} = require('../utils/defaultSurveyQuestions');
const {
  buildInitialSurveyEmail,
  buildFollowUpSurveyEmail
} = require('../utils/surveyEmailTemplates');

const REMINDER_INTERVAL_DAYS = 5;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:3000';

const getOrCreateSettings = async () => {
  let settings = await prisma.surveySettings.findUnique({ where: { id: 'default' } });
  if (!settings) {
    settings = await prisma.surveySettings.create({
      data: { id: 'default', autoMonthly: true, defaultPublishDay: 1 }
    });
  }
  return settings;
};

const getOrCreateMonthlyConfig = async (month, year, settings) => {
  let config = await prisma.surveyConfig.findUnique({
    where: { month_year: { month, year } }
  });

  const today = new Date().getDate();
  const shouldAutoPublish =
    settings.autoMonthly && today >= settings.defaultPublishDay && !config;

  if (shouldAutoPublish) {
    config = await prisma.surveyConfig.create({
      data: {
        month,
        year,
        publishDay: settings.defaultPublishDay,
        isPublished: true,
        publishedAt: new Date(),
        autoCreated: true,
        title: `${month} ${year} Student Feedback Survey`,
        welcomeMessage:
          'Share how MedPrep Pakistan is helping your MDCAT/MBBS preparation. Your feedback improves notes, books, and quizzes for everyone.'
      }
    });
    console.log(`📋 Auto-published survey for ${month} ${year}`);
  }

  return config;
};

const getDaysLeftInMonth = (month, year) => {
  const now = new Date();
  const lastDay = getLastDayOfMonth(year, month);
  return Math.max(0, lastDay - now.getDate());
};

const getNonSubmitters = async (month, year) => {
  const students = await User.find({
    role: { $in: ['mdcat', 'mbbs'] },
    isVerified: true
  })
    .select('name email')
    .sort({ createdAt: 1 });

  const submitted = await Survey.find({ month, year });
  const submittedIds = new Set(
    submitted.map((s) => String(s.userId?.toString?.() || s.userId || ''))
  );

  return students.filter((s) => !submittedIds.has(s._id.toString()));
};

const logReminder = async (userIds, month, year, reminderType) => {
  if (userIds.length === 0) return;
  await prisma.surveyReminderLog.createMany({
    data: userIds.map((userId) => ({
      userId,
      month,
      year,
      reminderType
    }))
  });
};

const getLastReminder = async (userId, month, year) =>
  prisma.surveyReminderLog.findFirst({
    where: { userId, month, year },
    orderBy: { sentAt: 'desc' }
  });

const sendInitialReminders = async (config, month, year, recipients) => {
  if (recipients.length === 0) return;

  const subject = `📋 ${config.title} — Your feedback is needed`;
  const htmlTemplate = (recipient) =>
    buildInitialSurveyEmail({ recipient, config, month, year });

  await sendBulkEmails(recipients, subject, htmlTemplate);
  await logReminder(
    recipients.map((r) => r._id.toString()),
    month,
    year,
    'initial'
  );

  await createBulkNotifications(
    recipients.map((r) => r._id),
    {
      subject,
      preview: `The ${month} survey is live on MedPrep Pakistan. Tap to complete it in about 2 minutes.`,
      type: 'survey_reminder',
      link: `${CLIENT_URL}/survey`,
      mailtoSubject: subject
    }
  );

  console.log(`   ✅ Initial survey emails sent to ${recipients.length} students`);
};

const sendFollowUpReminders = async (config, month, year, recipients, daysLeft) => {
  if (recipients.length === 0) return;

  const subject = `⏰ Reminder: Complete your ${month} survey on MedPrep Pakistan`;
  const htmlTemplate = (recipient) =>
    buildFollowUpSurveyEmail({ recipient, config, month, year, daysLeft });

  await sendBulkEmails(recipients, subject, htmlTemplate);
  await logReminder(
    recipients.map((r) => r._id.toString()),
    month,
    year,
    'followup'
  );

  await createBulkNotifications(
    recipients.map((r) => r._id),
    {
      subject,
      preview: `Your ${month} survey is still waiting. ${daysLeft} day(s) left this month.`,
      type: 'survey_reminder',
      link: `${CLIENT_URL}/survey`,
      mailtoSubject: subject
    }
  );

  console.log(`   ✅ Follow-up survey emails sent to ${recipients.length} students`);
};

const runSurveyReminders = async () => {
  const { month, year } = getMonthYear();
  const settings = await getOrCreateSettings();
  const config = await getOrCreateMonthlyConfig(month, year, settings);

  if (!config || !config.isPublished) {
    console.log('📋 Survey not published for this month — skipping reminders');
    return { skipped: true };
  }

  const daysLeft = getDaysLeftInMonth(month, year);
  if (daysLeft <= 0) {
    console.log('📋 Month ended — no more survey reminders');
    return { skipped: true };
  }

  const today = new Date().getDate();
  if (today < config.publishDay) {
    console.log('📋 Survey publish day not reached yet');
    return { skipped: true };
  }

  const nonSubmitters = await getNonSubmitters(month, year);
  if (nonSubmitters.length === 0) {
    console.log('📋 All students have submitted — no reminders needed');
    return { skipped: true };
  }

  const initialCandidates = [];
  const followUpCandidates = [];
  const now = Date.now();

  for (const student of nonSubmitters) {
    const last = await getLastReminder(student._id.toString(), month, year);
    if (!last) {
      initialCandidates.push(student);
      continue;
    }

    const daysSince = (now - new Date(last.sentAt).getTime()) / (1000 * 60 * 60 * 24);
    if (daysSince >= REMINDER_INTERVAL_DAYS) {
      followUpCandidates.push(student);
    }
  }

  if (initialCandidates.length > 0) {
    await sendInitialReminders(config, month, year, initialCandidates);
  }

  if (followUpCandidates.length > 0) {
    await sendFollowUpReminders(config, month, year, followUpCandidates, daysLeft);
  }

  return {
    initial: initialCandidates.length,
    followup: followUpCandidates.length
  };
};

const scheduleSurveyReminders = () => {
  cron.schedule('0 9 * * *', async () => {
    console.log('\n📋 Running survey reminder cron job...');
    try {
      await runSurveyReminders();
      console.log('✅ Survey reminder cron completed\n');
    } catch (error) {
      console.error('❌ Survey reminder cron error:', error);
    }
  });

  console.log('✅ Survey reminder cron scheduled (runs daily at 9:00 AM)');
};

module.exports = {
  scheduleSurveyReminders,
  runSurveyReminders,
  getOrCreateSettings,
  DEFAULT_SURVEY_QUESTIONS
};
