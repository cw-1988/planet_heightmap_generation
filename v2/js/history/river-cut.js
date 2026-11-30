// The rivers the map draws as lines between the history grid's cells (population.md, "Baronies: sized by people"): the
// barony cut moves borders onto them, and the map's shader (history-glsl.js) colours each side of them from its own
// side's cells, so the border between two baronies runs on the drawn river itself, not around its cells. Owner,
// 2026-11-30: the river is the border, each bank another barony's, the border on the line the map draws.
//
// The grid's quads: the squares between four cell centres, as the shader reads them (texture coordinates, the first row
// the south: quad (x, j) has the cells x and x + 1 of the rows j and j + 1 at its corners). Each quad holds the drawn
// river's pieces through it, in the quad's own coordinates (0…1 each way), simplified to within SIMPLIFY of the line
// (about 0.4 km at 2048 cells round) and stored a byte each, so the cut and the shader read the same line: two cells are
// on two sides of a river where the link between their centres crosses the pieces an odd number of times.

const SIMPLIFY = 0.02, MAX_PIECES = 16;
// (the directions of a cell's eight links, as bits: east, west, north, north-east, north-west, south, south-east, south-west)
export const DIR = { E: 0, W: 1, N: 2, NE: 3, NW: 4, S: 5, SE: 6, SW: 7 };

/** Whether segment p0–p1 crosses q0–q1, p's parameter in [0, 1) (or [0, 1] with `pEnd`), q's in [0, 1]. */
function crosses(p0x, p0y, p1x, p1y, q0x, q0y, q1x, q1y, pEnd) {
    const rx = p1x - p0x, ry = p1y - p0y, sx = q1x - q0x, sy = q1y - q0y, den = rx * sy - ry * sx;
    if (den === 0) return false;
    const ox = q0x - p0x, oy = q0y - p0y, t = (ox * sy - oy * sx) / den, u = (ox * ry - oy * rx) / den;
    return t >= 0 && (pEnd ? t <= 1 : t < 1) && u >= 0 && u <= 1;
}
/** How many times the line a–b crosses a quad's chains (each a flat list of points x, y, …). */
function crossings(chains, ax, ay, bx, by) {
    let k = 0;
    for (const C of chains) for (let i = 0; i + 3 < C.length; i += 2) if (crosses(C[i], C[i + 1], C[i + 2], C[i + 3], ax, ay, bx, by, i + 4 >= C.length)) k++;
    return k;
}
/** Douglas–Peucker: the points of chain P (flat) kept to within tol of it. */
function simplify(P, tol) {
    const m = P.length / 2;
    if (m <= 2) return P;
    const keep = new Uint8Array(m); keep[0] = keep[m - 1] = 1;
    const stack = [0, m - 1];
    while (stack.length) {
        const j = stack.pop(), i = stack.pop(), ax = P[2 * i], ay = P[2 * i + 1], dx = P[2 * j] - ax, dy = P[2 * j + 1] - ay, L = Math.hypot(dx, dy);
        let far = -1, most = tol;
        for (let k = i + 1; k < j; k++) {
            const px = P[2 * k] - ax, py = P[2 * k + 1] - ay, d = L > 0 ? Math.abs(px * dy - py * dx) / L : Math.hypot(px, py);
            if (d > most) { most = d; far = k; }
        }
        if (far >= 0) { keep[far] = 1; stack.push(i, far, far, j); }
    }
    const out = [];
    for (let k = 0; k < m; k++) if (keep[k]) out.push(P[2 * k], P[2 * k + 1]);
    return out;
}
const byte = v => Math.max(0, Math.min(255, Math.round(v * 255)));
// (a point of a quad's chain to bytes: a point on the quad's edge stays on it, every other coordinate stays off the
// edges, and no point lands on a corner, a cell's centre, where the links' crossings would be ambiguous and the line
// would leak; neighbouring quads store the same point the same way)
const inner = v => Math.max(1, Math.min(254, Math.round(v * 255)));
function quantize(P) {
    const out = [];
    for (let i = 0; i < P.length; i += 2) {
        let x = P[i] === 0 ? 0 : P[i] === 1 ? 255 : inner(P[i]), y = P[i + 1] === 0 ? 0 : P[i + 1] === 1 ? 255 : inner(P[i + 1]);
        if ((x === 0 || x === 255) && (y === 0 || y === 255)) y = y === 0 ? 1 : 254;
        out.push(x / 255, y / 255);
    }
    return out;
}

/**
 * The drawn rivers' segments `xy` (x0, y0, x1, y1 each, on a texture 2048 px wide, y from the north: river-draw.js
 * drawnRiverLine, the meanders in) cut into the w × h grid's quads. Returns { blocked (per cell, y from the north: a bit per link, DIR,
 * set where the link crosses a river), count (per quad, texture order: its pieces, at most MAX_PIECES), first (per quad:
 * its first piece), pieces (4 bytes each: x0, y0, x1, y1 in the quad, 0…255), n (pieces) }.
 */
