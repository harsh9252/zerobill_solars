import crypto from 'node:crypto';
import fs from 'node:fs';
import { query, queryOne, withTransaction } from '../../config/db.js';
import { badRequest, notFound, forbidden, unauthorized } from '../../utils/response.js';
import {
  createPayment,
  verifyPayment,
  refundPayment,
  verifyWebhookSignature,
  parseWebhookEvent,
} from '../../adapters/paymentGateway.js';
import { relPath } from '../../middlewares/upload.js';
import { notify, notifyAdmins } from '../../services/notify.js';
import { getNumber } from '../../services/settings.js';
import { generateInvoicePdf } from '../../utils/invoicePdf.js';
import { getFilePath, fileExists } from '../../services/files.js';

const round2 = (n) => Math.round((Number(n || 0) + Number.EPSILON) * 100) / 100;

async function safeNotify(fn) {
  try {
    await fn();
  } catch (err) {
    console.error('[payments.notify]', err.message);
  }
}

function projectWhereByCodeOrId(codeOrId, alias = 'p') {
  const s = String(codeOrId).trim();
  if (/^\d+$/.test(s)) {
    return { clause: `(${alias}.project_code = ? OR ${alias}.id = ?)`, params: [s, Number(s)] };
  }
  return { clause: `${alias}.project_code = ?`, params: [s] };
}

async function userHasFinancePerm(userId) {
  const row = await queryOne(
    `SELECT 1 FROM user_roles ur
     JOIN roles r ON ur.role_id = r.id
     JOIN role_permissions rp ON r.id = rp.role_id
     JOIN permissions p ON rp.permission_id = p.id
     WHERE ur.user_id = ? AND r.is_admin = 1
       AND p.code IN ('payments.verify', 'settlements.release', 'projects.manage', 'reports.view')
     LIMIT 1`,
    [userId]
  );
  return Boolean(row);
}

