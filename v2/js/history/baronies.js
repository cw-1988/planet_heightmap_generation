// The barony cut (population.md, "Baronies: sized by people"), once before the run and fixed for it: seeds on the best
// land first, each grown by travel time until it holds BARONY_PEOPLE at castle-era potential, no narrower than
// BARONY_MIN_DAYS and no wider than BARONY_MAX_DAYS. Every river the map draws (from LOOK.riverQ) cuts the land
// into its two sides: no barony grows over it, so a river is a border, each bank another barony's, save where a bank
// no barony on its own side reaches within BARONY_MAX_DAYS goes to the one across (no held land is left bare). Crests carry
// the States regions' tolls too (states-view.js regionLay: REG_Q, REG_RIVER_KM, CREST_KM), so borders run along them. Land below WILD_DENSITY is wilderness: passable, never held. Then the travel graph between baronies, in
// days: over land at CART_KM a day, and over open water up to SEA_HOP_KM at SEA_KM a day. Lakes block (crossing them
// needs the Dugout canoe, a later phase). Everything is in km, days and people, so the cut is the same at every Detail.
//
// Not yet (Phase 1): the States regions' warp of the borders, and a closer watershed cut (owner's reminder, 2026-11-26).

import { Heap } from './heap.js';
import { ln } from './math.js';
import { LOOK } from '../view/look-config.js';

const REG_Q = [150, 3000], REG_RIVER_KM = 900, REG_RIVER_LEAST = 0.4, CREST_KM = 1200, CLIMB_KM = 80;   // (states-view.js)
const DIVIDE = { km: 80, rise: [120, 700] };                                                            // (states-view.js)
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Each land cell's cost per km of travel (1: open lowland), as the States view's ground, without its holding terms. */
function travelCost(L) {
    const k = new Float32Array(L.n);
    for (let c = 0; c < L.n; c++) if (L.land[c])
        k[c] = 1 + 3.5 * smooth(6, 40, L.slope[c]) + 2.5 * smooth(1200, 3500, L.alt[c]) + 1.5 * smooth(0.2, 0.5, L.wet[c]);
    return k;
}
/** Each land cell's crest (0…1): standing above the ground DIVIDE.km away on both sides (states-view.js dividesOf). */
function crestsOf(L) {
    const { w, h, n, land, alt, rowKm } = L, out = new Float32Array(n), ky = Math.max(1, Math.round(DIVIDE.km / rowKm));
    const A = c => (land[c] ? Math.max(0, alt[c]) : 0);
    for (let y = 0; y < h; y++) {
        const kx = Math.max(1, Math.min(w >> 2, Math.round(DIVIDE.km / L.colKm[y]))), up = Math.max(0, y - ky) * w, dn = Math.min(h - 1, y + ky) * w;
        for (let x = 0; x < w; x++) {
            const c = y * w + x;
            if (!land[c]) continue;
            const a = A(c), xl = (x - kx + w) % w, xr = (x + kx) % w;
            const rise = Math.max(Math.min(a - A(y * w + xl), a - A(y * w + xr)), Math.min(a - A(up + x), a - A(dn + x)),
                Math.min(a - A(up + xl), a - A(dn + xr)), Math.min(a - A(up + xr), a - A(dn + xl)));
            out[c] = smooth(DIVIDE.rise[0], DIVIDE.rise[1], rise);
        }
    }
    return out;
}
/** The cut's toll of coming onto each cell (km of open land): a river from REG_Q[0], a crest. */
function tollsOf(L, cost) {
    const X = new Float32Array(L.n), crest = crestsOf(L), lq = ln(REG_Q[1] / REG_Q[0]);
    for (let c = 0; c < L.n; c++) {
        if (!L.land[c]) continue;
        const k = Math.max(1, cost[c]);
        if (L.flow[c] >= REG_Q[0]) X[c] = REG_RIVER_KM * k * (REG_RIVER_LEAST + (1 - REG_RIVER_LEAST) * smooth(0, 1, ln(L.flow[c] / REG_Q[0]) / lq));
        X[c] = Math.max(X[c], CREST_KM * k * crest[c]);
    }
    return X;
}
/** The eight neighbours of cell c (wrapping east–west), each with its length in km: calls f(d, km). */
function around(L, c, f) {
    const { w, h } = L, y = (c / w) | 0, x = c - y * w, xr = (x + 1) % w, xl = (x + w - 1) % w, ew = L.colKm[y], ns = L.rowKm;
    f(y * w + xr, ew); f(y * w + xl, ew);
    if (y > 0) { const dg = Math.hypot((ew + L.colKm[y - 1]) / 2, ns), u = (y - 1) * w; f(u + x, ns); f(u + xr, dg); f(u + xl, dg); }
    if (y < h - 1) { const dg = Math.hypot((ew + L.colKm[y + 1]) / 2, ns), u = (y + 1) * w; f(u + x, ns); f(u + xr, dg); f(u + xl, dg); }
}

