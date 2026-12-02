// Disease (disease/README.md; a first form, 2026-12-02): one affliction archetype, the crowd disease of people, its
// outbreaks starting where people live crowded and travelling barony to barony. Herd and crop afflictions (blights,
// locusts, animal plague) belong to food and wait; so do vectors, endemic loads, named diseases and strains.
//
// Per barony: sick (0…1, how hard an outbreak is passing through now; 1 when it starts, fading with a half-life of
// OUTBREAK_YEARS, over when below 0.05), sev (its lethality: the share of those it reaches who die, without immunity) and
// immune (the share who survived one, fading with a half-life of IMMUNE_YEARS as the young are born without it).
// - Starting: a barony crowded past CROWD_DENSITY people a km² starts one with yearly odds OUTBREAK_RATE × (density ÷
//   CROWD_DENSITY − 1) × its holder's outbreak_odds techs (tOdds: drains, latrines, clean water). Its severity is rolled
//   fat-tailed: LETHALITY × (1 − u)^(−½), at most LETHAL_MAX, so most are mild and a rare few are catastrophes.
// - Spreading: a barony not sick catches it with yearly odds SPREAD × Σ over its neighbours (the barony graph, and the
//   sea lanes its holder's hulls can risk, sea.js) of their sick × its share not immune × its holder's outbreak_spread
//   techs (tContag: quarantine), × √(LETHALITY ÷ the strain's sev) (the trade-off: the sick die before they travel). It
//   takes the strain of the neighbour that gives it the most.
// - Killing: while sick, the people die at sev × sick × (1 − immune) × ln 2 ÷ OUTBREAK_YEARS a year (so an outbreak
//   takes about sev of the people not immune), × (2 − food) when short of food (hunger and plague go together), × its
//   holder's lethality techs (tLethal: medicine, hospitals). The survivors it reaches become immune.
// Fewer people means more food a head and room to grow back (labour scarcity), through the rules already there.
//
// Decide, then join: each barony's next sick, sev and immune are worked out from the last step's (in scratch), then
// copied in, so the order the baronies are stepped in changes nothing.

import { exp } from '../math.js';
import { roll, what } from '../roll.js';
import { job, par, scratch } from '../jobs.js';
import { legOf, DEAD } from '../state.js';
import { lanesOf } from '../sea.js';

const W_OUT = what('outbreak'), W_CATCH = what('catch'), W_SEV = what('severity');
const LN2 = 0.6931471805599453, OVER = 0.05;
// (the dead of the last RING steps, per barony, kept beside the state, never part of it or of a kept run: the hover
// readout asks how many an epidemic is killing there now (owner, 2026-12-02: "when hovering over baronies that have a
// disease going on i want to see how many people are dying this tick"); st.sickDead: { m: each step's first month,
// months: its length, dead: Float32Array per step, at: the next slot })
const RING = 8;
/** The dead of disease in barony b in the step that covers month m (−1 when no kept step covers it), and that step's
 *  first month and length in months. */
export function sickDeadAt(st, b, m) {
    const R = st.sickDead;
    if (!R) return null;
    for (let i = 0; i < RING; i++) {
        const k = R.m[i];
        if (k >= 0 && m >= k && m < k + R.months[i]) return { dead: R.dead[i][b], m: k, months: R.months[i] };
    }
    return null;
}

