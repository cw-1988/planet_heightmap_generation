// A data pack (v2/data/packs/<name>/): the setting the history runs. Phase 1 reads only pack.tsv: the pack's name and
// span, its modules and their cadences, its features and its knobs (each a placeholder with the range the tuner keeps
// it in). An extending pack names its parent and only adds or overrides rows.

export const COLUMNS = ['kind', 'id', 'value', 'low', 'high', 'note'];
export const KINDS = ['meta', 'module', 'feature', 'knob'];

/** The rows of a TSV (comments and blank lines left out); each row keeps its line for the checker. */
export function parseTsv(text) {
    const lines = text.split(/\r?\n/), rows = [];
    let head = null;
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (!line.trim() || line.startsWith('#')) continue;
        const cells = line.split('\t');
        if (!head) { head = cells; continue; }
        const row = { line: i + 1, width: cells.length };
        head.forEach((h, j) => { row[h] = (cells[j] ?? '').trim(); });
        rows.push(row);
    }
    return { head: head || [], rows };
}

/** The pack, read through `readText(path)` (a fetch on the page, fs in node), parents first. */
export async function loadPack(name, readText, root = 'v2/data/packs') {
    const chain = [];
    for (let n = name, guard = 0; n && n !== 'none'; guard++) {
        if (guard > 8) throw new Error(`pack ${name}: parents loop`);
        const t = parseTsv(await readText(`${root}/${n}/pack.tsv`));
        chain.unshift({ name: n, ...t });
        n = t.rows.find(r => r.kind === 'meta' && r.id === 'parent')?.value;
    }
    return packOf(chain);
}
/** The pack from its files' rows (parents first): later rows override earlier ones. */
export function packOf(chain) {
    const pack = { name: chain[chain.length - 1].name, meta: {}, modules: {}, features: {}, knobs: {}, ranges: {}, every: {} };
    for (const { rows } of chain) for (const r of rows) {
        if (r.kind === 'meta') pack.meta[r.id] = r.value;
        else if (r.kind === 'module') {
            pack.modules[r.id] = r.value === 'off' ? 0 : Number(r.value);
            if (r.low && r.high) pack.every[r.id] = [Number(r.low), Number(r.high)];   // (the cadences its card offers)
        }
        else if (r.kind === 'feature') pack.features[r.id] = r.value === 'on';
        else if (r.kind === 'knob') { pack.knobs[r.id] = Number(r.value); pack.ranges[r.id] = [Number(r.low), Number(r.high)]; }
    }
    return pack;
}
/** A copy with knobs and modules changed (the tuner, the checks): `{ knobs: { CART_KM: 22 }, modules: { trade: 3 } }`. */
export function withOverrides(pack, { knobs = {}, modules = {}, features = {} } = {}) {
    for (const k of Object.keys(knobs)) if (!(k in pack.knobs)) throw new Error(`no knob ${k} in pack ${pack.name}`);
    for (const m of Object.keys(modules)) if (!(m in pack.modules)) throw new Error(`no module ${m} in pack ${pack.name}`);
    return { ...pack, knobs: { ...pack.knobs, ...knobs }, modules: { ...pack.modules, ...modules }, features: { ...pack.features, ...features } };
}
