# SEO & GEO metadata: validation report

Branch `seo-geo-metadata`, not committed and not pushed. A push to `main` publishes `site/`, so nothing is live yet. Built with `node scripts/build.mjs` on 2026-12-06. Every figure below comes from parsing the generated HTML in `site/`.

**Files**
- `seo-report/seo-inventory.csv`: every route (239), with the 13 columns the brief asked for.
- `seo-report/spanish-proposed.csv`: the Spanish titles and descriptions waiting for approval.
- `data/seo.json`: the approved English titles and descriptions, by path. The build applies them as written and never shortens them.

**What changed in code**
- `scripts/build.mjs`: `head()` reads `data/seo.json`. Project pages get BreadcrumbList and CreativeWork structured data.
- `scripts/towns-text.mjs`: new English town descriptions.
- `scripts/strings.mjs`, `scripts/home-es.mjs` and `site/index.html`: the home metadata and the footer brand line.

**What did not change:** layout, typography, navigation, URLs, H1s, visible project names, the client portal and robots.txt. There is no hidden text and no meta keywords tag.

## 1. Pages updated

| Group | Pages | Title | Description |
|---|---|---|---|
| Home | `/` and `/es/` | Approved, exact (EN and ES) | Approved, exact. `og:title` and `og:description` now carry the same text. |
| Main pages | 10 of 11 | Approved, exact | Kept: each was checked against its page and is accurate |
| Projects | 14 | Approved, exact | New. One per project, built only from the data and the image descriptions in the repo, ending with the credited architects. |
| Locations | 27 | Approved, exact | New. Specialty, town, coast or altitude, dry season from the town's rainfall data, and the services. |
| Services | 7 | Approved, exact | Exact approved text on Architecture, Sustainable Design and Interiors; the other four kept |
| Guides and tools | 5 | Approved, exact | Kept |

**Brand line in the footer:** replaced on every page in both languages with the approved English and Spanish text. "Formerly AVARQ." / "Antes AVARQ." is kept at the end of it. The structured-data identity (name, both addresses, phone, email, `alternateName` AVARQ) was already consistent and is unchanged.

**Project structured data:** the 28 project pages (EN and ES) had none. Each now has:
- a BreadcrumbList (Studio CAVA > Projects > project);
- a CreativeWork with only what the technical sheet states: credited architects as `creator`, the other credits as `contributor`, the year, the stage as `creativeWorkStatus`, and the place at the precision of `data/index.json`.

There are no ratings, awards or reviews in it. Spanish pages keep their current descriptions inside it until the Spanish copy is approved.

**Approved titles over 65 characters, implemented without shortening:**

| Characters | Page |
|---|---|
| 67 | Lot Study |
| 67 | Tragaluz Retreat |
| 67 | Building Permit Guide |
| 68 | Home, Spanish |
| 64 | Home, English |

Rancho Cartagena and Military Museum are exactly 65. Google may cut these on mobile.

## 2. Unmapped pages

- **Contact**: there is no contact page. Contact is the enquiry sheet on every page and the `#contact` block on the home page. The approved title is unused; no page was created.
- **Process**: there is no page. The process is a section of `/studio/` (`#process`). No page was created.
- **Lighting, wayfinding and acoustics**: no pages exist, so those three titles are unused.
- **Cost estimator by town or scenario** (32 EN + 32 ES) and **land prices by town** (18 EN + 18 ES): not in the brief, left as they are. Their titles are already unique and match their pages.
- **Not indexable, left as they are**: `/404.html`, `/portal/`, `/es/portal/` and four redirect stubs (`amacor-house`, `portland-house` in each language).
- **Extra project routes needing new titles**: none. All 14 project pages are in the brief.

## 3. Duplicate metadata

Among the 232 indexable pages there are no duplicate or empty titles and no duplicate or empty descriptions.

Two things to watch:
- **Repeated tail on location descriptions.** All 27 end with the same clause ("lot studies, design, interiors, permits and site supervision by Studio CAVA"). Each is still unique by specialty, town, coast or altitude and dry season.
- **Three English pages share the building-permit topic:** `/services/permits/`, `/guides/building-permits/` and `/tools/permit-route/`. Their titles separate the intents (service, guide, tool). Keep their content apart too.

## 4. Missing or inaccurate project information

**`/studio/identity/` is flagged and left unchanged.** "Architectural Identity & Design Philosophy" promises a design philosophy. The page tells the story of the studio's mark (sketches, the half circle and the triangle, the grid, type and colours). The design philosophy is `/studio/` ("What we believe"). The page keeps "Our mark, and how we drew it".

