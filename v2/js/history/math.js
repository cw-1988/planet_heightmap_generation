// The history's own exp, ln, tanh, sin and cos: only + − × ÷ and the float's bits, which every browser does alike
// (Math.exp and Math.cos may differ in the last bit between engines, and one flipped tie changes a whole history).

const LN2 = 0.6931471805599453, INV_LN2 = 1.4426950408889634;
const F = new Float64Array(1), U = new Uint32Array(F.buffer);   // (little endian on every platform the app runs on)

/** 2^k for an integer k, straight from the bits. */
function pow2(k) {
    if (k > 1023) return Infinity;
    if (k < -1022) return 0;
    U[0] = 0; U[1] = (k + 1023) << 20;
    return F[0];
}
export function exp(x) {
    if (x !== x) return NaN;
    if (x > 709) return Infinity;
    if (x < -745) return 0;
    const k = Math.round(x * INV_LN2), r = x - k * LN2;
    // (|r| ≤ ln2/2: Taylor to r^13, well under a float's precision)
    let s = 1, t = 1;
    for (let i = 1; i <= 13; i++) { t *= r / i; s += t; }
    return k < -1000 ? s * pow2(k + 60) * pow2(-60) : s * pow2(k);
}
export function ln(x) {
    if (!(x > 0)) return x === 0 ? -Infinity : NaN;
    if (x === Infinity) return Infinity;
    F[0] = x;
    let e = ((U[1] >>> 20) & 0x7ff) - 1023;
    if (e === -1023) { F[0] = x * 18014398509481984; e = ((U[1] >>> 20) & 0x7ff) - 1023 - 54; }   // (subnormals: ×2^54 first)
    U[1] = (U[1] & 0x800fffff) | (1023 << 20);
    let m = F[0];                                  // (1 ≤ m < 2)
    if (m > 1.4142135623730951) { m /= 2; e++; }
    const s = (m - 1) / (m + 1), s2 = s * s;
    let sum = 0, p = s;
    for (let i = 1; i <= 25; i += 2) { sum += p / i; p *= s2; }
    return 2 * sum + e * LN2;
}
export function tanh(x) {
    if (x > 20) return 1;
    if (x < -20) return -1;
    const e = exp(2 * x);
    return (e - 1) / (e + 1);
}
const PI = Math.PI, HALF_PI = PI / 2;
function sinCore(r) { const r2 = r * r; let t = r, s = r; for (let i = 1; i <= 8; i++) { t *= -r2 / ((2 * i) * (2 * i + 1)); s += t; } return s; }
function cosCore(r) { const r2 = r * r; let t = 1, s = 1; for (let i = 1; i <= 8; i++) { t *= -r2 / ((2 * i - 1) * (2 * i)); s += t; } return s; }
export function sin(x) {
    const q = Math.round(x / HALF_PI), r = x - q * HALF_PI, k = ((q % 4) + 4) % 4;
    return k === 0 ? sinCore(r) : k === 1 ? cosCore(r) : k === 2 ? -sinCore(r) : -cosCore(r);
}
export function cos(x) { return sin(x + HALF_PI); }

/** Great-circle km between two points given in degrees (R 6371 km), by the haversine with the history's own trig. */
export function arcKm(lat1, lon1, lat2, lon2) {
    const D = PI / 180, a = sin((lat2 - lat1) * D / 2), b = sin((lon2 - lon1) * D / 2);
    const h = a * a + cos(lat1 * D) * cos(lat2 * D) * b * b;
    return 2 * 6371 * asinSqrt(Math.min(1, h));
}
/** asin(√h) by Newton on sin (Math.sqrt is exact in every engine). */
function asinSqrt(h) {
    const s = Math.sqrt(h);
    let y = s < 0.7 ? s : HALF_PI - Math.sqrt(2 * (1 - s));
    for (let i = 0; i < 6; i++) { const c = cos(y); if (c === 0) break; y -= (sin(y) - s) / c; }
    return y;
}
