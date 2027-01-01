// js/env/sand-shapes.js
var chain = (...p) => p.slice(1).map((b, i) => [...p[i], ...b]);
var dot = (u, v, r, k) => [u, v, r, k, u, v, r, k];
var SHAPES = {
  // rubber boot, right foot; the left one is mirrored
  boot: { soft: 8e-3, len: 0.17, parts: chain([2e-3, -0.112, 0.037, 1], [6e-3, -0.035, 0.032, 0.74], [2e-3, 0.058, 0.05, 0.93], [-8e-3, 0.108, 0.041, 1.06]) },
  bare: { soft: 0.01, len: 0.16, parts: [...chain([0, -0.092, 0.03, 1], [0.014, -0.012, 0.02, 0.55], [6e-3, 0.055, 0.04, 0.9]), dot(-0.03, 0.104, 0.015, 0.9), dot(-8e-3, 0.114, 0.0105, 0.75), dot(0.01, 0.111, 98e-4, 0.7), dot(0.026, 0.102, 92e-4, 0.65), dot(0.04, 0.089, 88e-4, 0.6)] },
  // lying person; v points from the feet to the head
  body: { soft: 0.085, len: 1, parts: [dot(0, 0.8, 0.105, 0.62), ...chain([0, 0.62, 0.1, 0.5], [0, 0.46, 0.18, 0.92], [0, 0.02, 0.175, 1]), ...chain([-0.17, 0.52, 0.09, 0.8], [0.17, 0.52, 0.09, 0.8]), ...chain([-0.09, 0, 0.095, 0.9], [-0.11, -0.42, 0.07, 0.55], [-0.13, -0.84, 0.05, 0.62]), ...chain([0.09, 0, 0.095, 0.9], [0.12, -0.42, 0.07, 0.55], [0.15, -0.84, 0.05, 0.62]), ...chain([-0.25, 0.44, 0.055, 0.5], [-0.33, 0.02, 0.045, 0.55]), ...chain([0.25, 0.44, 0.055, 0.5], [0.36, 0.06, 0.045, 0.55])] },
  hand: { soft: 9e-3, len: 0.13, parts: [...chain([0, -0.045, 0.036, 0.9], [0, 0.01, 0.043, 1]), ...chain([-0.033, 0.035, 0.0105, 0.8], [-0.046, 0.098, 85e-4, 0.85]), ...chain([-0.011, 0.045, 0.011, 0.8], [-0.014, 0.117, 88e-4, 0.9]), ...chain([0.012, 0.044, 0.011, 0.8], [0.018, 0.11, 86e-4, 0.85]), ...chain([0.033, 0.034, 98e-4, 0.75], [0.046, 0.086, 78e-4, 0.8]), ...chain([-0.04, -0.03, 0.014, 0.8], [-0.082, 0.022, 0.01, 0.85])] },
  round: { soft: 0.03, len: 0.12, parts: [dot(0, 0, 0.1, 1)] },
  // knee, can, bucket; scaled by size
  leg: { soft: 0.05, len: 0.18, parts: [dot(0, 0, 0.105, 1)] }
  // a leg sunk in a soft patch
};
var SHAPE_ID = { boot: 0, bare: 1, body: 2, hand: 3, round: 4, leg: 5, groove: 6 };
function evalShape(S, u, v, soft, out) {
  let dm = 9, km = 0;
  const P = S.parts;
  for (let i = 0; i < P.length; i++) {
    const p = P[i], dx = p[4] - p[0], dy = p[5] - p[1], l = dx * dx + dy * dy, t = l > 0 ? Math.min(1, Math.max(0, ((u - p[0]) * dx + (v - p[1]) * dy) / l)) : 0;
    const d = Math.hypot(u - p[0] - dx * t, v - p[1] - dy * t) - (p[2] + (p[6] - p[2]) * t);
    if (d < dm) dm = d;
    if (d < 0) {
      const s = Math.min(1, -d / Math.min(soft, (p[2] + (p[6] - p[2]) * t) * 0.95)), k = (p[3] + (p[7] - p[3]) * t) * s * s * (3 - 2 * s);
      if (k > km) km = k;
    }
  }
  out.d = dm;
  out.k = km;
  return out;
}
var f = (x) => {
  const s = (+x).toFixed(4);
  return s;
};
var SHAPES_GLSL = (
  /* glsl */
  `
void shPart(vec2 p, vec4 a, vec4 b, float soft, inout vec2 o){ vec2 e=b.xy-a.xy; float l=dot(e,e), t=l>0.?clamp(dot(p-a.xy,e)/l,0.,1.):0., r=mix(a.z,b.z,t), d=length(p-a.xy-e*t)-r; o.x=min(o.x,d);
  if(d<0.){ float s=min(1.,-d/min(soft,r*.95)); o.y=max(o.y,mix(a.w,b.w,t)*s*s*(3.-2.*s)); } }
vec2 shEval(int id, vec2 p, float soft){ vec2 o=vec2(9.,0.);
${Object.entries(SHAPES).map(([n, S]) => `  if(id==${SHAPE_ID[n]}){ ${S.parts.map((p) => `shPart(p,vec4(${p.slice(0, 4).map(f)}),vec4(${p.slice(4).map(f)}),soft,o);`).join(" ")} return o; }`).join("\n")}
  return o; }
// Sole of a rubber boot: slanted bars, a smooth waist and a heel block. 0..1
float shTread(vec2 p){ float heel=smoothstep(-.052,-.060,p.y), fore=smoothstep(-.012,.004,p.y), a=abs(p.x)*.55+p.y; float bar=smoothstep(.30,.55,abs(fract(a/.026)-.5)*2.), hb=smoothstep(.30,.55,abs(fract(p.y/.022)-.5)*2.); return max(fore*bar,heel*hb); }
`
);
var sm = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
var sinkDepth = (w, vary = 0.5) => {
  const a = sm(0.3, 0.42, w), b = sm(0.86, 0.95, w);
  return ((0.03 + 0.02 * vary) * (1 - a) + (8e-3 + 4e-3 * vary) * a) * (1 - b) + (0.06 + 0.04 * vary) * b;
};
var TAN34 = Math.tan(34 * Math.PI / 180);
var holdTan = (w) => {
  const a = sm(0.3, 0.46, w), b = sm(0.86, 0.97, w);
  return (TAN34 * (1 - a) + 2.6 * a) * (1 - b) + 0.8 * b;
};
var HOLD_GLSL = (
  /* glsl */
  `
float holdTan(float w){ float a=smoothstep(.30,.46,w), b=smoothstep(.86,.97,w); return mix(mix(${TAN34.toFixed(5)},2.6,a),.8,b); }`
);

export {
  SHAPES,
  SHAPE_ID,
  evalShape,
  SHAPES_GLSL,
  sinkDepth,
  holdTan,
  HOLD_GLSL
};
