// 23 Floors Up. She climbs by herself. You pick the column, and you hold on when it blows.
import { T, V, G, LITE, clamp, lerp, ss, wob, canvas, renderer, resize, render, warm, warmers, view, post } from './kit.js';
import { clock } from './phys.js';
import { makeRaccoon, furScale } from './raccoon.js';
import { makeWorld, COL, ZA, R, TOPY } from './world.js';
import { makeProps } from './props.js';
import { makePuffs, makeSparks, makeBits } from './fx.js';
import { Game, P, FH, TOPF, ROOF, START, FALL, HANG, NAP, SLIPS, GUST, POT, sill, floorOf, rank, goal, bot } from './game.js';
import { makeInput, store } from './input.js';
import * as snd from './audio.js';
const { sin, cos, PI, exp, min, max, floor, abs, random, atan, tan, sign } = Math, D = PI / 180, $ = (i) => document.getElementById(i), Q = new URLSearchParams(location.search), FRONT = ZA + R, STR = .24;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(48, 1, .1, 1200), W = makeWorld(scene), X = makeProps(scene, W), her = await makeRaccoon(COL, { shells: LITE ? 5 : 6, hairs: LITE ? 3200 : 5000 }); scene.add(her.root); her.root.traverse((o) => { o.renderOrder = -2; }); W.tower.traverse((o) => { o.renderOrder = -1; });
const puffs = makePuffs(60, { col: 0xf4ead8, dark: 0xb9a48c, ink: .4 }), sparks = makeSparks(20), bits = makeBits(puffs, sparks); scene.add(puffs, sparks, bits.gr);
const near = (v, to, r, dt) => v + (to - v) * (1 - exp(-r * dt)), v3 = (p) => V(p.x, p.y, p.z);
const S = { mode: 'title', t: 0, G: new Game(), k: 0, fade: 1, fadeT: .3, pose: '', cut: 0, slow: 0, lean: 0, wx: 0, black: 1, scene: null, st: 0, gl: 0, hint: 0 }, WX = ['clear', 'rain', 'autumn', 'snow'], WXT = { rain: 'It rains now.', autumn: 'Now with leaves.', snow: 'Now it snows.', clear: 'Nice day for it.' };

// ---------- her: rules in, one state for the raccoon out ----------
const face = { lids: 1, brow: .5, ears: 1, mouth: 0 }, look = V(), lookTo = V(); let lookK = 0, tired = 0, blow = 0, hug = 0, rush = .6, wet = 0;
const enter = (name, fade, arc) => { if (S.pose === name) return; her.freeze(); S.pose = name; S.fade = 0; S.fadeT = fade; S.arc = arc; };
function pose(dt) {
  const g = S.G, t = S.t; clock.t = t; S.fade = min(1, S.fade + dt / S.fadeT); const f = { lids: 1, brow: .5, ears: 1, mouth: 0 }; let st, see = null, sk = 1; const eye = cam.position;
  if (S.scene) st = S.scene.pose(S.st, f); else {
    const dy = g.y - (S.y ?? g.y); S.y = g.y; if ((g.mode === 'climb' || g.mode === 'hop') && !g.wet && abs(dy) < .2) S.k += dy / STR; const py = g.y - S.k * STR, G0 = g.gust, blowing = G0 && G0.s === 1;
    tired = near(tired, ss(.42, .08, g.grip), 3, dt); blow = near(blow, blowing ? G0.dir : G0 ? G0.dir * .3 : 0, 7, dt); hug = near(hug, g.hold && g.mode === 'climb' ? 1 : 0, 12, dt); rush = near(rush, clamp(g.v / .52), 8, dt); wet = near(wet, g.wet ? 1 : 0, 12, dt);
    const climb = { mode: 'climb', pos: { x: g.lane * P, y: py, z: 0 }, k: S.k, rush: rush * .92, tired: tired * (1 - rush * .5), hug, blow, kick: wet, careful: .3, slip: S.edge > 0 ? 1 - S.edge : 0 }; S.edge = max(0, (S.edge || 0) - dt * 2.6);
    if (g.mode === 'climb') { enter('climb', .30); st = climb; }
    if (g.mode === 'hop') { if (abs(g.from) === .5) { enter('off', .34, [.10, .16]); st = climb; } else { if (S.pose !== 'off') S.pose = 'climb'; st = { ...climb, pos: { ...climb.pos, x: g.from * P }, hop: { x: g.lane * P, u: g.u, dir: g.dir } }; } }
    if (g.mode === 'ledge') { enter('nap', .36, [.06, .10]); st = { mode: 'nap', pos: { x: g.ledge.gap * P, y: g.ledge.y + .052, z: .25 }, yaw: PI * .5, wake: g.m > NAP - .35 ? 1 : 0 }; }
    if (g.mode === 'slip' && !S.bed) { const m = g.m; enter('slip', .15); st = { mode: 'hang', pos: { x: g.lane * P, y: g.y + .27, z: 0 }, side: S.side, grab: ss(FALL - .17, FALL, m), sw: .5 * exp(-max(0, m - FALL) * 2.2), paddle: 1 - .75 * ss(FALL + .1, FALL + .5, m), turn: .9 }; f.lids = 1.3; f.ears = .2; f.mouth = m < FALL ? .9 : .5 * (1 - ss(FALL, FALL + .3, m)); if (m > FALL - .05) { see = eye; f.brow = .1; } else see = V(g.lane * P, g.y - 3, 1.5); }
    if (S.bed) { enter('bed', .55, [.05, .16]); const b = S.bed; b.t += dt; st = { mode: 'nap', pos: { x: b.x, y: b.y + .052, z: .25 }, yaw: PI * .5, oneEye: 0, wake: b.t > 1.5 && b.t < 3.2 ? .7 : 0 }; if (b.t > 1.4 && b.t < 3.3) see = eye; sk = .6; }
    st.slap = S.slap = near(S.slap || 0, 0, 8, dt);
    if (g.mode === 'climb' || g.mode === 'hop') { // she looks where the trouble is, or the food
      f.brow = lerp(.5, .15, tired); if (G0) { f.ears = .1; f.lids = blowing ? .45 : 1.2; if (!blowing) see = V(g.x - G0.dir * 4, g.y + .6, 2); } else if (g.wet) { f.lids = 1.3; f.ears = .3; f.mouth = .4; }
      S.peek = max(0, (S.peek || 0) - dt); if (S.peek > 0 && S.peek < .95 && !(G0 && G0.s)) { see = eye; sk = 1; f.brow = .85; f.lids = 1.15; f.ears = 1; f.mouth = .35 * ss(.95, .7, S.peek); }   // a look back over her shoulder, at you
      if (!see) { let b = 1.6; for (const e of g.ents) { const d = e.y - g.y; if (d > 2.6) break; const w = e.type === 'donut' && abs(d) < .55 ? .1 : e.type === 'snack' && !e.got && d > -.1 && d < 1 ? .6 : e.type === 'pot' && e.s && e.s < 3 && (e.py - g.y) > 0 ? .4 : e.type === 'pigeons' && e.s === 1 ? .7 : e.type === 'cradle' && d > 0 && d < 1.5 ? .9 : 9; if (w < b) { b = w; see = V(e.x ?? (e.gap ?? e.lane ?? 0) * P, e.type === 'pot' ? e.py : e.y + (e.type === 'donut' ? .2 : 0), e.type === 'donut' ? -.2 : FRONT + .15); if (e.type === 'donut') { f.mouth = .55; f.brow = .9; f.lids = 1.2; } } } if (!S.peek) sk = .8; }
      if (S.mode === 'title' && sin(t * .55) > .1) { see = eye; sk = 1; }
    }
  }
  if (st.see) { see = st.see; sk = st.seeK ?? 1; } for (const k in face) face[k] = near(face[k], f[k], 13, dt); if (see) { if (lookK < .05) look.copy(see); lookTo.copy(see); } lookK = near(lookK, see ? sk : 0, see ? 8 : 5, dt); look.lerp(lookTo, 1 - exp(-9 * dt));
  st.t = t; st.face = face; if (lookK > .02) { st.look = look; st.lookK = lookK; } st.wind = 1 + 2.5 * abs(blow) + W.wind; if (S.fade < 1) { st.fade = S.fade; if (S.arc) st.arc = S.arc; } her.at(st);
}

