// The History's peoples' names, laid off the page (history-layer.js; cultures/README.md, "Seeing cultures"): each
// people's label on the history's grid (name-layout.js labelPoints: the land farthest from its edge, and its spine) and
// its name along it (name-layout.js nameLayout), the biggest peoples first; then each letter put in the buckets
// (BUCKET_DEG of latitude and longitude) its box touches, so the ground's shader finds the few letters near a place
// (history-glsl.js).
// Each separate piece of a people's land (cells joined east, west, north or south) gets its own label, so a name runs
// along the piece it is on, never across the sea between two; the biggest piece of each people is named first, the
// biggest peoples first, then any other piece at least COPY_SHARE of that people's biggest (in cells) whose label lies
// COPY_KM or more from every copy of the name laid so far (owner, 2026-12-02: "when gapped far enough it should be
// written a second time when big enough"). Laying them reads the whole grid, tens of ms: on the page it held up a frame every time who lived
// where changed (owner, 2026-11-29: the film "lags every couple of seconds").
//
// In: { type: 'grid', owner, w, h } once a history (each cell's barony, −1 none); then jobs { id, holder, cult, C,
// texts, ems, look }: each barony's holder (−1 none) and people, the peoples' number, their names (by people; null: none
// to lay), each letter's width in ems (measured on the page) and the names' look. Out: { id, glyphs: [ch, u, v, cl,
// ang, fs] per letter (Float32Array, ch its code point), bucket: start and count per bucket, list: the letters in
// each bucket in turn, bx, by: the buckets across and down }.

import { labelPoints, nameLayout } from './name-layout.js';

const BUCKET_DEG = 0.5, BX = 360 / BUCKET_DEG, BY = 180 / BUCKET_DEG;
// (a letter's reach from its middle, in ems: its cell in the atlas is 64 / 44 ems across, history-names-atlas.js)
const REACH_EM = 1.05;
const KM_DEG = Math.PI * 6371 / 180;
const COPY_SHARE = 0.15, COPY_KM = 1500;
/** km between two labels ({ lat, lon }). */
const apart = (a, b) => {
    const D = Math.PI / 180, x = Math.sin(a.lat * D) * Math.sin(b.lat * D) + Math.cos(a.lat * D) * Math.cos(b.lat * D) * Math.cos((a.lon - b.lon) * D);
    return 6371 * Math.acos(Math.max(-1, Math.min(1, x)));
};
let own = null, w = 0, h = 0;

self.onmessage = ({ data: d }) => {
    if (d.type === 'grid') { own = d.owner; w = d.w; h = d.h; return; }
    if (!own) return;
    const n = w * h, { holder, cult, C, texts, ems, look } = d;
    const pc = new Int32Array(n), size = new Int32Array(C);
    for (let c = 0; c < n; c++) { const b = own[c], p = b >= 0 && holder[b] >= 0 ? cult[b] : -1; pc[c] = p; if (p >= 0 && p < C) size[p]++; }
    // (the pieces: each people's land split where it does not touch, round the world east–west)
    const piece = new Int32Array(n).fill(-1), of = [], cells = [], stack = [];
    for (let c0 = 0; c0 < n; c0++) {
        const p = pc[c0];
        if (p < 0 || p >= C || piece[c0] >= 0 || !texts[p]) continue;
        const k = of.length; of.push(p); let cnt = 0;
        piece[c0] = k; stack.push(c0);
        while (stack.length) {
            const c = stack.pop(), y = (c / w) | 0, x = c - y * w; cnt++;
            const nb = [y * w + (x + 1) % w, y * w + (x + w - 1) % w, y > 0 ? c - w : -1, y < h - 1 ? c + w : -1];
            for (const e of nb) if (e >= 0 && piece[e] < 0 && pc[e] === p) { piece[e] = k; stack.push(e); }
        }
        cells.push(cnt);
    }
    const items = of.map((p, i) => ({ i, label: null }));
    labelPoints({ w, h, n, land: new Uint8Array(n).fill(1) }, items, piece, new Uint8Array(n), 0);
    const L = nameLayout((style, ch) => ems[ch] ?? 0.6);
    // (each people's biggest piece, the biggest peoples first; then the other pieces, the biggest first)
    const main = new Int32Array(C).fill(-1);
    for (let k = 0; k < of.length; k++) if (main[of[k]] < 0 || cells[k] > cells[main[of[k]]]) main[of[k]] = k;
    const live = items.filter(it => it.label);
    const firsts = live.filter(it => main[of[it.i]] === it.i).sort((a, b) => size[of[b.i]] - size[of[a.i]] || a.i - b.i);
    const rest = live.filter(it => main[of[it.i]] !== it.i && cells[it.i] >= COPY_SHARE * cells[main[of[it.i]]]).sort((a, b) => cells[b.i] - cells[a.i] || a.i - b.i);
    const laid = new Map();   // (people → the labels its name is laid at)
    const lay = it => {
        const p = of[it.i], before = L.out.length;
        L.lay(it.label, texts[p], look, (u, v) => pc[Math.min(h - 1, Math.floor(v * h)) * w + Math.min(w - 1, Math.floor(u * w))] === p);
        if (L.out.length > before) { if (!laid.has(p)) laid.set(p, []); laid.get(p).push(it.label); }
    };
    for (const it of firsts) lay(it);
    for (const it of rest) if (!(laid.get(of[it.i]) ?? []).some(l => apart(l, it.label) < COPY_KM)) lay(it);
    // (the letters, the spaces left out: they draw nothing)
    const gl = [];
    for (const nm of L.out) for (const g of nm.glyphs) if (g.ch.trim()) gl.push([g.ch.codePointAt(0), g.u - Math.floor(g.u), g.v, g.cl, g.ang, nm.fs]);
    const G = gl.length, glyphs = new Float32Array(6 * G);
    gl.forEach((g, i) => glyphs.set(g, 6 * i));
    // (the buckets each letter's reach touches, round the date line, cut at the poles: counted, then filled)
    const span = (g, f) => {
        const lat = 90 - g[2] * 180, lon = g[1] * 360 - 180, r = REACH_EM * g[5];
        const dLa = r / KM_DEG, dLo = Math.min(180, r / (KM_DEG * Math.max(0.05, g[3])));
        const y0 = Math.max(0, Math.floor((90 - lat - dLa) / BUCKET_DEG)), y1 = Math.min(BY - 1, Math.floor((90 - lat + dLa) / BUCKET_DEG));
        const x0 = Math.floor((lon + 180 - dLo) / BUCKET_DEG), x1 = Math.floor((lon + 180 + dLo) / BUCKET_DEG);
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= Math.min(x1, x0 + BX - 1); x++) f(y * BX + ((x % BX) + BX) % BX);
    };
    const count = new Int32Array(BX * BY);
    for (const g of gl) span(g, k => count[k]++);
    const bucket = new Int32Array(2 * BX * BY);
    let at = 0;
    for (let k = 0; k < BX * BY; k++) { bucket[2 * k] = at; bucket[2 * k + 1] = count[k]; at += count[k]; }
    const list = new Int32Array(at), fillAt = new Int32Array(BX * BY);
    gl.forEach((g, i) => span(g, k => { list[bucket[2 * k] + fillAt[k]++] = i; }));
    self.postMessage({ id: d.id, glyphs, bucket, list, bx: BX, by: BY }, [glyphs.buffer, bucket.buffer, list.buffer]);
};
