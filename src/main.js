/* The game: Team USA in Sabah, 1993. One day on the track to the Maliau escarpment.
 * world.js and vehicle.js decide what happens; everything here is the day, the camera, the crew and the score. */
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { World, ROUTE, RIVER, TRIAL, PLAIN, LEARN, ROAM, ANDES, OPEN, clamp, lerp, smooth } from './world.js'; import * as yard from './yard.js'; import * as savannah from './savannah.js'; import { Plain, paints } from './plain.js'; import * as andes from './andes.js'; import { Puna, paints as high } from './puna.js'; import { Ichu } from './ichu.js'; import { early, spent } from './early.js'; import { Bush } from './bush.js'; import { KINDS as DUSTY, Dust, lump } from './dust.js'; import { soak, renew } from './soil.js'; import { chart } from './map.js'; import { Convoy } from './convoy.js'; import { Trials, GATE } from './trials.js'; import { thicket } from './road/plan.js'; import { Album } from './photo.js'; import { Air, bar } from './air.js'; import { Steps, PAST } from './steps.js'; import { People } from './road/people.js';
import { Truck, SPEC, KINDS, leverRpm, inside } from './vehicle.js';
import { Scimitar } from './scimitar.js'; import { Defender, viewOf, DIM, leanSkin } from './defender.js'; import { Lean, shadowsOnly } from './lean.js'; import { postman } from './send.js'; import { NOW, Pace } from './grade.js'; import { shadowOf } from './dents.js'; import { Grime } from './mud.js';
import { gamepad, pad, padName, move } from './pad.js';
import { isDeck, DECK_KEYS, deckName, deckSays, fingers } from './deck.js';
import { Ground, CLOUD, SUNLIT } from './ground.js';
import { Jungle } from './jungle.js';
import { Fx } from './fx.js'; import { hands } from './hands.js'; import { Sound, recording } from './sound.js'; import { hear, from } from './hear.js'; import { Crew } from './crew.js'; import { Loose, names } from './loose.js'; import { Gun } from './gun.js'; import { Nerves } from './nerves.js'; import { Race } from './race.js'; import { hourAt, storm, PACE, clockOf, COMPASS } from './hours.js'; import { Pane } from './pane.js'; import { loaded } from './map.js'; import { Trackside } from './trackside.js'; import { Standing } from './standing.js'; import { Feel } from './feel.js'; import { Pilot } from './pilot.js'; import { Rhino } from './rhino.js';
import { Splash, hold } from './splash.js'; let splash = null;      // what deep water does with her, as one sees it
import { Litter } from './litter.js'; import { Shingle } from './shingle.js'; import { Thin, revs } from './thin.js'; import { Climb } from './climb.js'; let climb = null, shingle = null, thin = null, litter = null;      // everything small that lies and grows on the ground
const { home, safe, lens, further, SAY } = PLAIN ? savannah : ANDES ? andes : yard;
import { Right } from './right.js'; import { Sling } from './sling.js'; let right = null;      // back on her wheels with her own winch
import { Weather, Eased, SOON, GONE } from './weather.js'; import { flash } from './hours.js'; import { Bolt } from './bolt.js';
const $ = (id) => document.getElementById(id), V = (x, y, z) => new THREE.Vector3(x, y, z), RAD = Math.PI / 180, H = 1 / 240, LINE = SPEC.winch.max;

// ---------- the day: the hour and the weather belong to places along the route ----------
// el, az: height and compass bearing of the sun. A: strength of the light from the sky. d: thickness of the haze.
// el, az: the sun stands still for as long as it throws shadows, because the day follows the truck and any turn of the sun would drag every shadow over the ground as you drive.
// It goes round to the evening side behind the rain clouds, when CLOUD has taken the shadows away.
// The sun is about three times as strong as the shade, as on the slides of the real event: with less of it slopes, trunks and trucks look flat. ev: how the picture is exposed. dark: the lamps are on.
const DAY = [
  { s: 0, h: 6.6, el: 48, az: 72, I: 9.0, sun: [1, 0.74, 0.46], A: 0.68, sky: [0.86, 0.84, 0.80], fog: [0.29, 0.25, 0.18], d: 0.0085, rain: 0, wet: 0.32, gust: 0.15, haze: 0.8, ev: 1.25, dark: 0 },
  { s: 180, h: 8.4, el: 48, az: 72, I: 10.4, sun: [1, 0.87, 0.68], A: 0.76, sky: [0.88, 0.92, 0.96], fog: [0.195, 0.215, 0.18], d: 0.0056, rain: 0, wet: 0.36, gust: 0.25, haze: 0.55, ev: 1.22, dark: 0 },
  { s: 420, h: 10.7, el: 48, az: 72, I: 11.6, sun: [1, 0.95, 0.86], A: 0.81, sky: [0.88, 0.95, 1.0], fog: [0.175, 0.205, 0.19], d: 0.0040, rain: 0, wet: 0.34, gust: 0.35, haze: 0.4, ev: 1.18, dark: 0 },
  { s: 640, h: 13.0, el: 48, az: 72, I: 11.0, sun: [1, 0.95, 0.87], A: 0.81, sky: [0.88, 0.94, 1.0], fog: [0.18, 0.21, 0.195], d: 0.0044, rain: 0, wet: 0.36, gust: 0.4, haze: 0.45, ev: 1.18, dark: 0 },
  { s: 840, h: 15.4, el: 48, az: 72, I: 4.2, sun: [1, 0.92, 0.82], A: 0.90, sky: [0.80, 0.84, 0.88], fog: [0.20, 0.22, 0.21], d: 0.0082, rain: 0, wet: 0.42, gust: 0.8, haze: 0.8, ev: 1.06, dark: 0 },
  { s: 905, h: 16.1, el: 48, az: 72, I: 0.4, sun: [0.9, 0.95, 1], A: 0.92, sky: [0.74, 0.80, 0.84], fog: [0.185, 0.205, 0.205], d: 0.0165, rain: 0.9, wet: 0.8, gust: 1.5, haze: 1, ev: 1.03, dark: 1 },
  { s: 1060, h: 16.9, el: 14, az: 289, I: 0.3, sun: [0.9, 0.95, 1], A: 0.82, sky: [0.72, 0.78, 0.82], fog: [0.175, 0.195, 0.195], d: 0.0175, rain: 1, wet: 1, gust: 1.1, haze: 1, ev: 1.12, dark: 1 },
  { s: 1184, h: 17.7, el: 14, az: 289, I: 3.4, sun: [1, 0.62, 0.34], A: 0.52, sky: [0.74, 0.70, 0.72], fog: [0.23, 0.185, 0.155], d: 0.017, rain: 0.25, wet: 0.95, gust: 0.4, haze: 1, ev: 1.38, dark: 1 },
  { s: 1325, h: 18.4, el: 14, az: 289, I: 0.7, sun: [1, 0.50, 0.28], A: 0.29, sky: [0.46, 0.50, 0.66], fog: [0.10, 0.10, 0.12], d: 0.021, rain: 0, wet: 0.9, gust: 0.15, haze: 1, ev: 1.7, dark: 1 },
];
function dayAt(s) {
  let i = 0; while (i < DAY.length - 2 && s > DAY[i + 1].s) i++; const a = DAY[i], b = DAY[i + 1], t = clamp((s - a.s) / (b.s - a.s), 0, 1), o = {};
  for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((v, j) => lerp(v, b[k][j], t)) : k === 'az' ? a.az + (((b.az - a.az + 540) % 360) - 180) * t : lerp(a[k], b[k], t);
  return o;
}

// ---------- the sections of the route ----------
const STAGES = [
  { id: 'road', from: 0, to: 134, at: ROUTE.start, name: 'The convoy road', brief: 'An old logging road, graded last year and rained on ever since. Get the truck warm.' },
  { id: 'ruts', n: 1, from: 146, to: 300, at: 136, par: 80, name: 'The ruts', brief: 'The trucks ahead have cut the clay knee deep. Low range, diff locked. Keep a wheel up on the ridges, or the axles hang up on the middle.', tank: 'The trucks ahead have cut the clay knee deep. Your belts bridge most of it, but the edges throw her about. Keep her straight and take your time.' },
  { id: 'bog', n: 2, from: 334, to: 428, at: 322, par: 200, name: 'The bog', brief: 'Forty metres of mud, and deeper with every metre. Speed takes you further in, but not through. When she stops digging and starts sinking, put a cable on a tree.' },
  { id: 'bridge', n: 3, from: 556, to: 612, at: 545, par: 300, name: 'The log bridge', brief: 'Four trunks over a five-metre gully, and gaps a wheel drops straight through. Carry poles from the pile on the left and lash them across.' },
  { id: 'side', n: 4, from: 684, to: 800, at: 672, par: 95, name: 'The side slope', brief: 'Six gates across a fifteen-degree bank. She slips downhill all the way, so aim a little above the middle of each. Every pole you touch costs ten points. Stop and press [J], and your co-driver hangs out on the high side. If she still starts to go over, steer down the hill.', tank: 'Six gates across a fifteen-degree bank. She slips downhill all the way, so aim a little above the middle of each. Every pole you touch costs ten points.' },
  { id: 'river', n: 5, from: 866, to: 934, at: 852, par: 95, name: 'The river crossing', brief: 'Walk it first if you want to know the depth. Low range, walking pace, and keep the bow wave in front of you. The current pushes to the right: steer against it.', tank: 'Walk it first if you want to know the depth. Then at walking pace, and keep the bow wave in front of you. The current pushes to the right: steer against it.' },
  { id: 'rescue', spirit: 1, from: 984, to: 1034, at: 972, par: 210, name: 'Truck over', brief: 'The Dutch are on their side across the track. Run your cable to the high side of their roof cage and pull them back on to their wheels.' },
  { id: 'climb', n: 6, from: 1088, to: 1198, at: 1078, par: 390, name: 'The escarpment', brief: 'Twenty-three degrees of wet clay with two steps in it. Take a run, then winch what is left.' },
  { id: 'camp', from: 1198, to: 1e9, at: 1208, name: 'The last mile', brief: 'Camp is over the rise. Bring her in.' },
];
const GATES = [[702, 0], [716, -0.25], [731, -0.1], [746, -0.3], [760, -0.05], [775, 0.05]], GW = 1.55;      // where along the road, how far to the left, and half the way between the poles: 65 cm to spare on either side of a truck that is 1.8 m wide
const KEYS = { KeyE: 'E', KeyF: 'F', KeyR: 'R', KeyQ: 'Q', KeyT: 'T', KeyG: 'G', KeyB: 'B' };

