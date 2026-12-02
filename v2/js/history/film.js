// The film (playback.md, "Film frames and keyframes"): every month, only what changed on the political map, as pairs:
// (b, realm) a barony's new holder (-1: unheld), and (−1 − r, liege) a realm's new liege (-1: free). The top realm a
// barony shows is found when drawing (topsOf), so a realm swearing homage costs one pair, not one per barony. A
// barony's new culture is (CULT − b, culture): CULT lies far below any −1 − r, so the two never meet. Showing
// month m starts from the nearest keyframe at or before it and plays the frames forward from there.
// A barony's mood as the readout words it is (MOOD − b, packMood(people, lords, gap)): each meter's band and the speech
// gap's to its holder's court. The meters move every few months in every barony, so a mood goes on the film only when a
// word changes (meters.js); numbers would cost the film ten times all else (2026-11-29: 9.2 million pairs in 1,500 years
// at steps of 5, against 0.8 million for holders, lieges and cultures).
// A barony's people as the readout shows them is (POP − b, people): the count grows a little every month, so it goes on
// the film only when it has moved by a tenth since the film last showed it (POP_STEP), or to or from none.
// A barony's epidemic as the map shows it is (SICK − b, band): 0 none, 1 fading, 2 passing, 3 raging, from disease.js's
// sick (sickBand), on the film only when the band changes, about four pairs an outbreak (2026-12-02, the Epidemics
// layer).

import { List, topsOf } from './state.js';
import { job, par, scratch } from './jobs.js';

/** The film's culture pairs start here (a barony b's is CULT − b). */
export const CULT = -0x40000000;
/** The film's mood pairs start here (a barony b's is MOOD − b), far below any culture pair. */
export const MOOD = -0x60000000;
/** The film's people pairs start here (a barony b's is POP − b), far below any mood pair. */
export const POP = -0x70000000;
/** The film's epidemic pairs start here (a barony b's is SICK − b), far below any people pair. */
export const SICK = -0x78000000;
/** An epidemic's band from its sick (0…1): 0 none, 1 fading (under SICK_EDGES[1]), 2 passing, 3 raging (SICK_EDGES[2]
 *  and up); from the band shown, a band moves only once sick is SICK_MARGIN past the edge (and to none at once). */
export const SICK_EDGES = [0, 0.25, 0.6], SICK_MARGIN = 0.05;
export function sickBand(v, was) {
    const b = !(v > 0) ? 0 : v >= SICK_EDGES[2] ? 3 : v >= SICK_EDGES[1] ? 2 : 1;
    if (b === 0 || was <= 0 || b === was) return b;
    const m = b > was ? -SICK_MARGIN : SICK_MARGIN, b2 = v + m >= SICK_EDGES[2] ? 3 : v + m >= SICK_EDGES[1] ? 2 : 1;
    return b2 === was ? was : b;
}
/** How far a barony's people move before the film shows them again: by a tenth either way. */
export const POP_STEP = 1.1;
/** The month's people onto st.bar.pop: each barony whose count moved by POP_STEP since the film last showed it, or to
 *  or from none, joins st.popMoved. Part of the state (not the film), so a history replayed from a keyframe matches. */
export function showPeople(st, ctx = { reverse: false }) {
    const moved = scratch(st, 'popShown', Uint8Array, st.n);
    scratch(st, 'sickShown', Uint8Array, st.n);
    par(st, ctx, SHOW_PEOPLE, st.n);
    // (on every thread, 2026-11-30: one thread walking every barony was most of a month's own time; then the moved, here,
    // in barony order)
    st.popMoved.pushFlagged(moved, st.n);
    st.sickMoved.pushFlagged(st.scratch.sickShown, st.n);
}
const SHOW_PEOPLE = job('show-people', (st, a, lo, hi) => {
    const P = st.bar.people, S = st.bar.pop, moved = st.scratch.popShown, K = st.bar.sick, Ks = st.bar.sickShown, km = st.scratch.sickShown;
    for (let b = lo; b < hi; b++) {
        const p = Math.max(0, Math.round(P[b])), s = S[b];
        if (p === 0 ? s > 0 : (s <= 0 || p > s * POP_STEP || p * POP_STEP < s)) { S[b] = p; moved[b] = 1; } else moved[b] = 0;
        // (the epidemic's band; none yet (−1) counts as none, so a run without epidemics films none)
        const was = Ks[b] < 0 ? 0 : Ks[b], k = sickBand(K[b], was);
        if (k !== was) { Ks[b] = k; km[b] = 1; } else { Ks[b] = was; km[b] = 0; }
    }
});
/** A mood as the readout words it (playback.md, "The hover readout"): each meter's band (0 content, 1 uneasy, 2 angry,
 *  3 in revolt, from its revolt band's edge `edge`: angry from half of it) and the speech gap's (0 the court's own speech,
 *  1 a dialect, 2 a far dialect, 3 another tongue; NO_GAP: none, the culture module off). A band moves only once the
 *  value is MOOD_MARGIN (GAP_MARGIN) past the edge it crossed, so a meter idling on an edge doesn't fill the film. */
