"""Turns the studio renders into small web images. Run: python art/export.py"""
from pathlib import Path
from PIL import Image, ImageFilter

src, out = Path('art/renders'), Path('src/assets')
for n in ['radio', 'wires', 'tin', 'chip-ceramic', 'chip-black', 'chip-gold',
          'card-telecom', 'card-design', 'card-degree', 'card-school',
          'part-resistor', 'part-led', 'part-capacitor', 'part-coil', 'part-disc',
          'board', 'board-live', 'coil', 'project-radar', 'project-app', 'project-network', 'project-iot',
          *[f'skill-{k}' for k in ('python', 'java', 'c', 'sql', 'git', 'github', 'figma', 'excel', 'linkedin')], 'porthole', 'talk-key',
          *[f'dial-{k}' for k in ('radar', 'scope', 'network', 'design')]]:
    f = src / f'{n}.png'
    if not f.exists():
        print('missing', n)
        continue
    im = Image.open(f).convert('RGBA')
    if n.startswith('skill-') or n == 'porthole':
        # These move or sit under moving things, so their soft shadow is part of the picture. A live one is slow.
        k = im.width / (260 if n != 'porthole' else 560)
        s = Image.new('RGBA', im.size, (4, 48, 47, 0))
        s.putalpha(im.getchannel('A').point(lambda v: int(v * 0.34)))
        low = Image.new('RGBA', im.size, (4, 48, 47, 0))
        low.paste(s, (0, int(13 * k)))
        im = Image.alpha_composite(low.filter(ImageFilter.GaussianBlur(8 * k)), im)
    if n == 'board' or n.startswith('project-'):
        # Same idea, with a margin of 12% all round so the shadow is not cut off. The styles make up for the margin.
        drop, blur, dark = (60, 34, 0.42) if n == 'board' else (32, 16, 0.3)
        mx, my = round(im.width * 0.12), round(im.height * 0.12)
        big = Image.new('RGBA', (im.width + 2 * mx, im.height + 2 * my), (0, 0, 0, 0))
        big.paste(im, (mx, my))
        s = Image.new('RGBA', big.size, (0, 0, 0, 0))
        low = Image.new('L', big.size, 0)
        low.paste(big.getchannel('A').point(lambda v: int(v * dark)), (0, drop))
        s.putalpha(low.filter(ImageFilter.GaussianBlur(blur)))
        im = Image.alpha_composite(s, big)
    im.save(out / f'{n}.webp', quality=86, alpha_quality=92, method=4)
    print(n, im.size, (out / f'{n}.webp').stat().st_size // 1024, 'KB')

# The dial: 31 turn positions packed into one picture, 8 across.
frames = sorted(src.glob('dial-[0-9][0-9].png'))
if len(frames) == 31:
    s = Image.open(frames[0]).width
    sheet = Image.new('RGBA', (s * 8, s * 4))
    for i, f in enumerate(frames):
        sheet.paste(Image.open(f).convert('RGBA'), (i % 8 * s, i // 8 * s))
    sheet.save(out / 'dial.webp', quality=70, alpha_quality=80, method=4)
    print('dial', sheet.size, (out / 'dial.webp').stat().st_size // 1024, 'KB')
