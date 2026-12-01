// The terrain synthesis's small helpers (synthesize.js and its parts in synth/).

export const R = 6371;
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A ridge's value (−1 valley … +1 crest) broken by a notch (0…1): lowered toward the valley floors, to −0.4 at 1. */
export const broken = (v, notch) => notch > 0 && v > -0.4 ? v - notch * (v + 0.4) : v;
/** A push down, from `before` to `after`, eased into the floor `f` that keeps land above the sea: unchanged until within
 *  `m` of it, then e-folding toward it, never below it; ground already under the floor keeps its height (m = 0: a hard floor). */
export const softFloor = (before, after, f, m) => after >= f + m ? after : Math.min(before, m > 0 ? f + m * Math.exp((after - f - m) / m) : Math.max(after, f));
