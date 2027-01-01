import { make } from './physics-node.mjs'; const X = 400, Z = 400;
const ctx = await make({ systems: ['physics'], nowasm: true, extra: { ocean: { height: () => -5 } } }), P = ctx.sys.physics; P.addStaticBox(X, -.5, Z, 30, .5, 30, 0, { surface: 'stone', friction: 0 });
const h = P.bareHuman(); h.root.position.set(X, 1.2, Z); h.root.rotation.x = .3; ctx.scene.add(h.root); const R = P.ragdoll(h, { mass: 75 }); ctx.advance(6); const W = R.by.chest.b.world, nm = b => R.parts.find(p => p.b === b)?.name || (b.mass === 0 ? 'fixed@' + b.position.y.toFixed(1) : '?');
for (let i = 0; i < 20; i++) { P.impulse(R, new ctx.THREE.Vector3(8, 0, 0)); ctx.step(); }
for (const c of W.contacts) console.log(nm(c.bi), nm(c.bj), 'n', c.ni.toArray().map(v => v.toFixed(2)).join(), 'f', c.multiplier.toFixed(1)); console.log('friction eq', W.frictionEquations.length, W.frictionEquations.map(f => nm(f.bi) + '-' + nm(f.bj) + ':' + f.maxForce.toFixed(0)).join(' '));
