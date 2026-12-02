// The History overlay (the view strip's History switch, on Generate): the empire history (plans/empire-history/) run on
// the planet shown, in a worker (history-worker.js), and played as it comes — each free realm with all its vassals in one
// of the categorical eight, drawn by the globe's shader over whichever view is shown (v2/js/app/history-glsl.js), so the
// globe, the map's projections and the zoomed-in tiles all show it, the same month everywhere at once. Its card (docked at the right, as an infobox) has the timeline:
// play and pause, the speed, a scrub back over what has been simulated, the year, the census and the chronicle.
//
// The history starts the first time the switch is on over a planet: the land read off the finished world on the page
// (land.js), the baronies cut in the worker, then a year of film at a time. A map is kept every CHECK months to scrub
// back from; the playhead never runs past what has been simulated. Colours are kept from one drawing to the next: a
// realm that has a colour keeps it, the oldest first; a clash between two neighbours moves the younger. Each free realm
// also flies a flag: a second colour in one of sixteen patterns, chosen when it first holds land and kept for its life.
// With the culture module on, the Cultures layer draws the peoples too: colour the people, pattern the realm (its flag's
// pattern), tone on tone (cultures/README.md, "Seeing cultures"; swapped 2026-12-02, it was colour the realm, pattern
// the people).

import { loadPack, withOverrides } from './pack.js';
import { MODULES, ABOUT, KNOBS } from './registry.js';
import { ERAS } from './techs.js';
import { landOf } from './land.js';
import { drawnRiverLine } from '../evolution/river-draw.js';
import { List, CHRONICLE, DEAD } from './state.js';
import { mapOf, playTo, topsOn, CULT, MOOD, unpackMood, NO_GAP } from './film.js';
import { FilmStore, packCheck, unpackCheck, checkBytes, thinChecks } from './film-store.js';
import { frameTime } from '../view/frame-meter.js';
import { makeNames } from './names.js';
import { words } from './chronicle.js';
import { namesAtlas, SIDE } from './history-names-atlas.js';
import { TALLY_KINDS, SIZES, DEPTHS, ROW } from './tally.js';
import { liveView, liveBusy } from '../../../js/live-hooks.js';
import { OFF as KEEP_OFF } from '../save/world-cache.js';

/** The switch: off at first on every visit (a history is minutes of work in the background, not to start unasked). */
export const historyOverlay = { on: false };
export function setHistoryOverlay(on) { historyOverlay.on = !!on; const c = document.getElementById('chkHistory'); if (c) c.checked = !!on; }
const PACK = 'earth-castle', CHECK = 1200, CHECK_NEAR = 12 * 1000, CHECK_FAR = 5 * CHECK, ROOT = new URL('../../../', import.meta.url);
// (the playback speed, in years a second: a few fixed steps in a dropdown, a month a second to fifty years a second;
// owner, 2026-11-30: the slider was "too finnicky")
const SPEEDS = [[1 / 12, '1 month a second'], [0.5, '6 months a second'], [1, '1 year a second'], [2, '2 years a second'], [5, '5 years a second'], [10, '10 years a second'], [25, '25 years a second'], [50, '50 years a second']];
// (the playback buttons' marks, drawn in the text's colour: play backward (play's mark flipped), pause, play)
const ICON = {
    rewind: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M12 3v10L3 8z" fill="currentColor"/></svg>',
    play: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4 3v10l9-5z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4 3h3v10H4zM9 3h3v10H9z" fill="currentColor"/></svg>',
    // (run again: a reload mark flipped, turning back; owner, 2026-11-30)
    rerun: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><g transform="matrix(-1 0 0 1 16 0)" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 8a5 5 0 1 1-1.5-3.6"/><path d="M12.5 1.8v3.4H9.1"/></g></svg>',
};
// (each realm's flag: its field the realm colour, a second colour and one of NP patterns drawn in it, kept for the
// realm's life; owner, 2026-11-29: "official flags", more patterns that feel discernible. The shader's histBand draws
// them: lines across, down and both diagonals, a grid, a diagonal grid, dots, rings, checks, lozenges, waves across and
// down, zigzags across and down, plus marks and saltire marks. FAMILY: the patterns that read alike, kept apart between
// neighbours first)
const NP = 20, FAMILY = [0, 0, 1, 1, 2, 2, 3, 4, 5, 5, 6, 6, 7, 7, 8, 8];
// (the realms' flags turned (owner, 2026-12-02: "a random rotation ... 15° steps where applicable ... make sure that
// doesnt create the same pattern"): half of the sixteen are the other half turned (down is across at 90°, the diagonals
// are lines at ±45°, the diagonal grid a grid at 45°, lozenges checks at 45°, waves and zigzags down are across at 90°,
// saltire marks plus marks at 45°), so a flag takes one of the eight BASES, turned by 15° steps up to where the
// pattern first looks the same again: lines, waves and zigzags every 180° (twelve turns; a zigzag turned over is the
// same zigzag shifted half a cell), the grid, checks and plus marks every 90° (six), dots and rings not turned (a
// square of dots turned reads as the same dots). 56 flags' patterns in all, none the same as another)
// (and four in alternating rows, one row of one mark, the next of another (owner, 2026-12-02: "add alternating rows
// to patterns, so one row would be ... ring or circles and the other one would be something else"): 16 dots and rings,
// 17 plus marks and dots, 18 rings and saltire marks, 19 squares and plus marks; the rows make a quarter turn a new
// pattern, so they turn the whole half turn, twelve turns. 12 bases, 104 patterns)
const BASES = [0, 4, 6, 7, 8, 10, 12, 14, 16, 17, 18, 19];
const TURNS = { 0: 12, 4: 6, 6: 1, 7: 1, 8: 6, 10: 12, 12: 12, 14: 6, 16: 12, 17: 12, 18: 12, 19: 12 }, MAX_TURNS = 12;
/** Turns of one base this close (in steps, round its period) read alike: within 30° for those that turn half a turn,
 *  15° for those that turn a quarter, and any two for those that never turn. */
const CLOSE = q => (TURNS[q] <= 1 ? 1 : Math.max(1, Math.round(TURNS[q] / 4)));
const alike = (q, a, b) => { const T = TURNS[q], d = Math.abs(a - b) % T; return Math.min(d, T - d) < CLOSE(q); };
// (the peoples' patterns: twelve of the sixteen in six pairs, shapes first, so a daughter people takes the other of its
// parent's pair and related peoples look related; waves and zigzags left out, as across a globe they read as lines.
// owner, 2026-11-29: "why is every pattern a line in a similar direction". A new people takes the pair fewest peoples
// have, so dots, checks, marks and grids are as common as lines; lines run four ways, across, down and both diagonals)
// (a new people's pattern looks like none whose land's middle lies within this many km of its own)
const FAR_KM = 1500;
const PAIRS = [[6, 7], [8, 9], [14, 15], [4, 5], [0, 1], [2, 3]];
const KIN = new Int8Array(NP).fill(-1);
PAIRS.forEach((pr, k) => { KIN[pr[0]] = KIN[pr[1]] = k; });
// (a seeded integer hash, so a realm's flag is the same each time this history is watched)
function hash(a, b, c) {
    let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35) ^ Math.imul(c + 1, 0x27d4eb2f);
    h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
    return h >>> 0;
}
const REDRAW_MS = 150;                // (the overlay sent again at most this often while it plays)
// (and, while the map moves on by itself (playing, or following the head as it is built), no sooner than DRAW_SHARE times
// what the last draw took, so drawing the map keeps to about a quarter of the page's time however big the history has
// grown and the globe still turns smoothly; owner, 2026-12-02: History 97 ms a frame at 4500 BCE, 10 frames a second.
// A scrub or a click is drawn at once)
const DRAW_SHARE = 4;
const SW = 1024;                      // (the baronies' rows on the GPU: a texel each)
const CHRONICLE_LINES = 14;
const fmt = new Intl.NumberFormat('en');
const yearText = y => (y < 0 ? `${fmt.format(-y)} BCE` : `${fmt.format(y + 1)} CE`);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

let packP = null;
const packOnce = () => (packP ??= loadPack(PACK, p => fetch(new URL(p, ROOT)).then(r => { if (!r.ok) throw new Error(`${p}: ${r.status}`); return r.text(); })));

// ── colours, from the tokens (map colours: the same in both themes)
// (the realms: the categorical eight and two more, realm-9 and realm-10: more realms meet than eight can keep apart;
// owner, 2026-11-28)
const REALM_TOKENS = [1, 2, 3, 4, 5, 6, 7, 8].map(i => `--cat-${i}`).concat([9, 10].map(i => `--realm-${i}`)), NC = REALM_TOKENS.length;
let CAT = null, INK = null;
function rgbOf(name) {
    const s = getComputedStyle(document.documentElement).getPropertyValue(name).trim(), m = s.match(/^#([0-9a-f]{6})$/i);
    if (m) { const v = parseInt(m[1], 16); return [v >> 16, (v >> 8) & 255, v & 255]; }
    const r = s.match(/rgba?\(([^)]+)\)/);
    return r ? r[1].split(',').slice(0, 3).map(Number) : [128, 128, 128];
}

// ── the run
let run = null;
// (dev only: the month shown kept through a live reload, js/live-hooks.js — sought again once the history, simulated
// anew, gets there; until then the film is held at the newest month)
let seek = null;
liveView('history', () => (run ? { m: run.playhead, playing: run.playing && !run.back } : null), (s) => { seek = s; });
let globe = null;
// (the simulation held: kept for the next run too, a new planet's, until resumed or run again)
let building = true;
// (the history's first steps, reading the land and cutting it into baronies, show in the page's build card when it
// has one, js/build-progress.js via js/main.js, not in the History card; owner, 2026-11-30)
// (own: the step under way's own share, 0 … 1, or null: words alone)
let prepHook = null;
export function onHistoryPrep(fn) { prepHook = fn; }
const prep = (r, t, share = 0, own = null) => { r.prep = t; prepHook?.(t, share, own); };
// (dev only: a live reload waits while the land is cut into baronies; once cut they are kept, history-keep.js, and the
// history after them is kept as it runs, so a reload goes on from there)
liveBusy(() => !!run?.prep);
// (the world being built again: the simulation and the playback wait, then go on as they were once the build ends;
// owner, 2026-12-02: "a regeneration of the world should also pause the civ history play and generation")
let held = null;
function holdFor(busy) {
    if (busy === !!held) return;
    if (busy) {
        held = { building, playing: !!run?.playing };
        if (run) run.playing = false;
        if (building) { building = false; run?.worker?.postMessage({ type: 'pause' }); }
    } else {
        const h = held; held = null;
        if (h.playing && run) run.playing = true;
        if (h.building && !building) { building = true; run?.worker?.postMessage({ type: 'resume' }); }
    }
}
function stop() { if (run?.prep) prepHook?.(null); run?.worker?.terminate(); run?.nw?.terminate(); if (run?.sent) globe?.setHistoryGrid(null); if (run?.namesSent) globe?.setHistoryNames(null); run = null; }
// (a list grows by half, not double: growing, the old array and the new are held at once, and at double that was three
// times the film; a loaded film's room is made once, from its total, reserve)
function append(list, a, add = 0) {
    if (list.n + a.length > list.a.length) { const A = new Int32Array(Math.max(Math.ceil(list.a.length * 1.5), list.n + a.length)); A.set(list.a.subarray(0, list.n)); list.a = A; }
    if (add) for (let i = 0; i < a.length; i++) list.a[list.n + i] = a[i] + add; else list.a.set(a, list.n);
    list.n += a.length;
}
const cloneMap = M => ({ holder: M.holder.slice(), liege: M.liege.slice(), cult: M.cult.slice(), mood: M.mood.slice(), pop: M.pop.slice(), sick: M.sick.slice(), n: M.n });
// (the map every CHECK months, kept small and thinned as the run goes on: every one in the last thousand years, one in
// five centuries before; memory.md, step 6. A full copy each century came to hundreds of MB by the end of a long run)
function addCheck(r) {
    r.checks.push({ m: r.headM, map: packCheck(r.headMap) });
    thinChecks(r.checks, r.headM, CHECK_NEAR, CHECK_FAR);
}