// ---------- everything on the wall ----------
const M = new T.Matrix4(), q0 = new T.Quaternion(), e0 = new T.Euler(), s0 = V(), mat = (x, y, z, rx, ry, rz, s) => M.compose(V(x, y, z), q0.setFromEuler(e0.set(rx, ry, rz)), s0.setScalar(s));
function things(dt) {
  const g = S.G, t = S.t, n = { awn: 0, wet: 0, crad: 0, pot: 0, ledge: 0, room: 0, line: 0 }, sn = [0, 0, 0, 0], take = (k) => { const o = X[k][n[k]++]; if (o) o.root.visible = true; return o; }, show = !(S.scene && S.scene.name === 'lift'); let op = 0; X.pig.begin();
  if (show) for (const e of [...g.ents, ...(S.bed ? [{ type: 'ledge', y: S.bed.y, gap: S.bed.gap, f: S.bed.f, bed: 1 }] : [])]) {
    const d = e.y - g.y; if (S.bed && !e.bed && abs(e.y - S.bed.y) < 2.2 && e.type !== 'wet') continue; if (S.scene && e.type === 'cradle') continue; if (d > 7.5 || (d < -6 && e.type !== 'pot')) continue;
    if (e.type === 'awning') { const o = take('awn'); if (o) { o.root.position.set(0, e.y, .24); let i = 0; for (let l = -1; l <= 1; l++) if (l !== e.gap) { const p = o.pcs[i++]; p.position.x = l * P; p.children[0].material = o.mats[e.c]; } o.mats[e.c].uniforms.uHit.value = e.hit ? exp(-(g.t - e.hit) * 3) : 0; } }
    if (e.type === 'wet') { const o = take('wet'); if (o) { o.root.position.set(e.lane * P, e.y, ZA); o.m.scale.y = e.len; o.u.uLen.value = e.len; } }
    if (e.type === 'cradle') { const o = take('crad'); if (o) { const sp = cos(e.t * e.w + e.ph), hit = e.hit ? exp(-(g.t - e.hit) * 2.2) : 0; o.root.position.set(e.x, e.y + .02 * hit * sin(t * 24), .36); o.ropes.scale.y = max(.05, (TOPY - .1 - e.y) / 14.3); o.root.rotation.z = -.05 * sp + .06 * hit * sin(t * 15); const a = sin(t * 5.2); o.man.root.rotation.y = PI + (hit > .1 || d < -.5 && d > -2 ? 1.1 * sign(g.x - e.x || 1) : 0); if (hit > .1) o.man.pose({ L: [2.9, .5, .2], R: [2.8, .5, .3], head: [.5, 0, 0] }); else if (d < -.5) o.man.pose({ L: [2.6, .5 + .3 * sin(t * 9), .3], R: [.3, .2, .4], head: [.4, 0, .1] }); else o.man.pose({ L: [.9, .25, .9], R: [2.1 + .25 * a, .35 + .35 * a, .3], head: [-.15, .15 * a, .06 * a], lean: [0, 0, .05 * a] }); } }
    if (e.type === 'pot' && e.py - g.y > -7) { const o = take('pot'); if (o) { o.root.position.set(e.lane * P, 0, FRONT + .10); o.b.position.y = e.y; o.b.visible = true; o.p.visible = e.s < 3; const w = e.s === 1 ? min(1, e.t * 1.6) : 0; o.p.position.set(.03 * w * sin(e.t * 24), e.s < 2 ? e.y : e.py, .10 * ss(.7, 1, e.s === 1 ? e.t : 0) + (e.s === 2 ? .10 : 0)); o.p.rotation.set(e.s === 2 ? e.t * 3.2 : .28 * ss(.7, 1, e.s === 1 ? e.t : 0), 0, w * .22 * sin(e.t * 24) + (e.s === 2 ? e.t * 1.1 : 0)); if (e.s === 1 && random() < dt * 14) bits.spray(V(e.lane * P + (random() - .5) * .2, e.y - .06, FRONT + .15), 1, V(0, -.3, .2), .12, 0xb8a48c, .22); } }
    if (e.type === 'ledge' || e.type === 'donut') { const o = e.type === 'ledge' && take('ledge'), x = e.gap * P; if (o) o.root.position.set(x, e.y, 0); if (d < 5.5 && d > -4 && op < 3) { const r = take('room'); if (r) { W.open.value[op++].set(e.gap > 0 ? 1 : 0, e.f); r.root.position.set(x, e.y, -.03); const nr = clamp(1.6 - abs(d + .1)), joy = e.type === 'ledge' ? (g.ledge === e && g.mode === 'ledge' || e.bed ? 1 : nr * .5) : nr; r.don.visible = r.desk.visible = e.type === 'donut'; r.men.forEach((m, i) => { const a = sin(t * (7 + i) + i * 2); m.root.rotation.y = (i ? -.3 : .2) + .2 * sin(t * .8 + i); m.pose({ L: [.35 + .3 * sin(t * 1.3 + i), .15, .9], R: joy > .3 ? [2.7, .35 + .38 * a, .35 + .2 * a] : [.5 + .2 * sin(t * 1.7 + i), .1, 1.1], head: [.12 * sin(t * 1.1 + i), .15 * sin(t * .9 + i), .10 * joy * a], y: .02 * joy * abs(sin(t * 6 + i)) }); }); } } }
    if (e.type === 'snack') { const c = X.snack[e.kind], i = sn[e.kind], a = e.got ? g.t - e.got : 0; if (i < 6 && a < .24) { let x = e.lane * P, y = e.y + .014 * sin(t * 2.6 + e.y), z = FRONT + .13, s = 1.15; if (e.got) { const m = her.nose(), k = ss(0, .2, a); x = lerp(x, m.x, k); y = lerp(y, m.y - .01, k); z = lerp(z, m.z + .02, k); s = lerp(1.15, .2, ss(.08, .24, a)); } c.setMatrixAt(i, mat(x, y, z, .15, .5 * sin(t * 1.3 + e.y), .12 * sin(t * 1.9 + e.y), s)); sn[e.kind]++; } }
    if (e.type === 'pigeons') { const o = take('line'); if (o) o.root.position.set(0, e.y - .02, FRONT + .10); for (let i = 0; i < e.n; i++) { const x = e.lane * P + (i - (e.n - 1) / 2) * .17; if (e.s < 2) { const al = e.s === 1 ? ss(.9, 2, e.t) : 0; X.pig.add(x, e.y - .02, FRONT + .10, (i % 2 ? .7 : -.5) + .6 * sin(t * 1.1 + i * 2) * (1 - al), { pitch: .06 * sin(t * 6 + i * 2) + .25 * al * abs(sin(t * 9 + i)), squash: al * abs(sin(t * 9 + i)), s: 1.25 }); } else if (e.t < 2.4) { const u = e.t - i * .05, k = max(0, u), sd = i % 2 ? 1 : -1, vx = sd * (.7 + .3 * i); X.pig.add(x + vx * k * (1 + .5 * k), e.y + .3 * k + 1.0 * k * k, FRONT + .15 + 1.5 * k, atan2(vx, 1.5), { fly: 1, flap: .2 + 1.0 * sin(u * 34 + i), pitch: -.35, roll: sd * .2, s: 1.25 }); } } }
  }
  for (const k in n) for (let i = n[k]; i < X[k].length; i++) X[k][i].root.visible = false; for (let i = op; i < 4; i++) W.open.value[i].set(99, 99); X.snack.forEach((c, k) => { c.count = sn[k]; c.visible = sn[k] > 0; c.instanceMatrix.needsUpdate = true; }); X.pig.end(); crew(dt, show);
  const w = X.wind.userData.u, G0 = g.gust; w.uCen.value.set(0, g.y + .6, 0); w.uAl.value = near(w.uAl.value, S.scene ? 0 : G0 ? (G0.s ? .85 : .40) : 0, 4, dt); if (G0) w.uDir.value = G0.dir; X.wind.visible = w.uAl.value > .01; W.gust = near(W.gust || 0, G0 ? (G0.s ? 1 : .35) : 0, 4, dt);
}
const atan2 = Math.atan2, bd = new T.Vector3(), UP = V(0, 1, 0);
function crew(dt, show) { // three workers push the long board; later they stand there and look up
  const g = S.G, b = g.board, B = X.board, t = S.t, C = S.crew ||= { x: 2.6, tip: .7, on: 1 }, vis = show && g.y < 11 && S.mode !== 'title'; B.root.visible = vis; if (!vis) { C.x = 2.6; C.in = 0; return; } C.in = min(1, (C.in || 0) + dt / 1.3); const run = 1 - ss(.1, 1, C.in), x = (b.on ? b.x : C.x0 ?? 0) + run * 3; if (b.on) C.x0 = b.x;
  C.tip = near(C.tip, b.on ? max(.85, b.tip) : .85, b.on ? 30 : 3.2, dt); const hy = .66, hz = 1.02, ty = C.tip, jab = b.s === 'jab' ? 1 : 0, shake = b.s === 'warn' ? .012 * sin(t * 40) : 0, fell = b.on ? 0 : ss(0, .9, b.t);
  const px = x + shake + fell * .9, pz = lerp(FRONT + .10, 1.6, fell); B.m.position.set(px, ty, pz); bd.set(x - px, hy - ty, hz - pz); const len = bd.length(); B.m.quaternion.setFromUnitVectors(UP, bd.normalize().negate()); X.uLen.value = len + .45;
  B.men.forEach((m, i) => { const s = i - 1, wk = run > .02 ? sin(t * 13 + i) : 0, up = clamp((ty - 1.2) / 3), look_ = clamp((g.y - 1) * .35, 0, .85); m.root.position.set(x + s * .33, .02 * abs(wk), hz + .22 + .16 * abs(s) - .04 * jab); if (b.on) { m.root.rotation.y = PI + s * .55; const h = .10 * jab; m.pose({ L: [1.35 + h * 3 + up * .2, -.25, .35 - h], R: [1.55 + h * 3 + up * .2, -.25, .30 - h], head: [-look_, s * .25, 0], lean: [.10 + .16 * jab, 0, .05 * wk], y: -.03 * (b.s === 'warn' ? 1 : 0) + .03 * jab }); } else { m.root.rotation.y = PI + s * .3; const a = sin(t * (6 + i) + i); m.pose(i === 1 ? { L: [.2, .75, 1.9], R: [.2, .75, 1.9], head: [-look_, 0, .1 * sin(t)] } : { L: i ? [2.7, .3 + .2 * a, .3] : [.2, .1, .3], R: i ? [.1, .1, .2] : [2.6, .4 + .25 * a, .4], head: [-look_, 0, 0] }); } });
}

