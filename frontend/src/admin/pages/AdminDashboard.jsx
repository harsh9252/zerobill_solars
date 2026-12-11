import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import {
  getDashboard,
  getAdminRequirementsSummary,
  getAdminBidsSummary,
  getAuditLogs,
  getVendors,
  getAdminRequirements,
} from '../../api/admin.js';
import { useAdminAuth } from '../../contexts/AdminAuthContext.jsx';
import { getAccessToken } from '../../api/client.js';
import heroHouseImg from '../../assets/solor-house.png';
import solarCardBg from '../../assets/admin-solar-bg.jpg';
import leafLogo from '../../assets/leaf.png';
import '../styles/AdminDashboard.css';

/* ---------- Icons ---------- */
const base = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.85,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

const Icon = {
  users: (
    <svg {...base}>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20c0-3.2 2.7-5.5 6-5.5s6 2.3 6 5.5" />
      <path d="M16.5 6.5a2.8 2.8 0 0 1 0 5M19 15c1.8.6 3 2.2 3 5" />
    </svg>
  ),
  vendors: (
    <svg {...base}>
      <path d="M4 21V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v15" />
      <path d="M16 10h2a2 2 0 0 1 2 2v9M2 21h20M8 8h4M8 12h4" />
    </svg>
  ),
  bolt: (
    <svg {...base}>
      <path d="M13 3 5 13h6l-1 8 8-10h-6l1-8Z" />
    </svg>
  ),
  bids: (
    <svg {...base}>
      <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z" />
      <circle cx="7.5" cy="7.5" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  ),
  refresh: (
    <svg {...base} width={15} height={15}>
      <path d="M20 11a8 8 0 1 0-2.3 5.7" />
      <path d="M20 4v7h-7" />
    </svg>
  ),
  chevron: (
    <svg {...base} width={15} height={15}>
      <path d="m9 6 6 6-6 6" />
    </svg>
  ),
  chart: (
    <svg {...base}>
      <path d="M3 20h18M7 16v-4M12 16V8M17 16v-6" />
    </svg>
  ),
  clock: (
    <svg {...base}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  ),
  shield: (
    <svg {...base}>
      <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z" />
      <path d="m9.5 12 1.8 1.8 3.5-3.6" />
    </svg>
  ),
  pulse: (
    <svg {...base}>
      <path d="M3 12h4l2.5-6 4 12 2.5-6H21" />
    </svg>
  ),
  settings: (
    <svg {...base}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.79 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.72 0-1.25.4-1.51 1Z" />
    </svg>
  ),
};

const fmt = (n) => Number(n ?? 0).toLocaleString('en-IN');
const pct = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

function getAdminGreetingName(adminUser) {
  const email = adminUser?.email || (() => {
    try {
      const t = getAccessToken();
      if (!t) return '';
      const payload = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      return payload?.user?.email || '';
    } catch {
      return '';
    }
  })();
  if (!email) return 'Admin';
  return email.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function relativeTime(dateStr) {
  if (!dateStr) return '—';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} min ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} hr ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

function humanAction(action) {
  return String(action || 'activity')
    .replace(/\./g, ' · ')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

const SPARKS = {
  green: 'M2 24 C10 22, 16 14, 24 16 C32 18, 38 9, 46 11 C54 13, 60 5, 68 3',
  blue: 'M2 22 C12 24, 18 16, 26 18 C34 20, 42 10, 50 12 C58 14, 62 7, 68 4',
  amber: 'M2 25 C11 20, 19 22, 27 14 C35 7, 43 15, 51 9 C59 4, 64 7, 68 5',
  purple: 'M2 23 C10 18, 18 20, 28 13 C36 8, 44 12, 52 7 C60 3, 64 6, 68 2',
};

function KpiCard({ tone, icon, label, value, note, onClick }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      className={`ad-kpi ad-kpi--${tone}${onClick ? ' is-link' : ''}`}
      onClick={onClick}
    >
      <div className="ad-kpi__top">
        <span className={`ad-kpi__icon ad-kpi__icon--${tone}`}>{icon}</span>
        <div className="ad-kpi__body">
          <span className="ad-kpi__label">{label}</span>
          <strong className="ad-kpi__value">{fmt(value)}</strong>
          <span className="ad-kpi__note">{note}</span>
        </div>
        <svg className={`ad-kpi__spark ad-kpi__spark--${tone}`} viewBox="0 0 70 28" fill="none" aria-hidden="true">
          <path d={SPARKS[tone]} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </div>
    </Tag>
  );
}

