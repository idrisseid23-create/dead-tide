// js/render/view-arc.js
var TAU = Math.PI * 2;
var A = { yaw: 0, half: Math.PI };
function arcIndex(src, angle, W) {
  const n = src.length / 3, of = new Uint16Array(n), count = new Uint32Array(W + 1);
  for (let t = 0; t < n; t++) {
    let x = 0, y = 0;
    for (let k = 0; k < 3; k++) {
      const a2 = angle(src[t * 3 + k]);
      x += Math.cos(a2);
      y += Math.sin(a2);
    }
    const a = (Math.atan2(y, x) % TAU + TAU) % TAU, w = Math.min(W - 1, Math.floor(a / TAU * W));
    of[t] = w;
    count[w + 1]++;
  }
  for (let w = 0; w < W; w++) count[w + 1] += count[w];
  const at = count.slice(), out = new src.constructor(src.length * 2);
  for (let t = 0; t < n; t++) {
    const o = at[of[t]]++ * 3;
    for (let k = 0; k < 3; k++) out[o + k] = out[o + src.length + k] = src[t * 3 + k];
  }
  return { index: out, start: count, W, total: src.length };
}
function viewArc(cam) {
  const e = cam.matrixWorld.elements, p = cam.projectionMatrix.elements, fx = -e[8], fy = -e[9], fz = -e[10], h = Math.hypot(fx, fz), roll = Math.abs(e[1]), tv = 1 / p[5] + roll * 0.6 / p[0], th = 1 / p[0] + roll * 0.6 / p[5], ahead = h - tv * Math.abs(fy);
  A.yaw = Math.atan2(fz, fx);
  A.half = ahead < 0.08 ? Math.PI : Math.atan2(th, ahead);
  return A;
}
function showArc(g, arc, slack = 0.1) {
  const S = g.userData.arc;
  if (!S) return true;
  const W = S.W, half = arc.half + slack;
  if (half >= Math.PI - TAU / W) {
    g.setDrawRange(0, S.total);
    return true;
  }
  let a = Math.floor((arc.yaw - half) / TAU * W), b = Math.floor((arc.yaw + half) / TAU * W);
  const n = b - a + 1;
  if (n >= W) {
    g.setDrawRange(0, S.total);
    return true;
  }
  a = (a % W + W) % W;
  b = a + n;
  const from = S.start[a] * 3, to = b <= W ? S.start[b] * 3 : S.total + S.start[b - W] * 3;
  g.setDrawRange(from, to - from);
  return to > from;
}

export {
  arcIndex,
  viewArc,
  showArc
};
