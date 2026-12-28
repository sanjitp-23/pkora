"""Turns words into drawn lettering with circuit traces cut into each letter.

Needs: pip install fonttools brotli pillow      Run: python art/lettering.py
Font: Dosis ExtraBold (SIL Open Font License, free for commercial use).
"""
import json, math, random
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from PIL import Image, ImageDraw

F = TTFont('node_modules/@fontsource/dosis/files/dosis-latin-800-normal.woff2')
GS, CMAP = F.getGlyphSet(), F.getBestCmap()
CAP = 700 if 'OS/2' not in F else F['OS/2'].sCapHeight


def flatten(name, sx, sy, dx, dy):
    """Glyph outline as polygons, for testing what is inside a letter."""
    rec = DecomposingRecordingPen(GS)
    GS[name].draw(TransformPen(rec, (sx, 0, 0, sy, dx, dy)))
    polys, cur, p = [], [], None
    for op, a in rec.value:
        if op == 'moveTo': cur = [a[0]]; p = a[0]
        elif op == 'lineTo': cur.append(a[0]); p = a[0]
        elif op == 'qCurveTo':
            pts = list(a)
            for i in range(len(pts) - 1):
                c = pts[i]
                e = pts[i + 1] if i == len(pts) - 2 else ((c[0] + pts[i + 1][0]) / 2, (c[1] + pts[i + 1][1]) / 2)
                for k in range(1, 9):
                    t = k / 8
                    cur.append(tuple((1 - t) ** 2 * p[j] + 2 * t * (1 - t) * c[j] + t * t * e[j] for j in (0, 1)))
                p = e
        elif op == 'curveTo':
            c1, c2, e = a
            for k in range(1, 11):
                t = k / 10
                cur.append(tuple((1 - t) ** 3 * p[j] + 3 * t * (1 - t) ** 2 * c1[j] + 3 * t * t * (1 - t) * c2[j] + t ** 3 * e[j] for j in (0, 1)))
            p = e
        elif op in ('closePath', 'endPath'): polys.append(cur)
    return polys


def word(text, height, squeeze, gap, space, cuts, seed):
    rnd = random.Random(seed)
    sy = height / CAP
    sx = sy * squeeze
    x, letters = 0.0, []
    for ch in text:
        if ch == ' ':
            x += space
            continue
        name = CMAP[ord(ch)]
        polys = flatten(name, sx, -sy, 0, height)
        lo = min(p[0] for q in polys for p in q)
        hi = max(p[0] for q in polys for p in q)
        dx = x - lo
        pen = SVGPathPen(GS, ntos=lambda v: f'{v:.1f}'.rstrip('0').rstrip('.'))
        GS[name].draw(TransformPen(pen, (sx, 0, 0, -sy, dx, height)))
        # Inside test, drawn 2x. Non-zero winding is close enough with xor for these simple glyphs.
        W, H = int((hi - lo) * 2) + 8, int(height * 2) + 24
        m = Image.new('1', (W, H))
        from PIL import ImageChops
        for q in polys:
            one = Image.new('1', (W, H))
            ImageDraw.Draw(one).polygon([((a - lo) * 2 + 4, b * 2 + 12) for a, b in q], fill=1)
            m = ImageChops.logical_xor(m, one)
        px = m.load()
        inside = lambda a, b: 0 <= int(a * 2 + 4) < W and 0 <= int(b * 2 + 12) < H and bool(px[int(a * 2 + 4), int(b * 2 + 12)])
        clear = lambda a, b, r: all(inside(a + math.cos(t * math.pi / 6) * r, b + math.sin(t * math.pi / 6) * r) for t in range(12))
        done, vias = [], []
        tries = 0
        while cuts and len(done) < cuts and tries < 4000:
            tries += 1
            a, b = rnd.uniform(0, hi - lo), rnd.uniform(height * 0.08, height * 0.92)
            r = height * 0.044
            if not clear(a, b, r * 1.75) or any(math.dist((a, b), v) < height * 0.3 for v in vias):
                continue
            d = rnd.randrange(8)
            pts, pa, pb, length = [(a, b)], a, b, 0
            step = height * 0.02
            turn = rnd.randint(5, 13)
            ok = False
            for i in range(70):
                if i == turn:
                    pts.append((pa, pb)); d = (d + rnd.choice((-1, 1))) % 8
                pa += math.cos(d * math.pi / 4) * step; pb += math.sin(d * math.pi / 4) * step
                length += step
                if any(math.dist((pa, pb), v) < height * 0.12 for v in vias): break
                if not inside(pa, pb):
                    ok = length > height * 0.17
                    pts.append((pa + math.cos(d * math.pi / 4) * 4, pb + math.sin(d * math.pi / 4) * 4))
                    break
            if ok:
                vias.append((a, b))
                done.append({'v': [round(a + x, 1), round(b, 1), round(r, 1)],
                             'p': 'M' + 'L'.join(f'{u + x:.1f} {v:.1f}' for u, v in pts)})
        letters.append({'c': ch, 'd': pen.getCommands(), 't': done})
        x += hi - lo + gap
    return {'w': round(x - gap, 1), 'h': height, 'letters': letters}


out = {
    'making': word('MAKING', 132, 0.8, 9.5, 0, 3, 5),
    'waves': word('WAVES', 132, 0.8, 9.5, 0, 3, 11),
    'operator': word('THE OPERATOR', 132, 0.8, 11, 46, 2, 8),
    'projects': word('PROJECTS', 132, 0.8, 13, 0, 2, 4),
    'skills': word('SKILLS', 132, 0.8, 13, 0, 2, 6),
    'focus': word('FOCUS AREAS', 132, 0.8, 12, 46, 2, 9),
    'contact': word('OVER TO YOU', 132, 0.8, 12, 46, 2, 3),
    'making-waves': word('MAKING WAVES', 132, 0.8, 11, 46, 2, 12),
    'over-out': word('OVER & OUT', 132, 0.8, 11, 46, 2, 7),
    'pkora': word('pkora', 100, 0.95, 9, 0, 1, 21),
    'p': word('p', 100, 0.95, 0, 0, 0, 1),
}
json.dump(out, open('src/lettering.json', 'w'), separators=(',', ':'))
for k, v in out.items():
    print(k, v['w'], [len(l['t']) for l in v['letters']])
