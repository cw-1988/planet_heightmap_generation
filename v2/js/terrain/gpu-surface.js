// The tectonic surface on the GPU (WebGPU): synth/surface.js's pass over the terrain points as one compute kernel
// (gpu/), for the big meshes where it pays (terrain-pool.js runHeld: 640K points and up). The plan is built on the CPU
// as before (preparePlan, on a terrain worker) and packed into two storage buffers (gpu/plan-pack.js); the kernel runs
// one invocation a point, in chunks, and its output channels are read back into the same arrays the workers fill. f32 all the way, so a
// height may differ from the CPU's in its last digits, and from one GPU to another; never in what it shows.
//
// No WebGPU, no adapter, or any failure → null / a thrown error, and the caller runs the CPU workers instead.

import { surfaceWGSL } from './gpu/surface.js';
import { outLayout } from './gpu/out.js';
import { warpInPlace } from './surface-warp.js';

export const GPU_MIN_POINTS = 640000;

let wanted = true;
/** Whether the GPU may shape the surface (Add detail's "Use the GPU" switch; the finish worker gets it with each job). */
export const gpuWanted = () => wanted;
export function setGpuWanted(on) { wanted = on !== false; }
const CHUNK = 1 << 19, WG = 64;

let devicePromise = null;
/** The GPU device, once a page (null without WebGPU or an adapter, or once it was lost). */
export function gpuDevice() {
    devicePromise ??= (async () => {
        const gpu = globalThis.navigator?.gpu;
        if (!gpu) return null;
        const adapter = await gpu.requestAdapter({ powerPreference: 'high-performance' });
        if (!adapter) return null;
        const lim = (v) => Math.min(Number(v), 1 << 30);          // (some runtimes give these as BigInt)
        const want = lim(adapter.limits.maxStorageBufferBindingSize), wantBuf = lim(adapter.limits.maxBufferSize);
        const device = await adapter.requestDevice({ requiredLimits: { maxStorageBufferBindingSize: want, maxBufferSize: wantBuf } });
        device.lost.then(() => { devicePromise = null; });
        return device;
    })().catch(() => null);
    return devicePromise;
}

const pipelines = new Map();          // WGSL source → { pipeline, layout }
const positions = new WeakMap();      // terrain mesh → its (warped) positions on the GPU

async function pipelineFor(device, code) {
    let p = pipelines.get(code);
    if (p) return p;
    device.pushErrorScope('validation');
    const module = device.createShaderModule({ code });          // (an error scope: some runtimes report it only here)
    const modErr = await device.popErrorScope();
    if (modErr) throw new Error(`surface kernel: ${modErr.message}`);
    const info = await module.getCompilationInfo?.();
    const errs = info?.messages?.filter(m => m.type === 'error') ?? [];
    if (errs.length) throw new Error(`surface kernel: ${errs.slice(0, 5).map(m => `${m.lineNum}:${m.linePos} ${m.message}`).join(' | ')}`);
    device.pushErrorScope('validation');
    const pipeline = await device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint: 'main' } });
    const err = await device.popErrorScope();
    if (err) throw new Error(`surface kernel: ${err.message}`);
    pipelines.set(code, p = { pipeline });
    return p;
}

function storage(device, data, usage = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST) {
    const buf = device.createBuffer({ size: Math.max(16, (data.byteLength + 3) & ~3), usage });
    device.queue.writeBuffer(buf, 0, data.buffer, data.byteOffset, data.byteLength);
    return buf;
}

function positionsOf(device, tMesh) {
    let b = positions.get(tMesh);
    if (b && b.device === device) return b.buf;
    const xyz = tMesh.warp ? warpInPlace(Float32Array.from(tMesh.xyz), tMesh.warp) : Float32Array.from(tMesh.xyz);
    b = { device, buf: storage(device, xyz) };
    positions.set(tMesh, b);
    return b.buf;
}

