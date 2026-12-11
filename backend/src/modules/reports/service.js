import { query, queryOne } from '../../config/db.js';
import { getNumber } from '../../services/settings.js';

function buildDateFilter(column, { from, to }, params) {
  let clause = '';
  if (from) {
    clause += ` AND ${column} >= ?`;
    params.push(`${from} 00:00:00`);
  }
  if (to) {
    clause += ` AND ${column} <= ?`;
    params.push(`${to} 23:59:59`);
  }
  return clause;
}

function fmtDate(val) {
  if (!val) return '';
  return new Date(val).toISOString().slice(0, 19).replace('T', ' ');
}

/**
 * 1. Customers report (SQL aggregates + paged rows)
 */
export async function getCustomersReport({ from, to, status, page = 1, limit = 20, exportAll = false } = {}) {
  const params = [];
  let where = "r.code = 'customer'";
  where += buildDateFilter('u.created_at', { from, to }, params);
  if (status) {
    where += ' AND u.status = ?';
    params.push(status);
  }

  const summarySql = `
    SELECT
      COUNT(DISTINCT u.id) AS total_customers,
      COUNT(DISTINCT CASE WHEN u.status = 'active' THEN u.id END) AS active_customers,
      COUNT(DISTINCT CASE WHEN u.status = 'suspended' THEN u.id END) AS suspended_customers,
      COUNT(DISTINCT CASE WHEN u.account_type = 'company' THEN u.id END) AS company_customers,
      COUNT(DISTINCT CASE WHEN u.account_type = 'individual' THEN u.id END) AS individual_customers,
      COALESCE(SUM(req_agg.req_count), 0) AS total_requirements,
      COALESCE(SUM(proj_agg.proj_count), 0) AS total_projects,
      COALESCE(SUM(pay_agg.paid_sum), 0) AS total_spend
    FROM users u
    JOIN user_roles ur ON u.id = ur.user_id
    JOIN roles r ON ur.role_id = r.id
    LEFT JOIN (
      SELECT customer_id, COUNT(*) AS req_count FROM requirements WHERE deleted_at IS NULL GROUP BY customer_id
    ) req_agg ON req_agg.customer_id = u.id
    LEFT JOIN (
      SELECT customer_id, COUNT(*) AS proj_count FROM projects GROUP BY customer_id
    ) proj_agg ON proj_agg.customer_id = u.id
    LEFT JOIN (
      SELECT payer_id, SUM(amount) AS paid_sum FROM payments WHERE status = 'verified' GROUP BY payer_id
    ) pay_agg ON pay_agg.payer_id = u.id
    WHERE ${where}`;

  const rowsSql = `
    SELECT
      u.id,
      COALESCE(u.full_name, cp.company_name, CONCAT('Customer #', u.id)) AS full_name,
      u.phone,
      u.email,
      COALESCE(u.account_type, cp.profile_type, 'individual') AS account_type,
      u.status,
      COALESCE(cp.city, '') AS city,
      COALESCE(cp.state, '') AS state,
      COALESCE(req_agg.req_count, 0) AS requirements_count,
      COALESCE(proj_agg.proj_count, 0) AS projects_count,
      COALESCE(pay_agg.paid_sum, 0) AS total_paid,
      u.created_at
    FROM users u
    JOIN user_roles ur ON u.id = ur.user_id
    JOIN roles r ON ur.role_id = r.id
    LEFT JOIN customer_profiles cp ON cp.user_id = u.id
    LEFT JOIN (
      SELECT customer_id, COUNT(*) AS req_count FROM requirements WHERE deleted_at IS NULL GROUP BY customer_id
    ) req_agg ON req_agg.customer_id = u.id
    LEFT JOIN (
      SELECT customer_id, COUNT(*) AS proj_count FROM projects GROUP BY customer_id
    ) proj_agg ON proj_agg.customer_id = u.id
    LEFT JOIN (
      SELECT payer_id, SUM(amount) AS paid_sum FROM payments WHERE status = 'verified' GROUP BY payer_id
    ) pay_agg ON pay_agg.payer_id = u.id
    WHERE ${where}
    ORDER BY u.created_at DESC, u.id DESC`;

  const columns = [
    { key: 'id', label: 'Customer ID' },
    { key: 'full_name', label: 'Name' },
    { key: 'phone', label: 'Phone' },
    { key: 'email', label: 'Email' },
    { key: 'account_type', label: 'Account Type' },
    { key: 'status', label: 'Status' },
    { key: 'city', label: 'City' },
    { key: 'state', label: 'State' },
    { key: 'requirements_count', label: 'Requirements' },
    { key: 'projects_count', label: 'Projects' },
    { key: 'total_paid', label: 'Total Paid (INR)' },
    { key: 'created_at', label: 'Joined At', format: fmtDate },
  ];

  if (exportAll) {
    return {
      columns,
      fetchBatch: (offset, batchSize) => query(`${rowsSql} LIMIT ? OFFSET ?`, [...params, batchSize, offset]),
    };
  }

  const offset = (page - 1) * limit;
  const [summaryRow, items] = await Promise.all([
    queryOne(summarySql, params),
    query(`${rowsSql} LIMIT ? OFFSET ?`, [...params, limit, offset]),
  ]);

  const total = Number(summaryRow?.total_customers || 0);
  return {
    columns,
    summary: {
      totalCustomers: total,
      activeCustomers: Number(summaryRow?.active_customers || 0),
      suspendedCustomers: Number(summaryRow?.suspended_customers || 0),
      companyCustomers: Number(summaryRow?.company_customers || 0),
      individualCustomers: Number(summaryRow?.individual_customers || 0),
      totalRequirements: Number(summaryRow?.total_requirements || 0),
      totalProjects: Number(summaryRow?.total_projects || 0),
      totalSpend: Number(summaryRow?.total_spend || 0),
    },
    items: items.map((row) => ({
      ...row,
      requirements_count: Number(row.requirements_count || 0),
      projects_count: Number(row.projects_count || 0),
      total_paid: Number(row.total_paid || 0),
    })),
    total,
  };
}

/**
 * 2. Vendors report
 */
