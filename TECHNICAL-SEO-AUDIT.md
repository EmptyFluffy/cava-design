# Technical SEO & AI crawlability audit: cava.design

## About this audit

| | |
|---|---|
| Date | 2026-12-06 |
| Branch | `technical-seo-audit`, not committed and not deployed |
| Production checked | https://cava.design, serving commit `c57e9c1c` on Cloudflare Pages, project `cava-design` |
| Status | The corrections below are in the working tree, waiting for review. Production does not have them yet. |

**How the evidence was gathered**
- **Production:** real GET requests with curl. All 232 sitemap URLs were fetched, and 14 key paths were fetched with five user agents.
- **Local build:** the generated HTML in `site/` was parsed with a script that reads only real `<a href>` anchors. It does not execute JavaScript and does not treat buttons as links.

**Two limits on what could be checked**
- **No Cloudflare account access.** The WAF, Bot Management, AI Crawl Control policies, rate limiting and redirect or caching rules could not be read. Anything about them below is inferred from response headers.
- **No request logs.** The Cloudflare figures in the brief (550 OAI-SearchBot requests, 10 HTTP 404 responses, 16 paths) are aggregates. Without the logs, **the exact URLs behind the 10 404 responses cannot be established**. Section 8 lists the verified 404 sources that could explain them.

**How to read the findings**
- **Verified:** reproduced with a request or found in the generated HTML.
- **Hypothesis:** an explanation of search-engine or AI-crawler behaviour that the evidence is consistent with but cannot prove. OpenAI's crawl prioritisation is not observable from outside.

## 1. Executive summary

Overall, project pages are technically discoverable:
- every project page returns 200 in production;
- every one is in the sitemap and has its own canonical;
- every one is reachable through plain HTML links within 2 clicks of the home page (3 for some Spanish pages, counted from `/`);
- every one carries its title, description and structured data in the initial HTML.

None depends on JavaScript for links or content. The approved SEO metadata is live exactly as specified on all 126 approved routes.

Simulated crawler user agents (OAI-SearchBot, ChatGPT-User, Googlebot, Bingbot) get the same status, size and content as a browser, with no challenge.

**Defects found and fixed in code (not yet deployed)**
1. **High: Cloudflare email obfuscation.** It rewrites every studio email link on 234 of the 239 pages into `/cdn-cgi/l/email-protection#…`, a URL that returns **404** to clients that do not run Cloudflare's script. The same clients see "[email protected]" instead of `hola@cava.design`. This is the most likely recurring source of crawler 404s (hypothesis: the logs are not available).
2. **Medium: 18 broken internal links.** The cost pages of 9 towns, in each language, link to a land-price page that does not exist; production returns 404 for them.
3. **Low: two missing contextual links.** The permits guides did not link to the permit service, and the land-price tool did not link to the lot-study service. One link was added to each existing "Related"/"More" list.

**The largest remaining gap is editorial, not technical (High).** Project pages carry 100 to 200 words of text in `<main>`, mostly the technical sheet. The pages OAI-SearchBot fetches most carry far more: 1,279 words on the land-price tool, 2,161 on the town directory and 2,261 on the permits guide. Only 2 of the 14 projects have descriptive text (Papagayo 404, La Perla).

The hypothesis: AI search fetches and cites the tools and guides more because they answer questions with substantial, extractable text, while the project pages are mostly images with captions. This cannot be fixed with code without inventing facts. An editorial inventory is in section 11.

## 2. Verified technical issues

