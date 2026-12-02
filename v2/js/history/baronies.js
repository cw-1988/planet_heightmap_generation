// The barony cut (population.md, "Baronies: sized by people"), once before the run and fixed for it: seeds on the best
// land first, each grown by travel time until it holds BARONY_PEOPLE at castle-era potential, no narrower than
// BARONY_MIN_DAYS and no wider than BARONY_MAX_DAYS, as if there were no rivers. Then the cells are sliced by the
// rivers the map draws (L.semi: semi-cells.js, the drawn line, meanders in), and the land near each border goes piece by
// piece to the seat that reaches it first, a river's crossing a toll by its flow (at least RIVER_MIN_DAYS, RIVER_DAYS
// a tenfold above RIVER_FORD_Q), within SNAP_DAYS of where it was and no barony gaining more than GROW − 1 of its
// people, so a border near a river keeps to its line, land cut off by one goes to the nearer seat, and a river deep in a barony
// stays in it. Travel is slowed by Tobler's hiking function on the grade between cells, and a grade over STEEPEST_GRADE is
// a wall, walked round. The ground the map does not show (woods, marsh, broken ground: ROUGH, ROUGH_KM) roughens the
// travel, so the borders wander. Crests carry a toll too (as the removed States view's regions had: CREST_KM), so borders run along them. Land below WILD_DENSITY is wilderness: passable, never held. Then the travel graph between baronies, in
// days: over land at CART_KM a day, and over open water up to SEA_HOP_KM at SEA_KM a day. Lakes block (crossing them
// needs the Dugout canoe, a later phase). Everything is in km, days and people, so the cut is the same at every Detail.
//
// Not yet (Phase 1): the States regions' warp of the borders, and a closer watershed cut (owner's reminder, 2026-11-26).

import { Heap } from './heap.js';
import { eachAcross, eachLink, nodeAtCorner, keepLinks, dropLinks } from './semi-cells.js';

const CREST_KM = 1200, CLIMB_KM = 80;   // (as the removed States view's)
const DIVIDE = { km: 80, rise: [120, 700] };                                                            // (as the removed States view's)
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Value noise in 3D (−0.5 … 0.5), smooth, from a hash of the lattice's corners. */
function hash3(x, y, z) {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483587);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise3(x, y, z) {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), s = t => t * t * (3 - 2 * t);
    const fx = s(x - ix), fy = s(y - iy), fz = s(z - iz), m = (a, b, t) => a + (b - a) * t;
    const H = (a, b, c) => hash3(ix + a, iy + b, iz + c);
    return m(m(m(H(0, 0, 0), H(1, 0, 0), fx), m(H(0, 1, 0), H(1, 1, 0), fx), fy),
        m(m(H(0, 0, 1), H(1, 0, 1), fx), m(H(0, 1, 1), H(1, 1, 1), fx), fy), fz) - 0.5;
}
/** Each land cell's cost per km of travel (1: open lowland), as the removed States view's ground, without its holding terms,
 *  times the ground the map does not show: woods, marsh, broken ground, a fractal factor exp(±ROUGH) at its widest, in
 *  three octaves from ROUGH_KM down (on the sphere, in km, so the same at every Detail). Without it, smooth ground grows
 *  every barony into an octagon of the grid's cells; with it, each border wanders as one does between real holdings.
 *  Owner, 2026-11-30: "have you ever seen a SQUARE or rectangular barony zone? ... make those zones look natural" */
function travelCost(L, K) {
    const k = new Float32Array(L.n), R = 6371, D = Math.PI / 180;
    for (let c = 0; c < L.n; c++) if (L.land[c]) {
        const y = (c / L.w) | 0, x = c - y * L.w, la = L.lat[y] * D, lo = L.lon[x] * D;
        const px = Math.cos(la) * Math.cos(lo) * R, py = Math.cos(la) * Math.sin(lo) * R, pz = Math.sin(la) * R;
        let f = 0, amp = 1, km = K.ROUGH_KM;
        for (let o = 0; o < 3; o++, amp *= 0.5, km *= 0.5) f += amp * noise3(px / km + 17 * o, py / km, pz / km);
        k[c] = (1 + 3.5 * smooth(6, 40, L.slope[c]) + 2.5 * smooth(1200, 3500, L.alt[c]) + 1.5 * smooth(0.2, 0.5, L.wet[c]))
            * Math.exp(K.ROUGH * 2 * f / 1.75);
    }
    return k;
}
/** Each land cell's crest (0…1): standing above the ground DIVIDE.km away on both sides (as the removed States view's dividesOf). */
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
/** The cut's toll of coming onto each cell (km of open land): a crest. (The States regions' river toll is gone: the
 *  rivers the map draws slice the cells, semi-cells.js, and the toll on a river's own cells only held the baronies back
 *  from its banks.) */
