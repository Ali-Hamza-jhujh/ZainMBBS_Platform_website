-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('mdcat', 'mbbs', 'admin');

-- CreateEnum
CREATE TYPE "Category" AS ENUM ('mdcat', 'mbbs');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('quiz_reminder', 'quiz_result', 'quiz_final', 'verification', 'survey', 'general', 'quiz_missed', 'survey_reminder');

-- CreateEnum
CREATE TYPE "SatisfactionLevel" AS ENUM ('Very satisfied', 'Satisfied', 'Neutral', 'Unsatisfied');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(50) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "password" TEXT NOT NULL,
    "role" "UserRole" NOT NULL,
    "mbbsYear" INTEGER,
    "profilePicture" TEXT NOT NULL DEFAULT '',
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "verificationToken" TEXT,
    "resetPasswordToken" TEXT,
    "resetPasswordExpire" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Subject" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "category" "Category" NOT NULL,
    "mbbsYear" INTEGER,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Subject_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Note" (
    "id" TEXT NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "subject" TEXT NOT NULL,
    "subjectRefId" TEXT,
    "category" "Category" NOT NULL,
    "mbbsYear" INTEGER,
    "fileUrl" TEXT NOT NULL,
    "filePublicId" TEXT NOT NULL,
    "fileSize" INTEGER,
    "fileType" TEXT NOT NULL DEFAULT 'pdf',
    "mimeType" TEXT NOT NULL DEFAULT 'application/pdf',
    "originalFileName" TEXT NOT NULL DEFAULT '',
    "pageCount" INTEGER,
    "uploadedById" TEXT NOT NULL,
    "description" VARCHAR(500),
    "downloads" INTEGER NOT NULL DEFAULT 0,
    "views" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Note_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Quiz" (
    "id" TEXT NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "subject" TEXT NOT NULL,
    "category" "Category" NOT NULL,
    "mbbsYear" INTEGER,
    "questions" JSONB NOT NULL,
    "scheduledDate" TIMESTAMP(3) NOT NULL,
    "durationMinutes" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "resultsAnnounced" BOOLEAN NOT NULL DEFAULT false,
    "totalMarks" INTEGER,
    "passingMarks" INTEGER,
    "instructions" VARCHAR(1000),
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Quiz_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuizResult" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "quizId" TEXT NOT NULL,
    "score" DOUBLE PRECISION NOT NULL,
    "correctAnswers" INTEGER NOT NULL,
    "wrongAnswers" INTEGER NOT NULL,
    "unanswered" INTEGER NOT NULL DEFAULT 0,
    "answers" JSONB NOT NULL,
    "totalTimeTaken" INTEGER NOT NULL,
    "isPassed" BOOLEAN NOT NULL DEFAULT false,
    "rank" INTEGER,
    "percentile" DOUBLE PRECISION,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuizResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "subject" VARCHAR(300) NOT NULL,
    "preview" VARCHAR(500) NOT NULL DEFAULT '',
    "type" "NotificationType" NOT NULL DEFAULT 'general',
    "link" TEXT NOT NULL DEFAULT '',
    "mailtoSubject" TEXT NOT NULL DEFAULT '',
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Survey" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "satisfaction" "SatisfactionLevel" NOT NULL,
    "subjectFeedback" TEXT[],
    "suggestions" VARCHAR(1000),
    "rating" INTEGER,
    "wouldRecommend" BOOLEAN,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "month" TEXT NOT NULL,
    "year" INTEGER NOT NULL,

    CONSTRAINT "Survey_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SurveyReport" (
    "id" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "title" VARCHAR(200) NOT NULL DEFAULT 'Monthly Survey Summary',
    "summary" VARCHAR(2000) NOT NULL DEFAULT '',
    "stats" JSONB NOT NULL DEFAULT '{}',
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "publishedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SurveyReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SurveySettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "autoMonthly" BOOLEAN NOT NULL DEFAULT true,
    "defaultPublishDay" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SurveySettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SurveyConfig" (
    "id" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "title" VARCHAR(200) NOT NULL DEFAULT 'Monthly Student Feedback Survey',
    "welcomeMessage" VARCHAR(1000) NOT NULL DEFAULT '',
    "publishDay" INTEGER NOT NULL DEFAULT 1,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "useCustomQuestions" BOOLEAN NOT NULL DEFAULT false,
    "customQuestions" JSONB,
    "autoCreated" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SurveyConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SurveyReminderLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "reminderType" VARCHAR(20) NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SurveyReminderLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE INDEX "User_role_mbbsYear_idx" ON "User"("role", "mbbsYear");

-- CreateIndex
CREATE INDEX "User_isVerified_idx" ON "User"("isVerified");

-- CreateIndex
CREATE INDEX "User_createdAt_idx" ON "User"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "Subject_category_idx" ON "Subject"("category");

-- CreateIndex
CREATE UNIQUE INDEX "Subject_name_category_mbbsYear_key" ON "Subject"("name", "category", "mbbsYear");

-- CreateIndex
CREATE INDEX "Note_category_subject_idx" ON "Note"("category", "subject");

-- CreateIndex
CREATE INDEX "Note_category_mbbsYear_subject_idx" ON "Note"("category", "mbbsYear", "subject");

-- CreateIndex
CREATE INDEX "Note_createdAt_idx" ON "Note"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "Quiz_category_subject_scheduledDate_idx" ON "Quiz"("category", "subject", "scheduledDate");

-- CreateIndex
CREATE INDEX "Quiz_category_mbbsYear_scheduledDate_idx" ON "Quiz"("category", "mbbsYear", "scheduledDate");

-- CreateIndex
CREATE INDEX "Quiz_isActive_idx" ON "Quiz"("isActive");

-- CreateIndex
CREATE INDEX "QuizResult_quizId_score_idx" ON "QuizResult"("quizId", "score" DESC);

-- CreateIndex
CREATE INDEX "QuizResult_userId_submittedAt_idx" ON "QuizResult"("userId", "submittedAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "QuizResult_userId_quizId_key" ON "QuizResult"("userId", "quizId");

-- CreateIndex
CREATE INDEX "Notification_userId_isRead_createdAt_idx" ON "Notification"("userId", "isRead", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "Survey_submittedAt_idx" ON "Survey"("submittedAt" DESC);

-- CreateIndex
CREATE INDEX "Survey_satisfaction_idx" ON "Survey"("satisfaction");

-- CreateIndex
CREATE UNIQUE INDEX "Survey_userId_month_year_key" ON "Survey"("userId", "month", "year");

-- CreateIndex
CREATE UNIQUE INDEX "SurveyReport_month_year_key" ON "SurveyReport"("month", "year");

-- CreateIndex
CREATE INDEX "SurveyConfig_isPublished_idx" ON "SurveyConfig"("isPublished");

-- CreateIndex
CREATE UNIQUE INDEX "SurveyConfig_month_year_key" ON "SurveyConfig"("month", "year");

-- CreateIndex
CREATE INDEX "SurveyReminderLog_userId_month_year_idx" ON "SurveyReminderLog"("userId", "month", "year");

-- CreateIndex
CREATE INDEX "SurveyReminderLog_sentAt_idx" ON "SurveyReminderLog"("sentAt" DESC);

-- AddForeignKey
ALTER TABLE "Subject" ADD CONSTRAINT "Subject_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Note" ADD CONSTRAINT "Note_subjectRefId_fkey" FOREIGN KEY ("subjectRefId") REFERENCES "Subject"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Note" ADD CONSTRAINT "Note_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Quiz" ADD CONSTRAINT "Quiz_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuizResult" ADD CONSTRAINT "QuizResult_quizId_fkey" FOREIGN KEY ("quizId") REFERENCES "Quiz"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuizResult" ADD CONSTRAINT "QuizResult_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Survey" ADD CONSTRAINT "Survey_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SurveyReport" ADD CONSTRAINT "SurveyReport_publishedBy_fkey" FOREIGN KEY ("publishedBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SurveyConfig" ADD CONSTRAINT "SurveyConfig_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SurveyReminderLog" ADD CONSTRAINT "SurveyReminderLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
