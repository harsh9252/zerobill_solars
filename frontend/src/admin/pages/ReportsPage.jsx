import React, { useState, useEffect, useCallback, useMemo } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import DataTable from '../components/DataTable.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Toast from '../components/Toast.jsx';
import CustomDropdown from '../../components/CustomDropdown.jsx';
import { useAdminAuth } from '../../contexts/AdminAuthContext.jsx';
import { getAdminReport, downloadAdminReportCsv } from '../../api/admin.js';
import '../styles/AdminPage.css';

const fmtMoney = (v) => `₹${Number(v || 0).toLocaleString('en-IN')}`;
const fmtNum = (v) => Number(v || 0).toLocaleString('en-IN');
const fmtDate = (v) => (v ? new Date(v).toLocaleDateString('en-GB') : '—');

const REPORT_DEFS = [
  {
    key: 'customers',
    label: 'Customers',
    statuses: ['', 'active', 'suspended', 'deactivated'],
    summaryCards: (s) => [
      { label: 'Total Customers', value: fmtNum(s.totalCustomers) },
      { label: 'Active', value: fmtNum(s.activeCustomers) },
      { label: 'Company', value: fmtNum(s.companyCustomers) },
      { label: 'Total Spend', value: fmtMoney(s.totalSpend) },
    ],
    columns: [
      { key: 'id', label: 'ID' },
      { key: 'full_name', label: 'Customer' },
      { key: 'phone', label: 'Phone' },
      { key: 'account_type', label: 'Type' },
      { key: 'status', label: 'Status', render: (v) => <StatusBadge status={v} /> },
      { key: 'city', label: 'City' },
      { key: 'requirements_count', label: 'Reqs' },
      { key: 'projects_count', label: 'Projects' },
      { key: 'total_paid', label: 'Total Paid', render: fmtMoney },
      { key: 'created_at', label: 'Joined', render: fmtDate },
    ],
  },
  {
    key: 'vendors',
    label: 'Vendors',
    statuses: ['', 'approved', 'submitted', 'under_review', 'rejected', 'suspended'],
    summaryCards: (s) => [
      { label: 'Total Vendors', value: fmtNum(s.totalVendors) },
      { label: 'Approved', value: fmtNum(s.approvedVendors) },
      { label: 'Pending KYC', value: fmtNum(s.pendingKycVendors) },
      { label: 'Wallet Balance', value: fmtMoney(s.totalWalletBalance) },
    ],
    columns: [
      { key: 'id', label: 'ID' },
      { key: 'company_name', label: 'Company' },
      { key: 'vendor_type', label: 'Type' },
      { key: 'kyc_status', label: 'KYC Status', render: (v) => <StatusBadge status={v} /> },
      { key: 'city', label: 'City' },
      { key: 'bids_count', label: 'Bids' },
      { key: 'won_bids_count', label: 'Won' },
      { key: 'projects_count', label: 'Projects' },
      { key: 'wallet_balance', label: 'Wallet', render: fmtMoney },
      { key: 'pending_balance', label: 'Pending', render: fmtMoney },
    ],
  },
  {
    key: 'requirements',
    label: 'Requirements & Bids',
    statuses: ['', 'submitted', 'under_review', 'open_for_bidding', 'bidding', 'bidding_closed', 'finalized', 'cancelled', 'rejected'],
    summaryCards: (s) => [
      { label: 'Requirements', value: fmtNum(s.totalRequirements) },
      { label: 'Finalized', value: fmtNum(s.finalizedCount) },
      { label: 'Conversion Rate', value: `${s.conversionRatePct ?? 0}%` },
      { label: 'Avg Bids / Req', value: String(s.avgBidsPerRequirement ?? 0) },
    ],
    columns: [
      { key: 'requirement_code', label: 'Code' },
      { key: 'title', label: 'Title' },
      { key: 'property_type', label: 'Property' },
      { key: 'capacity_kw', label: 'kW' },
      { key: 'city', label: 'City' },
      { key: 'status', label: 'Status', render: (v) => <StatusBadge status={v} /> },
      { key: 'bids_count', label: 'Bids' },
      { key: 'verified_bids_count', label: 'Verified' },
      { key: 'bidding_extensions_count', label: 'Ext.' },
      { key: 'created_at', label: 'Created', render: fmtDate },
    ],
  },
  {
    key: 'projects',
    label: 'Projects & Delays',
    statuses: ['', 'awaiting_start', 'in_progress', 'completion_requested', 'completed', 'cancelled', 'disputed'],
    summaryCards: (s) => [
      { label: 'Total Projects', value: fmtNum(s.totalProjects) },
      { label: 'Completed', value: fmtNum(s.completedProjects) },
      { label: 'Delayed', value: fmtNum(s.delayedProjects) },
      { label: 'Contract Value', value: fmtMoney(s.totalContractValue) },
    ],
    columns: [
      { key: 'project_code', label: 'Project' },
      { key: 'title', label: 'Title' },
      { key: 'customer_name', label: 'Customer' },
      { key: 'vendor_name', label: 'Vendor' },
      { key: 'total_amount', label: 'Amount', render: fmtMoney },
      { key: 'platform_fee', label: 'Platform Fee', render: fmtMoney },
      { key: 'status', label: 'Status', render: (v) => <StatusBadge status={v} /> },
      { key: 'progress_pct', label: 'Progress', render: (v) => `${v ?? 0}%` },
      { key: 'delay_days', label: 'Delay (d)' },
    ],
  },
  {
    key: 'payments',
    label: 'Payments & Revenue',
    permission: 'payments.verify',
    statuses: ['', 'verified', 'pending', 'proof_submitted', 'failed', 'refunded'],
    summaryCards: (s) => [
      { label: 'Gross Verified', value: fmtMoney(s.grossVerifiedAmount) },
      { label: 'Platform Fees', value: fmtMoney(s.platformFeesCollected) },
      { label: 'Total Platform Revenue', value: fmtMoney(s.totalPlatformRevenue) },
      { label: 'GST Collected', value: fmtMoney(s.totalGstAmount) },
    ],
    columns: [
      { key: 'id', label: 'ID' },
      { key: 'project_code', label: 'Project', render: (v) => v || '—' },
      { key: 'fee_type', label: 'Fee Type' },
      { key: 'amount', label: 'Amount', render: fmtMoney },
      { key: 'gst_amount', label: 'GST', render: fmtMoney },
      { key: 'method', label: 'Method' },
      { key: 'status', label: 'Status', render: (v) => <StatusBadge status={v} /> },
      { key: 'payer_name', label: 'Payer' },
      { key: 'created_at', label: 'Created', render: fmtDate },
    ],
  },
  {
    key: 'settlements',
    label: 'Settlements',
    permission: 'settlements.release',
    statuses: ['', 'pending', 'approved', 'released', 'failed'],
    summaryCards: (s) => [
      { label: 'Total Settlements', value: fmtNum(s.totalSettlements) },
      { label: 'Gross', value: fmtMoney(s.totalGrossAmount) },
      { label: 'Platform Fee', value: fmtMoney(s.totalPlatformFee) },
      { label: 'Net Released', value: fmtMoney(s.releasedNetAmount) },
    ],
    columns: [
      { key: 'id', label: 'ID' },
      { key: 'project_code', label: 'Project' },
      { key: 'vendor_name', label: 'Vendor' },
      { key: 'gross_amount', label: 'Gross', render: fmtMoney },
      { key: 'platform_fee', label: 'Fee', render: fmtMoney },
      { key: 'net_amount', label: 'Net', render: fmtMoney },
      { key: 'status', label: 'Status', render: (v) => <StatusBadge status={v} /> },
      { key: 'released_at', label: 'Released', render: fmtDate },
    ],
  },
  {
    key: 'gst',
    label: 'GST Report',
    permission: 'payments.verify',
    statuses: ['', 'customer_receipt', 'platform_fee', 'settlement', 'amc', 'other'],
    summaryCards: (s) => [
      { label: 'GST Rate', value: `${s.configuredGstPercent ?? 18}%` },
      { label: 'Invoices', value: fmtNum(s.totalInvoices) },
      { label: 'Taxable Subtotal', value: fmtMoney(s.totalTaxableSubtotal) },
      { label: 'Total GST', value: fmtMoney(s.totalGstAmount) },
    ],
    columns: [
      { key: 'invoice_no', label: 'Invoice #' },
      { key: 'invoice_type', label: 'Type' },
      { key: 'project_code', label: 'Project', render: (v) => v || '—' },
      { key: 'billed_to', label: 'Billed To' },
      { key: 'subtotal', label: 'Subtotal', render: fmtMoney },
      { key: 'gst_percent', label: 'GST %', render: (v) => `${v}%` },
      { key: 'gst_amount', label: 'GST', render: fmtMoney },
      { key: 'total', label: 'Total', render: fmtMoney },
      { key: 'issued_at', label: 'Issued', render: fmtDate },
    ],
  },
  {
    key: 'dlp-amc',
    label: 'DLP & AMC',
    statuses: ['', 'active', 'expired', 'raised', 'escalated', 'resolved', 'fraud_denied'],
    summaryCards: (s) => [
      { label: 'Active DLP', value: fmtNum(s.activeDlpRecords) },
      { label: 'Escalated DLP', value: fmtNum(s.escalatedDlpRequests) },
      { label: 'Active AMC', value: fmtNum(s.activeAmcSubscriptions) },
      { label: 'AMC Value', value: fmtMoney(s.totalAmcValue) },
    ],
    columns: [
      { key: 'record_type', label: 'Module' },
      { key: 'code', label: 'Code' },
      { key: 'project_code', label: 'Project', render: (v) => v || '—' },
      { key: 'title', label: 'Site / Reason' },
      { key: 'customer_name', label: 'Customer' },
      { key: 'vendor_name', label: 'Vendor' },
      { key: 'status', label: 'Status', render: (v) => <StatusBadge status={v} /> },
      { key: 'amount', label: 'Amount', render: fmtMoney },
      { key: 'ends_on', label: 'Ends On', render: fmtDate },
    ],
  },
  {
    key: 'platform-usage',
    label: 'Platform Usage',
    statuses: [],
    summaryCards: (s) => [
      { label: 'New Users', value: fmtNum(s.newUsers) },
      { label: 'Requirements', value: fmtNum(s.newRequirements) },
      { label: 'Bids / Projects', value: `${fmtNum(s.newBids)} / ${fmtNum(s.newProjects)}` },
      { label: 'Payment Volume', value: fmtMoney(s.verifiedPaymentsVolume) },
    ],
    columns: [
      { key: 'usage_date', label: 'Date' },
      { key: 'new_users', label: 'Users' },
      { key: 'new_requirements', label: 'Requirements' },
      { key: 'new_bids', label: 'Bids' },
      { key: 'new_projects', label: 'Projects' },
      { key: 'verified_payments', label: 'Payments' },
      { key: 'payment_volume', label: 'Volume', render: fmtMoney },
      { key: 'chat_messages', label: 'Messages' },
      { key: 'issues_created', label: 'Issues' },
    ],
  },
];