function tollsOf(L, cost) {
    const X = new Float32Array(L.n), crest = crestsOf(L);
    for (let c = 0; c < L.n; c++) if (L.land[c]) X[c] = CREST_KM * Math.max(1, cost[c]) * crest[c];
    return X;
}
/** The eight neighbours of cell c (wrapping east–west), each with its length in km and its direction (0…7: east,
 *  west, north, north-east, north-west, south, south-east, south-west, as semi-cells.js eachLink): calls f(d, km, dir). */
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

/** No border straight over a river (cutBaronies 2b): where both banks of a piece pair are one barony and both meet a
 *  second barony right there, the second takes the one bank's piece, again until none is left; never past `cap`
 *  people (per barony; `pop` its people now, `people(k)` a piece's). */
function unCross(S, nodeOwner, people, pop, cap, tick = null) {
    const pa = [], pb = [];
    eachAcross(S, (a, b) => { pa.push(a); pb.push(b); });
    for (let round = 0, moved = 1; moved && round < 32; round++) {
        moved = 0;
        for (let i = 0; i < pa.length; i++) {
            if (tick && (i & 16383) === 0) tick((round + i / pa.length) / 32);   // (how far along at most, for the build card: it often runs most of its rounds)
            const p = pa[i], q = pb[i], A = nodeOwner[p];
            if (A < 0 || nodeOwner[q] !== A) continue;
            const onQ = [];
            eachLink(S, q, v => { const B = nodeOwner[v]; if (B >= 0 && B !== A) onQ.push(B); });
            if (!onQ.length) continue;
            let meet = -1;
            const pp = people(p);
            eachLink(S, p, v => { const B = nodeOwner[v]; if (meet < 0 && onQ.includes(B) && pop[B] + pp <= cap[B]) meet = B; });
            if (meet >= 0) { nodeOwner[p] = meet; pop[A] -= pp; pop[meet] += pp; moved++; }
        }
    }
}

/** The baronies: { n, owner (per cell, −1 none), seat, lat, lon, castle, first, way, area, cells, iceAge, kinds (each
 *  barony's kinds of land as bits, techs.js LANDS: landKinds) } and the graph
 *  { off, to, days, sea } (CSR: barony b's neighbours are to[off[b]] … to[off[b + 1] − 1]). `onStep(step, own)`, if
 *  given, hears each step as it begins ('ground', 'grow', 'leftover', 'banks', 'corners', 'sums') and, in the long
 *  ones (growing, the borders onto the rivers, the corners), roughly how far along that step is (0 … 1): the page's build card shows it. It changes nothing cut. */
export function cutBaronies(L, knobs, onStep = null) {
    const g = cutSteps(L, knobs, onStep);
    let x = g.next();
    while (!x.done) x = g.next(L.semi);
    return x.value;
}
/** cutBaronies in steps, for a caller that slices the cells by the rivers (L.semi, semi-cells.js) while the baronies
 *  grow without them: when L.semi is still undefined at the borders onto the rivers, it yields 'semi' once and goes on
 *  with the pieces it is given back (null or undefined: no rivers). The history's worker slices them on a worker of their
 *  own meanwhile (2026-11-30: the 2 s of slicing then mostly hides behind the 1.4 s of weighing, growing and handing
 *  out the land). The same cut either way. */
