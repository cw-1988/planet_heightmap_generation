// The live reload (dev only: docs/live-reload.md). The dev server (tuning/dev-server.mjs, tuning/live-reload.mjs) puts
// this script into every page it serves and tells it, over /__live, which of the files this page loaded were saved. A stylesheet is swapped in
// place; anything else reloads the page — once the build under way has ended (js/live-hooks.js liveBusy), the camera
// and a timeline's moment saved first and handed back after. ?live=0 in the address turns it off for that tab.

import { liveState } from './live-hooks.js';

const OFF = new URLSearchParams(location.search).get('live') === '0';
let waiting = null, title = null;

/** The stylesheets this page links whose file is among `files` (paths from the site's root, no leading slash). */
function sheetsOf(files) {
    const set = new Set(files);
    return [...document.querySelectorAll('link[rel="stylesheet"]')].filter(l => {
        try { return set.has(decodeURIComponent(new URL(l.href).pathname).replace(/^\//, '')); } catch { return false; }
    });
}

/** A stylesheet loaded again: the new one added beside it, the old one dropped once the new one has loaded (no flash). */
function swapSheet(link) {
    const u = new URL(link.href);
    u.searchParams.set('live', Date.now().toString(36));
    const next = link.cloneNode();
    next.href = u.href;
    next.onload = next.onerror = () => link.remove();
    link.after(next);
}

/** Reload once no build is under way; while one is, the tab's title says so. */
function reload(why) {
    if (waiting) return;
    const go = () => {
        if (liveState.busy()) {
            if (title === null) { title = document.title; document.title = `↻ ${title}`; console.info(`[live] ${why} changed: reloading once the build has ended`); }
            waiting = setTimeout(go, 400);
            return;
        }
        if (title !== null) document.title = title;
        console.info(`[live] ${why} changed: reloading`);
        liveState.save();
        location.reload();
    };
    waiting = true;
    go();
}

if (!OFF && typeof EventSource !== 'undefined') {
    const es = new EventSource(`/__live?page=${encodeURIComponent(location.pathname)}`);
    es.onmessage = (e) => {
        let files;
        try { files = JSON.parse(e.data); } catch { return; }
        if (!files.length) return;
        const css = files.filter(f => f.endsWith('.css')), other = files.filter(f => !f.endsWith('.css'));
        if (!other.length) {
            const sheets = sheetsOf(css);
            for (const l of sheets) swapSheet(l);
            if (sheets.length) console.info(`[live] ${css.join(', ')} swapped in place`);
            // (a stylesheet this page loaded but doesn't link — one a script added: the page again)
            if (sheets.length === css.length) return;
        }
        reload(other.length ? other.join(', ') : css.join(', '));
    };
}
