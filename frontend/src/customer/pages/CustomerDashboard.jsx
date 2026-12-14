import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import '../styles/CustomerDashboard.css';

import DashboardHeader from '../components/DashboardHeader';
import DashboardSidebar from '../components/DashboardSidebar';
import DashboardRightSidebar from '../components/DashboardRightSidebar';
import ProjectSection from '../components/ProjectSection';
import ChatSection from '../components/ChatSection';
import MyAccount from '../components/MyAccount';
import HelpSupport from '../components/HelpSupport';
import CustomDropdown from '../../components/CustomDropdown';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  listMyRequirements,
  getMyRequirement,
  cancelMyRequirement,
  duplicateMyRequirement,
  getDashboardSummary,
} from '../../api/customer';
import { listMyProjects } from '../../api/projects';
import ProjectCard from '../../components/ProjectCard';
import VendorBidCard from '../components/VendorBidCard';
import DashboardSectionHeader from '../components/DashboardSectionHeader';
import DetailSection from '../components/DetailSection';
import BackButton from '../components/BackButton';
import ProjectMenuDropdown from '../components/ProjectMenuDropdown';
import { useDropdownMenu } from '../hooks/useDropdownMenu';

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

export default function CustomerDashboard({ phoneNumber }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Initialize state from URL params
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'in-progress');
  const [mainTab, setMainTab] = useState(searchParams.get('main') || 'projects');
  const [bidsSubTab, setBidsSubTab] = useState(searchParams.get('subtab') || 'requests');
  const [myProjectsSubTab, setMyProjectsSubTab] = useState(searchParams.get('subtab') || 'requests');
  const [messagesTab, setMessagesTab] = useState('all');
  const [activeView, setActiveView] = useState(searchParams.get('view') || 'dashboard');
  const [pendingChatTarget, setPendingChatTarget] = useState(null);
  const [languageDropdownOpen, setLanguageDropdownOpen] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelDescription, setCancelDescription] = useState('');
  const [cancelErrors, setCancelErrors] = useState({});
  const [showCancelSuccess, setShowCancelSuccess] = useState(false);
  const [showMobileChats, setShowMobileChats] = useState(false);
  const [selectedBidDetail, setSelectedBidDetail] = useState(null);
  const [selectedAwaitingBid, setSelectedAwaitingBid] = useState(null);
  const [bidsUnlocked, setBidsUnlocked] = useState(false);
  const [selectedSort, setSelectedSort] = useState('lowest');
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [showFinalizeView, setShowFinalizeView] = useState(false);
  const [agreeToTerms, setAgreeToTerms] = useState(false);
  const [showPaymentSuccess, setShowPaymentSuccess] = useState(false);
  const [showProjectDetailsFromFinalize, setShowProjectDetailsFromFinalize] = useState(false);
  const [selectedOngoingProject, setSelectedOngoingProject] = useState(null);
  const [requirements, setRequirements] = useState([]);
  const [requirementsLoading, setRequirementsLoading] = useState(true);
  const [customerProjects, setCustomerProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [dashboardSummary, setDashboardSummary] = useState(null);
  const [cancelTargetReq, setCancelTargetReq] = useState(null);
  const [cancelSubmitting, setCancelSubmitting] = useState(false);

  const loadDashboardSummary = async () => {
    try {
      const data = await getDashboardSummary();
      setDashboardSummary(data || null);
    } catch (err) {
      console.error('Failed to load customer dashboard summary:', err);
    }
  };

  const loadRequirements = async () => {
    try {
      setRequirementsLoading(true);
      const data = await listMyRequirements({ limit: 100 });
      setRequirements(data?.items || []);
    } catch (err) {
      console.error('Failed to load requirements:', err);
    } finally {
      setRequirementsLoading(false);
    }
  };

  const loadProjects = async () => {
    try {
      setProjectsLoading(true);
      const data = await listMyProjects({ limit: 100 });
      setCustomerProjects(data?.items || []);
    } catch (err) {
      console.error('Failed to load projects:', err);
    } finally {
      setProjectsLoading(false);
    }
  };

  useEffect(() => {
    loadRequirements();
    loadProjects();
    loadDashboardSummary();
  }, []);
  
  // Use custom hook for dropdown menus
  const projectMenuDropdown = useDropdownMenu();
  const sortDropdownDropdown = useDropdownMenu();
  const vendorMenuDropdown = useDropdownMenu();

  // Update URL when activeView changes
  useEffect(() => {
    const params = {};
    
    if (activeView !== 'dashboard') {
      params.view = activeView;
    }
    
    if (activeView === 'dashboard') {
      if (mainTab !== 'projects') params.main = mainTab;
      if (mainTab === 'projects' && activeTab !== 'in-progress') params.tab = activeTab;
      if (mainTab === 'bids' && bidsSubTab !== 'requests') params.subtab = bidsSubTab;
    }
    
    if (activeView === 'my-projects') {
      if (myProjectsSubTab !== 'requests') params.subtab = myProjectsSubTab;
    }

    if (showFinalizeView) {
      params.finalize = 'true';
    }

    if (showProjectDetailsFromFinalize) {
      params.view_project = 'true';
    }
    
    setSearchParams(params);
  }, [activeView, mainTab, activeTab, bidsSubTab, myProjectsSubTab, showFinalizeView, showProjectDetailsFromFinalize, setSearchParams]);

  // Update URL when selectedBidDetail changes
  useEffect(() => {
    if (selectedBidDetail && activeView === 'my-projects') {
      const params = { view: 'my-projects', bid: selectedBidDetail.id };
      if (myProjectsSubTab !== 'requests') params.subtab = myProjectsSubTab;
      setSearchParams(params);
    } else if (activeView === 'my-projects' && !selectedBidDetail) {
      const params = { view: 'my-projects' };
      if (myProjectsSubTab !== 'requests') params.subtab = myProjectsSubTab;
      setSearchParams(params);
    }
  }, [selectedBidDetail, activeView, myProjectsSubTab]);

  // Load bid detail from URL on component mount
  useEffect(() => {
    const bidId = searchParams.get('bid');
    if (bidId && activeView === 'my-projects') {
      // Find and set the bid detail from the data
      const bidData = {
        'ZBE-98201': {
          id: 'ZBE-98201',
          name: 'Solar Roof',
          location: 'Rooftop Solar',
          specs: 'Residential • Chandigarh • ID: ZBE-98201',
          description: 'Our solar experts are actively reviewing your energy requirements and rooftop parameters to calculate the ideal system capacity.',
          status: 'Under Review',
          timeline: [
            { icon: '✓', title: 'Requirement Submitted', desc: 'Your system installation requirement was captured successfully.', time: '12 Oct, 10:30 AM', status: 'completed' },
            { icon: '✓', title: 'Admin Review', desc: 'Average energy bill calculations completed by specialists.', time: '12 Oct, 02:15 PM', status: 'completed' },
            { icon: '●', title: 'Capacity Recommended', desc: 'Ideal system capacity optimized at 5 kW for residential structure.', time: '13 Oct, 09:00 AM', status: 'current' }
          ],
          checks: [
            { icon: 'consumption', title: 'Monthly Consumption', desc: 'Analyzing average kWh usage across 6-month statements.' },
            { icon: 'property', title: 'Property Assessment', desc: 'Checking shadow-free rooftop space and structural parameters.' },
            { icon: 'location', title: 'Location Analysis', desc: 'Calculating average peak sun hours specific to Chandigarh grid.' },
            { icon: 'solar', title: 'Solar Potential', desc: 'Estimating total system offset to guarantee maximum net-metering benefit.' }
          ]
        }
      };
      if (bidData[bidId]) {
        setSelectedBidDetail(bidData[bidId]);
      }
    }
  }, [searchParams, activeView]);

  const handleCancelProjectSubmit = async () => {
    const errors = {};

    // Validation
    if (!cancelReason.trim()) {
      errors.reason = 'Please select a reason to cancel';
    }
    if (!cancelDescription.trim()) {
      errors.description = 'Please provide a description';
    }
    if (cancelDescription.trim().length < 10) {
      errors.description = 'Description must be at least 10 characters';
    }

    if (Object.keys(errors).length > 0) {
      setCancelErrors(errors);
      return;
    }

    try {
      setCancelSubmitting(true);
      if (cancelTargetReq?.id) {
        await cancelMyRequirement(cancelTargetReq.id, {
          reason: cancelReason,
          description: cancelDescription,
        });
        await loadRequirements();
      }
      setCancelModalOpen(false);
      setCancelTargetReq(null);
      setSelectedBidDetail(null);
      setShowCancelSuccess(true);
      setCancelReason('');
      setCancelDescription('');
      setCancelErrors({});
    } catch (err) {
      setCancelErrors({ description: err.message || 'Failed to cancel requirement' });
    } finally {
      setCancelSubmitting(false);
    }
  };

  const handleOpenCancelForRequirement = (reqItem) => {
    setCancelTargetReq(reqItem || null);
    setCancelErrors({});
    setCancelModalOpen(true);
  };

  const handleEditRequirement = (reqItem) => {
    if (!reqItem?.id) return;
    navigate(`/post-requirement?edit=${reqItem.id}`);
  };

  const handleDuplicateRequirement = async (reqItem) => {
    if (!reqItem?.id) return;
    try {
      await duplicateMyRequirement(reqItem.id);
      await loadRequirements();
    } catch (err) {
      console.error('Failed to duplicate requirement:', err);
      alert(err.message || 'Failed to duplicate requirement');
    }
  };

  const handleSelectRequirementDetail = async (reqItem) => {
    try {
      const full = await getMyRequirement(reqItem.id);
      return full;
    } catch (err) {
      console.error('Failed to load requirement detail:', err);
      return reqItem;
    }
  };

  const formatProjectStatusLabel = (status) => {
    const map = {
      awaiting_start: 'Awaiting Start',
      in_progress: 'In Progress',
      completion_requested: 'Completion Pending',
      completed: 'Completed',
      cancelled: 'Cancelled',
      disputed: 'Disputed',
    };
    return map[status] || status;
  };

  const mapProjectCard = (p) => {
    const cap = p.capacityKw ? `${p.capacityKw} kW` : null;
    const prop = p.propertyType ? p.propertyType.charAt(0).toUpperCase() + p.propertyType.slice(1) : null;
    return {
      id: p.id,
      projectCode: p.projectCode,
      name: p.title,
      specs: [cap, prop, p.city, p.projectCode].filter(Boolean).join(' • '),
      icon: 'sun',
      status: formatProjectStatusLabel(p.status),
      progress: p.progressPct || 0,
      type: 'in-progress',
      raw: p,
    };
  };

  const ongoingProjects = customerProjects
    .filter((p) => ['awaiting_start', 'in_progress', 'completion_requested', 'disputed'].includes(p.status))
    .map(mapProjectCard);

  const completedProjects = customerProjects
    .filter((p) => p.status === 'completed')
    .map(mapProjectCard);

  const awaitingReqs = requirements
    .filter((r) => ['approved', 'open_for_bidding', 'bidding', 'bidding_closed'].includes(r.status))
    .map((r) => {
      const cap = r.capacityKw ? `${r.capacityKw} kW` : 'Est. pending';
      const prop = r.propertyType ? r.propertyType.charAt(0).toUpperCase() + r.propertyType.slice(1) : '';
      return {
        id: r.id,
        name: r.title,
        specs: [cap, prop, r.city].filter(Boolean).join(' • '),
        icon: 'folder',
        status:
          r.status === 'bidding_closed'
            ? 'Bidding Closed'
            : r.status === 'open_for_bidding'
              ? 'Open for Bidding'
              : 'Awaiting Bids',
        bids: r.bidsCount || 0,
        amount: r.requirementCode || `REQ-${r.id}`,
        type: 'awaiting',
        projectId: r.requirementCode || `REQ-${r.id}`,
        projectName: r.title,
        allBidsVerified: true,
        totalBids: r.bidsCount || 0,
        requirement: r,
      };
    });

  const projects = [...ongoingProjects, ...awaitingReqs];

  // Vendor bid data comes from backend /bids API inside ProjectSection

  const filteredProjects = projects.filter(p => 
    activeTab === 'in-progress' ? p.type === 'in-progress' : p.type === 'awaiting'
  );

  // My Projects awaiting projects data (from GET /requirements)
  const myProjectsAwaitingProjects = awaitingReqs;

  // Click-outside handling is now managed by useDropdownMenu hook

  return (
    <div className="dashboard-container">
      {/* Header */}
      <DashboardHeader
        onChatClick={() => {
          setPendingChatTarget(null);
          setActiveView('messages');
        }}
        onMyAccountClick={() => setActiveView('my-account')}
        onNotificationClick={(n) => {
          let data = n?.data;
          if (typeof data === 'string') {
            try { data = JSON.parse(data); } catch { data = {}; }
          }
          data = data || {};
          if (n?.template_key === 'chat.new_message' || data?.threadId) {
            setPendingChatTarget({
              threadId: data.threadId || null,
              projectCode: data.projectCode || data.projectId || null,
            });
            setActiveView('messages');
          }
        }}
      />

      {/* Main Content */}
      {activeView !== 'messages' && (
      <div className="dashboard-content">
        {/* Left Sidebar */}
        <DashboardSidebar activeView={activeView} setActiveView={setActiveView} summary={dashboardSummary} />

        {/* Center Content */}
        <main className="main-content">
          {/* Dashboard View */}
          {activeView === 'dashboard' && (
            <>
              <ProjectSection
                mainTab={mainTab}
                setMainTab={setMainTab}
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                bidsSubTab={bidsSubTab}
                setBidsSubTab={setBidsSubTab}
                projects={projects}
                myProjectsSubTab={myProjectsSubTab}
                setMyProjectsSubTab={setMyProjectsSubTab}
                setSelectedAwaitingBid={setSelectedAwaitingBid}
                setSelectedBidDetail={setSelectedBidDetail}
                selectedBidDetail={selectedBidDetail}
                myProjectsAwaitingProjects={myProjectsAwaitingProjects}
                selectedOngoingProject={selectedOngoingProject}
                setSelectedOngoingProject={setSelectedOngoingProject}
                selectedAwaitingBid={selectedAwaitingBid}
                selectedVendor={selectedVendor}
                setSelectedVendor={setSelectedVendor}
                bidsUnlocked={bidsUnlocked}
                setBidsUnlocked={setBidsUnlocked}
                showFinalizeView={showFinalizeView}
                setShowFinalizeView={setShowFinalizeView}
                setCancelModalOpen={setCancelModalOpen}
                selectedSort={selectedSort}
                setSelectedSort={setSelectedSort}
                showPaymentSuccess={showPaymentSuccess}
                setShowPaymentSuccess={setShowPaymentSuccess}
                requirements={requirements}
                requirementsLoading={requirementsLoading}
                onRefreshRequirements={loadRequirements}
                ongoingProjects={ongoingProjects}
                completedProjects={completedProjects}
                projectsLoading={projectsLoading}
                onRefreshProjects={loadProjects}
                onOpenCancelRequirement={handleOpenCancelForRequirement}
                onEditRequirement={handleEditRequirement}
                onDuplicateRequirement={handleDuplicateRequirement}
                onFetchRequirementDetail={handleSelectRequirementDetail}
                onNavigate={setActiveView}
              />
            </>
          )}

          {/* My Projects View - Uses same ProjectSection component */}
          {activeView === 'my-projects' && (
            <>
              <ProjectSection
                mainTab={mainTab}
                setMainTab={setMainTab}
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                bidsSubTab={bidsSubTab}
                setBidsSubTab={setBidsSubTab}
                projects={projects}
                myProjectsSubTab={myProjectsSubTab}
                setMyProjectsSubTab={setMyProjectsSubTab}
                setSelectedAwaitingBid={setSelectedAwaitingBid}
                setSelectedBidDetail={setSelectedBidDetail}
                selectedBidDetail={selectedBidDetail}
                myProjectsAwaitingProjects={myProjectsAwaitingProjects}
                selectedOngoingProject={selectedOngoingProject}
                setSelectedOngoingProject={setSelectedOngoingProject}
                selectedAwaitingBid={selectedAwaitingBid}
                selectedVendor={selectedVendor}
                setSelectedVendor={setSelectedVendor}
                bidsUnlocked={bidsUnlocked}
                setBidsUnlocked={setBidsUnlocked}
                showFinalizeView={showFinalizeView}
                setShowFinalizeView={setShowFinalizeView}
                setCancelModalOpen={setCancelModalOpen}
                selectedSort={selectedSort}
                setSelectedSort={setSelectedSort}
                showPaymentSuccess={showPaymentSuccess}
                setShowPaymentSuccess={setShowPaymentSuccess}
                requirements={requirements}
                requirementsLoading={requirementsLoading}
                onRefreshRequirements={loadRequirements}
                ongoingProjects={ongoingProjects}
                completedProjects={completedProjects}
                projectsLoading={projectsLoading}
                onRefreshProjects={loadProjects}
                onOpenCancelRequirement={handleOpenCancelForRequirement}
                onEditRequirement={handleEditRequirement}
                onDuplicateRequirement={handleDuplicateRequirement}
                onFetchRequirementDetail={handleSelectRequirementDetail}
                isMyProjectsView={true}
                onNavigate={setActiveView}
              />
            </>
          )}

          {/* My Account View */}
          {activeView === 'my-account' && (
            <MyAccount />
          )}

          {/* Help & Support View */}
          {activeView === 'helpsupport' && (
            <HelpSupport onBack={() => setActiveView('dashboard')} />
          )}
        </main>

        {/* Right Sidebar */}
        <DashboardRightSidebar
          onViewAllChats={() => setActiveView('messages')}
          activeProject={ongoingProjects[0] || null}
          nextDueMilestone={dashboardSummary?.nextDueMilestone || null}
          recentChats={dashboardSummary?.recentChats || []}
          onOpenProject={(proj) => {
            setActiveView('my-projects');
            setMyProjectsSubTab('ongoing');
            setSelectedOngoingProject({
              ...proj,
              ...(proj.raw || {}),
              name: proj.name,
              progress: proj.progress ?? 0,
            });
          }}
        />
      </div>
      )}

      {/* Messages View - Full Screen */}
      {activeView === 'messages' && (
        <ChatSection 
          messagesTab={messagesTab} 
          setMessagesTab={setMessagesTab}
          initialThreadId={pendingChatTarget?.threadId || null}
          initialProjectCode={pendingChatTarget?.projectCode || null}
          onBack={() => {
            setPendingChatTarget(null);
            setActiveView('dashboard');
          }}
        />
      )}
      {activeView !== 'messages' && dashboardSummary?.nextDueMilestone && (
        <section className="mobile-milestone-section">
          <div className="section-header">
            <h3 className="section-title">PENDING MILESTONE</h3>
            <a
              href="#projects"
              className="view-all"
              onClick={(e) => {
                e.preventDefault();
                if (ongoingProjects[0]) {
                  setActiveView('my-projects');
                  setMyProjectsSubTab('ongoing');
                  setSelectedOngoingProject({
                    ...ongoingProjects[0],
                    ...(ongoingProjects[0].raw || {}),
                  });
                }
              }}
            >
              View all ›
            </a>
          </div>
          
          <div className="mobile-milestone-card">
            <div className="mobile-milestone-left">
              <div className="circular-progress">
                <svg viewBox="0 0 120 120" className="progress-ring">
                  <circle cx="60" cy="60" r="54" fill="none" stroke="#e0e0e0" strokeWidth="8"/>
                  <circle cx="60" cy="60" r="54" fill="none" stroke="#007E3E" strokeWidth="8" 
                    strokeDasharray="339.292"
                    strokeDashoffset={339.292 * (1 - (dashboardSummary.nextDueMilestone.progressPct || 0) / 100)}
                    transform="rotate(-90 60 60)" strokeLinecap="round"/>
                </svg>
                <div className="progress-text">
                  <span className="progress-percent">{dashboardSummary.nextDueMilestone.progressPct || 0}%</span>
                  <span className="progress-status">ACTIVE</span>
                </div>
              </div>
              <div className="milestone-project-info">
                <h4 className="milestone-project-name">{dashboardSummary.nextDueMilestone.projectTitle}</h4>
                <p className="milestone-project-specs">
                  {dashboardSummary.nextDueMilestone.capacityKw
                    ? `${dashboardSummary.nextDueMilestone.capacityKw} kW Generation`
                    : dashboardSummary.nextDueMilestone.projectCode}
                </p>
              </div>
            </div>
            
            <div className="mobile-milestone-right">
              <div className="milestone-status-badge pending-badge">
                {dashboardSummary.nextDueMilestone.status}
              </div>
              <h4 className="milestone-title">Milestone {dashboardSummary.nextDueMilestone.seq}</h4>
              <p className="milestone-description">{dashboardSummary.nextDueMilestone.title}</p>
              
              <div className="milestone-due-box">
                <p className="milestone-due-label">DUE AMOUNT</p>
                <p className="milestone-due-amount">
                  ₹{Number(dashboardSummary.nextDueMilestone.amount || 0).toLocaleString('en-IN')}
                </p>
                <button
                  className="milestone-pay-btn"
                  onClick={() => {
                    if (ongoingProjects[0]) {
                      setActiveView('my-projects');
                      setMyProjectsSubTab('ongoing');
                      setSelectedOngoingProject({
                        ...ongoingProjects[0],
                        ...(ongoingProjects[0].raw || {}),
                      });
                    }
                  }}
                >
                  Pay Now →
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Mobile Chats Overlay */}
      {showMobileChats && (
        <div className="mobile-chats-overlay">
          <div className="mobile-chats-container">
            <div className="mobile-chats-header">
              <h2>CHATS</h2>
              <button className="close-chats-btn" onClick={() => setShowMobileChats(false)}>
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
                </svg>
              </button>
            </div>
            <div className="mobile-chats-list">
              {(dashboardSummary?.recentChats || []).length === 0 ? (
                <p style={{ padding: '16px', color: '#6b7280', fontSize: '14px' }}>No conversations yet.</p>
              ) : (
                (dashboardSummary?.recentChats || []).map(chat => (
                  <div
                    key={chat.id}
                    className="mobile-chat-item"
                    onClick={() => {
                      setShowMobileChats(false);
                      setActiveView('messages');
                    }}
                  >
                    <div className="chat-avatar">{chat.initials}</div>
                    <div className="chat-content">
                      <h4 className="chat-name">{chat.name}</h4>
                      <p className="chat-message">{chat.preview}</p>
                    </div>
                    <div className="chat-meta">
                      <p className="chat-time">
                        {chat.lastMessageAt ? new Date(chat.lastMessageAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : ''}
                      </p>
                      {chat.unread > 0 && <div className="chat-badge">{chat.unread}</div>}
                    </div>
                  </div>
                ))
              )}
            </div>
            <a
              href="#messages"
              className="view-all-chats"
              onClick={(e) => {
                e.preventDefault();
                setShowMobileChats(false);
                setActiveView('messages');
              }}
            >
              View all chats ›
            </a>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav">
        <button 
          className={`mobile-nav-item ${activeView === 'dashboard' ? 'active' : ''}`}
          onClick={() => {
            setActiveView('dashboard');
            setSearchParams({});
          }}
          title="Dashboard"
        >
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>
          </svg>
        </button>
        <button 
          className={`mobile-nav-item ${activeView === 'my-projects' ? 'active' : ''}`}
          onClick={() => {
            setActiveView('my-projects');
            setSelectedBidDetail(null);
            setSearchParams({ view: 'my-projects' });
          }}
          title="My Projects"
        >
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M20 6h-2.18c.11-.31.18-.65.18-1 0-1.66-1.34-3-3-3-1.05 0-1.96.54-2.5 1.35l-.5.67-.5-.68C10.96 2.54 10.05 2 9 2 7.34 2 6 3.34 6 5c0 .35.07.69.18 1H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-5-2c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zM9 4c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm11 15H4v-2h16v2zm0-5H4V8h5.08L7 10.83 8.62 12 12 7.4l3.38 4.6L17 10.83 14.92 8H20v6z"/>
          </svg>
        </button>
        <button 
          className="mobile-nav-item mobile-nav-add" 
          onClick={() => navigate('/post-requirement')}
          title="Post Requirement"
        >
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/>
          </svg>
        </button>
        <button 
          className={`mobile-nav-item ${showMobileChats || activeView === 'messages' ? 'active' : ''}`}
          onClick={() => setShowMobileChats(true)}
          title="Messages"
        >
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/>
          </svg>
        </button>
        <button 
          className={`mobile-nav-item ${activeView === 'my-account' ? 'active' : ''}`}
          onClick={() => {
            setActiveView('my-account');
            setSearchParams({ view: 'my-account' });
          }}
          title="Profile"
        >
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
          </svg>
        </button>
      </nav>

      {/* Cancel Project Modal */}
      {cancelModalOpen && (
        <div className="cancel-modal-overlay" onClick={() => setCancelModalOpen(false)}>
          <div className="cancel-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cancel-modal-header">
              <div className="cancel-modal-title-wrapper">
                <h2 className="cancel-modal-title">Cancel Project</h2>
                <p className="cancel-modal-subtitle">
                  {cancelTargetReq?.title || 'Requirement'}
                  {cancelTargetReq?.requirementCode ? ` • ${cancelTargetReq.requirementCode}` : ''}
                </p>
              </div>
              <button 
                className="cancel-modal-close"
                onClick={() => setCancelModalOpen(false)}
              >
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>

            <div className="cancel-modal-content">
              <div className="cancel-modal-field">
                <CustomDropdown
                  label="Reason to Cancel"
                  placeholder="Select"
                  value={cancelReason}
                  onChange={(value) => {
                    setCancelReason(value);
                    if (cancelErrors.reason) {
                      setCancelErrors({ ...cancelErrors, reason: '' });
                    }
                  }}
                  options={[
                    { value: 'cost', label: 'Cost concerns' },
                    { value: 'delay', label: 'Project delays' },
                    { value: 'alternative', label: 'Found alternative solution' },
                    { value: 'personal', label: 'Personal reasons' },
                    { value: 'other', label: 'Other' }
                  ]}
                  variant="light"
                />
                {cancelErrors.reason && (
                  <span className="cancel-modal-error">{cancelErrors.reason}</span>
                )}
              </div>

              <div className="cancel-modal-field">
                <label className="cancel-modal-label">Description</label>
                <textarea 
                  className={`cancel-modal-textarea ${cancelErrors.description ? 'error' : ''}`}
                  placeholder="Explain us here..."
                  rows="4"
                  value={cancelDescription}
                  onChange={(e) => {
                    setCancelDescription(e.target.value);
                    if (cancelErrors.description) {
                      setCancelErrors({ ...cancelErrors, description: '' });
                    }
                  }}
                ></textarea>
                {cancelErrors.description && (
                  <span className="cancel-modal-error">{cancelErrors.description}</span>
                )}
              </div>

              <button 
                className="cancel-modal-submit"
                disabled={cancelSubmitting}
                onClick={handleCancelProjectSubmit}
              >
                {cancelSubmitting ? 'Submitting...' : 'Submit'}
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Project Success Screen */}
      {showCancelSuccess && (
        <div className="cancel-success-container">
          <div className="cancel-success-content">
            {/* Success Icon */}
            <div className="cancel-success-icon">
              <div className="cancel-success-circle">
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
            </div>

            {/* Title */}
            <h2 className="cancel-success-title">Request Submitted</h2>
            
            {/* Message */}
            <p className="cancel-success-message">
              Your project cancellation request is currently under review by our admin team. Once it's approved, we'll notify you.
            </p>

            {/* Button */}
            <button 
              className="cancel-success-btn"
              onClick={() => {
                setShowCancelSuccess(false);
                setActiveView('my-projects');
                setMyProjectsSubTab('requests');
                setShowFinalizeView(false);
                setShowProjectDetailsFromFinalize(false);
              }}
            >
              Go Back to My Projects
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
