const { sendEmail } = require('./emailService');

// Test email function for development
const sendTestEmail = async () => {
  try {
    console.log('📧 Sending test email...');
    
    const result = await sendEmail({
      to: process.env.ADMIN_EMAIL || 'test@example.com',
      subject: 'MedPrep Pakistan - Email Service Test',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #185FA5 0%, #534AB7 100%); color: white; padding: 30px; border-radius: 10px; text-align: center;">
            <h1>✅ Email Service Working!</h1>
          </div>
          <div style="padding: 30px; background: #f8f9fa; margin-top: 20px; border-radius: 10px;">
            <p>Congratulations! Your email service is configured correctly.</p>
            <p><strong>Server Details:</strong></p>
            <ul>
              <li>Host: ${process.env.EMAIL_HOST}</li>
              <li>Port: ${process.env.EMAIL_PORT}</li>
              <li>From: ${process.env.EMAIL_FROM}</li>
            </ul>
            <p style="margin-top: 20px; color: #666;">
              This is a test email from MedPrep Pakistan application.
            </p>
          </div>
          <div style="text-align: center; padding: 20px; color: #999; font-size: 12px;">
            <p>© ${new Date().getFullYear()} MedPrep Pakistan</p>
          </div>
        </div>
      `
    });

    console.log('✅ Test email sent successfully!');
    console.log('Message ID:', result.messageId);
    return true;
  } catch (error) {
    console.error('❌ Test email failed:', error.message);
    return false;
  }
};

module.exports = { sendTestEmail };