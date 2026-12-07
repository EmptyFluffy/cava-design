# Editorial enrichment of the portfolio: plan and the Kauhane House pilot

**Date:** 2026-12-06
**Branch:** `editorial-kauhane` (pilot only, not merged and not deployed).

**What stays unchanged:** approved titles, descriptions, URLs, credits and the visual identity.

**Sources used**
- `data/projects.json`: the technical sheet, team, image descriptions and plan keys.
- `data/index.json`: stage and the points still to be checked.
- `data/services.json`: the strategy cards that name projects.
- The town pages: climate and site data from CHIRPS, the weather stations and OpenStreetMap.
- The drawings themselves.

**What images may and may not inform:** they describe visible features only. They never support claims about performance, structure or specifications.

**Marking used in this document**
- **Verified:** the data or a drawing states it.
- **Visible:** seen in a photograph or drawing, as a description only.
- **Confirm:** only Carlos can supply it.

---

## Part 1. The editorial system

### Layout

The project page already has the place for this: the **"(The project)"** block between the cover and the technical sheet. It has the label column on the left and the text column in large type on the right. Papagayo 404 uses it today. Two options were built and checked at 1440 px and on mobile.

**Option A: as it is today.** All paragraphs in the text column. It reads well for 150 to 200 words. At 350 or more it becomes a long uninterrupted column, and the left column stays empty.

**Option B (recommended): paragraphs as rows with a quiet margin note.** Each paragraph sits in the text column as before. Beside it, in the label column, there is a small note in the site's existing label style, for example *(The plan)*, *(Upstairs)*, *(Materials)*, *(Climate)*, *(Credits)*.
- **On desktop:** the notes line up with the first line of their paragraph, like marginalia in an architectural monograph.
- **On mobile:** each note stacks above its paragraph.
- **What it adds and what stays:** no new typefaces, colours, cards or icons. It adds two CSS rules and three responsive lines. Papagayo 404, which has no notes, keeps exactly its current layout.
- **What it gives the reader:** someone who wants only the climate or the materials can find them at a glance, while the text still reads as continuous prose.

**Technical details**
- **Data format:** `text.en` and `text.es` in `data/projects.json` accept either a plain paragraph or `{ "note": "...", "p": "..." }`.
- **Code:** the rendering is in `projectPage()` in `scripts/build.mjs`, and the styles are `.proj__note` and `.proj__para` in `site/assets/css/site.css`.
- **Search:** the text is in the initial HTML inside `<main>`, so search and AI crawlers read it without JavaScript.

### Writing rules for every project

- **Length:** 250 to 500 words where the facts allow it, and shorter rather than padded where they do not.
- **Order:** site → concept → plan → upstairs, or the program → materials → climate → credits. Skip any part the facts do not support.
- **Sources:** every figure comes from the data. Every material is either named in the data or visible in a photograph and described only as seen. A climate strategy appears only where it is documented. "Designed for that rhythm" kinds of intent stay modest until Carlos confirms them.
- **Stage stated plainly:** built, under construction, in design, competition entry or study. "Built" never appears for unbuilt work.
- **Credits exactly as on the sheet.** Previous-employer work is never attributed to Studio CAVA alone.
- **Semantic territories only where they are true.** Contemporary tropical architecture, indoor-outdoor living, natural materiality, climate-responsive design, boutique hospitality and modern luxury residential design appear only where the facts support them. No adjectives the facts do not carry.
- **Spanish:** written alongside the English, in *usted* style, with natural architectural Spanish rather than a literal translation.

---

## Part 2. Pilot: Kauhane House

**Where to see it:** `editorial-kauhane` branch → `/projects/kauhane-house/` and `/es/proyectos/kauhane-house/`. To preview: `python3 -m http.server 8765 -d site`.

**Length:** about 470 words in English and 500 in Spanish. That is the text in `<main>` going from 160 words to about 520.

### Proposed narrative (English)

