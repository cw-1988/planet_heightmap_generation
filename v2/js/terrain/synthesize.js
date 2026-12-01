// Terrain synthesis, stage 1 (Phase 8a): the TECTONIC SURFACE — the planet as its tectonic history built it,
// before rivers carve it (8b). WBP Part VIIc draws ranges "higher and broader than the target, since erosion
// removes material"; this is that drawing, done from the records:
//   · the sea floor from crust age (ridges, abyssal plains, fracture-zone steps), abyssal hills along the isochrons,
//     trenches with their outer rise, oceanic plateaus;
//   · continents on an isostatic platform (thickened crust floats high, and sinks back as a quiet belt's root
//     erodes), with shelves, slopes and coastal plains by kind of margin;
//   · mountain belts laid out across their width by kind and side (profiles.js), with parallel ridges along their
//     strike (stripes.js), and volcanoes (volcanoes.js).
// In km above sea level, on a terrain mesh of any resolution (terrain-mesh.js). The fine detail belongs to the crust:
// noise is read in the frame of the plate under each point, and ridges and volcanoes are keyed to crust cells
// (anchor.js), so a range keeps its detail as its plate moves.

//
// The surface pass itself lives in synth/ (surface.js and its per-point parts); this file keeps the entry points.

import { R } from './synth/util.js';
import { FastNoise as SimplexNoise } from '../core/fast-noise.js';
import { TERRAIN, rainAtLatitude } from './terrain-config.js';
import { carveTerrain } from './carve.js';
import { preparePlan } from './synth/plan.js';
import { sampleOnto, terrainMesh } from './terrain-mesh.js';
import { surfaceRange } from './synth/surface.js';
export { preparePlan, planToData, planFromData } from './synth/plan.js';
export { surfaceRange } from './synth/surface.js';

/**
 * @param {import('../tectonics/snapshot.js').Frame} frame
 * @param {Object} simMesh      the mesh the frame lives on
 * @param {Object} tMesh        the terrain mesh (terrain-mesh.js)
 * @param {{cfg?: Object, seed?: number, sampler?: Object, parts?: boolean, carve?: boolean}} [opts]
 *        sampler: reuse sampleOnto()'s result for this (sim, terrain, seed); parts: also return the components;
 *        carve: let rivers carve it (Phase 8b) — heightKm is then the carved surface, tectonicKm the one before,
 *        drainage the drainage area (km², rain-weighted), receivers where each cell drains (−1 − s: into sea cell s)
 * @returns {{heightKm: Float32Array, parts: Object|null, rec: Object, ms: Object}}
 */
export function synthesizeTerrain(frame, simMesh, tMesh, opts = {}) {
    const cfg = opts.cfg ?? TERRAIN, seed = opts.seed ?? 0;
    const ms = {}, clock = () => performance.now();
    let t0 = clock();
    const plan = preparePlan(frame, simMesh, cfg, seed, tMesh.edgeKm);
    ms.records = clock() - t0; t0 = clock();
    const S = opts.sampler ?? sampleOnto(simMesh, tMesh, cfg, seed);
    ms.sample = clock() - t0; t0 = clock();
    const n = tMesh.numCells, heightKm = new Float32Array(n);
    const parts = opts.parts ? surfaceParts(n) : null;
    const carveIn = opts.carve ? carveInputs(n) : null;
    surfaceRange(plan, cfg, seed, tMesh.edgeKm, tMesh.xyz, S.cells, S.weights, 0, n, heightKm, parts, carveIn);
    ms.surface = clock() - t0;
    const out = { heightKm, parts, rec: plan.rec, sampler: S, ms, kernels: plan.Ks[0].count + plan.Ks[1].count, volcanoes: plan.V.count };
    if (!opts.carve) return out;
    t0 = clock();
    const C = carveTerrain(carveLadder(simMesh, tMesh, terrainMesh), { ...carveIn, z: heightKm }, carveSettings(cfg), settleFields(frame, simMesh, tMesh, cfg, seed));
    ms.carve = clock() - t0;
    return { ...out, heightKm: C.z, tectonicKm: heightKm, drainage: C.area, receivers: C.recv };
}

