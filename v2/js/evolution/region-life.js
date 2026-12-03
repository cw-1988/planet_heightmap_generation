// The land's regions and the plants and animals living wild in each (fork addition). The owner, 2026-12-02: "we are
// still not able to see regions, which i would like to remedy immediately, as well as a region showing its plant and
// animal resources". The regions are the Regions switch's (states-view.js regionsOf, cut from the natural regions,
// states-nature.js); the species are the earth-castle pack's lists, agriculture/plants.tsv and husbandry/animals.tsv
// (plans/empire-history/land/README.md). The history doesn't read them yet: this is the map's half.
//
// Where a region suits a species: at least WILD_SHARE of its land meets the row — its Köppen class, its height, and any
// one of its needs (forest, open land, a river, the coast). A row needing a river or the coast is measured over the
// region's river or coast land instead (a seal lives along the shore, not across the whole region), where the region
// has at least EDGE_SHARE of its land there; a sea row (Köppen `Ocean`) wherever it has a coast at all. Forest and open
// land are the satellite cover's biomes (finish-cover.js: tree cover ≥ 0.5 forest, ≤ ~0.3 open, a woodland both);
// without the cover either passes.
//
// Where it lives wild is less than where it could (the owner, 2026-12-03: "you put all possible animals available to
// that biome instead of scattering them around the globe"): each species has its homes, rolled per world among the
// regions that suit it (RANGE: one for a narrow range, a few for a wide one), and spreads from them a few regions out,
// only over neighbouring land that suits it too — never across the sea, so an island or a far continent may lack it,
// as the Americas lacked horses and Eurasia maize. `everywhere`: all the land that suits it. Regions are sized in km², so
// a hop is the same at every Detail.
//
// Shown as badges inside each region (states-overlay.js setRegionBadges): a disc per species in its family's colour
// (staples, trade crops, tamable animals, game, dangers: the categorical eight) with a line drawing of its kind; hovering
// or tapping one names it. The readout keeps one line for the region.
import { parseTsv } from '../history/pack.js';
import { KOPPEN_ID } from '../climate/koppen.js';
import { statesOf } from './states-view.js';
import { regionUnder } from './states-overlay.js';

