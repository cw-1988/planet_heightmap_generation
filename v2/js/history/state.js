// The history's whole state: typed arrays only, so a keyframe is a copy and a restore is a copy back. Baronies are fixed
// for the run (baronies.js); realms are born and fall, in arrays that grow. Each realm keeps its baronies in a linked
// list and its vassals in another, so a barony or a vassal changes hands in O(1). Realm ids are never reused (the film
// and the chronicle name them), so the modules walk st.live, the living realms in id order, not every realm ever made: by
// 2,000 years nine in ten have fallen (2026-11-30: the loops over all of them were most of a month's time, and grew
// without end).

import { Heap } from './heap.js';
import { arcKm } from './math.js';
import { roll, what } from './roll.js';
import { compileTechs, TECH_FIELDS, techStart } from './techs.js';

const W_RULER = what('ruler');

const I32 = ['seat', 'liege', 'born', 'lastWar', 'kin', 'kinUntil', 'head', 'count', 'vHead', 'vNext', 'vPrev', 'rulerBorn', 'dynasty', 'cult'];
const F64 = ['people', 'room', 'gPeople', 'gRoom', 'lords', 'shame', 'spoils', 'hazard', 'threshold', 'weary', 'clx', 'cly',
    'gold', 'debt', 'corrupt', 'taxUp', 'spent'];   // (the treasury's books: treasury.js)
const U8 = ['alive', 'dirty'];
const BAR_F64 = ['people'];
const BAR_F32 = ['pH', 'lH', 'expTax', 'expFood', 'expSpoils', 'food', 'store', 'sick', 'sev', 'immune', 'distH', 'distC', 'distS', 'lx', 'ly'];   // (distS: to the nearest seat of its top realm's tree, dist.js; store: food kept, in years of need, food.js; sick, sev, immune: disease.js)
const BAR_I32 = ['settled', 'holder', 'from', 'next', 'prev', 'cult', 'mood', 'pop', 'sickShown'];   // (mood: the meters as the film last showed them; pop: the people; sickShown: the epidemic's band, film.js)
/** Each culture's row in st.cultures (cultures/README.md): the month it was born, its parent (-1: a seeded people) and
 *  the barony it was born at. */
export const CULTURE_ROW = 3;

/** A growable Int32 list. */
export class List {
    constructor(cap = 256) { this.a = new Int32Array(cap); this.n = 0; }
    /** Up to five values (no array made per call: 2026-11-30, the lists take hundreds of pushes a month). */
    push(x0, x1, x2, x3, x4) {
        const k = arguments.length;
        // (by half, not double: growing holds the old array and the new at once, and a list that has just doubled is half
        // empty; memory.md, step 2)
        if (this.n + k > this.a.length) { const A = new Int32Array(Math.max(Math.ceil(this.a.length * 1.5), this.n + k)); A.set(this.a.subarray(0, this.n)); this.a = A; }
        const a = this.a;
        a[this.n++] = x0;
        if (k > 1) { a[this.n++] = x1; if (k > 2) { a[this.n++] = x2; if (k > 3) { a[this.n++] = x3; if (k > 4) a[this.n++] = x4; } } }
    }
    /** Each b in [0, n) whose flag F[b] is set, in order (F a Uint8Array from offset 0: read four at a time). */
    pushFlagged(F, n) {
        const w = n >> 2, W = new Int32Array(F.buffer, F.byteOffset, w);
        for (let i = 0; i < w; i++) if (W[i]) { const b = i << 2; for (let j = b; j < b + 4; j++) if (F[j]) this.push(j); }
        for (let b = w << 2; b < n; b++) if (F[b]) this.push(b);
    }
}
// SPLIT: baronies rose and broke away (a revolt); FELL: the last barony lost (other = by whom, size 1 = overthrown by
// rebels, 0 = conquered); LEFT_ANGRY / LEFT_STRONG: a vassal broke free, its lords in revolt or grown stronger than
// its liege; CRUSHED: a vassal's bid to break free was beaten back; PARTED: a younger heir took a share of the realm
// (other) at its ruler's death (succession.js). PEOPLE: a new people split off (realm = the new culture, other = its
// parent, size = the barony at its heart); ADOPTED: a court took up its subjects' culture (realm, other = the culture it
// left, size = the one it took up; culture.js).
// INVENTED: a tech known nowhere before was worked out (realm, other = the tech's place in pack.techs; tech.js).
/** The causes of death the history counts (st.dead[cause]): fights for land or homage (war.js), a vassal's fight to go
 *  free or the liege's to hold it (war.js), famine (food.js), epidemics (disease.js). */
