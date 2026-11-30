// SIMPLIFIED: a first, stripped-down slice of the succession module (realms/stability/succession.md), not the module
// itself. What it keeps: every realm has a ruler with an age and a dynasty (state.js, newRealm); each year the ruler may
// die, the yearly chance rising with age (Gompertz: DEATH_AT_20 × 2^((age − 20) / DEATH_DOUBLING), pre-modern life
// tables); at death the land is shared among the heirs, as chiefdoms passed it on (partible inheritance; Anderson's
// chiefly cycling: a chiefdom grows under one chief and breaks at the next succession). The heirs are one, then each
// further heir with HEIR_MORE, up to HEIRS_MAX and never more than the realm's baronies. The eldest keeps the realm and
// its seat; each younger heir takes the barony farthest from the seats chosen so far, and every barony goes to the
// nearest seat over the realm's own land (km). The younger heirs' realms are new, of the same dynasty and kin to the
// eldest for KIN_YEARS; they hold of the same liege, and each vassal goes to the heir seated nearest it. A new ruler is
// HEIR_AGE ± 10 years old.
//
// Left out until the full module (succession.md): succession laws from culture, structure and techs (eldest takes all,
// seniority, tanistry, elective), traits (born and temperament), child rulers and regencies, claimants and succession
// wars, a dynasty dying out, rulers killed in battle. With succession.split off, the ruler still dies and a single heir
// follows: the realm never splits.
//
// With the culture module on, the heirs keep their parent's court culture, and each new ruler may take up the culture
// of most of its own baronies (culture.js, adoptCulture; cultures/README.md, "The ruler's culture").

import { exp, ln, arcKm } from '../math.js';
import { roll, what } from '../roll.js';
import { job, par, scratch } from '../jobs.js';
import { newRealm, setHolder, setLiege, chronicle, CHRONICLE, rulerAge } from '../state.js';
import { adoptCulture } from './culture.js';

const W_DEATH = what('death'), W_HEIRS = what('heirs'), W_HEIR_AGE = what('heir-age');
const LN2 = Math.LN2;

/** The yearly chance that a ruler of this age dies. */
export function deathChance(K, age) { return Math.min(1, K.DEATH_AT_20 * exp(LN2 * (age - 20) / K.DEATH_DOUBLING)); }

/** The new ruler of r: an heir of HEIR_AGE ± 10. */
function crown(st, r, who) {
    const age = st.K.HEIR_AGE - 10 + 20 * roll(st.seed, st.m, W_HEIR_AGE, who);
    st.R.rulerBorn[r] = st.m - Math.round(12 * age);
}

/** The realm's baronies, each to its nearest seat over the realm's land (Dijkstra by km, small realms). */
function shareOut(st, h, seats) {
    const { bar, R, B } = st, g = B.graph;
    const members = [];
    for (let b = R.head[h]; b >= 0; b = bar.next[b]) members.push(b);
    const at = new Map(members.map((b, i) => [b, i]));
    const d = new Float64Array(members.length).fill(Infinity), owner = new Int32Array(members.length), done = new Uint8Array(members.length);
    const run = () => {
        d.fill(Infinity); done.fill(0); owner.fill(0);
        seats.forEach((s, k) => { const i = at.get(s); d[i] = 0; owner[i] = k; });
        for (;;) {
            let i = -1;
            for (let j = 0; j < members.length; j++) if (!done[j] && d[j] < Infinity && (i < 0 || d[j] < d[i])) i = j;
            if (i < 0) break;
            done[i] = 1;
            const b = members[i];
            for (let e = g.off[b]; e < g.off[b + 1]; e++) {
                const j = at.get(g.to[e]);
                if (j === undefined || done[j]) continue;
                const x = d[i] + st.km[e];
                if (x < d[j]) { d[j] = x; owner[j] = owner[i]; }
            }
        }
    };
    return { members, d, owner, run };
}

