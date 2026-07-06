const cron = require('node-cron');

const Quiz = require('../models/Quiz');

const QuizResult = require('../models/QuizResult');

const User = require('../models/User');

const { sendBulkEmails } = require('../utils/emailService');

const { getQuizWindow } = require('../utils/contentAccess');

const { buildFinalResultsEmail, buildMissedQuizEmail } = require('../utils/quizEmailTemplates');



const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:3000';



const getEligibleStudents = async (quiz) => {

  if (quiz.category === 'mdcat') {

    return User.find({ role: 'mdcat', isVerified: true }).select('name email');

  }

  return User.find({

    role: 'mbbs',

    mbbsYear: quiz.mbbsYear,

    isVerified: true

  }).select('name email mbbsYear');

};



const announceQuizResults = async () => {

  const now = new Date();



  const closedQuizzes = await Quiz.find({
    isActive: true,
    resultsAnnounced: false
  }).lean();

  const quizList = Array.isArray(closedQuizzes) ? closedQuizzes : closedQuizzes ? [closedQuizzes] : [];

  for (const quiz of quizList) {

    const { end } = getQuizWindow(quiz);

    if (now <= end) continue;



    const resultsRaw = await QuizResult.find({ quizId: quiz._id })
      .populate('userId', 'name email')
      .sort({ score: -1, submittedAt: 1 });

    const results = Array.isArray(resultsRaw) ? resultsRaw : resultsRaw ? [resultsRaw] : [];



    const topThree = results.slice(0, 3).map((r, i) => ({

      name: r.userId?.name || 'Unknown',

      score: r.score,

      rank: r.rank || i + 1

    }));



    const studentsRaw = await getEligibleStudents(quiz);
    const students = Array.isArray(studentsRaw) ? studentsRaw : studentsRaw ? [studentsRaw] : [];

    if (students.length === 0) {

      await Quiz.findByIdAndUpdate(quiz._id, { resultsAnnounced: true });

      continue;

    }



    const resultByUserId = new Map(

      results.map((r) => [r.userId._id.toString(), r])

    );



    const attempters = [];

    const missed = [];



    students.forEach((student) => {

      if (resultByUserId.has(student._id.toString())) {

        attempters.push(student);

      } else {

        missed.push(student);

      }

    });



    if (missed.length > 0) {

      const missedSubject = `You missed: ${quiz.title} — Join us next time`;

      const missedTemplate = (recipient) =>

        buildMissedQuizEmail({

          recipient,

          quiz,

          topThree,

          totalParticipants: results.length

        });



      await sendBulkEmails(missed, missedSubject, missedTemplate);



      const { createBulkNotifications } = require('../utils/notificationService');

      await createBulkNotifications(

        missed.map((s) => s._id),

        {

          subject: missedSubject,

          preview: `The quiz "${quiz.title}" has closed. Check your dashboard for upcoming tests.`,

          type: 'quiz_missed',

          link: `${CLIENT_URL}/${quiz.category === 'mbbs' ? 'mbbs' : 'mdcat'}/dashboard`,

          mailtoSubject: missedSubject

        }

      );

    }



    if (attempters.length > 0) {

      const subject = `Results: ${quiz.title} — Your final score & rankings`;

      const htmlTemplate = (recipient) => {

        const userResult = resultByUserId.get(recipient._id.toString());

        return buildFinalResultsEmail({

          recipient,

          quiz,

          result: userResult

            ? {

                score: userResult.score,

                rank: userResult.rank,

                correctAnswers: userResult.correctAnswers,

                wrongAnswers: userResult.wrongAnswers,

                unanswered: userResult.unanswered

              }

            : null,

          topThree,

          totalParticipants: results.length

        });

      };



      await sendBulkEmails(attempters, subject, htmlTemplate);



      const { createBulkNotifications } = require('../utils/notificationService');

      await createBulkNotifications(

        attempters.map((s) => s._id),

        {

          subject,

          preview: `Final results for "${quiz.title}" are now available.`,

          type: 'quiz_final',

          link: `${CLIENT_URL}/quiz/${quiz._id}/result`,

          mailtoSubject: subject

        }

      );

    }



    await Quiz.findByIdAndUpdate(quiz._id, { resultsAnnounced: true });

    console.log(`✅ Results announced for quiz: ${quiz.title}`);

  }

};



const scheduleQuizResults = () => {

  cron.schedule('*/15 * * * *', async () => {

    try {

      await announceQuizResults();

    } catch (error) {

      console.error('❌ Quiz results cron error:', error);

    }

  });



  console.log('✅ Quiz results cron scheduled (every 15 minutes)');

};



module.exports = { scheduleQuizResults, announceQuizResults };

