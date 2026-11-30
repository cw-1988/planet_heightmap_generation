// The peoples, seeded once at month 0 (realms/seeding.md): all equal, each a random barony weighted by what its land
// feeds with the first techniques (st.cap), at least PEOPLE_GAP_DAYS of travel from every seed already placed, until no
// candidate is left. The first is the cradle, and only land the ice-age foragers reached from it is seeded: the cradle's
// landmass in the last ice age (baronies.js iceAgeLands, the peopling pass). Each is START_PEOPLE people and an independent village polity, farming from the start,
// and a culture of its own (cultures/README.md, "Where cultures start"), its language at the origin of its own space.

import { Heap } from './heap.js';
import { roll, what } from './roll.js';
import { newRealm, setHolder, chronicle, CHRONICLE, CULTURE_ROW } from './state.js';

export function seedPeoples(st) {
    const { B, K, bar } = st, g = B.graph, n = st.n;
    const open = new Uint8Array(n);
    for (let b = 0; b < n; b++) if (st.cap[b] >= K.START_PEOPLE) open[b] = 1;
    const near = new Float64Array(n).fill(Infinity), H = new Heap(1 << 12), W = what('seed-people');
    const seeds = [];
    for (let k = 0; ; k++) {
        let sum = 0;
        for (let b = 0; b < n; b++) if (open[b]) sum += st.cap[b];
        if (!(sum > 0)) break;
        let u = roll(st.seed, 0, W, k) * sum, s = -1;
        for (let b = 0; b < n; b++) if (open[b]) { s = b; u -= st.cap[b]; if (u < 0) break; }
        seeds.push(s);
        // (the first seed is the cradle: only its ice-age landmass is peopled, the rest waits for boats; seeding.md)
        if (k === 0 && B.iceAge) for (let b = 0; b < n; b++) if (B.iceAge[b] !== B.iceAge[s]) open[b] = 0;
        // close every candidate within the gap
        H.clear(); near[s] = 0; H.push(0, s);
        while (H.n) {
            const d = H.k[0], b = H.pop();
            if (d > near[b]) continue;
            open[b] = 0;
            for (let e = g.off[b]; e < g.off[b + 1]; e++) {
                const q = g.to[e], x = d + g.days[e];
                if (x < K.PEOPLE_GAP_DAYS && x < near[q]) { near[q] = x; H.push(x, q); }
            }
        }
    }
    for (const s of seeds) {
        bar.cult[s] = st.cultures.n / CULTURE_ROW; bar.lx[s] = bar.ly[s] = 0;
        st.cultures.push(0, -1, s);
        const r = newRealm(st, s);
        setHolder(st, s, r);
        bar.people[s] = K.START_PEOPLE; bar.settled[s] = 0;
        chronicle(st, CHRONICLE.FOUNDED, r, -1, 1);
        st.waiting.push(s);
    }
    return seeds;
}
