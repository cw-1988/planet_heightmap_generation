// The surface pass's plan (synthesize.js re-exports it): everything per frame it reads, built once.

import { CrustType } from '../../tectonics/model/crust.js';
import { beltAt, buildStripeKernels } from '../stripes.js';
import { broadProfile } from '../profiles.js';
import { buildAnchor } from '../anchor.js';
import { buildVolcanoes, volcanoNoise } from '../volcanoes.js';
import { deriveRecords, kindSide, kindType } from '../records.js';
import { lipPieces } from '../lips.js';
import { smooth } from './util.js';


/**
 * Everything per frame that the surface pass reads — the records, each belt layer's ridge kernels (with their
 * resolution fade for a terrain mesh of `edgeKm` spacing) and the volcanoes. Small (sim-mesh sized): on the pool, one
 * worker builds it from the frame and hands it to the others (planToData).
 */
export const BLEND = 11;
export function preparePlan(frame, simMesh, cfg, seed, edgeKm) {
    const A = buildAnchor(frame, simMesh), rec = deriveRecords(frame, simMesh, cfg, seed, A);
    // The current belt's envelope (the evolved uplift) and its thickened crust (the isostatic part of the platform) as each
    // sim cell samples them, and how high each stands against its profile there — the broad profile, and the thickening's
    // (1 − u²) across the belt (tectonics/step/orogeny.js): the terrain takes their SHAPES from the profiles at the point
    // (the smooth across-belt coordinate) and their heights from these ratios blended over the belt's kernels
    // (surfaceRange: envelopeCarry) — moving each by its height × (the profile at the point − the profile as the cells
    // sampled it): nothing counted twice, and where the cells sampled the profile well, nothing changes. Only cells that
    // clearly fit a profile give a ratio, capped at a belt's own height (a cell at a belt's edge holding an older belt's
    // uplift is not a tall belt) and at the most thickened crust's lift; a shield never thickens.
    {
        const L0 = rec.belts[0], n = simMesh.numCells;
        const envRatio = new Float32Array(n).fill(-1), envShape = new Float32Array(n), rootRatio = new Float32Array(n).fill(-1), rootShape = new Float32Array(n);
        for (let w = 0; w < n; w++) {
            const k = L0.kind[w];
            if (!k || !rec.land[w]) continue;
            // (the belt's own height: what the history builds its uplift toward — tectonics/step/heights.js beltReliefKm)
            const type = kindType(k), side = kindSide(k), p = broadProfile(type, side, L0.dKm[w], L0.reach[w]);
            const own = cfg.reliefKm[type] * (cfg.youngShare + (1 - cfg.youngShare) * Math.min(1, L0.reach[w] / cfg.fullReachKm[type]));
            envShape[w] = p;
            if (p > 0.25) envRatio[w] = Math.min(own, Math.max(0, rec.upliftKm[w] / p));
            if (frame.type[w] === CrustType.CRATON) continue;          // (a shield never thickens)
            const u = L0.dKm[w] / Math.max(40, L0.reach[w]), t = 1 - u * u;
            rootShape[w] = Math.max(0, t) * (1 - smooth(0.85, 1.05, u));
            if (t > 0.3) {
                const root = frame.rootKm[w] * (frame.type[w] === CrustType.ARC ? 0.25 : 1), iso = cfg.isoMaxKm * (1 - Math.exp(-root / cfg.isoScaleKm));
                rootRatio[w] = Math.min(cfg.isoMaxKm, iso / t);
            }
        }
        Object.assign(L0, { envRatio, rootRatio });
        rec.envShape = envShape; rec.rootShape = rootShape;
    }
    // where the crust each world cell shows lies this frame (a moved plate's raster cell, turned into the world): the cells'
    // blends below are read there, so they ride with the crust as the records do (Phase 9) — read at the world cells'
    // own centres, a moving plate's ranges changed width and height at the scale of its cells as it went
    const crustPos = new Float32Array(3 * simMesh.numCells);
    {
        const { xyz } = simMesh, m = A.mats;
        for (let w = 0; w < simMesh.numCells; w++) {
            const o = A.owner[w];
            if (o < 0 || !A.moved[o]) { crustPos[3 * w] = xyz[3 * w]; crustPos[3 * w + 1] = xyz[3 * w + 1]; crustPos[3 * w + 2] = xyz[3 * w + 2]; continue; }
            const r = A.cell[w], b = 9 * o, x = xyz[3 * r], y = xyz[3 * r + 1], z = xyz[3 * r + 2];
            crustPos[3 * w] = m[b] * x + m[b + 1] * y + m[b + 2] * z; crustPos[3 * w + 1] = m[b + 3] * x + m[b + 4] * y + m[b + 5] * z; crustPos[3 * w + 2] = m[b + 6] * x + m[b + 7] * y + m[b + 8] * z;
        }
    }
    const timeMyr = frame.time ?? 0, Ks = rec.belts.map((layer, i) => buildStripeKernels(layer, simMesh, cfg, seed + 7919 * i, A, timeMyr));
    // each belt cell's blend of its kind's kernels (stripes.js beltAt): its width, crest height and quiet time, its across
    // direction, how high its envelope and thickened crust stand — once per cell, read over the triangles by the terrain.
    // Interleaved, BLEND values a cell: [W, A, Q, cover, ax, ay, az, envelope weight, × its height, root weight, × its height]
    {
        const L0 = rec.belts[0], K = Ks[0], n = simMesh.numCells, xyz = crustPos, out = new Array(11).fill(0), B = new Float32Array(BLEND * n);
        if (K.count) for (let w = 0; w < n; w++) {
            if (!L0.kind[w]) continue;
            beltAt(K, w, xyz[3 * w], xyz[3 * w + 1], xyz[3 * w + 2], L0.kind[w], out);
            const o = BLEND * w;
            for (let i = 0; i < 7; i++) B[o + i] = out[i];
            B[o + 7] = out[7]; B[o + 8] = out[7] * out[8]; B[o + 9] = out[9]; B[o + 10] = out[9] * out[10];
        }
        L0.blend = B;
    }
    // each kernel's resolution fade (main and fine set) depends only on its wavelength and this mesh: computed once
    for (const K of Ks) {
        K.fade1 = Float64Array.from(K.wave, lam => smooth(cfg.minWavesPerCell, cfg.fullWavesPerCell, lam / edgeKm));
        K.fade2 = Float64Array.from(K.wave, lam => (cfg.stripeFineShare > 0 ? smooth(cfg.minWavesPerCell, cfg.fullWavesPerCell, lam / cfg.stripeFineRatio / edgeKm) : 0));
    }
    return { rec, Ks, A, V: buildVolcanoes(frame, rec, simMesh, cfg, seed, A, edgeKm), L: lipPieces(frame, simMesh, A), mesh: simMesh, timeMyr };
}

/**
 * A plan as plain data — no mesh, no noise objects — to send to another worker (terrain-pool.js: one worker builds each
 * frame's plan, the others receive it); planFromData(data, simMesh, seed) there gives back the same plan, bit for bit.
 */
export function planToData(plan) {
    const { mesh, carry, V: { noise, ...V }, ...rest } = plan;
    return { ...rest, V };
}
export function planFromData(data, simMesh, seed) {
    return { ...data, V: { ...data.V, noise: volcanoNoise(seed) }, mesh: simMesh };
}
