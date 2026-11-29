// The history's vassal arrows (playback.md, "The overlay"): a thin line from each vassal realm's middle to its liege's,
// along the great circle between them, an arrowhead at the liege's end. An SVG over the canvas, as the names are
// (v2/js/evolution/states-overlay.js), drawn again only when the view, the month or the look changes.

import { P } from '../view/projections.js';

const NS = 'http://www.w3.org/2000/svg', D = Math.PI / 180;
const STEPS = 24;          // (points along each arrow's great circle)
const END = 0.9;           // (each arrow stops this share of the way to the liege's middle, so the head points at it)
const HEAD_PX = 8;         // (the arrowhead's length)
const wrap = (l) => ((l + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;

/** The arrows' layer, placed after `after`: show(arrows, fv) each frame, arrows null when none are drawn, else
 *  { v, a: Float32Array of 6 per arrow (the vassal's middle, the liege's, unit vectors) }. */
export function historyArrows(after) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'history-arrows'); svg.setAttribute('aria-hidden', 'true');
    after.after(svg);
    const halo = document.createElementNS(NS, 'path'), line = document.createElementNS(NS, 'path'), heads = document.createElementNS(NS, 'path');
    halo.setAttribute('class', 'ha-halo'); line.setAttribute('class', 'ha-line'); heads.setAttribute('class', 'ha-head');
    svg.append(halo, line, heads);
    let drawn = '', size = '';

    /** A point of the sphere (a unit vector in the globe's frame) on the screen, or null out of sight. */
    const screen = (fv, p) => {
        if (fv.kind === 'globe') {
            const c = fv.cam, n = Math.hypot(c[0], c[1], c[2]);
            if ((p[0] * c[0] + p[1] * c[1] + p[2] * c[2]) / n < 1 / fv.d) return null;
            return fv.toScreen(p);
        }
        // (the globe's frame: longitude 0 faces +x, 90°E faces −z, north is +y; globe-view.js frameView)
        const lat = Math.asin(Math.max(-1, Math.min(1, p[1]))), lon = Math.atan2(-p[2], p[0]);
        const q = P[fv.id].fwd(wrap(lon - fv.centre), lat, fv.opts);
        if (!q) return null;
        let X = q[0];
        if (fv.xRange) { const pw = fv.xRange[1] - fv.xRange[0]; while (X < fv.xRange[0]) X += pw; while (X > fv.xRange[1]) X -= pw; }
        return fv.toClient(X, q[1]);
    };
    const keyOf = (fv) => fv.kind === 'map' ? String(fv.key)
        : [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]].map(p => fv.toScreen(p).map(v => v.toFixed(1)).join(',')).join(';');

    function draw(A, fv) {
        const a = A.a, jump = 0.3 * (fv.clip ? fv.clip[2] - fv.clip[0] : innerWidth);
        let dl = '', dh = '';
        const p = [0, 0, 0];
        for (let i = 0; i < a.length; i += 6) {
            const ax = a[i], ay = a[i + 1], az = a[i + 2], bx = a[i + 3], by = a[i + 4], bz = a[i + 5];
            const w = Math.acos(Math.max(-1, Math.min(1, ax * bx + ay * by + az * bz)));
            if (w < 1e-4) continue;
            const sw = Math.sin(w);
            let prev = null, run = '', last = null, before = null;
            for (let s = 0; s <= STEPS; s++) {
                const t = END * s / STEPS, f0 = Math.sin((1 - t) * w) / sw, f1 = Math.sin(t * w) / sw;
                p[0] = f0 * ax + f1 * bx; p[1] = f0 * ay + f1 * by; p[2] = f0 * az + f1 * bz;
                const q = screen(fv, p);
                // (broken where it passes out of sight, or where a map's edge parts it)
                if (!q || (prev && Math.hypot(q[0] - prev[0], q[1] - prev[1]) > jump)) { prev = q; before = null; last = null; if (q) run += `M${q[0].toFixed(1)} ${q[1].toFixed(1)}`; continue; }
                run += `${prev ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
                before = last; last = q; prev = q;
            }
            dl += run;
            // (the head, where the arrow's end is in sight: two barbs back from its tip along its last step)
            if (last && before) {
                let ux = last[0] - before[0], uy = last[1] - before[1];
                const n = Math.hypot(ux, uy);
                if (n > 0.01) {
                    ux /= n; uy /= n;
                    const bx0 = last[0] - ux * HEAD_PX, by0 = last[1] - uy * HEAD_PX, wx = -uy * HEAD_PX * 0.5, wy = ux * HEAD_PX * 0.5;
                    dh += `M${last[0].toFixed(1)} ${last[1].toFixed(1)}L${(bx0 + wx).toFixed(1)} ${(by0 + wy).toFixed(1)}L${(bx0 - wx).toFixed(1)} ${(by0 - wy).toFixed(1)}Z`;
                }
            }
        }
        halo.setAttribute('d', dl); line.setAttribute('d', dl); heads.setAttribute('d', dh);
    }

    return {
        show(A, fv) {
            if (!A || !A.a.length) { if (drawn) { halo.removeAttribute('d'); line.removeAttribute('d'); heads.removeAttribute('d'); drawn = ''; } return; }
            const sz = `${innerWidth}x${innerHeight}`;
            if (sz !== size) { size = sz; svg.setAttribute('width', String(innerWidth)); svg.setAttribute('height', String(innerHeight)); }
            svg.style.opacity = String(A.alpha ?? 1);
            const k = `${A.v}|${keyOf(fv)}`;
            if (k === drawn) return;
            drawn = k;
            draw(A, fv);
        },
    };
}
