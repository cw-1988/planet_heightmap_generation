// stripes.js (the parallel ridges' phasor sum) in WGSL, in f32, operation for operation: crossAt, stripeAt and
// carriedStripeAt over the plan's kernel sets (plan.Ks, one per belt layer; built in JS, buildStripeKernels and the fades
// in preparePlan). Needs MESH_WGSL (X3, nearest, plateToWorld) in the same shader.
//
// Packed (packStripes), every layer in one set of arrays, so the names are the same whatever the layers hold:
//   n_st_layers, n_st_plates      the layer count (≤ ST_MAX_LAYERS) and A.moved.length
//   I st_count[li]                K.count
//   F st_cut2[li]                 K.cut2
//   I st_off[li * (simN + 1) + c] each layer's near-list offsets (K.near.offset), absolute into st_items
//   I st_items                    every layer's near lists, as kernel indices into st_k (layer base added)
//   F st_k[ST_K * k]              per kernel: pos (3), dir (3), acr (3), wave, phase, phase2, d0, fade1, fade2, 0
// The carried corners (cfg.stripeCarry): for each layer li and plate o (−1: the world grid, as synthesize.js's carryO),
// carriedField's corners (stripes.js corner(), taken through the JS itself) precomputed for the raster cells a point of
// that plate can land on (2 hops around the raster cells under its world cells):
//   I st_cslot[li * (n_st_plates + 1) + o + 1]   the slot, or −1 (no kernels in the layer, or the plate owns no cell)
//   I st_cmap[slot * simN + r]                   the corner's index in st_cdat; −1: its sum is nothing (skipped, as
//                                                carriedStripeAt skips it); −2: not precomputed — the shader sums it itself
//   F st_cdat[ST_C * i]                          the corner's field (re, im, re2, im2, sum, fadeSum, fineSum, agree,
//                                                wave x, y, z) then its place in the world (3)

import { fl } from './pack.js';
import { carriedField, carriedStripeAt } from '../stripes.js';

export const ST_MAX_LAYERS = 4;
const ST_K = 16, ST_C = 14, FIELD = 11;

