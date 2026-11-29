// The history's peoples' names (cultures/README.md, "Seeing cultures"): each people's name written across its land as an
// atlas letters a country, laid by the States overlay's own layout (states-overlay.js nameLayout: along the land's spine,
// letter-spaced to fill it, every letter on the people's own land, clear of the names laid before it) and sized in km, so
// they turn and zoom with the land. An SVG over the canvas, as the vassal arrows are (history-arrows.js), each letter
// placed again only when the view, the month or the look changes (owner, 2026-11-29: "write within the main culture
// border").

import { P } from '../view/projections.js';

const NS = 'http://www.w3.org/2000/svg', D = Math.PI / 180, KM_DEG = Math.PI * 6371 / 180;
const MIN_PX = 7;          // (a name whose letters are smaller than this on the screen is not drawn: none can be read)
const HORIZON = 0.12;      // (on the globe, a name is hidden this far in from the horizon, where its letters squash)
const wrap = (l) => ((l + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
const unit = (lat, lon) => { const cl = Math.cos(lat * D); return [cl * Math.cos(lon * D), Math.sin(lat * D), -cl * Math.sin(lon * D)]; };

/** The names' layer, placed after `after`: show(names, fv) each frame, names null when none are drawn, else
 *  { v, alpha, list: [{ fs (km), glyphs: [{ ch, u, v, cl, ang }] }] } (states-overlay.js nameLayout's out). */
export function historyNames(after) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'history-names'); svg.setAttribute('aria-hidden', 'true');
    after.after(svg);
    let drawn = '', size = '';

    const screen = (fv, lat, lon) => {
        if (fv.kind === 'globe') {
            const p = unit(lat, lon), c = fv.cam, n = Math.hypot(c[0], c[1], c[2]);
            if ((p[0] * c[0] + p[1] * c[1] + p[2] * c[2]) / n < 1 / fv.d + HORIZON) return null;
            return fv.toScreen(p);
        }
        const q = P[fv.id].fwd(wrap(lon * D - fv.centre), lat * D, fv.opts);
        if (!q) return null;
        let X = q[0];
        if (fv.xRange) { const pw = fv.xRange[1] - fv.xRange[0]; while (X < fv.xRange[0]) X += pw; while (X > fv.xRange[1]) X -= pw; }
        return fv.toClient(X, q[1]);
    };
    const keyOf = (fv) => fv.kind === 'map' ? String(fv.key)
        : [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]].map(p => fv.toScreen(p).map(v => v.toFixed(1)).join(',')).join(';');

    function draw(N, fv) {
        const jump = 0.3 * (fv.clip ? fv.clip[2] - fv.clip[0] : innerWidth);
        let html = '';
        for (const nm of N.list) {
            // (each letter's middle on the screen, and a point half an em along its line: its turn and its size there)
            const out = [];
            let ok = true, prev = null;
            for (const g of nm.glyphs) {
                const lat = 90 - g.v * 180, lon = g.u * 360 - 180, h = nm.fs / 2;
                const a = screen(fv, lat, lon), b = screen(fv, lat - Math.sin(g.ang) * h / KM_DEG, lon + Math.cos(g.ang) * h / (KM_DEG * g.cl));
                if (!a || !b || (prev && Math.hypot(a[0] - prev[0], a[1] - prev[1]) > jump)) { ok = false; break; }
                const dx = b[0] - a[0], dy = b[1] - a[1], px = 2 * Math.hypot(dx, dy);
                if (px < MIN_PX) { ok = false; break; }
                out.push(`<text transform="translate(${a[0].toFixed(1)} ${a[1].toFixed(1)}) rotate(${(Math.atan2(dy, dx) / D).toFixed(1)})" font-size="${px.toFixed(1)}">${g.ch === '&' ? '&amp;' : g.ch === '<' ? '&lt;' : g.ch}</text>`);
                prev = a;
            }
            if (ok) html += out.join('');
        }
        svg.innerHTML = html;
    }

    return {
        show(N, fv) {
            if (!N || !N.list.length) { if (drawn) { svg.textContent = ''; drawn = ''; } return; }
            const sz = `${innerWidth}x${innerHeight}`;
            if (sz !== size) { size = sz; svg.setAttribute('width', String(innerWidth)); svg.setAttribute('height', String(innerHeight)); }
            svg.style.opacity = String(N.alpha);
            const k = `${N.v}|${keyOf(fv)}`;
            if (k === drawn) return;
            drawn = k;
            draw(N, fv);
        },
    };
}
