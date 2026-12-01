// synth/land.js in WGSL: the land side's ground — the platform over the land corners, its grain and the far field's
// folds, a flood basalt's pile, a craton's edge, character and grain, the shelf and the coastal plain, the radiating
// dykes — and what the belts then need (the corners' noisy shares, the edge jitter, atEdge).

import { fl } from './pack.js';

export const LAND_WGSL = (cfg) => /* wgsl */`
fn landPart() {
    let e0 = noisy(c0, w0); let e1 = noisy(c1, w1); let e2 = noisy(c2, w2);
    n0 = select(0.0, e0, landAt(c0)); n1 = select(0.0, e1, landAt(c1)); n2 = select(0.0, e2, landAt(c2)); lw = n0 + n1 + n2;
    let cs = vec3<i32>(c0, c1, c2); let ws = vec3<f32>(w0, w1, w2);
    let mc = ${fl(cfg.mountainCurve ?? 0)};
    if (lw > 0.0) {
        if (mc > 0.0) { platform = sl_curvedRead(o_platformKm, cs, vec3<f32>(n0, n1, n2), ws, mc); }
        else { platform = (n0 * F[o_platformKm + c0] + n1 * F[o_platformKm + c1] + n2 * F[o_platformKm + c2]) / lw; }
    } else { platform = ${fl(cfg.continentKm)}; }
    let ph = phaseAt();
    var fg = 0.0; if (ph >= 0.0) { fg = bl(o_farGrain); }
    let platF = s_platF;
    if (fg > 1e-3 && n_farOct > 0) {
        let qx0 = x * platF + 5.1; let qy0 = y * platF + 9.2; let qz0 = z * platF + 2.4;
        let qx = x * s_farF + 5.1; let qy = y * s_farF + 9.2; let qz = z * s_farF + ph * s_farC + 2.4;
        let hy = sqrt((1.0 - fg) * (1.0 - fg) + fg * fg);
        let keep = (1.0 - fg) / hy; let drawn = fg / hy;
        var sum = 0.0; var amp = 1.0;
        for (var k = 0; k < 4; k++) {
            let f = f32(1u << u32(k)); let a = noise3(o_noise, qx0 * f, qy0 * f, qz0 * f);
            if (k < n_farOct) { sum += amp * (keep * a + drawn * noise3(o_noise, qx * f, qy * f, qz * f)); } else { sum += amp * a; }
            amp *= 0.5;
        }
        platform += ${fl(cfg.platformNoiseKm)} * (sum / 1.875) * 1.5;
    } else { platform += ${fl(cfg.platformNoiseKm)} * fbm(o_noise, x * platF + 5.1, y * platF + 9.2, z * platF + 2.4, 4, 0.5) * 1.5; }
    var ff = 0.0; if (ph >= 0.0) { ff = bl(o_farFold); }
    if (ff > 1e-3 && ${fl(cfg.farFoldKm ?? 0)} > 0.0) {
        let lam = ${fl(cfg.farFoldWavelengthKm ?? 1)}; let fd = fadeAt(lam);
        let amp = ${fl(cfg.farFoldKm ?? 0)} * ff * fd; let f = R_KM / lam / ${fl(cfg.farFoldStretch ?? 1)}; let before = platform;
        let fw = s_foldWanderF;
        let wander = ${fl(cfg.farFoldWander ?? 0)} * noise3(o_noise, x * fw + 3.3, y * fw + 17.1, z * fw + 5.9);
        let nv = noise3(o_noise, x * f + 13.7, y * f + 4.2, z * f + ph / lam + wander + 8.9); let fold = amp * 1.4 * nv;
        foldCue = ff * fd * max(-1.0, min(1.0, 1.4 * nv));
        if (fold > 0.0) { platform += fold; } else { platform += fold * sm(0.04, 0.3, before); }
        if (platform < 0.04 && platform < before) { platform = min(before, 0.04); }
        foldLow = min(0.0, platform - before);
    }
    let lipFeather = ${fl(cfg.lipFeatherKm ?? 0)};
    let lk0 = F[o_lipKm + c0]; let lk1 = F[o_lipKm + c1]; let lk2 = F[o_lipKm + c2];
    if (lipFeather > 0.0) {
        let a0 = select(0.0, n0, lk0 > 0.0); let a1 = select(0.0, n1, lk1 > 0.0); let a2 = select(0.0, n2, lk2 > 0.0); let aw = a0 + a1 + a2;
        lipTop = select(0.0, (a0 * lk0 + a1 * lk1 + a2 * lk2) / aw, aw > 0.0);
    } else { lipTop = select(0.0, (n0 * lk0 + n1 * lk1 + n2 * lk2) / lw, lw > 0.0); }
    if (lipTop > 0.002) {
        var feather = 1.0;
        if (lipFeather > 0.0) {
            let ef = s_lipEdgeF;
            let inside = (n0 * (F[o_lipEdgeKm + c0] - F[o_lipOutKm + c0]) + n1 * (F[o_lipEdgeKm + c1] - F[o_lipOutKm + c1]) + n2 * (F[o_lipEdgeKm + c2] - F[o_lipOutKm + c2])) / lw
                + ${fl(cfg.lipEdgeNoiseKm ?? 0)} * 1.6 * fbm(o_noise, x * ef + 4.7, y * ef + 9.3, z * ef + 1.9, 3, 0.5);
            feather = sm(0.0, lipFeather, inside);
        }
        lipPile = lipTop * feather;
        let worn = (n0 * F[o_lipWornKm + c0] + n1 * F[o_lipWornKm + c1] + n2 * F[o_lipWornKm + c2]) / lw; let pw = worn / max(0.15, lipTop);
        lipKeep = lipPile * (1.0 - ${fl(cfg.lipWearFloor)} * min(1.0, pw)) * (1.0 - sm(1.0, 1.5, pw));
        lipAge = worn / ${fl(cfg.lipWearKmPerMyr)};
        if (!(lipFeather > 0.0)) { platform += lipKeep; }
    }
    landCraton();
    var shelfV = 0.0; var plainV = 0.0; var mat = 0.0;
    if (coastROk) { shelfV = shelfR; plainV = plainR; mat = matureR; } else { shelfV = bl(o_shelfKm); plainV = bl(o_plainKm); mat = bl(o_maturity); }
    if (coast < shelfV) { ramp = 0.0; } else { ramp = sm(0.0, 1.0, (coast - shelfV) / max(1.0, plainV)); }
    let buried = mat * (1.0 - sm(shelfV, shelfV + plainV, coast));
    dcoast = coast; dshelf = shelfV; dplain = plainV; shelf = shelfV;
    if (coast < shelfV) { h = ${fl(cfg.shelfEdgeKm)} * (1.0 - coast / shelfV); } else { h = platform * ramp; }
    if (n_lp_count > 0 && ramp > 0.0 && lw > 0.0) {
        let outv = (n0 * (F[o_lipOutKm + c0] - F[o_lipEdgeKm + c0]) + n1 * (F[o_lipOutKm + c1] - F[o_lipEdgeKm + c1]) + n2 * (F[o_lipOutKm + c2] - F[o_lipEdgeKm + c2])) / lw;
        var keepShare = 1.0;
        if (lipPile > 0.002) { keepShare = 1.0 - lipKeep / lipPile; } else if (lipTop > 0.002) { keepShare = 1.0 - lipKeep / lipTop; }
        let show = ramp * sm(-${fl(cfg.dykeInKm)}, ${fl(cfg.dykeOutKm)}, outv) * keepShare;
        if (show > 0.0) {
            let dk = show * lp_dykeAt(owner(c0), vec3<f32>(x, y, z), o_noise);
            if (dk != 0.0) { if (dk > 0.0) { h = h + dk; } else { h = softFloor(h, h + dk, floorFor(h + dk), ${fl(cfg.landFloorSoftKm ?? 0)}); } }
        }
    }
    let nsum = e0 + e1 + e2;
    nt0 = e0 / nsum; nt1 = e1 / nsum; nt2 = e2 / nsum;
    let bf = s_blendF;
    jitter = ${fl(cfg.edgeJitter)} * fbm(o_noise, x * bf + 6.2, y * bf + 1.9, z * bf + 4.4, 3, 0.5) * 1.6;
    atEdge = sm(0.0, 40.0, coast) * (1.0 - buried);
}

/** The craton here (land.js's middle): its edge line, rim, foreland, character and grain. */
fn landCraton() {
    var useR = false; var cDepth = 0.0;
    let hasR = anchored && cr_hasRaster(o);
    if (hasR) { useR = cr_depthR(o, rr.x) > NAN_T && cr_depthR(o, rr.y) > NAN_T && cr_depthR(o, rr.z) > NAN_T; }
    if (useR) { cDepth = rrw.x * cr_depthR(o, rr.x) + rrw.y * cr_depthR(o, rr.y) + rrw.z * cr_depthR(o, rr.z); }
    else if (anchored && !hasR) { cDepth = -2000.0; }
    else { cDepth = w0 * cr_depthW(c0) + w1 * cr_depthW(c1) + w2 * cr_depthW(c2); }
    var cells = 0.0;
    if (lw > 0.0) { cells = (n0 * F[o_craton + c0] + n1 * F[o_craton + c1] + n2 * F[o_craton + c2]) / lw; }
    if (!(cDepth > -200.0 || cells > 0.0)) { return; }
    var cLoad = 0.0; var cPatch = 0.0;
    if (useR) {
        cLoad = rrw.x * cr_loadR(o, rr.x) + rrw.y * cr_loadR(o, rr.y) + rrw.z * cr_loadR(o, rr.z);
        cPatch = max(cr_patchR(o, rr.x), max(cr_patchR(o, rr.y), cr_patchR(o, rr.z)));
    } else {
        cLoad = w0 * cr_loadW(c0) + w1 * cr_loadW(c1) + w2 * cr_loadW(c2);
        cPatch = max(cr_patchW(c0), max(cr_patchW(c1), cr_patchW(c2)));
    }
    let cf = s_cratF;
    let crN = cDepth + ${fl(cfg.cratonEdgeNoiseKm)} * fbm(o_noise, x * cf + 9.1, y * cf + 3.7, z * cf + 5.3, 3, 0.5) * 1.5;
    let whole = sm(0.5 * ${fl(cfg.cratonScrapKm)}, 1.5 * ${fl(cfg.cratonScrapKm)}, cPatch);
    let before = platform;
    shieldS = sm(-${fl(cfg.cratonBlendKm)}, ${fl(cfg.cratonBlendKm)}, crN) * whole;
    platform += ${fl(cfg.cratonKm - cfg.continentKm)} * (shieldS - cells);
    rimFade = 1.0 - whole * sm(${fl(cfg.cratonRimInKm)}, ${fl(cfg.cratonRimOutKm)}, crN);
    if (cLoad > 0.002) {
        let xf = (crN - ${fl(cfg.forelandFromKm)}) / ${fl(cfg.forelandAlphaKm)};
        var f = 0.0;
        if (xf <= 0.0) { f = sm(-${fl(cfg.cratonBlendKm)}, ${fl(cfg.forelandFromKm)}, crN); } else { f = exp(-xf) * cos(xf); }
        platform -= whole * cLoad * select(${fl(cfg.forebulgeGain)} * f, f, f > 0.0);
    }
    if (shieldS > 0.01) {
        var cT = c0; var cW = -1.0;
        if (F[o_craton + c0] != 0.0 && w0 > cW) { cW = w0; cT = c0; }
        if (F[o_craton + c1] != 0.0 && w1 > cW) { cW = w1; cT = c1; }
        if (F[o_craton + c2] != 0.0 && w2 > cW) { cW = w2; cT = c2; }
        let ch = cr_character(I[o_terrane + cT]); let k = ${fl(cfg.cratonCharacter)} * shieldS;
        let rho = min(1.0, max(0.0, crN / max(1.0, cPatch)));
        let sf = s_shapeF;
        if (ch.kind != 0) {
            let form = sm(0.1, 0.8, rho + 0.3 * 1.6 * fbm(o_noise, x * sf + ch.salt, y * sf + 2.3 * ch.salt, z * sf + 5.5, 3, 0.5));
            platform += k * ch.amp * select(-${fl(cfg.cratonSagKm)}, ${fl(cfg.cratonSwellKm)}, ch.kind > 0) * form;
        } else { platform += k * ch.amp * ${fl(cfg.cratonFlatKm)} * 1.6 * fbm(o_noise, x * sf + ch.salt, y * sf + 4.1, z * sf + 2.3 * ch.salt, 3, 0.5); }
        if (s_grainShow > 0.0) {
            let ax = cr_acrossW(cT); let gs = ${fl(cfg.cratonGrainStretch ?? 1)};
            let f = s_grainF / gs;
            let s = (x * ax.x + y * ax.y + z * ax.z) * (gs - 1.0) * f;
            let ridge = 0.7 - 2.0 * abs(noise3(o_noise, x * f + s * ax.x + 3.3, y * f + s * ax.y + 8.8, z * f + s * ax.z + 1.1));
            platform += k * ${fl(cfg.cratonGrainKm)} * s_grainShow * sm(0.0, 150.0, crN) * ridge;
            keelCue = 1.0 + floor(126.0 * max(0.0, min(1.0, (ridge + 1.3) / 2.0)) + 0.5);
        }
    }
    if (platform < 0.04 && before >= 0.04) { platform = 0.04; }
}
`;
