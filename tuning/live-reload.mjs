// Dev only: the live reload's server side (docs/live-reload.md), for tuning/dev-server.mjs. It watches the project's
// files and tells each open page, over server-sent events at /__live?page=<its path>, which of the files that page
// loaded were saved, once the saving has paused (DEBOUNCE_MS). Which files a page loaded is learned from the requests
// themselves: each names the file that asked for it (its Referer — the page, the module importing it, or the worker
// loading it), so a page's files are all those reachable from it, its workers' too. Its client is js/live-reload.js,
// put into every page served (inject).

import fs from 'node:fs';
import path from 'node:path';

const DEBOUNCE_MS = 300;
const IGNORE = /^(\.git|node_modules|builds|reports|research_notes|\.image-check|tuning[\\/](screenshots|results)|v2[\\/]out)([\\/]|$)/;

/** The live reload for the files under `root`; `resolve(urlPath)` → the file a URL serves (the server's own), or null. */
export function liveReload(root, resolve) {
    const rel = fp => path.relative(root, fp).split(path.sep).join('/');
    const asked = new Map();    // a file → the files it asked for (as the requests' Referers said)
    const clients = new Set();  // { res, page }
    let changed = new Set(), timer = null;
    // (each file's modified time as last seen, served or saved: Windows' fs.watch also reports a file merely read — its
    // last-access time updated, on when `fsutil behavior query disablelastaccess` says so — and a read is no save. The
    // world cache's code fingerprint reads every file a page loads, and so do other tools, which reloaded the pages for
    // nothing: the owner, 2026-11-30, "why the fuck is the generator constantly hot reloading for no reason?!")
    const stamp = new Map();
    const mtime = fp => { try { return fs.statSync(fp).mtimeMs; } catch { return -1; } };

    /** The file a page or a request's Referer names, relative to the root; null if it serves none. */
    const fileOf = (url) => { try { const fp = resolve(new URL(url, 'http://x').pathname); return fp ? rel(fp) : null; } catch { return null; } };

    /** Every file `page` loads: those reachable from it through the requests seen. */
    function reach(page) {
        const seen = new Set([page]), todo = [page];
        while (todo.length) for (const f of asked.get(todo.pop()) ?? []) if (!seen.has(f)) { seen.add(f); todo.push(f); }
        return seen;
    }

    function flush() {
        timer = null;
        const files = [...changed]; changed = new Set();
        for (const c of clients) {
            const mine = reach(c.page), hit = files.filter(f => mine.has(f));
            if (hit.length) c.res.write(`data: ${JSON.stringify(hit)}\n\n`);
        }
    }

    try {
        fs.watch(root, { recursive: true }, (_, name) => {
            if (!name || IGNORE.test(name)) return;
            const f = name.split(path.sep).join('/'), m = mtime(path.join(root, name));
            if (stamp.get(f) === m) return;
            stamp.set(f, m);
            changed.add(f);
            clearTimeout(timer); timer = setTimeout(flush, DEBOUNCE_MS);
        });
    } catch (err) { console.warn('[live] could not watch the files; no live reload:', err.message); }

    return {
        /** A request served: `fp` (its file) asked for by its Referer's file. */
        served(req, fp) {
            const from = req.headers.referer ? fileOf(req.headers.referer) : null, f = rel(fp);
            stamp.set(f, mtime(fp));
            if (from && from !== f) { let s = asked.get(from); if (!s) asked.set(from, s = new Set()); s.add(f); }
        },
        /** Handles /__live (the page's event stream); false if the request is not it. */
        handle(req, res) {
            const url = new URL(req.url, 'http://x');
            if (url.pathname !== '/__live') return false;
            const page = fileOf(url.searchParams.get('page') || '/');
            res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
            res.write(': live\n\n');
            const c = { res, page };
            clients.add(c);
            const ping = setInterval(() => res.write(': ping\n\n'), 25000);   // (kept open through anything that drops idle streams)
            req.on('close', () => { clients.delete(c); clearInterval(ping); });
            return true;
        },
        /** A page's HTML with the client's script put in before its </body> (or at its end). */
        inject(html) {
            const tag = '<script type="module" src="/js/live-reload.js"></script>';
            const at = html.toLowerCase().lastIndexOf('</body>');
            return at < 0 ? html + tag : html.slice(0, at) + tag + html.slice(at);
        },
    };
}
