// The chronicle measured (for tuning by eye): for each kind of break-away or fall, how many, how big (baronies), how big
// the realm it left was (its liege's whole realm, or the realm it rose against), and how deep that realm sat (0 = a free
// realm). One Int32Array, cumulative, filled from the chronicle's new records once a year; the sizes of the realms left
// are read at the year's end (close enough at a year's grain).

import { CHRONICLE } from './state.js';

export const TALLY_KINDS = [CHRONICLE.SPLIT, CHRONICLE.LEFT_ANGRY, CHRONICLE.LEFT_STRONG, CHRONICLE.CRUSHED, CHRONICLE.PARTED, CHRONICLE.FELL];
export const SIZES = ['1', '2–3', '4–10', '11–50', '51+'];
export const DEPTHS = ['0', '1', '2+'];
export const ROW = 1 + SIZES.length * 2 + DEPTHS.length;   // count, sizes, sizes of the realm left, its depths
const bucket = n => (n <= 1 ? 0 : n <= 3 ? 1 : n <= 10 ? 2 : n <= 50 ? 3 : 4);

export const makeTally = () => new Int32Array(TALLY_KINDS.length * ROW);

/** Adds the chronicle's records from index from (an index into its ints) to the tally t. */
export function tallyNew(st, t, from) {
    const a = st.chronicle.a, R = st.R;
    let gs = null;
    const top = r => { while (R.liege[r] >= 0) r = R.liege[r]; return r; };
    for (let i = from; i < st.chronicle.n; i += 5) {
        const k = TALLY_KINDS.indexOf(a[i + 1]);
        if (k < 0) continue;
        const o = k * ROW, v = a[i + 2], other = a[i + 3], size = a[i + 4];
        t[o]++;
        if (a[i + 1] === CHRONICLE.FELL) continue;   // (a fall's size is how, not baronies)
        t[o + 1 + bucket(size)]++;
        if (other < 0 || !R.alive[other]) continue;
        if (!gs) { gs = new Int32Array(R.n); for (let b = 0; b < st.n; b++) { const h = st.bar.holder[b]; if (h >= 0) gs[top(h)]++; } }
        let d = 0;
        for (let x = other; R.liege[x] >= 0; x = R.liege[x]) d++;
        const left = a[i + 1] === CHRONICLE.SPLIT || a[i + 1] === CHRONICLE.PARTED ? R.count[other] + size : gs[top(other)];
        t[o + 1 + SIZES.length + bucket(left)]++;
        t[o + 1 + SIZES.length * 2 + Math.min(2, d)]++;
    }
}
