// Generate's world cache (docs/world-cache.md, "Generate"): the finished world kept in this browser's IndexedDB, so a
// reload, or the same planet code opened again, shows it in a second or two instead of building the ground and running the
// finish again. A world is found by its planet code (every slider, the edits and the paint), the fast mode and whether
// this is a phone (the finish's picture is narrower there); it is used only while the code that made it is the same — a
// fingerprint of every module the planet worker and the finish load. A world kept by other code is built again, and
// the new one takes its place. Its own database, apart from Evolution's: one page's worlds never push out the other's.
// ?cache=0 turns it off.

import { keptStore, codePrint, OFF } from '../v2/js/save/world-cache.js';
import { ZipReader, ZipWriter } from '../v2/js/save/zip-io.js';
import { encodeTree, decodeTree, binPieces } from '../v2/js/save/tree-codec.js';
import { pageFast } from '../v2/js/finish/fast-mode.js';

const KEEP = 3;
const ENTRIES = ['./planet-worker.js', './finish-landing.js', '../v2/js/finish/finish-worker.js', '../v2/js/evolution/finish-view.js',
    '../v2/js/evolution/detail-view.js'];             // (the zoomed-in tiles too: kept with the world, drawn by today's code)
const usable = () => !OFF && typeof indexedDB !== 'undefined';
let store = null, print = null;
const worlds = () => (store ??= keptStore('orogen-generate-worlds', KEEP));
const codeNow = () => (print ??= codePrint(ENTRIES, import.meta.url).then(p => {
    console.info(`[world cache] Generate's code fingerprint ${p.print} (${p.files} files)`);
    return p.print;
}));

// ── a kept world's parts: the ground ('world'), the finished layers' core ('fin'), and their big layers each an entry
// of its own (~100 MB or less unpacked at 910k cells), so several workers pack and read them side by side, a part each
// (the owner, 2026-12-01: "can we also speed up the saving/reading from the browser?"). The food's layers ('farming',
// ~140 MB at a 4096 picture) are read only when something asks for them (readLater: the Food views, the History, an
// export), and are not in memory until then. Every other part is needed at once: the globe's rivers are drawn from the
// valley lines, the Satellite's colours from the climate's picture, the rocks and the drivers, the shores from the
// drivers. A world kept as two parts (before) opens as it was. In the order they are put back: a part inside another
// after it. ──
const PARTS = [
    ['climate', ['climate', 'raster']],
    ['sat', ['climate', 'raster', 'sat']],
    ['lines', ['rivers', '_valleyLines']],
    ['drivers', ['raster', 'drivers']],
    ['geology', ['raster', 'geology']],
    ['farming', ['raster', 'farming']],
];
const LATER = new Set(['farming']);
const pathOf = name => PARTS.find(p => p[0] === name)[1];
/** `o` without what is at `path` (copied along it, `o` itself untouched), and that: [rest, value]. */
function without(o, path) {
    const [k, ...p] = path;
    if (!o || typeof o !== 'object' || !(k in o) || o[k] === undefined) return [o, undefined];
    if (!p.length) { const { [k]: v, ...r } = o; return [r, v]; }
    const [sub, v] = without(o[k], p);
    return v === undefined ? [o, undefined] : [{ ...o, [k]: sub }, v];
}
/** `v` put at `path` in `o` (a Map onto one there already: its entries added — the valley lines traced meanwhile kept). */
function put(o, path, v) {
    const last = path[path.length - 1];
    for (const k of path.slice(0, -1)) o = (o[k] ??= {});
    if (v instanceof Map && o[last] instanceof Map) { for (const [k, x] of v) if (!o[last].has(k)) o[last].set(k, x); }
    else o[last] = v;
}

/** How many workers pack or read a world's parts at once. */
const CREW = Math.max(2, Math.min(4, (globalThis.navigator?.hardwareConcurrency || 4) - 1));
/** `tasks` (each `worker => promise`) run on up to CREW workers, a task at a time each; the workers ended after. */
async function onWorkers(tasks) {
    const queue = [...tasks], workers = [];
    try {
        await Promise.all(Array.from({ length: Math.min(CREW, queue.length) }, async () => {
            const w = new Worker(new URL('./world-keep-worker.js', import.meta.url), { type: 'module' });
            workers.push(w);
            while (queue.length) await queue.shift()(w);
        }));
    } finally { for (const w of workers) w.terminate(); }
}
/** A message to worker `w`, and its answers to `on` until `on` says that one is the last (true): a promise of it. */
const talk = (w, msg, on) => new Promise((resolve, reject) => {
    w.onmessage = ({ data: m }) => { if (m.type === 'failed') reject(new Error(m.error)); else if (on(m)) resolve(m); };
    w.onerror = e => { e.preventDefault?.(); reject(new Error(e.message || "the world cache's worker failed")); };
    w.postMessage(msg);
});
/** Part `name` of a kept ZIP read by worker `w`: its tree. `onBytes(n)`: n more of its bytes unpacked. */
const readPart = (w, blob, name, onBytes = () => {}) =>
    talk(w, { type: 'read', id: 0, blob, name }, m => { if (m.type === 'bytes') { onBytes(m.n); return false; } return m.type === 'read'; })
        .then(m => decodeTree(m.json, m.arrays));

