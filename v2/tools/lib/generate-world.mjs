// A Generate world built headless, as the page builds it (js/planet-worker.js, then the finish worker and its picture):
// the finished moment `fin` the page's layers read ({ raster, climate, rivers }). Lifted from bench-generate-memory.mjs,
// without its memory sampler. Kept in builds/history/ by seed, Detail and picture width, so a second run reads it back.
//
//   const fin = await generateWorld({ seed: 2, cells: 160000 });

import Delaunator from 'delaunator';
import fs from 'node:fs';
import v8 from 'node:v8';
import path from 'node:path';
import { setDelaunator, buildSphere } from '../../../js/sphere-mesh.js';
import { makeRng } from '../../../js/rng.js';
import { generateCoarsePlates } from '../../../js/coarse-plates.js';
import { applyPlatePhysics } from '../../../js/plate-physics.js';
import { piecesOn, regionsOf, regionLandOf } from '../../../js/detail-ladder.js';
import { buildPresentPlates } from '../../js/present/plates.js';
import { presentLayout, presentSimMesh } from '../../js/present/layout.js';
import { presentWorld, presentTerrainMesh, presentTerrainOverrides } from '../../js/present/world.js';
import { finishFrame } from '../../js/present/layers.js';
import { finishConfigOf, finishOverrides } from '../../js/present/knobs.js';
import { TerrainPool } from '../../js/terrain/terrain-pool.js';
import { finishPlanet, finishRaster } from '../../js/finish/finish.js';
import { FINISH } from '../../js/finish/finish-config.js';
import { terrainConfig } from '../../js/terrain/terrain-config.js';
import { meshFromArrays } from '../../js/core/sim-mesh.js';
import { driverWidth } from '../../js/finish/finish-drivers.js';

setDelaunator(Delaunator);
const KNOBS = { nMag: 0.4, terrainWarp: 0.75, smoothing: 0.1, hydraulicErosion: 0.5, thermalErosion: 0.1, ridgeSharpening: 0.5, glacialErosion: 0.5 };
const DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '../../../builds/history');

/** The page's picture width for a Detail (js/main.js finishWidth). */
export const pictureWidth = N => Math.min(8192, Math.max(2048, 2 ** Math.round(Math.log2(4 * Math.sqrt(N)))));

/** A planet code's sliders (js/planet-code.js decodePlanetCode) as generateWorld's options: the page's world from that code
 *  (its edits, drawn shapes and strokes left out). */
export function codeOptions(c) {
    return { seed: c.seed, cells: c.N, plates: c.P, jitter: c.jitter, numContinents: c.numContinents, continentSizeVariety: c.continentSizeVariety,
        landCoverage: c.landCoverage, knobs: { nMag: c.roughness, terrainWarp: c.terrainWarp, smoothing: c.smoothing, hydraulicErosion: c.hydraulicErosion,
            thermalErosion: c.thermalErosion, ridgeSharpening: c.ridgeSharpening, glacialErosion: c.glacialErosion } };
}

