#!/usr/bin/env python3
"""Notify Bing about canonical CAVA pages. Dry run unless --submit is used."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import subprocess
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "site"
ORIGIN = "https://cava.design"
HOST = "cava.design"
KEY = "641585b3c242e62c4b17893e459f7b92"  # Public IndexNow verification token.
ENDPOINT = "https://api.indexnow.org/indexnow"
NS = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
PRIORITY_PATHS = (
    "/international-clients/", "/es/clientes-internacionales/",
    "/luxury-architecture/", "/es/arquitectura-de-lujo/",
    "/tropical-architecture/", "/es/arquitectura-tropical/",
    "/boutique-hospitality/", "/es/hoteleria-boutique/",
    "/tools/cost-estimator/rental-villa-tamarindo/",
    "/es/herramientas/estimador-de-costos/villa-de-alquiler-tamarindo/",
    "/tools/cost-estimator/family-house-escazu/",
    "/es/herramientas/estimador-de-costos/casa-familiar-escazu/",
    "/tools/cost-estimator/luxury-house-papagayo/",
    "/es/herramientas/estimador-de-costos/casa-de-lujo-papagayo/",
    "/tools/cost-estimator/small-house-uvita/",
    "/es/herramientas/estimador-de-costos/casa-pequena-uvita/",
    "/tools/cost-estimator/beach-house-nosara/",
    "/es/herramientas/estimador-de-costos/casa-de-playa-nosara/",
    "/", "/es/", "/studio/", "/es/estudio/",
)
PRIORITY = {ORIGIN + path for path in PRIORITY_PATHS}

def sitemap(xml):
    root = ET.fromstring(xml)
    if root.tag != NS + "urlset":
        raise ValueError("Expected canonical URL sitemap")
    urls = {x.findtext(NS + "loc") for x in root.findall(NS + "url")}
    if not urls or not all(u and u.startswith(ORIGIN + "/") and "?" not in u and "#" not in u for u in urls):
        raise ValueError("Invalid or noncanonical sitemap URLs")
    return urls

class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.canonical = []
        self.noindex = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "link" and a.get("rel") == "canonical":
            self.canonical.append(a.get("href"))
        if tag == "meta" and a.get("name", "").lower() in ("robots", "bingbot") and "noindex" in a.get("content", "").lower():
            self.noindex = True

def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "CAVA-SEO-Health/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status, r.geturl(), r.headers, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.geturl(), e.headers, b""

def verify(url, deleted=False):
    try:
        status, final, headers, body = fetch(url)
        if deleted:
            return url, status in (404, 410), str(status)
        p = Page()
        p.feed(body.decode("utf-8", errors="replace"))
        ok = status == 200 and final == url and p.canonical == [url] and not p.noindex and "noindex" not in headers.get("X-Robots-Tag", "").lower()
        return url, ok, str(status) if ok else f"HTTP {status}, final={final}, canonical={p.canonical}, noindex={p.noindex}"
    except Exception as exc:
        return url, False, str(exc)

def from_diff(base, current):
    if not re.fullmatch(r"[0-9a-f]{40}", base):
        raise ValueError("Expected full commit SHA")
    paths = subprocess.check_output(["git", "diff", "--name-only", base, "HEAD", "--", "site/"], cwd=ROOT, text=True).splitlines()
    old = sitemap(subprocess.check_output(["git", "show", f"{base}:site/sitemap.xml"], cwd=ROOT))
    mapped = set()
    for path in paths:
        if path.startswith("site/") and path.endswith("index.html"):
            mapped.add(ORIGIN + "/" + path[len("site/"):-len("index.html")])
    return (mapped & current) | (current - old), old - current

def send(batch):
    if not batch:
        return
    payload = {"host": HOST, "key": KEY, "keyLocation": f"{ORIGIN}/{KEY}.txt", "urlList": sorted(batch)}
    req = urllib.request.Request(ENDPOINT, data=json.dumps(payload).encode(), headers={"Content-Type": "application/json; charset=utf-8"}, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=45) as resp:
            code = resp.status
            response = resp.read().decode(errors="replace")
    except urllib.error.HTTPError as exc:
        code = exc.code
        response = exc.read().decode(errors="replace")
    print(f"IndexNow HTTP {code}; {len(batch)} URLs; {response[:300]}", flush=True)
    if code not in (200, 202):
        raise SystemExit("IndexNow not accepted")
    print(json.dumps(sorted(batch), ensure_ascii=False), flush=True)

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    modes = ap.add_mutually_exclusive_group(required=True)
    modes.add_argument("--priority", action="store_true", help="New or recently updated thematic and residential landings.")
    modes.add_argument("--all", action="store_true", help="Explicit one-time submission of all verified sitemap URLs; do not schedule.")
    modes.add_argument("--changed-from", help="Submit changed/new canonical HTML and removed sitemap URLs since a full commit SHA.")
    ap.add_argument("--submit", action="store_true", help="Actually notify IndexNow after live verification.")
    args = ap.parse_args()
    local = sitemap((SITE / "sitemap.xml").read_bytes())
    if args.changed_from:
        current, deleted = from_diff(args.changed_from, local)
    else:
        current, deleted = (local & PRIORITY if args.priority else local), set()
    print(f"Planned: {len(current)} current, {len(deleted)} removed, {len(current & PRIORITY)} priority.")
    if not args.submit:
        print("\n".join(sorted(current | deleted)))
        return
    if not current and not deleted:
        print('No changed canonical URLs; no submission needed.')
        return
    # Never submit preview URLs, and do not submit until the production key exists.
    key_url = f"{ORIGIN}/{KEY}.txt"
    for attempt in range(6):
        try:
            status, final, _, body = fetch(key_url)
            if status == 200 and final == key_url and body.decode().strip() == KEY:
                break
        except Exception:
            pass
        if attempt == 5:
            raise SystemExit("Production key not verified; no URLs sent.")
        time.sleep(20)
    prod = sitemap(fetch(ORIGIN + "/sitemap.xml")[3])
    if not current <= prod or deleted & prod:
        raise SystemExit("Production sitemap differs from deployment; no URLs sent.")
    with ThreadPoolExecutor(max_workers=8) as pool:
        verified = list(pool.map(lambda url: verify(url, False), sorted(current)))
        removed = list(pool.map(lambda url: verify(url, True), sorted(deleted)))
    good = {url for url, ok, _ in verified + removed if ok}
    bad = [(u, why) for u, ok, why in verified + removed if not ok]
    for u, why in bad:
        print(f"SKIPPED {u}: {why}")
    send(good & PRIORITY)
    send(good - PRIORITY)
    if bad:
        raise SystemExit(f"{len(bad)} URLs not eligible; see skipped rows.")
    print("Accepted submission does not establish indexing.")

if __name__ == "__main__":
    main()