export function generateInvoiceNo(prefix = 'INV') {
  const y = new Date().getFullYear();
  const rnd = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${y}-${rnd}`;
}

export function splitInclusiveGst(totalAmount, gstPercent) {
  const total = round2(totalAmount);
  const pct = Number(gstPercent || 0);
  if (pct <= 0 || total <= 0) {
    return { subtotal: total, gstPercent: 0, gstAmount: 0, total };
  }
  const subtotal = round2(total / (1 + pct / 100));
  const gstAmount = round2(total - subtotal);
  return { subtotal, gstPercent: pct, gstAmount, total };
}

async function resolveCustomerScheduleLocked(conn, customerId, idOrMilestoneId) {
  const [[row]] = await conn.query(
    `SELECT ps.*, p.customer_id, p.vendor_id, p.project_code, p.title AS project_title,
            p.status AS project_status, p.total_amount, p.platform_fee,
            v.user_id AS vendor_user_id, v.company_name AS vendor_company_name
     FROM payment_schedules ps
     JOIN projects p ON ps.project_id = p.id
     JOIN vendors v ON p.vendor_id = v.id
     WHERE (ps.id = ? OR ps.milestone_id = ?) AND p.customer_id = ?
     ORDER BY (ps.id = ?) DESC
     LIMIT 1
     FOR UPDATE`,
    [idOrMilestoneId, idOrMilestoneId, customerId, idOrMilestoneId]
  );
  if (row) return row;

  // Check if schedule exists at all (to return 403 vs 404 accurately)
  const [[anyRow]] = await conn.query(
    `SELECT ps.id FROM payment_schedules ps WHERE ps.id = ? OR ps.milestone_id = ? LIMIT 1`,
    [idOrMilestoneId, idOrMilestoneId]
  );
  if (anyRow) {
    throw forbidden('You do not have access to this payment schedule');
  }
  throw notFound('Payment schedule not found');
}

async function ensureVendorWalletLocked(conn, vendorId) {
  await conn.query(
    'INSERT IGNORE INTO vendor_wallets (vendor_id, balance, pending_balance) VALUES (?, 0, 0)',
    [vendorId]
  );
  const [[wallet]] = await conn.query(
    'SELECT vendor_id, balance, pending_balance FROM vendor_wallets WHERE vendor_id = ? FOR UPDATE',
    [vendorId]
  );
  return wallet;
}

/**
 * Transitions a verified milestone payment inside an open transaction:
 * - updates payment_schedules & project_milestones
 * - starts project if awaiting_start
 * - creates customer_receipt invoice
 * - creates pending settlement with exact remainder-safe proportional platform fee
 * - adds net_amount to vendor_wallets.pending_balance
 */
async function settleVerifiedSchedulePayment(
  conn,
  { paymentId, project, schedule, paidAmount, actorId, gstPercent = 0 }
) {
  const [[sumRow]] = await conn.query(
    `SELECT COALESCE(SUM(amount), 0) AS total_paid
     FROM payments
     WHERE schedule_id = ? AND status = 'verified'`,
    [schedule.id]
  );
  const totalPaidOnSchedule = Number(sumRow?.total_paid || 0);
  const scheduleAmount = Number(schedule.amount || 0);
  const isFullyPaid = totalPaidOnSchedule >= scheduleAmount - 0.01;
  const nextSchedStatus = isFullyPaid ? 'paid' : 'partially_paid';

  await conn.query('UPDATE payment_schedules SET status = ? WHERE id = ?', [nextSchedStatus, schedule.id]);

  if (schedule.milestone_id && isFullyPaid) {
    await conn.query(
      `UPDATE project_milestones
       SET status = IF(status IN ('verified', 'completed'), status, 'paid')
       WHERE id = ?`,
      [schedule.milestone_id]
    );

    const [[nextSched]] = await conn.query(
      `SELECT id, milestone_id FROM payment_schedules
       WHERE project_id = ? AND seq > ? AND status = 'upcoming'
       ORDER BY seq ASC LIMIT 1 FOR UPDATE`,
      [project.id, schedule.seq]
    );
    if (nextSched) {
      await conn.query("UPDATE payment_schedules SET status = 'due' WHERE id = ?", [nextSched.id]);
      if (nextSched.milestone_id) {
        await conn.query(
          "UPDATE project_milestones SET status = 'due' WHERE id = ? AND status = 'upcoming'",
          [nextSched.milestone_id]
        );
      }
    }
  }

  if (project.status === 'awaiting_start') {
    await conn.query(
      `UPDATE projects
       SET status = 'in_progress', started_at = COALESCE(started_at, NOW()), updated_at = NOW()
       WHERE id = ?`,
      [project.id]
    );
    await conn.query(
      `INSERT INTO project_status_history (project_id, from_status, to_status, remarks, actor_id)
       VALUES (?, 'awaiting_start', 'in_progress', ?, ?)`,
      [project.id, `First milestone payment verified (${schedule.title})`, actorId]
    );
  }

  // Create customer receipt invoice (idempotent per payment_id)
  const [[existingInv]] = await conn.query(
    "SELECT id, invoice_no FROM invoices WHERE payment_id = ? AND invoice_type = 'customer_receipt' LIMIT 1",
    [paymentId]
  );
  let invoiceId = existingInv?.id || null;
  let invoiceNo = existingInv?.invoice_no || null;

  const gstSplit = splitInclusiveGst(paidAmount, gstPercent);
  if (!existingInv) {
    invoiceNo = generateInvoiceNo('INV');
    const [invIns] = await conn.query(
      `INSERT INTO invoices
       (invoice_no, invoice_type, payment_id, project_code, billed_to_user_id, subtotal, gst_percent, gst_amount, total, note)
       VALUES (?, 'customer_receipt', ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        invoiceNo,
        paymentId,
        project.project_code,
        project.customer_id,
        gstSplit.subtotal,
        gstSplit.gstPercent,
        gstSplit.gstAmount,
        gstSplit.total,
        `Milestone ${schedule.seq}: ${schedule.title}`,
      ]
    );
    invoiceId = invIns.insertId;
  }

  await conn.query('UPDATE payments SET gst_amount = ? WHERE id = ?', [gstSplit.gstAmount, paymentId]);

  // Exact proportional platform fee deduction (remainder-safe so sum of milestone fees === project.platform_fee)
  const [[existingSet]] = await conn.query('SELECT id FROM settlements WHERE payment_id = ? LIMIT 1', [paymentId]);
  let netAmount = 0;
  let proportionalFee = 0;

  if (!existingSet) {
    const projectTotal = Number(project.total_amount || 0);
    const totalFee = Number(project.platform_fee || 0);

    const [[prevAlloc]] = await conn.query(
      `SELECT COALESCE(SUM(gross_amount), 0) AS alloc_gross,
              COALESCE(SUM(platform_fee), 0) AS alloc_fee
       FROM settlements
       WHERE project_id = ? AND status != 'failed'`,
      [project.id]
    );
    const allocGross = Number(prevAlloc?.alloc_gross || 0);
    const allocFee = Number(prevAlloc?.alloc_fee || 0);

    if (projectTotal > 0 && totalFee > 0) {
      if (allocGross + paidAmount >= projectTotal - 0.01) {
        proportionalFee = round2(Math.max(0, totalFee - allocFee));
      } else {
        proportionalFee = round2((paidAmount / projectTotal) * totalFee);
      }
    }
    netAmount = round2(Math.max(0, paidAmount - proportionalFee));

    await conn.query(
      `INSERT INTO settlements
       (project_id, project_code, vendor_id, payment_id, schedule_id, milestone_id, gross_amount, platform_fee, net_amount, status, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
      [
        project.id,
        project.project_code,
        project.vendor_id,
        paymentId,
        schedule.id,
        schedule.milestone_id || null,
        paidAmount,
        proportionalFee,
        netAmount,
        `Milestone ${schedule.seq}: ${schedule.title}`,
      ]
    );

    await ensureVendorWalletLocked(conn, project.vendor_id);
    await conn.query(
      'UPDATE vendor_wallets SET pending_balance = pending_balance + ? WHERE vendor_id = ?',
      [netAmount, project.vendor_id]
    );
  }

  return { invoiceId, invoiceNo, netAmount, proportionalFee };
}

async function notifyPaymentVerified({ customerId, vendorUserId, paymentId, projectCode, amount, netAmount }) {
  await safeNotify(() =>
    notify({
      userId: customerId,
      templateKey: 'payment.verified',
      channels: ['in_app'],
      substitutions: { amount: String(amount), projectCode },
      data: { paymentId, projectCode },
    })
  );
  if (vendorUserId) {
    await safeNotify(() =>
      notify({
        userId: vendorUserId,
        templateKey: 'payment.received_vendor',
        channels: ['in_app'],
        substitutions: {
          amount: String(amount),
          netAmount: String(netAmount ?? amount),
          projectCode,
        },
        data: { paymentId, projectCode },
      })
    );
  }
}

// ============ PROJECT SCHEDULE & CUSTOMER PAYMENTS ============

export async function getProjectPayments(user, codeOrId) {
  const { clause, params } = projectWhereByCodeOrId(codeOrId, 'p');
  const project = await queryOne(
    `SELECT p.id, p.project_code, p.customer_id, p.vendor_id, p.total_amount, p.platform_fee,
            p.capacity_kw, p.status, v.user_id AS vendor_user_id, v.company_name AS vendor_company_name
     FROM projects p
     JOIN vendors v ON p.vendor_id = v.id
     WHERE ${clause} LIMIT 1`,
    params
  );
  if (!project) throw notFound('Project not found');

  const isMember = project.customer_id === user.id || project.vendor_user_id === user.id;
  const isAdmin = isMember ? false : await userHasFinancePerm(user.id);
  if (!isMember && !isAdmin) {
    throw forbidden('You do not have access to this project payments');
  }

  const [schedules, payments, invoices, settlements, feeLedger] = await Promise.all([
    query('SELECT * FROM payment_schedules WHERE project_id = ? ORDER BY seq ASC', [project.id]),
    query(
      `SELECT pay.*, pp.utr_reference, pp.file_path AS proof_file_path,
              inv.id AS invoice_id, inv.invoice_no
       FROM payments pay
       LEFT JOIN payment_proofs pp ON pp.payment_id = pay.id
       LEFT JOIN invoices inv ON inv.payment_id = pay.id AND inv.invoice_type = 'customer_receipt'
       WHERE pay.project_id = ?
       ORDER BY pay.created_at DESC, pay.id DESC`,
      [project.id]
    ),
    query(
      `SELECT * FROM invoices
       WHERE project_code = ?
       ORDER BY issued_at DESC, id DESC`,
      [project.project_code]
    ),
    query(
      `SELECT * FROM settlements
       WHERE project_id = ?
       ORDER BY created_at DESC, id DESC`,
      [project.id]
    ),
    query(
      `SELECT * FROM platform_fee_ledger
       WHERE project_id = ?
       ORDER BY created_at DESC, id DESC`,
      [project.id]
    ),
  ]);

  const paidBySchedule = {};
  const pendingProofBySchedule = {};
  for (const p of payments) {
    if (!p.schedule_id) continue;
    if (p.status === 'verified') {
      paidBySchedule[p.schedule_id] = round2((paidBySchedule[p.schedule_id] || 0) + Number(p.amount || 0));
    } else if (p.status === 'proof_submitted' || p.status === 'pending') {
      pendingProofBySchedule[p.schedule_id] = p;
    }
  }

  const paidAmount = round2(
    payments
      .filter((p) => p.status === 'verified' && p.fee_type === 'milestone')
      .reduce((sum, p) => sum + Number(p.amount || 0), 0)
  );
  const proofSubmittedAmount = round2(
    payments
      .filter((p) => p.status === 'proof_submitted' && p.fee_type === 'milestone')
      .reduce((sum, p) => sum + Number(p.amount || 0), 0)
  );
  const refundedAmount = round2(
    payments
      .filter((p) => p.status === 'refunded' && p.fee_type === 'milestone')
      .reduce((sum, p) => sum + Number(p.amount || 0), 0)
  );

  const vendorSettled = round2(
    settlements.filter((s) => s.status === 'released').reduce((sum, s) => sum + Number(s.net_amount || 0), 0)
  );
  const vendorPendingRelease = round2(
    settlements
      .filter((s) => ['pending', 'approved'].includes(s.status))
      .reduce((sum, s) => sum + Number(s.net_amount || 0), 0)
  );
  const platformFeeAllocated = round2(
    settlements.filter((s) => s.status !== 'failed').reduce((sum, s) => sum + Number(s.platform_fee || 0), 0)
  );
  const platformFeeCollected = round2(
    feeLedger.filter((f) => f.entry_type === 'fee_collected').reduce((sum, f) => sum + Number(f.amount || 0), 0)
  );

  const canSeeSettlements = isAdmin || project.vendor_user_id === user.id;

  return {
    projectCode: project.project_code,
    totalAmount: Number(project.total_amount),
    platformFee: Number(project.platform_fee || 0),
    paidAmount,
    proofSubmittedAmount,
    pendingAmount: Math.max(0, round2(Number(project.total_amount) - paidAmount)),
    reconciliation: {
      customerPaid: paidAmount,
      platformFeeAllocated,
      platformFeeCollected,
      vendorSettled,
      vendorPendingRelease,
      refundedAmount,
      reconciled: Math.abs(paidAmount - (platformFeeAllocated + vendorSettled + vendorPendingRelease)) < 0.02,
    },
    schedules: schedules.map((s) => {
      const schedPaid = paidBySchedule[s.id] || 0;
      const pendingPay = pendingProofBySchedule[s.id] || null;
      return {
        id: s.id,
        milestoneId: s.milestone_id,
        seq: s.seq,
        title: s.title,
        percent: Number(s.percent),
        amount: Number(s.amount),
        paidAmount: schedPaid,
        remainingAmount: Math.max(0, round2(Number(s.amount) - schedPaid)),
        hasPendingProof: Boolean(pendingPay && pendingPay.status === 'proof_submitted'),
        pendingPaymentId: pendingPay?.id || null,
        dueOn: s.due_on,
        status: s.status,
      };
    }),
    payments: payments.map((p) => ({
      id: p.id,
      feeType: p.fee_type,
      projectCode: p.project_code,
      scheduleId: p.schedule_id,
      amount: Number(p.amount),
      gstAmount: Number(p.gst_amount || 0),
      method: p.method,
      status: p.status,
      gatewayProvider: p.gateway_provider,
      gatewayOrderId: p.gateway_order_id,
      gatewayPaymentId: p.gateway_payment_id,
      utrReference: p.utr_reference || null,
      proofFilePath: p.proof_file_path || null,
      invoiceId: p.invoice_id || null,
      invoiceNo: p.invoice_no || null,
      verifiedAt: p.verified_at,
      rejectReason: p.reject_reason || null,
      createdAt: p.created_at,
    })),
    invoices: invoices.map((inv) => ({
      id: inv.id,
      invoiceNo: inv.invoice_no,
      invoiceType: inv.invoice_type,
      paymentId: inv.payment_id,
      projectCode: inv.project_code,
      subtotal: Number(inv.subtotal),
      gstPercent: Number(inv.gst_percent || 0),
      gstAmount: Number(inv.gst_amount || 0),
      total: Number(inv.total),
      issuedAt: inv.issued_at,
    })),
    ...(canSeeSettlements
      ? {
          settlements: settlements.map((s) => ({
            id: s.id,
            paymentId: s.payment_id,
            scheduleId: s.schedule_id,
            milestoneId: s.milestone_id,
            grossAmount: Number(s.gross_amount),
            platformFee: Number(s.platform_fee),
            netAmount: Number(s.net_amount),
            status: s.status,
            payoutReference: s.payout_reference,
            releasedAt: s.released_at,
            vendorConfirmedAt: s.vendor_confirmed_at,
            createdAt: s.created_at,
          })),
        }
      : {}),
  };
}

export async function payMilestoneSchedule(
  customerId,
  scheduleOrMilestoneId,
  { method = 'online', flow = 'instant', amount, utrReference, idempotencyKey } = {},
  proofFile = null
) {
  if (method === 'offline') {
    return submitMilestoneProof(customerId, scheduleOrMilestoneId, { amount, utrReference, idempotencyKey }, proofFile);
  }

  const idem = idempotencyKey || null;
  if (idem) {
    const existing = await queryOne('SELECT * FROM payments WHERE idempotency_key = ? LIMIT 1', [idem]);
    if (existing) {
      const inv = await queryOne("SELECT id, invoice_no FROM invoices WHERE payment_id = ? LIMIT 1", [existing.id]);
      return {
        id: existing.id,
        projectCode: existing.project_code,
        scheduleId: existing.schedule_id,
        amount: Number(existing.amount),
        method: existing.method,
        status: existing.status,
        gatewayOrderId: existing.gateway_order_id || null,
        gatewayPaymentId: existing.gateway_payment_id || null,
        invoiceId: inv?.id || null,
        invoiceNo: inv?.invoice_no || null,
        idempotentReplay: true,
      };
    }
  }

  const gstPercent = await getNumber('gst_percent', 18);

  const out = await withTransaction(async (conn) => {
    const schedule = await resolveCustomerScheduleLocked(conn, customerId, scheduleOrMilestoneId);
    if (['cancelled', 'completed'].includes(schedule.project_status)) {
      throw badRequest(`Cannot make payment while project status is "${schedule.project_status}"`);
    }
    if (schedule.status === 'paid') {
      throw badRequest('This milestone schedule is already paid');
    }

    const [[alreadyPaidRow]] = await conn.query(
      `SELECT COALESCE(SUM(amount), 0) AS paid_sum FROM payments WHERE schedule_id = ? AND status = 'verified'`,
      [schedule.id]
    );
    const remaining = Math.max(0, round2(Number(schedule.amount) - Number(alreadyPaidRow?.paid_sum || 0)));
    if (remaining <= 0) {
      throw badRequest('No remaining balance on this milestone');
    }

    const payAmount = amount !== undefined ? round2(Math.min(Number(amount), remaining)) : remaining;
    if (payAmount <= 0) {
      throw badRequest('Invalid payment amount');
    }

    const order = await createPayment({
      amount: payAmount,
      currency: 'INR',
      reference: `ms_${schedule.project_code}_${schedule.seq}`,
    });

    if (flow === 'order') {
      const [ins] = await conn.query(
        `INSERT INTO payments
         (payer_id, fee_type, project_id, project_code, schedule_id, amount, gst_amount, method, status,
          gateway_provider, gateway_order_id, idempotency_key)
         VALUES (?, 'milestone', ?, ?, ?, ?, 0, 'online', 'pending', ?, ?, ?)`,
        [
          customerId,
          schedule.project_id,
          schedule.project_code,
          schedule.id,
          payAmount,
          order.provider || 'dev',
          order.gatewayOrderId,
          idem,
        ]
      );
      return {
        paymentId: ins.insertId,
        scheduleId: schedule.id,
        projectCode: schedule.project_code,
        customerId,
        vendorUserId: schedule.vendor_user_id,
        amount: payAmount,
        method: 'online',
        status: 'pending',
        provider: order.provider || 'dev',
        keyId: order.keyId || null,
        gatewayOrderId: order.gatewayOrderId,
        gatewayPaymentId: null,
        invoiceId: null,
        invoiceNo: null,
      };
    }

    const verified = await verifyPayment({ gatewayOrderId: order.gatewayOrderId });
    if (verified.status !== 'paid') {
      throw badRequest('Payment gateway verification failed');
    }

    const [ins] = await conn.query(
      `INSERT INTO payments
       (payer_id, fee_type, project_id, project_code, schedule_id, amount, gst_amount, method, status,
        gateway_provider, gateway_order_id, gateway_payment_id, idempotency_key, verified_at)
       VALUES (?, 'milestone', ?, ?, ?, ?, 0, 'online', 'verified', ?, ?, ?, ?, NOW())`,
      [
        customerId,
        schedule.project_id,
        schedule.project_code,
        schedule.id,
        payAmount,
        verified.provider || order.provider || 'dev',
        order.gatewayOrderId,
        verified.gatewayPaymentId,
        idem,
      ]
    );

    const settled = await settleVerifiedSchedulePayment(conn, {
      paymentId: ins.insertId,
      project: {
        id: schedule.project_id,
        project_code: schedule.project_code,
        customer_id: schedule.customer_id,
        vendor_id: schedule.vendor_id,
        status: schedule.project_status,
        total_amount: schedule.total_amount,
        platform_fee: schedule.platform_fee,
      },
      schedule,
      paidAmount: payAmount,
      actorId: customerId,
      gstPercent,
    });

    return {
      paymentId: ins.insertId,
      scheduleId: schedule.id,
      projectId: schedule.project_id,
      projectCode: schedule.project_code,
      customerId,
      vendorUserId: schedule.vendor_user_id,
      amount: payAmount,
      netAmount: settled.netAmount,
      method: 'online',
      status: 'verified',
      gatewayOrderId: order.gatewayOrderId,
      gatewayPaymentId: verified.gatewayPaymentId,
      invoiceId: settled.invoiceId,
      invoiceNo: settled.invoiceNo,
    };
  });

  if (out.status === 'verified') {
    await notifyPaymentVerified({
      customerId: out.customerId,
      vendorUserId: out.vendorUserId,
      paymentId: out.paymentId,
      projectCode: out.projectCode,
      amount: out.amount,
      netAmount: out.netAmount,
    });
  }

  return {
    id: out.paymentId,
    projectCode: out.projectCode,
    scheduleId: out.scheduleId,
    amount: out.amount,
    method: out.method,
    status: out.status,
    gatewayOrderId: out.gatewayOrderId || null,
    gatewayPaymentId: out.gatewayPaymentId || null,
    invoiceId: out.invoiceId || null,
    invoiceNo: out.invoiceNo || null,
  };
}

export async function submitMilestoneProof(
  customerId,
  scheduleOrMilestoneId,
  { amount, utrReference, idempotencyKey } = {},
  proofFile = null
) {
  if (!utrReference && !proofFile) {
    throw badRequest('Provide a UTR reference or payment proof file for offline payments');
  }

  const idem = idempotencyKey || null;
  if (idem) {
    const existing = await queryOne('SELECT * FROM payments WHERE idempotency_key = ? LIMIT 1', [idem]);
    if (existing) {
      return {
        id: existing.id,
        projectCode: existing.project_code,
        scheduleId: existing.schedule_id,
        amount: Number(existing.amount),
        method: existing.method,
        status: existing.status,
        idempotentReplay: true,
      };
    }
  }

  const out = await withTransaction(async (conn) => {
    const schedule = await resolveCustomerScheduleLocked(conn, customerId, scheduleOrMilestoneId);
    if (['cancelled', 'completed'].includes(schedule.project_status)) {
      throw badRequest(`Cannot submit payment proof while project status is "${schedule.project_status}"`);
    }
    if (schedule.status === 'paid') {
      throw badRequest('This milestone schedule is already paid');
    }

    const [[alreadyPaidRow]] = await conn.query(
      `SELECT COALESCE(SUM(amount), 0) AS paid_sum FROM payments WHERE schedule_id = ? AND status = 'verified'`,
      [schedule.id]
    );
    const remaining = Math.max(0, round2(Number(schedule.amount) - Number(alreadyPaidRow?.paid_sum || 0)));
    if (remaining <= 0) {
      throw badRequest('No remaining balance on this milestone');
    }

    const payAmount = amount !== undefined ? round2(Math.min(Number(amount), remaining)) : remaining;
    if (payAmount <= 0) {
      throw badRequest('Invalid payment amount');
    }

    const [ins] = await conn.query(
      `INSERT INTO payments
       (payer_id, fee_type, project_id, project_code, schedule_id, amount, gst_amount, method, status, idempotency_key)
       VALUES (?, 'milestone', ?, ?, ?, ?, 0, 'offline', 'proof_submitted', ?)`,
      [customerId, schedule.project_id, schedule.project_code, schedule.id, payAmount, idem]
    );

    await conn.query(
      `INSERT INTO payment_proofs (payment_id, utr_reference, file_path)
       VALUES (?, ?, ?)`,
      [ins.insertId, utrReference || null, proofFile ? relPath(proofFile) : null]
    );

    return {
      paymentId: ins.insertId,
      scheduleId: schedule.id,
      projectId: schedule.project_id,
      projectCode: schedule.project_code,
      amount: payAmount,
      utrReference: utrReference || null,
      proofFilePath: proofFile ? relPath(proofFile) : null,
    };
  });

  await safeNotify(() =>
    notifyAdmins('payments.verify', {
      templateKey: 'payment.proof_submitted',
      substitutions: { amount: String(out.amount), projectCode: out.projectCode },
      data: { paymentId: out.paymentId, projectCode: out.projectCode },
    })
  );

  return {
    id: out.paymentId,
    projectCode: out.projectCode,
    scheduleId: out.scheduleId,
    amount: out.amount,
    method: 'offline',
    status: 'proof_submitted',
    utrReference: out.utrReference,
    proofFilePath: out.proofFilePath,
  };
}

export async function createRazorpayOrder({ amount, currency = 'INR', reference }) {
  if (!amount || Number(amount) <= 0) {
    throw badRequest('Invalid order amount');
  }
  const order = await createPayment({
    amount: round2(Number(amount)),
    currency,
    reference: reference || `ord_${Date.now()}`,
  });
  return order;
}

export async function verifyRazorpayPayment({
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
}) {
  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    throw badRequest('razorpay_order_id, razorpay_payment_id, and razorpay_signature are required');
  }
  const verified = await verifyPayment({
    gatewayOrderId: razorpayOrderId,
    gatewayPaymentId: razorpayPaymentId,
    gatewaySignature: razorpaySignature,
  });
  if (verified.status !== 'paid') {
    throw badRequest('Razorpay signature verification failed');
  }

  const gstPercent = await getNumber('gst_percent', 18);

  const out = await withTransaction(async (conn) => {
    const [[payment]] = await conn.query(
      'SELECT * FROM payments WHERE gateway_order_id = ? FOR UPDATE',
      [razorpayOrderId]
    );
    if (!payment) {
      return { verified: true, gatewayOrderId: razorpayOrderId, gatewayPaymentId: razorpayPaymentId, status: 'paid' };
    }
    if (payment.status === 'verified') {
      return { paymentId: payment.id, status: 'verified', alreadyProcessed: true, gatewayOrderId: razorpayOrderId, gatewayPaymentId: razorpayPaymentId };
    }

    await conn.query(
      `UPDATE payments
       SET status = 'verified',
           gateway_provider = COALESCE(gateway_provider, 'razorpay'),
           gateway_payment_id = COALESCE(gateway_payment_id, ?),
           verified_at = COALESCE(verified_at, NOW()),
           reject_reason = NULL,
           updated_at = NOW()
       WHERE id = ?`,
      [razorpayPaymentId, payment.id]
    );

    if (payment.fee_type === 'milestone' && payment.schedule_id && payment.project_id) {
      await conn.query(
        `UPDATE payment_schedules
         SET paid_amount = LEAST(amount, paid_amount + ?),
             status = CASE WHEN paid_amount + ? >= amount THEN 'paid' ELSE 'partial' END,
             paid_at = NOW()
         WHERE id = ?`,
        [payment.amount, payment.amount, payment.schedule_id]
      );
      const [[proj]] = await conn.query('SELECT vendor_id FROM projects WHERE id = ?', [payment.project_id]);
      if (proj?.vendor_id) {
        const [[wallet]] = await conn.query('SELECT id FROM vendor_wallets WHERE vendor_id = ? FOR UPDATE', [proj.vendor_id]);
        if (wallet) {
          await conn.query(
            `UPDATE vendor_wallets SET total_earned = total_earned + ?, pending_amount = pending_amount + ? WHERE id = ?`,
            [payment.amount, payment.amount, wallet.id]
          );
        } else {
          await conn.query(
            `INSERT INTO vendor_wallets (vendor_id, total_earned, pending_amount) VALUES (?, ?, ?)`,
            [proj.vendor_id, payment.amount, payment.amount]
          );
        }
      }
      await createInvoiceInConn(conn, {
        paymentId: payment.id,
        userId: payment.payer_id,
        projectId: payment.project_id,
        amount: payment.amount,
        gstPercent,
        title: `Milestone Payment (${payment.project_code})`,
      });
    }

    return {
      paymentId: payment.id,
      status: 'verified',
      alreadyProcessed: false,
      gatewayOrderId: razorpayOrderId,
      gatewayPaymentId: razorpayPaymentId,
    };
  });

  return out;
}

export async function handlePaymentWebhook({ rawBody, body, headers }) {
  const validSig = verifyWebhookSignature({ rawBody, body, headers });
  if (!validSig) {
    throw unauthorized('Invalid payment webhook signature');
  }

  const parsed = parseWebhookEvent(body);
  if (!parsed.gatewayOrderId) {
    throw badRequest('Webhook missing gatewayOrderId');
  }

  const gstPercent = await getNumber('gst_percent', 18);

  const out = await withTransaction(async (conn) => {
    const [[payment]] = await conn.query(
      'SELECT * FROM payments WHERE gateway_order_id = ? FOR UPDATE',
      [parsed.gatewayOrderId]
    );
    if (!payment) {
      throw notFound(`Payment order "${parsed.gatewayOrderId}" not found`);
    }

    if (payment.status === 'verified') {
      return { paymentId: payment.id, status: 'verified', alreadyProcessed: true };
    }

    if (parsed.status === 'failed') {
      await conn.query(
        `UPDATE payments SET status = 'failed', reject_reason = ?, updated_at = NOW() WHERE id = ?`,
        [parsed.reason || 'Gateway payment failed', payment.id]
      );
      return { paymentId: payment.id, status: 'failed', alreadyProcessed: false };
    }

    await conn.query(
      `UPDATE payments
       SET status = 'verified',
           gateway_provider = COALESCE(gateway_provider, ?),
           gateway_payment_id = COALESCE(gateway_payment_id, ?),
           verified_at = COALESCE(verified_at, NOW()),
           reject_reason = NULL,
           updated_at = NOW()
       WHERE id = ?`,
      [parsed.provider || 'dev', parsed.gatewayPaymentId, payment.id]
    );

    if (payment.fee_type === 'milestone' && payment.schedule_id && payment.project_id) {
      const [[schedule]] = await conn.query('SELECT * FROM payment_schedules WHERE id = ? FOR UPDATE', [
        payment.schedule_id,
      ]);
      const [[project]] = await conn.query(
        `SELECT p.*, v.user_id AS vendor_user_id
         FROM projects p
         JOIN vendors v ON p.vendor_id = v.id
         WHERE p.id = ? FOR UPDATE`,
        [payment.project_id]
      );
      if (schedule && project) {
        const settled = await settleVerifiedSchedulePayment(conn, {
          paymentId: payment.id,
          project,
          schedule,
          paidAmount: Number(payment.amount),
          actorId: payment.payer_id,
          gstPercent,
        });
        return {
          paymentId: payment.id,
          status: 'verified',
          alreadyProcessed: false,
          projectCode: project.project_code,
          customerId: project.customer_id,
          vendorUserId: project.vendor_user_id,
          amount: Number(payment.amount),
          netAmount: settled.netAmount,
        };
      }
    }

    return {
      paymentId: payment.id,
      status: 'verified',
      alreadyProcessed: false,
      projectCode: payment.project_code,
      customerId: payment.payer_id,
      amount: Number(payment.amount),
    };
  });

  if (!out.alreadyProcessed && out.status === 'verified' && out.projectCode) {
    await notifyPaymentVerified({
      customerId: out.customerId,
      vendorUserId: out.vendorUserId,
      paymentId: out.paymentId,
      projectCode: out.projectCode,
      amount: out.amount,
      netAmount: out.netAmount,
    });
  }

  return out;
}

// ============ NON-PROJECT FEES (bid_unlock, capacity_estimation, landbank_access, ad_purchase, etc.) ============

const FEE_SETTING_MAP = {
  bid_unlock: 'bid_unlock_fee',
  capacity_estimation: 'capacity_estimation_fee',
  landbank_access: 'landbank_access_fee',
};

export async function recordNonProjectFeeInConn(
  conn,
  {
    payerId,
    feeType,
    requirementId = null,
    amount = undefined,
    method = 'online',
    utrReference = null,
    idempotencyKey = null,
    note = null,
    gatewayOrderId = null,
    gatewayPaymentId = null,
    gatewayProvider = 'dev',
    gstPercent = 0,
  }
) {
  let finalAmount = amount;
  if (finalAmount === undefined || finalAmount === null) {
    const settingKey = FEE_SETTING_MAP[feeType];
    finalAmount = settingKey ? await getNumber(settingKey, 0) : 0;
  }
  finalAmount = round2(finalAmount);

  if (idempotencyKey) {
    const [[existing]] = await conn.query('SELECT * FROM payments WHERE idempotency_key = ? LIMIT 1', [
      idempotencyKey,
    ]);
    if (existing) {
      return {
        paymentId: existing.id,
        amount: Number(existing.amount),
        status: existing.status,
        gatewayProvider: existing.gateway_provider,
        gatewayOrderId: existing.gateway_order_id,
        gatewayPaymentId: existing.gateway_payment_id,
        idempotentReplay: true,
      };
    }
  }

  const gstSplit = splitInclusiveGst(finalAmount, gstPercent);
  const status = method === 'online' ? 'verified' : 'proof_submitted';

  const [ins] = await conn.query(
    `INSERT INTO payments
     (payer_id, fee_type, project_id, project_code, schedule_id, requirement_id,
      amount, gst_amount, method, status, gateway_provider, gateway_order_id, gateway_payment_id,
      idempotency_key, verified_at)
     VALUES (?, ?, NULL, NULL, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      payerId,
      feeType,
      requirementId || null,
      finalAmount,
      gstSplit.gstAmount,
      method,
      status,
      method === 'online' ? gatewayProvider : null,
      method === 'online' ? gatewayOrderId : null,
      method === 'online' ? gatewayPaymentId : null,
      idempotencyKey || null,
      status === 'verified' ? new Date() : null,
    ]
  );

  if (method === 'offline' && utrReference) {
    await conn.query('INSERT INTO payment_proofs (payment_id, utr_reference) VALUES (?, ?)', [
      ins.insertId,
      utrReference,
    ]);
  }

  let invoiceId = null;
  let invoiceNo = null;
  if (status === 'verified') {
    invoiceNo = generateInvoiceNo('FEE');
    const [invIns] = await conn.query(
      `INSERT INTO invoices
       (invoice_no, invoice_type, payment_id, project_code, billed_to_user_id, subtotal, gst_percent, gst_amount, total, note)
       VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?, ?)`,
      [
        invoiceNo,
        feeType === 'amc' ? 'amc' : 'other',
        ins.insertId,
        payerId,
        gstSplit.subtotal,
        gstSplit.gstPercent,
        gstSplit.gstAmount,
        gstSplit.total,
        note || `Platform fee (${feeType.replace(/_/g, ' ')})`,
      ]
    );
    invoiceId = invIns.insertId;
  }

  return {
    paymentId: ins.insertId,
    feeType,
    requirementId: requirementId || null,
    amount: finalAmount,
    gstAmount: gstSplit.gstAmount,
    method,
    status,
    gatewayProvider: method === 'online' ? gatewayProvider : null,
    gatewayOrderId: method === 'online' ? gatewayOrderId : null,
    gatewayPaymentId: method === 'online' ? gatewayPaymentId : null,
    invoiceId,
    invoiceNo,
    idempotentReplay: false,
  };
}

