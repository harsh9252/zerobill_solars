import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { pool, query, queryOne, withTransaction } from '../src/config/db.js';
import {
  requestCompletion,
  resendCompletionOtp,
  getCompletionDetail,
  getCustomerCompletionOtp,
  withholdCompletionOtp,
  verifyCompletionOtp,
} from '../src/modules/completion/service.js';
import {
  createReview,
  updateReview,
  getVendorReviews,
  replyToReview,
} from '../src/modules/reviews/service.js';
import {
  createIssue,
  listMyIssues,
  getIssueDetail,
  addIssueComment,
  reopenIssue,
  adminAssignIssue,
  adminMediateIssue,
  adminResolveIssue,
  adminGetIssueDetail,
  createSupportTicket,
  listMySupportTickets,
  adminListSupportTickets,
  adminUpdateSupportTicket,
} from '../src/modules/issues/service.js';
import {
  listCustomerDlpRecords,
  createDlpRequest,
  listMyDlpRequests,
  vendorReviewDlpRequest,
  vendorResolveDlpRequest,
  customerConfirmDlpRequest,
} from '../src/modules/dlp/service.js';

function assertNoOtpLeaked(obj, otpValue, label) {
  const serialized = JSON.stringify(obj);
  assert.equal(Object.prototype.hasOwnProperty.call(obj || {}, 'otp'), false, `${label} must not contain otp property`);
  if (otpValue) {
    // Ensure raw OTP string is not explicitly placed under an otp-like key; serialized note/hash won't match this key
    assert.equal(serialized.includes(`"otp":"${otpValue}"`), false, `${label} must not leak raw OTP value`);
  }
}

