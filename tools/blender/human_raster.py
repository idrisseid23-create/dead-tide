"""A small triangle rasteriser: bakes point attributes into texture space, and draws quick grey previews."""
import numpy as np
from human_core import norm, vertex_normals


def raster(xy, tri, attrs, w, h, z=None, grow=0.):
    """xy in pixels. attrs (points, k). Returns image (h,w,k), mask and, with z, keeps the nearest (largest z)."""
    k = attrs.shape[1]; img = np.zeros((h, w, k), np.float32); mask = np.zeros((h, w), bool); zb = np.full((h, w), -1e9, np.float32) if z is not None else None
    P = xy[tri]; A = attrs[tri].astype(np.float32); lo = np.floor(P.min(1)).astype(int); hi = np.ceil(P.max(1)).astype(int) + 1
    lo = np.maximum(lo, 0); hi[:, 0] = np.minimum(hi[:, 0], w); hi[:, 1] = np.minimum(hi[:, 1], h)
    d0 = P[:, 1] - P[:, 0]; d1 = P[:, 2] - P[:, 0]; det = d0[:, 0] * d1[:, 1] - d1[:, 0] * d0[:, 1]; Z = z[tri] if z is not None else None; eps = 1e-4 + grow
    for i in np.nonzero((np.abs(det) > 1e-9) & (hi > lo).all(1))[0]:
        x0, y0 = lo[i]; x1, y1 = hi[i]; X = np.arange(x0, x1) + .5 - P[i, 0, 0]; Y = (np.arange(y0, y1) + .5 - P[i, 0, 1])[:, None]
        b = (X * d1[i, 1] - Y * d1[i, 0]) / det[i]; c = (Y * d0[i, 0] - X * d0[i, 1]) / det[i]; m = (b >= -eps) & (c >= -eps) & (b + c <= 1 + eps)
        if not m.any(): continue
        a = 1 - b - c
        if zb is not None:
            zz = a * Z[i, 0] + b * Z[i, 1] + c * Z[i, 2]; s = zb[y0:y1, x0:x1]; m &= zz > s
            if not m.any(): continue
            s[m] = zz[m]
        img[y0:y1, x0:x1][m] = a[m][:, None] * A[i, 0] + b[m][:, None] * A[i, 1] + c[m][:, None] * A[i, 2]; mask[y0:y1, x0:x1] |= m
    return img, mask


def tris(q): return np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])


def dilate(img, mask, n=8):
    """Bleeds colours past the island edges so mipmaps do not show seams."""
    img, mask = img.copy(), mask.copy()
    for _ in range(n):
        s = np.zeros_like(img); c = np.zeros(mask.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            r = np.roll(mask, (dy, dx), (0, 1)); s += np.roll(img, (dy, dx), (0, 1)) * r[..., None]; c += r
        f = ~mask & (c > 0); img[f] = s[f] / c[f][:, None]; mask |= f
    return img


def view(meshes, path, yaw=0., pitch=0., center=(0, 0, 0), scale=400, w=700, h=700, light=(-.5, .7, -.6)):
    """meshes: [(v, quads, grey)]. yaw 0 looks at the face (camera at -Z)."""
    from PIL import Image
    cy, sy, cp, sp = np.cos(yaw), np.sin(yaw), np.cos(pitch), np.sin(pitch); V, T, C, o = [], [], [], 0; L = norm(np.array(light))
    for v, q, g in meshes:
        n = vertex_normals(v, q); d = n @ L; V.append(v); T.append(tris(q) + o); C.append(np.clip(.12 + .75 * np.maximum(d, 0) + .13 * n[:, 1], 0, 1)[:, None] * np.array(g if np.ndim(g) else [g] * 3)); o += len(v)
    v = np.concatenate(V) - np.array(center); x = v[:, 0] * cy + v[:, 2] * sy; z = -v[:, 0] * sy + v[:, 2] * cy; y = v[:, 1] * cp + z * sp; z2 = z * cp - v[:, 1] * sp
    im, m = raster(np.stack([w / 2 - x * scale, h / 2 - y * scale], 1), np.concatenate(T), np.concatenate(C), w, h, -z2)
    im[~m] = .06; Image.fromarray((np.clip(im, 0, 1) ** .8 * 255).astype(np.uint8)).save(path)