export async function getVendorsReport({ from, to, status, page = 1, limit = 20, exportAll = false } = {}) {
  const params = [];
  let where = '1=1';
  where += buildDateFilter('v.created_at', { from, to }, params);
  if (status) {
    where += ' AND v.kyc_status = ?';
    params.push(status);
  }

  const summarySql = `
    SELECT
      COUNT(*) AS total_vendors,
      SUM(CASE WHEN v.kyc_status = 'approved' THEN 1 ELSE 0 END) AS approved_vendors,
      SUM(CASE WHEN v.kyc_status IN ('submitted', 'under_review') THEN 1 ELSE 0 END) AS pending_kyc_vendors,
      SUM(CASE WHEN v.kyc_status = 'suspended' THEN 1 ELSE 0 END) AS suspended_vendors,
      COALESCE(SUM(bid_agg.bids_count), 0) AS total_bids,
      COALESCE(SUM(proj_agg.proj_count), 0) AS total_projects,
      COALESCE(SUM(vw.balance), 0) AS total_wallet_balance,
      COALESCE(SUM(vw.pending_balance), 0) AS total_pending_balance
    FROM vendors v
    LEFT JOIN vendor_wallets vw ON vw.vendor_id = v.id
    LEFT JOIN (SELECT vendor_id, COUNT(*) AS bids_count FROM bids GROUP BY vendor_id) bid_agg ON bid_agg.vendor_id = v.id
    LEFT JOIN (SELECT vendor_id, COUNT(*) AS proj_count FROM projects GROUP BY vendor_id) proj_agg ON proj_agg.vendor_id = v.id
    WHERE ${where}`;

  const rowsSql = `
    SELECT
      v.id,
      COALESCE(v.company_name, CONCAT('Vendor #', v.id)) AS company_name,
      COALESCE(v.vendor_type, '') AS vendor_type,
      v.kyc_status,
      COALESCE(v.city, '') AS city,
      COALESCE(v.state, '') AS state,
      u.phone,
      COALESCE(v.rating_avg, 0) AS rating_avg,
      COALESCE(v.rating_count, 0) AS rating_count,
      COALESCE(bid_agg.bids_count, 0) AS bids_count,
      COALESCE(bid_agg.won_count, 0) AS won_bids_count,
      COALESCE(proj_agg.proj_count, 0) AS projects_count,
      COALESCE(vw.balance, 0) AS wallet_balance,
      COALESCE(vw.pending_balance, 0) AS pending_balance,
      v.created_at
    FROM vendors v
    JOIN users u ON v.user_id = u.id
    LEFT JOIN vendor_wallets vw ON vw.vendor_id = v.id
    LEFT JOIN (
      SELECT vendor_id, COUNT(*) AS bids_count, SUM(CASE WHEN status = 'won' THEN 1 ELSE 0 END) AS won_count
      FROM bids GROUP BY vendor_id
    ) bid_agg ON bid_agg.vendor_id = v.id
    LEFT JOIN (
      SELECT vendor_id, COUNT(*) AS proj_count FROM projects GROUP BY vendor_id
    ) proj_agg ON proj_agg.vendor_id = v.id
    WHERE ${where}
    ORDER BY v.created_at DESC, v.id DESC`;

  const columns = [
    { key: 'id', label: 'Vendor ID' },
    { key: 'company_name', label: 'Company' },
    { key: 'vendor_type', label: 'Type' },
    { key: 'kyc_status', label: 'KYC Status' },
    { key: 'phone', label: 'Phone' },
    { key: 'city', label: 'City' },
    { key: 'state', label: 'State' },
    { key: 'rating_avg', label: 'Rating' },
    { key: 'bids_count', label: 'Bids' },
    { key: 'won_bids_count', label: 'Won Bids' },
    { key: 'projects_count', label: 'Projects' },
    { key: 'wallet_balance', label: 'Wallet Balance (INR)' },
    { key: 'pending_balance', label: 'Pending Settlement (INR)' },
    { key: 'created_at', label: 'Created At', format: fmtDate },
  ];

  if (exportAll) {
    return {
      columns,
      fetchBatch: (offset, batchSize) => query(`${rowsSql} LIMIT ? OFFSET ?`, [...params, batchSize, offset]),
    };
  }

  const offset = (page - 1) * limit;
  const [summaryRow, items] = await Promise.all([
    queryOne(summarySql, params),
    query(`${rowsSql} LIMIT ? OFFSET ?`, [...params, limit, offset]),
  ]);

  const total = Number(summaryRow?.total_vendors || 0);
  return {
    columns,
    summary: {
      totalVendors: total,
      approvedVendors: Number(summaryRow?.approved_vendors || 0),
      pendingKycVendors: Number(summaryRow?.pending_kyc_vendors || 0),
      suspendedVendors: Number(summaryRow?.suspended_vendors || 0),
      totalBids: Number(summaryRow?.total_bids || 0),
      totalProjects: Number(summaryRow?.total_projects || 0),
      totalWalletBalance: Number(summaryRow?.total_wallet_balance || 0),
      totalPendingBalance: Number(summaryRow?.total_pending_balance || 0),
    },
    items: items.map((row) => ({
      ...row,
      rating_avg: Number(row.rating_avg || 0),
      rating_count: Number(row.rating_count || 0),
      bids_count: Number(row.bids_count || 0),
      won_bids_count: Number(row.won_bids_count || 0),
      projects_count: Number(row.projects_count || 0),
      wallet_balance: Number(row.wallet_balance || 0),
      pending_balance: Number(row.pending_balance || 0),
    })),
    total,
  };
}

/**
 * 3. Requirements & Bidding report (conversion rate, avg bids per requirement)
 */
