// The terrain on the satellite picture (terrain-look.js) on the GPU (WebGPU), when the page's Use the GPU switch is on:
// the land's surroundings (boxStats: the box passes, each pixel's sum), the rivers' ribbons (riparian: a segment an
// invocation, each pixel the most of what covers it) and every land pixel's tints (lookRows: one invocation a pixel), in
// f32 — so a pixel may differ from the workers' by a step of its colour, and from one GPU to another; never in what it
// shows. What reads the picture whole stays on the CPU (lookSetup: the heights at the climate's pixels, the rivers'
// segments). The kernels compile in the background (gpu-surface.js pipelineFor: GpuNotReady until then); no WebGPU, a
// kernel compiling, too big a picture or any failure throws, and the caller draws on the workers instead.

import { COVER } from './finish-config.js';
import { toLin } from './finish-cover.js';
import { lookSetup } from './terrain-look.js';
import { gpuDevice, pipelineFor, GpuNotReady } from '../terrain/gpu-surface.js';
import { FastNoise } from '../core/fast-noise.js';
import { NOISE_WGSL } from '../terrain/gpu/noise.js';

const WG = 64;
const HI = 1024, HF = 512;            // (the header's place in I, after the noise's tables; in F, after LUT and STEP)

/** A WGSL float literal. */
const fl = v => { const s = String(v); return /[.e]/.test(s) ? s : s + '.0'; };
const v3 = a => `vec3<f32>(${a.map(fl).join(', ')})`;

const INDEX = /* wgsl */`
fn gidx(wid: vec3<u32>, nwg: vec3<u32>, li: u32) -> u32 { return (wid.y * nwg.x + wid.x) * ${WG}u + li; }
const PI = 3.141592653589793;`;
const MAIN = `@compute @workgroup_size(${WG}) fn main(@builtin(workgroup_id) wid: vec3<u32>, @builtin(num_workgroups) nwg: vec3<u32>, @builtin(local_invocation_index) li: u32)`;
// (the header: I[HI…] cw, ch, mOct, lakeR, ry, flags (1 flow, 2 young, 4 ripSat, 8 lakes), nSeg, Q; F[HF…] pxKm, dU)
const HEAD = /* wgsl */`
fn cw() -> i32 { return I[${HI}]; }
fn ch() -> i32 { return I[${HI + 1}]; }
fn nQ() -> u32 { return u32(I[${HI + 7}]); }`;

