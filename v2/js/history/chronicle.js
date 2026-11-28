// The chronicle, minimal (build.md): founded, split, fell, as structured records { month, year, kind, realm, other,
// size }; a line of words for each. Realms have no names yet (a later phase): they are numbered.

import { CHRONICLE } from './state.js';

export function entries(st) {
    const a = st.chronicle.a, out = [];
    for (let i = 0; i < st.chronicle.n; i += 5) {
        const m = a[i];
        out.push({ month: m, year: st.startYear + Math.floor(m / 12), kind: a[i + 1], realm: a[i + 2], other: a[i + 3], size: a[i + 4] });
    }
    return out;
}
const yearText = y => (y < 0 ? `${-y} BCE` : `${y + 1} CE`);
export function words(e) {
    const r = `Realm ${e.realm}`;
    if (e.kind === CHRONICLE.FOUNDED) return `${yearText(e.year)}: ${r} founded${e.other >= 0 ? ` by settlers from realm ${e.other}` : ''}`;
    if (e.kind === CHRONICLE.SPLIT) return `${yearText(e.year)}: ${r} broke away from realm ${e.other} with ${e.size} ${e.size === 1 ? 'barony' : 'baronies'}`;
    return `${yearText(e.year)}: ${r} fell`;
}