/** The people a cell's riverbank adds at the first techniques: a strip each side of a river (BANK_KM wide at 100 m³/s,
 *  × (q / 100)^0.4 as a valley widens downstream, fading in from BANK_Q to twice it), where the river's water table and
 *  silt water the gardens with no technique at all, so it feeds as the land does watered (its castle-era potential,
 *  which has the river's water led onto it). The strip's share of the cell is its width over the cell's side, so it
 *  is the same land at every grid size. Owner, 2026-11-29: settlers should take the riverbanks first, "because plants
 *  grow there the best" (not flood farming, a later technique). */
function riverside(L, c, K) {
    const q = L.flow[c];
    if (!(q >= K.BANK_Q) || !L.land[c]) return 0;
    const gain = L.castle[c] - L.first[c];
    if (!(gain > 0)) return 0;
    const fade = Math.min(1, (q - K.BANK_Q) / K.BANK_Q), half = K.BANK_KM * (q / 100) ** 0.4;
    const share = Math.min(1, 2 * half / Math.sqrt(L.area[(c / L.w) | 0]));
    return fade * share * gain;
}

/** The baronies: { n, owner (per cell, −1 none), seat, lat, lon, castle, first, way, area, cells } and the graph
 *  { off, to, days, sea } (CSR: barony b's neighbours are to[off[b]] … to[off[b + 1] − 1]). */
