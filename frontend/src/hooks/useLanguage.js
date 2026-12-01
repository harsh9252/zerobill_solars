import { useContext } from 'react';
import { LanguageContext } from '../contexts/LanguageContext';

// Separate file — hook only, no JSX component → Vite HMR works correctly
export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
