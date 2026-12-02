// The two mood meters (stub inputs, build.md; meters.md): each barony's people and lords, S = Σ terms, H = 100·tanh(S/100).
// Each input counts against what they have come to expect (expected → actual with a half-life of EXPECT_YEARS), and a
// loss weighs twice a gain.
//   people: tax (flat by how the realm is held: TAX_RATE once a realm holds more than its own village, TRIBUTE_SHARE more
//           under a liege, + what an empty treasury has raised it by, R.taxUp: treasury.js), food (food.js), distance from the holder's seat past its reach, and (culture module on)
//           mismatch: W_CULTURE × the culture gap between the barony and its holder's court (culture.js)
//   lords:  spoils (what the top realm won lately, a share of its people, fading over SPOILS_YEARS), distance from the
//           top seat past its reach, and the shame of having yielded. With meters.liege (factors.md, distance, decided
//           2026-12-02) a vassal's lords count the distance to their own liege's seat instead (the barony to its holder's
//           seat, then seat to seat: over the group's land when the liege is the top, else as the crow flies at cart
//           speed, as grip.js), and CAPITAL_PULL × the distance to the top seat past its reach.
// Reach is ADMIN_DAYS × ADMIN_REACH, × the holder's (or the top's) techs' reach (tech.js). Then the realms' sums: people, the
// land's room, and the lords' meter (people-weighted), for each realm and for each top realm's whole group.
//
// The sums run on every thread (2026-11-30: added up in barony order on one thread, they were a fifth of a month's
// time). Each thread sums its chunks into a slot of its own, and the slots are added up per realm. So that the order
// changes nothing, every term is first rounded to a multiple of 1/QUANT: such sums are exact in any order while they stay
// under 2^53 / QUANT (2^41, about 2 × 10^12; a world's people times 100, the lords' meter at its most, stays far below).

import { exp, tanh } from '../math.js';
import { job, par, scratch, slots } from '../jobs.js';
import { refreshDistances } from '../dist.js';
import { topsLive, capsOf, capAt, seatDays } from '../state.js';
import { cultureGap } from './culture.js';
import { packMood, unpackMood, meterBand, gapBandOf, NO_GAP } from '../film.js';
import { PEOPLE_BAND, LORDS_BAND } from './revolt.js';

const LN2 = 0.6931471805599453;
const mood = (w, gap) => w * gap * (gap < 0 ? 2 : 1);
const QUANT = 4096, q = x => Math.round(x * QUANT) / QUANT;
const SUMS = 6;   // per realm and slot: people, room, lords (its own), then its group's people, room, lords

// decide: each held barony's two meters against what it expects, and the film's mood band (shown afresh only when a
// word of it changes: st.scratch.moved[b] = 1); then its terms into this thread's slot of the realms' sums.
// a: reach, f, the pass's number, the living realms; st.scratch: tops (each realm's top), at (each living realm's place
// in st.live), sums (slot × realm × SUMS), stamp (the pass each slot was last cleared for)
const DECIDE = job('meters', (st, a, lo, hi, slot) => {
    const { K, bar, R } = st, reach = a[0], f = a[1], pass = a[2], L = a[3], topOf = st.scratch.tops;
    const caps = capsOf(st), tReach = R.tReach || null, tCoh = R.tCoh || null;
    const shown = bar.mood, moved = st.scratch.moved, at = st.scratch.at, S = st.scratch.sums, stamp = st.scratch.stamp;
    const byLiege = st.F['meters.liege'], gap = st.scratch.lgap;
    const base = slot * L * SUMS;
    if (stamp[slot] !== pass) { S.fill(0, base, base + L * SUMS); stamp[slot] = pass; }
    for (let b = lo; b < hi; b++) {
        const h = bar.holder[b];
        moved[b] = 0;
        if (h < 0) continue;
        const t = topOf[h], tax = (R.count[h] > 1 ? K.TAX_RATE : 0) + (R.liege[h] >= 0 ? K.TRIBUTE_SHARE : 0) + R.taxUp[h];
        const food = bar.food[b], spoils = R.spoils[t];
        const cg = st.on.culture ? cultureGap(K, bar.cult[b], bar.lx[b], bar.ly[b], R.cult[h], R.clx[h], R.cly[h]) : 0;
        if (bar.expFood[b] === 0) { bar.expFood[b] = food; bar.expTax[b] = tax; bar.expSpoils[b] = spoils; }
        // (far rule and a foreign court are standing grievances: the holder's cohesion techs divide them)
        const pS = mood(K.W_TAX, bar.expTax[b] - tax) + mood(K.W_FOOD, food - bar.expFood[b])
            - (K.W_DIST * Math.max(0, bar.distH[b] / (tReach ? reach * tReach[h] : reach) - 1)
            + (st.on.culture ? K.W_CULTURE * cg : 0)) / (tCoh ? tCoh[h] : 1);
        const rr = tReach ? reach * tReach[t] : reach, far = Math.max(0, bar.distC[b] / rr - 1);
        const dist = byLiege && R.liege[h] >= 0 ? Math.max(0, (bar.distH[b] + gap[h]) / rr - 1) + K.CAPITAL_PULL * far : far;
        const lS = mood(K.W_SPOILS, spoils - bar.expSpoils[b]) - K.W_DIST * dist - R.shame[h];
        bar.pH[b] = 100 * tanh(pS / 100); bar.lH[b] = 100 * tanh(lS / 100);
        bar.expTax[b] += (tax - bar.expTax[b]) * f;
        bar.expFood[b] += (food - bar.expFood[b]) * f;
        bar.expSpoils[b] += (spoils - bar.expSpoils[b]) * f;
        const was = unpackMood(shown[b]);
        const pb = meterBand(bar.pH[b], PEOPLE_BAND, was ? was.people : -1), lb = meterBand(bar.lH[b], LORDS_BAND, was ? was.lords : -1);
        const gb = st.on.culture ? gapBandOf(cg, was ? was.gap : -1) : NO_GAP;
        const x = packMood(pb, lb, gb);
        if (x !== shown[b]) { shown[b] = x; moved[b] = 1; }
        const p = q(bar.people[b]), c = q(capAt(caps, b)), l = q(bar.people[b] * bar.lH[b]);
        const i = base + at[h] * SUMS, j = base + at[t] * SUMS;
        S[i] += p; S[i + 1] += c; S[i + 2] += l;
        S[j + 3] += p; S[j + 4] += c; S[j + 5] += l;
    }
});

