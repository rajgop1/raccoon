// Measures of the raccoon, shared by the game and by tools/bake_raccoon.mjs. Rest pose in metres: stands on y = 0, looks to +Z, her left is +X. From the film (videos/raccoon-tower).
import * as T from '../vendor/three.module.js';
export { T };
export const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * t * (t * (6 * t - 15) + 10); };
const { sin, cos } = Math;
export const HD = [0, .246, .226], HS = 1.20;                                      // centre of the skull, size of the head
export const SHO = [.050, .186, .104], ELB = [.068, .108, .058], WRI = [.056, .012, .094], HIP = [.052, .196, -.108], KNE = [.084, .112, -.052], ANK = [.066, .014, -.120];
export const J0 = { pelvis: [0, .200, -.118], sp1: [0, .206, -.052], sp2: [0, .201, .016], chest: [0, .190, .082], neck: [0, .206, .140], head: [0, .236, .188] }, TL = .047, TN = 6, TZ = -.160, TY = .206;
export const LIMB = ['HL', 'HR', 'FL', 'FR'];                                         // hands left, right; feet left, right
// a hand: wrist at 0, fingers to +Z, back of the hand +Y. [root x, root z, angle, length, root radius, tip radius]
export const FING = { H: [[-.0105, .0195, -.62, .0200], [-.0068, .0275, -.24, .0265], [0, .0295, 0, .0285], [.0068, .0275, .24, .0265], [.0105, .0195, .62, .0200]].map((q) => [...q, .0037, .0027]), F: [[-.0115, .0360, -.44, .0165], [-.0064, .0445, -.16, .0205], [0, .0465, 0, .0215], [.0064, .0445, .16, .0205], [.0115, .0360, .44, .0165]].map((q) => [...q, .0038, .0029]) };
export const JT = .46;                                                                 // where a finger bends
export const BN = ['pelvis', 'sp1', 'sp2', 'chest', 'neck', 'head', 'jaw', 'earL', 'earR', 'belly', 'scruff', 'chL', 'chR', 'haL', 'haR', ...Array.from({ length: TN }, (_, i) => 'tail' + i), ...LIMB.flatMap((l) => ['r', 'u', 'l', 'w', ...[0, 1, 2, 3, 4].flatMap((f) => ['a' + f, 'b' + f])].map((k) => l + k))], BI = Object.fromEntries(BN.map((b, i) => [b, i]));
export const EAR = [.0375 * HS, .0275 * HS + HD[1], -.006 * HS + HD[2]], EYE = [.0243, .0092, .0385], ER = .0098;
const mir = (p, s) => V3(p[0] * s, p[1], p[2]);
export const REST = {}; { for (const k in J0) REST[k] = V3(...J0[k]); REST.jaw = V3(0, -.018 * HS + HD[1], .012 * HS + HD[2]); REST.earL = V3(...EAR); REST.earR = mir(EAR, -1); REST.belly = V3(0, .150, -.03); REST.scruff = V3(0, .235, .10); for (const [k, q] of [['L', 1], ['R', -1]]) { REST['ch' + k] = V3(q * .040 * HS, -.012 * HS + HD[1], .012 * HS + HD[2]); REST['ha' + k] = V3(q * .066, .178, -.108); } for (let i = 0; i < TN; i++) REST['tail' + i] = V3(0, TY, TZ - i * TL); LIMB.forEach((l, i) => { const s = i % 2 ? -1 : 1, h = i < 2, [a, b, c] = h ? [SHO, ELB, WRI] : [HIP, KNE, ANK]; REST[l + 'r'] = REST[l + 'u'] = mir(a, s); REST[l + 'l'] = mir(b, s); REST[l + 'w'] = mir(c, s); FING[h ? 'H' : 'F'].forEach(([fx, fz, an, len], f) => { REST[l + 'a' + f] = V3(fx, 0, fz).add(REST[l + 'w']); REST[l + 'b' + f] = V3(fx + sin(an) * len * JT, .0004, fz + cos(an) * len * JT).add(REST[l + 'w']); }); }); }
