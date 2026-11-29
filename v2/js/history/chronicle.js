// The chronicle, minimal (build.md): founded, rose and broke away, conquered or overthrown, a vassal broke free or was
// beaten back, shared among heirs, a new people, a court that took up its subjects' culture, as structured records { month, year, kind, realm, other,
// size }; a line of words for each. Realms and peoples have no names yet (a later
// phase): they are numbered.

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
    if (e.kind === CHRONICLE.PEOPLE) return `${yearText(e.year)}: A new people, people ${e.realm}, split from people ${e.other}`;
    if (e.kind === CHRONICLE.ADOPTED) return `${yearText(e.year)}: The court of ${r.toLowerCase()} took up its subjects' culture, people ${e.size}, leaving people ${e.other}`;
    const n = `${e.size} ${e.size === 1 ? 'barony' : 'baronies'}`;
    if (e.kind === CHRONICLE.SPLIT) return `${yearText(e.year)}: ${r} rose against realm ${e.other} and broke away with ${n}`;
    if (e.kind === CHRONICLE.LEFT_ANGRY) return `${yearText(e.year)}: ${r}, its lords in revolt, broke free of realm ${e.other} with ${n}`;
    if (e.kind === CHRONICLE.LEFT_STRONG) return `${yearText(e.year)}: ${r}, grown stronger than realm ${e.other}, broke free with ${n}`;
    if (e.kind === CHRONICLE.PARTED) return `${yearText(e.year)}: ${r} went to a younger heir of realm ${e.other}'s ruler, with ${n}`;
    if (e.kind === CHRONICLE.CRUSHED) return `${yearText(e.year)}: ${r} tried to break free of realm ${e.other} and was beaten back`;
    if (e.other >= 0) return `${yearText(e.year)}: Realm ${e.other} ${e.size === 1 ? 'overthrew' : 'conquered'} realm ${e.realm}`;
    return `${yearText(e.year)}: ${r} fell`;
}
