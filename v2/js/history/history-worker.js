// The history on a worker thread (playback.md: the sim runs ahead of the playhead). In: { B, pack, seed } (the baronies
// cut on the page, baronies.js, and the loaded pack), or { L, pack, seed } (the land, land.js, with L.riverXY the drawn
// rivers' segments: the cells sliced by them, semi-cells.js, on a worker of their own while the baronies grow, the baronies cut, and sent back first as { type:
// 'baronies', n, owner, lat, lon, graph: { off, to, days }, grid, gridRows }, what the page draws them with: grid the
// shader's, semi-cells.js semiTexture). Out, once a year of sim: { type: 'year', from, m, people, dead (by cause, state.js DEAD), now (nowOf), tally (tally.js), techs
// (each tech's share of the realms, techShares), offsets, frames,
// chronicle, cultures, keys }: months [from, m) of the film (offsets into frames, one per month), the chronicle's new records
// (5 ints each, chronicle.js), the new peoples (3 ints each, state.js CULTURE_ROW) and any new keyframes, as maps only
// ({ m, Rn, R: { liege }, bar: { holder, cult, mood, pop } }, what
// film.js mapOf reads; the full ones are dropped, so a whole run stays small); at the end { type: 'done', m, hash }.
// The start message may say paused: true; later messages { type: 'pause' } and { type: 'resume' } hold the run between
// years and let it go on (it works in slices of about 50 ms, reading its messages between them). Phase 1 runs on one worker:
// decide-then-join is in place for more (tick.js), the split comes later.
// With keep: true (and the land, L) the history is kept in this browser as it runs (history-keep.js, docs/world-cache.md):
// a kept cut of the same land and pack is used instead of cutting again, and a kept run of the same seed goes on from
// its last checkpoint (every KEEP_MS, each keeping only what was added since the last), its first 'year' message carrying
// everything to there (months 0 … m, past: each year's count before the last). fresh: true (Run again) forgets the kept
// run and starts anew, the cut still kept.

import { beginHistory, stateHash } from './run.js';
import { cutSteps } from './baronies.js';
import { semiCells, semiTexture } from './semi-cells.js';
import { makeTally, tallyNew } from './tally.js';
import { snapshot, snapshotParts, List } from './state.js';
import { trimFilm } from './film.js';
import { sickDeadAt } from './modules/disease.js';
import { HistoryPool } from './pool.js';
import { historyId, findHistory, keepCut, keepRun, keepRunNow, dropRun } from './history-keep.js';

// (how often the run is kept as it goes, wall-clock: a reload loses at most this much)
const KEEP_MS = 15000;
// (a resumed film's pieces to the page, in ints: 64 MB each)
const FILM_PIECE = 1 << 24;

const slim = k => (k.bar.people ? { m: k.m, Rn: k.Rn, R: { liege: k.R.liege, seat: k.R.seat }, bar: { holder: k.bar.holder, cult: k.bar.cult, mood: k.bar.mood, pop: k.bar.pop, sickShown: k.bar.sickShown } } : k);

let paused = false, wake = null;
// (the page says when it has settled after the baronies came: the helpers start and the simulation runs only then, so the
// world's own loading, the satellite view's pictures and the baronies' drawing are not all at once on every core; owner,
// 2026-12-02: "it all shouldnt happen at the same time". Not heard within SETTLE_WAIT_MS (a hidden tab draws no frames):
// it goes on anyway)
let calm = false, onCalm = null;
const SETTLE_WAIT_MS = 20000;
const hold = () => new Promise(res => { wake = res; });
// (a yield to the message queue, faster than setTimeout's clamp)
const breathe = () => new Promise(res => { const c = new MessageChannel(); c.port1.onmessage = () => res(); c.port2.postMessage(0); });