/** Per-terrain-cell arrays of the surface's components (platform — flood basalt included —, belt relief, ridges, cones, the flood basalt alone). */
export function surfaceParts(n) {
    return { platform: new Float32Array(n), relief: new Float32Array(n), stripes: new Float32Array(n), cones: new Float32Array(n), lip: new Float32Array(n), dcoast: new Float32Array(n), dshelf: new Float32Array(n), dplain: new Float32Array(n), dcoastRaw: new Float32Array(n) };
}

/** Per-terrain-cell arrays the surface pass fills for the carving (u, k, rain, micro, slope, inc; carve.js) — and kAlt,
 *  the erodibility at a second strength, when `cfg.carveAlt` asks for it (surfaceRange). */
export function carveInputs(n, cfg = null) {
    const c = { u: new Float32Array(n), k: new Float32Array(n), rain: new Float32Array(n), micro: new Float32Array(n), slope: new Float32Array(n), inc: new Float32Array(n), hold: new Float32Array(n),
        lip: new Float32Array(n), lipBase: new Float32Array(n), lipTop: new Float32Array(n), lipAge: new Float32Array(n), lipNoise: new Float32Array(n) };
    if (cfg?.carveAlt) c.kAlt = new Float32Array(n);
    return c;
}

/**
 * The carving's inputs for ground with no history — an imported heightmap, finished as a Frame's surface is
 * (plans/SHARED_CORE_PLAN.md U4): what surfaceRange gives a place outside every belt, shield and lava field — the
 * background uplift, the base erodibility, the rain by latitude, the hill slope and the micro-relief by the same noise.
 * `xyz`: the mesh's positions (z-up), n of them; `cfg`: the terrain config (finish.js surfaceConfig's, for the finish).
 */
export function plainCarveInputs(xyz, n, cfg, seed) {
    const carve = carveInputs(n), noise = new SimplexNoise(seed * 31 + 9), slopeF = R / 300, microF = R / cfg.carveMicroScaleKm;
    for (let i = 0; i < n; i++) {
        const x = xyz[3 * i], y = xyz[3 * i + 1], z = xyz[3 * i + 2];
        carve.u[i] = cfg.carveBgUplift;
        carve.k[i] = cfg.carveK;
        carve.rain[i] = rainAtLatitude(Math.asin(Math.max(-1, Math.min(1, z))) * 180 / Math.PI, cfg) / cfg.rainRefMm;
        carve.slope[i] = cfg.carveHillSlope * (1 + cfg.carveHillNoise * noise.fbm(x * slopeF + 4.4, y * slopeF + 8.2, z * slopeF + 1.6, 2, 0.5) * 1.6);
        carve.micro[i] = cfg.carveMicroKm * noise.fbm(x * microF + 7.3, y * microF + 2.9, z * microF + 5.1, 3, 0.5) * 1.6;
    }
    return carve;
}

/**
 * The surface the big rivers are settled on (terrain-config carveSettleCells): on a terrain mesh finer than that, the
 * carving's level of that many cells is given the surface synthesized there — exactly what that terrain detail itself
 * would carve — rather than the finer surface averaged onto it (which differs with the detail: a crest sampled or
 * missed, ridges drawn or faded), so the big rivers run the same ways at every terrain detail. null: nothing to give.
 */
export function settleFields(frame, simMesh, tMesh, cfg, seed) {
    const cells = cfg.carveSettleCells ?? 0;
    if (!(cells > 0) || !(tMesh.numCells > 1.5 * cells) || !(cells > 1.5 * simMesh.numCells)) return null;
    const m = terrainMesh(cells), n = m.numCells, S = sampleOnto(simMesh, m, cfg, seed), plan = preparePlan(frame, simMesh, cfg, seed, m.edgeKm);
    const z = new Float32Array(n), f = carveInputs(n);
    surfaceRange(plan, cfg, seed, m.edgeKm, m.xyz, S.cells, S.weights, 0, n, z, null, f);
    return new Map([[n, { ...f, z }]]);
}

/**
 * The meshes the carving climbs, coarse to fine, a factor 4 apart: the sim mesh, then the terrain meshes between it and
 * the one carved (made by `meshOf(numCells)`), then that one.
 */
export function carveLadder(simMesh, tMesh, meshOf) {
    return [simMesh, ...ladderCells(simMesh.numCells, tMesh.numCells).map(meshOf), tMesh];
}