// a: dt; scratch: dSick, dSev, dImm (out)
const STEP = job('disease', (st, a, lo, hi) => {
    const { K, B, bar, R } = st, dt = a[0], g = B.graph, S = st.scratch, lOff = S.laneOff, lTo = S.laneTo, lKm = S.laneKm;
    const oSick = S.dSick, oSev = S.dSev, oImm = S.dImm, lost = S.dDead, holder = bar.holder;
    const tOdds = R.tOdds || null, tContag = R.tContag || null, tLethal = R.tLethal || null;
    const fade = exp(-dt * LN2 / K.OUTBREAK_YEARS), immFade = exp(-dt * LN2 / K.IMMUNE_YEARS);
    for (let b = lo; b < hi; b++) {
        const p = bar.people[b], h = holder[b];
        let sick = bar.sick[b], sev = bar.sev[b], imm = bar.immune[b] * immFade;
        lost[b] = 0;
        if (!(p > 0)) { oSick[b] = 0; oSev[b] = 0; oImm[b] = 0; continue; }
        if (sick > 0) {
            // passing through: the share it reaches this step, of whom sev die and the rest are immune
            const hit = Math.min(1, sick * LN2 / K.OUTBREAK_YEARS * dt) * (1 - imm);
            const hunger = bar.food[b] < 1 ? 2 - Math.max(0, bar.food[b]) : 1;
            const die = Math.min(0.9, hit * sev * hunger * (tLethal && h >= 0 ? tLethal[h] : 1));
            bar.people[b] = p * (1 - die); lost[b] = p * die;
            imm = Math.min(1, imm + hit);
            sick *= fade;
            if (sick < OVER) { sick = 0; sev = 0; }
        } else {
            // catching it from a neighbour (the one that gives the most lends its strain)
            let press = 0, best = 0, bsev = 0;
            const take = (c, x) => { if (x > 0) { const s = x * Math.sqrt(K.LETHALITY / Math.max(K.LETHALITY * 0.25, bar.sev[c])); press += s; if (s > best) { best = s; bsev = bar.sev[c]; } } };
            for (let e = g.off[b]; e < g.off[b + 1]; e++) take(g.to[e], bar.sick[g.to[e]]);
            if (lOff && lOff[b] < lOff[b + 1]) { const leg = legOf(st, h); for (let e = lOff[b]; e < lOff[b + 1]; e++) if (lKm[e] <= leg) take(lTo[e], bar.sick[lTo[e]]); }
            const contag = tContag && h >= 0 ? tContag[h] : 1;
            let odds = K.SPREAD * press * (1 - imm) * contag;
            if (odds > 0 && roll(st.seed, st.m, W_CATCH, b) < 1 - exp(-odds * dt)) { sick = 1; sev = bsev; }
            else {
                // or starting one: crowds
                const dens = B.area ? p / Math.max(1, B.area[b]) : 0;
                odds = K.OUTBREAK_RATE * Math.max(0, dens / K.CROWD_DENSITY - 1) * (tOdds && h >= 0 ? tOdds[h] : 1);
                if (odds > 0 && roll(st.seed, st.m, W_OUT, b) < 1 - exp(-odds * dt)) {
                    sick = 1;
                    sev = Math.min(K.LETHAL_MAX, K.LETHALITY / Math.sqrt(Math.max(1e-6, 1 - roll(st.seed, st.m, W_SEV, b))));
                }
            }
        }
        oSick[b] = sick; oSev[b] = sev; oImm[b] = imm;
    }
});

export default {
    id: 'disease', phase: 'world', requires: [], world: [],
    run(st, ctx, dt) {
        lanesOf(st, ctx);
        const n = st.n, S = scratch(st, 'dSick', Float32Array, n), V = scratch(st, 'dSev', Float32Array, n), I = scratch(st, 'dImm', Float32Array, n);
        const lost = scratch(st, 'dDead', Float64Array, n);
        par(st, ctx, STEP, n, [dt]);
        // join: the dead of the step, added up in barony order (st.dead's disease), then its sick, strains and immunity in
        let s = 0;
        for (let b = 0; b < n; b++) s += lost[b];
        st.dead[DEAD.DISEASE] += s;
        const R = st.sickDead ??= { m: new Int32Array(RING).fill(-1), months: new Int32Array(RING), dead: [], at: 0 };
        const i = R.at;
        if (!R.dead[i] || R.dead[i].length < n) R.dead[i] = new Float32Array(n);
        for (let b = 0; b < n; b++) R.dead[i][b] = lost[b];
        R.m[i] = st.m; R.months[i] = Math.round(dt * 12); R.at = (i + 1) % RING;
        st.bar.sick.set(S.subarray(0, n)); st.bar.sev.set(V.subarray(0, n)); st.bar.immune.set(I.subarray(0, n));
    },
};
