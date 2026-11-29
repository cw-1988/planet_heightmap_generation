// Spreading (stub, build.md, decided 2026-11-28): the only way people move in the skeleton. An empty barony beside a
// settled one gets SETTLE_PEOPLE settlers from it once farming has had time to cross between their seats
// (km / FRONT_KM_PER_YEAR years after the source was settled), if the source has them to spare: here, at least
// 2 × SETTLE_PEOPLE, so it keeps as many as it sends. The new village joins its mother realm if within its reach, else
// stands alone with a kin tie (vassals.md, "A new village and its mother"). The settlers bring their culture, its version too.
//
// Arrivals wait in a heap by month; a source arms one neighbour at a time once it has people to spare, the one whose
// land feeds the most at the first techniques (st.cap: a riverbank's strip counts, baronies.js riverside), and arms
// the next once that one is settled; an arrival whose source has none then tries again a year later. Owner,
// 2026-11-29: settlers passed the riverbanks by, since a source armed every neighbour at once and the nearest seat
// came first. Pushes happen in barony order, so ties pop the same way every run.

import { newRealm, setHolder, chronicle, CHRONICLE } from '../state.js';
import { refreshDistances } from '../dist.js';

const RETRY = 12;   // months before an arrival tries again (fixed)

export default {
    id: 'spreading', phase: 'land', requires: [], world: ['people'],
    run(st) {
        const { B, K, bar, R } = st, g = B.graph, spare = 2 * K.SETTLE_PEOPLE;
        // arm: settled baronies that now have people to spare (a short list, in barony order)
        const W = st.waiting, keep = [];
        const list = Array.from(W.a.subarray(0, W.n)).sort((x, y) => x - y);
        W.n = 0;
        for (let i = 0; i < list.length; i++) {
            const a = list[i];
            if ((i && list[i - 1] === a) || bar.holder[a] < 0) continue;
            if (bar.people[a] < spare) { keep.push(a); continue; }
            // (the richest empty neighbour, ties to the lowest barony)
            let to = -1, te = -1;
            for (let e = g.off[a]; e < g.off[a + 1]; e++) {
                const b = g.to[e];
                if (bar.settled[b] >= 0 || st.cap[b] < K.SETTLE_PEOPLE) continue;
                if (to < 0 || st.cap[b] > st.cap[to]) { to = b; te = e; }
            }
            if (to < 0) continue;
            const at = Math.max(st.m, Math.ceil(bar.settled[a] + 12 * st.km[te] / K.FRONT_KM_PER_YEAR));
            st.heap.push(at, st.src.n); st.src.push(a); st.dst.push(to);
        }
        for (const a of keep) W.push(a);
        // arrive
        if (st.heap.n && st.heap.k[0] <= st.m) refreshDistances(st);
        while (st.heap.n && st.heap.k[0] <= st.m) {
            const i = st.heap.pop(), a = st.src.a[i], b = st.dst.a[i];
            if (bar.settled[b] >= 0) { W.push(a); continue; }   // (taken by others: the source picks again)
            if (bar.holder[a] < 0 || bar.people[a] < spare) { st.heap.push(st.m + RETRY, i); continue; }
            bar.people[a] -= K.SETTLE_PEOPLE; bar.people[b] = K.SETTLE_PEOPLE; bar.settled[b] = st.m; bar.from[b] = a;
            bar.cult[b] = bar.cult[a]; bar.lx[b] = bar.lx[a]; bar.ly[b] = bar.ly[a]; st.cultMoved.push(b);   // (the settlers' culture)
            const M = bar.holder[a];
            let days = Infinity;
            for (let e = g.off[a]; e < g.off[a + 1]; e++) if (g.to[e] === b) { days = bar.distH[a] + g.days[e]; break; }
            if (days <= K.ADMIN_DAYS * K.ADMIN_REACH) setHolder(st, b, M);
            else {
                const r = newRealm(st, b);
                setHolder(st, b, r);
                R.kin[r] = M; R.kinUntil[r] = st.m + Math.round(12 * K.KIN_YEARS);
                chronicle(st, CHRONICLE.FOUNDED, r, M, 1);
            }
            W.push(b); W.push(a);   // (the new village arms its own; the source its next)
        }
    },
};
