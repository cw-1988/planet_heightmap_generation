// The history's helpers (developer, 2026-11-30: "cant we do something like a dynamic job assignment, so that all cores
// are utilized properly?"): a few worker threads (pool-worker.js) that step the decide passes (jobs.js) side by side
// with the history's own thread. The state's arrays live in shared memory, so nothing is copied: each helper keeps a
// mirror of the state whose arrays are the same memory. A pass is cut into chunks (of up to CHUNK items), and every thread,
// the history's too, takes the next chunk not yet taken (a shared counter), so a fast thread takes more and none sits
// idle while work is left. The joins stay on the history's thread, in their fixed order: the same history, sooner.
//
// No message per pass (there are about 15 a month): the threads meet through Atomics on a small shared block. The
// history's thread blocks while it waits (it is a worker, or Node). An array that grew (a realm list, a list, a
// scratch array) is moved to shared memory at the next pass and sent to the helpers then (a 'sync', rare).
// Only where shared memory is open: a cross-origin isolated page (js/isolate.js) or Node. Elsewhere there is no pool
// and every pass runs on the history's thread, as before.

import { JOBS } from './jobs.js';

const IS_NODE = typeof window === 'undefined' && typeof self === 'undefined' && typeof process !== 'undefined' && !!process.versions?.node;
// a pass's chunks: at most CHUNK items, and small enough that each thread gets about PER chunks (2026-11-30: a pass over
// the 10,000 living realms made only 10 chunks for 8 threads, and the history's thread, first to start, took the most)
const CHUNK = 1024, MIN_CHUNK = 128, PER = 4;
// the control block (Int32): GEN even = a pass to take, odd = the history's thread is setting one up; BUSY = helpers
// inside a pass; NEXT = the next chunk to take; DONE = chunks done; then the pass: its job, items, chunks, direction
export const GEN = 0, BUSY = 1, NEXT = 2, DONE = 3, JOB = 4, N = 5, CHUNKS = 6, SIZE = 7, REVERSE = 8, ACK = 9, FAIL = 10;
export const CTL_INTS = 16, ARGS = 32, SYNC = -1;
// args (Float64): the month, the realms made, the living realms, then the pass's own numbers
export const A_M = 0, A_RN = 1, A_LIVE = 2, A_OWN = 4;
const WAIT_MS = 60000;   // (no helper ever takes this long over a chunk: one that does has stopped)

/** Whether there can be helpers here. */
export const CAN_POOL = typeof SharedArrayBuffer !== 'undefined' && typeof Atomics !== 'undefined' && (IS_NODE || globalThis.crossOriginIsolated === true);

/** How many helpers by default: the cores but one, at most 7 (half a month is serial: past 8 threads it gains little). */
export async function poolSize() {
    const cores = IS_NODE ? (await import('node:os')).availableParallelism() : (globalThis.navigator?.hardwareConcurrency || 4);
    return Math.max(0, Math.min(7, cores - 1));
}

async function spawn() {
    const url = new URL('./pool-worker.js', import.meta.url);
    if (IS_NODE) {
        const { Worker } = await import('node:worker_threads');
        const w = new Worker(url);
        w.unref();
        return { post: m => w.postMessage(m), once: () => new Promise((res, rej) => { w.once('message', res); w.once('error', rej); }), terminate: () => w.terminate() };
    }
    const w = new Worker(url, { type: 'module' });
    return { post: m => w.postMessage(m), once: () => new Promise((res, rej) => {
        w.addEventListener('message', e => res(e.data), { once: true });
        w.addEventListener('error', e => { e.preventDefault?.(); rej(new Error(e.message || 'a history helper did not start')); }, { once: true });
    }), terminate: () => w.terminate() };
}

const isShared = a => a.buffer instanceof SharedArrayBuffer;
function toShared(a) {
    const s = new a.constructor(new SharedArrayBuffer(a.byteLength));
    s.set(a);
    return s;
}

export class HistoryPool {
    /** A pool of `size` helpers (default poolSize()), or null where there can be none. */
    static async create(size = null) {
        const n = size ?? await poolSize();
        if (!CAN_POOL || n < 1) return null;
        const workers = await Promise.all(Array.from({ length: n }, spawn));
        await Promise.all(workers.map(w => w.once()));   // (each says it has loaded)
        // (and each answers a first message while this thread can still wait without blocking, 2026-11-30: in Chrome one
        // helper of seven got its first message, 'init', only after attach() had blocked 60 s waiting for it)
        await Promise.all(workers.map(w => { const p = w.once(); w.post({ type: 'ping' }); return p; }));
        return new HistoryPool(workers);
    }

    constructor(workers) {
        this.workers = workers;
        this.ctl = new Int32Array(new SharedArrayBuffer(4 * CTL_INTS));
        this.args = new Float64Array(new SharedArrayBuffer(8 * ARGS));
        this.known = new Map();   // object's path → (key → the array the helpers have there)
        this.names = [...JOBS.keys()];
        this.ids = new Map(this.names.map((k, i) => [k, i]));
        this.st = null;
    }

