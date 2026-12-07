# Thematic homepages: plan, and the Luxury & Bespoke pilot

**Date:** 2026-12-06
**Branch:** `thematic-luxury`, built from `main`. It is separate from the editorial pilot (`editorial-kauhane`) and from the technical fixes, which are already live.
**Status:** not deployed.

## 0. Before starting: the technical audit is resolved

| Check | State |
|---|---|
| Critical crawl problems | **Resolved and live** (commit `bdbe485a`, deployed). The Cloudflare email obfuscation no longer creates 404 links, the 18 broken land-price links are gone, and a check in production confirmed both. |
| Project canonicals | All 28 project pages point to themselves (`TECHNICAL-SEO-AUDIT.md`, section 5). |
| Metadata and content in the initial HTML | Yes, on every page. Nothing depends on JavaScript. |
| Crawlable project links | Yes. Every project is 1 or 2 clicks from the home page through plain `<a href>`. |
| Sitemap | 234 URLs on this branch (232 plus the two pilot pages), exactly the indexable set, all with reciprocal `hreflang`. |
| Approved SEO metadata | Unchanged: the 126 approved routes validate against `data/seo.json`. |
| `/projects/` not indexed | **No technical defect** (`PROJECTS-INDEXING.md`). The likely cause is thin text. Waiting for the Search Console export of the 41 URLs. |

None of the 41 non-indexed URLs is assumed to be a problem until their exclusion reasons are known.

## 1. Routes and overlaps with existing pages

| Expression | Proposed route (EN / ES) | Existing page with the same intent | Recommendation |
|---|---|---|---|
| A. Luxury & Bespoke | `/luxury-architecture/` / `/es/arquitectura-de-lujo/` | `/services/architecture/` explains the *process* for houses, villas and small hotels. Nothing targets luxury or private residences as a portfolio. | **Create** (pilot built). The page is portfolio-led and sends visitors to the Architecture service for the process, rather than repeating it. |
| B. Contemporary Tropical | `/tropical-architecture/` / `/es/arquitectura-tropical/` | The home page ("Climate first architecture") and the 27 town pages (climate per town). No page addresses the tropical residential intent as a whole. | **Create**, built around indoor-outdoor living: Kauhane House (the lanai), Casa Alcaraván, S3 Houses, Rancho Cartagena, Tree House once confirmed. |
| C. Sustainable | (`/sustainable-architecture/`) | **`/services/sustainable-design/`**, approved title "Sustainable Tropical Architecture in Costa Rica \| CAVA". The proposed title, "Sustainable Tropical Architects in Costa Rica \| Studio CAVA", targets the same search. | **Do not create a new URL.** It would compete with the service page. Instead, **expand `/services/sustainable-design/`** with documented project evidence (the Kauhane planted terrace, the La Perla site analysis) and links to the sun, wind and rain studies on the town pages. In the "Expertise" links, "Sustainable design" points to the service page. |
| D. Boutique Hospitality | `/boutique-hospitality/` / `/es/hoteleria-boutique/` | `/services/architecture/` and `/services/master-planning/` mention small hotels and retreats, and the cost tool has a "boutique hotel in Santa Teresa" scenario. No page is dedicated to hospitality. | **Create, with care.** No hospitality project is built yet: Tragaluz and Dawn Patrol are at construction documents, Lean & Green at design development, Negra at schematic design, La Perla is a study. The page must state each stage plainly. Write it after the Tragaluz and Dawn Patrol narratives, so it has substance to point to. |
| E. International Clients | `/international-clients/` / `/es/clientes-internacionales/` | Pieces exist: the free 30-minute video call, the supervision service's photo report after each visit, the permit guide, the land-price tool and the cost estimator. Nothing addresses the remote client's question as a whole. | **Create.** It is a different need: designing and building from abroad. It draws on services and tools, plus Kauhane House, whose client lives in the United States (confirmed by Carlos). Nothing about any other client's nationality is inferred. No legal advice and no guarantees. |

## 2. Reusable components

Every expression is one entry in **`data/expressions.json`**, rendered by **`expressionPage()`** in `scripts/build.mjs`.

**The page is the home page itself, one folder down.** The build takes the English home (or `/es/` as `homeEs()` makes it), moves its relative addresses one level, and changes only:
- the `<head>`: title, description, canonical, `hreflang`, the sharing card and structured data;
- **the hero's configuration:**
  - its words, bottom left;
  - its opening photo;
  - its slides, generated as `assets/js/hero.<key>.<lang>.js` with the same carousel script and the same diptych combinations as the home.

  The hero's format never changes: full screen, the navigation over it, the "Featured project" row and "(Scroll down)". The only difference from the home is that the sea video, which is the home's own opening, is left out;
- the sections between the hero and the map.

