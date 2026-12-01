// FastNoise (core/fast-noise.js) in WGSL, in f32: the same permutation from the same seed, the same arithmetic. Each
// noise's tables are packed by packNoise (perm then 3 × (perm % 12), 512 each, in I); the shader passes its offset.

import { FastNoise } from '../../core/fast-noise.js';

/** Pack a FastNoise of `seed` under `name` (o_<name> in the shader). */
export function packNoise(P, name, seed) {
    const n = new FastNoise(seed), a = new Int32Array(1024);
    a.set(n.perm, 0); a.set(n.pm3, 512);
    return P.i(name, a);
}

export const NOISE_WGSL = /* wgsl */`
var<private> GRAD: array<f32, 36> = array<f32, 36>(1., 1., 0., -1., 1., 0., 1., -1., 0., -1., -1., 0., 1., 0., 1., -1., 0., 1., 1., 0., -1., -1., 0., -1., 0., 1., 1., 0., -1., 1., 0., 1., -1., 0., -1., -1.);

fn noise3(nb: i32, x: f32, y: f32, z: f32) -> f32 {
    let F3 = 1.0 / 3.0; let H = 1.0 / 6.0;
    let s = (x + y + z) * F3;
    let i = floor(x + s); let j = floor(y + s); let k = floor(z + s);
    let t = (i + j + k) * H;
    let x0 = x - i + t; let y0 = y - j + t; let z0 = z - k + t;
    var i1 = 0; var j1 = 0; var k1 = 0; var i2 = 0; var j2 = 0; var k2 = 0;
    if (x0 >= y0) {
        if (y0 >= z0) { i1 = 1; i2 = 1; j2 = 1; } else if (x0 >= z0) { i1 = 1; i2 = 1; k2 = 1; } else { k1 = 1; i2 = 1; k2 = 1; }
    } else {
        if (y0 < z0) { k1 = 1; j2 = 1; k2 = 1; } else if (x0 < z0) { j1 = 1; j2 = 1; k2 = 1; } else { j1 = 1; i2 = 1; j2 = 1; }
    }
    let x1 = x0 - f32(i1) + H; let y1 = y0 - f32(j1) + H; let z1 = z0 - f32(k1) + H;
    let x2 = x0 - f32(i2) + 2.0 * H; let y2 = y0 - f32(j2) + 2.0 * H; let z2 = z0 - f32(k2) + 2.0 * H;
    let x3 = x0 - 1.0 + 3.0 * H; let y3 = y0 - 1.0 + 3.0 * H; let z3 = z0 - 1.0 + 3.0 * H;
    let ii = i32(i) & 255; let jj = i32(j) & 255; let kk = i32(k) & 255;
    let P = nb; let M = nb + 512;
    var n = 0.0;
    var a = 0.6 - x0 * x0 - y0 * y0 - z0 * z0;
    if (a > 0.0) { a *= a; let g = I[M + ii + I[P + jj + I[P + kk]]]; n += a * a * (GRAD[g] * x0 + GRAD[g + 1] * y0 + GRAD[g + 2] * z0); }
    var b = 0.6 - x1 * x1 - y1 * y1 - z1 * z1;
    if (b > 0.0) { b *= b; let g = I[M + ii + i1 + I[P + jj + j1 + I[P + kk + k1]]]; n += b * b * (GRAD[g] * x1 + GRAD[g + 1] * y1 + GRAD[g + 2] * z1); }
    var c = 0.6 - x2 * x2 - y2 * y2 - z2 * z2;
    if (c > 0.0) { c *= c; let g = I[M + ii + i2 + I[P + jj + j2 + I[P + kk + k2]]]; n += c * c * (GRAD[g] * x2 + GRAD[g + 1] * y2 + GRAD[g + 2] * z2); }
    var d = 0.6 - x3 * x3 - y3 * y3 - z3 * z3;
    if (d > 0.0) { d *= d; let g = I[M + ii + 1 + I[P + jj + 1 + I[P + kk + 1]]]; n += d * d * (GRAD[g] * x3 + GRAD[g + 1] * y3 + GRAD[g + 2] * z3); }
    return 32.0 * n;
}

fn fbm(nb: i32, x: f32, y: f32, z: f32, octaves: i32, persistence: f32) -> f32 {
    var sum = 0.0; var mx = 0.0; var amp = 1.0;
    for (var o = 0; o < octaves; o++) {
        let f = f32(1u << u32(o));
        sum += amp * noise3(nb, x * f, y * f, z * f); mx += amp; amp *= persistence;
    }
    return sum / mx;
}

fn sm(a: f32, b: f32, x: f32) -> f32 { let t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
fn isnum(v: f32) -> bool { return v > -1.0e38; }
`;
