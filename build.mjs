// Builds the whole site into the repository root: node build.mjs
// No dependencies. Every page is finished HTML; nothing a visitor needs depends on JavaScript.
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { mark } from './src/mark.mjs';

const root = process.env.OUT || '.';
const json = (p) => JSON.parse(readFileSync(p, 'utf8'));
const C = json('src/config.json'), S = C.studio, L = C.languages;
const T = Object.fromEntries(L.map((l) => [l, json(`src/i18n/${l}.json`)]));
// {name} in an app's texts stands for a label the reader sees in the app or in iOS: src/apps/<app>/labels.json.
const filled = (x, labels) => (typeof x === 'string' ? x.replace(/\{(\w+)\}/g, (_, k) => { if (!labels[k]) throw new Error('unknown label ' + k); return labels[k]; }) : Array.isArray(x) ? x.map((y) => filled(y, labels)) : typeof x !== 'object' ? x : Object.fromEntries(Object.entries(x).map(([k, y]) => [k, filled(y, labels)])));
const apps = C.apps.map((id) => { const labels = json(`src/apps/${id}/labels.json`); return { ...json(`src/apps/${id}/app.json`), t: Object.fromEntries(L.map((l) => [l, filled(json(`src/apps/${id}/i18n/${l}.json`), labels[l])])) }; }).filter((a) => a.published);
const hash = (p) => createHash('sha256').update(readFileSync(p)).digest('hex').slice(0, 8);
const V = { css: hash('assets/site.css'), js: hash('assets/site.js') };

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dir = (l) => (l === 'en' ? '' : l + '/');
const url = (l, path) => `${C.origin}/${dir(l)}${path.replace(/(^|\/)index\.html$/, '$1')}`;
const RTL = ['ar', 'he', 'fa', 'ur'], CYRILLIC = ['bg', 'sr', 'uk', 'ru'];
const script = (l) => (l === 'el' ? 'greek' : CYRILLIC.includes(l) ? 'cyrillic' : 'latin');
const locale = (l) => ({ en: 'en-GB', pt: 'pt-PT' }[l] || l);
// Everywhere the Gregorian calendar and the digits used in the rest of the texts.
const date = (l, iso) => new Intl.DateTimeFormat(locale(l) + '-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));
const country = (l) => new Intl.DisplayNames([locale(l)], { type: 'region' }).of(S.country);

function page(l, path, { title, description, body, cls = '', image, extra = '', scripts = true, index = true }) {
  const t = T[l], depth = (dir(l) + path).split('/').length - 1, up = '../'.repeat(depth) || './';
  const to = (p, lang = l) => up + dir(lang) + p;                       // link inside the site, always relative
  const ctx = { l, t, to, up };
  const others = L.map((o) => `<li><a href="${to(path, o)}" lang="${o}" hreflang="${o}" data-lang="${o}" data-offer="${esc(T[o].ui.offer)}"${o === l ? ' aria-current="true"' : ''}><bdi>${T[o].name}</bdi></a></li>`).join('');
  const html = `<!doctype html>
<html lang="${l}"${RTL.includes(l) ? ' dir="rtl"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self'; style-src 'self'; font-src 'self'; media-src 'self'; script-src 'self'; base-uri 'none'; form-action 'none'">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${index ? `<link rel="canonical" href="${url(l, path)}">
${L.map((o) => `<link rel="alternate" hreflang="${o}" href="${url(o, path)}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${url('en', path)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${S.name}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url(l, path)}">
<meta property="og:image" content="${C.origin}/${image || `${apps[0].assets}/share.jpg`}">
<meta name="twitter:card" content="summary_large_image">` : '<meta name="robots" content="noindex">'}
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="theme-color" content="#26292c">
<link rel="icon" href="${up}assets/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${up}assets/touch-icon.png">
<link rel="preload" href="${up}assets/fonts/geologica-${script(l)}-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${up}assets/site.css?v=${V.css}">
${scripts ? `<script src="${up}assets/site.js?v=${V.js}"${path === 'index.html' && l === 'en' ? ' data-start' : ' defer'}></script>\n` : ''}${extra}</head>
<body class="${cls}">
<a class="skip" href="#main">${t.ui.skip}</a>
<header class="top">
<a class="brand" href="${to('index.html')}" aria-label="${S.name}">${mark('mark small')}<span>Studios</span></a>
<nav aria-label="${t.ui.home}"><a href="${to('index.html')}#apps">${t.ui.apps}</a><a href="${to('index.html')}#contact">${t.ui.contact}</a></nav>
<details class="langs"><summary><span class="vh">${t.ui.language}: </span><span class="long">${t.name}</span><span class="code" aria-hidden="true">${l.split('-')[0]}</span></summary><ul>${others}</ul></details>
</header>
<main id="main">
${body(ctx)}
</main>
<footer class="foot">
<p><bdi dir="ltr">© ${C.legalDate.slice(0, 4)} ${S.name}</bdi></p>
<nav aria-label="${t.ui.footer}"><a href="${to('imprint.html')}">${t.ui.imprint}</a><a href="${to('privacy.html')}">${t.ui.sitePrivacy}</a><a href="mailto:${S.email}">${S.email}</a></nav>
</footer>
</body>
</html>
`;
  const file = join(root, dir(l), path);
  mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, html);
}

/* ---- parts ---- */
// References such as 6(1)(f) keep their order in texts that run from right to left.
const rich = (s, links) => esc(s).replace(/(?<=[\u0590-\u06ff]\s)\d+\(\d\)(?:\([a-f]\))?/g, '<bdi dir="ltr">$&</bdi>').replace(/\[([^\]]+)\]\((\w+)\)/g, (_, text, key) => { const h = links[key]; if (!h) throw new Error('unknown link ' + key); return `<a href="${h}">${text}</a>`; });
const address = (l) => `<address>${[S.owner, S.name, ...S.address, country(l)].map((x) => (RTL.includes(l) ? `<bdi>${esc(x)}</bdi>` : esc(x))).join('<br>')}</address>`;
const reach = (l) => { const t = T[l].imprint; return `<dl class="reach"><div><dt>${t.email}</dt><dd><a href="mailto:${S.email}">${S.email}</a></dd></div>${S.phone ? `<div><dt>${t.phone}</dt><dd><a href="tel:${S.phone.replace(/\s/g, '')}"><bdi dir="ltr">${S.phone}</bdi></a></dd></div>` : ''}</dl>`; };
const paras = (l, list, links) => list.map((p) => (Array.isArray(p) ? `<ul>${p.map((x) => `<li>${rich(x, links)}</li>`).join('')}</ul>` : p === '{controller}' ? address(l) + reach(l) : `<p>${rich(p, links)}</p>`)).join('\n');
const section = (l, s, links, cls = '') => `<section${cls ? ` class="${cls}"` : ''}><h2>${esc(s.h)}</h2>\n${paras(l, s.p, links)}</section>`;
const scene = (up, a, name, alt, eager) => `<picture><source media="(max-width:700px)" srcset="${up}${a.assets}/scene-${name}-tall.webp" width="900" height="1000"><img src="${up}${a.assets}/scene-${name}-2000.webp" srcset="${up}${a.assets}/scene-${name}-1000.webp 1000w, ${up}${a.assets}/scene-${name}-2000.webp 2000w" sizes="100vw" width="2000" height="1125" alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}></picture>`;
// The film lies over the picture. With reduced motion no source matches: nothing is loaded and the picture stays.
const film = (l, up, a) => { if (!a.heroVideo) return ''; const src = (cut, media) => { const f = `${a.assets}/${a.heroVideo}-${cut}.mp4`; return `<source src="${up}${f}?v=${hash(f)}" type="video/mp4" media="(prefers-reduced-motion:no-preference) and ${media}">`; }; return `<video class="film" autoplay muted loop playsinline disablepictureinpicture disableremoteplayback aria-hidden="true" tabindex="-1">${src('tall', '(max-width:700px)')}${src('wide', '(min-width:700.02px)')}</video><button class="hold" type="button" hidden data-pause="${esc(T[l].ui.pause)}" data-play="${esc(T[l].ui.play)}"></button>`; };
const status = (l, a) => (a.appStoreUrl ? `<a class="store" href="${a.appStoreUrl}">${T[l].ui.store}</a>` : `<p class="soon">${T[l].ui.soon}</p>`);
const appNav = (l, a, to, here) => `<nav class="appnav" aria-label="${a.short}"><a href="${to(`${a.slug}/index.html`)}"${here === 'index' ? ' aria-current="page"' : ''}><img src="${to('', 'en')}${a.assets}/icon.webp" width="40" height="40" alt="">${a.short}</a><a href="${to(`${a.slug}/support.html`)}"${here === 'support' ? ' aria-current="page"' : ''}>${T[l].ui.support}</a><a href="${to(`${a.slug}/privacy.html`)}"${here === 'privacy' ? ' aria-current="page"' : ''}>${T[l].ui.privacy}</a></nav>`;
const policy = (l, { title, date: d, intro, short, sections }) => `<article class="doc"><h1>${esc(title)}</h1><p class="date">${T[l].ui.updated.replace('{date}', date(l, d))}</p>
<p class="intro">${esc(intro)}</p><ul class="short">${short.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
${sections.join('\n')}</article>`;

/* ---- pages ---- */
rmSync(join(root, '404.html'), { force: true });
for (const l of [...L.filter((x) => x !== 'en'), ...apps.map((a) => a.slug)]) if (existsSync(join(root, l))) rmSync(join(root, l), { recursive: true });
for (const l of L) {
  const t = T[l], g = t.legal;
  page(l, 'index.html', { title: S.name, description: t.home.description, cls: 'home', body: ({ to, up }) => `<section class="hero"><h1>${mark('mark big', S.name)}</h1><p>${t.home.lead}</p></section>
<section id="apps" class="apps"><h2 class="vh">${t.ui.apps}</h2>
${apps.map((a, i) => `<article class="app on-${a.homeScene}">${scene(up, a, a.homeScene, a.t[l].scene, i === 0)}<div class="over"><img class="icon" src="${up}${a.assets}/icon.webp" width="88" height="88" alt=""><h3>${esc(a.name)}</h3><p>${a.t[l].teaser}</p><p class="go"><a class="button" href="${to(`${a.slug}/index.html`)}">${t.home.more}</a></p>${status(l, a)}</div></article>`).join('\n')}
</section>
<section id="contact" class="contact"><h2>${t.home.contactTitle}</h2><div><p>${t.home.contactText}</p><p><a class="mail" href="mailto:${S.email}">${S.email}</a></p></div></section>`,
    extra: `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Organization', name: S.name, url: C.origin + '/', email: S.email, logo: C.origin + '/assets/touch-icon.png' })}</script>\n` });

  page(l, 'imprint.html', { title: `${t.ui.imprint} | ${S.name}`, description: t.imprint.description, cls: 'text', body: () => `<article class="doc"><h1>${t.ui.imprint}</h1><p class="intro">${t.imprint.law}</p>
<section><h2>${t.imprint.provider}</h2>${address(l)}</section>
<section><h2>${t.imprint.contact}</h2>${reach(l)}</section>
${S.vatId ? `<section><h2>${t.imprint.vat}</h2><p>${S.vatId}</p></section>` : ''}${S.businessId ? `<section><h2>${t.imprint.bizid}</h2><p>${S.businessId}</p></section>` : ''}</article>` });

  const sp = t.sitePrivacy;
  page(l, 'privacy.html', { title: `${t.ui.sitePrivacy} | ${S.name}`, description: sp.description, cls: 'text', body: () => policy(l, { title: t.ui.sitePrivacy, date: C.legalDate, intro: sp.intro, short: sp.short, sections: [section(l, g.controller, C.links), ...sp.sections.map((s) => section(l, s, C.links)), section(l, g.contact, C.links), section(l, g.rights, C.links), section(l, g.object, C.links, 'key'), section(l, g.duty, C.links)] }) });

  for (const a of apps) {
    const x = a.t[l], p = `${a.slug}/`, share = `${a.assets}/share.jpg`;
    page(l, p + 'index.html', { title: `${a.name} | ${S.name}`, description: x.description, cls: 'product', image: share, body: ({ to, up }) => `${appNav(l, a, to, 'index')}
<section class="stage on-${a.heroScene}">${scene(up, a, a.heroScene, x.scene, true)}${film(l, up, a)}<div class="over"><h1>${esc(a.name)}</h1><p>${x.tagline}</p>${status(l, a)}</div></section>
<section class="shots" tabindex="0" role="region" aria-label="${esc(a.name)}">${a.shots.map((s) => `<img src="${up}${a.assets}/play-${s}.webp" width="560" height="1212" alt="${esc(x.shots[s])}" loading="lazy">`).join('')}</section>
<section class="features">${x.features.map((f, i) => `<div><h2>${f.h}</h2><p>${f.p}</p>${i === a.cars?.feature ? `<ul class="cars" dir="ltr" lang="en">${a.cars.names.map((n) => `<li>${n}</li>`).join('')}</ul>` : ''}</div>`).join('')}</section>
<section class="facts"><h2>${x.factsTitle}</h2><dl>${x.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></section>`,
      extra: `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'VideoGame', name: a.name, description: x.description, url: url(l, p + 'index.html'), image: `${C.origin}/${share}`, operatingSystem: a.minimumOS, applicationCategory: 'GameApplication', gamePlatform: ['iPhone', 'iPad'], publisher: { '@type': 'Organization', name: S.name, url: C.origin + '/' } })}</script>\n` });

    page(l, p + 'support.html', { title: `${t.ui.support}: ${a.name}`, description: x.support.description, cls: 'text', image: share, body: ({ to }) => `${appNav(l, a, to, 'support')}
<article class="doc"><h1>${t.ui.support}: ${a.short}</h1>
<section><h2>${t.support.faq}</h2><div class="faq">${x.support.faq.map((q) => `<details><summary>${q.h}</summary>${paras(l, q.p, { ...C.links, privacy: 'privacy.html' }).replace('</p>', q.mail ? `</p>\n<p><a href="mailto:${S.email}?subject=${encodeURIComponent(`${a.short}: ${q.h}`)}">${S.email}</a></p>` : '</p>')}</details>`).join('')}</div></section>
<section><h2>${t.support.writeTitle}</h2><p>${t.support.write}</p><ul>${x.support.details.map((d) => `<li>${d}</li>`).join('')}</ul><p><a class="mail" href="mailto:${S.email}?subject=${encodeURIComponent(a.short)}">${S.email}</a></p></section></article>` });

    const q = x.privacy, sec = q.sections.map((s) => section(l, s, C.links));
    page(l, p + 'privacy.html', { title: `${t.ui.privacy}: ${a.name}`, description: q.description, cls: 'text', image: share, body: ({ to }) => `${appNav(l, a, to, 'privacy')}
${policy(l, { title: `${t.ui.privacy}: ${a.name}`, date: a.legalDate, intro: q.intro, short: q.short, sections: [section(l, g.controller, C.links), ...sec, section(l, g.contact, C.links), section(l, { h: g.rights.h, p: [...g.rights.p, q.rightsNote] }, C.links), section(l, g.object, C.links, 'key'), section(l, g.duty, C.links), section(l, q.changes, C.links)] })}` });
  }
}

// 404: served for any depth, so its links must be absolute.
page('en', '404.html', { title: `${T.en.ui.lostTitle} | ${S.name}`, description: T.en.ui.lostText, cls: 'text', index: false, scripts: false, body: () => `<article class="doc"><h1>${T.en.ui.lostTitle}</h1><p class="intro">${T.en.ui.lostText}</p><p><a href="./index.html">${T.en.ui.lostLink}</a></p></article>` });
writeFileSync(join(root, '404.html'), readFileSync(join(root, '404.html'), 'utf8').replace(/(href|src)="\.\//g, '$1="/').replace(/<details class="langs">.*?<\/details>/s, ''));

const paths = ['index.html', 'imprint.html', 'privacy.html', ...apps.flatMap((a) => ['index', 'support', 'privacy'].map((n) => `${a.slug}/${n}.html`))];
writeFileSync(join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${L.flatMap((l) => paths.map((p) => `<url><loc>${url(l, p)}</loc></url>`)).join('\n')}\n</urlset>\n`);
writeFileSync(join(root, 'robots.txt'), `User-agent: *\nDisallow:\n\nSitemap: ${C.origin}/sitemap.xml\n`);
writeFileSync(join(root, 'app-ads.txt'), C.appAds.join('\n') + '\n');
writeFileSync(join(root, '.nojekyll'), '');
console.log(`${L.length * paths.length + 1} pages, ${L.length} languages, ${apps.length} app(s)`);
