/* Shaders that take the graphics driver long to translate, on Windows some of them a second or more. Whoever draws with one straight after making it waits for all of that. So their making begins as the very first thing, and goes on beside the script while that lays the land.
 * three.js keeps one program for all materials with the same text: whoever draws with one later on makes a material of his own, as if this did not exist, and finds it ready. */
import * as THREE from 'three'; import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
/** What all of them have in common: a picture is filled from edge to edge. */
export const FLAT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
/** The painter of a picture: a shader that fills it. */
export const painter = (fragmentShader, uniforms = {}) => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms, vertexShader: FLAT, fragmentShader, depthTest: false, depthWrite: false }));
let kept = [];
/** Has these shaders made ahead of time. */
export function early(renderer, texts) {
  const t = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(); for (const f of texts) { const q = painter(f); kept.push(q); scene.add(q._mesh); }
  renderer.setRenderTarget(t); renderer.compile(scene, cam); renderer.setRenderTarget(null); renderer.getContext().flush(); t.dispose();
}
/** Once all of them have been used, nobody needs to keep them. */
export function spent() { for (const q of kept) { q.material.dispose(); q.dispose(); } kept = []; }

// ---------- asked for in time ----------
/** Asks for the shaders of something that is drawn later on, into a picture and not straight on to the screen. The script goes on meanwhile. Things are compared by their text and by a few traits of their mesh, so a stand-in will do. scene: whose lights and haze they get. */
let some = null; const lens = new THREE.OrthographicCamera();
export function ask(renderer, what, cam = lens, scene = null) { const was = renderer.getRenderTarget(); renderer.setRenderTarget(some ||= new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false })); renderer.compile(what, cam, scene); renderer.setRenderTarget(was); }
/** What everything mirrors until there is something to mirror: the same kind of picture as capture() in main.js takes, but black. The three shaders that turn a view into such a picture are asked for as well. Made by drawing nothing, as it was before, it let the script wait for all three, most of a second. pmrem: what three.js makes such pictures with. */
export function blank(renderer, pmrem, size) {
  pmrem._setSize(size); const to = pmrem._allocateTarget(), box = pmrem._cubeMapGenerator; pmrem._getSourceTarget(true); renderer.setRenderTarget(to); box.render = (t, lod, m) => box._compileMaterial(m); pmrem._blur(to, 0.02); pmrem._applyPMREM(to); delete box.render; renderer.setRenderTarget(null); renderer.initRenderTarget(to); return to;
}
/** The shaders of the shadows. three.js asks for them while it draws the first one, and then waits for each. The same materials with the same traits as in its getDepthMaterial(). */
const SHADE = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide }, plainDepth = new Map();
/** lit: whose lamps they are for, if what is drawn later on comes without any: how many lamps there are stands in the text of a shader, and one for another number of them is another one. */
export function shades(renderer, scene, cam, lit = scene) {
  const L = [], air = { isScene: true, fog: null, environment: null, traverseVisible: (f) => lit.traverseVisible(f) };
  scene.traverse((o) => { const m = o.material; if (!o.isMesh || !(o.castShadow || o.customDepthMaterial) || !m || Array.isArray(m)) return; const own = m.alphaTest > 0 || m.alphaToCoverage, side = m.shadowSide ?? SHADE[m.side]; let d = o.customDepthMaterial; if (!d) { const k = [side, !!own, own && !!m.map, own && !!m.alphaMap, o.isInstancedMesh, o.isSkinnedMesh].join(); d = plainDepth.get(k); if (!d) plainDepth.set(k, d = new THREE.MeshDepthMaterial()); }
    d.side = side; d.alphaMap = m.alphaMap; d.alphaTest = m.alphaToCoverage === true ? 0.5 : m.alphaTest; d.map = m.map; L.push(Object.create(o, { material: { value: d } })); });
  if (L.length) ask(renderer, { traverse: (f) => L.forEach(f), traverseVisible() {} }, cam, air);
}
/** A shader that has been translated still has to be unpacked by the driver when somebody first asks for it, up to a tenth of a second for the long ones, and whoever asks waits as well for all the drawing that has been ordered before. So this has it unpacked without waiting for an answer, and at the next call asks for its numbers, which are at hand then. Returns how many are still to be done. */
const stage = new WeakMap();
export function unpack(renderer) { let left = 0, n = 0; for (const p of renderer.info.programs) { const s = stage.get(p) || 0; if (s > 1) continue; if (s) { p.getUniforms(); p.getAttributes(); stage.set(p, 2); } else { left++; if (p.isReady()) { stage.set(p, 1); renderer.state.useProgram(p.program); n++; } } } if (n) { renderer.state.useProgram(null); renderer.getContext().flush(); } return left; }      // null: or three.js would think the last of them is set up already
/** Waits until all shaders there are have been translated and unpacked. */
export async function all(renderer) { while (unpack(renderer)) await new Promise((r) => setTimeout(r, 10)); unpack(renderer); }
/** What the drive shows and the first page does not: its pictures go to the graphics card while nobody has pressed Drive yet, one every fourth time, or the first picture of the drive would have to wait for all of them. Returns what the loop is to call as long as the first page stands there. */
export function errands(renderer, scene) {
  let L = null, n = 0; const P = renderer.properties, due = (v) => v?.isTexture && !v.isRenderTargetTexture && v.version && v.image && v.image.complete !== false && !P.get(v).__webglTexture; return () => {
    if (n++ % 4) return; if (!L) { const S = new Set(), see = (v) => { if (due(v)) S.add(v); }; scene.traverse((o) => { for (const m of [o.material, o.customDepthMaterial].flat()) if (m) { for (const k in m) see(m[k]); for (const U of [m.uniforms, P.get(m).uniforms]) for (const k in U) [U[k]?.value].flat().forEach(see); } }); L = [...S].reverse(); return; }
    while (L.length) { const t = L.pop(); if (due(t)) { renderer.initTexture(t); return; } }
  };
}
