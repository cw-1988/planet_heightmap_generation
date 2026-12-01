// The cratons (terrain/cratons.js) for the WGSL kernel: what synthesize.js reads of plan.rec.cratons per point: the
// world arrays, each plate's rasters (depth, load, patch), and every terrane's character (cratonCharacter depends only on
// the seed and the terrane id, so it is made here on the CPU, for every id from the smallest to the largest that occurs).

import { cratonCharacter } from '../cratons.js';

/** Pack plan.rec.cratons and the craton characters. The rasters are plan.mesh.numCells long. */
export function packCratons(P, plan, seed) {
    const rec = plan.rec, CR = rec.cratons, n = plan.mesh ? plan.mesh.numCells : CR.depthW.length;
    // the characters, by terrane id (lo to hi)
    const terr = rec.terrane ?? [];
    let lo = 0, hi = -1;
    for (let i = 0; i < terr.length; i++) { const t = terr[i]; if (t < lo) lo = t; if (t > hi) hi = t; }
    const C = CR.characters instanceof Map ? CR : { characters: new Map() };
    const chN = Math.max(0, hi - lo + 1), ch = new Float32Array(3 * chN);
    for (let k = 0; k < chN; k++) { const c = cratonCharacter(C, seed, lo + k); ch[3 * k] = c.kind; ch[3 * k + 1] = c.amp; ch[3 * k + 2] = c.salt; }
    P.n('cr_chLo', lo); P.n('cr_chN', chN); P.f('cr_char', ch);
    // the world arrays
    P.f('cr_depthW', CR.depthW); P.f('cr_loadW', CR.loadW); P.f('cr_patchW', CR.patchW); P.f('cr_acrossW', CR.acrossW);
    // the rasters: a slot per plate that has one (cr_slot[o], -1 for none), n cells each
    const rasters = CR.rasters instanceof Map ? CR.rasters : new Map();
    let plates = plan.A?.moved ? plan.A.moved.length : 0;
    for (const o of rasters.keys()) plates = Math.max(plates, o + 1);
    const slot = new Int32Array(Math.max(1, plates)).fill(-1), keys = [...rasters.keys()].sort((a, b) => a - b);
    const depth = new Float32Array(keys.length * n), load = new Float32Array(keys.length * n), patch = new Float32Array(keys.length * n);
    keys.forEach((o, s) => { const r = rasters.get(o); slot[o] = s; depth.set(r.depth, s * n); load.set(r.load, s * n); patch.set(r.patch, s * n); });
    P.n('cr_n', n); P.n('cr_plates', plates); P.i('cr_slot', slot);
    P.f('cr_depthR', depth); P.f('cr_loadR', load); P.f('cr_patchR', patch);
}

export const CRATONS_WGSL = (cfg) => /* wgsl */`
/** cratons.js cratonCharacter: kind (-1 a sag basin, 1 a swell, 0 a flat shield), amp, salt */
struct CrChar { kind: i32, amp: f32, salt: f32 }

fn cr_character(t: i32) -> CrChar {
    var c: CrChar;
    let k = t - n_cr_chLo;
    if (k < 0 || k >= n_cr_chN) { c.kind = 0; c.amp = 1.0; c.salt = 0.0; return c; }
    let o = o_cr_char + 3 * k;
    c.kind = i32(round(F[o])); c.amp = F[o + 1]; c.salt = F[o + 2];
    return c;
}

fn cr_slot(o: i32) -> i32 { if (o < 0 || o >= n_cr_plates) { return -1; } return I[o_cr_slot + o]; }
/** whether plate o has craton rasters (CR.rasters.get(o)) */
fn cr_hasRaster(o: i32) -> bool { return cr_slot(o) >= 0; }
/** plate o's raster cell r (call only where cr_hasRaster(o)); depth is NaN (test isnum) where the plate carries no crust */
fn cr_depthR(o: i32, r: i32) -> f32 { return F[o_cr_depthR + cr_slot(o) * n_cr_n + r]; }
fn cr_loadR(o: i32, r: i32) -> f32 { return F[o_cr_loadR + cr_slot(o) * n_cr_n + r]; }
fn cr_patchR(o: i32, r: i32) -> f32 { return F[o_cr_patchR + cr_slot(o) * n_cr_n + r]; }
/** world cell c */
fn cr_depthW(c: i32) -> f32 { return F[o_cr_depthW + c]; }
fn cr_loadW(c: i32) -> f32 { return F[o_cr_loadW + c]; }
fn cr_patchW(c: i32) -> f32 { return F[o_cr_patchW + c]; }
fn cr_acrossW(c: i32) -> vec3<f32> { let o = o_cr_acrossW + 3 * c; return vec3<f32>(F[o], F[o + 1], F[o + 2]); }
`;
