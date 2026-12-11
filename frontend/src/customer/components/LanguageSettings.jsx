import React, { useState } from 'react';
import '../styles/LanguageSettings.css';
import '../styles/Responsive.css';
import '../styles/CustomerTheme.css';
import { useLanguage, languages } from '../../contexts/LanguageContext';
import { setLanguage as setLanguageApi } from '../../api/customer.js';

export default function LanguageSettings({ onBack }) {
  const { currentLanguage, changeLanguage, isTranslating } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLanguageChange = async (code) => {
    try {
      setLoading(true);
      setError('');
      await setLanguageApi(code);
      changeLanguage(code);
    } catch (err) {
      setError(err.message || 'Failed to change language');
      setLoading(false);
    }
  };

  const handleContinue = () => {
    // Radio select karte hi language apply ho chuki hai, to bas wapas jao
    if (onBack) onBack();
  };

  return (
    <div className="language-settings-container notranslate">
      {/* Header with Back Button */}
      <div className="language-header">
        <button className="language-back-btn" onClick={onBack}>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <h1 className="language-title">Language</h1>
      </div>

      {error && <div className="error-message" style={{ color: '#d32f2f', margin: '1rem 0' }}>{error}</div>}

      {/* Languages List */}
      <div className="languages-list">
        {languages.map((language) => (
          <label key={language.code} className="language-option">
            <div className="language-info">
              <span className="language-name">{language.name}</span>
              <span className="language-native">{language.nativeName}</span>
            </div>
            <input
              type="radio"
              name="language"
              value={language.code}
              checked={currentLanguage === language.code}
              disabled={isTranslating || loading}
              onChange={() => handleLanguageChange(language.code)}
              className="language-radio"
            />
            <span className={`radio-custom ${currentLanguage === language.code ? 'checked' : ''}`}></span>
          </label>
        ))}
      </div>

      {/* Continue Button */}
      <button className="language-continue-btn" onClick={handleContinue} disabled={loading}>
        {loading ? 'Saving...' : 'Continue'}
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>
    </div>
  );
}