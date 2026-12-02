// Names (cultures/README.md, "Names: the first build", decided 2026-11-29): the language axis made audible. Each people
// has a sound set — a few onsets, vowels and endings out of one shared inventory, a lean towards short or long names and
// a place ending or two — and every name it gives is made from that set. A seeded people rolls its set from the history
// seed; a people that splits off keeps its parent's with SOUND_DRIFT sounds swapped, so related peoples sound related.
// Nothing here is stored or rolled by the sim: a name is a function of the history seed, the people's line of descent
// (st.cultures' parent column) and what it names, so the page and node name the same history the same way.
//   people:  named in its own sounds, once, when it is born
//   barony:  named once by its first settlers (the first culture it holds), kept under every later owner
//   realm:   its first barony's name (where it was founded), kept for life; no rank word until the title ladder

const ONSETS = ['b', 'c', 'd', 'f', 'g', 'h', 'k', 'l', 'm', 'n', 'p', 'r', 's', 't', 'v', 'w', 'z', 'th', 'sh', 'kh',
    'ch', 'br', 'dr', 'gr', 'kr', 'tr', 'st', 'sk', 'bl', 'gl', 'fr', 'hv', 'y', 'q', 'j', 'ts', 'ny', 'mb', 'nd', 'gw'];
const SIMPLE = ['a', 'e', 'i', 'o', 'u', 'a', 'e', 'o'], VOWELS = ['a', 'e', 'i', 'o', 'u', 'y', 'aa', 'ae', 'ai', 'au', 'ei', 'ia', 'io', 'ou', 'ua'];
const CODAS = ['n', 'r', 'l', 's', 'm', 'k', 't', 'th', 'nd', 'rk', 'sh', 'x', 'ng', 'rn', 'st', 'z', 'ld', 'ch'];
const ENDS = ['ia', 'or', 'en', 'heim', 'ar', 'eth', 'avo', 'ul', 'esh', 'mar', 'ost', 'ika', 'and', 'un', 'ir', 'ac',
    'ova', 'gard', 'ium', 'at', 'an', 'ek', 'wy', 'oth'];
// (n in Roman numerals, with no cap: owner, 2026-11-29, the realms of one seat counted on past XX)
const RN = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
function roman(n) { let s = ''; for (const [v, r] of RN) while (n >= v) { s += r; n -= v; } return s; }
const KEEP = { on: 9, v: 2, co: 5 };   // (v: the vowels beyond the plain three every set has)