const kernels = new Map();
/** The kernels' WGSL for K (COVER's numbers written in: K changes only with the code). */
function kernelsFor(K) {
    let k = kernels.get(K);
    if (k) return k;
    const boxInit = /* wgsl */`
@group(0) @binding(0) var<storage, read> I: array<i32>;
@group(0) @binding(1) var<storage, read> pix: array<vec4<u32>>;
@group(0) @binding(2) var<storage, read_write> S: array<f32>;
${INDEX}${HEAD}
${MAIN} {
    let i = gidx(wid, nwg, li); let Q = nQ();
    if (i >= Q) { return; }
    let p = pix[i];
    if ((p.x & 1u) != 0u) { let x = max(0.0, bitcast<f32>(p.w)); S[i] = x; S[Q + i] = x * x; S[2u * Q + i] = 1.0; }
    else { S[i] = 0.0; S[Q + i] = 0.0; S[2u * Q + i] = 0.0; }
}`;
    // (a row's box: its radius K.valleyKm by the row's own width, wrapping east–west; from the first three planes into the
    // next three)
    const boxRow = /* wgsl */`
@group(0) @binding(0) var<storage, read> F: array<f32>;
@group(0) @binding(1) var<storage, read> I: array<i32>;
@group(0) @binding(2) var<storage, read_write> S: array<f32>;
${INDEX}${HEAD}
${MAIN} {
    let i = gidx(wid, nwg, li); let Q = nQ();
    if (i >= Q) { return; }
    let w = cw(); let y = i32(i) / w; let x = i32(i) - y * w; let o = y * w;
    let cl = max(0.05, cos((0.5 - (f32(y) + 0.5) / f32(ch())) * PI));
    let r = min(w >> 2u, max(1, i32(floor(${fl(K.valleyKm)} / (F[${HF}] * cl) + 0.5))));
    var a = 0.0; var b = 0.0; var c = 0.0;
    for (var d = -r; d <= r; d++) {
        var xx = x + d; if (xx < 0) { xx += w; } if (xx >= w) { xx -= w; }
        let j = u32(o + xx); a += S[j]; b += S[Q + j]; c += S[2u * Q + j];
    }
    S[3u * Q + i] = a; S[4u * Q + i] = b; S[5u * Q + i] = c;
}`;
    // (a column's box: ry rows each way, within the picture; from the second three planes back into the first)
    const boxCol = /* wgsl */`
@group(0) @binding(0) var<storage, read> I: array<i32>;
@group(0) @binding(1) var<storage, read_write> S: array<f32>;
${INDEX}${HEAD}
${MAIN} {
    let i = gidx(wid, nwg, li); let Q = nQ();
    if (i >= Q) { return; }
    let w = cw(); let h = ch(); let y = i32(i) / w; let x = i32(i) - y * w; let ry = I[${HI + 4}];
    var a = 0.0; var b = 0.0; var c = 0.0;
    for (var yy = max(0, y - ry); yy <= min(h - 1, y + ry); yy++) {
        let j = u32(yy * w + x) + 3u * Q; a += S[j]; b += S[Q + j]; c += S[2u * Q + j];
    }
    S[i] = a; S[Q + i] = b; S[2u * Q + i] = c;
}`;
    // (a river segment's ribbon (terrain-look.js riparian's stamp), each land pixel it reaches kept at the most that covers
    // it: the bits of a float ≥ 0 order as the float does)
    const seg = /* wgsl */`
@group(0) @binding(0) var<storage, read> F: array<f32>;
@group(0) @binding(1) var<storage, read> I: array<i32>;
@group(0) @binding(2) var<storage, read> pix: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> G: array<f32>;
@group(0) @binding(4) var<storage, read_write> rip: array<atomic<u32>>;
${INDEX}${HEAD}
fn sm(a: f32, b: f32, x: f32) -> f32 { let t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
${MAIN} {
    let s = gidx(wid, nwg, li);
    if (s >= u32(I[${HI + 6}])) { return; }
    let w = cw(); let h = ch(); let pxKm = F[${HF}];
    let ax = G[6u * s]; let ay = G[6u * s + 1u]; let bx = G[6u * s + 2u]; let by = G[6u * s + 3u]; let widthKm = G[6u * s + 4u]; let weight = G[6u * s + 5u];
    let yMid = 0.5 * (ay + by); let cl = max(0.05, cos((0.5 - (yMid + 0.5) / f32(h)) * PI)); let kx = pxKm * cl; let ky = pxKm;
    let hw = 0.5 * widthKm; let reach = ${fl(K.ripSpread)} * hw + 0.75 * pxKm; let cover = weight * min(1.0, (widthKm + 0.3 * pxKm) / pxKm);
    let y0 = max(0, i32(floor(min(ay, by) - reach / ky))); let y1 = min(h - 1, i32(ceil(max(ay, by) + reach / ky)));
    let x0 = i32(floor(min(ax, bx) - reach / kx)); let x1 = i32(ceil(max(ax, bx) + reach / kx));
    let dx = (bx - ax) * kx; let dy = (by - ay) * ky; let L2 = dx * dx + dy * dy;
    for (var y = y0; y <= y1; y++) {
        for (var xx = x0; xx <= x1; xx++) {
            let x = ((xx % w) + w) % w; let i = u32(y * w + x);
            if ((pix[i].x & 1u) == 0u) { continue; }
            let px = (f32(xx) + 0.5 - ax) * kx; let py = (f32(y) + 0.5 - ay) * ky;
            var t = 0.0; if (L2 > 0.0) { t = clamp((px * dx + py * dy) / L2, 0.0, 1.0); }
            let v = cover * sm(reach, 0.0, length(vec2<f32>(px - t * dx, py - t * dy)));
            if (v > 0.0) { atomicMax(&rip[i], bitcast<u32>(v)); }
        }
    }
}`;
    const ln = a => v3(a.map(Math.log)), lin = a => v3(a.map(toLin));
    const look = /* wgsl */`
@group(0) @binding(0) var<storage, read> F: array<f32>;
@group(0) @binding(1) var<storage, read> I: array<i32>;
@group(0) @binding(2) var<storage, read> pix: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> S: array<f32>;
@group(0) @binding(4) var<storage, read> rip: array<u32>;
@group(0) @binding(5) var<storage, read> tex: array<u32>;
@group(0) @binding(6) var<storage, read_write> outC: array<u32>;
${INDEX}${HEAD}
${NOISE_WGSL}
fn byteAt(k: u32) -> u32 { return (tex[k >> 2u] >> ((k & 3u) * 8u)) & 255u; }
fn hAt(i: i32) -> f32 { return bitcast<f32>(pix[u32(i)].w); }
fn toSrgb(v: f32) -> u32 {
    var lo = 0u; var hi = 255u;
    while (lo < hi) { let mid = (lo + hi) >> 1u; if (v >= F[256u + mid]) { lo = mid + 1u; } else { hi = mid; } }
    return lo;
}
fn ridged(x: f32, y: f32, z: f32, mOct: i32) -> f32 {
    var s = 0.0; var a = 1.0; var t = 0.0; var f = ${fl(6371 / K.mtnTextureKm)};
    for (var o = 0; o < mOct; o++) { let v = 1.0 - abs(noise3(0, f * x + 11.3, f * y - 7.1, f * z + 3.9)); s += a * v * v; t += a; a *= 0.5; f *= 2.0; }
    return s / t;
}
${MAIN} {
    let i = gidx(wid, nwg, li); let Q = nQ();
    if (i >= Q) { return; }
    let p = pix[i];
    if ((p.x & 1u) == 0u) { outC[i] = 0u; outC[Q + i] = 0u; outC[2u * Q + i] = 0u; return; }
    let w = cw(); let h = ch(); let flags = I[${HI + 5}]; let pxKm = F[${HF}]; let dU = F[${HF + 1}];
    let y = i32(i) / w; let x = i32(i) - y * w;
    let lat = (0.5 - (f32(y) + 0.5) / f32(h)) * PI; let cl = max(0.05, cos(lat)); let sl = sin(lat); let pole = select(-1.0, 1.0, lat >= 0.0);
    let lon = ((f32(x) + 0.5) / f32(w) - 0.5) * 2.0 * PI; let cosL = cos(lon); let sinL = sin(lon);
    let up = max(0, y - 1) * w; let dn = min(h - 1, y + 1) * w; let row = y * w; let hC = bitcast<f32>(p.w);
    // (the land's surroundings: the mean and spread of its heights over K.valleyKm)
    let n = S[2u * Q + i]; var mean = 0.0; var sd = 0.0;
    if (n > 0.0) { mean = S[i] / n; sd = sqrt(max(0.0, S[Q + i] / n - mean * mean)); }
    // the slope (m per km) and the way it faces
    let ge = (hAt(row + select(x + 1, 0, x + 1 == w)) - hAt(row + select(x - 1, w - 1, x == 0))) / (2.0 * pxKm * cl); let gn = (hAt(up + x) - hAt(dn + x)) / (2.0 * pxKm);
    let slope = 1000.0 * sqrt(ge * ge + gn * gn);
    // the place's dryness and cold
    let T = f32((i32(p.y << 16u)) >> 16u) / 100.0; let wet = f32(p.y >> 16u) / max(60.0, 300.0 + 55.0 * T);
    let dry = 1.0 - sm(0.25, 1.0, wet); let cold = sm(3.0, -6.0, T);
    let rugged = max(sm(${fl(K.rockRelief[0])}, ${fl(K.rockRelief[1])}, sd), sm(${fl(K.rockSlope[0])}, ${fl(K.rockSlope[1])}, slope));
    let rock = ${fl(K.rockMax)} * rugged * (${fl(K.rockExposure)} + (1.0 - ${fl(K.rockExposure)}) * max(dry, cold));
    var facing = 0.0;
    if (slope > 1e-3) { facing = (-gn * pole * 1000.0 / slope) * sm(${fl(K.aspectSlope[0])}, ${fl(K.aspectSlope[1])}, slope); }
    let valley = clamp((mean - hC) / ${fl(K.valleyKmPerFull)}, -1.0, 1.0);
    let lean = dry * (${fl(K.aspectShare)} * facing + ${fl(K.valleyShare)} * valley);
    let tint = select(${ln(K.barerTint)}, ${ln(K.greenerTint)}, lean >= 0.0); let a = abs(lean);
    // the flow texture
    var fo = 0.0;
    if ((flags & 1) != 0) {
        fo = ${fl(K.flowOpacity)} * sm(${fl(Math.log10(K.flowAreaKm2[0]))}, ${fl(Math.log10(K.flowAreaKm2[1]))}, bitcast<f32>(p.z));
        let fg = ${fl(6371 / K.flowGrainKm)};
        if (fo > 0.0) { fo *= max(0.0, 1.0 + ${fl(K.flowGrain)} * fbm(0, fg * cl * cosL - 4.1, fg * cl * sinL + 6.3, fg * sl + 2.2, 2, 0.5) / 0.3); }
    }
    // the mountains' texture
    let M = max(sm(${fl(K.mtnRelief[0])}, ${fl(K.mtnRelief[1])}, sd), ${fl(K.mtnHigh)} * sm(${fl(K.mtnHeightKm[0])}, ${fl(K.mtnHeightKm[1])}, hC));
    var dShade = 1.0; var crest = 0.0;
    if (M > 0.01) {
        let mOct = I[${HI + 2}];
        let px = cl * cosL; let py = cl * sinL; let pz = sl;
        let ex = -sinL; let ey = cosL; let nx = -sl * cosL; let ny = -sl * sinL; let nz = cl;
        let r0 = ridged(px, py, pz, mOct); let rE = ridged(px + dU * ex, py + dU * ey, pz, mOct); let rN = ridged(px + dU * nx, py + dU * ny, pz + dU * nz, mOct);
        let amp = ${fl(K.mtnReliefKm)} * M; let gE = amp * (rE - r0) / (dU * 6371.0); let gN = amp * (rN - r0) / (dU * 6371.0);
        let sx = -${fl(K.mtnExaggeration)} * gE; let sy = -${fl(K.mtnExaggeration)} * gN; let len = sqrt(sx * sx + sy * sy + 1.0);
        let Lu = 0.7071067811865476;
        dShade = clamp((sx * -0.5 + sy * 0.5 + Lu) / len / Lu, 0.55, 1.35);
        crest = ${fl(K.mtnCrestRock)} * M * sm(0.45, 0.85, r0);
    }
    // the mountains' tone
    var yg = 1.0; if ((flags & 2) != 0) { yg = f32((p.x >> 16u) & 255u) / 255.0; }
    let tone = ${fl(K.mtnTone)} * M * (${fl(K.mtnToneOld)} + (1.0 - ${fl(K.mtnToneOld)}) * yg) * (0.5 + 0.5 * sm(${fl(K.mtnToneHeightKm[0])}, ${fl(K.mtnToneHeightKm[1])}, hC));
    let lnF = ${ln(K.flowTint)}; let lnTone = ${ln(K.mtnToneTint)};
    let mul = exp(a * tint + fo * lnF); let mulR = exp(a * tint);
    let rC = ${lin(K.rockCold)}; let rk = rC + (${lin(K.rockWarm)} - rC) * sm(-2.0, 12.0, T);
    // the riverside: the rivers' ribbons, and the lakes' fringes
    var rv = bitcast<f32>(rip[i]);
    if ((flags & 8) != 0 && (p.x & 2u) == 0u) {
        let r = I[${HI + 3}];
        for (var dy = -r; dy <= r; dy++) {
            let yy = y + dy; if (yy < 0 || yy >= h) { continue; }
            for (var dx = -r; dx <= r; dx++) {
                let xx = ((x + dx) % w + w) % w;
                if ((pix[u32(yy * w + xx)].x & 2u) == 0u) { continue; }
                rv = max(rv, 0.7 * (1.0 - length(vec2<f32>(f32(dx), f32(dy))) / f32(r + 1)));
            }
        }
    }
    var rp = rv * dry * ${fl(K.ripMax)};
    let rg = ${fl(6371 / K.ripGrainKm)};
    if (rp > 0.0) { rp *= max(0.0, 1.0 + ${fl(K.ripGrain)} * fbm(0, rg * cl * cosL + 8.8, rg * cl * sinL - 3.3, rg * sl + 6.1, 2, 0.5) / 0.3); }
    let cv = (p.x >> 8u) & 255u; let ice = (cv & 31u) == 1u;
    let toneE = exp(tone * lnTone); let toneS = exp(tone / 3.0 * lnTone); let flowS = exp(-0.5 * fo * lnF);
    for (var v = 0u; v < 3u; v++) {
        let snowy = ice || (v == 1u && (cv & 32u) != 0u) || (v == 2u && (cv & 64u) != 0u);
        var g = min(1.0, rp); if (snowy || (flags & 4) == 0) { g = 0.0; }
        var r = rock + crest * (1.0 - rock); if (snowy) { r *= ${fl(K.rockUnderSnow)}; } r = min(0.95, r);
        let o = v * 3u * Q + 3u * i; let oR = 9u * Q + o;
        var px = 0u;
        for (var c = 0u; c < 3u; c++) {
            var L = F[byteAt(o + c)];
            if (snowy) { L *= mul[c] * flowS[c]; } else { L *= mul[c]; }
            if (g > 0.0) { L += (F[byteAt(oR + c)] * mulR[c] - L) * g; }
            if (snowy) { L *= dShade * toneS[c]; } else { L *= dShade * toneE[c]; }
            L += (rk[c] * dShade - L) * r;
            px |= toSrgb(L) << (8u * c);
        }
        outC[v * Q + i] = px | (1u << 24u);
    }
}`;
    k = { boxInit, boxRow, boxCol, seg, look };
    kernels.set(K, k);
    return k;
}

