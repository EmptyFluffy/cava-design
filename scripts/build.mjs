// Builds the project pages, in English and Spanish, from data/projects.json. No dependencies.
//
//   node scripts/build.mjs
//
// Writes:
//   site/projects/index.html                 all projects
//   site/projects/<slug>/index.html          one page per project: images and technical sheet
//   site/es/proyectos/...                    the same pages in Spanish (text in scripts/strings.mjs)
//   site/studio/index.html, site/es/estudio/ what we believe, and the process (text in data/studio.json)
//   site/architects/, site/es/arquitectos/   where we work, and one page per town (data/towns.json + data/town-data.json)
//   site/es/index.html                       the Spanish home: site/index.html with scripts/home-es.mjs applied
//   site/sitemap.xml, site/robots.txt
//   site/assets/js/renders.js, renders.es.js the list the home page image viewer and hero walk
//
// Run scripts/images.py first when images change (it writes data/image-sizes.json).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { UI } from './strings.mjs';
import { PAIRS, SAME } from './home-es.mjs';
import { sunFacts, path as sunPath, SOLSTICE_JUNE, EQUINOX_MARCH, SOLSTICE_DECEMBER } from './sun.mjs';
import { route as permitRoute, render as permitRender, TOWN_MUNI } from './permit-route.mjs';
import { T as TT, area as townArea, MONTHS, MONTHS_SHORT, climate, paragraphs, faq, num, duration } from './towns-text.mjs';
import { EDITORIAL } from './town-editorial.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = join(ROOT, 'site');
const { projects, hero } = JSON.parse(readFileSync(join(ROOT, 'data', 'projects.json'), 'utf8'));
const studio = JSON.parse(readFileSync(join(ROOT, 'data', 'studio.json'), 'utf8'));
const bySlug = new Map(projects.map((p) => [p.slug, p]));
const sizes = JSON.parse(readFileSync(join(ROOT, 'data', 'image-sizes.json'), 'utf8'));
// Projects shown before they have a page (data/teasers.json, scripts/teasers.py): "teaser:<key>/<n>" in a hero list
// or as a town's photo. The carousel row names it and links to its town.
const TEASER_PATH = join(ROOT, 'data', 'teasers.json');
const teasers = existsSync(TEASER_PATH) ? JSON.parse(readFileSync(TEASER_PATH, 'utf8')).teasers : [];
const teaserSizes = existsSync(join(ROOT, 'data', 'teaser-sizes.json')) ? JSON.parse(readFileSync(join(ROOT, 'data', 'teaser-sizes.json'), 'utf8')) : {};
const teaserOf = (ref) => { const [key, n] = ref.replace(/^teaser:/, '').split('/'); const t = teasers.find((o) => o.key === key); if (!t || !t.frames[n - 1]) throw new Error(`unknown teaser ${ref}`); return { t, key, n: Number(n), frame: t.frames[n - 1], size: teaserSizes[`${key}/${n}`] }; };
const teaserBase = (key, n) => `assets/img/teasers/${key}/${n}`;
// the teaser images a town page shows, for the image sitemap: all of a teaser's frames on its own town's page,
// the one frame on a town that shows it as its photo
const townTeaserImgs = (slug) => {
  const own = teasers.filter((t) => t.town === slug).flatMap((t) => t.frames.map((f, i) => `${ORIGIN}/${teaserBase(t.key, i + 1)}-1600.webp`));
  if (own.length) return own;
  const ref = places?.towns?.[slug];
  if (ref?.startsWith('teaser:')) { const { key, n } = teaserOf(ref); return [`${ORIGIN}/${teaserBase(key, n)}-1600.webp`]; }
  return [];
};
const { towns, regions } = JSON.parse(readFileSync(join(ROOT, 'data', 'towns.json'), 'utf8'));
const townData = JSON.parse(readFileSync(join(ROOT, 'data', 'town-data.json'), 'utf8'));
const { stations } = JSON.parse(readFileSync(join(ROOT, 'data', 'stations.json'), 'utf8'));
// Guides (data/guides/*.json): long-form pages with sources. Each says where it lives in each language.
const GUIDE_DIR = join(ROOT, 'data', 'guides');
const guides = existsSync(GUIDE_DIR) ? readdirSync(GUIDE_DIR).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(readFileSync(join(GUIDE_DIR, f), 'utf8'))) : [];
// Approved search titles and descriptions, by path in either language (data/seo.json): head() applies them as written.
const SEO = JSON.parse(readFileSync(join(ROOT, 'data', 'seo.json'), 'utf8'));
for (const t of towns) t.specialty = SEO.townSpecialty?.[t.slug];
// Thematic expressions of the home page (data/expressions.json; expressionPage below)
const EXPR_PATH = join(ROOT, 'data', 'expressions.json');
const expressions = existsSync(EXPR_PATH) ? JSON.parse(readFileSync(EXPR_PATH, 'utf8')).expressions : [];
const exprPath = (lang, x) => x.paths[lang];
// the pages that link to an expression from a list they already have (`linkFrom`: "guides", "land" or "service:<slug>")
const exprLinks = (lang, up, where) => expressions.filter((x) => (x.linkFrom ?? []).includes(where)).map((x) => `        <li><a class="ulink" href="${up}${exprPath(lang, x)}">${esc(x.projectLink[lang])} →</a></li>\n`).join('');
// the project pages that link to an expression: every project the expression shows
const exprFor = (slug) => expressions.filter((x) => x.projects.some((o) => o.slug === slug));
// a project's place for its structured data, from its row in data/index.json (only as precise as that row: a site
// still to be confirmed there stays at the country), the location on its sheet otherwise
const INDEX_ROWS = existsSync(join(ROOT, 'data', 'index.json')) ? JSON.parse(readFileSync(join(ROOT, 'data', 'index.json'), 'utf8')).items : [];
const ldPlace = (lang, p) => {
  const row = INDEX_ROWS.find((r) => r.slug === p.slug);
  if (!row) return tr(lang, p, 'location');
  const region = tr(lang, row, 'region');
  return [tr(lang, row, 'place'), region, ['Guanacaste', 'Alajuela', 'San José', 'Puntarenas', 'Limón', 'Heredia', 'Cartago'].includes(region) ? 'Costa Rica' : null].filter(Boolean).join(', ');
};

// the place as schema.org wants it: the name, and the town, province and country from the index
const ldLocation = (lang, p) => {
  const row = INDEX_ROWS.find((r) => r.slug === p.slug);
  return { '@type': 'Place', name: ldPlace(lang, p), ...(row ? { address: { '@type': 'PostalAddress', addressLocality: tr(lang, row, 'place'), addressRegion: tr(lang, row, 'region'), addressCountry: 'CR' } } : {}) };
};

const ORIGIN = 'https://cava.design';
const WHATSAPP = '50671737336';
const WHATSAPP_SHOWN = '+506 7173 7336';
const EMAIL = 'hola@cava.design';
const CAREERS = 'careers@cava.design';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pad = (n) => String(n).padStart(2, '0');
const wa = (text) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
const MARK = '<svg class="brand__mark" viewBox="-366 -366 734 732" aria-hidden="true" focusable="false"><path d="M0-366A366 366 0 0 0 0 366Z"/><path d="M2-366H368V366Z"/></svg>';
const WA_ICON = '<svg class="wa__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>';

// A project's text in one language: Spanish takes <field>_es where the data has it.
const tr = (lang, obj, key) => (lang === 'es' && obj[`${key}_es`] != null ? obj[`${key}_es`] : obj[key]);
// An image's alt: what it shows, then the project and where it is. The place is the project's own location
// from the data, never a guess, so a photo never claims a town it is not in (and Google Images reads both).
const altPlace = (lang, p) => {
  const parts = String(tr(lang, p, 'location') ?? '').split(', ').filter((x) => x && !/^(across|frente)\b/i.test(x));
  if (parts[0] === p.name) parts.shift();
  return parts.slice(0, 3).join(', ');
};
const altOf = (lang, p, n) => {
  const what = tr(lang, p.images[n - 1], 'alt');
  if (what.includes(p.name)) return what;
  const place = altPlace(lang, p);
  return `${what}. ${p.name}${place && !what.includes(place.split(', ')[0]) ? `, ${place}` : ''}`;
};

// Site paths of each page, per language, from the site root.
const projectsPath = (lang) => `${UI[lang].dir}${UI[lang].projectsDir}/`;
const projectPath = (lang, slug) => `${projectsPath(lang)}${slug}/`;
const studioPath = (lang) => `${UI[lang].dir}${UI[lang].studioDir}/`;
const townsPath = (lang) => `${UI[lang].dir}${UI[lang].townsDir}/`;
const townPath = (lang, slug) => `${townsPath(lang)}${slug}/`;
const otherLang = (lang) => (lang === 'en' ? 'es' : 'en');

// Image helpers. `up` is the path back to site/ ("../", "../../" or "../../../").
const imgBase = (slug, n) => `assets/img/projects/${slug}/${n}`;
// A short fingerprint of an image's files, added to its URL as ?v=. Image files are named by position
// (1 = cover), so a new cover keeps the old name; the fingerprint makes browsers fetch it again.
const versions = new Map();
const imgVer = (key) => {
  if (!versions.has(key)) {
    const h = createHash('md5');
    for (const w of [1600, 800]) h.update(readFileSync(join(SITE, `assets/img/projects/${key}-${w}.webp`)));
    versions.set(key, h.digest('hex').slice(0, 8));
  }
  return versions.get(key);
};
// hero diptychs (scripts/images.py): the id names both photos, as images.py's mix_id does
const mixId = (keys) => (new Set(keys.map((k) => k.split('/')[0])).size === 1
  ? [keys[0].replace('/', '-'), ...keys.slice(1).map((k) => k.split('/')[1])].join('-')
  : keys.map((k) => k.replace('/', '-')).join('-'));
const teaserVer = (key, n) => {
  if (!versions.has(`teaser/${key}/${n}`)) {
    const h = createHash('md5');
    for (const w of [1600, 800]) h.update(readFileSync(join(SITE, `${teaserBase(key, n)}-${w}.webp`)));
    versions.set(`teaser/${key}/${n}`, h.digest('hex').slice(0, 8));
  }
  return versions.get(`teaser/${key}/${n}`);
};
// a teaser frame as an <img>, like picture() does for a project photo
function teaserPicture(up, ref, lang, sizesAttr, { eager = false } = {}) {
  const { key, n, frame, size: [w, h] } = teaserOf(ref);
  const b = up + teaserBase(key, n), v = `?v=${teaserVer(key, n)}`;
  return `<img src="${b}-1600.webp${v}" srcset="${b}-800.webp${v} 800w, ${b}-1200.webp${v} 1200w, ${b}-1600.webp${v} 1600w" sizes="${sizesAttr}" width="${w}" height="${h}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" alt="${esc(frame.alt[lang])}">`;
}
const heroVer = (name) => {
  if (!versions.has(`hero/${name}`)) {
    const h = createHash('md5');
    for (const w of [1600, 800]) h.update(readFileSync(join(SITE, `assets/img/hero/${name}-${w}.webp`)));
    versions.set(`hero/${name}`, h.digest('hex').slice(0, 8));
  }
  return versions.get(`hero/${name}`);
};
// The same for stylesheets, scripts and data: a fingerprint of the file the page asks for, so a deploy
// never pairs new markup with an old stylesheet or script held in a browser's cache.
const assetVers = new Map();
const md5 = (x) => createHash('md5').update(x).digest('hex').slice(0, 8);
// the land tiles' version: their metadata changes whenever they are made again
const tilesVer = () => { const f = join(SITE, 'assets', 'data', 'land', 'metadata.json'); return existsSync(f) ? createHash('md5').update(readFileSync(f)).digest('hex').slice(0, 8) : ''; };
const assetVer = (rel) => {
  if (!assetVers.has(rel)) {
    // files the build writes itself are hashed from what it will write
    const made = { 'assets/js/renders.js': () => rendersJs('en', ''), 'assets/js/renders.es.js': () => rendersJs('es', '../'), 'assets/data/costs.json': () => JSON.stringify(costsData()), 'assets/js/permit-route.mjs': () => readFileSync(join(ROOT, 'scripts', 'permit-route.mjs'), 'utf8') }[rel];
    assetVers.set(rel, md5(made ? made() : readFileSync(join(SITE, rel))));
  }
  return assetVers.get(rel);
};
function picture(up, slug, n, alt, sizesAttr, { eager = false, cls = '' } = {}) {
  const [w, h] = sizes[`${slug}/${n}`];
  const b = up + imgBase(slug, n);
  const v = `?v=${imgVer(`${slug}/${n}`)}`;
  return `<img${cls ? ` class="${cls}"` : ''} src="${b}-1600.webp${v}" srcset="${b}-800.webp${v} 800w, ${b}-1200.webp${v} 1200w, ${b}-1600.webp${v} 1600w" sizes="${sizesAttr}" width="${w}" height="${h}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" alt="${esc(alt)}">`;
}

// Images for the process stages and the services (data/process.json, scripts/process-images.py): 3:2,
// the studio's drawings in the page's language where they carry words.
const PROCESS_PATH = join(ROOT, 'data', 'process.json');
const proc = existsSync(PROCESS_PATH) ? JSON.parse(readFileSync(PROCESS_PATH, 'utf8')) : null;
const procName = (lang, id) => (proc.images[id].lang && lang === 'es' ? `${id}-es` : id);
const procVer = new Map();
function procImg(lang, up, id, sizesAttr, { eager = false, cls = '' } = {}) {
  const name = procName(lang, id);
  if (!procVer.has(name)) {
    const h = createHash('md5');
    for (const w of [1600, 800]) h.update(readFileSync(join(SITE, `assets/img/process/${name}-${w}.webp`)));
    procVer.set(name, h.digest('hex').slice(0, 8));
  }
  const b = `${up}assets/img/process/${name}`, v = `?v=${procVer.get(name)}`;
  return `<img${cls ? ` class="${cls}"` : ''} src="${b}-1600.webp${v}" srcset="${b}-800.webp${v} 800w, ${b}-1600.webp${v} 1600w" sizes="${sizesAttr}" width="1600" height="1066" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" alt="${esc(proc.images[id][`alt_${lang}`])}">`;
}
// a row of images that scrolls sideways (credits stay in data/process.json: the licences ask for none)
const procStrip = (lang, up, ids, cls = '') => `<ul class="pstrip${cls ? ` ${cls}` : ''}">${ids.map((id) => `<li>${procImg(lang, up, id, '(min-width: 768px) 26vw, 78vw')}</li>`).join('')}</ul>`;
const serviceImages = (slug) => proc?.services[slug] ?? [];

// `paths` = { en, es }: this page in each language, from the site root.
// Measurement (data/tracking.json, the one switch; the privacy page describes exactly what it names):
// Google's tag and assets/js/measure.js, which configures it and sends the lead events.
const TRACK = JSON.parse(readFileSync(join(ROOT, 'data', 'tracking.json'), 'utf8'));
const measureTags = (up) => (TRACK.ga4 || TRACK.ads
  ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${TRACK.ga4 || TRACK.ads}"></script>
<script defer src="${up}assets/js/measure.js?v=${assetVer('assets/js/measure.js')}"${TRACK.ga4 ? ` data-ga4="${TRACK.ga4}"` : ''}${TRACK.ads ? ` data-ads="${TRACK.ads}"` : ''}></script>
`
  : '');

// `css`: stylesheets a page adds after site.css (assets/css/), e.g. a town page's editorial layer
function head(lang, { title, description, paths, image, up, script, jsonld, css }) {
  const t = UI[lang];
  // an approved title (data/seo.json) is used exactly as written; any other past 60 characters loses the brand,
  // since Google cuts the title there and results show the site's name above it
  const seo = SEO.routes[paths[lang]];
  if (seo) { title = seo.title; description = seo.description ?? description; }
  else if (title.length > 60 && title.endsWith(' | Studio CAVA')) title = title.slice(0, -' | Studio CAVA'.length);
  return `<!doctype html>
<html lang="${t.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${ORIGIN}/${paths[lang]}">
<link rel="alternate" hreflang="en" href="${ORIGIN}/${paths.en}">
<link rel="alternate" hreflang="es" href="${ORIGIN}/${paths.es}">
<link rel="alternate" hreflang="x-default" href="${ORIGIN}/${paths.en}">
<meta property="og:type" content="website">
<meta property="og:locale" content="${t.locale}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${ORIGIN}/${paths[lang]}">
<meta property="og:image" content="${ORIGIN}/${image}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#faf8f4">
<link rel="icon" href="${up}favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${up}apple-touch-icon.png">
<script>(()=>{const d=document.documentElement;try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;d.classList.add('motion');if(d.hasAttribute('data-pre')&&!sessionStorage.getItem('cava-pre'))d.classList.add('is-pre')}catch(e){}})()</script>
<link rel="preload" href="${up}assets/fonts/inter-tight-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${up}assets/css/site.css?v=${assetVer('assets/css/site.css')}">
${[].concat(css ?? []).map((f) => `<link rel="stylesheet" href="${up}assets/css/${f}?v=${assetVer(`assets/css/${f}`)}">
`).join('')}${[].concat(script ?? [], booking && ![].concat(script ?? []).includes('booking.js') ? ['book-sheet.js'] : [], 'accordion.js', 'titles.js', 'info-sheet.js', 'motion.js').map((s) => `<script defer src="${up}assets/js/${s}?v=${assetVer(`assets/js/${s}`)}"></script>
`).join('')}${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>
` : ''}${measureTags(up)}</head>
<body class="sub">
`;
}

// The link to this page in the other language.
function langLink(lang, up, paths, cls) {
  const o = UI[lang].other;
  return `<a class="${cls}" href="${up}${paths[otherLang(lang)]}" hreflang="${o.lang}" lang="${o.lang}" aria-label="${o.name}">(${o.code})</a>`;
}

// The client portal: a lock, drawn to sit with the uppercase labels.
const LOCK = '<svg class="lock" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="3" y="7.2" width="10" height="7.3" rx="1.7"/><path d="M5.3 7.2V5.1a2.7 2.7 0 0 1 5.4 0v2.1"/></svg>';
const portalPath = (lang) => (lang === 'en' ? 'portal/' : 'es/portal/');

function bar(lang, up, paths, current) {
  const t = UI[lang].nav;
  const home = up + UI[lang].dir;
  const link = (href, label, key) => `<a class="ulink" href="${href}"${current === key ? ' aria-current="page"' : ''}>${label}</a>`;
  const studioHref = up + studioPath(lang);
  return `<header class="bar">
  <a class="bar__brand" href="${home}" aria-label="${t.home}">${MARK}<span>Studio CAVA</span></a>
  <nav class="bar__links label" aria-label="${t.aria}">
    ${link(up + projectsPath(lang), t.projects, 'projects')}, ${services.length ? `${link(up + servicesPath(lang), SVT[lang].link, 'services')}, ` : ''}${link(studioHref, t.studio, 'studio')}, ${link(`${home}#contact`, t.contact)}, ${langLink(lang, up, paths, 'ulink lang')}
  </nav>
  <div class="bar__acts">
    <a class="pill portal-btn" href="${up}${portalPath(lang)}" aria-label="${t.portal}"${current === 'portal' ? ' aria-current="page"' : ''}>${LOCK}<span class="portal-btn__t">${t.portalShort}</span></a>
    <a class="btn btn--dark bar__cta" href="${home}#enquiry">${t.cta} <span class="btn__dot" aria-hidden="true"></span></a>
  </div>
</header>
`;
}

function contact(lang, waText, up = null, q = '', o = null) {
  const t = { ...UI[lang].reach, ...(o ?? {}) };
  return `<section class="reach grid" aria-labelledby="reach-title">
  <span class="label reach__label" id="reach-title">${t.label}</span>
  <div class="reach__main">
    <p class="h3">${t.text}</p>
${t.sub ? `    <p class="large reach__sub">${t.sub}</p>\n` : ''}    <div class="reach__actions">
      <a class="btn btn--dark" href="${wa(waText)}" target="_blank" rel="noopener">WhatsApp ${WHATSAPP_SHOWN} <span class="btn__dot" aria-hidden="true"></span></a>
${up !== null && booking ? `      <a class="btn btn--light" href="${up}${bookPath(lang)}${q}">${BK[lang].link} <span class="btn__dot" aria-hidden="true"></span></a>
` : ''}      <a class="btn btn--light reach__mail" href="mailto:${EMAIL}">${EMAIL} <span class="btn__dot" aria-hidden="true"></span></a>
    </div>
  </div>
</section>
`;
}

function footer(lang, up, paths, { mini = false } = {}) {
  const t = UI[lang].footer;
  const n = UI[lang].nav;
  const o = UI[lang].other;
  const home = up + UI[lang].dir;
  // the client portal's: one line, a sign-in page needs a way to reach the studio and the other language only
  if (mini) return `<footer class="footer footer--mini page">
  <div class="grid footer__bottom label">
    <p>© 2026 Studio CAVA<br>San José, Costa Rica</p>
    <a class="ulink" href="mailto:${EMAIL}">${EMAIL}</a>
    <a class="ulink" href="${wa(UI[lang].wa.general)}" target="_blank" rel="noopener">WhatsApp ${WHATSAPP_SHOWN}</a>
    <a class="ulink" href="${up}${paths[otherLang(lang)]}" hreflang="${o.lang}" lang="${o.lang}">${o.name}</a>
  </div>
</footer>
`;
  return `<footer class="footer page">
  <div class="grid footer__top">
    <div class="footer__brand cq">
      <p class="footer__word" aria-label="CAVA">CAVA</p>
    </div>
    <nav class="footer__nav" aria-label="${t.aria}">
      <span class="label">${t.nav}</span>
      <a class="footer__link" href="${up}${projectsPath(lang)}">${n.projects}</a>
${services.length ? `      <a class="footer__link" href="${up}${servicesPath(lang)}">${SVT[lang].link}</a>
` : ''}      <a class="footer__link" href="${up}${studioPath(lang)}">${n.studio}</a>
      <a class="footer__link" href="${home}#enquiry">${n.contact}</a>
    </nav>
    <div class="footer__info">
      <div>
        <span class="label">${t.studio}</span>
        <p>${t.about}</p>
      </div>
      <div>
        <span class="label">${t.info}</span>
        <dl class="info">
          <div><dt>${t.address}</dt><dd>Barrio Escalante, San José<br>Reserva Conchal, Guanacaste</dd></div>
          <div><dt>W:</dt><dd><a class="ulink" href="${wa(UI[lang].wa.general)}" target="_blank" rel="noopener">${WHATSAPP_SHOWN}</a></dd></div>
          <div><dt>E:</dt><dd><a class="ulink" href="mailto:${EMAIL}">${EMAIL}</a></dd></div>
          <div><dt>${t.hoursKey}</dt><dd>${t.hours}</dd></div>
        </dl>
        <a class="footer__careers ulink" href="mailto:${CAREERS}?subject=Portfolio">${t.careersCta}: ${CAREERS} →</a>
      </div>
      <img class="footer__mark" src="${up}assets/mark.svg" width="56" height="56" alt="">
    </div>
    <div class="footer__more">
${costs || land || permitGuide ? `      <div class="footer__group"><span class="label">${t.tools}</span>
${costs ? `        <a class="ulink" href="${up}${estimatorPath(lang)}">${ET[lang].link}</a>
` : ''}${land ? `        <a class="ulink" href="${up}${landPath(lang)}">${LT[lang].link}</a>
` : ''}${permitGuide ? `        <a class="ulink" href="${up}${permitPath(lang)}">${PR[lang].link}</a>
` : ''}      </div>
` : ''}      <div class="footer__group"><span class="label">${t.cr}</span>
        <a class="ulink" href="${up}${townsPath(lang)}">${t.where}</a>
${guides.length ? `        <a class="ulink" href="${up}${guidesIndexPath(lang)}">${GT[lang].guides}</a>
` : ''}      </div>
      <div class="footer__group"><span class="label">${t.more}</span>
${identity ? `        <a class="ulink" href="${up}${identityPath(lang)}">${esc(identity[lang].footer)}</a>
` : ''}${books ? `        <a class="ulink" href="${up}${libraryPath(lang)}">${lang === 'en' ? 'Library' : 'Biblioteca'}</a>
` : ''}        <a class="ulink" href="${up}${portalPath(lang)}">${n.portal}</a>
      </div>
      ${elsewhereGroup(lang, up)}
    </div>
  </div>
  <div class="grid footer__bottom label">
    <p>© 2026 Studio CAVA<br>San José, Costa Rica</p>
    <p>cava.design · <a class="ulink" href="${up}${privacyPath(lang)}">${lang === 'en' ? 'Privacy' : 'Privacidad'}</a>${reviews.length ? ` · <a class="ulink footer__rv" href="${up}${reviewsPath(lang)}">${RV[lang].link}</a>` : ''}</p>
    <a class="ulink" href="${up}${paths[otherLang(lang)]}" hreflang="${o.lang}" lang="${o.lang}">${o.name}</a>
    <a class="ulink" href="#top">${t.top}</a>
  </div>
</footer>
`;
}

const waButton = (lang, text) => `<a class="wa is-on" href="${wa(text)}" target="_blank" rel="noopener" aria-label="${UI[lang].wa.aria}">
  ${WA_ICON}
  <span class="wa__label label">WhatsApp</span>
</a>
`;

const end = '</body>\n</html>\n';
const upFrom = (path) => '../'.repeat(path.split('/').filter(Boolean).length);

// ---------- /projects/ and /es/proyectos/ ----------
// the name on the image (the home's mosaic and the projects page): the name, then type and town (no number); the town is left out
// when the name already says it
const imgCapPlace = (lang, p) => (tr(lang, p, 'location') || '').split(',').map((t) => t.trim()).find((t) => t && !p.name.includes(t)) ?? '';
const imgCap = (lang, p, k) => { const place = imgCapPlace(lang, p); return `<span class="mtile__cap label"><span class="mtile__name">${esc(p.name)}</span><span class="mtile__meta"><span class="card__meta">${esc(tr(lang, p, 'type'))}</span>${place ? `<span aria-hidden="true">, </span><span class="mtile__place">${esc(place)}</span>` : ''}</span></span>`; };

function indexPage(lang) {
  const t = UI[lang];
  const paths = { en: projectsPath('en'), es: projectsPath('es') };
  const up = upFrom(paths[lang]);
  // the grid with even 6 px gutters and the name on the image, like the home's mosaic (2026-10-21)
  const cards = projects.map((p, i) => `    <li class="card">
      <a class="card__link" href="${p.slug}/">
        <span class="card__media">${picture(up, p.slug, 1, altOf(lang, p, 1), '(min-width: 768px) 48vw, 92vw')}</span>
        ${imgCap(lang, p, i + 1)}
      </a>
    </li>`).join('\n');
  return head(lang, {
    title: t.index.title,
    description: t.index.description(projects.length),
    paths,
    image: `${imgBase(projects[0].slug, 1)}-1600.webp`,
    up,
  }) + `<div id="top"></div>
${bar(lang, up, paths, 'projects')}
<main class="page">
  <section class="plist cq" aria-labelledby="plist-title">
    <div class="plist__head">
      <h1 class="display" id="plist-title"><span>${t.index.h1}</span></h1>
      <span class="display plist__count" aria-hidden="true">(${pad(projects.length)})</span>
    </div>
${pindex ? `    <p class="plist__idx label"><a class="ulink" href="${lang === 'en' ? 'index/' : 'indice/'}">${lang === 'en' ? `Index of all ${pindex.items.length} projects` : `Índice de los ${pindex.items.length} proyectos`} →</a></p>
` : ''}    <ol class="cards cards--tight">
${cards}
    </ol>
  </section>
${contact(lang, t.wa.projects, up)}</main>
${footer(lang, up, paths)}${waButton(lang, t.wa.projects)}${end}`;
}

// Cards that link to projects, three across on wide screens. `items` = [{ p, meta }].
function projectCards(lang, up, items) {
  return `      <ol class="cards cards--three">
${items.map(({ p, meta }) => `        <li class="card">
          <a class="card__link" href="${up}${projectPath(lang, p.slug)}">
            <span class="card__media">${picture(up, p.slug, 1, altOf(lang, p, 1), '(min-width: 768px) 31vw, 92vw')}</span>
            <span class="card__cap label"><span class="card__name">${esc(p.name)}</span><span class="card__meta">${esc(meta)}</span></span>
          </a>
        </li>`).join('\n')}
      </ol>
`;
}
const placeOf = (lang, p) => (tr(lang, p, 'location') ?? tr(lang, p, 'type')).split(',')[0];
// Projects like this one: the same typology first, then the closest.
const similar = (p, n = 3) => projects.filter((o) => o.slug !== p.slug)
  .map((o) => ({ o, score: (o.typology === p.typology ? 0 : 1e5) + km(p.coords, o.coords) }))
  .sort((a, b) => a.score - b.score).slice(0, n).map(({ o }) => o);

// ---------- /projects/<slug>/ and /es/proyectos/<slug>/ ----------
const FACTS = ['location', 'year', 'status', 'siteArea', 'builtArea'];
const TEAM_ROLES = { architecture: { en: 'Architecture', es: 'Arquitectura' }, engineering: { en: 'Engineering', es: 'Ingeniería' }, visualization: { en: 'Visualization', es: 'Visualización' }, photography: { en: 'Photography', es: 'Fotografía' } };
const AREAS = new Set(['siteArea', 'builtArea']);
// Areas are kept in m²; the sheet adds square feet (1 m² = 10.7639 ft²), rounded to 10 because the metres are round figures too.
const group = (lang, n) => (lang === 'en' ? n.toLocaleString('en-US') : n >= 10000 ? n.toLocaleString('en-US').replace(/,/g, '\u00a0') : String(n));
const area = (lang, m2) => `${group(lang, m2)} m² (${group(lang, Math.round((m2 * 10.7639) / 10) * 10)} ft²)`;

function mapFigure(lang, p) {
  const t = UI[lang].map;
  const [lng, lat] = p.coords;
  const location = tr(lang, p, 'location');
  const place = location ? location.split(',').slice(0, 2).join(',') : 'Guanacaste';
  const label = p.pin === 'placeholder' ? t.tbc : place;
  return `      <figure class="pmap" data-pmap data-lng="${lng}" data-lat="${lat}" data-label="${esc(label)}" data-pin="${p.pin}">
        <div class="pmap__canvas" role="img" aria-label="${esc(p.pin === 'placeholder' ? t.ariaPlaceholder(p.name) : t.aria(p.name, place))}"></div>
        <figcaption class="pmap__cap label"><span>${t.label}</span><span>${esc(label)}</span>${p.pin === 'approximate' ? `<span class="pmap__note">${t.approximate}</span>` : ''}</figcaption>
${p.pin === 'placeholder' ? `        <p class="note pmap__ph">${t.placeholderNote}</p>\n` : ''}${townLink(lang, p)}${exprFor(p.slug).map((x) => `        <p class="label pmap__town"><a class="ulink" href="../../${lang === 'es' ? '../' : ''}${exprPath(lang, x)}">${esc(x.projectLink[lang])} →</a></p>\n`).join('')}      </figure>
`;
}

// The town page nearest a project, when it is close enough to be the same place (not for placeholder pins).
function nearTown(p) {
  if (p.pin === 'placeholder') return null;
  const [best] = towns.map((t) => ({ t, km: km(p.coords, townData.towns[t.slug].coords) })).sort((a, b) => a.km - b.km);
  return best && best.km <= 25 ? best : null;
}
function townLink(lang, p) {
  const best = nearTown(p);
  if (!best) return '';
  return `        <p class="label pmap__town"><a class="ulink" href="../../${lang === 'es' ? '../' : ''}${townPath(lang, best.t.slug)}">${TT[lang].kicker} ${esc(best.t.name)} →</a></p>\n`;
}

// The house typologies of a master plan as axonometric volumes, all at one scale and standing on one
// baseline, so they read from the smallest to the largest. boxes: [x, y, z, length, width, height] in
// metres; pools: [x, y, length, width] at ground level.
function typologyAxos(list) {
  // Each typology is one prism: an orthogonal footprint (plan, metres) extruded to h, with a line at each
  // floor; pools are flat at ground level. One scale and one baseline for all, so they read in order.
  const C = Math.cos(Math.PI / 6), S = Math.sin(Math.PI / 6);
  const P = (x, y, z) => [(x - y) * C, (x + y) * S - z];
  const PLATE = 1.5;
  const extent = (t) => {
    const xs = [], ys = [];
    const xmax = Math.max(...t.plan.map((q) => q[0]), ...t.pools.map((q) => q[0] + q[2])) + PLATE;
    const ymax = Math.max(...t.plan.map((q) => q[1]), ...t.pools.map((q) => q[1] + q[3])) + PLATE;
    for (const [x, y] of [[-PLATE, -PLATE], [xmax, -PLATE], [xmax, ymax], [-PLATE, ymax]]) { const [u, v] = P(x, y, 0); xs.push(u); ys.push(v); }
    for (const [x, y] of t.plan) { const [u, v] = P(x, y, t.h); xs.push(u); ys.push(v); }
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), xmax, ymax };
  };
  const ex = list.map(extent);
  const W = Math.max(...ex.map((e) => e.x1 - e.x0)) + 2, H = Math.max(...ex.map((e) => e.y1 - e.y0)) + 2;
  const shade = (hex, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k)).toString(16).padStart(2, '0')).join('');
  const path = (pts) => `M${pts.map(([u, v]) => `${u.toFixed(2)} ${v.toFixed(2)}`).join('L')}Z`;
  return list.map((t, i) => {
    const e = ex[i];
    const dx = (W - (e.x1 - e.x0)) / 2 - e.x0, dy = H - 1 - e.y1;
    const Q = (x, y, z) => { const [u, v] = P(x, y, z); return [u + dx, v + dy]; };
    let g = `<path class="tyx__plate" d="${path([Q(-PLATE, -PLATE, 0), Q(e.xmax, -PLATE, 0), Q(e.xmax, e.ymax, 0), Q(-PLATE, e.ymax, 0)])}" fill="none"/>`;
    for (const [x, y, l, w] of t.pools) g += `<path class="tyx__pool" d="${path([Q(x, y, 0), Q(x + l, y, 0), Q(x + l, y + w, 0), Q(x, y + w, 0)])}" fill="#8fd3d6"/>`;
    // the walls that face the viewer (outward normal +x or +y), the farthest first
    const pts = t.plan, n = pts.length;
    const ccw = pts.reduce((a, p, k) => a + p[0] * pts[(k + 1) % n][1] - pts[(k + 1) % n][0] * p[1], 0) > 0;
    const walls = [];
    for (let k = 0; k < n; k++) {
      const [x1, y1] = pts[k], [x2, y2] = pts[(k + 1) % n];
      const nx = ccw ? y2 - y1 : y1 - y2, ny = ccw ? x1 - x2 : x2 - x1;    // outward normal
      if (nx + ny <= 0) continue;
      walls.push({ a: [x1, y1], b: [x2, y2], depth: (x1 + x2 + y1 + y2) / 2, k: nx > 0 ? 0.4 : 0.22 });
    }
    walls.sort((p, q) => p.depth - q.depth);
    for (const w of walls) {
      g += `<path class="tyx__f" d="${path([Q(...w.a, 0), Q(...w.b, 0), Q(...w.b, t.h), Q(...w.a, t.h)])}" fill="${shade(t.color, w.k)}"/>`;
      for (const z of t.floors ?? []) g += `<path class="tyx__fl" d="M${Q(...w.a, z).map((v) => v.toFixed(2)).join(' ')}L${Q(...w.b, z).map((v) => v.toFixed(2)).join(' ')}"/>`;
    }
    g += `<path class="tyx__f" d="${path(pts.map(([x, y]) => Q(x, y, t.h)))}" fill="${t.color}"/>`;
    return `<svg class="tyx__svg" viewBox="0 0 ${W.toFixed(1)} ${H.toFixed(1)}" role="img" aria-hidden="true">${g}</svg>`;
  });
}

// A project with a site analysis opens on every view of it at once: a matrix on black, plan above and
// axonometric below; each view opens that layer in the analysis further down (analysis.js).
function coverMatrix(lang, up, p) {
  const an = p.analysis;
  // the views of every layer drawn in both views, one module; a layer drawn in plan only (the master plan)
  // closes the typologies row instead, as the result of the analysis
  const shared = an.layers.filter((l) => !l.views);
  const mp = an.layers.find((l) => l.views);
  return `<figure class="proj__cover pmx" aria-label="${esc(lang === 'en' ? `${p.name}: every view of the site analysis` : `${p.name}: todas las vistas del análisis del terreno`)}">
      <div class="pmx__grid" style="--n: ${shared.length}">
${an.views.map((v) => `        <p class="label pmx__row">(${esc(v[lang])})</p>\n` + shared.map((l, i) => { const k = `${p.slug}/a-${v.key}-${l.key}`; const [w, h] = sizes[k]; return `        <button class="pmx__cell" type="button" data-anl-go="${v.key} ${l.key}"><img src="${up}assets/img/projects/${p.slug}/a-${v.key}-${l.key}.webp?v=${assetVer(`assets/img/projects/${p.slug}/a-${v.key}-${l.key}.webp`)}" width="${w}" height="${h}" decoding="async" fetchpriority="${i < 4 ? 'high' : 'auto'}" alt="${esc(`${l[lang].name}, ${v[lang].toLowerCase()}`)}"><span class="label pmx__cap"><span>${pad(i + 1)}</span>${esc(l[lang].name)}</span></button>`; }).join('\n')).join('\n')}
${an.typologies ? (() => { const svgs = typologyAxos(an.typologies); const tot = an.typologies.reduce((a, t) => a + t.area * t.units, 0); const units = an.typologies.reduce((a, t) => a + t.units, 0); const num = (n) => (lang === 'en' ? n.toLocaleString('en-US') : String(n)); return `        <p class="label pmx__row">(${lang === 'en' ? 'Typologies' : 'Tipologías'})<span class="pmx__tot">${units} ${lang === 'en' ? 'houses' : 'casas'}, ${num(tot)} m²</span></p>
        <div class="pmx__tys">
${an.typologies.map((t, i) => `        <button class="pmx__ty" type="button" data-anl-go="plan modules"><span class="tyx">${svgs[i]}</span><span class="pmx__tyhead"><span class="pmx__tyname"><i style="--c: ${t.color}"></i>${lang === 'en' ? 'Typology' : 'Tipología'} ${t.key}</span><b>×${t.units}</b></span><span class="pmx__tyarea">${t.area} m²<span> · ${num(t.area * t.units)} m² ${lang === 'en' ? 'in all' : 'en total'}</span></span><span class="pmx__typrog">${esc(t[lang])}</span></button>`).join('\n')}
${mp ? (() => { const k = `${p.slug}/a-plan-${mp.key}`; const [w, h] = sizes[k]; const ha = (p.siteArea / 10000).toFixed(1); return `        <button class="pmx__ty pmx__mp" type="button" data-anl-go="plan ${mp.key}"><span class="tyx tyx--img"><img src="${up}assets/img/projects/${p.slug}/a-plan-${mp.key}.webp?v=${assetVer(`assets/img/projects/${p.slug}/a-plan-${mp.key}.webp`)}" width="${w}" height="${h}" loading="lazy" decoding="async" alt="${esc(mp[lang].name)}"></span><span class="pmx__tyhead"><span class="pmx__tyname">${esc(mp[lang].name)}</span><b>${ha} ha</b></span><span class="pmx__tyarea">${num(p.builtArea)} m²<span> ${lang === 'en' ? 'built' : 'construidos'}</span></span><span class="pmx__typrog">${lang === 'en' ? `${units} houses and ${an.amenities?.length ?? 0} shared buildings on one road` : `${units} casas y ${an.amenities?.length ?? 0} edificios comunes sobre una sola calle`}</span></button>`; })() : ''}
        </div>
${an.amenities ? `        <p class="label pmx__row">(${lang === 'en' ? 'Amenities' : 'Amenidades'})<span class="pmx__tot">${an.amenities.length} ${lang === 'en' ? 'shared buildings' : 'edificios comunes'}, ${num(an.amenities.reduce((a, m) => a + m.area, 0))} m²</span></p>
${an.amenities.map((m) => `        <button class="pmx__am" type="button" data-anl-go="plan modules"><span class="pmx__amname">${esc(m[lang].name)}</span><span class="pmx__tyarea">${m.area} m²</span><span class="pmx__typrog">${esc(m[lang].text)}</span></button>`).join('\n')}` : ''}`; })() : ''}
      </div>
    </figure>`;
}

// a project's place in a few words for its title: the town and the province (or the region and the country
// abroad), without a part that repeats the project's own name or a note like "across from Bar El Vaquero"
const PROVINCES = new Set(['Guanacaste', 'Alajuela', 'San José', 'Puntarenas', 'Limón', 'Heredia', 'Cartago']);
function shortPlace(lang, p) {
  const parts = String(tr(lang, p, 'location') ?? '').split(',').map((x) => x.trim()).filter((x) => x && /^[A-ZÁÉÍÓÚÑ]/.test(x) && x !== p.name);
  if (parts.length < 2) return parts[0] ?? 'Costa Rica';
  return parts.slice(-2).join(', ');
}
function projectPage(lang, p, i) {
  const t = UI[lang];
  const s = t.project;
  const paths = { en: projectPath('en', p.slug), es: projectPath('es', p.slug) };
  const up = upFrom(paths[lang]);
  const next = projects[(i + 1) % projects.length];
  const type = tr(lang, p, 'type');
  const rows = [
    [s.rows.project, p.name],
    [s.rows.type, type],
    [s.rows.typology, tr(lang, p, 'typology')],
    // every status is shown, "In progress" included (2026-12-08, Carlos); the home still puts built work first
    // an area still being worked out ("approx": ["builtArea"]) says so
    ...FACTS.map((k) => [s.rows[k], AREAS.has(k) && p[k] != null ? `${p.approx?.includes(k) ? (lang === 'en' ? 'About ' : 'Aprox. ') : ''}${area(lang, p[k])}` : tr(lang, p, k)]),
    // the team: who drew it, and who worked on it with us
    ...Object.entries(p.team ?? {}).map(([role, names]) => [TEAM_ROLES[role][lang], names.join(', ')]),
  // a fact the studio does not have yet (no site area, say) is left out, not shown as "to be confirmed" (Carlos, 2026-12-09)
  ].filter(([, v]) => v != null && v !== '').map(([k, v]) => `        <div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('\n')
    // press about this project (data/press.json), then where it is published (Houzz, Archello...): links out
    // one Press row, every outlet that featured the project in it (the details are on /press/)
    + ((pp) => (pp.length ? `\n        <div><dt>${lang === 'en' ? 'Press' : 'Prensa'}</dt><dd>${pp.map((pr) => `<a class="ulink" href="${esc(pr.url)}" target="_blank" rel="noopener" title="${esc(pr[lang].kind)}, ${lang === 'en' ? pressMonth(lang, pr.date) : pressMonth(lang, pr.date).toLowerCase()}">${esc(pr.outlet)} ↗</a>`).join(', ')}</dd></div>` : ''))(press.filter((pr) => pr.project === p.slug))
    + (p.published?.length ? `\n        <div><dt>${lang === 'en' ? 'Published in' : 'Publicado en'}</dt><dd>${p.published.map((x) => `<a class="ulink" href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name)} ↗</a>`).join(', ')}</dd></div>` : '');
  const placeholders = false;   // rows without a value are left out, so the sheet needs no note about them
  // the gallery: every image after the cover, except those shown in the day/night comparison
  const cmp = p.compare ?? null;
  const rest = p.images.map((_, j) => j + 1).filter((n) => n > 1 && !cmp?.images.includes(n) && !p.images[n - 1].plan);
  // a numbered plan, with its key beside it in the page's language. With a plate (the studio's titled
  // sheet, key included) a wide screen shows the plate in the page's language; a phone keeps the bare
  // plan, larger, with the key in text under it.
  const planLabel = (im) => esc(im[lang === 'en' ? 'label' : 'label_es'] ?? (lang === 'en' ? '(Site plan)' : '(Planta de conjunto)'));
  // numbered as on the drawing: a floor can carry on from the one below (keyFrom)
  const planKey = (im) => `<ol>${(im[lang === 'en' ? 'key' : 'key_es'] ?? []).map((k, i) => `<li><b>${(im.keyFrom ?? 1) + i}</b><span>${esc(k)}</span></li>`).join('')}</ol>`;
  // plans laid out in rows (planRows): each plan at its own width (spans of the 12 columns), the keys in
  // text stacked in the columns left over; a plan drawn for that width (desk) on a wide screen, the
  // phone version (file) below 768 px. On a phone each plan is followed by its key.
  const inRows = new Set((p.planRows ?? []).flatMap((r) => r.images));
  const deskSource = (n, vw) => {
    const im = p.images[n - 1], dk = `${p.slug}/${n}-d`, db = up + imgBase(p.slug, `${n}-d`), dv = `?v=${imgVer(dk)}`;
    return im.desk ? `<source media="(min-width: 768px)" srcset="${db}-800.webp${dv} 800w, ${db}-1600.webp${dv} 1600w, ${db}-2400.webp${dv} 2400w, ${db}-3600.webp${dv} 3600w" sizes="${vw}vw" width="${sizes[dk][0]}" height="${sizes[dk][1]}">` : '';
  };
  const planRows = (p.planRows ?? []).map((row) => {
    // a row of plans at one scale (widths = what each covers): they share `span` columns in proportion,
    // each captioned, and the keys that exist stack beside them
    if (row.widths) {
      const total = row.widths.reduce((a, b) => a + b, 0);
      const keyed = row.images.filter((n) => p.images[n - 1].key);
      return `    <section class="prow grid" aria-label="${lang === 'en' ? 'Plans' : 'Planos'}">
      <div class="prow__img prow__set" style="--c: 1 / span ${row.span}; --r: 1 / span ${Math.max(1, keyed.length)}">
${row.images.map((n, i) => { const im = p.images[n - 1]; return `        <figure class="prow__fig" style="--w: ${row.widths[i]}"><picture>${deskSource(n, Math.round((row.span / 12) * 96 * row.widths[i] / total))}${picture(up, p.slug, n, altOf(lang, p, n), '100vw')}</picture>${im.caption ? `<figcaption class="label prow__cap">${esc(im[lang === 'en' ? 'caption' : 'caption_es'])}</figcaption>` : ''}</figure>`; }).join('\n')}
      </div>
${keyed.map((n, i) => `      <div class="pplan__key prow__key" style="--c: ${Math.min(row.span + 2, 10)} / -1; --r: ${i + 1}"><p class="label">${planLabel(p.images[n - 1])}</p>${planKey(p.images[n - 1])}</div>`).join('\n')}
    </section>
`;
    }
    const keyStart = Math.min(row.spans.reduce((a, b) => a + b, 0) + 2, 10);   // keys get at least three columns
    let col = 1;
    return `    <section class="prow grid" aria-label="${lang === 'en' ? 'Plans' : 'Planos'}">
${row.images.map((n, i) => {
      const im = p.images[n - 1], span = row.spans[i];
      const dk = `${p.slug}/${n}-d`, db = up + imgBase(p.slug, `${n}-d`), dv = im.desk ? `?v=${imgVer(dk)}` : '';
      const vw = Math.round((span / 12) * 96);
      const desk = im.desk ? `<source media="(min-width: 768px)" srcset="${db}-800.webp${dv} 800w, ${db}-1600.webp${dv} 1600w, ${db}-2400.webp${dv} 2400w, ${db}-3600.webp${dv} 3600w" sizes="${vw}vw" width="${sizes[dk][0]}" height="${sizes[dk][1]}">` : '';
      const out = `      <div class="prow__img" style="--c: ${col} / span ${span}; --r: 1 / span ${row.images.length}"><picture>${desk}${picture(up, p.slug, n, altOf(lang, p, n), '100vw')}</picture></div>
      <div class="pplan__key prow__key" style="--c: ${keyStart} / -1; --r: ${i + 1}"><p class="label">${planLabel(im)}</p>${planKey(im)}</div>`;
      col += span;
      return out;
    }).join('\n')}
    </section>
`;
  }).join('');
  // site analysis: the layers of each view stacked in one frame on black, switched in place (analysis.js)
  const an = p.analysis;
  const analysis = an ? (() => {
    const n = an.layers.length;
    const first = Math.max(0, an.layers.findIndex((l) => l.key === an.start));   // the layer the section opens on
    const inView = (l, v) => !l.views || l.views.includes(v.key);                    // a layer drawn in some views only (the collage: plan)
    const frame = (v) => { const [w, h] = sizes[`${p.slug}/a-${v.key}-${an.layers[0].key}`]; return `        <div class="anl__frame${v === an.views[0] ? ' is-on' : ''}" data-anl-frame="${v.key}" style="--ratio: ${(w / h).toFixed(3)}">
${v.key === 'plan' && an.amenities ? `          <div class="anl__notes" data-anl-notes="modules modules-runoff" style="--ar: ${(w / h).toFixed(4)}"><div class="anl__notebox">${an.amenities.map((m) => `<span class="anl__pin${m.side === 'left' ? ' is-left' : ''}" style="left: ${(m.x * 100).toFixed(1)}%; top: ${(m.y * 100).toFixed(1)}%"><i></i><span class="label">${esc(m[lang].name)}</span></span>`).join('')}</div></div>\n` : ''}
${an.layers.filter((l) => inView(l, v)).map((l) => { const i = an.layers.indexOf(l); const k = `${p.slug}/a-${v.key}-${l.key}`; const [lw, lh] = sizes[k]; return `          <img class="anl__img${i === first ? ' is-on' : ''}" data-anl-img="${l.key}" src="${up}assets/img/projects/${p.slug}/a-${v.key}-${l.key}.webp?v=${assetVer(`assets/img/projects/${p.slug}/a-${v.key}-${l.key}.webp`)}" width="${lw}" height="${lh}" ${i === first && v === an.views[0] ? '' : 'loading="lazy" '}decoding="async" alt="${esc(`${l[lang].name}, ${v[lang].toLowerCase()}`)}">`; }).join('\n')}
        </div>`; };
    return `    <section class="anl" aria-labelledby="anl-title" data-anl${an.then ? ` data-anl-then="${an.then}"` : ''}>
      <div class="anl__head grid">
        <h2 class="label anl__label" id="anl-title">${lang === 'en' ? '(Site analysis)' : '(Análisis del terreno)'}</h2>
        <p class="h3 anl__lead">${esc(an.lead[lang])}</p>
        <p class="anl__note">${esc(an.lead[`note_${lang}`])}</p>
      </div>
      <div class="anl__body grid">
        <ol class="anl__list" role="tablist" aria-label="${lang === 'en' ? 'Layers' : 'Capas'}">
${an.layers.map((l, i) => `          <li><button class="anl__tab" type="button" role="tab" aria-selected="${i === first}" data-anl-layer="${l.key}"${l.views ? ` data-anl-views="${l.views.join(' ')}"` : ''} data-text="${esc(l[lang].text)}"><span class="anl__n">${pad(i + 1)}</span><span>${esc(l[lang].name)}</span></button></li>`).join('\n')}
        </ol>
        <div class="anl__main">
          <div class="anl__stage">
${an.views.map(frame).join('\n')}
${an.layers.map((l, i) => { const L = l.legend; if (!L) return `            <p class="label anl__legend${i === first ? ' is-on' : ''}" data-anl-legend="${l.key}" aria-hidden="true"></p>\n`; const inner = L.ramp ? `<span class="anl__lo">${esc(L[lang][0])}</span><span class="anl__ramp"></span><span class="anl__hi">${esc(L[lang][1])}</span>` : L.keys.map((k) => `<span class="anl__key"><i style="${k.line ? `--c: ${k.line}` : `--c: ${k.box}`}" class="${k.line ? 'is-line' : 'is-box'}"></i>${esc(k[lang])}${k.sub ? `<b class="anl__sub">${esc(k.sub)}</b>` : ''}</span>`).join(''); return `            <p class="label anl__legend${i === first ? ' is-on' : ''}" data-anl-legend="${l.key}" aria-hidden="true">${inner}</p>\n`; }).join('')}            <p class="label anl__tag" aria-hidden="true"><span data-anl-count>${pad(first + 1)}/${pad(n)}</span><span data-anl-name>${esc(an.layers[first][lang].name)}</span></p>
          </div>
          <div class="anl__foot">
            <p class="anl__text" data-anl-text aria-live="polite">${esc(an.layers[first][lang].text)}</p>
            <div class="anl__views" role="group" aria-label="${lang === 'en' ? 'View' : 'Vista'}"><button class="anl__play label" type="button" data-anl-play data-pause="${lang === 'en' ? 'Pause' : 'Pausa'}" data-resume="${lang === 'en' ? 'Play' : 'Reproducir'}" aria-pressed="false">${lang === 'en' ? 'Pause' : 'Pausa'}</button>${an.views.map((v, i) => `<button class="anl__view label" type="button" aria-pressed="${i === 0}" data-anl-view="${v.key}">${esc(v[lang])}</button>`).join('')}</div>
          </div>
        </div>
      </div>
    </section>
`;
  })() : '';
  // drawings and views (elevation, axonometrics): small, two to a row, captioned
  const views = p.views?.length ? `    <section class="pview" aria-labelledby="pview-title">
      <h2 class="label" id="pview-title">${lang === 'en' ? '(Drawings)' : '(Dibujos)'}</h2>
      <div class="pview__grid">
${p.views.map((v) => `        <figure class="pview__fig">${picture(up, p.slug, `d-${v.id}`, lang === 'en' ? v.alt : v.alt_es, '(min-width: 768px) 32vw, 92vw')}<figcaption class="label pview__cap">${esc(v[lang])}</figcaption></figure>`).join('\n')}
      </div>
    </section>
` : '';
  // design iterations (vector SVGs): the schemes tried, small and in a row, all alike
  const it = p.iterations;
  const iterations = it ? `    <section class="iter" aria-labelledby="iter-title">
      <h2 class="label" id="iter-title">${lang === 'en' ? '(Iteration process and selection)' : '(Proceso de iteración y selección)'}</h2>
      <ol class="iter__list">
${it.files.map((f, i) => {
    const L = String.fromCharCode(65 + i);
    const date = new Date(`${it.dates[i]}T12:00:00Z`).toLocaleDateString(lang === 'en' ? 'en-GB' : 'es-CR', { day: 'numeric', month: 'short', timeZone: 'UTC' }).replace('.', '');
    const rel = `assets/img/projects/${p.slug}/${f}`;
    const [, w, h] = readFileSync(join(SITE, rel), 'utf8').match(/width="(\d+)" height="(\d+)"/);
    return `        <li class="iter__item"><img src="${up}${rel}?v=${assetVer(rel)}" width="${w}" height="${h}" loading="lazy" decoding="async" alt="${esc(lang === 'en' ? `Site plan, iteration ${L}` : `Planta de conjunto, iteración ${L}`)}"><p class="label iter__cap"><span>${L}</span><span class="iter__date">${date}</span></p></li>`;
  }).join('\n')}
      </ol>
    </section>
` : '';
  const plans = p.images.map((im, j) => [im, j + 1]).filter(([im, n]) => im.plan && !inRows.has(n)).map(([im, n]) => {
    const pk = `${p.slug}/${n}-${lang}`, pb = up + imgBase(p.slug, `${n}-${lang}`), pv = `?v=${imgVer(pk)}`;
    const plate = im.plate ? `<source media="(min-width: 768px)" srcset="${pb}-800.webp${pv} 800w, ${pb}-1600.webp${pv} 1600w, ${pb}-2400.webp${pv} 2400w, ${pb}-3600.webp${pv} 3600w" sizes="86vw" width="${sizes[pk][0]}" height="${sizes[pk][1]}">` : '';
    // a plan drawn on a ground tone (im.ground) sits on a full-bleed band of that tone, so the sheet has no edge
    const pst = [im.plateWidth ? `--pw: ${im.plateWidth}` : '', im.ground ? `--ground: ${im.ground}` : ''].filter(Boolean).join('; ');
    return `    <figure class="pplan grid${im.plate ? ' pplan--plate' : ''}${im.ground ? ' pplan--ground' : ''}"${pst ? ` style="${pst}"` : ''}>
      <div class="pplan__img">${im.plate ? `<picture>${plate}${picture(up, p.slug, n, altOf(lang, p, n), '100vw')}</picture>` : picture(up, p.slug, n, altOf(lang, p, n), '(min-width: 768px) 64vw, 100vw')}</div>
      <figcaption class="pplan__key"><p class="label">${esc(im[lang === 'en' ? 'label' : 'label_es'] ?? (lang === 'en' ? '(Site plan)' : '(Planta de conjunto)'))}</p><ol>${(im[lang === 'en' ? 'key' : 'key_es'] ?? []).map((k, i) => `<li><b>${(im.keyFrom ?? 1) + i}</b><span>${esc(k)}</span></li>`).join('')}</ol></figcaption>
    </figure>
`;
  }).join('');
  // construction drawings, small, in one row that the arrows walk (project.js). The drawings of a part of
  // the house share one scale: what each covers on site (span, in metres) sets its width, so the tallest
  // of the part takes the row's height (--H) and the others stand shorter beside it (--k).
  const nDraw = p.drawings?.reduce((a, set) => a + set.items.length, 0) ?? 0;
  const drawings = nDraw ? `    <section class="pdraw" aria-labelledby="pdraw-title" data-carousel>
      <div class="pdraw__head">
        <h2 class="label" id="pdraw-title">${lang === 'en' ? '(Drawings)' : '(Planos)'}</h2>
        <p class="label pdraw__count" aria-hidden="true"><span data-car-at>01</span>/${pad(nDraw)}</p>
        <div class="pdraw__nav">
          <button class="pdraw__arrow" type="button" data-car-step="-1" aria-label="${lang === 'en' ? 'Previous drawing' : 'Plano anterior'}" disabled><svg viewBox="0 0 48 24" aria-hidden="true" focusable="false"><path d="M47 12H2M13 1 2 12l11 11"/></svg></button>
          <button class="pdraw__arrow" type="button" data-car-step="1" aria-label="${lang === 'en' ? 'Next drawing' : 'Plano siguiente'}"><svg viewBox="0 0 48 24" aria-hidden="true" focusable="false"><path d="M1 12h45M35 1l11 11-11 11"/></svg></button>
        </div>
      </div>
      <ol class="pdraw__track" data-car-track tabindex="0" aria-label="${lang === 'en' ? 'Drawings: the arrows or a sideways swipe move along them' : 'Planos: las flechas o un deslizamiento lateral los recorren'}">
${p.drawings.map((set) => {
    const dims = set.items.map((d) => { const [w, h] = sizes[`${p.slug}/d-${d.id}`]; return { ar: w / h, tall: (d.span * h) / w }; });
    const top = Math.max(...dims.map((x) => x.tall));
    return set.items.map((d, i) => {
      const { ar, tall } = dims[i], k = tall / top;
      return `        <li class="pdraw__fig${i === 0 ? ' is-set' : ''}" style="--k: ${k.toFixed(3)}; --ar: ${ar.toFixed(3)}">
          <figure>${picture(up, p.slug, `d-${d.id}`, lang === 'en' ? d.alt : d.alt_es, `${(24 * k * ar).toFixed(1)}rem`)}
          <figcaption class="label pdraw__cap"><span>${esc(set[lang])}</span><span class="pdraw__view">${esc(d[lang])}</span></figcaption></figure>
        </li>`;
    }).join('\n');
  }).join('\n')}
      </ol>
    </section>
` : '';
  // Every image in the gallery shares the narrowest image's proportion, so rows line up
  // and wider images are cropped at the sides, never at the top or bottom. An image marked `wide`
  // (a landscape photo among portraits) takes the full width at its own proportion instead, so a
  // photo set alternates one wide image and a pair of upright ones.
  // A run of upright images between two wide ones that cannot be split into pairs opens with a row
  // of three (gallery--rows: a 6-column grid where a pair takes 3 columns each, a trio 2).
  const isWide = (n) => !!p.images[n - 1].wide;
  const pairs = rest.filter((n) => !isWide(n));
  const ratio = Math.min(...(pairs.length ? pairs : rest).map((n) => { const [w, h] = sizes[`${p.slug}/${n}`]; return w / h; }));
  const rowMode = rest.some(isWide);
  const third = new Set();
  if (rowMode) {
    let run = [];
    for (const n of [...rest, null]) {
      if (n != null && !isWide(n)) { run.push(n); continue; }
      if (run.length % 2 === 1 && run.length >= 3) run.slice(0, 3).forEach((m) => third.add(m));
      run = [];
    }
  }
  const itemClass = (n) => (isWide(n) ? ' gallery__item--wide' : third.has(n) ? ' gallery__item--third' : '');
  const itemSizes = (n) => (rest.length === 1 || isWide(n) ? '92vw' : rest.length === 3 || third.has(n) ? '(min-width: 768px) 31vw, 92vw' : '(min-width: 768px) 46vw, 92vw');
  const gallery = rest.length ? `    <section class="gallery${rest.length === 1 ? ' gallery--one' : rest.length === 3 ? ' gallery--three' : ''}${rowMode ? ' gallery--rows' : ''}" style="--ratio: ${ratio.toFixed(3)}" aria-label="${esc(s.more(p.name))}">
${rest.map((n) => `      <figure class="gallery__item${itemClass(n)}">${picture(up, p.slug, n, altOf(lang, p, n), itemSizes(n))}</figure>`).join('\n')}
    </section>
` : '';
  // what a design started from (inspiration): photographs in a row, black and white, credited
  const insp = p.inspiration;
  const inspiration = insp ? `    <section class="pinsp" aria-labelledby="pinsp-title">
      <div class="pinsp__head"><h2 class="label" id="pinsp-title">${lang === 'en' ? '(Inspiration)' : '(Inspiración)'}</h2><p class="pinsp__text">${esc(insp[lang])}</p></div>
      <div class="pinsp__grid">
${insp.photos.map((ph) => `        <figure class="pinsp__fig">${picture(up, p.slug, `i-${ph.id}`, lang === 'en' ? ph.alt : ph.alt_es, '(min-width: 768px) 23vw, 46vw')}<figcaption class="label pinsp__cap">${esc(ph.name)}</figcaption></figure>`).join('\n')}
      </div>
      <p class="note pinsp__credit">${lang === 'en' ? 'Photos' : 'Fotos'}: ${insp.photos.map((ph) => `<a class="ulink" href="${esc(ph.url)}" target="_blank" rel="noopener">${esc(ph.by)}</a>`).join(', ')}. ${lang === 'en' ? 'Public domain, Wikimedia Commons.' : 'Dominio público, Wikimedia Commons.'}</p>
    </section>
` : '';
  // two views of the same place, one over the other, with a divider to drag (compare.js)
  const compare = cmp ? (() => {
    const [a, b] = cmp.images, [la, lb] = cmp[lang];
    const [w, h] = sizes[`${p.slug}/${a}`];
    return `    <figure class="compare" style="--ratio: ${(w / h).toFixed(3)}">
      <div class="compare__frame" data-compare style="--pos: 50%">
        ${picture(up, p.slug, b, altOf(lang, p, b), '(min-width: 768px) 96vw, 100vw', { cls: 'compare__img' })}
        <div class="compare__top">${picture(up, p.slug, a, altOf(lang, p, a), '(min-width: 768px) 96vw, 100vw', { cls: 'compare__img' })}</div>
        <span class="compare__tag compare__tag--a label" aria-hidden="true">${esc(la)}</span><span class="compare__tag compare__tag--b label" aria-hidden="true">${esc(lb)}</span>
        <span class="compare__line" aria-hidden="true"><span class="compare__knob"><svg viewBox="0 0 24 12"><path d="M7 1 2 6l5 5M17 1l5 5-5 5"/></svg></span></span>
        <input class="compare__range" type="range" min="0" max="100" value="50" step="0.5" aria-label="${lang === 'en' ? `Drag to compare ${la.toLowerCase()} and ${lb.toLowerCase()}` : `Arrastre para comparar ${la.toLowerCase()} y ${lb.toLowerCase()}`}">
      </div>
      <figcaption class="label compare__cap"><span>${esc(la)} / ${esc(lb)}</span><span class="compare__hint">${lang === 'en' ? 'Drag the line' : 'Arrastre la línea'}</span></figcaption>
    </figure>
`;
  })() : '';
  const waText = t.wa.project(p.name);
  // the search a project can answer: architects in its town (the town page is the one that takes the title);
  // an approved description (data/seo.json) takes its place
  const description = SEO.routes[paths[lang]]?.description || (p.summary?.[lang] ?? s.description(p.name, type, shortPlace(lang, p), nearTown(p)?.t.name));
  const url = `${ORIGIN}/${paths[lang]}`;
  const person = (name) => ({ '@type': /\b(Ingenieros|Engineers?|Studio|S\.A\.)\b/.test(name) ? 'Organization' : 'Person', name });
  // only what the technical sheet says: the people credited, the place, the year and the stage
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Studio CAVA', item: `${ORIGIN}/${t.dir}` },
        { '@type': 'ListItem', position: 2, name: s.crumb, item: `${ORIGIN}/${projectsPath(lang)}` },
        { '@type': 'ListItem', position: 3, name: p.name, item: url } ] },
      { '@type': 'CreativeWork', '@id': `${url}#project`, name: p.name, url, description, inLanguage: t.lang,
        ...(p.alternateName ? { alternateName: p.alternateName } : {}),
        image: `${ORIGIN}/${imgBase(p.slug, 1)}-1600.webp`, genre: p.genre?.[lang] ?? type,
        ...(p.keywords ? { keywords: p.keywords[lang] } : {}),
        locationCreated: ldLocation(lang, p),
        contentLocation: ldLocation(lang, p),
        ...(p.year ? { dateCreated: String(p.year) } : {}),
        ...(p.status ? { creativeWorkStatus: tr(lang, p, 'status') } : {}),
        ...(p.team?.architecture ? { creator: p.team.architecture.map(person) } : {}),
        ...(Object.entries(p.team ?? {}).some(([r]) => r !== 'architecture') ? { contributor: Object.entries(p.team).filter(([r]) => r !== 'architecture').flatMap(([, names]) => names.map(person)) } : {}),
        publisher: { '@id': `${ORIGIN}/#studio` } },
    ],
  };
  return head(lang, {
    title: `${p.name}, ${shortPlace(lang, p)} | Studio CAVA`,
    description,
    paths,
    image: `${imgBase(p.slug, 1)}-1600.webp`,
    up,
    jsonld: ld,
    script: ['project.js', ...(p.compare ? ['compare.js'] : []), ...(p.analysis ? ['analysis.js'] : [])],
  }) + `<div id="top"></div>
${bar(lang, up, paths, 'projects')}
<main class="page">
  <article class="proj" aria-labelledby="proj-title">
    <header class="proj__head cq">
      <p class="label proj__crumb"><a class="ulink" href="../">${s.crumb}</a><span aria-hidden="true">(${pad(i + 1)}/${pad(projects.length)})</span></p>
      <h1 class="display proj__title" id="proj-title">${esc(p.name)}</h1>
${p.subtitle ? `      <p class="large proj__sub">${esc(p.subtitle[lang])}</p>\n` : ''}    </header>
    ${p.analysis ? coverMatrix(lang, up, p) : `<figure class="proj__cover">${picture(up, p.slug, 1, altOf(lang, p, 1), '100vw', { eager: true })}</figure>`}
${p.text ? `    <section class="proj__text grid" aria-labelledby="about-title">
      <h2 class="label tw__label" id="about-title">${p.h2 ? `(${esc(p.h2[lang])})` : s.about}</h2>
${p.text[lang].some((x) => typeof x === 'object')
    // rows: each paragraph in the text column, its note (if any) beside it in the label column
    ? p.text[lang].map((x) => (typeof x === 'object' ? x : { p: x })).map((x) => `${x.note ? `      <p class="label proj__note">(${esc(x.note)})</p>\n` : ''}      <p class="large proj__para">${esc(x.p)}</p>`).join('\n')
    : `      <div class="tw__text">${p.text[lang].map((x) => `<p class="large">${esc(x)}</p>`).join('')}</div>`}
    </section>
` : ''}    <section class="proj__body grid" aria-labelledby="sheet-title">
      <h2 class="label sheet__label" id="sheet-title">${s.sheet}</h2>
      <dl class="sheet">
${rows}
      </dl>
${placeholders ? `      <p class="note sheet__note">${s.tbcNote}</p>\n` : ''}${mapFigure(lang, p)}    </section>
${analysis}${gallery}${inspiration}${compare}${plans}${iterations}${planRows}${views}${drawings}    <section class="related" aria-labelledby="related-title">
      <h2 class="label" id="related-title">${s.similar}</h2>
${projectCards(lang, up, similar(p).map((o) => ({ p: o, meta: placeOf(lang, o) })))}    </section>
    <nav class="next" aria-label="${s.nextAria}">
      <a class="next__link" href="../${next.slug}/">
        <span class="label">${s.next}</span>
        <span class="h3 next__name">${esc(next.name)} →</span>
      </a>
    </nav>
  </article>
${contact(lang, waText, up)}</main>
${footer(lang, up, paths)}${waButton(lang, waText)}${end}`;
}

// A question that opens: the answer slides open and shut (site/assets/js/accordion.js).
const faqItem = (q, a) => `        <details class="faq__item"><summary class="faq__q"><h3>${esc(q)}</h3><span class="faq__sign" aria-hidden="true"></span></summary><div class="faq__a"><p class="large">${a}</p></div></details>`;

// ---------- /studio/identity/ and /es/estudio/identidad/: how the mark was drawn ----------
// Text in data/identity.json; the explorations are SVGs exported from the studio's Illustrator file;
// the diagrams below are drawn here from the mark's geometry: a half circle of radius 100 and the
// triangle (100,0) (200,0) (200,200), which meet at a point at the top.
const IDENTITY_PATH = join(ROOT, 'data', 'identity.json');
const identity = existsSync(IDENTITY_PATH) ? JSON.parse(readFileSync(IDENTITY_PATH, 'utf8')) : null;
const identityPath = (lang) => `${studioPath(lang)}${lang === 'en' ? 'identity' : 'identidad'}/`;
const IDM = { disc: 'M100 0A100 100 0 0 0 100 200Z', tri: 'M100 0H200V200Z', void: 'M100 0V200H200Z' };
const VOID = '#e07b52';
// the word in full, from the Illustrator file (height 176): C, a void (A), V, a void (A), and the closing form
const IDW = { c: 'M88 0A88 88 0 0 0 88 176Z', v: 'M88 0H257.6L175 176Z', end: 'M220.3 0H254.4A88 88 0 0 1 254.4 176H220.3Z', a1: 'M88 0V176H175Z', a2: 'M220.3 79.5L175 176H220.3Z' };
function identityFigures(lang, S, up) {
  const t = (x, y, s, o = '') => `<text x="${x}" y="${y}" class="idn-t"${o}>${s}</text>`;
  const voids = `<div class="idn-pair">
        <svg viewBox="-20 -10 240 270" role="img" aria-label="${esc(S.voids.key)}"><path d="${IDM.void}" fill="${VOID}"/><path d="${IDM.disc}"/><path d="${IDM.tri}"/>
          <path class="idn-tick" d="M50 215v12M133 215v12"/>${t(50, 252, 'C', ' text-anchor="middle"')}${t(133, 252, 'A', ' text-anchor="middle" fill="' + VOID + '"')}</svg>
        <svg viewBox="-12 -10 366 246" role="img" aria-label="${esc(S.voids.text[1])}"><path d="${IDW.a1}" fill="${VOID}"/><path d="${IDW.a2}" fill="${VOID}"/><path d="${IDW.c}"/><path d="${IDW.v}"/><path d="${IDW.end}"/>
          <path class="idn-tick" d="M44 190v12M117 190v12M172 190v12M205 190v12"/>${t(44, 228, 'C', ' text-anchor="middle"')}${t(117, 228, 'A', ' text-anchor="middle" fill="' + VOID + '"')}${t(172, 228, 'V', ' text-anchor="middle"')}${t(205, 228, 'A', ' text-anchor="middle" fill="' + VOID + '"')}</svg>
      </div>
      <p class="note idn-key"><i style="background:#080807"></i><i style="background:${VOID}"></i>${esc(S.voids.key)}</p>`;
  // Rubin's vase, redrawn: two profiles; the space between them is the vase
  const P = [[84, 0], [86, 34], [93, 64], [86, 80], [106, 102], [93, 115], [98, 127], [92, 136], [97, 147], [87, 163], [93, 180], [77, 202], [79, 260]];
  const smooth = (pts) => pts.slice(1).map((p, i) => { const a = pts[i - 1] ?? pts[i], b = pts[i], c = p, d = pts[i + 2] ?? p; return `C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (d[0] - b[0]) / 6).toFixed(1)} ${(c[1] - (d[1] - b[1]) / 6).toFixed(1)} ${c[0]} ${c[1]}`; }).join('');
  const face = `M0 0H${P[0][0]}${smooth(P)}H0Z`;
  const rubin = `<svg viewBox="-20 -20 280 300" role="img" aria-label="${esc(S.gestalt.rubin)}"><rect x="-20" y="-20" width="280" height="300" fill="#fcfcfc"/><path d="${face}"/><path d="${face}" transform="matrix(-1 0 0 1 240 0)"/></svg>`;
  // Kanizsa's triangle: three discs and an outlined triangle, with a white triangle that is never drawn
  const kanizsa = `<svg viewBox="-10 -10 260 280" role="img" aria-label="${esc(S.gestalt.kanizsa)}"><rect x="-10" y="-10" width="260" height="280" fill="#fcfcfc"/><path d="M120 242L212 82H28Z" fill="none" stroke="#080807" stroke-width="3"/>${[[120, 34], [28, 194], [212, 194]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="30"/>`).join('')}<path d="M120 34L28 194H212Z" fill="#fcfcfc"/></svg>`;
  const gestalt = `<div class="idn-trio">
        <figure>${rubin}<figcaption class="note">${esc(S.gestalt.rubin)}</figcaption></figure>
        <figure>${kanizsa}<figcaption class="note">${esc(S.gestalt.kanizsa)}</figcaption></figure>
        <figure><svg viewBox="-50 -61 300 322" role="img" aria-label="${esc(S.gestalt.neg)}"><rect x="-50" y="-61" width="300" height="322" fill="#080807"/><path d="${IDM.void}" fill="#fcfcfc"/></svg><figcaption class="note">${esc(S.gestalt.neg)}</figcaption></figure>
      </div>`;
  const nolli = `<figure class="idn-nolli"><img src="${up}assets/img/identity/nolli-1600.webp" srcset="${up}assets/img/identity/nolli-800.webp 800w, ${up}assets/img/identity/nolli-1600.webp 1600w" sizes="(min-width: 768px) 60vw, 92vw" width="1600" height="1067" loading="lazy" decoding="async" alt="${esc(S.nolli.alt)}"><figcaption class="note"><a class="ulink" href="https://commons.wikimedia.org/wiki/File:Giovanni_Battista_Nolli-Nuova_Pianta_di_Roma_(1748)_05-12.JPG" target="_blank" rel="noopener">${esc(S.nolli.caption)}</a></figcaption></figure>`;
  const g = (d, cls = 'idn-g') => `<path class="${cls}" d="${d}"/>`;
  const grid = `<svg class="idn-grid" viewBox="-70 -70 340 340" role="img" aria-label="${esc(S.grid.text[0])}">
        <path d="${IDM.disc}"/><path d="${IDM.tri}"/>
        ${g('M0 0H200V200H0Z')}${g('M100 -40V240M-40 100H240', 'idn-g idn-g--axis')}
        <circle class="idn-g idn-g--dash" cx="100" cy="100" r="100"/><circle class="idn-g idn-g--dash" cx="200" cy="100" r="100" opacity=".45"/>
        ${g('M90 -20L210 220', 'idn-g idn-g--diag')}${g('M100 100H0', 'idn-g idn-g--dim')}
        <circle cx="100" cy="0" r="4" class="idn-dot"/>
        ${g('M0 -38H200M0 -44V-32M200 -44V-32', 'idn-g idn-g--dim')}${g('M238 0V200M232 0H244M232 200H244', 'idn-g idn-g--dim')}
        ${t(100, -48, '2r', ' text-anchor="middle" class="idn-t idn-t--g"')}${t(252, 105, '2r', ' class="idn-t idn-t--g"')}${t(50, 92, 'r', ' text-anchor="middle" class="idn-t idn-t--g"')}${t(214, 232, '2 : 1', ' class="idn-t idn-t--g"')}
      </svg>`;
  const mark = `<div class="idn-marks">
        <figure class="idn-tile"><svg viewBox="-70 -70 340 340" role="img" aria-label="${esc(S.mark.clear)}"><rect class="idn-g idn-g--dash" x="-50" y="-50" width="300" height="300"/><path d="${IDM.disc}"/><path d="${IDM.tri}"/>${t(-46, -56, 'r/2', ' class="idn-t idn-t--g idn-t--s"')}</svg><figcaption class="label">${esc(S.mark.clear)}</figcaption></figure>
        <figure class="idn-tile idn-tile--dark"><svg viewBox="-70 -70 340 340" aria-hidden="true"><path d="${IDM.disc}" fill="#fcfcfc"/><path d="${IDM.tri}" fill="#fcfcfc"/></svg><figcaption class="label">${lang === 'en' ? 'White on black' : 'Blanco sobre negro'}</figcaption></figure>
        <figure class="idn-tile idn-tile--sizes"><div>${[64, 32, 16].map((n) => `<svg width="${n}" height="${n}" viewBox="0 0 200 200" aria-hidden="true"><path d="${IDM.disc}"/><path d="${IDM.tri}"/></svg>`).join('')}</div><figcaption class="label">${esc(S.mark.sizes)}</figcaption></figure>
      </div>`;
  const T = S.type;
  const type = `<div class="idn-type">
        <ul class="idn-weights">${T.weights.map(([w, n, use]) => `<li><span class="idn-aa" style="font-weight:${w}">Aa</span><span class="label">${w} · ${esc(n)}</span><span class="note">${esc(use)}</span></li>`).join('')}</ul>
        <ol class="idn-scale">${T.scale.map(([n, x], i) => `<li><span class="label idn-scale__n">${esc(n)}</span><span class="idn-scale__x idn-scale__x--${i}">${esc(x)}</span></li>`).join('')}</ol>
      </div>`;
  const core = [['Black', 'Negro', '#080807'], ['White', 'Blanco', '#fcfcfc'], ['Light grey', 'Gris claro', '#f1f0ee'], ['Grey', 'Gris', '#dcddde'], ['Mid grey', 'Gris medio', '#8b8b88'], ['Dark grey', 'Gris oscuro', '#545454']];
  const data = ['#5e4b35', '#3a3d40', '#b4502e', '#4f7fa8', '#dcc7a1', '#2c7a73', '#8fc6db', '#b47b45', '#e6b53f', '#6c9a52'];
  const land = ['#f1ebdf', '#e0cfae', '#c9aa76', '#a9824b', '#82592b', '#55381a', '#24170a'];
  const colour = `<div class="idn-colour">
        <p class="label">${esc(S.colour.core)}</p>
        <ul class="idn-sw idn-sw--core">${core.map(([en, es, hex]) => `<li><i style="background:${hex}"></i><b>${lang === 'en' ? en : es}</b><span>${hex}</span></li>`).join('')}</ul>
        <p class="label">${esc(S.colour.data)}</p>
        <ul class="idn-sw idn-sw--data">${data.map((hex) => `<li><i style="background:${hex}"></i><span>${hex}</span></li>`).join('')}</ul>
        <ul class="idn-ramp">${land.map((hex) => `<li style="background:${hex}"></li>`).join('')}</ul>
      </div>`;
  return { voids, gestalt, nolli, grid, mark, type, colour };
}
// The twenty tries as they sat in the working file, drawn after the design tool's current layout: the
// file, pages and layers on the left, the properties of the selection on the right, the tools floating at
// the bottom, frames with column grids on the canvas and the mark pulled out on its own, selected.
// One SVG in a 1600 x 1000 box; on a phone it keeps its width and scrolls sideways, like a screenshot.
function triesCanvas(lang, up, S) {
  const en = lang === 'en';
  const ratio = {};
  for (const g of identity.explorations) for (const id of g.ids) {
    const [, , w, h] = readFileSync(join(SITE, `assets/img/identity/${id}.svg`), 'utf8').match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
    ratio[id] = w / h;
  }
  const href = (id) => `${up}assets/img/identity/${id}.svg?v=${assetVer(`assets/img/identity/${id}.svg`)}`;
  let seed = 7;
  const jit = (a) => { seed = (seed * 16807) % 2147483647; return ((seed / 2147483647) * 2 - 1) * a; };
  const blue = '#0d99ff', red = '#f24822', ink = '#1e1e1e', dim = '#757575', line = '#e6e6e6', field = '#f5f5f5';
  // the canvas runs from x 240 to 1360, between the two panels
  const FR = [
    { key: 'pinwheel', x: 290, y: 78, w: 560, h: 340, per: 4, hh: 108 },
    { key: 'cuts', x: 890, y: 78, w: 420, h: 410, per: 3, hh: 62 },
    { key: 'curves', x: 290, y: 476, w: 470, h: 236, per: 3, hh: 116 },
  ];
  const items = [], grids = [];
  const frames = FR.map((F) => {
    const ids = identity.explorations.find((g) => g.group === F.key).ids;
    const rows = Math.ceil(ids.length / F.per);
    const gapY = (F.h - rows * F.hh) / (rows + 1);
    for (let r = 0; r < rows; r++) {
      // a row at one height, spread across the frame; a row too wide for it is set smaller
      const row = ids.slice(r * F.per, (r + 1) * F.per).map((id) => ({ id, h: F.hh * (ratio[id] > 1.6 ? 0.9 : 1) }));
      for (const t of row) t.w = t.h * ratio[t.id];
      const total = row.reduce((a, t) => a + t.w, 0), min = 20 * (row.length + 1);
      const k = total > F.w - min ? (F.w - min) / total : 1;
      const gap = (F.w - total * k) / (row.length + 1);
      let x = F.x + gap;
      for (const t of row) {
        const w = t.w * k, h = t.h * k;
        items.push({ id: t.id, x: x + jit(Math.min(7, gap / 3)), y: F.y + gapY + r * (F.hh + gapY) + (F.hh - h) / 2 + jit(6), w, h });
        x += w + gap;
      }
    }
    const cols = 8, m = 16, gut = 12, cw = (F.w - 2 * m - (cols - 1) * gut) / cols;
    grids.push(Array.from({ length: cols }, (_, k) => `<rect x="${(F.x + m + k * (cw + gut)).toFixed(1)}" y="${F.y}" width="${cw.toFixed(1)}" height="${F.h}" class="fg-col"/>`).join(''));
    return `<text x="${F.x}" y="${F.y - 8}" class="fg-fname">${esc(S.tries.groups[F.key])}</text><rect x="${F.x}" y="${F.y}" width="${F.w}" height="${F.h}" class="fg-frame"/>`;
  }).join('');
  const imgs = items.map((t) => `<image href="${href(t.id)}" x="${t.x.toFixed(1)}" y="${t.y.toFixed(1)}" width="${t.w.toFixed(1)}" height="${t.h.toFixed(1)}" preserveAspectRatio="xMidYMid meet"/>`).join('');
  const hov = items.find((t) => t.id === 'e13'), fin = items.find((t) => t.id === 'e20');
  const box = (t, extra = '') => `<rect x="${(t.x - 3).toFixed(1)}" y="${(t.y - 3).toFixed(1)}" width="${(t.w + 6).toFixed(1)}" height="${(t.h + 6).toFixed(1)}" fill="none" stroke="${blue}" stroke-width="1"${extra}/>`;
  // the mark, pulled out of its frame: selected and measured
  const M = { x: 920, y: 540, s: 200 };
  const handles = [[M.x, M.y], [M.x + M.s, M.y], [M.x, M.y + M.s], [M.x + M.s, M.y + M.s]].map(([x, y]) => `<rect x="${x - 4}" y="${y - 4}" width="8" height="8" fill="#fff" stroke="${blue}" stroke-width="1"/>`).join('');
  const gy = M.y + M.s / 2, gx0 = 760, gx1 = M.x;
  // panels: text, icons and fields at the tool's own sizes; the tool's own words stay in English, as most
  // people run it, and only what is in the file (pages, frames, layers) follows the page's language
  const T = (x, y, s, cls = 'fg-ui', extra = '') => `<text x="${x}" y="${y}" class="${cls}"${extra}>${s}</text>`;
  const icon = (x, y, d, c = ink) => `<path d="${d}" transform="translate(${x} ${y})" fill="none" stroke="${c}" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/>`;
  const FRAME = 'M4 1v14M12 1v14M1 4h14M1 12h14', CHEV = 'M5 7l3 3 3-3', PLUS = 'M8 3v10M3 8h10', CARET = 'M6 4l4 4-4 4';
  const input = (x, y, w, label, val) => `<rect x="${x}" y="${y}" width="${w}" height="24" rx="5" fill="${field}"/>${T(x + 8, y + 16, label, 'fg-ui fg-dim')}${T(x + 24, y + 16, val)}`;
  const hr = (x0, x1, y) => `<path d="M${x0} ${y}H${x1}" stroke="${line}"/>`;
  const left = `<rect y="0" width="240" height="1000" fill="#fff"/><path d="M240 0v1000" stroke="${line}"/>
          <rect x="10" y="10" width="40" height="28" rx="5" fill="${field}"/>${icon(14, 16, 'M2 5h12M2 8h12M2 11h12')}${icon(30, 16, CHEV)}${icon(212, 16, 'M1.5 2.5h13v11h-13zM6 2.5v11')}
          ${T(16, 66, 'CAVA Identity', 'fg-ui fg-b')}${T(16, 84, 'Drafts', 'fg-ui fg-dim')}${icon(54, 73, CHEV, dim)}
          ${hr(0, 240, 100)}${T(16, 124, 'File', 'fg-ui fg-b')}${T(70, 124, 'Assets', 'fg-ui fg-dim')}${icon(210, 112, 'M7 12.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM11 11l4 4')}
          ${hr(0, 240, 138)}${T(16, 162, 'Pages', 'fg-ui fg-b')}${icon(210, 150, PLUS)}
          <rect x="8" y="172" width="224" height="26" rx="5" fill="${field}"/>${icon(14, 177, 'M3.5 8.5l3 3 6-7')}${T(36, 190, en ? 'Explorations' : 'Exploraciones')}${T(36, 216, en ? 'Final mark' : 'Marca final', 'fg-ui fg-dim')}
          ${hr(0, 240, 232)}${T(16, 256, 'Layers', 'fg-ui fg-b')}
          ${[[en ? 'Mark' : 'Marca', true], [S.tries.groups.curves], [S.tries.groups.cuts], [S.tries.groups.pinwheel]].map(([n, on], k) => { const y = 266 + k * 30; return `${on ? `<rect x="8" y="${y}" width="224" height="28" rx="5" fill="#e5f4ff"/>` : ''}${icon(14, y + 6, CARET, dim)}${icon(30, y + 6, FRAME, on ? blue : ink)}${T(54, y + 19, esc(n), on ? 'fg-ui fg-sel' : 'fg-ui')}`; }).join('')}`;
  const R = 1360;
  const right = `<rect x="${R}" y="0" width="240" height="1000" fill="#fff"/><path d="M${R} 0v1000" stroke="${line}"/>
          <circle cx="${R + 22}" cy="24" r="12" fill="#9747ff"/>${T(R + 22, 28, 'CV', 'fg-av')}${icon(R + 112, 16, 'M5 3.5l8 4.5-8 4.5z')}${icon(R + 128, 16, CHEV)}
          <rect x="${R + 160}" y="12" width="68" height="24" rx="5" fill="${blue}"/>${T(R + 194, 28, 'Share', 'fg-ui fg-btn')}
          ${hr(R, 1600, 48)}${T(R + 16, 72, 'Design', 'fg-ui fg-b')}${T(R + 78, 72, 'Prototype', 'fg-ui fg-dim')}${T(R + 196, 72, '62%', 'fg-ui fg-dim')}${icon(R + 214, 60, CHEV, dim)}
          ${hr(R, 1600, 86)}${T(R + 16, 112, 'Frame', 'fg-ui fg-b')}${icon(R + 58, 100, CHEV)}
          ${T(R + 16, 140, 'Position', 'fg-ui fg-dim')}
          ${[0, 1, 2, 3, 4, 5].map((k) => icon(R + 16 + k * 26 + (k > 2 ? 8 : 0), 150, k < 3 ? ['M2 2v12M5 5h8v6H5z', 'M8 2v12M3 5h10v6H3z', 'M14 2v12M3 5h8v6H3z'][k] : ['M2 2h12M5 5v8h6V5z', 'M2 8h12M5 3v10h6V3z', 'M2 14h12M5 3v8h6V3z'][k - 3])).join('')}
          ${input(R + 16, 176, 100, 'X', String(M.x))}${input(R + 124, 176, 100, 'Y', String(M.y))}${input(R + 16, 208, 100, '⟲', '0°')}
          ${hr(R, 1600, 246)}${T(R + 16, 270, 'Layout', 'fg-ui fg-b')}
          ${input(R + 16, 282, 100, 'W', String(M.s))}${input(R + 124, 282, 100, 'H', String(M.s))}
          <rect x="${R + 16}" y="318" width="14" height="14" rx="3" fill="none" stroke="${dim}"/>${T(R + 38, 330, 'Clip content')}
          ${hr(R, 1600, 350)}${T(R + 16, 374, 'Appearance', 'fg-ui fg-b')}
          ${input(R + 16, 386, 100, '◐', '100%')}${input(R + 124, 386, 100, '⌜', '0')}
          ${hr(R, 1600, 424)}${T(R + 16, 448, 'Fill', 'fg-ui fg-b')}${icon(R + 208, 436, PLUS)}
          <rect x="${R + 16}" y="460" width="208" height="24" rx="5" fill="${field}"/><rect x="${R + 22}" y="465" width="14" height="14" rx="2" fill="#fff" stroke="#d9d9d9"/>${T(R + 44, 476, 'FFFFFF')}${T(R + 180, 476, '100 %', 'fg-ui fg-dim')}
          ${['Stroke', 'Effects', 'Export'].map((n, k) => { const y = 500 + k * 44; return `${hr(R, 1600, y)}${T(R + 16, y + 26, n, 'fg-ui fg-b')}${icon(R + 208, y + 14, PLUS)}`; }).join('')}`;
  // the tools, floating at the bottom of the canvas
  const tools = ['M4 2l0 11 3-3 2.5 5 2-1-2.5-5H13z', FRAME, 'M2 3h12v10H2z', 'M3 13l3-9 7 2-4 7zM6 4l3 3', 'M3 3h10M8 3v10', 'M2 3h12v8H7l-3 3v-3H2z'];
  const tb = { x: 800 - 150, y: 924, w: 300, h: 44 };
  const toolbar = `<rect x="${tb.x}" y="${tb.y}" width="${tb.w}" height="${tb.h}" rx="12" fill="#fff" filter="url(#fg-sh)"/>
          ${tools.map((d, k) => `${k === 0 ? `<rect x="${tb.x + 8 + k * 40}" y="${tb.y + 6}" width="32" height="32" rx="6" fill="${blue}"/>` : ''}${icon(tb.x + 16 + k * 40, tb.y + 14, d, k === 0 ? '#fff' : ink)}`).join('')}
          <path d="M${tb.x + 250} ${tb.y + 10}v24" stroke="${line}"/>${icon(tb.x + 262, tb.y + 14, 'M3 8h10M8 3v10M4.5 4.5l7 7M11.5 4.5l-7 7')}`;
  return `<div class="fg" role="img" aria-label="${esc(en ? 'The twenty tries laid out in the working file: houses in a pinwheel, cut and folded forms, and the curve; the chosen mark pulled out on its own and selected' : 'Los veinte intentos en el archivo de trabajo: casas en molinete, formas cortadas y plegadas, y la curva; la marca elegida sacada aparte y seleccionada')}">
        <svg class="fg__svg" viewBox="0 0 1600 1000" aria-hidden="true">
          <defs><filter id="fg-sh" x="-10%" y="-40%" width="120%" height="180%"><feDropShadow dx="0" dy="2" stdDeviation="5" flood-opacity=".14"/></filter></defs>
          <rect width="1600" height="1000" fill="#e6e6e6"/>
          <g class="fg-grid">${Array.from({ length: 28 }, (_, k) => `<path d="M${240 + k * 42} 0V1000"/>`).join('')}${Array.from({ length: 24 }, (_, k) => `<path d="M240 ${k * 42}H1360"/>`).join('')}</g>
          ${frames}
          ${box(hov)}
          ${imgs}${grids.join('')}
          ${box(fin, ' stroke-dasharray="4 3"')}
          <text x="${M.x}" y="${M.y - 10}" class="fg-fname fg-fname--sel">${en ? 'Mark' : 'Marca'}</text>
          <image href="${href('e20')}" x="${M.x}" y="${M.y}" width="${M.s}" height="${M.s}" preserveAspectRatio="xMidYMid meet"/>
          <rect x="${M.x}" y="${M.y}" width="${M.s}" height="${M.s}" fill="none" stroke="${blue}" stroke-width="1"/>${handles}
          <rect x="${M.x + M.s / 2 - 36}" y="${M.y + M.s + 8}" width="72" height="20" rx="4" fill="${blue}"/><text x="${M.x + M.s / 2}" y="${M.y + M.s + 22}" class="fg-pill">${M.s} × ${M.s}</text>
          <path d="M${gx0} ${gy}H${gx1}M${gx0} ${gy - 5}V${gy + 5}M${gx1} ${gy - 5}V${gy + 5}" stroke="${red}" stroke-width="1"/>
          <rect x="${(gx0 + gx1) / 2 - 18}" y="${gy - 22}" width="36" height="18" rx="4" fill="${red}"/><text x="${(gx0 + gx1) / 2}" y="${gy - 9}" class="fg-pill">${gx1 - gx0}</text>
          <path d="M${M.x + M.s + 16} ${M.y + M.s + 12}l0 22 6-6 4.5 9.5 3.5-1.6-4.5-9.4h8.5z" fill="${ink}" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/>
          ${toolbar}
          ${left}
          ${right}
        </svg>
      </div>`;
}
function identityPage(lang) {
  const D = identity[lang];
  const S = D.sections;
  const paths = { en: identityPath('en'), es: identityPath('es') };
  const up = upFrom(paths[lang]);
  const F = identityFigures(lang, S, up);
  const sec = (key, n, body) => `    <section class="tw__sec grid idn-sec" aria-labelledby="idn-${key}">
      <h2 class="label tw__label" id="idn-${key}">(${pad(n)}) ${esc(S[key].label.replace(/[()]/g, ''))}</h2>
      <div class="tw__text idn-text">
        <h3 class="idn-h">${esc(S[key].title)}</h3>
${S[key].text.map((x) => `        <p class="large">${esc(x)}</p>`).join('\n')}
      </div>
      <div class="idn-fig">
      ${body}
      </div>
    </section>
`;
  const tries = triesCanvas(lang, up, S);
  // the mark in use: mock-ups on photographs of blank objects, three to a row, the wide ones over two
  const U = S.use.items;
  const tile = (n, wide) => { const b = `${up}assets/img/identity/use-${n}`, [w1, w2] = wide ? [1600, 800] : [1200, 600]; return `<figure class="idn-u${wide ? ' idn-u--wide' : ''}"><img src="${b}-${w1}.webp?v=${assetVer(`assets/img/identity/use-${n}-${w1}.webp`)}" srcset="${b}-${w2}.webp ${w2}w, ${b}-${w1}.webp ${w1}w" sizes="(min-width: 768px) ${wide ? 62 : 31}vw, 92vw" width="${w1}" height="${wide ? w1 * 2 / 3 : w1 * 5 / 4}" loading="lazy" decoding="async" alt="${esc(U[n])}"><figcaption class="label">${esc(U[n])}</figcaption></figure>`; };
  const use = `<div class="idn-uses">${tile('stationery', true)}${tile('tote')}${tile('cards')}${tile('brochure', true)}${tile('booklet')}${tile('poster')}${tile('mugs')}${tile('laptop', true)}${tile('notebook')}</div>`;
  const ld = { '@context': 'https://schema.org', '@type': 'Article', headline: D.h1.join(' '), description: D.description, inLanguage: lang, url: `${ORIGIN}/${paths[lang]}`, publisher: { '@type': 'Organization', name: 'Studio CAVA', url: ORIGIN } };
  return head(lang, { title: D.title, description: D.description, paths, image: `${imgBase('rancho-cartagena', 3)}-1600.webp`, up, jsonld: ld }) + `<div id="top"></div>
${bar(lang, up, paths, 'studio')}
<main class="page">
  <article class="mf idn" aria-labelledby="idn-title">
    <header class="mf__head grid">
      <p class="label mf__label"><a class="ulink" href="${up}${studioPath(lang)}">${UI[lang].nav.studio}</a> ${esc(D.label)}</p>
      <h1 class="display mf__title" id="idn-title"><span>${esc(D.h1[0])}</span><span class="right">${esc(D.h1[1])}</span></h1>
      <p class="h3 mf__intro">${esc(D.intro)}</p>
    </header>
    <figure class="idn-hero" aria-hidden="true"><svg viewBox="-110 -60 420 320"><path d="${IDM.disc}"/><path d="${IDM.tri}"/></svg></figure>
${sec('brief', 1, '')}${sec('tries', 2, tries)}${sec('voids', 3, F.voids)}${sec('gestalt', 4, F.gestalt)}${sec('nolli', 5, F.nolli)}${sec('grid', 6, F.grid)}${sec('mark', 7, F.mark)}${sec('type', 8, F.type)}${sec('colour', 9, F.colour)}${sec('use', 10, use)}  </article>
${contact(lang, UI[lang].wa.general, up)}</main>
${footer(lang, up, paths)}${end}`;
}

// ---------- /studio/ and /es/estudio/: what we believe, and the process ----------
// ---------- recognition before the studio (data/recognition.json), on the Studio page ----------
const RECOG_PATH = join(ROOT, 'data', 'recognition.json');
const recognition = existsSync(RECOG_PATH) ? JSON.parse(readFileSync(RECOG_PATH, 'utf8')) : null;
// The studio's two addresses (2026-10-19, Carlos): Condominio Tekali in Barrio Escalante, San José, and Reserva
// Conchal in Guanacaste. The home's map pins them (site.js OFFICES); keep the Google Business Profile the same.
const OFFICES_LD = [
  { '@type': 'PostalAddress', streetAddress: 'Condominio Tekali, Barrio Escalante', addressLocality: 'San José', addressRegion: 'San José', addressCountry: 'CR' },
  { '@type': 'PostalAddress', streetAddress: 'Reserva Conchal', addressLocality: 'Brasilito', addressRegion: 'Guanacaste', addressCountry: 'CR' },
];
// The studio's profiles elsewhere (data/profiles.json): only the public ones show
const PROFILES_PATH = join(ROOT, 'data', 'profiles.json');
const profiles = (existsSync(PROFILES_PATH) ? JSON.parse(readFileSync(PROFILES_PATH, 'utf8')).items : []).filter((x) => x.live && x.url);
// ...and in every footer, beside Tools, Costa Rica and More
// the footer's (Elsewhere) group: the outlets that featured the work, each to its card on the press page, then the
// studio's Instagram (between <!-- elsewhere --> markers, the home's hand-written footer included). Three links,
// like every footer group, so the last line of each column meets the foot of the CAVA word. Once Facebook and
// LinkedIn are live this splits into (Press) and a (Follow) group of three.
const featId = (outlet) => `feature-${outlet.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
const elsewhereGroup = (lang, up = '') => {
  const en = lang === 'en', href = `${up}${en ? 'press/' : 'es/prensa/'}`, ig = profiles.find((x) => x.name === 'Instagram');
  const outletsShown = (pressData.items ?? []).slice(0, ig ? 2 : 3);
  if (!outletsShown.length && !ig) return '<!-- elsewhere --><!-- /elsewhere -->';
  return `<!-- elsewhere --><div class="footer__group"><span class="label">${en ? '(Elsewhere)' : '(En otros sitios)'}</span>
${outletsShown.map((x) => `        <a class="ulink" href="${href}#${featId(x.outlet)}">${esc(x.outlet)}</a>
`).join('')}${ig ? `        <a class="ulink" href="${esc(ig.url)}" target="_blank" rel="noopener">Instagram ↗</a>
` : ''}      </div><!-- /elsewhere -->`;
};
const profilesSection = (lang) => (profiles.length ? `  <section class="tw__sec grid" aria-labelledby="elsewhere-title">
    <h2 class="label tw__label" id="elsewhere-title">${lang === 'en' ? '(Elsewhere)' : '(En otros sitios)'}</h2>
    <ul class="svc__for">
${profiles.map((x) => `      <li><a class="ulink" href="${esc(x.url)}" target="_blank" rel="noopener">${lang === 'en' ? 'Studio CAVA on' : 'Studio CAVA en'} ${esc(x.name)} ↗</a></li>`).join('\n')}
    </ul>
  </section>
` : '');
// Press about the studio's work (data/press.json): an outlet's editors choosing it. A card per item, with the
// project's own photo; on the home, on /studio/ and in the project's sheet.
const PRESS_PATH = join(ROOT, 'data', 'press.json');
const pressData = existsSync(PRESS_PATH) ? JSON.parse(readFileSync(PRESS_PATH, 'utf8')) : { items: [], outlets: {} };
const press = pressData.items;
const outlets = pressData.outlets ?? {};
const pressPath = (lang) => (lang === 'en' ? 'press/' : 'es/prensa/');
// every listing of a project on another site (projects.json "published"), newest project first as in the data
const publications = () => projects.flatMap((p) => (p.published ?? []).map((x) => ({ ...x, p })));
const outletLogo = (up, name, cls = 'pp-logo') => { const o = outlets[name]; return o ? `<img class="${cls}" src="${up}assets/img/press/${o.logo}?v=${assetVer(`assets/img/press/${o.logo}`)}" width="${o.w}" height="${o.h}"${o.scale ? ` style="--s: ${o.scale}"` : ''} alt="${esc(name)}" loading="lazy" decoding="async">` : `<span class="${cls} pp-logo--text">${esc(name)}</span>`; };
const pressMonth = (lang, iso) => { const m = new Date(`${iso}T12:00:00Z`).toLocaleDateString(lang === 'en' ? 'en-GB' : 'es-CR', { month: 'long', year: 'numeric', timeZone: 'UTC' }); return m.charAt(0).toUpperCase() + m.slice(1); };
// ---------- /press/ and /es/prensa/: press about the studio's work, then every place it is published ----------
function pressPage(lang) {
  const en = lang === 'en';
  const paths = { en: pressPath('en'), es: pressPath('es') };
  const up = upFrom(paths[lang]);
  const pubs = publications();
  const names = [...new Set([...press.map((x) => x.outlet), ...pubs.map((x) => x.name)])];
  const title = en ? 'Press and publications | Studio CAVA' : 'Prensa y publicaciones | Studio CAVA';
  const description = en
    ? `Studio CAVA's work in the press and on ${names.join(', ').replace(/, ([^,]*)$/, ' and $1')}: featured projects, published projects and the studio's profiles.`
    : `La obra de Studio CAVA en la prensa y en ${names.join(', ').replace(/, ([^,]*)$/, ' y $1')}: proyectos destacados, proyectos publicados y los perfiles del estudio.`;
  const feat = press.map((pr) => { const [sl, n] = pr.image.split('/'); const T = pr[lang]; const P = bySlug.get(pr.project); return `    <article class="pp-feat" id="${featId(pr.outlet)}">
      <a class="pp-feat__card" href="${esc(pr.url)}" target="_blank" rel="noopener">
        <span class="pp-feat__img">${picture(up, sl, Number(n), altOf(lang, P, Number(n)), '(min-width: 768px) 58vw, 100vw')}</span>
        <span class="pp-feat__body">
          <span class="pp-feat__top">${outletLogo(up, pr.outlet)}<span class="label pp-feat__kind">${esc(T.kind)} · ${pressMonth(lang, pr.date)}</span></span>
          <span class="pp-feat__title">${esc(T.headline)}</span>
          <span class="label pp-feat__go">${en ? `See it on ${esc(pr.outlet)}` : `Verlo en ${esc(pr.outlet)}`} ↗</span>
        </span>
      </a>
      <p class="label pp-feat__project"><a class="ulink" href="${up}${projectPath(lang, P.slug)}">${en ? 'The project' : 'El proyecto'}: ${esc(P.name)} →</a></p>
${pr.proof ? (() => { const f = pr.proof, b = `${up}assets/img/press/${f.file}`, v = `?v=${assetVer(`assets/img/press/${f.file}-1600.webp`)}`; return `      <figure class="pp-proof">
        <img src="${b}-1600.webp${v}" srcset="${b}-800.webp${v} 800w, ${b}-1600.webp${v} 1600w" sizes="(min-width: 992px) 64vw, 92vw" width="${f.w}" height="${f.h}" loading="lazy" decoding="async" alt="${esc(f[`alt_${lang}`])}">
        <figcaption class="label pp-proof__cap">${esc(f[lang])}</figcaption>
      </figure>`; })() : ''}
    </article>`; }).join('\n');
  const cards = pubs.map((x) => `      <li><a class="pp-card" href="${esc(x.url)}" target="_blank" rel="noopener">
        <span class="pp-card__logo">${(() => { const n = x.image ?? 1; const k = `${x.p.slug}/${n}`; const [w, h] = sizes[k]; return `<img class="pp-card__bg" src="${up}${imgBase(x.p.slug, n)}-800.webp?v=${imgVer(k)}" width="${w}" height="${h}" loading="lazy" decoding="async" alt="">`; })()}${outletLogo(up, x.name)}</span>
        <span class="pp-card__body"><span class="pp-card__project">${esc(x.p.name)}</span><span class="label pp-card__meta"><span>${esc(tr(lang, x.p, 'type'))}${x.p.location ? `, ${esc(String(tr(lang, x.p, 'location')).split(',')[0])}` : ''}</span><span>${en ? 'Project page' : 'Ficha del proyecto'} ↗</span></span></span>
      </a></li>`).join('\n');
  return head(lang, { title, description, paths, image: `${imgBase('papagayo-404', 1)}-1600.webp`, up }) + `<div id="top"></div>
${bar(lang, up, paths, '')}
<main class="page">
  <article class="mf pp" aria-labelledby="pp-title">
    <header class="mf__head grid">
      <p class="label mf__label">${en ? '(Press)' : '(Prensa)'}</p>
      <h1 class="display mf__title" id="pp-title"><span>${en ? 'Press and' : 'Prensa y'}</span><span class="right">${en ? 'publications' : 'publicaciones'}</span></h1>
      <p class="large mf__intro">${en ? 'Where our work has been featured and published.' : 'Dónde se ha destacado y publicado nuestra obra.'}</p>
    </header>
${press.length ? `    <section class="pp-sec" id="featured" aria-labelledby="pp-feat-title">
      <h2 class="label pp-sec__label" id="pp-feat-title">${en ? '(Featured)' : '(Destacado)'}</h2>
${feat}
    </section>
` : ''}${pubs.length ? `    <section class="pp-sec" id="published" aria-labelledby="pp-pub-title">
      <h2 class="label pp-sec__label" id="pp-pub-title">${en ? '(Published)' : '(Publicado en)'}</h2>
      <ul class="pp-grid">
${cards}
      </ul>
    </section>
` : ''}${recognition ? recognition.items.filter((it) => it.press?.length).map((it) => { const T = it[lang]; return `    <section class="pp-sec" id="awards" aria-labelledby="pp-before-title">
      <h2 class="label pp-sec__label" id="pp-before-title">${en ? '(Awards)' : '(Premios)'}</h2>
      <div class="pp-before">
        <div class="pp-before__head">
          <h3 class="pp-before__title">${esc(it.name)}</h3>
          <p class="label pp-before__award">${esc(T.award)}</p>
          <p class="pp-before__credits">${esc(T.credits)}</p>
        </div>
        <ul class="rec__cards">
${recPressCards(lang, up, it)}
        </ul>
        <p class="label"><a class="ulink" href="${up}${studioPath(lang)}#recognition">${en ? 'The project, on our Studio page' : 'El proyecto, en nuestra página de Estudio'} →</a></p>
      </div>
    </section>
`; }).join('') : ''}${profiles.length ? `    <section class="pp-sec pp-sec--profiles" id="profiles" aria-labelledby="pp-prof-title">
      <h2 class="label pp-sec__label" id="pp-prof-title">${en ? '(Studio profiles)' : '(Perfiles del estudio)'}</h2>
      <ul class="pp-profiles">
${profiles.map((x) => `        <li><a class="ulink" href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name)} ↗</a></li>`).join('\n')}
      </ul>
    </section>
` : ''}  </article>
</main>
${footer(lang, up, paths)}${end}`;
}

// ---------- client reviews: /reviews/ and /es/resenas/, the home's featured review, the Studio page's aside ----------
// data/reviews.json holds only authentic reviews the owner approved, with their text exactly as published. Excerpts
// must be literal parts of the text (checked here), translations and excerpts say so on the page, and nothing is
// inferred: a date, a rating or a project shows only once it is set in the data. There is no Review or
// AggregateRating markup in the structured data (self-serving review markup is not eligible, and not wanted).
const REVIEWS_PATH = join(ROOT, 'data', 'reviews.json');
const reviews = existsSync(REVIEWS_PATH) ? JSON.parse(readFileSync(REVIEWS_PATH, 'utf8')).items.filter((r) => r.approved) : [];
for (const r of reviews) {
  for (const k of ['id', 'name', 'source', 'source_url', 'language', 'text']) if (!r[k]) throw new Error(`data/reviews.json: ${r.id ?? '?'} has no ${k}`);
  if (r.project && !bySlug.has(r.project)) throw new Error(`data/reviews.json: ${r.id} names a project that does not exist (${r.project})`);
  if (r.image && (!r.project || !r.image.startsWith(`${r.project}/`) || !sizes[r.image])) throw new Error(`data/reviews.json: ${r.id}'s image must be one of its own project's (${r.image})`);
  for (const [where, ex] of Object.entries(r.excerpts ?? {})) {
    if (ex.en && !r.text.includes(ex.en)) throw new Error(`data/reviews.json: the ${where} excerpt of ${r.id} is not word for word in its text`);
    if (ex.es && !(r.text_es ?? '').includes(ex.es)) throw new Error(`data/reviews.json: the ${where} Spanish excerpt of ${r.id} is not word for word in its translation`);
  }
}
// a thematic home page carries a review only when it shows the reviewer's house (`review` in data/expressions.json)
for (const x of expressions.filter((o) => o.review)) {
  const r = reviews.find((o) => o.id === x.review.id), at = `data/expressions.json: ${x.key}'s review`;
  if (!r) throw new Error(`${at} (${x.review.id}) is not an approved review`);
  if (!r.excerpts?.[x.review.excerpt]) throw new Error(`${at} names an excerpt it does not have (${x.review.excerpt})`);
  if (!r.project || !x.projects.some((o) => o.slug === r.project)) throw new Error(`${at} is about a house this page does not show (${r.project})`);
  if (x.review.image && !sizes[`${r.project}/${x.review.image}`]) throw new Error(`${at} names a photo its house does not have (${x.review.image})`);
}
const reviewsPath = (lang) => (lang === 'en' ? 'reviews/' : 'es/resenas/');
const RV = {
  en: {
    link: 'Client reviews', label: '(Client reviews)', h1: ['In their', 'own words'], h2: 'In their own words.',
    intro: 'What the people we have designed for say about working with us, in their own words, linked to where they first wrote it.',
    title: 'Client reviews | Studio CAVA',
    description: 'What clients say about working with Studio CAVA, architects in Costa Rica: their reviews in full, exactly as published, with a link to each original.',
    review: (s) => `${s} review`, unedited: 'Published text, unedited.',
    excerpt: 'Excerpt', full: 'Read the full review', aside: "(In a client's words)", all: 'All our reviews on Google Maps',
    figcap: 'Working notes over a floor plan', project: 'The project',
    translation: '(English translation by Studio CAVA)', original: (l) => `(Original in ${{ en: 'English', es: 'Spanish' }[l]})`,
    note: 'We only publish reviews our clients wrote themselves, with a link to where they first published them. Each text appears exactly as written; excerpts and translations say so.',
  },
  es: {
    link: 'Reseñas de clientes', label: '(Reseñas de clientes)', h1: ['En sus', 'propias palabras'], h2: 'En sus propias palabras.',
    intro: 'Lo que cuentan las personas para las que hemos diseñado sobre trabajar con nosotros, con sus propias palabras y con un enlace al lugar donde lo escribieron.',
    title: 'Reseñas de clientes | Studio CAVA',
    description: 'Lo que cuentan los clientes de Studio CAVA, arquitectos en Costa Rica, sobre trabajar con el estudio: sus reseñas completas, tal como las publicaron.',
    review: (s) => `Reseña en ${s}`, unedited: 'Texto tal como se publicó, sin editar.',
    excerpt: 'Fragmento traducido del inglés', full: 'Leer la reseña completa', aside: '(En palabras de un cliente)', all: 'Todas nuestras reseñas en Google Maps',
    translation: '(Traducción al español de Studio CAVA)', original: (l) => `(Original en ${{ en: 'inglés', es: 'español' }[l]})`,
    figcap: 'Notas de trabajo sobre una planta', project: 'El proyecto',
    note: 'Solo publicamos reseñas que escribieron nuestros clientes, con un enlace al lugar donde las publicaron. Cada texto aparece tal como lo escribieron; los fragmentos y las traducciones lo indican.',
  },
};
// the featured one: the first in the data
const featuredReview = reviews[0] ?? null;
// a quotation in the page's language: the original when it is in that language, else the marked translation
const quoteIn = (lang, r, where) => (lang === r.language ? r.excerpts[where].en : r.excerpts[where][lang]);
const quoteLang = (lang, r) => (lang === r.language ? r.language : lang);
const excerptLabel = (lang, r) => (lang === r.language ? RV[lang].excerpt : RV[lang].excerpt);
// five small stars, filled to the rating, read out as words; never in the structured data
const STAR = 'M12 2.6l2.9 6 6.6.95-4.8 4.65 1.13 6.55L12 17.65 6.17 20.75 7.3 14.2 2.5 9.55l6.6-.95z';
function reviewStars(lang, r) {
  if (!r.rating) return '';
  const label = lang === 'en' ? `Rated ${r.rating} out of 5` : `Calificación: ${r.rating} de 5`;
  return `<span class="rv-stars" role="img" aria-label="${label}"><svg viewBox="0 0 124 24" aria-hidden="true" focusable="false">${[0, 1, 2, 3, 4].map((i) => `<path d="${STAR}" transform="translate(${i * 25} 0)"${i < r.rating ? '' : ' class="rv-stars__off"'}/>`).join('')}</svg></span>`;
}
function reviewQuote(lang, up, r, where, cls) {
  const T = RV[lang];
  return `<figure class="${cls}__quote">
      <blockquote${lang === r.language ? ` cite="${esc(r.source_url)}"` : ''} lang="${quoteLang(lang, r)}"><p>“${esc(quoteIn(lang, r, where))}”</p></blockquote>
      <figcaption class="${cls}__by"><span class="${cls}__name">${esc(r.name)}</span><span class="label ${cls}__meta">${reviewStars(lang, r)}<cite>${esc(T.review(r.source))}</cite> · ${esc(excerptLabel(lang, r))}</span></figcaption>
    </figure>`;
}
// the review's picture: its house, named and linked, once the project is confirmed; until then the studio's own
// working notes, so no house is passed off as the reviewer's
function reviewFigure(lang, up, r, cls, image = r.image) {
  if (image) {
    const [slug, n] = image.split('/'), p = bySlug.get(slug);
    return `<figure class="${cls}__fig">
      ${picture(up, slug, Number(n), altOf(lang, p, Number(n)), '(min-width: 768px) 40vw, 92vw')}
      <figcaption class="label ${cls}__figcap"><a class="ulink" href="${up}${projectPath(lang, slug)}">${esc(p.name)}</a><span aria-hidden="true">, </span><span>${esc(placeOf(lang, p))}</span></figcaption>
    </figure>`;
  }
  return `<figure class="${cls}__fig">
      ${procImg(lang, up, 'G7', '(min-width: 768px) 40vw, 92vw')}
      <figcaption class="label ${cls}__figcap">${esc(RV[lang].figcap)}</figcaption>
    </figure>`;
}
// the home, just before the closing statement (between <!-- review --> markers in site/index.html); the thematic
// homes put theirs in the same place, with the excerpt and photo their data names
function homeReview(lang, up, page = `${up}${reviewsPath(lang)}`, r = featuredReview, where = 'home', image = r?.image) {
  const T = RV[lang];
  if (!r || !r.excerpts?.[where]) return '<!-- review --><!-- /review -->';
  return `<!-- review -->
  <section class="rv grid" id="reviews" aria-labelledby="rv-title">
    <span class="label rv__label">${T.label}</span>
    ${reviewFigure(lang, up, r, 'rv', image)}
    <div class="rv__body">
      <h2 class="h3 rv__h" id="rv-title">${esc(T.h2)}</h2>
    ${reviewQuote(lang, up, r, where, 'rv')}
      <p class="label rv__more"><a class="ulink" href="${page}#${r.id}">${esc(T.full)} →</a></p>
    </div>
  </section>
  <!-- /review -->`;
}
// the Studio page, after how we work together
function studioReview(lang, up) {
  const r = featuredReview, T = RV[lang];
  if (!r || !r.excerpts?.studio) return '';
  return `  <section class="st-rv grid" aria-labelledby="st-rv-title">
    <h2 class="label st-rv__label" id="st-rv-title">${T.aside}</h2>
    ${reviewQuote(lang, up, r, 'studio', 'st-rv')}
    <p class="label st-rv__more"><a class="ulink" href="${up}${reviewsPath(lang)}#${r.id}">${esc(T.full)} →</a></p>
  </section>
`;
}
function reviewsPage(lang) {
  const T = RV[lang], t = UI[lang];
  const paths = { en: reviewsPath('en'), es: reviewsPath('es') };
  const up = upFrom(paths[lang]);
  const url = `${ORIGIN}/${paths[lang]}`;
  const items = reviews.map((r, i) => {
    const translated = lang !== r.language && r[`text_${lang}`];
    return `    <article class="rvp__item grid" id="${r.id}" aria-labelledby="rv-${r.id}">
      <span class="label rvp__n">(${pad(i + 1)})</span>
${r.image ? `      ${reviewFigure(lang, up, r, 'rvp')}
` : ''}      <div class="rvp__body">
        <h2 class="rvp__name" id="rv-${r.id}">${esc(r.name)}</h2>
${translated ? `        <p class="label rvp__tag">${T.translation}</p>
        <p class="large rvp__tr" lang="${lang}">${esc(r[`text_${lang}`])}</p>
        <p class="label rvp__tag">${T.original(r.language)}</p>
` : ''}        <blockquote class="rvp__text${translated ? ' rvp__text--orig' : ''}" cite="${esc(r.source_url)}" lang="${r.language}"><p${translated ? '' : ' class="large"'}>${esc(r.text)}</p></blockquote>
        <footer class="label rvp__src">${reviewStars(lang, r)}<cite><a class="ulink" href="${esc(r.source_url)}" target="_blank" rel="noopener">${esc(T.review(r.source))} ↗</a></cite>${r.date ? `<time datetime="${r.date.slice(0, 7)}">${esc(pressMonth(lang, r.date))}</time>` : ''}<span>${esc(T.unedited)}</span>${r.project ? `<a class="ulink" href="${up}${projectPath(lang, r.project)}">${esc(T.project)}: ${esc(bySlug.get(r.project).name)} →</a>` : ''}</footer>
      </div>
    </article>`;
  }).join('\n');
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': `${url}#webpage`, url, name: T.title.replace(/ \| Studio CAVA$/, ''), description: T.description, inLanguage: t.lang,
        isPartOf: { '@id': `${ORIGIN}/#website` }, about: { '@id': `${ORIGIN}/#studio` }, breadcrumb: { '@id': `${url}#breadcrumb` } },
      { '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`, itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Studio CAVA', item: `${ORIGIN}/${t.dir}` },
        { '@type': 'ListItem', position: 2, name: T.link, item: url } ] },
    ],
  };
  return head(lang, { title: T.title, description: T.description, paths, image: 'assets/img/process/G7-1600.webp', up, jsonld: ld }) + `<div id="top"></div>
${bar(lang, up, paths, '')}
<main class="page">
  <article class="mf rvp" aria-labelledby="rvp-title">
    <header class="mf__head grid">
      <p class="label mf__label">${T.label}</p>
      <h1 class="display mf__title" id="rvp-title"><span>${esc(T.h1[0])}</span><span class="right">${esc(T.h1[1])}</span></h1>
      <p class="large mf__intro">${esc(T.intro)}</p>
    </header>
    <div class="rvp__list">
${items}
    </div>
${(() => { const g = profiles.find((x) => x.name === 'Google Maps'); return g ? `    <p class="label rvp__all grid"><span><a class="ulink" href="${esc(g.url)}" target="_blank" rel="noopener">${esc(T.all)} ↗</a></span></p>\n` : ''; })()}    <p class="rvp__note grid"><span>${esc(T.note)}</span></p>
  </article>
${contact(lang, t.wa.general, up, '', studio[lang].closing)}</main>
${footer(lang, up, paths)}${waButton(lang, t.wa.general)}${end}`;
}

const recPressCards = (lang, up, it) => it.press.map((pr) => `          <li><a class="pcard" href="${pr.url}" target="_blank" rel="noopener"${pr.lang && pr.lang !== lang ? ` hreflang="${pr.lang}"` : ''}>
            <span class="pcard__img"><img src="${up}assets/img/recognition/${pr.image}.webp?v=${assetVer(`assets/img/recognition/${pr.image}.webp`)}" width="800" height="600" loading="lazy" decoding="async" alt=""></span>
            <span class="pcard__body">
              <span class="pcard__pub">${outlets[pr.name] ? outletLogo(up, pr.name, 'pp-logo pcard__logo') : `<b>${esc(pr.name)}</b>`}<span>${esc(pr.edition ?? '')}</span></span>
              <span class="pcard__title"${pr.lang && pr.lang !== lang ? ` lang="${pr.lang}"` : ''}>${esc(pr.headline)}</span>
              <span class="label pcard__meta"><span>${esc(pr.date[lang])}</span><span>${lang === 'en' ? 'Read the article' : 'Leer el artículo'} ↗</span></span>
            </span>
          </a></li>`).join('\n');
function recognitionSection(lang, up) {
  if (!recognition) return '';
  const R = recognition[lang];
  return `  <section class="rec" id="recognition" aria-labelledby="rec-title">
    <h2 class="label rec__label" id="rec-title">${esc(R.label)}</h2>
${recognition.items.map((it) => { const T = it[lang]; return `    <article class="rec__item">
      <div class="rec__head grid">
        <p class="label rec__award">${esc(T.award)}</p>
        <h3 class="rec__title">${esc(it.name)}<span class="rec__sub">${esc(T.sub)}</span></h3>
      </div>
      <div class="rec__pics">
${it.images.map((im) => { const b = `${up}assets/img/recognition/${it.id}-${im.key}`, v = `?v=${assetVer(`assets/img/recognition/${it.id}-${im.key}-1600.webp`)}`; return `        <figure class="rec__fig"><img src="${b}-1600.webp${v}" srcset="${b}-800.webp${v} 800w, ${b}-1600.webp${v} 1600w, ${b}-2400.webp${v} 2400w" sizes="(min-width: 768px) 48vw, 92vw" width="${im.w}" height="${im.h}" loading="lazy" decoding="async" alt="${esc(im[lang])}"></figure>`; }).join('\n')}
      </div>
      <div class="rec__body grid">
        <div class="rec__text">${T.text.map((x) => `<p class="large">${esc(x)}</p>`).join('')}</div>
        <dl class="rec__facts">
          <div><dt class="label">${lang === 'en' ? 'Credits' : 'Créditos'}</dt><dd>${esc(T.credits)}</dd></div>
          <div><dt class="label">${lang === 'en' ? 'Images' : 'Imágenes'}</dt><dd class="rec__credit">${esc(T.images.replace(/^(Images|Imágenes): /, ''))}</dd></div>
        </dl>
      </div>
      <div class="rec__press grid">
        <h4 class="label rec__presslabel">${lang === 'en' ? '(Press)' : '(Prensa)'}</h4>
        <ul class="rec__cards">
${recPressCards(lang, up, it)}
        </ul>
${press.length || publications().length ? `        <a class="ulink rec__all" href="${up}${pressPath(lang)}">${lang === 'en' ? 'All press and publications' : 'Toda la prensa y las publicaciones'} →</a>
` : ''}      </div>
    </article>`; }).join('\n')}
  </section>
`;
}

// ---------- the Studio page's record (2026-10-21): awards and publications as plain tables, like a studio's CV;
// the full story of each award, with its images and press, stays on /press/#awards ----------
function studioRecord(lang, up) {
  const en = lang === 'en';
  const row = (cells) => `        <tr>${cells.map((c, i) => `<td${i === 0 ? ' class="rec2__y"' : ''}>${c}</td>`).join('')}</tr>`;
  const thead = (cells) => `        <thead><tr>${cells.map((c) => `<th scope="col" class="label">${c}</th>`).join('')}</tr></thead>`;
  const ext = (url, text) => `<a class="ulink" href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>`;
  const awards = (recognition?.items ?? []).map((it) => {
    const T = it[lang], y = (T.award.match(/(\d{4})\s*$/) ?? [])[1] ?? '';
    return { y, project: it.name, award: T.award.replace(/,\s*\d{4}\s*$/, ''), credits: T.credits };
  });
  // publications: the features first, then every listing of a project (one row per outlet and project), then the
  // press about the awards; newest year first
  const seen = new Set(), pubs = [];
  for (const x of press) { const P = bySlug.get(x.project); seen.add(`${x.outlet}|${x.project}`); pubs.push({ y: x.date.slice(0, 4), name: x.outlet, url: x.url, art: `${P.name}${en ? ', featured' : ', destacado'}` }); }
  for (const x of publications()) { const k = `${x.name}|${x.p.slug}`; if (seen.has(k)) continue; seen.add(k); pubs.push({ y: '2026', name: x.name, url: x.url, art: x.p.name }); }
  for (const it of recognition?.items ?? []) for (const pr of it.press ?? []) pubs.push({ y: (pr.date.en.match(/\d{4}/) ?? [''])[0], name: pr.name === 'ArchDaily' && pr.edition ? pr.edition : pr.name, url: pr.url, art: it.name });
  pubs.sort((a, b) => Number(b.y) - Number(a.y));
  const H = en ? { awards: '(Awards)', pubs: '(Publications)', profiles: '(Profiles)', year: 'Year', project: 'Project', award: 'Award', pub: 'Publication', art: 'Article', more: 'Credits and press' }
    : { awards: '(Premios)', pubs: '(Publicaciones)', profiles: '(Perfiles)', year: 'Año', project: 'Proyecto', award: 'Premio', pub: 'Publicación', art: 'Artículo', more: 'Créditos y prensa' };
  return `  <section class="rec2" aria-label="${en ? 'Awards and publications' : 'Premios y publicaciones'}">
${awards.length ? `    <div class="rec2__block grid">
      <h2 class="label rec2__label">${H.awards}</h2>
      <div class="rec2__body">
      <table class="rec2__table">
${thead([H.year, H.project, H.award])}
        <tbody>
${awards.map((a) => row([esc(a.y), esc(a.project), esc(a.award)])).join('\n')}
        </tbody>
      </table>
${awards.map((a) => `      <p class="rec2__note">${esc(a.credits)} <a class="ulink" href="${up}${pressPath(lang)}#awards">${H.more} →</a></p>`).join('\n')}
      </div>
    </div>
` : ''}${pubs.length ? `    <div class="rec2__block grid">
      <h2 class="label rec2__label">${H.pubs}</h2>
      <div class="rec2__body">
      <table class="rec2__table">
${thead([H.year, H.pub, H.art])}
        <tbody>
${pubs.map((x) => row([esc(x.y), ext(x.url, x.name), esc(x.art)])).join('\n')}
        </tbody>
      </table>
      </div>
    </div>
` : ''}${profiles.length ? `    <div class="rec2__block grid">
      <h2 class="label rec2__label">${H.profiles}</h2>
      <p class="rec2__body rec2__links">${profiles.map((x) => ext(x.url, `${x.name} ↗`)).join('<span class="rec2__dot" aria-hidden="true"> · </span>')}</p>
    </div>
` : ''}  </section>
`;
}

// ---------- /studio/carlos-vinocour/: the founder's biography, his profile page for search engines ----------
const FOUNDER_ID = `${ORIGIN}/studio/#carlos-vinocour`;   // kept as it was first published (AICR points to it)
const founderPath = (lang) => `${studioPath(lang)}carlos-vinocour/`;
// the architect block: name, role, facts, text and portrait. On /studio/ it ends with a link to the full bio;
// on the bio page the name is the h1, so the block leaves it out
function archSection(lang, up, o) {
  const A = studio[lang].architect, AP = { ...studio.en.architect.photo, ...A.photo };
  const photoBase = `${up}assets/img/studio/${AP.file}`, photoV = `?v=${assetVer(`assets/img/studio/${AP.file}-${AP.w}.webp`)}`;
  return `  <section class="st-arch grid" aria-labelledby="st-arch-title">
    <span class="label st-arch__label">${esc(o.label)}</span>
    <h2 class="h3 st-arch__h" id="st-arch-title">${esc(o.h2)}</h2>
    <div class="st-arch__who">
${o.noName ? '' : `      <p class="st-arch__name">${esc(A.name)}</p>\n`}      <p class="label st-arch__role">${esc(A.role)}</p>
      <ul class="st-arch__facts">
${o.facts.map((x) => `        <li>${esc(x)}</li>`).join('\n')}
      </ul>
      <div class="st-arch__bio">
${o.bio.map((x) => `        <p>${esc(x)}</p>`).join('\n')}
      </div>
${o.more ? `      <p class="label st-arch__more"><a class="ulink" href="${up}${founderPath(lang)}">${esc(o.more)} →</a></p>\n` : ''}    </div>
    <figure class="st-arch__fig">
      <img src="${photoBase}-${AP.w}.webp${photoV}" srcset="${photoBase}-390.webp${photoV} 390w, ${photoBase}-${AP.w}.webp${photoV} ${AP.w}w" sizes="(min-width: 768px) 18vw, 60vw" width="${AP.w}" height="${AP.h}" ${o.eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" alt="${esc(AP.alt)}">
    </figure>
  </section>
`;
}
function founderPage(lang) {
  const t = UI[lang];
  const en = lang === 'en';
  const A = studio[lang].architect, F = A.full, AP = { ...studio.en.architect.photo, ...A.photo };
  const paths = { en: founderPath('en'), es: founderPath('es') };
  const up = upFrom(paths[lang]);
  const url = `${ORIGIN}/${paths[lang]}`;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url, name: F.page.title, inLanguage: t.lang,
    breadcrumb: { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Studio CAVA', item: `${ORIGIN}/${t.dir}` },
      { '@type': 'ListItem', position: 2, name: t.nav.studio, item: `${ORIGIN}/${studioPath(lang)}` },
      { '@type': 'ListItem', position: 3, name: A.name, item: url } ] },
    mainEntity: {
      '@type': 'Person', '@id': FOUNDER_ID, name: A.name, url, jobTitle: A.role,
      image: `${ORIGIN}/assets/img/studio/${AP.file}-${AP.w}.webp`,
      description: F.bio.slice(0, 4).join(' '),
      nationality: { '@type': 'Country', name: 'Costa Rica' },
      worksFor: { '@type': 'ProfessionalService', '@id': `${ORIGIN}/#studio`, name: 'Studio CAVA', url: `${ORIGIN}/` },
      hasCredential: { '@type': 'EducationalOccupationalCredential', credentialCategory: 'license', name: en ? 'Architect, CFIA registration A-31886' : 'Arquitecto, registro CFIA A-31886', recognizedBy: { '@type': 'Organization', name: 'Colegio Federado de Ingenieros y de Arquitectos de Costa Rica', url: 'https://cfia.or.cr/' } },
      alumniOf: [
        { '@type': 'CollegeOrUniversity', name: 'Universidad Veritas', address: { '@type': 'PostalAddress', addressLocality: 'San José', addressCountry: 'CR' } },
        { '@type': 'CollegeOrUniversity', name: 'Escuela Técnica Superior de Arquitectura de Madrid (ETSAM), Universidad Politécnica de Madrid', address: { '@type': 'PostalAddress', addressLocality: 'Madrid', addressCountry: 'ES' } },
      ],
      knowsAbout: en
        ? ['Residential architecture', 'Bespoke homes', 'Tropical architecture', 'Boutique hospitality', 'Climate-responsive design', 'Solar and climate analysis', 'Architect of record in Costa Rica']
        : ['Arquitectura residencial', 'Casas a la medida', 'Arquitectura tropical', 'Hospitalidad boutique', 'Diseño bioclimático', 'Análisis solar y climático', 'Arquitecto de registro en Costa Rica'],
      knowsLanguage: ['en', 'es'],
    },
  };
  return head(lang, { title: F.page.title, description: F.page.description, paths, image: `${ORIGIN}/assets/img/studio/${AP.file}-${AP.w}.webp`.replace(`${ORIGIN}/`, ''), up, jsonld: ld }) + `<div id="top"></div>
${bar(lang, up, paths, 'studio')}
<main class="page">
  <header class="mf" aria-labelledby="bio-title">
    <div class="mf__head grid">
      <p class="label mf__label"><a class="ulink" href="${up}${studioPath(lang)}">${t.nav.studio}</a> ${esc(F.page.label)}</p>
      <h1 class="display mf__title" id="bio-title">${esc(A.name)}</h1>
    </div>
  </header>
${archSection(lang, up, { label: A.label, h2: F.page.h2, facts: F.facts, bio: F.bio, noName: true, eager: true })}${contact(lang, UI[lang].wa.general, up)}</main>
${footer(lang, up, paths)}${waButton(lang, UI[lang].wa.general)}${end}`;
}

function studioPage(lang) {
  const t = UI[lang];
  const d = studio[lang];
  const en = lang === 'en';
  const paths = { en: studioPath('en'), es: studioPath('es') };
  const up = upFrom(paths[lang]);
  const A = d.architect, AP = { ...studio.en.architect.photo, ...A.photo };
  // the founder's portrait (2026-10-21, Carlos's own photograph, cropped 3:4 like a studio page's portrait)
  const photoBase = `${up}assets/img/studio/${AP.file}`, photoV = `?v=${assetVer(`assets/img/studio/${AP.file}-${AP.w}.webp`)}`;
  const svcHref = (key) => key === 'book' ? (booking ? `${up}${bookPath(lang)}` : `${up}${t.dir}#enquiry`) : (() => { const s = services.find((x) => x.slug.en === key); return s ? `${up}${servicePath(lang, s)}` : null; })();
  const beliefs = d.beliefs.map((b, i) => {
    // images are set on the English beliefs and shared by both languages
    const [slug, n] = (b.image ?? studio.en.beliefs[i].image).split('/');
    const p = bySlug.get(slug);
    return `      <details class="belief"${i === 0 ? ' open' : ''}>
        <summary class="belief__head"><span class="belief__word">${esc(b.word)}</span><span class="belief__sign" aria-hidden="true"></span></summary>
        <div class="belief__body">
          <p class="label belief__sub">${esc(b.sub)}</p>
          <div class="belief__text">
${b.text.map((x) => `            <p class="large">${esc(x)}</p>`).join('\n')}
          </div>
          <figure class="belief__img">${picture(up, slug, Number(n), altOf(lang, p, Number(n)), '(min-width: 768px) 56vw, 92vw')}<figcaption class="label"><a class="ulink" href="${up}${projectPath(lang, slug)}">${esc(p.name)}</a></figcaption></figure>
        </div>
      </details>`;
  }).join('\n');
  // seven stages, in the order Costa Rica asks for; the ones contracted on their own say so
  const stages = d.process.stages.map((st, i) => {
    const href = st.link ? svcHref(st.link[0]) : null;
    return `      <li class="stage">
        <span class="label stage__n">(${pad(i + 1)})</span>
        <div class="stage__head">
          <h3 class="stage__title">${esc(st.title)}</h3>
        </div>
        <div class="stage__body">
${st.text.map((x) => `          <p class="large stage__text">${esc(x)}</p>`).join('\n')}
${st.list ? `          <ul class="stage__list">\n${st.list.map((x) => `            <li>${esc(x)}</li>`).join('\n')}\n          </ul>\n` : ''}${st.note ? `          <p class="stage__note">${esc(st.note)}</p>\n` : ''}          <p class="stage__get"><span class="label">${esc(d.process.get)}</span> ${esc(st.get)}</p>
${href ? `          <p class="label stage__link"><a class="ulink" href="${href}">${esc(st.link[1])} →</a></p>\n` : ''}        </div>
${st.strip?.length ? `        ${procStrip(lang, up, st.strip, 'stage__strip')}\n` : ''}      </li>`;
  }).join('\n');
  // the studio page is about the studio; the founder has his own profile page (founderPage) and is named here by reference
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    url: `${ORIGIN}/${paths[lang]}`,
    inLanguage: t.lang,
    about: { '@id': `${ORIGIN}/#studio` },
    mentions: { '@type': 'Person', '@id': FOUNDER_ID, name: A.name, url: `${ORIGIN}/${founderPath(lang)}` },
  };
  return head(lang, {
    title: d.title,
    description: d.description,
    paths,
    image: `${imgBase(...studio.image.split('/'))}-1600.webp`,
    up,
    jsonld: ld,
  }) + `<div id="top"></div>
${bar(lang, up, paths, 'studio')}
<main class="page">
  <header class="mf st-open" aria-labelledby="st-title">
    <div class="mf__head grid">
      <span class="label mf__label">${esc(d.open.label)}</span>
      <h1 class="display mf__title st-title" id="st-title"><span>${esc(d.open.h1[0])}</span><span class="indent-2">${esc(d.open.h1[1])}</span></h1>
      <div class="st-open__text">
${d.open.text.map((x) => `        <p class="large">${esc(x)}</p>`).join('\n')}
        <p class="label st-open__cta"><a class="ulink" href="${svcHref('book')}">${esc(d.open.cta)} →</a></p>
      </div>
    </div>
  </header>
${archSection(lang, up, { label: A.label, h2: A.h2, facts: A.facts, bio: A.bio, more: A.more })}
  <section class="st-tog grid" aria-labelledby="st-tog-title">
    <span class="label st-tog__label">${esc(d.together.label)}</span>
    <h2 class="h3 st-tog__h" id="st-tog-title">${esc(d.together.h2)}</h2>
    <p class="large st-tog__intro">${esc(d.together.intro)}</p>
    <ol class="st-tog__list">
${d.together.items.map(([h, x], i) => `      <li><span class="label st-tog__n">(${pad(i + 1)})</span><h3 class="st-tog__t">${esc(h)}</h3><p>${esc(x)}</p></li>`).join('\n')}
    </ol>
  </section>
${studioReview(lang, up)}  <article class="mf" aria-labelledby="mf-title">
    <header class="mf__head grid">
      <span class="label mf__label">${d.label}</span>
      <h2 class="display mf__title st-title" id="mf-title"><span>${esc(d.h1[0])}</span><span class="indent-2">${esc(d.h1[1])}</span></h2>
      <p class="h3 mf__intro">${esc(d.intro)}</p>
    </header>
    <div class="beliefs">
${beliefs}
    </div>
    <section class="st-clar grid" aria-labelledby="st-clar-title">
      <span class="label st-clar__label">${esc(d.clarity.label)}</span>
      <h3 class="h3 st-clar__h" id="st-clar-title">${esc(d.clarity.h3)}</h3>
      <div class="st-clar__text">
${d.clarity.text.map((x) => `        <p class="large">${esc(x)}</p>`).join('\n')}
      </div>
    </section>
  </article>
  <section class="stages-sec st-proc" id="process" aria-labelledby="process-title">
    <div class="stages__head grid">
      <span class="label stages__label">${d.process.label}</span>
      <h2 class="h3 stages__title st-proc__h" id="process-title">${esc(d.process.h2.join(' '))}</h2>
      <p class="large stages__intro">${esc(d.process.intro)}</p>
    </div>
    <ol class="stages">
${stages}
    </ol>
    <p class="stages__scope grid"><span>${esc(d.process.scope)}</span></p>
  </section>
${studioRecord(lang, up)}${contact(lang, t.wa.general, up, '', d.closing)}</main>
${footer(lang, up, paths)}${waButton(lang, t.wa.general)}${end}`;
}

// ---------- Town pages: /architects/<slug>/ and /es/arquitectos/<slug>/ ----------
const km = ([lng1, lat1], [lng2, lat2]) => {
  const r = (d) => (d * Math.PI) / 180;
  const a = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lng2 - lng1) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
};
// A town's data, with temperature and wind from its nearest weather station. Temperatures are moved
// to the town's elevation at the standard lapse rate, 0.65 °C per 100 m.
const LAPSE = 0.0065;
const townCache = new Map();
const townOf = (t) => {
  if (townCache.has(t.slug)) return townCache.get(t.slug);
  const base = townData.towns[t.slug];
  const [wmo, st, dist] = Object.entries(stations).map(([w, s]) => [w, s, km(base.coords, s.coords)]).sort((a, b) => a[2] - b[2])[0];
  const dt = -LAPSE * (base.elevation - st.elevation);
  const adj = (v) => +(v + dt).toFixed(1);
  const d = {
    ...base, canton: base.canton ?? t.canton,
    // its wind stands for the town only when the station is near and at about the same height: a ridge at
    // 1,300 m does not get the coast's wind; `wind: false` in towns.json marks a town on the other side
    // of the mountains from its station (La Fortuna is on the Caribbean slope, Chacarita on the Pacific)
    station: { wmo, name: st.name, name_es: st.name_es, km: Math.round(dist), elevation: st.elevation, windOk: t.wind !== false && dist <= 60 && Math.abs(base.elevation - st.elevation) <= 600 },
    tmax: st.tmax.map(adj), tmin: st.tmin.map(adj), temp: st.temp.map((row) => row.map(adj)),
    wind: st.noon, rose: st.rose, calm: st.calm,
  };
  townCache.set(t.slug, d);
  return d;
};
const RAIN_MAX = Math.ceil(Math.max(...towns.flatMap((t) => townData.towns[t.slug].rain)) / 200) * 200; // one scale for every town
const fetchedLabel = (lang) => { const [y, m] = townData.fetched.split('-'); return lang === 'en' ? `${MONTHS.en[m - 1]} ${y}` : `${MONTHS.es[m - 1]} de ${y}`; };

// Rain by month. The year starts with the rains, so the best time to build closes the chart in one
// block; it is dimensioned like a drawing: hatched, with extension lines and a dimension line carrying
// its total rain and its heavy-rain days. A bottom row counts the heavy-rain days of every month.
function rainChart(lang, t, d, c) {
  const L = TT[lang];
  const b = c.build;
  const order = Array.from({ length: 12 }, (_, k) => (c.chartStart + k) % 12);
  const ticks = Array.from({ length: RAIN_MAX / 200 }, (_, i) => (i + 1) * 200);
  const MS = MONTHS_SHORT[lang];
  const label = `${MS[b.start]} → ${MS[(b.start + b.n - 1) % 12]} · Σ ${num(lang, b.rain)} mm · ${L.year.heavy(b.heavyIn)}`;
  const restN = 12 - b.n;
  const restLabel = `${MS[b.after]} → ${MS[(b.start + 11) % 12]} · ${L.year.restSub}`;
  return `      <figure class="rain tw__fig" style="--wn: ${b.n}">
        <div class="rain__plot" role="img" aria-label="${esc(L.year.chart(t, d))}. ${esc(b.isDry ? L.year.best : L.year.driest)}: ${esc(label)}">
${ticks.map((v) => `          <span class="rain__tick" style="--v: ${(v / RAIN_MAX).toFixed(3)}"><span>${v}</span></span>`).join('\n')}
          <div class="rain__window" aria-hidden="true">
            <span class="rain__hatch"></span>
            <span class="rain__dim"></span>
            <span class="rain__dimlabel"><b>${b.isDry ? L.year.best : L.year.driest}</b><span>${label}</span></span>
          </div>
${restN ? `          <div class="rain__rest" aria-hidden="true"><span class="rain__dim"></span><span class="rain__dimlabel"><b>${L.year.rest}</b><span>${restLabel}</span></span></div>` : ''}
          <ol class="rain__bars" aria-hidden="true">
${order.map((m) => `            <li class="rain__col${d.rain[m] < 60 ? ' is-dry' : ''}" style="--v: ${(d.rain[m] / RAIN_MAX).toFixed(3)}"><span class="rain__val">${d.rain[m]}</span><span class="rain__bar"></span></li>`).join('\n')}
          </ol>
        </div>
        <ol class="rain__months" aria-hidden="true">${order.map((m) => `<li>${MS[m]}</li>`).join('')}</ol>
        <ol class="rain__days" aria-hidden="true" data-row="${L.year.row}">${order.map((m) => `<li${b.heavy[m] >= 5 ? ' class="is-many"' : ''}>${Math.round(b.heavy[m])}</li>`).join('')}</ol>
        <figcaption class="note">${L.year.caption}</figcaption>
      </figure>
`;
}

// Wind roses: where the wind comes from (petals point into the wind), how often, how strong.
// Months are the season's months; every rose on a page shares one scale.
function roseShares(d, months) {
  const total = months.reduce((n, m) => n + d.calm[m] + d.rose[m].flat().reduce((a, b) => a + b, 0), 0);
  return { calm: months.reduce((n, m) => n + d.calm[m], 0) / total, dirs: d.rose[0].map((_, k) => d.rose[0][k].map((_, b) => months.reduce((n, m) => n + d.rose[m][k][b], 0) / total)) };
}
function roseSvg(lang, t, sh, max, season) {
  const L = TT[lang];
  const R = 100;
  const step = max > 0.3 ? 0.1 : 0.05;
  const top = Math.ceil(max / step) * step;
  const r = (v) => (v / top) * R;
  const pt = (rad, deg) => [rad * Math.sin((deg * Math.PI) / 180), -rad * Math.cos((deg * Math.PI) / 180)].map((n) => n.toFixed(1));
  const sector = (r0, r1, a0, a1) => { const [x0, y0] = pt(r1, a0), [x1, y1] = pt(r1, a1), [x2, y2] = pt(r0, a1), [x3, y3] = pt(r0, a0); return `M${x0} ${y0}A${r1.toFixed(1)} ${r1.toFixed(1)} 0 0 1 ${x1} ${y1}L${x2} ${y2}${r0 > 0 ? `A${r0.toFixed(1)} ${r0.toFixed(1)} 0 0 0 ${x3} ${y3}` : ''}Z`; };
  const petals = sh.dirs.map((bands, k) => {
    let acc = 0;
    return bands.map((v, b) => { if (!v) return ''; const r0 = r(acc); acc += v; return `<path class="rose__b${b}" d="${sector(r0, r(acc), k * 22.5 - 9, k * 22.5 + 9)}"/>`; }).join('');
  }).join('');
  const rings = Array.from({ length: Math.round(top / step) }, (_, i) => (i + 1) * step).map((v) => `<circle class="rose__ring" r="${r(v).toFixed(1)}"/>`).join('');
  const ringLabel = `<text class="rose__pct" x="3" y="${(-r(top) + 9).toFixed(1)}">${Math.round(top * 100)}%</text>`;
  const [N, E, S, W] = L.sun.compass;
  return `<svg viewBox="-125 -125 250 250" role="img" aria-label="${esc(L.wind.aria(t, season.replace(/[()]/g, '').toLowerCase()))}">${rings}<path class="rose__axis" d="M0 -${R}V${R}M-${R} 0H${R}"/>${petals}${ringLabel}<text class="rose__card" x="0" y="-108">${N}</text><text class="rose__card" x="113" y="4">${E}</text><text class="rose__card" x="0" y="116">${S}</text><text class="rose__card" x="-113" y="4">${W}</text></svg>`;
}
// the roses for the dry and the rainy season (or the whole year), with their legend and source
function windRoses(lang, t, d, c) {
  const L = TT[lang];
  const dry = c.dry ? Array.from({ length: c.dry.n }, (_, k) => (c.dry.start + k) % 12) : [];
  const wet = Array.from({ length: 12 }, (_, m) => m).filter((m) => !dry.includes(m));
  const seasons = dry.length ? [[L.wind.dry, dry], [L.wind.wet, wet]] : [[L.wind.all, wet]];
  const shares = seasons.map(([label, months]) => [label, roseShares(d, months)]);
  const max = Math.max(...shares.flatMap(([, sh]) => sh.dirs.map((b) => b.reduce((x, y) => x + y, 0))));
  return `      <figure class="roses tw__fig">
        <div class="roses__row${shares.length === 1 ? ' roses__row--one' : ''}">
${shares.map(([label, sh]) => `          <figure class="rose">${roseSvg(lang, t, sh, max, label)}<figcaption class="label"><span>${label}</span><span class="rose__calm">${L.wind.calm(Math.round(sh.calm * 100))}</span></figcaption></figure>`).join('\n')}
        </div>
        <p class="rose__legend label">${L.wind.speeds.map((x, b) => `<span class="rose__key"><i class="rose__b${b}"></i>${x}</span>`).join('')}</p>
        <figcaption class="note">${esc(L.wind.caption(d.station))}</figcaption>
      </figure>
`;
}
function windSection(lang, t, d, c, P) {
  if (!d.station.windOk) return '';
  const L = TT[lang];
  return `    <section class="tw__sec grid" aria-labelledby="wind-title">
      <h2 class="label tw__label" id="wind-title">${L.labels ? L.labels(t).wind : L.wind.label}</h2>
${windRoses(lang, t, d, c)}      <div class="tw__text">
${P.wind.map((x) => `        <p class="large">${esc(x)}</p>`).join('\n')}
      </div>
    </section>
`;
}

// The wind and sun map (site/assets/js/climate-map.js). `pins` = [{ n: name, c: [lng, lat], h: href, here }].
function climateMap(lang, { center, zoom, bounds, pins, where }) {
  const M = TT[lang].map;
  const ghi = JSON.parse(readFileSync(join(SITE, 'assets', 'data', 'ghi.json'), 'utf8'));
  const bar = `linear-gradient(90deg, ${ghi.stops.map(([a, c]) => `${c} ${Math.round(a * 100)}%`).join(', ')})`;
  return `      <figure class="cmap" data-cmap data-center="${center.join(',')}" data-zoom="${zoom}"${bounds ? ` data-bounds="${JSON.stringify(bounds)}"` : ''} data-pins="${esc(JSON.stringify(pins))}">
        <div class="cmap__canvas" role="region" aria-label="${esc(M.aria(where))}"></div>
        <div class="cmap__controls">
          <div class="cmap__seg" role="group" aria-label="${M.season}"><button type="button" data-season="dry" aria-pressed="true">${M.dry}</button><button type="button" data-season="wet" aria-pressed="false">${M.wet}</button></div>
          <button class="cmap__toggle" type="button" data-sun aria-pressed="false">${M.sun}</button>
        </div>
        <div class="cmap__sun label" hidden><span>${M.scale}</span><span class="cmap__scale"><i class="cmap__bar" style="background: ${bar}"></i><span class="cmap__ticks"><span>${num(lang, ghi.low)}</span><span>${num(lang, (ghi.low + ghi.high) / 2)}</span><span>${num(lang, ghi.high)}</span></span></span></div>
        <figcaption class="note">${M.caption}</figcaption>
      </figure>
`;
}

// The sun's track over the town, seen from above, north at the top: the horizon is the outer ring,
// overhead is the centre, and the inner rings are 30 and 60 degrees above the horizon.
function sunDiagram(lang, t, d) {
  const L = TT[lang];
  const [lng, lat] = d.coords;
  const R = 120;
  const xy = ({ alt, az }) => { const r = ((90 - Math.max(0, alt)) / 90) * R; return [r * Math.sin((az * Math.PI) / 180), -r * Math.cos((az * Math.PI) / 180)]; };
  const f = (n) => n.toFixed(1);
  const days = [[SOLSTICE_JUNE, 'sun__jun'], [EQUINOX_MARCH, 'sun__equ'], [SOLSTICE_DECEMBER, 'sun__dec']];
  const tracks = days.map(([doy, cls]) => {
    const { pts, hours } = sunPath(lat, lng, doy);
    const line = pts.map((p) => xy(p).map(f).join(',')).join(' ');
    const dots = hours.filter((h) => h.alt > 0).map((h) => { const [x, y] = xy(h); return `<circle class="sun__dot" cx="${f(x)}" cy="${f(y)}" r="1.8"/>`; }).join('');
    const labels = cls === 'sun__dec' ? hours.filter((h) => [9, 12, 15].includes(h.h)).map((h) => { const [x, y] = xy(h); const k = 1 + 13 / Math.max(1, Math.hypot(x, y)); return `<text class="sun__hour" x="${f(x * k)}" y="${f(y * k + 3.5)}">${h.h}:00</text>`; }).join('') : '';
    return `<polyline class="${cls}" points="${line}"/>${dots}${labels}`;
  }).join('\n          ');
  const [N, E, S, W] = L.sun.compass;
  return `      <figure class="sunpath tw__fig" data-sun3d data-lat="${lat}" data-lng="${lng}" data-temps="${esc(JSON.stringify(d.temp))}">
        <svg viewBox="-150 -150 300 300" role="img" aria-label="${esc(L.sun.aria(t))}">
          <circle class="sun__ring" r="${R}"/><circle class="sun__ring sun__ring--in" r="${(R * 2) / 3}"/><circle class="sun__ring sun__ring--in" r="${R / 3}"/>
          <path class="sun__axis" d="M0 ${-R}V${R}M${-R} 0H${R}"/>
          <text class="sun__card" x="0" y="-130">${N}</text><text class="sun__card" x="136" y="4">${E}</text><text class="sun__card" x="0" y="139">${S}</text><text class="sun__card" x="-136" y="4">${W}</text>
          ${tracks}
        </svg>
        <figcaption class="sun__legend label">${L.sun.legend.map((txt, i) => `<span class="sun__key sun__key--${['jun', 'equ', 'dec'][i]}">${txt}</span>`).join('')}</figcaption>
        <div class="sun3d__legend label"><span class="sun3d__legend-title">${L.sun.temps}</span>${L.sun.bands.map((txt, i) => `<span class="sun3d__key"><i class="sun3d__t${i}"></i>${txt}</span>`).join('')}</div>
        <p class="note sun3d__note">${L.sun.note}</p>
      </figure>
`;
}

// The top of a town page: the place, and on it who we are and how to reach us (the place's photo, or the
// monstera when the town has none)
// The photo that stands for a town: one of our projects there ("project:<slug>/<n>" in data/places.json)
// or a photo of the place. A photo whose licence asks for credit carries it (`license` in places.json).
function townPhoto(lang, up, t, { sz = '100vw', eager = false } = {}) {
  const ref = places?.towns[t.slug] ?? 'monstera';
  const load = eager ? 'fetchpriority="high"' : 'loading="lazy"';
  if (ref.startsWith('teaser:')) return { img: teaserPicture(up, ref, lang, sz, { eager }), project: null, ph: null, teaser: teaserOf(ref).t };
  if (ref.startsWith('project:')) {
    const [sl, n] = ref.slice(8).split('/');
    const pr = projects.find((o) => o.slug === sl);
    return { img: picture(up, sl, +n, altOf(lang, pr, +n), sz, { eager }), project: pr, ph: null };
  }
  const ph = places.photos[ref];
  const b = `${up}assets/img/places/${ref}`;
  const img = `<img src="${b}-1600.webp" srcset="${b}-800.webp 800w, ${b}-1600.webp 1600w" sizes="${sz}" width="1600" height="800" ${load} decoding="async" alt="${esc(ph[`alt_${lang}`])}">`;
  return { img, project: null, ph };
}
// a town's photo as the shared image of its pages
const townOg = (t) => { const ref = places?.towns[t.slug] ?? 'monstera'; if (ref.startsWith('teaser:')) { const { key, n } = teaserOf(ref); return `${teaserBase(key, n)}-1600.webp`; } return ref.startsWith('project:') ? `${imgBase(...ref.slice(8).split('/'))}-1600.webp` : `assets/img/places/${ref}-1600.webp`; };
// a town's photo as a full-width band (its cost page), with the credit a licence asks for
function townBand(lang, up, t) {
  const P = townPhoto(lang, up, t, { sz: '(min-width: 768px) 96vw, 100vw', eager: true });
  const cr = photoCredit(lang, P.ph);
  return `    <figure class="place${cr ? ' place--credit' : ''}">
      ${P.img}${cr ? `\n      <figcaption class="tw__credit">${cr}</figcaption>` : ''}
    </figure>
`;
}
// "Photo: Ana Pérez, CC BY-SA 4.0", for a photo whose licence asks for it
const photoCredit = (lang, ph) => (ph?.license ? `${lang === 'en' ? 'Photo' : 'Foto'}: <a href="${esc(ph.url)}" target="_blank" rel="noopener">${esc(ph.by)}</a>, <a href="${esc(ph.license_url)}" target="_blank" rel="noopener">${esc(ph.license)}</a>, ${lang === 'en' ? 'cropped' : 'recortada'}` : '');
// `X`: the label, heading and text on the photo; a town with an editorial layer brings its own
function townHero(lang, up, t, muni, waText, X = TT[lang].pitch(t, muni)) {
  const P = townPhoto(lang, up, t, { sz: '(min-width: 768px) 96vw, 100vw', eager: true });
  const home = up + UI[lang].dir;
  const cap = P.project
    ? `<a href="${up}${projectPath(lang, P.project.slug)}">${esc(P.project.name)}</a>, ${lang === 'en' ? 'our project' : 'nuestro proyecto'}`
    : P.teaser ? esc(P.teaser.caption[lang]) : photoCredit(lang, P.ph);
  return `    <section class="tw__hero" aria-labelledby="pitch-title">
      <figure class="place place--hero">
        ${P.img}${cap ? `\n        <figcaption class="tw__credit">${cap}</figcaption>` : ''}
      </figure>
      <div class="tw__pitch">
        <p class="label">${X.label}</p>
        <h2 class="tw__pitch-title" id="pitch-title">${esc(X.title)}</h2>
        <p class="tw__pitch-text">${esc(X.text)}</p>
        <div class="reach__actions">
          <a class="btn btn--dark" href="${wa(waText)}" target="_blank" rel="noopener">WhatsApp ${WHATSAPP_SHOWN} <span class="btn__dot" aria-hidden="true"></span></a>
          ${booking ? `<a class="btn btn--light" href="${up}${bookPath(lang)}?town=${t.slug}">${BK[lang].link} <span class="btn__dot" aria-hidden="true"></span></a>` : `<a class="btn btn--light reach__mail" href="${home}#enquiry">${UI[lang].nav.cta} <span class="btn__dot" aria-hidden="true"></span></a>`}
        </div>
      </div>
    </section>
`;
}
// Where we work opens on the monstera with who we are, large and white, and what we do.
function hubHero(lang, up) {
  const id = places?.hub ?? 'monstera';
  const ph = places?.photos[id];
  if (!ph) return '';
  const X = TT[lang].hub.pitch;
  const b = `${up}assets/img/places/${id}`;
  return `    <section class="tw__hero tw__hero--brand" aria-labelledby="brand-title">
      <figure class="place place--hero">
        <img src="${b}-1600.webp" srcset="${b}-800.webp 800w, ${b}-1600.webp 1600w" sizes="(min-width: 768px) 96vw, 100vw" width="1600" height="800" fetchpriority="high" decoding="async" alt="${esc(ph[`alt_${lang}`])}">
      </figure>
      <div class="tw__pitch">
        <p class="label">${X.label}</p>
        <h2 class="tw__brand" id="brand-title">Studio CAVA</h2>
        <p class="tw__pitch-text">${esc(X.text)}</p>
        <div class="reach__actions">
          <a class="btn btn--dark" href="${wa(UI[lang].wa.general)}" target="_blank" rel="noopener">WhatsApp ${WHATSAPP_SHOWN} <span class="btn__dot" aria-hidden="true"></span></a>
          ${booking ? `<a class="btn btn--light" href="${up}${bookPath(lang)}">${BK[lang].link} <span class="btn__dot" aria-hidden="true"></span></a>` : ''}
        </div>
      </div>
    </section>
`;
}
function townPage(lang, t) {
  const L = TT[lang];
  const d = townOf(t);
  const c = climate(d);
  const s = sunFacts(d.coords[1], d.coords[0]);
  const muni = L.municipality(t, d);
  const P = paragraphs(lang, t, d, c, s, muni);
  const paths = { en: townPath('en', t.slug), es: townPath('es', t.slug) };
  const up = upFrom(paths[lang]);
  const home = up + UI[lang].dir;
  const waText = L.wa(t);
  const LB = L.labels(t);
  // our projects, nearest first (invented placeholder pins do not count)
  const work = projects.filter((p) => p.pin !== 'placeholder').map((p) => ({ p, km: km(d.coords, p.coords) })).sort((a, b) => a.km - b.km).slice(0, 3);
  const near = work[0].km <= 60;
  const est = costs ? estimateNode(costsData(), { ...EST_DEFAULT, town: t.slug }) : null;
  const Q = faq(lang, t, d, c, s, muni, { cost: est ? [usdK(est.total[0]), usdK(est.total[2])] : null, near: near ? { name: work[0].p.name, km: Math.round(work[0].km) } : null });
  const others = towns.filter((o) => o.slug !== t.slug).map((o) => ({ o, km: km(d.coords, townData.towns[o.slug].coords) })).sort((a, b) => a.km - b.km).slice(0, 3);
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'ProfessionalService', '@id': `${ORIGIN}/#studio`, name: 'Studio CAVA', url: `${ORIGIN}/`, telephone: `+${WHATSAPP}`, email: EMAIL,
        address: OFFICES_LD,
        areaServed: { '@type': 'Place', name: `${t.name}, ${d.canton}, ${d.province}, Costa Rica`, geo: { '@type': 'GeoCoordinates', latitude: d.coords[1], longitude: d.coords[0] } } },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Studio CAVA', item: `${ORIGIN}/${UI[lang].dir}` },
        { '@type': 'ListItem', position: 2, name: L.crumb, item: `${ORIGIN}/${townsPath(lang)}` },
        { '@type': 'ListItem', position: 3, name: t.name, item: `${ORIGIN}/${paths[lang]}` } ] },
      { '@type': 'FAQPage', mainEntity: Q.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
  };
  const fact = (k, v) => `        <div><dt>${k}</dt><dd>${esc(v)}</dd></div>`;
  // a town with an editorial layer (scripts/town-editorial.mjs) keeps this head, data and structured data,
  // and sets them out its own way
  if (EDITORIAL[t.slug]?.[lang]) return editorialTownPage(lang, t, { L, d, c, s, muni, P, paths, up, waText, LB, work, est, Q, others, ld, fact });
  return head(lang, {
    title: L.title(t), description: L.description(t, d, c, muni), paths,
    image: `${imgBase(work[0].p.slug, 1)}-1600.webp`, up, script: ['project.js', 'climate-map.js', 'permit-flow.js'], jsonld: ld,
  }) + `<div id="top"></div>
${bar(lang, up, paths, 'towns')}
<main class="page">
  <article class="tw" aria-labelledby="tw-title">
    <header class="proj__head cq">
      <p class="label proj__crumb"><a class="ulink" href="../">${L.crumb}</a><span>(${regions[t.region][lang]})</span></p>
      <h1 class="tw__title" id="tw-title"><span class="label tw__kicker">${L.kicker}</span> <span class="display">${esc(townArea(lang, t))}</span></h1>
    </header>
${townHero(lang, up, t, muni, waText)}    <section class="tw__intro grid">
      <div class="tw__lead">
        <p class="tw__standfirst">${esc(L.intro(t, d, c, muni)[0])}</p>
        <p class="large">${esc(L.intro(t, d, c, muni)[1])}</p>
      </div>
    </section>
${serviceCards(lang, up, t, muni)}    <section class="proj__body grid tw__facts" aria-labelledby="facts-title">
      <h2 class="label sheet__label" id="facts-title">${LB.facts}</h2>
      <dl class="sheet">
${[
  fact(L.facts.canton, d.canton === d.province ? d.canton : L.facts.cantonV(d)),
  fact(L.facts.permits, t.extra?.[lang]?.permitsFact ?? muni.replace(/^(the|la|el) /, '')),
  fact(L.facts.elevation, L.facts.elevationV(d)),
  fact(L.facts.rain, L.facts.rainV(c)),
  fact(L.facts.dry, L.facts.dryV(c)),
  fact(L.facts.lir, L.facts.road(d.roads.LIR)),
  fact(L.facts.sjo, L.facts.road(d.roads.SJO)),
  fact(L.facts.sun, L.facts.sunV(d)),
  fact(L.facts.pv, L.facts.pvV(d)),
].join('\n')}
      </dl>
      <figure class="pmap" data-pmap data-lng="${d.coords[0]}" data-lat="${d.coords[1]}" data-label="${esc(t.name)}" data-pin="exact">
        <div class="pmap__canvas" role="img" aria-label="${esc(lang === 'en' ? `Map of ${t.name} and the coast around it` : `Mapa de ${t.name} y sus alrededores`)}"></div>
        <figcaption class="pmap__cap label"><span>${esc(t.name)}</span><span class="pmap__note">${d.coords[1].toFixed(3)}° N, ${Math.abs(d.coords[0]).toFixed(3)}° ${lang === 'en' ? 'W' : 'O'}</span></figcaption>
      </figure>
    </section>
    <section class="tw__sec grid" aria-labelledby="year-title">
      <h2 class="label tw__label" id="year-title">${LB.year}</h2>
${rainChart(lang, t, d, c)}      <div class="tw__text">
${P.year.map((x) => `        <p class="large">${esc(x)}</p>`).join('\n')}
      </div>
      <div class="tw__text tw__build">
        <h3 class="tw__build-title">${TT[lang].year.best}</h3>
${P.build.map((x) => `        <p class="large">${esc(x)}</p>`).join('\n')}
      </div>
    </section>
${windSection(lang, t, d, c, P)}    <section class="tw__sec grid" aria-labelledby="map-title">
      <h2 class="label tw__label" id="map-title">${LB.map}</h2>
${climateMap(lang, { center: d.coords, zoom: 8.2, where: t.name, pins: towns.map((o) => ({ n: o.name, c: townData.towns[o.slug].coords, h: o.slug === t.slug ? '' : `../${o.slug}/`, here: o.slug === t.slug })) })}    </section>
    <section class="tw__sec grid" aria-labelledby="sun-title">
      <h2 class="label tw__label" id="sun-title">${LB.sun}</h2>
${sunDiagram(lang, t, d)}      <div class="tw__text tw__text--side">
${P.sun.map((x) => `        <p class="large">${esc(x)}</p>`).join('\n')}
      </div>
    </section>
    <section class="tw__sec grid" aria-labelledby="build-title">
      <h2 class="label tw__label" id="build-title">${LB.build}</h2>
${P.ownSteps ? `      <p class="large tw__aside">${lang === 'en' ? 'Building here follows its own route, set out below.' : 'Construir aquí sigue su propia ruta, que se explica abajo.'}</p>\n` : ''}${permitGuide && TOWN_MUNI[t.slug] ? `      <div class="tw__route" id="permits">
${permitHead(lang, up, t, muni)}${permitWidget(lang, up, { town: t.slug }, `${up}${guidePath(lang, permitGuide)}#source-`)}      </div>` : `      <div class="tw__route" id="permits">
${permitHead(lang, up, t, muni, true)}        <ol class="tw__steps">
${P.steps.map(([h, x], i) => `          <li><span class="label">(${pad(i + 1)})</span><h3>${esc(h)}</h3><p>${esc(x)}</p></li>`).join('\n')}
        </ol>
      </div>`}
${[P.zmt, P.note].filter(Boolean).map((x) => `      <p class="large tw__aside">${cite(x)}</p>`).join('\n')}
${guides.length || costs ? `      <ul class="tw__aside guide__links">
${costs ? `        <li><a class="ulink" href="${up}${townCostPath(lang, t.slug)}">${esc(ET[lang].town(t.name))} →</a></li>\n` : ''}${land?.towns[t.slug] ? `        <li><a class="ulink" href="${up}${landTownPath(lang, t.slug)}">${esc(LT[lang].town(t.name))} →</a></li>\n` : ''}${guides.map((g) => `        <li><a class="ulink" href="${up}${guidePath(lang, g)}">${esc(g[lang].link)} →</a></li>`).join('\n')}
      </ul>` : ''}
    </section>
${townExtra(lang, t)}    <section class="tw__sec tw__work" aria-labelledby="work-title">
      <h2 class="label" id="work-title">${near ? LB.workNear : LB.workFar}</h2>
${projectCards(lang, up, work.map(({ p, km: dist }) => ({ p, meta: near ? L.work.km(Math.round(dist)) : tr(lang, p, 'type') })))}    </section>
    <section class="tw__sec grid" aria-labelledby="faq-title">
      <h2 class="label tw__label" id="faq-title">${LB.faq}</h2>
      <div class="faq">
${Q.map(([q, a]) => faqItem(q, esc(a))).join('\n')}
      </div>
    </section>
    <nav class="tw__sec grid" aria-labelledby="near-title">
      <h2 class="label tw__label" id="near-title">${LB.nearby}</h2>
      <ul class="near">
${others.map(({ o, km: dist }) => `        <li><a class="ulink" href="../${o.slug}/">${esc(o.name)}</a><span class="label">${L.nearby.km(Math.round(dist))}</span></li>`).join('\n')}
        <li><a class="ulink near__all" href="../">${L.nearby.all} →</a></li>
      </ul>
    </nav>
    <p class="note tw__sources">${esc(L.sources(fetchedLabel(lang), d.station))}</p>
  </article>
${contact(lang, waText, up, `?town=${t.slug}`).replace(UI[lang].reach.text, esc(L.reach(t)))}</main>
${footer(lang, up, paths)}${waButton(lang, waText)}${end}`;
}

// A town's own permits section, when the place has rules beyond the usual (data/towns.json "extra").
function townExtra(lang, t) {
  const x = t.extra?.[lang];
  if (!x) return '';
  return `    <section class="tw__sec grid" id="${x.id}" aria-labelledby="extra-title">
      <h2 class="label tw__label" id="extra-title">${x.label}</h2>
      <div class="tw__text guide__body">
        <h3 class="guide__h2">${esc(x.title)}</h3>
${x.body.map((p) => `        <p class="large">${cite(p)}</p>`).join('\n')}
${x.steps ? `        <ol class="tw__steps guide__steps">
${x.steps.map(([h, p], k) => `          <li><span class="label">(${pad(k + 1)})</span><h3>${esc(h)}</h3><p>${cite(p)}</p></li>`).join('\n')}
        </ol>` : ''}
${x.tips ? `        <ul class="guide__tips">
${x.tips.map((p) => `          <li>${cite(p)}</li>`).join('\n')}
        </ul>` : ''}
        <ol class="guide__sources guide__sources--inline">
${(Array.isArray(x.sources) ? x.sources : t.extra[x.sources].sources).map((s, k) => sourceItem(lang, s, k, '          ')).join('\n')}
        </ol>
      </div>
    </section>
`;
}

// A town page with an editorial layer (scripts/town-editorial.mjs). Same head, structured data, photo,
// buttons, services, figures, tools and questions as townPage(); the order and the words change: who we are
// and what we design there first, then written sections that each stand on their own (two of them with the
// project that shows them), more of our projects (in their real places), the studio, working from abroad,
// the services, the lot and the cost side by side, the site data in one compact section whose detail opens
// under <details>, and the town's questions word for word (the structured data repeats them).
function editorialTownPage(lang, t, { L, d, c, s, muni, P, paths, up, waText, LB, work, est, Q, others, ld, fact }) {
  const ED = EDITORIAL[t.slug][lang];
  const fail = (m) => { throw new Error(`editorial ${t.slug} (${lang}): ${m}`); };
  if (t.extra) fail('the layer does not set out a town\'s own permits section (data/towns.json "extra") yet');
  const pr = (slug) => projects.find((p) => p.slug === slug) ?? fail(`no project ${slug}`);
  const para = (x, ind, cls = 'large') => `${ind}<p${cls ? ` class="${cls}"` : ''}>${esc(x)}</p>`;
  const cap1 = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  const linkTo = (key) => {
    if (key === 'studio') return studioPath(lang);
    if (key === 'founder') return founderPath(lang);
    if (key === 'intl') return exprPath(lang, expressions.find((x) => x.key === 'international') ?? fail('no international clients page'));
    if (key.startsWith('service:')) return servicePath(lang, services.find((x) => x.slug.en === key.slice(8)) ?? fail(`no service ${key}`));
    return fail(`unknown link ${key}`);
  };
  const linkList = (items, cls = 'te__links', ind = '        ') => (items.length ? `${ind}<ul class="${cls}">
${items.map(([href, txt]) => `${ind}  <li><a class="ulink" href="${href}">${esc(txt)} →</a></li>`).join('\n')}
${ind}</ul>
` : '');
  const ownLinks = (x) => (x.links ?? []).map(([k, txt]) => [up + linkTo(k), txt]);
  const figure = (f) => {
    if (!f) return '';
    const sz = '(min-width: 992px) 30vw, (min-width: 768px) 38vw, 92vw';
    if (f.project) {
      const p = pr(f.project);
      return `      <figure class="te__fig">
        ${picture(up, p.slug, f.n, altOf(lang, p, f.n), sz)}
        <figcaption class="note te__cap"><a class="ulink" href="${up}${projectPath(lang, p.slug)}">${esc(p.name)}</a>, ${esc(tr(lang, p, 'location'))}</figcaption>
      </figure>
`;
    }
    return `      <figure class="te__fig">
        ${procImg(lang, up, f.proc, sz)}
        <figcaption class="note te__cap">${esc(f.cap)}</figcaption>
      </figure>
`;
  };
  const headOf = (x, cls = 'te__head') => `      <div class="${cls}">
        <p class="label te__k">${esc(x.k)}</p>
        <h2 class="te__h2" id="${x.id}-title">${esc(x.h2)}</h2>
      </div>
`;
  // a project inside the section it shows: a large photo and a short text, the photo left or right
  const feature = (f) => {
    const p = pr(f.slug);
    const href = up + projectPath(lang, p.slug);
    return `      <div class="te-feat te-feat--${f.side === 'right' ? 'right' : 'left'}">
        <a class="te-feat__media" href="${href}" tabindex="-1" aria-hidden="true">${picture(up, p.slug, f.n, altOf(lang, p, f.n), '(min-width: 992px) 62vw, 92vw')}</a>
        <div class="te-feat__body">
          <h3 class="te-feat__h"><a class="ulink" href="${href}">${esc(p.name)}</a></h3>
          <p class="label te-feat__place">${esc(f.place)}</p>
          <p>${esc(f.p)}</p>
        </div>
      </div>
`;
  };
  // a written section: heading, paragraphs, links, and a photo or a project when it has one
  const section = (x, { p = x.p, links = ownLinks(x) } = {}) => `    <section class="tw__sec grid te${x.fig ? '' : ' te--wide'}${x.feature ? ' te--feat' : ''}" id="${x.id}" aria-labelledby="${x.id}-title">
${headOf(x)}      <div class="te__text">
${p.map((y) => para(y, '        ')).join('\n')}
${linkList(links)}      </div>
${figure(x.fig)}${x.feature ? feature(x.feature) : ''}    </section>
`;
  // half of a pair: two short sections side by side on a wide screen
  const half = (x, { p = x.p, links = ownLinks(x) } = {}) => `      <section class="te-half" id="${x.id}" aria-labelledby="${x.id}-title">
        <div class="te__head">
          <p class="label te__k">${esc(x.k)}</p>
          <h2 class="te__h2" id="${x.id}-title">${esc(x.h2)}</h2>
        </div>
        <div class="te__text">
${p.map((y) => para(y, '          ')).join('\n')}
${linkList(links, 'te__links', '          ')}        </div>
      </section>
`;

  // more projects, each in its own place
  const PJ = ED.projects;
  const projectsSec = `    <section class="tw__sec grid te te--projects" id="${PJ.id}" aria-labelledby="${PJ.id}-title">
${headOf(PJ)}      <div class="te__text te__text--wide">
${para(PJ.intro, '        ')}
${linkList([[up + projectsPath(lang), PJ.all]])}      </div>
      <ol class="te-sel" role="list">
${PJ.items.map((it) => { const p = pr(it.slug); const href = up + projectPath(lang, p.slug); return `        <li class="te-sel__item">
          <a class="te-sel__media" href="${href}" tabindex="-1" aria-hidden="true">${picture(up, p.slug, it.n, altOf(lang, p, it.n), '(min-width: 992px) 30vw, (min-width: 768px) 46vw, 92vw')}</a>
          <h3 class="te-feat__h"><a class="ulink" href="${href}">${esc(p.name)}</a></h3>
          <p class="label te-feat__place">${esc(it.place)}</p>
          <p class="te-sel__text">${esc(it.p)}</p>
        </li>`; }).join('\n')}
      </ol>
    </section>
`;

  // the lot and the cost, side by side; the cost opens on the estimator's figure
  const CO = ED.costs;
  const costLinks = [
    ...(costs ? [[up + townCostPath(lang, t.slug), ET[lang].town(t.name)]] : []),
    ...(land?.towns[t.slug] ? [[up + landTownPath(lang, t.slug), LT[lang].town(t.name)]] : []),
  ];
  const pairSec = `    <div class="tw__sec grid te-pair">
${half(ED.lot)}${half(CO, { p: [...(est ? [CO.lead(usdK(est.total[0]), usdK(est.total[2]))] : []), ...CO.p], links: costLinks })}    </div>
`;

  // the site data: three figures, then six entries; each shows its heading and conclusion, and opens on
  // the rest (the paragraphs, charts, maps, figures and the permit tool) under <details>
  const TC = ED.tech;
  const M = MONTHS[lang];
  const FACT = {
    canton: () => fact(L.facts.canton, d.canton === d.province ? d.canton : L.facts.cantonV(d)),
    permits: () => fact(L.facts.permits, muni.replace(/^(the|la|el) /, '')),
    elevation: () => fact(L.facts.elevation, L.facts.elevationV(d)),
    rain: () => fact(L.facts.rain, L.facts.rainV(c)),
    dry: () => fact(L.facts.dry, L.facts.dryV(c)),
    lir: () => fact(L.facts.lir, L.facts.road(d.roads.LIR)),
    sjo: () => fact(L.facts.sjo, L.facts.road(d.roads.SJO)),
    sun: () => fact(L.facts.sun, L.facts.sunV(d)),
    pv: () => fact(L.facts.pv, L.facts.pvV(d)),
  };
  const facts = (keys, cls) => `<dl class="sheet ${cls}">
${keys.map((k) => FACT[k]()).join('\n')}
      </dl>
`;
  const placed = new Set(['elevation', 'rain', 'dry', ...Object.values(TC.facts).flat()]);
  if (Object.keys(FACT).some((k) => !placed.has(k))) fail('a fact of the sheet has no place');
  const ind = (html, by) => html.replace(/^(?=.)/gm, ' '.repeat(by));
  const pl = (xs, f = esc, x = '              ') => xs.filter(Boolean).map((y) => `${x}<p>${f(y)}</p>`).join('\n');
  const rainYear = c.wet ? TC.rainYear(num(lang, c.total), c.wetShare, M[c.wet.start], M[(c.wet.start + c.wet.n - 1) % 12]) : null;
  const tool = permitGuide && TOWN_MUNI[t.slug];
  const PRL = PR[lang];
  const guideLinks = guides.map((g) => [up + guidePath(lang, g), g[lang].link]);
  const wind = d.station.windOk ? P.wind : [];
  const R = Object.fromEntries(TC.rows.map((r) => [r.id, r]));
  const need = ['rain', 'sun', 'wind', 'build', 'site', 'permits'];
  if (need.some((k) => !R[k])) fail('the site data needs its six rows');
  // each row: [what shows, what opens]
  const rows = {
    rain: [[rainYear, R.rain.sum], `${pl(P.year)}
${ind(rainChart(lang, t, d, c), 8)}`],
    sun: [[R.sun.sum], `${pl(P.sun)}
${ind(sunDiagram(lang, t, d), 8)}              ${facts(TC.facts.sun, 'te__sheet')}`],
    wind: [[wind.at(-1)], wind.length ? `${pl(wind.slice(0, -1))}
${ind(windRoses(lang, t, d, c), 8)}${ind(climateMap(lang, { center: d.coords, zoom: 8.2, where: t.name, pins: towns.map((o) => ({ n: o.name, c: townData.towns[o.slug].coords, h: o.slug === t.slug ? '' : `../${o.slug}/`, here: o.slug === t.slug })) }), 8)}` : ''],
    build: [[P.build[0]], pl(P.build.slice(1))],
    site: [[P.note ?? R.site.sum], `${pl([P.zmt], cite)}
              <figure class="pmap te__pmap" data-pmap data-lng="${d.coords[0]}" data-lat="${d.coords[1]}" data-label="${esc(t.name)}" data-pin="exact">
                <div class="pmap__canvas" role="img" aria-label="${esc(lang === 'en' ? `Map of ${t.name} and the coast around it` : `Mapa de ${t.name} y sus alrededores`)}"></div>
                <figcaption class="pmap__cap label"><span>${esc(t.name)}</span><span class="pmap__note">${d.coords[1].toFixed(3)}° N, ${Math.abs(d.coords[0]).toFixed(3)}° ${lang === 'en' ? 'W' : 'O'}</span></figcaption>
              </figure>
              ${facts(TC.facts.site, 'te__sheet')}`],
    permits: [[R.permits.sum(cap1(muni))], `${pl([tool ? PRL.hereText(t.name, muni) : PRL.farText(t.name, muni)])}
${linkList(guideLinks, 'tc__links', '              ')}              ${facts(TC.facts.permits, 'te__sheet')}${tool ? `              <p class="label prh__tool">${PRL.tool}</p>
              <ol class="prh__how">
${PRL.how.map((x, i) => `                <li><span class="label">(${i + 1})</span><span>${esc(x)}</span></li>`).join('\n')}
              </ol>
${ind(permitWidget(lang, up, { town: t.slug }, `${up}${guidePath(lang, permitGuide)}#source-`), 8)}` : `              <ol class="tw__steps">
${P.steps.map(([h, x], i) => `                <li><span class="label">(${pad(i + 1)})</span><h4>${esc(h)}</h4><p>${esc(x)}</p></li>`).join('\n')}
              </ol>
`}`],
  };
  const entry = (k, i) => {
    const [shown, opens] = rows[k];
    return `        <li class="tc__item" id="${k}">
          <span class="label tc__n" aria-hidden="true">(${pad(i + 1)})</span>
          <h3 class="tc__h">${esc(R[k].title)}</h3>
          <p class="tc__sum">${shown.filter(Boolean).map((y) => (k === 'site' ? cite(y) : esc(y))).join(' ')}</p>${opens ? `
          <details class="faq__item tc__more">
            <summary class="faq__q"><span class="tc__more-t">${esc(R[k].more)}</span><span class="faq__sign" aria-hidden="true"></span></summary>
            <div class="faq__a tc__more-a">
${opens.replace(/\n$/, '')}
            </div>
          </details>` : ''}
        </li>`;
  };
  const techSec = `    <section class="tw__sec grid te te--tech" id="${TC.id}" aria-labelledby="${TC.id}-title">
${headOf(TC)}      <div class="te__text te__text--wide">
${para(TC.lead, '        ')}
      </div>
      ${facts(['rain', 'dry', 'elevation'], 'te__glance')}      <ol class="tc" role="list">
${need.map(entry).join('\n')}
      </ol>
      <p class="note te__sources">${esc(L.sources(fetchedLabel(lang), d.station))}</p>
    </section>
`;

  return head(lang, {
    title: L.title(t), description: L.description(t, d, c, muni), paths,
    image: `${imgBase(work[0].p.slug, 1)}-1600.webp`, up, script: ['project.js', 'climate-map.js', 'permit-flow.js', 'town-editorial.js'], jsonld: ld, css: 'town-editorial.css',
  }) + `<div id="top"></div>
${bar(lang, up, paths, 'towns')}
<main class="page">
  <article class="tw" aria-labelledby="tw-title">
    <header class="proj__head cq">
      <p class="label proj__crumb"><a class="ulink" href="../">${L.crumb}</a><span>(${regions[t.region][lang]})</span></p>
      <h1 class="tw__title" id="tw-title"><span class="label tw__kicker">${L.kicker}</span> <span class="display">${esc(townArea(lang, t))}</span></h1>
    </header>
${townHero(lang, up, t, muni, waText, ED.pitch)}    <section class="tw__intro grid">
      <div class="tw__lead">
        <p class="tw__standfirst">${esc(ED.intro)}</p>
      </div>
    </section>
${ED.sections.map((x) => section(x)).join('')}${projectsSec}${section(ED.studio)}${section(ED.abroad)}${serviceCards(lang, up, t, muni)}${pairSec}${techSec}    <section class="tw__sec grid" aria-labelledby="faq-title">
      <h2 class="label tw__label" id="faq-title">${LB.faq}</h2>
      <div class="faq">
${Q.map(([q, a]) => faqItem(q, esc(a))).join('\n')}
      </div>
    </section>
    <nav class="tw__sec grid" aria-labelledby="near-title">
      <h2 class="label tw__label" id="near-title">${LB.nearby}</h2>
      <ul class="near">
${others.map(({ o, km: dist }) => `        <li><a class="ulink" href="../${o.slug}/">${esc(o.name)}</a><span class="label">${L.nearby.km(Math.round(dist))}</span></li>`).join('\n')}
        <li><a class="ulink near__all" href="../">${L.nearby.all} →</a></li>
      </ul>
    </nav>
  </article>
${contact(lang, waText, up, `?town=${t.slug}`).replace(UI[lang].reach.text, esc(L.reach(t)))}</main>
${footer(lang, up, paths)}${waButton(lang, waText)}${end}`;
}

// ---------- /architects/ and /es/arquitectos/: where we work ----------
// The services as cards, the heading in the first cell. On a town's page the lot study names the town and
// the permits name its council.
// a service's one line, said for a town: the lot study names the town, the permits its council
const svcLocal = (lang, t, muni, s, txt) => {
  if (!t) return txt;
  if (s.slug.en === 'lot-study') return txt.replace(lang === 'en' ? /^Before you buy:/ : /^Antes de comprar:/, lang === 'en' ? `Before you buy in ${t.name}:` : `Antes de comprar en ${t.name}:`);
  if (s.slug.en === 'permits') return txt.replace(lang === 'en' ? 'the municipality' : 'la municipalidad', muni);
  return txt;
};
function serviceCards(lang, up, t = null, muni = null) {
  const S = SVT[lang];
  const local = (s, txt) => svcLocal(lang, t, muni, s, txt);
  return `    <section class="${t ? 'tw__sec ' : ''}sv${t ? '' : ' sv--page'}" aria-labelledby="sv-title">
      <div class="sv__intro">
        <h2 class="label" id="sv-title">${t ? S.here(esc(t.name)) : S.ours}</h2>
        <p class="sv__lead">${esc(S.lead)}</p>
        <p class="sv__text">${esc(S.leadText)}</p>
        <a class="label ulink sv__all" href="${up}${servicesPath(lang)}">${S.allSvc} →</a>
      </div>
      <ol class="sv__list" role="list">
${services.map((s, i) => { const T = s[lang]; const [sl, n] = s.image.split('/'); const pic = serviceImages(s.slug.en)[0]; const sz = '(min-width: 1100px) 23vw, min(78vw, 19rem)'; return `        <li class="gcard sv__card"><a class="gcard__link" href="${up}${servicePath(lang, s)}">
          <span class="gcard__media">${pic ? procImg(lang, up, pic, sz) : picture(up, sl, +n, altOf(lang, projects.find((p) => p.slug === sl), +n), sz)}</span>
          <span class="label gcard__k">(${pad(i + 1)})</span>
          <span class="gcard__title">${esc(T.name)}</span>
          <span class="gcard__text">${esc(local(s, plain(T.card)))}</span>
          <span class="gcard__foot label"><span>${esc(T.time)} · ${esc(T.fee)}</span><span class="gcard__go" aria-hidden="true">→</span></span>
        </a></li>`; }).join('\n')}
      </ol>
    </section>
`;
}
// A town as a card on where we work: its photo (one of our projects when we have one there), the year's
// rain and dry season, the nearer airport, and how many of our projects have it as their nearest town
// (each project counts once, as on its own page).
function townCard(lang, up, t) {
  const H = TT[lang].hub;
  const d = townOf(t);
  const c = climate(d);
  const ours = projects.filter((p) => p.pin !== 'placeholder' && nearTown(p)?.t.slug === t.slug).length;
  // a strip cut from the town's band, which places.py already framed on its subject
  const P = townPhoto(lang, up, t, { sz: '(min-width: 1200px) 23vw, (min-width: 900px) 31vw, 46vw' });
  return `          <li class="gcard tcard"><a class="gcard__link" href="${t.slug}/">
            <span class="gcard__media">${P.img}${ours ? `<span class="label tcard__ours">${H.ours(ours)}</span>` : ''}</span>
            <span class="gcard__title">${esc(t.name)}</span>
            <span class="label gcard__count">${esc(d.canton)}</span>
            <span class="gcard__text">${esc(H.cardRain(c))}<br>${esc(H.cardDry(c))}</span>
            <span class="gcard__foot label"><span>${esc(H.cardAir(d))}</span><span class="gcard__go" aria-hidden="true">→</span></span>
          </a></li>`;
}
function hubPage(lang) {
  const L = TT[lang];
  const H = L.hub;
  const paths = { en: townsPath('en'), es: townsPath('es') };
  const up = upFrom(paths[lang]);
  const rows = Object.keys(regions).map((r) => {
    const list = towns.filter((t) => t.region === r);
    if (!list.length) return '';
    return `        <tbody>
          <tr class="hub__region"><th colspan="8" scope="rowgroup">${regions[r][lang]}</th></tr>
${list.map((t) => { const d = townOf(t); const c = climate(d); return `          <tr><th scope="row"><a class="ulink" href="${t.slug}/">${esc(t.name)}</a></th><td>${esc(d.canton)}</td><td>${num(lang, c.total)} mm</td><td>${esc(L.facts.dryV(c))}</td><td>${c.tmaxHot} °C, ${MONTHS[lang][c.hottest]}</td><td>${num(lang, d.ghi)} kWh/m²</td><td>${duration(d.roads.LIR.min)}</td><td>${duration(d.roads.SJO.min)}</td></tr>`; }).join('\n')}
        </tbody>`;
  }).join('\n');
  return head(lang, { title: H.title, description: H.description, paths, image: `${imgBase('tragaluz-retreat', 3)}-1600.webp`, up, script: 'climate-map.js' }) + `<div id="top"></div>
${bar(lang, up, paths, 'towns')}
<main class="page">
  <article class="mf" aria-labelledby="hub-title">
    <header class="mf__head grid">
      <span class="label mf__label">${H.label}</span>
      <h1 class="display mf__title" id="hub-title"><span>${esc(H.h1[0])}</span><span class="right">${esc(H.h1[1])}</span></h1>
      <p class="h3 mf__intro">${esc(H.intro)}</p>
    </header>
${hubHero(lang, up)}    <div class="hub__map">
${climateMap(lang, { center: [-84.25, 9.85], zoom: 6.9, bounds: [[-85.95, 8.0], [-82.55, 11.22]], where: 'Costa Rica', pins: towns.map((o) => ({ n: o.name, c: townData.towns[o.slug].coords, h: `${o.slug}/` })) })}    </div>
    <div class="tgroups">
${Object.keys(regions).map((r) => { const list = towns.filter((t) => t.region === r); return list.length ? `      <section class="tgroup" aria-labelledby="rg-${r}">
        <h2 class="label tgroup__title" id="rg-${r}">(${regions[r][lang]})</h2>
        <ol class="tcards">
${list.map((t) => townCard(lang, up, t)).join('\n')}
        </ol>
      </section>` : ''; }).filter(Boolean).join('\n')}
    </div>
    <details class="hub__compare">
      <summary class="label">${esc(H.compare(towns.length))}</summary>
      <div class="hub__wrap">
        <table class="hub__table">
          <thead><tr>${H.cols.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead>
${rows}
        </table>
      </div>
    </details>
    <p class="note tw__sources">${esc(L.sources(fetchedLabel(lang)))}${(() => { const cr = towns.map((t) => [t, places?.photos[places?.towns[t.slug]]]).filter(([, ph]) => ph?.license); return cr.length ? ` ${lang === 'en' ? 'Photos' : 'Fotos'}: ${cr.map(([t, ph]) => `${esc(t.name)}, <a class="ulink" href="${esc(ph.url)}" target="_blank" rel="noopener">${esc(ph.by)}</a> (${esc(ph.license)})`).join('; ')}.` : ''; })()}</p>
  </article>
${serviceCards(lang, up)}${guides.length ? `  <section class="related hub__guides" aria-labelledby="hub-guides-title">
    <div class="related__head"><h2 class="label" id="hub-guides-title">${lang === 'en' ? '(Guides and tools)' : '(Guías y herramientas)'}</h2><a class="label ulink" href="${up}${guidesIndexPath(lang)}">${GT[lang].guides} →</a></div>
${guideCards(lang, up, costs ? [estimatorCard(lang, up)] : [])}${land || permitGuide ? `    <p class="label hub__tools">${[land ? `<a class="ulink" href="${up}${landPath(lang)}">${esc(LT[lang].name)} →</a>` : '', permitGuide ? `<a class="ulink" href="${up}${permitPath(lang)}">${esc(PR[lang].link)} →</a>` : ''].filter(Boolean).join('')}</p>\n` : ''}  </section>
` : ''}  <section class="related" aria-labelledby="hub-work-title">
    <div class="related__head"><h2 class="label" id="hub-work-title">${H.work}</h2><a class="label ulink" href="${up}${projectsPath(lang)}">${H.all} →</a></div>
${projectCards(lang, up, [...projects].sort((a, b) => (a.status === 'Built' ? 0 : 1) - (b.status === 'Built' ? 0 : 1)).slice(0, 6).map((p) => ({ p, meta: placeOf(lang, p) })))}  </section>
${contact(lang, UI[lang].wa.general, up)}</main>
${footer(lang, up, paths)}${waButton(lang, UI[lang].wa.general)}${end}`;
}

// ---------- Guides: /guides/<slug>/, /es/guias/<slug>/ (or under where we work) ----------
const guidePath = (lang, g) => `${UI[lang].dir}${g.dir[lang]}/${g.slug[lang]}/`;
const GT = {
  en: { label: '(Guide)', reviewed: (d) => `Reviewed ${d}. General information, not legal advice: rules change, and each municipality applies them its own way.`, contents: '(Contents)', faq: '(Questions)', sources: '(Sources)', guides: 'Guides' },
  es: { label: '(Guía)', reviewed: (d) => `Revisada en ${d}. Información general, no asesoría legal: las reglas cambian y cada municipalidad las aplica a su manera.`, contents: '(Contenido)', faq: '(Preguntas)', sources: '(Fuentes)', guides: 'Guías' },
};
// One source line, in the page's language when the source has a Spanish version.
const sourceItem = (lang, s, k, indent) => {
  const f = (key) => (lang === 'es' && s[`${key}_es`]) || s[key];
  return `${indent}<li id="source-${k + 1}"><a class="ulink" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(f('title'))}</a>${s.publisher ? `. ${esc(f('publisher'))}` : ''}${s.date ? `, ${esc(f('date'))}` : ''}.</li>`;
};
// The method and its sources as a product page sets its footnotes: small, light, in a centred column at
// the foot of the page, after the contact block.
const finePrint = (lang, id, title, paras, sources, cls = '') => `  <section class="fine${cls ? ` ${cls}` : ''}" aria-labelledby="${id}">
    <div class="fine__in">
      <h2 class="fine__title" id="${id}">${esc(title)}</h2>
${paras.map((x) => `      <p>${cite(x)}</p>`).join('\n')}
      <ol class="fine__sources">
${sources.map((x, k) => sourceItem(lang, x, k, '        ')).join('\n')}
      </ol>
    </div>
  </section>
`;
// "[3]" in a guide's text becomes a numbered link to its source
const cite = (s) => esc(s).replace(/\[(\d+(?:,\s*\d+)*)\]/g, (m, ns) => `<sup class="cite">${ns.split(/,\s*/).map((n) => `<a href="#source-${n}">${n}</a>`).join(',')}</sup>`);
function guidePage(lang, g) {
  const G = g[lang];
  const L = GT[lang];
  const paths = { en: guidePath('en', g), es: guidePath('es', g) };
  const up = upFrom(paths[lang]);
  const [y, m] = g.reviewed.split('-');
  const reviewed = lang === 'en' ? `${MONTHS.en[m - 1]} ${y}` : `${MONTHS.es[m - 1]} de ${y}`;
  const sec = (s, i) => `    <section class="tw__sec grid" id="${s.id}" aria-labelledby="g-${s.id}">
      <p class="label tw__label">${s.label ?? `(${pad(i + 1)})`}</p>
      <div class="tw__text guide__body">
        <h2 class="guide__h2" id="g-${s.id}">${esc(s.title)}</h2>
${(s.body ?? []).map((x) => `        <p class="large">${cite(x)}</p>`).join('\n')}
${s.steps ? `        <ol class="tw__steps guide__steps">
${s.steps.map(([h, x], k) => `          <li><span class="label">(${pad(k + 1)})</span><h3>${esc(h)}</h3><p>${cite(x)}</p></li>`).join('\n')}
        </ol>` : ''}
${s.table ? `        <div class="hub__wrap"><table class="hub__table guide__table"><thead><tr>${s.table.head.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>
${s.table.rows.map((r) => `          <tr>${r.map((c, k) => (k === 0 ? `<th scope="row">${cite(c)}</th>` : `<td>${cite(c)}</td>`)).join('')}</tr>`).join('\n')}
        </tbody></table></div>` : ''}
${s.tips ? `        <ul class="guide__tips">
${s.tips.map((x) => `          <li>${cite(x)}</li>`).join('\n')}
        </ul>` : ''}
${(s.after ?? []).map((x) => `        <p class="large">${cite(x)}</p>`).join('\n')}
      </div>
    </section>
`;
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Article', headline: G.title.split(' | ')[0], description: G.description, inLanguage: lang, dateModified: g.reviewed, author: { '@type': 'Organization', name: 'Studio CAVA', url: `${ORIGIN}/` }, publisher: { '@type': 'Organization', name: 'Studio CAVA' }, mainEntityOfPage: `${ORIGIN}/${paths[lang]}` },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Studio CAVA', item: `${ORIGIN}/${UI[lang].dir}` }, { '@type': 'ListItem', position: 2, name: G.crumb, item: `${ORIGIN}/${UI[lang].dir}${g.dir[lang]}/` }, { '@type': 'ListItem', position: 3, name: G.title.split(' | ')[0], item: `${ORIGIN}/${paths[lang]}` }] },
      ...(G.faq?.length ? [{ '@type': 'FAQPage', mainEntity: G.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a.replace(/\s*\[\d+(?:,\s*\d+)*\]/g, '') } })) }] : []),
    ],
  };
  return head(lang, { title: G.title, description: G.description, paths, image: `${imgBase(g.image.split('/')[0], g.image.split('/')[1])}-1600.webp`, up, jsonld: ld }) + `<div id="top"></div>
${bar(lang, up, paths, 'guides')}
<main class="page">
  <article class="guide" aria-labelledby="guide-title">
    <header class="mf__head grid guide__head">
      <p class="label mf__label">${L.label}</p>
      <h1 class="display mf__title" id="guide-title"><span>${esc(G.h1[0])}</span><span class="right">${esc(G.h1[1])}</span></h1>
      <p class="h3 mf__intro">${cite(G.intro)}</p>
      <p class="note guide__reviewed">${L.reviewed(reviewed)}</p>
    </header>
    <nav class="tw__sec grid guide__toc" aria-labelledby="toc-title">
      <h2 class="label tw__label" id="toc-title">${L.contents}</h2>
      <ol class="guide__contents">
${G.sections.map((s) => `        <li><a class="ulink" href="#${s.id}">${esc(s.title)}</a></li>`).join('\n')}
      </ol>
    </nav>
${G.sections.map(sec).join('')}${G.faq?.length ? `    <section class="tw__sec grid" aria-labelledby="faq-title">
      <h2 class="label tw__label" id="faq-title">${L.faq}</h2>
      <div class="faq">
${G.faq.map(([q, a]) => faqItem(q, cite(a))).join('\n')}
      </div>
    </section>
` : ''}    <section class="tw__sec grid" aria-labelledby="sources-title">
      <h2 class="label tw__label" id="sources-title">${L.sources}</h2>
      <ol class="guide__sources">
${(Array.isArray(G.sources) ? G.sources : g[G.sources].sources).map((s, k) => sourceItem(lang, s, k, '        ')).join('\n')}
      </ol>
    </section>
    <nav class="tw__sec grid" aria-labelledby="related-guides">
      <h2 class="label tw__label" id="related-guides">${lang === 'en' ? '(Related)' : '(Relacionado)'}</h2>
      <ul class="tw__aside guide__links">
${guides.filter((o) => o !== g).map((o) => `        <li><a class="ulink" href="${up}${guidePath(lang, o)}">${esc(o[lang].link)} →</a></li>`).join('\n')}
${towns.filter((t) => t.extra).map((t) => `        <li><a class="ulink" href="${up}${townPath(lang, t.slug)}">${esc(t.extra[lang].title)} →</a></li>`).join('\n')}
${costs ? `        <li><a class="ulink" href="${up}${estimatorPath(lang)}">${esc(ET[lang].name)} →</a></li>\n` : ''}${permitGuide ? `        <li><a class="ulink" href="${up}${permitPath(lang)}">${esc(PR[lang].name)} →</a></li>\n` : ''}${serviceLink(lang, up, 'permits', { en: 'Building permits, filed for you', es: 'Permisos de construcción, tramitados por nosotros' })}${exprLinks(lang, up, 'guides')}        <li><a class="ulink" href="${up}${townsPath(lang)}">${lang === 'en' ? 'Rain, sun, wind and permits, town by town' : 'Lluvia, sol, viento y permisos, pueblo por pueblo'} →</a></li>
      </ul>
    </nav>
  </article>
${contact(lang, UI[lang].wa.general, up)}</main>
${footer(lang, up, paths)}${waButton(lang, UI[lang].wa.general)}${end}`;
}

// /guides/ and /es/guias/: the list of guides
const GUIDES_DIR = { en: 'guides', es: 'guias' };
const guidesIndexPath = (lang) => `${UI[lang].dir}${GUIDES_DIR[lang]}/`;
// The guides as cards (/guides/, and where we work), with any `extra` cards after them.
function guideCards(lang, up, extra = []) {
  const cards = [...guides.map((g) => {
    const [sl, n] = g.image.split('/'); const pr = projects.find((o) => o.slug === sl);
    const srcs = (Array.isArray(g[lang].sources) ? g[lang].sources : g[g[lang].sources].sources).length;
    const date = new Date(`${g.reviewed}T12:00:00Z`).toLocaleDateString(lang === 'en' ? 'en-GB' : 'es-CR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).replace('.', '');
    return { href: `${up}${guidePath(lang, g)}`, img: picture(up, sl, +n, altOf(lang, pr, +n), '4rem'), kind: lang === 'en' ? 'Guide' : 'Guía', count: lang === 'en' ? `${srcs} sources` : `${srcs} fuentes`, title: g[lang].link, text: g[lang].description,
      listLabel: lang === 'en' ? 'Contents' : 'Contenido', list: g[lang].sections.map((x, k) => [pad(k + 1), x.title]), foot: lang === 'en' ? `Reviewed ${date}` : `Revisada el ${date}`, go: lang === 'en' ? 'Read' : 'Leer' };
  }), ...extra];
  return `    <ol class="gcards">
${cards.map((c, i) => `      <li class="gcard">
        <a class="gcard__link" href="${c.href}">
          <span class="gcard__top"><span class="gcard__thumb">${c.img}</span><span class="label gcard__kind"><span>(${pad(i + 1)}) ${esc(c.kind)}</span><span class="gcard__count">${esc(c.count)}</span></span></span>
          <span class="gcard__title">${esc(c.title)}</span>
          <span class="gcard__text">${esc(c.text)}</span>
          <span class="gcard__list"><span class="label gcard__listlabel">${esc(c.listLabel)}</span>${c.list.map(([k, v, sub]) => `<span class="gcard__row"><span class="gcard__k">${esc(k)}</span><span>${esc(v)}${sub && sub !== v ? `<span class="gcard__sub">${esc(sub)}</span>` : ''}</span></span>`).join('')}</span>
          <span class="label gcard__foot"><span>${esc(c.foot)}</span><span class="gcard__go">${esc(c.go)} →</span></span>
        </a>
      </li>`).join('\n')}
    </ol>
`;
}
// the card for where we work, on /guides/
function townsCard(lang, up) {
  const ph = places?.photos?.monstera; const b = `${up}assets/img/places/monstera`;
  return { href: `${up}${townsPath(lang)}`, img: ph ? `<img src="${b}-800.webp" width="800" height="400" loading="lazy" decoding="async" alt="${esc(ph[`alt_${lang}`])}">` : '', kind: lang === 'en' ? 'Towns' : 'Pueblos', count: lang === 'en' ? `${towns.length} towns` : `${towns.length} pueblos`, title: lang === 'en' ? 'Where we work' : 'Dónde trabajamos', text: lang === 'en' ? 'Rain, sun, wind and permits for every town where we design, each on its own page.' : 'Lluvia, sol, viento y permisos de cada pueblo donde diseñamos, cada uno en su página.',
    listLabel: lang === 'en' ? 'Regions' : 'Regiones', list: Object.keys(regions).map((r) => { const ts = towns.filter((t) => t.region === r); return [String(ts.length), regions[r][lang], ts.map((t) => t.name).join(', ')]; }).sort((a, b) => b[0] - a[0]), foot: lang === 'en' ? 'Climate data by town' : 'Datos de clima por pueblo', go: lang === 'en' ? 'Open' : 'Abrir' };
}
// the cost estimator as a card, beside the guides on where we work
function estimatorCard(lang, up) {
  const en = lang === 'en';
  return { href: `${up}${estimatorPath(lang)}`, img: picture(up, 'casa-alcaravan', 2, altOf(lang, projects.find((o) => o.slug === 'casa-alcaravan'), 2), '4rem'), kind: en ? 'Tool' : 'Herramienta', count: en ? `${towns.length} towns` : `${towns.length} pueblos`, title: ET[lang].name, text: ET[lang].description,
    listLabel: en ? 'What it gives' : 'Qué da', list: (en ? ['Construction, by part', 'Design, permits and taxes', 'The schedule, with the dry season', 'What a budget builds'] : ['Construcción, por partes', 'Diseño, permisos e impuestos', 'El cronograma, con la época seca', 'Lo que construye un presupuesto']).map((x, k) => [pad(k + 1), x]),
    foot: en ? 'Hacienda values, builders\' prices' : 'Valores de Hacienda, precios de constructores', go: en ? 'Open' : 'Abrir' };
}
function guidesIndex(lang) {
  const paths = { en: guidesIndexPath('en'), es: guidesIndexPath('es') };
  const up = upFrom(paths[lang]);
  const H = lang === 'en'
    ? { title: 'Guides to building in Costa Rica | Studio CAVA', description: 'What it takes to build in Costa Rica: permits, condominiums and the places we work, with sources.', h1: ['Guides', 'to building'], intro: 'What it takes to build in Costa Rica, step by step, with the law or the office behind every step.' }
    : { title: 'Guías para construir en Costa Rica | Studio CAVA', description: 'Lo que hace falta para construir en Costa Rica: permisos, condominios y los lugares donde trabajamos, con fuentes.', h1: ['Guías', 'para construir'], intro: 'Lo que hace falta para construir en Costa Rica, paso a paso, con la ley o la oficina detrás de cada paso.' };
  return head(lang, { title: H.title, description: H.description, paths, image: `${imgBase('papagayo-404', 1)}-1600.webp`, up }) + `<div id="top"></div>
${bar(lang, up, paths, 'guides')}
<main class="page">
  <article class="mf" aria-labelledby="gi-title">
    <header class="mf__head grid">
      <span class="label mf__label">${GT[lang].label}</span>
      <h1 class="display mf__title" id="gi-title"><span>${esc(H.h1[0])}</span><span class="right">${esc(H.h1[1])}</span></h1>
      <p class="h3 mf__intro">${esc(H.intro)}</p>
    </header>
${guideCards(lang, up, [townsCard(lang, up)])}  </article>
${contact(lang, UI[lang].wa.general, up)}</main>
${footer(lang, up, paths)}${waButton(lang, UI[lang].wa.general)}${end}`;
}

// ---------- /tools/cost-estimator/ and /es/herramientas/estimador-de-costos/ ----------
// The numbers live in data/costs.json, each with its source; the build adds the towns' dry season and
// solar yield and publishes it as site/assets/data/costs.json for site/assets/js/estimator.js.
const COSTS_PATH = join(ROOT, 'data', 'costs.json');
const costs = existsSync(COSTS_PATH) ? JSON.parse(readFileSync(COSTS_PATH, 'utf8')) : null;
const estimatorPath = (lang) => (lang === 'en' ? 'tools/cost-estimator/' : 'es/herramientas/estimador-de-costos/');
// the year the rates are from, for the titles and descriptions that name it
const COST_YEAR = costs?.updated?.slice(0, 4) ?? '';
const ET = {
  en: {
    title: 'Building cost estimator for Costa Rica | Studio CAVA',
    description: 'What a house, a villa or a hotel costs to build in Costa Rica, town by town: official values, CFIA fees, VAT and builders\' prices, month by month.',
    label: '(Tool)', h1: ['Cost', 'estimator'],
    intro: 'What a house, a hotel or any other building costs to build in Costa Rica, and how long it takes, in a few choices. The numbers come from the Ministry of Finance, the CFIA and builders, and every one has its source below.',
    where: 'Where', other: 'Somewhere else in Costa Rica', what: 'What you are building', typeSearch: 'Type to search: house, cabins, restaurant…', typeNone: 'Nothing by that name. Try house, hotel, cabins or warehouse.', typeSingle: 'Hacienda gives a single value for this type, so the finish does not change it.',
    size: 'Built area', storeys: 'Storeys', quality: 'Finish level', qualities: { standard: 'Standard', high: 'High', luxury: 'Luxury' },
    qualityNotes: { standard: 'Three or four good bathrooms, a designed facade, some double heights', high: 'Very good bathrooms, ceilings of 3 to 5 m, large glazing', luxury: 'Marble, fine woods, imported finishes' },
    site: 'Lot', slopes: { flat: 'Flat', gentle: 'Gentle slope', steep: 'Steep' },
    extras: 'Extras', pool: 'Pool', pools: { 0: 'None', 15: 'Plunge, 15 m²', 32: 'Pool, 32 m²', 50: 'Large, 50 m²' }, deck: 'Terraces and decks',
    solar: 'Solar panels', landscape: 'Landscaping', furniture: 'Furniture, ready to rent', land: 'The land', lot: 'Lot, m²', condo: 'In a condominium or gated community', currency: 'Show in',
    resultLabel: '(Estimate)', hard: 'Construction', soft: 'Design, permits and taxes', parts: '(Construction, by part)', softs: '(Design, permits and taxes)',
    massing: '(The volume)', likelyL: 'Likely', allIn: 'All in, a m² built', softShort: 'Fees, permits, VAT', schedule: '(Schedule)', dry: 'Dry season', flags: '(To keep in mind)',
    copy: 'Copy the link', print: 'Print or save as PDF', whatsapp: 'Send it to the studio on WhatsApp',
    talk: 'Talk it over on WhatsApp', call: 'Book a free call', talkNote: 'WhatsApp opens with your estimate already written; you decide whether to send it.',
    closeH: ['From an estimate', 'to your house'],
    closeLead: 'This estimate gives you the order of magnitude. The real number depends on your lot and on what you want to build on it: we go over it with you in a free call, with this estimate in hand.',
    noscript: 'The estimator needs JavaScript.', failed: 'The estimator did not load. Try again in a moment.',
    method: '(How we estimate)', methodTitle: 'Where the numbers come from',
    sticky: 'Estimate',
    link: 'Cost estimator', name: 'Building cost estimator', town: (n) => `What it costs to build in ${n}`,
    budget: '(From a budget)', budgetNote: 'What a budget builds here, with the choices above. Pick one to use it.', budgetCur: { usd: 'US$', crc: '₡ million' },
    scope: '(What the estimate covers)', inLabel: 'Included', outLabel: 'Not included',
    included: ['Construction, with the builder\'s profit and administration', 'Studies, design, drawings, cost estimate and technical direction, at the CFIA minimum', 'Municipal permit, CFIA charges and the INS work insurance', 'VAT at 13%', 'A reserve of 5 to 10%', 'The pool, terraces, solar, landscaping and furniture you pick, and condominium design reviews'],
    excluded: ['The land unless you tick it, and its legal and transfer costs', 'The water letter, a long water line or a well', 'A power line to the lot', 'Access roads and long driveways', 'A septic tank or a treatment plant', 'Condominium review fees and deposits'],
    dated: (fx) => `Rates updated ${fx.date}, at ₡${fx.crcPerUsd.toFixed(2)} to the dollar. They price houses designed by an architect; a typical local house (Hacienda types VC01 to VC04) runs about US$640 to 1,050 a m².`,
    work: '(Our work at this size)', allWork: 'All projects',
  },
  es: {
    title: 'Estimador de costos de construcción en Costa Rica | Studio CAVA',
    description: `Calcule cuánto cuesta construir su casa en Costa Rica en ${COST_YEAR}: el m² en colones o dólares, pueblo por pueblo, con diseño, permisos del CFIA, IVA y cronograma.`,
    label: '(Herramienta)', h1: ['Estimador', 'de costos'],
    intro: 'Cuánto cuesta construir una casa, un hotel o cualquier otra edificación en Costa Rica, y cuánto tarda, en unas pocas decisiones. Los números salen del Ministerio de Hacienda, del CFIA y de constructores, y cada uno tiene su fuente abajo.',
    where: 'Dónde', other: 'En otro lugar de Costa Rica', what: 'Qué va a construir', typeSearch: 'Escriba para buscar: casa, cabinas, restaurante…', typeNone: 'Nada con ese nombre. Pruebe casa, hotel, cabinas o bodega.', typeSingle: 'Hacienda da un solo valor para este tipo, así que el acabado no lo cambia.',
    size: 'Área construida', storeys: 'Pisos', quality: 'Nivel de acabados', qualities: { standard: 'Estándar', high: 'Alto', luxury: 'Lujo' },
    qualityNotes: { standard: 'Tres o cuatro baños buenos, fachada diseñada, algunas dobles alturas', high: 'Baños muy buenos, cielos de 3 a 5 m, grandes ventanales', luxury: 'Mármol, maderas finas, acabados importados' },
    site: 'Lote', slopes: { flat: 'Plano', gentle: 'Pendiente suave', steep: 'Pendiente fuerte' },
    extras: 'Extras', pool: 'Piscina', pools: { 0: 'Ninguna', 15: 'Pequeña, 15 m²', 32: 'Piscina, 32 m²', 50: 'Grande, 50 m²' }, deck: 'Terrazas y decks',
    solar: 'Paneles solares', landscape: 'Paisajismo', furniture: 'Mobiliario, listo para alquilar', land: 'El terreno', lot: 'Lote, m²', condo: 'En un condominio o residencial cerrado', currency: 'Mostrar en',
    resultLabel: '(Estimación)', hard: 'Construcción', soft: 'Diseño, permisos e impuestos', parts: '(Construcción, por partida)', softs: '(Diseño, permisos e impuestos)',
    massing: '(El volumen)', likelyL: 'Probable', allIn: 'Todo incluido, por m²', softShort: 'Honorarios e IVA', schedule: '(Cronograma)', dry: 'Época seca', flags: '(A tomar en cuenta)',
    copy: 'Copiar el enlace', print: 'Imprimir o guardar en PDF', whatsapp: 'Enviarla al estudio por WhatsApp',
    talk: 'Conversarla por WhatsApp', call: 'Agendar una llamada gratis', talkNote: 'WhatsApp se abre con su estimación ya escrita; usted decide si la envía.',
    closeH: ['De la estimación', 'a su casa'],
    closeLead: 'Esta estimación le da el orden de magnitud. El número real depende de su lote y de lo que quiera construir en él: lo revisamos con usted en una llamada gratis, con esta estimación a mano.',
    noscript: 'El estimador necesita JavaScript.', failed: 'El estimador no cargó. Intente de nuevo en un momento.',
    method: '(Cómo estimamos)', methodTitle: 'De dónde salen los números',
    sticky: 'Estimación',
    link: 'Estimador de costos', name: 'Estimador de costos de construcción', town: (n) => `Cuánto cuesta construir en ${n}`,
    budget: '(Desde un presupuesto)', budgetNote: 'Lo que construye un presupuesto aquí, con las decisiones de arriba. Elija una opción para usarla.', budgetCur: { usd: 'US$', crc: 'millones de ₡' },
    scope: '(Qué incluye la estimación)', inLabel: 'Incluye', outLabel: 'No incluye',
    included: ['La construcción, con la utilidad y la administración del constructor', 'Estudios, diseño, planos, estimación de costos y dirección técnica, al mínimo del CFIA', 'Permiso municipal, cargos del CFIA y la póliza de riesgos del trabajo del INS', 'IVA del 13%', 'Una reserva del 5 al 10%', 'La piscina, las terrazas, los paneles, el paisajismo y el mobiliario que elija, y las revisiones de diseño del condominio'],
    excluded: ['El terreno si no lo marca, y sus gastos legales y de traspaso', 'La carta de agua, una tubería larga o un pozo', 'Una línea eléctrica hasta el lote', 'Caminos de acceso y entradas largas', 'Tanque séptico o planta de tratamiento', 'Cuotas y depósitos de revisión del condominio'],
    dated: (fx) => `Tarifas al ${fx.date_es}, a ₡${fx.crcPerUsd.toFixed(2)} por dólar. Corresponden a casas diseñadas por un arquitecto; una casa local típica (tipologías VC01 a VC04 de Hacienda) sale en unos US$640 a 1,050 el m².`,
    work: '(Obras de este tamaño)', allWork: 'Todos los proyectos',
  },
};
// Resolves Hacienda's colón codes into dollars per m², so the browser only multiplies; drops the notes.
function costsData() {
  const H = costs.hacienda, fx = costs.fx.crcPerUsd;
  const usd = (code, kind) => (H.values[code] * H.index[kind] * (1 + H.margin)) / fx;
  const val = (c, kind) => (c == null ? null : Array.isArray(c) ? (usd(c[0], kind) + usd(c[1], kind)) / 2 : usd(c, kind));
  const range = (codes, kind) => { const v = codes.map((c) => val(c, kind)); v[1] ??= (v[0] + v[2]) / 2; return v.map(Math.round); };
  const tiers = (t, kind) => Object.fromEntries(Object.entries(t).filter(([k]) => k !== '_note').map(([k, codes]) => [k, range(codes, kind)]));
  const clean = (o) => JSON.parse(JSON.stringify(o, (k, v) => (k === '_note' ? undefined : v)));
  const X = costs.extras;
  // every other type: its codes from cheap to dear, read at three points per finish (data/costs.json, programs)
  const spread = (codes, kind) => {
    const v = codes.map((c) => usd(c, kind)).sort((a, b) => a - b);
    if (v.length === 1) { const t = [v[0] * 0.92, v[0], v[0] * 1.08].map(Math.round); return { standard: t, high: t, luxury: t }; }
    const at = (p) => { const i = p * (v.length - 1), a = Math.floor(i), b = Math.min(v.length - 1, a + 1); return v[a] + (v[b] - v[a]) * (i - a); };
    const r = (...ps) => ps.map((p) => Math.round(at(p)));
    return { standard: r(0, 0.2, 0.45), high: r(0.3, 0.55, 0.8), luxury: r(0.6, 0.85, 1) };
  };
  const PL = costs.programs.list;
  return {
    updated: costs.updated,
    fx: costs.fx,
    perM2: Object.fromEntries(PL.map((p) => [p.key, costs.tiers[p.key] ? tiers(costs.tiers[p.key], p.kind) : spread(p.codes, p.kind)])),
    // the levels sheet: every type's value in US$ (before the town factor), Hacienda's words, the house table
    codes: Object.fromEntries(PL.flatMap((p) => p.codes.map((c) => [c, Math.round(usd(c, p.kind))]))),
    codesCrc: Object.fromEntries(PL.flatMap((p) => p.codes.map((c) => [c, [H.values[c], p.kind]]))),
    notes: JSON.parse(readFileSync(join(ROOT, 'data', 'typology-notes.json'), 'utf8')).types,
    tierCodes: { house: costs.tiers.house, hotel: costs.tiers.hotel },
    levels: JSON.parse(readFileSync(join(ROOT, 'data', 'finish-levels.json'), 'utf8')),
    method: { index: H.index, margin: H.margin, fx },
    programs: { groups: costs.programs.groups, list: PL.map(({ key, group, codes, en, es, aliases, permit, works, roof, multi }) => ({ key, group, codes, en, es, aliases, permit, works, roof, multi: !!multi, single: codes.length === 1 && !costs.tiers[key] })) },
    place: clean(costs.place),
    slope: clean(costs.slope),
    shares: clean(costs.shares),
    pool: { perM2Shell: range(X.pool.codes, 'house'), ratio: X.pool.ratio, depth: X.pool.depth },
    deck: { perM2: range(X.deck.codes, 'house') },
    solar: { ...clean(X.solar), perKwp: X.solar.perKwpCrc.map((v) => Math.round(v / fx)), perKwpCrc: undefined },
    landscape: X.landscape.usd,
    furniture: X.furniture.perM2,
    connection: clean(X.connection),
    review: clean(X.review),
    soft: clean(costs.soft),
    durations: clean(costs.durations),
    towns: towns.map((t) => {
      const d = townOf(t);
      const c = climate(d);
      // land, US$ a m²: lots for sale (middle half and median), or Hacienda's residential values where too few are listed
      const L = land?.towns[t.slug];
      const res = L?.official.residential?.map((z) => z.v / costs.fx.crcPerUsd);
      const lnd = !L || t.slug === 'papagayo' ? null : L.market ? { src: 'market', r: [L.market.p25, L.market.median, L.market.p75], n: L.market.n } : res?.length ? { src: 'official', r: [Math.min(...res), (Math.min(...res) + Math.max(...res)) / 2, Math.max(...res)].map(Math.round), y: L.edition } : null;
      return { slug: t.slug, name: t.name, region: t.region, coastal: !!t.coastal, pvout: d.pvout, dry: c.dry ? { start: c.dry.start, n: c.dry.n } : null, heavy: d.heavyDays, land: lnd };
    }),
  };
}
// `pg` (optional) makes a preset page: { paths, title, description, label, h1, intro, preset, photo, extra, ld, cls }
const EST_DEFAULT = { town: 'tamarindo', type: 'house', area: 250, storeys: 1, quality: 'high', slope: 'flat', pool: 32, deck: 40, solar: true, landscape: true, furniture: false, land: false, lot: 1000, condo: false };
function estimatorPage(lang, pg = null) {
  const E = ET[lang];
  const M = costs[lang];
  const P = { ...EST_DEFAULT, ...(pg?.preset ?? {}) };
  const paths = pg?.paths ?? { en: estimatorPath('en'), es: estimatorPath('es') };
  const up = upFrom(paths[lang]);
  const on = (k) => (P[k] ? ' checked' : '');
  // each option carries what it changes in the likely total, filled in by estimator.js
  const seg = (name, opts, checked, labels, notes) => `<div class="est__seg" role="radiogroup">${opts.map((o) => `<label class="est__opt"><input type="radio" name="${name}" value="${o}"${String(o) === String(checked) ? ' checked' : ''}><span>${esc(labels[o])}</span>${notes ? `<small>${esc(notes[o])}</small>` : ''}${name === 'cur' ? '' : '<em class="est__delta" data-delta></em>'}</label>`).join('')}</div>`;
  const kindOf = (p) => (p.typology === 'Residential' ? 'house' : ['Hospitality', 'Mixed use'].includes(p.typology) ? 'hotel' : null);
  const work = projects.filter((p) => kindOf(p) && p.builtArea);
  const ld = pg?.ld ?? { '@context': 'https://schema.org', '@type': 'WebApplication', name: E.title.split(' | ')[0], applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', inLanguage: lang, url: `${ORIGIN}/${paths[lang]}`, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, provider: { '@type': 'Organization', name: 'Studio CAVA', url: `${ORIGIN}/` } };
  const H = pg ?? E;
  const image = pg?.town ? townOg(pg.town) : `${imgBase('papagayo-404', 1)}-1600.webp`;
  return head(lang, { title: H.title, description: H.description, paths, image, up, script: 'estimator.js', jsonld: ld }) + `<div id="top"></div>
${bar(lang, up, paths, 'tools')}
<main class="page">
  <article class="est${pg?.cls ? ` ${pg.cls}` : ''}" data-estimator aria-labelledby="est-title">
    <header class="mf__head grid">
      <p class="label mf__label">${pg ? `<a class="ulink" href="${up}${estimatorPath(lang)}">${E.label}</a>` : E.label}</p>
      <h1 class="display mf__title" id="est-title"><span>${esc(H.h1[0])}</span><span class="right">${esc(H.h1[1])}</span></h1>
      <p class="h3 mf__intro">${esc(H.intro)}</p>
${pg ? `      <p class="svc__cta mf__intro"><a class="btn btn--dark" href="${up}${bookPath(lang)}${pg.q ?? ''}">${BK[lang].link} <span class="btn__dot" aria-hidden="true"></span></a> <a class="btn btn--light" href="${wa(pg.wa ?? UI[lang].wa.general)}" target="_blank" rel="noopener">WhatsApp ${WHATSAPP_SHOWN} <span class="btn__dot" aria-hidden="true"></span></a></p>\n` : ''}    </header>
${pg?.town ? townBand(lang, up, pg.town) : ''}
    <header class="est__print-head" aria-hidden="true">
      <img src="${up}assets/mark.svg" width="40" height="40" alt="">
      <div><p class="est__print-brand">Studio CAVA</p><p class="est__print-kind">${lang === 'en' ? 'Building cost estimate' : 'Estimación de costos de construcción'}${pg ? ` · ${esc(pg.h1.join(' '))}` : ''}</p></div>
      <div class="est__print-meta"><p data-est-print-date></p><p>cava.design</p></div>
    </header>
    <noscript><p class="large est__noscript">${E.noscript}</p></noscript>
    <p class="large est__failed">${E.failed}</p>
    <div class="est__app grid">
      <form class="est__form" data-est-form data-v="${assetVer('assets/data/costs.json')}" onsubmit="return false">
        <fieldset class="est__field"><legend class="label">${E.where}</legend>
          <select class="input est__select" name="town">${towns.map((t) => `<option value="${t.slug}"${t.slug === P.town ? ' selected' : ''}>${esc(t.name)}</option>`).join('')}<option value="other">${E.other}</option></select>
        </fieldset>
        <fieldset class="est__field est__type"><legend class="label">${E.what}</legend>
          <div class="est__combo" data-est-combo data-ph="${esc(E.typeSearch)}" data-none="${esc(E.typeNone)}">
            <select class="input est__select" name="type" aria-label="${E.what}">${Object.entries(costs.programs.groups).map(([g, n]) => `<optgroup label="${esc(n[lang])}">${costs.programs.list.filter((pr) => pr.group === g).map((pr) => `<option value="${pr.key}"${pr.key === P.type ? ' selected' : ''}>${esc(pr[lang])}</option>`).join('')}</optgroup>`).join('')}</select>
          </div>
          <p class="note" data-est-single hidden>${E.typeSingle}</p>
        </fieldset>
        <fieldset class="est__field"><legend class="label">${E.size}</legend>
          <div class="est__area"><input type="range" min="60" max="1500" step="10" value="${P.area}" data-est-area-range aria-label="${E.size}"><input class="input est__num" type="number" name="area" min="40" max="3000" step="10" value="${P.area}" data-est-area-box aria-label="${E.size}, m²"></div>
          <p class="note" data-est-area-out></p>
        </fieldset>
        <fieldset class="est__field"><legend class="label">${E.storeys}</legend>${seg('storeys', [1, 2, 3], P.storeys, { 1: '1', 2: '2', 3: '3' })}</fieldset>
        <fieldset class="est__field"><legend class="label est__legend-row"><span>${E.quality}</span><button class="est__help" type="button" data-est-levels aria-haspopup="dialog"><span aria-hidden="true">?</span>${esc(JSON.parse(readFileSync(join(ROOT, 'data', 'finish-levels.json'), 'utf8'))[lang].button)}</button></legend>${seg('quality', ['standard', 'high', 'luxury'], P.quality, E.qualities, E.qualityNotes)}</fieldset>
        <fieldset class="est__field"><legend class="label">${E.site}</legend>${seg('slope', ['flat', 'gentle', 'steep'], P.slope, E.slopes)}</fieldset>
        <fieldset class="est__field"><legend class="label">${E.pool}</legend>${seg('pool', [0, 15, 32, 50], P.pool, E.pools)}</fieldset>
        <fieldset class="est__field"><legend class="label">${E.deck}</legend>
          <div class="est__area"><input type="range" name="deck" min="0" max="300" step="10" value="${P.deck}" aria-label="${E.deck}"></div>
          <p class="note" data-est-deck-out></p>
        </fieldset>
        <fieldset class="est__field est__checks"><legend class="label">${E.extras}</legend>
          <label><input type="checkbox" name="solar"${on('solar')}> ${E.solar}<em class="est__delta" data-delta></em></label>
          <label><input type="checkbox" name="landscape"${on('landscape')}> ${E.landscape}<em class="est__delta" data-delta></em></label>
          <label><input type="checkbox" name="furniture"${on('furniture')}> ${E.furniture}<em class="est__delta" data-delta></em></label>
${land ? `          <label><input type="checkbox" name="land"${on('land')}> ${E.land}<em class="est__delta" data-delta></em></label>
          <label class="est__lot"><span>${E.lot}</span><input class="input est__num" type="number" name="lot" min="100" max="100000" step="50" value="${P.lot}" aria-label="${E.lot}"></label>
` : ''}
          <label><input type="checkbox" name="condo"${on('condo')}> ${E.condo}</label>
        </fieldset>
        <fieldset class="est__field"><legend class="label">${E.currency}</legend>${seg('cur', ['usd', 'crc'], 'usd', { usd: 'US$', crc: '₡' })}</fieldset>
      </form>
      <div class="est__panel"><div class="est__panel-in">
        <section class="est__totals" aria-labelledby="est-result" aria-live="polite">
          <h2 class="label" id="est-result">${E.resultLabel}</h2>
          <p class="note est__choices" data-est-choices></p>
          <p class="est__total" data-est-total></p>
          <dl class="est__stats">
            <div class="est__stat est__stat--likely"><dt class="label">${E.likelyL}</dt><dd data-est-likely></dd></div>
            <div class="est__stat"><dt class="label">${E.hard}</dt><dd data-est-hard></dd><dd class="est__stat-sub" data-est-rate></dd></div>
            <div class="est__stat"><dt class="label">${E.softShort}</dt><dd data-est-soft></dd></div>
            <div class="est__stat"><dt class="label">${E.allIn}</dt><dd data-est-perm2></dd><dd class="est__stat-sub" data-est-perft2></dd></div>
          </dl>
        </section>
        <div class="est__cta">
          <a class="btn btn--dark" data-est-wa data-wa-from="estimate_panel" data-phone="${WHATSAPP}" href="${wa(UI[lang].wa.general)}" target="_blank" rel="noopener">${E.talk} <span class="btn__dot" aria-hidden="true"></span></a>
${booking ? `          <a class="btn btn--light" data-est-book href="${up}${bookPath(lang)}">${E.call} <span class="btn__dot" aria-hidden="true"></span></a>
` : ''}          <p class="note est__cta-note">${E.talkNote}</p>
        </div>
        <figure class="est__vol" aria-labelledby="est-massing-t">
          <svg class="est__massing" data-est-massing role="img" aria-label="${E.massing}"></svg>
          <figcaption class="est__vol-cap"><span class="label" id="est-massing-t">${E.massing}</span><span class="note" data-est-massing-cap></span></figcaption>
        </figure>
      </div></div>
      <div class="est__out">
        <section class="est__block est__budget" aria-labelledby="est-budget-t">
          <h2 class="label" id="est-budget-t">${E.budget}</h2>
          <p class="note">${E.budgetNote}</p>
          <label class="est__budget-in"><span class="label" data-est-budget-cur data-usd="${E.budgetCur.usd}" data-crc="${E.budgetCur.crc}">${E.budgetCur.usd}</span><input class="input est__num" type="text" inputmode="decimal" autocomplete="off" value="600,000" data-est-budget aria-label="${E.budget.replace(/[()]/g, '')}"></label>
          <ul class="est__fits" data-est-fits></ul>
        </section>
        <section class="est__block" aria-labelledby="est-parts-t">
          <h2 class="label" id="est-parts-t">${E.parts}</h2>
          <div class="est__bar" data-est-bar></div>
          <ul class="est__list" data-est-parts></ul>
          <p class="note" data-est-solar></p>
          <p class="note" data-est-land></p>
          <h2 class="label est__sub">${E.softs}</h2>
          <ul class="est__list est__list--soft" data-est-softs></ul>
        </section>
        <section class="est__block" aria-labelledby="est-scope-t">
          <h2 class="label" id="est-scope-t">${E.scope}</h2>
          <div class="est__scope">
            <div class="est__scope-in"><h3 class="label">${E.inLabel}</h3><ul>${E.included.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
            <div class="est__scope-out"><h3 class="label">${E.outLabel}</h3><ul>${E.excluded.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
          </div>
          <p class="note">${esc(E.dated(costs.fx))}</p>
        </section>
        <section class="est__block" aria-labelledby="est-sched-t">
          <h2 class="label" id="est-sched-t">${E.schedule}</h2>
          <div class="est__gantt" data-est-gantt></div>
          <p class="est__legend label"><span class="est__key est__key--design">${lang === 'en' ? 'Design' : 'Diseño'}</span><span class="est__key est__key--permits">${lang === 'en' ? 'Permits' : 'Permisos'}</span><span class="est__key est__key--build">${lang === 'en' ? 'Construction' : 'Obra'}</span><span class="est__key est__key--dry" data-est-legend-dry>${E.dry}</span></p>
          <p class="large" data-est-schedule-note></p>
        </section>
        <section class="est__block" aria-labelledby="est-flags-t">
          <h2 class="label" id="est-flags-t">${E.flags}</h2>
          <ul class="guide__tips" data-est-flags></ul>
          <ul class="guide__links est__guides">
${land ? `            <li><a class="ulink" href="${up}${landPath(lang)}">${esc(LT[lang].name)} →</a></li>\n` : ''}${permitGuide ? `            <li><a class="ulink" href="${up}${permitPath(lang)}">${esc(PR[lang].name)} →</a></li>\n` : ''}${guides.map((g) => `            <li><a class="ulink" href="${up}${guidePath(lang, g)}">${esc(g[lang].link)} →</a></li>`).join('\n')}
          </ul>
        </section>
        <div class="est__actions">
          <button class="btn btn--light" type="button" data-est-copy>${E.copy}</button>
          <button class="btn btn--light" type="button" data-est-print>${E.print}</button>
        </div>
      </div>
    </div>
${pg?.extra ?? ''}    <section class="est__close" aria-labelledby="est-close-t">
      <div class="est__close-head grid">
        <h2 class="display est__close-title" id="est-close-t"><span>${esc(E.closeH[0])}</span> <span class="right">${esc(E.closeH[1])}</span></h2>
        <div class="est__close-text">
          <p class="large">${esc(E.closeLead)}</p>
          <p class="est__close-cta"><a class="btn btn--dark" data-est-wa data-wa-from="estimate_close" data-phone="${WHATSAPP}" href="${wa(UI[lang].wa.general)}" target="_blank" rel="noopener">${E.talk} <span class="btn__dot" aria-hidden="true"></span></a>${booking ? ` <a class="btn btn--light" data-est-book href="${up}${bookPath(lang)}">${E.call} <span class="btn__dot" aria-hidden="true"></span></a>` : ''}</p>
        </div>
      </div>
      <div class="related est__work">
        <div class="related__head"><h3 class="label" id="est-work-t">${E.work}</h3><a class="label ulink" href="${up}${projectsPath(lang)}">${E.allWork} →</a></div>
        <div class="mosaic est__mosaic">
          <ol class="mosaic__row">
${work.map((p) => `            <li class="mtile" style="--r: ${+(sizes[`${p.slug}/1`][0] / sizes[`${p.slug}/1`][1]).toFixed(2)}" data-area="${p.builtArea}" data-kind="${kindOf(p)}">
              <a class="mtile__link" href="${up}${projectPath(lang, p.slug)}">
                ${picture(up, p.slug, 1, altOf(lang, p, 1), '(min-width: 768px) 48vw, 92vw')}
                <span class="mtile__cap label"><span class="mtile__name">${esc(p.name)}</span><span class="mtile__meta">${esc(`${group(lang, p.builtArea)} m² · ${placeOf(lang, p)}`)}</span></span>
              </a>
            </li>`).join('\n')}
          </ol>
          <ol class="mosaic__row"></ol>
        </div>
      </div>
${studioReview(lang, up)}    </section>
    <p class="est__sticky label" aria-hidden="true"><span>${E.sticky}</span><b data-est-sticky></b></p>
    <footer class="est__print-foot" aria-hidden="true">
      <p>${lang === 'en' ? 'An estimate to start a budget, not a quote: a builder prices drawings. Reopen and change it at' : 'Una estimación para empezar un presupuesto, no una cotización: un constructor cotiza planos. Ábrala y cámbiela en'} <span data-est-print-url></span></p>
      <p>Studio CAVA · hola@cava.design · +${WHATSAPP_SHOWN.replace(/^\+/, '')} · cava.design</p>
    </footer>
${pg || !scenarios.length ? '' : `    <nav class="tw__sec grid" aria-labelledby="est-examples">
      <h2 class="label tw__label" id="est-examples">${lang === 'en' ? '(Examples)' : '(Ejemplos)'}</h2>
      <ul class="tw__aside guide__links">
${scenarios.map((sc) => `        <li><a class="ulink" href="${up}${scenarioPath(lang, sc)}">${esc(sc[lang].name)} →</a></li>`).join('\n')}
      </ul>
    </nav>
`}${pg ? '' : `    <nav class="tw__sec grid" aria-labelledby="est-towns">
      <h2 class="label tw__label" id="est-towns">${lang === 'en' ? '(By town)' : '(Por pueblo)'}</h2>
      <ul class="tw__aside guide__links est__towns">
${towns.map((t) => `        <li><a class="ulink" href="${up}${townCostPath(lang, t.slug)}">${esc(TC[lang].link(t.name))} →</a></li>`).join('\n')}
      </ul>
    </nav>
`}
  </article>
${contact(lang, pg?.wa ?? UI[lang].wa.general, up, pg?.q ?? '')}${finePrint(lang, 'est-method', E.methodTitle, M.method, costs.sources, 'est__method')}</main>
${footer(lang, up, paths)}${end}`;
}

// ---------- Photos of Costa Rica (data/places.json, scripts/places.py) ----------
const PLACES_PATH = join(ROOT, 'data', 'places.json');
const places = existsSync(PLACES_PATH) ? JSON.parse(readFileSync(PLACES_PATH, 'utf8')) : null;
// a full-width band; `eager` for the first image of a page
function placePhoto(lang, up, id, { eager = false } = {}) {
  const ph = places?.photos[id];
  if (!ph) return '';
  const base = `${up}assets/img/places/${id}`;
  return `    <figure class="place">
      <img src="${base}-1600.webp" srcset="${base}-800.webp 800w, ${base}-1600.webp 1600w" sizes="(min-width: 768px) 96vw, 100vw" width="1600" height="800" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" alt="${esc(ph[`alt_${lang}`])}">
    </figure>
`;
}

// ---------- /book/ and /es/agendar/: book a free call ----------
// site/assets/js/booking.js draws the calendar; data/booking.json says where the open times come from.
const BOOKING_PATH = join(ROOT, 'data', 'booking.json');
const booking = existsSync(BOOKING_PATH) ? JSON.parse(readFileSync(BOOKING_PATH, 'utf8')) : null;
const bookPath = (lang) => (lang === 'en' ? 'book/' : 'es/agendar/');
const BK = {
  en: {
    link: 'Book a free call', title: 'Book a free call with an architect | Studio CAVA',
    description: 'A free 30-minute video call with an architect about your property and your project in Costa Rica: what the rules allow, what it could cost, how long it takes.',
    label: '(Free call)', h1: ['Book a', 'free call'],
    intro: 'Thirty minutes by video, free, with the architect who would design your project: your property, what the rules allow, what it could cost and how long it takes.',
    callTitle: (m) => `Free ${m}-minute call`, callText: 'Bring the location of the lot and what you have in mind. We come having looked at the place.',
    minutes: (m) => `${m} min`, video: 'Video call, link by email', prev: 'Previous month', next: 'Next month',
    name: 'Your name', email: 'Email', phone: 'WhatsApp, with country code', optional: 'optional',
    where: 'Where is the project?', other: 'Elsewhere in Costa Rica', unsure: 'Not sure yet',
    what: 'What do you want to build?', whats: { house: 'House', villa: 'Villa to rent', hotel: 'Small hotel', remodel: 'Remodel', unsure: 'Not sure yet' },
    lot: 'The lot', lots: { have: 'I have it', buying: 'I am buying it', looking: 'Still looking' },
    budget: 'Budget for the works', budgets: ['Not sure yet', 'Under US$300,000', 'US$300,000 to 600,000', 'US$600,000 to 1 million', 'Over US$1 million'],
    notes: 'Anything we should look at before the call?', notesHint: 'A link to the lot, its cadastral plan number, references you like.',
    legalLive: 'By confirming you agree to the terms and privacy policy of Cal.com, which handles the booking.', legalReq: 'We use your details only to confirm and prepare the call.',
    back: 'Back', confirm: 'Confirm', confirmReq: 'Send by WhatsApp', more: 'Add details (optional)', change: 'Change',
    cover: '(What we cover)', covers: ['Your property: what the land use, the setbacks, the water and the slope allow', 'What it could cost and how long it takes, with our estimator', 'How we work, our fees and the next step'],
    helps: '(What helps)', helpsList: ['The location of the lot, or its cadastral plan', 'Photos of the lot and of houses you like', 'A budget range and when you would like to move in'],
  },
  es: {
    link: 'Agende una llamada gratis', title: 'Agende una llamada gratis con un arquitecto | Studio CAVA',
    description: 'Una videollamada gratis de 30 minutos con un arquitecto sobre su propiedad y su proyecto en Costa Rica: qué permiten las reglas, cuánto cuesta y cuánto tarda.',
    label: '(Llamada gratis)', h1: ['Agende una', 'llamada gratis'],
    intro: 'Treinta minutos por video, gratis, con el arquitecto que diseñaría su proyecto: su propiedad, qué permiten las reglas, cuánto podría costar y cuánto tarda.',
    callTitle: (m) => `Llamada gratis de ${m} minutos`, callText: 'Traiga la ubicación del lote y lo que tiene en mente. Llegamos habiendo visto el lugar.',
    minutes: (m) => `${m} min`, video: 'Videollamada, el enlace llega por correo', prev: 'Mes anterior', next: 'Mes siguiente',
    name: 'Su nombre', email: 'Correo', phone: 'WhatsApp, con código de país', optional: 'opcional',
    where: '¿Dónde es el proyecto?', other: 'En otro lugar de Costa Rica', unsure: 'Todavía no sé',
    what: '¿Qué quiere construir?', whats: { house: 'Casa', villa: 'Villa de alquiler', hotel: 'Hotel pequeño', remodel: 'Remodelación', unsure: 'Todavía no sé' },
    lot: 'El lote', lots: { have: 'Ya lo tengo', buying: 'Lo estoy comprando', looking: 'Todavía busco' },
    budget: 'Presupuesto de la obra', budgets: ['Todavía no sé', 'Menos de US$300,000', 'US$300,000 a 600,000', 'US$600,000 a 1 millón', 'Más de US$1 millón'],
    notes: '¿Algo que debamos revisar antes de la llamada?', notesHint: 'Un enlace al lote, el número de plano catastrado, referencias que le gusten.',
    legalLive: 'Al confirmar acepta los términos y la política de privacidad de Cal.com, que gestiona la reserva.', legalReq: 'Usamos sus datos solo para confirmar y preparar la llamada.',
    back: 'Atrás', confirm: 'Confirmar', confirmReq: 'Enviar por WhatsApp', more: 'Agregar detalles (opcional)', change: 'Cambiar',
    cover: '(De qué hablamos)', covers: ['Su propiedad: lo que permiten el uso de suelo, los retiros, el agua y la pendiente', 'Cuánto podría costar y cuánto tarda, con nuestro estimador', 'Cómo trabajamos, nuestros honorarios y el siguiente paso'],
    helps: '(Lo que ayuda)', helpsList: ['La ubicación del lote, o su plano catastrado', 'Fotos del lote y de casas que le gusten', 'Un rango de presupuesto y cuándo quisiera mudarse'],
  },
};
const ZONES = ['America/Costa_Rica', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Toronto', 'America/Vancouver', 'America/Mexico_City', 'America/Bogota', 'Europe/London', 'Europe/Madrid', 'Europe/Paris', 'Europe/Berlin', 'Europe/Zurich', 'Europe/Amsterdam'];
const ICON = {
  clock: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.5"/><path d="M10 5.5V10l3 2"/></svg>',
  video: '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2.5" y="5.5" width="10.5" height="9" rx="1.5"/><path d="M13 9l4.5-2.5v7L13 11"/></svg>',
  globe: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.5"/><path d="M2.5 10h15M10 2.5c2.2 2.3 2.2 12.7 0 15M10 2.5c-2.2 2.3-2.2 12.7 0 15"/></svg>',
  cal: '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="4.5" width="14" height="12.5" rx="1.5"/><path d="M3 8.5h14M7 2.5v4M13 2.5v4"/></svg>',
};
function bookPage(lang) {
  const B = BK[lang];
  const paths = { en: bookPath('en'), es: bookPath('es') };
  const up = upFrom(paths[lang]);
  const b = booking;
  const live = !!b.username;
  const seg = (name, opts) => `<div class="est__seg bk__seg" role="radiogroup">${Object.entries(opts).map(([v, l]) => `<label class="est__opt"><input type="radio" name="${name}" value="${v}"><span>${esc(l)}</span></label>`).join('')}</div>`;
  const ld = { '@context': 'https://schema.org', '@type': 'WebPage', name: B.title.split(' | ')[0], description: B.description, inLanguage: lang, url: `${ORIGIN}/${paths[lang]}`, potentialAction: { '@type': 'ReserveAction', name: B.link } };
  return head(lang, { title: B.title, description: B.description, paths, image: `${imgBase('casa-alcaravan', 1)}-1600.webp`, up, script: 'booking.js', jsonld: ld }) + `<div id="top"></div>
${bar(lang, up, paths, 'book')}
<main class="page">
  <article class="mf bkp" aria-labelledby="bk-title">
    <header class="mf__head grid">
      <p class="label mf__label">${B.label}</p>
      <h1 class="display mf__title" id="bk-title"><span>${esc(B.h1[0])}</span><span class="right">${esc(B.h1[1])}</span></h1>
      <p class="h3 mf__intro">${esc(B.intro)}</p>
    </header>
    <div class="bk" data-booking data-username="${esc(b.username)}" data-event="${esc(b.event)}" data-duration="${b.duration}" data-days="${b.days.join(',')}" data-from="${b.from}" data-to="${b.to}" data-notice="${b.noticeHours}" data-weeks="${b.weeks}" data-phone="${WHATSAPP}" data-live="${live ? '1' : '0'}">
      <aside class="bk__info">
        <img class="bk__mark" src="${up}assets/mark.svg" width="36" height="36" alt="">
        <p class="label bk__who">Studio CAVA</p>
        <h2 class="bk__title">${esc(B.callTitle(b.duration))}</h2>
        <p class="bk__text">${esc(B.callText)}</p>
        <ul class="bk__facts">
          <li class="bk__picked">${ICON.cal}<span><span data-bk-when></span> <button class="ulink bk__change" type="button" data-bk-change>${B.change}</button></span></li>
          <li>${ICON.clock}<span>${B.minutes(b.duration)}</span></li>
          <li>${ICON.video}<span>${B.video}</span></li>
          <li class="bk__tzrow">${ICON.globe}<label class="bk__tz"><span class="sr-only">Time zone</span><select data-bk-tz>${ZONES.map((z) => `<option value="${z}">${z.replace(/_/g, ' ')}</option>`).join('')}</select></label></li>
          <li class="bk__picked bk__picked-tz"><span></span><span data-bk-when-tz></span></li>
        </ul>
      </aside>
      <section class="bk__cal" aria-label="${lang === 'en' ? 'Days' : 'Días'}">
        <div class="bk__cal-head"><p class="bk__month" data-bk-month></p><div class="bk__nav"><button type="button" data-bk-prev aria-label="${B.prev}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5"/></svg></button><button type="button" data-bk-next aria-label="${B.next}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg></button></div></div>
        <div class="bk__grid" data-bk-days></div>
        <p class="note bk__status" data-bk-status aria-live="polite"></p>
      </section>
      <section class="bk__times" aria-label="${lang === 'en' ? 'Times' : 'Horas'}">
        <div class="bk__times-head"><p class="bk__day" data-bk-day></p><div class="cmap__seg bk__h24" role="group" aria-label="${lang === 'en' ? 'Clock' : 'Formato'}"><button type="button" data-h24="0" aria-pressed="true">12 h</button><button type="button" data-h24="1" aria-pressed="false">24 h</button></div></div>
        <ul class="bk__list" data-bk-times></ul>
      </section>
      <form class="bk__form" data-bk-form novalidate>
        <p class="bk__form-title label bk__wide">${lang === 'en' ? '(Your details)' : '(Sus datos)'}</p>
        <label class="bk__field"><span class="label">${B.name} *</span><input class="input" name="name" autocomplete="name" enterkeyhint="next" required></label>
        <label class="bk__field"><span class="label">${B.email} *</span><input class="input" type="email" name="email" autocomplete="email" enterkeyhint="next" required></label>
        <label class="bk__field"><span class="label">${B.phone} <i>(${B.optional})</i></span><input class="input" type="tel" name="phone" autocomplete="tel" enterkeyhint="send" placeholder="+1 555 123 4567"></label>
        <button class="bk__more" type="button" data-bk-more aria-expanded="false">${B.more}</button>
        <label class="bk__field bk__opt"><span class="label">${B.where}</span><select class="input" name="where"><option value="unsure">${B.unsure}</option>${towns.map((t) => `<option value="${t.slug}">${esc(t.name)}</option>`).join('')}<option value="other">${B.other}</option></select></label>
        <fieldset class="bk__field bk__opt bk__wide"><legend class="label">${B.what}</legend>${seg('what', B.whats)}</fieldset>
        <fieldset class="bk__field bk__opt"><legend class="label">${B.lot}</legend>${seg('lot', B.lots)}</fieldset>
        <label class="bk__field bk__opt"><span class="label">${B.budget} <i>(${B.optional})</i></span><select class="input" name="budget">${B.budgets.map((x, i) => `<option value="${i}">${esc(x)}</option>`).join('')}</select></label>
        <label class="bk__field bk__opt bk__wide"><span class="label">${B.notes} <i>(${B.optional})</i></span><textarea class="input" name="notes" rows="2" placeholder="${esc(B.notesHint)}"></textarea></label>
        <input type="hidden" name="est">
        <p class="note bk__legal bk__wide">${live ? B.legalLive : B.legalReq}</p>
        <p class="bk__error bk__wide" data-bk-error role="alert"></p>
        <div class="bk__actions bk__wide"><button class="btn btn--light" type="button" data-bk-back>${B.back}</button><button class="btn btn--dark" type="submit">${live ? B.confirm : B.confirmReq} <span class="btn__dot" aria-hidden="true"></span></button></div>
      </form>
      <section class="bk__done" aria-live="polite">
        <h3 class="bk__done-title" data-bk-done-title></h3>
        <p class="large" data-bk-done-when></p>
        <p class="large bk__done-text" data-bk-done-text></p>
        <button class="btn btn--light" type="button" data-bk-again>${lang === 'en' ? 'Book another time' : 'Agendar otra hora'}</button>
      </section>
    </div>
    <section class="tw__sec grid" aria-labelledby="bk-cover">
      <h2 class="label tw__label" id="bk-cover">${B.cover}</h2>
      <ul class="svc__for">${B.covers.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    </section>
    <section class="tw__sec grid" aria-labelledby="bk-helps">
      <h2 class="label tw__label" id="bk-helps">${B.helps}</h2>
      <ul class="svc__for">${B.helpsList.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    </section>
  </article>
</main>
${footer(lang, up, paths)}${end}`;
}

// ---------- /services/ and /es/servicios/: one page per service ----------
// Text lives in data/services.json; "[@key]" cites a shared source, numbered per page in order of use.
const SERVICES_PATH = join(ROOT, 'data', 'services.json');
const svcData = existsSync(SERVICES_PATH) ? JSON.parse(readFileSync(SERVICES_PATH, 'utf8')) : null;
const services = svcData?.services ?? [];
const servicesPath = (lang) => (lang === 'en' ? 'services/' : 'es/servicios/');
const servicePath = (lang, s) => `${servicesPath(lang)}${s.slug[lang]}/`;
// a contextual link from a tool or a guide to the service that does that work for you (nothing if the service is gone)
const serviceLink = (lang, up, slug, text) => ((sv) => (sv ? `        <li><a class="ulink" href="${up}${servicePath(lang, sv)}">${esc(text[lang])} →</a></li>\n` : ''))(services.find((x) => x.slug.en === slug));
const SVT = {
  en: {
    link: 'Services', label: '(Services)', service: '(Service)', h1: ['Our', 'services'],
    title: 'Architecture services in Costa Rica | Studio CAVA',
    description: 'What we do, from the study of a lot before you buy it to supervising the works: what each service includes, what you receive, how long it takes, the fee.',
    intro: 'From the study of a lot before you buy it to the last visit to the works: what each service includes, what you receive, how long it takes and how it is charged.',
    order: '(In order)', orderText: 'A project usually takes them in this order: a study of the lot before buying, a master plan when the land will hold more than one house, the design with its interiors, the permits, and supervision while it is built. Each one can also be hired on its own.',
    also: '(Also)', alsoText: 'Three smaller services, mostly for shops, restaurants and hotels. They can be added to one of our projects or hired on their own.', ask: 'Ask us about it',
    glance: '(At a glance)', for: '(Who it is for)', how: '(How it runs)', get: 'You receive', fees: '(Fees)', not: '(Not included)',
    work: '(Projects)', all: 'All projects', faq: '(Questions)', others: '(Other services)', sources: '(Sources)',
    estimator: 'What it comes to for your project, in our cost estimator', guide: 'Every step of the permit, with its rules, in our guide',
    talk: 'Talk to us on WhatsApp', start: 'Start a project', wa: (n) => `Hi Studio CAVA, I would like to talk about ${n.toLowerCase()}.`, more: 'More',
    // the services as cards on where we work and on each town's page
    ours: '(Our services)', here: (n) => `(Our services in ${n})`, lead: 'One studio, from the lot to the keys.', leadText: 'A project usually takes them in this order, and each one can also be hired on its own.', allSvc: 'All services',
  },
  es: {
    link: 'Servicios', label: '(Servicios)', service: '(Servicio)', h1: ['Nuestros', 'servicios'],
    title: 'Servicios de arquitectura en Costa Rica | Studio CAVA',
    description: 'Lo que hacemos, del estudio de un lote antes de comprarlo a la dirección de la obra: qué incluye cada servicio, qué recibe, cuánto tarda y cómo se cobra.',
    intro: 'Del estudio de un lote antes de comprarlo a la última visita a la obra: qué incluye cada servicio, qué recibe, cuánto tarda y cómo se cobra.',
    order: '(En orden)', orderText: 'Un proyecto suele pasar por ellos en este orden: el estudio del lote antes de comprar, un plan maestro cuando el terreno va a tener más de una casa, el diseño con sus interiores, los permisos y la dirección mientras se construye. Cada uno también se puede contratar por separado.',
    also: '(También)', alsoText: 'Tres servicios más pequeños, sobre todo para tiendas, restaurantes y hoteles. Se pueden sumar a uno de nuestros proyectos o contratar por separado.', ask: 'Pregúntenos',
    glance: '(En resumen)', for: '(Para quién)', how: '(Cómo funciona)', get: 'Recibe', fees: '(Honorarios)', not: '(No incluye)',
    work: '(Proyectos)', all: 'Todos los proyectos', faq: '(Preguntas)', others: '(Otros servicios)', sources: '(Fuentes)',
    estimator: 'Cuánto da para su proyecto, en nuestro estimador de costos', guide: 'Cada paso del permiso, con sus reglas, en nuestra guía',
    talk: 'Escríbanos por WhatsApp', start: 'Empezar un proyecto', wa: (n) => `Hola Studio CAVA, quisiera conversar sobre ${n.toLowerCase()}.`, more: 'Ver más',
    ours: '(Nuestros servicios)', here: (n) => `(Nuestros servicios en ${n})`, lead: 'Un solo estudio, del lote a las llaves.', leadText: 'Un proyecto suele tomarlos en este orden, y cada uno también se puede contratar por separado.', allSvc: 'Todos los servicios',
  },
};
// "[@a, @b]" -> "[1, 2]", numbering each source the first time a page cites it
function citer() {
  const order = [];
  const num = (txt) => txt.replace(/\[(@[a-z0-9]+(?:,\s*@[a-z0-9]+)*)\]/g, (m, ks) => `[${ks.split(/,\s*/).map((k) => { const key = k.slice(1); if (!svcData.sources[key]) throw new Error(`services.json: unknown source ${key}`); if (!order.includes(key)) order.push(key); return order.indexOf(key) + 1; }).join(', ')}]`);
  return { order, c: (txt) => cite(num(txt)) };
}
const plain = (txt) => txt.replace(/\s*\[@[^\]]+\]/g, '');
// the home's list of services, between <!-- services --> markers; `up` is the path from that home to site/
function servicesHome(lang, up, dir) {
  const S = SVT[lang];
  return `<!-- services -->
  <section class="svc-home grid" id="services" aria-labelledby="svc-home-title">
    <span class="label svc-home__label" id="svc-home-title">${S.label}</span>
    <ol class="svc-home__list">
${services.map((s, i) => { const T = s[lang]; return `      <li><a class="svc-home__row" href="${dir}${s.slug[lang]}/"><span class="label">(${pad(i + 1)})</span><span class="svc-home__name">${esc(T.name)}</span><span class="svc-home__card">${esc(T.card)}</span><span class="svc-home__meta label">${esc(T.time)} · ${esc(T.fee)}</span><span class="svc-home__go" aria-hidden="true">→</span></a></li>`; }).join('\n')}
    </ol>
  </section>
  <!-- /services -->`;
}
function servicesIndex(lang) {
  const S = SVT[lang];
  const paths = { en: servicesPath('en'), es: servicesPath('es') };
  const up = upFrom(paths[lang]);
  const cards = `      <ol class="cards cards--three svc__cards">
${services.map((s, i) => { const T = s[lang]; const [slug, n] = s.image.split('/'); const pic = serviceImages(s.slug.en)[0]; return `        <li class="card">
          <a class="card__link" href="${s.slug[lang]}/">
            <span class="card__media">${pic ? procImg(lang, up, pic, '(min-width: 768px) 31vw, 92vw') : picture(up, slug, +n, altOf(lang, projects.find((p) => p.slug === slug), +n), '(min-width: 768px) 31vw, 92vw')}</span>
            <span class="card__cap label"><span>(${pad(i + 1)})</span><span class="card__name">${esc(T.name)}</span><span class="card__meta">${esc(T.time)}</span></span>
            <span class="svc__card-text">${esc(T.card)}</span>
            <span class="svc__card-fee label">${esc(T.fee)}</span>
          </a>
        </li>`; }).join('\n')}
      </ol>`;
  const ld = { '@context': 'https://schema.org', '@type': 'ItemList', name: S.title.split(' | ')[0], itemListElement: services.map((s, i) => ({ '@type': 'ListItem', position: i + 1, url: `${ORIGIN}/${servicePath(lang, s)}`, name: s[lang].name })) };
  return head(lang, { title: S.title, description: S.description, paths, image: `${imgBase('casa-alcaravan', 1)}-1600.webp`, up, jsonld: ld }) + `<div id="top"></div>
${bar(lang, up, paths, 'services')}
<main class="page">
  <article class="mf svc" aria-labelledby="svc-title">
    <header class="mf__head grid">
      <p class="label mf__label">${S.label}</p>
      <h1 class="display mf__title" id="svc-title"><span>${esc(S.h1[0])}</span><span class="right">${esc(S.h1[1])}</span></h1>
      <p class="h3 mf__intro">${esc(S.intro)}</p>
    </header>
${cards}
    <section class="tw__sec grid" aria-labelledby="svc-order">
      <h2 class="label tw__label" id="svc-order">${S.order}</h2>
      <p class="h3 tw__text">${esc(S.orderText)}</p>
    </section>
${svcData.extras?.length ? `    <section class="tw__sec grid svc-x" aria-labelledby="svc-also">
      <h2 class="label tw__label" id="svc-also">${S.also}</h2>
      <p class="h3 tw__text">${esc(S.alsoText)}</p>
      <ol class="gcards svc-x__list">
${svcData.extras.map((x) => { const X = x[lang]; const [sl, n] = x.image.split('/'); const pr = projects.find((o) => o.slug === sl); return `        <li class="gcard">
          <a class="gcard__link" href="${wa(S.wa(X.name))}" target="_blank" rel="noopener">
            <span class="gcard__top"><span class="gcard__thumb">${picture(up, sl, +n, altOf(lang, pr, +n), '4rem')}</span><span class="label gcard__kind"><span>${esc(X.kicker)}</span><span class="gcard__count">${esc(pr.name)}</span></span></span>
            <span class="gcard__title">${esc(X.name)}</span>
            <span class="gcard__text">${esc(X.text)}</span>
            <span class="gcard__list"><span class="label gcard__listlabel">${lang === 'en' ? 'Includes' : 'Incluye'}</span>${X.items.map((it, k) => `<span class="gcard__row"><span class="gcard__k">${pad(k + 1)}</span><span>${esc(it)}</span></span>`).join('')}</span>
            <span class="label gcard__foot"><span>${lang === 'en' ? 'Added to a project or on its own' : 'Con un proyecto o por separado'}</span><span class="gcard__go">${S.ask} →</span></span>
          </a>
        </li>`; }).join('\n')}
      </ol>
    </section>
` : ''}  </article>
${contact(lang, UI[lang].wa.general, up)}</main>
${footer(lang, up, paths)}${waButton(lang, UI[lang].wa.general)}${end}`;
}
function servicePage(lang, s, i) {
  const S = SVT[lang];
  const T = s[lang];
  const paths = { en: servicePath('en', s), es: servicePath('es', s) };
  const up = upFrom(paths[lang]);
  const { order, c } = citer();
  const work = s.projects.map((slug) => projects.find((p) => p.slug === slug)).filter(Boolean);
  const body = `    <header class="mf__head grid">
      <p class="label mf__label"><a class="ulink" href="${up}${servicesPath(lang)}">${S.label}</a> (${pad(i + 1)})</p>
      <h1 class="display mf__title" id="svc-title"><span>${esc(T.h1[0])}</span><span class="right">${esc(T.h1[1])}</span></h1>
      <p class="h3 mf__intro">${esc(T.lead)}</p>
      <p class="svc__cta mf__intro"><a class="btn btn--dark" href="${wa(S.wa(T.name))}" target="_blank" rel="noopener">${S.talk} <span class="btn__dot" aria-hidden="true"></span></a> ${booking ? `<a class="btn btn--light" href="${up}${bookPath(lang)}">${BK[lang].link} <span class="btn__dot" aria-hidden="true"></span></a>` : `<a class="btn btn--light" href="${up}${UI[lang].dir}#enquiry">${S.start} <span class="btn__dot" aria-hidden="true"></span></a>`}</p>
    </header>
${s.hero ? (() => { const [sl, n] = s.hero.split('/'); const pr = projects.find((o) => o.slug === sl); return `    <figure class="svc__hero">${picture(up, sl, +n, altOf(lang, pr, +n), '100vw')}<figcaption class="label svc__hero-cap"><a class="ulink" href="${up}${projectPath(lang, sl)}">${esc(pr.name)}</a><span>${esc(tr(lang, pr, 'type'))}</span></figcaption></figure>
`; })() : ''}${serviceImages(s.slug.en).length ? `    <section class="svc__pics" aria-label="${lang === 'en' ? 'Images' : 'Imágenes'}">
      ${procStrip(lang, up, serviceImages(s.slug.en))}
    </section>
` : ''}    <section class="tw__sec grid" aria-labelledby="svc-glance">
      <h2 class="label tw__label" id="svc-glance">${S.glance}</h2>
      <dl class="svc__glance">
${T.glance.map(([k, v]) => `        <div><dt class="label">${esc(k)}</dt><dd>${c(v)}</dd></div>`).join('\n')}
      </dl>
    </section>
    <section class="tw__sec grid" aria-labelledby="svc-for">
      <h2 class="label tw__label" id="svc-for">${S.for}</h2>
      <ul class="svc__for">
${T.for.map((x) => `        <li>${esc(x)}</li>`).join('\n')}
      </ul>
    </section>
${s.strategies?.length ? `    <section class="tw__sec grid" aria-labelledby="svc-strat">
      <h2 class="label tw__label" id="svc-strat">${s.stratLabel?.[lang] ?? (lang === 'en' ? '(Strategies)' : '(Estrategias)')}</h2>
      <ol class="strats">
${s.strategies.map((st, k) => {
    const X = st[lang];
    const anl = st.image.startsWith('anl:') ? st.image.slice(4).split('/') : null;
    const img = anl ? (() => { const [sl, key] = anl; const [w, h] = sizes[`${sl}/a-${key}`]; const r = `assets/img/projects/${sl}/a-${key}.webp`; return `<img src="${up}${r}?v=${assetVer(r)}" width="${w}" height="${h}" loading="lazy" decoding="async" alt="${esc(X.cap ?? X.name)}">`; })() : st.image.startsWith('proc:') ? procImg(lang, up, st.image.slice(5), '(min-width: 768px) 32vw, 92vw') : (() => { const [sl, n] = st.image.split('/'); const pr = projects.find((o) => o.slug === sl); return picture(up, sl, +n, altOf(lang, pr, +n), '(min-width: 768px) 32vw, 92vw'); })();
    const cap = X.cap ?? projects.find((o) => o.slug === st.image.split('/')[0])?.name ?? '';
    const link = st.link === 'towns' ? `<a class="ulink strat__link" href="${up}${townsPath(lang)}">${lang === 'en' ? 'The climate of each town we work in' : 'El clima de cada pueblo donde trabajamos'} →</a>` : '';
    return `        <li class="strat">
          <figure class="strat__fig${anl ? ' strat__fig--dark' : ''}">${img}<figcaption class="label strat__cap">${esc(cap)}</figcaption></figure>
          <p class="label strat__n">(${pad(k + 1)}) ${esc(X.kicker)}</p>
          <h3 class="strat__name">${esc(X.name)}</h3>
          <p class="strat__text">${c(X.text)}</p>
          <ul class="strat__items">${X.items.map((it) => `<li>${esc(it)}</li>`).join('')}</ul>
          ${link}
        </li>`;
  }).join('\n')}
      </ol>
    </section>
` : ''}${s.certs?.length ? `    <section class="tw__sec grid" aria-labelledby="svc-certs">
      <h2 class="label tw__label" id="svc-certs">${lang === 'en' ? '(Certification)' : '(Certificación)'}</h2>
      <ul class="certs">
${s.certs.map((ce) => { const X = ce[lang]; return `        <li class="cert">
          <p class="label cert__kicker">${esc(X.kicker)}</p>
          <h3 class="cert__name">${esc(X.name)}</h3>
          <p class="cert__text">${c(X.text)}</p>
          <dl class="cert__facts">${X.facts.map(([k, v]) => `<div><dt class="label">${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        </li>`; }).join('\n')}
      </ul>
    </section>
` : ''}    <section class="tw__sec grid" aria-labelledby="svc-how">
      <h2 class="label tw__label" id="svc-how">${S.how}</h2>
      <ol class="svc__phases">
${T.phases.map((ph, k) => `        <li class="svc__phase">
          <div class="svc__ph-head"><span class="label">(${pad(k + 1)})</span><h3>${esc(ph.name)}</h3><span class="label svc__time">${esc(ph.time)}</span></div>
          ${ph.cfia ? `<p class="svc__cfia label">CFIA: ${esc(ph.cfia)}</p>\n          ` : ''}<p class="large">${c(ph.do)}</p>
          <p class="label svc__get-label">${S.get}</p>
          <ul class="svc__get">${ph.get.map((g) => `<li>${c(g)}</li>`).join('')}</ul>
        </li>`).join('\n')}
      </ol>
    </section>
    <section class="tw__sec grid" aria-labelledby="svc-fees">
      <h2 class="label tw__label" id="svc-fees">${S.fees}</h2>
      <div class="tw__text guide__body">
${T.fees.map((x) => `        <p class="large">${c(x)}</p>`).join('\n')}
        <ul class="guide__links">
${costs ? `          <li><a class="ulink" href="${up}${estimatorPath(lang)}">${S.estimator} →</a></li>\n` : ''}${T.guide && permitGuide ? `          <li><a class="ulink" href="${up}${permitPath(lang)}">${esc(PR[lang].name)} →</a></li>\n          <li><a class="ulink" href="${up}${guidePath(lang, permitGuide)}">${S.guide} →</a></li>\n` : ''}        </ul>
      </div>
    </section>
    <section class="tw__sec grid" aria-labelledby="svc-not">
      <h2 class="label tw__label" id="svc-not">${S.not}</h2>
      <ul class="svc__for svc__not">
${T.not.map((x) => `        <li>${c(x)}</li>`).join('\n')}
      </ul>
    </section>
    <section class="tw__sec grid" aria-labelledby="svc-faq">
      <h2 class="label tw__label" id="svc-faq">${S.faq}</h2>
      <div class="faq">
${T.faq.map(([q, a]) => faqItem(q, c(a))).join('\n')}
      </div>
    </section>
`;
  const sources = order.length ? `    <section class="tw__sec grid" aria-labelledby="svc-sources">
      <h2 class="label tw__label" id="svc-sources">${S.sources}</h2>
      <ol class="guide__sources">
${order.map((k, n) => sourceItem(lang, svcData.sources[k], n, '        ')).join('\n')}
      </ol>
    </section>
` : '';
  const others = `    <nav class="tw__sec grid" aria-labelledby="svc-others">
      <h2 class="label tw__label" id="svc-others">${S.others}</h2>
      <ul class="tw__aside guide__links">
${services.filter((o) => o !== s).map((o) => `        <li><a class="ulink" href="${up}${servicePath(lang, o)}">${esc(o[lang].name)} →</a></li>`).join('\n')}
${exprLinks(lang, up, `service:${s.slug.en}`)}      </ul>
    </nav>
`;
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Service', name: T.name, serviceType: T.name, description: T.description, url: `${ORIGIN}/${paths[lang]}`, inLanguage: lang, areaServed: { '@type': 'Country', name: 'Costa Rica' }, provider: { '@type': 'ProfessionalService', name: 'Studio CAVA', url: `${ORIGIN}/`, telephone: WHATSAPP_SHOWN, email: EMAIL, address: { '@type': 'PostalAddress', addressLocality: 'San José', addressCountry: 'CR' } } },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Studio CAVA', item: `${ORIGIN}/${UI[lang].dir}` }, { '@type': 'ListItem', position: 2, name: S.link, item: `${ORIGIN}/${servicesPath(lang)}` }, { '@type': 'ListItem', position: 3, name: T.name, item: `${ORIGIN}/${paths[lang]}` }] },
      { '@type': 'FAQPage', mainEntity: T.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: plain(a) } })) },
    ],
  };
  const [slug, n] = s.image.split('/');
  return head(lang, { title: T.title, description: T.meta ?? T.description, paths, image: `${imgBase(slug, +n)}-1600.webp`, up, jsonld: ld }) + `<div id="top"></div>
${bar(lang, up, paths, 'services')}
<main class="page">
  <article class="mf svc" aria-labelledby="svc-title">
${body}${work.length ? `    <section class="related svc__work" aria-labelledby="svc-work">
      <div class="related__head"><h2 class="label" id="svc-work">${S.work}</h2><a class="label ulink" href="${up}${projectsPath(lang)}">${S.all} →</a></div>
${projectCards(lang, up, work.map((p) => ({ p, meta: placeOf(lang, p) })))}    </section>
` : ''}${others}${sources}  </article>
${contact(lang, S.wa(T.name), up)}</main>
${footer(lang, up, paths)}${waButton(lang, S.wa(T.name))}${end}`;
}

// ---------- /tools/land-prices/ and /es/herramientas/precios-de-terrenos/ ----------
// The map reads the tiles in site/assets/data/land/{z}/{x}/{y}.pbf (scripts/land-fetch.mjs); the town table reads data/land/towns.json.
const LAND_PATH = join(ROOT, 'data', 'land', 'towns.json');
const land = existsSync(LAND_PATH) ? JSON.parse(readFileSync(LAND_PATH, 'utf8')) : null;
const landEditions = land ? JSON.parse(readFileSync(join(ROOT, 'data', 'land', 'editions.json'), 'utf8')) : null;
const landPath = (lang) => (lang === 'en' ? 'tools/land-prices/' : 'es/herramientas/precios-de-terrenos/');
const LT = {
  en: {
    title: 'Land prices in Costa Rica by zone | Studio CAVA',
    use: 'Use of this data: the zone values are the Ministry of Finance\'s, shown as published, with their source. What we add, the map, the dollar figures and the sample of lots for sale, is free to reuse with credit to Studio CAVA and a link to this page, under <a class="ulink" href="https://creativecommons.org/licenses/by/4.0/" rel="license noopener" target="_blank">CC BY 4.0</a>.',
    description: 'The official land value of every zone in Costa Rica on one map, from the Ministry of Finance, next to what lots ask in 18 towns, in colones and dollars.',
    label: '(Map)', h1: ['Land', 'prices'], link: 'Land prices', name: 'Land prices by zone', town: (n) => `Land prices in ${n}`,
    intro: 'What land is worth per square metre in every zone of Costa Rica, by the official values the Ministry of Finance sets for the property tax, and what lots ask today in the towns where we work.',
    go: 'Go to', all: 'All of Costa Rica', show: 'Show in', legend: 'Official value per m²',
    caption: 'Official value per m² of each homogeneous zone, as the Ministry of Finance publishes it, each canton on its own edition. Tap a zone for its value, the lot it is set for and its year. Source: Órgano de Normalización Técnica, Ministerio de Hacienda.',
    aria: 'Map of land values per zone in Costa Rica',
    table: '(Town by town)', cols: ['Town', 'Centre', 'Residential', 'Beach', 'Edition', 'Lots for sale, asking'],
    tableNote: 'Official values in colones per m², as Hacienda sets them, and in dollars at ₡457.80. Lots for sale: the median asking price per m² of titled residential lots of 300 to 5,000 m², the middle half of them and how many, seen on 7 October 2026.',
    map: 'Map', lots: (n) => `${n} lots`, few: 'few listings', none: 'Too few listings', zmt: 'ZMT',
    method: '(How to read it)', methodTitle: 'Where the numbers come from',
    more: '(Related)', estimator: 'What it costs to build',
  },
  es: {
    title: 'Precio del terreno en Costa Rica por zona | Studio CAVA',
    use: 'Uso de estos datos: los valores por zona son del Ministerio de Hacienda y se muestran tal como se publicaron, con su fuente. Lo que agregamos, el mapa, las cifras en dólares y la muestra de lotes en venta, se puede reusar dando crédito a Studio CAVA y con un enlace a esta página, bajo la licencia <a class="ulink" href="https://creativecommons.org/licenses/by/4.0/deed.es" rel="license noopener" target="_blank">CC BY 4.0</a>.',
    description: 'El valor oficial del terreno de cada zona de Costa Rica en un mapa, de Hacienda, junto a lo que piden por un lote en 18 pueblos, en colones y dólares.',
    label: '(Mapa)', h1: ['Precio', 'del terreno'], link: 'Precio del terreno', name: 'Precio del terreno por zona', town: (n) => `Precio del terreno en ${n}`,
    intro: 'Cuánto vale el metro cuadrado de terreno en cada zona de Costa Rica, según los valores oficiales que fija Hacienda para el impuesto de bienes inmuebles, y cuánto piden hoy por un lote en los pueblos donde trabajamos.',
    go: 'Ir a', all: 'Todo Costa Rica', show: 'Mostrar en', legend: 'Valor oficial por m²',
    caption: 'Valor oficial por m² de cada zona homogénea, tal como lo publica el Ministerio de Hacienda, cada cantón con su propia edición. Toque una zona para ver su valor, el lote para el que está fijado y su año. Fuente: Órgano de Normalización Técnica, Ministerio de Hacienda.',
    aria: 'Mapa de valores del terreno por zona en Costa Rica',
    table: '(Pueblo por pueblo)', cols: ['Pueblo', 'Centro', 'Residencial', 'Playa', 'Edición', 'Lotes en venta, precio pedido'],
    tableNote: 'Valores oficiales en colones por m², como los fija Hacienda, y en dólares a ₡457.80. Lotes en venta: la mediana del precio pedido por m² de lotes residenciales titulados de 300 a 5,000 m², la mitad central y cuántos, vistos el 7 de octubre de 2026.',
    map: 'Mapa', lots: (n) => `${n} lotes`, few: 'pocos anuncios', none: 'Muy pocos anuncios', zmt: 'ZMT',
    method: '(Cómo leerlo)', methodTitle: 'De dónde salen los números',
    more: '(Relacionado)', estimator: 'Cuánto cuesta construir',
  },
};
const LAND_SOURCES = [
  { title: 'Plataformas de valores de terrenos por zonas homogéneas (servicio de mapas)', publisher: 'Ministerio de Hacienda, Órgano de Normalización Técnica', url: 'https://sig.hacienda.go.cr/server/rest/services/Zonas_Homogeneas_ONT/MapServer', date: 'downloaded 7 October 2026', date_es: 'descargado el 7 de octubre de 2026' },
  { title: 'Plataformas de valores de terrenos por zonas homogéneas: ediciones por cantón', publisher: 'Ministerio de Hacienda', url: 'https://www.hacienda.go.cr/docs/PlataformasDeValoresDeTerrenosPorZonasHomogeneas.pdf', date: '15 June 2026', date_es: '15 de junio de 2026' },
  { title: 'Tipo de cambio de referencia', publisher: 'Banco Central de Costa Rica', url: 'https://gee.bccr.fi.cr/indicadoreseconomicos/Cuadros/frmVerCatCuadro.aspx?idioma=1&CodCuadro=%20400', date: '7 October 2026', date_es: '7 de octubre de 2026' },
  { title: 'Referencias de valor de terreno (servicio de mapas)', publisher: 'Ministerio de Hacienda, Órgano de Normalización Técnica', url: 'https://sig.hacienda.go.cr/server/rest/services/Referencias_Valor_terreno/MapServer', date: 'downloaded 7 October 2026', date_es: 'descargado el 7 de octubre de 2026' },
  { title: 'Ley 7509, Ley de Impuesto sobre Bienes Inmuebles', publisher: 'SINALEVI', url: 'https://sinalevi.go.cr/ResultadosNormativa/Informacion?param1=26598&param2=148757&param3=1', date: '1995' },
  { title: 'Reglamento a la Ley sobre la Zona Marítimo Terrestre (Decreto 7841-P), artículos 49 y 50', publisher: 'SINALEVI', url: 'https://sinalevi.go.cr/ResultadosNormativa/Informacion?param1=18579&param2=93916&param3=1', date: '2013' },
  { title: 'ICT, acuerdo SJD-196-2022: base del canon en el Polo Turístico Golfo de Papagayo', publisher: 'La Gaceta 158', url: 'https://www.pgr.go.cr/wp-content/uploads/2025/12/RG-220822.pdf', date: '22 August 2022', date_es: '22 de agosto de 2022' },
  { title: 'Lots for sale, the sample behind the market column', title_es: 'Lotes en venta, la muestra detrás de la columna de mercado', publisher: 'Studio CAVA', url: 'https://github.com/EmptyFluffy/cava-design/blob/main/data/land/market-sample.csv', date: '7 October 2026', date_es: '7 de octubre de 2026' },
];
const LAND_METHOD = {
  en: [
    'Every municipality in Costa Rica is split into homogeneous zones, and the Ministry of Finance sets an official value per square metre for each, for a typical lot of that zone [1]. These are the values the property tax starts from, and each municipality makes them law by publishing them in La Gaceta [2, 5]. The map shows them as they are published, 8,750 zones in 82 cantons, with dollars at ₡457.80 [3].',
    'Each canton is on its own edition. Santa Cruz, Carrillo, Liberia, Nicoya and Santa Ana are on 2025 and Escazú on 2024, but Cóbano (Santa Teresa), Garabito (Jacó) and Osa (Dominical and Uvita) are still on 2018, Talamanca on 2020 and Atenas on 2016 [2]. When an edition is made, its values sit close to the sales Hacienda samples in the same zones [4]; the gap with today\'s market grows with the age of the edition. The 2025 edition put the centre of Tamarindo 70% above 2017.',
    'A zone\'s value is for the lot it describes: in the centre of Tamarindo, 800 m² with 20 m of street front. A larger lot is worth less per m², and a corner, a view or a short walk to the beach more. Mixed zones carry a second value, and their rural part a much lower one for large parcels.',
    'Within 200 m of the high-tide line the land is not sold. The municipality grants a concession and charges a yearly fee on an appraisal, up to 3% for a home and 4% for tourism [6]; the map still shows Hacienda\'s value there. In the Papagayo tourism pole the ICT sets the base itself, US$3.39 a m² until July 2027 [7].',
    'The last column is what sellers ask, not what lots sell for: 1,303 titled lots listed on public sites on 7 October 2026, counted only between 300 and 5,000 m², without concessions, farms or commercial lots [8]. A town needs five lots to get a number, and fewer than ten are marked. Asking prices run above closing prices.',
    'None of this is an appraisal. A lot is worth what a valuation of that lot says, and before buying it is worth asking for one, along with the registry study of the property and the zoning certificate.',
  ],
  es: [
    'Cada municipalidad de Costa Rica está dividida en zonas homogéneas, y el Ministerio de Hacienda fija para cada una un valor oficial por metro cuadrado, para un lote típico de esa zona [1]. Son los valores de los que parte el impuesto de bienes inmuebles, y cada municipalidad los vuelve oficiales al publicarlos en La Gaceta [2, 5]. El mapa los muestra tal como se publican, 8,750 zonas en 82 cantones, con los dólares a ₡457.80 [3].',
    'Cada cantón tiene su propia edición. Santa Cruz, Carrillo, Liberia, Nicoya y Santa Ana están en 2025 y Escazú en 2024, pero Cóbano (Santa Teresa), Garabito (Jacó) y Osa (Dominical y Uvita) siguen en 2018, Talamanca en 2020 y Atenas en 2016 [2]. Cuando se hace una edición, sus valores quedan cerca de las ventas que Hacienda muestrea en las mismas zonas [4]; la distancia con el mercado de hoy crece con la edad de la edición. La edición 2025 puso el centro de Tamarindo un 70% por encima de la de 2017.',
    'El valor de una zona es para el lote que describe: en el centro de Tamarindo, 800 m² con 20 m de frente. Un lote más grande vale menos por m², y una esquina, una vista o la playa a pocos pasos, más. Las zonas mixtas llevan un segundo valor, y su parte rural uno mucho más bajo para fincas grandes.',
    'En los 200 m desde la pleamar el terreno no se vende. La municipalidad da una concesión y cobra un canon anual sobre un avalúo, de hasta un 3% para vivienda y un 4% para turismo [6]; el mapa igual muestra ahí el valor de Hacienda. En el Polo Turístico de Papagayo la base la fija el ICT, US$3.39 el m² hasta julio de 2027 [7].',
    'La última columna es lo que piden los vendedores, no lo que se paga: 1,303 lotes titulados anunciados en sitios públicos el 7 de octubre de 2026, contados solo entre 300 y 5,000 m², sin concesiones, fincas ni lotes comerciales [8]. Un pueblo necesita cinco lotes para tener un número, y si son menos de diez se marca. El precio pedido suele quedar por encima del precio de cierre.',
    'Nada de esto es un avalúo. Un lote vale lo que diga un avalúo de ese lote, y antes de comprar conviene pedirlo, junto con el estudio registral de la propiedad y el certificado de uso de suelo.',
  ],
};
// the zone map; `start` opens it on a town
function landFigure(lang, start = '') {
  const E = LT[lang];
  const pins = towns.filter((t) => land.towns[t.slug]).map((t) => ({ slug: t.slug, n: t.name, c: land.towns[t.slug].center }));
  const cantonNames = Object.fromEntries(Object.entries(landEditions.cantons).map(([c, v]) => [c, v.name]));
  return `    <div class="lt__map-wrap">
      <figure class="lmap" data-lmap data-tiles="${tilesVer()}" data-fx="${costs.fx.crcPerUsd}" data-town="${start}" data-towns="${esc(JSON.stringify(pins))}" data-cantons="${esc(JSON.stringify(cantonNames))}">
        <div class="lmap__canvas" role="region" aria-label="${esc(E.aria)}"></div>
        <div class="cmap__controls lmap__controls">
          <label class="lmap__go"><span class="label">${E.go}</span><select class="lmap__select" data-lmap-town><option value="">${E.all}</option>${towns.filter((t) => land.towns[t.slug]).map((t) => `<option value="${t.slug}"${t.slug === start ? ' selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>
          <div class="cmap__seg" role="group" aria-label="${E.show}"><button type="button" data-cur="usd" aria-pressed="true">US$</button><button type="button" data-cur="crc" aria-pressed="false">₡</button></div>
        </div>
        <div class="lmap__legend"><span class="label">${E.legend}</span><ol data-lmap-legend></ol></div>
        <figcaption class="note">${esc(E.caption)}</figcaption>
      </figure>
    </div>`;
}
function landPage(lang) {
  const E = LT[lang];
  const paths = { en: landPath('en'), es: landPath('es') };
  const up = upFrom(paths[lang]);
  const fx = costs.fx.crcPerUsd;
  const money = (v) => `₡${Math.round(v).toLocaleString('en-US')}`;
  const usd = (v) => `US$${Math.round(v / fx).toLocaleString('en-US')}`;
  // a range of official values: one cell, colones above and dollars below
  const cell = (zs) => {
    if (!zs?.length) return '<td class="lt__na">–</td>';
    const v = zs.map((z) => z.v), lo = Math.min(...v), hi = Math.max(...v);
    const z = zs.some((x) => x.zmt) ? ` <span class="lt__tag">${E.zmt}</span>` : '';
    return `<td><span class="lt__v">${lo === hi ? money(lo) : `${money(lo)}–${Math.round(hi).toLocaleString('en-US')}`}${z}</span><span class="lt__u">${lo === hi ? usd(lo) : `${usd(lo)}–${Math.round(hi / fx).toLocaleString('en-US')}`}</span></td>`;
  };
  const market = (m) => (m
    ? `<td><span class="lt__v">US$${m.median.toLocaleString('en-US')}</span><span class="lt__u">US$${m.p25.toLocaleString('en-US')}–${m.p75.toLocaleString('en-US')} · ${E.lots(m.n)}${m.n < 10 ? `, ${E.few}` : ''}</span></td>`
    : `<td class="lt__na">${E.none}</td>`);
  const rows = towns.map((t) => {
    const L = land.towns[t.slug];
    if (!L) return '';
    return `        <tr><th scope="row"><a class="ulink" href="${up}${landTownPath(lang, t.slug)}">${esc(t.name)}</a> <a class="lt__map label ulink" href="?town=${t.slug}" data-lmap-fly="${t.slug}">${E.map}</a></th>${cell(L.official.centre)}${cell(L.official.residential)}${cell(L.official.beach)}<td>${L.edition ?? '–'}</td>${market(L.market)}</tr>`;
  }).join('\n');
  const pins = towns.filter((t) => land.towns[t.slug]).map((t) => ({ slug: t.slug, n: t.name, c: land.towns[t.slug].center }));
  const cantonNames = Object.fromEntries(Object.entries(landEditions.cantons).map(([c, v]) => [c, v.name]));
  const ld = { '@context': 'https://schema.org', '@type': 'Dataset', name: E.title.split(' | ')[0], description: E.description, inLanguage: lang, url: `${ORIGIN}/${paths[lang]}`, creator: { '@type': 'Organization', name: 'Studio CAVA', url: `${ORIGIN}/` }, isBasedOn: LAND_SOURCES[0].url, license: { '@type': 'CreativeWork', name: lang === 'en' ? 'CC BY 4.0, for what Studio CAVA adds; the zone values are the Ministry of Finance\'s' : 'CC BY 4.0, para lo que agrega Studio CAVA; los valores por zona son del Ministerio de Hacienda', url: 'https://creativecommons.org/licenses/by/4.0/' }, spatialCoverage: 'Costa Rica', temporalCoverage: '2016/2026' };
  return head(lang, { title: E.title, description: E.description, paths, image: `${imgBase('papagayo-404', 1)}-1600.webp`, up, script: 'land-map.js', jsonld: ld }) + `<div id="top"></div>
${bar(lang, up, paths, 'tools')}
<main class="page">
  <article class="mf lt" aria-labelledby="lt-title">
    <header class="mf__head grid">
      <p class="label mf__label">${E.label}</p>
      <h1 class="display mf__title" id="lt-title"><span>${esc(E.h1[0])}</span><span class="right">${esc(E.h1[1])}</span></h1>
      <p class="h3 mf__intro">${esc(E.intro)}</p>
    </header>
${landFigure(lang)}
    <section class="tw__sec lt__towns" aria-labelledby="lt-table">
      <h2 class="label" id="lt-table">${E.table}</h2>
      <div class="hub__wrap">
        <table class="hub__table lt__table">
          <thead><tr>${E.cols.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead>
          <tbody>
${rows}
          </tbody>
        </table>
      </div>
      <p class="note">${esc(E.tableNote)}</p>
      <p class="note lt__use" id="use">${E.use}</p>
    </section>
    <nav class="tw__sec grid" aria-labelledby="lt-more">
      <h2 class="label tw__label" id="lt-more">${E.more}</h2>
      <ul class="tw__aside guide__links">
${serviceLink(lang, up, 'lot-study', { en: 'A lot study before you buy', es: 'Un estudio de lote antes de comprar' })}${exprLinks(lang, up, 'land')}${costs ? `        <li><a class="ulink" href="${up}${estimatorPath(lang)}">${esc(ET[lang].name)} →</a></li>\n` : ''}${guides.map((g) => `        <li><a class="ulink" href="${up}${guidePath(lang, g)}">${esc(g[lang].link)} →</a></li>`).join('\n')}
        <li><a class="ulink" href="${up}${townsPath(lang)}">${lang === 'en' ? 'Rain, sun, wind and permits, town by town' : 'Lluvia, sol, viento y permisos, pueblo por pueblo'} →</a></li>
      </ul>
    </nav>
  </article>
${contact(lang, UI[lang].wa.general, up)}${finePrint(lang, 'lt-method', E.methodTitle, LAND_METHOD[lang], LAND_SOURCES)}</main>
${footer(lang, up, paths)}${end}`;
}

// ---------- "What it costs to build in <town>": the estimator preset for one town ----------
// Also the landing page for that town's ads: the number first, then the tool, the place, the answers, the call.
const townCostPath = (lang, slug) => `${estimatorPath(lang)}${slug}/`;
// the estimator's sums, here so the page can quote them (site/assets/js/estimator.js does the same in the browser)
function estimateNode(D, st) {
  const town = D.towns.find((t) => t.slug === st.town) ?? null;
  const place = (town && D.place.town[town.slug]) || D.place.region[town ? town.region : 'other'] || 1;
  const rate = (D.perM2[st.type] ?? D.perM2.house)[st.quality].map((x) => x * place);
  const base = rate.map((x) => x * st.area);
  let works = [...base];
  const sl = D.slope[st.slope];
  if (sl[1] > 0) works = works.map((w, i) => w + base[i] * sl[i]);
  if (st.pool) { const w = Math.sqrt(st.pool * D.pool.ratio), dd = st.pool / w, shell = st.pool + 2 * (w + dd) * D.pool.depth; works = works.map((x, i) => x + D.pool.perM2Shell[i] * shell * place); }
  if (st.deck) works = works.map((x, i) => x + D.deck.perM2[i] * st.deck * place);
  let bought = [0, 0, 0];
  if (st.solar) { const kwp = Math.max(D.solar.minKwp, Math.min(D.solar.maxKwp, Math.round(st.area / D.solar.m2PerKwp))); bought = bought.map((x, i) => x + D.solar.perKwp[i] * kwp); }
  if (st.landscape) bought = bought.map((x, i) => x + D.landscape[i]);
  if (st.furniture) bought = bought.map((x, i) => x + D.furniture[i] * st.area);
  const S = D.soft, pick = (v, i) => (Array.isArray(v) ? v[i] : v);
  const total = [0, 1, 2].map((i) => {
    const w = works[i], des = w * pick(S.design, i), sup = w * pick(S.supervision, i);
    let soft = des + sup + w * (S.municipal + S.cfia) + w * pick(S.insurance, i) + (w + des + sup) * S.vat + (w + bought[i]) * pick(S.contingency, i);
    if (town && D.connection[town.slug]) soft += D.connection[town.slug];
    if (town?.slug === 'papagayo') soft += D.review.papagayo.perReview * D.review.papagayo.rounds;
    else if (st.condo) soft += D.review.perReview[i] * D.review.rounds;
    const lnd = st.land && town?.land ? town.land.r[i] * st.lot : 0;
    return w + bought[i] + soft + lnd;
  });
  return { rate, total };
}
const usdK = (n) => `US$${(Math.round(n / 1000) * 1000).toLocaleString('en-US')}`;
const TC = {
  en: {
    link: (n) => `What it costs to build in ${n}`,
    title: (n) => `Cost to build a house in ${n}, Costa Rica (${COST_YEAR}) | Studio CAVA`,
    description: (n, e, s) => `In ${n}, an architect-designed house comes to about US$${perFt2(s)} a sq ft with a standard finish and US$${perFt2(e)} with a high one, with design, permits and VAT.`,
    label: '(Estimator)', h1: (n) => ['Cost to build', `in ${n}`],
    intro: (n, e) => `A 250 m² house with a high finish and a pool in ${n} comes to about ${usdK(e.total[0])} to ${usdK(e.total[2])}, likely ${usdK(e.total[1])}, with design, permits, VAT and a reserve. Change anything below and the numbers follow.`,
    facts: (n) => `(${n}, in numbers)`, rate: 'Construction, high finish', landM: 'Land, lots for sale', landO: 'Land, Hacienda residential values', dry: 'Dry season', rainDays: 'Days of heavy rain a year', permits: 'Permits', drive: 'From Liberia airport',
    perM2: (v) => `US$${v.toLocaleString('en-US')} a m²`, lots: (m) => `US$${m.median.toLocaleString('en-US')} a m², median of ${m.n} lots`, none: 'No dry season', days: (n) => `about ${n}`,
    faq: '(Questions)', more: '(Also on this town)', arch: (n) => `Architects in ${n}: climate, permits and our work`, landLink: (n) => `Land prices in ${n}`,
    wa: (n) => `Hi Studio CAVA, I am looking at building in ${n} and would like to talk about it.`,
    q: {
      cost: (n) => `How much does it cost to build a house in ${n}, Costa Rica?`,
      costA: (n, e, s, l) => `A 250 m² house with a high finish, a 32 m² pool, solar panels and landscaping comes to about ${usdK(e.total[0])} to ${usdK(e.total[2])} in ${n}, likely ${usdK(e.total[1])}. That is construction at about US$${Math.round(e.rate[1]).toLocaleString('en-US')} a m², plus design, permits, VAT and a reserve. With a standard finish the likely figure drops to about ${usdK(s.total[1])}; with a luxury one it rises to about ${usdK(l.total[1])}.`,
      land: (n) => `How much is land in ${n}?`,
      landM: (n, m) => `Titled residential lots of 300 to 5,000 m² listed in ${n} ask a median of US$${m.median.toLocaleString('en-US')} a m², with the middle half between US$${m.p25.toLocaleString('en-US')} and ${m.p75.toLocaleString('en-US')} (${m.n} lots, October 2026). These are asking prices; sales close lower.`,
      landO: (n, lo, hi, y) => `Few lots are listed in ${n}. Hacienda's official values for its residential zones run from about US$${lo} to ${hi} a m² (${y} edition), and the market usually sits above them.`,
      landP: () => 'Inside Península Papagayo the land is not sold: it is a concession from the ICT, with its own fees.',
      when: (n) => `When is the best time to start building in ${n}?`,
      whenA: (n, dry, open, heavy) => `Ideally at the opening of the dry season, which in ${n} runs ${dry}: earthworks and foundations then go in with ${heavy < 1 ? 'almost no days' : `about ${heavy} days`} of heavy rain in their first four months. It is a recommendation, not a rule: building goes on through the rains, which here fall mostly in the afternoon, and no project should sit for months waiting for the dry season. Design and permits take most of a year, so the time to start the design is the year before.`,
      whenNo: (n) => `${n} has no dry season to wait for: rain falls all year, so works start once the permits are in and are planned around the wettest months.`,
      hotel: (n) => `How much does it cost to build a small hotel in ${n}, Costa Rica?`,
      hotelA: (n, h) => `A boutique hotel of 12 rooms, about 600 m² over two storeys with a high finish, a 50 m² pool and furniture ready for guests, comes to about ${usdK(h.total[0])} to ${usdK(h.total[2])} in ${n}, likely ${usdK(h.total[1])}, with design, permits, VAT and a reserve. A hotel also passes the Health and Fire review in the CFIA's APC and must meet the accessibility law.`,
      who: (n) => `Who issues building permits in ${n}?`,
      whoA: (n, muni) => `${muni.charAt(0).toUpperCase() + muni.slice(1)} issues the licence, after the drawings are approved in the CFIA's APC. Under 500 m² a house does not need SETENA; between 500 and 1,000 m² it does only on fragile sites, and over 1,000 m² it does.`,
    },
  },
  es: {
    link: (n) => `Cuánto cuesta construir en ${n}`,
    title: (n) => `Cuánto cuesta construir una casa en ${n}, Costa Rica | Studio CAVA`,
    description: (n, e, s) => `En ${n}, una casa diseñada por un arquitecto sale en unos ₡${perM2Crc(s)} el m² con acabados estándar y ₡${perM2Crc(e)} con altos, con diseño, permisos e IVA.`,
    label: '(Estimador)', h1: (n) => ['Construir', `en ${n}`],
    intro: (n, e) => `Una casa de 250 m² con acabados altos y piscina en ${n} sale en unos ${usdK(e.total[0])} a ${usdK(e.total[2])}, lo probable ${usdK(e.total[1])}, con diseño, permisos, IVA y una reserva. Cambie lo que quiera abajo y los números lo siguen.`,
    facts: (n) => `(${n}, en números)`, rate: 'Construcción, acabados altos', landM: 'Terreno, lotes en venta', landO: 'Terreno, valores residenciales de Hacienda', dry: 'Época seca', rainDays: 'Días de lluvia fuerte al año', permits: 'Permisos', drive: 'Desde el aeropuerto de Liberia',
    perM2: (v) => `US$${v.toLocaleString('en-US')} el m²`, lots: (m) => `US$${m.median.toLocaleString('en-US')} el m², mediana de ${m.n} lotes`, none: 'No hay época seca', days: (n) => `unos ${n}`,
    faq: '(Preguntas)', more: '(También de este pueblo)', arch: (n) => `Arquitectos en ${n}: clima, permisos y nuestro trabajo`, landLink: (n) => `Precio del terreno en ${n}`,
    wa: (n) => `Hola Studio CAVA, estoy pensando en construir en ${n} y quisiera conversarlo.`,
    q: {
      cost: (n) => `¿Cuánto cuesta construir una casa en ${n}, Costa Rica?`,
      costA: (n, e, s, l) => `Una casa de 250 m² con acabados altos, piscina de 32 m², paneles solares y paisajismo sale en unos ${usdK(e.total[0])} a ${usdK(e.total[2])} en ${n}, lo probable ${usdK(e.total[1])}. Es la construcción a unos US$${Math.round(e.rate[1]).toLocaleString('en-US')} el m², más diseño, permisos, IVA y una reserva. Con acabados estándar lo probable baja a unos ${usdK(s.total[1])}; con acabados de lujo sube a unos ${usdK(l.total[1])}.`,
      land: (n) => `¿Cuánto cuesta el terreno en ${n}?`,
      landM: (n, m) => `Los lotes residenciales titulados de 300 a 5,000 m² anunciados en ${n} piden una mediana de US$${m.median.toLocaleString('en-US')} el m², con la mitad central entre US$${m.p25.toLocaleString('en-US')} y ${m.p75.toLocaleString('en-US')} (${m.n} lotes, octubre de 2026). Son precios pedidos; las ventas cierran más abajo.`,
      landO: (n, lo, hi, y) => `En ${n} hay pocos lotes anunciados. Los valores oficiales de Hacienda para sus zonas residenciales van de unos US$${lo} a ${hi} el m² (edición ${y}), y el mercado suele estar por encima.`,
      landP: () => 'Dentro de la Península Papagayo el terreno no se vende: es una concesión del ICT, con sus propios cobros.',
      when: (n) => `¿Cuál es el mejor momento para empezar a construir en ${n}?`,
      whenA: (n, dry, open, heavy) => `Idealmente al inicio de la época seca, que en ${n} va de ${dry}: el movimiento de tierra y las fundaciones se hacen entonces con ${heavy < 1 ? 'casi ningún día' : `unos ${heavy} días`} de lluvia fuerte en sus primeros cuatro meses. Es una recomendación, no una regla: en lluvias se sigue construyendo, porque aquí llueve sobre todo en las tardes, y ninguna obra debería quedar parada meses esperando la época seca. El diseño y los permisos toman casi un año, así que el momento de empezar el diseño es el año anterior.`,
      whenNo: (n) => `En ${n} no hay época seca que esperar: llueve todo el año, así que la obra arranca cuando salen los permisos y se planifica alrededor de los meses más lluviosos.`,
      hotel: (n) => `¿Cuánto cuesta construir un hotel pequeño en ${n}, Costa Rica?`,
      hotelA: (n, h) => `Un hotel boutique de 12 habitaciones, unos 600 m² en dos pisos con acabados altos, piscina de 50 m² y mobiliario listo para huéspedes, sale en unos ${usdK(h.total[0])} a ${usdK(h.total[2])} en ${n}, lo probable ${usdK(h.total[1])}, con diseño, permisos, IVA y una reserva. Un hotel además pasa la revisión de Salud y Bomberos en el APC del CFIA y tiene que cumplir la ley de accesibilidad.`,
      who: (n) => `¿Quién da los permisos de construcción en ${n}?`,
      whoA: (n, muni) => `${muni.charAt(0).toUpperCase() + muni.slice(1)} da la licencia, después de que los planos se aprueban en el APC del CFIA. Con menos de 500 m² una casa no necesita SETENA; entre 500 y 1,000 m² solo en sitios frágiles, y con más de 1,000 m² sí.`,
    },
  },
};
// the likely all-in figure a m², as a search result can show it: a sq ft in dollars, a m² in colones
// (the town pages price the default house, EST_DEFAULT)
const perFt2 = (e, area = EST_DEFAULT.area) => Math.round(e.total[1] / area / 10.7639).toLocaleString('en-US');
const perM2Crc = (e, area = EST_DEFAULT.area) => (Math.round((e.total[1] / area) * costs.fx.crcPerUsd / 1000) * 1000).toLocaleString('en-US');
const TOWN_COST_NOTES = join(ROOT, 'data', 'town-cost-notes.json');
const townCostNotes = existsSync(TOWN_COST_NOTES) ? JSON.parse(readFileSync(TOWN_COST_NOTES, 'utf8')).towns : {};
function townCostPage(lang, t) {
  const C = TC[lang];
  const L = TT[lang];
  const D = costsData();
  const d = townOf(t);
  const c = climate(d);
  const muni = L.municipality(t, d);
  const base = { ...EST_DEFAULT, town: t.slug };
  const e = estimateNode(D, base), es = estimateNode(D, { ...base, quality: 'standard' }), el = estimateNode(D, { ...base, quality: 'luxury' });
  const eh = estimateNode(D, { ...base, type: 'hotel', area: 600, storeys: 2, pool: 50, deck: 150, furniture: true });
  const paths = { en: townCostPath('en', t.slug), es: townCostPath('es', t.slug) };
  const up = upFrom(paths[lang]);
  const lnd = land?.towns[t.slug];
  const T = D.towns.find((x) => x.slug === t.slug);
  const heavyYear = Math.round((T.heavy ?? []).reduce((a, b) => a + b, 0));
  const dryText = c.dry ? `${MONTHS[lang][c.dry.start]} ${lang === 'en' ? 'to' : 'a'} ${MONTHS[lang][(c.dry.start + c.dry.n - 1) % 12]}` : null;
  const heavy4 = c.dry ? Math.round([0, 1, 2, 3].reduce((n, k) => n + (T.heavy?.[(c.dry.start + k) % 12] ?? 0), 0)) : 0;
  const res = lnd?.official.residential?.map((z) => Math.round(z.v / costs.fx.crcPerUsd)) ?? [];
  const Q = [
    [C.q.cost(t.name), C.q.costA(t.name, e, es, el)],
    [C.q.hotel(t.name), C.q.hotelA(t.name, eh)],
    [C.q.land(t.name), t.slug === 'papagayo' ? C.q.landP() : lnd?.market ? C.q.landM(t.name, lnd.market) : res.length ? C.q.landO(t.name, Math.min(...res), Math.max(...res), lnd.edition) : null],
    [C.q.when(t.name), c.dry ? C.q.whenA(t.name, dryText, MONTHS[lang][c.dry.start], heavy4) : C.q.whenNo(t.name)],
    [C.q.who(t.name), C.q.whoA(t.name, muni)],
  ].filter(([, a]) => a);
  const fact = (k, v) => `        <div><dt>${k}</dt><dd>${esc(v)}</dd></div>`;
  // a town's own section, written by hand (data/town-cost-notes.json), so its page says what only it can
  const note = townCostNotes[t.slug]?.[lang];
  const local = note ? `    <section class="tw__sec grid" aria-labelledby="tc-local">
      <h2 class="label tw__label" id="tc-local">${esc(note.label)}</h2>
      <div class="tw__text">
${note.text.map((x) => `        <p class="large">${esc(x)}</p>`).join('\n')}
      </div>
    </section>
` : '';
  const extra = `${local}    <section class="proj__body grid tw__facts est__facts" aria-labelledby="tc-facts">
      <h2 class="label sheet__label" id="tc-facts">${C.facts(t.name)}</h2>
      <dl class="sheet">
${[
  fact(C.rate, C.perM2(Math.round(e.rate[1]))),
  lnd?.market ? fact(C.landM, C.lots(lnd.market)) : res.length ? fact(C.landO, `US$${Math.min(...res)}–${Math.max(...res)} ${lang === 'en' ? 'a m²' : 'el m²'}`) : '',
  fact(C.dry, dryText ?? C.none),
  fact(C.rainDays, C.days(heavyYear)),
  fact(C.permits, muni.replace(/^(the|la|el) /, '')),
  d.roads?.LIR ? fact(C.drive, L.facts.road(d.roads.LIR)) : '',
].filter(Boolean).join('\n')}
      </dl>
    </section>
    <section class="tw__sec grid est__faq" aria-labelledby="tc-faq">
      <h2 class="label tw__label" id="tc-faq">${C.faq}</h2>
      <div class="faq">
${Q.map(([q, a]) => faqItem(q, esc(a))).join('\n')}
      </div>
    </section>
    <nav class="tw__sec grid" aria-labelledby="tc-more">
      <h2 class="label tw__label" id="tc-more">${C.more}</h2>
      <ul class="tw__aside guide__links">
        <li><a class="ulink" href="${up}${townPath(lang, t.slug)}">${esc(C.arch(t.name))} →</a></li>
${land?.towns[t.slug] ? `        <li><a class="ulink" href="${up}${landTownPath(lang, t.slug)}">${esc(C.landLink(t.name))} →</a></li>\n` : ''}${services.length ? `        <li><a class="ulink" href="${up}${servicePath(lang, services.find((x) => x.slug.en === 'lot-study') ?? services[0])}">${esc(services.find((x) => x.slug.en === 'lot-study')?.[lang].name ?? '')} →</a></li>\n` : ''}      </ul>
    </nav>
`;
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', name: C.title(t.name).split(' | ')[0], description: C.description(t.name, e, es), inLanguage: lang, url: `${ORIGIN}/${paths[lang]}` },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Studio CAVA', item: `${ORIGIN}/${UI[lang].dir}` }, { '@type': 'ListItem', position: 2, name: ET[lang].h1.join(' '), item: `${ORIGIN}/${estimatorPath(lang)}` }, { '@type': 'ListItem', position: 3, name: t.name, item: `${ORIGIN}/${paths[lang]}` }] },
      { '@type': 'FAQPage', mainEntity: Q.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
  };
  return estimatorPage(lang, {
    paths, title: C.title(t.name), description: C.description(t.name, e, es), h1: C.h1(t.name), intro: C.intro(t.name, e),
    preset: base, town: t, extra, ld, cls: 'est--town', wa: C.wa(t.name), q: `?town=${t.slug}`,
  });
}

// ---------- "Land prices in <town>": the map on the town, its zones, its lots for sale ----------
const landTownPath = (lang, slug) => `${landPath(lang)}${slug}/`;
const ZONES_NEAR_PATH = join(ROOT, 'data', 'land', 'zones-by-town.json');
const zonesNear = existsSync(ZONES_NEAR_PATH) ? JSON.parse(readFileSync(ZONES_NEAR_PATH, 'utf8')) : {};
// the asking prices behind the market column, per town (data/land/market-sample.csv)
const marketSample = (() => {
  const f = join(ROOT, 'data', 'land', 'market-sample.csv');
  if (!existsSync(f)) return {};
  const [headRow, ...rows] = readFileSync(f, 'utf8').trim().split('\n');
  const keys = headRow.split(',');
  const out = {};
  for (const line of rows) { const v = line.split(','); const o = Object.fromEntries(keys.map((k, i) => [k, v[i]])); if (+o.area_m2 >= 300 && +o.area_m2 <= 5000) (out[o.town] ||= []).push(+o.usd_m2); }
  return out;
})();
// each lot for sale as a dot on a log scale of US$ a m², with the middle half and the median
function lotStrip(lang, vals, m) {
  const W = 640, H = 96, L = 8, R = 8, lo = 10, hi = 2500;
  const x = (v) => L + ((Math.log(Math.max(lo, Math.min(hi, v))) - Math.log(lo)) / (Math.log(hi) - Math.log(lo))) * (W - L - R);
  const dots = vals.map((v, i) => `<circle cx="${x(v).toFixed(1)}" cy="${(30 + ((i * 37) % 23)).toFixed(1)}" r="3.4"/>`).join('');
  const ticks = [25, 50, 100, 200, 400, 800, 1600].map((t) => `<g class="ls__tick"><line x1="${x(t).toFixed(1)}" x2="${x(t).toFixed(1)}" y1="62" y2="67"/><text x="${x(t).toFixed(1)}" y="82">${t}</text></g>`).join('');
  return `<svg class="ls" viewBox="0 0 ${W} ${H}" role="img" aria-label="${lang === 'en' ? `Asking prices of ${vals.length} lots, US$ a m²; median ${m.median}` : `Precios pedidos de ${vals.length} lotes, US$ por m²; mediana ${m.median}`}">
        <rect class="ls__iqr" x="${x(m.p25).toFixed(1)}" y="22" width="${(x(m.p75) - x(m.p25)).toFixed(1)}" height="36" rx="3"/>
        <g class="ls__dots">${dots}</g>
        <line class="ls__median" x1="${x(m.median).toFixed(1)}" x2="${x(m.median).toFixed(1)}" y1="16" y2="62"/>
        <text class="ls__label" x="${x(m.median).toFixed(1)}" y="10">${lang === 'en' ? 'median' : 'mediana'} US$${m.median.toLocaleString('en-US')}</text>
        <text class="ls__unit" x="${W - R}" y="96">US$ ${lang === 'en' ? 'a' : 'por'} m²</text>
        <line class="ls__axis" x1="${L}" x2="${W - R}" y1="62" y2="62"/>${ticks}
      </svg>`;
}
const LTT = {
  en: {
    title: (n) => `Land prices in ${n}, Costa Rica: price per m² | Studio CAVA`,
    description: (n, txt) => `Land in ${n}: ${txt} Every zone on a map, with the year of its edition.`,
    label: '(Land prices)', h1: (n) => ['Land prices', `in ${n}`],
    introO: (n, lo, hi, y) => `In ${n}, the Ministry of Finance values residential and central land at ₡${lo.toLocaleString('en-US')} to ₡${hi.toLocaleString('en-US')} a m² (US$${Math.round(lo / costs.fx.crcPerUsd)} to ${Math.round(hi / costs.fx.crcPerUsd).toLocaleString('en-US')}), in its ${y} edition.`,
    introM: (m) => ` Lots for sale ask a median of US$${m.median.toLocaleString('en-US')} a m².`,
    introP: () => 'Inside Península Papagayo the land is not sold: it is a concession of the ICT. Around it, the Ministry of Finance values the tourism pole at ₡325,000 a m² (2025 edition).',
    study: 'Study the lot first', zones: '(Zones around the town)', zcols: ['Zone', 'Name', 'Official value, ₡/m²', 'US$/m²', 'Set for a lot of', 'Edition'],
    zonesNote: (y) => `Official values of the Ministry of Finance (Órgano de Normalización Técnica), as published, for the zones whose centre lies within 3 km of the town; ${y} edition. Each value is set for a typical lot of the zone.`,
    lots: '(Lots for sale)', lotsText: (m) => `Each dot is a titled residential lot of 300 to 5,000 m² listed for sale on 7 October 2026: ${m.n} lots, a median of US$${m.median.toLocaleString('en-US')} a m², and half of them between US$${m.p25.toLocaleString('en-US')} and ${m.p75.toLocaleString('en-US')}. Asking prices run above closing prices.`,
    few: ' Few lots are listed here, so read it as a hint.', noLots: 'Too few lots are listed here to give a market figure.',
    faq: '(Questions)', more: '(Also on this town)', work: '(Our work nearby)', all: 'All projects',
    cost: (n) => `What it costs to build in ${n}`, arch: (n) => `Architects in ${n}: climate, permits and our work`, map: 'Land prices across Costa Rica',
    q: {
      price: (n) => `How much is land in ${n}?`,
      what: () => "What are the Ministry of Finance's land values for?",
      whatA: (y, c) => `They are the base of the property tax: each municipality is split into zones with an official value per m² for a typical lot, and publishes them in La Gaceta. ${c} is on its ${y} edition. When an edition is made its values sit close to the sales in each zone; the older the edition, the further the market has moved.`,
      zmt: (n) => `Can I buy beachfront land in ${n}?`,
      zmtA: () => 'Within 200 m of the high-tide line the land is not sold but granted in concession by the municipality, which charges a yearly fee, and the law does not grant concessions to foreigners with less than five years of residence. Titled land beyond that strip can be bought freely.',
      check: () => 'How do I check a lot before buying it?',
      checkA: () => 'Ask for the land use certificate, the water availability letter and the alignments, read the cadastral plan and the registry, and check slope, access and any condominium rules. Our lot study does all of it in two to four weeks, with a cost range for what fits.',
    },
    wa: (n) => `Hi Studio CAVA, I am looking at land in ${n} and would like to talk about it.`,
  },
  es: {
    title: (n) => `Valor del metro cuadrado de terreno en ${n}, Costa Rica | Studio CAVA`,
    description: (n, txt) => `Terreno en ${n}: ${txt} Cada zona en un mapa, con el año de su edición.`,
    label: '(Precio del terreno)', h1: (n) => ['Terreno', `en ${n}`],
    introO: (n, lo, hi, y) => `En ${n}, el Ministerio de Hacienda valora el terreno residencial y del centro en ₡${lo.toLocaleString('en-US')} a ₡${hi.toLocaleString('en-US')} el m² (US$${Math.round(lo / costs.fx.crcPerUsd)} a ${Math.round(hi / costs.fx.crcPerUsd).toLocaleString('en-US')}), en su edición ${y}.`,
    introM: (m) => ` Los lotes en venta piden una mediana de US$${m.median.toLocaleString('en-US')} el m².`,
    introP: () => 'Dentro de la Península Papagayo el terreno no se vende: es una concesión del ICT. Alrededor, Hacienda valora el polo turístico en ₡325,000 el m² (edición 2025).',
    study: 'Estudiar el lote', zones: '(Zonas alrededor del pueblo)', zcols: ['Zona', 'Nombre', 'Valor oficial, ₡/m²', 'US$/m²', 'Fijado para un lote de', 'Edición'],
    zonesNote: (y) => `Valores oficiales del Ministerio de Hacienda (Órgano de Normalización Técnica), tal como se publican, para las zonas cuyo centro está a menos de 3 km del pueblo; edición ${y}. Cada valor está fijado para un lote típico de la zona.`,
    lots: '(Lotes en venta)', lotsText: (m) => `Cada punto es un lote residencial titulado de 300 a 5,000 m² anunciado el 7 de octubre de 2026: ${m.n} lotes, una mediana de US$${m.median.toLocaleString('en-US')} el m² y la mitad de ellos entre US$${m.p25.toLocaleString('en-US')} y ${m.p75.toLocaleString('en-US')}. El precio pedido suele quedar por encima del de cierre.`,
    few: ' Aquí hay pocos lotes anunciados, así que tómelo como una pista.', noLots: 'Aquí hay muy pocos lotes anunciados para dar una cifra de mercado.',
    faq: '(Preguntas)', more: '(También de este pueblo)', work: '(Nuestro trabajo cerca)', all: 'Todos los proyectos',
    cost: (n) => `Cuánto cuesta construir en ${n}`, arch: (n) => `Arquitectos en ${n}: clima, permisos y nuestro trabajo`, map: 'Precio del terreno en todo Costa Rica',
    q: {
      price: (n) => `¿Cuánto cuesta el terreno en ${n}?`,
      what: () => '¿Para qué sirven los valores de terreno de Hacienda?',
      whatA: (y, c) => `Son la base del impuesto de bienes inmuebles: cada municipalidad se divide en zonas con un valor oficial por m² para un lote típico, y las publica en La Gaceta. ${c} está en su edición ${y}. Cuando se hace una edición, sus valores quedan cerca de las ventas de cada zona; entre más vieja la edición, más se ha movido el mercado.`,
      zmt: (n) => `¿Puedo comprar un terreno frente a la playa en ${n}?`,
      zmtA: () => 'En los 200 m desde la pleamar el terreno no se vende: la municipalidad lo da en concesión y cobra un canon anual, y la ley no da concesiones a extranjeros con menos de cinco años de residencia. El terreno titulado más allá de esa franja se puede comprar sin esa limitación.',
      check: () => '¿Cómo reviso un lote antes de comprarlo?',
      checkA: () => 'Pida el certificado de uso de suelo, la carta de disponibilidad de agua y los alineamientos, lea el plano catastrado y el registro, y revise la pendiente, el acceso y las reglas del condominio si lo hay. Nuestro estudio de lote hace todo eso en dos a cuatro semanas, con un rango de costo para lo que cabe.',
    },
    wa: (n) => `Hola Studio CAVA, estoy viendo terrenos en ${n} y quisiera conversarlo.`,
  },
};
function landTownPage(lang, t) {
  const E = LTT[lang];
  const Lmap = LT[lang];
  const L = land.towns[t.slug];
  const zs = zonesNear[t.slug] ?? [];
  const fx = costs.fx.crcPerUsd;
  const paths = { en: landTownPath('en', t.slug), es: landTownPath('es', t.slug) };
  const up = upFrom(paths[lang]);
  const d = townOf(t);
  const pick = [...(L.official.centre ?? []), ...(L.official.residential ?? [])].map((z) => z.v);
  const year = L.edition;
  const cantonName = landEditions.cantons[zs[0]?.c]?.name ?? d.canton;
  const intro = t.slug === 'papagayo' ? E.introP() : `${pick.length ? E.introO(t.name, Math.min(...pick), Math.max(...pick), year) : ''}${L.market ? E.introM(L.market) : ''}`;
  const lot = services.find((x) => x.slug.en === 'lot-study');
  const vals = marketSample[t.slug] ?? [];
  const priceA = t.slug === 'papagayo' ? E.introP() : `${intro}${L.market && L.market.n < 10 ? E.few : ''}`;
  const Q = [
    [E.q.price(t.name), priceA.trim()],
    [E.q.what(), E.q.whatA(year, cantonName)],
    ...(t.coastal ? [[E.q.zmt(t.name), E.q.zmtA()]] : []),
    [E.q.check(), E.q.checkA()],
  ];
  const work = projects.filter((p) => p.pin !== 'placeholder').map((p) => ({ p, km: km(d.coords, p.coords) })).sort((a, b) => a.km - b.km).slice(0, 3);
  const rows = zs.map((z) => `            <tr><td class="label">${esc(z.z)}</td><th scope="row">${esc(z.n)}${z.zmt ? ` <span class="lt__tag">ZMT</span>` : ''}</th><td>₡${z.v.toLocaleString('en-US')}</td><td>US$${Math.round(z.v / fx).toLocaleString('en-US')}</td><td>${z.a ? `${z.a.toLocaleString('en-US')} m²` : '–'}</td><td>${z.y ?? '–'}</td></tr>`).join('\n');
  // for the results page: the figures, in under 160 characters (the intro says the same at length)
  const usd = (v) => Math.round(v / fx).toLocaleString('en-US');
  const mk = L.market ? L.market.median.toLocaleString('en-US') : null;
  const desc = t.slug === 'papagayo' || !pick.length ? E.description(t.name, intro.trim()) : lang === 'en'
    ? `Land prices in ${t.name}, Costa Rica: the Ministry of Finance values a m² at US$${usd(Math.min(...pick))} to ${usd(Math.max(...pick))} (${year})${mk ? `; lots for sale ask a median of US$${mk} a m²` : ''}.`
    : `Hacienda valora el m² de terreno en ${t.name} en ₡${Math.min(...pick).toLocaleString('en-US')} a ₡${Math.max(...pick).toLocaleString('en-US')} (${year})${mk ? `; los lotes en venta piden una mediana de ₡${(Math.round((L.market.median * fx) / 1000) * 1000).toLocaleString('en-US')} (US$${mk})` : ''}. Mapa por zona.`;
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', name: E.title(t.name).split(' | ')[0], description: desc, inLanguage: lang, url: `${ORIGIN}/${paths[lang]}` },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Studio CAVA', item: `${ORIGIN}/${UI[lang].dir}` }, { '@type': 'ListItem', position: 2, name: Lmap.name, item: `${ORIGIN}/${landPath(lang)}` }, { '@type': 'ListItem', position: 3, name: t.name, item: `${ORIGIN}/${paths[lang]}` }] },
      { '@type': 'FAQPage', mainEntity: Q.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
  };
  return head(lang, { title: E.title(t.name), description: desc, paths, image: `${imgBase(work[0].p.slug, 1)}-1600.webp`, up, script: 'land-map.js', jsonld: ld }) + `<div id="top"></div>
${bar(lang, up, paths, 'tools')}
<main class="page">
  <article class="mf lt lt--town" aria-labelledby="lt-title">
    <header class="mf__head grid">
      <p class="label mf__label"><a class="ulink" href="${up}${landPath(lang)}">${Lmap.label}</a></p>
      <h1 class="display mf__title" id="lt-title"><span>${esc(E.h1(t.name)[0])}</span><span class="right">${esc(E.h1(t.name)[1])}</span></h1>
      <p class="h3 mf__intro">${esc(intro.trim())}</p>
      <p class="svc__cta mf__intro">${lot ? `<a class="btn btn--dark" href="${up}${servicePath(lang, lot)}">${E.study} <span class="btn__dot" aria-hidden="true"></span></a> ` : ''}${booking ? `<a class="btn btn--light" href="${up}${bookPath(lang)}?town=${t.slug}">${BK[lang].link} <span class="btn__dot" aria-hidden="true"></span></a>` : ''}</p>
    </header>
${landFigure(lang, t.slug)}
${zs.length ? `    <section class="tw__sec lt__towns" aria-labelledby="ltt-zones">
      <h2 class="label" id="ltt-zones">${E.zones}</h2>
      <div class="hub__wrap">
        <table class="hub__table lt__table lt__zones">
          <thead><tr>${E.zcols.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead>
          <tbody>
${rows}
          </tbody>
        </table>
      </div>
      <p class="note">${esc(E.zonesNote(year))}</p>
    </section>
` : ''}    <section class="tw__sec grid" aria-labelledby="ltt-lots">
      <h2 class="label tw__label" id="ltt-lots">${E.lots}</h2>
      <div class="tw__text">
${L.market && vals.length ? `      ${lotStrip(lang, vals, L.market)}
        <p class="note">${esc(E.lotsText(L.market))}${L.market.n < 10 ? esc(E.few) : ''}</p>` : `        <p class="large">${esc(E.noLots)}</p>`}
      </div>
    </section>
    <section class="tw__sec grid" aria-labelledby="ltt-faq">
      <h2 class="label tw__label" id="ltt-faq">${E.faq}</h2>
      <div class="faq">
${Q.map(([q, a]) => faqItem(q, esc(a))).join('\n')}
      </div>
    </section>
    <section class="related lt__work" aria-labelledby="ltt-work">
      <div class="related__head"><h2 class="label" id="ltt-work">${E.work}</h2><a class="label ulink" href="${up}${projectsPath(lang)}">${E.all} →</a></div>
${projectCards(lang, up, work.map(({ p }) => ({ p, meta: placeOf(lang, p) })))}    </section>
    <nav class="tw__sec grid" aria-labelledby="ltt-more">
      <h2 class="label tw__label" id="ltt-more">${E.more}</h2>
      <ul class="tw__aside guide__links">
        <li><a class="ulink" href="${up}${townCostPath(lang, t.slug)}">${esc(E.cost(t.name))} →</a></li>
        <li><a class="ulink" href="${up}${townPath(lang, t.slug)}">${esc(E.arch(t.name))} →</a></li>
        <li><a class="ulink" href="${up}${landPath(lang)}">${E.map} →</a></li>
      </ul>
    </nav>
  </article>
${contact(lang, E.wa(t.name), up, `?town=${t.slug}`)}</main>
${footer(lang, up, paths)}${end}`;
}

// ---------- Example projects, priced: /tools/cost-estimator/<scenario>/ (data/scenarios.json) ----------
const SCEN_PATH = join(ROOT, 'data', 'scenarios.json');
const scenarios = existsSync(SCEN_PATH) ? JSON.parse(readFileSync(SCEN_PATH, 'utf8')).scenarios : [];
const scenarioPath = (lang, sc) => `${estimatorPath(lang)}${sc.slug[lang]}/`;
const lcFirst = (x) => x.charAt(0).toLowerCase() + x.slice(1);
// months of design, permits and works, as the estimator's schedule counts them
function scheduleNode(D, st) {
  const M = D.durations, a = st.area, pr = D.programs.list.find((p) => p.key === st.type) ?? { permit: 'home', works: 1 };
  const design = M.concept + M.schematic + a / M.schematicPerM2 + M.drawings + a / M.drawingsPerM2;
  const permits = M.prepermits + (st.condo || st.town === 'papagayo' ? M.condo : 0) + (st.town === 'papagayo' ? M.ict : 0) + (a > 1000 ? M.setena : 0) + M.apc + (pr.permit !== 'home' ? M.publicReview : 0);
  const works = Math.min(M.maxWorks, (M.worksBase + a / M.worksPerM2) * M.qualityFactor[st.quality] * pr.works);
  return { design: Math.round(design), permits: Math.round(permits), works: Math.round(works) };
}
const SC = {
  en: {
    title: (n) => `Cost to build ${lcFirst(n)}, Costa Rica | Studio CAVA`,
    total: (e) => ` The estimate comes to ${usdK(e.total[0])} to ${usdK(e.total[2])}, likely ${usdK(e.total[1])}, with design, permits, VAT and a reserve.`,
    project: '(The project)', moves: '(What moves the number)', more: '(More examples)',
    movesNote: 'The likely figure, with one thing changed and the rest as above.',
    facts: { area: (a, s) => `${a.toLocaleString('en-US')} m² over ${s === 1 ? 'one storey' : `${s} storeys`}`, quality: { standard: 'Standard finish', high: 'High finish', luxury: 'Luxury finish' }, slope: { flat: 'Flat lot', gentle: 'Gentle slope', steep: 'Steep lot' }, pool: (m) => `A ${m} m² pool`, deck: (m) => `${m} m² of terraces and decks`, solar: 'Solar panels', landscape: 'Landscaping', furniture: 'Furniture, ready to rent', hotel: 'A small hotel', house: 'A house' },
    alt: { down: (q) => `A ${q.toLowerCase()}`, up: (q) => `A ${q.toLowerCase()}`, noPool: 'Without the pool', steep: 'On a steep lot', smaller: '20% less area', noFurniture: 'Without furniture' },
    town: (n) => `What it costs to build in ${n}`, land: (n) => `Land prices in ${n}`,
    wa: (n) => `Hi Studio CAVA, I saw your estimate for ${lcFirst(n)} and would like to talk about my project.`,
    faq: '(Questions)',
    q: {
      cost: (n) => `How much does it cost to build ${lcFirst(n)}, Costa Rica?`,
      costA: (e, area) => `About ${usdK(e.total[0])} to ${usdK(e.total[2])}, likely ${usdK(e.total[1])}, with design, permits, VAT and a reserve: construction at about US$${Math.round(e.rate[1]).toLocaleString('en-US')} a m², and about US$${Math.round(e.total[1] / area).toLocaleString('en-US')} a m² with everything in.`,
      time: (it) => `How long does it take to build ${it}?`,
      timeA: (s, dry) => `About ${s.design} months of design, ${s.permits} of permits and ${s.works} of works, which start once the permits are in and run straight through the rains. From the first meeting to moving in, plan on ${Math.round((s.design + s.permits + s.works) / 12 * 2) / 2} years or a little more.`,
      moves: () => 'What makes it cost more or less?',
      land: () => 'Does the estimate include the land?',
      landM: (n, m) => `No. Titled lots of 300 to 5,000 m² listed in ${n} ask a median of US$${m.median.toLocaleString('en-US')} a m²; tick "The land" in the estimator above to add it.`,
      landP: () => 'No: inside Península Papagayo the land is an ICT concession, with its own fees, and the estimate leaves it out.',
      landX: () => 'No. Tick "The land" in the estimator above to add it at the asking prices of the town.',
      it: { hotel: 'the hotel', house: 'the house' },
    },
  },
  es: {
    title: (n) => `Cuánto cuesta construir ${lcFirst(n)}, Costa Rica | Studio CAVA`,
    total: (e) => ` La estimación da de ${usdK(e.total[0])} a ${usdK(e.total[2])}, lo probable ${usdK(e.total[1])}, con diseño, permisos, IVA y una reserva.`,
    project: '(El proyecto)', moves: '(Qué mueve el número)', more: '(Más ejemplos)',
    movesNote: 'La cifra probable, cambiando una sola cosa y dejando el resto como arriba.',
    facts: { area: (a, s) => `${a.toLocaleString('en-US')} m² en ${s === 1 ? 'un piso' : `${s} pisos`}`, quality: { standard: 'Acabados estándar', high: 'Acabados altos', luxury: 'Acabados de lujo' }, slope: { flat: 'Lote plano', gentle: 'Pendiente suave', steep: 'Pendiente fuerte' }, pool: (m) => `Piscina de ${m} m²`, deck: (m) => `${m} m² de terrazas y decks`, solar: 'Paneles solares', landscape: 'Paisajismo', furniture: 'Mobiliario listo para alquilar', hotel: 'Un hotel pequeño', house: 'Una casa' },
    alt: { down: (q) => `${q}`, up: (q) => `${q}`, noPool: 'Sin piscina', steep: 'En pendiente fuerte', smaller: 'Un 20% menos de área', noFurniture: 'Sin mobiliario' },
    town: (n) => `Cuánto cuesta construir en ${n}`, land: (n) => `Precio del terreno en ${n}`,
    wa: (n) => `Hola Studio CAVA, vi su estimación de ${lcFirst(n)} y quisiera conversar sobre mi proyecto.`,
    faq: '(Preguntas)',
    q: {
      cost: (n) => `¿Cuánto cuesta construir ${lcFirst(n)}, Costa Rica?`,
      costA: (e, area) => `Unos ${usdK(e.total[0])} a ${usdK(e.total[2])}, lo probable ${usdK(e.total[1])}, con diseño, permisos, IVA y una reserva: la construcción a unos US$${Math.round(e.rate[1]).toLocaleString('en-US')} el m², y unos US$${Math.round(e.total[1] / area).toLocaleString('en-US')} el m² con todo.`,
      time: (it) => `¿Cuánto tarda construir ${it}?`,
      timeA: (s, dry) => `Unos ${s.design} meses de diseño, ${s.permits} de permisos y ${s.works} de obra, que arranca apenas salen los permisos y sigue sin pausa en lluvias. De la primera reunión a la mudanza, cuente con ${String(Math.round((s.design + s.permits + s.works) / 12 * 2) / 2).replace('.', ',')} años o un poco más.`,
      moves: () => '¿Qué lo hace costar más o menos?',
      land: () => '¿La estimación incluye el terreno?',
      landM: (n, m) => `No. Los lotes titulados de 300 a 5,000 m² anunciados en ${n} piden una mediana de US$${m.median.toLocaleString('en-US')} el m²; marque "El terreno" en el estimador de arriba para sumarlo.`,
      landP: () => 'No: dentro de la Península Papagayo el terreno es una concesión del ICT, con sus propios cobros, y la estimación lo deja fuera.',
      landX: () => 'No. Marque "El terreno" en el estimador de arriba para sumarlo a los precios pedidos del pueblo.',
      it: { hotel: 'el hotel', house: 'la casa' },
    },
  },
};
function scenarioPage(lang, sc) {
  const S = SC[lang];
  const T = sc[lang];
  const D = costsData();
  const st = { ...EST_DEFAULT, ...sc.preset };
  const e = estimateNode(D, st);
  const t = towns.find((x) => x.slug === st.town);
  const paths = { en: scenarioPath('en', sc), es: scenarioPath('es', sc) };
  const up = upFrom(paths[lang]);
  const F = S.facts;
  const facts = [F[st.type], F.area(st.area, st.storeys), F.quality[st.quality], F.slope[st.slope], st.pool ? F.pool(st.pool) : '', st.deck ? F.deck(st.deck) : '', st.solar ? F.solar : '', st.landscape ? F.landscape : '', st.furniture ? F.furniture : ''].filter(Boolean);
  // one change at a time, against the likely total
  const Q = ['standard', 'high', 'luxury'], qi = Q.indexOf(st.quality);
  const alts = [
    qi > 0 ? [S.alt.down(F.quality[Q[qi - 1]]), { quality: Q[qi - 1] }] : null,
    qi < 2 ? [S.alt.up(F.quality[Q[qi + 1]]), { quality: Q[qi + 1] }] : null,
    st.pool ? [S.alt.noPool, { pool: 0 }] : null,
    st.slope !== 'steep' ? [S.alt.steep, { slope: 'steep' }] : null,
    [S.alt.smaller, { area: Math.round(st.area * 0.8) }],
    st.furniture ? [S.alt.noFurniture, { furniture: false }] : null,
  ].filter(Boolean).map(([label, over]) => { const d = estimateNode(D, { ...st, ...over }).total[1] - e.total[1]; return [label, d]; });
  const sign = (d) => `${d > 0 ? '+' : '−'}${usdK(Math.abs(d))}`;
  const intro = `${T.lede}${S.total(e)}`;
  const sch = scheduleNode(D, st);
  const dc = climate(townOf(t)).dry;
  const lnd = land?.towns[st.town];
  const QQ = [
    [S.q.cost(T.name), S.q.costA(e, st.area)],
    [S.q.time(S.q.it[st.type]), S.q.timeA(sch, dc ? MONTHS[lang][dc.start] : null)],
    [S.q.moves(), alts.map(([l, d]) => `${l}: ${sign(d)}`).join('; ') + '.'],
    [S.q.land(), st.town === 'papagayo' ? S.q.landP() : lnd?.market ? S.q.landM(t.name, lnd.market) : S.q.landX()],
  ];
  const extra = `    <section class="tw__sec grid" aria-labelledby="sc-project">
      <h2 class="label tw__label" id="sc-project">${S.project}</h2>
      <div class="tw__text">
        <ul class="svc__for sc__facts">${facts.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        <p class="large">${esc(T.note)}</p>
      </div>
    </section>
    <section class="tw__sec grid" aria-labelledby="sc-moves">
      <h2 class="label tw__label" id="sc-moves">${S.moves}</h2>
      <div class="tw__text">
        <ul class="est__list est__list--soft sc__moves">${alts.map(([l, d]) => `<li><span>${esc(l)}</span><b>${sign(d)}</b></li>`).join('')}</ul>
        <p class="note">${S.movesNote}</p>
      </div>
    </section>
    <section class="tw__sec grid" aria-labelledby="sc-faq">
      <h2 class="label tw__label" id="sc-faq">${S.faq}</h2>
      <div class="faq">
${QQ.map(([q, a]) => faqItem(q, esc(a))).join('\n')}
      </div>
    </section>
    <nav class="tw__sec grid" aria-labelledby="sc-more">
      <h2 class="label tw__label" id="sc-more">${S.more}</h2>
      <ul class="tw__aside guide__links">
${scenarios.filter((o) => o !== sc).map((o) => `        <li><a class="ulink" href="${up}${scenarioPath(lang, o)}">${esc(o[lang].name)} →</a></li>`).join('\n')}
${t ? `        <li><a class="ulink" href="${up}${townCostPath(lang, t.slug)}">${esc(S.town(t.name))} →</a></li>\n` : ''}${t && land?.towns[t.slug] ? `        <li><a class="ulink" href="${up}${landTownPath(lang, t.slug)}">${esc(S.land(t.name))} →</a></li>\n` : ''}      </ul>
    </nav>
`;
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', name: S.title(T.name).split(' | ')[0], description: intro, inLanguage: lang, url: `${ORIGIN}/${paths[lang]}` },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Studio CAVA', item: `${ORIGIN}/${UI[lang].dir}` }, { '@type': 'ListItem', position: 2, name: ET[lang].h1.join(' '), item: `${ORIGIN}/${estimatorPath(lang)}` }, { '@type': 'ListItem', position: 3, name: T.name, item: `${ORIGIN}/${paths[lang]}` }] },
      { '@type': 'FAQPage', mainEntity: QQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
  };
  const summary = lang === 'en'
    ? `${T.name}, Costa Rica: ${usdK(e.total[0])} to ${usdK(e.total[2])} to build, likely ${usdK(e.total[1])}, with design, permits, VAT and a reserve.`
    : `${T.name}, Costa Rica: de ${usdK(e.total[0])} a ${usdK(e.total[2])} para construir, lo probable ${usdK(e.total[1])}, con diseño, permisos, IVA y reserva.`;
  return estimatorPage(lang, { paths, title: S.title(T.name), description: summary, h1: T.h1, intro, preset: st, photo: sc.photo, extra, ld, cls: 'est--town', wa: S.wa(T.name), q: `?town=${st.town}` });
}

// ---------- The permit route: /tools/permit-route/ and drawn on every town page ----------
// The rules live in scripts/permit-route.mjs (also served to the browser); citations are the permits guide's sources.
const permitGuide = guides.find((g) => g.slug.en === 'building-permits');
const permitPath = (lang) => (lang === 'en' ? 'tools/permit-route/' : 'es/herramientas/ruta-de-permisos/');
const PR = {
  en: {
    title: 'Building permits in Costa Rica, step by step | Studio CAVA',
    description: 'Which permits a house, a hotel or a shop in Costa Rica needs, in what order and from whom: answer five questions and the route draws itself.',
    label: '(Tool)', h1: ['Permit', 'route'], link: 'Permit route', name: 'The permit route for your project',
    intro: 'Which permits a project in Costa Rica needs, in what order and from whom. Answer five questions and the route draws itself, step by step, with the rules behind each one.',
    what: 'What you are building', whats: { house: 'House', units: 'Villas, up to 3', apartments: 'Apartments, 4 or more', hotel: 'Hotel', shop: 'Shop or restaurant' },
    size: 'Built area', sizes: { s: 'Under 300 m²', m: '300 to 500 m²', l: '500 to 1,000 m²', xl: 'Over 1,000 m²' },
    lot: 'The lot: tick what applies', lots: { zmt: 'Within 200 m of the beach', river: 'Near a river or spring', forest: 'Forest on the lot', condo: 'In a condominium', road: 'Faces a national road' },
    where: 'Where', elsewhere: 'Elsewhere in Costa Rica', yours: '(Your permit route)',
    town: (n) => `Permits in ${n}`,
    // the head of the tool on a town page
    tool: '(Permit route tool)',
    hereTitle: (n) => `Which permits you need to build in ${n}, and in what order`,
    hereText: (n, muni) => `The building permit in ${n} comes from ${muni}, but it is the last of several approvals: the water letter, SETENA when the project calls for it, the CFIA and the Ministry of Health among them. This tool draws the route for your project: every permit it needs, in order, and who gives each one.`,
    how: ['Choose what you are building and its size. It starts with a house of 300 to 500 m².', 'Tick what applies to the lot.', 'Read your route below. It redraws with every answer, and the steps marked Not needed do not apply to yours.'],
    farText: (n, muni) => `The building permit in ${n} comes from ${muni}. These are the four steps every project takes; for the whole route of yours, with SETENA, Health and the Fire Department, use the permit route tool.`,
    farLink: 'Draw your route in the permit route tool',
    guide: 'Every step explained, in the building permits guide', service: 'We file the permits for you', sources: '(Sources)',
    note: 'General information, not legal advice: rules change, and each municipality applies them its own way. Reviewed October 2026.',
  },
  es: {
    title: 'Permisos de construcción en Costa Rica, paso a paso | Studio CAVA',
    description: 'Qué permisos necesita una casa, un hotel o un comercio en Costa Rica, en qué orden y ante quién: responda cinco preguntas y la ruta se dibuja sola.',
    label: '(Herramienta)', h1: ['Ruta de', 'permisos'], link: 'Ruta de permisos', name: 'La ruta de permisos de su proyecto',
    intro: 'Qué permisos necesita un proyecto en Costa Rica, en qué orden y ante quién. Responda cinco preguntas y la ruta se dibuja sola, paso a paso, con las reglas detrás de cada uno.',
    what: 'Qué va a construir', whats: { house: 'Casa', units: 'Villas, hasta 3', apartments: 'Apartamentos, 4 o más', hotel: 'Hotel', shop: 'Comercio o restaurante' },
    size: 'Área construida', sizes: { s: 'Menos de 300 m²', m: '300 a 500 m²', l: '500 a 1,000 m²', xl: 'Más de 1,000 m²' },
    lot: 'El lote: marque lo que aplique', lots: { zmt: 'A menos de 200 m de la playa', river: 'Cerca de un río o naciente', forest: 'Bosque en el lote', condo: 'En un condominio', road: 'Frente a una ruta nacional' },
    where: 'Dónde', elsewhere: 'En otro lugar de Costa Rica', yours: '(Su ruta de permisos)',
    town: (n) => `Permisos en ${n}`,
    tool: '(Herramienta: ruta de permisos)',
    hereTitle: (n) => `Qué permisos necesita para construir en ${n}, y en qué orden`,
    hereText: (n, muni) => `El permiso de construcción en ${n} lo da ${muni}, pero es la última de varias aprobaciones: la carta de agua, SETENA cuando el proyecto lo pide, el CFIA y el Ministerio de Salud, entre otras. Esta herramienta dibuja la ruta de su proyecto: cada permiso que necesita, en orden, y quién da cada uno.`,
    how: ['Elija qué va a construir y de qué tamaño. Empieza con una casa de 300 a 500 m².', 'Marque lo que aplique al lote.', 'Lea su ruta abajo. Se vuelve a dibujar con cada respuesta, y los pasos marcados No se necesita no aplican a su proyecto.'],
    farText: (n, muni) => `El permiso de construcción en ${n} lo da ${muni}. Estos son los cuatro pasos que toma todo proyecto; para la ruta completa del suyo, con SETENA, Salud y Bomberos, use la herramienta de ruta de permisos.`,
    farLink: 'Dibujar su ruta en la herramienta de permisos',
    guide: 'Cada paso explicado, en la guía de permisos de construcción', service: 'Tramitamos los permisos por usted', sources: '(Fuentes)',
    note: 'Información general, no asesoría legal: las reglas cambian y cada municipalidad las aplica a su manera. Revisado en octubre de 2026.',
  },
};
// what the tool is, said for the town; `far` is a town the tool does not cover yet, which keeps the
// four generic steps and points to the tool
function permitHead(lang, up, t, muni, far = false) {
  const P = PR[lang];
  return `        <header class="prh">
${far ? '' : `          <p class="label prh__tool">${P.tool}</p>\n`}          <h3 class="prh__title">${esc(P.hereTitle(t.name))}</h3>
          <p class="large prh__text">${esc((far ? P.farText : P.hereText)(t.name, muni))}</p>
${far ? (permitGuide ? `          <p class="prh__go"><a class="ulink" href="${up}${permitPath(lang)}?town=">${P.farLink} →</a></p>\n` : '') : `          <ol class="prh__how">
${P.how.map((x, i) => `            <li><span class="label">(${i + 1})</span><span>${esc(x)}</span></li>`).join('\n')}
          </ol>\n`}        </header>
`;
}
// the questions and the route, drawn for `preset`; `cite` is where source n lives
function permitWidget(lang, up, preset, cite) {
  const P = PR[lang];
  const q = { type: 'house', size: 'm', town: '', ...preset };
  const seg = (name, opts, checked) => `<div class="est__seg pr__seg" role="radiogroup">${Object.entries(opts).map(([v, l]) => `<label class="est__opt"><input type="radio" name="${name}" value="${v}"${v === checked ? ' checked' : ''}><span>${esc(l)}</span></label>`).join('')}</div>`;
  const r = permitRoute(q, lang);
  return `      <div class="pr" data-permit-route data-cite="${cite}" data-rules="${assetVer('assets/js/permit-route.mjs')}">
        <form class="pr__form" data-pr-form onsubmit="return false">
          <fieldset class="est__field"><legend class="label">${P.what}</legend>${seg('type', P.whats, q.type)}</fieldset>
          <fieldset class="est__field"><legend class="label">${P.size}</legend>${seg('size', P.sizes, q.size)}</fieldset>
          <fieldset class="est__field est__checks pr__checks"><legend class="label">${P.lot}</legend>${Object.entries(P.lots).map(([k, l]) => `<label${k === 'condo' && q.town === 'papagayo' ? ' hidden' : ''}><input type="checkbox" name="${k}"${q[k] ? ' checked' : ''}> ${esc(l)}</label>`).join('')}</fieldset>
          <fieldset class="est__field"><legend class="label">${P.where}</legend><select class="input est__select" name="town"><option value="">${P.elsewhere}</option>${towns.filter((t) => TOWN_MUNI[t.slug]).map((t) => `<option value="${t.slug}"${t.slug === q.town ? ' selected' : ''}>${esc(t.name)}</option>`).join('')}</select></fieldset>
        </form>
        <div class="pr__res">
          <p class="label pr__yours">${P.yours}</p>
          <div class="pr__out" data-pr-out aria-live="polite">
${permitRender(r, lang, (n) => `${cite}${n}`)}
          </div>
        </div>
      </div>
`;
}
function permitPage(lang) {
  const P = PR[lang];
  const paths = { en: permitPath('en'), es: permitPath('es') };
  const up = upFrom(paths[lang]);
  const permits = services.find((x) => x.slug.en === 'permits');
  const ld = { '@context': 'https://schema.org', '@type': 'WebApplication', name: P.name, description: P.description, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', inLanguage: lang, url: `${ORIGIN}/${paths[lang]}`, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, provider: { '@type': 'Organization', name: 'Studio CAVA', url: `${ORIGIN}/` } };
  return head(lang, { title: P.title, description: P.description, paths, image: `${imgBase('papagayo-404', 1)}-1600.webp`, up, script: 'permit-flow.js', jsonld: ld }) + `<div id="top"></div>
${bar(lang, up, paths, 'tools')}
<main class="page">
  <article class="mf prp" aria-labelledby="pr-title">
    <header class="mf__head grid">
      <p class="label mf__label">${P.label}</p>
      <h1 class="display mf__title" id="pr-title"><span>${esc(P.h1[0])}</span><span class="right">${esc(P.h1[1])}</span></h1>
      <p class="h3 mf__intro">${esc(P.intro)}</p>
      <p class="svc__cta mf__intro">${booking ? `<a class="btn btn--dark" href="${up}${bookPath(lang)}">${BK[lang].link} <span class="btn__dot" aria-hidden="true"></span></a> ` : ''}${permits ? `<a class="btn btn--light" href="${up}${servicePath(lang, permits)}">${P.service} <span class="btn__dot" aria-hidden="true"></span></a>` : ''}</p>
    </header>
${permitWidget(lang, up, { town: 'tamarindo' }, '#source-')}
    <p class="note pr__disclaimer">${esc(P.note)}</p>
    <nav class="tw__sec grid" aria-labelledby="pr-more">
      <h2 class="label tw__label" id="pr-more">${lang === 'en' ? '(Related)' : '(Relacionado)'}</h2>
      <ul class="tw__aside guide__links">
${permitGuide ? `        <li><a class="ulink" href="${up}${guidePath(lang, permitGuide)}">${P.guide} →</a></li>\n` : ''}${permits ? `        <li><a class="ulink" href="${up}${servicePath(lang, permits)}">${P.service} →</a></li>\n` : ''}${towns.filter((t) => TOWN_MUNI[t.slug]).map((t) => `        <li><a class="ulink" href="${up}${townPath(lang, t.slug)}#permits">${esc(P.town(t.name))} →</a></li>`).join('\n')}
      </ul>
    </nav>
${permitGuide ? `    <section class="tw__sec grid" aria-labelledby="pr-sources">
      <h2 class="label tw__label" id="pr-sources">${P.sources}</h2>
      <ol class="guide__sources">
${(Array.isArray(permitGuide[lang].sources) ? permitGuide[lang].sources : permitGuide[permitGuide[lang].sources].sources).map((x, k) => sourceItem(lang, x, k, '        ')).join('\n')}
      </ol>
    </section>
` : ''}  </article>
${contact(lang, UI[lang].wa.general, up)}</main>
${footer(lang, up, paths)}${end}`;
}

// ---------- Privacy: /privacy/ and /es/privacidad/ ----------
// It says what the site does today: the measurement sections appear only for the tags set in
// data/tracking.json, and the free-call line follows data/booking.json.
const tracking = JSON.parse(readFileSync(join(ROOT, 'data', 'tracking.json'), 'utf8'));
const privacyPath = (lang) => (lang === 'en' ? 'privacy/' : 'es/privacidad/');
const PRIVACY_UPDATED = { en: '12 October 2026', es: '12 de octubre de 2026' };
function privacyText(lang) {
  const en = lang === 'en';
  const mail = `<a class="ulink" href="mailto:${EMAIL}">${EMAIL}</a>`;
  const WHATSAPP_SHOWN = '+506\u00a07173\u00a07336';   // the number on one line
  const out = (href, text) => `<a class="ulink" href="${href}" target="_blank" rel="noopener">${text}</a>`;
  const live = !!booking?.username;
  const tags = [
    tracking.ga4 && (en
      ? `Google Analytics counts visits and the pages people read, with cookies Google sets. We see totals, not who you are. ${out('https://tools.google.com/dlpage/gaoptout', "Google's browser add-on")} turns it off.`
      : `Google Analytics cuenta las visitas y las páginas que se leen, con cookies que pone Google. Vemos totales, no quién es usted. ${out('https://tools.google.com/dlpage/gaoptout', 'El complemento de Google para el navegador')} lo desactiva.`),
    tracking.ads && (en
      ? `Google Ads tells us which of our ads bring enquiries, also with cookies. ${out('https://myadcenter.google.com/', 'My Ad Center')} changes the ads Google shows you.`
      : `Google Ads nos dice cuáles de nuestros anuncios traen consultas, también con cookies. ${out('https://myadcenter.google.com/', 'Mi centro de anuncios')} cambia los anuncios que Google le muestra.`),
    tracking.pixel && (en
      ? `The Meta Pixel tells us which visits come from our ads on Facebook or Instagram, and lets us show our ads again to people who visited. ${out('https://accountscenter.facebook.com/ad_preferences', 'Your Meta ad preferences')} control it.`
      : `El Pixel de Meta nos dice qué visitas llegan desde nuestros anuncios en Facebook o Instagram, y nos deja volver a mostrarlos a quien ya visitó el sitio. ${out('https://accountscenter.facebook.com/ad_preferences', 'Sus preferencias de anuncios de Meta')} lo controlan.`),
  ].filter(Boolean);
  return [
    [en ? '(Who)' : '(Quién)', en ? 'Who is responsible' : 'Quién es responsable', [
      en ? 'Studio CAVA, an architecture and interior design studio in San José and Guanacaste, Costa Rica, runs cava.design and decides what happens to what you send through it.'
        : 'Studio CAVA, un estudio de arquitectura e interiores en San José y Guanacaste, Costa Rica, administra cava.design y decide qué se hace con lo que usted envía por aquí.',
      en ? `For anything on this page, write to ${mail} or on WhatsApp at ${WHATSAPP_SHOWN}.` : `Para cualquier tema de esta página, escriba a ${mail} o por WhatsApp al ${WHATSAPP_SHOWN}.`,
    ]],
    [en ? '(What you send)' : '(Lo que envía)', en ? 'What you send us' : 'Lo que usted nos envía', [
      en ? 'The project form asks what you are planning, where, whether you own the land, your budget and timing if you know them, your name and email, and, if you want, a phone or WhatsApp number and a note. It reaches the studio as an email. With it come the date, the country you wrote from and your IP address, which help us tell people from spam. The site keeps no other copy.'
        : 'El formulario de proyecto pregunta qué tiene en mente, dónde, si ya tiene el lote, el presupuesto y el plazo si los conoce, su nombre y su correo y, si quiere, un teléfono o WhatsApp y una nota. Le llega al estudio como un correo, junto con la fecha, el país desde donde escribió y su dirección IP, que nos ayudan a distinguir a las personas del spam. El sitio no guarda otra copia.',
      en ? 'If you answer "how did you find us?" after sending, the answer follows in the same email thread.' : 'Si después de enviar contesta "¿cómo nos encontró?", la respuesta llega en el mismo hilo de correo.',
      live
        ? (en ? 'When you book a free call, your name, email and note go to our calendar on Cal.com, which sends the invitation.' : 'Cuando agenda una llamada gratis, su nombre, su correo y su nota van a nuestro calendario en Cal.com, que envía la invitación.')
        : (en ? 'The free-call page sends nothing by itself: it writes a WhatsApp message with the day and time you picked, and you decide whether to send it.' : 'La página de la llamada gratis no envía nada por sí sola: escribe un mensaje de WhatsApp con el día y la hora que eligió, y usted decide si lo manda.'),
      en ? 'When you write to us by email or WhatsApp, the message travels through your provider and ours, under their own terms.' : 'Cuando nos escribe por correo o WhatsApp, el mensaje pasa por su proveedor y el nuestro, con sus propias condiciones.',
      en ? 'The client portal is not open yet: nothing typed there is sent or stored.' : 'El portal de clientes todavía no está abierto: nada de lo que se escribe ahí se envía ni se guarda.',
    ]],
    [en ? '(In your browser)' : '(En su navegador)', en ? 'What stays in your browser' : 'Lo que se queda en su navegador', [
      en ? 'The cost estimator, the land price map, the permit route and the climate on each town page work in your browser. What you choose or type in them is not sent to us, and the cost PDF is made by your own browser.'
        : 'El estimador de costos, el mapa de precios de terrenos, la ruta de permisos y el clima de cada pueblo funcionan en su navegador. Lo que elige o escribe ahí no nos llega, y el PDF de costos lo hace su propio navegador.',
      en ? 'The maps come from OpenFreeMap and the code that draws them from jsDelivr. Your browser asks those servers for them directly, so they see your IP address, as any website you visit does.'
        : 'Los mapas vienen de OpenFreeMap y el código que los dibuja, de jsDelivr. Su navegador se los pide directamente a esos servidores, así que ven su dirección IP, como cualquier sitio que usted visita.',
    ]],
    [en ? '(Cookies)' : '(Cookies)', en ? 'Cookies' : 'Cookies', [
      tags.length
        ? (en ? 'The site sets no cookies of its own. These services, which measure the site and our ads, set theirs:' : 'El sitio no pone cookies propias. Estos servicios, que miden el sitio y nuestros anuncios, ponen las suyas:')
        : (en ? 'The site sets no cookies. It keeps one note in your browser for the length of the visit, so the opening animation does not play again on every page; closing the tab erases it.' : 'El sitio no pone cookies. Guarda una sola nota en su navegador mientras dura la visita, para que la animación de entrada no se repita en cada página; al cerrar la pestaña se borra.'),
      ...(tags.length ? [{ list: tags }, en ? 'Apart from them, the site keeps one note in your browser for the length of the visit, so the opening animation does not play again; closing the tab erases it.' : 'Aparte de esas, el sitio guarda una sola nota en su navegador mientras dura la visita, para que la animación de entrada no se repita; al cerrar la pestaña se borra.'] : []),
    ]],
    [en ? '(What for)' : '(Para qué)', en ? 'What we use it for' : 'Para qué lo usamos', [
      en ? 'To answer you, to prepare a proposal and, if we work together, to run the project. We do not sell or rent your details, and we do not add you to a mailing list unless you ask.'
        : 'Para responderle, preparar una propuesta y, si trabajamos juntos, llevar el proyecto. No vendemos ni alquilamos sus datos, y no lo agregamos a ninguna lista de correo a menos que usted lo pida.',
    ]],
    [en ? '(Who else)' : '(Quién más)', en ? 'Who else handles it' : 'Quién más los maneja', [
      { list: [
        en ? 'Cloudflare hosts the site, protects it from attacks and routes the studio\'s email. It sees the IP address of every visit.' : 'Cloudflare aloja el sitio, lo protege de ataques y dirige el correo del estudio. Ve la dirección IP de cada visita.',
        en ? 'Google (Gmail) holds the studio\'s inbox, where your enquiry arrives.' : 'Google (Gmail) guarda la bandeja del estudio, donde llega su consulta.',
        en ? 'Resend delivers the emails we send from hola@cava.design.' : 'Resend entrega los correos que enviamos desde hola@cava.design.',
        ...(live ? [en ? 'Cal.com holds the calendar for free calls.' : 'Cal.com guarda el calendario de las llamadas gratis.'] : []),
        ...(tracking.ga4 || tracking.ads ? [en ? 'Google measures visits and ads, as described under Cookies.' : 'Google mide las visitas y los anuncios, como se explica en Cookies.'] : []),
        ...(tracking.pixel ? [en ? 'Meta measures visits from our ads, as described under Cookies.' : 'Meta mide las visitas que llegan de nuestros anuncios, como se explica en Cookies.'] : []),
      ] },
      en ? 'Some of these companies keep data in the United States.' : 'Algunas de estas empresas guardan datos en Estados Unidos.',
    ]],
    [en ? '(How long)' : '(Cuánto tiempo)', en ? 'How long we keep it' : 'Cuánto tiempo lo guardamos', [
      en ? 'An enquiry stays in the studio\'s email while it is useful for following up and, if we work together, as part of the project\'s records. If we do not, ask and we delete it.'
        : 'Una consulta se queda en el correo del estudio mientras sirva para darle seguimiento y, si trabajamos juntos, como parte del expediente del proyecto. Si no, pídalo y la borramos.',
    ]],
    [en ? '(Your rights)' : '(Sus derechos)', en ? 'What you can ask' : 'Lo que puede pedir', [
      en ? `You can ask what we hold about you, ask us to correct it or ask us to delete it, by writing to ${mail}. We may ask you to confirm it is you before we answer.`
        : `Puede pedirnos qué datos tenemos de usted, que los corrijamos o que los borremos, escribiendo a ${mail}. Antes de responder podemos pedirle que confirme que es usted.`,
      en ? "Costa Rica's Law 8968 protects these rights, and the Agencia de Protección de Datos de los Habitantes (PRODHAB) hears complaints. If you live elsewhere, your own country's law may give you more."
        : 'La Ley 8968 de Costa Rica protege estos derechos, y la Agencia de Protección de Datos de los Habitantes (PRODHAB) recibe las denuncias. Si vive en otro país, su propia ley puede darle más.',
    ]],
  ];
}
function privacyPage(lang) {
  const en = lang === 'en';
  const paths = { en: privacyPath('en'), es: privacyPath('es') };
  const up = upFrom(paths[lang]);
  const title = en ? 'Privacy | Studio CAVA' : 'Privacidad | Studio CAVA';
  const description = en
    ? 'What Studio CAVA collects through cava.design, what it is used for, who else handles it, and how to ask for a copy or its deletion.'
    : 'Qué datos recoge Studio CAVA en cava.design, para qué los usa, quién más los maneja y cómo pedir una copia o que se borren.';
  const para = (x) => (typeof x === 'string' ? `        <p class="large">${x}</p>` : `        <ul class="guide__tips">\n${x.list.map((li) => `          <li>${li}</li>`).join('\n')}\n        </ul>`);
  return head(lang, { title, description, paths, image: `${imgBase('papagayo-404', 1)}-1600.webp`, up }) + `<div id="top"></div>
${bar(lang, up, paths, '')}
<main class="page">
  <article class="mf pv" aria-labelledby="pv-title">
    <header class="mf__head grid">
      <p class="label mf__label">${en ? '(Privacy)' : '(Privacidad)'}</p>
      <h1 class="display mf__title" id="pv-title"><span>${en ? 'Privacy' : 'Aviso de'}</span><span class="right">${en ? 'notice' : 'privacidad'}</span></h1>
      <p class="large mf__intro">${en ? 'What the studio learns about you through this site, what it does with it and what you can ask for. In short: only what you send us, used to answer you, never sold.' : 'Lo que el estudio sabe de usted por este sitio, qué hace con eso y qué puede pedir. En corto: solo lo que usted nos envía, para responderle, y nunca se vende.'}</p>
      <p class="note mf__intro">${en ? `Updated ${PRIVACY_UPDATED.en}. If this page changes, this date changes with it.` : `Actualizado el ${PRIVACY_UPDATED.es}. Si esta página cambia, esta fecha cambia con ella.`}</p>
    </header>
${privacyText(lang).map(([label, h2, body], i) => `    <section class="tw__sec grid" aria-labelledby="pv-${i}">
      <p class="label tw__label">${label}</p>
      <div class="tw__text guide__body">
        <h2 class="guide__h2" id="pv-${i}">${h2}</h2>
${body.map(para).join('\n')}
      </div>
    </section>`).join('\n')}
  </article>
</main>
${footer(lang, up, paths)}${end}`;
}

// ---------- sitemap.xml and robots.txt ----------
function sitemap() {
  const pairs = [
    { en: '', es: 'es/' },
    { en: projectsPath('en'), es: projectsPath('es') },
    ...projects.map((p) => ({ en: projectPath('en', p.slug), es: projectPath('es', p.slug), imgs: p.images.map((_, j) => `${ORIGIN}/${imgBase(p.slug, j + 1)}-1600.webp?v=${imgVer(`${p.slug}/${j + 1}`)}`) })),
    ...(pindex ? [{ en: idxPath('en'), es: idxPath('es') }] : []),
    { en: studioPath('en'), es: studioPath('es') },
    { en: founderPath('en'), es: founderPath('es') },
    ...(identity ? [{ en: identityPath('en'), es: identityPath('es') }] : []),
    ...(books ? [{ en: libraryPath('en'), es: libraryPath('es') }] : []),
    { en: townsPath('en'), es: townsPath('es') },
    ...towns.map((t) => ({ en: townPath('en', t.slug), es: townPath('es', t.slug), imgs: townTeaserImgs(t.slug) })),
    ...guides.map((g) => ({ en: guidePath('en', g), es: guidePath('es', g) })),
    ...(guides.length ? [{ en: guidesIndexPath('en'), es: guidesIndexPath('es') }] : []),
    ...(costs ? [{ en: estimatorPath('en'), es: estimatorPath('es') }, ...towns.map((t) => ({ en: townCostPath('en', t.slug), es: townCostPath('es', t.slug) })), ...scenarios.map((sc) => ({ en: scenarioPath('en', sc), es: scenarioPath('es', sc) }))] : []),
    ...(land ? [{ en: landPath('en'), es: landPath('es') }, ...towns.filter((t) => land.towns[t.slug]).map((t) => ({ en: landTownPath('en', t.slug), es: landTownPath('es', t.slug) }))] : []),
    ...(services.length ? [{ en: servicesPath('en'), es: servicesPath('es') }, ...services.map((x) => ({ en: servicePath('en', x), es: servicePath('es', x) }))] : []),
    ...(booking ? [{ en: bookPath('en'), es: bookPath('es') }] : []),
    ...(permitGuide ? [{ en: permitPath('en'), es: permitPath('es') }] : []),
    { en: privacyPath('en'), es: privacyPath('es') },
    ...(reviews.length ? [{ en: reviewsPath('en'), es: reviewsPath('es') }] : []),
    ...(press.length || publications().length ? [{ en: pressPath('en'), es: pressPath('es') }] : []),
    ...expressions.map((x) => ({ en: exprPath('en', x), es: exprPath('es', x) })),
  ];
  const alt = (pr) => ['en', 'es'].map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${ORIGIN}/${pr[l]}"/>`).join('\n') + `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${ORIGIN}/${pr.en}"/>`;
  const pics = (pr) => (pr.imgs ?? []).map((u) => `\n    <image:image><image:loc>${u}</image:loc></image:image>`).join('');
  const urls = pairs.flatMap((pr) => ['en', 'es'].map((l) => `  <url>\n    <loc>${ORIGIN}/${pr[l]}</loc>\n${alt(pr)}${pics(pr)}\n  </url>`));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>\n`;
}

// ---------- Viewer list and hero slides for each home page ----------
// `up` is the path from that home page back to site/.
function rendersJs(lang, up, heroList = hero, toHome = '') {
  // the home lightbox walks the photographs; plans stay on their project pages
  const list = projects.flatMap((p) => p.images.map((im, j) => [im, j]).filter(([im]) => !im.plan).map(([, j]) => ({ id: `${p.slug}-${j + 1}`, src: up + imgBase(p.slug, j + 1), v: imgVer(`${p.slug}/${j + 1}`), title: p.name, alt: altOf(lang, p, j + 1) })));
  const slides = heroList.map((key) => {
    // a diptych ({ mix: [two keys] }, made by images.py): one slide, its own file side by side and a stacked
    // one (srcP) for a portrait screen; named and linked after the first photo's project
    if (typeof key === 'object') {
      const id = mixId(key.mix), [slug] = key.mix[0].split('/'), p = bySlug.get(slug);
      const [w, h] = sizes[`hero/${id}`], [wP, hP] = sizes[`hero/${id}-p`];
      const location = tr(lang, p, 'location');
      return { src: `${up}assets/img/hero/${id}`, v: heroVer(id), w, h, srcP: `${up}assets/img/hero/${id}-p`, vP: heroVer(`${id}-p`), wP, hP, alt: key.mix.map((k) => { const [s, n] = k.split('/'); return altOf(lang, bySlug.get(s), Number(n)); }).join('. '), name: p.name, place: location ? location.split(',')[0] : tr(lang, p, 'type'), href: `${toHome}${UI[lang].projectsDir}/${slug}/` };
    }
    if (key.startsWith('teaser:')) {
      const { t, key: tk, n, frame, size: [w, h] } = teaserOf(key);
      return { src: up + teaserBase(tk, n), v: teaserVer(tk, n), w, h, alt: frame.alt[lang], label: t.label[lang], name: t.name[lang], place: t.place[lang], go: t.go[lang], href: `${up}${townPath(lang, t.town)}`, teaser: true };
    }
    const [slug, n] = key.split('/');
    const p = bySlug.get(slug);
    const [w, h] = sizes[key];
    const location = tr(lang, p, 'location');
    return { src: up + imgBase(slug, n), v: imgVer(key), w, h, alt: altOf(lang, p, Number(n)), name: p.name, place: location ? location.split(',')[0] : tr(lang, p, 'type'), href: `${toHome}${UI[lang].projectsDir}/${slug}/` };
  });
  return `/* Generated by scripts/build.mjs from data/projects.json. Do not edit by hand. */\nwindow.CAVA_RENDERS = ${JSON.stringify(list, null, 1)};\nwindow.CAVA_HERO = ${JSON.stringify(slides, null, 1)};\n`;
}

// ---------- /es/: the English home with scripts/home-es.mjs applied ----------
// Visible text and the attributes people read or hear: what must not stay in English.
function texts(html) {
  const body = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->|<svg[\s\S]*?<\/svg>/g, '');
  const out = new Set();
  for (const m of body.matchAll(/>([^<]+)</g)) {
    const t = m[1].replace(/&[a-z]+;|&#\d+;/g, ' ').replace(/\s+/g, ' ').trim();
    if (/\p{L}{2}/u.test(t)) out.add(t);
  }
  for (const m of body.matchAll(/\s(alt|aria-label|placeholder|title|value|content)="([^"]+)"/g)) {
    const t = m[2].trim();
    if (/\p{L}{2}/u.test(t) && !/^(https?:|width=)/.test(t)) out.add(t);
  }
  return out;
}

// The hand-written home page follows the data: "All projects (N)", "View all images (N)",
// and the fingerprint on every project image it shows.
// The home's process: the steps (buttons) and one image per stage that follows them (site.js).
function processSteps(lang, studioHref) {
  const st = studio[lang].process.home;
  return `<!-- process -->
      <ol class="steps" data-psteps>
${st.map(([title], i) => `        <li><button class="steps__btn" type="button" data-pstep="${i}" aria-pressed="${i === 0}"><span>(${pad(i + 1)})</span>${esc(title)}</button></li>`).join('\n')}
      </ol>
      <a class="ulink steps__more" href="${studioHref}#process">${lang === 'en' ? 'How each stage works' : 'Cómo funciona cada etapa'} →</a>
      <!-- /process -->`;
}
function processFigure(lang, up) {
  const st = studio[lang].process.home;
  return `<!-- process-fig -->
      <figure class="process__fig" data-pfig>
        <div class="process__frame">
${proc.stages.map((ids, i) => `          <div class="process__pic${i === 0 ? ' is-on' : ''}" data-pic="${i}">${procImg(lang, up, ids[0], '(min-width: 768px) 60vw, 92vw')}</div>`).join('\n')}
        </div>
        <figcaption class="process__cap">
${proc.stages.map((ids, i) => `          <span class="process__capline label${i === 0 ? ' is-on' : ''}" data-cap="${i}"><span>(${pad(i + 1)}) ${esc(st[i][0])}</span></span>`).join('\n')}
        </figcaption>
      </figure>
      <!-- /process-fig -->`;
}

// The studio for search engines, on both homes: what it is, where, what it does and where it works.
// The town pages point to it by its @id.
function studioLd(lang) {
  const en = lang === 'en';
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ProfessionalService', '@id': `${ORIGIN}/#studio`, name: 'Studio CAVA', alternateName: ['CAVA', 'AVARQ'],
        description: en
          ? 'Architecture and interior design studio in Costa Rica: houses, rental villas, boutique hotels, cafés and master plans, from the study of the lot to the permits and the supervision of the works.'
          : 'Estudio de arquitectura y diseño de interiores en Costa Rica: casas, villas de alquiler, hoteles boutique, cafés y planes maestros, del estudio del lote a los permisos y la dirección de obra.',
        url: `${ORIGIN}/`, logo: `${ORIGIN}/apple-touch-icon.png`, image: `${ORIGIN}/assets/img/og.jpg`,
        telephone: `+${WHATSAPP}`, email: EMAIL,
        address: OFFICES_LD,
        areaServed: [{ '@type': 'Country', name: 'Costa Rica' }, ...Object.values(regions).map((r) => ({ '@type': 'AdministrativeArea', name: r[lang] }))],
        knowsAbout: en ? ['Architecture', 'Interior design', 'Master planning', 'Sustainable design', 'Building permits in Costa Rica', 'Construction supervision', 'Tropical architecture'] : ['Arquitectura', 'Diseño de interiores', 'Planes maestros', 'Diseño sostenible', 'Permisos de construcción en Costa Rica', 'Dirección de obra', 'Arquitectura tropical'],
        founder: { '@type': 'Person', '@id': FOUNDER_ID, name: 'Carlos Vinocour', url: `${ORIGIN}/${founderPath(lang)}` },
        ...(profiles.length ? { sameAs: profiles.map((x) => x.url) } : {}),
        hasOfferCatalog: { '@type': 'OfferCatalog', name: en ? 'Services' : 'Servicios', itemListElement: services.map((sv) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: sv[lang].name, url: `${ORIGIN}/${servicePath(lang, sv)}` } })) },
      },
      { '@type': 'WebSite', '@id': `${ORIGIN}/#website`, url: `${ORIGIN}/`, name: 'Studio CAVA', inLanguage: ['en', 'es'], publisher: { '@id': `${ORIGIN}/#studio` } },
    ],
  };
  return `<!-- ld --><script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script><!-- /ld -->`;
}

// ---------- the home's featured works: a mosaic of justified rows (data/featured.json) ----------
const FEATURED_PATH = join(ROOT, 'data', 'featured.json');
const featured = existsSync(FEATURED_PATH) ? JSON.parse(readFileSync(FEATURED_PATH, 'utf8')) : null;
function homeMosaic() {
  let k = 0;
  const rows = featured.rows.map((row) => {
    const total = row.reduce((t, x) => t + x.r, 0);
    const tiles = row.map((x) => {
      const [slug, n] = x.image.split('/'), p = bySlug.get(slug), [w, h] = sizes[x.image], b = imgBase(slug, n), v = imgVer(x.image);
      const style = `--r: ${x.r}${x.fx != null ? `; --fx: ${Math.round(x.fx * 100)}%` : ''}${x.fy != null ? `; --fy: ${Math.round(x.fy * 100)}%` : ''}`;
      k += 1;
      return `        <li class="mtile" style="${style}">
          <a class="mtile__link" href="projects/${slug}/">
            <img src="${b}-1600.webp?v=${v}" srcset="${b}-800.webp?v=${v} 800w, ${b}-1600.webp?v=${v} 1600w" sizes="(min-width: 768px) ${Math.round((x.r / total) * 96)}vw, 92vw" width="${w}" height="${h}" loading="lazy" decoding="async" alt="${esc(altOf('en', p, Number(n)))}">
            ${imgCap('en', p, k)}
          </a>
        </li>`;
    }).join('\n');
    return `      <ol class="mosaic__row">\n${tiles}\n      </ol>`;
  }).join('\n');
  return `<!-- mosaic -->\n    <div class="mosaic">\n${rows}\n    </div>\n    <!-- /mosaic -->`;
}

function homeCounts() {
  const path = join(SITE, 'index.html');
  const before = readFileSync(path, 'utf8');
  // the hero's first photo is in the page itself (preloaded; the one that stays with reduced motion): hero[0]
  if (typeof hero[0] !== 'string') throw new Error('data/projects.json "hero": the first slide is written into the page, so it must be one photo ("slug/n"), not a diptych');
  const [h0s, h0n] = hero[0].split('/'), h0 = bySlug.get(h0s), [h0w, h0h] = sizes[hero[0]];
  const h0b = imgBase(h0s, h0n), h0v = imgVer(hero[0]), h0loc = tr('en', h0, 'location');
  const after = before
    .replace(/<link rel="preload" as="image" href="[^"]*" imagesrcset="[^"]*" imagesizes="100vw">/, `<link rel="preload" as="image" href="${h0b}-1600.webp?v=${h0v}" imagesrcset="${h0b}-800.webp?v=${h0v} 800w, ${h0b}-1600.webp?v=${h0v} 1600w" imagesizes="100vw">`)
    .replace(/<img class="hero__img" [^>]*>/, `<img class="hero__img" src="${h0b}-1600.webp?v=${h0v}" srcset="${h0b}-800.webp?v=${h0v} 800w, ${h0b}-1600.webp?v=${h0v} 1600w" sizes="100vw" width="${h0w}" height="${h0h}" alt="${esc(altOf('en', h0, Number(h0n)))}" fetchpriority="high">`)
    .replace(/<span data-hero-name>[^<]*<\/span>/, `<span data-hero-name>${esc(h0.name)}</span>`)
    .replace(/<span class="hero__place" data-hero-place>[^<]*<\/span>/, `<span class="hero__place" data-hero-place>${esc(h0loc ? h0loc.split(',')[0] : tr('en', h0, 'type'))}</span>`)
    .replace(/href="projects\/[a-z0-9-]+\/" data-hero-link/, `href="projects/${h0s}/" data-hero-link`)
    .replace(/All projects \(\d+\)/, `All projects (${projects.length})`)
    .replace(/View all images \(\d+\)/, `View all images (${projects.reduce((n, p) => n + p.images.filter((im) => !im.plan).length, 0)})`)
    .replace(/<img\b[^>]*\bsrc="assets\/img\/projects\/([a-z0-9-]+)\/(\d+)-(?:800|1600)\.webp[^"]*"[^>]*>/g, (tag, slug, n) => { const p = bySlug.get(slug); return p && p.images[n - 1] ? tag.replace(/\balt="[^"]*"/, `alt="${esc(altOf('en', p, Number(n)))}"`) : tag; })
    .replace(/(assets\/img\/projects\/([a-z0-9-]+)\/(\d+)-(?:800|1600)\.webp)(?:\?v=[0-9a-f]+)?/g, (m, url, slug, n) => `${url}?v=${imgVer(`${slug}/${n}`)}`)
    .replace(/(assets\/(?:css\/[a-z-]+\.css|js\/[a-z0-9.-]+\.js|video\/[a-z0-9-]+\.(?:mp4|webm|webp)))(?:\?v=[0-9a-f]+)?"/g, (m, url) => `${url}?v=${assetVer(url)}"`)
    // the services list, from data/services.json: between its markers, or first put before the process
    .replace(/<!-- services -->[\s\S]*?<!-- \/services -->|(?=  <section class="process grid")/, (m) => (services.length ? servicesHome('en', '', 'services/') + (m ? '' : '\n\n') : m))
    .replace(/<!-- process -->[\s\S]*?<!-- \/process -->/, () => (proc ? processSteps('en', 'studio/') : ''))
    // the featured client review: between its markers, or first put before the closing statement
    .replace(/  <!-- review -->[\s\S]*?<!-- \/review -->\n\n|(?=  <section class="cta cq")/, () => `  ${homeReview('en', '')}\n\n`)
    .replace(/<!-- ld -->[\s\S]*?<!-- \/ld -->/, () => studioLd('en'))
    .replace(/<!-- measure -->[\s\S]*?<!-- \/measure -->\n?|(?=<\/head>)/, () => `<!-- measure -->\n${measureTags('')}<!-- /measure -->\n`)
    .replace(/<!-- elsewhere -->[\s\S]*?<!-- \/elsewhere -->/, () => elsewhereGroup('en'))
    .replace(/<!-- press -->[\s\S]*?<!-- \/press -->\n\n/, '')   // no press band on the home (Carlos, 2026-10-14): /press/ holds it
    .replace(/<!-- process-fig -->[\s\S]*?<!-- \/process-fig -->/, () => (proc ? processFigure('en', '') : ''))
    // the featured works as a mosaic: between its markers, or in place of the old two-column cards
    .replace(/<!-- mosaic -->[\s\S]*?<!-- \/mosaic -->|<ol class="cards works__cards">[\s\S]*?<\/ol>/, () => (featured ? homeMosaic() : ''))
    .replace(/(<span class="display works__count" aria-hidden="true">)\(\d+\)/, (m, a) => (featured ? `${a}(${pad(featured.rows.flat().length)})` : m));
  if (after !== before) writeFileSync(path, after);
}

function homeEs() {
  homeCounts();
  const en = readFileSync(join(SITE, 'index.html'), 'utf8');
  let html = en;
  const missing = [];
  for (const [from, to] of PAIRS) {
    const before = html;
    html = from instanceof RegExp ? html.replace(from, to) : html.split(from).join(to);
    if (html === before) missing.push(String(from));
  }
  html = html.replace(/<!-- ld -->[\s\S]*?<!-- \/ld -->/, () => studioLd('es'));
  html = html.replace(/<!-- elsewhere -->[\s\S]*?<!-- \/elsewhere -->/, () => elsewhereGroup('es'));
  // image alt texts, from the data
  for (const p of projects) p.images.forEach((im, j) => {
    html = html.split(`alt="${esc(altOf('en', p, j + 1))}"`).join(`alt="${esc(altOf('es', p, j + 1))}"`);
  });
  // paths: /es/ sits one level down; project links go to /es/proyectos/
  const fix = (u) => {
    if (!u || /^(https?:|mailto:|tel:|data:|#|\/|\.\.\/)/.test(u)) return u;
    if (u.startsWith('projects/')) return `${UI.es.projectsDir}/${u.slice('projects/'.length)}`;
    if (u.startsWith('studio/identity/')) return identityPath('es').slice(3) + u.slice('studio/identity/'.length);
    if (u.startsWith('studio/library/')) return libraryPath('es').slice(3) + u.slice('studio/library/'.length);
    if (u.startsWith('studio/')) return `${UI.es.studioDir}/${u.slice('studio/'.length)}`;
    if (u.startsWith('architects/')) return `${UI.es.townsDir}/${u.slice('architects/'.length)}`;
    if (u.startsWith('guides/')) return `guias/${u.slice('guides/'.length)}`;
    if (u.startsWith('tools/cost-estimator/')) return `herramientas/estimador-de-costos/${u.slice('tools/cost-estimator/'.length)}`;
    if (u.startsWith('tools/land-prices/')) return `herramientas/precios-de-terrenos/${u.slice('tools/land-prices/'.length)}`;
    if (u.startsWith('tools/permit-route/')) return `herramientas/ruta-de-permisos/${u.slice('tools/permit-route/'.length)}`;
    if (u.startsWith('services/')) return `servicios/${u.slice('services/'.length)}`;
    if (u.startsWith('portal/')) return u;
    if (u === 'privacy/') return 'privacidad/';
    if (u === 'reviews/' || u.startsWith('reviews/#')) return `resenas/${u.slice('reviews/'.length)}`;
    if (u === 'press/') return 'prensa/';
    return `../${u}`;
  };
  html = html.replace(/\s(href|src|srcset|imagesrcset|poster|data-webm|data-mp4|data-webm-p|data-mp4-p)="([^"]*)"/g, (m, attr, val) => {
    const v = /srcset$/.test(attr) ? val.split(',').map((part) => { const [u, ...rest] = part.trim().split(/\s+/); return [fix(u), ...rest].join(' '); }).join(', ') : fix(val);
    return ` ${attr}="${v}"`;
  });
  // the services list is written from data in each language, not translated pair by pair
  html = html.replace(/(assets\/js\/renders\.es\.js)\?v=[0-9a-f]+/, (m, url) => `${url}?v=${assetVer(url)}`);
  if (services.length) html = html.replace(/<!-- services -->[\s\S]*?<!-- \/services -->/, servicesHome('es', '../', 'servicios/'));
  html = html.replace(/<!-- review -->[\s\S]*?<!-- \/review -->/, () => homeReview('es', '../', 'resenas/'));
  if (proc) html = html.replace(/<!-- process -->[\s\S]*?<!-- \/process -->/, () => processSteps('es', `${UI.es.studioDir}/`)).replace(/<!-- process-fig -->[\s\S]*?<!-- \/process-fig -->/, () => processFigure('es', '../'));
  // project names and photo credits read the same in both languages
  // project names, reviewers' names and photo credits read the same in both languages
  const names = new Set([...projects.map((p) => p.name), ...reviews.map((r) => r.name), ...Object.values(proc?.images ?? {}).filter((im) => im.by).map((im) => `${im.by}, ${im.site}`)]);
  const enTexts = texts(en);
  const left = [...texts(html)].filter((t) => enTexts.has(t) && !SAME.has(t) && !names.has(t));
  if (missing.length || left.length) {
    if (missing.length) console.error(`home-es.mjs: ${missing.length} replacement(s) no longer match site/index.html:\n  ${missing.join('\n  ')}`);
    if (left.length) console.error(`English text left on /es/ (translate it in scripts/home-es.mjs, or add it to SAME):\n  ${left.join('\n  ')}`);
    process.exit(1);
  }
  return html;
}

// ---------- /studio/library/ and /es/estudio/biblioteca/: the books on the studio's shelf ----------
// Text in data/books.json; covers (Open Library) in site/assets/img/books, sizes in data/book-covers.json.
const BOOKS_PATH = join(ROOT, 'data', 'books.json');
const books = existsSync(BOOKS_PATH) ? JSON.parse(readFileSync(BOOKS_PATH, 'utf8')) : null;
const bookCovers = books ? JSON.parse(readFileSync(join(ROOT, 'data', 'book-covers.json'), 'utf8')) : {};
const libraryPath = (lang) => (lang === 'en' ? 'studio/library/' : 'es/estudio/biblioteca/');
function libraryPage(lang) {
  const L = books[lang];
  const paths = { en: libraryPath('en'), es: libraryPath('es') };
  const up = upFrom(paths[lang]);
  const all = books.shelves.flatMap((sh) => sh.books);
  const ld = { '@context': 'https://schema.org', '@type': 'ItemList', name: L.h1.join(' '), itemListElement: all.map((b, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'Book', name: b.title, author: b.by, url: `https://openlibrary.org/works/${b.ol}` } })) };
  return head(lang, { title: L.title, description: L.description, paths, image: `${imgBase('papagayo-404', 7)}-1600.webp`, up, jsonld: ld }) + `<div id="top"></div>
${bar(lang, up, paths, 'studio')}
<main class="page">
  <article class="mf lib" aria-labelledby="lib-title">
    <header class="mf__head grid">
      <p class="label mf__label"><a class="ulink" href="${up}${studioPath(lang)}">${UI[lang].nav.studio}</a> ${esc(L.label)}</p>
      <h1 class="display mf__title" id="lib-title"><span>${esc(L.h1[0])}</span><span class="right">${esc(L.h1[1])}</span></h1>
      <p class="h3 mf__intro">${esc(L.intro)}</p>
    </header>
${books.shelves.map((sh, k) => `    <section class="tw__sec grid lib__shelf" aria-labelledby="lib-s${k}">
      <h2 class="label tw__label" id="lib-s${k}">(${pad(k + 1)}) ${esc(sh[lang])}</h2>
      <ol class="lib__books">
${sh.books.map((b) => { const [w, h] = bookCovers[b.id]; const src = `${up}assets/img/books/${b.id}.webp?v=${assetVer(`assets/img/books/${b.id}.webp`)}`; return `        <li class="book">
          <a class="book__cover" href="https://openlibrary.org/works/${b.ol}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true"><img src="${src}" width="${w}" height="${h}" loading="lazy" decoding="async" alt=""></a>
          <h3 class="book__title"><a class="ulink" href="https://openlibrary.org/works/${b.ol}" target="_blank" rel="noopener">${esc(b.title)}</a></h3>
          <p class="label book__by">${esc(b.by)}<span>${esc(b.pub)}</span></p>
          <p class="book__why">${esc(b[lang])}</p>
        </li>`; }).join('\n')}
      </ol>
    </section>
`).join('')}    <p class="note lib__note">${esc(L.covers)}</p>
  </article>
${contact(lang, UI[lang].wa.general, up)}</main>
${footer(lang, up, paths)}${waButton(lang, UI[lang].wa.general)}${end}`;
}

// ---------- /portal/ and /es/portal/: the client sign-in (not connected yet) ----------
// The form sends nothing: its fields have no names and portal.js stops the submit and says so.
// The page is kept out of search (noindex, not in the sitemap).
const PT = {
  en: {
    title: 'Client portal | Studio CAVA', description: 'Sign in to the Studio CAVA client portal.',
    kicker: '(Sign in)', h1: 'Client portal',
    intro: 'Drawings, permits, the schedule, site visit reports and invoices for your project, in one place. Sign in with the email address we have on file.',
    email: 'Email', pw: 'Password', show: 'Show', hide: 'Hide', go: 'Sign in',
    forgot: 'Forgot your password?', link: 'Email me a sign-in link',
    inside: '(Inside)', items: ['Drawings', 'Permits', 'Schedule', 'Site visits', 'Invoices'],
    notYet: '(Not a client yet)', notYetText: 'The portal is for projects in progress with the studio. To start one, talk to us.',
    closed: (mail, waLink) => `The portal is not open yet, so nothing was sent and nothing was stored. For your files, write to ${mail} or ${waLink}.`,
    badEmail: 'Enter the email address we have on file, for example name@domain.com.',
    photo: '(Papagayo 404)',
  },
  es: {
    title: 'Portal de clientes | Studio CAVA', description: 'Ingreso al portal de clientes de Studio CAVA.',
    kicker: '(Ingreso)', h1: 'Portal de clientes',
    intro: 'Planos, permisos, cronograma, reportes de visita y facturas de su proyecto, en un solo lugar. Ingrese con el correo que tenemos registrado.',
    email: 'Correo', pw: 'Contraseña', show: 'Ver', hide: 'Ocultar', go: 'Ingresar',
    forgot: '¿Olvidó su contraseña?', link: 'Enviarme un enlace de acceso',
    inside: '(Adentro)', items: ['Planos', 'Permisos', 'Cronograma', 'Visitas de obra', 'Facturas'],
    notYet: '(Aún no es cliente)', notYetText: 'El portal es para proyectos en curso con el estudio. Para empezar uno, hablemos.',
    closed: (mail, waLink) => `El portal todavía no está abierto, así que no se envió ni se guardó nada. Para sus archivos, escriba a ${mail} o por ${waLink}.`,
    badEmail: 'Escriba el correo que tenemos registrado, por ejemplo nombre@dominio.com.',
    photo: '(Papagayo 404)',
  },
};
function portalPage(lang) {
  const P = PT[lang];
  const paths = { en: portalPath('en'), es: portalPath('es') };
  const up = upFrom(paths[lang]);
  const home = up + UI[lang].dir;
  const mail = `<a class="ulink" href="mailto:${EMAIL}">${EMAIL}</a>`;
  const waLink = `<a class="ulink" href="${wa(UI[lang].wa.general)}" target="_blank" rel="noopener">WhatsApp ${WHATSAPP_SHOWN}</a>`;
  // the portal is the private side of the studio: black, like the menu and the enquiry sheets (site.css, .dark)
  const page = head(lang, { title: P.title, description: P.description, paths, image: `${imgBase('papagayo-404', 2)}-1600.webp`, up, script: 'portal.js' })
    .replace('<head>', '<head>\n<meta name="robots" content="noindex">')
    .replace('<meta name="theme-color" content="#faf8f4">', '<meta name="theme-color" content="#080807">')
    .replace('<body class="sub">', '<body class="sub dark">');
  return page + `<div id="top"></div>
${bar(lang, up, paths, 'portal')}
<main class="page">
  <section class="portal" aria-labelledby="portal-title">
    <figure class="portal__media">
      <picture><source media="(max-width: 767px)" srcset="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7">${picture(up, 'papagayo-404', 2, altOf(lang, projects.find((x) => x.slug === 'papagayo-404'), 2), '50vw', { eager: true })}</picture>
      <figcaption class="label portal__cap">${esc(P.photo)}</figcaption>
    </figure>
    <div class="portal__panel">
      <p class="label">${esc(P.kicker)}</p>
      <h1 class="h3 portal__title" id="portal-title">${esc(P.h1)}</h1>
      <p class="portal__intro">${esc(P.intro)}</p>
      <form class="portal__form" data-portal novalidate onsubmit="return false">
        <label class="portal__field"><span class="label">${esc(P.email)}</span><input class="input" id="portal-email" type="email" autocomplete="username" inputmode="email" spellcheck="false" required></label>
        <label class="portal__field"><span class="label">${esc(P.pw)}</span><span class="portal__pw"><input class="input" id="portal-pw" type="password" autocomplete="current-password" required><button class="label portal__show" type="button" data-portal-show data-show="${esc(P.show)}" data-hide="${esc(P.hide)}" aria-pressed="false" aria-controls="portal-pw">${esc(P.show)}</button></span></label>
        <button class="btn btn--dark portal__go" type="submit">${esc(P.go)} <span class="btn__dot" aria-hidden="true"></span></button>
        <p class="portal__alt"><button class="ulink" type="button" data-portal-link>${esc(P.forgot)}</button><button class="ulink" type="button" data-portal-link>${esc(P.link)}</button></p>
        <p class="portal__status" data-portal-status role="status" aria-live="polite" hidden></p>
        <template data-msg="closed">${P.closed(mail, waLink)}</template>
        <template data-msg="email">${esc(P.badEmail)}</template>
      </form>
      <div class="portal__inside">
        <p class="label">${esc(P.inside)}</p>
        <ul>${P.items.map((it) => `<li>${esc(it)}</li>`).join('')}</ul>
      </div>
      <div class="portal__new">
        <p class="label">${esc(P.notYet)}</p>
        <p>${esc(P.notYetText)}</p>
        <p class="portal__new-acts">${booking ? `<a class="btn btn--light" href="${up}${bookPath(lang)}">${BK[lang].link} <span class="btn__dot" aria-hidden="true"></span></a> ` : ''}<a class="btn btn--light" href="${home}#enquiry">${UI[lang].nav.cta} <span class="btn__dot" aria-hidden="true"></span></a></p>
      </div>
    </div>
  </section>
</main>
${footer(lang, up, paths, { mini: true })}${end}`;
}

// Projects that changed name: the old address forwards to the new page (GitHub Pages has no redirects).
const RENAMED = { 'portland-house': 'rancho-cartagena', 'amacor-house': 'green-city-amacor' };
const forward = (to, rel) => `<!doctype html>\n<html><head><meta charset="utf-8"><meta name="robots" content="noindex"><link rel="canonical" href="${ORIGIN}/${to}"><meta http-equiv="refresh" content="0; url=${rel}"><title>Moved</title></head><body><a href="${rel}">${to}</a></body></html>\n`;

// ---------- /projects/index/ and /es/proyectos/indice/: every project, with a page or without ----------
// data/index.json holds one row per project under a permanent number. A row with a slug takes its name, type and
// areas from data/projects.json, so a sheet and its row never disagree. The page is a plain table in the HTML (read
// by people, crawlers and language models alike, none of which need the script), and the same rows as CSV and JSON
// next to it.
const INDEX_PATH = join(ROOT, 'data', 'index.json');
const pindex = existsSync(INDEX_PATH) ? JSON.parse(readFileSync(INDEX_PATH, 'utf8')) : null;
const idxPath = (lang) => (lang === 'en' ? 'projects/index/' : 'es/proyectos/indice/');
const idxFile = (lang, ext) => (lang === 'en' ? `projects/index.${ext}` : `es/proyectos/indice.${ext}`);
// the filter by stage folds the design phases together; the studies, competitions and master plans never reach a permit
const STAGE_OF = { built: 'built', construction: 'construction', progress: 'progress', permit: 'permit', cd: 'cd', dd: 'design', sd: 'design', design: 'design', concept: 'design', masterplan: 'study', competition: 'study', study: 'study' };
const STAGES = {
  built: { en: 'Built', es: 'Construidos' }, construction: { en: 'Under construction', es: 'En construcción' }, progress: { en: 'In progress', es: 'En proceso' }, permit: { en: 'Permit approved', es: 'Con permiso aprobado' }, cd: { en: 'Construction documents', es: 'Planos constructivos' },
  design: { en: 'Design', es: 'Diseño' }, study: { en: 'Studies', es: 'Estudios' },
};
const IDX_ELSE = { guanacaste: { en: 'Elsewhere in Guanacaste', es: 'Otros lugares de Guanacaste' }, elsewhere: { en: 'Outside Guanacaste', es: 'Fuera de Guanacaste' } };
const yearsOf = ([a, b]) => (b == null || b === a ? String(a) : `${a}-${String(b).slice(2)}`);
const ha = (lang, m2) => (m2 / 10000).toFixed(1).replace('.', lang === 'es' ? ',' : '.');

function idxRows(lang) {
  return pindex.items.map((it) => {
    const p = it.slug ? bySlug.get(it.slug) : null;
    if (it.slug && !p) throw new Error(`data/index.json no. ${it.no}: no project "${it.slug}" in data/projects.json`);
    const T = it.town ? towns.find((t) => t.slug === it.town) : null;
    if (it.town && !T) throw new Error(`data/index.json no. ${it.no}: no town page "${it.town}"`);
    const plan = it.group === 'plan';
    return {
      no: it.no, id: `p-${pad(it.no)}`, slug: it.slug ?? null, group: it.group, status: it.status, stage: STAGE_OF[it.status], years: it.years,
      name: p ? p.name : tr(lang, it, 'name'), type: p ? tr(lang, p, 'type') : tr(lang, it, 'type'),
      place: it.place, region: tr(lang, it, 'region'), country: it.region === 'Portugal' || it.region === 'Italy' ? it.region : /USA/.test(it.region ?? '') ? 'United States' : 'Costa Rica',
      town: T, where: T ? T.slug : it.region === 'Guanacaste' ? 'guanacaste' : 'elsewhere',
      // a master plan is measured by its land: its houses are a program, not a design
      area: plan ? null : (p ? p.builtArea : it.area) ?? null, site: (p ? p.siteArea : it.site) ?? null, plan,
    };
  });
}
const idxSums = (rows) => {
  const ys = rows.flatMap((r) => r.years).filter(Boolean);
  return {
    n: rows.length, m2: rows.reduce((s, r) => s + (r.area ?? 0), 0),
    gte: rows.filter((r) => r.region === 'Guanacaste').length, built: rows.filter((r) => r.status === 'built').length,
    permit: rows.filter((r) => r.status === 'permit').length, plans: rows.filter((r) => r.plan).length,
    planHa: rows.filter((r) => r.plan && r.site).reduce((s, r) => s + r.site, 0), first: Math.min(...ys), last: Math.max(...ys),
    pages: rows.filter((r) => r.slug).length,
  };
};
const idxLoc = (lang, r) => [r.place, r.region].filter(Boolean).join(', ');
const idxArea = (lang, r) => (r.area ? `${group(lang, r.area)} m²` : r.plan && r.site ? `${ha(lang, r.site)} ha` : '');

function projectIndexPage(lang) {
  const en = lang === 'en';
  const paths = { en: idxPath('en'), es: idxPath('es') };
  const up = upFrom(paths[lang]);
  const rows = idxRows(lang);
  const S = idxSums(rows);
  const G = pindex.groups, ST = pindex.statuses;
  const H = en ? {
    title: `Index of ${S.n} projects in Costa Rica | Studio CAVA`,
    description: `Every project by Studio CAVA, formerly AVARQ, since ${S.first}: ${S.n} houses, apartments, hotels, cafés, hangars and master plans, with type, place, built area, year and stage.`,
    label: '(All projects)', h1: ['Project', 'index'],
    intro: `Studio CAVA, formerly AVARQ, has worked on ${S.n} projects since ${S.first}, ${S.gte} of them in Guanacaste.`,
    // the nouns name the rows as they are today: change them with the data
    sub: `${group(lang, S.m2)} m² of houses, apartments, cabins, a small hotel, a bakery and hangars, and ${S.plans === 2 ? 'two' : S.plans} master plans over ${ha(lang, S.planHa)} hectares. Of these, ${S.built} are built${S.permit ? ` and ${S.permit} more have an approved permit` : ''}.`,
    list: '(Every project)', facets: { group: 'Type', stage: 'Stage', where: 'Place' }, all: 'All',
    cols: { no: 'No.', name: 'Project', type: 'Type', loc: 'Location', area: 'Area', year: 'Year', stage: 'Stage' },
    caption: `Index of the ${S.n} projects of Studio CAVA, formerly AVARQ, ${S.first} to ${S.last}`,
    total: `${S.n} projects`, page: 'Page', sortBy: 'Sort by',
    foot: `Areas are gross built areas from each project's permit set or area table; master plans show their land.`,
    data: 'The index as data', withImages: `The ${S.pages} projects with images`,
  } : {
    title: `Índice de ${S.n} proyectos en Costa Rica | Studio CAVA`,
    description: `Todos los proyectos de Studio CAVA, antes AVARQ, desde ${S.first}: ${S.n} casas, apartamentos, hoteles, cafés, hangares y planes maestros, con tipo, lugar, área construida, año y etapa.`,
    label: '(Todos los proyectos)', h1: ['Índice de', 'proyectos'],
    intro: `Studio CAVA, antes AVARQ, ha trabajado en ${S.n} proyectos desde ${S.first}, ${S.gte} de ellos en Guanacaste.`,
    sub: `${group(lang, S.m2)} m² de casas, apartamentos, cabinas, un hotel pequeño, una panadería y hangares, y ${S.plans === 2 ? 'dos' : S.plans} planes maestros sobre ${ha(lang, S.planHa)} hectáreas. De ellos, ${S.built} están construidos${S.permit ? ` y ${S.permit} más tienen el permiso aprobado` : ''}.`,
    list: '(Todos los proyectos)', facets: { group: 'Tipo', stage: 'Etapa', where: 'Lugar' }, all: 'Todos',
    cols: { no: 'N.º', name: 'Proyecto', type: 'Tipo', loc: 'Ubicación', area: 'Área', year: 'Año', stage: 'Etapa' },
    caption: `Índice de los ${S.n} proyectos de Studio CAVA, antes AVARQ, de ${S.first} a ${S.last}`,
    total: `${S.n} proyectos`, page: 'Página', sortBy: 'Ordenar por',
    foot: 'Las áreas son áreas construidas brutas, del juego de permisos o la tabla de áreas de cada proyecto; los planes maestros muestran su terreno.',
    data: 'El índice como datos', withImages: `Los ${S.pages} proyectos con imágenes`,
  };
  const pageOf = (r) => `${up}${projectPath(lang, r.slug)}`;
  // the filters, each value with its count (Kengo Kuma's index does this: the counts are the breadth)
  const count = (k, v) => rows.filter((r) => r[k] === v).length;
  const wheres = [...new Set(rows.filter((r) => r.town).map((r) => r.where))].sort((a, b) => count('where', b) - count('where', a) || a.localeCompare(b));
  const facet = (k, vals) => `        <div class="idx__facet"><h3 class="label idx__fl" id="idx-f-${k}">${H.facets[k]}</h3><div class="idx__pills" role="group" aria-labelledby="idx-f-${k}">
          <button class="idx__pill" type="button" data-f="${k}" data-v="" aria-pressed="true">${H.all} <span class="idx__c">${rows.length}</span></button>
${vals.filter(([v]) => count(k, v)).map(([v, label]) => `          <button class="idx__pill" type="button" data-f="${k}" data-v="${v}" aria-pressed="false">${esc(label)} <span class="idx__c">${count(k, v)}</span></button>`).join('\n')}
        </div></div>`;
  const facets = [
    facet('group', Object.entries(G).map(([v, g]) => [v, g[lang]])),
    facet('stage', Object.entries(STAGES).map(([v, s]) => [v, s[lang]])),
    facet('where', [...wheres.map((v) => [v, towns.find((t) => t.slug === v).name]), ...Object.entries(IDX_ELSE).map(([v, s]) => [v, s[lang]])]),
  ].join('\n');

  const sortTh = (key, label, cls, sort = '') => `<th scope="col" class="${cls}"${sort ? ` aria-sort="${sort}"` : ''}><button class="idx__sort" type="button" data-sort="${key}" aria-label="${H.sortBy} ${label.toLowerCase()}">${label}<span class="idx__arr" aria-hidden="true"></span></button></th>`;
  const tr_ = (r) => {
    // the arrow stays with the last word, so a wrapped name never leaves it alone on a line
    const words = r.name.split(' '), last = words.pop();
    const name = r.slug ? `<a class="ulink idx__go" href="${pageOf(r)}">${esc(words.length ? `${words.join(' ')} ` : '')}<span class="idx__nw">${esc(last)}<span class="idx__arrow" aria-hidden="true">→</span></span></a>` : esc(r.name);
    const loc = esc(idxLoc(lang, r));
    const locCell = r.town ? `<a class="ulink" href="${up}${townPath(lang, r.town.slug)}">${esc(r.place)}</a>${r.region ? `, ${esc(r.region)}` : ''}` : loc;
    return `          <tr id="${r.id}" data-group="${r.group}" data-stage="${r.stage}" data-where="${r.where}" data-no="${r.no}" data-area="${r.area ?? r.site ?? 0}" data-y="${r.years[0]}" data-name="${esc(r.name)}">
            <td class="idx__no"><a href="#${r.id}" aria-label="${H.cols.no} ${r.no}">${pad(r.no)}</a></td>
            <th scope="row" class="idx__name">${name}</th>
            <td class="idx__type">${esc(r.type)}</td>
            <td class="idx__loc">${locCell}</td>
            <td class="idx__area">${r.area ? `${group(lang, r.area)} m²<span class="idx__ft">${group(lang, Math.round((r.area * 10.7639) / 10) * 10)} ft²</span>` : r.plan && r.site ? `${ha(lang, r.site)} ha<span class="idx__ft">${en ? 'land' : 'terreno'}</span>` : ''}</td>
            <td class="idx__year">${yearsOf(r.years)}</td>
            <td class="idx__stage"><span class="idx__dot idx__dot--${r.stage}" aria-hidden="true"></span>${esc(ST[r.status][lang])}</td>
          </tr>`;
  };
  const sorted = [...rows].sort((a, b) => b.no - a.no);

  const url = `${ORIGIN}/${paths[lang]}`;
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage', '@id': url, url, name: H.title.replace(/ \| Studio CAVA$/, ''), description: H.description, inLanguage: lang,
        isPartOf: { '@id': `${ORIGIN}/#website` }, about: { '@id': `${ORIGIN}/#studio` },
        mainEntity: {
          '@type': 'ItemList', name: H.caption, numberOfItems: rows.length, itemListOrder: 'https://schema.org/ItemListOrderAscending',
          itemListElement: rows.map((r) => ({
            '@type': 'ListItem', position: r.no,
            item: {
              '@type': 'CreativeWork', '@id': `${url}#${r.id}`, name: r.name, genre: r.type, url: r.slug ? `${ORIGIN}/${projectPath(lang, r.slug)}` : `${url}#${r.id}`,
              creativeWorkStatus: ST[r.status][lang], dateCreated: String(r.years[0]), creator: { '@id': `${ORIGIN}/#studio` },
              ...(r.place || r.region ? { locationCreated: { '@type': 'Place', name: idxLoc(lang, r), address: { '@type': 'PostalAddress', ...(r.place ? { addressLocality: r.place } : {}), ...(r.region && r.region !== r.country ? { addressRegion: r.region } : {}), addressCountry: r.country } } } : {}),
              ...(r.area ? { additionalProperty: { '@type': 'PropertyValue', name: en ? 'Built area' : 'Área construida', value: r.area, unitCode: 'MTK', unitText: 'm²' } } : {}),
            },
          })),
        },
      },
      {
        '@type': 'Dataset', name: en ? 'Studio CAVA project index' : 'Índice de proyectos de Studio CAVA', description: `${H.intro} ${H.sub}`, url,
        // Google's Dataset rules: the creator must carry its type and name (a bare @id is flagged), and a license is expected
        creator: { '@type': 'Organization', '@id': `${ORIGIN}/#studio`, name: 'Studio CAVA', url: `${ORIGIN}/` },
        license: 'https://creativecommons.org/licenses/by/4.0/',
        spatialCoverage: 'Costa Rica', temporalCoverage: `${S.first}/${S.last}`, inLanguage: lang,
        variableMeasured: Object.values(H.cols).slice(1),
        distribution: [
          { '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: `${ORIGIN}/${idxFile(lang, 'csv')}` },
          { '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: `${ORIGIN}/${idxFile(lang, 'json')}` },
        ],
      },
    ],
  };

  return head(lang, { title: H.title, description: H.description, paths, image: `${imgBase('hangars-b', 1)}-1600.webp`, up, script: 'pindex.js', jsonld: ld }) + `<div id="top"></div>
${bar(lang, up, paths, 'projects')}
<main class="page">
  <article class="mf idx" aria-labelledby="idx-title">
    <header class="mf__head grid">
      <span class="label mf__label">${H.label}</span>
      <h1 class="display mf__title" id="idx-title"><span>${esc(H.h1[0])}</span><span class="right">${esc(H.h1[1])}</span></h1>
      <p class="h3 mf__intro">${esc(H.intro)}</p>
      <p class="large idx__sub">${esc(H.sub)}</p>
    </header>
    <section class="tw__sec grid idx__list" aria-labelledby="idx-list">
      <h2 class="label tw__label" id="idx-list">${H.list}</h2>
      <div class="idx__facets" data-idx-facets>
${facets}
        <p class="idx__shown label" data-idx-shown aria-live="polite"></p>
      </div>
      <div class="idx__wrap">
      <table class="idx__table" data-idx-table>
        <caption class="sr-only">${esc(H.caption)}</caption>
        <thead><tr>${sortTh('no', H.cols.no, 'idx__no', 'descending')}<th scope="col" class="idx__name">${H.cols.name}</th><th scope="col" class="idx__type">${H.cols.type}</th><th scope="col" class="idx__loc">${H.cols.loc}</th>${sortTh('area', H.cols.area, 'idx__area')}${sortTh('y', H.cols.year, 'idx__year')}<th scope="col" class="idx__stage">${H.cols.stage}</th></tr></thead>
        <tbody>
${sorted.map(tr_).join('\n')}
        </tbody>
        <tfoot><tr><td class="idx__no"></td><th scope="row" class="idx__name">${H.total}</th><td class="idx__type"></td><td class="idx__loc"></td><td class="idx__area">${group(lang, S.m2)} m²<span class="idx__ft">${group(lang, Math.round((S.m2 * 10.7639) / 10) * 10)} ft²</span></td><td class="idx__year">${S.first}-${String(S.last).slice(2)}</td><td class="idx__stage"></td></tr></tfoot>
      </table>
      </div>
      <div class="idx__after">
        <p class="note">${esc(H.foot)}</p>
        <p class="label idx__links"><a class="ulink" href="${up}${projectsPath(lang)}">${H.withImages} →</a><span>${H.data}: <a class="ulink" href="${up}${idxFile(lang, 'csv')}" download>CSV</a>, <a class="ulink" href="${up}${idxFile(lang, 'json')}">JSON</a></span></p>
      </div>
    </section>
  </article>
${contact(lang, UI[lang].wa.projects, up)}</main>
${footer(lang, up, paths)}${waButton(lang, UI[lang].wa.projects)}${end}`;
}

// The same rows for anyone who wants the list itself: a spreadsheet, a script, a language model.
function idxData(lang) {
  const ST = pindex.statuses;
  return idxRows(lang).map((r) => ({
    no: r.no, name: r.name, type: r.type, place: r.place ?? '', region: r.region ?? '', country: r.country,
    built_area_m2: r.area ?? '', site_area_m2: r.site ?? '', year_start: r.years[0], year_end: r.years[1] ?? '',
    stage: ST[r.status][lang], url: r.slug ? `${ORIGIN}/${projectPath(lang, r.slug)}` : `${ORIGIN}/${idxPath(lang)}#${r.id}`,
  }));
}
const idxCsv = (lang) => {
  const rows = idxData(lang);
  const cell = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  return [Object.keys(rows[0]).join(','), ...rows.map((r) => Object.values(r).map(cell).join(','))].join('\n') + '\n';
};

// llms.txt (llmstxt.org): a plain map of the site for language models. No study shows they read it yet; it costs nothing.
function llmsTxt() {
  const S = idxSums(idxRows('en'));
  const L = (path, name, note) => `- [${name}](${ORIGIN}/${path})${note ? `: ${note}` : ''}`;
  return `# Studio CAVA

> Architecture and interior design studio in Costa Rica, formerly AVARQ. Houses, rental villas, small hotels, cafés, hangars and master plans, mostly on the Guanacaste coast, from the study of the lot to the permits and the supervision of the works. ${S.n} projects since ${S.first}, ${S.gte} of them in Guanacaste.

Contact: ${EMAIL}, WhatsApp ${WHATSAPP_SHOWN}. Spanish pages live under ${ORIGIN}/es/.

## Projects

${L(idxPath('en'), 'Project index', `all ${S.n} projects with type, place, built area, year and stage`)}
${L(idxFile('en', 'csv'), 'Project index, CSV')}
${L(projectsPath('en'), 'Projects with images')}
${projects.map((p) => L(projectPath('en', p.slug), p.name, `${p.type.toLowerCase()}, ${(p.location ?? '').split(',').slice(0, 2).join(',')}`)).join('\n')}

## Services

${L(servicesPath('en'), 'Services')}
${services.map((s) => L(servicePath('en', s), s.en.name)).join('\n')}

## Specializations

${expressions.flatMap((x) => ['en', 'es'].map((lang) => L(exprPath(lang, x), x.title[lang].replace(/ \| (?:Studio )?CAVA$/, '')))).join('\n')}

## Project cost examples

${scenarios.flatMap((sc) => ['en', 'es'].map((lang) => L(scenarioPath(lang, sc), sc[lang].name))).join('\n')}

## Building in Costa Rica

${L(townsPath('en'), 'Where we work', `${towns.length} towns, each with its climate, permits and costs`)}
${guides.map((g) => L(guidePath('en', g), g.en.title.replace(/ \| Studio CAVA$/, ''))).join('\n')}
${costs ? L(estimatorPath('en'), 'Construction cost estimator') : ''}
${land ? L(landPath('en'), 'Land prices map') : ''}
${permitGuide ? L(permitPath('en'), 'Permit route') : ''}

## Studio

${L(studioPath('en'), 'Studio')}: founded in 2020 by architect Carlos Vinocour with architect Melissa Araya
${L(founderPath('en'), 'Carlos Vinocour, founder')}: ${studio.en.architect.full.bio.slice(0, 4).join(' ')}
${press.length || publications().length ? L(pressPath('en'), 'Press and publications') : ''}
${reviews.length ? L(reviewsPath('en'), 'Client reviews', 'in full, as the clients published them, with links to the originals') : ''}
`.replace(/\n{3,}/g, '\n\n');
}

// mailto links, then an address written as plain text (the printed estimate's footer); scripts and blocks already
// wrapped are left alone
const emailOff = (html) => html
  .replace(/(<!--email_off-->)?(<a\b[^>]*href="mailto:[^"]*"[^>]*>[\s\S]*?<\/a>)/g, (m, done, a) => (done ? m : `<!--email_off-->${a}<!--/email_off-->`))
  .split(/(<!--email_off-->[\s\S]*?<!--\/email_off-->|<script\b[\s\S]*?<\/script>)/)
  .map((part, i) => (i % 2 ? part : part.replace(/(?<=[\s>(])([\w.+-]+@[\w-]+\.[a-z]{2,})(?=[\s<).,])/g, '<!--email_off-->$1<!--/email_off-->')))
  .join('');
const write = (path, html) => {
  // every page carries the floating WhatsApp button, but the client portal (Carlos: it covered the email box;
  // the portal's own footer has WhatsApp)
  const portal = [portalPath('en'), portalPath('es')].some((x) => path.startsWith(x));
  if (path.endsWith('.html') && !portal && !/class="wa["\s]/.test(html) && !html.includes('http-equiv="refresh"')) {
    const lang = /<html lang="es"/.test(html) ? 'es' : 'en';
    html = html.replace('</body>', `${waButton(lang, UI[lang].wa.general)}</body>`);
  }
  // Cloudflare's email obfuscation turns every mailto link into /cdn-cgi/l/email-protection#..., a URL that answers
  // 404 to crawlers that do not run its script, and shows them "[email protected]" instead of the studio's address
  // (the address is public anyway: in the structured data and llms.txt). email_off is Cloudflare's documented opt-out.
  if (path.endsWith('.html')) html = emailOff(html);
  mkdirSync(join(SITE, dirname(path)), { recursive: true });
  writeFileSync(join(SITE, path), html);
};

for (const lang of ['en', 'es']) {
  write(`${projectsPath(lang)}index.html`, indexPage(lang));
  if (pindex) {
    write(`${idxPath(lang)}index.html`, projectIndexPage(lang));
    write(idxFile(lang, "csv"), idxCsv(lang));
    write(idxFile(lang, "json"), JSON.stringify({ name: lang === "en" ? "Studio CAVA project index" : "Índice de proyectos de Studio CAVA", url: `${ORIGIN}/${idxPath(lang)}`, projects: idxData(lang) }, null, 1) + "\n");
  }
  projects.forEach((p, i) => write(`${projectPath(lang, p.slug)}index.html`, projectPage(lang, p, i)));
  write(`${studioPath(lang)}index.html`, studioPage(lang));
  write(`${founderPath(lang)}index.html`, founderPage(lang));
  if (identity) write(`${identityPath(lang)}index.html`, identityPage(lang));
  write(`${townsPath(lang)}index.html`, hubPage(lang));
  towns.forEach((t) => write(`${townPath(lang, t.slug)}index.html`, townPage(lang, t)));
  guides.forEach((g) => write(`${guidePath(lang, g)}index.html`, guidePage(lang, g)));
  if (guides.length) write(`${guidesIndexPath(lang)}index.html`, guidesIndex(lang));
  if (costs) {
    write(`${estimatorPath(lang)}index.html`, estimatorPage(lang));
    towns.forEach((t) => write(`${townCostPath(lang, t.slug)}index.html`, townCostPage(lang, t)));
    scenarios.forEach((sc) => write(`${scenarioPath(lang, sc)}index.html`, scenarioPage(lang, sc)));
  }
  if (land && costs) {
    write(`${landPath(lang)}index.html`, landPage(lang));
    towns.filter((t) => land.towns[t.slug]).forEach((t) => write(`${landTownPath(lang, t.slug)}index.html`, landTownPage(lang, t)));
  }
  if (booking) write(`${bookPath(lang)}index.html`, bookPage(lang));
  write(`${portalPath(lang)}index.html`, portalPage(lang));
  if (books) write(`${libraryPath(lang)}index.html`, libraryPage(lang));
  for (const [from, to] of Object.entries(RENAMED)) write(`${projectPath(lang, from)}index.html`, forward(projectPath(lang, to), `../${to}/`));
  if (permitGuide) write(`${permitPath(lang)}index.html`, permitPage(lang));
  write(`${privacyPath(lang)}index.html`, privacyPage(lang));
  if (reviews.length) write(`${reviewsPath(lang)}index.html`, reviewsPage(lang));
  if (press.length || publications().length) write(`${pressPath(lang)}index.html`, pressPage(lang));
  expressions.forEach((x) => write(`${exprPath(lang, x)}index.html`, expressionPage(lang, x)));
  if (services.length) {
    write(`${servicesPath(lang)}index.html`, servicesIndex(lang));
    services.forEach((x, i) => write(`${servicePath(lang, x)}index.html`, servicePage(lang, x, i)));
  }
}
if (costs) write('assets/data/costs.json', JSON.stringify(costsData()));
write('sitemap.xml', sitemap());
if (pindex) write('llms.txt', llmsTxt());
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);

// ---------- Thematic expressions of the home page (data/expressions.json) ----------
// One design system, several narratives: each page is built from the components the site already has (the project
// head and cover, the home's about block, mosaic, services list, interiors block and closing statement, the contact
// block), from the studio's own data. Projects keep their credits and stage; nothing here is invented.
function expressionPage(lang, x) {
  // The page is the home page itself (the English one, or /es/ as homeEs() makes it), one folder down, with its
  // own head, the hero's opening photo, slides and words, and its own sections between the hero and the map.
  // The hero keeps exactly the home's format: full screen, the navigation over it, the featured-project row.
  const paths = { en: exprPath('en', x), es: exprPath('es', x) };
  const up = upFrom(paths[lang]);                       // from the page back to site/
  const home = lang === 'en' ? '../' : '../';           // from the page to its language's home
  const t = (o) => o[lang];
  const proj = (slug) => projects.find((o) => o.slug === slug);
  const pLink = (slug) => `${up}${projectPath(lang, slug)}`;
  const place = (pr) => shortPlace(lang, pr).split(', ')[0];
  const IDX_STAGES = existsSync(INDEX_PATH) ? JSON.parse(readFileSync(INDEX_PATH, 'utf8')).statuses : {};
  // the stage from the project index where it is finer than the sheet ("Construction documents" rather than "In progress")
  const stage = (pr) => ((r) => (r && IDX_STAGES[r.status] ? IDX_STAGES[r.status][lang] : tr(lang, pr, 'status')))(INDEX_ROWS.find((r) => r.slug === pr.slug));
  const h2 = (a) => `<span>${esc(a[0])}</span> <span class="right">${esc(a[1])}</span>`;
  // a tile's proportion: as set, or the photo's own
  const shown = x.projects.map((o) => ({ ...o, p: proj(o.slug), r: o.r ?? +(sizes[`${o.slug}/${o.image}`][0] / sizes[`${o.slug}/${o.image}`][1]).toFixed(2) }));
  const rows = [shown.slice(0, 2), shown.slice(2)].filter((r) => r.length);
  const tile = (o) => `        <li class="mtile" style="--r: ${o.r}">
          <a class="mtile__link" href="${pLink(o.slug)}">
            ${picture(up, o.slug, o.image, altOf(lang, o.p, o.image), `(min-width: 768px) ${Math.round((o.r / rows.find((r) => r.includes(o)).reduce((a, b) => a + b.r, 0)) * 96)}vw, 92vw`)}
            <span class="mtile__cap label"><span class="mtile__name">${esc(o.p.name)}</span><span class="mtile__meta"><span class="card__meta">${esc(tr(lang, o.p, 'type'))}</span><span aria-hidden="true">, </span><span class="mtile__place">${esc(place(o.p))}</span></span></span>
          </a>
        </li>`;
  const svc = x.services.map((slug) => services.find((o) => o.slug.en === slug)).filter(Boolean);
  const arch = services.find((o) => o.slug.en === (x.aboutService ?? 'architecture'));
  const left = proj(x.detail.left.project), right = proj(x.detail.right.project), ab = proj(x.about.image.project);
  const sections = `  <section class="proj__text grid" id="studio" aria-label="${esc(t(x.kicker))}">
    <p class="label tw__label">${esc(t(x.kicker))}</p>
    <div class="tw__text"><p class="h3">${esc(t(x.lead))}</p></div>
  </section>

  <section class="about" aria-labelledby="xp-about">
    <h2 class="display" id="xp-about">${h2(t(x.about.h2))}</h2>
    <div class="grid about__body">
      <figure class="about__img">${picture(up, ab.slug, x.about.image.image, altOf(lang, ab, x.about.image.image), '(min-width: 768px) 32vw, 75vw')}</figure>
      <div class="about__text">
${t(x.about.text).map((q) => `        <p class="large">${esc(q)}</p>`).join('\n')}
${arch ? `        <a class="btn btn--dark" href="${up}${servicePath(lang, arch)}">${esc(arch[lang].name)} <span class="btn__dot" aria-hidden="true"></span></a>\n` : ''}      </div>
      <span class="label about__label">${esc(t(x.about.label))}</span>
    </div>
  </section>

  <section class="works" aria-labelledby="xp-works">
    <div class="works__head cq">
      <h2 class="display works__title" id="xp-works"><span>${esc(t(x.projectsTitle)[0])}</span> <span class="indent-2">${esc(t(x.projectsTitle)[1])}</span></h2>
      <span class="display works__count" aria-hidden="true">(${pad(shown.length)})</span>
    </div>
    <div class="mosaic">
${rows.map((r) => `      <ol class="mosaic__row">\n${r.map(tile).join('\n')}\n      </ol>`).join('\n')}
    </div>
  </section>
  <section class="svc-home grid" aria-labelledby="xp-list">
    <span class="label svc-home__label" id="xp-list">${esc(t(x.projectsLabel))}</span>
    <ol class="svc-home__list">
${shown.map((o, i) => `      <li><a class="svc-home__row" href="${pLink(o.slug)}"><span class="label">(${pad(i + 1)})</span><span class="svc-home__name">${esc(o.p.name)}</span><span class="svc-home__card">${esc(o[lang])}</span><span class="svc-home__meta label">${esc(place(o.p))} · ${esc(stage(o.p))}${o.p.year ? ` · ${o.p.year}` : ''}</span><span class="svc-home__go" aria-hidden="true">→</span></a></li>`).join('\n')}
    </ol>
  </section>

  <section class="interiors grid" aria-labelledby="xp-detail">
    <span class="label interiors__label" id="xp-detail">${esc(t(x.detail.label))}</span>
    <div class="interiors__left">
      <a class="work__media interiors__media" href="${pLink(left.slug)}">${picture(up, left.slug, x.detail.left.image, altOf(lang, left, x.detail.left.image), '(min-width: 768px) 40vw, 92vw')}</a>
      <p class="large">${esc(t(x.detail.text))}</p>
      <p class="label interiors__sig"><a class="ulink" href="${pLink(left.slug)}">${esc(left.name)}</a><br>${esc(place(left))}</p>
    </div>
    <figure class="work interiors__right">
      <a class="work__media" href="${pLink(right.slug)}">${picture(up, right.slug, x.detail.right.image, altOf(lang, right, x.detail.right.image), '(min-width: 768px) 40vw, 92vw')}</a>
      <figcaption class="work__cap label"><span>${esc(t(x.detail.right.caption))}</span><a class="ulink" href="${pLink(right.slug)}">${esc(right.name)}</a></figcaption>
    </figure>
  </section>

  <section class="svc-home grid" aria-labelledby="xp-svc">
    <span class="label svc-home__label" id="xp-svc">${esc(t(x.servicesLabel))}</span>
    <ol class="svc-home__list">
${svc.map((o, i) => `      <li><a class="svc-home__row" href="${up}${servicePath(lang, o)}"><span class="label">(${pad(i + 1)})</span><span class="svc-home__name">${esc(o[lang].name)}</span><span class="svc-home__card">${esc(o[lang].card)}</span><span class="svc-home__go" aria-hidden="true">→</span></a></li>`).join('\n')}
    </ol>
  </section>

  <nav class="tw__sec grid" aria-labelledby="xp-towns">
    <h2 class="label tw__label" id="xp-towns">${esc(t(x.townsLabel))}</h2>
    <ul class="tw__aside guide__links">
${x.towns.map((slug) => towns.find((o) => o.slug === slug)).filter(Boolean).map((o) => `      <li><a class="ulink" href="${up}${townPath(lang, o.slug)}">${TT[lang].kicker} ${esc(townArea(lang, o))} →</a></li>`).join('\n')}
${x.scenarios.map((slug) => scenarios.find((o) => o.slug.en === slug)).filter(Boolean).map((sc) => `      <li><a class="ulink" href="${up}${scenarioPath(lang, sc)}">${lang === 'en' ? 'What it costs to build' : 'Cuánto cuesta construir'}: ${esc(sc[lang].name.charAt(0).toLowerCase() + sc[lang].name.slice(1))} →</a></li>`).join('\n')}
${(x.links ?? []).map((l) => `      <li><a class="ulink" href="${up}${l.href[lang]}">${esc(l[lang])} →</a></li>`).join('\n')}
      <li><a class="ulink" href="${up}${townsPath(lang)}">${lang === 'en' ? 'Every town where we work' : 'Todos los pueblos donde trabajamos'} →</a></li>
    </ul>
  </nav>

  <section class="cta cq" aria-labelledby="xp-cta">
    <h2 class="display" id="xp-cta">${h2(t(x.cta.h2))}</h2>
    <div class="center">
      <a class="btn btn--dark" href="${up}${booking ? bookPath(lang) : `${UI[lang].dir}#contact`}">${esc(t(x.cta.button))} <span class="btn__dot" aria-hidden="true"></span></a>
    </div>
  </section>
`;
  // the hero's slides: this expression's own list, starting with its opening photo (assets/js/hero.<key>.<lang>.js)
  const heroJs = `assets/js/hero.${x.key}.${lang}.js`;
  const heroSrc = rendersJs(lang, up, x.hero, home);
  write(heroJs, heroSrc);
  const [fSlug, fN] = x.hero[0].split('/');
  const first = proj(fSlug);
  const [fw, fh] = sizes[x.hero[0]];
  const fb = up + imgBase(fSlug, fN), fv = `?v=${imgVer(x.hero[0])}`;
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': `${ORIGIN}/${paths[lang]}`, url: `${ORIGIN}/${paths[lang]}`, name: t(x.title), description: t(x.description), inLanguage: UI[lang].lang,
        isPartOf: { '@id': `${ORIGIN}/#website` }, about: { '@id': `${ORIGIN}/#studio` },
        mainEntity: { '@type': 'ItemList', itemListElement: shown.map((o, i) => ({ '@type': 'ListItem', position: i + 1, url: `${ORIGIN}/${projectPath(lang, o.slug)}`, name: o.p.name })) } },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Studio CAVA', item: `${ORIGIN}/${UI[lang].dir}` },
        { '@type': 'ListItem', position: 2, name: t(x.title).replace(/ \| .*$/, ''), item: `${ORIGIN}/${paths[lang]}` } ] },
    ],
  };
  // the English home brought up to date first (homeCounts writes its generated blocks), so one build is enough
  if (lang === 'en') homeCounts();
  let html = lang === 'en' ? readFileSync(join(SITE, 'index.html'), 'utf8') : homeEs();
  // one folder further down: every relative address takes one more ../
  const down = (u) => (!u || /^(https?:|mailto:|tel:|data:|#|\/)/.test(u) ? u : `../${u}`);
  html = html.replace(/\s(href|src|srcset|imagesrcset|poster|data-webm|data-mp4|data-webm-p|data-mp4-p)="([^"]*)"/g, (m, attr, val) => {
    const v = /srcset$/.test(attr) ? val.split(',').map((part) => { const [u, ...rest] = part.trim().split(/\s+/); return [down(u), ...rest].join(' '); }).join(', ') : down(val);
    return ` ${attr}="${v}"`;
  });
  const swap = (re, to) => { if (!re.test(html)) throw new Error(`expressionPage(${x.key}, ${lang}): no match for ${re}`); html = html.replace(re, to); };
  // head: this page's title, description, canonical, languages, sharing card and structured data
  swap(/<title>[^<]*<\/title>/, `<title>${esc(t(x.title))}</title>`);
  swap(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(t(x.description))}">`);
  swap(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${ORIGIN}/${paths[lang]}">`);
  swap(/<link rel="alternate" hreflang="en" href="[^"]*">/, `<link rel="alternate" hreflang="en" href="${ORIGIN}/${paths.en}">`);
  swap(/<link rel="alternate" hreflang="es" href="[^"]*">/, `<link rel="alternate" hreflang="es" href="${ORIGIN}/${paths.es}">`);
  swap(/<link rel="alternate" hreflang="x-default" href="[^"]*">/, `<link rel="alternate" hreflang="x-default" href="${ORIGIN}/${paths.en}">`);
  swap(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(t(x.title))}">`);
  swap(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(t(x.description))}">`);
  swap(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${ORIGIN}/${paths[lang]}">`);
  swap(/<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${ORIGIN}/${imgBase(fSlug, fN)}-1600.webp">`);
  swap(/<!-- ld -->[\s\S]*?<!-- \/ld -->/, `<!-- ld --><script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script><!-- /ld -->`);
  // the hero opens on this expression's photo, without the sea (the sea is the home's own opening)
  swap(/if\(!\(navigator\.connection&&navigator\.connection\.saveData\)\)d\.classList\.add\('sea'\);/, '');
  swap(/\s*<!-- The sea from above[\s\S]*?-->\n\s*<video class="hero__video"[\s\S]*?<\/video>/, '');
  swap(/<link rel="preload" as="image" href="[^"]*" imagesrcset="[^"]*" imagesizes="100vw">/, `<link rel="preload" as="image" href="${fb}-1600.webp${fv}" imagesrcset="${fb}-800.webp${fv} 800w, ${fb}-1600.webp${fv} 1600w" imagesizes="100vw">`);
  swap(/<img class="hero__img"[^>]*>/, `<img class="hero__img" src="${fb}-1600.webp${fv}" srcset="${fb}-800.webp${fv} 800w, ${fb}-1600.webp${fv} 1600w" sizes="100vw" width="${fw}" height="${fh}" alt="${esc(altOf(lang, first, Number(fN)))}" fetchpriority="high">`);
  swap(/<span data-hero-name>[^<]*<\/span>/, `<span data-hero-name>${esc(first.name)}</span>`);
  swap(/<span class="hero__place" data-hero-place>[^<]*<\/span>/, `<span class="hero__place" data-hero-place>${esc(place(first))}</span>`);
  swap(/(<a class="ulink hero__view" href=")[^"]*(" data-hero-link>)/, `$1${pLink(fSlug)}$2`);
  swap(/<h1 class="hero__title">[^<]*<\/h1>/, `<h1 class="hero__title">${esc(t(x.h1).join(' '))}</h1>`);
  swap(/<script defer src="[^"]*assets\/js\/renders(\.es)?\.js\?v=[0-9a-f]+"><\/script>/, `<script defer src="${up}${heroJs}?v=${md5(heroSrc)}"></script>`);
  // the brand goes home; the language switch goes to this page in the other language
  swap(/<a class="nav__brand" href="#top">/, `<a class="nav__brand" href="${home}">`);
  const other = lang === 'en' ? 'es' : 'en';
  html = html.replace(new RegExp(`href="[^"]*" hreflang="${other}"`, 'g'), `href="${up}${paths[other]}" hreflang="${other}"`);
  // the home's own sections stay as they are (the services, the process, the closing statement, the map of Costa
  // Rica); this expression's sections take the place of the home's studio text, featured works and interiors
  const cut = (from, to) => sections.slice(sections.indexOf(from), to ? sections.indexOf(to) : undefined);
  const intro = cut('  <section class="proj__text', '  <section class="works"');
  const works = cut('  <section class="works"', '  <section class="interiors');
  const detail = cut('  <section class="interiors', '  <section class="svc-home grid" aria-labelledby="xp-svc">') + cut('  <nav class="tw__sec grid" aria-labelledby="xp-towns">', '  <section class="cta');
  // the review the page names, where the home has its own; a page without one has none
  const rv = x.review && reviews.find((o) => o.id === x.review.id);
  html = html.replace(/  <!-- review -->[\s\S]*?<!-- \/review -->\n\n/, () => (rv ? `  ${homeReview(lang, up, undefined, rv, x.review.excerpt, x.review.image ? `${rv.project}/${x.review.image}` : rv.image)}\n\n` : ''));
  swap(/<main class="page">/, `<main class="page xp" data-expression="${x.key}">`);
  swap(/  <section class="about"[\s\S]*?<\/section>\n/, intro);
  swap(/  <section class="works"[\s\S]*?<\/section>\n/, works);
  swap(/  <section class="interiors[\s\S]*?<\/section>\n/, detail);
  // the closing statement keeps its words; its button carries this expression's call to action
  swap(/(<section class="cta[\s\S]*?<button class="btn btn--dark" type="button" data-open="enquiry">)[^<]*/, `$1${esc(t(x.cta.button))} `);
  return html;
}

// ---------- 404.html: served for any missing path, so its links start at the root ----------
// Without it Cloudflare Pages would answer every unknown address with the home page (and a 200).
{
  const paths = { en: '', es: 'es/' };
  const page = head('en', { title: 'Page not found | Studio CAVA', description: 'This page does not exist.', paths, image: `${imgBase('casa-alcaravan', 1)}-1600.webp`, up: '/' }).replace('<head>', '<head>\n<meta name="robots" content="noindex">') + `<div id="top"></div>
${bar('en', '/', paths, '')}
<main class="page">
  <article class="mf" aria-labelledby="nf-title">
    <header class="mf__head grid">
      <p class="label mf__label">(404)</p>
      <h1 class="display mf__title" id="nf-title"><span>Page not</span><span class="right">found</span></h1>
      <p class="h3 mf__intro">This address does not exist, or it moved. Esta dirección no existe, o cambió de lugar.</p>
    </header>
    <nav class="tw__sec grid" aria-labelledby="nf-links">
      <h2 class="label tw__label" id="nf-links">(Studio CAVA)</h2>
      <ul class="tw__aside guide__links">
        <li><a class="ulink" href="/">Home →</a></li>
        <li><a class="ulink" href="/${projectsPath('en')}">Projects →</a></li>
        <li><a class="ulink" href="/${servicesPath('en')}">Services →</a></li>
        <li><a class="ulink" href="/${estimatorPath('en')}">${ET.en.name} →</a></li>
        <li><a class="ulink" href="/es/">Inicio en español →</a></li>
      </ul>
    </nav>
  </article>
</main>
${footer('en', '/', paths)}${end}`;
  write('404.html', page);
}

// ---------- _headers: how long Cloudflare Pages lets browsers keep each kind of file ----------
// Project images carry ?v=<hash> in every reference, so they can be kept for good; the rest changes in place.
write('_headers', `/assets/img/projects/*
  Cache-Control: public, max-age=31536000, immutable
/assets/video/*
  Cache-Control: public, max-age=31536000, immutable
/assets/img/places/*
  Cache-Control: public, max-age=604800
/assets/data/*
  Cache-Control: public, max-age=86400
/assets/css/*
  Cache-Control: public, max-age=600
/assets/js/*
  Cache-Control: public, max-age=600
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
`);
write('es/index.html', homeEs());
write('assets/js/renders.js', rendersJs('en', ''));
// the 3D sun path (site/assets/js/sun3d.js) runs the same solar maths as the build
write('assets/js/sun.mjs', readFileSync(join(ROOT, 'scripts', 'sun.mjs'), 'utf8'));
write('assets/js/permit-route.mjs', readFileSync(join(ROOT, 'scripts', 'permit-route.mjs'), 'utf8'));
write('assets/js/glossary.mjs', readFileSync(join(ROOT, 'scripts', 'glossary.mjs'), 'utf8'));
write('assets/js/renders.es.js', rendersJs('es', '../'));
console.log(`built ${towns.length} town pages and /architects/, /studio/, /projects/ and ${projects.length} project pages in each language, ${projects.reduce((n, p) => n + p.images.length, 0)} images; /es/ home`);
