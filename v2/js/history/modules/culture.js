// Culture (cultures/README.md, "The first build", decided 2026-11-29): one culture per barony (SHARE_SLOTS = 1), and
// only the language axis drifts, as a point (lx, ly) in its culture's own space (drift.js). Seeded peoples start at
// the origin (seed-peoples.js); settlers bring their barony's culture and version (spreading.js).
//   court:  each realm keeps its court's culture and version (R.cult, clx, cly): its seat's, while the seat keeps the
//           court's culture. A ruler can switch to the core's culture at crowning (adoptCulture, from succession.js).
//           Its prestige reaches each barony through every ruler up the chain, by grip (grip.js, courtShare).
//   split:  once a decade, each culture's anchor is its versions' people-weighted mean. Baronies farther than
//           SPLIT_DIST from it, grouped by adjacency, become a new people when a group holds SPLIT_MIN people and less
//           than half the culture's (the larger part stays the old people). The new people's versions are centred on
//           their own mean; a realm seated in it takes it up at court.
// The gap between two versions (cultureGap) is what mismatch (meters.js) and the vassal bond (war.js) read: 1 across
// a culture line, else the distance over SPLIT_DIST.

import { drift } from '../drift.js';
import { courtShare } from '../grip.js';
import { roll, what } from '../roll.js';
import { chronicle, CHRONICLE, CULTURE_ROW } from '../state.js';

const W_DRIFT = what('drift'), W_NATIVE = what('native');
const DECADE = 120;

/** The gap between two versions, 0 (the same) to 1 (another people). */
export const cultureGap = (K, cA, xA, yA, cB, xB, yB) => cA !== cB ? 1 : Math.min(1, Math.hypot(xA - xB, yA - yB) / K.SPLIT_DIST);

export default {
    id: 'culture', phase: 'world', requires: [], world: [],
    run(st, ctx, dt) {
        const { K, bar, R } = st;
        drift(st, ctx, dt, { id: bar.cult, x: bar.lx, y: bar.ly, court: courtShare(st, bar.cult, R.cult, ctx), w: W_DRIFT,
            pull: K.PULL, pullBorder: K.PULL_BORDER, wCourt: K.W_COURT, rate: K.DRIFT, rateOf: R.tDrift || null });
        courts(st);
        const every = Math.round(dt * 12);
        if (Math.floor(st.m / DECADE) !== Math.floor((st.m - every) / DECADE)) split(st);
    },
};

/** Each living realm's court version follows its seat while the seat keeps the court's culture. */
function courts(st) {
    const { bar, R } = st;
    for (let i = 0; i < st.live.n; i++) {
        const r = st.live.a[i];
        if (!R.alive[r]) continue;
        const s = R.seat[r];
        if (bar.cult[s] === R.cult[r]) { R.clx[r] = bar.lx[s]; R.cly[r] = bar.ly[s]; }
    }
}

function split(st) {
    const { K, B, bar, R } = st, g = B.graph, n = st.n, C = st.cultures.n / CULTURE_ROW;
    const P = new Float64Array(C), X = new Float64Array(C), Y = new Float64Array(C);
    for (let b = 0; b < n; b++) {
        const c = bar.cult[b], p = bar.people[b];
        if (c < 0 || !(p > 0)) continue;
        P[c] += p; X[c] += p * bar.lx[b]; Y[c] += p * bar.ly[b];
    }
    for (let c = 0; c < C; c++) if (P[c] > 0) { X[c] /= P[c]; Y[c] /= P[c]; }
    const far = new Uint8Array(n);
    for (let b = 0; b < n; b++) {
        const c = bar.cult[b];
        if (c >= 0 && bar.people[b] > 0 && Math.hypot(bar.lx[b] - X[c], bar.ly[b] - Y[c]) > K.SPLIT_DIST) far[b] = 1;
    }
    // groups by adjacency within one culture, in barony order
    const seen = new Uint8Array(n), stack = [], members = [];
    for (let b0 = 0; b0 < n; b0++) {
        if (!far[b0] || seen[b0]) continue;
        const c = bar.cult[b0];
        members.length = 0; stack.push(b0); seen[b0] = 1;
        let people = 0, mx = 0, my = 0, home = b0;
        while (stack.length) {
            const b = stack.pop();
            members.push(b);
            const p = bar.people[b];
            people += p; mx += p * bar.lx[b]; my += p * bar.ly[b];
            if (p > bar.people[home] || (p === bar.people[home] && b < home)) home = b;
            for (let e = g.off[b]; e < g.off[b + 1]; e++) {
                const a = g.to[e];
                if (far[a] && !seen[a] && bar.cult[a] === c) { seen[a] = 1; stack.push(a); }
            }
        }
        if (people < K.SPLIT_MIN || 2 * people >= P[c]) continue;
        const k = st.cultures.n / CULTURE_ROW;
        st.cultures.push(st.m, c, home);
        mx /= people; my /= people;
        members.sort((u, v) => u - v);
        for (const b of members) { bar.cult[b] = k; bar.lx[b] -= mx; bar.ly[b] -= my; st.cultMoved.push(b); }
        for (let i = 0; i < st.live.n; i++) {
            const r = st.live.a[i], s = R.seat[r];
            if (R.alive[r] && bar.cult[s] === k && R.cult[r] === c) { R.cult[r] = k; R.clx[r] = bar.lx[s]; R.cly[r] = bar.ly[s]; }
        }
        chronicle(st, CHRONICLE.PEOPLE, k, c, home);
    }
}

/** At a crowning (succession.js): realm r's new ruler may take up the culture of most of its own baronies (its core),
 *  the more likely the less of the core shares the court's: NATIVE × (1 − the court culture's share) / (1 + W_COURT). */
export function adoptCulture(st, r) {
    const { K, bar, R } = st;
    const by = new Map();
    let all = 0;
    for (let b = R.head[r]; b >= 0; b = bar.next[b]) {
        const c = bar.cult[b], p = bar.people[b];
        if (c < 0 || !(p > 0)) continue;
        by.set(c, (by.get(c) || 0) + p); all += p;
    }
    if (!(all > 0)) return;
    let L = -1, best = -1;
    for (const [c, p] of by) if (p > best || (p === best && c < L)) { L = c; best = p; }
    const was = R.cult[r];
    if (L === was) return;
    const own = (by.get(was) || 0) / all;
    if (roll(st.seed, st.m, W_NATIVE, r) >= K.NATIVE * (1 - own) / (1 + K.W_COURT)) return;
    let x = 0, y = 0;
    for (let b = R.head[r]; b >= 0; b = bar.next[b]) if (bar.cult[b] === L && bar.people[b] > 0) { x += bar.people[b] * bar.lx[b]; y += bar.people[b] * bar.ly[b]; }
    R.cult[r] = L; R.clx[r] = x / best; R.cly[r] = y / best;
    chronicle(st, CHRONICLE.ADOPTED, r, was, L);
}
