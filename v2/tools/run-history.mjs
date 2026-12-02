// The empire history, headless (build.md, Phase 1): a Generate world, its baronies, then the whole run (or --years),
// printing a line every --every years and the chronicle's counts, the state hash and the speed at the end.
//
//   node v2/tools/run-history.mjs [--seed 2] [--cells 160000] [--pack earth-castle] [--years 11450] [--every 500]

import fs from 'node:fs';
import { generateWorld } from './lib/generate-world.mjs';
import { landOf } from '../js/history/land.js';
import { cutBaronies } from '../js/history/baronies.js';
import { loadPack } from '../js/history/pack.js';
import { runHistory, stateHash } from '../js/history/run.js';
import { entries, words } from '../js/history/chronicle.js';
import { CHRONICLE } from '../js/history/state.js';

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const seed = Number(arg('seed', 2)), cells = Number(arg('cells', 160000)), every = Number(arg('every', 500));
const pack = await loadPack(arg('pack', 'earth-castle'), p => fs.promises.readFile(p, 'utf8'));
const years = Number(arg('years', Number(pack.meta.end_year) - Number(pack.meta.start_year)));

const fin = await generateWorld({ seed, cells });
const L = landOf(fin);
let t = performance.now();
const B = cutBaronies(L, pack.knobs);
console.log(`${B.n} baronies (${((performance.now() - t) / 1000).toFixed(1)} s)`);

export function census(st) {
    const R = st.R, bar = st.bar;
    let alive = 0, tops = 0, vassals = 0, held = 0, people = 0, biggest = 0;
    const size = new Int32Array(R.n);
    for (let b = 0; b < st.n; b++) {
        people += bar.people[b];
        const h = bar.holder[b]; if (h < 0) continue;
        held++; let r = h; while (R.liege[r] >= 0) r = R.liege[r]; size[r]++;
    }
    for (let r = 0; r < R.n; r++) if (R.alive[r]) { alive++; if (R.liege[r] < 0) tops++; else vassals++; if (size[r] > biggest) biggest = size[r]; }
    return { alive, tops, vassals, held, people, biggest };
}
const yearText = y => (y < 0 ? `${-y} BCE` : `${y + 1} CE`);
t = performance.now();
let lastT = t;
const { st, film, keys } = runHistory(B, pack, {
    seed, months: years * 12, keyframes: process.argv.includes('--keyframes'),
    onYear(st) {
        const y = st.m / 12;
        if (y % every) return;
        const c = census(st), n = performance.now();
        console.log(`${yearText(st.startYear + y).padStart(9)}: ${c.tops} realms (+${c.vassals} vassals), ${c.held} held, biggest ${c.biggest}, ${(c.people / 1e6).toFixed(1)} M people, ${((n - lastT) / (every * 12)).toFixed(2)} ms/month`);
        lastT = n;
    },
});
const s = (performance.now() - t) / 1000;
const count = new Array(10).fill(0);
for (const e of entries(st)) count[e.kind]++;
console.log(`chronicle: ${count[CHRONICLE.FOUNDED]} founded, ${count[CHRONICLE.SPLIT]} rose up, ${count[CHRONICLE.FELL]} fell, ${count[CHRONICLE.LEFT_ANGRY] + count[CHRONICLE.LEFT_STRONG]} vassals broke free (${count[CHRONICLE.LEFT_ANGRY]} angry, ${count[CHRONICLE.LEFT_STRONG]} strong), ${count[CHRONICLE.CRUSHED]} beaten back, ${count[CHRONICLE.PARTED]} heirs' shares, ${count[CHRONICLE.PEOPLE]} new peoples, ${count[CHRONICLE.ADOPTED]} courts took up their subjects' culture; ${st.cultures.n / 3} peoples in all`);
console.log(`film ${film.data.n / 2} changes, ${keys.length} keyframes; hash ${stateHash(st).toString(16)}; ${s.toFixed(1)} s, ${(1000 * s / st.m).toFixed(2)} ms/month`);
if (process.argv.includes('--chronicle')) for (const e of entries(st).slice(-40)) console.log(words(e));
