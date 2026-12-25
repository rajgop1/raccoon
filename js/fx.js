// Drawn effects: inked dust, flying grains, sparkles, motes.
import { T, V, G, gy, cel, inst, fxMat, fxObj, rng } from './kit.js';
const { sin, cos, max } = Math;
// ---------- puffs: camera-facing quads that draw one lumpy, two-tone, inked cloud each ----------
export function makePuffs(N = 160, { col = 0xc3a9b4, dark = 0x857099, ink = .6 } = {}) {
  const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
  const a = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4), b = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4); a.setUsage(T.DynamicDrawUsage); b.setUsage(T.DynamicDrawUsage); g.setAttribute('ia', a); g.setAttribute('ib', b); g.instanceCount = N;
  const m = fxMat({ uniforms: { uC: { value: new T.Color().setHex(col) }, uD: { value: new T.Color().setHex(dark) }, uInkA: { value: ink } }, vpars: 'attribute vec4 ia,ib; varying vec4 vB; varying float vS;', // ia = xyz size, ib = age 0..1, seed, alpha, stretch
    vert: 'vB=ib;vS=ia.w;float an=ib.y*6.28;vec2 q=position.xy;q=vec2(q.x*cos(an)-q.y*sin(an),q.x*sin(an)+q.y*cos(an));q.y*=ib.w;mv=viewMatrix*modelMatrix*vec4(ia.xyz,1.);mv.xy+=q*ia.w;mv.z+=ia.w*.35;',
    fpars: 'varying vec4 vB; varying float vS; uniform vec3 uC,uD; uniform float uInkA;',
    frag: `if(vB.z<=0.)discard; vec2 p=vU*2.-1.; float sd=vB.y*37.,age=vB.x,r=length(p); if(r>.98)discard;
     // billow: domain-warped noise over a soft ball, eaten away as it ages, two flat tones and a thin broken ink line
     vec2 wq=p+.35*vec2(fb(p*1.6+sd+age*.5)-.5,fb(p*1.6+sd+9.-age*.4)-.5); float n=fb(wq*2.1+sd-vec2(0.,age*.7)); float bl=1.-abs(vn(wq*3.1+sd*1.3)*2.-1.);
     float den=1.02-r*1.18+(n-.5)*1.15+(bl-.5)*.22-age*age*.95; float inside=smoothstep(.20,.27,den); float veil=smoothstep(.02,.24,den)*.34; if(max(inside,veil)<.02)discard;
     float li=dot(normalize(vec3(p,sqrt(max(.05,1.-r*r)))),normalize(vec3(-.35,.80,.45)))*.7+(bl-.5)*.55+(n-.5)*.6; vec3 c=mix(uD,uC,smoothstep(.16,.24,li)); c=mix(c,uC*1.10,smoothstep(.58,.64,li));
     float ln=smoothstep(.20,.235,den)*smoothstep(.31,.265,den)*step(.42,vn(p*4.+sd))*(1.-.6*age); c=mix(c,uD*.50,ln*uInkA);
     float al=vB.z*max(inside*.94,veil)*(1.-.45*age)*smoothstep(0.,vS*.5+.01,gz-vZ)*smoothstep(vS*1.6,vS*4.2,vZ); o=vec4(c*al,al);` });
  const o = fxObj(new T.Mesh(g, m)); let n = 0; o.renderOrder = 4;
  o.userData = { m, begin() { n = 0; }, add(p, size, age, seed, alpha = 1, stretch = .8) { if (n >= N || age <= 0 || age >= 1) return; a.setXYZW(n, p.x, p.y, p.z, size); b.setXYZW(n, age, seed, alpha, stretch); n++; }, end() { for (let i = n; i < N; i++) { a.setXYZW(i, 0, -999, 0, 0); b.setXYZW(i, 0, 0, 0, 1); } a.needsUpdate = b.needsUpdate = true; } };
  return o;
}
export function makeSparks(N = 60, col = 0xffffff) {
  const g = new T.BufferGeometry(), p = new T.BufferAttribute(new Float32Array(N * 3), 3), s = new T.BufferAttribute(new Float32Array(N * 2), 2); g.setAttribute('position', p); g.setAttribute('sz', s); const u = { uCol: { value: new T.Color().setHex(col) } };
  const m = fxMat({ uniforms: u, vpars: 'attribute vec2 sz; varying float vA;', vert: 'mv=viewMatrix*vec4(position,1.);vA=sz.y;gl_PointSize=sz.x*projectionMatrix[1][1]*uPx.y/max(.1,-mv.z);', fpars: 'uniform vec3 uCol; varying float vA;', frag: 'if(vA<=0.)discard;vec2 q=gl_PointCoord*2.-1.;float r=length(q),a=max(smoothstep(.26,.18,r),smoothstep(.030,.012,abs(q.x)*abs(q.y))*smoothstep(1.,.3,r))*vA;if(a<.01)discard;o=vec4(uCol*a,a);' });
  const o = fxObj(new T.Points(g, m)); let n = 0; o.renderOrder = 6; o.userData = { u, begin() { n = 0; }, add(q, size, a) { if (n >= N || a <= 0) return; p.setXYZ(n, q.x, q.y, q.z); s.setXY(n, size, a); n++; }, end() { for (let i = n; i < N; i++) s.setXY(i, 0, 0); p.needsUpdate = s.needsUpdate = true; } }; return o;
}
export function makeMotes(N = 220, { box = [30, 14, 30], size = .06, col = 0xfff0cf, seed = 5, drift = [.5, .12, .2], alpha = .8, soft = 0 } = {}) {
  const r = rng(seed), p = new Float32Array(N * 3), s = new Float32Array(N * 3); for (let i = 0; i < N; i++) { p.set([r(), r(), r()], i * 3); s.set([.4 + r() * r() * 1.6, r(), r()], i * 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('sd', new T.BufferAttribute(s, 3));
  const u = { uCen: { value: V() }, uBox: { value: V(...box) }, uSz: { value: size }, uCol: { value: new T.Color().setHex(col) }, uAl: { value: alpha }, uDr: { value: V(...drift) }, uFl: { value: 0 } };
  const m = fxMat({ uniforms: u, vpars: 'attribute vec3 sd; uniform vec3 uCen,uBox,uDr; uniform float uSz,uFl; varying float vA;', vert: `vec3 q=fract(position+uDr*uT*(.5+sd.y)/uBox*2.)-.5;q+=vec3(sin(uT*(.7+sd.y)+sd.z*40.),cos(uT*(.9+sd.z)+sd.y*40.),sin(uT*.8+sd.y*30.))*.02;vec3 ed=smoothstep(.5,.36,abs(q));vA=ed.x*ed.y*ed.z*(.55+.45*sin(uT*(2.+3.*sd.y)+sd.z*50.));mv=viewMatrix*vec4(uCen+q*uBox,1.);gl_PointSize=max(1.6,uSz*sd.x*projectionMatrix[1][1]*uPx.y/max(.1,-mv.z));vA*=smoothstep(uSz*30.,uSz*70.,-mv.z);`,
    fpars: 'uniform vec3 uCol; uniform float uAl; varying float vA;', frag: `float r=length(gl_PointCoord*2.-1.);float a=smoothstep(1.,${soft ? '.1' : '.62'},r)*uAl*vA;if(a<.01)discard;o=vec4(uCol*a,a*.6);` });
  const o = fxObj(new T.Points(g, m)); o.userData.u = u; return o;
}
// everything that flies: born once, then left to physics
export function makeBits(pf, sp) {
  const N = 150, gr = inst(new T.IcosahedronGeometry(.09, 0), cel(0xffffff, { hatch: 0, ink: .6 }), N), L = [], D = [], K = [], M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = V(), C = new T.Color(), R = Math.random; gr.instanceMatrix.setUsage(T.DynamicDrawUsage); gr.setColorAt(0, C.set(1, 1, 1));
  return { gr, dust(p, v, size, life = .8, alpha = .85) { if (D.length < 100) D.push({ p: p.clone(), v, size, life, t: 0, s: R(), alpha }); },
    ring(p, n, r, size, life = .7, up = 2) { for (let i = 0; i < n; i++) { const a = (i + R()) / n * 6.283, k = r / life * (.8 + .7 * R()); this.dust(V(p.x + cos(a) * r * .2, p.y + .15, p.z + sin(a) * r * .2), V(cos(a) * k, up * R(), sin(a) * k), size * (.5 + .7 * R()), life * (.7 + .5 * R())); } },
    spray(p, n, v, spr, color, size = 1) { for (let i = 0; i < n && L.length < N; i++) L.push({ p: p.clone(), v: V(v.x + (R() - .5) * spr * 2, v.y * (.5 + R()), v.z + (R() - .5) * spr * 2), t: 0, life: .7 + .6 * R(), k: size * (.5 + 1.1 * R()), c: color, a: R() * 6 }); },
    star(p, size, life = .5, v = null) { if (K.length < 50) K.push({ p: p.clone(), size, life, t: 0, v }); },
    tick(dt) {
      pf.userData.begin(); for (let i = D.length; i--;) { const o = D[i]; o.t += dt; if (o.t >= o.life) { D.splice(i, 1); continue; } const k = Math.exp(-2.6 * dt); o.v.multiplyScalar(k); o.p.addScaledVector(o.v, dt); const a = o.t / o.life; pf.userData.add(o.p, o.size * (.45 + .95 * (1 - (1 - a) ** 2.2)), Math.max(.001, a), o.s, o.alpha * Math.min(1, a * 9), .74); } pf.userData.end();
      for (let i = L.length; i--;) { const o = L[i]; o.t += dt; if (o.t >= o.life) { L.splice(i, 1); continue; } o.v.y -= 7 * dt; o.p.addScaledVector(o.v, dt); const g = gy(o.p.x, o.p.z) + .06; if (o.p.y < g) { o.p.y = g; o.v.set(0, 0, 0); } else o.a += 9 * dt; }
      L.forEach((o, i) => { const s = o.k * Math.min(1, (o.life - o.t) * 5); gr.setMatrixAt(i, M.compose(o.p, Q.setFromEuler(E.set(o.a, o.a * 1.3, 0)), S.set(s, s * .8, s))); gr.setColorAt(i, C.setHex(o.c)); }); gr.count = L.length; gr.instanceMatrix.needsUpdate = true; if (gr.instanceColor) gr.instanceColor.needsUpdate = true;
      sp.userData.begin(); for (let i = K.length; i--;) { const o = K[i]; o.t += dt; if (o.t >= o.life) { K.splice(i, 1); continue; } if (o.v) o.p.addScaledVector(o.v, dt); const a = o.t / o.life; sp.userData.add(o.p, o.size * (.4 + .6 * sin(Math.min(1, a * 1.4) * 3.14)), sin(3.1416 * Math.pow(a, .6))); } sp.userData.end();
    } };
}
