// SMS / OTP adapter. Real provider (MSG91, Twilio, ...) is plugged in here later; callers never change.
import { env } from '../config/env.js';

const providers = {
  dev: {
    async sendOtp(phone, code, purpose = 'login') {
      console.log(`\n[DEV SMS] OTP for +91-${phone} (${purpose}): ${code}\n`);
      return { provider: 'dev', delivered: true };
    },
    async sendSms(phone, message) {
      console.log(`[DEV SMS] to +91-${phone}: ${message}`);
      return { provider: 'dev', delivered: true };
    },
  },
  // msg91: { async sendOtp(phone, code) { ... }, async sendSms(phone, message) { ... } },
};

const impl = providers[env.providers.sms];
if (!impl) throw new Error(`Unknown SMS_PROVIDER "${env.providers.sms}"`);

export const sendOtp = (phone, code, purpose) => impl.sendOtp(phone, code, purpose);
export const sendSms = (phone, message) => impl.sendSms(phone, message);
