/* What there is to talk about on the radio just now: rain, the dark, water at the wheels, how far she leans, what has come off her, mud, dust, cold, and an animal one can see. shouts.js reads it (`around`). All of it is there already; this only puts it side by side, once a picture, and looks for animals twice a second.
 *   const around = new Around({ S, truck: () => truck, cam, lost: () => how many things have come off her, herds: () => jungle.herds, rhino: () => rhino.w }); around.look(p, dt)   p: what hear() has said */
import { PLAIN, ANDES, GULF, OPEN, clamp } from './world.js';
const NAMES = PLAIN ? ['zebras', 'giraffes', 'wildebeest', 'impala', 'elephants', 'hyenas'] : ANDES ? ['llamas', 'zebras', 'wildebeest', 'vicunas'] : GULF ? ['wallabies', 'wallabies', 'wallabies', 'wallabies'] : [], EVERY = 0.5, FAR = 80, WIDE = 0.6;      // the kinds of herd.js in their order; in the Andes two of them wear the coats of others. FAR: from there on an animal is a speck, m. WIDE: cosine of the angle within which one sees it without turning the head
/** Which `when` of lines.js is about it. Whatever is not in here nobody has a word for, and it is passed over. A hyena is only out in the dark, and then one sees nothing else. */
const SAYS = { zebras: ['zebra'], giraffes: ['giraffe', 'beast'], hyenas: ['hyena'], llamas: ['llama'], wallabies: ['roo'], 'the rhino': ['rhino', 'beast'], 'the crocodile': ['croc', 'beast'] }, LAMPS = 45;
export class Around {
  constructor(o) { Object.assign(this, o); this.next = 0; this.A = { rain: 0, night: 0, wade: 0, lean: 0, lost: 0, mud: 0, dust: 0, cold: 0, beast: null }; }
  look(p, dt) {
    const { S, A } = this, D = S.day || {}, T = this.truck(), h = OPEN ? S.hour ?? 12 : D.h ?? 12, wet = clamp(Math.max(S.damp || 0, D.rain || 0), 0, 1); A.rain = p.rain || 0; A.night = (D.dark || 0) > 0.5 && (h > 18 || h < 5.6) ? 1 : 0; A.wade = T.raft?.on > 0.5 || S.helm ? 0 : p.w.reduce((s, w) => s + (w.wade || 0), 0) / p.w.length; A.lean = Math.abs(T.rollDeg); A.lost = this.lost();
    const snow = ANDES ? clamp(Math.max(D.lies || 0, D.snow || 0), 0, 1) : 0; A.mud = OPEN ? (ANDES ? 0 : clamp(2 * Math.max(...p.w.map((w) => w.soft || 0)) + wet - 0.3, 0, 1)) : 1; A.dust = OPEN ? clamp(1 - 1.6 * wet - 2 * snow, 0, 1) : 0; A.cold = ANDES ? Math.max(snow, A.night, h < 8 ? 0.8 : 0) : 0;
    if ((this.next -= dt) < 0) { this.next = EVERY; A.beast = this.beast(T, A.night); } return A;
  }
  /** The nearest animal that stands in the picture and that somebody has words for: { name, d: metres from her, when: which lines are about it }. In the dark: a hyena in her lamps. */
  beast(T, dark) {
    const e = this.cam.matrixWorld.elements, [x, , z] = T.p, sees = (a) => { const dx = a.x - e[12], dz = a.z - e[14], d = Math.hypot(dx, dz) || 1; return -(dx * e[8] + dz * e[10]) / d > WIDE; }; let b = null, m = dark ? LAMPS : FAR; const look = (a, name) => { if (!SAYS[name] || !!dark !== (name === 'hyenas')) return; const d = Math.hypot(a.x - x, a.z - z); if (d < m && sees(a)) { m = d; b = name; } }; for (const q of this.herds()?.herds || []) if (Math.hypot(q.x - x, q.z - z) < FAR + 40) for (const a of q.list) look(a, NAMES[q.kind]); const r = this.rhino?.(), c = this.herds()?.croc; if (r && r.x !== undefined) look(r, 'the rhino'); if (c?.at && c.deep < 0.3) look(c.at, 'the crocodile'); return b ? { name: b, d: m, when: SAYS[b] } : null;
  }
}
