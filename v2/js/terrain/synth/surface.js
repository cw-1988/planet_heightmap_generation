// The tectonic surface's pass over the terrain points (synthesize.js re-exports it). The setup and the point's place
// are here; the rest of each point is drawn by the parts in this folder, in order.

import { R, smooth } from './util.js';
import { FastNoise as SimplexNoise } from '../../core/fast-noise.js';
import { curveOf, slopeMemo } from './slopes.js';
import { locate } from '../../core/mesh-locate.js';
import { plateFramePoint, rasterToWorld } from '../anchor.js';
import { warpField, warpPoint } from '../terrain-mesh.js';
import { makeCoast } from './coast.js';
import { makeLand } from './land.js';
import { makeBelts } from './belts.js';
import { makeRelief } from './relief.js';
import { makeSea } from './sea.js';
import { makeOut } from './out.js';


/**
 * The tectonic surface for terrain cells from…to−1: positions from `xyz`, sim-mesh corners and weights from sCells /
 * sWeights (sampleOnto), heights into heightKm (and the components into `parts`, the carving's inputs into `carve`,
 * the world cell whose record each point shows into `recCell`, and into `cue` — 3 a point, × 127 — the structure the
 * surface drew there that the rocks follow (geology/rocks.js): an old belt's rock band (+ hard, its ridges; − soft, its
 * troughs), the far field's folds (+ an anticline, − a syncline) and
 * a shield's grain (1…127: its greenstone keels high; 0 off a shield), if given) — all indexed alike. Every cell depends
 * only on its own position and the plan, so any split of the cells gives the same heights.
 */
