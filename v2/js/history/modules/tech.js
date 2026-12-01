// Tech, the groundwork (tech/README.md; each module's techs in the pack's techs/<module>.tsv, techs.js). On its cadence
// every living realm may learn each tech it doesn't know yet but could (all of `needs` known, one of `needs_any` if it
// has any, its own land holding what `discover` names). Each such tech's yearly odds have two parts, added:
//   inventing: TECH_PACE × the tech's invent class rate (RATE_*) × the realm's people / TECH_PEOPLE
//   copying:   TECH_PACE × the tech's spread class rate (COPY_*), if a realm across one of its borders knows it
// Copying is added, not a multiplier on inventing as the README has it (1 + CONTACT_MAX): times a `once` tech's tiny
// rate, contact could never carry the stirrup or paper across a continent. To be confirmed by the owner (CHANGELOG
// 2026-12-01).
//
// A learned tech raises its realm's multipliers (techs.js TECH_FIELDS) where its module is on: the farmers' and the
// herders' cap (population, food), the reach of its rule (meters, spreading, war's demands) and its army and walls (war).
// The starting kit, Cultivation and Herding, raises nothing: the first techniques are already in FIELD_SHARE.
// A new realm takes its techs from the realm it came from (state.js newRealm). No barony keeps techs of its own yet,
// and nothing is forgotten (fragile techs, tech/README.md, come later).
//
// Decide, then join: every realm rolls against the words as they stood before anyone learned this round (on the pool's
// helpers, jobs.js), and the learned bits are set after all have rolled, in st.live's order. A realm rolls once against the sum of its techs'
// odds (whether it learns anything), and if it hits, once more for which (by each one's share), again with what is left
// until it misses: the same odds as a roll per tech, at two rolls a realm instead of one per tech it could learn (a
// roll per tech made the module a third of the run). The techs a realm could learn now are kept per realm, worked out
// again only when it learns or its ground changes.

import { roll, what } from '../roll.js';
import { chronicle, CHRONICLE } from '../state.js';
import { TECH_FIELDS } from '../techs.js';
import { exp } from '../math.js';
import { job, par, scratch } from '../jobs.js';

const W_TECH = what('tech');
const START = ['cultivation', 'herding'];   // (the starting kit: its effects are already in FIELD_SHARE)
let coast = new Uint8Array(0), near = new Int32Array(0);

/** Realm r learns tech j (its bit and its multipliers; the chronicle if no one knew it before). */
export function learn(st, r, j) {
    const R = st.R, T = st.T, w = st.tk[j >> 5];
    if ((R[w][r] >>> (j & 31)) & 1) return;
    R[w][r] |= 1 << (j & 31);
    if (st.techFirst[j] < 0) { st.techFirst[j] = st.m; if (st.m > 0) chronicle(st, CHRONICLE.INVENTED, r, j, 0); }
    if (START.includes(T.list[j].id)) return;
    for (const a of T.adds[j]) if (st.on[a.module]) R[TECH_FIELDS[a.f]][r] = Math.max(0.1, R[TECH_FIELDS[a.f]][r] + a.steps * st.K.TECH_STEP + a.pct);
}

/** A seeded people's techs: Cultivation, and Herding where its seat's land is for herds (seed-peoples.js). */
export function startTechs(st, r, seat) {
    if (!st.T) return;
    for (const id of START) {
        const j = st.T.index.get(id);
        if (j !== undefined && (id === 'cultivation' || st.B.way[seat] === 2)) learn(st, r, j);
    }
}

// (kept between rounds on each thread, never part of the state: each realm's techs it could learn now, worked out again whenever its
// known words or its ground differ from the copy kept with them, so a keyframe restored or another run needs no reset)
const cache = { T: null, size: 0, known: null, ground: null, ready: null };
function fit(T, size) {
    const c = cache, W = T.W;
    if (c.T === T && c.size >= size) return;
    const known = new Int32Array(size * W), ground = new Uint8Array(size).fill(255), ready = new Int32Array(size * W);
    if (c.T === T) { known.set(c.known); ground.set(c.ground); ready.set(c.ready); }
    Object.assign(c, { T, size, known, ground, ready });
}
function readyOf(T, words, r, g) {
    const W = T.W, c = cache;
    let same = c.ground[r] === g;
    for (let k = 0; same && k < W; k++) if (c.known[r * W + k] !== words[k][r]) same = false;
    if (same) return;
    c.ground[r] = g;
    for (let k = 0; k < W; k++) { c.known[r * W + k] = words[k][r]; c.ready[r * W + k] = 0; }
    for (let j = 0; j < T.n; j++) {
        if ((c.known[r * W + (j >> 5)] >>> (j & 31)) & 1 || (T.discover[j] & g) !== T.discover[j]) continue;
        let ok = true, anyOk = !T.hasAny[j];
        for (let k = 0; k < W; k++) {
            const w = c.known[r * W + k];
            if ((T.needs[j * W + k] & w) !== T.needs[j * W + k]) { ok = false; break; }
            if (T.any[j * W + k] & w) anyOk = true;
        }
        if (ok && anyOk) c.ready[r * W + (j >> 5)] |= 1 << (j & 31);
    }
}

