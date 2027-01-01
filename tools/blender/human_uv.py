"""Skin atlas layout: the MakeHuman islands packed again so face and hands get most of the picture."""
import numpy as np
from human_core import Base

# island id -> (scale, left, bottom) in atlas space. The head takes the right half.
PACK = {13336: (1.43, .490, .021), 14469: (.62, .008, .470), 4454: (1.22, .005, .236), 11686: (1.22, .246, .236), 7300: (1.0, .006, .070), 14496: (1.0, .180, .070), 12962: (.75, .356, .130), 5736: (.6, .356, .070), 12941: (.6, .400, .070)}
NAMES = {13336: 'head', 14469: 'body', 4454: 'handR', 11686: 'handL', 7300: 'footR', 14496: 'footL', 12962: 'mouth', 5736: 'sockR', 12941: 'sockL'}
# small flat swatches along the bottom edge: teeth, gums/tongue
TEETH, TONGUE = (.006, .006, .09, .05), (.11, .006, .10, .05)          # x, y, w, h


def islands():
    """uv id -> island id, and the repacked uv array (v up)."""
    b = Base.get(); t = b.groups['body'][1]; par = np.arange(len(b.vt))
    def f(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    for r in t:
        a = f(r[0])
        for i in r[1:]:
            c = f(i)
            if c != a: par[c] = a
    isl = np.full(len(b.vt), -1); used = np.unique(t); isl[used] = [f(x) for x in used]; uv = np.zeros_like(b.vt)
    for k, (s, x, y) in PACK.items():
        m = isl == k; p = b.vt[m]; uv[m] = (p - p.min(0)) * s + [x, y]
    return isl, uv


def seam(isl, a, b_):
    """Points shared by two islands (lips: head/mouth, lid edge: head/socket)."""
    q, t = Base.get().groups['body']; A = np.unique(q[isl[t] == a]); B = np.unique(q[isl[t] == b_]); return np.intersect1d(A, B)