function hash(a, b, c) {
    let h = Math.imul(a ^ 0x2545f491, 0x9e3779b1) ^ Math.imul(b + 0x6c8e9cf5, 0x85ebca77) ^ Math.imul(c + 0x1b873593, 0xc2b2ae3d);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
const pickN = (all, k, r) => { const a = all.slice(); for (let i = 0; i < k; i++) { const j = i + Math.floor(r() * (a.length - i)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, k); };

/** A seeded people's sound set. */
function rollSet(seed, c) {
    let k = 0; const r = () => hash(seed, c, 1000 + k++);
    return { on: pickN(ONSETS, KEEP.on, r), v: [...pickN(SIMPLE, 3, r), ...pickN(VOWELS, KEEP.v, r)], co: pickN(CODAS, KEEP.co, r), end: pickN(ENDS, 2, r),
        long: 0.05 + 0.3 * r(), open: 0.25 + 0.45 * r(), bare: 0.2 + 0.4 * r() };
}
/** A daughter's set: the parent's with `swaps` sounds traded for others from the inventory (an ending among them). */
function driftSet(p, seed, c, swaps) {
    let k = 0; const r = () => hash(seed, c, 2000 + k++);
    const s = { on: p.on.slice(), v: p.v.slice(), co: p.co.slice(), end: p.end.slice(), long: p.long, open: p.open, bare: p.bare };
    const pools = [['on', ONSETS], ['v', VOWELS], ['co', CODAS], ['end', ENDS]];
    for (let i = 0; i < swaps; i++) {
        const [key, all] = i === 0 ? pools[3] : pools[Math.floor(r() * 3)], list = s[key];
        const free = all.filter(x => !list.includes(x));
        if (free.length) list[Math.floor(r() * list.length)] = free[Math.floor(r() * free.length)];
    }
    s.long = Math.min(0.4, Math.max(0.05, s.long + (r() - 0.5) * 0.2));
    return s;
}
/** A name in a set's sounds, for `key` (any integer, distinct per thing named). */
function make(s, seed, key) {
    let k = 0; const r = () => hash(seed, key, 3000 + k++);
    const n = 1 + (r() < 0.75 ? 1 : 0) + (r() < s.long ? 1 : 0);
    let w = r() < s.bare * 0.5 ? '' : s.on[Math.floor(r() * s.on.length)];
    let pair = false;   // (one two-letter vowel a name at most: two read as a jumble)
    for (let i = 0; i < n; i++) {
        if (i > 0) w += s.on[Math.floor(r() * s.on.length)];
        const v = s.v[Math.floor(r() * (pair ? 3 : s.v.length))];
        pair ||= v.length > 1; w += v;
        if (i === n - 1 ? r() >= s.open : r() < 0.12) w += s.co[Math.floor(r() * s.co.length)];
    }
    if (r() < 0.35) { const stem = w.replace(/[aeiouy]+$/, ''); if (/[aeiouy]/.test(stem) && stem.length >= 2) w = stem + s.end[Math.floor(r() * s.end.length)]; }
    w = w.replace(/(.)\1\1+/g, '$1$1').replace(/([aeiouy])\1{1,}([aeiouy])/g, '$1$2');
    while (w.length < 4) w += /[aeiouy]$/.test(w) ? s.on[0] + s.v[0] : s.v[0];   // (no names shorter than four letters)
    return w.charAt(0).toUpperCase() + w.slice(1);
}

/** The names of one history: { people(c), barony(b, c), realm(r) }. cults: st.cultures' rows ({ a, n }, 3 ints each:
 *  born, parent, home); firstCult(b): the culture that first settled barony b (-1: none known); realmHome(r): the first
 *  barony realm r held (-1: none); realmNth(r): how many realms were founded there before it (a later one is "Varnek II").
 *  cults null: the culture module is off. A culture's set is made once and kept. With no culture (the module off) one set,
 *  the seed's own, names everything. */
export function makeNames(seed, swaps, cults, firstCult, realmHome, realmNth) {
    seed |= 0;
    const sets = [], people = [], places = new Map();
    const setOf = c => {
        if (c < 0 || !cults) return sets.none ??= rollSet(seed, -7);
        if (sets[c]) return sets[c];
        // (walk up to the nearest made set, then down, so a long line of splits never recurses deep; a people whose row
        // hasn't reached the page yet, as a resumed run's film runs ahead of its rows, has no set yet: null. Its row's
        // place read 0s, so its parent was itself and the walk never ended: "Invalid array length", 2026-12-02)
        const line = [], rows = cults.n / 3;
        for (let x = c; x >= 0 && !sets[x]; x = cults.a[3 * x + 1]) {
            if (x >= rows || line.length > rows) return null;
            line.push(x);
        }
        for (let i = line.length - 1; i >= 0; i--) {
            const x = line[i], p = cults.a[3 * x + 1];
            sets[x] = p >= 0 ? driftSet(sets[p], seed, x, swaps) : rollSet(seed, x);
        }
        return sets[c];
    };
    const api = {
        people(c) {
            if (c < 0) return '';
            if (people[c]) return people[c];
            const s = setOf(c);
            return s ? (people[c] = make(s, seed, -1 - 4 * c)) : make(setOf(-1), seed, -1 - 4 * c);   // (no row yet: a stand-in, not kept)
        },
        barony(b) {
            let w = places.get(b);
            if (w === undefined) {
                const c = firstCult(b), s = setOf(c);
                w = make(s ?? setOf(-1), seed, 1 + 4 * b);
                if (s && (c >= 0 || !cults)) places.set(b, w);   // (unsettled land, or a people not yet known, isn't named for good)
            }
            return w;
        },
        realm(r) {
            const b = realmHome(r);
            if (b < 0) return `Realm ${r}`;
            const k = realmNth ? realmNth(r) : 0;
            return k > 0 ? `${api.barony(b)} ${roman(k + 1)}` : api.barony(b);
        },
    };
    return api;
}
