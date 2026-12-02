// The techs (tech/README.md): each module's own list, the pack's techs/<module>.tsv (or techs/<module>/<group>.tsv), read by pack.js into pack.techs.
// A tech is known by realms, one bit each, in Int32 words (st.R.tk0, tk1, ...). Any tech can be learned while the tech
// module is on, whichever module lists it; a module uses a tech's effects only while that module is on (off, Trade's
// bronze smelting is still learned, so War's bronze weapons can follow).
//
// An effect is `verb stat [good] amount [where]`: `modify yield grain ++ floodplain`. Only some are wired yet (WIRED):
// a realm's few multipliers in st.R (TECH_FIELDS), each 1 + TECH_STEP × the steps it has learned (+ 1, ++ 2, +++ 3,
// - −1, +30% 0.3 / TECH_STEP), never below 0.1. The rest wait for their module or for the ground they name (the
// settings list them as "later").

/** The columns of a techs/<module>.tsv. */
export const TECH_COLUMNS = ['id', 'name', 'field', 'era', 'needs', 'needs_any', 'discover', 'practice', 'land', 'effects', 'invent', 'spread', 'fragile', 'target_year', 'where', 'earth'];
export const FIELDS = ['Food', 'Animals', 'Craft', 'War', 'Building', 'Transport', 'Trade', 'Rule', 'Scholarship'];
export const ERAS = ['neolithic', 'bronze', 'iron', 'castle'];
/** How each invent class and spread class reads its knob (pack.tsv). hearth: a domestication, invented where its wild
 *  ancestor grows; for now as rare as `once`, its ground not yet read. */
export const INVENT = { hearth: 'RATE_HEARTH', once: 'RATE_ONCE', rare: 'RATE_RARE', common: 'RATE_COMMON' };
export const SPREAD = { fast: 'COPY_FAST', normal: 'COPY_NORMAL', slow: 'COPY_SLOW', guarded: 'COPY_GUARDED' };
/** What a realm's own baronies must hold before it can invent a tech (`discover`; all of them). */
export const DISCOVER = ['farmers', 'herders', 'coast'];
/** Who must be doing the work for the invent roll to count (`practice`; any of them): you only find the next step in
 *  mining, fishing or building while you mine, fish or build. Copying needs it too, on both sides (tech.js). */
export const PRACTICE = ['foragers', 'fishers', 'farmers', 'herders', 'riders', 'miners', 'smiths', 'potters', 'weavers', 'builders',
    'carters', 'sailors', 'merchants', 'officials', 'scribes', 'priests', 'healers', 'soldiers'];
/** Where a realm's practices come from (modules/tech.js). The ground: foragers, farmers and herders where a barony lives
 *  that way (land.js WAY), fishers where one has a coast, a river or a lake. The rest: knowing any of these techs, the
 *  first that puts people to that work (herders also come with Herding: farmers keep animals). Unknown ids are skipped. */
export const PRACTICE_BY = {
    herders: ['herding'],
    riders: ['bit_and_bridle', 'chariot_horses', 'camel_saddle', 'mounted_warfare'],
    miners: ['flint_mining', 'copper_mining'],
    smiths: ['copper_working'],
    potters: ['pottery'],
    weavers: ['weaving'],
    builders: ['villages'],
    carters: ['wheel', 'animal_packing', 'sledge'],
    sailors: ['dugout_canoe', 'outrigger_canoe'],
    merchants: ['weights_and_measures', 'donkey_caravans', 'merchant_colonies', 'markets'],
    officials: ['chiefdom'],
    scribes: ['writing'],
    priests: ['ancestor_shrines', 'megaliths', 'monuments'],
    healers: ['herbal_lore'],
    soldiers: ['sling_and_mace'],
};
/** The kinds of land a tech can be invented in (`land`; any of them, empty = anywhere): the archetype trees' gate,
 *  rolled each year by the people living there. Each barony's kinds come from its climate and ground (land.js
 *  landKinds); copying ignores them. */
export const LANDS = ['tropical_forest', 'savanna', 'desert', 'steppe', 'mediterranean', 'temperate_forest', 'boreal_forest', 'tundra',
    'sea_ice', 'mountains', 'hills', 'loess', 'river', 'lake', 'marsh', 'coast', 'islands'];

/** The realm multipliers the wired effects build (state.js makes them when techs are on). Two are not multipliers:
 *  tSpan counts the span's steps (each `span +` one, `-` one off; vassals.md, the span: SPAN_BASE × SPAN_STEP^steps) and
 *  tRank is the highest title tier the realm's Rule techs unlock (TIERS; vassals.md, the rank gate). */
