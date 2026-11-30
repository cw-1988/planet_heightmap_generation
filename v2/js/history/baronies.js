// The barony cut (population.md, "Baronies: sized by people"), once before the run and fixed for it: seeds on the best
// land first, each grown by travel time until it holds BARONY_PEOPLE at castle-era potential, no narrower than
// BARONY_MIN_DAYS and no wider than BARONY_MAX_DAYS, as if there were no rivers. Then each border moves
// onto a river the map draws near it (L.blocked: the drawn line, river-cut.js), within SNAP_DAYS of where it was and no
// barony gaining more than GROW of its people, so where a river runs by a border the border is the river, each bank
// another barony's, and a river deep in a barony stays in it. Where a border still crosses a river head on, one bank's
// barony moves along the river past the crossing, so the border runs on the river before it leaves it (no colour
// crosses a drawn river), and then the people go back toward the plain cut's over the dry borders. Crests carry the States regions' toll too (states-view.js regionLay: CREST_KM), so borders run along them. Land below WILD_DENSITY is wilderness: passable, never held. Then the travel graph between baronies, in
// days: over land at CART_KM a day, and over open water up to SEA_HOP_KM at SEA_KM a day. Lakes block (crossing them
// needs the Dugout canoe, a later phase). Everything is in km, days and people, so the cut is the same at every Detail.
//
// Not yet (Phase 1): the States regions' warp of the borders, and a closer watershed cut (owner's reminder, 2026-11-26).

import { Heap } from './heap.js';

const CREST_KM = 1200, CLIMB_KM = 80;   // (states-view.js)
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
/** The cut's toll of coming onto each cell (km of open land): a crest. (The States regions' river toll is gone: every
 *  river the map draws is a line no barony crosses, river-cut.js, and the toll on a river's own cells only held the
 *  baronies back from its banks.) */
function tollsOf(L, cost) {
    const X = new Float32Array(L.n), crest = crestsOf(L);
    for (let c = 0; c < L.n; c++) if (L.land[c]) X[c] = CREST_KM * Math.max(1, cost[c]) * crest[c];
    return X;
}
/** The eight neighbours of cell c (wrapping east–west), each with its length in km and its direction (river-cut.js
 *  DIR: east, west, north, north-east, north-west, south, south-east, south-west): calls f(d, km, dir). */