export function* cutSteps(L, knobs, onStep = null) {
    const { n, land, castle } = L, K = knobs, CART = K.CART_KM;
    onStep?.('ground', 0);
    const cost = travelCost(L, K), X = tollsOf(L, cost);
    const dens = c => castle[c] / L.area[(c / L.w) | 0];
    const holdable = new Uint8Array(n);
    for (let c = 0; c < n; c++) if (land[c] && dens(c) >= K.WILD_DENSITY) holdable[c] = 1;
    // (a step in days: the ground both ends, Tobler's hiking function on the grade between them (6 km/h ×
    // exp(−3.5 |grade + 0.05|), as a factor on flat ground's pace, so a steep descent is slow too), the climb, and in the
    // cut the toll half on and half off. A grade steeper than STEEPEST_GRADE (%) between two cells is a wall: an
    // escarpment or mountain front no barony climbs straight up or down, only walks round. Owner, 2026-11-30: "a certain
    // jump of elevation should be inaccesible to a zone unless it is able to walk around that jump")
    const STEEP = K.STEEPEST_GRADE / 100;
    const step = (c, d, km, tolls) => {
        const grade = (L.alt[d] - L.alt[c]) / (km * 1000);
        if (Math.abs(grade) > STEEP) return Infinity;
        let e = km * 0.5 * (cost[c] + cost[d]) * Math.exp(3.5 * (Math.abs(grade + 0.05) - 0.05));
        if (L.alt[d] > L.alt[c] && L.alt[c] > 0) e += CLIMB_KM * (L.alt[d] - L.alt[c]) / 1000;
        if (tolls) e += 0.5 * Math.abs(X[d] - X[c]);
        return e / CART;
    };
    // 1. seeds, richest first; each grows over unclaimed land until it holds enough
    onStep?.('grow', 0);
    const order = [];
    for (let c = 0; c < n; c++) if (holdable[c]) order.push(c);
    order.sort((a, b) => dens(b) - dens(a) || a - b);
    const owner = new Int32Array(n).fill(-1), stamp = new Int32Array(n).fill(-1), key = new Float64Array(n), H = new Heap(1 << 12);
    const seats = [], got = [];
    let tries = 0, seen = 0;
    for (const s of order) {
        if (onStep && (++seen & 1023) === 0) onStep('grow', seen / order.length);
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
                if (e === Infinity) return;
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
    onStep?.('leftover', 0);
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
    if (L.semi === undefined) L.semi = yield 'semi';
    onStep?.('banks', 0);
    // 2b. the borders onto the rivers: the baronies above are cut as if there were none; now the land near each border
    // is regrown with the rivers in. The cells are sliced by the rivers' lines into their pieces (L.semi, semi-cells.js),
    // and the land within SNAP_DAYS of a border between two baronies is opened: each piece goes to the barony whose seat
    // reaches it first, a river's crossing a toll that grows with its flow, so a piece cut off by a river goes to the
    // nearer seat unless the river is too big to be worth crossing, and no barony stretches thin along a bank far from
    // its seat. No barony takes more than GROW − 1 of its people from its neighbours, so none grows out of proportion,
    // and a river deep in a barony stays in it. Owner, 2026-11-30: "ignore the river first when making the baronies then
    // extend or reduce the baronies when adjusting for the rivers ... make sure that the baronies dont grow out of
    // proportions"; "use the cell approach, slice it with the river lines"; "depending on the rivers m³ flow it should
    // go to the side who's center is closer, meaning that the river is a zone growth resistance"
    const nb = seats.length, S = L.semi, N = S ? S.nodes : n;
    const SNAP_DAYS = 1.5, GROW = 1.5, GROW2 = 2, had = new Float64Array(nb);   // (had: each barony's people in the plain cut)
    for (let c = 0; c < n; c++) if (owner[c] >= 0) had[owner[c]] += castle[c];
    const nodeOwner = S ? new Int32Array(N) : owner;
    const cellOf = k => (k < n ? k : S.extCell[k - n]), share = k => (S ? S.share[k] : 1);
    if (S) {
        keepLinks(S);   // (the pieces' links worked out once: the steps below ask for them many times)
        for (let k = 0; k < N; k++) nodeOwner[k] = owner[cellOf(k)];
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
        const isSeat = new Uint8Array(n), kmOf = new Float64Array(8);
        for (const c of seats) isSeat[c] = 1;
        const got = new Float64Array(nb);
        // (a river is a toll, not a wall: crossing it costs RIVER_DAYS for each tenfold of its flow over RIVER_FORD_Q
        // (log10(1 + q / RIVER_FORD_Q)), never less than RIVER_MIN_DAYS: the floor holds a border that runs near a
        // river onto its line (a smaller toll left it weaving bank to bank), and a great river all but stops a barony. The crossings: each pair of pieces of a
        // cut cell across its river, at the cell's flow)
        const xOff = new Int32Array(N + 1), xa = [], xb = [], xd = [];
        eachAcross(S, (a, b) => {
            const d = Math.max(K.RIVER_MIN_DAYS, K.RIVER_DAYS * Math.log10(1 + L.flow[cellOf(a)] / K.RIVER_FORD_Q));
            xa.push(a, b); xb.push(b, a); xd.push(d, d);
        });
        for (const a of xa) xOff[a + 1]++;
        for (let k = 0; k < N; k++) xOff[k + 1] += xOff[k];
        const xTo = new Int32Array(xa.length), xDays = new Float64Array(xa.length), fill = xOff.slice(0, N);
        for (let i = 0; i < xa.length; i++) { const j = fill[xa[i]]++; xTo[j] = xb[i]; xDays[j] = xd[i]; }
        // (each piece's barony: the one whose seat reaches it first, by travel time through its own land and the
        // opened band, rivers at their toll; so a piece cut off by a river goes to the nearer seat, unless the river
        // is too big to be worth crossing. The land outside the band stays its barony's, and only it passes there)
        const open = k => { const c = cellOf(k); return dist[c] <= SNAP_DAYS && !(isSeat[c] && k === c); };
        const to = new Int32Array(N).fill(-1), at = new Float64Array(N).fill(Infinity), eNode = [], eOwn = [];
        const push = (k, v, o) => { H.push(k, eNode.length); eNode.push(v); eOwn.push(o); };
        // (twice: first with the GROW cap; then what no barony took, from where each barony got to, up to GROW2)
        for (let pass = 0; pass < 2; pass++) {
            H.clear(); eNode.length = eOwn.length = 0;
            if (!pass) for (let b = 0; b < nb; b++) push(0, seats[b], b);
            else for (let k = 0; k < N; k++) {
                if (to[k] < 0 && !open(k) && nodeOwner[k] >= 0) { to[k] = nodeOwner[k]; at[k] = K.BARONY_MAX_DAYS; }
                if (to[k] >= 0) push(at[k], k, to[k]);
            }
            const exp = new Uint8Array(N);
            let popped = 0;
            while (H.n) {
                if (onStep && (++popped & 65535) === 0) onStep('banks', 0.3 * Math.min(0.95, (pass + popped / (2 * N)) / 2));
                const k = H.k[0], e = H.pop(), u = eNode[e], o = eOwn[e];
                if (exp[u]) continue;
                if (to[u] < 0) {
                    if (nodeOwner[u] !== o) {
                        if (!open(u)) continue;
                        const p = castle[cellOf(u)] * share(u);
                        if (got[o] + p > ((pass ? GROW2 : GROW) - 1) * had[o]) continue;
                        got[o] += p;
                    }
                    to[u] = o; at[u] = k;
                } else if (to[u] !== o) continue;
                exp[u] = 1;
                const c = cellOf(u);
                around(L, c, (d, km, dir) => { kmOf[dir] = km; });
                eachLink(S, u, (v, dir, d) => {
                    if (to[v] >= 0 || owner[d] < 0) return;
                    const e = step(c, d, kmOf[dir], false);
                    if (e < Infinity) push(k + e, v, o);
                });
                for (let j = xOff[u]; j < xOff[u + 1]; j++) if (to[xTo[j]] < 0) push(k + xDays[j], xTo[j], o);
            }
        }
        for (let k = 0; k < N; k++) if (to[k] >= 0) nodeOwner[k] = to[k];
        // (no border across a river: where both banks of a piece pair are one barony and both meet a second barony right
        // there, the border would run straight over the river; the second takes one bank's piece, again until none is
        // left, so along a river only one bank changes barony at a time, and the river is the border between)
        {
            const pop = new Float64Array(nb), cap = had.map(v => GROW2 * v), people = k => castle[cellOf(k)] * share(k);
            for (let k = 0; k < N; k++) if (nodeOwner[k] >= 0) pop[nodeOwner[k]] += people(k);
            unCross(S, nodeOwner, people, pop, cap, onStep && (f => onStep('banks', 0.3 + 0.7 * f)));
        }
        for (let c = 0; c < n; c++) owner[c] = nodeOwner[c];
    }
    onStep?.('corners', 0);
    // 2b'. no four baronies (or two, crosswise) meeting at one corner: borders meet three at a point, never four, so
    // where the four pieces of land at a grid corner (a whole cell, or the piece of a cell a river slices that holds
    // the corner) each border the next, one of them goes to a barony beside it there: the one with the fewest people,
    // to the smaller barony, never a seat. Owner, 2026-11-30: "normally we wouldn't have a 4 corner border like
    // this ... either grow or shrink a barony after the cut"
    {
        const isSeat = new Uint8Array(n);
        for (const c of seats) isSeat[c] = 1;
        const { w, h } = L, at = (x, y) => y * w + ((x % w) + w) % w;
        const own = S ? nodeOwner : owner;
        // (the four corners of the square west/north of grid corner (x, y): the cells NW, NE, SE, SW of it, each at
        // its corner that touches the point; v counted north, so the NW cell's is its south-east one)
        const CU = [1, 0, 0, 1], CV = [0, 0, 1, 1];
        const nodesAt = (x, y) => [at(x, y), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1)].map((c, i) => (S ? nodeAtCorner(S, c, CU[i], CV[i]) : c));
        const fourAt = (x, y) => {
            if (y < 0 || y + 1 >= h) return 0;
            const k = nodesAt(x, y), q0 = own[k[0]], q1 = own[k[1]], q2 = own[k[2]], q3 = own[k[3]];
            return q0 >= 0 && q1 >= 0 && q2 >= 0 && q3 >= 0 && q0 !== q1 && q1 !== q2 && q2 !== q3 && q3 !== q0 ? 1 : 0;
        };
        const foursAround = (x, y) => fourAt(x - 1, y - 1) + fourAt(x, y - 1) + fourAt(x - 1, y) + fourAt(x, y);
        const cellOf = k => (k < n ? k : S.extCell[k - n]), people = k => castle[cellOf(k)] * (S ? S.share[k] : 1);
        const pop = new Float64Array(seats.length);
        for (let k = 0; k < own.length; k++) if (own[k] >= 0) pop[own[k]] += people(k);
        for (let round = 0, moved = 1; moved && round < 8; round++) {
            moved = 0;
            for (let y = 0; y + 1 < h; y++) for (let x = 0; x < w; x++) {
                if (onStep && !x && (y & 63) === 0) onStep('corners', 0.1 * (1 - 0.5 ** (round + y / h)));
                if (!fourAt(x, y)) continue;
                // (a piece of the four goes to a barony beside it in the square: the pieces with the fewest people
                // first, to the smaller barony first, kept only if the four corners around its cell are left with
                // fewer such meetings, so no move just shifts one along; never a seat's own piece)
                const k = nodesAt(x, y);
                const order = [0, 1, 2, 3].filter(i => !(k[i] < n && isSeat[k[i]])).sort((i, j) => people(k[i]) - people(k[j]));
                let done = false;
                for (const i of order) {
                    const kk = k[i], oa = own[k[(i + 1) & 3]], ob = own[k[(i + 3) & 3]], was = own[kk];
                    const cx = x + (i === 1 || i === 2 ? 1 : 0), cy = y + (i >= 2 ? 1 : 0), before = foursAround(cx, cy);
                    for (const o of pop[oa] <= pop[ob] ? [oa, ob] : [ob, oa]) {
                        own[kk] = o;
                        if (foursAround(cx, cy) < before) { pop[was] -= people(kk); pop[o] += people(kk); done = true; break; }
                    }
                    if (done) break;
                    own[kk] = was;
                }
                if (done) moved++;
            }
        }
        if (S) {
            unCross(S, nodeOwner, people, pop, had.map(v => GROW2 * v), onStep && (f => onStep('corners', 0.1 + 0.9 * f)));
            for (let c = 0; c < n; c++) owner[c] = nodeOwner[c];
        }
    }
    if (S) dropLinks(S);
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
    onStep?.('sums', 0);
    const B = {
        n: nb, owner, nodeOwner, seat: Int32Array.from(seats), lat: new Float64Array(nb), lon: new Float64Array(nb), castle: new Float64Array(nb),
        first: new Float64Array(nb), area: new Float64Array(nb), cells: new Int32Array(nb), way: new Uint8Array(nb),
    };
    // (over the pieces: a cell cut by a river shares its people, land and riverbank among its pieces' baronies by the
    // pieces' parts of it, so each bank's barony has its own side of the river)
    const byWay = new Float64Array(4 * nb);
    for (let k = 0; k < N; k++) {
        const b = nodeOwner[k];
        if (b < 0) continue;
        const c = cellOf(k), s = share(k), bank = riverside(L, c, K) * s;
        B.castle[b] += castle[c] * s; B.first[b] += L.first[c] * s + bank; B.area[b] += L.area[(c / L.w) | 0] * s;
        if (k < n) B.cells[b]++;
        byWay[4 * b + L.firstWay[c]] += (L.first[c] + 1e-9 * castle[c]) * s;
        byWay[4 * b + 1] += bank;
    }
    for (let b = 0; b < nb; b++) {
        const s = seats[b];
        B.lat[b] = L.lat[(s / L.w) | 0]; B.lon[b] = L.lon[s % L.w];
        let best = 1;
        for (let k = 2; k < 4; k++) if (byWay[4 * b + k] > byWay[4 * b + best]) best = k;
        B.way[b] = best;
    }
    B.graph = graphOf(L, B, cost, step, K);
    B.iceAge = iceAgeLands(L, B, K);
    B.kinds = landKinds(L, B);
    return B;
}

