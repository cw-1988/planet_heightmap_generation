// The empire history's determinism checks (build.md, Phase 1; time.md): on one Generate world, a short span run
//   - twice: the same state hash;
//   - with every module's chunks walked backwards (decide, then join): the same hash;
//   - with every empty module switched on: the same hash;
//   - from a keyframe on: the same hash as the straight run;
//   - the film played from the first keyframe: the same map as the last month's, its cultures, moods and people too;
//   - on another seed: a different hash.
// Silent when clean; prints each failure and exits 1 otherwise.
//
//   node v2/tools/check-history.mjs [--seed 2] [--cells 160000] [--years 300]

import fs from 'node:fs';
import { generateWorld } from './lib/generate-world.mjs';
import { landOf } from '../js/history/land.js';
import { cutBaronies } from '../js/history/baronies.js';
import { loadPack, withOverrides } from '../js/history/pack.js';
import { runHistory, replayTo, step } from '../js/history/run.js';
import { makeState, snapshot, stateHash } from '../js/history/state.js';
import { seedPeoples } from '../js/history/seed-peoples.js';
import { plan } from '../js/history/tick.js';
import { mapOf, playTo, topsOn } from '../js/history/film.js';
import { MODULES } from '../js/history/registry.js';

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

// a keyframe at the middle January, then on from it
const st = makeState(B, pack, seed), phases = plan(pack), ctx = {}, mid = 12 * Math.floor(months / 24);
seedPeoples(st);
while (st.m < mid) step(st, phases, ctx, null);
const key = snapshot(st);
if (stateHash(replayTo(B, pack, seed, key, months)) !== h) bad.push('the run from a keyframe on differs from the straight run');

// the film, from the first keyframe to the end
const played = playTo(base.film, mapOf(base.keys[0]), base.keys[0].m, months), last = mapOf(snapshot(base.st));
const map = topsOn(played), end = topsOn(last);
let off = 0, offC = 0, offM = 0, offP = 0;
for (let b = 0; b < map.length; b++) { if (map[b] !== end[b]) off++; if (played.cult[b] !== last.cult[b]) offC++; if (played.mood[b] !== last.mood[b]) offM++; if (played.pop[b] !== last.pop[b]) offP++; }
if (off) bad.push(`the film played to the end differs from the last map in ${off} baronies`);
if (offC) bad.push(`the film's cultures played to the end differ from the last map's in ${offC} baronies`);
if (offM) bad.push(`the film's moods played to the end differ from the last map's in ${offM} baronies`);
if (offP) bad.push(`the film's people played to the end differ from the last map's in ${offP} baronies`);

if (bad.length) { for (const b of bad) console.log(b); process.exit(1); }
