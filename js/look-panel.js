// Generate's Look foldout on the World tab: the rivers' and beaches' look values of v2/js/view/look-config.js as sliders, to try by eye
// (the owner, 2026-11-29: "move the river etc config into the world generate ui as its own foldout"). Each starts at
// the config's value and acts at once on every view; nothing is kept, so a reload goes back to the config.

import { LOOK } from '../v2/js/view/look-config.js';
import { BEACH_LOOK } from '../v2/js/finish/littoral.js';

const $ = id => document.getElementById(id);
const pct = v => `${Math.round(100 * v)}%`;

/** Each slider: its id (s… and v…), the config's key, how its value reads, and what it sets. */
const SLIDERS = [
    { id: 'LookRiverWidth', key: 'riverWidth', show: v => `×${v}`, set: (c, v) => { c.view.riverWidth = v; } },
    { id: 'LookBeachWidth', key: 'beachWidth', show: v => `×${v}`, set: (c, v) => { c.view.beachWidth = BEACH_LOOK.width = v; } },
    { id: 'LookBeachAlpha', key: 'beachAlpha', show: pct, set: (c, v) => { c.view.beachAlpha = BEACH_LOOK.alpha = v; } },
    { id: 'LookBeachShift', key: 'beachShift', show: v => (v >= 0.99 ? 'land' : v <= -0.99 ? 'sea' : `${Math.round(50 * (1 + v))}% land`),
        set: (c, v) => { c.view.beachShift = BEACH_LOOK.shift = v; } },
];

/** The foldout wired: `view` the planet view's, `changed()` repaints. (The States tint is not here: Generate has no
 *  States overlay.) */
export function mountLookPanel({ view, changed }) {
    const ctx = { view };
    for (const s of SLIDERS) {
        const el = $(`s${s.id}`), out = $(`v${s.id}`);
        if (!el) continue;
        el.value = LOOK[s.key];
        out.textContent = s.show(LOOK[s.key]);
        el.addEventListener('input', () => {
            const v = Number(el.value);
            out.textContent = s.show(v);
            s.set(ctx, v);
            changed();
        });
    }
}