**Military Museum**
- `data/index.json` marks the site, Isola della Maddalena, as a placeholder still to confirm.
- The title ("in Italy") and the new description stay at country level. The structured data says "Italy" only.
- The visible sheet and map still show Isola della Maddalena, Sardinia. That was already there, and the brief does not cover the visible copy.

**Tree House**
- `data/index.json` asks which tree house this is: the 2020 one (72 m²) or Casa 77 (2023).
- The description uses the sheet's figure (75 m²) and does not say built.

**Projects not built**

| Project | Stage |
|---|---|
| S3 Houses | schematic design |
| Negra Mixed Use | schematic design |
| Tree House | design |
| Tragaluz Retreat | construction documents |
| Dawn Patrol Bakery | construction documents |
| Green City, Amacor | construction documents |
| Lean & Green | design development |
| La Perla | master plan study, not built |
| Military Museum | competition entry |

Their descriptions say "in design", "in development", "designed for", "planned in 2021, not built" or "competition entry". Only the five built projects say "built":

| Project | Stage |
|---|---|
| Rancho Cartagena | built |
| Papagayo 404 | built |
| Casa Alcaraván | built |
| Kauhane House | built |
| Hangars B | built |

`data/projects.json` says "In progress" for all of the unbuilt ones. `data/index.json` has the finer stage shown above.

**Casa Alcaraván:** the sheet credits Melissa Araya alone (2015), so the description says "Architecture by Melissa Araya". Every other description names exactly the architects on its sheet.

**Unconfirmed sheet values:** these show as "To be confirmed" on the page and were left out of descriptions.

| Project | Missing value |
|---|---|
| Rancho Cartagena | site area |
| Negra Mixed Use | site area |
| S3 Houses | site area |
| Dawn Patrol Bakery | site area |
| Military Museum | site area and built area |

**Nosara:** the approved title drops "Playa Guiones", which commit 6bee263a had added to the title on purpose. "Nosara and Playa Guiones" stays in the H1, the opening and the new description. Decide whether the title should name both.

**"Architects in {nearest town}" in old descriptions:** the generated descriptions named the nearest town page, for example Hangars B (Huacas) and La Perla (Matapalo) as "architects in Flamingo". The English ones are replaced. The Spanish ones keep it until the Spanish copy is approved.

## 5. Canonical and hreflang

| Check | Result |
|---|---|
| Canonical on indexable pages | All 232 point to themselves. No project page points to the home page. |
| hreflang | Every indexable page has `en`, `es` and `x-default`, and every pair points back to each other. |
| `<html lang>` | Matches the path on every page. |
| Sitemap | 232 URLs, exactly the indexable set; no noindex page in it. |
| noindex | Only on the 404 page, the two portal pages and the four redirect stubs. The stubs' canonicals point to the project that replaced them. |
| robots.txt | `User-agent: *` / `Allow: /`, so Googlebot, Bingbot and OAI-SearchBot are allowed. Unchanged. |
| Metadata in the initial HTML | Every page is static HTML; no JavaScript is needed for any title, description or structured data. |
| Image alt text | Every `<img>` on every page has an `alt` attribute. Project alts describe what the image shows plus the project and its place. |

Minor points:
- `/404.html` declares `https://cava.design/` as its canonical. It is noindex, so this is harmless, but the tag could be removed.
- `site/_headers` carries no robots directives. Whether any CDN or bot rule blocks crawlers on the live domain can only be checked against production.

## 6. Spanish metadata

**Update 2026-12-06: the Spanish titles below were approved and are implemented (63 pages), except `/es/estudio/identidad/`, held with its English page. The Spanish descriptions are still the pages' own; the proposed ones in `spanish-proposed.csv` await approval.**

Only the Spanish home title and description were published, because the brief gives them word for word. The proposals below follow the approved terminology and keep the Spanish project names and place spellings. They add no claims beyond the English versions.

**Proposed descriptions** (in `spanish-proposed.csv`):
- The 3 services with approved English descriptions.
- All 14 projects.
- The 27 towns, which use the English template in Spanish.

**Titles over 65 characters:** Spanish runs longer, so several titles exceed 65 characters. They are marked in the CSV.

