// The history viewer (view.html): reads a world written by v2/tools/history-view-data.mjs, runs the history on it in a
// worker (v2/js/history/history-worker.js) and plays the film as it arrives: each free realm with its vassals in one of
// the categorical eight, recoloured so no two that meet share one (as the removed States view did), its vassals' borders
// thin inside it, a timeline to scrub back over what has been simulated, and the chronicle up to the playhead.
//
//   /tuning/history/view.html?world=2-160000   (the file builds/history/view-2-160000.bin)

import { loadPack } from '../../v2/js/history/pack.js';
import { List, CHRONICLE } from '../../v2/js/history/state.js';
import { mapOf, playTo, topsOn } from '../../v2/js/history/film.js';
import { words } from '../../v2/js/history/chronicle.js';

const $ = id => document.getElementById(id);
const q = new URLSearchParams(location.search), worldName = q.get('world') || '2-160000';
const CHECK = 1200;   // a map kept every 100 years of film, to scrub back from
const fmt = new Intl.NumberFormat('en');
const yearText = y => (y < 0 ? `${fmt.format(-y)} BCE` : `${fmt.format(y + 1)} CE`);

// ── the world file
async function readWorld(name) {
    const r = await fetch(`/builds/history/view-${name}.bin`);
    if (!r.ok) throw new Error('missing');
    const buf = await r.arrayBuffer(), len = new DataView(buf).getUint32(0, true);
    const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len))), pad = Math.ceil((4 + len) / 8) * 8, a = {};
    for (const f of head.fields) a[f.name] = new globalThis[f.type](buf, pad + f.offset, f.length);
    const B = { n: head.n, owner: a.owner, seat: a.seat, lat: a.lat, lon: a.lon, castle: a.castle, first: a.first, area: a.area,
        cells: a.cells, way: a.way, iceAge: a.iceAge, kinds: a.kinds, graph: { off: a['graph.off'], to: a['graph.to'], days: a['graph.days'], sea: a['graph.sea'] } };
    return { head, B, kind: a.kind, shade: a.shade };
}

// ── colours, from the tokens (map colours: the same in both themes)
function rgbOf(name) {
    const s = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    const m = s.match(/^#([0-9a-f]{6})$/i);
    if (m) { const v = parseInt(m[1], 16); return [v >> 16, (v >> 8) & 255, v & 255]; }
    const r = s.match(/rgba?\(([^)]+)\)/);
    return r ? r[1].split(',').slice(0, 3).map(Number) : [128, 128, 128];
}
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

let W, ctx, img, base, CAT, INK;
function paintBase() {
    const { w, h } = W.head, sea = rgbOf('--map-sea'), lake = rgbOf('--map-lake'), ice = rgbOf('--map-ice'), paper = rgbOf('--map-paper');
    base = new Uint8ClampedArray(w * h * 4);
    for (let c = 0; c < w * h; c++) {
        const k = W.kind[c], s = W.shade[c] / 255;
        let col;
        if (k === 0) col = mix(sea, [0, 0, 0], 0.25 * s);
        else if (k === 2) col = lake;
        else col = (k === 3 ? ice : paper).map(v => v * (0.72 + 0.38 * s));
        base[4 * c] = col[0]; base[4 * c + 1] = col[1]; base[4 * c + 2] = col[2]; base[4 * c + 3] = 255;
    }
    CAT = [1, 2, 3, 4, 5, 6, 7, 8].map(i => rgbOf(`--cat-${i}`));
    INK = rgbOf('--pin-ink');
}

// ── the run's pieces as they arrive
let worker = null, pack = null, film, chron, people, headM, headMap, checks, done, started, months;
function reset() {
    film = { off: new List(1 << 14), data: new List(1 << 16) };
    chron = new List(1 << 14); people = []; headM = 0; headMap = null; checks = []; done = false; months = 0;
    shown = null; colour = new Int8Array(0); pick = -1;
}
function append(list, a, add = 0) {
    if (list.n + a.length > list.a.length) { const A = new Int32Array(Math.max(list.a.length * 2, list.n + a.length)); A.set(list.a.subarray(0, list.n)); list.a = A; }
    if (add) for (let i = 0; i < a.length; i++) list.a[list.n + i] = a[i] + add; else list.a.set(a, list.n);
    list.n += a.length;
}
const cloneMap = M => ({ holder: M.holder.slice(), liege: M.liege.slice(), cult: M.cult.slice(), mood: M.mood.slice(), pop: M.pop.slice(), n: M.n });
function onYear(d) {
    if (!headMap) { headMap = mapOf(d.keys[0]); checks.push({ m: 0, map: cloneMap(headMap) }); }
    append(film.off, d.offsets, film.data.n);
    append(film.data, d.frames);
    append(chron, d.chronicle);
    people.push({ m: d.m, people: d.people });
    // (the head map played on, a copy kept every CHECK months)
    while (headM < d.m) {
        const to = Math.min(d.m, (Math.floor(headM / CHECK) + 1) * CHECK);
        playTo(film, headMap, headM, to); headM = to;
        if (headM % CHECK === 0) checks.push({ m: headM, map: cloneMap(headMap) });
    }
}

