// surfaceRange's per-point part (synth/surface.js): the land side: the massif, the uplift, failed arms, lava plains, the hills. Moved from synthesize.js as it was:
// the setup's names come in $S (once a call), the point's in and out through $Q.

import { R, smooth, softFloor } from './util.js';
import { curvedRead } from './slopes.js';
import { lipPlumeAt } from '../lips.js';

export function makeRelief($S) {
    let { A, L, arcCrust, armKm, beltKind, bw, cfg, craton, d, envShape, fadeA, fadeB,
          floorFor, floorKm, floorSoft, hillsAmp, hillsF, lipBornMyr, lipFeather, lipKm, massA, massL, mountainCurve, noise,
          offA, offB, oldHillsStretch, plume, quietMyr, renewedNoise, rootShape, rugged, simMesh, slopes, strikeF, upliftKm } = $S;
    return function reliefPart($Q) {
        let { atEdge, c0, c1, c2, coast, combD, combOld, envCover, envHere, foldLow, h, lavaBelow,
              lavaCover, lipKeep, lw, massif, massifAmp, massifWear, n0, n1, n2, o, ramp, relief,
              rimFade, rootCover, rootHere, shelf, stripes, w0, w1, w2, x, y, z } = $Q;
        // the belts' massif: rounded, fractal relief in every direction (read in the crust's frame, renewing as the other
        // detail does), its finer octaves worn as the ridges are
        // …and the same octaves, ridged, make the crests rugged: broken, branching ridges, not a contour's line
        const rugHere = rugged > 0 && relief > 0.005;
        if (massifAmp > 0.002 || rugHere) {
            const wm = massifAmp > 0 ? massifWear / massifAmp : 0;
            let v = 0, rs = 0, rw = 0;
            for (let o = 0; o < massL.length; o++) {
                const L2 = massL[o] * massL[o], sh = massA[o] * (wm ? Math.exp(-wm / L2) : 1);
                if (sh < 1e-3 && !rugHere) continue;
                const f = R / massL[o], nv = renewedNoise(x * f + 17.9 + 3.1 * o, y * f + 6.3 + 1.9 * o, z * f + 24.1 + 0.7 * o);
                if (sh >= 1e-3) v += sh * nv;
                if (rugHere) { const r1 = 1 - Math.abs(nv); rs += massA[o] * r1 * r1; rw += massA[o]; }
            }
            if (massifAmp > 0.002) massif = massifAmp * 1.4 * v;
            // (the ridged sum's mean 0.474 and spread 0.286 for one octave: up to ± rugged of the crest, never below 0.1 of it)
            if (rugHere && rw > 0) relief *= Math.max(0.1, 1 + (combOld > 0 ? rugged * (1 - cfg.oldEven * combOld) : rugged) * (rs / rw - 0.474) / 0.286);
        }
        // (a range pressed against a craton fades across its rim, along the line — not the cells' staircase)
        if (rimFade < 1) { relief *= rimFade; stripes *= rimFade; massif *= rimFade; }
        // the evolved uplift (over the land corners, interfingering like the platform) — on top of the shelf and plain, so
        // a range or escarpment near the coast still rises from the sea
        let uplift = lw > 0 ? (mountainCurve > 0 ? curvedRead(simMesh, slopes.of(-3, upliftKm, true), upliftKm, c0, c1, c2, n0, n1, n2, w0, w1, w2, mountainCurve)
            : (n0 * upliftKm[c0] + n1 * upliftKm[c1] + n2 * upliftKm[c2]) / lw) : 0;
        // (within a belt, its part of the uplift — as the cells sampled it — replaced by the smooth one: fronts, plateau rims
        // and the far edge on the belt's own lines; older belts' uplift and basins stay as recorded)
        if (envCover > 0 && lw > 0) uplift += envHere - envCover * (n0 * envShape[c0] + n1 * envShape[c1] + n2 * envShape[c2]) / lw;
        uplift *= rimFade;
        // (and the thickened crust's lift likewise, into the ground under the belt: no lobes of it, cell by cell)
        if (rootCover > 0 && lw > 0) {
            const notShield = (n0 * (craton[c0] ? 0 : 1) + n1 * (craton[c1] ? 0 : 1) + n2 * (craton[c2] ? 0 : 1)) / lw;
            h += ramp * notShield * (rootHere - rootCover * (n0 * rootShape[c0] + n1 * rootShape[c1] + n2 * rootShape[c2]) / lw);
        }
        const along = relief !== 0 || uplift !== 0 ? atEdge * (1 + cfg.alongStrikeVar * noise.fbm(x * strikeF + 8.8, y * strikeF + 2.2, z * strikeF + 6.6, 3, 0.5) * 1.5) : 0;
        const broadKm = h + uplift * along;   // (the ground without its ridges, noise and crests: what a lava flow levels to)
        let lifted = h + uplift * along + stripes;
        // (the massif never takes land under the sea: a low of it eases into the floor above sea level)
        if (massif) lifted = massif > 0 ? lifted + massif : softFloor(lifted, lifted + massif, floorFor(lifted + massif), floorSoft);
        stripes += massif;
        const crests = relief * along;     // (lifted: the ground without the crests)
        relief = uplift * along + crests;
        h = lifted + crests;
        // a valley between crests (a fore-arc valley, a strike valley) eases into the land's floor on a continent: it does
        // not hole the land with little seas, nor lie flat at sea level (a basin of the evolved uplift itself may still
        // sink below it). Not on an arc: an ocean arc IS drowned between its islands
        if (crests < 0 && coast >= shelf && lifted > floorKm && w0 * arcCrust[c0] + w1 * arcCrust[c1] + w2 * arcCrust[c2] < 0.5) h = softFloor(lifted, h, floorFor(h), floorSoft);
        // a failed rift arm: a sagged corridor, low but still land (unless it reaches the sea as an embayment)
        const arm = w0 * armKm[c0] + w1 * armKm[c1] + w2 * armKm[c2];
        let armDrop = 0;                       // (a failed arm opens after the lavas that came with its plume: it sags them too)
        if (arm < 3 * cfg.failedArmHalfKm) { const was = h, sag = h - cfg.failedArmKm * Math.exp(-((arm / cfg.failedArmHalfKm) ** 2)); h = softFloor(h, sag, floorFor(sag), floorSoft); armDrop = was - h; }
        // (a fold's trough never takes land under the sea: where a basin beside it would, the trough gives back what it took)
        if (foldLow < 0) h = softFloor(h - foldLow * ramp, h, floorFor(h), floorSoft);
        // ── a flood basalt levels the land (the Deccan, Putorana): its lavas ponded in the lows and buried the ground's
        // texture — its surface the broad ground under it (the platform and the evolved uplift: not the hills, ridges or
        // crests a flow buries) raised by the pile, so its top is flat where the pile is whole; older ground higher than
        // that stands through it (kipukas, steptoes). The ground under it is kept for the carving, bared as it wears ──
        if (lipFeather > 0 && lipKeep > 0.002 && ramp > 0) {
            // (lavas a belt has folded and lifted since they erupted ride on its relief — draped over the range, not
            // levelling it: by how long the belt was still at work after the eruption, over lipFoldedMyr)
            let folded = 0;
            if (lipBornMyr) {
                let bw = 0, b = 0, q = 0;
                for (let j = 0; j < 3; j++) { const c = j === 0 ? c0 : j === 1 ? c1 : c2, wj = j === 0 ? n0 : j === 1 ? n1 : n2; if (lipKm[c] > 0) { bw += wj; b += wj * lipBornMyr[c]; q += wj * (beltKind[c] ? Math.min(quietMyr[c], 1e4) : 1e4); } }
                if (bw > 0) folded = smooth(0, cfg.lipFoldedMyr ?? 20, b / bw - q / bw);
            }
            const S = (folded > 0 ? folded * h + (1 - folded) * broadKm : broadKm) + lipKeep * ramp - (1 - folded) * armDrop, d = S - h, k = 0.04;
            lavaBelow = h; lavaCover = smooth(-0.02, 0.04, d);
            h = Math.max(h, S) + (Math.abs(d) < k ? (k - Math.abs(d)) ** 2 / (4 * k) : 0);   // (a smooth max: no crease at the shore of a kipuka)
        }
        // ── the plume that erupted it: a broad dome over a young province, and shield volcanoes on its lavas (lips.js) ──
        if (L.count && ramp > 0 && (cfg.lipSwellKm > 0 || cfg.lipShieldKm > 0)) {
            lipPlumeAt(L, A.owner[c0], x, y, z, cfg, plume);
            if (plume.dome > 1e-4 || plume.shield > 1e-4) { h += ramp * (plume.dome + plume.shield); if (lavaCover > 0) lavaBelow += ramp * plume.dome; }   // (the dome lifts the ground under the lava too; a shield is lava)
        }
        // ── hills down to what the mesh can show: more on high ground, none at the shore ──
        if (hillsF.length && h > 0) {
            let sum = 0;
            // (on an old belt, that share of them drawn out along its strike: read at the distance across it, as the
            // ridge noise is — each octave's hills oldHillsStretch times longer along it)
            const hc = combOld > 0 ? Math.min(1, cfg.oldComb * combOld) : 0;
            for (let o = 0; o < hillsF.length; o++) {
                const f = hillsF[o];
                let v = renewedNoise(x * f + 31.3 + 2.1 * o, y * f + 7.7 + 1.3 * o, z * f + 19.9 + 0.7 * o);
                if (hc > 0) {
                    const u = 1.5 * combD * f / R, a = 1.5 * f / oldHillsStretch, s0 = 13.7 + 2.3 * o;
                    const sn = q => noise.noise3D(x * a + 0.6 * u + q, y * a + 0.64 * u + 1.7 * q, z * a + 0.48 * u + 0.3 * q);
                    const drawn = fadeB > 0 ? fadeA * sn(s0 + offA) + fadeB * sn(s0 + offB) : sn(s0 + offA);
                    v = ((1 - hc) * v + hc * drawn) / Math.hypot(1 - hc, hc);
                }
                sum += hillsAmp[o] * v;
            }
            h += sum * (1 + ((cfg.hillsUplandGain ?? 4) - 1) * smooth(0.1, 1.5, h)) * smooth(0, 0.08, h) * (1 - lavaCover);   // (none on a lava plain)
        }
        $Q.h = h;
        $Q.lavaBelow = lavaBelow;
        $Q.lavaCover = lavaCover;
        $Q.relief = relief;
        $Q.stripes = stripes;
    };
}
