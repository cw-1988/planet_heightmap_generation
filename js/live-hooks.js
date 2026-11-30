// The live reload's hooks (dev only: tuning/dev-server.mjs, docs/live-reload.md). The pages tell the reload two things:
// whether a build is under way (liveBusy — a reload waits for it to end rather than throw it away) and the parts of their
// view the browser doesn't already keep (liveView — the camera, a timeline's moment: saved just before a live reload,
// handed back once the page has started again). The layer, Globe or Map, the side tab and the world itself come back
// on their own (localStorage, the URL and the world cache). Nothing here does anything on the live site: the reload's
// own script (js/live-reload.js) is only put into the pages by the dev server, and only it saves a view.

const KEY = 'orogen-live-reload';
const L = (globalThis.__orogenLive ??= { busy: [], views: {} });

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

/** The live reload's own (js/live-reload.js): whether a build is under way, and the view to keep, saved for the next page. */
export const liveState = {
    busy: () => L.busy.some(fn => { try { return !!fn(); } catch { return false; } }),
    save() {
        const views = {};
        for (const [name, save] of Object.entries(L.views)) { try { views[name] = save(); } catch (err) { console.warn(`[live] could not save ${name}:`, err); } }
        try { sessionStorage.setItem(KEY, JSON.stringify({ path: location.pathname, at: Date.now(), views })); } catch { /* (none kept) */ }
    },
};
