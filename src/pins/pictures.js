/* The pictures of a note (pins.js): the last eight seconds as a strip, the moment the key was pressed, the picture somebody points at, and the same with the display drawn into it. And the depth of the picture: how far away it is what he points at, and which mesh that is.
 * While she drives only the strip is taken, on the graphics card and without waiting for it: one small copy of the picture that is there anyway, every quarter of a second (measured: HANDOFF 3.78). */
import * as THREE from 'three'; import { painter } from '../early.js';
const W = 480, H = 270, N = 32, ROWS = 8, EVERY = 0.25, V = (x, y, z) => new THREE.Vector3(x, y, z), wide = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
export const jpeg = (c, q = 0.9) => new Promise((ok) => { try { c.toBlob(ok, 'image/jpeg', q); } catch { ok(null); } });
export class Pictures {
  /** passed: makes a last pass like that of main.js, FILM: what all of them are fed with, spread: what spills in the lens. */
  constructor({ G, passed, FILM }) {
    Object.assign(this, { G, r: G.renderer, rt: G.rt, n: 0, t: 0, when: new Float64Array(N), depth: null });
    FILM.lod = { value: 0 }; this.small = passed('uniform float lod; vec3 look(){ return textureLod(t, vUv, lod).rgb; }'); const q = this.sheet = new THREE.WebGLRenderTarget(4 * W, ROWS * H, { depthBuffer: false, colorSpace: THREE.SRGBColorSpace }); q.isXRRenderTarget = true; q.texture.internalFormat = 'RGBA8'; q.scissorTest = true; this.lod = FILM.lod;      // isXRRenderTarget: three.js finishes a picture (tones, sRGB) only for the screen and for a headset, and this one is to look like the screen. RGBA8: or the card would do the sRGB once more
    this.deep = painter('uniform sampler2D d; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(d, vUv).r); }', { d: { value: null } }); this.read = new THREE.WebGLRenderTarget(5, 5, { type: THREE.FloatType, depthBuffer: false });
  }
  /** Both shaders are asked for while the game loads, with all the others: the first click is not to wait for one. */
  warm() { const { r } = this, was = r.getRenderTarget(); r.setRenderTarget(this.sheet); r.compile(this.small._mesh, this.G.cam); r.setRenderTarget(this.read); r.compile(this.deep._mesh, this.G.cam); r.setRenderTarget(was); }
  /** After every picture of the game. now: s since the page is there. */
  after(real, now) { if ((this.t -= real) > 0) return; this.t = Math.max(0, this.t + EVERY); this.take(now); }
  take(now) {
    const { r, rt, sheet: q } = this, i = this.n++ % N, x = (i % 4) * W, y = (ROWS - 1 - (i >> 2)) * H, k = Math.min(W / r.domElement.width, H / r.domElement.height), w = Math.round(r.domElement.width * k), h = Math.round(r.domElement.height * k); this.when[i] = now;
    q.scissor.set(x, y, W, H); q.viewport.set(x + (W - w) / 2, y + (H - h) / 2, w, h); this.lod.value = Math.max(0, Math.log2(rt.height / h)); const was = r.autoClear; r.autoClear = true; r.setRenderTarget(q); this.small.render(r); r.setRenderTarget(null); r.autoClear = was;
  }
  /** The strip as one sheet, the oldest at the top left. now: the moment it is counted back from. */
  strip(now) {
    const n = Math.min(this.n, N); if (!n) return null; const w = 4 * W, h = ROWS * H, A = new Uint8Array(4 * w * h), B = new Uint8ClampedArray(A.length); this.r.readRenderTargetPixels(this.sheet, 0, 0, w, h, A); for (let y = 0; y < h; y++) B.set(A.subarray(4 * w * (h - 1 - y), 4 * w * (h - y)), 4 * w * y); for (let i = 3; i < B.length; i += 4) B[i] = 255;
    const from = wide(w, h), c = wide(w, H * Math.ceil(n / 4)), g = c.getContext('2d'); from.getContext('2d').putImageData(new ImageData(B, w, h), 0, 0); g.font = '700 20px "Segoe UI", system-ui, sans-serif'; g.textBaseline = 'top';
    for (let k = 0; k < n; k++) { const i = (this.n - n + k) % N, x = (k % 4) * W, y = (k >> 2) * H, t = `${Math.max(0, now - this.when[i]).toFixed(1)} s before`; g.drawImage(from, (i % 4) * W, (i >> 2) * H, W, H, x, y, W, H); g.fillStyle = 'rgb(16 14 9 / .7)'; g.fillRect(x + 6, y + 6, g.measureText(t).width + 14, 28); g.fillStyle = '#f4e9d2'; g.fillText(t, x + 13, y + 10); } return c;
  }
  /** The picture on the screen, all its points. It has to be finished once more for that, out of the scene as it was drawn last: a canvas has forgotten what it shows as soon as it shows it. The same numbers give the same picture, to the last grain. */
  copy() { const { G, r, rt } = this, D = r.domElement; r.setRenderTarget(null); (rt.height < D.height ? G.drawn : G.finish).render(r); const c = wide(D.width, D.height); c.getContext('2d').drawImage(D, 0, 0); return c; }

