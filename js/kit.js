// Ink-cel drawing kit, the live version of the one that draws the What If Snacks films.
// sun depth map -> colour + (normal, id, depth) -> drawn ink lines -> dust and sparkles -> smoothing, paper grain, vignette
import * as T from 'three';
export { T };
T.ColorManagement.enabled = false;
const Q = new URLSearchParams(location.search);
export const TOUCH = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window, LITE = Q.has('lite') || (TOUCH && !Q.has('full'));
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
export const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export { h2 };
export function n2(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); }
export const fbm = (x, y, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * n2(x, y); x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; a *= .5; } return s; };
export const wob = (t, seed = 0) => (n2(t, seed * 7.31 + .5) - .5) * 2;
export const rgb = h => { const c = new T.Color(); c.setHex(h); return c; }, U = value => ({ value });
// the ground is the sidewalk
export const gy = () => 0;

export const canvas = document.getElementById('c');
export const renderer = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.toneMapping = T.NoToneMapping; renderer.autoClear = false; renderer.setPixelRatio(1);
const gl = renderer.getContext(), FLOAT = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));

const noiseTex = (() => { const n = 256, r = rng(91), a = new Uint8Array(n * n), d = new Uint8Array(n * n * 4); for (let i = 0; i < a.length; i++) a[i] = r() * 256; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; d[i * 4] = a[i]; d[i * 4 + 1] = a[(y + 17) % n * n + (x + 37) % n]; } const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; })();
export const G = {
  tN: U(noiseTex),
  uT: U(0), uSun: U(V(-.55, .62, .5).normalize()), uKey: U(rgb(0xe4dcf2)), uShade: U(rgb(0x34438f)), uMid: U(rgb(0x8b98dc)), uRim: U(rgb(0xa9c4ff)), uRimK: U(.55),
  uFog: U(rgb(0x37508f)), uFogD: U(.00055), uFogN: U(60), uLVP: U(new T.Matrix4()), tSh: U(null), uShK: U(1), uShTex: U(1 / 2048),
  tGal: U(null), uGal: U(new T.Matrix3()), uMilky: U(1), uTop: U(rgb(0x0a1233)), uMidS: U(rgb(0x17295f)), uHor: U(rgb(0x4f76a8)), uHorH: U(.34), uSnow: U(0), uCl1: U(rgb(0xfffaf0)), uCl2: U(rgb(0xb8cdea)), uCity: U(rgb(0)), uCityD: U(V(.6, 0, -.8)), uCloud: U(0),
  uPx: U(new T.Vector2(1, 1)), uC: U(V()), uOn: U(0), uRain: U(0), uAut: U(0), tPeb: U(null), uFogH: U(0),
};
const OCT = LITE ? ['.62*vn(p)+.33*vn(p*2.03+7.1)', '.62*vn3(p)+.33*vn3(p*2.03+7.1)'] : ['.5*vn(p)+.25*vn(p*2.03+7.1)+.125*vn(p*4.1+3.3)+.0625*vn(p*8.3)', '.5*vn3(p)+.25*vn3(p*2.03+7.1)+.125*vn3(p*4.1+3.3)+.0625*vn3(p*8.3+1.7)'];
export const COMMON = `
float sat(float x){return clamp(x,0.,1.);}
float h21(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);}
uniform sampler2D tN; // smooth noise from a small table: one look-up instead of eight hashes
float vn(vec2 p){vec2 b=floor(p),f=fract(p);f=f*f*(3.-2.*f);return textureLod(tN,(b+f+.5)/256.,0.).r;}
float vn3(vec3 p){vec3 b=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 q=textureLod(tN,(b.xy+vec2(37.,17.)*b.z+f.xy+.5)/256.,0.).rg;return mix(q.r,q.g,f.z);}
float fb(vec2 p){return ${OCT[0]};}
float fb3(vec3 p){return ${OCT[1]};}
`;
const SKY = `
uniform sampler2D tGal; uniform mat3 uGal; uniform float uMilky,uHorH,uT,uCloud; uniform vec3 uTop,uMidS,uHor,uCity,uCityD;
vec4 galAt(vec3 d,float lod){vec3 g=uGal*d;return textureLod(tGal,vec2(atan(g.y,g.x)/6.2831853+.5,asin(clamp(g.z,-1.,1.))/3.1415927+.5),lod);}
vec3 skyCol(vec3 d,float lod){
  float y=max(d.y,0.),n=vn3(d*vec3(5.,15.,5.))*.7-.33;
  float h=sat(y+.10*n);
  vec3 c=mix(uHor,uMidS,smoothstep(0.,uHorH,h));c=mix(c,uTop,smoothstep(uHorH*.7,.95,h));
  float bands=floor(h*9.+.8*n)/9.; c*=1.+.10*(bands-h);
  vec4 m=galAt(d,lod);float vis=uMilky*smoothstep(.0,.26,y+.06*n);
  c=mix(c,m.rgb,m.a*vis);
  float cg=pow(sat(dot(normalize(vec3(d.x,0.,d.z)),uCityD)*.5+.5),3.)*exp(-y*2.6);
  c=mix(c,uCity,sat(cg*max(uCity.r,uCity.g)*1.25));
  return c;
}`;
// clouds: flat painted banks that slide over the sky and hide the band
const CLOUD = `
uniform vec3 uCl1,uCl2;
vec4 cloudAt(vec3 d){ if(uCloud<=0.||d.y<.0)return vec4(0.); vec2 p=d.xz/(d.y+.22)*1.15+vec2(uT*.018,uT*.004); float a=.5*vn(p*1.1)+.28*vn(p*2.3+5.)+.14*vn(p*5.1+2.)+.08*vn(p*10.3+7.);
  float th=mix(.80,.33,uCloud),e=smoothstep(th,th+.035,a); float up=.5*vn((p+vec2(-.05,.07))*1.1)+.28*vn((p+vec2(-.05,.07))*2.3+5.)+.14*vn((p+vec2(-.05,.07))*5.1+2.)+.08*vn((p+vec2(-.05,.07))*10.3+7.);
  float li=smoothstep(.0,.05,a-up); vec3 c=mix(uCl2,uCl1,li); c=mix(c,uCl2*.93,smoothstep(th+.16,th+.20,a)*(1.-li*.6)); return vec4(c,e*smoothstep(.02,.12,d.y)*.97); }`;
