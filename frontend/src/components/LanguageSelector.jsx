import React, { useState, useRef, useEffect } from 'react'
import { useLanguage } from '../hooks/useLanguage';
import { languages } from '../contexts/languages'
import './LanguageSelector.css'

export default function LanguageSelector() {
  const [isOpen, setIsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const { currentLanguage, changeLanguage, isTranslating } = useLanguage()
  const buttonRef = useRef(null)
  const dropdownRef = useRef(null)
  const searchInputRef = useRef(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        buttonRef.current &&
        !buttonRef.current.contains(event.target) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setIsOpen(false)
        setSearchQuery('')
      }
    }

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
        setSearchQuery('')
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('keydown', handleEscape)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [isOpen])

  const toggleDropdown = () => {
    setIsOpen(!isOpen)
  }

  // Get dropdown position
  const getDropdownPosition = () => {
    if (!buttonRef.current) return {}
    const rect = buttonRef.current.getBoundingClientRect()
    return {
      top: `${rect.bottom + 8}px`,
      right: `${window.innerWidth - rect.right}px`,
    }
  }

  const handleLanguageChange = (langCode) => {
    changeLanguage(langCode)
    setIsOpen(false)
    setSearchQuery('')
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
    <div className="language-selector notranslate">
      <button
        ref={buttonRef}
        className="language-selector-button"
        onClick={toggleDropdown}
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
      {isOpen && (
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
  )
}