/** The terrain meshes' sizes between a sim mesh of `simCells` and a terrain mesh of `cells` on the carving's ladder. */
export const ladderCells = (simCells, cells) => [160000, 640000, 2500000].filter(c => c < cells * 0.9 && c > simCells * 1.5);

/** The carving's settings (the same on every mesh: carve.js scales the valleys to each mesh's cells). */
export function carveSettings(cfg) {
    return { timeMyr: cfg.carveTimeMyr, m: cfg.carveM, rounds: cfg.carveRounds, valleyKm: cfg.carveValleyKm, valleySides: cfg.carveValleySides ?? 0, activeHold: cfg.carveActiveHold, lipStepKm: cfg.lipStepKm, lipRiser: cfg.lipRiser,
        lipEdgeRetreat: cfg.lipEdgeRetreatKmPerMyr ?? 0, lipValleyRate: cfg.lipValleyKmPerMyr ?? 0, lipValleyAreaKm2: cfg.lipValleyAreaKm2 ?? 3000, lipWallKm: cfg.lipWallKm ?? 6, lipWallNoise: cfg.lipWallNoise ?? 0, lipStairShare: cfg.lipStairShare ?? 1, lipIncisionMyr: cfg.lipIncisionMyr ?? 0,
        lipEscarpDropKm: cfg.lipEscarpDropKm ?? null, lipValleyCutAreaKm2: cfg.lipValleyCutAreaKm2 ?? null, lipMesaMinKm2: cfg.lipMesaMinKm2 ?? 0,
        drownKm: cfg.drownKm ?? 0, drownDepthKm: cfg.drownDepthKm ?? 0, drownAreaKm2: cfg.drownAreaKm2, drownReliefKm: cfg.drownReliefKm, drownWiden: cfg.drownWiden ?? 0,
        riaKm: cfg.riaKm ?? cfg.drownKm ?? 0, riaDepthKm: cfg.riaDepthKm ?? cfg.drownDepthKm ?? 0, drownColdLat: cfg.drownColdLat,
        canyonKm: cfg.canyonKm ?? 0, canyonDepthKm: cfg.canyonDepthKm ?? 0, canyonAreaKm2: cfg.canyonAreaKm2 };
}


/** Share of the planet above `seaLevelKm`, and land heights at the given quantiles (km). */
export function hypsometry(heightKm, seaLevelKm = 0, quantiles = [0.1, 0.25, 0.5, 0.75, 0.9, 0.99]) {
    let n = 0, below400 = 0;
    for (let i = 0; i < heightKm.length; i++) if (heightKm[i] > seaLevelKm) n++;
    const landH = new Float64Array(n);
    for (let i = 0, j = 0; i < heightKm.length; i++) if (heightKm[i] > seaLevelKm) { const v = heightKm[i] - seaLevelKm; landH[j++] = v; if (v < 0.4) below400++; }
    // each quantile is one order statistic of the land heights: selected in place, lowest rank first (each selection
    // leaves everything below its rank to its left), rather than sorting all the land — the same values, in linear time
    const rank = p => Math.min(n - 1, Math.floor(p * n)), byRank = quantiles.map((p, i) => i).sort((a, b) => rank(quantiles[a]) - rank(quantiles[b]));
    const q = new Array(quantiles.length).fill(0);
    for (let s = 0, lo = 0; n && s < byRank.length; s++) { const k = rank(quantiles[byRank[s]]); selectKth(landH, lo, n - 1, k); q[byRank[s]] = landH[k]; lo = k; }
    return { landShare: n / heightKm.length, quantiles, landKm: q, below400: n ? below400 / n : 0 };
}

/** Reorder a[lo..hi] so that a[k] holds the value it would hold sorted, none greater before it, none smaller after (Wirth's selection, median-of-three pivot). */
function selectKth(a, lo, hi, k) {
    while (lo < hi) {
        const l = a[lo], m = a[(lo + hi) >> 1], h = a[hi];
        const x = l < m ? (m < h ? m : l < h ? h : l) : (l < h ? l : m < h ? h : m);
        let i = lo, j = hi;
        do {
            while (a[i] < x) i++;
            while (x < a[j]) j--;
            if (i <= j) { const t = a[i]; a[i] = a[j]; a[j] = t; i++; j--; }
        } while (i <= j);
        if (j < k) lo = i;
        if (k < i) hi = j;
    }
}
