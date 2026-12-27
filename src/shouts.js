/* Who says what on the radio, and when. The words are in lines.js, the recordings in assets/radio, the sound of the set in voices/radio.js. Without recordings nothing of this happens.
 * Two ways: a call that matters comes clear out of her own set, or the one he carries on foot, with a caption; and there is chatter, soft and torn, out of a truck that stands open near by or low out of her own set, without one.
 * The rules: never two clear ones at once, some ten seconds from one to the next, unless it is an answer. Never while your co-driver has something to say: a call waits for that, or is dropped, and one that is on already steps back (duck); a call of the course, 'STOP!', switches it off. Nothing at all in a trial where words steer, while she lies on her side and is being righted, and in the menus. This is a quiet game: whoever drives alone hears next to nothing.
 *   const shouts = new Shouts({ caravan, S, talk, noise, show, hide, letter, rnd })   talk: talk.js. show(team, text, id), hide(): the caption. letter: which chapter, s p r a g as in lines.js (a function, for the plain leads on to the road)
 *   shouts.learn(T)   T: what sound.radio() has found, { sr, cuts: { id: [from, to] }, have: Set of teams }
 *   shouts.step(dt, { on, v, up, stuck, calls, mute, dutch, ear, foot })   once a picture. on: somebody drives or walks. v, up: how fast she goes and whether she stands on her wheels. stuck: she only digs herself in. calls: a trial where words steer. dutch: metres to the Dutch truck as long as nobody has helped it, else 0
 * What others may ask: talks (a clear one is on just now), duck (0..1, for voices/radio.js). Pure rules, no page: tools/test_din.mjs. */
