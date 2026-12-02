// The history kept in this browser (docs/world-cache.md, "The history"): Generate's Civilization tab keeps its baronies
// and how far its history has run in IndexedDB, so a reload (a live reload above all, docs/live-reload.md) goes on from
// there instead of cutting the land and simulating from the first year again. Asked for by the owner, 2026-11-30: "is it
// possible to also save the progress of the civilization history so that hot reloading doesnt constantly restart it?"
//
// The last two lands' histories are kept: the cut (the baronies, as the worker uses them and as the page draws them) and
// the run, in parts. Its head is the sim's whole state at the last checkpoint (and the people's tally there); each part
// is what a checkpoint added since the one before — the film's months, the slim keyframes, each year's count — so a
// checkpoint writes the state and a few minutes' film, not the whole history again (by 2,800 years it is ~130 MB). Head
// and part go in one transaction, the head counting the parts it stands on. The cut's id is a fingerprint of the land it
// reads (its rivers too), the cutting's code (baronies.js, semi-cells.js and what they load) and the knobs that code
// reads; the run's adds the whole pack (its overrides too), every module the history worker loads and the history seed.
// A change to the sim (a module, a knob only it reads) runs the history again on the kept baronies (owner, 2026-11-30:
// the baronies are tied to the map, which hadn't changed); a change to the land or the cutting cuts again too; a change
// to the page's own code (the card, the drawing) goes on from where it was. Runs on the history's worker.

import { snapshotOf } from './state.js';

const DB = 'orogen-history', STORE = 'kept';
let dbp = null, dbNow = null;   // (dbNow: the database once open, for a checkpoint written at once, keepRunNow)
const open = () => (dbp ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE); };
    req.onsuccess = () => { dbNow = req.result; resolve(req.result); };
    req.onerror = () => reject(req.error);
}));
const done = req => new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
async function tx(mode, fn) {
    const t = (await open()).transaction(STORE, mode), out = await fn(t.objectStore(STORE));
    await new Promise((resolve, reject) => { t.oncomplete = resolve; t.onerror = t.onabort = () => reject(t.error); });
    return out;
}

/** A 53-bit hash of a string (cyrb53), as 14 hex digits. */
function hash53(s) {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
}

/** The land's fingerprint: every array and number on it (the rivers' segments among them), in name order. */
function landPrint(L) {
    let h1 = 0x811c9dc5, h2 = 0x9e3779b9;
    const nums = [];
    for (const k of Object.keys(L).sort()) {
        const a = L[k];
        if (typeof a === 'number' || typeof a === 'string') { nums.push(`${k}=${a}`); continue; }
        if (!ArrayBuffer.isView(a)) continue;
        const u = a.byteOffset % 4 === 0 && a.byteLength % 4 === 0 ? new Uint32Array(a.buffer, a.byteOffset, a.byteLength / 4) : new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
        nums.push(`${k}:${a.length}`);
        for (let i = 0; i < u.length; i++) { h1 = Math.imul(h1 ^ u[i], 0x01000193); h2 = Math.imul(h2 ^ u[i], 0x85ebca6b) ^ (h2 >>> 13); }
    }
    return `${(h1 >>> 0).toString(16)}${(h2 >>> 0).toString(16)}|${hash53(nums.join(','))}`;
}

