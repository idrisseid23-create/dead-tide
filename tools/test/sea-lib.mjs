// Shared by the sea tests. Opens the game with only the sea systems (or with the real renderer) and, when there is no
// renderer, draws with a small stand-in: half-float target, moon, lighthouse beam and flashlight, AgX to the screen.
import { open } from './lib.mjs'; import { spawnSync } from 'child_process';
export const ONLY = 'weather,tide,sky,ocean,particles';
export async function sea({ only = ONLY, width = 640, height = 360, q = 'medium', extra = '' } = {}) {
  const g = await open({ query: `debug&manual&seed=7&only=${only}&q=${q}${extra}`, width, height });
  await g.page.evaluate(async () => {
    const T = DT.THREE, c = DT; c.camera.aspect = innerWidth / innerHeight; c.camera.updateProjectionMatrix(); c.renderer.setPixelRatio(1); c.renderer.setSize(innerWidth, innerHeight, false);
    document.getElementById('boot')?.remove(); document.getElementById('ui')?.remove();
    window.look = (x, y, z, yaw, pitch = 0) => { c.camera.position.set(x, y, z); c.camera.rotation.set(pitch, -yaw, 0, 'YXZ'); c.camera.updateMatrixWorld(true); Object.assign(c.state.player, { x, y: y - 1.62, z, yaw, pitch }); };
    if (!c.sys.render) {
      c.camera.near = .1; c.camera.updateProjectionMatrix(); const { groundHeight } = await import('./js/world/ground.js');
      const n = 260, geo = new T.PlaneGeometry(150, 150, n, n).rotateX(-Math.PI / 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, groundHeight(p.getX(i), p.getZ(i))); geo.computeVertexNormals(); const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: 0x3a3a34, roughness: .6 })); m.receiveShadow = m.castShadow = true; c.scene.add(m);
      const moon = new T.DirectionalLight(0xbfd6e6, 0), sun = new T.DirectionalLight(0xffd9ae, 0), beam = new T.SpotLight(0xfff1c9, 0, 0, .05, .5, 2), fl = new T.SpotLight(0xfff4e0, 0, 60, .42, .6, 2); for (const l of [moon, sun, beam, fl]) c.scene.add(l, l.target); beam.position.set(0, 30.7, 0);
      const rt = new T.WebGLRenderTarget(innerWidth, innerHeight, { type: T.HalfFloatType, samples: 0 }), qs = new T.Scene(), qc = new T.Camera(); rt.depthTexture = new T.DepthTexture(innerWidth, innerHeight, T.UnsignedIntType);
      const qm = new T.ShaderMaterial({ uniforms: { t: { value: rt.texture } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'uniform sampler2D t; varying vec2 v; void main(){ gl_FragColor=vec4(texture2D(t,v).rgb,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}', depthTest: false }); qs.add(new T.Mesh(new T.PlaneGeometry(2, 2), qm));
      window.LIT = { beam: 0, flash: 0, exp: 3 };
      c.sys.render = { render() { const E = c.state.env, k = new T.Vector3(), r = c.renderer; moon.position.fromArray(E.moonDir).multiplyScalar(100); moon.intensity = .4 * E.moon * (1 - E.dawn); sun.position.fromArray(E.sunDir).multiplyScalar(100); sun.intensity = 2.2 * E.sun; if (E.flash > 0) { moon.position.fromArray(E.flashDir).multiplyScalar(100); moon.intensity += 3 * E.flash; }
        beam.intensity = LIT.beam ? 54000 : 0; if (LIT.beam) beam.target.position.fromArray(LIT.beam); fl.intensity = LIT.flash ? 200 : 0; fl.position.copy(c.camera.position); c.camera.getWorldDirection(k); fl.target.position.copy(c.camera.position).add(k); c.scene.updateMatrixWorld();
        r.autoClear = false; r.toneMapping = T.NoToneMapping; r.setRenderTarget(rt); r.setClearColor(0, 1); r.clear(); r.render(c.scene, c.camera); r.setRenderTarget(null); r.toneMapping = T.AgXToneMapping; r.toneMappingExposure = LIT.exp; r.clear(); r.render(qs, qc); } };
    }
  });
  return g;
}
