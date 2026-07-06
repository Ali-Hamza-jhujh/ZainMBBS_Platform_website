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
  body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
  .container { max-width: 600px; margin: 0 auto; padding: 20px; }
  .header { background: linear-gradient(135deg, #185FA5 0%, #534AB7 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; }
  .content { background: #ffffff; padding: 30px; border: 1px solid #e0e0e0; }
  .footer { text-align: center; padding: 20px; color: #999; font-size: 12px; }
  .score-box { background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; text-align: center; }
  .winner { background: #fff8e1; border-left: 4px solid #ffc107; padding: 12px 16px; margin: 8px 0; border-radius: 4px; }
`;

const MEDALS = ['🥇', '🥈', '🥉'];

exports.buildImmediateResultEmail = ({ recipient, quiz, result }) => `
  <!DOCTYPE html>
  <html>
  <head><style>${baseStyles}</style></head>
  <body>
    <div class="container">
      <div class="header">
        <h1 style="margin:0;">Quiz Submitted</h1>
      </div>
      <div class="content">
        <p>Hi <strong>${recipient.name}</strong>,</p>
        <p>Your quiz <strong>${quiz.title}</strong> (${quiz.subject}) has been submitted and automatically graded.</p>
        <div class="score-box">
          <p style="margin:0;font-size:14px;color:#666;">Your Score</p>
          <p style="margin:8px 0;font-size:36px;font-weight:bold;color:#185FA5;">${result.score}%</p>
          <p style="margin:0;">Rank: <strong>#${result.rank || '—'}</strong> · ${result.correctAnswers}/${result.correctAnswers + result.wrongAnswers + result.unanswered} correct</p>
          <p style="margin:8px 0 0;">Status: <strong>${result.isPassed ? 'Passed ✓' : 'Needs improvement'}</strong></p>
        </div>
        <p>Final rankings and top winners will be announced by email once the quiz window closes.</p>
        <p style="color:#666;font-size:14px;">Good work — keep preparing!</p>
      </div>
      <div class="footer">
        <p>© ${new Date().getFullYear()} MedPrep Pakistan</p>
      </div>
    </div>
  </body>
  </html>
`;

exports.buildMissedQuizEmail = ({ recipient, quiz, topThree, totalParticipants }) => {
  const winnersHtml = topThree
    .map(
      (w, i) => `
      <div class="winner">
        <strong>${MEDALS[i] || '🏅'} #${i + 1} — ${w.name}</strong><br/>
        Score: ${w.score}% · Rank #${w.rank}
      </div>`
    )
    .join('');

  const dashboardUrl = `${process.env.CLIENT_URL || 'http://localhost:3000'}/${quiz.category === 'mbbs' ? 'mbbs' : 'mdcat'}/dashboard`;

  return `
  <!DOCTYPE html>
  <html>
  <head><style>${baseStyles}</style></head>
  <body>
    <div class="container">
      <div class="header">
        <h1 style="margin:0;">We Missed You at the Quiz</h1>
        <p style="margin:8px 0 0;opacity:0.9;">${quiz.title}</p>
      </div>
      <div class="content">
        <p>Assalam-o-Alaikum <strong>${recipient.name}</strong>,</p>
        <p>The quiz window for <strong>${quiz.title}</strong> (${quiz.subject}) on MedPrep Pakistan has now closed, and we noticed you were unable to join this time.</p>
        <div class="score-box">
          <p style="margin:0;font-size:15px;color:#666;">Your status</p>
          <p style="margin:12px 0;font-size:22px;font-weight:bold;color:#791F1F;">Not Attempted</p>
          <p style="margin:0;color:#666;font-size:14px;">Held on ${formatDateTime(quiz.scheduledDate)} · ${quiz.durationMinutes} minutes</p>
        </div>
        <p>Every quiz is a chance to sharpen your preparation alongside fellow students. Don't worry — more tests are scheduled on your dashboard. Set a reminder and join early next time!</p>
        ${topThree.length > 0 ? `
          <h3 style="color:#185FA5;margin-top:24px;">🏆 Top Performers This Time</h3>
          ${winnersHtml}
          <p style="font-size:13px;color:#666;">${totalParticipants} student(s) participated. You can still learn from upcoming quizzes and notes.</p>
        ` : ''}
        <p style="text-align:center;margin-top:28px;">
          <a href="${dashboardUrl}" style="display:inline-block;padding:14px 32px;background:linear-gradient(135deg,#185FA5 0%,#534AB7 100%);color:#fff;text-decoration:none;border-radius:10px;font-weight:bold;">View Upcoming Quizzes →</a>
        </p>
        <p style="margin-top:24px;color:#666;font-size:14px;">
          💡 <strong>Tip:</strong> Enable notifications on MedPrep Pakistan so you never miss the next live quiz window.
        </p>
      </div>
      <div class="footer">
        <p>© ${new Date().getFullYear()} MedPrep Pakistan</p>
      </div>
    </div>
  </body>
  </html>`;
};

exports.buildFinalResultsEmail = ({ recipient, quiz, result, topThree, totalParticipants }) => {
  const winnersHtml = topThree
    .map(
      (w, i) => `
      <div class="winner">
        <strong>${MEDALS[i] || '🏅'} #${i + 1} — ${w.name}</strong><br/>
        Score: ${w.score}% · Rank #${w.rank}
      </div>`
    )
    .join('');

  const personalResult = result
    ? `
      <div class="score-box">
        <p style="margin:0;font-size:14px;color:#666;">Your Result</p>
        <p style="margin:8px 0;font-size:32px;font-weight:bold;color:#185FA5;">${result.score}%</p>
        <p style="margin:0;">Rank: <strong>#${result.rank}</strong> of ${totalParticipants} participants</p>
        <p style="margin:8px 0 0;">${result.correctAnswers} correct · ${result.wrongAnswers} wrong · ${result.unanswered} unanswered</p>
      </div>`
    : `
      <div class="score-box">
        <p style="margin:0;color:#666;">You did not attempt this quiz.</p>
      </div>`;

  return `
  <!DOCTYPE html>
  <html>
  <head><style>${baseStyles}</style></head>
  <body>
    <div class="container">
      <div class="header">
        <h1 style="margin:0;">Quiz Results Announced</h1>
        <p style="margin:8px 0 0;opacity:0.9;">${quiz.title}</p>
      </div>
      <div class="content">
        <p>Hi <strong>${recipient.name}</strong>,</p>
        <p>The quiz window for <strong>${quiz.title}</strong> (${quiz.subject}) has closed. Here are the final results.</p>
        ${personalResult}
        <h3 style="color:#185FA5;margin-top:24px;">🏆 Top 3 Winners</h3>
        ${winnersHtml || '<p>No participants recorded for this quiz.</p>'}
        <p style="margin-top:24px;color:#666;font-size:14px;">
          Quiz held on ${formatDateTime(quiz.scheduledDate)} · ${totalParticipants} participant(s)
        </p>
      </div>
      <div class="footer">
        <p>© ${new Date().getFullYear()} MedPrep Pakistan</p>
      </div>
    </div>
  </body>
  </html>`;
};
