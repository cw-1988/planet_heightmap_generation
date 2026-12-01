// The volcanoes (terrain/volcanoes.js coneAt) in WGSL: what the cones add at a terrain point. The sites and their
// shapes are built on the CPU (buildVolcanoes); this packs them and walks the same near-list per point, in f32.

import { packNoise } from './noise.js';
import { fl } from './pack.js';

/** Pack plan.V (its near-lists over the sim mesh, positions, shapes) and the cones' noise (FastNoise(seed * 41 + 7)). */
export function packVolcanoes(P, plan, cfg, seed) {
    const V = plan.V ?? {}, near = V.near ?? { offset: [0, 0], items: [] };
    P.i('vo_off', near.offset); P.i('vo_items', near.items);
    P.f('vo_pos', V.pos); P.f('vo_height', V.height); P.f('vo_radius', V.radius); P.f('vo_rounded', V.rounded);
    P.f('vo_axis', V.axis); P.f('vo_aspect', V.aspect); P.f('vo_shape', V.shape); P.f('vo_reach', V.reach);
    P.f('vo_ribFade', V.ribFade); P.f('vo_base', V.base);
    P.s('vo_warp', V.warp ?? cfg.coneWarp);
    packNoise(P, 'vo_noise', seed * 41 + 7);      // (volcanoes.js volcanoNoise(seed): FastNoise(seed * 41 + 7))
}