function ActivityAreaChart({ logs, rangeDays, anchorDate }) {
  const series = useMemo(() => {
    const days = rangeDays;
    const buckets = [];
    const now = new Date(anchorDate);
    const map = new Map();

    for (let i = days - 1; i >= 0; i -= 1) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
      const entry = { key, label, count: 0 };
      buckets.push(entry);
      map.set(key, entry);
    }

    (logs || []).forEach((log) => {
      if (!log?.created_at) return;
      const key = new Date(log.created_at).toISOString().slice(0, 10);
      if (map.has(key)) {
        map.get(key).count += 1;
      }
    });

    return buckets;
  }, [logs, rangeDays, anchorDate]);

  const total = series.reduce((sum, b) => sum + b.count, 0);
  const maxVal = Math.max(4, ...series.map((b) => b.count));

  const W = 520;
  const H = 170;
  const padX = 16;
  const padY = 18;
  const innerW = W - padX * 2;
  const innerH = H - padY * 2;

  const pts = series.map((b, i) => {
    const x = padX + (series.length > 1 ? (i / (series.length - 1)) * innerW : innerW / 2);
    const y = padY + innerH - (b.count / maxVal) * innerH;
    return { ...b, x, y };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = pts.length
    ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(H - padY).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(H - padY).toFixed(1)} Z`
    : '';

  const labelStep = rangeDays <= 7 ? 1 : Math.ceil(series.length / 5);

  return (
    <div className="ad-chart-wrap">
      <div className="ad-chart-metric">
        <strong>{fmt(total)}</strong>
        <span>audit events in last {rangeDays} days</span>
      </div>

      <svg className="ad-chart-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Platform activity over the last ${rangeDays} days`}>
        <defs>
          <linearGradient id="adChartFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((t) => {
          const y = padY + innerH * (1 - t);
          return (
            <line
              key={t}
              x1={padX}
              y1={y}
              x2={W - padX}
              y2={y}
              stroke="#F1F5F9"
              strokeWidth="1"
            />
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#adChartFill)" />}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke="#007E3E"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {pts.map((p, idx) => (
          (rangeDays <= 10 || p.count > 0 || idx === pts.length - 1) && (
            <circle
              key={p.key}
              cx={p.x}
              cy={p.y}
              r={idx === pts.length - 1 ? 4.2 : 2.8}
              fill={idx === pts.length - 1 ? '#007E3E' : '#FFFFFF'}
              stroke="#007E3E"
              strokeWidth="2"
            >
              <title>{`${p.label}: ${p.count} events`}</title>
            </circle>
          )
        ))}
      </svg>

      <div className="ad-chart-labels">
        {series.map((b, i) => (
          (i % labelStep === 0 || i === series.length - 1) ? (
            <span key={b.key}>{b.label}</span>
          ) : null
        ))}
      </div>
    </div>
  );
}