The map, the footer, the menu and the enquiry sheet are the home's own. Nothing is copied by hand. The sections between the hero and the map reuse:

| Part of the page | Existing component |
|---|---|
| Lead sentence | The label and text block (`proj__text`) |
| Narrative | The home page's about block (`about`, `about__img`, `about__text`, `about__label`) |
| Selected projects | The home page's mosaic (`mosaic`, `mtile`) |
| Project list with facts | The home page's services list (`svc-home__row`) |
| Detail and privacy images | The home page's interiors block (`interiors`, `work__media`, `work__cap`) |
| Places and cost scenario | The aside list (`tw__aside guide__links`) |
| Closing statement | The home page's closing statement (`cta`) |
| Map, contact and footer | The home page's own |

**New CSS:** 7 rules, all scoped to `.xp`:
- the detail images link to their project instead of opening the viewer;
- tighter spacing between the mosaic and the list;
- headlines capped to the screen width;
- on phones, the two-line headlines stack.

**Fields in each entry:**
- route, title and description per language;
- kicker, headline and lead;
- cover (project and image number);
- the about block (label, headline, image, paragraphs);
- projects (slug, image, aspect ratio, one factual line per language);
- the detail block;
- services, towns and cost scenarios to link;
- the closing call to action;
- the link text used on project pages.

**Each project shown links back:** the project page gets a link to the expression under its town link. Those links are generated from the same file, so nothing is maintained twice.

## 3. Project selection and media (paths under `site/assets/img/projects/`)

**Images are flexible (Carlos, 2026-12-06).** The slides and project images of an expression need not come only from projects of that type. A hospitality page can open on a strong house photograph. What changes from one expression to another is the text and the positioning. The facts in that text still belong to the project they describe, and the stated stages stay honest.

| Expression | Projects (image) | Why these |
|---|---|---|
| Luxury & Bespoke (pilot) | Cover `papagayo-404/1`. Mosaic and list: `papagayo-404/2`, `kauhane-house/6`, `rancho-cartagena/1`, `green-city-amacor/1`. About `kauhane-house/13`. Detail `papagayo-404/7` and `kauhane-house/2`. | The three built residences with the strongest documented features (infinity pools, double heights, decks, timber), plus the largest house in design, shown with its stage. |
| Contemporary Tropical | `kauhane-house/1`, `/6`, `/12`; `casa-alcaravan/1`, `/3`; `s3-houses/1`; `rancho-cartagena/3` | The lanai, deep timber eaves, louvres, terraces, indoor-outdoor living |
| Sustainable (on the service page) | `kauhane-house/1` (planted terrace); the La Perla analysis images | Only strategies that are documented |
| Boutique Hospitality | Slides free to mix the strongest images (houses included). Text and the project list lead with `tragaluz-retreat` (site plan `/4`), `dawn-patrol-bakery`, `lean-and-green` and `la-perla`. | The writing carries the hospitality positioning; each hospitality project's stage is stated |
| International Clients | `kauhane-house/23` (the gate); a process image `assets/img/process/construction-12` | The remote process; Kauhane as the documented example of a client abroad |

## 4. Internal linking

- **Project pages → expression:** already working in the pilot. Papagayo 404, Kauhane House, Rancho Cartagena and Green City, Amacor link to the Luxury page in both languages.
- **Expression → projects, services, towns, tools:** in the pilot it links to:
  - 4 projects;
  - 4 services (Lot study, Architecture, Interiors, Construction supervision);
  - 6 town pages;
  - the "luxury house in Papagayo" cost scenario;
  - the town index;
  - the booking page.
- **Proposed, needs your approval because it changes visible pages:**
  - **Footer:** a new "(Expertise)" group with the five links: Luxury & Bespoke, Contemporary Tropical, Sustainable design (the service page), Boutique Hospitality and International Clients.
  - **Home page:** one quiet line of the same five links under the services list, in the existing label style. No new navigation item.
  - **Services:** Architecture links to Luxury and Hospitality, Interiors to Luxury, Master planning to Hospitality.
  - **Studio page:** International Clients, next to "how we work".
  - **Tools and guides:** the permit guide, the cost estimator and the land-price tool link to International Clients.
- **Before approval:** the pilot sits at 2 clicks from the home page (through the project pages). With the footer group it would be 1 click from every page.

## 5. How each page differs

Each page answers a different client question, uses different evidence and links to different resources. They share only the system.

| | Client question | Evidence | Links out to |
|---|---|---|---|
| Luxury & Bespoke | "Can this studio design my private house to a high standard, for me?" | Built residences, interior detail, privacy | Architecture, Interiors, Construction supervision |
| Tropical | "How should a house live in this climate?" | Indoor-outdoor plans, eaves, terraces | The climate data on the town pages |
| Hospitality | "Can this studio plan a small hotel or retreat?" | Site plans, programs, iterations, stages | Master planning, the boutique hotel cost scenario |
| International | "How do I build in Costa Rica from abroad?" | The process, video calls, photo reports, Kauhane | Land prices, cost estimator, permit guide, Lot study |