test('Phase 12: Completion OTP, Reviews & Rating Math, Issues/Disputes, Support Tickets, DLP', async () => {
  const tag = `p12-${crypto.randomBytes(3).toString('hex')}`;
  const adminUser = await queryOne(
    `SELECT u.id FROM users u
     JOIN user_roles ur ON u.id = ur.user_id
     JOIN roles r ON ur.role_id = r.id
     WHERE r.is_admin = 1 AND u.status = 'active'
     LIMIT 1`
  );
  assert.ok(adminUser, 'Active admin user must exist');

  const ids = {
    custUserId: null,
    vendorUserId: null,
    vendorId: null,
    req1Id: null,
    req2Id: null,
    bid1Id: null,
    bid2Id: null,
    proj1Id: null,
    proj1Code: `ZBE-P12A-${tag}`,
    proj2Id: null,
    proj2Code: `ZBE-P12B-${tag}`,
    issueId: null,
    ticketId: null,
    dlpReqId: null,
  };

  await withTransaction(async (conn) => {
    const custPhone = `91${String(Date.now()).slice(-8)}`;
    const vendPhone = `92${String(Date.now()).slice(-8)}`;

    const [cuIns] = await conn.query(
      `INSERT INTO users (phone, full_name, status) VALUES (?, 'Phase12 Test Customer', 'active')`,
      [custPhone]
    );
    ids.custUserId = cuIns.insertId;

    const [vuIns] = await conn.query(
      `INSERT INTO users (phone, full_name, status) VALUES (?, 'Phase12 Test Vendor User', 'active')`,
      [vendPhone]
    );
    ids.vendorUserId = vuIns.insertId;

    const [vIns] = await conn.query(
      `INSERT INTO vendors (user_id, company_name, vendor_type, kyc_status, city, state)
       VALUES (?, ?, 'company', 'approved', 'Pune', 'Maharashtra')`,
      [ids.vendorUserId, `Solar Test Co ${tag}`]
    );
    ids.vendorId = vIns.insertId;
    await conn.query('INSERT INTO vendor_wallets (vendor_id, balance, pending_balance) VALUES (?, 0, 0)', [
      ids.vendorId,
    ]);

    const [r1] = await conn.query(
      `INSERT INTO requirements (requirement_code, type, customer_id, title, property_type, solution_types, includes_battery, capacity_path, capacity_kw, location_text, city, state, status)
       VALUES (?, 'new', ?, 'P12 Residential 5kW A', 'residential', JSON_ARRAY('rooftop-solar'), 0, 'A', 5, 'Pune, Maharashtra', 'Pune', 'Maharashtra', 'finalized')`,
      [`REQ-P12A-${tag}`, ids.custUserId]
    );
    ids.req1Id = r1.insertId;

    const [r2] = await conn.query(
      `INSERT INTO requirements (requirement_code, type, customer_id, title, property_type, solution_types, includes_battery, capacity_path, capacity_kw, location_text, city, state, status)
       VALUES (?, 'new', ?, 'P12 Residential 5kW B', 'residential', JSON_ARRAY('rooftop-solar'), 0, 'A', 5, 'Pune, Maharashtra', 'Pune', 'Maharashtra', 'finalized')`,
      [`REQ-P12B-${tag}`, ids.custUserId]
    );
    ids.req2Id = r2.insertId;

    const [b1] = await conn.query(
      `INSERT INTO bids (requirement_id, vendor_id, panel_brand, inverter_brand, cable_brand, total_price, status)
       VALUES (?, ?, 'Waaree', 'Growatt', 'Polycab', 300000, 'won')`,
      [ids.req1Id, ids.vendorId]
    );
    ids.bid1Id = b1.insertId;

    const [b2] = await conn.query(
      `INSERT INTO bids (requirement_id, vendor_id, panel_brand, inverter_brand, cable_brand, total_price, status)
       VALUES (?, ?, 'Waaree', 'Growatt', 'Polycab', 300000, 'won')`,
      [ids.req2Id, ids.vendorId]
    );
    ids.bid2Id = b2.insertId;

    const [p1] = await conn.query(
      `INSERT INTO projects (project_code, requirement_id, bid_id, customer_id, vendor_id, type, title, property_type, capacity_kw, total_amount, platform_fee, status, progress_pct)
       VALUES (?, ?, ?, ?, ?, 'new', 'P12 Project A', 'residential', 5, 300000, 5000, 'in_progress', 90)`,
      [ids.proj1Code, ids.req1Id, ids.bid1Id, ids.custUserId, ids.vendorId]
    );
    ids.proj1Id = p1.insertId;

    // Seed final milestone + pending final settlement on Project A
    const [m1] = await conn.query(
      `INSERT INTO project_milestones (project_id, seq, title, percent, amount, is_final, status)
       VALUES (?, 4, 'Final Handover', 10, 30000, 1, 'due')`,
      [ids.proj1Id]
    );
    await conn.query(
      `INSERT INTO payment_schedules (project_id, milestone_id, seq, title, percent, amount, status)
       VALUES (?, ?, 4, 'Final Handover', 10, 30000, 'due')`,
      [ids.proj1Id, m1.insertId]
    );
    await conn.query(
      `INSERT INTO settlements (project_id, vendor_id, milestone_id, gross_amount, platform_fee, net_amount, status)
       VALUES (?, ?, ?, 30000, 0, 30000, 'pending')`,
      [ids.proj1Id, ids.vendorId, m1.insertId]
    );

    const [p2] = await conn.query(
      `INSERT INTO projects (project_code, requirement_id, bid_id, customer_id, vendor_id, type, title, property_type, capacity_kw, total_amount, platform_fee, status, progress_pct)
       VALUES (?, ?, ?, ?, ?, 'new', 'P12 Project B', 'residential', 5, 300000, 5000, 'in_progress', 90)`,
      [ids.proj2Code, ids.req2Id, ids.bid2Id, ids.custUserId, ids.vendorId]
    );
    ids.proj2Id = p2.insertId;
  });

  try {
    // 1. Review BEFORE completion MUST return 409
    await assert.rejects(
      () => createReview(ids.custUserId, { projectCode: ids.proj1Code, overall: 5, comment: 'Too early' }),
      (err) => err.status === 409
    );

    // 2. Vendor requests completion -> OTP generated, NOT returned to vendor
    const reqCompRes = await requestCompletion(
      ids.vendorId,
      ids.vendorUserId,
      ids.proj1Code,
      { note: 'Installation finished and tested' },
      null
    );
    assert.equal(reqCompRes.status, 'completion_requested');

    const custOtpView = await getCustomerCompletionOtp(ids.custUserId, ids.proj1Code);
    assert.equal(custOtpView.hasActiveOtp, true);
    assert.match(String(custOtpView.otp), /^\d{4}$/);

    assertNoOtpLeaked(reqCompRes, custOtpView.otp, 'requestCompletion');
    const vendorDetail = await getCompletionDetail(
      { id: ids.vendorUserId, activeRole: 'vendor', roles: ['vendor'] },
      ids.proj1Code
    );
    assertNoOtpLeaked(vendorDetail, custOtpView.otp, 'vendor getCompletionDetail');

    // Customer withhold OTP keeps project in_progress and records reason
    const withholdRes = await withholdCompletionOtp(ids.custUserId, ids.proj1Code, {
      reason: 'Earthing rod check pending',
    });
    assert.equal(withholdRes.status, 'in_progress');
    assert.equal(withholdRes.withheld, true);

    // Vendor requests completion again -> new active OTP for customer
    await requestCompletion(ids.vendorId, ids.vendorUserId, ids.proj1Code, { note: 'Earthing fixed' }, null);
    const otpBeforeLock = (await getCustomerCompletionOtp(ids.custUserId, ids.proj1Code)).otp;
    const wrongOtp = otpBeforeLock === '0000' ? '9999' : '0000';

    // 3. Wrong OTP x5 -> locks OTP
    for (let i = 1; i <= 5; i++) {
      await assert.rejects(
        () => verifyCompletionOtp(ids.vendorId, ids.vendorUserId, ids.proj1Code, { otp: wrongOtp }),
        (err) => err.status === 400
      );
    }

    // Even right OTP must now fail with lock error (400 / 429)
    await assert.rejects(
      () => verifyCompletionOtp(ids.vendorId, ids.vendorUserId, ids.proj1Code, { otp: otpBeforeLock }),
      (err) => err.status === 429 || err.status === 400
    );

    // Backdate created_at so resend cooldown passes immediately in test, then resend
    await query('UPDATE completion_otps SET created_at = DATE_SUB(NOW(), INTERVAL 120 SECOND) WHERE project_id = ?', [
      ids.proj1Id,
    ]);
    const resendRes = await resendCompletionOtp(ids.vendorId, ids.vendorUserId, ids.proj1Code);
    const newOtpInfo = await getCustomerCompletionOtp(ids.custUserId, ids.proj1Code);
    assert.equal(newOtpInfo.isLocked, false);
    assert.match(String(newOtpInfo.otp), /^\d{4}$/);
    assertNoOtpLeaked(resendRes, newOtpInfo.otp, 'resendCompletionOtp');

    // 4. Correct OTP completes project A, auto-creates 12-month DLP record, approves final settlement
    const verifyRes = await verifyCompletionOtp(ids.vendorId, ids.vendorUserId, ids.proj1Code, {
      otp: newOtpInfo.otp,
    });
    assert.equal(verifyRes.status, 'completed');
    assert.equal(verifyRes.progressPct, 100);
    assert.equal(verifyRes.reviewEnabled, true);
    assert.ok(verifyRes.dlp?.id, 'DLP record must be created on completion');

    const dlpRow = await queryOne('SELECT * FROM dlp_records WHERE project_id = ?', [ids.proj1Id]);
    assert.equal(dlpRow.status, 'active');
    const startYear = new Date(dlpRow.starts_on).getUTCFullYear();
    const startMonth = new Date(dlpRow.starts_on).getUTCMonth();
    const endYear = new Date(dlpRow.ends_on).getUTCFullYear();
    const endMonth = new Date(dlpRow.ends_on).getUTCMonth();
    assert.equal((endYear - startYear) * 12 + (endMonth - startMonth), 12, 'DLP end must be +12 months');

    const settledRow = await queryOne('SELECT status FROM settlements WHERE project_id = ? LIMIT 1', [ids.proj1Id]);
    assert.equal(settledRow.status, 'approved', 'Final milestone settlement should advance to approved for finance release');

    // 5. Reviews: Create review 1 (rating 4), duplicate review -> 409, edit within window -> ok, past window -> 403
    const rev1 = await createReview(ids.custUserId, {
      projectCode: ids.proj1Code,
      overall: 4,
      vendorRating: 4,
      installationQuality: 4,
      professionalism: 5,
      timeline: 4,
      platformRating: 5,
      comment: 'Solid installation overall',
    });
    assert.equal(rev1.overall, 4);
    assert.equal(rev1.canEdit, true);

    await assert.rejects(
      () => createReview(ids.custUserId, { projectCode: ids.proj1Code, overall: 5 }),
      (err) => err.status === 409
    );

    const rev1Edited = await updateReview(ids.custUserId, rev1.id, { comment: 'Updated within window' });
    assert.equal(rev1Edited.comment, 'Updated within window');

    // Vendor replies once -> ok; second reply -> 409
    const replyOut = await replyToReview(ids.vendorId, rev1.id, { reply: 'Thank you for choosing us!' });
    assert.equal(replyOut.reply?.reply, 'Thank you for choosing us!');
    await assert.rejects(
      () => replyToReview(ids.vendorId, rev1.id, { reply: 'Duplicate reply' }),
      (err) => err.status === 409
    );

    // Expire review edit window -> PUT returns 403
    await query('UPDATE reviews SET created_at = DATE_SUB(NOW(), INTERVAL 30 DAY) WHERE id = ?', [rev1.id]);
    await assert.rejects(
      () => updateReview(ids.custUserId, rev1.id, { overall: 5 }),
      (err) => err.status === 403
    );

    // 6. Complete Project B and add review 2 (rating 5) -> avg rating MUST be 4.5
    await requestCompletion(ids.vendorId, ids.vendorUserId, ids.proj2Code, {}, null);
    const otp2 = (await getCustomerCompletionOtp(ids.custUserId, ids.proj2Code)).otp;
    await verifyCompletionOtp(ids.vendorId, ids.vendorUserId, ids.proj2Code, { otp: otp2 });
    await createReview(ids.custUserId, {
      projectCode: ids.proj2Code,
      overall: 5,
      vendorRating: 5,
      comment: 'Excellent work!',
    });

    const perfRow = await queryOne('SELECT rating_avg, rating_count, ranking_score FROM vendor_performance WHERE vendor_id = ?', [
      ids.vendorId,
    ]);
    assert.equal(Number(perfRow.rating_avg), 4.5, '2 reviews (4 and 5) -> vendor_performance avg 4.5');
    assert.equal(Number(perfRow.rating_count), 2);
    assert.ok(Number(perfRow.ranking_score) > 0);

    const publicRevs = await getVendorReviews(ids.vendorId);
    assert.equal(publicRevs.reviews.length, 2);
    assert.equal(publicRevs.ratingAvg, 4.5);

    // 7. Issues: Customer creates issue -> admin notified, vendor sees project-linked issue
    const createdIssue = await createIssue(ids.custUserId, {
      projectCode: ids.proj1Code,
      category: 'Quality Issue',
      description: 'Inverter fan noise during peak load',
    });
    ids.issueId = createdIssue.id;
    assert.equal(createdIssue.status, 'open');

    const adminNotif = await queryOne(
      `SELECT id FROM notifications WHERE user_id = ? AND template_key = 'issue.created' ORDER BY id DESC LIMIT 1`,
      [adminUser.id]
    );
    assert.ok(adminNotif, 'Admin must receive issue notification');

    const vendorIssues = await listMyIssues({ id: ids.vendorUserId, activeRole: 'vendor', roles: ['vendor'] }, {});
    assert.ok(
      vendorIssues.items.some((x) => x.id === ids.issueId),
      'Vendor must see project-linked issue'
    );

    // Vendor comments, Admin assigns, mediates (visible to both sides), resolves
    await addIssueComment({ id: ids.vendorUserId, activeRole: 'vendor', roles: ['vendor'] }, ids.issueId, {
      body: 'Technician scheduled for tomorrow morning',
    });
    await adminAssignIssue(ids.issueId, adminUser.id, { adminId: adminUser.id });
    const mediated = await adminMediateIssue(ids.issueId, adminUser.id, {
      body: 'Vendor to replace cooling fan under warranty within 48h',
    });
    assert.ok(mediated.detail.comments.some((c) => c.isMediation === true));
    await adminResolveIssue(ids.issueId, adminUser.id, { resolutionNote: 'Fan replaced and verified' });
    const resolvedCheck = await adminGetIssueDetail(ids.issueId);
    assert.equal(resolvedCheck.status, 'resolved');

    // 8. Reopen resolved issue -> status === 'open'
    const reopened = await reopenIssue({ id: ids.custUserId, activeRole: 'customer', roles: ['customer'] }, ids.issueId, {
      reason: 'Noise returned after 2 days',
    });
    assert.equal(reopened.status, 'open');
    const detailCheck = await getIssueDetail({ id: ids.custUserId, activeRole: 'customer', roles: ['customer'] }, ids.issueId);
    assert.equal(detailCheck.status, 'open');

    // 9. Support Tickets & DLP flow
    const ticket = await createSupportTicket(ids.custUserId, {
      subject: 'Order Issue',
      message: 'Need invoice copy for Project A',
    });
    ids.ticketId = ticket.id;
    const myTickets = await listMySupportTickets(ids.custUserId);
    assert.ok(myTickets.some((t) => t.id === ids.ticketId));
    const adminTickets = await adminListSupportTickets({ search: 'Project A' });
    assert.ok(adminTickets.items.some((t) => t.id === ids.ticketId));
    const repliedTicket = await adminUpdateSupportTicket(ids.ticketId, adminUser.id, {
      status: 'closed',
      adminReply: 'Invoice emailed and available in your project details.',
    });
    assert.equal(repliedTicket.ticket.status, 'closed');

    const dlpRecords = await listCustomerDlpRecords(ids.custUserId);
    assert.ok(dlpRecords.some((r) => r.projectCode === ids.proj1Code && r.status === 'active'));
    const dlpReq = await createDlpRequest(ids.custUserId, {
      projectCode: ids.proj1Code,
      reason: 'Wiring Problem',
      description: 'Loose conduit clamp near DCDB',
    });
    ids.dlpReqId = dlpReq.id;
    assert.equal(dlpReq.status, 'raised');

    const vendorDlpList = await listMyDlpRequests({ id: ids.vendorUserId, activeRole: 'vendor', roles: ['vendor'] }, {});
    assert.ok(vendorDlpList.items.some((r) => r.id === ids.dlpReqId));
    await vendorReviewDlpRequest(ids.vendorId, ids.dlpReqId);
    await vendorResolveDlpRequest(ids.vendorId, ids.dlpReqId, { note: 'Clamp tightened and sealed' });
    const dlpConfirmed = await customerConfirmDlpRequest(ids.custUserId, ids.dlpReqId, { confirmed: true });
    assert.equal(dlpConfirmed.status, 'resolved');
  } finally {
    await withTransaction(async (conn) => {
      if (ids.dlpReqId) await conn.query('DELETE FROM dlp_attachments WHERE request_id = ?', [ids.dlpReqId]);
      if (ids.dlpReqId) await conn.query('DELETE FROM dlp_requests WHERE id = ?', [ids.dlpReqId]);
      if (ids.proj1Id || ids.proj2Id) {
        const pids = [ids.proj1Id, ids.proj2Id].filter(Boolean);
        const ph = pids.map(() => '?').join(',');
        await conn.query(`DELETE FROM dlp_records WHERE project_id IN (${ph})`, pids);
        await conn.query(`DELETE FROM review_replies WHERE review_id IN (SELECT id FROM reviews WHERE project_id IN (${ph}))`, pids);
        await conn.query(`DELETE FROM review_photos WHERE review_id IN (SELECT id FROM reviews WHERE project_id IN (${ph}))`, pids);
        await conn.query(`DELETE FROM reviews WHERE project_id IN (${ph})`, pids);
        await conn.query(`DELETE FROM completion_otps WHERE project_id IN (${ph})`, pids);
        await conn.query(`DELETE FROM project_documents WHERE project_id IN (${ph})`, pids);
        await conn.query(`DELETE FROM project_status_history WHERE project_id IN (${ph})`, pids);
        await conn.query(`DELETE FROM settlements WHERE project_id IN (${ph})`, pids);
        await conn.query(`DELETE FROM payment_schedules WHERE project_id IN (${ph})`, pids);
        await conn.query(`DELETE FROM project_milestones WHERE project_id IN (${ph})`, pids);
      }
      if (ids.issueId) {
        await conn.query('DELETE FROM issue_attachments WHERE issue_id = ?', [ids.issueId]);
        await conn.query('DELETE FROM issue_comments WHERE issue_id = ?', [ids.issueId]);
        await conn.query('DELETE FROM issues WHERE id = ?', [ids.issueId]);
      }
      if (ids.ticketId) await conn.query('DELETE FROM support_tickets WHERE id = ?', [ids.ticketId]);
      if (ids.proj1Id) await conn.query('DELETE FROM projects WHERE id = ?', [ids.proj1Id]);
      if (ids.proj2Id) await conn.query('DELETE FROM projects WHERE id = ?', [ids.proj2Id]);
      if (ids.bid1Id) await conn.query('DELETE FROM bids WHERE id = ?', [ids.bid1Id]);
      if (ids.bid2Id) await conn.query('DELETE FROM bids WHERE id = ?', [ids.bid2Id]);
      if (ids.req1Id) await conn.query('DELETE FROM requirements WHERE id = ?', [ids.req1Id]);
      if (ids.req2Id) await conn.query('DELETE FROM requirements WHERE id = ?', [ids.req2Id]);
      if (ids.vendorId) {
        await conn.query('DELETE FROM vendor_performance WHERE vendor_id = ?', [ids.vendorId]);
        await conn.query('DELETE FROM vendor_wallets WHERE vendor_id = ?', [ids.vendorId]);
        await conn.query('DELETE FROM vendors WHERE id = ?', [ids.vendorId]);
      }
      if (ids.custUserId) {
        await conn.query('DELETE FROM notifications WHERE user_id = ?', [ids.custUserId]);
        await conn.query('DELETE FROM users WHERE id = ?', [ids.custUserId]);
      }
      if (ids.vendorUserId) {
        await conn.query('DELETE FROM notifications WHERE user_id = ?', [ids.vendorUserId]);
        await conn.query('DELETE FROM users WHERE id = ?', [ids.vendorUserId]);
      }
    });
  }
});

after(async () => {
  await pool.end();
});
