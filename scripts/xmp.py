"""XMP for the images the site serves: title, description, place, and Studio CAVA as creator and rights holder.
Used by scripts/images.py (a project with "xmp": true) and scripts/teasers.py. The WebP files are encoded again
from the pixels, so this is the only metadata they carry."""
from datetime import date
from xml.sax.saxutils import escape

def xmp(title, description, city, region, country):
    t, d, c, r, n = (escape(x) for x in (title, description, city, region, country))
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
    photoshop:City="{c}" photoshop:State="{r}" photoshop:Country="{n}"
    photoshop:Credit="Studio CAVA" xmpRights:Marked="True" xmpRights:WebStatement="https://cava.design/">
   <dc:title><rdf:Alt><rdf:li xml:lang="x-default">{t}</rdf:li></rdf:Alt></dc:title>
   <dc:description><rdf:Alt><rdf:li xml:lang="x-default">{d}</rdf:li></rdf:Alt></dc:description>
   <dc:creator><rdf:Seq><rdf:li>Studio CAVA</rdf:li></rdf:Seq></dc:creator>
   <dc:rights><rdf:Alt><rdf:li xml:lang="x-default">© {year} Studio CAVA</rdf:li></rdf:Alt></dc:rights>
   <Iptc4xmpCore:Location>{c}</Iptc4xmpCore:Location>
   <Iptc4xmpExt:LocationShown><rdf:Bag><rdf:li rdf:parseType="Resource">
    <Iptc4xmpExt:City>{c}</Iptc4xmpExt:City><Iptc4xmpExt:ProvinceState>{r}</Iptc4xmpExt:ProvinceState><Iptc4xmpExt:CountryName>{n}</Iptc4xmpExt:CountryName>
   </rdf:li></rdf:Bag></Iptc4xmpExt:LocationShown>
  </rdf:Description>
 </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>'''.encode('utf-8')
