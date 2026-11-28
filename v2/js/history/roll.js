// Keyed rolls: every chance in the history is hash(seed, year, month, what, who), never a stream of draws. So the order
// actors are stepped in, and how many workers step them, never changes a result.

const WHAT = new Map();
/** A word's number (FNV-1a), kept: the `what` of a roll. */
export function what(word) {
    let h = WHAT.get(word);
    if (h !== undefined) return h;
    h = 0x811c9dc5;
    for (let i = 0; i < word.length; i++) h = Math.imul(h ^ word.charCodeAt(i), 0x01000193);
    WHAT.set(word, h >>>= 0);
    return h;
}
const mix = (h, v) => { h = Math.imul(h ^ (v | 0), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return h ^ (h >>> 16); };
/** A 32-bit hash of the key. `w` is a number from what(). */
export function hash(seed, month, w, who, extra = 0) {
    let h = 0x9e3779b9;
    h = mix(h, seed); h = mix(h, month); h = mix(h, w); h = mix(h, who); h = mix(h, extra);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    return (h ^ (h >>> 15)) >>> 0;
}
/** The roll in [0, 1): month is the run's month (year and month in one number). */
export const roll = (seed, month, w, who, extra = 0) => hash(seed, month, w, who, extra) / 4294967296;
