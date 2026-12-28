import { useState, useEffect, useRef } from 'react'
import { Routes, Route, useNavigate } from 'react-router-dom'
import { useLanguage } from './contexts/LanguageContext'
import { useAuth } from './contexts/AuthContext'
import { AdminAuthProvider } from './contexts/AdminAuthContext.jsx'
import { translateElement, translateElementSync } from './utils/translator'
import { RequireAuth } from './components/RequireAuth'
import Login from './pages/Login'
import OTPVerification from './pages/OTPVerification'
import ChangePassword from './pages/ChangePassword'
import SelectRole from './pages/SelectRole'
import SelectVendorRole from './pages/SelectVendorRole'
import CreateProfile from './pages/CreateProfile'
import AddDetailsIndividual from './pages/AddDetailsIndividual'
import AddDetailsCompany from './pages/AddDetailsCompany'
import BusinessKycDocs from './pages/BusinessKycDocs'
import BankAccountDetails from './pages/BankAccountDetails'
import SubmissionSuccess from './pages/SubmissionSuccess'
import CustomerDashboard from './customer/pages/CustomerDashboard'
import VendorDashboard from "./vendor/components/VendorDashboard";
import PostRequirement from './customer/pages/PostRequirement'
import AdminLogin from './admin/pages/AdminLogin.jsx'
import AdminDashboard from './admin/pages/AdminDashboard.jsx'
import AdminUsersPage from './admin/pages/AdminUsersPage.jsx'
import RolesPage from './admin/pages/RolesPage.jsx'
import ConfigPage from './admin/pages/ConfigPage.jsx'
import BannersPage from './admin/pages/BannersPage.jsx'
import AuditLogsPage from './admin/pages/AuditLogsPage.jsx'
import VendorsPage from './admin/pages/VendorsPage.jsx'
import VendorKycReviewPage from './admin/pages/VendorKycReviewPage.jsx'
import RequirementsPage from './admin/pages/RequirementsPage.jsx'
import RequirementReviewPage from './admin/pages/RequirementReviewPage.jsx'
import BidsQueuePage from './admin/pages/BidsQueuePage.jsx'
import BidReviewPage from './admin/pages/BidReviewPage.jsx'
import ProjectsPage from './admin/pages/ProjectsPage.jsx'
import ProjectDetailPage from './admin/pages/ProjectDetailPage.jsx'
import CustomersPage from './admin/pages/CustomersPage.jsx'
import PaymentsPage from './admin/pages/PaymentsPage.jsx'
import SettlementsPage from './admin/pages/SettlementsPage.jsx'
import FinanceLedgerPage from './admin/pages/FinanceLedgerPage.jsx'
import IssuesPage from './admin/pages/IssuesPage.jsx'
import IssueDetailPage from './admin/pages/IssueDetailPage.jsx'
import SupportTicketsPage from './admin/pages/SupportTicketsPage.jsx'
import DlpPage from './admin/pages/DlpPage.jsx'
import AmcPage from './admin/pages/AmcPage.jsx'
import JobsPage from './admin/pages/JobsPage.jsx'
import ReportsPage from './admin/pages/ReportsPage.jsx'
import MilestonesPage from './admin/pages/MilestonesPage.jsx'
import LearnMorePage from './admin/pages/LearnMorePage.jsx'
import CmsPagesPage from './admin/pages/CmsPagesPage.jsx'
import NotificationTemplatesPage from './admin/pages/NotificationTemplatesPage.jsx'
import RequireAdminAuth from './admin/components/RequireAdminAuth.jsx'
import Unauthorized from './admin/pages/Unauthorized.jsx'
import './styles/auth-common.css'
import './App.css'