export const DEAD = { WAR: 0, BREAK: 1, FAMINE: 2, DISEASE: 3 };
const DEATHS = 4;
/** A kept run's deaths as st.dead: an older run's single number was the war's. */
export const deadOf = d => (d == null ? new Float64Array(DEATHS) : typeof d === 'number' ? Float64Array.from([d, 0, 0, 0]) : Float64Array.from({ length: DEATHS }, (_, i) => d[i] ?? 0));
export const CHRONICLE = { FOUNDED: 1, SPLIT: 2, FELL: 3, LEFT_ANGRY: 4, LEFT_STRONG: 5, CRUSHED: 6, PARTED: 7, PEOPLE: 8, ADOPTED: 9, INVENTED: 10 };

export function makeState(B, pack, seed) {
    const n = B.n, K = pack.knobs;
    const st = {
        seed: seed | 0, K, B, n, m: 0, F: { ...pack.features }, dead: new Float64Array(DEATHS),   // (dead: everyone died so far, by cause: DEAD)
        months: (Number(pack.meta.end_year) - Number(pack.meta.start_year)) * 12,
        startYear: Number(pack.meta.start_year),
        bar: {}, R: { n: 0, size: 0 },
        heap: new Heap(1 << 12), src: new List(), dst: new List(), waiting: new List(),
        chronicle: new List(), changed: new List(), mark: new Uint8Array(n), lieged: new List(), live: new List(), dirty: new List(),   // (dirty: the realms marked R.dirty, dist.js)
        topsVer: 0,   // (bumped whenever a liege changes or a realm is made: topsLive's cache)
        cultures: new List(), cultMoved: new List(), moodMoved: new List(), popMoved: new List(), sickMoved: new List(),   // (cultMoved / moodMoved / popMoved: baronies whose culture / shown mood / shown people changed this month, for the film)
        on: Object.fromEntries(Object.entries(pack.modules).map(([k, v]) => [k, v > 0])),
    };
    // the techs (tech module on): each realm's known techs in words tk0…, its multipliers from them (techs.js), and the
    // month each tech was first worked out anywhere (-1: not yet)
    st.T = st.on.tech && pack.techs?.length ? compileTechs(pack.techs, K) : null;
    st.tk = st.T ? Array.from({ length: st.T.W }, (_, i) => `tk${i}`) : [];
    st.fields = [[[...I32, ...st.tk], Int32Array], [[...F64, ...(st.T ? TECH_FIELDS : [])], Float64Array], [U8, Uint8Array]];
    st.techFirst = new Int32Array(st.T ? st.T.n : 0).fill(-1);
    for (const f of BAR_F64) st.bar[f] = new Float64Array(n);
    for (const f of BAR_F32) st.bar[f] = new Float32Array(n);
    for (const f of BAR_I32) st.bar[f] = new Int32Array(n).fill(-1);
    st.bar.distH.fill(Infinity); st.bar.distC.fill(Infinity); st.bar.distS.fill(Infinity);
    growRealms(st, Math.max(64, n >> 2));
    // each edge's seat-to-seat km (the farming front's distance)
    const g = B.graph, km = new Float32Array(g.to.length);
    for (let a = 0; a < n; a++) for (let e = g.off[a]; e < g.off[a + 1]; e++) km[e] = arcKm(B.lat[a], B.lon[a], B.lat[g.to[e]], B.lon[g.to[e]]);
    st.km = km;
    // each barony's cap with the first techniques: the land's potential, only FIELD_SHARE of it cleared and worked
    // (hoe and stone axe, gardens by the village; population.md). Fixed for the run until a tech raises it.
    st.cap = new Float64Array(n);
    for (let b = 0; b < n; b++) st.cap[b] = B.first[b] * K.FIELD_SHARE;
    return st;
}