let tables = null;
/** LUT (256: a byte's linear light) then STEP (255: toSrgb's thresholds), as finish-cover.js's. */
function lutStep() {
    return tables ??= Float32Array.from([...Array.from({ length: 256 }, (_, v) => toLin(v)),
        ...Array.from({ length: 255 }, (_, k) => { const c = (k + 0.5) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; })]);
}

function storage(device, data, extra = 0) {
    const buf = device.createBuffer({ size: Math.max(16, (data.byteLength + 3) & ~3), usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | extra });
    device.queue.writeBuffer(buf, 0, data.buffer, data.byteOffset, data.byteLength & ~3);
    if (data.byteLength & 3) {                                        // (writeBuffer takes whole words: the tail padded)
        const tail = new Uint8Array(4); tail.set(new Uint8Array(data.buffer, data.byteOffset + (data.byteLength & ~3), data.byteLength & 3));
        device.queue.writeBuffer(buf, data.byteLength & ~3, tail);
    }
    return buf;
}

/** Whether the GPU look's kernels are compiled (they start compiling on the first call; until then GpuNotReady). */
function pipelines(device, K) {
    const code = kernelsFor(K), out = {};
    let wait = null;
    for (const [name, c] of Object.entries(code)) {
        try { out[name] = pipelineFor(device, c).pipeline; } catch (e) { if (e instanceof GpuNotReady) wait = e; else throw e; }
    }
    if (wait) throw wait;
    return out;
}