async function run() {
    worker?.terminate();
    reset();
    const seed = Number($('seed').value) | 0;
    worker = new Worker(new URL('../../v2/js/history/history-worker.js', import.meta.url), { type: 'module' });
    started = performance.now();
    months = (Number(pack.meta.end_year) - Number(pack.meta.start_year)) * 12;
    $('scrub').max = months; playhead = 0; playing = true; setPlay();
    worker.onmessage = ({ data: d }) => {
        if (d.type === 'year') onYear(d);
        else if (d.type === 'done') { done = true; $('status').textContent = `Done in ${fmt.format(Math.round((performance.now() - started) / 1000))} s · hash ${(d.hash >>> 0).toString(16)}`; }
    };
    worker.onerror = e => { $('status').textContent = `The worker stopped: ${e.message}`; };
    worker.postMessage({ B: W.B, pack, seed });
}

// ── the map at the playhead
let shown = null, colour = new Int8Array(0), pick = -1, tops = null, sizes = null;
function mapAt(m) {
    if (shown && shown.m <= m && m - shown.m < CHECK) { playTo(film, shown.map, shown.m, m); shown.m = m; return shown.map; }
    let k = checks.length - 1;
    while (k > 0 && checks[k].m > m) k--;
    shown = { m, map: cloneMap(checks[k].map) };
    playTo(film, shown.map, checks[k].m, m);
    return shown.map;
}
/** Each top realm's colour, kept from the last drawing unless an older neighbour has it (new realms: the biggest choose first). */
function recolour(map) {
    const B = W.B, g = B.graph, n = B.n;
    tops = topsOn(map, tops && tops.length === n ? tops : undefined);
    if (colour.length < map.n) { const c = new Int8Array(map.n * 2).fill(-1); c.set(colour); colour = c; }
    sizes = new Int32Array(map.n);
    for (let b = 0; b < n; b++) if (tops[b] >= 0) sizes[tops[b]]++;
    // the baronies of each top realm, by a counting sort
    const start = new Int32Array(map.n + 1);
    for (let b = 0; b < n; b++) if (tops[b] >= 0) start[tops[b] + 1]++;
    for (let r = 0; r < map.n; r++) start[r + 1] += start[r];
    const at = start.slice(0, map.n), list = new Int32Array(start[map.n]);
    for (let b = 0; b < n; b++) if (tops[b] >= 0) list[at[tops[b]]++] = b;
    // realms that have a colour keep it, the oldest first (a fixed order, so sizes moving never reshuffles them); a
    // clash between two neighbours moves the younger; new realms then choose, the biggest first
    const order = [], fresh = [];
    for (let r = 0; r < map.n; r++) if (!sizes[r]) colour[r] = -1; else (colour[r] >= 0 ? order : fresh).push(r);
    fresh.sort((a, b) => sizes[b] - sizes[a] || a - b);
    order.push(...fresh);
    const done = new Uint8Array(map.n), used = new Uint8Array(8), count = new Int32Array(8);
    for (const r of order) {
        used.fill(0);
        for (let i = start[r]; i < start[r + 1]; i++) {
            const b = list[i];
            for (let e = g.off[b]; e < g.off[b + 1]; e++) { const t = tops[g.to[e]]; if (t >= 0 && t !== r && done[t]) used[colour[t]] = 1; }
        }
        let c = colour[r];
        if (c < 0 || used[c]) {
            c = -1;
            for (let k = 0; k < 8; k++) if (!used[k] && (c < 0 || count[k] < count[c])) c = k;
            if (c < 0) c = colour[r] >= 0 ? colour[r] : r % 8;   // (all eight around it: keep what it had)
        }
        colour[r] = c; count[c]++; done[r] = 1;
    }
}
function draw(m) {
    const map = mapAt(m), { w, h } = W.head, own = W.B.owner, H = map.holder, px = img.data;
    recolour(map);
    px.set(base);
    const topAt = c => (own[c] >= 0 ? tops[own[c]] : -1), holdAt = c => (own[c] >= 0 ? H[own[c]] : -1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const c = y * w + x, t = topAt(c);
        const r = x + 1 < w ? c + 1 : y * w, d = y + 1 < h ? c + w : -1;
        const tr = topAt(r), td = d >= 0 ? topAt(d) : t;
        if (t < 0) {
            // (an edge of unheld land against a realm is the realm's to draw)
            if (tr >= 0 || td >= 0) { const k = 4 * c; px[k] = INK[0]; px[k + 1] = INK[1]; px[k + 2] = INK[2]; }
            continue;
        }
        const fill = CAT[colour[t]], k = 4 * c, lit = pick < 0 ? 0.55 : t === pick ? 0.75 : 0.12;
        let col;
        if (tr !== t || td !== t) col = mix(fill, INK, pick < 0 || t === pick ? 0.55 : 0.2);
        else {
            col = mix([px[k], px[k + 1], px[k + 2]], fill, lit);
            const hc = holdAt(c);
            if (holdAt(r) !== hc || (d >= 0 && holdAt(d) !== hc)) col = mix(col, mix(fill, INK, 0.45), 0.5);
        }
        px[k] = col[0]; px[k + 1] = col[1]; px[k + 2] = col[2];
    }
    ctx.putImageData(img, 0, 0);
    census(map, m);
    chronicleTo(m);
}

