// synth/ridge-noise.js in WGSL: the ridge noise drawn out along a belt's strike, at its scales (ridgeNoiseBands).
// Needs NOISE_WGSL and fadeAt (gpu/common.js) in the same shader; cfg's numbers are literals.

import { fl } from './pack.js';

export const RIDGE_NOISE_WGSL = (cfg) => {
    const S = cfg.ridgeNoiseScales ?? [], W = cfg.ridgeNoiseWeights ?? [];
    let bands = '';
    if (!S.length) bands = 'return rn_one(x, y, z, d, across, salt, wear);';
    else {
        const w2 = W.reduce((s, w) => s + w * w, 0);
        bands = 'var v = 0.0;\n' + S.map((s, b) =>
            `    v += ${fl(W[b])} * rn_one(x, y, z, d, across * ${fl(s)}, salt${s === 1 ? '' : ' + ' + fl(17.3 * (b + 1))}, wear);`).join('\n')
            + `\n    return v / ${fl(Math.sqrt(w2))};`;
    }
    return /* wgsl */`
fn rn_one(x: f32, y: f32, z: f32, d: f32, across: f32, salt: f32, wear: f32) -> f32 {
    let alongF = R_KM / (across * ${fl(cfg.ridgeNoiseStretch)});
    var v = 0.0; var amp = 1.0; var norm = 0.0; var f = 1.0;
    for (var o = 0; o < ${cfg.ridgeNoiseOctaves | 0}; o++) {
        norm += amp;
        let lam = 1.5 * across / f;
        var show = fadeAt(lam); if (wear != 0.0) { show *= exp(-wear / (lam * lam)); }
        if (show > 0.0) {
            let u = d / across * f; let a = alongF * f;
            v += amp * show * noise3(o_noise, x * a + 0.6 * u + salt + 3.1 * f32(o), y * a + 0.64 * u + 1.7 * salt, z * a + 0.48 * u + 0.3 * salt);
        }
        amp *= 0.5; f *= 2.0;
    }
    return 1.4 * v / norm;
}
fn rn_bands(x: f32, y: f32, z: f32, d: f32, across: f32, salt: f32, wear: f32) -> f32 {
    ${bands}
}
`;
};
