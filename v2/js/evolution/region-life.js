// The land's regions and the plants and animals living wild in each (fork addition). The owner, 2026-12-02: "we are
// still not able to see regions, which i would like to remedy immediately, as well as a region showing its plant and
// animal resources". The regions are the Regions switch's (states-view.js regionsOf, cut from the natural regions,
// states-nature.js); the species are the earth-castle pack's lists, agriculture/plants.tsv and husbandry/animals.tsv
// (plans/empire-history/land/README.md). The history doesn't read them yet: this is the map's half.
//
// Where a species lives wild: a region holds it where at least WILD_SHARE of its land meets the row — its Köppen class,
// its height, and any one of its needs (forest, open land, a river, the coast). A row needing a river or the coast is
// measured over the region's river or coast land instead (a seal lives along the shore, not across the whole region),
// where the region has at least EDGE_SHARE of its land there; a sea row (Köppen `Ocean`) wherever it has a coast at all.
// Forest and open land are the satellite cover's biomes (finish-cover.js: tree cover ≥ 0.5 forest, ≤ ~0.3 open, a
// woodland both); without the cover either passes. In km and km², so the same at every Detail.
import { parseTsv } from '../history/pack.js';
import { KOPPEN_ID } from '../climate/koppen.js';
import { statesOf } from './states-view.js';
import { regionUnder } from './states-overlay.js';

export const WILD_SHARE = 0.3, EDGE_SHARE = 0.02;
const PACK = new URL('../../data/packs/earth-castle/', import.meta.url);
const NEED = { forest: 1, open: 2, river: 4, coast: 8 };
const BAND_KM = 0.25, BANDS = 32;   // (heights read in bands of BAND_KM, up to 8 km)
// (the cover's biomes: 1 forest, 2 open, 3 both — Biome in finish-cover.js; ice none)
const COVER = Uint8Array.from([3, 0, 2, 2, 1, 1, 1, 1, 1, 1, 2, 2, 3, 2, 2, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);

/** A list's row read: its Köppen classes as a mask, its heights in km, its needs as bits. */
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
    return { ...r, kop, sea, needs, min: num(r.height_min, -Infinity), max: num(r.height_max, Infinity) };
}

let lists = null, loading = null;
const waiting = new Set();
/** Calls fn once the lists are read (a readout drawn again). */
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

/** Each region's land in bins of a like kind: per region a Map from (Köppen class, cover, coast, river, height band) to
 *  km², and its land, coast and river km². Read once per regions worked out. */
const binned = new WeakMap();
function binsOf(fin, T) {
    let B = binned.get(T);
    if (B) return B;
    const K = fin.climate?.raster, S = T.S, own = T.reg.own1, R = T.regions.length;
    const bins = Array.from({ length: R }, () => new Map()), land = new Float64Array(R), coast = new Float64Array(R), river = new Float64Array(R);
    if (K?.koppen) {
        const cover = K.cover && K.cover.length === K.koppen.length ? K.cover : null, dt = Math.PI / K.h;
        for (let y = 0; y < K.h; y++) {
            const top = Math.PI / 2 - y * dt, a = 6371 * 6371 * (2 * Math.PI / K.w) * (Math.sin(top) - Math.sin(top - dt));
            const row = Math.min(S.h - 1, Math.floor(y * S.h / K.h)) * S.w;
            for (let x = 0, i = y * K.w; x < K.w; x++, i++) {
                const k = K.koppen[i];
                if (!k) continue;
                const c = row + Math.min(S.w - 1, Math.floor(x * S.w / K.w)), g = own[c];
                if (g < 0 || g >= R || !S.land[c]) continue;
                const cv = cover ? COVER[cover[i] & 31] : 3, sh = S.shore[c] ? 1 : 0, rv = S.nav[c] ? 1 : 0;
                const band = Math.max(0, Math.min(BANDS - 1, Math.floor(Math.max(0, S.alt[c]) / 1000 / BAND_KM)));
                const key = k | cv << 6 | sh << 8 | rv << 9 | band << 10;
                bins[g].set(key, (bins[g].get(key) ?? 0) + a);
                land[g] += a; if (sh) coast[g] += a; if (rv) river[g] += a;
            }
        }
    }
    binned.set(T, B = { bins, land, coast, river });
    return B;
}

/** Whether region g holds row s wild. */
function holds(B, g, s) {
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

/** The plants and animals living wild in region g: { plants, animals } (the lists' rows), or null while the lists are
 *  read. Kept per region. */
const lifeKept = new WeakMap();
export function regionLife(fin, T, g) {
    if (!lists) { load(); return null; }
    let L = lifeKept.get(T);
    if (!L) lifeKept.set(T, L = new Map());
    if (!L.has(g)) {
        const B = binsOf(fin, T);
        L.set(g, { plants: lists.plants.filter(s => holds(B, g, s)), animals: lists.animals.filter(s => holds(B, g, s)) });
    }
    return L.get(g);
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const names = rows => (rows.length ? rows.map(s => esc(s.name)).join(', ') : 'none');
const km2 = v => (v >= 1e6 ? `${(v / 1e6).toFixed(1)} million km²` : `${Math.round(v / 1e3).toLocaleString()} thousand km²`);
/** The readout's lines for the region at (u, v) of the map (0…1), while the Regions switch shows them: its name and
 *  land, then what lives wild in it. */
export function regionLifeLines(fin, u, v) {
    const g = fin ? regionUnder(fin, u, v) : -1;
    if (g < 0) return [];
    const T = statesOf(fin), r = T?.regions[g];
    if (!r) return [];
    const L = (k, t) => `<span class="hi-label">${k}</span> ${t}`, N = r.nat;
    const out = [L('Region', `<b>${esc(r.name || 'unnamed')}</b>${N?.what ? ` · ${esc(N.what)}` : ''} · ${km2(r.km2)}`)];
    const life = regionLife(fin, T, g);
    if (!life) { out.push(L('Wild life', lists?.failed ? 'the species lists could not be read' : 'reading the species lists…')); return out; }
    const P = life.plants, A = life.animals;
    out.push(L('Staples', names(P.filter(s => s.kind !== 'cash'))));
    out.push(L('Trade crops', names(P.filter(s => s.kind === 'cash'))));
    out.push(L('Herd animals', names(A.filter(s => s.kind === 'useful' && s.kept !== 'wild'))));
    out.push(L('Game', names(A.filter(s => s.kind === 'useful' && s.kept === 'wild'))));
    out.push(L('Dangers', names(A.filter(s => s.kind === 'dangerous'))));
    return out;
}
