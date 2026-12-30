import React, { useState, useRef } from 'react';
import '../styles/ProjectSection.css';
import '../styles/Responsive.css'; 
import '../styles/CustomerTheme.css';   
import ProjectCard from '../../components/ProjectCard';
import Spinner from '../../components/Spinner.jsx';
import VendorBidCard from './VendorBidCard';
import DetailSection from './DetailSection';
import BackButton from './BackButton';
import ProjectMenuDropdown from './ProjectMenuDropdown';
import CustomDropdown from '../../components/CustomDropdown';
import { useDropdownMenu } from '../hooks/useDropdownMenu';
import { addRequirementNote, getRequirementFileUrl } from '../../api/customer';
import { fetchAuthorizedFileUrl } from '../../api/client';
import { getUploadUrl } from '../../api/vendor';
import { AuthImage } from '../../components/AuthImage';
import BidUnlockModal from './BidUnlockModal';
import {
  getRequirementBids,
  unlockRequirementBids,
  shortlistBid,
  unshortlistBid,
  rejectBidByCustomer,
  requestBidInfo,
  getVendorProfileForCustomer,
  finalizeBid,
} from '../../api/bids';
import { getMyProject, downloadProjectAgreement, downloadProjectFile, getProjectFileUrl } from '../../api/projects';
import {
  getProjectPayments,
  payMilestone,
  submitMilestoneProof,
  createRazorpayOrder,
  openRazorpayCheckout,
  verifyRazorpayPayment,
  downloadInvoicePdf,
} from '../../api/payments';
import {
  getCompletionStatus,
  getCustomerCompletionOtp,
  withholdCompletionOtp,
} from '../../api/completion';
import {
  createReview,
  updateReview,
  getProjectReview,
  getVendorReviews,
} from '../../api/reviews';
import {
  createIssue,
  createDlpRequest,
  getIssueFileUrl,
} from '../../api/issues';

// SVG Icon Component
const CheckIcon = ({ type }) => {
  const iconMap = {
    consumption: (
      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="3" y="4" width="14" height="14" rx="1" stroke="currentColor" strokeWidth="2"/>
        <line x1="3" y1="8" x2="17" y2="8" stroke="currentColor" strokeWidth="2"/>
        <line x1="7" y1="4" x2="7" y2="18" stroke="currentColor" strokeWidth="2"/>
        <line x1="11" y1="4" x2="11" y2="18" stroke="currentColor" strokeWidth="2"/>
      </svg>
    ),
    property: (
      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M3 12v7c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2v-7M1 13h22M12 4l9 7v6M12 4L3 11v8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <rect x="9" y="15" width="6" height="6" stroke="currentColor" strokeWidth="2"/>
      </svg>
    ),
    location: (
      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2C7.58 2 4 5.58 4 10c0 5.25 8 13 8 13s8-7.75 8-13c0-4.42-3.58-8-8-8zm0 11c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3z" stroke="currentColor" strokeWidth="2" fill="none"/>
      </svg>
    ),
    solar: (
      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="12" cy="12" r="5" stroke="currentColor" strokeWidth="2"/>
        <line x1="12" y1="1" x2="12" y2="3" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
        <line x1="12" y1="21" x2="12" y2="23" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
        <line x1="1" y1="12" x2="3" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
        <line x1="21" y1="12" x2="23" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      </svg>
    )
  };
  return iconMap[type] || iconMap.solar;
};

const EmptyStateCard = ({ title, description, loading = false }) => (
  <div className="zb-empty-state">
    <div className="zb-empty-state__icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
    <h3 className="zb-empty-state__title">{loading ? <Spinner label="Loading..." /> : title}</h3>
    {description && !loading && (
      <p className="zb-empty-state__desc">{description}</p>
    )}
  </div>
);

