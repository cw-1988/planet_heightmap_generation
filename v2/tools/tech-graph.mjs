// The tech graph: a local page drawn from a pack's tech lists, every tech with its needs, effects and odds.
//   node v2/tools/tech-graph.mjs [pack]   (default earth-castle) → builds/tech-graph.html, opened straight from disk.
// Rebuild it after changing a techs/*.tsv. The page is tech-graph.template.html with the techs filled in.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const PACK = path.join(ROOT, 'v2/data/packs', process.argv[2] || 'earth-castle');
const { parseEffect } = await import(pathToFileURL(path.join(ROOT, 'v2/js/history/techs.js')).href);

const knob = {};
for (const l of fs.readFileSync(path.join(PACK, 'pack.tsv'), 'utf8').split(/\r?\n/)) {
    const c = l.split('\t');
    if (c[0] === 'knob') knob[c[1]] = Number(c[2]);
}
const pct = x => (x > 0 ? '+' : '−') + Math.round(Math.abs(x) * 100) + '%';
const words = s => s.replace(/_/g, ' ');
const VERB = {
    grant_edge: 'Gives the edge', counter_edge: 'Counters the edge', unlock_chip: 'Unlocks the food chip',
    unlock_fiscal: 'Unlocks the fiscal tool', unlock_good: 'Unlocks the good', unlock_holding: 'Unlocks the holding',
    unlock_recipe: 'Unlocks the recipe', unlock_structure: 'Unlocks the structure',
    unlock_title_tier: 'Unlocks the title tier', unlock_way_of_life: 'Unlocks the way of life',
};
const RATE = { hearth: 'RATE_HEARTH', once: 'RATE_ONCE', rare: 'RATE_RARE', common: 'RATE_COMMON' };
const COPY = { fast: 'COPY_FAST', normal: 'COPY_NORMAL', slow: 'COPY_SLOW', guarded: 'COPY_GUARDED' };

const dir = path.join(PACK, 'techs'), techs = [];
// (a module is a file, or a folder of group files: war/weapons.tsv is the war module's weapons group)
const tsvs = fs.readdirSync(dir).flatMap(f => fs.statSync(path.join(dir, f)).isDirectory()
    ? fs.readdirSync(path.join(dir, f)).filter(g => g.endsWith('.tsv')).map(g => `${f}/${g}`) : f.endsWith('.tsv') ? [f] : []);
for (const f of tsvs) {
    const L = fs.readFileSync(path.join(dir, f), 'utf8').split(/\r?\n/).filter(Boolean);
    const head = L[0].split('\t');
    for (const line of L.slice(1)) {
        const c = line.split('\t'), o = {};
        head.forEach((k, i) => o[k] = c[i] || '');
        const fx = (o.effects || '').split(';').map(s => s.trim()).filter(Boolean).map(parseEffect).map(e => {
            if (e.verb !== 'modify') return { t: `${VERB[e.verb] || words(e.verb)}: ${words(e.good)}`, live: false, raw: e.text };
            const amt = e.pct ? pct(e.pct) : e.steps ? pct(e.steps * knob.TECH_STEP) : '';
            const t = `${e.where ? words(e.where) + ': ' : ''}${words(e.stat)}${e.good ? ' (' + words(e.good) + ')' : ''} ${amt || e.text.split(/\s+/).slice(2).join(' ')}`;   // where it holds first: 'steppe: trade reach +15%'
            return { t, live: e.fields.length > 0, mod: e.module, raw: e.text };
        });
        techs.push({
            id: o.id, n: o.name, m: f.split('/')[0].replace('.tsv', ''), g: f.includes('/') ? f.split('/')[1].replace('.tsv', '') : '', f: o.field, e: o.era, nd: o.needs, na: o.needs_any,
            inv: o.invent, sp: o.spread, ty: o.target_year, w: o.where, pr: o.practice, ld: o.land, ea: o.earth, fx,
            ir: knob[RATE[o.invent]], cr: knob[COPY[o.spread]], fr: o.fragile === 'y',
        });
    }
}

const page = fs.readFileSync(path.join(HERE, 'tech-graph.template.html'), 'utf8');
if (!page.includes('/*DATA*/[]')) throw new Error('tech-graph.template.html lost its /*DATA*/[] slot');
const out = path.join(ROOT, 'builds/tech-graph.html');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, page.replace('/*DATA*/[]', JSON.stringify(techs).replace(/</g, '\\u003c')));
console.log(`${techs.length} techs → ${path.relative(ROOT, out)}`);