// ---------- roof, cage, elevator ----------
const CZ = -1.42, cage = X.cage; cage.root.position.set(0, ROOF, CZ);
const doorTo = (k) => { cage.door.position.y = cage.h * (1 - k); };
const roof = { name: 'roof', len: 6.2, start() { doorTo(0); this.dropped = 0; },
  pose(t, f) {
    if (t < .5) { enter('edge', .5, [.10, .12]); f.lids = 1.2; return { mode: 'sit', pos: { x: S.rx * .9, y: TOPY + .06, z: .0 }, yaw: PI, see: V(0, ROOF, CZ) }; }
    if (t < 2.95) { enter('walk', .5, [.10, 0]); const u = clamp((t - 1.0) / 1.9), x0 = S.rx * .9, z0 = -.42, dx = -x0, dz = CZ + .02 - z0, L = Math.hypot(dx, dz), d = L * ss(0, 1, u); f.brow = .8; f.ears = 1; return { mode: 'walk', pos: { x: x0, y: ROOF, z: z0 }, yaw: atan2(dx, dz), k: d / .26, see: V(0, ROOF + .08, CZ - .24), seeK: .8 }; }
    if (t < 4.5) { enter('eat', .4); return { mode: 'eat', pos: { x: 0, y: ROOF + .012, z: CZ + .0 }, yaw: PI, dish: { x: 0, y: ROOF + .06, z: CZ - .24 } }; }
    enter('caught', .45, [.05, 0]); f.lids = 1.3; f.ears = t > 5 ? .9 : .3; f.brow = .15; return { mode: 'sit', pos: { x: 0, y: ROOF + .012, z: CZ }, yaw: .15, low: .02, see: cam.position };
  },
  step(t) { if (t > 4.35) { doorTo(clamp((t - 4.35) / .12) ** 2); if (!this.dropped && t > 4.47) { this.dropped = 1; snd.fx.door(); S.shake = .5; for (let i = 0; i < 6; i++) bits.dust(V((i - 2.5) * .09, ROOF + .02, CZ + .45), V((i - 2.5) * .2, .15, .3), .10, .6); } } else if (t > 3.1 && !this.ate) { this.ate = 1; snd.fx.snack(); } },
  cam: (t) => ({ p: [lerp(.9, .06, ss(0, 5, t)), ROOF + lerp(1.35, .95, ss(1, 5.5, t)), lerp(2.7, 1.05, ss(.3, 5, t))], at: [0, ROOF + lerp(.22, .36, ss(3, 5, t)), lerp(-.5, CZ, ss(.4, 2.6, t))], half: lerp(1.0, .62, ss(1, 5, t)) }) };
