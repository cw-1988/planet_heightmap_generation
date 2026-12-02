// The frame meter (owner, 2026-12-02: "it kinda feels laggy … can we do an fps display somewhere?"): a small readout at
// the open area's lower left, above the scale bar, of how smoothly the page draws, measured over the last second:
//   - frames: how many the page got a second, the slowest one, and the hitches (frames over HITCH_MS: a stall every few
//     frames reads as fine in the average but is what the eye sees);
//   - drawn: how often the globe or map was drawn (it draws only when something changed: few while still is fine);
//   - each part of the page's frame timed with meter.time(name, fn): its average and slowest ms a frame;
//   - not timed: the frame's time that no part accounts for (the gaps between frames, less the top parts' time): the
//     browser's own work, the threads' messages unpacked, garbage collection, the page starved of the processor
//     (owner, 2026-12-02: 17 frames a second with 19 ms of parts a frame);
//   - a part's own parts (frameTime), which may run on few frames: their ms each time they run, how often a second, and
//     the slowest. (Averaged over all frames, a 100 ms draw every fourth frame read as 25 ms; owner, 2026-12-02: "according
//     to those readings it should be smooth af")
// Shift + F shows or hides it (kept in this browser), or ?fps in the address shows it. Off, it measures nothing but the
// key. Any module may time a part of its own with frameTime(name, fn), shown indented under the part it runs in.

const KEY = 'orogen.frameMeter', HITCH_MS = 50;
let meterOn = false, timeIt = null;
/** fn run and, while the meter shows, timed as `name` (a part of a part: 'History · flags'). */
export function frameTime(name, fn) { return meterOn && timeIt ? timeIt(name, fn) : fn(); }
const read = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
const keep = on => { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* (private window: not kept) */ } };

/**
 * Installs the meter on a planet view `pv` (view/planet-view.js: its globe's renderer is counted). Returns { time(name,
 * fn) }: fn run and, while the meter shows, timed as that part of the frame.
 */
export function installFrameMeter(pv) {
    let on = new URLSearchParams(location.search).has('fps') || read();
    meterOn = on;
    const box = document.createElement('div');
    box.id = 'frameMeter';
    box.setAttribute('aria-live', 'off');
    box.style.cssText = 'position:fixed; bottom:72px; left:calc(var(--open-left, 0px) + 16px); z-index:20; pointer-events:none;'
        + 'padding:6px 10px; border-radius:var(--radius-lg); background:var(--surface); border:var(--line-hair) solid var(--rule);'
        + 'box-shadow:var(--shadow-card); font:500 12px/1.4 var(--font-ui); color:var(--body); white-space:pre; font-variant-numeric:tabular-nums;';
    box.hidden = !on;
    document.body.append(box);

    // (the globe's draws: its renderer's render counted, whichever path calls it)
    let draws = 0;
    const R = pv.globe?.renderer;
    if (R?.render) { const render = R.render.bind(R); R.render = (...a) => { if (on) draws++; return render(...a); }; }

    let frames = 0, worst = 0, hitches = 0, gaps = 0, last = 0, since = performance.now();
    const parts = new Map();   // name → { sum, max, n }
    const tick = now => {
        requestAnimationFrame(tick);
        if (!on) { last = 0; return; }
        if (last) { frames++; gaps += now - last; worst = Math.max(worst, now - last); if (now - last > HITCH_MS) hitches++; }
        last = now;
        if (now - since < 1000) return;
        const s = (now - since) / 1000, lines = [`Frames ${Math.round(frames / s)} a second · slowest ${Math.round(worst)} ms · ${hitches} over ${HITCH_MS} ms`, `Globe drawn ${Math.round(draws / s)} a second`];
        let timed = 0;
        for (const [name, p] of parts) if (!name.includes(' · ')) timed += p.sum;
        if (frames) lines.push(`Not timed ${Math.max(0, (gaps - timed) / frames).toFixed(1)} ms a frame (the browser, other threads, garbage collection)`);
        // (a part's own parts, 'History · flags', indented under it: ms each time it ran, and how often)
        for (const [name, p] of [...parts].sort((a, b) => a[0].localeCompare(b[0]))) if (p.n) {
            const per = (p.sum / p.n).toFixed(1);
            lines.push(name.includes(' · ')
                ? `   ${name.split(' · ')[1]} ${per} ms each · ${Math.round(p.n / s)} a second · slowest ${Math.round(p.max)} ms`
                : `${name} ${(p.sum / Math.max(1, frames)).toFixed(1)} ms a frame · slowest ${Math.round(p.max)} ms`);   // (over all frames: a part run between frames, the messages, too)
        }
        box.textContent = lines.join('\n');
        frames = 0; worst = 0; hitches = 0; gaps = 0; draws = 0; since = now;
        for (const p of parts.values()) { p.sum = 0; p.max = 0; p.n = 0; }
    };
    requestAnimationFrame(tick);

    addEventListener('keydown', e => {
        if (e.key !== 'F' || !e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
        if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
        on = !on; meterOn = on; box.hidden = !on; keep(on);
        if (on) { box.textContent = 'Measuring…'; frames = 0; worst = 0; hitches = 0; gaps = 0; draws = 0; since = performance.now(); }
    });

    const meter = {
        time(name, fn) {
            if (!on) return fn();
            const t = performance.now();
            try { return fn(); } finally {
                const dt = performance.now() - t;
                let p = parts.get(name);
                if (!p) parts.set(name, p = { sum: 0, max: 0, n: 0 });
                p.sum += dt; p.n++; if (dt > p.max) p.max = dt;
            }
        },
    };
    timeIt = meter.time;
    return meter;
}
