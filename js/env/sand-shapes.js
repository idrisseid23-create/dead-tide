// The shapes that press into sand, described once as rounded parts and used twice: in JS for the rough height map
// (feet and bodies) and as generated GLSL for the fine patch (picture).
// A part is a round-ended bar: [u0, v0, r0, k0, u1, v1, r1, k1] in metres; u = right, v = forward, k = how deep (0..1).
const chain = (...p) => p.slice(1).map((b, i) => [...p[i], ...b]), dot = (u, v, r, k) => [u, v, r, k, u, v, r, k];
export const SHAPES = {
  // rubber boot, right foot; the left one is mirrored
  boot: { soft: .008, len: .17, parts: chain([.002, -.112, .037, 1], [.006, -.035, .032, .74], [.002, .058, .050, .93], [-.008, .108, .041, 1.06]) },
  bare: { soft: .010, len: .16, parts: [...chain([.000, -.092, .030, 1], [.014, -.012, .020, .55], [.006, .055, .040, .9]), dot(-.030, .104, .015, .9), dot(-.008, .114, .0105, .75), dot(.010, .111, .0098, .7), dot(.026, .102, .0092, .65), dot(.040, .089, .0088, .6)] },
  // lying person; v points from the feet to the head
  body: { soft: .085, len: 1.0, parts: [dot(0, .80, .105, .62), ...chain([0, .62, .10, .5], [0, .46, .18, .92], [0, .02, .175, 1]), ...chain([-.17, .52, .09, .8], [.17, .52, .09, .8]), ...chain([-.09, .0, .095, .9], [-.11, -.42, .07, .55], [-.13, -.84, .05, .62]), ...chain([.09, .0, .095, .9], [.12, -.42, .07, .55], [.15, -.84, .05, .62]), ...chain([-.25, .44, .055, .5], [-.33, .02, .045, .55]), ...chain([.25, .44, .055, .5], [.36, .06, .045, .55])] },
  hand: { soft: .009, len: .13, parts: [...chain([0, -.045, .036, .9], [0, .010, .043, 1]), ...chain([-.033, .035, .0105, .8], [-.046, .098, .0085, .85]), ...chain([-.011, .045, .011, .8], [-.014, .117, .0088, .9]), ...chain([.012, .044, .011, .8], [.018, .110, .0086, .85]), ...chain([.033, .034, .0098, .75], [.046, .086, .0078, .8]), ...chain([-.040, -.030, .014, .8], [-.082, .022, .0100, .85])] },
  round: { soft: .030, len: .12, parts: [dot(0, 0, .1, 1)] },            // knee, can, bucket; scaled by size
  leg: { soft: .050, len: .18, parts: [dot(0, 0, .105, 1)] },             // a leg sunk in a soft patch
};
export const SHAPE_ID = { boot: 0, bare: 1, body: 2, hand: 3, round: 4, leg: 5, groove: 6 };
// -> out.d = distance outside the outline (negative inside), out.k = depth share 0..1
export function evalShape(S, u, v, soft, out) {
  let dm = 9, km = 0; const P = S.parts;
  for (let i = 0; i < P.length; i++) {
    const p = P[i], dx = p[4] - p[0], dy = p[5] - p[1], l = dx * dx + dy * dy, t = l > 0 ? Math.min(1, Math.max(0, ((u - p[0]) * dx + (v - p[1]) * dy) / l)) : 0;
    const d = Math.hypot(u - p[0] - dx * t, v - p[1] - dy * t) - (p[2] + (p[6] - p[2]) * t); if (d < dm) dm = d;
    if (d < 0) { const s = Math.min(1, -d / Math.min(soft, (p[2] + (p[6] - p[2]) * t) * .95)), k = (p[3] + (p[7] - p[3]) * t) * s * s * (3 - 2 * s); if (k > km) km = k; }
  }
  out.d = dm; out.k = km; return out;
}
const f = (x) => { const s = (+x).toFixed(4); return s; };
export const SHAPES_GLSL = /* glsl */`
void shPart(vec2 p, vec4 a, vec4 b, float soft, inout vec2 o){ vec2 e=b.xy-a.xy; float l=dot(e,e), t=l>0.?clamp(dot(p-a.xy,e)/l,0.,1.):0., r=mix(a.z,b.z,t), d=length(p-a.xy-e*t)-r; o.x=min(o.x,d);
  if(d<0.){ float s=min(1.,-d/min(soft,r*.95)); o.y=max(o.y,mix(a.w,b.w,t)*s*s*(3.-2.*s)); } }
vec2 shEval(int id, vec2 p, float soft){ vec2 o=vec2(9.,0.);
${Object.entries(SHAPES).map(([n, S]) => `  if(id==${SHAPE_ID[n]}){ ${S.parts.map(p => `shPart(p,vec4(${p.slice(0, 4).map(f)}),vec4(${p.slice(4).map(f)}),soft,o);`).join(' ')} return o; }`).join('\n')}
  return o; }
// Sole of a rubber boot: slanted bars, a smooth waist and a heel block. 0..1
float shTread(vec2 p){ float heel=smoothstep(-.052,-.060,p.y), fore=smoothstep(-.012,.004,p.y), a=abs(p.x)*.55+p.y; float bar=smoothstep(.30,.55,abs(fract(a/.026)-.5)*2.), hb=smoothstep(.30,.55,abs(fract(p.y/.022)-.5)*2.); return max(fore*bar,heel*hb); }
`;
// How deep a boot goes, by wetness. Dry 3 to 5 cm, damp about 1 cm, soaked 6 to 10 cm. vary is 0..1.
const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const sinkDepth = (w, vary = .5) => { const a = sm(.30, .42, w), b = sm(.86, .95, w); return ((.03 + .02 * vary) * (1 - a) + (.008 + .004 * vary) * a) * (1 - b) + (.06 + .04 * vary) * b; };
// Steepest slope that holds (as a tangent). Dry 34 degrees; damp sand stands almost upright; soaked sand flows.
export const TAN34 = Math.tan(34 * Math.PI / 180);
export const holdTan = (w) => { const a = sm(.30, .46, w), b = sm(.86, .97, w); return (TAN34 * (1 - a) + 2.6 * a) * (1 - b) + .42 * b; };
export const HOLD_GLSL = /* glsl */`
float holdTan(float w){ float a=smoothstep(.30,.46,w), b=smoothstep(.86,.97,w); return mix(mix(${TAN34.toFixed(5)},2.6,a),.42,b); }`;
