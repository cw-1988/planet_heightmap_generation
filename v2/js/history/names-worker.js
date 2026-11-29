// The History's peoples' names, laid off the page (history-layer.js; cultures/README.md, "Seeing cultures"): each
// people's label on the history's grid (states-view.js labelPoints: the land farthest from its edge, and its spine) and
// its name along it (states-overlay.js nameLayout), the biggest peoples first; then each letter put in the buckets
// (BUCKET_DEG of latitude and longitude) its box touches, so the ground's shader finds the few letters near a place
// (history-glsl.js). Laying them reads the whole grid, tens of ms: on the page it held up a frame every time who lived
// where changed (owner, 2026-11-29: the film "lags every couple of seconds").
//
// In: { type: 'grid', owner, w, h } once a history (each cell's barony, −1 none); then jobs { id, holder, cult, C,
// texts, ems, look }: each barony's holder (−1 none) and people, the peoples' number, their names (by people; null: none
// to lay), each letter's width in ems (measured on the page) and the names' look. Out: { id, glyphs: [ch, u, v, cl,
// ang, fs] per letter (Float32Array, ch its code point), bucket: start and count per bucket, list: the letters in
// each bucket in turn, bx, by: the buckets across and down }.

import { labelPoints } from '../evolution/states-view.js';
import { nameLayout } from '../evolution/states-overlay.js';

const BUCKET_DEG = 0.5, BX = 360 / BUCKET_DEG, BY = 180 / BUCKET_DEG;
// (a letter's reach from its middle, in ems: its cell in the atlas is 64 / 44 ems across, history-names-atlas.js)
const REACH_EM = 1.05;
const KM_DEG = Math.PI * 6371 / 180;
let own = null, w = 0, h = 0;

self.onmessage = ({ data: d }) => {
    if (d.type === 'grid') { own = d.owner; w = d.w; h = d.h; return; }
    if (!own) return;
    const n = w * h, { holder, cult, C, texts, ems, look } = d;
    const pc = new Int32Array(n), size = new Int32Array(C);
    for (let c = 0; c < n; c++) { const b = own[c], p = b >= 0 && holder[b] >= 0 ? cult[b] : -1; pc[c] = p; if (p >= 0 && p < C) size[p]++; }
    const items = Array.from({ length: C }, (_, i) => ({ i, label: null }));
    labelPoints({ w, h, n, land: new Uint8Array(n).fill(1) }, items, pc, new Uint8Array(n), 0);
    const L = nameLayout((style, ch) => ems[ch] ?? 0.6);
    const order = items.filter(it => size[it.i] && it.label && texts[it.i]).sort((a, b) => size[b.i] - size[a.i]);
    for (const it of order) L.lay(it.label, texts[it.i], look, (u, v) => pc[Math.min(h - 1, Math.floor(v * h)) * w + Math.min(w - 1, Math.floor(u * w))] === it.i);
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
