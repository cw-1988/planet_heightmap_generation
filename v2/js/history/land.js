// The land the history stands on, read off the finished world (never changed by it): the world's own grid (Empire's
// metrics, the farming picture reduced to at most 2048 wide), and on it each cell's people at two levels of farming:
// castle-era potential (every technique on: the barony cut, population.md) and the first techniques' (rain-fed fields
// and herds: Phase 1's growth cap). Counted as the removed States view counted them: the Food tab's people a km² × the area.

import { metrics } from '../evolution/empire-view.js';
import { peopleGrid, lifeGrid, farmOptions } from '../evolution/farming-view.js';
import { Lifestyle } from '../farming/living.js';
import { KOPPEN_CLASSES } from '../climate/koppen.js';
import { sin } from './math.js';

const R = 6371, D = Math.PI / 180;
const CASTLE = { flood: true, canal: true, terrace: true, raised: true, classes: false, watered: false, only: 0, life: 0 };
const FIRST = { ...CASTLE, flood: false, canal: false, terrace: false, raised: false };
export const WAY = { NONE: 0, FARM: 1, HERD: 2, GATHER: 3 };   // (living.js's Lifestyle numbering)
/** Each Köppen class's kind of land (techs.js LANDS: the first eight; 255 none). The humid continental climates with
 *  warm summers (Dfa, Dfb, Dwa, Dwb, Dsa, Dsb) are temperate forest, the cold-summer ones boreal; BSh is steppe too. */
const KIND_OF = { A: { f: 0, m: 0, w: 1, s: 1 }, B: { W: 2, S: 3 }, C: { s: 4, f: 5, w: 5 } };
export const CLIMATE_KIND = Uint8Array.from(KOPPEN_CLASSES, ({ code: k }) => {
    if (k[0] === 'A') return KIND_OF.A[k[1]] ?? 255;
    if (k[0] === 'B') return KIND_OF.B[k[1]];
    if (k[0] === 'C') return KIND_OF.C[k[1]];
    if (k[0] === 'D') return k[2] === 'a' || k[2] === 'b' ? 5 : 6;
    if (k === 'ET') return 7;
    return 255;
});

/** People a cell of the farming picture holds with `opts`, summed onto the grid w × h (b farming pixels a side), and each
 *  grid cell's way of life (the one feeding the most). */
function peopleOn(fin, opts, w, h, b) {
    const kept = { ...farmOptions };
    Object.assign(farmOptions, opts);
    try {
        const F = fin.raster.farming, dens = peopleGrid(fin), life = lifeGrid(fin), n = w * h;
        const cap = new Float64Array(n), by = new Float64Array(4 * n), dl = 2 * Math.PI / F.w, dt = Math.PI / F.h;
        for (let y = 0; y < F.h; y++) {
            const top = Math.PI / 2 - y * dt, area = R * R * dl * (sin(top) - sin(top - dt)), gy = Math.floor(y / b) * w;
            for (let x = 0, i = y * F.w; x < F.w; x++, i++) {
                if (!(dens[i] > 0)) continue;
                const c = gy + Math.floor(x / b), p = dens[i] * area;
                cap[c] += p; by[4 * c + life[i]] += p;
            }
        }
        const way = new Uint8Array(n);
        for (let c = 0; c < n; c++) {
            let best = 0;
            for (let k = 1; k < 4; k++) if (by[4 * c + k] > by[4 * c + best]) best = k;
            way[c] = cap[c] > 0 ? best : 0;
        }
        return { cap, way };
    } finally { Object.assign(farmOptions, kept); }
}

/** The land: { w, h, n, land, sea, lake, seabed (a sea cell's floor, m, negative; null if not read), flow, flood (1: a river
 *  with a flood season), alt, rise, lat, lon, area, rowKm, colKm(y), castle, first, way, climate (CLIMATE_KIND) }. */
export function landOf(fin) {
    const M = metrics(fin), { w, h } = M, n = w * h, F = fin.raster.farming, b = F.w / w;
    const castle = peopleOn(fin, CASTLE, w, h, b), first = peopleOn(fin, FIRST, w, h, b);
    const lat = new Float64Array(h), area = new Float64Array(h), colKm = new Float64Array(h);
    for (let y = 0; y < h; y++) {
        lat[y] = 90 - (y + 0.5) / h * 180;
        const top = Math.PI / 2 - y * Math.PI / h;
        area[y] = R * R * (2 * Math.PI / w) * (sin(top) - sin(top - Math.PI / h));
        colKm[y] = 2 * Math.PI * R / w * Math.max(0.02, sin(Math.PI / 2 - lat[y] * D));
    }
    const lon = new Float64Array(w);
    for (let x = 0; x < w; x++) lon[x] = (x + 0.5) / w * 360 - 180;
    // land the history can stand on: the Food tab's land (no sea, no lake, no ice)
    const land = new Uint8Array(n), sea = new Uint8Array(n), lake = new Uint8Array(n);
    for (let c = 0; c < n; c++) {
        if (M.sea[c] === 0 && !M.land[c]) sea[c] = 1;
        else if (M.lake[c]) lake[c] = 1;
        else if (M.land[c]) land[c] = 1;
    }
    // each cell's climate, the kind of land most of its farming pixels' Köppen class gives (CLIMATE_KIND; 255 none)
    const K = fin.climate.raster.koppen, votes = new Uint32Array(8 * n), climate = new Uint8Array(n).fill(255);
    for (let y = 0; y < F.h; y++) for (let x = 0, i = y * F.w, gy = Math.floor(y / b) * w; x < F.w; x++, i++) {
        const k = CLIMATE_KIND[K[i]];
        if (k < 8) votes[8 * (gy + Math.floor(x / b)) + k]++;
    }
    for (let c = 0; c < n; c++) {
        let best = -1, most = 0;
        for (let k = 0; k < 8; k++) if (votes[8 * c + k] > most) { most = votes[8 * c + k]; best = k; }
        if (best >= 0) climate[c] = best;
    }
    return { w, h, n, land, sea, lake, seabed: M.seabed ?? null, flow: M.flow, flood: M.flood, alt: M.alt, rise: M.rise, slope: M.slope, wet: M.wet, lat, lon, area, colKm, rowKm: Math.PI * R / h,
        castle: castle.cap, first: first.cap, way: castle.way, firstWay: first.way, climate };
}
export { Lifestyle };