/** A kept world's parts still to read, and its ZIP (readLater), by its finished layers. */
const laters = new WeakMap();

/** A world's key: its planet code, the fast mode, and a phone's narrower picture. */
export const worldKey = (code, touch) => `${code}|${pageFast()}|${touch ? 'touch' : ''}`;

/** The kept world under `key`, made by today's code: {world, fin, climateKey} (as keepWorld was given them, but for the
 *  parts read later: readLater), or null. `onShare`: told how much of it is read (0 … 1) as it is read, once one is found. */
export async function findWorld(key, onShare = null) {
    if (!usable()) return null;
    try {
        const [code, rec] = await Promise.all([codeNow(), worlds().get(key)]);
        if (!rec) return null;
        if (rec.code !== code) { console.info(`[world cache] ${key.slice(0, 24)}…: kept by other code (${rec.code}), built again`); return null; }
        const t0 = performance.now(), zip = await ZipReader.open(rec.blob);
        const names = [...zip.entries.keys()].filter(n => n.endsWith('.json')).map(n => n.slice(0, -5));
        const size = name => zip.entries.get(`${name}.bin`)?.size ?? 0;
        // (the biggest first, so the crew ends together)
        const now = names.filter(n => !LATER.has(n)).sort((a, b) => size(b) - size(a)), later = names.filter(n => LATER.has(n));
        // (how far along: the bytes unpacked of the parts read now)
        const total = now.reduce((n, name) => n + size(name), 0) || 1, got = {};
        let read = 0, said = -1;
        onShare?.(0);
        const bytes = n => { read += n; const pc = Math.floor(100 * read / total); if (pc !== said) { said = pc; onShare?.(read / total); } };
        await onWorkers(now.map(name => w => readPart(w, rec.blob, name, bytes).then(t => { got[name] = t; })));
        const { fin, climateKey } = got.fin;
        for (const [name, path] of PARTS) if (got[name]) put(fin, path, got[name].part);
        if (later.length) laters.set(fin, { blob: rec.blob, names: new Set(later), reading: new Map() });
        console.info(`[world cache] opened a kept world (${(rec.bytes / 1e6).toFixed(1)} MB, kept ${new Date(rec.savedAt).toLocaleString()}; ${now.length} parts by ${Math.min(CREW, now.length)} workers${later.length ? `, its ${later.join(', ')} read when asked for` : ''}) in ${((performance.now() - t0) / 1000).toFixed(2)} s`);
        return { world: got.world, fin, climateKey };
    } catch (err) { console.warn('[world cache] could not open a kept world: it is built instead', err); return null; }
}

/** Part `name` of the kept world `fin` (opened by findWorld) read into it, once: a promise, or null when it has none
 *  still to read. On failure it stays unread (asked again, it is read again). */
export function readLater(fin, name) {
    const l = fin && laters.get(fin);
    if (!l?.names.has(name)) return null;
    if (!l.reading.has(name)) {
        const t0 = performance.now();
        l.reading.set(name, onWorkers([w => readPart(w, l.blob, name).then(t => {
            put(fin, pathOf(name), t.part); l.names.delete(name);
            console.info(`[world cache] read this world's ${name} in ${((performance.now() - t0) / 1000).toFixed(2)} s`);
        })]).finally(() => l.reading.delete(name)));
    }
    return l.reading.get(name);
}
/** Every part of the kept world `fin` still to read, read: a promise. */
export const readAllLater = fin => Promise.all([...(laters.get(fin)?.names ?? [])].map(name => readLater(fin, name)));
/** Whether the kept world `fin` has part `name` still to read. */
export const unread = (fin, name) => !!(fin && laters.get(fin)?.names.has(name));

const SLICE = 8 << 20;                                 // (bytes handed to a packing worker at a time)
let saving = Promise.resolve();

/**
 * Keep a finished world under `key`: `world` its ground (plain data, typed arrays), `fin` its finished layers. Encoded
 * here (cheap: the arrays are referenced, not copied), its parts deflated by workers side by side, then put together and
 * stored; one world at a time.
 */
