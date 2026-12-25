/* 13, The red road: three hairpins down to the lake, against a time that has to be met, not beaten. The co-driver calls it at every bend. Still to come (package F): banks, whoever stands beside it, lamps. */
const TIME = 50, BENDS = [[956, 'First bend'], [1080, 'Second bend'], [1201, 'Third bend']];
const from = 885, to = 1272;
export default {
  id: 'red', name: 'The red road', par: TIME, star: TIME, again: 868, legs: [['west', 885, 1272]],
  brief: `Three hairpins down to the lake, in ${TIME} seconds: not faster and not slower. That is some 28 kilometres an hour. Your co-driver calls the time at every bend. One second either way is free, each further one costs five points.`,
  hint: 'An even pace: about 28 kilometres an hour, all the way down.',
  reset() { this.next = 0; },
  step(dt, u, v, { S, say }) { const t = S.task; if (t?.stage !== this || this.next >= BENDS.length || u < BENDS[this.next][0]) return; const [at, name] = BENDS[this.next++], e = t.t - TIME * (at - from) / (to - from), n = Math.round(Math.abs(e)); say(`${name}: ${n < 1 ? 'right on time' : `${n} second${n > 1 ? 's' : ''} ${e < 0 ? 'early. Ease off' : 'late. A little faster'}`}.`, 3); },
  /** 100 for the time to a second either way, and 5 less for each second more. */
  points(t) { return 100 - 5 * Math.max(0, Math.abs(t.t - TIME) - 1) - t.pen; },
  shines(t) { return Math.abs(t.t - TIME) <= 0.5; },
};
