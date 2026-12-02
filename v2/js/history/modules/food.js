// Food (build.md; realms/food.md "Bad years and shocks", "Stores"): the harvest against need, the people's meter's food
// input. Each barony's harvest is its cap (st.cap: the first techniques' potential × FIELD_SHARE, × its holder's techs)
// × the year's luck, over its people. Kept at 0…FOOD_MAX, where more food stops mattering.
//
// - Bad years (decided in food.md, built 2026-12-02): the luck is 1 + the swing × a roll, drawn once a year for its
//   region (a square about REGION_KM across, so a drought hits the neighbours too) and once for the barony, REGION_SHARE
//   of its variance the region's. The swing is HARVEST_SWING, × DRY_SWING in steppe, savanna and desert (rain that comes
//   or doesn't), × WATERED_SWING on a river or a lake. Never below 0.
// - Stores: a barony keeps bar.store, in years of its people's need. A good year puts STORE_SHARE of what is left over in,
//   up to STORE_YEARS; ROT_YEAR of it rots a year, twice as fast in the wet tropics and half as fast in dry or cold land.
//   Its holder's storage techs (tStore: pits, granaries, jars, salting) multiply what it can keep and divide the rot. A
//   short year eats from it first.
// - Famine: what is still short kills, FAMINE_DEATH of the people a year per unit of shortfall, ÷ the holder's
//   collapse_resist techs (tResist). Fewer mouths, so the next month's harvest goes further: a famine ends itself, and
//   population regrows towards the cap.
// The starved are counted (st.dead, DEAD.FAMINE) for the Info panel.
// No raids on stores, state granaries or seed trap yet (food.md): those wait for the treasury and trade.
// Region and swing kinds are per barony, worked out once per land on each thread (the helpers too).

import { job, par, scratch } from '../jobs.js';
import { capsOf, capAt, DEAD } from '../state.js';
import { exp, cos } from '../math.js';
import { roll, what } from '../roll.js';
import { LANDS } from '../techs.js';

const FOOD_MAX = 2;   // (fixed: twice what the people need is plenty)
const W_REGION = what('harvest-region'), W_LOCAL = what('harvest-local');
const bit = k => 1 << LANDS.indexOf(k);
const DRY = bit('steppe') | bit('savanna') | bit('desert'), WATERED = bit('river') | bit('lake');
const HOT_WET = bit('tropical_forest') | bit('savanna'), KEEPS = bit('desert') | bit('steppe') | bit('tundra') | bit('boreal_forest');

// (per thread: each barony's region and its swing and rot classes, for one land and REGION_KM)
let lay = { B: null, km: 0, region: null, kind: null };
function layout(st) {
    const { B, K } = st;
    if (lay.B === B && lay.km === K.REGION_KM) return lay;
    const n = st.n, region = new Int32Array(n), kind = new Uint8Array(n), D = Math.PI / 180, RE = 6371;
    const rows = Math.max(1, Math.round(Math.PI * RE / K.REGION_KM));
    for (let b = 0; b < n; b++) {
        const y = Math.min(rows - 1, Math.floor((B.lat[b] + 90) / 180 * rows)), lat = -90 + (y + 0.5) * 180 / rows;
        const cols = Math.max(1, Math.round(2 * Math.PI * RE * cos(lat * D) / K.REGION_KM));
        region[b] = y * 65536 + Math.min(cols - 1, Math.floor((B.lon[b] + 180) / 360 * cols));
        const k = B.kinds ? B.kinds[b] : 0;
        // (bits: 1 dry, 2 watered, 4 hot and wet, 8 keeps well)
        kind[b] = (k & DRY ? 1 : 0) | (k & WATERED ? 2 : 0) | (k & HOT_WET ? 4 : 0) | (k & KEEPS ? 8 : 0);
    }
    return (lay = { B, km: K.REGION_KM, region, kind });
}
/** A roll near the normal: four uniforms, mean 0, variance 1. */
const normal = (seed, m, w, who) => (roll(seed, m, w, who, 0) + roll(seed, m, w, who, 1) + roll(seed, m, w, who, 2) + roll(seed, m, w, who, 3) - 2) * Math.sqrt(3);

// a: dt
const HARVEST = job('food', (st, a, lo, hi) => {
    const { K, bar, R } = st, caps = capsOf(st), dt = a[0], L = layout(st), y0 = st.m - st.m % 12;
    const tStore = R.tStore || null, tResist = R.tResist || null, holder = bar.holder, lost = st.scratch.starved;
    const share = Math.sqrt(K.REGION_SHARE), own = Math.sqrt(1 - K.REGION_SHARE);
    for (let b = lo; b < hi; b++) {
        const p = bar.people[b];
        lost[b] = 0;
        if (!(p > 0)) { bar.food[b] = 0; bar.store[b] = 0; continue; }
        const h = holder[b], kd = L.kind[b];
        const swing = K.HARVEST_SWING * (kd & 1 ? K.DRY_SWING : 1) * (kd & 2 ? K.WATERED_SWING : 1);
        const luck = Math.max(0, 1 + swing * (share * normal(st.seed, y0, W_REGION, L.region[b]) + own * normal(st.seed, y0, W_LOCAL, b)));
        let f = capAt(caps, b) * luck / p;
        // the store: rot, then a good year's leftovers in or a short year's need out
        const keep = tStore && h >= 0 ? tStore[h] : 1;
        let s = bar.store[b] * exp(-K.ROT_YEAR * (kd & 4 ? 2 : kd & 8 ? 0.5 : 1) * dt / keep);
        if (f > 1) s = Math.min(K.STORE_YEARS * keep, s + (f - 1) * K.STORE_SHARE * dt);
        else if (f < 1 && s > 0) { const take = Math.min(s, (1 - f) * dt); s -= take; f += take / dt; }
        bar.store[b] = s;
        // famine: what is still short kills
        if (f < 1) { bar.people[b] = p * exp(-K.FAMINE_DEATH * (1 - f) * dt / (tResist && h >= 0 ? tResist[h] : 1)); lost[b] = p - bar.people[b]; }
        bar.food[b] = Math.min(FOOD_MAX, f);
    }
});

export default {
    id: 'food', phase: 'land', requires: [], world: ['people'],
    run(st, ctx, dt) {
        const lost = scratch(st, 'starved', Float64Array, st.n);
        par(st, ctx, HARVEST, st.n, [dt]);
        // join: the starved, added up in barony order (st.dead's famine)
        let s = 0;
        for (let b = 0; b < st.n; b++) s += lost[b];
        st.dead[DEAD.FAMINE] += s;
    },
};