function Skeleton() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard">
      <div className="ad-skel ad-skel--hero" />
      <div className="ad-band" style={{ marginTop: 18 }}>
        <div className="ad-skel ad-skel--kpi" />
        <div className="ad-skel ad-skel--kpi" />
        <div className="ad-skel ad-skel--kpi" />
        <div className="ad-skel ad-skel--kpi" />
      </div>
      <div className="ad-main-grid" style={{ marginTop: 18 }}>
        <div className="ad-skel ad-skel--panel" />
        <div className="ad-skel ad-skel--panel" />
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { adminUser, hasPermission } = useAdminAuth();

  const [stats, setStats] = useState(null);
  const [reqSummary, setReqSummary] = useState(null);
  const [bidsSummary, setBidsSummary] = useState(null);
  const [recentLogs, setRecentLogs] = useState([]);
  const [recentVendors, setRecentVendors] = useState([]);
  const [recentReqs, setRecentReqs] = useState([]);
  const [rangeDays, setRangeDays] = useState(14);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const dash = await getDashboard();
      setStats(dash);

      const extras = await Promise.all([
        hasPermission('requirements.review')
          ? getAdminRequirementsSummary().catch(() => null)
          : Promise.resolve(null),
        hasPermission('bids.verify')
          ? getAdminBidsSummary().catch(() => null)
          : Promise.resolve(null),
        hasPermission('audit.view')
          ? getAuditLogs({ page: 1, limit: 100 }).catch(() => null)
          : Promise.resolve(null),
        hasPermission('vendors.kyc.review')
          ? getVendors({ page: 1, limit: 3 }).catch(() => null)
          : Promise.resolve(null),
        hasPermission('requirements.review')
          ? getAdminRequirements({ page: 1, limit: 3 }).catch(() => null)
          : Promise.resolve(null),
      ]);

      const [rSum, bSum, logsRes, vendorsRes, reqsRes] = extras;
      setReqSummary(rSum);
      setBidsSummary(bSum);
      setRecentLogs(Array.isArray(logsRes?.data) ? logsRes.data : Array.isArray(logsRes) ? logsRes : []);
      setRecentVendors(vendorsRes?.items || []);
      setRecentReqs(reqsRes?.items || []);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, [hasPermission]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const go = (permission, path) =>
    hasPermission(permission) ? () => navigate(path) : undefined;

  const adminName = getAdminGreetingName(adminUser);
  const customers = stats?.customers ?? 0;
  const vendors = stats?.vendors ?? 0;
  const pendingKyc = stats?.pending_kyc ?? 0;
  const people = customers + vendors;
  const customerShare = pct(customers, people);
  const verifiedPct = vendors > 0 ? Math.max(0, Math.round(((vendors - pendingKyc) / vendors) * 100)) : 100;

  const ringRadius = 34;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc - (verifiedPct / 100) * ringCirc;

  const pq = stats?.pending_queues || {};
  const rev = stats?.revenue || {};

  const quickActions = [
    hasPermission('vendors.kyc.review') && {
      label: 'Review Vendor KYC',
      path: '/admin/vendors?kyc_status=submitted',
      badge: pendingKyc,
      tone: 'green',
      icon: Icon.vendors,
    },
    hasPermission('bids.verify') && {
      label: 'Verify Pending Bids',
      path: '/admin/bids?status=pending_verification',
      badge: pq.bids_pending ?? bidsSummary?.pendingCount ?? 0,
      tone: 'blue',
      icon: Icon.bids,
    },
    hasPermission('requirements.review') && {
      label: 'Review Requirements',
      path: '/admin/requirements?status=submitted',
      badge: pq.requirements_pending ?? reqSummary?.newCount ?? 0,
      tone: 'amber',
      icon: Icon.bolt,
    },
    hasPermission('payments.verify') && {
      label: 'Verify Payments',
      path: '/admin/payments',
      badge: pq.payments_pending ?? 0,
      tone: 'green',
      icon: Icon.shield,
    },
    hasPermission('settlements.release') && {
      label: 'Release Settlements',
      path: '/admin/settlements',
      badge: pq.settlements_pending ?? 0,
      tone: 'purple',
      icon: Icon.chart,
    },
    hasPermission('dlp.manage') && {
      label: 'Escalated DLP / Jobs',
      path: pq.jobs_failed > 0 ? '/admin/jobs' : '/admin/dlp',
      badge: (pq.dlp_escalated ?? 0) + (pq.jobs_failed ?? 0),
      tone: 'amber',
      icon: Icon.clock,
    },
    hasPermission('reports.view') && {
      label: 'Reports & CSV Exports',
      path: '/admin/reports',
      badge: 0,
      tone: 'blue',
      icon: Icon.chart,
    },
    hasPermission('customers.manage') && {
      label: 'Manage Customers',
      path: '/admin/customers',
      badge: 0,
      tone: 'purple',
      icon: Icon.users,
    },
    hasPermission('config.manage') && {
      label: 'Platform Settings',
      path: '/admin/config',
      badge: 0,
      tone: 'slate',
      icon: Icon.settings,
    },
  ].filter(Boolean);

  return (
    <AdminLayout title="Dashboard">
      <div className="admin-dashboard">
        {error && (
          <div className="ad-alert" role="alert">
            <div>
              <strong>Couldn&apos;t load the dashboard.</strong>
              <span>{error}</span>
            </div>
            <button type="button" className="ad-btn ad-btn--danger" onClick={fetchDashboard}>
              Try again
            </button>
          </div>
        )}

        {loading && !stats && <Skeleton />}

        {stats && (
          <>
            {/* Hero Welcome Banner */}
            <section className="ad-hero" aria-label="Welcome banner">
              <img src={heroHouseImg} alt="" className="ad-hero__img" aria-hidden="true" />
              <div className="ad-hero__scrim" aria-hidden="true" />

              <div className="ad-hero__content">
                <div className="ad-hero__top-row">
                  <span className="ad-hero__pill">
                    <span className="ad-hero__dot" aria-hidden="true" />
                    Welcome back, {adminName}!
                  </span>
                  <button
                    type="button"
                    className="ad-refresh-btn"
                    onClick={fetchDashboard}
                    disabled={loading}
                    title={stats.generated_at ? `Last updated ${new Date(stats.generated_at).toLocaleString()}` : 'Refresh'}
                  >
                    <span className={loading ? 'ad-spin' : undefined}>{Icon.refresh}</span>
                    <span>Refresh</span>
                  </button>
                </div>

                <h2 className="ad-hero__title">
                  Manage your solar marketplace with ease and efficiency.
                </h2>
                <p className="ad-hero__sub">
                  Track performance, verify vendors &amp; bids, and oversee the Zero Bills ecosystem.
                </p>
              </div>
            </section>

            {/* 4 KPI Stat Cards */}
            <section className="ad-band" aria-label="Key platform statistics">
              <KpiCard
                tone="green"
                icon={Icon.users}
                label="Total Customers"
                value={customers}
                note={`${customerShare}% of registered users`}
                onClick={go('customers.manage', '/admin/customers')}
              />
              <KpiCard
                tone="blue"
                icon={Icon.vendors}
                label="Active Vendors"
                value={vendors}
                note={`${fmt(pendingKyc)} awaiting KYC review`}
                onClick={go('vendors.kyc.review', '/admin/vendors')}
              />
              <KpiCard
                tone="amber"
                icon={Icon.bolt}
                label="Requirements"
                value={stats.requirements}
                note={`${fmt(reqSummary?.newCount ?? 0)} new awaiting review`}
                onClick={go('requirements.review', '/admin/requirements')}
              />
              <KpiCard
                tone="purple"
                icon={Icon.bids}
                label="Total Bids"
                value={stats.bids ?? 0}
                note={`${fmt(bidsSummary?.pendingCount ?? 0)} pending · ${fmt(stats.projects ?? 0)} projects`}
                onClick={go('bids.verify', '/admin/bids')}
              />
            </section>

            {/* Main Grid: Operations Left + Action Rail Right */}
            <div className="ad-main-grid">
              <div className="ad-left-col">
                <div className="ad-charts-row">
                  {/* Operations Activity Chart */}
                  <section className="ad-panel">
                    <header className="ad-panel__head ad-panel__head--row">
                      <div className="ad-panel__head-title">
                        <span className="ad-panel__head-icon">{Icon.chart}</span>
                        <div>
                          <h3 className="ad-panel__title">Operations Activity</h3>
                          <p className="ad-panel__sub">Admin &amp; marketplace audit events</p>
                        </div>
                      </div>
                      <div className="ad-range-tabs" role="group" aria-label="Activity range">
                        {[7, 14, 30].map((d) => (
                          <button
                            key={d}
                            type="button"
                            className={`ad-range-btn${rangeDays === d ? ' is-active' : ''}`}
                            onClick={() => setRangeDays(d)}
                          >
                            {d}D
                          </button>
                        ))}
                      </div>
                    </header>
                    <div className="ad-panel__body">
                      {hasPermission('audit.view') ? (
                        <ActivityAreaChart
                          logs={recentLogs}
                          rangeDays={rangeDays}
                          anchorDate={stats.generated_at}
                        />
                      ) : (
                        <p className="ad-empty-text">
                          Audit timeline requires the <code>audit.view</code> permission.
                        </p>
                      )}
                    </div>
                  </section>

                  {/* Recent Activity Feed */}
                  <section className="ad-panel">
                    <header className="ad-panel__head ad-panel__head--row">
                      <div className="ad-panel__head-title">
                        <span className="ad-panel__head-icon">{Icon.clock}</span>
                        <div>
                          <h3 className="ad-panel__title">Recent Activity</h3>
                          <p className="ad-panel__sub">Latest platform events</p>
                        </div>
                      </div>
                      {hasPermission('audit.view') && (
                        <button
                          type="button"
                          className="ad-link-btn"
                          onClick={() => navigate('/admin/audit-logs')}
                        >
                          View all →
                        </button>
                      )}
                    </header>
                    <div className="ad-panel__body">
                      {recentLogs.length === 0 ? (
                        <p className="ad-empty-text">No recent audit activity recorded.</p>
                      ) : (
                        <ul className="ad-feed">
                          {recentLogs.slice(0, 5).map((log) => (
                            <li key={log.id} className="ad-feed__item">
                              <span className="ad-feed__dot" aria-hidden="true">
                                {Icon.pulse}
                              </span>
                              <div className="ad-feed__text">
                                <strong>{humanAction(log.action)}</strong>
                                <small>
                                  {log.entity_type} {log.entity_id ? `#${log.entity_id}` : ''}
                                </small>
                              </div>
                              <time className="ad-feed__time">{relativeTime(log.created_at)}</time>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </section>
                </div>

                {/* Bottom 3-Column Strip */}
                <div className="ad-bottom-row">
                  {/* Vendors Snapshot */}
                  <section className="ad-panel">
                    <header className="ad-panel__head ad-panel__head--row">
                      <h3 className="ad-panel__title">Vendors &amp; KYC</h3>
                      {hasPermission('vendors.kyc.review') && (
                        <button
                          type="button"
                          className="ad-link-btn"
                          onClick={() => navigate('/admin/vendors')}
                        >
                          View all →
                        </button>
                      )}
                    </header>
                    <div className="ad-panel__body">
                      {recentVendors.length === 0 ? (
                        <p className="ad-empty-text">No vendors registered yet.</p>
                      ) : (
                        <ul className="ad-mini-list">
                          {recentVendors.map((v) => (
                            <li key={v.id}>
                              <button
                                type="button"
                                className="ad-mini-row"
                                onClick={() => navigate(`/admin/vendors/${v.id}`)}
                              >
                                <div className="ad-mini-row__main">
                                  <strong>{v.company_name || `Vendor #${v.id}`}</strong>
                                  <small>{[v.city, v.state].filter(Boolean).join(', ') || 'Location N/A'}</small>
                                </div>
                                <StatusBadge status={v.kyc_status} />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </section>

                  {/* Requirements Snapshot */}
                  <section className="ad-panel">
                    <header className="ad-panel__head ad-panel__head--row">
                      <h3 className="ad-panel__title">Requirements</h3>
                      {hasPermission('requirements.review') && (
                        <button
                          type="button"
                          className="ad-link-btn"
                          onClick={() => navigate('/admin/requirements')}
                        >
                          View all →
                        </button>
                      )}
                    </header>
                    <div className="ad-panel__body">
                      {recentReqs.length === 0 ? (
                        <p className="ad-empty-text">No requirements posted yet.</p>
                      ) : (
                        <ul className="ad-mini-list">
                          {recentReqs.map((r) => (
                            <li key={r.id}>
                              <button
                                type="button"
                                className="ad-mini-row"
                                onClick={() => navigate(`/admin/requirements/${r.id}`)}
                              >
                                <div className="ad-mini-row__main">
                                  <strong>{r.title || r.requirementCode || `#${r.id}`}</strong>
                                  <small>
                                    {r.capacityKw ? `${r.capacityKw} kW` : 'Path B Estimate'} · {r.city || '—'}
                                  </small>
                                </div>
                                <StatusBadge status={r.status} />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </section>

                  {/* KYC Clearance & Queue Health */}
                  <section className="ad-panel">
                    <header className="ad-panel__head">
                      <h3 className="ad-panel__title">Verification Health</h3>
                    </header>
                    <div className="ad-panel__body ad-health">
                      <div className="ad-ring-wrap">
                        <svg width="88" height="88" viewBox="0 0 88 88" aria-hidden="true">
                          <circle
                            cx="44"
                            cy="44"
                            r={ringRadius}
                            fill="none"
                            stroke="#E5E7EB"
                            strokeWidth="8"
                          />
                          <circle
                            cx="44"
                            cy="44"
                            r={ringRadius}
                            fill="none"
                            stroke="#007E3E"
                            strokeWidth="8"
                            strokeLinecap="round"
                            strokeDasharray={ringCirc}
                            strokeDashoffset={ringOffset}
                            transform="rotate(-90 44 44)"
                          />
                        </svg>
                        <span className="ad-ring-val">{verifiedPct}%</span>
                      </div>

                      <div className="ad-health__meta">
                        <span className="ad-health__label">KYC Queue Cleared</span>
                        <span className={`ad-health__pill ${pendingKyc === 0 ? 'is-ok' : 'is-warn'}`}>
                          {pendingKyc === 0 ? 'All Clear' : `${fmt(pendingKyc)} Pending`}
                        </span>
                        <small>
                          {fmt(stats.recent_audits)} audit events (24h) · {fmt(stats.issues_open ?? 0)} open issues
                        </small>
                      </div>
                    </div>
                  </section>
                </div>
              </div>

              {/* Right Column */}
              <aside className="ad-right-col">
                {/* Dark Solar Spotlight Card */}
                <div className="ad-spotlight">
                  <img src={solarCardBg} alt="" className="ad-spotlight__bg" aria-hidden="true" />
                  <div className="ad-spotlight__scrim" aria-hidden="true" />
                  <div className="ad-spotlight__content">
                    <h3>Powering a Greener India</h3>
                    <p>Together for a sustainable solar future.</p>
                    <button
                      type="button"
                      className="ad-spotlight__btn"
                      onClick={() =>
                        navigate(hasPermission('audit.view') ? '/admin/audit-logs' : '/admin/vendors')
                      }
                    >
                      View Activity →
                    </button>
                  </div>
                </div>

                {/* Quick Actions */}
                <section className="ad-panel">
                  <header className="ad-panel__head">
                    <h3 className="ad-panel__title">Quick Actions</h3>
                  </header>
                  <div className="ad-quick-list">
                    {quickActions.map((act) => (
                      <button
                        key={act.path}
                        type="button"
                        className="ad-quick-item"
                        onClick={() => navigate(act.path)}
                      >
                        <span className={`ad-quick-item__icon ad-quick-item__icon--${act.tone}`}>
                          {act.icon}
                        </span>
                        <span className="ad-quick-item__label">{act.label}</span>
                        {act.badge > 0 && (
                          <span className="ad-quick-item__badge">{fmt(act.badge)}</span>
                        )}
                        <span className="ad-quick-item__go">{Icon.chevron}</span>
                      </button>
                    ))}
                  </div>
                </section>

                {/* Green Summary Card */}
                <section className="ad-impact">
                  <div className="ad-impact__icon" aria-hidden="true">
                    <img src={leafLogo} alt="" />
                  </div>
                  <div className="ad-impact__text">
                    <span className="ad-impact__label">Platform Revenue &amp; Active Ops</span>
                    <strong>₹{fmt(rev.total_platform_revenue ?? 0)}</strong>
                    <small>
                      {fmt(stats.projects ?? 0)} projects · {fmt(pq.payments_pending ?? stats.payments_pending ?? 0)} pending payments · {fmt(pq.support_tickets_open ?? 0)} open tickets
                    </small>
                  </div>
                </section>
              </aside>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
