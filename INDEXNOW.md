# IndexNow / crawl health

Production is the **Cloudflare Pages** direct-upload project `cava-design` (no Git connection). The legacy GitHub Pages workflow is not the production deployment for cava.design. Do not notify search engines merely because GitHub Pages built successfully.

After pulling the latest main and confirming the local working tree is clean, use the existing authenticated Cloudflare deployment procedure (Wrangler, project cava-design, production branch main). Verify the public key file and new llms.txt on cava.design.

```bash
python3 scripts/indexnow.py --priority
python3 scripts/indexnow.py --all
# One explicit initial submission if requested; priority URLs first, others in a second batch.
python3 scripts/indexnow.py --all --submit
# Subsequent deploys: only canonical URLs changed, added or deleted since previous production commit:
python3 scripts/indexnow.py --changed-from PREVIOUS_PRODUCTION_COMMIT_SHA --submit
```

The submission command verifies the live key, live sitemap, HTTP status, canonical and noindex before notifying; logs HTTP 200 or 202 as accepted (not indexed). Never schedule --all repeatedly. For unchanged pages use the sitemap in Bing Webmaster Tools instead of redundant submissions. No API secret is required: the IndexNow verification key is intentionally public. Keep Cloudflare Crawler Hints enabled; check AI Crawl Control and Bing Webmaster Tools for actual crawler requests and index coverage.

2026-12-18 initial live crawl: all 246 sitemap URLs returned HTTP 200, self-canonical, matching sitemap language alternatives, title and H1, no noindex and parseable JSON-LD where present (236 pages). 10 index/list/privacy pages did not include JSON-LD, which is not an indexing error. All sitemap URLs were linked from at least one crawled page. This is a technical sample, not a guarantee of search-engine indexation or AI citations.
