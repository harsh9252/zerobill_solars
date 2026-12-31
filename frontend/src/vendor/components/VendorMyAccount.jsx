import React, { useState, useRef, useEffect, useCallback } from 'react';
import BusinessEmployeesSection from './BusinessEmployeesSection.jsx';
import CustomDropdown from '../../components/CustomDropdown';
import { AuthImage } from '../../components/AuthImage.jsx';
import Spinner from '../../components/Spinner.jsx';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  getProfile,
  updateProfile,
  updateCompanyDetails,
  uploadKycDocument,
  deleteKycDocument,
  submitKyc,
  getBankAccounts,
  addBankAccount,
  editBankAccount,
  setPrimaryBankAccount,
  deleteBankAccount,
  getSavedOpportunities,
  unsaveOpportunity,
  getRevenue,
  getDisputes,
  resolveDispute as resolveDisputeApi,
  getDlpRequests,
  reviewDlpRequest,
  resolveDlpRequest,
  getReviews,
  updateLanguage,
  getSupportTickets,
  createSupportTicket,
  getUploadUrl,
  getServiceAreas,
  updateServiceAreas,
} from '../../api/vendor.js';
import { getPage } from '../../api/public.js';
import { listB2bRequirements, unsaveB2bRequirement } from '../../api/b2b.js';
import {
  getVendorPaymentSummary,
  confirmVendorSettlement,
  downloadInvoicePdf,
} from '../../api/payments.js';
import '../styles/VendorMyAccount.css';
import '../styles/VendorResponsive.css';
/* ---------- Icons (stroke paths, 24x24) ---------- */
const ICONS = {
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 20c0-3.3 3.6-5 8-5s8 1.7 8 5',
  building: 'M4 21V5l8-2v18M12 9h8v12M7 9h2M7 13h2M7 17h2M15 13h2M15 17h2',
  bookmark: 'M6 4h12v17l-6-4-6 4V4z',
  rupee: 'M12 21a9 9 0 100-18 9 9 0 000 18zM9 8h6M9 11h6M9.5 8c3.5 0 3.5 5 0 5H9l4 4',
  help: 'M12 21a9 9 0 100-18 9 9 0 000 18zM9.5 9.5a2.5 2.5 0 115 0c0 1.5-2.5 2-2.5 3.5M12 17h.01',
  bank: 'M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18',
  doc: 'M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z',
  star: 'M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.3L12 17.4l-5.6 3 1.1-6.3L3 9.7l6.2-.9L12 3z',
  globe: 'M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  crown: 'M4 17l-1-10 5 4 4-7 4 7 5-4-1 10zM4 20h16',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z',
  info: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v5M12 8h.01',
  logout: 'M9 4H5v16h4M16 8l4 4-4 4M20 12H9',
  chevron: 'M9 6l6 6-6 6',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  back: 'M19 12H5M11 6l-6 6 6 6',
  mail: 'M3 6h18v12H3zM3 7l9 7 9-7',
  pin: 'M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11zM12 12a2 2 0 100-4 2 2 0 000 4z',
  camera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 17a3.5 3.5 0 100-7 3.5 3.5 0 000 7z',
  upload: 'M12 16V5M7 10l5-5 5 5M5 19h14',
  image: 'M4 5h16v14H4zM8 10a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM4 17l5-5 4 4 3-3 4 4',
  plus: 'M12 5v14M5 12h14',
  sun: 'M12 16a4 4 0 100-8 4 4 0 000 8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2',
  clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2',
  battery: 'M3 8h15v8H3zM21 11v2M8 12h5',
  clip: 'M20 11l-8 8a5 5 0 01-7-7l8-8a3.5 3.5 0 015 5l-8 8a2 2 0 01-3-3l7-7',
  check: 'M5 12l5 5 9-10',
  wind: 'M12 12v9M12 12l-6-3M12 12l6-3M12 12V3',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  checkCircle: 'M12 21a9 9 0 100-18 9 9 0 000 18zM8 12l3 3 5-6',
  close: 'M6 6l12 12M18 6L6 18',
  send: 'M3 11l18-8-8 18-2-8-8-2zM11 13l10-10',
  chevronDown: 'M6 9l6 6 6-6',
  swap: 'M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4',
  wallet: 'M4 7h14a2 2 0 012 2v9a2 2 0 01-2 2H4zM4 7a2 2 0 012-2h10M16 13.5h.01',
  filter: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4',
  leaf: 'M5 19c0-8 5-14 14-14 0 9-6 14-14 14zM5 19l7-7',
  settings: 'M12 15a3 3 0 100-6 3 3 0 000 6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1',
};

const Icon = ({ name, filled = false }) => (
  <svg
    viewBox="0 0 24 24"
    fill={filled ? 'currentColor' : 'none'}
    stroke={filled ? 'none' : 'currentColor'}
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={ICONS[name]} />
  </svg>
);

/* ---------- Data (API se aayega) ---------- */
const ACCOUNT_ITEMS = [
  { key: 'edit-profile', label: 'Edit Profile', icon: 'user' },
  { key: 'company', label: 'Company Information', icon: 'building' },
  { key: 'service-areas', label: 'Service Area Management', icon: 'pin' },
  { key: 'saved-bids', label: 'Saved Bids', icon: 'bookmark' },
  { key: 'revenue', label: 'My Revenue', icon: 'rupee' },
  { key: 'disputes', label: 'Disputes', icon: 'help' },
  { key: 'bank', label: 'Manage Bank Accounts', icon: 'bank' },
  { key: 'kyc', label: 'KYC Documents', icon: 'doc' },
  { key: 'dlp', label: 'Defect Liability Period', icon: 'shield' },
  { key: 'reviews', label: 'My Reviews', icon: 'star' },
  { key: 'language', label: 'Language', icon: 'globe' },
  { key: 'support', label: 'Help & Support', icon: 'crown' },
];

const LEGAL_ITEMS = [
  { key: 'contact', label: 'Contact Us', icon: 'phone' },
  { key: 'terms', label: 'Terms & Conditions', icon: 'doc' },
  { key: 'about', label: 'About Us', icon: 'info' },
  { key: 'privacy', label: 'Privacy Policy', icon: 'shield' },
  { key: 'logout', label: 'Log Out', icon: 'logout' },
];

const SERVICES = [
  { key: 'rooftop', label: 'Rooftop solar', icon: 'sun' },
  { key: 'heater', label: 'Solar heater', icon: 'sun' },
  { key: 'wind', label: 'Wind Turbine', icon: 'wind' },
  { key: 'pump', label: 'Solar pump', icon: 'settings' },
  { key: 'battery', label: 'Battery energy storage', icon: 'battery' },
  { key: 'bos', label: 'BOS(balance of system)', icon: 'settings' },
];

/* ---------- Small shared pieces ---------- */
function PageShell({ title, subtitle, onBack, right, children }) {
  return (
    <section className="ma-card ma-page">
      <header className="ma-page-head">
        <button type="button" className="ma-back" onClick={onBack} aria-label="Back">
          <Icon name="back" />
        </button>
        <div className="ma-page-titles">
          <h2 className="ma-page-title">{title}</h2>
          {subtitle && <p className="ma-page-sub">{subtitle}</p>}
        </div>
        {right}
      </header>
      <div className="ma-page-body">{children}</div>
    </section>
  );
}

function Tabs({ tabs, active, onChange }) {
  return (
    <div className="ma-tabs">
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          className={`ma-tab ${active === t.key ? 'active' : ''}`}
          onClick={() => onChange(t.key)}
        >
          {t.label} ({t.count})
        </button>
      ))}
    </div>
  );
}

function SaveButton({ onClick, label = 'Save Changes', disabled = false }) {
  return (
    <button type="button" className="ma-primary-btn" onClick={onClick} disabled={disabled}>
      {label} <Icon name="arrow" />
    </button>
  );
}

