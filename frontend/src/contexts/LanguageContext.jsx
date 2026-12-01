import React, { createContext, useState, useEffect } from 'react';

// Named export so useLanguage.js can import it
export const LanguageContext = createContext();

const RTL_LANGUAGES = ['ar', 'ur', 'fa', 'he', 'ps', 'sd', 'ug', 'yi', 'ckb', 'dv'];

// Only ONE component exported from this file → Vite HMR works correctly
export const LanguageProvider = ({ children }) => {
  const [currentLanguage, setCurrentLanguage] = useState(
    () => localStorage.getItem('selectedLanguage') || 'en'
  );
  const [isTranslating, setIsTranslating] = useState(false);

  useEffect(() => {
    document.documentElement.lang = currentLanguage;
    document.documentElement.dir = RTL_LANGUAGES.includes(currentLanguage) ? 'rtl' : 'ltr';
  }, [currentLanguage]);

  const changeLanguage = (languageCode) => {
    setCurrentLanguage(languageCode);
    localStorage.setItem('selectedLanguage', languageCode);
  };

  return (
    <LanguageContext.Provider
      value={{
        currentLanguage,
        changeLanguage,
        isTranslating,
        setIsTranslating,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export default LanguageProvider;