  // ---------- what is there under the mouse ----------
  /** An eye that sees only n x n points of the picture round x, y (0..1 of the window). */
  aim(x, y, n = 5) {
    const { G, rt } = this, c = G.cam, e = this.eye ||= new THREE.PerspectiveCamera(), v = c.view?.enabled ? c.view : null, w = rt.width, h = rt.height; e.copy(c, false); e.setViewOffset(w, h, (v ? v.offsetX / v.fullWidth * w : 0) + Math.floor(x * w) - (n >> 1), (v ? v.offsetY / v.fullHeight * h : 0) + Math.floor(y * h) - (n >> 1), n, n); e.updateMatrixWorld();
    if (this.depth?.width !== n || this.depth.samples !== rt.samples) { this.depth?.dispose(); this.depth = new THREE.WebGLRenderTarget(n, n, { samples: rt.samples, depthTexture: new THREE.DepthTexture(n, n, THREE.FloatType) }); this.read.setSize(n, n); this.out = new Float32Array(4 * n * n); this.deep.material.uniforms.d.value = this.depth.depthTexture; } return e;
  }
  /** The depths of those points as they are now. The shadows are not worked out anew for that. */
  look(e) { const { r } = this, S = r.shadowMap, was = S.autoUpdate; S.autoUpdate = false; r.setRenderTarget(this.depth); r.render(this.G.scene, e); r.setRenderTarget(this.read); this.deep.render(r); r.readRenderTargetPixels(this.read, 0, 0, this.depth.width, this.depth.height, this.out); r.setRenderTarget(null); S.autoUpdate = was; return this.out; }
  /** Which point of the world that is: { p, far, i }, or null for the sky. Whoever points at a branch or a cable misses it by a point or two: if there is only sky, what is close by counts. */
  probe(x, y) {
    const e = this.aim(x, y), n = this.depth.width, D = this.look(e), mid = (n * n) >> 1, d = (i) => D[4 * i]; let i = mid; if (d(i) > 0.99999) { let best = 9; for (let k = 0; k < n * n; k++) { const f = Math.hypot(k % n - (n >> 1), Math.floor(k / n) - (n >> 1)); if (d(k) <= 0.99999 && f < best) { best = f; i = k; } } } if (d(i) > 0.99999) return null;
    const p = V((i % n + 0.5) / n * 2 - 1, (Math.floor(i / n) + 0.5) / n * 2 - 1, 2 * d(i) - 1).unproject(e); return { p, far: p.distanceTo(e.position), i, d: d(i), e };
  }
  /** Which mesh it is: half of all that is there is left out of the picture, and if the depth changes, it was among those. Ten times that, and one is left. */
  owner(hit) {
    let L = []; const { e, i, d } = hit, none = new THREE.Layers(), all = new Map(); none.disableAll(); this.G.scene.traverseVisible((o) => { if ((o.isMesh || o.isLine || o.isPoints) && o.layers.test(e.layers)) L.push(o); });
    try { while (L.length > 1) { const a = L.slice(0, L.length >> 1); for (const o of a) { all.set(o, o.layers); o.layers = none; } const v = this.look(e)[4 * i]; for (const o of a) { o.layers = all.get(o); all.delete(o); } L = Math.abs(v - d) > 1e-7 ? a : L.slice(a.length); } } finally { for (const [o, l] of all) o.layers = l; } return L[0] || null;
  }

  // ---------- the display ----------
  /** The page's own elements over the picture as the browser shows them just now, as something one can draw: a copy of them in an SVG that carries the styles of the page. What cannot be copied is left out. not: elements that do not belong to it. */
  async display(...not) {
    const root = document.documentElement, w = innerWidth, h = innerHeight, moving = new Set(document.getAnimations().map((a) => a.effect?.target).filter(Boolean)), css = [...document.styleSheets].map((s) => { try { return [...s.cssRules].map((q) => q.cssText).join('\n'); } catch { return ''; } }).join('\n');
    const twin = async (a, b) => {
      if (a.nodeType !== 1) return; const s = moving.has(a) && getComputedStyle(a); if (s) for (const k of ['opacity', 'transform']) b.style.setProperty(k, s[k], 'important'); if (a.tagName === 'INPUT') b.setAttribute('value', a.value);
      if (a.tagName === 'CANVAS' || a.tagName === 'IMG') { const i = document.createElement('img'); for (const q of a.attributes) if (!/^(src|width|height)$/.test(q.name)) i.setAttribute(q.name, q.value); const R = a.getBoundingClientRect(); try { const k = Math.min(1, 1600 / Math.max(1, a.width || a.naturalWidth)), c = wide(Math.max(1, (a.naturalWidth || a.width) * k), Math.max(1, (a.naturalHeight || a.height) * k)); c.getContext('2d').drawImage(a, 0, 0, c.width, c.height); i.src = c.toDataURL(); } catch { return b.remove(); } if (a.tagName === 'CANVAS') { i.style.width = `${a.offsetWidth || R.width}px`; i.style.height = `${a.offsetHeight || R.height}px`; } b.replaceWith(i); return; }
      const A = [...a.childNodes], B = [...b.childNodes]; for (let i = 0; i < A.length; i++) await twin(A[i], B[i]); if (a.scrollTop && b.firstElementChild) b.firstElementChild.style.marginTop = `${-a.scrollTop}px`;
    };
    const box = document.createElement('div'); for (const a of document.body.children) { if (not.includes(a) || a === this.r.domElement || /^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(a.tagName) || a.hidden || getComputedStyle(a).display === 'none') continue; const b = a.cloneNode(true); box.append(b); await twin(a, b); }
    const X = new XMLSerializer(), inside = [...box.childNodes].map((q) => X.serializeToString(q)).join(''), attr = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'), svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" style="${attr(`${root.style.cssText};font-size:${getComputedStyle(root).fontSize}`)}"><style><![CDATA[${css.replace(/]]>/g, '')}\nsvg, body { background: none !important; } *, *::before, *::after { animation: none !important; transition: none !important; }]]></style><foreignObject x="0" y="0" width="100%" height="100%"><body xmlns="http://www.w3.org/1999/xhtml" class="${attr(document.body.className)}" style="width:${w}px;height:${h}px">${inside}</body></foreignObject></svg>`;
    const i = new Image(); i.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''))}`; await i.decode(); return i;
  }
}
