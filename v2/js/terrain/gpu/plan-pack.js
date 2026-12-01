// A frame's plan (synth/plan.js preparePlan) packed for the WGSL kernel: the records, the belt layers, each plate's coast
// raster, and the setup synth/surface.js makes once a call (the octaves down to what the terrain mesh can show, the
// noise frequencies, the renewal's fade) — the same numbers, made the same way, then handed to the shader as arrays and
// scalars (gpu/pack.js). The shader's own parts pack the rest (mesh, warp, stripes, volcanoes, lips, cratons).

import { Pack } from './pack.js';
import { packNoise } from './noise.js';
import { packMesh, packWarp } from './mesh.js';
import { packStripes } from './stripes.js';
import { packVolcanoes } from './volcanoes.js';
import { packLips } from './lips.js';
import { packCratons } from './cratons.js';
import { warpField } from '../terrain-mesh.js';
import { R, smooth } from '../synth/util.js';

/** The setup's octaves and frequencies (synth/surface.js, lines 42–140), as scalars and arrays on P. */
function packSetup(P, plan, cfg, edgeKm) {
    const fade = lam => smooth(cfg.minWavesPerCell, cfg.fullWavesPerCell, lam / edgeKm);
    const renewT = cfg.detailRenewMyr > 0 ? (plan.timeMyr ?? 0) / cfg.detailRenewMyr : 0, epoch = Math.floor(renewT);
    P.s('fadeA', Math.cos((renewT - epoch) * Math.PI / 2)); P.s('fadeB', Math.sin((renewT - epoch) * Math.PI / 2));
    P.s('offA', 57.31 * epoch); P.s('offB', 57.31 * (epoch + 1));
    P.s('edgeKm', edgeKm);
    const detailF = [], detailAmp = [];
    for (let o = 0, lam = cfg.coastDetailFromKm ?? 0; lam > 0 && o < 8; o++, lam /= 2) {
        const amp = (cfg.coastDetailKm ?? 0) * (cfg.coastDetailRoughness ?? 0.6) ** o * fade(lam);
        if (!(amp > 0.05)) break;
        detailF.push(R / lam); detailAmp.push(amp);
    }
    P.f('detailF', detailF); P.f('detailAmp', detailAmp); P.n('detail', detailF.length);
    const simEdge = plan.mesh.edgeKm, cellCoastF = [], cellCoastAmp = [];
    for (let o = 0, lam = (cfg.coastCellWaveCells ?? 0) * simEdge; lam > 0 && o < 5; o++, lam /= 2) {
        const amp = (cfg.coastCellNoise ?? 0) * simEdge * (cfg.coastDetailRoughness ?? 0.6) ** o * fade(lam);
        if (!(amp > 0.5)) break;
        cellCoastF.push(R / lam); cellCoastAmp.push(amp);
    }
    P.f('cellCoastF', cellCoastF); P.f('cellCoastAmp', cellCoastAmp); P.n('cellCoast', cellCoastF.length);
    P.s('simEdge', simEdge); P.s('cellCoastReach', 3 * simEdge);
    const hillsF = [], hillsAmp = [];
    for (let o = 0, lam = cfg.hillsFromKm ?? 0; lam > 0 && o < 8; o++, lam /= 2) {
        const amp = (cfg.hillsKm ?? 0) * (cfg.hillsRoughness ?? 0.6) ** o * fade(lam);
        if (!(amp > 0.001)) break;
        hillsF.push(R / lam); hillsAmp.push(amp);
    }
    P.f('hillsF', hillsF); P.f('hillsAmp', hillsAmp); P.n('hills', hillsF.length);
    const platF = R / 2000;
    P.s('islandF', R / Math.max(1, cfg.arcIslandKm ?? 140)); P.s('cratF', R / 600); P.s('shapeF', R / cfg.cratonShapeKm);
    P.s('grainF', R / cfg.cratonGrainScaleKm); P.s('grainShow', fade(cfg.cratonGrainScaleKm));
    P.s('coastF', R / 700); P.s('platF', platF); P.s('strikeF', R / 900); P.s('segF', R / cfg.stripeSegmentKm);
    P.s('meanderF', R / cfg.stripeMeanderAlongKm); P.s('blendF', R / cfg.blendNoiseKm); P.s('slopeF', R / 300);
    P.s('microF', R / cfg.carveMicroScaleKm); P.s('lipNoiseF', R / cfg.lipWallNoiseKm); P.s('lipEdgeF', R / (cfg.lipEdgeNoiseScaleKm ?? 120));
    const massL = [], massA = [];
    if ((cfg.massifShare ?? 0) > 0 || (cfg.massifWornShare ?? 0) > 0) {
        let norm = 0;
        for (let o = 0, a = 1; o < 7; o++, a *= cfg.massifRoughness) norm += a;
        for (let o = 0, lam = cfg.massifKm, a = 1; o < 7; o++, lam /= 2, a *= cfg.massifRoughness) { const sh = a * fade(lam) / norm; if (sh > 1e-3) { massL.push(lam); massA.push(sh); } }
    }
    P.f('massL', massL); P.f('massA', massA); P.n('mass', massL.length);
    const floorF = [], floorA = [];
    if ((cfg.landFloorRollKm ?? 0) > 0 || (cfg.landFloorDeepKm ?? 0) > 0) {
        let norm = 0;
        for (let o = 0, lam = cfg.landFloorScaleKm ?? 240, a = 1; o < 6; o++, lam /= 2, a *= cfg.landFloorRoughness ?? 0.6) {
            norm += a;
            if (a * fade(lam) > 0.02) { floorF.push(R / lam); floorA.push(a * fade(lam)); }
        }
        for (let o = 0; o < floorA.length; o++) floorA[o] /= norm;
    }
    P.f('floorF', floorF); P.f('floorA', floorA); P.n('floorN', floorF.length);
    const farK = Math.sqrt(Math.max(1, cfg.farGrainStretch ?? 1));
    P.s('foldWanderF', R / (cfg.farFoldWanderKm ?? 800)); P.s('farF', platF / farK); P.s('farC', (farK - 1 / farK) * platF / R);
    P.n('farOct', farK > 1 && plan.rec.farPhase ? Math.max(0, Math.min(4, cfg.farGrainOctaves ?? 2)) : 0);
}