const LIGHT = `
uniform vec3 uSun,uKey,uShade,uMid,uRim,uFog; uniform float uRimK,uFogD,uFogN,uShK,uShTex,uOn,uRain,uAut,uFogH;
uniform mat4 uLVP; uniform highp sampler2DShadow tSh;
float shadowAt(vec3 P,vec3 N){
  vec3 s=(uLVP*vec4(P+N*.010,1.)).xyz*.5+.5; vec2 m=abs(s.xy-.5); float ed=max(m.x,m.y); if(ed>.495||s.z>1.)return 1.;
  s.z-=.0016; float t=uShTex*1.1,a=texture(tSh,s+vec3(t,t*.4,0.))+texture(tSh,s+vec3(-t*.4,t,0.))+texture(tSh,s+vec3(-t,-t*.4,0.))+texture(tSh,s+vec3(t*.4,-t,0.));
  return mix(1.,a*.25,uShK*smoothstep(.495,.40,ed));}
`;
const VERT = `
#include <common>
attribute float pid;
varying vec3 vP,vN,vR,vRN,vC; varying vec2 vU; varying float vId; uniform float uT,uHas; uniform vec3 uC;
//PARS
#include <skinning_pars_vertex>
void main(){
  vec3 transformed=position,objectNormal=normal; vU=uv; vId=pid; vC=vec3(1.);
  #ifdef USE_COLOR
   vC=color.rgb;
  #endif
  vR=position; vRN=normal;
  //LOCAL
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  mat4 M=modelMatrix;
  #ifdef USE_INSTANCING
   M=modelMatrix*instanceMatrix; vId+=float(gl_InstanceID%211)*1.37;
  #endif
  #ifdef USE_INSTANCING_COLOR
   vC*=instanceColor.rgb;
  #endif
  vec4 wp=M*vec4(transformed,1.);
  //WORLD
  vP=wp.xyz; vN=mat3(M)*objectNormal;
  //NORMAL
  gl_Position=projectionMatrix*viewMatrix*wp;
}`;
const FRAG = COMMON + SKY + LIGHT + `
layout(location=1) out vec4 oS;
varying vec3 vP,vN,vR,vRN,vC; varying vec2 vU; varying float vId;
uniform vec3 uCol; uniform float uSnow,uIri,uId,uGloss,uRimM,uHat,uHatF,uWob,uFlat,uInk,uEmit,uFogM;
vec2 oct(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);return n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);}
#ifdef HATCH
float stroke(vec2 p,float den){
  p.x+=.35*vn(p*vec2(.22,.11)); float row=floor(p.x); vec2 q=vec2(p.x,p.y*.22+h21(vec2(row,3.)));
  vec2 id=floor(q);float s=h21(id),al=abs(fract(q.y)-.5),d=abs(fract(q.x)-.5+(s-.5)*.3);
  float w=(.10+.11*h21(id+4.))*smoothstep(.5,.30,al); float fw=clamp(fwidth(p.x)*.7,.03,.7);
  return (1.-smoothstep(w-fw,w+fw,d))*step(.02,w)*(1.-smoothstep(.30,.62,fw))*step(s,den);}
float hatchAt(vec3 r,vec3 n,float den){vec3 w=abs(n);r*=uHatF; // one set of strokes per face direction
  return w.y>w.x&&w.y>w.z?stroke(vec2(r.x*.8+r.z*.6,r.z*.8-r.x*.6),den):w.x>w.z?stroke(vec2(r.y+.35*r.z,r.z),den):stroke(vec2(r.y-.3*r.x,r.x),den);}
#endif
//FPARS
void main(){
  vec3 N=normalize(vN); if(!gl_FrontFacing)N=-N; vec3 Vd=normalize(cameraPosition-vP); float dist=distance(cameraPosition,vP);
  vec3 base=uCol*vC; vec3 rest=vR; float gloss=uGloss,emit=uEmit,inkw=uInk,flat_=uFlat; vec3 extra=vec3(0.);
  //PATTERN
  float n=vn3(rest*uWob*2.)-.5;
  float ndl=dot(N,uSun)+.16*n;
  float sh=shadowAt(vP,N);
  float lit=smoothstep(.16,.26,ndl)*smoothstep(.35,.65,sh+.12*n);
  #ifdef SOFT
  lit=mix(lit,smoothstep(-.18,.85,ndl)*smoothstep(.25,.75,sh),.72);
  #endif
  float mid=smoothstep(-.42,-.30,ndl)*mix(.55,1.,smoothstep(.2,.8,sh));
  float top=.5+.5*N.y;
  vec3 dark=uShade*mix(.72,1.12,top);
  vec3 key=uKey;
  #ifdef SOFT
   key=mix(key,vec3(dot(key,vec3(.33))*1.12),.55);   // fur keeps its own grey in orange light, so she never melts into the stone
  #endif
  vec3 L=mix(dark,uMid,mid*(1.-lit)*.75); L=mix(L,key,lit);
  L=mix(L,mix(uShade,uKey,.62),flat_);
  vec3 c=base*L;
  #ifdef HATCH
  float hk=(1.-lit)*uHat;
  if(hk>.01){float h=hatchAt(rest,normalize(vRN),.55+.45*(1.-mid));c=mix(c,c*vec3(.52,.50,.66),h*hk);}
  #endif
  float fr=1.-sat(dot(N,Vd));
  c+=uRim*uRimK*uRimM*smoothstep(.62,.72,fr+.10*n)*smoothstep(-.25,.35,N.y)*(base*.7+.18);
  #ifdef GLOSS
  if(gloss>0.){ vec3 R=reflect(-Vd,N); vec3 s=skyCol(normalize(vec3(R.x,abs(R.y)*.9+.05,R.z)),3.);
    float k=dot(s,vec3(.33)); vec3 q=s*(.55+.75*smoothstep(.30,.42,k+.05*n)); c+=q*gloss*(.30+.70*fr*fr)*(.35+.65*top);
    vec3 hv=normalize(uSun+Vd); float sp=dot(N,hv); c=mix(c,uKey,smoothstep(.972,.980,sp+.012*n)*min(1.,gloss*1.1)*sh); }
  #endif
  #ifdef IRI
  { float ia=sat(dot(N,Vd)); vec3 ir=.5+.5*cos(6.2831853*(vec3(.02,.30,.56)+ia*1.15-rest.z*.16+N.y*.22+.10*n)); float ik=uIri*(.35+.65*smoothstep(.95,.25,ia)); c=mix(c,c*(.50+1.25*ir)+ir*(.05+.16*lit)*(.4+.6*top),ik); }
  #endif
  c=mix(c,base,emit)+extra;
  float fog=(1.-exp(-uFogD*max(0.,dist-uFogN)))*uFogM; c=mix(c,uFog,fog);
  gl_FragColor=vec4(clamp(c,0.,1.),inkw*(1.-fog*.85));
  vec3 vn_=normalize((viewMatrix*vec4(N,0.)).xyz);
  oS=vec4(oct(vn_),mod(uId+vId,997.),dist*dot(-Vd,normalize(-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]))));
}`;
let _id = 1; export const mats = [];
export function cel(color, o = {}) {
  const m = new T.ShaderMaterial({
    uniforms: { ...G, uCol: U(typeof color === 'number' ? rgb(color) : color), uId: U(0), uGloss: U(o.gloss ?? 0), uRimM: U(o.rim ?? 1), uHat: U(o.hatch ?? .8), uHatF: U(o.hatF ?? 9), uWob: U(o.wob ?? 3), uFlat: U(o.flat ?? 0), uInk: U(o.ink ?? 1), uEmit: U(o.emit ?? 0), uFogM: U(o.fog ?? 1), uIri: U(o.iri ?? 0), uHas: U(0), ...(o.uniforms || {}) },
    vertexShader: VERT.replace('//PARS', o.vpars || '').replace('//LOCAL', o.local || '').replace('//WORLD', o.world || '').replace('//NORMAL', o.nrm || ''), defines: { ...((o.hatch ?? .8) > 0 && { HATCH: 1 }), ...(o.gloss > 0 && { GLOSS: 1 }), ...(o.iri > 0 && { IRI: 1 }), ...(o.soft && { SOFT: 1 }) }, fragmentShader: FRAG.replace('//FPARS', o.fpars || '').replace('//PATTERN', o.pat ? `{ ${o.pat} }` : ''), side: o.side ?? T.FrontSide, vertexColors: !!o.vc,
  }); mats.push(m); return m;
}
const ids = (m, my) => { m.onBeforeRender = (_r, _s, _c, _g, mt) => { if (mt.uniforms && mt.uniforms.uId) { mt.uniforms.uId.value = my; mt.uniformsNeedUpdate = true; } }; };
export function mesh(geo, mat, { cast = true, id } = {}) { const m = new T.Mesh(geo, mat); if (cast) m.layers.enable(1); ids(m, id ?? (_id += 3)); return m; }
export function inst(geo, mat, n, { cast = false } = {}) { const m = new T.InstancedMesh(geo, mat, n); if (cast) m.layers.enable(1); m.frustumCulled = false; ids(m, 311 + (_id += 7)); return m; }
export function mergeGeometries(L) { // same attributes, no index
  const g = new T.BufferGeometry(); for (const k of Object.keys(L[0].attributes)) { const it = L[0].attributes[k].itemSize, a = new Float32Array(L.reduce((n, q) => n + q.attributes[k].array.length, 0)); let o = 0; for (const q of L) { a.set(q.attributes[k].array, o); o += q.attributes[k].array.length; } g.setAttribute(k, new T.BufferAttribute(a, it)); } return g;
}
// ---------- shapes ----------
// parametric surface with analytic-ish normals (no seams). fn(u,v) -> [x,y,z]
export function surf(nu, nv, fn, { flip = false } = {}) {
  const p = [], nn = [], uv = [], ix = [], e = 1e-3, a = V(), b = V(), c = V();
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu, v = j / nv, P = fn(u, v); p.push(...P); uv.push(u, v);
    const u0 = Math.max(0, u - e), u1 = Math.min(1, u + e), v0 = Math.max(0, v - e), v1 = Math.min(1, v + e);
    a.fromArray(fn(u1, v)).sub(b.fromArray(fn(u0, v))); b.fromArray(fn(u, v1)).sub(c.fromArray(fn(u, v0))); c.crossVectors(a, b);
    if (c.lengthSq() < 1e-14) { const uu = u < .5 ? u + 4 * e : u - 4 * e; a.fromArray(fn(uu + e, v)).sub(b.fromArray(fn(uu - e, v))); b.fromArray(fn(uu, v1)).sub(c.fromArray(fn(uu, v0))); c.crossVectors(a, b); }
    c.normalize(); if (flip) c.negate(); nn.push(c.x, c.y, c.z);
  }
  const s = nv + 1; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = i * s + j; flip ? ix.push(q, q + 1, q + s, q + 1, q + s + 1, q + s) : ix.push(q, q + s, q + 1, q + 1, q + s, q + s + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}
