"""The twentieth frame: five prints of the keeper in the yellow coat, each clearer than the last. One wide strip, left to right.
python keeper_portrait.py <photo.png 768x768> <out.webp>   the photo is a plain studio picture of assets/models/keeper.glb"""
import sys
import numpy as np
from PIL import Image, ImageFilter
W, H = 256, 352; src = Image.open(sys.argv[1]).convert('RGB').crop((130, 118, 130 + 472, 118 + 649)); r = np.random.default_rng(20)
def noise(n, w=W, h=H): return np.asarray(Image.fromarray((r.random((int(n * h / w) + 2, n)) * 255).astype('u1')).resize((w, h), Image.BICUBIC), 'f') / 255
yy, xx = np.mgrid[0:H, 0:W]; u, v = xx / W - .5, yy / H - .5; out = []
damp = np.clip((noise(6) * .65 + noise(22) * .35 - .55) * 4, 0, 1)
for k, (blur, seen, sat) in enumerate(((30, .30, .35), (17, .48, .45), (9, .66, .55), (4, .84, .66), (.9, 1., .78))):
    im = np.asarray(src.filter(ImageFilter.GaussianBlur(blur)).resize((W, H), Image.LANCZOS), 'f') / 255
    bg = np.ones((H, W, 3)) * np.array([.17, .16, .135]) * (.75 + .5 * noise(5))[..., None]; lum = (im @ np.array([.3, .5, .2]))[..., None]; im = im * sat + lum * np.array([1., .95, .86]) * (1 - sat)
    flat = np.abs(np.asarray(src.filter(ImageFilter.GaussianBlur(blur + 1)).resize((W, H), Image.LANCZOS), 'f') / 255 - np.array([84, 87, 84]) / 255).sum(2); man = np.clip(flat * 5 - .25, 0, 1)[..., None]
    for ex in (.452, .638):                                       # the same rings under the eyes as the nineteen before him, and worse
        ring = np.exp(-(((xx / W - ex) / .062) ** 2 + ((yy / H - .332) / .022) ** 2)) * (.15 + .5 * k / 4); im = im * (1 - ring[..., None] * np.array([.8, .86, .8]))
    q = bg * (1 - man) + im * man * .9 + .025; card = np.array([.27, .235, .18]) * (.8 + .3 * noise(9) + .12 * noise(70))[..., None]
    q = card * (1 - seen) * .8 + q * seen; q *= (1 - .8 * np.clip(np.hypot(u, v * .9) * 1.45 - .38, 0, 1))[..., None]; q = q * (1 - .35 * damp[..., None] * (1 - .5 * seen)) + r.normal(0, .02, (H, W, 1)); out.append(np.clip(q, 0, 1))
Image.fromarray((np.concatenate(out, 1) * 255).astype('u1')).save(sys.argv[2], quality=86, method=6)
