// Payments, Invoices, Wallet & Settlements API client
import { fetchApi, fetchAuthorizedFileUrl } from './client.js';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/+$/, '');

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      qs.set(k, String(v).trim());
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const getProjectPayments = async (codeOrId) => {
  return await fetchApi(`/payments/project/${encodeURIComponent(codeOrId)}`);
};

export const listMyPayments = async (params = {}) => {
  return await fetchApi(`/payments/mine${buildQuery(params)}`);
};

export const payMilestone = async (
  milestoneOrScheduleId,
  { method = 'online', flow = 'instant', amount, utrReference, idempotencyKey, file } = {}
) => {
  if (file) {
    const formData = new FormData();
    formData.append('method', method);
    if (flow) formData.append('flow', flow);
    if (amount !== undefined && amount !== null && amount !== '') formData.append('amount', String(amount));
    if (utrReference) formData.append('utrReference', utrReference);
    if (idempotencyKey) formData.append('idempotencyKey', idempotencyKey);
    formData.append('file', file);
    return await fetchApi(`/payments/milestone/${encodeURIComponent(milestoneOrScheduleId)}/pay`, {
      method: 'POST',
      formData,
    });
  }
  return await fetchApi(`/payments/milestone/${encodeURIComponent(milestoneOrScheduleId)}/pay`, {
    method: 'POST',
    body: {
      method,
      flow,
      ...(amount !== undefined && amount !== null && amount !== '' ? { amount: Number(amount) } : {}),
      ...(utrReference ? { utrReference } : {}),
      ...(idempotencyKey ? { idempotencyKey } : {}),
    },
  });
};

export const submitMilestoneProof = async (
  milestoneOrScheduleId,
  { amount, utrReference, idempotencyKey, file } = {}
) => {
  if (file) {
    const formData = new FormData();
    if (amount !== undefined && amount !== null && amount !== '') formData.append('amount', String(amount));
    if (utrReference) formData.append('utrReference', utrReference);
    if (idempotencyKey) formData.append('idempotencyKey', idempotencyKey);
    formData.append('file', file);
    return await fetchApi(`/payments/milestone/${encodeURIComponent(milestoneOrScheduleId)}/proof`, {
      method: 'POST',
      formData,
    });
  }
  return await fetchApi(`/payments/milestone/${encodeURIComponent(milestoneOrScheduleId)}/proof`, {
    method: 'POST',
    body: {
      ...(amount !== undefined && amount !== null && amount !== '' ? { amount: Number(amount) } : {}),
      ...(utrReference ? { utrReference } : {}),
      ...(idempotencyKey ? { idempotencyKey } : {}),
    },
  });
};

// Backward-compatible alias
export const payMilestoneSchedule = payMilestone;

export const payNonProjectFee = async (payload) => {
  return await fetchApi('/payments/fee', {
    method: 'POST',
    body: payload,
  });
};

export const createRazorpayOrder = async ({ amount, currency = 'INR', reference } = {}) => {
  return await fetchApi('/payments/razorpay/order', {
    method: 'POST',
    body: { amount: Number(amount), currency, ...(reference ? { reference } : {}) },
  });
};

export const verifyRazorpayPayment = async ({
  razorpay_order_id,
  razorpay_payment_id,
  razorpay_signature,
}) => {
  return await fetchApi('/payments/razorpay/verify', {
    method: 'POST',
    body: { razorpay_order_id, razorpay_payment_id, razorpay_signature },
  });
};

export const openRazorpayCheckout = ({
  keyId,
  amount,
  currency = 'INR',
  orderId,
  name = 'ZeroBills Solar',
  description = 'Payment',
  prefill = {},
}) => {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.Razorpay) {
      reject(new Error('Razorpay Checkout SDK failed to load. Please refresh and try again.'));
      return;
    }
    const rzp = new window.Razorpay({
      key: keyId,
      amount: Math.round(Number(amount) * 100),
      currency,
      name,
      description,
      order_id: orderId,
      prefill,
      theme: { color: '#16a34a' },
      handler: (response) => resolve(response),
      modal: {
        ondismiss: () => reject(new Error('Payment cancelled by user')),
      },
    });
    rzp.on('payment.failed', (resp) => {
      reject(new Error(resp?.error?.description || 'Payment failed'));
    });
    rzp.open();
  });
};

export const listMyInvoices = async (params = {}) => {
  return await fetchApi(`/payments/invoices${buildQuery(params)}`);
};

export const getInvoicePdfUrl = (invoiceId) => {
  return `${API_URL}/payments/invoices/${encodeURIComponent(invoiceId)}/pdf`;
};

export const downloadInvoicePdf = async (invoiceId, filename) => {
  const url = getInvoicePdfUrl(invoiceId);
  const blobUrl = await fetchAuthorizedFileUrl(url);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename || `invoice-${invoiceId}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
};

export const getVendorPaymentSummary = async () => {
  return await fetchApi('/payments/vendor/summary');
};

export const confirmVendorSettlement = async (settlementId) => {
  return await fetchApi(`/payments/vendor/settlements/${encodeURIComponent(settlementId)}/confirm`, {
    method: 'POST',
  });
};
