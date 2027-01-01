import "../core/part-M3WFDSJA.js";

// js/game/forty-kit.js
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
var CELLS = { white: [0, 0, 16, 16], watch: [16, 0, 128, 128], card1: [160, 0, 90, 128], card2: [256, 0, 90, 128], card3: [352, 0, 90, 128], martin: [0, 136, 250, 110], lewis: [256, 136, 250, 110], fragile: [0, 256, 250, 120], letter: [256, 256, 170, 210], board: [0, 384, 240, 120], pulse: [256, 470, 256, 40], coal: [512, 0, 512, 512] };
var SW = 1024;
var SH = 512;
function makeKit(ctx) {
  const T = ctx.THREE, v = new T.Vector3(), n = new T.Vector3(), c = new T.Color(), m = new T.Matrix4(), m2 = new T.Matrix4(), m3 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), cache = /* @__PURE__ */ new Map();
  let printed = null, soot = null, page = null;
  function sheet() {
    const cv = document.createElement("canvas");
    cv.width = SW;
    cv.height = SH;
    const g = cv.getContext("2d"), R = (a) => {
      let s = a * 9301 + 7;
      return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
    }, rnd = R(41);
    const at = (k, f) => {
      const [x, y, w, h] = CELLS[k];
      g.save();
      g.beginPath();
      g.rect(x, y, w, h);
      g.clip();
      g.translate(x, y);
      f(w, h);
      g.restore();
    }, old = (w, h, col) => {
      g.fillStyle = col;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) {
        g.fillStyle = `rgba(60,58,44,${0.02 + rnd() * 0.05})`;
        g.beginPath();
        g.ellipse(rnd() * w, rnd() * h, 6 + rnd() * 40, 5 + rnd() * 26, rnd() * 3, 0, 7);
        g.fill();
      }
    };
    at("white", (w, h) => {
      g.fillStyle = "#fff";
      g.fillRect(0, 0, w, h);
    });
    at("watch", (w) => {
      const r = w / 2;
      g.fillStyle = "#d9d5c2";
      g.fillRect(0, 0, w, w);
      g.translate(r, r);
      g.fillStyle = "#191a18";
      g.font = "19px Fell, serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      for (let i = 1; i < 13; i++) {
        const a = i * Math.PI / 6;
        g.fillText(i, Math.sin(a) * 47, -Math.cos(a) * 47);
      }
      g.strokeStyle = "#111";
      g.lineCap = "round";
      for (const [a, l, lw] of [[(2 + 11 / 60) / 12, 27, 6], [11 / 60, 41, 4]]) {
        g.lineWidth = lw;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(Math.sin(a * 6.2832) * l, -Math.cos(a * 6.2832) * l);
        g.stroke();
      }
    });
    ["#8d1f1c", "#1b1b1d", "#8d1f1c"].forEach((col, i) => at("card" + (i + 1), (w, h) => {
      old(w, h, "#d8d2be");
      g.fillStyle = col;
      g.font = "30px Fell, serif";
      g.textAlign = "center";
      const suit = ["♥", "♠", "♦"][i];
      for (const t2 of [0, 1]) {
        g.save();
        if (t2) {
          g.translate(w, h);
          g.rotate(Math.PI);
        }
        g.fillText("Q", 15, 27);
        g.font = "20px serif";
        g.fillText(suit, 15, 47);
        g.restore();
        g.font = "30px Fell, serif";
      }
      g.strokeStyle = col;
      g.lineWidth = 1.5;
      g.strokeRect(27, 12, w - 54, h - 24);
      g.beginPath();
      g.arc(w / 2, 46, 9, 0, 7);
      g.moveTo(w / 2 - 12, 34);
      g.lineTo(w / 2 - 6, 24);
      g.lineTo(w / 2, 33);
      g.lineTo(w / 2 + 6, 24);
      g.lineTo(w / 2 + 12, 34);
      g.moveTo(w / 2 - 15, 92);
      g.quadraticCurveTo(w / 2, 40, w / 2 + 15, 92);
      g.stroke();
    }));
    for (const [k, t2, s, f] of [["martin", "Martin", 62, "Hand"], ["lewis", "Lewis", 62, "Hand"], ["fragile", "FRAGILE", 54, "Fell"]]) at(k, (w, h) => {
      old(w, h, k === "fragile" ? "#b9a67c" : "#cdc5aa");
      g.fillStyle = "#3a3126";
      g.beginPath();
      g.arc(20, h / 2, 8, 0, 7);
      g.fill();
      g.strokeStyle = "#6d5a3a";
      g.lineWidth = 4;
      g.beginPath();
      g.arc(20, h / 2, 12, 0, 7);
      g.stroke();
      g.fillStyle = k === "fragile" ? "#7c2018" : "#1c2a3c";
      g.font = `${s}px ${f}, serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      if (k === "fragile") {
        g.strokeStyle = "#7c2018";
        g.lineWidth = 3;
        g.strokeRect(38, 22, w - 48, h - 44);
      }
      g.fillText(t2, w / 2 + 13, h / 2 + 3, w - 60);
    });
    at("letter", (w, h) => {
      old(w, h, "#cfc8b0");
      g.strokeStyle = "#26323f";
      g.lineWidth = 1.6;
      for (let y = 24; y < h - 16; y += 17) {
        g.beginPath();
        let x = 12;
        g.moveTo(x, y);
        while (x < w - 14) {
          x += 3 + rnd() * 5;
          if (rnd() < 0.16) {
            x += 6;
            g.moveTo(x, y);
          } else g.lineTo(x, y + (rnd() - 0.5) * 8);
        }
        g.stroke();
      }
      g.globalCompositeOperation = "destination-out";
      g.beginPath();
      g.moveTo(w, 0);
      g.lineTo(w, h);
      g.lineTo(w - 46, h);
      for (let y = h; y > 0; y -= 9) g.lineTo(w - 30 - rnd() * 16, y);
      g.fill();
      g.globalCompositeOperation = "source-over";
    });
    at("board", (w, h) => {
      old(w, h, "#c3bb9f");
      g.fillStyle = "#1b1c1a";
      g.textAlign = "center";
      g.font = "25px Fell, serif";
      g.fillText("The Lights Board", w / 2, 34);
      g.font = "27px Hand, serif";
      g.fillStyle = "#1c2a3c";
      g.fillText("S. Ward, Keeper", w / 2, 78);
      g.strokeStyle = "#1b1c1a88";
      g.beginPath();
      g.moveTo(30, 46);
      g.lineTo(w - 30, 46);
      g.stroke();
    });
    at("pulse", (w, h) => {
      g.fillStyle = "#16233a";
      g.font = "34px Hand, serif";
      g.textBaseline = "middle";
      g.fillText("71  64  52  38  2", 6, h / 2 + 2);
    });
    at("coal", () => {
      const X = (x) => 256 + x * 25.6, Y = (y) => 290 - y * 25.6, line = (w, a, ...q2) => {
        g.strokeStyle = `rgba(9,9,10,${a})`;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(X(q2[0]), Y(q2[1]));
        g.quadraticCurveTo(X(q2[2]), Y(q2[3]), X(q2[4]), Y(q2[5]));
        g.stroke();
      };
      for (let i = 0; i < 900; i++) {
        const a = rnd() * 6.28, d = Math.sqrt(rnd()) * 8;
        g.fillStyle = `rgba(12,12,13,${0.03 + rnd() * 0.06})`;
        g.beginPath();
        g.ellipse(X(Math.cos(a) * d * 0.9), Y(Math.sin(a) * d * 1.05 + 1), 3 + rnd() * 16, 3 + rnd() * 9, rnd() * 3, 0, 7);
        g.fill();
      }
      g.lineCap = "round";
      g.filter = "blur(1.1px)";
      for (const k of [7.3, 8.3, 9.4]) for (let i = 0; i < 2; i++) line(3.2, 0.8, -4.2 + rnd(), k, rnd() - 0.5, k + 0.55, 4.2 - rnd(), k - 0.1);
      for (const s of [-1, 1]) {
        line(4, 0.85, 1.9 * s, 0.6, 2.9 * s, -1.2, 3.1 * s, -3.6);
        line(3, 0.8, 1.6 * s, 2.9, 3 * s, 2.2, 4.7 * s, 3.1);
        line(2.4, 0.6, 1.9 * s, 2.2, 3.2 * s, 1.4, 4.9 * s, 2.3);
        for (const k of [-0.9, -0.2, 0.5, 1.2]) line(2.4, 0.8, 4.9 * s, 4 + k * 0.5, 5.7 * s, 4 + k, 6.5 * s, 4 + k * 1.7);
        line(3, 0.8, 0.5 * s, 5.2, 0.75 * s, 6, 0.6 * s, 6.9);
        line(2.4, 0.6, 4.6 * s, -0.6, 5 * s, -2.6, 4.3 * s, -4.6);
      }
      line(3, 0.7, -1.6, -5.2, 0, -5.9, 1.6, -5.2);
      g.filter = "none";
    });
    const t = new T.CanvasTexture(cv);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    t.flipY = false;
    return t;
  }
  const mat = (k) => k === "soot" ? soot ||= new T.MeshStandardMaterial({ name: "soot", map: page ||= sheet(), roughness: 0.8, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }) : k === "print" ? printed ||= new T.MeshStandardMaterial({ name: "print", map: page ||= sheet(), vertexColors: true, roughness: 0.62, metalness: 0, alphaTest: 0.35, side: T.DoubleSide }) : ctx.sys.humans.mats.get(k);
  function plain(g, colour, cell, skinI, mix) {
    g = g.index ? g.toNonIndexed() : g;
    const N = g.attributes.position.count, col = new Float32Array(N * 3), uv = new Float32Array(N * 2), si = new Uint16Array(N * 4), sw = new Float32Array(N * 4), u = g.attributes.uv, [cx, cy, cw, ch] = CELLS[cell] || CELLS.white;
    c.set(colour);
    for (let i = 0; i < N; i++) {
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
      si[i * 4] = skinI;
      sw[i * 4] = 1;
      if (mix) {
        const q2 = mix(v.fromBufferAttribute(g.attributes.position, i));
        if (q2) {
          si[i * 4 + 1] = q2[0];
          sw[i * 4 + 1] = q2[1];
          sw[i * 4] = 1 - q2[1];
        }
      }
      if (cell) {
        uv[i * 2] = (cx + 1 + (u ? u.getX(i) : 0.5) * (cw - 2)) / SW;
        uv[i * 2 + 1] = (cy + 1 + (1 - (u ? u.getY(i) : 0.5)) * (ch - 2)) / SH;
      } else {
        uv[i * 2] = u ? u.getX(i) * 0.25 : 0;
        uv[i * 2 + 1] = u ? u.getY(i) * 0.25 : 0;
      }
    }
    const o = new T.BufferGeometry();
    o.setAttribute("position", g.attributes.position);
    o.setAttribute("normal", g.attributes.normal);
    o.setAttribute("uv", new T.BufferAttribute(uv, 2));
    o.setAttribute("color", new T.BufferAttribute(col, 3));
    o.setAttribute("skinIndex", new T.BufferAttribute(si, 4));
    o.setAttribute("skinWeight", new T.BufferAttribute(sw, 4));
    return o;
  }
  function build(h, key, make) {
    const parts = h.levels[0].filter((o) => o.isSkinnedMesh && o.geometry.attributes.skinIndex), src = parts.find((o) => o.material.name === "skin") || parts[0];
    if (!src) return [];
    let lots = cache.get(key);
    const sk = src.skeleton, B = new Map(sk.bones.map((b, i) => [b.name, i]));
    if (!lots) {
      const byMat = /* @__PURE__ */ new Map(), put = (k, g) => {
        if (!byMat.has(k)) byMat.set(k, []);
        byMat.get(k).push(g);
      }, pick = (p) => parts.filter((o) => p === "skin" ? o.material.name === "skin" : p === "cloth" ? ["cloth", "oilskin"].includes(o.material.name) : ["skin", "cloth", "oilskin"].includes(o.material.name));
      const local = /* @__PURE__ */ new Map(), pts = (bone, part) => {
        const id = bone + part;
        if (local.has(id)) return local.get(id);
        const a = [];
        for (const o of pick(part)) {
          m.multiplyMatrices(sk.boneInverses[B.get(bone)], o.bindMatrix);
          const p = o.geometry.attributes.position;
          for (let i = 0; i < p.count; i++) {
            v.fromBufferAttribute(p, i).applyMatrix4(m);
            a.push(v.x, v.y, v.z);
          }
        }
        local.set(id, a);
        return a;
      };
      const kit = {
        size: h.size,
        hand: Math.abs(h.bones.f2L_1.position.y) / 0.097,
        h,
        add(k, bone, g, colour = "#fff", { at = [0, 0, 0], rot = [0, 0, 0], scale = 1, cell = null, mix = null } = {}) {
          const i = B.get(bone);
          if (i === void 0) return;
          g = plain(g, colour, k === "print" ? cell || "white" : null, i, mix && ((p) => {
            const q2 = mix(p);
            return q2 && [B.get(q2[0]), q2[1]];
          }));
          m.compose(v.set(...at), q.setFromEuler(e.set(...rot)), n.setScalar(scale));
          m2.copy(src.bindMatrix).invert().multiply(m3.copy(sk.boneInverses[i]).invert()).multiply(m);
          g.applyMatrix4(m2);
          put(k, g);
        },
        // a copy of some of his own surface, grown outward: gloves, wrappings, a fur coat, an apron. Follows him wherever he bends
        skin(k, part, { bones, grow = 2e-3, colour = "#fff", test = null, axis = null, uv = null }) {
          const want = new Set(bones);
          for (const o of pick(part)) {
            const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, I = g.index, W = g.attributes.skinWeight, S = g.attributes.skinIndex, keep = new Uint8Array(P.count), out = new Float32Array(P.count * 3), col = new Float32Array(P.count * 3), base = axis && new T.Matrix4().multiplyMatrices(sk.boneInverses[B.get(axis)], o.bindMatrix);
            for (let i = 0; i < P.count; i++) {
              let s = 0;
              for (let j = 0; j < 4; j++) if (want.has(sk.bones[S.getComponent(i, j)]?.name)) s += W.getComponent(i, j);
              v.fromBufferAttribute(P, i);
              n.fromBufferAttribute(N, i).normalize();
              const a = base ? v.clone().applyMatrix4(base) : v;
              keep[i] = s > 0.5 && (!test || test(a)) ? 1 : 0;
              const f = typeof grow === "function" ? grow(a) : grow;
              if (typeof colour === "function") colour(a, c);
              else c.set(colour);
              col[i * 3] = c.r;
              col[i * 3 + 1] = c.g;
              col[i * 3 + 2] = c.b;
              v.addScaledVector(n, f).toArray(out, i * 3);
            }
            const idx = [], L = I ? I.count : P.count;
            for (let i = 0; i < L; i += 3) {
              const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, d = I ? I.getX(i + 2) : i + 2;
              if (keep[a] && keep[b] && keep[d]) idx.push(a, b, d);
            }
            if (!idx.length) continue;
            const r = new T.BufferGeometry();
            r.setIndex(idx);
            r.setAttribute("position", new T.BufferAttribute(out, 3));
            const nn = new Float32Array(P.count * 3), uu = new Float32Array(P.count * 2), si = new Uint16Array(P.count * 4), sw = new Float32Array(P.count * 4), U = g.attributes.uv;
            for (let i = 0; i < P.count; i++) {
              nn[i * 3] = N.getX(i);
              nn[i * 3 + 1] = N.getY(i);
              nn[i * 3 + 2] = N.getZ(i);
              uu[i * 2] = U.getX(i);
              uu[i * 2 + 1] = U.getY(i);
              if (uv) {
                const q2 = uv(v.fromBufferAttribute(P, i).applyMatrix4(base));
                uu[i * 2] = q2[0];
                uu[i * 2 + 1] = q2[1];
              }
              for (let j = 0; j < 4; j++) {
                si[i * 4 + j] = S.getComponent(i, j);
                sw[i * 4 + j] = W.getComponent(i, j);
              }
            }
            r.setAttribute("normal", new T.BufferAttribute(nn, 3));
            r.setAttribute("uv", new T.BufferAttribute(uu, 2));
            r.setAttribute("color", new T.BufferAttribute(col, 3));
            r.setAttribute("skinIndex", new T.BufferAttribute(si, 4));
            r.setAttribute("skinWeight", new T.BufferAttribute(sw, 4));
            put(k, r.toNonIndexed());
          }
        },
        face(bone, x, y, r = 0.022, part = "all") {
          const a = pts(bone, part);
          let z = 9;
          for (let i = 0; i < a.length; i += 3) if (a[i + 2] < z && a[i + 2] > -0.6 && (a[i] - x) ** 2 + (a[i + 1] - y) ** 2 < r * r) z = a[i + 2];
          return z > 8 ? -0.1 : z;
        },
        round(bone, y, r = 0.014, part = "all", wide = 0.09) {
          const a = pts(bone, part), o = { x0: 9, x1: -9, z0: 9, z1: -9 };
          for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i + 1] - y) < r && Math.abs(a[i]) < wide && Math.abs(a[i + 2]) < wide) {
            o.x0 = Math.min(o.x0, a[i]);
            o.x1 = Math.max(o.x1, a[i]);
            o.z0 = Math.min(o.z0, a[i + 2]);
            o.z1 = Math.max(o.z1, a[i + 2]);
          }
          return o.x0 > 8 ? { x0: -0.03, x1: 0.03, z0: -0.035, z1: 0.035 } : o;
        },
        tube: (p, r = 16e-4, n_ = 24, closed = false) => new T.TubeGeometry(new T.CatmullRomCurve3(p.map((a) => new T.Vector3(...a)), closed), n_, r, 5, closed)
      };
      make(kit, T);
      lots = [...byMat].map(([k, l]) => [k, l.length > 1 ? mergeGeometries(l) : l[0]]);
      cache.set(key, lots);
    }
    return lots.map(([k, g]) => {
      const o = new T.SkinnedMesh(g, mat(k));
      o.name = "thing " + k;
      o.bind(sk, src.bindMatrix);
      o.boundingSphere = src.boundingSphere;
      o.boundingBox = src.boundingBox;
      o.frustumCulled = src.frustumCulled;
      o.castShadow = false;
      o.receiveShadow = true;
      o.position.copy(src.position);
      o.quaternion.copy(src.quaternion);
      o.scale.copy(src.scale);
      src.parent.add(o);
      return o;
    });
  }
  return { build, mat };
}

// js/game/forty-things.js
var BRASS = "#a98a4a";
var STEEL = "#9aa0a2";
var CORD = "#6f6146";
var DARK = "#1c1a18";
var F = (s, j) => [1, 2, 3, 4, 5].map((f) => `f${f}${s}_${j}`);
var HAND = (s) => [`hand${s}`, ...F(s, 1), ...F(s, 2), ...F(s, 3)];
var TORSO = ["hips", "spine", "chest", "neck", "shoulderL", "shoulderR"];
var noise = (x, y, z) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5;
  return s - Math.floor(s);
};
var MAKE = {
  2(k, T) {
    const w = k.round("handL", 0.012), x = (w.x0 + w.x1) / 2, z = (w.z0 + w.z1) / 2, a = (w.x1 - w.x0) / 2 + 3e-3, b = (w.z1 - w.z0) / 2 + 3e-3;
    const band = new T.TorusGeometry(1, 0.09, 6, 28);
    band.scale(a, b, 0.05);
    k.add("oilskin", "handL", band, DARK, { at: [x, 0.012, z], rot: [Math.PI / 2, 0, 0] });
    k.add("metal", "handL", new T.CylinderGeometry(0.0185, 0.0195, 8e-3, 24), STEEL, { at: [w.x0 - 5e-3, 0.012, z], rot: [0, 0, Math.PI / 2] });
    k.add("print", "handL", new T.CircleGeometry(0.0165, 24), "#fff", { at: [w.x0 - 95e-4, 0.012, z], rot: [0, -Math.PI / 2, 0], cell: "watch" });
  },
  3(k, T) {
    for (let i = 0; i < 17; i++) {
      const s = i % 2 ? 1 : -1, r = Math.sqrt(noise(i, 1, 2)) * 0.042, a = noise(i, 5, 1) * 6.28, x = s * 0.105 + Math.cos(a) * r, y = -0.075 + Math.sin(a) * r * 1.3 - (i > 12 ? 0.07 : 0);
      k.add("print", i > 12 ? "thigh" + (s < 0 ? "L" : "R") : "hips", new T.BoxGeometry(0.0135, 0.0135, 0.0135), "#e9e7dd", { at: i > 12 ? [s * 0.01 + Math.cos(a) * 0.03, y, k.face("thigh" + (s < 0 ? "L" : "R"), s * 0.01 + Math.cos(a) * 0.03, y, 0.02, "cloth") - 4e-3] : [x, y, k.face("hips", x, y, 0.02, "cloth") - 4e-3 - i % 3 * 6e-3], rot: [a, a * 2, i] });
    }
  },
  5(k) {
    for (const s of ["L", "R"]) k.skin("cloth", "skin", { bones: HAND(s), grow: 28e-4, axis: "hand" + s, colour: (v, c) => {
      const b = Math.abs(((v.y + v.z * 0.5) / 0.017 % 1 + 1) % 1 - 0.5) * 2, soot = Math.min(1, Math.max(0, (-v.y - 0.13) / 0.05));
      c.setRGB(0.74, 0.7, 0.6).multiplyScalar((0.34 + 0.66 * Math.sqrt(b)) * (1 - soot * 0.7));
    } });
  },
  6(k, T) {
    const f = (x, y) => [x, y, k.face("chest", x, y) - 3e-3], y0 = 0.02;
    k.add("cloth", "chest", k.tube([[0.062, 0.2, -0.02], f(0.055, 0.15), f(0.03, 0.085), f(4e-3, y0 + 0.012), f(-4e-3, y0 + 0.012), f(-0.03, 0.085), f(-0.055, 0.15), [-0.062, 0.2, -0.02]], 16e-4, 40), CORD);
    k.add("metal", "chest", new T.TorusGeometry(0.0105, 22e-4, 8, 26), "#c9a24c", { at: [0, y0, k.face("chest", 0, y0) - 4e-3], rot: [0.25, 0.1, 0] });
  },
  7(k, T) {
    const y = -0.03, z = k.face("head", 0, y, 0.012, "skin");
    k.add("metal", "head", new T.CylinderGeometry(28e-4, 38e-4, 0.07, 10), STEEL, { at: [6e-3, y, z - 0.028], rot: [Math.PI / 2, 0, 0.15] });
    k.add("metal", "head", new T.SphereGeometry(75e-4, 12, 9), STEEL, { at: [6e-3, y - 5e-3, z - 0.06] });
    k.add("metal", "head", new T.BoxGeometry(15e-4, 0.011, 0.05), STEEL, { at: [6e-3, y - 8e-3, z - 0.034] });
    k.add("metal", "head", new T.TorusGeometry(5e-3, 1e-3, 5, 14), STEEL, { at: [6e-3, y - 0.018, z - 0.03] });
    k.add("cloth", "head", k.tube([[6e-3, y - 0.022, z - 0.03], [0.02, y - 0.05, z - 0.012], [0.045, y - 0.075, z + 0.02], [0.07, y - 0.09, z + 0.07]], 16e-4, 20), "#b9b4a2");
  },
  8(k, T) {
    for (const s of ["L", "R"]) for (let f = 2; f < 6; f++) for (let i = 0; i < 2; i++) {
      const g = s === "L" ? -1 : 1, l = 0.03 + noise(f, i, g) * 0.024;
      k.add("cloth", `f${f}${s}_3`, new T.BoxGeometry(18e-4, l, 32e-4 + noise(i, f, 2) * 26e-4), i ? "#a89a68" : "#4a6a53", { at: [g * 68e-4, -0.019 - l * 0.32, (i - 0.5) * 5e-3], rot: [(noise(f, 3, i) - 0.5) * 0.5, 0, g * 0.16] });
    }
  },
  9(k, T) {
    const d = [[0.022, -0.09, 0.09], [0.022, -0.088, -0.05], [0.02, -0.085, -0.19], [0.014, -0.085, -0.225]];
    k.add("metal", "handR", k.tube(d.map(([x, y, z]) => [-x, y, z]), 52e-4, 20), STEEL);
    const bowl = new T.SphereGeometry(0.043, 20, 10, 0, 6.2832, 0, Math.PI / 2);
    k.add("metal", "handR", bowl, STEEL, { at: [-0.012, -0.085, -0.262], rot: [0, 0, 1.2] });
    k.add("metal", "handR", new T.TorusGeometry(0.043, 16e-4, 5, 26), STEEL, { at: [-0.012, -0.085, -0.262], rot: [Math.PI / 2, 1.2, 0] });
  },
  10(k, T) {
    const nx = 14, ny = 16, g = new T.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position, low = (x, y) => k.face("hips", x, y, 0.03, "cloth");
    for (let j = 0; j <= ny; j++) {
      const y = 0.165 - j / ny * 0.56, w = 0.105 + Math.min(1, j / 5) * 0.05, zs = [];
      for (let i = 0; i <= nx; i++) zs.push(Math.abs(i / nx - 0.5) > 0.47 ? 0 : low((i / nx - 0.5) * 2 * w, y));
      const f = Math.min(...zs.slice(3, -3));
      for (let i = 0; i <= nx; i++) {
        const u = (i / nx - 0.5) * 2, own = zs[i] || zs[i ? i - 1 : 1] + 0.02, fall = j > 6 ? f + 5e-3 + 0.05 * u * u : own;
        p.setXYZ(j * (nx + 1) + i, u * w, y, Math.min(own, fall) - (Math.abs(u) > 0.6 ? 0.028 : 0.011) - Math.sin(u * 9 + j * 0.3) * 35e-4 * Math.min(1, j / 8));
      }
    }
    g.computeVertexNormals();
    k.add("cloth", "hips", g, "#c9c6b6", { mix: (v) => v.y < -0.02 ? [v.x < 0 ? "thighL" : "thighR", Math.min(0.7, (-0.02 - v.y) * 3) * Math.min(1, Math.abs(v.x) * 14)] : null });
    const r = k.round("hips", 0.14, 0.02, "cloth", 0.24), z = r.z1 + 8e-3, tie = (p2, w = 42e-4) => k.add("cloth", "hips", k.tube(p2, w, 26), "#b5b1a0");
    tie([[r.x0 - 3e-3, 0.14, 0], [r.x0 * 0.7, 0.142, z * 0.8], [0, 0.14, z], [r.x1 * 0.7, 0.142, z * 0.8], [r.x1 + 3e-3, 0.14, 0]]);
    for (const s of [-1, 1]) {
      tie([[0, 0.14, z + 6e-3], [s * 0.05, 0.168, z + 0.02], [s * 0.088, 0.15, z + 0.012], [s * 0.05, 0.128, z + 0.016], [0, 0.14, z + 8e-3]], 5e-3);
      tie([[0, 0.14, z + 6e-3], [s * 0.028, 0.08, z + 0.012], [s * 0.04, -0.02, z + 4e-3]], 45e-4);
    }
    k.add("cloth", "hips", new T.SphereGeometry(0.012, 10, 8), "#b5b1a0", { at: [0, 0.14, z + 0.01] });
  },
  11(k, T) {
    for (const s of ["L", "R"]) {
      k.skin("cloth", "skin", { bones: HAND(s), grow: 19e-4, axis: "hand" + s, test: (v) => v.y < 0.035, colour: (v, c) => c.setRGB(1.15, 1.15, 1.1) });
    }
  },
  19() {
  },
  20() {
  },
  21(k) {
    k.skin("soot", "skin", { bones: ["head", "jaw", "neck"], axis: "head", grow: 9e-4, test: (v) => v.z < 5e-3 && Math.abs(v.x) < 0.095 && v.y > -0.085 && v.y < 0.112, uv: (v) => [(512 + 256 + v.x * 2560) / 1024, (290 - v.y * 2560) / 512] });
  },
  22(k, T) {
    const w = k.round("shinL", -0.2, 0.03, "all", 0.12), z = w.z0 - 2e-3, g = new T.PlaneGeometry(0.085, 0.11, 6, 6), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getX(i) ** 2 * 5 + Math.sin(p.getY(i) * 46) * 3e-3);
    g.computeVertexNormals();
    k.add("print", "shinL", g, "#fff", { at: [(w.x0 + w.x1) / 2 + 0.01, -0.165, z - 4e-3], rot: [0.12, Math.PI, 0.2], cell: "letter" });
  },
  23(k, T) {
    for (let i = 0; i < 3; i++) {
      const g = new T.PlaneGeometry(0.058, 0.084);
      g.translate(0, 0.034, 0);
      g.rotateZ((1 - i) * 0.34);
      g.rotateX(-Math.PI / 2);
      g.rotateZ(-Math.PI / 2);
      k.add("print", "handR", g, "#fff", { at: [-4e-3 - i * 14e-4, -0.085 - i * 4e-3, -0.028], rot: [0, -0.28, 0], cell: "card" + (i + 1) });
    }
  },
  24(k, T) {
    const e = k.h.bones.eyeL.position, z = e.z - 0.019, x = Math.abs(e.x) + 2e-3;
    for (const s of [-1, 1]) {
      k.add("metal", "head", new T.TorusGeometry(0.0215, 14e-4, 6, 30), "#7d7869", { at: [s * x, e.y, z] });
      k.add("glass", "head", new T.CircleGeometry(0.021, 26), "#c8d6d2", { at: [s * x, e.y, z - 5e-4], rot: [0, Math.PI, 0] });
      k.add("metal", "head", k.tube([[s * (x + 0.021), e.y + 4e-3, z], [s * 0.071, e.y + 6e-3, z + 0.012], [s * 0.079, e.y + 4e-3, z + 0.07], [s * 0.078, e.y - 0.012, z + 0.1]], 12e-4, 18), "#7d7869");
    }
    k.add("metal", "head", k.tube([[-x + 0.0205, e.y + 3e-3, z], [0, e.y + 9e-3, z - 6e-3], [x - 0.0205, e.y + 3e-3, z]], 14e-4, 12), "#7d7869");
  },
  25() {
  },
  26(k, T) {
    k.add("metal", "handR", new T.TorusGeometry(0.026, 22e-4, 7, 30), "#5d5a52", { at: [-0.02, -0.12, -0.01], rot: [0, Math.PI / 2, 0] });
    for (let i = 0; i < 8; i++) {
      const a = -2.6 + i * 0.15, y = -0.12 + Math.sin(a) * 0.026, z = -0.01 + Math.cos(a) * 0.026, b = 8e-3 + noise(i, 2, 2) * 0.014, s = i % 2 ? 1 : -1, l = 0.042 + noise(i, 1, 4) * 0.016, dy = Math.sin(a), dz = Math.cos(a), P = (t, o) => [-0.02 - i * 16e-4 + o, y + dy * t * l + o * 0.6, z + dz * t * l - o * 0.5];
      k.add("metal", "handR", k.tube([P(0.05, 0), P(0.45, 0), P(0.72, s * b * 0.6), P(1, s * b * 1.7)], 26e-4, 12), i % 3 ? "#6a6250" : BRASS);
      k.add("metal", "handR", new T.TorusGeometry(68e-4, 18e-4, 5, 12), i % 3 ? "#6a6250" : BRASS, { at: P(0, 0), rot: [0, Math.PI / 2, 0] });
      k.add("metal", "handR", new T.BoxGeometry(22e-4, 8e-3, 0.011), i % 3 ? "#6a6250" : BRASS, { at: P(0.92, s * b * 1.4) });
    }
  },
  28(k, T) {
    const z = k.face("hips", 0.13, 0.02, 0.03, "cloth"), lift = -0.05;
    k.add("oilskin", "hips", round(T, 0.22, 0.15, 0.07, 0.025), "#241a14", { at: [0.13, -0.02, z - 0.03], rot: [0, 0, -0.15] });
    k.add("metal", "hips", new T.BoxGeometry(0.05, 0.012, 6e-3), BRASS, { at: [0.135, 0.03, z - 0.067], rot: [0, 0, -0.15] });
    k.add("oilskin", "hips", k.tube([[0.05, 0.06, z - 0.03], [0.07, 0.12, z - 0.05], [0.16, 0.13, z - 0.05], [0.2, 0.05, z - 0.03]], 5e-3, 20), "#241a14");
    k.add("metal", "hips", new T.CylinderGeometry(0.033, 0.033, 5e-3, 32), "#8b8d8c", { at: [0.1, 0.03, z - 0.071 + lift * 0.1], rot: [Math.PI / 2 - 0.12, 0, 0] });
    k.add("glass", "hips", new T.CircleGeometry(0.029, 30), "#dfe9ea", { at: [0.1, 0.03, z - 0.0795], rot: [-0.12, Math.PI, 0] });
    k.add("metal", "hips", new T.CylinderGeometry(5e-3, 6e-3, 0.06, 10), "#8b8d8c", { at: [0.1, 0.081, z - 0.066], rot: [-0.12, 0, 0] });
  },
  29(k, T) {
    const w = k.round("handL", 0.04, 0.035, "skin", 0.06), g = new T.CylinderGeometry(1, 1, 0.078, 10, 1, true, 0.95 - 0.36, 0.72), u = g.attributes.uv;
    for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i), 1 - u.getX(i));
    g.scale((w.x1 - w.x0) / 2 + 18e-4, 1, (w.z1 - w.z0) / 2 + 18e-4);
    k.add("print", "handL", g, "#fff", { at: [(w.x0 + w.x1) / 2, 0.045, (w.z0 + w.z1) / 2], cell: "pulse" });
  },
  // along the inside of the wrist
  30(k, T) {
    const g = round(T, 0.115, 0.165, 0.046, 0.012), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      if (Math.abs(x) < 0.05) p.setZ(i, p.getZ(i) * (1 + 0.5 * Math.cos(x * 24) * Math.cos(y * 14)));
    }
    g.computeVertexNormals();
    const z = k.face("chest", 0.01, -0.07, 0.05) - 0.032;
    k.add("oilskin", "chest", g, "#17120f", { at: [0.01, -0.07, z], rot: [0, 0, 0.12] });
    const pages = new T.BoxGeometry(0.108, 0.156, 0.034);
    k.add("cloth", "chest", pages, "#b3aa90", { at: [0.016, -0.071, z], rot: [0, 0, 0.12] });
    k.add("metal", "chest", new T.BoxGeometry(3e-3, 0.05, 1e-3), BRASS, { at: [6e-3, -0.055, z - 0.036], rot: [0, 0, 0.12] });
    k.add("metal", "chest", new T.BoxGeometry(0.028, 3e-3, 1e-3), BRASS, { at: [5e-3, -0.045, z - 0.036], rot: [0, 0, 0.12] });
  },
  31(k, T) {
    const col = (v, c) => {
      const q = 0.55 + 0.45 * noise(Math.round(v.x * 50), Math.round(v.y * 30), Math.round(v.z * 50));
      c.setRGB(0.2 * q, 0.145 * q, 0.105 * q);
    };
    k.skin("fur", "cloth", { bones: [...TORSO, "armL", "armR", "foreL", "foreR", "twistL", "twistR", "thighL", "thighR"], axis: "hips", grow: (v) => 0.03 + 0.012 * noise(v.x * 9, v.y * 7, v.z * 9), test: (v) => v.y > -0.34, colour: col });
    const a = [];
    for (let i = 0; i <= 12; i++) {
      const t = -2.5 + i * 5 / 12;
      a.push([Math.sin(t) * 0.105, 0.245 - Math.max(0, Math.cos(t)) * 0.15, -Math.cos(t) * 0.085 - 0.012]);
    }
    const g = k.tube(a, 0.038, 40), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const q = 1 + 0.1 * (noise(i, 1, 1) - 0.5);
      p.setXYZ(i, p.getX(i) * q, p.getY(i), p.getZ(i) * q);
    }
    g.computeVertexNormals();
    k.add("fur", "chest", g, "#4b3526");
  },
  32(k, T) {
    const s = new T.Shape();
    s.moveTo(-0.034, 0);
    s.lineTo(-0.036, 0.085);
    s.quadraticCurveTo(-0.066, 0.1, -0.07, 0.135);
    s.quadraticCurveTo(-0.06, 0.148, -0.05, 0.134);
    s.lineTo(-0.036, 0.116);
    for (let i = 0; i < 4; i++) {
      const x = -0.034 + i * 0.0172, h = 0.19 + [0, 0.012, 6e-3, -0.014][i];
      s.lineTo(x, h - 8e-3);
      s.quadraticCurveTo(x + 78e-4, h + 6e-3, x + 0.0155, h - 8e-3);
      s.lineTo(x + 0.0163, 0.128);
    }
    s.lineTo(0.034, 0);
    const g = new T.ExtrudeGeometry(s, { depth: 7e-3, bevelEnabled: true, bevelThickness: 3e-3, bevelSize: 3e-3, bevelSegments: 2, curveSegments: 5 });
    g.translate(0, -0.06, -3e-3);
    k.add("fur", "handR", g, "#5b4230", { at: [-0.03, -0.1, -0.02], rot: [0.5, Math.PI / 2, 0], scale: 0.92 });
    k.add("fur", "handR", new T.TorusGeometry(0.034, 0.013, 7, 18), "#3b2a1f", { at: [-0.03, -0.065, 8e-3], rot: [1.9, 0, 0] });
  },
  33(k, T) {
    const z = 0, W = 0.3, D = 0.2, B = "root";
    const at = [0.42, 0.04, 0], rim = (y, r) => {
      k.add("oilskin", "hips", new T.BoxGeometry(W, 0.012, D), "#2a1d14", r(0, 0, 0));
      for (const [a, b, w, d] of [[0, D / 2, W, 0.01], [0, -D / 2, W, 0.01], [W / 2, 0, 0.01, D], [-W / 2, 0, 0.01, D]]) k.add("oilskin", "hips", new T.BoxGeometry(w, 0.045, d), "#33241a", r(a, 0.022, b));
      k.add("cloth", "hips", new T.BoxGeometry(W - 0.02, 0.014, D - 0.02), "#4a1f23", r(0, 0.012, 0));
    };
    const zf = k.face("hips", 0, 0.1, 0.06, "cloth"), low = (x, y, d) => ({ at: [x * 0.8, 0.16 + d * 0.8, zf - 0.012 - y], rot: [Math.PI / 2, 0, 0], scale: 0.8 });
    rim(0, low);
    let n = 0;
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
      const x = (i - 2) * 0.054, d = (j - 1) * 0.056, r = low(x, 0.02, d);
      k.add("oilskin", "hips", new T.TorusGeometry(0.016, 25e-4, 4, 14), "#2c1114", { at: r.at, scale: 0.8 });
      if ([1, 4, 7, 9, 13].includes(n++)) continue;
      const e = low(x, 0.026, d);
      k.add("print", "hips", new T.SphereGeometry(0.0145, 12, 8), "#e4e2d8", { at: e.at, scale: 0.8 });
      const c = ["#3d5a63", "#5a4a2c", "#4c6152"][(i + j) % 3], q = (noise(i, j, 1) - 0.5) * 0.5;
      k.add("print", "hips", new T.SphereGeometry(75e-4, 9, 5), c, { at: [e.at[0] + q * 8e-3, e.at[1] + q * 6e-3, e.at[2] - 66e-4], scale: 0.8 });
      k.add("print", "hips", new T.SphereGeometry(36e-4, 7, 5), "#070707", { at: [e.at[0] + q * 0.01, e.at[1] + q * 8e-3, e.at[2] - 0.0106], scale: 0.8 });
    }
    const lid = new T.BoxGeometry(W * 0.8, D * 0.8, 0.012);
    k.add("oilskin", "hips", lid, "#2a1d14", { at: [0, 0.16 + D * 0.8 - 2e-3, zf - 0.03], rot: [-0.5, 0, 0] });
  },
  34(k) {
    k.skin("cloth", "skin", { bones: ["f2L_3", "f3L_3", "f4L_3", "f5L_3"], axis: "handL", grow: 8e-4, colour: (v, c) => c.setRGB(0.5, 0.47, 0.43) });
  },
  35(k, T) {
    tag(k, T, "martin");
  },
  36(k, T) {
    tag(k, T, "lewis");
  },
  41(k, T) {
    tag(k, T, "fragile", 0.118, 0.057);
  },
  37(k, T) {
    const z = k.face("spine", 0, 0.02, 0.06, "cloth") - 0.046, at = [0, 0.02, z];
    for (let i = 0; i < 46; i++) {
      const a = noise(i, 1, 7) * 6.28, r = Math.sqrt(noise(i, 2, 7)) * 0.03, y = (noise(i, 3, 7) - 0.55) * 0.085;
      k.add("cloth", "spine", new T.DodecahedronGeometry(85e-4 + noise(i, 4, 7) * 4e-3), ["#5d4a41", "#6e5a4d", "#483d39", "#7a5547"][i % 4], { at: [at[0] + Math.cos(a) * r, at[1] + y, z + Math.sin(a) * r], rot: [a, r * 90, 0] });
    }
    k.add("glass", "spine", new T.CylinderGeometry(0.041, 0.041, 0.12, 26, 1, true), "#c6d5d0", { at });
    k.add("glass", "spine", new T.CylinderGeometry(0.039, 0.041, 4e-3, 26), "#c6d5d0", { at: [0, 0.02 - 0.06, z] });
    k.add("metal", "spine", new T.CylinderGeometry(0.039, 0.039, 0.016, 26), "#77746a", { at: [0, 0.088, z] });
    k.add("metal", "spine", k.tube([[-0.04, 0.078, z], [-0.02, 0.1, z - 0.034], [0.02, 0.1, z - 0.034], [0.04, 0.078, z]], 15e-4, 14), "#77746a");
  },
  38(k, T) {
    const x = -0.085, y = 0.035, z = k.face("chest", x, y, 0.03, "cloth");
    k.add("print", "chest", new T.BoxGeometry(0.118, 0.06, 28e-4), "#fff", { at: [x, y + 0.018, z - 6e-3], rot: [0.04, Math.PI, -0.22], cell: "board" });
    k.add("cloth", "chest", new T.BoxGeometry(0.1, 0.034, 6e-3), "#141517", { at: [x, y - 0.018, z - 8e-3] });
    k.add("metal", "chest", new T.CylinderGeometry(0.014, 0.014, 3e-3, 20), BRASS, { at: [0.07, 0.07, k.face("chest", 0.07, 0.07, 0.03, "cloth") - 2e-3], rot: [Math.PI / 2, 0, 0] });
  },
  39(k, T) {
    const P = (x, y) => [x, y, k.face("chest", x, y) - 5e-3];
    k.add("cloth", "chest", k.tube([[0.06, 0.2, -0.02], P(0.055, 0.14), P(0.025, 0.05), P(0, 0), P(-0.025, 0.05), P(-0.055, 0.14), [-0.06, 0.2, -0.02]], 18e-4, 40), CORD);
    const z = k.face("chest", 0, -0.05, 0.03) - 8e-3, c = "#d8b460";
    k.add("metal", "chest", new T.TorusGeometry(0.0165, 42e-4, 9, 26), c, { at: [0, -0.016, z] });
    k.add("metal", "chest", new T.CylinderGeometry(45e-4, 45e-4, 0.085, 12), c, { at: [0, -0.074, z] });
    k.add("metal", "chest", new T.CylinderGeometry(65e-4, 65e-4, 6e-3, 12), c, { at: [0, -0.04, z] });
    for (const [y, w] of [[-0.108, 0.024], [-0.096, 0.018]]) k.add("metal", "chest", new T.BoxGeometry(w, 8e-3, 4e-3), c, { at: [w / 2, y, z] });
  },
  40(k, T) {
    for (const s of [-1, 1]) {
      const line = [];
      for (let i = 0; i <= 6; i++) {
        const x = s * (0.055 + i * 0.0135), y = 0.045 - i * 6e-3;
        line.push([x, y, k.face("hips", x, y, 0.032, "cloth") - 3e-3]);
      }
      k.add("cloth", "hips", k.tube(line, 36e-4, 24), "#0d0d0e");
      for (let i = 0; i < 6; i++) {
        const [x, y, z] = line[i], q = 0.011;
        k.add("cloth", "hips", k.tube([[x, y - q, z - 3e-3], [x + s * 6e-3, y, z - 65e-4], [x + s * 0.011, y + q, z - 3e-3]], 17e-4, 6), "#d9d2b8");
        k.add("cloth", "hips", k.tube([[x + s * 0.011, y - q, z - 3e-3], [x + s * 5e-3, y, z - 7e-3], [x, y + q, z - 3e-3]], 17e-4, 6), "#d9d2b8");
      }
    }
  }
};
function round(T, w, h, d, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  const g = new T.ExtrudeGeometry(s, { depth: d - 0.01, bevelEnabled: true, bevelThickness: 5e-3, bevelSize: 4e-3, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -(d - 0.01) / 2);
  return g;
}
function tag(k, T, cell, w = 0.098, h = 0.046) {
  const x = -0.01, y = 0.045, z = k.face("chest", x, y, 0.045, "cloth") - 8e-3;
  k.add("print", "chest", new T.BoxGeometry(w, h, 16e-4), "#fff", { at: [x, y, z], rot: [0.06, Math.PI, 0.1], cell });
  const e = x + w * 0.42;
  k.add("cloth", "chest", k.tube([[e, y + 4e-3, z - 2e-3], [e - 0.012, y + 0.05, z - 4e-3], [4e-3, y + 0.085, k.face("chest", 0, y + 0.085) - 4e-3], [e - 0.022, y + 0.045, z - 1e-3], [e - 2e-3, y - 2e-3, z - 2e-3]], 14e-4, 26), CORD);
}
var HOLD = { 2: ["L", "dead", 0.8], 9: ["R", "grip", 1], 23: ["R", "grip", 0.55], 26: ["R", "grip", 0.8], 30: ["LR", "flat", 1], 19: ["LR", "grip", 0.7], 25: ["R", "flat", 0.8], 32: ["R", "grip", 0.6], 37: ["LR", "flat", 1] };
function makeThings(ctx) {
  const S = ctx.state, kit = makeKit(ctx), on = /* @__PURE__ */ new Map();
  let t = 0, busy = false;
  const fonts = Promise.all(["40px Hand", "40px Fell"].map((f) => document.fonts?.load?.(f))).catch(() => {
  });
  let ready = false;
  fonts.then(() => {
    ready = true;
  });
  const arms = (h, sides) => {
    const c = h.compiled("hands_folded");
    if (!c) return;
    for (const s of sides) for (const b of ["arm", "fore", "twist", "hand"]) {
      const i = h.index[b + s];
      if (i !== void 0) for (let j = 0; j < 4; j++) h.A.q[i * 4 + j] = c.q[i * 4 + j];
    }
  };
  function pose(n, b, h) {
    const up = b.face === "up" && b.phase !== "drag" || b.phase === "bunk" || b.phase === "named", q = HOLD[n];
    if (h.driven) return;
    if (q && up) {
      arms(h, q[0]);
      for (const s of q[0]) h.A.hand(s, q[1], q[2]);
    } else if (q) for (const s of q[0]) h.A.hand(s, q[1] === "flat" ? "dead" : q[1], q[2]);
    if (n === 20) h.lids(-0.22);
    if (n === 29 && up) {
      h.A.limb("arm", "L", 2, 40, 52);
      h.A.limb("fore", "L", 22, 0, 0);
      h.A.limb("hand", "L", 4, 78, 0);
    }
    if (n === 34 && up) h.A.limb("hand", "L", 4, 78, 0);
    if ((n === 5 || n === 11 || n === 8) && up) {
      arms(h, "R");
      h.A.hand("R", "dead", 0.6);
    }
    h.now.copy(h.A);
    h.fadeT = h.fade;
    h.dirty = true;
  }
  const api = {
    of: (n) => !!MAKE[n],
    held: (b) => on.get(b?.id)?.list || null,
    update(dt) {
      if (!ready || ctx.flags.nodraw || (t -= dt) > 0) {
        for (const o of on.values()) if (o.h.poseName !== o.pose && !o.h.dead) {
          o.pose = o.h.poseName;
          pose(o.n, o.b, o.h);
        }
        return;
      }
      t = 0.2;
      const B = S.bodies, G = ctx.sys.bodies;
      if (!G?.humanOf) return;
      for (const [id, o] of on) if (o.h.dead) on.delete(id);
      for (let i = 0; i < B.length; i++) {
        const b = B[i], h = b.who > 0 && MAKE[b.who] ? G.humanOf(b) : null;
        if (!h) continue;
        let o = on.get(b.id);
        if (o && o.h !== h) o = null;
        if (!o) {
          if (busy) continue;
          busy = true;
          try {
            o = { n: b.who, b, h, pose: null, list: kit.build(h, b.who + h.name, MAKE[b.who]) };
          } catch (e) {
            console.warn("[forty] could not dress", b.who, e);
            o = { n: b.who, b, h, pose: null, list: [] };
          }
          on.set(b.id, o);
          if (b.who === 25) for (const f of ["f4R_2", "f5R_2"]) h.bones[f]?.scale.setScalar(1e-3);
        }
        const v = h.root.visible && h.lod < 2;
        for (let j = 0; j < o.list.length; j++) o.list[j].visible = v;
      }
      busy = false;
      for (const o of on.values()) if (o.h.poseName !== o.pose) {
        o.pose = o.h.poseName;
        pose(o.n, o.b, o.h);
      }
    }
  };
  return api;
}

// js/game/awards.js
var AWARDS = Object.freeze([
  ["first_watch", "First Watch", "Finish Night One."],
  ["trust_your_ears", "Trust Your Ears", "Finish Night Two."],
  ["high_water", "High Water", "Finish Night Three."],
  ["dead_low", "Dead Low", "Finish Night Four."],
  ["sixty_years", "Sixty Years to the Night", "Finish Night Five."],
  ["new_silas", "The New Silas", "Ending One."],
  ["called_in", "Called In", "Ending Two."],
  ["island_stands", "The Island Stands", "Ending Three."],
  ["roll_call", "Roll Call", "Every name, read out."],
  ["he_could_swim", "He Could Swim", "Lay Joss to rest."],
  ["hold_on", "Hold On", "Give Annie back the button."],
  ["what_year_is_it", "What Year Is It", "Tell June the truth."],
  ["brother", "Brother", "Log Hugh Pell."],
  ["forty_and_one", "Forty and One", "Log the stowaway."],
  ["wrong_tags", "Wrong Tags", "Log both Holt twins in one run."],
  ["six_of_ten", "Six of Ten", "Lay six of the storm’s ten to rest."],
  ["halfway_down", "Halfway Down", "Twenty names in your Book."],
  ["the_whole_ship", "The Whole Ship", "Forty-one names."],
  ["still_warm", "Still Warm", "Save a survivor."],
  ["we_dont_want_any", "We Don’t Want Any", "Turn away the man at the door."],
  ["good_evening", "Good Evening", "Let him in."],
  ["no_echo", "No Echo", "Refuse five ships that were not ships."],
  ["under", "Under", "Be dragged down, and still see the dawn."],
  ["count_is_wrong", "The Count Is Wrong", "Find the extra one before Pell does."],
  ["silas", "Good Night, Silas", "Knock back."],
  ["two_lights", "Two Lights", "Signal Gannet Light."],
  ["elias", "Elias", "See the right face in the helmet."],
  ["pilchards", "Pilchards", "Feed Wick five nights in a row."],
  ["tomorrows_date", "Tomorrow’s Date", "Find yourself."],
  ["long_watch", "The Long Watch", "Ten nights."]
].map(([id, name, how]) => Object.freeze({ id, name, how })));
var BY = new Map(AWARDS.map((a) => [a.id, a]));
var NIGHT = ["", "first_watch", "trust_your_ears", "high_water", "dead_low", "sixty_years"];
function create(ctx) {
  const S = ctx.state, bus = ctx.bus, things = ctx.flags?.nodraw || typeof document === "undefined" ? null : makeThings(ctx);
  let tick = 0;
  const got = () => S.perm.achievements ||= {}, flags = () => S.run.flags, id_ = () => S.run.endless ? "e" + S.run.endless.n : S.run.night;
  const api = {
    get list() {
      return AWARDS.map((a) => ({ ...a, got: got()[a.id] || null }));
    },
    get count() {
      return AWARDS.filter((a) => got()[a.id]).length;
    },
    has: (id) => !!got()[id],
    give(id) {
      const a = BY.get(id);
      if (!a || got()[id]) return false;
      got()[id] = { n: S.run.night, run: S.perm.runs + 1, long: !!S.run.endless || void 0 };
      ctx.save?.savePerm?.();
      bus.emit("award", { id, name: a.name, how: a.how });
      ctx.sys.ui?.award?.(a);
      return true;
    },
    things,
    update(dt) {
      things?.update(dt);
    },
    // what each of the forty-one has on them (forty-things.js)
    fixed(dt) {
      if ((tick += dt) < 0.5) return;
      tick = 0;
      if (flags().knockedBack) api.give("silas");
    }
  };
  const fed = () => S.perm.fed ||= { row: 0, last: null };
  bus.on("achievement", ({ id }) => {
    if (id === "silas") return;
    api.give(id);
  });
  bus.on("night:end", () => {
    if (!S.run.endless) api.give(NIGHT[S.run.night]);
    if (flags().wasUnder === id_()) api.give("under");
    const f = fed();
    if (f.last !== key()) {
      f.row = 0;
    }
  });
  bus.on("player:rescued", () => {
    flags().wasUnder = id_();
  });
  const key = () => `${S.run.seed}:${id_()}`;
  bus.on("cat:fed", () => {
    const f = fed();
    if (f.last === key()) return;
    f.last = key();
    f.row++;
    ctx.save?.savePerm?.();
    if (f.row >= 5) api.give("pilchards");
  });
  let pellSaid = false;
  bus.on("dawn:start", () => {
    pellSaid = false;
  });
  bus.on("voice:start", ({ line }) => {
    if (line === "pell.dawn.miscount") pellSaid = true;
    if (line === "silas.goodnight") api.give("silas");
  });
  bus.on("morgue:lift", ({ what }) => {
    if (what === "hermit" && !pellSaid) api.give("count_is_wrong");
  });
  bus.on("gannet:copy", () => api.give("two_lights"));
  bus.on("diver:face", (d) => {
    const e = d?.e;
    if ([d?.who, d?.face, e?.face, e?.who, e?.o?.face, e?.o?.who].includes("elias")) api.give("elias");
  });
  bus.on("scare", (d) => {
    if (d?.n === 35) flags().selfBody = true;
  });
  bus.on("body:self", () => api.give("tomorrows_date"));
  bus.on("body:roll", ({ body }) => {
    if (body?.self || body?.who === "self" || body?.model === "self") api.give("tomorrows_date");
  });
  return api;
}
export {
  AWARDS,
  create as default
};
