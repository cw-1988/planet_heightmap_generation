// War at its simplest (build.md; causes.md). Each top realm carries a war pressure
//   W = WAR_PEACE × years of peace + WAR_LAND × land hunger (people / room) + WAR_STAB × max(0, −lords' meter / 100)
// and the yearly hazard (W / WAR_W0)^WAR_K: its sum since the last war is weighed against a keyed threshold drawn then
// (−ln(1 − u)), which is the same as rolling the hazard each cadence, with one roll per war. When it comes due, the
// opportunity picks whom: the barony of another realm within ARMY_DAYS of the seat with the best odds × prize.
// The demand is a title (that barony) when land hunger drives the pressure most, else homage. The target yields when
// that costs less than fighting (Fearon): cost_yield = value × (1 + YIELD_MOOD), × (1 − KIN_YIELD) between kin;
// cost_fight = p_lose × value + FIGHT_DAMAGE × its people. Armies are the levy, LEVY_SHARE of the people within
// ARMY_DAYS of each seat; one battle by strength, p = S_a^γ / (S_a^γ + S_t^γ), no edges, terrain or supply yet. The
// levies lose LOSS_WIN or LOSS_LOSE of their men. Any demand, met or fought, releases the pressure on both sides.
//
// Homage is priced as TRIBUTE_YEARS of tribute (TRIBUTE_SHARE of the target's people a year), so a realm gives in only
// when it would almost surely lose. Each fight leaves both sides weary, W_DEAD × the share of their people killed,
// fading over WEARY_YEARS; it divides the war pressure, W / (1 + weariness). Once a year each vassal may break with
// its liege: when its lords are in revolt (their meter ≤ −80), or when its own war pressure passes LEAVE_PRESSURE and
// its whole following outnumbers the liege's own people LEAVE_RATIO to one. An angry vassal rises only when its odds
// of winning reach BID_ODDS; below that it stays angry and waits for its chance (its liege weakening, the liege's other
// vassals turning). One battle by strength; won, it is free.
// With war.loyal, the liege's other vassals whose lords aren't in revolt stand with it: their people count on its
// side, in the vassal's reckoning and in the battle, and their levies bleed with its own.
//
// Features (modules.md): war.homage (off: every demand is a title, one barony at a time), war.yield (off: the target
// always fights), war.rank (off: anyone can demand homage; on: only a realm of HOMAGE_RATIO × its baronies, else a title),
// war.weariness (off: no weariness), war.leave (off: vassals never break away) and war.loyal (off: a liege fights a
// break-away alone).
//
// The core is tribal: no culture or nobility yet lets a realm reach far. A realm fights only within ARMY_DAYS of its
// seat (a few days' walk, as tribes did), and homage binds only a realm whose seat is within the reach,
// ADMIN_DAYS × ADMIN_REACH × its techs' tReach (state.js reachOf), seat to seat over the two realms' land; farther, the
// demand is a barony. Its techs also raise its levy (tArmy, levyOf) and its walls (tDef, wallsOf: a target's strength).
//
// Phase 1: the target's guess of the odds is the true odds; vassals don't start wars of their own.

import { exp, ln } from '../math.js';
import { roll, what } from '../roll.js';
import { job, par, scratch } from '../jobs.js';
import { refreshDistances } from '../dist.js';
import { top, topsOf, topsLive, group, setHolder, setLiege, fall, chronicle, CHRONICLE, levyOf, wallsOf, reachOf } from '../state.js';
import { cultureGap } from './culture.js';

const W_WAR = what('war'), W_BATTLE = what('battle');
const W_LEAVE = what('leave');
const TITLE = 1, HOMAGE = 2, LORDS_REVOLT = -80;   // (the revolt band, meters.md)
const LN2 = Math.LN2;

