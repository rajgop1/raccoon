// The rules, without a picture. She climbs by herself; you hop left or right between three columns and hold to hug the wall.
// Three slips end the run. The roof ends a round, the next one is faster and has other weather. Check: node js/game.js
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, { abs, sin, min, max, floor, PI, sign } = Math;
export const P = .62, FH = 1.7, TOPF = 25, ROOF = (TOPF - 1) * FH, START = .62, HOP = .42, SLIPS = 3, FALL = .62, HANG = 1.35, NAP = 1.9, BOARD_END = 4.7;   // metres of a raccoon: distance of the columns, height of a floor
export const floorOf = (y) => clamp(1 + floor((y + .25) / FH), 1, TOPF), sill = (f) => (f - 1) * FH + .42;   // top of the window ledge of floor f
export const GUST = { warn: 1.25, blow: 1.35, grace: .16 }, POT = { warn: 1.0, v: 4.6, near: 2.5 }, CRADLE = { half: .40, a: P };
const KINDS = ['awning', 'wet', 'pigeons', 'gust', 'cradle', 'pot'];
export class Game {
  constructor(rnd = Math.random) { this.rnd = rnd; Object.assign(this, { round: 0, done: 0, slips: 0, snacks: 0, donuts: 0, naps: 0, close: 0, streak: 0, landT: -9, t: 0, on: true, ev: [] }); this.next(); }
  next() {   // a new round, from the street
    Object.assign(this, { round: this.round + 1, slips: Math.max(0, this.slips - 1), mode: 'climb', y: START, x: 0, lane: 0, from: 0, u: 0, k: 0, v: 0, top: START, grip: 1, hold: false, holdT: 0, want: 0, wantT: -9, safeT: 0, m: 0, gust: null, board: { x: 0, tip: START - .75, s: 'aim', t: 0, on: true, n: 0 } }); this.lay();
  }
  lay() {
    const r = this.rnd, L = [], pick = (a) => a[floor(r() * a.length)], lane = () => floor(r() * 3) - 1, R = this.round; let y = BOARD_END + 1.2, i = 0, bag = [], last = ''; const add = (type, y, o = {}) => { L.push({ type, y, t: 0, s: 0, ...o }); };
    add('snack', 1.75, { lane: 1, kind: 0 }); add('snack', 3.3, { lane: -1, kind: 2 }); let at = 0;
    while (y < ROOF - 1.3) {
      let k; if (R === 1 && i < KINDS.length) k = KINDS[i]; else { if (!bag.length) bag = [...KINDS, 'awning', 'cradle', 'pot'].sort(() => r() - .5); k = bag.pop(); if (k === last) { bag.unshift(k); k = bag.pop(); } } last = k; i++;
      const h = y / ROOF, calm = R === 1 && i <= KINDS.length;
      if (k === 'awning') { let gap = lane(); if (gap === at) gap = at === 0 ? pick([-1, 1]) : 0; add(k, y, { gap, c: floor(r() * 3) }); at = gap; }
      if (k === 'wet') { const l = r() < .7 ? at : lane(); const len = lerp(1.1, 1.7, r()); add(k, y - .2, { lane: l, len }); if (l === at) at = l === 0 ? pick([-1, 1]) : 0; y += len - .5; }
      if (k === 'pigeons') { const l = r() < .75 ? at : lane(); add(k, y, { lane: l, n: 2 + floor(r() * 2) }); }
      if (k === 'gust') add(k, y - .5, { dir: r() < .5 ? -1 : 1 });
      if (k === 'cradle') add(k, y, { ph: r() * 6.28, w: lerp(1.05, 1.45, h) * (1 + .08 * (R - 1)), x: 0, mug: r() < .5 });
      if (k === 'pot') { add(k, y + 1.4, { lane: r() < .7 ? at : lane(), py: y + 1.4 }); if (!calm && r() < .3 + .1 * R) add(k, y + 1.9, { lane: lane(), py: y + 1.9 }); }
      const gapY = lerp(calm ? 1.75 : 1.6, 1.28, h) * (k === 'gust' ? .8 : 1); if (r() < .72) add('snack', y + gapY * .55, { lane: lane(), kind: floor(r() * 4) }); y += gapY;
    }
    // window ledges to sleep on, donuts to look at: always between two columns
    const wet = L.filter((e) => e.type === 'wet'); void wet; for (let f = 5, n = 0; f < TOPF - 1; f += 3 + floor(r() * 2), n++) add('ledge', sill(f), { gap: n % 2 ? .5 : -.5, f }); for (let f = 4; f < TOPF - 1; f += 5) { const g = r() < .5 ? .5 : -.5; if (!L.some((e) => e.type === 'ledge' && e.f === f && e.gap === g)) add('donut', sill(f), { gap: g, f }); }
    this.ents = L.sort((a, b) => a.y - b.y);
  }
  speed() { return min(1.15, lerp(.50, .66, this.y / ROOF) * (1 + .15 * (this.round - 1))); }
  hopTime() { return HOP / (1 + .08 * (min(this.round, 6) - 1)); }
  floors() { return this.done + floorOf(this.top) - 1; }
  press(d) { if (this.on) { this.want = d; this.wantT = this.t; } }
  setHold(h) { this.hold = h; }
  safe() { return this.mode !== 'climb' && this.mode !== 'hop' || this.t < this.safeT; }
  phew() { this.close++; this.streak++; this.grip = min(1, this.grip + .06); this.ev.push(['near', this.streak]); }   // it nearly had her
  slip(why) { if (this.safe()) return false; this.slips++; this.streak = 0; this.why = why; this.mode = 'slip'; this.m = 0; this.lane = clamp(Math.round(this.x / P), -1, 1); this.x = this.lane * P; this.y0 = this.y; this.y1 = max(START, this.y - FH); if (this.grip < .35) this.grip = .35; this.want = 0; this.last = this.slips >= SLIPS; this.ev.push(['slip', why]); return true; }
  step(dt) {
    if (!this.on) return; const E = this.ev, y0 = this.y; this.t += dt; this.m += dt; const V = this.speed(), climbing = this.mode === 'climb' || this.mode === 'hop';
    if (this.mode === 'climb') {
      const wet = this.ents.find((e) => e.type === 'wet' && e.lane === this.lane && this.y > e.y && this.y < e.y + e.len), still = this.hold && !wet; this.wet = !!wet && this.t > this.safeT;
      const want = this.wet ? -.34 : still ? 0 : V + (this.boost || 0); this.v += (want - this.v) * (1 - Math.exp(-dt * (this.wet ? 7 : 11))); this.boost = max(0, (this.boost || 0) - dt * 3.4); this.y += this.v * dt; if (this.y < START) this.y = START;
      if (this.wet) { if (!wet.said) { wet.said = 1; E.push(['wet']); } this.grip -= .05 * dt; } this.holdT = still ? this.holdT + dt : 0; this.grip -= (still ? .080 : .0085) * dt;
      if (this.want && this.t - this.wantT < .20) { const d = this.want, to = this.lane + d; this.want = 0; if (abs(to) > 1) E.push(['edge', d]); else { this.mode = 'hop'; this.from = this.lane; this.lane = to; this.dir = d; this.u = 0; this.m = 0; this.grip -= .012; E.push(['hop', d]); this.wet = false; } }
      if (this.grip <= 0) { this.slip('grip'); this.grip = .45; }
    } else if (this.mode === 'hop') {
      this.v += (V * .8 - this.v) * (1 - Math.exp(-dt * 9)); this.y += this.v * dt; this.u = min(1, this.u + dt / this.hopTime()); const b = clamp((this.u - .15) / .59); this.x = lerp(this.from, this.lane, lerp(b, b * b * (3 - 2 * b), .45)) * P;
      if (!this.slap && this.u > .66) { this.slap = 1; E.push(['land']); }
      const g = (this.from + this.lane) / 2, L = this.u > .42 && this.u < .6 && this.ents.find((e) => e.type === 'ledge' && !e.used && e.gap === g && this.y > e.y - .62 && this.y < e.y + .42);
      if (L) { L.used = 1; this.mode = 'ledge'; this.m = 0; this.ledge = L; this.slap = 0; this.naps++; E.push(['ledge']); }
      else if (this.u >= 1) { this.landT = this.t; this.mode = 'climb'; this.m = 0; this.x = this.lane * P; this.slap = 0; }
    } else if (this.mode === 'ledge') {
      const e = this.ledge; this.x += (e.gap * P - this.x) * (1 - Math.exp(-dt * 14)); this.y += (e.y + .20 - this.y) * (1 - Math.exp(-dt * 12)); this.v = 0; this.grip = min(1, this.grip + dt * .42);
      if (this.want && this.m > .55 || this.m > NAP) { const d = this.want || sign(this.lane - e.gap); this.lane = e.gap + d / 2; this.from = e.gap; this.dir = d; this.want = 0; this.mode = 'hop'; this.u = 0; this.m = 0; this.safeT = this.t + .9; E.push(['hop', d]); }
    } else if (this.mode === 'slip') {
      const f = clamp(this.m / FALL); this.y = lerp(this.y0, this.y1, f * f); if (f >= 1 && !this.caught) { this.caught = 1; E.push([this.last ? 'over' : 'catch']); if (this.last) this.on = false; } if (this.m > FALL + HANG) { this.caught = 0; this.mode = 'climb'; this.m = 0; this.v = 0; this.safeT = this.t + 1.5; this.want = 0; E.push(['back']); } this.x = this.lane * P;
    }
    this.k += climbing ? (this.y - y0) : 0; this.top = max(this.top, this.y); this.grip = clamp(this.grip); const f = floorOf(this.top); if (f !== this.f) { this.f = f; E.push(['floor', f]); }
    this.stick(dt); this.things(dt);
    if (climbing && this.y > ROOF - .28 && this.mode === 'climb') { this.mode = 'roof'; this.m = 0; this.done += TOPF - 1; this.top = START; E.push(['roof']); }
  }
  stick(dt) {   // three workers and a long board
    const b = this.board, E = this.ev; if (!b.on) { b.tip -= dt * (b.t += dt) * 4; return; } b.t += dt; const her = this.x, reach = this.y - .52; b.x += (b.s === 'aim' ? clamp(her - b.x, -1, 1) * dt * 3.2 : 0);
    if (b.s === 'aim') { b.tip += (reach - .26 - b.tip) * (1 - Math.exp(-dt * 5)); if (b.t > .95 && abs(her - b.x) < .16 && this.mode === 'climb') { b.s = 'warn'; b.t = 0; b.n++; E.push(['warn']); } }
    else if (b.s === 'warn') { b.tip += (reach - .36 - b.tip) * (1 - Math.exp(-dt * 9)); if (b.t > .62) { b.s = 'jab'; b.t = 0; E.push(['jab']); } }
    else if (b.s === 'jab') { b.tip += (reach + .20 - b.tip) * (1 - Math.exp(-dt * 26)); if (!b.hit && b.t > .06 && b.t < .24 && abs(her - b.x) < .24 && this.mode === 'climb') { b.hit = 1; this.boost = 1.9; this.grip -= .05; E.push(['boop']); } if (b.t > .30) { if (!b.hit) { if (this.t - this.landT < .6 && abs(her - b.x) < .8) this.phew(); else E.push(['whiff']); } b.s = 'aim'; b.t = b.hit ? -.5 : 0; b.hit = 0; } }
    if (this.y > BOARD_END && b.s !== 'jab') { b.on = false; b.t = 0; E.push(['away']); }
  }
  things(dt) {
    const E = this.ev, y = this.y, x = this.x, air = this.mode === 'hop', free = !this.safe(), near = (l) => abs(x - l * P) < .30;
    if (this.gust) { const g = this.gust; g.t += dt; if (g.s === 0 && g.t > GUST.warn) { g.s = 1; E.push(['blow', g.dir]); } if (g.s === 1 && !g.hit && g.t > GUST.warn + GUST.grace && free && !(this.hold && this.mode === 'climb')) { g.hit = 1; this.slip('gust'); } if (g.s === 1 && !g.saw && g.t > GUST.warn + GUST.grace) { g.saw = 1; g.late = this.holdT < .40; } if (g.t > GUST.warn + GUST.blow) { if (!g.hit) { if (g.late) this.phew(); else E.push(['held']); } this.gust = null; } }
    for (const e of this.ents) {
      const d = e.y - y; if (d > 5.5) break; if (d < -7 && e.type !== 'pot') continue; e.t += dt;
      if (e.type === 'snack') { if (!e.got && abs(d) < .24 && near(e.lane)) { e.got = this.t; this.snacks++; this.grip = min(1, this.grip + [.18, .16, .32, .20][e.kind]); E.push(['snack', e.kind]); } }
      else if (e.type === 'donut') { if (!e.seen && d < .3 && d > -.8) { e.seen = 1; this.donuts++; E.push(['donut']); } }
      else if (e.type === 'awning') { if (free && !e.off && d > .06 && d < .42 && abs(x - e.gap * P) > .36) { if (this.slip('awning')) e.hit = this.t; } if (!e.off && d < .06) { e.off = 1; if (free && this.t - this.landT < .85) this.phew(); } }
      else if (e.type === 'pigeons') { if (!e.s && d < 1.15) { e.s = 1; e.t = 0; E.push(['coo']); } if (e.s === 1) { const same = near(e.lane); if (same && d < .36 && free) { e.s = 2; e.t = 0; E.push(['flap']); this.slip('pigeons'); } else if (e.t > 2.15 || d < .1) { e.s = 2; e.t = 0; E.push(['flap']); if (!same && abs(x - e.lane * P) < .8 && this.t - this.landT < .7 && free) this.phew(); } } }
      else if (e.type === 'cradle') { e.x = CRADLE.a * sin(e.t * e.w + e.ph); if (free && d > -.02 && d < .36 && abs(x - e.x) < CRADLE.half - .06) { if (this.slip('cradle')) e.hit = this.t; } if (d > -.02 && d < .36) e.gapX = min(e.gapX ?? 9, abs(x - e.x)); if (d < -.02 && !e.off) { e.off = 1; if (free && !e.hit && e.gapX < CRADLE.half + .12) this.phew(); } }
      else if (e.type === 'gust') { if (!e.s && d < 0 && !this.gust && this.mode === 'climb') { e.s = 1; this.gust = { t: this.t < 0 ? 0 : 0, s: 0, dir: e.dir }; E.push(['wind', e.dir]); } }
      else if (e.type === 'pot') { if (!e.s && d < POT.near) { e.s = 1; e.t = 0; E.push(['wobble']); } if (e.s === 1 && e.t > POT.warn) { e.s = 2; e.t = 0; e.v = 1.6; E.push(['drop']); } if (e.s === 2) { e.v = min(POT.v, e.v + 9 * dt); e.py -= e.v * dt; const q = e.py - y; if (free && abs(q) < .27 && near(e.lane)) { e.s = 3; E.push(['crash', e.lane, e.py]); this.slip('pot'); } else if (q < -.3 && q > -.5 && !e.near && abs(x - e.lane * P) < .8) { e.near = 1; if (free && (air || this.t - this.landT < 1)) this.phew(); } if (e.py < .1) { e.s = 3; E.push(['crash', e.lane, .1]); } } }
    }
  }
}
const RANKS = [[0, 'Still on the sidewalk'], [3, 'Out of reach of the stick'], [8, 'Neighbors are waving'], [16, 'Seen the sunset'], [24, 'Roof raccoon'], [48, 'Knows the elevator man'], [72, 'Pays rent here'], [120, 'Owns the building']];
export const rank = (n) => RANKS.findLast(([a]) => n >= a)[1], goal = (n) => RANKS.find(([a]) => a > n);
// a player who looks ahead: used by the checks and by the title screen
export function bot(g) {
  if (g.mode === 'ledge' || g.mode === 'slip') { g.setHold(false); return; } if (g.mode !== 'climb') return; const y = g.y, G = g.gust; let stay = !!G && G.t > GUST.warn - .30;
  const bad = (l) => { let b = 0; for (const e of g.ents) { const d = e.y - y; if (d > 3.2) break; if (e.type === 'awning' && d > -.1 && d < 1.25 && l !== e.gap) b = max(b, 3); if (e.type === 'wet' && l === e.lane && d < .45 && d > -e.len) b = max(b, 2); if (e.type === 'pigeons' && e.s < 2 && l === e.lane && d > 0 && d < 1.0) b = max(b, 2); if (e.type === 'pot' && e.lane === l && (e.s === 1 && e.t > .35 || e.s === 2 && e.py > y - .3)) b = max(b, 4); if (e.type === 'cradle' && d > -.04 && d < .85) { const V = g.speed(), lag = l === g.lane ? 0 : .30; for (let q = max(0, (d - .40) / V); q < (d + .06) / V + lag; q += .08) if (abs(CRADLE.a * sin((e.t + q) * e.w + e.ph) - l * P) < .40) b = max(b, 3); } } if (g.board.on && g.board.s !== 'aim' && abs(g.board.x - l * P) < .3) b = max(b, 1); return b; };
  if (!stay) { const c = bad(g.lane); if (c) { const L = [-1, 1].map((d) => ({ d, b: abs(g.lane + d) > 1 ? 9 : bad(g.lane + d) })), far = (d) => abs(g.lane + 2 * d) > 1 ? 9 : bad(g.lane + 2 * d); L.sort((a, b) => a.b - b.b || far(a.d) - far(b.d)); if (L[0].b < c) g.press(L[0].d); else if (c === 3 && g.lane !== 0 && L.some((q) => far(q.d) === 0)) g.press(-g.lane); else if (c === 3 && !g.ents.some((e) => e.type === 'cradle' && abs(e.y - y - .17) < .2)) stay = true; } else if (g.grip < .8) { const e = g.ents.find((q) => q.type === 'snack' && !q.got && q.y > y + .3 && q.y < y + 1.3); if (e && e.lane !== g.lane) { const d = sign(e.lane - g.lane); if (!bad(g.lane + d)) g.press(d); } } }
  g.setHold(stay);
}
if (typeof process !== 'undefined' && process.argv?.[1]?.replace(/\\/g, '/').endsWith('js/game.js')) {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, run = (b, max_ = 600, rounds = 1) => { const g = new Game(rnd), ev = {}; g.times = []; let t0 = 0; while (g.on && g.t < max_ && g.round <= rounds) { b(g); g.step(1 / 60); for (const [e, a] of g.ev.splice(0)) { ev[e] = (ev[e] || 0) + 1; if (e === 'slip') ev['by ' + a] = (ev['by ' + a] || 0) + 1; if (e === 'roof') { g.times.push(+(g.t - t0).toFixed(0)); t0 = g.t; g.next(); } } } g.e = ev; return g; };
  const good = Array.from({ length: 40 }, () => run(bot, 600, 1)), long = Array.from({ length: 12 }, () => run(bot, 1200, 6)), idle = Array.from({ length: 20 }, () => run(() => {})), mash = Array.from({ length: 20 }, () => { let n = 0; return run((g) => { if (n++ % 26 === 0) g.press(rnd() < .5 ? -1 : 1); }); }), held = run((g) => g.setHold(true));
  const sum = {}; for (const g of good) for (const k in g.e) sum[k] = (sum[k] || 0) + g.e[k]; const av = (L, f) => L.reduce((a, g) => a + f(g), 0) / L.length, first = good.filter((g) => g.times.length).map((g) => g.times[0]); console.log('     40 good runs:', JSON.stringify(sum));
  const T = [['a good player reaches the roof', first.length >= 34, first.length + ' of 40'], ['first round lasts 60 to 120 s', Math.min(...first) >= 60 && Math.max(...first) <= 120, Math.min(...first) + ' to ' + Math.max(...first)], ['later rounds are faster', (L => av(L, (g) => g.times[2]) < .9 * av(L, (g) => g.times[0]))(long.filter((g) => g.times[2])), long.map((g) => g.times.join('/')).join('  ')], ['doing nothing ends the run', idle.every((g) => !g.on || g.y < ROOF) && av(idle, (g) => g.floors()) < 14, av(idle, (g) => g.floors()).toFixed(1) + ' floors'], ['mashing is worse than looking', av(mash, (g) => g.floors()) < 18, av(mash, (g) => g.floors()).toFixed(1) + ' floors'], ['holding for ever ends the run', !held.on, held.t.toFixed(0) + ' s'],
    ['every kind of trouble shows up', KINDS.every((k) => new Game(rnd).ents.some((e) => e.type === k)) && sum.wind && sum.drop && sum.coo, ''], ['ledges get used', sum.ledge > 40, sum.ledge], ['near misses happen, but not all the time', sum.near > 80 && sum.near < 400, (sum.near / 40).toFixed(1) + ' a round'], ['ranks', rank(24) === 'Roof raccoon' && goal(23)[0] === 24 && !goal(999), rank(9)]];
  for (const [n, ok, i] of T) console.log(ok ? 'ok  ' : 'FAIL', n, i); if (T.some((x) => !x[1])) process.exit(1);
}