/** The records the parts read per sim cell (missing ones as zeros, as the JS reads them absent). */
function packRecords(P, rec, n) {
    const z = (a) => a ?? new Float32Array(n);
    P.i('land', rec.land); P.i('beltKind', rec.kind); P.i('terrane', rec.terrane ?? new Int32Array(n));
    P.f('arc', rec.arc); P.f('arcCrust', rec.arc); P.f('craton', rec.craton);
    for (const k of ['coastKm', 'coastFresh', 'maturity', 'shelfKm', 'plainKm', 'slopeKm', 'depthKm', 'ageMyr', 'fabricKm', 'trenchKm',
        'riseKm', 'trenchDepthKm', 'platformKm', 'upliftKm', 'lipKm', 'lipWornKm', 'lipEdgeKm', 'lipOutKm', 'quietMyr', 'armKm',
        'riverIncKm', 'envShape', 'rootShape', 'farGrain', 'farFold', 'farPhase']) P.f(k, z(rec[k]));
    P.f('fractureU', rec.fractureU ?? [0]); P.n('fractureU', rec.fractureU ? 1 : 0);
    P.f('lipBornMyr', rec.lipBornMyr ?? [0]); P.n('lipBorn', rec.lipBornMyr ? 1 : 0);
}

/** The belt layers, concatenated (layer li at li·n), and layer 0's per-cell blends (BLEND a cell) when the settings read them. */
function packBelts(P, rec, cfg, n) {
    const Ls = rec.belts, kind = new Int32Array(Ls.length * n), cat = (k) => { const a = new Float32Array(Ls.length * n); Ls.forEach((L, i) => a.set(L[k], i * n)); return a; };
    Ls.forEach((L, i) => kind.set(L.kind, i * n));
    P.i('bl_kind', kind); P.f('bl_dKm', cat('dKm')); P.f('bl_reach', cat('reach')); P.f('bl_relief', cat('reliefKm')); P.f('bl_quiet', cat('quietMyr'));
    P.n('bl_layers', Ls.length);
    const useBlend = (cfg.beltCarry ?? 0) > 0 || (cfg.crestAlongVar ?? 0) > 0 || (cfg.envelopeCarry ?? 0) > 0;
    P.f('bl_blend', useBlend && Ls[0].blend ? Ls[0].blend : [0]); P.n('bl_blend', useBlend && Ls[0].blend ? 1 : 0);
}

/** Each moved plate's coast raster (rec.coastRaster): a slot per plate that has one, n cells a field. */
function packCoastRasters(P, plan, n) {
    const CRs = plan.rec.coastRaster instanceof Map ? plan.rec.coastRaster : new Map();
    let plates = plan.A.moved.length;
    for (const o of CRs.keys()) plates = Math.max(plates, o + 1);
    const keys = [...CRs.keys()].sort((a, b) => a - b), slot = new Int32Array(Math.max(1, plates)).fill(-1);
    const fields = { coast: 'coast', shelf: 'shelf', plain: 'plain', maturity: 'maturity', fresh: 'fresh' }, out = {};
    for (const k in fields) out[k] = new Float32Array(Math.max(1, keys.length * n));
    keys.forEach((o, s) => { slot[o] = s; const S = CRs.get(o); for (const k in fields) if (S[k]) out[k].set(S[k], s * n); });
    P.i('coastSlot', slot); P.n('coastPlates', plates);
    for (const k in fields) P.f(`rc_${k}`, out[k]);
}

/** The whole plan as the kernel reads it: { F, I, prelude } (the prelude declares the names, in this packing's order). */
export function packPlan(plan, cfg, seed, edgeKm) {
    const P = new Pack(), n = plan.mesh.numCells;
    packMesh(P, plan.mesh, plan.A);
    packWarp(P, warpField(seed, cfg, plan.mesh.edgeKm), cfg);
    packNoise(P, 'noise', seed * 31 + 9);              // (synth/surface.js: new SimplexNoise(seed * 31 + 9))
    packSetup(P, plan, cfg, edgeKm);
    packRecords(P, plan.rec, n);
    packBelts(P, plan.rec, cfg, n);
    packCoastRasters(P, plan, n);
    packStripes(P, plan, cfg);
    packVolcanoes(P, plan, cfg, seed);
    packLips(P, plan, cfg, edgeKm);
    packCratons(P, plan, seed);
    const { F, I } = P.build();
    return { F, I, prelude: P.prelude() };
}
