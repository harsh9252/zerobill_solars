import { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { translateText } from '../utils/translator';

export const useTranslation = (originalText) => {
  const { currentLanguage } = useLanguage();
  const [translatedText, setTranslatedText] = useState(originalText);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!originalText) return;

    const translate = async () => {
      if (currentLanguage === 'en') {
        setTranslatedText(originalText);
        return;
      }

      setIsLoading(true);
      try {
        const result = await translateText(originalText, currentLanguage);
        setTranslatedText(result);
      } catch (error) {
        console.error('Translation error:', error);
        setTranslatedText(originalText);
      } finally {
        setIsLoading(false);
      }
    };

    translate();
  }, [originalText, currentLanguage]);

  return { text: translatedText, isLoading };
};

// Hook for translating multiple texts
export const useTranslations = (textsObject) => {
  const { currentLanguage } = useLanguage();
  const [translations, setTranslations] = useState(textsObject);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!textsObject || currentLanguage === 'en') {
      setTranslations(textsObject);
      return;
    }

    const translateAll = async () => {
      setIsLoading(true);
      try {
        const translatedObj = {};
        const keys = Object.keys(textsObject);
        
        for (const key of keys) {
          const originalValue = textsObject[key];
          if (typeof originalValue === 'string') {
            translatedObj[key] = await translateText(originalValue, currentLanguage);
          } else {
            translatedObj[key] = originalValue;
          }
        }
        
        setTranslations(translatedObj);
      } catch (error) {
        console.error('Translation error:', error);
        setTranslations(textsObject);
      } finally {
        setIsLoading(false);
      }
    };

    translateAll();
  }, [textsObject, currentLanguage]);

  return { translations, isLoading };
};