/** The war pressure of r, over its own people (a vassal) or its group's (a top realm). */
function pressure(st, r) {
    const { K, R } = st, isTop = R.liege[r] < 0;
    const P = isTop ? R.gPeople[r] : R.people[r], Q = isTop ? R.gRoom[r] : R.room[r];
    const years = (st.m - R.lastWar[r]) / 12, hunger = Q > 0 ? P / Q : 0;
    const W = K.WAR_PEACE * years + K.WAR_LAND * hunger + K.WAR_STAB * Math.max(0, -R.lords[r] / 100);
    return { W: st.F['war.weariness'] ? W / (1 + R.weary[r]) : W, hunger };
}
/** The baronies of r's group (all of them). */
function sizeOf(st, r) { let n = 0; group(st, r, x => { n += st.R.count[x]; }); return n; }
/** The people of r's group. */
function peopleOf(st, r) { let n = 0; group(st, r, x => { n += st.R.people[x]; }); return n; }
/** The levies of a fight lose their men; both sides grow weary of it. */
function bleed(st, list, share, r) {
    const { bar, R, K } = st;
    let dead = 0;
    for (const b of list) { const d = bar.people[b] * K.LEVY_SHARE * share; bar.people[b] -= d; dead += d; }
    const P = R.liege[r] < 0 ? R.gPeople[r] : R.people[r];
    st.dead += dead;
    if (P > 0) R.weary[r] += K.W_DEAD * dead / P;
}

let buf = new Int32Array(1024);
/** The baronies of r's group within ARMY_DAYS of its seat, in id order (an Int32Array). */
function inRange(st, r) {
    const { R, bar, K } = st;
    let n = 0;
    group(st, r, x => {
        for (let b = R.head[x]; b >= 0; b = bar.next[b]) if (bar.distC[b] <= K.ARMY_DAYS) {
            if (n === buf.length) { const a = new Int32Array(2 * n); a.set(buf); buf = a; }
            buf[n++] = b;
        }
    });
    return buf.slice(0, n).sort();
}
function levy(st, list) { let s = 0; for (const b of list) s += st.bar.people[b]; return st.K.LEVY_SHARE * s; }
const odds = (a, t, g) => (a <= 0 ? 0 : t <= 0 ? 1 : 1 / (1 + exp(g * ln(t / a))));

// decide: each living top realm steps its hazard (a: dt, the weariness's fade or 0); st.scratch.due[r] says whether its
// war comes due; then every living realm's weariness fades (after its hazard has read it)
const HAZARD = job('war', (st, a, lo, hi) => {
    const { K, R } = st, live = st.live, due = st.scratch.due, dt = a[0], fade = a[1];
    for (let i = lo; i < hi; i++) {
        const r = live.a[i];
        due[r] = 0;
        if (R.alive[r] && R.liege[r] < 0 && R.count[r] > 0) {
            if (R.threshold[r] < 0) R.threshold[r] = -ln(1 - roll(st.seed, R.lastWar[r], W_WAR, r));
            const { W } = pressure(st, r);
            if (W > 0) R.hazard[r] += exp(K.WAR_K * ln(W / K.WAR_W0)) * dt;
            if (R.hazard[r] >= R.threshold[r]) due[r] = 1;
        }
        if (fade) R.weary[r] *= fade;
    }
});

// the join's own memory, by realm id: the month's armies, which realms are busy, and each search's odds against a target
// (a stamp array says which entries are this month's or this search's)
let armyAt = new Int32Array(1024), armyIx = new Int32Array(1024), busyAt = new Int32Array(1024), oddsAt = new Int32Array(1024), oddsOf = new Float64Array(1024);
let armies = [], month = 0, search = 0;
function grow(n) {
    if (armyAt.length >= n) return;
    const z = Math.max(n, 2 * armyAt.length), g = (a, T) => { const b = new T(z); b.set(a); return b; };
    armyAt = g(armyAt, Int32Array); armyIx = g(armyIx, Int32Array); busyAt = g(busyAt, Int32Array); oddsAt = g(oddsAt, Int32Array); oddsOf = g(oddsOf, Float64Array);
}

