// Wet boot prints on the floors of the tower. Boots get wet outside (rain, wet rock, sand, the sea), and every step indoors leaves a
// print that is a little drier than the last. A print dries from its edges inwards and is gone after 40 seconds.
// createWetPrints(ctx) -> { sole 0..1 how wet his boots are, list [{x,y,z,yaw,side,k,t}], wet(print) 0..1 how wet it is now, add(x,y,z,yaw,side,k) }
import * as THREE from 'three';
const MAX = 48, DRY = 40, GOOD = /stone|wood|floor|metal|grating|stair|dirt/;
export function createWetPrints(ctx) {
  const list = Array.from({ length: MAX }, () => ({ x: 0, y: -99, z: 0, yaw: 0, side: 1, k: 0, t: -1e9 })), P = ctx.state.player; let at = 0, sole = 0, mesh = null, data = null, dirty = false; const uT = { value: 0 }, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const api = {
    list, get sole() { return sole; }, set sole(v) { sole = v; }, wet: (p) => Math.max(0, 1 - (ctx.time.now - p.t) / (DRY * (.55 + .45 * p.k))) * p.k, get count() { let n = 0; for (const p of list) if (api.wet(p) > .01) n++; return n; },
    add(x, y, z, yaw, side, k) { const i = at, p = list[i]; at = (at + 1) % MAX; p.x = x; p.y = y; p.z = z; p.yaw = yaw; p.side = side; p.k = Math.min(1, k); p.t = ctx.time.now; if (mesh) { mesh.setMatrixAt(i, m4.compose(v.set(x, y + .006, z), q.setFromAxisAngle(up, -yaw), one)); data.setXYZW(i, p.t % 3600, DRY * (.55 + .45 * p.k), p.k, side * (1 + (i * .37) % 1)); dirty = true; } return p; },
    init() {
      if (!ctx.renderer) return; const g = new THREE.PlaneGeometry(.125, .31); g.rotateX(-Math.PI / 2); data = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4).fill(-99), 4); data.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iW', data);
      const m = new THREE.MeshStandardMaterial({ name: 'boot print', color: 0x0c0e0f, roughness: .09, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
      m.onBeforeCompile = (s) => { s.uniforms.uWT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iW; varying vec2 vF; varying vec4 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=vec2(position.x/.0625*sign(iW.w),position.z/.155); vW=iW;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uWT; varying vec2 vF; varying vec4 vW; float wH(vec2 p){ return fract(sin(dot(floor(p),vec2(12.9,78.2)))*43758.5); } float wN(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(wH(i),wH(i+vec2(1.,0.)),f.x),mix(wH(i+vec2(0.,1.)),wH(i+1.),f.x),f.y); }')
          .replace('#include <map_fragment>', `{ vec2 p=vF; float age=mod(uWT-vW.x+3600.,3600.)/vW.y, bow=p.x-.10*(1.-p.y*p.y); // toes at -1, heel at +1
  float ball=1.-length(vec2(bow/.86,(p.y+.42)/.56)), heel=1.-length(vec2((p.x-.02)/.66,(p.y-.70)/.30)), mid=1.-length(vec2((p.x+.06)/.46,(p.y-.22)/.46)); float d=max(max(ball,heel),mid*.55);
  float tread=smoothstep(.10,.30,abs(fract(p.y*7.5+.15*abs(p.x))-.5)); if(p.y>.12&&p.y<.44) tread=.35; d+=(wN(p*vec2(5.,11.)+vW.w*9.)-.5)*.34; float edge=.05+age*age*.62; // the edge creeps in as it dries
  float a=smoothstep(edge,edge+.13,d)*mix(.55,1.,tread)*clamp(vW.z*1.3,0.,1.)*(1.-smoothstep(.55,1.,age)); if(age>1.||a<.01) discard; diffuseColor.a=a*.80; }`); }; m.customProgramCacheKey = () => 'bootprint1';
      mesh = new THREE.InstancedMesh(g, m, MAX); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.renderOrder = 2; mesh.name = 'wet prints'; mesh.visible = false; for (let i = 0; i < MAX; i++) mesh.setMatrixAt(i, m4.makeTranslation(0, -99, 0)); ctx.scene.add(mesh);
    },
    reset() { sole = 0; for (const p of list) { p.t = -1e9; p.k = 0; } if (data) { data.array.fill(-99); dirty = true; } },
    fixed(dt) { if (sole > 0) sole = Math.max(0, sole - dt * (P.room === 'outside' ? 0 : .004)); },
    update() { if (!mesh) return; uT.value = ctx.time.now % 3600; mesh.visible = api.count > 0 && P.room !== 'outside'; if (dirty && mesh.visible) { data.needsUpdate = mesh.instanceMatrix.needsUpdate = true; dirty = false; } },
  };
  ctx.bus.on('step', (d) => {
    if (!d) return; const pos = d.pos || P, out = P.room === 'outside' || P.room === 'balcony'; if (out) { const w = d.surface === 'water' ? 1 : d.surface === 'sand' ? Math.max(d.wet || 0, .3) : Math.max(0, (d.wet ?? ctx.state.weather.wet) - .12); sole += (Math.min(1, w * 1.15) - sole) * (w > sole ? .45 : .12); return; }
    if (d.surface === 'water') { sole = 1; return; } if (sole < .1 || !GOOD.test(d.surface || '')) return; const s = d.foot === 'L' || d.foot === -1 ? -1 : 1, yaw = d.yaw ?? P.yaw;
    api.add(pos.x + Math.cos(yaw) * .085 * s, pos.y ?? P.y, pos.z + Math.sin(yaw) * .085 * s, yaw + s * .1, s, sole); sole *= P.coat ? .9 : .84;
  });
  return api;
}