export async function getRequirementsReport({ from, to, status, page = 1, limit = 20, exportAll = false } = {}) {
  const params = [];
  let where = 'r.deleted_at IS NULL';
  where += buildDateFilter('r.created_at', { from, to }, params);
  if (status) {
    where += ' AND r.status = ?';
    params.push(status);
  }

  const summarySql = `
    SELECT
      COUNT(*) AS total_requirements,
      SUM(CASE WHEN r.status IN ('approved', 'open_for_bidding', 'bidding') THEN 1 ELSE 0 END) AS open_count,
      SUM(CASE WHEN r.status = 'bidding_closed' THEN 1 ELSE 0 END) AS bidding_closed_count,
      SUM(CASE WHEN r.status = 'finalized' THEN 1 ELSE 0 END) AS finalized_count,
      SUM(CASE WHEN r.status IN ('cancelled', 'rejected') THEN 1 ELSE 0 END) AS cancelled_count,
      COALESCE(SUM(bid_agg.total_bids), 0) AS total_bids,
      COALESCE(SUM(bid_agg.verified_bids), 0) AS verified_bids
    FROM requirements r
    LEFT JOIN (
      SELECT requirement_id,
             COUNT(*) AS total_bids,
             SUM(CASE WHEN status IN ('verified', 'shortlisted', 'won', 'lost') THEN 1 ELSE 0 END) AS verified_bids
      FROM bids GROUP BY requirement_id
    ) bid_agg ON bid_agg.requirement_id = r.id
    WHERE ${where}`;

  const rowsSql = `
    SELECT
      r.id,
      COALESCE(r.requirement_code, CONCAT('REQ-', r.id)) AS requirement_code,
      r.type,
      r.title,
      r.property_type,
      COALESCE(r.capacity_kw, 0) AS capacity_kw,
      COALESCE(r.city, '') AS city,
      COALESCE(r.state, '') AS state,
      r.status,
      COALESCE(bid_agg.total_bids, 0) AS bids_count,
      COALESCE(bid_agg.verified_bids, 0) AS verified_bids_count,
      COALESCE(r.bidding_extensions_count, 0) AS bidding_extensions_count,
      r.bidding_deadline,
      r.created_at
    FROM requirements r
    LEFT JOIN (
      SELECT requirement_id,
             COUNT(*) AS total_bids,
             SUM(CASE WHEN status IN ('verified', 'shortlisted', 'won', 'lost') THEN 1 ELSE 0 END) AS verified_bids
      FROM bids GROUP BY requirement_id
    ) bid_agg ON bid_agg.requirement_id = r.id
    WHERE ${where}
    ORDER BY r.created_at DESC, r.id DESC`;

  const columns = [
    { key: 'requirement_code', label: 'Code' },
    { key: 'type', label: 'Type' },
    { key: 'title', label: 'Title' },
    { key: 'property_type', label: 'Property' },
    { key: 'capacity_kw', label: 'Capacity (kW)' },
    { key: 'city', label: 'City' },
    { key: 'state', label: 'State' },
    { key: 'status', label: 'Status' },
    { key: 'bids_count', label: 'Total Bids' },
    { key: 'verified_bids_count', label: 'Verified Bids' },
    { key: 'bidding_extensions_count', label: 'Extensions' },
    { key: 'bidding_deadline', label: 'Bidding Deadline', format: fmtDate },
    { key: 'created_at', label: 'Created At', format: fmtDate },
  ];

  if (exportAll) {
    return {
      columns,
      fetchBatch: (offset, batchSize) => query(`${rowsSql} LIMIT ? OFFSET ?`, [...params, batchSize, offset]),
    };
  }

  const offset = (page - 1) * limit;
  const [summaryRow, items] = await Promise.all([
    queryOne(summarySql, params),
    query(`${rowsSql} LIMIT ? OFFSET ?`, [...params, limit, offset]),
  ]);

  const total = Number(summaryRow?.total_requirements || 0);
  const finalized = Number(summaryRow?.finalized_count || 0);
  const totalBids = Number(summaryRow?.total_bids || 0);

  return {
    columns,
    summary: {
      totalRequirements: total,
      openCount: Number(summaryRow?.open_count || 0),
      biddingClosedCount: Number(summaryRow?.bidding_closed_count || 0),
      finalizedCount: finalized,
      cancelledCount: Number(summaryRow?.cancelled_count || 0),
      conversionRatePct: total > 0 ? Number(((finalized / total) * 100).toFixed(2)) : 0,
      totalBids,
      verifiedBids: Number(summaryRow?.verified_bids || 0),
      avgBidsPerRequirement: total > 0 ? Number((totalBids / total).toFixed(2)) : 0,
    },
    items: items.map((row) => ({
      ...row,
      capacity_kw: Number(row.capacity_kw || 0),
      bids_count: Number(row.bids_count || 0),
      verified_bids_count: Number(row.verified_bids_count || 0),
      bidding_extensions_count: Number(row.bidding_extensions_count || 0),
    })),
    total,
  };
}

/**
 * 4. Project performance report (delays, completion duration)
 */
