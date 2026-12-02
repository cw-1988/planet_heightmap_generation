// The empire history's determinism checks (build.md, Phase 1; time.md): on one Generate world, a short span run
//   - twice: the same state hash;
//   - with every module's chunks walked backwards (decide, then join): the same hash;
//   - with every empty module switched on: the same hash;
//   - from a keyframe on: the same hash as the straight run;
//   - the film played from the first keyframe: the same map as the last month's, its cultures, moods and people too;
//   - on another seed: a different hash;
//   - with helper threads (pool.js; --threads, default 3), forwards and backwards, and gone on from a keyframe with
//     them: the same hash;
//   - the film packed as the page keeps it (film-store.js), and let go of as the worker does (trimFilm): the same pairs;
//   - a checkpoint kept field by field (snapshotParts): the same snapshot.
// Silent when clean; prints each failure and exits 1 otherwise.
//
//   node v2/tools/check-history.mjs [--seed 2] [--cells 160000] [--years 300] [--threads 3] [--sizes: the film packed and not]

import fs from 'node:fs';
import { generateWorld } from './lib/generate-world.mjs';
import { landOf } from '../js/history/land.js';
import { cutBaronies } from '../js/history/baronies.js';
import { loadPack, withOverrides } from '../js/history/pack.js';
import { runHistory, replayTo, step, beginHistory } from '../js/history/run.js';
import { makeState, snapshot, snapshotParts, snapshotOf, stateHash } from '../js/history/state.js';
import { seedPeoples } from '../js/history/seed-peoples.js';
import { plan } from '../js/history/tick.js';
import { mapOf, playTo, topsOn, makeFilm, trimFilm } from '../js/history/film.js';
import { FilmStore } from '../js/history/film-store.js';
import { MODULES } from '../js/history/registry.js';
import { HistoryPool } from '../js/history/pool.js';

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const seed = Number(arg('seed', 2)), cells = Number(arg('cells', 160000)), months = 12 * Number(arg('years', 300));
const pack = await loadPack('earth-castle', p => fs.promises.readFile(p, 'utf8'));
const B = cutBaronies(landOf(await generateWorld({ seed, cells })), pack.knobs);
const bad = [];
const hashOf = (p, o = {}) => stateHash(runHistory(B, p, { seed, months, ...o }).st);

const base = runHistory(B, pack, { seed, months });
const h = stateHash(base.st);
if (base.st.R.n < 2 || base.film.data.n === 0) bad.push('the run did nothing: no realms or no film');
if (hashOf(pack) !== h) bad.push('two runs of one seed differ');
if (hashOf(pack, { reverse: true }) !== h) bad.push('walking the chunks backwards changes the result');
const on = {};
for (const m of MODULES) if (m.empty && !pack.modules[m.id]) on[m.id] = 12;
if (hashOf(withOverrides(pack, { modules: on })) !== h) bad.push('switching on the empty modules changes the result');
if (hashOf(pack, { seed: seed + 1 }) === h) bad.push('another seed gives the same hash');

// with helper threads: the same history, whatever order the chunks are taken in
const pool = await HistoryPool.create(Number(arg('threads', 3)));
if (pool) {
    if (hashOf(pack, { pool }) !== h) bad.push(`the run with ${pool.size} helper threads differs`);
    if (hashOf(pack, { pool, reverse: true }) !== h) bad.push('the run with helper threads, chunks backwards, differs');
}

// a keyframe at the middle January, then on from it
const st = makeState(B, pack, seed), phases = plan(pack), ctx = {}, mid = 12 * Math.floor(months / 24);
seedPeoples(st);
while (st.m < mid) step(st, phases, ctx, null);
const key = snapshot(st);
if (stateHash(replayTo(B, pack, seed, key, months)) !== h) bad.push('the run from a keyframe on differs from the straight run');

// a kept history gone on from (history-keep.js: its state, film and keyframes at a checkpoint): the same hash and film
{
    const a = beginHistory(B, pack, { seed, months, now: () => 0 });
    while (a.st.m < mid) a.year();
    const kept = { snap: snapshot(a.st), dead: a.st.dead, film: { off: a.film.off.a.slice(0, a.film.off.n), data: a.film.data.a.slice(0, a.film.data.n) }, keys: a.keys.slice() };
    const b = beginHistory(B, pack, { seed, months, resume: kept, now: () => 0 });
    while (!b.done()) b.year();
    if (stateHash(b.st) !== h) bad.push('the history gone on from a kept checkpoint differs from the straight run');
    if (pool) {
        const c = beginHistory(B, pack, { seed, months, resume: kept, now: () => 0, pool });
        while (!c.done()) c.year();
        if (stateHash(c.st) !== h) bad.push('the history gone on from a kept checkpoint with helper threads differs');
    }
    const fa = base.film, fb = b.film;
    if (fa.off.n !== fb.off.n || fa.data.n !== fb.data.n || fa.data.a.subarray(0, fa.data.n).some((v, i) => v !== fb.data.a[i])) bad.push('the film of a history gone on from a kept checkpoint differs from the straight run\'s');
}