| # | Severity | Issue | Status |
|---|---|---|---|
| 1 | High | Cloudflare Email Address Obfuscation creates a 404 link and hides the contact email from non-JavaScript clients on 234 pages | Fixed in code with Cloudflare's documented `<!--email_off-->` opt-out; takes effect on deploy |
| 2 | Medium | 18 internal links to land-price pages that do not exist (9 towns × 2 languages) | Fixed in code |
| 3 | High (editorial) | 12 of 14 project pages have no descriptive text; 100 to 200 words in `<main>` | Needs editorial input (section 11) |
| 4 | Medium | Three projects with very few incoming links: Military Museum (4), Lean & Green (4), Hangars B (15) | Recommendation (section 12) |
| 5 | Low | Permits guides and the land-price tool did not link to the matching service | Fixed in code: one link each |
| 6 | Low | `/projects/index/`, the 42-project table with CSV and JSON, has only 2 incoming links | Recommendation |
| 7 | Low | Old project URLs (`amacor-house`, `portland-house`) answer 200 with a meta refresh and `noindex`, instead of a 301 | Recommendation (`_redirects`) |
| 8 | Low | The sitemap has no `<lastmod>` | Recommendation: add it only from real change dates, never artificial ones |
| 9 | Info | `/404.html` declares the home page as its canonical | Harmless (the page is noindex); could be removed |

**Not defects:**
- No metadata is generated client-side. `assets/js/titles.js` only sets the visual offset of two-line display headings, and no script touches `document.title` or meta tags.
- No robots directive blocks any public page.
- All redirects are a single hop.
- The client portal stays `noindex` and out of the sitemap.

## 3. Evidence

### 3.1 Cloudflare email obfuscation and the 404 it creates (Verified)

What production serves on `/projects/kauhane-house/`:

```html
<a class="btn btn--light reach__mail" href="/cdn-cgi/l/email-protection#f39b9c9f…"><span class="__cf_email__" data-cfemail="b9d1d6…">[email&#160;protected]</span> …</a>
<div><dt>E:</dt><dd><a class="ulink" href="/cdn-cgi/l/email-protection#c3abac…"><span class="__cf_email__" …>[email&#160;protected]</span></a></dd></div>
```

What the repository builds for the same lines:

```html
<a class="btn btn--light reach__mail" href="mailto:hola@cava.design">hola@cava.design …</a>
```

**Following that link returns 404:**

```
$ curl -s -o /dev/null -w '%{http_code}' https://cava.design/cdn-cgi/l/email-protection
404
```

**Scope:**
- 234 of the 239 generated pages contain a `mailto:` link, so every one of them gets the rewritten URL.
- The home page has 4 such links and every other page 3: contact block, footer and careers.
- The printed estimate on the 64 cost pages also writes the address as plain text, which Cloudflare rewrites the same way.

**Side effect:** the rewritten HTML differs on every request, so the same page returned different MD5 hashes even with the same user agent (section 3.3). The only differing lines were these email links.

### 3.2 Broken land-price links (Verified)

**Where in the build:** `scripts/build.mjs` linked every town cost page to `landTownPath(t)` whenever land data existed (`${land ? …}`). Land pages exist for only 18 of the 27 towns. The other two places that build this link already checked `land?.towns[t.slug]`.

```
BROKEN /tools/land-prices/ojochal/   <- /tools/cost-estimator/ojochal/
… ojochal, monteverde, san-ramon, manuel-antonio, puerto-jimenez, grecia, montezuma, potrero, la-fortuna (EN and ES)
$ curl -s -o /dev/null -w '%{http_code}' https://cava.design/tools/land-prices/ojochal/
404
$ curl -s -o /dev/null -w '%{http_code}' https://cava.design/es/herramientas/precios-de-terrenos/grecia/
404
```

### 3.3 Responses by user agent (Verified locally, not crawler-verified)

This only shows how Cloudflare answers these user-agent strings from this machine. It does not show what OpenAI's or Google's real crawlers receive from their own verified IP ranges. Cloudflare's report that OAI-SearchBot got 540 of 550 requests answered successfully is the only evidence about the real crawler.

