import {
  SHAPES,
  evalShape,
  holdTan
} from "./part-AQ43Q4D7.js";
import {
  beachAt,
  coast,
  groundHeight,
  noise
} from "./part-XLOGB446.js";

// js/env/sand-field.js
var CELL = 0.04;
var X0 = 27;
var Z0 = -5.6;
var NX = 704;
var NZ = 848;
var TILE = 16;
var TX = NX / TILE;
var TZ = NZ / TILE;
var BCELL = 0.16;
var BX = NX / 4 + 1;
var BZ = NZ / 4 + 1;
var sm = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
var clamp = (v, a, b) => v < a ? a : v > b ? b : v;
var DH = 0;
var WET = 1;
var MESS = 2;
var WATER = 3;
var o = { d: 0, k: 0 };
var SandField = class {
  constructor() {
    this.data = new Float32Array(NX * NZ * 4);
    this.base = new Float32Array(BX * BZ * 4);
    this.B = new Float32Array(NX * NZ);
    this.C = new Float32Array(NX * NZ);
    for (let j = 0; j < BZ; j++) for (let i = 0; i < BX; i++) {
      const x = X0 + i * BCELL, z = Z0 + j * BCELL, k = (j * BX + i) * 4;
      this.base[k] = groundHeight(x, z);
      this.base[k + 1] = coast(x, z);
      this.base[k + 2] = beachAt(x, z);
    }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const q = j * NX + i;
      this.B[q] = this.baseVal(X0 + i * CELL, Z0 + j * CELL, 0);
      this.C[q] = this.baseVal(X0 + i * CELL, Z0 + j * CELL, 1);
    }
    this.live = new Int16Array(TX * TZ);
    this.dirty = new Int16Array(TX * TZ * 0 + TZ * 2);
    this.dryAt = new Float64Array(TZ);
    this.tick = 0;
    this.soft = [];
    for (let i = 0; i < 3; i++) this.soft.push({ x: 0, z: -99, r: 0, k: 0 });
    this.swash = null;
    this.env = { t: 0, rest: 0, rain: 0 };
    this.anyDirty = false;
    this.worked = 0;
    for (let b = 0; b < TZ; b++) {
      this.dirty[b * 2] = NX;
      this.dirty[b * 2 + 1] = -1;
    }
  }
  // ---- reading
  baseVal(x, z, c) {
    const u = clamp((x - X0) / BCELL, 0, BX - 1.001), v = clamp((z - Z0) / BCELL, 0, BZ - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = (j * BX + i) * 4 + c, A = this.base;
    return (A[k] * (1 - f) + A[k + 4] * f) * (1 - g) + (A[k + BX * 4] * (1 - f) + A[k + BX * 4 + 4] * f) * g;
  }
  cell(x, z, c) {
    const u = (x - X0) / CELL, v = (z - Z0) / CELL;
    if (u < 0 || v < 0 || u >= NX - 1 || v >= NZ - 1) return 0;
    const i = u | 0, j = v | 0, f = u - i, g = v - j, k = (j * NX + i) * 4 + c, A = this.data;
    return (A[k] * (1 - f) + A[k + 4] * f) * (1 - g) + (A[k + NX * 4] * (1 - f) + A[k + NX * 4 + 4] * f) * g;
  }
  inside(x, z) {
    return x > X0 && z > Z0 && x < X0 + (NX - 1) * CELL && z < Z0 + (NZ - 1) * CELL && this.baseVal(x, z, 2) > 0.5;
  }
  height(x, z) {
    return this.baseVal(x, z, 0) + this.cell(x, z, DH);
  }
  waterDepth(x, z) {
    return this.cell(x, z, WATER);
  }
  // how deep below the sand the ground water stands, in metres, for a point d metres up from the resting edge of the sea
  table(up) {
    return 4e-3 + 0.013 * Math.max(0, up);
  }
  // 0 dry .. 1 soaked. Includes rain and the last few seconds of waves.
  wetness(x, z) {
    let w = this.cell(x, z, WET);
    const d = this.baseVal(x, z, 1), e = this.env;
    if (e.rain > w) w = e.rain;
    if (this.swash) {
      for (let k = 0; k < 5; k++) if (this.swash(z, e.t - k * 0.9) > d) {
        w = Math.max(w, 1 - k * 0.018);
        break;
      }
    }
    for (let i = 0; i < 3; i++) {
      const s = this.soft[i];
      if (s.k > 0 && Math.hypot(x - s.x, z - s.z) < s.r) w = Math.max(w, 0.97);
    }
    return w;
  }
  softAt(x, z) {
    let m = 0;
    for (let i = 0; i < 3; i++) {
      const s = this.soft[i];
      if (s.k > 0) m = Math.max(m, s.k * (1 - sm(0.62, 1, Math.hypot(x - s.x, z - s.z) / s.r)));
    }
    return m;
  }
  // ---- changing
  touch(i0, i1, j0, j1, ticks) {
    i0 = clamp(i0, 0, NX - 1);
    i1 = clamp(i1, 0, NX - 1);
    j0 = clamp(j0, 0, NZ - 1);
    j1 = clamp(j1, 0, NZ - 1);
    const D = this.dirty;
    this.anyDirty = true;
    for (let b = j0 >> 4; b <= j1 >> 4; b++) {
      if (i0 < D[b * 2]) D[b * 2] = i0;
      if (i1 > D[b * 2 + 1]) D[b * 2 + 1] = i1;
      if (ticks) for (let a = i0 >> 4; a <= i1 >> 4; a++) {
        const t = b * TX + a;
        if (this.live[t] < ticks) this.live[t] = ticks;
      }
    }
  }
  // Level of the undisturbed sand around a spot: the mean of a ring just outside the shape.
  ringLevel(x, z, r) {
    let s = 0;
    for (let i = 0; i < 12; i++) s += this.cell(x + Math.cos(i * 0.5236) * r, z + Math.sin(i * 0.5236) * r, DH);
    return s / 12;
  }
  // Press a shape in. yaw: where its front points (0 = north, clockwise). Negative depth pushes up from below. Returns the depth used.
  press(x, z, yaw, name, depth, side = 1, size = 1, wet = this.wetness(x, z), ref) {
    const S = SHAPES[name];
    if (!S || this.baseVal(x, z, 2) < 0.2) return 0;
    const sY = Math.sin(yaw), cY = Math.cos(yaw), R = (S.len + 0.07) * size, i0 = Math.floor((x - R - X0) / CELL), i1 = Math.ceil((x + R - X0) / CELL), j0 = Math.floor((z - R - Z0) / CELL), j1 = Math.ceil((z + R - Z0) / CELL);
    if (i0 < 1 || j0 < 1 || i1 > NX - 2 || j1 > NZ - 2) return 0;
    if (ref === void 0) ref = name === "body" ? this.ringLevel(x, z, 0.55 * size) : this.ringLevel(x, z, S.len * size * 1.05);
    const firm = sm(0.3, 0.42, wet) * (1 - sm(0.86, 0.95, wet)), soft = (S.soft + (1 - firm) * 0.012) / size, rimW = 0.022 + (1 - firm) * 0.012, rim = depth * (0.3 - 0.16 * firm), A = this.data, q = CELL / 4;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      let k = 0, d = 0, n = 0;
      for (let b = -1; b < 2; b += 2) for (let a = -1; a < 2; a += 2) {
        const dx = X0 + i * CELL + a * q - x, dz = Z0 + j * CELL + b * q - z, u = (dx * cY + dz * sY) / size, v = (dx * sY - dz * cY) / size;
        evalShape(S, u * side, v, soft, o);
        k += o.k;
        d += Math.max(0, o.d);
        if (o.d < 0) n++;
      }
      k /= 4;
      d = d / 4 * size;
      n /= 4;
      const c = (j * NX + i) * 4;
      if (n > 0) {
        const want = ref - depth * k;
        A[c] += (want - A[c]) * (depth > 0 ? want < A[c] ? n : n * 0.35 : n);
        A[c + MESS] = Math.max(A[c + MESS], n);
      }
      if (n < 1 && d < rimW * 3 && rim > 0) {
        const e = (d - rimW * 0.5) / rimW, r = rim * Math.exp(-e * e) * (1 - n);
        if (A[c] > ref - depth * 0.3) A[c] = Math.max(A[c], Math.min(A[c] + r, ref + rim));
        A[c + MESS] = Math.max(A[c + MESS], 0.7 * Math.exp(-e * e));
      }
    }
    this.touch(i0, i1, j0, j1, 150);
    return depth;
  }
  // A dragged thing ploughs a channel and pushes sand up on both sides.
  groove(x0, z0, x1, z1, w, d) {
    const r = w / 2, R = r * 1.9 + 0.05, i0 = Math.max(1, Math.floor((Math.min(x0, x1) - R - X0) / CELL)), i1 = Math.min(NX - 2, Math.ceil((Math.max(x0, x1) + R - X0) / CELL)), j0 = Math.max(1, Math.floor((Math.min(z0, z1) - R - Z0) / CELL)), j1 = Math.min(NZ - 2, Math.ceil((Math.max(z0, z1) + R - Z0) / CELL));
    if (i1 < i0 || j1 < j0) return;
    const ex = x1 - x0, ez = z1 - z0, l = ex * ex + ez * ez, A = this.data;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = X0 + i * CELL - x0, pz = Z0 + j * CELL - z0, t = l > 0 ? clamp((px * ex + pz * ez) / l, 0, 1) : 0, q = Math.hypot(px - ex * t, pz - ez * t), c = (j * NX + i) * 4;
      if (q < r) {
        const s = q / r, want = -d * (1 - s * s * s * s);
        if (want < A[c]) A[c] = want;
        A[c + MESS] = 1;
      } else {
        const e = (q - r * 1.28) / (r * 0.34), h = d * 0.62 * Math.exp(-e * e);
        if (A[c] > -d * 0.25 && h > A[c]) A[c] = h;
        A[c + MESS] = Math.max(A[c + MESS], Math.exp(-e * e * 0.5));
      }
    }
    this.touch(i0, i1, j0, j1, 150);
  }
  // Take sand away in a round spot (waves pulling it from under your heels).
  scour(x, z, r, amount) {
    const i0 = Math.max(1, Math.floor((x - r - X0) / CELL)), i1 = Math.min(NX - 2, Math.ceil((x + r - X0) / CELL)), j0 = Math.max(1, Math.floor((z - r - Z0) / CELL)), j1 = Math.min(NZ - 2, Math.ceil((z + r - Z0) / CELL)), A = this.data;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const q = Math.hypot(X0 + i * CELL - x, Z0 + j * CELL - z) / r;
      if (q < 1) {
        const k = 1 - q * q;
        A[(j * NX + i) * 4] -= amount * k * k;
      }
    }
    this.touch(i0, i1, j0, j1, 90);
  }
  // ---- time. Call 30 times a second. env: {t, rest: resting edge in coast metres, rain 0..1, px, pz}
  step(dt, env) {
    Object.assign(this.env, env);
    this.tick++;
    this.worked = 0;
    for (let t = 0; t < this.live.length; t++) if (this.live[t] > 0) {
      this.live[t]--;
      this.worked++;
      this.settle(t, dt);
    }
    if (!this.swash) return;
    const near = clamp(Math.floor((env.pz - Z0) / (CELL * TILE)), 0, TZ - 1), onBeach = env.px > X0 - 14;
    for (let b2 = 0; b2 < TZ; b2++) {
      const close = onBeach && Math.abs(b2 - near) < 10, every = close ? 4 : 16;
      if ((this.tick + b2 * 7) % every === 0) this.wash(b2, dt * every);
    }
    const b = this.tick % TZ;
    if (env.t - this.dryAt[b] > 8 || env.t < this.dryAt[b]) {
      this.dry(b, clamp(env.t - this.dryAt[b], 0, 60));
      this.dryAt[b] = env.t;
    }
  }
  settle(t, dt) {
    const a = t % TX * TILE, b = (t / TX | 0) * TILE, A = this.data, B = this.B, C = this.C, W = NX * 4, rest = this.env.rest, rain = this.env.rain;
    let moved = 0, i0 = NX, i1 = -1, j0 = NZ, j1 = -1;
    for (let j = Math.max(1, b); j < Math.min(NZ - 1, b + TILE); j++) for (let i = Math.max(1, a); i < Math.min(NX - 1, a + TILE); i++) {
      const q = j * NX + i, c = q * 4, h = B[q] + A[c], wet = A[c + WATER] > 2e-3 ? 0.98 : Math.max(A[c + WET], rain), lim = holdTan(wet) * CELL;
      let m = 0;
      for (let n = 0; n < 4; n++) {
        const dq = n === 0 ? 1 : n === 1 ? NX : n === 2 ? NX + 1 : NX - 1, e = c + dq * 4, df = h - m - B[q + dq] - A[e], mx = n > 1 ? lim * 1.4142 : lim;
        if (df > mx) {
          const f = (df - mx) * 0.25;
          A[e] += f;
          m += f;
          A[e + MESS] = Math.max(A[e + MESS], 0.6);
        } else if (df < -mx) {
          const f = (-mx - df) * 0.25;
          A[e] -= f;
          m -= f;
        }
      }
      if (m) {
        A[c] -= m;
        moved += Math.abs(m);
      }
      const tab = B[q] - this.table(C[q] - rest), s = B[q] + A[c] + A[c + WATER], f0 = A[c + WATER];
      let w = f0;
      if (tab > s) w += Math.min(tab - s, 0.016 * dt);
      else if (w > 0) w -= Math.min(w, Math.min(s - tab, 3e-3 * dt));
      if (w > 1e-5) {
        const sf = B[q] + A[c];
        for (let n = 0; n < 4; n++) {
          const dq = n === 0 ? 1 : n === 1 ? NX : n === 2 ? -1 : -NX, e = c + dq * 4, g = sf + w - (B[q + dq] + A[e] + A[e + WATER]);
          if (g > 0) {
            const f = Math.min(w, g * 0.22);
            w -= f;
            A[e + WATER] += f;
          }
        }
      }
      if (Math.abs(w - f0) > 1e-6) {
        A[c + WATER] = w;
        moved += Math.abs(w - f0) * 0.5;
      }
      if (m || w !== f0) {
        if (i < i0) i0 = i;
        if (i > i1) i1 = i;
        if (j < j0) j0 = j;
        if (j > j1) j1 = j;
      }
    }
    if (i1 >= 0) this.touch(i0 - 1, i1 + 1, j0 - 1, j1 + 1, 0);
    if (moved > 2e-4) {
      if (this.live[t] < 25) this.live[t] = 25;
      const x = t % TX, z = t / TX | 0;
      for (let n = 0; n < 4; n++) {
        const u = x + (n === 0) - (n === 1), v = z + (n === 2) - (n === 3);
        if (u >= 0 && v >= 0 && u < TX && v < TZ && this.live[v * TX + u] < 12) this.live[v * TX + u] = 12;
      }
    }
  }
  wash(b, dt) {
    const A = this.data, C = this.C, t = this.env.t;
    let lo = NX, hi = -1;
    for (let j = b * TILE; j < (b + 1) * TILE; j++) {
      const z = Z0 + j * CELL, e = this.swash(z, t);
      let i = clamp(Math.floor((45.2 - e - X0) / CELL) - 30, 1, NX - 2);
      const row = j * NX;
      while (i > 1 && C[row + i] < e) i -= 8;
      while (i < NX - 2 && C[row + i] > e) i++;
      const sp = Math.min(1, Math.abs(this.swashSpeed ? this.swashSpeed(z, t) : 0.5) / 1.6), k = 1 - Math.exp(-(0.1 + 0.34 * sp) * dt), kb = 1 - Math.exp(-(0.5 + 1.2 * sp) * dt), end = Math.min(NX - 2, i + 175);
      for (; i < end; i++) {
        const c = (row + i) * 4, h = A[c];
        let ch = false;
        if (A[c + WET] < 0.88) {
          A[c + WET] = 0.9;
          ch = true;
        }
        if (h > 2e-4 || h < -2e-4) {
          const av = (A[c - 4] + A[c + 4] + A[c - NX * 4] + A[c + NX * 4]) * 0.25;
          A[c] = (h + (av - h) * kb * 0.5) * (1 - k);
          ch = true;
        } else if (h !== 0) {
          A[c] = 0;
          ch = true;
        }
        if (A[c + MESS] > 0.01) {
          A[c + MESS] *= 1 - Math.min(0.9, k * 1.6);
          ch = true;
        } else if (A[c + MESS] > 0) {
          A[c + MESS] = 0;
          ch = true;
        }
        const hole = h < -6e-3 ? -h - 4e-3 : 0;
        if (A[c + WATER] < hole) {
          A[c + WATER] = hole;
          ch = true;
          const tl = b * TX + (i >> 4);
          if (this.live[tl] < 20) this.live[tl] = 20;
        } else if (hole === 0 && A[c + WATER] > 0) {
          A[c + WATER] = 0;
          ch = true;
        }
        if (ch) {
          if (i < lo) lo = i;
          if (i > hi) hi = i;
        }
      }
    }
    if (hi >= 0) this.touch(lo - 1, hi + 1, b * TILE, (b + 1) * TILE - 1, 0);
  }
  rested(up, z) {
    return clamp(0.98 - 0.075 * Math.max(0, up) - 0.5 * sm(3.9, 6.2, up + (noise(z * 0.8, 3) - 0.5) * 1.3), 0.14, 0.84);
  }
  // wetness a spot falls back to, `up` metres above the resting edge
  dry(b, dt) {
    const A = this.data, C = this.C, k = 1 - Math.exp(-dt / 420), rest = this.env.rest;
    let lo = NX, hi = -1;
    for (let j = b * TILE; j < (b + 1) * TILE; j++) {
      const z = Z0 + j * CELL, z2 = noise(z * 0.8, 3);
      void z2;
      for (let i = 0; i < NX; i++) {
        const q = j * NX + i, c = q * 4, up = C[q] - rest;
        if (up > 9 && A[c + WET] < 0.14) continue;
        if (up < -1) break;
        const w = this.rested(up, z), v = A[c + WET], n = v + (w - v) * k;
        if (Math.abs(n - v) > 4e-3) {
          A[c + WET] = n;
          if (i < lo) lo = i;
          if (i > hi) hi = i;
        }
      }
    }
    if (hi >= 0) this.touch(lo, hi, b * TILE, (b + 1) * TILE - 1, 0);
  }
  // A new night: smooth sand, wet up to where the waves have been, last tide's faint humps, and this night's soft patches.
  reset(rest, rng, soft = 3) {
    const A = this.data;
    A.fill(0);
    this.live.fill(0);
    this.env.rest = rest;
    for (let j = 0; j < NZ; j++) {
      const z = Z0 + j * CELL;
      for (let i = 0; i < NX; i++) {
        const q = j * NX + i, up = this.C[q] - rest;
        A[q * 4 + 1] = this.rested(up, z);
      }
    }
    for (let i = 0; i < 3; i++) {
      const s = this.soft[i];
      s.k = 0;
      if (i >= soft) continue;
      for (let n = 0; n < 40; n++) {
        const z = rng.range(-1, 22), d = rest + rng.range(1.2, 6.5);
        let x = 46;
        while (x > X0 + 1 && this.baseVal(x, z, 1) < d) x -= 0.1;
        let ok = this.baseVal(x, z, 2) > 0.9 && Math.hypot(x - 33, z - 12) > 3.5 && Math.hypot(x - 33.2, z - 5) > 2.5;
        for (let k = 0; k < i; k++) if (Math.hypot(x - this.soft[k].x, z - this.soft[k].z) < 6) ok = false;
        if (ok) {
          s.x = x;
          s.z = z;
          s.r = rng.range(0.85, 1.25);
          s.k = 1;
          break;
        }
      }
    }
    for (let b = 0; b < TZ; b++) {
      this.dirty[b * 2] = 0;
      this.dirty[b * 2 + 1] = NX - 1;
      this.dryAt[b] = this.env.t;
    }
    this.anyDirty = true;
  }
};

export {
  CELL,
  X0,
  Z0,
  NX,
  NZ,
  TILE,
  TZ,
  BCELL,
  BX,
  BZ,
  SandField
};
