#!/usr/bin/env python3
"""Hero diptychs for the thematic pages (data/expressions.json "hero"): two photos side by side as one slide,
and stacked for a portrait screen, exactly as scripts/images.py makes the home's. Only diptychs whose files do not
exist yet are made, so the home's images and every other file stay untouched.

    python3 scripts/hero-mixes.py [~/Desktop/CAVA/Proyectos]

Needs Pillow. Writes site/assets/img/hero/<id>-{800,1600}.webp and <id>-p-{800,1600}.webp and adds their sizes
to data/image-sizes.json.
"""
import json
import os
import sys

from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
src = os.path.expanduser(sys.argv[1] if len(sys.argv) > 1 else '~/Desktop/CAVA/Proyectos')
data = json.load(open(os.path.join(ROOT, 'data', 'projects.json'), encoding='utf-8'))
expr = json.load(open(os.path.join(ROOT, 'data', 'expressions.json'), encoding='utf-8'))
sizes_path = os.path.join(ROOT, 'data', 'image-sizes.json')
sizes = json.load(open(sizes_path))
by_slug = {p['slug']: p for p in data['projects']}
out = os.path.join(ROOT, 'site', 'assets', 'img', 'hero')
os.makedirs(out, exist_ok=True)

GROUND, GAP = (8, 8, 7), 16                             # as in images.py: --black, 0.5% of the 3200 px master


def mix_id(keys):
    slugs = {k.split('/')[0] for k in keys}
    return '-'.join([keys[0].replace('/', '-')] + [k.split('/')[1] for k in keys[1:]]) if len(slugs) == 1 else '-'.join(k.replace('/', '-') for k in keys)


def crop_to(img, ratio, fy):
    w, h = img.size
    if w / h > ratio:
        nw = round(h * ratio); x = (w - nw) // 2
        return img.crop((x, 0, x + nw, h))
    nh = round(w / ratio); y = round((h - nh) * fy)
    return img.crop((0, y, w, y + nh))


made = 0
for x in expr['expressions']:
    for e in x.get('hero', []):
        if not isinstance(e, dict):
            continue
        keys, fys = e['mix'], e.get('fy', [0.5] * len(e['mix']))
        mid = mix_id(keys)
        if all(os.path.exists(os.path.join(out, f'{mid}{t}-{w}.webp')) for t in ('', '-p') for w in (800, 1600)):
            continue
        srcs = []
        for k in keys:
            slug, n = k.split('/'); p = by_slug[slug]
            srcs.append(Image.open(os.path.join(src, p['folder'], p['images'][int(n) - 1]['file'])).convert('RGB'))
        for tall, (W, H) in ((False, (3200, 1800)), (True, (1800, 3200))):
            canvas = Image.new('RGB', (W, H), GROUND)
            if tall:
                ch = (H - GAP) // 2
                for i, (im, fy) in enumerate(zip(srcs, fys)):
                    canvas.paste(crop_to(im, W / ch, fy).resize((W, ch), Image.LANCZOS), (0, i * (ch + GAP)))
            else:
                cw = (W - GAP) // 2
                for i, (im, fy) in enumerate(zip(srcs, fys)):
                    canvas.paste(crop_to(im, cw / H, fy).resize((cw, H), Image.LANCZOS), (i * (cw + GAP), 0))
            name = mid + ('-p' if tall else '')
            for w in (1600, 800):
                r = canvas.resize((w, round(H * w / W)), Image.LANCZOS)
                r.save(os.path.join(out, f'{name}-{w}.webp'), 'WEBP', quality=80 if w >= 1200 else 78, method=6)
                if w == 1600:
                    sizes[f'hero/{name}'] = [r.width, r.height]
        made += 1
        print('made', mid)
json.dump(sizes, open(sizes_path, 'w'), indent=1)
print(made, 'diptych(s) made')
