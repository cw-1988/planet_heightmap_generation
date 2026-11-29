// The History's peoples' names' letters, for the ground's shader (history-glsl.js): each letter the names use drawn
// once on a canvas in the names' own font, EM px to the em, in a CELL px cell of a SIDE px atlas (CELL / SIDE of them
// a row), kept as its signed distance to the letter's edge (SPREAD px each way, 0.5 the edge, more inside), so the
// shader draws it crisp at any zoom and its halo as a wider edge. A letter is added the first time a name uses it.

const token = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export const CELL = 64, EM = 44, SPREAD = 8, SIDE = 1024, PER_ROW = SIDE / CELL;

/** The atlas: slot(ch) its cell (added if new; −1 when the atlas is full), data its RGBA bytes (R the distance), dirty
 *  once a letter was added since it was last sent; widths(chars, style) each letter's width in ems. */
export function namesAtlas(style) {
    const data = new Uint8Array(4 * SIDE * SIDE), slots = new Map(), cv = document.createElement('canvas');
    cv.width = cv.height = CELL;
    const x = cv.getContext('2d', { willReadFrequently: true });
    const emKept = new Map();
    let dirty = false, stale = false;
    const font = (px) => `${style} ${px}px ${token('--font-text')}`;
    try { document.fonts?.load(font(20)); } catch { /* (no fonts API: the fallback face) */ }
    // (a letter's distance to its edge: the canvas's cover, then the nearest pixel of the other side by two sweeps
    // (dead reckoning), the edge's own pixels by how much they cover)
    const draw = (ch, k) => {
        if (document.fonts?.status === 'loading') stale = true;
        x.clearRect(0, 0, CELL, CELL);
        x.font = font(EM); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText(ch, CELL / 2, CELL / 2);
        const img = x.getImageData(0, 0, CELL, CELL).data, N = CELL * CELL, cov = new Float32Array(N);
        for (let i = 0; i < N; i++) cov[i] = img[4 * i + 3] / 255;
        const near = (inside) => {
            const px = new Float32Array(N).fill(1e6), py = new Float32Array(N).fill(1e6), dd = new Float32Array(N).fill(1e12);
            for (let i = 0; i < N; i++) if ((cov[i] >= 0.5) !== inside) { px[i] = i % CELL; py[i] = (i / CELL) | 0; dd[i] = 0; }
            const look = (i, j) => {
                const X = i % CELL, Y = (i / CELL) | 0, ex = X - px[j], ey = Y - py[j], d = ex * ex + ey * ey;
                if (d < dd[i]) { dd[i] = d; px[i] = px[j]; py[i] = py[j]; }
            };
            for (let Y = 0; Y < CELL; Y++) for (let X = 0; X < CELL; X++) {
                const i = Y * CELL + X;
                if (X > 0) look(i, i - 1);
                if (Y > 0) { look(i, i - CELL); if (X > 0) look(i, i - CELL - 1); if (X < CELL - 1) look(i, i - CELL + 1); }
            }
            for (let Y = CELL - 1; Y >= 0; Y--) for (let X = CELL - 1; X >= 0; X--) {
                const i = Y * CELL + X;
                if (X < CELL - 1) look(i, i + 1);
                if (Y < CELL - 1) { look(i, i + CELL); if (X < CELL - 1) look(i, i + CELL + 1); if (X > 0) look(i, i + CELL - 1); }
            }
            return dd;
        };
        const toOut = near(true), toIn = near(false);
        const cx = (k % PER_ROW) * CELL, cy = Math.floor(k / PER_ROW) * CELL;
        for (let i = 0; i < N; i++) {
            const c = cov[i];
            // (in px, + outside the letter)
            const d = c > 0 && c < 1 ? 0.5 - c : c >= 0.5 ? 0.5 - Math.sqrt(toOut[i]) : Math.sqrt(toIn[i]) - 0.5;
            const v = Math.round(255 * Math.min(1, Math.max(0, 0.5 - d / (2 * SPREAD))));
            const o = 4 * ((cy + ((i / CELL) | 0)) * SIDE + cx + i % CELL);
            data[o] = data[o + 1] = data[o + 2] = v; data[o + 3] = 255;
        }
    };
    return {
        data,
        get dirty() { return dirty; },
        /** Some letters drawn before the fonts had loaded, in the fallback face. */
        get stale() { return stale; },
        sent() { dirty = false; },
        slot(ch) {
            let k = slots.get(ch);
            if (k !== undefined) return k;
            if (slots.size >= PER_ROW * PER_ROW) return -1;
            k = slots.size; slots.set(ch, k); draw(ch, k); dirty = true;
            return k;
        },
        /** Each letter's width in ems, measured once the page's fonts have loaded (till then, again each time). */
        widths(chars) {
            const out = {};
            x.font = font(100);
            const ready = document.fonts?.status !== 'loading';
            for (const ch of chars) {
                let e = emKept.get(ch);
                if (e === undefined) { e = x.measureText(ch).width / 100; if (ready) emKept.set(ch, e); }
                out[ch] = e;
            }
            return out;
        },
        /** Drawn again from the start (the fonts having loaded after the first letters were drawn). */
        redraw() { stale = false; for (const [ch, k] of slots) draw(ch, k); emKept.clear(); dirty = true; },
    };
}
