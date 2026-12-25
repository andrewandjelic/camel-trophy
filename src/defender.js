/* The Camel Trophy Defender 110: materials, mud, running gear and the object the game moves about. The bodywork itself is in body.js.
 * Truck space: x left, y up from the ground, z forward from the centre of gravity. */
import * as THREE from 'three';
import { rng, PLAIN } from './world.js'; import { SPEC, KINDS } from './vehicle.js'; import { Kit, round, OWNER } from './kit.js'; import { bodyKit, spots, LIFT, CLOTH } from './body.js'; import { discoKit } from './disco.js'; import { wildKit, wildWheel } from './wildcat.js'; import { axle, small, Links } from './under.js'; import { DENT, NONE, Dents, brittle, follow, panes, shadowOf } from './dents.js'; import { still, swing } from './pane.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;

// ---------- drawing surfaces: badges, plates, flags ----------
function canvas(w, h, f, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// the event's sign, traced from a photograph of a roof board (1236 x 610): its edge, the line inside the edge, its letters
const BOARD = 'M618 610Q72 610 56 608Q41 606 29 599Q18 592 11 581Q5 570 2 554Q0 538 0 381Q0 225 1 216Q2 207 5 199Q9 192 14 186Q20 179 27 175Q35 170 63 157Q90 145 145 118Q200 92 250 72Q300 53 350 39Q400 25 455 16Q510 6 565 3Q620 0 665 2Q710 4 755 13Q800 22 850 36Q900 51 950 70Q1000 88 1075 119Q1150 150 1175 160Q1199 171 1207 175Q1215 180 1221 186Q1227 192 1230 200Q1234 207 1235 217Q1236 226 1236 382Q1236 538 1234 554Q1232 570 1225 581Q1218 592 1207 599Q1196 606 1180 608Q1164 610 618 610Z',
  LINE = 'M618 567Q83 567 74 566Q66 564 59 561Q53 557 49 551Q46 544 44 536Q43 527 43 385Q43 243 44 236Q45 229 47 224Q50 218 54 213Q58 209 64 205Q69 202 89 193Q108 184 163 158Q217 131 265 113Q314 94 362 80Q409 67 462 58Q515 49 568 46Q620 43 663 45Q705 47 747 55Q790 64 838 78Q887 92 935 110Q984 128 1059 159Q1133 190 1149 196Q1165 203 1171 207Q1177 210 1182 215Q1186 219 1189 225Q1191 231 1192 238Q1193 245 1193 386Q1193 527 1192 536Q1190 544 1187 551Q1183 557 1177 561Q1170 564 1162 566Q1153 567 618 567Z',
  LETTERS = 'M226 213L207 190L182 203Q158 217 143 225Q128 233 116 248Q104 262 99 274Q93 285 91 299Q88 312 90 325Q91 338 97 351Q102 364 112 376Q122 387 137 393Q152 399 170 398Q188 397 205 390Q223 383 238 372Q253 361 262 346Q270 331 272 322Q274 312 271 303Q268 295 260 291Q253 287 245 289Q238 290 233 295L229 301L239 315L236 323Q233 331 224 340Q214 348 201 351Q188 353 174 349Q161 344 153 336Q145 328 142 317Q139 305 140 295Q141 285 146 275Q152 265 162 256Q173 246 185 241Q196 236 221 236L246 236ZM316 180L308 159L492 121L508 293L447 305L440 257L385 267L380 282Q375 296 363 310Q351 324 328 336L306 348L294 298L308 290Q323 283 334 269Q344 255 352 238Q359 221 365 201L371 181L323 200ZM425 176L430 172L442 181L442 219L404 226L406 216Q409 207 414 193Q420 179 425 176ZM544 130L540 115L620 109L657 165L695 113L772 119L761 127L761 290L697 290L702 278Q707 265 705 224L703 184L651 246L590 180L589 226Q588 273 594 282L599 290L549 290L550 274Q551 257 550 200Q549 144 544 130ZM974 208L992 192L978 182Q963 171 946 160Q930 148 914 143Q897 138 878 138Q859 138 840 148Q822 157 810 172Q797 186 792 204Q786 223 788 240Q790 257 798 274Q805 290 820 304Q834 317 853 324Q872 330 892 330Q913 330 930 326L947 321L936 284L920 289Q905 294 892 293Q880 292 870 284Q859 277 850 264Q842 252 841 243L840 234L852 238Q863 242 886 250L909 257L926 223L907 218Q888 213 872 206L855 198L857 192Q859 186 870 180Q880 175 892 178Q905 180 918 189Q930 198 942 210L955 223ZM1022 204L1026 200L1086 227L1072 242Q1059 257 1044 298Q1028 340 1032 348Q1036 357 1056 365Q1076 373 1084 373L1092 373L1105 359L1122 365L1125 376Q1128 386 1125 398L1122 411L1112 417Q1101 423 1086 419Q1072 415 1049 402Q1026 390 1003 378Q980 365 968 358L957 350L964 341Q972 332 980 313Q988 294 998 267Q1009 240 1013 224Q1017 207 1022 204ZM286 414L290 396L388 396L390 438L383 438L380 425Q376 412 371 408Q366 403 361 402L356 402L356 454Q356 505 357 510L358 516L366 518L366 525L302 525L302 518L314 516L316 510Q319 505 319 454L319 402L314 402Q308 403 302 408Q297 412 294 422L290 432L283 432ZM395 400L395 397L425 397Q455 397 468 398Q482 400 490 406Q498 411 500 420Q503 428 500 437Q498 446 491 452Q484 457 476 459L468 461L474 466Q480 470 493 491Q506 512 510 515L514 518L514 525L478 525L443 466L441 466L441 489Q441 512 444 515Q447 518 447 522L447 525L395 525L395 518L404 515L406 510Q407 505 407 461Q407 417 406 412L404 406L395 404ZM441 432L441 405L446 405Q452 405 458 408L463 411L465 420Q467 428 465 438Q463 447 458 452Q452 457 446 458L441 458ZM630 400L630 397L662 397Q695 397 708 398Q720 400 728 406Q735 413 737 424Q739 434 736 444Q734 455 726 462Q718 468 706 470Q695 471 687 470L679 470L679 488Q679 505 680 510L682 515L692 518L692 525L630 525L630 518L642 515L644 510Q646 505 646 461Q646 417 644 412L642 406L630 404ZM679 434L679 405L684 405Q688 405 694 408L699 412L701 423Q703 434 701 444Q699 455 694 459Q688 463 684 463L679 463ZM733 400L733 397L791 397L791 404L781 407L780 412Q780 417 780 434L780 452L809 452L809 434Q809 417 808 412L806 407L797 404L797 397L849 397L849 404L846 406Q844 407 842 412Q841 417 841 461Q841 505 842 510Q844 515 846 516L849 518L849 525L797 525L797 518L806 515L808 510Q809 505 809 483L809 461L780 461L780 483Q780 505 782 510L783 515L791 518L791 525L733 525L733 518L743 515L744 510Q746 505 746 461Q746 417 744 412L743 407L733 404ZM852 400L852 397L902 397L902 404L893 407L894 410Q894 413 902 431L911 449L919 431Q927 413 927 410L927 407L918 404L918 397L950 397L950 404L945 406Q940 408 938 412Q935 416 922 442Q909 468 909 486Q909 505 910 510L912 515L922 518L922 525L864 525L864 518L875 515L876 510Q878 505 878 488Q878 470 870 442Q861 415 856 410Q852 404 852 400ZM516 458A56.5 69 0 1 0 629 458A56.5 69 0 1 0 516 458ZM553.5 458A19 57 0 1 0 591.5 458A19 57 0 1 0 553.5 458Z';
function badge(g, w, h) { g.save(); g.scale(w / 1236, h / 610); g.fillStyle = '#e9ab18'; g.fill(new Path2D(BOARD)); g.fillStyle = g.strokeStyle = '#17224a'; g.lineWidth = 29; g.stroke(new Path2D(LINE)); g.fill(new Path2D(LETTERS), 'evenodd'); g.restore(); }
// block letters as strokes: points across and down their box; a third number rounds the bend there
const GLYPH = {
  A: [[[-.07, 1.15], [.5, -.02], [1.07, 1.15]], [[.2, .68], [.8, .68]]], B: [[[0, 0], [.92, 0, .42], [.92, .47, .42], [0, .47]], [[0, .47], [1, .47, .45], [1, 1, .45], [0, 1], [0, 0]]], D: [[[0, 0], [1, 0, .62], [1, 1, .62], [0, 1], [0, 0]]], E: [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, .49], [.88, .49]]], F: [[[1, 0], [0, 0], [0, 1.5]], [[0, .49], [.86, .49]]],
  H: [[[0, -.5], [0, 1.5]], [[1, -.5], [1, 1.5]], [[0, .48], [1, .48]]], K: [[[0, -.5], [0, 1.5]], [[1.02, -.12], [0, .66]], [[.38, .40], [1.02, 1.12]]], L: [[[0, -.5], [0, 1], [1, 1]]], N: [[[0, 1.5], [0, 0], [1, 1], [1, -.5]]], O: [[[.5, 0], [1, 0, .6], [1, 1, .6], [0, 1, .6], [0, 0, .6], [.5, 0]]], P: [[[0, 1.5], [0, 0], [1, 0, .5], [1, .56, .5], [0, .56]]], R: [[[0, 1.5], [0, 0], [1, 0, .5], [1, .55, .5], [0, .55]], [[.42, .55], [1.03, 1.12]]],
  C: [[[1, .22], [1, 0, .5], [0, 0, .5], [0, 1, .5], [1, 1, .5], [1, .78]]], 0: [[[.5, 0], [1, 0, .5], [1, 1, .5], [0, 1, .5], [0, 0, .5], [.5, 0]]], 1: [[[.15, .24], [.62, 0], [.62, 1.5]]], 2: [[[0, .28], [0, 0, .5], [1, 0, .5], [1, .5, .4], [0, 1], [1.5, 1]]], 4: [[[.74, 1.5], [.74, 0], [0, .68], [1.5, .68]]], 5: [[[.95, 0], [.08, 0], [.04, .42], [1, .36, .5], [1, 1, .5], [0, 1, .5], [0, .8]]], 6: [[[0, .7], [0, .44, .5], [1, .44, .5], [1, 1, .5], [0, 1, .5], [0, 0, .5], [1, 0, .5], [1, .2]]], 8: [[[.5, 0], [1, 0, .5], [1, .47, .5], [0, .47, .5], [0, 0, .5], [.5, 0]], [[.5, .47], [1, .47, .5], [1, 1, .5], [0, 1, .5], [0, .47, .5], [.5, .47]]],
  S: [[[1, .20], [1, 0, .5], [0, 0, .5], [0, .46, .5], [1, .54, .5], [1, 1, .5], [0, 1, .5], [0, .80]]], T: [[[0, 0], [1, 0]], [[.5, 0], [.5, 1.5]]], U: [[[0, -.5], [0, 1, .5], [1, 1, .5], [1, -.5]]], V: [[[-.07, -.15], [.5, 1.02], [1.07, -.15]]], d: [[[1, -.5], [1, 1.5]], [[1, .42], [0, .42, .5], [0, 1, .5], [1, 1]]], i: [[[0, .42], [0, 1.5]], [[0, 0], [0, .06]]], 3: [[[0, 0], [1, 0], [.40, .40], [1, .40, .5], [1, 1, .5], [0, 1, .5], [0, .80]]], 9: [[[1, .3], [1, .56, .5], [0, .56, .5], [0, 0, .5], [1, 0, .5], [1, 1, .5], [0, 1, .5], [0, .80]]],
  I: [[[.5, -.5], [.5, 1.5]]], Y: [[[-.05, -.12], [.5, .56], [1.05, -.12]], [[.5, .5], [.5, 1.5]]],
}, BOLD = { C: .86, I: .26, Y: .88, A: .86, D: .92, E: .66, F: .62, L: .62, N: .93, O: .90, P: .82, R: .84, S: .80, T: .78, U: .90, V: .90, d: .74, i: .24, B: .84, H: .92, K: .90, 0: .84, 1: .54, 2: .80, 3: .80, 4: .86, 5: .80, 6: .82, 8: .82, 9: .82 };
/** A word in the current colour, its middle at x and its top at y: h high, strokes t, letters w (one number, or one for each letter) and gaps between them as parts of h. fat: how much thicker uprights are than bars. lean: slant. */
function word(g, text, x, y, h, t, w, gap, fat = 1, lean = 0) {
  const W = (c) => (c === ' ' ? .14 : w[c] ?? w) * h / fat, T = t * h, e = gap * h / fat; let u = -[...text].reduce((s, c) => s + W(c) + e, -e) / 2; g.save(); g.transform(fat, 0, -lean, 1, x + lean * (y + h / 2), 0); g.strokeStyle = g.fillStyle; g.lineWidth = T; g.lineCap = 'square'; g.miterLimit = 20;
  for (const c of text) { const b = W(c); g.save(); g.beginPath(); g.rect(u, y, b, h); g.clip(); for (const P of GLYPH[c] || []) { g.beginPath(); for (const p of round(P.map(([p, q, r]) => [u + T / 2 + p * (b - T), y + T / 2 + q * (h - T), r && r * (b - T)]), 0, 8)) g.lineTo(...p); g.stroke(); } g.restore(); u += b + e; }
  g.restore();
}
/** The maker's oval, w wide. */
function maker(g, x, y, w) {
  g.save(); g.translate(x, y); g.scale(w / 1060, w / 1060); for (const [d, c] of [[2, '#e6e9dc'], [34, '#123c28'], [50, '#e6e9dc'], [64, '#0b5a33']]) { g.fillStyle = c; g.beginPath(); g.ellipse(530, 275, 530 - d, 275 - d, 0, 0, 7); g.fill(); }
  g.fillStyle = '#eef0e4'; word(g, 'LAND', 483, 128, 125, .23, BOLD, .09, 1.2, .27); word(g, 'ROVER', 589, 272, 131, .23, BOLD, .03, 1.2, .27); g.fill(new Path2D('M724 172L827 163L814 200L727 227L777 193ZM282 297L189 328L187 358L274 355L278 335L227 336Z')); g.restore();
}
const flags = {
  USA: (g, w, h) => { for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#fff' : '#b22234'; g.fillRect(0, i * h / 13, w, h / 13 + 1); } g.fillStyle = '#3c3b6e'; g.fillRect(0, 0, w * 0.4, h * 7 / 13); g.fillStyle = '#fff'; for (let r = 0; r < 9; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) { g.beginPath(); g.arc(w * 0.4 * ((c + (r % 2 ? 1 : 0.5)) / 6), h * 7 / 13 * (r + 0.7) / 9.4, h * 0.016, 0, 7); g.fill(); } },
  NED: (g, w, h) => ['#ae1c28', '#fff', '#21468b'].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * h / 3, w, h / 3 + 1); }),
  FRA: (g, w, h) => ['#0055a4', '#fff', '#ef4135'].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * w / 3, 0, w / 3 + 1, h); }),
  SUPPORT: (g, w, h) => { g.fillStyle = '#e9ab18'; g.fillRect(0, 0, w, h); g.fillStyle = '#17224a'; word(g, 'SUPPORT', w / 2, h * 0.32, h * 0.36, .23, BOLD, .08, 1.15); },
};