export default function ProjectSection({
  mainTab,
  setMainTab,
  activeTab,
  setActiveTab,
  bidsSubTab,
  setBidsSubTab,
  projects,
  myProjectsSubTab,
  setMyProjectsSubTab,
  setSelectedAwaitingBid,
  setSelectedBidDetail,
  selectedBidDetail,
  myProjectsAwaitingProjects,
  selectedOngoingProject,
  setSelectedOngoingProject,
  selectedAwaitingBid,
  selectedVendor,
  setSelectedVendor,
  bidsUnlocked,
  setBidsUnlocked,
  showFinalizeView,
  setShowFinalizeView,
  setCancelModalOpen,
  selectedSort,
  setSelectedSort,
  showPaymentSuccess,
  setShowPaymentSuccess,
  isMyProjectsView = false,
  requirements = [],
  requirementsLoading = false,
  onRefreshRequirements,
  ongoingProjects = [],
  completedProjects = [],
  projectsLoading = false,
  onRefreshProjects,
  onOpenCancelRequirement,
  onEditRequirement,
  onDuplicateRequirement,
  onFetchRequirementDetail,
}) {
  const STATUS_CHIP_MAP = {
    draft: { label: 'Draft', cls: 'under-review' },
    submitted: { label: 'Submitted', cls: 'under-review' },
    under_review: { label: 'Under Review', cls: 'under-review' },
    needs_changes: { label: 'Changes Requested', cls: 'under-review' },
    awaiting_estimation: { label: 'Awaiting Estimation', cls: 'under-review' },
    approved: { label: 'Approved', cls: 'under-review' },
    open_for_bidding: { label: 'Open for Bidding', cls: 'under-review' },
    bidding: { label: 'Bidding', cls: 'under-review' },
    finalized: { label: 'Finalized', cls: 'under-review' },
    rejected: { label: 'Rejected', cls: 'cancelled' },
    cancelled: { label: 'Cancelled', cls: 'cancelled' },
  };

  const formatPropLabel = (p) => (p ? p.charAt(0).toUpperCase() + p.slice(1) : '');
  const isEditableStatus = (s) => ['submitted', 'needs_changes', 'awaiting_estimation'].includes(s);
  const isCancellableStatus = (s) => !['finalized', 'cancelled', 'rejected'].includes(s);

  const requestReqs = requirements.filter((r) =>
    ['draft', 'submitted', 'under_review', 'needs_changes', 'awaiting_estimation', 'rejected'].includes(r.status)
  );
  const pendingReqs = requirements.filter((r) =>
    ['submitted', 'needs_changes', 'awaiting_estimation'].includes(r.status)
  );
  const cancelledReqs = requirements.filter((r) => r.status === 'cancelled');

  const [noteReply, setNoteReply] = React.useState('');
  const [sendingNote, setSendingNote] = React.useState(false);

  const openRequirementInRequests = async (reqItem) => {
    const full = onFetchRequirementDetail ? await onFetchRequirementDetail(reqItem) : reqItem;
    const chip = STATUS_CHIP_MAP[full.status] || { label: full.status, cls: 'under-review' };
    const timeline = (full.statusHistory || []).map((h, idx, arr) => ({
      icon: idx === arr.length - 1 ? '●' : '✓',
      title: h.title || h.toStatus,
      desc: h.description || '',
      time: h.createdAt ? new Date(h.createdAt).toLocaleString() : '',
      status: idx === arr.length - 1 ? 'current' : 'completed',
    }));
    const hasEstimation = full.capacityPath === 'B' && full.estimation?.status === 'estimated' && full.estimation?.recommendedKw;
    setSelectedBidDetail({
      id: full.requirementCode || `REQ-${full.id}`,
      reqId: full.id,
      name: full.title,
      location: [formatPropLabel(full.propertyType), full.city, full.state].filter(Boolean).join(' • '),
      specs: `${formatPropLabel(full.propertyType)} • ${full.city || ''} • ID: ${full.requirementCode || full.id}`,
      description: hasEstimation
        ? (full.estimation.recommendationNote || `Recommended capacity: ${full.estimation.recommendedKw} kW based on your electricity bills.`)
        : full.status === 'needs_changes'
          ? 'Admin has requested changes on your requirement. Please review the notes below and edit your requirement.'
          : full.status === 'rejected'
            ? (full.rejectReason || 'This requirement was rejected by admin.')
            : 'Our solar experts are actively reviewing your energy requirements and site parameters.',
      status: hasEstimation ? 'Recommendation' : chip.label,
      statusBadgeLabel: chip.label,
      rawStatus: full.status,
      capacity: full.estimation?.recommendedKw ? `${full.estimation.recommendedKw} kW` : (full.capacityKw ? `${full.capacityKw} kW` : 'TBD'),
      capacityLabel: 'SYSTEM SIZE',
      recommended: Boolean(hasEstimation),
      estimatedGeneration: full.estimation?.avgMonthlyUnits ? `${full.estimation.avgMonthlyUnits} Units / Month` : 'Calculated by ZBE',
      generationDesc: full.estimation?.recommendationNote || 'Optimized from your site and consumption details',
      subsidyEligible: full.propertyType === 'residential',
      subsidyAmount: full.propertyType === 'residential' ? 'PM-Surya Ghar Eligible' : 'Commercial Solar Benefits',
      subsidyDesc: 'Subject to final discom and MNRE guidelines',
      timeline,
      checks: [],
      discussionNotes: full.notes || [],
      photos: full.photos || [],
      electricityBills: full.electricityBills || [],
      rejectReason: full.rejectReason,
      requirement: full,
    });
  };

  const openRequirementInPending = async (reqItem) => {
    const full = onFetchRequirementDetail ? await onFetchRequirementDetail(reqItem) : reqItem;
    setSelectedPendingCard(full);
  };
  // Note: ProjectSection now handles all project/bid detail views
  // Parent (CustomerDashboard) manages: activeView, myProjectsSubTab, agreeToTerms, showPaymentSuccess, showProjectDetailsFromFinalize
  const filteredProjects = projects.filter(p => 
    activeTab === 'in-progress' ? p.type === 'in-progress' : p.type === 'awaiting'
  );

  const projectMenuDropdown = useDropdownMenu();
  const sortDropdownDropdown = useDropdownMenu();
  const vendorMenuDropdown = useDropdownMenu();
  const projectDetailsMenuDropdown = useDropdownMenu();
  
  const [showProjectDetailsView, setShowProjectDetailsView] = React.useState(false);
  const [selectedPendingCard, setSelectedPendingCard] = React.useState(null);
  const [showInstalledByVendorProfile, setShowInstalledByVendorProfile] = React.useState(false);
  const [selectedCompletedProject, setSelectedCompletedProject] = React.useState(null);
  const [raiseDisputeModalOpen, setRaiseDisputeModalOpen] = React.useState(false);
  const [disputeReason, setDisputeReason] = React.useState('');
  const [disputeDescription, setDisputeDescription] = React.useState('');
  const [disputeErrors, setDisputeErrors] = React.useState({});
  const [disputeUploadedFiles, setDisputeUploadedFiles] = React.useState([]);
  const [showDisputeSuccess, setShowDisputeSuccess] = React.useState(false);
  const [completedProjectMenuOpen, setCompletedProjectMenuOpen] = React.useState(false);
  const [raiseDLPServiceModalOpen, setRaiseDLPServiceModalOpen] = React.useState(false);
  const [dlpServiceReason, setDLPServiceReason] = React.useState('');
  const [dlpServiceDescription, setDLPServiceDescription] = React.useState('');
  const [dlpServiceFiles, setDLPServiceFiles] = React.useState([]);
  const [showVendorRatingModal, setShowVendorRatingModal] = React.useState(false);
  const [vendorRating, setVendorRating] = React.useState(0);
  const [installQualityRating, setInstallQualityRating] = React.useState(5);
  const [professionalismRating, setProfessionalismRating] = React.useState(5);
  const [timelineRating, setTimelineRating] = React.useState(5);
  const [platformRating, setPlatformRating] = React.useState(5);
  const [vendorFeedback, setVendorFeedback] = React.useState('');
  const [reviewPhotos, setReviewPhotos] = React.useState([]);
  const [reviewSubmitting, setReviewSubmitting] = React.useState(false);
  const [reviewError, setReviewError] = React.useState('');
  const [editingReviewId, setEditingReviewId] = React.useState(null);
  const [completedProjectReview, setCompletedProjectReview] = React.useState(null);
  const [completedProjectDetail, setCompletedProjectDetail] = React.useState(null);
  const [completionStatusData, setCompletionStatusData] = React.useState(null);
  const [completionOtpData, setCompletionOtpData] = React.useState(null);
  const [withholdModalOpen, setWithholdModalOpen] = React.useState(false);
  const [withholdReason, setWithholdReason] = React.useState('');
  const [withholdSubmitting, setWithholdSubmitting] = React.useState(false);
  const [withholdError, setWithholdError] = React.useState('');
  const [disputeSubmitting, setDisputeSubmitting] = React.useState(false);
  const [dlpSubmitting, setDlpSubmitting] = React.useState(false);
  const [dlpError, setDlpError] = React.useState('');
  const [vendorPublicReviews, setVendorPublicReviews] = React.useState(null);
  const [selectedCancelledProject, setSelectedCancelledProject] = React.useState(null);
  const [bidsData, setBidsData] = React.useState(null);
  const [bidsLoading, setBidsLoading] = React.useState(false);
  const [bidsError, setBidsError] = React.useState('');
  const [showUnlockModal, setShowUnlockModal] = React.useState(false);
  const [unlockSubmitting, setUnlockSubmitting] = React.useState(false);
  const [infoModalBid, setInfoModalBid] = React.useState(null);
  const [infoMessage, setInfoMessage] = React.useState('');
  const [infoSubmitting, setInfoSubmitting] = React.useState(false);
  const [rejectModalBid, setRejectModalBid] = React.useState(null);
  const [rejectReason, setRejectReason] = React.useState('');
  const [rejectSubmitting, setRejectSubmitting] = React.useState(false);
  const [vendorProfileDetail, setVendorProfileDetail] = React.useState(null);
  const [vendorProfileLoading, setVendorProfileLoading] = React.useState(false);
  const [ongoingProjectDetail, setOngoingProjectDetail] = React.useState(null);
  const [ongoingProjectDetailLoading, setOngoingProjectDetailLoading] = React.useState(false);
  const [finalizeTargetVendor, setFinalizeTargetVendor] = React.useState(null);
  const [finalizeAgreed, setFinalizeAgreed] = React.useState(false);
  const [finalizeSubmitting, setFinalizeSubmitting] = React.useState(false);
  const [finalizeError, setFinalizeError] = React.useState('');
  const [finalizedResult, setFinalizedResult] = React.useState(null);
  const [agreementDownloading, setAgreementDownloading] = React.useState(false);
  const [ongoingProjectLoading, setOngoingProjectLoading] = React.useState(false);
  const [projectPaymentData, setProjectPaymentData] = React.useState(null);
  const [payModalSchedule, setPayModalSchedule] = React.useState(null);
  const [payMethod, setPayMethod] = React.useState('online');
  const [payUtr, setPayUtr] = React.useState('');
  const [payFile, setPayFile] = React.useState(null);
  const [paySubmitting, setPaySubmitting] = React.useState(false);
  const [payError, setPayError] = React.useState('');
  const [paySuccessBanner, setPaySuccessBanner] = React.useState('');
  const [photosDocsFilter, setPhotosDocsFilter] = React.useState('all'); // 'all', 'photos', 'documents'

  React.useEffect(() => {
    const code = selectedOngoingProject?.projectCode || selectedOngoingProject?.raw?.projectCode;
    if (!code) return;
    let active = true;
    if (projectPaymentData?.projectCode !== code) {
      getProjectPayments(code)
        .then((payInfo) => {
          if (active && payInfo) setProjectPaymentData(payInfo);
        })
        .catch(() => {});
    }
    Promise.all([
      getCompletionStatus(code).catch(() => null),
      getCustomerCompletionOtp(code).catch(() => null),
    ]).then(([compStatus, otpInfo]) => {
      if (!active) return;
      if (compStatus) setCompletionStatusData(compStatus);
      if (otpInfo) setCompletionOtpData(otpInfo);
    });
    return () => { active = false; };
  }, [selectedOngoingProject?.projectCode]);

  const refreshOngoingProjectAndPayments = async (codeOrId) => {
    if (!codeOrId) return;
    const [full, payInfo, compStatus, otpInfo] = await Promise.all([
      getMyProject(codeOrId),
      getProjectPayments(codeOrId).catch(() => null),
      getCompletionStatus(codeOrId).catch(() => null),
      getCustomerCompletionOtp(codeOrId).catch(() => null),
    ]);
    setSelectedOngoingProject({
      ...full,
      name: full.title,
      specs: [
        full.capacityKw ? `${full.capacityKw} kW` : null,
        full.propertyType ? formatPropLabel(full.propertyType) : null,
        full.city,
        full.projectCode,
      ].filter(Boolean).join(' • '),
      progress: full.progressPct ?? 0,
    });
    if (payInfo) setProjectPaymentData(payInfo);
    if (compStatus) setCompletionStatusData(compStatus);
    if (otpInfo) setCompletionOtpData(otpInfo);
    if (onRefreshProjects) await onRefreshProjects();
  };

  const openCompletedProject = async (proj) => {
    const code = proj.projectCode || proj.raw?.projectCode;
    const base = {
      id: proj.id,
      name: proj.name,
      specs: proj.specs,
      location: proj.raw?.city || 'India',
      systemType: proj.raw?.systemType ? String(proj.raw.systemType).replace(/_/g, ' ') : 'Solar',
      projectId: code,
      duration: proj.raw?.installWeeks ? `${proj.raw.installWeeks} Weeks` : '—',
      completedOn: proj.raw?.completedAt ? new Date(proj.raw.completedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—',
      totalCost: `₹${Number(proj.raw?.totalAmount || 0).toLocaleString('en-IN')}`,
      vendor: proj.raw?.vendor || null,
    };
    setSelectedCompletedProject(base);
    setCompletedProjectDetail(null);
    setCompletedProjectReview(null);
    if (!code) return;
    try {
      const [full, revRes] = await Promise.all([
        getMyProject(code).catch(() => null),
        getProjectReview(code).catch(() => null),
      ]);
      if (full) {
        setCompletedProjectDetail(full);
        setSelectedCompletedProject((prev) => prev ? ({
          ...prev,
          location: [full.city, full.state].filter(Boolean).join(', ') || prev.location,
          systemType: full.systemType ? String(full.systemType).replace(/_/g, ' ') : prev.systemType,
          completedOn: full.completedAt ? new Date(full.completedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : prev.completedOn,
          vendor: full.vendor || prev.vendor,
        }) : prev);
      }
      setCompletedProjectReview(revRes?.review || full?.review || null);
    } catch (err) {
      console.error('Failed to load completed project:', err);
    }
  };

  const openOngoingProject = async (projectCard) => {
    const codeOrId = projectCard?.projectCode || projectCard?.raw?.projectCode || projectCard?.id;
    setSelectedOngoingProject({
      ...projectCard,
      ...(projectCard?.raw || {}),
      name: projectCard?.name || projectCard?.title,
      progress: projectCard?.progress ?? projectCard?.progressPct ?? 0,
    });
    setProjectPaymentData(null);
    setPaySuccessBanner('');
    if (!codeOrId) return;
    try {
      setOngoingProjectLoading(true);
      await refreshOngoingProjectAndPayments(codeOrId);
    } catch (err) {
      console.error('Failed to load project detail:', err);
    } finally {
      setOngoingProjectLoading(false);
    }
  };

  const openPayModalForSchedule = (schedule) => {
    if (!schedule) return;
    setPayModalSchedule(schedule);
    setPayMethod('online');
    setPayUtr('');
    setPayFile(null);
    setPayError('');
  };

  const handleSubmitMilestonePayment = async (e) => {
    e.preventDefault();
    if (!payModalSchedule || paySubmitting) return;
    if (payMethod === 'offline' && !payUtr.trim() && !payFile) {
      setPayError('Please provide a UTR / Transaction reference or upload a payment proof file.');
      return;
    }
    try {
      setPaySubmitting(true);
      setPayError('');
      const idemKey = `ui_${selectedOngoingProject?.projectCode || 'proj'}_${payModalSchedule.id}_${Date.now()}`;
      if (payMethod === 'offline') {
        await submitMilestoneProof(payModalSchedule.id, {
          amount: payModalSchedule.remainingAmount ?? payModalSchedule.amount,
          utrReference: payUtr.trim() || undefined,
          file: payFile || undefined,
          idempotencyKey: idemKey,
        });
        setPaySuccessBanner(`Offline payment proof submitted for "${payModalSchedule.title}". Awaiting Finance Admin verification.`);
      } else {
        const payAmount = payModalSchedule.remainingAmount ?? payModalSchedule.amount;
        const orderRes = await payMilestone(payModalSchedule.id, {
          method: 'online',
          flow: 'order',
          amount: payAmount,
          idempotencyKey: idemKey,
        });
        if (orderRes?.provider === 'razorpay' && orderRes?.gatewayOrderId && orderRes?.keyId) {
          const rzpResp = await openRazorpayCheckout({
            keyId: orderRes.keyId,
            amount: orderRes.amount ?? payAmount,
            orderId: orderRes.gatewayOrderId,
            description: `Milestone: ${payModalSchedule.title}`,
          });
          await verifyRazorpayPayment(rzpResp);
        }
        setPaySuccessBanner(`Payment successful for "${payModalSchedule.title}"!`);
      }
      const code = selectedOngoingProject?.projectCode || selectedOngoingProject?.id;
      setPayModalSchedule(null);
      await refreshOngoingProjectAndPayments(code);
    } catch (err) {
      setPayError(err.message || 'Payment failed');
    } finally {
      setPaySubmitting(false);
    }
  };

  const handleDownloadAgreement = async (codeOrId) => {
    if (!codeOrId || agreementDownloading) return;
    try {
      setAgreementDownloading(true);
      await downloadProjectAgreement(codeOrId, `${codeOrId}-agreement.pdf`);
    } catch (err) {
      alert(err.message || 'Unable to download agreement PDF');
    } finally {
      setAgreementDownloading(false);
    }
  };

  const handleConfirmFinalize = async (bidId) => {
    if (!bidId || finalizeSubmitting) return;
    if (!finalizeAgreed) {
      setFinalizeError('Please confirm that you understand and agree to proceed with this bid.');
      return;
    }
    try {
      setFinalizeSubmitting(true);
      setFinalizeError('');
      const finalizeAmount = Number(selectedVendorForDetails?.bookingFee || selectedVendorForDetails?.finalAmount || selectedVendorForDetails?.priceNum || 500);
      if (finalizeAmount > 0) {
        const rzpOrder = await createRazorpayOrder({
          amount: finalizeAmount,
          reference: `finalize_bid_${bidId}`,
        });
        if (rzpOrder?.provider === 'razorpay' && rzpOrder?.gatewayOrderId && rzpOrder?.keyId) {
          const rzpResp = await openRazorpayCheckout({
            keyId: rzpOrder.keyId,
            amount: rzpOrder.amount ?? finalizeAmount,
            orderId: rzpOrder.gatewayOrderId,
            description: 'Vendor Finalization Payment',
          });
          await verifyRazorpayPayment(rzpResp);
        }
      }
      const res = await finalizeBid(bidId, { agreed: true });
      setFinalizedResult(res);
      setShowPaymentSuccess(true);
      await Promise.all([
        onRefreshRequirements ? onRefreshRequirements() : Promise.resolve(),
        onRefreshProjects ? onRefreshProjects() : Promise.resolve(),
      ]);
    } catch (err) {
      setFinalizeError(err.message || 'Failed to finalize vendor');
    } finally {
      setFinalizeSubmitting(false);
    }
  };

  const loadRequirementBids = React.useCallback(async () => {
    if (!selectedAwaitingBid?.id) {
      setBidsData(null);
      return;
    }
    try {
      setBidsLoading(true);
      setBidsError('');
      const res = await getRequirementBids(selectedAwaitingBid.id, { sort: selectedSort || 'lowest' });
      setBidsData(res || null);
      setBidsUnlocked(Boolean(res?.unlocked));
    } catch (err) {
      setBidsError(err.message || 'Failed to load bids');
    } finally {
      setBidsLoading(false);
    }
  }, [selectedAwaitingBid?.id, selectedSort, setBidsUnlocked]);

  React.useEffect(() => {
    loadRequirementBids();
  }, [loadRequirementBids]);

  React.useEffect(() => {
    if (!selectedVendor?.vendorId) {
      setVendorProfileDetail(null);
      setVendorPublicReviews(null);
      return;
    }
    let active = true;
    setVendorProfileLoading(true);
    Promise.all([
      getVendorProfileForCustomer(selectedVendor.vendorId).catch(() => null),
      getVendorReviews(selectedVendor.vendorId).catch(() => null),
    ])
      .then(([res, revRes]) => {
        if (!active) return;
        setVendorProfileDetail(res || null);
        setVendorPublicReviews(revRes || null);
      })
      .finally(() => {
        if (active) setVendorProfileLoading(false);
      });
    return () => { active = false; };
  }, [selectedVendor?.vendorId]);

  // Fetch ongoing project full details when vendor profile view is shown
  React.useEffect(() => {
    if (!showInstalledByVendorProfile || !selectedOngoingProject?.projectCode) {
      return;
    }
    let active = true;
    setOngoingProjectDetailLoading(true);
    getMyProject(selectedOngoingProject.projectCode)
      .then((detail) => {
        if (active) setOngoingProjectDetail(detail);
      })
      .catch(() => {
        if (active) setOngoingProjectDetail(null);
      })
      .finally(() => {
        if (active) setOngoingProjectDetailLoading(false);
      });
    return () => { active = false; };
  }, [showInstalledByVendorProfile, selectedOngoingProject?.projectCode]);

  const formatInrShort = (amount) => {
    const n = Number(amount || 0);
    if (!Number.isFinite(n) || n <= 0) return '—';
    if (n >= 100000) return `₹${(n / 100000).toFixed(2).replace(/\.00$/, '')} L`;
    return `₹${n.toLocaleString('en-IN')}`;
  };

  const formatDeadlineBadge = (deadline) => {
    if (!deadline) return '';
    const diff = new Date(deadline).getTime() - Date.now();
    if (diff <= 0) return 'Bidding Closed';
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    if (days > 0) return `${days}d ${hours}h left`;
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${mins}m left`;
  };

  const mapBidToCardVendor = (b) => {
    const v = b.vendor || {};
    const specs = [
      b.panelBrand ? { label: 'Panel:', value: b.panelBrand } : null,
      b.inverterBrand ? { label: 'Inverter:', value: b.inverterBrand } : null,
      b.cableBrand ? { label: 'Cable:', value: b.cableBrand } : null,
      b.batteryBrand ? { label: 'Battery:', value: b.batteryBrand } : null,
    ].filter(Boolean);

    if (specs.length === 0 && b.monthlyPrice) {
      specs.push({ label: 'Monthly:', value: `${formatInrShort(b.monthlyPrice)}/mo` });
      if (b.amcVisits) specs.push({ label: 'Visits/Yr:', value: `${b.amcVisits}` });
      if (b.amcCoverage?.length) specs.push({ label: 'Coverage:', value: b.amcCoverage.join(', ') });
    }

    const warrantyLabel = b.warrantyYears ? `${b.warrantyYears}yr warranty` : 'Standard warranty';
    const installLabel = b.installWeeks ? `${b.installWeeks} week install` : 'Schedule TBD';

    return {
      bidId: b.id,
      vendorId: v.id,
      name: v.companyName || 'Vendor',
      logo: v.initials || (v.companyName ? v.companyName.slice(0, 2).toUpperCase() : 'ZB'),
      logoPath: v.logoPath,
      city: v.city || '',
      state: v.state || '',
      rating: v.rating || 0,
      reviews: v.reviewsCount || 0,
      experience: v.experienceYears || 0,
      projects: v.projectsCompleted || 0,
      price: formatInrShort(b.totalPrice),
      subsidy: b.subsidyEstimate ? `~${formatInrShort(b.subsidyEstimate)} subsidy est.` : (b.notes || 'Verified ZBE bid'),
      shortlisted: Boolean(b.shortlisted),
      documents: b.documents || [],
      infoRequests: b.infoRequests || [],
      specs,
      features: [
        {
          icon: <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>,
          label: warrantyLabel,
        },
        {
          icon: <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>,
          label: installLabel,
        },
        {
          icon: <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="11" width="18" height="10" rx="2" stroke="currentColor" strokeWidth="2"/><path d="M7 11V7a5 5 0 0110 0v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>,
          label: b.emiAvailable ? 'EMI available' : 'No EMI',
        },
      ],
    };
  };

  const handleConfirmUnlock = async (fee) => {
    if (!selectedAwaitingBid?.id) return;
    try {
      setUnlockSubmitting(true);
      const unlockAmount = Number(fee || 200);
      const rzpOrder = await createRazorpayOrder({
        amount: unlockAmount,
        reference: `bid_unlock_${selectedAwaitingBid.id}`,
      });
      let paymentData = {};
      if (rzpOrder?.provider === 'razorpay' && rzpOrder?.gatewayOrderId && rzpOrder?.keyId) {
        paymentData = await openRazorpayCheckout({
          keyId: rzpOrder.keyId,
          amount: rzpOrder.amount ?? unlockAmount,
          orderId: rzpOrder.gatewayOrderId,
          description: 'Unlock All Vendor Bids',
        });
      }
      await unlockRequirementBids(selectedAwaitingBid.id, paymentData);
      setShowUnlockModal(false);
      await loadRequirementBids();
    } catch (err) {
      alert(err.message || 'Unlock failed');
    } finally {
      setUnlockSubmitting(false);
    }
  };

  const handleToggleShortlist = async (vendor) => {
    try {
      if (vendor.shortlisted) {
        await unshortlistBid(vendor.bidId);
      } else {
        await shortlistBid(vendor.bidId);
      }
      await loadRequirementBids();
    } catch (err) {
      alert(err.message || 'Unable to update shortlist');
    }
  };

  const handleSubmitRejectBid = async () => {
    if (!rejectModalBid?.bidId) return;
    try {
      setRejectSubmitting(true);
      await rejectBidByCustomer(rejectModalBid.bidId, rejectReason.trim());
      setRejectModalBid(null);
      setRejectReason('');
      await loadRequirementBids();
    } catch (err) {
      alert(err.message || 'Unable to reject bid');
    } finally {
      setRejectSubmitting(false);
    }
  };

  const handleSubmitInfoRequest = async () => {
    if (!infoModalBid?.bidId || !infoMessage.trim()) return;
    try {
      setInfoSubmitting(true);
      await requestBidInfo(infoModalBid.bidId, infoMessage.trim());
      setInfoModalBid(null);
      setInfoMessage('');
      await loadRequirementBids();
    } catch (err) {
      alert(err.message || 'Unable to send question');
    } finally {
      setInfoSubmitting(false);
    }
  };
  const completedProjectMenuRef = React.useRef(null);
  const dlpFileInputRef = React.useRef(null);
  const fileInputRef = React.useRef(null);

  // Close menu on outside click
  React.useEffect(() => {
    const handleClickOutside = (event) => {
      if (completedProjectMenuRef.current && !completedProjectMenuRef.current.contains(event.target)) {
        setCompletedProjectMenuOpen(false);
      }
    };

    if (completedProjectMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [completedProjectMenuOpen]);

  const handleCancelProjectSubmit = () => {
    // Close modal logic - will be handled in parent
    setCancelModalOpen(false);
  };

  const handleDisputeFileUpload = (e) => {
    const files = Array.from(e.target.files);
    const validFiles = [];
    const maxSize = 10 * 1024 * 1024; // 10MB

    files.forEach((file) => {
      if (file.size <= maxSize) {
        validFiles.push({
          file,
          name: file.name,
          size: (file.size / 1024 / 1024).toFixed(2),
          type: file.type,
        });
      }
    });

    setDisputeUploadedFiles([...disputeUploadedFiles, ...validFiles]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemoveDisputeFile = (index) => {
    setDisputeUploadedFiles(disputeUploadedFiles.filter((_, i) => i !== index));
  };

  const handleDLPFileUpload = (e) => {
    const files = Array.from(e.target.files);
    const validFiles = [];
    const maxSize = 10 * 1024 * 1024; // 10MB

    files.forEach((file) => {
      if (file.size <= maxSize) {
        validFiles.push({
          file,
          name: file.name,
          size: (file.size / 1024 / 1024).toFixed(2),
          type: file.type,
        });
      }
    });

    setDLPServiceFiles([...dlpServiceFiles, ...validFiles]);
    if (dlpFileInputRef.current) dlpFileInputRef.current.value = '';
  };

  const handleRemoveDLPFile = (index) => {
    setDLPServiceFiles(dlpServiceFiles.filter((_, i) => i !== index));
  };

  const handleRaiseDisputeSubmit = async () => {
    const errors = {};
    if (!disputeReason) errors.reason = 'Please select a dispute reason';
    if (!disputeDescription.trim()) errors.description = 'Please provide a description';

    if (Object.keys(errors).length > 0) {
      setDisputeErrors(errors);
      return;
    }

    try {
      setDisputeSubmitting(true);
      const targetCode = selectedOngoingProject?.projectCode || selectedCompletedProject?.projectId || undefined;
      await createIssue({
        projectCode: targetCode,
        category: disputeReason,
        description: disputeDescription.trim(),
        attachments: disputeUploadedFiles.map((f) => f.file).filter(Boolean),
      });
      setRaiseDisputeModalOpen(false);
      setShowDisputeSuccess(true);
      setDisputeReason('');
      setDisputeDescription('');
      setDisputeErrors({});
      setDisputeUploadedFiles([]);
    } catch (err) {
      setDisputeErrors({ description: err.message || 'Failed to submit dispute' });
    } finally {
      setDisputeSubmitting(false);
    }
  };

  const handleWithholdOtpSubmit = async (e) => {
    e.preventDefault();
    const code = selectedOngoingProject?.projectCode;
    if (!code || withholdSubmitting) return;
    if (withholdReason.trim().length < 3) {
      setWithholdError('Please enter a reason (at least 3 characters).');
      return;
    }
    try {
      setWithholdSubmitting(true);
      setWithholdError('');
      await withholdCompletionOtp(code, withholdReason.trim());
      setWithholdModalOpen(false);
      setWithholdReason('');
      await refreshOngoingProjectAndPayments(code);
    } catch (err) {
      setWithholdError(err.message || 'Failed to withhold OTP');
    } finally {
      setWithholdSubmitting(false);
    }
  };

  const handleSubmitVendorReview = async () => {
    const code = selectedCompletedProject?.projectId || completedProjectDetail?.projectCode;
    if (!code || reviewSubmitting) return;
    if (!vendorRating || vendorRating < 1) {
      setReviewError('Please select an overall star rating.');
      return;
    }
    try {
      setReviewSubmitting(true);
      setReviewError('');
      const payload = {
        projectCode: code,
        overall: vendorRating,
        vendorRating,
        installationQuality: installQualityRating,
        professionalism: professionalismRating,
        timeline: timelineRating,
        platformRating,
        comment: vendorFeedback.trim(),
        photos: reviewPhotos,
      };
      const saved = editingReviewId
        ? await updateReview(editingReviewId, payload)
        : await createReview(payload);
      setCompletedProjectReview(saved);
      setShowVendorRatingModal(false);
      setEditingReviewId(null);
      setReviewPhotos([]);
      if (onRefreshProjects) await onRefreshProjects();
    } catch (err) {
      setReviewError(err.message || 'Failed to submit review');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleRaiseDlpSubmit = async () => {
    const code = selectedCompletedProject?.projectId || completedProjectDetail?.projectCode;
    if (!code || dlpSubmitting) return;
    if (!dlpServiceReason || !dlpServiceDescription.trim()) {
      setDlpError('Please select a reason and enter a description.');
      return;
    }
    try {
      setDlpSubmitting(true);
      setDlpError('');
      await createDlpRequest({
        projectCode: code,
        reason: dlpServiceReason,
        description: dlpServiceDescription.trim(),
        files: dlpServiceFiles.map((f) => f.file).filter(Boolean),
      });
      setRaiseDLPServiceModalOpen(false);
      setDLPServiceReason('');
      setDLPServiceDescription('');
      setDLPServiceFiles([]);
      setPaySuccessBanner('DLP Service Request submitted successfully! Track it under My Account > Defect Liability Period.');
    } catch (err) {
      setDlpError(err.message || 'Failed to submit DLP service request');
    } finally {
      setDlpSubmitting(false);
    }
  };

  return (
    <>
      {/* Show main dashboard tabs only when no detail view is open AND not in My Projects view */}
      {!isMyProjectsView && !selectedBidDetail && !selectedAwaitingBid && !selectedOngoingProject && !selectedVendor && !showFinalizeView && !selectedPendingCard && !showProjectDetailsView && !selectedCompletedProject && !selectedCancelledProject && (
        <>
          {/* Top Tabs + Sub Tabs (sticky) */}
          <div className="dash-sticky">
            <div className="top-tabs-section">
              <button 
                className={`top-tab ${mainTab === 'projects' ? 'active' : ''}`}
                onClick={() => setMainTab('projects')}
              >
                ACTIVE PROJECTS
              </button>
              <button 
                className={`top-tab ${mainTab === 'bids' ? 'active' : ''}`}
                onClick={() => setMainTab('bids')}
              >
                BIDS ACTIVITY
              </button>
            </div>

            {mainTab === 'projects' && (
              <div className="sub-tabs-container">
                <button 
                  className={`sub-tab ${activeTab === 'in-progress' ? 'active' : ''}`}
                  onClick={() => setActiveTab('in-progress')}
                >
                  In Progress({projects.filter(p => p.type === 'in-progress').length})
                </button>
                <button 
                  className={`sub-tab ${activeTab === 'awaiting' ? 'active' : ''}`}
                  onClick={() => setActiveTab('awaiting')}
                >
                  Awaiting Bids ({projects.filter(p => p.type === 'awaiting').length})
                </button>
              </div>
            )}

            {mainTab === 'bids' && (
              <div className="sub-tabs-container">
                <button 
                  className={`sub-tab ${bidsSubTab === 'requests' ? 'active' : ''}`}
                  onClick={() => setBidsSubTab('requests')}
                >
                  Requests ({requestReqs.length})
                </button>
                <button 
                  className={`sub-tab ${bidsSubTab === 'pending' ? 'active' : ''}`}
                  onClick={() => setBidsSubTab('pending')}
                >
                  Pending ({pendingReqs.length})
                </button>
                <button 
                  className={`sub-tab ${bidsSubTab === 'awaiting' ? 'active' : ''}`}
                  onClick={() => setBidsSubTab('awaiting')}
                >
                  Awaiting Bids ({myProjectsAwaitingProjects.length})
                </button>
                <button 
                  className={`sub-tab ${bidsSubTab === 'ongoing' ? 'active' : ''}`}
                  onClick={() => setBidsSubTab('ongoing')}
                >
                  Ongoing ({ongoingProjects.length})
                </button>
                <button 
                  className={`sub-tab ${bidsSubTab === 'completed' ? 'active' : ''}`}
                  onClick={() => setBidsSubTab('completed')}
                >
                  Completed ({completedProjects.length})
                </button>
              </div>
            )}
          </div>

          {/* Active Projects Section */}
          {mainTab === 'projects' && (
            <section className="active-projects">
              {/* Project Cards */}
              <div className="projects-list">
                {filteredProjects.length === 0 ? (
                  <EmptyStateCard
                    loading={activeTab === 'in-progress' ? projectsLoading : requirementsLoading}
                    title={activeTab === 'in-progress' ? 'No active projects yet' : 'No requirements awaiting bids'}
                    description={
                      activeTab === 'in-progress'
                        ? 'Finalize a bid from your requirements to start tracking your solar project.'
                        : 'Approved requirements open for vendor bidding will appear here.'
                    }
                  />
                ) : (
                  filteredProjects.map((project) => (
                    <ProjectCard
                      key={`${project.type}-${project.id}`}
                      project={project}
                      onClick={() => {
                        if (project.type === 'awaiting') {
                          setSelectedAwaitingBid(project);
                        } else {
                          openOngoingProject(project);
                        }
                      }}
                    />
                  ))
                )}
              </div>
            </section>
          )}

          {/* Bids Activity Section */}
          {mainTab === 'bids' && (
            <section className="bids-activity">
              <div className="bids-list">
                {(bidsSubTab === 'requests' || bidsSubTab === 'pending') && (() => {
                  const list = bidsSubTab === 'pending' ? pendingReqs : requestReqs;
                  if (requirementsLoading) {
                    return <EmptyStateCard loading title="Loading requirements..." />;
                  }
                  if (list.length === 0) {
                    return (
                      <EmptyStateCard
                        title={bidsSubTab === 'pending' ? 'No pending requirements' : 'No requests yet'}
                        description={
                          bidsSubTab === 'pending'
                            ? 'Requirements under review or awaiting action will appear here.'
                            : 'Post a new requirement to start receiving solar quotes from vendors.'
                        }
                      />
                    );
                  }
                  return list.map((req) => {
                    const chip = STATUS_CHIP_MAP[req.status] || { label: req.status, cls: 'under-review' };
                    return (
                      <div
                        key={req.id}
                        className="bid-card"
                        onClick={() => {
                          if (bidsSubTab === 'pending') {
                            openRequirementInPending(req);
                          } else {
                            openRequirementInRequests(req);
                          }
                        }}
                      >
                        <div className="bid-icon">
                          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </div>
                        <div className="bid-info">
                          <h3 className="bid-name">{req.title}</h3>
                          <p className="bid-specs">
                            {[
                              formatPropLabel(req.propertyType),
                              req.city,
                              req.capacityKw ? `${req.capacityKw} kW` : 'Path B Est.',
                              `ID: ${req.requirementCode || req.id}`,
                            ].filter(Boolean).join(' • ')}
                          </p>
                          <div style={{ display: 'flex', gap: '8px', marginTop: '6px', flexWrap: 'wrap' }}>
                            {isEditableStatus(req.status) && (
                              <button
                                type="button"
                                className="req-action-btn req-action-btn--edit"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onEditRequirement?.(req);
                                }}
                              >
                                Edit
                              </button>
                            )}
                            <button
                              type="button"
                              className="req-action-btn req-action-btn--duplicate"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDuplicateRequirement?.(req);
                              }}
                            >
                              Duplicate
                            </button>
                            {isCancellableStatus(req.status) && (
                              <button
                                type="button"
                                className="req-action-btn req-action-btn--cancel"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onOpenCancelRequirement?.(req);
                                }}
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        </div>
                        <span className={`bid-status ${chip.cls}`}>{chip.label}</span>
                      </div>
                    );
                  });
                })()}

                {bidsSubTab === 'awaiting' && (
                  <>
                    {requirementsLoading ? (
                      <EmptyStateCard loading title="Loading requirements..." />
                    ) : myProjectsAwaitingProjects.length === 0 ? (
                      <EmptyStateCard
                        title="No requirements awaiting bids"
                        description="Approved requirements open for vendor bidding will appear here."
                      />
                    ) : (
                      myProjectsAwaitingProjects.map(project => (
                        <ProjectCard 
                          key={project.id} 
                          project={project}
                          onClick={() => setSelectedAwaitingBid(project)}
                        />
                      ))
                    )}
                  </>
                )}

                {bidsSubTab === 'ongoing' && (
                  <>
                    {projectsLoading ? (
                      <EmptyStateCard loading title="Loading projects..." />
                    ) : ongoingProjects.length === 0 ? (
                      <EmptyStateCard
                        title="No ongoing projects yet"
                        description="Once you finalize a vendor bid, your active installation will appear here."
                      />
                    ) : (
                      ongoingProjects.map((proj) => (
                        <ProjectCard
                          key={proj.id}
                          project={proj}
                          onClick={() => openOngoingProject(proj)}
                        />
                      ))
                    )}
                  </>
                )}

                {bidsSubTab === 'completed' && (
                  <>
                    {projectsLoading ? (
                      <EmptyStateCard loading title="Loading projects..." />
                    ) : completedProjects.length === 0 ? (
                      <EmptyStateCard
                        title="No completed projects yet"
                        description="Your finished solar installations will appear here once completed."
                      />
                    ) : (
                      completedProjects.map((proj) => (
                        <ProjectCard key={proj.id} project={proj} onClick={() => openCompletedProject(proj)} />
                      ))
                    )}
                  </>
                )}
              </div>
            </section>
          )}
        </>
      )}

      {/* My Projects View - Show when isMyProjectsView is true and no detail view is open */}
      {isMyProjectsView && !selectedBidDetail && !selectedAwaitingBid && !selectedOngoingProject && !selectedVendor && !showFinalizeView && !selectedPendingCard && !showProjectDetailsView && !selectedCompletedProject && !selectedCancelledProject && (
        <section className="my-projects-view">
          <div className="mp-sticky">
            <div className="my-projects-header">
              <h1 className="view-title">My Projects</h1>
            </div>
            <div className="sub-tabs-container">
              <button
                className={`sub-tab ${myProjectsSubTab === 'requests' ? 'active' : ''}`}
                onClick={() => setMyProjectsSubTab('requests')}
              >
                Requests ({requestReqs.length})
              </button>
              <button
                className={`sub-tab ${myProjectsSubTab === 'pending' ? 'active' : ''}`}
                onClick={() => setMyProjectsSubTab('pending')}
              >
                Pending ({pendingReqs.length})
              </button>
              <button
                className={`sub-tab ${myProjectsSubTab === 'awaiting' ? 'active' : ''}`}
                onClick={() => setMyProjectsSubTab('awaiting')}
              >
                Awaiting Bids ({myProjectsAwaitingProjects.length})
              </button>
              <button
                className={`sub-tab ${myProjectsSubTab === 'ongoing' ? 'active' : ''}`}
                onClick={() => setMyProjectsSubTab('ongoing')}
              >
                Ongoing ({ongoingProjects.length})
              </button>
              <button
                className={`sub-tab ${myProjectsSubTab === 'completed' ? 'active' : ''}`}
                onClick={() => setMyProjectsSubTab('completed')}
              >
                Completed ({completedProjects.length})
              </button>
              <button
                className={`sub-tab ${myProjectsSubTab === 'cancelled' ? 'active' : ''}`}
                onClick={() => setMyProjectsSubTab('cancelled')}
              >
                Cancelled ({cancelledReqs.length})
              </button>
            </div>
          </div>

          <div className="bids-list">
            {(myProjectsSubTab === 'requests' || myProjectsSubTab === 'pending') && (() => {
              const list = myProjectsSubTab === 'pending' ? pendingReqs : requestReqs;
              if (requirementsLoading) {
                return <EmptyStateCard loading title="Loading requirements..." />;
              }
              if (list.length === 0) {
                return (
                  <EmptyStateCard
                    title={myProjectsSubTab === 'pending' ? 'No pending requirements' : 'No requests yet'}
                    description={
                      myProjectsSubTab === 'pending'
                        ? 'Requirements under review or awaiting action will appear here.'
                        : 'Post a new requirement to start receiving solar quotes from vendors.'
                    }
                  />
                );
              }
              return list.map((req) => {
                const chip = STATUS_CHIP_MAP[req.status] || { label: req.status, cls: 'under-review' };
                return (
                  <div
                    key={req.id}
                    className="bid-card"
                    onClick={() => {
                      if (myProjectsSubTab === 'pending') {
                        openRequirementInPending(req);
                      } else {
                        openRequirementInRequests(req);
                      }
                    }}
                  >
                    <div className="bid-icon">
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <div className="bid-info">
                      <h3 className="bid-name">{req.title}</h3>
                      <p className="bid-specs">
                        {[
                          formatPropLabel(req.propertyType),
                          req.city,
                          req.capacityKw ? `${req.capacityKw} kW` : 'Path B Est.',
                          `ID: ${req.requirementCode || req.id}`,
                        ].filter(Boolean).join(' • ')}
                      </p>
                      <div style={{ display: 'flex', gap: '8px', marginTop: '6px', flexWrap: 'wrap' }}>
                        {isEditableStatus(req.status) && (
                          <button
                            type="button"
                            className="req-action-btn req-action-btn--edit"
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditRequirement?.(req);
                            }}
                          >
                            Edit
                          </button>
                        )}
                        <button
                          type="button"
                          className="req-action-btn req-action-btn--duplicate"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDuplicateRequirement?.(req);
                          }}
                        >
                          Duplicate
                        </button>
                        {isCancellableStatus(req.status) && (
                          <button
                            type="button"
                            className="req-action-btn req-action-btn--cancel"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenCancelRequirement?.(req);
                            }}
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                    <span className={`bid-status ${chip.cls}`}>{chip.label}</span>
                  </div>
                );
              });
            })()}

            {myProjectsSubTab === 'awaiting' && (
              <>
                {requirementsLoading ? (
                  <EmptyStateCard loading title="Loading requirements..." />
                ) : myProjectsAwaitingProjects.length === 0 ? (
                  <EmptyStateCard
                    title="No requirements awaiting bids"
                    description="Approved requirements open for vendor bidding will appear here."
                  />
                ) : (
                  myProjectsAwaitingProjects.map(project => (
                    <ProjectCard 
                      key={project.id} 
                      project={project}
                      onClick={() => setSelectedAwaitingBid(project)}
                    />
                  ))
                )}
              </>
            )}

            {myProjectsSubTab === 'ongoing' && (
              <>
                {projectsLoading ? (
                  <EmptyStateCard loading title="Loading projects..." />
                ) : ongoingProjects.length === 0 ? (
                  <EmptyStateCard
                    title="No ongoing projects yet"
                    description="Once you finalize a vendor bid, your active installation will appear here."
                  />
                ) : (
                  ongoingProjects.map((proj) => (
                    <ProjectCard
                      key={proj.id}
                      project={proj}
                      onClick={() => openOngoingProject(proj)}
                    />
                  ))
                )}
              </>
            )}

            {myProjectsSubTab === 'completed' && (
              <>
                {projectsLoading ? (
                  <EmptyStateCard loading title="Loading projects..." />
                ) : completedProjects.length === 0 ? (
                  <EmptyStateCard
                    title="No completed projects yet"
                    description="Your finished solar installations will appear here once completed."
                  />
                ) : (
                  completedProjects.map((proj) => (
                    <ProjectCard
                      key={proj.id}
                      project={proj}
                      onClick={() => openCompletedProject(proj)}
                    />
                  ))
                )}
              </>
            )}

            {myProjectsSubTab === 'cancelled' && (
              <>
                {requirementsLoading ? (
                  <EmptyStateCard loading title="Loading requirements..." />
                ) : cancelledReqs.length === 0 ? (
                  <EmptyStateCard
                    title="No cancelled requirements"
                    description="Any requirements you cancel will be listed here for reference."
                  />
                ) : (
                  cancelledReqs.map((req) => (
                    <ProjectCard
                      key={req.id}
                      project={{
                        id: req.id,
                        name: req.title,
                        specs: [
                          req.capacityKw ? `${req.capacityKw} kW` : null,
                          formatPropLabel(req.propertyType),
                          req.city,
                        ].filter(Boolean).join(' • '),
                        icon: 'sun',
                        type: 'cancelled',
                        status: 'Cancelled',
                        progress: 0,
                      }}
                      onClick={() => setSelectedCancelledProject({
                        id: req.id,
                        name: req.title,
                        specs: [
                          req.capacityKw ? `${req.capacityKw} kW` : null,
                          formatPropLabel(req.propertyType),
                          req.city,
                        ].filter(Boolean).join(' • '),
                        location: [req.city, req.state].filter(Boolean).join(', '),
                        systemType: req.systemType || (req.solutionTypes || []).join(', '),
                        projectId: req.requirementCode || `REQ-${req.id}`,
                        cancelledOn: req.cancelledAt ? new Date(req.cancelledAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—',
                        cancelReason: req.cancelReason || 'Cancelled',
                        cancelDescription: req.cancelDescription || req.cancelReason || 'No description provided.',
                        requirement: req,
                      })}
                    />
                  ))
                )}
              </>
            )}
          </div>
        </section>
      )}

      {/* Ongoing Project Detail View */}
      {selectedOngoingProject && !showInstalledByVendorProfile && (
        <section className="ongoing-project-detail-view">
          <div className="bid-detail-header-section">
            <button className="bid-detail-back-btn" onClick={() => setSelectedOngoingProject(null)}>
              <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            <div className="bid-detail-header-content">
              <h2 className="bid-detail-heading">{selectedOngoingProject.name} • {selectedOngoingProject.progress}%</h2>
              <p className="bid-detail-location">
                {selectedOngoingProject.specs}
                {selectedOngoingProject.projectCode && !String(selectedOngoingProject.specs || '').includes(selectedOngoingProject.projectCode)
                  ? ` • ${selectedOngoingProject.projectCode}`
                  : ''}
              </p>
            </div>
            <div className="bid-detail-menu-wrapper" ref={projectMenuDropdown.ref}>
              <button 
                className="bid-detail-menu-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  projectMenuDropdown.setIsOpen(!projectMenuDropdown.isOpen);
                }}
              >
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <circle cx="5" cy="12" r="2"/>
                  <circle cx="12" cy="12" r="2"/>
                  <circle cx="19" cy="12" r="2"/>
                </svg>
              </button>
              {projectMenuDropdown.isOpen && (
                <div className="project-menu-dropdown">
                  <button 
                    className="project-menu-item"
                    onClick={() => {
                      projectMenuDropdown.setIsOpen(false);
                      if (selectedOngoingProject.projectCode) {
                        handleDownloadAgreement(selectedOngoingProject.projectCode);
                      }
                    }}
                  >
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    {agreementDownloading ? 'Downloading Agreement...' : 'Download Agreement PDF'}
                  </button>
                  <button 
                    className="project-menu-item"
                    onClick={() => {
                      projectMenuDropdown.setIsOpen(false);
                      setRaiseDisputeModalOpen(true);
                    }}
                  >
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                      <path d="M12 6v6l4 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                    </svg>
                    Raise a Dispute
                  </button>
                  <button 
                    className="project-menu-item help"
                    onClick={() => {
                      projectMenuDropdown.setIsOpen(false);
                    }}
                  >
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      <circle cx="12" cy="17" r="0.5" fill="currentColor" strokeWidth="1"/>
                    </svg>
                    Need Help
                  </button>
                  
                </div>
              )}
            </div>
          </div>

          <div className="ongoing-project-detail-content">
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', margin: '0px 0' }}>
              <div style={{
                width: '200px',
                height: '200px',
                borderRadius: '50%',
                background: `conic-gradient(#007E3E 0deg ${selectedOngoingProject.progress * 3.6}deg, #e0e0e0 ${selectedOngoingProject.progress * 3.6}deg 360deg)`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative'
              }}>
                <div style={{
                  width: '170px',
                  height: '170px',
                  borderRadius: '50%',
                  background: 'white',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <div style={{
                    fontSize: '48px',
                    fontWeight: '700',
                    color: '#007E3E',
                    fontFamily: "'Bricolage Grotesque', sans-serif"
                  }}>
                    {selectedOngoingProject.progress}%
                  </div>
                  <div style={{
                    fontSize: '14px',
                    color: '#666',
                    marginTop: '8px',
                    fontFamily: "'Manrope', sans-serif"
                  }}>
                    COMPLETE
                  </div>
                </div>
              </div>
            </div>

            <div style={{ textAlign: 'center', marginBottom: '0px' }}>
              <h3 style={{
                fontSize: '24px',
                fontWeight: '600',
                color: '#1a1a1a',
                margin: '0 0 8px 0',
                fontFamily: "'Manrope', sans-serif"
              }}>
                {selectedOngoingProject.status === 'awaiting_start' ? 'Project Finalized — Awaiting Start' : 'Installation in progress'}
              </h3>
              <p style={{
                fontSize: '14px',
                color: '#666',
                margin: 0,
                fontFamily: "'Manrope', sans-serif"
              }}>
                {selectedOngoingProject.expectedCompletionAt
                  ? `Est. completion: ${new Date(selectedOngoingProject.expectedCompletionAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`
                  : 'Schedule confirmed with vendor'}
                {selectedOngoingProject.projectCode ? ` • ${selectedOngoingProject.projectCode}` : ''}
              </p>
            </div>

            <div style={{ display: 'flex', gap: '12px', marginBottom: '0px', flexWrap: 'wrap' }}>
              <button
                type="button"
                disabled={!selectedOngoingProject.projectCode || agreementDownloading}
                onClick={() => handleDownloadAgreement(selectedOngoingProject.projectCode)}
                style={{
                  flex: 1,
                  padding: '12px',
                  border: '1px solid #007E3E',
                  borderRadius: '30px',
                  background: '#F0FDF4',
                  color: '#007E3E',
                  cursor: selectedOngoingProject.projectCode ? 'pointer' : 'not-allowed',
                  fontSize: '14px',
                  fontWeight: '600',
                  fontFamily: "'Manrope', sans-serif",
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '18px', height: '18px' }}>
                  <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z" stroke="currentColor" strokeWidth="2"/>
                  <path d="M12 11v6M9 14l3 3 3-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                {agreementDownloading ? 'Downloading...' : 'Agreement PDF'}
              </button>
              <button
                type="button"
                onClick={() => setShowInstalledByVendorProfile(true)}
                style={{
                  flex: 1,
                  padding: '12px',
                  border: '1px solid #e0e0e0',
                  borderRadius: '30px',
                  background: 'white',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '600',
                  fontFamily: "'Manrope', sans-serif",
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '18px', height: '18px' }}>
                  <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2"/>
                  <line x1="3" y1="9" x2="21" y2="9" stroke="currentColor" strokeWidth="2"/>
                </svg>
                Photos & Docs
              </button>
              <button type="button" style={{
                flex: 1,
                padding: '12px',
                border: '1px solid #e0e0e0',
                borderRadius: '30px',
                background: 'white',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '600',
                fontFamily: "'Manrope', sans-serif",
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}>
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '18px', height: '18px' }}>
                  <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2"/>
                  <line x1="3" y1="9" x2="21" y2="9" stroke="currentColor" strokeWidth="2"/>
                </svg>
                Chat
              </button>
            </div>

            {(() => {
              const schedules = projectPaymentData?.schedules || selectedOngoingProject.paymentSchedules || selectedOngoingProject.milestones || [];
              const nextPayable = schedules.find((s) => s.status === 'due' || s.status === 'partially_paid')
                || schedules.find((s) => s.status !== 'paid' && !s.hasPendingProof);
              return (
                <button
                  type="button"
                  disabled={!nextPayable}
                  onClick={() => nextPayable && openPayModalForSchedule(nextPayable)}
                  style={{
                    width: '100%',
                    padding: '14px',
                    background: nextPayable ? '#007E3E' : '#9ca3af',
                    color: 'white',
                    border: 'none',
                    borderRadius: '30px',
                    cursor: nextPayable ? 'pointer' : 'not-allowed',
                    fontSize: '16px',
                    fontWeight: '600',
                    fontFamily: "'Manrope', sans-serif",
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px'
                  }}
                >
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '18px', height: '18px' }}>
                    <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="2"/>
                    <line x1="3" y1="10" x2="21" y2="10" stroke="currentColor" strokeWidth="2"/>
                  </svg>
                  {nextPayable
                    ? `Pay Now — ${nextPayable.title} (₹${Number(nextPayable.remainingAmount ?? nextPayable.amount ?? 0).toLocaleString('en-IN')})`
                    : 'All Milestones Paid'}
                </button>
              );
            })()}
          </div>

          {paySuccessBanner && (
            <div style={{
              margin: '14px 20px 0 20px',
              padding: '12px 14px',
              borderRadius: '10px',
              background: '#ECFDF5',
              border: '1px solid #A7F3D0',
              color: '#065F46',
              fontSize: '13px',
              fontWeight: 600,
              fontFamily: "'Manrope', sans-serif",
            }}>
              {paySuccessBanner}
            </div>
          )}

          <div style={{
            padding: '12px',
            margin: '20px 20px 0 20px',
            border: '1px solid #FFA500',
            borderRadius: '12px',
            background: '#FFFBF0',
            display: 'flex',
            gap: '10px',
            alignItems: 'flex-start'
          }}>
            <div style={{
              width: '20px',
              height: '20px',
              minWidth: '20px',
              borderRadius: '50%',
              background: '#FFA500',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              fontSize: '12px',
              fontWeight: 'bold',
              marginTop: '1px'
            }}>
              ⊗
            </div>
            <div>
              <p style={{
                margin: 0,
                fontSize: '12px',
                color: '#1a1a1a',
                fontFamily: "'Inter', sans-serif",
                fontWeight: '400',
                fontStyle: 'normal',
                lineHeight: '1.3'
              }}>
                Payments route through ZBE first and release to the vendor per milestone — Never pay outside the app.
              </p>
            </div>
          </div>

          {/* Milestone & Payments Section */}
          <div style={{
            marginTop: '24px',
            margin: '20px 20px 0px 20px',
            padding: '20px',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            background: '#fafafa'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
              <h3 style={{
                fontSize: '13px',
                fontWeight: '700',
                color: '#1a1a1a',
                margin: 0,
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                fontFamily: "'Manrope', sans-serif",
                textAlign: 'left'
              }}>
                Milestone & Payments
              </h3>
              {projectPaymentData && (
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#007E3E', fontFamily: "'Manrope', sans-serif" }}>
                  Paid: ₹{Number(projectPaymentData.paidAmount || 0).toLocaleString('en-IN')} / ₹{Number(projectPaymentData.totalAmount || 0).toLocaleString('en-IN')}
                </span>
              )}
            </div>

            {ongoingProjectLoading && !(projectPaymentData?.schedules || selectedOngoingProject.milestones || []).length ? (
              <p style={{ margin: 0, fontSize: '13px', color: '#6b7280' }}>Loading payment milestones...</p>
            ) : (() => {
              const displaySchedules = projectPaymentData?.schedules || selectedOngoingProject.paymentSchedules || selectedOngoingProject.milestones || [];
              if (!displaySchedules.length) {
                return <p style={{ margin: 0, fontSize: '13px', color: '#6b7280' }}>No milestone schedule available.</p>;
              }
              return displaySchedules.map((ms, idx, arr) => {
                const isPaid = ['paid', 'verified', 'completed'].includes(ms.status);
                const isDue = ms.status === 'due' || ms.status === 'partially_paid';
                const hasProof = Boolean(ms.hasPendingProof);
                return (
                  <div
                    key={ms.id || idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '12px 0',
                      borderBottom: idx < arr.length - 1 ? '1px solid #e5e7eb' : 'none',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      background: isPaid ? '#007E3E' : isDue ? '#FFA500' : '#e5e7eb',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: isPaid || isDue ? 'white' : '#999',
                      fontSize: '18px',
                      flexShrink: 0,
                    }}>
                      {isPaid ? '✓' : isDue ? '⊗' : '⊙'}
                    </div>
                    <div style={{ flex: 1, minWidth: '160px' }}>
                      <p style={{
                        margin: 0,
                        fontSize: '16px',
                        fontWeight: '600',
                        color: '#1a1a1a',
                        fontFamily: "'Manrope', sans-serif",
                        textAlign: 'left',
                      }}>
                        {ms.title}
                      </p>
                      <p style={{
                        margin: '4px 0 0 0',
                        fontSize: '12px',
                        color: isPaid ? '#007E3E' : hasProof ? '#B45309' : '#666',
                        fontFamily: "'Manrope', sans-serif",
                        textAlign: 'left',
                      }}>
                        {isPaid
                          ? 'Paid & Verified'
                          : hasProof
                            ? 'Offline proof submitted — awaiting verification'
                            : ms.dueOn
                              ? `Due on ${new Date(ms.dueOn).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`
                              : ms.description || `Status: ${ms.status}`}
                      </p>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <p style={{
                        margin: '0 0 4px 0',
                        fontSize: '16px',
                        fontWeight: '700',
                        color: '#1a1a1a',
                        fontFamily: "'Bricolage Grotesque', sans-serif",
                      }}>
                        ₹{Number(ms.amount || 0).toLocaleString('en-IN')}
                      </p>
                      <p style={{
                        margin: 0,
                        fontSize: '12px',
                        color: isPaid ? '#007E3E' : '#666',
                        fontWeight: '600',
                        fontFamily: "'Bricolage Grotesque', sans-serif",
                      }}>
                        {ms.percent}%
                      </p>
                    </div>
                    {!isPaid && !hasProof && (
                      <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                        <button
                          type="button"
                          onClick={() => { openPayModalForSchedule(ms); setPayMethod('online'); }}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '20px',
                            border: 'none',
                            background: isDue ? '#007E3E' : '#E5E7EB',
                            color: isDue ? '#fff' : '#374151',
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            fontFamily: "'Manrope', sans-serif",
                          }}
                        >
                          Pay Now
                        </button>
                        <button
                          type="button"
                          onClick={() => { openPayModalForSchedule(ms); setPayMethod('offline'); }}
                          style={{
                            padding: '6px 10px',
                            borderRadius: '20px',
                            border: '1px solid #d1d5db',
                            background: '#fff',
                            color: '#374151',
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            fontFamily: "'Manrope', sans-serif",
                          }}
                        >
                          Upload Proof
                        </button>
                      </div>
                    )}
                  </div>
                );
              });
            })()}

            {/* Project Payment History & Invoices */}
            {(projectPaymentData?.payments || []).length > 0 && (
              <div style={{ marginTop: '18px', paddingTop: '14px', borderTop: '1px solid #e5e7eb' }}>
                <h4 style={{ margin: '0 0 10px', fontSize: '12px', fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                  Payment History &amp; Receipts
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {projectPaymentData.payments.map((pay) => (
                    <div
                      key={pay.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '10px 12px',
                        background: '#fff',
                        border: '1px solid #e5e7eb',
                        borderRadius: '10px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ textAlign: 'left' }}>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: '#111827' }}>
                          ₹{Number(pay.amount).toLocaleString('en-IN')} · {String(pay.method || '').toUpperCase()} ({pay.status.replace(/_/g, ' ')})
                        </div>
                        <div style={{ fontSize: '11px', color: '#6b7280' }}>
                          {new Date(pay.createdAt).toLocaleString()}
                          {pay.utrReference ? ` • UTR: ${pay.utrReference}` : ''}
                          {pay.invoiceNo ? ` • ${pay.invoiceNo}` : ''}
                        </div>
                        {pay.rejectReason && (
                          <div style={{ fontSize: '11px', color: '#dc2626', marginTop: '2px' }}>
                            Rejected: {pay.rejectReason}
                          </div>
                        )}
                      </div>
                      {pay.invoiceId && (
                        <button
                          type="button"
                          onClick={() => downloadInvoicePdf(pay.invoiceId, `${pay.invoiceNo || `invoice-${pay.invoiceId}`}.pdf`)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '20px',
                            border: '1px solid #007E3E',
                            background: '#F0FDF4',
                            color: '#007E3E',
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Invoice PDF
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Milestone Payment Modal (Online Dev Gateway / Offline Proof Upload) */}
          {payModalSchedule && (
            <div
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(0,0,0,0.5)',
                zIndex: 1100,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '16px',
              }}
              onClick={() => !paySubmitting && setPayModalSchedule(null)}
            >
              <div
                style={{
                  background: '#fff',
                  borderRadius: '16px',
                  maxWidth: '460px',
                  width: '100%',
                  padding: '24px',
                  boxShadow: '0 20px 50px rgba(0,0,0,0.2)',
                  textAlign: 'left',
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#111827' }}>
                    Pay Milestone: {payModalSchedule.title}
                  </h3>
                  <button
                    type="button"
                    disabled={paySubmitting}
                    onClick={() => setPayModalSchedule(null)}
                    style={{ border: 'none', background: 'transparent', fontSize: '20px', cursor: 'pointer', color: '#6b7280' }}
                  >
                    ×
                  </button>
                </div>

                <div style={{ padding: '12px', background: '#F0FDF4', borderRadius: '10px', marginBottom: '16px', border: '1px solid #BBF7D0' }}>
                  <div style={{ fontSize: '12px', color: '#166534', fontWeight: 600 }}>AMOUNT PAYABLE ({payModalSchedule.percent}%)</div>
                  <div style={{ fontSize: '22px', fontWeight: 700, color: '#007E3E', marginTop: '2px' }}>
                    ₹{Number(payModalSchedule.remainingAmount ?? payModalSchedule.amount ?? 0).toLocaleString('en-IN')}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
                  <button
                    type="button"
                    onClick={() => { setPayMethod('online'); setPayError(''); }}
                    style={{
                      flex: 1,
                      padding: '10px',
                      borderRadius: '10px',
                      border: payMethod === 'online' ? '2px solid #007E3E' : '1px solid #d1d5db',
                      background: payMethod === 'online' ? '#F0FDF4' : '#fff',
                      color: payMethod === 'online' ? '#007E3E' : '#374151',
                      fontWeight: 700,
                      fontSize: '13px',
                      cursor: 'pointer',
                    }}
                  >
                    Online (Instant Dev)
                  </button>
                  <button
                    type="button"
                    onClick={() => { setPayMethod('offline'); setPayError(''); }}
                    style={{
                      flex: 1,
                      padding: '10px',
                      borderRadius: '10px',
                      border: payMethod === 'offline' ? '2px solid #007E3E' : '1px solid #d1d5db',
                      background: payMethod === 'offline' ? '#F0FDF4' : '#fff',
                      color: payMethod === 'offline' ? '#007E3E' : '#374151',
                      fontWeight: 700,
                      fontSize: '13px',
                      cursor: 'pointer',
                    }}
                  >
                    Offline (Bank Proof)
                  </button>
                </div>

                <form onSubmit={handleSubmitMilestonePayment}>
                  {payMethod === 'offline' ? (
                    <>
                      <div style={{ marginBottom: '12px' }}>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px', color: '#374151' }}>
                          UTR / Bank Reference Number
                        </label>
                        <input
                          type="text"
                          value={payUtr}
                          onChange={(e) => setPayUtr(e.target.value)}
                          placeholder="e.g. UTR1234567890"
                          style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db', boxSizing: 'border-box' }}
                        />
                      </div>
                      <div style={{ marginBottom: '14px' }}>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px', color: '#374151' }}>
                          Upload Transfer Screenshot / Receipt (PDF, JPG, PNG)
                        </label>
                        <div style={{ position: 'relative' }}>
                          <input
                            type="file"
                            id="payment-proof-upload"
                            accept=".pdf,image/png,image/jpeg"
                            onChange={(e) => setPayFile(e.target.files?.[0] || null)}
                            style={{ display: 'none' }}
                          />
                          <label
                            htmlFor="payment-proof-upload"
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '8px',
                              width: '100%',
                              padding: '12px 16px',
                              borderRadius: '8px',
                              border: '2px dashed #d1d5db',
                              background: '#f9fafb',
                              cursor: 'pointer',
                              transition: 'all 0.2s ease',
                              boxSizing: 'border-box',
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.borderColor = '#007E3E';
                              e.currentTarget.style.background = '#f0fdf4';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.borderColor = '#d1d5db';
                              e.currentTarget.style.background = '#f9fafb';
                            }}
                          >
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M21 15V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V15" stroke="#007E3E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              <path d="M17 8L12 3L7 8" stroke="#007E3E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              <path d="M12 3V15" stroke="#007E3E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                            <span style={{ fontSize: '14px', fontWeight: 600, color: '#007E3E' }}>
                              {payFile ? payFile.name : 'Choose File'}
                            </span>
                            {!payFile && (
                              <span style={{ fontSize: '12px', color: '#6b7280' }}>
                                or drag and drop
                              </span>
                            )}
                          </label>
                          {payFile && (
                            <div style={{
                              marginTop: '8px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              padding: '8px 12px',
                              background: '#f0fdf4',
                              borderRadius: '6px',
                              border: '1px solid #bbf7d0'
                            }}>
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M9 12L11 14L15 10M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z" stroke="#16a34a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                              <span style={{ fontSize: '13px', color: '#16a34a', fontWeight: 500, flex: 1 }}>
                                {payFile.name}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();
                                  setPayFile(null);
                                  document.getElementById('payment-proof-upload').value = '';
                                }}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  cursor: 'pointer',
                                  padding: '2px',
                                  display: 'flex',
                                  alignItems: 'center',
                                }}
                              >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                  <path d="M18 6L6 18M6 6L18 18" stroke="#dc2626" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </>
                  ) : (
                    <p style={{ fontSize: '13px', color: '#4b5563', marginTop: 0, marginBottom: '16px' }}>
                      Payments route through ZBE Escrow first and settle to the vendor after verification. Dev gateway verifies instantly.
                    </p>
                  )}

                  {payError && (
                    <p style={{ color: '#dc2626', fontSize: '13px', margin: '0 0 12px', fontWeight: 600 }}>{payError}</p>
                  )}

                  <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      disabled={paySubmitting}
                      onClick={() => setPayModalSchedule(null)}
                      style={{
                        padding: '10px 18px',
                        borderRadius: '24px',
                        border: '1px solid #d1d5db',
                        background: '#fff',
                        cursor: 'pointer',
                        fontWeight: 600,
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={paySubmitting}
                      style={{
                        padding: '10px 20px',
                        borderRadius: '24px',
                        border: 'none',
                        background: '#007E3E',
                        color: '#fff',
                        cursor: 'pointer',
                        fontWeight: 600,
                      }}
                    >
                      {paySubmitting
                        ? 'Processing...'
                        : payMethod === 'offline'
                          ? 'Submit Proof'
                          : `Pay ₹${Number(payModalSchedule.remainingAmount ?? payModalSchedule.amount ?? 0).toLocaleString('en-IN')}`}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Completion Handover OTP Section */}
          <div style={{
            marginTop: '24px',
            margin: '20px 20px 0px 20px',
            padding: '20px',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            background: '#fafafa'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '16px'
            }}>
              <h3 style={{
                fontSize: '13px',
                fontWeight: '700',
                color: '#007E3E',
                margin: 0,
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                fontFamily: "'Manrope', sans-serif",
                textAlign: 'left'
              }}>
                Completion Handover OTP
              </h3>
              <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '20px', height: '20px', color: '#007E3E' }}>
                <rect x="3" y="11" width="18" height="10" rx="2" stroke="currentColor" strokeWidth="2" fill="none"/>
                <path d="M7 11V7a5 5 0 0110 0v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            </div>

            <p style={{
              fontSize: '16px',
              fontWeight: '600',
              color: '#1a1a1a',
              margin: '0 0 8px 0',
              fontFamily: "'Manrope', sans-serif",
              textAlign: 'left'
            }}>
              Verify installation first — Share this OTP with your vendor to mark the project as complete
            </p>

            <p style={{
              fontSize: '14px',
              color: '#666',
              margin: '0 0 16px 0',
              fontFamily: "'Manrope', sans-serif",
              textAlign: 'left',
              lineHeight: '1.5'
            }}>
              Inspect the installation photos, documents, and physical setup first. Share this {completionOtpData?.otpLength || 4}-digit code only when completely satisfied.
            </p>

            {(completionStatusData?.completionNote || selectedOngoingProject?.completionNote) && (
              <div style={{ marginBottom: '12px', padding: '10px 12px', background: '#fff', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '13px', color: '#374151', textAlign: 'left' }}>
                <strong>Vendor Completion Note:</strong> {completionStatusData?.completionNote || selectedOngoingProject?.completionNote}
              </div>
            )}

            {(completionStatusData?.completionDocs?.length > 0 || completionStatusData?.installationPhotos?.length > 0) && (
              <div style={{ marginBottom: '14px', textAlign: 'left' }}>
                <div style={{ fontSize: '12px', fontWeight: '600', color: '#4b5563', marginBottom: '6px' }}>Completion Photos &amp; Documents</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {[...(completionStatusData?.installationPhotos || []), ...(completionStatusData?.completionDocs || [])].map((doc, idx) => (
                    <button
                      key={doc.id || idx}
                      type="button"
                      onClick={() => fetchAuthorizedFileUrl(doc.fileUrl || getProjectFileUrl(doc.id)).then((url) => window.open(url, '_blank', 'noopener')).catch(() => {})}
                      style={{
                        padding: '6px 10px',
                        fontSize: '12px',
                        background: '#fff',
                        border: '1px solid #d1d5db',
                        borderRadius: '6px',
                        color: '#007E3E',
                        cursor: 'pointer',
                        fontWeight: '600'
                      }}
                    >
                      {doc.name || `Document ${idx + 1}`} ↗
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selectedOngoingProject?.otpWithheldReason && (
              <div style={{ marginBottom: '14px', padding: '10px 12px', background: '#FEF3C7', borderRadius: '8px', border: '1px solid #F59E0B', fontSize: '13px', color: '#92400E', textAlign: 'left' }}>
                <strong>OTP Withheld:</strong> {selectedOngoingProject.otpWithheldReason}
              </div>
            )}

            {completionOtpData?.otp ? (
              <div style={{ marginBottom: '16px' }}>
                <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-start' }}>
                  {String(completionOtpData.otp).split('').map((digit, idx) => (
                    <div key={idx} style={{
                      width: '56px',
                      height: '56px',
                      border: '2px solid #007E3E',
                      borderRadius: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '24px',
                      fontWeight: '700',
                      color: '#1a1a1a',
                      fontFamily: "'Bricolage Grotesque', sans-serif",
                      background: 'white'
                    }}>
                      {digit}
                    </div>
                  ))}
                </div>
                {completionOtpData?.expiresAt && (
                  <p style={{ fontSize: '12px', color: '#6b7280', marginTop: '8px', marginBottom: 0, textAlign: 'left' }}>
                    Valid until {new Date(completionOtpData.expiresAt).toLocaleString()}
                    {completionOtpData.isLocked ? ' · Locked due to failed attempts (ask vendor to resend)' : ''}
                  </p>
                )}
              </div>
            ) : (
              <p style={{ fontSize: '13px', color: '#6b7280', margin: '0 0 14px 0', textAlign: 'left' }}>
                {completionOtpData?.isLocked
                  ? 'OTP is temporarily locked after maximum failed attempts. Ask the vendor to resend a new OTP.'
                  : completionOtpData?.isExpired
                  ? 'Previous completion OTP expired. Ask the vendor to resend a new OTP.'
                  : 'OTP will appear here once the vendor submits completion proof and requests handover.'}
              </p>
            )}

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => {
                  setWithholdError('');
                  setWithholdModalOpen(true);
                }}
                style={{
                  padding: '9px 14px',
                  borderRadius: '8px',
                  border: '1px solid #d1d5db',
                  background: '#ffffff',
                  color: '#374151',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Withhold OTP
              </button>
              <button
                type="button"
                onClick={() => setRaiseDisputeModalOpen(true)}
                style={{
                  padding: '9px 14px',
                  borderRadius: '8px',
                  border: '1px solid #FCA5A5',
                  background: '#FEF2F2',
                  color: '#B91C1C',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Raise Issue
              </button>
            </div>

            {withholdModalOpen && (
              <div style={{ marginTop: '14px', padding: '14px', background: '#fff', borderRadius: '8px', border: '1px solid #d1d5db', textAlign: 'left' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px', color: '#111827' }}>
                  Reason for withholding completion OTP
                </label>
                <textarea
                  rows={2}
                  value={withholdReason}
                  onChange={(e) => setWithholdReason(e.target.value)}
                  placeholder="Describe pending installation work or issue..."
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '13px', boxSizing: 'border-box' }}
                />
                {withholdError && <div style={{ color: '#DC2626', fontSize: '12px', marginTop: '6px' }}>{withholdError}</div>}
                <div style={{ display: 'flex', gap: '8px', marginTop: '10px', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => { setWithholdModalOpen(false); setWithholdError(''); }}
                    style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid #d1d5db', background: '#fff', fontSize: '12px', cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={withholdSubmitting}
                    onClick={handleWithholdOtpSubmit}
                    style={{ padding: '6px 12px', borderRadius: '6px', border: 'none', background: '#DC2626', color: '#fff', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                  >
                    {withholdSubmitting ? 'Saving...' : 'Confirm Withhold'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Installed By Section */}
          <div style={{
            marginTop: '24px',
            margin: '20px 20px 20px 20px',
            padding: '20px',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            background: '#fafafa'
          }}>
            <h3 style={{
              fontSize: '13px',
              fontWeight: '700',
              color: '#1a1a1a',
              margin: '0 0 16px 0',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              fontFamily: "'Manrope', sans-serif",
              textAlign: 'left'
            }}>
              Installed By
            </h3>

            <div style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '16px',
              justifyContent: 'space-between'
            }}>
              {/* Vendor Avatar & Info */}
              <div style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '16px',
                flex: 1
              }}>
                {/* Vendor Avatar */}
                <div style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '50%',
                  background: '#E8F5E9',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '24px',
                  fontWeight: '700',
                  color: '#007E3E',
                  fontFamily: "'Bricolage Grotesque', sans-serif",
                  flexShrink: 0
                }}>
                  {selectedOngoingProject.vendor?.initials || 'ZB'}
                </div>

                {/* Vendor Info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: '4px'
                  }}>
                    <h4 style={{
                      margin: 0,
                      fontSize: '16px',
                      fontWeight: '600',
                      color: '#1a1a1a',
                      fontFamily: "'Bricolage Grotesque', sans-serif"
                    }}>
                      {selectedOngoingProject.vendor?.companyName || 'Assigned Vendor'}
                    </h4>
                    <svg viewBox="0 0 24 24" fill="#007E3E" xmlns="http://www.w3.org/2000/svg" style={{ width: '18px', height: '18px' }}>
                      <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                    </svg>
                  </div>
                  <p style={{
                    margin: 0,
                    fontSize: '14px',
                    color: '#666',
                    fontFamily: "'Manrope', sans-serif",
                    textAlign: 'left'
                  }}>
                    {[selectedOngoingProject.vendor?.city, selectedOngoingProject.vendor?.state].filter(Boolean).join(', ') || 'India'}
                  </p>
                </div>
              </div>

              {/* Rating - Right Side */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                flexShrink: 0
              }}>
                <svg viewBox="0 0 24 24" fill="#FFA500" xmlns="http://www.w3.org/2000/svg" style={{ width: '16px', height: '16px' }}>
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                </svg>
                <span style={{
                  fontSize: '14px',
                  fontWeight: '600',
                  color: '#FFA500',
                  fontFamily: "'Manrope', sans-serif"
                }}>
                  {selectedOngoingProject.vendor?.rating ?? 0} ({selectedOngoingProject.vendor?.reviewsCount ?? 0})
                </span>
              </div>
            </div>

            {/* View Vendor Profile Button */}
            <button 
              onClick={() => setShowInstalledByVendorProfile(true)}
              style={{
              width: '100%',
              marginTop: '16px',
              padding: '12px',
              border: '2px solid #007E3E',
              background: 'white',
              borderRadius: '30px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '600',
              color: '#007E3E',
              fontFamily: "'Manrope', sans-serif",
              transition: 'all 0.3s ease'
            }}>
              View Vendor Profile
            </button>
          </div>
        </section>
      )}

      {/* Installed By Vendor Profile View - Photos & Documents */}
      {showInstalledByVendorProfile && selectedOngoingProject && (
        <section className="bid-detail-view">
          {/* Header */}
          <div className="bid-detail-header-section">
            <button className="bid-detail-back-btn" onClick={() => setShowInstalledByVendorProfile(false)}>
              <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            <div className="bid-detail-header-content">
              <h2 className="bid-detail-heading" style={{ textAlign: 'left' }}>Photos & Documents</h2>
              <p className="bid-detail-location" style={{ textAlign: 'left' }}>
                {selectedOngoingProject.title || selectedOngoingProject.type?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'Solar Project'} • ID: {selectedOngoingProject.projectCode}
              </p>
            </div>
            <button className="bid-detail-menu-btn">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <circle cx="5" cy="12" r="2"/>
                <circle cx="12" cy="12" r="2"/>
                <circle cx="19" cy="12" r="2"/>
              </svg>
            </button>
          </div>

          {/* Content */}
          <div className="bid-detail-content-section">
            {/* Tabs */}
            <div style={{
              display: 'flex',
              gap: '12px',
              marginBottom: '24px',
              borderBottom: '1px solid #e5e7eb',
              paddingBottom: '12px',
              justifyContent: 'flex-start'
            }}>
              <button 
                onClick={() => setPhotosDocsFilter('all')}
                style={{
                  padding: '8px 16px',
                  background: photosDocsFilter === 'all' ? '#f0fdf4' : 'transparent',
                  border: photosDocsFilter === 'all' ? '1.5px solid #007E3E' : '1.5px solid #e5e7eb',
                  borderRadius: '20px',
                  cursor: 'pointer',
                  fontSize: '13px',
                  fontWeight: photosDocsFilter === 'all' ? '600' : '500',
                  color: photosDocsFilter === 'all' ? '#007E3E' : '#666',
                  fontFamily: "'Manrope', sans-serif",
                  transition: 'all 0.2s ease'
                }}
              >
                All
              </button>
              <button 
                onClick={() => setPhotosDocsFilter('photos')}
                style={{
                  padding: '8px 16px',
                  background: photosDocsFilter === 'photos' ? '#f0fdf4' : 'transparent',
                  border: photosDocsFilter === 'photos' ? '1.5px solid #007E3E' : '1.5px solid #e5e7eb',
                  borderRadius: '20px',
                  cursor: 'pointer',
                  fontSize: '13px',
                  fontWeight: photosDocsFilter === 'photos' ? '600' : '500',
                  color: photosDocsFilter === 'photos' ? '#007E3E' : '#666',
                  fontFamily: "'Manrope', sans-serif",
                  transition: 'all 0.2s ease'
                }}
              >
                Photos
              </button>
              <button 
                onClick={() => setPhotosDocsFilter('documents')}
                style={{
                  padding: '8px 16px',
                  background: photosDocsFilter === 'documents' ? '#f0fdf4' : 'transparent',
                  border: photosDocsFilter === 'documents' ? '1.5px solid #007E3E' : '1.5px solid #e5e7eb',
                  borderRadius: '20px',
                  cursor: 'pointer',
                  fontSize: '13px',
                  fontWeight: photosDocsFilter === 'documents' ? '600' : '500',
                  color: photosDocsFilter === 'documents' ? '#007E3E' : '#666',
                  fontFamily: "'Manrope', sans-serif",
                  transition: 'all 0.2s ease'
                }}
              >
                Documents
              </button>
            </div>

            {/* Loading State */}
            {ongoingProjectDetailLoading && (
              <p style={{ padding: '12px', textAlign: 'center', color: '#6B7280' }}>Loading project details...</p>
            )}

            {/* Recent Photos */}
            {!ongoingProjectDetailLoading && ongoingProjectDetail && (photosDocsFilter === 'all' || photosDocsFilter === 'photos') && (() => {
              const photos = ongoingProjectDetail.updates?.flatMap(update => 
                (update.photos || []).filter(photo => {
                  const mime = photo.mimeType || '';
                  return mime.startsWith('image/');
                })
              ) || [];
              
              return photos.length > 0 ? (
                <div style={{ marginBottom: '24px' }}>
                  <h3 style={{
                    fontSize: '14px',
                    fontWeight: '600',
                    color: '#1a1a1a',
                    margin: '0 0 12px 0',
                    fontFamily: "'Manrope', sans-serif",
                    textAlign: 'left'
                  }}>
                    Recent Photos
                  </h3>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: '12px'
                  }}>
                    {photos.slice(0, 6).map((photo, idx) => (
                      <AuthImage
                        key={idx}
                        src={getProjectFileUrl(photo.filePath)}
                        alt={photo.title || `Photo ${idx + 1}`}
                        style={{
                          width: '100%',
                          height: '120px',
                          objectFit: 'cover',
                          borderRadius: '12px',
                          cursor: 'pointer'
                        }}
                      />
                    ))}
                  </div>
                </div>
              ) : (photosDocsFilter === 'photos' ? (
                <div style={{ padding: '24px', textAlign: 'center', color: '#6B7280' }}>
                  No photos available
                </div>
              ) : null);
            })()}

            {/* Recent Documents */}
            {!ongoingProjectDetailLoading && ongoingProjectDetail && (photosDocsFilter === 'all' || photosDocsFilter === 'documents') && (() => {
              const documents = ongoingProjectDetail.documents || [];
              
              const getFileTypeInfo = (mimeType, originalName) => {
                const mime = (mimeType || '').toLowerCase();
                const name = (originalName || '').toLowerCase();
                
                if (mime.includes('pdf') || name.endsWith('.pdf')) {
                  return { label: 'PDF', bgColor: '#FFE5E5', textColor: '#EF4444' };
                } else if (mime.includes('word') || name.endsWith('.doc') || name.endsWith('.docx')) {
                  return { label: 'DOC', bgColor: '#E0F2FE', textColor: '#0284C7' };
                } else if (mime.includes('excel') || name.endsWith('.xls') || name.endsWith('.xlsx')) {
                  return { label: 'XLS', bgColor: '#D1FAE5', textColor: '#059669' };
                } else if (mime.includes('dwg') || name.endsWith('.dwg')) {
                  return { label: 'DWG', bgColor: '#E0F2FE', textColor: '#0284C7' };
                } else if (mime.includes('image')) {
                  return { label: 'IMG', bgColor: '#FEF3C7', textColor: '#D97706' };
                } else {
                  return { label: 'FILE', bgColor: '#F3F4F6', textColor: '#6B7280' };
                }
              };

              const formatFileSize = (bytes) => {
                if (!bytes) return '';
                const mb = bytes / (1024 * 1024);
                return mb >= 1 ? `${mb.toFixed(1)} MB` : `${(bytes / 1024).toFixed(0)} KB`;
              };

              const formatDate = (dateStr) => {
                if (!dateStr) return '';
                const date = new Date(dateStr);
                return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
              };

              return documents.length > 0 ? (
                <div>
                  <h3 style={{
                    fontSize: '14px',
                    fontWeight: '600',
                    color: '#1a1a1a',
                    margin: '0 0 12px 0',
                    fontFamily: "'Manrope', sans-serif",
                    textAlign: 'left'
                  }}>
                    Recent Documents
                  </h3>
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px'
                  }}>
                    {documents.slice(0, 10).map((doc) => {
                      const fileInfo = getFileTypeInfo(doc.mimeType, doc.originalName);
                      return (
                        <div 
                          key={doc.id}
                          onClick={() => downloadProjectFile(doc.filePath, doc.originalName)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                            padding: '12px',
                            border: '1px solid #e5e7eb',
                            borderRadius: '8px',
                            cursor: 'pointer'
                          }}
                        >
                          <div style={{
                            width: '40px',
                            height: '40px',
                            background: fileInfo.bgColor,
                            borderRadius: '8px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '12px',
                            fontWeight: '700',
                            color: fileInfo.textColor,
                            fontFamily: "'Manrope', sans-serif"
                          }}>
                            {fileInfo.label}
                          </div>
                          <div style={{ flex: 1 }}>
                            <p style={{
                              margin: '0 0 4px 0',
                              fontSize: '13px',
                              fontWeight: '600',
                              color: '#1a1a1a',
                              fontFamily: "'Manrope', sans-serif",
                              textAlign: 'left'
                            }}>
                              {doc.title || doc.originalName}
                            </p>
                            <p style={{
                              margin: 0,
                              fontSize: '11px',
                              color: '#666',
                              fontFamily: "'Manrope', sans-serif",
                              textAlign: 'left'
                            }}>
                              {fileInfo.label} {doc.sizeBytes ? `• ${formatFileSize(doc.sizeBytes)}` : ''} {doc.createdAt ? `• ${formatDate(doc.createdAt)}` : ''}
                            </p>
                          </div>
                          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '18px', height: '18px', color: '#666', cursor: 'pointer' }}>
                            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            <polyline points="7 10 12 15 17 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            <line x1="12" y1="15" x2="12" y2="3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (photosDocsFilter === 'documents' ? (
                <div style={{ padding: '24px', textAlign: 'center', color: '#6B7280' }}>
                  No documents available
                </div>
              ) : null);
            })()}

            {/* Empty State */}
            {!ongoingProjectDetailLoading && ongoingProjectDetail && 
              (!ongoingProjectDetail.updates || ongoingProjectDetail.updates.length === 0) &&
              (!ongoingProjectDetail.documents || ongoingProjectDetail.documents.length === 0) && (
              <p style={{ padding: '24px', textAlign: 'center', color: '#6B7280' }}>
                No photos or documents available yet.
              </p>
            )}
          </div>
        </section>
      )}

      {/* Completed Project Detail View */}
      {selectedCompletedProject && (
        <section className="completed-project-detail-view">
          <div className="bid-detail-header-section">
            <button className="bid-detail-back-btn" onClick={() => setSelectedCompletedProject(null)}>
              <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            <div className="bid-detail-header-content">
              <h2 className="bid-detail-heading">Project Completed</h2>
              <p className="bid-detail-subheading">{selectedCompletedProject.name} • ID: {selectedCompletedProject.projectId}</p>
            </div>
            <div className="completed-project-menu-wrapper" ref={completedProjectMenuRef}>
              <button 
                className="menu-btn"
                onClick={() => setCompletedProjectMenuOpen(!completedProjectMenuOpen)}
              >
                <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="5" cy="12" r="2"/>
                  <circle cx="12" cy="12" r="2"/>
                  <circle cx="19" cy="12" r="2"/>
                </svg>
              </button>
              {completedProjectMenuOpen && (
                <div className="completed-project-menu">
                  <button 
                    className="completed-project-menu-item"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCompletedProjectMenuOpen(false);
                      // Scroll to specs section
                      const specsSection = document.querySelector('.completed-specs-section');
                      if (specsSection) {
                        specsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }
                    }}
                  >
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    View Project Details
                  </button>
                  <button 
                    className="completed-project-menu-item"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCompletedProjectMenuOpen(false);
                      setSelectedCompletedProject(null);
                      if (onNavigate) {
                        onNavigate('helpsupport');
                      }
                    }}
                  >
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      <circle cx="12" cy="17" r="0.5" fill="currentColor" strokeWidth="1"/>
                    </svg>
                    Need Help
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="completed-project-content">
            {/* Success Section */}
            <div className="completed-success-wrapper">
              <div className="completed-success-rings">
                <div className="completed-success-inner">
                  <svg className="completed-success-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
              </div>
              <h2 className="completed-title">Project Fully Completed</h2>
              <p className="completed-description">Your residential solar installation has been successfully configured, certified, and handed over.</p>
            </div>

            {/* Photos & Documents Button */}
            <button className="completed-docs-button">
              <svg className="completed-docs-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 16M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Photos & Docs / HOTO Documents
            </button>
          </div>

          {/* Project Details & Specifications Section */}
          <div className="completed-specs-section">
            <h3 className="completed-project-name">{selectedCompletedProject.name}</h3>
            <p className="completed-location">{selectedCompletedProject.location}</p>

            <div className="completed-details-grid">
              <div className="completed-detail-item">
                <p className="completed-detail-label">System Type</p>
                <p className="completed-detail-value">{selectedCompletedProject.systemType}</p>
              </div>
              <div className="completed-detail-item">
                <p className="completed-detail-label">Project ID</p>
                <p className="completed-detail-value">{selectedCompletedProject.projectId}</p>
              </div>
              <div className="completed-detail-item">
                <p className="completed-detail-label">Project Duration</p>
                <p className="completed-detail-value">{selectedCompletedProject.duration}</p>
              </div>
              <div className="completed-detail-item">
                <p className="completed-detail-label">Completed On</p>
                <p className="completed-detail-value">{selectedCompletedProject.completedOn}</p>
              </div>
              <div className="completed-detail-item">
                <p className="completed-detail-label">Total Project Cost</p>
                <p className="completed-cost-value">{selectedCompletedProject.totalCost}</p>
              </div>
            </div>
          </div>

          {/* Milestone & Payments Section */}
          <div className="milestone-payments-section">
            <h3 className="milestone-title">MILESTONE &amp; PAYMENTS</h3>
            {(completedProjectDetail?.milestones?.length > 0 ? completedProjectDetail.milestones : []).map((m, idx) => (
              <div className="milestone-item" key={m.id || idx}>
                <div className="milestone-icon">
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <div className="milestone-content">
                  <h4 className="milestone-name">{m.title || `Milestone ${idx + 1}`}</h4>
                  <p className="milestone-status">
                    {m.status === 'paid' ? `Paid ${m.paidAt ? new Date(m.paidAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) : ''}` : (m.status || 'Completed')}
                  </p>
                </div>
                <div className="milestone-amount">
                  <p className="milestone-price">₹{Number(m.amount || 0).toLocaleString('en-IN')}</p>
                  {m.percentage != null && <p className="milestone-percentage">{m.percentage}%</p>}
                </div>
              </div>
            ))}
            {(!completedProjectDetail?.milestones || completedProjectDetail.milestones.length === 0) && (
              <p style={{ fontSize: '13px', color: '#6b7280', margin: '8px 0' }}>All project milestones settled.</p>
            )}
          </div>

          {/* Defect Liability Period Section */}
          {(() => {
            const dlp = completedProjectDetail?.dlp;
            const dlpEnd = dlp?.endsOn ? new Date(dlp.endsOn) : null;
            const daysRemaining = dlp?.daysRemaining ?? (dlpEnd ? Math.max(0, Math.ceil((dlpEnd.getTime() - Date.now()) / (1000 * 60 * 60 * 24))) : null);
            return (
              <div className="defect-liability-section">
                <div className="defect-header">
                  <svg className="defect-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect x="6" y="11" width="12" height="8" rx="1" stroke="currentColor" strokeWidth="2"/>
                    <path d="M9 11V7c0-1.1.9-2 2-2h2c1.1 0 2 .9 2 2v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                  <div className="defect-title-wrapper">
                    <h3 className="defect-title">DEFECT LIABILITY PERIOD</h3>
                    <p className="defect-description">Post-installation support for workmanship-related issues during the warranty period.</p>
                  </div>
                </div>

                <div className="defect-content">
                  <div className="defect-badge">{dlp?.status ? dlp.status.toUpperCase() : 'ACTIVE'}</div>
                  <div className="defect-duration">12 Months</div>

                  <div className="defect-detail-item">
                    <p className="defect-detail-label">Valid Until</p>
                    <p className="defect-detail-value">
                      {dlpEnd ? dlpEnd.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                    </p>
                  </div>
                  <div className="defect-detail-item">
                    <p className="defect-detail-label">Days Remaining</p>
                    <p className="defect-detail-value">{daysRemaining != null ? `${daysRemaining} days` : '—'}</p>
                  </div>
                </div>

                <button
                  className="defect-service-button"
                  onClick={() => {
                    setDlpError('');
                    setRaiseDLPServiceModalOpen(true);
                  }}
                >
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M9 13h6m-6 4h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                  <div className="defect-service-text">
                    <h4 className="defect-service-title">Raise Service Request</h4>
                    <p className="defect-service-desc">Report installation or workmanship issues</p>
                  </div>
                  <svg className="defect-arrow" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M5 12h14m-7-7l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
              </div>
            );
          })()}

          {/* Installed By Section */}
          {(() => {
            const v = completedProjectDetail?.vendor || selectedCompletedProject?.vendor || {};
            const vName = v.companyName || v.name || 'Assigned Vendor';
            const vInitials = (vName || 'ZB').slice(0, 2).toUpperCase();
            const vLoc = [v.city, v.state].filter(Boolean).join(', ') || selectedCompletedProject?.location || 'India';
            const rev = completedProjectReview;
            return (
              <div className="installed-by-section">
                <h3 className="installed-by-title">INSTALLED BY</h3>

                <div className="vendor-info-row">
                  <div className="vendor-avatar">{vInitials}</div>
                  <div className="vendor-details">
                    <div className="vendor-name-wrapper">
                      <h4 className="vendor-name">{vName}</h4>
                      <svg className="vendor-verified" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </div>
                    <p className="vendor-location">{vLoc}</p>
                  </div>
                  <div className="vendor-rating">
                    <svg viewBox="0 0 24 24" fill="#F59E0B" xmlns="http://www.w3.org/2000/svg">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                    </svg>
                    <span className="rating-value">{Number(v.rating || 0).toFixed(1)} ({v.reviewsCount || 0})</span>
                  </div>
                </div>

                {rev ? (
                  <div className="feedback-section" style={{ textAlign: 'left' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <h4 className="feedback-title" style={{ margin: 0 }}>YOUR REVIEW ({rev.overall}/5 ★)</h4>
                      {rev.canEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingReviewId(rev.id);
                            setVendorRating(rev.overall || 5);
                            setInstallQualityRating(rev.installationQuality || 5);
                            setProfessionalismRating(rev.professionalism || 5);
                            setTimelineRating(rev.timeline || 5);
                            setPlatformRating(rev.platformRating || 5);
                            setVendorFeedback(rev.comment || '');
                            setReviewError('');
                            setShowVendorRatingModal(true);
                          }}
                          style={{ padding: '4px 10px', borderRadius: '6px', border: '1px solid #007E3E', background: '#fff', color: '#007E3E', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                        >
                          Edit Review
                        </button>
                      )}
                    </div>
                    {rev.comment && <p className="feedback-description" style={{ marginBottom: '8px' }}>{rev.comment}</p>}
                    {rev.photos?.length > 0 && (
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
                        {rev.photos.map((p, idx) => (
                          <AuthImage key={p.id || idx} src={getIssueFileUrl(p.filePath)} alt="Review" style={{ width: '64px', height: '64px', objectFit: 'cover', borderRadius: '6px' }} />
                        ))}
                      </div>
                    )}
                    {rev.reply?.reply && (
                      <div style={{ padding: '10px', background: '#F3F4F6', borderRadius: '8px', fontSize: '13px', color: '#374151', marginTop: '8px' }}>
                        <strong>Vendor Reply:</strong> {rev.reply.reply}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="feedback-section">
                    <h4 className="feedback-title">HOW WAS YOUR EXPERIENCE?</h4>
                    <p className="feedback-description">Your feedback helps us improve the solar marketplace.</p>
                    <div className="star-rating">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <svg
                          key={star}
                          viewBox="0 0 24 24"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                          className="star"
                          onClick={() => {
                            setEditingReviewId(null);
                            setVendorRating(star);
                            setReviewError('');
                            setShowVendorRatingModal(true);
                          }}
                        >
                          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </section>
      )}

      {/* Bids Received View */}
      {selectedAwaitingBid && !selectedBidDetail && !selectedVendor && !showFinalizeView && (() => {
        const liveList = bidsData?.bids || [];
        const unmaskedBids = liveList.filter((b) => !b.masked).map(mapBidToCardVendor);
        const maskedBids = liveList.filter((b) => b.masked);
        const unlockFee = bidsData?.unlockFee ?? 200;
        const lockedCount = bidsData?.lockedCount ?? maskedBids.length;
        const totalBidsCount = bidsData?.totalBids ?? selectedAwaitingBid.totalBids ?? liveList.length;
        const deadlineStr = formatDeadlineBadge(bidsData?.requirement?.biddingDeadline || selectedAwaitingBid?.requirement?.biddingDeadline);
        const sortLabelMap = {
          newest: 'Newest Bids',
          recommended: 'Recommended',
          lowest: 'Lowest Bid',
          price: 'Lowest Bid',
          highest: 'Highest Rated',
          rating: 'Highest Rated',
          fastest: 'Fastest Install',
          timeline: 'Fastest Install',
          experience: 'Most Experienced',
        };

        return (
          <section className="bids-received-view">
            <div className="bids-received-header">
              <button className="back-btn" onClick={() => setSelectedAwaitingBid(null)}>
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
              <div className="header-info">
                <h2 className="header-title">Bids Received • {totalBidsCount}</h2>
                <p className="header-subtitle">
                  {selectedAwaitingBid.projectName} • ID: {selectedAwaitingBid.projectId}
                  {deadlineStr ? ` • ${deadlineStr}` : ''}
                </p>
              </div>
              <button className="menu-btn" type="button" onClick={loadRequirementBids} title="Refresh bids">
                <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="5" cy="12" r="2"/>
                  <circle cx="12" cy="12" r="2"/>
                  <circle cx="19" cy="12" r="2"/>
                </svg>
              </button>
            </div>

            <div className="bids-controls">
              <div className="verified-badge">
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <span>All bids ZBE-verified</span>
              </div>
              <div className="sort-dropdown" ref={sortDropdownDropdown.ref}>
                <button
                  className="sort-btn"
                  onClick={() => sortDropdownDropdown.setIsOpen(!sortDropdownDropdown.isOpen)}
                >
                  <span>Sort: {sortLabelMap[selectedSort] || 'Lowest Bid'}</span>
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>

                {sortDropdownDropdown.isOpen && (
                  <div className="sort-menu">
                    <div className="sort-menu-header">Sort By</div>
                    {[
                      { key: 'lowest', label: 'Lowest Bid' },
                      { key: 'highest', label: 'Highest Rated' },
                      { key: 'fastest', label: 'Fastest Installation' },
                      { key: 'experience', label: 'Most Experienced' },
                      { key: 'newest', label: 'Newest Bids' },
                      { key: 'recommended', label: 'Recommended' },
                    ].map((opt) => (
                      <button
                        key={opt.key}
                        className={`sort-option ${selectedSort === opt.key ? 'active' : ''}`}
                        onClick={() => {
                          setSelectedSort(opt.key);
                          sortDropdownDropdown.setIsOpen(false);
                        }}
                      >
                        <span>{opt.label}</span>
                        {selectedSort === opt.key ? (
                          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <circle cx="12" cy="12" r="9" fill="var(--color-primary)"/>
                            <circle cx="12" cy="12" r="5" fill="white"/>
                          </svg>
                        ) : (
                          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <circle cx="12" cy="12" r="9" stroke="#D1D5DB" strokeWidth="2"/>
                          </svg>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {bidsLoading && (
              <p style={{ padding: '20px', textAlign: 'center', color: '#6B7280' }}>Loading verified bids...</p>
            )}
            {!bidsLoading && bidsError && (
              <p style={{ padding: '20px', textAlign: 'center', color: '#DC2626' }}>{bidsError}</p>
            )}
            {!bidsLoading && !bidsError && liveList.length === 0 && (
              <div className="locked-bids-container" style={{ textAlign: 'center', color: '#6B7280' }}>
                No verified bids received yet. Vendors are preparing proposals and admin verification is in progress.
              </div>
            )}

            {!bidsLoading && !bidsError && (
              <div className="bid-cards-list">
                {unmaskedBids.map((vendor) => (
                  <VendorBidCard
                    key={vendor.bidId}
                    vendor={vendor}
                    onVendorSelect={setSelectedVendor}
                    onToggleShortlist={handleToggleShortlist}
                    onRejectBid={(v) => { setRejectReason(''); setRejectModalBid(v); }}
                    onAskQuestion={(v) => { setInfoMessage(''); setInfoModalBid(v); }}
                    onFinalize={(v) => {
                      setFinalizeTargetVendor(v);
                      setFinalizeAgreed(false);
                      setFinalizeError('');
                      setFinalizedResult(null);
                      setShowFinalizeView(true);
                    }}
                  />
                ))}

                {!bidsUnlocked && lockedCount > 0 && (
                  <>
                    <div className="locked-bids-container">
                      <div className="locked-bids-message">
                        <div className="lock-icon">
                          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <rect x="3" y="11" width="18" height="10" rx="2" stroke="#F59E0B" strokeWidth="2" fill="none"/>
                            <path d="M7 11V7a5 5 0 0110 0v4" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round"/>
                          </svg>
                        </div>
                        <div className="lock-text">
                          <h4>{lockedCount} more {lockedCount === 1 ? 'bid' : 'bids'} waiting</h4>
                          <p>Unlock all bids in full detail to compare brands, pricing and timelines side by side</p>
                        </div>
                      </div>

                      <button className="unlock-bids-btn" onClick={() => setShowUnlockModal(true)}>
                        Unlock All Bids • ₹{unlockFee}
                      </button>
                    </div>

                    {maskedBids.map((mb) => (
                      <div
                        key={mb.id}
                        className="vendor-bid-card"
                        style={{ position: 'relative', cursor: 'pointer', overflow: 'hidden' }}
                        onClick={() => setShowUnlockModal(true)}
                      >
                        <div className="vendor-header" style={{ marginBottom: '12px' }}>
                          <div className="vendor-logo">**</div>
                          <div className="vendor-info">
                            <h3 className="vendor-name">{mb.vendorName} (Rank #{mb.rank})</h3>
                            <p style={{ margin: 0, fontSize: '12px', color: '#6B7280' }}>ZBE-Verified Bid • Locked</p>
                          </div>
                          <span style={{ fontSize: '11px', fontWeight: 700, padding: '4px 10px', borderRadius: '999px', background: '#FEF3C7', color: '#B45309' }}>
                            LOCKED
                          </span>
                        </div>

                        <div style={{ filter: 'blur(6px)', userSelect: 'none', pointerEvents: 'none', opacity: 0.65 }}>
                          <div className="bid-price-section">
                            <h2 className="bid-price">₹ X.XX L</h2>
                            <p className="subsidy-text">Unlock to view pricing &amp; subsidy details</p>
                          </div>
                          <div className="specs-row">
                            <span className="spec-pill">Panel: Hidden</span>
                            <span className="spec-pill">Inverter: Hidden</span>
                            <span className="spec-pill">Cable: Hidden</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}

            <BidUnlockModal
              isOpen={showUnlockModal}
              onClose={() => !unlockSubmitting && setShowUnlockModal(false)}
              onConfirm={handleConfirmUnlock}
            />

            {infoModalBid && (
              <div className="bid-unlock-overlay" onClick={() => !infoSubmitting && setInfoModalBid(null)}>
                <div className="bid-unlock-modal" onClick={(e) => e.stopPropagation()}>
                  <div className="modal-header">
                    <h2 className="modal-title">Ask {infoModalBid.name}</h2>
                    <button className="modal-close" onClick={() => setInfoModalBid(null)}>✕</button>
                  </div>
                  <div className="modal-content">
                    <p className="modal-description">Send a question to the vendor about their bid specifications, warranty, or timeline.</p>
                    <textarea
                      className="form-input"
                      rows={4}
                      style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                      placeholder="Write your question here..."
                      value={infoMessage}
                      onChange={(e) => setInfoMessage(e.target.value)}
                    />
                  </div>
                  <div className="modal-footer">
                    <button className="btn-cancel" onClick={() => setInfoModalBid(null)}>Cancel</button>
                    <button
                      className="btn-unlock"
                      disabled={infoSubmitting || infoMessage.trim().length < 2}
                      onClick={handleSubmitInfoRequest}
                    >
                      {infoSubmitting ? 'Sending...' : 'Send Question'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {rejectModalBid && (
              <div className="bid-unlock-overlay" onClick={() => !rejectSubmitting && setRejectModalBid(null)}>
                <div className="bid-unlock-modal" onClick={(e) => e.stopPropagation()}>
                  <div className="modal-header">
                    <h2 className="modal-title">Reject Bid</h2>
                    <button className="modal-close" onClick={() => setRejectModalBid(null)}>✕</button>
                  </div>
                  <div className="modal-content">
                    <p className="modal-description">Remove {rejectModalBid.name}&apos;s bid from your active comparison list.</p>
                    <textarea
                      className="form-input"
                      rows={3}
                      style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                      placeholder="Optional reason (e.g. Price above budget)"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                    />
                  </div>
                  <div className="modal-footer">
                    <button className="btn-cancel" onClick={() => setRejectModalBid(null)}>Cancel</button>
                    <button
                      className="btn-unlock"
                      style={{ background: '#dc2626' }}
                      disabled={rejectSubmitting}
                      onClick={handleSubmitRejectBid}
                    >
                      {rejectSubmitting ? 'Rejecting...' : 'Confirm Reject'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>
        );
      })()}

      {/* Vendor Profile View */}
      {selectedAwaitingBid && selectedVendor && !showFinalizeView && (() => {
        const vp = vendorProfileDetail;
        const displayName = vp?.companyName || selectedVendor.name;
        const displayLogo = vp?.initials || selectedVendor.logo;
        const displayLogoPath = vp?.logoPath || selectedVendor.logoPath;
        const displayLocation = [vp?.city || selectedVendor.city, vp?.state || selectedVendor.state].filter(Boolean).join(', ') || 'India';
        const displayRating = vp?.rating ?? selectedVendor.rating ?? 0;
        const displayReviewsCount = vp?.reviewsCount ?? selectedVendor.reviews ?? 0;
        const displayExp = vp?.experienceYears ?? selectedVendor.experience ?? 0;
        const displayProjects = vp?.projectsCompleted ?? selectedVendor.projects ?? 0;
        const certs = vp?.certifications?.length ? vp.certifications : ['ZBE Verified'];
        const dist = vp?.ratingDistribution || [5, 4, 3, 2, 1].map((stars) => ({ stars, percent: 0 }));
        const reviewsList = vendorPublicReviews?.reviews?.length ? vendorPublicReviews.reviews : (vp?.reviews || []);
        const gallery = vp?.gallery || [];
        const areas = vp?.serviceAreas || [];

        return (
          <section className="vendor-profile-view">
            <div className="vendor-profile-header">
              <BackButton onClick={() => setSelectedVendor(null)} />
              <div className="vendor-profile-title-section">
                <h2 className="vendor-profile-title">Vendor Profile</h2>
                <p className="vendor-profile-subtitle">Review vendor credentials and past performance.</p>
              </div>

              <div className="vendor-profile-menu-wrapper" ref={vendorMenuDropdown.ref}>
                <button className="vendor-profile-menu-btn" onClick={() => vendorMenuDropdown.setIsOpen(!vendorMenuDropdown.isOpen)}>
                  <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="5" cy="12" r="2"/>
                    <circle cx="12" cy="12" r="2"/>
                    <circle cx="19" cy="12" r="2"/>
                  </svg>
                </button>
                {vendorMenuDropdown.isOpen && (
                  <div className="vendor-profile-menu-dropdown">
                    <button className="vendor-profile-menu-item" onClick={() => { vendorMenuDropdown.setIsOpen(false); setInfoModalBid({ bidId: selectedVendor.bidId, name: displayName }); }}>
                      Ask a Question
                    </button>
                  </div>
                )}
              </div>
            </div>

            {vendorProfileLoading && (
              <p style={{ padding: '12px', textAlign: 'center', color: '#6B7280' }}>Loading vendor profile...</p>
            )}

            <div className="vendor-profile-card">
              <div className="vendor-header-top">
                <div className="vendor-logo-section">
                  <div className="vendor-profile-logo">
                    {displayLogoPath ? (
                      <AuthImage 
                        src={getUploadUrl(displayLogoPath)} 
                        alt={displayName}
                        fallback={displayLogo}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          borderRadius: '50%'
                        }}
                      />
                    ) : (
                      displayLogo
                    )}
                  </div>
                  <div className="vendor-info-top">
                    <h3 className="vendor-profile-name">{displayName}</h3>
                    <p className="vendor-location">{displayLocation}</p>
                  </div>
                </div>
                <div className="vendor-rating-top">
                  <svg viewBox="0 0 24 24" fill="#FFA500" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                  </svg>
                  <span className="rating-value">{displayRating}</span>
                  <span className="rating-count">({displayReviewsCount})</span>
                </div>
              </div>

              {vp?.about && (
                <p style={{ margin: '10px 0 12px', fontSize: '13px', color: '#4B5563' }}>{vp.about}</p>
              )}

              <div className="vendor-profile-stats">
                <div className="stat-item">
                  <div className="stat-icon">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" stroke="currentColor" strokeWidth="2" fill="currentColor"/>
                    </svg>
                  </div>
                  <div className="stat-content">
                    <p className="stat-number">{displayExp}+ Yrs</p>
                    <p className="stat-label">Experience</p>
                  </div>
                </div>
                <div className="stat-item">
                  <div className="stat-icon">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                  <div className="stat-content">
                    <p className="stat-number">{displayProjects}+</p>
                    <p className="stat-label">Projects Completed</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Certifications */}
            <div className="profile-section">
              <h3 className="profile-section-title">Certifications</h3>
              <div className="certifications-row">
                {certs.map((c, idx) => (
                  <span key={idx} className="certification-badge">{c}</span>
                ))}
              </div>
            </div>

            {/* Customer Reviews */}
            <div className="profile-section">
              <h3 className="profile-section-title">Customer Reviews</h3>
              <div className="reviews-summary">
                <div className="rating-display">
                  <div className="rating-number-section">
                    <span className="rating-big">{displayRating}</span>
                    <span className="rating-denominator">/ 5</span>
                  </div>
                  <div className="reviews-badge">
                    <svg viewBox="0 0 24 24" fill="var(--color-primary)" xmlns="http://www.w3.org/2000/svg">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                    </svg>
                    <span>({displayReviewsCount} Reviews)</span>
                  </div>
                </div>
                <div className="rating-distribution">
                  {dist.map((row) => (
                    <div key={row.stars} className="distribution-item">
                      <span>
                        {row.stars} star
                        {[...Array(5)].map((_, i) => (
                          <svg key={i} viewBox="0 0 24 24" fill={i < row.stars ? '#FFA500' : '#E5E7EB'} xmlns="http://www.w3.org/2000/svg">
                            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                          </svg>
                        ))}
                      </span>
                      <div className="bar"><div className="fill" style={{ width: `${row.percent}%` }}></div></div>
                      <span>{row.percent}%</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="reviews-list">
                {reviewsList.length === 0 ? (
                  <p style={{ color: '#6B7280', fontSize: '13px', margin: '8px 0' }}>No written reviews yet.</p>
                ) : (
                  reviewsList.map((rev) => {
                    const starsCount = rev.rating ?? rev.overall ?? 0;
                    const commentText = rev.feedback ?? rev.comment ?? '';
                    const replyText = typeof rev.reply === 'string' ? rev.reply : rev.reply?.reply;
                    return (
                      <div key={rev.id} className="review-card">
                        <div className="review-header">
                          <div className="reviewer-avatar">{(rev.customerName || 'C').slice(0, 2).toUpperCase()}</div>
                          <div className="review-info">
                            <p className="reviewer-name">{rev.customerName}</p>
                            <p className="review-date">{rev.createdAt ? new Date(rev.createdAt).toLocaleDateString() : ''}</p>
                          </div>
                          <div className="review-rating">
                            {[...Array(5)].map((_, i) => (
                              <svg key={i} viewBox="0 0 24 24" fill={i < starsCount ? '#FFA500' : '#E5E7EB'} xmlns="http://www.w3.org/2000/svg" width="12" height="12">
                                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                              </svg>
                            ))}
                          </div>
                        </div>
                        {commentText && <p className="review-text">{commentText}</p>}
                        {rev.photos?.length > 0 && (
                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '8px' }}>
                            {rev.photos.map((p, idx) => (
                              <AuthImage key={p.id || idx} src={getIssueFileUrl(p.filePath || p)} alt="Review" style={{ width: '56px', height: '56px', objectFit: 'cover', borderRadius: '6px' }} />
                            ))}
                          </div>
                        )}
                        {replyText && (
                          <div style={{ marginTop: '8px', padding: '8px 10px', background: '#F3F4F6', borderRadius: '6px', fontSize: '12px', color: '#374151' }}>
                            <strong>Vendor Reply:</strong> {replyText}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Project Gallery */}
            <div className="profile-section">
              <h3 className="profile-section-title">Project Gallery</h3>
              {gallery.length > 0 ? (
                <div className="gallery">
                  {gallery.slice(0, 6).map((g) => (
                    <div key={g.id} className="gallery-item">
                      <AuthImage src={getUploadUrl(g.filePath)} alt={g.title || 'Project'} className="gallery-image" />
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ color: '#6b7280', fontSize: '14px', marginTop: '8px' }}>
                  No project images available yet.
                </p>
              )}
            </div>

            {/* Service Locations */}
            <div className="profile-section">
              <h3 className="profile-section-title">Service Locations</h3>
              <div className="locations">
                {areas.length > 0 ? (
                  areas.map((a, idx) => (
                    <span key={idx} className="location-tag">{a.city || a.state}</span>
                  ))
                ) : (
                  <span className="location-tag">{displayLocation}</span>
                )}
              </div>
            </div>

            <div className="vendor-profile-actions">
              <button
                className="action-btn outline-btn"
                onClick={() => {
                  setInfoMessage('');
                  setInfoModalBid({ bidId: selectedVendor.bidId, name: displayName });
                }}
              >
                Raise a question
              </button>
              <button
                className="action-btn primary-btn"
                onClick={() => {
                  setFinalizeTargetVendor(selectedVendor);
                  setFinalizeAgreed(false);
                  setFinalizeError('');
                  setFinalizedResult(null);
                  setShowFinalizeView(true);
                }}
              >
                Finalize Vendor
              </button>
            </div>
          </section>
        );
      })()}

      {/* Bid Detail View - Only for Requests tab */}
      {selectedBidDetail && !showFinalizeView && !selectedPendingCard && (
        <section className="bid-detail-view">
          <div className="bid-detail-header-section">
            <button className="bid-detail-back-btn" onClick={() => setSelectedBidDetail(null)}>
              <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            <div className="bid-detail-header-content">
              <h2 className="bid-detail-heading">{selectedBidDetail.status}</h2>
              <p className="bid-detail-location">{selectedBidDetail.location} • ID: {selectedBidDetail.id}</p>
            </div>
            <div className="bid-detail-menu-wrapper" ref={projectMenuDropdown.ref}>
              <button 
                className="bid-detail-menu-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  projectMenuDropdown.setIsOpen(!projectMenuDropdown.isOpen);
                }}
              >
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <circle cx="5" cy="12" r="2"/>
                  <circle cx="12" cy="12" r="2"/>
                  <circle cx="19" cy="12" r="2"/>
                </svg>
              </button>
              {projectMenuDropdown.isOpen && (
                <div className="project-menu-dropdown">
                  {selectedBidDetail.requirement && isEditableStatus(selectedBidDetail.rawStatus) && (
                    <button
                      className="project-menu-item"
                      onClick={() => {
                        projectMenuDropdown.setIsOpen(false);
                        onEditRequirement?.(selectedBidDetail.requirement);
                      }}
                    >
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      Edit Requirement
                    </button>
                  )}
                  {selectedBidDetail.requirement && (
                    <button
                      className="project-menu-item"
                      onClick={() => {
                        projectMenuDropdown.setIsOpen(false);
                        onDuplicateRequirement?.(selectedBidDetail.requirement);
                        setSelectedBidDetail(null);
                      }}
                    >
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      Duplicate Requirement
                    </button>
                  )}
                  {(!selectedBidDetail.requirement || isCancellableStatus(selectedBidDetail.rawStatus)) && (
                    <button 
                      className="project-menu-item cancel"
                      onClick={() => {
                        projectMenuDropdown.setIsOpen(false);
                        if (onOpenCancelRequirement && selectedBidDetail.requirement) {
                          onOpenCancelRequirement(selectedBidDetail.requirement);
                        } else {
                          setCancelModalOpen(true);
                        }
                      }}
                    >
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M3 6h18M8 6V4c0-1.1.9-2 2-2h4c1.1 0 2 .9 2 2v2m3 0v14c0 1.1-.9 2-2 2H7c-1.1 0-2-.9-2-2V6h14z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M10 11v6M14 11v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      Cancel Project
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="bid-detail-content-section">
            {selectedBidDetail.status !== 'Recommendation' && (
              <>
                <h3 className="bid-detail-request-title">{selectedBidDetail.name} • {selectedBidDetail.statusBadgeLabel || selectedBidDetail.status}</h3>
                <p className="bid-detail-description">{selectedBidDetail.description}</p>

                {selectedBidDetail.timeline && selectedBidDetail.timeline.length > 0 && (
                  <div className="bid-timeline">
                    {selectedBidDetail.timeline.map((item, idx) => (
                      <div key={idx} className={`timeline-item ${item.status}`}>
                        <div className={`timeline-dot ${item.status}`}></div>
                        <div className="timeline-content">
                          <div className="timeline-header">
                            <h4 className="timeline-title">{item.title}</h4>
                            <span className="timeline-time">{item.time}</span>
                          </div>
                          <p className="timeline-description">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {selectedBidDetail.discussionNotes && selectedBidDetail.discussionNotes.length > 0 && (
                  <div style={{ marginTop: '20px', marginBottom: '20px' }}>
                    <h3 className="bid-checks-title">DISCUSSION NOTES</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {selectedBidDetail.discussionNotes.map((n) => (
                        <div key={n.id} style={{ padding: '10px 12px', background: '#f9fafb', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                          <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>
                            <strong>{n.authorName || 'ZBE Admin'}</strong> • {n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}
                          </div>
                          <div style={{ fontSize: '14px', color: '#111827' }}>
                            {typeof n.note === 'string' ? n.note : (typeof n.note === 'object' ? JSON.stringify(n.note) : String(n.note || ''))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedBidDetail.reqId && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!noteReply.trim() || sendingNote) return;
                      try {
                        setSendingNote(true);
                        await addRequirementNote(selectedBidDetail.reqId, noteReply.trim());
                        setNoteReply('');
                        await openRequirementInRequests({ id: selectedBidDetail.reqId });
                      } catch (err) {
                        alert(err.message || 'Failed to send reply');
                      } finally {
                        setSendingNote(false);
                      }
                    }}
                    style={{ display: 'flex', gap: '8px', marginTop: '12px', marginBottom: '16px' }}
                  >
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Reply to admin..."
                      value={noteReply}
                      onChange={(e) => setNoteReply(e.target.value)}
                      style={{ flex: 1 }}
                    />
                    <button type="submit" className="accept-continue-btn" style={{ width: 'auto', margin: 0, padding: '8px 16px' }} disabled={sendingNote}>
                      {sendingNote ? 'Sending...' : 'Send'}
                    </button>
                  </form>
                )}

                {selectedBidDetail.checks && selectedBidDetail.checks.length > 0 && (
                  <>
                    <h3 className="bid-checks-title">REASSESSMENT CHECKS</h3>
                    <div className="bid-checks-list">
                      {selectedBidDetail.checks.map((check, idx) => (
                        <div key={idx} className="bid-check-item">
                          <div className="bid-check-icon">
                            <CheckIcon type={check.icon} />
                          </div>
                          <div className="bid-check-content">
                            <h4 className="bid-check-title">{check.title}</h4>
                            <p className="bid-check-description">{check.desc}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}

            {selectedBidDetail.status === 'Recommendation' && (
              <>
                <div className="recommendation-container">
                  <div className="capacity-circle-wrapper">
                    <div className="capacity-circle-outer"></div>
                    <div className="capacity-circle">
                      <div className="capacity-value">{selectedBidDetail.capacity}</div>
                      <div className="capacity-label">{selectedBidDetail.capacityLabel}</div>
                    </div>
                  </div>

                  <div className="recommended-badge">RECOMMENDED FOR YOU</div>

                  <p className="recommendation-description" dangerouslySetInnerHTML={{ __html: selectedBidDetail.description }}></p>

                  <div className="recommendation-stats">
                    <div className="stat-box">
                      <div className="stat-header">
                        <svg className="stat-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <p className="stat-label">ESTIMATED GENERATION</p>
                      </div>
                      <p className="stat-value">{selectedBidDetail.estimatedGeneration}</p>
                      <p className="stat-desc">{selectedBidDetail.generationDesc}</p>
                    </div>
                    <div className="stat-box">
                      <div className="stat-header">
                        <svg className="stat-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <circle cx="12" cy="12" r="5" stroke="currentColor" strokeWidth="2" />
                        </svg>
                        <p className="stat-label">GOVERNMENT SUBSIDY ELIGIBILITY</p>
                      </div>
                      <p className="stat-value">{selectedBidDetail.subsidyAmount}</p>
                      <p className="stat-desc">{selectedBidDetail.subsidyDesc}</p>
                    </div>
                  </div>

                  <button className="accept-continue-btn">Accept & Continue to Bidding →</button>
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {/* Finalize Vendor Confirmation View */}
      {showFinalizeView && !showProjectDetailsView && (
        <section className="finalize-confirmation-view">
          {/* Header */}
          <div className="bids-received-header">
            <button className="back-btn" onClick={() => {
              setShowFinalizeView(false);
            }}>
              <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            <div className="header-info">
              <h2 className="header-title">Confirm & Proceed</h2>
              <p className="header-subtitle">Review your bid details before paying the token amount.</p>
            </div>
            <div ref={vendorMenuDropdown.ref}>
              <button className="menu-btn" onClick={() => vendorMenuDropdown.setIsOpen(!vendorMenuDropdown.isOpen)}>
                <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="5" cy="12" r="2"/>
                  <circle cx="12" cy="12" r="2"/>
                  <circle cx="19" cy="12" r="2"/>
                </svg>
              </button>
              {vendorMenuDropdown.isOpen && (
                <div className="project-menu-dropdown">
                  <button className="project-menu-item" onClick={() => {
                    vendorMenuDropdown.setIsOpen(false);
                    setShowProjectDetailsView(true);
                  }}>
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    View Project Details
                  </button>
                  <button className="project-menu-item cancel" onClick={() => setCancelModalOpen(true)}>
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M3 6h18M8 6V4c0-1.1.9-2 2-2h4c1.1 0 2 .9 2 2v2m3 0v14c0 1.1-.9 2-2 2H7c-1.1 0-2-.9-2-2V6h14z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M10 11v6M14 11v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    Cancel Project
                  </button>
                  <button className="project-menu-item help">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      <circle cx="12" cy="17" r="0.5" fill="currentColor" strokeWidth="1"/>
                    </svg>
                    Need Help
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Content */}
          <div className="finalize-view-content">
            {/* Vendor Card */}
            {(() => {
              const fv = finalizeTargetVendor || selectedVendor || {};
              return (
                <div className="finalize-vendor-card">
                  <div className="finalize-vendor-header">
                    <div className="finalize-vendor-avatar">{fv.logo || 'ZB'}</div>
                    <div className="finalize-vendor-info">
                      <h3 className="finalize-vendor-name">{fv.name || 'Selected Vendor'}</h3>
                      <div className="finalize-vendor-rating">
                        <svg viewBox="0 0 24 24" fill="#F59E0B" xmlns="http://www.w3.org/2000/svg">
                          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                        </svg>
                        <span>{fv.rating ?? 0} ({fv.reviews ?? 0})</span>
                        <span className="finalize-vendor-separator">•</span>
                        <span>{fv.experience ?? 0} yrs exp</span>
                      </div>
                    </div>
                    <button className="finalize-chat-btn">
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2"/>
                        <line x1="3" y1="9" x2="21" y2="9" stroke="currentColor" strokeWidth="2"/>
                      </svg>
                    </button>
                  </div>

                  <div className="finalize-price-section">
                    <div className="finalize-price">{fv.price || '—'}</div>
                    <div className="finalize-subsidy">{fv.subsidy || ''}</div>
                  </div>

                  <div className="finalize-specs">
                    {fv.panel && <span className="finalize-spec-item">Panel: <strong>{fv.panel}</strong></span>}
                    {fv.inverter && <span className="finalize-spec-item">Inverter: <strong>{fv.inverter}</strong></span>}
                    {fv.cable && <span className="finalize-spec-item">Cable: <strong>{fv.cable}</strong></span>}
                    {fv.battery && <span className="finalize-spec-item">Battery: <strong>{fv.battery}</strong></span>}
                  </div>

                  <div className="finalize-features">
                    <div className="finalize-feature">
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      <span>{fv.warranty || 'Standard warranty'}</span>
                    </div>
                    <div className="finalize-feature">
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      <span>{fv.install || 'Schedule TBD'}</span>
                    </div>
                    <div className="finalize-feature">
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <rect x="3" y="11" width="18" height="10" rx="2" stroke="currentColor" strokeWidth="2"/>
                        <path d="M7 11V7a5 5 0 0110 0v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                      </svg>
                      <span>{fv.emi ? 'EMI available' : 'No EMI'}</span>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Token Amount Section */}
            <div className="finalize-token-section">
              <div className="finalize-token-card">
                <div>
                  <div className="finalize-token-label">Token Amount</div>
                </div>
                <div className="finalize-token-amount-section">
                  <svg className="finalize-token-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect x="2" y="5" width="20" height="14" rx="2" stroke="currentColor" strokeWidth="2"/>
                    <line x1="2" y1="10" x2="22" y2="10" stroke="currentColor" strokeWidth="2"/>
                  </svg>
                  <div>
                    <div className="finalize-token-amount">₹2000</div>
                    <div className="finalize-token-text">A token payment is required to proceed.</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Important Points */}
            <div className="finalize-important-section">
              <div className="finalize-important-label">IMPORTANT:</div>
              <ul className="finalize-important-list">
                <li>This ₹2,000 token amount is required to confirm your interest.</li>
                <li>The token amount is non-refundable once the payment is completed.</li>
                <li>The final payment and project milestones will be managed as per the agreement.</li>
              </ul>

              {/* Agreement Checkbox */}
              <div className="finalize-agreement">
                <label className="finalize-checkbox-wrapper">
                  <input
                    type="checkbox"
                    checked={finalizeAgreed}
                    onChange={(e) => {
                      setFinalizeAgreed(e.target.checked);
                      if (e.target.checked) setFinalizeError('');
                    }}
                  />
                  <span className="finalize-checkbox-text">
                    I understand and agree that the ₹2,000 token amount is non-refundable and I agree to proceed with this bid.
                  </span>
                </label>
              </div>
              {finalizeError && (
                <p style={{ color: '#DC2626', fontSize: '13px', marginTop: '10px', marginBottom: 0, fontWeight: 500 }}>
                  {finalizeError}
                </p>
              )}
            </div>

            {/* Pay Now Button */}
            {(() => {
              const fv = finalizeTargetVendor || selectedVendor || {};
              return (
                <button
                  type="button"
                  className="finalize-pay-btn"
                  disabled={finalizeSubmitting || !fv.bidId}
                  onClick={() => handleConfirmFinalize(fv.bidId)}
                >
                  {finalizeSubmitting ? 'Finalizing Vendor...' : 'Pay Now ₹2000'}
                </button>
              );
            })()}
          </div>
        </section>
      )}

      {/* Project Details View - From Finalize Menu OR Pending Cards */}
      {(showProjectDetailsView || selectedPendingCard) && (() => {
        const activeReq = typeof selectedPendingCard === 'object' && selectedPendingCard !== null ? selectedPendingCard : null;
        const canEditReq = activeReq ? isEditableStatus(activeReq.status) : false;
        const allFiles = activeReq ? [...(activeReq.photos || []), ...(activeReq.electricityBills || [])] : [];
        return (
        <section className="bid-detail-view">
          {/* Header */}
          <div className="bid-detail-header-section">
            <button className="bid-detail-back-btn" onClick={() => {
              setShowProjectDetailsView(false);
              setSelectedPendingCard(null);
            }}>
              <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            <div className="bid-detail-header-content">
              <h2 className="bid-detail-heading">{activeReq?.title || 'Project Details'}</h2>
              <p className="bid-detail-location">
                {activeReq
                  ? `${formatPropLabel(activeReq.propertyType)} • ID: ${activeReq.requirementCode || activeReq.id}`
                  : 'Rooftop Solar • ID: ZBE-98201'}
              </p>
            </div>
            <div className="bid-detail-menu-wrapper" ref={projectDetailsMenuDropdown.ref}>
              <button 
                className="bid-detail-menu-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  projectDetailsMenuDropdown.setIsOpen(!projectDetailsMenuDropdown.isOpen);
                }}
              >
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <circle cx="5" cy="12" r="2"/>
                  <circle cx="12" cy="12" r="2"/>
                  <circle cx="19" cy="12" r="2"/>
                </svg>
              </button>
              {projectDetailsMenuDropdown.isOpen && (
                <div className="project-menu-dropdown">
                  {activeReq && canEditReq && (
                    <button
                      className="project-menu-item"
                      onClick={() => {
                        projectDetailsMenuDropdown.setIsOpen(false);
                        onEditRequirement?.(activeReq);
                      }}
                    >
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      Edit Requirement
                    </button>
                  )}
                  {activeReq && (
                    <button
                      className="project-menu-item"
                      onClick={() => {
                        projectDetailsMenuDropdown.setIsOpen(false);
                        onDuplicateRequirement?.(activeReq);
                        setSelectedPendingCard(null);
                      }}
                    >
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      Duplicate Requirement
                    </button>
                  )}
                  <button 
                    className="project-menu-item cancel"
                    onClick={() => {
                      projectDetailsMenuDropdown.setIsOpen(false);
                      if (activeReq && onOpenCancelRequirement) {
                        onOpenCancelRequirement(activeReq);
                      } else {
                        setCancelModalOpen(true);
                      }
                    }}
                  >
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M3 6h18M8 6V4c0-1.1.9-2 2-2h4c1.1 0 2 .9 2 2v2m3 0v14c0 1.1-.9 2-2 2H7c-1.1 0-2-.9-2-2V6h14z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M10 11v6M14 11v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    Cancel Project
                  </button>
                  <button 
                    className="project-menu-item help"
                    onClick={() => {
                      projectDetailsMenuDropdown.setIsOpen(false);
                    }}
                  >
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      <circle cx="12" cy="17" r="0.5" fill="currentColor" strokeWidth="1"/>
                    </svg>
                    Need Help
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Content */}
          <div className="bid-detail-content-section">
            <div className="project-details-container">
              
              {/* Location Section */}
              <div className="detail-section">
                <div className="detail-section-header">
                  <h3 className="detail-section-title">LOCATION</h3>
                  {(!activeReq || canEditReq) && (
                    <button className="detail-edit-btn" onClick={() => activeReq && onEditRequirement?.(activeReq)}>
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      Edit
                    </button>
                  )}
                </div>
                <div className="detail-section-content">
                  <div className="detail-row">
                    <svg className="detail-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M12 2C7.58 2 4 5.58 4 10c0 5.25 8 13 8 13s8-7.75 8-13c0-4.42-3.58-8-8-8zm0 11c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3z" stroke="currentColor" strokeWidth="2" fill="none"/>
                    </svg>
                    <div className="detail-text">
                      <p className="detail-main-text">
                        {activeReq ? [activeReq.city, activeReq.state].filter(Boolean).join(', ') : '—'}
                      </p>
                      <p className="detail-sub-text">
                        {activeReq ? (activeReq.locationText || activeReq.pincode || 'Location verified') : '—'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* System Size Section */}
              <div className="detail-section">
                <div className="detail-section-header">
                  <h3 className="detail-section-title">SYSTEM SIZE</h3>
                  {(!activeReq || canEditReq) && (
                    <button className="detail-edit-btn" onClick={() => activeReq && onEditRequirement?.(activeReq)}>
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      Edit
                    </button>
                  )}
                </div>
                <div className="detail-section-content">
                  <div className="detail-row">
                    <svg className="detail-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <div className="detail-text">
                      <p className="detail-main-text">
                        {activeReq?.capacityKw ? `${activeReq.capacityKw} kWp System Capacity` : 'To be estimated by ZBE'}
                      </p>
                      <p className="detail-sub-text">
                        {activeReq?.capacityPath === 'B' ? 'Path B capacity estimation' : 'Customer-specified capacity'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Specifications Section */}
              <div className="detail-section">
                <div className="detail-section-header">
                  <h3 className="detail-section-title">SPECIFICATIONS</h3>
                  {(!activeReq || canEditReq) && (
                    <button className="detail-edit-btn" onClick={() => activeReq && onEditRequirement?.(activeReq)}>
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      Edit
                    </button>
                  )}
                </div>
                <div className="detail-section-content">
                  <div className="detail-row">
                    <svg className="detail-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <rect x="3" y="4" width="14" height="14" rx="1" stroke="currentColor" strokeWidth="2"/>
                      <line x1="3" y1="8" x2="17" y2="8" stroke="currentColor" strokeWidth="2"/>
                      <line x1="7" y1="4" x2="7" y2="18" stroke="currentColor" strokeWidth="2"/>
                    </svg>
                    <div className="detail-text">
                      <p className="detail-main-text">
                        {activeReq?.solutionTypes?.join(', ') || 'Solar Panels'}
                      </p>
                      <p className="detail-sub-text">Selected solar &amp; energy solutions</p>
                    </div>
                  </div>
                  <div className="detail-row">
                    <svg className="detail-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M3 12v7c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2v-7M1 13h22M12 4l9 7v6M12 4L3 11v8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <div className="detail-text">
                      <p className="detail-main-text">{formatPropLabel(activeReq?.propertyType || 'residential')} Property</p>
                      <p className="detail-sub-text">Requirement status: {STATUS_CHIP_MAP[activeReq?.status]?.label || activeReq?.status}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Documents Section */}
              <div className="detail-section">
                <div className="detail-section-header">
                  <h3 className="detail-section-title">DOCUMENTS ({allFiles.length})</h3>
                  {(!activeReq || canEditReq) && (
                    <button className="detail-edit-btn" onClick={() => activeReq && onEditRequirement?.(activeReq)}>
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      Edit
                    </button>
                  )}
                </div>
                <div className="detail-section-content">
                  {allFiles.length === 0 ? (
                    <p style={{ color: '#6b7280', fontSize: '13px' }}>No files uploaded.</p>
                  ) : (
                    allFiles.map((f) => (
                      <div
                        key={f.id}
                        className="detail-row"
                        style={{ cursor: 'pointer' }}
                        onClick={async () => {
                          try {
                            const url = await fetchAuthorizedFileUrl(getRequirementFileUrl(f.filePath));
                            window.open(url, '_blank', 'noopener,noreferrer');
                          } catch (err) {
                            alert(err.message || 'Unable to open file');
                          }
                        }}
                      >
                        <svg className="detail-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        <div className="detail-text">
                          <p className="detail-main-text">{f.originalName || f.filePath}</p>
                          <p className="detail-sub-text">
                            {f.fileKind === 'electricity_bill' ? 'Electricity Bill' : 'Site Photo'}
                            {f.sizeBytes ? ` • ${(f.sizeBytes / 1024 / 1024).toFixed(2)} MB` : ''}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Additional Notes Section */}
              <div className="detail-section">
                <div className="detail-section-header">
                  <h3 className="detail-section-title">ADDITIONAL NOTES</h3>
                  {(!activeReq || canEditReq) && (
                    <button className="detail-edit-btn" onClick={() => activeReq && onEditRequirement?.(activeReq)}>
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      Edit
                    </button>
                  )}
                </div>
                <div className="detail-section-content">
                  <textarea 
                    className="detail-notes-textarea" 
                    placeholder="Add any specific notes or roof conditions (optional)"
                    rows="4"
                    value={activeReq?.notes || ''}
                    readOnly
                  ></textarea>
                </div>
              </div>
            </div>
          </div>
        </section>
        );
      })()}

      {/* Payment Success Modal */}
      {showPaymentSuccess && (
        <div className="payment-success-container">
          <div className="payment-success-content">
            {/* Success Checkmark */}
            <div className="payment-success-checkmark">
              <div className="success-circle">
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
            </div>

            {/* Title */}
            <h2 className="payment-success-title">Vendor Finalized!</h2>

            {finalizedResult?.projectCode && (
              <div style={{
                display: 'inline-block',
                margin: '6px auto 14px',
                padding: '8px 18px',
                borderRadius: '999px',
                background: '#E6F4EC',
                border: '1px solid #007E3E',
                color: '#007E3E',
                fontWeight: 700,
                fontSize: '15px',
                letterSpacing: '0.4px',
              }}>
                Project Code: {finalizedResult.projectCode}
              </div>
            )}

            {/* Message */}
            <p className="payment-success-message">
              Your vendor has been successfully finalized. Your project is now live in the Projects tab and your agreement PDF is ready.
            </p>

            {finalizedResult?.projectCode && (
              <button
                type="button"
                className="payment-success-btn"
                style={{
                  background: '#ffffff',
                  color: '#007E3E',
                  border: '1.5px solid #007E3E',
                  marginBottom: '10px',
                }}
                disabled={agreementDownloading}
                onClick={() => handleDownloadAgreement(finalizedResult.projectCode)}
              >
                {agreementDownloading ? 'Downloading Agreement...' : 'Download Agreement PDF'}
              </button>
            )}

            {/* Button */}
            <button
              type="button"
              className="payment-success-btn"
              onClick={() => {
                setShowPaymentSuccess(false);
                setShowFinalizeView(false);
                setSelectedVendor(null);
                setSelectedAwaitingBid(null);
                setSelectedBidDetail(null);
                setFinalizedResult(null);
                setFinalizeAgreed(false);
                setMainTab('projects');
                setActiveTab('in-progress');
                if (isMyProjectsView) {
                  setMyProjectsSubTab('ongoing');
                }
              }}
            >
              Go Back to My Projects
            </button>
          </div>
        </div>
      )}

      {/* Raise a Dispute Modal */}
      {raiseDisputeModalOpen && (
        <div className="cancel-modal-overlay" onClick={() => setRaiseDisputeModalOpen(false)}>
          <div className="cancel-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cancel-modal-header">
              <div className="cancel-modal-title-wrapper">
                <h2 className="cancel-modal-title">Raise a Dispute</h2>
                <p className="cancel-modal-subtitle">{selectedOngoingProject?.projectName || 'Project'}</p>
              </div>
              <button 
                className="cancel-modal-close"
                onClick={() => setRaiseDisputeModalOpen(false)}
              >
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>

            <div className="cancel-modal-content">
              <div className="cancel-modal-field">
                <CustomDropdown
                  label="Dispute Reason"
                  placeholder="Select"
                  value={disputeReason}
                  onChange={(value) => {
                    setDisputeReason(value);
                    if (disputeErrors.reason) {
                      setDisputeErrors({ ...disputeErrors, reason: '' });
                    }
                  }}
                  options={[
                    { value: 'quality', label: 'Quality issues' },
                    { value: 'incomplete', label: 'Work incomplete' },
                    { value: 'timeline', label: 'Timeline not met' },
                    { value: 'cost', label: 'Cost discrepancy' },
                    { value: 'other', label: 'Other' }
                  ]}
                  variant="light"
                />
                {disputeErrors.reason && (
                  <span className="cancel-modal-error">{disputeErrors.reason}</span>
                )}
              </div>

              <div className="cancel-modal-field">
                <label className="cancel-modal-label">Description</label>
                <textarea 
                  className={`cancel-modal-textarea ${disputeErrors.description ? 'error' : ''}`}
                  placeholder="Explain us here..."
                  rows="4"
                  value={disputeDescription}
                  onChange={(e) => {
                    setDisputeDescription(e.target.value);
                    if (disputeErrors.description) {
                      setDisputeErrors({ ...disputeErrors, description: '' });
                    }
                  }}
                ></textarea>
                {disputeErrors.description && (
                  <span className="cancel-modal-error">{disputeErrors.description}</span>
                )}
              </div>

              <div className="cancel-modal-field">
                <label className="cancel-modal-label">Add Supportive Evidence</label>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleDisputeFileUpload}
                  accept=".pdf,.jpg,.jpeg,.png"
                  multiple
                  style={{ display: 'none' }}
                />
                <div 
                  className="dispute-upload-area"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <polyline points="17 8 12 3 7 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <line x1="12" y1="3" x2="12" y2="15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <p className="dispute-upload-title">Tap to upload</p>
                  <p className="dispute-upload-subtitle">Supports PDF, JPG, PNG up to 10MB</p>
                </div>

                {/* Uploaded Files List */}
                {disputeUploadedFiles.length > 0 && (
                  <div className="dispute-files-list">
                    {disputeUploadedFiles.map((file, index) => (
                      <div key={index} className="dispute-file-item">
                        <div className="dispute-file-icon">
                          {file.type === 'application/pdf' ? (
                            <svg viewBox="0 0 24 24" fill="#DC2626" xmlns="http://www.w3.org/2000/svg">
                              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" strokeWidth="2" fill="none"/>
                              <text x="12" y="15" textAnchor="middle" fontSize="8" fill="#DC2626" fontWeight="bold">PDF</text>
                            </svg>
                          ) : (
                            <svg viewBox="0 0 24 24" fill="#2563EB" xmlns="http://www.w3.org/2000/svg">
                              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" strokeWidth="2" fill="none"/>
                              <text x="12" y="15" textAnchor="middle" fontSize="8" fill="#2563EB" fontWeight="bold">IMG</text>
                            </svg>
                          )}
                        </div>
                        <div className="dispute-file-info">
                          <p className="dispute-file-name">{file.name}</p>
                          <p className="dispute-file-size">{file.size} MB</p>
                        </div>
                        <button
                          type="button"
                          className="dispute-file-remove"
                          onClick={() => handleRemoveDisputeFile(index)}
                        >
                          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M3 6h18M8 6V4c0-1.1.9-2 2-2h4c1.1 0 2 .9 2 2v2m3 0v14c0 1.1-.9 2-2 2H7c-1.1 0-2-.9-2-2V6h14z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            <path d="M10 11v6M14 11v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button 
                className="cancel-modal-submit"
                disabled={disputeSubmitting}
                onClick={handleRaiseDisputeSubmit}
              >
                {disputeSubmitting ? 'Submitting...' : 'Submit'}
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dispute Success Screen */}
      {showDisputeSuccess && (
        <div className="payment-success-container">
          <div className="payment-success-content">
            {/* Success Icon */}
            <div className="payment-success-checkmark">
              <div className="success-circle">
                <i className="fa-solid fa-hourglass-start"></i>
              </div>
            </div>

            {/* Title */}
            <h2 className="payment-success-title">Dispute Submitted Successfully</h2>
              
            {/* Message */}
            <p className="payment-success-message">
              Your dispute has been submitted to our support team. We'll review your case and notify you once there is an update.
            </p>

            {/* Button */}
            <button   
              className="payment-success-btn"  
              onClick={() => {
                setShowDisputeSuccess(false);
              }}  
            >
              Go Back
            </button>
          </div>
        </div>
      )}

      {/* Raise DLP Service Request Modal */}
      {raiseDLPServiceModalOpen && (
        <div className="modal-overlay" onClick={() => setRaiseDLPServiceModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="modal-header">
              <div>
                <h2 className="modal-title">Raise DLP Service Requests</h2>
                <p className="modal-subtitle">{selectedCompletedProject?.name}</p>
              </div>
              <button 
                className="modal-close-btn"
                onClick={() => setRaiseDLPServiceModalOpen(false)}
              >
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>

            {/* Body */}
            <div className="modal-body">
              {/* Report Reason */}
              <div className="form-group">
                <label className="form-label">Report Reason</label>
                <CustomDropdown
                  options={[
                    { value: '', label: 'Select' },
                    { value: 'workmanship', label: 'Workmanship Issue' },
                    { value: 'material', label: 'Material Issue' },
                    { value: 'installation', label: 'Installation Issue' },
                    { value: 'performance', label: 'Performance Issue' },
                    { value: 'other', label: 'Other' }
                  ]}
                  value={dlpServiceReason}
                  onChange={(val) => setDLPServiceReason(val)}
                  placeholder="Select"
                />
              </div>

              {/* Description */}
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea 
                  className="form-textarea"
                  placeholder="Explain us here..."
                  value={dlpServiceDescription}
                  onChange={(e) => setDLPServiceDescription(e.target.value)}
                  rows="4"
                />
              </div>

              {/* File Upload */}
              <div className="form-group">
                <label className="form-label">Add Supportive Evidence</label>
                <div className="file-upload-area" onClick={() => dlpFileInputRef.current?.click()}>
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="upload-icon">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <p className="upload-text">Tap to upload</p>
                  <p className="upload-subtext">Supports PDF, JPG, PNG, up to 10MB</p>
                  <input 
                    type="file"
                    className="file-input"
                    ref={dlpFileInputRef}
                    onChange={handleDLPFileUpload}
                    multiple
                  />
                </div>

                {/* Uploaded Files List */}
                {dlpServiceFiles.length > 0 && (
                  <div className="files-list">
                    {dlpServiceFiles.map((file, index) => (
                      <div key={index} className="file-item">
                        <div className="file-icon">
                          {file.type?.includes('pdf') ? (
                            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              <text x="12" y="15" textAnchor="middle" fontSize="8" fill="#DC2626" fontWeight="bold">PDF</text>
                            </svg>
                          ) : (
                            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2"/>
                              <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor"/>
                              <path d="M21 15l-5-5L5 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          )}
                        </div>
                        <div className="file-info">
                          <p className="file-name">{file.name}</p>
                          <p className="file-size">{file.size} MB</p>
                        </div>
                        <button
                          type="button"
                          className="file-remove-btn"
                          onClick={() => handleRemoveDLPFile(index)}
                        >
                          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M3 6h18M8 6V4c0-1.1.9-2 2-2h4c1.1 0 2 .9 2 2v2m3 0v14c0 1.1-.9 2-2 2H7c-1.1 0-2-.9-2-2V6h14z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            <path d="M10 11v6M14 11v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {dlpError && <div style={{ color: '#DC2626', fontSize: '13px', marginTop: '8px' }}>{dlpError}</div>}
            </div>

            {/* Footer */}
            <div className="modal-footer">
              <button 
                className="modal-submit-btn"
                disabled={dlpSubmitting}
                onClick={handleRaiseDlpSubmit}
              >
                {dlpSubmitting ? 'Submitting...' : 'Submit'}
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancelled Project Detail View */}
      {selectedCancelledProject && (
        <section className="completed-project-detail-view">
          {/* Header */}
          <div className="bid-detail-header-section">
            <button className="bid-detail-back-btn" onClick={() => setSelectedCancelledProject(null)}>
              <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            <div className="bid-detail-header-content">
              <h2 className="bid-detail-heading">Project Cancelled</h2>
              <p className="bid-detail-subheading">{selectedCancelledProject?.name} • ID: {selectedCancelledProject?.projectId}</p>
            </div>
            <div className="bid-detail-menu-wrapper" ref={projectDetailsMenuDropdown.ref}>
              <button 
                className="bid-detail-menu-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  projectDetailsMenuDropdown.setIsOpen(!projectDetailsMenuDropdown.isOpen);
                }}
              >
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <circle cx="5" cy="12" r="2"/>
                  <circle cx="12" cy="12" r="2"/>
                  <circle cx="19" cy="12" r="2"/>
                </svg>
              </button>
              {projectDetailsMenuDropdown.isOpen && (
                <div className="project-menu-dropdown">
                  <button 
                    className="project-menu-item"
                    onClick={() => {
                      projectDetailsMenuDropdown.setIsOpen(false);
                    }}
                  >
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    View Project Details
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="completed-project-content">
            {/* Cancelled Circle Icon */}
            <div className="completed-success-wrapper">
              <div className="completed-success-rings" style={{ background: '#FEF7EB' }}>
                <div className="completed-success-inner" style={{ background: '#FDF0D9' }}>
                  <svg className="completed-success-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ color: '#F59E0B' }}>
                    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2"/>
                    <path d="M9 9l6 6M15 9l-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
              </div>
              <h2 className="completed-title">Project Cancelled</h2>
              <p className="completed-description">This project was cancelled and is no longer active.</p>
            </div>

            {/* Photos & Documents Button */}
            <button className="completed-docs-button">
              <svg className="completed-docs-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 16M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Photos & Docs / HOTO Documents
            </button>
          </div>

          {/* Project Details & Specifications Section */}
          <div className="completed-specs-section">
            <h3 className="completed-project-name">{selectedCancelledProject?.name}</h3>
            <p className="completed-location">{selectedCancelledProject?.specs}</p>

            <div className="completed-details-grid">
              <div className="completed-detail-item">
                <p className="completed-detail-label">System Type</p>
                <p className="completed-detail-value">{selectedCancelledProject?.systemType}</p>
              </div>
              <div className="completed-detail-item">
                <p className="completed-detail-label">Cancelled On</p>
                <p className="completed-detail-value">{selectedCancelledProject?.cancelledOn}</p>
              </div>
            </div>
          </div>

          {/* Cancel Reason Section */}
          <div className="cancel-reason-section">
            <div className="cancel-reason-header">
              <div className="cancel-reason-title-wrapper">
                <h3 className="cancel-reason-title">WHY WAS THIS PROJECT CANCELLED?</h3>
              </div>
            </div>

            <div className="cancel-reason-content">
              <h4 className="cancel-reason-name">
                {selectedCancelledProject?.cancelReason}
              </h4>
              <p className="cancel-reason-description">
                {selectedCancelledProject?.cancelDescription}
              </p>
            </div>
          </div>

          {/* Repost Requirements Button */}
          <button className="repost-requirements-btn">
            Repost the Requirements
          </button>
        </section>
      )}

      {/* Rate Your Vendor Modal */}
      {showVendorRatingModal && (
        <div className="modal-overlay" onClick={() => setShowVendorRatingModal(false)}>
          <div className="modal-content vendor-rating-modal" onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="modal-header">
              <div>
                <h2 className="modal-title">Rate Your Vendor</h2>
                <p className="modal-subtitle">{selectedCompletedProject?.name}</p>
              </div>
              <button 
                className="modal-close-btn"
                onClick={() => setShowVendorRatingModal(false)}
              >
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>

            {/* Body */}
            {(() => {
              const v = completedProjectDetail?.vendor || selectedCompletedProject?.vendor || {};
              const vName = v.companyName || v.name || 'Assigned Vendor';
              const vInitials = (vName || 'ZB').slice(0, 2).toUpperCase();
              const vLoc = [v.city, v.state].filter(Boolean).join(', ') || selectedCompletedProject?.location || 'India';
              const categories = [
                { label: 'Installation Quality', value: installQualityRating, setter: setInstallQualityRating },
                { label: 'Professionalism', value: professionalismRating, setter: setProfessionalismRating },
                { label: 'Timeline & Punctuality', value: timelineRating, setter: setTimelineRating },
                { label: 'ZBE Platform Experience', value: platformRating, setter: setPlatformRating },
              ];
              return (
                <div className="modal-body">
                  {/* Vendor Info */}
                  <div className="vendor-info-card">
                    <div>
                      <div className="vendor-avatar-large">{vInitials}</div>
                    </div>
                    <div className="vendor-info-text">
                      <h3 className="vendor-name-large">{vName}</h3>
                      <div className="vendor-location-rating">
                        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="location-icon">
                          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        <span className="location-text">{vLoc}</span>
                      </div>
                    </div>
                    <div className="vendor-rating-badge">
                      <svg viewBox="0 0 24 24" fill="#FFA500" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                      </svg>
                      <span>{Number(v.rating || 0).toFixed(1)} ({v.reviewsCount || 0})</span>
                    </div>
                  </div>

                  {/* Experience Question & Feedback */}
                  <div className="experience-feedback-container">
                    <h4 className="experience-title">HOW WAS YOUR EXPERIENCE WITH THIS VENDOR?</h4>
                    <p className="experience-subtitle">Your feedback helps us improve the solar marketplace.</p>
                    
                    {/* Star Rating */}
                    <div className="rating-stars">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <svg 
                          key={star}
                          viewBox="0 0 24 24" 
                          fill={star <= vendorRating ? "#FFA500" : "none"}
                          xmlns="http://www.w3.org/2000/svg" 
                          className="rating-star"
                          onClick={() => setVendorRating(star)}
                        >
                          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" stroke="#FFA500" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      ))}
                    </div>

                    {/* Detailed Category Ratings */}
                    <div style={{ display: 'grid', gap: '6px', marginBottom: '10px', textAlign: 'left' }}>
                      {categories.map((cat) => (
                        <div key={cat.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: '#374151' }}>
                          <span>{cat.label}</span>
                          <div style={{ display: 'flex', gap: '3px' }}>
                            {[1, 2, 3, 4, 5].map((s) => (
                              <button
                                key={s}
                                type="button"
                                onClick={() => cat.setter(s)}
                                style={{
                                  border: 'none',
                                  background: 'none',
                                  cursor: 'pointer',
                                  padding: '1px',
                                  color: s <= cat.value ? '#FFA500' : '#D1D5DB',
                                  fontSize: '14px',
                                  lineHeight: 1,
                                }}
                              >
                                ★
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Feedback Textarea */}
                    <textarea 
                      className="form-textarea feedback-textarea"
                      placeholder="Share Your Experience with this vendor..."
                      value={vendorFeedback}
                      onChange={(e) => setVendorFeedback(e.target.value.slice(0, 500))}
                      rows="3"
                    />
                    <div className="char-count">{vendorFeedback.length}/500</div>

                    {/* Installation Review Photos */}
                    <div style={{ marginTop: '6px', textAlign: 'left' }}>
                      <label style={{ display: 'block', fontSize: '11px', fontWeight: '600', color: '#4B5563', marginBottom: '6px' }}>
                        Upload Installation Photos (optional, up to 5)
                      </label>
                      <input
                        id="review-photos-input"
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp"
                        multiple
                        onChange={(e) => setReviewPhotos(Array.from(e.target.files || []).slice(0, 5))}
                        style={{ display: 'none' }}
                      />
                      <label htmlFor="review-photos-input" className="custom-file-upload">
                        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '13px', height: '13px' }}>
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        {reviewPhotos.length > 0 ? `${reviewPhotos.length} photo(s)` : 'Choose Photos'}
                      </label>
                      {reviewPhotos.length > 0 && (
                        <div style={{ marginTop: '6px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                          {reviewPhotos.map((file, idx) => (
                            <div key={idx} className="selected-photo-chip">
                              <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '14px', height: '14px' }}>
                                <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2"/>
                                <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor"/>
                                <path d="M21 15l-5-5L5 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                              <span>{file.name.length > 20 ? file.name.substring(0, 20) + '...' : file.name}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {reviewError && (
                      <div style={{ marginTop: '6px', color: '#DC2626', fontSize: '12px', textAlign: 'left' }}>{reviewError}</div>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Footer */}
            <div className="modal-footer">
              <button 
                className="modal-submit-btn"
                disabled={reviewSubmitting}
                onClick={handleSubmitVendorReview}
              >
                {reviewSubmitting ? 'Submitting...' : (editingReviewId ? 'Update Review' : 'Submit Review')}
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}