// Sea lanes (world/sea.md, "One travel graph", "The sea ladder"; built 2026-12-02 in a first form). The barony graph
// already crosses open water up to SEA_HOP_KM (baronies.js), the rafts and skin boats every people has. A lane goes
// farther: it joins two coastal baronies, and a realm can use it once the best hull it knows can risk the lane's length
// (its leg: state.js legOf), sailing it at that hull's speed (sailOf).
//
// Which lanes: from each coastal barony (one beside the sea) to the nearest other coastal barony in each of eight
// directions, within LANE_KM, its graph neighbours left out (their crossing is in the graph already), kept both ways.
// Lanes no longer than SEA_HOP_KM are dropped: that is the rafts' water, in the graph already, so a realm with no hull
// tech sails exactly as before. A chain of islands is a chain of lanes, so stepping stones need no rule of their own.
// Simplified from the plan: a lane's leg is its whole length seat to seat, not the stretch out of sight of land, and no
// winds, seasons, currents or sea ice yet.
//
// Built once per land, when first asked for, into st.scratch (laneOff, laneTo, laneKm: CSR, barony order), so the pool's
// helpers read the same arrays. The search runs on every thread (a job per coastal barony, writing only its own eight
// picks), each scanning the coastal baronies outward in latitude from its own and stopping once the latitude alone puts
// the rest farther than its farthest pick (2026-12-02: every pair on one thread took ~4 s for 20,000 coastal baronies).

import { LANDS } from './techs.js';
import { cos, sin, arcKm } from './math.js';
import { job, par, scratch } from './jobs.js';

const COAST = 1 << LANDS.indexOf('coast'), D = Math.PI / 180, RE = 6371;
const LANE_KM = 5000;   // (fixed: the carrack's leg, the longest hull; longer crossings go by islands)
const SECTORS = 8;
// (per thread: which coastal baronies are the one searched from's graph neighbours)
let mark = new Int32Array(0);

// each coastal barony's nearest other in each sector. a: how many coastal baronies; scratch: laneP (per coastal barony,
// in latitude order: x, y, z, east x, y, north x, y, z, latitude in radians), laneC (their baronies), laneBest (out)
const SEARCH = job('lanes', (st, a, lo, hi) => {
    const C = a[0], P = st.scratch.laneP, cb = st.scratch.laneC, out = st.scratch.laneBest, g = st.B.graph;
    if (mark.length < st.n) mark = new Int32Array(st.n).fill(-1);
    const minDot = cos(LANE_KM / RE), maxAng = LANE_KM / RE, bestDot = new Float64Array(SECTORS), bestJ = new Int32Array(SECTORS);
    for (let i = lo; i < hi; i++) {
        const b0 = cb[i], o = 9 * i, xi = P[o], yi = P[o + 1], zi = P[o + 2], la = P[o + 8];
        for (let e = g.off[b0]; e < g.off[b0 + 1]; e++) mark[g.to[e]] = b0;
        bestDot.fill(minDot); bestJ.fill(-1);
        let bound = maxAng;   // (no pick past this angle can win: the farthest sector's pick, or LANE_KM while one is empty)
        const look = j => {
            const q = 9 * j, d = xi * P[q] + yi * P[q + 1] + zi * P[q + 2];
            if (d <= minDot || mark[cb[j]] === b0) return;
            const dx = P[q] - xi, dy = P[q + 1] - yi, dz = P[q + 2] - zi;
            const E = dx * P[o + 3] + dy * P[o + 4], N = dx * P[o + 5] + dy * P[o + 6] + dz * P[o + 7];
            const s = (E >= 0 ? 0 : 4) + (N >= 0 ? 0 : 2) + (Math.abs(E) >= Math.abs(N) ? 0 : 1);
            if (d > bestDot[s] || d === bestDot[s] && cb[j] < cb[bestJ[s]]) {
                bestDot[s] = d; bestJ[s] = j;
                let w = 1;
                for (let k = 0; k < SECTORS; k++) if (bestDot[k] < w) w = bestDot[k];
                bound = Math.acos(Math.max(-1, Math.min(1, w))) * 1.001 + 1e-9;   // (a margin: the bound only prunes)
            }
        };
        for (let j = i + 1; j < C && P[9 * j + 8] - la <= bound; j++) look(j);
        for (let j = i - 1; j >= 0 && la - P[9 * j + 8] <= bound; j--) look(j);
        for (let s = 0; s < SECTORS; s++) out[SECTORS * i + s] = bestJ[s];
    }
});

/** The lanes ({ off, to, km }), built the first time they are asked for (ctx: the run's, for the helpers). */
export function lanesOf(st, ctx = {}) {
    const S = st.scratch ??= {};
    if (S.laneOff && S.laneN === st.n) return { off: S.laneOff, to: S.laneTo, km: S.laneKm };
    const { B } = st, n = st.n;
    const coast = [];
    for (let b = 0; b < n; b++) if (B.kinds && B.kinds[b] & COAST) coast.push(b);
    coast.sort((a, b) => B.lat[a] - B.lat[b] || a - b);
    const C = coast.length;
    const P = scratch(st, 'laneP', Float64Array, 9 * C), cb = scratch(st, 'laneC', Int32Array, C);
    scratch(st, 'laneBest', Int32Array, SECTORS * C);
    for (let i = 0; i < C; i++) {
        const b = coast[i], la = B.lat[b] * D, lo = B.lon[b] * D, cl = cos(la), sl = sin(la), co = cos(lo), so = sin(lo), o = 9 * i;
        cb[i] = b;
        P[o] = cl * co; P[o + 1] = cl * so; P[o + 2] = sl;
        P[o + 3] = -so; P[o + 4] = co;                          // (east)
        P[o + 5] = -sl * co; P[o + 6] = -sl * so; P[o + 7] = cl; // (north)
        P[o + 8] = la;
    }
    if (C) par(st, ctx, SEARCH, C, [C]);
    const best = S.laneBest;
    // both ways, once each, in barony order
    const pairs = [];
    for (let i = 0; i < C; i++) for (let s = 0; s < SECTORS; s++) {
        const j = best[SECTORS * i + s];
        if (j >= 0) pairs.push(coast[i], coast[j], coast[j], coast[i]);
    }
    const Pn = pairs.length >> 1, order = new Int32Array(Pn);
    for (let k = 0; k < Pn; k++) order[k] = k;
    order.sort((p, q) => pairs[2 * p] - pairs[2 * q] || pairs[2 * p + 1] - pairs[2 * q + 1]);
    const off = new Int32Array(n + 1), to = [], km = [];
    let la = -1, lb = -1;
    for (const k of order) {
        const a = pairs[2 * k], b = pairs[2 * k + 1];
        if (a === la && b === lb) continue;
        la = a; lb = b;
        const d = arcKm(B.lat[a], B.lon[a], B.lat[b], B.lon[b]);
        if (d <= st.K.SEA_HOP_KM) continue;
        off[a + 1]++; to.push(b); km.push(d);
    }
    for (let b = 0; b < n; b++) off[b + 1] += off[b];
    S.laneOff = off; S.laneTo = Int32Array.from(to); S.laneKm = Float32Array.from(km); S.laneN = n;
    return { off: S.laneOff, to: S.laneTo, km: S.laneKm };
}