## 6. English and Spanish

- **Both languages are built together**, with reciprocal `hreflang`.
- **English titles and descriptions** are the approved ones.
- **Spanish copy is proposed and needs your approval** before deploying. It follows the approved terminology (a medida, diseño residencial de lujo, hotelería boutique), *usted* style, Spanish place names and project names unchanged.
- **Proposed Spanish routes:**
  - `/es/arquitectura-de-lujo/`
  - `/es/arquitectura-tropical/`
  - `/es/hoteleria-boutique/`
  - `/es/clientes-internacionales/`

  Sustainable has no new route in either language, since it lives on the existing service page.

## 7. Analytics plan (to implement after approval, in its own commit)

The site already loads Google Analytics 4 through `assets/js/measure.js`, at no cost. It already sends `generate_lead`, `book_call` and `whatsapp_click`, plus email and phone clicks, and filters out internal traffic. No new paid tool is needed.

**What to add, in `measure.js` only:**

1. **First-touch attribution, stored for the session (`sessionStorage`), never personal.** It records:
   - the landing page;
   - the referring domain;
   - `utm_source`, `utm_medium` and `utm_campaign`;
   - the expression (from `<main data-expression>`, already in the pilot).

   **`ai_source`** is set when `utm_source` is `chatgpt.com`, or when the referrer is chatgpt.com, chat.openai.com, perplexity.ai, claude.ai, gemini.google.com or copilot.microsoft.com. The prompt or the conversation is never available, and it is not sought.
2. **Those values travel with every event** (`generate_lead`, `book_call`, `whatsapp_click`), plus new `project_view` and `expression_view` events.
3. **Clicks, inquiries and qualified leads kept apart:**
   - `whatsapp_click`, `email_click` and booking-button clicks are **clicks**;
   - `generate_lead` (the form sent) and `book_call` (a call booked) are **inquiries**;
   - a **qualified lead** is decided by the studio after the conversation. That stays off the site: a short monthly note, or Analytics' offline import later.
4. **Optional:** a short reference at the end of the pre-filled WhatsApp message, such as "(ref: luxury)". The studio would see where a WhatsApp conversation began, without any tracking.
5. **The privacy page is updated in the same commit,** so it describes the attribution values. It already describes the Analytics and Ads IDs. No consent banner change is needed beyond what the page already states. This should be reviewed if Costa Rican or EU visitors' consent rules change.

## 8. Preparation for a future adaptive home page (not implemented)

- **Already in place:** `data-expression` on each expression page, and the `sessionStorage` attribution above. These are the only signals a later layer would need. One example: a visitor who came in through the Tropical page later sees residential projects first on the home page, during that session only.
- **Rules for that later layer:**
  - the home page does not change in this phase;
  - canonicals and metadata never change by referrer;
  - nothing is inferred from nationality, device or referrer;
  - nothing is shown differently to crawlers.

## 9. The pilot: Luxury & Bespoke

**Where to see it:** `python3 -m http.server 8765 -d site`, then:
- `/luxury-architecture/`
- `/es/arquitectura-de-lujo/`

**Order of the page:**
1. **The home's hero, unchanged in format.** It opens on Papagayo 404 and then turns through 11 slides of Papagayo 404, Kauhane House and Rancho Cartagena, including two of the home's diptychs. The words bottom left read "Exceptional homes. Individually conceived."
2. Spanish hero: "Casas excepcionales. Concebidas una a una."
3. Lead, below the hero: (Luxury and bespoke) — the approved supporting copy.
4. About block: "Drawn for one place" (one house, one family). Two paragraphs on the site visit and the design phases, from the Architecture service.
5. "Selected residences (04)" mosaic.
6. The four residences, each with one factual line, place, stage and year.
7. Detail and interiors: Papagayo 404's double-height living room, and Kauhane's slatted screen for privacy.
8. How we work with you: four services.
9. Where we design private homes: six towns and the Papagayo cost scenario.
10. Closing statement: "Discuss your private residence" → the booking page.
11. Contact and footer.

**Validation** (local build; nothing deployed):