export function keepWorld(key, world, fin, climateKey) {
    if (!usable() || typeof Worker === 'undefined') return Promise.resolve(false);
    return (saving = saving.then(async () => {
        try {
            const t0 = performance.now();
            // (a world opened from here with parts still unread: read first, so it is kept whole)
            await readAllLater(fin);
            // (the finished layers without the screen's own caches: drawn again from them when they are wanted)
            const { paths, segments, grids, ...layers } = fin;
            const trees = { world: encodeTree(world) };
            let rest = layers;
            for (const [name, path] of [...PARTS].reverse()) {
                const [r, v] = without(rest, path);
                if (v !== undefined) { rest = r; trees[name] = encodeTree({ part: v }); }
            }
            trees.fin = encodeTree({ fin: rest, climateKey });
            const code = await codeNow(), packed = {};
            // (the biggest first, so the crew ends together)
            const order = Object.keys(trees).sort((a, b) => trees[b].byteLength - trees[a].byteLength);
            await onWorkers(order.map(name => w => {
                const t = trees[name], it = binPieces(t);
                return talk(w, { type: 'pack', id: 0, name, json: t.json, bin: t.byteLength > 0 }, m => {
                    if (m.type === 'packed') { packed[name] = m.entries; return true; }
                    if (m.type !== 'more') return false;
                    // (a copy of each piece, its buffer handed over: the page's arrays stay its own, never copied whole)
                    const pieces = [];
                    let n = 0, done = false;
                    while (n < SLICE) {
                        const r = it.next();
                        if (r.done) { done = true; break; }
                        pieces.push(r.value.slice()); n += r.value.length;
                    }
                    w.postMessage({ type: 'pieces', pieces, done }, pieces.map(p => p.buffer));
                    return false;
                });
            }));
            // (the ground and the core first, as before)
            const zip = new ZipWriter();
            for (const name of ['world', 'fin', ...PARTS.map(p => p[0])]) for (const e of packed[name] ?? []) zip.addPacked(e.name, e);
            const blob = zip.finish(), now = Date.now();
            await worlds().put({ key, code, bytes: blob.size, savedAt: now, usedAt: now, blob });
            console.info(`[world cache] kept this world (${(blob.size / 1e6).toFixed(1)} MB, ${order.length} parts) in ${((performance.now() - t0) / 1000).toFixed(1)} s, packed by ${Math.min(CREW, order.length)} workers`);
            return true;
        } catch (err) { console.warn('[world cache] could not keep this world', err); return false; }
    }));
}

// ── the Satellite view's styled colours of a kept world (v2/js/evolution/sat-style.js: ~4.5 s of work, ~9 s on the page
// while it turns), kept beside it once drawn, so opening it again shows its Satellite view in about a second (the owner,
// 2026-12-01: "is it possible to get some speedups while loading those saved maps?"). A season a record (~25 MB at a
// 4096 picture, as a Blob: marking it used doesn't write it again), the newest PICS_KEEP; found only while the world's
// code and the styling's are both as they were. ──
const PICS_KEEP = 2 * KEEP, PIC_SEASONS = ['year', 'jan', 'jul'];
let picStore = null, picPrint = null;
const pictures = () => (picStore ??= keptStore('orogen-generate-pictures', PICS_KEEP));
const picCodeNow = () => (picPrint ??= Promise.all([codeNow(), codePrint(['../v2/js/evolution/sat-style.js'], import.meta.url)]).then(([w, p]) => `${w}|${p.print}`));

/** The kept world `key`'s styled Satellite colours: {season: Uint8Array} (empty where none are kept). */
export async function findPictures(key) {
    if (!usable()) return {};
    try {
        const code = await picCodeNow(), out = {};
        await Promise.all(PIC_SEASONS.map(async season => {
            const rec = await pictures().get(`${key}|${season}`);
            if (rec?.code === code) out[season] = new Uint8Array(await rec.blob.arrayBuffer());
        }));
        return out;
    } catch (err) { console.warn('[world cache] could not read the kept Satellite colours', err); return {}; }
}

/** Keep the world `key`'s styled Satellite colours for `season` (sat-style.js's bytes). */
export async function keepPicture(key, season, bytes) {
    if (!usable()) return;
    try {
        const code = await picCodeNow();
        await pictures().put({ key: `${key}|${season}`, code, blob: new Blob([bytes]), bytes: bytes.length, usedAt: Date.now(), savedAt: Date.now() });
        console.info(`[world cache] kept this world's ${season} Satellite colours (${(bytes.length / 1e6).toFixed(1)} MB)`);
    } catch (err) { console.warn('[world cache] could not keep the Satellite colours', err); }
}
