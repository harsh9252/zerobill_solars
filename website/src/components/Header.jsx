import React, { useState, useEffect, useRef } from 'react'
import { useLanguage, languages } from '../contexts/LanguageContext'
import '../assets/css/Header.css'
import logo from '../assets/images/logo-2.png'

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [languageDropdownOpen, setLanguageDropdownOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const { currentLanguage, changeLanguage, isTranslating } = useLanguage()
  const mobileButtonRef = useRef(null)
  const desktopButtonRef = useRef(null)
  const dropdownRef = useRef(null)
  const searchInputRef = useRef(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      // Don't close if clicking inside dropdown
      if (dropdownRef.current && dropdownRef.current.contains(event.target)) {
        return
      }
      
      // Don't close if clicking on mobile or desktop buttons
      if (
        (mobileButtonRef.current && mobileButtonRef.current.contains(event.target)) ||
        (desktopButtonRef.current && desktopButtonRef.current.contains(event.target))
      ) {
        return
      }
      
      // Close dropdown if clicking outside
      setLanguageDropdownOpen(false)
      setSearchQuery('')
    }

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setLanguageDropdownOpen(false)
        setSearchQuery('')
      }
    }

    if (languageDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('keydown', handleEscape)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [languageDropdownOpen])

  const toggleMenu = () => {
    setMenuOpen(!menuOpen)
  }

  const closeMenu = () => {
    setMenuOpen(false)
    setLanguageDropdownOpen(false)
    setSearchQuery('')
  }

  const toggleLanguageDropdown = () => {
    setLanguageDropdownOpen(!languageDropdownOpen)
  }

  // Get dropdown position
  const getDropdownPosition = () => {
    // Try desktop button first, then mobile
    const buttonRef = desktopButtonRef.current || mobileButtonRef.current
    if (!buttonRef) return {}
    const rect = buttonRef.getBoundingClientRect()
    return {
      top: `${rect.bottom + 8}px`,
      right: `${window.innerWidth - rect.right}px`,
    }
  }

  const handleLanguageChange = (langCode) => {
    changeLanguage(langCode)
    setLanguageDropdownOpen(false)
    setSearchQuery('')
    if (menuOpen) {
      closeMenu()
    }
  }

  const getCurrentLanguageName = () => {
    const lang = languages.find(l => l.code === currentLanguage)
    return lang ? lang.nativeName : 'English'
  }

  // Filter languages based on search query
  const filteredLanguages = searchQuery.trim() === '' 
    ? languages 
    : languages.filter(lang => 
        lang.nativeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lang.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lang.code.toLowerCase().includes(searchQuery.toLowerCase())
      )

  return (
    <header className="header">
      <div className="header-container">
        <div className="header-logo">
          <img src={logo} alt="ZeroBill Solar Logo" className="logo-image" />
          <div className="logo-text-wrapper">
            <span className="logo-text-main notranslate">
              ZERO <span className="logo-bills">BILLS</span>
            </span>
            <span className="logo-text-sub">Save Your Cash For The Better Future</span>
          </div>
        </div>
        
        <nav className={`header-nav ${menuOpen ? 'active' : ''}`}>
          <ul className="nav-list">
            <li><a href="#how-it-works" onClick={closeMenu}>How It Works</a></li>
            <li><a href="#why-zero-bills" onClick={closeMenu}>Why Zero Bills</a></li>
            <li><a href="#testimonials" onClick={closeMenu}>Testimonials</a></li>
            <li><a href="#faqs" onClick={closeMenu}>FAQs</a></li>
          </ul>

          <div className="header-buttons">
            <div className="language-selector-wrapper mobile-language">
              <button 
                ref={mobileButtonRef}
                className="btn-language" 
                onClick={toggleLanguageDropdown}
                disabled={isTranslating}
              >
                <svg className="language-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12.87 15.07l-2.54-2.51.03-.03A17.52 17.52 0 0014.07 6H17V4h-7V2H8v2H1v2h11.17a15.37 15.37 0 01-2.71 5.8a15.14 15.14 0 01-1.9-2.63H5.61a17.19 17.19 0 002.53 3.63l-4.3 4.3L5 18.3l4.3-4.3 2.62 2.62.95-2.55zM19.5 10l-1.09 2.89L15.5 10h-2l3.59 6-3.59 6h2l2.91-3.91L21.5 22h2l-3.59-6 3.59-6h-2z" fill="currentColor"/>
                </svg>
                {isTranslating ? 'Translating...' : getCurrentLanguageName()}
                <svg className="dropdown-arrow" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M7 10l5 5 5-5H7z" fill="currentColor"/>
                </svg>
              </button>
              {languageDropdownOpen && (
                <div ref={dropdownRef} className="language-dropdown" style={getDropdownPosition()}>
                  <div className="language-search-container">
                    <input
                      ref={searchInputRef}
                      type="text"
                      placeholder="Search language..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="language-search-input"
                      onClick={(e) => e.stopPropagation()}
                      autoFocus
                    />
                  </div>
                  <div className="language-options-container">
                    {filteredLanguages.length > 0 ? (
                      filteredLanguages.map((lang) => (
                        <button
                          key={lang.code}
                          className={`language-option ${currentLanguage === lang.code ? 'active' : ''}`}
                          onClick={() => handleLanguageChange(lang.code)}
                        >
                          <span className="language-native">{lang.nativeName}</span>
                          <span className="language-english">({lang.name})</span>
                        </button>
                      ))
                    ) : (
                      <div className="language-no-results">No languages found</div>
                    )}
                  </div>
                </div>
              )}
            </div>
            <a href="http://localhost:5173" className="btn-login" style={{ textDecoration: 'none' }}>Login/Signup</a>
          </div>
        </nav>

        <div className="header-buttons desktop-only">
          <div className="language-selector-wrapper">
            <button 
              ref={desktopButtonRef}
              className="btn-language" 
              onClick={toggleLanguageDropdown}
              disabled={isTranslating}
            >
              <svg className="language-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12.87 15.07l-2.54-2.51.03-.03A17.52 17.52 0 0014.07 6H17V4h-7V2H8v2H1v2h11.17a15.37 15.37 0 01-2.71 5.8 15.14 15.14 0 01-1.9-2.63H5.61a17.19 17.19 0 002.53 3.63l-4.3 4.3L5 18.3l4.3-4.3 2.62 2.62.95-2.55zM19.5 10l-1.09 2.89L15.5 10h-2l3.59 6-3.59 6h2l2.91-3.91L21.5 22h2l-3.59-6 3.59-6h-2z" fill="currentColor"/>
              </svg>
              {isTranslating ? 'Translating...' : getCurrentLanguageName()}
              <svg className="dropdown-arrow" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M7 10l5 5 5-5H7z" fill="currentColor"/>
              </svg>
            </button>
            {languageDropdownOpen && (
              <div ref={dropdownRef} className="language-dropdown" style={getDropdownPosition()}>
                <div className="language-search-container">
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder="Search language..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="language-search-input"
                    onClick={(e) => e.stopPropagation()}
                    autoFocus
                  />
                </div>
                <div className="language-options-container">
                  {filteredLanguages.length > 0 ? (
                    filteredLanguages.map((lang) => (
                      <button
                        key={lang.code}
                        className={`language-option ${currentLanguage === lang.code ? 'active' : ''}`}
                        onClick={() => handleLanguageChange(lang.code)}
                      >
                        <span className="language-native">{lang.nativeName}</span>
                        <span className="language-english">({lang.name})</span>
                      </button>
                    ))
                  ) : (
                    <div className="language-no-results">No languages found</div>
                  )}
                </div>
              </div>
            )}
          </div>
          <a href="http://localhost:5173" className="btn-login" style={{ textDecoration: 'none', color: 'inherit' }}>Login/Signup</a>
        </div>

        <button className="hamburger" onClick={toggleMenu} aria-label="Toggle menu">
          <span className={`hamburger-line ${menuOpen ? 'active' : ''}`}></span>
          <span className={`hamburger-line ${menuOpen ? 'active' : ''}`}></span>
          <span className={`hamburger-line ${menuOpen ? 'active' : ''}`}></span>
        </button>
      </div>

      {menuOpen && <div className="overlay" onClick={closeMenu}></div>}
    </header>
  )
}