// tube along points with radius r(u) (number|fn), optional flattening [sx, sy] of the section
export function tube(pts, r, { seg = 24, rad = 12, flat = 1, caps = true, closed = false } = {}) {
  const cv = new T.CatmullRomCurve3(pts.map((q) => q.isVector3 ? q : V(...q)), closed, 'centripetal'), fr = cv.computeFrenetFrames(seg, closed), R = typeof r === 'function' ? r : () => r;
  const P = cv.getSpacedPoints(seg), p = [], nn = [], uv = [], ix = [];
  for (let i = 0; i <= seg; i++) { const u = i / seg, k = R(u); for (let j = 0; j <= rad; j++) { const a = j / rad * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a) * flat; const n = V().addScaledVector(fr.normals[i], cs).addScaledVector(fr.binormals[i], sn); p.push(P[i].x + n.x * k, P[i].y + n.y * k, P[i].z + n.z * k); n.set(0, 0, 0).addScaledVector(fr.normals[i], cs * flat).addScaledVector(fr.binormals[i], sn / flat).normalize(); nn.push(n.x, n.y, n.z); uv.push(u, j / rad); } }
  const s = rad + 1; for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const q = i * s + j; ix.push(q, q + 1, q + s, q + 1, q + s + 1, q + s); }
  if (caps && !closed) for (const e of [0, seg]) { const c0 = p.length / 3, t = fr.tangents[e].clone().multiplyScalar(e ? 1 : -1), k = R(e / seg); p.push(P[e].x + t.x * k * .5, P[e].y + t.y * k * .5, P[e].z + t.z * k * .5); nn.push(t.x, t.y, t.z); uv.push(e / seg, 0); for (let j = 0; j < rad; j++) { const q = e * s + j; e ? ix.push(q, q + 1, c0) : ix.push(q + 1, q, c0); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}
export const ball = (r = 1, a = 24, b = 16) => new T.SphereGeometry(r, a, b);
export function rbox(w, h, d, r = .05, s = 3) { // rounded box
  const g = new T.BoxGeometry(w, h, d, s * 2 + 2, s * 2 + 2, s * 2 + 2).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, a = V(), c = V(), hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
  for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); c.set(clamp(a.x, -hx, hx), clamp(a.y, -hy, hy), clamp(a.z, -hz, hz)); a.sub(c); if (a.lengthSq() < 1e-12) continue; a.normalize(); n.setXYZ(i, a.x, a.y, a.z); p.setXYZ(i, c.x + a.x * r, c.y + a.y * r, c.z + a.z * r); }
  return g;
}
export function paintGeo(g, hex, pid = 0) { const c = rgb(hex), n = g.attributes.position.count, a = new Float32Array(n * 3), q = new Float32Array(n).fill(pid); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new T.BufferAttribute(a, 3)); g.setAttribute('pid', new T.BufferAttribute(q, 1)); return g; }
export function bake(g, { p = [0, 0, 0], r = [0, 0, 0], s = 1, m } = {}) { g = g.clone(); g.applyMatrix4(m || new T.Matrix4().compose(V(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), Array.isArray(s) ? V(...s) : V(s, s, s))); return g; }
// merge parts [{g, c, p, r, s}] into one vertex-coloured geometry
export function kitbash(parts) { return mergeGeometries(parts.map((q, i) => { let g = bake(q.g, q); g = paintGeo(g.index ? g.toNonIndexed() : g, q.c ?? 0xffffff, q.id ?? i + 1); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color', 'pid'].includes(k)) g.deleteAttribute(k); return g; })); }
export function warp(g, f, renorm = true) { const p = g.attributes.position, a = V(); for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); f(a, i); p.setXYZ(i, a.x, a.y, a.z); } if (renorm) g.computeVertexNormals(); return g; }

// ---------- the galaxy, painted once into a texture (band on the equator) ----------
const fsq = new T.Mesh(new T.PlaneGeometry(2, 2)), fcam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsc = new T.Scene(); fsq.frustumCulled = false; fsc.add(fsq);
const FV = 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
export const FV_ = FV, blit = (mat, rt) => { fsq.material = mat; renderer.setRenderTarget(rt); renderer.render(fsc, fcam); };
export function paintGalaxy() {
  const w = Math.min(LITE ? 3072 : 4096, renderer.capabilities.maxTextureSize), rt = new T.WebGLRenderTarget(w, w / 2, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, depthBuffer: false }), F3 = '(.5*vn3(q)+.25*vn3(q*2.03+7.1)+.125*vn3(q*4.1+3.3)+.0625*vn3(q*8.3+1.7))';
  const m = new T.ShaderMaterial({ uniforms: { tN: G.tN }, vertexShader: FV, depthTest: false, fragmentShader: COMMON + `varying vec2 vUv; float f3(vec3 q){return ${F3};}
  vec3 ramp(float i){vec3 a=vec3(.105,.190,.420),b=vec3(.245,.300,.610),c=vec3(.505,.440,.740),d=vec3(.850,.640,.720),e=vec3(.985,.850,.700),f=vec3(1.,.965,.860);
    c=mix(b,c,smoothstep(.34,.50,i)); vec3 r=mix(a,c,smoothstep(.10,.32,i)); r=mix(r,d,smoothstep(.52,.68,i)); r=mix(r,e,smoothstep(.70,.84,i)); return mix(r,f,smoothstep(.88,1.05,i));}
  void main(){ float l=(vUv.x-.5)*6.2831853,b=(vUv.y-.5)*3.1415927; vec3 g=vec3(cos(b)*cos(l),cos(b)*sin(l),sin(b));
    vec3 p=g*3.; float w1=f3(p*1.1+2.)-.47,w2=f3(p*3.4+5.)-.47,w3=f3(p*9.)-.47;
    float bb=b+.10*w1+.05*w2+.02*w3; float core=exp(-l*l*.75);
    float wd=mix(.125,.255,core); float I=exp(-pow(abs(bb)/wd,1.7))*mix(.74,1.10,core);
    float cl=f3(p*3.2+vec3(9.,1.,4.)),cf=f3(p*11.+vec3(2.,8.,1.)); I*=.70+.36*cl+.26*cf;
    float dl=bb-.010-.040*sin(l*2.1+.7)-.07*w2-.02*w3; float gap=f3(p*2.4+vec3(4.,7.,2.));
    float rift=smoothstep(.055+.045*core,.020,abs(dl)+.05*(cf-.47))*smoothstep(.34,.46,gap+.12*core);
    float arm=1.-abs(2.*f3(vec3(p.x,p.y,p.z*2.2)*2.7+vec3(1.,3.,8.))-.94); float br=smoothstep(.86,.95,arm+.10*(cf-.47))*smoothstep(wd*1.15,wd*.2,abs(bb))*.70;
    float dust=sat(rift*.95+br);
    float q=I+.05*w3; float st=floor(q*8.)/8.+smoothstep(.45,1.,fract(q*8.))/8.; q=mix(q,st,.70);
    vec3 c=ramp(q); c=mix(c,vec3(.125,.105,.255),dust*.86); c=mix(c,vec3(.70,.40,.50),.34*smoothstep(.12,.45,dust)*(1.-smoothstep(.45,.88,dust))*smoothstep(.35,.6,I));
    vec2 cell=vUv*vec2(4096.,2048.)/3.; vec2 id=floor(cell); float r=h21(id); vec2 o=vec2(h21(id+7.),h21(id+13.))*.6+.2; float dd=length(fract(cell)-o);
    float star=step(1.-.34*sat(I)*(1.-dust*.9),r)*smoothstep(.34,.10,dd); c=mix(c,vec3(1.,.97,.90),star*(.35+.55*h21(id+3.)));
    float a=sat(smoothstep(.02,.40,q)+dust*.5*smoothstep(.08,.3,I)); gl_FragColor=vec4(c,a);}` });
  blit(m, rt); renderer.setRenderTarget(null); G.tGal.value = rt.texture; m.dispose();
}
export function aimGalaxy(core, along) { const x = V(...core).normalize(), y = V(...along); y.addScaledVector(x, -x.dot(y)).normalize(); const z = V().crossVectors(x, y); G.uGal.value.set(x.x, x.y, x.z, y.x, y.y, y.z, z.x, z.y, z.z); }
export function skyDome() { const m = new T.Mesh(ball(10, 32, 20), new T.ShaderMaterial({ uniforms: G, side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
  fragmentShader: COMMON + SKY + CLOUD + 'layout(location=1) out vec4 oS; varying vec3 vD; void main(){vec3 d=normalize(vD);vec3 c=skyCol(d,0.);vec4 k=cloudAt(d);gl_FragColor=vec4(mix(c,k.rgb,k.a),0.);oS=vec4(0.,0.,-1.,20000.);}' })); m.frustumCulled = false; m.renderOrder = 50; return m; }
export function stars({ n = 5200, seed = 3, band = .45, big = 46 } = {}) {
  const r = rng(seed), d = [], s = [], c = [], pal = [0xffffff, 0xfff3d6, 0xcfe0ff, 0xffe0c2, 0xe6ecff].map(rgb);
  for (let i = 0; i < n; i++) { const v = V(); if (r() < band) { const l = (r() - .5) * 6.283, b = (r() + r() + r() - 1.5) * .42; v.set(Math.cos(b) * Math.cos(l), Math.cos(b) * Math.sin(l), Math.sin(b)); } else { const z = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - z * z); v.set(q * Math.cos(a), z, q * Math.sin(a)); }
    d.push(v.x, v.y, v.z); const b = i < big; s.push(b ? 9 + 9 * r() : 1.5 + 3.4 * Math.pow(r(), 5), r(), b ? 1 : 0); const k = pal[Math.floor(r() * pal.length)]; c.push(k.r, k.g, k.b); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(d, 3)); g.setAttribute('sz', new T.Float32BufferAttribute(s, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  const m = new T.ShaderMaterial({ uniforms: { ...G, uStars: U(1), uKpx: post.uK }, depthWrite: false, transparent: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, vertexColors: true,
    vertexShader: COMMON + CLOUD.replace('vec4 cloudAt', 'uniform float uT,uCloud;\nvec4 cloudAt') + `attribute vec3 sz; uniform mat3 uGal; uniform float uStars,uKpx; varying vec3 vC; varying float vA,vB; void main(){vC=color;vB=sz.z;vec3 dw=position*uGal;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*dw,1.);gl_Position=p.xyww;
      float tw=.80+.20*sin(uT*(1.5+3.*sz.y)+sz.y*40.); gl_PointSize=max(1.4,sz.x*(sz.z>.5?2.2:1.)*uKpx)*(sz.z>.5?tw:1.); vA=uStars*smoothstep(-.02,.16,dw.y)*(sz.z>.5?1.:(.55+.45*sz.y)*tw)*(1.-cloudAt(normalize(dw)).a);}`,
    fragmentShader: `layout(location=1) out vec4 oS; varying vec3 vC; varying float vA,vB; void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q),a;
      if(vB>.5){float s=abs(q.x)*abs(q.y);a=max(smoothstep(.30,.24,r),smoothstep(.020,.010,s)*smoothstep(1.,.55,r));}else a=smoothstep(1.,.55,r);
      if(a*vA<.02)discard;gl_FragColor=vec4(vC,a*vA);oS=vec4(0.,0.,-1.,20000.);}` });
  const p = new T.Points(g, m); p.frustumCulled = false; p.renderOrder = 60; p.userData.u = m.uniforms; return p;
}
// ---------- frame ----------
const NEAREST = { minFilter: T.NearestFilter, magFilter: T.NearestFilter };
const main = new T.WebGLRenderTarget(4, 4, { count: 2, ...NEAREST }); if (FLOAT) main.textures[1].type = T.HalfFloatType; main.textures[0].minFilter = main.textures[0].magFilter = T.LinearFilter;
const SHN = LITE ? 1536 : 2048, shRT = new T.WebGLRenderTarget(SHN, SHN, NEAREST); shRT.depthTexture = new T.DepthTexture(SHN, SHN, T.UnsignedIntType); shRT.depthTexture.minFilter = shRT.depthTexture.magFilter = T.LinearFilter; shRT.depthTexture.compareFunction = T.LessEqualCompare; G.tSh.value = shRT.depthTexture; G.uShTex.value = 1 / SHN;
const midRT = new T.WebGLRenderTarget(4, 4, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false });
export const post = { tN: G.tN, tC: U(main.textures[0]), tS: U(main.textures[1]), tO: U(midRT.texture), uPx: G.uPx, uK: U(1), uLine: U(FLOAT ? 2.6 : 0), uInkC: U(rgb(0x0d0a20)), uTaper: U(420), uT: G.uT, uVig: U(.24), uFlash: U(0), uFade: U(0), uSatu: U(1.06) };
export function fxMat({ vert, frag, uniforms = {}, vpars = '', fpars = '' }) { return new T.ShaderMaterial({ uniforms: { ...G, tS: post.tS, uKpx: post.uK, ...uniforms }, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
  vertexShader: `varying float vZ; varying vec2 vU; uniform float uT,uKpx; uniform vec2 uPx; ${vpars}\nvoid main(){vU=uv;vec4 mv;${vert} vZ=-mv.z;gl_Position=projectionMatrix*mv;}`,
  fragmentShader: COMMON + `varying float vZ; varying vec2 vU; uniform float uT; uniform vec2 uPx; uniform sampler2D tS; uniform vec3 uSun,uKey,uShade,uMid,uFog; ${fpars}\nvoid main(){float gz=texture(tS,gl_FragCoord.xy/uPx).w; if(vZ>gz)discard; vec4 o=vec4(0.); ${frag} gl_FragColor=o;}` }); }
export function fxObj(o) { o.layers.set(2); o.frustumCulled = false; return o; }
const shMat = new T.ShaderMaterial({ side: T.DoubleSide, colorWrite: false, vertexShader: '#include <common>\n#include <skinning_pars_vertex>\nvoid main(){vec3 transformed=position;\n#include <skinbase_vertex>\n#include <skinning_vertex>\nvec4 p=vec4(transformed,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*p;}', fragmentShader: 'void main(){gl_FragColor=vec4(1.);}' });
const lcam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 100); lcam.layers.set(1);
const inkMat = new T.ShaderMaterial({ uniforms: post, depthTest: false, depthWrite: false, vertexShader: FV, fragmentShader: COMMON + `varying vec2 vUv; uniform sampler2D tC,tS; uniform vec2 uPx; uniform float uLine,uTaper,uK; uniform vec3 uInkC;
 vec3 dec(vec2 e){vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return normalize(n);}
 void main(){ vec4 c=texture(tC,vUv); if(uLine<=0.){gl_FragColor=vec4(c.rgb,1.);return;} vec4 s=texture(tS,vUv); vec2 px=1./uPx; vec3 n=dec(s.xy); float i0=1./s.w;
  float nearD=s.w,wt=c.a,e=0.,cr=0.; float wv=.72+.56*vn(vUv*uPx/uK*.021+3.);
  for(int k=0;k<4;k++){float a=float(k)*.7853982+.2;vec2 o=vec2(cos(a),sin(a))*max(.62,uLine*.5*uK*wv)*px;
   vec4 p=texture(tS,vUv+o),m=texture(tS,vUv-o); if(p.w<nearD){nearD=p.w;wt=texture(tC,vUv+o).a;} if(m.w<nearD){nearD=m.w;wt=texture(tC,vUv-o).a;}
   float lap=abs(1./p.w+1./m.w-2.*i0)/max(i0,max(1./p.w,1./m.w)); e=max(e,smoothstep(.045,.09,lap));
   if(abs(p.z-s.z)>.5||abs(m.z-s.z)>.5)e=max(e,1.);
   if(p.z==s.z&&m.z==s.z)cr=max(cr,smoothstep(.30,.62,1.-dot(dec(p.xy),dec(m.xy)))); }
  float taper=mix(1.,.0,smoothstep(uTaper*.35,uTaper*2.2,nearD)); float ink=sat(max(e,cr*.8)*wt*taper);
  gl_FragColor=vec4(mix(c.rgb,mix(uInkC,c.rgb*.22,.30),ink),1.); }` });