// the join's part per realm: its slots added up (in slot order; exact, so any order would do), then its lords' meter
// (people-weighted; a top realm's is its whole group's), its spoils fading and its shame. a: f, fade, the pass's number,
// the living realms, the slots
const SUM = job('meters-sum', (st, a, lo, hi) => {
    const R = st.R, f = a[0], fade = a[1], pass = a[2], L = a[3], k = a[4], live = st.live.a, S = st.scratch.sums, stamp = st.scratch.stamp;
    for (let li = lo; li < hi; li++) {
        const r = live[li];
        let p = 0, c = 0, l = 0, gp = 0, gc = 0, gl = 0;
        for (let s = 0; s < k; s++) {
            if (stamp[s] !== pass) continue;
            const i = (s * L + li) * SUMS;
            p += S[i]; c += S[i + 1]; l += S[i + 2]; gp += S[i + 3]; gc += S[i + 4]; gl += S[i + 5];
        }
        R.people[r] = p; R.room[r] = c; R.gPeople[r] = gp; R.gRoom[r] = gc;
        R.lords[r] = p > 0 ? l / p : l;
        if (R.liege[r] < 0 && gp > 0) R.lords[r] = gl / gp;   // (a top realm: its whole group's)
        R.spoils[r] *= fade; R.shame[r] *= 1 - f;
    }
});
let passes = 0;   // (each pass's number: a slot cleared for an earlier one is stale)

export default {
    id: 'meters', phase: 'meters', requires: [], world: [],
    features: [
        { id: 'liege', name: 'Lords look to their own liege', desc: "A vassal's lords mind how far they are from their own liege, and only a little how far from the capital, so far provinces break away whole, with their great lords. Off: every lord minds the distance to the capital." },
    ],
    run(st, ctx, dt) {
        refreshDistances(st);
        const { K, bar, R } = st, reach = K.ADMIN_DAYS * K.ADMIN_REACH;
        st.scratch ??= {};
        st.scratch.tops = topsLive(st, st.scratch.tops);
        const live = st.live, L = live.n, k = slots(st), pass = ++passes;
        const f = 1 - exp(-dt * LN2 / K.EXPECT_YEARS), fade = exp(-dt * LN2 / K.SPOILS_YEARS);
        const at = scratch(st, 'at', Int32Array, R.n, R.size);
        for (let i = 0; i < L; i++) at[live.a[i]] = i;
        scratch(st, 'moved', Uint8Array, st.n);
        scratch(st, 'sums', Float64Array, k * L * SUMS, 2 * k * L * SUMS);
        scratch(st, 'stamp', Int32Array, k, 16);
        // (meters.liege: each vassal's seat to its liege's, in days; read by DECIDE)
        if (st.F['meters.liege']) {
            const gap = scratch(st, 'lgap', Float64Array, R.n, R.size);
            for (let i = 0; i < L; i++) {
                const r = live.a[i], l = R.liege[r];
                if (l < 0) { gap[r] = 0; continue; }
                const d = R.liege[l] < 0 ? bar.distC[R.seat[r]] : Infinity;
                gap[r] = Number.isFinite(d) ? d : seatDays(st, R.seat[l], R.seat[r]);
            }
        }
        par(st, ctx, DECIDE, st.n, [reach, f, pass, L]);
        // join: the film's moved moods in barony order, then the realms' sums
        st.moodMoved.pushFlagged(st.scratch.moved, st.n);
        par(st, ctx, SUM, L, [f, fade, pass, L, k]);
    },
};
