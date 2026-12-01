// synth/relief.js in WGSL: the land side's last part — the massif and the rugged crests, the evolved uplift and the
// thickened crust, a failed arm, a fold's trough, the flood basalt's level top, the plume's dome and shields, the hills.

import { fl } from './pack.js';

export const RELIEF_WGSL = (cfg) => {
    const rugged = cfg.crestRugged ?? 0, floorSoft = fl(cfg.landFloorSoftKm ?? 0), mc = cfg.mountainCurve ?? 0;
    return /* wgsl */`
fn reliefPart() {
    let rugHere = ${fl(rugged)} > 0.0 && relief > 0.005;
    if (massifAmp > 0.002 || rugHere) {
        var wm = 0.0; if (massifAmp > 0.0) { wm = massifWear / massifAmp; }
        var v = 0.0; var rs = 0.0; var rw = 0.0;
        for (var o = 0; o < n_mass; o++) {
            let ml = F[o_massL + o]; let ma = F[o_massA + o];
            var sh = ma; if (wm != 0.0) { sh = ma * exp(-wm / (ml * ml)); }
            if (sh < 1e-3 && !rugHere) { continue; }
            let f = R_KM / ml; let fo = f32(o);
            let nv = renewedNoise(x * f + 17.9 + 3.1 * fo, y * f + 6.3 + 1.9 * fo, z * f + 24.1 + 0.7 * fo);
            if (sh >= 1e-3) { v += sh * nv; }
            if (rugHere) { let r1 = 1.0 - abs(nv); rs += ma * r1 * r1; rw += ma; }
        }
        if (massifAmp > 0.002) { massif = massifAmp * 1.4 * v; }
        if (rugHere && rw > 0.0) {
            var rg = ${fl(rugged)}; if (combOld > 0.0) { rg = rg * (1.0 - ${fl(cfg.oldEven)} * combOld); }
            relief *= max(0.1, 1.0 + rg * (rs / rw - 0.474) / 0.286);
        }
    }
    if (rimFade < 1.0) { relief *= rimFade; stripes *= rimFade; massif *= rimFade; }
    var uplift = 0.0;
    if (lw > 0.0) {
        ${mc > 0 ? `uplift = sl_curvedRead(o_upliftKm, vec3<i32>(c0, c1, c2), vec3<f32>(n0, n1, n2), vec3<f32>(w0, w1, w2), ${fl(mc)});`
                 : `uplift = (n0 * F[o_upliftKm + c0] + n1 * F[o_upliftKm + c1] + n2 * F[o_upliftKm + c2]) / lw;`}
    }
    if (envCover > 0.0 && lw > 0.0) { uplift += envHere - envCover * (n0 * F[o_envShape + c0] + n1 * F[o_envShape + c1] + n2 * F[o_envShape + c2]) / lw; }
    uplift *= rimFade;
    if (rootCover > 0.0 && lw > 0.0) {
        let notShield = (n0 * select(1.0, 0.0, F[o_craton + c0] != 0.0) + n1 * select(1.0, 0.0, F[o_craton + c1] != 0.0) + n2 * select(1.0, 0.0, F[o_craton + c2] != 0.0)) / lw;
        h += ramp * notShield * (rootHere - rootCover * (n0 * F[o_rootShape + c0] + n1 * F[o_rootShape + c1] + n2 * F[o_rootShape + c2]) / lw);
    }
    var along = 0.0;
    if (relief != 0.0 || uplift != 0.0) { along = atEdge * (1.0 + ${fl(cfg.alongStrikeVar)} * fbm(o_noise, x * s_strikeF + 8.8, y * s_strikeF + 2.2, z * s_strikeF + 6.6, 3, 0.5) * 1.5); }
    let broadKm = h + uplift * along;
    var lifted = h + uplift * along + stripes;
    if (massif != 0.0) {
        if (massif > 0.0) { lifted = lifted + massif; } else { lifted = softFloor(lifted, lifted + massif, floorFor(lifted + massif), ${floorSoft}); }
    }
    stripes += massif;
    let crests = relief * along;
    relief = uplift * along + crests;
    h = lifted + crests;
    let floorKm = ${fl(cfg.landFloorKm ?? 0.02)};
    if (crests < 0.0 && coast >= shelf && lifted > floorKm && (w0 * F[o_arcCrust + c0] + w1 * F[o_arcCrust + c1] + w2 * F[o_arcCrust + c2]) < 0.5) { h = softFloor(lifted, h, floorFor(h), ${floorSoft}); }
    let arm = bl(o_armKm);
    var armDrop = 0.0;
    let armHalf = ${fl(cfg.failedArmHalfKm)};
    if (arm < 3.0 * armHalf) { let was = h; let q = arm / armHalf; let sag = h - ${fl(cfg.failedArmKm)} * exp(-(q * q)); h = softFloor(h, sag, floorFor(sag), ${floorSoft}); armDrop = was - h; }
    if (foldLow < 0.0) { h = softFloor(h - foldLow * ramp, h, floorFor(h), ${floorSoft}); }
    if (${fl(cfg.lipFeatherKm ?? 0)} > 0.0 && lipKeep > 0.002 && ramp > 0.0) {
        var folded = 0.0;
        if (n_lipBorn > 0) {
            var bw = 0.0; var b = 0.0; var q = 0.0;
            let cs = vec3<i32>(c0, c1, c2); let ns = vec3<f32>(n0, n1, n2);
            for (var j = 0; j < 3; j++) {
                let c = cs[j]; let wj = ns[j];
                if (F[o_lipKm + c] > 0.0) {
                    bw += wj; b += wj * F[o_lipBornMyr + c];
                    var qm = 1e4; if (I[o_beltKind + c] != 0) { qm = min(F[o_quietMyr + c], 1e4); }
                    q += wj * qm;
                }
            }
            if (bw > 0.0) { folded = sm(0.0, ${fl(cfg.lipFoldedMyr ?? 20)}, b / bw - q / bw); }
        }
        var base = broadKm; if (folded > 0.0) { base = folded * h + (1.0 - folded) * broadKm; }
        let S = base + lipKeep * ramp - (1.0 - folded) * armDrop; let d = S - h; let k = 0.04;
        lavaBelow = h; lavaCover = sm(-0.02, 0.04, d);
        var bump = 0.0; if (abs(d) < k) { bump = (k - abs(d)) * (k - abs(d)) / (4.0 * k); }
        h = max(h, S) + bump;
    }
    if (n_lp_count > 0 && ramp > 0.0 && (${fl(cfg.lipSwellKm ?? 0)} > 0.0 || ${fl(cfg.lipShieldKm ?? 0)} > 0.0)) {
        let pl = lp_plumeAt(owner(c0), vec3<f32>(x, y, z));
        if (pl.x > 1e-4 || pl.y > 1e-4) { h += ramp * (pl.x + pl.y); if (lavaCover > 0.0) { lavaBelow += ramp * pl.x; } }
    }
    if (n_hills > 0 && h > 0.0) {
        var sum = 0.0;
        var hc = 0.0; if (combOld > 0.0) { hc = min(1.0, ${fl(cfg.oldComb)} * combOld); }
        for (var o = 0; o < n_hills; o++) {
            let f = F[o_hillsF + o]; let fo = f32(o);
            var v = renewedNoise(x * f + 31.3 + 2.1 * fo, y * f + 7.7 + 1.3 * fo, z * f + 19.9 + 0.7 * fo);
            if (hc > 0.0) {
                let u = 1.5 * combD * f / R_KM; let a = 1.5 * f / ${fl(cfg.oldHillsStretch ?? 4)}; let s0 = 13.7 + 2.3 * fo;
                var drawn = rl_sn(a, u, s0 + s_offA);
                if (s_fadeB > 0.0) { drawn = s_fadeA * drawn + s_fadeB * rl_sn(a, u, s0 + s_offB); }
                v = ((1.0 - hc) * v + hc * drawn) / sqrt((1.0 - hc) * (1.0 - hc) + hc * hc);
            }
            sum += F[o_hillsAmp + o] * v;
        }
        h += sum * (1.0 + (${fl(cfg.hillsUplandGain ?? 4)} - 1.0) * sm(0.1, 1.5, h)) * sm(0.0, 0.08, h) * (1.0 - lavaCover);
    }
}
fn rl_sn(a: f32, u: f32, q: f32) -> f32 { return noise3(o_noise, x * a + 0.6 * u + q, y * a + 0.64 * u + 1.7 * q, z * a + 0.48 * u + 0.3 * q); }
`;
};
