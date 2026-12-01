// synth/sea.js in WGSL: the sea side — the slope from the shelf break to the floor, the abyssal hills, the trench and
// the outer rise, a fracture zone's trough.

import { fl } from './pack.js';
import { SEGMENT_KM } from '../../tectonics/model/segments.js';

export const SEA_WGSL = (cfg) => /* wgsl */`
fn sea_oc(c: i32, w: f32) -> f32 { return select(w, 0.0, landAt(c)); }
fn seaPart() {
    let ow = sea_oc(c0, w0) + sea_oc(c1, w1) + sea_oc(c2, w2);
    var seaFloor = 3.0;
    if (ow > 0.0) { seaFloor = (sea_oc(c0, w0) * F[o_depthKm + c0] + sea_oc(c1, w1) * F[o_depthKm + c1] + sea_oc(c2, w2) * F[o_depthKm + c2]) / ow; }
    let slope = bl(o_slopeKm);
    h = ${fl(cfg.shelfEdgeKm)} + (-seaFloor - ${fl(cfg.shelfEdgeKm)}) * sm(0.0, slope, -coast);
    if (ow > 0.0) {
        let age = (sea_oc(c0, w0) * F[o_ageMyr + c0] + sea_oc(c1, w1) * F[o_ageMyr + c1] + sea_oc(c2, w2) * F[o_ageMyr + c2]) / ow;
        let lam = (sea_oc(c0, w0) * F[o_fabricKm + c0] + sea_oc(c1, w1) * F[o_fabricKm + c1] + sea_oc(c2, w2) * F[o_fabricKm + c2]) / ow;
        let f = fadeAt(lam);
        if (f > 0.0) {
            h += f * sm(0.0, 150.0, -coast) * (${fl(cfg.fabricOldKm)} + (${fl(cfg.fabricKm)} - ${fl(cfg.fabricOldKm)}) * exp(-age / ${fl(cfg.fabricTauMyr)}))
                * sin(2.0 * PI * age / ${fl(cfg.fabricPeriodMyr)} + 2.0 * noise3(o_noise, x * 20.0, y * 20.0, z * 20.0));
        }
    }
    let tk = bl(o_trenchKm);
    if (tk < 450.0) { let q = tk / ${fl(cfg.trenchHalfKm)}; h -= bl(o_trenchDepthKm) * exp(-(q * q)) * sm(0.0, 40.0, -coast); }
    let rk = bl(o_riseKm);
    if (rk < 450.0) { let q = (rk - ${fl(cfg.riseAtKm)}) / 70.0; h += ${fl(cfg.riseKm)} * exp(-(q * q)); }
    if (n_fractureU > 0 && ow > 0.0) {
        let u0 = F[o_fractureU + c0]; let u1 = F[o_fractureU + c1]; let u2 = F[o_fractureU + c2];
        let h0 = !landAt(c0) && u0 != 0.0; let h1 = !landAt(c1) && u1 != 0.0; let h2 = !landAt(c2) && u2 != 0.0;
        let uw = select(0.0, w0, h0) + select(0.0, w1, h1) + select(0.0, w2, h2);
        let lo = min(select(3e38, u0, h0), min(select(3e38, u1, h1), select(3e38, u2, h2)));
        let hi = max(select(-3e38, u0, h0), max(select(-3e38, u1, h1), select(-3e38, u2, h2)));
        if (uw > 0.5 && hi - lo < 0.8) {
            let u = (select(0.0, w0 * u0, h0) + select(0.0, w1 * u1, h1) + select(0.0, w2 * u2, h2)) / uw;
            let d = abs(u - floor(u + 0.5)) * ${fl(SEGMENT_KM)};
            let half = ${fl(cfg.fractureHalfKm)};
            if (d < 4.0 * half) { let q = d / half; h -= ${fl(cfg.fractureTroughKm)} * fadeAt(4.0 * half) * exp(-(q * q)) * sm(0.0, 150.0, -coast); }
        }
    }
    platform = h;
}
`;
