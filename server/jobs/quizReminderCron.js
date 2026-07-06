const cron = require('node-cron');
const Quiz = require('../models/Quiz');
const User = require('../models/User');
const { sendBulkEmails } = require('../utils/emailService');

// Run every day at 9:00 AM
const scheduleQuizReminders = () => {
  cron.schedule('0 9 * * *', async () => {
    console.log('\n🔔 Running quiz reminder cron job...');
    
    try {
      const now = new Date();
      const twoDaysFromNow = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);
      
      // Set time range for "exactly 2 days from now"
      const startOfDay = new Date(twoDaysFromNow.setHours(0, 0, 0, 0));
      const endOfDay = new Date(twoDaysFromNow.setHours(23, 59, 59, 999));

      // Find quizzes scheduled exactly 2 days from now
      const upcomingQuizzesRaw = await Quiz.find({
        scheduledDate: {
          $gte: startOfDay,
          $lte: endOfDay
        },
        isActive: true
      }).lean();

      const upcomingQuizzes = Array.isArray(upcomingQuizzesRaw)
        ? upcomingQuizzesRaw
        : upcomingQuizzesRaw
        ? [upcomingQuizzesRaw]
        : [];

      console.log(`📋 Found ${upcomingQuizzes.length} quizzes scheduled for ${startOfDay.toDateString()}`);

      if (upcomingQuizzes.length === 0) {
        console.log('✅ No quiz reminders to send today');
        return;
      }

      // Process each quiz
      for (const quiz of upcomingQuizzes) {
        console.log(`\n📝 Processing quiz: "${quiz.title}"`);
        
        let recipients = [];

        // Get recipients based on quiz category
        if (quiz.category === 'mdcat') {
          const mdcatStudentsRaw = await User.find({ 
            role: 'mdcat',
            isVerified: true 
          }).select('name email');
          recipients = Array.isArray(mdcatStudentsRaw) ? mdcatStudentsRaw : mdcatStudentsRaw ? [mdcatStudentsRaw] : [];
          console.log(`   👥 Found ${recipients.length} MDCAT students`);
        } else if (quiz.category === 'mbbs') {
          const mbbsStudentsRaw = await User.find({ 
            role: 'mbbs',
            mbbsYear: quiz.mbbsYear,
            isVerified: true 
          }).select('name email mbbsYear');
          recipients = Array.isArray(mbbsStudentsRaw) ? mbbsStudentsRaw : mbbsStudentsRaw ? [mbbsStudentsRaw] : [];
          console.log(`   👥 Found ${recipients.length} MBBS Year ${quiz.mbbsYear} students`);
        }

        if (recipients.length === 0) {
          console.log('   ⚠️  No recipients found for this quiz');
          continue;
        }

        // Prepare email template
        const subject = `Reminder: ${quiz.title} in 2 days`;
        const htmlTemplate = (recipient) => `
          <!DOCTYPE html>
          <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: linear-gradient(135deg, #185FA5 0%, #534AB7 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; }
              .content { background: #ffffff; padding: 30px; border: 1px solid #e0e0e0; }
              .quiz-details { background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; }
              .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #e0e0e0; }
              .detail-row:last-child { border-bottom: none; }
              .label { font-weight: bold; color: #666; }
              .value { color: #333; }
              .button { display: inline-block; padding: 15px 30px; background: linear-gradient(135deg, #185FA5 0%, #534AB7 100%); color: white; text-decoration: none; border-radius: 8px; margin: 20px 0; font-weight: bold; }
              .footer { text-align: center; padding: 20px; color: #999; font-size: 12px; }
              .icon { font-size: 48px; margin-bottom: 10px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <div class="icon">📚</div>
                <h1 style="margin: 0;">Quiz Reminder</h1>
              </div>
              <div class="content">
                <p>Hi <strong>${recipient.name}</strong>,</p>
                <p>This is a friendly reminder that you have an upcoming quiz scheduled in <strong>2 days</strong>!</p>
                
                <div class="quiz-details">
                  <h2 style="margin-top: 0; color: #185FA5;">${quiz.title}</h2>
                  <div class="detail-row">
                    <span class="label">Subject:</span>
                    <span class="value">${quiz.subject}</span>
                  </div>
                  <div class="detail-row">
                    <span class="label">Category:</span>
                    <span class="value">${quiz.category.toUpperCase()}${quiz.mbbsYear ? ` - Year ${quiz.mbbsYear}` : ''}</span>
                  </div>
                  <div class="detail-row">
                    <span class="label">Scheduled Date:</span>
                    <span class="value">${new Date(quiz.scheduledDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                  </div>
                  <div class="detail-row">
                    <span class="label">Time:</span>
                    <span class="value">${new Date(quiz.scheduledDate).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <div class="detail-row">
                    <span class="label">Duration:</span>
                    <span class="value">${quiz.durationMinutes} minutes</span>
                  </div>
                  <div class="detail-row">
                    <span class="label">Total Questions:</span>
                    <span class="value">${quiz.questions.length}</span>
                  </div>
                </div>

                ${quiz.instructions ? `
                  <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0;">
                    <strong>📌 Instructions:</strong>
                    <p style="margin: 10px 0 0 0;">${quiz.instructions}</p>
                  </div>
                ` : ''}

                <p style="margin-top: 20px;"><strong>💡 Tips for preparation:</strong></p>
                <ul>
                  <li>Review your notes on ${quiz.subject}</li>
                  <li>Practice similar questions</li>
                  <li>Get a good night's sleep before the quiz</li>
                  <li>Ensure stable internet connection on quiz day</li>
                </ul>

                <center>
                  <a href="${process.env.CLIENT_URL}/quiz/${quiz._id}" class="button">View Quiz Details</a>
                </center>

                <p style="margin-top: 30px; color: #666; font-size: 14px;">
                  Good luck with your preparation! 🎯
                </p>
              </div>
              <div class="footer">
                <p>This is an automated reminder from MedPrep Pakistan</p>
                <p>© ${new Date().getFullYear()} MedPrep Pakistan. All rights reserved.</p>
              </div>
            </div>
          </body>
          </html>
        `;

        console.log(`   📧 Sending emails to ${recipients.length} recipients...`);
        const results = await sendBulkEmails(recipients, subject, htmlTemplate);

        const { createBulkNotifications } = require('../utils/notificationService');
        const successfulRecipients = results.filter((r) => r.success).map((r) => {
          const match = recipients.find((rec) => rec.email === r.email);
          return match?._id;
        }).filter(Boolean);
        await createBulkNotifications(successfulRecipients, {
          subject,
          preview: `${quiz.title} starts ${new Date(quiz.scheduledDate).toLocaleDateString()}. Tap to open in email.`,
          type: 'quiz_reminder',
          link: `${process.env.CLIENT_URL}/quiz/${quiz._id}`,
          mailtoSubject: subject
        });

        // Log results
        const successCount = results.filter(r => r.success).length;
        const failCount = results.filter(r => !r.success).length;
        
        console.log(`   ✅ Successfully sent: ${successCount}`);
        if (failCount > 0) {
          console.log(`   ❌ Failed to send: ${failCount}`);
        }

        // Log individual failures
        results.filter(r => !r.success).forEach(result => {
          console.log(`      ❌ ${result.email}: ${result.error}`);
        });
      }

      console.log('\n✅ Quiz reminder cron job completed\n');
    } catch (error) {
      console.error('❌ Error in quiz reminder cron job:', error);
    }
  });

  console.log('✅ Quiz reminder cron job scheduled (runs daily at 9:00 AM)');
};

module.exports = { scheduleQuizReminders };