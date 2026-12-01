import React, { useState, useRef, useEffect } from 'react';
import CustomDropdown from '../../components/CustomDropdown'; // shared dropdown
import '../styles/VendorProjectDetails.css'; // shared vpd- styles (header, cards, modals, success)
import '../styles/VendorAMCDetails.css'; // amc- styles
import '../styles/VendorResponsive.css';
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

/* ---------- Data (API se aayega) ---------- */
const amcDefault = {
  code: 'AMC-2025-0042',
  monthly: 4000,
  termMonths: 12,
  visitsPerYear: 7,
  visitsTotal: 6, // "x/6 VISIT COMPLETED" pill
  paymentsReceived: 0,
  paymentsTotal: 6,
  coverage: 'AC, Deep Cleaning, Filters',
  contract: { months: '12 Months', range: 'June 1, 2025 - May 31, 2026' },
  location: { title: 'Cape Town, Western Cape', sub: 'Atlantic Seaboard Region' },
  size: { title: '3 kWp System Capacity', sub: 'Suitable for medium-sized homes' },
  specs: [
    { id: 1, icon: 'sun', title: 'Solar Panels', sub: 'Generate clean electricity from sunlight' },
    { id: 2, icon: 'home', title: 'Residential Property', sub: 'Single family household setup' },
  ],
};

const blankVisit = (n) => ({
  id: n, status: 'pending', by: 'you', date: '', scheduledFor: '',
  notes: '', nextLabel: '', nextIn: '',
});
const visitsDefault = [1, 2, 3, 4].map(blankVisit);

// Completed AMC: saari visits done (API se aayega)
const visitsCompleted = [
  { ...blankVisit(1), status: 'done', by: 'you', date: '12 Aug',
    notes: 'Worked upon Air system of new fitted collar system.',
    nextLabel: '23 September, 2026', nextIn: 'Next Visit in 15 Days.' },
  { ...blankVisit(2), status: 'done', by: 'client', date: '18 Aug', notes: 'Filters cleaned and coverage checked.' },
  { ...blankVisit(3), status: 'done', by: 'you', date: '26 Aug', notes: 'Deep cleaning of indoor unit completed.' },
  { ...blankVisit(4), status: 'done', by: 'client', date: '31 Aug', notes: 'Final inspection and service report shared.' },
];

// src khali ho to placeholder dikhega. type 'receipt' = pehla document
const docs = [{ id: 1, type: 'receipt', src: '' }, { id: 2, src: '' }, { id: 3, src: '' }];
const moreDocs = 4; // main page
const moreDocsVisit = 6; // visit details page

const customerDefault = { name: 'Akash Sangwan', since: 2018, avatar: '' };

const visitReasons = ['Routine Service', 'AC Not Cooling', 'Deep Cleaning', 'Filter Replacement', 'Other'];
const reportReasons = ['Incorrect Details', 'Suspicious Activity', 'Inappropriate Content', 'Other'];

const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MAX_FILE = 10 * 1024 * 1024; // 10MB

const fmt = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const ordinal = (n) => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
};
const fmtDone = (d) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
const fmtScheduled = (ddmmyyyy) => {
  const [d, m] = ddmmyyyy.split('/');
  const mi = Number(m) - 1;
  return MONTHS[mi] ? `${Number(d)} ${MONTHS[mi].toUpperCase()}` : ddmmyyyy;
};
const parseDate = (s) => {
  const [d, m, y] = s.split('/').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getDate() === d && dt.getMonth() === m - 1 ? dt : null;
};
const fmtLong = (dt) => `${dt.getDate()} ${MONTHS_LONG[dt.getMonth()]}, ${dt.getFullYear()}`;
const daysFromNow = (dt) => Math.ceil((dt - new Date()) / 86400000);
const maskDate = (v) => {
  const d = v.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
};

// CustomDropdown ko options { value, label } objects chahiye (plain strings pe text nahi dikhta)
const toOptions = (list) => list.map((r) => ({ value: r, label: r, name: r }));
const visitReasonOptions = toOptions(visitReasons);
const reportReasonOptions = toOptions(reportReasons);

// CustomDropdown onChange string, event ya option object de sakta hai - teeno handle
const pickValue = (v) => {
  if (v && v.target) return v.target.value;
  if (v && typeof v === 'object') return v.value ?? v.label ?? '';
  return v;
};

const specIcons = { sun: <SunIcon />, home: <HomeIcon /> };