// (fresh: Run again — the history simulated anew, not gone on from where a kept one got to)
async function start(fin, seed, riverQ, fresh = false) {
    stop();
    const r = run = {
        fin, seed, riverQ, gridRows: 0, worker: null, B: null, w: 0, h: 0, film: new FilmStore(), inbox: [], chron: new List(1 << 14),
        people: [], headM: 0, headMap: null, checks: [], done: false, months: 1, start: 0, began: 0, status: 'Reading the land…',
        playhead: 0, playing: true, shown: null, tops: null, colour: new Int8Array(0), sizes: null, grid: null, fill: null, hold: null,
        charge: new Int8Array(0), pattern: new Int8Array(0), lands: null, stripe: null,
        cults: new List(1 << 10), cultureOn: false, cpat: new Int8Array(0), pcol: new Int8Array(0), csize: null, pick: -1,
        drawnM: -1, drawnAt: 0, drawMs: 0, sent: false, census: '', chronicle: '',
        // (for the names, names.js: each barony's first people, each realm's first barony and how many came before it there)
        firstCult: null, home: new List(1 << 10), nth: new List(1 << 10), homed: null, names: null,
    };
    prep(r, r.status, 0);
    let pack;
    try { pack = withOverrides(await packOnce(), choice); applied = JSON.stringify(choice); markChoice(); } catch (e) { r.status = `The history's pack did not load (${e.message})`; prep(r, null); return; }
    await new Promise(res => setTimeout(res, 30));   // (the card's words up before the land is read, which takes a moment)
    if (run !== r) return;
    let L;
    try { L = landOf(fin); } catch (e) { r.status = `The land could not be read (${e.message})`; prep(r, null); return; }
    // (the rivers the map draws, at its threshold and with their meanders: the worker slices the grid's cells by them,
    // semi-cells.js, the cut moves the barony borders near them onto them, and the shader colours each piece by its own)
    L.riverXY = fin.rivers ? drawnRiverLine(fin, riverQ) : new Float32Array(0); L.riverQ = riverQ;
    r.cultureOn = pack.modules.culture > 0;
    r.diseaseOn = pack.modules.disease > 0;
    r.names = makeNames(seed, pack.knobs.SOUND_DRIFT ?? 3, r.cultureOn ? r.cults : null,
        b => (r.firstCult ? r.firstCult[b] : -1), x => (x < r.home.n ? r.home.a[x] : -1), x => (x < r.nth.n ? r.nth.a[x] : 0));
    r.names.tech = t => pack.techs[t]?.name ?? `tech ${t}`;   // (the chronicle's inventions, chronicle.js)
    r.techTips = techTips(pack);
    r.techList = pack.techs;   // (each tech's field and era, for the Biggest name's tip)
    r.w = L.w; r.h = L.h; r.start = Number(pack.meta.start_year); r.months = (Number(pack.meta.end_year) - r.start) * 12;
    r.status = 'Cutting the land into baronies…'; prep(r, r.status, 0);
    r.worker = new Worker(new URL('./history-worker.js', import.meta.url), { type: 'module' });
    // (timed by the frame meter as the page's own part, between frames: what the history thread sends, taken in)
    r.worker.onmessage = e => frameTime('History messages', () => onWorker(e.data));
    const onWorker = d => {
        if (run !== r) return;
        if (d.type === 'prep') prep(r, `${d.text}…`, d.share, d.own ?? null);
        else if (d.type === 'baronies') {
            r.B = d; r.began = performance.now(); prep(r, null);
            // (the peoples' names' own worker, given the baronies' grid once)
            if (r.cultureOn) {
                r.nw = new Worker(new URL('./names-worker.js', import.meta.url), { type: 'module' });
                r.nw.onmessage = ({ data: e }) => { if (run === r) namesBack(r, e); };
                r.nw.onerror = () => { r.namesBusy = false; };
                // (and which cells are the wild, land no barony holds, from the shader's grid (semi-cells.js: 0xFFFFFF), so a
                // people's name may run over it)
                const wild = new Uint8Array(r.w * r.h), G = d.grid;
                for (let c = 0; c < wild.length; c++) { const y = (c / r.w) | 0, q = 4 * ((r.h - 1 - y) * r.w + c - y * r.w); wild[c] = G[q] === 255 && G[q + 1] === 255 && G[q + 2] === 255 ? 1 : 0; }
                r.nw.postMessage({ type: 'grid', owner: d.owner, wild, w: r.w, h: r.h });
            }
            // (the shader's grid, made on the worker: each cell's barony, and the pieces of the cells the rivers slice,
            // semi-cells.js semiTexture)
            r.grid = d.grid; r.gridRows = d.gridRows;
            const rows = Math.max(1, Math.ceil(d.n / SW));
            r.fill = new Uint8Array(4 * SW * rows); r.hold = new Uint8Array(4 * SW * rows); r.extra = new Uint8Array(4 * SW * rows);
        } else if (d.type === 'film' || d.type === 'year') {
            if (d.type === 'year') pace(r, d.m);
            r.inbox.push(d); if (document.hidden) drain(r);
        }   // (a hidden page draws no frames)   // (taken a little each frame, drain; 'film': a kept run's film, in pieces, before its first year)
        else if (d.type === 'sickDead') { r.sickDeadAnswer = { k: `${d.b}:${d.m}`, at: d.at }; if (r.sickDeadAsked === r.sickDeadAnswer.k) r.sickDeadAsked = null; readoutHook?.(); }
        else if (d.type === 'techsOf') { if (!d.known) { r.techAsked = null; return; } r.techAnswer = { k: `${d.r}:${d.m}`, t: d.r, list: d.list }; if (r.techAsked === r.techAnswer.k) r.techAsked = null; if (ui?.goto && Number(ui.goto.dataset.goto) === d.r) gotoTip(r, d.r); }
        else if (d.type === 'failed') { r.status = `The history stopped: ${d.message}. Run again starts it afresh.`; if (r.prep) prep(r, null); }
        else if (d.type === 'done') { r.inbox.push(d); if (document.hidden) drain(r); }   // (after the years before it are taken)
    };
    r.worker.onerror = e => { if (run === r) { r.status = `The history stopped: ${e.message}`; if (r.prep) prep(r, null); } };
    r.worker.postMessage({ L, pack, seed, paused: !building, keep: !KEEP_OFF, fresh });
}
// (what the history thread sends is taken a little each frame, DRAIN_MS at most, and the head map played on the same
// way: a kept run gone on from sends its whole film first, and packing it and playing the map through all of it at once
// held the page for seconds; owner, 2026-12-02: "spread the film replay over frames")
const DRAIN_MS = 8, SLICE_INTS = 1 << 17, HEAD_MONTHS = 120;
function drain(r) {
    const t0 = performance.now(), left = () => performance.now() - t0 < DRAIN_MS;
    while (r.inbox.length && left()) {
        const d = r.inbox[0];
        if (d.type === 'done') {
            if (r.headM < r.film.n) break;   // (done once the head has played to the end)
            r.inbox.shift();
            r.done = true; r.status = `Done: ${yearText(r.start + Math.floor(r.months / 12) - 1)} reached in ${fmt.format(Math.round((performance.now() - r.began) / 1000))} s`;
            continue;
        }
        if (!takeFilm(r, d)) continue;   // (more of its film left: on, while there is time)
        r.inbox.shift();
        if (d.type === 'year') onYear(r, d);
    }
    // the head map played on as far as the film goes, a few months at a time, a check every CHECK months
    let played = false;
    while (r.headMap && r.headM < r.film.n && left()) {
        const to = Math.min(r.film.n, r.headM + HEAD_MONTHS, (Math.floor(r.headM / CHECK) + 1) * CHECK);
        playTo(r.film, r.headMap, r.headM, to); r.headM = to; played = true;
        if (r.headM % CHECK === 0) addCheck(r);
    }
    if (played) {
        r.film.headFrom = r.headM; r.film.cool();   // (the centuries the head has passed may be deflated now, film-store.js)
        if (!r.done) r.status = `Simulated to ${yearText(r.start + Math.floor(r.headM / 12))}${paceText(r)}`;
    }
}
// (how fast the history thread simulates: the years it sent over the last PACE_MS, as they came. It was the time since
// the baronies over every month the head had reached, which counted a kept run's months, read in seconds, as simulated
// now: "2.4 ms a month" when it took far longer (owner, 2026-12-02). A gap of PACE_GAP_MS (paused, the tab hidden)
// starts it afresh)
const PACE_MS = 30000, PACE_GAP_MS = 5000;
function pace(r, m) {
    const t = performance.now(), P = r.pace ??= [];
    if (P.length && (t - P[P.length - 1][0] > PACE_GAP_MS || m <= P[P.length - 1][1])) P.length = 0;
    P.push([t, m]);
    while (P.length > 2 && t - P[0][0] > PACE_MS) P.shift();
}
/** The pace as words: ms a month, and a century's time ('' till two years have come). */
function paceText(r) {
    const P = r.pace;
    if (!P || P.length < 2) return '';
    const [t0, m0] = P[0], [t1, m1] = P[P.length - 1], ms = (t1 - t0) / Math.max(1, m1 - m0), cent = ms * 1200 / 1000;
    return ` · ${ms.toFixed(1)} ms a month, ${cent >= 90 ? `${(cent / 60).toFixed(1)} min` : `${Math.round(cent)} s`} a century`;
}
/** A year's message once its film is taken: its chronicle, peoples and count. */
function onYear(r, d) {
    append(r.chron, d.chronicle);
    if (d.cultures) append(r.cults, d.cultures);
    if (d.past) for (const y of d.past) r.people.push(y);   // (a kept history gone on from: each year's count before)
    r.people.push({ m: d.m, people: d.people, dead: d.dead, now: d.now, top: d.top, tally: d.tally, techs: d.techs });
}
/** Some of a message's film: its months' offsets and frames added from d.k on, about SLICE_INTS ints (the first
 *  message's keyframe makes the map at month 0). True once all of it is taken. */
function takeFilm(r, d) {
    if (!r.headMap) {
        const k = d.keys[0];
        r.headMap = mapOf(k); addCheck(r);
        r.firstCult = k.bar.cult ? k.bar.cult.slice() : new Int32Array(k.bar.holder.length).fill(-1);
        r.homed = new Int32Array(k.bar.holder.length);
        for (let x = 0; x < k.Rn; x++) { const s = k.R.seat ? k.R.seat[x] : -1; if (s >= 0) homeAt(r, x, s); }
    }
    const O = d.offsets, F = d.frames, M = O.length, j0 = d.k ?? 0, end = j => (j < M ? O[j] : F.length);
    let j1 = j0 + 1;
    while (j1 < M && end(j1 + 1) - O[j0] <= SLICE_INTS) j1++;
    for (let i = j0 < M ? O[j0] : F.length, e = end(j1); i < e; i += 2) {   // (the names' firsts, from the frames as they come)
        const a = F[i], x = F[i + 1];
        if (a >= 0) { if (x >= 0 && (x >= r.home.n || r.home.a[x] < 0)) homeAt(r, x, a); }
        else if (a <= MOOD) continue;
        else if (a <= CULT) { const b = CULT - a; if (x >= 0 && r.firstCult[b] < 0) r.firstCult[b] = x; }
    }
    // (packed as it comes, film-store.js: the pairs' ints let go once read)
    r.film.pushMonths(O, F, j0, Math.min(j1, M));
    d.k = j1;
    return j1 >= M;
}
/** Room in a list for n in all, made once (and a little over, for the months the run goes on). */
function reserve(list, n) {
    if (list.a.length >= n) return;
    const A = new Int32Array(Math.ceil(n * 1.05) + 1024); A.set(list.a.subarray(0, list.n)); list.a = A;
}
function homeAt(r, x, b) {
    while (r.home.n <= x) { r.home.push(-1); r.nth.push(0); }
    r.home.a[x] = b; r.nth.a[x] = r.homed[b]++;
}

// ── the map at the playhead
// (the month month m is played from: the map shown when it is nearer than the check, the checks thinning out far back
// (addCheck), else the check at or before m; k the check's place)
function mapFrom(r, m) {
    const s = r.shown;
    let k = r.checks.length - 1;
    while (k > 0 && r.checks[k].m > m) k--;
    return s && s.m <= m && (m - s.m < CHECK || s.m >= r.checks[k].m) ? { from: s.m, k: -1 } : { from: r.checks[k].m, k };
}
/** Whether the map at month m can be drawn now: an old century of the film is kept deflated (film-store.js) and is
 *  unpacked first, while the frame waits. */
function mapReady(r, m) {
    const { from } = mapFrom(r, m);
    if (r.film.ready(from, m)) return true;
    r.film.warm(from, m).catch(e => console.warn('[history] the film could not be unpacked', e));
    return false;
}
function mapAt(r, m) {
    const s = r.shown, { k } = mapFrom(r, m);
    if (k < 0) { playTo(r.film, s.map, s.m, m); s.m = m; return s.map; }
    r.shown = { m, map: unpackCheck(r.checks[k].map) };
    playTo(r.film, r.shown.map, r.checks[k].m, m);
    return r.shown.map;
}
/** Which groups border which: idx[b] each barony's group (0 … K − 1, -1 none), start/list each group's baronies (group
 *  i's from start[i] to start[i + 1]). Returns { off, to }: group i's neighbours, each once, from off[i] to off[i + 1].
 *  (One walk over the borders a draw, into lists as small as the living realms or peoples: walking every barony's edges
 *  in each of recolour, flags and pcolours, looking each neighbour up in arrays as long as every realm ever made, cost
 *  over 100 ms a draw by 4500 BCE; owner, 2026-12-02)
 */
function bordersOf(g, idx, start, list, K) {
    const off = new Int32Array(K + 1), mk = new Int32Array(K).fill(-1);
    let to = new Int32Array(Math.max(64, 8 * K)), m = 0;
    for (let i = 0; i < K; i++) {
        for (let j = start[i]; j < start[i + 1]; j++) {
            const b = list[j];
            for (let e = g.off[b]; e < g.off[b + 1]; e++) {
                const u = idx[g.to[e]];
                if (u < 0 || u === i || mk[u] === i) continue;
                mk[u] = i;
                if (m === to.length) { const t2 = new Int32Array(m * 2); t2.set(to); to = t2; }
                to[m++] = u;
            }
        }
        off[i + 1] = m;
    }
    return { off, to };
}
/** Each top realm's colour: realms that have one keep it, the oldest first (a fixed order, so sizes moving never
 *  reshuffles them), a clash between two neighbours moving the younger; new realms then choose, the biggest first. */
function recolour(r, map) {
    const B = r.B, g = B.graph, n = B.n, H = map.holder, L = map.liege, N = map.n;
    // (only the realms holding land now are worked over: map.n is every realm ever made, by 4500 BCE many times the
    // living, and each draw went through all of them several times (owner, 2026-12-02: realm colours 38 ms a draw). The
    // realm-sized arrays are kept between draws, only the living's entries set and cleared)
    if (!r.tops || r.tops.length !== n) r.tops = new Int32Array(n);
    if (r.colour.length < N) { const c = new Int8Array(N * 2).fill(-1); c.set(r.colour); r.colour = c; }
    let K = r.rk;
    if (!K || K.top.length < N) {
        const M = Math.max(1024, N * 2), was = K;
        K = r.rk = { top: new Int32Array(M), seen: new Int32Array(M), mark: new Int32Array(M), at: new Int32Array(M), sizes: new Int32Array(M),
            ground: new Int8Array(M), stamp: was ? was.stamp : 0, markStamp: was ? was.markStamp : 0, live: was ? was.live : new Int32Array(0) };
        if (was) { K.sizes.set(was.sizes); K.seen.set(was.seen); K.mark.set(was.mark); }
    }
    const tops = r.tops, colour = r.colour, sizes = r.sizes = K.sizes, top = K.top, seen = K.seen, stamp = ++K.stamp;
    // each barony's top realm: up its holder's lieges, each realm's top remembered for this draw (as topsOf)
    for (let b = 0; b < n; b++) {
        const h = H[b];
        if (h < 0) { tops[b] = -1; continue; }
        let y = h;
        while (seen[y] !== stamp && y < N && L[y] >= 0) y = L[y];
        const t = seen[y] === stamp ? top[y] : y;
        for (let x = h; seen[x] !== stamp; x = L[x]) { seen[x] = stamp; top[x] = t; if (x === y) break; }
        tops[b] = t;
    }
    // the living top realms, oldest first; those living at the last draw and not now let go of their colour
    const was = K.live;
    for (let i = 0; i < was.length; i++) sizes[was[i]] = 0;
    const found = [];
    for (let b = 0; b < n; b++) { const t = tops[b]; if (t >= 0 && sizes[t]++ === 0) found.push(t); }
    const live = Int32Array.from(found).sort();
    for (let i = 0; i < was.length; i++) if (!sizes[was[i]]) colour[was[i]] = -1;
    K.live = live;
    // (their baronies, by realm: live[i]'s from start[i] to start[i + 1]; at[t] is i)
    const LN = live.length, at = K.at, start = new Int32Array(LN + 1);
    for (let i = 0; i < LN; i++) { at[live[i]] = i; start[i + 1] = start[i] + sizes[live[i]]; }
    const put = start.slice(0, LN), list = new Int32Array(start[LN]);
    if (!K.ti || K.ti.length !== n) K.ti = new Int32Array(n);
    const ti = K.ti;   // (each barony's top realm as its place in live, -1 none)
    for (let b = 0; b < n; b++) { const t = tops[b]; if (t >= 0) { const i = at[t]; ti[b] = i; list[put[i]++] = b; } else ti[b] = -1; }
    const nbr = bordersOf(g, ti, start, list, LN);
    r.lands = { live, start, list, at, nbr };
    const order = [], fresh = [];
    for (let i = 0; i < LN; i++) (colour[live[i]] >= 0 ? order : fresh).push(i);
    fresh.sort((a, b) => sizes[live[b]] - sizes[live[a]] || live[a] - live[b]);
    for (const i of fresh) order.push(i);
    const done = new Uint8Array(LN), used = new Uint8Array(NC), count = new Int32Array(NC);
    for (const i of order) {
        const t = live[i];
        used.fill(0);
        for (let j = nbr.off[i]; j < nbr.off[i + 1]; j++) { const u = nbr.to[j]; if (done[u]) used[colour[live[u]]] = 1; }
        let c = colour[t];
        if (c < 0 || used[c]) {
            c = -1;
            for (let k = 0; k < NC; k++) if (!used[k] && (c < 0 || count[k] < count[c])) c = k;
            if (c < 0) c = colour[t] >= 0 ? colour[t] : t % NC;   // (all ten around it: keep what it had)
        }
        colour[t] = c; count[c]++; done[i] = 1;
    }
}
/** Each top realm's flag (0: none, else 1 + charge + NC × pattern; r.turn its pattern's turn, 15° steps): the field is
 *  its colour, the charge, the pattern and its turn are chosen the first time it holds land and kept while it does,
 *  unless it comes to touch an older realm whose pattern reads alike (one base, turns within CLOSE): then it chooses
 *  again, as a colour does (owner, 2026-12-02: "a lot of patterns arent really unique, look at these 2 empires"). The
 *  pattern (one of BASES) keeps clear of its neighbours' first, then of any turn of theirs that reads alike; the charge is never the field and keeps clear of the neighbours' charges. The first
 *  try is a seeded hash of the realm, so a realm's flag is the same each time this history is watched. */
