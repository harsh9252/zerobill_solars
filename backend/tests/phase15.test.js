import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import express from 'express';
import jwt from 'jsonwebtoken';

process.env.DEV_FIXED_OTP = '1111';
process.env.ENABLE_JOBS = 'false';

import { env } from '../src/config/env.js';
import { pool, query, queryOne, withTransaction } from '../src/config/db.js';
import { clearCache } from '../src/services/settings.js';
import routes from '../src/modules/index.js';
import { errorHandler, notFoundHandler } from '../src/middlewares/errorHandler.js';
import {
  enqueueJob,
  runDueJobs,
} from '../src/jobs/queueRunner.js';
import {
  JOB_HANDLERS,
  runCloseBiddingJob,
  runOtpCleanupJob,
  runDlpExpiryReminderJob,
  runAmcRenewalReminderJob,
  runMilestonePaymentReminderJob,
  runSessionCleanupJob,
  runVendorKycStaleJob,
} from '../src/jobs/handlers.js';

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
  if (ct.includes('text/csv')) {
    const buf = Buffer.from(await res.arrayBuffer());
    return { status: res.status, headers: res.headers, csvBuf: buf, csv: buf.toString('utf8') };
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

test('Phase 15A: Dashboards, SQL Reports, CSV Export, Permissions (403), Ads CRUD', async () => {
  const tag = `p15a-${crypto.randomBytes(3).toString('hex')}`;
  const { server, baseUrl } = await createTestServer();

  const superAdmin = await queryOne(
    `SELECT u.id FROM users u
     JOIN user_roles ur ON u.id = ur.user_id
     JOIN roles r ON ur.role_id = r.id
     WHERE r.code = 'super_admin' AND u.status = 'active' LIMIT 1`
  );
  assert.ok(superAdmin, 'Super admin must exist');

  const ids = {
    userIds: [],
    vendorId: null,
    reqId: null,
    bidId: null,
    projId: null,
    projCode: null,
    slotId: null,
    campaignId: null,
  };

  try {
    let superToken, mktToken, finToken, custToken, vendorToken;
    const phoneSuffix = String(Math.floor(10000000 + Math.random() * 89999999));

    await withTransaction(async (conn) => {
      // Marketplace Admin & Finance Admin test users
      const [mIns] = await conn.query(
        `INSERT INTO users (email, full_name, password_hash, status) VALUES (?, 'P15 Marketplace Admin', 'x', 'active')`,
        [`mkt-${tag}@zbe.test`]
      );
      ids.userIds.push(mIns.insertId);
      await conn.query('INSERT INTO user_roles (user_id, role_id) VALUES (?, 3)', [mIns.insertId]);

      const [fIns] = await conn.query(
        `INSERT INTO users (email, full_name, password_hash, status) VALUES (?, 'P15 Finance Admin', 'x', 'active')`,
        [`fin-${tag}@zbe.test`]
      );
      ids.userIds.push(fIns.insertId);
      await conn.query('INSERT INTO user_roles (user_id, role_id) VALUES (?, 4)', [fIns.insertId]);

      // Customer + Vendor
      const [cIns] = await conn.query(
        `INSERT INTO users (phone, full_name, account_type, status, phone_verified_at, profile_completed)
         VALUES (?, 'P15 Customer', 'individual', 'active', NOW(), 1)`,
        [`91${phoneSuffix}`]
      );
      ids.userIds.push(cIns.insertId);
      await conn.query('INSERT INTO user_roles (user_id, role_id) VALUES (?, 1)', [cIns.insertId]);
      await conn.query(
        `INSERT INTO customer_profiles (user_id, profile_type, city, state, pincode)
         VALUES (?, 'individual', 'Chandigarh', 'Chandigarh', '160017')`,
        [cIns.insertId]
      );

      const [vUserIns] = await conn.query(
        `INSERT INTO users (phone, full_name, account_type, status, phone_verified_at, profile_completed)
         VALUES (?, 'P15 Vendor', 'company', 'active', NOW(), 1)`,
        [`92${phoneSuffix}`]
      );
      ids.userIds.push(vUserIns.insertId);
      await conn.query('INSERT INTO user_roles (user_id, role_id) VALUES (?, 2)', [vUserIns.insertId]);

      const [vIns] = await conn.query(
        `INSERT INTO vendors (user_id, vendor_type, company_name, city, state, kyc_status, verified_at, rating_avg, rating_count)
         VALUES (?, 'epc', 'P15 Solar EPC', 'Chandigarh', 'Chandigarh', 'approved', NOW(), 4.5, 10)`,
        [vUserIns.insertId]
      );
      ids.vendorId = vIns.insertId;
      await conn.query('INSERT INTO vendor_wallets (vendor_id, balance, pending_balance) VALUES (?, 0, 0)', [ids.vendorId]);

      // Requirement + Bid + Project + Payment + Settlement + Platform Fee + Invoice
      const [rIns] = await conn.query(
        `INSERT INTO requirements (requirement_code, type, customer_id, title, property_type, solution_types, capacity_path, capacity_kw, location_text, city, state, status)
         VALUES (?, 'new', ?, 'P15 Rooftop', 'residential', JSON_ARRAY('rooftop-solar'), 'A', 10, 'Chandigarh', 'Chandigarh', 'Chandigarh', 'finalized')`,
        [`REQ-${tag}`, cIns.insertId]
      );
      ids.reqId = rIns.insertId;

      const [bIns] = await conn.query(
        `INSERT INTO bids (requirement_id, vendor_id, panel_brand, inverter_brand, cable_brand, total_price, status)
         VALUES (?, ?, 'Adani', 'Growatt', 'Polycab', 500000, 'won')`,
        [ids.reqId, ids.vendorId]
      );
      ids.bidId = bIns.insertId;

      ids.projCode = `ZBE-P15-${tag.slice(-4)}`;
      const [pIns] = await conn.query(
        `INSERT INTO projects (project_code, requirement_id, bid_id, customer_id, vendor_id, type, title, property_type, capacity_kw, total_amount, platform_fee, status, progress_pct, completed_at)
         VALUES (?, ?, ?, ?, ?, 'new', 'P15 Rooftop Project', 'residential', 10, 500000, 5000, 'completed', 100, NOW())`,
        [ids.projCode, ids.reqId, ids.bidId, cIns.insertId, ids.vendorId]
      );
      ids.projId = pIns.insertId;

      const [payIns] = await conn.query(
        `INSERT INTO payments (payer_id, fee_type, project_id, project_code, amount, gst_amount, method, status, verified_at)
         VALUES (?, 'milestone', ?, ?, 500000, 76271.19, 'online', 'verified', NOW())`,
        [cIns.insertId, ids.projId, ids.projCode]
      );

      await conn.query(
        `INSERT INTO platform_fee_ledger (project_id, project_code, entry_type, rate_per_kw, capacity_kw, amount, note)
         VALUES (?, ?, 'fee_collected', 500, 10, 5000, 'Test collected fee')`,
        [ids.projId, ids.projCode]
      );

      await conn.query(
        `INSERT INTO settlements (project_id, project_code, vendor_id, payment_id, gross_amount, platform_fee, net_amount, status, released_at)
         VALUES (?, ?, ?, ?, 500000, 5000, 495000, 'released', NOW())`,
        [ids.projId, ids.projCode, ids.vendorId, payIns.insertId]
      );

      await conn.query(
        `INSERT INTO invoices (invoice_no, invoice_type, payment_id, project_code, billed_to_user_id, subtotal, gst_percent, gst_amount, total)
         VALUES (?, 'platform_fee', ?, ?, ?, 4237.29, 18, 762.71, 5000)`,
        [`INV-${tag}`, payIns.insertId, ids.projCode, cIns.insertId]
      );

      superToken = (await issueSessionToken(conn, superAdmin.id, 'super_admin')).accessToken;
      mktToken = (await issueSessionToken(conn, mIns.insertId, 'marketplace_admin')).accessToken;
      finToken = (await issueSessionToken(conn, fIns.insertId, 'finance_admin')).accessToken;
      custToken = (await issueSessionToken(conn, cIns.insertId, 'customer')).accessToken;
      vendorToken = (await issueSessionToken(conn, vUserIns.insertId, 'vendor')).accessToken;
    });

    // 1. Dashboards match real DB
    const dashRes = await api(baseUrl, '/admin/dashboard', { token: superToken });
    assert.equal(dashRes.status, 200);
    const dbCustomers = await queryOne(
      `SELECT COUNT(DISTINCT u.id) AS cnt FROM users u
       JOIN user_roles ur ON u.id = ur.user_id JOIN roles r ON ur.role_id = r.id AND r.code = 'customer'`
    );
    assert.equal(dashRes.json.data.customers, Number(dbCustomers.cnt));
    assert.ok(dashRes.json.data.revenue.platform_fees_collected >= 5000);
    assert.ok(dashRes.json.data.revenue.gst_collected >= 76271.19);
    assert.ok(dashRes.json.data.pending_queues !== undefined);

    const custDash = await api(baseUrl, '/customer/dashboard-summary', { token: custToken });
    assert.equal(custDash.status, 200);
    assert.equal(custDash.json.data.projects.completed, 1);
    assert.equal(custDash.json.data.savings.completedCapacityKw, 10);
    assert.ok(custDash.json.data.savings.savedThisYear > 0);

    const vendDash = await api(baseUrl, '/vendor/dashboard-summary', { token: vendorToken });
    assert.equal(vendDash.status, 200);
    assert.equal(vendDash.json.data.completedProjects, 1);
    assert.equal(vendDash.json.data.winRatePct, 100);

    // 2. Permissions: Marketplace Admin -> 403 on finance reports & ads; Finance Admin -> 200 on finance reports
    for (const finPath of ['/reports/payments', '/reports/settlements', '/reports/gst']) {
      const mktRes = await api(baseUrl, finPath, { token: mktToken });
      assert.equal(mktRes.status, 403, `marketplace_admin must get 403 on ${finPath}`);

      const finRes = await api(baseUrl, finPath, { token: finToken });
      assert.equal(finRes.status, 200, `finance_admin must get 200 on ${finPath}`);
    }

    const adsBlocked = await api(baseUrl, '/ads/admin/slots', { token: mktToken });
    assert.equal(adsBlocked.status, 403);

    // 3. All 9 reports return 200 + summary + items + fast (<2s)
    const today = new Date().toISOString().slice(0, 10);
    const allReports = [
      'customers',
      'vendors',
      'requirements',
      'projects',
      'payments',
      'settlements',
      'gst',
      'dlp-amc',
      'platform-usage',
    ];
    for (const rName of allReports) {
      const t0 = Date.now();
      const rep = await api(baseUrl, `/reports/${rName}?from=2020-01-01&to=${today}`, { token: superToken });
      const elapsed = Date.now() - t0;
      assert.equal(rep.status, 200, `Report ${rName} failed: ${JSON.stringify(rep.json)}`);
      assert.ok(rep.json.data.summary, `Report ${rName} must include summary`);
      assert.ok(Array.isArray(rep.json.data.items), `Report ${rName} must include items array`);
      assert.ok(elapsed < 2000, `Report ${rName} took ${elapsed}ms (>= 2000ms)`);
    }

    // Verify platform fee & GST visible in payments + gst reports
    const payRep = await api(baseUrl, `/reports/payments?from=${today}&to=${today}`, { token: finToken });
    assert.ok(payRep.json.data.summary.platformFeesCollected >= 5000);
    assert.ok(payRep.json.data.summary.totalGstAmount >= 76271.19);

    const gstRep = await api(baseUrl, `/reports/gst?from=${today}&to=${today}`, { token: finToken });
    assert.equal(gstRep.json.data.summary.configuredGstPercent, 18);
    assert.ok(gstRep.json.data.summary.totalGstAmount >= 762.71);

    // 4. CSV Export (UTF-8 BOM + headers + content-disposition)
    const csvRes = await api(baseUrl, `/reports/payments?format=csv&from=${today}&to=${today}`, { token: finToken });
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers.get('content-disposition') || '', /attachment; filename=.*\.csv/);
    assert.ok(
      csvRes.csvBuf[0] === 0xef && csvRes.csvBuf[1] === 0xbb && csvRes.csvBuf[2] === 0xbf,
      'CSV must start with UTF-8 BOM bytes (EF BB BF) for Excel'
    );
    assert.match(csvRes.csv, /Payment ID,Project Code,Fee Type,Amount \(INR\)/);
    assert.ok(csvRes.csv.includes(ids.projCode), 'CSV export must include settled project code');

    // 5. Ads Admin CRUD
    const slotRes = await api(baseUrl, '/ads/admin/slots', {
      method: 'POST',
      token: superToken,
      body: {
        code: `slot_${tag}`,
        name: 'Test Promo Slot',
        placement: 'customer_dashboard',
        pricePerDay: 500,
      },
    });
    assert.equal(slotRes.status, 201);
    ids.slotId = slotRes.json.data.id;

    const campRes = await api(baseUrl, '/ads/admin/campaigns', {
      method: 'POST',
      token: superToken,
      body: {
        slotId: ids.slotId,
        buyerUserId: ids.userIds[3],
        title: 'Monsoon Solar Offer',
        startsOn: today,
        endsOn: today,
        status: 'active',
      },
    });
    assert.equal(campRes.status, 201);
    ids.campaignId = campRes.json.data.id;

    const activeAds = await api(baseUrl, '/ads/active?placement=customer_dashboard');
    assert.equal(activeAds.status, 200);
    assert.ok(activeAds.json.data.some((c) => c.id === ids.campaignId));
  } finally {
    await withTransaction(async (conn) => {
      if (ids.campaignId) await conn.query('DELETE FROM ad_campaigns WHERE id = ?', [ids.campaignId]);
      if (ids.slotId) await conn.query('DELETE FROM ad_slots WHERE id = ?', [ids.slotId]);
      if (ids.projId) {
        await conn.query('DELETE FROM invoices WHERE project_code = ?', [ids.projCode]);
        await conn.query('DELETE FROM settlements WHERE project_id = ?', [ids.projId]);
        await conn.query('DELETE FROM platform_fee_ledger WHERE project_id = ?', [ids.projId]);
        await conn.query('DELETE FROM payments WHERE project_id = ?', [ids.projId]);
        await conn.query('DELETE FROM projects WHERE id = ?', [ids.projId]);
      }
      if (ids.bidId) await conn.query('DELETE FROM bids WHERE id = ?', [ids.bidId]);
      if (ids.reqId) await conn.query('DELETE FROM requirements WHERE id = ?', [ids.reqId]);
      if (ids.vendorId) {
        await conn.query('DELETE FROM vendor_wallets WHERE vendor_id = ?', [ids.vendorId]);
        await conn.query('DELETE FROM vendors WHERE id = ?', [ids.vendorId]);
      }
      if (ids.userIds.length > 0) {
        const ph = ids.userIds.map(() => '?').join(',');
        await conn.query(`DELETE FROM notifications WHERE user_id IN (${ph})`, ids.userIds);
        await conn.query(`DELETE FROM sessions WHERE user_id IN (${ph})`, ids.userIds);
        await conn.query(`DELETE FROM customer_profiles WHERE user_id IN (${ph})`, ids.userIds);
        await conn.query(`DELETE FROM user_roles WHERE user_id IN (${ph})`, ids.userIds);
        await conn.query(`DELETE FROM users WHERE id IN (${ph})`, ids.userIds);
      }
    });
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Phase 15B: Scheduled Jobs Runner (close_bidding, zero-bid max 2, no double run, failure & retry, cleanups)', async () => {
  const tag = `p15b-${crypto.randomBytes(3).toString('hex')}`;
  const { server, baseUrl } = await createTestServer();

  const superAdmin = await queryOne(
    `SELECT u.id FROM users u
     JOIN user_roles ur ON u.id = ur.user_id
     JOIN roles r ON ur.role_id = r.id
     WHERE r.code = 'super_admin' AND u.status = 'active' LIMIT 1`
  );
  assert.ok(superAdmin);

  const ids = {
    userIds: [],
    vendorId: null,
    reqWithBidId: null,
    reqZeroBidId: null,
    bidId: null,
    projId: null,
    schedJobIds: [],
  };

  try {
    let superToken, custToken;
    const phoneSuffix = String(Math.floor(10000000 + Math.random() * 89999999));

    await withTransaction(async (conn) => {
      const [cIns] = await conn.query(
        `INSERT INTO users (phone, full_name, account_type, status, phone_verified_at, profile_completed)
         VALUES (?, 'P15B Customer', 'individual', 'active', NOW(), 1)`,
        [`93${phoneSuffix}`]
      );
      ids.userIds.push(cIns.insertId);
      await conn.query('INSERT INTO user_roles (user_id, role_id) VALUES (?, 1)', [cIns.insertId]);

      const [vUserIns] = await conn.query(
        `INSERT INTO users (phone, full_name, account_type, status, phone_verified_at, profile_completed)
         VALUES (?, 'P15B Vendor', 'company', 'active', NOW(), 1)`,
        [`94${phoneSuffix}`]
      );
      ids.userIds.push(vUserIns.insertId);
      await conn.query('INSERT INTO user_roles (user_id, role_id) VALUES (?, 2)', [vUserIns.insertId]);

      const [vIns] = await conn.query(
        `INSERT INTO vendors (user_id, vendor_type, company_name, city, state, kyc_status, kyc_submitted_at)
         VALUES (?, 'epc', 'P15B Stale Vendor', 'Chandigarh', 'Chandigarh', 'submitted', DATE_SUB(NOW(), INTERVAL 72 HOUR))`,
        [vUserIns.insertId]
      );
      ids.vendorId = vIns.insertId;

      // Requirement 1: past deadline WITH 1 live bid -> should close to bidding_closed and still allow finalize
      const [r1] = await conn.query(
        `INSERT INTO requirements (requirement_code, type, customer_id, title, property_type, solution_types, capacity_path, capacity_kw, location_text, city, state, status, bidding_deadline)
         VALUES (?, 'new', ?, 'P15B Close With Bid', 'residential', JSON_ARRAY('rooftop-solar'), 'A', 5, 'Chandigarh', 'Chandigarh', 'Chandigarh', 'open_for_bidding', DATE_SUB(NOW(), INTERVAL 1 MINUTE))`,
        [`REQ-1-${tag}`, cIns.insertId]
      );
      ids.reqWithBidId = r1.insertId;

      const [b1] = await conn.query(
        `INSERT INTO bids (requirement_id, vendor_id, panel_brand, inverter_brand, cable_brand, total_price, warranty_years, install_weeks, status)
         VALUES (?, ?, 'Adani', 'Growatt', 'Polycab', 250000, 25, 3, 'verified')`,
        [ids.reqWithBidId, ids.vendorId]
      );
      ids.bidId = b1.insertId;

      // Requirement 2: past deadline with ZERO live bids -> extends max 2 times then stops
      const [r2] = await conn.query(
        `INSERT INTO requirements (requirement_code, type, customer_id, title, property_type, solution_types, capacity_path, capacity_kw, location_text, city, state, status, bidding_deadline)
         VALUES (?, 'new', ?, 'P15B Zero Bids', 'residential', JSON_ARRAY('rooftop-solar'), 'A', 5, 'Chandigarh', 'Chandigarh', 'Chandigarh', 'open_for_bidding', DATE_SUB(NOW(), INTERVAL 1 MINUTE))`,
        [`REQ-2-${tag}`, cIns.insertId]
      );
      ids.reqZeroBidId = r2.insertId;

      // Stale OTP + stale session
      await conn.query(
        `INSERT INTO otp_codes (phone, purpose, code_hash, expires_at)
         VALUES (?, 'login', 'hash', DATE_SUB(NOW(), INTERVAL 2 DAY))`,
        [`93${phoneSuffix}`]
      );
      const oldHash = crypto.createHash('sha256').update(`old-${tag}`).digest('hex');
      await conn.query(
        `INSERT INTO sessions (user_id, active_role, refresh_token_hash, expires_at, revoked_at)
         VALUES (?, 'customer', ?, DATE_SUB(NOW(), INTERVAL 40 DAY), DATE_SUB(NOW(), INTERVAL 40 DAY))`,
        [cIns.insertId, oldHash]
      );

      superToken = (await issueSessionToken(conn, superAdmin.id, 'super_admin')).accessToken;
      custToken = (await issueSessionToken(conn, cIns.insertId, 'customer')).accessToken;
    });

    // 1. Test close_bidding + zero-bid extension 1/2
    const job1 = await enqueueJob('close_bidding');
    ids.schedJobIds.push(job1.id);
    await runDueJobs({ limit: 5 });

    const req1After = await queryOne('SELECT status, bidding_closed_at FROM requirements WHERE id = ?', [ids.reqWithBidId]);
    assert.equal(req1After.status, 'bidding_closed');
    assert.ok(req1After.bidding_closed_at);

    // Customer notification "compare bids"
    const custNotif = await queryOne(
      `SELECT template_key, body FROM notifications WHERE user_id = ? AND template_key = 'bidding.closed' ORDER BY id DESC LIMIT 1`,
      [ids.userIds[0]]
    );
    assert.ok(custNotif, 'Customer must be notified to compare bids when bidding closes');

    // Customer can still finalize a bid when status is 'bidding_closed'
    const finRes = await api(baseUrl, `/bids/${ids.bidId}/finalize`, {
      method: 'POST',
      token: custToken,
      body: { acceptTerms: true },
    });
    assert.equal(finRes.status, 201, `Customer must be able to finalize after bidding_closed: ${JSON.stringify(finRes.json)}`);
    ids.projId = finRes.json.data.projectId;

    // Zero-bid req extended (extension 1/2)
    const req2Ext1 = await queryOne('SELECT status, bidding_extensions_count, bidding_deadline FROM requirements WHERE id = ?', [
      ids.reqZeroBidId,
    ]);
    assert.equal(req2Ext1.status, 'open_for_bidding');
    assert.equal(Number(req2Ext1.bidding_extensions_count), 1);
    assert.ok(new Date(req2Ext1.bidding_deadline).getTime() > Date.now());

    // Force deadline past again -> extension 2/2
    await query('UPDATE requirements SET bidding_deadline = DATE_SUB(NOW(), INTERVAL 1 MINUTE) WHERE id = ?', [
      ids.reqZeroBidId,
    ]);
    await runCloseBiddingJob();
    const req2Ext2 = await queryOne('SELECT status, bidding_extensions_count FROM requirements WHERE id = ?', [
      ids.reqZeroBidId,
    ]);
    assert.equal(req2Ext2.status, 'open_for_bidding');
    assert.equal(Number(req2Ext2.bidding_extensions_count), 2);

    // Force deadline past a 3rd time -> stops extending, closes bidding, notifies admin
    await query('UPDATE requirements SET bidding_deadline = DATE_SUB(NOW(), INTERVAL 1 MINUTE) WHERE id = ?', [
      ids.reqZeroBidId,
    ]);
    await runCloseBiddingJob();
    const req2Ext3 = await queryOne('SELECT status, bidding_extensions_count FROM requirements WHERE id = ?', [
      ids.reqZeroBidId,
    ]);
    assert.equal(req2Ext3.status, 'bidding_closed');
    assert.equal(Number(req2Ext3.bidding_extensions_count), 2);
    const adminMaxNotif = await queryOne(
      `SELECT id FROM notifications WHERE user_id = ? AND template_key = 'bidding.max_extensions' ORDER BY id DESC LIMIT 1`,
      [superAdmin.id]
    );
    assert.ok(adminMaxNotif, 'Admin must be notified after max zero-bid extensions');

    // 2. Test no double execution across concurrent runDueJobs()
    let execCount = 0;
    const customKey = `test_once_${tag}`;
    const testRegistry = {
      ...JOB_HANDLERS,
      [customKey]: async () => {
        execCount++;
        await new Promise((r) => setTimeout(r, 40));
        return { processedCount: 1 };
      },
    };
    const onceJob = await enqueueJob(customKey, { maxAttempts: 2 });
    ids.schedJobIds.push(onceJob.id);

    await Promise.all([
      runDueJobs({ limit: 5, workerId: 'inst-1', registry: testRegistry }),
      runDueJobs({ limit: 5, workerId: 'inst-2', registry: testRegistry }),
    ]);
    assert.equal(execCount, 1, 'Job must execute exactly once across concurrent workers');

    // 3. Test failure, attempts increment, failed list endpoint, and retry endpoint
    const failKey = `test_fail_${tag}`;
    const failRegistry = {
      ...JOB_HANDLERS,
      [failKey]: async () => {
        throw new Error('Simulated failure for Phase 15B');
      },
    };
    const failJob = await enqueueJob(failKey, { maxAttempts: 2 });
    ids.schedJobIds.push(failJob.id);

    // Attempt 1 -> pending_retry (attempts = 1)
    await runDueJobs({ limit: 5, registry: failRegistry });
    const afterTry1 = await queryOne('SELECT status, attempts, last_error FROM scheduled_jobs WHERE id = ?', [failJob.id]);
    assert.equal(afterTry1.status, 'pending');
    assert.equal(Number(afterTry1.attempts), 1);
    assert.match(afterTry1.last_error, /Simulated failure/);

    // Force run_at to NOW() for attempt 2 -> status = 'failed'
    await query('UPDATE scheduled_jobs SET run_at = NOW() WHERE id = ?', [failJob.id]);
    await runDueJobs({ limit: 5, registry: failRegistry });
    const afterTry2 = await queryOne('SELECT status, attempts FROM scheduled_jobs WHERE id = ?', [failJob.id]);
    assert.equal(afterTry2.status, 'failed');
    assert.equal(Number(afterTry2.attempts), 2);

    // Check GET /admin/jobs?view=scheduled&status=failed
    const failedListRes = await api(baseUrl, '/admin/jobs?view=scheduled&status=failed&limit=50', { token: superToken });
    assert.equal(failedListRes.status, 200);
    assert.ok(failedListRes.json.data.items.some((j) => j.id === failJob.id && j.status === 'failed'));

    // Check POST /admin/jobs/:id/retry
    const retryRes = await api(baseUrl, `/admin/jobs/${failJob.id}/retry`, {
      method: 'POST',
      token: superToken,
    });
    assert.equal(retryRes.status, 200);
    assert.equal(retryRes.json.data.status, 'pending');
    assert.equal(Number(retryRes.json.data.attempts), 0);

    // 4. Test cleanup & stale KYC & reminder jobs
    const otpRes = await runOtpCleanupJob();
    assert.ok(otpRes.processedCount >= 1);

    const sessRes = await runSessionCleanupJob();
    assert.ok(sessRes.processedCount >= 1);

    const kycStaleRes = await runVendorKycStaleJob();
    assert.ok(kycStaleRes.vendorIds.includes(ids.vendorId));

    // Also run reminder jobs to ensure clean execution
    await runDlpExpiryReminderJob();
    await runAmcRenewalReminderJob();
    await runMilestonePaymentReminderJob();
  } finally {
    await withTransaction(async (conn) => {
      if (ids.schedJobIds.length > 0) {
        const ph = ids.schedJobIds.map(() => '?').join(',');
        await conn.query(`DELETE FROM job_runs WHERE scheduled_job_id IN (${ph})`, ids.schedJobIds);
        await conn.query(`DELETE FROM scheduled_jobs WHERE id IN (${ph})`, ids.schedJobIds);
      }
      if (ids.projId) {
        await conn.query('DELETE FROM project_agreements WHERE project_id = ?', [ids.projId]);
        await conn.query('DELETE FROM project_milestones WHERE project_id = ?', [ids.projId]);
        await conn.query('DELETE FROM payment_schedules WHERE project_id = ?', [ids.projId]);
        await conn.query('DELETE FROM platform_fee_ledger WHERE project_id = ?', [ids.projId]);
        await conn.query('DELETE FROM project_status_history WHERE project_id = ?', [ids.projId]);
        await conn.query('DELETE FROM projects WHERE id = ?', [ids.projId]);
      }
      if (ids.bidId) {
        await conn.query('DELETE FROM bid_status_history WHERE bid_id = ?', [ids.bidId]);
        await conn.query('DELETE FROM bids WHERE id = ?', [ids.bidId]);
      }
      const reqIds = [ids.reqWithBidId, ids.reqZeroBidId].filter(Boolean);
      if (reqIds.length > 0) {
        const ph = reqIds.map(() => '?').join(',');
        await conn.query(`DELETE FROM requirement_status_history WHERE requirement_id IN (${ph})`, reqIds);
        await conn.query(`DELETE FROM requirements WHERE id IN (${ph})`, reqIds);
      }
      if (ids.vendorId) {
        await conn.query('DELETE FROM vendor_wallets WHERE vendor_id = ?', [ids.vendorId]);
        await conn.query('DELETE FROM vendors WHERE id = ?', [ids.vendorId]);
      }
      if (ids.userIds.length > 0) {
        const ph = ids.userIds.map(() => '?').join(',');
        await conn.query(`DELETE FROM chat_threads WHERE customer_id IN (${ph})`, ids.userIds);
        await conn.query(`DELETE FROM notifications WHERE user_id IN (${ph})`, ids.userIds);
        await conn.query(`DELETE FROM sessions WHERE user_id IN (${ph})`, ids.userIds);
        await conn.query(`DELETE FROM user_roles WHERE user_id IN (${ph})`, ids.userIds);
        await conn.query(`DELETE FROM users WHERE id IN (${ph})`, ids.userIds);
      }
    });
    await new Promise((resolve) => server.close(resolve));
  }
});

after(async () => {
  clearCache();
  await pool.end();
});
