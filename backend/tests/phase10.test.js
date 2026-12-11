import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test, after } from 'node:test';
import { pool, query, queryOne, withTransaction } from '../src/config/db.js';
import {
  payMilestoneSchema,
  submitProofSchema,
  payFeeSchema,
  releaseSettlementSchema,
  refundSchema,
} from '../src/modules/payments/schema.js';
import {
  splitInclusiveGst,
  getProjectPayments,
  payMilestoneSchedule,
  submitMilestoneProof,
  handlePaymentWebhook,
  adminVerifyPayment,
  adminReleaseSettlement,
  adminGetLedgerSummary,
  adminCreateRefund,
  getInvoicePdfFile,
  getVendorPaymentSummary,
  confirmVendorSettlement,
} from '../src/modules/payments/service.js';
import { computeDevWebhookSignature } from '../src/adapters/paymentGateway.js';
import { resolveMilestoneItems } from '../src/modules/projects/milestones.js';
import { unlockRequirementBids } from '../src/modules/bids/service.js';

test('Phase 10 Schemas & Helpers', async (t) => {
  await t.test('validates payMilestoneSchema & submitProofSchema', () => {
    const p = payMilestoneSchema.body.parse({ method: 'online', flow: 'instant', idempotencyKey: 'k-1' });
    assert.equal(p.method, 'online');
    assert.equal(p.flow, 'instant');
    const pr = submitProofSchema.body.parse({ utrReference: 'UTR998877', amount: '10000' });
    assert.equal(pr.utrReference, 'UTR998877');
    assert.equal(pr.amount, 10000);
  });

  await t.test('validates releaseSettlementSchema requires at least one selector', () => {
    assert.throws(() => releaseSettlementSchema.body.parse({}));
    const valid = releaseSettlementSchema.body.parse({ projectCode: 'ZBE-00001' });
    assert.equal(valid.projectCode, 'ZBE-00001');
  });

  await t.test('validates payFeeSchema and refundSchema', () => {
    const f = payFeeSchema.body.parse({ feeType: 'bid_unlock', requirementId: '3001' });
    assert.equal(f.feeType, 'bid_unlock');
    assert.equal(f.requirementId, 3001);
    const rf = refundSchema.body.parse({ paymentId: '5', amount: '100', reason: 'Duplicate charge' });
    assert.equal(rf.paymentId, 5);
    assert.equal(rf.amount, 100);
  });

  await t.test('splitInclusiveGst preserves exact total', () => {
    const split = splitInclusiveGst(250000, 18);
    assert.equal(split.total, 250000);
    assert.equal(Math.round((split.subtotal + split.gstAmount) * 100) / 100, 250000);
    assert.equal(split.gstPercent, 18);
  });
});