export async function generateWorld({ seed = 2, cells = 160000, width = 0, plates = 80, jitter = 0.75, numContinents = 4, continentSizeVariety = 0.35,
    landCoverage = 0.3, knobs = KNOBS, log = () => {}, fresh = false } = {}) {
    // (the sliders other than seed and Detail in the file's name only when they aren't the old defaults, so kept worlds still read)
    const odd = jitter !== 0.75 || numContinents !== 4 || continentSizeVariety !== 0.35 || landCoverage !== 0.3 || plates !== 80 || JSON.stringify(knobs) !== JSON.stringify(KNOBS);
    const tag = odd ? `-${[plates, jitter, numContinents, continentSizeVariety, landCoverage, ...Object.values(knobs)].join('_')}` : '';
    const W = width || pictureWidth(cells), file = path.join(DIR, `world-${seed}-${cells}-${W}${tag}.bin`);
    if (!fresh && fs.existsSync(file)) { log(`world read from ${file}`); return v8.deserialize(fs.readFileSync(file)); }
    const KN = knobs;
    const t0 = performance.now(), P = plates;
    const pool = await TerrainPool.create(presentSimMesh());
    const g = generateCoarsePlates(seed, P, numContinents, continentSizeVariety, landCoverage), coarse = { coarseMesh: g.coarseMesh, coarse_xyz: g.coarse_xyz, coarse_r_plate: g.coarse_r_plate, coarsePlateSeeds: g.coarsePlateSeeds };
    const built = buildSphere(cells, jitter, makeRng(seed));
    const { mesh, r_xyz, r_plate } = piecesOn(cells, built, seed, coarse, P);
    const plateIsOcean = new Set(g.coarsePlateIsOcean), pieceVec = JSON.parse(JSON.stringify(g.coarsePlateVec));
    applyPlatePhysics(pieceVec, g.coarsePlateSeeds, plateIsOcean, g.coarse_r_plate, g.coarseMesh, g.coarse_xyz, seed);
    const L = presentLayout({ seed, P, coarse: g, pieceOcean: plateIsOcean, pieceVec }), pl = buildPresentPlates(L);
    const { regionCell, regionPlate } = regionsOf(L, pl, mesh, r_xyz, r_plate);
    const present = { L, P: pl, regionCell, regionPlate, r_plate, base: { P: pl, pieceLand: Uint8Array.from(L.pieceIds, id => (plateIsOcean.has(id) ? 0 : 1)) } };
    pool.keepOnly(presentTerrainMesh(mesh, r_xyz));
    const pieceLand = Uint8Array.from(L.pieceIds, id => (plateIsOcean.has(id) ? 0 : 1));
    present.world = await presentWorld(present, pieceLand, mesh, r_xyz, { seed, knobs: KN, regionLand: regionLandOf(r_plate, plateIsOcean), regionCell, regionPlate, finish: finishConfigOf(KN), unedited: present.base, pool });
    log(`ground in ${((performance.now() - t0) / 1000).toFixed(0)} s`);
    const tm = presentTerrainMesh(mesh, r_xyz), w = present.world, sim = L.sim, ff = finishFrame(w.frame, w.belts.record);
    const s = w.surface, surface = { heightKm: s.heightKm.slice(), recCell: s.recCell, cues: s.cues, carveIn: s.carveIn };
    pool.terminate();
    const fMesh = meshFromArrays({ numCells: tm.numCells, xyz: tm.xyz, adjOffset: tm.adjOffset, adjList: tm.adjList });
    const fSim = meshFromArrays({ numCells: sim.numCells, xyz: sim.xyz, adjOffset: sim.adjOffset, adjList: sim.adjList });
    const out = await finishPlanet({ frame: ff, simMesh: fSim, seed, cells: fMesh.numCells, pool: null, driversWidth: driverWidth(W),
        mesh: fMesh, surface: () => surface, cfg: terrainConfig(presentTerrainOverrides({ knobs: KN })), F: { ...FINISH, ...finishOverrides(KN) } });
    const raster = finishRaster(out.mesh, out.z, out.ocean, W, null, out.lake, out.lakeLevel, out.climate.cell, out.geology, out.farming, null, out.pond);
    const fin = { cells, raster, climate: { ...out.climate.page, raster: raster.climate }, rivers: out.rivers };
    log(`finished in ${((performance.now() - t0) / 1000).toFixed(0)} s; picture ${raster.w} × ${raster.h}, farming ${raster.farming.w} × ${raster.farming.h}`);
    fs.mkdirSync(DIR, { recursive: true });
    try { fs.writeFileSync(file, v8.serialize(strip(fin))); } catch (e) { log(`not kept: ${e.message}`); }
    return fin;
}
/** Functions left out (v8.serialize refuses them). */
function strip(v, seen = new Set()) {
    if (!v || typeof v !== 'object' || ArrayBuffer.isView(v) || seen.has(v)) return v;
    seen.add(v);
    if (Array.isArray(v)) return v.map(x => strip(x, seen));
    if (v instanceof Map || v instanceof Set) return v;
    const o = {};
    for (const k of Object.keys(v)) if (typeof v[k] !== 'function') o[k] = strip(v[k], seen);
    return o;
}