export async function payNonProjectFee(payerId, payload) {
  const { feeType, requirementId, amount, method = 'online', utrReference, idempotencyKey, note } = payload;

  if (idempotencyKey) {
    const existing = await queryOne('SELECT * FROM payments WHERE idempotency_key = ? LIMIT 1', [idempotencyKey]);
    if (existing) {
      const inv = await queryOne('SELECT id, invoice_no FROM invoices WHERE payment_id = ? LIMIT 1', [existing.id]);
      return {
        id: existing.id,
        feeType: existing.fee_type,
        requirementId: existing.requirement_id,
        amount: Number(existing.amount),
        gstAmount: Number(existing.gst_amount || 0),
        method: existing.method,
        status: existing.status,
        gatewayOrderId: existing.gateway_order_id,
        gatewayPaymentId: existing.gateway_payment_id,
        invoiceId: inv?.id || null,
        invoiceNo: inv?.invoice_no || null,
        idempotentReplay: true,
      };
    }
  }

  let resolvedAmount = amount;
  if (resolvedAmount === undefined || resolvedAmount === null) {
    const settingKey = FEE_SETTING_MAP[feeType];
    resolvedAmount = settingKey ? await getNumber(settingKey, 0) : 0;
  }
  resolvedAmount = round2(resolvedAmount);

  let order = null;
  let verified = null;
  if (method === 'online') {
    order = await createPayment({
      amount: resolvedAmount,
      currency: 'INR',
      reference: `fee_${feeType}_${payerId}_${requirementId || Date.now()}`,
    });
    verified = await verifyPayment({ gatewayOrderId: order.gatewayOrderId });
    if (verified.status !== 'paid') {
      throw badRequest('Gateway payment verification failed');
    }
  } else if (!utrReference) {
    throw badRequest('UTR reference is required for offline fee payment');
  }

  const gstPercent = await getNumber('gst_percent', 18);

  const out = await withTransaction(async (conn) =>
    recordNonProjectFeeInConn(conn, {
      payerId,
      feeType,
      requirementId,
      amount: resolvedAmount,
      method,
      utrReference,
      idempotencyKey,
      note,
      gatewayProvider: verified?.provider || order?.provider || 'dev',
      gatewayOrderId: order?.gatewayOrderId || null,
      gatewayPaymentId: verified?.gatewayPaymentId || null,
      gstPercent,
    })
  );

  return {
    id: out.paymentId,
    feeType: out.feeType,
    requirementId: out.requirementId,
    amount: out.amount,
    gstAmount: out.gstAmount,
    method: out.method,
    status: out.status,
    gatewayOrderId: out.gatewayOrderId,
    gatewayPaymentId: out.gatewayPaymentId,
    invoiceId: out.invoiceId,
    invoiceNo: out.invoiceNo,
    idempotentReplay: out.idempotentReplay,
  };
}