// (each realm's techs and the month it got each, for the hover readout's Techs line: watched here, once a year, off the
// state's tech words, never part of the state or the kept run. A realm only gains techs, nothing is forgotten yet, so
// its techs at a month are those got by then. Each tech got is one int in got.v, (month + 1) × TN + tech, chained per
// realm newest first by got.next from got.head[r] (−1: none); a JS array per realm, as before, sat on the worker's heap
// for every realm ever made (memory.md, step 7). seen[w]: the words already noted. A run resumed from a kept checkpoint
// notes what each realm knew there as got at month -1, known all along.)
const got = { v: new List(1 << 12), next: new List(1 << 12), head: new Int32Array(0) };
let seen = [], watched = null, TN = 1;
let liveSt = null, liveFilm = null, liveYears = null;   // (the running state, for the hover's questions: the dead of an epidemic, modules/disease.js sickDeadAt)
function watchTechs(st, m) {
    if (!st.T) return;
    const R = st.R, W = st.T.W;
    watched = st; TN = 32 * W;
    for (let w = 0; w < W; w++) if (!seen[w] || seen[w].length < R.size) { const a = new Int32Array(R.size); if (seen[w]) a.set(seen[w]); seen[w] = a; }
    if (got.head.length < R.size) { const h = new Int32Array(R.size).fill(-1); h.set(got.head); got.head = h; }
    for (let i = 0; i < st.live.n; i++) {
        const r = st.live.a[i];
        for (let w = 0; w < W; w++) {
            let x = R[st.tk[w]][r] & ~seen[w][r];
            if (!x) continue;
            seen[w][r] |= x;
            while (x) { const lo = x & -x; got.v.push((m + 1) * TN + (w << 5) + 31 - Math.clz32(lo)); got.next.push(got.head[r]); got.head[r] = got.v.n - 1; x ^= lo; }
        }
    }
}
/** Realm r's techs at month m, the latest got first (an Int32Array of their places in pack.techs). */
function techsOf(r, m) {
    const out = [];
    for (let i = r < got.head.length ? got.head[r] : -1; i >= 0; i = got.next.a[i]) {
        const v = got.v.a[i], t = v % TN;
        if ((v - t) / TN - 1 <= m) out.push(t);
    }
    return Int32Array.from(out);
}

self.onmessage = ({ data }) => {
    if (data.type === 'settled') { calm = true; onCalm?.(); onCalm = null; return; }
    if (data.type === 'techsOf') { const list = techsOf(data.r, data.m); self.postMessage({ type: 'techsOf', r: data.r, m: data.m, known: !!watched, list }, [list.buffer]); return; }
    if (data.type === 'sickDead') { const a = liveSt ? sickDeadAt(liveSt, data.b, data.m) : null; self.postMessage({ type: 'sickDead', b: data.b, m: data.m, at: a }); return; }
    if (data.type === 'memory') { self.postMessage({ type: 'memory', id: data.id, parts: memoryParts() }); return; }
    if (data.type === 'pause') { paused = true; return; }
    if (data.type === 'resume') { paused = false; wake?.(); wake = null; return; }
    paused = !!data.paused;
    // (a throw inside go is a rejected promise, which a worker's onerror on the page never hears of: the card sat at
    // "Cutting the land into baronies…" for good. Told instead, with the message.)
    go(data).catch(err => { console.error('[history]', err); self.postMessage({ type: 'failed', message: `${err?.name ?? 'Error'}: ${err?.message ?? err}` }); });
};