export async function getProjectsReport({ from, to, status, page = 1, limit = 20, exportAll = false } = {}) {
  const params = [];
  let where = '1=1';
  where += buildDateFilter('p.created_at', { from, to }, params);
  if (status) {
    where += ' AND p.status = ?';
    params.push(status);
  }

  const summarySql = `
    SELECT
      COUNT(*) AS total_projects,
      SUM(CASE WHEN p.status IN ('awaiting_start', 'in_progress', 'completion_requested', 'disputed') THEN 1 ELSE 0 END) AS active_projects,
      SUM(CASE WHEN p.status = 'completed' THEN 1 ELSE 0 END) AS completed_projects,
      SUM(CASE WHEN p.status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_projects,
      SUM(CASE
        WHEN p.expected_completion_at IS NOT NULL
         AND ((p.status IN ('awaiting_start', 'in_progress', 'completion_requested') AND p.expected_completion_at < NOW())
              OR (p.status = 'completed' AND p.completed_at > p.expected_completion_at))
        THEN 1 ELSE 0 END) AS delayed_projects,
      COALESCE(SUM(p.total_amount), 0) AS total_contract_value,
      COALESCE(SUM(p.platform_fee), 0) AS total_platform_fee,
      AVG(CASE WHEN p.status = 'completed' AND p.completed_at IS NOT NULL THEN DATEDIFF(p.completed_at, p.created_at) ELSE NULL END) AS avg_completion_days
    FROM projects p
    WHERE ${where}`;

  const rowsSql = `
    SELECT
      p.id,
      p.project_code,
      p.title,
      p.property_type,
      COALESCE(p.capacity_kw, 0) AS capacity_kw,
      p.total_amount,
      COALESCE(p.platform_fee, 0) AS platform_fee,
      p.status,
      p.progress_pct,
      COALESCE(cu.full_name, 'Customer') AS customer_name,
      COALESCE(v.company_name, 'Vendor') AS vendor_name,
      p.expected_completion_at,
      p.completed_at,
      CASE
        WHEN p.expected_completion_at IS NOT NULL
          THEN GREATEST(0, DATEDIFF(COALESCE(p.completed_at, NOW()), p.expected_completion_at))
        ELSE 0
      END AS delay_days,
      p.created_at
    FROM projects p
    JOIN users cu ON p.customer_id = cu.id
    JOIN vendors v ON p.vendor_id = v.id
    WHERE ${where}
    ORDER BY p.created_at DESC, p.id DESC`;

  const columns = [
    { key: 'project_code', label: 'Project Code' },
    { key: 'title', label: 'Title' },
    { key: 'property_type', label: 'Property Type' },
    { key: 'capacity_kw', label: 'Capacity (kW)' },
    { key: 'total_amount', label: 'Contract Value (INR)' },
    { key: 'platform_fee', label: 'Platform Fee (INR)' },
    { key: 'status', label: 'Status' },
    { key: 'progress_pct', label: 'Progress (%)' },
    { key: 'customer_name', label: 'Customer' },
    { key: 'vendor_name', label: 'Vendor' },
    { key: 'expected_completion_at', label: 'Expected Completion', format: fmtDate },
    { key: 'completed_at', label: 'Completed At', format: fmtDate },
    { key: 'delay_days', label: 'Delay (Days)' },
    { key: 'created_at', label: 'Created At', format: fmtDate },
  ];

  if (exportAll) {
    return {
      columns,
      fetchBatch: (offset, batchSize) => query(`${rowsSql} LIMIT ? OFFSET ?`, [...params, batchSize, offset]),
    };
  }

  const offset = (page - 1) * limit;
  const [summaryRow, items] = await Promise.all([
    queryOne(summarySql, params),
    query(`${rowsSql} LIMIT ? OFFSET ?`, [...params, limit, offset]),
  ]);

  const total = Number(summaryRow?.total_projects || 0);
  return {
    columns,
    summary: {
      totalProjects: total,
      activeProjects: Number(summaryRow?.active_projects || 0),
      completedProjects: Number(summaryRow?.completed_projects || 0),
      cancelledProjects: Number(summaryRow?.cancelled_projects || 0),
      delayedProjects: Number(summaryRow?.delayed_projects || 0),
      totalContractValue: Number(summaryRow?.total_contract_value || 0),
      totalPlatformFee: Number(summaryRow?.total_platform_fee || 0),
      avgCompletionDays:
        summaryRow?.avg_completion_days !== null && summaryRow?.avg_completion_days !== undefined
          ? Number(Number(summaryRow.avg_completion_days).toFixed(1))
          : 0,
    },
    items: items.map((row) => ({
      ...row,
      capacity_kw: Number(row.capacity_kw || 0),
      total_amount: Number(row.total_amount || 0),
      platform_fee: Number(row.platform_fee || 0),
      progress_pct: Number(row.progress_pct || 0),
      delay_days: Number(row.delay_days || 0),
    })),
    total,
  };
}

/**
 * 5. Payments & Revenue report (includes platform_fee_ledger + fee_type breakdown + GST)
 */
