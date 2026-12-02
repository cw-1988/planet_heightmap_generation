// The film as the page keeps it (plans/empire-history/engine/memory.md, steps 4 and 6): packed, and the map's checks
// made small. The worker sends each year's months as pairs of ints (film.js), 8 bytes a change; held so for a whole
// run to 1450 CE the page's film grew past what a tab can hold, and growing it held the old list and the new at once.
//
// Packed: the months in blocks of BLOCK_MONTHS, each block one byte array that never grows once full (the open one
// grows by half). A month's pairs keep their order (the names read which barony a realm took first); each pair is
// written as two varints: its kind (holder, liege, culture, mood, people, epidemic; film.js) with its barony or realm
// as the gap from the last of that kind in the month, and its value as the gap from the last value of that kind. The
// gaps are small (the changed lists run in barony order, a realm takes its neighbours), so most pairs take 2–4 bytes.
// Reading a month unpacks it into ints again (span), which playTo (film.js) plays as it plays the worker's film.
//
// Old centuries packed again (memory.md, step 5): a full block HOT or more behind the newest is deflated
// (CompressionStream) and its bytes let go; scrubbing back to it inflates it again (warm, a promise: the page waits a
// frame or two before drawing, ready), the blocks warmed last kept unpacked till the next warm. Where the browser has
// no CompressionStream, blocks stay as they are.
//
// The checks (the map every CHECK months, from which a month is played forward): each field at the width its values
// need (mood and epidemic in a byte, cultures in two while fewer than 65,535), the realms' lieges only for the realms
// made by then, and thinned as the run goes on (thinChecks): a scrub far back plays a little longer, that is all.

import { CULT, MOOD, POP, SICK } from './film.js';

/** Months in a packed block (a century). */
export const BLOCK_MONTHS = 1200;
/** The newest full blocks never deflated (the head plays on from them). */
const HOT = 2;
const CAN_DEFLATE = typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined' && typeof Response !== 'undefined';
const through = (u8, T) => new Response(new Blob([u8]).stream().pipeThrough(new T('deflate-raw'))).arrayBuffer().then(b => new Uint8Array(b));
// (the pairs' kinds, in a header's low 3 bits)
const HOLDER = 0, LIEGE = 1, KCULT = 2, KMOOD = 3, KPOP = 4, KSICK = 5, KINDS = 6;
const BASE = [0, -1, CULT, MOOD, POP, SICK];
const kindOf = a => (a >= 0 ? HOLDER : a <= SICK ? KSICK : a <= POP ? KPOP : a <= MOOD ? KMOOD : a <= CULT ? KCULT : LIEGE);
const indexOf = (k, a) => (k === HOLDER ? a : BASE[k] - a);
const pairOf = (k, i) => (k === HOLDER ? i : BASE[k] - i);
// (zigzag: a signed gap as a whole number, small either way; in plain arithmetic, past 32 bits)
const zig = v => (v >= 0 ? 2 * v : -2 * v - 1);
const unzig = u => (u % 2 === 0 ? u / 2 : -(u + 1) / 2);