export function riverCut(xy, w, h) {
    const sx = w / 2048, sy = h / 1024, raw = new Map();
    const put = (qx, qj, ax, ay, bx, by) => {
        if (qj < 0 || qj > h - 2) return;
        qx = ((qx % w) + w) % w;
        const q = qj * w + qx;
        let a = raw.get(q);
        if (!a) raw.set(q, a = []);
        a.push(ax, ay, bx, by);
    };
    const ts = [];
    for (let o = 0; o + 3 < xy.length; o += 4) {
        // (in the shader's coordinates: texels, the first row the south, a cell's centre at its integer corner)
        const x0 = xy[o] * sx - 0.5, y0 = h - xy[o + 1] * sy - 0.5, x1 = xy[o + 2] * sx - 0.5, y1 = h - xy[o + 3] * sy - 0.5;
        const dx = x1 - x0, dy = y1 - y0;
        ts.length = 0; ts.push(0, 1);
        if (dx) for (let g = Math.ceil(Math.min(x0, x1)); g <= Math.floor(Math.max(x0, x1)); g++) { const t = (g - x0) / dx; if (t > 0 && t < 1) ts.push(t); }
        if (dy) for (let g = Math.ceil(Math.min(y0, y1)); g <= Math.floor(Math.max(y0, y1)); g++) { const t = (g - y0) / dy; if (t > 0 && t < 1) ts.push(t); }
        ts.sort((a, b) => a - b);
        for (let k = 0; k + 1 < ts.length; k++) {
            const ta = ts[k], tb = ts[k + 1];
            if (tb - ta < 1e-9) continue;
            const tm = 0.5 * (ta + tb), qx = Math.floor(x0 + dx * tm), qj = Math.floor(y0 + dy * tm);
            const L = (t, v0, d, q) => { const v = v0 + d * t - q; return Math.abs(v) < 1e-7 ? 0 : Math.abs(v - 1) < 1e-7 ? 1 : v; };
            put(qx, qj, L(ta, x0, dx, qx), L(ta, y0, dy, qj), L(tb, x0, dx, qx), L(tb, y0, dy, qj));
        }
    }
    // each quad's pieces joined end to end into chains, simplified, stored a byte a coordinate
    const count = new Uint8Array(w * h), first = new Int32Array(w * h), bytes = [], chainsOf = new Map();
    const same = (a, b, c, d) => Math.abs(a - c) < 1e-6 && Math.abs(b - d) < 1e-6;
    for (const [q, a] of raw) {
        const m = a.length / 4, used = new Uint8Array(m), chains = [];
        for (let s = 0; s < m; s++) {
            if (used[s]) continue;
            used[s] = 1;
            const C = [a[4 * s], a[4 * s + 1], a[4 * s + 2], a[4 * s + 3]];
            for (let grown = true; grown;) {
                grown = false;
                for (let k = 0; k < m; k++) {
                    if (used[k]) continue;
                    const o = 4 * k, n = C.length;
                    if (same(a[o], a[o + 1], C[n - 2], C[n - 1])) { C.push(a[o + 2], a[o + 3]); used[k] = grown = 1; }
                    else if (same(a[o + 2], a[o + 3], C[0], C[1])) { C.unshift(a[o], a[o + 1]); used[k] = grown = 1; }
                }
            }
            chains.push(quantize(simplify(C, SIMPLIFY)));
        }
        first[q] = bytes.length / 4;
        const kept = [];
        for (const C of chains) {
            if (count[q] + C.length / 2 - 1 > MAX_PIECES) break;
            for (let i = 0; i + 3 < C.length; i += 2) { bytes.push(byte(C[i]), byte(C[i + 1]), byte(C[i + 2]), byte(C[i + 3])); count[q]++; }
            kept.push(C);
        }
        chainsOf.set(q, kept);
    }
    // the cut's links: two cells on the two sides of a river where the line between their centres crosses a quad's
    // chains an odd number of times (a link along a quad's edge is two quads': either says)
    const blocked = new Uint8Array(w * h), cell = (x, j) => (h - 1 - j) * w + ((x % w) + w) % w;
    const mark = (c, dc, d, dd) => { blocked[c] |= 1 << dc; blocked[d] |= 1 << dd; };
    for (const [q, chains] of chainsOf) {
        const j = (q / w) | 0, x = q - j * w, A = cell(x, j), B = cell(x + 1, j), C = cell(x, j + 1), D = cell(x + 1, j + 1);
        // (A the south-west corner, B south-east, C north-west, D north-east)
        if (crossings(chains, 0, 0, 1, 0) & 1) mark(A, DIR.E, B, DIR.W);
        if (crossings(chains, 0, 1, 1, 1) & 1) mark(C, DIR.E, D, DIR.W);
        if (crossings(chains, 0, 0, 0, 1) & 1) mark(A, DIR.N, C, DIR.S);
        if (crossings(chains, 1, 0, 1, 1) & 1) mark(B, DIR.N, D, DIR.S);
        if (crossings(chains, 0, 0, 1, 1) & 1) mark(A, DIR.NE, D, DIR.SW);
        if (crossings(chains, 1, 0, 0, 1) & 1) mark(B, DIR.NW, C, DIR.SE);
    }
    return { blocked, count, first, pieces: Uint8Array.from(bytes), n: bytes.length / 4 };
}

/** The direction (DIR) of the link from cell c to its neighbour d on a grid w wide. */
export function dirOf(c, d, w) {
    const yc = (c / w) | 0, yd = (d / w) | 0, xc = c - yc * w;
    let dx = d - yd * w - xc;
    if (dx > 1) dx -= w; else if (dx < -1) dx += w;
    if (yd === yc) return dx > 0 ? DIR.E : DIR.W;
    if (yd < yc) return dx === 0 ? DIR.N : dx > 0 ? DIR.NE : DIR.NW;
    return dx === 0 ? DIR.S : dx > 0 ? DIR.SE : DIR.SW;
}
