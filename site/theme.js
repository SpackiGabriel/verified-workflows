/* Theme controller shared by the home page and the investigation. Loaded as a module after the synchronous head
   bootstrap, which has already resolved ?theme=, the stored choice or the system preference. Never owns i18n. */
const root = document.documentElement;
const storageKey = 'once-maybe-theme';
const system = matchMedia('(prefers-color-scheme: dark)');
const valid = value => value === 'light' || value === 'dark';
let transient = null;
let button;

function storedTheme() {
  try {
    const value = localStorage.getItem(storageKey);
    return valid(value) ? value : null;
  } catch { return null; }
}

function currentTheme() {
  const value = new URL(location.href).searchParams.get('theme');
  return valid(value) ? value : transient ?? storedTheme() ?? (system.matches ? 'dark' : 'light');
}

function syncToggle() {
  const slot = document.querySelector('[data-theme-slot]');
  if (!slot) return;
  if (!button) {
    button = document.createElement('button');
    button.type = 'button';
    button.className = 'theme-toggle';
    button.addEventListener('click', toggleTheme);
  }
  if (button.parentElement !== slot) slot.append(button);
  const pt = /^pt(?:-|$)/i.test(root.lang);
  const target = root.dataset.theme === 'dark' ? 'light' : 'dark';
  const label = target === 'light' ? (pt ? 'Claro' : 'Light') : (pt ? 'Escuro' : 'Dark');
  const action = pt ? 'Alternar para o tema ' + label.toLowerCase() : 'Switch to ' + target + ' theme';
  button.setAttribute('aria-label', action);
  button.title = action;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '18'); svg.setAttribute('height', '18');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.7');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  path.setAttribute('d', target === 'light'
    ? 'M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42m0-14.14-1.42 1.42m-11.3 11.3-1.42 1.42M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0Z'
    : 'M20.8 14.1A8.8 8.8 0 0 1 9.9 3.2a9 9 0 1 0 10.9 10.9Z');
  svg.append(path);
  const text = document.createElement('span');
  text.textContent = label;
  button.replaceChildren(svg, text);
}

function applyTheme() {
  const resolved = currentTheme();
  if (root.dataset.theme !== resolved) root.dataset.theme = resolved;
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) meta.content = resolved;
  syncToggle();
}

function toggleTheme() {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  const url = new URL(location.href);
  url.searchParams.set('theme', next);
  try { history.replaceState(history.state, '', url); } catch { /* visual preference still works */ }
  try { localStorage.setItem(storageKey, next); } catch { /* private browsing may block storage */ }
  transient = next;
  applyTheme();
  document.dispatchEvent(new Event('site:themechange'));
}

system.addEventListener('change', applyTheme);
window.addEventListener('popstate', () => { transient = null; applyTheme(); });
window.addEventListener('storage', event => {
  if (event.key === storageKey || event.key === null) {
    transient = null;
    applyTheme();
  }
});
new MutationObserver(applyTheme).observe(root, {attributes:true, attributeFilter:['lang']});
applyTheme();
