// The film (playback.md, "Film frames and keyframes"): every month, only what changed on the political map, as pairs:
// (b, realm) a barony's new holder (-1: unheld), and (−1 − r, liege) a realm's new liege (-1: free). The top realm a
// barony shows is found when drawing (topsOf), so a realm swearing homage costs one pair, not one per barony. A
// barony's new culture is (CULT − b, culture): CULT lies far below any −1 − r, so the two never meet. Showing
// month m starts from the nearest keyframe at or before it and plays the frames forward from there.

import { List, topsOf } from './state.js';

/** The film's culture pairs start here (a barony b's is CULT − b). */
export const CULT = -0x40000000;

export function makeFilm() { return { off: new List(1 << 14), data: new List(1 << 16) }; }

/** The month just stepped: its changes onto the film. */
export function record(film, st) {
    film.off.push(film.data.n);
    const c = st.changed, H = st.bar.holder, v = st.lieged, L = st.R.liege, u = st.cultMoved, C = st.bar.cult;
    for (let i = 0; i < c.n; i++) { const b = c.a[i]; film.data.push(b, H[b]); }
    for (let i = 0; i < v.n; i++) { const r = v.a[i]; film.data.push(-1 - r, L[r]); }
    for (let i = 0; i < u.n; i++) { const b = u.a[i]; film.data.push(CULT - b, C[b]); }
}

/** The political map at a keyframe: { holder, liege, cult, n } (copies, played forward by playTo). */
export function mapOf(key) {
    const liege = new Int32Array(Math.max(1024, key.Rn * 2)).fill(-1);
    liege.set(key.R.liege);
    return { holder: key.bar.holder.slice(), liege, cult: key.bar.cult ? key.bar.cult.slice() : new Int32Array(key.bar.holder.length).fill(-1), n: key.Rn };
}
/** The map at the start of month m, from `map` (the map at the start of month `from`), played forward. */
export function playTo(film, map, from, m) {
    for (let k = from; k < m; k++) {
        const end = k + 1 < film.off.n ? film.off.a[k + 1] : film.data.n;
        for (let i = film.off.a[k]; i < end; i += 2) {
            const a = film.data.a[i], x = film.data.a[i + 1];
            if (a >= 0) { map.holder[a] = x; if (x >= map.n) grow(map, x + 1); }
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
