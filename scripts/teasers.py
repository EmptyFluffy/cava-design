"""Make the WebP sizes for the projects shown before they have a page (data/teasers.json).

    python3 scripts/teasers.py [source-folder]

Source folder: one folder per teaser ("folder"), default ~/Desktop/CAVA/Proyectos. A frame may crop its file
("crop": [left, top, right, bottom], for a sheet of several views). Writes
site/assets/img/teasers/<key>/<n>-1600.webp, -1200.webp and -800.webp and data/teaser-sizes.json.

The files are encoded again from the pixels, so they keep nothing of the source's metadata. Each carries its own
XMP instead: title, description, place, and Studio CAVA as creator and rights holder.
"""
import json, os, sys
from datetime import date
from xml.sax.saxutils import escape
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = os.path.expanduser(sys.argv[1] if len(sys.argv) > 1 else '~/Desktop/CAVA/Proyectos')
data = json.load(open(os.path.join(ROOT, 'data', 'teasers.json')))

def xmp(meta, alt):
    m = {k: escape(v) for k, v in meta.items()}
    year = date.today().year
    return f'''<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
 <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about=""
    xmlns:dc="http://purl.org/dc/elements/1.1/"
    xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/"
    xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/"
    xmlns:Iptc4xmpCore="http://iptc.org/std/Iptc4xmpCore/1.0/xmlns/"
    xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/"
    photoshop:City="{m['city']}" photoshop:State="{m['region']}" photoshop:Country="{m['country']}"
    photoshop:Credit="Studio CAVA" xmpRights:Marked="True" xmpRights:WebStatement="https://cava.design/">
   <dc:title><rdf:Alt><rdf:li xml:lang="x-default">{m['title']}</rdf:li></rdf:Alt></dc:title>
   <dc:description><rdf:Alt><rdf:li xml:lang="x-default">{escape(alt)}. {m['description']}</rdf:li></rdf:Alt></dc:description>
   <dc:creator><rdf:Seq><rdf:li>Studio CAVA</rdf:li></rdf:Seq></dc:creator>
   <dc:rights><rdf:Alt><rdf:li xml:lang="x-default">© {year} Studio CAVA</rdf:li></rdf:Alt></dc:rights>
   <Iptc4xmpCore:Location>{m['city']}</Iptc4xmpCore:Location>
   <Iptc4xmpExt:LocationShown><rdf:Bag><rdf:li rdf:parseType="Resource">
    <Iptc4xmpExt:City>{m['city']}</Iptc4xmpExt:City><Iptc4xmpExt:ProvinceState>{m['region']}</Iptc4xmpExt:ProvinceState><Iptc4xmpExt:CountryName>{m['country']}</Iptc4xmpExt:CountryName>
   </rdf:li></rdf:Bag></Iptc4xmpExt:LocationShown>
  </rdf:Description>
 </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>'''.encode('utf-8')

sizes = {}
for t in data['teasers']:
    out = os.path.join(ROOT, 'site', 'assets', 'img', 'teasers', t['key'])
    os.makedirs(out, exist_ok=True)
    for n, fr in enumerate(t['frames'], 1):
        img = Image.open(os.path.join(src, t['folder'], fr['file'])).convert('RGB')
        if fr.get('crop'):
            img = img.crop(tuple(fr['crop']))
        meta = xmp(t['meta'], fr['alt']['en'])
        for w in (1600, 1200, 800):
            r = img.copy()
            r.thumbnail((w, w * 2), Image.LANCZOS)
            r.save(os.path.join(out, f'{n}-{w}.webp'), 'WEBP', quality=80 if w >= 1200 else 78, method=6, xmp=meta)
            if w == 1600:
                sizes[f"{t['key']}/{n}"] = [r.width, r.height]
json.dump(sizes, open(os.path.join(ROOT, 'data', 'teaser-sizes.json'), 'w'), indent=1)
print(json.dumps(sizes))