| Route | Proposed title | Chars |
|---|---|---|
| /es/estudio/ | Estudio boutique de arquitectura en Costa Rica | Studio CAVA | 60 |
| /es/arquitectos/ | Arquitectos en Guanacaste y Costa Rica | Studio CAVA | 52 |
| /es/proyectos/ | Proyectos de arquitectura tropical contemporánea | Studio CAVA | 62 |
| /es/proyectos/indice/ | Proyectos residenciales y hoteleros en Costa Rica | CAVA | 56 |
| /es/servicios/ | Arquitectura a medida y diseño de interiores en Costa Rica | CAVA | 65 |
| /es/agendar/ | Consulta de arquitectura en Costa Rica | Studio CAVA | 52 |
| /es/prensa/ | Prensa y publicaciones de arquitectura | Studio CAVA | 52 |
| /es/estudio/identidad/ | Identidad arquitectónica y filosofía de diseño | Studio CAVA *(held)* | 60 |
| /es/estudio/biblioteca/ | Biblioteca de arquitectura y diseño | Studio CAVA | 49 |
| /es/guias/ | Construir una casa en Costa Rica: guías expertas | CAVA | 55 |
| /es/privacidad/ | Política de privacidad | Studio CAVA | 36 |
| /es/proyectos/rancho-cartagena/ | Rancho Cartagena: casa tropical contemporánea en Guanacaste | CAVA | 66 |
| /es/proyectos/papagayo-404/ | Papagayo 404: ampliación de residencia de lujo en Papagayo | CAVA | 65 |
| /es/proyectos/casa-alcaravan/ | Casa Alcaraván: diseño de casa tropical en Playa Grande | CAVA | 62 |
| /es/proyectos/hangars-b/ | Hangars B: arquitectura aeronáutica contemporánea en Huacas | CAVA | 66 |
| /es/proyectos/tragaluz-retreat/ | Tragaluz Retreat: arquitectura de hotel boutique en Playa Negra | CAVA | 70 |
| /es/proyectos/kauhane-house/ | Kauhane House: casa tropical a medida en Playa Grande | CAVA | 60 |
| /es/proyectos/negra-mixed-use/ | Negra Mixed Use: arquitectura contemporánea en Playa Negra | CAVA | 65 |
| /es/proyectos/s3-houses/ | S3 Houses: casas tropicales contemporáneas en Playa Langosta | CAVA | 67 |
| /es/proyectos/tree-house/ | Tree House: arquitectura inspirada en la naturaleza en Playa Grande | CAVA | 74 |
| /es/proyectos/green-city-amacor/ | Green City, Amacor: casa contemporánea en Alajuela | CAVA | 57 |
| /es/proyectos/dawn-patrol-bakery/ | Dawn Patrol Bakery: arquitectura de café en Tamarindo | CAVA | 60 |
| /es/proyectos/la-perla/ | La Perla: plan maestro residencial en Guanacaste | CAVA | 55 |
| /es/proyectos/military-museum/ | Military Museum: arquitectura de museo contemporáneo en Italia | CAVA | 69 |
| /es/proyectos/lean-and-green/ | Lean & Green: diseño de restaurante y comercio en California | CAVA | 67 |
| /es/arquitectos/tamarindo/ | Arquitectos en Tamarindo para casas tropicales de lujo | CAVA | 61 |
| /es/arquitectos/playa-grande/ | Arquitectos en Playa Grande para casas tropicales a medida | CAVA | 65 |
| /es/arquitectos/playa-negra/ | Arquitectos en Playa Negra para casas tropicales contemporáneas | CAVA | 70 |
| /es/arquitectos/flamingo/ | Arquitectos residenciales de lujo en Playa Flamingo | CAVA | 58 |
| /es/arquitectos/playas-del-coco/ | Arquitectos en Playas del Coco para casas costeras modernas | CAVA | 66 |
| /es/arquitectos/papagayo/ | Arquitectos de villas de lujo en Península Papagayo | CAVA | 58 |
| /es/arquitectos/liberia/ | Arquitectos contemporáneos en Liberia, Guanacaste | CAVA | 56 |
| /es/arquitectos/nosara/ | Arquitectos en Nosara: arquitectura tropical sostenible | CAVA | 62 |
| /es/arquitectos/samara/ | Arquitectos en Sámara para casas de playa a medida | CAVA | 57 |
| /es/arquitectos/potrero/ | Arquitectos en Playa Potrero para casas contemporáneas | CAVA | 61 |
| /es/arquitectos/santa-teresa/ | Arquitectos en Santa Teresa: arquitectura tropical de lujo | CAVA | 65 |
| /es/arquitectos/montezuma/ | Arquitectos en Montezuma para casas inspiradas en la naturaleza | CAVA | 70 |
| /es/arquitectos/jaco/ | Arquitectos en Jacó para casas costeras modernas | CAVA | 55 |
| /es/arquitectos/manuel-antonio/ | Arquitectos de villas tropicales en Manuel Antonio | CAVA | 57 |
| /es/arquitectos/dominical/ | Arquitectos en Dominical: arquitectura tropical contemporánea | CAVA | 68 |
| /es/arquitectos/uvita/ | Arquitectos en Uvita: arquitectura tropical sostenible | CAVA | 61 |
| /es/arquitectos/ojochal/ | Arquitectos de residencias a medida en Ojochal | CAVA | 53 |
| /es/arquitectos/puerto-jimenez/ | Arquitectos en Puerto Jiménez para casas sostenibles | CAVA | 59 |
| /es/arquitectos/escazu/ | Arquitectos contemporáneos de lujo en Escazú | CAVA | 51 |
| /es/arquitectos/santa-ana/ | Arquitectos en Santa Ana para casas modernas a medida | CAVA | 60 |
| /es/arquitectos/atenas/ | Arquitectos residenciales contemporáneos en Atenas | CAVA | 57 |
| /es/arquitectos/heredia/ | Arquitectos en Heredia para residencias modernas a medida | CAVA | 64 |
| /es/arquitectos/grecia/ | Arquitectos en Grecia para casas contemporáneas | CAVA | 54 |
| /es/arquitectos/san-ramon/ | Arquitectos en San Ramón para casas modernas de montaña | CAVA | 62 |
| /es/arquitectos/monteverde/ | Arquitectos en Monteverde, Costa Rica: diseño sostenible | CAVA | 63 |
| /es/arquitectos/la-fortuna/ | Arquitectos en La Fortuna para retiros boutique y casas | CAVA | 62 |
| /es/arquitectos/puerto-viejo/ | Arquitectos en Puerto Viejo: arquitectura tropical sostenible | CAVA | 68 |
| /es/servicios/estudio-de-lote/ | Factibilidad de terrenos y análisis de sitio en Costa Rica | CAVA | 65 |
| /es/servicios/plan-maestro/ | Planes maestros sostenibles en Costa Rica | Studio CAVA | 55 |
| /es/servicios/arquitectura/ | Arquitectura residencial a medida y de hoteles boutique | CAVA | 62 |
| /es/servicios/permisos/ | Permisos de construcción y aprobación del CFIA en Costa Rica | CAVA | 67 |
| /es/servicios/interiores/ | Diseño de interiores contemporáneo de lujo en Costa Rica | CAVA | 63 |
| /es/servicios/direccion-de-obra/ | Dirección arquitectónica de obra en Costa Rica | CAVA | 53 |
| /es/servicios/diseno-sostenible/ | Arquitectura tropical sostenible en Costa Rica | CAVA | 53 |
| /es/guias/permisos-de-construccion/ | Permisos de construcción en Costa Rica: guía de arquitectos | CAVA | 66 |
| /es/arquitectos/condominios/ | Construir una casa a medida en un condominio en Costa Rica | CAVA | 65 |
| /es/herramientas/estimador-de-costos/ | Calculadora del costo de construir una casa en Costa Rica | CAVA | 64 |
| /es/herramientas/precios-de-terrenos/ | Precios de terrenos en Costa Rica: costo por ubicación | CAVA | 61 |
| /es/herramientas/ruta-de-permisos/ | Permisos de construcción en Costa Rica: guía interactiva | CAVA | 63 |

