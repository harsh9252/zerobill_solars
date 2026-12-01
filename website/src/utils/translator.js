// Translation utility using Google Translate API (Free Tier)
// This uses the public Google Translate API endpoint

const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

// Get cached translation
const getCachedTranslation = (text, targetLang) => {
  try {
    const cacheKey = `trans_${targetLang}_${text.substring(0, 50)}`;
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      const { translation, timestamp } = JSON.parse(cached);
      if (Date.now() - timestamp < CACHE_DURATION) {
        return translation;
      }
    }
  } catch (error) {
    console.error('Cache read error:', error);
  }
  return null;
};

// Set cached translation
const setCachedTranslation = (text, targetLang, translation) => {
  try {
    const cacheKey = `trans_${targetLang}_${text.substring(0, 50)}`;
    localStorage.setItem(
      cacheKey,
      JSON.stringify({
        translation,
        timestamp: Date.now(),
      })
    );
  } catch (error) {
    console.error('Cache write error:', error);
  }
};

// Translate text using Google Translate API
export const translateText = async (text, targetLang, sourceLang = 'en') => {
  // If target is English, return original text
  if (targetLang === 'en' || targetLang === sourceLang) {
    return text;
  }

  // Check cache first
  const cached = getCachedTranslation(text, targetLang);
  if (cached) {
    return cached;
  }

  try {
    // Using Google Translate's free API endpoint
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLang}&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    // Parse the response - Google's free API returns nested arrays
    let translatedText = '';
    if (data && data[0]) {
      translatedText = data[0].map(item => item[0]).join('');
    }
    
    // Cache the translation
    if (translatedText) {
      setCachedTranslation(text, targetLang, translatedText);
      return translatedText;
    }
    
    return text; // Return original if translation fails
  } catch (error) {
    console.error('Translation error:', error);
    return text; // Return original text on error
  }
};

// Translate all text nodes in a DOM element
export const translateElement = async (element, targetLang) => {
  if (!element || targetLang === 'en') {
    return;
  }

  const textNodes = [];
  const walker = document.createTreeWalker(
    element,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode: (node) => {
        // Skip notranslate elements
        if (node.parentElement && node.parentElement.closest('.notranslate')) {
          return NodeFilter.FILTER_REJECT;
        }
        
        // Only translate non-empty text nodes
        if (node.nodeValue && node.nodeValue.trim().length > 0) {
          // Skip script and style tags
          if (
            node.parentElement.tagName !== 'SCRIPT' &&
            node.parentElement.tagName !== 'STYLE' &&
            node.parentElement.tagName !== 'NOSCRIPT'
          ) {
            return NodeFilter.FILTER_ACCEPT;
          }
        }
        return NodeFilter.FILTER_REJECT;
      },
    }
  );

  let node;
  while ((node = walker.nextNode())) {
    textNodes.push(node);
  }

  // Store original text as data attribute for reverting
  for (const node of textNodes) {
    if (!node.parentElement.hasAttribute('data-original-text')) {
      node.parentElement.setAttribute('data-original-text', node.nodeValue);
    }
  }

  // Translate each text node
  const translations = await Promise.all(
    textNodes.map(async (node) => {
      // Always use the stored original text for translation
      const originalText = node.parentElement.getAttribute('data-original-text') || node.nodeValue;
      return translateText(originalText.trim(), targetLang);
    })
  );

  // Update text nodes with translations
  textNodes.forEach((node, index) => {
    if (translations[index]) {
      node.nodeValue = translations[index];
    }
  });
};

// Restore original text
export const restoreOriginalText = (element) => {
  const elements = element.querySelectorAll('[data-original-text]');
  elements.forEach((el) => {
    const originalText = el.getAttribute('data-original-text');
    if (originalText && el.firstChild && el.firstChild.nodeType === Node.TEXT_NODE) {
      el.firstChild.nodeValue = originalText;
    }
  });
};

// Batch translate multiple texts
export const batchTranslate = async (texts, targetLang) => {
  return Promise.all(texts.map(text => translateText(text, targetLang)));
};