export default {
    id: 'war', phase: 'events', requires: [], world: [],
    features: [
        { id: 'homage', name: 'Vassals', desc: 'Winning a war can make the whole losing realm a vassal: it keeps its land but serves the winner. Off: the winner takes one barony.' },
        { id: 'yield', name: 'Giving in', desc: 'A threatened realm gives in when fighting would cost it more. Off: it always fights.' },
        { id: 'rank', name: 'Only big realms take vassals', desc: 'A realm must be at least three times bigger than another to make it a vassal; a smaller one can only take a barony. Off: any realm can.' },
        { id: 'weariness', name: 'War weariness', desc: 'After a bloody war, a realm is slower to start the next one; this wears off over the years. Off: no weariness.' },
        { id: 'leave', name: 'Vassals break free', desc: 'A vassal can fight for its freedom when its lords are unhappy, or once it is stronger than its overlord. Off: vassals stay.' },
        { id: 'loyal', name: 'Loyal vassals', desc: 'When a vassal fights for its freedom, the overlord’s other contented vassals fight on the overlord’s side. Off: the overlord fights alone.' },
    ],
    run(st, ctx, dt) {
        const { K, R, bar, B } = st, g = B.graph;
        // decide: each top realm steps its own hazard; those come due name a target and a demand (in id order: st.live's)
        const live = st.live;
        scratch(st, 'due', Uint8Array, R.n, R.size);
        par(st, ctx, HAZARD, live.n, [dt, st.F['war.weariness'] ? exp(-dt * LN2 / K.WEARY_YEARS) : 0]);
        const due = [], flag = st.scratch.due;
        for (let i = 0; i < live.n; i++) if (flag[live.a[i]]) due.push(live.a[i]);
        if (st.F['war.leave'] && Math.floor(st.m / 12) !== Math.floor((st.m - Math.max(1, Math.round(dt * 12))) / 12)) leave(st);
        if (!due.length) return;
        refreshDistances(st);
        grow(R.size);
        const now = ++month;   // (this run's stamp: armies and busy realms)
        armies.length = 0;
        const armyOf = r => {
            if (armyAt[r] === now) return armies[armyIx[r]];
            const list = inRange(st, r), v = { list, S: levy(st, list) * levyOf(st, r) };
            armyAt[r] = now; armyIx[r] = armies.length; armies.push(v);
            return v;
        };
        const busy = r => busyAt[r] === now;
        due.sort((a, b) => a - b);
        const tops = st.scratch.tops = topsLive(st, st.scratch.tops);
        let stale = false;   // (after a homage moves a group, tops are walked one by one)
        for (const r of due) {
            if (!R.alive[r] || R.liege[r] >= 0 || busy(r)) continue;
            const A = armyOf(r), sid = ++search;
            // whom: the neighbour with the best odds × prize
            let T = -1, q = -1, best = -1, pw = 0, apart = Infinity;
            for (const b of A.list) for (let e = g.off[b]; e < g.off[b + 1]; e++) {
                const c = g.to[e], h = bar.holder[c];
                if (h < 0 || bar.distC[b] + g.days[e] > K.ARMY_DAYS) continue;   // (the target itself lies within the army's reach)
                const t = stale ? top(st, h) : tops[h];
                if (t === r || busy(t)) continue;
                if (oddsAt[t] !== sid) { oddsAt[t] = sid; oddsOf[t] = odds(A.S, armyOf(t).S * wallsOf(st, t), K.BATTLE_GAMMA); }
                const p = oddsOf[t], s = p * bar.people[c];
                if (s > best || s === best && (t < T || t === T && c < q)) { best = s; T = t; q = c; pw = p; apart = bar.distC[b] + g.days[e] + bar.distC[c]; }
            }
            R.lastWar[r] = st.m; R.hazard[r] = 0; R.threshold[r] = -1;
            if (T < 0) continue;   // (no one in reach: the pressure is spent for now)
            busyAt[r] = now; busyAt[T] = now;
            R.lastWar[T] = st.m; R.hazard[T] = 0; R.threshold[T] = -1;
            const { hunger } = pressure(st, r);
            let kind = !st.F['war.homage'] || K.WAR_LAND * hunger >= K.WAR_STAB * Math.max(0, -R.lords[r] / 100) ? TITLE : HOMAGE;
            // across a culture line homage needs more strength, and among one people the bond reaches farther (vassals.md,
            // "The bond across a culture line"; culture module on)
            const gap = st.on.culture ? cultureGap(K, R.cult[r], R.clx[r], R.cly[r], R.cult[T], R.clx[T], R.cly[T]) : 0;
            const ratio = K.HOMAGE_RATIO * (st.on.culture ? 1 + K.HOMAGE_FOREIGN * gap : 1);
            const bond = reachOf(st, r) * (st.on.culture ? 1 + K.KIN_REACH * (1 - gap) : 1);
            if (kind === HOMAGE && st.F['war.rank'] && sizeOf(st, r) < ratio * sizeOf(st, T)) kind = TITLE;   // (a rank's stand-in; no tribute treaties yet)
            if (kind === HOMAGE && apart > bond) kind = TITLE;   // (no bond holds past the reach: seat to seat)
            const tribute = K.TRIBUTE_SHARE * R.gPeople[T];
            const value = kind === TITLE ? bar.people[q] : tribute * K.TRIBUTE_YEARS;
            const kin = (R.kin[T] === r || R.kin[r] === T) && Math.max(R.kinUntil[T], R.kinUntil[r]) > st.m;
            const costYield = value * (1 + K.YIELD_MOOD) * (kin ? 1 - K.KIN_YIELD : 1);
            const costFight = pw * value + K.FIGHT_DAMAGE * R.gPeople[T];
            let won;
            if (st.F['war.yield'] && costYield < costFight) { won = true; R.shame[top(st, bar.holder[q])] += 100 * K.YIELD_MOOD; }
            else {
                if (kin) { R.kin[T] = -1; R.kin[r] = -1; }
                won = roll(st.seed, st.m, W_BATTLE, r) < pw;
                const D = armyOf(T);
                bleed(st, A.list, won ? K.LOSS_WIN : K.LOSS_LOSE, r);
                bleed(st, D.list, won ? K.LOSS_LOSE : K.LOSS_WIN, T);
            }
            if (!won) continue;
            if (R.gPeople[r] > 0) R.spoils[r] += (kind === TITLE ? value : tribute) / R.gPeople[r];   // (homage: a year's tribute)
            if (kind === HOMAGE) { setLiege(st, T, r); stale = true; }
            else {
                const h = bar.holder[q];
                setHolder(st, q, r);
                if (R.count[h] <= 0) fall(st, h, r);
                else if (R.seat[h] === q) R.seat[h] = biggest(st, h);
            }
        }
    },
};

