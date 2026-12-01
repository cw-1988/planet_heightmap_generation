// A terrain worker (terrain-pool.js runs several): it holds the sim mesh and the positions of the terrain cells it is
// responsible for, and computes the surface of its chunks from the per-frame plan. One worker (the first) is sent each
// frame, builds its plan and hands it to the others over message ports of their own (the page's thread never carries
// it); the others wait for it. Every terrain cell depends only on its position and the plan, so the pooled result is
// exactly the single-threaded one. Runs as a browser module worker or a Node worker thread.

import { preparePlan, planToData, planFromData, surfaceRange, carveInputs, surfaceParts } from './synthesize.js';
import { sampleRange } from './terrain-mesh.js';
import { meshFromArrays } from '../core/sim-mesh.js';
import { warpInPlace } from './surface-warp.js';
import { packPlan } from './gpu/plan-pack.js';

// chunks: chunk id → { xyz, cells, weights, samplerKey }; peers: the ports this worker hands plans on; jobs / plans: a
// job and its plan, whichever arrives first waiting for the other
const state = { sim: null, chunks: new Map(), peers: [], jobs: new Map(), plans: new Map() };
const IS_NODE = typeof self === 'undefined';
let post;
if (IS_NODE) {                                             // Node worker thread
    const { parentPort } = await import('node:worker_threads');
    post = (msg, transfer) => parentPort.postMessage(msg, transfer);
    parentPort.on('message', handle);
} else {
    post = (msg, transfer) => self.postMessage(msg, transfer);
    self.onmessage = e => handle(e.data);
}
post({ type: 'ready' });                                   // (loaded: terrain-pool.js spawn waits for this)

function handle(msg) {
    try {
        if (msg.type === 'sim') state.sim = meshFromArrays(msg.mesh);
        else if (msg.type === 'chunks') for (const c of msg.chunks) state.chunks.set(c.id, { xyz: msg.warp ? warpInPlace(c.xyz, msg.warp) : c.xyz, cells: null, weights: null, samplerKey: null });
        else if (msg.type === 'forget') { for (const id of [...state.chunks.keys()]) if (id.startsWith(`${msg.numCells}:`)) state.chunks.delete(id); }
        else if (msg.type === 'peer') state.peers.push(msg.port);
        else if (msg.type === 'planner') listen(msg.port, got => { state.plans.set(got.jobId, got); ready(got.jobId); });
        else if (msg.type === 'pack') {
            // the GPU's plan (terrain-pool.js runGpu): built and packed here, so the page's thread only dispatches it
            const plan = preparePlan(msg.frame, state.sim, msg.cfg, msg.seed, msg.edgeKm), { F, I, prelude } = packPlan(plan, msg.cfg, msg.seed, msg.edgeKm);
            post({ type: 'packed', jobId: msg.jobId, F, I, prelude,
                kernels: plan.Ks[0].count + plan.Ks[1].count, volcanoes: plan.V.count }, [F.buffer, I.buffer]);
        } else if (msg.type === 'job' && msg.frame) {
            // the planner: build the plan, hand it on, then do this worker's chunks
            let plan;
            try { plan = preparePlan(msg.frame, state.sim, msg.cfg, msg.seed, msg.edgeKm); } catch (err) { for (const p of state.peers) p.postMessage({ jobId: msg.jobId, failed: true }); throw err; }
            const data = planToData(plan);
            for (const p of state.peers) p.postMessage({ jobId: msg.jobId, plan: data });
            runJob(msg, plan);
        } else if (msg.type === 'job') {
            // (the samplers need no plan: built while the planner plans — they were 0.5 s of a 0.8 s wait at 2.5M cells)
            msg.fresh = sampleChunks(msg);
            state.jobs.set(msg.jobId, msg); ready(msg.jobId);
        }
    } catch (err) {
        post({ type: 'error', jobId: msg.jobId, message: err.stack ?? String(err) });
    }
}

function listen(port, fn) {
    if (IS_NODE) port.on('message', fn); else port.onmessage = e => fn(e.data);
}