const lift = { name: 'lift', len: 6.4, start() { X.lift.root.visible = true; cage.root.position.set(X.lift.at[0] - .16, X.lift.at[1] + .325, X.lift.at[2] + .05); doorTo(1); snd.music('lift'); W.light(4, 99); },
  pose(t, f) { S.pose = 'lift'; S.fade = 1; const y = X.lift.at[1] + .337; f.brow = .3 + .4 * ss(3, 4, t); f.lids = t % 3 > 2.4 ? .5 : 1; return { mode: 'sit', pos: { x: -.16, y: y + .004 * abs(sin(t * 6.6)), z: .02 }, yaw: .1, see: t > 2 && t < 3.4 ? V(.7, y + 1.2, .3) : cam.position }; },
  step(t) { const m = X.lift.man, a = sin(t * 6.6); m.pose({ L: [.2 + .15 * a, .1, .5], R: [.35, .12 + .05 * a, 1.2 + .25 * a], head: [.05 * a, -.35 + .25 * sin(t * 1.1), .13 * a], lean: [0, 0, .06 * a], y: .012 * abs(a) }); X.lift.root.position.y = X.lift.at[1] + .006 * sin(t * 21) * ss(6.4, 0, t); },
  cam: (t) => ({ p: [.02 + .10 * sin(t * .5), X.lift.at[1] + .92, lerp(3.4, 2.9, ss(0, 6, t))], at: [.07, X.lift.at[1] + .72, 0], half: .84 }), end() { X.lift.root.visible = false; cage.root.position.set(0, ROOF, CZ); doorTo(0); } };
function scene_(s) { S.scene?.end?.(); S.scene = s; S.st = 0; s?.start(); }
function cut(fn) { if (S.cutFn) return; S.cutFn = fn; } // dip to dark, change, come back
function afterRoof() { cut(() => { scene_(null); S.G.next(); newRound(); say(`Round ${S.G.round}<small>${WXT[W.wx]}</small>`, 1.8); snd.music('play'); }); }
function newRound() { clock.shot++; S.y = undefined; S.k = 0; S.pose = 'climb'; S.fade = 1; S.crew = null; W.wx = WX[(S.G.round - 1) % 4]; W.light(1, 99); camFirst = true; lookK = 0; S.bed = null; }

