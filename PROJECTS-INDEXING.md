# Why `/projects/` may not be indexed: investigation

**Date:** 2026-12-06
**Production:** commit `bdbe485a`
**Evidence:** curl requests against production and the generated HTML.

**Labels used below**
- **Verified:** reproduced with a request or found in the HTML.
- **Possible explanation:** consistent with the evidence, but only Google Search Console can confirm it.

**What is missing:** I do not have Google Search Console data. To turn the possible explanations into a diagnosis, please export:
- the URL Inspection result for `/projects/`, with its coverage state ("Crawled – currently not indexed", "Discovered – currently not indexed", "Duplicate, Google chose different canonical", "Soft 404", and so on);
- the **Pages → Why pages aren't indexed** report, with the URLs grouped under each reason. This covers the 41 URLs.

## 1. Checks on `/projects/`

| Check | Result | Status |
|---|---|---|
| HTTP status | `200`, served directly with no redirect. `/projects` and `/projects/index.html` answer `308` to `/projects/`, in one hop. | Verified |
| Canonical | `<link rel="canonical" href="https://cava.design/projects/">`, which is the page itself. No page anywhere declares `/projects/` as its canonical or points its own canonical at it. | Verified |
| Robots | No `<meta name="robots">`, no `X-Robots-Tag` header, and `robots.txt` allows everything | Verified |
| Sitemap | Listed, with `hreflang` en, es and x-default | Verified |
| Internal links | Linked from the main navigation and footer of every page (118 pages), and from the home page. It is the "Projects" item. | Verified |
| Content in the initial HTML | All 14 project links are plain `<a href>` in the HTML, with name, type, place and image. No JavaScript is needed to discover them. | Verified |
| English and Spanish | `/es/proyectos/` mirrors it, and the `hreflang` pairs are reciprocal | Verified |
| Simulated user agents | Googlebot, Bingbot, OAI-SearchBot and a browser get the same 200 response and the same size | Verified, but locally: this does not show what Google's verified crawler receives |
| Amount of text | **129 words** in `<main>`: the heading, the count "(14)", a link to the index, and 14 lines of "name, type, place". No introduction. | Verified |
| Structured data | **None** on `/projects/`. The project index carries CollectionPage and Dataset; the project pages carry BreadcrumbList and CreativeWork. | Verified |

## 2. `/projects/` and `/projects/index/`

**They are not duplicates in any technical sense (Verified).** Each has its own canonical, title, description and HTML:

| | `/projects/` | `/projects/index/` |
|---|---|---|
| Title | Contemporary Tropical Architecture Projects \| Studio CAVA | Residential & Hospitality Projects in Costa Rica \| CAVA |
| Content | 14 image cards | A table of all 42 projects |
| Words in `<main>` | 129 | 868 |
| Structured data | None | CollectionPage, Dataset |
| Pages linking to it | 118 | 2 |

**They do overlap in substance (possible explanation).** The index already names, with richer data, every project the portfolio shows, plus 28 more. Seen without its images, `/projects/` adds little text that the index does not have. Google often leaves pages like that out as "Crawled – currently not indexed". It can also report a thin, image-led page as "Soft 404", although a page with 14 working links is a weak candidate for that.

**A routing quirk (Verified, low impact).** `/projects/` is served from `site/projects/index.html`, while the project index lives in a folder named `/projects/index/`. As a result, `https://cava.design/projects/index` without the trailing slash redirects to **`/projects/`**, not to `/projects/index/`. No internal link uses that form; all of them end with `/`. A crawler that normalises the URL could still briefly tie the two addresses together. Fixing this means moving a URL, so it **needs your approval**, and it is not urgent.

## 3. Other possible explanations

- **Recent change.** The page's title changed on 2026-12-06 (the approved SEO update). Whatever Google saw at the time of the inspection may predate that.
- **Crawl budget and priority.** Google indexes a share of what it crawls on a young site, about two months old. 210 indexed out of the 251 URLs it knows is a normal ratio for that age.
- **Extra known URLs.** Google knows about 251 URLs, but the sitemap lists 232. The other 19 are likely to include:
  - the four redirect stubs, which are `noindex` by design;
  - the http and www variants, which redirect;
  - `/projects/index.csv` and `.json`;
  - the old `/cdn-cgi/l/email-protection` addresses, which returned 404 until today's fix.

  Several of the 41 "not indexed" URLs are probably these, which would be correct behaviour rather than a problem. The export will show it.

## 4. All public project routes

The same checks on the 28 project pages (14 in English, 14 in Spanish) are in `TECHNICAL-SEO-AUDIT.md`, section 5:
- all return 200, are self-canonical and are in the sitemap;
- all have content in the initial HTML, no robots directive and crawlable links;
- the Spanish pages pair with the English ones.

**No technical defect was found.** The variable that differs is the amount of text: 100 to 200 words, and 400 on Papagayo 404. That is what the editorial plan addresses.

## 5. Recommendations (need approval; nothing was changed)

1. **Add 2 or 3 factual sentences of introduction to `/projects/`** (and `/es/proyectos/`), drawn from the data. For example, how many projects, which types, where, how many are built, and what the index adds. It would sit under the "Projects" heading in the existing label and text style. This is visible copy, so it is for you to approve.
2. **Add CollectionPage, ItemList and BreadcrumbList structured data to `/projects/`**, listing the 14 project URLs. It is invisible, builds only from existing data, and tells search engines the page is the portfolio hub. It is a small technical change I can make in its own commit.
3. **Make the two pages complement each other on the page itself.** The portfolio would present the 14 documented projects with their narratives (after the editorial enrichment); the index would remain the complete record of 42. The link from one to the other already exists.
4. **Do not request indexing again until the export arrives.** Requesting indexing does not change why Google left the page out.
5. **Optional, needs approval: resolve the `/projects/index` collision.** Either serve the portfolio from a folder that does not clash, or add a rule so that `/projects/index` goes to `/projects/index/`. No existing URL would change.