export function packStripes(P, plan, cfg) {
    const { Ks, A, mesh } = plan, n = mesh.numCells, L = Ks.length;
    if (L > ST_MAX_LAYERS) throw new Error(`packStripes: ${L} belt layers, at most ${ST_MAX_LAYERS}`);
    const plates = A.moved.length;
    P.n('st_layers', L); P.n('st_plates', plates);
    // the kernels
    let total = 0, items = 0;
    for (const K of Ks) { total += K.count; items += K.near.items.length; }
    const count = new Int32Array(L), cut2 = new Float32Array(L), off = new Int32Array(Math.max(1, L * (n + 1)));
    const it = new Int32Array(items), kd = new Float32Array(ST_K * total);
    let kb = 0, ib = 0;
    Ks.forEach((K, li) => {
        count[li] = K.count; cut2[li] = K.cut2;
        const { offset, items: its } = K.near;
        for (let c = 0; c <= n; c++) off[li * (n + 1) + c] = ib + offset[c];
        for (let j = 0; j < its.length; j++) it[ib + j] = kb + its[j];
        for (let k = 0; k < K.count; k++) {
            const o = ST_K * (kb + k);
            kd[o] = K.pos[3 * k]; kd[o + 1] = K.pos[3 * k + 1]; kd[o + 2] = K.pos[3 * k + 2];
            kd[o + 3] = K.dir[3 * k]; kd[o + 4] = K.dir[3 * k + 1]; kd[o + 5] = K.dir[3 * k + 2];
            kd[o + 6] = K.acr[3 * k]; kd[o + 7] = K.acr[3 * k + 1]; kd[o + 8] = K.acr[3 * k + 2];
            kd[o + 9] = K.wave[k]; kd[o + 10] = K.phase[k]; kd[o + 11] = K.phase2[k]; kd[o + 12] = K.d0[k];
            kd[o + 13] = K.fade1[k]; kd[o + 14] = K.fade2[k];
        }
        kb += K.count; ib += its.length;
    });
    P.i('st_count', count); P.f('st_cut2', cut2); P.i('st_off', off); P.i('st_items', it); P.f('st_k', kd);

    // the carried corners
    const cslot = new Int32Array(Math.max(1, L * (plates + 1))).fill(-1), maps = [], dat = [];
    let corners = 0;
    if (cfg.stripeCarry) {
        const { adjOffset, adjList } = mesh, mark = new Int32Array(n), r3 = [0, 0, 0], w3 = [1, 0, 0];
        // the raster cells each slot's points can land on: per plate (−1 → index 0), the cells under its world cells
        const seeds = Array.from({ length: plates + 1 }, () => []);
        for (let w = 0; w < n; w++) {
            const o = A.owner[w];
            if (o >= 0 && A.moved[o]) seeds[o + 1].push(A.cell[w]); else seeds[0].push(w);
        }
        for (let li = 0; li < L; li++) {
            if (!Ks[li].count) continue;
            for (let s = 0; s <= plates; s++) {
                if (!seeds[s].length) continue;
                const o = s - 1, C = carriedField(Ks[li], mesh, A, o, cfg.stripeFineShare, cfg.stripeFineRatio);
                const map = new Int32Array(n).fill(-2), stamp = maps.length + 1;
                cslot[li * (plates + 1) + s] = maps.length; maps.push(map);
                // (2 hops around each seed)
                let ring = [];
                for (const r of seeds[s]) if (mark[r] !== stamp) { mark[r] = stamp; ring.push(r); }
                let all = ring.slice();
                for (let hop = 0; hop < 2; hop++) {
                    const next = [];
                    for (const r of ring) for (let k = adjOffset[r]; k < adjOffset[r + 1]; k++) {
                        const nb = adjList[k];
                        if (mark[nb] !== stamp) { mark[nb] = stamp; next.push(nb); }
                    }
                    all = all.concat(next); ring = next;
                }
                for (const r of all) {
                    r3[0] = r; carriedStripeAt(C, r3, w3, 0, 0, 0, 1);          // (fills the corner, as a point asking for it would)
                    const fo = FIELD * r;
                    if (!(C.f[fo + 4] > 1e-9)) { map[r] = -1; continue; }
                    map[r] = corners++;
                    for (let i = 0; i < FIELD; i++) dat.push(C.f[fo + i]);
                    dat.push(C.p[3 * r], C.p[3 * r + 1], C.p[3 * r + 2]);
                }
            }
        }
    }
    const cmap = new Int32Array(Math.max(1, maps.length * n));
    maps.forEach((m, i) => cmap.set(m, i * n));
    P.i('st_cslot', cslot); P.i('st_cmap', cmap); P.f('st_cdat', dat.length ? dat : [0]);
}