export function surfaceRange(plan, cfg, seed, edgeKm, xyz, sCells, sWeights, from, to, heightKm, parts = null, carve = null, recCell = null, cue = null, order = null) {
    const { rec, Ks, V, A, L, mesh: simMesh } = plan, { cell } = A, p = [0, 0, 0], d = [0, 0, 0], cross = [0, 0];
    const warpN = warpField(seed, cfg, simMesh.edgeKm), loc3 = [0, 0, 0], locw3 = [0, 0, 0], local = [0, 0, 0], warped = [0, 0, 0], r3 = [0, 0, 0], rw3 = [0, 0, 0], q3 = [0, 0, 0], qw3 = [0, 0, 0];
    const anchorOn = cfg.anchorRecords !== false;
    // the point located on plate o's raster (the point in o's frame, warped there): raster cells into cells, weights into weights
    const onRaster = (o, px, py, pz, cells, weights) => {
        const m = A.mats, b = 9 * o;
        local[0] = m[b] * px + m[b + 3] * py + m[b + 6] * pz; local[1] = m[b + 1] * px + m[b + 4] * py + m[b + 7] * pz; local[2] = m[b + 2] * px + m[b + 5] * py + m[b + 8] * pz;
        warpPoint(warpN, cfg, local[0], local[1], local[2], warped);
        locate(simMesh, warped[0], warped[1], warped[2], cells, weights);
    };
    const noise = new SimplexNoise(seed * 31 + 9);
    // Fine detail renews (detailRenewMyr): time runs in epochs of that length, and over each a renewing field fades from
    // one noise to the next — cos/sin weights, the two independent, so its spread never dips — steady from frame to
    // frame, new after an epoch or two. At time 0 (and with no renewal), exactly the field it replaced.
    const renewT = cfg.detailRenewMyr > 0 ? (plan.timeMyr ?? 0) / cfg.detailRenewMyr : 0, epoch = Math.floor(renewT);
    const fadeA = Math.cos((renewT - epoch) * Math.PI / 2), fadeB = Math.sin((renewT - epoch) * Math.PI / 2), offA = 57.31 * epoch, offB = 57.31 * (epoch + 1);
    const renewed = (fx, fy, fz, octaves) => {
        const a = noise.fbm(fx + offA, fy + offA, fz + offA, octaves, 0.5);
        return fadeB > 0 ? fadeA * a + fadeB * noise.fbm(fx + offB, fy + offB, fz + offB, octaves, 0.5) : a;
    };
    const fade = lam => smooth(cfg.minWavesPerCell, cfg.fullWavesPerCell, lam / edgeKm);
    // the coast's fine detail: its octaves (frequency, amplitude) down to what this terrain mesh can show
    const detailF = [], detailAmp = [];
    for (let o = 0, lam = cfg.coastDetailFromKm ?? 0; lam > 0 && o < 8; o++, lam /= 2) {
        const amp = (cfg.coastDetailKm ?? 0) * (cfg.coastDetailRoughness ?? 0.6) ** o * fade(lam);
        if (!(amp > 0.05)) break;
        detailF.push(R / lam); detailAmp.push(amp);
    }
    // the coast at the sim's own scale (developer, 2026-10-18: "obvious 'gridded' effects … on the coastline" at 20K and
    // 40K): the coast is the zero line of a distance read over the plates' cells, so it ran as a chain of rounded lobes all
    // about one cell across — and the coast noise above (45 km) and the fine detail (7 km) could not break lobes of ~150 km.
    // Octaves from coastCellWaveCells sim cells down, moving the coast in and out by up to coastCellNoise of a cell: in
    // sim cells, so a coarse mesh's lobes are broken as much as a fine one's; down to what this terrain mesh can show
    const cellCoastF = [], cellCoastAmp = [], simEdge = simMesh.edgeKm, cellCoastReach = 3 * simEdge;
    for (let o = 0, lam = (cfg.coastCellWaveCells ?? 0) * simEdge; lam > 0 && o < 5; o++, lam /= 2) {
        const amp = (cfg.coastCellNoise ?? 0) * simEdge * (cfg.coastDetailRoughness ?? 0.6) ** o * fade(lam);
        if (!(amp > 0.5)) break;
        cellCoastF.push(R / lam); cellCoastAmp.push(amp);
    }
    // the hills' octaves (frequency, amplitude) down to what this terrain mesh can show; the arcs' island noise
    const hillsF = [], hillsAmp = [];
    for (let o = 0, lam = cfg.hillsFromKm ?? 0; lam > 0 && o < 8; o++, lam /= 2) {
        const amp = (cfg.hillsKm ?? 0) * (cfg.hillsRoughness ?? 0.6) ** o * fade(lam);
        if (!(amp > 0.001)) break;
        hillsF.push(R / lam); hillsAmp.push(amp);
    }
    const islandF = R / Math.max(1, cfg.arcIslandKm ?? 140), strait = cfg.arcStraitKm ?? 0;
    const renewedNoise = (u, v, w) => fadeB > 0 ? fadeA * noise.noise3D(u + offA, v + offA, w + offA) + fadeB * noise.noise3D(u + offB, v + offB, w + offB) : noise.noise3D(u + offA, v + offA, w + offA);
    const coastCurve = cfg.coastCurve ?? 0, mountainCurve = cfg.mountainCurve ?? 0, crestFollow = cfg.crestFollow ?? 0;
    // (a belt's width, crest height and age blended over its kernels; its envelope's shape from the profile at the point;
    // its crests rising and falling along the strike only — read at the point moved back across the belt onto its front)
    const beltCarry = cfg.beltCarry ?? 0, envelopeCarry = cfg.envelopeCarry ?? 0, crestAlongVar = cfg.crestAlongVar ?? 0, crestAlongF = R / (cfg.crestAlongKm ?? 300);
    const bw = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], frontP = [0, 0, 0], A_ = A;   // (A_: in the belt loop below, A is a crest height)

    const slopes = coastCurve > 0 || mountainCurve > 0 ? slopeMemo(plan, simMesh) : null, crossC = [0, 0];
    const cratF = R / 600, shapeF = R / cfg.cratonShapeKm, grainF = R / cfg.cratonGrainScaleKm, grainShow = fade(cfg.cratonGrainScaleKm), grainStretch = cfg.cratonGrainStretch ?? 1;
    const coastF = R / 700, platF = R / 2000, strikeF = R / 900, segF = R / cfg.stripeSegmentKm, meanderF = R / cfg.stripeMeanderAlongKm, meander = cfg.stripeMeanderKm / R;
    const blendF = R / cfg.blendNoiseKm, crestF = R / 150, slopeF = R / 300, microF = R / cfg.carveMicroScaleKm, lipNoiseF = R / cfg.lipWallNoiseKm;
    // (a flood basalt's edge: the pile thinning out over lipFeatherKm inside it, the line wandering by lipEdgeNoiseKm as
    // flow lobes do; its plume's dome and shields — lips.js lipPlumeAt)
    const lipFeather = cfg.lipFeatherKm ?? 0, lipEdgeF = R / (cfg.lipEdgeNoiseScaleKm ?? 120), lipEdgeAmp = cfg.lipEdgeNoiseKm ?? 0, plume = { dome: 0, shield: 0 };
    // old ranges erode fatter; every belt's massif texture (terrain-config.js crestSpreadKm, massifKm): its octaves'
    // wavelengths and shares, down to what the mesh can show
    const spreadOn = (cfg.crestSpreadKm ?? 0) > 0, fineR2 = (cfg.stripeFineRatio ?? 2.6) ** 2 - 1, PI2x2 = 2 * Math.PI * Math.PI;
    // (every crest spread by at least crestBaseKm; crests made rugged by a ridged fractal: no crest is a line)
    const gBase = 2 * (cfg.crestBaseKm ?? 0) ** 2, rugged = cfg.crestRugged ?? 0;
    const lowGain = cfg.stripeLowGain ?? 1;                  // (the ridges' troughs deeper than their crests are high)
    // (broken ridgelines, cfg.ridgeBreak: how broken by kind of belt, least along the main range)
    const breakOn = !!cfg.ridgeBreak && Object.values(cfg.ridgeBreak).some(v => v > 0), breakFront = cfg.ridgeBreakFront ?? 1;
    // (old ranges keep their grain, cfg.oldGrainMyr: textures drawn out along the strike, ridges stronger, rock banded)
    const oldOn = (cfg.oldGrainMyr ?? 0) > 0, oldHillsStretch = cfg.oldHillsStretch ?? 4;
    // (the ridges' undulation at every scale about their own: ridgeVaryScales — none unless given; a noise3D's variance, for
    // its mean kept. PR #83's R2, owner 2026-10-28)
    const varyL = cfg.ridgeVaryScales ?? [], varyW = cfg.ridgeVaryWeights ?? [], varyBend = cfg.ridgeVaryBend ?? 0, varyH = cfg.ridgeVaryHeight ?? 0, NOISE_VAR = 0.181;
    const massL = [], massA = [];
    if ((cfg.massifShare ?? 0) > 0 || (cfg.massifWornShare ?? 0) > 0) {
        let norm = 0;
        for (let o = 0, lam = cfg.massifKm, a = 1; o < 7; o++, lam /= 2, a *= cfg.massifRoughness) norm += a;
        for (let o = 0, lam = cfg.massifKm, a = 1; o < 7; o++, lam /= 2, a *= cfg.massifRoughness) { const sh = a * fade(lam) / norm; if (sh > 1e-3) { massL.push(lam); massA.push(sh); } }
    }
    // a corner's share, scaled by a noise field of its own (decorrelated per crust cell, continuous across triangles)
    const noisy = (c, w) => { const r = cell[c]; return w * Math.exp(cfg.blendNoise * noise.fbm(x0 * blendF + (r % 101) * 1.37, y0 * blendF + (r % 89) * 2.11, z0 * blendF + (r % 83) * 0.73, 3, 0.5) * 1.6); };
    let x0 = 0, y0 = 0, z0 = 0;
    // the floor a push down eases into (terrain-config.js landFloorKm): rolling — its octaves down to what the mesh can
    // show, read in the crust's frame, once a point needs it (0 … 1) — and more so the deeper the push would have gone
    const floorKm = cfg.landFloorKm ?? 0.02, floorRoll = cfg.landFloorRollKm ?? 0, floorDeep = cfg.landFloorDeepKm ?? 0, floorDeepAt = cfg.landFloorDeepAtKm ?? 0.3, floorSoft = cfg.landFloorSoftKm ?? 0;
    const floorF = [], floorA = [];
    if (floorRoll > 0 || floorDeep > 0) {
        let norm = 0;
        for (let o = 0, lam = cfg.landFloorScaleKm ?? 240, a = 1; o < 6; o++, lam /= 2, a *= cfg.landFloorRoughness ?? 0.6) {
            norm += a;
            if (a * fade(lam) > 0.02) { floorF.push(R / lam); floorA.push(a * fade(lam)); }
        }
        for (let o = 0; o < floorA.length; o++) floorA[o] /= norm;
    }
    let floorHere = -1;
    const floorNoise = () => {
        if (floorHere >= 0) return floorHere;
        let v = 0;
        for (let o = 0; o < floorF.length; o++) { const f = floorF[o]; v += floorA[o] * renewedNoise(x0 * f + 5.7 + 1.3 * o, y0 * f + 9.1 + 2.9 * o, z0 * f + 2.3 + 0.7 * o); }
        return (floorHere = 0.5 + 0.5 * Math.max(-1, Math.min(1, 2 * v)));
    };
    const floorFor = after => floorKm + (floorRoll > 0 || floorDeep > 0 ? (floorRoll + floorDeep * Math.min(1, Math.max(0, floorKm - after) / floorDeepAt)) * floorNoise() : 0);
    const { cratons: CR, terrane } = rec;
    const { coastKm, land, arc: arcCrust, craton, quietMyr, kind: beltKind, riverIncKm, platformKm, upliftKm, lipKm, lipWornKm, lipSrc, lipBornMyr, lipEdgeKm, lipOutKm, depthKm, shelfKm, plainKm, maturity, slopeKm, ageMyr, fabricKm, trenchKm, riseKm, trenchDepthKm, armKm, fractureU, coastFresh, envShape, rootShape, farGrain, farFold, farPhase } = rec;
    // the far field (records.js farFieldRecords; plans/V2_FAR_FIELD_PLAN.md F3–F4): its folds and the grain it leaves, both
    // read as noise ACROSS its phase — near enough the distance from the fronts that pushed the crust — and slowly along it
    const farOn = !!farPhase, foldStretch = cfg.farFoldStretch ?? 1, foldWanderF = R / (cfg.farFoldWanderKm ?? 800);
    // (the grain's drawn-out noise: farGrainStretch times longer along the phase's level lines than across, the same
    // feature size on average — read at p·f + φ·c, the phase φ running across the fronts — over its broadest
    // farGrainOctaves octaves of the platform's four)
    const farK = Math.sqrt(Math.max(1, cfg.farGrainStretch ?? 1)), farF = platF / farK, farC = (farK - 1 / farK) * platF / R;
    const farOct = farK > 1 ? Math.max(0, Math.min(4, cfg.farGrainOctaves ?? 2)) : 0;
    /** The phase at a point: its corners' that the push reached, blended (a corner it did not — the sea — would bend the
     *  level lines toward the coast); −1 where none did. */
    const phaseAt = (c0, c1, c2, w0, w1, w2) => {
        let p = 0, ws = 0;
        if (farGrain[c0] > 0) { p += w0 * farPhase[c0]; ws += w0; }
        if (farGrain[c1] > 0) { p += w1 * farPhase[c1]; ws += w1; }
        if (farGrain[c2] > 0) { p += w2 * farPhase[c2]; ws += w2; }
        return ws > 0 ? p / ws : -1;
    };
    const kinds = [0, 0, 0], wts = [0, 0, 0], nts = [0, 0, 0];
    // carried ridges (cfg.stripeCarry, stripes.js): each belt layer's sums at the corners of the rasters, kept on the plan
    // (a worker's chunks share them); a point's corners on the raster of the plate under it
    const carry = cfg.stripeCarry ? (plan.carry ??= new Map()) : null, cr3 = [0, 0, 0], cw3 = [0, 0, 0];
    let carryO = -1;
    // (the per-point parts, synth/*.js: the setup's names they read, and the point's state they pass on)
    const $S = { A, A_, CR, Ks, L, NOISE_VAR, PI2x2, V, ageMyr, arcCrust, armKm, beltCarry,
        beltKind, blendF, breakFront, breakOn, bw, carry, carryO, carve, cellCoastAmp, cellCoastF, cellCoastReach, cfg,
        coastCurve, coastF, coastFresh, coastKm, cr3, cratF, craton, crestAlongF, crestAlongVar, crestF, crestFollow, cross,
        crossC, cue, cw3, d, depthKm, detailAmp, detailF, envShape, envelopeCarry, fabricKm, fade, fadeA,
        fadeB, farC, farF, farFold, farGrain, farOct, farOn, fineR2, floorFor, floorKm, floorSoft, foldStretch,
        foldWanderF, fractureU, from, frontP, gBase, grainF, grainShow, grainStretch, heightKm, hillsAmp, hillsF, islandF,
        kinds, land, lipBornMyr, lipEdgeAmp, lipEdgeF, lipEdgeKm, lipFeather, lipKm, lipNoiseF, lipOutKm, lipWornKm, lowGain,
        massA, massL, maturity, meander, meanderF, microF, mountainCurve, noise, noisy, nts, offA, offB,
        oldHillsStretch, oldOn, p, parts, phaseAt, plainKm, platF, platformKm, plume, quietMyr, r3, rec,
        recCell, renewed, renewedNoise, riseKm, riverIncKm, rootShape, rugged, rw3, seed, segF, shapeF, shelfKm,
        simEdge, simMesh, slopeF, slopeKm, slopes, spreadOn, strait, strikeF, terrane, trenchDepthKm, trenchKm, upliftKm,
        varyBend, varyH, varyL, varyW, wts };
    const $Q = { anchored: false, atEdge: 0, c0: 0, c1: 0, c2: 0, carried: false, cn: 0, coast: 0, coastR: null, combD: 0, combOld: 0, envCover: 0,
        envHere: 0, foldCue: 0, foldLow: 0, freshR: 0, grainDen: 0, grainNum: 0, h: 0, i: 0, jitter: 0, keelCue: 0, lavaBelow: 0, lavaCover: 0,
        lipAge: 0, lipKeep: 0, lipPile: 0, lipTop: 0, lw: 0, massif: 0, massifAmp: 0, massifWear: 0, matureR: 0, n0: 0, n1: 0, n2: 0,
        notchMax: 0, o: 0, plainR: 0, platform: 0, px: 0, py: 0, pz: 0, ramp: 0, relief: 0, rimFade: 0, rootCover: 0, rootHere: 0,
        shelf: 0, shelfR: 0, shieldS: 0, stripes: 0, t: 0, w0: 0, w1: 0, w2: 0, x: 0, y: 0, z: 0 };
    const coastPart = makeCoast($S), landPart = makeLand($S), beltsPart = makeBelts($S), reliefPart = makeRelief($S), seaPart = makeSea($S), outPart = makeOut($S);

    // (`order`, if given: the points of from…to in the order to visit them — terrain-worker.js sweeps a chunk by longitude,
    // so the records, rasters and sim cells read for one point are still in cache for the next; each point is written at
    // its own index and depends on nothing read for another, so any order gives the same values)
    for (let i = from; i < to; i++) {
        const t = order === null ? i : order[i];
        let c0 = sCells[3 * t], c1 = sCells[3 * t + 1], c2 = sCells[3 * t + 2];
        let w0 = sWeights[3 * t], w1 = sWeights[3 * t + 1], w2 = sWeights[3 * t + 2];
        const px = xyz[3 * t], py = xyz[3 * t + 1], pz = xyz[3 * t + 2];
        // (the world cell nearest the point itself: what can reach it — ridge kernels, volcanoes — is listed by it, near-lists.js;
        // a sampling corner can lie two cells off once the lookup is warped and anchored)
        const cn = simMesh.index.nearest(px, py, pz);
        // ── the records are read over the plate's own raster, which rides with the crust (Phase 9, developer: steady
        // detail): the point, in the frame of the plate under it, warped there and located on the raster — its corners
        // are that plate's crust cells, shown this frame by the world cells nearest them. Interpolated over the fixed world
        // grid instead, a moving plate's coasts, belt edges and plains re-formed at the scale of its cells every frame.
        // (Where the point's corners belong to more than one plate, or a corner's crust is hidden, the world grid still.) ──
        const o = A.owner[c0];
        // the plate whose land is here — the coast is read on its raster, the sea beyond it included (a coastline belongs
        // to its continent) — or, with no land at the corners, the plate here
        let oc = o, best = -1;
        for (let j = 0; j < 3; j++) { const c = j === 0 ? c0 : j === 1 ? c1 : c2, wj = j === 0 ? w0 : j === 1 ? w1 : w2; if (land[c] && A.owner[c] >= 0 && wj > best) { best = wj; oc = A.owner[c]; } }
        let anchored = false, carried = false;
        if (anchorOn && o >= 0 && A.moved[o] && A.owner[c1] === o && A.owner[c2] === o) {
            onRaster(o, px, py, pz, r3, rw3);
            const a0 = rasterToWorld(A, simMesh, o, r3[0]), a1 = rasterToWorld(A, simMesh, o, r3[1]), a2 = rasterToWorld(A, simMesh, o, r3[2]);
            if (a0 >= 0 && a1 >= 0 && a2 >= 0) { c0 = a0; c1 = a1; c2 = a2; w0 = rw3[0]; w1 = rw3[1]; w2 = rw3[2]; anchored = true; }
        }
        // (off the rasters — where the point's corners are two plates' — the warps ride with the crust too, as on a raster:
        // developer, "all this noise stays relatively consistent across history at the same location". The point is
        // warped in the frame of the plate of its heaviest corner, then located on the world grid; the cached world
        // sampler above only had the fixed, large-scale warp)
        if (anchorOn && !anchored && warpN.cell) {
            const od = A.owner[w0 >= w1 && w0 >= w2 ? c0 : w1 >= w2 ? c1 : c2];
            if (od >= 0) {
                const m = A.mats, b = 9 * od;
                local[0] = m[b] * px + m[b + 3] * py + m[b + 6] * pz; local[1] = m[b + 1] * px + m[b + 4] * py + m[b + 7] * pz; local[2] = m[b + 2] * px + m[b + 5] * py + m[b + 8] * pz;
                warpPoint(warpN, cfg, local[0], local[1], local[2], warped);
                locate(simMesh, m[b] * warped[0] + m[b + 1] * warped[1] + m[b + 2] * warped[2], m[b + 3] * warped[0] + m[b + 4] * warped[1] + m[b + 5] * warped[2],
                    m[b + 6] * warped[0] + m[b + 7] * warped[1] + m[b + 8] * warped[2], loc3, locw3);
                c0 = loc3[0]; c1 = loc3[1]; c2 = loc3[2]; w0 = locw3[0]; w1 = locw3[1]; w2 = locw3[2];
            }
        }
        let coastR = null, shelfR = 0, plainR = 0, matureR = 0, freshR = 0;
        if (anchorOn && oc >= 0 && A.moved[oc]) {
            const S = rec.coastRaster.get(oc);
            if (S) {
                if (!(anchored && oc === o)) { onRaster(oc, px, py, pz, q3, qw3); } else { q3[0] = r3[0]; q3[1] = r3[1]; q3[2] = r3[2]; qw3[0] = rw3[0]; qw3[1] = rw3[1]; qw3[2] = rw3[2]; }
                const s0 = S.coast[q3[0]], s1 = S.coast[q3[1]], s2 = S.coast[q3[2]];
                if (s0 === s0 && s1 === s1 && s2 === s2) {
                    coastR = qw3[0] * s0 + qw3[1] * s1 + qw3[2] * s2;
                    if (coastCurve > 0) coastR += coastCurve * curveOf(simMesh, slopes.of(oc, S.coast), S.coast, q3[0], q3[1], q3[2], qw3[0], qw3[1], qw3[2]);
                    shelfR = qw3[0] * S.shelf[q3[0]] + qw3[1] * S.shelf[q3[1]] + qw3[2] * S.shelf[q3[2]];
                    plainR = qw3[0] * S.plain[q3[0]] + qw3[1] * S.plain[q3[1]] + qw3[2] * S.plain[q3[2]];
                    matureR = qw3[0] * S.maturity[q3[0]] + qw3[1] * S.maturity[q3[1]] + qw3[2] * S.maturity[q3[2]];
                    freshR = qw3[0] * S.fresh[q3[0]] + qw3[1] * S.fresh[q3[1]] + qw3[2] * S.fresh[q3[2]];
                }
            }
        }
        // (x, y, z): where the point lies in the frame of the crust under it — every noise below is read there
        plateFramePoint(A, c0, c1, c2, w0, w1, w2, px, py, pz, p);
        const x = p[0], y = p[1], z = p[2];
        x0 = x; y0 = y; z0 = z; floorHere = -1;
        // (the coast distance: on the raster of the plate whose land is here, where it can be — records.js plateCoasts)
        $Q.anchored = anchored; $Q.c0 = c0; $Q.c1 = c1; $Q.c2 = c2; $Q.carried = carried; $Q.cn = cn; $Q.coastR = coastR; $Q.freshR = freshR; $Q.i = i; $Q.matureR = matureR; $Q.o = o; $Q.plainR = plainR; $Q.px = px; $Q.py = py; $Q.pz = pz; $Q.shelfR = shelfR; $Q.t = t; $Q.w0 = w0; $Q.w1 = w1; $Q.w2 = w2; $Q.x = x; $Q.y = y; $Q.z = z;
        coastPart($Q);
        if ($Q.coast >= 0) {
            landPart($Q); beltsPart($Q); reliefPart($Q);
        } else seaPart($Q);
        outPart($Q);
    }
}