const outMat = new T.ShaderMaterial({ uniforms: post, depthTest: false, depthWrite: false, vertexShader: FV, fragmentShader: COMMON + `varying vec2 vUv; uniform sampler2D tO; uniform vec2 uPx; uniform float uT,uVig,uFlash,uFade,uSatu,uK; float lu(vec3 c){return dot(c,vec3(.3,.59,.11));}
 void main(){ vec2 px=1./uPx; vec3 m=texture(tO,vUv).rgb; // smooth stair steps along edges
  float a=lu(texture(tO,vUv+vec2(-.5,-.5)*px).rgb),b=lu(texture(tO,vUv+vec2(.5,-.5)*px).rgb),c=lu(texture(tO,vUv+vec2(-.5,.5)*px).rgb),d=lu(texture(tO,vUv+vec2(.5,.5)*px).rgb),mn=min(min(a,b),min(c,d)),mx=max(max(a,b),max(c,d));
  if(mx-mn>.06){ vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d)); g=clamp(g/(min(abs(g.x),abs(g.y))+(a+b+c+d)*.03+.008),-6.,6.)*px; vec3 q=.5*(texture(tO,vUv+g*(-1./6.)).rgb+texture(tO,vUv+g/6.).rgb),r=.5*q+.25*(texture(tO,vUv-g*.5).rgb+texture(tO,vUv+g*.5).rgb); float l=lu(r); m=l<mn-.04||l>mx+.04?q:r; }
  vec2 p=vUv*uPx/uK; float pap=vn(p*.11)*.5+vn(p*.45+9.)*.3-.40; m*=1.+pap*.09; m+=(h21(p+fract(uT*7.)*91.)-.5)*.026; m=mix(vec3(lu(m)),m,uSatu);
  vec2 q=vUv-.5; m=mix(m,m*vec3(.55,.52,.72),uVig*smoothstep(.25,.72,length(q))); m=mix(m,vec3(1.),uFlash); m*=1.-uFade; gl_FragColor=vec4(m,1.); }` });
