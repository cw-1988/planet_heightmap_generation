// The History's peoples' names, laid off the page (history-layer.js; cultures/README.md, "Seeing cultures"): each
// people's label on the history's grid (name-layout.js labelPoints: the land farthest from its edge, and its spine) and
// its name along it (name-layout.js nameLayout), the biggest peoples first; then each letter put in the buckets
// (BUCKET_DEG of latitude and longitude) its box touches, so the ground's shader finds the few letters near a place
// (history-glsl.js).
// Each separate piece of a people's land (cells joined east, west, north or south) gets its own label, so a name runs
// along the piece it is on, never across the sea between two; the biggest piece of each people is named first, the
// biggest peoples first, then any other piece at least COPY_SHARE of that people's biggest (in cells) whose label lies
// COPY_KM or more from every copy of the name laid so far (owner, 2026-12-02: "when gapped far enough it should be
// written a second time when big enough").
// A name may also run over the land around it that no people lives on or that only a little one does (owner,
// 2026-12-02: "you are allowed to spread over uninhabitable land/mountains etc and over singular break away cultures"):
// open land, the wild (land too poor for any barony), baronies no realm holds, and small peoples (a piece of a people
// at most ENCLAVE_SHARE of the biggest people it borders). Each stretch of open land, joined up, is open to the letters
// of every people bordering it, and counts as the land of the one it borders most (labelled with it, joining its pieces,
// so one name runs across a range rather than one at each end; owner, 2026-12-02: "vaedrild could definitely spread
// over the whole range"), unless it is bigger than that people's own land (a desert beside it is not where its name
// belongs). A small people still gets its own name, on its own land, over the bigger names (owner: "smaller names
// wouldnt care much because their smaller font would just be drawn on top").
// Laying them reads the whole grid, tens of ms: on the page it held up a frame every time who lived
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
const COPY_SHARE = 0.15, COPY_KM = 1500, ENCLAVE_SHARE = 0.2;
/** km between two labels ({ lat, lon }). */
const apart = (a, b) => {
    const D = Math.PI / 180, x = Math.sin(a.lat * D) * Math.sin(b.lat * D) + Math.cos(a.lat * D) * Math.cos(b.lat * D) * Math.cos((a.lon - b.lon) * D);
    return 6371 * Math.acos(Math.max(-1, Math.min(1, x)));
};
let own = null, wild = null, w = 0, h = 0;
/** The cells joined to c0 (east, west, north, south, round the world east–west) for which same(c) holds, each marked k
 *  in mark (−1 unmarked); how many. */
function flood(c0, k, mark, same, stack) {
    let cnt = 0;
    mark[c0] = k; stack.push(c0);
    while (stack.length) {
        const c = stack.pop(), y = (c / w) | 0, x = c - y * w; cnt++;
        const nb = [y * w + (x + 1) % w, y * w + (x + w - 1) % w, y > 0 ? c - w : -1, y < h - 1 ? c + w : -1];
        for (const e of nb) if (e >= 0 && mark[e] < 0 && same(e)) { mark[e] = k; stack.push(e); }
    }
    return cnt;
}
/** Each cell's neighbours (east, west, north, south), −1 off the poles. */
const around = c => { const y = (c / w) | 0, x = c - y * w; return [y * w + (x + 1) % w, y * w + (x + w - 1) % w, y > 0 ? c - w : -1, y < h - 1 ? c + w : -1]; };

