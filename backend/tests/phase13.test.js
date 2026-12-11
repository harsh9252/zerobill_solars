import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import express from 'express';
import jwt from 'jsonwebtoken';

process.env.DEV_FIXED_OTP = '1111';

import { env } from '../src/config/env.js';
import { pool, query, queryOne, withTransaction } from '../src/config/db.js';
import { clearCache } from '../src/services/settings.js';
import routes from '../src/modules/index.js';
import { errorHandler, notFoundHandler } from '../src/middlewares/errorHandler.js';
import {
  escalateOverdueDlpRequests,
  sendDlpExpiryReminders,
  sendAmcRenewalReminders,
} from '../src/jobs/aftersalesJobs.js';

function createTestServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use('/api/v1', routes);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}/api/v1` });
    });
  });
}

async function api(baseUrl, path, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/pdf')) {
    const buf = Buffer.from(await res.arrayBuffer());
    return { status: res.status, headers: res.headers, pdf: buf };
  }
  const json = await res.json().catch(() => null);
  return { status: res.status, headers: res.headers, json };
}

async function issueSessionToken(conn, userId, roleCode) {
  const refreshHash = crypto.createHash('sha256').update(crypto.randomBytes(32)).digest('hex');
  const [ins] = await conn.query(
    `INSERT INTO sessions (user_id, active_role, refresh_token_hash, expires_at)
     VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 1 DAY))`,
    [userId, roleCode, refreshHash]
  );
  const accessToken = jwt.sign({ sub: userId, role: roleCode, sid: ins.insertId }, env.jwtSecret, {
    expiresIn: '1h',
  });
  return { sessionId: ins.insertId, accessToken };
}

test('Phase 13: DLP (window, escalation, genuine/fraud+block), AMC bidding & plans, visits, reports, and cron jobs', async () => {
  const tag = `p13-${crypto.randomBytes(3).toString('hex')}`;
  const { server, baseUrl } = await createTestServer();

  const adminUser = await queryOne(
    `SELECT u.id, r.code AS role_code FROM users u
     JOIN user_roles ur ON u.id = ur.user_id
     JOIN roles r ON ur.role_id = r.id
     WHERE r.is_admin = 1 AND r.code = 'super_admin' AND u.status = 'active'
     LIMIT 1`
  );
  assert.ok(adminUser, 'Active admin user must exist');

  const origDlpHoursRow = await queryOne(
    "SELECT setting_value FROM platform_settings WHERE setting_key = 'dlp_vendor_response_hours'"
  );
  const origAmcModeRow = await queryOne(
    "SELECT setting_value FROM platform_settings WHERE setting_key = 'amc_mode'"
  );

  const ids = {
    cust1UserId: null,
    cust2UserId: null,
    cust1Phone: null,
    cust2Phone: null,
    vendor1UserId: null,
    vendor2UserId: null,
    vendor1Id: null,
    vendor2Id: null,
    projExpiredId: null,
    projExpiredCode: `ZBE-P13E-${tag}`,
    projActiveId: null,
    projActiveCode: `ZBE-P13A-${tag}`,
    seedReqIds: [],
    seedBidIds: [],
    dlpReqIds: [],
    amcReqId: null,
    amcBidId: null,
    subIds: [],
    jobIds: [],
    auditIds: [],
    paymentIds: [],
  };

  let cust1Token;
  let cust2Token;
  let vendor1Token;
  let vendor2Token;
  let adminToken;

  try {
    await withTransaction(async (conn) => {
      const rnd = String(Date.now()).slice(-7);
      ids.cust1Phone = `931${rnd}`;
      ids.cust2Phone = `932${rnd}`;
      const v1Phone = `933${rnd}`;
      const v2Phone = `934${rnd}`;

      const [c1] = await conn.query(
        `INSERT INTO users (phone, full_name, status, profile_completed) VALUES (?, 'P13 Customer One', 'active', 1)`,
        [ids.cust1Phone]
      );
      ids.cust1UserId = c1.insertId;

      const [c2] = await conn.query(
        `INSERT INTO users (phone, full_name, status, profile_completed) VALUES (?, 'P13 Customer Two', 'active', 1)`,
        [ids.cust2Phone]
      );
      ids.cust2UserId = c2.insertId;

      const [v1u] = await conn.query(
        `INSERT INTO users (phone, full_name, status, profile_completed) VALUES (?, 'P13 Vendor Pune', 'active', 1)`,
        [v1Phone]
      );
      ids.vendor1UserId = v1u.insertId;

      const [v2u] = await conn.query(
        `INSERT INTO users (phone, full_name, status, profile_completed) VALUES (?, 'P13 Vendor Jaipur', 'active', 1)`,
        [v2Phone]
      );
      ids.vendor2UserId = v2u.insertId;

      const [[custRole]] = await conn.query("SELECT id FROM roles WHERE code = 'customer' LIMIT 1");
      const [[vendRole]] = await conn.query("SELECT id FROM roles WHERE code = 'vendor' LIMIT 1");
      await conn.query('INSERT INTO user_roles (user_id, role_id) VALUES (?, ?), (?, ?)', [
        ids.cust1UserId,
        custRole.id,
        ids.cust2UserId,
        custRole.id,
      ]);
      await conn.query('INSERT INTO user_roles (user_id, role_id) VALUES (?, ?), (?, ?)', [
        ids.vendor1UserId,
        vendRole.id,
        ids.vendor2UserId,
        vendRole.id,
      ]);

      const [v1] = await conn.query(
        `INSERT INTO vendors (user_id, company_name, vendor_type, kyc_status, city, state, experience_years)
         VALUES (?, ?, 'company', 'approved', 'Pune', 'Maharashtra', 6)`,
        [ids.vendor1UserId, `Pune Solar Care ${tag}`]
      );
      ids.vendor1Id = v1.insertId;
      await conn.query('INSERT INTO vendor_wallets (vendor_id, balance, pending_balance) VALUES (?, 0, 0)', [ids.vendor1Id]);
      await conn.query(
        `INSERT INTO vendor_service_areas (vendor_id, state, city) VALUES (?, 'Maharashtra', 'Pune')`,
        [ids.vendor1Id]
      );

      const [v2] = await conn.query(
        `INSERT INTO vendors (user_id, company_name, vendor_type, kyc_status, city, state, experience_years)
         VALUES (?, ?, 'company', 'approved', 'Jaipur', 'Rajasthan', 4)`,
        [ids.vendor2UserId, `Jaipur Solar Care ${tag}`]
      );
      ids.vendor2Id = v2.insertId;
      await conn.query('INSERT INTO vendor_wallets (vendor_id, balance, pending_balance) VALUES (?, 0, 0)', [ids.vendor2Id]);
      await conn.query(
        `INSERT INTO vendor_service_areas (vendor_id, state, city) VALUES (?, 'Rajasthan', 'Jaipur')`,
        [ids.vendor2Id]
      );

      // Seed requirements & winning bids for the two completed projects
      const [sr1] = await conn.query(
        `INSERT INTO requirements (requirement_code, type, customer_id, title, property_type, solution_types, includes_battery, capacity_path, capacity_kw, location_text, city, state, status)
         VALUES (?, 'new', ?, 'P13 Expired DLP Solar', 'residential', JSON_ARRAY('rooftop-solar'), 0, 'A', 5, 'Pune, Maharashtra', 'Pune', 'Maharashtra', 'finalized')`,
        [`REQ-P13E-${tag}`, ids.cust1UserId]
      );
      const [sr2] = await conn.query(
        `INSERT INTO requirements (requirement_code, type, customer_id, title, property_type, solution_types, includes_battery, capacity_path, capacity_kw, location_text, city, state, status)
         VALUES (?, 'new', ?, 'P13 Active DLP Solar', 'residential', JSON_ARRAY('rooftop-solar'), 0, 'A', 5, 'Pune, Maharashtra', 'Pune', 'Maharashtra', 'finalized')`,
        [`REQ-P13A-${tag}`, ids.cust2UserId]
      );
      ids.seedReqIds.push(sr1.insertId, sr2.insertId);

      const [sb1] = await conn.query(
        `INSERT INTO bids (requirement_id, vendor_id, panel_brand, inverter_brand, cable_brand, total_price, status)
         VALUES (?, ?, 'Waaree', 'Growatt', 'Polycab', 250000, 'won')`,
        [sr1.insertId, ids.vendor1Id]
      );
      const [sb2] = await conn.query(
        `INSERT INTO bids (requirement_id, vendor_id, panel_brand, inverter_brand, cable_brand, total_price, status)
         VALUES (?, ?, 'Waaree', 'Growatt', 'Polycab', 260000, 'won')`,
        [sr2.insertId, ids.vendor1Id]
      );
      ids.seedBidIds.push(sb1.insertId, sb2.insertId);

      // Completed + 13 months old project -> DLP expired
      const [pExp] = await conn.query(
        `INSERT INTO projects (project_code, requirement_id, bid_id, customer_id, vendor_id, type, title, property_type, capacity_kw, total_amount, status, completed_at)
         VALUES (?, ?, ?, ?, ?, 'new', 'P13 Expired DLP Solar', 'residential', 5, 250000, 'completed', DATE_SUB(NOW(), INTERVAL 13 MONTH))`,
        [ids.projExpiredCode, sr1.insertId, sb1.insertId, ids.cust1UserId, ids.vendor1Id]
      );
      ids.projExpiredId = pExp.insertId;
      await conn.query(
        `INSERT INTO dlp_records (project_id, starts_on, ends_on, status)
         VALUES (?, DATE_SUB(CURDATE(), INTERVAL 13 MONTH), DATE_SUB(CURDATE(), INTERVAL 1 MONTH), 'active')`,
        [ids.projExpiredId]
      );

      // Completed active project -> DLP valid (ends in 20 days so expiry reminder also triggers)
      const [pAct] = await conn.query(
        `INSERT INTO projects (project_code, requirement_id, bid_id, customer_id, vendor_id, type, title, property_type, capacity_kw, total_amount, status, completed_at)
         VALUES (?, ?, ?, ?, ?, 'new', 'P13 Active DLP Solar', 'residential', 5, 260000, 'completed', DATE_SUB(NOW(), INTERVAL 11 MONTH))`,
        [ids.projActiveCode, sr2.insertId, sb2.insertId, ids.cust2UserId, ids.vendor1Id]
      );
      ids.projActiveId = pAct.insertId;
      await conn.query(
        `INSERT INTO dlp_records (project_id, starts_on, ends_on, status)
         VALUES (?, DATE_SUB(CURDATE(), INTERVAL 11 MONTH), DATE_ADD(CURDATE(), INTERVAL 20 DAY), 'active')`,
        [ids.projActiveId]
      );

      cust1Token = (await issueSessionToken(conn, ids.cust1UserId, 'customer')).accessToken;
      cust2Token = (await issueSessionToken(conn, ids.cust2UserId, 'customer')).accessToken;
      vendor1Token = (await issueSessionToken(conn, ids.vendor1UserId, 'vendor')).accessToken;
      vendor2Token = (await issueSessionToken(conn, ids.vendor2UserId, 'vendor')).accessToken;
      adminToken = (await issueSessionToken(conn, adminUser.id, 'super_admin')).accessToken;
    });

    // 1. DLP window: Completed + 13 months old project -> 409 'DLP expired'
    const expDlpRes = await api(baseUrl, '/dlp/requests', {
      method: 'POST',
      token: cust1Token,
      body: {
        projectCode: ids.projExpiredCode,
        reason: 'Inverter Issue',
        description: 'Inverter trip after 13 months',
      },
    });
    assert.equal(expDlpRes.status, 409, `Expected 409 DLP expired, got ${expDlpRes.status}: ${JSON.stringify(expDlpRes.json)}`);
    assert.match(expDlpRes.json.message, /DLP expired/i);

    // 2. Escalation: setting dlp_vendor_response_hours = 0 -> cron marks overdue request escalated
    const setHoursRes = await api(baseUrl, '/admin/config/settings/dlp_vendor_response_hours', {
      method: 'PUT',
      token: adminToken,
      body: { value: 0 },
    });
    assert.equal(setHoursRes.status, 200);

    const activeDlpRes = await api(baseUrl, '/dlp/requests', {
      method: 'POST',
      token: cust2Token,
      body: {
        projectCode: ids.projActiveCode,
        reason: 'Wiring Problem',
        description: 'ACDB terminal loose connection',
        attachments: ['dlp/sample-evidence.jpg'],
      },
    });
    assert.equal(activeDlpRes.status, 201, `Expected 201, got ${activeDlpRes.status}: ${JSON.stringify(activeDlpRes.json)}`);
    const dlpReqId = activeDlpRes.json.data.id;
    ids.dlpReqIds.push(dlpReqId);

    const escRun = await escalateOverdueDlpRequests();
    ids.jobIds.push(escRun.jobId);
    assert.ok(escRun.escalatedIds.includes(dlpReqId), 'Overdue DLP request must be escalated by job');

    const adminEscRes = await api(baseUrl, '/dlp/admin/escalated?limit=50', { token: adminToken });
    assert.equal(adminEscRes.status, 200);
    assert.ok(
      adminEscRes.json.data.items.some((r) => r.id === dlpReqId && r.status === 'escalated'),
      'Escalated request must appear in /dlp/admin/escalated'
    );

    // Admin genuine -> push back to vendor -> vendor responds -> customer rejects -> escalated again
    const genuineRes = await api(baseUrl, `/dlp/admin/${dlpReqId}/genuine`, {
      method: 'POST',
      token: adminToken,
      body: { action: 'push_to_vendor', note: 'Vendor must inspect immediately' },
    });
    assert.equal(genuineRes.status, 200);
    assert.equal(genuineRes.json.data.status, 'under_review');

    const respondRes = await api(baseUrl, `/dlp/requests/${dlpReqId}/respond`, {
      method: 'POST',
      token: vendor1Token,
      body: { status: 'resolved', note: 'Replaced ACDB terminal' },
    });
    assert.equal(respondRes.status, 200);
    assert.equal(respondRes.json.data.status, 'vendor_responded');

    const rejectRes = await api(baseUrl, `/dlp/requests/${dlpReqId}/reject-resolution`, {
      method: 'POST',
      token: cust2Token,
      body: { note: 'Issue persists' },
    });
    assert.equal(rejectRes.status, 200);
    assert.equal(rejectRes.json.data.status, 'escalated');

    // 3. Fraud action: Admin fraud -> customer suspended, audit row, user login 403
    const fraudRes = await api(baseUrl, `/dlp/admin/${dlpReqId}/fraud`, {
      method: 'POST',
      token: adminToken,
      body: { block: 'customer', reason: 'Repeated false claim verified by site photos' },
    });
    assert.equal(fraudRes.status, 200);
    assert.equal(fraudRes.json.data.status, 'fraud_denied');

    const suspendedUser = await queryOne('SELECT status FROM users WHERE id = ?', [ids.cust2UserId]);
    assert.equal(suspendedUser.status, 'suspended');

    const fraudAudit = await queryOne(
      "SELECT * FROM audit_logs WHERE action = 'dlp.fraud' AND entity_type = 'dlp_request' AND entity_id = ? ORDER BY id DESC LIMIT 1",
      [String(dlpReqId)]
    );
    assert.ok(fraudAudit, 'Audit row for dlp.fraud must exist');
    ids.auditIds.push(fraudAudit.id);

    const sendOtpRes = await api(baseUrl, '/auth/send-otp', {
      method: 'POST',
      body: { phone: ids.cust2Phone },
    });
    assert.equal(sendOtpRes.status, 200);

    const verifyOtpRes = await api(baseUrl, '/auth/verify-otp', {
      method: 'POST',
      body: { phone: ids.cust2Phone, otp: '1111' },
    });
    assert.equal(verifyOtpRes.status, 403, `Suspended user login must return 403, got ${verifyOtpRes.status}`);

    // 4. Post AMC requirement: Customer POST requirement kind amc -> admin approve -> visible to eligible vendor only
    const postAmcReq = await api(baseUrl, '/requirements', {
      method: 'POST',
      token: cust1Token,
      body: {
        kind: 'amc',
        title: `AMC Pune 10kW ${tag}`,
        siteName: `Pune Rooftop ${tag}`,
        propertyType: 'residential',
        capacityKw: 10,
        city: 'Pune',
        state: 'Maharashtra',
        amcDurationMonths: 12,
        amcVisitsPerYear: 6,
        amcCoverage: ['Panel Cleaning', 'Inverter Check'],
        notes: 'Need regular solar cleaning',
      },
    });
    assert.equal(postAmcReq.status, 201, `Expected 201, got ${postAmcReq.status}: ${JSON.stringify(postAmcReq.json)}`);
    ids.amcReqId = postAmcReq.json.data.id;
    assert.equal(postAmcReq.json.data.requirementKind, 'amc');

    const approveReqRes = await api(baseUrl, `/requirements/admin/${ids.amcReqId}/approve`, {
      method: 'POST',
      token: adminToken,
      body: { biddingDays: 7 },
    });
    assert.equal(approveReqRes.status, 200);

    const v1OppRes = await api(baseUrl, '/bids/opportunities?type=om&limit=50', { token: vendor1Token });
    assert.equal(v1OppRes.status, 200);
    assert.ok(
      v1OppRes.json.data.items.some((o) => o.id === ids.amcReqId),
      'Eligible Pune vendor must see approved Pune AMC requirement'
    );

    const v2OppRes = await api(baseUrl, '/bids/opportunities?type=om&limit=50', { token: vendor2Token });
    assert.equal(v2OppRes.status, 200);
    assert.equal(
      v2OppRes.json.data.items.some((o) => o.id === ids.amcReqId),
      false,
      'Ineligible Jaipur vendor must NOT see Pune residential AMC requirement'
    );

    // 5. Bid + finalize: Vendor bid monthly 1500 -> admin verify -> customer finalize -> amc_subscriptions row, total 18000
    const bidRes = await api(baseUrl, '/bids', {
      method: 'POST',
      token: vendor1Token,
      body: {
        requirementId: ids.amcReqId,
        monthlyPrice: 1500,
        amcMonths: 12,
        amcVisits: 6,
        amcCoverage: ['Panel Cleaning', 'Inverter Check'],
        amcResponseTime: 'Within 24 hours',
        amcPartsIncluded: true,
        amcTerms: 'All standard consumables included',
      },
    });
    assert.equal(bidRes.status, 201, `Expected 201 bid, got ${bidRes.status}: ${JSON.stringify(bidRes.json)}`);
    ids.amcBidId = bidRes.json.data.id;

    const verifyBidRes = await api(baseUrl, `/bids/admin/${ids.amcBidId}/approve`, {
      method: 'POST',
      token: adminToken,
    });
    assert.equal(verifyBidRes.status, 200);

    const finalizeRes = await api(baseUrl, `/bids/${ids.amcBidId}/finalize`, {
      method: 'POST',
      token: cust1Token,
      body: { agreed: true, paymentMethod: 'online' },
    });
    assert.equal(finalizeRes.status, 201, `Expected 201 finalize, got ${finalizeRes.status}: ${JSON.stringify(finalizeRes.json)}`);
    assert.equal(finalizeRes.json.data.type, 'amc');
    assert.match(finalizeRes.json.data.contractCode, /^AMC-\d{5}$/);
    assert.equal(Number(finalizeRes.json.data.totalCost), 18000);
    const subId = finalizeRes.json.data.subscriptionId;
    ids.subIds.push(subId);
    if (finalizeRes.json.data.payment?.paymentId) ids.paymentIds.push(finalizeRes.json.data.payment.paymentId);

    // 6. Visit lifecycle: Vendor schedule -> complete with report -> customer downloads PDF report
    const assignedRes = await api(baseUrl, '/amc/assigned?limit=20', { token: vendor1Token });
    assert.equal(assignedRes.status, 200);
    const assignedSub = assignedRes.json.data.items.find((s) => s.id === subId);
    assert.ok(assignedSub, 'Finalized AMC contract must appear in /amc/assigned');
    assert.equal(assignedSub.visits.length, 6);

    const firstVisitId = assignedSub.visits[0].id;
    const schedRes = await api(baseUrl, `/amc/visits/${firstVisitId}/schedule`, {
      method: 'POST',
      token: vendor1Token,
      body: {
        scheduledOn: new Date().toISOString().slice(0, 10),
        reason: 'Panel Cleaning',
        description: 'Initial quarterly cleaning visit',
      },
    });
    assert.equal(schedRes.status, 200);
    assert.equal(schedRes.json.data.visits[0].status, 'scheduled');

    const completeRes = await api(baseUrl, `/amc/visits/${firstVisitId}/complete`, {
      method: 'POST',
      token: vendor1Token,
      body: {
        report: 'Cleaned all 20 panels, checked inverter DC/AC voltage, tightened MC4 connectors.',
        nextVisitDate: new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10),
      },
    });
    assert.equal(completeRes.status, 200);
    assert.equal(completeRes.json.data.consumedVisits, 1);
    assert.ok(completeRes.json.data.visits[0].report, 'Service report record must be created');

    const reportPdfRes = await api(baseUrl, `/amc/visits/${firstVisitId}/report`, { token: cust1Token });
    assert.equal(reportPdfRes.status, 200);
    assert.match(reportPdfRes.headers.get('content-type') || '', /application\/pdf/i);
    assert.ok(reportPdfRes.pdf.subarray(0, 4).toString('utf8') === '%PDF', 'Downloaded file must be valid PDF');

    // 7. Plans mode: amc_mode = 'both' -> /amc/plans returns plans -> subscribe -> admin assign -> renewal reminders job
    const setModeRes = await api(baseUrl, '/admin/config/settings/amc_mode', {
      method: 'PUT',
      token: adminToken,
      body: { value: 'both' },
    });
    assert.equal(setModeRes.status, 200);

    const plansRes = await api(baseUrl, '/amc/plans');
    assert.equal(plansRes.status, 200);
    assert.equal(plansRes.json.data.amcMode, 'both');
    assert.equal(plansRes.json.data.plansEnabled, true);
    assert.ok(plansRes.json.data.items.length >= 3, 'Basic (4), Standard (6), Premium (9) plans must be returned');
    const standardPlan = plansRes.json.data.items.find((p) => p.code === 'standard') || plansRes.json.data.items[0];

    const subPlanRes = await api(baseUrl, '/amc/subscribe', {
      method: 'POST',
      token: cust1Token,
      body: {
        planId: standardPlan.id,
        siteName: `Fixed Plan Villa ${tag}`,
        capacityKw: 8,
        propertyType: 'residential',
        city: 'Pune',
        state: 'Maharashtra',
      },
    });
    assert.equal(subPlanRes.status, 201);
    const fixedSubId = subPlanRes.json.data.id;
    ids.subIds.push(fixedSubId);
    if (subPlanRes.json.data.paymentId) ids.paymentIds.push(subPlanRes.json.data.paymentId);

    const assignVendorRes = await api(baseUrl, `/amc/admin/subscriptions/${fixedSubId}/assign-vendor`, {
      method: 'POST',
      token: adminToken,
      body: { vendorId: ids.vendor1Id, note: 'Assigned Pune AMC partner' },
    });
    assert.equal(assignVendorRes.status, 200);
    assert.equal(assignVendorRes.json.data.vendorId, ids.vendor1Id);

    // Move ends_on within 15 days and run cron jobs (use projExpiredId since projActiveId was blocked by fraud)
    await query(
      "UPDATE dlp_records SET status = 'active', ends_on = DATE_ADD(CURDATE(), INTERVAL 15 DAY), reminder_sent_at = NULL WHERE project_id = ?",
      [ids.projExpiredId]
    );
    await query('UPDATE amc_subscriptions SET ends_on = DATE_ADD(CURDATE(), INTERVAL 15 DAY) WHERE id = ?', [subId]);

    const dlpRemRun = await sendDlpExpiryReminders();
    ids.jobIds.push(dlpRemRun.jobId);
    assert.ok(dlpRemRun.remindersSent >= 1, 'DLP expiry reminder should fire');

    const amcRemRun = await sendAmcRenewalReminders();
    ids.jobIds.push(amcRemRun.jobId);
    assert.ok(amcRemRun.remindersSent >= 1, 'AMC renewal reminder should fire');

    const adminJobsRes = await api(baseUrl, '/admin/jobs?limit=20', { token: adminToken });
    assert.equal(adminJobsRes.status, 200);
    assert.ok(adminJobsRes.json.data.items.some((j) => j.jobName === 'dlp.escalate_overdue'));
    assert.ok(adminJobsRes.json.data.items.some((j) => j.jobName === 'amc.renewal_reminders'));
  } finally {
    await new Promise((resolve) => server.close(resolve));

    await query("UPDATE platform_settings SET setting_value = ? WHERE setting_key = 'dlp_vendor_response_hours'", [
      origDlpHoursRow?.setting_value ?? '48',
    ]);
    await query("UPDATE platform_settings SET setting_value = ? WHERE setting_key = 'amc_mode'", [
      origAmcModeRow?.setting_value ?? 'bidding',
    ]);
    clearCache();

    await withTransaction(async (conn) => {
      if (ids.jobIds.length) {
        const ph = ids.jobIds.map(() => '?').join(',');
        await conn.query(`DELETE FROM background_jobs WHERE id IN (${ph})`, ids.jobIds);
      }
      if (ids.auditIds.length) {
        const ph = ids.auditIds.map(() => '?').join(',');
        await conn.query(`DELETE FROM audit_logs WHERE id IN (${ph})`, ids.auditIds);
      }
      const uids = [ids.cust1UserId, ids.cust2UserId, ids.vendor1UserId, ids.vendor2UserId].filter(Boolean);
      if (uids.length) {
        const uph = uids.map(() => '?').join(',');
        await conn.query(
          `DELETE FROM amc_attachments WHERE subscription_id IN (SELECT id FROM amc_subscriptions WHERE customer_id IN (${uph}))`,
          uids
        );
        await conn.query(
          `DELETE FROM service_reports WHERE visit_id IN (SELECT id FROM amc_visits WHERE subscription_id IN (SELECT id FROM amc_subscriptions WHERE customer_id IN (${uph})))`,
          uids
        );
        await conn.query(
          `DELETE FROM amc_visits WHERE subscription_id IN (SELECT id FROM amc_subscriptions WHERE customer_id IN (${uph}))`,
          uids
        );
        await conn.query(`DELETE FROM amc_subscriptions WHERE customer_id IN (${uph})`, uids);
      }
      if (ids.dlpReqIds.length) {
        const ph = ids.dlpReqIds.map(() => '?').join(',');
        await conn.query(`DELETE FROM dlp_attachments WHERE request_id IN (${ph})`, ids.dlpReqIds);
        await conn.query(`DELETE FROM dlp_requests WHERE id IN (${ph})`, ids.dlpReqIds);
      }
      const pids = [ids.projExpiredId, ids.projActiveId].filter(Boolean);
      if (pids.length) {
        const ph = pids.map(() => '?').join(',');
        await conn.query(`DELETE FROM dlp_records WHERE project_id IN (${ph})`, pids);
        await conn.query(`DELETE FROM projects WHERE id IN (${ph})`, pids);
      }
      const allBids = [ids.amcBidId, ...ids.seedBidIds].filter(Boolean);
      if (allBids.length) {
        const ph = allBids.map(() => '?').join(',');
        await conn.query(`DELETE FROM bid_status_history WHERE bid_id IN (${ph})`, allBids);
        await conn.query(`DELETE FROM bids WHERE id IN (${ph})`, allBids);
      }
      const allReqs = [ids.amcReqId, ...ids.seedReqIds].filter(Boolean);
      if (allReqs.length) {
        const ph = allReqs.map(() => '?').join(',');
        await conn.query(`DELETE FROM requirement_vendor_eligibility WHERE requirement_id IN (${ph})`, allReqs);
        await conn.query(`DELETE FROM requirement_status_history WHERE requirement_id IN (${ph})`, allReqs);
        await conn.query(`DELETE FROM requirements WHERE id IN (${ph})`, allReqs);
      }
      if (uids.length) {
        const uph = uids.map(() => '?').join(',');
        await conn.query(
          `DELETE FROM invoices WHERE payment_id IN (SELECT id FROM payments WHERE payer_id IN (${uph}))`,
          uids
        );
        await conn.query(`DELETE FROM payments WHERE payer_id IN (${uph})`, uids);
      }
      const vids = [ids.vendor1Id, ids.vendor2Id].filter(Boolean);
      if (vids.length) {
        const ph = vids.map(() => '?').join(',');
        await conn.query(`DELETE FROM vendor_kyc_history WHERE vendor_id IN (${ph})`, vids);
        await conn.query(`DELETE FROM vendor_service_areas WHERE vendor_id IN (${ph})`, vids);
        await conn.query(`DELETE FROM vendor_wallets WHERE vendor_id IN (${ph})`, vids);
        await conn.query(`DELETE FROM vendors WHERE id IN (${ph})`, vids);
      }
      const phones = [ids.cust1Phone, ids.cust2Phone].filter(Boolean);
      if (phones.length) {
        const ph = phones.map(() => '?').join(',');
        await conn.query(`DELETE FROM otp_codes WHERE phone IN (${ph})`, phones);
      }
      if (uids.length) {
        const ph = uids.map(() => '?').join(',');
        await conn.query(`DELETE FROM sessions WHERE user_id IN (${ph})`, uids);
        await conn.query(`DELETE FROM notifications WHERE user_id IN (${ph})`, uids);
        await conn.query(`DELETE FROM user_roles WHERE user_id IN (${ph})`, uids);
        await conn.query(`DELETE FROM users WHERE id IN (${ph})`, uids);
      }
    });
  }
});

after(async () => {
  await pool.end();
});