| Check | Result |
|---|---|
| HTTP | `200` for both pages from the static server |
| HTML size | 25.1 kB (EN), 26.1 kB (ES) |
| Images | 9 per page: the cover is loaded first, the other 7 lazily, plus the footer mark |
| Scripts | Only the site's usual deferred scripts; none needed for content |
| Title (EN) | "Luxury & Bespoke Residential Architects in Costa Rica \| CAVA" (60 characters, approved) |
| Title (ES) | "Arquitectos residenciales de lujo y a medida en Costa Rica \| CAVA" (65 characters, proposed) |
| Description | The approved English one; Spanish proposed |
| Canonical, `hreflang`, Open Graph | Canonical points to itself; reciprocal en, es and x-default; `og:title` matches the title |
| Structured data | WebPage with an ItemList of the 4 projects, and BreadcrumbList |
| Text in `<main>` | 577 words (EN), 605 (ES) |
| H1 | "Exceptional homes. Individually conceived." |
| Sitemap | Both URLs, with alternates |
| Site-wide | 0 broken links; 0 duplicate titles or descriptions among 234 indexable pages; the 126 approved routes unchanged |
| Desktop (1440 px) | Checked: the hero matches the home page |
| Mobile | Checked at Chrome's narrowest headless width, about 500 px. The Spanish headline overflowed and was fixed: the two lines stack on phones and the size is capped to the screen. **Please also check it on a real phone.** |

**Attribution:**
- each project keeps its sheet credits;
- the photographers are named where the data has them (John Abrams, Ronald Gonzalez);
- Green City, Amacor is shown at its real stage ("Construction documents", from the project index), not as built;
- no project is called luxury in its own line; the lines state facts (areas, pools, decks, double heights).

**For your approval:**
1. The design: does it read as an alternative edition of the home page?
2. The Spanish title, description and copy.
3. Whether Green City, Amacor belongs on this page while unbuilt.
4. The footer and home links to the expressions (section 4).
5. Not creating `/sustainable-architecture/`, and expanding the service page instead (section 1).

## 10. Voice (learned from Studio Saxe, Instinto and Studio Octava, 2026-12-06)

The three studios' copy was read in English and, where it exists, in Spanish. Instinto has no Spanish version. Saxe and Octava have one, but it reads as a sentence-by-sentence translation. Nothing was copied; what CAVA takes from them:

- **Luxury is shown, not named.** None of the three uses "luxury" in its own body copy. Their luxury lives in the site, the materials and the access to the architects. CAVA keeps the approved word in the title and the lead, and lets the facts do the rest ("a house earns that word by fitting one family and one site, not by its finishes").
- **Two registers.** The frame lines are short and evocative: the hero, the headings, the closing. The body is concrete: metres, materials, the stage of the work, who did it.
- **Climate as a plain cause.** "So the house stays cool", never "sustainable" as an adjective. CAVA only states what is documented.
- **Materials named and tied to what they do.** No "premium".
- **Nature as a site condition to listen to,** not a backdrop.
- **No hype:** no superlatives, no exclamation marks.
- **Spanish written first, as people speak in Costa Rica, not translated.** *Usted* for the reader, *nosotros* for the studio. Words that sound like a person and not a brochure: *le calza*, *dónde pega el sol*, *la mamá del dueño*, *Hablemos de su casa*, *Fotos de*. Avoid calques such as "pertenece a este lugar" or "del primer boceto a las llaves".

**The hero text runs to about four lines,** like the home page's own (about 150 characters). Spanish title proposal: "Arquitectos para casas de lujo a medida en Costa Rica | CAVA".

## 11. All four pages built (2026-12-06, not deployed)

| Page | EN / ES | Hero opens on | New diptych | Main evidence |
|---|---|---|---|---|
| Luxury & Bespoke | `/luxury-architecture/` / `/es/arquitectura-de-lujo/` | Papagayo 404 | (the home's two) | Papagayo 404, Kauhane, Rancho Cartagena, Green City |
| Contemporary Tropical | `/tropical-architecture/` / `/es/arquitectura-tropical/` | Casa Alcaraván | Kauhane 8 + 10: stone deck and pool | Kauhane (the lanai), Casa Alcaraván, S3 Houses, Rancho Cartagena |
| Boutique Hospitality | `/boutique-hospitality/` / `/es/hoteleria-boutique/` | Tragaluz Retreat | Dawn Patrol 2 + 3: the café interiors | Tragaluz, Dawn Patrol, Lean & Green, La Perla, each with its stage |
| International Clients | `/international-clients/` / `/es/clientes-internacionales/` | Kauhane House | Kauhane 11 + 19: garden and screen | The process (lot study, permits, weekly supervision with photo reports); Kauhane (client in the US); land, cost and permit tools |

**How the pages are built**
- Each page keeps the home's own services list, "Our process", "From the lot to the keys", the map of Costa Rica and the footer.
- Only the hero's words, opening photo and slides, and the thematic sections, change.
- The hero text runs to four lines in both languages.
- New diptychs come from `scripts/hero-mixes.py`, which only makes the ones that are missing, from the originals in `~/Desktop/CAVA/Proyectos`.

**Sustainable design** stays on `/services/sustainable-design/` (no new URL), as agreed.
