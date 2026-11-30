// Grip (cultures/structures.md, "Grip: how firmly a link holds"): how much of a lord's will reaches his vassal's land,
// 0–1 per vassal link: TENURE_GRIP[tenure] × a falloff past the reach (seat to seat, in travel days), multiplied up the
// chain. Core data, read by culture (the court's prestige, weakly) and later religion (the ruler's pull, strongly).
// Until tenure is built every link reads as inherited (TENURE_GRIP), and until the title ladder every tier weighs 1
// (TIER_W). Travel days and the reach are in days, so it is scale invariant.

import { arcKm } from './math.js';
import { refreshDistances } from './dist.js';
import { job, par, scratch } from './jobs.js';

// decide: each barony's share (courtShare), from st.scratch.cGroup, cCourt and gUp, into st.scratch.court
const SHARE = job('court', (st, a, lo, hi) => {
    const { bar, R } = st, S = st.scratch, group = S.cGroup, court = S.cCourt, up = S.gUp, out = S.court;
    for (let b = lo; b < hi; b++) {
        let r = bar.holder[b];
        if (r < 0 || group[b] < 0) { out[b] = 0; continue; }
        let w = 1, all = 0, same = 0;
        for (let d = 0; r >= 0 && w > 0 && d < 64; d++) {
            all += w; if (court[r] === group[b]) same += w;
            w *= up[r]; r = R.liege[r];
        }
        out[b] = all > 0 ? same / all : 0;
    }
});

/** Each realm's grip on its link to its liege (0 for a top realm): out[r]. */
export function grips(st) {
    const { K, B, bar, R } = st, reach = K.ADMIN_DAYS * K.ADMIN_REACH;
    const up = scratch(st, 'gUp', Float32Array, R.n, Math.max(R.n, 1024) * 2);
    refreshDistances(st);
    // (the living realms only: courtShare reads up[] along a holder's liege chain, every realm on it alive)
    for (let i = 0; i < st.live.n; i++) {
        const r = st.live.a[i], l = R.liege[r];
        if (l < 0 || !R.alive[r]) { up[r] = 0; continue; }
        const s = R.seat[r], ls = R.seat[l];
        // seat to seat: over the group's land when the liege is the top (distC), else the straight line at cart speed
        let days = R.liege[l] < 0 ? bar.distC[s] : Infinity;
        if (!Number.isFinite(days)) days = arcKm(B.lat[ls], B.lon[ls], B.lat[s], B.lon[s]) / K.CART_KM;
        up[r] = K.TENURE_GRIP * (days <= reach ? 1 : reach / days);
    }
    return up;
}

/** For each barony, the share of its rulers' weight (its holder 1, each liege above × the grips between) whose court
 *  keeps the barony's own group: group[b] the barony's (a culture, later a faith), court[r] the realm's. */
export function courtShare(st, group, court, ctx = { reverse: false }) {
    grips(st);
    const out = scratch(st, 'court', Float32Array, st.n);
    Object.assign(st.scratch, { cGroup: group, cCourt: court });
    par(st, ctx, SHARE, st.n);
    return out;
}