/* ---------- Menu ---------- */
function MenuList({ title, items, onItem }) {
  return (
    <section className="ma-card">
      <h3 className="ma-section-title">{title}</h3>
      <ul className="ma-list">
        {items.map((it) => (
          <li key={it.key}>
            <button type="button" className="ma-row" onClick={() => onItem(it.key)}>
              <span className="ma-row-icon"><Icon name={it.icon} /></span>
              <span className="ma-row-label">{it.label}</span>
              <span className="ma-row-arrow"><Icon name="arrow" /></span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------- Edit Profile ---------- */
function EditProfile({ onBack, onSave, profileData, onProfileUpdated }) {
  const [avatar, setAvatar] = useState('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarErr, setAvatarErr] = useState(false);
  const [certPreview, setCertPreview] = useState('');
  const [certName, setCertName] = useState('');
  const [certFile, setCertFile] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [newPhotoFiles, setNewPhotoFiles] = useState([]);
  const [selected, setSelected] = useState([]);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });
  const avatarRef = useRef(null);
  const certRef = useRef(null);
  const photoRef = useRef(null);

  useEffect(() => {
    if (!profileData) return;
    setAvatar(profileData.logo_path ? getUploadUrl(profileData.logo_path) : '');
    setAvatarErr(false);
    setSelected(Array.isArray(profileData.servicesOffered) ? profileData.servicesOffered : []);

    if (Array.isArray(profileData.documents)) {
      const workPhotos = profileData.documents
        .filter((d) => ['project_image', 'work_photo'].includes(d.doc_type))
        .map((d) => getUploadUrl(d.file_path));
      setPhotos(workPhotos);

      const certDoc = profileData.documents.find((d) => d.doc_type === 'certification');
      if (certDoc) {
        setCertName(certDoc.original_name || certDoc.title || 'Certification');
        if (/\.(jpg|jpeg|png)$/i.test(certDoc.file_path || '')) {
          setCertPreview(getUploadUrl(certDoc.file_path));
        } else {
          setCertPreview('');
        }
      } else {
        setCertName('');
        setCertPreview('');
      }
    }
  }, [profileData]);

  const preview = (file) => (file ? URL.createObjectURL(file) : '');

  const toggleService = (key) =>
    setSelected((s) => (s.includes(key) ? s.filter((k) => k !== key) : [...s, key]));

  const handleSave = async () => {
    try {
      setSaving(true);
      setStatusMsg({ type: '', text: '' });

      if (avatarFile) {
        await uploadKycDocument(avatarFile, 'logo', 'Company Logo');
        setAvatarFile(null);
      }
      if (certFile) {
        await uploadKycDocument(certFile, 'certification', certFile.name);
        setCertFile(null);
      }
      for (const f of newPhotoFiles) {
        await uploadKycDocument(f, 'project_image', 'Previous Work');
      }
      setNewPhotoFiles([]);

      await updateProfile({
        about: profileData?.about || '',
        servicesOffered: selected,
        experienceYears: profileData?.experience_years || 0,
        projectsCompleted: profileData?.projects_completed || 0,
      });

      if (onProfileUpdated) await onProfileUpdated();
      if (onSave) onSave({ selected, avatar, cert: certPreview, photos });
      setStatusMsg({ type: 'success', text: 'Profile updated successfully!' });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message || 'Failed to update profile.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageShell title="Edit Profile" onBack={onBack}>
      {statusMsg.text && (
        <p className={statusMsg.type === 'error' ? 'ma-error' : 'ma-success-note'}>{statusMsg.text}</p>
      )}

      <div className="ma-avatar-wrap">
        <button type="button" className="ma-avatar" onClick={() => avatarRef.current.click()}>
          {avatar && !avatarErr ? (
            <AuthImage
              src={avatar}
              alt="Profile"
              onError={() => setAvatarErr(true)}
              fallback={(
                <span style={{ fontSize: '22px', fontWeight: 700, color: '#007E3E' }}>
                  {profileData?.initials || 'ZB'}
                </span>
              )}
            />
          ) : (
            <span style={{ fontSize: '22px', fontWeight: 700, color: '#007E3E' }}>
              {profileData?.initials || 'ZB'}
            </span>
          )}
          <span className="ma-avatar-cam"><Icon name="camera" /></span>
        </button>
        <input
          ref={avatarRef}
          type="file"
          accept="image/png,image/jpeg"
          hidden
          onChange={(e) => {
            const f = e.target.files[0];
            e.target.value = '';
            if (!f) return;
            if (f.size > MAX_FILE) {
              setStatusMsg({ type: 'error', text: 'Image must be 10MB or smaller.' });
              return;
            }
            setAvatarFile(f);
            setAvatarErr(false);
            setAvatar(preview(f));
          }}
        />
      </div>

      <label className="ma-label">Industry Certifications</label>
      <button type="button" className="ma-dropzone" onClick={() => certRef.current.click()}>
        {certPreview && <AuthImage src={certPreview} alt="Certificate" className="ma-dropzone-img" />}
        <span className="ma-dropzone-btn"><Icon name="upload" /></span>
        <span className="ma-dropzone-text">
          {certName ? `${certName} (Tap to replace)` : 'Supports PDF, JPG, PNG up to 10MB'}
        </span>
      </button>
      <input
        ref={certRef}
        type="file"
        accept=".pdf,image/png,image/jpeg"
        hidden
        onChange={(e) => {
          const f = e.target.files[0];
          e.target.value = '';
          if (!f) return;
          if (f.size > MAX_FILE) {
            setStatusMsg({ type: 'error', text: 'Certificate must be 10MB or smaller.' });
            return;
          }
          setCertFile(f);
          setCertName(f.name);
          setCertPreview(f.type.startsWith('image/') ? preview(f) : '');
        }}
      />

      <label className="ma-label">Previous Installations &amp; Work</label>
      <div className="ma-photos">
        {photos.map((p, i) => (
          <div key={i} className="ma-photo"><AuthImage src={p} alt={`Work ${i + 1}`} /></div>
        ))}
        {photos.length === 0 && (
          <div className="ma-photo ma-photo-empty"><Icon name="image" /></div>
        )}
        <button type="button" className="ma-photo ma-photo-add" onClick={() => photoRef.current.click()}>
          <Icon name="plus" />
          <span>Add Photo</span>
        </button>
        <input
          ref={photoRef}
          type="file"
          accept="image/png,image/jpeg"
          multiple
          hidden
          onChange={(e) => {
            const picked = Array.from(e.target.files).filter((f) => f.size <= MAX_FILE);
            e.target.value = '';
            if (picked.length === 0) return;
            setNewPhotoFiles((prev) => [...prev, ...picked]);
            setPhotos((p) => [...p, ...picked.map(preview)]);
          }}
        />
      </div>

      <label className="ma-label">Services Offered</label>
      <div className="ma-chips">
        {SERVICES.map((s) => (
          <button
            key={s.key}
            type="button"
            className={`ma-chip ${selected.includes(s.key) ? 'active' : ''}`}
            onClick={() => toggleService(s.key)}
          >
            <Icon name={s.icon} /> {s.label}
          </button>
        ))}
      </div>

      <SaveButton onClick={handleSave} label={saving ? 'Saving...' : 'Save Changes'} disabled={saving} />
    </PageShell>
  );
}

/* ---------- Company Information ---------- */
function CompanyInfo({ onBack, onSave, profileData, onProfileUpdated }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    mobile: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
  });
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    if (profileData) {
      setForm({
        name: profileData.company_name || '',
        email: profileData.business_email || '',
        mobile: profileData.phone || '',
        address: profileData.address || '',
        city: profileData.city || '',
        state: profileData.state || '',
        pincode: profileData.pincode || '',
      });
    }
  }, [profileData]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSave = async () => {
    try {
      setSaving(true);
      setStatusMsg({ type: '', text: '' });
      await updateCompanyDetails({
        companyName: form.name,
        businessEmail: form.email,
        address: form.address,
        city: form.city,
        state: form.state,
        pincode: form.pincode,
      });
      if (onProfileUpdated) await onProfileUpdated();
      if (onSave) onSave(form);
      setStatusMsg({ type: 'success', text: 'Company information updated successfully!' });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message || 'Failed to update company information.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageShell title="Company Information" onBack={onBack}>
      {statusMsg.text && (
        <p className={statusMsg.type === 'error' ? 'ma-error' : 'ma-success-note'}>{statusMsg.text}</p>
      )}

      <label className="ma-label">Company/Business Name</label>
      <div className="ma-input"><Icon name="user" /><input value={form.name} onChange={set('name')} /></div>

      <label className="ma-label">Business email</label>
      <div className="ma-input"><Icon name="mail" /><input type="email" value={form.email} onChange={set('email')} /></div>

      <label className="ma-label">Mobile Number</label>
      <div className="ma-input"><Icon name="phone" /><input type="tel" value={form.mobile} disabled /></div>

      <label className="ma-label">Business Address</label>
      <div className="ma-input">
        <Icon name="pin" />
        <input placeholder="Enter complete office/warehouse address" value={form.address} onChange={set('address')} />
      </div>

      <div className="ma-two-col">
        <div>
          <label className="ma-label">City</label>
          <div className="ma-input"><input placeholder="Enter city" value={form.city} onChange={set('city')} /></div>
        </div>
        <div>
          <label className="ma-label">State</label>
          <div className="ma-input"><input placeholder="Enter state" value={form.state} onChange={set('state')} /></div>
        </div>
      </div>

      <label className="ma-label">Pincode</label>
      <div className="ma-input">
        <input inputMode="numeric" maxLength={6} value={form.pincode} onChange={set('pincode')} />
      </div>

      <SaveButton onClick={handleSave} label={saving ? 'Saving...' : 'Save Changes'} disabled={saving} />
    </PageShell>
  );
}

/* ---------- Saved Bids ---------- */
function SavedBids({ onBack, onSubmitBid, onViewDetails }) {
  const [tab, setTab] = useState('opportunity');
  const [saved, setSaved] = useState({ opportunity: [], amc: [], b2b: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      getSavedOpportunities().catch(() => ({ opportunity: [], amc: [] })),
      listB2bRequirements({ scope: 'opportunities', limit: 100 }).catch(() => ({ items: [] })),
    ])
      .then(([b2cData, b2bData]) => {
        if (!active) return;
        const b2bList = (Array.isArray(b2bData) ? b2bData : b2bData?.items || [])
          .filter((r) => r.isSaved)
          .map((r) => ({
            ...r,
            when: r.when || r.timeAgo || 'Recently',
            meta: r.meta || `${r.totalQty || r.items?.[0]?.qty || 1} Unit • ${r.city || ''}`,
            bids: r.bids ?? r.bidsCount ?? 0,
            isB2b: true,
          }));
        setSaved({
          opportunity: b2cData?.opportunity || [],
          amc: b2cData?.amc || [],
          b2b: b2bList,
        });
      })
      .catch((err) => console.error('Failed to load saved opportunities:', err))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const unsave = async (id) => {
    try {
      if (tab === 'b2b') {
        await unsaveB2bRequirement(id);
        setSaved((prev) => ({ ...prev, b2b: prev.b2b.filter((item) => item.id !== id) }));
        return;
      }
      const data = await unsaveOpportunity(id);
      if (data) {
        setSaved((prev) => ({ ...prev, opportunity: data.opportunity || [], amc: data.amc || [] }));
      }
    } catch (err) {
      console.error('Failed to remove saved bid:', err);
    }
  };

  return (
    <PageShell title="Saved Bids" onBack={onBack}>
      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { key: 'opportunity', label: 'New Opportunity', count: saved.opportunity.length },
          { key: 'amc', label: 'New AMC', count: saved.amc.length },
          { key: 'b2b', label: 'B2B Marketplace', count: saved.b2b.length },
        ]}
      />

      {loading && <p className="ma-empty">Loading saved bids...</p>}
      {!loading && saved[tab].length === 0 && <p className="ma-empty">No saved bids yet.</p>}

      {saved[tab].map((b) => (
        <article key={b.id} className="ma-bid">
          <div className="ma-bid-top">
            <span className="ma-badge">NEW REQUEST</span>
            <span className="ma-time"><Icon name="clock" /> {b.when}</span>
          </div>
          <div className="ma-bid-main">
            <span className="ma-bid-icon"><Icon name="sun" /></span>
            <div className="ma-bid-text">
              <h4>{b.title}</h4>
              <p>{b.meta}</p>
            </div>
            <button type="button" className="ma-bookmark" onClick={() => unsave(b.id)} aria-label="Remove from saved">
              <Icon name="bookmark" filled />
            </button>
          </div>
          <div className="ma-bid-bids">
            <span className="ma-mini-avatars"><i /><i /></span>
            <span className="ma-bids-pill">+{b.bids} bids</span>
          </div>
          <div className="ma-bid-actions">
            <button type="button" className="ma-solid-btn" onClick={() => onSubmitBid && onSubmitBid(b)}>Submit Bid</button>
            <button type="button" className="ma-outline-btn" onClick={() => onViewDetails && onViewDetails(b)}>View Details</button>
          </div>
        </article>
      ))}
    </PageShell>
  );
}

/* ---------- Disputes list ---------- */
function Disputes({ disputes, onBack, onOpen }) {
  const [tab, setTab] = useState('open');
  const open = disputes.filter((d) => d.status === 'open');
  const closed = disputes.filter((d) => d.status === 'closed');
  const list = tab === 'open' ? open : closed;

  return (
    <PageShell title="Disputes" onBack={onBack}>
      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { key: 'open', label: 'Open', count: open.length },
          { key: 'closed', label: 'Closed', count: closed.length },
        ]}
      />
      {list.length === 0 && <p className="ma-empty">No {tab} disputes.</p>}
      <ul className="ma-dispute-list">
        {list.map((d) => (
          <li key={d.id}>
            <button type="button" className={`ma-dispute ${d.status}`} onClick={() => onOpen(d.id)}>
              <span className="ma-dispute-icon"><Icon name={d.icon} /></span>
              <span className="ma-dispute-text">
                <b>{d.title}</b>
                <small>{d.type} • Filed: {d.filed} • ID: {d.ref}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </PageShell>
  );
}

/* ---------- Dispute details ---------- */
function DisputeDetails({ dispute, onBack, onResolve, onNeedHelp }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const closed = dispute.status === 'closed';

  const steps = [
    { label: 'Dispute Filed', date: dispute.filed, done: true },
    { label: 'Under Review', date: dispute.reviewDate, done: closed },
    {
      label: 'Dispute Resolved',
      date: closed ? dispute.resolvedOn : `Expected to be resolved by ${dispute.expected}`,
      done: closed,
    },
  ];

  return (
    <PageShell
      title="Dispute Details"
      subtitle={`ID: ${dispute.dspId} • Filed: ${dispute.filed}`}
      onBack={onBack}
      right={
        <div className="ma-more">
          <button type="button" className="ma-more-btn" onClick={() => setMenuOpen((o) => !o)} aria-label="More">
            •••
          </button>
          {menuOpen && (
            <button
              type="button"
              className="ma-more-menu"
              onClick={() => { setMenuOpen(false); onNeedHelp && onNeedHelp(dispute); }}
            >
              <span className="ma-more-icon"><Icon name="help" /></span> Need Help
            </button>
          )}
        </div>
      }
    >
      <div className="ma-sub-card">
        <h3 className="ma-sub-title">Project Information</h3>
        <dl className="ma-info">
          <div><dt>Project Name</dt><dd>{dispute.project}</dd></div>
          <div><dt>Category</dt><dd>{dispute.category}</dd></div>
          <div><dt>Vendor</dt><dd className="ma-green">{dispute.vendor}</dd></div>
        </dl>
      </div>

      <div className="ma-sub-card">
        <h3 className="ma-sub-title">DISPUTE REASON</h3>
        <div className="ma-reason">
          <b>{dispute.reasonTitle}</b>
          <p>{dispute.reason}</p>
        </div>
      </div>

      <div className="ma-sub-card">
        <h3 className="ma-sub-title">EVIDENCE ATTACHED</h3>
        <div className="ma-evidence">
          {dispute.evidence.map((f) => (
            <div key={f.name} className="ma-file">
              <span className="ma-file-icon"><Icon name={f.icon} /></span>
              <span><b>{f.name}</b><small>{f.size}</small></span>
            </div>
          ))}
        </div>
      </div>

      <div className="ma-sub-card">
        <h3 className="ma-sub-title">RESOLUTION TIMELINE</h3>
        <ul className="ma-timeline">
          {steps.map((s) => (
            <li key={s.label}>
              <span className={`ma-step ${s.done ? 'done' : ''}`}>{s.done && <Icon name="check" />}</span>
              <span><b>{s.label}</b><small>{s.date}</small></span>
            </li>
          ))}
        </ul>
      </div>

      {!closed && (
        <button type="button" className="ma-primary-btn ma-resolve" onClick={() => onResolve(dispute.id)}>
          Resolve Dispute
        </button>
      )}
    </PageShell>
  );
}

/* =====================================================================
   Shared helpers
   ===================================================================== */
const MAX_FILE = 10 * 1024 * 1024; // 10MB

const todayLabel = () =>
  new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

const formatSize = (bytes) =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

// CustomDropdown ka adapter (VendorReviewOpportunity ke Select jaisa)
// options: string[] ya object[], onChange(value: string)
function Dropdown({ placeholder, options, value, onChange }) {
  const opts = options.map((o) =>
    typeof o === 'string' ? { value: o, label: o, name: o, text: o, title: o } : o
  );
  const handleChange = (v) => {
    if (v && v.target) onChange(v.target.value);
    else if (v && typeof v === 'object') onChange(v.value ?? v.label ?? '');
    else onChange(v);
  };
  return <CustomDropdown options={opts} value={value} onChange={handleChange} placeholder={placeholder} />;
}

function Modal({ onClose, children }) {
  return (
    <div className="ma-modal-overlay" onMouseDown={onClose}>
      <div className="ma-modal" role="dialog" aria-modal="true" onMouseDown={(e) => e.stopPropagation()}>
        <button type="button" className="ma-modal-close" onClick={onClose} aria-label="Close">
          <Icon name="close" />
        </button>
        {children}
      </div>
    </div>
  );
}

// items: [{ label, icon, onClick }]
function KebabMenu({ items, horizontal = false }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div className={`ma-kebab ${horizontal ? 'horizontal' : ''}`} ref={ref}>
      <button type="button" className="ma-kebab-btn" onClick={() => setOpen((o) => !o)} aria-label="More options">
        <span /><span /><span />
      </button>
      {open && (
        <div className="ma-kebab-menu">
          {items.map((it) => (
            <button
              key={it.label}
              type="button"
              className="ma-kebab-item"
              onClick={() => { setOpen(false); it.onClick && it.onClick(); }}
            >
              <span className="ma-kebab-icon"><Icon name={it.icon} /></span>
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Stars({ value, solid = false }) {
  return (
    <span className="ma-stars" aria-label={`${value} out of 5`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className={`ma-star ${i < value ? 'on' : 'off'}`}>
          <Icon name="star" filled={i < value || solid} />
        </span>
      ))}
    </span>
  );
}

// Generic "details" screen (Service Request Details etc.)
// steps: [{ label, date, state: 'done' | 'active' | 'todo' }]
function DetailsPage({
  title, subtitle, onBack, menuItems, project,
  reasonHeading, reasonTitle, reason, evidence, steps, footer,
}) {
  return (
    <PageShell
      title={title}
      subtitle={subtitle}
      onBack={onBack}
      right={menuItems && menuItems.length ? <KebabMenu items={menuItems} horizontal /> : null}
    >
      <div className="ma-sub-card">
        <h3 className="ma-sub-title">Project Information</h3>
        <dl className="ma-info">
          <div><dt>Project Name</dt><dd>{project.name}</dd></div>
          <div><dt>Category</dt><dd>{project.category}</dd></div>
          <div><dt>Vendor</dt><dd className="ma-green">{project.vendor}</dd></div>
        </dl>
      </div>

      <div className="ma-sub-card">
        <h3 className="ma-sub-title">{reasonHeading}</h3>
        <div className="ma-reason">
          <b>{reasonTitle}</b>
          <p>{reason}</p>
        </div>
      </div>

      <div className="ma-sub-card">
        <h3 className="ma-sub-title">EVIDENCE ATTACHED</h3>
        <div className="ma-evidence">
          {evidence.map((f) => (
            <div key={f.name} className="ma-file">
              <span className="ma-file-icon"><Icon name={f.icon} /></span>
              <span><b>{f.name}</b><small>{f.size}</small></span>
            </div>
          ))}
        </div>
      </div>

      <div className="ma-sub-card">
        <h3 className="ma-sub-title">RESOLUTION TIMELINE</h3>
        <ul className="ma-timeline">
          {steps.map((s) => (
            <li key={s.label}>
              <span className={`ma-step ${s.state}`}>{s.state === 'done' && <Icon name="check" />}</span>
              <span><b>{s.label}</b><small>{s.date}</small></span>
            </li>
          ))}
        </ul>
      </div>

      {footer}
    </PageShell>
  );
}

/* =====================================================================
   Manage Bank Accounts
   ===================================================================== */
const maskAccount = (n) => {
  if (!n) return '';
  if (n.includes('*') || n.includes('X')) return n;
  if (n.length <= 4) return n;
  return n.slice(0, 4) + 'X'.repeat(Math.max(n.length - 8, 4)) + n.slice(-4);
};

const mapBankRow = (r) => ({
  id: r.id,
  number: r.account_number || '',
  holder: r.account_holder || '',
  ifsc: r.ifsc || '',
  bank: r.bank_name || '',
  primary: Boolean(r.is_primary),
});

function BankForm({ mode, initial, onBack, onSubmit, saving, error }) {
  const isMaskedInitial = Boolean(initial?.number && (initial.number.includes('*') || initial.number.includes('X')));
  const [form, setForm] = useState(
    initial
      ? {
          number: isMaskedInitial ? '' : initial.number,
          ifsc: initial.ifsc || '',
          bank: initial.bank || '',
          holder: initial.holder || '',
        }
      : { number: '', ifsc: '', bank: '', holder: '' }
  );
  const set = (k, fn) => (e) =>
    setForm((f) => ({ ...f, [k]: fn ? fn(e.target.value) : e.target.value }));

  const baseValid = ['ifsc', 'bank', 'holder'].every((k) => form[k].trim());
  const numberValid = mode === 'add' ? /^[0-9]{9,18}$/.test(form.number) : (!form.number || /^[0-9]{9,18}$/.test(form.number));
  const valid = baseValid && numberValid;
  const dirty =
    mode === 'add' ||
    Boolean(form.number) ||
    form.ifsc !== initial.ifsc ||
    form.bank !== initial.bank ||
    form.holder !== initial.holder;

  return (
    <PageShell title={mode === 'add' ? 'Add New Account' : 'Edit Account Details'} onBack={onBack}>
      {error && <p className="ma-error">{error}</p>}

      <label className="ma-label">Bank Account Number</label>
      <div className="ma-input">
        <input
          inputMode="numeric"
          maxLength={18}
          placeholder={mode === 'edit' && initial?.number ? `${initial.number} (leave blank to keep)` : 'e.g. 78787887878787878'}
          value={form.number}
          onChange={set('number', (v) => v.replace(/\D/g, ''))}
        />
      </div>

      <div className="ma-two-col">
        <div>
          <label className="ma-label">IFSC Code</label>
          <div className="ma-input">
            <input
              maxLength={11}
              placeholder="e.g. ICIC0001234"
              value={form.ifsc}
              onChange={set('ifsc', (v) => v.toUpperCase())}
            />
          </div>
        </div>
        <div>
          <label className="ma-label">Bank Name</label>
          <div className="ma-input">
            <input placeholder="e.g. ICICI" value={form.bank} onChange={set('bank')} />
          </div>
        </div>
      </div>

      <label className="ma-label">Bank Account Holder Name</label>
      <div className="ma-input">
        <input placeholder="e.g. Ram Kapoor" value={form.holder} onChange={set('holder')} />
      </div>

      <button
        type="button"
        className="ma-primary-btn"
        disabled={saving || !(valid && dirty)}
        onClick={() => onSubmit(form)}
      >
        {saving ? 'Saving...' : (mode === 'add' ? 'Submit Details' : 'Save Changes')}
      </button>
    </PageShell>
  );
}

function BankAccounts({ onBack, onChange, onProfileUpdated }) {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [view, setView] = useState('list'); // list | add | edit
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  useEffect(() => {
    let active = true;
    getBankAccounts()
      .then((data) => {
        if (active && data?.accounts) {
          setAccounts(data.accounts.map(mapBankRow));
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load bank accounts.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const commitFromResponse = async (list) => {
    const mapped = (list || []).map(mapBankRow);
    setAccounts(mapped);
    if (onChange) onChange(mapped);
    if (onProfileUpdated) await onProfileUpdated();
  };

  const handleSetPrimary = async (id) => {
    try {
      setError('');
      const data = await setPrimaryBankAccount(id);
      await commitFromResponse(data.accounts);
    } catch (err) {
      setError(err.message || 'Failed to set primary account.');
    }
  };

  const confirmDelete = async () => {
    try {
      setError('');
      const data = await deleteBankAccount(toDelete);
      await commitFromResponse(data.accounts);
      setToDelete(null);
    } catch (err) {
      setError(err.message || 'Failed to delete bank account.');
    }
  };

  const handleAdd = async (form) => {
    try {
      setSaving(true);
      setError('');
      const data = await addBankAccount({
        accountNumber: form.number,
        accountHolder: form.holder,
        ifsc: form.ifsc,
        bankName: form.bank,
      });
      await commitFromResponse(data.accounts);
      setView('list');
    } catch (err) {
      setError(err.message || 'Failed to add bank account.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async (form) => {
    try {
      setSaving(true);
      setError('');
      const payload = {
        accountHolder: form.holder,
        ifsc: form.ifsc,
        bankName: form.bank,
      };
      if (form.number) payload.accountNumber = form.number;
      const data = await editBankAccount(editing.id, payload);
      await commitFromResponse(data.accounts);
      setView('list');
    } catch (err) {
      setError(err.message || 'Failed to update bank account.');
    } finally {
      setSaving(false);
    }
  };

  if (view === 'add')
    return (
      <BankForm
        mode="add"
        onBack={() => { setError(''); setView('list'); }}
        onSubmit={handleAdd}
        saving={saving}
        error={error}
      />
    );

  if (view === 'edit' && editing)
    return (
      <BankForm
        mode="edit"
        initial={editing}
        onBack={() => { setError(''); setView('list'); }}
        onSubmit={handleEdit}
        saving={saving}
        error={error}
      />
    );

  return (
    <PageShell title="Manage Bank Accounts" onBack={onBack}>
      {error && <p className="ma-error">{error}</p>}
      {loading && <p className="ma-empty">Loading bank accounts...</p>}
      {!loading && accounts.length === 0 && <p className="ma-empty">No bank accounts added yet.</p>}

      <ul className="ma-bank-list">
        {accounts.map((a) => (
          <li key={a.id} className="ma-bank">
            <span className="ma-bank-icon"><Icon name="bank" /></span>
            <div className="ma-bank-text">
              <b className="ma-bank-num">{maskAccount(a.number)}</b>
              <span className="ma-bank-sub">
                {a.holder}{a.bank ? ` • ${a.bank}` : ''}
                {a.primary && <span className="ma-badge">PRIMARY</span>}
              </span>
            </div>
            <KebabMenu
              items={[
                { label: 'Set As Primary', icon: 'checkCircle', onClick: () => handleSetPrimary(a.id) },
                { label: 'Edit Details', icon: 'edit', onClick: () => { setEditing(a); setError(''); setView('edit'); } },
                { label: 'Delete Account', icon: 'trash', onClick: () => setToDelete(a.id) },
              ]}
            />
          </li>
        ))}
      </ul>

      <button type="button" className="ma-primary-btn" onClick={() => { setError(''); setView('add'); }}>
        <Icon name="plus" /> Add New Account
      </button>

      {toDelete && (
        <Modal onClose={() => setToDelete(null)}>
          <div className="ma-confirm">
            <span className="ma-confirm-icon"><Icon name="trash" /></span>
            <h3>Are you sure you want to delete your bank account?</h3>
            <p>Deleted account details can't be restored. Take your decision wisely.</p>
          </div>
          <div className="ma-modal-actions">
            <button type="button" className="ma-outline-btn" onClick={() => setToDelete(null)}>No</button>
            <button type="button" className="ma-solid-btn" onClick={confirmDelete}>Yes, Delete</button>
          </div>
        </Modal>
      )}
    </PageShell>
  );
}

/* =====================================================================
   KYC Documents
   ===================================================================== */
function DocBlock({ label, file, onChange, onRemove }) {
  const ref = useRef(null);
  const [error, setError] = useState('');

  const handlePick = (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > MAX_FILE) {
      setError('File must be 10MB or smaller.');
      return;
    }
    setError('');
    onChange({ name: f.name, size: f.size, file: f, status: 'ready' });
  };

  const input = (
    <input ref={ref} type="file" accept=".pdf,image/png,image/jpeg" hidden onChange={handlePick} />
  );

  if (file) {
    const badgeLabel = (file.status || 'READY').toUpperCase();
    return (
      <div className="ma-doc-card">
        <div className="ma-doc-head">
          <span>{label}</span>
          <span className="ma-badge">{badgeLabel}</span>
        </div>
        <div className="ma-doc-file">
          <span className="ma-doc-file-icon"><Icon name="doc" /></span>
          <span className="ma-doc-file-text">
            <b>{file.name}</b>
            <small>
              {file.size ? `${formatSize(file.size)} · ` : ''}
              {file.file ? 'Ready to upload' : 'Uploaded'}
            </small>
            {file.remarks && (
              <small style={{ color: '#b45309', display: 'block', marginTop: '2px' }}>
                Remark: {file.remarks}
              </small>
            )}
          </span>
          <button
            type="button"
            className="ma-doc-remove"
            onClick={() => (onRemove ? onRemove(file) : onChange(null))}
            aria-label="Remove file"
          >
            <Icon name="trash" />
          </button>
        </div>
        {input}
      </div>
    );
  }

  return (
    <>
      <label className="ma-label">{label}</label>
      <button type="button" className="ma-dropzone" onClick={() => ref.current.click()}>
        <span className="ma-dropzone-btn"><Icon name="upload" /></span>
        <span className="ma-dropzone-text">Supports PDF, JPG, PNG up to 10MB</span>
      </button>
      {error && <p className="ma-error">{error}</p>}
      {input}
    </>
  );
}

function KycDocuments({ onBack, onSave, profileData, onProfileUpdated }) {
  const [docs, setDocs] = useState({ gst: null, pan: null });
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    if (profileData && Array.isArray(profileData.documents)) {
      const gstDoc = profileData.documents.find((d) => d.doc_type === 'gst');
      const panDoc = profileData.documents.find((d) => d.doc_type === 'pan');

      setDocs({
        gst: gstDoc
          ? {
              id: gstDoc.id,
              name: gstDoc.original_name || 'GST Certificate',
              size: gstDoc.size_bytes || 0,
              url: getUploadUrl(gstDoc.file_path),
              status: gstDoc.review_status || 'pending',
              remarks: gstDoc.review_remarks || '',
            }
          : null,
        pan: panDoc
          ? {
              id: panDoc.id,
              name: panDoc.original_name || 'Company PAN Card',
              size: panDoc.size_bytes || 0,
              url: getUploadUrl(panDoc.file_path),
              status: panDoc.review_status || 'pending',
              remarks: panDoc.review_remarks || '',
            }
          : null,
      });
    }
  }, [profileData]);

  const setDoc = (k) => (file) => {
    setStatusMsg({ type: '', text: '' });
    setDocs((d) => ({ ...d, [k]: file }));
  };

  const handleRemove = (k) => async (docObj) => {
    setStatusMsg({ type: '', text: '' });
    if (docObj?.id && !docObj?.file) {
      try {
        await deleteKycDocument(docObj.id);
        setDocs((d) => ({ ...d, [k]: null }));
        if (onProfileUpdated) await onProfileUpdated();
      } catch (err) {
        setStatusMsg({ type: 'error', text: err.message || 'Cannot remove submitted KYC document.' });
      }
    } else {
      setDocs((d) => ({ ...d, [k]: null }));
    }
  };

  const canResubmit = ['draft', 'correction_requested', 'rejected'].includes(profileData?.kyc_status);

  const handleSave = async (andSubmit = false) => {
    try {
      setSaving(true);
      setStatusMsg({ type: '', text: '' });
      if (docs.gst?.file) {
        await uploadKycDocument(docs.gst.file, 'gst', 'GST Registration Certificate');
      }
      if (docs.pan?.file) {
        await uploadKycDocument(docs.pan.file, 'pan', 'Company Pan Card');
      }
      if (andSubmit) {
        await submitKyc();
      }
      if (onProfileUpdated) await onProfileUpdated();
      if (onSave) onSave(docs);
      setStatusMsg({
        type: 'success',
        text: andSubmit ? 'KYC submitted for review!' : 'KYC documents saved successfully!',
      });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message || 'Failed to save KYC documents.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageShell title="KYC Documents" onBack={onBack}>
      {statusMsg.text && (
        <p className={statusMsg.type === 'error' ? 'ma-error' : 'ma-success-note'}>{statusMsg.text}</p>
      )}
      <DocBlock label="GST Registration Certificate" file={docs.gst} onChange={setDoc('gst')} onRemove={handleRemove('gst')} />
      <DocBlock label="Company Pan Card" file={docs.pan} onChange={setDoc('pan')} onRemove={handleRemove('pan')} />
      <SaveButton onClick={() => handleSave(false)} label={saving ? 'Saving...' : 'Save Changes'} disabled={saving} />
      {canResubmit && (
        <button
          type="button"
          className="ma-outline-btn"
          style={{ width: '100%', marginTop: '6px' }}
          onClick={() => handleSave(true)}
          disabled={saving}
        >
          {profileData?.kyc_status === 'draft' ? 'Submit KYC for Review' : 'Resubmit KYC for Review'}
        </button>
      )}
    </PageShell>
  );
}

/* =====================================================================
   Language
   ===================================================================== */
const LANGUAGES = [
  { code: 'en', name: 'English', native: 'English' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी' },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்' },
  { code: 'ml', name: 'Malayalam', native: 'മലയാളം' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা' },
  { code: 'mr', name: 'Marathi', native: 'मराठी' },
  { code: 'ur', name: 'Urdu', native: 'اردو' },
];

function LanguageSelect({ onBack, onContinue, profileData, onProfileUpdated }) {
  const { currentLanguage, changeLanguage } = useLanguage();
  const [selected, setSelected] = useState(profileData?.language || currentLanguage || 'en');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profileData?.language) {
      setSelected(profileData.language);
    }
  }, [profileData?.language]);

  const handleContinue = async () => {
    try {
      setSaving(true);
      await updateLanguage(selected);
      changeLanguage(selected);
      if (onProfileUpdated) await onProfileUpdated();
      if (onContinue) onContinue(selected);
      else onBack();
    } catch (err) {
      console.error('Failed to update language:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageShell title="Language" onBack={onBack}>
      <div className="ma-lang-list" role="radiogroup" aria-label="Language">
        {LANGUAGES.map((l) => (
          <label key={l.code} className="ma-lang">
            <span className="ma-lang-text">
              <b>{l.name}</b>
              <small>{l.native}</small>
            </span>
            <input
              type="radio"
              name="ma-language"
              checked={selected === l.code}
              onChange={() => setSelected(l.code)}
            />
          </label>
        ))}
      </div>
      <SaveButton label={saving ? 'Saving...' : 'Continue'} onClick={handleContinue} disabled={saving} />
    </PageShell>
  );
}

/* =====================================================================
   My Reviews
   ===================================================================== */
const EMPTY_BREAKDOWN = [
  { stars: 5, count: '00' },
  { stars: 4, count: '00' },
  { stars: 3, count: '00' },
  { stars: 2, count: '00' },
  { stars: 1, count: '00' },
];

function MyReviews({ onBack }) {
  const [breakdown, setBreakdown] = useState(EMPTY_BREAKDOWN);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getReviews()
      .then((data) => {
        if (!active || !data) return;
        if (Array.isArray(data.breakdown)) setBreakdown(data.breakdown);
        if (Array.isArray(data.reviews)) setReviews(data.reviews);
      })
      .catch((err) => console.error('Failed to load reviews:', err))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <PageShell title="My Reviews" onBack={onBack}>
      <div className="ma-rating-card">
        <p className="ma-rating-title">Our Reviews</p>
        {breakdown.map((r) => (
          <div key={r.stars} className="ma-rating-row">
            <b className="ma-rating-num">{r.stars}</b>
            <Stars value={r.stars} solid />
            <span className="ma-rating-count">{r.count}</span>
          </div>
        ))}
      </div>

      <h3 className="ma-all-title">ALL REVIEWS</h3>
      {loading && <p className="ma-empty">Loading reviews...</p>}
      {!loading && reviews.length === 0 && <p className="ma-empty">No reviews yet.</p>}
      {reviews.map((r) => (
        <article key={r.id} className="ma-review">
          <div className="ma-review-top">
            <span className="ma-review-avatar">{r.initials}</span>
            <div>
              <b className="ma-review-name">{r.name}</b>
              <small className="ma-review-project">{r.project}</small>
            </div>
          </div>
          <p className="ma-review-text">{r.text}</p>
          <Stars value={r.rating} />
        </article>
      ))}
    </PageShell>
  );
}

/* =====================================================================
   DLP (Defect Liability Period) requests
   ===================================================================== */
const DLP_BADGE = {
  new: { label: 'NEW REQUEST', cls: '' },
  progress: { label: 'UNDER REVIEW', cls: 'ma-badge-pending' },
  resolved: { label: 'RESOLVED', cls: 'ma-badge-won' },
};

const buildDlpSteps = (r) => [
  { label: 'Request Raised', date: r.filed, state: 'done' },
  {
    label: 'Under Review',
    date: r.reviewDate,
    state: r.status === 'new' ? 'todo' : 'done',
  },
  {
    label: 'Request Resolved',
    date: r.status === 'resolved' ? r.resolvedOn : `Expected to be resolved by ${r.expected}`,
    state: r.status === 'resolved' ? 'done' : 'todo',
  },
];

function DlpRequests({ onBack, onGoHome, onViewProject, onNeedHelp }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('new');
  const [activeId, setActiveId] = useState(null);
  const [resolving, setResolving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [files, setFiles] = useState([]);
  const [note, setNote] = useState('');
  const fileRef = useRef(null);

  const loadDlp = useCallback(async () => {
    try {
      const data = await getDlpRequests();
      setList(data?.requests || []);
    } catch (err) {
      console.error('Failed to load DLP requests:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDlp();
  }, [loadDlp]);

  const count = (s) => list.filter((r) => r.status === s).length;
  const active = list.find((r) => r.id === activeId);

  const closeResolve = () => {
    setResolving(false);
    setFiles([]);
    setNote('');
  };

  const handleMarkReviewed = async (id) => {
    try {
      await reviewDlpRequest(id);
      await loadDlp();
    } catch (err) {
      console.error('Failed to mark DLP request reviewed:', err);
    }
  };

  const confirmResolve = async () => {
    try {
      setSubmitting(true);
      await resolveDlpRequest(activeId, files, note);
      await loadDlp();
      closeResolve();
      setSuccess(true);
    } catch (err) {
      console.error('Failed to resolve DLP request:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoHome = () => {
    setSuccess(false);
    setActiveId(null);
    setTab('resolved');
    if (onGoHome) onGoHome();
  };

  const pickFiles = (e) => {
    const picked = Array.from(e.target.files).filter((f) => f.size <= MAX_FILE);
    e.target.value = '';
    setFiles((prev) => [...prev, ...picked]);
  };

  let content;

  if (active) {
    let footer = null;
    if (active.status === 'new')
      footer = (
        <button type="button" className="ma-primary-btn ma-resolve" onClick={() => handleMarkReviewed(active.id)}>
          Request Reviewed
        </button>
      );
    if (active.status === 'progress')
      footer = (
        <button type="button" className="ma-primary-btn ma-resolve" onClick={() => setResolving(true)}>
          Resolve DLP
        </button>
      );

    content = (
      <>
        <DetailsPage
          title="Service Request Details"
          subtitle={`ID: ${active.dspId} • Filed: ${active.filed}`}
          onBack={() => setActiveId(null)}
          menuItems={[
            { label: 'View Project Details', icon: 'doc', onClick: () => onViewProject && onViewProject(active) },
            { label: 'Need Help', icon: 'help', onClick: () => onNeedHelp && onNeedHelp(active) },
          ]}
          project={{ name: active.project, category: active.category, vendor: active.vendor }}
          reasonHeading="SERVICE REQUEST REASON"
          reasonTitle={active.reasonTitle}
          reason={active.reason}
          evidence={active.evidence || []}
          steps={buildDlpSteps(active)}
          footer={footer}
        />

        {resolving && (
          <Modal onClose={closeResolve}>
            <h3 className="ma-modal-title">Ready to Submit Approval?</h3>
            <p className="ma-modal-sub">Please confirm the project is ready for customer inspection.</p>

            <label className="ma-label ma-upper">SHARE DOCUMENTS &amp; IMAGES</label>
            <button type="button" className="ma-upload-zone" onClick={() => fileRef.current.click()}>
              <span className="ma-upload-icon"><Icon name="upload" /></span>
              <b>Tap to upload</b>
              <small>Supports PDF, JPG, PNG up to 10MB</small>
            </button>
            <input ref={fileRef} type="file" accept=".pdf,image/png,image/jpeg" multiple hidden onChange={pickFiles} />
            {files.length > 0 && (
              <ul className="ma-upload-files">
                {files.map((f, i) => (
                  <li key={`${f.name}-${i}`}>{f.name} · {formatSize(f.size)}</li>
                ))}
              </ul>
            )}

            <label className="ma-label">Description</label>
            <textarea
              className="ma-textarea"
              placeholder="Explain us here..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />

            <div className="ma-modal-actions">
              <button type="button" className="ma-outline-btn" onClick={closeResolve}>No</button>
              <button type="button" className="ma-solid-btn" onClick={confirmResolve} disabled={submitting}>
                {submitting ? 'Submitting...' : 'Yes, Continue'}
              </button>
            </div>
          </Modal>
        )}
      </>
    );
  } else {
    const items = list.filter((r) => r.status === tab);
    content = (
      <PageShell title="All DLP Requests" onBack={onBack}>
        <Tabs
          active={tab}
          onChange={setTab}
          tabs={[
            { key: 'new', label: 'New', count: count('new') },
            { key: 'progress', label: 'In Progress', count: count('progress') },
            { key: 'resolved', label: 'Resolved', count: count('resolved') },
          ]}
        />

        {loading && <p className="ma-empty">Loading DLP requests...</p>}
        {!loading && items.length === 0 && <p className="ma-empty">No requests here.</p>}

        {items.map((r) => (
          <article key={r.id} className="ma-bid ma-bid-flat">
            <div className="ma-bid-top">
              <span className={`ma-badge ${DLP_BADGE[r.status].cls}`}>{DLP_BADGE[r.status].label}</span>
              {r.status === 'new' && r.timeLeft && (
                <span className="ma-time ma-time-amber"><Icon name="clock" /> {r.timeLeft}</span>
              )}
              {r.status === 'progress' && (
                <span className="ma-time">
                  <Icon name="check" /> {r.reviewedOn === todayLabel() ? 'Reviewed Today' : `Reviewed ${r.reviewedOn}`}
                </span>
              )}
            </div>
            <div className="ma-bid-main">
              <span className="ma-bid-icon"><Icon name="sun" /></span>
              <div className="ma-bid-text">
                <h4>{r.title}</h4>
                <p>ID: {r.ref} • {r.issue}</p>
              </div>
            </div>
            <div className="ma-bid-bids" />
            <button type="button" className="ma-solid-btn ma-detail-btn" onClick={() => setActiveId(r.id)}>
              View Details
              <span className="ma-detail-arrow"><Icon name="chevron" /></span>
            </button>
          </article>
        ))}
      </PageShell>
    );
  }

  return (
    <>
      {content}
      {success && (
        <div className="ma-success" role="status">
          <span className="ma-success-icon"><Icon name="check" /></span>
          <h2>DLP Resolved Successfully!</h2>
          <button type="button" className="ma-success-btn" onClick={handleGoHome}>Go Back to Home</button>
        </div>
      )}
    </>
  );
}

/* =====================================================================
   Help & Support (chat)
   ===================================================================== */
const formatMsgTime = (dt) =>
  new Date(dt || Date.now()).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

function SupportChat({ onBack, onSendMessage, profileData }) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const listRef = useRef(null);
  const fileRef = useRef(null);

  useEffect(() => {
    let active = true;
    getSupportTickets()
      .then((data) => {
        if (!active) return;
        const tickets = data?.tickets || [];
        const mapped = tickets.map((t) => ({
          id: `t-${t.id}`,
          from: 'me',
          text: t.message,
          time: formatMsgTime(t.created_at),
        }));
        if (mapped.length === 0) {
          const vendorName = profileData?.company_name || 'Partner';
          mapped.push({
            id: 'welcome',
            from: 'ai',
            text: `Hi ${vendorName}, how can Zero Bill Energy support you today?`,
            time: formatMsgTime(),
          });
        }
        setMessages(mapped);
      })
      .catch((err) => console.error('Failed to load support messages:', err))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [profileData?.company_name]);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages]);

  const push = (msg) =>
    setMessages((m) => [...m, { id: `${Date.now()}-${m.length}`, time: formatMsgTime(), ...msg }]);

  const send = async () => {
    const t = text.trim();
    if (!t) return;
    push({ from: 'me', text: t });
    setText('');
    setError('');
    try {
      await createSupportTicket('Support Chat', t);
      if (onSendMessage) {
        const reply = await onSendMessage(t);
        if (reply) push({ from: 'ai', text: reply });
      }
    } catch {
      setError('Message could not be sent. Please try again.');
    }
  };

  const attach = (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > MAX_FILE) {
      setError('File must be 10MB or smaller.');
      return;
    }
    setError('');
    push({ from: 'me', attachment: f.name });
  };

  return (
    <PageShell
      title="Zero Bill Energy"
      onBack={onBack}
      right={<span className="ma-chat-avatar"><Icon name="leaf" /></span>}
    >
      <div className="ma-chat">
        <div className="ma-chat-list" ref={listRef}>
          {loading && <p className="ma-empty">Loading support messages...</p>}
          {messages.map((m) => (
            <div key={m.id} className={`ma-msg ${m.from}`}>
              <div className="ma-bubble">
                {m.attachment ? (
                  <span className="ma-bubble-file"><Icon name="clip" /> {m.attachment}</span>
                ) : (
                  m.text
                )}
              </div>
              <span className="ma-msg-time">{m.time}</span>
            </div>
          ))}
        </div>

        {error && <p className="ma-error">{error}</p>}

        <div className="ma-chat-input">
          <div className="ma-chat-field">
            <input
              placeholder="Type message here..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') send(); }}
            />
            <button type="button" className="ma-chat-attach" onClick={() => fileRef.current.click()} aria-label="Attach file">
              <Icon name="clip" />
            </button>
            <input ref={fileRef} type="file" hidden onChange={attach} />
          </div>
          <button type="button" className="ma-chat-send" onClick={send} disabled={!text.trim()} aria-label="Send">
            <Icon name="send" />
          </button>
        </div>
      </div>
    </PageShell>
  );
}

/* =====================================================================
   Contact Us
   ===================================================================== */
const CONTACT_SUBJECTS = [
  'General Inquiry',
  'Payment Issue',
  'Project Support',
  'Technical Issue',
  'Other',
];

function ContactUs({ onBack, onSubmit }) {
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    try {
      setSubmitting(true);
      setError('');
      await createSupportTicket(subject, description.trim());
      if (onSubmit) onSubmit({ subject, description });
      setSubject('');
      setDescription('');
      setSent(true);
    } catch (err) {
      setError(err.message || 'Failed to submit inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageShell title="Contact Us" onBack={onBack}>
      <label className="ma-label">Subject</label>
      <Dropdown
        placeholder="Select Subject"
        options={CONTACT_SUBJECTS}
        value={subject}
        onChange={(v) => { setSubject(v); setSent(false); setError(''); }}
      />

      <label className="ma-label">Description</label>
      <textarea
        className="ma-textarea ma-textarea-lg"
        placeholder="Explain us here..."
        value={description}
        onChange={(e) => { setDescription(e.target.value); setSent(false); setError(''); }}
      />

      {error && <p className="ma-error">{error}</p>}
      {sent && <p className="ma-success-note">Thanks! Our team will get back to you soon.</p>}

      <button
        type="button"
        className="ma-primary-btn"
        disabled={submitting || !subject || !description.trim()}
        onClick={submit}
      >
        {submitting ? 'Submitting...' : 'Submit'}
      </button>
    </PageShell>
  );
}

/* =====================================================================
   Legal pages: Terms & Conditions / About Us / Privacy Policy
   ===================================================================== */
const LEGAL_TITLES = {
  terms: 'Terms & Conditions',
  about: 'About Us',
  privacy: 'Privacy Policy',
};

function LegalPage({ kind, onBack }) {
  const [title, setTitle] = useState(LEGAL_TITLES[kind] || 'Information');
  const [paragraphs, setParagraphs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getPage(kind)
      .then((data) => {
        if (!active) return;
        if (data?.title) setTitle(data.title);
        if (data?.body) {
          setParagraphs(data.body.split(/\n\s*\n/).filter(Boolean));
        } else {
          setParagraphs([]);
        }
      })
      .catch(() => {
        if (active) setParagraphs([]);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [kind]);

  return (
    <PageShell title={title} onBack={onBack}>
      <div className="ma-legal">
        {loading && <Spinner label="Loading..." />}
        {!loading && paragraphs.length === 0 && (
          <p className="ma-empty">Content not configured yet.</p>
        )}
        {paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    </PageShell>
  );
}

/* =====================================================================
   My Revenue
   ===================================================================== */
const formatINR = (n) => `₹${new Intl.NumberFormat('en-IN').format(n || 0)}`;

const EMPTY_REVENUE = {
  month: { label: 'THIS MONTH', balance: 0, txns: [] },
  last: { label: 'LAST MONTH', balance: 0, txns: [] },
  year: { label: 'THIS YEAR', balance: 0, txns: [] },
};

const SORT_OPTIONS = [
  { key: 'newest', label: 'Newest first' },
  { key: 'oldest', label: 'Oldest first' },
  { key: 'high', label: 'Highest amount' },
  { key: 'low', label: 'Lowest amount' },
];

function MyRevenue({ onBack }) {
  const [revenue, setRevenue] = useState(EMPTY_REVENUE);
  const [summary, setSummary] = useState(null);
  const [tab, setTab] = useState('transactions');
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('month');
  const [sort, setSort] = useState('newest');
  const [filterOpen, setFilterOpen] = useState(false);
  const [periodOpen, setPeriodOpen] = useState(false);
  const [confirmingId, setConfirmingId] = useState(null);
  const [actionMsg, setActionMsg] = useState({ type: '', text: '' });
  const filterRef = useRef(null);
  const periodRef = useRef(null);

  const loadData = useCallback(async () => {
    try {
      const [revData, sumData] = await Promise.all([
        getRevenue().catch(() => null),
        getVendorPaymentSummary().catch(() => null),
      ]);
      if (revData) {
        setRevenue({
          month: revData.month || EMPTY_REVENUE.month,
          last: revData.last || EMPTY_REVENUE.last,
          year: revData.year || EMPTY_REVENUE.year,
        });
      }
      if (sumData) {
        setSummary(sumData);
      }
    } catch (err) {
      console.error('Failed to load revenue:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (filterRef.current && !filterRef.current.contains(e.target)) setFilterOpen(false);
      if (periodRef.current && !periodRef.current.contains(e.target)) setPeriodOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleConfirmReceipt = async (settlementId) => {
    try {
      setConfirmingId(settlementId);
      setActionMsg({ type: '', text: '' });
      await confirmVendorSettlement(settlementId);
      await loadData();
      setActionMsg({ type: 'success', text: 'Settlement payment receipt confirmed.' });
    } catch (err) {
      setActionMsg({ type: 'error', text: err.message || 'Failed to confirm receipt.' });
    } finally {
      setConfirmingId(null);
    }
  };

  const data = revenue[period] || EMPTY_REVENUE.month;
  const txns = [...(data.txns || [])].sort((a, b) => {
    if (sort === 'oldest') return a.ts - b.ts;
    if (sort === 'high') return b.amount - a.amount;
    if (sort === 'low') return a.amount - b.amount;
    return b.ts - a.ts;
  });

  const settlements = summary?.settlements || [];
  const invoices = summary?.invoices || [];
  const customerPayments = summary?.customerPayments || [];

  return (
    <PageShell title="My Revenue & Wallet" onBack={onBack}>
      <section className="ma-balance">
        <div className="ma-balance-top">
          <span className="ma-balance-label">
            <Icon name="wallet" /> WALLET BALANCE
          </span>

          <div className="ma-period" ref={periodRef}>
            <button
              type="button"
              className="ma-period-btn"
              onClick={() => setPeriodOpen((o) => !o)}
              aria-haspopup="listbox"
              aria-expanded={periodOpen}
            >
              {data.label} <Icon name="chevronDown" />
            </button>
            {periodOpen && (
              <div className="ma-kebab-menu ma-period-menu">
                {Object.entries(revenue).map(([key, p]) => (
                  <button
                    key={key}
                    type="button"
                    className={`ma-kebab-item ${period === key ? 'selected' : ''}`}
                    onClick={() => { setPeriod(key); setPeriodOpen(false); }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <p className="ma-balance-amount">
          {formatINR(summary ? summary.walletBalance : data.balance)}
        </p>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: '8px',
            marginTop: '12px',
            paddingTop: '12px',
            borderTop: '1px solid rgba(255,255,255,0.2)',
            fontSize: '12px',
          }}
        >
          <div>
            <div style={{ opacity: 0.8 }}>Pending Release</div>
            <strong>{formatINR(summary?.pendingBalance || 0)}</strong>
          </div>
          <div>
            <div style={{ opacity: 0.8 }}>Released Total</div>
            <strong>{formatINR(summary?.totalReleased || 0)}</strong>
          </div>
          <div>
            <div style={{ opacity: 0.8 }}>Platform Fees</div>
            <strong>{formatINR(summary?.totalPlatformFees || 0)}</strong>
          </div>
        </div>
      </section>

      {actionMsg.text && (
        <p className={actionMsg.type === 'error' ? 'ma-error' : 'ma-success-note'}>{actionMsg.text}</p>
      )}

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { key: 'transactions', label: 'Wallet Ledger', count: txns.length },
          { key: 'settlements', label: 'Settlements', count: settlements.length },
          { key: 'invoices', label: 'Invoices & Receipts', count: invoices.length + customerPayments.length },
        ]}
      />

      {tab === 'transactions' && (
        <>
          <div className="ma-txn-head">
            <h3 className="ma-txn-title">WALLET TRANSACTIONS ({data.label})</h3>
            <div className="ma-filter" ref={filterRef}>
              <button type="button" className="ma-filter-btn" onClick={() => setFilterOpen((o) => !o)}>
                <Icon name="filter" /> FILTER
              </button>
              {filterOpen && (
                <div className="ma-kebab-menu">
                  {SORT_OPTIONS.map((o) => (
                    <button
                      key={o.key}
                      type="button"
                      className={`ma-kebab-item ${sort === o.key ? 'selected' : ''}`}
                      onClick={() => { setSort(o.key); setFilterOpen(false); }}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {loading && <p className="ma-empty">Loading transactions...</p>}
          {!loading && txns.length === 0 && <p className="ma-empty">No wallet transactions in this period yet.</p>}
          <ul className="ma-txn-list">
            {txns.map((t) => (
              <li key={t.id} className="ma-txn">
                <div className="ma-txn-text">
                  <b>{t.title}</b>
                  <small>{t.date} • ID: {t.ref} • {t.direction === 'debit' ? 'Debit' : 'Credit'}</small>
                </div>
                <b className="ma-txn-amount" style={{ color: t.direction === 'debit' ? '#dc2626' : undefined }}>
                  {t.direction === 'debit' ? '-' : '+'}{formatINR(t.amount)}
                </b>
              </li>
            ))}
          </ul>
        </>
      )}

      {tab === 'settlements' && (
        <>
          {loading && <p className="ma-empty">Loading settlements...</p>}
          {!loading && settlements.length === 0 && <p className="ma-empty">No settlements recorded yet.</p>}
          <ul className="ma-txn-list">
            {settlements.map((s) => (
              <li key={s.id} className="ma-txn" style={{ alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
                <div className="ma-txn-text" style={{ flex: 1, minWidth: '200px' }}>
                  <b>{s.projectCode} · {s.projectTitle}</b>
                  <small style={{ display: 'block', marginTop: '2px' }}>
                    Gross: {formatINR(s.grossAmount)} · Platform Fee: -{formatINR(s.platformFee)} · Net: {formatINR(s.netAmount)}
                  </small>
                  <small style={{ display: 'block', marginTop: '2px' }}>
                    Status: <strong style={{ color: s.status === 'released' ? '#007E3E' : '#B45309' }}>{s.status.toUpperCase()}</strong>
                    {s.payoutReference ? ` • Ref: ${s.payoutReference}` : ''}
                    {s.vendorConfirmedAt ? ` • Confirmed ${new Date(s.vendorConfirmedAt).toLocaleDateString('en-IN')}` : ''}
                  </small>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
                  <b className="ma-txn-amount">{formatINR(s.netAmount)}</b>
                  {s.status === 'released' && !s.vendorConfirmedAt && (
                    <button
                      type="button"
                      className="ma-solid-btn"
                      style={{ padding: '5px 10px', fontSize: '11px' }}
                      disabled={confirmingId === s.id}
                      onClick={() => handleConfirmReceipt(s.id)}
                    >
                      {confirmingId === s.id ? 'Confirming...' : 'Confirm Receipt'}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {tab === 'invoices' && (
        <>
          {loading && <p className="ma-empty">Loading invoices...</p>}
          {!loading && invoices.length === 0 && customerPayments.length === 0 && (
            <p className="ma-empty">No invoices or customer receipts yet.</p>
          )}
          {customerPayments.length > 0 && (
            <>
              <h3 className="ma-txn-title" style={{ marginTop: '8px' }}>CUSTOMER PAYMENTS RECEIVED BY ZBE</h3>
              <ul className="ma-txn-list">
                {customerPayments.map((cp) => (
                  <li key={`cp-${cp.id}`} className="ma-txn">
                    <div className="ma-txn-text">
                      <b>{cp.projectCode} · {cp.milestoneTitle || cp.projectTitle}</b>
                      <small>
                        {new Date(cp.createdAt).toLocaleDateString('en-IN')} • {String(cp.method).toUpperCase()} • {cp.status}
                      </small>
                    </div>
                    <b className="ma-txn-amount">{formatINR(cp.amount)}</b>
                  </li>
                ))}
              </ul>
            </>
          )}
          {invoices.length > 0 && (
            <>
              <h3 className="ma-txn-title" style={{ marginTop: '14px' }}>INVOICES &amp; STATEMENTS</h3>
              <ul className="ma-txn-list">
                {invoices.map((inv) => (
                  <li key={`inv-${inv.id}`} className="ma-txn">
                    <div className="ma-txn-text">
                      <b>{inv.invoiceNo} ({inv.invoiceType.replace(/_/g, ' ')})</b>
                      <small>
                        {inv.projectCode || 'Platform'} • {new Date(inv.issuedAt).toLocaleDateString('en-IN')} • {formatINR(inv.total)}
                      </small>
                    </div>
                    <button
                      type="button"
                      className="ma-outline-btn"
                      style={{ padding: '6px 12px', fontSize: '12px' }}
                      onClick={() => downloadInvoicePdf(inv.id, `${inv.invoiceNo}.pdf`)}
                    >
                      PDF
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </PageShell>
  );
}

/* ---------- KYC Status Banner ---------- */
function KycStatusBanner({ profileData, onOpenKyc }) {
  const status = profileData?.kyc_status;
  if (!status || status === 'approved') return null;

  const isWarn = status === 'rejected' || status === 'correction_requested' || status === 'suspended';
  const remarks = profileData?.kyc_remarks;

  let text = '';
  if (status === 'draft') text = '⚠️ Please complete your vendor profile and submit KYC documents.';
  else if (status === 'submitted') text = '⏳ Your KYC is under review. You will be notified once verified.';
  else if (status === 'under_review') text = '⏳ Your KYC is under review. Expected review time: 24-48 hours.';
  else if (status === 'correction_requested') text = `❌ KYC corrections required: ${remarks || 'Please check your documents'}`;
  else if (status === 'rejected') text = `❌ KYC rejected: ${remarks || 'Please contact support'}`;
  else if (status === 'suspended') text = '🚫 Your vendor account is suspended. Please contact support.';

  if (!text) return null;

  return (
    <div
      style={{
        backgroundColor: isWarn ? '#fff3cd' : '#d1ecf1',
        color: isWarn ? '#856404' : '#0c5460',
        border: `1px solid ${isWarn ? '#ffe69c' : '#bee5eb'}`,
        borderRadius: '12px',
        padding: '12px 16px',
        fontSize: '13px',
        fontWeight: '600',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        flexWrap: 'wrap',
      }}
    >
      <span>{text}</span>
      {(status === 'draft' || status === 'correction_requested') && onOpenKyc && (
        <button
          type="button"
          onClick={onOpenKyc}
          style={{
            padding: '5px 12px',
            backgroundColor: '#007E3E',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '12px',
            fontWeight: '600',
          }}
        >
          Complete KYC
        </button>
      )}
    </div>
  );
}

/* ---------- Main: My Account ---------- */
const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan',
  'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh',
  'Uttarakhand', 'West Bengal',
];

const STATE_OPTIONS = INDIAN_STATES.map((st) => ({ value: st, label: st }));

/* ---------- Service Area Management ---------- */
function ServiceAreaManagement({ onBack }) {
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [pincodes, setPincodes] = useState([]);
  const [radiusKm, setRadiusKm] = useState('');
  const [installationCapacityKw, setInstallationCapacityKw] = useState('');
  const [offersFinancing, setOffersFinancing] = useState(false);

  const [stateInput, setStateInput] = useState('');
  const [cityState, setCityState] = useState('');
  const [cityInput, setCityInput] = useState('');
  const [distState, setDistState] = useState('');
  const [distInput, setDistInput] = useState('');
  const [pincodeInput, setPincodeInput] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });
  const [fieldErrors, setFieldErrors] = useState({});

  const clearFieldError = (key) =>
    setFieldErrors((prev) => (prev[key] ? { ...prev, [key]: '' } : prev));

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const res = await getServiceAreas();
        if (!active) return;
        setStates(Array.isArray(res?.states) ? res.states : []);
        setCities(Array.isArray(res?.cities) ? res.cities : []);
        setDistricts(Array.isArray(res?.districts) ? res.districts : []);
        setPincodes(Array.isArray(res?.pincodes) ? res.pincodes : []);
        setRadiusKm(res?.radiusKm !== null && res?.radiusKm !== undefined ? String(res.radiusKm) : '');
        setInstallationCapacityKw(
          res?.installationCapacityKw !== null && res?.installationCapacityKw !== undefined
            ? String(res.installationCapacityKw)
            : ''
        );
        setOffersFinancing(Boolean(res?.offersFinancing));
      } catch (err) {
        if (active) setStatusMsg({ type: 'error', text: err.message || 'Failed to load service areas.' });
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const addState = () => {
    const val = stateInput.trim();
    if (!val) {
      setFieldErrors((p) => ({ ...p, states: 'Please select a state.' }));
      return;
    }
    if (states.includes(val)) {
      setFieldErrors((p) => ({ ...p, states: 'State already added.' }));
      return;
    }
    clearFieldError('states');
    setStates((prev) => [...prev, val]);
    setStateInput('');
  };

  const addCity = () => {
    const s = (cityState || states[0] || '').trim();
    const c = cityInput.trim();
    if (!s) {
      setFieldErrors((p) => ({ ...p, cities: 'Please select a state for the city.' }));
      return;
    }
    if (!c) {
      setFieldErrors((p) => ({ ...p, cities: 'Please enter a city name.' }));
      return;
    }
    if (cities.some((x) => x.state.toLowerCase() === s.toLowerCase() && x.city.toLowerCase() === c.toLowerCase())) {
      setFieldErrors((p) => ({ ...p, cities: 'City already added.' }));
      return;
    }
    clearFieldError('cities');
    setCities((prev) => [...prev, { state: s, city: c }]);
    setCityInput('');
  };

  const addDistrict = () => {
    const s = (distState || states[0] || '').trim();
    const d = distInput.trim();
    if (!s) {
      setFieldErrors((p) => ({ ...p, districts: 'Please select a state for the district.' }));
      return;
    }
    if (!d) {
      setFieldErrors((p) => ({ ...p, districts: 'Please enter a district name.' }));
      return;
    }
    if (districts.some((x) => x.state.toLowerCase() === s.toLowerCase() && x.district.toLowerCase() === d.toLowerCase())) {
      setFieldErrors((p) => ({ ...p, districts: 'District already added.' }));
      return;
    }
    clearFieldError('districts');
    setDistricts((prev) => [...prev, { state: s, district: d }]);
    setDistInput('');
  };

  const addPincode = () => {
    const p = pincodeInput.trim();
    if (!/^\d{6}$/.test(p)) {
      setFieldErrors((prev) => ({ ...prev, pincodes: 'Please enter a valid 6-digit pincode.' }));
      return;
    }
    if (pincodes.includes(p)) {
      setFieldErrors((prev) => ({ ...prev, pincodes: 'Pincode already added.' }));
      return;
    }
    clearFieldError('pincodes');
    setPincodes((prev) => [...prev, p]);
    setPincodeInput('');
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setStatusMsg({ type: '', text: '' });
      const payload = {
        states,
        cities,
        districts,
        pincodes,
        radiusKm: radiusKm === '' ? null : Number(radiusKm),
        installationCapacityKw: installationCapacityKw === '' ? null : Number(installationCapacityKw),
        offersFinancing,
      };
      const res = await updateServiceAreas(payload);
      const countText =
        res?.eligibleOpportunitiesCount !== undefined
          ? ` (${res.eligibleOpportunitiesCount} eligible opportunities)`
          : '';
      setStatusMsg({ type: 'success', text: `Service areas & capabilities updated${countText}.` });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message || 'Failed to save service areas.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageShell title="Service Area Management" onBack={onBack}>
      {loading ? (
        <p className="ma-empty">Loading service areas...</p>
      ) : (
        <div className="ma-form">
          {statusMsg.text && (
            <p className={`ma-status ${statusMsg.type === 'error' ? 'ma-status-err' : 'ma-status-ok'}`}>
              {statusMsg.text}
            </p>
          )}

          {/* States */}
          <div className="ma-field">
            <label>Operating States</label>
            <div className="ma-inline-row">
              <div style={{ flex: 1, minWidth: 0 }}>
                <CustomDropdown
                  options={STATE_OPTIONS}
                  placeholder="Select state..."
                  value={stateInput}
                  onChange={setStateInput}
                  searchable
                  searchPlaceholder="Search state..."
                />
              </div>
              <button type="button" className="ma-add-chip-btn" onClick={addState}>Add</button>
            </div>
            {fieldErrors.states && <span className="ma-field-err">{fieldErrors.states}</span>}
            {states.length > 0 && (
              <div className="ma-tag-list">
                {states.map((st) => (
                  <span key={st} className="ma-tag">
                    {st}
                    <button type="button" onClick={() => setStates((p) => p.filter((x) => x !== st))}>×</button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Cities */}
          <div className="ma-field">
            <label>Operating Cities</label>
            <div className="ma-inline-row">
              <div style={{ flex: 1, minWidth: 0 }}>
                <CustomDropdown
                  options={STATE_OPTIONS}
                  placeholder="State..."
                  value={cityState}
                  onChange={setCityState}
                  searchable
                  searchPlaceholder="Search state..."
                />
              </div>
              <input
                className="ma-input"
                placeholder="City name"
                value={cityInput}
                onChange={(e) => setCityInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCity())}
              />
              <button type="button" className="ma-add-chip-btn" onClick={addCity}>Add</button>
            </div>
            {fieldErrors.cities && <span className="ma-field-err">{fieldErrors.cities}</span>}
            {cities.length > 0 && (
              <div className="ma-tag-list">
                {cities.map((c, idx) => (
                  <span key={`${c.state}-${c.city}-${idx}`} className="ma-tag">
                    {c.city}, {c.state}
                    <button type="button" onClick={() => setCities((p) => p.filter((_, i) => i !== idx))}>×</button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Districts */}
          <div className="ma-field">
            <label>Operating Districts</label>
            <div className="ma-inline-row">
              <div style={{ flex: 1, minWidth: 0 }}>
                <CustomDropdown
                  options={STATE_OPTIONS}
                  placeholder="State..."
                  value={distState}
                  onChange={setDistState}
                  searchable
                  searchPlaceholder="Search state..."
                />
              </div>
              <input
                className="ma-input"
                placeholder="District name"
                value={distInput}
                onChange={(e) => setDistInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addDistrict())}
              />
              <button type="button" className="ma-add-chip-btn" onClick={addDistrict}>Add</button>
            </div>
            {fieldErrors.districts && <span className="ma-field-err">{fieldErrors.districts}</span>}
            {districts.length > 0 && (
              <div className="ma-tag-list">
                {districts.map((d, idx) => (
                  <span key={`${d.state}-${d.district}-${idx}`} className="ma-tag">
                    {d.district}, {d.state}
                    <button type="button" onClick={() => setDistricts((p) => p.filter((_, i) => i !== idx))}>×</button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Pincodes */}
          <div className="ma-field">
            <label>Serviceable Pincodes</label>
            <div className="ma-inline-row">
              <input
                className="ma-input"
                placeholder="6-digit pincode (e.g. 400001)"
                maxLength={6}
                value={pincodeInput}
                onChange={(e) => setPincodeInput(e.target.value.replace(/\D/g, ''))}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addPincode())}
              />
              <button type="button" className="ma-add-chip-btn" onClick={addPincode}>Add</button>
            </div>
            {fieldErrors.pincodes && <span className="ma-field-err">{fieldErrors.pincodes}</span>}
            {pincodes.length > 0 && (
              <div className="ma-tag-list">
                {pincodes.map((pin) => (
                  <span key={pin} className="ma-tag">
                    {pin}
                    <button type="button" onClick={() => setPincodes((p) => p.filter((x) => x !== pin))}>×</button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Service Radius & Installation Capacity */}
          <div className="ma-inline-row">
            <div className="ma-field" style={{ flex: 1 }}>
              <label>Service Radius (km)</label>
              <input
                type="number"
                min={0}
                max={1000}
                className="ma-input"
                placeholder="e.g. 50"
                value={radiusKm}
                onChange={(e) => setRadiusKm(e.target.value)}
              />
            </div>
            <div className="ma-field" style={{ flex: 1 }}>
              <label>Installation Capacity (kW / month)</label>
              <input
                type="number"
                min={0}
                max={100000}
                step="0.5"
                className="ma-input"
                placeholder="e.g. 250"
                value={installationCapacityKw}
                onChange={(e) => setInstallationCapacityKw(e.target.value)}
              />
            </div>
          </div>

          {/* Financing Capability */}
          <label className="ma-toggle-row">
            <input
              type="checkbox"
              checked={offersFinancing}
              onChange={(e) => setOffersFinancing(e.target.checked)}
            />
            <span>
              <b>Financing Capability</b>
              <small>We offer solar loan / EMI financing assistance to customers</small>
            </span>
          </label>

          <SaveButton
            onClick={handleSave}
            label={saving ? 'Saving...' : 'Save Service Areas'}
            disabled={saving}
          />
        </div>
      )}
    </PageShell>
  );
}

export default function VendorMyAccount({
  initialView = 'menu',
  onClearInitialView,
  onItemClick,
  onSwitchToCustomer,
  onLogout,
  onSaveProfile,
  onSaveCompany,
  onSubmitBid,
  onViewBidDetails,
  onNeedHelp,
  onViewProject,
  onSaveKyc,
  onLanguageChange,
  onBankChange,
  onGoHome,
  onSubmitContact,
  onSendMessage,
  onProfileUpdated: onParentProfileUpdated,
}) {
  const [view, setView] = useState(initialView || 'menu');

  useEffect(() => {
    if (initialView && initialView !== 'menu') {
      setView(initialView);
      onClearInitialView?.();
    }
  }, [initialView, onClearInitialView]);
  const [disputes, setDisputes] = useState([]);
  const [activeDispute, setActiveDispute] = useState(null);
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(false);

  const parentUpdatedRef = useRef(onParentProfileUpdated);
  useEffect(() => {
    parentUpdatedRef.current = onParentProfileUpdated;
  }, [onParentProfileUpdated]);

  const fetchProfile = useCallback(async (notifyParent = false) => {
    try {
      setLoading(true);
      const data = await getProfile();
      setProfileData(data);
      if (notifyParent && parentUpdatedRef.current) {
        parentUpdatedRef.current(data);
      }
    } catch (err) {
      console.error('Failed to load vendor profile:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const reloadProfile = useCallback(() => fetchProfile(true), [fetchProfile]);

  const loadDisputes = useCallback(async () => {
    try {
      const data = await getDisputes();
      setDisputes(data?.disputes || []);
    } catch (err) {
      console.error('Failed to load disputes:', err);
    }
  }, []);

  useEffect(() => {
    fetchProfile(false);
  }, [fetchProfile]);

  useEffect(() => {
    if (view === 'disputes') {
      loadDisputes();
    }
  }, [view, loadDisputes]);

  const toMenu = () => setView('menu');

  const handleItem = (key) => {
    switch (key) {
      case 'edit-profile':
      case 'company':
      case 'service-areas':
      case 'saved-bids':
      case 'disputes':
      case 'bank':
      case 'kyc':
      case 'language':
      case 'reviews':
      case 'dlp':
      case 'revenue':
      case 'support':
      case 'contact':
      case 'terms':
      case 'about':
      case 'privacy':
        setView(key);
        break;
      case 'logout':
        if (onLogout) onLogout();
        break;
      default:
        if (onItemClick) onItemClick(key);
    }
  };

  const resolveDispute = async (id) => {
    try {
      await resolveDisputeApi(id);
      await loadDisputes();
      setView('disputes');
    } catch (err) {
      console.error('Failed to resolve dispute:', err);
    }
  };

  const kycBanner = (
    <KycStatusBanner
      profileData={profileData}
      onOpenKyc={view !== 'kyc' ? () => setView('kyc') : undefined}
    />
  );

  let pageContent = null;
  if (view === 'revenue') pageContent = <MyRevenue onBack={toMenu} />;
  else if (view === 'support')
    pageContent = <SupportChat onBack={toMenu} onSendMessage={onSendMessage} profileData={profileData} />;
  else if (view === 'contact') pageContent = <ContactUs onBack={toMenu} onSubmit={onSubmitContact} />;
  else if (view === 'terms' || view === 'about' || view === 'privacy')
    pageContent = <LegalPage kind={view} onBack={toMenu} />;
  else if (view === 'bank')
    pageContent = <BankAccounts onBack={toMenu} onChange={onBankChange} onProfileUpdated={reloadProfile} />;
  else if (view === 'kyc')
    pageContent = (
      <KycDocuments
        onBack={toMenu}
        onSave={onSaveKyc}
        profileData={profileData}
        onProfileUpdated={reloadProfile}
      />
    );
  else if (view === 'language')
    pageContent = (
      <LanguageSelect
        onBack={toMenu}
        profileData={profileData}
        onProfileUpdated={reloadProfile}
        onContinue={(code) => { if (onLanguageChange) onLanguageChange(code); toMenu(); }}
      />
    );
  else if (view === 'reviews') pageContent = <MyReviews onBack={toMenu} />;
  else if (view === 'dlp')
    pageContent = (
      <DlpRequests
        onBack={toMenu}
        onGoHome={onGoHome}
        onViewProject={onViewProject}
        onNeedHelp={onNeedHelp}
      />
    );
  else if (view === 'edit-profile')
    pageContent = (
      <EditProfile
        onBack={toMenu}
        onSave={onSaveProfile}
        profileData={profileData}
        onProfileUpdated={reloadProfile}
      />
    );
  else if (view === 'company')
    pageContent = (
      <CompanyInfo
        onBack={toMenu}
        onSave={onSaveCompany}
        profileData={profileData}
        onProfileUpdated={reloadProfile}
      />
    );
  else if (view === 'service-areas')
    pageContent = <ServiceAreaManagement onBack={toMenu} />;
  else if (view === 'saved-bids')
    pageContent = <SavedBids onBack={toMenu} onSubmitBid={onSubmitBid} onViewDetails={onViewBidDetails} />;
  else if (view === 'disputes')
    pageContent = (
      <Disputes
        disputes={disputes}
        onBack={toMenu}
        onOpen={(id) => { setActiveDispute(id); setView('dispute-details'); }}
      />
    );
  else if (view === 'dispute-details') {
    const d = disputes.find((x) => x.id === activeDispute);
    if (d)
      pageContent = (
        <DisputeDetails
          dispute={d}
          onBack={() => setView('disputes')}
          onResolve={resolveDispute}
          onNeedHelp={onNeedHelp}
        />
      );
  }

  if (pageContent) {
    return (
      <div className="ma-wrap">
        {kycBanner}
        {pageContent}
      </div>
    );
  }

  return (
    <div className="ma-wrap">
      <section className="ma-card ma-outer">
        <h1 className="ma-heading ma-heading-in-card">My Account</h1>
        <div className="ma-outer-body">
          {kycBanner}
          {loading && !profileData && (
            <p className="ma-empty" style={{ padding: '8px 0' }}>Loading account...</p>
          )}

          <BusinessEmployeesSection />

          <MenuList title="ACCOUNT & PREFERENCES" items={ACCOUNT_ITEMS} onItem={handleItem} />

          <section className="ma-switch">
            <div className="ma-switch-top">
              <span className="ma-switch-icon"><Icon name="swap" /></span>
              <button type="button" className="ma-switch-btn" onClick={() => onSwitchToCustomer && onSwitchToCustomer()}>
                Switch →
              </button>
            </div>
            <div className="ma-switch-text">
              <b>Switch to Customer</b>
              <small>Manage your projects and request bids as a customer</small>
            </div>
          </section>

          <MenuList title="LEGAL" items={LEGAL_ITEMS} onItem={handleItem} />
        </div>
      </section>
    </div>
  );
}