function flags(r, map, ground = r.colour) {
    // (ground: the colour each realm's pattern lies on, which its second colour must not be: the realm's own with Flags,
    // the colour of most of its people with Cultures (owner, 2026-12-02: "the secondary color that gets randomized so a
    // pattern + main + secondary color stays as unique as possible"))
    // (over the living realms only, oldest first, as recolour; each neighbouring realm looked at once, not once a border
    // edge: 76 ms a draw by 4500 BCE)
    const n = map.n, sizes = r.sizes, colour = ground, { live, nbr } = r.lands;
    if (r.pattern.length < n) {
        const p = new Int8Array(n * 2).fill(-1), c = new Int8Array(n * 2).fill(-1), u = new Int8Array(n * 2);
        p.set(r.pattern); c.set(r.charge); if (r.turn) u.set(r.turn); r.pattern = p; r.charge = c; r.turn = u;
    }
    const pattern = r.pattern, charge = r.charge, turn = r.turn, seed = r.seed | 0;
    if (!r.stripe || r.stripe.length < n) { const s2 = new Uint8Array(2 * n); if (r.stripe) s2.set(r.stripe); r.stripe = s2; }
    const out = r.stripe;
    // (the realms flagged at the last draw that hold no land now let go of their flag)
    const was = r.flagged ?? new Int32Array(0);
    for (let i = 0; i < was.length; i++) { const t = was[i]; if (!sizes[t]) { pattern[t] = charge[t] = -1; out[t] = 0; } }
    r.flagged = live;
    const pat = new Uint8Array(NP), both = new Uint8Array(NP * MAX_TURNS), chg = new Uint8Array(NC);
    for (let li = 0; li < live.length; li++) {
        const t = live[li];
        // (its neighbours' patterns, the turns near theirs (both: every turn of that base reading alike) and charges; and
        // whether an older one reads alike)
        pat.fill(0); both.fill(0); chg.fill(0);
        let clash = false;
        for (let j = nbr.off[li]; j < nbr.off[li + 1]; j++) {
            const u = live[nbr.to[j]];
            if (pattern[u] < 0) continue;
            const q = pattern[u];
            pat[q] = 1;
            for (let v = 0; v < TURNS[q]; v++) if (alike(q, v, turn[u])) both[q * MAX_TURNS + v] = 1;
            if (charge[u] >= 0) chg[charge[u]] = 1;
            if (u < t && pattern[t] === q && alike(q, turn[t], turn[u])) clash = true;
        }
        const needP = pattern[t] < 0 || !TURNS[pattern[t]] || clash, needC = charge[t] < 0 || charge[t] === colour[t];
        if (needP || needC) {
            const h = hash(seed, t, 7);
            if (needP) {
                const h3 = hash(seed, t, 17), NB = BASES.length;
                let p = -1, u = 0;
                // (a pattern no neighbour has, at any turn; else a pattern and turn together no neighbour has)
                for (let j = 0; j < NB && p < 0; j++) { const q = BASES[(h + j) % NB]; if (!pat[q]) { p = q; u = h3 % TURNS[q]; } }
                for (let j = 0; j < NB && p < 0; j++) {
                    const q = BASES[(h + j) % NB];
                    for (let i = 0; i < TURNS[q] && p < 0; i++) { const v = (h3 + i) % TURNS[q]; if (!both[q * MAX_TURNS + v]) { p = q; u = v; } }
                }
                if (p < 0) { p = BASES[h % NB]; u = h3 % TURNS[p]; }
                pattern[t] = p; turn[t] = u;
            }
            if (needC) {
                const h2 = hash(seed, t, 11);
                let c = -1;
                for (let j = 0; j < NC && c < 0; j++) { const q = (h2 + j) % NC; if (q !== colour[t] && !chg[q]) c = q; }
                if (c < 0) c = (colour[t] + 1 + h2 % (NC - 1)) % NC;
                charge[t] = c;
            }
        }
        out[t] = 1 + charge[t] + NC * pattern[t];
    }
}
/** Each people's pattern (the Cultures layer), chosen once, when it first holds land, and kept for good: of the six
 *  pairs, the one whose nearest living people (by the middle of its land) is farthest off, so it looks like none next
 *  to it, ties (all beyond FAR_KM) to the pair fewest peoples have, then by a seeded hash; one of the pair by the hash.
 *  A people that splits off takes the other pattern of its parent's pair, unless another people of that pair lives
 *  within FAR_KM. Older peoples choose first. Owner, 2026-11-29: "just seed a people with their own unique pattern that
 *  isnt similar to another one next to it". r.csize: each people's baronies. */
function peoples(r, map) {
    const B = r.B, n = B.n, cult = map.cult, C = r.cults.n / 3, rows = r.cults.a, seed = r.seed | 0;
    if (r.cpat.length < C) { const p = new Int8Array(Math.max(C * 2, 64)).fill(-1); p.set(r.cpat); r.cpat = p; }
    const pat = r.cpat, size = r.csize = new Int32Array(C);
    let fresh = false;
    for (let b = 0; b < n; b++) if (cult[b] >= 0 && map.holder[b] >= 0) size[cult[b]]++;
    for (let c = 0; c < C; c++) if (size[c] && pat[c] < 0) { fresh = true; break; }
    if (!fresh) return;
    // (the middle of each living people's land, a unit vector: its baronies' seats summed)
    const xyz = new Float64Array(3 * C), D = Math.PI / 180;
    // (each barony's seat as a unit vector, worked out once for the run)
    if (!r.seatXYZ) {
        const S = r.seatXYZ = new Float64Array(3 * n);
        for (let b = 0; b < n; b++) {
            const cl = Math.cos(B.lat[b] * D);
            S[3 * b] = cl * Math.cos(B.lon[b] * D); S[3 * b + 1] = cl * Math.sin(B.lon[b] * D); S[3 * b + 2] = Math.sin(B.lat[b] * D);
        }
    }
    const S = r.seatXYZ;
    for (let b = 0; b < n; b++) {
        const c = cult[b];
        if (c < 0 || map.holder[b] < 0) continue;
        xyz[3 * c] += S[3 * b]; xyz[3 * c + 1] += S[3 * b + 1]; xyz[3 * c + 2] += S[3 * b + 2];
    }
    // (as unit vectors, and nearness as the cosine of the angle between two middles, the higher the nearer: the same
    // order as the angle, without an arc cosine for every pair; and only the living peoples with a pattern compared,
    // not every people ever named: 75 ms a draw by 4500 BCE)
    for (let c = 0; c < C; c++) {
        const l = Math.hypot(xyz[3 * c], xyz[3 * c + 1], xyz[3 * c + 2]);
        if (l > 0) { xyz[3 * c] /= l; xyz[3 * c + 1] /= l; xyz[3 * c + 2] /= l; }
    }
    const count = new Int32Array(PAIRS.length), near = new Float64Array(PAIRS.length), far = Math.cos(FAR_KM / 6371);
    const known = [];
    for (let c = 0; c < C; c++) if (size[c] && pat[c] >= 0) { count[KIN[pat[c]]]++; known.push(c); }
    const close = (c, u) => xyz[3 * c] * xyz[3 * u] + xyz[3 * c + 1] * xyz[3 * u + 1] + xyz[3 * c + 2] * xyz[3 * u + 2];
    for (let c = 0; c < C; c++) {
        if (!size[c] || pat[c] >= 0) continue;
        // (how near each pair's nearest living people is, capped at FAR_KM)
        near.fill(far);
        for (const u of known) { const k = KIN[pat[u]], d = close(c, u); if (d > near[k]) near[k] = d; }
        const h = hash(seed, c, 13), parent = rows[3 * c + 1], pp = parent >= 0 ? pat[parent] : -1;
        let p = -1;
        if (pp >= 0 && KIN[pp] >= 0) {
            let ok = true;
            for (let i = 0; i < known.length && ok; i++) { const u = known[i]; if (u !== parent && KIN[pat[u]] === KIN[pp] && close(c, u) > far) ok = false; }
            if (ok) p = pp ^ 1;
        }
        if (p < 0) {
            let best = -1;
            for (let j = 0; j < PAIRS.length; j++) {
                const k = (h + j) % PAIRS.length;
                if (best < 0 || near[k] < near[best] || (near[k] === near[best] && count[k] < count[best])) best = k;
            }
            p = PAIRS[best][(h >>> 8) & 1];
        }
        pat[c] = p; count[KIN[p]]++; known.push(c);
    }
}
/** Each people's colour (the Cultures layer: the people the colour, the realm the pattern; owner, 2026-12-02: "using
 *  the patterns for realms, but the main color for people"), as recolour does the realms': a people that has one keeps
 *  it, the oldest first, a clash between two neighbouring peoples moving the younger; new peoples then choose, the
 *  biggest first, the colour fewest have among those no neighbour has. Over held land only, as peoples() counts it. */
function pcolours(r, map) {
    const g = r.B.graph, n = r.B.n, cult = map.cult, C = r.cults.n / 3, size = r.csize;
    if (r.pcol.length < C) { const p = new Int8Array(Math.max(C * 2, 64)).fill(-1); p.set(r.pcol); r.pcol = p; }
    const col = r.pcol, H = map.holder;
    if (!r.pidx || r.pidx.length !== n) r.pidx = new Int32Array(n);
    const pi = r.pidx;   // (each barony's people, over held land only)
    const start = new Int32Array(C + 1);
    for (let b = 0; b < n; b++) { const c = H[b] >= 0 ? cult[b] : -1; pi[b] = c; if (c >= 0) start[c + 1]++; }
    for (let c = 0; c < C; c++) start[c + 1] += start[c];
    const put = start.slice(0, C), list = new Int32Array(start[C]);
    for (let b = 0; b < n; b++) { const c = pi[b]; if (c >= 0) list[put[c]++] = b; }
    const nbr = bordersOf(g, pi, start, list, C);
    const order = [], fresh = [];
    for (let c = 0; c < C; c++) if (!size[c]) col[c] = -1; else (col[c] >= 0 ? order : fresh).push(c);
    fresh.sort((a, b) => size[b] - size[a] || a - b);
    order.push(...fresh);
    const done = new Uint8Array(C), used = new Uint8Array(NC), count = new Int32Array(NC);
    for (const c of order) {
        used.fill(0);
        for (let j = nbr.off[c]; j < nbr.off[c + 1]; j++) { const u = nbr.to[j]; if (done[u]) used[col[u]] = 1; }
        let k = col[c];
        if (k < 0 || used[k]) {
            k = -1;
            for (let j = 0; j < NC; j++) if (!used[j] && (k < 0 || count[j] < count[k])) k = j;
            if (k < 0) k = col[c] >= 0 ? col[c] : c % NC;   // (all ten around it: keep what it had)
        }
        col[c] = k; count[k]++; done[c] = 1;
    }
}
/** Each top realm's ground in the Cultures layer: the colour of most of its baronies' peoples (-1: none). */
function groundOf(r, map) {
    // (over the living realms only, into a kept array: flags reads it for those alone)
    const { live, start, list } = r.lands, cult = map.cult, out = r.rk.ground, count = new Int32Array(NC);
    for (let i = 0; i < live.length; i++) {
        const t = live[i];
        count.fill(0);
        for (let j = start[i]; j < start[i + 1]; j++) { const c = cult[list[j]]; if (c >= 0 && r.pcol[c] >= 0) count[r.pcol[c]]++; }
        let best = -1;
        for (let k = 0; k < NC; k++) if (count[k] && (best < 0 || count[k] > count[best])) best = k;
        out[t] = best >= 0 ? best : r.colour[t];
    }
    return out;
}
/** The overlay at month m, sent to the shader: each barony's free realm's colour (none where no one holds it) and its
 *  holder — the shader draws the realms translucent over the view's own land, a dark line where free realms meet (or a
 *  realm meets unheld land or the sea), its vassals' borders faint inside. */