// ============ CUSTOMER & VENDOR LISTS / SUMMARY ============

export async function listMyPayments(user, { status, feeType, page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;
  if (user.activeRole === 'vendor') {
    const vendor = await queryOne('SELECT id FROM vendors WHERE user_id = ? LIMIT 1', [user.id]);
    if (!vendor) throw forbidden('Vendor profile not found');
    let where = 's.vendor_id = ?';
    const params = [vendor.id];
    if (status) {
      where += ' AND s.status = ?';
      params.push(status);
    }
    const countRow = await queryOne(`SELECT COUNT(*) AS total FROM settlements s WHERE ${where}`, params);
    const rows = await query(
      `SELECT s.*, p.title AS project_title
       FROM settlements s
       JOIN projects p ON s.project_id = p.id
       WHERE ${where}
       ORDER BY s.created_at DESC, s.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    return {
      items: rows.map((r) => ({
        id: r.id,
        projectId: r.project_id,
        projectCode: r.project_code,
        projectTitle: r.project_title,
        paymentId: r.payment_id,
        scheduleId: r.schedule_id,
        milestoneId: r.milestone_id,
        grossAmount: Number(r.gross_amount),
        platformFee: Number(r.platform_fee),
        netAmount: Number(r.net_amount),
        status: r.status,
        payoutReference: r.payout_reference,
        note: r.note || null,
        releasedAt: r.released_at,
        vendorConfirmedAt: r.vendor_confirmed_at,
        createdAt: r.created_at,
      })),
      total: countRow?.total || 0,
    };
  }

  let where = 'pay.payer_id = ?';
  const params = [user.id];
  if (status) {
    where += ' AND pay.status = ?';
    params.push(status);
  }
  if (feeType) {
    where += ' AND pay.fee_type = ?';
    params.push(feeType);
  }

  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM payments pay WHERE ${where}`, params);
  const rows = await query(
    `SELECT pay.*, pp.utr_reference, pp.file_path AS proof_file_path,
            inv.id AS invoice_id, inv.invoice_no, p.title AS project_title
     FROM payments pay
     LEFT JOIN payment_proofs pp ON pp.payment_id = pay.id
     LEFT JOIN invoices inv ON inv.payment_id = pay.id AND inv.invoice_type IN ('customer_receipt', 'other', 'amc')
     LEFT JOIN projects p ON pay.project_id = p.id
     WHERE ${where}
     ORDER BY pay.created_at DESC, pay.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return {
    items: rows.map((p) => ({
      id: p.id,
      feeType: p.fee_type,
      projectCode: p.project_code,
      projectTitle: p.project_title || null,
      requirementId: p.requirement_id || null,
      scheduleId: p.schedule_id,
      amount: Number(p.amount),
      gstAmount: Number(p.gst_amount || 0),
      method: p.method,
      status: p.status,
      gatewayProvider: p.gateway_provider || null,
      gatewayOrderId: p.gateway_order_id || null,
      gatewayPaymentId: p.gateway_payment_id || null,
      utrReference: p.utr_reference || null,
      proofFilePath: p.proof_file_path || null,
      invoiceId: p.invoice_id || null,
      invoiceNo: p.invoice_no || null,
      rejectReason: p.reject_reason || null,
      verifiedAt: p.verified_at,
      createdAt: p.created_at,
    })),
    total: countRow?.total || 0,
  };
}

export async function getVendorPaymentSummary(vendorId) {
  const [wallet, settlements, txns, invoices, customerPayments, bankAccounts] = await Promise.all([
    queryOne('SELECT balance, pending_balance, updated_at FROM vendor_wallets WHERE vendor_id = ?', [vendorId]),
    query(
      `SELECT s.*, p.title AS project_title, p.capacity_kw
       FROM settlements s
       JOIN projects p ON s.project_id = p.id
       WHERE s.vendor_id = ?
       ORDER BY s.created_at DESC, s.id DESC`,
      [vendorId]
    ),
    query(
      `SELECT wt.*, p.title AS project_title
       FROM wallet_transactions wt
       LEFT JOIN projects p ON wt.project_code = p.project_code
       WHERE wt.vendor_id = ?
       ORDER BY wt.created_at DESC, wt.id DESC
       LIMIT 100`,
      [vendorId]
    ),
    query(
      `SELECT DISTINCT inv.*
       FROM invoices inv
       LEFT JOIN projects p ON inv.project_code = p.project_code
       WHERE inv.billed_to_vendor_id = ? OR p.vendor_id = ?
       ORDER BY inv.issued_at DESC, inv.id DESC
       LIMIT 100`,
      [vendorId, vendorId]
    ),
    query(
      `SELECT pay.id, pay.project_code, pay.schedule_id, pay.amount, pay.method, pay.status,
              pay.verified_at, pay.created_at, p.title AS project_title, ps.title AS milestone_title,
              inv.id AS invoice_id, inv.invoice_no
       FROM payments pay
       JOIN projects p ON pay.project_id = p.id
       LEFT JOIN payment_schedules ps ON pay.schedule_id = ps.id
       LEFT JOIN invoices inv ON inv.payment_id = pay.id AND inv.invoice_type = 'customer_receipt'
       WHERE p.vendor_id = ? AND pay.fee_type = 'milestone'
       ORDER BY pay.created_at DESC, pay.id DESC
       LIMIT 100`,
      [vendorId]
    ),
    query(
      `SELECT id, account_number, account_holder, ifsc, bank_name, is_primary
       FROM vendor_bank_accounts
       WHERE vendor_id = ? AND deleted_at IS NULL
       ORDER BY is_primary DESC, id DESC`,
      [vendorId]
    ),
  ]);

  const totalGross = round2(
    settlements.filter((s) => s.status !== 'failed').reduce((sum, s) => sum + Number(s.gross_amount || 0), 0)
  );
  const totalPlatformFees = round2(
    settlements.filter((s) => s.status !== 'failed').reduce((sum, s) => sum + Number(s.platform_fee || 0), 0)
  );
  const totalReleased = round2(
    settlements.filter((s) => s.status === 'released').reduce((sum, s) => sum + Number(s.net_amount || 0), 0)
  );
  const computedPending = round2(
    settlements
      .filter((s) => ['pending', 'approved'].includes(s.status))
      .reduce((sum, s) => sum + Number(s.net_amount || 0), 0)
  );

  return {
    walletBalance: Number(wallet?.balance || 0),
    pendingBalance: wallet ? Number(wallet.pending_balance || 0) : computedPending,
    totalGross,
    totalPlatformFees,
    totalReleased,
    totalPending: computedPending,
    bankAccounts: bankAccounts.map((b) => ({
      id: b.id,
      accountNumber: b.account_number
        ? `${b.account_number.slice(0, 2)}XXXX${b.account_number.slice(-4)}`
        : '',
      accountHolder: b.account_holder,
      ifsc: b.ifsc,
      bankName: b.bank_name,
      isPrimary: Boolean(b.is_primary),
    })),
    settlements: settlements.map((s) => ({
      id: s.id,
      projectId: s.project_id,
      projectCode: s.project_code,
      projectTitle: s.project_title,
      capacityKw: s.capacity_kw !== null ? Number(s.capacity_kw) : null,
      paymentId: s.payment_id,
      scheduleId: s.schedule_id,
      milestoneId: s.milestone_id,
      grossAmount: Number(s.gross_amount),
      platformFee: Number(s.platform_fee),
      netAmount: Number(s.net_amount),
      status: s.status,
      payoutReference: s.payout_reference,
      note: s.note || null,
      releasedAt: s.released_at,
      vendorConfirmedAt: s.vendor_confirmed_at,
      createdAt: s.created_at,
    })),
    walletTransactions: txns.map((t) => ({
      id: t.id,
      direction: t.direction,
      amount: Number(t.amount),
      balanceAfter: Number(t.balance_after),
      refType: t.ref_type,
      refId: t.ref_id,
      projectCode: t.project_code,
      projectTitle: t.project_title || null,
      note: t.note,
      createdAt: t.created_at,
    })),
    customerPayments: customerPayments.map((cp) => ({
      id: cp.id,
      projectCode: cp.project_code,
      projectTitle: cp.project_title,
      milestoneTitle: cp.milestone_title,
      amount: Number(cp.amount),
      method: cp.method,
      status: cp.status,
      invoiceId: cp.invoice_id || null,
      invoiceNo: cp.invoice_no || null,
      verifiedAt: cp.verified_at,
      createdAt: cp.created_at,
    })),
    invoices: invoices.map((inv) => ({
      id: inv.id,
      invoiceNo: inv.invoice_no,
      invoiceType: inv.invoice_type,
      paymentId: inv.payment_id,
      projectCode: inv.project_code,
      subtotal: Number(inv.subtotal),
      gstPercent: Number(inv.gst_percent || 0),
      gstAmount: Number(inv.gst_amount || 0),
      total: Number(inv.total),
      note: inv.note || null,
      issuedAt: inv.issued_at,
    })),
  };
}

export async function confirmVendorSettlement(vendorId, settlementId) {
  return withTransaction(async (conn) => {
    const [[row]] = await conn.query('SELECT * FROM settlements WHERE id = ? FOR UPDATE', [settlementId]);
    if (!row) throw notFound('Settlement not found');
    if (row.vendor_id !== vendorId) throw forbidden('You do not own this settlement');
    if (row.status !== 'released') {
      throw badRequest('Only released settlements can be confirmed by the vendor');
    }

    if (!row.vendor_confirmed_at) {
      await conn.query('UPDATE settlements SET vendor_confirmed_at = NOW() WHERE id = ?', [settlementId]);
    }
    const [[updated]] = await conn.query('SELECT * FROM settlements WHERE id = ?', [settlementId]);
    return {
      id: updated.id,
      projectCode: updated.project_code,
      netAmount: Number(updated.net_amount),
      status: updated.status,
      vendorConfirmedAt: updated.vendor_confirmed_at,
    };
  });
}

// ============ INVOICES & PDF GENERATION ============

export async function listMyInvoices(user, { invoiceType, projectCode, page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;
  let where = '1=1';
  const params = [];

  if (user.activeRole === 'vendor') {
    const vendor = await queryOne('SELECT id FROM vendors WHERE user_id = ? LIMIT 1', [user.id]);
    if (!vendor) throw forbidden('Vendor profile not found');
    where = '(inv.billed_to_vendor_id = ? OR p.vendor_id = ?)';
    params.push(vendor.id, vendor.id);
  } else {
    where = '(inv.billed_to_user_id = ? OR pay.payer_id = ? OR p.customer_id = ?)';
    params.push(user.id, user.id, user.id);
  }

  if (invoiceType) {
    where += ' AND inv.invoice_type = ?';
    params.push(invoiceType);
  }
  if (projectCode) {
    where += ' AND inv.project_code = ?';
    params.push(projectCode);
  }

  const countRow = await queryOne(
    `SELECT COUNT(DISTINCT inv.id) AS total
     FROM invoices inv
     LEFT JOIN payments pay ON inv.payment_id = pay.id
     LEFT JOIN projects p ON (pay.project_id = p.id OR inv.project_code = p.project_code)
     WHERE ${where}`,
    params
  );

  const rows = await query(
    `SELECT DISTINCT inv.*
     FROM invoices inv
     LEFT JOIN payments pay ON inv.payment_id = pay.id
     LEFT JOIN projects p ON (pay.project_id = p.id OR inv.project_code = p.project_code)
     WHERE ${where}
     ORDER BY inv.issued_at DESC, inv.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return {
    items: rows.map((inv) => ({
      id: inv.id,
      invoiceNo: inv.invoice_no,
      invoiceType: inv.invoice_type,
      paymentId: inv.payment_id,
      projectCode: inv.project_code,
      subtotal: Number(inv.subtotal),
      gstPercent: Number(inv.gst_percent || 0),
      gstAmount: Number(inv.gst_amount || 0),
      total: Number(inv.total),
      note: inv.note || null,
      issuedAt: inv.issued_at,
    })),
    total: countRow?.total || 0,
  };
}

export async function getInvoicePdfFile(user, invoiceId) {
  const row = await queryOne(
    `SELECT inv.*,
            pay.fee_type, pay.method, pay.gateway_payment_id, pay.payer_id,
            pp.utr_reference,
            u.full_name AS user_name, u.phone AS user_phone, u.email AS user_email,
            v.user_id AS vendor_user_id, v.company_name AS vendor_name, v.gst_number AS vendor_gst, v.business_email AS vendor_email,
            p.customer_id AS project_customer_id, pv.user_id AS project_vendor_user_id, p.title AS project_title
     FROM invoices inv
     LEFT JOIN payments pay ON inv.payment_id = pay.id
     LEFT JOIN payment_proofs pp ON pp.payment_id = pay.id
     LEFT JOIN users u ON COALESCE(inv.billed_to_user_id, pay.payer_id) = u.id
     LEFT JOIN vendors v ON inv.billed_to_vendor_id = v.id
     LEFT JOIN projects p ON (pay.project_id = p.id OR inv.project_code = p.project_code)
     LEFT JOIN vendors pv ON p.vendor_id = pv.id
     WHERE inv.id = ?
     LIMIT 1`,
    [invoiceId]
  );
  if (!row) throw notFound('Invoice not found');

  const isOwner =
    row.billed_to_user_id === user.id ||
    row.vendor_user_id === user.id ||
    row.payer_id === user.id ||
    row.project_customer_id === user.id ||
    row.project_vendor_user_id === user.id;

  const isAdmin = isOwner ? false : await userHasFinancePerm(user.id);
  if (!isOwner && !isAdmin) {
    throw forbidden('You do not have access to this invoice');
  }

  if (row.file_path) {
    const existingPath = getFilePath('invoices', row.file_path.replace(/^invoices\//, ''));
    if (fileExists(existingPath)) {
      return { fullPath: existingPath, filename: `${row.invoice_no}.pdf` };
    }
  }

  const settingGst = await getNumber('gst_percent', 18);
  const gstPercent = Number(row.gst_percent || 0) > 0 ? Number(row.gst_percent) : settingGst;
  let subtotal = Number(row.subtotal);
  let gstAmount = Number(row.gst_amount || 0);
  const total = Number(row.total);

  if (gstAmount === 0 && gstPercent > 0 && row.invoice_type !== 'settlement') {
    const split = splitInclusiveGst(total, gstPercent);
    subtotal = split.subtotal;
    gstAmount = split.gstAmount;
  }

  const pdf = await generateInvoicePdf({
    invoiceNo: row.invoice_no,
    invoiceType: row.invoice_type,
    projectCode: row.project_code,
    feeType: row.fee_type,
    issuedAt: row.issued_at,
    billedToName: row.billed_to_vendor_id ? row.vendor_name : row.user_name || 'Customer',
    billedToPhone: row.billed_to_vendor_id ? null : row.user_phone,
    billedToEmail: row.billed_to_vendor_id ? row.vendor_email : row.user_email,
    billedToGst: row.billed_to_vendor_id ? row.vendor_gst : null,
    description: row.note || row.project_title || `Payment (${row.invoice_type.replace(/_/g, ' ')})`,
    method: row.method || 'online',
    reference: row.gateway_payment_id || row.utr_reference || null,
    subtotal,
    gstPercent: row.invoice_type === 'settlement' ? 0 : gstPercent,
    gstAmount,
    total,
    note: row.note,
  });

  await query('UPDATE invoices SET file_path = ?, gst_percent = ?, subtotal = ?, gst_amount = ? WHERE id = ?', [
    pdf.filePath,
    row.invoice_type === 'settlement' ? 0 : gstPercent,
    subtotal,
    gstAmount,
    row.id,
  ]);

  return { fullPath: pdf.fullPath, filename: pdf.originalName };
}

// ============ ADMIN FINANCE OPERATIONS ============

export async function adminListPayments({
  status,
  feeType,
  method,
  projectCode,
  search,
  page = 1,
  limit = 20,
} = {}) {
  const offset = (page - 1) * limit;
  let where = '1=1';
  const params = [];

  if (status) {
    where += ' AND pay.status = ?';
    params.push(status);
  }
  if (feeType) {
    where += ' AND pay.fee_type = ?';
    params.push(feeType);
  }
  if (method) {
    where += ' AND pay.method = ?';
    params.push(method);
  }
  if (projectCode) {
    where += ' AND pay.project_code = ?';
    params.push(projectCode);
  }
  if (search) {
    const like = `%${search.trim()}%`;
    where += ' AND (pay.project_code LIKE ? OR u.full_name LIKE ? OR u.phone LIKE ? OR pp.utr_reference LIKE ?)';
    params.push(like, like, like, like);
  }

  const countRow = await queryOne(
    `SELECT COUNT(*) AS total
     FROM payments pay
     JOIN users u ON pay.payer_id = u.id
     LEFT JOIN payment_proofs pp ON pp.payment_id = pay.id
     WHERE ${where}`,
    params
  );

  const rows = await query(
    `SELECT pay.*, u.full_name AS payer_name, u.phone AS payer_phone,
            pp.utr_reference, pp.file_path AS proof_file_path,
            inv.id AS invoice_id, inv.invoice_no,
            p.title AS project_title, ps.title AS milestone_title,
            (SELECT COALESCE(SUM(rf.amount), 0) FROM refunds rf WHERE rf.payment_id = pay.id AND rf.status = 'processed') AS refunded_amount
     FROM payments pay
     JOIN users u ON pay.payer_id = u.id
     LEFT JOIN payment_proofs pp ON pp.payment_id = pay.id
     LEFT JOIN invoices inv ON inv.payment_id = pay.id AND inv.invoice_type IN ('customer_receipt', 'other', 'amc')
     LEFT JOIN projects p ON pay.project_id = p.id
     LEFT JOIN payment_schedules ps ON pay.schedule_id = ps.id
     WHERE ${where}
     ORDER BY FIELD(pay.status, 'proof_submitted', 'pending', 'verified', 'failed', 'refunded'),
              pay.created_at DESC, pay.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return {
    items: rows.map((p) => ({
      id: p.id,
      payerId: p.payer_id,
      payerName: p.payer_name,
      payerPhone: p.payer_phone,
      feeType: p.fee_type,
      projectId: p.project_id,
      projectCode: p.project_code,
      projectTitle: p.project_title || null,
      scheduleId: p.schedule_id,
      milestoneTitle: p.milestone_title || null,
      requirementId: p.requirement_id || null,
      amount: Number(p.amount),
      gstAmount: Number(p.gst_amount || 0),
      refundedAmount: Number(p.refunded_amount || 0),
      method: p.method,
      status: p.status,
      gatewayProvider: p.gateway_provider || null,
      gatewayOrderId: p.gateway_order_id || null,
      gatewayPaymentId: p.gateway_payment_id || null,
      utrReference: p.utr_reference || null,
      proofFilePath: p.proof_file_path || null,
      invoiceId: p.invoice_id || null,
      invoiceNo: p.invoice_no || null,
      verifiedAt: p.verified_at,
      rejectReason: p.reject_reason || null,
      createdAt: p.created_at,
    })),
    total: countRow?.total || 0,
  };
}

export async function adminPendingCount() {
  const row = await queryOne(
    `SELECT
       SUM(CASE WHEN status = 'proof_submitted' THEN 1 ELSE 0 END) AS proof_submitted_count,
       SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_count
     FROM payments`
  );
  const setRow = await queryOne(
    `SELECT COUNT(*) AS pending_settlements FROM settlements WHERE status IN ('pending', 'approved')`
  );
  return {
    proofSubmittedCount: Number(row?.proof_submitted_count || 0),
    pendingCount: Number(row?.pending_count || 0),
    pendingSettlementsCount: Number(setRow?.pending_settlements || 0),
  };
}

export async function adminVerifyPayment(paymentId, adminId) {
  const gstPercent = await getNumber('gst_percent', 18);

  const out = await withTransaction(async (conn) => {
    const [[payment]] = await conn.query('SELECT * FROM payments WHERE id = ? FOR UPDATE', [paymentId]);
    if (!payment) throw notFound('Payment not found');
    if (payment.status === 'verified') {
      throw badRequest('Payment is already verified');
    }
    if (!['pending', 'proof_submitted'].includes(payment.status)) {
      throw badRequest(`Cannot verify payment in status "${payment.status}"`);
    }

    await conn.query(
      `UPDATE payments SET status = 'verified', verified_by = ?, verified_at = NOW(), reject_reason = NULL, updated_at = NOW() WHERE id = ?`,
      [adminId, paymentId]
    );

    let vendorUserId = null;
    let netAmount = Number(payment.amount);
    let invoiceId = null;
    let invoiceNo = null;

    if (payment.fee_type === 'milestone' && payment.schedule_id && payment.project_id) {
      const [[schedule]] = await conn.query('SELECT * FROM payment_schedules WHERE id = ? FOR UPDATE', [
        payment.schedule_id,
      ]);
      const [[project]] = await conn.query(
        `SELECT p.*, v.user_id AS vendor_user_id
         FROM projects p
         JOIN vendors v ON p.vendor_id = v.id
         WHERE p.id = ? FOR UPDATE`,
        [payment.project_id]
      );
      if (schedule && project) {
        vendorUserId = project.vendor_user_id;
        const settled = await settleVerifiedSchedulePayment(conn, {
          paymentId,
          project,
          schedule,
          paidAmount: Number(payment.amount),
          actorId: adminId,
          gstPercent,
        });
        netAmount = settled.netAmount;
        invoiceId = settled.invoiceId;
        invoiceNo = settled.invoiceNo;
      }
    } else {
      const gstSplit = splitInclusiveGst(payment.amount, gstPercent);
      invoiceNo = generateInvoiceNo('FEE');
      const [invIns] = await conn.query(
        `INSERT INTO invoices
         (invoice_no, invoice_type, payment_id, project_code, billed_to_user_id, subtotal, gst_percent, gst_amount, total, note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          invoiceNo,
          payment.fee_type === 'amc' ? 'amc' : 'other',
          paymentId,
          payment.project_code,
          payment.payer_id,
          gstSplit.subtotal,
          gstSplit.gstPercent,
          gstSplit.gstAmount,
          gstSplit.total,
          `Verified offline fee (${payment.fee_type.replace(/_/g, ' ')})`,
        ]
      );
      invoiceId = invIns.insertId;
      await conn.query('UPDATE payments SET gst_amount = ? WHERE id = ?', [gstSplit.gstAmount, paymentId]);
    }

    return {
      before: { status: payment.status },
      after: {
        id: payment.id,
        status: 'verified',
        projectCode: payment.project_code,
        amount: Number(payment.amount),
        invoiceId,
        invoiceNo,
      },
      payerId: payment.payer_id,
      vendorUserId,
      netAmount,
    };
  });

  if (out.after.projectCode) {
    await notifyPaymentVerified({
      customerId: out.payerId,
      vendorUserId: out.vendorUserId,
      paymentId,
      projectCode: out.after.projectCode,
      amount: out.after.amount,
      netAmount: out.netAmount,
    });
  }

  return out;
}

export async function adminRejectPayment(paymentId, adminId, reason) {
  const out = await withTransaction(async (conn) => {
    const [[payment]] = await conn.query('SELECT * FROM payments WHERE id = ? FOR UPDATE', [paymentId]);
    if (!payment) throw notFound('Payment not found');
    if (payment.status === 'verified') {
      throw badRequest('Verified payment cannot be rejected');
    }

    await conn.query(
      `UPDATE payments SET status = 'failed', reject_reason = ?, verified_by = ?, verified_at = NOW(), updated_at = NOW() WHERE id = ?`,
      [reason, adminId, paymentId]
    );

    return {
      before: { status: payment.status },
      after: {
        id: payment.id,
        status: 'failed',
        rejectReason: reason,
        projectCode: payment.project_code,
        amount: Number(payment.amount),
      },
      payerId: payment.payer_id,
    };
  });

  await safeNotify(() =>
    notify({
      userId: out.payerId,
      templateKey: 'payment.rejected',
      channels: ['in_app'],
      substitutions: {
        amount: String(out.after.amount),
        projectCode: out.after.projectCode || 'Fee Payment',
        reason,
      },
      data: { paymentId, projectCode: out.after.projectCode },
    })
  );

  return out;
}

// ============ SETTLEMENTS & VENDOR WALLETS ============

export async function adminListSettlements({ status, projectCode, vendorId, page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;
  let where = '1=1';
  const params = [];

  if (status) {
    where += ' AND s.status = ?';
    params.push(status);
  }
  if (projectCode) {
    where += ' AND s.project_code = ?';
    params.push(projectCode);
  }
  if (vendorId) {
    where += ' AND s.vendor_id = ?';
    params.push(vendorId);
  }

  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM settlements s WHERE ${where}`, params);
  const rows = await query(
    `SELECT s.*, v.company_name AS vendor_name, v.city AS vendor_city,
            p.title AS project_title, p.capacity_kw,
            ps.title AS milestone_title, ps.seq AS milestone_seq
     FROM settlements s
     JOIN vendors v ON s.vendor_id = v.id
     JOIN projects p ON s.project_id = p.id
     LEFT JOIN payment_schedules ps ON s.schedule_id = ps.id
     WHERE ${where}
     ORDER BY FIELD(s.status, 'pending', 'approved', 'released', 'failed'), s.created_at DESC, s.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return {
    items: rows.map((s) => ({
      id: s.id,
      projectId: s.project_id,
      projectCode: s.project_code,
      projectTitle: s.project_title,
      capacityKw: s.capacity_kw !== null ? Number(s.capacity_kw) : null,
      vendorId: s.vendor_id,
      vendorName: s.vendor_name,
      vendorCity: s.vendor_city,
      paymentId: s.payment_id,
      scheduleId: s.schedule_id,
      milestoneId: s.milestone_id,
      milestoneTitle: s.milestone_title || null,
      milestoneSeq: s.milestone_seq || null,
      grossAmount: Number(s.gross_amount),
      platformFee: Number(s.platform_fee),
      netAmount: Number(s.net_amount),
      status: s.status,
      payoutReference: s.payout_reference,
      note: s.note || null,
      releasedAt: s.released_at,
      vendorConfirmedAt: s.vendor_confirmed_at,
      createdAt: s.created_at,
    })),
    total: countRow?.total || 0,
  };
}

export async function adminReleaseSettlement(
  adminId,
  { projectCode, milestoneId, scheduleId, settlementId, payoutReference, note } = {},
  { connHook = null } = {}
) {
  const gstPercent = await getNumber('gst_percent', 18);

  const out = await withTransaction(async (conn) => {
    let where = "s.status IN ('pending', 'approved')";
    const params = [];

    if (settlementId) {
      where += ' AND s.id = ?';
      params.push(settlementId);
    } else if (milestoneId || scheduleId) {
      if (projectCode) {
        where += ' AND s.project_code = ?';
        params.push(projectCode);
      }
      if (milestoneId && scheduleId) {
        where += ' AND (s.milestone_id = ? OR s.schedule_id = ?)';
        params.push(milestoneId, scheduleId);
      } else if (milestoneId) {
        where += ' AND (s.milestone_id = ? OR s.schedule_id = ?)';
        params.push(milestoneId, milestoneId);
      } else if (scheduleId) {
        where += ' AND s.schedule_id = ?';
        params.push(scheduleId);
      }
    } else if (projectCode) {
      where += ' AND s.project_code = ?';
      params.push(projectCode);
    }

    const [rows] = await conn.query(
      `SELECT s.*, p.capacity_kw, p.platform_fee AS project_platform_fee,
              v.user_id AS vendor_user_id, v.company_name AS vendor_name
       FROM settlements s
       JOIN projects p ON s.project_id = p.id
       JOIN vendors v ON s.vendor_id = v.id
       WHERE ${where}
       ORDER BY s.id ASC
       FOR UPDATE`,
      params
    );

    if (!rows.length) {
      throw badRequest('No pending settlements found to release');
    }

    const releasedItems = [];
    const notifications = [];

    for (const s of rows) {
      const netAmount = Number(s.net_amount || 0);
      const feeAmount = Number(s.platform_fee || 0);
      const refCode = payoutReference || `SET-${s.project_code}-${s.id}`;
      const releaseNote = note || `Settlement released for ${s.project_code} (Gross INR ${Number(s.gross_amount)}, Fee INR ${feeAmount})`;

      const wallet = await ensureVendorWalletLocked(conn, s.vendor_id);
      const nextBalance = round2(Number(wallet.balance || 0) + netAmount);
      const nextPending = round2(Math.max(0, Number(wallet.pending_balance || 0) - netAmount));

      await conn.query(
        'UPDATE vendor_wallets SET balance = ?, pending_balance = ? WHERE vendor_id = ?',
        [nextBalance, nextPending, s.vendor_id]
      );

      await conn.query(
        `INSERT INTO wallet_transactions
         (vendor_id, direction, amount, balance_after, ref_type, ref_id, project_code, note)
         VALUES (?, 'credit', ?, ?, 'settlement', ?, ?, ?)`,
        [s.vendor_id, netAmount, nextBalance, s.id, s.project_code, releaseNote.slice(0, 255)]
      );

      if (feeAmount > 0) {
        const capKw = Number(s.capacity_kw || 0);
        const ratePerKw = capKw > 0 ? round2(feeAmount / capKw) : 0;
        await conn.query(
          `INSERT INTO platform_fee_ledger
           (project_id, project_code, entry_type, rate_per_kw, capacity_kw, amount, note)
           VALUES (?, ?, 'fee_collected', ?, ?, ?, ?)`,
          [
            s.project_id,
            s.project_code,
            ratePerKw,
            capKw,
            feeAmount,
            `Platform fee collected on settlement #${s.id}`,
          ]
        );

        const feeGst = splitInclusiveGst(feeAmount, gstPercent);
        await conn.query(
          `INSERT INTO invoices
           (invoice_no, invoice_type, payment_id, project_code, billed_to_vendor_id, subtotal, gst_percent, gst_amount, total, note)
           VALUES (?, 'platform_fee', ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            generateInvoiceNo('PF'),
            s.payment_id || null,
            s.project_code,
            s.vendor_id,
            feeGst.subtotal,
            feeGst.gstPercent,
            feeGst.gstAmount,
            feeGst.total,
            `ZBE Platform Fee for settlement #${s.id}`,
          ]
        );
      }

      await conn.query(
        `INSERT INTO invoices
         (invoice_no, invoice_type, payment_id, project_code, billed_to_vendor_id, subtotal, gst_percent, gst_amount, total, note)
         VALUES (?, 'settlement', ?, ?, ?, ?, 0, 0, ?, ?)`,
        [
          generateInvoiceNo('STL'),
          s.payment_id || null,
          s.project_code,
          s.vendor_id,
          netAmount,
          netAmount,
          releaseNote.slice(0, 255),
        ]
      );

      await conn.query(
        `UPDATE settlements
         SET status = 'released',
             released_by = ?,
             released_at = NOW(),
             payout_reference = ?,
             note = COALESCE(?, note)
         WHERE id = ?`,
        [adminId, refCode, note || null, s.id]
      );

      if (connHook) {
        await connHook(conn, s);
      }

      releasedItems.push({
        id: s.id,
        projectCode: s.project_code,
        vendorId: s.vendor_id,
        vendorName: s.vendor_name,
        grossAmount: Number(s.gross_amount),
        platformFee: feeAmount,
        netAmount,
        balanceAfter: nextBalance,
        payoutReference: refCode,
        status: 'released',
      });

      notifications.push({
        userId: s.vendor_user_id,
        projectCode: s.project_code,
        projectId: s.project_id,
        amount: netAmount,
        settlementId: s.id,
      });
    }

    return { releasedItems, notifications };
  });

  for (const n of out.notifications) {
    await safeNotify(() =>
      notify({
        userId: n.userId,
        templateKey: 'settlement.released',
        channels: ['in_app', 'sms'],
        substitutions: {
          amount: String(n.amount),
          projectCode: n.projectCode,
        },
        data: {
          projectId: n.projectId,
          projectCode: n.projectCode,
          settlementId: n.settlementId,
        },
      })
    );
  }

  return {
    releasedCount: out.releasedItems.length,
    totalNetReleased: round2(out.releasedItems.reduce((sum, i) => sum + i.netAmount, 0)),
    totalPlatformFeeDeducted: round2(out.releasedItems.reduce((sum, i) => sum + i.platformFee, 0)),
    settlements: out.releasedItems,
  };
}

export async function adminListVendorWallets() {
  const rows = await query(
    `SELECT v.id AS vendor_id, v.company_name, v.city, v.state, v.kyc_status,
            COALESCE(vw.balance, 0) AS balance,
            COALESCE(vw.pending_balance, 0) AS pending_balance,
            vw.updated_at,
            (SELECT COALESCE(SUM(s.gross_amount), 0) FROM settlements s WHERE s.vendor_id = v.id AND s.status = 'released') AS total_gross_released,
            (SELECT COALESCE(SUM(s.platform_fee), 0) FROM settlements s WHERE s.vendor_id = v.id AND s.status = 'released') AS total_fees_deducted,
            (SELECT COUNT(*) FROM settlements s WHERE s.vendor_id = v.id AND s.status IN ('pending', 'approved')) AS pending_settlement_count
     FROM vendors v
     LEFT JOIN vendor_wallets vw ON vw.vendor_id = v.id
     ORDER BY COALESCE(vw.pending_balance, 0) DESC, COALESCE(vw.balance, 0) DESC, v.id ASC`
  );

  return rows.map((r) => ({
    vendorId: r.vendor_id,
    companyName: r.company_name,
    city: r.city,
    state: r.state,
    kycStatus: r.kyc_status,
    balance: Number(r.balance || 0),
    pendingBalance: Number(r.pending_balance || 0),
    totalGrossReleased: Number(r.total_gross_released || 0),
    totalFeesDeducted: Number(r.total_fees_deducted || 0),
    pendingSettlementCount: Number(r.pending_settlement_count || 0),
    updatedAt: r.updated_at,
  }));
}

export async function adminGetVendorWalletDetail(vendorId) {
  const vendor = await queryOne(
    `SELECT v.id, v.company_name, v.city, v.state, v.gst_number,
            COALESCE(vw.balance, 0) AS balance, COALESCE(vw.pending_balance, 0) AS pending_balance
     FROM vendors v
     LEFT JOIN vendor_wallets vw ON vw.vendor_id = v.id
     WHERE v.id = ? LIMIT 1`,
    [vendorId]
  );
  if (!vendor) throw notFound('Vendor not found');

  const [transactions, settlements] = await Promise.all([
    query(
      `SELECT * FROM wallet_transactions WHERE vendor_id = ? ORDER BY created_at DESC, id DESC LIMIT 100`,
      [vendorId]
    ),
    query(
      `SELECT * FROM settlements WHERE vendor_id = ? ORDER BY created_at DESC, id DESC LIMIT 100`,
      [vendorId]
    ),
  ]);

  return {
    vendorId: vendor.id,
    companyName: vendor.company_name,
    city: vendor.city,
    state: vendor.state,
    gstNumber: vendor.gst_number,
    balance: Number(vendor.balance || 0),
    pendingBalance: Number(vendor.pending_balance || 0),
    transactions: transactions.map((t) => ({
      id: t.id,
      direction: t.direction,
      amount: Number(t.amount),
      balanceAfter: Number(t.balance_after),
      refType: t.ref_type,
      refId: t.ref_id,
      projectCode: t.project_code,
      note: t.note,
      createdAt: t.created_at,
    })),
    settlements: settlements.map((s) => ({
      id: s.id,
      projectCode: s.project_code,
      grossAmount: Number(s.gross_amount),
      platformFee: Number(s.platform_fee),
      netAmount: Number(s.net_amount),
      status: s.status,
      payoutReference: s.payout_reference,
      releasedAt: s.released_at,
      vendorConfirmedAt: s.vendor_confirmed_at,
      createdAt: s.created_at,
    })),
  };
}

export async function adminGetLedgerSummary({ projectCode, page = 1, limit = 30 } = {}) {
  const offset = (page - 1) * limit;
  const gstPercent = await getNumber('gst_percent', 18);

  let ledgerWhere = '1=1';
  const ledgerParams = [];
  if (projectCode) {
    ledgerWhere += ' AND pfl.project_code = ?';
    ledgerParams.push(projectCode);
  }

  const [
    ledgerCount,
    ledgerRows,
    payAgg,
    settleAgg,
    feeByTypeRows,
    refundAgg,
    invAgg,
    ledgerEntryAgg,
  ] = await Promise.all([
    queryOne(`SELECT COUNT(*) AS total FROM platform_fee_ledger pfl WHERE ${ledgerWhere}`, ledgerParams),
    query(
      `SELECT pfl.*, p.title AS project_title
       FROM platform_fee_ledger pfl
       LEFT JOIN projects p ON pfl.project_id = p.id
       WHERE ${ledgerWhere}
       ORDER BY pfl.created_at DESC, pfl.id DESC
       LIMIT ? OFFSET ?`,
      [...ledgerParams, limit, offset]
    ),
    queryOne(
      `SELECT
         COALESCE(SUM(CASE WHEN fee_type = 'milestone' AND status = 'verified' THEN amount ELSE 0 END), 0) AS milestone_paid,
         COALESCE(SUM(CASE WHEN fee_type != 'milestone' AND status = 'verified' THEN amount ELSE 0 END), 0) AS non_project_paid,
         COALESCE(SUM(CASE WHEN status = 'proof_submitted' THEN amount ELSE 0 END), 0) AS proof_pending_amount
       FROM payments`
    ),
    queryOne(
      `SELECT
         COALESCE(SUM(CASE WHEN status = 'released' THEN net_amount ELSE 0 END), 0) AS vendor_settled,
         COALESCE(SUM(CASE WHEN status IN ('pending', 'approved') THEN net_amount ELSE 0 END), 0) AS vendor_pending,
         COALESCE(SUM(CASE WHEN status != 'failed' THEN platform_fee ELSE 0 END), 0) AS platform_fee_allocated,
         COALESCE(SUM(CASE WHEN status = 'released' THEN platform_fee ELSE 0 END), 0) AS platform_fee_released
       FROM settlements`
    ),
    query(
      `SELECT fee_type, COUNT(*) AS count, COALESCE(SUM(amount), 0) AS total_amount
       FROM payments
       WHERE fee_type != 'milestone' AND status = 'verified'
       GROUP BY fee_type`
    ),
    queryOne(
      `SELECT COUNT(*) AS refund_count, COALESCE(SUM(amount), 0) AS refunded_total
       FROM refunds WHERE status = 'processed'`
    ),
    queryOne(
      `SELECT
         COALESCE(SUM(CASE WHEN invoice_type = 'customer_receipt' THEN subtotal ELSE 0 END), 0) AS cust_subtotal,
         COALESCE(SUM(CASE WHEN invoice_type = 'customer_receipt' THEN gst_amount ELSE 0 END), 0) AS cust_gst,
         COALESCE(SUM(CASE WHEN invoice_type IN ('platform_fee', 'other', 'amc') THEN subtotal ELSE 0 END), 0) AS fee_subtotal,
         COALESCE(SUM(CASE WHEN invoice_type IN ('platform_fee', 'other', 'amc') THEN gst_amount ELSE 0 END), 0) AS fee_gst,
         COALESCE(SUM(CASE WHEN invoice_type IN ('platform_fee', 'other', 'amc') THEN total ELSE 0 END), 0) AS fee_total
       FROM invoices`
    ),
    queryOne(
      `SELECT
         COALESCE(SUM(CASE WHEN entry_type = 'fee_due' THEN amount ELSE 0 END), 0) AS fee_due,
         COALESCE(SUM(CASE WHEN entry_type = 'fee_collected' THEN amount ELSE 0 END), 0) AS fee_collected,
         COALESCE(SUM(CASE WHEN entry_type = 'fee_waived' THEN amount ELSE 0 END), 0) AS fee_waived,
         COALESCE(SUM(CASE WHEN entry_type = 'fee_reversed' THEN amount ELSE 0 END), 0) AS fee_reversed
       FROM platform_fee_ledger`
    ),
  ]);

  const customerPaid = Number(payAgg?.milestone_paid || 0);
  const nonProjectFees = Number(payAgg?.non_project_paid || 0);
  const vendorSettled = Number(settleAgg?.vendor_settled || 0);
  const vendorPending = Number(settleAgg?.vendor_pending || 0);
  const platformFeeAllocated = Number(settleAgg?.platform_fee_allocated || 0);
  const reconcileDiff = round2(customerPaid - (platformFeeAllocated + vendorSettled + vendorPending));

  return {
    reconciliation: {
      customerPaid,
      platformFeeAllocated,
      vendorSettled,
      vendorPending,
      reconcileDiff,
      isReconciled: Math.abs(reconcileDiff) < 0.02,
      proofPendingVerification: Number(payAgg?.proof_pending_amount || 0),
      nonProjectFeesCollected: nonProjectFees,
      totalRefunded: Number(refundAgg?.refunded_total || 0),
      refundCount: Number(refundAgg?.refund_count || 0),
    },
    platformFeeSummary: {
      feeDue: Number(ledgerEntryAgg?.fee_due || 0),
      feeCollected: Number(ledgerEntryAgg?.fee_collected || 0),
      feeWaived: Number(ledgerEntryAgg?.fee_waived || 0),
      feeReversed: Number(ledgerEntryAgg?.fee_reversed || 0),
    },
    gstSummary: {
      gstPercent,
      customerReceiptsTaxable: Number(invAgg?.cust_subtotal || 0),
      customerReceiptsGst: Number(invAgg?.cust_gst || 0),
      platformRevenueTaxable: Number(invAgg?.fee_subtotal || 0),
      platformRevenueGst: Number(invAgg?.fee_gst || 0),
      platformRevenueGross: Number(invAgg?.fee_total || 0),
    },
    nonProjectByType: feeByTypeRows.map((r) => ({
      feeType: r.fee_type,
      count: Number(r.count || 0),
      totalAmount: Number(r.total_amount || 0),
    })),
    entries: ledgerRows.map((e) => ({
      id: e.id,
      projectId: e.project_id,
      projectCode: e.project_code,
      projectTitle: e.project_title || null,
      entryType: e.entry_type,
      ratePerKw: Number(e.rate_per_kw),
      capacityKw: Number(e.capacity_kw),
      amount: Number(e.amount),
      note: e.note,
      createdAt: e.created_at,
    })),
    total: ledgerCount?.total || 0,
  };
}

export async function adminListInvoices({ invoiceType, projectCode, page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;
  let where = '1=1';
  const params = [];

  if (invoiceType) {
    where += ' AND inv.invoice_type = ?';
    params.push(invoiceType);
  }
  if (projectCode) {
    where += ' AND inv.project_code = ?';
    params.push(projectCode);
  }

  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM invoices inv WHERE ${where}`, params);
  const rows = await query(
    `SELECT inv.*, u.full_name AS user_name, v.company_name AS vendor_name
     FROM invoices inv
     LEFT JOIN users u ON inv.billed_to_user_id = u.id
     LEFT JOIN vendors v ON inv.billed_to_vendor_id = v.id
     WHERE ${where}
     ORDER BY inv.issued_at DESC, inv.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return {
    items: rows.map((inv) => ({
      id: inv.id,
      invoiceNo: inv.invoice_no,
      invoiceType: inv.invoice_type,
      paymentId: inv.payment_id,
      projectCode: inv.project_code,
      billedToName: inv.billed_to_vendor_id ? inv.vendor_name : inv.user_name || 'User',
      subtotal: Number(inv.subtotal),
      gstPercent: Number(inv.gst_percent || 0),
      gstAmount: Number(inv.gst_amount || 0),
      total: Number(inv.total),
      note: inv.note || null,
      issuedAt: inv.issued_at,
    })),
    total: countRow?.total || 0,
  };
}

export async function adminListRefunds({ page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;
  const countRow = await queryOne('SELECT COUNT(*) AS total FROM refunds');
  const rows = await query(
    `SELECT rf.*, pay.project_code, pay.fee_type, pay.amount AS payment_amount, pay.method,
            u.full_name AS payer_name, u.phone AS payer_phone,
            adm.full_name AS processed_by_name
     FROM refunds rf
     JOIN payments pay ON rf.payment_id = pay.id
     JOIN users u ON pay.payer_id = u.id
     LEFT JOIN users adm ON rf.processed_by = adm.id
     ORDER BY rf.created_at DESC, rf.id DESC
     LIMIT ? OFFSET ?`,
    [limit, offset]
  );

  return {
    items: rows.map((r) => ({
      id: r.id,
      paymentId: r.payment_id,
      projectCode: r.project_code,
      feeType: r.fee_type,
      paymentAmount: Number(r.payment_amount),
      refundAmount: Number(r.amount),
      method: r.method,
      reason: r.reason,
      status: r.status,
      payerName: r.payer_name,
      payerPhone: r.payer_phone,
      processedByName: r.processed_by_name || 'Admin',
      processedAt: r.processed_at,
      createdAt: r.created_at,
    })),
    total: countRow?.total || 0,
  };
}

export async function adminCreateRefund(adminId, { paymentId, amount, reason }) {
  const out = await withTransaction(async (conn) => {
    const [[payment]] = await conn.query('SELECT * FROM payments WHERE id = ? FOR UPDATE', [paymentId]);
    if (!payment) throw notFound('Payment not found');
    if (payment.status !== 'verified') {
      throw badRequest(`Only verified payments can be refunded (current status: "${payment.status}")`);
    }

    const [[prevRef]] = await conn.query(
      `SELECT COALESCE(SUM(amount), 0) AS refunded_sum
       FROM refunds WHERE payment_id = ? AND status IN ('approved', 'processed')`,
      [paymentId]
    );
    const alreadyRefunded = Number(prevRef?.refunded_sum || 0);
    const maxRefundable = round2(Number(payment.amount) - alreadyRefunded);
    if (maxRefundable <= 0) {
      throw badRequest('This payment has already been fully refunded');
    }

    const refundAmount = amount !== undefined ? round2(amount) : maxRefundable;
    if (refundAmount <= 0 || refundAmount > maxRefundable) {
      throw badRequest(`Refund amount must be between 0.01 and ${maxRefundable}`);
    }

    if (payment.method === 'online' && payment.gateway_payment_id) {
      const gw = await refundPayment({
        gatewayPaymentId: payment.gateway_payment_id,
        amount: refundAmount,
      });
      if (gw.status !== 'refunded') {
        throw badRequest('Payment gateway refund failed');
      }
    }

    const [refIns] = await conn.query(
      `INSERT INTO refunds (payment_id, amount, reason, status, requested_by, processed_by, processed_at)
       VALUES (?, ?, ?, 'processed', ?, ?, NOW())`,
      [paymentId, refundAmount, reason, adminId, adminId]
    );

    const isFullRefund = alreadyRefunded + refundAmount >= Number(payment.amount) - 0.01;
    if (isFullRefund) {
      await conn.query("UPDATE payments SET status = 'refunded', updated_at = NOW() WHERE id = ?", [paymentId]);
    }

    // Reconcile schedule & settlement / wallet on milestone refund
    if (payment.fee_type === 'milestone' && payment.schedule_id) {
      const [[sched]] = await conn.query('SELECT * FROM payment_schedules WHERE id = ? FOR UPDATE', [
        payment.schedule_id,
      ]);
      if (sched) {
        const [[verifiedRow]] = await conn.query(
          "SELECT COALESCE(SUM(amount), 0) AS total_paid FROM payments WHERE schedule_id = ? AND status = 'verified'",
          [sched.id]
        );
        const totalPaid = Number(verifiedRow?.total_paid || 0);
        const nextStatus =
          totalPaid >= Number(sched.amount) - 0.01 ? 'paid' : totalPaid > 0 ? 'partially_paid' : 'due';
        await conn.query('UPDATE payment_schedules SET status = ? WHERE id = ?', [nextStatus, sched.id]);
        if (sched.milestone_id && nextStatus !== 'paid') {
          await conn.query("UPDATE project_milestones SET status = 'due' WHERE id = ?", [sched.milestone_id]);
        }
      }

      const [[settlement]] = await conn.query(
        'SELECT * FROM settlements WHERE payment_id = ? ORDER BY id DESC LIMIT 1 FOR UPDATE',
        [paymentId]
      );
      if (settlement && settlement.status !== 'failed') {
        const ratio = Number(payment.amount) > 0 ? refundAmount / Number(payment.amount) : 1;
        const netRev = round2(Number(settlement.net_amount) * ratio);
        const feeRev = round2(Number(settlement.platform_fee) * ratio);

        if (['pending', 'approved'].includes(settlement.status)) {
          const wallet = await ensureVendorWalletLocked(conn, settlement.vendor_id);
          await conn.query(
            'UPDATE vendor_wallets SET pending_balance = GREATEST(0, pending_balance - ?) WHERE vendor_id = ?',
            [netRev, settlement.vendor_id]
          );
          if (isFullRefund) {
            await conn.query("UPDATE settlements SET status = 'failed', note = ? WHERE id = ?", [
              `Reversed on refund #${refIns.insertId}`,
              settlement.id,
            ]);
          } else {
            await conn.query(
              'UPDATE settlements SET gross_amount = GREATEST(0, gross_amount - ?), platform_fee = GREATEST(0, platform_fee - ?), net_amount = GREATEST(0, net_amount - ?) WHERE id = ?',
              [refundAmount, feeRev, netRev, settlement.id]
            );
          }
        } else if (settlement.status === 'released') {
          const wallet = await ensureVendorWalletLocked(conn, settlement.vendor_id);
          const nextBal = round2(Number(wallet.balance || 0) - netRev);
          await conn.query('UPDATE vendor_wallets SET balance = ? WHERE vendor_id = ?', [
            nextBal,
            settlement.vendor_id,
          ]);
          await conn.query(
            `INSERT INTO wallet_transactions
             (vendor_id, direction, amount, balance_after, ref_type, ref_id, project_code, note)
             VALUES (?, 'debit', ?, ?, 'refund', ?, ?, ?)`,
            [
              settlement.vendor_id,
              netRev,
              nextBal,
              refIns.insertId,
              settlement.project_code,
              `Refund reversal: ${reason}`.slice(0, 255),
            ]
          );
          if (feeRev > 0) {
            await conn.query(
              `INSERT INTO platform_fee_ledger
               (project_id, project_code, entry_type, rate_per_kw, capacity_kw, amount, note)
               VALUES (?, ?, 'fee_reversed', 0, 0, ?, ?)`,
              [settlement.project_id, settlement.project_code, feeRev, `Fee reversed on refund #${refIns.insertId}`]
            );
          }
        }
      }
    }

    return {
      before: { status: payment.status, amount: Number(payment.amount) },
      after: {
        refundId: refIns.insertId,
        paymentId,
        refundAmount,
        paymentStatus: isFullRefund ? 'refunded' : 'verified',
        reason,
      },
      payerId: payment.payer_id,
      projectCode: payment.project_code,
    };
  });

  await safeNotify(() =>
    notify({
      userId: out.payerId,
      templateKey: 'payment.refunded',
      channels: ['in_app'],
      substitutions: {
        amount: String(out.after.refundAmount),
        paymentId: String(paymentId),
        reason,
      },
      data: { paymentId, refundId: out.after.refundId, projectCode: out.projectCode },
    })
  );

  return out;
}

export { settleVerifiedSchedulePayment };