export function cutBaronies(L, knobs) {
    const { n, land, castle } = L, K = knobs, CART = K.CART_KM;
    const cost = travelCost(L), X = tollsOf(L, cost);
    const dens = c => castle[c] / L.area[(c / L.w) | 0];
    const holdable = new Uint8Array(n);
    for (let c = 0; c < n; c++) if (land[c] && dens(c) >= K.WILD_DENSITY) holdable[c] = 1;
    // (the rivers cut the land into its two sides: every river the map draws (from LOOK.riverQ, look-config.js) is a wall
    // the baronies grow up to and never over, nor slip across where it runs diagonally between two cells; its own cells
    // join a side after. Owner, 2026-11-29: "cut the rivers into left and right side"; "only align baronies to rivers
    // that are visible")
    const wall = new Uint8Array(n), w = L.w;
    for (let c = 0; c < n; c++) if (land[c] && L.flow[c] >= LOOK.riverQ) wall[c] = 1;
    const shut = (c, d) => {
        if (wall[d]) return true;
        const yc = (c / w) | 0, yd = (d / w) | 0;
        return yc !== yd && d - yd * w !== c - yc * w && wall[yc * w + d - yd * w] && wall[yd * w + c - yc * w];
    };
    // (a step in days: the ground both ends, the climb, and in the cut the toll half on and half off)
    const step = (c, d, km, tolls) => {
        let e = km * 0.5 * (cost[c] + cost[d]);
        if (L.alt[d] > L.alt[c] && L.alt[c] > 0) e += CLIMB_KM * (L.alt[d] - L.alt[c]) / 1000;
        if (tolls) e += 0.5 * Math.abs(X[d] - X[c]);
        return e / CART;
    };
    // 1. seeds, richest first; each grows over unclaimed land until it holds enough
    const order = [];
    for (let c = 0; c < n; c++) if (holdable[c] && !wall[c]) order.push(c);
    order.sort((a, b) => dens(b) - dens(a) || a - b);
    const owner = new Int32Array(n).fill(-1), stamp = new Int32Array(n).fill(-1), key = new Float64Array(n), H = new Heap(1 << 12);
    const seats = [], got = [];
    let tries = 0;
    for (const s of order) {
        if (owner[s] >= 0) continue;
        const t = tries++;
        H.clear(); H.push(0, s); key[s] = 0; stamp[s] = t;
        const cells = [];
        let sum = 0, open = true, blocked = false;
        while (H.n) {
            const k = H.k[0], c = H.pop();
            if (k > key[c]) continue;
            if (k > K.BARONY_MAX_DAYS || (sum >= K.BARONY_PEOPLE && k >= K.BARONY_MIN_DAYS)) { open = false; break; }
            if (holdable[c]) { cells.push(c); sum += castle[c]; }
            around(L, c, (d, km) => {
                if (!land[d] || shut(c, d)) return;
                if (owner[d] >= 0) { blocked = true; return; }
                const e = k + step(c, d, km, true);
                if (stamp[d] !== t || e < key[d]) { stamp[d] = t; key[d] = e; H.push(e, d); }
            });
        }
        // (too poor to stand alone: left for its neighbours, unless it is a whole island of its own)
        if (sum < K.BARONY_PEOPLE / 4 && (open === false || blocked)) continue;
        const b = seats.length;
        for (const c of cells) owner[c] = b;
        seats.push(s); got.push(sum);
    }
    const nb = seats.length;
    // 2. the leftovers to the nearest barony, within BARONY_MAX_DAYS of its land by plain travel time (over wilderness
    // too, never holding it; never over a river; without the crests' tolls, which only steer where borders run, so a
    // strip between a river and a ridge is not left out. Owner, 2026-11-29: the land along the rivers fully used)
    {
        const dist = new Float64Array(n).fill(Infinity), from = Int32Array.from(owner);
        H.clear();
        for (let c = 0; c < n; c++) if (owner[c] >= 0) { dist[c] = 0; H.push(0, c); }
        while (H.n) {
            const k = H.k[0], c = H.pop();
            if (k > dist[c]) continue;
            around(L, c, (d, km) => {
                if (!land[d] || shut(c, d)) return;
                const e = k + step(c, d, km, false);
                if (e < dist[d] && e <= K.BARONY_MAX_DAYS) { dist[d] = e; from[d] = from[c]; H.push(e, d); }
            });
        }
        for (let c = 0; c < n; c++) if (owner[c] < 0 && holdable[c] && from[c] >= 0) owner[c] = from[c];
    }
    // 2b. each river cell to the side that borders it most (its held neighbours off the river; where it has none
    // because it has no land off the river at all, as where two rivers meet, the river cells beside it already given a
    // side). A river cell with only unheld land beside it stays unheld: a river does not carry a barony through the wild
    const joinRivers = () => {
        const count = new Map();
        const join = (c, onWall) => {
            count.clear();
            around(L, c, d => { const o = owner[d]; if (o >= 0 && (onWall || !wall[d])) count.set(o, (count.get(o) ?? 0) + 1); });
            let best = -1, most = 0;
            for (const [o, k] of count) if (k > most || (k === most && o < best)) { best = o; most = k; }
            return best;
        };
        let left = [];
        for (let c = 0; c < n; c++) if (wall[c] && owner[c] < 0) { const o = join(c, false); if (o >= 0) owner[c] = o; else left.push(c); }
        left = left.filter(c => { let inner = true; around(L, c, d => { if (land[d] && !wall[d]) inner = false; }); return inner; });
        while (left.length) {
            const got = left.map(c => join(c, true)), next = [];
            left.forEach((c, i) => { if (got[i] >= 0) owner[c] = got[i]; else next.push(c); });
            if (next.length === left.length) break;
            left = next;
        }
    };
    joinRivers();
    // 2c. what no barony on its own side reaches goes over the river to the nearest barony across, within
    // BARONY_MAX_DAYS of its land: the river is a line, so stepping onto it from its bank is free (the cell is its
    // banks' land, not 20 km of water). Only here does a barony hold both banks; everywhere else the river is a border
    {
        const dist = new Float64Array(n).fill(Infinity), from = Int32Array.from(owner);
        H.clear();
        for (let c = 0; c < n; c++) if (owner[c] >= 0) { dist[c] = 0; H.push(0, c); }
        while (H.n) {
            const k = H.k[0], c = H.pop();
            if (k > dist[c]) continue;
            around(L, c, (d, km) => {
                if (!land[d]) return;
                const e = k + (wall[d] && !wall[c] ? 0 : step(c, d, km, false));
                if (e < dist[d] && e <= K.BARONY_MAX_DAYS) { dist[d] = e; from[d] = from[c]; H.push(e, d); }
            });
        }
        for (let c = 0; c < n; c++) if (owner[c] < 0 && holdable[c] && !wall[c] && from[c] >= 0) owner[c] = from[c];
    }
    joinRivers();
    // 2d. the seats off the banks of rivers with a flood season (L.flood: Regime.FLOOD, the Nile's): the village stands
    // where the flood does not reach, so a seat beside such a river moves to its barony's richest cell beside none (if
    // it has one); the floodplain stays its land, farmed. A steady river keeps its villages on the bank. Owner,
    // 2026-11-29: "not to build villages etc close to rivers that are known to flood"
    if (L.flood) {
        const wet = c => { let f = false; around(L, c, d => { if (wall[d] && L.flood[d]) f = true; }); return f; };
        const moved = new Int32Array(nb).fill(-2);
        for (let b = 0; b < nb; b++) if (wet(seats[b])) moved[b] = -1;
        for (let c = 0; c < n; c++) {
            const b = owner[c];
            if (b < 0 || moved[b] === -2 || wall[c] || !holdable[c] || wet(c)) continue;
            if (moved[b] < 0 || dens(c) > dens(moved[b])) moved[b] = c;
        }
        for (let b = 0; b < nb; b++) if (moved[b] >= 0) seats[b] = moved[b];
    }
    // 3. each barony's sums
    const B = {
        n: nb, owner, seat: Int32Array.from(seats), lat: new Float64Array(nb), lon: new Float64Array(nb), castle: new Float64Array(nb),
        first: new Float64Array(nb), area: new Float64Array(nb), cells: new Int32Array(nb), way: new Uint8Array(nb),
    };
    const byWay = new Float64Array(4 * nb), seen = [];
    for (let c = 0; c < n; c++) {
        const b = owner[c];
        if (b < 0) continue;
        B.castle[b] += castle[c]; B.first[b] += L.first[c]; B.area[b] += L.area[(c / L.w) | 0]; B.cells[b]++;
        byWay[4 * b + L.firstWay[c]] += L.first[c] + 1e-9 * castle[c];
        // (the riverbank, cut into its two sides: the river's own barony takes its bank, and the far bank goes to the
        // baronies across, the ones owning the cells beside it that are not the river itself; the cut makes rivers
        // borders, so a river cell is one bank's. Owner, 2026-11-29: the far bank had been left out)
        const bank = riverside(L, c, K);
        if (!(bank > 0)) continue;
        const q = L.flow[c];
        around(L, c, d => {
            const o = owner[d];
            if (o < 0 || o === b || !L.land[d] || L.flow[d] >= 0.5 * q) return;   // (not the river's own cells up and down it)
            if (!seen.includes(o)) seen.push(o);
        });
        const side = bank / 2, other = seen.length ? side / seen.length : 0;
        B.first[b] += seen.length ? side : bank; byWay[4 * b + 1] += seen.length ? side : bank;
        for (const o of seen) { B.first[o] += other; byWay[4 * o + 1] += other; }
        seen.length = 0;
    }
    for (let b = 0; b < nb; b++) {
        const s = seats[b];
        B.lat[b] = L.lat[(s / L.w) | 0]; B.lon[b] = L.lon[s % L.w];
        let best = 1;
        for (let k = 2; k < 4; k++) if (byWay[4 * b + k] > byWay[4 * b + best]) best = k;
        B.way[b] = best;
    }
    B.graph = graphOf(L, B, cost, step, K);
    return B;
}

