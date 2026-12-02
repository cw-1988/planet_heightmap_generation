// One month: the six phases in order (modules.md, "The hooks"), each running the modules whose cadence comes up this
// month. A module on cadence n runs in the months where (month + its offset) is a multiple of n, the offset fixed per
// module so the work of modules on one cadence is staggered (time.md). Decide, then join: a module's decide pass walks
// its actors in chunks, each writing only its own row or an intent; ctx.reverse walks the chunks backwards, which must
// change nothing (check-history.mjs).

import { PHASES, MODULES } from './registry.js';
import { what } from './roll.js';
import { showPeople } from './film.js';
import { pruneLive } from './state.js';

const CHUNK = 4096;

/** The modules a pack runs, phase by phase, each with its cadence and offset. */
export function plan(pack) {
    const by = PHASES.map(() => []);
    for (const m of MODULES) {
        const every = pack.modules[m.id] | 0;
        if (!every) continue;
        by[PHASES.indexOf(m.phase)].push({ m, every, offset: what(m.id) % every });
    }
    return by;
}

/** Calls f(lo, hi) over [0, n) in chunks, forwards or backwards. */
export function chunks(ctx, n, f) {
    const k = Math.ceil(n / CHUNK);
    for (let j = 0; j < k; j++) { const i = ctx.reverse ? k - 1 - j : j; f(i * CHUNK, Math.min(n, (i + 1) * CHUNK)); }
}

/** Steps the state one month. */
export function tick(st, phases, ctx) {
    // the last month's changes (the film has read them) are cleared first, so whatever came before the first month is too
    for (let i = 0; i < st.changed.n; i++) st.mark[st.changed.a[i]] = 0;
    st.changed.n = 0; st.lieged.n = 0; st.cultMoved.n = 0; st.moodMoved.n = 0; st.popMoved.n = 0; st.sickMoved.n = 0;
    pruneLive(st);
    for (const list of phases) for (const { m, every, offset } of list) {
        if ((st.m + offset) % every) continue;
        m.run(st, ctx, every / 12);
    }
    showPeople(st, ctx);
    st.m++;
}
