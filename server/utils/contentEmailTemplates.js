const formatDateTime = (date) =>
  new Date(date).toLocaleString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

const baseStyles = `
  body { margin: 0; padding: 0; background: #f0f4f8; font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #1a202c; }
  .wrapper { max-width: 620px; margin: 0 auto; padding: 24px 16px; }
  .card { background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 40px rgba(24, 95, 165, 0.12); }
  .hero { padding: 40px 32px; text-align: center; color: #ffffff; }
  .hero-quiz { background: linear-gradient(135deg, #185FA5 0%, #534AB7 55%, #6B62C5 100%); }
  .hero-book { background: linear-gradient(135deg, #27500A 0%, #185FA5 50%, #534AB7 100%); }
  .hero-icon { font-size: 52px; margin-bottom: 8px; }
  .hero h1 { margin: 0; font-size: 26px; font-weight: 700; letter-spacing: -0.5px; }
  .hero p { margin: 10px 0 0; opacity: 0.92; font-size: 15px; }
  .body { padding: 32px; }
  .greeting { font-size: 16px; margin: 0 0 16px; }
  .highlight-box { background: linear-gradient(135deg, #f8fafc 0%, #eef2ff 100%); border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; margin: 24px 0; }
  .highlight-box h2 { margin: 0 0 16px; color: #185FA5; font-size: 20px; }
  .detail { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #e2e8f0; font-size: 14px; }
  .detail:last-child { border-bottom: none; }
  .detail-label { color: #64748b; font-weight: 600; }
  .detail-value { color: #1e293b; font-weight: 600; text-align: right; }
  .instructions { background: #fffbeb; border-left: 4px solid #f59e0b; padding: 16px; border-radius: 0 8px 8px 0; margin: 20px 0; font-size: 14px; }
  .cta-wrap { text-align: center; margin: 32px 0 16px; }
  .cta { display: inline-block; padding: 16px 36px; color: #ffffff !important; text-decoration: none; border-radius: 12px; font-weight: 700; font-size: 16px; letter-spacing: 0.3px; box-shadow: 0 8px 24px rgba(24, 95, 165, 0.35); }
  .cta-quiz { background: linear-gradient(135deg, #185FA5 0%, #534AB7 100%); }
  .cta-book { background: linear-gradient(135deg, #27500A 0%, #185FA5 100%); }
  .tips { background: #f0fdf4; border-radius: 10px; padding: 16px 20px; margin-top: 24px; font-size: 14px; color: #166534; }
  .footer { text-align: center; padding: 24px; color: #94a3b8; font-size: 12px; }
  .badge { display: inline-block; background: rgba(255,255,255,0.2); padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; margin-top: 12px; }
`;

const clientUrl = () => process.env.CLIENT_URL || 'http://localhost:3000';