// (the cut's steps for the page's build card: each one's words and where it starts in the whole cut, 0 … 1, from their
// times on Generate's seed 2 with the rivers drawn (2026-11-30, about 7 s in all once the pieces' links were kept,
// semi-cells.js keepLinks, and the rivers sliced on a worker of their own while the baronies grow: growing 1 s, the
// rest of the slicing about 0.6 s, the borders onto the rivers 3.3 s, the corners 0.6 s, the sums 1.2 s, the rest
// under a second; before, 20 s on an Earth-sized land, most of it the borders and the corners);
// { type: 'prep', share, text } goes out as each begins, and while the baronies grow; 'rivers' only when the slicing
// is not done by the time the borders move onto the rivers)
const PREP = {
    ground: [0, 'Weighing the ground'], grow: [0.025, 'Growing the baronies'], leftover: [0.165, 'Handing out the land left over'],
    rivers: [0.19, 'Slicing the land along the rivers'], banks: [0.275, 'Moving the borders onto the rivers'],
    corners: [0.74, 'Tidying the corners'], sums: [0.825, 'Counting each barony'], grid: [0.99, 'Drawing the baronies'], end: [1, ''],
};
const NEXT = { ground: 'grow', grow: 'leftover', leftover: 'rivers', rivers: 'banks', banks: 'corners', corners: 'sums', sums: 'grid', grid: 'end' };
// (own: the step's own share, 0 … 1, for the card's thin bar and its %; only the steps that say how far along they are
// have one — growing the baronies, moving the borders onto the rivers, tidying the corners — the rest are words alone)
const INNER = new Set(['grow', 'banks', 'corners']);
const tellPrep = (k, own = 0) => {
    const [a, text] = PREP[k], b = PREP[NEXT[k]][0];
    self.postMessage({ type: 'prep', share: a + (b - a) * own, own: INNER.has(k) ? own : null, text });
};

/** The cells sliced by the rivers (semi-cells.js), on a worker of their own (semi-worker.js); a promise. */
function sliceRivers(xy, w, h) {
    let sub = null;
    try { sub = typeof Worker === 'undefined' ? null : new Worker(new URL('./semi-worker.js', import.meta.url), { type: 'module' }); } catch { sub = null; }
    if (!sub) return Promise.resolve().then(() => semiCells(xy, w, h));
    return new Promise(res => {
        sub.onmessage = ({ data }) => { sub.terminate(); res(data); };
        sub.onerror = e => { e.preventDefault?.(); sub.terminate(); res(semiCells(xy, w, h)); };   // (a worker that fails: here)
        sub.postMessage({ xy, w, h });
    });
}

