// profiles.js (the belts' cross-sections) in WGSL, in f32, operation for operation: pf_beltProfile, pf_broadProfile,
// pf_crestProfile, pf_mainRangeBackKm, pf_beltEdge, pf_stripeZone. `type` is OrogenyType (tectonics/model/crust.js:
// ANDEAN 1, LARAMIDE 2, URAL 3, HIMALAYAN 4, ARC 5, RIFT 6, TRANSPRESSION 7, INTRAPLATE 8), `side` BeltSide (LOWER 2).
// The profiles read no settings; `cfg` is taken for the same shape as the other WGSL makers.

import { OrogenyType as T, BeltSide } from '../../tectonics/model/crust.js';

export const PROFILES_WGSL = (cfg) => /* wgsl */`
const pf_ANDEAN: i32 = ${T.ANDEAN}; const pf_LARAMIDE: i32 = ${T.LARAMIDE}; const pf_URAL: i32 = ${T.URAL};
const pf_HIMALAYAN: i32 = ${T.HIMALAYAN}; const pf_ARC: i32 = ${T.ARC}; const pf_RIFT: i32 = ${T.RIFT};
const pf_TRANSPRESSION: i32 = ${T.TRANSPRESSION}; const pf_INTRAPLATE: i32 = ${T.INTRAPLATE}; const pf_LOWER: i32 = ${BeltSide.LOWER};

fn pf_bump(x: f32, c: f32, s: f32, g: f32) -> f32 {
    if (g == 0.0) { let t = (x - c) / s; return exp(-t * t); }
    let w = sqrt(s * s + g); let t = (x - c) / w;
    return (s / w) * exp(-t * t);
}
fn pf_clamp(v: f32, lo: f32, hi: f32) -> f32 { return max(lo, min(hi, v)); }
fn pf_smooth(a: f32, b: f32, x: f32) -> f32 { let t = pf_clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
fn pf_plateau(u: f32, a: f32, b: f32, edge: f32) -> f32 { return pf_smooth(a - edge, a + edge, u) * (1.0 - pf_smooth(b - edge, b + edge, u)); }
fn pf_riftWear(c: f32, g: f32) -> f32 { if (g == 0.0) { return 1.0; } let s = 0.6 * c; return s / sqrt(s * s + g); }

fn pf_beltProfile(type_: i32, side: i32, d: f32, reach: f32, jitter: f32, g: f32) -> f32 {
    let W = max(40.0, reach); let u = d / W;
    let fade = 1.0 - pf_smooth(0.7 + jitter, 1.05 + jitter, u);
    var r = 0.0;
    if (type_ == pf_ANDEAN) {
        let s = max(18.0, 0.04 * W); let mature = pf_smooth(180.0, 450.0, W);
        r = fade * (0.35 * pf_bump(d, pf_clamp(0.07 * W, 20.0, 60.0), s, g) - 0.22 * pf_bump(d, pf_clamp(0.17 * W, 45.0, 130.0), s, g)
            + pf_bump(d, pf_clamp(0.3 * W, 70.0, 260.0), max(45.0, 0.09 * W), g) + 0.55 * mature * pf_plateau(u, 0.33, 0.72, 0.1)
            + 0.6 * pf_smooth(200.0, 350.0, W) * pf_bump(d, 0.76 * W, max(30.0, 0.06 * W), g));
    } else if (type_ == pf_LARAMIDE) {
        r = fade * (0.6 * pf_bump(d, pf_clamp(0.1 * W, 40.0, 150.0), max(30.0, 0.05 * W), g) + 0.55 * pf_plateau(u, 0.15, 0.86, 0.1)
            + 0.9 * pf_bump(d, 0.88 * W, max(35.0, 0.05 * W), g));
    } else if (type_ == pf_URAL) {
        if (side == pf_LOWER) { r = fade * (0.8 * pf_bump(d, 0.0, max(35.0, 0.2 * W), g) - 0.3 * pf_bump(d, 0.85 * W, 0.15 * W, g)); }
        else { r = fade * pf_bump(d, 0.0, max(40.0, 0.25 * W), g); }
    } else if (type_ == pf_HIMALAYAN) {
        if (side == pf_LOWER) { r = fade * (1.4 * pf_bump(d, pf_clamp(0.22 * W, 40.0, 130.0), max(35.0, 0.08 * W), g) - 0.35 * pf_bump(d, 0.86 * W, 0.12 * W, g)); }
        else {
            r = fade * (1.0 * pf_bump(d, pf_clamp(0.05 * W, 20.0, 80.0), max(40.0, 0.05 * W), g) + 0.8 * pf_smooth(300.0, 800.0, W) * pf_plateau(u, 0.1, 0.84, 0.1)
                + pf_bump(d, 0.88 * W, max(40.0, 0.05 * W), g));
        }
    } else if (type_ == pf_ARC) {
        r = fade * pf_bump(d, 0.0, max(55.0, 0.3 * W), g);
    } else if (type_ == pf_TRANSPRESSION) {
        r = fade * pf_bump(d, 0.0, max(15.0, 0.35 * W), g);
    } else if (type_ == pf_RIFT) {
        let c = pf_clamp(0.12 * W, 25.0, 90.0); let k = pf_riftWear(c, g);
        var e = d; if (g != 0.0) { e = c + (d - c) * k; }
        var v = 0.0;
        if (e < c) { v = pf_bump(e, c, 0.6 * c, 0.0); } else { v = exp(-(e - c) / (0.45 * W)); }
        r = fade * k * v;
    } else if (type_ == pf_INTRAPLATE) {
        r = fade * (0.9 * pf_bump(d, 0.0, max(40.0, 0.28 * W), g) - 0.25 * pf_bump(d, 0.8 * W, max(30.0, 0.15 * W), g));
    }
    return r;
}

fn pf_broadProfile(type_: i32, side: i32, d: f32, reach: f32, jitter: f32, g: f32) -> f32 {
    let W = max(40.0, reach); let u = d / W;
    let fade = 1.0 - pf_smooth(0.7 + jitter, 1.05 + jitter, u);
    var r = 0.0;
    if (type_ == pf_ANDEAN) {
        let mature = pf_smooth(180.0, 450.0, W);
        r = fade * (0.575 * pf_bump(d, pf_clamp(0.3 * W, 70.0, 260.0), max(110.0, 0.2 * W), g) + 0.55 * mature * pf_plateau(u, 0.33, 0.72, 0.1)
            + 0.3 * pf_smooth(200.0, 350.0, W) * pf_bump(d, 0.76 * W, max(100.0, 0.12 * W), g));
    } else if (type_ == pf_LARAMIDE) {
        r = fade * (0.3 * pf_bump(d, pf_clamp(0.1 * W, 40.0, 150.0), max(100.0, 0.1 * W), g) + 0.55 * pf_plateau(u, 0.15, 0.86, 0.1) + 0.45 * pf_bump(d, 0.88 * W, max(100.0, 0.08 * W), g));
    } else if (type_ == pf_URAL) {
        if (side == pf_LOWER) { r = fade * (0.5 * pf_bump(d, 0.0, max(100.0, 0.3 * W), g) - 0.25 * pf_bump(d, 0.85 * W, max(80.0, 0.15 * W), g)); }
        else { r = fade * 0.6 * pf_bump(d, 0.0, max(110.0, 0.35 * W), g); }
    } else if (type_ == pf_HIMALAYAN) {
        if (side == pf_LOWER) { r = fade * (0.675 * pf_bump(d, pf_clamp(0.22 * W, 40.0, 130.0), max(110.0, 0.15 * W), g) - 0.3 * pf_bump(d, 0.86 * W, max(90.0, 0.12 * W), g)); }
        else {
            r = fade * (0.525 * pf_bump(d, pf_clamp(0.05 * W, 20.0, 80.0), max(110.0, 0.08 * W), g) + 0.8 * pf_smooth(300.0, 800.0, W) * pf_plateau(u, 0.1, 0.84, 0.1)
                + 0.525 * pf_bump(d, 0.88 * W, max(110.0, 0.08 * W), g));
        }
    } else if (type_ == pf_ARC) {
        r = fade * 0.675 * pf_bump(d, 0.0, max(90.0, 0.35 * W), g);
    } else if (type_ == pf_TRANSPRESSION) {
        r = fade * 0.525 * pf_bump(d, 0.0, max(70.0, 0.45 * W), g);
    } else if (type_ == pf_RIFT) {
        let c = pf_clamp(0.12 * W, 25.0, 90.0); let k = pf_riftWear(c, g);
        var e = d; if (g != 0.0) { e = c + (d - c) * k; }
        var v = 0.0;
        if (e < c) { v = pf_bump(e, c, max(70.0, c), 0.0); } else { v = exp(-(e - c) / (0.45 * W)); }
        r = fade * 0.9 * k * v;
    } else if (type_ == pf_INTRAPLATE) {
        r = fade * (0.5 * pf_bump(d, 0.0, max(100.0, 0.3 * W), g) - 0.2 * pf_bump(d, 0.8 * W, max(80.0, 0.15 * W), g));
    }
    return r;
}

fn pf_crestProfile(type_: i32, side: i32, d: f32, reach: f32, jitter: f32, g: f32) -> f32 {
    return pf_beltProfile(type_, side, d, reach, jitter, g) - pf_broadProfile(type_, side, d, reach, jitter, g);
}

fn pf_mainRangeBackKm(type_: i32, side: i32, reach: f32) -> f32 {
    let W = max(40.0, reach);
    var r = 0.0;
    if (type_ == pf_ANDEAN) { r = pf_clamp(0.3 * W, 70.0, 260.0) + max(45.0, 0.09 * W); }
    else if (type_ == pf_LARAMIDE) { r = pf_clamp(0.1 * W, 40.0, 150.0) + max(30.0, 0.05 * W); }
    else if (type_ == pf_URAL) { r = select(max(40.0, 0.25 * W), max(35.0, 0.2 * W), side == pf_LOWER); }
    else if (type_ == pf_HIMALAYAN) { r = select(pf_clamp(0.05 * W, 20.0, 80.0) + max(40.0, 0.05 * W), pf_clamp(0.22 * W, 40.0, 130.0) + max(35.0, 0.08 * W), side == pf_LOWER); }
    else if (type_ == pf_ARC) { r = max(55.0, 0.3 * W); }
    else if (type_ == pf_TRANSPRESSION) { r = max(15.0, 0.35 * W); }
    else if (type_ == pf_RIFT) { r = 1.6 * pf_clamp(0.12 * W, 25.0, 90.0); }
    else if (type_ == pf_INTRAPLATE) { r = max(40.0, 0.28 * W); }
    return r;
}

fn pf_beltEdge(d: f32, reach: f32, jitter: f32) -> f32 {
    return 1.0 - pf_smooth(0.7 + jitter, 1.0 + jitter, d / max(40.0, reach));
}

fn pf_stripeZone(type_: i32, side: i32, d: f32, reach: f32, jitter: f32) -> f32 {
    let W = max(40.0, reach); let u = d / W; let edge = 1.0 - pf_smooth(0.7 + jitter, 1.0 + jitter, u);
    var r = 0.0;
    if (type_ == pf_ANDEAN) { r = edge * (0.35 + 0.65 * pf_smooth(0.45, 0.65, u)); }
    else if (type_ == pf_LARAMIDE) { r = edge * pf_smooth(0.12, 0.3, u); }
    else if (type_ == pf_URAL) { r = edge * 0.8; }
    else if (type_ == pf_HIMALAYAN) {
        if (side == pf_LOWER) { r = edge * (0.4 + 0.6 * pf_smooth(0.25, 0.4, u) * (1.0 - pf_smooth(0.65, 0.8, u))); } else { r = edge * 0.5; }
    }
    else if (type_ == pf_ARC) { r = 0.1 * edge; }
    else if (type_ == pf_TRANSPRESSION) { r = edge; }
    else if (type_ == pf_RIFT) { r = 0.25 * edge; }
    else if (type_ == pf_INTRAPLATE) { r = 0.7 * edge; }
    return r;
}
`;
