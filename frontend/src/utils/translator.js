// Translation utility (Google Translate free endpoint)
// Cached text synchronously apply hota hai (flash nahi), naya text async.

const CACHE_PREFIX = 'trans_v2_';
const CACHE_DURATION = 7 * 24 * 60 * 60 * 1000; // 7 days
const MAX_CONCURRENT = 10;
const ATTRS = ['placeholder'];

const memoryCache = new Map();     // `${lang}|${text}` -> translation
const inflight = new Map();
const textRecords = new WeakMap(); // textNode -> { orig, translated, lang }
const attrRecords = new WeakMap(); // element -> { [attr]: { orig, translated, lang } }
let runId = 0;

const hash = (s) => {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h) ^ s.charCodeAt(i);
  return (h >>> 0).toString(36) + s.length;
};

const cacheKey = (text, lang) => `${CACHE_PREFIX}${lang}_${hash(text)}`;

const readCache = (text, lang) => {
  try {
    const raw = localStorage.getItem(cacheKey(text, lang));
    if (!raw) return null;
    const { translation, timestamp } = JSON.parse(raw);
    return Date.now() - timestamp < CACHE_DURATION ? translation : null;
  } catch {
    return null;
  }
};

const writeCache = (text, lang, translation) => {
  try {
    localStorage.setItem(cacheKey(text, lang), JSON.stringify({ translation, timestamp: Date.now() }));
  } catch {
    /* storage full: ignore */
  }
};

// Synchronous lookup (memory, phir localStorage)
const lookupCached = (text, lang) => {
  const key = `${lang}|${text}`;
  if (memoryCache.has(key)) return memoryCache.get(key);
  const cached = readCache(text, lang);
  if (cached) {
    memoryCache.set(key, cached);
    return cached;
  }
  return null;
};

const hasLetters = (s) => /\p{L}/u.test(s);

export const translateText = async (text, targetLang, sourceLang = 'en') => {
  if (!text || targetLang === 'en' || targetLang === sourceLang) return text;

  const hit = lookupCached(text, targetLang);
  if (hit) return hit;

  const key = `${targetLang}|${text}`;
  if (inflight.has(key)) return inflight.get(key);

  const request = (async () => {
    try {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLang}&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
      const response = await fetch(url);
      if (!response.ok) return text;
      const data = await response.json();
      const translated = data && data[0] ? data[0].map((item) => item[0]).join('') : '';
      if (translated) {
        memoryCache.set(key, translated);
        writeCache(text, targetLang, translated);
        return translated;
      }
      return text;
    } catch (error) {
      console.error('Translation error:', error);
      return text;
    } finally {
      inflight.delete(key);
    }
  })();

  inflight.set(key, request);
  return request;
};

const runPool = async (items, worker, limit = MAX_CONCURRENT) => {
  let i = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const item = items[i++];
      await worker(item);
    }
  });
  await Promise.all(runners);
};

const isSkipped = (el) =>
  !el ||
  !!el.closest('.notranslate') ||
  ['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA'].includes(el.tagName);

const getTextNodes = (element) => {
  const nodes = [];
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) nodes.push(node);
  return nodes;
};

// Jin text nodes / placeholders ko translate karna baaki hai unki list
const collectJobs = (element, targetLang) => {
  const jobs = [];

  for (const node of getTextNodes(element)) {
    const current = node.nodeValue;
    if (!current || !current.trim() || !hasLetters(current) || isSkipped(node.parentElement)) continue;

    const rec = textRecords.get(node);
    let orig;
    if (rec && current === rec.translated) {
      if (rec.lang === targetLang) continue;
      orig = rec.orig;
    } else {
      orig = current;
    }

    jobs.push({
      orig,
      apply: (value) => {
        if (node.nodeValue !== current) return;
        node.nodeValue = value;
        textRecords.set(node, { orig, translated: value, lang: targetLang });
      },
    });
  }

  element.querySelectorAll(ATTRS.map((a) => `[${a}]`).join(',')).forEach((el) => {
    if (isSkipped(el)) return;
    const recs = attrRecords.get(el) || {};
    ATTRS.forEach((attr) => {
      const current = el.getAttribute(attr);
      if (!current || !current.trim() || !hasLetters(current)) return;
      const rec = recs[attr];
      let orig;
      if (rec && current === rec.translated) {
        if (rec.lang === targetLang) return;
        orig = rec.orig;
      } else {
        orig = current;
      }
      jobs.push({
        orig,
        apply: (value) => {
          if (el.getAttribute(attr) !== current) return;
          el.setAttribute(attr, value);
          attrRecords.set(el, {
            ...(attrRecords.get(el) || {}),
            [attr]: { orig, translated: value, lang: targetLang },
          });
        },
      });
    });
  });

  return jobs;
};

const applyValue = (job, translated) => {
  const core = job.orig.trim();
  const lead = job.orig.match(/^\s*/)[0];
  const trail = job.orig.match(/\s*$/)[0];
  job.apply(`${lead}${translated || core}${trail}`);
};

// SYNC: sirf cached translations turant lagao. Return = kitne texts abhi baaki hain (network chahiye)
export const translateElementSync = (element, targetLang) => {
  if (!element) return 0;
  if (targetLang === 'en') {
    restoreOriginalText(element);
    return 0;
  }
  let pending = 0;
  for (const job of collectJobs(element, targetLang)) {
    const hit = lookupCached(job.orig.trim(), targetLang);
    if (hit) applyValue(job, hit);
    else pending++;
  }
  return pending;
};

// ASYNC: pehle cached sync lagao, phir baaki network se
export const translateElement = async (element, targetLang) => {
  if (!element) return;
  if (targetLang === 'en') {
    restoreOriginalText(element);
    return;
  }

  translateElementSync(element, targetLang);

  const id = ++runId;
  const jobs = collectJobs(element, targetLang);
  if (!jobs.length) return;

  const uniqueCores = [...new Set(jobs.map((j) => j.orig.trim()))];
  const results = new Map();
  await runPool(uniqueCores, async (core) => {
    results.set(core, await translateText(core, targetLang));
  });

  if (id !== runId) return; // naya translate / restore shuru ho gaya

  jobs.forEach((job) => applyValue(job, results.get(job.orig.trim())));
};

export const restoreOriginalText = (element) => {
  if (!element) return;
  runId++;

  getTextNodes(element).forEach((node) => {
    const rec = textRecords.get(node);
    if (rec && node.nodeValue === rec.translated) node.nodeValue = rec.orig;
    textRecords.delete(node);
  });

  element.querySelectorAll(ATTRS.map((a) => `[${a}]`).join(',')).forEach((el) => {
    const recs = attrRecords.get(el);
    if (!recs) return;
    ATTRS.forEach((attr) => {
      const rec = recs[attr];
      if (rec && el.getAttribute(attr) === rec.translated) el.setAttribute(attr, rec.orig);
    });
    attrRecords.delete(el);
  });
};

export const batchTranslate = async (texts, targetLang) => {
  const out = new Array(texts.length);
  await runPool(
    texts.map((t, i) => [t, i]),
    async ([t, i]) => {
      out[i] = await translateText(t, targetLang);
    }
  );
  return out;
};