// ---------- camera ----------
const C = { x: 0, y: 0, d: 0, az: 0, el: 0, up: 0, roll: 0 }, CV = {}; let camFirst = true; const look3 = V(), pos3 = V();
const damp = (k, to, T_, dt) => { if (camFirst) { C[k] = to; CV[k] = 0; return; } const w = 2 / T_, x = w * dt, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x), d = C[k] - to, tmp = ((CV[k] || 0) + w * d) * dt; CV[k] = ((CV[k] || 0) - w * tmp) * e; C[k] = to + (d + tmp) * e; };
function camera(dt) {
  const g = S.G, as = view.w / view.h, tall = as < 1; S.shake = near(S.shake || 0, 0, 7, dt);
  if (S.scene) { const c = S.scene.cam(S.st), h = c.half / min(1, as * 1.15), p = pos3.set(...c.p), a = look3.set(...c.at); if (S.camMix < 1) { S.camMix = min(1, S.camMix + dt / 1.6); const k = ss(0, 1, S.camMix); p.lerpVectors(S.cp, p, k); a.lerpVectors(S.ca, a, k); } cam.position.copy(p); const fv = 2 * atan(h / p.distanceTo(a)) / D; S.fv = S.camMix < 1 ? lerp(S.cf, fv, ss(0, 1, S.camMix)) : fv; cam.fov = S.fv; cam.lookAt(a); }
  else {
    const f = 1 + g.y / FH, slip = g.mode === 'slip', nap = g.mode === 'ledge', title = S.mode === 'title', end = !!S.bed, m = g.m; const Hh = tall ? 2.12 / as : lerp(3.5, 3.1, clamp(as - 1)), fov = tall ? 50 : 44, d0 = Hh / 2 / tan(fov / 2 * D);
    const caught = slip && m > FALL * .8, zoom = end ? .56 : caught ? .60 : nap ? .72 : title ? (tall ? .74 : .80) : S.wetz ? .9 : 1; const hx = end ? S.bed.x : g.x, hy = end ? S.bed.y + .1 : g.y;
    const lead = end ? (tall ? -.25 : -.02) : caught || nap ? .02 : title ? (tall ? -.03 : .02) : .20; const high = ss(3, 22, f), down = lerp(-.05, .22, high) + (slip && !caught ? .16 : 0) + .10 * sin(f * .9) * high;
    damp('x', hx * (caught || nap || end ? .95 : tall ? .62 : .5) + (g.mode === 'hop' ? g.dir * .10 : 0), .55, dt); damp('y', hy + (g.mode === 'climb' || g.mode === 'hop' ? g.v * .18 : 0), slip && m < FALL ? .34 : .28, dt); damp('up', lead * Hh * zoom, caught ? .42 : .8, dt); damp('d', d0 * zoom, caught ? .42 : nap ? .6 : 1.0, dt);
    damp('az', title ? .52 + .10 * sin(S.t * .2) : .42 * sin(f * .42 + 2.6) - .10 * C.x, 1.2, dt); damp('el', down, 1.0, dt); const G0 = g.gust; damp('roll', (g.mode === 'hop' ? -g.dir * .040 * sin(PI * clamp(g.u * 1.1)) : 0) + (G0 && G0.s ? G0.dir * .035 : 0) + (slip && !caught ? S.side * .05 : 0), .30, dt); camFirst = false;
    const side = tall ? -C.az * .75 * (end || caught || nap ? .3 : 1) : title ? .9 : end ? -.66 : 0, a = C.az, e = C.el; look3.set(C.x + side, C.y + C.up, .15); pos3.set(look3.x + sin(a) * cos(e) * C.d, look3.y + sin(e) * C.d, look3.z + cos(a) * cos(e) * C.d); pos3.y = max(.35, pos3.y); cam.position.copy(pos3); S.fv = cam.fov = fov; cam.lookAt(look3); cam.rotateZ(C.roll);
    if (W.gust > .05) { cam.rotateX(.004 * W.gust * wob(S.t * 5, 3)); cam.rotateY(.005 * W.gust * wob(S.t * 4, 7)); }
  }
  if (S.shake > .01) { cam.rotateX(S.shake * .012 * wob(S.t * 18, 1)); cam.rotateZ(S.shake * .014 * wob(S.t * 16, 4)); }
}
post.uTaper.value = 55; post.uVig.value = .18; const shC = V();
function draw(dt, pic = true) { G.uT.value = S.t; const lit = S.scene === lift, f = S.scene === roof ? 25 : 1 + S.G.y / FH; if (!lit) W.light(f, dt); pose(dt); things(dt); camera(dt); W.tick(S.t, dt, { x: S.G.x, y: S.G.y }); if (S.mode !== 'title') W.moonBy(cam, f, atan(tan(cam.fov / 2 * D) * view.w / view.h)); her.root.updateMatrixWorld(true); bits.tick(dt); W.tower.visible = !lit; post.uFade.value = S.black; { const px = 2 * cam.position.distanceTo(her.root.position) * tan(cam.fov / 2 * D) / G.uPx.value.y; furScale(px); her.hair.geometry.setDrawRange(0, 15 * floor((LITE ? 3200 : 5000) * clamp(.0016 / px, .3, 1))); } if (lit) shC.set(...X.lift.at).setY(X.lift.at[1] + .8); else if (S.scene) shC.set(0, ROOF, -.8); else shC.set(0, S.G.y + .6, .2); if (pic) render(scene, cam, shC, lit ? 1.8 : 2.7); }

