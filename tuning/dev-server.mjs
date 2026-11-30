/**
 * Minimal static dev server that mimics the production host's clean URLs
 * (so `/import` resolves to `import.html`, matching orogen.studio).
 *
 * Live reload (tuning/live-reload.mjs, docs/live-reload.md): a saved file reloads the pages that load it, a stylesheet
 * swapped in place; ?live=0 on a page turns it off there.
 *
 * Usage:  node tuning/dev-server.mjs [port]
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { relay } from './shot-relay.mjs';
import { liveReload } from './live-reload.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PORT = +(process.argv[2] || 8000);

const MIME = {
    '.html': 'text/html', '.js': 'application/javascript', '.mjs': 'application/javascript',
    '.css': 'text/css', '.json': 'application/json', '.png': 'image/png',
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
    '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.txt': 'text/plain', '.woff2': 'font/woff2',
    '.xml': 'application/xml', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm',
};

function resolveFile(urlPath) {
    let p = decodeURIComponent(new URL(urlPath, 'http://x').pathname);
    if (p === '/' || p === '') p = '/index.html';
    const candidates = [p];
    if (!path.extname(p)) { candidates.push(p + '.html', path.join(p, 'index.html')); }
    for (const c of candidates) {
        const fp = path.join(ROOT, c);
        if (fp.startsWith(ROOT) && fs.existsSync(fp) && fs.statSync(fp).isFile()) return fp;
    }
    return null;
}

const live = liveReload(ROOT, resolveFile);

// (dev only: POST /__shot?name=x.png writes the body to tuning/screenshots/ (git-ignored), so a page's own capture
// reaches the image checks)
const SHOTS = path.join(__dirname, 'screenshots');

http.createServer((req, res) => {
    if (relay(req, res)) return;
    if (live.handle(req, res)) return;
    if (req.method === 'POST' && req.url.startsWith('/__shot')) {
        const name = path.basename(new URL(req.url, 'http://x').searchParams.get('name') || 'shot.png');
        fs.mkdirSync(SHOTS, { recursive: true });
        const parts = [];
        req.on('data', (d) => parts.push(d));
        req.on('end', () => { fs.writeFileSync(path.join(SHOTS, name), Buffer.concat(parts)); res.writeHead(200); res.end(name); });
        return;
    }
    // a directory asked for without its trailing slash (/v2) → redirect to /v2/, as the production host does,
    // so the page's relative links resolve inside the directory
    const url = new URL(req.url, 'http://x'), dir = path.join(ROOT, decodeURIComponent(url.pathname));
    if (!url.pathname.endsWith('/') && dir.startsWith(ROOT) && fs.existsSync(dir) && fs.statSync(dir).isDirectory() && fs.existsSync(path.join(dir, 'index.html'))) {
        res.writeHead(301, { Location: url.pathname + '/' + url.search }); res.end(); return;
    }
    const fp = resolveFile(req.url);
    if (!fp) { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('404 Not Found'); return; }
    live.served(req, fp);
    // (no-cache: the browser asks again each load, so an edited module never runs stale in a page or its workers)
    const ext = path.extname(fp).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    if (ext === '.html') res.end(live.inject(fs.readFileSync(fp, 'utf8')));   // (the live reload's script put in)
    else fs.createReadStream(fp).pipe(res);
}).listen(PORT, () => console.log(`World Orogen dev server → http://localhost:${PORT}  (clean URLs, /import works)`));