| Path | Browser | OAI-SearchBot | ChatGPT-User | Googlebot | Bingbot |
|---|---|---|---|---|---|
| / | 200 47224B | 200 47224B | 200 47224B | 200 47224B | 200 47224B |
| /es/ | 200 48404B | 200 48404B | 200 48404B | 200 48404B | 200 48404B |
| /projects/ | 200 22804B | 200 22804B | 200 22804B | 200 22804B | 200 22804B |
| /projects/index/ | 200 75385B | 200 75385B | 200 75385B | 200 75385B | 200 75385B |
| /projects/kauhane-house/ | 200 35034B | 200 35034B | 200 35034B | 200 35034B | 200 35034B |
| /projects/papagayo-404/ | 200 32065B | 200 32065B | 200 32065B | 200 32065B | 200 32065B |
| /projects/rancho-cartagena/ | 200 20125B | 200 20125B | 200 20125B | 200 20125B | 200 20125B |
| /es/proyectos/casa-alcaravan/ | 200 21286B | 200 21286B | 200 21286B | 200 21286B | 200 21286B |
| /tools/land-prices/ | 200 34973B | 200 34973B | 200 34973B | 200 34973B | 200 34973B |
| /guides/building-permits/ | 200 41077B | 200 41077B | 200 41077B | 200 41077B | 200 41077B |
| /architects/ | 200 70976B | 200 70976B | 200 70976B | 200 70976B | 200 70976B |
| /robots.txt | 200 65B | 200 65B | 200 65B | 200 65B | 200 65B |
| /sitemap.xml | 200 113189B | 200 113189B | 200 113189B | 200 113189B | 200 113189B |
| /llms.txt | 200 3206B | 200 3206B | 200 3206B | 200 3206B | 200 3206B |

**Results:**
- Every response was 200, and each path had the same size under all five user agents.
- No response had a `cf-mitigated` header and none showed a challenge page. `robots.txt`, `sitemap.xml` and `llms.txt` were byte-identical across user agents.
- `robots.txt` is 65 bytes, identical to the repository, so no Cloudflare managed robots rules are injected.

**Headers on HTML pages:**
```
content-type: text/html; charset=utf-8
cache-control: public, max-age=0, must-revalidate
cf-cache-status: DYNAMIC
```

## 4. Frequently crawled pages and project pages compared

"Words in `<main>`" counts visible text inside `<main>`, without scripts. Image alt text is not included. Everything is in the initial HTML, all pages are static, no JavaScript is needed for content or links, and every page is in the sitemap with a self-canonical.

| Page | Status | HTML size | Words in `<main>` | h2 / h3 | Images | Structured data | Inbound pages | Clicks from home |
|---|---|---|---|---|---|---|---|---|
| `/` | 200 | 46.8 kB | 553 | 3 / 0 | 22 | ProfessionalService, WebSite | 118 | 0 |
| `/tools/land-prices/` | 200 | 34.7 kB | 1,279 | 3 / 0 | 1 | Dataset | 117 | 1 |
| `/guides/building-permits/` | 200 | 40.8 kB | 2,261 | 11 / 17 | 1 | Article, BreadcrumbList, FAQPage | 68 | 2 |
| `/architects/` | 200 | 70.6 kB | 2,161 | 11 / 0 | 45 | none | 117 | 1 |
| `/projects/kauhane-house/` | 200 | 34.6 kB | 160 | 3 / 0 | 33 | BreadcrumbList, CreativeWork | 51 | 1 |
| `/projects/papagayo-404/` | 200 | 31.6 kB | 400 | 4 / 0 | 21 | BreadcrumbList, CreativeWork | 67 | 1 |
| `/projects/rancho-cartagena/` | 200 | 19.7 kB | 163 | 2 / 0 | 8 | BreadcrumbList, CreativeWork | 70 | 1 |
| `/projects/casa-alcaravan/` | 200 | 20.4 kB | 103 | 2 / 0 | 11 | BreadcrumbList, CreativeWork | 52 | 1 |

All other projects are in section 5.