// ---------- what happens ----------
let msgT = 0; const say = (h, s = 1) => { $('msg').innerHTML = h; $('msg').classList.add('s'); msgT = s; };
const WORD = { touch: ['Tap left or right to hop', 'Keep your finger down'], mouse: ['Click left or right to hop', 'Keep the button down'], keys: ['Left and right arrows to hop', 'Hold space'], pad: ['Stick left or right to hop', 'Hold A'] }, PAW = '<svg viewBox="0 0 24 24"><g fill="#fff4dc" stroke="#10123a" stroke-width="3.4" paint-order="stroke" stroke-linejoin="round"><path d="M12 11c4 0 7 4 6.4 7.4C18 21.2 14.6 20 12 20s-6 1.2-6.4-1.6C5 15 8 11 12 11z"/><ellipse cx="4" cy="11" rx="2" ry="3" transform="rotate(-28 4 11)"/><ellipse cx="9" cy="5.6" rx="2" ry="3.3" transform="rotate(-8 9 5.6)"/><ellipse cx="15" cy="5.6" rx="2" ry="3.3" transform="rotate(8 15 5.6)"/><ellipse cx="20" cy="11" rx="2" ry="3" transform="rotate(28 20 11)"/></g></svg>'; $('lives').innerHTML = PAW.repeat(SLIPS);
const hourAt = (f) => { const K = [[1, 14], [17, 21], [20, 23], [25, 27]], i = max(1, K.findIndex(([a]) => a >= f)); const [a, b] = [K[i - 1], K[i]]; return lerp(a[1], b[1], clamp((f - a[0]) / (b[0] - a[0]))); }, clockText = (h) => { const m = floor(h * 4) * 15, H = floor(m / 60) % 24; return `${(H + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')} ${H < 12 ? 'AM' : 'PM'}`; };
const put = (i, v) => { if ($(i).textContent !== String(v)) $(i).textContent = v; };
const hud = () => { const g = S.G; put('n', S.scene ? TOPF : floorOf(g.y)); put('clk', clockText(hourAt(S.scene ? 25 : 1 + g.y / FH))); $('grip').style.transform = `scaleX(${g.grip.toFixed(3)})`; $('grip').style.background = g.grip < .28 ? '#ff7a5c' : g.grip < .55 ? '#ffd84d' : '#9fe08a'; $('gw').classList.toggle('low', g.grip < .28); [...$('lives').children].forEach((e, i) => e.classList.toggle('x', i >= SLIPS - g.slips)); $('lives').setAttribute('aria-label', SLIPS - g.slips + ' slips left'); };
const chest = () => her.point('chest');
const OOPS = { awning: 'Awning!', wet: 'Slippery!', pigeons: 'Pigeons!', gust: 'Too windy!', cradle: 'Sorry, sir!', pot: 'Flower pot!', grip: 'Out of grip!' };
function event([e, a, b]) {
  const g = S.G, live = S.mode === 'play', fx = live ? snd.fx : {}, at = V(g.x, g.y, FRONT + .05);
  if (e === 'hop') { fx.hop?.(); if (live) S.hops = (S.hops || 0) + 1; }
  if (e === 'land') { S.slap = 1; fx.land?.(); for (let i = 0; i < 3; i++) bits.dust(V(g.lane * P + (i - 1) * .12, g.y + .10, FRONT + .02), V((i - 1) * .3, .1, .25), .055, .45, .7); }
  if (e === 'hop' && !(S.peek > 0) && g.ents.some((q) => { const d = q.y - g.y; return d > 0 && d < 1.3 && (q.type === 'awning' ? q.gap === g.lane : q.lane === g.from && q.type !== 'snack'); })) S.peek = 1.35;
  if (e === 'edge') { S.edge = .98; fx.edge?.(); }
  if (e === 'slip') { S.side = g.lane === 0 ? (random() < .5 ? 1 : -1) : g.lane > 0 ? 1 : -1; S.slow = .16; S.shake = 1; (a === 'pot' || a === 'cradle' ? fx.bonk : fx.slip)?.(); if (live) { say(OOPS[a] || 'Oops!', 1); I.rumble(.8, 160); } for (let i = 0; i < 4; i++) bits.dust(at.clone().add(V((random() - .5) * .3, .1, 0)), V((random() - .5) * .8, .3, .4), .08, .6); if (a === 'grip') void 0; }
  if (e === 'catch') { S.shake = .7; fx.grab?.(); I.rumble(.5, 90); for (let i = 0; i < 4; i++) bits.dust(V(g.x + (i - 1.5) * .05, g.y + .28, FRONT + .03), V((i - 1.5) * .25, -.2, .25), .05, .5); }
  if (e === 'over') { fx.grab?.(); const f = max(1, floorOf(g.y1 + .3)), gap = g.lane === 0 ? (S.side > 0 ? .5 : -.5) : g.lane * .5; S.bed = { gap, x: gap * P, y: sill(f), f, t: 0 }; S.overT = 2.1; if (live) { fx.over(); snd.music('end'); } }
  if (e === 'wet') fx.wet?.(); if (e === 'ledge') { fx.nap?.(); if (live && g.naps === 1) say('Nap time<small>Grip comes back</small>', 1.3); }
  if (e === 'warn') fx.whiff?.(); if (e === 'jab') fx.jab?.(); if (e === 'boop') { fx.boop?.(); S.shake = .4; S.slap = 1; if (live) say('Hey!', .7); I.rumble(.4, 80); } if (e === 'whiff') fx.whiff?.(); if (e === 'away') { fx.clatter?.(); if (live) say('Too short!<small>That was their longest board</small>', 1.7); }
  if (e === 'wind') { fx.wind?.(); if (live) say(`Hold on!<small>${WORD[I.mode][1]}</small>`, GUST.warn + .5); } if (e === 'blow') { fx.blow?.(); } if (e === 'held') fx.good?.();
  if (e === 'snack') { S.peek = 1.25; fx.snack?.(); bits.spray(her.nose(), 6, V(0, .5, .5), .5, [0x7a58c0, 0xe0b070, 0xe0a24a, 0xe23b3b][a], .16); } if (e === 'donut') { fx.mmm?.(); if (live && g.donuts === 1) say('Donut.<small>Wrong side of the glass</small>', 1.5); }
  if (e === 'near') { const n = min(a, 6); S.slow = .30; S.shake = .35; S.peek = 1.15; fx.claw?.(n); I.rumble(.35, 60); for (let i = 0; i < 2; i++) bits.spray(V(g.x + (i ? .11 : -.11), g.y + .05, FRONT + .03), 5, V(0, -.1, .5), .45, [0xcdb692, 0xa89478][i], .17); if (live) say(`<span style="font-size:${.95 + .13 * n}em">Close!${a > 1 ? ' x' + a : ''}</span>`, .9); } if (e === 'coo') fx.coo?.(); if (e === 'flap') fx.flap?.(); if (e === 'wobble') fx.wobble?.(); if (e === 'drop') fx.drop?.();
  if (e === 'crash') { const nr = clamp(1 - abs(b - g.y) / 6, .15, 1); fx.crash?.(nr); bits.spray(V(a * P, b, FRONT + .15), 14, V(0, 1.1, .6), 1.1, 0xc8623e, .4); bits.spray(V(a * P, b, FRONT + .15), 8, V(0, 1.2, .5), .9, 0x4a3028, .3); }
  if (e === 'floor' && live) { if (a === 17) say('Sunset', 1.6); if (a === 20) say('Night<small>She keeps going</small>', 1.6); if (a === 23) { say('23rd floor<small>Something smells of cat food</small>', 2); } }
  if (e === 'roof') { if (!live) return; S.rx = g.x; S.cp = cam.position.clone(); S.ca = look3.clone(); S.cf = cam.fov; S.camMix = 0; scene_(roof); say('The roof!', 1.4); fx.good(); }
}
function step(dt) {
  const g = S.G; if (S.scene) { S.st += dt; S.scene.step(S.st); if (S.st > S.scene.len) S.scene === roof ? cut(() => { scene_(lift); clock.shot++; lookK = 0; say('And down again', 2); }) : afterRoof(); return; }
  if (S.mode === 'title') { g.y += .10 * dt; g.k += .10 * dt; g.v = .10; g.grip = .8; g.t += dt; for (const e of g.ents) e.t += dt; if (g.y > FH * 16.5) g.y = FH * 14.5; return; }
  if (Q.has('bot')) bot(g); else g.setHold(I.hold); const was = g.v; g.step(dt); void was; for (const e of g.ev.splice(0)) event(e);
}