> Kauhane House stands on a sloping lot of 706 m² in Playa Grande, on the Guanacaste coast, where the beach belongs to Las Baulas National Marine Park. The house answers the slope in two parts: a long single-storey wing that follows the ground, and a two-storey volume that rises over the kitchen and dining room. Each carries its own timber roof.
>
> *(The name)* The house carries the name of Ka'uhane, our client's mother. He is from Hawaii and lives in the United States, and over the years of the project he taught us much of what we now know about the islands: their landscape, their culture, and the lanai, the covered porch where so much of island life is lived. He told us, too, that he only began drinking coffee after his mother died, and that small ritual has stayed with him since. The house is quietly shaped by all of this: by Hawaiian culture, by his family, and by the way he spends his days, with yoga and meditation, painting, and the gardens he designs himself.
>
> *(The plan)* The ground floor reads as one sequence along the garden. A garage, a pantry and the stair close the arrival end; the kitchen and dining room, the living room and a guest bedroom follow in a line, each opening through sliding glass doors onto a covered terrace, the house's lanai. Beyond it, a pool and a plunge pool are set in a shallow arc, divided by a narrow catwalk, with an outdoor shower at the edge of the deck. Indoor-outdoor living here is a matter of section rather than gesture: the terrace sits under the upper floor and its balcony, so the line between the living room and the water is a pane of glass and a strip of shade.
>
> *(Upstairs)* Upstairs there is a single room. The main bedroom has its closet and bathroom, a balcony over the pool that looks into the treetops, and a planted terrace beside it. From there the roof of the living room stays in view.
>
> *(Materials)* The palette is short and chosen for the coast. White walls carry deep timber eaves, and the timber continues inside as the ceiling of the living room. On the arrival side, a slatted wood screen and a brick screen stand between the house and the approach; around the pool, a stone-clad wall and dark slate paving meet a garden of gravel, stone and flowering shrubs.
>
> *(Climate)* Playa Grande is dry from December to April and wet from May to November, with about 1,726 mm of rain a year. The house is drawn for that rhythm: open to the garden through the long dry months, sheltered under its eaves and covered terrace through the rains.
>
> *(Credits)* Architecture by Carlos Vinocour and Melissa Araya. The house is built; the photographs are by Ronald Gonzalez.

The Spanish version is in `data/projects.json` on the branch, with the notes *(El nombre)*, *(La planta)*, *(Arriba)*, *(Materiales)*, *(Clima)* and *(Créditos)*.

### Where each statement comes from

| Statement | Basis | Status |
|---|---|---|
| Sloping lot, 706 m², Playa Grande, Guanacaste | Sheet: `siteArea` 706, location. Elevation drawing: "following the slope of the site" | Verified |
| The beach belongs to Las Baulas National Marine Park | Playa Grande town page, local note | Verified (about the place, not the lot) |
| A long single-storey wing and a two-storey volume | Elevation drawing description | Verified |
| The volume rises over the kitchen and dining room | Axonometric section: "the living room, dining and kitchen below, the main bedroom above" | Verified |
| Two timber roofs | Section description: "under two timber roofs" | Verified |
| Garage, pantry, stair, kitchen and dining, living, guest bedroom, outdoor shower, pool, plunge pool, catwalk | Ground floor plan key | Verified |
| Sliding glass doors onto a covered terrace; the terrace under the upper floor and balcony | Photographs 6, 9, 13, 14 and 17 | Visible |
| Pool and plunge pool in a shallow arc, divided by the catwalk | Ground floor plan drawing | Visible in the drawing |
| Main bedroom, closet, bathroom, green terrace, roof over the living room | Upper floor plan key | Verified |
| Balcony that looks into the treetops | Photographs 6 and 22 | Visible |
| "A planted terrace beside it" | `services.json` (Sustainable design): "Kauhane House has a planted terrace on its upper floor" | Verified |
| White walls, timber eaves, timber living-room ceiling, slatted wood screen | Photographs 1, 2, 7, 13 and 15 | Visible |
| Brick screen on the arrival side | Axonometric description: "with the brick screen" | Verified |
| Stone-clad wall, slate paving, gravel and stone garden, flowering shrubs | Photographs 6, 8, 19 and 20 | Visible |
| Dry December to April, 1,726 mm a year | Playa Grande town page (CHIRPS climatology) | Verified |
| "Drawn for that rhythm: open ... sheltered ..." | An interpretation of the plan and section | **Confirm** that this matches the design intent |
| Architecture by Carlos Vinocour and Melissa Araya; built; photographs by Ronald Gonzalez | Sheet | Verified |
| Named for Ka'uhane, the client's mother; the client is from Hawaii and lives in the US; he taught the studio about Hawaiian landscape, culture and the lanai; he began drinking coffee after his mother's death; the house is informed by Hawaiian culture, his family and his life (yoga, meditation, painting, designing his gardens) | Carlos, 2026-12-06 | Confirmed by Carlos |
| "The covered terrace, the house's lanai" | Carlos (the lanai) + photographs of the covered terrace | Confirmed + visible |