// the film, from the first keyframe to the end
const played = playTo(base.film, mapOf(base.keys[0]), base.keys[0].m, months), last = mapOf(snapshot(base.st));
const map = topsOn(played), end = topsOn(last);
let off = 0, offC = 0, offM = 0, offP = 0;
for (let b = 0; b < map.length; b++) { if (map[b] !== end[b]) off++; if (played.cult[b] !== last.cult[b]) offC++; if (played.mood[b] !== last.mood[b]) offM++; if (played.pop[b] !== last.pop[b]) offP++; }
if (off) bad.push(`the film played to the end differs from the last map in ${off} baronies`);
if (offC) bad.push(`the film's cultures played to the end differ from the last map's in ${offC} baronies`);
if (offM) bad.push(`the film's moods played to the end differ from the last map's in ${offM} baronies`);
if (offP) bad.push(`the film's people played to the end differ from the last map's in ${offP} baronies`);

// a checkpoint kept field by field (state.js snapshotParts, history-keep.js keepRunNow) puts the same snapshot together
{
    const P = snapshotParts(base.st), arrays = Object.fromEntries(P.parts.map(([path, a, n]) => [path, a.slice(0, n)]));
    const s1 = snapshot(base.st), s2 = snapshotOf({ m: P.m, Rn: P.Rn }, arrays);
    const eq = (a, b) => a && b && a.length === b.length && a.every((v, i) => Object.is(v, b[i]));
    const flat = s => [['m', s.m], ['Rn', s.Rn], ...Object.entries(s.R).map(([k, v]) => [`R.${k}`, v]), ...Object.entries(s.bar).map(([k, v]) => [`bar.${k}`, v]),
        ...['src', 'dst', 'waiting', 'chronicle', 'cultures', 'techFirst'].map(k => [k, s[k]]), ['heap.k', s.heap.k], ['heap.v', s.heap.v]];
    const f2 = new Map(flat(s2));
    const off = flat(s1).filter(([k, v]) => (typeof v === 'number' ? v !== f2.get(k) : !eq(v, f2.get(k)))).map(([k]) => k);
    if (off.length) bad.push(`a checkpoint kept field by field differs from the snapshot in ${off.join(', ')}`);
}

// the film as the page keeps it (film-store.js): packed a year at a time, as the worker sends it, the same pairs back;
// and the worker's film let go of month by month (trimFilm), the rest still the same
{
    const F = base.film, S = new FilmStore(), at = k => (k < F.off.n ? F.off.a[k] : F.data.n);
    for (let m = 0; m < F.off.n; m += 12) { const to = Math.min(F.off.n, m + 12), b0 = at(m); S.push(F.off.a.slice(m, to).map(o => o - b0), F.data.a.slice(b0, at(to))); }
    let diff = 0;
    for (let k = 0; k < F.off.n && !diff; k++) { const s = S.span(k), i0 = at(k); if (s.n !== at(k + 1) - i0) diff++; else for (let i = 0; i < s.n; i++) if (s.a[i] !== F.data.a[i0 + i]) { diff++; break; } }
    if (diff) bad.push('the packed film (film-store.js) differs from the film');
    const T = makeFilm();
    T.off.a = F.off.a.slice(); T.off.n = F.off.n; T.data.a = F.data.a.slice(); T.data.n = F.data.n;
    for (let m = 0; m <= F.off.n; m += 97) trimFilm(T, m);
    if (T.d0 + T.data.n !== F.data.n || T.data.a.subarray(0, T.data.n).some((v, i) => v !== F.data.a[T.d0 + i])) bad.push('the film let go of (trimFilm) differs from the film');
    if (process.argv.includes('--sizes')) console.log(`film: ${F.data.n / 2} changes, ${(4 * F.data.n / 2 ** 20).toFixed(1)} MB as pairs, ${(S.bytesHeld() / 2 ** 20).toFixed(1)} MB packed with its spare room; ${(S.bytesPacked() / (F.data.n / 2)).toFixed(2)} bytes a change packed, against 8)`);
}

pool?.close();
if (bad.length) { for (const b of bad) console.log(b); process.exit(1); }