// ── the census and the chronicle at the playhead
function census(map, m) {
    let free = 0, vassals = 0, held = 0, biggest = -1;
    for (let r = 0; r < map.n; r++) if (sizes[r]) { free++; if (biggest < 0 || sizes[r] > sizes[biggest]) biggest = r; }
    for (let b = 0; b < W.B.n; b++) if (map.holder[b] >= 0) held++;
    const alive = new Uint8Array(map.n);
    for (let b = 0; b < W.B.n; b++) if (map.holder[b] >= 0) alive[map.holder[b]] = 1;
    for (let r = 0; r < map.n; r++) if (alive[r] && map.liege[r] >= 0) vassals++;
    let p = null;
    for (const e of people) { if (e.m > m) break; p = e.people; }
    const rows = [
        ['Free realms', fmt.format(free)], ['Vassal realms', fmt.format(vassals)],
        ['Baronies held', `${fmt.format(held)} of ${fmt.format(W.B.n)}`],
        ['Biggest realm', biggest < 0 ? '—' : `Realm ${biggest}: ${fmt.format(sizes[biggest])} baronies`],
        ['People', p == null ? '—' : p >= 1e9 ? `${(p / 1e9).toFixed(2)} billion` : `${(p / 1e6).toFixed(1)} million`],
    ];
    $('census').innerHTML = rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
}
let lastList = '';
function chronicleTo(m) {
    const want = { [CHRONICLE.FOUNDED]: $('fFounded').checked, [CHRONICLE.SPLIT]: $('fSplit').checked, [CHRONICLE.FELL]: $('fFell').checked,
        [CHRONICLE.LEFT_ANGRY]: $('fLeft').checked, [CHRONICLE.LEFT_STRONG]: $('fLeft').checked, [CHRONICLE.CRUSHED]: $('fCrushed').checked, [CHRONICLE.PARTED]: $('fParted').checked };
    const a = chron.a, out = [], start = Number(pack.meta.start_year);
    for (let i = chron.n - 5; i >= 0 && out.length < 80; i -= 5) {
        if (a[i] >= m) continue;
        if (!want[a[i + 1]] || (pick >= 0 && a[i + 2] !== pick && a[i + 3] !== pick)) continue;
        const e = { month: a[i], year: start + Math.floor(a[i] / 12), kind: a[i + 1], realm: a[i + 2], other: a[i + 3], size: a[i + 4] };
        const text = words(e).replace(/^[^:]*: /, '');
        out.push(`<li tabindex="0" data-m="${e.month + 1}" data-r="${e.realm}"><span class="when">${yearText(e.year)}</span>${text}</li>`);
    }
    const html = out.length ? out.join('') : '<li class="empty">Nothing yet.</li>';
    if (html !== lastList) { $('chronicle').innerHTML = html; lastList = html; }
}

