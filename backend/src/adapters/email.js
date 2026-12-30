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
  resend: {
    async sendEmail({ to, subject, html, text }) {
      if (!env.email.resendApiKey) {
        throw new Error('RESEND_API_KEY must be set when EMAIL_PROVIDER=resend');
      }
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.email.resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: env.email.from || 'Zero Bills <onboarding@resend.dev>',
          to: Array.isArray(to) ? to : [to],
          subject,
          html,
          text,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || `Resend API error (${res.status})`);
      }
      return { provider: 'resend', delivered: true, messageId: data.id };
    },
  },
  brevo: {
    async sendEmail({ to, subject, html, text }) {
      if (!env.email.brevoApiKey) {
        throw new Error('BREVO_API_KEY must be set when EMAIL_PROVIDER=brevo');
      }
      const senderEmail = env.email.from || env.email.user;
      if (!senderEmail) {
        throw new Error('EMAIL_FROM (or EMAIL_USER) must be set when EMAIL_PROVIDER=brevo');
      }
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': env.email.brevoApiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          sender: { name: 'Zero Bills', email: senderEmail },
          to: (Array.isArray(to) ? to : [to]).map((email) => ({ email })),
          subject,
          htmlContent: html,
          textContent: text,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || `Brevo API error (${res.status})`);
      }
      return { provider: 'brevo', delivered: true, messageId: data.messageId };
    },
  },
};

const impl = providers[env.providers.email];
if (!impl) throw new Error(`Unknown EMAIL_PROVIDER "${env.providers.email}"`);

export const sendEmail = (msg) => impl.sendEmail(msg);
