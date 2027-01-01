// Language only. Without this file every page and every link works the same.
(() => {
  const KEY = 'language', here = document.documentElement.lang, start = document.currentScript.hasAttribute('data-start');
  const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const wanted = () => {
    const own = read(); if (own) return own;
    for (const x of navigator.languages || [navigator.language]) { const c = match(x || ''); if (c) return c; }
    return 'en';
  };
  // The same rules as in the game: older codes, two kinds of Portuguese, Spanish and Chinese.
  const OLD = { no: 'nb', nn: 'nb', iw: 'he', in: 'id', tl: 'fil', mo: 'ro', sh: 'sr', prs: 'fa' };
  const match = (tag) => {
    const [first, ...rest] = tag.toLowerCase().split(/[-_]/), c = OLD[first] || first;
    const region = (rest.find((x) => /^([a-z]{2}|\d{3})$/.test(x)) || '').toUpperCase(), has = (list) => list.split(' ').includes(region);
    if (c === 'zh' || c === 'yue') return rest.includes('hant') || (!rest.includes('hans') && (has('TW HK MO') || (c === 'yue' && region !== 'CN'))) ? 'zh-Hant' : 'zh-Hans';
    if (c === 'pt') return has('PT AO MZ CV GW ST TL CH LU MO') ? 'pt' : 'pt-BR';
    if (c === 'es') return !region || has('ES EA IC GQ PH') ? 'es' : 'es-419';
    return LANGS.includes(c) ? c : '';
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
  const LANGS = ['en', 'de', 'fr', 'es', 'es-419', 'it', 'pt', 'pt-BR', 'nl', 'pl', 'cs', 'sk', 'hu', 'ro', 'bg', 'hr', 'sr', 'sl', 'el', 'da', 'sv', 'nb', 'fi', 'et', 'lv', 'lt', 'tr', 'uk', 'ru', 'ar', 'he', 'fa', 'hi', 'bn', 'ur', 'th', 'vi', 'id', 'ms', 'fil', 'ja', 'ko', 'zh-Hans', 'zh-Hant'];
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
