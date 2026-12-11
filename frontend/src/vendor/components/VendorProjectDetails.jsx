import React, { useState, useRef, useEffect, useCallback } from 'react';
import '../styles/VendorProjectDetails.css';
import '../styles/VendorResponsive.css';
import {
  getVendorProject,
  postProjectUpdate,
  uploadProjectDocuments,
  updateProjectMilestone,
  scheduleProjectDates,
  downloadProjectAgreement,
  downloadProjectFile,
  getProjectFileUrl,
} from '../../api/projects.js';
import {
  requestCompletion,
  resendCompletionOtp,
  verifyCompletionOtp,
} from '../../api/completion.js';
import { replyToReview } from '../../api/reviews.js';
import { AuthImage } from '../../components/AuthImage.jsx';

/* ---------- Icons ---------- */
const BackIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const MoreIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
    <circle cx="5" cy="12" r="1.8" />
    <circle cx="12" cy="12" r="1.8" />
    <circle cx="19" cy="12" r="1.8" />
  </svg>
);

const CameraIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <circle cx="12" cy="13.5" r="3.5" stroke="currentColor" strokeWidth="1.8" />
  </svg>
);

const ChatIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M20 4H4a1 1 0 00-1 1v13l4-3h13a1 1 0 001-1V5a1 1 0 00-1-1z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M8 9h8M8 12h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const RefreshIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M20 12a8 8 0 01-14 5.3M4 12a8 8 0 0114-5.3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M18 3v4h-4M6 21v-4h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ChevronRightIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const CheckIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M5 13l4 4L19 7" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const DocIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M7 3h7l4 4v14H7V3z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <path d="M10 12h5M10 16h5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const ShieldIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6l8-3z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

const HelpIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.2" />
    <path d="M9.5 9.5a2.5 2.5 0 114 2c-.9.6-1.5 1.1-1.5 2.2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="12" cy="17" r="1.2" fill="currentColor" />
  </svg>
);

const SunIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
    <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const CloseIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M7 7l10 10M17 7L7 17" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

const UploadIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ArrowRightIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const BigCheckIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M5 13l4 4L19 7" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const sharedDocs = ['Solar Warranty', 'Installation Photos', 'Inverter Warranty', 'Other'];
const approvalChecks = [
  { id: 1, title: 'Installation is complete', sub: 'All agreed work has been completed.' },
  { id: 2, title: 'Installation photos uploaded', sub: 'Photos clearly show the completed installation.' },
  { id: 3, title: 'Required documents shared', sub: 'Warranty and project documents are uploaded.' },
];

const OTP_LENGTH = 4;
const fmt = (n) => `₹${Math.round(Number(n || 0)).toLocaleString('en-IN')}`;
const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const toInputDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

