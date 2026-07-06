const { getLastDayOfMonth } = require('./defaultSurveyQuestions');

const SITE_NAME = 'MedPrep Pakistan';
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:3000';

const baseStyles = `
  body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.65; color: #1f2937; margin: 0; background: #f3f4f6; }
  .wrap { max-width: 620px; margin: 0 auto; padding: 24px 16px; }
  .card { background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 40px rgba(24, 95, 165, 0.12); }
  .header { background: linear-gradient(135deg, #185FA5 0%, #534AB7 55%, #7c3aed 100%); color: #fff; padding: 36px 28px; text-align: center; }
  .header h1 { margin: 0; font-size: 26px; font-weight: 700; letter-spacing: -0.02em; }
  .header p { margin: 10px 0 0; opacity: 0.92; font-size: 15px; }
  .badge { display: inline-block; background: rgba(255,255,255,0.18); padding: 6px 14px; border-radius: 999px; font-size: 12px; font-weight: 600; margin-bottom: 12px; }
  .body { padding: 32px 28px; }
  .highlight { background: linear-gradient(135deg, #eff6ff 0%, #f5f3ff 100%); border: 1px solid #dbeafe; border-radius: 12px; padding: 20px; margin: 22px 0; }
  .highlight h3 { margin: 0 0 8px; color: #185FA5; font-size: 16px; }
  .detail { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #e5e7eb; font-size: 14px; }
  .detail:last-child { border-bottom: none; }
  .detail span:first-child { color: #6b7280; font-weight: 600; }
  .cta { display: inline-block; padding: 16px 36px; background: linear-gradient(135deg, #185FA5 0%, #534AB7 100%); color: #ffffff !important; text-decoration: none; border-radius: 12px; font-weight: 700; font-size: 15px; margin: 8px 0 4px; box-shadow: 0 8px 24px rgba(24, 95, 165, 0.28); }
  .footer { text-align: center; padding: 20px; color: #9ca3af; font-size: 12px; }
  .emoji-row { font-size: 28px; letter-spacing: 8px; margin: 16px 0 8px; }
  .tip { background: #fffbeb; border-left: 4px solid #f59e0b; padding: 14px 16px; border-radius: 0 8px 8px 0; font-size: 14px; color: #92400e; margin-top: 20px; }
`;

const buildSurveyEmailShell = ({ title, subtitle, bodyHtml }) => `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>${baseStyles}</style></head>
<body>
  <div class="wrap">
    <div class="card">
      <div class="header">
        <div class="badge">${SITE_NAME}</div>
        <h1>${title}</h1>
        ${subtitle ? `<p>${subtitle}</p>` : ''}
      </div>
      <div class="body">${bodyHtml}</div>
      <div class="footer">
        <p>You received this because you are a registered student on ${SITE_NAME}.</p>
        <p>© ${new Date().getFullYear()} ${SITE_NAME}. All rights reserved.</p>
      </div>
    </div>
  </div>
</body>
</html>`;

exports.buildInitialSurveyEmail = ({ recipient, config, month, year }) => {
  const lastDay = getLastDayOfMonth(year, month);
  const surveyUrl = `${CLIENT_URL}/survey`;

  return buildSurveyEmailShell({
    title: '📋 Your Monthly Survey Is Ready',
    subtitle: config?.title || `${month} ${year} Student Feedback`,
    bodyHtml: `
      <p>Assalam-o-Alaikum <strong>${recipient.name}</strong>,</p>
      <p>We have uploaded this month's student feedback survey on <strong>${SITE_NAME}</strong>. Your honest input helps us improve notes, books, quizzes, and the overall learning experience for every MDCAT and MBBS student.</p>
      <div class="highlight">
        <h3>${config?.title || 'Monthly Student Feedback Survey'}</h3>
        ${config?.welcomeMessage ? `<p style="margin:0 0 12px;color:#374151;">${config.welcomeMessage}</p>` : ''}
        <div class="detail"><span>Period</span><span>${month} ${year}</span></div>
        <div class="detail"><span>Time needed</span><span>About 2 minutes</span></div>
        <div class="detail"><span>Closes</span><span>${lastDay} ${month} ${year}</span></div>
        <div class="emoji-row">😍 🙂 😐 😞</div>
        <p style="margin:0;font-size:13px;color:#6b7280;text-align:center;">Tap your satisfaction level — just like a real feedback form</p>
      </div>
      <p style="text-align:center;">
        <a href="${surveyUrl}" class="cta">Complete Survey Now →</a>
      </p>
      <div class="tip">
        <strong>Why it matters:</strong> Your responses directly guide which subjects get new notes, updated books, and better quiz schedules next month.
      </div>
    `
  });
};

exports.buildFollowUpSurveyEmail = ({ recipient, config, month, year, daysLeft }) => {
  const surveyUrl = `${CLIENT_URL}/survey`;

  return buildSurveyEmailShell({
    title: '⏰ Gentle Reminder — Survey Still Waiting',
    subtitle: `You haven't submitted your ${month} feedback yet`,
    bodyHtml: `
      <p>Hi <strong>${recipient.name}</strong>,</p>
      <p>We noticed you haven't completed this month's survey on <strong>${SITE_NAME}</strong> yet. It only takes about <strong>2 minutes</strong>, and your voice genuinely shapes what we upload next — from subject notes to weekly quizzes.</p>
      <div class="highlight">
        <h3>${config?.title || 'Monthly Student Feedback Survey'}</h3>
        <div class="detail"><span>Month</span><span>${month} ${year}</span></div>
        <div class="detail"><span>Days left</span><span>${daysLeft} day${daysLeft === 1 ? '' : 's'} before month ends</span></div>
        <div class="detail"><span>Status</span><span style="color:#dc2626;font-weight:700;">Not submitted</span></div>
      </div>
      <p>Please submit early so we can review your feedback before planning next month's content.</p>
      <p style="text-align:center;">
        <a href="${surveyUrl}" class="cta">Submit Survey Early →</a>
      </p>
      <p style="color:#6b7280;font-size:14px;margin-top:24px;">
        If you've already submitted, thank you — you can safely ignore this email.
      </p>
    `
  });
};

exports.buildSurveyReportPublishedEmail = ({ recipient, report }) => {
  const dashboardUrl = `${CLIENT_URL}/survey/dashboard`;

  return buildSurveyEmailShell({
    title: '📊 Survey Results Are Live',
    subtitle: report.title,
    bodyHtml: `
      <p>Hi <strong>${recipient.name}</strong>,</p>
      <p>The admin team has published the <strong>${report.month} ${report.year}</strong> survey summary on ${SITE_NAME}. See how students rated materials, quizzes, and subject coverage this month.</p>
      ${report.summary ? `<div class="highlight"><p style="margin:0;">${report.summary}</p></div>` : ''}
      <p style="text-align:center;">
        <a href="${dashboardUrl}" class="cta">View Survey Dashboard →</a>
      </p>
    `
  });
};
