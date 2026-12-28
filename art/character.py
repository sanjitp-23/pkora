"""Cuts the character picture off its white background and saves it for the About section.
Needs: pip install pillow numpy scipy      Run: python art/character.py
(art/photo.py does the same for the real photo. Whichever ran last is the one on the site.)"""
import numpy as np
from PIL import Image
from scipy import ndimage as nd

rgb = np.asarray(Image.open('client/prem-character.jpg').convert('RGB')).astype(float)
H, W, _ = rgb.shape
yy, xx = np.mgrid[0:H, 0:W]
step = lambda v, lo, hi: (lambda t: t * t * (3 - 2 * t))(np.clip((v - lo) / (hi - lo), 0, 1))

# Background = near-white that connects to the top of the picture, so the white shirt stripes stay.
white = rgb.min(-1) > 243
lab, _ = nd.label(white)
ids = np.unique(lab[0])
back = np.isin(lab, ids[ids > 0])
fig = nd.binary_opening(~back, iterations=1)
lab, _ = nd.label(fig)
fig = lab == np.argmax(np.bincount(lab.ravel())[1:]) + 1

# Edge pixels are part white. Work out how much, then give them the colour from just inside.
core = nd.binary_erosion(fig, iterations=3)
idx = nd.distance_transform_edt(~core, return_distances=False, return_indices=True)
inner = np.stack([nd.gaussian_filter(rgb[..., c][tuple(idx)], 1) for c in range(3)], -1)
part = np.clip((255 - rgb).sum(-1) / np.maximum((255 - inner).sum(-1), 60), 0, 1)
light = inner.min(-1) > 170  # beside white cloth that sum means nothing; use a plain soft edge
soft = nd.gaussian_filter(nd.binary_erosion(fig, iterations=1).astype(float), 0.8)
a = np.where(core, 1, np.where(light, soft, part * nd.binary_dilation(fig, iterations=1)))
rgb = np.where(core[..., None], rgb, inner)

# White left between the curls: hair is dark, so anything light near its edge is background.
near = 1 - step(nd.distance_transform_edt(fig), 12, 20)
lum = np.asarray(Image.open('client/prem-character.jpg').convert('L')).astype(float)
gap = near * step(lum, 105, 175) * (1 - step(yy, 500, 530))
a = a * (1 - gap)
dark = np.stack([nd.gaussian_filter(np.minimum(rgb[..., c], 60), 2) for c in range(3)], -1)
rgb = rgb * (1 - gap[..., None]) + dark * gap[..., None]

# For the skills section: his head leans out of a round window that hides the edges of the picture.
hole = step(320 - np.hypot(xx - 336, yy - 1010), 0, 2)
b = a * np.where(yy < 806, 1, hole)
out = Image.fromarray(np.dstack([rgb, b * 255]).clip(0, 255).astype('uint8')).crop((0, 300, W, 1340))
out.save('src/assets/prem-window.webp', quality=90, alpha_quality=98, method=5)
print('window', out.size)

# For the About section: fade into the dark circle behind him.
a = a * (1 - step(yy, 884, 988))
a = a * np.where(yy > 745, step(np.minimum(xx, W - 1 - xx), 0, 52), 1)

out = Image.fromarray(np.dstack([rgb, a * 255]).clip(0, 255).astype('uint8')).crop((0, 322, W, 996))
out.save('src/assets/prem.webp', quality=92, alpha_quality=98, method=5)
print(out.size)