exports.buildNewQuizEmail = ({ recipient, quiz }) => {
  const dashboardUrl = `${clientUrl()}/${quiz.category === 'mbbs' ? 'mbbs' : 'mdcat'}/dashboard`;
  const quizUrl = `${clientUrl()}/quiz/${quiz._id || quiz.id}`;
  const questionCount = Array.isArray(quiz.questions) ? quiz.questions.length : '—';

  return `
  <!DOCTYPE html>
  <html>
  <head><meta charset="utf-8"><style>${baseStyles}</style></head>
  <body>
    <div class="wrapper">
      <div class="card">
        <div class="hero hero-quiz">
          <div class="hero-icon">🎯</div>
          <h1>New Quiz Scheduled!</h1>
          <p>A fresh challenge awaits on MedPrep Pakistan</p>
          <span class="badge">${quiz.category.toUpperCase()}${quiz.mbbsYear ? ` · Year ${quiz.mbbsYear}` : ''}</span>
        </div>
        <div class="body">
          <p class="greeting">Assalam-o-Alaikum <strong>${recipient.name}</strong>,</p>
          <p>Great news! A new quiz has been added to your dashboard. Mark your calendar and start preparing — every test brings you closer to your goal.</p>

          <div class="highlight-box">
            <h2>${quiz.title}</h2>
            <div class="detail"><span class="detail-label">Subject</span><span class="detail-value">${quiz.subject}</span></div>
            <div class="detail"><span class="detail-label">Date & Time</span><span class="detail-value">${formatDateTime(quiz.scheduledDate)}</span></div>
            <div class="detail"><span class="detail-label">Duration</span><span class="detail-value">${quiz.durationMinutes} minutes</span></div>
            <div class="detail"><span class="detail-label">Questions</span><span class="detail-value">${questionCount}</span></div>
          </div>

          ${quiz.instructions ? `
            <div class="instructions">
              <strong>📌 Instructions</strong>
              <p style="margin:8px 0 0;">${quiz.instructions}</p>
            </div>
          ` : ''}

          <div class="cta-wrap">
            <a href="${quizUrl}" class="cta cta-quiz">View Quiz Details →</a>
          </div>
          <div class="cta-wrap" style="margin-top:0;">
            <a href="${dashboardUrl}" style="color:#185FA5;font-size:14px;font-weight:600;text-decoration:none;">Open Dashboard</a>
          </div>

          <div class="tips">
            💡 <strong>Pro tip:</strong> Join the quiz right when the window opens. Review ${quiz.subject} notes beforehand for your best score!
          </div>
        </div>
        <div class="footer">
          <p>© ${new Date().getFullYear()} MedPrep Pakistan · Your partner in medical exam success</p>
        </div>
      </div>
    </div>
  </body>
  </html>`;
};

exports.buildNewBookEmail = ({ recipient, note }) => {
  const subjectPath =
    note.category === 'mbbs'
      ? `${clientUrl()}/mbbs/year/${note.mbbsYear}/subject/${encodeURIComponent(note.subject)}`
      : `${clientUrl()}/mdcat/subject/${encodeURIComponent(note.subject)}`;
  const dashboardUrl = `${clientUrl()}/${note.category === 'mbbs' ? 'mbbs' : 'mdcat'}/dashboard`;
  const fileLabel = note.fileType === 'pdf' ? 'PDF' : (note.fileType || 'Material').toUpperCase();

  return `
  <!DOCTYPE html>
  <html>
  <head><meta charset="utf-8"><style>${baseStyles}</style></head>
  <body>
    <div class="wrapper">
      <div class="card">
        <div class="hero hero-book">
          <div class="hero-icon">📚</div>
          <h1>New Study Material!</h1>
          <p>Fresh notes just landed in your library</p>
          <span class="badge">${note.category.toUpperCase()}${note.mbbsYear ? ` · Year ${note.mbbsYear}` : ''}</span>
        </div>
        <div class="body">
          <p class="greeting">Assalam-o-Alaikum <strong>${recipient.name}</strong>,</p>
          <p>We've added new study material to help you prepare smarter. Open it on MedPrep Pakistan and keep your momentum going!</p>

          <div class="highlight-box">
            <h2>${note.title}</h2>
            <div class="detail"><span class="detail-label">Subject</span><span class="detail-value">${note.subject}</span></div>
            <div class="detail"><span class="detail-label">Format</span><span class="detail-value">${fileLabel}</span></div>
            ${note.description ? `<div class="detail"><span class="detail-label">About</span><span class="detail-value">${note.description}</span></div>` : ''}
          </div>

          <div class="cta-wrap">
            <a href="${subjectPath}" class="cta cta-book">Open ${note.subject} Library →</a>
          </div>
          <div class="cta-wrap" style="margin-top:0;">
            <a href="${dashboardUrl}" style="color:#27500A;font-size:14px;font-weight:600;text-decoration:none;">Go to Dashboard</a>
          </div>

          <div class="tips">
            📖 <strong>Study smart:</strong> Combine this material with scheduled quizzes on ${note.subject} for the best results.
          </div>
        </div>
        <div class="footer">
          <p>© ${new Date().getFullYear()} MedPrep Pakistan · Your partner in medical exam success</p>
        </div>
      </div>
    </div>
  </body>
  </html>`;
};