// ---------- screens ----------
const show = (...on) => ['title', 'paused', 'end'].forEach((i) => { $(i).hidden = !on.includes(i); });
const ui = { windy: () => !!S.G.gust, mode: (m) => { $('how').textContent = `${WORD[m][0]}. ${{ touch: 'Hold', mouse: 'Hold', keys: 'Hold space', pad: 'Hold A' }[m]} to hug the wall.`; $('keys').textContent = 'Hop: left and right arrows, A and D, or tap the sides. Hug the wall: space, or keep a finger down.'; },
  press: (d) => { if (S.mode !== 'play') return; if (S.scene) { if (S.st > .9) S.st = max(S.st, S.scene.len); return; } S.G.press(d); }, padA: () => { if (S.mode === 'title' || S.mode === 'end' && S.endT > .5) play(); else if (S.mode === 'paused') resume(); } };
const I = makeInput(canvas, ui); I.onPause = () => { if (S.mode === 'play') pause(); else if (S.mode === 'paused') resume(); };
function titleShot() { S.G = new Game(); S.G.ents = []; S.G.board.on = false; S.G.y = S.G.top = FH * 14.6; S.G.lane = 0; S.mode = 'title'; newRound(); S.k = 0; W.light(15.4, 99); }
function play() { snd.start(); snd.music('play'); document.activeElement?.blur(); show(); cut(() => { S.scene?.end?.(); S.scene = null; S.G = new Game(); S.mode = 'play'; newRound(); S.hops = 0; $('hud').hidden = false; $('msg').classList.remove('s'); I.clear(); I.playing = true; hud(); say(WORD[I.mode][0], 3.2); }); if (S.black > .5) S.black = 1; }
function pause() { S.mode = 'paused'; I.playing = false; show('paused'); snd.quiet(true); $('resume').focus({ preventScroll: true }); }
function resume() { S.mode = 'play'; show(); I.clear(); I.playing = true; snd.quiet(false); document.activeElement?.blur(); }
const WHY = {
  awning: ['Beaten by a sun shade.', 'The awning was on sale. She took it.', 'Forehead 0, awning 1.'], pigeons: ['The pigeons would like a word.', 'Lost an argument with three pigeons.', 'That was their wire, not hers.'],
  gust: ['The wind said no.', 'She let go to wave. Bad moment.', 'Her tail worked as a sail.'], cradle: ['The window cleaner says sorry too.', 'Now there is a raccoon print on a clean window.', 'He only wanted to finish floor nine.'],
  pot: ['Somebody is missing a geranium.', 'She did not order flowers.', 'Gardening is dangerous up here.'], grip: ['Her fingers handed in their notice.', 'Should have stopped for pizza.', 'Four paws, no strength, one nap.'] };
