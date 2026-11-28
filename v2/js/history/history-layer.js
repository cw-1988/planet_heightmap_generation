// The History overlay (the view strip's History switch, on Generate): the empire history (plans/empire-history/) run on
// the planet shown, in a worker (history-worker.js), and played as it comes — each free realm with all its vassals in one
// of the categorical eight, drawn by the globe's shader over whichever view is shown (v2/js/app/history-glsl.js), so the
// globe, the map's projections and the zoomed-in tiles all show it, the same month everywhere at once. Its card (docked as the States infobox is) has the timeline:
// play and pause, the speed, a scrub back over what has been simulated, the year, the census and the chronicle.
//
// The history starts the first time the switch is on over a planet: the land read off the finished world on the page
// (land.js), the baronies cut in the worker, then a year of film at a time. A map is kept every CHECK months to scrub
// back from; the playhead never runs past what has been simulated. Colours are kept from one drawing to the next: a
// realm that has a colour keeps it, the oldest first; a clash between two neighbours moves the younger.

import { loadPack } from './pack.js';
import { landOf } from './land.js';
import { List, CHRONICLE } from './state.js';
import { mapOf, playTo, topsOn } from './film.js';
import { words } from './chronicle.js';

/** The switch: off at first on every visit (a history is minutes of work in the background, not to start unasked). */
export const historyOverlay = { on: false };
export function setHistoryOverlay(on) { historyOverlay.on = !!on; const c = document.getElementById('chkHistory'); if (c) c.checked = !!on; }
const PACK = 'earth-castle', CHECK = 1200, ROOT = new URL('../../../', import.meta.url);
const SPEEDS = [10, 50, 200, 1000];   // (years a second)
const REDRAW_MS = 150;                // (the overlay sent again at most this often while it plays)
const SW = 1024;                      // (the baronies' rows on the GPU: a texel each)
const CHRONICLE_LINES = 14;
const fmt = new Intl.NumberFormat('en');
const yearText = y => (y < 0 ? `${fmt.format(-y)} BCE` : `${fmt.format(y + 1)} CE`);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

let packP = null;
const packOnce = () => (packP ??= loadPack(PACK, p => fetch(new URL(p, ROOT)).then(r => { if (!r.ok) throw new Error(`${p}: ${r.status}`); return r.text(); })));

// ── colours, from the tokens (map colours: the same in both themes)
let CAT = null, INK = null;
function rgbOf(name) {
    const s = getComputedStyle(document.documentElement).getPropertyValue(name).trim(), m = s.match(/^#([0-9a-f]{6})$/i);
    if (m) { const v = parseInt(m[1], 16); return [v >> 16, (v >> 8) & 255, v & 255]; }
    const r = s.match(/rgba?\(([^)]+)\)/);
    return r ? r[1].split(',').slice(0, 3).map(Number) : [128, 128, 128];
}

// ── the run
let run = null;
let globe = null;
function stop() { run?.worker?.terminate(); if (run?.sent) globe?.setHistoryGrid(null); run = null; }
function append(list, a, add = 0) {
    if (list.n + a.length > list.a.length) { const A = new Int32Array(Math.max(list.a.length * 2, list.n + a.length)); A.set(list.a.subarray(0, list.n)); list.a = A; }
    if (add) for (let i = 0; i < a.length; i++) list.a[list.n + i] = a[i] + add; else list.a.set(a, list.n);
    list.n += a.length;
}
const cloneMap = M => ({ holder: M.holder.slice(), liege: M.liege.slice(), n: M.n });

