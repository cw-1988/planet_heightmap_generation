// The live reload's hooks (dev only: tuning/dev-server.mjs, docs/live-reload.md). The pages tell the reload two things:
// whether a build is under way (liveBusy — a reload waits for it to end rather than throw it away) and the parts of their
// view the browser doesn't already keep (liveView — the camera, a timeline's moment: saved just before a live reload,
// handed back once the page has started again). The layer, Globe or Map, the side tab and the world itself come back
// on their own (localStorage, the URL and the world cache). Nothing here does anything on the live site: the reload's
// own script (js/live-reload.js) is only put into the pages by the dev server, and only it saves a view. A few files are
// pure looks — a palette, look-config.js, the shaders — and the pages can take a new copy of them without a reload
// (liveSwap, liveRepaint): the reload loads the saved file again and hands its values over, if nothing else in it changed.

const KEY = 'orogen-live-reload';
const L = (globalThis.__orogenLive ??= { busy: [], views: {} });
L.swaps ??= {}; L.repaint ??= [];

// (the view saved by the reload that started this page — this page's own, and only once)
let pending = null;
try {
    const s = sessionStorage.getItem(KEY);
    if (s) {
        sessionStorage.removeItem(KEY);
        const p = JSON.parse(s);
        if (p.path === location.pathname && Date.now() - p.at < 60000) pending = p.views;
    }
} catch { /* (no storage: nothing comes back) */ }

/** A build under way on this page, as `fn()` says: a live reload waits while it is true. */
export function liveBusy(fn) { L.busy.push(fn); }

/** A part of the view a live reload keeps: `save()` gives it (anything JSON can hold, or undefined for nothing), and
 *  `restore(value)` is called with it once, soon after the page has started again. */
export function liveView(name, save, restore) {
    L.views[name] = save;
    if (pending && pending[name] !== undefined && pending[name] !== null) {
        const v = pending[name];
        delete pending[name];
        setTimeout(() => { try { restore(v); } catch (err) { console.warn(`[live] could not restore ${name}:`, err); } }, 0);
    }
}

/** Calls `fn()` each frame until it returns true, or `ms` have passed (a restore waiting for the page to have its world). */
export function whenReady(fn, ms = 120000) {
    const t0 = performance.now();
    const step = () => { let ok = false; try { ok = fn(); } catch { /* (not yet) */ } if (!ok && performance.now() - t0 < ms) requestAnimationFrame(step); };
    step();
}

/**
 * A file whose named exports (`names`: each a `const` of plain data — an object, an array, a number, a string or a
 * template without `${}` code to run) can be taken again without a reload. `from`: the caller's import.meta.url, `rel`:
 * the file from there. Once the file is saved with only those values changed, `apply(fresh, old)` is called with the
 * new copy's exports and a copy of the old values (taken before any `apply` ran); then each liveRepaint. A change to
 * anything else in the file — or a file that registered no swap — still reloads the page. A copy of the module loaded
 * for a swap (its address carries ?live=) registers nothing.
 */
export function liveSwap(from, rel, names, apply) {
    let url;
    try { if (new URL(from).searchParams.has('live')) return; url = new URL(rel, from); } catch { return; }
    const file = decodeURIComponent(url.pathname).replace(/^\//, '');
    (L.swaps[file] ??= { url: url.href, names: new Set(), apply: [] });
    for (const n of names) L.swaps[file].names.add(n);
    L.swaps[file].apply.push(apply);
    L.onSwap?.(file);
}

/** After a swap: draw the view again (the picture's caches let go). */
export function liveRepaint(fn) { L.repaint.push(fn); }

/** The live reload's own (js/live-reload.js): whether a build is under way, and the view to keep, saved for the next page. */
export const liveState = {
    busy: () => L.busy.some(fn => { try { return !!fn(); } catch { return false; } }),
    save() {
        const views = {};
        for (const [name, save] of Object.entries(L.views)) { try { views[name] = save(); } catch (err) { console.warn(`[live] could not save ${name}:`, err); } }
        try { sessionStorage.setItem(KEY, JSON.stringify({ path: location.pathname, at: Date.now(), views })); } catch { /* (none kept) */ }
    },
    /** The files registered for a swap: { file: { url, names, apply } }; `onSwap(file)` is told of each one registered later. */
    swaps: L.swaps,
    set onSwap(fn) { L.onSwap = fn; },
    repaint() { for (const fn of L.repaint) { try { fn(); } catch (err) { console.warn('[live] could not repaint:', err); } } },
};