/* ---------- Component ---------- */
export default function VendorAMCDetails({ project = {}, onBack }) {
  const amc = { ...amcDefault, ...(project.amc || {}) };
  const customer = project.customer || customerDefault;
  const siteName = project.siteName || 'Rooftop Solar';

  const [visits, setVisits] = useState(() =>
    project.status === 'completed' ? visitsCompleted : visitsDefault
  );
  // Visit details page: null | visit index
  const [viewVisit, setViewVisit] = useState(null);

  // Three dots dropdown
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Modals: null | 'schedule' | 'update' | 'report'
  const [stage, setStage] = useState(null);
  // Success: null | { title, text }
  const [success, setSuccess] = useState(null);

  // Schedule Visit form
  const [reason, setReason] = useState('');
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

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const doneCount = visits.filter((v) => v.status === 'done').length;
  const nextIdx = visits.findIndex((v) => v.status !== 'done'); // -1 = saari visits done
  const nextNo = nextIdx + 1;
  const allVisitsDone = nextIdx === -1;
  const isCompleted = project.status === 'completed' || allVisitsDone;
  const received = isCompleted ? amc.paymentsTotal : amc.paymentsReceived;
  const receivedPct = Math.round((received / amc.paymentsTotal) * 100);

  const canSchedule = !!reason;
  const canUpdate = nextDate === '' || nextDate.length === 10;
  const canReport = !!rReason;

  /* ----- helpers ----- */
  const pickFiles = (e, setter) => {
    setter(Array.from(e.target.files).filter((f) => f.size <= MAX_FILE));
  };

  const closeModal = () => {
    setStage(null);
    setReason(''); setDesc(''); setSchedFiles([]);
    setNextDate(''); setNotes(''); setUpdFiles([]);
    setRReason(''); setRDesc('');
  };

  const openPrimary = () => {
    if (nextIdx === -1) return;
    setStage(doneCount === 0 ? 'schedule' : 'update');
  };

  /* ----- submits ----- */
  const handleScheduleSubmit = () => {
    if (!canSchedule) return;
    // TODO: API - schedule visit (project.id, reason, desc, schedFiles)
    setVisits((vs) => vs.map((v, i) => (i === 0 ? { ...v, status: 'done', by: 'you', date: fmtDone(new Date()), notes: desc } : v)));
    closeModal();
    setSuccess({ title: 'Visit Schedule Successfully!', text: 'Your visit request has been successfully scheduled.' });
  };

  const handleVisitCompleted = () => {
    if (!canUpdate || nextIdx === -1) return;
    // TODO: API - complete visit (project.id, visit no, nextDate, notes, updFiles)
    const idx = nextIdx;
    const nd = nextDate.length === 10 ? parseDate(nextDate) : null;
    const days = nd ? daysFromNow(nd) : 0;
    setVisits((vs) =>
      vs.map((v, i) => {
        if (i === idx) {
          return {
            ...v,
            status: 'done',
            by: 'you',
            date: fmtDone(new Date()),
            scheduledFor: '',
            notes,
            nextLabel: nd ? fmtLong(nd) : '',
            nextIn: nd && days > 0 ? `Next Visit in ${days} Days.` : '',
          };
        }
        if (i === idx + 1 && nextDate.length === 10) return { ...v, scheduledFor: fmtScheduled(nextDate) };
        return v;
      })
    );
    closeModal();
    setSuccess({ title: `${ordinal(idx + 1).toUpperCase()} VISIT COMPLETED!`, text: '' });
  };

  const handleReportSubmit = () => {
    if (!canReport) return;
    // TODO: API - report project (project.id, rReason, rDesc)
    closeModal();
  };

  /* ----- date field ----- */
  const handleNativeDate = (e) => {
    const [y, m, d] = e.target.value.split('-');
    if (y && m && d) setNextDate(`${d}/${m}/${y}`);
  };
  const openDatePicker = () => datePickerRef.current?.showPicker?.();

  /* ----- misc handlers ----- */
  const handleUploadPhoto = () => { /* TODO: photo upload flow */ };
  const handleChat = () => { /* TODO: customer ke saath chat */ };
  const handleViewMore = () => { /* TODO: saare documents / images */ };
  const handleViewVisit = (i) => setViewVisit(i);
  const handleViewProjectDetails = () => { setMenuOpen(false); /* TODO: project details */ };
  const handleReportProject = () => { setMenuOpen(false); setStage('report'); };
  const handleNeedHelp = () => { setMenuOpen(false); /* TODO: Help & Support */ };

  /* ----- reusable modal header ----- */
  const ModalHead = ({ title, sub }) => (
    <div className="vpd-modal-head">
      <div>
        <h2 className="vpd-modal-title">{title}</h2>
        <p className="vpd-modal-sub">{sub}</p>
      </div>
      <button type="button" className="vpd-modal-close" onClick={closeModal}>
        <CloseIcon />
      </button>
    </div>
  );

  /* ----- reusable sections (main page + visit details page) ----- */
  const paymentCard = () => (
    <section className="vpd-card">
      <div className="vpd-card-head">
        <span className="vpd-label">PAYMENT STATUS</span>
        <span className="vpd-pill green">{isCompleted ? 'COMPLETED' : 'ACTIVE'}</span>
      </div>

      <div className="vpd-status-row">
        <div className="vpd-percent-box">
          <b className="vpd-percent">{received}/{amc.paymentsTotal}</b>
          <span>Received</span>
        </div>
        <div className="vpd-bar">
          <div className="vpd-bar-fill" style={{ width: `${receivedPct}%` }} />
        </div>
      </div>

      <div className="amc-amount">{fmt(amc.monthly)}/mo</div>

      <div className="amc-chips">
        <span className="amc-chip">Full Payment ({amc.termMonths} mo) : <b>{fmt(amc.monthly * amc.termMonths)}</b></span>
        <span className="amc-chip">Total Visit Per Year: <b>{amc.visitsPerYear}</b></span>
        <span className="amc-chip">Coverage: <b>{amc.coverage}</b></span>
      </div>

      <div className="vpd-btn-row">
        <button type="button" className="vpd-gray-btn" onClick={handleUploadPhoto}>
          <span className="vpd-btn-icon"><CameraIcon /></span> Upload Photo
        </button>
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
          <b>{amc.contract.months}</b>
          <span>{amc.contract.range}</span>
        </div>
      </div>
    </section>
  );

  const docsCard = (moreCount, showUpload) => (
    <section className="vpd-card">
      <span className="vpd-label">DOCUMENTS &amp; IMAGES</span>

      <div className="vpd-photos">
        {docs.map((p, i) => {
          if (p.src) return <img key={p.id} className="vpd-photo" src={p.src} alt="Document" />;
          if (p.type === 'receipt') {
            return (
              <span key={p.id} className="vpd-photo amc-receipt">
                <DocIcon />
              </span>
            );
          }
          return <span key={p.id} className={`vpd-photo placeholder v${i % 3}`} />;
        })}
        {moreCount > 0 && (
          <button type="button" className="vpd-photo more" onClick={handleViewMore}>
            <span className="vpd-more-icon"><DocIcon /></span>
            +{moreCount} More
          </button>
        )}
      </div>

      {showUpload && (
        <>
          <div className="vpd-divider" />
          <button type="button" className="vpd-gray-btn wide" onClick={handleUploadPhoto}>
            <span className="vpd-btn-icon"><CameraIcon /></span> Upload Photo
          </button>
        </>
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
          <span className="vpd-cust-avatar">{customer.name.charAt(0)}</span>
        )}
        <div className="vpd-cust-info">
          <b>{customer.name}</b>
          <span>Member Since {customer.since}</span>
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
            <b>{amc.location.title}</b>
            <span>{amc.location.sub}</span>
          </div>
        </div>
      </section>

      <section className="vpd-card">
        <span className="vpd-label">SYSTEM SIZE</span>
        <div className="amc-row">
          <span className="amc-icon-box"><GridIcon /></span>
          <div className="amc-row-text">
            <b>{amc.size.title}</b>
            <span>{amc.size.sub}</span>
          </div>
        </div>
      </section>

      <section className="vpd-card">
        <span className="vpd-label">SPECIFICATION</span>
        {amc.specs.map((sp) => (
          <div key={sp.id} className="amc-row">
            <span className="amc-icon-box">{specIcons[sp.icon] || <SunIcon />}</span>
            <div className="amc-row-text">
              <b>{sp.title}</b>
              <span>{sp.sub}</span>
            </div>
          </div>
        ))}
      </section>
    </>
  );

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
            <h1 className="vpd-title">{ordinal(viewVisit + 1)} Visit</h1>
            <p className="vpd-sub">{siteName} • {amc.code}</p>
          </div>
        </div>

        {paymentCard()}

        <section className="vpd-card">
          <span className="vpd-label">SCHEDULED NEXT VISIT DATE</span>
          <div className="amc-row">
            <span className="amc-icon-box"><CalendarIcon /></span>
            <div className="amc-row-text">
              <b>{v.nextLabel || 'Not scheduled'}</b>
              {v.nextIn && <span>{v.nextIn}</span>}
            </div>
          </div>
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

        {docsCard(moreDocsVisit, false)}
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
            <p className="vpd-sub">{siteName} • {amc.code}</p>
          </div>

          <div className="vpd-menu-wrap" ref={menuRef}>
            <button type="button" className="vpd-more" onClick={() => setMenuOpen((o) => !o)}>
              <MoreIcon />
            </button>
            {menuOpen && (
              <div className="vpd-menu">
                <button type="button" className="vpd-menu-item" onClick={handleViewProjectDetails}>
                  <span className="vpd-menu-icon"><DocIcon /></span>
                  View Project Details
                </button>
                <div className="vpd-menu-divider" />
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
                    <b>{ordinal(i + 1).toUpperCase()} VISIT</b>
                    {done ? (
                      <span>
                        {v.date} •{' '}
                        <button type="button" className="vpd-receipt-link" onClick={() => handleViewVisit(i)}>
                          View Details
                        </button>
                      </span>
                    ) : (
                      <span>{v.scheduledFor || 'Yet to be scheduled'}</span>
                    )}
                  </div>
                  {done && (
                    <span className="amc-tag">{v.by === 'client' ? 'Client Scheduled' : 'You Scheduled'}</span>
                  )}
                </li>
              );
            })}
          </ul>

          {nextIdx !== -1 && (
            <button type="button" className="vpd-primary-btn" onClick={openPrimary}>
              <span className="vpd-btn-icon left"><RefreshIcon /></span>
              {doneCount === 0 ? `Schedule Your ${ordinal(nextNo)} VISIT` : 'Update Visit Status'}
              <span className="vpd-btn-icon right"><ChevronRightIcon /></span>
            </button>
          )}
        </section>

        {contractCard()}
        {docsCard(moreDocs, !isCompleted)}
        {postedByCard()}
        {moreInfo()}
      </div>

      {/* ============ Schedule Visit modal ============ */}
      {stage === 'schedule' && (
        <div className="vpd-overlay" onClick={closeModal}>
          <div className="vpd-modal amc-modal-narrow" onClick={(e) => e.stopPropagation()}>
            <ModalHead title="Schedule Visit" sub={`${siteName} • ${amc.code}`} />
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

              <button type="button" className="vpd-primary-btn" disabled={!canSchedule} onClick={handleScheduleSubmit}>
                Submit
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
            <ModalHead title="Update Status" sub={`${siteName} • ${amc.code}`} />
            <div className="vpd-modal-body">
              {/* Project status */}
              <div className="vpd-box">
                <div className="vpd-card-head">
                  <span className="vpd-box-label">PROJECT STATUS</span>
                  <span className="vpd-pill green">{doneCount}/{amc.visitsTotal} VISIT COMPLETED</span>
                </div>
                <div className="vpd-overview">
                  <span className="vpd-overview-icon"><SunIcon /></span>
                  <div className="vpd-overview-info">
                    <b>{project.title || 'Solar Array - 10 kW'}</b>
                    <span>{project.meta || '5 kW • Residential • 12 Months'}</span>
                  </div>
                </div>
              </div>

              {/* Next visit date */}
              <div className="vpd-box">
                <span className="vpd-box-label">SCHEDULE YOUR NEXT VISIT</span>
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

              {/* Upload */}
              <div className="amc-field">
                <label className="amc-field-label">Upload Photo (if any)</label>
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

              {/* Notes */}
              <div className="vpd-box">
                <span className="vpd-box-label">ADDITIONAL NOTES</span>
                <textarea
                  className="amc-textarea"
                  placeholder="Add any specific notes. here about the visit..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <button type="button" className="vpd-primary-btn" disabled={!canUpdate} onClick={handleVisitCompleted}>
                {ordinal(nextNo)} Visit Completed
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
            <ModalHead title="Report Project" sub={`${siteName} ${project.kwp || '5kWp'}`} />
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

              <button type="button" className="vpd-primary-btn" disabled={!canReport} onClick={handleReportSubmit}>
                Submit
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
            Go Back to Project
          </button>
        </div>
      )}
    </>
  );
}