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
import { chunks } from './tick.js';
import { roll } from './roll.js';
import { topsOf, topsLive } from './state.js';

const SQRT3 = 1.7320508075688772;
const scratch = new WeakMap();
let tops = null;   // (each realm's top, by id: topsLive's)

/** Steps the versions of `id` (bar arrays id, x, y) one run of dt years.
 *  o: { id, x, y, court (barony → 0–1, its rulers' share keeping its group), w (a what()), pull, pullBorder, wCourt,
 *       rate, cut? ((b, a) → 0–1, × on a's pull on b) } */
export function drift(st, ctx, dt, o) {
    const { B, bar, R } = st, g = B.graph, n = st.n;
    const { id, x, y, court, w } = o;
    let S = scratch.get(st);
    if (!S || S.x.length !== n) scratch.set(st, S = { x: new Float32Array(n), y: new Float32Array(n) });
    const topOf = tops = topsLive(st, tops);
    const f = 1 - exp(-dt * o.pull), step = o.rate * Math.sqrt(dt) * SQRT3;
    const weight = b => bar.people[b] * (1 + o.wCourt * court[b]);
    chunks(ctx, n, (lo, hi) => {
        for (let b = lo; b < hi; b++) {
            const c = id[b];
            S.x[b] = x[b]; S.y[b] = y[b];
            if (c < 0 || !(bar.people[b] > 0)) continue;
            const h = bar.holder[b], t = h >= 0 ? topOf[h] : -1;
            let W = 0, Wk = 0, mx = 0, my = 0;
            for (let e = g.off[b]; e < g.off[b + 1]; e++) {
                const a = g.to[e];
                if (id[a] !== c || !(bar.people[a] > 0)) continue;
                const ha = bar.holder[a], wa = weight(a), k = (ha >= 0 && topOf[ha] === t ? 1 : o.pullBorder) * (o.cut ? o.cut(b, a) : 1);
                W += wa; Wk += wa * k; mx += wa * k * x[a]; my += wa * k * y[a];
            }
            let nx = x[b], ny = y[b];
            if (Wk > 0) { const s = f * Wk / W; nx += s * (mx / Wk - nx); ny += s * (my / Wk - ny); }
            nx += step * (2 * roll(st.seed, st.m, w, b, 0) - 1);
            ny += step * (2 * roll(st.seed, st.m, w, b, 1) - 1);
            S.x[b] = nx; S.y[b] = ny;
        }
    });
    x.set(S.x); y.set(S.y);   // (join)
}