// decide (a: dt): each living realm's ruler may die, st.scratch.dies[r]
const DEATH = job('succession', (st, a, lo, hi) => {
    const { K, R } = st, live = st.live, dies = st.scratch.dies, dt = a[0];
    for (let i = lo; i < hi; i++) {
        const r = live.a[i];
        dies[r] = 0;
        if (!R.alive[r] || R.count[r] <= 0) continue;
        const yearly = deathChance(K, rulerAge(st, r)), p = yearly >= 1 ? 1 : 1 - exp(dt * ln(1 - yearly));
        if (roll(st.seed, st.m, W_DEATH, r) < p) dies[r] = 1;
    }
});

export default {
    id: 'succession', phase: 'events', requires: [], world: [],
    features: [
        { id: 'split', name: 'Shared inheritance', desc: 'When a ruler dies, the land can be divided among several children, each becoming a realm of its own. Off: the eldest gets everything.' },
    ],
    run(st, ctx, dt) {
        // (the living realms as the month began: the heirs' new realms join st.live behind them)
        const { K, R } = st, live = st.live, n0 = live.n;
        // decide: each living realm's ruler may die
        scratch(st, 'dies', Uint8Array, R.n, R.size);
        par(st, ctx, DEATH, n0, [dt]);
        const dies = st.scratch.dies;
        // join: in realm order, each death crowns the heirs
        for (let i = 0; i < n0; i++) {
            const h = live.a[i];
            if (!dies[h]) continue;
            let heirs = 1;
            if (st.F['succession.split']) while (heirs < K.HEIRS_MAX && heirs < R.count[h] && roll(st.seed, st.m, W_HEIRS, h, heirs) < K.HEIR_MORE) heirs++;
            crown(st, h, h);
            const adopt = r => { if (st.on.culture) adoptCulture(st, r); };
            if (heirs === 1) { adopt(h); continue; }
            const seats = [R.seat[h]], S = shareOut(st, h, seats), { bar } = st;
            // the younger heirs' seats: each the barony farthest from the seats so far (more people, then the lower id, on a tie)
            while (seats.length < heirs) {
                S.run();
                let best = -1;
                for (let j = 0; j < S.members.length; j++) {
                    if (S.d[j] === Infinity || S.d[j] === 0) continue;
                    const b = S.members[j];
                    if (best < 0 || S.d[j] > S.d[best] || S.d[j] === S.d[best] && (bar.people[b] > bar.people[S.members[best]] || bar.people[b] === bar.people[S.members[best]] && b < S.members[best])) best = j;
                }
                if (best < 0) break;
                seats.push(S.members[best]);
            }
            if (seats.length === 1) { adopt(h); continue; }
            S.run();
            const realms = [h];
            for (let k = 1; k < seats.length; k++) {
                const r = newRealm(st, seats[k]);
                R.dynasty[r] = R.dynasty[h]; crown(st, r, r);
                R.cult[r] = R.cult[h]; R.clx[r] = R.clx[h]; R.cly[r] = R.cly[h];   // (the court the heir grew up at)
                R.kin[r] = h; R.kinUntil[r] = st.m + Math.round(12 * K.KIN_YEARS);
                if (R.liege[h] >= 0) setLiege(st, r, R.liege[h]);
                realms.push(r);
            }
            const sizes = new Int32Array(realms.length);
            for (let j = 0; j < S.members.length; j++) {
                const k = S.d[j] === Infinity ? 0 : S.owner[j];   // (land cut off from every seat stays with the eldest)
                sizes[k]++;
                if (k) setHolder(st, S.members[j], realms[k]);
            }
            // each vassal to the heir seated nearest it
            const B = st.B, vs = [];
            for (let v = R.vHead[h]; v >= 0; v = R.vNext[v]) vs.push(v);
            for (const v of vs) {
                const s = R.seat[v];
                let k = 0, best = Infinity;
                seats.forEach((t, i) => { const x = arcKm(B.lat[s], B.lon[s], B.lat[t], B.lon[t]); if (x < best) { best = x; k = i; } });
                if (k) setLiege(st, v, realms[k]);
            }
            for (let k = 1; k < realms.length; k++) chronicle(st, CHRONICLE.PARTED, realms[k], h, sizes[k]);
            for (const r of realms) adopt(r);
        }
    },
};