// ---------- mud: rises up the bodywork as the day goes on. Fresh it is dark and shines; it dries pale, from the top down ----------
/** What it is made of, worked out once: a cube 64 to a side that repeats without a seam. Red and alpha: lumps, six to a side. Green: sixteen to a side. Blue: splats laid over each other, a great many small ones and a few large;
 *  the higher the value, the sooner it lands. The values are evened out, so that a share d of the cube always lies above 1 - d. */
const grain = (() => {
  const N = 64, n = N ** 3, D = new Uint8Array(n * 4), R = rng(3), F = new Float32Array(n), H = new Uint32Array(1026);
  for (const [ch, c] of [[0, 6], [1, 16], [3, 6]]) {
    let A = Float32Array.from({ length: c ** 3 }, R);                                              // random heights on a coarse lattice, drawn out smoothly along one axis after the other
    for (let ax = 0; ax < 3; ax++) { const m = A.length / c, B = new Float32Array(m * N); for (let x = 0; x < N; x++) { const u = x / N * c, i = Math.floor(u), f = u - i, W = [(1 - f) ** 3, 3 * f ** 3 - 6 * f * f + 4, -3 * f ** 3 + 3 * f * f + 3 * f + 1, f ** 3]; for (let k = 0; k < 4; k++) for (let j = 0, q = (i + k + c - 1) % c * m; j < m; j++) B[j * N + x] += A[q + j] * W[k] / 6; } A = B; }
    for (let i = 0; i < n; i++) D[i * 4 + ch] = 255 * Math.min(1, Math.max(0, 0.5 + (A[i] - 0.5) * 2.1));
  }
  for (let i = 0; i < 12000; i++) {
    const e = R(), r = 1.4 / Math.cbrt(1 - 0.996 * R()), a = R() * N, b = R() * N, c = R() * N;
    for (let z = Math.ceil(c - r); z < c + r; z++) for (let y = Math.ceil(b - r); y < b + r; y++) for (let x = Math.ceil(a - r); x < a + r; x++) { const q = ((x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2) / r / r, k = ((z & 63) * N + (y & 63)) * N + (x & 63); if (q < 1) F[k] = Math.max(F[k], e * (1 - q * q)); }
  }
  for (const v of F) H[Math.ceil(v * 1024) + 1]++; for (let i = 1; i < 1026; i++) H[i] += H[i - 1]; F.forEach((v, i) => { D[i * 4 + 2] = 255 * H[Math.ceil(v * 1024)] / n; });
  const t = new THREE.Data3DTexture(D, N, N, N); t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
})();
/** The mud of the land one drives in, dark and light: red clay, as long as nobody says otherwise (linear). */
export const SOIL = [{ value: new THREE.Vector3(0.235, 0.098, 0.045) }, { value: new THREE.Vector3(0.40, 0.205, 0.11) }];
export const MUD_GLSL = `
  uniform vec3 uSoilA, uSoilB; uniform highp sampler3D uGrain; const mat3 mR = mat3(.623,-.439,-.647, .391,.891,-.228, .677,-.111,.727);
  vec4 mg(vec3 p, float px){ return textureLod(uGrain, p, log2(max(px*45., .01))); }      // px: the size of a pixel, in cubes like p
  float lay(float v, float d, float px){ float w = clamp(px*6., .05, .5); return smoothstep(-w, w, v - 1. - w + d*(1.+2.*w)); }      // splats that cover a share d. Those too small for the pixels melt into that share, so nothing shimmers`;
let trucks = 0;
export function mudify(m, U, wheel = false, lamp = false) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uMud: U.mud, uWet: U.wet, uFresh: U.fresh, uDust: U.dust, uSeed: U.seed, uTip: U.tip, uAxles: U.axles, uCab: U.cab, uPane: U.pane, uGrain: U.grain, uSoilA: SOIL[0], uSoilB: SOIL[1] }, wheel ? {} : { uDent: U.dent, uHurt: U.hurt });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMP; varying vec3 vMN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMP = position; vMN = normal;'); if (!wheel) { s.vertexShader = DENT.vertex(s.vertexShader); if (m.map && !lamp) s.vertexShader = DENT.stick(s.vertexShader); }
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMP; varying vec3 vMN; uniform float uMud, uWet, uFresh, uDust, uSeed, uTip; uniform vec4 uAxles, uCab; uniform vec2 uPane; float mudK, mudW, mudH, dustK = 0.;' + MUD_GLSL + (wheel ? '' : '\n' + DENT.look))
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 mp = vMP, ma = abs(vMN), at; float px = length(fwidth(mp)), h = mp.y, coat, film, wetK, run = 0.;
        vec4 A = mg(mR*mp*.43+uSeed*.37, px*.43), B = mg(mp*mR*5.5+A.rga*.6, px*5.5), C = vec4(.5);
        ${wheel ? `if (dot(mp,mp) < .2) {                                                                  // a road wheel, in its own axes; the spares and the mud flaps are body
          float r = length(mp.yz), k = max(uMud, uFresh*.75);
          coat = (k-.3)*2.6 - (1.1-.6*k)*smoothstep(.20,.18,r)*smoothstep(.07,.10,r) + .4*smoothstep(.03,.0,abs(r-.2)) - (.9-.7*uFresh)*smoothstep(.394,.402,r)*smoothstep(.6,.9,dot(mp.yz/r,vMN.yz));      // thin on the flat of the rim, thick at its lip and on the hub, rubbed off the tread
          film = clamp(k*1.7, 0., .8); wetK = uFresh*2.4 - .45; at = vec3(atan(mp.y,mp.z)*.3183, r*6., mp.x*4.);      // smeared round the tyre
        } else ` : ''}{
          float line = mix(.35, 1.28, uMud), hf = mp.z-uAxles.x, hr = mp.z-uAxles.y, zw = mp.z > uAxles.w ? hf : hr, back = hr > .5 ? -hf : -hr, near = length(vec2(min(abs(hf), abs(hr)), h-.42)), some = min(1., uMud*2.2);      // zw: the splashes change from one wheel to the other in the gap behind the door post, where no seam shows
          float arch = smoothstep(.95,.5,near), tail = smoothstep(uAxles.z,uAxles.z-.22,mp.z), top = smoothstep(.5,.95,vMN.y), rain = smoothstep(.5,.85,uWet)*smoothstep(.8,.5,ma.y);
          if (px < .02) C = mg(mR*mp.yzx*13., px*13.);
          float fan = (h-.40-.42*back)/.34; fan = exp(-fan*fan)*smoothstep(.4,.7,back)*smoothstep(1.9,.8,back);                    // what the wheels throw climbs backwards
          if (rain > 0.) { vec4 W = mg(vec3(mp.x*3.3+A.g*.2, h*.3, mp.z*3.3), px*3.3); run = rain*(W.g-.45)*smoothstep(.3,.75,W.r); }      // it washes down in runs
          coat = (line-h)/.75 + some*(.95*arch*some + .65*fan + tail*(.10+.40*smoothstep(.2,.7,abs(mp.x)))) + .5*top*smoothstep(1.,.6,h) - (1.-some)*1.7 + run*1.8;      // she starts out washed: frame, axles and flaps are black, and only what she drives through covers them, from below
          film = uMud*(.95*smoothstep(line+.9,line-.4,h) + .5*top + .3*tail + .4*fan)*(.6+.45*A.g+.3*B.r+run) ; { float black = smoothstep(.14,.03,diffuseColor.r); film *= mix(1., smoothstep(.10,.75,uMud), black); film += .8*smoothstep(line+.55,line+.05,h)*black*smoothstep(.30,.90,uMud); }      // rubber and black plastic never come clean again, once they have been in it
          wetK = (mix(.1,1.2,uFresh)-h)*2. + .9*smoothstep(.95+.5*uFresh,.5,near)*smoothstep(0.,.25,uFresh) + run*1.5;
          at = ma.x > max(ma.y,ma.z) ? vec3(atan(h-.2, abs(zw)+.05)*4., near*1.7, mp.x) : ma.z > ma.y ? vec3(mp.x*4., h*2., mp.z) : mp*3.;      // splashes are drawn out along their flight: away from the wheels, up the front and the back
          if (max(abs(mp.x)-uCab.x, max(abs(h-uCab.y)-uCab.z, max(mp.z+uPane.x*h-uPane.y, uCab.w-mp.z))) < 0. && !(vMN.y < -.9 && h < uCab.y-.27)) { coat = -9.; film = 0.; }      // none inside the cab, but on the floor from below
        }
        #ifdef GLOSS
          vec4 wv = mg(mp*vec3(.9,1.3,.9)+uSeed*.21, px*.9); diffuseColor.rgb *= 1. + .16*(wv.g-.5) + .10*(wv.r-.5); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(dot(diffuseColor.rgb, vec3(.3,.6,.1))), diffuseColor.rgb, .86)*1.04, .75*smoothstep(.45,.95,vMN.y));      // no two panels have aged alike, and roof and bonnet have bleached in the sun
        #endif
        ${wheel ? '' : DENT.paint(lamp)}
        vec4 S = mg(at, px*6.); float lump = B.r*.42+B.g*.34+C.r*.24, d = clamp(.5+.55*coat+.5*(A.r-.5), 0., 1.), rise = max(S.b-1.+d*d, (B.b-1.+d*.7)*.6), thick = clamp(coat*.6+(lump-.5)*.8, 0., 1.);
        mudK = 1.-(1.-lay(S.b, d*d, px*6.))*(1.-lay(B.b, d*.7, px*5.5))*(1.-lay(C.b, d*.5, px*13.)); film = clamp(film, 0., .75);
        mudW = smoothstep(-.35,.45, wetK + (S.b-.5)*(.5+uFresh) + clamp(rise,0.,.5) + clamp(coat-.6,-.5,.8)*.4)*smoothstep(0.,.12,uFresh);      // thin mud and the edges of a splat dry first
        vec3 mc = mix(uSoilA, uSoilB, clamp((A.g*.4+lump*.6-.5)*1.8+.5,0.,1.)) * mix(1.0, 0.62, uWet); mc *= mix(vec3(1.), vec3(.40,.28,.19), mudW);
        if (uDust > .003 && coat > -8.) { dustK = uDust*(.40 + .34*smoothstep(.45,.95,vMN.y) + .30*smoothstep(1.5,.3,${wheel ? '.6' : 'h'}))*(.62+.76*A.g) + uDust*.25*(B.r-.5); dustK = clamp(dustK, 0., .88); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.365,.285,.200)*(.86+.28*B.g), dustK); }      // dust: a thin even veil, thickest where it can lie
        diffuseColor.rgb = mix(diffuseColor.rgb, mc, film); diffuseColor.rgb = mix(diffuseColor.rgb, mc*mix(1., .6+.8*lump, thick), mudK*.97); mudK = 1.-(1.-film)*(1.-mudK); dustK *= 1.-mudK;
        mudH = mudK*(thick*(.4+lump)*.0060 + .0025*clamp(rise,0.,.5) + .0004 + C.g*.0005)${wheel ? '' : ' + foldH'};`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if defined(GLOSS) && NUM_HEMI_LIGHTS > 0 && NUM_DIR_LIGHTS > 0
        { vec3 Vw = inverseTransformDirection(geometryViewDir, viewMatrix), Nw = normalize(inverseTransformDirection(normal, viewMatrix) + (wv.rga-.5)*vec3(.10,.07,.10)), Rw = reflect(-Vw, Nw); float nv = dot(Nw, Vw), f = (.05 + .33*pow(1.-saturate(nv), 5.))*smoothstep(0., .22, nv)*(1.-smoothstep(.10, .45, fwidth(nv))), up = Rw.y + (wv.g-.5)*.16, lit = 1.;      // what stands round her, in the lacquer: the ground, the dark line of the forest, and over it the bright sky. The metal is never quite flat, so the line wavers. Seen flat it mirrors no more than what is there, and nothing where the metal turns away within a pixel, or every edge would sparkle
          #ifdef FREE
            lit = free;
          #endif
          vec3 sky = hemisphereLights[0].skyColor*(.75+.65*smoothstep(.1,.8,up)), soil = hemisphereLights[0].groundColor*.55 + directionalLights[0].color*vec3(.075,.034,.020), wood = hemisphereLights[0].skyColor*vec3(.10,.13,.08);
          reflectedLight.indirectSpecular += mix(soil, mix(wood, sky*lit, smoothstep(.12,.40,up)), smoothstep(-.20,.03,up))*f*float(GLOSS)*(1.-mudK)*(1.-dustK); }
        #endif`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= mix(vec3(1.), vec3(.50,.26,.11)*(1.-.75*thick), mudK)' + (lamp ? '*whole' : '') + ';')      // a lamp shines through its mud, weaker and browner
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(' + (wheel ? 'roughnessFactor' : 'mix(roughnessFactor, .42, bareK)') + '*mix(1.0,0.75,uWet), mix(mix(0.93,0.42,uWet), .22+.22*lump, mudW), mudK); roughnessFactor = mix(roughnessFactor, .95, dustK);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + (wheel ? '' : 'metalnessFactor = mix(metalnessFactor, .55, bareK); ') + 'metalnessFactor *= (1.0-mudK)*(1.0-dustK);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${wheel ? '' : `if (dentK > .008) { vec3 flat_ = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); normal = normalize(mix(normalize(normal + dentN), flat_, .9*smoothstep(.10, .34, dentK))); }`}
        { vec3 a = dFdx(vViewPosition), b = dFdy(vViewPosition), u = cross(b, normal), v = cross(normal, a); float d = dot(a, u), q; u = (dFdx(mudH)*u + dFdy(mudH)*v)/(abs(d) > 1e-12 ? d : 1e-12); q = dot(u, u); normal = normalize(normal + u/(1.+q*q)); }      // the crust has thickness; a jump is an edge, not a slope`);
  };
  m.customProgramCacheKey = () => 'mud' + wheel + lamp + !!m.map; return m;
}