async function go(msg) {
    // (the land is let go once the baronies are cut, the only step that reads it: held for the whole run it was a second
    // copy of every grid beside the page's; memory.md, step 3)
    let { B, L } = msg;
    const { pack, seed, keep, fresh } = msg;
    msg.L = null;
    let id = null, kept = null;
    if (keep && L && typeof indexedDB !== 'undefined') {
        try { id = await historyId(L, pack, seed); kept = await findHistory(id); } catch (err) { console.warn('[history cache] off for this run', err); id = null; }
        if (id && fresh) { await dropRun(id); if (kept) kept.run = null; }
        if (kept?.cut || kept?.run) console.info(`[history cache] ${kept.cut ? `the baronies kept ${new Date(kept.cut.savedAt).toLocaleString()}` : 'the baronies cut again'}${kept.run ? `, the history to month ${kept.run.snap.m}` : ''}: going on from there`);
    }
    if (kept?.cut) { B = kept.cut.B; self.postMessage({ type: 'baronies', ...kept.cut.view }); }
    else if (!B) {
        // (the rivers sliced on a worker of their own while the baronies grow without them; where a worker can't start
        // one, here when the cut asks for them)
        const xy = L.riverXY ?? new Float32Array(0), sliced = sliceRivers(xy, L.w, L.h);
        L.semi = undefined;
        const g = cutSteps(L, pack.knobs, tellPrep);
        let x = g.next();
        while (!x.done) {
            let S = await Promise.race([sliced, null]);
            if (!S) { tellPrep('rivers'); S = await sliced; }
            x = g.next(S);
        }
        B = x.value;
        tellPrep('grid');
        const T = semiTexture(L.semi, B.nodeOwner, L.land);
        const view = { n: B.n, owner: B.owner, lat: B.lat, lon: B.lon, graph: { off: B.graph.off, to: B.graph.to, days: B.graph.days }, grid: T.data, gridRows: T.rows };
        if (id) keepCut(id, B, { ...view, grid: T.data.slice() });
        self.postMessage({ type: 'baronies', ...view }, [T.data.buffer]);
    }
    L = null;
    const R = kept?.run ?? null;
    let fromM = 0, fromC = 0, fromK = 0, fromP = 0, tallyC = R ? R.snap.chronicle.length : 0, lastKeep = performance.now();
    const tally = R ? Int32Array.from(R.tally) : makeTally(), years = R ? R.years.slice() : [];
    // (each year's record is held here only until it is kept, as the film: years[0] is year y0 of the run; memory.md)
    let y0 = 0;
    // (each checkpoint keeps the state and what was added since the last kept part: `at` is how far the kept parts reach)
    const at = R ? { off: R.film.off.length, data: R.film.data.length, keys: R.keys.length, years: R.years.length, part: R.parts } : { off: 0, data: 0, keys: 0, years: 0, part: 0 };
    let keeping = null;
    const checkpoint = (st, film, keys) => {
        if (keeping) return keeping;
        lastKeep = performance.now();
        // (the film's months and ints counted from the run's start; the worker holds only those from film.m0 and film.d0 on)
        const { m0, d0 } = film, n = { off: m0 + film.off.n, data: d0 + film.data.n, keys: keys.length, years: y0 + years.length, part: at.part + 1 };
        const part = { off: film.off.a.slice(at.off - m0, n.off - m0).map(o => o + d0), data: film.data.a.slice(at.data - d0, n.data - d0), keys: keys.slice(at.keys, n.keys), years: years.slice(at.years - y0, n.years - y0) };
        // (filmN: the kept film's size, so loading it makes room once, history-keep.js findHistory)
        // (field by field, written at once (history-keep.js keepRunNow); a whole snapshot first only while the database
        // is not open yet)
        const head = { dead: Array.from(st.dead), tally: tally.slice(), filmN: { off: n.off, data: n.data } };
        return (keeping = (keepRunNow(id, snapshotParts(st), head, part, at.part) ?? keepRun(id, { snap: snapshot(st), ...head }, part, at.part))
            .then(ok => { if (ok) Object.assign(at, n); keeping = null; }));
    };
    // (resumed: the first message is everything kept, no year stepped; its count the last kept, the ones before as past)
    const send = (st, film, keys, resumed = false) => {
        // (resumed: the kept film goes in pieces of FILM_PIECE ints first, each moved, not copied, to the page; whole, a
        // long run's film was cloned once more on top of the worker's copies and ran out of memory, 2026-12-02:
        // "DataCloneError: … Data cannot be cloned, out of memory")
        const O = k => film.off.a[k - film.m0];   // (month k's start in film.data.a)
        if (resumed) while (st.m - fromM > 1 && film.data.n - O(fromM) > FILM_PIECE) {
            const b0 = O(fromM);
            let to = fromM + 1;
            while (to < st.m - 1 && O(to + 1) - b0 <= FILM_PIECE) to++;
            const offsets = film.off.a.slice(fromM - film.m0, to - film.m0).map(o => o - b0), frames = film.data.a.slice(b0, O(to));
            // (total, months: the whole film's size, so the page makes room for it once rather than doubling as it comes)
            self.postMessage({ type: 'film', from: fromM, offsets, frames, total: film.d0 + film.data.n, months: st.m, keys: fromK === 0 ? [keys[0] = slim(keys[0])] : [] }, [offsets.buffer, frames.buffer]);
            if (fromK === 0) fromK = 1;
            fromM = to;
        }
        const base = O(fromM);
        liveSt = st; liveFilm = film; liveYears = years;
        watchTechs(st, resumed ? -1 : fromM === 0 ? 0 : st.m);   // (a year's techs as got at its end; the first year's, the starting ones, from month 0)
        if (!resumed) {
            let people = 0;
            for (let b = 0; b < st.n; b++) people += st.bar.people[b];
            tallyNew(st, tally, tallyC);
            years.push({ m: st.m, people, dead: Array.from(st.dead), now: nowOf(st), top: topOf(st), tally: tally.slice(), techs: techShares(st) });
        }
        const y = years[years.length - 1];
        const offsets = film.off.a.slice(fromM - film.m0, st.m - film.m0).map(o => o - base), frames = film.data.a.slice(base, film.data.n);
        self.postMessage({
            type: 'year', from: fromM, m: st.m, people: y.people, dead: y.dead, now: y.now, top: y.top, tally: y.tally, techs: y.techs, past: resumed ? years.slice(0, -1) : undefined,
            offsets, frames,
            chronicle: st.chronicle.a.slice(fromC, st.chronicle.n),
            cultures: st.cultures.a.slice(fromP, st.cultures.n),
            // (the page reads only the first keyframe, its map at month 0; the rest are slimmed here, for the checkpoints)
            keys: fromK === 0 && keys.length ? [keys[0] = slim(keys[0])] : [],
        }, [offsets.buffer, frames.buffer]);
        for (let i = Math.max(1, fromK); i < keys.length; i++) keys[i] = slim(keys[i]);
        fromM = st.m; fromC = st.chronicle.n; fromK = keys.length; fromP = st.cultures.n; tallyC = st.chronicle.n;
        if (id && !resumed && performance.now() - lastKeep > KEEP_MS) checkpoint(st, film, keys);
        // (the months the page has and, keeping, the browser has too: let go here, memory.md step 3. Before, the worker
        // held the whole film for the run beside the page's copy)
        trimFilm(film, id ? Math.min(fromM, at.off) : fromM);
        // (and the years: all but the last, which the next message may send again, once kept or, not keeping, sent)
        const drop = Math.min(years.length - 1, (id ? at.years : y0 + years.length) - y0);
        if (drop > 0) { years.splice(0, drop); y0 += drop; }
    };
    if (!R) while (paused) await hold();
    if (!calm) await new Promise(res => { onCalm = res; setTimeout(res, SETTLE_WAIT_MS); });
    // (helpers for the decide passes, pool.js: none where the page cannot share memory, and then all runs here)
    let pool = null;
    try { pool = await HistoryPool.create(); } catch (err) { console.warn('[history] no helpers, one thread', err); }
    let h;
    try { h = beginHistory(B, pack, { seed, keyframes: false, onYear: send, resume: R, pool }); }
    catch (err) {
        // (helpers that never took the state (pool.js waitAcks, 60 s) leave the run on this thread instead of stopping it:
        // a kept run then goes on, only slower)
        if (!pool) throw err;
        console.warn('[history] the helpers did not take the state, one thread', err);
        pool.close(); pool = null;
        h = beginHistory(B, pack, { seed, keyframes: false, onYear: send, resume: R, pool: null });
    }
    // (the kept run's own arrays are in the history's now: let them go before the film is sent)
    const keptM = R ? R.snap.m : -1;
    if (R) { R.film = R.keys = R.years = R.snap = null; if (kept) kept.run = null; }
    if (R) { send(h.st, h.film, h.keys, true); while (paused) await hold(); }
    for (let t = performance.now(); !h.done();) {
        h.year();
        if (performance.now() - t > 50) { await breathe(); while (paused) await hold(); t = performance.now(); }
    }
    pool?.close();
    const { st, film, keys } = h;
    if (fromM < st.m) send(st, film, keys);
    if (id && st.m !== keptM) { await keeping; await checkpoint(st, film, keys); }
    self.postMessage({ type: 'done', m: st.m, hash: stateHash(st) });
}