const realmFields = st => st.fields.flatMap(([list]) => list);
// (with helpers (pool.js) the new arrays are made in shared memory at once: made plain, the pool then copied each into
// shared memory at its next pass, three copies of the realm table at once beside the helpers' old one; memory.md, step 2)
function growRealms(st, cap) {
    const R = st.R, old = R.size;
    for (const [list, T] of st.fields) for (const f of list) {
        const A = st.pool ? new T(new SharedArrayBuffer(cap * T.BYTES_PER_ELEMENT)) : new T(cap);
        if (T === Int32Array) A.fill(-1);
        if (old) A.set(R[f].subarray(0, old));
        R[f] = A;
    }
    R.size = cap;
}

/** A new realm with its seat at barony `seat` (the seat's barony is not moved here). */
export function newRealm(st, seat) {
    const R = st.R;
    if (R.n === R.size) growRealms(st, Math.ceil(R.size * 1.5));   // (by half: the realm table is the state's biggest part on a long run)
    const r = R.n++;
    st.live.push(r); st.topsVer++;
    R.seat[r] = seat; R.liege[r] = -1; R.born[r] = st.m; R.lastWar[r] = st.m; R.kin[r] = -1; R.kinUntil[r] = -1;
    R.head[r] = -1; R.count[r] = 0; R.vHead[r] = -1; R.vNext[r] = -1; R.vPrev[r] = -1; R.alive[r] = 1; R.dirty[r] = 0; markDirty(st, r);
    R.people[r] = R.room[r] = R.gPeople[r] = R.gRoom[r] = R.lords[r] = R.shame[r] = R.spoils[r] = R.hazard[r] = R.weary[r] = 0;
    R.gold[r] = R.debt[r] = R.corrupt[r] = R.taxUp[r] = R.spent[r] = 0;
    R.threshold[r] = -1;
    // its ruler (succession.js): a dynasty of its own, a founder of HEIR_AGE ± 10 (the age kept as a birth month)
    // its court's culture: its seat's (an heir's court takes its parent's instead, succession.js)
    R.cult[r] = st.bar.cult[seat]; R.clx[r] = st.bar.lx[seat]; R.cly[r] = st.bar.ly[seat];
    R.dynasty[r] = r; R.rulerBorn[r] = st.m - Math.round(12 * ((st.K.HEIR_AGE ?? 25) - 10 + 20 * roll(st.seed, st.m, W_RULER, r)));
    // its techs: those of the realm its seat is taken from, or (a new village) of the realm its settlers came from;
    // none for a seeded people (seed-peoples.js gives them theirs)
    if (st.T) {
        const bar = st.bar, from = bar.holder[seat] >= 0 ? bar.holder[seat] : bar.from[seat] >= 0 ? bar.holder[bar.from[seat]] : -1;
        for (const f of st.tk) R[f][r] = from >= 0 ? R[f][from] : 0;
        for (const f of TECH_FIELDS) R[f][r] = from >= 0 ? R[f][from] : techStart(f);
    }
    return r;
}

/** Marks realm r's distances out of date (dist.js walks it again when next needed). */
export function markDirty(st, r) { if (!st.R.dirty[r]) { st.R.dirty[r] = 1; st.dirty.push(r); } }

/** Barony b to realm r (or -1). Keeps both lists, the film's change list and the dirty flags. */
export function setHolder(st, b, r) {
    const { bar, R } = st, was = bar.holder[b];
    if (was === r) return;
    if (was >= 0) {
        const p = bar.prev[b], q = bar.next[b];
        if (p >= 0) bar.next[p] = q; else R.head[was] = q;
        if (q >= 0) bar.prev[q] = p;
        R.count[was]--; markDirty(st, was); markDirty(st, top(st, was));
    }
    bar.holder[b] = r; bar.prev[b] = -1; bar.next[b] = -1;
    if (r >= 0) {
        const h = R.head[r];
        bar.next[b] = h; if (h >= 0) bar.prev[h] = b; R.head[r] = b;
        R.count[r]++; markDirty(st, r); markDirty(st, top(st, r));
    }
    changed(st, b);
}