export const TECH_FIELDS = ['tFarm', 'tHerd', 'tReach', 'tArmy', 'tDef', 'tSpan', 'tRank', 'tSiege', 'tExpand', 'tCoh', 'tDrift', 'tSchol', 'tSpread', 'tWild', 'tTrade', 'tVolume', 'tStore', 'tResist', 'tSea', 'tSail', 'tAid', 'tGather', 'tCredit', 'tCorrupt', 'tOdds', 'tContag', 'tLethal'];
/** Each field's value before any tech: 1 for a multiplier, no span steps, rank 1 (one barony, no vassals); no hull
 *  (tSea, tSail: the best hull's leg in km and speed in km a day, 0 none: the rafts' SEA_HOP_KM and SEA_KM) and no aid
 *  steps (tAid; sea.js, world/sea.md "The sea ladder"). */
export const TECH_START = { tSpan: 0, tRank: 1, tSea: 0, tSail: 0, tAid: 0 };
/** The fields a level sets (`=N`: the best known wins), not a step. */
export const LEVEL_FIELDS = new Set(['tSea', 'tSail']);
export const techStart = f => TECH_START[f] ?? 1;
/** The title tiers `unlock_title_tier` names, as ranks (vassals.md, the rank gate): a tribe still rules one barony. */
export const TIERS = { tribe: 1, chiefdom: 2, nobility: 3, king: 4, emperor: 5 };
// (fish counts as farming's food for now: fishers have no cap of their own yet; owner, 2026-12-02: "fish weirs can actually
// just be a food increase for now")
const FOODS = new Set(['', 'grain', 'roots', 'oil_fruit', 'wine', 'fish']);
/** The wired effects: [stat, good test, the fields it raises, the module that must be on, 'level' for an `=N`
 *  effect (else steps or a %)]. */
const WIRED = [
    ['pop_cap', g => g === '', ['tFarm', 'tHerd', 'tWild'], 'population'],
    // (2026-12-02: the wild food foragers live on, game, plants and fish; named for some land, it counts everywhere)
    ['wild_cap', g => g === '', ['tWild'], 'population'],
    ['yield', g => FOODS.has(g), ['tFarm'], 'food'],
    ['yield', g => g === 'livestock', ['tHerd'], 'food'],
    ['admin_reach', g => g === '', ['tReach'], 'meters'],
    ['army_size', g => g === '', ['tArmy'], 'war'],
    ['defence', g => g === '', ['tDef'], 'war'],
    ['span', g => g === '', ['tSpan'], 'war'],
    // (2026-12-02: siege works against the target's walls (war.js), expand_cost on the farming front's time to a new
    // barony (spreading.js: − a step is 15% sooner), cohesion against the people's standing grievances, far rule and a
    // foreign court (meters.js))
    ['siege', g => g === '', ['tSiege'], 'war'],
    ['expand_cost', g => g === '', ['tExpand'], 'spreading'],
    ['cohesion', g => g === '', ['tCoh'], 'meters'],
    ['culture_drift', g => g === '', ['tDrift'], 'culture'],   // (drift.js: × the random step, at least half)
    ['scholarship', g => g === '', ['tSchol'], 'tech'],         // (tech.js: × its inventing)
    ['spread', g => g === '', ['tSpread'], 'tech'],             // (tech.js: × its copying from a neighbour)
    // (2026-12-02: with no goods flowing yet, trade is contact: its reach carries a realm's copying past its border, its
    // volume raises the odds; tech/README.md, "Trade has none": they widen contact for tech spread when trade is off)
    ['trade_reach', g => g === '', ['tTrade'], 'tech'],         // (tech.js: TRADE_DAYS × (tTrade − 1) days past the border)
    ['trade_volume', g => g === '', ['tVolume'], 'tech'],       // (tech.js: × its copying)
    // (2026-12-02, food.js: what a barony's store can keep, × and its rot ÷; famine's deaths ÷)
    ['storage', g => g === '', ['tStore'], 'food'],
    ['collapse_resist', g => g === '', ['tResist'], 'food'],
    // (2026-12-02, sea.js: a hull's leg and speed (=N, the best known wins), an aid's step × AID_STEP on the leg)
    ['sea_reach', g => g === '', ['tSea'], 'tech', 'level'],
    ['sail_km_per_day', g => g === '', ['tSail'], 'tech', 'level'],
    ['sea_reach', g => g === '', ['tAid'], 'tech'],
    // (2026-12-02, treasury.js: × what reaches the crown; × what it can borrow and ÷ its interest; × corruption's growth)
    ['gather', g => g === '', ['tGather'], 'treasury'],
    ['credit', g => g === '', ['tCredit'], 'treasury'],
    ['corruption_growth', g => g === '', ['tCorrupt'], 'treasury'],
    // (2026-12-02, disease.js: the people's crowd disease, × the odds of an outbreak, × its spread, × its deaths; a route
    // named (water, vector, contact) counts for every outbreak for now; herds' and crops' wait for food's afflictions)
    ['outbreak_odds', g => g === 'people', ['tOdds'], 'disease'],
    ['outbreak_spread', g => g === 'people', ['tContag'], 'disease'],
    ['lethality', g => g === 'people', ['tLethal'], 'disease'],
];