export async function getPaymentsReport({ from, to, status, feeType, page = 1, limit = 20, exportAll = false } = {}) {
  const params = [];
  let where = '1=1';
  where += buildDateFilter('pay.created_at', { from, to }, params);
  if (status) {
    where += ' AND pay.status = ?';
    params.push(status);
  }
  if (feeType) {
    where += ' AND pay.fee_type = ?';
    params.push(feeType);
  }

  const feeLedgerParams = [];
  let feeLedgerWhere = "entry_type = 'fee_collected'";
  feeLedgerWhere += buildDateFilter('created_at', { from, to }, feeLedgerParams);

  const refundParams = [];
  let refundWhere = "status IN ('approved', 'processed')";
  refundWhere += buildDateFilter('created_at', { from, to }, refundParams);

  const summarySql = `
    SELECT
      COUNT(*) AS total_payments,
      SUM(CASE WHEN pay.status = 'verified' THEN 1 ELSE 0 END) AS verified_count,
      SUM(CASE WHEN pay.status IN ('pending', 'proof_submitted') THEN 1 ELSE 0 END) AS pending_count,
      SUM(CASE WHEN pay.status = 'failed' THEN 1 ELSE 0 END) AS failed_count,
      SUM(CASE WHEN pay.status = 'refunded' THEN 1 ELSE 0 END) AS refunded_count,
      COALESCE(SUM(CASE WHEN pay.status = 'verified' THEN pay.amount ELSE 0 END), 0) AS gross_verified_amount,
      COALESCE(SUM(CASE WHEN pay.status = 'verified' THEN pay.gst_amount ELSE 0 END), 0) AS total_gst_amount,
      COALESCE(SUM(CASE WHEN pay.status = 'verified' AND pay.fee_type = 'milestone' THEN pay.amount ELSE 0 END), 0) AS milestone_collections,
      COALESCE(SUM(CASE WHEN pay.status = 'verified' AND pay.fee_type = 'bid_unlock' THEN pay.amount ELSE 0 END), 0) AS bid_unlock_fees,
      COALESCE(SUM(CASE WHEN pay.status = 'verified' AND pay.fee_type = 'capacity_estimation' THEN pay.amount ELSE 0 END), 0) AS capacity_estimation_fees,
      COALESCE(SUM(CASE WHEN pay.status = 'verified' AND pay.fee_type = 'amc' THEN pay.amount ELSE 0 END), 0) AS amc_collections,
      COALESCE(SUM(CASE WHEN pay.status = 'verified' AND pay.fee_type = 'ad_purchase' THEN pay.amount ELSE 0 END), 0) AS ad_collections
    FROM payments pay
    WHERE ${where}`;

  const rowsSql = `
    SELECT
      pay.id,
      COALESCE(pay.project_code, '') AS project_code,
      pay.fee_type,
      pay.amount,
      pay.gst_amount,
      pay.method,
      pay.status,
      COALESCE(u.full_name, 'User') AS payer_name,
      COALESCE(u.phone, '') AS payer_phone,
      COALESCE(pay.gateway_provider, '') AS gateway_provider,
      pay.verified_at,
      pay.created_at
    FROM payments pay
    JOIN users u ON pay.payer_id = u.id
    WHERE ${where}
    ORDER BY pay.created_at DESC, pay.id DESC`;

  const columns = [
    { key: 'id', label: 'Payment ID' },
    { key: 'project_code', label: 'Project Code' },
    { key: 'fee_type', label: 'Fee Type' },
    { key: 'amount', label: 'Amount (INR)' },
    { key: 'gst_amount', label: 'GST (INR)' },
    { key: 'method', label: 'Method' },
    { key: 'status', label: 'Status' },
    { key: 'payer_name', label: 'Payer' },
    { key: 'payer_phone', label: 'Phone' },
    { key: 'gateway_provider', label: 'Gateway' },
    { key: 'verified_at', label: 'Verified At', format: fmtDate },
    { key: 'created_at', label: 'Created At', format: fmtDate },
  ];

  if (exportAll) {
    return {
      columns,
      fetchBatch: (offset, batchSize) => query(`${rowsSql} LIMIT ? OFFSET ?`, [...params, batchSize, offset]),
    };
  }

  const offset = (page - 1) * limit;
  const [summaryRow, feeRow, refundRow, items] = await Promise.all([
    queryOne(summarySql, params),
    queryOne(`SELECT COALESCE(SUM(amount), 0) AS collected FROM platform_fee_ledger WHERE ${feeLedgerWhere}`, feeLedgerParams),
    queryOne(`SELECT COALESCE(SUM(amount), 0) AS refunded FROM refunds WHERE ${refundWhere}`, refundParams),
    query(`${rowsSql} LIMIT ? OFFSET ?`, [...params, limit, offset]),
  ]);

  const total = Number(summaryRow?.total_payments || 0);
  const platformFeeCollected = Number(feeRow?.collected || 0);
  const bidUnlockFees = Number(summaryRow?.bid_unlock_fees || 0);
  const capacityFees = Number(summaryRow?.capacity_estimation_fees || 0);
  const adCollections = Number(summaryRow?.ad_collections || 0);

  return {
    columns,
    summary: {
      totalPayments: total,
      verifiedCount: Number(summaryRow?.verified_count || 0),
      pendingCount: Number(summaryRow?.pending_count || 0),
      failedCount: Number(summaryRow?.failed_count || 0),
      refundedCount: Number(summaryRow?.refunded_count || 0),
      grossVerifiedAmount: Number(summaryRow?.gross_verified_amount || 0),
      totalGstAmount: Number(summaryRow?.total_gst_amount || 0),
      platformFeesCollected: platformFeeCollected,
      milestoneCollections: Number(summaryRow?.milestone_collections || 0),
      bidUnlockFees,
      capacityEstimationFees: capacityFees,
      amcCollections: Number(summaryRow?.amc_collections || 0),
      adCollections,
      totalPlatformRevenue: Number((platformFeeCollected + bidUnlockFees + capacityFees + adCollections).toFixed(2)),
      totalRefunded: Number(refundRow?.refunded || 0),
    },
    items: items.map((row) => ({
      ...row,
      amount: Number(row.amount || 0),
      gst_amount: Number(row.gst_amount || 0),
    })),
    total,
  };
}

/**
 * 6. Settlements report
 */
export async function getSettlementsReport({ from, to, status, page = 1, limit = 20, exportAll = false } = {}) {
  const params = [];
  let where = '1=1';
  where += buildDateFilter('s.created_at', { from, to }, params);
  if (status) {
    where += ' AND s.status = ?';
    params.push(status);
  }

  const summarySql = `
    SELECT
      COUNT(*) AS total_settlements,
      SUM(CASE WHEN s.status = 'pending' THEN 1 ELSE 0 END) AS pending_count,
      SUM(CASE WHEN s.status = 'approved' THEN 1 ELSE 0 END) AS approved_count,
      SUM(CASE WHEN s.status = 'released' THEN 1 ELSE 0 END) AS released_count,
      COALESCE(SUM(s.gross_amount), 0) AS total_gross_amount,
      COALESCE(SUM(s.platform_fee), 0) AS total_platform_fee,
      COALESCE(SUM(s.net_amount), 0) AS total_net_amount,
      COALESCE(SUM(CASE WHEN s.status = 'released' THEN s.net_amount ELSE 0 END), 0) AS released_net_amount,
      COALESCE(SUM(CASE WHEN s.status IN ('pending', 'approved') THEN s.net_amount ELSE 0 END), 0) AS pending_net_amount
    FROM settlements s
    WHERE ${where}`;

  const rowsSql = `
    SELECT
      s.id,
      s.project_code,
      COALESCE(v.company_name, CONCAT('Vendor #', s.vendor_id)) AS vendor_name,
      s.gross_amount,
      s.platform_fee,
      s.net_amount,
      s.status,
      COALESCE(s.payout_reference, '') AS payout_reference,
      s.released_at,
      s.vendor_confirmed_at,
      s.created_at
    FROM settlements s
    JOIN vendors v ON s.vendor_id = v.id
    WHERE ${where}
    ORDER BY s.created_at DESC, s.id DESC`;

  const columns = [
    { key: 'id', label: 'Settlement ID' },
    { key: 'project_code', label: 'Project Code' },
    { key: 'vendor_name', label: 'Vendor' },
    { key: 'gross_amount', label: 'Gross (INR)' },
    { key: 'platform_fee', label: 'Platform Fee (INR)' },
    { key: 'net_amount', label: 'Net Payout (INR)' },
    { key: 'status', label: 'Status' },
    { key: 'payout_reference', label: 'Payout Ref' },
    { key: 'released_at', label: 'Released At', format: fmtDate },
    { key: 'vendor_confirmed_at', label: 'Vendor Confirmed', format: fmtDate },
    { key: 'created_at', label: 'Created At', format: fmtDate },
  ];

  if (exportAll) {
    return {
      columns,
      fetchBatch: (offset, batchSize) => query(`${rowsSql} LIMIT ? OFFSET ?`, [...params, batchSize, offset]),
    };
  }

  const offset = (page - 1) * limit;
  const [summaryRow, items] = await Promise.all([
    queryOne(summarySql, params),
    query(`${rowsSql} LIMIT ? OFFSET ?`, [...params, limit, offset]),
  ]);

  const total = Number(summaryRow?.total_settlements || 0);
  return {
    columns,
    summary: {
      totalSettlements: total,
      pendingCount: Number(summaryRow?.pending_count || 0),
      approvedCount: Number(summaryRow?.approved_count || 0),
      releasedCount: Number(summaryRow?.released_count || 0),
      totalGrossAmount: Number(summaryRow?.total_gross_amount || 0),
      totalPlatformFee: Number(summaryRow?.total_platform_fee || 0),
      totalNetAmount: Number(summaryRow?.total_net_amount || 0),
      releasedNetAmount: Number(summaryRow?.released_net_amount || 0),
      pendingNetAmount: Number(summaryRow?.pending_net_amount || 0),
    },
    items: items.map((row) => ({
      ...row,
      gross_amount: Number(row.gross_amount || 0),
      platform_fee: Number(row.platform_fee || 0),
      net_amount: Number(row.net_amount || 0),
    })),
    total,
  };
}