**Deliberately left out until confirmed**
- **Orientation:** where north is and where the prevailing breeze comes from. That would support stating cross ventilation through the living room, which is glazed on both long sides in the plan.
- **The planted terrace:** whether it was conceived as a cooling strategy.
- **Structure and construction system.**
- **Timber species**, and whether the screens are teak, which the Sustainable design page uses as a general example.
- **The completion year:** the sheet says 2022, while `index.json` says 2022 to 2023.
- **Interior items** (the carved panels, the furniture): whether they are part of the design or the owners' own.

**Privacy:** the client's first name is left out, following the site's rule that project names never carry a client's name (`data/index.json`). Because the paragraph mentions his mother's death, it is worth a quick yes from him before it goes live.

### Questions for Carlos about Kauhane

1. Is "open to the garden in the dry season, sheltered under the eaves in the rains" a fair statement of the intent?
2. Which way does the garden side face, and did the plan respond to the prevailing breeze?
3. What is the structure (concrete, steel, timber roof framing), and which timber is used?
4. Was the planted terrace a deliberate climate or water strategy?
5. ~~Does "Kauhane" mean something?~~ Answered: Ka'uhane, the client's mother.
6. Was it completed in 2022 or in 2023?

---

## Part 3. Plan for all 14 projects

**Column meanings in the summary table**
- *Words now:* the text currently in `<main>`.
- *Thematic page:* the future thematic homepage where the project belongs as evidence. It is only a proposal until its content is verified.

| # | Project | Stage | Words now | Text possible from verified facts | Thematic page |
|---|---|---|---|---|---|
| 1 | Kauhane House | built | 160 | ~350 (pilot) | Tropical; Luxury & bespoke; Sustainable (planted terrace) |
| 2 | Papagayo 404 | built | 400 | Has text; ~450 with a short addition | Luxury & bespoke |
| 3 | Rancho Cartagena | built | 163 | ~250 | Luxury & bespoke; Tropical |
| 4 | Casa Alcaraván | built | 103 | ~200; ~300 with answers | Tropical |
| 5 | Hangars B | built | 100 | ~120 now; needs answers | (none of the five; Architecture service) |
| 6 | Tragaluz Retreat | construction documents | 193 | ~300 | Boutique hospitality |
| 7 | La Perla | master plan study | 448 | ~350 more | Boutique hospitality / master planning |
| 8 | S3 Houses | schematic design | 149 | ~220 | Tropical |
| 9 | Dawn Patrol Bakery | construction documents | 130 | ~200 | Boutique hospitality |
| 10 | Lean & Green | design development | 103 | ~200 | Boutique hospitality |
| 11 | Negra Mixed Use | schematic design | 110 | ~80; needs answers | Boutique hospitality |
| 12 | Green City, Amacor | construction documents | 105 | ~90; needs answers | Luxury & bespoke |
| 13 | Tree House | design | 102 | ~80; needs answers | Tropical; Sustainable (if confirmed) |
| 14 | Military Museum | competition entry | 155 | ~180 | (none; Studio page) |

**International clients page:** it should draw on services and tools, not on projects. No project's client nationality is documented, and it must not be inferred.

### Per project

For each project:
- **Verified:** what the data or drawings state.
- **Visible:** what can be described from the photographs.
- **Narrative possible now:** what can be written today.
- **Confirm:** what only Carlos can supply.
- **Links:** the services and town pages it should connect to.

#### 2. Papagayo 404 (built, 2020; sheet stage "built", index 2020 to 2023)
- **Verified:**
  - an extension of about 1,100 m² on a lot of 2,900 m²;
  - the house sits on slanted steel columns over dry forest above the bay;
  - the extension covers the entrance sequence, kitchen, living room, two bathrooms, infinity pool with jacuzzi and cryotherapy plunge, sun deck, timber decks and deck walk, a double-height living room behind full-height glass, a sunken fire-pit terrace under a canopy on two raked posts 3.58 m high, an outdoor kitchen over a reflecting pool, and a bathroom closing against an existing wall under the roof projection;
  - credits: architecture by Carlos Vinocour and Melissa Araya, visualisation by Adriana Salvador Luna, photography by John Abrams;
  - published on Architizer, Archinect, Archello and Houzz.