function App() {
  const navigate = useNavigate()
  const { currentLanguage, setIsTranslating } = useLanguage()
  const { user, activeRole, isLoading: authLoading } = useAuth()
  const appRef = useRef(null)

  // Restore state from localStorage (keep for other pages that may rely on it)
  const [phoneNumber, setPhoneNumber] = useState(() => {
    return localStorage.getItem('phoneNumber') || ''
  })
  const [selectedRole, setSelectedRole] = useState(() => {
    return localStorage.getItem('selectedRole') || ''
  })
  const [selectedProfileType, setSelectedProfileType] = useState(() => {
    return localStorage.getItem('selectedProfileType') || ''
  })
  const [selectedVendorRole, setSelectedVendorRole] = useState(() => {
    return localStorage.getItem('selectedVendorRole') || ''
  })
  const [userType, setUserType] = useState(() => {
    return localStorage.getItem('userType') || ''
  })

  // Save state to localStorage
  useEffect(() => {
    localStorage.setItem('phoneNumber', phoneNumber)
  }, [phoneNumber])

  useEffect(() => {
    localStorage.setItem('selectedRole', selectedRole)
  }, [selectedRole])

  useEffect(() => {
    localStorage.setItem('selectedProfileType', selectedProfileType)
  }, [selectedProfileType])

  useEffect(() => {
    localStorage.setItem('selectedVendorRole', selectedVendorRole)
  }, [selectedVendorRole])

  useEffect(() => {
    localStorage.setItem('userType', userType)
  }, [userType])

  // Translation: cached text turant (paint se pehle), naya text network se
  useEffect(() => {
    const root = appRef.current
    if (!root) return

    const options = { childList: true, subtree: true, characterData: true }
    let timer
    let running = false
    let dirty = false
    let cancelled = false

    const runAsync = async (showLoading) => {
      if (running) {
        dirty = true
        return
      }
      running = true
      if (showLoading) setIsTranslating(true)
      try {
        await translateElement(root, currentLanguage)
      } catch (e) {
        console.error('Translation error:', e)
      } finally {
        running = false
        if (showLoading) setIsTranslating(false)
        observer.takeRecords() // apni hi changes ignore
        if (dirty && !cancelled) {
          dirty = false
          schedule()
        }
      }
    }

    const schedule = () => {
      clearTimeout(timer)
      timer = setTimeout(() => runAsync(false), 60)
    }

    // DOM badalte hi (tab, route, modal) cached text turant translate
    const observer = new MutationObserver(() => {
      if (currentLanguage === 'en') return
      const pending = translateElementSync(root, currentLanguage)
      observer.takeRecords() // apni hi changes se loop na bane
      if (pending > 0) schedule() // sirf bilkul naye text ke liye network
    })

    observer.observe(root, options)

    // Language badli: poora page abhi translate (en par restore)
    runAsync(true)

    return () => {
      cancelled = true
      clearTimeout(timer)
      observer.disconnect()
    }
  }, [currentLanguage, setIsTranslating])

  const handleLoginNext = (number) => {
    setPhoneNumber(number)
    // Navigate is handled in Login.jsx now
  }

  const handleOTPNext = () => {
    // Navigate is handled in OTPVerification.jsx now
  }

  const handleRoleNext = (role) => {
    setSelectedRole(role)
    setUserType(role)
    // Navigate is handled in SelectRole.jsx now (based on nextStep from API)
  }

  const handleVendorRoleNext = (vendorRole) => {
    setSelectedVendorRole(vendorRole)
    console.log('Selected vendor role:', vendorRole)
    navigate('/company')
  }

  const handleProfileNext = (profileType) => {
    console.log('Selected profile type:', profileType)
    setSelectedProfileType(profileType)
    if (profileType === 'individual') {
      navigate('/individual')
    } else if (profileType === 'company') {
      navigate('/company')
    }
  }

  const handleIndividualNext = (formData) => {
    console.log('Individual details:', formData)
    if (userType === 'vendor') {
      navigate('/company-profile')
    } else {
      navigate('/customer-dashboard')
    }
  }

  const handleCompanyNext = (formData) => {
    console.log('Company details:', formData)
    if (userType === 'vendor') {
      navigate('/bank')
    } else {
      navigate('/customer-dashboard')
    }
  }

  const handleKycNext = (docs) => {
    console.log('KYC documents:', docs)
    navigate('/success')
  }

  const handleBankNext = (bankData) => {
    console.log('Bank details:', bankData)
    // Bank page sirf vendor flow mein aata hai -> ab KYC (Company Profile)
    navigate('/company-profile')
  }

  const handleSuccessNext = () => {
    navigate('/vendor-dashboard')
  }

  const handleBack = () => {
    navigate(-1)
  }

  return (
    <div className="app" ref={appRef}>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/otp" element={<OTPVerification />} />
        <Route path="/change-password" element={<ChangePassword />} />
        <Route path="/role" element={<SelectRole />} />
        <Route path="/vendor-role" element={<RequireAuth role="vendor"><SelectVendorRole onNext={handleVendorRoleNext} onBack={handleBack} phoneNumber={phoneNumber} /></RequireAuth>} />
        <Route path="/profile" element={<RequireAuth role={['customer', 'vendor']}><CreateProfile onNext={handleProfileNext} onBack={handleBack} phoneNumber={phoneNumber} /></RequireAuth>} />
        <Route path="/individual" element={<RequireAuth role={['customer', 'vendor']}><AddDetailsIndividual onNext={handleIndividualNext} onBack={handleBack} phoneNumber={phoneNumber} /></RequireAuth>} />
        <Route path="/company" element={<RequireAuth role={['customer', 'vendor']}><AddDetailsCompany onNext={handleCompanyNext} onBack={handleBack} phoneNumber={phoneNumber} userType={userType} /></RequireAuth>} />
        <Route path="/company-profile" element={<RequireAuth role="vendor"><BusinessKycDocs onNext={handleKycNext} onBack={handleBack} phoneNumber={phoneNumber} /></RequireAuth>} />
        <Route path="/bank" element={<RequireAuth role="vendor"><BankAccountDetails onNext={handleBankNext} onBack={handleBack} phoneNumber={phoneNumber} /></RequireAuth>} />
        <Route path="/customer-dashboard" element={<RequireAuth role="customer"><CustomerDashboard phoneNumber={phoneNumber} /></RequireAuth>} />
        <Route path="/vendor-dashboard" element={<RequireAuth role="vendor"><VendorDashboard /></RequireAuth>} />
        <Route path="/post-requirement" element={<RequireAuth role="customer"><PostRequirement onClose={() => navigate('/customer-dashboard?view=my-projects')} onContinue={() => {}} /></RequireAuth>} />
        <Route path="/success" element={<RequireAuth role="vendor"><SubmissionSuccess phoneNumber={phoneNumber} onNext={handleSuccessNext} /></RequireAuth>} />
        
        {/* Admin Routes */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/unauthorized" element={<Unauthorized />} />
        <Route path="/admin/dashboard" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="dashboard.view">
              <AdminDashboard />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/admin-users" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="roles.manage">
              <AdminUsersPage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/roles" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="roles.manage">
              <RolesPage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/config" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="config.manage">
              <ConfigPage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/banners" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="config.manage">
              <BannersPage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/vendors" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="vendors.kyc.review">
              <VendorsPage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/vendors/:id" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="vendors.kyc.review">
              <VendorKycReviewPage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/requirements" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="requirements.review">
              <RequirementsPage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/requirements/:id" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="requirements.review">
              <RequirementReviewPage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/bids" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="bids.verify">
              <BidsQueuePage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/bids/:id" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="bids.verify">
              <BidReviewPage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/projects" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="projects.manage">
              <ProjectsPage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/projects/:code" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="projects.manage">
              <ProjectDetailPage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/issues" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="issues.manage">
              <IssuesPage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/issues/:id" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="issues.manage">
              <IssueDetailPage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/support-tickets" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="issues.manage">
              <SupportTicketsPage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/dlp" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="dlp.manage">
              <DlpPage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/amc" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="dlp.manage">
              <AmcPage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/jobs" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="dlp.manage">
              <JobsPage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/reports" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="reports.view">
              <ReportsPage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/customers" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="customers.manage">
              <CustomersPage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/payments" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="payments.verify">
              <PaymentsPage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/settlements" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="settlements.release">
              <SettlementsPage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/finance-ledger" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="payments.verify">
              <FinanceLedgerPage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/audit-logs" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="audit.view">
              <AuditLogsPage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/milestones" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="config.manage">
              <MilestonesPage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/learn-more" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="config.manage">
              <LearnMorePage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/cms" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="config.manage">
              <CmsPagesPage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
        <Route path="/admin/notifications" element={
          <AdminAuthProvider>
            <RequireAdminAuth permission="config.manage">
              <NotificationTemplatesPage />
            </RequireAdminAuth>
          </AdminAuthProvider>
        } />
      </Routes>
    </div>
  )
}

export default App