/** Once a year: the vassals that break with their liege, angry or strong enough, fight for it. */
function leave(st) {
    const { K, R, bar } = st;
    const list = [];
    for (let i = 0; i < st.live.n; i++) { const v = st.live.a[i]; if (R.alive[v] && R.liege[v] >= 0 && R.count[v] > 0) list.push(v); }
    for (const v of list) {
        const o = R.liege[v];
        if (o < 0 || !R.alive[o]) continue;
        const angry = R.lords[v] <= LORDS_REVOLT, W = pressure(st, v).W;
        if (!angry && W <= K.LEAVE_PRESSURE) continue;
        // the liege's side: its own people, and (war.loyal) its other vassals whose lords aren't in revolt
        const host = peopleOf(st, v), side = [];
        let own = R.people[o];
        if (st.F['war.loyal']) for (let w = R.vHead[o]; w >= 0; w = R.vNext[w]) if (w !== v && R.lords[w] > LORDS_REVOLT) { own += peopleOf(st, w); side.push(w); }
        const greedy = W > K.LEAVE_PRESSURE && host > own * K.LEAVE_RATIO, p = odds(host, own, K.BATTLE_GAMMA);
        // (anger alone is no plan: an angry vassal waits until it could win)
        if (!greedy && !(angry && p >= K.BID_ODDS)) continue;
        const won = roll(st.seed, st.m, W_LEAVE, v) < p;
        const mine = [], theirs = [];
        group(st, v, x => { for (let b = R.head[x]; b >= 0; b = bar.next[b]) mine.push(b); });
        for (let b = R.head[o]; b >= 0; b = bar.next[b]) theirs.push(b);
        for (const w of side) group(st, w, x => { for (let b = R.head[x]; b >= 0; b = bar.next[b]) theirs.push(b); });
        bleed(st, mine, won ? K.LOSS_WIN : K.LOSS_LOSE, v);
        bleed(st, theirs, won ? K.LOSS_LOSE : K.LOSS_WIN, top(st, o));
        R.lastWar[v] = st.m; R.hazard[v] = 0; R.threshold[v] = -1;
        if (!won) { chronicle(st, CHRONICLE.CRUSHED, v, o, R.count[v]); continue; }
        setLiege(st, v, -1);
        chronicle(st, angry ? CHRONICLE.LEFT_ANGRY : CHRONICLE.LEFT_STRONG, v, o, R.count[v]);
    }
}

/** The realm's most populous barony (its new seat). */
export function biggest(st, r) {
    const { R, bar } = st;
    let s = -1;
    for (let b = R.head[r]; b >= 0; b = bar.next[b]) if (s < 0 || bar.people[b] > bar.people[s] || bar.people[b] === bar.people[s] && b < s) s = b;
    return s;
}