- **Visible:** a white cantilevered house, the shade sail over the sunken lounge, a round plunge pool, a timber wall in the living room.
- **Narrative possible now:** the existing three paragraphs already meet the standard. Add one paragraph on the relation between the existing house and the extension (what was kept, what was added), and convert to the note layout.
- **Confirm:**
  - the extension's brief;
  - whether the shade sail and canopy were placed for the afternoon sun;
  - materials (decking species, the pool tile);
  - the completion year.
- **Links:** Architecture, Construction supervision, Permits; town page: Papagayo.

#### 3. Rancho Cartagena (built, 2021)
- **Verified:**
  - 213 m², built;
  - the plan key: entry, living, dining, kitchen, pantry, guest bathroom, laundry and storage, main bedroom with walk-in closet and bathroom, a second bedroom and bathroom, garage, carport, deck, outdoor shower, catwalk, infinity pool, sun deck, gazebo with barbecue, dry garden;
  - credits: architecture by Carlos Vinocour and Melissa Araya.
- **Visible:** a single-storey pool house under a deep flat roof facing a bay; a two-storey house with an infinity pool on a concrete plinth above dry forest; an open kitchen and living room facing a green valley through full-height glass.
- **Narrative possible now:** site and view; the plan as a central living, dining and kitchen block between two bedroom wings; decks and catwalks out to the pool and gazebo; the deep flat roof and the full-height glass; credits. About 250 words.
- **Confirm:**
  - site area;
  - whether the images are photographs or renders, and by whom;
  - concept;
  - roof and structure;
  - orientation to the bay;
  - whether the "two-storey house" image shows the same project.
- **Links:** Architecture; town page: Flamingo (nearest).

#### 4. Casa Alcaraván (built, 2015)
- **Verified:**
  - a 200 m² house on a 520 m² lot in Playa Grande, built in 2015;
  - credits: **Melissa Araya**.
- **Visible:** single storey, timber facade, a long low roof, a dry garden; at dusk, the timber eave and louvres lit from inside; the kitchen and dining under a timber ceiling with a solid wood island and high louvred windows; a solid wood desk facing sliding doors to the pool; bathrooms in polished concrete. There is a day and night comparison.
- **Narrative possible now:** the long low roof and timber facade; the high louvred windows; the interior's timber and polished concrete; the pool. About 200 words.
- **Confirm:**
  - **attribution context:** Melissa Araya's own project, a studio project, or a previous practice. This decides how the credit line is phrased;
  - whether the louvres provide ventilation;
  - timber species;
  - photographer.
- **Links:** Architecture, Interiors; town page: Playa Grande.

#### 5. Hangars B (built, 2024)
- **Verified:**
  - aviation and mixed use, 1,048 m² on 5,379 m², Huacas, built;
  - credits: architecture by Carlos Vinocour and Melissa Araya, engineering by Pattoni Ingenieros.
- **Visible:** a two-storey hangar building marked 01 with a deep roof over open bays; a dark perforated screen facade with an exterior stair under a floating roof.
- **Narrative possible now:** too little for 250 words without answers.
- **Confirm:**
  - the program (how many hangars, what the "mixed use" is);
  - the structure (steel spans);
  - materials of the perforated screen;
  - whether the images are photographs or renders.
- **Links:** Architecture, Construction supervision; town page: Flamingo.

#### 6. Tragaluz Retreat (construction documents, 2022 to 2023)
- **Verified:**
  - a hotel, 243 m² on a 1,239 m² lot, Playa Negra;
  - the site plan: drop-off and lobby by the road, restaurant, kitchen and outdoor cinema in the middle, five cabins with plunge pools along a row of trees, yoga deck, outdoor dining, parking;
  - the Welcome House plan: living and home office on one side of the entrance passage, kitchen and dining on the other, storage, laundry, and a **porous wall** facing the drop-off;
  - five design iterations dated May 2022;
  - credits: architecture by Carlos Vinocour and Melissa Araya, visualisation by Adriana Salvador Luna.
