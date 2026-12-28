"""Tidies the cut-out photo and saves it for the site.
(Not on the site at present: art/character.py replaced it.)
Needs: pip install pillow numpy scipy      Run: python art/photo.py <cut-out.png>
Only the background is changed: stray bits round the hair go, and the lower edge fades out."""
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

LO, HI = 105, 150
rgb = np.asarray(Image.open('client/prem-photo.jpg').convert('RGB').resize(Image.open(sys.argv[1]).size)).astype(float)
a = np.asarray(Image.open(sys.argv[1]).convert('RGBA')).astype(float)[..., 3] / 255
H, W = a.shape
yy, xx = np.mgrid[0:H, 0:W]
step = lambda v, lo, hi: (lambda t: t * t * (3 - 2 * t))(np.clip((v - lo) / (hi - lo), 0, 1))

# Keep the one large figure, drop loose islands.
lab, n = nd.label(a > 0.5)
big = np.argmax(np.bincount(lab.ravel())[1:]) + 1
near = nd.binary_dilation(lab == big, iterations=14)
a = a * near

# Hair is dark, the leaves and sky behind it are not: near the hair's edge, light pixels are background.
lum = rgb @ [0.3, 0.59, 0.11]
soft = nd.gaussian_filter(lum, 1.2)
depth = nd.distance_transform_edt(a > 0.9)
top = 1 - step(yy, 640, 700)
rim = (1 - step(depth, 5, 20)) * top
a = a * (1 - rim * step(soft, LO, HI))
a = np.where(yy < 700, step(a, 0.12, 0.92), a)
# Close the small gaps that leaves in sunlit hair, then soften the outline.
disc = np.hypot(*np.mgrid[-13:14, -13:14]) <= 13
shut = nd.binary_closing(np.pad(a > 0.5, 20), disc)[20:-20, 20:-20]
shut = nd.binary_opening(shut, np.hypot(*np.mgrid[-4:5, -4:5]) <= 4)
a = np.where(yy < 700, nd.gaussian_filter(shut.astype(float), 1.5), a)

# The bag straps are nearly as dark as the backdrop, so the cutter dropped them. Put the shoulders back.
shape = Image.new('L', (W, H))
ImageDraw.Draw(shape).polygon([(0, 1187), (45, 1160), (92, 1146), (112, 1122), (142, 1106), (200, 1099), (262, 1093), (330, 1120), (590, 1120),
                               (652, 1106), (700, 1130), (722, 1125), (748, 1131), (790, 1156), (835, 1172), (860, 1188), (876, 1212), (898, 1232), (898, H), (0, H)], fill=255)
body = nd.gaussian_filter(np.asarray(shape).astype(float) / 255, 1.6)
outer = (yy > 1085) & ((xx < 262) | (xx > 652))
a = np.where(outer, body, a)
a = np.where((yy > 1150) & ~outer, 1, a)

# Half-see-through pixels still hold the old background's colour; borrow it from inside the figure.
core = nd.binary_erosion(a > 0.97, iterations=3)
idx = nd.distance_transform_edt(~core, return_distances=False, return_indices=True)
clean = np.stack([nd.gaussian_filter(rgb[..., c][tuple(idx)], 2) for c in range(3)], -1)
k = (1 - step(a, 0.6, 1.0))[..., None]
rgb = rgb * (1 - k) + clean * k

# Fade into the dark circle behind him, before the bag's label and the photo's own side edges.
a = a * (1 - step(yy, 1190, 1330))
side = np.minimum(xx, W - 1 - xx)
a = a * np.where(yy > 1000, step(side, 0, 70), 1)

out = Image.fromarray(np.dstack([rgb, a * 255]).clip(0, 255).astype('uint8'))
out = out.crop((0, 440, W, 1340))
out.save('src/assets/prem.webp', quality=88, alpha_quality=95, method=5)
print(out.size)