/**
 * 7. GST report (uses platform_settings.gst_percent + invoices + verified payments)
 */
export async function getGstReport({ from, to, status, page = 1, limit = 20, exportAll = false } = {}) {
  const configuredGstPercent = await getNumber('gst_percent', 18);

  const params = [];
  let where = '1=1';
  where += buildDateFilter('inv.issued_at', { from, to }, params);
  if (status) {
    where += ' AND inv.invoice_type = ?';
    params.push(status);
  }

  const payParams = [];
  let payWhere = "status = 'verified'";
  payWhere += buildDateFilter('created_at', { from, to }, payParams);

  const summarySql = `
    SELECT
      COUNT(*) AS total_invoices,
      COALESCE(SUM(inv.subtotal), 0) AS total_taxable_subtotal,
      COALESCE(SUM(inv.gst_amount), 0) AS total_gst_amount,
      COALESCE(SUM(inv.total), 0) AS total_invoice_value,
      COALESCE(SUM(CASE WHEN inv.invoice_type = 'platform_fee' THEN inv.gst_amount ELSE 0 END), 0) AS platform_fee_gst,
      COALESCE(SUM(CASE WHEN inv.invoice_type = 'customer_receipt' THEN inv.gst_amount ELSE 0 END), 0) AS customer_receipt_gst
    FROM invoices inv
    WHERE ${where}`;

  const rowsSql = `
    SELECT
      inv.id,
      inv.invoice_no,
      inv.invoice_type,
      COALESCE(inv.project_code, '') AS project_code,
      COALESCE(v.company_name, u.full_name, 'User') AS billed_to,
      inv.subtotal,
      COALESCE(inv.gst_percent, ?) AS gst_percent,
      inv.gst_amount,
      inv.total,
      inv.issued_at
    FROM invoices inv
    LEFT JOIN users u ON inv.billed_to_user_id = u.id
    LEFT JOIN vendors v ON inv.billed_to_vendor_id = v.id
    WHERE ${where}
    ORDER BY inv.issued_at DESC, inv.id DESC`;

  const columns = [
    { key: 'invoice_no', label: 'Invoice No' },
    { key: 'invoice_type', label: 'Invoice Type' },
    { key: 'project_code', label: 'Project Code' },
    { key: 'billed_to', label: 'Billed To' },
    { key: 'subtotal', label: 'Taxable Subtotal (INR)' },
    { key: 'gst_percent', label: 'GST %' },
    { key: 'gst_amount', label: 'GST Amount (INR)' },
    { key: 'total', label: 'Total (INR)' },
    { key: 'issued_at', label: 'Issued At', format: fmtDate },
  ];

  if (exportAll) {
    return {
      columns,
      fetchBatch: (offset, batchSize) =>
        query(`${rowsSql} LIMIT ? OFFSET ?`, [configuredGstPercent, ...params, batchSize, offset]),
    };
  }

  const offset = (page - 1) * limit;
  const [summaryRow, payGstRow, items] = await Promise.all([
    queryOne(summarySql, params),
    queryOne(`SELECT COALESCE(SUM(gst_amount), 0) AS pay_gst FROM payments WHERE ${payWhere}`, payParams),
    query(`${rowsSql} LIMIT ? OFFSET ?`, [configuredGstPercent, ...params, limit, offset]),
  ]);

  const total = Number(summaryRow?.total_invoices || 0);
  return {
    columns,
    summary: {
      configuredGstPercent,
      totalInvoices: total,
      totalTaxableSubtotal: Number(summaryRow?.total_taxable_subtotal || 0),
      totalGstAmount: Number(summaryRow?.total_gst_amount || 0),
      totalInvoiceValue: Number(summaryRow?.total_invoice_value || 0),
      platformFeeGst: Number(summaryRow?.platform_fee_gst || 0),
      customerReceiptGst: Number(summaryRow?.customer_receipt_gst || 0),
      verifiedPaymentsGst: Number(payGstRow?.pay_gst || 0),
    },
    items: items.map((row) => ({
      ...row,
      subtotal: Number(row.subtotal || 0),
      gst_percent: Number(row.gst_percent || configuredGstPercent),
      gst_amount: Number(row.gst_amount || 0),
      total: Number(row.total || 0),
    })),
    total,
  };
}

/**
 * 8. DLP & AMC report
 */