export const STRIPES_WGSL = (cfg) => /* wgsl */`
const st_R: f32 = 6371.0;
const st_TAU: f32 = ${fl(2 * Math.PI)};
const st_FINE_SHARE: f32 = ${fl(cfg.stripeFineShare)};
const st_FINE_RATIO: f32 = ${fl(cfg.stripeFineRatio)};

fn st_sm(a: f32, b: f32, x: f32) -> f32 { let t = min(1.0, max(0.0, (x - a) / (b - a))); return t * t * (3.0 - 2.0 * t); }
fn st_count(li: i32) -> i32 { return I[o_st_count + li]; }
fn st_kv(k: i32, i: i32) -> f32 { return F[o_st_k + ${ST_K} * k + i]; }
fn st_pos(k: i32) -> vec3<f32> { let o = o_st_k + ${ST_K} * k; return vec3<f32>(F[o], F[o + 1], F[o + 2]); }
fn st_dir(k: i32) -> vec3<f32> { let o = o_st_k + ${ST_K} * k + 3; return vec3<f32>(F[o], F[o + 1], F[o + 2]); }
fn st_acr(k: i32) -> vec3<f32> { let o = o_st_k + ${ST_K} * k + 6; return vec3<f32>(F[o], F[o + 1], F[o + 2]); }
fn st_offBase(li: i32) -> i32 { return o_st_off + li * (n_simN + 1); }

/** An asymmetric ridge profile of a phase angle: −1 in the valley, +1 on the crest, the steep face after the crest. */
fn st_ridge(theta: f32) -> f32 {
    let t = theta / st_TAU + 0.5; let r = 0.65;
    var v = 0.0;
    if (t < r) { v = t / r; } else { v = (1.0 - t) / (1.0 - r); }
    v = v * v * (3.0 - 2.0 * v);
    return 2.0 * v - 1.0;
}

/** crossAt: (the distance across the belt, the kernels' total weight) at the point w, nearest sim cell c0. */
fn st_crossAt(li: i32, c0: i32, w: vec3<f32>) -> vec2<f32> {
    let ob = st_offBase(li); let cut2 = F[o_st_cut2 + li];
    var s = 0.0; var sum = 0.0;
    let e = I[ob + c0 + 1];
    for (var j = I[ob + c0]; j < e; j++) {
        let k = I[o_st_items + j]; let kp = st_pos(k);
        let dx = w.x - kp.x; let dy = w.y - kp.y; let dz = w.z - kp.z; let d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= cut2) { continue; }
        let q = 1.0 - d2 / cut2; let g = q * q * q;
        let a = st_acr(k);
        s += g * (st_kv(k, 12) + (dx * a.x + dy * a.y + dz * a.z) * st_R);
        sum += g;
    }
    var d = 0.0; if (sum > 1e-9) { d = s / sum; }
    return vec2<f32>(d, sum);
}

/** stripeAt: the stripe value at the terrain point p (nearest sim cell c0), w = p warped. */
fn st_stripeAt(li: i32, c0: i32, p: vec3<f32>, w: vec3<f32>, fineShare: f32, fineRatio: f32) -> f32 {
    let ob = st_offBase(li); let cut2 = F[o_st_cut2 + li];
    var re = 0.0; var im = 0.0; var re2 = 0.0; var im2 = 0.0; var sum = 0.0; var fadeSum = 0.0; var fineSum = 0.0;
    var rx = 0.0; var ry = 0.0; var rz = 0.0; var qx = 0.0; var qy = 0.0; var qz = 0.0; var c2 = 0.0; var s2 = 0.0;
    let e = I[ob + c0 + 1];
    for (var j = I[ob + c0]; j < e; j++) {
        let k = I[o_st_items + j]; let kp = st_pos(k);
        let dx = p.x - kp.x; let dy = p.y - kp.y; let dz = p.z - kp.z; let d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= cut2) { continue; }
        let q = 1.0 - d2 / cut2; let g = q * q * q;
        let lam = st_kv(k, 9); let f1 = st_kv(k, 13);
        if (f1 <= 0.0 && fineShare <= 0.0) { continue; }
        let dk = st_dir(k);
        if (rx == 0.0 && ry == 0.0 && rz == 0.0) { rx = dk.x; ry = dk.y; rz = dk.z; qx = p.y * rz - p.z * ry; qy = p.z * rx - p.x * rz; qz = p.x * ry - p.y * rx; }
        let ca = dk.x * rx + dk.y * ry + dk.z * rz; let sa = dk.x * qx + dk.y * qy + dk.z * qz;
        var n2 = ca * ca + sa * sa; if (n2 == 0.0) { n2 = 1.0; }
        c2 += g * (ca * ca - sa * sa) / n2; s2 += g * 2.0 * ca * sa / n2;
        let s = ((w.x - kp.x) * dk.x + (w.y - kp.y) * dk.y + (w.z - kp.z) * dk.z) * st_R;
        let a = st_TAU * s / lam + st_kv(k, 10);
        re += g * cos(a); im += g * sin(a);
        sum += g; fadeSum += g * f1;
        let f2 = st_kv(k, 14);
        if (f2 > 0.0) { let b = st_TAU * s * fineRatio / lam + st_kv(k, 11); re2 += g * f2 * cos(b); im2 += g * f2 * sin(b); fineSum += g * f2; }
    }
    if (sum <= 1e-9) { return 0.0; }
    let agree = sqrt(c2 * c2 + s2 * s2) / sum;
    let coh = min(1.0, sqrt(re * re + im * im) / (0.15 * sum)) * st_sm(0.35, 0.75, agree);
    var v = (fadeSum / sum) * coh * st_ridge(atan2(im, re));
    if (fineSum > 0.0) { v += fineShare * (fineSum / sum) * min(1.0, sqrt(re2 * re2 + im2 * im2) / (0.15 * fineSum)) * st_sm(0.35, 0.75, agree) * st_ridge(atan2(im2, re2)); }
    return v;
}

/** A carried corner: a = (re, im, re2, im2), b = (sum, fadeSum, fineSum, agree), k = its wave, p = its place. */
struct st_Corner { a: vec4<f32>, b: vec4<f32>, k: vec3<f32>, p: vec3<f32> }

/** stripes.js stripeField at x (nearest sim cell c0), with the carried fields' settings: a corner not precomputed. */
fn st_stripeField(li: i32, c0: i32, x: vec3<f32>) -> st_Corner {
    let ob = st_offBase(li); let cut2 = F[o_st_cut2 + li];
    var re = 0.0; var im = 0.0; var re2 = 0.0; var im2 = 0.0; var sum = 0.0; var fadeSum = 0.0; var fineSum = 0.0;
    var kx0 = 0.0; var ky0 = 0.0; var kz0 = 0.0;
    var rx = 0.0; var ry = 0.0; var rz = 0.0; var qx = 0.0; var qy = 0.0; var qz = 0.0; var c2 = 0.0; var s2 = 0.0;
    let e = I[ob + c0 + 1];
    for (var j = I[ob + c0]; j < e; j++) {
        let k = I[o_st_items + j]; let kp = st_pos(k);
        let dx = x.x - kp.x; let dy = x.y - kp.y; let dz = x.z - kp.z; let d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= cut2) { continue; }
        let q = 1.0 - d2 / cut2; let g = q * q * q;
        let lam = st_kv(k, 9); let f1 = st_kv(k, 13);
        if (f1 <= 0.0 && st_FINE_SHARE <= 0.0) { continue; }
        let dk = st_dir(k);
        if (rx == 0.0 && ry == 0.0 && rz == 0.0) { rx = dk.x; ry = dk.y; rz = dk.z; qx = x.y * rz - x.z * ry; qy = x.z * rx - x.x * rz; qz = x.x * ry - x.y * rx; }
        let ca = dk.x * rx + dk.y * ry + dk.z * rz; let sa = dk.x * qx + dk.y * qy + dk.z * qz;
        var n2 = ca * ca + sa * sa; if (n2 == 0.0) { n2 = 1.0; }
        c2 += g * (ca * ca - sa * sa) / n2; s2 += g * 2.0 * ca * sa / n2;
        let s = ((x.x - kp.x) * dk.x + (x.y - kp.y) * dk.y + (x.z - kp.z) * dk.z) * st_R;
        let a = st_TAU * s / lam + st_kv(k, 10);
        re += g * cos(a); im += g * sin(a);
        sum += g; fadeSum += g * f1;
        let kw = g * select(-1.0, 1.0, ca >= 0.0) * st_TAU * st_R / lam;
        kx0 += kw * dk.x; ky0 += kw * dk.y; kz0 += kw * dk.z;
        let f2 = st_kv(k, 14);
        if (f2 > 0.0) { let b = st_TAU * s * st_FINE_RATIO / lam + st_kv(k, 11); re2 += g * f2 * cos(b); im2 += g * f2 * sin(b); fineSum += g * f2; }
    }
    var C: st_Corner;
    C.a = vec4<f32>(re, im, re2, im2);
    var agree = 0.0; var kv = vec3<f32>(0.0, 0.0, 0.0);
    if (sum > 1e-9) { agree = sqrt(c2 * c2 + s2 * s2) / sum; kv = vec3<f32>(kx0 / sum, ky0 / sum, kz0 / sum); }
    C.b = vec4<f32>(sum, fadeSum, fineSum, agree);
    C.k = kv; C.p = x;
    return C;
}

/** Corner r of layer li's carried field on plate o (o < 0: the world grid): precomputed, or summed here. */
fn st_corner(li: i32, o: i32, slot: i32, r: i32) -> st_Corner {
    let m = I[o_st_cmap + slot * n_simN + r];
    var C: st_Corner;
    if (m == -2) {
        let v = plateToWorld(o, X3(r));
        return st_stripeField(li, nearest(v), v);
    }
    if (m < 0) { C.b = vec4<f32>(0.0, 0.0, 0.0, 0.0); return C; }
    let b = o_st_cdat + ${ST_C} * m;
    C.a = vec4<f32>(F[b], F[b + 1], F[b + 2], F[b + 3]);
    C.b = vec4<f32>(F[b + 4], F[b + 5], F[b + 6], F[b + 7]);
    C.k = vec3<f32>(F[b + 8], F[b + 9], F[b + 10]);
    C.p = vec3<f32>(F[b + 11], F[b + 12], F[b + 13]);
    return C;
}

/** carriedStripeAt: the carried stripe value at the point whose corners on plate o's raster (o < 0: the world grid) are
 *  r (weights rw); w: the point in the world, warped; fineKeep: the share of the finer set kept. */
fn st_carriedStripeAt(li: i32, o: i32, r: vec3<i32>, rw: vec3<f32>, w: vec3<f32>, fineKeep: f32) -> f32 {
    let slot = I[o_st_cslot + li * (n_st_plates + 1) + o + 1];
    if (slot < 0) { return 0.0; }
    let fineShare = st_FINE_SHARE * fineKeep;
    var re = 0.0; var im = 0.0; var re2 = 0.0; var im2 = 0.0; var sum = 0.0; var fadeSum = 0.0; var fineSum = 0.0; var agree = 0.0;
    for (var i = 0; i < 3; i++) {
        let wt = rw[i];
        if (wt <= 0.0) { continue; }
        let C = st_corner(li, o, slot, r[i]);
        let cs = C.b.x;
        if (cs <= 1e-9) { continue; }
        let th = C.k.x * (w.x - C.p.x) + C.k.y * (w.y - C.p.y) + C.k.z * (w.z - C.p.z);
        let c = cos(th); let s = sin(th);
        re += wt * (C.a.x * c - C.a.y * s); im += wt * (C.a.x * s + C.a.y * c);
        if (C.b.z > 0.0) { let c2 = cos(st_FINE_RATIO * th); let s2 = sin(st_FINE_RATIO * th); re2 += wt * (C.a.z * c2 - C.a.w * s2); im2 += wt * (C.a.z * s2 + C.a.w * c2); }
        sum += wt * cs; fadeSum += wt * C.b.y; fineSum += wt * C.b.z; agree += wt * cs * C.b.w;
    }
    if (sum <= 1e-9) { return 0.0; }
    agree /= sum;
    let coh = min(1.0, sqrt(re * re + im * im) / (0.15 * sum)) * st_sm(0.35, 0.75, agree);
    var v = (fadeSum / sum) * coh * st_ridge(atan2(im, re));
    if (fineSum > 0.0) { v += fineShare * (fineSum / sum) * min(1.0, sqrt(re2 * re2 + im2 * im2) / (0.15 * fineSum)) * st_sm(0.35, 0.75, agree) * st_ridge(atan2(im2, re2)); }
    return v;
}
`;