function around(L, c, f) {
    const { w, h } = L, y = (c / w) | 0, x = c - y * w, xr = (x + 1) % w, xl = (x + w - 1) % w, ew = L.colKm[y], ns = L.rowKm;
    f(y * w + xr, ew, 0); f(y * w + xl, ew, 1);
    if (y > 0) { const dg = Math.hypot((ew + L.colKm[y - 1]) / 2, ns), u = (y - 1) * w; f(u + x, ns, 2); f(u + xr, dg, 3); f(u + xl, dg, 4); }
    if (y < h - 1) { const dg = Math.hypot((ew + L.colKm[y + 1]) / 2, ns), u = (y + 1) * w; f(u + x, ns, 5); f(u + xr, dg, 6); f(u + xl, dg, 7); }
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
    // (the rivers: the line every river the map draws runs on (L.blocked, river-cut.js: the drawn segments at the page's
    // threshold, meanders in) lies between cells; a link between two cells' centres that crosses it is a link over the
    // river, and every cell, the river's own too, is whole on one side. Step 2b moves the borders onto it. Owner,
    // 2026-11-29: "only align baronies to rivers that are visible"; 2026-11-30: the border on the drawn line)
    const blocked = L.blocked ?? new Uint8Array(n);
    const shut = (c, dir) => (blocked[c] >> dir) & 1;
    // (a step in days: the ground both ends, the climb, and in the cut the toll half on and half off)
    const step = (c, d, km, tolls) => {
        let e = km * 0.5 * (cost[c] + cost[d]);
        if (L.alt[d] > L.alt[c] && L.alt[c] > 0) e += CLIMB_KM * (L.alt[d] - L.alt[c]) / 1000;
        if (tolls) e += 0.5 * Math.abs(X[d] - X[c]);
        return e / CART;
    };
    // 1. seeds, richest first; each grows over unclaimed land until it holds enough
    const order = [];
    for (let c = 0; c < n; c++) if (holdable[c]) order.push(c);
    order.sort((a, b) => dens(b) - dens(a) || a - b);
    const owner = new Int32Array(n).fill(-1), stamp = new Int32Array(n).fill(-1), key = new Float64Array(n), H = new Heap(1 << 12);
    const seats = [], got = [];
    let tries = 0;
    for (const s of order) {
        if (owner[s] >= 0) continue;
        const t = tries++;
        H.clear(); H.push(0, s); key[s] = 0; stamp[s] = t;
        const cells = [];
        let sum = 0, open = true, held = false;
        while (H.n) {
            const k = H.k[0], c = H.pop();
            if (k > key[c]) continue;
            if (k > K.BARONY_MAX_DAYS || (sum >= K.BARONY_PEOPLE && k >= K.BARONY_MIN_DAYS)) { open = false; break; }
            if (holdable[c]) { cells.push(c); sum += castle[c]; }
            around(L, c, (d, km, dir) => {
                if (!land[d]) return;
                if (owner[d] >= 0) { held = true; return; }
                const e = k + step(c, d, km, true);
                if (stamp[d] !== t || e < key[d]) { stamp[d] = t; key[d] = e; H.push(e, d); }
            });
        }
        // (too poor to stand alone: left for its neighbours, unless it is a whole island of its own)
        if (sum < K.BARONY_PEOPLE / 4 && (open === false || held)) continue;
        const b = seats.length;
        for (const c of cells) owner[c] = b;
        seats.push(s); got.push(sum);
    }
    // 2. the leftovers to the nearest barony, within BARONY_MAX_DAYS of its land by plain travel time (over wilderness
    // too, never holding it; without the crests' tolls, which only steer where borders run, so a strip between a river
    // and a ridge is not left out. Owner, 2026-11-29: the land along the rivers fully used)
    {
        const dist = new Float64Array(n).fill(Infinity), from = Int32Array.from(owner);
        H.clear();
        for (let c = 0; c < n; c++) if (owner[c] >= 0) { dist[c] = 0; H.push(0, c); }
        while (H.n) {
            const k = H.k[0], c = H.pop();
            if (k > dist[c]) continue;
            around(L, c, (d, km) => {
                if (!land[d]) return;
                const e = k + step(c, d, km, false);
                if (e < dist[d] && e <= K.BARONY_MAX_DAYS) { dist[d] = e; from[d] = from[c]; H.push(e, d); }
            });
        }
        for (let c = 0; c < n; c++) if (owner[c] < 0 && holdable[c] && from[c] >= 0) owner[c] = from[c];
    }
    // 2b. the borders onto the rivers: the baronies above are cut as if there were none; now each border moves onto a
    // drawn river near it. The land within SNAP_DAYS of a border between two baronies is opened, and each barony grows
    // back into it from the rest of its land (and its seat), over a river only at RIVER_TOLL_DAYS more, so where a river
    // runs within SNAP_DAYS of the border the border lies on it, each bank the barony on that side; elsewhere it comes
    // back where it was. No border moves more than SNAP_DAYS, so no barony grows out of proportion, and a river deep in a
    // barony stays in it. Owner, 2026-11-30: "ignore the river first when making the baronies then extend or reduce the
    // baronies when adjusting for the rivers ... make sure that the baronies dont grow out of proportions"
    let nb = seats.length;
    if (L.blocked) {
        const SNAP_DAYS = 1.5, RIVER_TOLL_DAYS = 4 * SNAP_DAYS;
        const dist = new Float64Array(n).fill(Infinity);
        H.clear();
        for (let c = 0; c < n; c++) {
            const o = owner[c];
            if (o < 0) continue;
            let edge = false;
            around(L, c, d => { if (owner[d] >= 0 && owner[d] !== o) edge = true; });
            if (edge) { dist[c] = 0; H.push(0, c); }
        }
        while (H.n) {
            const k = H.k[0], c = H.pop();
            if (k > dist[c]) continue;
            around(L, c, (d, km) => {
                if (!land[d]) return;
                const e = k + step(c, d, km, false);
                if (e < dist[d] && e <= SNAP_DAYS) { dist[d] = e; H.push(e, d); }
            });
        }
        const isSeat = new Uint8Array(n);
        for (const c of seats) isSeat[c] = 1;
        // (each barony grows back to at most GROW times the people it had, so the borders move but no barony swells; a
        // cell every barony near it is too full for stays where the plain cut put it. GROW 2: a dense riverbank cell
        // can hold a third of a barony's people, and the balance below takes the people back over the dry borders)
        const GROW = 2, had = new Float64Array(nb), got = new Float64Array(nb);
        for (let c = 0; c < n; c++) if (owner[c] >= 0) had[owner[c]] += castle[c];
        const to = new Int32Array(n).fill(-1), eCell = [], eOwn = [];
        const push = (k, c, o) => { H.push(k, eCell.length); eCell.push(c); eOwn.push(o); };
        H.clear();
        for (let c = 0; c < n; c++) if (owner[c] >= 0 && (dist[c] > SNAP_DAYS || isSeat[c])) to[c] = owner[c];
        for (let c = 0; c < n; c++) if (to[c] >= 0) push(0, c, to[c]);
        while (H.n) {
            const k = H.k[0], e = H.pop(), c = eCell[e], o = eOwn[e];
            if (to[c] >= 0 && k > 0) continue;
            if (k > 0) {
                if (owner[c] !== o) { if (got[o] + castle[c] > (GROW - 1) * had[o]) continue; got[o] += castle[c]; }
                to[c] = o;
            }
            around(L, c, (d, km, dir) => {
                if (to[d] >= 0 || owner[d] < 0 || !(dist[d] <= SNAP_DAYS)) return;
                push(k + step(c, d, km, false) + (shut(c, dir) ? RIVER_TOLL_DAYS : 0), d, o);
            });
        }
        for (let c = 0; c < n; c++) if (to[c] < 0 && owner[c] >= 0) to[c] = owner[c];
        for (let c = 0; c < n; c++) if (to[c] >= 0) owner[c] = to[c];
        // (where a border still crosses a river head on, both banks change barony at the same point: the river runs
        // inside one barony above it and inside another below. Along a river only one bank may change at a time, so on
        // one bank the barony across the border takes the land within STAGGER_DAYS of the crossing, and the border runs
        // on the river that far before it leaves it. Of the ways (either bank, either barony, the bank's cells at the
        // crossing alone or the land within STAGGER_DAYS), the one that leaves the fewest crossings in the quads around
        // it (none taken that leaves more, so two crossings never trade a cell back and forth), then keeps the people
        // most even. Owner, 2026-11-30: the colours must not cross the river)
        const STAGGER_DAYS = 1, BALANCE_PASSES = 8, { w, h } = L, net = new Float64Array(nb), moved = new Set();
        const at = (x, j) => (h - 1 - j) * w + ((x % w) + w) % w;
        const mark = new Int32Array(n).fill(-1), sk = new Float64Array(n), up = [0, 1, 2, 3], Q = [0, 0, 0, 0];
        let tick = 0;
        const root = a => { while (up[a] !== a) a = up[a]; return a; };
        const join = (a, b) => { up[root(a)] = root(b); };
        // (a quad's sides of the river: its corners joined over links the line does not cross; null if it has no river
        // or a corner unheld)
        const sidesOf = (x, j) => {
            if (j < 0 || j > h - 2) return null;
            Q[0] = at(x, j); Q[1] = at(x + 1, j); Q[2] = at(x, j + 1); Q[3] = at(x + 1, j + 1);
            if (owner[Q[0]] < 0 || owner[Q[1]] < 0 || owner[Q[2]] < 0 || owner[Q[3]] < 0) return null;
            if (!(blocked[Q[0]] & 0b1101) && !(blocked[Q[1]] & 0b10100) && !(blocked[Q[2]] & 1)) return null;
            up[0] = 0; up[1] = 1; up[2] = 2; up[3] = 3;
            if (!shut(Q[0], 0)) join(0, 1);
            if (!shut(Q[2], 0)) join(2, 3);
            if (!shut(Q[0], 2)) join(0, 2);
            if (!shut(Q[1], 2)) join(1, 3);
            if (!shut(Q[0], 3)) join(0, 3);
            if (!shut(Q[1], 4)) join(1, 2);
            const side = new Map();
            for (let k = 0; k < 4; k++) { const r = root(k); if (!side.has(r)) side.set(r, []); side.get(r).push(Q[k]); }
            return side.size < 2 ? null : [...side.values()];
        };
        const owners = cs => { const o = []; for (const c of cs) if (!o.includes(owner[c])) o.push(owner[c]); return o; };
        const crossing = (x, j) => {
            if (owner[at(x, j)] === owner[at(x + 1, j)] && owner[at(x, j)] === owner[at(x, j + 1)] && owner[at(x, j)] === owner[at(x + 1, j + 1)]) return 0;
            const S = sidesOf(x, j);
            if (!S) return 0;
            let many = 0;
            for (const cs of S) if (owners(cs).length >= 2) many++;
            return many >= 2 ? 1 : 0;
        };
        // (the crossings in the quads around cells)
        const around4 = cells => {
            const qs = new Set();
            for (const c of cells) {
                const y = (c / w) | 0, x = c - y * w, j = h - 1 - y;
                for (let dj = -1; dj <= 0; dj++) for (let dx = -1; dx <= 0; dx++) qs.add((j + dj) * w + ((x + dx + w) % w));
            }
            let k = 0;
            for (const q of qs) { const j = Math.floor(q / w); if (j >= 0) k += crossing(q - j * w, j); }
            return k;
        };
        const flood = (seeds, b, days) => {
            const t = tick++, cells = [];
            let sum = 0;
            H.clear();
            for (const c of seeds) { mark[c] = t; sk[c] = 0; H.push(0, c); }
            while (H.n) {
                const k = H.k[0], c = H.pop();
                if (k > sk[c] || mark[c] === -2 - t) continue;
                mark[c] = -2 - t; cells.push(c); sum += castle[c];
                around(L, c, (d, km, dir) => {
                    if (owner[d] !== b || shut(c, dir) || mark[d] === -2 - t) return;
                    const e = k + step(c, d, km, false);
                    if (e <= days && (mark[d] !== t || e < sk[d])) { mark[d] = t; sk[d] = e; H.push(e, d); }
                });
            }
            return { cells, sum };
        };
        for (let pass = 0; pass < 12; pass++) {
            let fixed = 0;
            for (let j = 0; j < h - 1; j++) for (let x = 0; x < w; x++) {
                if (!crossing(x, j)) continue;
                const S = sidesOf(x, j).map(cs => cs.slice());
                let best = null;
                for (const cs of S) {
                    const os = owners(cs);
                    if (os.length < 2) continue;
                    for (const a of os) for (const b of os) {
                        if (a === b) continue;
                        for (const days of [0, STAGGER_DAYS]) {
                            const r = flood(cs.filter(c => owner[c] === b), b, days);
                            const before = around4(r.cells);
                            for (const c of r.cells) owner[c] = a;
                            const left = around4(r.cells) - before;
                            for (const c of r.cells) owner[c] = b;
                            if (left >= 0) continue;
                            const even = Math.abs(net[a] + r.sum) + Math.abs(net[b] - r.sum) - Math.abs(net[a]) - Math.abs(net[b]);
                            if (!best || left < best.left || (left === best.left && even < best.even)) best = { ...r, a, b, left, even };
                        }
                    }
                }
                if (!best) continue;
                for (const c of best.cells) { if (isSeat[c]) moved.add(best.b); owner[c] = best.a; }
                net[best.a] += best.sum; net[best.b] -= best.sum; fixed++;
            }
            if (!fixed) break;
        }
        // (then the people back toward what each barony held in the plain cut: a cell on a dry border goes from a
        // barony above its share to one below it, where that narrows the gap, leaves its barony in one piece around it
        // and makes no crossing; the river borders stay)
        {
            const P = new Float64Array(nb), ring = [0, 3, 2, 4, 1, 7, 5, 6], nbr = new Int32Array(8), dry = new Uint8Array(8);
            for (let c = 0; c < n; c++) if (owner[c] >= 0) P[owner[c]] += castle[c];
            for (let pass = 0; pass < BALANCE_PASSES; pass++) {
                let shifted = 0;
                for (let c = 0; c < n; c++) {
                    const b = owner[c];
                    if (b < 0 || isSeat[c]) continue;
                    nbr.fill(-1);
                    around(L, c, (d, km, dir) => { nbr[dir] = owner[d]; dry[dir] = shut(c, dir) ? 0 : 1; });
                    let a = -1, gap = 0;
                    for (let k = 0; k < 8; k++) {
                        const o = nbr[k];
                        if (o < 0 || o === b || !dry[k]) continue;
                        const g = (P[b] - had[b]) - (P[o] - had[o]);
                        if (g > castle[c] && g > gap) { gap = g; a = o; }
                    }
                    if (a < 0) continue;
                    let runs = 0;
                    for (let k = 0; k < 8; k++) if (nbr[ring[k]] === b && nbr[ring[(k + 7) % 8]] !== b) runs++;
                    if (runs > 1) continue;
                    const before = around4([c]);
                    owner[c] = a;
                    if (around4([c]) > before) { owner[c] = b; continue; }
                    P[b] -= castle[c]; P[a] += castle[c]; shifted++;
                }
                if (!shifted) break;
            }
        }
        // (a seat taken with its bank moves to its barony's richest cell left)
        if (moved.size) {
            const best = new Int32Array(nb).fill(-1);
            for (let c = 0; c < n; c++) { const b = owner[c]; if (b >= 0 && moved.has(b) && (best[b] < 0 || dens(c) > dens(best[b]))) best[b] = c; }
            for (const b of moved) if (owner[seats[b]] !== b && best[b] >= 0) seats[b] = best[b];
        }
    }
    // 2c. the seats off the banks of rivers with a flood season (L.flood: Regime.FLOOD, the Nile's): the village stands
    // where the flood does not reach, so a seat beside such a river moves to its barony's richest cell beside none (if
    // it has one); the floodplain stays its land, farmed. A steady river keeps its villages on the bank. Owner,
    // 2026-11-29: "not to build villages etc close to rivers that are known to flood"
    if (L.flood) {
        const q0 = L.riverQ ?? 0, on = c => L.flow[c] >= q0 && L.flood[c] === 1;
        const wet = c => { let f = on(c); around(L, c, d => { if (on(d)) f = true; }); return f; };
        const moved = new Int32Array(nb).fill(-2);
        for (let b = 0; b < nb; b++) if (wet(seats[b])) moved[b] = -1;
        for (let c = 0; c < n; c++) {
            const b = owner[c];
            if (b < 0 || moved[b] === -2 || !holdable[c] || wet(c)) continue;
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
        // (the riverbank, cut into its two sides: the cell's barony takes its own bank, and the far bank goes to the
        // baronies across the drawn line, the ones owning the cells beside it over a link that crosses it. Owner,
        // 2026-11-29: the far bank had been left out)
        const bank = riverside(L, c, K);
        if (!(bank > 0)) continue;
        around(L, c, (d, km, dir) => {
            const o = owner[d];
            if (o < 0 || o === b || !shut(c, dir)) return;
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
