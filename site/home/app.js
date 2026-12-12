// Entry point. The story needs the evidence; if it cannot be loaded, say so instead of showing an empty page.
import { t, setLang, onLang, LANG } from './i18n.js';
import('./main.js').catch(error => {
  console.warn('evidence unavailable', error);
  const show = () => {
    document.documentElement.lang = LANG;
    document.title = t('doc.title');
    const pick = document.querySelector('#site-language'); if (pick) { pick.value = LANG; pick.setAttribute('aria-label', t('lang.aria')); }
    document.querySelector('#main').innerHTML = `<p class="ns" role="alert" id="evidence-error">${t('err.data')}</p>`;
  };
  show(); onLang(show);
  document.querySelector('#site-language')?.addEventListener('change', e => setLang(e.target.value));
});