test('Phase 10 End-to-End DB Flows: Schedule, Pay, Offline Proof, Settlement Math, Rollback & Bid Unlock', async (t) => {
  const tag = `T10-${Date.now()}`;
  const createdIds = {
    reqId: null,
    bidId: null,
    projId: null,
    projCode: `ZBE-T${String(Date.now()).slice(-5)}`,
    paymentIds: [],
    invoiceIds: [],
    notifIds: [],
  };

  // Pick demo customer (1001) & vendor (1, user_id 2001) & super admin (find any is_admin=1 user)
  const adminUser = await queryOne(
    `SELECT u.id FROM users u
     JOIN user_roles ur ON u.id = ur.user_id
     JOIN roles r ON ur.role_id = r.id
     WHERE r.is_admin = 1 LIMIT 1`
  );
  assert.ok(adminUser, 'Seeded admin user must exist');

  const vendor = await queryOne('SELECT id, user_id FROM vendors WHERE id = 1 LIMIT 1');
  assert.ok(vendor, 'Seeded vendor 1 must exist');

  const prevWallet = await queryOne('SELECT balance, pending_balance FROM vendor_wallets WHERE vendor_id = ?', [
    vendor.id,
  ]);
  const startBalance = Number(prevWallet?.balance || 0);
  const startPending = Number(prevWallet?.pending_balance || 0);

  // Create synthetic requirement + bid + project (5,00,000, 5 kW, platform_fee = 5,000 -> 1000/kW)
  await withTransaction(async (conn) => {
    const [reqIns] = await conn.query(
      `INSERT INTO requirements (requirement_code, type, customer_id, title, property_type, solution_types, includes_battery, capacity_path, capacity_kw, location_text, city, state, status)
       VALUES (?, 'new', 1001, 'Phase 10 Test Solar', 'residential', JSON_ARRAY('rooftop-solar'), 0, 'A', 5, 'Chandigarh', 'Chandigarh', 'Chandigarh', 'finalized')`,
      [tag]
    );
    createdIds.reqId = reqIns.insertId;

    const [bidIns] = await conn.query(
      `INSERT INTO bids (requirement_id, vendor_id, status, total_price, panel_brand, inverter_brand, cable_brand)
       VALUES (?, ?, 'won', 500000, 'Adani', 'Growatt', 'Polycab')`,
      [createdIds.reqId, vendor.id]
    );
    createdIds.bidId = bidIns.insertId;

    const [projIns] = await conn.query(
      `INSERT INTO projects (project_code, requirement_id, bid_id, customer_id, vendor_id, type, title, property_type, capacity_kw, total_amount, platform_fee, status)
       VALUES (?, ?, ?, 1001, ?, 'new', 'Phase 10 Test Solar', 'residential', 5, 500000, 5000, 'awaiting_start')`,
      [createdIds.projCode, createdIds.reqId, createdIds.bidId, vendor.id]
    );
    createdIds.projId = projIns.insertId;

    await conn.query(
      `INSERT INTO platform_fee_ledger (project_id, project_code, entry_type, rate_per_kw, capacity_kw, amount, note)
       VALUES (?, ?, 'fee_due', 1000, 5, 5000, 'Test fee due')`,
      [createdIds.projId, createdIds.projCode]
    );

    const items = await resolveMilestoneItems(conn, {
      propertyType: 'residential',
      capacityKw: 5,
      totalAmount: 500000,
    });
    for (const m of items) {
      const st = m.seq === 1 ? 'due' : 'upcoming';
      const [msIns] = await conn.query(
        `INSERT INTO project_milestones (project_id, seq, title, description, percent, amount, is_final, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [createdIds.projId, m.seq, m.title, m.description, m.percent, m.amount, m.isFinal ? 1 : 0, st]
      );
      await conn.query(
        `INSERT INTO payment_schedules (project_id, milestone_id, seq, title, percent, amount, status)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [createdIds.projId, msIns.insertId, m.seq, m.title, m.percent, m.amount, st]
      );
    }
  });

  try {
    // 1. Schedule check: 50/40/5/5 sum === 500000
    const schedData = await getProjectPayments({ id: 1001 }, createdIds.projCode);
    assert.equal(schedData.schedules.length, 4);
    const totalSched = schedData.schedules.reduce((s, x) => s + x.amount, 0);
    assert.equal(totalSched, 500000);
    assert.deepEqual(
      schedData.schedules.map((s) => s.percent),
      [50, 40, 5, 5]
    );

    // 2. Pay milestone 1 online (dev instant) + idempotency replay
    const m1 = schedData.schedules[0];
    const idem1 = `${tag}-ms1`;
    const pay1 = await payMilestoneSchedule(1001, m1.id, { method: 'online', idempotencyKey: idem1 });
    assert.equal(pay1.status, 'verified');
    assert.equal(pay1.amount, 250000);
    assert.ok(pay1.invoiceId, 'Invoice row must be created');
    createdIds.paymentIds.push(pay1.id);
    createdIds.invoiceIds.push(pay1.invoiceId);

    const replay1 = await payMilestoneSchedule(1001, m1.id, { method: 'online', idempotencyKey: idem1 });
    assert.equal(replay1.idempotentReplay, true);
    assert.equal(replay1.id, pay1.id);

    // Check customer & vendor notifications created
    const custNotif = await queryOne(
      `SELECT id FROM notifications WHERE user_id = 1001 AND template_key = 'payment.verified' ORDER BY id DESC LIMIT 1`
    );
    const vendNotif = await queryOne(
      `SELECT id FROM notifications WHERE user_id = ? AND template_key = 'payment.received_vendor' ORDER BY id DESC LIMIT 1`,
      [vendor.user_id]
    );
    assert.ok(custNotif, 'Customer notification created');
    assert.ok(vendNotif, 'Vendor notification created');

    // Invoice PDF generation check
    const pdfRes = await getInvoicePdfFile({ id: 1001 }, pay1.invoiceId);
    assert.ok(fs.existsSync(pdfRes.fullPath), 'Invoice PDF file exists on disk');
    try {
      fs.unlinkSync(pdfRes.fullPath);
    } catch {
      // ignore cleanup
    }

    // Check vendor wallet pending balance increased by 247500 (250000 - 2500 fee)
    const afterM1Wallet = await queryOne('SELECT balance, pending_balance FROM vendor_wallets WHERE vendor_id = ?', [
      vendor.id,
    ]);
    assert.equal(Number(afterM1Wallet.pending_balance), startPending + 247500);

    // 3. Offline proof upload + admin verify on milestone 2 (2,00,000 -> fee 2,000 -> net 1,98,000)
    const m2 = schedData.schedules[1];
    const proofRes = await submitMilestoneProof(1001, m2.id, {
      utrReference: `${tag}-UTR`,
      idempotencyKey: `${tag}-ms2-proof`,
    });
    assert.equal(proofRes.status, 'proof_submitted');
    createdIds.paymentIds.push(proofRes.id);

    const verifiedM2 = await adminVerifyPayment(proofRes.id, adminUser.id);
    assert.equal(verifiedM2.after.status, 'verified');
    if (verifiedM2.after.invoiceId) createdIds.invoiceIds.push(verifiedM2.after.invoiceId);

    // 4. Webhook order flow on milestone 3 (25,000 -> fee 250 -> net 24,750)
    const m3 = schedData.schedules[2];
    const ord3 = await payMilestoneSchedule(1001, m3.id, {
      method: 'online',
      flow: 'order',
      idempotencyKey: `${tag}-ms3-ord`,
    });
    assert.equal(ord3.status, 'pending');
    assert.ok(ord3.gatewayOrderId);
    createdIds.paymentIds.push(ord3.id);

    const whPayload = { event: 'payment.captured', gatewayOrderId: ord3.gatewayOrderId };
    const whRaw = JSON.stringify(whPayload);
    const sig = computeDevWebhookSignature(whRaw);
    await assert.rejects(
      () => handlePaymentWebhook({ rawBody: whRaw, body: whPayload, headers: { 'x-webhook-signature': 'bad' } }),
      /Invalid payment webhook signature/
    );
    const whOk = await handlePaymentWebhook({
      rawBody: whRaw,
      body: whPayload,
      headers: { 'x-webhook-signature': sig },
    });
    assert.equal(whOk.status, 'verified');

    // Pay milestone 4 (25,000 -> fee 250 -> net 24,750)
    const m4 = schedData.schedules[3];
    const pay4 = await payMilestoneSchedule(1001, m4.id, {
      method: 'online',
      idempotencyKey: `${tag}-ms4`,
    });
    assert.equal(pay4.status, 'verified');
    createdIds.paymentIds.push(pay4.id);

    // 5. Transaction rollback simulation BEFORE releasing settlements
    await assert.rejects(
      () =>
        adminReleaseSettlement(
          adminUser.id,
          { projectCode: createdIds.projCode },
          {
            connHook: async () => {
              throw new Error('SIMULATED_DB_FAILURE');
            },
          }
        ),
      /SIMULATED_DB_FAILURE/
    );

    // Verify ZERO partial released rows or wallet_transactions for this project
    const partialReleased = await queryOne(
      "SELECT COUNT(*) AS cnt FROM settlements WHERE project_id = ? AND status = 'released'",
      [createdIds.projId]
    );
    const partialWt = await queryOne('SELECT COUNT(*) AS cnt FROM wallet_transactions WHERE project_code = ?', [
      createdIds.projCode,
    ]);
    assert.equal(Number(partialReleased.cnt), 0, 'No settlement released on rollback');
    assert.equal(Number(partialWt.cnt), 0, 'No wallet_transactions row left on rollback');

    // 6. Real settlement release across all 4 milestones -> Total payout = 495000, Total fee = 5000
    const rel = await adminReleaseSettlement(adminUser.id, {
      projectCode: createdIds.projCode,
      payoutReference: `${tag}-PAYOUT`,
    });
    assert.equal(rel.releasedCount, 4);
    assert.equal(rel.totalNetReleased, 495000);
    assert.equal(rel.totalPlatformFeeDeducted, 5000);

    const finalWallet = await queryOne('SELECT balance, pending_balance FROM vendor_wallets WHERE vendor_id = ?', [
      vendor.id,
    ]);
    assert.equal(Number(finalWallet.balance), startBalance + 495000);
    assert.equal(Number(finalWallet.pending_balance), startPending);

    const feeCollectedRow = await queryOne(
      "SELECT COALESCE(SUM(amount), 0) AS sum_fee FROM platform_fee_ledger WHERE project_id = ? AND entry_type = 'fee_collected'",
      [createdIds.projId]
    );
    assert.equal(Number(feeCollectedRow.sum_fee), 5000);

    // Confirm vendor receipt on one settlement & check vendor summary
    const vSum = await getVendorPaymentSummary(vendor.id);
    const firstProjSet = vSum.settlements.find((s) => s.projectCode === createdIds.projCode);
    assert.ok(firstProjSet);
    const confirmed = await confirmVendorSettlement(vendor.id, firstProjSet.id);
    assert.ok(confirmed.vendorConfirmedAt);

    // Ledger reconciliation check
    const ledger = await adminGetLedgerSummary({ projectCode: createdIds.projCode });
    assert.equal(ledger.reconciliation.isReconciled, true);

    // 7. Bid unlock writes to payments table & links bid_unlocks.payment_id
    const unlockOut = await unlockRequirementBids(1001, createdIds.reqId);
    assert.equal(unlockOut.unlocked, true);
    assert.ok(unlockOut.unlock.paymentId, 'bid_unlocks.payment_id must be populated');
    const unlockPayRow = await queryOne('SELECT fee_type, project_code, status FROM payments WHERE id = ?', [
      unlockOut.unlock.paymentId,
    ]);
    assert.equal(unlockPayRow.fee_type, 'bid_unlock');
    assert.equal(unlockPayRow.project_code, null);
    assert.equal(unlockPayRow.status, 'verified');

    // 8. Refund test on payment 1 (partial or full? test partial refund of 1000)
    const refOut = await adminCreateRefund(adminUser.id, {
      paymentId: pay1.id,
      amount: 1000,
      reason: 'Test partial adjustment',
    });
    assert.equal(refOut.after.refundAmount, 1000);
  } finally {
    // Cleanup synthetic test records and restore vendor wallet to initial state
    await withTransaction(async (conn) => {
      await conn.query('DELETE FROM bid_unlocks WHERE requirement_id = ?', [createdIds.reqId]);
      await conn.query('DELETE FROM refunds WHERE payment_id IN (SELECT id FROM payments WHERE project_id = ? OR requirement_id = ?)', [
        createdIds.projId,
        createdIds.reqId,
      ]);
      await conn.query('DELETE FROM invoices WHERE project_code = ? OR payment_id IN (SELECT id FROM payments WHERE requirement_id = ?)', [
        createdIds.projCode,
        createdIds.reqId,
      ]);
      await conn.query('DELETE FROM wallet_transactions WHERE project_code = ?', [createdIds.projCode]);
      await conn.query('DELETE FROM settlements WHERE project_id = ?', [createdIds.projId]);
      await conn.query('DELETE FROM platform_fee_ledger WHERE project_id = ?', [createdIds.projId]);
      await conn.query('DELETE FROM payment_proofs WHERE payment_id IN (SELECT id FROM payments WHERE project_id = ?)', [
        createdIds.projId,
      ]);
      await conn.query('DELETE FROM payments WHERE project_id = ? OR requirement_id = ?', [
        createdIds.projId,
        createdIds.reqId,
      ]);
      await conn.query('DELETE FROM payment_schedules WHERE project_id = ?', [createdIds.projId]);
      await conn.query('DELETE FROM project_milestones WHERE project_id = ?', [createdIds.projId]);
      await conn.query('DELETE FROM project_status_history WHERE project_id = ?', [createdIds.projId]);
      await conn.query('DELETE FROM projects WHERE id = ?', [createdIds.projId]);
      await conn.query('DELETE FROM bids WHERE id = ?', [createdIds.bidId]);
      await conn.query('DELETE FROM requirements WHERE id = ?', [createdIds.reqId]);
      await conn.query('UPDATE vendor_wallets SET balance = ?, pending_balance = ? WHERE vendor_id = ?', [
        startBalance,
        startPending,
        vendor.id,
      ]);
    });
  }
});

after(async () => {
  await pool.end();
});