**Conclusion, with evidence:** the most-crawled tools and guides have no technical advantage over project pages.
- **Same technical footing:** they share the status, rendering (static HTML), caching, content type, canonical and sitemap treatment, and a comparable click depth. Kauhane House is 1 click from home, the same as the land-price tool.
- **Links are comparable:** tools and guides have more inbound links because they sit in the sitewide footer. Project pages still receive 45 to 70 inbound links each, except the three named in section 6.
- **The measurable difference is content:** 8 to 22 times more text, organised under h2 and h3 headings, plus FAQ and Article structured data.

The hypothesis is that this, not crawlability, is why the land-price tool and the permits guide are fetched and cited more. The ChatGPT-User report showing four visits to Kauhane House is consistent with project pages being reachable when a conversation leads there.

## 5. Complete project route inventory

Production: 14 project pages in each language, all 200, all in the sitemap, all self-canonical, all with metadata, the technical sheet and image alt text in the initial HTML, and none with a robots directive. All are linked from the portfolio (`/projects/`) and the project index (`/projects/index/`).

Clicks are counted from the English home `/`. Counted from `/es/`, each Spanish page is one click less.

| Route | Live | Sitemap | Canonical | Clicks from home | Inbound pages | Home | Portfolio | Index | Town pages | Service pages | Words in `<main>` |
|---|---|---|---|---|---|---|---|---|---|---|---|
| /projects/rancho-cartagena/ | 200 | yes | self | 1 | 70 | yes | yes | yes | 14 | 1 | 163 |
| /projects/papagayo-404/ | 200 | yes | self | 1 | 67 | yes | yes | yes | 11 | 4 | 400 |
| /projects/casa-alcaravan/ | 200 | yes | self | 1 | 52 | yes | yes | yes | 1 | 5 | 103 |
| /projects/hangars-b/ | 200 | yes | self | 2 | 15 | no | yes | yes | 5 | 1 | 100 |
| /projects/tragaluz-retreat/ | 200 | yes | self | 2 | 64 | no | yes | yes | 11 | 4 | 193 |
| /projects/kauhane-house/ | 200 | yes | self | 1 | 51 | yes | yes | yes | 2 | 2 | 160 |
| /projects/negra-mixed-use/ | 200 | yes | self | 1 | 58 | yes | yes | yes | 11 | 0 | 110 |
| /projects/s3-houses/ | 200 | yes | self | 2 | 56 | no | yes | yes | 5 | 2 | 149 |
| /projects/tree-house/ | 200 | yes | self | 2 | 47 | no | yes | yes | 1 | 0 | 102 |
| /projects/green-city-amacor/ | 200 | yes | self | 1 | 65 | yes | yes | yes | 16 | 0 | 105 |
| /projects/dawn-patrol-bakery/ | 200 | yes | self | 1 | 45 | yes | yes | yes | 1 | 1 | 130 |
| /projects/la-perla/ | 200 | yes | self | 2 | 49 | no | yes | yes | 3 | 1 | 448 |
| /projects/military-museum/ | 200 | yes | self | 2 | 4 | no | yes | yes | 0 | 0 | 155 |
| /projects/lean-and-green/ | 200 | yes | self | 2 | 4 | no | yes | yes | 0 | 0 | 103 |
| /es/proyectos/rancho-cartagena/ | 200 | yes | self | 2 | 70 | yes | yes | yes | 14 | 1 | 159 |
| /es/proyectos/papagayo-404/ | 200 | yes | self | 2 | 67 | yes | yes | yes | 11 | 4 | 403 |
| /es/proyectos/casa-alcaravan/ | 200 | yes | self | 2 | 52 | yes | yes | yes | 1 | 5 | 98 |
| /es/proyectos/hangars-b/ | 200 | yes | self | 3 | 15 | no | yes | yes | 5 | 1 | 95 |
| /es/proyectos/tragaluz-retreat/ | 200 | yes | self | 3 | 64 | no | yes | yes | 11 | 4 | 194 |
| /es/proyectos/kauhane-house/ | 200 | yes | self | 2 | 51 | yes | yes | yes | 2 | 2 | 158 |
| /es/proyectos/negra-mixed-use/ | 200 | yes | self | 2 | 58 | yes | yes | yes | 11 | 0 | 106 |
| /es/proyectos/s3-houses/ | 200 | yes | self | 3 | 56 | no | yes | yes | 5 | 2 | 145 |
| /es/proyectos/tree-house/ | 200 | yes | self | 3 | 47 | no | yes | yes | 1 | 0 | 99 |
| /es/proyectos/green-city-amacor/ | 200 | yes | self | 2 | 65 | yes | yes | yes | 16 | 0 | 100 |
| /es/proyectos/dawn-patrol-bakery/ | 200 | yes | self | 2 | 45 | yes | yes | yes | 1 | 1 | 126 |
| /es/proyectos/la-perla/ | 200 | yes | self | 3 | 49 | no | yes | yes | 3 | 1 | 460 |
| /es/proyectos/military-museum/ | 200 | yes | self | 3 | 4 | no | yes | yes | 0 | 0 | 152 |
| /es/proyectos/lean-and-green/ | 200 | yes | self | 3 | 4 | no | yes | yes | 0 | 0 | 99 |