export const WILD_SHARE = 0.3, EDGE_SHARE = 0.02;
/** A range's homes and how many regions out it spreads from them. */
export const RANGE = { narrow: [1, 1], middling: [2, 2], wide: [3, 3], everywhere: [Infinity, Infinity] };
const PACK = new URL('../../data/packs/earth-castle/', import.meta.url);
const NEED = { forest: 1, open: 2, river: 4, coast: 8 };
const BAND_KM = 0.25, BANDS = 32;   // (heights read in bands of BAND_KM, up to 8 km)
// (the cover's biomes: 1 forest, 2 open, 3 both — Biome in finish-cover.js; ice none)
const COVER = Uint8Array.from([3, 0, 2, 2, 1, 1, 1, 1, 1, 1, 2, 2, 3, 2, 2, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);

/** The badges' line drawings (a 12-unit box, strokes only, as states-view.js WHY_ICON). */
export const ICONS = {
    grain: 'M6 11V1.6M6 4.4 4 2.8M6 4.4 8 2.8M6 6.9 4 5.3M6 6.9 8 5.3M6 9.4 4 7.8M6 9.4 8 7.8',
    root: 'M6 4.6c-2.4 0-3.4 2-3.4 3.4S4 11 6 11s3.4-1.6 3.4-3S8.4 4.6 6 4.6zM6 4.6V1.4M6 3 4.2 1.6M6 3 7.8 1.6',
    fruit: 'M2.6 7.2a3.4 3.4 0 1 0 6.8 0a3.4 3.4 0 1 0-6.8 0M6 3.8V1.6M6 2.6c.8-1 2.2-1.2 3-.6',
    pod: 'M1.4 9C3 4.4 7.6 2.4 10.6 3 10 6.6 5.6 10.4 1.4 9zM4.2 7.4h.1M6.2 6h.1M8.2 4.6h.1',
    nut: 'M2.6 5.2h6.8M3 5.2c0 3 1.4 5.6 3 5.6s3-2.6 3-5.6M3.6 5.2C3.6 3 4.6 1.8 6 1.8s2.4 1.2 2.4 3.4M6 1.8V.8',
    grapes: 'M3.4 4.2a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0-2.4 0M6.2 4.2a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0-2.4 0M4.8 6.8a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0-2.4 0M4.8 9.4h2.4M6 2.6 7 1',
    leaf: 'M2 10C2 5 5 2 10.2 1.8 10.2 7 7 10 2 10zM2 10 7 5',
    tree: 'M6 11V7.4M2.8 4.8a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0-6.4 0',
    pine: 'M6 1.2 2.4 8h7.2zM6 8v3',
    hoof: 'M2.4 4.6h6v3.2h-6zM3 7.8v3M7.8 7.8v3M8.4 4.6 10.4 2.4h1',
    bird: 'M1.8 6.4c1.4 3 5.6 3.6 7.6 1.2L11 6H9.4C9 3.4 7 3 6 4.6 5 6 3.4 6.4 1.8 6.4zM8 4.6h.1',
    fish: 'M1.4 6c2-3 6-3.4 8 0-2 3.4-6 3-8 0zM9.4 6 11 4.2v3.6z',
    bee: 'M3.6 6.8a2.4 3 0 1 0 4.8 0a2.4 3 0 1 0-4.8 0M3.8 5.8h4.4M3.8 7.8h4.4M5 3.8 3.6 2M7 3.8 8.4 2',
    paw: 'M6 7.2c-2 0-3 1.8-3 2.6s1 .9 3 .9 3-.1 3-.9-1-2.6-3-2.6zM2.6 5.2h.1M4.6 3h.1M7.4 3h.1M9.4 5.2h.1',
    claw: 'M2.4 10.6c.4-4 1.6-7.4 3-9M5.2 10.6c.4-4 1.6-7.4 3-9M8 10.6c.4-3 1.2-5.6 2.4-7',
    snake: 'M1.6 9.6c2.4 1.4 4-.6 3-2.6s-.4-3.8 2-4c2-.2 2.6 1 4.2.4',
};
const FAMILY = [   // (the badges' families, in order: their rows, classes and words)
    ['staple', 'Staple', (s, P) => P && s.kind !== 'cash'],
    ['crop', 'Trade crop', (s, P) => P && s.kind === 'cash'],
    // (the wild stock people could tame: bred (cattle, horses, bees) or caught and worked (the elephant). No dog: it has no
    // wild form but the wolf, a danger here, which a people tames into dogs — the owner, 2026-12-03: "how are dogs herd
    // animals?")
    ['herd', 'Tamable animal', (s, P) => !P && s.kind === 'useful' && s.kept !== 'wild'],
    ['game', 'Game', (s, P) => !P && s.kind === 'useful' && s.kept === 'wild'],
    ['danger', 'Danger', (s, P) => !P && s.kind === 'dangerous'],
];

/** A list's row read: its Köppen classes as a mask, its heights in km, its needs as bits, its range. */
function rowOf(r) {
    const kop = new Uint8Array(64);
    let sea = false;
    for (const code of (r.koppen || '').split(',').map(s => s.trim()).filter(Boolean)) {
        if (code === 'Ocean') sea = true;
        else if (KOPPEN_ID[code] >= 0) kop[KOPPEN_ID[code]] = 1;
        else console.warn(`[regions] ${r.id}: no Köppen class ${code}`);
    }
    let needs = 0;
    for (const w of (r.needs || '').split(',').map(s => s.trim()).filter(Boolean)) needs |= NEED[w] ?? 0;
    const num = (v, d) => (v === '' || v == null ? d : Number(v));
    return { ...r, kop, sea, needs, min: num(r.height_min, -Infinity), max: num(r.height_max, Infinity), range: RANGE[r.range] ?? RANGE.middling };
}

let lists = null, loading = null;
const waiting = new Set();
/** Calls fn once the lists are read (the badges laid out again). */
export function onRegionLife(fn) { waiting.add(fn); }
function load() {
    loading ??= Promise.all(['agriculture/plants.tsv', 'husbandry/animals.tsv'].map(f => fetch(new URL(f, PACK)).then(r => {
        if (!r.ok) throw new Error(`${f}: ${r.status}`);
        return r.text();
    }))).then(([p, a]) => {
        lists = { plants: parseTsv(p).rows.map(rowOf), animals: parseTsv(a).rows.map(rowOf) };
        for (const fn of waiting) fn();
    }).catch(err => { console.error('[regions] the species lists could not be read', err); lists = { plants: [], animals: [], failed: true }; });
    return loading;
}

/** Each region's land in bins of a like kind (Köppen class, cover, coast, river, height band → km²), its land, coast
 *  and river km², which regions touch it over land, and the place deepest inside it (for its badges). */
function landOf(fin, T) {
    const K = fin.climate?.raster, S = T.S, own = T.reg.own1, R = T.regions.length, { w, h } = S;
    const bins = Array.from({ length: R }, () => new Map()), land = new Float64Array(R), coast = new Float64Array(R), river = new Float64Array(R);
    if (K?.koppen) {
        const cover = K.cover && K.cover.length === K.koppen.length ? K.cover : null, dt = Math.PI / K.h;
        for (let y = 0; y < K.h; y++) {
            const top = Math.PI / 2 - y * dt, a = 6371 * 6371 * (2 * Math.PI / K.w) * (Math.sin(top) - Math.sin(top - dt));
            const row = Math.min(h - 1, Math.floor(y * h / K.h)) * w;
            for (let x = 0, i = y * K.w; x < K.w; x++, i++) {
                const k = K.koppen[i];
                if (!k) continue;
                const c = row + Math.min(w - 1, Math.floor(x * w / K.w)), g = own[c];
                if (g < 0 || g >= R || !S.land[c]) continue;
                const cv = cover ? COVER[cover[i] & 31] : 3, sh = S.shore[c] ? 1 : 0, rv = S.nav[c] ? 1 : 0;
                const band = Math.max(0, Math.min(BANDS - 1, Math.floor(Math.max(0, S.alt[c]) / 1000 / BAND_KM)));
                const key = k | cv << 6 | sh << 8 | rv << 9 | band << 10;
                bins[g].set(key, (bins[g].get(key) ?? 0) + a);
                land[g] += a; if (sh) coast[g] += a; if (rv) river[g] += a;
            }
        }
    }
    // (the neighbours over land, and each cell's hops from its region's edge (the sea an edge too): the deepest its middle)
    const near = Array.from({ length: R }, () => new Set()), depth = new Int32Array(w * h), q = new Int32Array(w * h);
    const inR = c => S.land[c] && own[c] >= 0 && own[c] < R;
    let qn = 0;
    for (let c = 0; c < w * h; c++) {
        if (!inR(c)) continue;
        const y = (c / w) | 0, x = c - y * w;
        let edge = y === 0 || y === h - 1;
        for (const d of [y * w + (x + 1) % w, y * w + (x + w - 1) % w, y > 0 ? c - w : -1, y < h - 1 ? c + w : -1]) {
            if (d < 0) continue;
            if (!inR(d)) { edge = true; continue; }
            if (own[d] !== own[c]) { edge = true; near[own[c]].add(own[d]); }
        }
        depth[c] = edge ? 1 : 0;
        if (edge) q[qn++] = c;
    }
    for (let qi = 0; qi < qn; qi++) {
        const c = q[qi], y = (c / w) | 0, x = c - y * w;
        for (const d of [y * w + (x + 1) % w, y * w + (x + w - 1) % w, y > 0 ? c - w : -1, y < h - 1 ? c + w : -1]) {
            if (d < 0 || !inR(d) || depth[d] || own[d] !== own[c]) continue;
            depth[d] = depth[c] + 1; q[qn++] = d;
        }
    }
    const mid = new Int32Array(R).fill(-1);
    for (let c = 0; c < w * h; c++) if (inR(c) && (mid[own[c]] < 0 || depth[c] > depth[mid[own[c]]])) mid[own[c]] = c;
    return { bins, land, coast, river, near, mid };
}

/** Whether region g's land suits row s. */
function suits(B, g, s) {
    const total = B.land[g];
    if (!(total > 0)) return false;
    if (s.sea) return B.coast[g] > 0;
    const edge = s.needs & (NEED.river | NEED.coast), wide = s.needs & (NEED.forest | NEED.open);
    let hit = 0, over = 0;
    for (const [key, a] of B.bins[g]) {
        const k = key & 63, cv = key >> 6 & 3, sh = key >> 8 & 1, rv = key >> 9 & 1, km = ((key >> 10) + 0.5) * BAND_KM;
        const onEdge = (edge & NEED.coast && sh) || (edge & NEED.river && rv);
        if (edge && !wide) { if (!onEdge) continue; over += a; }
        if (!s.kop[k] || km < s.min || km > s.max) continue;
        if (s.needs && !(onEdge || (wide & NEED.forest && cv & 1) || (wide & NEED.open && cv & 2))) continue;
        hit += a;
    }
    if (edge && !wide) return over >= EDGE_SHARE * total && hit >= WILD_SHARE * over;
    return hit >= WILD_SHARE * total;
}

/** A small seeded roll (mulberry32) from a string and the world's own number. */
function rollOf(text, world) {
    let a = world >>> 0;
    for (let i = 0; i < text.length; i++) a = Math.imul(a ^ text.charCodeAt(i), 2654435761) >>> 0;
    return () => { a = a + 0x6D2B79F5 >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
/** Each region's wild species: { land, life: [{ plants, animals }] }, worked out once per regions worked out. */
const kept = new WeakMap();
function lifeOf(fin, T) {
    if (!lists) { load(); return null; }
    let out = kept.get(T);
    if (out) return out;
    const B = landOf(fin, T), R = T.regions.length, life = Array.from({ length: R }, () => ({ plants: [], animals: [] }));
    // (the world's own number for the rolls: where its regions lie, so the same world rolls the same homes)
    let world = R;
    for (const g of T.regions.slice(0, 8)) world = Math.imul(world ^ Math.round((g.seat?.lat ?? 0) * 100) ^ Math.round((g.seat?.lon ?? 0) * 7), 2246822519) >>> 0;
    for (const [P, list] of [[true, lists.plants], [false, lists.animals]]) for (const s of list) {
        const ok = new Uint8Array(R), can = [];
        for (let g = 0; g < R; g++) if (suits(B, g, s)) { ok[g] = 1; can.push(g); }
        if (!can.length) continue;
        const [homes, hops] = s.range, roll = rollOf(s.id, world), lives = new Int32Array(R).fill(-1), q = [];
        if (homes === Infinity) for (const g of can) { lives[g] = 0; q.push(g); }
        else for (let k = 0; k < homes && can.length; k++) { const g = can.splice(Math.floor(roll() * can.length), 1)[0]; lives[g] = 0; q.push(g); }
        for (let qi = 0; qi < q.length; qi++) {
            const g = q[qi];
            if (lives[g] >= hops) continue;
            for (const d of B.near[g]) if (ok[d] && lives[d] < 0) { lives[d] = lives[g] + 1; q.push(d); }
        }
        for (const g of q) (P ? life[g].plants : life[g].animals).push(s);
    }
    kept.set(T, out = { B, life });
    return out;
}
/** The plants and animals living wild in region g: { plants, animals } (the lists' rows), or null while the lists are
 *  read. */
export function regionLife(fin, T, g) { return lifeOf(fin, T)?.life[g] ?? null; }

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
// (a badge's px — larger on a touch screen, to tap — the gap between, the most a family's row holds)
const COARSE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const IC = COARSE ? 24 : 16, GAP = COARSE ? 4 : 2, PER_ROW = 7;
/** Region g's badges (states-overlay.js setRegionBadges): a row per family, a disc per species, laid about the place
 *  deepest inside the region; null while there is nothing to show. */
export function regionBadges(T, g, fin) {
    const L = lifeOf(fin, T);
    if (!L) return null;
    const life = L.life[g], c = L.B.mid[g];
    if (!life || c < 0) return null;
    const rows = [];
    for (const [cls, word, is] of FAMILY) {
        const list = [...life.plants.filter(s => is(s, true)), ...life.animals.filter(s => is(s, false))];
        if (list.length) rows.push({ cls, word, list });
    }
    if (!rows.length) return null;
    const cols = Math.min(PER_ROW, Math.max(...rows.map(r => r.list.length))), W = cols * (IC + GAP) - GAP, H = rows.length * (IC + GAP) - GAP;
    let html = '';
    rows.forEach((r, j) => {
        const shown = r.list.length > PER_ROW ? r.list.slice(0, PER_ROW - 1) : r.list, more = r.list.length - shown.length;
        const y = -H / 2 + j * (IC + GAP), names = r.list.map(s => s.name).join(', ');
        shown.forEach((s, k) => {
            const x = -W / 2 + k * (IC + GAP);
            html += `<g class="sl-life life-${r.cls}" data-life="${esc(`${s.name} · ${r.word.toLowerCase()}`)}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(IC / 14.4).toFixed(3)}) translate(1.2 1.2)">`
                + `<circle class="why-dot" cx="6" cy="6" r="6.6"/><path class="why-ink" transform="translate(6 6) scale(.66) translate(-6 -6)" d="${ICONS[s.icon] ?? ICONS.leaf}"/></g>`;
        });
        if (more) {
            const x = -W / 2 + shown.length * (IC + GAP);
            html += `<g class="sl-life life-${r.cls} life-more" data-life="${esc(`${r.word}s: ${names}`)}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">`
                + `<circle class="why-dot" cx="${IC / 2}" cy="${IC / 2}" r="${IC / 2 - 0.5}"/><text x="${IC / 2}" y="${IC / 2 + 3.5}">+${more}</text></g>`;
        }
    });
    const S = T.S, y = (c / S.w) | 0, x = c - y * S.w;
    return { lat: 90 - (y + 0.5) / S.h * 180, lon: (x + 0.5) / S.w * 360 - 180, html, w: W, h: H };
}

// ── a badge's name: shown above it while the pointer is on it, or a moment after a tap ──
let tip = null, tipTimer = 0;
function showTip(el) {
    tip ??= Object.assign(document.createElement('div'), { className: 'life-tip', role: 'tooltip' });
    if (!tip.isConnected) document.body.append(tip);
    tip.textContent = el.dataset.life;
    const r = el.getBoundingClientRect();
    tip.style.left = `${r.left + r.width / 2}px`; tip.style.top = `${r.top - 6}px`;
    tip.classList.add('visible');
}
const hideTip = () => tip?.classList.remove('visible');
if (typeof document !== 'undefined') {
    document.addEventListener('pointerover', (e) => { const el = e.target.closest?.('.sl-life'); if (el && e.pointerType !== 'touch') { clearTimeout(tipTimer); showTip(el); } });
    document.addEventListener('pointerout', (e) => { if (e.target.closest?.('.sl-life') && e.pointerType !== 'touch') hideTip(); });
    document.addEventListener('pointerdown', (e) => {
        const el = e.target.closest?.('.sl-life');
        clearTimeout(tipTimer);
        if (!el) { hideTip(); return; }
        showTip(el); tipTimer = setTimeout(hideTip, 2500);
    });
}

const km2 = v => (v >= 1e6 ? `${(v / 1e6).toFixed(1)} million km²` : `${Math.round(v / 1e3).toLocaleString()} thousand km²`);
/** The readout's line for the region at (u, v) of the map (0…1), while the Regions switch shows them: its name, its
 *  land, its size and how many species live wild in it (the badges name them). */
export function regionLifeLines(fin, u, v) {
    const g = fin ? regionUnder(fin, u, v) : -1;
    if (g < 0) return [];
    const T = statesOf(fin), r = T?.regions[g];
    if (!r) return [];
    const N = r.nat, life = regionLife(fin, T, g);
    const wild = life ? ` · ${life.plants.length} plants and ${life.animals.length} animals wild` : '';
    return [`<span class="hi-label">Region</span> <b>${esc(r.name || 'unnamed')}</b>${N?.what ? ` · ${esc(N.what)}` : ''} · ${km2(r.km2)}${wild}`];
}
