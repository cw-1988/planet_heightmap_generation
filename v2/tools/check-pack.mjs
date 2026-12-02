// Checks every data pack in v2/data/packs/ (build.md, Phase 1): the columns and kinds, numbers that are numbers and
// inside their ranges, modules the registry knows on a cadence that divides 12 (or off), the meta rows the run needs,
// what each module hard-requires and the world layers it reads, and every knob the history's code reads present.
// Each module's techs (techs/<module>.tsv, listed in the `techs` meta row): the columns, ids unique across the files,
// needs that name a tech, a known field, era, invent and spread class, discover words, and effects that read.
// Silent when clean; prints each problem and exits 1 otherwise.
//
//   node v2/tools/check-pack.mjs

import fs from 'node:fs';
import path from 'node:path';
import { parseTsv, packOf, COLUMNS, KINDS } from '../js/history/pack.js';
import { MODULE, FEATURE, WORLD_LAYERS } from '../js/history/registry.js';
import { TECH_COLUMNS, FIELDS, ERAS, INVENT, SPREAD, DISCOVER, PRACTICE, PRACTICE_BY, LANDS, techOf } from '../js/history/techs.js';

const ROOT = 'v2/data/packs', CODE = 'v2/js/history', META = ['name', 'parent', 'start_year', 'end_year', 'reads'];
const bad = [];
const files = name => {
    const t = parseTsv(fs.readFileSync(`${ROOT}/${name}/pack.tsv`, 'utf8'));
    const list = (t.rows.find(r => r.kind === 'meta' && r.id === 'techs')?.value || '').split(',').map(s => s.trim()).filter(Boolean), techs = [];
    for (const m of list) {   // (a module's file, or one group of a module's folder: war/weapons)
        const f = `${ROOT}/${name}/techs/${m}.tsv`;
        if (!fs.existsSync(f)) { bad.push(`${name}: techs lists ${m}, but ${f} is missing`); continue; }
        techs.push({ module: m.split('/')[0], file: m, ...parseTsv(fs.readFileSync(f, 'utf8')) });
    }
    // every group file in a module's folder is listed (one left out would silently drop its techs)
    const dir = `${ROOT}/${name}/techs`;
    if (fs.existsSync(dir)) for (const d of fs.readdirSync(dir).filter(d => fs.statSync(`${dir}/${d}`).isDirectory()))
        for (const g of fs.readdirSync(`${dir}/${d}`).filter(g => g.endsWith('.tsv')))
            if (!list.includes(`${d}/${g.slice(0, -4)}`)) bad.push(`${name}: techs/${d}/${g} isn't listed in the techs row`);
    return { name, ...t, techs };
};
const names = fs.readdirSync(ROOT).filter(n => fs.existsSync(`${ROOT}/${n}/pack.tsv`));

// the knobs the code reads
const used = new Set();
const walk = d => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith('.js')) for (const m of fs.readFileSync(p, 'utf8').matchAll(/\bK\.([A-Z][A-Z0-9_]+)/g)) used.add(m[1]); } };
walk(CODE);   // (two letters at least: semi-cells.js's K.L is a table, not a knob)