/** The travel graph between baronies, in days: each barony's own land from its seat, then on over wilderness and
 *  (up to SEA_HOP_KM) open water to the next barony's. */
function graphOf(L, B, cost, step, K) {
    const { n, land, sea } = L, { owner } = B, lab = new Int32Array(n).fill(-1), d = new Float64Array(n).fill(Infinity), H = new Heap(1 << 16);
    const seaKm = new Float64Array(n);
    // (1: within each barony from its seat; 2: on into the wilderness and pockets cut off; 3: out over the water)
    for (let b = 0; b < B.n; b++) { const s = B.seat[b]; d[s] = 0; lab[s] = b; H.push(0, s); }
    const run = (into) => {
        while (H.n) {
            const k = H.k[0], c = H.pop();
            if (k > d[c]) continue;
            around(L, c, (q, km) => {
                if (!into(c, q, km)) return;
                const e = sea[q] ? k + km / K.SEA_KM : k + step(c, q, km, false);
                if (e < d[q]) { d[q] = e; lab[q] = lab[c]; if (sea[q]) seaKm[q] = (sea[c] ? seaKm[c] : 0) + km; H.push(e, q); }
            });
        }
    };
    run((c, q) => land[q] && owner[q] === lab[c]);
    for (let c = 0; c < n; c++) if (lab[c] >= 0) H.push(d[c], c);
    run((c, q) => land[q] && lab[q] < 0 || land[q] && owner[q] < 0);
    for (let c = 0; c < n; c++) if (lab[c] >= 0 && land[c]) H.push(d[c], c);
    run((c, q, km) => sea[q] && (sea[c] ? seaKm[c] : 0) + km <= K.SEA_HOP_KM);
    // the edges: two cells side by side with different labels
    const best = new Map(), seaEdge = new Map(), nb = B.n;
    for (let c = 0; c < n; c++) {
        const a = lab[c];
        if (a < 0) continue;
        around(L, c, (q, km) => {
            const b = lab[q];
            if (b <= a) return;
            let e;
            const over = sea[c] || sea[q];
            if (over) {
                if ((sea[c] ? seaKm[c] : 0) + km + (sea[q] ? seaKm[q] : 0) > K.SEA_HOP_KM) return;
                e = d[c] + km / K.SEA_KM + d[q];
            } else if (land[c] && land[q]) e = d[c] + step(c, q, km, false) + d[q];
            else return;
            const id = a * nb + b, was = best.get(id);
            if (was === undefined || e < was) { best.set(id, e); seaEdge.set(id, over ? 1 : 0); }
        });
    }
    const ids = [...best.keys()].sort((x, y) => x - y), deg = new Int32Array(nb + 1);
    for (const id of ids) { deg[Math.floor(id / nb) + 1]++; deg[id % nb + 1]++; }
    for (let b = 0; b < nb; b++) deg[b + 1] += deg[b];
    const to = new Int32Array(deg[nb]), days = new Float32Array(deg[nb]), over = new Uint8Array(deg[nb]), fill = deg.slice(0, nb);
    for (const id of ids) {
        const a = Math.floor(id / nb), b = id % nb, e = best.get(id), s = seaEdge.get(id);
        to[fill[a]] = b; days[fill[a]] = e; over[fill[a]++] = s;
        to[fill[b]] = a; days[fill[b]] = e; over[fill[b]++] = s;
    }
    return { off: deg, to, days, sea: over };
}