const PICKS = 4;   // (the most techs a realm learns in one round; at the odds a round gives, more is never reached)

// decide, over the living realms (st.live's places): each realm's odds of learning anything (the sum over the techs it
// could learn now, copying those a realm across its borders knows); one roll for whether, one for which, again until it
// misses. Writes its picks into st.scratch.techPick at its own place. a: dt; scratch: techPeople, techLand (per realm)
const DECIDE = job('tech', (st, a, lo, hi) => {
    const T = st.T, { K, bar, R } = st, g = st.B.graph, W = T.W, dt = a[0], c = cache;
    const words = st.tk.map(w => R[w]), holder = bar.holder, next = bar.next, head = R.head, off = g.off, to = g.to;   // (the realm table's lookups are slow: once a chunk)
    const people = st.scratch.techPeople, land = st.scratch.techLand, out = st.scratch.techPick, live = st.live.a;
    fit(T, R.size);
    if (near.length < W) near = new Int32Array(W);
    const pace = K.TECH_PACE, per = 1 / K.TECH_PEOPLE;
    for (let i = lo; i < hi; i++) {
        const r = live[i];
        out.fill(-1, i * PICKS, (i + 1) * PICKS);
        if (R.count[r] <= 0) continue;
        readyOf(T, words, r, land[r]);
        let any = 0;
        for (let k = 0; k < W; k++) any |= c.ready[r * W + k];
        if (!any) continue;
        // (what the realms across its borders know, ORed)
        near.fill(0);
        let last = r;   // (the neighbour just ORed in: a border runs along many edges to the same realm)
        for (let b = head[r]; b >= 0; b = next[b]) for (let e = off[b]; e < off[b + 1]; e++) {
            const q = holder[to[e]];
            if (q === last || q === r || q < 0) continue;
            last = q;
            for (let k = 0; k < W; k++) near[k] |= words[k][q];
        }
        const inv = people[r] * per;
        let left = 0;
        for (let k = 0; k < W; k++) for (let w = c.ready[r * W + k]; w; w &= w - 1) {
            const j = (k << 5) + (31 - Math.clz32(w & -w));
            left += T.rate[j] * inv + ((near[k] >>> (j & 31)) & 1 ? T.copy[j] : 0);
        }
        left *= pace;
        for (let x = 0; left > 0 && x < PICKS; x++) {
            if (roll(st.seed, st.m, W_TECH, r, 2 * x) >= 1 - exp(-left * dt)) break;
            // (which: by its share of the odds left, those already picked this round left out)
            let v = roll(st.seed, st.m, W_TECH, r, 2 * x + 1) * left, pick = -1, odds = 0;
            for (let k = 0; k < W && v >= 0; k++) for (let w = c.ready[r * W + k]; w; w &= w - 1) {
                const j = (k << 5) + (31 - Math.clz32(w & -w));
                let done = false;
                for (let y = 0; y < x; y++) if (out[i * PICKS + y] === j) { done = true; break; }
                if (done) continue;
                odds = pace * (T.rate[j] * inv + ((near[k] >>> (j & 31)) & 1 ? T.copy[j] : 0));
                pick = j; v -= odds;
                if (v < 0) break;
            }
            if (pick < 0) break;
            out[i * PICKS + x] = pick; left -= odds;
        }
    }
});

export default {
    id: 'tech', phase: 'tech', requires: [], world: [],
    run(st, ctx, dt) {
        const T = st.T;
        if (!T) return;
        const { B, bar, R } = st, g = B.graph, live = st.live, L = live.n;
        if (coast.B !== B) {   // (each barony's own ground bits, once per land: 1 farmers, 2 herders, 4 a coast)
            coast = new Uint8Array(st.n); coast.B = B;
            for (let b = 0; b < st.n; b++) {
                coast[b] = B.way[b] === 1 ? 1 : B.way[b] === 2 ? 2 : 0;
                if (g.sea) for (let e = g.off[b]; e < g.off[b + 1]; e++) if (g.sea[e]) { coast[b] |= 4; break; }
            }
        }
        // each realm's people and ground, for the helpers
        const people = scratch(st, 'techPeople', Float64Array, R.size), land = scratch(st, 'techLand', Uint8Array, R.size);
        scratch(st, 'techPick', Int32Array, L * PICKS, R.size * PICKS);
        for (let i = 0; i < L; i++) { const r = live.a[i]; people[r] = 0; land[r] = 0; }
        for (let b = 0; b < st.n; b++) { const h = bar.holder[b]; if (h >= 0) { people[h] += bar.people[b]; land[h] |= coast[b]; } }
        par(st, ctx, DECIDE, L, [dt]);
        // join: in st.live's order, each realm's techs in the order picked
        const out = st.scratch.techPick;
        for (let i = 0; i < L; i++) for (let x = 0; x < PICKS; x++) { const j = out[i * PICKS + x]; if (j < 0) break; learn(st, live.a[i], j); }
    },
};
