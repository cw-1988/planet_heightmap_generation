// The peoples, seeded once at month 0 (realms/seeding.md): all equal, each a random barony weighted by what its land
// feeds with the first techniques (st.cap), at least PEOPLE_GAP_DAYS of travel from every seed already placed, until no
// candidate is left. Only land the ice-age foragers reached is seeded (baronies.js iceAgeLands, the peopling pass): the
// landmass of the first seed, the cradle, and every ice-age landmass of PEOPLING_CRADLE_KM2 or more, each reached from a
// cradle of its own in a crossing no one recorded. Each seed is START_PEOPLE people and an independent village polity,
// farming from the start, and a culture of its own (cultures/README.md, "Where cultures start"), its language at the origin of its own space.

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
        // (the first seed is the cradle: its ice-age landmass is peopled, and so is every one of PEOPLING_CRADLE_KM2 or
        // more; the rest waits for boats; seeding.md)
        if (k === 0 && B.iceAge) {
            const km2 = new Map();
            for (let b = 0; b < n; b++) km2.set(B.iceAge[b], (km2.get(B.iceAge[b]) || 0) + B.area[b]);
            for (let b = 0; b < n; b++) if (B.iceAge[b] !== B.iceAge[s] && !(km2.get(B.iceAge[b]) >= K.PEOPLING_CRADLE_KM2)) open[b] = 0;
        }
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