export async function getDlpAmcReport({ from, to, status, page = 1, limit = 20, exportAll = false } = {}) {
  const dlpReqParams = [];
  let dlpReqWhere = '1=1';
  dlpReqWhere += buildDateFilter('dr.created_at', { from, to }, dlpReqParams);
  if (status) {
    dlpReqWhere += ' AND dr.status = ?';
    dlpReqParams.push(status);
  }

  const amcParams = [];
  let amcWhere = '1=1';
  amcWhere += buildDateFilter('s.created_at', { from, to }, amcParams);
  if (status) {
    amcWhere += ' AND s.status = ?';
    amcParams.push(status);
  }

  const unionSql = `
    SELECT * FROM (
      SELECT
        'DLP' AS record_type,
        dr.request_code AS code,
        COALESCE(p.project_code, '') AS project_code,
        COALESCE(p.title, dr.reason) AS title,
        COALESCE(cu.full_name, 'Customer') AS customer_name,
        COALESCE(v.company_name, 'Vendor') AS vendor_name,
        dr.status,
        0 AS amount,
        dlp.starts_on,
        dlp.ends_on,
        dr.created_at
      FROM dlp_requests dr
      JOIN dlp_records dlp ON dr.dlp_id = dlp.id
      JOIN projects p ON dr.project_id = p.id
      JOIN users cu ON p.customer_id = cu.id
      JOIN vendors v ON p.vendor_id = v.id
      WHERE ${dlpReqWhere}
      UNION ALL
      SELECT
        'AMC' AS record_type,
        s.contract_code AS code,
        COALESCE(p.project_code, '') AS project_code,
        COALESCE(s.site_name, 'AMC Contract') AS title,
        COALESCE(cu.full_name, 'Customer') AS customer_name,
        COALESCE(v.company_name, 'Unassigned') AS vendor_name,
        s.status,
        s.total_cost AS amount,
        s.starts_on,
        s.ends_on,
        s.created_at
      FROM amc_subscriptions s
      LEFT JOIN projects p ON s.project_id = p.id
      JOIN users cu ON s.customer_id = cu.id
      LEFT JOIN vendors v ON s.vendor_id = v.id
      WHERE ${amcWhere}
    ) combined
    ORDER BY created_at DESC`;

  const unionParams = [...dlpReqParams, ...amcParams];

  const columns = [
    { key: 'record_type', label: 'Module' },
    { key: 'code', label: 'Code' },
    { key: 'project_code', label: 'Project Code' },
    { key: 'title', label: 'Site / Reason' },
    { key: 'customer_name', label: 'Customer' },
    { key: 'vendor_name', label: 'Vendor' },
    { key: 'status', label: 'Status' },
    { key: 'amount', label: 'Amount (INR)' },
    { key: 'starts_on', label: 'Start Date', format: fmtDate },
    { key: 'ends_on', label: 'End Date', format: fmtDate },
    { key: 'created_at', label: 'Created At', format: fmtDate },
  ];

  if (exportAll) {
    return {
      columns,
      fetchBatch: (offset, batchSize) => query(`${unionSql} LIMIT ? OFFSET ?`, [...unionParams, batchSize, offset]),
    };
  }

  const offset = (page - 1) * limit;
  const [dlpRecAgg, dlpReqAgg, amcAgg, visitAgg, countRow, items] = await Promise.all([
    queryOne(
      `SELECT
         COUNT(*) AS total_records,
         SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active_records,
         SUM(CASE WHEN status = 'expired' THEN 1 ELSE 0 END) AS expired_records
       FROM dlp_records`
    ),
    queryOne(
      `SELECT
         COUNT(*) AS total_requests,
         SUM(CASE WHEN status = 'escalated' THEN 1 ELSE 0 END) AS escalated_requests,
         SUM(CASE WHEN status = 'fraud_denied' THEN 1 ELSE 0 END) AS fraud_denied_requests,
         SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) AS resolved_requests
       FROM dlp_requests dr WHERE ${dlpReqWhere}`,
      dlpReqParams
    ),
    queryOne(
      `SELECT
         COUNT(*) AS total_subs,
         SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active_subs,
         SUM(CASE WHEN status = 'expired' THEN 1 ELSE 0 END) AS expired_subs,
         COALESCE(SUM(total_cost), 0) AS total_amc_value
       FROM amc_subscriptions s WHERE ${amcWhere}`,
      amcParams
    ),
    queryOne(
      `SELECT COUNT(*) AS total_visits,
              SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_visits
       FROM amc_visits`
    ),
    queryOne(
      `SELECT (SELECT COUNT(*) FROM dlp_requests dr WHERE ${dlpReqWhere})
            + (SELECT COUNT(*) FROM amc_subscriptions s WHERE ${amcWhere}) AS total`,
      unionParams
    ),
    query(`${unionSql} LIMIT ? OFFSET ?`, [...unionParams, limit, offset]),
  ]);

  const total = Number(countRow?.total || 0);
  return {
    columns,
    summary: {
      totalDlpRecords: Number(dlpRecAgg?.total_records || 0),
      activeDlpRecords: Number(dlpRecAgg?.active_records || 0),
      expiredDlpRecords: Number(dlpRecAgg?.expired_records || 0),
      totalDlpRequests: Number(dlpReqAgg?.total_requests || 0),
      escalatedDlpRequests: Number(dlpReqAgg?.escalated_requests || 0),
      fraudDeniedDlpRequests: Number(dlpReqAgg?.fraud_denied_requests || 0),
      resolvedDlpRequests: Number(dlpReqAgg?.resolved_requests || 0),
      totalAmcSubscriptions: Number(amcAgg?.total_subs || 0),
      activeAmcSubscriptions: Number(amcAgg?.active_subs || 0),
      expiredAmcSubscriptions: Number(amcAgg?.expired_subs || 0),
      totalAmcValue: Number(amcAgg?.total_amc_value || 0),
      totalVisits: Number(visitAgg?.total_visits || 0),
      completedVisits: Number(visitAgg?.completed_visits || 0),
    },
    items: items.map((row) => ({
      ...row,
      amount: Number(row.amount || 0),
    })),
    total,
  };
}

/**
 * 9. Platform usage report (daily SQL aggregates across users, requirements, bids, projects, payments, chats, issues)
 */