import { ROW, FLAG, MODE, F, SIZE } from './caravan.js'; import { PLAY, BY, speaks } from './lines.js';
const { min, max, abs, hypot, floor } = Math, SMALL = ['wait', 'mud', 'dust', 'cold', 'food', 'tease'], EAR = 17, REACH = 170;      // EAR: from so many metres one hears the set of a truck that stands open. REACH: how far the sets carry, m
export class Shouts {
  constructor({ caravan, S, talk, noise, show = () => {}, hide = () => {}, letter = () => 's', rnd = Math.random }) { Object.assign(this, { caravan, S, talk, noise, show, hide, letter, rnd, T: null, wishes: [], heard: new Map(), clock: 0, left: 0, soft: 0, rest: 6, small: 12, duck: 0, seen: caravan.news.n, place: '', first: '', dug: 0, told: '', side: false, then: null, gone: false, count: 0, home: 0 }); }
  learn(T) { this.T = T; this.seen = this.caravan.news.n; }
  get talks() { return this.left > 0; }
  /** A new start, or she has been taken somewhere else: what was to come is forgotten, what has been said is not. */
  reset() { this.stop(); this.wishes.length = 0; this.then = null; this.place = this.first = this.told = ''; this.dug = 0; this.side = false; this.home = 0; this.rest = 6; this.small = 12; this.seen = this.caravan.news.n; }
  stop() { if (this.left > 0) { this.left = 0; this.noise('radio', 0); this.hide(); } this.soft = 0; }
  team(i) { return this.caravan.teams[this.caravan.who[i]]; }
  /** Everybody whose voice can be heard here: the teams of the year as far as there are recordings, and the Dutch once they are back on their wheels. */
  teams() { const L = new Set(this.caravan.who.map((k) => this.caravan.teams[k])); if (this.S.saved || this.caravan.year === 1986) L.add('NED'); return [...L]; }
  /** Of all lines of that kind that these teams have a recording of and that fit here, one that has not been heard for longest. */
  pick(when, teams) {
    const { T, heard, rnd } = this, at = this.letter(), who = new Set((teams || this.teams()).map(speaks)), L = PLAY.filter((q) => (Array.isArray(when) ? when.includes(q.when) : q.when === when) && who.has(q.team) && (!q.where || q.where.includes(at)) && T.cuts[q.id] && T.have.has(q.team)); if (!L.length) return null; const age = (q) => heard.get(q.id) ?? -1e6 * (1 + rnd()), old = min(...L.map(age)), M = L.filter((q) => age(q) <= old + 1 || (heard.get(q.id) ?? -1) < 0); const free = M.length ? M : L; return free[floor(rnd() * free.length)];
  }
  secs(q) { const [a, b] = this.T.cuts[q.id]; return (b - a) / this.T.sr + 0.3; }
  /** Somebody wants to say something of that kind in t seconds, and no later than late seconds after that. teams: who. Only one wish of a kind waits. */
  wish(when, { teams = null, t = 0, late = 10, sure = 1 } = {}) { if (this.rnd() > sure || this.wishes.some((w) => w.when === when)) return; this.wishes.push({ when, teams, t, late }); }
  /** What happens to those who try it: caravan.news. */
  hears(e) {
    const i = e.truck, o = this.caravan.rows, r = i * ROW, d = hypot(o[r] - this.x, o[r + 2] - this.z); if (d > REACH) return; const teams = [this.team(i)];
    if (e.what === 'stuck') { this.wish('stuck', { teams, t: 1.2, late: 7 }); this.wish('strain', { teams, t: 8, late: 9 }); } else if (e.what === 'free') { this.drop('stuck'); this.drop('strain'); this.wish('free', { teams, t: 0.4, late: 4, sure: 0.8 }); } else if (e.what === 'through') { this.drop('stuck'); this.drop('strain'); this.wish('thru', { teams, t: 1, late: 9, sure: d < 60 ? 0.85 : 0.5 }); } else if (e.what === 'cheer' && this.clock - (this.well ?? -99) > 20) { this.well = this.clock; this.wish('well', { teams: null, t: 3, late: 14 }); }
  }
  drop(when) { this.wishes = this.wishes.filter((w) => w.when !== when); }
  /** Says it clearly, out of her own set. */
  call(q) { const [from, to] = this.T.cuts[q.id]; this.noise('radio', 1, null, { team: q.team, from, to }); this.heard.set(q.id, this.clock); this.left = this.secs(q); this.show(q.team, q.en || q.text, q.id); this.rest = 7 + 6 * this.rnd(); this.count++; this.then = q.then && this.T.cuts[q.then] ? { q: BY[q.then], t: 0.55 + 0.4 * this.rnd(), soft: null } : null; }
  /** Chatter: out of truck i, or low out of her own set. */
  murmur(q, i, ear) { const [from, to] = this.T.cuts[q.id], o = { team: q.team, from, to, chat: 1 }; if (i >= 0) { const { rows } = this.caravan, r = i * ROW; this.noise('radio', 1, [rows[r], rows[r + 1] + 0.4, rows[r + 2]], { ...o, far: hypot(rows[r] - ear.x, rows[r + 1] - ear.y, rows[r + 2] - ear.z) }); } else this.noise('radio', 0.8, null, { ...o, own: 1 }); this.heard.set(q.id, this.clock); this.soft = this.secs(q); this.then = q.then && this.T.cuts[q.then] ? { q: BY[q.then], t: 0.7, soft: i } : null; }
  /** The nearest truck that stands with a door open, or -1. */
  open(ear) { const { rows, st, n } = this.caravan; let b = -1, e = EAR; for (let i = 0; i < n; i++) { const r = i * ROW; if (!(rows[r + 31] & FLAG.here) || st[i * SIZE + F.mode] !== MODE.stand || max(rows[r + 20], rows[r + 21], rows[r + 22]) < 0.5) continue; const d = hypot(rows[r] - ear.x, rows[r + 2] - ear.z); if (d < e) { e = d; b = i; } } return b; }
  /** Where she is among the waiting places: a greeting when she comes to one, and the front is left to her. */
  arrives(v) {
    const { caravan: K } = this, { me, ch, st } = K; if (ch.id === 'plain') { if (!this.place) { this.place = 'plain'; this.wish('hi', { t: 9, late: 40 }); } return; } const p = ch.places.find((p) => p.way === me.way && !p.line && me.u > p.from - 34 && me.u < p.to + 6); if (!p) return; const L = []; for (const s of p.slots) { const i = ch.taken[s]; if (i >= 0 && st[i * SIZE + F.mode] === MODE.stand) L.push(this.team(i)); } if (L.length < 2) return;
    if (p.home) { if (this.place !== p.id) { this.place = p.id; this.wish('home', { teams: L, t: 5, late: 30 }); this.home = 1; } return; } if (this.place !== p.id && abs(v) > 0.4) { this.place = p.id; this.wish('hi', { teams: L, t: 1, late: 14, sure: 0.9 }); } if (this.place === p.id && this.first !== p.id && p.course && me.u > p.to - 24) { this.first = p.id; this.wish('first', { teams: L, t: 1.5, late: 12, sure: 0.8 }); }
  }
  step(dt, { on = true, v = 0, up = 1, stuck = false, calls = false, mute = false, dutch = 0, ear }) {
    const { caravan: K, talk, S, rnd } = this; this.clock += dt; if (!this.T || !K.on || !on) { if (this.left > 0 || this.soft > 0) this.stop(); this.seen = K.news.n; this.duck = 0; return; } this.x = ear.x; this.z = ear.z; this.seen = K.since(this.seen, (e) => this.hears(e));
    const now = talk.now, says = now && now.kind !== 'chat'; if (calls || mute || now?.kind === 'call') { if (this.left > 0 || this.soft > 0) this.stop(); this.then = null; for (const w of this.wishes) if ((w.t -= dt) < 0) w.late += w.t; this.wishes = this.wishes.filter((w) => w.late > 0); return; } this.duck += ((says ? 1 : 0) - this.duck) * min(1, dt / 0.15);
    if (this.left > 0 && (this.left -= dt) <= 0) { this.hide(); this.quiet = 0; } this.soft -= dt; this.rest -= dt; this.quiet = this.left > 0 ? 0 : (this.quiet || 0) + dt; this.arrives(v); if (dutch > 45 && dutch < 130 && !this.side) { this.side = true; this.wish('side', { teams: ['NED'], t: 0.5, late: 12 }); }
    { const key = up < 0.5 ? 'side' : stuck ? 'dug' : ''; if (key) { this.dug += dt; if (this.dug > (key === 'side' ? 6 : 11) && this.told !== key) { this.told = key; this.wish('comfort', { t: 0, late: 12 }); } } else if (abs(v) > 1.5) { this.dug = 0; this.told = ''; } }      // once for each time she is stuck
    if (this.then) { const q = this.then; if (this.left <= 0 && this.soft <= 0 && (q.t -= dt) < 0) { this.then = null; if (q.soft === null) { if (!says) this.call(q.q); } else this.murmur(q.q, q.soft, ear); } return; }
    for (const w of this.wishes) w.t -= dt; const free = this.left <= 0 && !now && !talk.wait && talk.quiet > 0.7, L = this.wishes.filter((w) => w.t <= 0); if (free && L.length && (this.rest <= 0 || L.some((w) => w.when === 'side' || w.when === 'free'))) { const rank = ['side', 'comfort', 'stuck', 'free', 'strain', 'thru', 'well', 'first', 'hi', 'home'], w = L.sort((a, b) => rank.indexOf(a.when) - rank.indexOf(b.when))[0], q = this.pick(w.when, w.teams) || (w.when === 'first' || w.when === 'hi' ? this.pick(w.when) : null); this.wishes.splice(this.wishes.indexOf(w), 1); if (q) { if (this.soft > 0) { this.noise('radio', 0); this.soft = 0; } this.call(q); return; } } this.wishes = this.wishes.filter((w) => -w.t < w.late);
    if ((this.small -= dt * (abs(v) > 2 ? 0.45 : 1)) > 0 || this.left > 0 || this.soft > 0) return; const i = this.open(ear), loud = free && this.rest < -14 && abs(v) < 2 && i >= 0 && rnd() < 0.5, q = this.home && rnd() < 0.6 ? this.pick('home') : this.pick(SMALL); this.small = (i >= 0 ? 9 : 34) + (i >= 0 ? 13 : 40) * rnd(); if (!q) return; if (loud) this.call(q); else this.murmur(q, i, ear);
  }
}
/** The caption: a small plate whose crew it is and what they say, in English. It is made only when the first one speaks. Where the small map lies at the right edge (#side, pilot.js) it hangs under it, else under the plate with the way. */
export class Caption {
  constructor(hud) { this.hud = hud; }
  make() { const s = document.createElement('style'), box = this.box = document.createElement('div'); s.textContent = '#radio { max-width: min(19rem, 42vw); padding: .45rem .8rem .5rem; border-radius: 8px; background: rgb(var(--tone) / .62); font-size: .95rem; line-height: 1.3; opacity: 0; transition: opacity .25s; } #hud > #radio { position: absolute; right: clamp(.8rem, 2.4vw, 1.7rem); top: 7.4rem; } #radio.on { opacity: 1; } #radio b { display: block; color: var(--sand); font-size: .82rem; font-weight: 600; } .tumble #radio { opacity: 0; }'; document.head.append(s); box.id = 'radio'; box.setAttribute('role', 'note'); this.who = document.createElement('b'); this.what = document.createElement('span'); box.append(this.who, this.what); }
  show(name, text) { if (!this.box) this.make(); const home = document.getElementById('side') || this.hud; if (this.box.parentNode !== home) home.append(this.box); this.who.textContent = `${name}, on the radio`; this.what.textContent = text; this.box.classList.add('on'); }
  hide() { this.box?.classList.remove('on'); }
}
