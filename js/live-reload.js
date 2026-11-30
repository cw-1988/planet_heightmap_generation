// The live reload (dev only: docs/live-reload.md). The dev server (tuning/dev-server.mjs, tuning/live-reload.mjs) puts
// this script into every page it serves and tells it, over /__live, which of the files this page loaded were saved. A stylesheet is swapped in
// place, and so is a file of looks the page registered (js/live-hooks.js liveSwap: a palette, look-config.js, a shader)
// when only its values changed; anything else reloads the page — once the build under way has ended (liveBusy), the
// camera and a timeline's moment saved first and handed back after. ?live=0 in the address turns it off for that tab.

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

// ── swaps in place: a registered file whose saved text differs from the page's only inside its named values ──

/** Where the code from `i` on (just past an opening bracket) closes: just past the bracket that closes it, or the
 *  text's length. Strings, templates (their ${…} too) and comments are stepped over. */
function codeEnd(t, i) {
    let depth = 0;
    while (i < t.length) {
        const c = t[i];
        if (c === '"' || c === "'") { i = stringEnd(t, i); continue; }
        if (c === '`') { i = templateEnd(t, i); continue; }
        if (c === '/' && t[i + 1] === '/') { const n = t.indexOf('\n', i); i = n < 0 ? t.length : n; continue; }
        if (c === '/' && t[i + 1] === '*') { const n = t.indexOf('*/', i + 2); i = n < 0 ? t.length : n + 2; continue; }
        if (c === '{' || c === '[' || c === '(') depth++;
        else if (c === '}' || c === ']' || c === ')') { if (depth === 0) return i + 1; depth--; }
        i++;
    }
    return t.length;
}
function stringEnd(t, i) {
    const q = t[i];
    for (i++; i < t.length; i++) { if (t[i] === '\\') i++; else if (t[i] === q || t[i] === '\n') return i + 1; }
    return t.length;
}
function templateEnd(t, i) {
    for (i++; i < t.length; i++) {
        if (t[i] === '\\') i++;
        else if (t[i] === '`') return i + 1;
        else if (t[i] === '$' && t[i + 1] === '{') i = codeEnd(t, i + 2) - 1;
    }
    return t.length;
}
/** Where the value that starts at `i` ends: a bracketed one, a string or template, else at the `;` or the line's end. */
function valueEnd(t, i) {
    const c = t[i];
    if (c === '{' || c === '[' || c === '(') return codeEnd(t, i + 1);
    if (c === '"' || c === "'") return stringEnd(t, i);
    if (c === '`') return templateEnd(t, i);
    const m = /[;\n]/.exec(t.slice(i));
    return m ? i + m.index : t.length;
}
/** The text with each named const's value taken out (null: one of them isn't a top-level `const NAME =`). */
function withoutValues(t, names) {
    for (const n of names) {
        const m = new RegExp(`(^|\\n)(export\\s+)?const\\s+${n}\\s*=\\s*(?:/\\*[^]*?\\*/\\s*)?`).exec(t);
        if (!m) return null;
        const at = m.index + m[0].length;
        t = t.slice(0, at) + '…' + t.slice(valueEnd(t, at));
    }
    return t;
}

const base = new Map();                                 // (each swappable file as this page has it: a promise of its text)
const textOf = url => fetch(url, { cache: 'no-store' }).then(r => (r.ok ? r.text() : null)).catch(() => null);
const keepBase = file => { if (!base.has(file)) base.set(file, textOf(liveState.swaps[file].url)); };
const copy = v => { try { return structuredClone(v); } catch { return v; } };

/** The saved `files` taken in place if each registered a swap and only its values changed (true), else nothing (false). */
async function swap(files) {
    const jobs = [];
    for (const file of files) {
        const s = liveState.swaps[file], was = s && await base.get(file);
        if (!s || was == null) return false;
        const now = await textOf(s.url), names = [...s.names];
        if (now == null) return false;
        const a = withoutValues(was, names), b = withoutValues(now, names);
        if (a === null || a !== b) return false;
        jobs.push({ file, s, now, names });
    }
    for (const { file, s, now, names } of jobs) {
        const fresh = await import(`${s.url}?live=${Date.now().toString(36)}`), live = await import(s.url);
        const old = Object.fromEntries(names.map(n => [n, copy(live[n])]));
        for (const apply of s.apply) apply(fresh, old);
        base.set(file, Promise.resolve(now));
    }
    liveState.repaint();
    return true;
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
    for (const file of Object.keys(liveState.swaps)) keepBase(file);
    liveState.onSwap = keepBase;
    let queue = Promise.resolve();                      // (one batch at a time: a swap reads the text the last one left)
    const take = async (files) => {
        const css = files.filter(f => f.endsWith('.css')), other = files.filter(f => !f.endsWith('.css'));
        if (other.length) {
            const ok = other.every(f => liveState.swaps[f]) && await swap(other).catch(err => { console.warn('[live] could not swap:', err); return false; });
            if (!ok) { reload(other.join(', ')); return; }
            console.info(`[live] ${other.join(', ')} swapped in place`);
        }
        const sheets = sheetsOf(css);
        for (const l of sheets) swapSheet(l);
        if (sheets.length) console.info(`[live] ${css.join(', ')} swapped in place`);
        // (a stylesheet this page loaded but doesn't link — one a script added: the page again)
        if (sheets.length !== css.length) reload(css.join(', '));
    };
    es.onmessage = (e) => {
        let files;
        try { files = JSON.parse(e.data); } catch { return; }
        if (files.length) queue = queue.then(() => take(files));
    };
}