// (a barony's kinds of land, landKinds: a climate or ground counts where it covers KIND_SHARE of the barony's land; its
// most common climate always counts. Mountains: ALPINE_M high or a rise of ALPINE_RISE_M; hills: a rise of HILL_RISE_M
// (both over ~8 km, land.js). Marsh: wet ground (the farming picture's wetland) over MARSH_WET. Loess has no map of its
// own: flat (a rise under FLAT_RISE_M) steppe or temperate forest between LOESS_LAT° and 55° from the equator, an
// approximation of the dust belts downwind of the dry lands. A river: one the map draws (L.riverQ) through its land; a
// lake or the sea: one next to its land. Islands: land on a landmass under ISLAND_KM2. Sea ice: a coast in the tundra,
// or in the boreal forest past SEA_ICE_LAT°.)
const KIND_SHARE = 0.2, ALPINE_M = 2500, ALPINE_RISE_M = 900, HILL_RISE_M = 300, FLAT_RISE_M = 150, MARSH_WET = 0.25;
const LOESS_LAT = 30, ISLAND_KM2 = 1e6, SEA_ICE_LAT = 60;
const KIND = { tundra: 7, boreal: 6, temperate: 5, steppe: 3, mountains: 9, hills: 10, loess: 11, river: 12, lake: 13, marsh: 14, coast: 15, islands: 16, seaIce: 8 };   // (techs.js LANDS)
/** Each barony's kinds of land, as bits in techs.js LANDS' order (Uint32 per barony). */
function landKinds(L, B) {
    const { n, w, land, lake, sea, climate } = L, nb = B.n, owner = B.owner, riverQ = L.riverQ || 100;
    // (the landmasses under ISLAND_KM2)
    const mass = new Int32Array(n).fill(-1), km2 = [], stack = [];
    for (let c0 = 0; c0 < n; c0++) {
        if (!land[c0] || mass[c0] >= 0) continue;
        const m = km2.length;
        let a = 0;
        mass[c0] = m; stack.push(c0);
        while (stack.length) {
            const c = stack.pop();
            a += L.area[(c / w) | 0];
            around(L, c, q => { if (land[q] && mass[q] < 0) { mass[q] = m; stack.push(q); } });
        }
        km2.push(a);
    }
    const share = new Float64Array(16 * nb), all = new Float64Array(nb), kinds = new Uint32Array(nb);
    for (let c = 0; c < n; c++) {
        const b = owner[c];
        if (b < 0 || !land[c]) continue;
        const a = L.area[(c / w) | 0], y = (c / w) | 0, rise = L.rise[c];
        all[b] += a;
        if (climate[c] < 8) share[16 * b + climate[c]] += a;
        if (L.alt[c] >= ALPINE_M || rise >= ALPINE_RISE_M) share[16 * b + KIND.mountains] += a;
        else if (rise >= HILL_RISE_M) share[16 * b + KIND.hills] += a;
        if (L.wet[c] >= MARSH_WET) share[16 * b + KIND.marsh] += a;
        const lat = Math.abs(L.lat[y]);
        if (rise < FLAT_RISE_M && lat >= LOESS_LAT && lat <= 55 && (climate[c] === KIND.steppe || climate[c] === KIND.temperate)) share[16 * b + KIND.loess] += a;
        if (L.flow[c] >= riverQ) kinds[b] |= 1 << KIND.river;
        if (km2[mass[c]] < ISLAND_KM2) kinds[b] |= 1 << KIND.islands;
        around(L, c, q => { if (lake[q]) kinds[b] |= 1 << KIND.lake; else if (sea[q]) kinds[b] |= 1 << KIND.coast; });
    }
    for (let b = 0; b < nb; b++) {
        let best = -1, most = 0;
        for (let k = 0; k < 16; k++) {
            const s = share[16 * b + k];
            if (s >= KIND_SHARE * all[b] && s > 0) kinds[b] |= 1 << k;
            if (k < 8 && s > most) { most = s; best = k; }
        }
        if (best >= 0) kinds[b] |= 1 << best;
        const icy = (kinds[b] >> KIND.tundra) & 1 || (kinds[b] >> KIND.boreal) & 1 && Math.abs(B.lat[b]) >= SEA_ICE_LAT;
        if ((kinds[b] >> KIND.coast) & 1 && icy) kinds[b] |= 1 << KIND.seaIce;
    }
    return kinds;
}

