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
  razorpay: {
    async createPayment({ amount, currency = 'INR', reference }) {
      const { keyId, keySecret } = env.razorpay;
      if (!keyId || !keySecret) {
        throw new Error('RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET must be configured');
      }
      const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const res = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: Math.round(Number(amount) * 100),
          currency,
          receipt: String(reference || `rcpt_${Date.now()}`).slice(0, 40),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error?.description || `Razorpay order creation failed (${res.status})`);
      }
      return {
        provider: 'razorpay',
        gatewayOrderId: data.id,
        amount,
        currency: data.currency || currency,
        reference: data.receipt || reference,
        status: data.status || 'created',
        keyId,
      };
    },
    async verifyPayment({ gatewayOrderId, gatewayPaymentId, gatewaySignature }) {
      const { keyId, keySecret } = env.razorpay;
      if (!keyId || !keySecret) {
        throw new Error('RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET must be configured');
      }
      if (gatewayPaymentId && gatewaySignature) {
        const expected = crypto
          .createHmac('sha256', keySecret)
          .update(`${gatewayOrderId}|${gatewayPaymentId}`)
          .digest('hex');
        const a = Buffer.from(String(gatewaySignature).trim());
        const b = Buffer.from(expected);
        if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
          return {
            provider: 'razorpay',
            gatewayOrderId,
            gatewayPaymentId,
            status: 'failed',
          };
        }
        return {
          provider: 'razorpay',
          gatewayOrderId,
          gatewayPaymentId,
          status: 'paid',
        };
      }
      // Fallback: query Razorpay API for order payments
      const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const res = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(gatewayOrderId)}/payments`, {
        headers: { Authorization: `Basic ${auth}` },
      });
      const data = await res.json().catch(() => ({}));
      const paidItem = (data.items || []).find((p) => p.status === 'captured' || p.status === 'authorized');
      if (!res.ok || !paidItem) {
        return {
          provider: 'razorpay',
          gatewayOrderId,
          gatewayPaymentId: gatewayPaymentId || null,
          status: 'failed',
        };
      }
      return {
        provider: 'razorpay',
        gatewayOrderId,
        gatewayPaymentId: paidItem.id,
        status: 'paid',
      };
    },
    async refund({ gatewayPaymentId, amount }) {
      const { keyId, keySecret } = env.razorpay;
      if (!keyId || !keySecret) {
        throw new Error('RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET must be configured');
      }
      const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const res = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(gatewayPaymentId)}/refund`, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: Math.round(Number(amount) * 100),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error?.description || `Razorpay refund failed (${res.status})`);
      }
      return {
        provider: 'razorpay',
        gatewayPaymentId,
        refundId: data.id,
        amount,
        status: 'refunded',
      };
    },
    verifyWebhookSignature({ rawBody, body, headers = {} }) {
      const secret = env.razorpay.webhookSecret;
      const sig = String(headers['x-razorpay-signature'] || '').trim();
      if (!secret || !sig) return false;
      const payloadToSign = rawBody || JSON.stringify(body || {});
      const expected = crypto.createHmac('sha256', secret).update(payloadToSign).digest('hex');
      const a = Buffer.from(sig);
      const b = Buffer.from(expected);
      return a.length === b.length && crypto.timingSafeEqual(a, b);
    },
    parseWebhookEvent(body = {}) {
      const event = String(body.event || '').toLowerCase();
      const entity = body.payload?.payment?.entity || {};
      const gatewayOrderId = entity.order_id || body.gatewayOrderId || null;
      const gatewayPaymentId = entity.id || body.gatewayPaymentId || null;
      const status = event.includes('fail') ? 'failed' : 'paid';
      return {
        provider: 'razorpay',
        event,
        gatewayOrderId,
        gatewayPaymentId,
        status,
        reason: entity.error_description || body.reason || null,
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
