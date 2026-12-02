// A whole history run (build.md, Phase 1): the state from the baronies and the pack, the peoples seeded, then month
// after month to the pack's end, recording the film and a keyframe every KEY_SECONDS of compute (taken at a January, so
// a restore starts the year whole). Same in a worker and in node: the caller says what to do with each piece.

import { makeState, snapshot, restore, stateHash, deadOf } from './state.js';
import { seedPeoples } from './seed-peoples.js';
import { plan, tick } from './tick.js';
import { makeFilm, record } from './film.js';

/**
 * Runs the history. opts: { seed, months (default: the pack's span), reverse, onYear(st, film, keys), now() (ms clock),
 *   keyframes (default true; false: only the first, at month 0) }.
 * Returns { st, film, keys }.
 */
export function runHistory(B, pack, opts = {}) {
    const h = beginHistory(B, pack, opts);
    while (!h.done()) h.year();
    return { st: h.st, film: h.film, keys: h.keys };
}

/** The same run, a year at a time (the worker pauses between years): { st, film, keys, done(), year() }. */
export function beginHistory(B, pack, opts = {}) {
    const st = makeState(B, pack, opts.seed ?? 0);
    const ctx = { reverse: !!opts.reverse };
    const phases = plan(pack), film = makeFilm(), keys = [];
    const now = opts.now || (() => performance.now()), every = 1000 * st.K.KEY_SECONDS;
    if (opts.resume) {
        // (on from a kept checkpoint, history-keep.js: its state, its film to there and its keyframes so far)
        // (the kept arrays taken as they are, not copied into lists twice their size: on a long run that was a second and
        // third copy of the whole film in the worker at once, beside the page's, and loading ran out of memory where the
        // same run had gone on fine, 2026-12-02; a list grows when the run pushes to it)
        const R = opts.resume, put = (l, a) => { l.a = a instanceof Int32Array ? a : Int32Array.from(a); l.n = a.length; };
        restore(st, R.snap); st.dead = deadOf(R.dead);
        put(film.off, R.film.off); put(film.data, R.film.data);
        keys.push(...(opts.keyframes === false ? R.keys.slice(0, 1) : R.keys));
    } else {
        seedPeoples(st);
        keys.push(snapshot(st));
    }
    opts.pool?.attach(st);   // (the history's helpers, pool.js: from here its arrays are shared memory)
    let last = now();
    const months = Math.min(opts.months ?? st.months, st.months);
    const done = () => st.m >= months;
    function year() {
        while (st.m < months) {
            step(st, phases, ctx, film);
            if (st.m % 12 === 0) {
                // (keyframes: false, the page's worker and the headless runs: none after the first. Nothing there replays
                // from one, and each is the whole state: ~900 bytes a barony, every KEY_SECONDS, kept for the run — on a
                // 1.4M-cell world the worker ran out of memory by 2190 BCE, 2026-12-02)
                if (opts.keyframes !== false && now() - last >= every) { keys.push(snapshot(st)); last = now(); }
                opts.onYear?.(st, film, keys);
                return;
            }
        }
    }
    return { st, film, keys, done, year };
}

/** One month, its changes onto the film (read before the next month clears them). */
export function step(st, phases, ctx, film) {
    tick(st, phases, ctx);
    if (film) record(film, st);
}

/** From a keyframe on to month `m` (no film): the state there is the same as the straight run's. */
export function replayTo(B, pack, seed, key, m, ctx = {}) {
    const st = makeState(B, pack, seed);
    restore(st, key);
    const phases = plan(pack);
    while (st.m < m) tick(st, phases, ctx);
    return st;
}

export { stateHash };
