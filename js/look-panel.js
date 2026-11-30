// Generate's Look foldout on the World tab: the rivers' and beaches' look values of v2/js/view/look-config.js as
// sliders (the owner, 2026-11-29: "move the river etc config into the world generate ui as its own foldout"; then
// "remember them and the river branches count ... should also be shown there"). Each starts at the config's value, or
// at the value this browser last left it at (localStorage KEY), and acts at once on every view.

import { LOOK } from '../v2/js/view/look-config.js';
import { BEACH_LOOK } from '../v2/js/finish/littoral.js';
import { liveSwap } from './live-hooks.js';

const KEY = 'orogen.generate.look';
const $ = id => document.getElementById(id);
const pct = v => `${Math.round(100 * v)}%`;
/** The River branches slider's stops: the rivers drawn carry at least this much, m³/s (Few … Many; once the view
 *  strip's Few 150 / Normal 40 / Many 8, with a stop between each). */
const RIVER_Q = [150, 80, 40, 20, 8];
const Q_WORDS = ['Few', '80 m³/s', 'Normal', '20 m³/s', 'Many'];
const qStop = q => { let k = 0; RIVER_Q.forEach((v, i) => { if (Math.abs(Math.log(v / q)) < Math.abs(Math.log(RIVER_Q[k] / q))) k = i; }); return k; };

/** Each slider: its id (s… and v…), the config's key, the slider's value from the look's and back, how it reads, what it
 *  sets, and whether it waits for the release (the river branches: each threshold traces its own lines). */
const SLIDERS = [
    { id: 'LookRiverQ', key: 'riverQ', toEl: qStop, fromEl: k => RIVER_Q[k], show: q => Q_WORDS[qStop(q)], set: (view, v) => { view.riverQ = v; }, onRelease: true },
    { id: 'LookRiverWidth', key: 'riverWidth', show: v => `×${v}`, set: (view, v) => { view.riverWidth = v; } },
    { id: 'LookBeachWidth', key: 'beachWidth', show: v => `×${v}`, set: (view, v) => { view.beachWidth = BEACH_LOOK.width = v; } },
    { id: 'LookBeachAlpha', key: 'beachAlpha', show: pct, set: (view, v) => { view.beachAlpha = BEACH_LOOK.alpha = v; } },
    { id: 'LookBeachShift', key: 'beachShift', show: v => (v >= 0.99 ? 'land' : v <= -0.99 ? 'sea' : `${Math.round(50 * (1 + v))}% land`),
        set: (view, v) => { view.beachShift = BEACH_LOOK.shift = v; } },
];

function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } }
function save(kept) { try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* (kept for this visit only) */ } }

/** The foldout wired, the remembered values set on `view` before the first picture; `changed()` repaints. (The States
 *  tint is not here: Generate has no States overlay.) */
export function mountLookPanel({ view, changed }) {
    const kept = load();
    for (const s of SLIDERS) {
        const el = $(`s${s.id}`), out = $(`v${s.id}`);
        if (!el) continue;
        const toEl = s.toEl ?? (v => v), fromEl = s.fromEl ?? (v => v);
        // (a remembered value only if it still fits the slider: a range changed since drops it)
        const k = Number(kept[s.key]), fits = Number.isFinite(k) && toEl(k) >= Number(el.min) && toEl(k) <= Number(el.max);
        const start = fits ? k : LOOK[s.key];
        if (!fits) delete kept[s.key];
        el.value = toEl(start);
        out.textContent = s.show(start);
        s.set(view, start);
        const take = () => {
            const v = fromEl(Number(el.value));
            s.set(view, v);
            if (v === LOOK[s.key]) delete kept[s.key]; else kept[s.key] = v;
            save(kept);
            changed();
        };
        el.addEventListener('input', () => { out.textContent = s.show(fromEl(Number(el.value))); if (!s.onRelease) take(); });
        if (s.onRelease) el.addEventListener('change', take);
        // (dev only, docs/live-reload.md: look-config.js saved again — a slider this browser never moved shows the new
        // value; the view itself follows in v2/js/view/planet-view.js)
        liveSwap(import.meta.url, '../v2/js/view/look-config.js', ['LOOK'], ({ LOOK: now }) => {
            if (s.key in kept || !(s.key in now)) return;
            el.value = toEl(now[s.key]);
            out.textContent = s.show(now[s.key]);
        });
    }
}
