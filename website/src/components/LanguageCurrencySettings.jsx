import React, { useState, useRef, useEffect } from "react";
import { Globe, X, Check } from "lucide-react";
import { createPortal } from "react-dom";
import CommonDropdown from "./CustomDropdown";

export default function LanguageCurrencySettings({
  selectedLanguage,
  handleLanguageChange,
  currency,
  handleCurrencyChange,
  currencyOptions,
  languageOptions,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [tempLanguage, setTempLanguage] = useState(selectedLanguage);
  const [cardStyle, setCardStyle] = useState({});
  const [isHovered, setIsHovered] = useState(false);
  const buttonRef = useRef(null);
  const cardRef = useRef(null);

  // Sync temp state when props change
  useEffect(() => {
    setTempLanguage(selectedLanguage);
  }, [selectedLanguage, isOpen]);

  const updateCardPosition = () => {
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      
      // Maximum safe width - leave 16px padding on each side
      const maxCardWidth = Math.min(210, viewportWidth - 20);
      
      // Position card directly below the globe button, right-aligned to it
      let left = rect.right - maxCardWidth;
      
      // Keep within viewport bounds
      if (left + maxCardWidth > viewportWidth - 16) {
        left = viewportWidth - maxCardWidth - 16;
      }
      if (left < 16) {
        left = 16;
      }

      setCardStyle({
        position: "fixed",
        top: `${rect.bottom + 8}px`,
        left: `${left}px`,
        width: `${maxCardWidth}px`,
        zIndex: 99999,
      });
    }
  };

  useEffect(() => {
    if (isOpen) {
      updateCardPosition();
    }
  }, [isOpen]);

  const handleToggle = () => {
    setIsOpen((prev) => {
      if (!prev) {
        updateCardPosition();
      }
      return !prev;
    });
  };

  const handleSave = () => {
    if (tempLanguage !== selectedLanguage) {
      const langOption = languageOptions.find(opt => opt.id === tempLanguage);
      if (langOption) {
        handleLanguageChange(langOption);
      } else {
        // Fallback for just the code if option not found
        handleLanguageChange({ id: tempLanguage });
      }
    }
    setIsOpen(false);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        cardRef.current &&
        !cardRef.current.contains(event.target) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target)
      ) {
        // Only close if we didn't click inside a portal (like the dropdown menu)
        if (!event.target.closest('.dropdown-menu-portal')) {
           setIsOpen(false);
        }
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      window.addEventListener("resize", updateCardPosition);
      window.addEventListener("scroll", updateCardPosition, true);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("resize", updateCardPosition);
      window.removeEventListener("scroll", updateCardPosition, true);
    };
  }, [isOpen]);

  return (
    <div className="relative" style={{ display: 'inline-block' }}>
      <button
        ref={buttonRef}
        onClick={handleToggle}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        style={{ 
          width: '42px', 
          height: '42px', 
          margin: '0 auto', 
          padding: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '50%',
          border: '2px solid #DF2D38',
          backgroundColor: isHovered ? '#c81630' : '#DF2D38',
          cursor: 'pointer',
          boxShadow: isHovered ? '0 4px 12px rgba(223, 45, 56, 0.35)' : '0 2px 8px rgba(223, 45, 56, 0.2)',
          transform: isHovered ? 'translateY(-2px)' : 'translateY(0)',
          transition: 'all 0.3s ease'
        }}
        aria-label="Language and Currency Settings"
      >
        <Globe size={18} color="#ffffff" strokeWidth={2} />
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={cardRef}
            style={{
              ...cardStyle,
              padding: '9px 11px',
              backgroundColor: '#ffffff',
              borderRadius: '10px',
              boxShadow: '0 10px 40px rgba(0,0,0,0.15)',
              border: '1px solid rgba(224, 44, 55, 0.4)',
              fontFamily: 'inherit',
              maxHeight: 'calc(100vh - 120px)',
              display: 'flex',
              flexDirection: 'column',
              boxSizing: 'border-box',
              overflow: 'visible'
            }}
            className="animate-in fade-in zoom-in-95 duration-200 notranslate border !border-[#E02C37]/40 rounded-[10px]"
          >
            {/* Header */}
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              style={{
                position: 'absolute',
                top: '7px',
                right: '7px',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: 0,
                width: '20px',
                height: '20px',
                color: '#9ca3af',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '6px',
                zIndex: 10
              }}
              onMouseOver={(e) => e.currentTarget.style.color = '#E02C37'}
              onMouseOut={(e) => e.currentTarget.style.color = '#9ca3af'}
              aria-label="Close"
            >
              <X size={15} />
            </button>
            <div style={{ marginBottom: '7px', flexShrink: 0, paddingRight: '22px' }}>
              <div>
                <h3 style={{ fontSize: '12px', fontWeight: 'bold', color: '#111827', margin: 0 }}><span>Select language</span></h3>
                
              </div>

            </div>

            {/* Form */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 0, minHeight: 0, flex: 1 }}>
              <div>
                {/* <label style={{ display: 'block', fontSize: '9px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '3px' }}>
                  <span>Language</span>
                </label> */}
                <CommonDropdown
                  options={languageOptions}
                  value={tempLanguage || "en"}
                  valueBy="id"
                  onChange={(opt) => setTempLanguage(opt.id)}
                  className="notranslate"
                  enableScroll={true}
                  liveSearch={true}
                  searchPlaceholder="Search language..."
                  maxHeight={200}
                />
              </div>
            </div>

            {/* Footer */}
            <div style={{ marginTop: '7px', flexShrink: 0 }}>
              <button
                onClick={handleSave}
                style={{
                  width: '100%',
                  backgroundColor: '#E02C37',
                  color: 'white',
                  height: '31px',
                  padding: '0 12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '7px',
                  border: 'none',
                  fontWeight: 'bold',
                  fontSize: '12px',
                  cursor: 'pointer',
                  transition: 'background-color 0.2s',
                  boxShadow: '0 4px 6px -1px rgba(237, 26, 59, 0.2), 0 2px 4px -1px rgba(237, 26, 59, 0.1)',
                  boxSizing: 'border-box'
                }}
                onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#c81630'}
                onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#E02C37'}
              >
                <span>Save</span>
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
