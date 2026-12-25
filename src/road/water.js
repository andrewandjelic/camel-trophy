/* The river and the lake of the road to Burundi: one material for both. How high they stand and how fast they run is in world.water (road/plan.js). A first, quiet version: the river keeps its level, there is no wake and no foam.
 * Contract: new Water(world, U), its group goes into the scene, draw(D, sky) once a picture. */
import * as THREE from 'three';
import { HALF } from '../world.js'; import { LAKE, river } from './plan.js';
export class Water {
  /** U: the uniforms of the ground (uT, uRain, uSun). */
  constructor(world, U) {
    this.w = world; this.group = new THREE.Group(); this.U = { uT: U.uT, uRain: U.uRain, uSun: U.uSun, uLow: { value: new THREE.Color() }, uHigh: { value: new THREE.Color() } };
    // the river: a strip along its bends, wider than its bed. Where it ends the land has risen above it
    const P = [], I = []; let n = 0; for (let d = -296; d <= 296; d += Math.abs(d) < HALF + 20 ? 4 : 10, n++) { const s = river(d); P.push(s - 21, world.level, -d, s + 21, world.level, -d); if (n) { const v = 2 * n; I.push(v - 2, v - 1, v, v, v - 1, v + 1); } }
    this.add(P, I, 1); this.add([1580, LAKE, 9000, 10600, LAKE, 9000, 1580, LAKE, -9000, 10600, LAKE, -9000], [0, 1, 2, 2, 1, 3], 0);
  }
  add(P, I, run) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(I); const m = new THREE.Mesh(g, this.material(run)); m.receiveShadow = true; m.renderOrder = 1; m.frustumCulled = !!run; this.group.add(m); }      // drawn before the ground: the bed under it need not be shaded
  material(run) {
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vW; uniform float uT, uRain; uniform vec3 uSun, uLow, uHigh; vec3 waN;`)
        .replace('#include <lights_pars_begin>', `#include <lights_pars_begin>
        vec3 waG(vec2 p){ vec2 i=floor(p), f=fract(p), u=f*f*(3.-2.*f), v=6.*f*(1.-f); float a=dH(i), b=dH(i+vec2(1,0)), c=dH(i+vec2(0,1)), d=dH(i+vec2(1,1)); return vec3(mix(mix(a,b,u.x),mix(c,d,u.x),u.y), v*vec2(mix(b-a,d-c,u.y), mix(c-a,d-b,u.x))); }      // noise with its slope`)
        .replace('#include <map_fragment>', `float dist = length(vViewPosition), px = dist*.0022/max(.05, abs(cameraPosition.y-vW.y)/dist); vec2 q = vW.xz - vec2(${run ? '0., 1.1' : '-.5, .15'})*uT;
          vec3 a = waG(q*vec2(${run ? '1.5,.55' : '.35,.9'})), b = waG(q*vec2(${run ? '4.2,1.9' : '1.3,2.6'}) + uT*.4), c = waG(vW.xz*.045 + uT*.02); vec2 gr = a.yz*vec2(${run ? '1.5,.55' : '.35,.9'})*${run ? '.055' : '.075'}*(1.-smoothstep(.15,.9,px)) + b.yz*vec2(${run ? '4.2,1.9' : '1.3,2.6'})*.026*(1.-smoothstep(.05,.3,px));      // long waves and small ones on them: each fades before it is finer than a pixel
          if (uRain > .02 && dist < 18.) gr += rings(vW.xz, uT, uRain)*.42*(1.-smoothstep(6.,18.,dist)); waN = normalize(vec3(-gr.x, 1., -gr.y));
          diffuseColor.rgb = ${run ? 'mix(vec3(.175,.118,.058), vec3(.118,.082,.041), .5*a.x+.5*c.x)' : 'mix(vec3(.030,.044,.045), vec3(.044,.058,.055), c.x)'};`)
        .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix*vec4(waN, 0.)).xyz);')
        .replace('#include <aomap_fragment>', `{ vec3 V = normalize(cameraPosition-vW), r = reflect(-V, waN); r.y = abs(r.y); float f = .02+.98*pow(1.-clamp(dot(V,waN),0.,1.), 5.), wide = smoothstep(.1,1.5,px); f = mix(f, .02+.62*pow(1.-clamp(V.y,0.,1.), 5.), wide)${run ? '*.62' : ''}; reflectedLight.directDiffuse *= 1.-f; reflectedLight.indirectDiffuse = reflectedLight.indirectDiffuse*(1.-f)*${run ? '1.35' : '1.'} + mix(uLow${run ? '*vec3(.60,.62,.50)' : ''}, uHigh${run ? '*vec3(.80,.74,.62)' : ''}, smoothstep(.0,.55,r.y))*f;      // the river lies between trees
          float g = clamp(dot(r,uSun),0.,1.); reflectedLight.directDiffuse += directLight.color*(pow(g, mix(420., 90., wide))*mix(5., 1.6, wide) + .10*pow(g, 12.)*wide)*(.15+f); }      // the path of light under the sun`);
    }; m.customProgramCacheKey = () => 'water' + run; return m;
  }
  /** The hour's sky in the water: D is the record of the hour, heaven the sky (clouds.js). uTrue: the sun, also when it is the moon that shines, or the water would change its colour at once when the two take turns. */
  draw(D, heaven) { const s = heaven.u.uTrue.value, l = Math.hypot(s.x, s.z) || 1, g = heaven.u.uGrey.value, at = (up) => { const c = heaven.clear([-s.x / l * Math.sqrt(1 - up * up), up, -s.z / l * Math.sqrt(1 - up * up)], heaven.u.uTrue.value.toArray(), 1); return c.map((v, i) => (v + [0.0085, 0.0135, 0.0290][i] * (D.high < 0 ? 1 : 0.25)) * (1 - g) + D.sky[i] * D.A * 0.9 * g); }; this.U.uLow.value.setRGB(...at(0.10).map((v, i) => 0.35 * v + 0.65 * D.fog[i])); this.U.uHigh.value.setRGB(...at(0.75)); }
}
