// Checks the built site in dist/: links, anchors, H1, canonical, JSON-LD, copy rules, image metadata.
// Run: npm run build && npm run check:links
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import sharp from 'sharp';
import { parse } from 'yaml';

const settings = parse(readFileSync('src/content/site/settings.yml', 'utf8'));
const siteUrl = String(process.env.SITE_URL || settings.siteUrl).replace(/\/$/, '');
const BASE = new URL(siteUrl).pathname.replace(/\/$/, ''); // "" for oru-labs.com, or a sub-path
const PREVIEW = process.env.PREVIEW !== undefined ? process.env.PREVIEW === 'true' : settings.preview === true;
const unbase = (p) => (BASE && p.startsWith(BASE + '/') ? p.slice(BASE.length) : p);

const DIST = 'dist';
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(DIST);
const html = files.filter((f) => f.endsWith('.html') && !/(?:^|\/)google[0-9a-f]+\.html$/.test(f));
const errors = []; const warn = [];
const err = (f, m) => errors.push(`${f}: ${m}`);

// Copy rules: the full word list lives in scripts/copy-rules.local.json, which is NOT committed.
// CI uses the committed, non-sensitive subset in scripts/copy-rules.ci.json.
const rulesFile = existsSync('scripts/copy-rules.local.json') ? 'scripts/copy-rules.local.json' : 'scripts/copy-rules.ci.json';
const BANNED = (existsSync(rulesFile) ? JSON.parse(readFileSync(rulesFile, 'utf8')) : ['\\u2014'])
  .map((p) => new RegExp(p, 'i'));
console.log(`Copy rules: ${rulesFile} (${BANNED.length} patterns)`);

