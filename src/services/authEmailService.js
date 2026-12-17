const nodemailer = require('nodemailer');

class EmailTransportUnavailableError extends Error {
  constructor() {
    super('Authentication email delivery is not configured.');
    this.name = 'EmailTransportUnavailableError';
    this.code = 'SMTP_NOT_CONFIGURED';
  }
}

function createAuthEmailService(config) {
  const outbox = [];
  const transporter = config.smtpHost
    ? nodemailer.createTransport({
      host: config.smtpHost,
      port: config.smtpPort,
      secure: config.smtpSecure,
      auth: config.smtpUser ? { user: config.smtpUser, pass: config.smtpPassword } : undefined
    })
    : null;

  async function send(message) {
    const completeMessage = { from: config.smtpFrom || 'StudyHub <no-reply@localhost>', ...message };
    if (transporter) return transporter.sendMail(completeMessage);
    if (config.isProduction) throw new EmailTransportUnavailableError();
    outbox.push({
      to: completeMessage.to,
      subject: completeMessage.subject,
      text: completeMessage.text,
      createdAt: new Date().toISOString()
    });
    return { accepted: [completeMessage.to], messageId: `local-${outbox.length}` };
  }

  return Object.freeze({
    sendVerification({ email, fullName, url, language = 'vi' }) {
      const english = language === 'en';
      return send({
        to: email,
        subject: english ? 'Verify your StudyHub email' : 'Xác minh email StudyHub',
        text: english
          ? `Hello ${fullName},\n\nOpen this link to verify your StudyHub email:\n${url}\n\nThis link expires in one hour. If you did not request it, ignore this email.`
          : `Xin chào ${fullName},\n\nHãy mở liên kết sau để xác minh email StudyHub:\n${url}\n\nLiên kết có hiệu lực trong một giờ. Nếu bạn không yêu cầu, hãy bỏ qua email này.`
      });
    },
    sendPasswordReset({ email, fullName, url, language = 'vi' }) {
      const english = language === 'en';
      return send({
        to: email,
        subject: english ? 'Reset your StudyHub password' : 'Đặt lại mật khẩu StudyHub',
        text: english
          ? `Hello ${fullName},\n\nOpen this link to reset your StudyHub password:\n${url}\n\nThis link expires in one hour. If you did not request it, ignore this email.`
          : `Xin chào ${fullName},\n\nHãy mở liên kết sau để đặt lại mật khẩu StudyHub:\n${url}\n\nLiên kết có hiệu lực trong một giờ. Nếu bạn không yêu cầu, hãy bỏ qua email này.`
      });
    },
    getOutbox() {
      return outbox.map((message) => ({ ...message }));
    }
  });
}

module.exports = { createAuthEmailService, EmailTransportUnavailableError };
