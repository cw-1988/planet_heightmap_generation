// Tech, the groundwork (tech/README.md; each module's techs in the pack's techs/<module>.tsv, techs.js). On its cadence
// every living realm may learn each tech it doesn't know yet but could (all of `needs` known, one of `needs_any` if it
// has any, its own land holding what `discover` names, and its people doing one of the tech's `practice`). Each such
// tech's yearly odds have two parts, added:
//   inventing: TECH_PACE × the tech's invent class rate (RATE_*) × the realm's people / TECH_PEOPLE, if one of its
//              baronies has one of the tech's kinds of `land` (none listed: anywhere)
//   copying:   TECH_PACE × the tech's spread class rate (COPY_*), if a realm across one of its borders knows it and
//              does its practice too (whatever its land: a copy ignores it); with trade reach (tTrade), also a realm
//              within TRADE_DAYS × (tTrade − 1) days of its land over the barony graph; × its spread and trade volume
// Copying is added, not a multiplier on inventing as the README has it (1 + CONTACT_MAX): times a `once` tech's tiny
// rate, contact could never carry the stirrup or paper across a continent. To be confirmed by the owner (CHANGELOG
// 2026-12-01). Since copying needs the practice on both sides, a belt of realms that doesn't do the work holds a tech
// back (owner, 2026-12-02: "it wouldn't be able to spread when a belt around that barony or that empire that has
// discovered it isn't actually using it").
//
// A realm's practices (techs.js PRACTICE_BY): foragers, farmers and herders where one of its baronies lives that way,
// fishers where one has a coast, a river or a lake, and the rest from the techs it knows (Herding adds herders, Villages
// builders, Writing scribes...). Its kinds of land: its baronies' (baronies.js landKinds), ORed.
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
import { chronicle, CHRONICLE, legOf, sailOf, markDirty } from '../state.js';
import { TECH_FIELDS, PRACTICE, LANDS } from '../techs.js';
import { lanesOf } from '../sea.js';
import { exp } from '../math.js';
import { job, par, scratch } from '../jobs.js';
import { Heap } from '../heap.js';

const W_TECH = what('tech');
const START = ['cultivation', 'herding'];   // (the starting kit: its effects are already in FIELD_SHARE)
let ground = new Uint8Array(0), near = new Int32Array(0), makers = null;
const FORAGERS = 1 << PRACTICE.indexOf('foragers'), FISHERS = 1 << PRACTICE.indexOf('fishers'), FARMERS = 1 << PRACTICE.indexOf('farmers'), HERDERS = 1 << PRACTICE.indexOf('herders');
const WET = (1 << LANDS.indexOf('coast')) | (1 << LANDS.indexOf('river')) | (1 << LANDS.indexOf('lake')), COAST = 1 << LANDS.indexOf('coast');

/** Realm r learns tech j (its bit and its multipliers; the chronicle if no one knew it before). */
export function learn(st, r, j) {
    const R = st.R, T = st.T, w = st.tk[j >> 5];
    if ((R[w][r] >>> (j & 31)) & 1) return;
    R[w][r] |= 1 << (j & 31);
    if (st.techFirst[j] < 0) { st.techFirst[j] = st.m; if (st.m > 0) chronicle(st, CHRONICLE.INVENTED, r, j, 0); }
    if (START.includes(T.list[j].id)) return;
    for (const a of T.adds[j]) {
        if (!st.on[a.module]) continue;
        const f = TECH_FIELDS[a.f], F = R[f];
        if (f === 'tRank') F[r] = Math.max(F[r], a.tier);              // (the highest tier unlocked)
        else if (f === 'tSpan' || f === 'tAid') F[r] += a.steps;        // (steps, compounded where read: spanOf, legOf)
        else if (a.level) F[r] = Math.max(F[r], a.level);               // (a hull: the best known wins)
        else F[r] = Math.max(0.1, F[r] + a.steps * st.K.TECH_STEP + a.pct);
        if (f === 'tSea' || f === 'tSail' || f === 'tAid') markDirty(st, r);   // (its overseas land's days, dist.js)
    }
}