export const MOOD_MARGIN = 3, GAP_MARGIN = 0.03, NO_GAP = 4;
const band = (v, edge) => (v <= edge ? 3 : v <= edge / 2 ? 2 : v < 0 ? 1 : 0);
const gapBand = g => (g < 1 / 3 ? 0 : g < 2 / 3 ? 1 : g < 1 ? 2 : 3);
/** The band a meter now shows, from the one shown (`was`, -1: none yet). */
export function meterBand(v, edge, was) {
    const b = band(v, edge);
    if (was < 0 || b === was) return b;
    return band(v + (b > was ? MOOD_MARGIN : -MOOD_MARGIN), edge) === was ? was : b;
}
/** The speech gap's band now shown, from the one shown. */
export function gapBandOf(g, was) {
    const b = gapBand(g);
    if (was < 0 || was === NO_GAP || b === was || b === 3 || was === 3) return b;   // (another people: at once)
    return gapBand(g + (b > was ? -GAP_MARGIN : GAP_MARGIN)) === was ? was : b;
}
export const packMood = (p, l, g) => p | (l << 2) | (g << 4);
/** { people, lords, gap } bands (gap NO_GAP: none), or null for no mood yet. */
export function unpackMood(x) { return x < 0 ? null : { people: x & 3, lords: (x >> 2) & 3, gap: (x >> 4) & 7 }; }

/** A film being recorded: off (each month's start in data), data (the pairs); m0 the months and d0 the ints let go from
 *  its front (trimFilm), so off.a[k − m0] is month k's start in data.a. */
export function makeFilm() { return { off: new List(1 << 14), data: new List(1 << 16), m0: 0, d0: 0 }; }

/** Lets go of the film's months before m (memory.md, step 3): the worker keeps only what it has not yet sent to the page
 *  or kept in the browser, rather than the whole run beside the page's copy. The months from m on stay, their offsets
 *  moved down with the data. Lists far bigger than what they hold are made smaller again. */
export function trimFilm(film, m) {
    const k = m - film.m0, off = film.off, data = film.data;
    if (k <= 0) return;
    if (k > off.n) throw new Error(`trimFilm: month ${m} is past the film (${film.m0 + off.n})`);
    const cut = k < off.n ? off.a[k] : data.n;
    off.a.copyWithin(0, k, off.n); off.n -= k;
    for (let i = 0; i < off.n; i++) off.a[i] -= cut;
    data.a.copyWithin(0, cut, data.n); data.n -= cut;
    film.m0 = m; film.d0 += cut;
    for (const l of [off, data]) if (l.a.length > 4 * Math.max(l.n, 1 << 16)) l.a = l.a.slice(0, Math.max(2 * l.n, 1 << 16));
}

/** The month just stepped: its changes onto the film. */
export function record(film, st) {
    film.off.push(film.data.n);
    const c = st.changed, H = st.bar.holder, v = st.lieged, L = st.R.liege, u = st.cultMoved, C = st.bar.cult, w = st.moodMoved, M = st.bar.mood, q = st.popMoved, Q = st.bar.pop;
    for (let i = 0; i < c.n; i++) { const b = c.a[i]; film.data.push(b, H[b]); }
    for (let i = 0; i < v.n; i++) { const r = v.a[i]; film.data.push(-1 - r, L[r]); }
    for (let i = 0; i < u.n; i++) { const b = u.a[i]; film.data.push(CULT - b, C[b]); }
    for (let i = 0; i < w.n; i++) { const b = w.a[i]; film.data.push(MOOD - b, M[b]); }
    for (let i = 0; i < q.n; i++) { const b = q.a[i]; film.data.push(POP - b, Q[b]); }
    const z = st.sickMoved, Z = st.bar.sickShown;
    for (let i = 0; i < z.n; i++) { const b = z.a[i]; film.data.push(SICK - b, Z[b]); }
}

/** The political map at a keyframe: { holder, liege, cult, mood, pop, n } (copies, played forward by playTo). */
export function mapOf(key) {
    const liege = new Int32Array(Math.max(1024, key.Rn * 2)).fill(-1);
    liege.set(key.R.liege);
    const none = () => new Int32Array(key.bar.holder.length).fill(-1);
    return { holder: key.bar.holder.slice(), liege, cult: key.bar.cult ? key.bar.cult.slice() : none(), mood: key.bar.mood ? key.bar.mood.slice() : none(), pop: key.bar.pop ? key.bar.pop.slice() : none(),
        sick: key.bar.sickShown ? key.bar.sickShown.map(v => Math.max(0, v)) : new Int32Array(key.bar.holder.length), n: key.Rn };
}
/** The map at the start of month m, from `map` (the map at the start of month `from`), played forward. */
export function playTo(film, map, from, m) {
    for (let k = from; k < m; k++) {
        // (a packed film, the page's FilmStore (film-store.js), hands each month's pairs as ints; a recorded film is read
        // as it lies)
        let A, i0, end;
        if (film.span) { const s = film.span(k); A = s.a; i0 = 0; end = s.n; }
        else { A = film.data.a; i0 = film.off.a[k]; end = k + 1 < film.off.n ? film.off.a[k + 1] : film.data.n; }
        for (let i = i0; i < end; i += 2) {
            const a = A[i], x = A[i + 1];
            if (a >= 0) { map.holder[a] = x; if (x >= map.n) grow(map, x + 1); }
            else if (a <= SICK) map.sick[SICK - a] = x;
            else if (a <= POP) map.pop[POP - a] = x;
            else if (a <= MOOD) map.mood[MOOD - a] = x;
            else if (a <= CULT) map.cult[CULT - a] = x;
            else { const r = -1 - a; grow(map, Math.max(r, x) + 1); map.liege[r] = x; }
        }
    }
    return map;
}
function grow(map, n) {
    if (n > map.liege.length) { const L = new Int32Array(n * 2).fill(-1); L.set(map.liege); map.liege = L; }
    if (n > map.n) map.n = n;
}
/** Each barony's top realm on the map (-1: unheld), for drawing. */
export function topsOn(map, out = new Int32Array(map.holder.length)) {
    const t = topsOf(map.liege, map.n), H = map.holder;
    for (let b = 0; b < H.length; b++) out[b] = H[b] < 0 ? -1 : t[H[b]];
    return out;
}
