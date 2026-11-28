// War at its simplest (build.md; causes.md). Each top realm carries a war pressure
//   W = WAR_PEACE × years of peace + WAR_LAND × land hunger (people / room) + WAR_STAB × max(0, −lords' meter / 100)
// and the yearly hazard (W / WAR_W0)^WAR_K: its sum since the last war is weighed against a keyed threshold drawn then
// (−ln(1 − u)), which is the same as rolling the hazard each cadence, with one roll per war. When it comes due, the
// opportunity picks whom: the neighbouring realm (from baronies within ARMY_DAYS of the seat) with the best odds × prize.
// The demand is a title (that barony) when land hunger drives the pressure most, else homage. The target yields when
// that costs less than fighting (Fearon): cost_yield = value × (1 + YIELD_MOOD), × (1 − KIN_YIELD) between kin;
// cost_fight = p_lose × value + FIGHT_DAMAGE × its people. Armies are the levy, LEVY_SHARE of the people within
// ARMY_DAYS of each seat; one battle by strength, p = S_a^γ / (S_a^γ + S_t^γ), no edges, terrain or supply yet. The
// levies lose LOSS_WIN or LOSS_LOSE of their men. Any demand, met or fought, releases the pressure on both sides.
//
// Phase 1: the target's guess of the odds is the true odds; vassals don't start wars of their own.

import { exp, ln } from '../math.js';
import { roll, what } from '../roll.js';
import { chunks } from '../tick.js';
import { refreshDistances } from '../dist.js';
import { top, topsOf, group, setHolder, setLiege, fall } from '../state.js';

const W_WAR = what('war'), W_BATTLE = what('battle');
const TITLE = 1, HOMAGE = 2;

/** The baronies of r's group within ARMY_DAYS of its seat. */
function inRange(st, r) {
    const { R, bar, K } = st, out = [];
    group(st, r, x => { for (let b = R.head[x]; b >= 0; b = bar.next[b]) if (bar.distC[b] <= K.ARMY_DAYS) out.push(b); });
    return out.sort((a, b) => a - b);
}
function levy(st, list) { let s = 0; for (const b of list) s += st.bar.people[b]; return st.K.LEVY_SHARE * s; }
const odds = (a, t, g) => (a <= 0 ? 0 : t <= 0 ? 1 : 1 / (1 + exp(g * ln(t / a))));

export default {
    id: 'war', phase: 'events', requires: [], world: [],
    run(st, ctx, dt) {
        const { K, R, bar, B } = st, g = B.graph;
        // decide: each top realm steps its own hazard; those come due name a target and a demand
        const due = [];
        chunks(ctx, R.n, (lo, hi) => {
            for (let r = lo; r < hi; r++) {
                if (!R.alive[r] || R.liege[r] >= 0 || R.count[r] <= 0) continue;
                if (R.threshold[r] < 0) R.threshold[r] = -ln(1 - roll(st.seed, R.lastWar[r], W_WAR, r));
                const years = (st.m - R.lastWar[r]) / 12, hunger = R.gRoom[r] > 0 ? R.gPeople[r] / R.gRoom[r] : 0;
                const W = K.WAR_PEACE * years + K.WAR_LAND * hunger + K.WAR_STAB * Math.max(0, -R.lords[r] / 100);
                if (W > 0) R.hazard[r] += exp(K.WAR_K * ln(W / K.WAR_W0)) * dt;
                if (R.hazard[r] >= R.threshold[r]) due.push(r);
            }
        });
        if (!due.length) return;
        refreshDistances(st);
        const busy = new Set(), cache = new Map();
        const armyOf = r => { let v = cache.get(r); if (!v) { const list = inRange(st, r); v = { list, S: levy(st, list) }; cache.set(r, v); } return v; };
        due.sort((a, b) => a - b);
        const tops = topsOf(R.liege, R.n);
        let stale = false;   // (after a homage moves a group, tops are walked one by one)
        for (const r of due) {
            if (!R.alive[r] || R.liege[r] >= 0 || busy.has(r)) continue;
            const A = armyOf(r);
            // whom: the neighbour with the best odds × prize
            let T = -1, q = -1, best = -1, pw = 0;
            for (const b of A.list) for (let e = g.off[b]; e < g.off[b + 1]; e++) {
                const c = g.to[e], h = bar.holder[c];
                if (h < 0) continue;
                const t = stale ? top(st, h) : tops[h];
                if (t === r || busy.has(t)) continue;
                const p = odds(A.S, armyOf(t).S, K.BATTLE_GAMMA), s = p * bar.people[c];
                if (s > best || s === best && (t < T || t === T && c < q)) { best = s; T = t; q = c; pw = p; }
            }
            R.lastWar[r] = st.m; R.hazard[r] = 0; R.threshold[r] = -1;
            if (T < 0) continue;   // (no one in reach: the pressure is spent for now)
            busy.add(r); busy.add(T);
            R.lastWar[T] = st.m; R.hazard[T] = 0; R.threshold[T] = -1;
            const hunger = R.gRoom[r] > 0 ? R.gPeople[r] / R.gRoom[r] : 0;
            const kind = K.WAR_LAND * hunger >= K.WAR_STAB * Math.max(0, -R.lords[r] / 100) ? TITLE : HOMAGE;
            const value = kind === TITLE ? bar.people[q] : K.TRIBUTE_SHARE * R.gPeople[T];
            const kin = (R.kin[T] === r || R.kin[r] === T) && Math.max(R.kinUntil[T], R.kinUntil[r]) > st.m;
            const costYield = value * (1 + K.YIELD_MOOD) * (kin ? 1 - K.KIN_YIELD : 1);
            const costFight = pw * value + K.FIGHT_DAMAGE * R.gPeople[T];
            let won;
            if (costYield < costFight) { won = true; R.shame[top(st, bar.holder[q])] += 100 * K.YIELD_MOOD; }
            else {
                if (kin) { R.kin[T] = -1; R.kin[r] = -1; }
                won = roll(st.seed, st.m, W_BATTLE, r) < pw;
                const D = armyOf(T);
                for (const b of A.list) bar.people[b] *= 1 - K.LEVY_SHARE * (won ? K.LOSS_WIN : K.LOSS_LOSE);
                for (const b of D.list) bar.people[b] *= 1 - K.LEVY_SHARE * (won ? K.LOSS_LOSE : K.LOSS_WIN);
            }
            if (!won) continue;
            if (R.gPeople[r] > 0) R.spoils[r] += value / R.gPeople[r];
            if (kind === HOMAGE) { setLiege(st, T, r); stale = true; }
            else {
                const h = bar.holder[q];
                setHolder(st, q, r);
                if (R.count[h] <= 0) fall(st, h);
                else if (R.seat[h] === q) R.seat[h] = biggest(st, h);
            }
        }
    },
};

/** The realm's most populous barony (its new seat). */
export function biggest(st, r) {
    const { R, bar } = st;
    let s = -1;
    for (let b = R.head[r]; b >= 0; b = bar.next[b]) if (s < 0 || bar.people[b] > bar.people[s] || bar.people[b] === bar.people[s] && b < s) s = b;
    return s;
}
