// A history helper (pool.js): it keeps a mirror of the state whose arrays are the history's own shared memory, waits on
// the control block for a pass, and takes chunks of it until none are left. Between passes it sleeps in Atomics.wait;
// a 'sync' pass sends it back to its message loop for the arrays that grew.

import './registry.js';   // (every module, so every job: jobs.js)
import { JOBS } from './jobs.js';
import { GEN, BUSY, NEXT, DONE, JOB, N, CHUNKS, SIZE, REVERSE, ACK, FAIL, SYNC, A_M, A_RN, A_LIVE, A_OWN } from './pool.js';

const IS_NODE = typeof self === 'undefined';
const port = IS_NODE ? (await import('node:worker_threads')).parentPort : self;
const listen = fn => (IS_NODE ? port.on('message', fn) : port.addEventListener('message', e => fn(e.data)));

let ctl = null, args = null, own = null, jobs = [], st = null, seen = 0, slot = 1;

function put(set) {
    for (const [path, a] of set) {
        const keys = path.split('.');
        let o = st;
        for (let i = 0; i < keys.length - 1; i++) o = o[keys[i]];
        o[keys[keys.length - 1]] = a;
    }
}
function ack() { Atomics.add(ctl, ACK, 1); Atomics.notify(ctl, ACK); }
function leave() { if (Atomics.sub(ctl, BUSY, 1) === 1) Atomics.notify(ctl, BUSY); }

/** Takes chunks of the pass until none are left. */
function work(f) {
    const k = ctl[CHUNKS], n = ctl[N], size = ctl[SIZE], reverse = ctl[REVERSE];
    st.m = args[A_M]; st.R.n = args[A_RN]; st.live.n = args[A_LIVE];
    for (;;) {
        const j = Atomics.add(ctl, NEXT, 1);
        if (j >= k) return;
        const i = reverse ? k - 1 - j : j;
        try { f(st, own, i * size, Math.min(n, (i + 1) * size), slot); } catch (err) { ctl[FAIL] = 1; console.error('[history helper]', err); }
        if (Atomics.add(ctl, DONE, 1) + 1 === k) Atomics.notify(ctl, DONE);
    }
}

/** Waits for passes and works them; returns at a 'sync' (its message comes next). */
function serve() {
    for (;;) {
        const g = Atomics.load(ctl, GEN);
        if (g === seen || g & 1) { Atomics.wait(ctl, GEN, g); continue; }
        Atomics.add(ctl, BUSY, 1);
        if (Atomics.load(ctl, GEN) !== g) { leave(); continue; }   // (a new pass is being set up: not this one)
        seen = g;
        const id = ctl[JOB];
        if (id === SYNC) { leave(); return; }
        work(jobs[id]);
        leave();
    }
}

listen(msg => {
    if (msg.type === 'ping') { port.postMessage({ type: 'pong' }); return; }   // (pool.js create: the first message, answered)
    if (msg.type === 'init') {
        ({ ctl, args, slot } = msg);
        own = args.subarray(A_OWN);
        jobs = msg.names.map(k => JOBS.get(k));
        st = { ...msg.fixed, m: 0, bar: {}, R: { n: 0 }, live: { a: null, n: 0 }, scratch: {}, pool: null };
        put(msg.set);
    } else if (msg.type === 'sync') put(msg.set);
    else return;
    ack();
    serve();
});
port.postMessage({ type: 'ready' });