    get size() { return this.workers.length; }

    /** Puts the state's changing arrays in shared memory and gives the helpers their mirror of it. */
    attach(st) {
        const was = this.st;
        if (was) was.pool = null;
        this.st = st; st.pool = this; st.scratch ??= {};
        this.known.clear();
        const fixed = { K: st.K, on: st.on, F: st.F, seed: st.seed, n: st.n, cap: st.cap, B: { graph: { off: st.B.graph.off, to: st.B.graph.to, days: st.B.graph.days, sea: st.B.graph.sea }, way: st.B.way, lat: st.B.lat, lon: st.B.lon, kinds: st.B.kinds, area: st.B.area },
            T: st.T && (({ n, W, needs, any, hasAny, discover, practice, land, rate, copy }) => ({ n, W, needs, any, hasAny, discover, practice, land, rate, copy }))(st.T), tk: st.tk };   // (T: the techs' masks and odds, modules/tech.js)
        const set = this.changes(st), c = this.ctl;
        if (was) this.hold();
        c[ACK] = 0;
        this.workers.forEach((w, i) => w.post({ type: 'init', slot: i + 1, ctl: c, args: this.args, names: this.names, fixed, set }));
        if (was) { c[JOB] = SYNC; this.go(); }   // (helpers serving another history: back to their messages for this one)
        this.waitAcks();
    }

    /** The arrays moved to shared memory, or new since the helpers last saw them: [path, array]. */
    changes(st) {
        // (by object, then key: no path string made per key and pass, 2026-11-30: that was most of this)
        const out = [], K = this.known;
        const look = (obj, pre) => {
            let seen = K.get(pre);
            if (!seen) K.set(pre, seen = new Map());
            for (const k in obj) {
                const a = obj[k];
                if (seen.get(k) === a) continue;
                if (!ArrayBuffer.isView(a)) continue;
                if (!isShared(a)) obj[k] = toShared(a);
                if (seen.get(k) !== obj[k]) { seen.set(k, obj[k]); out.push([pre + k, obj[k]]); }
            }
        };
        look(st.bar, 'bar.'); look(st.R, 'R.'); look(st.scratch, 'scratch.'); look(st.live, 'live.');
        return out;
    }

    /** Marks a new pass coming (GEN odd) and waits until no helper is inside the last one. */
    hold() {
        const c = this.ctl;
        Atomics.store(c, GEN, c[GEN] + 1);
        for (let b; (b = Atomics.load(c, BUSY)) !== 0;) Atomics.wait(c, BUSY, b, 5);
    }
    go() { const c = this.ctl; Atomics.store(c, GEN, c[GEN] + 1); Atomics.notify(c, GEN); }

    waitAcks() {
        const c = this.ctl, n = this.workers.length, t0 = Date.now();
        for (let a; (a = Atomics.load(c, ACK)) < n;) {
            Atomics.wait(c, ACK, a, 1000);
            if (Date.now() - t0 > WAIT_MS) throw new Error('the history helpers did not answer');
        }
    }

    /** Job `name` over [0, n), with its numbers `a`: on every thread, each taking the next chunk. */
    run(st, ctx, name, n, a) {
        const c = this.ctl, A = this.args, f = JOBS.get(name);
        this.hold();
        const set = this.changes(st);
        if (set.length) {
            c[ACK] = 0; c[JOB] = SYNC;
            for (const w of this.workers) w.post({ type: 'sync', set });
            this.go();
            this.waitAcks();
            this.hold();
        }
        const size = Math.max(MIN_CHUNK, Math.min(CHUNK, Math.ceil(n / ((this.workers.length + 1) * PER)))), k = Math.ceil(n / size);
        c[JOB] = this.ids.get(name); c[N] = n; c[CHUNKS] = k; c[SIZE] = size; c[REVERSE] = ctx.reverse ? 1 : 0;
        c[NEXT] = 0; c[DONE] = 0; c[FAIL] = 0;
        A[A_M] = st.m; A[A_RN] = st.R.n; A[A_LIVE] = st.live.n;
        for (let i = 0; i < a.length; i++) A[A_OWN + i] = a[i];
        this.go();
        // this thread takes its chunks too
        for (;;) {
            const j = Atomics.add(c, NEXT, 1);
            if (j >= k) break;
            const i = ctx.reverse ? k - 1 - j : j;
            f(st, a, i * size, Math.min(n, (i + 1) * size), 0);
            Atomics.add(c, DONE, 1);
        }
        let last = -1, since = Date.now();
        for (let d, spin = 0; (d = Atomics.load(c, DONE)) < k;) {
            if (spin++ < 2000) continue;
            Atomics.wait(c, DONE, d, 1000);
            if (d !== last) { last = d; since = Date.now(); } else if (Date.now() - since > WAIT_MS) throw new Error(`a history helper stopped in ${name}`);
        }
        if (c[FAIL]) throw new Error(`a history helper failed in ${name} (its console says why)`);
    }

    close() {
        for (const w of this.workers) w.terminate();
        this.workers = [];
        if (this.st) this.st.pool = null;
    }
}
