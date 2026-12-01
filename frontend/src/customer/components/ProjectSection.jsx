import React, { useState, useRef } from 'react';
import '../styles/ProjectSection.css';
import '../styles/Responsive.css'; 
import '../styles/CustomerTheme.css';   
import ProjectCard from '../../components/ProjectCard';
import VendorBidCard from './VendorBidCard';
import DetailSection from './DetailSection';
import BackButton from './BackButton';
import ProjectMenuDropdown from './ProjectMenuDropdown';
import CustomDropdown from '../../components/CustomDropdown';
import { useDropdownMenu } from '../hooks/useDropdownMenu';
import { requirementApi } from '../../services/api';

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
  vendorBidData,
  setCancelModalOpen,
  selectedSort,
  setSelectedSort,
  showPaymentSuccess,
  setShowPaymentSuccess,
  isMyProjectsView = false
}) {
  // Dynamic user requirements loaded from localStorage and updated via event
  const [customerReqs, setCustomerReqs] = useState(() => {
    try {
      const stored = localStorage.getItem('customer_requirements');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  React.useEffect(() => {
    const handleReqUpdate = () => {
      try {
        const stored = localStorage.getItem('customer_requirements');
        setCustomerReqs(stored ? JSON.parse(stored) : []);
      } catch { }
    };

    // Load from backend database on mount
    const fetchFromDb = async () => {
      try {
        const res = await requirementApi.getMyRequirements();
        if (res?.data?.requirements && Array.isArray(res.data.requirements)) {
          const mapped = res.data.requirements.map(r => ({
            id: r.project_code,
            name: r.project_title,
            propertyType: r.property_type,
            solutionType: r.solution_type,
            capacity: r.capacity || 'Under Calculation',
            capacityValue: r.capacity || '5',
            capacityKnown: r.capacity_known,
            location: r.location,
            additionalNotes: r.additional_notes,
            status: r.status || 'Under Review',
            createdAt: r.created_at,
            timeline: [
              { icon: '✓', title: 'Requirement Submitted', desc: 'Your system installation requirement was captured successfully.', time: 'Completed', status: 'completed' },
              { icon: '✓', title: 'Admin Review', desc: 'Average energy bill calculations in progress by specialists.', time: 'In review', status: 'current' }
            ],
            checks: [
              { icon: 'consumption', title: 'Monthly Consumption', desc: 'Analyzing average kWh usage across 6-month statements.' },
              { icon: 'property', title: 'Property Assessment', desc: `Shadow-free rooftop space analysis for ${r.property_type}.` },
              { icon: 'location', title: 'Location Analysis', desc: `Calculating average peak sun hours for ${r.location || 'local'} grid.` },
              { icon: 'solar', title: 'Solar Potential', desc: 'Estimating total system offset to guarantee maximum net-metering benefit.' }
            ]
          }));

          setCustomerReqs(mapped);
          localStorage.setItem('customer_requirements', JSON.stringify(mapped));
        }
      } catch (err) {
        console.warn('Could not fetch requirements from backend:', err);
      }
    };

    fetchFromDb();

    window.addEventListener('storage', handleReqUpdate);
    window.addEventListener('customerRequirementAdded', handleReqUpdate);
    return () => {
      window.removeEventListener('storage', handleReqUpdate);
      window.removeEventListener('customerRequirementAdded', handleReqUpdate);
    };
  }, []);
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
  const [vendorFeedback, setVendorFeedback] = React.useState('');
  const [selectedCancelledProject, setSelectedCancelledProject] = React.useState(null);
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

    files.forEach(file => {
      if (file.size <= maxSize) {
        validFiles.push({
          name: file.name,
          size: (file.size / 1024 / 1024).toFixed(2),
          type: file.type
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

    files.forEach(file => {
      if (file.size <= maxSize) {
        validFiles.push({
          name: file.name,
          size: (file.size / 1024 / 1024).toFixed(2),
          type: file.type
        });
      }
    });

    setDLPServiceFiles([...dlpServiceFiles, ...validFiles]);
    if (dlpFileInputRef.current) dlpFileInputRef.current.value = '';
  };

  const handleRemoveDLPFile = (index) => {
    setDLPServiceFiles(dlpServiceFiles.filter((_, i) => i !== index));
  };

  const handleRaiseDisputeSubmit = () => {
    // Validation
    const errors = {};
    if (!disputeReason) errors.reason = 'Please select a dispute reason';
    if (!disputeDescription.trim()) errors.description = 'Please provide a description';
    
    if (Object.keys(errors).length > 0) {
      setDisputeErrors(errors);
      return;
    }

    // Close modal and show success screen
    setRaiseDisputeModalOpen(false);
    setShowDisputeSuccess(true);
    setDisputeReason('');
    setDisputeDescription('');
    setDisputeErrors({});
    setDisputeUploadedFiles([]);
  };

  return (
    <>
      {/* Show main dashboard tabs only when no detail view is open AND not in My Projects view */}
      {!isMyProjectsView && !selectedBidDetail && !selectedAwaitingBid && !selectedOngoingProject && !selectedVendor && !showFinalizeView && !selectedPendingCard && !showProjectDetailsView && (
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
                  In Progress(5)
                </button>
                <button 
                  className={`sub-tab ${activeTab === 'awaiting' ? 'active' : ''}`}
                  onClick={() => setActiveTab('awaiting')}
                >
                  Awaiting Bids (2)
                </button>
              </div>
            )}

            {mainTab === 'bids' && (
              <div className="sub-tabs-container">
                <button 
                  className={`sub-tab ${bidsSubTab === 'requests' ? 'active' : ''}`}
                  onClick={() => setBidsSubTab('requests')}
                >
                  Requests ({customerReqs.length})
                </button>
                <button 
                  className={`sub-tab ${bidsSubTab === 'pending' ? 'active' : ''}`}
                  onClick={() => setBidsSubTab('pending')}
                >
                  Pending (0)
                </button>
                <button 
                  className={`sub-tab ${bidsSubTab === 'awaiting' ? 'active' : ''}`}
                  onClick={() => setBidsSubTab('awaiting')}
                >
                  Awaiting Bids (2)
                </button>
                <button 
                  className={`sub-tab ${bidsSubTab === 'ongoing' ? 'active' : ''}`}
                  onClick={() => setBidsSubTab('ongoing')}
                >
                  Ongoing (5)
                </button>
                <button 
                  className={`sub-tab ${bidsSubTab === 'completed' ? 'active' : ''}`}
                  onClick={() => setBidsSubTab('completed')}
                >
                  Completed (3)
                </button>
              </div>
            )}
          </div>

          {/* Active Projects Section */}
          {mainTab === 'projects' && (
            <section className="active-projects">
              {/* Project Cards */}
              <div className="projects-list">
                {filteredProjects.map(project => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            </section>
          )}

          {/* Bids Activity Section */}
          {mainTab === 'bids' && (
            <section className="bids-activity">
              <div className="bids-list">
                {bidsSubTab === 'requests' && (
                  customerReqs.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '40px 20px', color: '#6b7280' }}>
                      <p style={{ fontSize: '16px', fontWeight: '500', marginBottom: '8px' }}>No project requirements posted yet</p>
                      <p style={{ fontSize: '13px' }}>Click "Post Requirement" to submit a new requirement.</p>
                    </div>
                  ) : (
                    customerReqs.map((req) => (
                      <div
                        key={req.id}
                        className="bid-card"
                        onClick={() => setSelectedBidDetail(req)}
                      >
                        <div className="bid-icon">
                          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </div>
                        <div className="bid-info">
                          <h3 className="bid-name">{req.name}</h3>
                          <p className="bid-specs">
                            {req.propertyType ? (req.propertyType.charAt(0).toUpperCase() + req.propertyType.slice(1) + ' • ') : ''}
                            {req.location ? (req.location + ' • ') : ''}
                            ID: {req.id}
                          </p>
                        </div>
                        <span className="bid-status under-review">{req.status || 'Under Review'}</span>
                      </div>
                    ))
                  )
                )}

                {bidsSubTab === 'pending' && (
                  <div style={{ textAlign: 'center', padding: '40px 20px', color: '#6b7280' }}>
                    <p style={{ fontSize: '14px' }}>No pending requests.</p>
                  </div>
                )}

                {bidsSubTab === 'awaiting' && (
                  <>
                    {myProjectsAwaitingProjects.map(project => (
                      <ProjectCard 
                        key={project.id} 
                        project={project}
                        onClick={() => setSelectedAwaitingBid(project)}
                      />
                    ))}
                  </>
                )}

                {bidsSubTab === 'ongoing' && (
                  <>
                    <ProjectCard 
                      project={{
                        id: 1,
                        name: 'Solar Array - 10 kW',
                        specs: '5 kW • Residential • Chandigarh',
                        icon: 'sun',
                        type: 'in-progress',
                        status: 'In Progress',
                        progress: 60
                      }}
                      onClick={() => setSelectedOngoingProject({
                        id: 1,
                        name: 'Solar Array - 10 kW',
                        specs: '5 kW • Residential • Chandigarh',
                        progress: 60
                      })}
                    />
                    <ProjectCard 
                      project={{
                        id: 2,
                        name: 'Solar Array - 10 kW',
                        specs: '5 kW • Residential • Chandigarh',
                        icon: 'sun',
                        type: 'in-progress',
                        status: 'In Progress',
                        progress: 60
                      }}
                      onClick={() => setSelectedOngoingProject({
                        id: 2,
                        name: 'Solar Array - 10 kW',
                        specs: '5 kW • Residential • Chandigarh',
                        progress: 60
                      })}
                    />
                    <ProjectCard 
                      project={{
                        id: 5,
                        name: 'Solar Panel Installation',
                        specs: '8 kW • Commercial • Delhi',
                        icon: 'sun',
                        type: 'in-progress',
                        status: 'In Progress',
                        progress: 45
                      }}
                      onClick={() => setSelectedOngoingProject({
                        id: 5,
                        name: 'Solar Panel Installation',
                        specs: '8 kW • Commercial • Delhi',
                        progress: 45
                      })}
                    />
                    <ProjectCard 
                      project={{
                        id: 8,
                        name: 'Rooftop Solar System',
                        specs: '6 kW • Residential • Mumbai',
                        icon: 'sun',
                        type: 'in-progress',
                        status: 'In Progress',
                        progress: 75
                      }}
                      onClick={() => setSelectedOngoingProject({
                        id: 8,
                        name: 'Rooftop Solar System',
                        specs: '6 kW • Residential • Mumbai',
                        progress: 75
                      })}
                    />
                    <ProjectCard 
                      project={{
                        id: 9,
                        name: 'Commercial Solar Setup',
                        specs: '12 kW • Commercial • Bangalore',
                        icon: 'sun',
                        type: 'in-progress',
                        status: 'In Progress',
                        progress: 50
                      }}
                      onClick={() => setSelectedOngoingProject({
                        id: 9,
                        name: 'Commercial Solar Setup',
                        specs: '12 kW • Commercial • Bangalore',
                        progress: 50
                      })}
                    />
                  </>
                )}

                {bidsSubTab === 'completed' && (
                  <>
                    <ProjectCard 
                      project={{
                        id: 10,
                        name: 'Residential Solar System',
                        specs: 'Residential • Delhi • 5 kW',
                        icon: 'sun',
                        type: 'in-progress',
                        status: 'Completed',
                        progress: 100
                      }}
                    />
                    <ProjectCard 
                      project={{
                        id: 11,
                        name: 'Commercial Solar Farm',
                        specs: 'Commercial • Bangalore • 15 kW',
                        icon: 'sun',
                        type: 'in-progress',
                        status: 'Completed',
                        progress: 100
                      }}
                    />
                    <ProjectCard 
                      project={{
                        id: 12,
                        name: 'Hybrid Energy Solution',
                        specs: 'Residential • Hyderabad • 8 kW',
                        icon: 'sun',
                        type: 'in-progress',
                        status: 'Completed',
                        progress: 100
                      }}
                    />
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
                Requests ({customerReqs.length})
              </button>
              <button
                className={`sub-tab ${myProjectsSubTab === 'pending' ? 'active' : ''}`}
                onClick={() => setMyProjectsSubTab('pending')}
              >
                Pending (0)
              </button>
              <button
                className={`sub-tab ${myProjectsSubTab === 'awaiting' ? 'active' : ''}`}
                onClick={() => setMyProjectsSubTab('awaiting')}
              >
                Awaiting Bids (2)
              </button>
              <button
                className={`sub-tab ${myProjectsSubTab === 'ongoing' ? 'active' : ''}`}
                onClick={() => setMyProjectsSubTab('ongoing')}
              >
                Ongoing (5)
              </button>
              <button
                className={`sub-tab ${myProjectsSubTab === 'completed' ? 'active' : ''}`}
                onClick={() => setMyProjectsSubTab('completed')}
              >
                Completed (3)
              </button>
              <button
                className={`sub-tab ${myProjectsSubTab === 'cancelled' ? 'active' : ''}`}
                onClick={() => setMyProjectsSubTab('cancelled')}
              >
                Cancelled (5)
              </button>
            </div>
          </div>

          <div className="bids-list">
            {myProjectsSubTab === 'requests' && (
              customerReqs.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 20px', color: '#6b7280' }}>
                  <p style={{ fontSize: '16px', fontWeight: '500', marginBottom: '8px' }}>No project requirements posted yet</p>
                  <p style={{ fontSize: '13px' }}>Click "Post Requirement" to submit your first project requirement.</p>
                </div>
              ) : (
                customerReqs.map((req) => (
                  <div
                    key={req.id}
                    className="bid-card"
                    onClick={() => setSelectedBidDetail(req)}
                  >
                    <div className="bid-icon">
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <div className="bid-info">
                      <h3 className="bid-name">{req.name}</h3>
                      <p className="bid-specs">
                        {req.propertyType ? (req.propertyType.charAt(0).toUpperCase() + req.propertyType.slice(1) + ' • ') : ''}
                        {req.location ? (req.location + ' • ') : ''}
                        ID: {req.id}
                      </p>
                    </div>
                    <span className="bid-status under-review">{req.status || 'Under Review'}</span>
                  </div>
                ))
              )
            )}

            {myProjectsSubTab === 'pending' && (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: '#6b7280' }}>
                <p style={{ fontSize: '14px' }}>No pending projects.</p>
              </div>
            )}

            {myProjectsSubTab === 'awaiting' && (
              <>
                {myProjectsAwaitingProjects.map(project => (
                  <ProjectCard 
                    key={project.id} 
                    project={project}
                    onClick={() => setSelectedAwaitingBid(project)}
                  />
                ))}
              </>
            )}

            {myProjectsSubTab === 'ongoing' && (
              <>
                <ProjectCard 
                  project={{
                    id: 1,
                    name: 'Solar Array - 10 kW',
                    specs: '5 kW • Residential • Chandigarh',
                    icon: 'sun',
                    type: 'in-progress',
                    status: 'In Progress',
                    progress: 60
                  }}
                  onClick={() => setSelectedOngoingProject({
                    id: 1,
                    name: 'Solar Array - 10 kW',
                    specs: '5 kW • Residential • Chandigarh',
                    progress: 60
                  })}
                />
                <ProjectCard 
                  project={{
                    id: 2,
                    name: 'Solar Array - 10 kW',
                    specs: '5 kW • Residential • Chandigarh',
                    icon: 'sun',
                    type: 'in-progress',
                    status: 'In Progress',
                    progress: 60
                  }}
                  onClick={() => setSelectedOngoingProject({
                    id: 2,
                    name: 'Solar Array - 10 kW',
                    specs: '5 kW • Residential • Chandigarh',
                    progress: 60
                  })}
                />
                <ProjectCard 
                  project={{
                    id: 5,
                    name: 'Solar Panel Installation',
                    specs: '8 kW • Commercial • Delhi',
                    icon: 'sun',
                    type: 'in-progress',
                    status: 'In Progress',
                    progress: 45
                  }}
                  onClick={() => setSelectedOngoingProject({
                    id: 5,
                    name: 'Solar Panel Installation',
                    specs: '8 kW • Commercial • Delhi',
                    progress: 45
                  })}
                />
                <ProjectCard 
                  project={{
                    id: 8,
                    name: 'Rooftop Solar System',
                    specs: '6 kW • Residential • Mumbai',
                    icon: 'sun',
                    type: 'in-progress',
                    status: 'In Progress',
                    progress: 75
                  }}
                  onClick={() => setSelectedOngoingProject({
                    id: 8,
                    name: 'Rooftop Solar System',
                    specs: '6 kW • Residential • Mumbai',
                    progress: 75
                  })}
                />
                <ProjectCard 
                  project={{
                    id: 9,
                    name: 'Commercial Solar Setup',
                    specs: '12 kW • Commercial • Bangalore',
                    icon: 'sun',
                    type: 'in-progress',
                    status: 'In Progress',
                    progress: 50
                  }}
                  onClick={() => setSelectedOngoingProject({
                    id: 9,
                    name: 'Commercial Solar Setup',
                    specs: '12 kW • Commercial • Bangalore',
                    progress: 50
                  })}
                />
              </>
            )}

            {myProjectsSubTab === 'completed' && (
              <>
                <ProjectCard 
                  project={{
                    id: 10,
                    name: 'Residential Solar System',
                    specs: 'Residential • Delhi • 5 kW',
                    icon: 'sun',
                    type: 'in-progress',
                    status: 'Completed',
                    progress: 100
                  }}
                  onClick={() => setSelectedCompletedProject({
                    id: 10,
                    name: 'Residential Solar System',
                    specs: 'Residential • Delhi • 5 kW',
                    location: 'Chandigarh',
                    systemType: 'On-Grid Solar',
                    projectId: 'REO-1024',
                    duration: '24 Days',
                    completedOn: '14 Aug 2026',
                    totalCost: '₹2,85,000'
                  })}
                />
                <ProjectCard 
                  project={{
                    id: 11,
                    name: 'Commercial Solar Farm',
                    specs: 'Commercial • Bangalore • 15 kW',
                    icon: 'sun',
                    type: 'in-progress',
                    status: 'Completed',
                    progress: 100
                  }}
                  onClick={() => setSelectedCompletedProject({
                    id: 11,
                    name: 'Commercial Solar Farm',
                    specs: 'Commercial • Bangalore • 15 kW',
                    location: 'Bangalore',
                    systemType: 'On-Grid Solar',
                    projectId: 'REO-1025',
                    duration: '30 Days',
                    completedOn: '10 Aug 2026',
                    totalCost: '₹5,50,000'
                  })}
                />
                <ProjectCard 
                  project={{
                    id: 12,
                    name: 'Hybrid Energy Solution',
                    specs: 'Residential • Hyderabad • 8 kW',
                    icon: 'sun',
                    type: 'in-progress',
                    status: 'Completed',
                    progress: 100
                  }}
                  onClick={() => setSelectedCompletedProject({
                    id: 12,
                    name: 'Hybrid Energy Solution',
                    specs: 'Residential • Hyderabad • 8 kW',
                    location: 'Hyderabad',
                    systemType: 'Hybrid Solar',
                    projectId: 'REO-1026',
                    duration: '28 Days',
                    completedOn: '05 Aug 2026',
                    totalCost: '₹3,75,000'
                  })}
                />
              </>
            )}

            {myProjectsSubTab === 'cancelled' && (
              <>
                <ProjectCard 
                  project={{
                    id: 13,
                    name: 'Solar Array - 10 kW',
                    specs: '5 kW • Residential • Chandigarh',
                    icon: 'sun',
                    type: 'cancelled',
                    status: 'Cancelled',
                    progress: 0
                  }}
                  onClick={() => setSelectedCancelledProject({
                    id: 13,
                    name: 'Solar Array - 10 kW',
                    specs: '5 kW • Residential • Chandigarh',
                    location: 'Chandigarh',
                    systemType: 'On-Grid Solar',
                    projectId: 'REO-1027',
                    cancelledOn: '14 Aug 2026',
                    cancelReason: 'Cancelled by Customer',
                    cancelDescription: 'The project was cancelled because the customer decided not to proceed with the installation at this time.'
                  })}
                />
                <ProjectCard 
                  project={{
                    id: 14,
                    name: 'Commercial Solar Installation',
                    specs: '8 kW • Commercial • Delhi',
                    icon: 'sun',
                    type: 'cancelled',
                    status: 'Cancelled',
                    progress: 0
                  }}
                  onClick={() => setSelectedCancelledProject({
                    id: 14,
                    name: 'Commercial Solar Installation',
                    specs: '8 kW • Commercial • Delhi',
                    location: 'Delhi',
                    systemType: 'On-Grid Solar',
                    projectId: 'REO-1028',
                    cancelledOn: '12 Aug 2026',
                    cancelReason: 'Cancelled by Customer',
                    cancelDescription: 'The project was cancelled due to budget constraints.'
                  })}
                />
                <ProjectCard 
                  project={{
                    id: 15,
                    name: 'Hybrid Energy System',
                    specs: '6 kW • Residential • Mumbai',
                    icon: 'sun',
                    type: 'cancelled',
                    status: 'Cancelled',
                    progress: 0
                  }}
                  onClick={() => setSelectedCancelledProject({
                    id: 15,
                    name: 'Hybrid Energy System',
                    specs: '6 kW • Residential • Mumbai',
                    location: 'Mumbai',
                    systemType: 'Hybrid Solar',
                    projectId: 'REO-1029',
                    cancelledOn: '10 Aug 2026',
                    cancelReason: 'Cancelled by Customer',
                    cancelDescription: 'The project was cancelled due to property-related issues.'
                  })}
                />
                <ProjectCard 
                  project={{
                    id: 16,
                    name: 'Solar Panel Setup',
                    specs: '12 kW • Commercial • Bangalore',
                    icon: 'sun',
                    type: 'cancelled',
                    status: 'Cancelled',
                    progress: 0
                  }}
                  onClick={() => setSelectedCancelledProject({
                    id: 16,
                    name: 'Solar Panel Setup',
                    specs: '12 kW • Commercial • Bangalore',
                    location: 'Bangalore',
                    systemType: 'On-Grid Solar',
                    projectId: 'REO-1030',
                    cancelledOn: '08 Aug 2026',
                    cancelReason: 'Cancelled by Customer',
                    cancelDescription: 'The project was cancelled due to insufficient rooftop space.'
                  })}
                />
                <ProjectCard 
                  project={{
                    id: 17,
                    name: 'Rooftop Solar Solution',
                    specs: '4 kW • Residential • Hyderabad',
                    icon: 'sun',
                    type: 'cancelled',
                    status: 'Cancelled',
                    progress: 0
                  }}
                  onClick={() => setSelectedCancelledProject({
                    id: 17,
                    name: 'Rooftop Solar Solution',
                    specs: '4 kW • Residential • Hyderabad',
                    location: 'Hyderabad',
                    systemType: 'On-Grid Solar',
                    projectId: 'REO-1031',
                    cancelledOn: '06 Aug 2026',
                    cancelReason: 'Cancelled by Customer',
                    cancelDescription: 'The project was cancelled due to change in financial situation.'
                  })}
                />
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
              <p className="bid-detail-location">{selectedOngoingProject.specs}</p>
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
                    }}
                  >
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    View Project Details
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
                Installation in progress
              </h3>
              <p style={{
                fontSize: '14px',
                color: '#666',
                margin: 0,
                fontFamily: "'Manrope', sans-serif"
              }}>
                Est. completion: 24 Oct
              </p>
            </div>

            <div style={{ display: 'flex', gap: '16px', marginBottom: '0px' }}>
              <button style={{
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
                Photos & Docs
              </button>
              <button style={{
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

            <button style={{
              width: '100%',
              padding: '14px',
              background: '#007E3E',
              color: 'white',
              border: 'none',
              borderRadius: '30px',
              cursor: 'pointer',
              fontSize: '16px',
              fontWeight: '600',
              fontFamily: "'Manrope', sans-serif",
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px'
            }}>
              <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '18px', height: '18px' }}>
                <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="2"/>
                <line x1="3" y1="10" x2="21" y2="10" stroke="currentColor" strokeWidth="2"/>
              </svg>
              Pay Now
            </button>
          </div>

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
              Milestone & Payments
            </h3>

            {/* Advance */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 0',
              borderBottom: '1px solid #e5e7eb'
            }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: '#007E3E',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontSize: '18px',
                flexShrink: 0
              }}>
                ✓
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{
                  margin: 0,
                  fontSize: '16px',
                  fontWeight: '600',
                  color: '#1a1a1a',
                  fontFamily: "'Manrope', sans-serif",
                  textAlign: 'left'
                }}>
                  Advance
                </p>
                <p style={{
                  margin: '4px 0 0 0',
                  fontSize: '12px',
                  color: '#007E3E',
                  fontFamily: "'Manrope', sans-serif",
                  textAlign: 'left'
                }}>
                  Paid 12 Aug • Receipt available
                </p>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <p style={{
                  margin: '0 0 4px 0',
                  fontSize: '16px',
                  fontWeight: '700',
                  color: '#1a1a1a',
                  fontFamily: "'Bricolage Grotesque', sans-serif"
                }}>
                  ₹1,35,000
                </p>
                <p style={{
                  margin: 0,
                  fontSize: '12px',
                  color: '#007E3E',
                  fontWeight: '600',
                  fontFamily: "'Bricolage Grotesque', sans-serif"
                }}>
                  50%
                </p>
              </div>
            </div>

            {/* Material delivery */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 0',
              borderBottom: '1px solid #e5e7eb'
            }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: '#007E3E',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontSize: '18px',
                flexShrink: 0
              }}>
                ✓
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{
                  margin: 0,
                  fontSize: '16px',
                  fontWeight: '600',
                  color: '#1a1a1a',
                  fontFamily: "'Manrope', sans-serif",
                  textAlign: 'left'
                }}>
                  Material delivery
                </p>
                <p style={{
                  margin: '4px 0 0 0',
                  fontSize: '12px',
                  color: '#007E3E',
                  fontFamily: "'Manrope', sans-serif",
                  textAlign: 'left'
                }}>
                  Paid 12 Aug • Receipt available
                </p>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <p style={{
                  margin: '0 0 4px 0',
                  fontSize: '16px',
                  fontWeight: '700',
                  color: '#1a1a1a',
                  fontFamily: "'Bricolage Grotesque', sans-serif"
                }}>
                  ₹1,08,000
                </p>
                <p style={{
                  margin: 0,
                  fontSize: '12px',
                  color: '#007E3E',
                  fontWeight: '600',
                  fontFamily: "'Bricolage Grotesque', sans-serif"
                }}>
                  40%
                </p>
              </div>
            </div>

            {/* Installation Complete */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 0',
              borderBottom: '1px solid #e5e7eb'
            }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: '#FFA500',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontSize: '18px',
                flexShrink: 0
              }}>
                ⊗
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{
                  margin: 0,
                  fontSize: '16px',
                  fontWeight: '600',
                  color: '#1a1a1a',
                  fontFamily: "'Manrope', sans-serif",
                  textAlign: 'left'
                }}>
                  Installation Complete
                </p>
                <p style={{
                  margin: '4px 0 0 0',
                  fontSize: '12px',
                  color: '#666',
                  fontFamily: "'Manrope', sans-serif",
                  textAlign: 'left'
                }}>
                  Due on completion of current stage
                </p>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <p style={{
                  margin: 0,
                  fontSize: '16px',
                  fontWeight: '700',
                  color: '#1a1a1a',
                  fontFamily: "'Bricolage Grotesque', sans-serif"
                }}>
                  ₹13,500
                </p>
              </div>
            </div>

            {/* Final approval */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 0'
            }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: '#e5e7eb',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#999',
                fontSize: '18px',
                flexShrink: 0
              }}>
                ⊙
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{
                  margin: 0,
                  fontSize: '16px',
                  fontWeight: '600',
                  color: '#1a1a1a',
                  fontFamily: "'Manrope', sans-serif",
                  textAlign: 'left'
                }}>
                  Final approval
                </p>
                <p style={{
                  margin: '4px 0 0 0',
                  fontSize: '12px',
                  color: '#666',
                  fontFamily: "'Manrope', sans-serif",
                  textAlign: 'left'
                }}>
                  Released after your OTP handover
                </p>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <p style={{
                  margin: 0,
                  fontSize: '16px',
                  fontWeight: '700',
                  color: '#1a1a1a',
                  fontFamily: "'Bricolage Grotesque', sans-serif"
                }}>
                  ₹13,500
                </p>
              </div>
            </div>
          </div>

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
              margin: '0 0 12px 0',
              fontFamily: "'Manrope', sans-serif",
              textAlign: 'left'
            }}>
              Share this OTP with your vendor to mark the project as complete
            </p>

            <p style={{
              fontSize: '14px',
              color: '#666',
              margin: '0 0 20px 0',
              fontFamily: "'Manrope', sans-serif",
              textAlign: 'left',
              lineHeight: '1.5'
            }}>
              Inspect the installation first. Share this 4-digit code only when completely satisfied with the setup.
            </p>

            <div style={{
              display: 'flex',
              gap: '12px',
              justifyContent: 'flex-start'
            }}>
              {['8', '1', '7', '3'].map((digit, idx) => (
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
                  SG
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
                      SunGrid Power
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
                    Mumbai, Maharashtra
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
                  4.8 (126)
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
      {showInstalledByVendorProfile && (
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
              <p className="bid-detail-location" style={{ textAlign: 'left' }}>Rooftop Solar • ID: ZBE-98201</p>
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
              <button style={{
                padding: '8px 16px',
                background: '#f0fdf4',
                border: '1.5px solid #007E3E',
                borderRadius: '20px',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: '600',
                color: '#007E3E',
                fontFamily: "'Manrope', sans-serif"
              }}>
                All
              </button>
              <button style={{
                padding: '8px 16px',
                background: 'transparent',
                border: '1.5px solid #e5e7eb',
                borderRadius: '20px',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: '500',
                color: '#666',
                fontFamily: "'Manrope', sans-serif"
              }}>
                Photos
              </button>
              <button style={{
                padding: '8px 16px',
                background: 'transparent',
                border: '1.5px solid #e5e7eb',
                borderRadius: '20px',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: '500',
                color: '#666',
                fontFamily: "'Manrope', sans-serif"
              }}>
                Documents
              </button>
            </div>

            {/* Recent Photos */}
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
                <img src="/public/solar/1.jpg" alt="Solar 1" style={{
                  width: '100%',
                  height: '120px',
                  objectFit: 'cover',
                  borderRadius: '12px',
                  cursor: 'pointer'
                }} />
                <img src="/public/solar/2.jpg" alt="Solar 2" style={{
                  width: '100%',
                  height: '120px',
                  objectFit: 'cover',
                  borderRadius: '12px',
                  cursor: 'pointer'
                }} />
                <img src="/public/solar/3.jpg" alt="Solar 3" style={{
                  width: '100%',
                  height: '120px',
                  objectFit: 'cover',
                  borderRadius: '12px',
                  cursor: 'pointer'
                }} />
              </div>
            </div>

            {/* Recent Documents */}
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
                {/* PDF Document 1 */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  cursor: 'pointer'
                }}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    background: '#FFE5E5',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    fontWeight: '700',
                    color: '#EF4444',
                    fontFamily: "'Manrope', sans-serif"
                  }}>
                    PDF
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
                      Rooftop_Structural_Analysis.pdf
                    </p>
                    <p style={{
                      margin: 0,
                      fontSize: '11px',
                      color: '#666',
                      fontFamily: "'Manrope', sans-serif",
                      textAlign: 'left'
                    }}>
                      PDF • 2.2 MB • 14 Oct 2026
                    </p>
                  </div>
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '18px', height: '18px', color: '#666', cursor: 'pointer' }}>
                    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <polyline points="7 10 12 15 17 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <line x1="12" y1="15" x2="12" y2="3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>

                {/* DOC Document 2 */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  cursor: 'pointer'
                }}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    background: '#E0F2FE',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    fontWeight: '700',
                    color: '#0284C7',
                    fontFamily: "'Manrope', sans-serif"
                  }}>
                    DOC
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
                      Electrical_Single_Line_Diagram.dwg
                    </p>
                    <p style={{
                      margin: 0,
                      fontSize: '11px',
                      color: '#666',
                      fontFamily: "'Manrope', sans-serif",
                      textAlign: 'left'
                    }}>
                      DOC • 8.1 MB • 12 Oct 2026
                    </p>
                  </div>
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '18px', height: '18px', color: '#666', cursor: 'pointer' }}>
                    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <polyline points="7 10 12 15 17 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <line x1="12" y1="15" x2="12" y2="3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>

                {/* PDF Document 3 */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  cursor: 'pointer'
                }}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    background: '#FFE5E5',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    fontWeight: '700',
                    color: '#EF4444',
                    fontFamily: "'Manrope', sans-serif"
                  }}>
                    PDF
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
                      Net_Metering_Approval_Letter.pdf
                    </p>
                    <p style={{
                      margin: 0,
                      fontSize: '11px',
                      color: '#666',
                      fontFamily: "'Manrope', sans-serif",
                      textAlign: 'left'
                    }}>
                      PDF • 1.8 MB • 10 Oct 2026
                    </p>
                  </div>
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '18px', height: '18px', color: '#666', cursor: 'pointer' }}>
                    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <polyline points="7 10 12 15 17 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <line x1="12" y1="15" x2="12" y2="3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
              </div>
            </div>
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
                  <button className="completed-project-menu-item">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    View Project Details
                  </button>
                  <button className="completed-project-menu-item">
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
            <h3 className="milestone-title">MILESTONE & PAYMENTS</h3>
            
            <div className="milestone-item">
              <div className="milestone-icon">
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <div className="milestone-content">
                <h4 className="milestone-name">Advance</h4>
                <p className="milestone-status">Paid 12 Aug • Receipt available</p>
              </div>
              <div className="milestone-amount">
                <p className="milestone-price">₹1,35,000</p>
                <p className="milestone-percentage">50%</p>
              </div>
            </div>

            <div className="milestone-item">
              <div className="milestone-icon">
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <div className="milestone-content">
                <h4 className="milestone-name">Material delivery</h4>
                <p className="milestone-status">Paid 12 Aug • Receipt available</p>
              </div>
              <div className="milestone-amount">
                <p className="milestone-price">₹1,08,000</p>
                <p className="milestone-percentage">40%</p>
              </div>
            </div>

            <div className="milestone-item">
              <div className="milestone-icon">
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <div className="milestone-content">
                <h4 className="milestone-name">Installation Complete</h4>
                <p className="milestone-status">Paid 12 Aug • Receipt available</p>
              </div>
              <div className="milestone-amount">
                <p className="milestone-price">₹13,500</p>
                <p className="milestone-percentage">5%</p>
              </div>
            </div>

            <div className="milestone-item">
              <div className="milestone-icon">
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <div className="milestone-content">
                <h4 className="milestone-name">Final approval</h4>
                <p className="milestone-status">Paid 12 Aug • Receipt available</p>
              </div>
              <div className="milestone-amount">
                <p className="milestone-price">₹13,500</p>
                <p className="milestone-percentage">5%</p>
              </div>
            </div>
          </div>

          {/* Defect Liability Period Section */}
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
              <div className="defect-badge">ACTIVE</div>
              <div className="defect-duration">1 Year</div>

              <div className="defect-detail-item">
                <p className="defect-detail-label">Valid Until</p>
                <p className="defect-detail-value">14 Aug 2027</p>
              </div>
              <div className="defect-detail-item">
                <p className="defect-detail-label">Days Remaining</p>
                <p className="defect-detail-value">365 days</p>
              </div>
            </div>

            <button 
              className="defect-service-button"
              onClick={() => setRaiseDLPServiceModalOpen(true)}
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

          {/* Installed By Section */}
          <div className="installed-by-section">
            <h3 className="installed-by-title">INSTALLED BY</h3>

            <div className="vendor-info-row">
              <div className="vendor-avatar">SG</div>
              <div className="vendor-details">
                <div className="vendor-name-wrapper">
                  <h4 className="vendor-name">SunGrid Power</h4>
                  <svg className="vendor-verified" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <p className="vendor-location">Mumbai, Maharashtra</p>
              </div>
              <div className="vendor-rating">
                <svg viewBox="0 0 24 24" fill="#F59E0B" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                </svg>
                <span className="rating-value">4.8 (126)</span>
              </div>
            </div>

            <button className="view-vendor-profile-btn">
              View Vendor Profile
            </button>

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
                      setVendorRating(star);
                      setShowVendorRatingModal(true);
                    }}
                  >
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Bids Received View */}
      {selectedAwaitingBid && !selectedBidDetail && !selectedVendor && !showFinalizeView && (
        <section className="bids-received-view">
          <div className="bids-received-header">
            <button className="back-btn" onClick={() => setSelectedAwaitingBid(null)}>
              <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            <div className="header-info">
              <h2 className="header-title">Bids Received • {selectedAwaitingBid.totalBids}</h2>
              <p className="header-subtitle">{selectedAwaitingBid.projectName} • ID: {selectedAwaitingBid.projectId}</p>
            </div>
            <button className="menu-btn">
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
                <span>Sort: {selectedSort === 'newest' ? 'Newest Bids' : 'Recommended'}</span>
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>

              {sortDropdownDropdown.isOpen && (
                <div className="sort-menu">
                  <div className="sort-menu-header">Sort By</div>
                  <button 
                    className={`sort-option ${selectedSort === 'newest' ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedSort('newest');
                      sortDropdownDropdown.setIsOpen(false);
                    }}
                  >
                    <span>Newest Bids</span>
                    {selectedSort === 'newest' && (
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="12" cy="12" r="8" stroke="var(--color-primary)" strokeWidth="2"/>
                        <circle cx="12" cy="12" r="4" fill="var(--color-primary)"/>
                      </svg>
                    )}
                    {selectedSort !== 'newest' && (
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="12" cy="12" r="8" stroke="#D1D5DB" strokeWidth="2"/>
                      </svg>
                    )}
                  </button>
                  <button 
                    className={`sort-option ${selectedSort === 'recommended' ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedSort('recommended');
                      sortDropdownDropdown.setIsOpen(false);
                    }}
                  >
                    <span>Recommended</span>
                    {selectedSort === 'recommended' && (
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="12" cy="12" r="9" fill="var(--color-primary)"/>
                        <circle cx="12" cy="12" r="5" fill="white"/>
                      </svg>
                    )}
                    {selectedSort !== 'recommended' && (
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="12" cy="12" r="9" stroke="#D1D5DB" strokeWidth="2"/>
                      </svg>
                    )}
                  </button>
                  <button 
                    className={`sort-option ${selectedSort === 'lowest' ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedSort('lowest');
                      sortDropdownDropdown.setIsOpen(false);
                    }}
                  >
                    <span>Lowest Bid</span>
                    {selectedSort === 'lowest' && (
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="12" cy="12" r="9" fill="var(--color-primary)"/>
                        <circle cx="12" cy="12" r="5" fill="white"/>
                      </svg>
                    )}
                    {selectedSort !== 'lowest' && (
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="12" cy="12" r="9" stroke="#D1D5DB" strokeWidth="2"/>
                      </svg>
                    )}
                  </button>
                  <button 
                    className={`sort-option ${selectedSort === 'highest' ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedSort('highest');
                      sortDropdownDropdown.setIsOpen(false);
                    }}
                  >
                    <span>Highest Rated</span>
                    {selectedSort === 'highest' && (
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="12" cy="12" r="9" fill="var(--color-primary)"/>
                        <circle cx="12" cy="12" r="5" fill="white"/>
                      </svg>
                    )}
                    {selectedSort !== 'highest' && (
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="12" cy="12" r="9" stroke="#D1D5DB" strokeWidth="2"/>
                      </svg>
                    )}
                  </button>
                  <button 
                    className={`sort-option ${selectedSort === 'fastest' ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedSort('fastest');
                      sortDropdownDropdown.setIsOpen(false);
                    }}
                  >
                    <span>Fastest Installation</span>
                    {selectedSort === 'fastest' && (
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="12" cy="12" r="9" fill="var(--color-primary)"/>
                        <circle cx="12" cy="12" r="5" fill="white"/>
                      </svg>
                    )}
                    {selectedSort !== 'fastest' && (
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="12" cy="12" r="9" stroke="#D1D5DB" strokeWidth="2"/>
                      </svg>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="bid-cards-list">
            {vendorBidData[0] && (
              <VendorBidCard
                vendor={vendorBidData[0]}
                onVendorSelect={setSelectedVendor}
                onFinalize={() => setShowFinalizeView(true)}
              />
            )}

            {!bidsUnlocked && (
              <div className="locked-bids-container">
                <div className="locked-bids-message">
                  <div className="lock-icon">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <rect x="3" y="11" width="18" height="10" rx="2" stroke="#F59E0B" strokeWidth="2" fill="none"/>
                      <path d="M7 11V7a5 5 0 0110 0v4" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round"/>
                    </svg>
                  </div>
                  <div className="lock-text">
                    <h4>3 more bids waiting</h4>
                    <p>Unlock all bids in full detail to compare side by side</p>
                  </div>
                </div>

                <button className="unlock-bids-btn" onClick={() => setBidsUnlocked(true)}>
                  Unlock All Bids • ₹200
                </button>
              </div>
            )}

            {bidsUnlocked && (
              <>
                {vendorBidData.slice(1).map((vendor, index) => (
                  <VendorBidCard
                    key={index + 1}
                    vendor={vendor}
                    onVendorSelect={setSelectedVendor}
                    onFinalize={() => setShowFinalizeView(true)}
                  />
                ))}
              </>
            )}
          </div>
        </section>
      )}

      {/* Vendor Profile View */}
      {selectedAwaitingBid && selectedVendor && !showFinalizeView && (
        <section className="vendor-profile-view">
          <div className="vendor-profile-header">
            <BackButton onClick={() => setSelectedVendor(null)} />
            <div className="vendor-profile-title-section">
              <h2 className="vendor-profile-title">Vendors Profile</h2>
              <p className="vendor-profile-subtitle">Review your bid details before paying the token amount.</p>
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
                  <button className="vendor-profile-menu-item">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M22 2L11 13M22 2l-7 20L11 13m11-11l-20 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    Share Profile
                  </button>
                  <button className="vendor-profile-menu-item">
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

          <div className="vendor-profile-card">
            <div className="vendor-header-top">
              <div className="vendor-logo-section">
                <div className="vendor-profile-logo">{selectedVendor.logo}</div>
                <div className="vendor-info-top">
                  <h3 className="vendor-profile-name">{selectedVendor.name}</h3>
                  <p className="vendor-location">Mumbai</p>
                </div>
              </div>
              <div className="vendor-rating-top">
                <svg viewBox="0 0 24 24" fill="#FFA500" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                </svg>
                <span className="rating-value">{selectedVendor.rating}</span>
                <span className="rating-count">({selectedVendor.reviews})</span>
              </div>
            </div>

            <div className="vendor-profile-stats">
              <div className="stat-item">
                <div className="stat-icon">
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" stroke="currentColor" strokeWidth="2" fill="currentColor"/>
                  </svg>
                </div>
                <div className="stat-content">
                  <p className="stat-number">{selectedVendor.experience}+ Yrs</p>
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
                  <p className="stat-number">{selectedVendor.projects}+</p>
                  <p className="stat-label">Projects Completed</p>
                </div>
              </div>
            </div>
          </div>

          {/* Certifications */}
          <div className="profile-section">
            <h3 className="profile-section-title">Certifications</h3>
            <div className="certifications-row">
              <span className="certification-badge">MBRE Certified</span>
              <span className="certification-badge">ISO 9001</span>
              <span className="certification-badge">ZBE Verified</span>
            </div>
          </div>

          {/* Customer Reviews */}
          <div className="profile-section">
            <h3 className="profile-section-title">Customer Reviews</h3>
            <div className="reviews-summary">
              <div className="rating-display">
                <div className="rating-number-section">
                  <span className="rating-big">{selectedVendor.rating}</span>
                  <span className="rating-denominator">/ 5</span>
                </div>
                <div className="reviews-badge">
                  <svg viewBox="0 0 24 24" fill="var(--color-primary)" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                  </svg>
                  <span>({selectedVendor.reviews} Reviews)</span>
                </div>
              </div>
              <div className="rating-distribution">
                <div className="distribution-item">
                  <span>
                    5 star
                    {[...Array(5)].map((_, i) => (
                      <svg key={i} viewBox="0 0 24 24" fill={i < 5 ? "#FFA500" : "#E5E7EB"} xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                      </svg>
                    ))}
                  </span>
                  <div className="bar"><div className="fill" style={{width: '85%'}}></div></div>
                  <span>85%</span>
                </div>
                <div className="distribution-item">
                  <span>
                    4 star
                    {[...Array(5)].map((_, i) => (
                      <svg key={i} viewBox="0 0 24 24" fill={i < 4 ? "#FFA500" : "#E5E7EB"} xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                      </svg>
                    ))}
                  </span>
                  <div className="bar"><div className="fill" style={{width: '12%'}}></div></div>
                  <span>12%</span>
                </div>
                <div className="distribution-item">
                  <span>
                    3 star
                    {[...Array(5)].map((_, i) => (
                      <svg key={i} viewBox="0 0 24 24" fill={i < 3 ? "#FFA500" : "#E5E7EB"} xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                      </svg>
                    ))}
                  </span>
                  <div className="bar"><div className="fill" style={{width: '3%'}}></div></div>
                  <span>3%</span>
                </div>
                <div className="distribution-item">
                  <span>
                    2 star
                    {[...Array(5)].map((_, i) => (
                      <svg key={i} viewBox="0 0 24 24" fill={i < 2 ? "#FFA500" : "#E5E7EB"} xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                      </svg>
                    ))}
                  </span>
                  <div className="bar"><div className="fill" style={{width: '0%'}}></div></div>
                  <span>0%</span>
                </div>
                <div className="distribution-item">
                  <span>
                    1 star
                    {[...Array(5)].map((_, i) => (
                      <svg key={i} viewBox="0 0 24 24" fill={i < 1 ? "#FFA500" : "#E5E7EB"} xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                      </svg>
                    ))}
                  </span>
                  <div className="bar"><div className="fill" style={{width: '0%'}}></div></div>
                  <span>0%</span>
                </div>
              </div>
            </div>

            {/* Individual Reviews */}
            <div className="reviews-list">
              <div className="review-card">
                <div className="review-header">
                  <div className="reviewer-avatar">RJ</div>
                  <div className="review-info">
                    <p className="reviewer-name">Raj Jain</p>
                    <p className="review-date">2 weeks ago</p>
                  </div>
                  <div className="review-rating">
                    {[...Array(5)].map((_, i) => (
                      <svg key={i} viewBox="0 0 24 24" fill={i < 5 ? "#FFA500" : "#E5E7EB"} xmlns="http://www.w3.org/2000/svg" width="12" height="12">
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                      </svg>
                    ))}
                  </div>
                </div>
                <p className="review-text">Excellent service and installation. The team was professional and completed the work on time.</p>
              </div>

              <div className="review-card">
                <div className="review-header">
                  <div className="reviewer-avatar">SK</div>
                  <div className="review-info">
                    <p className="reviewer-name">Sneha Kadam</p>
                    <p className="review-date">1 month ago</p>
                  </div>
                  <div className="review-rating">
                    {[...Array(5)].map((_, i) => (
                      <svg key={i} viewBox="0 0 24 24" fill={i < 4 ? "#FFA500" : "#E5E7EB"} xmlns="http://www.w3.org/2000/svg" width="12" height="12">
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                      </svg>
                    ))}
                  </div>
                </div>
                <p className="review-text">Great team and quality panels. Would recommend to anyone looking for solar installation.</p>
              </div>
            </div>
            <button className="see-all-reviews-btn">See All 128
              <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>

          {/* Project Gallery */}
          <div className="profile-section">
            <h3 className="profile-section-title">Project Gallery</h3>
            <div className="gallery">
              <div className="gallery-item">
                <img src="solar/1.jpg" alt="Project 1" className="gallery-image" />
              </div>
              <div className="gallery-item">
                <img src="solar/2.jpg" alt="Project 2" className="gallery-image" />
              </div>
              <div className="gallery-item">
                <img src="solar/3.jpg" alt="Project 3" className="gallery-image" />
              </div>
            </div>
            <button className="see-all-reviews-btn">See All 73
              <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>

          {/* Service Locations */}
          <div className="profile-section">
            <h3 className="profile-section-title">Service Locations</h3>
            <div className="locations">
              <span className="location-tag">Mumbai</span>
              <span className="location-tag">Thane</span>
              <span className="location-tag">Pune</span>
              <span className="location-tag">Indore</span>
            </div>
          </div>

          <div className="vendor-profile-actions">
            <button className="action-btn outline-btn">Raise a question</button>
            <button className="action-btn primary-btn" onClick={() => setShowFinalizeView(true)}>Finalize Vendor</button>
          </div>
        </section>
      )}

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
                  <button 
                    className="project-menu-item cancel"
                    onClick={() => {
                      projectMenuDropdown.setIsOpen(false);
                      setCancelModalOpen(true);
                    }}
                  >
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M3 6h18M8 6V4c0-1.1.9-2 2-2h4c1.1 0 2 .9 2 2v2m3 0v14c0 1.1-.9 2-2 2H7c-1.1 0-2-.9-2-2V6h14z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M10 11v6M14 11v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    Cancel Project
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="bid-detail-content-section">
            {selectedBidDetail.status === 'Under Review' && (
              <>
                <h3 className="bid-detail-request-title">Request {selectedBidDetail.status}</h3>
                <p className="bid-detail-description">{selectedBidDetail.description}</p>

                <div className="bid-timeline">
                  {(selectedBidDetail.timeline || []).map((item, idx) => (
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

                <h3 className="bid-checks-title">REASSESSMENT CHECKS</h3>
                <div className="bid-checks-list">
                  {(selectedBidDetail.checks || []).map((check, idx) => (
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
            <div className="finalize-vendor-card">
              <div className="finalize-vendor-header">
                <div className="finalize-vendor-avatar">SG</div>
                <div className="finalize-vendor-info">
                  <h3 className="finalize-vendor-name">SunGrid Power</h3>
                  <div className="finalize-vendor-rating">
                    <svg viewBox="0 0 24 24" fill="#F59E0B" xmlns="http://www.w3.org/2000/svg">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                    </svg>
                    <span>4.8 (126)</span>
                    <span className="finalize-vendor-separator">•</span>
                    <span>8 yrs exp</span>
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
                <div className="finalize-price">₹2.72 L</div>
                <div className="finalize-subsidy">~₹78k subsidy est.</div>
              </div>

              <div className="finalize-specs">
                <span className="finalize-spec-item">Panel: <strong>Adani 545W</strong></span>
                <span className="finalize-spec-item">Inverter: <strong>Growatt</strong></span>
                <span className="finalize-spec-item">Cable: <strong>Polycab</strong></span>
              </div>

              <div className="finalize-features">
                <div className="finalize-feature">
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <span>25yr warranty</span>
                </div>
                <div className="finalize-feature">
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <span>3 week install</span>
                </div>
                <div className="finalize-feature">
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect x="3" y="11" width="18" height="10" rx="2" stroke="currentColor" strokeWidth="2"/>
                    <path d="M7 11V7a5 5 0 0110 0v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                  <span>EMI available</span>
                </div>
              </div>
            </div>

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
                  <input type="checkbox" />
                  <span className="finalize-checkbox-text">
                    I understand and agree that the ₹2,000 token amount is non-refundable and I agree to proceed with this bid.
                  </span>
                </label>
              </div>
            </div>

            {/* Pay Now Button */}
            <button className="finalize-pay-btn" onClick={() => setShowPaymentSuccess(true)}>
              Pay Now ₹2000
            </button>
          </div>
        </section>
      )}

      {/* Project Details View - From Finalize Menu OR Pending Cards */}
      {(showProjectDetailsView || selectedPendingCard) && (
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
              <h2 className="bid-detail-heading">Project Details</h2>
              <p className="bid-detail-location">Rooftop Solar • ID: ZBE-98201</p>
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
                    className="project-menu-item cancel"
                    onClick={() => {
                      projectDetailsMenuDropdown.setIsOpen(false);
                      setCancelModalOpen(true);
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
                  <button className="detail-edit-btn">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    Edit
                  </button>
                </div>
                <div className="detail-section-content">
                  <div className="detail-row">
                    <svg className="detail-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M12 2C7.58 2 4 5.58 4 10c0 5.25 8 13 8 13s8-7.75 8-13c0-4.42-3.58-8-8-8zm0 11c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3z" stroke="currentColor" strokeWidth="2" fill="none"/>
                    </svg>
                    <div className="detail-text">
                      <p className="detail-main-text">Cape Town, Western Cape</p>
                      <p className="detail-sub-text">Atlantic Seaboard Region</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* System Size Section */}
              <div className="detail-section">
                <div className="detail-section-header">
                  <h3 className="detail-section-title">SYSTEM SIZE</h3>
                  <button className="detail-edit-btn">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    Edit
                  </button>
                </div>
                <div className="detail-section-content">
                  <div className="detail-row">
                    <svg className="detail-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <div className="detail-text">
                      <p className="detail-main-text">3 kWp System Capacity</p>
                      <p className="detail-sub-text">Suitable for medium-sized homes</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Specifications Section */}
              <div className="detail-section">
                <div className="detail-section-header">
                  <h3 className="detail-section-title">SPECIFICATIONS</h3>
                  <button className="detail-edit-btn">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    Edit
                  </button>
                </div>
                <div className="detail-section-content">
                  <div className="detail-row">
                    <svg className="detail-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <rect x="3" y="4" width="14" height="14" rx="1" stroke="currentColor" strokeWidth="2"/>
                      <line x1="3" y1="8" x2="17" y2="8" stroke="currentColor" strokeWidth="2"/>
                      <line x1="7" y1="4" x2="7" y2="18" stroke="currentColor" strokeWidth="2"/>
                    </svg>
                    <div className="detail-text">
                      <p className="detail-main-text">Solar Panels</p>
                      <p className="detail-sub-text">Generate clean electricity from sunlight</p>
                    </div>
                  </div>
                  <div className="detail-row">
                    <svg className="detail-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M3 12v7c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2v-7M1 13h22M12 4l9 7v6M12 4L3 11v8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <div className="detail-text">
                      <p className="detail-main-text">Residential Property</p>
                      <p className="detail-sub-text">Single family household setup</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Documents Section */}
              <div className="detail-section">
                <div className="detail-section-header">
                  <h3 className="detail-section-title">DOCUMENTS</h3>
                  <button className="detail-edit-btn">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    Edit
                  </button>
                </div>
                <div className="detail-section-content">
                  <div className="detail-row">
                    <svg className="detail-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <div className="detail-text">
                      <p className="detail-main-text">site_photo_1</p>
                      <p className="detail-sub-text">2.4 MB • Uploaded successfully</p>
                    </div>
                  </div>
                  <div className="detail-row">
                    <svg className="detail-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <div className="detail-text">
                      <p className="detail-main-text">site_photo_2</p>
                      <p className="detail-sub-text">2.4 MB • Uploaded successfully</p>
                    </div>
                  </div>
                  <div className="detail-row">
                    <svg className="detail-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <div className="detail-text">
                      <p className="detail-main-text">site_photo_3</p>
                      <p className="detail-sub-text">2.4 MB • Uploaded successfully</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Additional Notes Section */}
              <div className="detail-section">
                <div className="detail-section-header">
                  <h3 className="detail-section-title">ADDITIONAL NOTES</h3>
                  <button className="detail-edit-btn">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    Edit
                  </button>
                </div>
                <div className="detail-section-content">
                  <textarea 
                    className="detail-notes-textarea" 
                    placeholder="Add any specific notes or roof conditions (optional)"
                    rows="4"
                  ></textarea>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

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
            <h2 className="payment-success-title">Payment Success</h2>
              
            {/* Message */}
            <p className="payment-success-message">
              Your vendor has been successfully finalized. Your project is now ready to move to the next stage.
            </p>

            {/* Button */}
            <button   
              className="payment-success-btn"  
              onClick={() => {
                setShowPaymentSuccess(false);
                setShowFinalizeView(false);
                setSelectedVendor(null);
                setSelectedAwaitingBid(null);
                setSelectedBidDetail(null);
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
                onClick={handleRaiseDisputeSubmit}
              >
                Submit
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
                <div className="file-upload-area">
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
            </div>

            {/* Footer */}
            <div className="modal-footer">
              <button 
                className="modal-submit-btn"
                onClick={() => {
                  setRaiseDLPServiceModalOpen(false);
                  setDLPServiceReason('');
                  setDLPServiceDescription('');
                  setDLPServiceFiles([]);
                }}
              >
                Submit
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
            <div className="modal-body">
              {/* Vendor Info */}
              <div className="vendor-info-card">
                <div>
                  <div className="vendor-avatar-large">SG</div>
                </div>
                <div className="vendor-info-text">
                  <h3 className="vendor-name-large">SunGrid Power</h3>
                  <div className="vendor-location-rating">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="location-icon">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <span className="location-text">Mumbai, Maharashtra</span>
                  </div>
                </div>
                <div className="vendor-rating-badge">
                  <svg viewBox="0 0 24 24" fill="#FFA500" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                  </svg>
                  <span>4.8 (126)</span>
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

                {/* Feedback Textarea */}
                <textarea 
                  className="form-textarea feedback-textarea"
                  placeholder="Share Your Experience with this vendor..."
                  value={vendorFeedback}
                  onChange={(e) => setVendorFeedback(e.target.value)}
                  rows="4"
                />
                <div className="char-count">{vendorFeedback.length}/500</div>
              </div>
            </div>

            {/* Footer */}
            <div className="modal-footer">
              <button 
                className="modal-submit-btn"
                onClick={() => {
                  setShowVendorRatingModal(false);
                  setVendorRating(0);
                  setVendorFeedback('');
                }}
              >
                Submit Review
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