import React, { useState, useRef, useEffect } from 'react';
import '../styles/CustomDropdown.css';

export default function CustomDropdown({ 
  options = [], 
  placeholder = "Select", 
  value = "", 
  onChange = () => {},
  label = "",
  disabled = false,
  variant = "light" // "light" or "default"
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Get selected option label
  const selectedOption = options.find(opt => opt.value === value);
  const displayText = selectedOption ? selectedOption.label : placeholder;

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (optionValue) => {
    onChange(optionValue);
    setIsOpen(false);
  };

  return (
    <div className="custom-dropdown-wrapper">
      {label && <label className="custom-dropdown-label">{label}</label>}
      
      <div className={`custom-dropdown ${variant} ${disabled ? 'disabled' : ''}`} ref={dropdownRef}>
        <button
          className="custom-dropdown-trigger"
          onClick={() => !disabled && setIsOpen(!isOpen)}
          disabled={disabled}
        >
          <span className={`custom-dropdown-text ${!selectedOption ? 'placeholder' : ''}`}>
            {displayText}
          </span>
          <svg 
            className={`custom-dropdown-arrow ${isOpen ? 'open' : ''}`}
            viewBox="0 0 24 24" 
            fill="none" 
            xmlns="http://www.w3.org/2000/svg"
          >
            <path 
              d="M6 9l6 6 6-6" 
              stroke="currentColor" 
              strokeWidth="2" 
              strokeLinecap="round" 
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {isOpen && (
          <div className="custom-dropdown-menu">
            {options.map((option) => (
              <button
                key={option.value}
                className={`custom-dropdown-item ${value === option.value ? 'active' : ''}`}
                onClick={() => handleSelect(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
