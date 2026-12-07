import { CONFIG } from './config.js';

const dictionaries = {};
const listeners = new Set();
let currentLang = CONFIG.defaultLang;

function readInitialLanguage() {
  try {
    const params = new URLSearchParams(window.location.search);
    const paramLang = params.get('lang');
    if (paramLang && CONFIG.supportedLangs.includes(paramLang)) {
      return paramLang;
    }
  } catch {
    // Ignore URL parsing issues
  }

  try {
    const saved = window.localStorage.getItem(CONFIG.storageKey);
    if (saved && CONFIG.supportedLangs.includes(saved)) {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }

  return CONFIG.defaultLang;
}

async function loadDictionary(lang) {
  if (dictionaries[lang]) {
    return dictionaries[lang];
  }
  const response = await fetch(`assets/i18n/${lang}.json`);
  if (!response.ok) {
    throw new Error(`Failed to load language file: ${lang}`);
  }
  const data = await response.json();
  dictionaries[lang] = data;
  return data;
}

export function t(key) {
  const dict = dictionaries[currentLang] || dictionaries[CONFIG.defaultLang] || {};
  return dict[key] ?? key;
}

export function getCurrentLanguage() {
  return currentLang;
}

export function onLanguageChange(callback) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

export async function setLanguage(lang, { persist = true } = {}) {
  const targetLang = CONFIG.supportedLangs.includes(lang) ? lang : CONFIG.defaultLang;
  const dict = await loadDictionary(targetLang);
  currentLang = targetLang;

  document.documentElement.lang = targetLang;

  const titleKey = document.body?.getAttribute('data-meta-title') || 'meta_title';
  const descKey = document.body?.getAttribute('data-meta-desc') || 'meta_description';

  if (dict[titleKey]) {
    document.title = dict[titleKey];
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', dict[titleKey]);
    document.querySelector('meta[name="twitter:title"]')?.setAttribute('content', dict[titleKey]);
  }

  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc && dict[descKey]) {
    metaDesc.setAttribute('content', dict[descKey]);
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', dict[descKey]);
    document.querySelector('meta[name="twitter:description"]')?.setAttribute('content', dict[descKey]);
  }

  const ogLocale = document.querySelector('meta[property="og:locale"]');
  if (ogLocale) {
    ogLocale.setAttribute('content', targetLang === 'st' ? 'st_LS' : 'en_LS');
  }

  if (window.location.origin && window.location.origin !== 'null') {
    const cleanPath = window.location.pathname.replace(/\/index\.html$/, '/').replace(/\.html$/, '') || '/';
    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl && canonicalEl.getAttribute('href')?.startsWith('/')) {
      canonicalEl.setAttribute('href', `${window.location.origin}${cleanPath}`);
    }
    const ogUrlEl = document.querySelector('meta[property="og:url"]');
    if (ogUrlEl && ogUrlEl.getAttribute('content')?.startsWith('/')) {
      ogUrlEl.setAttribute('content', `${window.location.origin}${cleanPath}`);
    }
  }

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key && dict[key] !== undefined) {
      el.textContent = dict[key];
    }
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (key && dict[key] !== undefined) {
      el.setAttribute('placeholder', dict[key]);
    }
  });

  document.querySelectorAll('[data-i18n-alt]').forEach((el) => {
    const key = el.getAttribute('data-i18n-alt');
    if (key && dict[key] !== undefined) {
      el.setAttribute('alt', dict[key]);
    }
  });

  document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    const key = el.getAttribute('data-i18n-aria');
    if (key && dict[key] !== undefined) {
      el.setAttribute('aria-label', dict[key]);
    }
  });

  document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
    const isActive = btn.getAttribute('data-lang-btn') === targetLang;
    btn.classList.toggle('is-active', isActive);
    btn.setAttribute('aria-pressed', String(isActive));
  });

  const encodedGreeting = encodeURIComponent(dict.whatsapp_prefill || '');
  document.querySelectorAll('[data-wa-link]').forEach((link) => {
    link.setAttribute(
      'href',
      encodedGreeting ? `${CONFIG.whatsappBaseUrl}?text=${encodedGreeting}` : CONFIG.whatsappBaseUrl
    );
  });

  if (persist) {
    try {
      window.localStorage.setItem(CONFIG.storageKey, targetLang);
    } catch {
      // Ignore storage failures
    }
  }

  listeners.forEach((cb) => cb(targetLang, dict));
}

export async function initI18n() {
  const initialLang = readInitialLanguage();

  // Preload default English as fallback, then apply selected language
  await loadDictionary(CONFIG.defaultLang);
  await setLanguage(initialLang, { persist: false });

  document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextLang = btn.getAttribute('data-lang-btn');
      if (nextLang && nextLang !== currentLang) {
        setLanguage(nextLang);
      }
    });
  });
}