/** Realm v becomes a vassal of l (or free, l = -1). The film's realm list gets v. */
export function setLiege(st, v, l) {
    const R = st.R, was = R.liege[v];
    if (was === l) return;
    if (was >= 0) {
        markDirty(st, top(st, was));
        const p = R.vPrev[v], q = R.vNext[v];
        if (p >= 0) R.vNext[p] = q; else R.vHead[was] = q;
        if (q >= 0) R.vPrev[q] = p;
    }
    R.liege[v] = l; R.vPrev[v] = -1; R.vNext[v] = -1;
    if (l >= 0) { const h = R.vHead[l]; R.vNext[v] = h; if (h >= 0) R.vPrev[h] = v; R.vHead[l] = v; markDirty(st, top(st, l)); }
    markDirty(st, v); st.topsVer++;
    st.lieged.push(v);
}

/** The age in years of realm r's ruler. */
export const rulerAge = (st, r) => (st.m - st.R.rulerBorn[r]) / 12;

/** Drop the fallen from st.live (at each month's start, so a run gone on from a keyframe walks the same list). A fallen
 *  realm's numbers stay as they were when it was dropped: nothing reads them. */
export function pruneLive(st) {
    const L = st.live, A = st.R.alive;
    let k = 0;
    for (let i = 0; i < L.n; i++) if (A[L.a[i]]) L.a[k++] = L.a[i];
    L.n = k;
}
export const top = (st, r) => { const L = st.R.liege; while (L[r] >= 0) r = L[r]; return r; };
/** Every realm's top realm at once (n realms, their lieges): each chain walked once. */
export function topsOf(liege, n, out = new Int32Array(n)) {
    out.fill(-1, 0, n);
    const path = [];
    for (let r = 0; r < n; r++) {
        let x = r;
        while (out[x] < 0 && x < n && liege[x] >= 0) { path.push(x); x = liege[x]; }
        const t = out[x] >= 0 ? out[x] : x;
        out[x] = t;
        while (path.length) out[path.pop()] = t;
    }
    return out;
}
const tops = { out: null, st: null, ver: -1 };   // (the last topsLive: its array, state and version)
/** topsOf for the living realms only (st.live), into out (grown when short; the array returned). Other realms' entries
 *  are left as they were: a holder and every liege above it are alive. */
export function topsLive(st, out) {
    const { R, live } = st, liege = R.liege, a = live.a, n = live.n;
    if (out && out === tops.out && st === tops.st && st.topsVer === tops.ver && out.length >= R.n) return out;   // (no liege changed, no realm made)
    if (!out || out.length < R.n) out = new Int32Array(Math.max(1024, R.size));
    tops.out = out; tops.st = st; tops.ver = st.topsVer;
    for (let i = 0; i < n; i++) out[a[i]] = -1;
    const path = [];
    for (let i = 0; i < n; i++) {
        let x = a[i];
        while (out[x] < 0 && liege[x] >= 0) { path.push(x); x = liege[x]; }
        const t = out[x] >= 0 ? out[x] : x;
        out[x] = t;
        while (path.length) out[path.pop()] = t;
    }
    return out;
}
/** f(r) for r and every realm under it (vassals, their vassals...), in a fixed order. */
export function group(st, r, f) {
    const R = st.R, stack = [r];
    while (stack.length) { const x = stack.pop(); f(x); for (let v = R.vHead[x]; v >= 0; v = R.vNext[v]) stack.push(v); }
}
export function changed(st, b) { if (!st.mark[b]) { st.mark[b] = 1; st.changed.push(b); } }

export function chronicle(st, kind, realm, other, size) { st.chronicle.push(st.m, kind, realm, other, size); }

/** The realm has no baronies left: it falls (to realm by, conquered or, how = 1, overthrown); its vassals go free. */
export function fall(st, r, by = -1, how = 0) {
    const R = st.R;
    if (!R.alive[r]) return;
    R.alive[r] = 0;
    while (R.vHead[r] >= 0) setLiege(st, R.vHead[r], -1);
    if (R.liege[r] >= 0) setLiege(st, r, -1);
    chronicle(st, CHRONICLE.FELL, r, by, how);
}

