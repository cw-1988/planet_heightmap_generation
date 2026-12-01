// Generate's world cache off the page (world-keep.js; docs/world-cache.md, "Generate"): a kept world is a ZIP of parts
// (the ground, the finished layers' core, and their big layers each an entry of its own), and several of these workers
// pack or read its parts at once, each a part at a time — the deflate, the inflate and the CRC are seconds for a large
// world on one thread, and run side by side here while the page stays free.
//   · pack: the page sends a part's JSON and, asked for more, its bytes a slice at a time (a copy of each, handed over),
//     so the world is never copied whole; the part's entries come back deflated ({data, crc, size, method} each), and the
//     page puts them in the ZIP and keeps it.
//   · read: a part of a kept ZIP (the Blob from IndexedDB: only that entry of it is read), its arrays made here, filled as
//     they are inflated and handed to the page whole (not copied); how far along as it goes.

import { ZipWriter, ZipReader } from '../v2/js/save/zip-io.js';
import { allocArrays, arrayFiller } from '../v2/js/save/tree-codec.js';

let answer = null;

/** The page's next slice of the part's bytes: {pieces, done}. */
const more = id => new Promise(resolve => { answer = resolve; postMessage({ type: 'more', id }); });

async function pack({ id, name, json, bin }) {
    try {
        const entries = [{ name: `${name}.json`, ...(await ZipWriter.pack([new TextEncoder().encode(json)])) }];
        if (bin) entries.push({ name: `${name}.bin`, ...(await ZipWriter.pack((async function* () {
            for (;;) {
                const m = await more(id);
                yield* m.pieces;
                if (m.done) return;
            }
        })())) });
        postMessage({ type: 'packed', id, entries });
    } catch (err) {
        postMessage({ type: 'failed', id, error: String(err?.message ?? err) });
    }
}

const SAY_BYTES = 4 << 20;                             // (how far along, told every few MB)
async function read({ id, blob, name }) {
    try {
        const zip = await ZipReader.open(blob), json = await zip.json(`${name}.json`), arrays = allocArrays(json.a);
        if (json.a.length) {
            const fill = arrayFiller(json.a, arrays);
            let told = 0, n = 0;
            for await (const p of zip.pieces(`${name}.bin`)) {
                fill.push(p); n += p.length;
                if (n - told >= SAY_BYTES) { postMessage({ type: 'bytes', id, n: n - told }); told = n; }
            }
            fill.done();
            if (n > told) postMessage({ type: 'bytes', id, n: n - told });
        }
        postMessage({ type: 'read', id, json, arrays }, arrays.map(a => a.buffer));
    } catch (err) {
        postMessage({ type: 'failed', id, error: String(err?.message ?? err) });
    }
}

self.onmessage = ({ data: m }) => {
    if (m.type === 'pack') pack(m);
    else if (m.type === 'read') read(m);
    else if (m.type === 'pieces') { const a = answer; answer = null; a?.(m); }
};