self.onmessage = ({ data: d }) => {
    if (d.type === 'grid') { own = d.owner; wild = d.wild ?? null; w = d.w; h = d.h; return; }
    if (!own) return;
    const n = w * h, { holder, cult, C, texts, ems, look } = d;
    const pc = new Int32Array(n), size = new Int32Array(C);
    for (let c = 0; c < n; c++) { const b = own[c], p = b >= 0 && holder[b] >= 0 ? cult[b] : -1; pc[c] = p; if (p >= 0 && p < C) size[p]++; }
    const stack = [];
    // (the open land: the wild, and the enclaves (each people's pieces first, then those bordering one other people alone
    // and small beside it))
    const raw = new Int32Array(n).fill(-1), rawOf = [], rawN = [];
    for (let c0 = 0; c0 < n; c0++) {
        const p = pc[c0];
        if (p < 0 || p >= C || raw[c0] >= 0) continue;
        rawN.push(flood(c0, rawOf.length, raw, e => pc[e] === p, stack)); rawOf.push(p);
    }
    const nbr = new Int32Array(rawOf.length).fill(-1);   // (the biggest other people a piece borders)
    for (let c = 0; c < n; c++) {
        const k = raw[c];
        if (k < 0) continue;
        for (const e of around(c)) { const q = e >= 0 ? pc[e] : -1; if (q >= 0 && q !== rawOf[k] && (nbr[k] < 0 || size[q] > size[nbr[k]])) nbr[k] = q; }
    }
    const open = new Uint8Array(n), small = new Uint8Array(rawOf.length);
    for (let k = 0; k < rawOf.length; k++) small[k] = nbr[k] >= 0 && rawN[k] <= ENCLAVE_SHARE * size[nbr[k]] ? 1 : 0;
    for (let c = 0; c < n; c++) {
        if (pc[c] < 0) { if ((wild && wild[c]) || own[c] >= 0) open[c] = 1; continue; }
        if (small[raw[c]]) open[c] = 1;
    }
    // (each stretch of open land, and the peoples bordering it: one, and it is that people's; several, open to each)
    const reg = new Int32Array(n).fill(-1), regBy = [], regN = [];
    for (let c0 = 0; c0 < n; c0++) {
        if (!open[c0] || reg[c0] >= 0) continue;
        regN.push(flood(c0, regBy.length, reg, e => open[e] === 1, stack));
        regBy.push(new Map());   // (people -> how many of its cells touch the stretch)
    }
    for (let c = 0; c < n; c++) {
        if (pc[c] < 0 || open[c]) continue;
        for (const e of around(c)) if (e >= 0 && reg[e] >= 0) { const M = regBy[reg[e]]; M.set(pc[c], (M.get(pc[c]) ?? 0) + 1); }
    }
    const regTo = regBy.map((M, k) => {
        let best = -1, bn = 0;
        for (const [p, m] of M) if (m > bn || (m === bn && p < best)) { best = p; bn = m; }
        return best >= 0 && regN[k] <= size[best] ? best : -1;
    });
    // (lk: whose land each cell counts as, for the labels and the pieces)
    const lk = Int32Array.from(pc);
    for (let c = 0; c < n; c++) { const k = reg[c]; if (k >= 0) lk[c] = regTo[k]; }
    const mayWrite = (c, p) => lk[c] === p || pc[c] === p || (reg[c] >= 0 && regBy[reg[c]].has(p));
    // (the pieces: each people's land split where it does not touch, round the world east–west)
    const piece = new Int32Array(n).fill(-1), of = [], cells = [];
    for (let c0 = 0; c0 < n; c0++) {
        const p = lk[c0];
        if (p < 0 || p >= C || piece[c0] >= 0 || !texts[p]) continue;
        cells.push(flood(c0, of.length, piece, e => lk[e] === p, stack)); of.push(p);
    }
    const items = of.map((p, i) => ({ i, label: null }));
    labelPoints({ w, h, n, land: new Uint8Array(n).fill(1) }, items, piece, new Uint8Array(n), 0);
    // (the small peoples' own pieces, labelled on their own land)
    // (numbered 0, 1, 2 … among themselves, as labelPoints wants; k: the piece)
    const sp = new Int32Array(n).fill(-1), smallItems = [], idx = new Int32Array(rawOf.length).fill(-1);
    for (let k = 0; k < rawOf.length; k++) if (small[k] && texts[rawOf[k]]) { idx[k] = smallItems.length; smallItems.push({ i: smallItems.length, k, label: null }); }
    for (let c = 0; c < n; c++) { const k = raw[c]; if (k >= 0 && idx[k] >= 0) sp[c] = idx[k]; }
    if (smallItems.length) labelPoints({ w, h, n, land: new Uint8Array(n).fill(1) }, smallItems, sp, new Uint8Array(n), 0);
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
        L.lay(it.label, texts[p], look, (u, v) => mayWrite(Math.min(h - 1, Math.floor(v * h)) * w + Math.min(w - 1, Math.floor(u * w)), p));
        if (L.out.length > before) { if (!laid.has(p)) laid.set(p, []); laid.get(p).push(it.label); }
    };
    for (const it of firsts) lay(it);
    for (const it of rest) if (!(laid.get(of[it.i]) ?? []).some(l => apart(l, it.label) < COPY_KM)) lay(it);
    // (then the small peoples, the biggest first, each on its own land and over the names already laid)
    const over = { ...look, over: true };
    for (const it of smallItems.filter(x => x.label).sort((a, b) => rawN[b.k] - rawN[a.k] || a.k - b.k)) {
        const p = rawOf[it.k];
        L.lay(it.label, texts[p], over, (u, v) => pc[Math.min(h - 1, Math.floor(v * h)) * w + Math.min(w - 1, Math.floor(u * w))] === p);
    }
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