export default function ReportsPage() {
  const { hasPermission } = useAdminAuth();
  const visibleReports = useMemo(
    () => REPORT_DEFS.filter((r) => !r.permission || hasPermission(r.permission)),
    [hasPermission]
  );
  const [activeKey, setActiveKey] = useState(() => (hasPermission('payments.verify') ? 'payments' : 'customers'));
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({});
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0 });
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const activeDef = visibleReports.find((r) => r.key === activeKey) || visibleReports[0] || REPORT_DEFS[0];

  useEffect(() => {
    if (visibleReports.length > 0 && !visibleReports.some((r) => r.key === activeKey)) {
      setActiveKey(visibleReports[0].key);
    }
  }, [visibleReports, activeKey]);

  const loadReport = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getAdminReport(activeKey, { from, to, status, page, limit: 20 });
      setItems(res?.items || []);
      setSummary(res?.summary || {});
      setPagination(res?.pagination || { page: 1, limit: 20, total: 0 });
    } catch (err) {
      setToast({ message: err.message || 'Failed to load report', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [activeKey, from, to, status, page]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      await downloadAdminReportCsv(activeKey, { from, to, status });
      setToast({ message: `Exported ${activeDef.label} CSV.`, type: 'success' });
    } catch (err) {
      setToast({ message: err.message || 'Failed to export CSV', type: 'error' });
    } finally {
      setExporting(false);
    }
  };

  const cards = activeDef.summaryCards(summary || {});

  return (
    <AdminLayout title="Reports & Exports">
      <div className="admin-page">
        <div className="admin-page-header">
          <div>
            <h2>Marketplace &amp; Finance Reports</h2>
            <p className="admin-muted">
              SQL-aggregated operational, GST, revenue, and platform usage reports with Excel-ready CSV export.
            </p>
          </div>
          <button
            type="button"
            className="admin-btn-primary"
            disabled={exporting}
            onClick={handleExportCsv}
          >
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
        </div>

        {/* Report Type Tabs */}
        <div className="admin-chips" style={{ flexWrap: 'wrap' }}>
          {visibleReports.map((r) => (
            <button
              key={r.key}
              type="button"
              className={`admin-chip${activeKey === r.key ? ' is-active' : ''}`}
              onClick={() => {
                setActiveKey(r.key);
                setStatus('');
                setPage(1);
              }}
            >
              {r.label}
            </button>
          ))}
        </div>

        {/* Date & Status Filters */}
        <div
          style={{
            display: 'flex',
            gap: '12px',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            background: '#fff',
            padding: '12px 16px',
            borderRadius: '12px',
            border: '1px solid #e5e7eb',
            marginBottom: '16px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '14px', fontWeight: 600, color: '#111827', fontFamily: "'Manrope', sans-serif" }}>
              From Date
            </label>
            <input
              type="date"
              value={from}
              onChange={(e) => { setFrom(e.target.value); setPage(1); }}
              style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid #d1d5db', fontFamily: "'Manrope', sans-serif", fontSize: '13px' }}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '14px', fontWeight: 600, color: '#111827', fontFamily: "'Manrope', sans-serif" }}>
              To Date
            </label>
            <input
              type="date"
              value={to}
              onChange={(e) => { setTo(e.target.value); setPage(1); }}
              style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid #d1d5db', fontFamily: "'Manrope', sans-serif", fontSize: '13px' }}
            />
          </div>
          {activeDef.statuses.length > 0 && (
            <div style={{ minWidth: '180px' }}>
              <CustomDropdown
                label="Status / Filter"
                placeholder="All"
                value={status}
                onChange={(val) => { setStatus(val); setPage(1); }}
                options={activeDef.statuses.map((st) => ({
                  value: st,
                  label: st ? st.replace(/_/g, ' ') : 'All',
                }))}
              />
            </div>
          )}
          {(from || to || status) && (
            <button
              type="button"
              className="admin-btn-secondary"
              onClick={() => { setFrom(''); setTo(''); setStatus(''); setPage(1); }}
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Summary KPI Strip */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '12px',
            marginBottom: '16px',
          }}
        >
          {cards.map((c) => (
            <div
              key={c.label}
              style={{
                background: '#fff',
                border: '1px solid #e5e7eb',
                borderRadius: '12px',
                padding: '14px 16px',
              }}
            >
              <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>{c.label}</div>
              <div style={{ fontSize: '20px', fontWeight: 700, color: '#111827' }}>{c.value}</div>
            </div>
          ))}
        </div>

        <DataTable
          columns={activeDef.columns}
          data={items}
          loading={loading}
          search={false}
          emptyMessage="No records match the selected filters."
          pagination={pagination}
          onPageChange={(next) => setPage(next)}
        />

        <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />
      </div>
    </AdminLayout>
  );
}
