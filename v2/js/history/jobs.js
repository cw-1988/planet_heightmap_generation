// The decide passes that can run on several threads (pool.js): each a named job(st, a, lo, hi, slot) over the items
// [lo, hi) that writes only its own items' rows (or st.scratch at its own index) and reads nothing another item of the
// pass writes, so the items can be stepped in any order, on any number of threads, and give the same history. `a` holds
// the pass's numbers. `slot` is the thread stepping the chunk (0: the history's own, 1 on: its helpers; slots(st) in
// all), for a job that sums into a slot of its own: its sums must come out the same in any order (meters.js). The modules register their jobs here as they load, so the helpers, which load registry.js, know them
// all. (No imports here: the modules load this while tick.js and registry.js are still loading.)

const CHUNK = 4096;
/** Below this many items a pass stays on one thread (waking the helpers would cost more than it saves). */
const MIN_PAR = 2048;

/** name → job. */
export const JOBS = new Map();

/** Registers a job; returns its name. */
export function job(name, fn) {
    if (JOBS.has(name) && JOBS.get(name) !== fn) throw new Error(`two jobs named ${name}`);
    JOBS.set(name, fn);
    return name;
}

/** Runs job `name` over [0, n): on the history's helpers (st.pool) when it has them and n is big enough, else in
 *  chunks here, forwards or backwards (ctx.reverse, which must change nothing). */
export function par(st, ctx, name, n, a = []) {
    if (st.pool && n >= MIN_PAR) return st.pool.run(st, ctx, name, n, a);
    serial(st, ctx, name, n, a);
}

/** Runs job `name` over [0, n) on this thread only, in chunks, forwards or backwards. */
export function serial(st, ctx, name, n, a = []) {
    const f = JOBS.get(name);
    const k = Math.ceil(n / CHUNK);
    for (let j = 0; j < k; j++) { const i = ctx.reverse ? k - 1 - j : j; f(st, a, i * CHUNK, Math.min(n, (i + 1) * CHUNK), 0); }
}

/** How many slots a job's chunks can come from (the history's thread and its helpers). */
export function slots(st) { return st.pool ? st.pool.size + 1 : 1; }

/** st.scratch[key], a T of at least `len` (made `size` long when short; its old values dropped). With helpers it is
 *  made in shared memory, so the array returned is the one the helpers write (one the pool moved there later would
 *  leave the caller holding the old copy). */
export function scratch(st, key, T, len, size = len) {
    const S = st.scratch || (st.scratch = {});
    let A = S[key];
    if (!A || A.length < len) S[key] = A = st.pool ? new T(new SharedArrayBuffer(size * T.BYTES_PER_ELEMENT)) : new T(size);
    return A;
}
