// Weight for everybody: damped springs that follow a pose, and the push a body feels when it is moved.
// Stateful but repeatable: film.js replays the second before any frame that is not next in line, so a seek and a straight run draw the same picture.
export const clock = { t: 0, shot: 0 };                      // shot: change it at a cut inside a scene, so nothing swings across the cut
export const cutAt = (t, ...cuts) => { clock.shot = cuts.filter((c) => t >= c - 1e-6).length; };
const PI2 = Math.PI * 2;
// f: speed in Hz, z: damping (1 = no overshoot), r: how much of the target's own speed is felt at once (0 = eases in, below 0 = winds up first)
export class Spring {
  constructor(f = 3, z = .5, r = 0) { this.k1 = z / (Math.PI * f); this.k2 = 1 / (PI2 * f) ** 2; this.k3 = r * z / (PI2 * f); this.t = null; }
  to(x, push) {
    const n = x.length, t = clock.t, dt = t - this.t; if (this.t === null || this.s !== clock.shot || dt < -1e-6 || dt > .13 || !this.x || this.x.length !== n) { this.x = x.slice(); this.v = x.map(() => 0); this.a = x.slice(); this.t = t; this.s = clock.shot; return this.x; }
    if (dt < 1e-6) return this.x; const N = Math.ceil(dt * 300), h = dt / N, { k1, k2, k3, x: y, v, a } = this;
    for (let i = 0; i < n; i++) { const d = (x[i] - a[i]) / dt, p = push ? push[i] || 0 : 0; for (let j = 1; j <= N; j++) { const u = a[i] + (x[i] - a[i]) * j / N; y[i] += h * v[i]; v[i] += h * ((u + k3 * d - y[i] - k1 * v[i]) / k2 - p); } a[i] = x[i]; }
    this.t = t; return y;
  }
}
// speed and acceleration of a point that somebody else moves
export class Track {
  constructor(max = 40) { this.m = max; this.t = null; }
  at(p) {
    const t = clock.t, dt = t - this.t, c = [p.x, p.y, p.z]; if (this.t === null || this.s !== clock.shot || dt < -1e-6 || dt > .13 || Math.hypot(...c.map((q, i) => q - this.p[i])) > .6) { this.p = c; this.v = null; this.a = [0, 0, 0]; this.t = t; this.s = clock.shot; return this.a; }
    if (dt < 1e-6) return this.a; const v = c.map((q, i) => (q - this.p[i]) / dt); this.a = this.v ? v.map((q, i) => (q - this.v[i]) / ((dt + this.d) / 2)) : [0, 0, 0]; const l = Math.hypot(...this.a); if (l > this.m) this.a = this.a.map((q) => q * this.m / l); this.v = v; this.d = dt; this.p = c; this.t = t; return this.a;
  }
}
// self-check: node scenes/phys.js
if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('phys.js')) {
  const run = (fps) => { const s = new Spring(3, .4), T = new Track(); let hi = 0, y; for (let i = 0; i <= fps * 3; i++) { clock.t = i / fps; y = s.to([clock.t > .5 ? 1 : 0])[0]; hi = Math.max(hi, y); T.at({ x: 5 * clock.t ** 2, y: 0, z: 0 }); } return [y, hi, T.a[0]]; };
  const [a, h, g] = run(60), [b, k] = run(240), ok = Math.abs(a - 1) < .01 && Math.abs(b - 1) < .01 && h > 1.15 && h < 1.4 && Math.abs(h - k) < .03 && Math.abs(g - 10) < .01; console.log(ok ? 'ok' : 'FAIL', a, h, b, k, g); if (!ok) process.exit(1);
}
