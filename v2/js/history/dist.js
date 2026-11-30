// Travel days from each realm's seat to its baronies (distH) and from the top realm's seat to every barony of its group,
// vassals' too (distC), over the barony graph and only through the realm's own land. Kept up to date lazily: a realm
// whose land or vassals changed is marked dirty and is walked again, in id order, the next time a module needs it.
// A barony its realm can't reach over its own land (an exclave) counts the straight line at cart speed.

import { Heap } from './heap.js';
import { arcKm } from './math.js';
import { group } from './state.js';

const H = new Heap(1 << 12);
let stamp = null, tag = 0, key = null;

function walk(st, r, members, out) {
    const { B, bar } = st, g = B.graph, seat = st.R.seat[r];
    if (!stamp || stamp.length !== st.n) { stamp = new Int32Array(st.n); key = new Float64Array(st.n); tag = 0; }
    const t = ++tag, own = ++tag;
    for (const b of members) { stamp[b] = own; out[b] = Infinity; }
    H.clear(); H.push(0, seat); key[seat] = 0; stamp[seat] = t;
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
    for (const b of members) if (out[b] === Infinity) out[b] = arcKm(B.lat[seat], B.lon[seat], B.lat[b], B.lon[b]) / st.K.CART_KM;
}

/** Bring every dirty realm's distances up to date. */
export function refreshDistances(st) {
    const R = st.R, bar = st.bar, live = st.live;
    for (let i = 0; i < live.n; i++) {
        const r = live.a[i];
        if (!R.dirty[r]) continue;
        R.dirty[r] = 0;
        if (!R.alive[r] || R.count[r] <= 0 && R.vHead[r] < 0) continue;
        const own = [];
        for (let b = R.head[r]; b >= 0; b = bar.next[b]) own.push(b);
        if (own.length) walk(st, r, own, bar.distH);
        if (R.liege[r] < 0) {
            const all = [];
            group(st, r, x => { for (let b = R.head[x]; b >= 0; b = bar.next[b]) all.push(b); });
            walk(st, r, all, bar.distC);
        }
    }
}