export async function getPlatformUsageReport({ from, to, page = 1, limit = 30, exportAll = false } = {}) {
  const fromDate = from || new Date(Date.now() - 29 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const toDate = to || new Date().toISOString().slice(0, 10);

  const range = { from: fromDate, to: toDate };
  const pUsers = [];
  const pReqs = [];
  const pBids = [];
  const pProjs = [];
  const pPays = [];
  const pChats = [];
  const pIssues = [];
  const pTickets = [];

  const wUsers = `1=1${buildDateFilter('created_at', range, pUsers)}`;
  const wReqs = `deleted_at IS NULL${buildDateFilter('created_at', range, pReqs)}`;
  const wBids = `1=1${buildDateFilter('created_at', range, pBids)}`;
  const wProjs = `1=1${buildDateFilter('created_at', range, pProjs)}`;
  const wPays = `status = 'verified'${buildDateFilter('created_at', range, pPays)}`;
  const wChats = `1=1${buildDateFilter('created_at', range, pChats)}`;
  const wIssues = `1=1${buildDateFilter('created_at', range, pIssues)}`;
  const wTickets = `1=1${buildDateFilter('created_at', range, pTickets)}`;

  const [
    usersCnt,
    reqsCnt,
    bidsCnt,
    projsCnt,
    paysAgg,
    chatsCnt,
    issuesCnt,
    ticketsCnt,
    dailyUsers,
    dailyReqs,
    dailyBids,
    dailyProjs,
    dailyPays,
    dailyChats,
    dailyIssues,
  ] = await Promise.all([
    queryOne(`SELECT COUNT(*) AS cnt FROM users WHERE ${wUsers}`, pUsers),
    queryOne(`SELECT COUNT(*) AS cnt FROM requirements WHERE ${wReqs}`, pReqs),
    queryOne(`SELECT COUNT(*) AS cnt FROM bids WHERE ${wBids}`, pBids),
    queryOne(`SELECT COUNT(*) AS cnt FROM projects WHERE ${wProjs}`, pProjs),
    queryOne(`SELECT COUNT(*) AS cnt, COALESCE(SUM(amount), 0) AS vol FROM payments WHERE ${wPays}`, pPays),
    queryOne(`SELECT COUNT(*) AS cnt FROM chat_messages WHERE ${wChats}`, pChats),
    queryOne(`SELECT COUNT(*) AS cnt FROM issues WHERE ${wIssues}`, pIssues),
    queryOne(`SELECT COUNT(*) AS cnt FROM support_tickets WHERE ${wTickets}`, pTickets),
    query(`SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS d, COUNT(*) AS cnt FROM users WHERE ${wUsers} GROUP BY d`, pUsers),
    query(`SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS d, COUNT(*) AS cnt FROM requirements WHERE ${wReqs} GROUP BY d`, pReqs),
    query(`SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS d, COUNT(*) AS cnt FROM bids WHERE ${wBids} GROUP BY d`, pBids),
    query(`SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS d, COUNT(*) AS cnt FROM projects WHERE ${wProjs} GROUP BY d`, pProjs),
    query(`SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS d, COUNT(*) AS cnt, COALESCE(SUM(amount), 0) AS vol FROM payments WHERE ${wPays} GROUP BY d`, pPays),
    query(`SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS d, COUNT(*) AS cnt FROM chat_messages WHERE ${wChats} GROUP BY d`, pChats),
    query(`SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS d, COUNT(*) AS cnt FROM issues WHERE ${wIssues} GROUP BY d`, pIssues),
  ]);

  const byDate = new Map();
  const ensure = (d) => {
    if (!byDate.has(d)) {
      byDate.set(d, {
        usage_date: d,
        new_users: 0,
        new_requirements: 0,
        new_bids: 0,
        new_projects: 0,
        verified_payments: 0,
        payment_volume: 0,
        chat_messages: 0,
        issues_created: 0,
      });
    }
    return byDate.get(d);
  };

  for (const r of dailyUsers) ensure(r.d).new_users = Number(r.cnt || 0);
  for (const r of dailyReqs) ensure(r.d).new_requirements = Number(r.cnt || 0);
  for (const r of dailyBids) ensure(r.d).new_bids = Number(r.cnt || 0);
  for (const r of dailyProjs) ensure(r.d).new_projects = Number(r.cnt || 0);
  for (const r of dailyPays) {
    ensure(r.d).verified_payments = Number(r.cnt || 0);
    ensure(r.d).payment_volume = Number(r.vol || 0);
  }
  for (const r of dailyChats) ensure(r.d).chat_messages = Number(r.cnt || 0);
  for (const r of dailyIssues) ensure(r.d).issues_created = Number(r.cnt || 0);

  const allDays = Array.from(byDate.values()).sort((a, b) => (a.usage_date < b.usage_date ? 1 : -1));

  const columns = [
    { key: 'usage_date', label: 'Date' },
    { key: 'new_users', label: 'New Users' },
    { key: 'new_requirements', label: 'Requirements' },
    { key: 'new_bids', label: 'Bids' },
    { key: 'new_projects', label: 'Projects' },
    { key: 'verified_payments', label: 'Verified Payments' },
    { key: 'payment_volume', label: 'Payment Volume (INR)' },
    { key: 'chat_messages', label: 'Chat Messages' },
    { key: 'issues_created', label: 'Issues Raised' },
  ];

  if (exportAll) {
    return { columns, rows: allDays };
  }

  const offset = (page - 1) * limit;
  const pagedItems = allDays.slice(offset, offset + limit);

  return {
    columns,
    summary: {
      from: fromDate,
      to: toDate,
      newUsers: Number(usersCnt?.cnt || 0),
      newRequirements: Number(reqsCnt?.cnt || 0),
      newBids: Number(bidsCnt?.cnt || 0),
      newProjects: Number(projsCnt?.cnt || 0),
      verifiedPaymentsCount: Number(paysAgg?.cnt || 0),
      verifiedPaymentsVolume: Number(paysAgg?.vol || 0),
      chatMessagesCount: Number(chatsCnt?.cnt || 0),
      issuesRaisedCount: Number(issuesCnt?.cnt || 0),
      supportTicketsCount: Number(ticketsCnt?.cnt || 0),
    },
    items: pagedItems,
    total: allDays.length,
  };
}
