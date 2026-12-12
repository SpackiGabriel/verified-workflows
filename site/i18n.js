import { copy } from './i18n-pt.js';
import { evidenceCopy } from './i18n-evidence.js';

const supported = new Set(['en', 'pt-BR']);
const storageKey = 'once-maybe.lang';
const root = document.documentElement;
function preferredLanguage() {
  const explicit = new URL(location.href).searchParams.get('lang');
  if (supported.has(explicit)) return explicit;
  try {
    const saved = localStorage.getItem(storageKey);
    if (supported.has(saved)) return saved;
  } catch { /* storage can be unavailable */ }
  return /^pt(?:-|$)/i.test(navigator.language || '') ? 'pt-BR' : 'en';
}
let language = preferredLanguage();
export const getLanguage = () => language;
export function t(key, values = {}) {
  const message = language === 'pt-BR' && Object.hasOwn(copy,key) ? copy[key] : key;
  return message.replace(/\{(\w+)\}/g, (match, name) => values[name] === undefined ? match : String(values[name]));
}
export const evidenceText = value => language === 'pt-BR' ? (Object.hasOwn(evidenceCopy,value) ? evidenceCopy[value] : t('Original: {value}',{value})) : value;
// Identifiers, JSON state values and raw code are never passed through this mapping.
export const hasEvidenceTranslation = value => Object.hasOwn(evidenceCopy, value);
export function usd(value) {
  return new Intl.NumberFormat(language === 'pt-BR' ? 'pt-BR' : 'en-US', {
    style: 'currency', currency: 'USD', currencyDisplay:'narrowSymbol', maximumFractionDigits: 0
  }).format(value);
}

const originalLinks = new WeakMap();
export function syncLinks(scope = document) {
  for (const link of scope.querySelectorAll('a[href]')) {
    const original = originalLinks.get(link) ?? link.getAttribute('href');
    originalLinks.set(link, original);
    if (original.startsWith('#') || link.hasAttribute('download')) continue;
    const target = new URL(original, location.href);
    if (target.origin !== location.origin || !/^(https?:)$/.test(target.protocol)) continue;
    const current = new URL(location.href);
    const overrides = new Set(target.searchParams.keys());
    for (const [key,value] of current.searchParams) {
      if (!overrides.has(key)) target.searchParams.append(key, value);
    }
    target.searchParams.set('lang', language);
    link.href = target.href;
  }
}

const bindings = [];
let picker;
function collectStatic() {
  const excluded = 'script, style, code, pre, noscript, [lang]:not(html), [data-i18n-ignore], #why-built-this';
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node; (node = walker.nextNode());) {
    const key = node.data.trim();
    if (!key || node.parentElement?.closest(excluded)) continue;
    if (Object.hasOwn(copy,key)) {
      const before = node.data.match(/^\s*/)[0], after = node.data.match(/\s*$/)[0];
      bindings.push(() => { node.data = before + t(key) + after; });
    }
  }
  for (const node of document.querySelectorAll('[aria-label], [title], meta[name="description"]')) {
    if (node.closest(excluded)) continue;
    for (const attr of ['aria-label','title','content']) {
      const key = node.getAttribute(attr);
      if (key && Object.hasOwn(copy,key)) bindings.push(() => node.setAttribute(attr,t(key)));
    }
  }
  const title = document.title;
  bindings.push(() => { document.title = t(title); });
}
function applyLanguage() {
  root.lang = language;
  root.dataset.layoutLang = language;
  bindings.forEach(update => update());
  if (picker) {
    picker.value = language;
    picker.setAttribute('aria-label', t('Language'));
  }
  syncLinks();
  document.dispatchEvent(new CustomEvent('site:languagechange', {detail: {language}}));
}
export function setLanguage(next) {
  if (!supported.has(next)) return;
  language = next;
  try { localStorage.setItem(storageKey,next); } catch {}
  const url = new URL(location.href);
  url.searchParams.set('lang',next);
  history.replaceState(history.state,'',url);
  applyLanguage();
}
export function initializeI18n() {
  if (picker) return;
  collectStatic();
  picker = document.createElement('select');
  picker.id = 'site-language';
  picker.className = 'language-picker';
  for (const [value,label] of [['en','English'],['pt-BR','Português (BR)']]) {
    const option = new Option(label,value);
    option.lang = value;
    picker.add(option);
  }
  const nav = document.querySelector('header nav');
  if (nav) nav.insertBefore(picker, nav.querySelector('[data-theme-slot]'));
  else document.querySelector('header')?.append(picker);
  picker.addEventListener('change', () => setLanguage(picker.value));
  // In-place language changes keep selection, replay cursor, fragment and focus.
  window.addEventListener('popstate', () => { language = preferredLanguage(); applyLanguage(); });
  document.addEventListener('site:themechange', () => syncLinks());
  // Update links added by dynamic views and links whose theme query changed in place.
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (link) syncLinks(link.parentElement);
  }, {capture:true});
  applyLanguage();
}
initializeI18n();
