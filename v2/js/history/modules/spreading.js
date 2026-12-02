// Spreading (stub, build.md, decided 2026-11-28): the only way people move in the skeleton. An empty barony beside a
// settled one is settled from it once farming has had time to cross between their seats (km / FRONT_KM_PER_YEAR years
// after the source was settled), and starts with SETTLE_PEOPLE. The source gives what it has beyond SETTLE_PEOPLE, up to
// that many; the rest stands for the villages the front fills inside a barony as it crosses, which the stub doesn't
// keep (decided 2026-11-30: waiting for the source to double before it could send held the front to 0.1–0.4 km a
// year, since FRONT_KM_PER_YEAR is Earth's measured front, its growth already in it). The new village joins its mother realm if within its reach, else
// stands alone with a kin tie (vassals.md, "A new village and its mother"). The settlers bring their culture, its version too.
//
// Arrivals wait in a heap by month; a source arms one neighbour at a time, the one whose land feeds the most at the
// first techniques (st.cap: a riverbank's strip counts, baronies.js riverside), and arms the next once that one is
// settled; an arrival whose source is no longer held tries again a year later. Owner,
// 2026-11-29: settlers passed the riverbanks by, since a source armed every neighbour at once and the nearest seat
// came first. Pushes happen in barony order, so ties pop the same way every run.
// Across the sea (sea.js, 2026-12-02): a coastal source can also arm an empty barony at the far end of a sea lane its
// holder's hulls can risk (legOf), the front crossing the lane's km as it would land's; the mother realm's reach then
// counts the lane's days at its sailing speed.

import { newRealm, setHolder, chronicle, CHRONICLE, reachOf, expandOf, legOf, sailOf } from '../state.js';
import { lanesOf } from '../sea.js';
import { refreshDistances } from '../dist.js';

const RETRY = 12;   // months before an arrival tries again (fixed)

export default {
    id: 'spreading', phase: 'land', requires: [], world: ['people'],
    run(st, ctx) {
        const { B, K, bar, R } = st, g = B.graph, S = K.SETTLE_PEOPLE, lane = lanesOf(st, ctx);
        // arm: settled baronies with an empty neighbour to send to (a short list, in barony order)
        const W = st.waiting;
        const list = Array.from(W.a.subarray(0, W.n)).sort((x, y) => x - y);
        W.n = 0;
        for (let i = 0; i < list.length; i++) {
            const a = list[i];
            if ((i && list[i - 1] === a) || bar.holder[a] < 0) continue;
            // (the richest empty neighbour, ties to the lowest barony)
            let to = -1, tk = 0;
            const pick = (b, km) => {
                if (bar.settled[b] >= 0 || st.cap[b] < K.SETTLE_PEOPLE) return;
                if (to < 0 || st.cap[b] > st.cap[to]) { to = b; tk = km; }
            };
            for (let e = g.off[a]; e < g.off[a + 1]; e++) pick(g.to[e], st.km[e]);
            const leg = legOf(st, bar.holder[a]);   // (and over the sea lanes its hulls can risk)
            for (let e = lane.off[a]; e < lane.off[a + 1]; e++) if (lane.km[e] <= leg) pick(lane.to[e], lane.km[e]);
            if (to < 0) continue;
            const at = Math.max(st.m, Math.ceil(bar.settled[a] + 12 * tk / K.FRONT_KM_PER_YEAR * expandOf(st, bar.holder[a])));   // (its holder's expand_cost techs)
            st.heap.push(at, st.src.n); st.src.push(a); st.dst.push(to);
        }
        // arrive
        if (st.heap.n && st.heap.k[0] <= st.m) refreshDistances(st);
        while (st.heap.n && st.heap.k[0] <= st.m) {
            const i = st.heap.pop(), a = st.src.a[i], b = st.dst.a[i];
            if (bar.settled[b] >= 0) { W.push(a); continue; }   // (taken by others: the source picks again)
            if (bar.holder[a] < 0) { st.heap.push(st.m + RETRY, i); continue; }
            bar.people[a] -= Math.min(S, Math.max(0, bar.people[a] - S)); bar.people[b] = S; bar.settled[b] = st.m; bar.from[b] = a;
            bar.cult[b] = bar.cult[a]; bar.lx[b] = bar.lx[a]; bar.ly[b] = bar.ly[a]; st.cultMoved.push(b);   // (the settlers' culture)
            const M = bar.holder[a];
            let days = Infinity;
            for (let e = g.off[a]; e < g.off[a + 1]; e++) if (g.to[e] === b) { days = bar.distH[a] + g.days[e]; break; }
            if (days === Infinity) for (let e = lane.off[a]; e < lane.off[a + 1]; e++) if (lane.to[e] === b) { days = bar.distH[a] + lane.km[e] / sailOf(st, M); break; }
            if (days <= reachOf(st, M)) setHolder(st, b, M);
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
