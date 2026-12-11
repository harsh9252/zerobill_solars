import { env } from '../config/env.js';

const providers = {
  dev: {
    async sendEmail({ to, subject, html, text }) {
      console.log(`[DEV EMAIL] to ${to} | ${subject}\n${text || html || ''}`);
      return { provider: 'dev', delivered: true };
    },
  },
};

const impl = providers[env.providers.email];
if (!impl) throw new Error(`Unknown EMAIL_PROVIDER "${env.providers.email}"`);

export const sendEmail = (msg) => impl.sendEmail(msg);