/** All cloth, webbing and rope she carries (CLOTH in body.js), seen from both sides: u says how dirty or bleached it is there, v which of them it is, and within its row how far off the hem lies (0.2 at it, 0.8 from 8 cm on). Canvas is never smooth: long creases that run down from what it hangs on, a little dirt in them, a seam and a hem with their stitches.
 * The dyes are no map, or a dent would draw the cloth nearer than it is, as it does with stickers, and the ghost of the race would go without its tarp: race.js leaves out whatever has a picture, and takes the plain colour of the rest. */
function crumpled(m) {
  const N = Object.keys(CLOTH).length, dye = Object.assign(canvas(16, 16 * N, (g, w, h) => Object.values(CLOTH).forEach((c, i) => { const q = g.createLinearGradient(0, 0, w, 0); c.forEach((c, j) => q.addColorStop(j / 2, c)); g.fillStyle = q; g.fillRect(0, h - 16 * (i + 1), w, 16); })), { minFilter: THREE.LinearFilter, generateMipmaps: false });      // smaller copies of it would mix the rows
  const f = m.onBeforeCompile; m.side = THREE.DoubleSide; m.shadowSide = THREE.FrontSide; m.defines.USE_UV = ''; m.onBeforeCompile = (s) => { f(s); s.uniforms.uDye = { value: dye }; s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform sampler2D uDye; vec3 creased = vec3(0.);
      float crease(vec3 p, float px) { float a = mg(mR*p*2.6, px*2.6).r-.5, b = mg(p*mR*6.1, px*6.1).a-.5; return .0042*sqrt(a*a*4.+.03) + .0016*sqrt(b*b*4.+.05); }      // where the noise passes its middle a crease lies, rounded at the bottom
      float valley(vec3 p, float w, float px) { return mix(w < .99 ? crease(p*vec3(.2, .2, 1.), px) : 0., w > .01 ? crease(p*vec3(1., .2, .2), px) : 0., w); }      // drawn out along the way the cloth hangs: down a wall, from side to side on top
      void main() {`).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = texture2D(uDye, vUv).rgb;').replace('#include <roughnessmap_fragment>', `{ float row = floor(vUv.y*${N}.), hem = (fract(vUv.y*${N}.)-.2)*.133, clean = 1.-mudK, near = clamp(.03/px-1., 0., 1.); vec4 W = mg(mR*mp*1.7+uSeed*.3, px*1.7); diffuseColor.rgb *= 1.+.12*(W.g-.5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.25,.14,.08), clean*uMud*clamp(.75*W.r-.05, 0., .5));      // cloth drinks the brown water
        if (row < 3. && near > 0.) { vec3 q = mp+uSeed*.3; float e = max(px, .007), w = smoothstep(.35, .75, ma.z), a = valley(q+vec3(e, e, e), w, px), b = valley(q+vec3(e, -e, -e), w, px), c = valley(q+vec3(-e, e, -e), w, px), d = valley(q+vec3(-e, -e, e), w, px); vec3 g = vec3(a+b-c-d, a+c-b-d, a+d-b-c)/(4.*e);
          creased = (g-vMN*dot(g, vMN))*near*clean*(gl_FrontFacing ? 1. : -1.); diffuseColor.rgb *= 1.-.26*near*clean*smoothstep(.0034, .0012, .25*(a+b+c+d));
          if (row < 1.) { float fine = smoothstep(.0045, .0015, px), x = abs(mp.x+.20), at = min(abs(x-.0065), abs(hem-.024)), dash = step(.3, fract((mp.x*step(.02, x)+mp.z+mp.y)*105.)); diffuseColor.rgb *= 1.-fine*(.34*dash*smoothstep(.0012+px*.5, .0004, at)+.10*smoothstep(.0105, .0085, x)+.12*smoothstep(.028, .024, hem)); } }
        if (!gl_FrontFacing) diffuseColor.rgb *= .62; }
        #include <roughnessmap_fragment>`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal-normalMatrix*creased);'); }; m.customProgramCacheKey = () => 'canvas'; return m;
}

/** A tyre with a truck standing on it: the tread lies flat on the ground, the walls beside it bulge, and side force leans it over on its rim. How much comes from the truck's own tyre forces (Truck.wheel: flat, lean, hit).
 * uGnd: the way to the ground in the wheel's own axes, and how far the ground is from the hub. uSqz: how far the tyre is pressed in, and how far the tread has moved along the axle. */
function squash(m) {
  const U = { uGnd: { value: new THREE.Vector4(0, -1, 0, 1) }, uSqz: { value: new THREE.Vector2() } }, f = m.onBeforeCompile, c = m.customProgramCacheKey(); m.userData = U; m.customProgramCacheKey = () => c + 'squash';
  m.onBeforeCompile = (s) => { f(s); Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uGnd; uniform vec2 uSqz;').replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
    vec3 sqz = vec3(0.); { float r = length(position.yz), e = clamp((r-.222)/.183, 0., 1.), w = clamp(position.x, -.085, .085), l = max(length(uGnd.yz), .2);      // e: 0 where the tyre sits on the rim, 1 on the tread
      vec2 q = position.yz/max(r, .001); float soft = .005+.30*uSqz.x, c = dot(q, uGnd.yz)/l, in_ = .405-.9*w*w - (uGnd.w-w*uGnd.x)/(l*max(c, .3)), dent = c > .3 ? .5*(in_+sqrt(in_*in_+soft*soft)) : 0., by = smoothstep(.66, .97, c), wide = uSqz.x*by*.6/(1.+5.*uSqz.x);
      dent *= smoothstep(0., .004, uSqz.x); sqz.yz = -q*dent*e; sqz.x = sign(position.x)*smoothstep(.04, .08, abs(position.x))*wide*4.*e*(1.-e) + uSqz.y*e*by; objectNormal.yz -= q*abs(objectNormal.x)*wide*4.*(1.-2.*e)/.183; }`)
    .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += sqz;'); }; return m;
}

/** 7.50 x 16 on a plain 5.5F x 16 steel rim (lip 50 mm outboard of the hub face). The tread is four staggered rows of small lugs, the outer ones in turn long and short. Unless rot says otherwise its axle is x and +x is outboard.
 * The rubber's first texture number is how much light gets there: little down between the lugs. */
function tyre(k, rub, rim, x, y, z, rot = null, nuts = [0, 1, 2, 3, 4]) {
  const R = SPEC.R, g = [], lath = (p, n = 36) => new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(...q)), n), pos = [], nor = [], uv = [];
  const carcass = lath([[0.216, -0.072], [0.240, -0.097], [0.300, -0.1085], [0.350, -0.1055], [0.383, -0.0955], [R - 0.0125, -0.07], [R - 0.0125, 0.07], [0.383, 0.0955], [0.366, 0.103], [0.3475, 0.1066], [0.342, 0.1096], [0.335, 0.1094], [0.330, 0.1068], [0.2925, 0.1090], [0.2875, 0.1112], [0.280, 0.1095], [0.240, 0.097], [0.216, 0.072]], 44), cp = carcass.attributes.position;
  for (let i = 0; i < cp.count; i++) carcass.attributes.uv.setX(i, [1, 0.6, 0.15][(Math.hypot(cp.getX(i), cp.getZ(i)) > 0.36) + (Math.hypot(cp.getX(i), cp.getZ(i)) > 0.375)]);
  const put = (...Q) => { const [a, b, c] = Q, o = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p)).dot(a.n) < 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]; for (const i of o) { pos.push(...Q[i].p); nor.push(...Q[i].n); uv.push(Q[i].l, 0); } };
  for (let i = 0; i < 48; i++) [-0.0765, -0.0255, 0.0255, 0.0765].forEach((c, j) => {
    const long = i & 1, s = Math.sign(c), outer = Math.abs(c) > 0.05, w = outer ? (long ? 0.0155 : 0.0215) : 0.0205, a = (i + (j & 1) / 2) / 48 * 2 * PI, er = V(Math.cos(a), 0, -Math.sin(a)), et = V(Math.sin(a), 0, Math.cos(a)), P = [[c - s * 0.02], [c + s * 0.02], ...(outer ? (long ? [[s * 0.104, 0.385], [s * 0.1095, 0.358]] : [[s * 0.1015, 0.387]]) : [])].map(([h, r]) => [h, r ?? R - 0.9 * h * h]);
    const N = P.map((_, n) => { const p = P[Math.max(0, n - 1)], q = P[Math.min(P.length - 1, n + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) * s; return [(p[1] - q[1]) / l * s * s, (q[0] - p[0]) / l]; });
    const v = (n, t, deep, nh, nt, l) => { const [h, r] = P[n], [ah, ar] = N[n], d = deep * 0.0135, skew = (n ? 1 : -1) * 0.002 * (j & 1 ? 1 : -1); return { p: er.clone().multiplyScalar(r - ar * d).addScaledVector(et, t * w * (1 + deep * 0.12) + skew).add(V(0, h - ah * d, 0)), n: (nh === null ? er.clone().multiplyScalar(ar).add(V(0, ah + (n ? (n === P.length - 1 ? s * 0.3 : 0) : -s * 0.3), 0)).addScaledVector(et, t * 0.35) : er.clone().multiplyScalar(0.25).add(V(0, nh, 0)).addScaledVector(et, nt)).normalize(), l }; };
    for (let n = 1; n < P.length; n++) { put(v(n - 1, -1, 0, null, 0, 1), v(n - 1, 1, 0, null, 0, 1), v(n, 1, 0, null, 0, 1), v(n, -1, 0, null, 0, 1)); for (const t of [-1, 1]) put(v(n - 1, t, 0, 0, t, 0.75), v(n, t, 0, 0, t, 0.75), v(n, t, 1, 0, t, 0.1), v(n - 1, t, 1, 0, t, 0.1)); }
    for (const [n, e] of [[0, -s], [P.length - 1, s]]) put(v(n, -1, 0, e, 0, 0.75), v(n, 1, 0, e, 0, 0.75), v(n, 1, 1, e, 0, 0.1), v(n, -1, 1, e, 0, 0.1));
  });
  const lugs = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) lugs.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.push([rub, carcass], [rub, lugs]);
  g.push([rim, lath([[0.2235, 0.060], [0.2225, 0.077], [0.2145, 0.0790], [0.207, 0.071], [0.204, 0.055], [0.194, 0.044], [0.186, 0.030], [0.181, 0.010], [0.174, 0.006], [0.160, 0.013], [0.142, 0.033], [0.124, 0.046], [0.109, 0.045], [0.099, 0.034], [0.090, 0.0285], [0.0585, 0.0275], [0.0585, 0.018]])], [rim, lath([[0.0585, 0.018], [0.100, 0.018], [0.165, 0.002], [0.183, 0], [0.187, -0.020], [0.200, -0.045], [0.205, -0.070], [0.2145, -0.0790], [0.2225, -0.077], [0.2235, -0.060]])]);
  const pin = (m, r1, r0, l, r, h, a, n = 6) => { const c = new THREE.CylinderGeometry(r1, r0, l, n); c.translate(r, h, 0); c.rotateY(a); g.push([m, c]); }, turn = (i) => (i / 5 * 2 - 0.5) * PI;
  for (let i = 0; i < 4; i++) { const c = new THREE.RingGeometry(0.1675, 0.1795, 7, 1, i / 2 * PI + 0.5, 0.6); c.rotateX(-PI / 2); c.translate(0, 0.0098, 0); g.push(['dark', c]); }                // the slots at the edge of the disc
  for (let i = 0; i < 5; i++) if (nuts.includes(i)) pin('steel', 0.0125, 0.0135, 0.026, 0.0826, 0.040, turn(i)); else pin('dark', 0.009, 0.009, 0.004, 0.0826, 0.0275, turn(i), 10);
  pin('dark', 0.0045, 0.006, 0.03, 0.1935, 0.052, 1.9); if (!rot) { pin('black', 0.055, 0.058, 0.030, 0, 0.042, 0, 18); pin('black', 0.033, 0.036, 0.045, 0, 0.075, 0, 18); pin('dark', 0.15, 0.15, 0.04, 0, -0.06, 0, 24); }
  for (const [m, q] of g) k.add(m, q, x, y, z, ...(rot || [0, 0, -PI / 2]));
}

/** Mud on a sand ladder, in its own axes: it comes back from the ground caked with it. share: how much of it sticks; most of the holes stay open. */
function caked(m, U, share = '1.') {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uPlank: U.plank, uWet: U.wet, uGrain: U.grain, uSoilA: SOIL[0], uSoilB: SOIL[1] }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMP; uniform float uPlank, uWet; float mudK;' + MUD_GLSL).replace('#include <color_fragment>', `#include <color_fragment>
        float px = length(fwidth(vMP)), k = uPlank*${share}; vec4 A = mg(mR*vMP*1.7, px*1.7), B = mg(vMP*mR*7.+A.rga*.5, px*7.); float lump = B.r*.5+B.g*.5, d = clamp(k*1.1-.24+(A.r-.5)*1.7*smoothstep(0., .5, k), 0., 1.);
        mudK = max(lay(B.b, d*d, px*7.), clamp(k*1.1, 0., .72)*(.55+.6*A.g)*smoothstep(0., .3, k)); vec3 mc = mix(uSoilA, uSoilB, clamp((A.g*.4+lump*.6-.5)*1.8+.5, 0., 1.))*mix(1., .62, uWet);
        diffuseColor.rgb = mix(diffuseColor.rgb, mc*(.7+.6*lump), mudK);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, mix(.93, .5, uWet), mudK);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1.-mudK;');
  }; m.customProgramCacheKey = () => 'caked' + share; return m;
}
/** A sand ladder: a pierced steel plank, 1.5 x 0.4 m. */
export function plank() {
  const k = new Kit(); k.box('psp', 0.40, 0.004, 1.5, 0, 0, 0, 0); for (const x of [-0.10, 0.10]) for (const y of [-0.008, 0.008]) k.box('psp', 0.05, 0.014, 1.5, x, y, 0, 0.006); k.mirror((k) => k.box('psp', 0.006, 0.034, 1.5, 0.20, 0, 0, 0)); for (let i = 0; i < 15; i++) for (const x of [-0.155, 0, 0.155]) { const s0 = Math.abs(x) > 0.1 ? 0.002 : 0.0025; for (const s of [1, -1]) { k.add('hole', new THREE.CircleGeometry(0.0235, 12), x, s * (s0 + 0.0005), -0.70 + i * 0.1, -s * PI / 2); k.add('psp', new THREE.LatheGeometry([[0.0325, 0], [0.027, 0.0065], [0.0225, 0.004], [0.0225, 0]].map((p) => new THREE.Vector2(...p)), 12), x, s * s0, -0.70 + i * 0.1, s > 0 ? 0 : PI); } }
  return k;
}
const shared = {}, STIFF = ['rubber', 'rim', 'crew', 'dash', 'gauges', 'under', 'link', 'steel', 'rope', 'winch', 'mirror', 'pelican', 'wiper'], PICTURE = ['badge', 'names', 'flag', 'oval', 'tdi', 'strip', 'plate', 'plate2', 'defender', 'number'];      // what never bends; pictures, which have to follow every fold
function parts(kind) {
  if (shared[kind]) return shared[kind]; const Q = KINDS[kind], spot = spots(Q);
  const wild = kind === 'wildcat', w = wild ? wildWheel(tyre) : new Kit(); if (!wild) tyre(w, 'rubber', 'rim', 0, 0, 0);
  const ladder = plank();
  const S = kind === 'disco' ? -1 : 1, hook = new Kit((y, h, a) => { const p = spot(S * y, h, S < 0 ? a - 0.10 : a); return [p[0], p[1] + Q.cg, p[2]]; });      // heights above the ground, as the mud wants them. The Discovery's number plate hides her right tow pin: her cable goes to the left one
  if (kind === 'wildcat') { hook.tube('rope', [[0.03, 0.181, -0.585], [-0.02, 0.180, -0.640], [-0.16, 0.190, -0.655], [-0.270, 0.235, -0.640], [-0.318, 0.272, -0.605]], 0.0048, 6, 0.03); hook.tube('rope', [[-0.300, 0.255, -0.616], [-0.328, 0.282, -0.590]], 0.0085, 7); hook.tube('rope', [[-0.322, 0.276, -0.594], [-0.350, 0.300, -0.575], [-0.352, 0.326, -0.553], [-0.335, 0.335, -0.535], [-0.318, 0.322, -0.540]], 0.0075, 6, 0.02); } else { hook.tube('rope', [...(S < 0 ? [[-0.182, 0.232, -0.77], [-0.242, 0.231, -0.852], [-0.296, 0.223, -0.838]] : [[0.034, 0.232, -0.77], [-0.026, 0.231, -0.852], [-0.12, 0.222, -0.843]]), [-0.345, 0.206, -0.797], [-0.425, 0.200, -0.756]], 0.0048, 6, 0.03); hook.tube('rope', [[-0.408, 0.2012, -0.765], [-0.440, 0.1990, -0.748]], 0.0085, 8); hook.tube('rope', [[-0.436, 0.2, -0.750], [-0.455, 0.210, -0.739], [-0.474, 0.200, -0.729], [-0.455, 0.189, -0.739]], 0.0042, 5, 0.008, true);      // cable, clamp and eye
    hook.box('rope', 0.024, 0.030, 0.017, -0.4715, 0.2, -0.729, 0.004, 0, S * 0.5); hook.tube('rope', [[-0.470, 0.2, -0.730], [-0.496, 0.2, -0.7065], [-0.520, 0.2, -0.697], [-0.523, 0.2, -0.671], [-0.499, 0.2, -0.664], [-0.489, 0.2, -0.671]], 0.0098, 8, 0.014); hook.tube('rope', [[-0.481, 0.2, -0.713], [-0.486, 0.2, -0.674]], 0.0032, 5);      // the hook, round one side of the link, and its latch
    for (const f of [false, true]) hook.skin('strap', [[0.192, -0.7405, -0.462], [0.150, -0.747, -0.460], [0.085, -0.752, -0.466], [0.020, -0.748, -0.474], [-0.030, -0.744, -0.470]].map(([h, a, y], i) => [-1, 1].map((e) => [y + e * 0.0135, h, a + e * 0.004 * (i - 1)])), [-0.466, 0.08, -0.60], f); }   // the free end of the winch cable, hooked to a tow pin, and the strap one holds the hook by
  // the steering wheel: a round rim, and one moulding for the pad and the two spokes, which swell into the rim at a quarter to four and lie a little deeper in the middle
  const steer = new Kit(), arm = [[0, .052], [.052, .052, .012], [.078, .030, .03], [.125, -.006, .04], [.170, .004, .03], [.197, .034], [.2035, -.020], [.196, -.062], [.176, -.103], [.158, -.127], [.146, -.088, .03], [.112, -.052, .04], [.066, -.052, .02], [.050, -.060, .012], [0, -.060]]; steer.add('dash', new THREE.TorusGeometry(0.205, 0.013, 12, 64));
  steer.sheet('dash', round([...arm, ...arm.slice(1, -1).map(([x, y, r]) => [-x, y, r]).reverse()], 0, 3), [], (x, y, d) => [x, y, 0.005 - 0.030 * Math.max(0, 1 - (x / 0.19) ** 2) - d], { d: 0.013, e: 0.005, cu: [-.15, -.10, -.05, .05, .10, .15], back: 'dash' }); steer.box('dash', 0.150, 0.096, 0.034, 0, -0.004, -0.016, 0.014); steer.cyl('dash', 0.027, 0.004, 0, -0.004, 0.002, 'z', 18, 0.024); steer.cyl('dash', 0.024, 0.10, 0, 0, -0.07, 'z', 12);
  const skin = kind === 'disco' ? discoKit(tyre) : wild ? wildKit(tyre) : bodyKit(tyre, kind); skin.panes = panes(skin.g.glass);
  skin.supple = (m) => (STIFF.includes(m) ? null : [PICTURE.includes(m) ? 0.09 : m === 'black' || m === 'seat' ? 0.28 : 0.16, wild ? (x, y, z) => y > 0.5 && (Math.abs(x) > 0.62 || y > 1.60 || z < -1.5 || (z > 0.5 && y > 0.95) || z > 1.6) : (x, y, z) => y > 0.5 && (Math.abs(x) > 0.62 || y > 1.85 || z < -2 || (z > 0.6 && y > 0.9) || z > 1.5)]);      // where a tree or the ground can reach
  return (shared[kind] = { body: skin, wheel: w, front: axle(true), rear: axle(false, kind === '110'), small: skin.near ? small(Q).take(skin.near) : small(Q), ladder, steer, hook });
}