async function start(fin, seed) {
    stop();
    const r = run = {
        fin, seed, worker: null, B: null, w: 0, h: 0, film: { off: new List(1 << 14), data: new List(1 << 16) }, chron: new List(1 << 14),
        people: [], headM: 0, headMap: null, checks: [], done: false, months: 1, start: 0, began: 0, status: 'Reading the land…',
        playhead: 0, playing: true, shown: null, tops: null, colour: new Int8Array(0), sizes: null, grid: null, fill: null, hold: null,
        drawnM: -1, drawnAt: 0, sent: false, census: '', chronicle: '',
    };
    let pack;
    try { pack = await packOnce(); } catch (e) { r.status = `The history's pack did not load (${e.message})`; return; }
    await new Promise(res => setTimeout(res, 30));   // (the card's words up before the land is read, which takes a moment)
    if (run !== r) return;
    let L;
    try { L = landOf(fin); } catch (e) { r.status = `The land could not be read (${e.message})`; return; }
    r.w = L.w; r.h = L.h; r.start = Number(pack.meta.start_year); r.months = (Number(pack.meta.end_year) - r.start) * 12;
    r.status = 'Cutting the land into baronies…';
    r.worker = new Worker(new URL('./history-worker.js', import.meta.url), { type: 'module' });
    r.worker.onmessage = ({ data: d }) => {
        if (run !== r) return;
        if (d.type === 'baronies') {
            r.B = d; r.began = performance.now();
            // (the barony + 1 under each texel, the first row the south, as the shader reads it)
            const { w, h } = r, own = d.owner, grid = r.grid = new Uint8Array(4 * w * h);
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
                const b = own[y * w + x] + 1, k = 4 * ((h - 1 - y) * w + x);
                grid[k] = b & 255; grid[k + 1] = (b >> 8) & 255; grid[k + 2] = b >> 16;
            }
            const rows = Math.max(1, Math.ceil(d.n / SW));
            r.fill = new Uint8Array(4 * SW * rows); r.hold = new Uint8Array(4 * SW * rows);
        } else if (d.type === 'year') onYear(r, d);
        else if (d.type === 'done') { r.done = true; r.status = `Done: ${yearText(r.start + Math.floor(r.months / 12) - 1)} reached in ${fmt.format(Math.round((performance.now() - r.began) / 1000))} s`; }
    };
    r.worker.onerror = e => { if (run === r) r.status = `The history stopped: ${e.message}`; };
    r.worker.postMessage({ L, pack, seed });
}
function onYear(r, d) {
    if (!r.headMap) { r.headMap = mapOf(d.keys[0]); r.checks.push({ m: 0, map: cloneMap(r.headMap) }); }
    append(r.film.off, d.offsets, r.film.data.n);
    append(r.film.data, d.frames);
    append(r.chron, d.chronicle);
    r.people.push({ m: d.m, people: d.people });
    while (r.headM < d.m) {
        const to = Math.min(d.m, (Math.floor(r.headM / CHECK) + 1) * CHECK);
        playTo(r.film, r.headMap, r.headM, to); r.headM = to;
        if (r.headM % CHECK === 0) r.checks.push({ m: r.headM, map: cloneMap(r.headMap) });
    }
    const s = (performance.now() - r.began) / 1000;
    r.status = `Simulated to ${yearText(r.start + Math.floor(r.headM / 12))} · ${(1000 * s / Math.max(1, r.headM)).toFixed(1)} ms a month`;
}

// ── the map at the playhead
function mapAt(r, m) {
    const s = r.shown;
    if (s && s.m <= m && m - s.m < CHECK) { playTo(r.film, s.map, s.m, m); s.m = m; return s.map; }
    let k = r.checks.length - 1;
    while (k > 0 && r.checks[k].m > m) k--;
    r.shown = { m, map: cloneMap(r.checks[k].map) };
    playTo(r.film, r.shown.map, r.checks[k].m, m);
    return r.shown.map;
}
/** Each top realm's colour: realms that have one keep it, the oldest first (a fixed order, so sizes moving never
 *  reshuffles them), a clash between two neighbours moving the younger; new realms then choose, the biggest first. */
function recolour(r, map) {
    const B = r.B, g = B.graph, n = B.n;
    const tops = r.tops = topsOn(map, r.tops && r.tops.length === n ? r.tops : undefined);
    if (r.colour.length < map.n) { const c = new Int8Array(map.n * 2).fill(-1); c.set(r.colour); r.colour = c; }
    const colour = r.colour, sizes = r.sizes = new Int32Array(map.n);
    for (let b = 0; b < n; b++) if (tops[b] >= 0) sizes[tops[b]]++;
    const start = new Int32Array(map.n + 1);
    for (let b = 0; b < n; b++) if (tops[b] >= 0) start[tops[b] + 1]++;
    for (let i = 0; i < map.n; i++) start[i + 1] += start[i];
    const at = start.slice(0, map.n), list = new Int32Array(start[map.n]);
    for (let b = 0; b < n; b++) if (tops[b] >= 0) list[at[tops[b]]++] = b;
    const order = [], fresh = [];
    for (let i = 0; i < map.n; i++) if (!sizes[i]) colour[i] = -1; else (colour[i] >= 0 ? order : fresh).push(i);
    fresh.sort((a, b) => sizes[b] - sizes[a] || a - b);
    order.push(...fresh);
    const done = new Uint8Array(map.n), used = new Uint8Array(8), count = new Int32Array(8);
    for (const t of order) {
        used.fill(0);
        for (let i = start[t]; i < start[t + 1]; i++) {
            const b = list[i];
            for (let e = g.off[b]; e < g.off[b + 1]; e++) { const u = tops[g.to[e]]; if (u >= 0 && u !== t && done[u]) used[colour[u]] = 1; }
        }
        let c = colour[t];
        if (c < 0 || used[c]) {
            c = -1;
            for (let k = 0; k < 8; k++) if (!used[k] && (c < 0 || count[k] < count[c])) c = k;
            if (c < 0) c = colour[t] >= 0 ? colour[t] : t % 8;   // (all eight around it: keep what it had)
        }
        colour[t] = c; count[c]++; done[t] = 1;
    }
}
/** The overlay at month m, sent to the shader: each barony's free realm's colour (none where no one holds it) and its
 *  holder — the shader draws the realms translucent over the view's own land, a dark line where free realms meet (or a
 *  realm meets unheld land or the sea), its vassals' borders faint inside. */