**Other project routes**
- `/projects/amacor-house/` and `/es/proyectos/amacor-house/`: meta refresh to Green City, Amacor, `noindex`, canonical to the new URL.
- `/projects/portland-house/` and `/es/proyectos/portland-house/`: the same, to Rancho Cartagena.

These four are the only pages no other page links to, which is intended.

**Projects without their own page:** the 28 other projects of the 42 in `data/index.json` have no page. They appear only as rows on `/projects/index/`, by design.

**Redirects and trailing slashes (Verified, all a single hop)**

| Request | Response |
|---|---|
| `/projects/kauhane-house` | 308 to `/projects/kauhane-house/` |
| `/projects/kauhane-house/index.html` | 308 to `/projects/kauhane-house/` |
| `/es` | 308 to `/es/` |
| `/index.html` | 308 to `/` |
| `http://cava.design/` | 301 to `https://cava.design/` |
| `https://www.cava.design/…` | 301 to `https://cava.design/…` |

Every internal link in the build uses the trailing-slash form, so there are no internal links to redirecting URLs.

## 6. Internal linking and crawl depth

The graph was built from every `<a href>` on the 239 generated pages.

**Before the fixes:**
- 18 broken internal links (section 3.2).
- No unintended orphans: the only pages without incoming links are the four redirect stubs and `/404.html`.
- Every public page is reachable from `/`.

**After the fixes:** 0 broken links.

**Project depth:** 7 projects are linked directly from the home page (depth 1). The other 7 are at depth 2, through the portfolio, the index and the town pages: Hangars B, Tragaluz Retreat, S3 Houses, Tree House, La Perla, Military Museum and Lean & Green.

**Weakest projects by incoming links:**
- **Military Museum and Lean & Green: 4 each.** They are outside Costa Rica, so no town page lists them (`work[]` takes the 3 nearest projects with real pins).
- **Hangars B: 15.** It left the home page featured works in commit 17e8c4ea.

**Contextual links that already exist (Verified)**
- Each town page links to its 3 nearest projects, and each project page links back to its nearest town page.
- The service pages link to 3 projects each:
  - Architecture: Casa Alcaraván, Papagayo 404, Rancho Cartagena.
  - Master planning: La Perla, S3 Houses, Tragaluz.
  - Interiors: Casa Alcaraván, Dawn Patrol, Tragaluz.
  - Sustainable design: Casa Alcaraván, Kauhane, Tragaluz.
- The town cost pages and town land pages link to the lot-study service, and the permit route tool links to the permit service.