/** A copy of everything that changes (a keyframe). */
export function snapshot(st) {
    const R = {};
    for (const f of realmFields(st)) R[f] = st.R[f].slice(0, st.R.n);
    const bar = {};
    for (const f in st.bar) bar[f] = st.bar[f].slice();
    const list = l => l.a.slice(0, l.n);
    return {
        m: st.m, Rn: st.R.n, R, bar, src: list(st.src), dst: list(st.dst), waiting: list(st.waiting), chronicle: list(st.chronicle), cultures: list(st.cultures),
        heap: { k: st.heap.k.slice(0, st.heap.n), v: st.heap.v.slice(0, st.heap.n) }, techFirst: st.techFirst.slice(),
    };
}
/** The state as snapshot() takes it, a field at a time (memory.md, step 9): { m, Rn, parts: [path, array, length] },
 *  each array the state's own (copy it before keeping it), paths as snapshot's ('R.seat', 'bar.people', 'heap.k', 'src',
 *  …). history-keep.js keeps a checkpoint field by field from these instead of copying the whole state at once. */
export function snapshotParts(st) {
    const out = [];
    for (const f of realmFields(st)) out.push([`R.${f}`, st.R[f], st.R.n]);
    for (const f in st.bar) out.push([`bar.${f}`, st.bar[f], st.bar[f].length]);
    for (const k of ['src', 'dst', 'waiting', 'chronicle', 'cultures']) out.push([k, st[k].a, st[k].n]);
    out.push(['heap.k', st.heap.k, st.heap.n], ['heap.v', st.heap.v, st.heap.n], ['techFirst', st.techFirst, st.techFirst.length]);
    return { m: st.m, Rn: st.R.n, parts: out };
}
/** A snapshot put together again from snapshotParts' arrays: { path: array } and { m, Rn }. */
export function snapshotOf(at, arrays) {
    const s = { m: at.m, Rn: at.Rn, R: {}, bar: {}, heap: {} };
    for (const [path, a] of Object.entries(arrays)) {
        const [o, k] = path.split('.');
        if (k === undefined) s[o] = a; else s[o][k] = a;
    }
    return s;
}
/** The state back at a keyframe, its chronicle too. */
export function restore(st, s) {
    st.m = s.m;
    if (st.R.size < s.Rn) growRealms(st, s.Rn);
    st.R.n = s.Rn;
    for (const f in s.R) { st.R[f].set(s.R[f]); }
    for (const f in s.bar) st.bar[f].set(s.bar[f]);
    const put = (l, a) => { if (l.a.length < a.length) l.a = new Int32Array(a.length * 2); l.a.set(a); l.n = a.length; };
    put(st.src, s.src); put(st.dst, s.dst); put(st.waiting, s.waiting);
    put(st.chronicle, s.chronicle); put(st.cultures, s.cultures);
    if (s.techFirst) st.techFirst.set(s.techFirst);
    if (st.heap.k.length < s.heap.k.length) { st.heap.k = new Float64Array(s.heap.k.length); st.heap.v = new Int32Array(s.heap.k.length); }
    st.heap.k.set(s.heap.k); st.heap.v.set(s.heap.v); st.heap.n = s.heap.k.length;
    st.changed.n = 0; st.mark.fill(0); st.lieged.n = 0; st.cultMoved.n = 0; st.moodMoved.n = 0; st.popMoved.n = 0; st.sickMoved.n = 0;
    st.live.n = 0; st.dirty.n = 0; st.topsVer++;
    for (let r = 0; r < s.Rn; r++) { if (st.R.alive[r]) st.live.push(r); if (st.R.dirty[r]) st.dirty.push(r); }   // (a dead realm's flag too: the walk clears it)
}

/** A 32-bit hash of the whole state (the determinism checks compare these). */
export function stateHash(st) {
    let h = 0x811c9dc5;
    const eat = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); for (let i = 0; i < u.length; i++) h = Math.imul(h ^ u[i], 0x01000193); };
    for (const f in st.bar) eat(st.bar[f]);
    for (const f of realmFields(st)) eat(st.R[f].subarray(0, st.R.n));
    if (st.T) eat(st.techFirst);
    eat(st.chronicle.a.subarray(0, st.chronicle.n));
    eat(st.cultures.a.subarray(0, st.cultures.n));
    return h >>> 0;
}