// (the code's fingerprint: every module reachable from the history worker by the relative paths quoted in them, as
// save/world-cache.js codePrint walks them. Its own walk: importing that module would pull Evolution's history and
// finish, whose entry files it names, into this fingerprint.)
const PATH = /['"`](\.{1,2}\/[^'"`\s]+?\.(?:m?js|json))['"`]/g;
const codeLines = text => text.split('\n').filter(l => !/^\s*(\/\/|\/\*|\*)/.test(l)).join('\n');
async function codeTexts(...entries) {
    const texts = new Map();
    let wave = entries.map(e => new URL(e, import.meta.url).href);
    while (wave.length) {
        const next = [];
        await Promise.all(wave.map(async u => {
            if (texts.has(u)) return;
            texts.set(u, '');
            const r = await fetch(u, { cache: 'no-cache' }), text = r.ok ? await r.text() : `missing ${r.status}`;
            texts.set(u, text);
            if (!u.endsWith('.json')) for (const m of codeLines(text).matchAll(PATH)) { const v = new URL(m[1], u).href; if (!texts.has(v)) next.push(v); }
        }));
        wave = next;
    }
    return texts;
}
const printOf = texts => hash53([...texts.keys()].sort().map(u => `${u}\n${texts.get(u)}`).join('\n'));

let code = null;
const prints = async () => {
    const [cutting, all] = await Promise.all([codeTexts('./baronies.js', './semi-cells.js'), codeTexts('./history-worker.js')]);
    // (the knobs the cutting reads: K.<NAME> in baronies.js, whose K is the pack's knobs)
    const text = codeLines(cutting.get(new URL('./baronies.js', import.meta.url).href));
    const knobs = [...new Set([...text.matchAll(/\bK\.([A-Z][A-Z0-9_]*)/g)].map(m => m[1]))].sort();
    return { cut: printOf(cutting), knobs, all: printOf(all) };
};
/** The history's ids: the cut's (the land, the cutting's code and the knobs it reads) and the run's (the cut's, the
 *  whole pack, all the history's code and the seed). */
export async function historyId(L, pack, seed) {
    const P = await (code ??= prints());
    const cut = `${landPrint(L)}|${hash53(JSON.stringify(P.knobs.map(k => [k, pack.knobs[k]])))}|${P.cut}`;
    return { cut, run: `${cut}|${hash53(JSON.stringify(pack))}|${P.all}|${seed}` };
}

// (the records: `cut|<cut id>`, `run|<cut id>` — one run a land, the last seed's — with its id alone in `runid|<cut id>`,
// its parts `part|<cut id>|00000` … and its state's fields `snap|<cut id>|<path>`, and `order`, the cut ids newest first)
const KEEP = 2;
const partKey = (cut, i) => `part|${cut}|${String(i).padStart(6, '0')}`;
const parts = (cut, from = 0) => IDBKeyRange.bound(partKey(cut, from), partKey(cut, 999999));
// (a checkpoint's state kept field by field, keepRunNow: `snap|<cut id>|<path>`)
const snapKey = (cut, path) => `snap|${cut}|${path}`;
const snapRange = cut => IDBKeyRange.bound(`snap|${cut}|`, `snap|${cut}|\uffff`);
const why = err => `${err?.name ?? 'Error'}: ${err?.message ?? err}`;
const join = (list, f) => {
    const out = new Int32Array(list.reduce((n, p) => n + p[f].length, 0));
    let at = 0;
    for (const p of list) { out.set(p[f], at); at += p[f].length; }
    return out;
};

/** The kept history for `id`: { cut (null: not kept), run (null: none kept, or another seed's) }: run is { snap, dead,
 *  tally, film: { off, data }, keys, years, parts }; null when neither is kept. Never throws. */
export async function findHistory(id) {
    try {
        // (the kept run's id first, a record of its own (kept since 2026-12-02): the head is read only when it is this
        // run's. A head written before held the whole state, hundreds of MB late in a long run, and was read on every
        // load only to find its id did not match; owner, 2026-12-02: the world "gets stuck … and freezes my entire pc")
        const [cut, rid] = await tx('readonly', s => Promise.all([done(s.get(`cut|${id.cut}`)), done(s.get(`runid|${id.cut}`))]));
        const head = rid === undefined || rid === id.run ? await tx('readonly', s => done(s.get(`run|${id.cut}`))) : null;
        // (a run kept for another seed, pack or code can never go on: let go of it here, rather than read again each load
        // until the new run's first checkpoint replaces it)
        if ((rid !== undefined && rid !== id.run) || (head && head.id !== id.run)) await dropRun(id);
        let run = null;
        if (head && head.id === id.run) {
            // (part by part, each part's keyframes let go as it is read but the very first, all the page reads: a run kept
            // before 2026-12-02 holds one every KEY_SECONDS, many GB on a big world, and getAll held them all at once)
            // (a head that says the film's size (filmN, kept since 2026-12-02) has its film copied into arrays made once,
            // each part let go as it is read: joined at the end, every part and the whole film were held at once;
            // memory.md, step 9)
            const N = head.filmN, film = N ? { off: new Int32Array(N.off), data: new Int32Array(N.data), o: 0, d: 0, bad: false } : null;
            const list = await tx('readonly', s => new Promise((res, rej) => {
                const out = [], q = s.openCursor(parts(id.cut));
                q.onsuccess = () => {
                    const c = q.result;
                    if (!c || out.length >= head.parts) { res(out); return; }
                    const p = c.value;
                    if (film && !film.bad) {
                        if (film.o + p.off.length > N.off || film.d + p.data.length > N.data) film.bad = true;
                        else { film.off.set(p.off, film.o); film.o += p.off.length; film.data.set(p.data, film.d); film.d += p.data.length; }
                    }
                    out.push({ off: film ? null : p.off, data: film ? null : p.data, years: p.years, keys: out.length === 0 ? (p.keys ?? []).slice(0, 1) : [] });
                    c.continue();
                };
                q.onerror = () => rej(q.error);
            }));
            // (a head kept by keepRunNow has its state in records of its own, a field each)
            let snap = head.snap ?? null;
            if (head.snapFields) {
                const [keys, vals] = await tx('readonly', s => Promise.all([done(s.getAllKeys(snapRange(id.cut))), done(s.getAll(snapRange(id.cut)))]));
                const pre = snapKey(id.cut, ''), arrays = {};
                keys.forEach((k, i) => { arrays[String(k).slice(pre.length)] = vals[i]; });
                snap = head.snapFields.every(f => f in arrays) ? snapshotOf(head.snapAt, Object.fromEntries(head.snapFields.map(f => [f, arrays[f]]))) : null;
            }
            const whole = film ? (!film.bad && film.o === N.off && film.d === N.data ? { off: film.off, data: film.data } : null) : null;
            if (snap && list.length === head.parts && (whole || !film)) run = { ...head, snap, film: whole ?? { off: join(list, 'off'), data: join(list, 'data') }, keys: list.flatMap(p => p.keys), years: list.flatMap(p => p.years) };
        }
        return cut || run ? { cut: cut ?? null, run } : null;
    } catch (err) { console.warn(`[history cache] could not look the history up (${why(err)})`); return null; }
}

/** Keep the cut: { B (the worker's), view (the page's 'baronies' message) }; the cuts past the newest KEEP go, their
 *  runs with them. */
export function keepCut(id, B, view) {
    return tx('readwrite', async s => {
        const order = [id.cut, ...((await done(s.get('order'))) ?? []).filter(x => x !== id.cut)];
        for (const x of order.slice(KEEP)) { s.delete(`cut|${x}`); s.delete(`run|${x}`); s.delete(`runid|${x}`); s.delete(parts(x)); s.delete(snapRange(x)); }
        s.put(order.slice(0, KEEP), 'order');
        s.put({ id: id.cut, B, view, savedAt: Date.now() }, `cut|${id.cut}`);
    }).catch(err => console.warn(`[history cache] could not keep the baronies (${why(err)})`));
}

/** Keep the run at a checkpoint: its head { snap (state.js snapshot), dead, tally } and its part i, what it added since
 *  part i − 1 { off, data (the film's), keys, years }; part 0 starts the land's run afresh, the last one's parts going.
 *  Resolves true once kept, false if not (the next checkpoint tries part i again). */
export function keepRun(id, head, part, i) {
    return tx('readwrite', s => {
        if (i === 0) s.delete(parts(id.cut, 1));
        s.put(part, partKey(id.cut, i));
        s.put({ id: id.run, ...head, parts: i + 1, savedAt: Date.now() }, `run|${id.cut}`);
        s.put(id.run, `runid|${id.cut}`);
    }).then(() => true, err => { console.warn(`[history cache] could not keep the history (${why(err)})`); return false; });
}

/** The same as keepRun, written at once, field by field (memory.md, step 9): the state's arrays (state.js snapshotParts
 *  P) are copied into a few arrays reused, one of each kind and length, each kept as soon as it is copied (IndexedDB
 *  takes its own copy as it is put), instead of a copy of the whole state taken first; the head says which fields it
 *  stands on. Written before this returns, so the state may go on at once. A promise of true once kept (false if not),
 *  or null when the database is not open yet (then keepRun with a snapshot). */
export function keepRunNow(id, P, head, part, i) {
    if (!dbNow) return null;
    let t;
    try { t = dbNow.transaction(STORE, 'readwrite'); } catch { return null; }
    const out = new Promise(resolve => {
        t.oncomplete = () => resolve(true);
        t.onerror = t.onabort = () => { console.warn(`[history cache] could not keep the history (${why(t.error)})`); resolve(false); };
    });
    try {
        const s = t.objectStore(STORE), reuse = new Map();
        if (i === 0) s.delete(parts(id.cut, 1));
        s.put(part, partKey(id.cut, i));
        for (const [path, a, n] of P.parts) {
            const k = `${a.constructor.name}:${n}`;
            let c = reuse.get(k);
            if (!c) reuse.set(k, c = new a.constructor(n));
            c.set(a.subarray(0, n));
            s.put(c, snapKey(id.cut, path));
        }
        s.put({ id: id.run, ...head, snap: null, snapAt: { m: P.m, Rn: P.Rn }, snapFields: P.parts.map(p => p[0]), parts: i + 1, savedAt: Date.now() }, `run|${id.cut}`);
        s.put(id.run, `runid|${id.cut}`);
    } catch (err) { console.warn(`[history cache] could not keep the history (${why(err)})`); try { t.abort(); } catch { /* (already ended) */ } }
    return out;
}

/** Forget the land's run (Run again), its cut still kept. */
export function dropRun(id) {
    return tx('readwrite', s => { s.delete(`run|${id.cut}`); s.delete(`runid|${id.cut}`); s.delete(parts(id.cut)); s.delete(snapRange(id.cut)); })
        .catch(err => console.warn(`[history cache] could not forget the history (${why(err)})`));
}