/** The bytes the history thread holds, by part (memory.md, step 1): the state (its shared arrays counted once, as the
 *  helpers see the same memory), the film not yet handed on, the techs watched, the yearly records. Typed arrays by
 *  their buffers; the yearly records a rough count. */
function memoryParts() {
    const seenBuf = new Set();
    const ta = a => (ArrayBuffer.isView(a) && !seenBuf.has(a.buffer) ? (seenBuf.add(a.buffer), a.buffer.byteLength) : 0);
    const walk = (o, depth = 0) => {
        if (!o || typeof o !== 'object') return 0;
        if (ArrayBuffer.isView(o)) return ta(o);
        if (o instanceof List) return ta(o.a);
        if (depth > 2) return 0;
        let n = 0;
        for (const k in o) n += walk(o[k], depth + 1);
        return n;
    };
    const st = liveSt, film = liveFilm, y0 = liveYears?.[0];
    return {
        state: st ? walk({ bar: st.bar, R: st.R, scratch: st.scratch, heap: st.heap, techFirst: st.techFirst, mark: st.mark,
            lists: [st.src, st.dst, st.waiting, st.chronicle, st.changed, st.lieged, st.live, st.dirty, st.cultures, st.cultMoved, st.moodMoved, st.popMoved, st.sickMoved] }) : 0,
        realms: st ? st.R.n : 0,
        film: film ? ta(film.off.a) + ta(film.data.a) : 0, filmMonthsHeld: film ? film.off.n : 0,
        techs: ta(got.v.a) + ta(got.next.a) + ta(got.head) + seen.reduce((n, a) => n + ta(a), 0),
        years: liveYears ? liveYears.length * (400 + (y0?.tally?.byteLength ?? 0) + (y0?.techs?.byteLength ?? 0)) : 0,
    };
}

