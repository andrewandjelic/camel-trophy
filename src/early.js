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
