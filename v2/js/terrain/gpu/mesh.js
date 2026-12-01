// The sim mesh, the plates' frames and the sampling warp in WGSL: SphereIndex.nearest (core/sphere-index.js), locate
// (core/mesh-locate.js), warpPoint (terrain-mesh.js), and anchor.js's rasterToWorld, plateFramePoint and plateToWorld.

/** The sim mesh (xyz, adjacency, its nearest-cell table) and the frame's anchor (owner, cell, mats, moved, and each
 *  moved plate's raster → world cell map as far as the world cells give it: −2 where the shader finds it itself). */
export function packMesh(P, simMesh, A) {
    const n = simMesh.numCells, idx = simMesh.index;
    P.f('xyz', simMesh.xyz); P.i('adjOff', simMesh.adjOffset); P.i('adjList', simMesh.adjList);
    P.i('table', idx.table); P.n('tableRes', idx.res); P.n('simN', n);
    const plates = A.moved.length;
    P.i('owner', A.owner); P.i('cell', A.cell); P.f('mats', A.mats); P.i('moved', A.moved);
    const rw = new Int32Array(Math.max(1, plates) * n).fill(-2);
    for (let o = 0; o < plates; o++) {
        if (!A.moved[o]) continue;
        const base = o * n;
        for (let w = 0; w < n; w++) if (A.owner[w] === o && rw[base + A.cell[w]] === -2) rw[base + A.cell[w]] = w;
    }
    P.i('rasterWorld', rw);
}

/** The sampling warp's cube tables (warpField): the large one, and the cell-scale one if it has it. */
export function packWarp(P, W, cfg) {
    P.f('warpT', W.T); P.n('warpN', W.N); P.n('warpS', W.S);
    P.f('warpCT', W.cell ? W.cell.T : [0]); P.n('warpCN', W.cell ? W.cell.N : 0); P.n('warpCS', W.cell ? W.cell.S : 0);
    P.s('warpCK', W.cell ? W.cellAmp / (cfg.warpKm / 6371) : 0); P.s('warpAmp', cfg.warpKm / 6371);
}

