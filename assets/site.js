// Language only. Without this file every page and every link works the same.
(() => {
  const KEY = 'language', here = document.documentElement.lang, start = document.currentScript.hasAttribute('data-start');
  const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const wanted = () => {
    const own = read(); if (own) return own;
    for (const x of navigator.languages || [navigator.language]) { const c = (x || '').toLowerCase().split('-')[0]; if (c === 'no' || c === 'nn') return 'nb'; if (LANGS.includes(c)) return c; }
    return 'en';
  };
  const LANGS = ['en', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'pl', 'sv', 'da', 'nb', 'fi', 'cs', 'el', 'ro'];
  const inside = document.referrer.startsWith(location.origin + '/');
  const want = wanted();
  // Only the start page forwards, and only for visitors who arrive from outside. Every other address stays where it is.
  if (start && !inside && want !== 'en' && LANGS.includes(want)) return location.replace(want + '/index.html' + location.hash);
  const ready = () => {
    const box = document.querySelector('.langs'), links = [...document.querySelectorAll('[data-lang]')];
    for (const a of links) a.addEventListener('click', () => { try { localStorage.setItem(KEY, a.dataset.lang); } catch { /* the choice then holds for this page */ } });
    if (!box) return;
    document.addEventListener('click', (e) => { if (!box.contains(e.target)) box.open = false; });
    box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { box.open = false; box.querySelector('summary').focus(); } });
    const a = !read() && want !== here && !inside && links.find((x) => x.dataset.lang === want);
    if (a) { const n = a.cloneNode(false); n.textContent = a.dataset.offer; n.className = 'offer'; n.addEventListener('click', () => { try { localStorage.setItem(KEY, want); } catch { /* as above */ } }); document.querySelector('.top').after(n); }
  };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', ready) : ready();
})();
