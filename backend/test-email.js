const nodemailer = require('nodemailer');

async function main() {
  // 1. Configure the transporter
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: 'pidoresearch@gmail.com', // Your actual Gmail address
      pass: 'lbrh ikzs mivj pcay'   // The 16-char App Password you just generated
    }
  });

  // 2. Define the email options
  const mailOptions = {
    from: 'pidoresearch@gmail.com',
    to: 'martalaabhiramreddy@gmail.com', // Sending to yourself to test
    subject: 'Pino App Password Test',
    text: 'If you see this, your backend is successfully connected to Gmail!'
  };

  // 3. Send the email
  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Email sent successfully!');
    console.log('Message ID:', info.messageId);
  } catch (error) {
    console.error('❌ Error sending email:', error);
  }
}

main();