function drawOverlay(r, m) {
    CAT ??= [1, 2, 3, 4, 5, 6, 7, 8].map(i => rgbOf(`--cat-${i}`)); INK ??= rgbOf('--pin-ink');
    const map = mapAt(r, m), Hd = map.holder, n = r.B.n, fill = r.fill, hold = r.hold;
    recolour(r, map);
    const tops = r.tops, colour = r.colour;
    fill.fill(0); hold.fill(0);
    for (let b = 0; b < n; b++) {
        const t = tops[b], k = 4 * b;
        if (t < 0) continue;
        const f = CAT[colour[t]], hb = Hd[b] + 1;
        fill[k] = f[0]; fill[k + 1] = f[1]; fill[k + 2] = f[2]; fill[k + 3] = 255;
        hold[k] = hb & 255; hold[k + 1] = (hb >> 8) & 255; hold[k + 2] = hb >> 16;
    }
    if (!r.sent) { globe.setHistoryGrid(r.grid, r.w, r.h); r.sent = true; }
    globe.setHistoryState(fill, hold, SW, fill.length / (4 * SW));
    r.drawnM = m;
    r.census = censusHTML(r, map, m);
    r.chronicle = chronicleHTML(r, m);
}
function censusHTML(r, map, m) {
    let free = 0, vassals = 0, held = 0, biggest = -1;
    const sizes = r.sizes;
    for (let i = 0; i < map.n; i++) if (sizes[i]) { free++; if (biggest < 0 || sizes[i] > sizes[biggest]) biggest = i; }
    const alive = new Uint8Array(map.n);
    for (let b = 0; b < r.B.n; b++) if (map.holder[b] >= 0) { held++; alive[map.holder[b]] = 1; }
    for (let i = 0; i < map.n; i++) if (alive[i] && map.liege[i] >= 0) vassals++;
    let p = null;
    for (const e of r.people) { if (e.m > m) break; p = e.people; }
    const rows = [['Free realms', fmt.format(free)], ['Vassals', fmt.format(vassals)],
        ['Baronies', `${fmt.format(held)} held of ${fmt.format(r.B.n)}`],
        ['Biggest', biggest < 0 ? '—' : `realm ${biggest}, ${fmt.format(sizes[biggest])} baronies`],
        ['People', p == null ? '—' : p >= 1e9 ? `${(p / 1e9).toFixed(2)} billion` : `${(p / 1e6).toFixed(1)} million`]];
    return rows.map(([a, b]) => `<div class="states-card__row"><b>${a}</b><span>${b}</span></div>`).join('');
}
function chronicleHTML(r, m) {
    const a = r.chron.a, out = [];
    for (let i = r.chron.n - 5; i >= 0 && out.length < CHRONICLE_LINES; i -= 5) {
        if (a[i] >= m || a[i + 1] === CHRONICLE.FOUNDED) continue;   // (the foundings are thousands: only the splits and falls)
        const e = { month: a[i], year: r.start + Math.floor(a[i] / 12), kind: a[i + 1], realm: a[i + 2], other: a[i + 3], size: a[i + 4] };
        out.push(`<li><button type="button" data-m="${e.month + 1}"><b>${yearText(e.year)}</b> ${esc(words(e).replace(/^[^:]*: /, ''))}</button></li>`);
    }
    return out.length ? out.join('') : '<li class="history-card__none">No realm has broken away or fallen yet.</li>';
}

