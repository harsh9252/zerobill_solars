import React, { useEffect, useRef } from 'react'
import { LanguageProvider, useLanguage } from './contexts/LanguageContext'
import { translateElement, restoreOriginalText } from './utils/translator'
import Header from './components/Header'
import Hero from './components/Hero'
import Stats from './components/Stats'
import About from './components/About'
import CoreSolutions from './components/CoreSolutions'
import HowItWorks from './components/HowItWorks'
import Platform from './components/Platform'
import WhyZeroBills from './components/WhyZeroBills'
import GovernmentScheme from './components/GovernmentScheme'
import Testimonials from './components/Testimonials'
import FAQ from './components/FAQ'
import Footer from './components/Footer'
import './assets/css/App.css'

function AppContent() {
  const { currentLanguage, setIsTranslating } = useLanguage()
  const appRef = useRef(null)
  const isTranslatingRef = useRef(false)

  useEffect(() => {
    const translatePage = async () => {
      if (isTranslatingRef.current) return
      
      isTranslatingRef.current = true
      setIsTranslating(true)

      try {
        if (currentLanguage === 'en') {
          // Restore original English text
          if (appRef.current) {
            restoreOriginalText(appRef.current)
          }
        } else {
          // First restore to English, then translate to target language
          if (appRef.current) {
            // Force restore to English first to clear any previous translations
            restoreOriginalText(appRef.current)
            
            // Wait a bit for DOM to update
            await new Promise(resolve => setTimeout(resolve, 50))
            
            // Now translate to the target language
            await translateElement(appRef.current, currentLanguage)
          }
        }
      } catch (error) {
        console.error('Translation error:', error)
      } finally {
        setIsTranslating(false)
        isTranslatingRef.current = false
      }
    }

    // Small delay to ensure DOM is ready
    const timer = setTimeout(translatePage, 100)
    return () => clearTimeout(timer)
  }, [currentLanguage, setIsTranslating])

  return (
    <div className="app" ref={appRef}>
      <Header />
      <Hero />
      <Stats />
      <About />
      <CoreSolutions />
      <HowItWorks />
      <Platform />
      <WhyZeroBills />
      <GovernmentScheme />
      <Testimonials />
      <FAQ />
      <Footer />
      <div className="copyright-section">
        <p><span className="notranslate">© {new Date().getFullYear()} Zero Bills Energy Pvt. Ltd.</span>, We love our users!</p>
      </div>
    </div>
  )
}

function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  )
}

export default App
