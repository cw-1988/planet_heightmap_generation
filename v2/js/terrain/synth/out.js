// surfaceRange's per-point part (synth/surface.js): the outputs: the cones, the heights, the records, the cues, the carving inputs and parts. Moved from synthesize.js as it was:
// the setup's names come in $S (once a call), the point's in and out through $Q.

import { coneAt } from '../volcanoes.js';
import { rainAtLatitude } from '../terrain-config.js';
import { smooth } from './util.js';

export function makeOut($S) {
    let { V, beltKind, carve, cfg, craton, cue, from, heightKm, land, lipFeather, lipNoiseF, microF,
          noise, noisy, parts, quietMyr, recCell, riverIncKm, slopeF } = $S;
    return function outPart($Q) {
        let { c0, c1, c2, cn, coast, combOld, foldCue, grainDen, grainNum, h, i, keelCue,
              lavaBelow, lavaCover, lipAge, lipKeep, lipTop, notchMax, platform, px, py, pz, ramp, relief,
              shieldS, stripes, t, w0, w1, w2, x, y, z } = $Q;
        const cone = coneAt(V, cn, px, py, pz, h);
        heightKm[t] = h + cone;
        if (recCell) {
            // the world cell whose record this point shows (for the geology: geology/rocks.js) — the land corner with the
            // largest noisy share, as the platform interfingers; with no land corner, the heaviest
            const n0 = land[c0] ? noisy(c0, w0) : 0, n1 = land[c1] ? noisy(c1, w1) : 0, n2 = land[c2] ? noisy(c2, w2) : 0;
            recCell[t - from] = n0 + n1 + n2 > 0 ? (n0 >= n1 && n0 >= n2 ? c0 : n1 >= n2 ? c1 : c2) : (w0 >= w1 && w0 >= w2 ? c0 : w1 >= w2 ? c1 : c2);
        }
        if (cue) {
            // the structure here the rocks follow: an old belt's band (the carving's hardness below: its ridges hard), the
            // far field's folds, a shield's grain
            const j = 3 * (t - from);
            cue[j] = combOld > 0 && grainDen > 0 ? Math.round(127 * combOld * Math.max(-1, Math.min(1, grainNum / grainDen))) : 0;
            cue[j + 1] = Math.round(127 * foldCue);
            cue[j + 2] = keelCue;
        }
        if (carve) {
            // the carving's inputs here: rock uplift (active belts rise, by their relief, fading once quiet), how easily
            // it erodes (shields and ridge crests are hard), the rain its drainage brings, the hillslope gradient, and the
            // crust's own micro-relief (read in the plate's frame: it rides with the crust) that steers small rivers
            const i = t - from;
            let quiet = 0, shield = 0;
            for (let j = 0; j < 3; j++) { const c = j === 0 ? c0 : j === 1 ? c1 : c2, w = j === 0 ? w0 : j === 1 ? w1 : w2; quiet += w * (beltKind[c] ? quietMyr[c] : 1e4); shield += w * craton[c]; }
            if (coast >= 0) shield = shieldS;              // (the shield's share by its edge line: terrain/cratons.js)
            const belt = coast >= 0 ? Math.max(0, relief) : 0;
            const active = Math.exp(-quiet / cfg.carveActiveMyr);
            carve.u[i] = cfg.carveBgUplift + cfg.carveUpliftPerKm * belt * active;
            carve.hold[i] = coast >= 0 ? active : 0;          // (how active the belt here is: its rivers cut less)
            const crestShare = Math.min(1, Math.max(0, stripes / 0.3)), kShield = 1 - cfg.carveCratonHardness * shield;
            carve.k[i] = cfg.carveK * kShield * (1 - cfg.carveCrestHardness * crestShare);
            // (and, asked for — `kAlt` with cfg.carveAlt {carveK, carveCrestHardness} — the same at another erosion strength:
            // Generate's surface drawn once, carved now and finished later; plans/SHARED_CORE_PLAN.md U1)
            if (carve.kAlt) carve.kAlt[i] = cfg.carveAlt.carveK * kShield * (1 - cfg.carveAlt.carveCrestHardness * crestShare);
            if (notchMax > 0) { carve.k[i] *= 1 + cfg.ridgeBreakSoft * notchMax; if (carve.kAlt) carve.kAlt[i] *= 1 + cfg.ridgeBreakSoft * notchMax; }   // (a ridge's break gives: a river through it deepens it)
            // (an old belt's rock banded with its ridges: hard on them, soft in the troughs between — trellis drainage)
            // (linear in the band, so a belt's rock erodes as fast as before on the whole: only where differs)
            if (combOld > 0 && grainDen > 0) { const g = 1 - cfg.oldGrainHardness * combOld * Math.max(-1, Math.min(1, grainNum / grainDen)); carve.k[i] *= g; if (carve.kAlt) carve.kAlt[i] *= g; }
            carve.rain[i] = rainAtLatitude(Math.asin(Math.max(-1, Math.min(1, pz))) * 180 / Math.PI, cfg) / cfg.rainRefMm;
            carve.slope[i] = cfg.carveHillSlope * (1 + cfg.carveHillRelief * belt) * (1 + cfg.carveHillNoise * noise.fbm(x * slopeF + 4.4, y * slopeF + 8.2, z * slopeF + 1.6, 2, 0.5) * 1.6);
            // flood basalt: a hard cap — cliffed canyon walls, slower rivers; and the stair it is cut into (carve.js)
            // (levelled: the lava where it lies on top, as thick as it stands above the ground under it)
            const lavaKm = lipFeather > 0 ? (lavaCover > 0 ? Math.max(0, heightKm[t] - cone - lavaBelow) : 0) : lipKeep * ramp;
            const basalt = coast >= 0 ? (lipFeather > 0 ? smooth(0, 0.05, lavaKm) * lavaCover : smooth(0, 0.05, lipTop * ramp)) : 0;
            carve.lip[i] = basalt; carve.lipTop[i] = lipFeather > 0 ? lavaKm : lipTop * ramp; carve.lipBase[i] = heightKm[t] - lavaKm;
            carve.lipAge[i] = basalt > 0 ? lipAge : 0;
            carve.lipNoise[i] = basalt > 0 ? 1.6 * noise.fbm(x * lipNoiseF + 2.9, y * lipNoiseF + 1.3, z * lipNoiseF + 6.1, 3, 0.5) : 0;
            // (young lava has hardly been cut: its rivers' wave starts slow — erodibility from lipYoungFloor of its share
            // to all of it over lipYoungMyr of wear — so a fresh province is a plain cut only by its big rivers' canyons)
            if (basalt > 0) {
                carve.slope[i] *= 1 + cfg.lipCliff * basalt; carve.k[i] *= 1 - cfg.lipHardness * basalt;
                if (carve.kAlt) carve.kAlt[i] *= 1 - cfg.lipHardness * basalt;
                if (cfg.lipYoungMyr > 0) { const fresh = 1 - basalt * (1 - cfg.lipYoungFloor) * (1 - Math.min(1, lipAge / cfg.lipYoungMyr)); carve.k[i] *= fresh; if (carve.kAlt) carve.kAlt[i] *= fresh; }
            }
            carve.micro[i] = cfg.carveMicroKm * noise.fbm(x * microF + 7.3, y * microF + 2.9, z * microF + 5.1, 3, 0.5) * 1.6;
            // how deep the history's rivers cut here (8b-2), over the land corners
            const l0 = land[c0] ? w0 : 0, l1 = land[c1] ? w1 : 0, l2 = land[c2] ? w2 : 0, lw2 = l0 + l1 + l2;
            carve.inc[i] = coast >= 0 && lw2 > 0 ? (l0 * riverIncKm[c0] + l1 * riverIncKm[c1] + l2 * riverIncKm[c2]) / lw2 : 0;
        }
        if (parts) { parts.platform[t] = coast >= 0 ? platform : h; parts.relief[t] = relief; parts.stripes[t] = stripes; parts.cones[t] = cone; parts.lip[t] = lipFeather > 0 ? (lavaCover > 0 ? Math.max(0, h - lavaBelow) : 0) : lipKeep * ramp; }   // (levelled: the lava as thick as it stands)
    };
}