const ids = {}; const pagesHtml = {};
for (const f of html) {
  const route = '/' + f.slice(DIST.length + 1).replace(/index\.html$/, '').replace(/\.html$/, '/');
  const s = readFileSync(f, 'utf8');
  pagesHtml[route] = { f, s };
  ids[route] = new Set([...s.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
}

const jsonldTypes = {};
for (const [route, { f, s }] of Object.entries(pagesHtml)) {
  if (!/<html lang="en"/.test(s)) err(f, 'missing lang="en"');
  const h1 = (s.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) err(f, `has ${h1} H1`);
  if (!/<title>[^<]{10,}<\/title>/.test(s)) err(f, 'missing title');
  if (!/<meta name="description" content="[^"]{50,}"/.test(s)) err(f, 'missing/short description');
  const canon = s.match(/<link rel="canonical" href="([^"]+)"/);
  if (!canon) err(f, 'missing canonical'); else if (!canon[1].endsWith(route)) err(f, `canonical ${canon[1]} != ${route}`);
  for (const p of ['og:title', 'og:description', 'og:image', 'og:url']) if (!s.includes(`property="${p}"`)) err(f, `missing ${p}`);
  if (!s.includes('name="twitter:card"')) err(f, 'missing twitter:card');
  for (const m of s.matchAll(/<img\b[^>]*>/g)) {
    if (!/\salt="/.test(m[0])) err(f, `img without alt: ${m[0].slice(0, 80)}`);
    if (!/\swidth="\d+"/.test(m[0]) || !/\sheight="\d+"/.test(m[0])) err(f, `img without width/height: ${m[0].slice(0, 80)}`);
  }
  // links and assets
  const refs = [...s.matchAll(/\s(?:href|src|data-src|data-src-m)="([^"]+)"/g)].map((m) => m[1]);
  for (const m of s.matchAll(/\ssrcset="([^"]+)"/g)) for (const part of m[1].split(',')) refs.push(part.trim().split(/\s+/)[0]);
  for (const r of refs) {
    if (/^(https?:|mailto:|tel:|data:)/.test(r)) continue;
    const [p0, hash] = r.split('#');
    if (p0 && BASE && !p0.startsWith(BASE + '/')) { err(f, `link without base path: ${r}`); continue; }
    const p = unbase(p0);
    const target = p === '' ? route : p;
    if (target.startsWith('/_astro/') || extname(target)) {
      if (!existsSync(join(DIST, decodeURI(target)))) err(f, `missing asset ${r}`);
      continue;
    }
    if (!pagesHtml[target]) { err(f, `broken link ${r}`); continue; }
    if (hash && !ids[target].has(hash)) err(f, `missing anchor ${r}`);
  }
  // JSON-LD
  for (const m of s.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let j; try { j = JSON.parse(m[1]); } catch (e) { err(f, 'JSON-LD does not parse'); continue; }
    if (j['@context'] !== 'https://schema.org') err(f, 'JSON-LD @context');
    for (const n of j['@graph'] || [j]) {
      const t = [].concat(n['@type']).join('+');
      (jsonldTypes[route] ??= []).push(t);
      if (!n['@type']) err(f, 'JSON-LD node without @type');
      if (t.includes('EventVenue')) for (const k of ['name', 'url', 'address', 'openingHoursSpecification', 'maximumAttendeeCapacity']) if (!n[k]) err(f, `EventVenue missing ${k}`);
      if (t === 'FAQPage') { if (!n.mainEntity?.length) err(f, 'FAQPage empty'); for (const q of n.mainEntity) if (q['@type'] !== 'Question' || !q.name || q.acceptedAnswer?.['@type'] !== 'Answer' || !q.acceptedAnswer.text) err(f, 'FAQ item malformed'); }
      if (t === 'BreadcrumbList') n.itemListElement.forEach((it, i) => { if (it.position !== i + 1 || !it.item || !it.name) err(f, 'Breadcrumb item malformed'); });
      if (t === 'FAQPage') {
        // FAQ text must match visible text on the page
        for (const q of n.mainEntity) if (!s.includes(q.name.replace(/'/g, '&#39;')) && !s.includes(q.name)) err(f, `FAQ question not visible: ${q.name}`);
      }
    }
  }
  // copy rules on visible text
  const text = s.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ');
  const attrs = [...s.matchAll(/(?:content|alt|title|aria-label)="([^"]*)"/g)].map((m) => m[1]).join(' ');
  for (const b of BANNED) { const hit = (text + ' ' + attrs).match(b); if (hit) err(f, `copy rule: "${hit[0]}"`); }
  // Booking email: allowed only inside a mailto: href, never as text, in other attributes or in JSON-LD.
  const bookingEmail = settings.booking?.email;
  if (bookingEmail) {
    const outside = s.replace(/href="mailto:[^"]*"/g, '');
    if (outside.includes(bookingEmail) || outside.includes(encodeURIComponent(bookingEmail))) err(f, 'booking email shows outside the mailto link');
  }
  // concept pages: pill + noindex
  if (PREVIEW && !s.includes('<meta name="robots" content="noindex,nofollow">')) err(f, 'preview page without noindex,nofollow');
  const noindex = s.includes('content="noindex,follow"');
  if (!PREVIEW && noindex && route !== "/404/" && !s.includes('Concept, to confirm')) err(f, 'noindex page without concept pill');
}

// Text files
if (!PREVIEW && !/Sitemap: https?:\/\/\S+\/sitemap\.xml/.test(readFileSync(join(DIST, 'robots.txt'), 'utf8'))) err('robots.txt', 'live robots.txt needs a Sitemap line');
// Tags: no Google Tag Manager code unless settings.yml has gtmId
for (const [route, { f, s }] of Object.entries(pagesHtml)) {
  const hasGa = /googletagmanager\.com/.test(s);
  if (!settings.gtmId && hasGa) err(f, 'tag code present but gtmId is empty');
  if (settings.gtmId && (!s.includes(settings.gtmId + "');") && !s.includes('gtm.js')) ) err(f, 'gtmId is set but the GTM snippet is missing');
  if (settings.gtmId && !s.includes('ns.html?id=' + settings.gtmId)) err(f, 'gtmId is set but the GTM noscript iframe is missing');
  if (/Preview version|placeholder/i.test(s.replace(/<script[\s\S]*?<\/script>/g, ''))) warn.push(route + ': visible preview or placeholder text');
}
if (PREVIEW && !/Disallow: \/\s*$/.test(readFileSync(join(DIST, 'robots.txt'), 'utf8'))) err('robots.txt', 'preview robots.txt must disallow all');
for (const f of PREVIEW ? ['robots.txt', 'llms.txt'] : ['robots.txt', 'llms.txt', 'sitemap.xml']) {
  const p = join(DIST, f); if (!existsSync(p)) { err(f, 'missing'); continue; }
  const s = readFileSync(p, 'utf8');
  for (const b of BANNED) if (b.test(s)) err(f, `copy rule ${b}`);
  if (settings.booking?.email && s.includes(settings.booking.email)) err(f, 'booking email in text file');
}
const sm = PREVIEW ? '' : readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
for (const [route, { s }] of PREVIEW ? [] : Object.entries(pagesHtml)) {
  const inMap = sm.includes(`/${route.replace(/^\//, '')}</loc>`) || (route === '/' && /\.com\/<\/loc>/.test(sm));
  const noindex = s.includes('noindex');
  if (route === "/404/") continue;
  if (noindex && inMap) err(route, 'noindex page is in sitemap');
  if (!noindex && !inMap) err(route, 'indexable page missing from sitemap');
}

// Images: no EXIF/GPS in output
const imgs = files.filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f));
for (const f of imgs) { const m = await sharp(f).metadata(); if (m.exif || m.xmp || m.iptc) err(f, 'image has EXIF/XMP/IPTC metadata'); }

console.log(`Checked ${html.length} pages, ${imgs.length} images.`);
for (const [r, t] of Object.entries(jsonldTypes)) console.log(`  JSON-LD ${r}: ${t.join(', ')}`);
if (warn.length) console.log('Warnings:\n  ' + warn.join('\n  '));
if (errors.length) { console.log(`\n${errors.length} problem(s):\n  ` + errors.join('\n  ')); process.exit(1); }
console.log('All checks passed.');
