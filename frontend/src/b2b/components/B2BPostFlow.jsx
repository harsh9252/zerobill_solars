import React, { useState, useRef, useEffect } from 'react';
import '../../vendor/styles/VendorMain.css';
import '../styles/B2BDashboard.css';
import '../styles/B2BMyMarketplace.css';
import '../styles/B2BPostFlow.css';
import CustomDropdown from '../../components/CustomDropdown';
import { getCategories } from '../../api/public.js';
import {
  BackIcon, PinIcon, BoltIcon, DocIcon, EditIcon, UploadIcon,
  LocateIcon, ChevronRightIcon, ArrowRightIcon, PlusCircleIcon, CloseIcon,
} from './B2BIcons';

const sideImage = '/login-images/1.jpg';

const DEFAULT_PRODUCTS = [
  'Solar Panels',
  'Inverter',
  'Battery',
  'Cabling',
  'Windmill',
  'Mounting Structure',
].map((p) => ({ value: p, label: p }));

const DEFAULT_PROPERTIES = [
  { value: 'Residential Property', sub: 'Single family household setup' },
  { value: 'Commercial Property', sub: 'Shops, offices and showrooms' },
  { value: 'Industrial Property', sub: 'Factories and warehouses' },
  { value: 'Agricultural Land', sub: 'Farms and irrigation setups' },
];

const TOTAL_STEPS = 4;
const sizeMB = (f) => `${(f.size / (1024 * 1024)).toFixed(1)} MB`;