export const MESH_WGSL = /* wgsl */`
fn X3(c: i32) -> vec3<f32> { let o = o_xyz + 3 * c; return vec3<f32>(F[o], F[o + 1], F[o + 2]); }

fn walkNearest(start: i32, p: vec3<f32>) -> i32 {
    var cur = start;
    var best = dot(p, X3(cur));
    var improved = true;
    loop {
        if (!improved) { break; }
        improved = false;
        let e = I[o_adjOff + cur + 1];
        for (var k = I[o_adjOff + cur]; k < e; k++) {
            let nb = I[o_adjList + k];
            let d = dot(p, X3(nb));
            if (d > best) { best = d; cur = nb; improved = true; }
        }
    }
    return cur;
}

fn nearest(p: vec3<f32>) -> i32 {
    let a = abs(p); let res = n_tableRes;
    var face = 0; var u = 0.0; var v = 0.0;
    if (a.x >= a.y && a.x >= a.z) { face = select(1, 0, p.x > 0.0); u = p.y / a.x; v = p.z / a.x; }
    else if (a.y >= a.z) { face = select(3, 2, p.y > 0.0); u = p.x / a.y; v = p.z / a.y; }
    else { face = select(5, 4, p.z > 0.0); u = p.x / a.z; v = p.y / a.z; }
    let i = min(i32((u + 1.0) * 0.5 * f32(res)), res - 1); let j = min(i32((v + 1.0) * 0.5 * f32(res)), res - 1);
    return walkNearest(I[o_table + (face * res + j) * res + i], p);
}

struct Loc { c: vec3<i32>, w: vec3<f32> }

fn locate(p: vec3<f32>) -> Loc {
    let c = nearest(p);
    let C = X3(c);
    let start = I[o_adjOff + c]; let end = I[o_adjOff + c + 1];
    var bestMin = -3.0e38; var bA = -1; var bB = -1; var wc = 1.0; var wa = 0.0; var wb = 0.0;
    for (var k = start; k < end; k++) {
        let a = I[o_adjList + k];
        var kn = k + 1; if (kn >= end) { kn = start; }
        let b = I[o_adjList + kn];
        let Av = X3(a); let Bv = X3(b);
        let sc = dot(cross(Av, Bv), p); let sa = dot(cross(Bv, C), p); let sb = dot(cross(C, Av), p);
        let sum = sc + sa + sb;
        if (!(abs(sum) > 1e-18)) { continue; }
        let nc = sc / sum; let na = sa / sum; let nb = sb / sum; let lo = min(nc, min(na, nb));
        if (lo > bestMin) { bestMin = lo; bA = a; bB = b; wc = nc; wa = na; wb = nb; if (lo >= 0.0) { break; } }
    }
    var L: Loc;
    if (bA < 0) { L.c = vec3<i32>(c, c, c); L.w = vec3<f32>(1.0, 0.0, 0.0); return L; }
    wc = max(0.0, wc); wa = max(0.0, wa); wb = max(0.0, wb);
    var s = wc + wa + wb; if (s == 0.0) { s = 1.0; }
    L.c = vec3<i32>(c, bA, bB); L.w = vec3<f32>(wc / s, wa / s, wb / s);
    return L;
}

fn warpTap(off: i32, N: i32, S: i32, face: i32, pb: f32, pc: f32, m: f32) -> vec3<f32> {
    let fu = (pb / m + 1.0) * 0.5 * f32(N); let fv = (pc / m + 1.0) * 0.5 * f32(N);
    let i = min(N - 1, i32(floor(fu))); let j = min(N - 1, i32(floor(fv)));
    let tu = fu - f32(i); let tv = fv - f32(j);
    let o00 = off + 3 * ((face * S + j) * S + i); let o10 = o00 + 3; let o01 = o00 + 3 * S; let o11 = o01 + 3;
    let w00 = (1.0 - tu) * (1.0 - tv); let w10 = tu * (1.0 - tv); let w01 = (1.0 - tu) * tv; let w11 = tu * tv;
    return vec3<f32>(
        w00 * F[o00] + w10 * F[o10] + w01 * F[o01] + w11 * F[o11],
        w00 * F[o00 + 1] + w10 * F[o10 + 1] + w01 * F[o01 + 1] + w11 * F[o11 + 1],
        w00 * F[o00 + 2] + w10 * F[o10 + 2] + w01 * F[o01 + 2] + w11 * F[o11 + 2]);
}

fn warpPoint(p: vec3<f32>) -> vec3<f32> {
    let a = abs(p);
    var face = 0; var m = 0.0; var pb = 0.0; var pc = 0.0;
    if (a.x >= a.y && a.x >= a.z) { face = select(1, 0, p.x > 0.0); m = a.x; pb = p.y; pc = p.z; }
    else if (a.y >= a.z) { face = select(3, 2, p.y > 0.0); m = a.y; pb = p.z; pc = p.x; }
    else { face = select(5, 4, p.z > 0.0); m = a.z; pb = p.x; pc = p.y; }
    var d = warpTap(o_warpT, n_warpN, n_warpS, face, pb, pc, m);
    if (n_warpCN > 0) { d += s_warpCK * warpTap(o_warpCT, n_warpCN, n_warpCS, face, pb, pc, m); }
    let radial = dot(d, p);
    return normalize(p + (d - radial * p) * s_warpAmp);
}

fn mat(o: i32, k: i32) -> f32 { return F[o_mats + 9 * o + k]; }
/** world → plate o's frame (the transpose) */
fn toPlate(o: i32, p: vec3<f32>) -> vec3<f32> {
    if (o < 0) { return p; }
    return vec3<f32>(mat(o, 0) * p.x + mat(o, 3) * p.y + mat(o, 6) * p.z, mat(o, 1) * p.x + mat(o, 4) * p.y + mat(o, 7) * p.z, mat(o, 2) * p.x + mat(o, 5) * p.y + mat(o, 8) * p.z);
}
/** plate o's frame → world */
fn plateToWorld(o: i32, v: vec3<f32>) -> vec3<f32> {
    if (o < 0) { return v; }
    return vec3<f32>(mat(o, 0) * v.x + mat(o, 1) * v.y + mat(o, 2) * v.z, mat(o, 3) * v.x + mat(o, 4) * v.y + mat(o, 5) * v.z, mat(o, 6) * v.x + mat(o, 7) * v.y + mat(o, 8) * v.z);
}

fn owner(c: i32) -> i32 { return I[o_owner + c]; }
fn moved(o: i32) -> bool { return o >= 0 && I[o_moved + o] != 0; }

fn rasterToWorld(o: i32, r: i32) -> i32 {
    var w = I[o_rasterWorld + o * n_simN + r];
    if (w == -2) {
        w = nearest(plateToWorld(o, X3(r)));
        if (owner(w) != o) { w = -1; }
    }
    return w;
}

fn plateFramePoint(c: vec3<i32>, w: vec3<f32>, p: vec3<f32>) -> vec3<f32> {
    let o0 = owner(c.x); let o1 = owner(c.y); let o2 = owner(c.z);
    if (o0 == o1 && o0 == o2) { return toPlate(o0, p); }
    return w.x * toPlate(o0, p) + w.y * toPlate(o1, p) + w.z * toPlate(o2, p);
}

/** the point located on plate o's raster: in o's frame, warped there */
fn onRaster(o: i32, p: vec3<f32>) -> Loc { return locate(warpPoint(toPlate(o, p))); }
`;