/** A seeded people's techs: Cultivation, and Herding where its seat's land is for herds (seed-peoples.js). */
export function startTechs(st, r, seat) {
    if (!st.T) return;
    for (const id of START) {
        const j = st.T.index.get(id);
        if (j !== undefined && (id === 'cultivation' || st.B.way[seat] === 2)) learn(st, r, j);
    }
}

// (kept between rounds on each thread, never part of the state: each realm's techs it could learn now (ready) and of
// those the ones its own land lets it invent (own), worked out again whenever its known words, its practices or its
// land differ from the copy kept with them, so a keyframe restored or another run needs no reset)
const cache = { T: null, size: 0, known: null, prac: null, kinds: null, gnd: null, ready: null, own: null, by: new Map() };
function fit(T, size) {
    const c = cache, W = T.W;
    if (c.T !== T) c.by = new Map();
    if (c.T === T && c.size >= size) return;
    const known = new Int32Array(size * W), prac = new Uint32Array(size).fill(0xffffffff), kinds = new Uint32Array(size), gnd = new Uint8Array(size),
        ready = new Int32Array(size * W), own = new Int32Array(size * W);
    if (c.T === T) { known.set(c.known); prac.set(c.prac); kinds.set(c.kinds); gnd.set(c.gnd); ready.set(c.ready); own.set(c.own); }
    Object.assign(c, { T, size, known, prac, kinds, gnd, ready, own });
}
/** The techs whose practice is one of `p`'s (W words), kept per practice set. */
function doneBy(T, p) {
    let m = cache.by.get(p);
    if (m) return m;
    m = new Int32Array(T.W);
    for (let j = 0; j < T.n; j++) if (T.practice[j] & p) m[j >> 5] |= 1 << (j & 31);
    cache.by.set(p, m);
    return m;
}
/** Realm r's ready and own techs (cache), its practices `p`, its land's kinds and its ground's practices `gp` given. */
function readyOf(T, words, r, p, kinds, gp) {
    const W = T.W, c = cache;
    let same = c.prac[r] === p && c.kinds[r] === kinds && c.gnd[r] === gp;
    for (let k = 0; same && k < W; k++) if (c.known[r * W + k] !== words[k][r]) same = false;
    if (same) return;
    c.prac[r] = p; c.kinds[r] = kinds; c.gnd[r] = gp;
    // (discover's bits, techs.js DISCOVER: farmers, herders, a coast; from the ground alone, as before)
    const g = (gp & FARMERS ? 1 : 0) | (gp & HERDERS ? 2 : 0) | (kinds & COAST ? 4 : 0);
    for (let k = 0; k < W; k++) { c.known[r * W + k] = words[k][r]; c.ready[r * W + k] = 0; c.own[r * W + k] = 0; }
    for (let j = 0; j < T.n; j++) {
        if ((c.known[r * W + (j >> 5)] >>> (j & 31)) & 1 || (T.discover[j] & g) !== T.discover[j] || !(T.practice[j] & p)) continue;
        let ok = true, anyOk = !T.hasAny[j];
        for (let k = 0; k < W; k++) {
            const w = c.known[r * W + k];
            if ((T.needs[j * W + k] & w) !== T.needs[j * W + k]) { ok = false; break; }
            if (T.any[j * W + k] & w) anyOk = true;
        }
        if (!ok || !anyOk) continue;
        c.ready[r * W + (j >> 5)] |= 1 << (j & 31);
        if (!T.land[j] || T.land[j] & kinds) c.own[r * W + (j >> 5)] |= 1 << (j & 31);
    }
}

// (the trade walk's memory, on each thread: the realm a barony was last reached for and its days)
const H = new Heap(1 << 10);
let seenBy = new Int32Array(0), seenDays = new Float64Array(0), walkTag = 0;
/** Realm r's contact by trade (tTrade): the realms whose baronies lie within `days` of its own over the barony graph,
 *  through anyone's land, their practised techs ORed into near (m: the techs each practice set does, doneBy). */
