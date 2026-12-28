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
  searchable = false,
  searchPlaceholder = 'Search...',
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);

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

  useEffect(() => {
    if (isOpen && searchable) {
      searchInputRef.current?.focus();
    } else if (!isOpen) {
      setSearchTerm('');
    }
  }, [isOpen, searchable]);

  const handleSelect = (optionValue) => {
    onChange(optionValue);
    setIsOpen(false);
    setSearchTerm('');
  };

  const filteredOptions = searchable && searchTerm.trim()
    ? options.filter((opt) =>
        opt.label.toLowerCase().includes(searchTerm.trim().toLowerCase())
      )
    : options;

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
            {searchable && (
              <div className="custom-dropdown-search-wrapper">
                <input
                  ref={searchInputRef}
                  type="text"
                  className="custom-dropdown-search-input"
                  placeholder={searchPlaceholder}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
            )}
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => (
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
              ))
            ) : (
              <div className="custom-dropdown-empty">No results found</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