- **Visible (renders):** a pavilion with a timber deck and reflecting pool; a boardwalk to a pavilion with a perforated screen wall; a low white house with a timber-clad wall under a wide roof.
- **Narrative possible now:** the long lot organised from public (road) to private (the cabins under the trees); the Welcome House; the iterations as design process; it must state that the project is not built. About 300 words.
- **Confirm:**
  - "boutique hotel" as the client's program;
  - what the porous wall does;
  - cabin sizes;
  - current status.
- **Links:** Master planning, Architecture, Interiors; town page: Playa Negra.

#### 7. La Perla (master plan study, 2021, not built)
- **Verified:**
  - a 5.7 ha condominium at Matapalo on the road to Bahía Pirata, 7,120 m² planned;
  - site analysis (height, slope, drainage);
  - amenities with areas: clubhouse, lookout, bathhouse, garden kitchen, and the rest;
  - house types.
- **Narrative possible now:** the page already has the richest data, but in the interactive matrix. Write 300 to 350 words that put the analysis and the plan in prose: reading the land, the loop road, where the shared buildings sit and why.
- **Confirm:** the design principles of the house types.
- **Links:** Master planning, Lot study; town page: Flamingo.

#### 8. S3 Houses (schematic design, 2021)
- **Verified:**
  - four houses in a row down a narrow sloping lot in Playa Langosta, each with its own pool, reached from a shared entrance at the top, 550 m² in all;
  - plans of houses A to D on two levels with their rooms;
  - credits: architecture by Carlos Vinocour and Melissa Araya.
- **Visible (render):** a stepped two-storey house on a dry hillside with a plunge pool.
- **Narrative possible now:** the stepping section; the four houses as variations; privacy between pools. About 220 words, stating the design stage.
- **Confirm:** site area; whether it will proceed.
- **Links:** Master planning, Architecture; town page: Tamarindo.

#### 9. Dawn Patrol Bakery (construction documents, 2021 to 2022)
- **Verified:**
  - a 161 m² bakery and café in Tamarindo;
  - the plan: entrance and terrace, a lounge along a long diagonal wall, counter, kitchen, office, cold room, ramp;
  - credits: architecture by Carlos Vinocour and Melissa Araya.
- **Visible (renders):** a timber and stone counter, rattan or woven pendant lamps, timber panelling, sofas and ceiling fans.
- **Narrative possible now:** the diagonal wall as the organising move; the interior palette. About 200 words, stating the stage.
- **Confirm:** whether it was built; the concept behind the diagonal.
- **Links:** Interiors, Architecture; town page: Tamarindo.

#### 10. Lean & Green (design development, 2021)
- **Verified:**
  - a 200 m² restaurant and grocery in La Jolla, California;
  - credits: architecture by Carlos Vinocour and Melissa Araya, visualisation by Adriana Salvador Luna.
