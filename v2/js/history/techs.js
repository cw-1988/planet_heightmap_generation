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
 *  mining, fishing or building while you mine, fish or build. Not read by the roll yet. */
export const PRACTICE = ['foragers', 'fishers', 'farmers', 'herders', 'riders', 'miners', 'smiths', 'potters', 'weavers', 'builders',
    'carters', 'sailors', 'merchants', 'officials', 'scribes', 'priests', 'healers', 'soldiers'];
/** The kinds of land a tech can be invented in (`land`; any of them, empty = anywhere): the archetype trees' gate,
 *  rolled each year by the people living there. Not read by the roll yet. */
export const LANDS = ['tropical_forest', 'savanna', 'desert', 'steppe', 'mediterranean', 'temperate_forest', 'boreal_forest', 'tundra',
    'sea_ice', 'mountains', 'hills', 'loess', 'river', 'lake', 'marsh', 'coast', 'islands'];

/** The realm multipliers the wired effects build (state.js makes them when techs are on). */
export const TECH_FIELDS = ['tFarm', 'tHerd', 'tReach', 'tArmy', 'tDef'];
const FOODS = new Set(['', 'grain', 'roots', 'oil_fruit', 'wine']);
/** The wired effects: [stat, good test, the fields it raises, the module that must be on]. */
const WIRED = [
    ['pop_cap', g => g === '', ['tFarm', 'tHerd'], 'population'],
    ['yield', g => FOODS.has(g), ['tFarm'], 'food'],
    ['yield', g => g === 'livestock', ['tHerd'], 'food'],
    ['admin_reach', g => g === '', ['tReach'], 'meters'],
    ['army_size', g => g === '', ['tArmy'], 'war'],
    ['defence', g => g === '', ['tDef'], 'war'],
];

/** One effect read: { text, verb, stat, good, steps, pct, where, fields, module } (fields empty: not wired yet). */
export function parseEffect(text) {
    const w = text.trim().split(/\s+/), verb = w[0];
    const e = { text: text.trim(), verb, stat: '', good: '', steps: 0, pct: 0, where: '', fields: [], module: '' };
    if (verb !== 'modify') { e.stat = verb; e.good = w.slice(1).join(' '); return e; }
    e.stat = w[1] || '';
    const i = w.findIndex((x, j) => j > 1 && /^[-+=]/.test(x));
    if (i < 0) { e.good = w.slice(2).join(' '); e.steps = 1; }
    else {
        e.good = w.slice(2, i).join(' '); e.where = w.slice(i + 1).join(' ');
        const a = w[i];
        if (/^[+-]+$/.test(a)) e.steps = (a[0] === '+' ? 1 : -1) * a.length;
        else if (/^[+-]\d+%$/.test(a)) e.pct = Number(a.slice(0, -1)) / 100;
        else e.good = w.slice(2).join(' ');   // (=N: a level, not a step; not wired)
    }
    if (!e.where && (e.steps || e.pct)) for (const [stat, ok, fields, module] of WIRED) if (stat === e.stat && ok(e.good)) { e.fields = fields; e.module = module; break; }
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
 *  { n, W, list, index, needs, any (n × W words), hasAny, discover (bits: 1 farmers, 2 herders, 4 coast), rate, copy,
 *    adds (per tech: [field index, steps, pct] triples) } */
export function compileTechs(techs, K) {
    const n = techs.length, W = Math.max(1, Math.ceil(n / 32)), index = new Map(techs.map((t, i) => [t.id, i]));
    const needs = new Int32Array(n * W), any = new Int32Array(n * W), hasAny = new Uint8Array(n), discover = new Uint8Array(n);
    const rate = new Float64Array(n), copy = new Float64Array(n), adds = [];
    const bit = (A, t, id) => { const j = index.get(id); if (j !== undefined) A[t * W + (j >> 5)] |= 1 << (j & 31); };
    techs.forEach((t, i) => {
        for (const id of t.needs) bit(needs, i, id);
        for (const id of t.any) bit(any, i, id);
        hasAny[i] = t.any.length ? 1 : 0;
        for (const d of t.discover) discover[i] |= 1 << DISCOVER.indexOf(d);
        rate[i] = K[INVENT[t.invent]] ?? 0;
        copy[i] = K[SPREAD[t.spread]] ?? 0;
        adds.push(t.effects.flatMap(e => e.fields.map(f => ({ f: TECH_FIELDS.indexOf(f), steps: e.steps, pct: e.pct, module: e.module }))));
    });
    return { n, W, list: techs, index, needs, any, hasAny, discover, rate, copy, adds };
}
