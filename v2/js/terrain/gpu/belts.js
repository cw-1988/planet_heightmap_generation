// synth/belts.js in WGSL: the mountain belts over the land, in two layers — their crests, how broken, the envelope and
// root, the parallel ridges (carried or summed here) and the ridge noise, the massif's share. Each layer's records are
// packed one after the other (bl_kind, bl_dKm, bl_reach, bl_relief, bl_quiet: li * n_simN + cell); layer 0's blends
// (plan.js, BLEND a cell) as bl_blend. cfg's numbers are literals, its per-kind tables WGSL arrays.

import { fl } from './pack.js';

const BLEND = 11, TYPES = 9;
const tbl = (o) => `array<f32, ${TYPES}>(${Array.from({ length: TYPES }, (_, t) => fl(o?.[t] ?? 0)).join(', ')})`;

export const BELTS_WGSL = (cfg) => {
    const breakOn = !!cfg.ridgeBreak && Object.values(cfg.ridgeBreak).some(v => v > 0);
    const varyL = cfg.ridgeVaryScales ?? [], varyW = cfg.ridgeVaryWeights ?? [];
    const [plo, phi] = cfg.ridgeBreakPatch ?? [0, 1];
    return /* wgsl */`
var<private> bt_STRIPE_KM: array<f32, ${TYPES}> = ${tbl(cfg.stripeKm)};
var<private> bt_RELIEF_KM: array<f32, ${TYPES}> = ${tbl(cfg.reliefKm)};
var<private> bt_BREAK: array<f32, ${TYPES}> = ${tbl(cfg.ridgeBreak)};
var<private> bt_VARY_L: array<f32, ${Math.max(1, varyL.length)}> = array<f32, ${Math.max(1, varyL.length)}>(${(varyL.length ? varyL : [0]).map(fl).join(', ')});
var<private> bt_VARY_W: array<f32, ${Math.max(1, varyW.length)}> = array<f32, ${Math.max(1, varyW.length)}>(${(varyW.length ? varyW : [0]).map(fl).join(', ')});

fn bt_blend(c: i32, k: i32) -> f32 { return F[o_bl_blend + ${BLEND} * c + k]; }

fn beltsPart() {
    var warped = false; var wv = vec3<f32>(0.0); var texture = 0.0; var vary = 1.0;
    massifAmp = 0.0; massifWear = 0.0; massif = 0.0; envHere = 0.0; envCover = 0.0; rootHere = 0.0; rootCover = 0.0;
    var cs = array<i32, 3>(c0, c1, c2); var wts = array<f32, 3>(w0, w1, w2); var nts = array<f32, 3>(nt0, nt1, nt2);
    let pv = vec3<f32>(px, py, pz);
    for (var li = 0; li < n_bl_layers; li++) {
        let lb = li * n_simN;
        var share = 1.0; if (li > 0) { share = ${fl(cfg.overprintShare)}; }
        var kinds = array<i32, 3>(I[o_bl_kind + lb + c0], I[o_bl_kind + lb + c1], I[o_bl_kind + lb + c2]);
        if (kinds[0] == 0 && kinds[1] == 0 && kinds[2] == 0) { continue; }
        var layerRelief = 0.0; var stripeAmp = 0.0; var noiseAmp = 0.0; var noiseAcross = 0.0; var fineKeep = 0.0; var noiseWear = 0.0;
        var layerMassif = 0.0; var layerMassifWear = 0.0;
        var brkSum = 0.0; var brkW = 0.0; var lamSum = 0.0; var oldS = 0.0; var oldN = 0.0; var combSum = 0.0; var lamS = 0.0;
        var follow = 0.0; var crossC = vec2<f32>(0.0);
        if (${fl(cfg.crestFollow ?? 0)} > 0.0 && st_count(li) > 0) { crossC = st_crossAt(li, cn, pv); follow = ${fl(cfg.crestFollow ?? 0)} * sm(0.05, 0.4, crossC.y); }
        let useSb = li == 0 && n_bl_blend > 0;
        for (var a = 0; a < 3; a++) {
            let k = kinds[a];
            if (k == 0 || (a > 0 && kinds[0] == k) || (a > 1 && kinds[1] == k)) { continue; }
            var m = 0.0; var ws = 0.0; var d = 0.0; var W = 0.0; var A = 0.0; var Q = 0.0;
            var bW = 0.0; var bA = 0.0; var bQ = 0.0;
            var bw = array<f32, 11>(0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);
            for (var b = a; b < 3; b++) {
                if (kinds[b] != k) { continue; }
                let c = cs[b]; let wb = wts[b];
                m += nts[b]; ws += wb; d += wb * F[o_bl_dKm + lb + c]; W += wb * F[o_bl_reach + lb + c];
                A += nts[b] * F[o_bl_relief + lb + c]; Q += nts[b] * F[o_bl_quiet + lb + c];
                if (useSb) {
                    bW += wb * bt_blend(c, 0); bA += nts[b] * bt_blend(c, 1); bQ += nts[b] * bt_blend(c, 2);
                    for (var j = 3; j < 11; j++) { bw[j] += wb * bt_blend(c, j); }
                }
            }
            if (m <= 0.0 || ws <= 0.0) { continue; }
            d /= ws; W /= ws; A /= m; Q /= m;
            var bwSum = 0.0;
            if (useSb) {
                bw[3] /= ws; bwSum = bw[3];
                if (bw[7] > 1e-9) { bw[8] /= bw[7]; bw[7] /= ws; }
                if (bw[9] > 1e-9) { bw[10] /= bw[9]; bw[9] /= ws; }
                let f = ${fl(cfg.beltCarry ?? 0)} * sm(0.05, 0.4, bwSum);
                if (f > 0.0) { W += f * (bW / ws - W); A += f * (bA / m - A); Q += f * (bQ / m - Q); }
            }
            var g = 0.0; var wear = 0.0;
            if (${(cfg.crestSpreadKm ?? 0) > 0} && Q > 0.0) {
                let s = min(${fl(cfg.crestSpreadMaxKm)}, ${fl(cfg.crestSpreadKm ?? 0)} * sqrt(Q / ${fl(cfg.crestSpreadMyr)})); let st = ${fl(cfg.crestTextureShare)} * s;
                g = 2.0 * s * s; wear = ${fl(2 * Math.PI * Math.PI)} * st * st;
            }
            let gAge = g;
            g += ${fl(2 * (cfg.crestBaseKm ?? 0) ** 2)};
            var old = 0.0; if (${(cfg.oldGrainMyr ?? 0) > 0} && Q > 0.0) { old = 1.0 - exp(-Q / ${fl(cfg.oldGrainMyr || 1)}); }
            let dCells = d;
            let type_ = k / 3; let side = k % 3;
            if (follow > 0.0) { var cx = crossC.x; if (side == 2) { cx = -cx; } d += follow * (max(0.0, cx) - d); }
            let crest = pf_crestProfile(type_, side, d, W, jitter, g);
            var alongK = 1.0;
            if (${fl(cfg.crestAlongVar ?? 0)} > 0.0 && bwSum > 0.05 && crest != 0.0) {
                let al = sqrt(bw[4] * bw[4] + bw[5] * bw[5] + bw[6] * bw[6]);
                if (al > 1e-9) {
                    var sd = d; if (side == 2) { sd = -d; }
                    let s = sd / (R_KM * al);
                    let fp = plateFramePoint(vec3<i32>(c0, c1, c2), vec3<f32>(w0, w1, w2), pv - s * vec3<f32>(bw[4], bw[5], bw[6]));
                    let af = ${fl(6371 / (cfg.crestAlongKm ?? 300))};
                    let v = renewedNoise(fp.x * af + 61.7, fp.y * af + 23.3, fp.z * af + 9.1) + 0.5 * renewedNoise(fp.x * 2.0 * af + 4.9, fp.y * 2.0 * af + 37.1, fp.z * 2.0 * af + 15.5);
                    var vr = ${fl(cfg.crestAlongVar ?? 0)}; if (old != 0.0) { vr = vr * (1.0 - ${fl(cfg.oldEven)} * old); }
                    alongK = max(0.15, 1.0 + vr * sm(0.05, 0.4, bwSum) * v);
                }
            }
            layerRelief += m * A * alongK * crest;
            if (${breakOn}) {
                let back = pf_mainRangeBackKm(type_, side, W);
                brkSum += m * bt_BREAK[type_] * (${fl(cfg.ridgeBreakFront ?? 1)} + (1.0 - ${fl(cfg.ridgeBreakFront ?? 1)}) * sm(back, back + 0.3 * max(40.0, W), d));
                brkW += m; lamSum += m * bt_STRIPE_KM[type_];
            }
            let envC = ${fl(cfg.envelopeCarry ?? 0)};
            var agree = 0.0; if (envC > 0.0) { agree = sm(s_simEdge, 0.5 * s_simEdge, abs(d - dCells)); }
            if (li == 0 && envC > 0.0 && bw[7] > 0.0) {
                let f = envC * m * sm(0.05, 0.4, bw[7]) * agree;
                envHere += f * bw[8] * pf_broadProfile(type_, side, d, W, jitter, 0.0); envCover += f * bw[8];
            }
            if (li == 0 && envC > 0.0 && bw[9] > 0.0) {
                let u = d / max(40.0, W); let f = envC * m * sm(0.05, 0.4, bw[9]) * agree;
                rootHere += f * bw[10] * max(0.0, 1.0 - u * u) * (1.0 - sm(0.85 + jitter, 1.05 + jitter, u)); rootCover += f * bw[10];
            }
            let raised = max(0.0, A * pf_beltProfile(type_, side, d, W, jitter, 0.0)); let intensity = A / bt_RELIEF_KM[type_]; let lam = bt_STRIPE_KM[type_];
            var wl = 1.0; if (wear != 0.0) { wl = exp(-wear / (lam * lam)); }
            var og = 1.0; if (old != 0.0) { og = 1.0 + ${fl(cfg.oldRidgeGain)} * old; }
            let sAmp = wl * m * pf_stripeZone(type_, side, d, W, jitter) * (${fl(cfg.stripeShare)} * raised + ${fl(cfg.stripeBaseKm)} * intensity) * og;
            var fk = 1.0; if (wear != 0.0) { fk = exp(-wear * ${fl((cfg.stripeFineRatio ?? 2.6) ** 2 - 1)} / (lam * lam)); }
            stripeAmp += sAmp; fineKeep += sAmp * fk; oldS += sAmp * old; lamS += sAmp * lam;
            let edge = pf_beltEdge(d, W, jitter); let amp = m * edge * (${fl(cfg.ridgeNoiseShare)} * raised + ${fl(cfg.ridgeNoiseBaseKm)} * intensity);
            noiseAmp += amp; noiseAcross += amp * ${fl(cfg.ridgeNoiseAcross)} * lam; noiseWear += amp * wear; oldN += amp * old; combSum += m * edge * old;
            if (n_mass > 0) {
                var wornS = 0.0; if (gAge != 0.0) { wornS = 1.0 - 40.0 / sqrt(1600.0 + gAge); }
                var mAmp = m * edge * A * (${fl(cfg.massifShare)} + ${fl(cfg.massifWornShare)} * wornS);
                if (old > 0.0) { let mc = mAmp * ${fl(cfg.oldComb)} * old; mAmp -= mc; noiseAmp += mc; noiseAcross += mc * ${fl(cfg.ridgeNoiseAcross)} * lam; noiseWear += mc * wear; oldN += mc * old; }
                layerMassif += mAmp; layerMassifWear += mAmp * wear;
            }
        }
        beltsLayer(li, share, layerRelief, stripeAmp, noiseAmp, noiseAcross, fineKeep, noiseWear, layerMassif, layerMassifWear,
                   brkSum, brkW, lamSum, oldS, oldN, combSum, lamS, &warped, &wv, &texture, &vary);
    }
}

/** The rest of a belt layer (belts.js from "the ridges broken here"): the notch, the crests, the ridges and the noise. */
fn beltsLayer(li: i32, share: f32, layerRelief0: f32, stripeAmp0: f32, noiseAmp0: f32, noiseAcross: f32, fineKeep0: f32, noiseWear0: f32,
              layerMassif: f32, layerMassifWear: f32, brkSum: f32, brkW: f32, lamSum: f32, oldS: f32, oldN: f32, combSum: f32, lamS: f32,
              warped: ptr<function, bool>, wv: ptr<function, vec3<f32>>, texture: ptr<function, f32>, vary: ptr<function, f32>) {
    var layerRelief = layerRelief0; var stripeAmp = stripeAmp0; var noiseAmp = noiseAmp0; var fineKeep = fineKeep0; var noiseWear = noiseWear0;
    var notch = 0.0;
    if (brkSum > 0.0) {
        let lam = lamSum / brkW; let sf = R_KM / (${fl(cfg.ridgeBreakSize ?? 1)} * lam);
        notch = (brkSum / brkW) * fadeAt(lam) * sm(${fl(plo)}, ${fl(phi)}, renewed(x * sf + 31.3, y * sf + 12.9, z * sf + 47.7, 2));
        if (layerRelief > 0.0) { layerRelief *= 1.0 - ${fl(cfg.ridgeBreakCrest ?? 0)} * notch; }
        notchMax = max(notchMax, notch);
    }
    relief += share * layerRelief;
    var oldStripes = 0.0; if (stripeAmp > 0.0) { oldStripes = oldS / stripeAmp; }
    var oldNoise = 0.0; if (noiseAmp > 0.0) { oldNoise = oldN / noiseAmp; }
    let layerComb = share * atEdge * combSum;
    if (stripeAmp > 0.0) { fineKeep = fineKeep / stripeAmp; } else { fineKeep = 1.0; }
    var lamL = 0.0;
    if (stripeAmp > 0.0) { lamL = lamS / stripeAmp; } else if (noiseAmp > 0.0) { lamL = noiseAcross / noiseAmp / ${fl(cfg.ridgeNoiseAcross)}; }
    stripeAmp *= share * atEdge;
    var acrossKm = 0.0; if (noiseAmp > 0.0) { acrossKm = noiseAcross / noiseAmp; }
    if (noiseAmp > 0.0) { noiseWear = noiseWear / noiseAmp; } else { noiseWear = 0.0; }
    noiseAmp *= share * atEdge;
    massifAmp += share * atEdge * layerMassif; massifWear += share * atEdge * layerMassifWear;
    if (!(stripeAmp > 0.005 || noiseAmp > 0.002)) { return; }
    let pv = vec3<f32>(px, py, pz);
    if (!*warped) {
        *warped = true;
        let mf = s_meanderF; let mk = ${fl(cfg.stripeMeanderKm / 6371)};
        var dv = vec3<f32>(mk * fbm(o_noise, x * mf + 1.5, y * mf + 4.5, z * mf + 9.5, 2, 0.5),
                           mk * fbm(o_noise, x * mf + 7.5, y * mf + 0.5, z * mf + 3.5, 2, 0.5),
                           mk * fbm(o_noise, x * mf + 4.1, y * mf + 6.1, z * mf + 0.9, 2, 0.5));
        var vs = 0.0; var vv = 0.0;
        if (lamL > 0.0) {
            for (var o = 0; o < ${varyL.length}; o++) {
                let Lk = lamL * bt_VARY_L[o]; let f = fadeAt(Lk);
                if (!(f > 0.0)) { continue; }
                let q = R_KM / Lk; let b = ${fl(cfg.ridgeVaryBend ?? 0)} * f * Lk / R_KM; let s = 13.7 * f32(o);
                dv.x += b * renewedNoise(x * q + 11.3 + s, y * q + 5.9, z * q + 17.7);
                dv.y += b * renewedNoise(x * q + 3.7, y * q + 19.1 + s, z * q + 8.3);
                dv.z += b * renewedNoise(x * q + 23.9, y * q + 7.7, z * q + 1.3 + s);
                let wvv = bt_VARY_W[o] * f;
                vs += wvv * renewedNoise(x * q + 31.1 + s, y * q + 29.3, z * q + 13.9 + s); vv += wvv * wvv;
            }
        }
        let vh = ${fl(cfg.ridgeVaryHeight ?? 0)};
        if (vv > 0.0) { *vary = exp(vh * vs - 0.5 * vh * vh * 0.181 * vv); }
        *wv = pv + plateToWorld(owner(c0), dv);
        let seg = sm(-0.35, 0.3, renewed(x * s_segF + 2.7, y * s_segF + 5.7, z * s_segF + 8.7, 2));
        let cf = ${fl(6371 / 150)};
        *texture = (0.2 + 0.8 * seg) * (0.55 + 0.45 * renewed(x * cf + 3.9, y * cf + 7.3, z * cf + 1.2, 2) * 1.8);
    }
    let oe = ${fl(cfg.oldEven)};
    var tex = *texture; if (oldStripes > 0.0) { tex = tex + (1.0 - tex) * oe * oldStripes; }
    if (oe < 0.0 && tex < 0.0) { tex = 0.0; }
    let lg = ${fl(cfg.stripeLowGain ?? 1)};
    var lows = lg; if (oldStripes > 0.0) { lows = lg - (lg - 1.0) * oldStripes; }
    if (stripeAmp > 0.005) {
        var sv = 0.0;
        if (${!!cfg.stripeCarry}) {
            if (!carried) {
                carried = true;
                carryO = owner(cn);
                var loc: Loc;
                if (carryO >= 0 && moved(carryO)) { loc = locate(toPlate(carryO, pv)); } else { carryO = -1; loc = locate(pv); }
                cr3 = loc.c; cw3 = loc.w;
            }
            sv = broken(st_carriedStripeAt(li, carryO, cr3, cw3, *wv, fineKeep), notch);
        } else {
            sv = broken(st_stripeAt(li, cn, pv, *wv, ${fl(cfg.stripeFineShare)} * fineKeep, ${fl(cfg.stripeFineRatio)}), notch);
        }
        var s2 = sv; if (sv < 0.0) { s2 = lows * sv; }
        stripes += stripeAmp * tex * *vary * s2;
        if (oldStripes > 0.0) { grainNum += stripeAmp * oldStripes * sv; grainDen += stripeAmp * oldStripes; }
    }
    if (noiseAmp > 0.002) {
        let cross = st_crossAt(li, cn, *wv);
        if (cross.y > 0.0) {
            let salt = 7.0 + 5.0 * f32(li);
            var v = rn_bands(x, y, z, cross.x, acrossKm, salt + s_offA, noiseWear);
            if (s_fadeB > 0.0) { v = s_fadeA * v + s_fadeB * rn_bands(x, y, z, cross.x, acrossKm, salt + s_offB, noiseWear); }
            var vn = v; if (notch > 0.0 && v > 0.0) { vn = v * (1.0 - notch); }
            stripes += noiseAmp * *vary * vn;
            if (oldNoise > 0.0) { grainNum += noiseAmp * oldNoise * v; grainDen += noiseAmp * oldNoise; }
            let cw = layerComb * sm(0.05, 0.4, cross.y);
            if (cw > combOld) { combOld = cw; combD = cross.x; }
        }
    }
}
`;
};
