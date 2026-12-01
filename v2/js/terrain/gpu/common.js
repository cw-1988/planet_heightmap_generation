// The surface pass's small shared functions in WGSL: synth/util.js (R, broken, softFloor) and the setup's closures in
// synth/surface.js (renewed, renewedNoise, noisy, floorFor, phaseAt), plus bl(), a record blended over the point's
// corners. They read the point's state (gpu/state.js) and the packed plan (gpu/plan-pack.js).

import { fl } from './pack.js';

export const COMMON_WGSL = (cfg) => /* wgsl */`
const R_KM = 6371.0;
const PI = 3.141592653589793;

/** A world record (o_<name>) blended over the point's corners. */
fn bl(o: i32) -> f32 { return w0 * F[o + c0] + w1 * F[o + c1] + w2 * F[o + c2]; }
fn landAt(c: i32) -> bool { return I[o_land + c] != 0; }
/** How much of a wave of length lam (km) the terrain mesh can show (surface.js's fade). */
fn fadeAt(lam: f32) -> f32 { return sm(${fl(cfg.minWavesPerCell)}, ${fl(cfg.fullWavesPerCell)}, lam / s_edgeKm); }

fn broken(v: f32, notch: f32) -> f32 { if (notch > 0.0 && v > -0.4) { return v - notch * (v + 0.4); } return v; }
fn softFloor(before: f32, after: f32, f: f32, m: f32) -> f32 {
    if (after >= f + m) { return after; }
    if (m > 0.0) { return min(before, f + m * exp((after - f - m) / m)); }
    return min(before, max(after, f));
}

/** The noise that renews over detailRenewMyr: an fbm faded from one epoch's offset to the next. */
fn renewed(fx: f32, fy: f32, fz: f32, octaves: i32) -> f32 {
    let a = fbm(o_noise, fx + s_offA, fy + s_offA, fz + s_offA, octaves, 0.5);
    if (s_fadeB > 0.0) { return s_fadeA * a + s_fadeB * fbm(o_noise, fx + s_offB, fy + s_offB, fz + s_offB, octaves, 0.5); }
    return a;
}
fn renewedNoise(u: f32, v: f32, w: f32) -> f32 {
    if (s_fadeB > 0.0) { return s_fadeA * noise3(o_noise, u + s_offA, v + s_offA, w + s_offA) + s_fadeB * noise3(o_noise, u + s_offB, v + s_offB, w + s_offB); }
    return noise3(o_noise, u + s_offA, v + s_offA, w + s_offA);
}

/** A corner's share, scaled by a noise field of its own (decorrelated per crust cell). */
fn noisy(c: i32, w: f32) -> f32 {
    let r = I[o_cell + c]; let f = s_blendF;
    return w * exp(${fl(cfg.blendNoise)} * fbm(o_noise, x * f + f32(r % 101) * 1.37, y * f + f32(r % 89) * 2.11, z * f + f32(r % 83) * 0.73, 3, 0.5) * 1.6);
}

/** The floor a push down eases into: rolling, and more so the deeper the push would have gone. */
fn floorNoise() -> f32 {
    if (floorHere >= 0.0) { return floorHere; }
    var v = 0.0;
    for (var k = 0; k < n_floorN; k++) {
        let f = F[o_floorF + k]; let fk = f32(k);
        v += F[o_floorA + k] * renewedNoise(x * f + 5.7 + 1.3 * fk, y * f + 9.1 + 2.9 * fk, z * f + 2.3 + 0.7 * fk);
    }
    floorHere = 0.5 + 0.5 * max(-1.0, min(1.0, 2.0 * v));
    return floorHere;
}
fn floorFor(after: f32) -> f32 {
    let floorKm = ${fl(cfg.landFloorKm ?? 0.02)}; let roll = ${fl(cfg.landFloorRollKm ?? 0)}; let deep = ${fl(cfg.landFloorDeepKm ?? 0)};
    if (roll > 0.0 || deep > 0.0) { return floorKm + (roll + deep * min(1.0, max(0.0, floorKm - after) / ${fl(cfg.landFloorDeepAtKm ?? 0.3)})) * floorNoise(); }
    return floorKm;
}

/** The far field's phase at the point: its corners' that the push reached, blended; −1 where none did. */
fn phaseAt() -> f32 {
    var p = 0.0; var ws = 0.0;
    if (F[o_farGrain + c0] > 0.0) { p += w0 * F[o_farPhase + c0]; ws += w0; }
    if (F[o_farGrain + c1] > 0.0) { p += w1 * F[o_farPhase + c1]; ws += w1; }
    if (F[o_farGrain + c2] > 0.0) { p += w2 * F[o_farPhase + c2]; ws += w2; }
    if (ws > 0.0) { return p / ws; }
    return -1.0;
}
`;
