// synth/coast.js in WGSL: the coast distance at the point — read (on the raster of the plate whose land is here, or
// the world grid), noised, broken by the sim-scale octaves and the fine detail, cut into island chains on arc crust —
// and the per-point state the land or sea parts then fill, zeroed. The point's state is the shader's private
// variables (gpu/state.js); cfg's numbers are literals (fl).

import { fl } from './pack.js';

export const COAST_WGSL = (cfg) => /* wgsl */`
fn coastPart() {
    var c = 0.0;
    if (!coastROk) {
        c = bl(o_coastKm);
        if (${fl(cfg.coastCurve ?? 0)} > 0.0) { c += ${fl(cfg.coastCurve ?? 0)} * sl_curveOf(o_coastKm, vec3<i32>(c0, c1, c2), vec3<f32>(w0, w1, w2)); }
    } else { c = coastR; }
    dcoastRaw = c;
    if (abs(c) < 600.0) { c += ${fl(cfg.coastNoiseKm)} * renewed(x * s_coastF + 3.3, y * s_coastF + 1.1, z * s_coastF + 7.9, 4) * 1.5; }
    let reach = s_cellCoastReach;
    if (n_cellCoast > 0 && abs(c) < reach) {
        var sum = 0.0;
        for (var k = 0; k < n_cellCoast; k++) {
            let f = F[o_cellCoastF + k]; let fk = f32(k);
            sum += F[o_cellCoastAmp + k] * renewedNoise(x * f + 41.3 + 3.1 * fk, y * f + 17.9 + 1.7 * fk, z * f + 29.3 + 2.9 * fk);
        }
        var fr = freshR;
        if (!coastROk) { fr = bl(o_coastFresh); }
        c += 1.6 * sum * sm(reach, 0.5 * reach, abs(c)) * (1.0 - (1.0 - ${fl(cfg.coastFreshFloor ?? 1)}) * fr);
    }
    if (n_detail > 0 && abs(c) < 400.0) {
        var sum = 0.0;
        for (var k = 0; k < n_detail; k++) {
            let f = F[o_detailF + k]; let fk = f32(k);
            sum += F[o_detailAmp + k] * renewedNoise(x * f + 11.3 + 1.7 * fk, y * f + 4.9 + 2.3 * fk, z * f + 8.1 + 0.9 * fk);
        }
        c += sum * sm(400.0, 250.0, abs(c));
    }
    let strait = ${fl(cfg.arcStraitKm ?? 0)};
    if (strait > 0.0 && c > -300.0 && c < 400.0) {
        let arcS = bl(o_arc);
        if (arcS > 0.02) {
            let f = s_islandF;
            let isl = 0.7 * renewedNoise(x * f + 21.7, y * f + 5.3, z * f + 13.1) + 0.3 * renewedNoise(x * f * 2.0 + 3.9, y * f * 2.0 + 17.7, z * f * 2.0 + 9.4);
            let cut = min(1.0, arcS) * strait * sm(0.05, -0.45, isl) * sm(120.0, 45.0, c);
            c = max(c - cut, min(c, -10.0));
        }
    }
    coast = c;
    h = 0.0; platform = 0.0; relief = 0.0; stripes = 0.0; lipTop = 0.0; lipKeep = 0.0; lipAge = 0.0; ramp = 0.0; shieldS = 0.0;
    rimFade = 1.0; foldLow = 0.0; notchMax = 0.0; combOld = 0.0; combD = 0.0; grainNum = 0.0; grainDen = 0.0; lipPile = 0.0;
    lavaCover = 0.0; lavaBelow = 0.0; foldCue = 0.0; keelCue = 0.0;
}
`;
