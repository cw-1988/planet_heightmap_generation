// Travel days from each realm's seat to its baronies (distH), from the top realm's seat to every barony of its group,
// vassals' too (distC), and from the nearest seat of any realm in the group to each of its baronies (distS: where its
// armies march from, vassals.md "A realm reaches from its vassals' seats too"), over the barony graph and only through
// the realm's own land. Kept up to date lazily: a realm whose land or vassals changed is marked dirty and is walked again
// the next time a module needs it. A barony its realm can't reach over its own land (an exclave) counts the straight
// line at cart speed from the seat (distS: from the top's seat), or at the realm's sailing speed when both lie on a coast
// within its hulls' leg (sea.js).

import { Heap } from './heap.js';
import { arcKm } from './math.js';
import { group, legOf, sailOf } from './state.js';
import { LANDS } from './techs.js';

const COAST = 1 << LANDS.indexOf('coast');

const H = new Heap(1 << 12);
let stamp = null, tag = 0, key = null;

function walk(st, r, members, m, out, seats = null) {
    const { B, bar } = st, g = B.graph, seat = st.R.seat[r];
    if (!stamp || stamp.length !== st.n) { stamp = new Int32Array(st.n); key = new Float64Array(st.n); tag = 0; }
    const t = ++tag, own = ++tag;
    for (let i = 0; i < m; i++) { const b = members[i]; stamp[b] = own; out[b] = Infinity; }
    H.clear();
    if (!seats) { H.push(0, seat); key[seat] = 0; stamp[seat] = t; }
    else for (const s of seats) if (stamp[s] === own) { H.push(0, s); key[s] = 0; stamp[s] = t; }   // (each seat on the group's land)
    while (H.n) {
        const k = H.k[0], b = H.pop();
        if (k > key[b]) continue;
        out[b] = k;
        for (let e = g.off[b]; e < g.off[b + 1]; e++) {
            const q = g.to[e];
            if (stamp[q] !== own && stamp[q] !== t) continue;
            const d = k + g.days[e];
            if (stamp[q] === own || d < key[q]) { stamp[q] = t; key[q] = d; H.push(d, q); }
        }
    }
    // (an exclave: the straight line at cart speed, or, with a hull, both on a coast and within its leg, at its sailing
    // speed: land held over the sea, sea.js)
    const coastal = st.B.kinds && st.R.tSea && st.R.tSea[r] > 0 ? st.B.kinds[seat] & COAST : 0, leg = legOf(st, r), sail = sailOf(st, r);
    for (let i = 0; i < m; i++) {
        const b = members[i];
        if (out[b] !== Infinity) continue;
        const km = arcKm(B.lat[seat], B.lon[seat], B.lat[b], B.lon[b]);
        out[b] = km / (coastal && st.B.kinds[b] & COAST && km <= leg ? Math.max(st.K.CART_KM, sail) : st.K.CART_KM);
    }
}

let buf = new Int32Array(1024), m = 0;
const add = b => { if (m === buf.length) { const a = new Int32Array(2 * m); a.set(buf); buf = a; } buf[m++] = b; };

/** Bring every dirty realm's distances up to date. The dirty realms are kept in a list as they are marked (state.js
 *  markDirty; 2026-11-30: scanning every living realm for the flag, about 50,000 times in 2,000 years, was most of
 *  this). Each walk writes only its own realm's baronies (distH) or its group's (distC), so their order changes nothing. */
export function refreshDistances(st) {
    const R = st.R, bar = st.bar, D = st.dirty;
    for (let i = 0; i < D.n; i++) {
        const r = D.a[i];
        if (!R.dirty[r]) continue;
        R.dirty[r] = 0;
        if (!R.alive[r] || R.count[r] <= 0 && R.vHead[r] < 0) continue;
        m = 0;
        for (let b = R.head[r]; b >= 0; b = bar.next[b]) add(b);
        if (m) walk(st, r, buf, m, bar.distH);
        if (R.liege[r] < 0) {
            m = 0;
            const seats = [];
            group(st, r, x => { seats.push(R.seat[x]); for (let b = R.head[x]; b >= 0; b = bar.next[b]) add(b); });
            walk(st, r, buf, m, bar.distC);
            if (st.F['war.chain']) walk(st, r, buf, m, bar.distS, seats);   // (only read with the feature on)
        }
    }
    D.n = 0;
}