const line = (g, n) => n < 3 ? 'Got as far as the mail room.' : g.donuts > 2 && n % 2 ? `Looked at ${g.donuts} donuts. Ate none of them.` : (WHY[g.why] || WHY.grip)[(n + g.snacks) % 3];
function result() {
  const g = S.G, n = g.floors(), old = store.get('floors', 0); S.score = n; S.mode = 'end'; S.endT = 0; if (n > old) { store.set('floors', n); snd.fx.best(); } $('rank').textContent = rank(n); const to = goal(n); $('next').hidden = !to; if (to) $('next').textContent = `${to[0] - n} more for "${to[1]}"`;
  S.clock = clockText(hourAt(1 + g.top / FH)); S.line = line(g, n); $('es').textContent = n; $('eu').textContent = n === 1 ? 'floor' : 'floors'; $('eb').textContent = n > old ? (old ? 'new best' : 'first go') : 'best ' + old; $('sum').textContent = S.sum = `${S.clock}, ${g.close || 'no'} close ${g.close === 1 ? 'call' : 'calls'}`; $('who').textContent = S.line;
  I.playing = false; show('end'); $('hud').hidden = true; $('replay').focus({ preventScroll: true });
}
// a picture to send: the game as it stands, with the result on it
function card() {
  const w = 1080, h = 1350, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h; draw(0); const k = max(w / canvas.width, h / canvas.height), cw = w / k, ch = h / k; x.drawImage(canvas, (canvas.width - cw) / 2, (canvas.height - ch) * .28, cw, ch, 0, 0, w, h);
  x.fillStyle = '#fff4dc'; x.fillRect(0, h - 440, w, 440); const t = (s, X, Y, size, col, stroke) => { x.font = `900 ${size}px Mont, sans-serif`; while (x.measureText(s).width > w - X - 60) x.font = `900 ${size -= 4}px Mont, sans-serif`; if (stroke) { x.lineJoin = 'round'; x.lineWidth = size * .2; x.strokeStyle = '#10123a'; x.strokeText(s, X, Y); } x.fillStyle = col; x.fillText(s, X, Y); };
  t('23 FLOORS UP', 60, 130, 92, '#ffd84d', 1); t(`${S.score} ${S.score === 1 ? 'floor' : 'floors'}`, 60, h - 270, 170, '#10123a'); t(S.sum, 60, h - 175, 56, '#10123a'); t(S.line, 60, h - 80, 52, '#10123a'); return c;
}
$('video').href = 'https://www.youtube.com/shorts/YLxPlpqp0yE';
$('play').onclick = $('replay').onclick = $('again').onclick = play; $('resume').onclick = resume; $('pause').onclick = pause;
$('share').onclick = async () => {
  const url = location.href.split(/[?#]/)[0], text = `My raccoon climbed ${S.score} floors in 23 Floors Up. ${S.line} Beat that.`, blob = new Promise((r) => card().toBlob(r, 'image/png')), done = (w) => { $('share').textContent = w; setTimeout(() => { $('share').textContent = 'Dare a friend'; }, 1600); };
  try { if (navigator.share) { const f = new File([await blob], '23-floors-up.png', { type: 'image/png' }), d = { text, url }; if (navigator.canShare?.({ files: [f] })) d.files = [f]; await navigator.share(d); } else { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob, 'text/plain': new Blob([text + ' ' + url], { type: 'text/plain' }) })]); done('Copied'); } } catch (e) { if (e.name !== 'AbortError') try { await navigator.clipboard.writeText(text + ' ' + url); done('Copied'); } catch { /* no clipboard here */ } } };
const sound = () => document.querySelectorAll('.snd').forEach((b) => { b.textContent = snd.isOn() ? 'Sound on' : 'Sound off'; }); document.querySelectorAll('.snd').forEach((b) => { b.onclick = () => { snd.start(); snd.toggle(); sound(); }; }); sound();
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (S.mode === 'play') pause(); else snd.quiet(true); } else if (S.mode !== 'paused') snd.quiet(false); });
addEventListener('keydown', (e) => { if ((S.mode === 'title' || S.mode === 'end' && S.endT > .5) && (e.code === 'Enter' || e.code === 'Space') && !e.repeat && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); play(); } });

// ---------- run ----------
const cap = () => min(LITE ? 1.7 : 2, devicePixelRatio || 1, Math.sqrt((LITE ? 7e5 : 2.1e6) / (innerWidth * innerHeight))); let sc = Q.has('scale') ? +Q.get('scale') : cap(); resize(sc); addEventListener('resize', () => { if (!Q.has('scale')) sc = min(sc, cap()); resize(sc); });
function tickAll(raw, pic = true) {
  I.read(); if (S.mode === 'paused') return; S.slow = max(0, S.slow - raw); const dt = raw * (S.slow > 0 ? .35 : 1); S.t += dt; S.endT = (S.endT || 0) + raw; if (S.cutFn) { S.black = min(1, S.black + raw * 6); if (S.black >= 1) { const f = S.cutFn; S.cutFn = null; f(); } } else S.black = max(0, S.black - raw * 3.2);
  if (S.mode !== 'end') { const n = Math.ceil(dt / .0168), h = dt / n; for (let i = 0; i < n; i++) step(h); if (S.mode === 'play') hud(); if (!S.G.on) { S.overT -= dt; if (S.overT <= 0) result(); } }
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('msg').classList.remove('s'); } draw(dt, pic); const f = 1 + S.G.y / FH; snd.tick({ high: clamp(S.G.y / ROOF), wind: clamp(W.wind * .5 + (W.gust || 0) * .5), pace: clamp((S.G.round - 1) / 4 + f / 80), night: W.on });
}
let last = 0, acc = 0, cnt = 0; function frame(now) {
  requestAnimationFrame(frame); const raw = min(.25, (now - last) / 1000); last = now; if (raw <= 0) return; tickAll(min(raw, .05)); if (later.length && (S.mode !== 'title' || cnt % 2)) later.pop()();
  if (raw < .2 && S.mode !== 'paused' && !Q.has('scale')) { acc += raw; if (++cnt === 45) { if (acc / 45 > .0205 && sc > .5) { sc = max(.5, sc * .84); resize(sc); } acc = cnt = 0; } } // slow device: fewer pixels
}
titleShot(); ui.mode(I.mode); await warm(scene, cam); const [jobs, later] = warmers(scene, cam), rest = () => new Promise((r) => setTimeout(r));
show('title'); $('lt').hidden = true; const button = performance.now(); if (Q.has('still')) while (later.length) later.pop()(); for (let t = performance.now(); jobs.length;) { jobs.pop()(); if (performance.now() - t > 24) { await rest(); t = performance.now(); } } tickAll(.016); $('load').style.opacity = 0; setTimeout(() => $('load')?.remove(), 500); if (!Q.has('still')) requestAnimationFrame((t) => { last = t; frame(t); });
window.game = { S, I, W, X, C, cam, her, play, tickAll, draw, G, scene_, roof, lift, result, cut, button, ready: performance.now(), card, get sc() { return sc; },
  // for pictures: run the real game with the bot until something is true, or go to a height
  until(fn, max_ = 200, drive = bot) { let t = 0; while (!fn(S.G, S) && t < max_) { drive?.(S.G); tickAll(1 / 60, false); t += 1 / 60; } for (let i = 0; i < 2; i++) tickAll(1 / 60); return +t.toFixed(1); }, to(y) { S.G.y = S.G.top = y; S.G.board.on = y < 4.7; S.G.board.t = 9; S.y = undefined; S.G.slips = 0; S.G.safeT = 0; clock.shot++; camFirst = true; for (let i = 0; i < 40; i++) { tickAll(1 / 60, false); } W.light(1 + y / FH, 99); draw(1 / 60); } };
