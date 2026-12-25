/* in the page: plays a job frame by frame, keeps what was really drawn, and says what is wrong with it */
window.S0 = () => ({ items: G.world.items.length, ladders: G.S.ladders, rack: G.model.ladders.filter((l) => l.visible).length, line: !!G.truck.lineSet, job: !!G.S.job, seat: +G.crew().seat.toFixed(2) });
{ const C = G.crew(), P = C.constructor.prototype; window.cost = { n: 0, t: 0, draw: 0 }; for (const k of ['update', 'draw']) { const f = P[k]; P[k] = function (...a) { const t = performance.now(), r = f.apply(this, a); const d = performance.now() - t; cost.t += d; if (k === 'draw') cost.n++; return r; }; } }
/** press a key, run until the job is done, then until he is back in his seat (or `after` seconds) */
window.play = (press, { after = 25, during, home = true } = {}) => {
  const C = G.crew(), out = { rows: [] }, t0 = performance.now(); if (press) press(); out.plan = performance.now() - t0; out.text = G.S.job?.text; out.all = G.S.job?.all; const lines = C.rows?.length, pace = lines ? (lines - 1) / 60 / out.all : 1; let i = 0, job = !!G.S.job, last = 0; cost.n = cost.t = 0;
  for (; i < 60 * 60; i++) { const was = G.S.job, left = was ? was.t : 0; during?.(i / 60); if (C.rows && was) { last = (was.all - was.t) * 60 * pace; out.open = C.events.filter((e) => e[0] < lines - 4).length; } G.sim(1 / 60); C.draw(); out.rows.push(shot1()); if (job && !G.S.job) { job = false; out.end = S0(); out.jobSecs = (i + 1) / 60; out.gap = (lines - 1 - last) / 60 / pace - 1 / 60; out.cut = out.rows.length; } if (!job && (home ? C.seat >= 1 : true)) break; if (!job && i / 60 > (out.jobSecs || 0) + after) break; void left; }
  out.home = S0(); out.secs = (i + 1) / 60; out.ms = cost.t / Math.max(1, cost.n); out.nan = out.rows.some((r) => r.some((v) => !Number.isFinite(v))); return out;
};
window.LIMIT = { 'foot slide': 0.015, 'foot under ground': 0.02, 'nearest hand to ladder': 0.04, 'closed hand to ladder': 0.04, 'closed hand to hook': 0.04, 'knee backwards': 0, 'knee bend': 2.70, 'speed of the hook': 14, 'elbow bend': 2.62, 'elbow wrong way': 0, 'into the truck': 0, 'into the Dutch truck': 0, 'into a tree': 0, 'skin in the truck': 0.005, 'skin in the Dutch truck': 0.005, 'skin in a tree': 0.005, 'ladder in the truck': 0.01, 'ladder in his body': 0.03, 'speed of body': 13, 'speed of feet': 16, 'speed of hands': 14, 'leg gap': 0.01 };
window.verdict = (o, want = {}) => { const m = { ...measure(o.rows), ...clip(o.rows), ...held(o.rows) }, bad = [], num = {}; { const a = o.rows[0].trucks[0], b = o.rows[(o.cut || o.rows.length) - 1].trucks[0]; num['truck slipped'] = +Math.hypot(b[0] - a[0], b[2] - a[2]).toFixed(3); num['truck sank'] = +(a[1] - b[1]).toFixed(3); } for (const k in LIMIT) if (m[k]) { num[k] = +m[k].v.toFixed(3); if (m[k].v > LIMIT[k]) bad.push(`${k} ${m[k].v.toFixed(3)} at ${m[k].t} ${m[k].more || ''}`); }
  for (const [w, h] of Object.entries(want)) for (const k in h) if (o[w]?.[k] !== h[k]) bad.push(`${w}.${k} is ${o[w]?.[k]}, not ${h[k]}`); if (o.nan) bad.push('NaN'); if (o.gap !== undefined && Math.abs(o.gap) > 0.1) bad.push('picture and timer apart ' + o.gap.toFixed(3)); if (o.open) bad.push(o.open + ' events left when the time was up'); if (o.ms > 0.5) bad.push('cost ' + o.ms.toFixed(3));
  return { text: o.text, all: o.all && +o.all.toFixed(2), secs: +o.secs.toFixed(1), plan: Math.round(o.plan), gap: o.gap && +o.gap.toFixed(3), ms: +o.ms.toFixed(3), end: o.end, home: o.home, num, bad }; };