/** What barony b's land feeds under its holder's techs: st.cap × the holder's farmers', herders' or (a barony that lives
 *  by gathering) foragers' multiplier (tech.js;
 *  st.cap alone with techs off or no holder). Runs on the pool's helpers too: it reads only shared arrays. In a loop
 *  over the baronies, take capsOf(st) once and call capAt (the realm table's lookups are slow, done per barony). */
export const capsOf = st => ({ cap: st.cap, holder: st.bar.holder, way: st.B.way, farm: st.R.tFarm || null, herd: st.R.tHerd || null, wild: st.R.tWild || null });
export function capAt(c, b) {
    const h = c.holder[b];
    return h < 0 || !c.farm ? c.cap[b] : c.cap[b] * (c.way[b] === 2 ? c.herd : c.way[b] === 3 && c.wild ? c.wild : c.farm)[h];
}
export const capOf = (st, b) => capAt(capsOf(st), b);
/** How far realm r rules, days of travel: ADMIN_DAYS × ADMIN_REACH × its reach multiplier (tech.js). */
export const reachOf = (st, r) => st.K.ADMIN_DAYS * st.K.ADMIN_REACH * (st.R.tReach && r >= 0 ? st.R.tReach[r] : 1);
/** Realm r's techs' multiplier on its levy (army) or on its strength when attacked (walls); 1 with techs off. */
export const levyOf = (st, r) => st.R.tArmy ? st.R.tArmy[r] : 1;
export const wallsOf = (st, r) => st.R.tDef ? st.R.tDef[r] : 1;
/** Realm r's siege against walls: a target's walls count walls ÷ siege, never below open ground (1). */
export const siegeOf = (st, r) => st.R.tSiege && r >= 0 ? st.R.tSiege[r] : 1;
/** Realm r's techs' multiplier on the farming front's time to a new barony (expand_cost; below 1 sooner): at most twice
 *  as fast (the steps add, and a realm with most of the land techs would otherwise sit at learn's floor, 0.1). */
export const expandOf = (st, r) => st.R.tExpand && r >= 0 ? Math.max(0.5, st.R.tExpand[r]) : 1;
/** Realm r's cohesion: its people's standing grievances (far rule, a foreign court) are divided by it. */
export const cohOf = (st, r) => st.R.tCoh && r >= 0 ? st.R.tCoh[r] : 1;
/** How many direct vassals each holder in realm r's tree can handle (vassals.md, the span): SPAN_BASE × SPAN_STEP to
 *  the power of its techs' span steps, at least 1; SPAN_BASE with techs off. */
export const spanOf = (st, r) => Math.max(1, st.K.SPAN_BASE * Math.pow(st.K.SPAN_STEP, st.R.tSpan ? st.R.tSpan[r] : 0));
/** The highest rank realm r's techs allow (vassals.md, the rank gate: 1 a village, 2 a chiefdom ... 5 an empire);
 *  with techs off, no gate. Its tree may go rank − 1 tiers of vassals deep. */
export const rankOf = (st, r) => (st.R.tRank ? st.R.tRank[r] : Infinity);
/** The longest sea lane realm r can risk, km (sea.js): its best hull's leg (at least the rafts' SEA_HOP_KM) × AID_STEP
 *  for each aid step; with techs off, SEA_HOP_KM. And its speed at sea, km a day (at least SEA_KM). */
export const legOf = (st, r) => (st.R.tSea && r >= 0 ? Math.max(st.K.SEA_HOP_KM, st.R.tSea[r]) * Math.pow(st.K.AID_STEP, st.R.tAid[r]) : st.K.SEA_HOP_KM);
export const sailOf = (st, r) => (st.R.tSail && r >= 0 ? Math.max(st.K.SEA_KM, st.R.tSail[r]) : st.K.SEA_KM);
/** Travel days between two baronies' seats as the crow flies at cart speed (seat to seat across a realm's tree; over
 *  the land later). */
export const seatDays = (st, a, b) => arcKm(st.B.lat[a], st.B.lon[a], st.B.lat[b], st.B.lon[b]) / st.K.CART_KM;