// ── playing
let playhead = 0, playing = true, lastT = 0, lastDraw = -1, lastDrawT = 0;
const setPlay = () => { $('play').textContent = playing ? 'Pause' : 'Play'; $('play').setAttribute('aria-label', playing ? 'Pause' : 'Play'); };
function frame(t) {
    const dt = lastT ? Math.min(0.1, (t - lastT) / 1000) : 0; lastT = t;
    if (pack && headMap) {
        if (playing) playhead = Math.min(headM, playhead + dt * 12 * Number($('speed').value));
        const m = Math.floor(playhead);
        $('scrub').value = m;
        $('done').style.width = `${(100 * headM / months).toFixed(2)}%`;
        $('year').textContent = yearText(Number(pack.meta.start_year) + Math.floor(m / 12));
        if (m !== lastDraw && t - lastDrawT > 90) { draw(m); lastDraw = m; lastDrawT = t; }
        if (!done) {
            const y = Number(pack.meta.start_year) + Math.floor(headM / 12), s = (performance.now() - started) / 1000;
            $('status').textContent = `Simulated to ${yearText(y)} · ${(1000 * s / Math.max(1, headM)).toFixed(1)} ms a month`;
        }
    }
    requestAnimationFrame(frame);
}
function redraw() { lastDraw = -1; }

// ── the pointer
function cellAt(ev) {
    const r = $('map').getBoundingClientRect(), { w, h } = W.head;
    const x = Math.floor((ev.clientX - r.left) / r.width * w), y = Math.floor((ev.clientY - r.top) / r.height * h);
    return x < 0 || y < 0 || x >= w || y >= h ? -1 : y * w + x;
}
function describe(c) {
    if (c < 0 || !shown) return '';
    const b = W.B.owner[c];
    if (b < 0) return W.kind[c] === 1 ? 'Wilderness: passable, never held' : '';
    const M = shown.map, hld = M.holder[b];
    if (hld < 0) return `Barony ${b}: unheld`;
    let chain = `held by realm ${hld}`, r = hld, depth = 0;
    while (M.liege[r] >= 0 && depth < 64) { r = M.liege[r]; depth++; }
    if (depth) chain += `, under realm ${r}${depth > 1 ? ` (${depth} lieges up)` : ''}`;
    return `Barony ${b}, ${chain} · realm ${r} holds ${fmt.format(sizes[r])} baronies`;
}

// ── start
(async () => {
    try { W = await readWorld(worldName); }
    catch {
        $('world').textContent = '';
        document.querySelector('main').innerHTML = `<div id="msg">No world file yet for ${worldName}. Write it with
            <code>node v2/tools/history-view-data.mjs --seed ${worldName.split('-')[0]} --cells ${worldName.split('-')[1] || 160000}</code>,
            then reload.</div>`;
        return;
    }
    pack = await loadPack(W.head.pack, p => fetch(`/${p}`).then(r => r.text()));
    $('world').textContent = `World seed ${W.head.seed} · Detail ${fmt.format(W.head.cells)} · ${fmt.format(W.B.n)} baronies · pack ${pack.meta.name || pack.name}`;
    $('seed').value = W.head.seed;
    const cv = $('map'); cv.width = W.head.w; cv.height = W.head.h;
    ctx = cv.getContext('2d'); img = ctx.createImageData(W.head.w, W.head.h);
    paintBase(); ctx.putImageData(new ImageData(base, W.head.w, W.head.h), 0, 0);
    $('run').onclick = run;
    $('play').onclick = () => { playing = !playing; setPlay(); };
    $('scrub').oninput = () => { playhead = Math.min(headM, Number($('scrub').value)); playing = false; setPlay(); };
    for (const id of ['fFounded', 'fSplit', 'fFell', 'fLeft', 'fCrushed']) $(id).onchange = redraw;
    cv.onmousemove = ev => { $('readout').textContent = describe(cellAt(ev)); };
    cv.onmouseleave = () => { $('readout').textContent = ''; };
    cv.onclick = ev => {
        const c = cellAt(ev), b = c >= 0 ? W.B.owner[c] : -1, t = b >= 0 && tops ? tops[b] : -1;
        pick = t >= 0 && t !== pick ? t : -1; redraw();
        $('readout').textContent = describe(c);
    };
    $('chronicle').onclick = ev => {
        const li = ev.target.closest('li[data-m]'); if (!li) return;
        playhead = Math.min(headM, Number(li.dataset.m)); playing = false; setPlay(); redraw();
    };
    $('chronicle').onkeydown = ev => { if (ev.key === 'Enter') $('chronicle').onclick(ev); };
    run();
    requestAnimationFrame(frame);
    // (for captures: show month m and stop there; how far the history has run)
    window.historyView = { show(m) { playing = false; setPlay(); playhead = Math.min(headM, m); draw(Math.floor(playhead)); lastDraw = Math.floor(playhead); }, head: () => headM };
})();