function tradeContact(st, r, days, near, words, prac, T, leg, sail) {
    const { bar } = st, g = st.B.graph, holder = bar.holder, n = st.n, W = T.W, S = st.scratch, lOff = S.laneOff, lTo = S.laneTo, lKm = S.laneKm;
    if (seenBy.length < n) { seenBy = new Int32Array(n); seenDays = new Float64Array(n); walkTag = 0; }
    const t = ++walkTag;
    H.clear();
    for (let b = st.R.head[r]; b >= 0; b = bar.next[b]) { seenBy[b] = t; seenDays[b] = 0; H.push(0, b); }
    let last = r;
    while (H.n) {
        const k = H.k[0], b = H.pop();
        if (k > seenDays[b]) continue;
        const q = holder[b];
        if (q >= 0 && q !== r && q !== last) { last = q; const m = doneBy(T, prac[q]); for (let w = 0; w < W; w++) near[w] |= words[w][q] & m[w]; }
        for (let e = g.off[b]; e < g.off[b + 1]; e++) {
            const c = g.to[e], d = k + g.days[e];
            if (d > days || seenBy[c] === t && d >= seenDays[c]) continue;
            seenBy[c] = t; seenDays[c] = d; H.push(d, c);
        }
        if (lOff) for (let e = lOff[b]; e < lOff[b + 1]; e++) {   // (the sea lanes its hulls can risk, sea.js)
            const c = lTo[e], d = k + lKm[e] / sail;
            if (lKm[e] > leg || d > days || seenBy[c] === t && d >= seenDays[c]) continue;
            seenBy[c] = t; seenDays[c] = d; H.push(d, c);
        }
    }
}

const PICKS = 4;   // (the most techs a realm learns in one round; at the odds a round gives, more is never reached)

