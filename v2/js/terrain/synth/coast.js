// surfaceRange's per-point part (synth/surface.js): the coast distance at the point: read, noised, broken into island chains. Moved from synthesize.js as it was:
// the setup's names come in $S (once a call), the point's in and out through $Q.

import { curveOf } from './slopes.js';
import { smooth } from './util.js';

export function makeCoast($S) {
    let { arcCrust, cellCoastAmp, cellCoastF, cellCoastReach, cfg, coastCurve, coastF, coastFresh, coastKm, detailAmp, detailF, fadeA,
          fadeB, islandF, noise, offA, offB, parts, renewed, renewedNoise, simMesh, slopes, strait } = $S;
    return function coastPart($Q) {
        let { c0, c1, c2, coastR, freshR, o, t, w0, w1, w2, x, y,
              z } = $Q;
        let coast = coastR;
        if (coast === null) {
            coast = w0 * coastKm[c0] + w1 * coastKm[c1] + w2 * coastKm[c2];
            if (coastCurve > 0) coast += coastCurve * curveOf(simMesh, slopes.of(-1, coastKm), coastKm, c0, c1, c2, w0, w1, w2);
        }
        if (parts) parts.dcoastRaw[t] = coast;
        if (Math.abs(coast) < 600) coast += cfg.coastNoiseKm * renewed(x * coastF + 3.3, y * coastF + 1.1, z * coastF + 7.9, 4) * 1.5;
        if (cellCoastF.length && Math.abs(coast) < cellCoastReach) {
            let sum = 0;
            for (let o = 0; o < cellCoastF.length; o++) { const f = cellCoastF[o]; sum += cellCoastAmp[o] * renewedNoise(x * f + 41.3 + 3.1 * o, y * f + 17.9 + 1.7 * o, z * f + 29.3 + 2.9 * o); }
            // (weaker on a fresh coast — a young rift's two sides still fit, a fresh belt's shape leads — to coastFreshFloor)
            const fr = coastR !== null ? freshR : w0 * coastFresh[c0] + w1 * coastFresh[c1] + w2 * coastFresh[c2];
            coast += 1.6 * sum * smooth(cellCoastReach, 0.5 * cellCoastReach, Math.abs(coast)) * (1 - (1 - (cfg.coastFreshFloor ?? 1)) * fr);
        }
        // (the fine detail — renewing as the coast noise does — within 400 km of the coast, fading out from 250)
        if (detailF.length && Math.abs(coast) < 400) {
            let sum = 0;
            for (let o = 0; o < detailF.length; o++) {
                const f = detailF[o], u = x * f + 11.3 + 1.7 * o, v = y * f + 4.9 + 2.3 * o, w = z * f + 8.1 + 0.9 * o;
                sum += detailAmp[o] * (fadeB > 0 ? fadeA * noise.noise3D(u + offA, v + offA, w + offA) + fadeB * noise.noise3D(u + offB, v + offB, w + offB) : noise.noise3D(u + offA, v + offA, w + offA));
            }
            coast += sum * smooth(400, 250, Math.abs(coast));
        }
        // ── island arcs as chains: on arc crust, the coast lowered where the island noise is low — straits between islands ──
        if (strait > 0 && coast > -300 && coast < 400) {
            const arcS = w0 * arcCrust[c0] + w1 * arcCrust[c1] + w2 * arcCrust[c2];
            if (arcS > 0.02) {
                const isl = 0.7 * renewedNoise(x * islandF + 21.7, y * islandF + 5.3, z * islandF + 13.1) + 0.3 * renewedNoise(x * islandF * 2 + 3.9, y * islandF * 2 + 17.7, z * islandF * 2 + 9.4);
                // (the cut acts near the arc's coasts: a narrow young arc is cut right through into islands, a broad mature
                // one only has its coast indented — the interior of a Japan or a Java stays whole)
                // (a strait is shallow sea: the coast is lowered to the shelf's edge at most, never into the slope below it)
                const cut = Math.min(1, arcS) * strait * smooth(0.05, -0.45, isl) * smooth(120, 45, coast);
                coast = Math.max(coast - cut, Math.min(coast, -10));
            }
        }
        let h, platform = 0, relief = 0, stripes = 0, lipTop = 0, lipKeep = 0, lipAge = 0, ramp = 0, shieldS = 0, rimFade = 1, foldLow = 0, notchMax = 0, combOld = 0, combD = 0, grainNum = 0, grainDen = 0, lipPile = 0, lavaCover = 0, lavaBelow = 0;
        let foldCue = 0, keelCue = 0;                                   // (for the rocks: the far field's folds, a shield's grain)
        $Q.coast = coast;
        $Q.combD = combD;
        $Q.combOld = combOld;
        $Q.foldCue = foldCue;
        $Q.foldLow = foldLow;
        $Q.grainDen = grainDen;
        $Q.grainNum = grainNum;
        $Q.h = h;
        $Q.keelCue = keelCue;
        $Q.lavaBelow = lavaBelow;
        $Q.lavaCover = lavaCover;
        $Q.lipAge = lipAge;
        $Q.lipKeep = lipKeep;
        $Q.lipPile = lipPile;
        $Q.lipTop = lipTop;
        $Q.notchMax = notchMax;
        $Q.o = o;
        $Q.platform = platform;
        $Q.ramp = ramp;
        $Q.relief = relief;
        $Q.rimFade = rimFade;
        $Q.shieldS = shieldS;
        $Q.stripes = stripes;
    };
}
