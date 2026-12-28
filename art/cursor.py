"""Draws the mouse pointer: a test probe, like the ones on a multimeter. Run: python art/cursor.py"""
import math
from PIL import Image, ImageDraw

K = 24  # drawn large, then shrunk
UNIT = 32
TIP = (2.5, 2.5)


def probe(live):
    im = Image.new('RGBA', (UNIT * K, UNIT * K))
    d = ImageDraw.Draw(im)
    a = math.radians(48)
    ux, uy = math.cos(a), math.sin(a)

    def at(t, s=0):  # t along the probe, s to the side
        return ((TIP[0] + ux * t - uy * s) * K, (TIP[1] + uy * t + ux * s) * K)

    def body(pts, fill, grow=0):
        poly = [at(t - (grow if i in (0, len(pts) * 2 - 1) else 0), s + math.copysign(grow, s)) for i, (t, s) in enumerate(pts + [(t, -s) for t, s in reversed(pts)])]
        d.polygon(poly, fill=fill)

    def cap(t, r, fill):
        x, y = at(t)
        d.ellipse([x - r * K, y - r * K, x + r * K, y + r * K], fill=fill)

    needle = [(0, 0.35), (4, 0.95), (11.5, 1.15)]
    collar = [(10.6, 2.3), (13.2, 2.9)]
    grip = [(12.8, 2.75), (15, 3.2), (27, 2.9)]
    # A white edge, so it shows on dark and on light.
    for part in (needle, collar, grip):
        body(part, '#ffffff', 1.15)
    cap(27.2, 4.0, '#ffffff')
    # Over something that can be pressed, the handle turns gold.
    skin, ring, shine, metal = ('#f4b544', '#a86a10', '#ffe6b0', '#0e5f5b') if live else ('#0e5f5b', '#04302f', '#58a39c', '#f4b544')
    body(grip, skin); cap(27.2, 2.85, skin)
    for t in (17.5, 20.2, 22.9):
        body([(t, 3.05), (t + 1.1, 3.0)], ring)
    d.line([at(15.2, -1.55), at(26.6, -1.4)], fill=shine, width=int(0.75 * K))
    body(collar, metal)
    body(needle, '#d9962b')
    d.line([at(1.2, -0.12), at(11, -0.45)], fill='#ffe0a0', width=int(0.55 * K))
    return im


for name, live in (('probe', False), ('probe-live', True)):
    big = probe(live)
    for size, tag in ((32, ''), (64, '@2x')):
        big.resize((size, size), Image.LANCZOS).save(f'src/assets/cursors/{name}{tag}.png', optimize=True)