**Contextual links missing before this pass:**
- The permits guide and the gated-communities guide did not link to the permit service.
- The land-price tool did not link to the lot-study service.
- The cost estimator index does not link to the architecture service (left as a recommendation).
- Project pages link to no specific service.

**Note on the sustainable-design projects:** the projects that page shows (Casa Alcaraván, Kauhane, Tragaluz) have no documented passive-design strategy in the data. That pairing should be confirmed editorially before more links are added to it.

## 7. Sitemap and canonical audit (Verified)

**Sitemap:** `site/sitemap.xml`, the only sitemap, referenced from `robots.txt`.
- 232 absolute URLs, exactly the set of indexable pages. Each was fetched in production and returned **200** with no redirect.
- Every entry carries `hreflang` en/es/x-default alternates.
- 152 entries carry `<image:loc>` image URLs, and every image file exists.
- No `<lastmod>`. That is acceptable: no artificial dates were added.

**robots.txt:** `User-agent: * / Allow: / / Sitemap: https://cava.design/sitemap.xml`. Every crawler is allowed, including OAI-SearchBot.

**Canonicals:**
- All 232 indexable pages are self-canonical.
- No project page points its canonical to the home page.
- The four redirect stubs point to their replacement pages.

**hreflang:** every pair is reciprocal and `<html lang>` matches the path on every page.

**Private areas:** `/portal/` and `/es/portal/` are `noindex` and not in the sitemap. Access control is untouched.

**No separate AI sitemap:** none was created, because nothing called for one. `llms.txt` exists; all of its links resolve.

## 8. Initial HTML, metadata and the unsuccessful requests

**Initial HTML (Verified)**
- Every page is pre-rendered static HTML.
- Titles, descriptions, canonicals, hreflang, Open Graph and JSON-LD are all in the first response.
- Project text, the technical sheet and every `<img>` (with `alt`) are in the HTML with real `src` attributes; none rely on `data-src`.
- Scripts are `defer` and only add the map, the image viewer, the before/after slider and the climate visualisations.

**The 10 HTTP 404 responses: candidates**

The exact URLs cannot be established from the aggregate figures. These are the verified 404 sources:

| Candidate | Linked from | Production | Action |
|---|---|---|---|
| `/cdn-cgi/l/email-protection#…` | 234 pages (Cloudflare rewrite) | 404 | Fixed: `email_off` |
| `/tools/land-prices/{9 towns}/`, `/es/herramientas/precios-de-terrenos/{9 towns}/` | 18 cost pages | 404 | Fixed: link only when the page exists |
| `/apple-touch-icon-precomposed.png`, `/.well-known/security.txt`, `/llms-full.txt`, `/sitemap_index.xml` | Nothing on the site; URLs clients and bots commonly try on their own | 404 | No action: no genuine page to send them to |
| `/about/`, `/contact/`, `/blog/`, `/portfolio/` | Nothing on the site | 404 | No action without log evidence. If logs show crawlers asking for them, `/about/` → `/studio/` would be a genuine replacement. |

**Other things checked, none returning 404:**
- Every asset referenced by HTML or JavaScript exists, including `/assets/video/sea-hero.webm` and `/assets/data/costs.json`, which OAI-SearchBot fetched.
- Every target of the `avarq.net` redirect worker exists.
- No redirect sends anything to the home page indiscriminately.

## 9. Verification of the recent SEO update (Verified)

All 232 production pages were fetched and their `<head>` compared with the repository build and with `data/seo.json`, the approved specification:
- **0 differences** in title, description, canonical, hreflang, `og:title`, `og:description`, robots, structured-data types, H1 or `<html lang>`.
- All **126 approved routes** (63 English, 63 Spanish) match their approved title, and their approved description where the specification sets one. The home page matches in both languages.
- `/studio/identity/` and `/es/estudio/identidad/` keep their previous titles, as decided when the update was approved.
- Metadata is server-rendered only. Nothing depends on `titles.js` or any other client-side script.