## 7. Recommended future content opportunities

1. **Project texts.** Only Papagayo 404 has written project text. The other 13 pages rely on the technical sheet and image descriptions. Two or three paragraphs per project would be the strongest lever for both search and AI answers: the design intent, how the house handles sun, wind and rain, the materials, and who did what.
2. **Links between projects and services.** Every town page links to its projects and to all seven services. Project pages, however, link to no service, and service pages link to no town. One line per project, such as La Perla → Master planning or Tragaluz → Architecture, would close the loop, but it adds visible text, so it needs design review.
3. **Contact and Process.** Neither page exists. A crawlable contact page with the two addresses would help local search. It is an editorial decision; the brief forbids creating it in this pass.
4. **Confirm the open project data.** The Military Museum site, the identity of the Tree House, and the "To be confirmed" sheet values.
5. **Google Business Profile and reviews**, from `cava-strategy/seo.md`, and Search Console to measure impressions against clicks for the new titles before adjusting any.
6. **llms.txt** already exists and is accurate. It could take the new brand line. It is not a ranking mechanism, and neither is structured data.

## How to review locally

```sh
cd ~/cava-design
python3 -m http.server 8765 -d site   # open http://localhost:8765
git diff --stat                        # 5 source files + data/seo.json + the regenerated pages
```
