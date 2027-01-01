// Stand-in world for render tests only: ground from ground.js, a plain tower, capsule people, rocks, a flat sea. Never loaded by the game.
import * as THREE from 'three';
import { groundHeight, surfaceAt } from '../../js/world/ground.js';
import { TOP, outerRadius } from '../../js/core/map.js';
export function build(ctx, { people = [[40, 9], [37.5, 15], [43, 6]] } = {}) {
  const g = new THREE.Group(); g.name = 'standin'; ctx.scene.add(g); const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const col = { sand: '#6B6152', rock: '#39423f', shell: '#8d8a80', grass: '#37402f' }, c = new THREE.Color();
  const geo = new THREE.PlaneGeometry(140, 140, 220, 220); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position, cs = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, groundHeight(x, z)); c.set(col[surfaceAt(x, z)]).multiplyScalar(.85 + .3 * Math.abs(Math.sin(x * 12.9 + z * 78.2) * 43758.5 % 1)); c.toArray(cs, i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(cs, 3)); geo.computeVertexNormals(); add(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }));
  const wall = new THREE.MeshStandardMaterial({ color: '#8f928c', roughness: .75 }), iron = new THREE.MeshStandardMaterial({ color: '#2a2f2f', roughness: .5, metalness: .6 }), wet = new THREE.MeshStandardMaterial({ color: '#1D2625', roughness: .35 }), cloth = new THREE.MeshStandardMaterial({ color: '#4a5250', roughness: .8 }), coat = new THREE.MeshStandardMaterial({ color: '#E3B51C', roughness: .5 });
  const pts = []; for (let i = 0; i <= 16; i++) { const y = i / 16 * 21.6; pts.push(new THREE.Vector2(outerRadius(y + TOP), y)); } add(new THREE.LatheGeometry(pts, 40), wall, 0, TOP, 0);
  add(new THREE.CylinderGeometry(4.5, 4.2, .3, 40), iron, 0, TOP + 21.6, 0); add(new THREE.ConeGeometry(3.3, 2.2, 32), iron, 0, TOP + 21.6 + 5.4, 0);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; add(new THREE.BoxGeometry(.09, 4.4, .09), iron, Math.sin(a) * 2.7, TOP + 23.9, Math.cos(a) * 2.7); }
  const lens = add(new THREE.SphereGeometry(.85, 24, 16), new THREE.MeshStandardMaterial({ color: '#111', emissive: '#FFF1C9', emissiveIntensity: 0 }), 0, TOP + 23.5, 0); lens.castShadow = false;
  const bodies = people.map(([x, z], i) => add(new THREE.CapsuleGeometry(.24, 1.25, 8, 16), i === 1 ? coat : cloth, x, groundHeight(x, z) + .85, z));
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 20 + (i * 7.3) % 27, x = Math.cos(a) * r, z = Math.sin(a) * r, s = .4 + (i * .37) % 1.3, m = add(new THREE.IcosahedronGeometry(s, 1), wet, x, groundHeight(x, z) + s * .2, z); m.rotation.set(i, i * 2, i * 3); m.scale.y = .7; }
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshStandardMaterial({ color: '#07110F', roughness: .3 })); sea.rotation.x = -Math.PI / 2; sea.receiveShadow = true; g.add(sea);
  return { g, lens, bodies, ground: groundHeight };
}
// Put the camera somewhere: yaw 0 = north, clockwise; pitch up positive.
export function look(ctx, x, y, z, yaw, pitch) { const c = ctx.camera; c.rotation.order = 'YXZ'; c.position.set(x, y, z); c.rotation.set(pitch, -yaw, 0); c.updateMatrixWorld(); }