// decide, over the living realms (st.live's places): each realm's odds of learning anything (the sum over the techs it
// could learn now: inventing those its land allows, copying those a realm across its borders knows and practises); one
// roll for whether, one for which, again until it misses. Writes its picks into st.scratch.techPick at its own place.
// a: dt; scratch: techPeople, techKinds, techGround, techPrac (per realm)
const DECIDE = job('tech', (st, a, lo, hi) => {
    const T = st.T, { K, bar, R } = st, g = st.B.graph, W = T.W, dt = a[0], c = cache;
    const words = st.tk.map(w => R[w]), holder = bar.holder, next = bar.next, head = R.head, off = g.off, to = g.to;   // (the realm table's lookups are slow: once a chunk)
    const people = st.scratch.techPeople, kinds = st.scratch.techKinds, gnd = st.scratch.techGround, prac = st.scratch.techPrac;
    const out = st.scratch.techPick, live = st.live.a;
    fit(T, R.size);
    if (near.length < W) near = new Int32Array(W);
    const pace = K.TECH_PACE, per = 1 / K.TECH_PEOPLE;
    for (let i = lo; i < hi; i++) {
        const r = live[i];
        out.fill(-1, i * PICKS, (i + 1) * PICKS);
        if (R.count[r] <= 0) continue;
        readyOf(T, words, r, prac[r], kinds[r], gnd[r]);
        let any = 0;
        for (let k = 0; k < W; k++) any |= c.ready[r * W + k];
        if (!any) continue;
        // (what the realms across its borders know and practise, ORed)
        near.fill(0);
        let last = r;   // (the neighbour just ORed in: a border runs along many edges to the same realm)
        const leg = legOf(st, r), lOff = st.scratch.laneOff, lTo = st.scratch.laneTo, lKm = st.scratch.laneKm;
        const touch = q => {
            if (q === last || q === r || q < 0) return;
            last = q;
            const m = doneBy(T, prac[q]);
            for (let k = 0; k < W; k++) near[k] |= words[k][q] & m[k];
        };
        for (let b = head[r]; b >= 0; b = next[b]) {
            for (let e = off[b]; e < off[b + 1]; e++) touch(holder[to[e]]);
            if (lOff) for (let e = lOff[b]; e < lOff[b + 1]; e++) if (lKm[e] <= leg) touch(holder[lTo[e]]);   // (across a sea lane its hulls can risk)
        }
        // (its trade reach carries contact past the border: caravans, merchant colonies)
        const far = R.tTrade ? K.TRADE_DAYS * (R.tTrade[r] - 1) : 0;
        if (far > 0) tradeContact(st, r, far, near, words, prac, T, leg, sailOf(st, r));
        // (its scholarship techs raise its inventing, its spread and trade volume techs its copying: writing, printing, markets)
        const inv = people[r] * per * (R.tSchol ? R.tSchol[r] : 1), ready = c.ready, own = c.own;
        const cp = (R.tSpread ? R.tSpread[r] : 1) * (R.tVolume ? R.tVolume[r] : 1);
        // (a tech's odds: inventing where its land allows, copying where a neighbour has it in use)
        const oddsOf = (k, j) => ((own[r * W + k] >>> (j & 31)) & 1 ? T.rate[j] * inv : 0) + ((near[k] >>> (j & 31)) & 1 ? T.copy[j] * cp : 0);
        let left = 0;
        for (let k = 0; k < W; k++) for (let w = ready[r * W + k]; w; w &= w - 1) left += oddsOf(k, (k << 5) + (31 - Math.clz32(w & -w)));
        left *= pace;
        for (let x = 0; left > 0 && x < PICKS; x++) {
            if (roll(st.seed, st.m, W_TECH, r, 2 * x) >= 1 - exp(-left * dt)) break;
            // (which: by its share of the odds left, those already picked this round left out)
            let v = roll(st.seed, st.m, W_TECH, r, 2 * x + 1) * left, pick = -1, odds = 0;
            for (let k = 0; k < W && v >= 0; k++) for (let w = ready[r * W + k]; w; w &= w - 1) {
                const j = (k << 5) + (31 - Math.clz32(w & -w));
                let done = false;
                for (let y = 0; y < x; y++) if (out[i * PICKS + y] === j) { done = true; break; }
                if (done) continue;
                const o = pace * oddsOf(k, j);
                if (!(o > 0)) continue;
                odds = o; pick = j; v -= o;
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
        const { B, bar, R } = st, live = st.live, L = live.n;
        if (ground.B !== B) {   // (each barony's own ground practices, once per land: farmers, herders or foragers by its way, fishers by its water)
            ground = new Uint8Array(st.n); ground.B = B;
            for (let b = 0; b < st.n; b++) {
                ground[b] = B.way[b] === 1 ? FARMERS : B.way[b] === 2 ? HERDERS : B.way[b] === 3 ? FORAGERS : 0;
                if (B.kinds ? B.kinds[b] & WET : 0) ground[b] |= FISHERS;
            }
        }
        if (makers?.T !== T) { makers = []; makers.T = T; for (let j = 0; j < T.n; j++) if (T.makes[j]) makers.push(j); }
        // each realm's people, land and practices, for the helpers
        const people = scratch(st, 'techPeople', Float64Array, R.size), kinds = scratch(st, 'techKinds', Uint32Array, R.size);
        const gnd = scratch(st, 'techGround', Uint8Array, R.size), prac = scratch(st, 'techPrac', Uint32Array, R.size);
        scratch(st, 'techPick', Int32Array, L * PICKS, R.size * PICKS);
        for (let i = 0; i < L; i++) { const r = live.a[i]; people[r] = 0; kinds[r] = 0; gnd[r] = 0; }
        for (let b = 0; b < st.n; b++) {
            const h = bar.holder[b];
            if (h < 0) continue;
            people[h] += bar.people[b]; gnd[h] |= ground[b];
            kinds[h] |= B.kinds ? B.kinds[b] : 0xffffffff;   // (a cut without kinds: every land)
        }
        const words = st.tk.map(w => R[w]);
        for (let i = 0; i < L; i++) {
            const r = live.a[i];
            let p = gnd[r];
            for (const j of makers) if ((words[j >> 5][r] >>> (j & 31)) & 1) p |= T.makes[j];
            prac[r] = p;
        }
        lanesOf(st, ctx);   // (built once, here on the history's own thread, before the helpers read them)
        par(st, ctx, DECIDE, L, [dt]);
        // join: in st.live's order, each realm's techs in the order picked
        const out = st.scratch.techPick;
        for (let i = 0; i < L; i++) for (let x = 0; x < PICKS; x++) { const j = out[i * PICKS + x]; if (j < 0) break; learn(st, live.a[i], j); }
    },
};
