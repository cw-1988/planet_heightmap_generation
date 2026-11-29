// Food (stub, build.md): the harvest against need, each barony's cap (st.cap: the first techniques' potential × FIELD_SHARE) over its people, the
// people's meter's food input. No weather, stores or famine yet: a barony is short of food only when war or growth
// past the land (never in Phase 1) leaves it so. Kept at 0…FOOD_MAX, where more food stops mattering.

import { chunks } from '../tick.js';

const FOOD_MAX = 2;   // (fixed: twice what the people need is plenty)

export default {
    id: 'food', phase: 'land', requires: [], world: ['people'],
    run(st, ctx) {
        const { bar } = st;
        chunks(ctx, st.n, (lo, hi) => {
            for (let b = lo; b < hi; b++) {
                const p = bar.people[b];
                bar.food[b] = p > 0 ? Math.min(FOOD_MAX, st.cap[b] / p) : 0;
            }
        });
    },
};