- **Visible (renders):** an open-air health bar under a sail shade; timber tables; a canopy of hanging plants; timber produce shelves; a Grab & Go wall; low concrete screens; black steel glazing; a green-tiled bar.
- **Narrative possible now:** the program in sequence (order, grocery, terrace); materials. About 200 words, stating design development.
- **Confirm:** the client brief (without the client's name); whether it was built.
- **Links:** Interiors.

#### 11. Negra Mixed Use (schematic design, 2022)
- **Verified:** mixed use, about 300 m², Playa Negra; credits: architecture by Carlos Vinocour and Melissa Araya.
- **Visible (render):** a two-storey timber and glass building lit at dusk.
- **Narrative possible now:** under 100 words.
- **Confirm:** the program, the site and the concept.
- **Links:** Architecture; town page: Playa Negra.

#### 12. Green City, Amacor (construction documents, 2022 to 2024)
- **Verified:**
  - a 656 m² house on 791 m² in Green City, San Rafael, Alajuela;
  - credits: architecture by Carlos Vinocour and **Gastón Cordero**, engineering by Pattoni Ingenieros.
- **Visible (render):** a double-height living room with a stair, a timber kitchen and courtyard light.
- **Narrative possible now:** under 100 words.
- **Confirm:**
  - the program and the courtyard concept;
  - the Central Valley climate response;
  - whether it is under construction.
- **Links:** Architecture; town page: Santa Ana (nearest), but confirm that is a fair pairing.

#### 13. Tree House (design, 2024)
- **Verified:** a 75 m² cabin on 210 m² at Las Ventanas, Playa Grande; credits: architecture by Carlos Vinocour and Melissa Araya, visualisation by Emanuel Baizán.
- **Visible (render):** a timber cabin cantilevered over a forested hillside.
- **Confirm (blocking):** `index.json` asks whether this is "the 2020 tree house (72 m²) or Casa 77 (2023)". Nothing should be written until that is settled. After that: structure, how it touches the ground, and the trees kept.
- **Links:** Architecture; town page: Playa Grande.

#### 14. Military Museum (competition entry, 2018)
- **Verified:**
  - a competition entry in Italy;
  - the roof began with sails ("light cloth held in tension, curving two ways at once"), with three cited historic yacht photographs as inspiration;
  - credits: design by Carlos Vinocour and Joshua Chaves, visualisation by Emanuel Baizán.
- **Visible (render):** a tensile canopy on a headland above a bay with islands.
- **Narrative possible now:** the sail as the idea; the tensile canopy; the competition context. About 180 words.
- **Confirm (blocking for place names):**
  - the site: Isola della Maddalena is marked as a placeholder;
  - the competition's name and organiser;
  - **whether it was done at Studio CAVA, AVARQ or a previous practice**, which decides how the credit line is phrased.
- **Links:** Studio page (competitions).

### Order of work

1. **Kauhane House:** approve the pilot, the layout and the six answers.
2. **Built work:** Papagayo 404, Rancho Cartagena and Casa Alcaraván first, then Hangars B. These carry the most weight as evidence, for search and for the Luxury and Tropical thematic pages.
3. **Projects with drawings:** Tragaluz, La Perla, S3 Houses, Dawn Patrol. Enough is documented to write now.
4. **Projects blocked on answers:** Negra, Green City, Tree House, Lean & Green, Military Museum. Written once the answers arrive.

**After the pilot:** the Multi-Expression Homepage phase starts with Luxury & Bespoke. It will draw its project evidence from these narratives rather than repeat the same facts on two pages.

---

## Part 4. Status on 2026-12-06: all 14 projects have a narrative (branch `editorial-portfolio`, not deployed)

Kauhane House is live. The other 13 are written in both languages with the same margin-note layout. Each text holds only what the sheet, the plan keys, the drawing descriptions and the images show; the Spanish was written first, with the vocabulary the site's plans already use.

| Project | Words EN / ES | What the text covers | Left out until Carlos confirms |
|---|---|---|---|
| Papagayo 404 | 208 / 216 | Its existing text, unchanged, now with notes | The brief, materials, completion year |
| La Perla | 244 / 247 | Reading the land, the road, the 33 houses by type, the four shared buildings; says it is not built | Design principles of the house types |
| Tragaluz Retreat | 178 / 186 | The sequence from the road, the Welcome House, the five rounds of May 2022; says construction documents | What the porous wall does, cabin sizes, current status |
| Casa Alcaraván | 149 / 165 | The roof and louvres, the interiors; credited to Melissa Araya, built 2015 | How to phrase the credit (studio or earlier practice), whether the louvres ventilate, photographer |
| S3 Houses | 148 / 165 | The four houses down the slope, how A differs from B, C and D; says schematic design | Site area |
| Rancho Cartagena | 145 / 156 | The plinth and the view, the three-part plan, the decks and pool, the roof | Site area, structure, photographs or renders |
| Lean & Green | 123 / 140 | The open-air bar, the grocery and grab-and-go walls; says design development | The brief, whether it was built |
| Dawn Patrol Bakery | 98 / 108 | The diagonal wall, the plan, the interior; says construction documents | Whether it was built |
| Military Museum | 97 / 109 | The sails, the four yacht photographs, the canopy; says "in Italy" only | The site (Isola della Maddalena is a placeholder), the competition's name, where it was done |
| Hangars B | 95 / 95 | The two-storey buildings, the open bay, the screens; built 2024 | The program, structure, photographs or renders |
| Green City, Amacor | 70 / 69 | What the image shows; says construction documents | The program, the courtyard concept |
| Tree House | 63 / 64 | What the image shows; says "in design", gives no year | Which tree house it is (2020 or Casa 77, 2023) |
| Negra Mixed Use | 56 / 62 | What the image shows; says schematic design | The program and the concept |

The five shortest (Hangars B, Green City, Tree House, Negra, and Dawn Patrol to a degree) are short because the data is short. They grow when the answers arrive.