/** Each tech's share of the living realms that hold land and know it, in hundredths of a percent (the Info panel's
 *  techs; null with techs off). Walks only the bits set. */
/** The world right now, for the Info panel's Right now fold, once a year: [hungry (settled baronies short of food), sick
 *  (baronies in an epidemic), broke (realms holding land that are in debt or have raised their tax, treasury.js), the
 *  tax raise (its average over the people, a share)]; null where its module is off. */
/** The free realm with the most people, its vassals' counted in (owner, 2026-12-02: "the biggest could also be the one
 *  by people and not by baronies"): [realm, people, the people all free realms hold, how many free realms], or null when
 *  no realm holds land (the last two for the census's average realm). */
function topOf(st) {
    const { bar, R } = st, n = st.n, sum = new Float64Array(R.size);
    for (let b = 0; b < n; b++) {
        let h = bar.holder[b];
        if (h < 0 || !(bar.people[b] > 0)) continue;
        for (let k = 0; k < 64 && R.liege[h] >= 0; k++) h = R.liege[h];   // (up to the free realm; a bound against a loop)
        sum[h] += bar.people[b];
    }
    let best = -1, all = 0, free = 0;
    for (let r = 0; r < R.size; r++) if (sum[r] > 0) { all += sum[r]; free++; if (best < 0 || sum[r] > sum[best]) best = r; }
    return best < 0 ? null : [best, sum[best], all, free];
}
function nowOf(st) {
    const { bar, R } = st, n = st.n;
    let hungry = 0, sick = 0, raise = 0, people = 0, broke = 0;
    for (let b = 0; b < n; b++) {
        const h = bar.holder[b];
        if (h < 0 || !(bar.people[b] > 0)) continue;
        if (bar.food[b] < 1) hungry++;
        if (bar.sick[b] > 0) sick++;
        raise += R.taxUp[h] * bar.people[b]; people += bar.people[b];
    }
    for (let i = 0; i < st.live.n; i++) { const r = st.live.a[i]; if (R.count[r] > 0 && (R.debt[r] > 0 || R.taxUp[r] > 0.001)) broke++; }
    return [st.on.food ? hungry : null, st.on.disease ? sick : null, st.on.treasury ? broke : null, st.on.treasury && people > 0 ? raise / people : null];
}
function techShares(st) {
    if (!st.T) return null;
    const { R, T } = st, n = new Int32Array(T.n);
    let all = 0;
    for (let i = 0; i < st.live.n; i++) {
        const r = st.live.a[i];
        if (!R.alive[r] || R.count[r] <= 0) continue;
        all++;
        for (let w = 0; w < T.W; w++) { let x = R[st.tk[w]][r]; while (x) { const lo = x & -x; n[(w << 5) + 31 - Math.clz32(lo)]++; x ^= lo; } }
    }
    const out = new Uint16Array(T.n);
    if (all) for (let j = 0; j < T.n; j++) out[j] = Math.round(10000 * n[j] / all);
    return out;
}