/* ---------- Component ---------- */
export default function VendorProjectDetails({ project, onBack, onOpenChat }) {
  const projectCode = project.projectCode || project.code || project.id;
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Three dots dropdown
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Flow stage: null | 'payment' | 'approval' | 'otp' | 'update' | 'documents' | 'schedule' | 'allDocs'
  const [stage, setStage] = useState(null);
  // Success screen: null | 'milestone' | 'project' | 'update' | 'schedule'
  const [successType, setSuccessType] = useState(null);

  // Payment / Milestone modal
  const [payMode, setPayMode] = useState('full');
  const [amount, setAmount] = useState('');
  const [milestoneNote, setMilestoneNote] = useState('');
  const [files, setFiles] = useState([]);
  const fileInputRef = useRef(null);

  // Post Progress Update modal
  const [updTitle, setUpdTitle] = useState('');
  const [updDescription, setUpdDescription] = useState('');
  const [updProgress, setUpdProgress] = useState('');
  const [updFiles, setUpdFiles] = useState([]);
  const updFileRef = useRef(null);

  // Upload Document modal
  const [docType, setDocType] = useState('installation_photo');
  const [docTitle, setDocTitle] = useState('');
  const [docFiles, setDocFiles] = useState([]);
  const docFileRef = useRef(null);

  // Schedule modal
  const [schedStart, setSchedStart] = useState('');
  const [schedEnd, setSchedEnd] = useState('');
  const [schedNote, setSchedNote] = useState('');

  // Approval modal
  const [approvalFiles, setApprovalFiles] = useState([]);
  const approvalInputRef = useRef(null);

  // OTP modal
  const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(''));
  const [otpError, setOtpError] = useState('');
  const [otpLocked, setOtpLocked] = useState(false);
  const [otpResendMsg, setOtpResendMsg] = useState('');
  const [resendingOtp, setResendingOtp] = useState(false);

  // Review reply
  const [replyText, setReplyText] = useState('');
  const [replySubmitting, setReplySubmitting] = useState(false);
  const [replyError, setReplyError] = useState('');
  const otpRefs = useRef([]);

  const loadDetail = useCallback(async () => {
    if (!projectCode) return;
    try {
      setLoading(true);
      const data = await getVendorProject(projectCode);
      setDetail(data);
    } catch (err) {
      setActionError(err.message || 'Failed to load project details');
    } finally {
      setLoading(false);
    }
  }, [projectCode]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (stage === 'otp') {
      setTimeout(() => otpRefs.current[0]?.focus(), 50);
    }
  }, [stage]);

  const activeData = detail || project.raw || project;
  const value = Number(activeData.totalAmount ?? project.value ?? 0);
  const progress = Number(activeData.progressPct ?? project.progress ?? 0);
  const milestones = detail?.milestones || [];
  const documents = detail?.documents || [];
  const updates = detail?.updates || [];
  const customer = activeData.customer || project.customer || { fullName: 'Customer' };
  const customerName = customer.fullName || customer.name || 'Customer';

  const isDoneStatus = (s) => ['paid', 'verified', 'completed'].includes(s);
  const allDone = activeData.status === 'completed' || (milestones.length > 0 && milestones.every((m) => isDoneStatus(m.status)));
  const isCompleted = activeData.status === 'completed';

  const nextMs = milestones.find((m) => !isDoneStatus(m.status)) || null;
  
  // If all milestones are done but project not completed, find the final milestone for completion approval
  const finalMilestone = milestones.find((m) => m.isFinal);
  const canRequestCompletion = !isCompleted && allDone && finalMilestone && activeData.status !== 'completion_requested';
  const nextAmount = nextMs ? Number(nextMs.amount || (value * nextMs.percent) / 100) : 0;
  const hasProof = Boolean(nextMs && nextMs.proofs && nextMs.proofs.length > 0);

  const received = payMode === 'full' ? nextAmount : Number(amount || 0);
  const balance = Math.max(nextAmount - received, 0);
  const canSubmit = hasProof || payMode === 'full' || Number(amount) > 0;

  const otpValue = otp.join('');
  const otpComplete = otpValue.length === OTP_LENGTH;

  const resetPayment = () => {
    setPayMode('full');
    setAmount('');
    setMilestoneNote('');
    setFiles([]);
  };

  const resetOtp = () => {
    setOtp(Array(OTP_LENGTH).fill(''));
    setOtpError('');
    setOtpLocked(false);
    setOtpResendMsg('');
  };

  const closeAll = () => {
    setStage(null);
    setActionError('');
    resetPayment();
    resetOtp();
    setApprovalFiles([]);
    setUpdFiles([]);
    setDocFiles([]);
  };

  const openModal = () => {
    if (!nextMs) return;
    setActionError('');
    resetPayment();
    resetOtp();
    setApprovalFiles([]);
    if (nextMs.isFinal && activeData.status === 'completion_requested') {
      setStage('otp');
    } else {
      setStage(nextMs.isFinal ? 'approval' : 'payment');
    }
  };

  const openUpdateModal = () => {
    setActionError('');
    setUpdTitle('');
    setUpdDescription('');
    setUpdProgress(String(progress));
    setUpdFiles([]);
    setStage('update');
  };

  const openDocModal = () => {
    setActionError('');
    setDocType('installation_photo');
    setDocTitle('');
    setDocFiles([]);
    setStage('documents');
  };

  const openScheduleModal = () => {
    setMenuOpen(false);
    setActionError('');
    setSchedStart(toInputDate(activeData.scheduledStart));
    setSchedEnd(toInputDate(activeData.expectedCompletionAt));
    setSchedNote('');
    setStage('schedule');
  };

  /* ----- Milestone step ----- */
  const handleFiles = (e) => {
    const maxSize = 10 * 1024 * 1024;
    setFiles(Array.from(e.target.files || []).filter((f) => f.size <= maxSize));
  };

  const handleMarkCompleted = async () => {
    if (!canSubmit || !nextMs || submitting) return;
    try {
      setSubmitting(true);
      setActionError('');
      const updated = await updateProjectMilestone(projectCode, nextMs.id, {
        status: 'completed',
        payMode,
        receivedAmount: received,
        note: milestoneNote.trim() || undefined,
        files,
      });
      setDetail(updated);
      setStage(null);
      setSuccessType('milestone');
    } catch (err) {
      setActionError(err.message || 'Failed to update milestone');
    } finally {
      setSubmitting(false);
    }
  };

  /* ----- Progress update submit ----- */
  const handlePostUpdate = async () => {
    if (submitting) return;
    try {
      setSubmitting(true);
      setActionError('');
      const updated = await postProjectUpdate(projectCode, {
        title: updTitle.trim() || 'Progress Update',
        description: updDescription.trim(),
        progressPct: updProgress !== '' ? Number(updProgress) : undefined,
        files: updFiles,
      });
      setDetail(updated);
      setStage(null);
      setSuccessType('update');
    } catch (err) {
      setActionError(err.message || 'Failed to post update');
    } finally {
      setSubmitting(false);
    }
  };

  /* ----- Document upload submit ----- */
  const handleUploadDocuments = async () => {
    if (submitting || docFiles.length === 0) return;
    try {
      setSubmitting(true);
      setActionError('');
      await uploadProjectDocuments(projectCode, {
        docType,
        title: docTitle.trim() || undefined,
        files: docFiles,
      });
      await loadDetail();
      setStage(null);
    } catch (err) {
      setActionError(err.message || 'Failed to upload documents');
    } finally {
      setSubmitting(false);
    }
  };

  /* ----- Schedule dates submit ----- */
  const handleScheduleSubmit = async () => {
    if (submitting) return;
    try {
      setSubmitting(true);
      setActionError('');
      const updated = await scheduleProjectDates(projectCode, {
        scheduledStart: schedStart || undefined,
        expectedCompletionAt: schedEnd || undefined,
        note: schedNote.trim() || undefined,
      });
      setDetail(updated);
      setStage(null);
      setSuccessType('schedule');
    } catch (err) {
      setActionError(err.message || 'Failed to update schedule');
    } finally {
      setSubmitting(false);
    }
  };

  /* ----- Approval step ----- */
  const handleApprovalFiles = (e) => {
    const maxSize = 10 * 1024 * 1024;
    setApprovalFiles(Array.from(e.target.files || []).filter((f) => f.size <= maxSize));
  };

  const handleApprovalYes = async () => {
    if (submitting) return;
    try {
      setSubmitting(true);
      setActionError('');
      await requestCompletion(projectCode, {
        documents: approvalFiles,
        note: 'Installation completed and submitted for customer inspection.',
      });
      await loadDetail();
      resetOtp();
      setStage('otp');
    } catch (err) {
      setActionError(err.message || 'Failed to request completion OTP');
    } finally {
      setSubmitting(false);
    }
  };

  /* ----- OTP step ----- */
  const handleOtpChange = (index, raw) => {
    const digit = raw.replace(/\D/g, '').slice(-1);
    setOtpError('');
    setOtp((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });
    if (digit && index < OTP_LENGTH - 1) otpRefs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
    if (e.key === 'ArrowLeft' && index > 0) otpRefs.current[index - 1]?.focus();
    if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) otpRefs.current[index + 1]?.focus();
    if (e.key === 'Enter' && otpComplete) handleVerifyOtp();
  };

  const handleOtpPaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!pasted) return;
    e.preventDefault();
    const next = Array(OTP_LENGTH).fill('');
    pasted.split('').forEach((d, i) => (next[i] = d));
    setOtp(next);
    setOtpError('');
    otpRefs.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus();
  };

  const handleVerifyOtp = async () => {
    if (!otpComplete || submitting || otpLocked) return;
    try {
      setSubmitting(true);
      setOtpError('');
      setOtpResendMsg('');
      await verifyCompletionOtp(projectCode, otpValue);
      await loadDetail();
      setStage(null);
      setSuccessType('project');
    } catch (err) {
      const errMeta = Array.isArray(err.errors) ? err.errors[0] : null;
      if (errMeta?.locked) {
        setOtpLocked(true);
      }
      setOtpError(err.message || 'Invalid completion OTP. Please verify with the customer.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendCompletionOtp = async () => {
    if (resendingOtp) return;
    try {
      setResendingOtp(true);
      setOtpError('');
      setOtpResendMsg('');
      await resendCompletionOtp(projectCode);
      setOtpLocked(false);
      setOtp(Array(OTP_LENGTH).fill(''));
      setOtpResendMsg('A new completion OTP has been sent to the customer.');
      setTimeout(() => otpRefs.current[0]?.focus(), 50);
    } catch (err) {
      setOtpError(err.message || 'Could not resend completion OTP yet.');
    } finally {
      setResendingOtp(false);
    }
  };

  const handleReplySubmit = async (e) => {
    e.preventDefault();
    if (!detail?.review?.id || !replyText.trim() || replySubmitting) return;
    try {
      setReplySubmitting(true);
      setReplyError('');
      await replyToReview(detail.review.id, replyText.trim());
      setReplyText('');
      await loadDetail();
    } catch (err) {
      setReplyError(err.message || 'Failed to post reply');
    } finally {
      setReplySubmitting(false);
    }
  };

  const handleGoBackToProject = () => {
    setSuccessType(null);
    resetPayment();
    resetOtp();
    setApprovalFiles([]);
    loadDetail();
  };

  const handleChat = () => {
    if (onOpenChat) onOpenChat(activeData);
  };

  const handleDownloadAgreement = async () => {
    setMenuOpen(false);
    try {
      await downloadProjectAgreement(projectCode, `${projectCode}-agreement.pdf`);
    } catch (err) {
      alert(err.message || 'Unable to download agreement');
    }
  };

  const imageDocs = documents.filter((d) => d.mimeType?.startsWith('image/') || d.docType === 'installation_photo');
  const previewImages = imageDocs.slice(0, 3);
  const extraDocsCount = Math.max(0, documents.length - previewImages.length);

  return (
    <>
      <div className="vpd">
        {/* Header */}
        <div className="vpd-head">
          <button type="button" className="vpd-back" onClick={onBack}>
            <BackIcon />
          </button>
          <div className="vpd-head-text">
            <h1 className="vpd-title">{isCompleted ? 'Project Completed' : activeData.title}</h1>
            <p className="vpd-sub">
              {activeData.systemType ? activeData.systemType.replace(/_/g, ' ') : 'Rooftop Solar'} • ID: {projectCode}
            </p>
          </div>

          {/* Three dots + dropdown */}
          <div className="vpd-menu-wrap" ref={menuRef}>
            <button type="button" className="vpd-more" onClick={() => setMenuOpen((o) => !o)}>
              <MoreIcon />
            </button>

            {menuOpen && (
              <div className="vpd-menu">
                <button type="button" className="vpd-menu-item" onClick={handleDownloadAgreement}>
                  <span className="vpd-menu-icon"><DocIcon /></span>
                  Download Agreement PDF
                </button>
                <div className="vpd-menu-divider" />
                {!isCompleted && (
                  <>
                    <button type="button" className="vpd-menu-item" onClick={openScheduleModal}>
                      <span className="vpd-menu-icon"><RefreshIcon /></span>
                      Schedule Installation Dates
                    </button>
                    <div className="vpd-menu-divider" />
                  </>
                )}
                <button type="button" className="vpd-menu-item" onClick={() => { setMenuOpen(false); openDocModal(); }}>
                  <span className="vpd-menu-icon"><ShieldIcon /></span>
                  Upload Documents
                </button>
                <div className="vpd-menu-divider" />
                <button type="button" className="vpd-menu-item" onClick={() => { setMenuOpen(false); handleChat(); }}>
                  <span className="vpd-menu-icon"><HelpIcon /></span>
                  Message Customer
                </button>
              </div>
            )}
          </div>
        </div>

        {loading && !detail && (
          <section className="vpd-card">
            <p style={{ margin: 0, color: '#6b7280', fontSize: '14px' }}>Loading project execution details...</p>
          </section>
        )}

        {/* Project status */}
        <section className="vpd-card">
          <div className="vpd-card-head">
            <span className="vpd-label">PROJECT STATUS</span>
            {isCompleted ? (
              <span className="vpd-pill green">COMPLETED</span>
            ) : (
              <span className="vpd-pill amber">
                EST. COMPLETION: {activeData.expectedCompletionAt ? fmtDate(activeData.expectedCompletionAt) : 'TBD'}
              </span>
            )}
          </div>

          <div className="vpd-status-row">
            <div className="vpd-percent-box">
              <b className="vpd-percent">{progress}%</b>
              <span>Completed</span>
            </div>
            <div className="vpd-bar">
              <div className="vpd-bar-fill" style={{ width: `${progress}%` }} />
            </div>
          </div>

          {(activeData.scheduledStart || activeData.expectedCompletionAt) && (
            <p style={{ margin: '10px 0 0', fontSize: '12px', color: '#4b5563' }}>
              {activeData.scheduledStart ? `Scheduled Start: ${fmtDate(activeData.scheduledStart)}` : ''}
              {activeData.scheduledStart && activeData.expectedCompletionAt ? ' • ' : ''}
              {activeData.expectedCompletionAt ? `Est. Completion: ${fmtDate(activeData.expectedCompletionAt)}` : ''}
            </p>
          )}

          <div className="vpd-btn-row">
            <button type="button" className="vpd-gray-btn" onClick={openUpdateModal} disabled={isCompleted}>
              <span className="vpd-btn-icon"><CameraIcon /></span> Post Update / Photo
            </button>
            <button type="button" className="vpd-gray-btn" onClick={handleChat}>
              <span className="vpd-btn-icon"><ChatIcon /></span> Chat
            </button>
          </div>
        </section>

        {/* Project specs / more details */}
        <section className="vpd-card">
          <span className="vpd-label">PROJECT DETAILS</span>
          <ul className="vpd-detail-list">
            <li className="vpd-detail-row"><span>Project Code</span><b>{projectCode}</b></li>
            <li className="vpd-detail-row"><span>System Type</span><b>{activeData.systemType || 'On-Grid Solar'}</b></li>
            <li className="vpd-detail-row"><span>Panel / Inverter</span><b>{[activeData.panelBrand, activeData.inverterBrand].filter(Boolean).join(' / ') || '—'}</b></li>
            {isCompleted && <li className="vpd-detail-row"><span>Completed On</span><b>{fmtDate(activeData.completedAt)}</b></li>}
            <li className="vpd-detail-row total">
              <span>Total Project Value</span>
              <b className="vpd-detail-total">{fmt(value)}</b>
            </li>
          </ul>
        </section>

        {/* Progress Updates */}
        <section className="vpd-card">
          <div className="vpd-card-head">
            <span className="vpd-label">PROGRESS UPDATES ({updates.length})</span>
            {!isCompleted && (
              <button type="button" className="vpd-receipt-link" onClick={openScheduleModal}>
                Schedule Dates
              </button>
            )}
          </div>
          {updates.length === 0 ? (
            <p style={{ margin: '8px 0 0', fontSize: '13px', color: '#6b7280' }}>
              No progress updates posted yet. Share site photos and progress % with the customer.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '10px' }}>
              {updates.map((u) => (
                <div key={u.id} style={{ padding: '10px 12px', borderRadius: '10px', background: '#f9fafb', border: '1px solid #e5e7eb' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <b style={{ fontSize: '14px', color: '#111827' }}>{u.title}</b>
                    <span style={{ fontSize: '12px', color: '#007E3E', fontWeight: 700 }}>
                      {u.progressPct !== null ? `${u.progressPct}%` : ''}
                    </span>
                  </div>
                  {u.description && <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#4b5563' }}>{u.description}</p>}
                  <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#9ca3af' }}>
                    {u.authorName} • {fmtDate(u.createdAt)}
                  </p>
                  {(u.photos || []).length > 0 && (
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '8px' }}>
                      {u.photos.map((ph) => (
                        <AuthImage
                          key={ph.id}
                          src={getProjectFileUrl(ph.filePath)}
                          alt={ph.originalName || 'Update photo'}
                          style={{ width: '64px', height: '64px', objectFit: 'cover', borderRadius: '8px', cursor: 'pointer' }}
                          onClick={() => downloadProjectFile(ph.filePath, ph.originalName)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Manage payments / milestones */}
        <section className="vpd-card">
          <div className="vpd-card-head">
            <span className="vpd-label">MILESTONES &amp; PAYMENTS</span>
            <span className="vpd-pill green">PROJECT VALUE: {fmt(value)}</span>
          </div>

          <ul className="vpd-ms-list">
            {milestones.map((m) => {
              const done = isDoneStatus(m.status);
              return (
                <li key={m.id} className="vpd-ms">
                  <span className={`vpd-radio ${done ? 'done' : ''}`}>{done && <CheckIcon />}</span>
                  <div className="vpd-ms-info">
                    <b>{m.title}</b>
                    <span>
                      {done
                        ? `${m.completedAt ? fmtDate(m.completedAt) : 'Paid'} • `
                        : m.dueOn
                          ? `Due ${fmtDate(m.dueOn)} • `
                          : ''}
                      {done ? 'Completed' : m.description || m.status}
                    </span>
                  </div>
                  <div className="vpd-ms-amount">
                    <b>{fmt(m.amount)}</b>
                    <span>{m.percent}%</span>
                  </div>
                </li>
              );
            })}
          </ul>

          {!allDone && nextMs && (
            <button type="button" className="vpd-primary-btn" onClick={openModal}>
              <span className="vpd-btn-icon left"><RefreshIcon /></span>
              {nextMs.isFinal && activeData.status === 'completion_requested'
                ? 'Enter Completion OTP'
                : 'Update Milestone Status'}
              <span className="vpd-btn-icon right"><ChevronRightIcon /></span>
            </button>
          )}
          
          {/* Show "Confirm Completion" button when all milestones are done but project not completed */}
          {canRequestCompletion && (
            <button type="button" className="vpd-primary-btn" onClick={() => setStage('approval')}>
              <span className="vpd-btn-icon left"><CheckIcon /></span>
              Confirm Completion
              <span className="vpd-btn-icon right"><ChevronRightIcon /></span>
            </button>
          )}
          
          {/* Show "Enter Completion OTP" button when completion is already requested */}
          {!isCompleted && activeData.status === 'completion_requested' && !nextMs && (
            <button type="button" className="vpd-primary-btn" onClick={() => setStage('otp')}>
              <span className="vpd-btn-icon left"><RefreshIcon /></span>
              Enter Completion OTP
              <span className="vpd-btn-icon right"><ChevronRightIcon /></span>
            </button>
          )}
          {activeData.otpWithheldReason && !isCompleted && (
            <div style={{ marginTop: '12px', padding: '10px 12px', borderRadius: '10px', background: '#FEF3C7', border: '1px solid #F59E0B', color: '#92400E', fontSize: '13px' }}>
              <strong>Customer Withheld Completion OTP:</strong> {activeData.otpWithheldReason}
            </div>
          )}
        </section>

        {/* Customer Review & Vendor Reply (after completion) */}
        {isCompleted && detail?.review && (
          <section className="vpd-card">
            <div className="vpd-card-head">
              <span className="vpd-label">CUSTOMER REVIEW</span>
              <span className="vpd-pill green">{detail.review.overall} / 5 ★</span>
            </div>
            {detail.review.comment && (
              <p style={{ margin: '10px 0', fontSize: '14px', color: '#1f2937', lineHeight: 1.5 }}>
                &ldquo;{detail.review.comment}&rdquo;
              </p>
            )}
            {detail.review.reply ? (
              <div style={{ marginTop: '10px', padding: '10px 12px', borderRadius: '10px', background: '#F0FDF4', border: '1px solid #BBF7D0', fontSize: '13px', color: '#166534' }}>
                <strong>Your Reply:</strong> {detail.review.reply.reply}
              </div>
            ) : (
              <form onSubmit={handleReplySubmit} style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {replyError && <p style={{ margin: 0, color: '#dc2626', fontSize: '12px' }}>{replyError}</p>}
                <textarea
                  rows={2}
                  placeholder="Write a public reply to this customer review (one reply allowed)..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db', boxSizing: 'border-box' }}
                />
                <button
                  type="submit"
                  className="vpd-outline-btn"
                  disabled={replySubmitting || replyText.trim().length < 2}
                >
                  {replySubmitting ? 'Posting Reply...' : 'Post Reply'}
                </button>
              </form>
            )}
          </section>
        )}

        {/* Documents & images */}
        <section className="vpd-card">
          <div className="vpd-card-head">
            <span className="vpd-label">DOCUMENTS &amp; IMAGES ({documents.length})</span>
            <button type="button" className="vpd-receipt-link" onClick={openDocModal}>
              + Upload Document
            </button>
          </div>

          <div className="vpd-photos">
            {previewImages.length > 0 ? (
              previewImages.map((p) => (
                <AuthImage
                  key={p.id}
                  className="vpd-photo"
                  src={getProjectFileUrl(p.filePath)}
                  alt={p.title || p.originalName || 'Project'}
                  style={{ cursor: 'pointer', objectFit: 'cover' }}
                  onClick={() => downloadProjectFile(p.filePath, p.originalName)}
                />
              ))
            ) : (
              [0, 1, 2].map((i) => <span key={i} className={`vpd-photo placeholder v${i % 3}`} />)
            )}
            {extraDocsCount > 0 && (
              <button type="button" className="vpd-photo more" onClick={() => setStage('allDocs')}>
                <span className="vpd-more-icon"><DocIcon /></span>
                +{extraDocsCount} More
              </button>
            )}
          </div>

          {documents.length > 0 && (
            <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {documents.slice(0, 3).map((d) => (
                <div
                  key={d.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '13px',
                    padding: '6px 10px',
                    borderRadius: '8px',
                    background: '#f9fafb',
                  }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    <strong>{d.title || d.originalName || d.docType}</strong> ({d.docType})
                  </span>
                  <button
                    type="button"
                    className="vpd-receipt-link"
                    onClick={() => downloadProjectFile(d.filePath, d.originalName || `${d.title || 'document'}.pdf`)}
                  >
                    Download
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="vpd-divider" />

          <button type="button" className="vpd-gray-btn wide" onClick={openUpdateModal} disabled={isCompleted}>
            <span className="vpd-btn-icon"><CameraIcon /></span> Upload Photo / Update
          </button>
        </section>

        {/* Customer */}
        <section className="vpd-card">
          <span className="vpd-label">MORE ABOUT CUSTOMER</span>

          <div className="vpd-customer">
            <span className="vpd-cust-avatar">{customerName.charAt(0).toUpperCase()}</span>
            <div className="vpd-cust-info">
              <b>{customerName}</b>
              <span>{[activeData.city, activeData.state].filter(Boolean).join(', ') || 'India'}</span>
            </div>
          </div>

          <div className="vpd-divider" />

          <button type="button" className="vpd-outline-btn" onClick={handleDownloadAgreement}>
            Download Agreement PDF
          </button>
        </section>
      </div>

      {/* ============ Modal: Post Progress Update ============ */}
      {stage === 'update' && (
        <div className="vpd-overlay" onClick={closeAll}>
          <div className="vpd-modal" onClick={(e) => e.stopPropagation()}>
            <div className="vpd-modal-head">
              <div>
                <h2 className="vpd-modal-title">Post Project Update</h2>
                <p className="vpd-modal-sub">{activeData.title} • {projectCode}</p>
              </div>
              <button type="button" className="vpd-modal-close" onClick={closeAll}><CloseIcon /></button>
            </div>
            <div className="vpd-modal-body">
              {actionError && <p style={{ color: '#dc2626', fontSize: '13px', margin: 0 }}>{actionError}</p>}
              <div className="vpd-box">
                <span className="vpd-box-label">UPDATE TITLE</span>
                <input
                  type="text"
                  placeholder="e.g. Structure & Panel Mounting Complete"
                  value={updTitle}
                  onChange={(e) => setUpdTitle(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db', boxSizing: 'border-box' }}
                />
              </div>
              <div className="vpd-box">
                <span className="vpd-box-label">OVERALL PROGRESS (%)</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={updProgress}
                  onChange={(e) => setUpdProgress(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db', boxSizing: 'border-box' }}
                />
              </div>
              <div className="vpd-box">
                <span className="vpd-box-label">NOTES</span>
                <textarea
                  rows={3}
                  placeholder="Describe completed installation steps..."
                  value={updDescription}
                  onChange={(e) => setUpdDescription(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db', boxSizing: 'border-box' }}
                />
              </div>
              <div className="vpd-box">
                <span className="vpd-box-label">INSTALLATION PHOTOS / FILES</span>
                <button type="button" className="vpd-upload" onClick={() => updFileRef.current?.click()}>
                  <span className="vpd-upload-icon"><UploadIcon /></span>
                  <span className="vpd-upload-title">Tap to upload photos</span>
                  <span className="vpd-upload-hint">Supports JPG, PNG, PDF up to 10MB</span>
                  {updFiles.length > 0 && (
                    <span className="vpd-upload-files">{updFiles.map((f) => f.name).join(', ')}</span>
                  )}
                </button>
                <input
                  ref={updFileRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  multiple
                  hidden
                  onChange={(e) => setUpdFiles(Array.from(e.target.files || []).filter((f) => f.size <= 10 * 1024 * 1024))}
                />
              </div>
              <button type="button" className="vpd-primary-btn" disabled={submitting} onClick={handlePostUpdate}>
                {submitting ? 'Posting...' : 'Post Update'}
                <span className="vpd-btn-icon"><ArrowRightIcon /></span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============ Modal: Upload Documents ============ */}
      {stage === 'documents' && (
        <div className="vpd-overlay" onClick={closeAll}>
          <div className="vpd-modal" onClick={(e) => e.stopPropagation()}>
            <div className="vpd-modal-head">
              <div>
                <h2 className="vpd-modal-title">Upload Project Documents</h2>
                <p className="vpd-modal-sub">{projectCode}</p>
              </div>
              <button type="button" className="vpd-modal-close" onClick={closeAll}><CloseIcon /></button>
            </div>
            <div className="vpd-modal-body">
              {actionError && <p style={{ color: '#dc2626', fontSize: '13px', margin: 0 }}>{actionError}</p>}
              <div className="vpd-box">
                <span className="vpd-box-label">DOCUMENT TYPE</span>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                >
                  <option value="installation_photo">Installation Photo</option>
                  <option value="warranty">Solar / Inverter Warranty</option>
                  <option value="invoice">Invoice</option>
                  <option value="completion">Completion / HOTO Document</option>
                  <option value="other">Other Document</option>
                </select>
              </div>
              <div className="vpd-box">
                <span className="vpd-box-label">DOCUMENT TITLE</span>
                <input
                  type="text"
                  placeholder="e.g. Panel Warranty Certificate"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db', boxSizing: 'border-box' }}
                />
              </div>
              <div className="vpd-box">
                <button type="button" className="vpd-upload" onClick={() => docFileRef.current?.click()}>
                  <span className="vpd-upload-icon"><UploadIcon /></span>
                  <span className="vpd-upload-title">Tap to select files</span>
                  <span className="vpd-upload-hint">Supports PDF, JPG, PNG up to 10MB</span>
                  {docFiles.length > 0 && (
                    <span className="vpd-upload-files">{docFiles.map((f) => f.name).join(', ')}</span>
                  )}
                </button>
                <input
                  ref={docFileRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  multiple
                  hidden
                  onChange={(e) => setDocFiles(Array.from(e.target.files || []).filter((f) => f.size <= 10 * 1024 * 1024))}
                />
              </div>
              <button
                type="button"
                className="vpd-primary-btn"
                disabled={submitting || docFiles.length === 0}
                onClick={handleUploadDocuments}
              >
                {submitting ? 'Uploading...' : 'Upload Documents'}
                <span className="vpd-btn-icon"><ArrowRightIcon /></span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============ Modal: Schedule Installation Dates ============ */}
      {stage === 'schedule' && (
        <div className="vpd-overlay" onClick={closeAll}>
          <div className="vpd-modal" onClick={(e) => e.stopPropagation()}>
            <div className="vpd-modal-head">
              <div>
                <h2 className="vpd-modal-title">Schedule Installation Dates</h2>
                <p className="vpd-modal-sub">{projectCode}</p>
              </div>
              <button type="button" className="vpd-modal-close" onClick={closeAll}><CloseIcon /></button>
            </div>
            <div className="vpd-modal-body">
              {actionError && <p style={{ color: '#dc2626', fontSize: '13px', margin: 0 }}>{actionError}</p>}
              <div className="vpd-box">
                <span className="vpd-box-label">SCHEDULED START DATE</span>
                <input
                  type="date"
                  value={schedStart}
                  onChange={(e) => setSchedStart(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db', boxSizing: 'border-box' }}
                />
              </div>
              <div className="vpd-box">
                <span className="vpd-box-label">EXPECTED COMPLETION DATE</span>
                <input
                  type="date"
                  value={schedEnd}
                  onChange={(e) => setSchedEnd(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db', boxSizing: 'border-box' }}
                />
              </div>
              <div className="vpd-box">
                <span className="vpd-box-label">SCHEDULE NOTE</span>
                <input
                  type="text"
                  placeholder="Optional site visit note..."
                  value={schedNote}
                  onChange={(e) => setSchedNote(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db', boxSizing: 'border-box' }}
                />
              </div>
              <button type="button" className="vpd-primary-btn" disabled={submitting} onClick={handleScheduleSubmit}>
                {submitting ? 'Saving...' : 'Save Schedule'}
                <span className="vpd-btn-icon"><ArrowRightIcon /></span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============ Modal: All Documents List ============ */}
      {stage === 'allDocs' && (
        <div className="vpd-overlay" onClick={closeAll}>
          <div className="vpd-modal" onClick={(e) => e.stopPropagation()}>
            <div className="vpd-modal-head">
              <div>
                <h2 className="vpd-modal-title">All Documents &amp; Photos</h2>
                <p className="vpd-modal-sub">{projectCode} • {documents.length} item(s)</p>
              </div>
              <button type="button" className="vpd-modal-close" onClick={closeAll}><CloseIcon /></button>
            </div>
            <div className="vpd-modal-body" style={{ maxHeight: '65vh', overflowY: 'auto' }}>
              {documents.map((d) => (
                <div
                  key={d.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    padding: '10px',
                    border: '1px solid #e5e7eb',
                    borderRadius: '10px',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '13px' }}>{d.title || d.originalName}</div>
                    <div style={{ fontSize: '11px', color: '#6b7280' }}>{d.docType} • {fmtDate(d.createdAt)}</div>
                  </div>
                  <button
                    type="button"
                    className="vpd-receipt-link"
                    onClick={() => downloadProjectFile(d.filePath, d.originalName)}
                  >
                    Download
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ============ Step 1: Update Status modal (milestone) ============ */}
      {stage === 'payment' && nextMs && (
        <div className="vpd-overlay" onClick={closeAll}>
          <div className="vpd-modal" onClick={(e) => e.stopPropagation()}>
            <div className="vpd-modal-head">
              <div>
                <h2 className="vpd-modal-title">Update Milestone: {nextMs.title}</h2>
                <p className="vpd-modal-sub">{activeData.title} • {projectCode}</p>
              </div>
              <button type="button" className="vpd-modal-close" onClick={closeAll}><CloseIcon /></button>
            </div>

            <div className="vpd-modal-body">
              {actionError && <p style={{ color: '#dc2626', fontSize: '13px', margin: 0 }}>{actionError}</p>}

              <div className="vpd-box">
                <span className="vpd-box-label">PROJECT OVERVIEW</span>
                <div className="vpd-overview">
                  <span className="vpd-overview-icon"><SunIcon /></span>
                  <div className="vpd-overview-info">
                    <b>{activeData.title}</b>
                    <span>{activeData.capacityKw ? `${activeData.capacityKw} kW • ` : ''}{activeData.propertyType}</span>
                  </div>
                </div>
              </div>

              <div className="vpd-box-row">
                <div className="vpd-box">
                  <span className="vpd-box-label">ADD PAYMENT DETAILS</span>
                  <div className="vpd-toggle">
                    <button type="button" className={payMode === 'full' ? 'active' : ''} onClick={() => setPayMode('full')}>
                      Full
                    </button>
                    <button type="button" className={payMode === 'partial' ? 'active' : ''} onClick={() => setPayMode('partial')}>
                      Partial
                    </button>
                  </div>
                  <div className="vpd-amount">
                    <span className="vpd-rupee">₹</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="Enter Received Amount"
                      value={payMode === 'full' ? String(Math.round(nextAmount)) : amount}
                      disabled={payMode === 'full'}
                      onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ''))}
                    />
                  </div>
                  <p className="vpd-balance">~BALANCE REMAINING: {fmt(balance)}</p>
                </div>

                <div className="vpd-box">
                  <span className="vpd-box-label">MILESTONE PROOF &amp; IMAGES</span>
                  <button type="button" className="vpd-upload" onClick={() => fileInputRef.current?.click()}>
                    <span className="vpd-upload-icon"><UploadIcon /></span>
                    <span className="vpd-upload-title">Tap to upload</span>
                    <span className="vpd-upload-hint">Supports PDF, JPG, PNG up to 10MB</span>
                    {files.length > 0 && (
                      <span className="vpd-upload-files">{files.map((f) => f.name).join(', ')}</span>
                    )}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    multiple
                    hidden
                    onChange={handleFiles}
                  />
                </div>
              </div>

              <div className="vpd-box">
                <span className="vpd-box-label">REMARKS (OPTIONAL)</span>
                <input
                  type="text"
                  placeholder="Add delivery/installation note..."
                  value={milestoneNote}
                  onChange={(e) => setMilestoneNote(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db', boxSizing: 'border-box' }}
                />
              </div>

              <button
                type="button"
                className="vpd-primary-btn"
                disabled={!canSubmit || submitting}
                onClick={handleMarkCompleted}
              >
                {submitting ? 'Updating...' : 'Mark As Completed'}
                <span className="vpd-btn-icon"><ArrowRightIcon /></span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============ Step 2: Ready to Submit for Approval (final milestone) ============ */}
      {stage === 'approval' && (
        <div className="vpd-overlay" onClick={closeAll}>
          <div className="vpd-modal" onClick={(e) => e.stopPropagation()}>
            <div className="vpd-modal-head">
              <div>
                <h2 className="vpd-modal-title">Ready to Submit for Approval?</h2>
                <p className="vpd-modal-sub">Please confirm the project is ready for customer inspection.</p>
              </div>
              <button type="button" className="vpd-modal-close" onClick={closeAll}><CloseIcon /></button>
            </div>

            <div className="vpd-modal-body">
              {actionError && <p style={{ color: '#dc2626', fontSize: '13px', margin: 0 }}>{actionError}</p>}
              <div className="vpd-box">
                <span className="vpd-box-label">BEFORE YOU CONTINUE</span>
                <ul className="vpd-check-list">
                  {approvalChecks.map((c) => (
                    <li key={c.id} className="vpd-check-item">
                      <span className="vpd-check-circle"><CheckIcon /></span>
                      <div className="vpd-check-info">
                        <b>{c.title}</b>
                        <span>{c.sub}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="vpd-box">
                <span className="vpd-box-label">DOCUMENTS YOU SHARED</span>
                <div className="vpd-chips">
                  {sharedDocs.map((d) => <span key={d} className="vpd-chip">{d}</span>)}
                </div>
                {approvalFiles.length > 0 && (
                  <span className="vpd-upload-files left">{approvalFiles.map((f) => f.name).join(', ')}</span>
                )}
                <div className="vpd-divider" />
                <button type="button" className="vpd-soft-btn" onClick={() => approvalInputRef.current?.click()}>
                  <span className="vpd-btn-icon"><UploadIcon /></span>
                  Upload Photo &amp; Documents
                </button>
                <input
                  ref={approvalInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  multiple
                  hidden
                  onChange={handleApprovalFiles}
                />
              </div>

              <div className="vpd-box vpd-note">
                <b>CUSTOMER WILL BE ASKED TO INSPECT THE INSTALLATION.</b>
                <span>After approval, the project can proceed to final completion and payment.</span>
              </div>

              <div className="vpd-modal-actions">
                <button type="button" className="vpd-ghost-btn" onClick={closeAll}>No</button>
                <button type="button" className="vpd-primary-btn" disabled={submitting} onClick={handleApprovalYes}>
                  {submitting ? 'Uploading...' : 'Yes, Continue'}
                  <span className="vpd-btn-icon"><ArrowRightIcon /></span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============ Step 3: Enter Completion OTP ============ */}
      {stage === 'otp' && (
        <div className="vpd-overlay" onClick={closeAll}>
          <div className="vpd-modal" onClick={(e) => e.stopPropagation()}>
            <div className="vpd-modal-head">
              <div>
                <h2 className="vpd-modal-title">Enter Completion OTP</h2>
                <p className="vpd-modal-sub">
                  Ask the customer for the 4-digit OTP shared after they have reviewed and approved the project.
                </p>
              </div>
              <button type="button" className="vpd-modal-close" onClick={closeAll}><CloseIcon /></button>
            </div>

            <div className="vpd-modal-body">
              <div className="vpd-otp" onPaste={handleOtpPaste}>
                {otp.map((digit, i) => (
                  <input
                    key={i}
                    ref={(el) => (otpRefs.current[i] = el)}
                    className={`vpd-otp-box ${otpError ? 'error' : ''}`}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    disabled={otpLocked || submitting}
                    value={digit}
                    onChange={(e) => handleOtpChange(i, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(i, e)}
                    aria-label={`OTP digit ${i + 1}`}
                  />
                ))}
              </div>
              {otpError && <p className="vpd-otp-error">{otpError}</p>}
              {otpResendMsg && <p style={{ color: '#007E3E', fontSize: '13px', margin: '4px 0', textAlign: 'center', fontWeight: 600 }}>{otpResendMsg}</p>}

              <button
                type="button"
                className="vpd-primary-btn"
                disabled={!otpComplete || submitting || otpLocked}
                onClick={handleVerifyOtp}
              >
                {submitting ? 'Verifying...' : otpLocked ? 'OTP Locked' : 'Verify OTP & Complete'}
                <span className="vpd-btn-icon"><ArrowRightIcon /></span>
              </button>

              <button
                type="button"
                className="vpd-outline-btn"
                disabled={resendingOtp}
                onClick={handleResendCompletionOtp}
              >
                {resendingOtp ? 'Resending OTP...' : 'Resend Completion OTP to Customer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============ Success screen ============ */}
      {successType && (
        <div className="vpd-success">
          <div className="vpd-success-ring">
            <div className="vpd-success-ring-inner"><BigCheckIcon /></div>
          </div>
          <h2 className="vpd-success-title">
            {successType === 'project'
              ? 'Project Marked Completed!'
              : successType === 'update'
                ? 'Progress Update Posted!'
                : successType === 'schedule'
                  ? 'Installation Schedule Updated!'
                  : 'Milestone Updated!'}
          </h2>
          <p className="vpd-success-text">
            {successType === 'project'
              ? 'Thank you for completing the installation. Your payment will be released soon.'
              : 'The customer has been notified of the update.'}
          </p>
          <button type="button" className="vpd-success-btn" onClick={handleGoBackToProject}>
            Go Back to Project
          </button>
        </div>
      )}
    </>
  );
}