function drawOverlay(r, m) {
    CAT ??= REALM_TOKENS.map(rgbOf); INK ??= rgbOf('--pin-ink');
    const T = frameTime, map = T('History · map', () => mapAt(r, m)), Hd = map.holder, n = r.B.n, fill = r.fill, hold = r.hold;
    T('History · realm colours', () => recolour(r, map));
    // (the Cultures layer: the people's colour fills the land, the realm's pattern (its flag's, flags()) lies over it.
    // The old look, the realm's colour and the people's pattern, is the shader's mode 2, kept)
    if (r.cultureOn) { T('History · peoples', () => peoples(r, map)); T('History · people colours', () => pcolours(r, map)); }
    T('History · flags', () => flags(r, map, r.cultureOn ? groundOf(r, map) : r.colour));
    const tops = r.tops, colour = r.colour, stripe = r.stripe, turn = r.turn, cult = map.cult, pcol = r.pcol, pattern = r.pattern, folk = r.cultureOn;
    fill.fill(0); hold.fill(0);
    // (the third row: each barony's epidemic band × 85, the shader's histSick; r.anySick, so the mottle drifts, and the
    // globe draws every frame, only while one shows)
    const extra = r.extra, sick = map.sick;
    extra.fill(0); r.anySick = false;
    if (sick) for (let b = 0; b < n; b++) if (sick[b] > 0) { extra[4 * b] = 85 * sick[b]; r.anySick = true; }
    for (let b = 0; b < n; b++) {
        const t = tops[b], k = 4 * b;
        if (t < 0) continue;
        const pc = folk && cult[b] >= 0 ? pcol[cult[b]] : -1, f = CAT[pc >= 0 ? pc : colour[t]], hb = Hd[b] + 1;
        fill[k] = f[0]; fill[k + 1] = f[1]; fill[k + 2] = f[2]; fill[k + 3] = t === r.pick ? 255 : 129 + t % 126;   // (the shader parts two touching realms of one colour by it; 255 the picked realm, outlined)
        hold[k] = hb & 255; hold[k + 1] = (hb >> 8) & 255; hold[k + 2] = (hb >> 16) | (hb < 1 << 20 ? turn[t] << 4 : 0); hold[k + 3] = stripe[t];   // (B's high half: the flag's turn)
    }
    if (!r.sent) { globe.setHistoryGrid(r.grid, r.w, r.h, r.gridRows); globe.setHistoryColours(CAT); sendStripes(); r.sent = true; }
    T('History · to the globe', () => globe.setHistoryState(fill, hold, SW, fill.length / (4 * SW), extra));
    r.lastMap = map;
    if (r.cultureOn) r.namesWant = T('History · names asked', () => namesSig(r, map));
    r.drawnM = m;
    r.census = T('History · census', () => censusHTML(r, map, m));
    r.techs = T('History · techs', () => techsView(r, m));
    r.chronicle = T('History · chronicle', () => chronicleHTML(r, m));
    r.tally = T('History · tally', () => tallyHTML(r, m));
}
// (the picked realm's outline's colour until one is picked (the Picked realm foldout, LINE_KINDS K): map-pick)
let PICK = null;
// (the Epidemics chip: the mottle where an epidemic passes, with the Disease module on; remembered with the look)
let sickOn = true;
const STILL = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const SICK_WORDS = ['', 'fading', 'passing through', 'raging'];
let namesOn = true, ATLAS = null, HN_INK = null, HN_HALO = null;
// (the peoples' names: laid in their own worker (names-worker.js) when who lives where has changed, at most every
// NAMES_MS while the film plays (each new layout moves the names) and at once when it stops; drawn by the ground's shader
// beneath the realms' colours (history-glsl.js histNames). The look of a people's name, as the old States overlay's state
// names (name-layout.js SURFACE_NAMES.state), in italics, as an atlas letters a people)
// (spaceMax 2.5 em, the layout's own 0.6: a big people's name is letter-spaced across its land as an atlas spreads a
// region's name, where at most 0.6 em it stopped at about 2,000 km; owner, 2026-12-02: names that don't "stretch across
// its whole area")
const NAMES_MS = 1500, PEOPLE_NAME = { breadth: 0.7, maxKm: 260, spaceMax: 2.5, style: 'italic 600', alpha: 1 };
/** Which peoples hold which land, as a number: the names are laid again when it changes. */
function namesSig(r, map) {
    const Hd = map.holder, cult = map.cult, n = r.B.n;
    let sig = n;
    for (let b = 0; b < n; b++) sig = Math.imul(sig ^ (Hd[b] >= 0 ? cult[b] + 2 : 0), 16777619) >>> 0;
    return sig;
}
/** Each frame: the names shown or hidden, and a new layout asked of the worker when one is due (none waiting on it). */
function syncNames(r, now) {
    const show = historyOverlay.on && namesOn && r.cultureOn && !!r.nw;
    if (ATLAS?.stale && document.fonts?.status === 'loaded') { ATLAS.redraw(); r.namesLaid = -1; }
    globe.setHistoryNamesShown(show && r.namesSent, HN_INK, HN_HALO);
    if (!show || !r.lastMap || r.namesBusy || r.namesLaid === r.namesWant) return;
    if (r.playing && r.namesSent && now - r.namesAt < NAMES_MS) return;
    ATLAS ??= namesAtlas(PEOPLE_NAME.style);
    HN_INK ??= rgbOf('--map-label').map(v => v / 255); HN_HALO ??= rgbOf('--map-halo').map(v => v / 255);
    const map = r.lastMap, Hd = map.holder, cult = map.cult, C = r.cults.n / 3, texts = new Array(C).fill(null), chars = new Set();
    for (let b = 0; b < r.B.n; b++) {
        const p = Hd[b] >= 0 ? cult[b] : -1;
        if (p < 0 || p >= C || texts[p]) continue;
        texts[p] = r.names.people(p).toUpperCase();
        for (const ch of texts[p]) chars.add(ch);
    }
    r.namesBusy = true; r.namesAt = now; r.namesAsked = r.namesWant;
    r.nw.postMessage({ id: r.namesAsked, holder: Hd, cult, C, texts, ems: ATLAS.widths(chars), look: PEOPLE_NAME });
}
/** A layout back from the worker: its letters and the atlas their shapes are in, one texture for the ground's shader. */
function namesBack(r, d) {
    r.namesBusy = false; r.namesLaid = d.id;
    // (one byte texture SIDE wide (the ground's shader has sixteen textures at most): the atlas's rows, GUARD blank rows
    // (its smaller mips never reach past them), then from texel d0 the buckets (RGB the first of their letters in the
    // list, A how many), from lo the list (RGB a letter), from go the letters, three texels each: RGB u, A its turn's
    // high byte; RGB v, A its cell in the atlas; RG its size (1/16 km), B its turn's low byte)
    const G = d.glyphs.length / 6, nb = d.bx * d.by, L = d.list.length, GUARD = 64;
    const d0 = (SIDE + GUARD) * SIDE, lo = d0 + nb, go = lo + L, rows = GUARD * Math.ceil((go + 3 * G) / SIDE / GUARD);
    const data = new Uint8Array(4 * SIDE * rows);
    const put = (t, v) => { data[4 * t] = v & 255; data[4 * t + 1] = (v >> 8) & 255; data[4 * t + 2] = (v >> 16) & 255; };
    for (let k = 0; k < nb; k++) { put(d0 + k, d.bucket[2 * k]); data[4 * (d0 + k) + 3] = Math.min(255, d.bucket[2 * k + 1]); }
    for (let j = 0; j < L; j++) put(lo + j, d.list[j]);
    const F = (1 << 24) - 1;
    for (let i = 0; i < G; i++) {
        const o = 6 * i, k = ATLAS.slot(String.fromCodePoint(d.glyphs[o])), t = go + 3 * i;
        const ang = Math.round(((d.glyphs[o + 4] / (2 * Math.PI)) % 1 + 1) % 1 * 65535), fs = k < 0 ? 0 : Math.min(65535, Math.round(d.glyphs[o + 5] * 16));
        put(t, Math.round(d.glyphs[o + 1] * F)); data[4 * t + 3] = ang >> 8;
        put(t + 1, Math.round(d.glyphs[o + 2] * F)); data[4 * (t + 1) + 3] = Math.max(0, k);
        data[4 * (t + 2)] = fs & 255; data[4 * (t + 2) + 1] = fs >> 8; data[4 * (t + 2) + 2] = ang & 255;
    }
    data.set(ATLAS.data); ATLAS.sent();
    globe.setHistoryNames({ data, side: SIDE, rows, bx: d.bx, by: d.by, d0, lo, go });
    r.namesSent = true;
}
const big = p => (p >= 1e9 ? `${(p / 1e9).toFixed(2)} billion` : p >= 1e6 ? `${(p / 1e6).toFixed(1)} million` : fmt.format(Math.round(p)));
// The Info panel's census: fixed rows in the page whose values are replaced in place (censusShow), so a click on the
// biggest realm's name, a fold-out's open or shut and a list's scroll all survive the yearly redraw.
const CENSUS = [['free', 'Free realms'], ['vassals', 'Vassals'], ['held', 'Baronies'], ['biggest', 'Biggest'], ['avg', 'Average realm'], ['people', 'People']];
// (the deaths so far by cause, state.js DEAD's order, folded under their total)
const DEATHS = [['dWar', 'In wars'], ['dBreak', 'In break-aways'], ['dFamine', 'Starved'], ['dDisease', 'Of disease']];
// (the world right now, history-worker.js nowOf's order: each row's words for its count; — where its module is off)
const NOW = [['nHungry', 'Hungry', n => `${fmt.format(n)} ${n === 1 ? 'barony' : 'baronies'} short of food`],
    ['nSick', 'Sick', n => `${fmt.format(n)} ${n === 1 ? 'barony' : 'baronies'} in an epidemic`],
    ['nBroke', 'Broke', n => `${fmt.format(n)} ${n === 1 ? 'realm' : 'realms'} in debt or taxing more`],
    ['nTax', 'Tax raised', v => `+${(100 * v).toFixed(1)} % on average`]];
const CENSUS_HTML = CENSUS.map(([k, label]) => `<div class="states-card__row"><b>${label}</b><span${k === 'biggest' ? '' : ` data-h="c_${k}"`}>${k === 'biggest'
    ? '<button type="button" class="history-card__goto" data-h="goto" data-hover-tip="Show it in the middle of the view." hidden></button><span data-h="c_biggest"></span><button type="button" class="evo-farm-chip history-card__follow" data-h="follow" aria-pressed="false" data-hover-tip="Keep the view on whichever realm is the biggest, outlined, moving only when another becomes the biggest." hidden>Follow</button><span class="history-card__by" data-h="bigBy" role="group" aria-label="Biggest by" hidden><button type="button" class="evo-farm-chip" data-by="people">By people</button><button type="button" class="evo-farm-chip" data-by="baronies">By baronies</button></span>' : ''}</span></div>`).join('')
    + `<details class="history-card__fold"><summary><b>Right now</b><span></span></summary>
        ${NOW.map(([k, label]) => `<div class="states-card__row"><b>${label}</b><span data-h="c_${k}"></span></div>`).join('')}</details>`
    + `<details class="history-card__fold"><summary><b>Deaths</b><span data-h="c_dead"></span></summary>
        ${DEATHS.map(([k, label]) => `<div class="states-card__row"><b>${label}</b><span data-h="c_${k}"></span></div>`).join('')}</details>`
    + `<details class="history-card__fold" data-h="pplFold" hidden><summary><b>Peoples</b><span data-h="pplCount"></span></summary>
        <ul class="history-card__peoples" data-h="pplList" aria-label="The largest peoples"></ul></details>`;
/** The census's values at month m: { free, vassals, held, goto (the biggest realm, -1 none), gotoName, biggest (the
 *  rest of its row), people, dead (the total), dWar, dBreak, dFamine, dDisease, nHungry, nSick, nBroke, nTax, peoples ({ count, rows }, or null without the Culture module) }. */
function censusHTML(r, map, m) {
    let free = 0, vassals = 0, held = 0, biggest = -1;
    // (over the living realms (recolour's), not every realm ever made; each holder counted once by a mark)
    const sizes = r.sizes, live = r.lands.live, K = r.rk, mark = K.mark, ms = ++K.markStamp;
    for (let i = 0; i < live.length; i++) { const t = live[i]; free++; if (biggest < 0 || sizes[t] > sizes[biggest]) biggest = t; }
    for (let b = 0; b < r.B.n; b++) {
        const h = map.holder[b];
        if (h < 0) continue;
        held++;
        if (mark[h] !== ms) { mark[h] = ms; if (map.liege[h] >= 0) vassals++; }
    }
    let p = null, dead = null, now = null, top = null;
    for (const e of r.people) { if (e.m > m) break; p = e.people; dead = e.dead; now = e.now ?? null; top = e.top ?? null; }
    // (the biggest by people, as the worker counted it at the year's end, if that realm still holds land at the month
    // shown; else, and in a run kept before 2026-12-02, by baronies)
    const byPeople = bigBy === 'people' && top && top[0] < map.n && sizes[top[0]] > 0;
    if (byPeople) biggest = top[0];
    return {
        free: fmt.format(free), vassals: fmt.format(vassals), held: `${fmt.format(held)} held of ${fmt.format(r.B.n)}`,
        goto: biggest, gotoName: biggest < 0 ? '' : esc(r.names.realm(biggest)), biggest: biggest < 0 ? '—' : `, ${byPeople ? `${big(top[1])} people, ` : ''}${fmt.format(sizes[biggest])} baronies`,
        people: p == null ? '—' : big(p),
        // (the average free realm, its vassals in: people as the worker counted them at the year's end (none in a run
        // kept before 2026-12-02), baronies at the month shown)
        avg: free ? `${top && top[3] ? `${big(top[2] / top[3])} people, ` : ''}${fmt.format(Math.round(held / free))} baronies` : '—',
        // (a run kept before 2026-12-02 counted the war's dead alone, as one number)
        ...(() => {
            const d = dead == null ? null : typeof dead === 'number' ? [dead, 0, 0, 0] : dead, o = { dead: d ? big(d.reduce((a, x) => a + x, 0)) : '—' };
            DEATHS.forEach(([k], i) => { o[k] = d ? big(d[i] ?? 0) : '—'; });
            NOW.forEach(([k, , say], i) => { o[k] = now && now[i] != null ? say(now[i]) : '—'; });
            return o;
        })(),
        peoples: r.cultureOn && r.csize ? peoplesView(r) : null,
    };
}
/** The biggest realm's name's hover: what a click does, then the techs it knows at the month shown, the latest first
 *  (asked of the worker, which keeps when each realm got each, history-worker.js techsOf; each month drawn asks again,
 *  so the words are ready by the time the pointer gets there, and the answer fills them in when it comes). */
