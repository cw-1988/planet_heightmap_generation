// The two mood meters (stub inputs, build.md; meters.md): each barony's people and lords, S = Σ terms, H = 100·tanh(S/100).
// Each input counts against what they have come to expect (expected → actual with a half-life of EXPECT_YEARS), and a
// loss weighs twice a gain.
//   people: tax (flat by how the realm is held: TAX_RATE once a realm holds more than its own village, TRIBUTE_SHARE more
//           under a liege), food (food.js), distance from the holder's seat past its reach, and (culture module on)
//           mismatch: W_CULTURE × the culture gap between the barony and its holder's court (culture.js)
//   lords:  spoils (what the top realm won lately, a share of its people, fading over SPOILS_YEARS), distance from the
//           top seat past its reach, and the shame of having yielded
// Reach is ADMIN_DAYS × ADMIN_REACH (Phase 1 has no tech to raise admin_reach). Then the realms' sums, in barony order:
// people, the land's room, and the lords' meter (people-weighted), for each realm and for each top realm's whole group.

import { exp, tanh } from '../math.js';
import { job, par, scratch } from '../jobs.js';
import { refreshDistances } from '../dist.js';
import { topsLive } from '../state.js';
import { cultureGap } from './culture.js';
import { packMood, unpackMood, meterBand, gapBandOf, NO_GAP } from '../film.js';
import { PEOPLE_BAND, LORDS_BAND } from './revolt.js';

const LN2 = 0.6931471805599453;
let gl = new Float64Array(1024);   // (scratch, by realm id)
const mood = (w, gap) => w * gap * (gap < 0 ? 2 : 1);

// decide: each held barony's two meters against what it expects (a: reach, f); its culture gap to its holder's court
// into st.scratch.gap, which the join reads (st.scratch.tops: each realm's top)
const DECIDE = job('meters', (st, a, lo, hi) => {
    const { K, bar, R } = st, reach = a[0], f = a[1], topOf = st.scratch.tops, gap = st.scratch.gap;
    for (let b = lo; b < hi; b++) {
        const h = bar.holder[b];
        if (h < 0) continue;
        const t = topOf[h], tax = (R.count[h] > 1 ? K.TAX_RATE : 0) + (R.liege[h] >= 0 ? K.TRIBUTE_SHARE : 0);
        const food = bar.food[b], spoils = R.spoils[t];
        const cg = gap[b] = st.on.culture ? cultureGap(K, bar.cult[b], bar.lx[b], bar.ly[b], R.cult[h], R.clx[h], R.cly[h]) : 0;
        if (bar.expFood[b] === 0) { bar.expFood[b] = food; bar.expTax[b] = tax; bar.expSpoils[b] = spoils; }
        const pS = mood(K.W_TAX, bar.expTax[b] - tax) + mood(K.W_FOOD, food - bar.expFood[b])
            - K.W_DIST * Math.max(0, bar.distH[b] / reach - 1)
            - (st.on.culture ? K.W_CULTURE * cg : 0);
        const lS = mood(K.W_SPOILS, spoils - bar.expSpoils[b]) - K.W_DIST * Math.max(0, bar.distC[b] / reach - 1) - R.shame[h];
        bar.pH[b] = 100 * tanh(pS / 100); bar.lH[b] = 100 * tanh(lS / 100);
        bar.expTax[b] += (tax - bar.expTax[b]) * f;
        bar.expFood[b] += (food - bar.expFood[b]) * f;
        bar.expSpoils[b] += (spoils - bar.expSpoils[b]) * f;
    }
});

export default {
    id: 'meters', phase: 'meters', requires: [], world: [],
    run(st, ctx, dt) {
        refreshDistances(st);
        const { K, bar, R } = st, reach = K.ADMIN_DAYS * K.ADMIN_REACH;
        st.scratch ??= {};
        st.scratch.tops = topsLive(st, st.scratch.tops);
        const live = st.live;
        const f = 1 - exp(-dt * LN2 / K.EXPECT_YEARS);
        scratch(st, 'gap', Float64Array, st.n);
        par(st, ctx, DECIDE, st.n, [reach, f]);
        const topOf = st.scratch.tops, gap = st.scratch.gap;
        // join: the realms' sums, in barony order
        if (gl.length < R.n) gl = new Float64Array(R.size);
        for (let i = 0; i < live.n; i++) { const r = live.a[i]; R.people[r] = R.room[r] = R.lords[r] = R.gPeople[r] = R.gRoom[r] = gl[r] = 0; }
        const shown = bar.mood, moved = st.moodMoved;
        for (let b = 0; b < st.n; b++) {
            const h = bar.holder[b];
            if (h < 0) continue;
            {   // the film's mood: shown afresh only when a word of it changes
                const was = unpackMood(shown[b]);
                const p = meterBand(bar.pH[b], PEOPLE_BAND, was ? was.people : -1), l = meterBand(bar.lH[b], LORDS_BAND, was ? was.lords : -1);
                const g = st.on.culture ? gapBandOf(gap[b], was ? was.gap : -1) : NO_GAP;   // (the gap the decide pass found)
                const x = packMood(p, l, g);
                if (x !== shown[b]) { shown[b] = x; moved.push(b); }
            }
            const p = bar.people[b], t = topOf[h];
            R.people[h] += p; R.room[h] += st.cap[b]; R.lords[h] += p * bar.lH[b];
            R.gPeople[t] += p; R.gRoom[t] += st.cap[b]; gl[t] += p * bar.lH[b];
        }
        const fade = exp(-dt * LN2 / K.SPOILS_YEARS);
        for (let i = 0; i < live.n; i++) {
            const r = live.a[i];
            if (R.people[r] > 0) R.lords[r] /= R.people[r];
            if (R.liege[r] < 0 && R.gPeople[r] > 0) R.lords[r] = gl[r] / R.gPeople[r];   // (a top realm: its whole group's)
            R.spoils[r] *= fade; R.shame[r] *= 1 - f;
        }
    },
};
