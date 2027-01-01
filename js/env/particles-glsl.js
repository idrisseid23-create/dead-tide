// Light on things in the air: every lamp in the scene, worked out once per drop (in the vertex shader), with the strong
// forward glint that small drops have.
import * as THREE from 'three';
import { outerRadius, TOP } from '../core/map.js';
export const AIR_LIGHT = /* glsl */`
#include <common>
#define dFdx(v) ((v)*0.)
#define dFdy(v) ((v)*0.)
#include <lights_pars_begin>
#include <fog_pars_vertex>
uniform vec4 uRoofs[9];
float airGlint(float c){ return .30+.45*pow(max(c,0.),3.)+2.4*pow(max(c,0.),14.)+.35*pow(max(-c,0.),8.); }
vec3 airLight(vec3 mv){ vec3 V=normalize(-mv), c=ambientLightColor*.32; IncidentLight l;
  #if NUM_HEMI_LIGHTS > 0
  for(int i=0;i<NUM_HEMI_LIGHTS;i++) c+=(hemisphereLights[i].skyColor*.6+hemisphereLights[i].groundColor*.4)*.3;
  #endif
  #if NUM_DIR_LIGHTS > 0
  for(int i=0;i<NUM_DIR_LIGHTS;i++){ getDirectionalLightInfo(directionalLights[i],l); c+=l.color*airGlint(-dot(l.direction,V))*.5; }
  #endif
  #if NUM_POINT_LIGHTS > 0
  for(int i=0;i<NUM_POINT_LIGHTS;i++){ getPointLightInfo(pointLights[i],mv,l); c+=l.color*airGlint(-dot(l.direction,V)); }
  #endif
  #if NUM_SPOT_LIGHTS > 0
  for(int i=0;i<NUM_SPOT_LIGHTS;i++){ getSpotLightInfo(spotLights[i],mv,l); c+=min(l.color,vec3(14.))*airGlint(-dot(l.direction,V)); }
  #endif
  return c; }
// 0 under a roof. uRoofs: x, z, radius, top. The first one is the tower.
float openSky(vec3 p){ float o=1.; for(int i=0;i<9;i++){ vec4 r=uRoofs[i]; if(r.z>0.&&p.y<r.w&&distance(p.xz,r.xy)<r.z) o=0.; } return o; }
`;
export const ROOFS = { value: Array.from({ length: 9 }, () => new THREE.Vector4(0, 0, 0, 0)) };
ROOFS.value[0].set(0, 0, outerRadius(TOP + 12) + .25, TOP + 25.6);
export const lit = (extra) => { const u = THREE.UniformsUtils.merge([THREE.UniformsLib.lights, THREE.UniformsLib.fog]); return Object.assign(u, extra, { uRoofs: ROOFS }); };
