import React, { useState, useRef, useEffect, useCallback } from 'react';
import CustomDropdown from '../../components/CustomDropdown'; // shared dropdown
import '../styles/VendorProjectDetails.css'; // shared vpd- styles (header, cards, modals, success)
import '../styles/VendorAMCDetails.css'; // amc- styles
import '../styles/VendorResponsive.css';
import {
  getAmcSubscriptionDetail,
  vendorScheduleAmcVisit,
  vendorCompleteAmcVisit,
  downloadAmcVisitReport,
  getAmcFileUrl,
} from '../../api/amc.js';
import { createSupportTicket } from '../../api/vendor.js';
import { fetchAuthorizedFileUrl } from '../../api/client.js';

/* ---------- Icons ---------- */
const Svg = ({ children, fill = 'none' }) => (
  <svg viewBox="0 0 24 24" fill={fill} xmlns="http://www.w3.org/2000/svg">{children}</svg>
);
const S = { stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round' };

const BackIcon = () => (<Svg><path d="M19 12H5M12 19l-7-7 7-7" {...S} strokeWidth="2" /></Svg>);
const MoreIcon = () => (
  <Svg fill="currentColor"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></Svg>
);
const CameraIcon = () => (
  <Svg>
    <path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z" {...S} strokeWidth="1.8" />
    <circle cx="12" cy="13.5" r="3.5" {...S} strokeWidth="1.8" />
  </Svg>
);
const ChatIcon = () => (
  <Svg>
    <path d="M20 4H4a1 1 0 00-1 1v13l4-3h13a1 1 0 001-1V5a1 1 0 00-1-1z" {...S} strokeWidth="1.8" />
    <path d="M8 9h8M8 12h5" {...S} strokeWidth="1.8" />
  </Svg>
);
const RefreshIcon = () => (
  <Svg>
    <path d="M20 12a8 8 0 01-14 5.3M4 12a8 8 0 0114-5.3" {...S} strokeWidth="2" />
    <path d="M18 3v4h-4M6 21v-4h4" {...S} strokeWidth="2" />
  </Svg>
);
const ChevronRightIcon = () => (<Svg><path d="M9 6l6 6-6 6" {...S} strokeWidth="2.4" /></Svg>);
const CheckIcon = () => (<Svg><path d="M5 13l4 4L19 7" stroke="white" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" /></Svg>);
const BigCheckIcon = () => (<Svg><path d="M5 13l4 4L19 7" stroke="white" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.6" /></Svg>);
const DocIcon = () => (
  <Svg>
    <path d="M7 3h7l4 4v14H7V3z" {...S} strokeWidth="2" />
    <path d="M10 12h5M10 16h5" {...S} strokeWidth="2" />
  </Svg>
);
const ShieldIcon = () => (<Svg><path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6l8-3z" {...S} strokeWidth="2" /></Svg>);
const HelpIcon = () => (
  <Svg>
    <circle cx="12" cy="12" r="9" {...S} strokeWidth="2.2" />
    <path d="M9.5 9.5a2.5 2.5 0 114 2c-.9.6-1.5 1.1-1.5 2.2" {...S} strokeWidth="2.2" />
    <circle cx="12" cy="17" r="1.2" fill="currentColor" />
  </Svg>
);
const SunIcon = () => (
  <Svg>
    <circle cx="12" cy="12" r="4" {...S} strokeWidth="1.8" />
    <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" {...S} strokeWidth="1.8" />
  </Svg>
);
const CloseIcon = () => (<Svg><path d="M7 7l10 10M17 7L7 17" {...S} strokeWidth="2.5" /></Svg>);
const UploadIcon = () => (<Svg><path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" {...S} strokeWidth="2" /></Svg>);
const ArrowRightIcon = () => (<Svg><path d="M5 12h14M12 5l7 7-7 7" {...S} strokeWidth="2.2" /></Svg>);
const CalendarIcon = () => (
  <Svg>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" {...S} strokeWidth="1.8" />
    <path d="M3.5 10h17M8 3v4M16 3v4" {...S} strokeWidth="1.8" />
    <circle cx="16.5" cy="15.5" r="2.6" fill="white" {...S} strokeWidth="1.6" />
    <path d="M16.5 14.4v1.2l.8.5" {...S} strokeWidth="1.2" />
  </Svg>
);
const PinIcon = () => (
  <Svg>
    <path d="M12 21s7-6.2 7-11.5A7 7 0 005 9.5C5 14.8 12 21 12 21z" {...S} strokeWidth="1.8" />
    <circle cx="12" cy="9.5" r="2.4" {...S} strokeWidth="1.8" />
  </Svg>
);
const GridIcon = () => (
  <Svg>
    <rect x="4" y="4" width="16" height="16" rx="2" {...S} strokeWidth="1.8" />
    <path d="M4 12h16M12 4v16" {...S} strokeWidth="1.8" />
  </Svg>
);
const HomeIcon = () => (
  <Svg>
    <path d="M4 11l8-7 8 7v9H4v-9z" {...S} strokeWidth="1.8" />
    <path d="M10 20v-6h4v6" {...S} strokeWidth="1.8" />
  </Svg>
);

const visitReasons = ['Routine Maintenance', 'Panel Cleaning', 'Inverter Check', 'Performance Issue', 'Other'];
const reportReasons = ['Incorrect Details', 'Suspicious Activity', 'Inappropriate Content', 'Other'];

const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MAX_FILE = 10 * 1024 * 1024; // 10MB

const fmt = (n) => `₹${Math.round(Number(n || 0)).toLocaleString('en-IN')}`;
const ordinal = (n) => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
};
const fmtDone = (d) => {
  if (!d) return '';
  const dt = new Date(d);
  return `${dt.getDate()} ${MONTHS[dt.getMonth()]}`;
};
const fmtScheduledUpper = (d) => {
  if (!d) return '';
  const dt = new Date(d);
  return `${dt.getDate()} ${MONTHS[dt.getMonth()].toUpperCase()}`;
};
const parseDate = (s) => {
  const [d, m, y] = String(s || '').split('/').map(Number);
  if (!d || !m || !y) return null;
  const dt = new Date(y, m - 1, d);
  return dt.getDate() === d && dt.getMonth() === m - 1 ? dt : null;
};
const fmtLong = (d) => {
  if (!d) return '';
  const dt = new Date(d);
  return `${dt.getDate()} ${MONTHS_LONG[dt.getMonth()]}, ${dt.getFullYear()}`;
};
const daysFromNow = (dt) => Math.ceil((dt - new Date()) / 86400000);
const maskDate = (v) => {
  const d = v.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
};

const toOptions = (list) => list.map((r) => ({ value: r, label: r, name: r }));
const visitReasonOptions = toOptions(visitReasons);
const reportReasonOptions = toOptions(reportReasons);

const pickValue = (v) => {
  if (v && v.target) return v.target.value;
  if (v && typeof v === 'object') return v.value ?? v.label ?? '';
  return v;
};

const specIcons = { sun: <SunIcon />, home: <HomeIcon /> };

function mapSubscriptionVisits(sub) {
  return (sub?.visits || []).map((v) => {
    const isDone = v.status === 'completed';
    const nextDt = v.nextVisitOn ? new Date(v.nextVisitOn) : null;
    const days = nextDt ? daysFromNow(nextDt) : 0;
    return {
      id: v.id,
      visitNo: Number(v.visitNo),
      status: isDone ? 'done' : v.status === 'scheduled' ? 'scheduled' : 'pending',
      rawStatus: v.status,
      by: v.scheduledBy === 'customer' ? 'client' : 'you',
      date: v.completedOn ? fmtDone(v.completedOn) : '',
      scheduledFor: v.scheduledOn ? `Scheduled: ${fmtScheduledUpper(v.scheduledOn)}` : '',
      notes: v.report?.summary || v.notes || v.description || '',
      reason: v.reason || '',
      nextLabel: nextDt ? fmtLong(nextDt) : '',
      nextIn: nextDt && days > 0 ? `Next Visit in ${days} Days.` : '',
      report: v.report || null,
      attachments: v.attachments || [],
    };
  });
}

/* ---------- Component ---------- */
export default function VendorAMCDetails({ project = {}, onBack, onOpenChat, onNeedHelp }) {
  const subscriptionId = project.subscriptionId || project.subscription?.id || project.id;
  const [sub, setSub] = useState(project.subscription || null);
  const [visits, setVisits] = useState(() => mapSubscriptionVisits(project.subscription));
  const [loading, setLoading] = useState(!project.subscription);

  // Visit details page: null | visit index
  const [viewVisit, setViewVisit] = useState(null);

  // Three dots dropdown
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Modals: null | 'schedule' | 'update' | 'report'
  const [stage, setStage] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');
  // Success: null | { title, text }
  const [success, setSuccess] = useState(null);

  // Schedule Visit form
  const [reason, setReason] = useState('');
  const [schedDate, setSchedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [desc, setDesc] = useState('');
  const [schedFiles, setSchedFiles] = useState([]);
  const schedInputRef = useRef(null);

  // Update Visit Status form
  const [nextDate, setNextDate] = useState('');
  const [notes, setNotes] = useState('');
  const [updFiles, setUpdFiles] = useState([]);
  const updInputRef = useRef(null);
  const datePickerRef = useRef(null);

  // Report form
  const [rReason, setRReason] = useState('');
  const [rDesc, setRDesc] = useState('');

  const loadSubscription = useCallback(async () => {
    if (!subscriptionId) return;
    try {
      setLoading(true);
      const detail = await getAmcSubscriptionDetail(subscriptionId);
      if (detail) {
        setSub(detail);
        setVisits(mapSubscriptionVisits(detail));
      }
    } catch (err) {
      console.error('Failed to load AMC subscription:', err);
    } finally {
      setLoading(false);
    }
  }, [subscriptionId]);

  useEffect(() => {
    loadSubscription();
  }, [loadSubscription]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const durationMonths = Number(sub?.durationMonths || 12);
  const monthly = Number(sub?.monthlyPrice ?? (sub?.totalCost ? Number(sub.totalCost) / durationMonths : 0));
  const totalCost = Number(sub?.totalCost ?? monthly * durationMonths);
  const visitsTotal = Number(sub?.totalVisits || visits.length || 0);
  const coverageLabel = Array.isArray(sub?.coverage) && sub.coverage.length
    ? sub.coverage.join(', ')
    : 'Standard Solar Maintenance';
  const siteName = sub?.siteName || project.siteName || project.title || 'Rooftop Solar';
  const amcCode = sub?.contractCode || project.contractCode || project.code || 'AMC';
  const customer = sub?.customer || project.customer || { name: 'Customer', since: 2024, avatar: '' };
  const attachments = sub?.attachments || [];

  const doneCount = visits.filter((v) => v.status === 'done').length;
  const scheduledIdx = visits.findIndex((v) => v.status === 'scheduled');
  const pendingIdx = visits.findIndex((v) => v.status === 'pending');
  const nextActiveIdx = scheduledIdx !== -1 ? scheduledIdx : pendingIdx;
  const nextNo = nextActiveIdx !== -1 ? visits[nextActiveIdx].visitNo : doneCount + 1;
  const allVisitsDone = visits.length > 0 && doneCount === visits.length;
  const isCompleted = sub?.status === 'expired' || allVisitsDone;
  const receivedPct = visitsTotal > 0 ? Math.round((doneCount / visitsTotal) * 100) : 0;

  const canSchedule = !!reason && pendingIdx !== -1;
  const canUpdate = (nextDate === '' || nextDate.length === 10) && nextActiveIdx !== -1;
  const canReport = !!rReason;

  /* ----- helpers ----- */
  const pickFiles = (e, setter) => {
    setter(Array.from(e.target.files).filter((f) => f.size <= MAX_FILE));
  };

  const closeModal = () => {
    setStage(null);
    setActionError('');
    setReason(''); setDesc(''); setSchedFiles([]);
    setNextDate(''); setNotes(''); setUpdFiles([]);
    setRReason(''); setRDesc('');
  };

  const openPrimary = () => {
    if (nextActiveIdx === -1) return;
    setActionError('');
    if (scheduledIdx !== -1) {
      setStage('update');
    } else {
      setStage('schedule');
    }
  };

  /* ----- submits ----- */
  const handleScheduleSubmit = async () => {
    if (!canSchedule || submitting) return;
    const targetVisit = visits[pendingIdx];
    if (!targetVisit) return;
    try {
      setSubmitting(true);
      setActionError('');
      const updated = await vendorScheduleAmcVisit(targetVisit.id, {
        scheduledOn: schedDate || undefined,
        reason,
        description: desc,
        files: schedFiles,
      });
      if (updated) {
        setSub(updated);
        setVisits(mapSubscriptionVisits(updated));
      }
      closeModal();
      setSuccess({ title: 'Visit Scheduled Successfully!', text: 'Your visit has been scheduled and customer notified.' });
    } catch (err) {
      setActionError(err.message || 'Failed to schedule visit');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVisitCompleted = async () => {
    if (!canUpdate || nextActiveIdx === -1 || submitting) return;
    const targetVisit = visits[nextActiveIdx];
    if (!targetVisit) return;
    try {
      setSubmitting(true);
      setActionError('');
      const updated = await vendorCompleteAmcVisit(targetVisit.id, {
        report: notes || 'Routine AMC service visit completed.',
        nextVisitDate: nextDate.length === 10 ? nextDate : undefined,
        files: updFiles,
      });
      if (updated) {
        setSub(updated);
        setVisits(mapSubscriptionVisits(updated));
      }
      closeModal();
      setSuccess({ title: `${ordinal(targetVisit.visitNo).toUpperCase()} VISIT COMPLETED!`, text: 'Service report generated and shared with customer.' });
    } catch (err) {
      setActionError(err.message || 'Failed to complete visit');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReportSubmit = async () => {
    if (!canReport || submitting) return;
    try {
      setSubmitting(true);
      await createSupportTicket(`AMC Report (${amcCode}): ${rReason}`, rDesc || rReason);
      closeModal();
      setSuccess({ title: 'Report Submitted', text: 'Our support team will review your report shortly.' });
    } catch (err) {
      setActionError(err.message || 'Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadReport = async (visit) => {
    try {
      await downloadAmcVisitReport(
        visit.id,
        visit.report?.originalName || `${amcCode}-Visit-${visit.visitNo}-Report.pdf`
      );
    } catch (err) {
      alert(err.message || 'Failed to download service report');
    }
  };

  const openAttachment = async (att) => {
    if (!att?.filePath) return;
    try {
      const url = await fetchAuthorizedFileUrl(getAmcFileUrl(att.filePath));
      window.open(url, '_blank', 'noopener');
    } catch (err) {
      alert(err.message || 'Unable to open attachment');
    }
  };

  /* ----- date field ----- */
  const handleNativeDate = (e) => {
    const [y, m, d] = e.target.value.split('-');
    if (y && m && d) setNextDate(`${d}/${m}/${y}`);
  };
  const openDatePicker = () => datePickerRef.current?.showPicker?.();

  /* ----- misc handlers ----- */
  const handleChat = () => {
    onOpenChat?.();
  };
  const handleViewVisit = (i) => setViewVisit(i);
  const handleReportProject = () => { setMenuOpen(false); setStage('report'); };
  const handleNeedHelp = () => { setMenuOpen(false); onNeedHelp?.(); };

  /* ----- reusable modal header ----- */
  const ModalHead = ({ title, sub: modalSub }) => (
    <div className="vpd-modal-head">
      <div>
        <h2 className="vpd-modal-title">{title}</h2>
        <p className="vpd-modal-sub">{modalSub}</p>
      </div>
      <button type="button" className="vpd-modal-close" onClick={closeModal}>
        <CloseIcon />
      </button>
    </div>
  );

  /* ----- reusable sections ----- */
  const paymentCard = () => (
    <section className="vpd-card">
      <div className="vpd-card-head">
        <span className="vpd-label">CONTRACT &amp; VISITS</span>
        <span className="vpd-pill green">{isCompleted ? 'COMPLETED' : String(sub?.status || 'ACTIVE').toUpperCase()}</span>
      </div>

      <div className="vpd-status-row">
        <div className="vpd-percent-box">
          <b className="vpd-percent">{doneCount}/{visitsTotal}</b>
          <span>Visits Done</span>
        </div>
        <div className="vpd-bar">
          <div className="vpd-bar-fill" style={{ width: `${receivedPct}%` }} />
        </div>
      </div>

      <div className="amc-amount">{fmt(monthly)}/mo</div>

      <div className="amc-chips">
        <span className="amc-chip">Full Payment ({durationMonths} mo) : <b>{fmt(totalCost)}</b></span>
        <span className="amc-chip">Total Visit Per Year: <b>{visitsTotal}</b></span>
        <span className="amc-chip">Coverage: <b>{coverageLabel}</b></span>
      </div>

      <div className="vpd-btn-row">
        {pendingIdx !== -1 && (
          <button type="button" className="vpd-gray-btn" onClick={() => setStage('schedule')}>
            <span className="vpd-btn-icon"><CalendarIcon /></span> Schedule Visit
          </button>
        )}
        <button type="button" className="vpd-gray-btn" onClick={handleChat}>
          <span className="vpd-btn-icon"><ChatIcon /></span> Chat
        </button>
      </div>
    </section>
  );

  const contractCard = () => (
    <section className="vpd-card">
      <span className="vpd-label">CONTRACT DURATION</span>
      <div className="amc-row">
        <span className="amc-icon-box"><CalendarIcon /></span>
        <div className="amc-row-text">
          <b>{durationMonths} Months</b>
          <span>{sub?.validity || '—'}</span>
        </div>
      </div>
    </section>
  );

  const docsCard = (attList) => (
    <section className="vpd-card">
      <span className="vpd-label">DOCUMENTS &amp; IMAGES ({attList.length})</span>
      {attList.length === 0 ? (
        <p style={{ fontSize: '13px', color: '#6b7280', margin: '8px 0 0' }}>No visit attachments uploaded yet.</p>
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
          {attList.map((att) => (
            <button
              key={att.id}
              type="button"
              className="amc-chip"
              style={{ cursor: 'pointer', border: '1px solid #d1d5db' }}
              onClick={() => openAttachment(att)}
            >
              📄 {att.originalName || 'Attachment'}
            </button>
          ))}
        </div>
      )}
    </section>
  );

  const postedByCard = () => (
    <section className="vpd-card">
      <span className="vpd-label">POSTED BY</span>
      <div className="vpd-customer">
        {customer.avatar ? (
          <img className="vpd-cust-avatar" src={customer.avatar} alt={customer.name} />
        ) : (
          <span className="vpd-cust-avatar">{(customer.name || 'C').charAt(0)}</span>
        )}
        <div className="vpd-cust-info">
          <b>{customer.name || 'Customer'}</b>
          <span>Member Since {customer.since || 2024}</span>
        </div>
      </div>
    </section>
  );

  const moreInfo = () => (
    <>
      <h2 className="amc-section-title">MORE INFORMATION</h2>

      <section className="vpd-card">
        <span className="vpd-label">LOCATION</span>
        <div className="amc-row">
          <span className="amc-icon-box"><PinIcon /></span>
          <div className="amc-row-text">
            <b>{[sub?.city, sub?.state].filter(Boolean).join(', ') || sub?.locationText || '—'}</b>
            <span>{sub?.locationText || 'Service Location'}</span>
          </div>
        </div>
      </section>

      <section className="vpd-card">
        <span className="vpd-label">SYSTEM SIZE</span>
        <div className="amc-row">
          <span className="amc-icon-box"><GridIcon /></span>
          <div className="amc-row-text">
            <b>{sub?.capacityKw ? `${sub.capacityKw} kWp System Capacity` : 'Solar System'}</b>
            <span>{sub?.propertyType ? `${sub.propertyType} setup` : 'Solar PV installation'}</span>
          </div>
        </div>
      </section>

      <section className="vpd-card">
        <span className="vpd-label">SPECIFICATION</span>
        <div className="amc-row">
          <span className="amc-icon-box">{specIcons.sun}</span>
          <div className="amc-row-text">
            <b>Solar Panels &amp; Inverter</b>
            <span>{coverageLabel}</span>
          </div>
        </div>
      </section>
    </>
  );

  if (loading && !sub) {
    return (
      <div className="vpd amc">
        <div className="vpd-head">
          <button type="button" className="vpd-back" onClick={onBack}><BackIcon /></button>
          <div className="vpd-head-text">
            <h1 className="vpd-title">Loading AMC Contract...</h1>
          </div>
        </div>
      </div>
    );
  }

  /* ============ Visit details page ============ */
  if (viewVisit !== null && visits[viewVisit]) {
    const v = visits[viewVisit];
    return (
      <div className="vpd amc">
        <div className="vpd-head">
          <button type="button" className="vpd-back" onClick={() => setViewVisit(null)}>
            <BackIcon />
          </button>
          <div className="vpd-head-text">
            <h1 className="vpd-title">{ordinal(v.visitNo)} Visit</h1>
            <p className="vpd-sub">{siteName} • {amcCode}</p>
          </div>
        </div>

        {paymentCard()}

        <section className="vpd-card">
          <span className="vpd-label">SERVICE REPORT &amp; NEXT VISIT</span>
          <div className="amc-row">
            <span className="amc-icon-box"><CalendarIcon /></span>
            <div className="amc-row-text">
              <b>{v.nextLabel || 'Next visit not scheduled yet'}</b>
              {v.nextIn && <span>{v.nextIn}</span>}
            </div>
          </div>
          {v.report && (
            <button
              type="button"
              className="vpd-primary-btn"
              style={{ marginTop: '12px' }}
              onClick={() => handleDownloadReport(v)}
            >
              <span className="vpd-btn-icon left"><DocIcon /></span>
              Download Service Report PDF
              <span className="vpd-btn-icon right"><ChevronRightIcon /></span>
            </button>
          )}
        </section>

        <section className="vpd-card">
          <span className="vpd-label">SHARED NOTES</span>
          <textarea
            className="amc-textarea amc-notes"
            readOnly
            value={v.notes}
            placeholder="No notes shared for this visit."
          />
        </section>

        {docsCard(v.attachments || [])}
        {postedByCard()}
        {contractCard()}
        {moreInfo()}
      </div>
    );
  }

  /* ============ Main AMC page ============ */
  return (
    <>
      <div className="vpd amc">
        {/* Header */}
        <div className="vpd-head">
          <button type="button" className="vpd-back" onClick={onBack}>
            <BackIcon />
          </button>
          <div className="vpd-head-text">
            <h1 className="vpd-title">Review AMC Details</h1>
            <p className="vpd-sub">{siteName} • {amcCode}</p>
          </div>

          <div className="vpd-menu-wrap" ref={menuRef}>
            <button type="button" className="vpd-more" onClick={() => setMenuOpen((o) => !o)}>
              <MoreIcon />
            </button>
            {menuOpen && (
              <div className="vpd-menu">
                <button type="button" className="vpd-menu-item" onClick={handleReportProject}>
                  <span className="vpd-menu-icon"><ShieldIcon /></span>
                  Report Project
                </button>
                <div className="vpd-menu-divider" />
                <button type="button" className="vpd-menu-item" onClick={handleNeedHelp}>
                  <span className="vpd-menu-icon"><HelpIcon /></span>
                  Need Help
                </button>
              </div>
            )}
          </div>
        </div>

        {paymentCard()}

        {/* Visit status */}
        <section className="vpd-card">
          <span className="vpd-label">VISIT STATUS</span>

          <ul className="vpd-ms-list">
            {visits.map((v, i) => {
              const done = v.status === 'done';
              return (
                <li key={v.id} className="vpd-ms">
                  <span className={`vpd-radio ${done ? 'done' : ''}`}>{done && <CheckIcon />}</span>
                  <div className="vpd-ms-info">
                    <b>{ordinal(v.visitNo).toUpperCase()} VISIT</b>
                    {done ? (
                      <span>
                        {v.date} •{' '}
                        <button type="button" className="vpd-receipt-link" onClick={() => handleViewVisit(i)}>
                          View Details / Report
                        </button>
                      </span>
                    ) : (
                      <span>
                        {v.scheduledFor || 'Yet to be scheduled'}
                        {v.reason ? ` (${v.reason})` : ''}
                      </span>
                    )}
                  </div>
                  {(done || v.status === 'scheduled') && (
                    <span className="amc-tag">{v.by === 'client' ? 'Client Scheduled' : 'You Scheduled'}</span>
                  )}
                </li>
              );
            })}
          </ul>

          {nextActiveIdx !== -1 && (
            <button type="button" className="vpd-primary-btn" onClick={openPrimary}>
              <span className="vpd-btn-icon left"><RefreshIcon /></span>
              {scheduledIdx !== -1 ? `Complete ${ordinal(nextNo)} Visit` : `Schedule Your ${ordinal(nextNo)} Visit`}
              <span className="vpd-btn-icon right"><ChevronRightIcon /></span>
            </button>
          )}
        </section>

        {contractCard()}
        {docsCard(attachments)}
        {postedByCard()}
        {moreInfo()}
      </div>

      {/* ============ Schedule Visit modal ============ */}
      {stage === 'schedule' && (
        <div className="vpd-overlay" onClick={closeModal}>
          <div className="vpd-modal amc-modal-narrow" onClick={(e) => e.stopPropagation()}>
            <ModalHead title="Schedule Visit" sub={`${siteName} • ${amcCode}`} />
            <div className="vpd-modal-body">
              <div className="amc-field">
                <label className="amc-field-label">Visit Reason</label>
                <CustomDropdown
                  value={reason}
                  onChange={(v) => setReason(pickValue(v))}
                  options={visitReasonOptions}
                  placeholder="Select"
                />
              </div>

              <div className="amc-field">
                <label className="amc-field-label">Scheduled Date</label>
                <input
                  type="date"
                  value={schedDate}
                  onChange={(e) => setSchedDate(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #d1d5db' }}
                />
              </div>

              <div className="amc-field">
                <label className="amc-field-label">Description</label>
                <textarea
                  className="amc-textarea"
                  placeholder="Explain us here..."
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                />
              </div>

              <div className="amc-field">
                <label className="amc-field-label">Upload Photo (if any)</label>
                <button type="button" className="vpd-upload" onClick={() => schedInputRef.current?.click()}>
                  <span className="vpd-upload-icon"><UploadIcon /></span>
                  <span className="vpd-upload-title">Tap to upload</span>
                  <span className="vpd-upload-hint">Supports PDF, JPG, PNG up to 10MB</span>
                  {schedFiles.length > 0 && (
                    <span className="vpd-upload-files">{schedFiles.map((f) => f.name).join(', ')}</span>
                  )}
                </button>
                <input ref={schedInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png" multiple hidden
                  onChange={(e) => pickFiles(e, setSchedFiles)} />
              </div>

              {actionError && <p style={{ color: '#dc2626', fontSize: '12px', margin: 0 }}>{actionError}</p>}

              <button type="button" className="vpd-primary-btn" disabled={!canSchedule || submitting} onClick={handleScheduleSubmit}>
                {submitting ? 'Scheduling...' : 'Submit'}
                <span className="vpd-btn-icon"><ArrowRightIcon /></span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============ Update Visit Status modal ============ */}
      {stage === 'update' && (
        <div className="vpd-overlay" onClick={closeModal}>
          <div className="vpd-modal amc-modal-narrow" onClick={(e) => e.stopPropagation()}>
            <ModalHead title="Update Status" sub={`${siteName} • ${amcCode}`} />
            <div className="vpd-modal-body">
              <div className="vpd-box">
                <div className="vpd-card-head">
                  <span className="vpd-box-label">CONTRACT STATUS</span>
                  <span className="vpd-pill green">{doneCount}/{visitsTotal} VISIT COMPLETED</span>
                </div>
                <div className="vpd-overview">
                  <span className="vpd-overview-icon"><SunIcon /></span>
                  <div className="vpd-overview-info">
                    <b>{siteName}</b>
                    <span>{project.meta || amcCode}</span>
                  </div>
                </div>
              </div>

              <div className="vpd-box">
                <span className="vpd-box-label">SCHEDULE YOUR NEXT VISIT (OPTIONAL)</span>
                <div className="vpd-amount amc-date">
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="DD/MM/YYYY"
                    value={nextDate}
                    onChange={(e) => setNextDate(maskDate(e.target.value))}
                  />
                  <button type="button" className="amc-date-btn" onClick={openDatePicker}>
                    <CalendarIcon />
                  </button>
                  <input ref={datePickerRef} className="amc-date-native" type="date" tabIndex={-1} onChange={handleNativeDate} />
                </div>
              </div>

              <div className="amc-field">
                <label className="amc-field-label">Upload Service Report / Photos (if any)</label>
                <button type="button" className="vpd-upload" onClick={() => updInputRef.current?.click()}>
                  <span className="vpd-upload-icon"><UploadIcon /></span>
                  <span className="vpd-upload-title">Tap to upload</span>
                  <span className="vpd-upload-hint">Supports PDF, JPG, PNG up to 10MB</span>
                  {updFiles.length > 0 && (
                    <span className="vpd-upload-files">{updFiles.map((f) => f.name).join(', ')}</span>
                  )}
                </button>
                <input ref={updInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png" multiple hidden
                  onChange={(e) => pickFiles(e, setUpdFiles)} />
              </div>

              <div className="vpd-box">
                <span className="vpd-box-label">SERVICE REPORT SUMMARY / NOTES</span>
                <textarea
                  className="amc-textarea"
                  placeholder="Describe inspection findings, cleaning done, inverter metrics..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              {actionError && <p style={{ color: '#dc2626', fontSize: '12px', margin: 0 }}>{actionError}</p>}

              <button type="button" className="vpd-primary-btn" disabled={!canUpdate || submitting} onClick={handleVisitCompleted}>
                {submitting ? 'Completing...' : `${ordinal(nextNo)} Visit Completed`}
                <span className="vpd-btn-icon"><ArrowRightIcon /></span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============ Report Project modal ============ */}
      {stage === 'report' && (
        <div className="vpd-overlay" onClick={closeModal}>
          <div className="vpd-modal amc-modal-narrow" onClick={(e) => e.stopPropagation()}>
            <ModalHead title="Report Project" sub={`${siteName} ${project.kwp || ''}`} />
            <div className="vpd-modal-body">
              <div className="amc-field">
                <label className="amc-field-label">Report Reason</label>
                <CustomDropdown
                  value={rReason}
                  onChange={(v) => setRReason(pickValue(v))}
                  options={reportReasonOptions}
                  placeholder="Select"
                />
              </div>

              <div className="amc-field">
                <label className="amc-field-label">Description</label>
                <textarea
                  className="amc-textarea"
                  placeholder="Explain us here..."
                  value={rDesc}
                  onChange={(e) => setRDesc(e.target.value)}
                />
              </div>

              {actionError && <p style={{ color: '#dc2626', fontSize: '12px', margin: 0 }}>{actionError}</p>}

              <button type="button" className="vpd-primary-btn" disabled={!canReport || submitting} onClick={handleReportSubmit}>
                {submitting ? 'Submitting...' : 'Submit'}
                <span className="vpd-btn-icon"><ArrowRightIcon /></span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============ Success screen ============ */}
      {success && (
        <div className="vpd-success">
          <div className="vpd-success-ring">
            <div className="vpd-success-ring-inner">
              <BigCheckIcon />
            </div>
          </div>
          <h2 className="vpd-success-title">{success.title}</h2>
          {success.text && <p className="vpd-success-text">{success.text}</p>}
          <button type="button" className="vpd-success-btn" onClick={() => setSuccess(null)}>
            Go Back to Contract
          </button>
        </div>
      )}
    </>
  );
}
