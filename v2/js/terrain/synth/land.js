// surfaceRange's per-point part (synth/surface.js): the land side: the platform, the far field, flood basalts, cratons, the shelf and plain. Moved from synthesize.js as it was:
// the setup's names come in $S (once a call), the point's in and out through $Q.

import { R, smooth, softFloor } from './util.js';
import { cratonCharacter } from '../cratons.js';
import { curvedRead } from './slopes.js';
import { dykeAt } from '../lips.js';

export function makeLand($S) {
    let { A, CR, L, blendF, cfg, cratF, craton, cue, fade, farC, farF, farFold,
          farGrain, farOct, farOn, floorFor, floorSoft, foldStretch, foldWanderF, grainF, grainShow, grainStretch, land, lipEdgeAmp,
          lipEdgeF, lipEdgeKm, lipFeather, lipKm, lipOutKm, lipWornKm, maturity, mountainCurve, noise, noisy, nts, p,
          parts, phaseAt, plainKm, platF, platformKm, r3, rw3, seed, shapeF, shelfKm, simMesh, slopes,
          terrane, wts } = $S;
    return function landPart($Q) {
        let { anchored, c0, c1, c2, coast, coastR, foldCue, foldLow, h, keelCue, lipAge, lipKeep,
              lipPile, lipTop, matureR, o, plainR, platform, px, py, pz, ramp, rimFade, shelfR,
              shieldS, t, w0, w1, w2, x, y, z } = $Q;
        // ── land side: the platform over the land corners (interfingering), dropping to the shelf toward the coast ──
        const e0 = noisy(c0, w0), e1 = noisy(c1, w1), e2 = noisy(c2, w2);          // (each corner's noisy share, computed once)
        const n0 = land[c0] ? e0 : 0, n1 = land[c1] ? e1 : 0, n2 = land[c2] ? e2 : 0, lw = n0 + n1 + n2;
        platform = lw > 0 ? (mountainCurve > 0 ? curvedRead(simMesh, slopes.of(-2, platformKm, true), platformKm, c0, c1, c2, n0, n1, n2, w0, w1, w2, mountainCurve)
            : (n0 * platformKm[c0] + n1 * platformKm[c1] + n2 * platformKm[c2]) / lw) : cfg.continentKm;
        // (its basins and arches drawn out along the fronts that pushed it — the grain: the broad octaves fade over to
        // the drawn-out noise as the push taken up grows, keeping the noise's spread; with no push, the noise as before.
        // A fade, not a stretch growing with the push: a stretch would slide the noise as the push grew, frame to frame)
        const ph = farOn ? phaseAt(c0, c1, c2, w0, w1, w2) : -1;
        const fg = ph >= 0 ? w0 * farGrain[c0] + w1 * farGrain[c1] + w2 * farGrain[c2] : 0;
        if (fg > 1e-3 && farOct > 0) {
            const px = x * platF + 5.1, py = y * platF + 9.2, pz = z * platF + 2.4;
            const qx = x * farF + 5.1, qy = y * farF + 9.2, qz = z * farF + ph * farC + 2.4;
            const keep = (1 - fg) / Math.hypot(1 - fg, fg), drawn = fg / Math.hypot(1 - fg, fg);
            let sum = 0, amp = 1;
            for (let o = 0; o < 4; o++, amp *= 0.5) {
                const f = 1 << o, n0 = noise.noise3D(px * f, py * f, pz * f);
                sum += amp * (o < farOct ? keep * n0 + drawn * noise.noise3D(qx * f, qy * f, qz * f) : n0);
            }
            platform += cfg.platformNoiseKm * (sum / 1.875) * 1.5;
        } else platform += cfg.platformNoiseKm * noise.fbm(x * platF + 5.1, y * platF + 9.2, z * platF + 2.4, 4, 0.5) * 1.5;
        // (and the lithosphere's folds across a recent push: farFoldKm high, farFoldWavelengthKm apart across the fronts,
        // farFoldStretch times longer along them — over a craton further apart, as the push crosses it with little loss)
        const ff = ph >= 0 ? w0 * farFold[c0] + w1 * farFold[c1] + w2 * farFold[c2] : 0;
        if (ff > 1e-3 && cfg.farFoldKm > 0) {
            const lam = cfg.farFoldWavelengthKm, amp = cfg.farFoldKm * ff * fade(lam), f = R / lam / foldStretch, before = platform;
            // (the bands wander — by up to farFoldWander of a wavelength, over ~farFoldWanderKm — so they do not ring a
            // short front like ripples round a stone)
            const wander = cfg.farFoldWander * noise.noise3D(x * foldWanderF + 3.3, y * foldWanderF + 17.1, z * foldWanderF + 5.9);
            // (a trough deepens only ground that stands well above the sea — lowland near the coast hardly sinks: what a
            // fold lowered there, a basin or a foreland beside it could take under the sea; and never below 40 m)
            const nv = noise.noise3D(x * f + 13.7, y * f + 4.2, z * f + ph / lam + wander + 8.9), fold = amp * 1.4 * nv;
            if (cue) foldCue = ff * fade(lam) * Math.max(-1, Math.min(1, 1.4 * nv));        // (for the rocks: the folds' beds)
            platform += fold > 0 ? fold : fold * smooth(0.04, 0.3, before);
            if (platform < 0.04 && platform < before) platform = Math.min(before, 0.04);
            foldLow = Math.min(0, platform - before);                         // (given back below if a basin beside takes it under)
        }
        // ── a flood basalt (lips.js): the pile as it has worn, its top lowering a little as it wears and gone once worn
        // through — thinning out across the province's edge (the distance to it, signed, read over the corners; the line
        // wandering as flow lobes do) instead of standing there as a wall — and not added to the ground: it is laid on
        // as a level surface below (the lavas fill the land's lows and bury its texture), and the carving cuts it up
        // (carve.js stripBasalt: its escarpment retreating where its edge stands above lower ground, its rivers'
        // canyons widening into valleys — flat-topped mesas left on the divides) ──
        if (lipFeather > 0) {
            const a0 = lipKm[c0] > 0 ? n0 : 0, a1 = lipKm[c1] > 0 ? n1 : 0, a2 = lipKm[c2] > 0 ? n2 : 0, aw = a0 + a1 + a2;
            lipTop = aw > 0 ? (a0 * lipKm[c0] + a1 * lipKm[c1] + a2 * lipKm[c2]) / aw : 0;
        } else lipTop = lw > 0 ? (n0 * lipKm[c0] + n1 * lipKm[c1] + n2 * lipKm[c2]) / lw : 0;
        if (lipTop > 0.002) {
            let feather = 1;
            if (lipFeather > 0) {
                const inside = (n0 * (lipEdgeKm[c0] - lipOutKm[c0]) + n1 * (lipEdgeKm[c1] - lipOutKm[c1]) + n2 * (lipEdgeKm[c2] - lipOutKm[c2])) / lw
                    + lipEdgeAmp * 1.6 * noise.fbm(x * lipEdgeF + 4.7, y * lipEdgeF + 9.3, z * lipEdgeF + 1.9, 3, 0.5);
                feather = smooth(0, lipFeather, inside);
            }
            lipPile = lipTop * feather;
            const worn = (n0 * lipWornKm[c0] + n1 * lipWornKm[c1] + n2 * lipWornKm[c2]) / lw, p = worn / Math.max(0.15, lipTop);
            lipKeep = lipPile * (1 - cfg.lipWearFloor * Math.min(1, p)) * (1 - smooth(1, 1.5, p));
            lipAge = worn / cfg.lipWearKmPerMyr;           // (Myr of wear at the reference rate: its age, × its climate's erosion)
            if (!(lipFeather > 0)) platform += lipKeep;       // (as before: a slab on the ground)
        }
        // ── a craton (terrain/cratons.js): its edge a line — the signed distance to it, on the plate's own raster where
        // the point was read there, moved in and out by noise — not the sim cells' staircase; a range pressed against it
        // fading across its rim; a foreland bent into it by the range's weight; its character and grain ──
        // (on the raster where all three corners carry the plate's crust there — a corner it does not cover is NaN,
        // and the point then reads the world cells, as the coast does)
        const CRr = anchored ? CR.rasters.get(o) : null, dr = CRr?.depth;
        const CRo = dr && dr[r3[0]] === dr[r3[0]] && dr[r3[1]] === dr[r3[1]] && dr[r3[2]] === dr[r3[2]] ? CRr : null;
        const cDepth = CRo ? rw3[0] * CRo.depth[r3[0]] + rw3[1] * CRo.depth[r3[1]] + rw3[2] * CRo.depth[r3[2]]
            : anchored && !CRr ? -2000 : w0 * CR.depthW[c0] + w1 * CR.depthW[c1] + w2 * CR.depthW[c2];
        // (the corners' own share of craton; and whether the craton can matter here at all: more than 200 km outside
        // its edge, with no craton corner, the edge noise (|fbm| < 1: ≤ 105 km) cannot bring the line within the blend —
        // every term below is exactly 0)
        const cells = lw > 0 ? (n0 * craton[c0] + n1 * craton[c1] + n2 * craton[c2]) / lw : 0;
        if (cDepth > -200 || cells > 0) {
            const cLoad = CRo ? rw3[0] * CRo.load[r3[0]] + rw3[1] * CRo.load[r3[1]] + rw3[2] * CRo.load[r3[2]] : w0 * CR.loadW[c0] + w1 * CR.loadW[c1] + w2 * CR.loadW[c2];
            const cPatch = CRo ? Math.max(CRo.patch[r3[0]], CRo.patch[r3[1]], CRo.patch[r3[2]]) : Math.max(CR.patchW[c0], CR.patchW[c1], CR.patchW[c2]);
            const crN = cDepth + cfg.cratonEdgeNoiseKm * noise.fbm(x * cratF + 9.1, y * cratF + 3.7, z * cratF + 5.3, 3, 0.5) * 1.5;
            const whole = smooth(0.5 * cfg.cratonScrapKm, 1.5 * cfg.cratonScrapKm, cPatch);      // (a scrap reads as its surroundings)
            const before = platform;
            shieldS = smooth(-cfg.cratonBlendKm, cfg.cratonBlendKm, crN) * whole;
            // the shield's platform over the line: the corners' own share of it replaced by the line's
            platform += (cfg.cratonKm - cfg.continentKm) * (shieldS - cells);
            rimFade = 1 - whole * smooth(cfg.cratonRimInKm, cfg.cratonRimOutKm, crN);
            // the foreland: deepest just in front of the rim's thrusts, rising to a low forebulge (a stiff plate's flexure)
            if (cLoad > 0.002) {
                const xf = (crN - cfg.forelandFromKm) / cfg.forelandAlphaKm;
                const f = xf <= 0 ? smooth(-cfg.cratonBlendKm, cfg.forelandFromKm, crN) : Math.exp(-xf) * Math.cos(xf);
                platform -= whole * cLoad * (f > 0 ? f : cfg.forebulgeGain * f);
            }
            // the shield's character (per craton: a sag basin, a swell, a flat shield) and its grain of domes and keels
            if (shieldS > 0.01) {
                let cT = c0, cW = -1;
                for (let j = 0; j < 3; j++) { const c = j === 0 ? c0 : j === 1 ? c1 : c2, wj = j === 0 ? w0 : j === 1 ? w1 : w2; if (craton[c] && wj > cW) { cW = wj; cT = c; } }
                const ch = cratonCharacter(CR, seed, terrane[cT]), k = cfg.cratonCharacter * shieldS;
                const rho = Math.min(1, Math.max(0, crN / Math.max(1, cPatch)));
                if (ch.kind !== 0) {
                    const form = smooth(0.1, 0.8, rho + 0.3 * 1.6 * noise.fbm(x * shapeF + ch.salt, y * shapeF + 2.3 * ch.salt, z * shapeF + 5.5, 3, 0.5));
                    platform += k * ch.amp * (ch.kind > 0 ? cfg.cratonSwellKm : -cfg.cratonSagKm) * form;
                } else platform += k * ch.amp * cfg.cratonFlatKm * 1.6 * noise.fbm(x * shapeF + ch.salt, y * shapeF + 4.1, z * shapeF + 2.3 * ch.salt, 3, 0.5);
                if (grainShow > 0) {
                    // drawn out along the craton's length (terrain/cratons.js: its grain), cratonGrainStretch times
                    // longer than across — greenstone belts between granite domes, as the Superior's run
                    const ax = CR.acrossW[3 * cT], ay = CR.acrossW[3 * cT + 1], az = CR.acrossW[3 * cT + 2];
                    const f = grainF / grainStretch;
                    const s = (x * ax + y * ay + z * az) * (grainStretch - 1) * f;
                    const ridge = 0.7 - 2 * Math.abs(noise.noise3D(x * f + s * ax + 3.3, y * f + s * ay + 8.8, z * f + s * az + 1.1));
                    platform += k * cfg.cratonGrainKm * grainShow * smooth(0, 150, crN) * ridge;
                    // (for the rocks: its greenstone keels on these ridges, granite-gneiss in the domes between)
                    if (cue) keelCue = 1 + Math.round(126 * Math.max(0, Math.min(1, (ridge + 1.3) / 2)));
                }
            }
            if (platform < 0.04 && before >= 0.04) platform = 0.04;            // (a sag or a foredeep is lowland, not sea)
        }
        // (the shelf and the coastal plain: with the coast, on its plate's raster where it was read there)
        const shelf = coastR !== null ? shelfR : w0 * shelfKm[c0] + w1 * shelfKm[c1] + w2 * shelfKm[c2];
        const plain = coastR !== null ? plainR : w0 * plainKm[c0] + w1 * plainKm[c1] + w2 * plainKm[c2];
        ramp = coast < shelf ? 0 : smooth(0, 1, (coast - shelf) / Math.max(1, plain));
        // (a passive margin's relief buried under its shelf and coastal plain, by its maturity: records.js)
        const buried = (coastR !== null ? matureR : w0 * maturity[c0] + w1 * maturity[c1] + w2 * maturity[c2]) * (1 - smooth(shelf, shelf + plain, coast));
        if (parts) { parts.dcoast[t] = coast; parts.dshelf[t] = shelf; parts.dplain[t] = plain; }
        h = coast < shelf ? cfg.shelfEdgeKm * (1 - coast / shelf) : platform * ramp;
        // the radiating dykes: coming out from under the lava across its edge (a signed distance — negative inside the
        // province — over the land corners), and within it only where erosion has bared them; never drowning land
        // (a low of the grain stops just above the sea)
        if (L.count && ramp > 0 && lw > 0) {
            const out = (n0 * (lipOutKm[c0] - lipEdgeKm[c0]) + n1 * (lipOutKm[c1] - lipEdgeKm[c1]) + n2 * (lipOutKm[c2] - lipEdgeKm[c2])) / lw;
            const show = ramp * smooth(-cfg.dykeInKm, cfg.dykeOutKm, out) * (lipPile > 0.002 ? 1 - lipKeep / lipPile : lipTop > 0.002 ? 1 - lipKeep / lipTop : 1);
            if (show > 0) { const dk = show * dykeAt(L, A.owner[c0], x, y, z, noise, fade, cfg); if (dk) h = dk > 0 ? h + dk : softFloor(h, h + dk, floorFor(h + dk), floorSoft); }
        }

        // ── mountain belts, in two layers: the current belt, and the one it overprinted at overprintShare. In each,
        // every belt kind among the corners counts by its (noisy) share of the weight; the position across the belt
        // is carried smoothly, so crests stay in their place ──
        wts[0] = w0; wts[1] = w1; wts[2] = w2;
        const nsum = e0 + e1 + e2;
        nts[0] = e0 / nsum; nts[1] = e1 / nsum; nts[2] = e2 / nsum;
        const jitter = cfg.edgeJitter * noise.fbm(x * blendF + 6.2, y * blendF + 1.9, z * blendF + 4.4, 3, 0.5) * 1.6;
        // (relief tapers to nothing at the edge of the continental crust: no step at the slope; on a mature passive
        // margin it lies buried under the shelf and the coastal plain)
        const atEdge = smooth(0, 40, coast) * (1 - buried);
        $Q.atEdge = atEdge;
        $Q.foldCue = foldCue;
        $Q.foldLow = foldLow;
        $Q.h = h;
        $Q.jitter = jitter;
        $Q.keelCue = keelCue;
        $Q.lipAge = lipAge;
        $Q.lipKeep = lipKeep;
        $Q.lipTop = lipTop;
        $Q.lw = lw;
        $Q.n0 = n0;
        $Q.n1 = n1;
        $Q.n2 = n2;
        $Q.o = o;
        $Q.platform = platform;
        $Q.px = px;
        $Q.py = py;
        $Q.pz = pz;
        $Q.ramp = ramp;
        $Q.rimFade = rimFade;
        $Q.shelf = shelf;
        $Q.shieldS = shieldS;
    };
}