/** The pictures inside the cab. They are the same in every truck, so they are drawn once. */
let inside = null;
function pictures() {
  // the headlining with its seam, stained where hands and rain got to it; beside it the paler cloth of a visor with its hem
  const cloth = canvas(512, 1024, (g, w) => { const h = 256; g.scale(1, 4); g.fillStyle = '#aaa79e'; g.fillRect(0, 0, w / 2, h); g.fillStyle = '#c8c3b9'; g.fillRect(w / 2, 0, w / 2, h); for (let i = 0; i < 40; i++) { const x = Math.random() * w, y = Math.random() * h, r = 20 + Math.random() * 60, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${i % 3 ? '120,104,82' : '216,212,204'},${0.05 + Math.random() * 0.10})`); q.addColorStop(1, 'rgba(150,140,120,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); } g.fillStyle = 'rgba(40,34,26,0.55)'; g.fillRect(0, h * 0.605, w / 2, 0.5); g.fillStyle = 'rgba(40,34,26,0.16)'; g.fillRect(0, h * 0.605 + 0.5, w / 2, 0.75); g.fillStyle = 'rgba(70,62,50,0.40)'; for (const y of [13, h - 15]) g.fillRect(w / 2 + 6, y, w / 2 - 12, 2); for (const x of [w / 2 + 5, w - 6]) g.fillRect(x, 13, 1, h - 26); });
  // padded vinyl: the pleats down the middle of a seat, the rest plain
  const vinyl = canvas(1024, 64, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (const u of [0.146, 0.204, 0.234, 0.266, 0.296, 0.354]) for (const [d, a] of [[1, 0.45], [3, 0.10], [6, 0.08], [10, 0.05]]) { g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(u * w - d, h * 0.14, 2 * d, h * 0.66); } });
  // The mirrors reflect the forest as it was photographed for the paint, which behind the truck is mostly mist. This picture lies over it: trees either side of the trail and the brown road, on the left through the rear window with the spare wheel in front, on the right past the truck's own side.
  // ponytail: painted, so it does not move with the trail; a second rendering of the scene would, and costs too much
  const glasses = canvas(512, 256, (g, w, h) => {
    // what one sees behind: the forest on both sides of the road, or in 1991 the plain
    const scene = PLAIN ? (x, W, c) => {
      g.save(); g.beginPath(); g.rect(x, 0, W, h); g.clip(); const k = h * 0.46, q = g.createLinearGradient(0, 0, 0, k); q.addColorStop(0, '#8fb4dc'); q.addColorStop(1, '#eef3f4'); g.fillStyle = q; g.fillRect(x, 0, W, k); const s = g.createLinearGradient(0, k, 0, h); s.addColorStop(0, '#d9c08c'); s.addColorStop(1, '#b98a58'); g.fillStyle = s; g.fillRect(x, k, W, h - k);
      g.fillStyle = '#c98f66'; g.beginPath(); g.moveTo(c - 2, k); g.lineTo(c + 2, k); g.lineTo(c + W * 0.36, h); g.lineTo(c - W * 0.36, h); g.fill(); g.strokeStyle = 'rgba(232,196,156,0.8)'; for (const e of [-1, 1]) { g.lineWidth = 7; g.beginPath(); g.moveTo(c + e, k); g.lineTo(c + e * W * 0.19, h); g.stroke(); }
      for (let i = 0; i < 17; i++) { const u = x + W * ((i * 0.618) % 1), r = 4 + 15 * ((i * 0.377) % 1) ** 2; if (Math.abs(u - c) < r + 3) continue; g.fillStyle = '#4c5238'; g.beginPath(); g.ellipse(u, k - r * 0.75, r, r * 0.26, 0, 0, 7); g.fill(); g.fillStyle = '#463a2c'; g.fillRect(u - 0.8, k - r * 0.7, 1.6, r * 0.8); } g.restore(); }
      : (x, W, c) => { g.save(); g.beginPath(); g.rect(x, 0, W, h); g.clip(); g.fillStyle = '#ffffff'; g.fillRect(x, 0, W, h); const q = g.createLinearGradient(0, h * 0.44, 0, h); q.addColorStop(0, 'rgba(226,200,176,0)'); q.addColorStop(0.10, 'rgba(214,176,146,0.9)'); q.addColorStop(1, 'rgba(206,160,128,1)'); g.fillStyle = q; g.fillRect(x, h * 0.44, W, h);
      for (let i = 0; i < 900; i++) { const y = Math.random() ** 0.8 * h * 0.58, e = W * (0.045 + 0.17 * (0.58 - y / h) + 0.022 * Math.sin(y * 0.21 + (i & 1) * 2.4) + 0.018 * Math.sin(y * 0.09 + (i & 1)) + Math.random() ** 1.5 * 0.5), r = 3 + Math.random() * 10, l = 0.7 + Math.random() * 0.8 - y / h * 0.5; g.fillStyle = `rgba(${74 * l},${92 * l},${52 * l},0.40)`; g.beginPath(); g.arc(c + (i & 1 ? e : -e), y, r, 0, 7); g.fill(); }
      for (const e of [-1, 1]) for (const [t, k] of [[0.16, 3], [0.27, 6]]) { g.fillStyle = 'rgba(58,50,40,0.7)'; g.fillRect(c + e * W * t, 0, k, h * 0.54); g.strokeStyle = 'rgba(120,80,56,0.16)'; for (const u of [6, 11, 17]) { g.lineWidth = u; g.beginPath(); g.moveTo(c + e * 2, h * 0.47); g.lineTo(c + e * W * 0.20, h); g.stroke(); } } g.restore(); };
    scene(0, 256, 128); g.fillStyle = '#0d0d0d'; g.fillRect(0, 0, 28, h); g.fillRect(228, 0, 28, h); g.fillRect(0, 0, 256, 18); g.fillRect(0, h - 30, 256, 30); g.beginPath(); g.ellipse(148, h + 18, 76, 116, 0, 0, 7); g.fill();
    scene(256, 256, 360); g.fillStyle = '#7a5d2e'; g.beginPath(); g.moveTo(w, 0); g.lineTo(476, 0); g.lineTo(466, h * 0.42); g.lineTo(442, h); g.lineTo(w, h); g.fill(); g.fillStyle = '#1b1c1e'; g.beginPath(); g.moveTo(w, h * 0.08); g.lineTo(480, h * 0.10); g.lineTo(473, h * 0.38); g.lineTo(w, h * 0.38); g.fill(); });
  // the instruments (all four dials and the heater's scale), under them the switch panel and the recess with the clock
  const panel = canvas(1024, 768, (g, w, h) => {
    const ring = (x, y, r, c, t = 0) => { g.beginPath(); g.arc(x, y, r, 0, 7); if (t) { g.lineWidth = t; g.strokeStyle = c; g.stroke(); } else { g.fillStyle = c; g.fill(); } }, tick = (x, y, a, r0, r1, t) => { g.lineWidth = t; g.beginPath(); g.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); g.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); g.stroke(); }, num = (q, x, y, z) => word(g, q, x, y - z / 2, z, .16, { 1: .42 }[q] || .60, .16);
    g.fillStyle = '#1b1c1e'; g.fillRect(0, 0, w, h); const dial = (x, y, r, a0, a1, n, sub, text) => { ring(x, y, r + 7, '#060607'); ring(x, y, r + 1.5, '#5d5e5d', 3); ring(x, y, r, '#0c0d0e'); g.strokeStyle = '#e8e8e2'; for (let i = 0; i <= n * sub; i++) { const a = a0 + (a1 - a0) * i / n / sub; tick(x, y, a, r * (i % sub ? 0.90 : 0.83), r * 0.96, i % sub ? 1.6 : 3.2); } g.fillStyle = '#e8e8e2'; text.forEach((q, i) => { const a = a0 + (a1 - a0) * i / (text.length - 1); if (q) num(q, x + Math.cos(a) * r * (r > 100 ? 0.665 : 0.60), y + Math.sin(a) * r * (r > 100 ? 0.665 : 0.60), r > 100 ? 21 : 17); }); };
    dial(722, 168, 146, 2.36, 7.07, 14, 2, ['0', '', '20', '', '40', '', '60', '', '80', '', '100', '', '120', '', '140']); dial(400, 168, 146, 2.36, 7.07, 6, 5, ['0', '1', '2', '3', '4', '5', '6']); g.strokeStyle = '#b3241a'; g.lineWidth = 7; g.beginPath(); g.arc(400, 168, 136, 2.36 + 4.71 * 4.7 / 6, 7.07); g.stroke(); dial(105, 86, 72, 3.93, 5.5, 4, 1, ['E', '', 'F']); dial(105, 250, 72, 3.93, 5.5, 4, 1, ['C', '', 'H']);
    ['#2f8f45', '#2c54b8', '#c0281c', '#c98518', '#c0281c'].forEach((c, i) => { ring(222, 72 + i * 48, 12, '#050506'); g.globalAlpha = 0.42; ring(222, 72 + i * 48, 9, c); g.globalAlpha = 1; });
    g.fillStyle = '#0b0b0c'; g.fillRect(908, 24, 96, 288); g.fillStyle = '#e8e8e2'; for (const x of [930, 978]) { ring(x, 48, 6, '#e8e8e2', 2.5); for (let i = 0; i < 8; i++) g.fillRect(x - 2 - i * 0.7, 70 + i * 26, 4 + i * 1.4, 15); } g.fillStyle = '#3a3b3d'; g.fillRect(944, 178, 20, 34); g.fillRect(992, 96, 12, 34);
    // switch panel
    g.fillStyle = '#17181a'; g.fillRect(0, 340, 512, 250); for (const [x, y] of [[12, 353], [500, 353], [12, 465], [500, 465], [12, 577], [500, 577]]) { ring(x, y, 6, '#050506'); ring(x, y, 4.5, '#8a8c8c'); } g.fillStyle = '#dcdcd4'; g.fillRect(465, 432, 17, 13); for (const x of [422, 360, 294]) { ring(x, 386, 5.5, '#050506'); ring(x, 385, 3.6, '#a9a79c'); } ring(250, 458, 21, '#d9d8cf'); ring(250, 458, 15, '#070708'); for (const x of [63, 116, 170]) { g.fillStyle = '#050506'; g.fillRect(x - 25, 414, 50, 84); }
    // lighter, clock and wash knob in their long recess
    g.fillStyle = '#29292b'; g.fillRect(512, 340, 512, 102); g.fillStyle = '#0a0a0b'; g.beginPath(); g.roundRect(518, 344, 500, 94, 46); g.fill(); g.fillStyle = '#c9c7ba'; g.fillRect(692, 354, 84, 74); g.fillStyle = '#efeee4'; g.fillRect(698, 360, 72, 62); g.strokeStyle = '#1a1a1a'; for (let i = 0; i < 12; i++) tick(734, 391, i * PI / 6, 22, 28, 2); tick(734, 391, 3.6, 0, 16, 3); tick(734, 391, 5.0, 0, 22, 2); ring(597, 391, 30, '#1e1f21'); ring(951, 391, 30, '#1e1f21'); });
  return { cloth, vinyl, glasses, panel };
}

const WILD = { paint: '#a81a1c', rim: '#a6aaad', psp: '#b9bbb6', cream: '#e4dcc4' };                             // the Wildcat's: after one that ran the 2007 Dakar
const SAND = '#bd9357';                                                                                    // Sandglow, as photographed in overcast light
/** How bright it is inside the trucks: 1 by day. */
export const DIM = { value: 1 };
export function materials(team, kind = '110') {
  const Q = KINDS[kind], wild = kind === 'wildcat', low = wild ? 0.165 : 0;      // low: how much lower one sits than in the 110
  const U = { mud: { value: 0.2 }, fresh: { value: 0 }, dust: { value: 0 }, plank: { value: 0 }, seed: { value: trucks++ }, wet: { value: 0.3 }, tip: { value: 0 }, dent: { value: NONE }, hurt: { value: 0 }, wipe: still(), grain: { value: grain }, axles: { value: new THREE.Vector4(Q.zF, Q.zR, Q.bend(-2.1), kind === 'wildcat' ? -0.33 : Q.zR + 1.156) }, cab: { value: new THREE.Vector4(Q.cab[0] - (/0$/.test(kind) ? 0.0165 : 0), Q.cab[1], Q.cab[2], kind === 'wildcat' ? Q.cab[3] : Q.bend(-2.1) - ({ 90: 0.13, disco: 0.034 }[kind] ?? 0.17)) }, pane: { value: new THREE.Vector2(Q.cab[4], Q.cab[5] + Q.fore) } }, S = (color, rough, metal = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...o }), M = (...a) => mudify(S(...a), U), A = (...a) => mudify(S(...a), U, false, true);      // A: a lamp, which can break. cab: where no mud gets in. It must not reach her outer skin, or that stays clean: on a Defender it is narrower, because her sides lean in, and on the 90 and the Discovery it ends further forward, before the rear wall
  const cut = (map) => M('#ffffff', 0.5, 0, { map, alphaTest: 0.5 }), heavy = (g, x, y, h, wide, t, fat) => { g.save(); g.translate(x, 0); g.scale(wide, 1); word(g, kind === 'disco' ? 'DISCOVERY' : 'DEFENDER', 0, y, h, t, BOLD, .09, fat); g.restore(); };
  // lamps from the front: a pale glass rim round a silver bowl, with the bulb's cap in the middle, or behind fluted glass the maker's blue square
  const bowl = (g, x, w, h, n, square) => {
    const c = x + w / 2, e = w * 0.08, q = n ? g.createLinearGradient(x, 0, x + w, 0) : g.createRadialGradient(c, h / 2, 0, c, h / 2, w * 0.46); g.fillStyle = '#c6c8c1'; g.fillRect(x, 0, w, h);
    for (const [t, k] of n ? [[0, '#8f8c83'], [0.2, '#b4b0a5'], [0.5, '#dcd8cb'], [0.8, '#b4b0a5'], [1, '#8f8c83']] : [[0, '#c9c8c1'], [0.10, '#b3b2ab'], [0.18, '#8a8983'], [0.23, '#d4d3cd'], [0.6, '#e9e8e2'], [0.88, '#d0cfc9'], [0.94, '#85847f'], [1, '#c6c8c1']]) q.addColorStop(t, k);
    g.fillStyle = q; g.beginPath(); if (square === 2) g.roundRect(x + w * 0.05, h * 0.10, w * 0.90, h * 0.80, h * 0.1); else g.arc(c, h / 2, w * 0.46, 0, 7); g.fill(); g.lineWidth = w * 0.012; g.strokeStyle = 'rgba(70,68,62,0.55)'; g.stroke(); g.save(); g.clip();
    for (let i = 0; i < (n || 34); i++) { const u = x + e + (w - 2 * e) * (i + 0.5) / (n || 34); g.fillStyle = `rgba(52,50,45,${n ? 0.30 : 0.10})`; g.fillRect(u, 0, w * 0.011, h); g.fillStyle = `rgba(255,255,250,${n ? 0.28 : 0.10})`; g.fillRect(u + w * 0.013, 0, w * 0.011, h); }
    g.restore(); if (square) { const s = square === 2 ? [w * 0.058, h * 0.118] : [w * 0.115, h * 0.115]; g.fillStyle = '#23306e'; g.fillRect(c - s[0] / 2, h / 2 - s[1] / 2, ...s); }
  };
  const head = canvas(256, 256, (g, w, h) => bowl(g, 0, w, h, 0, 0)), extra = canvas(1024, 512, (g, w, h) => { bowl(g, 0, w / 2, h, 26, 1); bowl(g, w / 2, w / 2, h, 22, 2); });
  const ribs = canvas(8, 128, (g, w, h) => { for (let y = 0; y < h; y++) { const l = 226 + 28 * Math.cos(y / h * 2 * PI * 11); g.fillStyle = `rgb(${l},${l},${l})`; g.fillRect(0, y, w, 1); } });
  // glass: from outside a tint and the mirrored sky, stronger the flatter one looks at it, as on a pane with two faces; from inside next to nothing
  const pane = (color, opacity) => { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.05, transparent: true, opacity, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ float o = gl_FrontFacing ? 1. : 0., f = o*(.10+.90*pow(1.-saturate(dot(normal, geometryViewDir)), 5.)), t = mix(.07, opacity, o), a = 1.-(1.-t)*(1.-f); outgoingLight = (totalDiffuse*t + totalSpecular*2.4*o)/a; diffuseColor.a = a; }
    #include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'pane'; return m; };
  // the crew behind the glass, seen from outside only: from the cab they are gone, and the driver as well for someone standing beside the truck
  const crew = S('#ffffff', 0.9, 0, { map: canvas(4, 1, (g) => ['#7d6f47', '#8f6246', '#2a211b', '#3c3a35'].forEach((c, i) => { g.fillStyle = c; g.fillRect(i, 0, 1, 1); })) }); crew.map.magFilter = crew.map.minFilter = THREE.NearestFilter; crew.customProgramCacheKey = () => 'crew' + kind; crew.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nif (distance(cameraPosition, (modelMatrix * vec4(0., 1.55, ${(Q.fore - 0.1).toFixed(2)}, 1.)).xyz) < (position.x > 0. ? 2.8 : 1.3)) transformed = vec3(0., 1., 0.);`); };
  const reg = wild ? 'K93 CAT' : { USA: 'K93 USA', NED: 'K93 NED', FRA: 'K93 FRA' }[team] || 'K93 SBH';
  const wire = canvas(64, 64, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 5, h); g.fillRect(0, 0, w, 9); }); wire.wrapS = wire.wrapT = THREE.RepeatWrapping; wire.repeat.set(1 / 0.05, 1 / 0.03); wire.offset.set(0.5, 0.5);      // one cell of 50 x 30 mm wire mesh
  const { cloth, vinyl, glasses, panel } = inside ||= pictures();
  const m = {
    paint: M(wild ? WILD.paint : SAND, wild ? 0.27 : 0.38), cream: M(WILD.cream, 0.34), black: M('#141518', 0.5), beam: M('#16171a', 0.45), panel: M('#0f1012', 0.42), flare: M('#2a2b2e', 0.72), trim: S('#84816f', 0.82), inner: S('#9b763f', 0.80), lining: S('#ffffff', 0.95, 0, { map: cloth }), blue: M('#1d3a6b', 0.55), can: M('#c2912c', 0.6), winch: M('#8f1a18', 0.45), mirror: S('#b9bfc1', 0.04, 1, { map: glasses }), crew, psp: caked(kind === 'disco' || wild ? S('#b9bbb6', 0.45, 0.6) : S('#5f5e57', 0.55, 0.55), U), hole: caked(S('#0b0b0c', 0.9), U, '.6'), dark: S('#0b0b0c', 0.9), alloy: M('#a9adb0', 0.42, 0.75), steel: M('#3a3b3e', 0.5, 0.5), chrome: S('#dfe3e6', 0.16, 0.95), rope: M('#8f8878', 0.7, 0.2), rubber: mudify(S('#17171a', 0.88), U, true), rim: wild ? mudify(S(WILD.rim, 0.34, 0.8), U, true) : mudify(S(SAND, 0.5), U, true), snork: M(SAND, 0.42),
    olive: M('#33382a', 0.7), pelican: M('#1c1d20', 0.6), strap: M('#d07a1c', 0.8), tarp: crumpled(M(CLOTH.sand[1], 0.92)), wood: M('#8a6238', 0.7), scr: M('#17181a', 0.6), wiper: swing(M('#17181a', 0.6), U.wipe), dash: S('#363639', 0.62), seat: S('#6b6963', 0.70, 0, { map: vinyl }), belt: S('#1c1c1e', 0.75),
    glass: pane('#1b2624', 0.60), screen: pane('#1d2826', 0.56), glassd: S('#56686a', 0.08),
    lens: A('#dedcd6', 0.13, 0.86, { map: head, emissive: '#ffe2a8', emissiveMap: head, emissiveIntensity: 0 }), spot: A('#d6d3ca', 0.16, 0.80, { map: extra, emissive: '#fff0cc', emissiveMap: extra, emissiveIntensity: 0 }),
    clear: A('#c9cac4', 0.18, 0.15, { map: ribs, emissive: '#fff0cc', emissiveIntensity: 0 }), amber: A('#e2700f', 0.2, 0, { map: ribs }), red: A('#a5120c', 0.2, 0, { map: ribs, emissive: '#ff1408', emissiveIntensity: 0 }), fog: A('#a5120c', 0.2, 0, { map: ribs }), back: A('#c9cac4', 0.18, 0.15, { map: ribs, emissive: '#fff6e2', emissiveIntensity: 0 }),
    dead: S('#8d8a82', 0.24, 0.5, { map: extra }),      // a lamp that lies on the ground
    badge: cut(canvas(512, 300, badge)), flag: M('#ffffff', 0.5, 0, { map: canvas(256, 136, flags[team] || flags.SUPPORT) }),
    defender: M('#ffffff', 0.5, 0, { map: canvas(512, 74, (g, w, h) => { g.fillStyle = '#b9b6a8'; g.fillRect(0, 0, w, h); g.fillStyle = '#23282a'; g.fillRect(4, 4, w - 8, h - 8); g.fillStyle = '#d3d5d2'; heavy(g, w / 2, h * 0.21, h * 0.58, 1.44, .20, .85); }) }), oval: cut(canvas(384, 200, (g, w) => maker(g, 0, 0, w))),
    strip: cut(canvas(1024, 116, (g, w, h) => { g.fillStyle = '#eceee8'; heavy(g, w / 2, 5, h - 10, 0.87, .26, 1.05); for (const x of [0, w - 178]) maker(g, x, 11, 178); })), tdi: cut(canvas(128, 192, (g, w) => { g.fillStyle = '#3a2c1a'; word(g, 'Tdi', w / 2, 9, 46, .20, BOLD, .12, 1.2, .2); g.fillStyle = '#e6e2d8'; g.beginPath(); g.arc(64, 128, 62, 0, 7); g.fill(); g.strokeStyle = '#b3201d'; g.lineWidth = 12; g.beginPath(); g.arc(64, 128, 49, 0, 7); g.moveTo(31, 95); g.lineTo(97, 161); g.stroke(); })),      // below it a round sign
    names: M('#ffffff', 0.5, 0, { map: canvas(512, 54, (g, w, h) => { g.fillStyle = '#e9ab18'; g.fillRect(0, 0, w, h); g.lineWidth = 3; g.strokeStyle = g.fillStyle = '#1a1a1c'; g.strokeRect(4, 4, w - 8, h - 8); g.font = `bold ${h * 0.82}px "Times New Roman",Times,serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(wild ? 'SABAH - MALAYSIA 93' : { USA: 'T. HENSLEY   M. HUSSEY', NED: 'NETHERLANDS', FRA: 'FRANCE' }[team] || 'SABAH - MALAYSIA 93', w / 2, h / 2 + 2, w * 0.94); }) }),
    plate: cut(canvas(512, 110, (g, w, h) => { g.fillStyle = '#dedbcf'; g.beginPath(); g.roundRect(0, 0, w, h, 10); g.fill(); g.fillStyle = '#121212'; word(g, reg, w / 2, 16, 78, .177, .722, .139); for (const x of [24, w - 24]) { g.fillStyle = '#77756c'; g.beginPath(); g.arc(x, h / 2, 6, 0, 7); g.fill(); g.fillStyle = '#efeee6'; g.beginPath(); g.arc(x, h / 2, 4.5, 0, 7); g.fill(); } })),
    plate2: cut(canvas(256, 186, (g, w, h) => { g.fillStyle = '#d9b52a'; g.beginPath(); g.roundRect(0, 0, w, h, 10); g.fill(); g.fillStyle = '#121212'; reg.split(' ').forEach((s, i) => word(g, s, w / 2, 12 + i * 90, 72, .177, .722, .139)); })),
    ...(kind === 'disco' ? {      // on a Discovery her name stands free between two ovals: pale in the rear window, dark on the paint over the windscreen. In the same picture, below that, the crew's names for her wings, in dark letters without a label
      strip: cut(canvas(1024, 116, (g, w) => { g.fillStyle = '#eceee8'; heavy(g, w / 2, 13, 90, 0.99, .25, 1); for (const x of [0, w - 130]) maker(g, x, 24, 130); })),
      names: Object.assign(cut(canvas(1024, 288, (g, w) => { g.fillStyle = '#1f1d22'; heavy(g, w / 2, 5, 74, 1.20, .24, 1); for (const x of [0, w - 130]) maker(g, x, 8, 130); g.fillStyle = '#1f1d22'; g.font = 'bold 100px Arial,Helvetica,sans-serif'; g.textAlign = 'center'; const L = { USA: ['T. HENSLEY', 'M. HUSSEY'], NED: ['NETHERLANDS'], FRA: ['FRANCE'] }[team] || ['SABAH', 'MALAYSIA 93']; L.forEach((s, i) => g.fillText(s, 316, 224 + (i - (L.length - 1) / 2) * 100, 620)); })), { alphaTest: 0.3 }) } : {}),      // 0.3: thin letters would fall to pieces a few metres away
    ...(wild ? {      // a starting number on a pale board; the strip across the top of the windscreen
      number: M('#ffffff', 0.5, 0, { map: canvas(256, 128, (g, w, h) => { g.fillStyle = WILD.cream; g.fillRect(0, 0, w, h); g.fillStyle = '#111214'; word(g, '468', w / 2, h * 0.14, h * 0.72, .22, .60, .12, 1.15); }) }),
      banner: S('#ffffff', 0.5, 0, { map: canvas(1024, 64, (g, w, h) => { g.fillStyle = WILD.cream; g.fillRect(0, 0, w, h); g.fillStyle = '#22386f'; g.fillRect(0, 0, w * 0.2, h); g.fillStyle = '#b3201d'; g.fillRect(w * 0.8, 0, w * 0.2, h); g.fillStyle = '#f2efe4'; g.fillRect(w * 0.8, h * 0.36, w * 0.2, h * 0.28); g.fillStyle = '#17224a'; word(g, 'SABAH 93', w / 2, h * 0.19, h * 0.62, .23, BOLD, .12, 1.2); }) }) } : {}),
    mesh: new THREE.MeshStandardMaterial({ color: '#17181a', roughness: 0.6, side: THREE.DoubleSide, transparent: true, depthWrite: false, map: wire }),
    dirt: new THREE.MeshStandardMaterial({ roughness: 0.9, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.9, map: canvas(1024, 288, (g, w, h) => {
      // an even film of dust, thicker in the lower corners; two wiped fans with a line of dirt pushed up along their edge
      g.fillStyle = 'rgba(158,136,114,0.42)'; g.fillRect(0, 0, w, h); for (const x of [0, w]) { const q = g.createRadialGradient(x, h, 0, x, h, h * 1.1); q.addColorStop(0, 'rgba(150,122,98,0.75)'); q.addColorStop(1, 'rgba(150,122,98,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }
      for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${i % 2 ? '120,96,74' : '178,156,134'},${Math.random() * 0.22})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, Math.random() ** 4 * 3 + 0.7, 0, 7); g.fill(); }
      const fan = (y, r, a0, a1) => { g.beginPath(); g.ellipse((y + 0.70) / 1.40 * w, h * 1.0655, r * w / 1.40, r * h / 0.412, 0, a0 * PI, a1 * PI); }, Y = [0.389, -0.164]; g.lineCap = 'round'; for (const y of Y) for (let i = 0; i < 40; i++) { const a = 1.05 + i / 40 * 0.70; fan(y, 0.373 + Math.random() * 0.003, a, a + 0.03); g.lineWidth = 1.5 + Math.random() * 2.5; g.strokeStyle = `rgba(112,88,66,${0.25 + Math.random() * 0.3})`; g.stroke(); }
      g.globalCompositeOperation = 'destination-out'; for (const y of Y) { fan(y, 0.37, 1.04, 1.76); g.ellipse((y + 0.70) / 1.40 * w, h * 1.0655, 0.10 * w / 1.40, 0.10 * h / 0.412, 0, 1.76 * PI, 1.04 * PI, true); g.closePath(); g.fillStyle = 'rgba(0,0,0,0.96)'; g.fill(); } }) }),
    gauges: S('#ffffff', 0.90, 0, { map: panel, emissive: '#ffffff', emissiveIntensity: 0 }),
  };
  for (const [k, g] of Object.entries({ paint: 0.62, cream: 0.62, snork: 0.6, black: 0.7, beam: 0.6, panel: 0.7, blue: 0.8, can: 0.5, olive: 0.35, pelican: 0.4, flare: 0.25 })) if (m[k]) (m[k].defines ||= {}).GLOSS = g.toFixed(2);      // how much of her surroundings shows in it
  for (const k of PICTURE) if (m[k]) Object.assign(m[k], { polygonOffset: true, polygonOffsetUnits: -4 });      // drawn four steps of the depth buffer nearer than it is, or from forty metres on it would flicker with what it is stuck on
  const shade = (m, k) => { const f = m.onBeforeCompile, c = m.customProgramCacheKey(); m.onBeforeCompile = (s) => { f(s); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight *= ${k};\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => c + k; return m; };   // places little light gets to
  const rub = (m) => { shade(m, 'mix(0.2, 1.0, vUv.x)').defines.USE_UV = ''; m.color.set('#201e1c'); return m; }; rub(m.rubber); for (let i = 0; i < 4; i++) m['tyre' + i] = squash(rub(mudify(S('#17171a', 0.88), U, true)));      // the wheels on the ground each have their own
  for (const k of ['under', 'link']) m[k] = shade(M('#121315', 0.55), 'mix(.42, .95, uTip)');      // on her side, the light gets in
  m.alloy.color.set('#8f8f86'); m.alloy.roughness = 0.55; shade(m.crew, '0.55');
  // Inside the cab light comes only through the windows: greyer than the red ground outside, strongest on what lies flat below them, and mirrored by smooth black plastic, most of all along its upper edges. It does not fade with the weather, as an eye gets used to it: the exposure, which rises as the day darkens, is divided out. Only at dusk and at night it does: DIM. A little dust lies on everything flat.
  const cabin = (m) => { m.onBeforeCompile = (s) => { s.uniforms.uDim = DIM; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vIn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvIn = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vIn; uniform float uDim;
    #ifndef TONE_MAPPING
    uniform float toneMappingExposure;
    #endif
    float speck(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
    float dust(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f*(3. - 2.*f); return mix(mix(speck(i), speck(i + vec2(1., 0.)), f.x), mix(speck(i + vec2(0., 1.)), speck(i + 1.), f.x), f.y); }`).replace('#include <opaque_fragment>', `{ vec3 N = inverseTransformDirection(normal, viewMatrix), E = inverseTransformDirection(geometryViewDir, viewMatrix), I = reflectedLight.indirectDiffuse + reflectedLight.indirectSpecular;
    float up = smoothstep(0., .8, reflect(-E, N).y), level = max(N.y, 0.)*(1. - smoothstep(1.5, 1.8, vIn.y + ${low.toFixed(3)})), deep = vIn.y < .5 ? 1. : mix(.30, 1., smoothstep(.82, 1.38, vIn.y + ${low.toFixed(3)}));      // deep: darker down to the floor, 0.78 m up; the steering wheel counts from its own middle
    vec3 C = mix(diffuseColor.rgb, vec3(.26, .17, .11), smoothstep(.3, .9, N.y)*level*dust(vIn.xz*27.)*dust(vIn.xz*85.));
    outgoingLight = reflectedLight.directDiffuse + reflectedLight.directSpecular + totalEmissiveRadiance + deep*(0.4*mix(vec3(dot(I, vec3(.2126,.7152,.0722))), I, .35) + (C*(.20 + .03*N.y + .20*level) + .16*(1. - roughnessFactor)*(.45 + .35*up + .8*up*pow(max(0., 1. - abs(dot(N, E))), 3.)))*uDim / toneMappingExposure); }
    #include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'cabin' + low; return m; };
  for (const k of ['trim', 'lining', 'inner', 'dash', 'seat', 'belt', 'gauges']) cabin(m[k]);
  for (const k of ['trim', 'lining', 'inner', 'seat', 'dark', 'glassd', 'mesh', 'dirt', 'chrome', 'belt']) follow(m[k], U, ['trim', 'lining', 'inner', 'seat'].includes(k)); brittle(m.glass, U, false); brittle(m.screen, U, true); if (wild) follow(m.banner, U);      // what sits behind and in the metal goes with it
  // the needles are drawn in the dials themselves: x, y in the picture's pixels, angles from the truck's speed and engine
  const dial = { value: new THREE.Vector4(2.36, 2.36, 4.9, 4.6) }, plain = m.gauges.onBeforeCompile; m.gauges.onBeforeCompile = (s) => { plain(s); s.uniforms.uDial = dial; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uDial;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= diffuseColor.rgb;').replace('#include <map_fragment>', `#include <map_fragment>
    for (int i = 0; i < 4; i++) { vec2 d = vMapUv*vec2(1024., 768.) - (i == 0 ? vec2(722., 600.) : i == 1 ? vec2(400., 600.) : vec2(105., i == 2 ? 682. : 518.)); float a = uDial[i], l = i < 2 ? 116. : 54., u = dot(d, vec2(cos(a), -sin(a))), v = abs(dot(d, vec2(sin(a), cos(a))));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.80,.17,.02), step(0., u)*step(u, l)*smoothstep(4.2, 2.2, v)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012), smoothstep(i < 2 ? 17. : 10., i < 2 ? 14. : 7., length(d))); }`); }; m.gauges.customProgramCacheKey = () => 'gauges';
  return { m, U, dial: dial.value };
}

const LAMPS = ['lens', 'spot', 'clear', 'amber', 'red', 'fog', 'back'], LIGHTS = ['roof lamp', 'driving lamp', 'spot lamp'];
/** The whole truck as a scene object. update(truck) puts every part where the physics says it is. */
/** The same corners, but only these triangles. */
const share = (g, I) => { const n = new THREE.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); n.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1)); n.boundingSphere = g.boundingSphere; return n; };

export class Defender {
  constructor(team = 'USA', kind = '110') { this.make(team, kind); }
  make(team, kind) {
    const P = parts(kind), Q = this.S = KINDS[kind], spot = spots(Q), { m, U, dial } = materials(team, kind); this.m = m; this.U = U; this.dents = new Dents(U); this.dial = dial; this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body);
    const b = P.body.build(m); b.position.y = -Q.cg; this.pieces = P.body.pieces.map((p) => ({ ...p, r: [p.c[0], p.c[1] - Q.cg, p.c[2]] })); this.dents.panes = P.body.panes; this.whole(); this.body.add(b); this.shell = b; const shadow = shadowOf(U); for (const c of b.children) if (c.castShadow) c.customDepthMaterial = shadow;
    this.wheels = [0, 1, 2, 3].map((i) => { const pivot = new THREE.Group(), w = P.wheel.build(m); const spin = new THREE.Group(), skin = w.children.find((c) => c.name === 'rubber').material = m['tyre' + i]; if (i & 1) w.rotation.y = PI; spin.add(w); pivot.add(spin); this.body.add(pivot); return { pivot, spin, w, skin: skin.userData }; });
    this.axles = [P.front, P.rear].map((k) => { const g = k.build(m); this.body.add(g); return g; });
    this.links = new Links(m.link, Q); this.near = new THREE.Group(); this.near.add(P.small.build(m, false), this.links.mesh); this.near.position.y = -Q.cg; this.body.add(this.near);      // near: what is left out on trucks far away
    this.ladders = [0, 1, 2, 3].map((i) => { const l = P.ladder.build(m), s = i & 1 ? 1 : -1; const [h, a, out, lean, turn] = Q.rack; l.rotation.set(0, s * turn, PI / 2 - s * lean, 'YXZ'); l.position.set(...spot(s * (out + (i >> 1) * 0.045), h - Q.hub, a + (i >> 1) * 0.04)); this.body.add(l); return l; });
    this.steer = P.steer.build(m); this.steer.position.set(...spot(0.40, 0.898 - Q.sit[0], 1.083 + Q.sit[1])); this.steer.rotation.order = 'YXZ'; this.steer.rotation.set(-0.49, PI, 0); this.body.add(this.steer);
    this.hook = P.hook.build(m); this.hook.position.y = -Q.cg; this.body.add(this.hook);
    this.q = new THREE.Quaternion();
  }
  /** Takes parts off, by their numbers in pieces: an object for each, still in the truck's own coordinates (y from the ground). The trucks of one kind share their geometry, so this one gets lists of triangles of its own first. */
  shed(ids) {
    const out = new Map(ids.map((i) => [i + 1, new THREE.Group()])), L = [];
    this.shell.traverse((q) => { if (q.isMesh && OWNER.has(q.geometry.attributes.position)) L.push(q); }); for (const i of ids) this.pieces[i].gone = true;
    for (const q of L) {
      const who = OWNER.get(q.geometry.attributes.position), was = q.geometry.index.array, T = new Map(); for (let j = 0; j < was.length; j += 3) { const n = who[was[j]]; if (n && out.has(n) && was[j] !== was[j + 1]) (T.get(n) || T.set(n, []).get(n)).push(j); } if (!T.size) continue;
      if (!q.userData.all) { q.userData.all = was; q.userData.bits = new Map(); q.geometry = share(q.geometry, was); } const I = q.geometry.index.array, bits = q.userData.bits;
      for (const [n, J] of T) { let b = bits.get(n); if (!b) { b = new THREE.Mesh(share(q.geometry, J.flatMap((j) => [I[j], I[j + 1], I[j + 2]])), LAMPS.includes(q.name) ? this.m.dead : q.material); b.castShadow = q.castShadow; b.receiveShadow = q.receiveShadow; b.customDepthMaterial = q.customDepthMaterial; bits.set(n, b); } out.get(n).add(b); for (const j of J) I[j] = I[j + 1] = I[j + 2] = 0; }
      q.geometry.index.needsUpdate = true;
    }
    return ids.map((i) => out.get(i + 1));
  }
  /** Where the sand ladders lie flat on her flanks, a flank that crumples pushes them out. */
  press() {
    this.bent = this.dents.n; this.ladders.forEach((l, i) => { const s = i & 1 ? 1 : -1, p = l.position, x = (l.userData.x ??= p.x); let out = 0; for (let z = -0.70; z < 0.71; z += 0.10) for (const y of [-0.15, -0.05, 0.05, 0.15]) out = Math.max(out, this.dents.bulge(x - s * 0.04, p.y + y + this.S.cg, p.z + z, s)); p.x = x + s * out; });
  }
  /** What is stuck on a window goes with the glass, as soon as that falls out of its frame (brittle and shards in dents.js). */
  peel() { this.pieces.forEach((p, i) => { if (!p.pane || p.gone) return; const far = ([x, z]) => Math.hypot(x - p.c[0], z - p.c[2]), [x, z] = this.dents.panes.reduce((a, b) => (far(b) < far(a) ? b : a)); if (Math.max(this.dents.at(x, 1.5, z), 0.6 * this.dents.at(x, 1.8, z)) > 0.10) this.shed([i]); }); }
  /** Who sits behind the glass. Whoever is outside is not in his seat as well. */
  seat(mate, driver) {
    const q = (this.sitters ??= this.shell.children.find((c) => c.name === 'crew') || 0), n = mate + 2 * driver; if (!q || (q.userData.n ?? 3) === n) return; q.userData.n = n;
    const G = (q.userData.sit ||= [, , , q.geometry]), g = G[3], x = g.attributes.position, I = g.index.array; q.geometry = (G[n] ||= share(g, I.filter((v, i) => (x.getX(I[i - i % 3]) < 0 ? mate : driver))));
  }
  /** Every part back in its place, its lashings not quite as tight as last time. */
  whole() { this.shell?.traverse((q) => { if (q.userData.all) { q.geometry.index.array.set(q.userData.all); q.geometry.index.needsUpdate = true; } }); for (const p of this.pieces) { p.gone = false; p.rest = 0; p.worn = 0.22 * Math.random(); } }
  /** How much of her light is left: the two headlamps, the spotlights. */
  lit() { const fine = (y, h, a) => { const [x, Y, z] = spots(this.S)(y, h, a); return this.dents.at(x, Y + this.S.cg, z) < 0.2; }, H = this.S.head, s = this.pieces.filter((p) => LIGHTS.includes(p.what)); return [[1, -1].filter((e) => fine(e * H[0], H[1], H[2])).length / 2, s.length ? s.filter((p) => !p.gone).length / s.length : 1]; }
  setLadders(n) { this.ladders.forEach((l, i) => { l.visible = i < n; }); }
  lights(on, brake) { this.m.lens.emissiveIntensity = on ? 3.2 : 0; this.m.spot.emissiveIntensity = on > 1 ? 4 : 0; this.m.clear.emissiveIntensity = on ? 0.9 : 0; this.m.red.emissiveIntensity = brake ? 2.2 : on ? 0.35 : 0; this.m.gauges.emissiveIntensity = on ? 0.16 : 0; }
  /** plank: the mud on the sand ladders, from the ground, and what flies up to them where they hang low. */
  muddy(t) { const U = this.U; U.mud.value = t.mud; U.fresh.value = t.fresh || 0; U.dust.value = t.dust || 0; U.plank.value = Math.max(t.caked || 0, t.mud * Math.min(1, Math.max(0, 2 * (1.75 - this.S.rack[0])))); }
  update(t, wet = 0.3) {
    this.root.position.set(t.p[0], t.p[1], t.p[2]); this.root.quaternion.set(...t.q); this.muddy(t); this.m.dirt.opacity = Math.min(0.9, 0.12 + t.mud * 1.1); this.U.wet.value = Math.max(wet, Math.min(0.9, (t.depth || 0) * 3));
    if (t.mended) { this.dents.clear(); this.whole(); t.mended = false; } for (const q of t.marks) { q[1] += this.S.cg; this.dents.add(q); } if (t.marks.length) this.peel(); t.marks.length = 0; if (this.S.rack[0] < 1.75 && this.dents.n !== (this.bent || 0)) this.press();
    const Q = this.S, y0 = Q.R - Q.cg;
    t.axle.forEach((a, i) => { this.axles[i].position.set(0, y0 + a.y, a.z); this.axles[i].rotation.z = a.a; });
    this.wheels.forEach((o, i) => { const w = t.wheel[i], a = t.axle[i >> 1], s = w.side * Q.track / 2; o.pivot.position.set(s * Math.cos(a.a), y0 + a.y + s * Math.sin(a.a), a.z); o.pivot.rotation.set(0, w.steer || 0, a.a, 'ZYX'); o.spin.rotation.x = w.rot;
      const n = V(-w.hit[0], -w.hit[1], -w.hit[2]).applyQuaternion(this.q.copy(this.root.quaternion).multiply(o.pivot.quaternion).multiply(o.spin.quaternion).multiply(o.w.quaternion).invert()).normalize(); o.skin.uGnd.value.set(n.x, n.y, n.z, Q.R - w.flat + 0.003); o.skin.uSqz.value.set(w.flat, i & 1 ? -w.lean : w.lean); });
    this.links.update(t); const lies = 1 - 2 * (t.q[0] ** 2 + t.q[2] ** 2); this.U.tip.value = Math.min(1, Math.max(0, (0.8 - lies) / 0.6));
    this.dial.x = 2.36 + Math.min(150, Math.abs(t.speed || 0) * 3.6) / 140 * 4.71; this.dial.y = 2.36 + Math.min(6100, t.rpm || 0) / 6000 * 4.71; this.steer.rotation.z = t.steer * 6; this.hook.visible = !t.lineSet; this.m.back.emissiveIntensity = t.gear < 0 ? 1.6 : 0;
  }
}
export { canvas, badge, word, BOLD, flags };
/** Where the cameras sit, in the truck's own axes from its centre of gravity. */
export const viewOf = (S) => { const at = spots(S), low = (p) => [p[0], p[1] - S.cg, p[2]]; return S.view ? { cab: low(S.view.cab), bonnet: low(S.view.bonnet) } : { cab: at(0.40, 1.215 - S.sit[0], 1.47 + S.sit[1]), bonnet: at(0, ...S.hood) }; };
