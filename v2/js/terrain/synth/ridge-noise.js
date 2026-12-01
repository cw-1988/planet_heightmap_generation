// The ridge noise (surfaceRange's belts): simplex noise drawn out along a belt's strike.

import { R } from './util.js';

/**
 * Simplex noise drawn out along a belt's strike (developer, 8b round 5): read at the distance across the belt, s (km,
 * stripes.js crossAt — fast), and at the point in the crust's frame (slow), so a feature is ridgeNoiseStretch times longer
 * along the belt than across it and bends with the front. Its features are `across` km across (ridgeNoiseAcross × the
 * belt kind's ridge wavelength), then halves and quarters of that, each faded where the mesh cannot show it; about −1…+1.
 * Both coordinates belong to the crust: the noise rides with the range. `salt` gives each belt layer a noise of its own.
 */
/** The ridge noise at its scales (cfg.ridgeNoiseScales: its own, much larger and much smaller — none given: its own
 *  alone), weighted, their sum kept to one scale's spread. PR #83's R3, owner 2026-10-28. */
export function ridgeNoiseBands(noise, cfg, fade, x, y, z, d, across, salt, wear = 0) {
    const S = cfg.ridgeNoiseScales, W = cfg.ridgeNoiseWeights;
    if (!S?.length) return ridgeNoise(noise, cfg, fade, x, y, z, d, across, salt, wear);
    let v = 0, w2 = 0;
    for (let b = 0; b < S.length; b++) {
        v += W[b] * ridgeNoise(noise, cfg, fade, x, y, z, d, across * S[b], S[b] === 1 ? salt : salt + 17.3 * (b + 1), wear);
        w2 += W[b] * W[b];
    }
    return v / Math.sqrt(w2);
}
export function ridgeNoise(noise, cfg, fade, x, y, z, d, across, salt, wear = 0) {
    const alongF = R / (across * cfg.ridgeNoiseStretch);
    let v = 0, amp = 1, norm = 0;
    for (let o = 0, f = 1; o < cfg.ridgeNoiseOctaves; o++, f *= 2) {
        norm += amp;
        const lam = 1.5 * across / f, show = fade(lam) * (wear ? Math.exp(-wear / (lam * lam)) : 1);   // (a simplex feature's wavelength ≈ 1.5 of its units; worn: see crestSpreadKm)
        if (show > 0) {
            const u = d / across * f, a = alongF * f;
            // (d moves the point fast along a fixed direction in noise space, the position slowly in every direction)
            v += amp * show * noise.noise3D(x * a + 0.6 * u + salt + 3.1 * o, y * a + 0.64 * u + 1.7 * salt, z * a + 0.48 * u + 0.3 * salt);
        }
        amp *= 0.5;
    }
    return 1.4 * v / norm;
}