// ── the card
let card = null, ui = null, lastT = 0, speed = 50;
function mountCard() {
    card = document.createElement('div');
    card.className = 'states-card history-card'; card.hidden = true;
    card.setAttribute('role', 'region'); card.setAttribute('aria-labelledby', 'historyCardTitle');
    card.innerHTML = `<div class="states-card__head"><h2 id="historyCardTitle">History</h2>
            <button type="button" class="states-card__close" data-h="close" aria-label="Turn the History overlay off"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8"/></svg></button></div>
        <p class="states-card__sub" data-h="status"></p>
        <div class="history-card__year" data-h="year">—</div>
        <div class="history-card__time">
            <button type="button" class="evo-farm-chip" data-h="play">Pause</button>
            <input type="range" data-h="scrub" min="0" max="1" value="0" step="1" aria-label="The month shown">
        </div>
        <label class="history-card__ctl">Speed <select data-h="speed">${SPEEDS.map(s => `<option value="${s}"${s === speed ? ' selected' : ''}>${fmt.format(s)} years a second</option>`).join('')}</select></label>
        <div data-h="census"></div>
        <p class="states-card__label">Chronicle</p>
        <ol class="history-card__chron" data-h="chron"></ol>
        <p class="history-card__note">Each colour is one free realm with all its vassals. Dark lines: where free realms meet; faint
            lines: its vassals' borders; land without colour is held by no one. Phase 1: the numbers are placeholders.</p>
        <div class="history-card__ctl">
            <label>History seed <input type="number" data-h="seed" min="0" step="1"></label>
            <button type="button" class="evo-farm-chip" data-h="run">Run again</button>
        </div>`;
    document.body.append(card);
    ui = Object.fromEntries([...card.querySelectorAll('[data-h]')].map(e => [e.dataset.h, e]));
    ui.close.onclick = () => setHistoryOverlay(false);
    ui.play.onclick = () => { if (run) { run.playing = !run.playing; if (run.playing && run.playhead >= run.months - 1) run.playhead = 0; } };
    ui.speed.onchange = () => { speed = Number(ui.speed.value); };
    ui.scrub.oninput = () => { if (run) { run.playhead = Math.min(run.headM, Number(ui.scrub.value)); run.playing = false; } };
    ui.chron.onclick = e => {
        const b = e.target.closest('button[data-m]');
        if (b && run) { run.playhead = Math.min(run.headM, Number(b.dataset.m)); run.playing = false; }
    };
    ui.run.onclick = () => { if (run?.fin) start(run.fin, Number(ui.seed.value) | 0); };
}
const setText = (el, t) => { if (el.textContent !== t) el.textContent = t; };
const setHTML = (el, h) => { if (el.dataset.html !== h) { el.innerHTML = h; el.dataset.html = h; } };

/** Each frame (the page's tick): fin the planet shown (null while none is finished), seed the world's, g the GlobeView
 *  the shader draws it on. Starts the history the first time the switch is on over a planet, stops it when the planet
 *  changes, plays it on and sends the overlay again when the month shown moves. */
export function syncHistory(fin, seed, now, g) {
    globe = g;
    if (!card) mountCard();
    if (run && run.fin !== fin) stop();
    const on = historyOverlay.on && !!fin;
    card.hidden = !on;
    const dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 0; lastT = now;
    globe.setHistoryShown(on && !!run?.sent, INK && INK.map(v => v / 255));
    if (!on) return;
    if (!run) { start(fin, seed >>> 0); ui.seed.value = String(seed >>> 0); }
    const r = run;
    setText(ui.status, r.status);
    if (!r.headMap || !r.fill) return;
    if (r.playing) { r.playhead = Math.min(r.headM, r.playhead + dt * 12 * speed); if (r.done && r.playhead >= r.headM) r.playing = false; }
    const m = Math.floor(r.playhead);
    ui.scrub.max = String(r.months); ui.scrub.value = String(m);
    ui.scrub.style.setProperty('--done', `${(100 * r.headM / r.months).toFixed(2)}%`);
    setText(ui.year, yearText(r.start + Math.floor(m / 12)));
    setText(ui.play, r.playing ? 'Pause' : 'Play');
    if (m !== r.drawnM && (!r.playing || now - r.drawnAt >= REDRAW_MS)) {
        drawOverlay(r, m); r.drawnAt = now;
        setHTML(ui.census, r.census); setHTML(ui.chron, r.chronicle);
    }
}