/** Start compiling the kernels (the finish worker: as a finish begins, so the picture finds them ready). */
export async function warmGpuLook(K = COVER) {
    const device = await gpuDevice();
    if (!device) return;
    try { pipelines(device, K); } catch { /* (compiling, or failed: the picture then draws on the workers) */ }
}

/**
 * The terrain on the satellite picture on the GPU: as terrain-look.js terrainLook (C, heightM, w), in place. Throws —
 * C untouched — where it cannot (no device, the kernels still compiling: GpuNotReady, too big, any failure).
 */
export async function gpuTerrainLook(C, heightM, w, K = COVER) {
    const device = await gpuDevice();
    if (!device) throw new Error('no GPU');
    const P = pipelines(device, K);
    const cw = C.w, ch = C.h, Q = cw * ch;
    const maxBind = Number(device.limits.maxStorageBufferBindingSize);
    if (24 * Q > maxBind || 18 * Q > maxBind) throw new Error('picture too big for the GPU');
    const { L } = lookSetup(C, heightM, w, K, false);
    const { pxKm, hC, land, tAnnual, pAnnual, segs, lakePx } = L;
    // (the header and tables)
    let mOct = 0;
    for (let lam = K.mtnTextureKm; lam >= 2 * pxKm && mOct < 4; lam /= 2) mOct++;
    mOct = Math.max(1, mOct);
    const dU = 0.25 * (K.mtnTextureKm / 2 ** (mOct - 1)) / 6371;
    const noise = new FastNoise(C.mottleSeed);
    const I = new Int32Array(HI + 8);
    I.set(noise.perm, 0); I.set(noise.pm3, 512);
    const nSeg = segs ? segs.length / 6 : 0, ripOn = !!C.ripSat;
    I.set([cw, ch, mOct, Math.max(1, Math.round(K.ripLakeKm / pxKm)), Math.max(1, Math.round(K.valleyKm / pxKm)),
        (C.flow ? 1 : 0) | (C.young ? 2 : 0) | (ripOn ? 4 : 0) | (ripOn && lakePx ? 8 : 0), ripOn ? nSeg : 0, Q], HI);
    const F = new Float32Array(HF + 2);
    F.set(lutStep(), 0); F[HF] = pxKm; F[HF + 1] = dU;
    // (each pixel: land | lake | cover | young; tAnnual | pAnnual; flow; hC)
    const pix = new Uint32Array(4 * Q), cover = C.cover, young = C.young, flow = C.flow, fb = new Float32Array(pix.buffer);
    for (let i = 0, o = 0; i < Q; i++, o += 4) {
        pix[o] = land[i] | (lakePx && lakePx[i] ? 2 : 0) | (cover[i] << 8) | (young ? young[i] << 16 : 0);
        pix[o + 1] = ((tAnnual[i] & 0xffff) | (pAnnual[i] << 16)) >>> 0;
        fb[o + 2] = flow ? flow[i] : 0; fb[o + 3] = hC[i];
    }
    const views = [C.sat.year, C.sat.jan, C.sat.jul], ripViews = ripOn ? [C.ripSat.year, C.ripSat.jan, C.ripSat.jul] : null;
    const tex = new Uint8Array((ripOn ? 18 : 9) * Q);
    views.forEach((a, v) => tex.set(a, v * 3 * Q));
    if (ripOn) ripViews.forEach((a, v) => tex.set(a, (9 + v * 3) * Q));
    const bufs = [];
    const keep = b => (bufs.push(b), b);
    try {
        const bF = keep(storage(device, F)), bI = keep(storage(device, I)), bPix = keep(storage(device, pix)), bTex = keep(storage(device, tex));
        const bS = keep(device.createBuffer({ size: 24 * Q, usage: GPUBufferUsage.STORAGE }));
        const bRip = keep(device.createBuffer({ size: 4 * Q, usage: GPUBufferUsage.STORAGE }));
        const bSeg = keep(storage(device, ripOn && nSeg ? Float32Array.from(segs) : new Float32Array(6)));
        const bOut = keep(device.createBuffer({ size: 12 * Q, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC }));
        const bRead = keep(device.createBuffer({ size: 12 * Q, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST }));
        const bind = (pipe, list) => device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: list.map((buffer, binding) => ({ binding, resource: { buffer } })) });
        const enc = device.createCommandEncoder();
        const run = (pipe, list, count) => {
            if (!count) return;
            const groups = Math.ceil(count / WG), gx = Math.min(groups, 65535), gy = Math.ceil(groups / gx);
            const pass = enc.beginComputePass();
            pass.setPipeline(pipe); pass.setBindGroup(0, bind(pipe, list)); pass.dispatchWorkgroups(gx, gy); pass.end();
        };
        device.pushErrorScope('validation');
        run(P.boxInit, [bI, bPix, bS], Q);
        for (let pass = 0; pass < 2; pass++) { run(P.boxRow, [bF, bI, bS], Q); run(P.boxCol, [bI, bS], Q); }
        if (ripOn) run(P.seg, [bF, bI, bPix, bSeg, bRip], nSeg);
        run(P.look, [bF, bI, bPix, bS, bRip, bTex, bOut], Q);
        enc.copyBufferToBuffer(bOut, 0, bRead, 0, 12 * Q);
        device.queue.submit([enc.finish()]);
        const err = await device.popErrorScope();
        if (err) throw new Error(`terrain look kernel: ${err.message}`);
        await bRead.mapAsync(GPUMapMode.READ);
        const out = new Uint32Array(bRead.getMappedRange());
        for (let v = 0; v < 3; v++) {
            const S = views[v], base = v * Q;
            for (let i = 0; i < Q; i++) {
                const px = out[base + i];
                if (!(px >>> 24)) continue;
                const o = 3 * i;
                S[o] = px & 255; S[o + 1] = (px >>> 8) & 255; S[o + 2] = (px >>> 16) & 255;
            }
        }
        bRead.unmap();
    } finally { for (const b of bufs) b.destroy(); }
}
