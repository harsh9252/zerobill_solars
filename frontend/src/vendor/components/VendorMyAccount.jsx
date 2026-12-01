import React, { useState, useRef, useEffect } from 'react';
import CustomDropdown from '../../components/CustomDropdown';
import { authApi, userApi } from '../../services/api';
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

const INITIAL_SAVED = {
  opportunity: [
    { id: 'o1', title: 'Solar Array - 10 kW', meta: '5 kW • Residential • Chandigarh', when: 'Today', bids: 4 },
    { id: 'o2', title: 'Solar Array - 10 kW', meta: '5 kW • Residential • Chandigarh', when: '2 Days Ago', bids: 4 },
  ],
  amc: [
    { id: 'a1', title: 'Solar Array - 10 kW', meta: '5 kW • Residential • Chandigarh • 12 Months', when: '7 Days Ago', bids: 4 },
  ],
};

const INITIAL_DISPUTES = [
  {
    id: 'd1', status: 'open', icon: 'battery', title: 'Solar Roof', type: 'Delayed Installation',
    filed: '14 Oct 2026', ref: 'ZBE-98201', dspId: 'DSP-09397',
    project: 'Solar Roof - 5kW', category: 'Rooftop Solar', vendor: 'Greentech Colutions',
    reasonTitle: 'Not Working Properly',
    reason: 'The installation was scheduled for 28 Sep but has not been completed. Vendor has not responded to follow-up messages.',
    evidence: [{ name: 'invoice.pdf', size: '2.4 MB', icon: 'clip' }, { name: 'site-photo.jpg', size: '1.8 MB', icon: 'image' }],
    reviewDate: '16 Oct 2026', expected: '22 Oct 2026', resolvedOn: null,
  },
  {
    id: 'd2', status: 'open', icon: 'sun', title: 'Solar Wind Turbine', type: 'Quality Issue',
    filed: '08 Oct 2026', ref: 'ZBE-98201', dspId: 'DSP-09398',
    project: 'Solar Wind Turbine', category: 'Wind Turbine', vendor: 'Greentech Colutions',
    reasonTitle: 'Quality Issue',
    reason: 'The delivered equipment does not match the quoted specification.',
    evidence: [{ name: 'invoice.pdf', size: '2.4 MB', icon: 'clip' }],
    reviewDate: '10 Oct 2026', expected: '18 Oct 2026', resolvedOn: null,
  },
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

function SaveButton({ onClick, label = 'Save Changes' }) {
  return (
    <button type="button" className="ma-primary-btn" onClick={onClick}>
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
function EditProfile({ onBack, onSave }) {
  const [avatar, setAvatar] = useState(() => {
    try {
      const u = JSON.parse(localStorage.getItem('user') || '{}');
      return u.avatar_url || '';
    } catch {
      return '';
    }
  });
  const [cert, setCert] = useState('');
  const [photos, setPhotos] = useState([]);
  const [selected, setSelected] = useState(['battery']);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const avatarRef = useRef(null);
  const certRef = useRef(null);
  const photoRef = useRef(null);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await authApi.getMe();
        if (res?.data?.user?.avatar_url) {
          setAvatar(res.data.user.avatar_url);
        }
      } catch (e) {
        console.error('Fetch avatar error:', e);
      }
    };
    fetchUser();
  }, []);

  const handleAvatarFile = (file) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Image size must be less than 5MB.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatar(reader.result);
      setErrorMsg('');
    };
    reader.readAsDataURL(file);
  };

  const preview = (file) => (file ? URL.createObjectURL(file) : '');

  const toggleService = (key) =>
    setSelected((s) => (s.includes(key) ? s.filter((k) => k !== key) : [...s, key]));

  const handleSave = async () => {
    try {
      setSaving(true);
      setErrorMsg('');
      setSuccessMsg('');

      if (avatar) {
        await userApi.updateProfile({ avatar_url: avatar });
        const local = JSON.parse(localStorage.getItem('user') || '{}');
        localStorage.setItem('user', JSON.stringify({ ...local, avatar_url: avatar }));
        window.dispatchEvent(new Event('userProfileUpdated'));
      }

      setSuccessMsg('Profile updated successfully!');
      if (onSave) onSave({ selected, avatar, cert, photos });
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      console.error('Save profile error:', err);
      setErrorMsg(err.message || 'Failed to update profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageShell title="Edit Profile" onBack={onBack}>
      {successMsg && (
        <div style={{ color: '#16a34a', backgroundColor: '#dcfce7', padding: '10px 14px', borderRadius: '8px', marginBottom: '16px', fontSize: '14px', fontWeight: '500' }}>
          {successMsg}
        </div>
      )}
      {errorMsg && (
        <div style={{ color: '#ef4444', backgroundColor: '#fee2e2', padding: '10px 14px', borderRadius: '8px', marginBottom: '16px', fontSize: '14px', fontWeight: '500' }}>
          {errorMsg}
        </div>
      )}

      <div className="ma-avatar-wrap">
        <button type="button" className="ma-avatar" onClick={() => avatarRef.current.click()}>
          {avatar ? (
            <img src={avatar} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <span style={{ fontSize: '28px', color: '#15803d', fontWeight: '700' }}>VB</span>
          )}
          <span className="ma-avatar-cam"><Icon name="camera" /></span>
        </button>
        <input ref={avatarRef} type="file" accept="image/*" hidden
          onChange={(e) => handleAvatarFile(e.target.files[0])} />
      </div>

      <label className="ma-label">Industry Certifications</label>
      <button type="button" className="ma-dropzone" onClick={() => certRef.current.click()}>
        {cert && <img src={cert} alt="Certificate" className="ma-dropzone-img" />}
        <span className="ma-dropzone-btn"><Icon name="upload" /></span>
        <span className="ma-dropzone-text">Supports PDF, JPG, PNG up to 10MB</span>
      </button>
      <input ref={certRef} type="file" accept=".pdf,image/png,image/jpeg" hidden
        onChange={(e) => {
          const f = e.target.files[0];
          if (f && f.size <= 10 * 1024 * 1024) setCert(f.type.startsWith('image/') ? preview(f) : '');
        }} />

      <label className="ma-label">Previous Installations &amp; Work</label>
      <div className="ma-photos">
        {photos.map((p, i) => (
          <div key={i} className="ma-photo"><img src={p} alt={`Work ${i + 1}`} /></div>
        ))}
        {photos.length === 0 && (
          <div className="ma-photo ma-photo-empty"><Icon name="image" /></div>
        )}
        <button type="button" className="ma-photo ma-photo-add" onClick={() => photoRef.current.click()}>
          <Icon name="plus" />
          <span>Add Photo</span>
        </button>
        <input ref={photoRef} type="file" accept="image/*" multiple hidden
          onChange={(e) => setPhotos((p) => [...p, ...Array.from(e.target.files).map(preview)])} />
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

      <SaveButton onClick={handleSave} label={saving ? 'Saving...' : 'Save Changes'} />
    </PageShell>
  );
}

/* ---------- Company Information ---------- */
function CompanyInfo({ onBack, onSave }) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [form, setForm] = useState(() => {
    try {
      const u = JSON.parse(localStorage.getItem('user') || '{}');
      return {
        name: u.company_name || u.full_name || '',
        contactPerson: u.contact_person || u.full_name || '',
        gst: u.gst_number || '',
        email: u.email || '',
        mobile: u.phone_number ? (u.phone_number.startsWith('+') ? u.phone_number : `+91-${u.phone_number}`) : '',
        address: u.address || '',
        city: u.city || '',
        state: u.state || '',
        pincode: u.pincode || '',
      };
    } catch {
      return {
        name: '',
        contactPerson: '',
        gst: '',
        email: '',
        mobile: '',
        address: '',
        city: '',
        state: '',
        pincode: '',
      };
    }
  });

  useEffect(() => {
    let mounted = true;
    const fetchUserData = async () => {
      try {
        setLoading(true);
        const res = await authApi.getMe();
        if (res?.data?.user && mounted) {
          const u = res.data.user;
          setForm({
            name: u.company_name || u.full_name || '',
            contactPerson: u.contact_person || u.full_name || '',
            gst: u.gst_number || '',
            email: u.email || '',
            mobile: u.phone_number ? (u.phone_number.startsWith('+') ? u.phone_number : `+91-${u.phone_number}`) : '',
            address: u.address || '',
            city: u.city || '',
            state: u.state || '',
            pincode: u.pincode || '',
          });
          const local = JSON.parse(localStorage.getItem('user') || '{}');
          localStorage.setItem('user', JSON.stringify({ ...local, ...u }));
        }
      } catch (err) {
        console.error('Failed to fetch user data in CompanyInfo:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchUserData();
    return () => { mounted = false; };
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSave = async () => {
    try {
      setSaving(true);
      setErrorMsg('');
      setSuccessMsg('');

      const updatePayload = {
        company_name: form.name,
        contact_person: form.contactPerson,
        gst_number: form.gst,
        email: form.email,
        address: form.address,
        city: form.city,
        state: form.state,
        pincode: form.pincode,
        profile_type: 'company',
        role: 'vendor'
      };

      const res = await userApi.updateProfile(updatePayload);

      const local = JSON.parse(localStorage.getItem('user') || '{}');
      const updatedUser = {
        ...local,
        ...(res?.data?.user || {}),
        company_name: form.name,
        contact_person: form.contactPerson,
        gst_number: form.gst,
        email: form.email,
        address: form.address,
        city: form.city,
        state: form.state,
        pincode: form.pincode,
        profile_type: 'company',
        role: 'vendor'
      };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      window.dispatchEvent(new Event('userProfileUpdated'));

      setSuccessMsg('Company details updated successfully!');
      if (onSave) onSave(form);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      console.error('Failed to update company info:', err);
      setErrorMsg(err.message || 'Failed to save changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageShell title="Company Information" onBack={onBack}>
      {loading && <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '12px' }}>Loading company details...</p>}
      {successMsg && (
        <div style={{ color: '#16a34a', backgroundColor: '#dcfce7', padding: '10px 14px', borderRadius: '8px', marginBottom: '16px', fontSize: '14px', fontWeight: '500' }}>
          {successMsg}
        </div>
      )}
      {errorMsg && (
        <div style={{ color: '#ef4444', backgroundColor: '#fee2e2', padding: '10px 14px', borderRadius: '8px', marginBottom: '16px', fontSize: '14px', fontWeight: '500' }}>
          {errorMsg}
        </div>
      )}

      <label className="ma-label">Company/Business Name</label>
      <div className="ma-input">
        <Icon name="building" />
        <input placeholder="Enter business name" value={form.name} onChange={set('name')} />
      </div>

      <div className="ma-two-col">
        <div>
          <label className="ma-label">Contact Person</label>
          <div className="ma-input">
            <Icon name="user" />
            <input placeholder="Enter authorized person name" value={form.contactPerson} onChange={set('contactPerson')} />
          </div>
        </div>
        <div>
          <label className="ma-label">GST Number</label>
          <div className="ma-input">
            <input maxLength={15} placeholder="e.g. 29ABCDE1234F1Z5" value={form.gst} onChange={set('gst')} />
          </div>
        </div>
      </div>

      <label className="ma-label">Business Email</label>
      <div className="ma-input"><Icon name="mail" /><input type="email" placeholder="contact@company.com" value={form.email} onChange={set('email')} /></div>

      <label className="ma-label">Mobile Number</label>
      <div className="ma-input"><Icon name="phone" /><input type="tel" value={form.mobile} disabled style={{ backgroundColor: '#f9fafb', cursor: 'not-allowed' }} /></div>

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
        <input inputMode="numeric" maxLength={6} placeholder="e.g. 302001" value={form.pincode} onChange={set('pincode')} />
      </div>

      <SaveButton onClick={handleSave} label={saving ? 'Saving...' : 'Save Changes'} />
    </PageShell>
  );
}

/* ---------- Saved Bids ---------- */
function SavedBids({ onBack, onSubmitBid, onViewDetails }) {
  const [tab, setTab] = useState('opportunity');
  const [saved, setSaved] = useState(INITIAL_SAVED);

  const unsave = (id) =>
    setSaved((s) => ({ ...s, [tab]: s[tab].filter((b) => b.id !== id) }));

  return (
    <PageShell title="Saved Bids" onBack={onBack}>
      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { key: 'opportunity', label: 'New Opportunity', count: saved.opportunity.length },
          { key: 'amc', label: 'New AMC', count: saved.amc.length },
        ]}
      />

      {saved[tab].length === 0 && <p className="ma-empty">No saved bids yet.</p>}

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
const INITIAL_ACCOUNTS = [
  { id: 'b1', number: '7874763123456789', holder: 'Ashok Singh', ifsc: 'ICIC0001234', bank: 'ICICI', primary: true },
  { id: 'b2', number: '984883123456789', holder: 'Ashok Singh', ifsc: 'HDFC0001234', bank: 'HDFC', primary: false },
];

const maskAccount = (n) => n.slice(0, 7) + 'X'.repeat(Math.max(n.length - 7, 0));

function BankForm({ mode, initial, onBack, onSubmit }) {
  const [form, setForm] = useState(
    initial || { number: '', ifsc: '', bank: '', holder: '' }
  );
  const set = (k, fn) => (e) =>
    setForm((f) => ({ ...f, [k]: fn ? fn(e.target.value) : e.target.value }));

  const fields = ['number', 'ifsc', 'bank', 'holder'];
  const valid = fields.every((k) => form[k].trim());
  const dirty = mode === 'add' || fields.some((k) => form[k] !== initial[k]);

  return (
    <PageShell title={mode === 'add' ? 'Add New Account' : 'Edit Account Details'} onBack={onBack}>
      <label className="ma-label">Bank Account Number</label>
      <div className="ma-input">
        <input
          inputMode="numeric"
          maxLength={18}
          placeholder="e.g. 78787887878787878"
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
        disabled={!(valid && dirty)}
        onClick={() => onSubmit(form)}
      >
        {mode === 'add' ? 'Submit Details' : 'Save Changes'}
      </button>
    </PageShell>
  );
}

function BankAccounts({ onBack, onChange }) {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState('list'); // list | add | edit
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  useEffect(() => {
    const fetchBank = async () => {
      try {
        setLoading(true);
        const res = await userApi.getBankAccount();
        if (res?.data?.bankDetails) {
          const b = res.data.bankDetails;
          setAccounts([{
            id: b.id || 'b1',
            number: b.account_number,
            holder: b.account_holder_name,
            ifsc: b.ifsc_code,
            bank: b.bank_name,
            branch: b.branch_name || '',
            primary: true,
          }]);
        }
      } catch (err) {
        console.error('Fetch bank accounts error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchBank();
  }, []);

  const commit = (next) => {
    setAccounts(next);
    if (onChange) onChange(next);
  };

  const setPrimary = (id) => commit(accounts.map((a) => ({ ...a, primary: a.id === id })));

  const handleSaveBank = async (form) => {
    try {
      await userApi.saveBankAccount({
        bankAccountNumber: form.number,
        accountHolderName: form.holder,
        ifscCode: form.ifsc,
        bankName: form.bank,
        branchName: form.branch || ''
      });
      setAccounts([{
        id: editing?.id || `b${Date.now()}`,
        number: form.number,
        holder: form.holder,
        ifsc: form.ifsc,
        bank: form.bank,
        branch: form.branch || '',
        primary: true,
      }]);
      setView('list');
      if (onChange) onChange(form);
    } catch (err) {
      console.error('Save bank account error:', err);
      alert(err.message || 'Failed to save bank account details.');
    }
  };

  const confirmDelete = () => {
    const rest = accounts.filter((a) => a.id !== toDelete);
    if (rest.length && !rest.some((a) => a.primary)) rest[0] = { ...rest[0], primary: true };
    commit(rest);
    setToDelete(null);
  };

  if (view === 'add')
    return (
      <BankForm
        mode="add"
        onBack={() => setView('list')}
        onSubmit={handleSaveBank}
      />
    );

  if (view === 'edit' && editing)
    return (
      <BankForm
        mode="edit"
        initial={editing}
        onBack={() => setView('list')}
        onSubmit={handleSaveBank}
      />
    );

  return (
    <PageShell title="Manage Bank Accounts" onBack={onBack}>
      {accounts.length === 0 && <p className="ma-empty">No bank accounts added yet.</p>}

      <ul className="ma-bank-list">
        {accounts.map((a) => (
          <li key={a.id} className="ma-bank">
            <span className="ma-bank-icon"><Icon name="bank" /></span>
            <div className="ma-bank-text">
              <b className="ma-bank-num">{maskAccount(a.number)}</b>
              <span className="ma-bank-sub">
                {a.holder}
                {a.primary && <span className="ma-badge">PRIMARY</span>}
              </span>
            </div>
            <KebabMenu
              items={[
                { label: 'Set As Primary', icon: 'checkCircle', onClick: () => setPrimary(a.id) },
                { label: 'Edit Details', icon: 'edit', onClick: () => { setEditing(a); setView('edit'); } },
                { label: 'Delete Account', icon: 'trash', onClick: () => setToDelete(a.id) },
              ]}
            />
          </li>
        ))}
      </ul>

      <button type="button" className="ma-primary-btn" onClick={() => setView('add')}>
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
function DocBlock({ label, file, onChange }) {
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
    onChange({ name: f.name, size: f.size, file: f });
  };

  const input = (
    <input ref={ref} type="file" accept=".pdf,image/png,image/jpeg" hidden onChange={handlePick} />
  );

  if (file)
    return (
      <div className="ma-doc-card">
        <div className="ma-doc-head">
          <span>{label}</span>
          <span className="ma-badge">READY</span>
        </div>
        <div className="ma-doc-file">
          <span className="ma-doc-file-icon"><Icon name="doc" /></span>
          <span className="ma-doc-file-text">
            <b>{file.name}</b>
            <small>{formatSize(file.size)} · Uploaded successfully</small>
          </span>
          <button type="button" className="ma-doc-remove" onClick={() => onChange(null)} aria-label="Remove file">
            <Icon name="trash" />
          </button>
        </div>
        {input}
      </div>
    );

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

function KycDocuments({ onBack, onSave }) {
  const [docs, setDocs] = useState({
    gst: { name: 'GST_Certificate_2026.pdf', size: 1468006 },
    pan: null,
  });
  const setDoc = (k) => (file) => setDocs((d) => ({ ...d, [k]: file }));

  return (
    <PageShell title="KYC Documents" onBack={onBack}>
      <DocBlock label="GST Registration Certificate" file={docs.gst} onChange={setDoc('gst')} />
      <DocBlock label="Company Pan Card" file={docs.pan} onChange={setDoc('pan')} />
      <SaveButton onClick={() => onSave && onSave(docs)} />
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

function LanguageSelect({ onBack, onContinue }) {
  const [selected, setSelected] = useState('en');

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
      <SaveButton label="Continue" onClick={() => onContinue && onContinue(selected)} />
    </PageShell>
  );
}

/* =====================================================================
   My Reviews
   ===================================================================== */
const RATING_BREAKDOWN = [
  { stars: 5, count: '50' },
  { stars: 4, count: '25' },
  { stars: 3, count: '20' },
  { stars: 2, count: '05' },
  { stars: 1, count: '00' },
];

const REVIEWS = [
  { id: 1, initials: 'AS', name: 'Abhishek Solanki', project: 'Residential Solar Panel Installation', rating: 4,
    text: 'Team finished the installation on schedule and the system has been working perfectly since day one.' },
  { id: 2, initials: 'TV', name: 'Tanvi Verma', project: 'Residential Solar Panel Installation', rating: 4,
    text: 'Professional work and clear communication throughout. Would recommend for rooftop projects.' },
  { id: 3, initials: 'DT', name: 'Divyanshu Tripathi', project: 'Residential Solar Panel Installation', rating: 4,
    text: 'Good quality panels and neat wiring. Minor delay in the start but the result is great.' },
];

function MyReviews({ onBack }) {
  return (
    <PageShell title="My Reviews" onBack={onBack}>
      <div className="ma-rating-card">
        <p className="ma-rating-title">Our Reviews</p>
        {RATING_BREAKDOWN.map((r) => (
          <div key={r.stars} className="ma-rating-row">
            <b className="ma-rating-num">{r.stars}</b>
            <Stars value={r.stars} solid />
            <span className="ma-rating-count">{r.count}</span>
          </div>
        ))}
      </div>

      <h3 className="ma-all-title">ALL REVIEWS</h3>
      {REVIEWS.map((r) => (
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
const dlpBase = {
  dspId: 'DSP-09397',
  filed: '14 Oct 2026',
  project: 'Solar Roof - 5kW',
  category: 'Rooftop Solar',
  vendor: 'Greentech Colutions',
  reasonTitle: 'Not Working Properly',
  reason: 'The installation was scheduled for 28 Sep but has not been completed. Vendor has not responded to follow-up messages.',
  evidence: [
    { name: 'invoice.pdf', size: '2.4 MB', icon: 'clip' },
    { name: 'site-photo.jpg', size: '1.8 MB', icon: 'image' },
  ],
  reviewDate: '16 Oct 2026',
  expected: '22 Oct 2026',
  resolvedOn: null,
};

const INITIAL_DLP = [
  { ...dlpBase, id: 'r1', status: 'new', title: 'Solar Array - 10 kW', ref: 'ZBE-99201', issue: 'Inverter Charging Issue', timeLeft: '12: 32 Hr Left' },
  { ...dlpBase, id: 'r2', status: 'progress', title: 'Solar Array - 10 kW', ref: 'ZBE-99202', issue: 'Panel Output Drop', timeLeft: '2 Days Left', dspId: 'DSP-09398', reviewedOn: todayLabel() },
  { ...dlpBase, id: 'r3', status: 'resolved', title: 'Solar Array - 10 kW', ref: 'ZBE-99203', issue: 'Wiring Fault', resolvedOn: '24 Oct 2026', dspId: 'DSP-09399' },
];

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
  const [list, setList] = useState(INITIAL_DLP);
  const [tab, setTab] = useState('new');
  const [activeId, setActiveId] = useState(null);
  const [resolving, setResolving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [files, setFiles] = useState([]);
  const [note, setNote] = useState('');
  const fileRef = useRef(null);

  const patch = (id, changes) =>
    setList((l) => l.map((r) => (r.id === id ? { ...r, ...changes } : r)));
  const count = (s) => list.filter((r) => r.status === s).length;
  const active = list.find((r) => r.id === activeId);

  const closeResolve = () => {
    setResolving(false);
    setFiles([]);
    setNote('');
  };

  const confirmResolve = () => {
    patch(activeId, { status: 'resolved', resolvedOn: todayLabel(), resolveNote: note });
    closeResolve();
    setSuccess(true);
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
        <button type="button" className="ma-primary-btn ma-resolve" onClick={() => patch(active.id, { status: 'progress', reviewedOn: todayLabel() })}>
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
          evidence={active.evidence}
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
              <button type="button" className="ma-solid-btn" onClick={confirmResolve}>Yes, Continue</button>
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

        {items.length === 0 && <p className="ma-empty">No requests here.</p>}

        {items.map((r) => (
          <article key={r.id} className="ma-bid ma-bid-flat">
            <div className="ma-bid-top">
              <span className={`ma-badge ${DLP_BADGE[r.status].cls}`}>{DLP_BADGE[r.status].label}</span>
              {r.status === 'new' && (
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
const nowTime = () =>
  new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

const INITIAL_CHAT = [
  { id: 1, from: 'me', text: 'Can you share the pricing including installation and warranty?', time: '12:00 PM' },
  { id: 2, from: 'ai', text: 'Hi Chandra, thank you for selecting us. We can offer you high-efficiency Tier-1 panels.', time: '12:00 PM' },
];

// onSendMessage(text) -> (optional) Promise<string> : AI ka reply
function SupportChat({ onBack, onSendMessage }) {
  const [messages, setMessages] = useState(INITIAL_CHAT);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const listRef = useRef(null);
  const fileRef = useRef(null);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages]);

  const push = (msg) => setMessages((m) => [...m, { id: `${Date.now()}-${m.length}`, time: nowTime(), ...msg }]);

  const send = async () => {
    const t = text.trim();
    if (!t) return;
    push({ from: 'me', text: t });
    setText('');
    setError('');
    if (!onSendMessage) return;
    try {
      const reply = await onSendMessage(t);
      if (reply) push({ from: 'ai', text: reply });
    } catch (err) {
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
  const [sent, setSent] = useState(false);

  const submit = () => {
    if (onSubmit) onSubmit({ subject, description });
    setSubject('');
    setDescription('');
    setSent(true);
  };

  return (
    <PageShell title="Contact Us" onBack={onBack}>
      <label className="ma-label">Subject</label>
      <Dropdown
        placeholder="Select Subject"
        options={CONTACT_SUBJECTS}
        value={subject}
        onChange={(v) => { setSubject(v); setSent(false); }}
      />

      <label className="ma-label">Description</label>
      <textarea
        className="ma-textarea ma-textarea-lg"
        placeholder="Explain us here..."
        value={description}
        onChange={(e) => { setDescription(e.target.value); setSent(false); }}
      />

      {sent && <p className="ma-success-note">Thanks! Our team will get back to you soon.</p>}

      <button
        type="button"
        className="ma-primary-btn"
        disabled={!subject || !description.trim()}
        onClick={submit}
      >
        Submit
      </button>
    </PageShell>
  );
}

/* =====================================================================
   Legal pages: Terms & Conditions / About Us / Privacy Policy
   ===================================================================== */
// TODO: real content API / CMS se aayega — abhi placeholder text hai
const LEGAL_PLACEHOLDER = [
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Fusce aliquam malesuada velit, sit amet ornare purus ullamcorper ac. Sed a ligula non purus fermentum feugiat. Proin posuere turpis quam, ac auctor est convallis et. Maecenas eleifend felis ligula, non suscipit arcu pellentesque cursus.',
  'Duis risus sapien, placerat eu maximus sed, gravida in mi. Nullam suscipit leo non enim imperdiet aliquam. Sed cursus, dui auctor tempus sagittis, ipsum leo sagittis velit, at fermentum velit orci in risus. Praesent viverra egestas tempus.',
  'Aliquam erat volutpat. Nullam mollis pellentesque semper. Nullam ac ligula nunc. Suspendisse potenti. Sed mollis sem sit amet sapien varius porta. Aliquam in blandit quam. Cras eleifend turpis vel enim fermentum maximus.',
];

const LEGAL_PAGES = {
  terms: { title: 'Terms & Conditions', paragraphs: LEGAL_PLACEHOLDER },
  about: { title: 'About Us', paragraphs: LEGAL_PLACEHOLDER },
  privacy: { title: 'Privacy Policy', paragraphs: LEGAL_PLACEHOLDER },
};

function LegalPage({ kind, onBack }) {
  const page = LEGAL_PAGES[kind];
  return (
    <PageShell title={page.title} onBack={onBack}>
      <div className="ma-legal">
        {page.paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    </PageShell>
  );
}

/* =====================================================================
   My Revenue
   ===================================================================== */
const formatINR = (n) => `₹${new Intl.NumberFormat('en-IN').format(n)}`;

const MONTH_TXNS = [
  { id: 'm1', title: 'Rooftop Solar', date: '17 Aug', ts: 4, ref: 'ZBE-99201', amount: 187000 },
  { id: 'm2', title: 'Rooftop Solar', date: '17 Aug', ts: 3, ref: 'ZBE-99201', amount: 187000 },
  { id: 'm3', title: 'Rooftop Solar', date: '17 Aug', ts: 2, ref: 'ZBE-99201', amount: 187000 },
  { id: 'm4', title: 'Rooftop Solar', date: '17 Aug', ts: 1, ref: 'ZBE-99201', amount: 187000 },
];
const LAST_TXNS = [
  { id: 'l1', title: 'Wind Turbine', date: '26 Jul', ts: -1, ref: 'ZBE-99105', amount: 240000 },
  { id: 'l2', title: 'Rooftop Solar', date: '11 Jul', ts: -2, ref: 'ZBE-99106', amount: 150000 },
];

const REVENUE = {
  month: { label: 'THIS MONTH', balance: 1245000, txns: MONTH_TXNS },
  last: { label: 'LAST MONTH', balance: 860000, txns: LAST_TXNS },
  year: { label: 'THIS YEAR', balance: 9640000, txns: [...MONTH_TXNS, ...LAST_TXNS] },
};

const SORT_OPTIONS = [
  { key: 'newest', label: 'Newest first' },
  { key: 'oldest', label: 'Oldest first' },
  { key: 'high', label: 'Highest amount' },
  { key: 'low', label: 'Lowest amount' },
];

function MyRevenue({ onBack }) {
  const [period, setPeriod] = useState('month');
  const [sort, setSort] = useState('newest');
  const [filterOpen, setFilterOpen] = useState(false);
  const [periodOpen, setPeriodOpen] = useState(false);
  const filterRef = useRef(null);
  const periodRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (filterRef.current && !filterRef.current.contains(e.target)) setFilterOpen(false);
      if (periodRef.current && !periodRef.current.contains(e.target)) setPeriodOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const data = REVENUE[period];
  const txns = [...data.txns].sort((a, b) => {
    if (sort === 'oldest') return a.ts - b.ts;
    if (sort === 'high') return b.amount - a.amount;
    if (sort === 'low') return a.amount - b.amount;
    return b.ts - a.ts;
  });

  return (
    <PageShell title="My Revenue" onBack={onBack}>
      <section className="ma-balance">
        <div className="ma-balance-top">
          <span className="ma-balance-label">
            <Icon name="wallet" /> REVENUE BALANCE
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
                {Object.entries(REVENUE).map(([key, p]) => (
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
        <p className="ma-balance-amount">{formatINR(data.balance)}</p>
      </section>

      <div className="ma-txn-head">
        <h3 className="ma-txn-title">ALL TRANSACTIONS</h3>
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

      {txns.length === 0 && <p className="ma-empty">No transactions yet.</p>}
      <ul className="ma-txn-list">
        {txns.map((t) => (
          <li key={t.id} className="ma-txn">
            <div className="ma-txn-text">
              <b>{t.title}</b>
              <small>{t.date} • ID: {t.ref}</small>
            </div>
            <b className="ma-txn-amount">{formatINR(t.amount)}</b>
          </li>
        ))}
      </ul>
    </PageShell>
  );
}

/* ---------- Main: My Account ---------- */
// onItemClick(key): jo pages abhi nahi bane (revenue, bank, kyc, dlp, reviews, language, support, legal)
// onSwitchToCustomer / onLogout: parent handle karega
export default function VendorMyAccount({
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
}) {
  const [view, setView] = useState('menu'); // menu | edit-profile | company | saved-bids | disputes | dispute-details
  const [disputes, setDisputes] = useState(INITIAL_DISPUTES);
  const [activeDispute, setActiveDispute] = useState(null);
  const [vendorUser, setVendorUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('user') || '{}'); } catch { return {}; }
  });

  useEffect(() => {
    const syncUser = () => {
      try { setVendorUser(JSON.parse(localStorage.getItem('user') || '{}')); } catch {}
    };
    window.addEventListener('storage', syncUser);
    window.addEventListener('userProfileUpdated', syncUser);

    authApi.getMe().then((res) => {
      if (res?.data?.user) {
        setVendorUser(res.data.user);
        const local = JSON.parse(localStorage.getItem('user') || '{}');
        localStorage.setItem('user', JSON.stringify({ ...local, ...res.data.user }));
      }
    }).catch(console.error);

    return () => {
      window.removeEventListener('storage', syncUser);
      window.removeEventListener('userProfileUpdated', syncUser);
    };
  }, []);

  const getInitials = (u) => {
    const name = u?.company_name || u?.full_name || '';
    if (!name) return 'VB';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const toMenu = () => setView('menu');

  const handleItem = (key) => {
    switch (key) {
      case 'edit-profile':
      case 'company':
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

  const resolveDispute = (id) => {
    const today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    setDisputes((list) =>
      list.map((d) => (d.id === id ? { ...d, status: 'closed', resolvedOn: today } : d))
    );
    setView('disputes');
  };

  if (view === 'revenue') return <MyRevenue onBack={toMenu} />;
  if (view === 'support') return <SupportChat onBack={toMenu} onSendMessage={onSendMessage} />;
  if (view === 'contact') return <ContactUs onBack={toMenu} onSubmit={onSubmitContact} />;
  if (view === 'terms' || view === 'about' || view === 'privacy')
    return <LegalPage kind={view} onBack={toMenu} />;
  if (view === 'bank') return <BankAccounts onBack={toMenu} onChange={onBankChange} />;
  if (view === 'kyc') return <KycDocuments onBack={toMenu} onSave={onSaveKyc} />;
  if (view === 'language')
    return (
      <LanguageSelect
        onBack={toMenu}
        onContinue={(code) => { if (onLanguageChange) onLanguageChange(code); toMenu(); }}
      />
    );
  if (view === 'reviews') return <MyReviews onBack={toMenu} />;
  if (view === 'dlp')
    return (
      <DlpRequests
        onBack={toMenu}
        onGoHome={onGoHome}
        onViewProject={onViewProject}
        onNeedHelp={onNeedHelp}
      />
    );
  if (view === 'edit-profile') return <EditProfile onBack={toMenu} onSave={onSaveProfile} />;
  if (view === 'company') return <CompanyInfo onBack={toMenu} onSave={onSaveCompany} />;
  if (view === 'saved-bids')
    return <SavedBids onBack={toMenu} onSubmitBid={onSubmitBid} onViewDetails={onViewBidDetails} />;
  if (view === 'disputes')
    return (
      <Disputes
        disputes={disputes}
        onBack={toMenu}
        onOpen={(id) => { setActiveDispute(id); setView('dispute-details'); }}
      />
    );
  if (view === 'dispute-details') {
    const d = disputes.find((x) => x.id === activeDispute);
    if (d)
      return (
        <DisputeDetails
          dispute={d}
          onBack={() => setView('disputes')}
          onResolve={resolveDispute}
          onNeedHelp={onNeedHelp}
        />
      );
  }

  return (
    <div className="ma-wrap">
      <section className="ma-card ma-outer">
        <h1 className="ma-heading ma-heading-in-card">My Account</h1>

        {/* Dynamic Vendor Profile Summary Card */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
          padding: '16px',
          background: 'var(--primary-50, #f0fdf4)',
          borderRadius: '12px',
          marginBottom: '20px',
          cursor: 'pointer',
          border: '1px solid #bbf7d0'
        }} onClick={() => setView('company')}>
          <div style={{
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            backgroundColor: '#16a34a',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '20px',
            fontWeight: '700',
            overflow: 'hidden',
            flexShrink: 0
          }}>
            {vendorUser.avatar_url ? (
              <img src={vendorUser.avatar_url} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              getInitials(vendorUser)
            )}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h3 style={{ margin: '0 0 4px 0', fontSize: '18px', fontWeight: '700', color: '#111827', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
              {vendorUser.company_name || vendorUser.full_name || 'Vendor Partner'}
            </h3>
            <p style={{ margin: '0 0 4px 0', fontSize: '14px', color: '#4b5563' }}>
              {vendorUser.phone_number ? (vendorUser.phone_number.startsWith('+') ? vendorUser.phone_number : `+91 ${vendorUser.phone_number}`) : ''}
              {vendorUser.email ? ` • ${vendorUser.email}` : ''}
            </p>
            <span style={{
              display: 'inline-block',
              fontSize: '11px',
              fontWeight: '600',
              padding: '2px 8px',
              backgroundColor: '#dcfce7',
              color: '#15803d',
              borderRadius: '999px',
              textTransform: 'uppercase'
            }}>
              {vendorUser.role === 'vendor' ? 'Verified Vendor' : 'Partner'}
            </span>
          </div>
          <button type="button" style={{
            border: 'none',
            background: 'none',
            color: '#16a34a',
            fontWeight: '600',
            fontSize: '14px',
            cursor: 'pointer'
          }}>
            Edit →
          </button>
        </div>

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
      </section>
    </div>
  );
}