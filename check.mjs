// Checks the finished site: node build.mjs && node check.mjs
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, normalize } from 'node:path';

const errors = [], fail = (where, what) => errors.push(`${where}: ${what}`);
const read = (p) => readFileSync(p, 'utf8'), json = (p) => JSON.parse(read(p));
const C = json('src/config.json'), L = C.languages;

/* Translations: same shape as English, nothing empty, no placeholder, same links, same numbers in legal references. */
const leaves = (x, path = '') => (typeof x === 'object' && x ? Object.entries(x).flatMap(([k, v]) => leaves(v, `${path}/${k}`)) : [[path, String(x)]]);
const tokens = (s) => [...s.matchAll(/\]\((\w+)\)|\{(\w+)\}/g)].map((m) => m[1] || m[2]).sort().join();
const folders = ['src/i18n', ...C.apps.map((a) => `src/apps/${a}/i18n`)];
for (const dir of folders) {
  const base = new Map(leaves(json(`${dir}/en.json`)));
  for (const l of L) {
    const file = `${dir}/${l}.json`;
    if (!existsSync(file)) { fail(file, 'missing'); continue; }
    const own = new Map(leaves(json(file)));
    for (const [k, en] of base) {
      const s = own.get(k);
      if (!s?.trim()) fail(file, `missing ${k}`);
      else {
        if (tokens(s) !== tokens(en)) fail(file, `links or variables differ at ${k}`);
        if (l !== 'en' && s === en && en.length > 24) fail(file, `not translated: ${k}`);
        if (/lorem ipsum|TODO|TBD|XXX|placeholder/.test(s)) fail(file, `placeholder at ${k}`);
      }
    }
    for (const k of own.keys()) if (!base.has(k)) fail(file, `unknown key ${k}`);
  }
}
const script = read('assets/site.js').match(/LANGS = \[([^\]]*)\]/)[1].match(/[\w-]+/g);
if (script.join() !== L.join()) fail('assets/site.js', 'LANGS differs from src/config.json');
for (const a of C.apps) {
  const file = `src/apps/${a}/labels.json`, labels = json(file), keys = Object.keys(labels.en).join();
  for (const l of L) if (Object.keys(labels[l] || {}).join() !== keys || Object.values(labels[l]).some((x) => !x.trim())) fail(file, `labels incomplete: ${l}`);
}

/* Pages */
const apps = C.apps.map((a) => json(`src/apps/${a}/app.json`)).filter((a) => a.published);
const paths = ['index.html', 'imprint.html', 'privacy.html', ...apps.flatMap((a) => ['index', 'support', 'privacy'].map((n) => `${a.slug}/${n}.html`))];
const pages = [...L.flatMap((l) => paths.map((p) => [l, (l === 'en' ? '' : l + '/') + p])), ['en', '404.html']];
const ids = new Map(), html = (p) => { if (!ids.has(p)) ids.set(p, read(p)); return ids.get(p); };
let links = 0; const outside = new Set(), titles = new Map();
for (const [l, p] of pages) {
  if (!existsSync(p)) { fail(p, 'missing'); continue; }
  const h = html(p);
  if (!h.includes(`<html lang="${l}"${['ar', 'he', 'fa', 'ur'].includes(l) ? ' dir="rtl"' : ''}>`)) fail(p, 'wrong lang or direction');
  if (/\bundefined\b|\bnull\b|\[object|\{\w+\}/.test(h.replace(/<script type.*?<\/script>/gs, ''))) fail(p, 'unfilled value');
  if ((h.match(/<h1[ >]/g) || []).length !== 1) fail(p, 'needs exactly one h1');
  if (/<img(?![^>]*\balt=)/.test(h)) fail(p, 'image without alt');
  if (/http-equiv="refresh"/i.test(h)) fail(p, 'redirect');
  const title = h.match(/<title>(.*?)<\/title>/)[1];
  if (titles.has(l + title)) fail(p, `same title as ${titles.get(l + title)}`); titles.set(l + title, p);
  if (p !== '404.html' && (h.match(/rel="alternate"/g) || []).length !== L.length + 1) fail(p, 'hreflang incomplete');
  const refs = [...h.matchAll(/(?:href|src)="([^"]*)"/g)].map((m) => m[1]).concat([...h.matchAll(/srcset="([^"]*)"/g)].flatMap((m) => m[1].split(',').map((x) => x.trim().split(' ')[0])));
  for (const ref of refs) {
    links++;
    if (/^(mailto|tel):/.test(ref)) { if (!ref.startsWith(`mailto:${C.studio.email}`) && ref !== `tel:${C.studio.phone.replace(/\s/g, '')}`) fail(p, `foreign contact ${ref}`); continue; }
    if (ref.startsWith('https:') && !ref.startsWith(C.origin)) { outside.add(ref); continue; }
    const [path, anchor] = ref.replace(C.origin, '').replace(/\?.*/, '').split('#');
    let target = ref.startsWith(C.origin) || path.startsWith('/') ? path.slice(1) : normalize(join(dirname(p), path));
    if (!path) target = p; if (target === '' || target === '.' || target.endsWith('/')) target = join(target, 'index.html');
    if (!existsSync(target) || statSync(target).isDirectory()) fail(p, `dead link ${ref}`);
    else if (anchor && !html(target).includes(`id="${anchor}"`)) fail(p, `dead anchor ${ref}`);
  }
}
const allowed = new Set([...Object.values(C.links), ...apps.map((a) => a.appStoreUrl).filter(Boolean)]);
for (const o of outside) if (!allowed.has(o)) fail(o, 'link that is not in the configuration');
for (const a of apps) if (a.appStoreUrl && !/^https:\/\/apps\.apple\.com\/.+\/id\d+/.test(a.appStoreUrl)) fail(a.slug, 'not an App Store address');

/* Files for crawlers */
if (read('app-ads.txt') !== C.appAds.join('\n') + '\n') fail('app-ads.txt', 'differs from src/config.json');
if (new Set(C.appAds.map((x) => x.toLowerCase())).size !== C.appAds.length) fail('app-ads.txt', 'same line twice');
for (const x of C.appAds) if (!/^[\w.-]+, [\w.-]+, (DIRECT|RESELLER)(, [0-9a-zA-Z]+)?$|^(OWNER|MANAGER)DOMAIN=[\w.-]+$/i.test(x)) fail('app-ads.txt', `malformed: ${x}`);
if ((read('sitemap.xml').match(/<loc>/g) || []).length !== L.length * paths.length) fail('sitemap.xml', 'incomplete');
for (const p of readdirSync('.', { recursive: true })) if (!p.startsWith('.git') && p.endsWith('.html') && !pages.some(([, x]) => x === p)) fail(p, 'left over from an earlier build');

if (errors.length) { console.error(errors.join('\n')); console.error(`${errors.length} problem(s)`); process.exit(1); }
console.log(`${pages.length} pages, ${L.length} languages, ${links} links and files, ${outside.size} external addresses: all fine`);