export const warm = (scene, cam) => { renderer.setRenderTarget(shRT); renderer.clear(); renderer.setRenderTarget(main); return renderer.compileAsync(scene, cam); };   // build every shader for the target it will draw to
// some drivers finish a shader only when it is first drawn, which costs a stutter: one small job per shader, what is on screen first
export function warmers(scene, cam) {
  const see = [], hid = [], done = new Set(); scene.traverse((o) => { if (!o.material) return; const p = renderer.properties.get(o.material).currentProgram; if (!p || done.has(p)) return; let v = true; for (let q = o; q; q = q.parent) v &&= q.visible; done.add(p); (v ? see : hid).push(() => { const s = [o.visible, o.frustumCulled, o.count, o.layers.mask]; o.visible = true; o.frustumCulled = false; if (o.count === 0) o.count = 1; o.layers.mask = 1; o.updateWorldMatrix(true, false); renderer.setRenderTarget(s[3] === 4 ? midRT : main); renderer.render(o, cam); [o.visible, o.frustumCulled, o.layers.mask] = [s[0], s[1], s[3]]; if (s[2] === 0) o.count = 0; }); });
  return [see, hid];
}
export const view = { w: 1, h: 1, scale: 1 };
export function resize(scale) { if (scale) view.scale = scale; view.w = innerWidth; view.h = innerHeight; const w = Math.max(2, Math.round(view.w * view.scale)), h = Math.max(2, Math.round(view.h * view.scale)); renderer.setSize(w, h, false); main.setSize(w, h); midRT.setSize(w, h); G.uPx.value.set(w, h); post.uK.value = Math.max(.42, Math.min(w / 1080, h / 1500)); }
export function render(scene, cam, sh, R = 14) { // sh = centre of the sun shadow
  cam.aspect = view.w / view.h; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); scene.updateMatrixWorld();
  const px = 2 * R / SHN, s = G.uSun.value; lcam.left = lcam.bottom = -R; lcam.right = lcam.top = R; lcam.near = .1; lcam.far = R * 8; lcam.up.set(0, 0, 1); lcam.position.copy(sh).addScaledVector(s, R * 4); lcam.lookAt(sh); lcam.updateMatrixWorld();
  { const m = lcam.matrixWorld.elements, x = V(m[0], m[1], m[2]), y = V(m[4], m[5], m[6]), dx = lcam.position.dot(x), dy = lcam.position.dot(y); lcam.position.addScaledVector(x, Math.round(dx / px) * px - dx).addScaledVector(y, Math.round(dy / px) * px - dy); } // whole texels, so shadow edges stay still
  lcam.updateProjectionMatrix(); lcam.updateMatrixWorld(); G.uLVP.value.multiplyMatrices(lcam.projectionMatrix, lcam.matrixWorldInverse);
  scene.overrideMaterial = shMat; renderer.setRenderTarget(shRT); renderer.clear(); renderer.render(scene, lcam); scene.overrideMaterial = null;
  renderer.setRenderTarget(main); renderer.setClearColor(0, 0); renderer.clear(); cam.layers.set(0); renderer.render(scene, cam);
  blit(inkMat, midRT); cam.layers.set(2); renderer.setRenderTarget(midRT); renderer.render(scene, cam); cam.layers.set(0); blit(outMat, null);
}
