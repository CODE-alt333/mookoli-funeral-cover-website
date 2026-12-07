const HTML_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch]);
}

export function sanitizeUrl(value, { allowRelative = false } = {}) {
  const raw = String(value ?? '').trim();
  if (!raw || /[\u0000-\u001F\u007F]/.test(raw)) {
    return '';
  }

  if (allowRelative && !raw.startsWith('//') && !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw)) {
    const cleaned = raw.replace(/\\/g, '/');
    if (cleaned.split('/').includes('..')) {
      return '';
    }
    return cleaned;
  }

  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:') {
      return parsed.href;
    }
  } catch {
    return '';
  }

  return '';
}

export function sanitizeTel(value) {
  const raw = String(value ?? '').trim();
  if (!/^[+\d][\d\s().-]{2,24}$/.test(raw)) {
    return '';
  }
  return raw.replace(/[^\d+]/g, '');
}

export function sanitizeAssetSlug(value) {
  const raw = String(value ?? '').trim();
  return /^[a-z0-9][a-z0-9_-]*$/i.test(raw) ? raw : '';
}

export function sanitizeObjectPosition(value) {
  const raw = String(value ?? '').trim();
  if (!raw || raw.length > 40) {
    return 'center';
  }
  return /^(?:left|right|top|bottom|center|-?\d+(?:\.\d+)?(?:%|px|rem|em))(?:\s+(?:left|right|top|bottom|center|-?\d+(?:\.\d+)?(?:%|px|rem|em)))?$/i.test(
    raw
  )
    ? raw
    : 'center';
}

export function escapeSelectorValue(value) {
  const raw = String(value ?? '');
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(raw);
  }
  return raw.replace(/[^a-zA-Z0-9_-]/g, '\\$&');
}
