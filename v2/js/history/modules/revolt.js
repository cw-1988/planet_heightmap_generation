// A crude revolt (build.md; meters.md "Bands" and "Banners"; order.md "Lords' revolt"). A barony can rise when its
// people sit in the revolt band (H ≤ −80) and can organise: a local lord in unrest or revolt (the lords' meter ≤ −50)
// raises the banner, strength = the barony's people × how deep the lords' meter sits (−H / 100). Rising baronies of one
// realm that touch share the banner and rise together; the revolt needs Σ banners ≥ BANNER_MIN. Its yearly chance is
// REVOLT_P × depth, depth = how far the people's meter sits into the revolt band (0…1, people-weighted). When it fires
// it wins (no crushing or buying off yet): the baronies break away as a new realm, seated at the most populous one. A
// realm's own seat never rises against itself (that would be a change of ruler, a later phase).

import { exp, ln } from '../math.js';
import { roll, what } from '../roll.js';
import { job, par, scratch } from '../jobs.js';
import { newRealm, setHolder, chronicle, CHRONICLE, fall } from '../state.js';

const W_REVOLT = what('revolt');
export const PEOPLE_BAND = -80, LORDS_BAND = -50;   // (the band edges, meters.md)

// decide: each barony flags itself, st.scratch.up[b]
const FLAG = job('revolt', (st, a, lo, hi) => {
    const { R, bar } = st, up = st.scratch.up;
    for (let b = lo; b < hi; b++) {
        const h = bar.holder[b];
        up[b] = h >= 0 && R.count[h] > 1 && R.seat[h] !== b && bar.pH[b] <= PEOPLE_BAND && bar.lH[b] <= LORDS_BAND ? 1 : 0;
    }
});

export default {
    id: 'revolt', phase: 'events', requires: [], world: [],
    run(st, ctx, dt) {
        const { K, R, bar, B } = st, g = B.graph;
        scratch(st, 'up', Uint8Array, st.n);
        par(st, ctx, FLAG, st.n);
        const up = st.scratch.up;
        // join: the risings, each a touching cluster within one realm, from its lowest barony
        const seen = new Uint8Array(st.n);
        for (let s = 0; s < st.n; s++) {
            if (!up[s] || seen[s]) continue;
            const h = bar.holder[s], members = [s];
            seen[s] = 1;
            for (let i = 0; i < members.length; i++) {
                const b = members[i];
                for (let e = g.off[b]; e < g.off[b + 1]; e++) { const c = g.to[e]; if (up[c] && !seen[c] && bar.holder[c] === h) { seen[c] = 1; members.push(c); } }
            }
            let banner = 0, people = 0, deep = 0;
            for (const b of members) {
                const p = bar.people[b];
                banner += p * -bar.lH[b] / 100; people += p; deep += p * Math.min(1, (PEOPLE_BAND - bar.pH[b]) / (100 + PEOPLE_BAND));
            }
            if (banner < K.BANNER_MIN || !(people > 0)) continue;
            const yearly = Math.min(1, K.REVOLT_P * deep / people), p = yearly >= 1 ? 1 : 1 - exp(dt * ln(1 - yearly));
            if (roll(st.seed, st.m, W_REVOLT, s) >= p) continue;
            let seat = members[0];
            for (const b of members) if (bar.people[b] > bar.people[seat] || bar.people[b] === bar.people[seat] && b < seat) seat = b;
            const r = newRealm(st, seat);
            for (const b of members) setHolder(st, b, r);
            chronicle(st, CHRONICLE.SPLIT, r, h, members.length);
            if (R.count[h] <= 0) fall(st, h, r, 1);
        }
    },
};