export class FilmStore {
    constructor() {
        this.blocks = [];   // (full blocks: { bytes, off, z }, off[j] month j's start in bytes, off[BLOCK_MONTHS] the end;
        // z the bytes deflated (null till done), bytes null while only z is held)
        this.pinned = new Set();   // (the blocks the last warm asked for: kept unpacked)
        this.headFrom = 0;   // (the page's head map has played to here: no block from this one on is let go; the page moves it)
        this.bytes = new Uint8Array(1 << 16); this.len = 0;   // (the open block)
        this.off = new Uint32Array(BLOCK_MONTHS + 1);
        this.n = 0;   // (months held)
        this.pairs = 0;
        this.out = { a: new Int32Array(1 << 12), n: 0, k: -1 };   // (the month last unpacked)
        this.prevI = new Float64Array(KINDS); this.prevV = new Float64Array(KINDS);
    }
    /** Months added: offsets (each month's start in frames, from 0), frames (their pairs), as the worker sends them. */
    push(offsets, frames) { this.pushMonths(offsets, frames, 0, offsets.length); }
    /** Months j0 … j1 − 1 of such a message (a slice of a big one, taken over several frames). */
    pushMonths(offsets, frames, j0, j1) {
        for (let j = j0; j < j1; j++) this.month(frames, offsets[j], j + 1 < offsets.length ? offsets[j + 1] : frames.length);
    }
    month(F, i0, i1) {
        const j = this.n % BLOCK_MONTHS;
        this.off[j] = this.len;
        this.room(5 * (i1 - i0) + 16);
        const pI = this.prevI.fill(0), pV = this.prevV.fill(0);
        for (let i = i0; i < i1; i += 2) {
            const a = F[i], x = F[i + 1], k = kindOf(a), idx = indexOf(k, a);
            this.put(zig(idx - pI[k]) * 8 + k); pI[k] = idx;
            this.put(zig(x - pV[k])); pV[k] = x;
        }
        this.n++; this.pairs += (i1 - i0) / 2;
        if (j + 1 === BLOCK_MONTHS) {
            this.off[BLOCK_MONTHS] = this.len;
            this.blocks.push({ bytes: this.bytes.slice(0, this.len), off: this.off.slice(), z: null, busy: null });
            this.bytes = new Uint8Array(Math.max(1 << 16, this.len >> 3)); this.len = 0;
            this.cool();
        }
    }
    room(k) {
        if (this.len + k <= this.bytes.length) return;
        const B = new Uint8Array(Math.max(Math.ceil(this.bytes.length * 1.5), this.len + k));
        B.set(this.bytes.subarray(0, this.len)); this.bytes = B;
    }
    put(v) {
        const B = this.bytes;
        while (v >= 128) { B[this.len++] = (v % 128) | 128; v = Math.floor(v / 128); }
        B[this.len++] = v;
    }
    /** Month k's pairs as ints: { a, n } (a reused: read before the next call). */
    span(k) {
        const out = this.out;
        if (out.k === k) return out;
        const b = Math.floor(k / BLOCK_MONTHS), j = k - b * BLOCK_MONTHS, full = b < this.blocks.length;
        const B = full ? this.blocks[b].bytes : this.bytes, O = full ? this.blocks[b].off : this.off;
        if (!B) throw new Error(`the film's century ${b} is packed: warm it first (FilmStore.ready, warm)`);
        let p = O[j];
        const end = full || j + 1 < this.n - b * BLOCK_MONTHS ? O[j + 1] : this.len;
        const pI = this.prevI.fill(0), pV = this.prevV.fill(0);
        let n = 0;
        while (p < end) {
            let u = 0, s = 1, c;
            do { c = B[p++]; u += (c & 127) * s; s *= 128; } while (c & 128);
            const k8 = u % 8, idx = pI[k8] + unzig((u - k8) / 8);
            pI[k8] = idx;
            u = 0; s = 1;
            do { c = B[p++]; u += (c & 127) * s; s *= 128; } while (c & 128);
            const x = pV[k8] + unzig(u);
            pV[k8] = x;
            if (n + 2 > out.a.length) { const A = new Int32Array(out.a.length * 2); A.set(out.a.subarray(0, n)); out.a = A; }
            out.a[n++] = pairOf(k8, idx); out.a[n++] = x;
        }
        out.n = n; out.k = k;
        return out;
    }
    /** Whether months [from, to) can be read now (span) without warming. */
    ready(from, to) {
        if (to <= from) return true;
        for (let b = Math.floor(from / BLOCK_MONTHS); b <= Math.floor((to - 1) / BLOCK_MONTHS) && b < this.blocks.length; b++) if (!this.blocks[b].bytes) return false;
        return true;
    }
    /** Unpacks the blocks months [from, to) lie in (a promise); the rest not among the newest are let go again. */
    warm(from, to) {
        const want = [];
        if (to <= from) return Promise.resolve();
        for (let b = Math.floor(from / BLOCK_MONTHS); b <= Math.floor((to - 1) / BLOCK_MONTHS) && b < this.blocks.length; b++) want.push(b);
        this.pinned = new Set(want);
        const jobs = want.map(b => {
            const B = this.blocks[b];
            if (B.bytes) return null;
            return (B.busy ??= through(B.z, DecompressionStream).then(u => { B.bytes = u; B.busy = null; }));
        }).filter(Boolean);
        this.cool();
        return Promise.all(jobs);
    }
    /** Deflates the full blocks behind the newest HOT, and lets go of the unpacked bytes of those deflated and not pinned. */
    cool() {
        if (!CAN_DEFLATE) return;
        const last = Math.min(this.blocks.length - HOT, Math.floor(this.headFrom / BLOCK_MONTHS));
        for (let b = 0; b < last; b++) {
            const B = this.blocks[b];
            if (B.z) { if (B.bytes && !B.busy && !this.pinned.has(b)) B.bytes = null; continue; }
            if (B.busy || !B.bytes || B.small) continue;
            const raw = B.bytes;
            B.busy = through(raw, CompressionStream).then(z => {
                B.busy = null;
                if (z.byteLength >= raw.byteLength) { B.z = null; B.small = true; return; }   // (no gain: kept as it is)
                B.z = z;
                if (!this.pinned.has(b)) B.bytes = null;
            }, () => { B.busy = null; B.small = true; });
        }
    }
    /** The packed months' own bytes, without the room kept around them (the open block's spare, the offsets, the
     *  unpacked month): what a change costs. */
    bytesPacked() { return this.blocks.reduce((s, b) => s + (b.bytes?.byteLength ?? b.z?.byteLength ?? 0), 0) + this.len; }
    /** The bytes held. */
    bytesHeld() { return this.blocks.reduce((s, b) => s + (b.bytes?.byteLength ?? 0) + (b.z?.byteLength ?? 0) + b.off.byteLength, 0) + this.bytes.byteLength + this.off.byteLength + this.out.a.byteLength; }
}