/** A job whose plan comes from the planner: run once both are here (a failed plan drops the job: the planner reports it). */
function ready(jobId) {
    const job = state.jobs.get(jobId), got = state.plans.get(jobId);
    if (!got || (!job && !got.failed)) return;
    state.plans.delete(jobId); state.jobs.delete(jobId);
    if (got.failed) return;
    try { runJob(job, planFromData(got.plan, state.sim, job.seed)); } catch (err) { post({ type: 'error', jobId, message: err.stack ?? String(err) }); }
}

/** The samplers of a job's chunks: warp + point location, which depend on the mesh, the seed and the warp settings
 *  only, so kept between frames. Returns the ids of the chunks sampled anew (their sampler goes back to the pool). */
function sampleChunks({ cfg, seed, samplerKey, chunkIds }) {
    const fresh = new Set();
    for (const id of chunkIds) {
        const chunk = state.chunks.get(id), k = chunk.xyz.length / 3;
        if (chunk.samplerKey === samplerKey) continue;
        chunk.cells = new Int32Array(3 * k); chunk.weights = new Float32Array(3 * k);
        sampleRange(state.sim, chunk.xyz, cfg, seed, 0, k, chunk.cells, chunk.weights);
        chunk.order ??= sweepOrder(chunk.xyz);
        chunk.samplerKey = samplerKey; fresh.add(id);
    }
    return fresh;
}

/** The order surfaceRange visits a chunk's points in. A chunk is a run of the Fibonacci sphere's indices, so a band of
 *  latitude whose consecutive points lie ~137° apart; swept by longitude instead (a stable counting sort into 4096
 *  bins), neighbours follow each other and their sim cells, records and rasters stay in cache. */
function sweepOrder(xyz) {
    const k = xyz.length / 3, BINS = 4096, bin = new Uint16Array(k), start = new Int32Array(BINS + 1), order = new Int32Array(k);
    for (let t = 0; t < k; t++) {
        const b = Math.floor((Math.atan2(xyz[3 * t + 1], xyz[3 * t]) / (2 * Math.PI) + 0.5) * BINS);
        bin[t] = b < 0 ? 0 : b >= BINS ? BINS - 1 : b; start[bin[t] + 1]++;
    }
    for (let b = 0; b < BINS; b++) start[b + 1] += start[b];
    for (let t = 0; t < k; t++) order[start[bin[t]]++] = t;
    return order;
}

function runJob(job, plan) {
    const { jobId, cfg, seed, edgeKm, parts: wantParts, carve: wantCarve, recCells: wantRec, chunkIds } = job;
    const sampled = job.fresh ?? sampleChunks(job);
    for (const id of chunkIds) {
        const chunk = state.chunks.get(id), k = chunk.xyz.length / 3, fresh = sampled.has(id);
        const heightKm = new Float32Array(k);
        const parts = wantParts ? surfaceParts(k) : null;
        const carve = wantCarve ? carveInputs(k, cfg) : null, rec = wantRec ? new Int32Array(k) : null, cue = wantRec ? new Int8Array(3 * k) : null;
        surfaceRange(plan, cfg, seed, edgeKm, chunk.xyz, chunk.cells, chunk.weights, 0, k, heightKm, parts, carve, rec, cue, chunk.order);
        const out = { type: 'chunk', jobId, id, heightKm, parts, carve, rec, cue, cells: fresh ? chunk.cells.slice() : null, weights: fresh ? chunk.weights.slice() : null };
        const transfer = [heightKm.buffer, ...(parts ? Object.values(parts).map(a => a.buffer) : []), ...(carve ? Object.values(carve).map(a => a.buffer) : []), ...(rec ? [rec.buffer, cue.buffer] : []), ...(fresh ? [out.cells.buffer, out.weights.buffer] : [])];
        post(out, transfer);
    }
    post({ type: 'done', jobId, kernels: plan.Ks[0].count + plan.Ks[1].count, volcanoes: plan.V.count });
}
