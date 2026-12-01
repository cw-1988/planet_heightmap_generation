// The chronicle, minimal (build.md): founded, rose and broke away, conquered or overthrown, a vassal broke free or was
// beaten back, shared among heirs, a new people, a court that took up its subjects' culture, a tech worked out for the first time, as structured records { month, year, kind, realm, other,
// size }; a line of words for each. Realms, peoples and techs are named by a namer ({ realm(r), people(c), tech(t) }, names.js on the
// page); without one they are numbered ("realm 12", "people 3"), as the node tools print them.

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
const NUMBERED = { realm: r => `realm ${r}`, people: c => `people ${c}`, tech: t => `tech ${t}` };
const cap = w => w.charAt(0).toUpperCase() + w.slice(1);
export function words(e, names = NUMBERED) {
    const R = x => names.realm(x), P = x => names.people(x), y = yearText(e.year), r = R(e.realm);
    if (e.kind === CHRONICLE.FOUNDED) return `${y}: ${cap(r)} founded${e.other >= 0 ? ` by settlers from ${R(e.other)}` : ''}`;
    if (e.kind === CHRONICLE.INVENTED) return `${y}: ${cap(r)} worked out ${(names.tech || NUMBERED.tech)(e.other)}, known nowhere before`;
    if (e.kind === CHRONICLE.PEOPLE) return `${y}: A new people, ${P(e.realm)}, split from ${P(e.other)}`;
    if (e.kind === CHRONICLE.ADOPTED) return `${y}: The court of ${r} took up its subjects' culture, ${P(e.size)}, leaving ${P(e.other)}`;
    const n = `${e.size} ${e.size === 1 ? 'barony' : 'baronies'}`;
    if (e.kind === CHRONICLE.SPLIT) return `${y}: ${cap(r)} rose against ${R(e.other)} and broke away with ${n}`;
    if (e.kind === CHRONICLE.LEFT_ANGRY) return `${y}: ${cap(r)}, its lords in revolt, broke free of ${R(e.other)} with ${n}`;
    if (e.kind === CHRONICLE.LEFT_STRONG) return `${y}: ${cap(r)}, grown stronger than ${R(e.other)}, broke free with ${n}`;
    if (e.kind === CHRONICLE.PARTED) return `${y}: ${cap(r)} went to a younger heir of ${R(e.other)}'s ruler, with ${n}`;
    if (e.kind === CHRONICLE.CRUSHED) return `${y}: ${cap(r)} tried to break free of ${R(e.other)} and was beaten back`;
    if (e.other >= 0) return `${y}: ${cap(R(e.other))} ${e.size === 1 ? 'overthrew' : 'conquered'} ${r}`;
    return `${y}: ${cap(r)} fell`;
}