for (const name of names) {
    const own = files(name), at = r => `${name}/pack.tsv:${r.line}`;
    if (own.head.join('|') !== COLUMNS.join('|')) bad.push(`${name}: columns are ${own.head.join(', ')}, not ${COLUMNS.join(', ')}`);
    const seen = new Set();
    for (const r of own.rows) {
        if (r.width !== COLUMNS.length) bad.push(`${at(r)}: ${r.width} fields, not ${COLUMNS.length}`);
        if (!KINDS.includes(r.kind)) { bad.push(`${at(r)}: kind "${r.kind}"`); continue; }
        const key = `${r.kind} ${r.id}`;
        if (seen.has(key)) bad.push(`${at(r)}: ${key} twice`); seen.add(key);
        if (r.kind === 'module') {
            if (!MODULE[r.id]) bad.push(`${at(r)}: no module ${r.id} in the registry`);
            if (r.value !== 'off' && !(Number.isInteger(Number(r.value)) && Number(r.value) > 0 && 12 % Number(r.value) === 0)) bad.push(`${at(r)}: ${r.id}'s cadence ${r.value} doesn't divide 12`);
        } else if (r.kind === 'feature') {
            if (r.value !== 'on' && r.value !== 'off') bad.push(`${at(r)}: feature ${r.id} is ${r.value}, not on or off`);
            if (!FEATURE[r.id]) bad.push(`${at(r)}: no feature ${r.id} in the registry`);
        }
        else if (r.kind === 'knob') {
            const [v, lo, hi] = [r.value, r.low, r.high].map(Number);
            if (![v, lo, hi].every(Number.isFinite)) bad.push(`${at(r)}: ${r.id} needs a number and its range`);
            else if (lo > hi || v < lo || v > hi) bad.push(`${at(r)}: ${r.id} = ${v} outside [${lo}, ${hi}]`);
            if (!r.note) bad.push(`${at(r)}: ${r.id} has no note`);
        }
    }
    // the pack as it runs (parents first)
    const chain = [];
    for (let n = name, g = 0; n && n !== 'none' && g < 9; g++) { if (!names.includes(n)) { bad.push(`${name}: parent ${n} not found`); break; } const f = files(n); chain.unshift(f); n = f.rows.find(r => r.kind === 'meta' && r.id === 'parent')?.value; }
    const pack = packOf(chain);
    for (const k of META) if (!(k in pack.meta)) bad.push(`${name}: no meta ${k}`);
    if (!(Number(pack.meta.end_year) > Number(pack.meta.start_year))) bad.push(`${name}: end_year must come after start_year`);
    const reads = (pack.meta.reads || '').split(',').map(s => s.trim()).filter(Boolean);
    for (const w of reads) if (!WORLD_LAYERS.includes(w)) bad.push(`${name}: reads ${w}, which no world has yet`);
    for (const id of Object.keys(FEATURE)) if (!(id in pack.features)) bad.push(`${name}: feature ${id} has no row (on or off)`);
    for (const id of Object.keys(MODULE)) if (!(id in pack.modules)) bad.push(`${name}: module ${id} has no row (give it a cadence or off)`);
    for (const [id, every] of Object.entries(pack.modules)) {
        if (!every || !MODULE[id]) continue;
        for (const q of MODULE[id].requires) if (!pack.modules[q]) bad.push(`${name}: ${id} is on but requires ${q}, which is off`);
        for (const w of MODULE[id].world) if (!reads.includes(w)) bad.push(`${name}: ${id} is on but needs the world's ${w}, which the pack doesn't read`);
    }
    // the techs, as the run reads them (a child's row replaces its parent's)
    for (const { module, file, head, rows } of own.techs) {
        const at = r => `${name}/techs/${file}.tsv:${r.line}`;
        if (!MODULE[module]) bad.push(`${name}/techs/${file}.tsv: no module ${module} in the registry`);
        if (head.join('|') !== TECH_COLUMNS.join('|')) bad.push(`${name}/techs/${file}.tsv: columns are ${head.join(', ')}, not ${TECH_COLUMNS.join(', ')}`);
        for (const r of rows) if (r.width !== TECH_COLUMNS.length) bad.push(`${at(r)}: ${r.width} fields, not ${TECH_COLUMNS.length}`);
    }
    const ids = new Map();
    for (const { file, rows } of own.techs) for (const r of rows) {
        if (ids.has(r.id)) bad.push(`${name}/techs/${file}.tsv:${r.line}: ${r.id} is also in ${ids.get(r.id)}`);
        ids.set(r.id, `techs/${file}.tsv`);
    }
    const known = new Set(pack.techs.map(t => t.id));
    for (const t of pack.techs) {
        const at = `${t.id} (techs/${t.file}.tsv:${t.line})`;
        if (!/^[a-z][a-z0-9_]*$/.test(t.id)) bad.push(`${at}: id isn't lower_snake`);
        if (!t.name) bad.push(`${at}: no name`);
        if (!FIELDS.includes(t.field)) bad.push(`${at}: field ${t.field}, not one of ${FIELDS.join(', ')}`);
        if (!ERAS.includes(t.era)) bad.push(`${at}: era ${t.era}, not one of ${ERAS.join(', ')}`);
        if (!(t.invent in INVENT)) bad.push(`${at}: invent ${t.invent}, not one of ${Object.keys(INVENT).join(', ')}`);
        if (!(t.spread in SPREAD)) bad.push(`${at}: spread ${t.spread}, not one of ${Object.keys(SPREAD).join(', ')}`);
        for (const d of t.discover) if (!DISCOVER.includes(d)) bad.push(`${at}: discover ${d}, not one of ${DISCOVER.join(', ')}`);
        if (!t.practice.length) bad.push(`${at}: no practice (who must be doing the work)`);
        for (const w of t.practice) if (!PRACTICE.includes(w)) bad.push(`${at}: practice ${w}, not one of ${PRACTICE.join(', ')}`);
        for (const w of t.land) if (!LANDS.includes(w)) bad.push(`${at}: land ${w}, not one of ${LANDS.join(', ')}`);
        for (const n of [...t.needs, ...t.any]) if (!known.has(n)) bad.push(`${at}: needs ${n}, which is no tech`);
        if (t.needs.includes(t.id) || t.any.includes(t.id)) bad.push(`${at}: needs itself`);
        // the era is a label, never a gate, but it should agree with the needs: a tech with no needs is one of the
        // first, known since the Neolithic (foragers' craft, a domestication); none needs a tech of a later era
        if (!t.needs.length && !t.any.length && t.era !== ERAS[0]) bad.push(`${at}: no needs, though it's a ${t.era} tech`);
        for (const n of [...t.needs, ...t.any]) {
            const o = pack.techs.find(u => u.id === n);
            if (o && ERAS.indexOf(o.era) > ERAS.indexOf(t.era)) bad.push(`${at}: a ${t.era} tech that needs ${n}, a ${o.era} tech`);
        }
        for (const e of t.effects) if (!e.stat) bad.push(`${at}: effect "${e.text}" doesn't read`);
    }
    // every tech can be reached: learning what can be learned, round after round, comes to all of them (no loop of needs)
    const can = new Set();
    for (let grew = true; grew;) {
        grew = false;
        for (const t of pack.techs) if (!can.has(t.id) && t.needs.every(n => can.has(n)) && (!t.any.length || t.any.some(n => can.has(n)))) { can.add(t.id); grew = true; }
    }
    for (const t of pack.techs) if (!can.has(t.id) && t.needs.concat(t.any).every(n => known.has(n))) bad.push(`${t.id} (techs/${t.file}.tsv:${t.line}): can never be learned (its needs loop back to it)`);
    // ... and with the practices too (modules/tech.js): from the ground's (foragers, fishers, farmers, herders) and the
    // starting kit, each practice a known tech adds (PRACTICE_BY), every tech is reached (no practice only its own
    // techs can give)
    for (const [p, list] of Object.entries(PRACTICE_BY)) for (const id of list) if (pack.techs.length && !known.has(id)) bad.push(`${name}: techs.js PRACTICE_BY gives ${p} by ${id}, which is no tech`);
    const done = new Set(['cultivation', 'herding']), does = new Set(['foragers', 'fishers', 'farmers', 'herders']);
    for (let grew = true; grew;) {
        grew = false;
        for (const t of pack.techs) if (!done.has(t.id) && t.needs.every(n => done.has(n)) && (!t.any.length || t.any.some(n => done.has(n))) && t.practice.some(p => does.has(p))) { done.add(t.id); grew = true; }
        for (const [p, list] of Object.entries(PRACTICE_BY)) if (!does.has(p) && list.some(id => done.has(id))) { does.add(p); grew = true; }
    }
    for (const t of pack.techs) if (can.has(t.id) && !done.has(t.id)) bad.push(`${t.id} (techs/${t.file}.tsv:${t.line}): no one can ever do its practice (${t.practice.join(' ')}) when its needs are known`);
    for (const k of [...Object.values(INVENT), ...Object.values(SPREAD), 'TECH_PACE', 'TECH_PEOPLE', 'TECH_STEP']) if (pack.techs.length && !(k in pack.knobs)) bad.push(`${name}: the techs read knob ${k}, which the pack lacks`);
    for (const k of used) if (!(k in pack.knobs)) bad.push(`${name}: the code reads knob ${k}, which the pack lacks`);
    if (pack.knobs.START_PEOPLE < pack.knobs.SETTLE_PEOPLE) bad.push(`${name}: START_PEOPLE below SETTLE_PEOPLE`);
}
if (bad.length) { for (const b of bad) console.log(b); process.exit(1); }