export const VOLCANOES_WGSL = (cfg) => /* wgsl */`
// (volcanoes.js: the shape record's slots, STRIDE floats per volcano)
const VO_R: f32 = 6371.0;
const VO_TAU: f32 = ${fl(2 * Math.PI)};
const VO_STRIDE: i32 = 36;
const VO_ARM_COUNT: i32 = 8; const VO_ARMS: i32 = 9; const VO_RIBS: i32 = 21; const VO_RIB_DEPTH: i32 = 29;
const VO_COLLAPSE: i32 = 30; const VO_WOBBLE: i32 = 33; const VO_NOISE: i32 = 34;
const VO_MAX_ARMS: i32 = 3;

fn vo_sh(i: i32) -> f32 { return F[o_vo_shape + i]; }
/** x ** y for x >= 0 (0 where x <= 0: WGSL's pow is undefined there) */
fn vo_pw(x: f32, y: f32) -> f32 { if (x <= 0.0) { return 0.0; } return pow(x, y); }
/** a rounded max(a, b) of non-negative heights (an 8-norm) */
fn vo_smoothMax(a: f32, b: f32) -> f32 {
    if (a <= 0.0 || b <= 0.0) { return max(a, b); }
    let m = max(a, b); let x = a / m; let y = b / m;
    let x2 = x * x; let x4 = x2 * x2; let y2 = y * y; let y4 = y2 * y2;
    return m * pow(x4 * x4 + y4 * y4, 0.125);
}

/** How much the volcanoes raise terrain point p (nearest sim cell c0) whose ground stands at groundKm (km). */
fn vo_coneAt(c0: i32, p: vec3<f32>, groundKm: f32) -> f32 {
    var best = 0.0;
    let warp = s_vo_warp;
    let jEnd = I[o_vo_off + c0 + 1];
    for (var j = I[o_vo_off + c0]; j < jEnd; j++) {
        let k = I[o_vo_items + j];
        let cx = F[o_vo_pos + 3 * k]; let cy = F[o_vo_pos + 3 * k + 1]; let cz = F[o_vo_pos + 3 * k + 2];
        let dx = p.x - cx; let dy = p.y - cy; let dz = p.z - cz;
        let d2 = dx * dx + dy * dy + dz * dz; let rk = F[o_vo_reach + k] / VO_R;
        if (d2 >= rk * rk) { continue; }
        let ex = F[o_vo_axis + 3 * k]; let ey = F[o_vo_axis + 3 * k + 1]; let ez = F[o_vo_axis + 3 * k + 2];
        let qx = cy * ez - cz * ey; let qy = cz * ex - cx * ez; let qz = cx * ey - cy * ex;
        let radius = F[o_vo_radius + k];
        let sa = sqrt(F[o_vo_aspect + k]);
        let a0 = (dx * ex + dy * ey + dz * ez) * VO_R / (radius * sa);
        let b0 = (dx * qx + dy * qy + dz * qz) * VO_R * sa / radius;
        let S = VO_STRIDE * k; let o1 = vo_sh(S + VO_NOISE); let o2 = vo_sh(S + VO_NOISE + 1);
        let a = a0 + warp * noise3(o_vo_noise, a0 * 0.9 + o1, b0 * 0.9 + o2, 1.7);
        let b = b0 + warp * noise3(o_vo_noise, a0 * 0.9 + o2, b0 * 0.9 + o1, 5.3);
        let f = F[o_vo_rounded + k]; let rho = sqrt(a * a + b * b); let th = atan2(b, a);
        let outline = 1.0 + vo_sh(S) * cos(th - vo_sh(S + 3)) + vo_sh(S + 1) * cos(2.0 * th - vo_sh(S + 4))
            + vo_sh(S + 2) * cos(3.0 * th - vo_sh(S + 5)) + vo_sh(S + 6) * cos(5.0 * th - vo_sh(S + 7));
        let rr = rho / outline;
        var h = 0.0;
        if (rr < 1.0) { let u = 1.0 - rr * rr; h = (1.0 - f) * vo_pw(1.0 - rr, 1.7) + f * (u * u); }
        // the arms
        let arms = vo_sh(S + VO_ARM_COUNT);
        for (var i = 0; i < VO_MAX_ARMS; i++) {
            if (!(f32(i) < arms)) { break; }
            let A = S + VO_ARMS + 4 * i; let ang = vo_sh(A); let len = vo_sh(A + 1);
            let ca = cos(ang); let sn = sin(ang); let along = a * ca + b * sn;
            if (along >= len) { continue; }
            let w0 = vo_sh(A + 2) * (1.0 + 0.5 * f);
            var back = 1.0;
            if (along < 0.0) { let q = along / (0.6 * w0); back = exp(-(q * q)); }
            if (back < 0.01) { continue; }
            let across = b * ca - a * sn; let t = max(0.0, along) / len;
            let width = w0 * (1.0 - 0.45 * t) * (1.0 + 0.25 * sin(4.0 * max(0.0, along) + vo_sh(S + VO_WOBBLE) + 2.0 * f32(i)));
            let qa = across / width;
            let ha = back * vo_sh(A + 3) * (1.0 - 0.3 * f) * vo_pw(1.0 - t, 0.8) * exp(-(qa * qa));
            h = vo_smoothMax(h, ha);
        }
        if (h <= 0.0) { continue; }
        // gullies in the lower flanks
        let depth = vo_sh(S + VO_RIB_DEPTH) * F[o_vo_ribFade + k];
        if (depth > 0.0 && rho > 0.25) {
            let phase = vo_sh(S + VO_RIBS) * th + vo_sh(S + VO_RIBS + 1) + vo_sh(S + VO_RIBS + 2) * sin(2.0 * th + vo_sh(S + VO_RIBS + 3))
                + vo_sh(S + VO_RIBS + 4) * sin(3.0 * th + vo_sh(S + VO_RIBS + 5)) + vo_sh(S + VO_RIBS + 6) * rho * sin(th + vo_sh(S + VO_RIBS + 7))
                + 1.5 * noise3(o_vo_noise, a * 1.4 + o2, b * 1.4 + o1, 9.1);
            let g = 0.5 + 0.5 * cos(phase);
            h *= 1.0 - depth * sm(0.25, 0.7, rho) * g * g;
        }
        // a flank collapse
        let cut = vo_sh(S + VO_COLLAPSE + 2);
        if (cut > 0.0) {
            var dth = th - vo_sh(S + VO_COLLAPSE);
            dth -= VO_TAU * floor(dth / VO_TAU + 0.5);          // (JS Math.round: halves up)
            let hw = vo_sh(S + VO_COLLAPSE + 1);
            if (abs(dth) < hw) { let q = dth / hw; h *= 1.0 - cut * (1.0 - q * q) * sm(0.05, 0.45, rho); }
        }
        h *= F[o_vo_height + k];
        let base = F[o_vo_base + k];
        if (isnum(base)) { h = max(0.0, base + h - groundKm); }
        if (h > best) { best = h; }
    }
    return best;
}
`;