## 10. Corrections implemented

They are on branch `technical-seo-audit`, not committed and not deployed. `node scripts/build.mjs` passes, including its check that no English text is left on `/es/`.

Validation after the build:
- 232 indexable pages and 232 sitemap URLs;
- 0 duplicate titles or descriptions;
- 0 canonical or hreflang errors;
- 0 broken internal links;
- 0 changes to any title, description, canonical, hreflang, Open Graph, structured data or H1.

### 10.1 Email links kept out of Cloudflare's obfuscation

**What changed:** `scripts/build.mjs` gained an `emailOff()` step in `write()`, and the four links in the hand-written `site/index.html` were wrapped.
- Every `mailto:` link, and every address written as plain text, is wrapped in `<!--email_off-->…<!--/email_off-->`. This is Cloudflare's documented per-content opt-out from Email Address Obfuscation.
- Nothing else on the page changes, and the comments are invisible.

Before, in the repository and therefore rewritten by Cloudflare in production:
```html
<div><dt>E:</dt><dd><a class="ulink" href="mailto:hola@cava.design">hola@cava.design</a></dd></div>
```
After:
```html
<div><dt>E:</dt><dd><!--email_off--><a class="ulink" href="mailto:hola@cava.design">hola@cava.design</a><!--/email_off--></dd></div>
```

**Coverage:** after the build, no email address on any page is left outside an `email_off` block. The only exceptions are two form `placeholder` attributes with example addresses, which Cloudflare does not rewrite.

**Trade-off:** the address becomes readable to scrapers. It already is: it sits in plain text in the JSON-LD and in `llms.txt`, which Cloudflare does not rewrite.

**Alternative:** turn off Scrape Shield → Email Address Obfuscation for the zone in the Cloudflare dashboard. That needs account access.

**After deploying, check:** `curl -s https://cava.design/projects/kauhane-house/ | grep -c email-protection` should print 0.

### 10.2 Land-price links only for towns that have the page

**What changed:** in `scripts/build.mjs`, the cost-page condition went from `${land ? …}` to `${land?.towns[t.slug] ? …}`, the same rule the other two places already used.

Before, on `site/tools/cost-estimator/ojochal/index.html`:
```html
<li><a class="ulink" href="../../../tools/land-prices/ojochal/">Land prices in Ojochal →</a></li>   <!-- 404 -->
```
After: the line is gone. The page still links to `/tools/land-prices/`, the land-price map of every zone.

**Result:** broken internal links went from 18 to 0.

### 10.3 Two contextual service links in existing link lists

**What changed:** `scripts/build.mjs`, a new `serviceLink()` helper. Each link is one more item in an existing list, with the same markup and style.

| Page | List | Link added |
|---|---|---|
| `/guides/building-permits/` and `/architects/gated-communities/` (and their Spanish pages) | "(Related)" | **Building permits, filed for you →** `/services/permits/`. Spanish: *Permisos de construcción, tramitados por nosotros →* |
| `/tools/land-prices/` and `/es/herramientas/precios-de-terrenos/` | "More" | **A lot study before you buy →** `/services/lot-study/`. Spanish: *Un estudio de lote antes de comprar →* |

Before, the guide's Related list held the gated-communities guide, Papagayo, the cost estimator, the permit route and the town directory. After, it holds the same plus the permit service.

## 11. Remaining issues requiring editorial input

**Project text (High).** Only Papagayo 404 (3 paragraphs) and La Perla (a site-analysis lead) have written text. Every other project page is images, alt text and the technical sheet. For each project, only the studio can supply these, and nothing should be invented:

| Project | Has | Missing (studio to supply) |
|---|---|---|
| Rancho Cartagena | type, place, year, 213 m², built, architects, plan | concept; climate strategies; materials; site area; photographer, or whether the images are renders |
| Casa Alcaraván | type, place, 2015, 200 / 520 m², built, Melissa Araya | concept; climate strategies (the louvres and deep eave seen in the images); photographer or renders |
| Hangars B | 1,048 / 5,379 m², built, engineering credit | concept; how the hangars and the mixed use work; materials; photographer or renders |
| Kauhane House | 23 photos (Ronald Gonzalez), plans, sections, built | concept; climate strategies; materials (timber eaves, brick or wood screens); a written description of the house |
| Tragaluz Retreat | program on the plan (lobby, restaurant, cinema, 5 cabins), construction documents | concept; climate strategies; materials; confirm "boutique hotel" |
| Negra Mixed Use | 300 m², schematic design | program; concept; materials; site area |
| S3 Houses | 4 houses, plans, schematic design | concept; climate strategies; site area |
| Tree House | 75 m², design | which tree house this is (2020, 72 m², or Casa 77, 2023); concept; structure |
| Green City, Amacor | 656 / 791 m², construction documents | concept; materials; climate response in the Central Valley |
| Dawn Patrol Bakery | plan, 161 m², construction documents | concept; materials; site area |
| La Perla | analysis, amenities, 5.7 ha | already the most complete; could add the design principles of the house types |
| Military Museum | competition 2018, inspiration | the competition (name, organiser); whether the site is Isola della Maddalena (marked as a placeholder); areas |
| Lean & Green | 200 m², design development | concept; client brief, without the client's name; materials |

**Photography credits:** only Papagayo 404 (John Abrams) and Kauhane House (Ronald Gonzalez) have them. For the others, confirm whether each image is a photograph (and by whom) or a render (visualisation credit).

**Construction status:** the sheet deliberately hides "In progress" (a comment in `projectPage`). The finer stage in `data/index.json` (schematic design, construction documents…) could be shown instead. This is a design and editorial decision.

## 12. Prioritised recommendations

| Priority | Recommendation | Type |
|---|---|---|
| 1 | Review and deploy the three corrections (section 10). After deploying, check that `email-protection` is gone and that `/tools/cost-estimator/ojochal/` no longer links to a 404. | Technical, ready |
| 2 | Write 150 to 300 words of factual project text for the built projects first (Kauhane, Rancho Cartagena, Casa Alcaraván, Hangars B), from the inventory in section 11. Keep it visible on the page (it already renders into `<main>` from `text` in `data/projects.json`). | Editorial |
| 3 | Ask for Cloudflare request logs, or a filtered AI Crawl Control export, for the 404 responses. That turns section 8 from candidates into facts, and shows whether `/about/`-style URLs deserve targeted redirects. | Data |
| 4 | Give the weakly linked projects a legitimate path, for example a related-projects line on the service they belong to: Hangars B in Architecture; Military Museum in a "Competitions and studies" mention on the Studio page. No sitewide blocks. | Design review |
| 5 | On each project page, one link to the service that produced it (La Perla → Master planning, Tragaluz → Architecture). Same markup as the existing aside lists. | Design review |
| 6 | Link the project index (`/projects/index/`) from the footer's project link group, or from the Studio page. It is the most complete machine-readable list of the studio's work (42 rows plus CSV and JSON) and has 2 incoming links. | Design review |
| 7 | Add `site/_redirects` with 301s for the two renamed projects (`amacor-house` → `green-city-amacor`, `portland-house` → `rancho-cartagena`), keeping the stubs for the GitHub Pages copy. Test on a Pages preview first. | Technical, low |
| 8 | If ever useful, add `<lastmod>` to the sitemap from each page's real last change (the git date of its data), never from the build date. | Technical, low |
| 9 | Update the README: it still says the site is published to GitHub Pages; production is Cloudflare Pages via `wrangler pages deploy`. | Housekeeping |

**What this audit did not do, on purpose:**
- deploy anything;
- change Cloudflare security settings;
- add bot-specific content or an AI sitemap;
- alter any approved title;
- create any page or redirect without evidence.
