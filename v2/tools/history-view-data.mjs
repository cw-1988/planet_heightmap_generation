// The history viewer's world (tuning/history/view.html): a Generate world built headless, its baronies cut, written
// once to builds/history/view-<seed>-<cells>.bin for the page to read. The page then runs the history itself, in a
// worker, and draws it as it goes.
//
//   node v2/tools/history-view-data.mjs [--seed 2] [--cells 160000] [--pack earth-castle]
//
// The file: a uint32 header length, the header (JSON: seed, cells, pack, w, h, n and each array's name, type, offset
// and length), then the arrays, each at a multiple of 8 bytes. Arrays: the baronies (B, baronies.js, and its graph as
// graph.off …) and the picture under them, as wide as the barony grid: kind (0 sea, 1 land, 2 lake, 3 ice) and shade
// (land: the relief lit from the upper left, 0…255; water: its depth, 0 shallow … 255 deep).

import fs from 'node:fs';
import path from 'node:path';
import { generateWorld } from './lib/generate-world.mjs';
import { landOf } from '../js/history/land.js';
import { cutBaronies } from '../js/history/baronies.js';
import { loadPack } from '../js/history/pack.js';

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const seed = Number(arg('seed', 2)), cells = Number(arg('cells', 160000)), packName = arg('pack', 'earth-castle');
const pack = await loadPack(packName, p => fs.promises.readFile(p, 'utf8'));
const fin = await generateWorld({ seed, cells, log: s => console.log(s) });
const L = landOf(fin), B = cutBaronies(L, pack.knobs);
console.log(`${B.n} baronies on a ${L.w} × ${L.h} grid`);

// the picture under the baronies, on their grid
const { w, h } = L, n = w * h, P = fin.raster, pw = P.w, ph = P.h ?? Math.round(P.ocean.length / pw), Hm = P.heightM;
const at = (x, y) => Math.min(ph - 1, Math.max(0, Math.floor((y + 0.5) / h * ph))) * pw + ((Math.floor((x + 0.5) / w * pw) % pw) + pw) % pw;
const kind = new Uint8Array(n), shade = new Uint8Array(n);
const lit = [-1, 1, 1.2], ln = Math.hypot(...lit), EXAG = 12;
for (let y = 0; y < h; y++) {
    const yu = Math.max(0, y - 1), yd = Math.min(h - 1, y + 1), ew = 2 * L.colKm[y] * 1000, ns = (yd - yu) * L.rowKm * 1000;
    for (let x = 0; x < w; x++) {
        const c = y * w + x, p = at(x, y);
        if (P.ocean[p]) { kind[c] = 0; shade[c] = Math.min(255, Math.max(0, Math.round(-Hm[p] / 6000 * 255))); continue; }
        if (P.water?.[p] && !L.land[c]) { kind[c] = 2; shade[c] = 60; continue; }
        kind[c] = L.land[c] ? 1 : 3;   // (land the history can't stand on, past the sea and the lakes: ice)
        const gx = (Hm[at((x + 1) % w, y)] - Hm[at((x + w - 1) % w, y)]) / ew * EXAG;
        const gy = (Hm[at(x, yu)] - Hm[at(x, yd)]) / ns * EXAG;
        const nl = Math.hypot(gx, gy, 1), s = (-gx * lit[0] - gy * lit[1] + lit[2]) / (nl * ln);
        shade[c] = Math.round(255 * Math.max(0, Math.min(1, s)));
    }
}

const arrays = {
    owner: B.owner, seat: B.seat, lat: B.lat, lon: B.lon, castle: B.castle, first: B.first, area: B.area, cells: B.cells, way: B.way, iceAge: B.iceAge, kinds: B.kinds,
    'graph.off': B.graph.off, 'graph.to': B.graph.to, 'graph.days': B.graph.days, 'graph.sea': B.graph.sea, kind, shade,
};
const fields = [];
let off = 0;
for (const [name, a] of Object.entries(arrays)) {
    fields.push({ name, type: a.constructor.name, offset: off, length: a.length });
    off += Math.ceil(a.byteLength / 8) * 8;
}
const head = Buffer.from(JSON.stringify({ seed, cells, pack: packName, w, h, n: B.n, fields }));
const pad = Math.ceil((4 + head.length) / 8) * 8, out = Buffer.alloc(pad + off);
out.writeUInt32LE(head.length, 0); head.copy(out, 4);
for (const f of fields) { const a = arrays[f.name]; Buffer.from(a.buffer, a.byteOffset, a.byteLength).copy(out, pad + f.offset); }
const DIR = path.resolve('builds/history'), file = path.join(DIR, `view-${seed}-${cells}.bin`);
fs.mkdirSync(DIR, { recursive: true });
fs.writeFileSync(file, out);
console.log(`written ${file} (${(out.length / 1e6).toFixed(1)} MB)`);