window.Q = () => G.tap('KeyQ'); window.B = () => G.tap('KeyB');
const quiet = (secs) => { for (let i = 0; i < secs * 60; i++) G.sim(1 / 60); G.crew().draw(); };
window.CASES = {
  lay: () => { at(2, 330, 0); return verdict(play(B), { end: { items: 4, ladders: 0, rack: 0, job: false }, home: { seat: 1 } }); },
  layTwo: () => { at(2, 330, 0); G.S.ladders = 2; G.model.setLadders(2); return verdict(play(B), { end: { items: 2, ladders: 0, rack: 0 }, home: { seat: 1 } }); },
  layBack: () => { at(2, 330, 0); G.truck.gear = -1; const o = play(B), T = G.truck, f = [T.R[2], T.R[8]], b = G.world.items.map((q, i) => (q.x - T.wheel[i]?.c[0]) * f[0] + (q.z - T.wheel[i]?.c[2]) * f[1]); return { ...verdict(o, { end: { items: 4, ladders: 0, rack: 0 }, home: { seat: 1 } }), behind: b.map((v) => +v.toFixed(2)) }; },
  collectHere: () => { at(2, 330, 0); down(); quiet(0.5); return verdict(play(B), { end: { items: 0, ladders: 4, rack: 4 }, home: { seat: 1 } }); },
  collectOn: () => { at(2, 330, 0); down(); move(3.4); return verdict(play(B), { end: { items: 0, ladders: 4, rack: 4 }, home: { seat: 1 } }); },
  collectFar: () => { at(2, 330, 0); down(); move(7.5, 0.3); return verdict(play(B), { end: { items: 0, ladders: 4, rack: 4 }, home: { seat: 1 } }); },
  collectBog: () => { at(2, 384, 0); down(); move(3.0); return verdict(play(B), { end: { items: 0, ladders: 4, rack: 4 }, home: { seat: 1 } }); },
  layBog: () => { at(2, 384, 0); return verdict(play(B), { end: { items: 4, ladders: 0, rack: 0 }, home: { seat: 1 } }); },
  cableDouble: () => { at(2, 370, 0); return verdict(play(Q), { end: { line: true }, home: { seat: 1, line: true } }); },
  stowDouble: () => { at(2, 370, 0); play(Q); return verdict(play(Q), { end: { line: false }, home: { seat: 1 } }); },
  cableSingle: () => { at(2, 364, 0); return verdict(play(Q), { end: { line: true }, home: { seat: 1 } }); },
  stowSingle: () => { at(2, 364, 0); play(Q); return verdict(play(Q), { end: { line: false }, home: { seat: 1 } }); },
  cableFins: () => { at(2, 346, 0); return verdict(play(Q), { end: { line: true }, home: { seat: 1 } }); },
  stowFins: () => { at(2, 346, 0); play(Q); return verdict(play(Q), { end: { line: false }, home: { seat: 1 } }); },
  cableHill: () => { at(7, 1090, 0); return verdict(play(Q), { end: { line: true }, home: { seat: 1 } }); },
  dutch: () => { at(6, 990, 0); return verdict(play(Q), { end: { line: true }, home: { seat: 1 } }); },
  stowDutch: () => { at(6, 990, 0); play(Q); return verdict(play(Q), { end: { line: false }, home: { seat: 1 } }); },
};