/** One effect read: { text, verb, stat, good, steps, pct, where, fields, module } (fields empty: not wired yet). */
export function parseEffect(text) {
    const w = text.trim().split(/\s+/), verb = w[0];
    const e = { text: text.trim(), verb, stat: '', good: '', steps: 0, pct: 0, where: '', fields: [], module: '' };
    if (verb !== 'modify') {
        e.stat = verb; e.good = w.slice(1).join(' ');
        if (verb === 'unlock_title_tier' && TIERS[e.good]) { e.tier = TIERS[e.good]; e.fields = ['tRank']; e.module = 'war'; }
        return e;
    }
    e.stat = w[1] || '';
    const i = w.findIndex((x, j) => j > 1 && /^[-+=]/.test(x));
    if (i < 0) { e.good = w.slice(2).join(' '); e.steps = 1; }
    else {
        e.good = w.slice(2, i).join(' '); e.where = w.slice(i + 1).join(' ');
        const a = w[i];
        if (/^[+-]+$/.test(a)) e.steps = (a[0] === '+' ? 1 : -1) * a.length;
        else if (/^[+-]\d+%$/.test(a)) e.pct = Number(a.slice(0, -1)) / 100;
        else if (/^=\d+(\.\d+)?$/.test(a)) e.level = Number(a.slice(1));   // (=N: a level, not a step)
        else e.good = w.slice(2).join(' ');
    }
    // (an effect named for some land only (`where`: river, dry, forest, town …) counts for the whole realm for now, a plain
    // step of its stat; owner, 2026-12-02, of the food techs: "just a food increase for now")
    if (e.steps || e.pct || e.level) for (const [stat, ok, fields, module, kind] of WIRED) {
        if (stat !== e.stat || !ok(e.good) || (kind === 'level') !== !!e.level) continue;
        e.fields = fields; e.module = module; break;
    }
    return e;
}

/** A tech row (pack.js) made whole: its lists split and its effects read. */
export function techOf(row, module) {
    const list = s => (s || '').split(/[\s|]+/).filter(Boolean);
    return {
        id: row.id, name: row.name, field: row.field, era: row.era, module,
        needs: list(row.needs), any: list(row.needs_any), discover: list(row.discover),
        practice: list(row.practice), land: list(row.land),
        effects: (row.effects || '').split(';').map(s => s.trim()).filter(Boolean).map(parseEffect),
        invent: row.invent, spread: row.spread, fragile: row.fragile === 'y',
        target: row.target_year === '' || row.target_year == null ? null : Number(row.target_year),
        where: row.where, earth: row.earth, line: row.line,
    };
}

/** The techs as the history reads them: bit masks for their needs, their yearly odds per class, their effects by field.
 *  { n, W, list, index, needs, any (n × W words), hasAny, discover (bits: 1 farmers, 2 herders, 4 coast), practice,
 *    land (bits: PRACTICE, LANDS; 0 land: anywhere), makes (the practices knowing it adds, PRACTICE_BY), rate, copy,
 *    adds (per tech: [field index, steps, pct] triples) } */
export function compileTechs(techs, K) {
    const n = techs.length, W = Math.max(1, Math.ceil(n / 32)), index = new Map(techs.map((t, i) => [t.id, i]));
    const needs = new Int32Array(n * W), any = new Int32Array(n * W), hasAny = new Uint8Array(n), discover = new Uint8Array(n);
    const practice = new Uint32Array(n), land = new Uint32Array(n), makes = new Uint32Array(n);   // (bits: PRACTICE, LANDS; makes: the practices knowing it adds)
    const rate = new Float64Array(n), copy = new Float64Array(n), adds = [];
    const bit = (A, t, id) => { const j = index.get(id); if (j !== undefined) A[t * W + (j >> 5)] |= 1 << (j & 31); };
    techs.forEach((t, i) => {
        for (const id of t.needs) bit(needs, i, id);
        for (const id of t.any) bit(any, i, id);
        hasAny[i] = t.any.length ? 1 : 0;
        for (const d of t.discover) discover[i] |= 1 << DISCOVER.indexOf(d);
        for (const p of t.practice) practice[i] |= 1 << PRACTICE.indexOf(p);
        for (const l of t.land) land[i] |= 1 << LANDS.indexOf(l);
        rate[i] = K[INVENT[t.invent]] ?? 0;
        copy[i] = K[SPREAD[t.spread]] ?? 0;
        adds.push(t.effects.flatMap(e => e.fields.map(f => ({ f: TECH_FIELDS.indexOf(f), steps: e.steps, pct: e.pct, tier: e.tier || 0, level: e.level || 0, module: e.module }))));
    });
    for (const [p, ids] of Object.entries(PRACTICE_BY)) for (const id of ids) { const j = index.get(id); if (j !== undefined) makes[j] |= 1 << PRACTICE.indexOf(p); }
    return { n, W, list: techs, index, needs, any, hasAny, discover, practice, land, makes, rate, copy, adds };
}
