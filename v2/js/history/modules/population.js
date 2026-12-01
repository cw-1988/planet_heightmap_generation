// Population (stub, build.md): each settled barony's people grow towards what its land feeds with the first farming
// techniques (the Food tab's potential × FIELD_SHARE, the share cleared and worked: st.cap), logistic, at one top rate per way of life (population.md "Growth towards a
// cap": R_FARM, R_HERD, and R_FORAGE where the land feeds only gatherers). No stores, no famine yet. Closed form over
// the cadence's Δt years, so the result barely depends on the cadence.

import { exp } from '../math.js';
import { job, par } from '../jobs.js';
import { capsOf, capAt } from '../state.js';

// (a: dt)
const GROW = job('population', (st, a, lo, hi) => {
    const { B, K, bar } = st, dt = a[0], rate = [0, K.R_FARM, K.R_HERD, K.R_FORAGE], caps = capsOf(st);
    for (let b = lo; b < hi; b++) {
        const p = bar.people[b], cap = capAt(caps, b);
        if (!(p > 0) || !(cap > 0)) continue;
        const r = rate[B.way[b]] ?? K.R_FORAGE;
        bar.people[b] = cap / (1 + (cap / p - 1) * exp(-r * dt));
    }
});

export default {
    id: 'population', phase: 'land', requires: [], world: ['people'],
    run(st, ctx, dt) {
        par(st, ctx, GROW, st.n, [dt]);
    },
};
