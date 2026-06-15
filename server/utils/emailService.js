const nodemailer = require('nodemailer');

// Create reusable transporter
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD
    },
    tls: {
      rejectUnauthorized: false
    }
  });
};

// Send email function
exports.sendEmail = async (options) => {
  try {
    const transporter = createTransporter();

    const mailOptions = {
      from: process.env.EMAIL_FROM || 'MedPrep Pakistan <noreply@medprep.pk>',
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Email sent:', info.messageId);
    return info;
  } catch (error) {
    console.error('❌ Email sending failed:', error.message);
    throw error;
  }
};

// Send bulk emails
exports.sendBulkEmails = async (recipients, subject, htmlTemplate) => {
  try {
    const transporter = createTransporter();
    const results = [];

    for (const recipient of recipients) {
      try {
        const mailOptions = {
          from: process.env.EMAIL_FROM || 'MedPrep Pakistan <noreply@medprep.pk>',
          to: recipient.email,
          subject: subject,
          html: htmlTemplate(recipient)
        };

        const info = await transporter.sendMail(mailOptions);
        results.push({
          email: recipient.email,
          success: true,
          messageId: info.messageId
        });
        console.log(`✅ Email sent to ${recipient.email}`);
      } catch (error) {
        results.push({
          email: recipient.email,
          success: false,
          error: error.message
        });
        console.error(`❌ Failed to send email to ${recipient.email}:`, error.message);
      }
    }

    return results;
  } catch (error) {
    console.error('❌ Bulk email sending failed:', error.message);
    throw error;
  }
};