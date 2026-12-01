import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import '../assets/css/TranslationLoader.css';

export default function TranslationLoader() {
  const { isTranslating } = useLanguage();

  if (!isTranslating) return null;

  return (
    <div className="translation-loader">
      <div className="translation-loader-content">
        <div className="translation-spinner"></div>
        <span>Translating...</span>
      </div>
    </div>
  );
}
