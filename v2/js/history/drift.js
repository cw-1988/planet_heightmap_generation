// The drift engine (cultures/README.md, "One engine, used twice"): one piece of code for cultures now and faiths later.
// Each barony holds a version of its group (a culture, a faith) as a point (x, y) on two axes. Every run it takes a
// small random step, sqrt(dt) × rate (a random walk, so the spread grows with the square root of the years), and is
// pulled towards the versions it touches within the same group, weighted by people × prestige (1 + wCourt × court[b],
// court[b] the share of the barony's rulers, by grip, who keep the same group at court: the caller's). Pull across a
// top realm's border is weakened (pullBorder), so shared rule holds a group together and splits fall along old
// borders; an optional cut(b, a) weakens it further (religion: the culture gap between the two baronies, GAP_CUT).
// Between groups nothing pulls: two peoples side by side would otherwise average into one and nothing would ever split.
//
// Decide, then join: new versions go to scratch arrays in barony chunks (each reading only the old ones), then are
// copied back. Everything is per barony and per year: baronies are fixed in size (km), so it is scale invariant.

import { exp } from './math.js';
import { job, par, serial, scratch } from './jobs.js';
import { roll } from './roll.js';
import { topsOf, topsLive } from './state.js';

const SQRT3 = 1.7320508075688772;

// decide (a: f, step, wCourt, pullBorder, w): each barony's new version into st.scratch.dx/dy, reading only the old
// ones. The arrays stepped are st.scratch.dId, dX, dY, dCourt (the caller's, set each run); cut, a function, only
// on this thread (st.scratch.dCut: drift() then runs it serially).
const STEP = job('drift', (st, a, lo, hi) => {
    const { B, bar } = st, g = B.graph, S = st.scratch, topOf = S.tops, sx = S.dx, sy = S.dy;
    const id = S.dId, x = S.dX, y = S.dY, court = S.dCourt, cut = S.dCut, rate = S.dRate || null;
    const f = a[0], step = a[1], wCourt = a[2], pullBorder = a[3], w = a[4];
    for (let b = lo; b < hi; b++) {
        const c = id[b];
        sx[b] = x[b]; sy[b] = y[b];
        if (c < 0 || !(bar.people[b] > 0)) continue;
        const h = bar.holder[b], t = h >= 0 ? topOf[h] : -1;
        let W = 0, Wk = 0, mx = 0, my = 0;
        for (let e = g.off[b]; e < g.off[b + 1]; e++) {
            const q = g.to[e];
            if (id[q] !== c || !(bar.people[q] > 0)) continue;
            const hq = bar.holder[q], wq = bar.people[q] * (1 + wCourt * court[q]), k = (hq >= 0 && topOf[hq] === t ? 1 : pullBorder) * (cut ? cut(b, q) : 1);
            W += wq; Wk += wq * k; mx += wq * k * x[q]; my += wq * k * y[q];
        }
        let nx = x[b], ny = y[b];
        if (Wk > 0) { const s = f * Wk / W; nx += s * (mx / Wk - nx); ny += s * (my / Wk - ny); }
        // (the holder's techs' rate on the random step, at least half: culture_drift, a written canon, a court tongue)
        const sb = rate && h >= 0 ? step * Math.max(0.5, rate[h]) : step;
        nx += sb * (2 * roll(st.seed, st.m, w, b, 0) - 1);
        ny += sb * (2 * roll(st.seed, st.m, w, b, 1) - 1);
        sx[b] = nx; sy[b] = ny;
    }
});

/** Steps the versions of `id` (bar arrays id, x, y) one run of dt years.
 *  o: { id, x, y, court (barony → 0–1, its rulers' share keeping its group), w (a what()), pull, pullBorder, wCourt,
 *       rate, cut? ((b, a) → 0–1, × on a's pull on b), rateOf? (realm → × on rate, read by each barony's holder) } */
export function drift(st, ctx, dt, o) {
    const n = st.n, { id, x, y, court, w } = o;
    st.scratch ??= {};
    st.scratch.tops = topsLive(st, st.scratch.tops);
    const sx = scratch(st, 'dx', Float32Array, n), sy = scratch(st, 'dy', Float32Array, n);
    Object.assign(st.scratch, { dId: id, dX: x, dY: y, dCourt: court, dCut: o.cut || null, dRate: o.rateOf || null });
    const f = 1 - exp(-dt * o.pull), step = o.rate * Math.sqrt(dt) * SQRT3;
    (o.cut ? serial : par)(st, ctx, STEP, n, [f, step, o.wCourt, o.pullBorder, w]);
    x.set(sx); y.set(sy);   // (join)
}
