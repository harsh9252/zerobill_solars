// Payment gateway adapter. DEV mode simulates an instant successful online payment.
// Real gateway (Razorpay / Cashfree / ...) is added as another entry in `providers`.
import crypto from 'node:crypto';
import { env } from '../config/env.js';

const DEV_WEBHOOK_SECRET = process.env.PAYMENT_WEBHOOK_SECRET || env.jwtSecret;

export function computeDevWebhookSignature(payload) {
  const bodyStr = typeof payload === 'string' ? payload : JSON.stringify(payload || {});
  return crypto.createHmac('sha256', DEV_WEBHOOK_SECRET).update(bodyStr).digest('hex');
}

const providers = {
  dev: {
    async createPayment({ amount, currency = 'INR', reference }) {
      return {
        provider: 'dev',
        gatewayOrderId: `dev_${crypto.randomBytes(6).toString('hex')}`,
        amount,
        currency,
        reference,
        status: 'created',
      };
    },
    async verifyPayment({ gatewayOrderId }) {
      return {
        provider: 'dev',
        gatewayOrderId,
        gatewayPaymentId: `devpay_${crypto.randomBytes(6).toString('hex')}`,
        status: 'paid',
      };
    },
    async refund({ gatewayPaymentId, amount }) {
      return {
        provider: 'dev',
        gatewayPaymentId,
        refundId: `devref_${crypto.randomBytes(6).toString('hex')}`,
        amount,
        status: 'refunded',
      };
    },
    verifyWebhookSignature({ rawBody, body, headers = {} }) {
      const sig = String(
        headers['x-webhook-signature'] ||
          headers['x-zbe-signature'] ||
          headers['x-razorpay-signature'] ||
          ''
      ).trim();
      if (!sig) return false;
      const payloadToSign = rawBody || JSON.stringify(body || {});
      const expected = computeDevWebhookSignature(payloadToSign);
      const a = Buffer.from(sig);
      const b = Buffer.from(expected);
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        return true;
      }
      // Fallback check against canonical JSON.stringify(body) if whitespace differed
      if (rawBody && body) {
        const expectedObj = computeDevWebhookSignature(body);
        const c = Buffer.from(expectedObj);
        if (a.length === c.length && crypto.timingSafeEqual(a, c)) {
          return true;
        }
      }
      return false;
    },
    parseWebhookEvent(body = {}) {
      const event = String(body.event || 'payment.captured').toLowerCase();
      const gatewayOrderId = body.gatewayOrderId || body.orderId || body.payload?.order_id || null;
      const gatewayPaymentId =
        body.gatewayPaymentId ||
        body.paymentId ||
        body.payload?.payment_id ||
        `devpay_${crypto.randomBytes(6).toString('hex')}`;
      const status =
        event.includes('fail') || body.status === 'failed'
          ? 'failed'
          : 'paid';
      return {
        provider: 'dev',
        event,
        gatewayOrderId,
        gatewayPaymentId,
        status,
        reason: body.reason || null,
      };
    },
  },
};

const impl = providers[env.providers.payment];
if (!impl) throw new Error(`Unknown PAYMENT_PROVIDER "${env.providers.payment}"`);

export const createPayment = (args) => impl.createPayment(args);
export const verifyPayment = (args) => impl.verifyPayment(args);
export const refundPayment = (args) => impl.refund(args);
export const verifyWebhookSignature = (args) => impl.verifyWebhookSignature(args);
export const parseWebhookEvent = (body) => impl.parseWebhookEvent(body);