function gotoTip(r, t) {
    const tl = r ? techsAt(r, t, r.drawnM) : null;
    // (one line a field, the biggest field first, its techs by era then name: "Food (3): Cultivation, Herding, Irrigation")
    let techs = '';
    if (tl && !tl.length) techs = '\nIt knows no techs yet.';
    else if (tl) {
        const by = new Map(), T = r.techList ?? [];
        for (const j of tl) { const f = T[j]?.field || 'Other'; if (!by.has(f)) by.set(f, []); by.get(f).push(j); }
        const era = j => ERAS.indexOf(T[j]?.era), name = j => r.names.tech(j);
        const rows = [...by].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
            .map(([f, js]) => `{var(--ink)}${f} (${js.length}): ${js.sort((a, b) => era(a) - era(b) || name(a).localeCompare(name(b))).map(name).join(', ')}`);
        techs = `\nTechs it knows: ${tl.length}\n${rows.join('\n')}`;
    }
    ui.goto.removeAttribute('title');
    ui.goto.dataset.hoverTip = `${r?.pick === t ? 'Stop outlining it.' : 'Show it in the middle of the view, outlined.'}${techs}`;
}
/** The census into its fixed rows (c: censusHTML's, or null to empty them). */
function censusShow(c) {
    for (const [k] of CENSUS) if (k !== 'biggest') setHTML(ui[`c_${k}`], c ? c[k] : '');
    for (const k of ['dead', ...DEATHS.map(([d]) => d), ...NOW.map(([d]) => d)]) setHTML(ui[`c_${k}`], c ? c[k] : '');
    setHTML(ui.c_biggest, c ? c.biggest : '');
    ui.goto.hidden = ui.follow.hidden = ui.bigBy.hidden = !c || c.goto < 0;
    // (Follow: the biggest realm picked and the view on it, moved only when another becomes the biggest)
    if (follow && run && c && c.goto >= 0 && c.goto !== run.pick) { run.pick = c.goto; run.drawnM = -1; centreRealm(c.goto); }
    if (c && c.goto >= 0) { setHTML(ui.goto, c.gotoName); ui.goto.dataset.goto = c.goto; ui.goto.setAttribute('aria-pressed', String(run.pick === c.goto)); gotoTip(run, c.goto); }
    ui.pplFold.hidden = !c?.peoples;
    if (c?.peoples) { setHTML(ui.pplCount, c.peoples.count); setHTML(ui.pplList, c.peoples.rows); }
}
// (each tech's share of the realms holding land that know it, as the worker counted it at the year shown; the known ones,
// most widespread first, or by name: techSort). Its fold-out stays in the page and only its rows are replaced, so its scroll survives the
// yearly redraw: { count, rows }, or null with techs off
let techSort = 'share';
function techsView(r, m) {
    let techs = null;
    for (const e of r.people) { if (e.m > m) break; techs = e.techs; }
    if (!techs) return null;
    const list = [];
    for (let j = 0; j < techs.length; j++) if (techs[j]) list.push(j);
    const name = j => r.names.tech(j);
    list.sort(techSort === 'name' ? (a, b) => name(a).localeCompare(name(b)) || a - b : (a, b) => techs[b] - techs[a] || a - b);
    const pct = v => (v >= 1000 ? `${Math.round(v / 100)}%` : v >= 10 ? `${(v / 100).toFixed(1)}%` : '&lt;0.1%');
    const rows = list.map(j => `<li tabindex="0" data-hover-tip="${esc(r.techTips[j] ?? '')}"><span>${esc(r.names.tech(j))}</span><span>${pct(techs[j])}</span></li>`).join('');
    return { count: `${fmt.format(list.length)} known`, rows: rows || '<li class="history-card__none">None yet</li>' };
}
// (each tech's stats for its row's hover, js/a11y.js data-hover-tip: its modify rows with what they do in numbers, as
// modules/tech.js learn applies them: a step adds TECH_STEP to the stat's multiplier (a % row adds that %), a span step
// multiplies the span by SPAN_STEP (state.js spanOf), a sea aid the leg by AID_STEP, a hull's =N sets it (state.js legOf); a rank (unlock_title_tier) is the depth of the vassal ladder it opens
// (state.js rankOf: rank − 1 tiers of vassals); a stat nothing reads yet marked "later")
function techTips(pack) {
    const K = pack.knobs, step = K.TECH_STEP ?? 0.15, spanStep = K.SPAN_STEP ?? 1.5, aid = K.AID_STEP ?? 1.25;
    const pct = v => `${v >= 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)}%`;
    return pack.techs.map(t => {
        const stats = t.effects.filter(e => e.verb === 'modify' || e.tier).map(e => {
            if (e.tier) return `- rank ${e.good.replace(/_/g, ' ')}: ${e.tier > 1 ? `vassals ${e.tier - 1} tier${e.tier > 2 ? 's' : ''} deep` : 'no vassals'}`;
            // (a hull sets its leg or speed outright, the best known winning; a sea aid multiplies the leg by AID_STEP)
            const by = e.level ? `${e.level} km${e.stat === 'sail_km_per_day' ? ' a day' : ''}`
                : e.stat === 'span' || e.stat === 'sea_reach' ? `×${+Math.pow(e.stat === 'span' ? spanStep : aid, e.steps).toFixed(2)}` : pct(e.pct || e.steps * step);
            return `- ${[e.stat, e.good, by, e.where].filter(Boolean).join(' ').replace(/_/g, ' ')}${e.fields.length ? '' : ' (later)'}`;
        });
        return stats.length ? stats.join('\n') : 'No stats';
    });
}
// (the largest peoples, by baronies held, each with its colour as the map draws it; the rest counted)
const PEOPLE_ROWS = 6;
function peoplesView(r) {
    const size = r.csize, list = [];
    for (let c = 0; c < size.length; c++) if (size[c]) list.push(c);
    list.sort((a, b) => size[b] - size[a] || a - b);
    const rows = list.slice(0, PEOPLE_ROWS).map(c => {
        const parent = r.cults.a[3 * c + 1];
        return `<li>${chip(r.pcol[c])}<span><b>${esc(r.names.people(c))}</b>${parent >= 0 ? `, from the ${esc(r.names.people(parent))}` : ''} · ${fmt.format(size[c])} baronies</span></li>`;
    }).join('');
    const rest = list.length - PEOPLE_ROWS;
    return { count: fmt.format(list.length), rows: `${rows}${rest > 0 ? `<li class="history-card__none">and ${fmt.format(rest)} more</li>` : ''}` };
}
/** A people's colour as a small square (its token, so it follows the palette). */
const chip = k => `<span class="history-card__swatch" style="background: var(${REALM_TOKENS[k] ?? '--rule'})" aria-hidden="true"></span>`;
/** A people's pattern as a small picture, in the ink of the text around it (histBand's sixteen, simplified). */
function swatch(p) {
    const L = (d, w = 1.3) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}"/>`;
    const F = d => `<path d="${d}" fill="currentColor"/>`;
    const at = (f, step = 8) => { let o = ''; for (let y = step / 2; y < 16; y += step) for (let x = step / 2; x < 16; x += step) o += f(x, y); return o; };
    const P = [
        L('M0 2H16M0 6H16M0 10H16M0 14H16'), L('M2 0V16M6 0V16M10 0V16M14 0V16'),
        L('M-4 4L4 -4M-4 12L12 -4M-4 20L20 -4M4 20L20 4M12 20L20 12'), L('M-4 12L4 20M-4 4L12 20M-4 -4L20 20M4 -4L20 12M12 -4L20 4'),
        L('M0 4H16M0 12H16M4 0V16M12 0V16', 1), L('M-4 12L12 -4M4 20L20 4M-4 4L12 20M4 -4L20 12', 1),
        at((x, y) => `<circle cx="${x}" cy="${y}" r="1.8" fill="currentColor"/>`), at((x, y) => `<circle cx="${x}" cy="${y}" r="2.3" fill="none" stroke="currentColor" stroke-width="1.1"/>`),
        F('M0 0H4V4H0ZM8 0H12V4H8ZM4 4H8V8H4ZM12 4H16V8H12ZM0 8H4V12H0ZM8 8H12V12H8ZM4 12H8V16H4ZM12 12H16V16H12Z'),
        at((x, y) => F(`M${x} ${y - 2.6}L${x + 2.6} ${y}L${x} ${y + 2.6}L${x - 2.6} ${y}Z`)),
        L('M0 4Q4 1 8 4T16 4M0 12Q4 9 8 12T16 12'), L('M4 0Q1 4 4 8T4 16M12 0Q9 4 12 8T12 16'),
        L('M0 5L4 2L8 5L12 2L16 5M0 13L4 10L8 13L12 10L16 13'), L('M5 0L2 4L5 8L2 12L5 16M13 0L10 4L13 8L10 12L13 16'),
        at((x, y) => L(`M${x - 2.5} ${y}H${x + 2.5}M${x} ${y - 2.5}V${y + 2.5}`, 1.4)), at((x, y) => L(`M${x - 2} ${y - 2}L${x + 2} ${y + 2}M${x + 2} ${y - 2}L${x - 2} ${y + 2}`, 1.4)),
    ];
    return `<svg class="history-card__swatch" viewBox="0 0 16 16" aria-hidden="true">${P[p] ?? ''}</svg>`;
}
// (Follow: the view kept on the biggest realm; see censusShow)
let follow = false;
// (what makes a realm the biggest, for the census's name, Follow and the outline: 'people' (its vassals' counted in) or
// 'baronies' (owner, 2026-12-02: "the option to follow either by baronies or people"); remembered with the look)
let bigBy = 'people';
function showBigBy() {
    if (!ui?.bigBy) return;
    for (const b of ui.bigBy.children) { const on = b.dataset.by === bigBy; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
}
function setFollow(on) {
    follow = on;
    if (ui?.follow) { ui.follow.classList.toggle('on', on); ui.follow.setAttribute('aria-pressed', String(on)); }
}
/** The view turned to the middle of top realm k's land (its vassals' too), as it stands at the month drawn. */
function centreRealm(k) {
    if (!run?.tops || !globe?.centreOn) return;
    const B = run.B, D = Math.PI / 180;
    let x = 0, y = 0, z = 0;
    for (let b = 0; b < B.n; b++) if (run.tops[b] === k) {
        const la = B.lat[b] * D, lo = B.lon[b] * D;
        x += Math.cos(la) * Math.cos(lo); y += Math.cos(la) * Math.sin(lo); z += Math.sin(la);
    }
    if (x || y || z) globe.centreOn(Math.atan2(z, Math.hypot(x, y)) / D, Math.atan2(y, x) / D);
}
// the chronicle's filter: which kinds of entry, and one realm or all (the foundings are thousands: off at first)
const KINDS = [['Founded', [CHRONICLE.FOUNDED]], ['Rose up', [CHRONICLE.SPLIT]], ['Conquered', [CHRONICLE.FELL]],
    ['Broke free', [CHRONICLE.LEFT_ANGRY, CHRONICLE.LEFT_STRONG]], ['Beaten back', [CHRONICLE.CRUSHED]], ['Heirs', [CHRONICLE.PARTED]],
    ['New peoples', [CHRONICLE.PEOPLE]], ['Courts', [CHRONICLE.ADOPTED]], ['Inventions', [CHRONICLE.INVENTED]]];
const SHOWN = new Set(KINDS.slice(1).flatMap(k => k[1]));
let pickRealm = -1;
function filterHTML() {
    return KINDS.map(([name, ks], i) => { const on = SHOWN.has(ks[0]); return `<button type="button" class="evo-farm-chip${on ? ' on' : ''}" data-f="${i}" aria-pressed="${on}">${name}</button>`; }).join('');
}
// the break-aways measured (tally.js), up to the month shown: how many of each, how big, and the realm they left
const TALLY_NAMES = ['Rose up', 'Broke free, lords angry', 'Broke free, stronger', 'Beaten back', 'Shared inheritance', 'Conquered'];
function tallyHTML(r, m) {
    let t = null;
    for (const e of r.people) { if (e.m > m) break; t = e.tally; }
    if (!t) return '<p class="history-card__none">Nothing yet.</p>';
    const n = x => fmt.format(x);
    const table = (cap, cols, cell) => `<table class="history-card__tally"><caption>${cap}</caption><thead><tr><th></th>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${
        TALLY_KINDS.map((k, i) => `<tr><th>${TALLY_NAMES[i]}</th>${cols.map((c, j) => `<td>${cell(i * ROW, j, k)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    const fell = k => k === CHRONICLE.FELL;
    return `<div class="history-card__tally-box">${
        table('How many, by baronies broken away', ['All', ...SIZES], (o, j, k) => (j === 0 ? n(t[o]) : fell(k) ? '' : n(t[o + j])))
    }${table('The realm they left: its baronies, and how deep it sat (0: a free realm)', [...SIZES, ...DEPTHS.map(d => `Depth ${d}`)],
        (o, j, k) => (fell(k) ? '' : n(t[o + 1 + SIZES.length + j])))}</div>`;
}
function chronicleHTML(r, m) {
    const a = r.chron.a, out = [];
    for (let i = r.chron.n - 5; i >= 0 && out.length < CHRONICLE_LINES; i -= 5) {
        if (a[i] >= m || !SHOWN.has(a[i + 1]) || (pickRealm >= 0 && a[i + 2] !== pickRealm && a[i + 3] !== pickRealm)) continue;
        const e = { month: a[i], year: r.start + Math.floor(a[i] / 12), kind: a[i + 1], realm: a[i + 2], other: a[i + 3], size: a[i + 4] };
        out.push(`<li><button type="button" data-m="${e.month + 1}"><b>${yearText(e.year)}</b> ${esc(words(e, r.names).replace(/^[^:]*: /, ''))}</button></li>`);
    }
    return out.length ? out.join('') : '<li class="history-card__none">Nothing of these yet.</li>';
}

// ── the module picker: which modules and features the next run uses, and their knobs (the pack's own choice at first)
const choice = { modules: {}, features: {}, knobs: {} };
let applied = JSON.stringify(choice);
// (a knob's value as shown: a share in %, else the number, three figures at most)
const knobText = (v, how) => how === '%' ? `${+(100 * v).toPrecision(3)}%` : String(+v.toPrecision(3));
const knobInt = (pack, id) => [pack.knobs[id], ...pack.ranges[id]].every(Number.isInteger);
// (how often a module runs: a divisor of 12 months within the pack's low…high for it, so every cadence meets at the new
// year; the tick stays a month and modules on one cadence start in different months (tick.js). Owner, 2026-11-30: give
// every module its own update interval, the defaults as before, to shave time off when a history needs it)
const EVERY = [1, 2, 3, 4, 6, 12];
const everyText = n => (n === 1 ? 'month' : n === 12 ? 'year' : `${n} months`);
const everyList = (pack, id) => EVERY.filter(n => n >= pack.every[id][0] && n <= pack.every[id][1]);
const everyOf = {};   // (module → the cadence its card shows, kept while the module is off)
const everyNow = (pack, id) => everyOf[id] ?? (choice.modules[id] > 0 ? choice.modules[id] : pack.modules[id] > 0 ? pack.modules[id] : everyList(pack, id)[0]);
function modsHTML(pack) {
    const built = MODULES.filter(m => !m.empty), later = MODULES.filter(m => m.empty);
    const box = (key, on, name, desc, sub = false) => `<label class="history-card__mod${sub ? ' history-card__mod--feature' : ''}">
        <input type="checkbox" data-k="${key}"${on ? ' checked' : ''}><span><b>${esc(name)}</b> ${esc(desc)}</span></label>`;
    const every = g => {
        const opts = everyList(pack, g), v = everyNow(pack, g), i = Math.max(0, opts.indexOf(v));
        return `<label class="history-card__knob"><span>Runs every (less often is faster, in coarser steps)</span>
                <input type="range" data-c="${g}" min="0" max="${opts.length - 1}" step="1" value="${i}"
                    aria-label="Runs every, ${everyText(opts[0])} to ${everyText(opts[opts.length - 1])}" aria-valuetext="${everyText(opts[i])}"><output>${everyText(opts[i])}</output></label>`;
    };
    const knobs = (g, sub = false) => {
        const list = (KNOBS[g] || []).filter(([id]) => id in pack.knobs && pack.ranges[id][0] < pack.ranges[id][1]);
        const lead = !sub && pack.every[g] && everyList(pack, g).length > 1 ? every(g) : '';
        if (!list.length && !lead) return '';
        return `<details class="history-card__knobs${sub ? ' history-card__knobs--feature' : ''}"><summary>Settings</summary>${lead}${list.map(([id, name, how = '']) => {
            const v = pack.knobs[id], [lo, hi] = pack.ranges[id];
            return `<label class="history-card__knob"><span>${esc(name)}</span>
                <input type="range" data-n="${id}" data-g="${g}" data-how="${how}" min="${lo}" max="${hi}" step="${knobInt(pack, id) ? 1 : 'any'}" value="${v}"
                    aria-label="${esc(name)}, ${esc(knobText(lo, how))} to ${esc(knobText(hi, how))}"><output>${knobText(v, how)}</output></label>`;
        }).join('')}</details>`;
    };
    // (a module with several features folds them away, each with its own settings)
    const feats = m => {
        const list = (m.features || []).map(x => box(`f:${m.id}.${x.id}`, !!pack.features[`${m.id}.${x.id}`], x.name, x.desc, true) + knobs(`${m.id}.${x.id}`, true)).join('');
        return (m.features || []).length > 1 ? `<details class="history-card__knobs history-card__feats"><summary>Features (${m.features.length})</summary>${list}</details>` : list;
    };
    // (each module's techs, folded: the techs/<module>.tsv rows, by era, each with what it needs and does; an effect
    // nothing reads yet says "later", so what is missing shows)
    const ERA = { neolithic: 'Neolithic', bronze: 'Bronze Age', iron: 'Iron Age', castle: 'Castle age' };
    const named = new Map(pack.techs.map(t => [t.id, t.name]));
    const names = ids => ids.map(id => esc(named.get(id) || id));
    const effect = e => `${esc(e.text.replace(/^modify\s+/, '').replace(/_/g, ' '))}${e.fields.length ? '' : ' <i>later</i>'}`;
    const techs = (id, label = 'Techs') => {
        const list = pack.techs.filter(t => t.module === id).sort((a, b) => ERAS.indexOf(a.era) - ERAS.indexOf(b.era));
        if (!list.length) return '';
        const working = list.filter(t => t.effects.some(e => e.fields.length)).length;
        return `<details class="history-card__knobs history-card__techs"><summary>${esc(label)} (${list.length}, ${working} at work)</summary><ul>${list.map(t => {
            const needs = [t.needs.length ? names(t.needs).join(', ') : '', t.any.length ? `one of ${names(t.any).join(', ')}` : ''].filter(Boolean).join('; ');
            return `<li><b>${esc(t.name)}</b> <span class="history-card__tech-meta">${ERA[t.era] || esc(t.era)} · ${esc(t.field)}</span>`
                + (needs ? `<span>Needs ${needs}</span>` : '')
                + `<span>${t.effects.length ? t.effects.map(effect).join('; ') : 'No effects listed'}</span></li>`;
        }).join('')}</ul></details>`;
    };
    return built.map(m => box(`m:${m.id}`, pack.modules[m.id] > 0, ...(ABOUT[m.id] || [m.id, ''])) + knobs(m.id) + feats(m) + techs(m.id)).join('')
        + `<p class="history-card__note">Not built yet: ${later.map(m => esc((ABOUT[m.id] || [m.id])[0])).join(', ')}.</p>`
        + later.map(m => techs(m.id, `${(ABOUT[m.id] || [m.id])[0]}'s techs`)).join('');
}
function mountMods() {
    packOnce().then(pack => {
        ui.mods.innerHTML = modsHTML(pack);
        const moduleOn = m => m in choice.modules ? choice.modules[m] > 0 : pack.modules[m] > 0;
        const featureOn = x => moduleOn(x.split('.')[0]) && (x in choice.features ? choice.features[x] : !!pack.features[x]);
        // (a module off greys its features; a module or feature off greys its knobs)
        const grey = () => {
            for (const el of ui.mods.querySelectorAll('[data-k^="f:"]')) el.disabled = !moduleOn(el.dataset.k.slice(2).split('.')[0]);
            for (const el of ui.mods.querySelectorAll('[data-c]')) el.disabled = !moduleOn(el.dataset.c);
            for (const el of ui.mods.querySelectorAll('[data-n]')) el.disabled = !(el.dataset.g.includes('.') ? featureOn(el.dataset.g) : moduleOn(el.dataset.g));
        };
        grey();
        ui.mods.onchange = e => {
            const k = e.target.dataset?.k;
            if (!k) return;
            const [kind, id] = k.split(':'), on = e.target.checked;
            if (kind === 'm') setModule(id, on ? (pack.every[id] ? everyNow(pack, id) : pack.modules[id] || 12) : 0);
            else { if (!!pack.features[id] === on) delete choice.features[id]; else choice.features[id] = on; }
            grey();
            markChoice();
        };
        // (a knob: kept to three figures; back at the pack's value, no longer a change)
        // (a module's cadence or off: back at the pack's own, no longer a change)
        const setModule = (id, v) => { if (v === pack.modules[id]) delete choice.modules[id]; else choice.modules[id] = v; };
        ui.mods.oninput = e => {
            const c = e.target.dataset?.c;
            if (c) {
                const v = everyList(pack, c)[+e.target.value];
                everyOf[c] = v;
                e.target.nextElementSibling.textContent = everyText(v);
                e.target.setAttribute('aria-valuetext', everyText(v));
                if (moduleOn(c)) setModule(c, v);
                markChoice();
                return;
            }
            const id = e.target.dataset?.n;
            if (!id) return;
            const v = +(+e.target.value).toPrecision(3);
            e.target.nextElementSibling.textContent = knobText(v, e.target.dataset.how);
            if (v === pack.knobs[id]) delete choice.knobs[id]; else choice.knobs[id] = v;
            markChoice();
        };
    }, () => {});
}
function markChoice() { if (ui) { const dirty = JSON.stringify(choice) !== applied; ui.dirty.hidden = !dirty; const t = dirty ? 'Run again with these' : 'Run again'; if (ui.run.title !== t) { ui.run.title = t; ui.run.setAttribute('aria-label', t); } } }

// ── the card
let card = null, ui = null, lastT = 0, speed = 50, keysOn = false;
// (one thing after another on load, not everything at once (owner, 2026-12-02), each step as soon as the one before is
// done: the history starts once the world is built and the picture asked for painted (planet-view.js picturing, the
// Satellite's above all; at most SETTLING_MAX_MS), and the page has then drawn CALM_FRAMES frames in a row, none longer
// than LONG_MS (what the picture set going, a shader built, has been drawn); its helpers and simulation once the page has
// taken the baronies and drawn CALM_FRAMES frames in a row after them (the worker's 'settled'). It waited for fixed quiet
// times (1.5 s calm, then 1 s): owner, 2026-12-02, "dont do a senseless waiting, but wait until its ready for the next
// step". calmRun: the frames in a row so far)
let lastLong = -Infinity, waitFrom = null, calmRun = 0;
const LONG_MS = 120, CALM_MS = 1500, SETTLE_MS = 1000, SETTLING_MAX_MS = 30000, CALM_FRAMES = 3;
// (the Layers choice: the patterns on (the peoples with the culture module, else the flags) or none, a cell's size in km,
// the share of each cell in the pattern; live, mid-run. The shader's mode: 0 none, 1 flags, 3 cultures (2, the realm's
// colour and the people's pattern, kept but no longer sent))
// (lines: each kind of line's own width in px, opacity and colour, sRGB 0…1, the ink until one is picked; R the realms',
// S the realms' in the Cultures layer, P the peoples', U the peoples' where they meet land no
// realm holds yet (owner, 2026-11-30: "another set for when a border touches a barony that isnt occupied yet"), W the
// peoples' where they meet the wild, land too poor for any barony (owner, 2026-11-30: "another for un inhabitable land
// border"), B the baronies'; owner, 2026-11-30:
// "two sets, one for the pattern style and one for its border style"; owner, 2026-11-30: "one for width and the other for opacity, and also add a color
// picker, and each one of them (barony, people, realm) should be its own foldout")
const LINE_KINDS = [
    { k: 'R', name: 'Realm borders', px: 3.5, max: 6, op: 0.85, what: 'the borders between realms, with Flags or None' },
    { k: 'S', name: 'Realm lines', px: 0, max: 6, op: 0.6, what: 'the lines between realms in the Cultures layer, where the realms are the patterns' },
    { k: 'P', name: 'People lines', px: 1.5, max: 10, op: 0.9, what: 'the line round each people' },
    { k: 'U', name: 'People lines on unheld land', px: 1.5, max: 10, op: 0.9, what: 'the line round each people where it meets land no realm holds' },
    { k: 'W', name: 'People lines on wild land', px: 1.5, max: 10, op: 0.9, what: 'the line round each people where it meets land too poor for any barony' },
    { k: 'B', name: 'Barony lines', px: 0, max: 4, op: 0.7, what: 'the lines between baronies' },
    // (owner, 2026-12-02: "Add a picker"; white, map-pick, by default rather than the ink)
    { k: 'K', name: 'Picked realm', px: 3, max: 8, op: 1, what: 'the outline of the realm picked from the Biggest name', def: 'White' },
];
/** A line kind's colour until one is picked: the ink, or map-pick for the picked realm (sRGB 0…255; null before the
 *  page's style is read). */
const lineDefault = k => (k === 'K' ? (PICK ??= rgbOf('--map-pick')) : INK);
// (the pattern's own set, apart from the realm lines (owner, 2026-11-30: "realm pattern and realm line should be their
// own sets. and the pattern should also have color and opacity"): its second colour, null the realm's own, and opacity)
const stripeLook = { on: true, km: 40, duty: 0.34, alpha: 1, fill: 0.55, namesOp: 1, pat: { rgb: null, op: 1 }, lines: Object.fromEntries(LINE_KINDS.map(d => [d.k, { px: d.px, op: d.op, rgb: null }])) };
// (the look is remembered in this browser (owner, 2026-11-30: "make the browser remember those settings"): the
// pattern, the opacity, Size and Weight, each line's width, opacity and colour, the speed and People names, kept in
// localStorage as the page's other choices are; a value missing or out of range keeps its default)
const LOOK_KEY = 'orogen.history.look';
{
    let s = null;
    try { s = JSON.parse(localStorage.getItem(LOOK_KEY) || 'null'); } catch { /* (the defaults) */ }
    const num = (v, lo, hi, d) => (typeof v === 'number' && v >= lo && v <= hi ? v : d);
    if (s && typeof s === 'object') {
        if (typeof s.on === 'boolean') stripeLook.on = s.on;
        // (a look kept before the main colour had its own Opacity: its one Opacity was the colour's, for a few minutes
        // on 2026-12-02, so it is taken as that, and the whole overlay's starts full)
        if (typeof s.fill === 'number') { stripeLook.alpha = num(s.alpha, 0, 1, stripeLook.alpha); stripeLook.fill = num(s.fill, 0, 1, stripeLook.fill); }
        else if (s.alpha !== 1) stripeLook.fill = num(s.alpha, 0, 1, stripeLook.fill);
        stripeLook.km = num(s.km, 10, 300, stripeLook.km);
        stripeLook.duty = num(s.duty, 0.15, 0.6, stripeLook.duty);
        stripeLook.pat.op = num(s.pat?.op, 0, 1, stripeLook.pat.op);
        if (Array.isArray(s.pat?.rgb) && s.pat.rgb.length === 3 && s.pat.rgb.every(v => num(v, 0, 1, -1) >= 0)) stripeLook.pat.rgb = s.pat.rgb;
        for (const d of LINE_KINDS) {
            const o = s.lines?.[d.k], L = stripeLook.lines[d.k];
            if (!o || typeof o !== 'object') continue;
            L.px = num(o.px, 0, d.max, L.px); L.op = num(o.op, 0, 1, L.op);
            if (Array.isArray(o.rgb) && o.rgb.length === 3 && o.rgb.every(v => num(v, 0, 1, -1) >= 0)) L.rgb = o.rgb;
        }
        stripeLook.namesOp = num(s.namesOp, 0, 1, stripeLook.namesOp);
        if (SPEEDS.some(([y]) => y === s.speed)) speed = s.speed;
        if (typeof s.names === 'boolean') namesOn = s.names;
        if (typeof s.sick === 'boolean') sickOn = s.sick;
        if (s.bigBy === 'people' || s.bigBy === 'baronies') bigBy = s.bigBy;
    }
}
const saveLook = () => { try { localStorage.setItem(LOOK_KEY, JSON.stringify({ ...stripeLook, speed, names: namesOn, bigBy, sick: sickOn })); } catch { /* (remembered only where the browser allows) */ } };
const sendStripes = () => {
    saveLook();
    const L = stripeLook.lines;
    globe?.setHistoryStripes(stripeLook.on ? (run?.cultureOn ? 3 : 1) : 0, stripeLook.km, stripeLook.duty);
    globe?.setHistoryLines?.(L.R.px, L.P.px, L.B.px, L.S.px, L.U.px, L.W.px); globe?.setHistoryOpacity?.(stripeLook.alpha); globe?.setHistoryFill?.(stripeLook.fill); globe?.setHistoryNamesOpacity?.(stripeLook.namesOp);
    globe?.setHistoryPattern?.(stripeLook.pat.rgb, stripeLook.pat.op);
    globe?.setHistoryPick?.(L.K.rgb ?? lineDefault('K').map(v => v / 255), L.K.px, L.K.op);
    for (const k in L) { if (k === 'K') continue; const c = L[k].rgb ?? (INK && INK.map(v => v / 255)); if (c) globe?.setHistoryLineColour?.(k, c, L[k].op); }
};
// (the realms' pattern foldout, its own set (owner, 2026-11-30: "the size and weight sliders ... are supposed to be part
// of the realm pattern group"; "realm pattern and realm line should be their own sets"): Size, Weight, Opacity and the
// second colour, the realm's own until one is picked)
// (the main colour's foldout (owner, 2026-12-02: "the main color opacity slider for the peoples/cultures"): its Opacity,
// how solid it lies over the land; named for what it colours, the peoples with Cultures, the realms with Flags)
const COLOUR_BOX = `<details class="history-card__lines" data-h="fillBox"><summary data-h="fillName">People colour</summary>
                <div class="history-card__ctl">
                    <label>Opacity <input type="range" data-h="fill" min="0" max="1" step="0.05" value="0.55" aria-label="How solid the main colour lies over the land: full hides the land"></label>
                </div></details>`;
// (the peoples' names' foldout: their Opacity, drawn over the colours and lines; owner, 2026-12-02)
const NAMES_BOX = `<details class="history-card__lines" data-h="namesBox"><summary>People names</summary>
                <div class="history-card__ctl">
                    <label>Opacity <input type="range" data-h="namesOp" min="0" max="1" step="0.05" value="1" aria-label="How strongly the peoples' names are drawn over the map"></label>
                </div></details>`;
const PATTERN_BOX = `<details class="history-card__lines" data-h="pat"><summary>Realm pattern</summary>
                <div class="history-card__ctl">
                    <label>Size <input type="range" data-h="stripeKm" min="10" max="300" step="10" value="40" aria-label="The pattern's size, km"></label>
                    <label>Weight <input type="range" data-h="stripeDuty" min="0.15" max="0.6" step="0.05" value="0.34" aria-label="How much of the land the pattern covers"></label>
                </div>
                <div class="history-card__ctl">
                    <label>Opacity <input type="range" data-h="patOp" min="0" max="1" step="0.05" value="1" aria-label="How strongly the pattern is drawn"></label>
                </div>
                <div class="history-card__ctl">
                    <label>Colour <input type="color" class="history-card__colour" data-h="patCol" aria-label="The pattern's second colour"></label>
                    <button type="button" class="evo-farm-chip on" data-h="patOwn" aria-pressed="true">Realm's own</button>
                </div></details>`;
const lineFoldout = d => `<details class="history-card__lines" data-h="line${d.k}"><summary>${d.name}</summary>
                <div class="history-card__ctl">
                    <label>Width <input type="range" data-h="px${d.k}" min="0" max="${d.max}" step="0.25" value="${d.px}" aria-label="The width of ${d.what}, px; 0 draws none"></label>
                    <label>Opacity <input type="range" data-h="op${d.k}" min="0" max="1" step="0.05" value="${d.op}" aria-label="How strongly ${d.what} are drawn"></label>
                </div>
                <div class="history-card__ctl">
                    <label>Colour <input type="color" class="history-card__colour" data-h="col${d.k}" aria-label="The colour of ${d.what}"></label>
                    <button type="button" class="evo-farm-chip" data-h="ink${d.k}">${d.def ?? 'Ink'}</button>
                </div></details>`;
const hexOf = rgb => '#' + rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const layerName = () => (run?.cultureOn ? 'Cultures' : 'Flags');
// (Generate: in the panel's Civilization tab, #panelCiv — js/side-tabs.js — always there, its timeline once the overlay
// is on; a page without that tab: docked at the right as an infobox, while the overlay is on)
function mountCard() {
    const host = document.getElementById('panelCiv');
    card = document.createElement('div');
    card.className = host ? 'states-card history-card history-card--panel' : 'states-card history-card'; card.hidden = !host;
    card.setAttribute('role', 'region'); card.setAttribute('aria-labelledby', 'historyCardTitle');
    card.innerHTML = `<div class="states-card__head"><h2 id="historyCardTitle">History</h2>
            ${host ? '' : '<button type="button" class="states-card__close" data-h="close" aria-label="Turn the History overlay off"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8"/></svg></button>'}</div>
        <div class="history-card__off" data-h="off" hidden>
            <p class="states-card__text">The realms' history on this planet, 10,000 BCE to 1450 CE, run month by month as you
                watch: who holds the land, who breaks away, who falls. Each colour over the map is one free realm with its vassals.</p>
            <button type="button" class="og-btn og-btn--primary" data-h="show">Show the history</button>
        </div>
        <div data-h="body">
        <p class="states-card__sub" data-h="status"></p>
        <p class="history-card__wait" data-h="wait" hidden>Waiting for the world to finish.</p>
        <div data-h="live">
        <div class="history-card__ctl history-card__sim">
            <div class="og-seg history-card__transport" role="group" aria-label="The simulation">
                <button type="button" class="og-seg__opt" data-h="run" aria-label="Run again" title="Run again">${ICON.rerun}</button>
                <button type="button" class="og-seg__opt" data-h="build" aria-label="Pause simulation" title="Pause simulation">${ICON.pause}</button>
            </div>
            <label>History seed <input type="number" data-h="seed" min="0" step="1"></label>
        </div>
        <div class="history-card__year" data-h="year">—</div>
        <div class="history-card__time">
            <div class="og-seg history-card__transport" role="group" aria-label="Playback">
                <button type="button" class="og-seg__opt" data-h="rewind" aria-pressed="false" aria-label="Play backward" title="Play backward">${ICON.rewind}</button>
                <button type="button" class="og-seg__opt" data-h="pause" aria-pressed="false" aria-label="Pause" title="Pause">${ICON.pause}</button>
                <button type="button" class="og-seg__opt" data-h="play" aria-pressed="true" aria-label="Play" title="Play">${ICON.play}</button>
            </div>
            <div class="history-card__track">
                <input type="range" data-h="scrub" min="0" max="1" value="0" step="1" aria-label="The month shown">
                <div class="visually-hidden" data-h="built" role="progressbar" aria-label="How much of the history is built" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"></div>
            </div>
        </div>
        <label class="history-card__ctl history-card__speed">Speed <select data-h="speed" aria-label="Playback speed">${SPEEDS.map(([y, t]) => `<option value="${y}"${y === speed ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
        </div>
        <details class="history-card__mods-box"><summary>Info</summary>
            <div data-h="census">${CENSUS_HTML}</div>
            <details class="history-card__fold" data-h="techFold" hidden><summary><b>Techs</b><span data-h="techCount"></span></summary>
                <div class="evo-farm-chips" data-h="techSort" role="group" aria-label="Sort the techs">
                    <button type="button" class="evo-farm-chip on" data-s="share" aria-pressed="true">By share</button>
                    <button type="button" class="evo-farm-chip" data-s="name" aria-pressed="false">By name</button></div>
                <ul class="history-card__techshare" data-h="techList" aria-label="Share of the realms that know each tech"></ul></details></details>
        <details class="history-card__mods-box"><summary>Chronicle</summary>
            <div class="evo-farm-chips" data-h="filter" role="group" aria-label="Which entries the chronicle shows">${filterHTML()}</div>
            <label class="history-card__ctl">Only realm <input type="number" data-h="realm" min="0" step="1" placeholder="all"></label>
            <ol class="history-card__chron" data-h="chron"></ol></details>
        <details class="history-card__mods-box"><summary>Layers</summary>
            <div class="evo-farm-chips" data-h="layers" role="group" aria-label="The pattern over the realms">
                <button type="button" class="evo-farm-chip on" data-l="1" aria-pressed="true">Flags</button>
                <button type="button" class="evo-farm-chip" data-l="0" aria-pressed="false">None</button>
            </div>
            <div class="history-card__ctl">
                <label>Opacity <input type="range" data-h="alpha" min="0" max="1" step="0.05" value="1" aria-label="How strongly the whole overlay is drawn over the land"></label>
            </div>
            ${COLOUR_BOX}
            ${PATTERN_BOX}
            ${LINE_KINDS.map(lineFoldout).join('')}
            ${NAMES_BOX}
            <div class="evo-farm-chips" role="group" aria-label="What is drawn over the realms">
                <button type="button" class="evo-farm-chip on" data-h="names" aria-pressed="true">People names</button>
                <button type="button" class="evo-farm-chip on" data-h="sick" aria-pressed="true" data-hover-tip="A drifting mottle where an epidemic is passing through, stronger the harder it strikes." hidden>Epidemics</button>
            </div></details>
        <details class="history-card__mods-box"><summary>Break-aways, measured</summary>
            <div data-h="tally"></div></details>
        <details class="history-card__mods-box"><summary>Modules and features</summary>
            <div data-h="mods"></div></details>
        <p class="history-card__dirty" data-h="dirty" hidden>Changed: run again to see it.</p>
        </div>`;
    (host ?? document.body).append(card);
    ui = Object.fromEntries([...card.querySelectorAll('[data-h]')].map(e => [e.dataset.h, e]));
    // (the biggest realm's name: the view turned to the middle of its land, its vassals' too, and the realm outlined in
    // map-pick for as long as it lives (owner, 2026-12-02: "when clicking the biggest empire link it should highlight its
    // borders in a certain color"); a second click on the same realm clears the outline)
    // (a click on the name ends Follow: the realm picked by hand stays picked)
    ui.goto.addEventListener('click', () => {
        if (!run?.tops || !globe?.centreOn) return;
        const k = Number(ui.goto.dataset.goto);
        const was = run.pick === k;
        setFollow(false);
        run.pick = was ? -1 : k; run.drawnM = -1;   // (drawn again on the next frame, playing or not)
        ui.goto.setAttribute('aria-pressed', String(!was)); gotoTip(run, k);
        if (!was) centreRealm(k);
    });
    // (Follow (owner, 2026-12-02: "a follow function that focusses on every empire that is currently the biggest (stays
    // the same when same)"): on, the biggest is picked and the view turned to it now and whenever another takes its place)
    showBigBy();
    ui.bigBy.addEventListener('click', e => {
        const b = e.target.closest?.('[data-by]');
        if (!b || b.dataset.by === bigBy) return;
        bigBy = b.dataset.by; showBigBy(); saveLook();
        if (run) run.drawnM = -1;   // (the census, and with Follow the pick, worked out again on the next frame)
    });
    ui.follow.addEventListener('click', () => {
        setFollow(!follow);
        if (run) { run.pick = -1; run.drawnM = -1; }   // (off: the outline cleared; on: censusShow picks the biggest on the next draw)
    });
    ui.techSort.addEventListener('click', e => {
        const c = e.target.closest?.('[data-s]');
        if (!c) return;
        techSort = c.dataset.s;
        for (const x of ui.techSort.children) { const on = x === c; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); }
        if (run && run.drawnM >= 0) { run.techs = techsView(run, run.drawnM); if (run.techs) setHTML(ui.techList, run.techs.rows); }
    });
    // (the controls start at the remembered look)
    for (const x of ui.layers.children) { const on = (x.dataset.l === '1') === stripeLook.on; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); }
    ui.alpha.value = stripeLook.alpha; ui.fill.value = stripeLook.fill; ui.namesOp.value = stripeLook.namesOp; ui.stripeKm.value = stripeLook.km; ui.stripeDuty.value = stripeLook.duty;
    const patShow = () => {
        const own = !stripeLook.pat.rgb;
        ui.patOwn.classList.toggle('on', own); ui.patOwn.setAttribute('aria-pressed', String(own));
        if (!own) ui.patCol.value = hexOf(stripeLook.pat.rgb.map(v => v * 255));
    };
    ui.patOp.value = stripeLook.pat.op; patShow();
    for (const { k } of LINE_KINDS) { const L = stripeLook.lines[k]; ui['px' + k].value = L.px; ui['op' + k].value = L.op; if (L.rgb) ui['col' + k].value = hexOf(L.rgb.map(v => v * 255)); }
    ui.names.classList.toggle('on', namesOn); ui.names.setAttribute('aria-pressed', String(namesOn));
    if (ui.close) ui.close.onclick = () => setHistoryOverlay(false);
    if (ui.hide) ui.hide.onclick = () => setHistoryOverlay(false);
    ui.show.onclick = () => setHistoryOverlay(true);
    // (play forward, or backward from the month shown (owner, 2026-11-30: "should play the history backward"); each
    // stops at its end, play from the last month built once the history is done starts again at the first)
    ui.play.onclick = () => { if (run) { run.playing = true; run.back = false; if (run.playhead >= run.months - 1 || (run.done && run.playhead >= run.headM)) run.playhead = 0; } };
    ui.pause.onclick = () => { if (run) run.playing = false; };
    ui.rewind.onclick = () => { if (run && run.playhead > 0) { run.playing = true; run.back = true; } };
    ui.speed.onchange = () => { speed = Number(ui.speed.value); saveLook(); };
    // (the keys while the history is on screen (owner, 2026-11-30: "space should act as a pause play button, while left
    // and right should do a step back or forward in time"): Space plays or pauses, Left and Right step a year, with
    // Shift ten; caught before the tectonic timeline's own Space, never while typing or on a focused control)
    if (!keysOn) {
        keysOn = true;
        addEventListener('keydown', e => {
            if (!run || !card?.isConnected || ui.body.hidden || !card.getClientRects().length || e.ctrlKey || e.metaKey || e.altKey) return;
            if (e.target.closest?.('input, select, textarea, button, summary, [contenteditable]')) return;
            if (e.code === 'Space') {
                if (run.playing) run.playing = false; else ui.play.click();
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                const step = (e.shiftKey ? 120 : 12) * (e.key === 'ArrowLeft' ? -1 : 1);
                run.playing = false; run.playhead = Math.max(0, Math.min(run.headM, Math.floor(run.playhead) + step));
            } else return;
            e.preventDefault(); e.stopImmediatePropagation();
        }, true);
    }
    ui.layers.onclick = e => {
        const b = e.target.closest('button[data-l]');
        if (!b) return;
        stripeLook.on = b.dataset.l === '1';
        for (const x of ui.layers.children) { const on = (x.dataset.l === '1') === stripeLook.on; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); }
        sendStripes();
    };
    ui.alpha.oninput = () => { stripeLook.alpha = Number(ui.alpha.value); sendStripes(); };
    ui.stripeKm.oninput = () => { stripeLook.km = Number(ui.stripeKm.value); sendStripes(); };
    ui.stripeDuty.oninput = () => { stripeLook.duty = Number(ui.stripeDuty.value); sendStripes(); };
    ui.patOp.oninput = () => { stripeLook.pat.op = Number(ui.patOp.value); sendStripes(); };
    ui.fill.oninput = () => { stripeLook.fill = Number(ui.fill.value); sendStripes(); };
    ui.namesOp.oninput = () => { stripeLook.namesOp = Number(ui.namesOp.value); sendStripes(); };
    ui.patCol.oninput = () => { stripeLook.pat.rgb = [1, 3, 5].map(i => parseInt(ui.patCol.value.slice(i, i + 2), 16) / 255); patShow(); sendStripes(); };
    ui.patOwn.onclick = () => { stripeLook.pat.rgb = null; patShow(); sendStripes(); };
    for (const { k } of LINE_KINDS) {
        const L = stripeLook.lines[k], col = ui['col' + k];
        ui['px' + k].oninput = e => { L.px = Number(e.target.value); sendStripes(); };
        ui['op' + k].oninput = e => { L.op = Number(e.target.value); sendStripes(); };
        col.oninput = () => { L.rgb = [1, 3, 5].map(i => parseInt(col.value.slice(i, i + 2), 16) / 255); sendStripes(); };
        ui['ink' + k].onclick = () => { L.rgb = null; const d = lineDefault(k); if (d) col.value = hexOf(d); sendStripes(); };
    }
    ui.sick.classList.toggle('on', sickOn); ui.sick.setAttribute('aria-pressed', String(sickOn));
    ui.sick.onclick = () => { sickOn = !sickOn; ui.sick.classList.toggle('on', sickOn); ui.sick.setAttribute('aria-pressed', String(sickOn)); saveLook(); };
    ui.names.onclick = () => { namesOn = !namesOn; ui.names.classList.toggle('on', namesOn); ui.names.setAttribute('aria-pressed', String(namesOn)); saveLook(); };
    ui.scrub.oninput = () => { if (run) { run.playhead = Math.min(run.headM, Number(ui.scrub.value)); run.playing = false; } };
    ui.chron.onclick = e => {
        const b = e.target.closest('button[data-m]');
        if (b && run) { run.playhead = Math.min(run.headM, Number(b.dataset.m)); run.playing = false; }
    };
    const refilter = () => { if (run && run.drawnM >= 0) { run.chronicle = chronicleHTML(run, run.drawnM); setHTML(ui.chron, run.chronicle); } };
    ui.filter.onclick = e => {
        const b = e.target.closest('button[data-f]');
        if (!b) return;
        const ks = KINDS[Number(b.dataset.f)][1], on = !SHOWN.has(ks[0]);
        for (const k of ks) if (on) SHOWN.add(k); else SHOWN.delete(k);
        b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
        refilter();
    };
    ui.realm.oninput = () => { const v = ui.realm.value.trim(); pickRealm = v === '' ? -1 : Number(v) | 0; refilter(); };
    mountMods();
    ui.run.onclick = () => { if (run?.fin) { building = true; if (held) held.building = true; start(run.fin, Number(ui.seed.value) | 0, run.riverQ, true); } };
    ui.build.onclick = () => { building = !building; if (held) held.building = building; run?.worker?.postMessage({ type: building ? 'resume' : 'pause' }); };
}
const setText = (el, t) => { if (el.textContent !== t) el.textContent = t; };
const setHTML = (el, h) => { if (el.dataset.html !== h) { el.innerHTML = h; el.dataset.html = h; } };

// ── the hover readout (playback.md, "The hover readout"): the barony under the pointer at the month drawn, read off the
// film alone, as lines for the top of the page's readout
// (the film keeps the mood as these words' bands, film.js; a meter is in revolt past its revolt band's edge, revolt.js)
const GAP_WORDS = ["the court's own speech", "a dialect of the court's", "a far dialect of the court's", "another tongue than the court's"];
const MOOD_WORDS = ['content', 'uneasy', 'angry', 'in revolt'];
/** A count of people as the readout gives it: two figures, since the film keeps it only to a tenth (film.js, POP_STEP). */
function aboutPeople(p) {
    if (p < 100) return String(p);
    const f = 10 ** (Math.floor(Math.log10(p)) - 1);
    return '~' + (Math.round(p / f) * f).toLocaleString('en-US');
}
/** The history's lines for a place [u, v] (u from −180° east, v from the north), or [] when the history isn't drawn there. */
/** The month the overlay shows, as words (June 1203 CE), or '' while it shows none: the hover puts it on the Coord line,
 *  so a place and its moment can be found again (owner, 2026-11-30: "add the year in the coord line"). */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function historyYearAt() {
    const r = run;
    if (!historyOverlay.on || !r || r.drawnM < 0) return '';
    return `${MONTHS[r.drawnM % 12]} ${yearText(r.start + Math.floor(r.drawnM / 12))}`;
}
/** Realm t's techs at month m (an Int32Array, the latest first), or null until the worker has answered (asked here,
 *  one question at a time; null with techs off). */
function techsAt(r, t, m) {
    if (!r.techTips?.length || !r.worker) return null;
    const k = `${t}:${m}`;
    const a = r.techAnswer;
    if (a?.k === k) return a.list;
    if (r.techAsked !== k) { r.techAsked = k; r.worker.postMessage({ type: 'techsOf', r: t, m }); }
    return a?.t === t ? a.list : null;   // (while it plays, the realm's last answer until this month's comes: no flicker)
}
/** The dead of disease in barony b in the step that covers month m ({ dead, m, months }; null when the history thread
 *  no longer keeps that step, undefined until it has answered): asked one question at a time, as the techs are. */
function sickDeadAt(r, b, m) {
    if (!r.worker) return null;
    const k = `${b}:${m}`, a = r.sickDeadAnswer;
    if (a?.k === k) return a.at;
    if (r.sickDeadAsked !== k) { r.sickDeadAsked = k; r.worker.postMessage({ type: 'sickDead', b, m }); }
    return undefined;
}
let readoutHook = null;
/** fn(): draw the hover readout again (main.js), once a line it lacked has come. */
export function onHistoryReadout(fn) { readoutHook = fn; }
export function historyLinesAt(uv) {
    const r = run;
    if (!historyOverlay.on || !r || !r.B || !r.shown || r.drawnM < 0 || !uv) return [];
    const x = Math.min(r.w - 1, Math.floor(uv[0] * r.w)), y = Math.min(r.h - 1, Math.floor(uv[1] * r.h));
    const b = r.B.owner[y * r.w + x];
    if (b == null || b < 0) return [];
    const map = r.shown.map, N = r.names, h = map.holder[b], first = r.firstCult ? r.firstCult[b] : -1;
    const L = (k, t) => `<span class="hi-label">${k}</span> ${t}`, out = [];
    out.push(L('Barony', `<b>${esc(N.barony(b))}</b>${r.cultureOn && first >= 0 ? `, first settled by the ${esc(N.people(first))}` : ''}`));
    if (map.sick && map.sick[b] > 0) {
        // (and how many it is killing: the dead of the disease step covering the month shown, while the history thread
        // still keeps it, the last eight steps; further back, the band alone)
        const a = sickDeadAt(r, b, r.drawnM), span = a ? (a.months === 1 ? 'this month' : `these ${a.months} months`) : '';
        const dying = a === undefined ? ' · counting the dead…' : a ? ` · ${aboutPeople(Math.round(a.dead))} dying ${span}` : '';
        out.push(L('Epidemic', SICK_WORDS[map.sick[b]] + dying));
    }
    if (h < 0) { out.push(L('Realm', 'held by no one')); return out; }
    let t = h;
    for (let i = 0; i < 64 && map.liege[t] >= 0; i++) t = map.liege[t];
    const lg = map.liege[h];
    out.push(L('Realm', `${esc(N.realm(h))}${lg >= 0 ? `, vassal of ${esc(N.realm(lg))}${t !== lg ? `, under ${esc(N.realm(t))}` : ''}` : ''}`));
    const md = unpackMood(map.mood[b]), c = map.cult[b], pp = map.pop[b], folk = [];
    // (first how many, as the film last showed them, then who they are and how far their speech is from the court's)
    if (pp >= 0) folk.push(aboutPeople(pp));
    if (r.cultureOn && c >= 0) folk.push(esc(N.people(c)) + (md && md.gap !== NO_GAP ? ` · ${GAP_WORDS[md.gap]}` : ''));
    if (folk.length) out.push(L('People', folk.join(' · ')));
    if (md) out.push(L('Mood', `people ${MOOD_WORDS[md.people]} · lords ${MOOD_WORDS[md.lords]}`));
    return out;
}

// ── a read-only window onto the running history, for the developer's tools (owner, 2026-12-02: "create an api where
// you can read from the state of my tab"): window.orogenHistory.state() and .at(u, v) only read what the page already
// holds (no stepping, no replay, no reload; .at asks the history thread one small question for an epidemic's dead, as the hover does), so reading them never disturbs a run.
const plain = h => String(h ?? '').replace(/<(li|br|tr)[^>]*>/g, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\n\s*\n+/g, '\n').trim();
const DEAD_KEYS = Object.keys(DEAD).map(k => k.toLowerCase());
const at = (r, m) => (m < 0 ? null : `${MONTHS[m % 12]} ${yearText(r.start + Math.floor(m / 12))}`);
function historyState() {
    const r = run;
    if (!r) return { running: false, overlay: historyOverlay.on };
    const y = r.people[r.people.length - 1] ?? null, mem = performance.memory;
    return {
        running: true, overlay: historyOverlay.on, status: r.status, done: r.done, building, playing: r.playing, speed,
        start: yearText(r.start), end: yearText(r.start + Math.floor(r.months / 12)), months: r.months,
        built: { m: r.headM, at: at(r, r.headM) }, shown: { m: r.drawnM, at: at(r, r.drawnM) },
        modules: Object.fromEntries(Object.entries(choice.modules)), knobs: { ...choice.knobs }, features: { ...choice.features },
        baronies: r.shown?.map?.holder?.length ?? null,
        film: { pairs: r.film.pairs, months: r.film.n, mb: +(r.film.bytesHeld() / 2 ** 20).toFixed(1) },
        lastYear: y && { at: at(r, y.m - 1), people: Math.round(y.people), dead: Object.fromEntries(DEAD_KEYS.map((k, i) => [k, Math.round(y.dead?.[i] ?? 0)])), top: y.top, now: y.now },
        pick: r.pick, follow, followBy: bigBy, census: plain(r.census),
        heapMb: mem ? { used: Math.round(mem.usedJSHeapSize / 2 ** 20), limit: Math.round(mem.jsHeapSizeLimit / 2 ** 20) } : null,
    };
}
const MB = b => +(b / 2 ** 20).toFixed(1);
/** The parts of the run in memory, in MB: the page's own count, the history thread's (asked, a small message), the JS
 *  heap, and the browser's own measure of the whole tab split by page and threads (measureUserAgentSpecificMemory, only
 *  on a cross-origin isolated page; it may take a while, the browser measures at its next collection). */
async function historyMemory() {
    const r = run;
    if (!r) return { running: false };
    const ta = a => (a && ArrayBuffer.isView(a) ? a.byteLength : 0);
    const people = r.people.length * (400 + ta(r.people[0]?.tally) + ta(r.people[0]?.techs));
    const page = {
        film: MB(r.film.bytesHeld()), filmPairs: r.film.pairs,
        checks: MB(r.checks.reduce((s, c) => s + checkBytes(c.map), 0)), checksKept: r.checks.length,
        shown: MB(r.shown ? Object.values(r.shown.map).reduce((s, a) => s + ta(a), 0) : 0),
        head: MB(r.headMap ? Object.values(r.headMap).reduce((s, a) => s + ta(a), 0) : 0),
        chronicle: MB(ta(r.chron.a)), peoples: MB(ta(r.cults.a)), years: MB(people),
        grid: MB(ta(r.grid) + ta(r.fill) + ta(r.hold) + ta(r.extra)),
    };
    const thread = await new Promise(res => {
        if (!r.worker) { res(null); return; }
        const id = Math.random(), t = setTimeout(() => { r.worker.removeEventListener('message', on); res(null); }, 5000);
        const on = ({ data }) => { if (data?.type === 'memory' && data.id === id) { clearTimeout(t); r.worker.removeEventListener('message', on); res(data.parts); } };
        r.worker.addEventListener('message', on);
        r.worker.postMessage({ type: 'memory', id });
    });
    const history = thread && { state: MB(thread.state), realms: thread.realms, film: MB(thread.film), filmMonthsHeld: thread.filmMonthsHeld, techs: MB(thread.techs), years: MB(thread.years) };
    const mem = performance.memory;
    let tab = null;
    if (globalThis.crossOriginIsolated && performance.measureUserAgentSpecificMemory) {
        try {
            const m = await performance.measureUserAgentSpecificMemory(), by = {};
            for (const b of m.breakdown) {
                if (!b.bytes) continue;
                const where = b.attribution.map(a => (a.scope === 'Window' ? 'page' : (a.url || a.scope).split('/').pop())).join(', ') || (b.types.join(', ') || 'shared');
                by[where] = MB((by[where] ?? 0) * 2 ** 20 + b.bytes);
            }
            tab = { total: MB(m.bytes), by };
        } catch (e) { tab = { error: String(e?.message ?? e) }; }
    }
    return { at: at(r, r.headM), page, history, heap: mem ? { used: MB(mem.usedJSHeapSize), limit: MB(mem.jsHeapSizeLimit) } : null, tab };
}
if (typeof window !== 'undefined') {
    window.orogenHistory = Object.freeze({
        /** The run as the page holds it: status, years built and shown, modules, film size, the last year's count. */
        state: historyState,
        /** The hover readout's lines (plain text) at [u, v], 0 … 1 each, at the month shown. */
        at: (u, v) => historyLinesAt([u, v]).map(plain),
        /** The census card's text at the month shown. */
        census: () => plain(run?.census),
        /** What the run holds, in MB, by part (memory.md, step 1): the page's and the history thread's, and the tab's
         *  whole as the browser measures it, split by page and threads, where it can (a promise). */
        memory: historyMemory,
    });
}

/** Each frame (the page's tick): fin the planet shown (null while none is finished), seed the world's, g the GlobeView
 *  the shader draws it on. Starts the history the first time the switch is on over a planet, stops it when the planet
 *  changes, plays it on and sends the overlay again when the month shown moves. busy: the world being built (the
 *  simulation and playback wait); settling: the page's picture still on its way (only the start waits). */
export function syncHistory(fin, seed, now, g, riverQ = Infinity, busy = false, settling = false) {
    globe = g;
    holdFor(busy);
    if (!card) mountCard();
    // (a new planet, or its rivers drawn at another threshold (the Look's River branches): the baronies are cut along
    // the rivers drawn, so the history starts again)
    if (run && (run.fin !== fin || run.riverQ !== riverQ)) stop();
    const on = historyOverlay.on && !!fin, inPanel = card.classList.contains('history-card--panel');
    if (!inPanel) card.hidden = !on;
    // (while the planet is being finished the card stays whole: only the simulation and the playback wait, behind one
    // line, and what an earlier planet's history left in it is cleared; owner, 2026-11-30)
    else {
        ui.off.hidden = historyOverlay.on; ui.body.hidden = !historyOverlay.on;
        ui.wait.hidden = !!fin; ui.live.hidden = !fin;
        if (!fin) { ui.status.hidden = true; censusShow(null); setHTML(ui.chron, ''); setHTML(ui.tally, ''); ui.techFold.hidden = true; }
    }
    if (!lastT || now - lastT > LONG_MS) { lastLong = now; calmRun = 0; } else calmRun++;
    const dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 0; lastT = now;
    globe.setHistoryShown(on && !!run?.sent, INK && INK.map(v => v / 255));
    if (INK && !ui.colR.dataset.set) { for (const { k } of LINE_KINDS) { ui['col' + k].dataset.set = '1'; ui['col' + k].value = hexOf(stripeLook.lines[k].rgb?.map(v => v * 255) ?? lineDefault(k)); } sendStripes(); }
    if (run) frameTime('History · film taken', () => drain(run));   // (the history's messages taken even with the tab off: the run goes on behind it)
    if (!on) return;
    if (!run) {
        waitFrom ??= now;
        if (busy || (settling && now - waitFrom < SETTLING_MAX_MS) || calmRun < CALM_FRAMES) { setText(ui.status, 'Waiting for the world to finish loading…'); ui.status.hidden = false; return; }
        waitFrom = null;
        start(fin, seed >>> 0, riverQ); ui.seed.value = String(seed >>> 0);
    }
    const r = run;
    // (the frames in a row since the baronies came: the page's work on them, its first frame after, done)
    if (r.B && !r.calmSent) r.calmAfter = calmRun > 0 && r.calmAfter != null ? r.calmAfter + 1 : 0;
    if (r.B && !r.calmSent && r.worker && !settling && r.calmAfter >= CALM_FRAMES) { r.calmSent = true; r.worker.postMessage({ type: 'settled' }); }
    setText(ui.layers.firstElementChild, layerName());
    setText(ui.fillName, r.cultureOn ? 'People colour' : 'Realm colour');
    ui.lineP.hidden = ui.lineU.hidden = ui.lineW.hidden = ui.lineR.hidden = !(r.cultureOn && stripeLook.on); ui.lineR.hidden = !ui.lineP.hidden;
    ui.lineS.hidden = ui.lineP.hidden; ui.pat.hidden = !stripeLook.on;
    ui.names.hidden = ui.namesBox.hidden = !r.cultureOn;
    ui.sick.hidden = !r.diseaseOn;
    // (the epidemics' mottle, drifting while one shows: the globe draws every frame then; still under reduced motion)
    globe.setHistorySick?.(sickOn && r.diseaseOn && !!r.anySick, STILL ? 0 : (now / 1000) % 3600);
    const st = !building && !r.done ? `Simulation paused${r.headM ? ` at ${yearText(r.start + Math.floor(r.headM / 12))}` : ''}` : (r.prep && prepHook ? '' : r.status);
    setText(ui.status, st); ui.status.hidden = !st;
    ui.build.hidden = r.done;
    const bt = building ? 'Pause simulation' : 'Resume simulation';
    if (ui.build.title !== bt) { ui.build.title = bt; ui.build.setAttribute('aria-label', bt); ui.build.innerHTML = building ? ICON.pause : ICON.play; }
    if (r.nw) frameTime('History · names', () => syncNames(r, now));
    if (!r.headMap || !r.fill) return;
    const moving = r.playing || !!seek;   // (before the seek below lets go: following the head counts)
    if (seek) {
        if (r.headM >= seek.m || r.done) { r.playhead = Math.min(seek.m, r.headM); r.playing = seek.playing; r.back = false; seek = null; }
        else { r.playhead = r.headM; r.playing = false; }
    }
    if (r.playing && r.back) { r.playhead = Math.max(0, Math.min(r.headM, r.playhead) - dt * 12 * speed); if (r.playhead <= 0) r.playing = false; }
    else if (r.playing) { r.playhead = Math.min(r.headM, r.playhead + dt * 12 * speed); if (r.done && r.playhead >= r.headM) r.playing = false; }
    const m = Math.floor(r.playhead);
    ui.scrub.max = String(r.months); ui.scrub.value = String(m);
    // (the scrub's track: played to the thumb, then tinted as far as the history is built; a hidden progressbar says it)
    const built = (100 * r.headM / r.months).toFixed(1), at = (100 * m / Math.max(1, r.months)).toFixed(2);
    if (ui.built.getAttribute('aria-valuenow') !== built) { ui.built.setAttribute('aria-valuenow', built); ui.scrub.style.setProperty('--built', `${built}%`); }
    ui.scrub.style.setProperty('--at', `${at}%`);
    setText(ui.year, yearText(r.start + Math.floor(m / 12)));
    const fwd = String(r.playing && !r.back), bwd = String(r.playing && !!r.back);
    if (ui.play.getAttribute('aria-pressed') !== fwd || ui.rewind.getAttribute('aria-pressed') !== bwd) { ui.play.setAttribute('aria-pressed', fwd); ui.rewind.setAttribute('aria-pressed', bwd); ui.pause.setAttribute('aria-pressed', String(!r.playing)); }
    if (m !== r.drawnM && (!moving || now - r.drawnAt >= Math.max(REDRAW_MS, DRAW_SHARE * r.drawMs)) && mapReady(r, m)) {
        const t0 = performance.now();
        frameTime('History · a whole draw', () => drawOverlay(r, m)); r.drawnAt = now;
        frameTime('History · card', () => {
            censusShow(r.census); setHTML(ui.chron, r.chronicle); setHTML(ui.tally, r.tally);
            ui.techFold.hidden = !r.techs;
            if (r.techs) { setHTML(ui.techCount, r.techs.count); setHTML(ui.techList, r.techs.rows); }
        });
        r.drawMs = performance.now() - t0;
    }
}
