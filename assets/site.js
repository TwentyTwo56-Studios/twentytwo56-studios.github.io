// Language only. Without this file every page and every link works the same.
(() => {
  const KEY = 'language', here = document.documentElement.lang, start = document.currentScript.hasAttribute('data-start');
  const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const wanted = () => {
    const own = read(); if (own) return own;
    for (const x of navigator.languages || [navigator.language]) { const c = (x || '').toLowerCase().split('-')[0]; if (c === 'no' || c === 'nn') return 'nb'; if (LANGS.includes(c)) return c; }
    return 'en';
  };
  // The film on an app page: shown once it really plays, paused by the button and while out of sight.
  const film = () => {
    const v = document.querySelector('.film'), b = document.querySelector('.hold'), calm = matchMedia('(prefers-reduced-motion:reduce)');
    if (!v) return; if (calm.matches || navigator.connection?.saveData) return v.remove();
    let off = false, seen = true; const go = () => { if (off || !seen || calm.matches) v.pause(); else v.play().catch(() => { /* not allowed: the picture stays */ }); };
    const label = () => { b.classList.toggle('off', off); b.setAttribute('aria-label', off ? b.dataset.play : b.dataset.pause); };
    const shown = () => { v.classList.remove('wait'); b.hidden = false; };
    if (v.paused || v.readyState < 3) { v.classList.add('wait'); v.addEventListener('playing', shown, { once: true }); } else shown();
    b.addEventListener('click', () => { off = !off; label(); go(); }); label(); calm.addEventListener('change', go);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); }).observe(v);
  };
  const LANGS = ['en', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'pl', 'sv', 'da', 'nb', 'fi', 'cs', 'el', 'ro'];
  const inside = document.referrer.startsWith(location.origin + '/');
  const want = wanted();
  // Only the start page forwards, and only for visitors who arrive from outside. Every other address stays where it is.
  if (start && !inside && want !== 'en' && LANGS.includes(want)) return location.replace(want + '/index.html' + location.hash);
  const ready = () => {
    film();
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
