import React, { useState, useRef, useEffect } from 'react';
import '../styles/CustomDropdown.css';

export default function CustomDropdown({
  options = [],
  placeholder = 'Select',
  value = '',
  onChange = () => {},
  label = '',
  disabled = false,
  variant = 'light', // "light" or "default"
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const selectedOption = options.find((opt) => opt.value === value);
  const displayText = selectedOption ? selectedOption.label : placeholder;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSelect = (optionValue) => {
    onChange(optionValue);
    setIsOpen(false);
  };

  return (
    <div className="custom-dropdown-wrapper">
      {label && <label className="custom-dropdown-label">{label}</label>}

      <div
        className={`custom-dropdown ${variant} ${disabled ? 'disabled' : ''}`}
        ref={dropdownRef}
      >
        <button
          type="button"
          className="custom-dropdown-trigger"
          onClick={() => !disabled && setIsOpen((prev) => !prev)}
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-label={label || placeholder}
        >
          <span className={`custom-dropdown-text ${!selectedOption ? 'placeholder' : ''}`}>
            {displayText}
          </span>
          <svg
            className={`custom-dropdown-arrow ${isOpen ? 'open' : ''}`}
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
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
          <div className="custom-dropdown-menu" role="listbox">
            {options.map((option) => (
              <button
                type="button"
                role="option"
                aria-selected={value === option.value}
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
