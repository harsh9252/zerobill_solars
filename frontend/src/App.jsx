import { useState, useEffect, useRef } from 'react'
import { Routes, Route, useNavigate } from 'react-router-dom'
import { useLanguage } from './hooks/useLanguage'
import { translateElement, translateElementSync } from './utils/translator'
import Login from './pages/Login'
import OTPVerification from './pages/OTPVerification'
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
import './styles/auth-common.css' // shared + scoped auth pages styles (sabse last mein)
import './App.css'

function App() {
  const navigate = useNavigate()
  const { currentLanguage, setIsTranslating } = useLanguage()
  const appRef = useRef(null)

  // Restore state from localStorage or start with login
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

  // Save state to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('phoneNumber', phoneNumber)
  }, [phoneNumber])

  // Check existing session on first load
  useEffect(() => {
    const token = localStorage.getItem('auth_token')
    const userStr = localStorage.getItem('user')
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr)
        const isCompleted = Boolean(user.full_name || user.company_name)
        if (isCompleted && (window.location.pathname === '/' || window.location.pathname === '/otp')) {
          if (user.role === 'vendor') {
            navigate('/vendor-dashboard')
          } else {
            navigate('/customer-dashboard')
          }
        }
      } catch (e) {
        console.error('Session check error:', e)
      }
    }
  }, [])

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
    navigate('/otp')
  }

  const handleOTPNext = (authData) => {
    // If backend reports profile is already completed (Existing User)
    const isCompleted = authData?.isProfileCompleted || Boolean(authData?.user?.full_name || authData?.user?.company_name)
    const role = authData?.user?.role || selectedRole || 'customer'

    if (isCompleted) {
      if (role === 'vendor') {
        navigate('/vendor-dashboard')
      } else {
        navigate('/customer-dashboard')
      }
      return
    }

    // New User: Proceed with onboarding steps
    navigate('/role')
  }

  const handleRoleNext = (role) => {
    setSelectedRole(role)
    setUserType(role)
    if (role === 'customer') {
      navigate('/profile')
    } else if (role === 'vendor') {
      // Vendor flow: Select Your Role -> Company -> Bank -> KYC -> Success -> Dashboard
      navigate('/vendor-role')
    }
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
        <Route path="/" element={<Login onNext={handleLoginNext} />} />
        <Route path="/otp" element={<OTPVerification onBack={handleBack} phoneNumber={phoneNumber} onNext={handleOTPNext} />} />
        <Route path="/role" element={<SelectRole onNext={handleRoleNext} onBack={handleBack} phoneNumber={phoneNumber} />} />
        <Route path="/vendor-role" element={<SelectVendorRole onNext={handleVendorRoleNext} onBack={handleBack} phoneNumber={phoneNumber} />} />
        <Route path="/profile" element={<CreateProfile onNext={handleProfileNext} onBack={handleBack} phoneNumber={phoneNumber} />} />
        <Route path="/individual" element={<AddDetailsIndividual onNext={handleIndividualNext} onBack={handleBack} phoneNumber={phoneNumber} />} />
        <Route path="/company" element={<AddDetailsCompany onNext={handleCompanyNext} onBack={handleBack} phoneNumber={phoneNumber} userType={userType} />} />
        <Route path="/company-profile" element={<BusinessKycDocs onNext={handleKycNext} onBack={handleBack} phoneNumber={phoneNumber} />} />
        <Route path="/bank" element={<BankAccountDetails onNext={handleBankNext} onBack={handleBack} phoneNumber={phoneNumber} />} />
        <Route path="/customer-dashboard" element={<CustomerDashboard phoneNumber={phoneNumber} />} />
        <Route path="/vendor-dashboard" element={<VendorDashboard />} />
        <Route path="/post-requirement" element={<PostRequirement onClose={() => navigate('/customer-dashboard')} onContinue={(data) => console.log('Requirement posted:', data)} />} />
        <Route path="/success" element={<SubmissionSuccess phoneNumber={phoneNumber} onNext={handleSuccessNext} />} />
      </Routes>
    </div>
  )
}

export default App