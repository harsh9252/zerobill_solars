import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let gmailTransporter = null;
const getGmailTransporter = () => {
  if (!gmailTransporter) {
    if (!env.email.user || !env.email.pass) {
      throw new Error('EMAIL_USER and EMAIL_APP_PASSWORD must be set when EMAIL_PROVIDER=gmail');
    }
    gmailTransporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      requireTLS: true,
      family: 4,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
      auth: {
        user: env.email.user,
        pass: env.email.pass,
      },
    });
  }
  return gmailTransporter;
};

const providers = {
  dev: {
    async sendEmail({ to, subject, html, text }) {
      console.log(`[DEV EMAIL] to ${to} | ${subject}\n${text || html || ''}`);
      return { provider: 'dev', delivered: true };
    },
  },
  gmail: {
    async sendEmail({ to, subject, html, text }) {
      const transporter = getGmailTransporter();
      const info = await transporter.sendMail({
        from: env.email.from || env.email.user,
        to,
        subject,
        text,
        html,
      });
      return { provider: 'gmail', delivered: true, messageId: info.messageId };
    },
  },
};

const impl = providers[env.providers.email];
if (!impl) throw new Error(`Unknown EMAIL_PROVIDER "${env.providers.email}"`);

export const sendEmail = (msg) => impl.sendEmail(msg);
