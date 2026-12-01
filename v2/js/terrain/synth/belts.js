// surfaceRange's per-point part (synth/surface.js): the land side: the mountain belts, in two layers, their ridges and noise. Moved from synthesize.js as it was:
// the setup's names come in $S (once a call), the point's in and out through $Q.

import { BLEND } from './plan.js';
import { BeltSide } from '../../tectonics/model/crust.js';
import { R, broken, smooth } from './util.js';
import { beltEdge, beltProfile, broadProfile, crestProfile, mainRangeBackKm, stripeZone } from '../profiles.js';
import { carriedField, carriedStripeAt, crossAt, stripeAt } from '../stripes.js';
import { kindSide, kindType } from '../records.js';
import { locate } from '../../core/mesh-locate.js';
import { plateFramePoint, plateToWorld } from '../anchor.js';
import { ridgeNoiseBands } from './ridge-noise.js';

export function makeBelts($S) {
    let { A, A_, Ks, NOISE_VAR, PI2x2, beltCarry, breakFront, breakOn, bw, carry, carryO, cfg,
          cr3, crestAlongF, crestAlongVar, crestF, crestFollow, cross, crossC, cw3, d, envelopeCarry, fade, fadeA,
          fadeB, fineR2, frontP, gBase, kinds, lowGain, massL, meander, meanderF, noise, nts, offA,
          offB, oldOn, quietMyr, rec, renewed, renewedNoise, segF, simEdge, simMesh, spreadOn, varyBend, varyH,
          varyL, varyW, wts } = $S;
    return function beltsPart($Q) {
        let { atEdge, c0, c1, c2, carried, cn, combD, combOld, grainDen, grainNum, jitter, notchMax,
              o, px, py, pz, relief, stripes, w0, w1, w2, x, y, z } = $Q;
        let warped = false, wx = 0, wy = 0, wz = 0, texture = 0, vary = 1, massifAmp = 0, massifWear = 0, massif = 0, envHere = 0, envCover = 0, rootHere = 0, rootCover = 0;
        for (let li = 0; li < 2; li++) {
        const { kind, dKm, reach, reliefKm, quietMyr: beltQuiet } = rec.belts[li], share = li === 0 ? 1 : cfg.overprintShare;
        kinds[0] = kind[c0]; kinds[1] = kind[c1]; kinds[2] = kind[c2];
        if (!kinds[0] && !kinds[1] && !kinds[2]) continue;
        let layerRelief = 0, stripeAmp = 0, noiseAmp = 0, noiseAcross = 0, fineKeep = 0, noiseWear = 0, layerMassif = 0, layerMassifWear = 0;
        let brkSum = 0, brkW = 0, lamSum = 0, oldS = 0, oldN = 0, combSum = 0, lamS = 0;
        // (the distance across the belt as the kernels carry it — bending with the front — and how well they cover here)
        let follow = 0;
        if (crestFollow > 0 && Ks[li].count) { crossAt(Ks[li], cn, px, py, pz, crossC); follow = crestFollow * smooth(0.05, 0.4, crossC[1]); }
        // (layer 0: its cells' blends — preparePlan — read over the triangles as the cells' own values are; the overprinted
        // layer, at half weight, keeps the cells' own)
        const Sb = li === 0 && (beltCarry > 0 || crestAlongVar > 0 || envelopeCarry > 0) ? rec.belts[0].blend : null;
        for (let a = 0; a < 3; a++) {
            const k = kinds[a];
            if (!k || (a > 0 && kinds[0] === k) || (a > 1 && kinds[1] === k)) continue;
            let m = 0, ws = 0, d = 0, W = 0, A = 0, Q = 0;
            let bW = 0, bA = 0, bQ = 0;
            bw[3] = 0; bw[4] = 0; bw[5] = 0; bw[6] = 0; bw[7] = 0; bw[8] = 0; bw[9] = 0; bw[10] = 0;
            for (let b = a; b < 3; b++) {
                if (kinds[b] !== k) continue;
                const c = b === 0 ? c0 : b === 1 ? c1 : c2, wb = wts[b];
                m += nts[b]; ws += wb; d += wb * dKm[c]; W += wb * reach[c]; A += nts[b] * reliefKm[c]; Q += nts[b] * beltQuiet[c];
                if (Sb) {
                    const o = BLEND * c;
                    bW += wb * Sb[o]; bA += nts[b] * Sb[o + 1]; bQ += nts[b] * Sb[o + 2]; bw[3] += wb * Sb[o + 3];
                    bw[4] += wb * Sb[o + 4]; bw[5] += wb * Sb[o + 5]; bw[6] += wb * Sb[o + 6];
                    bw[7] += wb * Sb[o + 7]; bw[8] += wb * Sb[o + 8]; bw[9] += wb * Sb[o + 9]; bw[10] += wb * Sb[o + 10];
                }
            }
            if (m <= 0 || ws <= 0) continue;
            d /= ws; W /= ws; A /= m; Q /= m;
            // (width, crest height and age from this kind's kernels, where they cover it: no cell-to-cell steps)
            let bwSum = 0;
            if (Sb) {
                bwSum = bw[3] /= ws;
                if (bw[7] > 1e-9) { bw[8] /= bw[7]; bw[7] /= ws; }
                if (bw[9] > 1e-9) { bw[10] /= bw[9]; bw[9] /= ws; }
                const f = beltCarry * smooth(0.05, 0.4, bwSum);
                if (f > 0) { W += f * (bW / ws - W); A += f * (bA / m - A); Q += f * (bQ / m - Q); }
            }
            // how far this belt has worn since it fell quiet: its crests smoothed by σ (g = 2σ²), its ridges by a share
            // of that (wear: 2π²σ², a wave λ keeping e^(−wear/λ²))
            let g = 0, wear = 0;
            if (spreadOn && Q > 0) {
                const s = Math.min(cfg.crestSpreadMaxKm, cfg.crestSpreadKm * Math.sqrt(Q / cfg.crestSpreadMyr)), st = cfg.crestTextureShare * s;
                g = 2 * s * s; wear = PI2x2 * st * st;
            }
            const gAge = g;
            g += gBase;
            // (how old: its textures drawn out along the strike, its ridges stronger, its rock banded — by this share)
            const old = oldOn && Q > 0 ? 1 - Math.exp(-Q / cfg.oldGrainMyr) : 0;
            const dCells = d;
            if (follow > 0) d += follow * (Math.max(0, kindSide(k) === BeltSide.LOWER ? -crossC[0] : crossC[0]) - d);
            // the crests (the broad part of the belt is in the evolved uplift, carried by the platform above) — rising and
            // falling along the strike (peaks and saddles), read on the belt's front line so nothing moves across the belt
            const type = kindType(k), side = kindSide(k);
            const crest = crestProfile(type, side, d, W, jitter, g);
            let alongK = 1;
            if (crestAlongVar > 0 && bwSum > 0.05 && crest !== 0) {
                const al = Math.sqrt(bw[4] * bw[4] + bw[5] * bw[5] + bw[6] * bw[6]);
                if (al > 1e-9) {
                    // (the point moved back across the belt by its distance from the front, in the world, then into the crust's
                    // frame as the point itself is — the noise rides with the range)
                    const s = (side === BeltSide.LOWER ? -d : d) / (R * al);
                    plateFramePoint(A_, c0, c1, c2, w0, w1, w2, px - s * bw[4], py - s * bw[5], pz - s * bw[6], frontP);
                    const fx = frontP[0], fy = frontP[1], fz = frontP[2];
                    const v = renewedNoise(fx * crestAlongF + 61.7, fy * crestAlongF + 23.3, fz * crestAlongF + 9.1) + 0.5 * renewedNoise(fx * 2 * crestAlongF + 4.9, fy * 2 * crestAlongF + 37.1, fz * 2 * crestAlongF + 15.5);
                    alongK = Math.max(0.15, 1 + (old ? crestAlongVar * (1 - cfg.oldEven * old) : crestAlongVar) * smooth(0.05, 0.4, bwSum) * v);
                }
            }
            layerRelief += m * A * alongK * crest;
            // how broken this belt's ridges are here: by its kind, least along the main range by the plate edge
            if (breakOn) {
                const back = mainRangeBackKm(type, side, W);
                brkSum += m * (cfg.ridgeBreak[type] ?? 0) * (breakFront + (1 - breakFront) * smooth(back, back + 0.3 * Math.max(40, W), d));
                brkW += m; lamSum += m * cfg.stripeKm[type];
            }
            // (the envelope and the thickened crust at the point: the profiles here × the belt's heights, blended over its kernels —
            // where the kernels' distance across the belt and the cells' agree to within about a sim cell: it straightens the
            // cells' lobes; where a junction of belts sets them hundreds of km apart, the records stand)
            const agree = envelopeCarry > 0 ? smooth(simEdge, 0.5 * simEdge, Math.abs(d - dCells)) : 0;
            if (li === 0 && envelopeCarry > 0 && bw[7] > 0) {
                const f = envelopeCarry * m * smooth(0.05, 0.4, bw[7]) * agree;
                envHere += f * bw[8] * broadProfile(type, side, d, W, jitter); envCover += f * bw[8];
            }
            if (li === 0 && envelopeCarry > 0 && bw[9] > 0) {
                const u = d / Math.max(40, W), f = envelopeCarry * m * smooth(0.05, 0.4, bw[9]) * agree;
                rootHere += f * bw[10] * Math.max(0, 1 - u * u) * (1 - smooth(0.85 + jitter, 1.05 + jitter, u)); rootCover += f * bw[10];
            }
            // the parallel ridges: a share of this belt's whole relief, plus a little on its low ground — worn by their
            // wavelength (the finer set more)
            const raised = Math.max(0, A * beltProfile(type, side, d, W, jitter)), intensity = A / cfg.reliefKm[type], lam = cfg.stripeKm[type];
            const sAmp = (wear ? Math.exp(-wear / (lam * lam)) : 1) * m * stripeZone(type, side, d, W, jitter) * (cfg.stripeShare * raised + cfg.stripeBaseKm * intensity) * (old ? 1 + cfg.oldRidgeGain * old : 1);
            stripeAmp += sAmp; fineKeep += sAmp * (wear ? Math.exp(-wear * fineR2 / (lam * lam)) : 1); oldS += sAmp * old; lamS += sAmp * lam;
            // the ridge noise, over the whole belt: its highs and lows drawn out along the strike
            const edge = beltEdge(d, W, jitter), amp = m * edge * (cfg.ridgeNoiseShare * raised + cfg.ridgeNoiseBaseKm * intensity);
            noiseAmp += amp; noiseAcross += amp * cfg.ridgeNoiseAcross * lam; noiseWear += amp * wear; oldN += amp * old; combSum += m * edge * old;
            // the massif: a share of the crest height, more as the crests have spread (1 − their bulk's height kept, for
            // a crest 40 km across)
            if (massL.length) {
                let mAmp = m * edge * A * (cfg.massifShare + cfg.massifWornShare * (gAge ? 1 - 40 / Math.sqrt(1600 + gAge) : 0));
                // (an old belt's drawn out along its strike: that share of it joins the ridge noise)
                if (old > 0) { const mc = mAmp * cfg.oldComb * old; mAmp -= mc; noiseAmp += mc; noiseAcross += mc * cfg.ridgeNoiseAcross * lam; noiseWear += mc * wear; oldN += mc * old; }
                layerMassif += mAmp; layerMassifWear += mAmp * wear;
            }
        }
        // (the ridges broken here — patches of a noise about a ridge wavelength across, so each ridge runs on in pieces —
        // faded where the mesh is too coarse to show them, as the ridges themselves are; the crests by ridgeBreakCrest as much)
        let notch = 0;
        if (brkSum > 0) {
            const lam = lamSum / brkW, sf = R / (cfg.ridgeBreakSize * lam), [lo, hi] = cfg.ridgeBreakPatch;
            notch = (brkSum / brkW) * fade(lam) * smooth(lo, hi, renewed(x * sf + 31.3, y * sf + 12.9, z * sf + 47.7, 2));
            if (layerRelief > 0) layerRelief *= 1 - cfg.ridgeBreakCrest * notch;
            notchMax = Math.max(notchMax, notch);
        }
        relief += share * layerRelief;
        // (how old this layer's ridges and ridge noise are, and how strongly its grain shows here: none past its edge)
        const oldStripes = stripeAmp > 0 ? oldS / stripeAmp : 0, oldNoise = noiseAmp > 0 ? oldN / noiseAmp : 0, layerComb = share * atEdge * combSum;
        fineKeep = stripeAmp > 0 ? fineKeep / stripeAmp : 1;
        // (this layer's ridge wavelength: its ridges', or its ridge noise's)
        const lamL = stripeAmp > 0 ? lamS / stripeAmp : noiseAmp > 0 ? noiseAcross / noiseAmp / cfg.ridgeNoiseAcross : 0;
        stripeAmp *= share * atEdge;
        const acrossKm = noiseAmp > 0 ? noiseAcross / noiseAmp : 0;
        noiseWear = noiseAmp > 0 ? noiseWear / noiseAmp : 0;
        noiseAmp *= share * atEdge;
        massifAmp += share * atEdge * layerMassif; massifWear += share * atEdge * layerMassifWear;
        if (stripeAmp > 0.005 || noiseAmp > 0.002) {
            if (!warped) {                          // (the meander warp and the ridges' texture: shared by both layers)
                warped = true;
                // (a displacement in the crust's frame, turned into the world: the kernels live in the world)
                d[0] = meander * noise.fbm(x * meanderF + 1.5, y * meanderF + 4.5, z * meanderF + 9.5, 2, 0.5);
                d[1] = meander * noise.fbm(x * meanderF + 7.5, y * meanderF + 0.5, z * meanderF + 3.5, 2, 0.5);
                d[2] = meander * noise.fbm(x * meanderF + 4.1, y * meanderF + 6.1, z * meanderF + 0.9, 2, 0.5);
                // (and undulating at every scale about the ridges' own, in every direction: bent by each octave, and
                // raised and lowered by them — ridgeVaryScales)
                let vs = 0, vv = 0;
                for (let o = 0; o < varyL.length && lamL > 0; o++) {
                    const Lk = lamL * varyL[o], f = fade(Lk);
                    if (!(f > 0)) continue;
                    const q = R / Lk, b = varyBend * f * Lk / R, s = 13.7 * o;
                    d[0] += b * renewedNoise(x * q + 11.3 + s, y * q + 5.9, z * q + 17.7);
                    d[1] += b * renewedNoise(x * q + 3.7, y * q + 19.1 + s, z * q + 8.3);
                    d[2] += b * renewedNoise(x * q + 23.9, y * q + 7.7, z * q + 1.3 + s);
                    const wv = varyW[o] * f;
                    vs += wv * renewedNoise(x * q + 31.1 + s, y * q + 29.3, z * q + 13.9 + s); vv += wv * wv;
                }
                if (vv > 0) vary = Math.exp(varyH * vs - 0.5 * varyH * varyH * NOISE_VAR * vv);
                plateToWorld(A, A.owner[c0], d);
                wx = px + d[0]; wy = py + d[1]; wz = pz + d[2];
                // segments that fade in and out along the strike, crests that rise and fall along their length
                const seg = smooth(-0.35, 0.3, renewed(x * segF + 2.7, y * segF + 5.7, z * segF + 8.7, 2));
                texture = (0.2 + 0.8 * seg) * (0.55 + 0.45 * renewed(x * crestF + 3.9, y * crestF + 7.3, z * crestF + 1.2, 2) * 1.8);
            }
            // (an old belt's ridges run on, evenly: its segments and crest variation fade by oldEven; its troughs no deeper
            // than its ridges are high — the rivers in them deepen them — so the stronger ridges leave it as high on the whole)
            // (oldEven < 0: an old belt LESS even than a young one — its segments' fading kept above nothing)
            let tex = oldStripes > 0 ? texture + (1 - texture) * cfg.oldEven * oldStripes : texture;
            if (cfg.oldEven < 0 && tex < 0) tex = 0;
            const lows = oldStripes > 0 ? lowGain - (lowGain - 1) * oldStripes : lowGain;
            if (stripeAmp > 0.005 && carry) {
                if (!carried) {                     // (the point on the raster of the plate under it, unwarped)
                    carried = true;
                    carryO = A.owner[cn];
                    if (carryO >= 0 && A.moved[carryO]) {
                        const m = A.mats, b = 9 * carryO;
                        locate(simMesh, m[b] * px + m[b + 3] * py + m[b + 6] * pz, m[b + 1] * px + m[b + 4] * py + m[b + 7] * pz, m[b + 2] * px + m[b + 5] * py + m[b + 8] * pz, cr3, cw3);
                    } else { carryO = -1; locate(simMesh, px, py, pz, cr3, cw3); }
                }
                const key = 4096 * li + carryO + 1;
                let C = carry.get(key);
                if (!C) carry.set(key, C = carriedField(Ks[li], simMesh, A, carryO, cfg.stripeFineShare, cfg.stripeFineRatio));
                const sv = broken(carriedStripeAt(C, cr3, cw3, wx, wy, wz, fineKeep), notch);
                stripes += stripeAmp * tex * vary * (sv < 0 ? lows * sv : sv);
                if (oldStripes > 0) { grainNum += stripeAmp * oldStripes * sv; grainDen += stripeAmp * oldStripes; }
            } else if (stripeAmp > 0.005) {
                const sv = broken(stripeAt(Ks[li], cn, px, py, pz, wx, wy, wz, cfg.stripeFineShare * fineKeep, cfg.stripeFineRatio), notch);
                stripes += stripeAmp * tex * vary * (sv < 0 ? lows * sv : sv);
                if (oldStripes > 0) { grainNum += stripeAmp * oldStripes * sv; grainDen += stripeAmp * oldStripes; }
            }
            // the ridge noise, read at the distance across the belt as the kernels carry it (smooth, bending with the front)
            if (noiseAmp > 0.002) {
                crossAt(Ks[li], cn, wx, wy, wz, cross);
                if (cross[1] > 0) {
                    let v = ridgeNoiseBands(noise, cfg, fade, x, y, z, cross[0], acrossKm, 7 + 5 * li + offA, noiseWear);
                    if (fadeB > 0) v = fadeA * v + fadeB * ridgeNoiseBands(noise, cfg, fade, x, y, z, cross[0], acrossKm, 7 + 5 * li + offB, noiseWear);
                    stripes += noiseAmp * vary * (notch > 0 && v > 0 ? v * (1 - notch) : v);
                    // (an old belt's grain: its rock banded with its ridges; its hills drawn out across this distance)
                    if (oldNoise > 0) { grainNum += noiseAmp * oldNoise * v; grainDen += noiseAmp * oldNoise; }
                    const cw = layerComb * smooth(0.05, 0.4, cross[1]);
                    if (cw > combOld) { combOld = cw; combD = cross[0]; }
                }
            }
        }
        }
        $Q.combD = combD;
        $Q.combOld = combOld;
        $Q.envCover = envCover;
        $Q.envHere = envHere;
        $Q.grainDen = grainDen;
        $Q.grainNum = grainNum;
        $Q.massif = massif;
        $Q.massifAmp = massifAmp;
        $Q.massifWear = massifWear;
        $Q.notchMax = notchMax;
        $Q.o = o;
        $Q.relief = relief;
        $Q.rootCover = rootCover;
        $Q.rootHere = rootHere;
        $Q.stripes = stripes;
    };
}