/**
 * The surface for every point of tMesh on the GPU, from a frame's packed plan (gpu/plan-pack.js packPlan: { F, I,
 * prelude }). `out`: the arrays to fill, as the workers' (heightKm; parts, carve, recCell + cues and sampler cells +
 * weights, each optional). report(fraction) as the chunks come back. Throws on any failure (the caller falls back).
 */
export async function gpuSurface(device, packed, cfg, tMesh, out, report = () => {}) {
    const n = tMesh.numCells;
    const L = outLayout({ parts: !!out.parts, carve: !!out.carve, kAlt: !!out.carve?.kAlt, rec: !!out.recCell, sampler: !!out.sampler });
    const { pipeline } = await pipelineFor(device, surfaceWGSL(cfg, packed.prelude, L));
    const fBuf = storage(device, packed.F), iBuf = storage(device, packed.I), pos = positionsOf(device, tMesh);
    const chunk = Math.min(CHUNK, n), bytes = chunk * L.stride * 4;
    const slots = [0, 1].map(() => {
        const outBuf = device.createBuffer({ size: bytes, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC });
        const read = device.createBuffer({ size: bytes, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
        const uni = device.createBuffer({ size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
        const bind = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [
            { binding: 0, resource: { buffer: fBuf } }, { binding: 1, resource: { buffer: iBuf } }, { binding: 2, resource: { buffer: pos } },
            { binding: 3, resource: { buffer: outBuf } }, { binding: 4, resource: { buffer: uni } }] });
        return { outBuf, read, uni, bind, pending: null };
    });
    const unpack = (data, from, count) => {
        const S = L.stride, ch = L.ch;
        const put = (arr, c) => { for (let t = 0; t < count; t++) arr[from + t] = data[S * t + c]; };
        put(out.heightKm, ch.height);
        if (out.parts) for (const k of L.parts) put(out.parts[k], ch[`part_${k}`]);
        if (out.carve) for (const k of L.carve) put(out.carve[k], ch[`carve_${k}`]);
        if (out.recCell) {
            put(out.recCell, ch.rec);
            const cue = out.cues;
            for (let t = 0; t < count; t++) { const b = S * t, q = 3 * (from + t); cue[q] = data[b + ch.cue0]; cue[q + 1] = data[b + ch.cue1]; cue[q + 2] = data[b + ch.cue2]; }
        }
        if (out.sampler) {
            const { cells, weights } = out.sampler;
            for (let t = 0; t < count; t++) {
                const b = S * t, q = 3 * (from + t);
                cells[q] = data[b + ch.c0]; cells[q + 1] = data[b + ch.c1]; cells[q + 2] = data[b + ch.c2];
                weights[q] = data[b + ch.w0]; weights[q + 1] = data[b + ch.w1]; weights[q + 2] = data[b + ch.w2];
            }
        }
    };
    let done = 0;
    try {
        for (let from = 0, i = 0; from < n; from += chunk, i++) {
            const s = slots[i & 1], count = Math.min(chunk, n - from);
            if (s.pending) await s.pending;
            device.queue.writeBuffer(s.uni, 0, new Uint32Array([from, count, n, 0]));
            const enc = device.createCommandEncoder(), pass = enc.beginComputePass();
            pass.setPipeline(pipeline); pass.setBindGroup(0, s.bind); pass.dispatchWorkgroups(Math.ceil(count / WG)); pass.end();
            enc.copyBufferToBuffer(s.outBuf, 0, s.read, 0, count * L.stride * 4);
            device.queue.submit([enc.finish()]);
            s.pending = s.read.mapAsync(GPUMapMode.READ, 0, count * L.stride * 4).then(() => {
                unpack(new Float32Array(s.read.getMappedRange(0, count * L.stride * 4)), from, count);
                s.read.unmap();
                report((done += count) / n);
            });
        }
        await Promise.all(slots.map(s => s.pending));
    } finally {
        for (const s of slots) { s.outBuf.destroy(); s.read.destroy(); s.uni.destroy(); }
        fBuf.destroy(); iBuf.destroy();
    }
}