/** Each barony's landmass in the last ice age (seeding.md, the peopling pass): with the sea PEOPLING_SEA_DROP m lower
 *  its shelves are land (the land bridges: Beringia, Sunda, Sahul, Doggerland on Earth), and foragers walk all of it and
 *  hop open water (or ice) up to PEOPLING_HOP_KM. Baronies on one such landmass share its number (0, 1, …; -1 for a
 *  barony with no seat). In km and metres, so the same at every grid size. Without the seabed (L.seabed null) the
 *  shelves are left out and only the hops join today's land. */
function iceAgeLands(L, B, K) {
    const { n, land, lake, sea, seabed } = L, drop = K.PEOPLING_SEA_DROP, hop = K.PEOPLING_HOP_KM;
    const walk = new Uint8Array(n);
    for (let c = 0; c < n; c++) if (land[c] || lake[c] || sea[c] && seabed && seabed[c] > -drop) walk[c] = 1;
    // (the walkable pieces, then the ones a hop apart joined: open water from every piece's shore, the shortest leg
    // kept, two pieces joined where their legs meet within PEOPLING_HOP_KM in all)
    const lab = new Int32Array(n).fill(-1), up = [], stack = [];
    let m = 0;
    for (let c0 = 0; c0 < n; c0++) {
        if (!walk[c0] || lab[c0] >= 0) continue;
        lab[c0] = m; stack.push(c0);
        while (stack.length) { const c = stack.pop(); around(L, c, q => { if (walk[q] && lab[q] < 0) { lab[q] = m; stack.push(q); } }); }
        up.push(m++);
    }
    const root = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
    const d = new Float64Array(n).fill(Infinity), H = new Heap(1 << 16);
    for (let c = 0; c < n; c++) {
        if (!walk[c]) continue;
        let shore = false;
        around(L, c, q => { if (!walk[q]) shore = true; });
        if (shore) { d[c] = 0; H.push(0, c); }
    }
    while (H.n) {
        const k = H.k[0], c = H.pop();
        if (k > d[c]) continue;
        around(L, c, (q, km) => {
            if (walk[q] || k + km > hop || k + km >= d[q]) return;
            d[q] = k + km; lab[q] = lab[c]; H.push(d[q], q);
        });
    }
    for (let c = 0; c < n; c++) {
        if (lab[c] < 0) continue;
        around(L, c, (q, km) => {
            if (lab[q] < 0 || d[c] + km + d[q] > hop) return;
            const a = root(lab[c]), b = root(lab[q]);
            if (a !== b) up[Math.max(a, b)] = Math.min(a, b);
        });
    }
    const out = new Int32Array(B.n).fill(-1), num = new Map();
    for (let b = 0; b < B.n; b++) {
        const s = B.seat[b];
        if (s < 0 || lab[s] < 0) continue;
        const r = root(lab[s]);
        if (!num.has(r)) num.set(r, num.size);
        out[b] = num.get(r);
    }
    return out;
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
            if (e === Infinity) return;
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