/* ---------- Shared pieces ---------- */
function Shell({ onBack, step, children }) {
  return (
    <div className="b2b-pf" role="dialog" aria-modal="true">
      <div className="b2b-pf-img" style={{ backgroundImage: `url(${sideImage})` }} />
      <div className="b2b-pf-panel">
        <div className="b2b-pf-inner">
          <div className="b2b-pf-top">
            <button type="button" className="b2b-pf-back" aria-label="Back" onClick={onBack}>
              <BackIcon />
            </button>
            {step && (
              <div className="b2b-pf-progress">
                <span className="b2b-pf-steptext">Step {step} of {TOTAL_STEPS}</span>
                <span className="b2b-pf-bar"><span style={{ width: `${(step / TOTAL_STEPS) * 100}%` }} /></span>
              </div>
            )}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

function Heading({ title, sub, question }) {
  return (
    <>
      <div>
        <h2 className="b2b-pf-title">{title}</h2>
        {sub && <p className="b2b-pf-sub">{sub}</p>}
      </div>
      {question && <h3 className="b2b-pf-question">{question}</h3>}
    </>
  );
}

function ContinueBtn({ label = 'Continue', onClick, disabled }) {
  return (
    <div className="b2b-pf-footer">
      <button type="button" className="vm-btn solid wide b2b-submit" onClick={onClick} disabled={disabled}>
        {label}
        {label === 'Continue' && <span className="b2b-submit-arrow"><ArrowRightIcon /></span>}
      </button>
    </div>
  );
}

function UploadBox({ files, onChange }) {
  const ref = useRef(null);
  const handle = (e) => {
    const max = 10 * 1024 * 1024; // 10MB
    onChange(Array.from(e.target.files).filter((f) => f.size <= max));
  };
  return (
    <>
      <button type="button" className="b2b-upload" onClick={() => ref.current?.click()}>
        <span className="b2b-upload-icon"><UploadIcon /></span>
        <b>Tap to upload</b>
        <small>Supports PDF, JPG, PNG up to 10MB</small>
        {files.length > 0 && <small className="b2b-upload-files">{files.map((f) => f.name).join(', ')}</small>}
      </button>
      <input ref={ref} type="file" accept=".pdf,.jpg,.jpeg,.png" multiple hidden onChange={handle} />
    </>
  );
}

function Notes({ value, onChange }) {
  return (
    <label className="b2b-field">
      <span className="b2b-section-label">ADDITIONAL NOTES</span>
      <textarea
        className="b2b-textarea"
        placeholder="Add any specific notes or roof conditions (optional)"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function LocationInput({ value, onChange, placeholder = 'Enter location' }) {
  return (
    <div className="b2b-pf-search">
      <span className="b2b-pf-search-icon"><PinIcon /></span>
      <input type="text" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function LocationStep({ value, onChange }) {
  const useCurrent = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (p) => onChange(`Current location (${p.coords.latitude.toFixed(4)}, ${p.coords.longitude.toFixed(4)})`),
      () => {}
    );
  };
  return (
    <>
      <LocationInput value={value} onChange={onChange} placeholder="Search for your area, street or city..." />
      <div className="b2b-pf-map"><span className="b2b-pf-map-pin"><PinIcon /></span></div>
      <div className="b2b-pf-or"><span>or search manually</span></div>
      <button type="button" className="b2b-pf-locate" onClick={useCurrent}>
        <span className="b2b-pf-locate-icon"><LocateIcon /></span>
        Use current location
        <span className="b2b-pf-locate-arrow"><ChevronRightIcon /></span>
      </button>
    </>
  );
}

/* Review card: label + Edit + children */
function ReviewCard({ label, onEdit, children }) {
  return (
    <section className="b2b-section">
      <div className="b2b-pf-cardhead">
        <p className="b2b-section-label">{label}</p>
        {onEdit && (
          <button type="button" className="b2b-pf-edit" onClick={onEdit}>
            <span className="b2b-pf-edit-icon"><EditIcon /></span>Edit
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

function Row({ Icon, title, sub }) {
  return (
    <div className="b2b-row">
      <span className="b2b-icon-box"><Icon /></span>
      <div className="b2b-row-text">
        <b>{title}</b>
        {sub && <small>{sub}</small>}
      </div>
    </div>
  );
}

function FilesList({ files }) {
  if (!files.length) return <small className="b2b-pf-empty">No documents uploaded</small>;
  return files.map((f) => (
    <Row key={f.name + f.size} Icon={DocIcon} title={f.name} sub={`${sizeMB(f)} • Ready to upload`} />
  ));
}

/* ---------- Flow 1: Post Your Requirement (4 steps + review) ---------- */
function RequirementFlow({ productOptions, propertyOptions, onClose, onSubmit, submitting, serverError }) {
  const [step, setStep] = useState(1);
  const [review, setReview] = useState(false);
  const [editing, setEditing] = useState(false);
  const [data, setData] = useState({
    title: '',
    items: [{ product: '', qty: '' }],
    property: '',
    location: '',
    files: [],
    notes: '',
  });

  const set = (patch) => setData((d) => ({ ...d, ...patch }));
  const setItem = (i, patch) =>
    setData((d) => ({ ...d, items: d.items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)) }));
  const addItem = () => setData((d) => ({ ...d, items: [...d.items, { product: '', qty: '' }] }));
  const removeItem = (i) => setData((d) => ({ ...d, items: d.items.filter((_, idx) => idx !== i) }));

  const canNext = {
    1: data.title.trim() && data.items.every((it) => it.product && Number(it.qty) > 0),
    2: !!data.property,
    3: !!data.location.trim(),
    4: true,
  }[step];

  const goEdit = (s) => {
    setEditing(true);
    setReview(false);
    setStep(s);
  };

  const next = () => {
    if (editing) {
      setEditing(false);
      setReview(true);
    } else if (step < TOTAL_STEPS) setStep(step + 1);
    else setReview(true);
  };

  const back = () => {
    if (review) setReview(false);
    else if (editing) {
      setEditing(false);
      setReview(true);
    } else if (step > 1) setStep(step - 1);
    else onClose();
  };

  if (review) {
    const prop = propertyOptions.find((p) => p.value === data.property);
    return (
      <Shell onBack={back}>
        <Heading title="Review your project requirements" sub="Enter your business details accordingly." />
        {serverError && <p style={{ color: '#dc2626', fontSize: '12px' }}>{serverError}</p>}
        <ReviewCard label="LOCATION" onEdit={() => goEdit(3)}>
          <Row Icon={PinIcon} title={data.location} />
        </ReviewCard>
        <ReviewCard label="REQUIREMENT" onEdit={() => goEdit(1)}>
          {data.items.map((it, i) => (
            <React.Fragment key={i}>
              {i > 0 && <div className="b2b-sep" />}
              <Row Icon={BoltIcon} title={it.product} sub={`${it.qty} Unit`} />
            </React.Fragment>
          ))}
          {prop && (
            <>
              <div className="b2b-sep" />
              <Row Icon={BoltIcon} title={prop.value} sub={prop.sub} />
            </>
          )}
        </ReviewCard>
        <ReviewCard label="DOCUMENTS" onEdit={() => goEdit(4)}>
          <FilesList files={data.files} />
          {data.notes.trim() && (
            <>
              <div className="b2b-sep" />
              <Row Icon={DocIcon} title="Additional notes" sub={data.notes.trim()} />
            </>
          )}
        </ReviewCard>
        <ContinueBtn label={submitting ? 'Posting...' : 'Post Project'} disabled={submitting} onClick={() => onSubmit(data)} />
      </Shell>
    );
  }

  return (
    <Shell onBack={back} step={step}>
      <Heading title="Post Requirement" sub="Enter your business details accordingly." />

      {step === 1 && (
        <>
          <h3 className="b2b-pf-question">What Product are you looking for?</h3>
          <label className="b2b-field">
            <span className="b2b-section-label">REQUIREMENT POST TITLE</span>
            <input
              className="b2b-pf-input"
              type="text"
              placeholder="e.g., Rooftop Solar for 3-Bedroom Home"
              value={data.title}
              onChange={(e) => set({ title: e.target.value })}
            />
          </label>

          <p className="b2b-section-label">SELECT WHAT YOU NEED:</p>
          {data.items.map((it, i) => (
            <div key={i} className="b2b-pf-itemrow">
              <CustomDropdown
                label="Product / Requirement"
                placeholder="e.g. Solar Panels"
                options={productOptions}
                value={it.product}
                onChange={(v) => setItem(i, { product: v })}
              />
              <div className="b2b-field">
                <span className="b2b-label">Add Quantity</span>
                <input
                  className="b2b-pf-input"
                  type="text"
                  inputMode="numeric"
                  placeholder="e.g. 123"
                  value={it.qty}
                  onChange={(e) => setItem(i, { qty: e.target.value.replace(/\D/g, '') })}
                />
              </div>
              {data.items.length > 1 && (
                <button type="button" className="b2b-pf-remove" aria-label="Remove" onClick={() => removeItem(i)}>
                  <CloseIcon />
                </button>
              )}
            </div>
          ))}
          <button type="button" className="b2b-pf-addmore" onClick={addItem}>
            Add More
            <span className="b2b-pf-addmore-icon"><PlusCircleIcon /></span>
          </button>
        </>
      )}

      {step === 2 && (
        <>
          <h3 className="b2b-pf-question">What type of property is it?</h3>
          <div className="b2b-pf-options">
            {propertyOptions.map((p) => (
              <button
                key={p.value}
                type="button"
                className={`b2b-pf-option ${data.property === p.value ? 'on' : ''}`}
                onClick={() => set({ property: p.value })}
              >
                <span className="b2b-icon-box"><BoltIcon /></span>
                <span className="b2b-row-text">
                  <b>{p.value}</b>
                  <small>{p.sub}</small>
                </span>
                <span className={`b2b-radio ${data.property === p.value ? 'on' : ''}`} />
              </button>
            ))}
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <h3 className="b2b-pf-question">Where is your project located?</h3>
          <LocationStep value={data.location} onChange={(v) => set({ location: v })} />
        </>
      )}

      {step === 4 && (
        <>
          <h3 className="b2b-pf-question">About your project</h3>
          <div className="b2b-field">
            <span className="b2b-section-label">UPLOAD ROOF OR SITE PHOTOGRAPHS</span>
            <UploadBox files={data.files} onChange={(files) => set({ files })} />
          </div>
          <Notes value={data.notes} onChange={(notes) => set({ notes })} />
        </>
      )}

      <ContinueBtn onClick={next} disabled={!canNext} />
    </Shell>
  );
}

/* ---------- Flow 2: Create Available / Wanted Post (form + review) ---------- */
function PostFlow({ initialPost = null, onClose, onSubmit, submitting, serverError }) {
  const [review, setReview] = useState(false);
  const [data, setData] = useState({
    type: initialPost?.type || 'available',
    title: initialPost?.title || '',
    location: initialPost?.city || '',
    files: [],
    notes: initialPost?.desc || '',
  });
  const set = (patch) => setData((d) => ({ ...d, ...patch }));
  const typeLabel = data.type === 'available' ? 'Available' : 'Wanted';

  if (review) {
    return (
      <Shell onBack={() => setReview(false)}>
        <Heading title={`Review your ${typeLabel} Post`} sub="Review All Post related Information" />
        {serverError && <p style={{ color: '#dc2626', fontSize: '12px' }}>{serverError}</p>}
        <ReviewCard label="LOCATION" onEdit={() => setReview(false)}>
          <Row Icon={PinIcon} title={data.location} />
        </ReviewCard>
        <ReviewCard label="DOCUMENTS" onEdit={() => setReview(false)}>
          <FilesList files={data.files} />
        </ReviewCard>
        {data.notes.trim() && (
          <ReviewCard label="ADDITIONAL NOTES" onEdit={() => setReview(false)}>
            <p className="b2b-pf-notes">{data.notes.trim()}</p>
          </ReviewCard>
        )}
        <ContinueBtn label={submitting ? 'Submitting...' : initialPost ? 'Save Changes' : 'Submit Post'} disabled={submitting} onClick={() => onSubmit(data)} />
      </Shell>
    );
  }

  return (
    <Shell onBack={onClose} step={1}>
      <Heading title={initialPost ? 'Edit Post' : 'Post Requirement'} sub="Enter your business details accordingly." />
      <h3 className="b2b-pf-question">What are you posting?</h3>

      <div className="b2b-pf-toggle" role="tablist">
        {['available', 'wanted'].map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={data.type === t}
            className={data.type === t ? 'on' : ''}
            onClick={() => set({ type: t })}
          >
            {t === 'available' ? 'Available' : 'Wanted'}
          </button>
        ))}
      </div>

      <label className="b2b-field">
        <span className="b2b-section-label">POST TITLE</span>
        <input
          className="b2b-pf-input"
          type="text"
          placeholder="e.g., Mono PERC 545W Solar Panels"
          value={data.title}
          onChange={(e) => set({ title: e.target.value })}
        />
      </label>

      <label className="b2b-field">
        <span className="b2b-section-label">LOCATION</span>
        <LocationInput value={data.location} onChange={(v) => set({ location: v })} />
      </label>

      <div className="b2b-field">
        <span className="b2b-section-label">UPLOAD ROOF OR SITE PHOTOGRAPHS</span>
        <UploadBox files={data.files} onChange={(files) => set({ files })} />
      </div>

      <Notes value={data.notes} onChange={(notes) => set({ notes })} />

      <ContinueBtn onClick={() => setReview(true)} disabled={!data.location.trim()} />
    </Shell>
  );
}

/* mode: 'requirement' | 'post' */
export default function B2BPostFlow({ mode, initialPost = null, submitting = false, serverError = '', onClose, onSubmit }) {
  const [productOptions, setProductOptions] = useState(DEFAULT_PRODUCTS);
  const [propertyOptions, setPropertyOptions] = useState(DEFAULT_PROPERTIES);

  useEffect(() => {
    Promise.all([
      getCategories('b2b_product').catch(() => []),
      getCategories('b2b_property').catch(() => []),
    ]).then(([prods, props]) => {
      if (Array.isArray(prods) && prods.length) {
        setProductOptions(prods.map((p) => ({ value: p.label, label: p.label })));
      }
      if (Array.isArray(props) && props.length) {
        const subMap = Object.fromEntries(DEFAULT_PROPERTIES.map((d) => [d.value, d.sub]));
        setPropertyOptions(props.map((p) => ({ value: p.label, sub: subMap[p.label] || 'Solar setup' })));
      }
    });
  }, []);

  return mode === 'post'
    ? <PostFlow initialPost={initialPost} submitting={submitting} serverError={serverError} onClose={onClose} onSubmit={onSubmit} />
    : <RequirementFlow productOptions={productOptions} propertyOptions={propertyOptions} submitting={submitting} serverError={serverError} onClose={onClose} onSubmit={onSubmit} />;
}