/** A map (film.js mapOf) kept small: each field at the width it needs, the lieges only for the realms made. */
export function packCheck(M) {
    let cmax = -1;
    for (let b = 0; b < M.cult.length; b++) if (M.cult[b] > cmax) cmax = M.cult[b];
    const narrow = (a, T) => { const o = new T(a.length); for (let i = 0; i < a.length; i++) o[i] = a[i]; return o; };
    // (a culture −1, none, as 65,535 in two bytes; a mood, packMood, fits a signed byte, as do the epidemic's bands)
    const cult = cmax < 65535 ? (() => { const o = new Uint16Array(M.cult.length); for (let i = 0; i < o.length; i++) o[i] = M.cult[i] < 0 ? 65535 : M.cult[i]; return o; })() : M.cult.slice();
    return { holder: M.holder.slice(), liege: M.liege.slice(0, M.n), cult, mood: narrow(M.mood, Int8Array), pop: M.pop.slice(), sick: narrow(M.sick, Int8Array), n: M.n };
}
/** A packed check as a map again, to play forward (its own arrays). */
export function unpackCheck(P) {
    const n = P.holder.length, cult = new Int32Array(n);
    if (P.cult instanceof Uint16Array) for (let i = 0; i < n; i++) cult[i] = P.cult[i] === 65535 ? -1 : P.cult[i];
    else cult.set(P.cult);
    const liege = new Int32Array(Math.max(1024, P.n * 2)).fill(-1);
    liege.set(P.liege);
    return { holder: P.holder.slice(), liege, cult, mood: Int32Array.from(P.mood), pop: P.pop.slice(), sick: Int32Array.from(P.sick), n: P.n };
}
/** The bytes a packed check holds. */
export const checkBytes = P => P.holder.byteLength + P.liege.byteLength + P.cult.byteLength + P.mood.byteLength + P.pop.byteLength + P.sick.byteLength;

/** Thins the checks (each { m }, oldest first) as the run goes on: every one in the last `near` months to `head`, one
 *  in `every` before that, and always the first. In place. */
export function thinChecks(checks, head, near, every) {
    let w = 0;
    for (let i = 0; i < checks.length; i++) {
        const c = checks[i];
        if (i === 0 || c.m >= head - near || c.m % every === 0) checks[w++] = c;
    }
    checks.length = w;
}