// ---------- renderer: the scene goes to a high-range picture, then through one finishing pass ----------
let renderer; try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' }); } catch (e) { $('what').textContent = 'This browser cannot draw in 3D at the moment. Switch on graphics acceleration in its settings, under System, and start it again.'; throw e; }
postman(renderer); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
THREE.ShaderChunk.opaque_fragment = 'outgoingLight = min(outgoingLight, vec3(8.));\n' + THREE.ShaderChunk.opaque_fragment;      // a headlight mirrored in water is thousands of times white, and the glow pass would smear it into boxes
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, 0.08, 6000); scene.fog = new THREE.FogExp2('#888', 0.01);
const rt = new THREE.WebGLRenderTarget(8, 8, { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });      // 4 bytes a pixel, half of what half-floats take
/** What spills over in the lens, and how bright it is round about: all of it far softer than an eighth of the picture's width can show, so it is worked out at that size, once, and read back with a single look for each pixel of the picture itself. */
const spill = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, depthBuffer: false }), spread = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: rt.texture }, px: { value: new THREE.Vector2() } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
    vec3 soft(float l, float r){ vec2 o = px*exp2(l)*r; return .25*(textureLod(t,vUv+o,l).rgb+textureLod(t,vUv-o,l).rgb+textureLod(t,vUv+vec2(o.x,-o.y),l).rgb+textureLod(t,vUv+vec2(-o.x,o.y),l).rgb); }
    void main(){ gl_FragColor = vec4(min(soft(3.,.5),vec3(6.))*.40+min(soft(4.5,.6),vec3(6.))*.34+min(soft(6.,.6),vec3(6.))*.26, dot(soft(5.5,.6), vec3(.2126,.7152,.0722))); }` }));
const finish = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: rt.texture }, s: { value: spill.texture }, px: { value: new THREE.Vector2() }, T: { value: 0 }, drop: { value: 0 }, punch: { value: 0.34 }, rich: { value: 1.15 }, crisp: { value: 0.14 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `uniform sampler2D t, s; uniform vec2 px; uniform float T, drop, punch, rich, crisp; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.99,78.23)))*43758.5); }
    void main(){ vec3 c = textureLod(t, vUv, 0.).rgb, n = .25*(textureLod(t,vUv+vec2(px.x,0.),0.).rgb+textureLod(t,vUv-vec2(px.x,0.),0.).rgb+textureLod(t,vUv+vec2(0.,px.y),0.).rgb+textureLod(t,vUv-vec2(0.,px.y),0.).rgb);
      c = clamp(c+(c-n)*.22, min(c,n)*.6, max(c,n)*1.35);                                   // a little edge back after the soft resolve
      vec4 g = textureLod(s, vUv, 0.); c *= pow(clamp((dot(c, vec3(.2126,.7152,.0722))+.015)/(g.a+.015), .25, 4.), crisp); c = mix(c, g.rgb, .085);     // crisp: what is darker than its surroundings gets a little darker, what is brighter a little brighter; light spilling in the lens
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      vec3 k = gl_FragColor.rgb; float l = dot(k, vec3(.2126,.7152,.0722));
      k = mix(vec3(l), k, rich); k = mix(k, k*k*(3.-2.*k), punch); k *= mix(vec3(.985,1.,1.03), vec3(1.025,1.,.955), smoothstep(.05,.7,l));      // slide film: a touch of contrast, cool shadows, warm lights
      vec2 q = vUv-.5; k *= 1.-dot(q,q)*.62; k += (h(gl_FragCoord.xy+T*61.)-.5)*.010;
      gl_FragColor = vec4(max(k,0.), 1.);
      #include <colorspace_fragment>
    }` }));
let scale = 1, pace = null;      // scale: the share of the lines of the present grade (grade.js)
function resize() {
  const w = innerWidth, h = innerHeight, r = Math.min(devicePixelRatio, NOW.lines / h) * scale; renderer.setPixelRatio(r); renderer.setSize(w, h, false);
  const { width, height } = renderer.domElement; rt.setSize(width, height); spill.setSize(Math.ceil(width / 8), Math.ceil(height / 8)); for (const q of [spread, finish]) q.material.uniforms.px.value.set(1 / width, 1 / height); cam.aspect = w / h; cam.updateProjectionMatrix();
}
addEventListener('resize', () => { S.still = 0; resize(); });
const sun = new THREE.DirectionalLight('#fff', 4), sky = new THREE.HemisphereLight('#dfe8f0', '#5b4028', 1.2), beam = new THREE.SpotLight('#ffe9c2', 0, 70, 0.62, 0.65, 1.6); scene.add(sun, sun.target, sky, beam, beam.target);
const SHADE = 24; let MAP = 3072; sun.castShadow = true; sun.shadow.mapSize.set(MAP, MAP); Object.assign(sun.shadow.camera, { left: -SHADE, right: SHADE, top: SHADE, bottom: -SHADE, near: 1, far: 110 }); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.035;      // SHADE: half the width of the square that has real shadows
/** Draws by the present grade, at this share of its lines. */
function regrade(share) {
  const s = sun.shadow; scale = share; if (MAP !== NOW.map) { MAP = NOW.map; s.mapSize.set(MAP, MAP); s.normalBias = MAP > 2500 ? 0.035 : MAP > 1700 ? 0.047 : 0.06; s.map?.dispose(); s.map = null; } if (rt.samples !== NOW.msaa) { rt.samples = NOW.msaa; rt.dispose(); } if (litter) litter.much = NOW.much; resize();
}
let DECK = isDeck(renderer.getContext());
const sunDir = V(0, 1, 0), SUN = V(0, 1, 0);

// ---------- game state ----------
let world, truck, model, ground, jungle, fx, loose, crew, ned, nedModel, gun = null, race = null, side = null, sound = null, pane = null, dust = null, feel = null, column = null, trials = null, album = null, rhino = null, nerves = null, people = null, steps = null, air = null, pilot = null, grime = null, standing, trucks = [], tapes, pmrem, envRT = null, envS = -1e9, soft0, churn0;
const S = { free: ROAM, mode: 'load', eye: cam.position, cam: 0, stage: 0, clock: 0, best: 0, lever: 0, wind: { run: 0, hand: 0, last: 0, t: 0, off: false } }, pos = { s: 0, d: 0 }, foot = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, walk: 0 }, look = { x: 0, y: 0, t: 9 }, camYaw = { v: 0 }, convoy = [];      // S.free: hour, rain and order are up to whoever plays: always in the yard, and in the savannah when one has chosen it on the first page
resize();
S.weather = new Weather(); S.claps = []; Object.defineProperties(S, { cloud: { get: () => S.weather.cloud, set: (k) => S.weather.set(k) }, damp: { get: () => S.weather.wet, set: (k) => { S.weather.wet = k; } } }); const slow = new Eased();      // S.pour: it is to rain, and the weather then takes its course. S.cloud = 1 and S.damp = 1 make it so at once, for a black screen and for checks. claps: thunder that is to be heard now
let bolt = null;
const key = new Set(), I = { throttle: 0, brake: 0, steer: 0 };

function reset(i, from) {                                                    // everything back as it was at dawn, with the truck at section i. from: a day of 1991 that was kept: she carries on there
  if (OPEN) world.reset(); else { world.h.set(world.h0); world.soft.set(soft0); world.churn.set(churn0); world.tread.fill(0); ground.refresh(); } world.items.length = 0; S.weather.clear(); S.claps.length = 0; S.pour = false; if (PLAIN) { air?.reset(); S.fly = null; S.asked = S.play = 0; for (const t of [truck, ned, ...convoy.map((c) => c.t)]) { t.let = t.cake = 0; for (const W of t.wheel) W.cake = 0; } }
  world.trunks = world.trunks.filter((t) => !t.ned); jungle.timber.clear(); fx.clearGear(); dust?.clear(); splash?.wipe(); feel?.clear(); fx.lines.forEach((l) => { l.visible = false; });
  Object.assign(S, { stage: i, far: 0, score: {}, tries: {}, trace: [], lens: null, again: null, tree: null, task: null, ladders: 4, carry: null, job: null, own: null, next: '', poles: 6, held: 1, tried: null, roll: 0, said: new Set(), clock: 0, penalty: 0, practice: i > 0, auto: true, lights: 0, lesson: null, saved: false, crank: 0, sayT: 0, briefT: 0, chat: null, lever: 0, orbit: null }); $('pause').classList.remove('aside');
  const past = (id) => (ROAM && !(PLAIN && id === 'rescue')) || STAGES.findIndex((q) => q.id === id) < i; world.bridge.laid = past('bridge') ? 6 : 0; S.poles = past('bridge') ? 0 : 6; ground.setBridge(world.bridge.laid, S.poles);
  Object.assign(truck, { damage: 0, mended: true, dust: PLAIN ? 0.45 : ANDES ? 0.40 : 0, mud: OPEN ? 0.05 : 0.12 + 0.06 * i, fresh: 0, caked: 0, stalled: false, swamp: 0, rpm: 760, gear: 0, wantGear: 0, shiftT: 0, low: i > 0 && !truck.track, lock: i > 0 && !truck.track, dog: false, lineSet: null, wetIn: 0, steer: 0 }); truck.winch.heat = truck.winch.tension = truck.winch.power = 0;
  I.steer = 0; { const p = ANDES ? andes.place(andes.FROM) : { s: STAGES[i].at, d: 0 }; truck.place(p.s, p.d, p.yaw); } settle(truck, 150); world.locate(truck.p[0], truck.p[2], pos); model.setLadders(4); fx.ladders();
  standing.clear();
  // the Dutch truck lies on its right side across the track until somebody pulls it over
  Object.assign(ned, { mud: OPEN ? 0.10 : 0.75, dust: OPEN ? 0.80 : 0, fresh: 0, lineSet: null, mended: true }); layNed(); for (const c of convoy) if (c.t.moved) dress(c); column?.home();
  if (past('rescue') || from?.saved) park(); if (column) column.off = false; for (const c of convoy) c.lamp = false; const back = trials?.reset(from); album?.clear(); if (back) { truck.damage = from.damage; truck.place(back.s, back.d, back.yaw); settle(truck, 150); world.locate(truck.p[0], truck.p[2], pos); }
  litter?.clear(); thin?.clear(); climb?.reset(); right?.clear(); S.righted = 0;
  steps?.reset(); loose.clear(); nedModel.update(ned, 0.4); S.far = STAGES[i].at; envS = -1e9; weather(0, true); foot.yaw = 0; camYaw.v = heading(); look.x = look.y = 0; gun?.clear(); side?.clear(); rhino?.reset(); crew.reset(); nerves?.reset(); buddy?.reset(); people?.reset(); S.dug = null; pane.clear(truck.mud, dew()); pilot?.reset();
}
/** How wet the windscreen is at the start: dew in the early morning, or rain. */
const dew = () => Math.max(ROAM ? (PLAIN ? 0.35 : 1) * smooth(4.6, 5.6, S.hour) * smooth(8.4, 7.4, S.hour) : S.far < 60 ? 1 : 0, smooth(0.1, 0.4, S.day.rain));
/** One of the convoy's parked trucks, put (back) in its place. */
const dress = (c) => { const t = c.t; t.mended = true; t.place(c.s, c.d, c.yaw); settle(t, 200); t.still = true; t.awake = 0; t.moved = false; c.update(t, 0.4); };
const settle = (t, n) => { t.input.hand = 1; t.input.throttle = t.input.steer = 0; for (let k = 0; k < n; k++) t.step(H); t.v.fill(0); t.om.fill(0); };
const heading = () => Math.atan2(truck.R[2], truck.R[8]);
/** How far off the Dutch truck is, wherever she has been pulled or pushed to, and where along the road that is. */
const nedOff = () => Math.hypot(ned.p[0] - truck.p[0], ned.p[2] - truck.p[2]), nedAt = () => world.locate(ned.p[0], ned.p[2], {}).s, before = () => PLAIN || pos.s < nedAt() - 2;      // before: on the trail one comes to them from one side only
function park() {                                                             // back on its wheels, the Dutch truck pulls over to the left, where nobody stands
  if (ANDES) { const p = andes.place(andes.PASS + 21, 3.1); ned.place(p.s, p.d, p.yaw + 0.12); ned.lineSet = null; settle(ned, 200); ned.still = S.saved = true; solid(ned, { ned: 1 }); return; }      // in the Andes they are up at the pass already
  const d = 4.7 + ASIDE, s = [9, 17, 1].map((e) => ROUTE.rescue + e).find((q) => { const a = world.at(q, d), off = (x, z) => Math.hypot(a.x - x, a.z - z); return off(truck.p[0], truck.p[2]) > 5.6 && off(foot.x, foot.z) > 4; }) ?? ROUTE.rescue + 9, a = world.at(s, d);
  ned.place(s, d); ned.lineSet = null; settle(ned, 200); ned.still = S.saved = true; for (const e of [-1.4, 0, 1.4]) world.trunks.push({ x: a.x + a.tx * e, z: a.z + a.tz * e, r: 0.8, s, d, ned: 1, solid: 1, of: ned, e });
}

/** Something to run into, as long as a truck is. */
function solid(t, more) { for (const e of [-1.4, 0, 1.4]) { const x = t.p[0] + t.R[2] * e, z = t.p[2] + t.R[8] * e; world.trunks.push({ x, z, r: 0.8, s: x, d: -z, solid: 1, of: t, e, ...more }); } }

// ---------- weather ----------
/** The sky is brighter on the side of the sun, also when it is behind clouds. So the light from it leans that way, or everything upright gets the same light all round and looks flat. */
const LEAN = 0.75;
function weather(dt, now) {
  if (ROAM && (S.mode === 'drive' || S.mode === 'foot')) { if (!S.free) trials.sky(dt); else if (S.flow && !S.grab) S.hour = (S.hour + dt * PACE(S.hour) * (ANDES && S.hour > 7 && S.hour < 18.6 ? 0.22 : 1)) % 24; }      // in the Andes from nine in the morning to sunset in some ten minutes: as long as somebody needs who tries everything there once
  const W = S.weather, go = S.mode === 'pause' ? 0 : dt, here = ROAM ? null : dayAt(S.far); S.claps.push(...(ROAM ? W.step(go, S.pour, sunDir) : W.bolts.step(go, S.day?.rain || 0))); const D = S.day = ROAM ? storm(hourAt(S.hour, ANDES ? 2 : PLAIN ? 1 : 0), W) : slow.step(here, dt, now); world.wet = (here || D).wet; if (W.bolts.fresh) { W.bolts.fresh = false; bolt?.strike(cam.position, W.bolts); } bolt?.draw(W.bolts.light, D.d); if (PLAIN) soak(world, D.rain, clamp(D.I / 14, 0, 1), go, now);      // here: on the trail the ground is as wet as the place says, to the last bit; only what one sees and hears of the weather is eased
  const el = D.el * RAD, az = D.az * RAD; SUN.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); if (now || SUN.distanceTo(sunDir) > 0.0035 * SUN.y * SUN.y) sunDir.copy(SUN);      // the sun on the sky (SUN) runs evenly. The light follows in steps, so small that no shadow of a tree moves by more than the shadow map can show: moved in every picture its edges would tremble
  if (OPEN) ground.air(D, sunDir, S.cloud, dt); flash(D, W); sun.shadow.intensity = D.shade ?? smooth(CLOUD[0], CLOUD[1], D.I);
  sun.color.setRGB(...D.sun); sun.intensity = D.I * SUNLIT; sky.color.setRGB(...D.sky); sky.intensity = D.A * 2.5 * (ANDES ? lerp(1, 1.25 + 1.05 * smooth(48, 16, D.high) * smooth(12, 15, D.h), smooth(-6, 4, D.high)) : 1); if (ANDES) { const up = 0.88 * sun.intensity * Math.max(0, sunDir.y) / sky.intensity; sky.groundColor.setRGB(0.34 * (D.sky[0] + up * D.sun[0]), 0.28 * (D.sky[1] + up * D.sun[1]), 0.22 * (D.sky[2] + up * D.sun[2])); } else sky.groundColor.setRGB(0.30 * D.sky[0], 0.20 * D.sky[1], 0.12 * D.sky[2]);      // up: what bare ground in the sun throws back into the shade. In the thin air of the Andes that is more than the sky gives. And in the afternoon half the land lies in the shade there: an eye gets used to that, and a slope in it is blue and brown, not black
  { const k = LEAN * (ANDES ? 0.45 : 1) * (0.45 + 0.55 * (D.out ?? smooth(0.3, 2.5, D.I))) * (D.lean ?? 1); sky.position.set(sunDir.x * k, 1, sunDir.z * k); }
  scene.fog.color.setRGB(...D.fog); scene.fog.density = D.d; const U = ground.U; U.uWet.value = D.wet; U.uRain.value = D.rain; U.uFog.value.setRGB(...D.fog); U.uSun.value.copy(SUN); const u = ground.sky.material.uniforms; u.k.value.setRGB(...D.sky).multiplyScalar(D.A * 0.95); u.haze.value = D.haze; u.uBolt.value.set(...W.bolts.at, W.bolts.light); if (ROAM) { const e = D.dusk; u.uFront.value.set(...D.front); u.uShow.value.set(D.bow, D.veil, smooth(0.05, 0.9, D.cloud)); u.uDisc.value.setRGB(...D.disc); u.uGlow.value.setRGB(...D.sun).multiplyScalar(D.I * SUNLIT * (1 + 1.5 * smooth(0.45, 0.06, sunDir.y))); u.uStars.value = D.stars; u.uDusk.value.set(Math.sin(e.az * RAD), 0, -Math.cos(e.az * RAD)); u.uRed.value.setRGB(...e.red); }
  DIM.value = 0.22 + 0.78 * smooth(0.10, 0.46, D.A); fx.light.value.setRGB(...D.sky).multiplyScalar(D.A * 0.85).add(new THREE.Color(...D.sun).multiplyScalar(D.I * 0.10)); renderer.toneMappingExposure = D.ev * (ANDES ? 1 + 0.26 * smooth(48, 18, D.high) * smooth(-4, 6, D.high) * smooth(12, 15, D.h) : 1);
  if (ROAM && S.envL) { const k = 0.9 * shine(D) / S.envL; for (const q of [...shiny, ...(OPEN ? [] : [ground.mat, ground.soil, ground.clod.material, ground.river.material])]) q.envMapIntensity = k; }      // the reflections were taken at another hour: as bright as it is now
  const other = ROAM && S.envL ? shine(D) / S.envL : 1; if ((Math.abs(pos.s - envS) > 110 || other < 0.55 || other > 1.8) && (now || truck.speed < 6) && !W.bolts.light) capture();      // other: by how much the light has changed since, or the rear window would still mirror the morning at night
}
const shine = (D) => D.A + 0.05 * D.I;
const mirrors = () => [...shiny, ...(OPEN || !ground ? [] : [ground.mat, ground.river.material])]; let cold = true;      // cold: still loading. The trucks are there before the ground
function capture() { if (cold) return;                                        // what the paint, glass and puddles reflect: the forest round the truck, as it is here
  envS = pos.s; S.envL = shine(S.day); const a = world.at(pos.s + 4, 0), hide = [model.root, nedModel.root, fx.puff.mesh, fx.clod.mesh, fx.rain, ...(dust ? [dust.mesh, dust.bits.mesh] : []), ...convoy.map((c) => c.root)], was = hide.map((o) => o.visible); hide.forEach((o) => { o.visible = false; });
  const y = world.height(a.x, a.z) + 1.7; const eye = V(a.x, y, a.z); ground.update(pos.s, 0, eye, 160); jungle.around(eye, pos.s, 160); const e = pmrem.fromScene(scene, 0.02, 0.3, 3000, { size: 128, position: eye }); hide.forEach((o, i) => { o.visible = was[i]; });
  for (const m of mirrors()) { if (!m.envMap) m.needsUpdate = true; m.envMap = e.texture; m.envMapIntensity = 0.9; } envRT?.dispose(); envRT = e;
}
const shiny = [];

// ---------- the crew: what there is to do on foot ----------
/** What a key is called: its own name, or that of the button on the pad that does the same. */
const label = (k) => (S.pad ? padName(k, S.mode === 'foot') : S.who === 'deck' ? deckName(k, S.mode === 'foot') : k);
/** A line at the bottom. [T] in it is a key. */
const said = (t) => t.replace(/\[(.+?)\]/g, (_, k) => (S.who === 'deck' ? deckSays(k, S.mode === 'foot') : label(k))), say = (t, len = 5.5, big = false) => { $('say').textContent = said(t); $('say').classList.add('on'); S.sayT = len; S.big = big; };      // big: what has to be read, such as the welcome or the points. chat() waits for that
/** Small talk, such as the animals ahead or what has fallen off: it is said once nothing else stands there, within ten seconds or never. */
const chat = (t, len, left = 10) => { if (!mute()) S.chat = { t, len, left }; };
/** Somebody is righting her with her own winch: no small talk then, and nothing that wipes away the next step. */
const mute = () => !!(right?.live || right?.on);
const near = (x, z, r) => Math.hypot(foot.x - x, foot.z - z) < r, body = (t, x, y, z) => t.on(x, y, z);
const NOSE = 2.35;
function tension() { return truck.lineSet ? truck.winch.tension : 0; }
/** The Dutch truck lies across the track on its right side, its wheels towards whoever comes along. */
/** How far beside the road the Dutch lie: on the trail in the middle of it, in the savannah on the old track (they did roll over in 1991, climbing the bank of a river). */
const ASIDE = ROUTE.aside || 0;
function layNed() { const a = world.at(ROUTE.rescue + 2, 0.2 + ASIDE); ned.placeAt(a.x, a.z, a.yaw + Math.PI / 2, 0); ned.engineOn = false; ned.rpm = 0; ned.input.hand = 1; ned.still = false; ned.awake = 0; ned.layOver(); lain = [ned.p[0], ned.p[2], ned.up]; }
let lain = null;
/** Reached from behind, over the plain: nobody has touched them, one only has to drive round. */
const behindThem = () => PLAIN && !S.saved && lain && Math.hypot(ned.p[0] - lain[0], ned.p[2] - lain[1]) < 0.8 && Math.abs(ned.up - lain[2]) < 0.2 && !ned.eased(truck.p[0], truck.p[2]);
/** It has gone right over, on to its other side or its roof, or has been shoved about: from here no pull can right it. */
const astray = () => !S.saved && ned.up < 0.84 && Math.hypot(...ned.v) + Math.hypot(...ned.om) < 0.4 && !ned.eased(truck.p[0], truck.p[2]) && !behindThem();
/** Then the convoy's crew drags it back the way it lay, for a price, and you try again. */
function drag() {
  cut(() => { tidy(); if (S.task) S.task.pen += 30; layNed(); if (nedOff() < truck.S.clear + 1 || pos.s > ROUTE.rescue - 6) { truck.place(ROUTE.rescue - 13, ASIDE); settle(truck, 150); S.held = 1; camYaw.v = heading(); } say('Once more: [Q] for the cable, and pull steadily.', 6); }, 'They lie the wrong way round now. The convoy crew drags them back.', 'drive');
}
/** The cable goes on to the high edge of their roof. Returns whether it reaches. */
function hookNed() { const r = ned.high(); if (!truck.hook({ truck: ned, r }, 1)) { truck.unhook(); return false; } noise('clank', 0.9, ned.point(r)); return true; }
/** From closer than S.clear the cable only drags at them, or they come down on her bonnet: it says what to do about that. */
function close() {
  if (truck.S.light && !truck.wheel.some((W) => world.items.some((q) => Math.hypot(q.x - W.c[0], q.z - W.c[2]) < 1.3))) { say('She is too light for this and would only slide. Sand ladders under her wheels first ([B]).', 5); return true; }
  if (nedOff() > truck.S.clear) return false; say('Too close to pull her over. Back up a length first.', 4); return true;
}
function slack() { const L = truck.lineSet; if (tension() > 900 && L && (steps?.done === L || (S.near && S.near === L.target)) && Math.abs(truck.speed) < 0.5) { truck.winch.out = truck.lineLen() + 0.4; truck.winch.tension = 0; return true; } if (tension() > 900) {      // up one of the high steps, or with all of the cable in, where one has just been told so: he lets some out himself, and the brake holds her
    say('There is weight on the cable. Pay some out first ([G]).', 3); return false; } return true; }
function unhook() { truck.unhook(); fx.clearGear(); fx.lines.forEach((l) => { l.visible = false; }); S.tree = null; noise('clank', 0.6, truck.fairlead()); }
function hookTree(t, double) {
  const from = truck.fairlead(), e = fx.strop(t, from, double); if (Math.hypot(e.x - from[0], e.z - from[2]) * (double ? 2 : 1) > LINE - 0.6) { fx.clearGear(); say(double ? 'Not enough cable to double it back. Take it single.' : 'The cable does not reach that far.', 4); return false; }
  if (t.anchor) Object.assign(e, { hold: t.hold, was: [e.x, e.z] }); truck.hook(e, double ? 2 : 1); S.tree = t; if (S.carry === 'hook') S.carry = null; noise('clank', 0.9, [t.x, truck.p[1] + 0.8, t.z]); return true;
}
function actions() {
  if (right?.live) return right.actions({ in: getIn, nose: (t) => hookTree({ x: t.x, z: t.z, r: t.r, grip: t.y - world.height(t.x, t.z) }, false) });
  const a = [], T = truck, busy = S.job?.uses, L = T.track ? body(T, 0, 1.2, -2.95) : body(T, -1.35, 1.2, -1), nose = body(T, 0, 0.7, NOSE + 0.35), c = S.carry;
  if (!c) {
    for (const e of [1, -1]) { const p = body(T, e * (T.S.exit[0] - 0.05), 1, T.S.exit[1]); if (near(p[0], p[2], 1.15) && Math.abs(p[1] - 1 - foot.y) < 1.8) a.push(['E', 'Get in', getIn]); }
    if (near(nose[0], nose[2], 1.1) && !T.lineSet && busy !== 'hook') a.push(['E', 'Take the winch hook', () => { S.carry = 'hook'; noise('clank', 0.5); }]);
    if (T.lineSet && busy !== 'hook') { const p = T.anchor(); if (near(p[0], p[2], 2.0) || near(nose[0], nose[2], 1.1)) a.push(['E', 'Unhook the cable', () => { if (slack()) unhook(); }]); }
    if (busy !== 'ladders') world.items.forEach((q, i) => { if (near(q.x, q.z, 1.05)) a.push(['E', 'Pick up the sand ladder', () => { world.items.splice(i, 1); fx.ladders(); S.carry = 'ladder'; noise('ladder', 0.5); }]); });
    if (S.ladders && busy !== 'ladders' && near(L[0], L[2], 1.2)) a.push(['E', `Take a sand ladder (${S.ladders} on the rack)`, () => { S.ladders--; model.setLadders(S.ladders); S.carry = 'ladder'; noise('ladder', 0.7); }]);
    if (S.poles && near(ground.pileAt.x, ground.pileAt.z, 2.6)) a.push(['E', 'Take an armful of poles', () => { S.poles -= 2; ground.setBridge(world.bridge.laid, S.poles); S.carry = 'poles'; }]);
    for (const W of T.wheel) if (near(W.c[0], W.c[2], 1.35) && Math.abs(T.speed) < 0.2) { a.push(['F', T.track ? 'Dig the belt free' : 'Dig this wheel out', () => work('Digging', 4, () => world.dig(W.c[0] + T.R[2] * 0.3, W.c[2] + T.R[8] * 0.3, 0.95))]); break; }
  } else if (c === 'hook') {
    if (near(nose[0], nose[2], 1.1)) a.push(['E', 'Put the hook back', () => { S.carry = null; }]);
    if (!S.saved && Math.hypot(foot.x - ned.p[0], foot.z - ned.p[2]) < 2.9) a.push(astray() ? ['E', 'Have them dragged back the way they lay', drag] : ['E', 'Hook on to the high side of their cage', () => { if (behindThem()) return say('Not with her on this side: that would roll them on to their roof. Bring her round to where their wheels point.', 6); if (close()) return; S.carry = null; if (!hookNed()) say('Bring the truck closer. The cable does not reach.', 4); }]);
    let b = null, bd = 9; for (const t of world.near2) { if (t.solid || t.heap || t.r < 0.14) continue; const d = Math.hypot(foot.x - t.x, foot.z - t.z) - t.r; if (d < 1.1 && d < bd) { b = t; bd = d; } }
    if (ANDES && !b && !S.own && Math.hypot(foot.x - T.p[0], foot.z - T.p[2]) > 6 && !near(nose[0], nose[2], 1.1)) { const x = foot.x + 0.5 * Math.sin(foot.yaw), z = foot.z + 0.5 * Math.cos(foot.yaw), t = holds(x, z); if (t) a.push(['E', 'Drive the ground anchor in here', () => work('Driving in the anchor', 7, () => { if (hookTree(t, false)) say('That holds. Hold [T] beside her, or at the wheel, to winch in.', 5); })]); }
    if (b) a.push(['E', 'Strop this tree, single line', () => hookTree(b, false)], ['F', 'Double the line back through a block (twice the pull)', () => hookTree(b, true)]);
  } else if (c === 'ladder') {
    if (near(L[0], L[2], 1.2) && busy !== 'ladders') a.push(['E', 'Put it back on the rack', () => { S.carry = null; model.setLadders(++S.ladders); noise('ladder', 0.7); }]);
    else a.push(['E', 'Lay the sand ladder here', () => { const f = [Math.sin(foot.yaw), Math.cos(foot.yaw)]; world.items.push(world.lay({ x: foot.x + f[0] * 1.1, z: foot.z + f[1] * 1.1, fx: f[0], fz: f[1] }, T.track ? [] : T.wheel, T.S.R)); fx.ladders(); S.carry = null; noise('ladder', 0.9); }]);
  } else if (c === 'poles') {
    const b = world.bridge, q = world.locate(foot.x, foot.z, {}), end = b.s0 + (b.s1 - b.s0) * b.laid / 6;
    if (q.s > b.s0 - 3 && q.s > end - 3 && q.s < end + 2 && Math.abs(q.d) < 2.6) a.push(['E', 'Lash them across', () => { if (onLogs()) return say('Not with the truck on the logs.', 3); S.carry = null; work('Lashing the poles down', 6, () => { b.laid = Math.min(6, b.laid + 2); ground.setBridge(b.laid, S.poles); noise('lash', 0.9); say(b.laid === 6 ? 'That will hold. Dead straight, and slowly.' : `${b.laid / 2} of 3 done. The next load goes further out.`, 5); }); }]);
    if (near(ground.pileAt.x, ground.pileAt.z, 2.6)) a.push(['E', 'Put them down', () => { S.carry = null; S.poles += 2; ground.setBridge(world.bridge.laid, S.poles); }]);
  }
  const seen = new Set(); return a.filter((q) => !seen.has(q[0]) && seen.add(q[0]));
}
/** Your co-driver's work, which takes a while. uses: what he needs for it, the hook or the ladders; with everything else you can be busy yourself. */
function job(text, secs, done, uses) { S.job = { text, uses, t: secs, all: secs, done: () => { crew.end(); done(); }, at: [truck.p[0], truck.p[2]], up: truck.up }; }
/** Your own work, for which you stay where you are. */
function work(text, secs, done) { S.own = { text, done, t: secs, all: secs, at: [truck.p[0], truck.p[2]] }; }
/** What your co-driver can be sent to do. uses: what he needs for it. then, waits: how the screen puts it while something else comes first. */
const ORDERS = { KeyQ: { uses: 'hook', go: () => coDriver(), then: 'the cable', waits: 'The cable waits' }, KeyB: { uses: 'ladders', go: () => ladders(), then: 'the ladders', waits: 'The ladders wait' }, KeyJ: { uses: 'side', go: () => hang(), then: 'out on the side', waits: 'Your co-driver waits to climb out' }, ...(PLAIN && { KeyU: { uses: 'air', go: () => air.key(), then: 'the tyres', waits: 'The tyres wait' } }) };      // KeyU: the air in the tyres, 1991 only
/** Orders to the co-driver, from the wheel or from outside: Q is the cable, B the ladders, J out on her side. While one of them is being done another is kept in mind; the same key again, and it is forgotten. The texts fit both co-drivers. */
function order(code) {
  if (right?.live || right?.on) return code === 'KeyQ' ? right.home() : say('Not while she lies like that.', 3);
  if (S.mode === 'drive' && truck.up < 0.35 && !S.job && !truck.lineSet) return say(right?.can ? 'Not while she lies like that. Press [E], and right her yourselves with her own winch. Or hold [R] for the support crew.' : 'Not while she lies like that. Hold [R], and the support crew rights her.', 4); const j = S.job, o = ORDERS[code]; if (adrift() && !j) return say(truck.raft.sunk ? 'Nothing helps down here. Hold [R], and the support crew pulls her out.' : 'Nobody can stand out there. Her wheels have to find ground first.', 4); if (!j) { S.next = ''; return o.go(); }
  if (j.uses === o.uses) return j.again ? j.again() : say('On it.', 2); S.next = S.next === code ? '' : code; say(S.next ? `Got it. Then ${o.then}.` : 'Never mind, then.', 3);
}
/** How far she has moved since that work began. */
const strayed = (j) => Math.hypot(truck.p[0] - j.at[0], truck.p[2] - j.at[1]) > 2;
/** A door of the truck, 1 = the driver's: the latch, then the slam. A tank has a hatch. */
const slam = (side) => { if (truck.track) return noise('hatch', 0.8, body(truck, 0.40, 1.4, 0.7)); const at = body(truck, side * 0.85, 1.1, 0.1); noise('latch', 0.7, at); setTimeout(() => noise('door', 0.8, at), 650); };
function getIn() { S.mode = 'drive'; camYaw.v = heading(); look.x = look.y = 0; truck.input.hand = S.held = 1; slam(1); }
/** Too deep beside her to stand there. */
const adrift = () => { const r = truck.raft; return !!r && (r.afloat > 0 || r.sunk || truck.depth > 1.55); };
function getOut() { if (adrift()) return say('Too deep to get out here.', 3); if (Math.abs(truck.speed) > 0.4) return say('Stop first.', 2); if (over(0)) return say('Nothing to step on to out there. Get her off the logs first.', 4); const lies = right?.can, p = lies ? right.exit() : body(truck, truck.S.exit[0], 1, truck.S.exit[1]); S.mode = 'foot'; S.wind.run = 0; foot.x = p[0]; foot.z = p[2]; foot.y = world.height(p[0], p[2]); foot.yaw = lies ? p[3] : heading(); foot.pitch = -0.08; if (lies) right.out(); truck.input.throttle = truck.input.brake = 0; truck.input.hand = 1; slam(1); }
/** The co-driver's choice of tree: ahead, close to the line you want to go, and stout. Not the one that has just failed to move her, nor one with another right beside it: he has to get round it, nor one she would be pulled to through another tree: she would go over on it.
    Ahead is where the trail goes, unless she points somewhere else altogether: a cable to one side leaves her nose askew. If there is none, one to the side has to do. */
const inWay = (t) => { const x = truck.p[0], z = truck.p[2], dx = t.x - x, dz = t.z - z, L = Math.hypot(dx, dz); return world.trunks.some((q) => { const a = q === t ? 0 : ((q.x - x) * dx + (q.z - z) * dz) / L; return a > 1 && a < L - 3 && Math.abs((q.x - x) * dz - (q.z - z) * dx) / L < q.r + 1.2; }); };
/** How far she will lean over, in degrees, on the last metres to that tree: the ground under her left and right wheels. A tree high on the bank pulls her up there with one side: past 22 she goes over. */
const leans = (t) => {
  const x = truck.p[0], z = truck.p[2], L = Math.hypot(t.x - x, t.z - z), u = (t.x - x) / L, v = (t.z - z) / L, h = (a, b) => world.height(x + u * a + v * b, z + v * a - u * b); let m = 0;
  for (let a = Math.max(0, L - 11); a < L - 5; a += 1.2) m = Math.max(m, Math.abs(h(a + 1.4, 0.75) + h(a - 1.4, 0.75) - h(a + 1.4, -0.75) - h(a - 1.4, -0.75)) / 3); return Math.atan(m) * 57.3;
};
function bestTree() {
  const own = steps?.tree(truck); if (own && !(own === S.tried?.t && Math.abs(pos.s - S.tried.s) < 1)) return own;      // before a wall that is there for the cable
  const q = S.tried, bad = q && Math.abs(pos.s - q.s) < 1 && q.t, on = !ROAM && Math.abs(pos.d) < 10, to = ROAM && further(world, pos.s, pos.d, truck.R[2], -truck.R[8], 14), a0 = to && world.at(to.s, to.d), way = to ? Math.atan2(a0.x - truck.p[0], a0.z - truck.p[2]) : world.at(pos.s, 0).yaw, nose = heading(), along = (on || to) && Math.cos(way - nose) > 0.4 ? way : nose;      // to: in the yard, where the way she is on goes
  const pick = (ahead, wide, yaw = along) => { const sn = Math.sin(yaw), cs = Math.cos(yaw); let b = null, c0 = 1e9; for (const t of world.trunks) { if (t.solid || t.heap || t.r < 0.18 || (t.deep && Math.abs(pos.d) < 10)) continue; const dx = t.x - truck.p[0], dz = t.z - truck.p[2], f = [dx * cs - dz * sn, 0, dx * sn + dz * cs], L = Math.hypot(dx, dz) - 2.1; if (f[2] < ahead || L < 4 || L > LINE - 1.5 || Math.abs(f[0]) > f[2] * wide) continue;
    const c = Math.abs(L - 17) * 0.35 + Math.max(0, 8 - L) * 3 + Math.abs(f[0]) * 1.1 + (on ? Math.max(0, Math.abs(t.d) - 5.6) * 2 : 0) + (t.r < 0.25 ? 3 : 0) + (t === bad ? 40 : 0) + (leans(t) > 22 ? 40 : 0) + (world.trunks.some((q) => q !== t && Math.abs(q.x - t.x) < 4 && Math.hypot(q.x - t.x, q.z - t.z) < q.r + t.r + 1.2) ? 40 : 0) + (inWay(t) ? 40 : 0); if (c < c0) { c0 = c; b = t; } } return b; };
  const a = pick(7, 0.75); if (!a) return pick(3, 2.5) || pick(3, 2.5, nose); const b = inWay(a) && pick(7, 1.4); return b && !inWay(b) ? b : a;
}
/** Where no tree grows he drives the ground anchor in (1994: "into soil like rock"): ahead of her, where nothing stands between and she is not pulled over, rather in firm ground than in loose. hold: what it bears before it ploughs through the ground, N. */
const holds = (x, z) => { if (x < 3 || x > world.len - 3 || Math.abs(z) > 73) return null; const k = world.cell(x, -z); return world.rock[k] > 90 || world.white[k] > 90 || world.glass[k] > 60 ? null : { x, z, r: 0.05, grip: 0.22, anchor: 1, from: truck.fairlead(), hold: world.scree[k] > 115 ? 33000 : 46000 }; };
function buried() {
  const on_ = world.on(pos.s, pos.d, 3.2), nose = heading(), bad = S.tried?.t?.anchor && Math.abs(pos.s - S.tried.s) < 1 ? S.tried.t : null; let b = null, c0 = 24; for (const L of [21, 17, 24, 14, 11]) for (const e of [0, 9, -9, 20, -20, 35, -35, 55, -55]) {
    const a = nose + e * RAD, x = truck.p[0] + Math.sin(a) * L, z = truck.p[2] + Math.cos(a) * L, t = holds(x, z); if (!t) continue; const [fx_, fy, fz] = t.from, y = world.height(x, z); let over = 0, falls = 0, was = world.height(truck.p[0], truck.p[2]); for (let f = 0.12; f < 1.001; f += 0.08) { const g = world.height(lerp(fx_, x, f), lerp(fz, z, f)); over = Math.max(over, g - lerp(fy, y + 0.24, f)); falls = Math.max(falls, (was - g) / (0.08 * L)); was = g; }
    const there = on_ && y < truck.p[1] - 0.6 && world.on(x, -z, 14); if (falls > 0.36 || (there && there.v * andes.drop(there.u) > 2.2)) continue;      // down over the edge: nobody is pulled that way
    const c = Math.abs(e) * 0.16 + Math.abs(L - 21) * 0.25 + 16 * over + (t.hold < 4e4 ? 2 : 0) + (leans(t) > 22 ? 12 : 0) + (bad && Math.hypot(bad.x - x, bad.z - z) < 2 ? 9 : 0); if (c < c0) { c0 = c; b = t; } } return b;
}
function coDriver() {
  if (Math.abs(truck.speed) > 0.5) { if (truck.lineSet) S.fetch = 8; return say(truck.lineSet ? 'Stop, and your co-driver brings the cable in.' : 'Stop first.', 2.5); } S.fetch = 0;
  if (S.carry === 'hook') return say('You have the hook in your hand.', 3); if (onBridge()) return; if (truck.lineSet) { S.wind.run = 0; S.wind.off = true; if (slack()) job('Your co-driver is bringing the cable in', crew.start('stow', unhook), unhook, 'hook'); return; }
  if (!S.saved && nedOff() < 24 && before()) return behindThem() ? say('Not from this side: that would roll them on to their roof. Drive round to where their wheels point.', 6) : astray() ? drag() : close() || job('Your co-driver is taking the hook to the Dutch truck', crew.start('dutch', ned.high()), () => say(hookNed() ? 'Hooked on. Hold [T] and pull steadily.' : 'Closer. The cable does not reach.', 4), 'hook');
  if (steps?.atHeap(truck)) return say(PAST, 6); const t = bestTree() || (ANDES && buried()); if (!t) return say(ANDES ? 'Nowhere to drive the anchor in from here. Point her nose to where you want to go.' : 'Nothing to winch from here. Try a few metres further on.', 4);
  const L = Math.hypot(t.x - truck.p[0], t.z - truck.p[2]) - 2.6; job(t.anchor ? `Your co-driver is driving in the ground anchor, ${Math.round(L)} m ahead` : `Your co-driver is running the cable to a tree ${Math.round(L)} m ahead`, crew.start(t.anchor ? 'anchor' : 'cable', { t, double: L * 2 < LINE - 1.5 }), () => { S.tried = { t, s: pos.s }; if (hookTree(t, L * 2 < LINE - 1.5) || hookTree(t, false)) say('Cable is on. Hold [T] to winch in, or tap it twice.'); }, 'hook');
}
const onLogs = () => truck.wheel.some((W) => { const q = world.locate(W.c[0], W.c[2], {}); return q.s > world.bridge.s0 + 0.3 && q.s < world.bridge.s1 - 0.3; });
/** She stands on the bridge: beside her there is nothing for him to step on to. onBridge() says so as well. */
const over = (e = truck.S.berth) => { const b = world.span; return !!b && Math.abs(pos.s - b.s) < 3 && pos.d > b.s0 - e && pos.d < b.s1 + e && truck.p[1] > b.y0; };      // on the bare logs over the cut, and not under them
const spans = (e = truck.S.berth) => (pos.s > world.bridge.s0 - e && pos.s < world.bridge.s1 + e && Math.abs(pos.d) < 3) || over(e);
const onBridge = () => { const on = spans(); if (on) say(`No room to ${crew.perch ? 'climb down' : 'get out'} here. ${!spans(0) ? 'Move her away from the bridge first.' : world.bridge.laid < 6 || over() ? 'Get her off the logs first, or hold [R] for the crew.' : 'Drive off the bridge first.'}`, 4); return on; };
/** All ladders that lie about are back on the rack. */
function restock() { S.ladders = Math.min(4, S.ladders + world.items.length); world.items.length = 0; fx.ladders(); model.setLadders(S.ladders); }
const FETCH = 30;                                                             // m: how far he goes for them. Beyond that he would be away for minutes
const behind = () => world.items.some((q) => Math.hypot(q.x - truck.p[0], q.z - truck.p[2]) > FETCH), unbuilt = () => pos.s > 575 && pos.s < 596 && world.bridge.laid < 6;
function ladders() {
  if (Math.abs(truck.speed) > 0.5) return say('Stop first.', 2);
  if (world.bridge.laid < 6 && spans(0) && onBridge()) return;
  if (unbuilt()) return cut(() => { S.clock += 150; if (S.task) S.task.t += 150; world.bridge.laid = 6; S.poles = 0; if (S.carry === 'ladder') model.setLadders(++S.ladders); S.carry = null; ground.setBridge(6, 0); }, 'The convoy crew carries the poles. It takes them two and a half minutes.');
  if (behind()) return cut(() => { S.clock += 90; if (S.task) S.task.t += 90; restock(); }, 'The ladders are far behind. The support crew brings them up. It takes them a minute and a half.');
  if (onBridge()) return; if (world.items.length) { const had = [...world.items]; return job('Your co-driver is collecting the sand ladders', crew.start('collect'), () => { for (const q of had) { const i = world.items.indexOf(q); if (i >= 0) { world.items.splice(i, 1); S.ladders = Math.min(4, S.ladders + 1); } } fx.ladders(); model.setLadders(S.ladders); }, 'ladders'); }
  if (!S.ladders) return; if (steps?.atHeap(truck)) return say(PAST, 6); const wall = steps?.before(truck); if (wall?.q.bars && wall.f > -5) return say('Too high for the ladders, she would go over backwards. [Q] sends the cable to the tree above.', 5); air?.free();      // free: in the river the holes her wheels have dug come first
  job('Your co-driver is laying the sand ladders', crew.start('spread'), () => { for (const q of truck.beds()) { if (!S.ladders) break; world.items.push(q); S.ladders--; } fx.ladders(); model.setLadders(S.ladders); say(!truck.low && !truck.track ? 'Ladders are down. [L] for low range, then gently on to them.' : 'Ladders are down. Gently on to them.'); }, 'ladders');
}
/** Her tilt to the side, in degrees: left side up is +. */
const tilt = () => Math.asin(clamp(truck.R[3], -1, 1)) * 57.3, dug = () => !!S.dug && Math.hypot(truck.p[0] - S.dug[0], truck.p[2] - S.dug[1]) < 1.5;
/** Is he out there on the side that is the low one now? */
const wrong = () => crew.perch > 0 && tilt() * crew.flank < -6;
/** He climbs out on the wing and hangs over her high side, so that she goes over a little later; on level ground he takes his own. When she is stuck he swings in and out there and rocks her. The same key again, and he comes back in, or goes round to the other side if that is the high one now. */
function hang() {
  const T = truck, a = tilt(), up = crew.perch > 0 ? crew.flank : 0; if (T.track) return say('She weighs nearly eight tonnes. One person out there makes no difference.', 4);
  if (Math.abs(T.speed) > 0.5) return say('Stop first.', 2); if (T.up < 0.76) return say('Not now. She is too far over.', 3); if (onBridge()) return; if (crew.perch === 1 && !wrong()) { crew.comeIn(); return say('Your co-driver is climbing back in. One moment.', 3); }
  const e = Math.abs(a) > 3 ? Math.sign(a) : up || -1; job(`Your co-driver is climbing out on the ${e > 0 ? 'left' : 'right'}`, crew.start('mount', { e }), () => say(dug() ? 'Hold [W] now. That weight out there rocks her.' : Math.abs(a) > 6 ? 'That holds her down. Slowly now.' : ANDES ? 'Hanging on. Slowly, and mind the wall.' : 'Hanging on. Slowly, and mind the trees.', 5), 'side');
}
/** The picture goes black, fn changes things, and then it goes on: at the wheel or on foot, as before, or as `then` says. */
function cut(fn, text = '', then = S.mode) { S.mode = 'cut'; $('fade').textContent = text; $('fade').classList.add('on'); setTimeout(() => { S.sayT = 0; S.chat = null; fn(); setTimeout(() => { S.mode = then === 'cut' ? 'drive' : then; $('fade').classList.remove('on'); if (S.gone) pause(); }, text ? 1700 : 300); }, 550); }
/** Whatever is going on around her comes to an end: jobs, the cable, what you have in your hands, ladders that lie about. */
function tidy() { fx.clearGear(); if (S.carry === 'poles') { S.poles += 2; ground.setBridge(world.bridge.laid, S.poles); } S.job = S.own = S.dug = S.carry = null; S.next = ''; right?.clear(); if (truck.lineSet) { unhook(); say('', 0); } crew.reset(); S.ladders = 4; restock(); }
/** What has to be crossed: where she is set down for another try, where it begins and ends, and the hint that is given again. */
const AGAIN = { bog: [336, ROUTE.bog[0], ROUTE.bog[1], 360], bridge: [572, ROUTE.bridge - 9, ROUTE.bridge + 9, 578], river: [858, ROUTE.river - 20, ROUTE.river + 20] };
/** She has failed there twice and stands where she was set down: from here the crew takes her across, if you would rather go on. */
const enough = () => (!S.lesson && S.again && S.tries[S.again] > 1 && !(S.again in S.score) && Math.abs(pos.s - AGAIN[S.again][0]) < 8 ? S.again : null);
/** The convoy's support truck puts you back on the track, for a price. Whoever has failed the bog, the bridge or the river is set down in front of it and tries again (she used to be put down behind it). */
/** No truck of the convoy stands or drives within some metres of that place. */
const alone = (s, d) => convoy.every((c) => Math.hypot(c.t.p[0] - s, c.t.p[2] + d) > 9) && Math.hypot(ned.p[0] - s, ned.p[2] + d) > 6;
/** She stands somewhere else: s, d and which way she looks (0: along the map). */
function put({ s, d, yaw }) { Object.assign(truck, { stalled: false, gear: 0, shiftT: 0, steer: 0, swamp: 0, wetIn: 0 }); truck.rpm = 760; truck.place(s, d, yaw); settle(truck, 150); world.locate(truck.p[0], truck.p[2], pos); S.held = 1; S.fly = null; camYaw.v = heading(); look.x = look.y = 0; S.snap = 1; }
function recover(edge = false) {      // edge: she has left the area of the free roam. Then they only turn her round, and it costs nothing
  const q = trials?.again(edge); if (q) return cut(() => { tidy(); if (S.lesson) S.lesson.saved = true; put(q.go()); for (const c of convoy) c.t.extra = null; }, q.text, 'drive');
  const lap = race?.lap; const lies = (s) => (ROAM ? null : Object.keys(AGAIN).find((id) => s > AGAIN[id][1] && s < AGAIN[id][2] && !(id in S.score))), soon = lies(pos.s + truck.speed * 0.55), over = !soon && enough();
  cut(() => {
    const failed = lies(pos.s); tidy(); if (S.lesson) S.lesson.saved = true; if (!edge) { if (S.task) S.task.pen += over ? 1e3 : 30; else S.penalty += 10; } if (edge) trials?.bar.up(); let s = clamp(pos.s, ROAM ? 30 : 4, Math.min(ROUTE.finish - 8, world.len - 30));      // she may have rolled on until the picture was black
    if (!ROAM) for (const [, a, b] of Object.values(AGAIN)) if (s > a && s < b) s = b + 3;      // rolled back into one that is behind her
    if (over) { s = AGAIN[over][2] + 3; S.again = null; } else if (failed) { const [at, , , hint] = AGAIN[failed]; s = at; S.again = failed; S.tries[failed] = (S.tries[failed] || 0) + 1; S.said.delete(failed); S.said.delete(hint); if (S.tries[failed] > 1 && !S.lesson) say('Try again. Or hold [R] right here, and the crew takes you across. That leaves you 10 points for it.', 10); }
    if (astray() && nedOff() < 30) layNed(); { const a = world.at(s, 0); if (!S.saved && Math.hypot(a.x - ned.p[0], a.z - ned.p[2]) < 8) s = nedAt() - 14; }
    Object.assign(truck, { stalled: false, gear: 0, shiftT: 0, steer: 0, swamp: 0, wetIn: 0 }); truck.rpm = 760; S.fly = null; if (ROAM) { const i = S.trace.findLastIndex((q) => Math.hypot(q.s - pos.s, q.d - pos.d) > 9 && (!PLAIN || (safe(world, q.s, q.d) && alone(q.s, q.d)))), q = S.trace[i] || home(world, pos.s, pos.d, PLAIN ? alone : undefined); S.trace.length = i + 1; truck.place(q.s, q.d, q.yaw + (edge && i >= 0 && !(ANDES && Math.abs(pos.d) > 76) ? Math.PI : 0)); } else truck.place(s, 0); settle(truck, 150); for (const c of convoy) c.t.extra = null; S.held = 1; camYaw.v = heading(); trials?.fetched();      // the trace ends there now: if that was no good either, the next time further back
  }, edge && ANDES && Math.abs(pos.d) > 76 ? 'The support crew brings her back up to the road.' : edge ? `The support crew turns you round.${lap ? ' That ends the lap: the clock starts again at the line.' : ''}` : soon ? 'The support crew pulls you out. Try it again.' : over ? 'The support crew takes you across.' : ROAM ? `The support crew takes you back to where you came from.${lap ? ' That ends the lap: the clock starts again at the line.' : ''}` : 'The support crew sets you back on the track.', 'drive');
}

// ---------- driving ----------
/** The winch switch: in (1), out (-1) or nothing. It works while T or G is held. Two quick taps, or holding on for a second, and it keeps running until the next press. */
function winding(dt, brake) {
  const W = S.wind, T = truck, was = W.run, can = T.lineSet && (S.mode === 'drive' || (S.mode === 'foot' && (T.lineSet.own || near(T.p[0], T.p[2], 7))));
  const hand = !can ? 0 : key.has('KeyT') ? 1 : key.has('KeyG') ? -1 : 0; W.t += dt; if (!hand) W.off = false;
  if (hand && hand !== W.hand) { const twice = !W.run && hand === W.last && W.t < 0.4; W.off = hand === W.run; W.last = W.off ? 0 : hand; W.run = twice ? hand : 0; W.t = 0; }
  else if (hand && !W.off && W.t > 1) W.run = hand;
  if (W.run && (!can || brake || (W.run > 0 ? T.lineLen() < 1.5 : T.winch.out > LINE - 0.1))) { W.run = 0; W.off = true; }      // let go: on the brake, too far away, or no more cable to move
  if (W.run && !was) say(W.run > 0 ? 'Winch running. Tap [T] to stop.' : 'Paying out. Tap [G] to stop.', 3.5); W.hand = hand; const pull = W.run || (W.off ? 0 : hand), lean = Math.abs(T.rollDeg);
  if (pull > 0 && !T.lineSet.own && lean > (world.steps?.some((q) => q.bars && q.t && q.t === S.tree) ? 40 : 26) && lean > W.lean + 2 * dt && T.up > 0.4 && S.warned !== T.lineSet) { S.warned = T.lineSet; say(`Stop the winch, she is going over! Pay out a little, or ${ANDES ? 'set the anchor somewhere else' : 'take another tree'}.`, 5); } W.lean = lean; return pull;
}
function drive(dt) {
  const T = truck, i = T.input, p = pad(), on = S.mode === 'drive', K = (...c) => on && c.some((q) => key.has(q)); let up = K('KeyW', 'ArrowUp', 'Gas') ? 1 : 0, dn = K('KeyS', 'ArrowDown', 'Brake') ? 1 : 0, st = (K('KeyA', 'ArrowLeft') ? 1 : 0) - (K('KeyD', 'ArrowRight') ? 1 : 0), an = false;
  if (p && on) { const r = p.buttons[7]?.value || 0, l = p.buttons[6]?.value || 0, x = p.axes[0]; if (r > 0.12 && !up) { up = r; an = true; } if (l > 0.12 && !dn) { dn = l; an = true; } if (Math.abs(x) > 0.1 && !st) st = -Math.sign(x) * ((Math.abs(x) - 0.1) / 0.9) ** 1.4; }      // a pad that lies there with a worn stick or trigger does not take her away from the keys
  const back = T.gear < 0 || (T.wantGear < 0 && T.shiftT > 0), go = back ? dn : up, stop = back ? up : dn, lift = K('ShiftLeft', 'ShiftRight') ? 0.38 : 1, slow = DECK && !K('Gas', 'Brake') && I.throttle > 0.3;      // slow: the stick of a Steam Deck that sends keys. It is all or nothing, so she takes her time over the second half
  I.throttle = an ? go : go ? Math.min(lift, Math.max(I.throttle, 0.22) + dt * (slow ? 0.08 : 0.75)) : Math.max(0, I.throttle - dt * 3.5); I.brake = an ? stop : stop ? Math.min(1, I.brake + dt * 2.6) : Math.max(0, I.brake - dt * 6);
  I.steer = an || Math.abs(st) % 1 ? st : st ? clamp(I.steer + st * dt * (Math.sign(I.steer) === st ? 1.5 : 3.2), -1, 1) : I.steer - clamp(I.steer, -dt * 2.4, dt * 2.4);
  if (stop || T.stalled || !on || K('Space')) S.lever = 0; i.lever = S.lever; i.throttle = I.throttle; i.brake = I.brake; i.steer = hands(I.steer, T, dt);
  const pull = (T.winch.power = winding(dt, dn || K('Space'))) > 0; if (S.fetch > 0) { S.fetch -= dt; if (!T.lineSet) S.fetch = 0; else if (Math.abs(T.speed) < 0.35 && !S.job && on) { S.fetch = 0; coDriver(); } }      // fetch: Q was pressed while she still rolled
  if (T.lineSet && !pull && go && Math.abs(T.speed) < 0.7 && !S.job && T.toBody([T.anchor()[0] - T.p[0], 0, T.anchor()[2] - T.p[2]])[2] < 0) { if ((S.tug = (S.tug || 0) + dt) > 1.8) { S.tug = -9; say('The cable still holds her. Off the gas, and [Q] brings it in.', 4); } } else if (S.tug > 0) S.tug = 0;
  // with no pedal pressed the driver holds it on the brake at a standstill, stays on it if she slips, and catches her when she rolls the wrong way
  const idle = !go && !stop && !S.lever && (Math.abs(T.speed) < 0.35 || S.held > 0.25 || T.speed < 0 !== back || S.job?.uses === 'hook') && (!T.lineSet || !pull || T.lineSet.target.truck); S.held = idle ? S.held + dt : 0; i.hand = !on || K('Space') || S.held > 0.25 ? 1 : 0; i.hold = on && S.held > 0.25 ? 1 : 0;      // hold: his foot, on all four wheels. The hand brake alone only has the rear ones, unless the diff is locked
  if (T.stalled) { const wet = T.depth > 1.5 || T.swamp > 0.45 || T.raft?.on > 0.6; if (go && !wet) { S.crank += dt; if (S.crank > 1.1) { T.stalled = false; T.rpm = 700; S.crank = 0; } } else S.crank = 0; }
  if (S.mode === 'finish' || S.mode === 'end') {                              // nobody steers her now: along the road, no faster than she came, and to a stop just behind the line. In a hurry she needs more of the road for that
    const v = T.speed, past = PLAIN ? trials.beyond(pos.s, pos.d)[0] : pos.s - ROUTE.finish, a = PLAIN ? trials.place(past + 6 + 0.4 * Math.max(0, v)) : world.at(Math.min(pos.s + 6 + 0.4 * Math.max(0, v), world.len - 0.5), 0), f = T.toBody([a.x - T.p[0], 0, a.z - T.p[2]]), left = 8.5 - past, want = Math.min(S.pace, Math.sqrt(Math.max(0, 2 * 2.4 * left)));
    i.steer = clamp(Math.atan2(2 * T.S.wheelbase * f[0], f[0] ** 2 + f[2] ** 2) / T.S.steer, -1, 1); i.throttle = clamp((want - v) * 0.5, 0, 0.6); i.brake = clamp((v - want) * 0.5, 0, left > -20 ? 0.6 : 1); i.hand = (left < 0.3 && v < 2) || (want < 0.3 && v < 0.3) ? 1 : 0; if (T.gear < 1 && !(T.shiftT > 0) && !i.hand) T.shift(T.low ? 2 : 1); S.held = 0;
  }
  if (!on) return;
  // the driver's left foot and left hand
  const r = T.rpm, first = T.low && !S.lever ? 2 : 1, R = thin ? revs(T.S) : T.S.revs, high = T.S.gears, lug = S.lever ? Math.min(R.down, 0.8 * leverRpm(S.lever, T.S)) : R.down, still = Math.abs(T.speed) < 0.5; if (T.shiftT > 0) return;
  if (dn && !up && still && T.gear >= 0 && I.brake > 0.25 && !pull) { S.rev = (S.rev || 0) + dt; if (S.rev > 0.35) T.shift(-1); } else S.rev = 0;
  if ((up || S.lever) && !dn && T.gear < 1 && T.speed > -0.5) T.shift(first);
  // changing down on the brakes: straight into the gear that fits, not one after the other
  // The automatic goes by the revs. Stuck in the mud with her wheels spinning she stays in the gear she is in; but where the next one would pull at the speed she really has, he lets her hang on the limiter for a moment, for the noise and the mud, and takes it. That was a whole launch in first
  const loose = T.wheelSlip > 1.1, q = (T.low ? T.S.low : T.S.high) * T.S.axle, rim = T.S.tracks?.r || T.S.R, F = T.tq * T.ratio() * T.S.eff / rim; S.bang = r > R.up ? (S.bang || 0) + dt : 0;
  // load: what holds her back, up a hill or in the mud: the push she has, less what makes her faster. Uphill the next gear has to be able to hold that, at the speed that is left after the change, or she would only change back again. And if this one cannot hold it any more, he takes the one below, in low range the first as well
  const M = T.S.mass + 2 * T.S.axleMass, a = clamp((T.speed - (S.v0 ?? T.speed)) / Math.max(dt, 1e-3), -12, 12); S.load = (S.load || 0) + (F - M * a - (S.load || 0)) * (1 - Math.exp(-dt / 0.4)); S.v0 = T.speed; S.since = (S.since ?? 9) + dt;
  if (S.auto && T.gear > 0) {
    const more = T.gear < high.length, pulls = !loose || (more && Math.abs(T.speed) / rim * high[T.gear] * q * 9.55 > (R.pulls?.[+(T.gear > first)] || R.down * 1.2) && (S.bang > (T.gear === first ? 0.55 : 0.2))), holds = more && T.push(T.gear + 1, Math.max(0, Math.abs(T.speed) - (T.S.hot ? 0 : Math.max(0, S.load) / M * T.S.change))) * clamp(I.throttle ** 0.85, 0.3, 1) > 1.12 * S.load;
    S.weak = T.gear > 1 && I.throttle > 0.6 && r < (R.tired || 0) && !S.lever && S.load > T.push(T.gear) * 0.97 ? (S.weak || 0) + dt : 0; const tired = S.weak > (T.S.hot ? 0 : 0.3);
    if (r > lerp(R.easy, R.up, I.throttle) && more && I.throttle > (S.lever ? 0.99 : 0.2) && pulls && holds) { S.lever = 0; S.since = 0; T.shift(T.gear + 1); }
    else if (((r < lug && !(S.since < 1.5 && T.speed > 3 && I.brake < 0.1)) && T.gear > first || tired) && !loose) {      // since: she has only just changed up, and is still picking up speed
      let g = T.gear - 1; if (I.brake > 0.2) while (g > first && r * high[g - 1] / high[T.gear - 1] < R.lug) g--; if (tired) while (g > 1 && T.push(g) < 1.15 * S.load && Math.abs(T.speed) / rim * high[g - 2] * q * 9.55 < R.up) g--; S.weak = 0; T.shift(g); }
    else if (r < R.low && T.gear === 2 && I.throttle > 0.8 && T.low && T.speed < 0.6 && T.lineSet) T.shift(1);
  }
}
/** Crawl, as on the pump bench: plus and minus move a throttle that stays where you leave it, 1 % at a time up to 20 %, then 5 %. The first touch takes the speed the engine has now. */
function nudge(dir) {
  const T = truck, soon = T.shiftT > 0 && T.wantGear > 0, rpm = soon ? Math.abs(T.speed) / (T.S.tracks?.r || T.S.R) * T.S.gears[T.wantGear - 1] * (T.low ? T.S.low : T.S.high) * T.S.axle * 9.55 : T.rpm;      // while she changes gear, what the engine will turn at in the next one
  const now = T.gear > 0 || soon ? clamp((rpm - T.S.revs.idle) / T.S.revs.span, 0, 1) : 0, l = S.lever, step = (dir > 0 ? l < 0.199 : l <= 0.201) ? 0.01 : 0.05; if (T.stalled) return;
  S.lever = clamp(Math.round((l ? l + dir * step : now > 0.02 ? now : dir > 0 ? 0.01 : 0) * 100) / 100, 0, 1); say(S.lever ? `Crawl throttle ${Math.round(S.lever * 100)} %. [S] or [Space] lets it go.` : 'Crawl throttle closed.', 2.5);
}
function tap(code) {                                                          // keys that act once
  const T = truck, d = S.mode === 'drive'; if ((d || S.mode === 'foot') && trials?.order(code)) return;
  if (S.mode === 'foot') { const q = actions().find((a) => a[0] === KEYS[code]); if (q && !S.own) return q[2](); if (ORDERS[code]) return order(code); }
  if (d) {
    if (code === 'KeyE') getOut(); if (ORDERS[code]) order(code);
    if (code === 'KeyF' && T.gun) gun.want = 0.12;
    if (T.track && (code === 'KeyL' || code === 'KeyK')) say(code === 'KeyL' ? 'No low range on a tank. She has seven gears instead.' : 'Nothing to lock: both belts always pull.', 3);
    else if (code === 'KeyL') { if (Math.abs(T.speed) < 1.6) { T.low = !T.low; T.shift(0); } else say('Slow down to change range.', 2); }
    else if (code === 'KeyK') T.lock = !T.lock;
    if (code === 'Period') { S.auto = false; T.shift(Math.min(T.S.gears.length, T.gear + 1)); } if (code === 'Comma') { S.auto = false; T.shift(Math.max(-1, T.gear - 1)); } if (code === 'KeyX') S.auto = !S.auto;
  }
  if (code === 'KeyN' && !S.lesson) pilot?.toggle();
  if (code === 'KeyC' && d) { S.cam = (S.cam + 1) % 4; look.x = look.y = 0; } if (code === 'KeyV' && d) pane.wash(); if (code === 'KeyH') S.lights = (S.lights + 1) % 3; if (code === 'KeyM') { S.mute = !S.mute; level(); }
  if (code === 'Tab') { const off = $('hud').classList.toggle('bare'); store('ct-bare', off ? 1 : ''); } if (code === 'KeyN' && S.lesson) teach(S.lesson.i + 1);
  if (code === 'KeyP' || code === 'Escape') pause();
}

// ---------- the gun ----------
const fire = { held: false };
/** Where the eyes are, there the gun goes: in the chase view the way you look, from a hatch the spot in the middle of the picture. While somebody is outside, or nobody is looking, it points ahead. */
function gunner(dt) {
  if (!truck.gun) return; const T = truck, on = S.mode === 'drive', out = !!S.job || crew.seat < 1; let want = [0, 0.02];
  if (S.mode === 'foot') want = null; else if (on && S.cam === 0) { const a = camYaw.v + look.x, u = 0.02 - look.y; want = gun.towards([T.p[0] + 400 * Math.sin(a) * Math.cos(u), T.p[1] + 400 * Math.sin(u), T.p[2] + 400 * Math.cos(a) * Math.cos(u)]); }
  else if (on && S.cam < 3) { const e = cam.matrixWorld.elements, p = cam.position; want = gun.towards(gun.look({ p: [p.x, p.y, p.z], d: [-e[8], -e[9], -e[10]] }).at); }
  gun.update(dt, { want, pull: on && (key.has('KeyF') || fire.held), out }); if (gun.quiet < 1.5) look.t = Math.min(look.t, 1);      // while she fires the view does not swing back by itself
}

// ---------- on foot ----------
function walk(dt) {
  let f = (key.has('KeyW') || key.has('ArrowUp') ? 1 : 0) - (key.has('KeyS') || key.has('ArrowDown') ? 1 : 0), r = (key.has('KeyD') || key.has('ArrowRight') ? 1 : 0) - (key.has('KeyA') || key.has('ArrowLeft') ? 1 : 0), go = f || r ? 1 : 0; const p = pad(), a = p ? Math.hypot(p.axes[0], p.axes[1]) : 0; if (!go && a > 0.24) { f = -p.axes[1]; r = p.axes[0]; go = Math.min(1, (a - 0.24) / 0.66); }      // the stick: as fast as it is pushed. A worn one rests at 0.2
  if (S.who === 'deck' && r && Number.isInteger(r)) { foot.yaw -= r * 2.1 * dt; r = 0; go = f ? 1 : 0; }      // no second stick to turn with: this one walks and turns
  const l = Math.hypot(f, r) || 1, q = world.ground(foot.x, foot.z, foot.y + 0.3, {}), deep = Math.max(0, world.waterY(foot.x, foot.z) - foot.y);
  const sp = (S.own ? 0 : go) * (key.has('ShiftLeft') || key.has('Gas') ? 4.4 : 2.5) * (S.carry && S.carry !== 'hook' ? 0.72 : 1) * lerp(1, 0.5, clamp(q.soft * 3, 0, 1)) * lerp(1, 0.4, clamp(deep, 0, 1)), sn = Math.sin(foot.yaw), cs = Math.cos(foot.yaw);
  let x = foot.x + (sn * f - cs * r) / l * sp * dt, z = foot.z + (cs * f + sn * r) / l * sp * dt;
  if (PLAIN) { const [deep, ns, nd] = thicket(x, -z), e = deep - 4.5; if (e > 0) { const dx = x - foot.x, dz = z - foot.z, k = Math.min(1, e / 2), into = Math.max(0, nd * dz - ns * dx) * k; x = foot.x + (dx + ns * into) * (1 - 0.6 * k); z = foot.z + (dz - nd * into) * (1 - 0.6 * k); } } if (rhino) [x, z] = rhino.w.steps(foot, x, z, dt);      // between the bushes one walks freely as far as the rhino allows it; where she is not, the last thorns make one slower and slower, and two metres inside there is no getting any further. The way back is free
  for (const t of world.near2) { const dx = x - t.x, dz = z - t.z, d = Math.hypot(dx, dz), m = t.r + 0.28; if (d < m && d > 1e-3) { x = t.x + dx / d * m; z = t.z + dz / d * m; } } if (world.give) [x, z] = world.give.keep(x, z);
  for (const t of [truck, ...truck.others]) {                                  // round the trucks, whichever way up they are: out through the nearest side that stands upright
    if (Math.abs(t.p[0] - x) > 6 || Math.abs(t.p[2] - z) > 6) continue; const q = inside(t.S, t.toBody([x - t.p[0], foot.y + 0.9 - t.p[1], z - t.p[2]]), 0.28); if (!q) continue;
    let e = 9, u = 0, v = 0; q.forEach((far, i) => { const s = i & 1 ? -1 : 1, a = s * t.R[i >> 1], b = s * t.R[6 + (i >> 1)], l = Math.hypot(a, b); if (l > 0.6 && far < e) { e = far; u = a / l; v = b / l; } }); if (e < 9) { x += u * e; z += v * e; }
  }
  for (const m of outside()) { const d = Math.hypot(x - m.x, z - m.z), T = truck, s = Math.sign((x - T.p[0]) * T.R[0] + (z - T.p[2]) * T.R[6]) * (0.55 - d) * 0.5; if (d < 0.55) { x += T.R[0] * s; z += T.R[6] * s; } }      // round your co-driver, on the side away from the truck
  if (S.carry === 'hook') { const a = truck.fairlead(), d = Math.hypot(x - a[0], z - a[2]); if (d > LINE - 1) { x = foot.x; z = foot.z; } } if (S.carry === 'block' && !right.reach(x, z)) { x = foot.x; z = foot.z; }
  const g = (X, Z) => { const o = world.locate(X, Z, {}), b = world.bridge; let y = world.ground(X, Z, foot.y + 0.35, {}).h; if (o.s > b.s0 && o.s < b.s1 && Math.abs(o.d) < 1.6) y = Math.max(y, lerp(b.y0, b.y1, (o.s - b.s0) / (b.s1 - b.s0)) + b.r + 0.05); if (ROAM) { const t = world.deck(o.s, o.d, 1); if (t < foot.y + 0.6) y = Math.max(y, t); } return y; }, y = g(x, z), step = Math.hypot(x - foot.x, z - foot.z), wet = world.waterY(x, z) - y;
  if (y - foot.y < 0.42 + step * 1.6 && world.locate(x, z, {}).s > 1 && !(PLAIN && wet > 1.3 && wet > deep)) { foot.x = x; foot.z = z; } const gy = g(foot.x, foot.z); foot.y = gy > foot.y ? lerp(foot.y, gy, 1 - Math.exp(-dt * 14)) : Math.max(gy, foot.y - 6 * dt);
  const w0 = foot.walk; foot.walk += step; if (Math.floor(foot.walk / 0.78) !== Math.floor(w0 / 0.78)) deep > 0.12 ? noise('wadestep', clamp(deep * 1.6, 0.3, 1), null, { g: 1 }) : noise('step', 0.8, null, { g: 1, mud: clamp(q.soft * 8, 0, 1) * (1 - (q.sand || 0)), wet: world.wet }); S.wade = deep;
}

// ---------- cameras ----------
function camera(dt) {
  const p = V(...truck.p), y = world.height.bind(world); look.t += dt; let fov = 50; const mode = S.mode === 'pause' ? S.back : S.mode;
  if (S.mode === 'pause' && mode === 'drive') {                               // paused: the picture stays as it was until you turn it, then the camera goes round her
    const o = S.orbit; if (!o) return; const tgt = p.clone().add(V(0, 0.45, 0)), q = V(); for (let D = o.D; ; D -= 0.3) { q.set(Math.sin(o.a) * Math.cos(o.up), Math.sin(o.up), Math.cos(o.a) * Math.cos(o.up)).multiplyScalar(D).add(tgt); if (D < 3.4 || !world.near2.some((t) => !t.low && Math.hypot(t.x - q.x, t.z - q.z) < t.r + 0.3)) break; }
    q.y = Math.max(q.y, Math.max(y(q.x, q.z), world.waterY(q.x, q.z)) + 0.3); cam.position.lerp(q, 1 - Math.exp(-dt * 10)); o.rest = cam.position.distanceTo(q) < 0.004; cam.lookAt(tgt); fov = 46;
  } else if (S.mode === 'finish' || S.mode === 'end') {                       // over the line: from low beside the road, a little ahead of her, with the banner behind. With the sheet: she rolls away into the camp
    const over = S.mode === 'end', a = PLAIN ? trials.place(over ? Math.max(-1.5, trials.beyond(pos.s, pos.d)[0] - 14) : 9, over ? 3 : 3.3) : world.at(over ? Math.max(ROUTE.finish - 1.5, pos.s - 14) : ROUTE.finish + 9, over ? 3 : 3.3); cam.position.set(a.x, y(a.x, a.z) + (over ? 1.5 : 0.75), a.z); cam.lookAt(p.clone().add(V(0, 0.35, 0)).addScaledVector(V(Math.cos(heading()), 0, -Math.sin(heading())), over && innerWidth > 800 ? 1.6 : 0)); fov = 52;
  } else if (mode === 'foot') { cam.position.set(foot.x, foot.y + 1.68 + Math.sin(foot.walk * 8.05) * 0.018, foot.z); cam.rotation.set(foot.pitch, foot.yaw + Math.PI, 0, 'YXZ'); fov = 64; } else if (S.mode === 'menu') {
    const a = S.menuT = (S.menuT || 0.5) + dt * 0.03, h = heading() + 0.55 + Math.sin(a) * 0.5; const two = crew.pair, D = two ? 7.7 : 6.8, q = p.clone().add(V(Math.sin(h) * D, 0, Math.cos(h) * D)); q.y = Math.max(y(q.x, q.z) + 0.75, p.y + 0.05); cam.position.copy(q); cam.lookAt(p.clone().add(V(0, 0.32, 0)).addScaledVector(V(Math.cos(h), 0, -Math.sin(h)), innerWidth > 800 ? (two ? -0.95 : -1.45) : two ? 0.6 : 0)); fov = 40;      // two: room for the two of the crew behind her rear wheel
  } else if (S.cam === 1 || S.cam === 2) {
    const v = viewOf(truck.S)[S.cam === 1 ? 'bonnet' : 'cab']; if (truck.gun && S.cam === 2) { [v[0], v[1], v[2]] = model.spun(v); } const o = truck.point(v); cam.position.set(o[0], o[1], o[2]); if (look.t > 3 && Math.abs(truck.speed) > 1) { look.x *= 1 - dt * 1.5; look.y *= 1 - dt * 1.5; }
    cam.quaternion.set(...truck.q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(look.y - (S.cam === 1 ? 0.06 : 0.05), look.x + Math.PI, 0, 'YXZ'))); fov = S.cam === 1 ? 62 : 68;
  } else if (S.cam === 3) {
    if (ROAM && (!S.lens || Math.hypot(S.lens.s - pos.s, S.lens.d - pos.d) > 24)) S.lens = lens(world, pos.s, pos.d, Math.sin(heading() - world.at(pos.s, 0).yaw + Math.PI / 2), Math.sin(heading() - world.at(pos.s, 0).yaw)) || { s: pos.s + 8, d: pos.d + 5, up: 2 };
    const k = Math.round((pos.s + 6) / 26), q = ROAM ? S.lens : { s: k * 26 + 3, d: k % 2 ? 4.4 : -4.1, up: k % 3 ? 0.75 : 2.3 }, a = world.at(q.s, q.d), g = Math.max(y(a.x, a.z), world.waterY(a.x, a.z)); cam.position.set(a.x, g + q.up, a.z); const D = cam.position.distanceTo(p); cam.lookAt(p.clone().add(V(0, 0.15, 0))); fov = clamp(2 * Math.atan(3.0 / D) / RAD, 17, 62);
  } else {
    const h = heading(), e = ((h - camYaw.v + Math.PI * 5) % (Math.PI * 2)) - Math.PI; if (look.t > 2.5 && Math.abs(truck.speed) > 0.8) { look.x *= 1 - Math.min(1, dt * 1.6); look.y *= 1 - Math.min(1, dt * 1.6); } camYaw.v += e * (1 - Math.exp(-dt * 2.4));
    const w = crew.view, sea = world.waterY(p.x, p.z), a = camYaw.v + look.x + w.a + Math.PI, up0 = clamp(0.24 + look.y + w.up, -0.12, 1.3), tgt = p.clone().add(V(w.x, 0.62, w.z)), over = (world.give?.brow(tgt.x, tgt.y, tgt.z, a, up0, 7.4) ?? up0) - up0; S.over = S.snap ? over : lerp(S.over || 0, over, 1 - Math.exp(-dt * 4)); const up = up0 + S.over; let D = 7.4, q = V(); for (; D > 3.4; D -= 0.3) { q.set(Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up)).multiplyScalar(D).add(tgt); if (y(q.x, q.z) + 0.35 < Math.max(q.y, sea) && !world.near2.some((t) => !t.low && Math.hypot(t.x - q.x, t.z - q.z) < t.r + 0.3)) break; }
    q.y = Math.max(q.y, y(q.x, q.z) + 0.35, world.waterY(q.x, q.z) + 0.45 + 2.6 * smooth(1.5, 4, truck.depth)); if (S.snap) { cam.position.copy(q); S.snap = 0; } else cam.position.lerp(q, 1 - Math.exp(-dt * 7)); cam.lookAt(tgt); fov = 46;
  }
  if (Math.abs(cam.fov - fov) > 0.05) { cam.fov = lerp(cam.fov, fov, S.cam === 3 ? 0.08 : 1); cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
}

// ---------- tasks and points ----------
/** What the animals raise in dust, and what they say. */
function herd() {
  for (const q of jungle.herds.dust()) dust.add(q.x, q.y + 0.12, q.z, 0, 0.5, 0, 0.45, DUSTY.earth[0], q.a * (1 - (S.damp || 0)), q.y, 1.6 + 1.6 * q.a, 1.4);
  for (const q of jungle.herds.events()) { const far = Math.hypot(q.x - ear.x, q.z - ear.z); if (far < (q.what === 'hooves' ? 110 : 320)) noise(q.what, q.a, [q.x, q.y + 1, q.z], { far }); }
}
/** How far she flew, on the savannah: from the moment no wheel touches anything until one does again. */
function flight(dt) {
  const T = truck, up = T.up > 0.5 && !(T.depth > 0.4) && !T.wheel.some((W) => W.contact), F = S.fly; if (up) { if (F) F.t += dt; else S.fly = { t: 0, x: T.p[0], z: T.p[2] }; return; }
  S.fly = null; if (F && F.t > 0.32) { const far = Math.hypot(T.p[0] - F.x, T.p[2] - F.z), best = far > (S.leap || 0) + 0.1; S.leap = Math.max(S.leap || 0, far); if (far > 2) (S.big && S.sayT > 0 ? chat : say)(`${far.toFixed(1)} metres through the air${best && S.flown ? ', your best so far' : ''}.`, 3); S.flown = true; }
}
/** Is the Dutch truck back on her wheels? */
function coming(dt) {
  // the Dutch truck comes over. Once it falls on to its wheels by itself the hook comes off: pulled any further, it would go over again, to the other side
  if (!S.saved && ned.up > 0.84 && truck.lineSet?.target.truck === ned) { unhook(); say('They are coming over! Hook off.', 3); }
  if (!S.saved && nedOff() < 60) { if (ned.up > 0.86 && Math.hypot(...ned.om) < 0.6) { S.upT = (S.upT || 0) + dt; if (S.upT > 1.6) { S.upT = 0; cut(() => { unhook(); park(); say('They are running. The Dutch pull over and wave you through.'); }, 'Up on her wheels.'); } } else S.upT = 0; }
}
/** She has run into something that gives way (standing.js): the poles of a gate cost points, but only in the trial they belong to. */
function touched(t, T) {
  if (T !== truck || !['drive', 'foot'].includes(S.mode)) return; if (t.of === 'west') return trials.closed(); if (!t.pen || S.lesson) return; const costs = S.task?.stage.id === t.of; if (costs) S.task.pen += t.pen; say(costs ? 'Touched a pole. Ten points.' : 'Touched a pole.', 2.5);
}
function progress(dt) {
  // the map ends in the forest. Out there the crew turns her round, before she has lost the trail altogether
  const o = S.mode === 'foot' ? world.locate(foot.x, foot.z, {}) : pos, out = o.far ? 99 : ROAM ? Math.max(Math.abs(o.d) - (ANDES ? 84 : !PLAIN ? 68 : o.s > 1480 ? 80 : 74), (ANDES ? -3 : 14) - o.s, o.s - world.len + (PLAIN ? -2 : ANDES ? -8 : 14)) : Math.abs(o.d) - 36;
  if (out > 0 && !S.said.has('edge') && !truck.stalled && !(ANDES && (truck.up < 0.85 || Math.abs(o.d) > 90))) { S.said.add('edge'); say(ANDES ? 'Only the mountain that way. Turn round.' : !PLAIN ? 'Only forest that way. Turn round.' : o.s > 1500 ? 'Only the lake that way. Turn round.' : 'Only bush that way, for a hundred miles. Turn round.', 4); } if (out < -4) S.said.delete('edge'); if (out > (ROAM ? 9 : 22) && S.mode === 'drive') { if (!ROAM) say('The support crew turns you round.', 4); return recover(ROAM); }
  steps?.step(dt, truck); if (climb) climb.update(dt); if (PLAIN) { coming(dt); flight(dt); trials.update(dt, pos.s, pos.d); if (S.mode !== 'drive' && S.mode !== 'foot') return; }
  if (ROAM) {                                                               // nothing to win and nothing to lose here. But the crew has to know where she last stood well
    const l = S.trace.at(-1); if (S.mode === 'drive' && truck.up > 0.93 && Math.abs(truck.speed) > 0.8 && (!l || Math.hypot(l.s - pos.s, l.d - pos.d) > 4) && safe(world, pos.s, pos.d)) { S.trace.push({ s: pos.s, d: pos.d, yaw: Math.atan2(truck.R[2], truck.R[8]) - world.at(pos.s, 0).yaw }); if (S.trace.length > 50) S.trace.shift(); }
    for (const [s, d, r, id, text] of SAY) if (!S.said.has(id) && Math.hypot(pos.s - s, pos.d - d) < r && S.mode === 'drive' && !truck.lineSet && !(id === 'low' && truck.low) && !(truck.track && ['low', 'twist'].includes(id))) { S.said.add(id); say(text.call ? text(world) : text, 7); }
    return;
  }
  if (S.lesson) return lesson(dt);
  if (S.task && Math.abs(pos.d) > 14) { S.task.pen += 1.5 * Math.abs(truck.speed) * dt; if (!S.said.has('off')) { S.said.add('off'); say('Off the route. Every metre out here costs you points.', 5); } }
  const st = STAGES.findIndex((q) => pos.s < q.to), q = STAGES[st]; S.far = Math.max(S.far, pos.s); if (S.task) { S.task.t += dt; const T = S.task.stage, done = T.id === 'rescue' ? S.saved && pos.s > T.from + 34 : pos.s > T.to; if (done) finishTask(); else if (pos.s > STAGES[STAGES.indexOf(T) + 1].from) { S.score[T.id] = 0; S.task = null; say('You left the Dutch on their side. No points for team spirit.', 6); } }      // only that one can be left open, and it would keep the escarpment from counting
  if (!S.task && q.par && pos.s > q.from && !(q.id in S.score)) { S.task = { stage: q, t: 0, pen: 0 }; }
  if (st !== S.stage) { S.stage = st; }
  const b = STAGES.find((x) => pos.s > x.from - 12 && pos.s < x.to - 8 && !S.said.has(x.id) && !(x.id in S.score)); if (b) { S.said.add(b.id); brief(b); }
  for (const [s, t] of [[360, `If the ${truck.track ? 'tracks' : 'wheels'} only spin, stop. Press [Q] and a cable goes to a tree.`], [578, 'Stop here. [E] to get out and carry, or [B] to wait for the convoy crew.'], [842, 'Rain coming. Smell it?'], [1146, 'That is the steep part. [Q] for the cable, then [T].'], [1296, 'I can see lamps.']]) if (pos.s > s && pos.s < s + 14 && !S.said.has(s)) { S.said.add(s); if (s === 578 && world.bridge.laid === 6) continue; say(t); if (s === 842) S.weather.bolts.strike(2100, 0.6); }
  if (S.far > 1140 && S.far < 1198 && pos.s < S.far - 4 && !truck.lineSet && !S.said.has('slid')) { S.said.add('slid'); say('The brake will not hold her here. Next time, sand ladders under the wheels ([B]) before the cable comes off.', 9); }
  coming(dt);
  if (pos.s > ROUTE.finish && S.mode === 'drive') cross();
}
/** She is in deep water: what your co-driver says about it, each once until she stands on dry ground again. */
function swims(dt) {
  const T = truck, r = T.raft, q = S.sea ||= { t: 0 }, tell = (id, text, secs) => { if (q[id]) return false; q[id] = 1; say(text, secs); return true; }; if (!r || (!r.on && !r.cab)) { if (q.t) S.sea = null; return; } q.t += dt; const back = r.afloat ? r.shore : null; if (T.up < 0.35 && !r.sunk) return;
  if (T.S.dry) { if (r.afloat > 1) tell('dry', 'She swims! Slowly, but she does. The tracks push her along.', 5); return; }
  if (r.sunk) return tell('sunk', 'That was it. Out through the windows, and swim! Hold [R], and the support crew pulls her out.', 9);
  if (r.afloat > 0.8 && !T.stalled && tell('float', `She floats, for now! The wheels only paddle out here. ${T.toBody([back[0], 0, back[1]])[2] > 0 ? '[W]' : '[S]'}, and she creeps back to the shore.`, 6)) return;
  if (r.afloat > 0.8 && T.stalled && !q.float && (q.dead = 1) && tell('float', 'She floats, for now. But the engine has drowned, and nobody steers a truck that floats.', 6)) return;
  if (T.stalled && r.afloat && q.float && !(S.sayT > 1.5) && r.cab < 0.3 && tell('dead', 'The engine has drowned. Now the wind and the water decide where she goes.', 5)) return;
  if (r.on > 0.6 && r.cab > 0.16 && !(S.sayT > 2)) return r.afloat ? tell('fill', 'The water is coming in, and her nose goes down. Not much longer!', 5) : tell('seats', 'The water is up to the seats. [Q] for a cable to a tree, or hold [R] for the support crew.', 5);
  if (!r.afloat && q.float && !q.sunk && r.on < 0.6 && T.up > 0.8 && T.wheel.filter((W) => W.contact).length > 2) tell('ground', !T.stalled ? 'Ground under her wheels! Slowly out, and let the water run out of her.' : T.depth < 1.2 ? 'Ground under her wheels! Let the engine drain for a few seconds, then hold [W].' : bestTree() ? 'Ground under her wheels! The engine is still under water: [Q], and the cable pulls her out.' : 'Ground under her wheels, but the engine is still under water. Hold [R], and the crew pulls her out.', 6);
}
function trouble(dt) {
  { const T = truck, end = T.low && !T.track && T.gear === T.S.gears.length && I.throttle > 0.9 && T.rpm > T.S.revs.up && T.up > 0.8 && Math.abs(T.speed) > 1.5; S.flat = end ? (S.flat || 0) + dt : 0; if (S.flat > 1.5 && !S.said.has('flat')) { S.said.add('flat'); say('That is all she does in low range. Slow right down and press [L] for high range.', 5); } }
  if (truck.wheelSlip > 1 && Math.abs(truck.speed) < 0.3) S.dug = [truck.p[0], truck.p[2]]; if (crew.perch === 1 && Math.abs(truck.speed) > 7 && !S.said.has('fast')) { S.said.add('fast'); say('Easy. Your co-driver is hanging on out there.', 4); }
  S.roll = truck.up < 0.35 ? S.roll + dt : 0; if (S.roll > 1.5 && S.roll - dt <= 1.5 && !truck.raft?.sunk && S.mode === 'drive' && !truck.lineSet?.own) (S.big && S.sayT > 0 ? chat : say)(truck.lineSet && right?.can ? 'Over on her side. [Q] unhooks first.' : right?.can ? `Over on her ${truck.up < -0.5 ? 'roof' : 'side'}. Press [E], and right her yourselves with her own winch. Or hold [R] for the support crew.` : 'Over on her side. Hold [R] and the support crew will right you.', 7); if (S.roll > 1.5) S.lay = true; else if (S.lay && truck.up > 0.6) { S.lay = false; if (S.sayT > 0 && $('say').textContent.startsWith('Over on her')) S.sayT = 0; } swims(dt); const sea = truck.raft?.on > 0.5; if (truck.swamp > 0.3 && truck.wash > 0 && !truck.stalled && !S.saidWave && !sea) { S.saidWave = 1; say(`Too fast. The ${PLAIN && pos.s > 1452 ? 'lake' : 'river'} is coming over the bonnet: ease off.`, 4); } if (truck.swamp < 0.05) S.saidWave = 0;
  // the current: once it has carried her half a metre sideways, measured at the wheels that do not steer, your co-driver says what to do about it
  if (truck.depth > 0.3 && (!PLAIN || world.flowAt(truck.p[0], truck.p[2]) > 0.1)) { const v = truck.velAt([0, 0, truck.S.zR]), k = S.shove = (S.shove || 0) + (v[0] * truck.R[0] + v[2] * truck.R[6]) * dt; if (Math.abs(k) > 0.5 && !S.saidFlow && !S.saidWave && !truck.stalled) { S.saidFlow = 1; say(`The current is pushing you to the ${k > 0 ? 'left' : 'right'}. Steer ${k > 0 ? 'right' : 'left'}, into it.`, 5); } } else S.shove = S.saidFlow = 0;
  if (truck.stalled && !S.saidStall && !sea) { S.saidStall = 1; say(truck.depth > 1.5 ? 'Water in the snorkel. Winch out, or hold [R] for the support crew.' : truck.swamp > 0.45 && PLAIN && pos.s > 1452 ? (truck.raft?.on > 0 || truck.depth > 1.24 ? 'Drowned: the lake gets deep quickly. Hold [R], and the support crew pulls you out.' : 'Drowned: the lake gets deep quickly. Give it a few seconds to drain, then back out with [S], or hold [R].') : truck.swamp > 0.45 ? 'Drowned: too much water over the bonnet. Give it a few seconds to drain, then hold [W].' : 'Stalled. Hold [W] to restart.', 6); } if (!truck.stalled) S.saidStall = 0;
}
function points(t) { if (t.stage.points) return Math.round(clamp(t.stage.points(t), 10, 100)); return Math.round(clamp(100 - Math.max(0, t.t - t.stage.par) / t.stage.par * 50 - t.pen, 10, 100)); }
function finishTask(more = '') { const t = S.task, p = points(t); S.score[t.stage.id] = p; S.task = null; say(`${t.stage.name}: ${p} of 100, in ${mmss(t.t)}.${more}`, more.length > 12 ? 8 : 6, true); }
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function brief(q) { const text = said((truck.track && q.tank) || q.brief); $('bTask').textContent = PLAIN ? `Trial ${q.n} of ${q.road ? trials.list.length : 9}` : climb ? `Trial ${q.n} of ${climb.list.length}` : q.n ? `Special task ${q.n} of 6` : q.spirit ? 'Team spirit' : 'Transit'; $('bName').textContent = q.name; $('bText').textContent = text; $('brief').classList.add('on'); S.briefT = PLAIN || ANDES ? Math.max(9, text.split(' ').length / 3.5) : 9; }      // long enough to be read at an easy pace
/** Over the line. The points are counted here and now; then she rolls on in slow motion, and the sheet comes up over that. */
function cross() { if (truck.lineSet) unhook(); S.carry = null; sheet(); S.mode = 'finish'; S.slow = 0; S.pace = clamp(truck.speed, 1.5, 7);      // m/s
  S.lever = 0; look.x = look.y = 0; $('hud').hidden = true; document.exitPointerLock?.(); }
function end() { if (S.mode !== 'finish') return; S.mode = 'end'; show('end'); }
function sheet() {
  if (S.task && !PLAIN) finishTask(); const rows = STAGES.filter((q) => q.par), v = Math.round(Math.max(0, 100 - truck.damage - S.penalty)); let sum = v; const tb = $('sheet'); tb.replaceChildren();
  const row = (a, b, c) => { const r = tb.insertRow(); for (const t of [a, b]) r.insertCell().textContent = t; if (c) r.className = c; };
  if (PLAIN) {                                                                // the plain on the left, the road on the right, and below them what counts for both
    const q = trials.sheet(v), all = (...r) => { row(...r); tb.lastChild.firstChild.colSpan = 3; }, right = [...q.rows.slice(q.plain), ['Condition of the vehicle', v, ''], ...(q.best ? [['Your best so far', Math.max(q.best, q.sum).toLocaleString('en-US'), '']] : [])]; for (const [i, first] of q.rows.slice(0, q.plain).entries()) { const r = tb.insertRow(); r.className = 'two'; for (const [a, b, c] of [first, right[i] || ['', '', '']]) for (const x of [a, b]) { const e = r.insertCell(); e.textContent = x; if (c) e.className = c; } }
    if (loose.lost.length) all(`Left on the road: ${loose.lost.length > 4 ? `${loose.lost.length} things` : names(loose.lost)}`, ''); all('Total of 1,600', q.sum.toLocaleString('en-US'), 'sum'); $('camp').textContent = `Bujumbura, ${clockOf(S.hour)}`; $('verdict').textContent = q.verdict; $('crews').hidden = false; $('crews').replaceChildren(...q.crews.flatMap(([n, c, ours]) => { const e = document.createElement(ours ? 'b' : 'span'); e.textContent = `${n} ${c}${ours ? ', that is you' : ''}`; return [e, ' ']; })); $('note').textContent = q.note; $('lapagain').hidden = !trials.over; return; }
  for (const q of rows) { const p = S.score[q.id]; row(q.spirit ? 'Team spirit: righting the Dutch truck' : q.name, p ?? 'not driven'); sum += p || 0; } row('Condition of the vehicle', v); if (loose.lost.length) row(`Left in the forest: ${loose.lost.length > 5 ? `${loose.lost.length} things` : names(loose.lost)}`, ''); row('Total of 800', sum, 'sum'); row('Time on the track', mmss(S.clock));
  $('verdict').textContent = S.practice ? 'A practice run: it does not count towards your best.' : sum >= 700 ? 'Good enough to win. In 1993 Team USA did exactly that, here in Sabah: their only victory.' : sum >= 560 ? 'A strong run. The Trophy went to the crew that did everything well, not one thing fast.' : 'You brought her in. Most of the job is that.';
  if (!S.practice && sum > S.best) { S.best = sum; store('ct-best', sum); }
}

// ---------- the practice drive ----------
/** A lesson is over once you have done what it says. [W] is a key and lights up when pressed. pad: the same for a gamepad, where the buttons alone do not make it right. deck: and for a Steam Deck that sends keys. at: where on the route it happens, if not here. need: left out unless this holds. lamp: the light on the dash it is about. */
const LESSONS = [
  { name: 'Drive', at: ROUTE.start, pad: 'Hold [W] to pull away and [S] to brake. The [A] steers. Try all of it on the way down the road.', deck: 'Hold [W] to pull away and [S] to brake. The [A] steers, and drives gently when you push it up. Try all of it on the way down the road.', text: 'Hold [W] to pull away. [A] and [D] steer, [S] brakes. Try all four on the way down the road.', done: (L) => L.gas && L.brake && L.left && L.right && L.way > 10 },
  { name: 'Look around', pad: 'Press [C], the right stick itself, four times to see every camera. Push it, and you look around.', deck: 'Tap [C] four times to see every camera. The right stick looks around, and so does a finger on the picture.', text: 'Press [C] four times to see every camera. Click the picture, and the mouse looks around.', done: (L) => L.cams > 3 },
  { name: 'Low range', lamp: 'range', need: () => !truck.track, pad: 'Stop, then press [L] on the D-pad. Low range is slower, but pulls more than twice as hard. Use it for mud, ruts and hills.', text: 'Stop, then press [L]. Low range is slower, but pulls more than twice as hard. Use it for mud, ruts and hills.', done: () => truck.low },
  { name: 'Diff lock', lamp: 'lock', need: () => !truck.track, text: 'Press [K]. It ties the front and rear axles together, so one spinning wheel cannot take all the drive. It goes in when no wheel is spinning, so lock it before the mud. Off again on a hard road.', done: () => truck.dog },
  { name: 'Crawl', lamp: 'crawl', text: 'Tap [+] a few times and keep off the pedals. This throttle stays where you set it, so she walks along on her own.', done: (L) => L.crawl > 5 },
  { name: 'Let it go', lamp: 'crawl', text: '[−] eases the crawl throttle back. [S] or [Space] lets it go at once. Bring her to a stop.', done: () => !S.lever && Math.abs(truck.speed) < 0.3 },
  { name: 'Stuck', at: 374, there: 'Now the bog.', text: 'Hold [W] and watch. Once the wheels only spin, she is digging herself in. Let go.', done: (L) => (L.spin > 1.2 && !I.throttle) || L.way > 14 },
  { name: 'The winch', text: 'Press [Q]. Your co-driver takes the cable to a tree and hooks on.', done: () => truck.lineSet },
  { name: 'Wind in', need: () => truck.lineSet, text: 'Hold [T] to winch. After a second it keeps running, and a tap on [T] stops it. Help with a little [W]. The load shows bottom right: red means the winch is at its limit.', done: (L) => L.way > 4 || !truck.lineSet || truck.lineLen() < 4 },
  { name: 'Unhook', need: () => truck.lineSet, text: 'Hold [G] for a moment to take the weight off the cable. Then press [Q] to bring it in.', done: () => !truck.lineSet && !S.job },
  { name: 'Sand ladders', pad: 'Press [B]. The ladders go down in front of the wheels. Then climb on to them gently, with [W] only half pulled.', deck: 'Tap [B]. The ladders go down in front of the wheels. Then climb on to them gently: push the [A] up instead of pulling [W].', text: 'Press [B]. The ladders go down in front of the wheels. Then climb on to them gently: [Shift] with [W] is half throttle.', done: (L) => L.on > 0.8 },
  { name: 'Take them with you', need: () => world.items.length, text: 'Stop, and press [B] again. Your co-driver digs them out and hangs them back on the rack.', done: () => !world.items.length && !S.job },
  { name: 'On foot', pad: 'Some jobs are yours. [E] gets you out, the left stick walks, [W] runs. What you can do shows at the bottom. Then go back to a door and press [E].', deck: 'Some jobs are yours. Tap [E], or press A. The [A] walks and turns, [W] runs. What you can do shows at the bottom: tap it. Then go back to a door and get in.', text: 'Some jobs are yours. [E] gets you out, [W] [A] [S] [D] walk, [Shift] runs. What you can do shows at the bottom. Then go back to a door and press [E].', done: (L) => L.out && S.mode === 'drive' },
  { name: 'When all else fails', text: 'On her side, or stuck for good? Hold [R], and the support crew pulls you out and sets you down in front of the obstacle, to try again. On the day that costs 30 points. Today it is free.', done: (L) => L.saved },
];
const CODES = { W: 'KeyW ArrowUp', S: 'KeyS ArrowDown', A: 'KeyA ArrowLeft', D: 'KeyD ArrowRight', '+': 'Equal NumpadAdd', '−': 'Minus NumpadSubtract', Space: 'Space', Shift: 'ShiftLeft ShiftRight' };
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { /* private window: it just is not kept */ } };
pace = new Pace({ gl: renderer.getContext(), store, apply: regrade });
function learn(i = 0) { while (!LESSONS[i].at) i--; begin(0); S.practice = true; teach(i); }
const words = (l) => $('lText').replaceChildren(...((S.pad && l.pad) || (S.who === 'deck' && l.deck) || l.text).split(/\[(.+?)\]/).map((t, j) => { if (j % 2 === 0) return t; const b = cap(t); b.dataset.key = CODES[t] || 'Key' + t; return b; }));
/** On to lesson i, driving over to where it happens */
function teach(i) {
  while (LESSONS[i]?.need && !LESSONS[i].need()) i++; const l = LESSONS[i];
  if (!l) { store('ct-learned', 1); if (LEARN) return visit('learned'); menu(); $('best').textContent = 'Practice done. Now the real day.'; return; }
  const go = () => {
    S.lesson = { i, way: 0, crawl: 0, on: 0, spin: 0, cams: 0, cam: S.cam, ok: 0 }; $('lesson').classList.remove('ok');
    $('lNo').textContent = `Lesson ${i + 1} of ${LESSONS.length}`; $('lName').textContent = l.name; words(l);
  };
  if (l.at && Math.abs(pos.s - l.at) > 30) cut(() => { tidy(); S.lever = 0; truck.low = truck.lock = !truck.track; truck.gear = truck.shiftT = 0; truck.place(l.at, 0); settle(truck, 150); camYaw.v = heading(); S.snap = 1; S.cam = 0; go(); }, l.there, 'drive'); else go();
}
function lesson(dt) {
  const L = S.lesson, v = Math.abs(truck.speed) * dt; S.far = Math.max(S.far, pos.s); if (L.ok) { if ((L.ok -= dt) <= 0) teach(L.i + 1); return; }
  L.way += v; if (S.lever && !I.throttle) L.crawl += v; if (world.items.length) L.on += v; if (truck.wheelSlip > 1 && v < 0.4 * dt) L.spin += dt; if (S.cam !== L.cam) { L.cam = S.cam; L.cams++; }
  for (const [k, on] of [['gas', I.throttle > 0.1], ['brake', I.brake > 0.1], ['left', I.steer > 0.2], ['right', I.steer < -0.2], ['out', S.mode === 'foot']]) if (on) L[k] = true;
  if (LESSONS[L.i].done(L)) { L.ok = 1.3; $('lesson').classList.add('ok'); }
}

// ---------- on screen ----------
let hudT = 0;
const cap = (k) => { const b = document.createElement('kbd'); b.dataset.k = k; b.textContent = label(k); return b; };
/** What the screen calls the controls: '' for a keyboard, 'pad' for a gamepad, 'deck' for a Steam Deck that sends keys. There, whatever has no button is one on the screen. */
function caps(who) {
  if ((S.who || '') === who) return; S.who = who; S.pad = who === 'pad'; S.prompt = null; const c = document.body.classList, name = { pad: padName, deck: deckName }[who] || ((k) => k); c.toggle('pad', S.pad); c.toggle('deck', who === 'deck'); c.toggle('touch', DECK && !S.pad); $('hud').classList.toggle('bare', !c.contains('touch') && !!store('ct-bare')); if (S.lesson) words(LESSONS[S.lesson.i]); if (S.mode === 'menu') marked();
  for (const b of document.querySelectorAll('#hud kbd')) { const k = b.dataset.k ??= b.textContent; b.textContent = name(k, !!b.closest('#helpF')); b.hidden = !b.textContent; }
  for (const row of document.querySelectorAll('.ctl > div')) if (row.querySelector('kbd')) row.hidden = ![...row.querySelectorAll('kbd')].some((b) => !b.hidden); hudT = 0;      // and what of it nobody may see just now goes at once
}
function hud(dt) {
  if ((S.sayT -= dt) < 0) { $('say').classList.remove('on'); if (S.chat && S.sayT < -0.4) { say(S.chat.t, S.chat.len); S.chat = null; } } if (S.chat && (S.chat.left -= dt) < 0) S.chat = null; if ((S.briefT -= dt) < 0) $('brief').classList.remove('on');
  $('horizon').style.transform = `rotate(${-truck.rollDeg.toFixed(1)}deg)`; $('needleP').style.transform = `rotate(${truck.pitchDeg.toFixed(1)}deg)`; $('rpm').style.transform = `scaleX(${clamp(truck.rpm / truck.S.revs.dial, 0, 1).toFixed(3)})`;
  if ((hudT -= dt) > 0) return; hudT = 0.1; const T = truck, D = S.day, h = D.h, foots = S.mode === 'foot';
  $('time').textContent = `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}`; if (S.free) showHour(); $('task').textContent = S.lesson ? 'Practice drive' : S.task ? `${S.task.stage.name}  ${mmss(S.task.t)}${S.task.stage.id === 'lap' ? (trials.record ? `, best ${mmss(trials.record)}` : `, star ${mmss(S.task.stage.star)}`) : ''}` : PLAIN ? trials.title() : climb ? climb.title() : TRIAL ? 'Free roam' : `${Math.max(0, Math.round(ROUTE.finish - pos.s))} m to camp`;
  thin?.hud(); $('speed').textContent = Math.abs(T.speed * 3.6).toFixed(0); $('gear').textContent = T.stalled ? 'Stalled' : T.gear < 0 ? 'R' : T.gear || 'N'; $('range').textContent = T.low ? 'Low range' : 'High range'; $('crawl').textContent = S.lever ? `Crawl ${Math.round(S.lever * 100)} %` : 'Crawl'; for (const [id, on] of [['range', T.low], ['lock', T.dog], ['hand', T.input.hand], ['manual', !S.auto], ['crawl', S.lever]]) { const c = $(id).parentNode.classList; c.toggle('lit', !!on); c.toggle('now', !!S.lesson && LESSONS[S.lesson.i].lamp === id); } $('lock').parentNode.classList.toggle('wait', T.lock !== T.dog); $('range').parentNode.hidden = $('lock').parentNode.hidden = !!T.track; $('shot').parentNode.hidden = $('helpG').hidden = !T.gun; $('helpJ').hidden = $('footJ').hidden = !!T.track; $('helpU').hidden = !PLAIN || !!T.track; if (air) { $('helpU').classList.toggle('lit', T.let > 0.3 || T.flats > 0); $('helpU').lastChild.textContent = T.flats ? 'Change the wheel' : `${T.let > 0.5 ? 'Air in' : 'Air out'}: ${bar(T.let || 0)}`; } $('helpV').hidden = !!T.track || S.cam !== 2 || S.pad || !!T.lineSet; $('tank').toggleAttribute('hidden', !T.track); $('truck').toggleAttribute('hidden', !!T.track); if (T.gun) { $('shot').textContent = gun.load > 0 ? 'Loading' : `${gun.left} round${gun.left === 1 ? '' : 's'}`; $('shot').parentNode.classList.toggle('lit', gun.load <= 0 && !gun.friend); } S.dogT = T.lock === T.dog ? 0 : (S.dogT || 0) + 0.1; if (S.dogT > 0.9 && !S.said.has(`dog${T.lock}`)) { S.said.add(`dog${T.lock}`); (S.big && S.sayT > 0 ? chat : say)(T.lock ? 'Lift off. The diff lock only goes in when no wheel is spinning.' : 'The diff lock is still wound up. Drive straight, or back up a little, and it lets go.', 6); } $('set').hidden = !S.lever; $('set').style.left = `${leverRpm(S.lever, T.S) / T.S.revs.dial * 100}%`; $('tilt').textContent = `${Math.abs(T.rollDeg).toFixed(0)}°`; $('clino').classList.toggle('warn', Math.abs(T.rollDeg) > 24); $('dash').classList.toggle('dim', foots); $('helpD').hidden = foots; $('helpF').hidden = !foots; $('lesson').classList.toggle('on', !!S.lesson);
  const L = T.lineSet; $('winch').classList.toggle('on', !!L); if (L) { $('pull').style.transform = `scaleX(${clamp(T.winch.tension / T.S.winch.pull, 0, 1).toFixed(2)})`; $('pull').className = T.winch.tension > T.S.winch.pull * 0.92 ? 'hot' : ''; $('line').textContent = `${(T.winch.tension * L.parts / 9810).toFixed(1)} t on ${L.own ? 'each end' : L.parts > 1 ? 'a double line' : 'a single line'}, ${T.lineLen().toFixed(0)} m out`; }
  // what can be done here
  const wind = !L ? [] : L.own ? right.wind() : S.wind.run ? [[S.wind.run > 0 ? 'T' : 'G', 'Stop the winch']] : [['T', 'Winch in'], ['G', 'Pay out']], w = S.own || S.job, still = Math.abs(T.speed) < 0.4; let list = w ? (w.uses === 'air' ? [['U', T.flats ? `${w.text}…` : `${w.text}: ${bar(T.let || 0)}`]] : [['', `${w.text}…`]]) : []; if (S.next && !S.own) list.push(['', S.job ? `then ${ORDERS[S.next].then}` : ORDERS[S.next].waits]);
  if (foots && !S.own) { const a = actions().map((q) => [q[0], q[1]]); list.push(...a); if (S.wade > 0.05) list.push(['', `${S.wade.toFixed(1)} m deep`]); if (L?.own) list.push(...wind); else if (near(T.p[0], T.p[2], 7)) list.push(...wind); if (right?.live) { const t = a.some((q) => q[0] === 'E') ? '' : right.tip(); if (t) list.push(['', t]); if (!L && !w) list.push(['R', 'Hold, and the crew rights her']); } else if (!a.length && S.carry) list.push(['', { hook: ANDES ? 'Take the hook up to where the anchor shall go' : 'Take the hook to a stout tree', ladder: 'Carrying a sand ladder', poles: 'Take the poles to the bridge' }[S.carry]]); }
  else if (S.mode === 'drive' && S.job) list.push(...wind);
  else if (S.mode === 'drive' && T.up < 0.35) list = L ? [...wind, ...(right?.can && !L.own ? [['Q', 'Unhook']] : []), ['R', 'Hold, and the crew rights her']] : [...(right?.can && Math.hypot(T.v[0], T.v[2]) < 0.4 ? [['E', 'Get out, and right her yourselves']] : []), ['R', 'Hold, and the crew rights her']];      // on her side or her roof nothing else helps
  else if (S.mode === 'drive' && adrift() && !T.S.dry) list = [...(T.stalled || T.raft.sunk ? [] : [[T.toBody([T.raft.shore[0], 0, T.raft.shore[1]])[2] > 0 ? 'W' : 'S', 'Paddle her back to the shore']]), ['R', 'Hold, and the crew pulls you out']];
  else if (S.mode === 'drive' && T.stalled && (T.depth > 1.5 || T.swamp > 0.45)) list = [['R', 'Hold, and the crew pulls you out']];
  else if (S.mode === 'drive') { const B = unbuilt() ? 'Let the convoy crew carry the poles' : !world.items.length ? 'Sand ladders' : behind() ? 'Have the sand ladders brought up' : 'Collect the sand ladders', out = crew.perch === 1, side = T.track ? [] : out ? [['J', wrong() ? 'Co-driver to the high side' : 'Call your co-driver in']] : Math.abs(tilt()) > 12 ? [['J', 'Co-driver out on the high side']] : [];
    const shut = spans() && !(unbuilt() && !spans(0)); if (L) list = spans() ? wind : [...wind, ['Q', 'Unhook']]; else if (Math.abs(T.speed) < 0.3 && (T.wheelSlip > 1 || dug())) list = [...(T.track ? [] : out ? [['W', 'Hold it, and she gets rocked']] : [['J', 'Co-driver out, to rock her']]), ['Q', ANDES ? 'Winch from the ground anchor' : 'Winch from a tree'], ['B', B], ['R', 'Hold for the support crew']].filter((q) => !spans() || q[0] === 'R' || (q[0] === 'B' && !shut)); else if (shut) list = []; else if (out && still) list = side; else if (still && unbuilt()) list = [['E', 'Get out'], ['B', B]]; else if (!S.saved && still && nedOff() < 24 && before()) list = [behindThem() ? ['', 'Drive round to where their wheels point'] : astray() ? ['Q', 'Have them dragged back the way they lay'] : nedOff() > T.S.clear ? ['Q', 'Send the cable across'] : ['', 'Too close for the cable, back up a little'], ['E', 'Get out'], ...(world.items.length ? [['B', B]] : [])]; else if (still && world.items.length && !behind()) list = [['B', B]]; else if (still) list = world.items.length ? [...side, ['B', B]] : side; }
  if (air && S.mode === 'drive' && !w && T.up > 0.35 && !L) list = [...air.hint(Math.abs(T.speed) < 0.3 && (T.wheelSlip > 1 || dug())), ...list];
  if (S.mode === 'drive' && !w && !L && steps?.here) list = [['Q', 'Cable to the tree above'], ...list.filter(([k]) => !(T.flats ? 'QJ' : 'QUJ').includes(k))]; if (S.mode === 'drive' && !w && !L && steps?.around) list = [['S', 'Back up, then past the heap on the left'], ...list.filter(([k]) => !'QBUJW'.includes(k))]; if (PLAIN && S.mode === 'drive' && !w && T.up > 0.35) list = [...trials.offer(), ...list];
  if (S.mode === 'drive' && !w && still && enough()) list = [...list, ['R', 'Hold to be taken across, for 10 points']];
  const txt = JSON.stringify(list); if (txt !== S.prompt) { S.prompt = txt; $('prompt').replaceChildren(...list.map(([k, t]) => { const s = document.createElement('span'); if (k) { s.append(cap(k)); s.className = 'do'; } s.append(t); return s; })); }
}

// ---------- sound ----------
const ear = { x: 0, y: 0, z: 0, rx: 1, rz: 0, cab: 0, foot: 0, hatch: 0, ajar: 0 };
/** One sound of its own, at a point of the world, or close by you when none is given. */
const noise = (name, a = 1, at = null, o = {}) => sound?.hit(name, a, { ...(at ? from(ear, at) : { g: 1.4, pan: 0 }), ...o });
function listen(dt) {
  if (!sound) return; sound.run(S.mode !== 'pause' && !document.hidden); if (S.mode === 'pause') return;
  const T = truck, e = cam.matrixWorld.elements, l = Math.hypot(e[0], e[2]) || 1, D = S.day; Object.assign(ear, { x: cam.position.x, y: cam.position.y, z: cam.position.z, rx: e[0] / l, rz: e[2] / l, cab: S.mode === 'drive' && (S.cam === 1 || S.cam === 2), foot: S.mode === 'foot' }); ear.ajar = Math.min(1, Math.abs(model.gate?.rotation.y || 0) / 1.19); ear.hatch = T.track && ear.cab ? 1 : 0; if (T.track) ear.cab = 0;      // heads out of the hatches
  const p = hear(T, world, ear, { rain: D.rain, first: D.first, gust: D.gust, hour: D.h, day: (1 - D.rain) * clamp(D.A * 1.6, 0.4, 1), puff: OPEN ? jungle.puffs(ear) : undefined }, S.crank > 0 ? 1 : 0); if (column) p.others = column.moving.map(({ t }) => ({ ...from(ear, t.p), far: Math.hypot(t.p[0] - ear.x, t.p[2] - ear.z), rpm: t.rpm, load: t.input.throttle, v: Math.abs(t.speed) })); if (S.mode === 'finish' || S.mode === 'end') { const k = lerp(0.55, 1, (SLOW() - 0.25) / 0.75); p.rpm *= k; p.v *= k; p.prop *= k; if (p.track) { p.track.l *= k; p.track.r *= k; } for (const w of p.w) { w.om *= k; w.vf *= k; w.slip *= k; } }      // slowed down, everything sounds deeper
  if (people) p.folk = people.sound(ear, noise); sound.update(p);
  for (const [k, a, x, y, z] of T.hits) noise(k, a, T.point([x, y, z]), { x, y, z }); T.hits.length = 0; for (const [k, a, p] of loose.hits) noise(k, a, p); loose.hits.length = 0; for (const [x, z] of model.dents.shards()) noise('glass', 1, T.point([x, 1.4 - T.S.cg, z]));
  for (const [k, wet, s] of pane.news) if (S.cam === 2 && S.mode === 'drive') noise(k, 1, null, { g: 1, wet, s }); pane.news.length = 0;
  for (const q of S.claps.splice(0)) noise('thunder', q.a, null, { g: 1, pan: 0.7 * clamp(q.x * ear.rx + q.z * ear.rz, -1, 1) });
  const j = S.own, n = j ? Math.ceil(j.t / 0.95) : 0; if (j && n !== j.n) { j.n = n; if (j.text === 'Digging') noise('dig', 0.6 + 0.4 * Math.random()); else if (/poles/.test(j.text) && n % 2) noise('lash', 0.35); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) sound?.run(false); });

/** What a falling tree sounds and looks like. */
function felled(L) {
  for (const { what, q, a, at: [x, y, z] } of L) {
    if (what === 'creak') { noise('crack', 0.10 + 0.3 * a, [x, y, z]); continue; } if (what === 'fern') { noise('fern', a, [x, y, z]); continue; }
    noise('timber', a, [x, y, z]); const [dx, dz] = q.dir, R = () => Math.random() - 0.5;      // its crown strikes the ground: mud, dead leaves and dust along the upper half
    for (let i = 0; i < 46; i++) { const l = q.h * (0.35 + 0.65 * Math.random()), X = q.x + dx * l + R() * 2.4, Z = q.z + dz * l + R() * 2.4, u = 0.6 + 2.2 * Math.random(); fx.clod.add(X, world.height(X, Z) + 0.1, Z, fx.T, R() * 2.6 + dx, u, R() * 2.6 + dz, 0.008 + 0.022 * Math.random(), Math.random() < 0.5 ? 0.35 : 0, 0.8, 0.9, Math.random()); }
    for (let i = 0; i < 16; i++) { const l = q.h * (0.3 + 0.7 * Math.random()), X = q.x + dx * l + R() * 2, Z = q.z + dz * l + R() * 2; fx.puff.add({ x: X, y: world.height(X, Z) + 0.3, z: Z, vx: R() * 1.6, vy: 0.3 + 0.6 * Math.random(), vz: R() * 1.6, sz: 0.4 + 0.5 * Math.random(), gr: 1.0, life: 1.2 + 1.3 * Math.random(), r: 0.33, g: 0.30, b: 0.17, al: 0.16 * a }); }
  }
}

// ---------- the loop ----------
let last = 0, nearT = 0; const calm = [];      // trucks of the convoy that have been put somewhere ahead and are still settling on their springs: some steps at a time, or that picture would come late
function sim(dt) {
  for (let i = calm.length; i--;) { const q = calm[i]; for (let k = 0; k < 12; k++) q[0].step(H); if ((q[2] -= 12) <= 0) { settle(q[0], 1); calm.splice(i, 1); q[0].still = true; q[1].update(q[0], 0.4); } }
  drive(dt); right?.step(dt); air?.step(dt); rhino?.think(dt); feel.step(dt, cam.position); const rescue = !S.saved && nedOff() < 60, n = Math.max(1, Math.ceil(dt / H - 0.05));
  if (column?.think(dt, S.mode === 'drive' || S.mode === 'foot', truck.lineSet?.target.truck)) { if (pos.s < 480 && !mute()) chat('The convoy is moving. They drive a round over the plain, and leave a lot of dust.', 6); } if (column && column.blocked > 4 && !(S.asked > S.play)) { S.asked = S.play + 45; say(world.ground(truck.p[0], truck.p[2], truck.p[1], {}).sand > 0.4 ? 'The convoy waits at the top of the bank until you are out of the river.' : 'The convoy wants to get past, and there is no room. Pull over a little.', 6); } if (column) { S.kiss = S.mode === 'drive' && Math.abs(truck.speed) < 0.6 && convoy.some(({ t }) => { const f = truck.toBody([t.p[0] - truck.p[0], 0, t.p[2] - truck.p[2]]); return f[2] > 0 && f[2] < 6.6 && Math.abs(f[0]) < 1.9 && t.R[2] * truck.R[2] + t.R[8] * truck.R[8] < -0.3; }) ? (S.kiss || 0) + dt : 0; if (S.kiss > 7) { S.kiss = -20; S.asked = S.play + 20; say('Nose to nose. Back up a little, and go round them.', 6); } } S.play = (S.play || 0) + dt;
  for (let i = 0; i < n; i++) { trials?.tick(dt / n); rhino?.tick(dt / n); truck.step(dt / n); if (rescue) ned.step(dt / n); if (column) for (const q of column.moving) q.t.step(dt / n); }      // about 240 steps a second, and always whole ones: a remainder left for the next picture is seen as judder on fast monitors
  litter?.step(dt, truck); thin?.step(dt); { const q = truck.lineSet?.target; if (q?.hold && truck.winch.power > 0 && truck.lineLen() < 2.9 && S.near !== q) { S.near = q; S.wind.run = 0; say('That is all of the cable. [Q] brings it in, and once more further up if she needs it.', 6); } if (q?.give) { fx.gear.position.set(q.x - q.was[0], 0, q.z - q.was[1]); if (q.give > 0.9) { unhook(); say('The anchor has come out of the ground. Help the winch with the wheels, and [Q] drives it in again.', 6); } } }
  nerves ||= new Nerves({ truck: () => truck, crew: () => crew, S, noise, chat, say }); if (rhino && (rhino.w.held > 0 || rhino.old?.w.held > 0)) nerves.fear = nerves.air = 0; else if (S.mode === 'drive') nerves.step(dt); grime?.step(dt, S.day);
  gunner(dt); felled(jungle.timber.step(dt, truck, pos.s)); loose.feel(truck, model, dt); loose.step(dt, truck); standing.step(dt, trucks); side?.update(dt, truck, cam); if (loose.news.length && loose.calm > 0.9) { if (S.mode === 'drive' || S.mode === 'foot') chat(`Lost: ${names(loose.news)}.`, 6); loose.news.length = 0; }
  const s0 = pos.s; world.locate(truck.p[0], truck.p[2], pos); if (pos.d > 999) pos.s = s0;      // so far out that no stretch of the trail is near: the last one counts
  if ((nearT -= dt) < 0) { nearT = 0.3; for (const t of world.trunks) if (t.of) [t.x, , t.z] = t.of.point([0, 0, t.e]); const x = S.mode === 'foot' ? foot.x : truck.p[0], z = S.mode === 'foot' ? foot.z : truck.p[2]; world.near2 = world.trunks.filter((t) => (Math.abs(t.x - x) < 26 && Math.abs(t.z - z) < 26) || (Math.abs(t.x - truck.p[0]) < 12 && Math.abs(t.z - truck.p[2]) < 12)); }
  if (S.mode === 'foot' && truck.up > 0.5 && Math.abs(truck.speed) > 0.25 && !truck.dog && !truck.track && !truck.lineSet && !S.said.has('rolls')) { S.said.add('rolls'); say('She is rolling. The handbrake only holds the rear wheels until the diff is locked.', 6); }
  race?.step(dt); if (S.mode === 'foot') walk(dt); const o = S.own, j = S.job; if (o && ((o.t -= dt) <= 0 || strayed(o) || S.mode !== 'foot')) { S.own = null; if (o.t <= 0) o.done(); }
  // when she is winched along while he works, he waits with the ladders until she stands still; when she is driven off, that is that
  if (j) { j.t -= dt; const over = truck.up < 0.5 && j.up > 0.5; if (over || strayed(j)) { S.job = null; S.next = !over && j.uses === 'ladders' && world.items.length && (S.wind.hand || S.wind.run) ? 'KeyB' : ''; if (!over) j.quit ? j.quit() : say(S.next ? 'The ladders wait until she stands still.' : 'Hold still while the crew is working.', 3); } else if (j.t <= 0) { S.job = null; j.done(); } } else if (S.next && Math.abs(truck.speed) < 0.15 && !S.wind.hand && !S.wind.run && (S.mode === 'drive' || S.mode === 'foot')) order(S.next); crew.update(dt); if (S.mode === 'menu') buddy?.update(dt);
  if (S.mode === 'drive' || S.mode === 'foot') { S.clock += dt; progress(dt); trouble(dt); S.hold = key.has('KeyR') && !S.own ? (S.hold || 0) + dt : 0; const w = S.hold ? null : S.own || S.job; $('recover').style.transform = `scaleX(${w ? 1 - w.t / w.all : clamp(S.hold / 1.4, 0, 1)})`; $('recover').parentNode.classList.toggle('busy', !!w); if (S.hold > 1.4) { S.hold = 0; key.delete('KeyR'); if (S.mode === 'foot') getIn(); recover(); } }
}
function cables() {
  if (right?.look.draw(right)) return;
  const T = truck, a = T.fairlead(), [l1, l2] = fx.lines; if (S.carry === 'hook') { fx.cable(l1, a, [foot.x + Math.sin(foot.yaw - 0.5) * 0.42, foot.y + 1.02, foot.z + Math.cos(foot.yaw - 0.5) * 0.42], 0.25, 60); l2.visible = false; } else if (T.lineSet) { const b = T.anchor(), n = T.lineSet.parts, over = Math.max(0, T.winch.out / n - T.lineLen()); fx.cable(l1, a, b, over, T.winch.tension); if (n > 1) fx.cable(l2, T.on(...T.S.clip), b, over, T.winch.tension); else l2.visible = false; } else l1.visible = l2.visible = false;
}
/** Puts the square of real shadows in front of the camera, where they can be seen; round the truck when the camera is far from it. It moves in whole texels, so edges stay still. */
function shade() {
  const T = truck, f = V(...T.p), X = V(0, 1, 0).cross(sunDir).normalize(), Y = sunDir.clone().cross(X), tx = 2 * SHADE / MAP; if (S.mode === 'foot' || cam.position.distanceTo(f) < 16) { const y = f.y; cam.getWorldDirection(f).setY(0).normalize().multiplyScalar(SHADE * 0.62).add(cam.position); f.y = y; }
  const q = S.nail ||= V(...T.p), on = (v, d) => { const a = q.dot(d); return a + Math.round((v.dot(d) - a) / tx) * tx; }, x = on(f, X), y = on(f, Y), t = V(...T.p); if (q.distanceTo(t) > 6) { const [a, b] = [on(t, X), on(t, Y)]; q.set(0, 0, 0).addScaledVector(X, a).addScaledVector(Y, b).addScaledVector(sunDir, t.dot(sunDir)); }      // the texels are counted from a point close by (nail). Counted from the middle of the map, they would all slide while the sun moves, and every edge would tremble
  sun.target.position.set(0, 0, 0).addScaledVector(X, x).addScaledVector(Y, y).addScaledVector(sunDir, f.dot(sunDir)); sun.position.copy(sun.target.position).addScaledVector(sunDir, 60); return { X, Y, x, y, R: SHADE };
}
/** The ring that shows where a round would land. Red: somebody stands there. */
function aim() {
  const ring = $('aim'), q = truck.gun && S.mode === 'drive' && S.cam < 3 && !S.job ? gun.mark(cam) : null; if (truck.gun) gun.draw(cam); ring.hidden = !q; if (!q) return;
  ring.style.transform = `translate(${((q[0] + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - q[1]) / 2 * innerHeight).toFixed(1)}px)`; ring.className = gun.friend ? 'no' : gun.load > 0 ? 'wait' : '';
}
/** How fast time runs past the finish line: down to a quarter within half a second, and back to normal once the sheet is up. */
const SLOW = () => lerp(1, 0.25, smooth(0, 0.5, S.slow) * (1 - smooth(5, 6.5, S.slow)));
function frame(dt) {
  const real = dt; if (S.mode === 'finish' || S.mode === 'end') { S.slow += dt; dt *= SLOW(); if (S.slow > 5 && S.mode === 'finish') end(); } else if (S.mode === 'pause' && S.back) dt = 0;      // paused, time stands still. The flicker checks set the mode by hand, without S.back: they need the wind
  const play = S.mode !== 'pause' && S.mode !== 'load'; if (play && S.mode !== 'menu') sim(dt); else if (play) { crew.update(dt); buddy?.update(dt); } weather(dt); model.update(truck, world.wet); if (!S.saved) nedModel.update(ned, world.wet); else if (nedModel.at !== S.saved) { nedModel.update(ned, world.wet); }
  const T = truck, night = T.raft?.dark ? 0 : S.lights || (S.day.dark > 0.5 ? 1 : 0); model.lights(night, T.input.brake > 0.05); { const m = model.m?.mirror; if (m) { m.color.set('#b9bfc1').multiplyScalar(lerp(0.05, 1, smooth(0.13, 0.36, S.day.A))); if (OPEN) { const q = m.userData, k = (S.damp || 0) > 0.5; q.dry ||= m.map; m.map = k ? (q.wet ||= q.rain()) : q.dry; } } } const dirt = smooth(0.3, 0.9, T.mud); const [head, spots] = night ? model.lit() : [0, 0]; beam.intensity = (200 * head + (night > 1 ? 220 * spots : 0)) * (1 - 0.55 * dirt) * (ROAM ? lerp(1, 1.9, smooth(0.30, 0.11, S.day.A)) : 1); beam.color.setRGB(1, lerp(0.81, 0.62, dirt), lerp(0.54, 0.30, dirt)); const bp = T.track ? T.on(0, 1.12, 2.2) : T.on(0, 0.95, 2.0), bt = T.on(0, 0.2, 16); beam.position.set(...bp); beam.target.position.set(...bt);      // the view in the mirrors is a painted one, so it has to be told that it is night
  camera(real); rhino?.jolt(dt); album?.before(); aim(); pilot?.draw(real); world.locate(cam.position.x, cam.position.z, camP); const cs = camP.far ? pos.s : camP.s; ground.U.uTruck.value[0].set(T.p[0], T.p[2], T.R[2], T.R[8]); ground.U.uTruck.value[1].set(ned.p[0], ned.p[2], ned.R[2], ned.R[8]); const sight = 1.8 / S.day.d; ground.update(cs, dt, cam.position, sight); ground.strew(cam.position, cs, T); feel.draw(play ? dt : 0, cam.position); const box = shade(); if (people) people.much = NOW.much; people?.update(cam, dt, S.hour, { box, high: renderer.domElement.height, gust: S.day.gust, wet: S.damp || 0, rain: S.day.rain || 0, D: S.day, sun: sunDir }); jungle.update(cam, cs, dt, S.day.gust, T.p, box, sight, OPEN && { sun, high: renderer.domElement.height, wild: { hour: S.hour, rain: S.day.rain || 0, trucks: [T, ned, ...convoy.map((c) => c.t)].map((t) => ({ x: t.p[0], z: t.p[2], vx: t.v?.[0] || 0, vz: t.v?.[2] || 0 })).concat(S.mode === 'foot' ? { x: foot.x, z: foot.z, vx: 0, vz: 0 } : [], outside().map((p) => ({ x: p.x, z: p.z, vx: 0, vz: 0 }))), horn: false, winch: T.winch.power > 0 } });      // sight: past it, the haze leaves 4 parts in 100
  litter?.update(cam, dt, { gust: S.day.gust, sun, high: renderer.domElement.height, wet: world.wet }); shingle?.update(cam, sun, NOW.much);
  if (PLAIN) { trials.T.value += dt; herd(); rhino.update(dt); convoy.forEach((c, i) => { const t = c.t; ground.U.uTruck.value[2 + i].set(t.p[0], t.p[2], t.R[2], t.R[8]); c.lights(c.lamp || (S.day.dark > 0.5 && !t.still) ? 1 : 0, t.input.brake > 0.05 && !t.still); }); trials.draw(dt, cam); }
  climb?.label(innerWidth, innerHeight); standing.look(play ? dt : 0, cam);
  for (const c of convoy) { const p = c.t.p, q = c.root.position; if (p[0] !== q.x || p[1] !== q.y || p[2] !== q.z) { c.t.moved = true; c.update(c.t, 0.4); } }      // somebody ran into it
  const sees = OPEN ? Math.min(ANDES ? 900 : 420, sight) : 130;      // in the rain nobody sees that far
  for (const c of convoy) c.root.visible = OPEN ? c.root.position.distanceTo(cam.position) < sees : Math.abs(c.s - cs) < sees; nedModel.root.visible = nedModel.root.position.distanceTo(cam.position) < sees; const zoom = Math.tan(cam.fov * RAD / 2) / 0.466; for (const c of [model, ...convoy, nedModel]) { const d = c.root.position.distanceTo(cam.position) * zoom; if (!c.lean) c.near.visible = d < 40; else if (c.root.visible) c.lean.update(d); }      // forty metres off, a shock absorber is one pixel wide
  if (play && S.mode !== 'menu') { if (OPEN) fx.clod.mesh.material.uniforms.mud.value.set(...lump(T.wheel[2].g, world.soaked)); fx.truck(T, dt, world.wet); splash.truck(T, dt); dust?.truck(T, dt, 1 - smooth(0, 0.3, S.damp || 0), S.day.rain); cables(); if (world.items.length) fx.ladders(); } if (play && (S.mode !== 'menu' || T.track || crew.seat < 1)) { crew.draw(); if (S.mode === 'menu') buddy?.draw(); } const cabin = S.cam === 2 && !S.orbit && ['drive', 'cut'].includes(S.mode === 'pause' ? S.back : S.mode) && !T.track; fx.update(play ? dt : 0, cam, world.wet, S.day.rain, scene.fog, cabin && model); splash.update(play ? dt : 0, T, cam, cabin, S.day.A, pane.P); pane.update(play && S.mode !== 'menu' ? dt : 0, T, { rain: S.day.rain, first: S.day.first, cab: cabin, cam, sky: ground.sky.material.uniforms.k.value });
  if (column && play) for (const q of column.moving) if (Math.hypot(q.t.p[0] - cam.position.x, q.t.p[2] - cam.position.z) < 300) dust.truck(q.t, dt, 1 - smooth(0, 0.3, S.damp || 0), S.day.rain);
  dust?.update(play ? dt : 0, sun, S.cam === 0 && !S.orbit && S.mode === 'drive' ? 1 : 0, S.day.gust, cam, [T, ned, ...convoy.map((c) => c.t)], renderer.domElement.height); hud(real); race?.draw(real); listen(real); finish.material.uniforms.T.value = (finish.material.uniforms.T.value + dt) % 7; renderer.setRenderTarget(rt); renderer.render(scene, cam); S.tris = renderer.info.render.triangles; S.calls = renderer.info.render.calls; if (cabin || S.cam === 1) pane.look(rt); renderer.setRenderTarget(spill); spread.render(renderer); renderer.setRenderTarget(null); finish.render(renderer); album?.after(renderer.domElement);
}
const camP = {};
/** Your co-driver, if out there on foot: for the convoy, the animals and yourself, to go round. */
const mate = { x: 0, z: 0 }, outside = () => { const p = S.mode === 'menu' ? null : crew.abroad; if (!p) return []; [mate.x, mate.z] = p; return [mate]; };
/** A small line at the bottom of the picture: what a picture takes, on average and at worst over the last second or so, how finely it is drawn, and by what. For a computer nobody can measure on, such as a friend's. The pause menu shows it, or ?ms behind the address. */
const METER = document.body.appendChild(Object.assign(document.createElement('output'), { hidden: !(/[?&]ms\b/.test(location.search) || store('ct-speed')), style: 'position:fixed;left:50%;bottom:.3rem;transform:translateX(-50%);z-index:9;padding:.1rem .6rem;border-radius:4px;background:rgb(0 0 0/.55);color:#f4e9d2;font:600 .85rem/1.4 monospace;white-space:nowrap;pointer-events:none' })), meter = { n: 0, sum: 0, most: 0, work: 0 };
function gauge(real, work) { const q = meter; q.n++; q.sum += real; q.work += work; q.most = Math.max(q.most, real); if (q.n < 60) return; METER.textContent = `${Math.round(q.n / q.sum)} pictures a second, at worst ${(1000 * q.most).toFixed(0)} ms, script ${(q.work / q.n).toFixed(1)} ms; ${pace.says()}, ${renderer.domElement.width} x ${renderer.domElement.height}, ${Math.round(S.tris / 1000)}k in ${S.calls}; ${pace.name}`; Object.assign(q, { n: 0, sum: 0, most: 0, work: 0 }); }
const graded = () => { $('grade').textContent = pace.says(); $('meter').textContent = METER.hidden ? 'Show the speed' : 'Hide the speed'; }; $('grade').onclick = () => { pace.next(); S.still = 0; graded(); }; $('meter').onclick = () => { METER.hidden = !METER.hidden; store('ct-speed', METER.hidden ? '' : 1); graded(); };
function loop(t) { requestAnimationFrame(loop); const real = (t - last) / 1000 || 0.016, dt = Math.min(0.05, real); last = t; if (S.mode === 'load' || S.stop) return; if (S.mode === 'pause' && S.still > 1 && (!S.orbit || S.orbit.rest)) return; S.still = S.mode === 'pause' ? (S.still || 0) + 1 : 0; if (!document.hidden) pace.frame(Math.min(0.12, real)); const t0 = performance.now(); frame(dt); if (!METER.hidden) gauge(real, performance.now() - t0); }      // paused: one picture is enough, until the camera is turned

// ---------- menus and input ----------
{ const k = $('keys').cloneNode(true); k.removeAttribute('id'); for (const e of k.querySelectorAll('.once')) e.remove(); $('pause').append(k); }      // the same list of controls in the pause menu
function show(id) { if (id) document.exitPointerLock?.(); for (const n of ['menu', 'pause', 'end', 'load']) $(n).hidden = n !== id; $('hud').hidden = !!id; const b = id && $(id).querySelector('.main'); if (!S.gone) b?.focus({ preventScroll: true }); }      // gone: somebody is writing a comment beside the game, and goes on doing so
function pause() { if (S.mode === 'pause') return resume(); if (S.mode !== 'drive' && S.mode !== 'foot') return; S.back = S.mode; S.mode = 'pause'; S.orbit = null; $('skip').hidden = !S.lesson; if (PLAIN) { const f = S.back === 'foot', a = world.locate(f ? foot.x : truck.p[0], f ? foot.z : truck.p[2], {}); $('pause').append(chart.svg); chart.here(a.s, a.d, f ? foot.yaw : heading()); pilot.why.textContent = ''; } graded(); show('pause'); }
function resume() { if (S.mode !== 'pause') return; S.mode = S.back; S.back = null; if (S.orbit) S.snap = 1; S.orbit = null; $('pause').classList.remove('aside'); show(null); $('view').focus(); }
/** The two of the crew: who drives while the other one is the co-driver. On the first page both stand beside the truck. */
const partner = (who) => (who === 'blond' ? 'her' : 'blond');
let buddy = null;
function together() { const who = partner(crew.fig.who); buddy ||= new Crew({ scene, world, truck, ned, model, fx, trees: jungle.trees, S, foot, look, noise, who, guest: true }); if (buddy.fig.who !== who) buddy.dress(who); if (buddy.model !== model) buddy.board(model); crew.pair = !truck.track; crew.lounge([1.46, -1.10, 0.95]); buddy.lounge([1.72, truck.track ? -2.22 : truck.S.fore - 4.44 - truck.S.bend(-2.22), 0.80]); }
const FACT91 = 'In 1991 all 17 teams drove Discoverys from Dar es Salaam to Bujumbura. Turkey won. How far the road is and how it runs is ours; what lies along it is theirs.';
function menu() { S.mode = 'menu'; S.back = null; S.practice = false; S.free = ROAM; if (PLAIN) S.hour = COMPASS ? 17.05 : 7; if (ANDES) S.hour = 9.4; reset(0); together(); const best = PLAIN ? trials.best : ROAM ? 0 : S.best, kept = PLAIN && trials.kept(), fresh = PLAIN && !best && !kept && !store('ct-learned') && !S.best; $('best').textContent = ANDES && climb?.best ? `Your best climb: ${climb.best} of ${100 * climb.list.length}` : best ? `Your best day: ${best.toLocaleString('en-US')} of ${PLAIN ? '1,600' : 800}` : fresh ? 'New here? Learn to drive takes five minutes.' : ''; if (PLAIN) $('land').textContent = fresh ? '' : FACT91; $('carry').hidden = !kept; $('carry').textContent = kept ? `Carry on: ${kept.name}` : ''; $('carry').classList.toggle('main', !!kept); const done = ROAM ? !kept : S.best || store('ct-learned'); $('go').classList.toggle('main', !!done); $('learn').classList.toggle('main', LEARN || (!done && !ROAM)); if (LEARN) $('best').textContent = ''; else if (location.hash === '#learned') { $('best').textContent = 'Practice done. Now the real day.'; window.history.replaceState(null, '', location.pathname + location.search); } show('menu'); }      // new here: the practice drive first. A day of 1991 that is not over yet comes before a new one The first page of 1991 has a low sun that shines on the truck and the two beside her: with the compass turned, that of the evening
/** how: { free } for the free roam of the savannah, { from } for a day of 1991 that was kept (trials.kept()). */
function begin(i, how = {}) { show(null); $('view').focus(); S.free = TRIAL || ANDES || (PLAIN && !!how.free); $('dayhud').hidden = $('daybar').hidden = !S.free; if (OPEN && S.free) S.hour = wished(); reset(i, how.from); S.mode = 'drive'; S.back = null; S.snap = 1; if (!sound) startSound(); if (S.who === 'deck' && !S.told) { S.told = 1; say('R2 drives, L2 brakes, the left stick steers. Everything else: tap it on the screen.', 9); } else if (how.from) say(`Carry on: ${how.from.name}. The arrow shows the way.`, 6, true); else if (ROAM && !S.told) { S.told = 1; say(PLAIN ? (S.free ? 'Everything is open, the road to the lake as well. The hour and the rain are up to you. [P] shows the map: choose a number there, and the arrow leads to it.' : 'Nine trials, in whatever order you like. Then through the gate, where the road to Burundi begins. The arrow leads to the nearest one. [P] shows the map: choose another there, and it leads to that.') : ANDES ? 'Seven hundred metres to the pass, and the road climbs all the way. The drop is on your left.' : 'Hill climbs straight on, the circuit to the right. [P] shows the map: choose a name there, and an arrow leads to it.', ANDES ? 6 : 9, true); } }
/** The time of day in the free roam: it runs by itself, or stands where one of the two sliders was put, the small one under the clock or the one in the pause menu. */
const HOURS = [$('hour'), $('hour2')], FLOWS = [$('flow'), $('flow2')], POURS = [$('pour'), $('pour2')], showHour = () => { POURS[0].textContent = S.pour ? 'Dry' : 'Rain'; POURS[1].textContent = S.pour ? 'Dry' : 'Rain'; for (const q of HOURS) if (S.grab !== q) q.value = S.hour; $('clock2').textContent = clockOf(S.hour); FLOWS[0].textContent = S.flow ? 'Hold' : 'Run'; FLOWS[1].textContent = S.flow ? 'Hold' : 'Run'; };
const HOURKEY = PLAIN ? 'ct-hour-91' : ANDES ? 'ct-hour-94' : 'ct-hour', FLOWKEY = PLAIN ? 'ct-flow-91' : ANDES ? 'ct-flow-94' : 'ct-flow', wished = () => { const h = parseFloat(store(HOURKEY)); return h >= 0 && h <= 24 ? h : ANDES ? 9 : 7; }; S.hour = wished();      // the first time: early in the morning, with long shadows and mist
 S.flow = store(FLOWKEY) !== '0'; if (ROAM) {
  for (const q of HOURS) { q.oninput = () => { S.grab = q; S.hour = q.value % 24; S.still = 0; showHour(); }; q.onchange = () => { S.grab = null; S.hour = q.value % 24; S.still = 0; store(HOURKEY, S.hour.toFixed(2)); if (q === HOURS[0]) $('view').focus(); }; }
  for (const b of FLOWS) b.onclick = () => { S.flow = !S.flow; store(FLOWKEY, S.flow ? '1' : '0'); store(HOURKEY, S.hour.toFixed(2)); S.still = 0; showHour(); if (b === FLOWS[0]) $('view').focus(); }; for (const b of POURS) b.onclick = () => { S.pour = !S.pour; S.weather.course(SOON, GONE); S.still = 0; showHour(); if (b === POURS[0]) $('view').focus(); }; $('dayhud').hidden = $('daybar').hidden = false; showHour(); }
const vol = $('vol'), level = () => sound?.level(S.mute ? 0 : vol.value ** 2); vol.value = store('ct-vol') ?? 1; vol.oninput = () => { S.mute = false; level(); store('ct-vol', vol.value); }; $('hud').classList.toggle('bare', !!store('ct-bare'));
async function startSound() { try { sound = new Sound(); await sound.start(await tapes.catch((e) => { console.warn(e.message, 'so the engine is silent'); return null; })); level(); } catch (e) { console.error(e); sound = null; say('The sound could not start. The game runs without it.', 5); } }
/** L1 and R1 of a pad wind the cable. While none is out, they are free for something else. */
const spare = (k) => (truck?.lineSet ? k : k === 'KeyG' ? 'KeyJ' : k === 'KeyT' && truck?.gun ? 'KeyF' : k === 'KeyT' && PLAIN ? 'KeyU' : k);
/** A key goes down, or a button of the pad that stands for it. */
const press = (code) => { key.add(code); if (code === 'KeyR') S.glance = performance.now(); if (S.mode !== 'cut') tap(code); hit({ Gas: 'KeyW', Brake: 'KeyS' }[code] || code); }, hit = (code) => { if (S.lesson && code) for (const b of $('lText').querySelectorAll('kbd')) if (b.dataset.key.split(' ').includes(code)) b.classList.add('hit'); };
/** The View button of a pad or a Steam Deck is the rescue as long as it is held; a short press switches the small map. */
const glance = (code) => { if (code === 'KeyR' && performance.now() - S.glance < 300 && !S.lesson && (S.mode === 'drive' || S.mode === 'foot')) tap('KeyN'); };
/** The key that counts: on a Steam Deck, Enter and the like stand for something else at the wheel and on foot. */
const meant = (e) => { const c = DECK && ['drive', 'foot', 'cut'].includes(S.mode) && (S.who || e.code !== 'Tab') && DECK_KEYS[e.code]; return c ? spare(c) : e.code; };
addEventListener('keydown', (e) => { const c = meant(e), own = DECK && (c !== e.code || /^Arrow/.test(c)); if (!own && (e.metaKey || e.ctrlKey || e.altKey)) return; if (!DECK || /^Key[^WASDERF]$/.test(e.code)) caps(''); else if (S.who) caps('deck');      // a letter that no button of a Deck sends: somebody has a real keyboard
  if ((S.mode === 'cut' || S.mode === 'finish') && (own || /^(Space|Tab|Arrow)/.test(c))) e.preventDefault(); if (S.mode === 'cut' && !e.repeat) key.add(c);      // pressed while the screen is black: it counts when she can drive again
  if (S.mode === 'drive' || S.mode === 'foot') { if (own || ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(c)) e.preventDefault(); const n = { Equal: 1, NumpadAdd: 1, Minus: -1, NumpadSubtract: -1 }[c] ?? { '+': 1, '-': -1 }[e.key]; if (n && S.mode === 'drive') { e.preventDefault(); nudge(n); } else if (!e.repeat) press(c); if (n) hit(c); }
  else if (S.mode === 'pause' && !e.repeat && (c === 'KeyP' || c === 'Escape')) resume(); else if (own) { const box = document.querySelector('.panel:not([hidden]):not(#load)'); if (box) { e.preventDefault(); move(box, (c === 'ArrowRight') - (c === 'ArrowLeft'), (c === 'ArrowDown') - (c === 'ArrowUp')); } } });
let since = ''; addEventListener('keydown', (e) => { if (!e.repeat) since = S.mode; else if ((['Enter', 'NumpadEnter', 'Space'].includes(e.code) && e.target.closest?.('.panel')) || (/^(Arrow|Page|Space)/.test(e.code) && since !== S.mode)) e.preventDefault(); }, true);      // still held down when a menu comes up, like the hand brake across the finish line: that is not meant for its button
addEventListener('keydown', (e) => { if (S.mode === 'finish' && S.slow > 0.6 && !e.repeat && ['Enter', 'Space', 'Escape'].includes(e.code)) { e.preventDefault(); end(); } });      // straight to the sheet
addEventListener('keydown', (e) => { if (S.mode === 'menu' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && konami((DECK && { Escape: 'KeyB', Enter: 'KeyA' }[e.code]) || e.code)) e.preventDefault(); });
addEventListener('beforeunload', (e) => { if (!['load', 'menu', 'finish', 'end'].includes(S.mode)) e.preventDefault(); });      // Shift+W is gentle throttle, and on Windows Ctrl+W closes the tab: ask before a day is lost
// the graphics driver has started anew (an update, sleep): what was drawn once and kept has to be drawn again
renderer.domElement.addEventListener('webglcontextlost', () => { if (S.mode !== 'pause') pause(); });
renderer.domElement.addEventListener('webglcontextrestored', () => { if (!window.ready) return location.reload(); ground.again?.(); ground.refresh(); jungle.again(renderer); capture(); pane.clear(truck.mud, 0); S.still = 0; });
addEventListener('keyup', (e) => { const d = DECK && DECK_KEYS[e.code]; if (d && S.who === 'deck') glance(d); for (const c of [e.code, d, { KeyG: 'KeyJ', KeyT: 'KeyF' }[d]]) key.delete(c); if (DECK && e.code === 'AltLeft') e.preventDefault(); }); addEventListener('blur', () => { S.gone = true; key.clear(); if (S.mode !== 'pause') pause(); }); const back = () => { if (!S.gone) return; S.gone = false; const box = document.querySelector('.panel:not([hidden])'); if (box && !box.contains(document.activeElement)) box.querySelector('.main')?.focus({ preventScroll: true }); }; for (const n of ['focus', 'keydown', 'pointerdown']) addEventListener(n, back, true);
for (const box of document.querySelectorAll('.panel')) box.addEventListener('mousedown', (e) => { if (e.target.closest('button, select, input, summary, a, code')) return; e.preventDefault(); const a = document.activeElement; (box !== a && box.contains(a) ? a : box.querySelector('.main'))?.focus({ preventScroll: true }); });      // a click on the text of a menu does not take the focus off its button
/** Paused, the camera goes round the truck from where it is. From inside the cab it starts behind her. */
const orbit = () => { S.still = 0; if (S.orbit || S.back !== 'drive') return S.orbit; const v = cam.position.clone().sub(V(...truck.p)).sub(V(0, 0.45, 0)), D = v.length(), out = D > 3; return S.orbit = { a: out ? Math.atan2(v.x, v.z) : heading() + Math.PI, up: out ? Math.asin(v.y / D) : 0.25, D: out ? clamp(D, 3.4, 16) : 6.5 }; };
const turn = (dx, dy) => { if (S.mode === 'pause') { const o = orbit(); if (o) { o.rest = false; o.a -= dx * 0.005; o.up = clamp(o.up + dy * 0.004, -0.15, 1.5); } } if (S.mode === 'foot' || (S.mode === 'pause' && S.back === 'foot')) { foot.yaw -= dx * 0.0024; foot.pitch = clamp(foot.pitch - dy * 0.0024, -1.35, 1.2); } else if (S.mode === 'drive') { look.t = 0; if (S.cam === 0) { look.x -= dx * 0.004; look.y = clamp(look.y + dy * 0.003, -0.36, 1.06); } else { look.x = truck.gun && S.cam === 2 ? look.x - dx * 0.0026 : clamp(look.x - dx * 0.0026, -2.6, 2.6); look.y = clamp(look.y - dy * 0.0026, -0.9, 0.7); } } };
$('view').addEventListener('contextmenu', (e) => e.preventDefault());
$('view').addEventListener('pointerdown', (e) => { if (S.mode === 'drive' && truck.gun && document.pointerLockElement) { fire.held = true; gun.want = 0.12; } else if ((S.mode === 'drive' || S.mode === 'foot') && e.pointerType === 'mouse' && !DECK && !S.pad) $('view').requestPointerLock?.()?.catch?.(() => {}); });      // the first click catches the mouse, the next ones fire
for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, () => { fire.held = false; });
// a drag counts while paused if it began on the picture or on the empty part of the menu, not on a button, the slider or the scroll bar; the menu makes room as long as it lasts
let held = false; const aside = (on) => $('pause').classList.toggle('aside', on);
addEventListener('pointerdown', (e) => { held = e.target === $('view') || (e.target === $('pause') && e.offsetX < $('pause').clientWidth); if (held && S.mode === 'pause') { e.preventDefault(); aside(true); } }); for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, () => aside(false));
const zoom = (k) => { if (S.mode !== 'pause') return; const o = orbit(); if (o) { o.rest = false; o.D = clamp(o.D * Math.exp(k), 3.4, 16); } };
$('view').addEventListener('wheel', (e) => { if (S.mode !== 'menu' && S.mode !== 'end') e.preventDefault(); zoom(clamp(e.deltaY, -100, 100) * 0.0015); }, { passive: false });      // or the page the game is part of would scroll away
addEventListener('pointermove', (e) => { if (DECK && e.pointerType === 'mouse' && S.mode !== 'pause') { if (Math.abs(e.movementX) + Math.abs(e.movementY) < 160) turn(e.movementX, e.movementY); } else if (document.pointerLockElement || (e.buttons & 1 && held)) turn(e.movementX, e.movementY); });      // a Deck: its right stick is the mouse, and the pointer has to stay free for the buttons on the screen. A leap is a tap somewhere else
const KEY_OF = { '+': 'Equal', '−': 'Minus', Space: 'Space', Tab: 'Tab', ',': 'Comma', '.': 'Period' }; fingers({ view: $('view'), hud: $('hud'), real: DECK, on: () => DECK && !S.pad && ['drive', 'foot', 'cut'].includes(S.mode), code: (k) => KEY_OF[k] || 'Key' + k, press, release: (c) => key.delete(c), nudge: (n) => { if (S.mode === 'drive') { nudge(n); hit(n > 0 ? 'Equal' : 'Minus'); } }, look: turn });
addEventListener('pointerdown', (e) => { if (!DECK && e.pointerType === 'touch' && /Linux/.test(navigator.userAgent) && !/Android|CrOS/.test(navigator.userAgent)) { DECK = true; caps('deck'); } }, true); if (DECK) caps('deck');
gamepad({ mode: () => S.mode, as: spare, code: konami, press, release: (code) => { key.delete(code); glance(code); }, nudge, turn, zoom, aside, hit, used: (b) => { if (b) back(); caps('pad'); if (b) sound?.wake(); }, back: (b) => { if (S.mode === 'pause') resume(); else if (S.mode === 'finish') { if (S.slow > 0.6) end(); } else if (S.mode === 'end' && b === 1) menu(); } });
for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => sound?.wake());
for (const n of ['mousedown', 'mouseup', 'auxclick']) addEventListener(n, (e) => { if (DECK && e.button > 2) e.preventDefault(); });      // Steam's layout for browsers gives B and L1 the mouse's Back, and that would leave the game
$('copy').onclick = () => { const r = document.createRange(), s = getSelection(); r.selectNodeContents($('cmd')); s.removeAllRanges(); s.addRange(r); $('copy').textContent = document.execCommand('copy') ? 'Copied' : 'Now Ctrl+C'; };
$('go').onclick = () => begin(0); $('resume').onclick = resume; $('skip').onclick = () => { resume(); teach(S.lesson.i + 1); }; $('restart').onclick = () => S.lesson ? learn(S.lesson.i) : begin(STAGES.findIndex((q) => q.id === STAGES[S.stage].id), { free: S.free }); $('quit').onclick = () => (LEARN ? visit('') : menu()); for (const b of document.querySelectorAll('.full')) { b.hidden = !document.fullscreenEnabled; b.onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); } $('again').onclick = () => begin(0); $('carry').onclick = () => begin(0, { from: trials.kept() }); $('onward').onclick = onward; $('lapagain').onclick = () => begin(0, { from: { ...trials.over, lap: true, name: 'The last lap' } }); $('home').onclick = menu;
for (const q of STAGES.slice(1)) { const o = document.createElement('option'); o.value = q.id; o.textContent = q.name; $('pick').append(o); } $('try').onclick = () => begin(STAGES.findIndex((q) => q.id === $('pick').value));

/** After the sheet of 1991: she drives on from where she stands, and from now on everything is open. */
function onward() { S.free = true; $('dayhud').hidden = $('daybar').hidden = false; showHour(); S.mode = 'drive'; S.back = null; S.snap = 1; S.held = 1; show(null); $('view').focus(); trials.gone = trials.shut = false; trials.mark(); say('Everything is open now. The hour and the rain are up to you.', 6); }
/** Another country, or the practice drive: the address says which one (world.js), and the page loads again. */
function visit(to) { S.mode = 'menu'; S.gone = 0; location.hash = to; location.reload(); }
addEventListener('hashchange', () => { if (S.mode !== 'menu' || !document.hidden) location.reload(); });      // Back in the browser: the address says which map it is
$('roam').onclick = () => (PLAIN ? begin(0, { free: true }) : visit(TRIAL ? 'sabah' : LEARN || ANDES ? '' : 'trial')); for (const [id, to, on] of [['plain', '', PLAIN], ['sabah', 'sabah', !ROAM && !LEARN], ['andes', 'andes', ANDES]]) $(id).onclick = () => { if (!on) visit(to); }; $('learn').onclick = () => (PLAIN ? visit('learn') : learn());      // the practice drive lies in the mud of Sabah, and whoever comes from Tanzania goes back there
if (LEARN) { for (const id of ['go', 'pickrow']) $(id).hidden = true; $('learn').textContent = 'Begin'; $('roam').textContent = 'Back'; $('land').textContent = ''; $('lead').textContent = 'Fourteen short lessons on a muddy track in Borneo: pedals, gears, winch, ladders, and what to do on foot. About five minutes, and nothing counts. Afterwards you are back in Tanzania.'; }
if (ROAM) { if (TRIAL) for (const q of document.querySelectorAll('#pause span, #menu span')) if (!q.children.length) q.textContent = q.textContent.replace(' (costs points)', ''); $('learn').hidden = TRIAL || ANDES; $('pickrow').hidden = true; $('land').textContent = '';      // empty, not hidden: the last line of a panel keeps it centred
  if (PLAIN) { for (const box of document.querySelectorAll('.keys')) { const L = [...box.children], before = (cls, text) => L.find((q) => q.tagName === 'H3' && q.classList.contains(cls) && q.textContent === text); for (const [cls, key, at] of [['kb', 'U', before('kb', 'Look and listen')], ['gp', 'R1, no cable out', before('gp', 'On foot')], ['dk', 'R1, no cable out', before('gp', 'Drive')]]) for (const [tag, t] of [['b', key], ['span', 'At a stop: let some air out for sand, mud and rock, or pump the tyres up again. The same key digs her free, and changes a burst wheel']]) { const q = document.createElement(tag); q.className = cls; q.textContent = t; box.insertBefore(q, at || null); } } }
  if (TRIAL || ANDES) { $('go').textContent = 'Drive'; $('roam').textContent = TRIAL ? 'Back to the trail' : 'Back to Tanzania'; } $('again').classList.toggle('main', !PLAIN); $('onward').hidden = !PLAIN; $('onward').classList.toggle('main', PLAIN); $('lead').textContent = ANDES ? 'Argentina, April 1994, nine in the morning, six degrees below zero. Seven hundred metres of gravel lead up to the pass at 4,895 metres: a wall on one side, nothing on the other, and half the air there is at the sea.' : PLAIN ? 'Tanzania, May 1991. The rains are late. Nine trials lie on the plain, in whatever order you like. Behind its gate the road to Burundi begins, and at its end lies the lake.' : 'An old log yard beside the trail, cut to pieces by years of rain. Three hill climbs over half-buried logs, the last with a bank that only the winch gets you over, an axle twister, a bridge of bare trunks, ruts, a bog and two fords. And a circuit round it all: cross the line, and the clock runs.'; $('restart').textContent = PLAIN ? 'From the beginning' : 'Start again'; }

// ---------- which truck ----------
/** Under what name the browser remembers which vehicle was chosen. In 1991 every team drove a Discovery, so that is what one starts with there. */
const OWN = PLAIN || LEARN ? 'ct-truck-91' : ANDES ? 'ct-truck-94' : 'ct-truck';
const fleet = {}, ABOUT = { 110: 'The long one. Carries the most, and turns the widest.', 90: 'Short and light. Turns tightest and clears humps the others scrape on.', disco: PLAIN ? 'What every team drove here in 1991. Soft springs, and quicker in high range.' : ANDES ? 'What every team drove here in 1994. Soft springs, and quicker in high range.' : 'What the teams really drove here in 1993. Soft springs, and quicker in high range.', wildcat: 'A desert racer that took a wrong turn on the way to Dakar. V8, long legs, no patience.', scimitar: 'Not a truck at all: tracks, a big slow diesel and a 30 mm gun. She turns on the spot. Look where you want to shoot, then press [F].' }, SECRET = Object.keys(KINDS).filter((k) => KINDS[k].secret);
/** The row of buttons on the first page. */
function garage(list = ['110', '90', 'disco', ...(store('ct-secret') ? SECRET : [])]) {
  const row = $('trucks'); for (const k of list) { const b = document.createElement('button'); b.className = 'btn'; b.dataset.kind = k; b.textContent = KINDS[k].name; b.onclick = () => board(k); row.append(b); } marked();
}
/** Up, up, down, down, left, right, left, right, B, A on the first page: the vehicles that were never here. */
const CODE = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA']; let typed = [];
function konami(code) { if (S.mode !== 'menu') return false; typed = [...typed, code].slice(-CODE.length); if (typed.join() !== CODE.join() || store('ct-secret') || $('trucks').children.length > 3) return false; store('ct-secret', 1); garage(SECRET); for (const b of [...$('trucks').children].slice(3)) b.classList.add('new'); $('about').textContent = 'Somebody left the back gate open. There is more in the garage now.'; return true; }
/** The two co-drivers: who it is, and a line about them. */
const MATE = 'ct-mate', MATES = { him: ['The man with the hat', 'the man with the hat. Nobody has ever seen his face.'], her: ['The one with the orange hair', 'small, strong and sunny. Every flower on her arms is a trip.'], blond: ['The one with the long blond hair', 'floppy hat, long hair, both thumbs up. Nothing gets him down.'] }, mateIs = () => { const k = store(MATE); return k in MATES ? k : 'him'; };
{ const row = $('mates'), text = $('matetext'); for (const [k, [name]] of Object.entries(MATES)) { const b = document.createElement('button'), i = new Image(); b.type = 'button'; b.className = 'mate'; b.dataset.who = k; b.title = name; b.setAttribute('aria-label', name); i.src = `assets/crew/${k}.jpg`; i.alt = ''; b.append(i); b.onclick = () => { store(MATE, k); crew.dress(k); known(); together(); }; row.insertBefore(b, text); } }
const known = () => { const k = crew?.fig.who || mateIs(); for (const b of $('mates').querySelectorAll('.mate')) b.setAttribute('aria-pressed', b.dataset.who === k); $('matetext').textContent = `Your co-driver: ${MATES[k][1]}`; };
const marked = () => { known(); for (const b of $('trucks').children) b.setAttribute('aria-pressed', b.dataset.kind === truck.S.kind); $('about').textContent = said(ABOUT[truck.S.kind]); };
const build = (team, kind) => new (kind === 'scimitar' ? Scimitar : Defender)(team, kind);
/** Gives a truck its lean doubles, for its shadow and for the distance (lean.js). The tank does without. */
const slim = (m) => { if (m.lean || !m.axles) return m; m.lean = new Lean(m, { skin: () => leanSkin(m.U), shadow: shadowOf(m.U) }); m.m.lean = m.lean.skin; return m; }, models = () => [model, nedModel, ...convoy];
/** The gun, for the one that has it. */
function arm() { if (truck.track) gun ||= new Gun({ scene, world, fx, noise, say }); if (gun) { gun.board(truck); gun.landed = (x, z) => { standing.burst(x, z); if (PLAIN) jungle.herds.burst(x, z); rhino?.w.burst(x, z); }; } else truck.gun = null; if (PLAIN && gun) { gun.beast = () => { const o = rhino?.old?.w; return o?.here && o.stage ? { x: o.x, y: o.y, z: o.z, r: 1.6, h: 3.3 } : null; }; gun.struck = (at) => { noise('rhclang', 0.7, at); if (rhino.old.w.shake < 0.2) rhino.old.w.shake = 1.1; }; } if (PLAIN && gun) gun.scatter = (p, d, far) => Math.max(jungle.herds.leap(p, d, far), rhino?.w.leapAside(p, d, far) || 0); }
function board(k) {
  if (k === truck.S.kind) return; store(OWN, k); const fresh = !fleet[k], m = fleet[k] ||= slim(build('USA', k)); scene.remove(model.root); model = m; scene.add(m.root); truck.become(k); arm(); crew.board(m); pane.fit(m); pane.clear(truck.mud, dew());
  if (fresh) for (const q of Object.values(m.m)) if (q.isMeshStandardMaterial) { shiny.push(q); q.envMap = envRT.texture; q.envMapIntensity = 0.9; }
  marked(); menu();
}

// ---------- getting everything ready ----------
async function load() {
  const step = (t, k) => { $('what').textContent = t; loaded(k); $('bar').style.transform = `scaleX(${k})`; return new Promise((r) => setTimeout(r, 20)); };
  tapes = recording(); tapes.catch(() => {}); const get = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`${u} is missing (${r.status})`); return r.arrayBuffer(); }, soon = (p) => { p.catch(() => {}); return p; }, dem = !OPEN && soon(get('assets/dem.bin')), peaks = ANDES && soon(get('assets/andes.bin')), sheds = TRIAL && soon(get('assets/yard.bin')), dome = soon(new HDRLoader().loadAsync('assets/sky.hdr')), making = () => { for (const q of mirrors()) if (!q.envMap) { q.envMap = envRT.texture; q.envMapIntensity = 0.9; q.needsUpdate = true; } renderer.setRenderTarget(rt); renderer.compile(scene, cam); renderer.setRenderTarget(null); renderer.getContext().flush(); }; if (OPEN) early(renderer, (ANDES ? high : paints)(DECK));      // making: the driver begins with the shaders of everything that is there by now
  // the trucks come first: their shaders are the longest of all, and the driver translates them beside the script while that lays the land. For that they need the same lamps and the same haze as later on, and something to reflect: without it they would be others
  await step('Loading the truck', 0.05); const own = store(OWN), mine = KINDS[own] && (!KINDS[own].secret || store('ct-secret')) ? own : OPEN || LEARN ? 'disco' : '110', theirs = OPEN ? 'disco' : '110', STAND = ANDES ? [['SUPPORT', andes.PASS + 5, 3.4, 0.1], ['FRA', andes.PASS + 13, 3.2, -0.05]].map(([t, u, v, a]) => { const p = andes.place(u, v); return [t, p.s, p.d, p.yaw + a]; }) : PLAIN ? [['SUPPORT', 88, 11], ['FRA', 97, 11.5]] : TRIAL ? [['FRA', 88, 11], ['SUPPORT', 97, 11.5]] : [['FRA', 47, 3.55], ['SUPPORT', 55.5, 3.5], ['SUPPORT', 1303, 3.5], ['FRA', 1311, -3.5]]; pmrem = new THREE.PMREMGenerator(renderer); envRT = pmrem.fromScene(new THREE.Scene(), 0.02, 0.3, 3000, { size: 128 });
  model = fleet[mine] = slim(build('USA', mine)); nedModel = slim(new Defender('NED', theirs)); const cars = STAND.map(([team]) => slim(new Defender(team, team === 'FRA' ? 'disco' : '110'))); for (const q of [model, nedModel, ...cars]) { scene.add(q.root); for (const k of Object.values(q.m)) if (k.isMeshStandardMaterial) { shiny.push(k); k.envMap = envRT.texture; k.envMapIntensity = 0.9; } } making(); await step('Reading the ground', 0.12);
  if (ANDES) andes.feed(await peaks); world = ANDES ? new andes.Andes() : PLAIN ? new savannah.Savannah() : new World(await dem, TRIAL && await sheds); if (!OPEN) { soft0 = world.soft.slice(); churn0 = world.churn.slice(); } world.near2 = [];
  await step('Laying the track', 0.2); const hdr = await dome; ground = ANDES ? new Puna(world, renderer, DECK) : PLAIN ? new Plain(world, renderer, DECK) : new Ground(world); await ground.load(hdr); scene.add(ground.group); shiny.push(...(ground.lumber?.mats || []));
  await step(OPEN ? 'Growing the grass' : 'Growing the forest', 0.4); jungle = ANDES ? new Ichu(world, ground) : PLAIN ? new Bush(world, ground) : new Jungle(world); if (PLAIN) { people = new People({ S, world, jungle, trucks: () => [truck, ned, ...convoy.map((c) => c.t)], walker: () => (S.mode === 'foot' ? foot : null), chat }); scene.add(people.group); } await jungle.load(renderer); scene.add(jungle.group);
  litter = new Litter({ world, jungle, ground, noise, much: NOW.much }); scene.add(litter.group); if (ANDES) { shingle = new Shingle(ground, ground.U.uTruck); scene.add(shingle.group); } making();
  await step('Waking the crew', 0.7); truck = new Truck(world, window.VESim, mine); ned = new Truck(world, window.VESim, theirs); truck.others = [ned]; fx = new Fx(scene, world, model.ladders[0]); bolt = new Bolt(scene); splash = new Splash(scene, world, fx); if (!OPEN) hold(ground.river.material); dust = new Dust(scene, world, fx.air, ground.U.uSun); arm(); pane = new Pane(renderer, DECK); pane.fit(model); loose = new Loose(scene, world); crew = new Crew({ scene, world, truck, ned, model, fx, trees: jungle.trees, S, foot, look, noise , who: mateIs(), other: partner }); shiny.push(crew.mat); if (PLAIN) air = new Air({ S, world, truck, crew, dust, job, say, chat, noise, wall: () => steps?.before(truck, 2) }); world.keeps = (t) => t === S.tree || !!S.job;      // the tree her cable is on, and any tree while somebody works out there: those the tank does not push over
  for (const [i, [team, s, d, yaw]] of STAND.entries()) { const its = team === 'FRA' ? 'disco' : '110', t = new Truck(world, window.VESim, its), m = cars[i]; t.mud = s > 900 ? 0.8 : OPEN ? 0.06 : 0.3; t.dust = OPEN ? 0.7 : 0; t.fresh = 0; truck.others.push(t); Object.assign(m, { t, s, d, yaw }); dress(m); m.lights(s > 900 ? 2 : 0, 0); convoy.push(m); if (ANDES) { solid(t); continue; } const a = world.at(s, d); for (const e of [-1.4, 0, 1.4]) world.trunks.push({ x: a.x + a.tx * e, z: a.z + a.tz * e, r: 0.8, s, d, solid: 1, of: t, e }); }
  for (const c of convoy) c.t.others = truck.others.filter((t) => t !== c.t && t !== ned); if (PLAIN) column = new Convoy(world, convoy, truck, ned, () => [...(S.mode === 'foot' ? [foot] : []), ...outside()], (s, d) => trials?.course(s, d)); feel = new Feel({ world, truck, ned, convoy, jungle, dust, noise }, () => [...(S.mode === 'foot' ? [foot] : []), ...outside()]); air?.watch(column);
  grime = new Grime(world, dust, () => [[truck, model], [ned, nedModel], ...convoy.map((c) => [c.t, c])]);
  shadowsOnly(scene, sun, () => models().filter((m) => m.lean).map((m) => m.lean));
  furniture(); right = new Right({ S, world, truck, foot, crew, say, barred: () => spans(), noise, off: unhook, job, hills: PLAIN ? savannah.MOUNDS : [], look: new Sling({ scene, world, truck, foot, S, cam, fx, crew, noise, model: () => model }) }); if (ROAM && !ANDES) pilot = new Pilot({ S, world, truck, foot, cam, trials, store, chat, trees: () => (PLAIN ? jungle.grove.trees : jungle.trees), trucks: () => [...(S.cam === 1 || S.cam === 2 ? [] : [truck]), ...truck.others] }); if (ROAM && !ANDES) steps = new Steps({ S, world, say, lumber: ground.lumber }); if (TRIAL) { race = new Race({ S, scene, world, cam, renderer, rt, truck, foot, store, say, make: build }); side = new Trackside({ scene, world, ground, jungle, shiny, noise }); } for (const m of mirrors()) { m.envMap = envRT.texture; m.envMapIntensity = 0.9; } world.locate(world.at(ROUTE.start).x, world.at(ROUTE.start).z, pos); S.best = +store('ct-best') || 0;
  await step('Warming the glow plugs', 0.85); menu(); S.mode = 'load'; show('load'); camera(0.016); renderer.setRenderTarget(rt); const warm = renderer.compileAsync(scene, cam); renderer.setRenderTarget(null); await warm; cold = false; capture(); spent(); pane.look(rt);      // everything is made side by side, and with something to reflect from the start: a material without it is another shader. Only then the first look round
  renderer.setRenderTarget(null); S.mode = 'menu'; show('menu'); await step('', 1); garage(); window.ready = true;
}
function furniture() {                                                        // what gives way when she touches it: standing.js. Here the gates of the side slope and the banners, the rest is in trials.js
  standing = new Standing({ scene, world, shiny, sound: noise, touch: touched, puff: (x, y, z, a) => dust?.add(x, y + 0.1, z, 0, 0.4, 0, 0.5, DUSTY.earth[0], 0.45 * a * (1 - (S.damp || 0)), y, 1.4 + a, 1.6) }); trucks.push(truck, ned, ...convoy.map((c) => c.t));
  if (PLAIN) album = new Album({ world, truck, cam, S, sun: sunDir, front: (far) => { const by = (q) => Math.hypot(q.x - truck.p[0], q.z - truck.p[2]) < far; return { bushes: jungle.grove.trees.filter((t) => t.kind === 3 && by(t)), things: [...jungle.grove.trees.filter(by).map((t) => ({ x: t.x, z: t.z, r: t.kind === 3 ? 0.62 * t.w : t.kind === 5 ? 0.36 * t.h : t.r + 0.1 })), ...trials.things.filter(by), ...world.trunks.filter((q) => (q.of || q.rock) && by(q)).map((q) => ({ x: q.x, z: q.z, r: q.rock ? q.r * 1.2 : 1.5 }))] }; } });      // front: what could stand in front of him
  if (PLAIN) trials = new Trials({ S, world, truck, ned, foot, convoy, scene, shiny, chart, sun, cam, renderer, rt, store, make: build, stand: standing, herds: () => jungle.herds, trees: () => jungle.grove.trees, go: { say: (t, len, big) => { if (big || !mute()) say(t, len, big); }, chat, brief, noise, cut, job, points, leave: cross, busy: () => (S.big && S.sayT > 0) || album.left > 0 || mute(), clear: () => { S.pour = false; }, done: (more) => { const q = S.task.stage; finishTask(more); if (q.id === 'rain') S.pour = false; }, frame: (h) => album.frame(h), click: (h, name) => { noise('shutter', 1.7, null, { g: 1 }); album.shoot(h, name); },
    lamp: (from, to, strength) => { beam.position.set(...from); beam.target.position.set(...to); beam.intensity = strength; }, soak: (t) => { world.rained = t; world.top = Math.min(t, 60); renew(world); }, set: (p) => { tidy(); put(p); },
    /** One of the two trucks of the convoy waits at p with its lamps on, or stands where it stood in the morning. */
    wait: (k, p) => { column.off = true; const c = column.cars[k].c, t = c.t; c.lamp = !!p; if (!p) return c.t.moved && dress(c); t.place(p.s, p.d, p.yaw); t.extra = null; t.awake = 0; t.moved = true; if (S.mode === 'drive') { t.still = false; settle(t, 1); calm.push([t, c, 200]); } else { settle(t, 200); t.still = true; c.update(t, 0.4); } } } });
  if (PLAIN) { rhino = new Rhino({ scene, world, truck, foot, S, cam, sun, sward: jungle.sward.U, trees: jungle.grove.trees, posts: jungle.posts(), dust, fx, noise, chat, say, ear, album, crew, outside, busy: () => !!trials.run, model: () => model }); jungle.herds.rhino = rhino.w; }
  if (PLAIN) column.closed = () => trials.squall.gate;      // as long as the storm of the first trial is about, no truck of the convoy drives on to its course
  if (!ROAM) for (const [s, c] of GATES) for (const e of [GW, -GW]) standing.pole(s, c + e, { of: 'side', pen: 10 });
  const over = (s, e) => { const road = PLAIN && (s > GATE ? world.lines.west : world.lines.road); if (!road) return world.at(s, e); const i = road.S.findIndex((v) => v > s), a = world.at(road.S[i] - road.TD[i] * e, road.D[i] + road.TS[i] * e); return { ...a, yaw: a.yaw + Math.atan2(road.TD[i], road.TS[i]) }; };      // the poles on either side of the road, wherever that runs
  if (PLAIN) ground.strand.nets(standing);
  if (ANDES) thin = new Thin({ S, truck, say, chat, wind: () => { const a = 0.9 + 0.3 * Math.sin(S.play * 0.05); return [-Math.cos(a) * 0.9, Math.sin(a) * 0.9]; }, puff: (x, y, z, T) => dust.add(x, y, z, 0.5 * T.v[0] + 0.6 * (Math.random() - 0.5), 1.6 + Math.random(), 0.5 * T.v[2] + 0.6 * (Math.random() - 0.5), 0.18, [0.86, 0.88, 0.90], 0.34, y - 1, 1.8, 1.4) });
  if (ANDES) { const [l, r] = [4.4, -3.2].map((e) => { const p = andes.place(34, e); return world.at(p.s, p.d); }); standing.banner('ARGENTINA  PARAGUAY  CHILE  1994', [l.x, l.z], [r.x, r.z]); album = new Album({ world, truck, cam, S, sun: sunDir, where: 'Argentina, April 1994' }); climb = new Climb({ S, world, truck, foot, cam, album, store, noise, chat, brief, stand: standing, say: (t, len) => say(t, len, true), done: finishTask }); standing.raise(); return; }
  for (const [s, t] of [[PLAIN ? 81 : ROAM ? 94 : 72, PLAIN ? 'TANZANIA  BURUNDI  1991' : 'SABAH  MALAYSIA  1993'], PLAIN ? [GATE, 'BURUNDI'] : [1317, 'LOST WORLD CAMP'], ...(PLAIN ? [[null, 'YOU MADE IT']] : [])].slice(0, TRIAL ? 1 : 3)) { const [l, r] = [5, -5].map((e) => (s === null ? trials.place(0, e) : over(s, e))); standing.banner(t, [l.x, l.z], [r.x, r.z]); } standing.raise();
}
/** For testing: drive the clock by hand and jump about. */
window.G = { S, scene, cam, renderer, rt, pace, begin, sim, get climb() { return climb; }, get thin() { return thin; }, get world() { return world; }, get truck() { return truck; }, get model() { return model; }, get ned() { return ned; }, get sound() { return sound; }, ground: () => ground, jungle: () => jungle, fx: () => fx, dust: () => dust, splash: () => splash, crew: () => crew, get loose() { return loose; }, get gun() { return gun; }, get race() { return race; }, get side() { return side; }, get pane() { return pane; }, get column() { return column; }, get trials() { return trials; }, get album() { return album; }, get standing() { return standing; }, get feel() { return feel; }, get pilot() { return pilot; }, get air() { return air; }, get people() { return people; }, get rhino() { return rhino; }, get nerves() { return nerves; }, get right() { return right; }, get grime() { return grime; }, buddy: () => buddy, key, tap, foot, pos, look, weather, run(secs, dt = 1 / 60) { S.stop = true; for (let t = 0; t < secs; t += dt) sim(dt); frame(dt); S.stop = false; }, draw() { frame(1 / 60); } };
Object.defineProperty(window.G, 'litter', { get: () => litter });
load().catch((e) => { console.error(e); $('what').textContent = `The game could not start: ${e.message}`; $('bar').style.transform = 'scaleX(0)'; }); requestAnimationFrame(loop);
