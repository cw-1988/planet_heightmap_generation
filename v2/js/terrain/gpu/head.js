// synth/surface.js's loop head in WGSL, and the kernel's entry: one invocation a terrain point. The point's sampler
// (terrain-mesh.js sampleRange: the large warp, then located on the sim mesh), its nearest cell, the anchoring on its
// plate's raster, the warp that rides with the crust, the coast raster, the plate-frame point; then the parts.

import { fl } from './pack.js';

export const HEAD_WGSL = (cfg, L) => {
    const anchorOn = cfg.anchorRecords !== false, coastCurve = cfg.coastCurve ?? 0;
    const at = (name) => `OUT[${L.stride}u * li + ${L.ch[name]}u]`;
    return /* wgsl */`
@group(0) @binding(0) var<storage, read> F: array<f32>;
@group(0) @binding(1) var<storage, read> I: array<i32>;
@group(0) @binding(2) var<storage, read> POS: array<f32>;
@group(0) @binding(3) var<storage, read_write> OUT: array<f32>;
struct Run { start: u32, count: u32, total: u32, pad: u32 }
@group(0) @binding(4) var<uniform> run: Run;

/** The sampler's warp: warpPoint without the cell-scale part (sampleRange's warpField has none). */
fn warpLarge(p: vec3<f32>) -> vec3<f32> {
    let a = abs(p);
    var face = 0; var m = 0.0; var pb = 0.0; var pc = 0.0;
    if (a.x >= a.y && a.x >= a.z) { face = select(1, 0, p.x > 0.0); m = a.x; pb = p.y; pc = p.z; }
    else if (a.y >= a.z) { face = select(3, 2, p.y > 0.0); m = a.y; pb = p.z; pc = p.x; }
    else { face = select(5, 4, p.z > 0.0); m = a.z; pb = p.x; pc = p.y; }
    let d = warpTap(o_warpT, n_warpN, n_warpS, face, pb, pc, m);
    return normalize(p + (d - dot(d, p) * p) * s_warpAmp);
}

fn coastSlot(o: i32) -> i32 { if (o < 0 || o >= n_coastPlates) { return -1; } return I[o_coastSlot + o]; }

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    if (gid.x >= run.count) { return; }
    let t = run.start + gid.x; let li = gid.x;
    loadHeader();
    let p = vec3<f32>(POS[3u * t], POS[3u * t + 1u], POS[3u * t + 2u]);
    px = p.x; py = p.y; pz = p.z;
    let s = locate(warpLarge(p));
    ${'c0' in L.ch ? `${at('c0')} = f32(s.c.x); ${at('c1')} = f32(s.c.y); ${at('c2')} = f32(s.c.z); ${at('w0')} = s.w.x; ${at('w1')} = s.w.y; ${at('w2')} = s.w.z;` : ''}
    c0 = s.c.x; c1 = s.c.y; c2 = s.c.z; w0 = s.w.x; w1 = s.w.y; w2 = s.w.z;
    cn = nearest(p);
    o = owner(c0);
    var oc = o; var best = -1.0;
    let cs = vec3<i32>(c0, c1, c2); let ws = vec3<f32>(w0, w1, w2);
    for (var j = 0; j < 3; j++) { let c = cs[j]; if (landAt(c) && owner(c) >= 0 && ws[j] > best) { best = ws[j]; oc = owner(c); } }
    anchored = false; carried = false; carryO = -1;
    dcoast = 0.0; dshelf = 0.0; dplain = 0.0;
    ${anchorOn ? `
    if (o >= 0 && moved(o) && owner(c1) == o && owner(c2) == o) {
        let r = onRaster(o, p); rr = r.c; rrw = r.w;
        let a0 = rasterToWorld(o, rr.x); let a1 = rasterToWorld(o, rr.y); let a2 = rasterToWorld(o, rr.z);
        if (a0 >= 0 && a1 >= 0 && a2 >= 0) { c0 = a0; c1 = a1; c2 = a2; w0 = rrw.x; w1 = rrw.y; w2 = rrw.z; anchored = true; }
    }
    if (!anchored && n_warpCN > 0) {
        var hc = c2; if (w0 >= w1 && w0 >= w2) { hc = c0; } else if (w1 >= w2) { hc = c1; }
        let od = owner(hc);
        if (od >= 0) {
            let lc = locate(plateToWorld(od, warpPoint(toPlate(od, p))));
            c0 = lc.c.x; c1 = lc.c.y; c2 = lc.c.z; w0 = lc.w.x; w1 = lc.w.y; w2 = lc.w.z;
        }
    }` : ''}
    coastROk = false; coastR = 0.0; shelfR = 0.0; plainR = 0.0; matureR = 0.0; freshR = 0.0;
    ${anchorOn ? `
    let sl = coastSlot(oc);
    if (moved(oc) && sl >= 0) {
        var q: Loc;
        if (anchored && oc == o) { q.c = rr; q.w = rrw; } else { q = onRaster(oc, p); }
        let base = sl * n_simN;
        let s0 = F[o_rc_coast + base + q.c.x]; let s1 = F[o_rc_coast + base + q.c.y]; let s2 = F[o_rc_coast + base + q.c.z];
        if (s0 > NAN_T && s1 > NAN_T && s2 > NAN_T) {
            coastROk = true;
            coastR = q.w.x * s0 + q.w.y * s1 + q.w.z * s2;
            ${coastCurve > 0 ? `coastR += ${fl(coastCurve)} * sl_curveOf(o_rc_coast + base, q.c, q.w);` : ''}
            shelfR = dot(q.w, vec3<f32>(F[o_rc_shelf + base + q.c.x], F[o_rc_shelf + base + q.c.y], F[o_rc_shelf + base + q.c.z]));
            plainR = dot(q.w, vec3<f32>(F[o_rc_plain + base + q.c.x], F[o_rc_plain + base + q.c.y], F[o_rc_plain + base + q.c.z]));
            matureR = dot(q.w, vec3<f32>(F[o_rc_maturity + base + q.c.x], F[o_rc_maturity + base + q.c.y], F[o_rc_maturity + base + q.c.z]));
            freshR = dot(q.w, vec3<f32>(F[o_rc_fresh + base + q.c.x], F[o_rc_fresh + base + q.c.y], F[o_rc_fresh + base + q.c.z]));
        }
    }` : ''}
    let fp = plateFramePoint(vec3<i32>(c0, c1, c2), vec3<f32>(w0, w1, w2), p);
    x = fp.x; y = fp.y; z = fp.z; floorHere = -1.0;
    coastPart();
    if (coast >= 0.0) { landPart(); beltsPart(); reliefPart(); } else { seaPart(); }
    outPart(li);
}
`;
};
