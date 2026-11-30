// The history grid's cells sliced by the rivers the map draws (population.md, "Baronies: sized by people"): where a
// drawn river runs through a cell, the river's line cuts the cell's square into pieces, its semi-cells, and each piece is
// a place of its own, held by its own barony. The barony cut (baronies.js) grows the baronies over the pieces with no
// way across a river, so a border near a river runs on the line itself, meanders in; the map's shader
// (history-glsl.js) colours each piece by its own barony, so the colour changes exactly on the drawn line. Owner,
// 2026-11-30: "use the cell approach, slice it with the river lines".
//
// A cell's square in its own coordinates: u east, v north, each 0…1 (the shader's texture coordinates, the first row
// the south). The river's line through it is kept as up to MAX_SEGS straight pieces, a byte a coordinate, a point on
// the square's edge exactly on it, so a line leaving one cell enters the next at the same point. Its pieces (faces)
// are found on SIDE × SIDE sample points: two samples side by side are in one face where the line between them crosses
// none of the river's pieces. Face 0 is the largest, the cell itself in the grid's numbering; the others are nodes
// numbered on past the cells.

export const SIDE = 16, MAX_SEGS = 24, MAX_FACES = 15, LABEL_TEXELS = SIDE * SIDE / 8;
const SIMPLIFY = [0.02, 0.05, 0.1, 0.2];
const BOX = 1e-3;   // (in bytes: far wider than meet()'s rounding, far narrower than a sample's spacing, so the boxes skip only what can't meet)
// (the eight links of a cell, in baronies.js around()'s order: east, west, north, north-east, north-west, south,
// south-east, south-west; du east, dv north)
const DU = [1, -1, 0, 1, -1, 0, 1, -1], DV = [0, 0, 1, 1, 1, -1, -1, -1];

/** Whether segments a–b and c–d meet (ends included). */
function meet(ax, ay, bx, by, cx, cy, dx, dy) {
    const rx = bx - ax, ry = by - ay, sx = dx - cx, sy = dy - cy, den = rx * sy - ry * sx;
    if (den === 0) return false;
    const ox = cx - ax, oy = cy - ay, t = (ox * sy - oy * sx) / den, u = (ox * ry - oy * rx) / den;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1;
}
/** Douglas–Peucker: the points of chain P (flat x, y, …) kept to within tol of it, its ends always. */
function simplify(P, tol) {
    const m = P.length / 2;
    if (m <= 2) return P;
    const keep = new Uint8Array(m), stack = [0, m - 1];
    keep[0] = keep[m - 1] = 1;
    while (stack.length) {
        const j = stack.pop(), i = stack.pop(), ax = P[2 * i], ay = P[2 * i + 1], dx = P[2 * j] - ax, dy = P[2 * j + 1] - ay, len = Math.hypot(dx, dy);
        let far = -1, most = tol;
        for (let k = i + 1; k < j; k++) {
            const px = P[2 * k] - ax, py = P[2 * k + 1] - ay, d = len > 0 ? Math.abs(px * dy - py * dx) / len : Math.hypot(px, py);
            if (d > most) { most = d; far = k; }
        }
        if (far >= 0) { keep[far] = 1; stack.push(i, far, far, j); }
    }
    const out = [];
    for (let k = 0; k < m; k++) if (keep[k]) out.push(P[2 * k], P[2 * k + 1]);
    return out;
}
// (a coordinate to its byte: on the square's edge exactly 0 or 255, inside 1…254)
const byte = v => (v <= 0 ? 0 : v >= 1 ? 255 : Math.max(1, Math.min(254, Math.round(v * 255))));

/**
 * The w × h grid's cells (y from the north) sliced by the drawn rivers' segments `xy` (x0, y0, x1, y1 each, on a
 * texture 2048 px wide, y from the north: river-draw.js drawnRiverLine). Returns the structure baronies.js grows over
 * and history-layer.js packs for the shader: { w, h, n (cells), nodes (cells + extra faces), nCut, cut (per cell: its
 * record, −1 uncut), cellOf, segN, segs (MAX_SEGS × 4 bytes a record), label (SIDE² a record: each sample's face),
 * faces, extBase (a record's face 1 as a node), extCell, extFace (per extra node), share (per node: its part of its
 * cell) }. Every array is typed, so it goes to the worker as it is.
 */
export function semiCells(xy, w, h) {
    const n = w * h, sx = w / 2048, sy = h / 1024, raw = new Map(), ts = [];
    for (let o = 0; o + 3 < xy.length; o += 4) {
        // (in grid units, v north: the cell (X, J) spans X…X+1 east and J…J+1 north, J counted from the south)
        const x0 = xy[o] * sx, y0 = h - xy[o + 1] * sy, x1 = xy[o + 2] * sx, y1 = h - xy[o + 3] * sy, dx = x1 - x0, dy = y1 - y0;
        if (Math.abs(dx) > w / 2) continue;
        ts.length = 0; ts.push(0, 1);
        if (dx) for (let g = Math.ceil(Math.min(x0, x1)); g <= Math.floor(Math.max(x0, x1)); g++) { const t = (g - x0) / dx; if (t > 0 && t < 1) ts.push(t); }
        if (dy) for (let g = Math.ceil(Math.min(y0, y1)); g <= Math.floor(Math.max(y0, y1)); g++) { const t = (g - y0) / dy; if (t > 0 && t < 1) ts.push(t); }
        ts.sort((a, b) => a - b);
        for (let k = 0; k + 1 < ts.length; k++) {
            const ta = ts[k], tb = ts[k + 1];
            if (tb - ta < 1e-9) continue;
            const tm = 0.5 * (ta + tb), X = Math.floor(x0 + dx * tm), J = Math.floor(y0 + dy * tm);
            if (J < 0 || J >= h) continue;
            const loc = (t, v0, d, q) => { const v = v0 + d * t - q; return v < 1e-7 ? 0 : v > 1 - 1e-7 ? 1 : v; };
            const c = (h - 1 - J) * w + ((X % w) + w) % w;
            let a = raw.get(c);
            if (!a) raw.set(c, a = []);
            a.push(loc(ta, x0, dx, X), loc(ta, y0, dy, J), loc(tb, x0, dx, X), loc(tb, y0, dy, J));
        }
    }
    // each cell's pieces joined end to end into chains, simplified (more where they would be too many), to bytes
    const recs = [];
    const same = (a, b, c, d) => Math.abs(a - c) < 1e-6 && Math.abs(b - d) < 1e-6;
    for (const [c, a] of raw) {
        const m = a.length / 4, used = new Uint8Array(m), chains = [];
        for (let s = 0; s < m; s++) {
            if (used[s]) continue;
            used[s] = 1;
            const C = [a[4 * s], a[4 * s + 1], a[4 * s + 2], a[4 * s + 3]];
            for (let grown = true; grown;) {
                grown = false;
                for (let k = 0; k < m; k++) {
                    if (used[k]) continue;
                    const q = 4 * k, e = C.length;
                    if (same(a[q], a[q + 1], C[e - 2], C[e - 1])) { C.push(a[q + 2], a[q + 3]); used[k] = 1; grown = true; }
                    else if (same(a[q + 2], a[q + 3], C[0], C[1])) { C.unshift(a[q], a[q + 1]); used[k] = 1; grown = true; }
                }
            }
            chains.push(C);
        }
        let segs;
        for (const tol of SIMPLIFY) {
            segs = [];
            for (const C of chains) {
                const P = simplify(C, tol);
                for (let i = 0; i + 3 < P.length; i += 2) {
                    const s = [byte(P[i]), byte(P[i + 1]), byte(P[i + 2]), byte(P[i + 3])];
                    if (s[0] !== s[2] || s[1] !== s[3]) segs.push(s);
                }
            }
            if (segs.length <= MAX_SEGS) break;
        }
        if (segs.length > MAX_SEGS) segs.length = MAX_SEGS;
        if (segs.length) recs.push({ c, segs });
    }
    // each record's faces, on the sample points
    const nR = recs.length, segN = new Uint8Array(nR), segs = new Uint8Array(nR * MAX_SEGS * 4), label = new Uint8Array(nR * SIDE * SIDE);
    const up = new Int32Array(SIDE * SIDE), size = new Int32Array(SIDE * SIDE), id = new Int32Array(SIDE * SIDE);
    const root = k => { while (up[k] !== k) k = up[k] = up[up[k]]; return k; };
    const kept = [];
    for (const R of recs) {
        // (a piece whose box, in bytes, misses the test line's by more than BOX can't meet it: skipped, same answers)
        const S = R.segs, clear = (ax, ay, bx, by) => {
            const x0 = Math.min(ax, bx) * 255 - BOX, x1 = Math.max(ax, bx) * 255 + BOX, y0 = Math.min(ay, by) * 255 - BOX, y1 = Math.max(ay, by) * 255 + BOX;
            for (const s of S) {
                if ((s[0] < x0 && s[2] < x0) || (s[0] > x1 && s[2] > x1) || (s[1] < y0 && s[3] < y0) || (s[1] > y1 && s[3] > y1)) continue;
                if (meet(ax, ay, bx, by, s[0] / 255, s[1] / 255, s[2] / 255, s[3] / 255)) return false;
            }
            return true;
        };
        for (let k = 0; k < SIDE * SIDE; k++) up[k] = k;
        for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
            const u = (i + 0.5) / SIDE, v = (j + 0.5) / SIDE, k = j * SIDE + i;
            if (i + 1 < SIDE && clear(u, v, u + 1 / SIDE, v)) up[root(k)] = root(k + 1);
            if (j + 1 < SIDE && clear(u, v, u, v + 1 / SIDE)) up[root(k)] = root(k + SIDE);
        }
        size.fill(0);
        for (let k = 0; k < SIDE * SIDE; k++) size[root(k)]++;
        const roots = [];
        for (let k = 0; k < SIDE * SIDE; k++) if (up[k] === k) roots.push(k);
        if (roots.length < 2) continue;
        roots.sort((a, b) => size[b] - size[a] || a - b);
        id.fill(0);
        roots.forEach((k, f) => { id[k] = f < MAX_FACES ? f : 0; });
        const r = kept.length, L = new Uint8Array(SIDE * SIDE);
        for (let k = 0; k < SIDE * SIDE; k++) L[k] = id[root(k)];
        label.set(L, r * SIDE * SIDE);
        segN[r] = S.length;
        S.forEach((s, k) => segs.set(s, (r * MAX_SEGS + k) * 4));
        kept.push({ c: R.c, faces: Math.min(MAX_FACES, roots.length), L });
    }
    const nCut = kept.length, cut = new Int32Array(n).fill(-1), cellOf = new Int32Array(nCut), faces = new Uint8Array(nCut), extBase = new Int32Array(nCut);
    let nodes = n;
    kept.forEach((K, r) => { cut[K.c] = r; cellOf[r] = K.c; faces[r] = K.faces; extBase[r] = nodes; nodes += K.faces - 1; });
    const extCell = new Int32Array(nodes - n), extFace = new Uint8Array(nodes - n), share = new Float32Array(nodes).fill(1);
    kept.forEach((K, r) => {
        const cnt = new Int32Array(K.faces);
        for (let k = 0; k < SIDE * SIDE; k++) cnt[K.L[k]]++;
        share[K.c] = cnt[0] / (SIDE * SIDE);
        for (let f = 1; f < K.faces; f++) { const v = extBase[r] + f - 1; extCell[v - n] = K.c; extFace[v - n] = f; share[v] = cnt[f] / (SIDE * SIDE); }
    });
    return { w, h, n, nodes, nCut, cut, cellOf, segN: segN.slice(0, nCut), segs: segs.slice(0, nCut * MAX_SEGS * 4), label: label.slice(0, nCut * SIDE * SIDE), faces, extBase, extCell, extFace, share };
}

/** The cell a node lies in. */
export const cellOfNode = (S, k) => (k < S.n ? k : S.extCell[k - S.n]);
/** The node of face f of cell c. */
const nodeOf = (S, c, f) => (f === 0 ? c : S.extBase[S.cut[c]] + f - 1);
/** The face of cell c at sample (i, j). */
const labelAt = (S, c, i, j) => { const r = S.cut[c]; return r < 0 ? 0 : S.label[r * SIDE * SIDE + j * SIDE + i]; };
/** The node of cell c at its corner (cu, cv: 0 west or south, 1 east or north): the face of its sample there. */
export const nodeAtCorner = (S, c, cu, cv) => nodeOf(S, c, labelAt(S, c, cu ? SIDE - 1 : 0, cv ? SIDE - 1 : 0));
/** Whether the line a–b (in cell c's own coordinates) crosses none of the river's pieces in c. */
function clearIn(S, c, ax, ay, bx, by) {
    const r = S.cut[c];
    if (r < 0) return true;
    const x0 = Math.min(ax, bx) * 255 - BOX, x1 = Math.max(ax, bx) * 255 + BOX, y0 = Math.min(ay, by) * 255 - BOX, y1 = Math.max(ay, by) * 255 + BOX, g = S.segs;
    for (let k = 0, o = r * MAX_SEGS * 4; k < S.segN[r]; k++, o += 4) {
        const p0 = g[o], q0 = g[o + 1], p1 = g[o + 2], q1 = g[o + 3];
        if ((p0 < x0 && p1 < x0) || (p0 > x1 && p1 > x1) || (q0 < y0 && q1 < y0) || (q0 > y1 && q1 > y1)) continue;
        if (meet(ax, ay, bx, by, S.segs[o] / 255, S.segs[o + 1] / 255, S.segs[o + 2] / 255, S.segs[o + 3] / 255)) return false;
    }
    return true;
}

/**
 * The nodes next to node k over its cell's eight links, rivers between them walls: calls f(v, dir, d) for each, v the
 * node, dir the link (around()'s order), d its cell. Across a link two faces touch where a sample of each, side by side
 * over the cells' shared edge (or corner, by way of either cell beside it), see each other with no river between.
 */
export function eachLink(S, k, f) {
    const T = S.links;
    if (T) {
        const i = T.ix[k];
        if (i >= 0) { const n = S.n, to = T.to, dir = T.dir; for (let j = T.off[i], e = T.off[i + 1]; j < e; j++) { const v = to[j]; f(v, dir[j], v < n ? v : S.extCell[v - n]); } return; }
    }
    linksOf(S, k, f);
}
/**
 * eachLink's answers worked out once, for every node in a cut cell or beside one (the rest need no river tests), and
 * eachAcross's pairs, so the cut's many asks read a table (2026-11-30: worked out at every ask, they were most of the cut's time). Same
 * nodes, same order. Sets S.links; dropLinks(S) frees it.
 */
export function keepLinks(S) {
    const { w, h, n, nodes } = S, ix = new Int32Array(nodes).fill(-1);
    const near = new Uint8Array(n);
    for (let r = 0; r < S.nCut; r++) {
        const c = S.cellOf[r], y = (c / w) | 0, x = c - y * w;
        for (let dy = -1; dy <= 1; dy++) { const yy = y + dy; if (yy < 0 || yy >= h) continue; for (let dx = -1; dx <= 1; dx++) near[yy * w + ((x + dx) % w + w) % w] = 1; }
    }
    let m = 0;
    for (let k = 0; k < nodes; k++) if (k >= n || near[k]) ix[k] = m++;
    const off = new Int32Array(m + 1);
    let to = new Int32Array(Math.max(1024, 6 * m)), dir = new Uint8Array(to.length), e = 0;
    const add = (v, d) => {
        if (e === to.length) { const T = new Int32Array(2 * e); T.set(to); to = T; const D = new Uint8Array(2 * e); D.set(dir); dir = D; }
        to[e] = v; dir[e++] = d;
    };
    for (let k = 0, i = 0; k < nodes; k++) if (ix[k] >= 0) { linksOf(S, k, add); off[++i] = e; }
    const across = [];
    acrossOf(S, (a, b) => { across.push(a, b); });
    S.links = { ix, off, to: to.slice(0, e), dir: dir.slice(0, e), across: Int32Array.from(across) };
}
/** Frees keepLinks' table. */
export function dropLinks(S) { S.links = null; }
function linksOf(S, k, f) {
    const { w, h, n } = S, c = k < n ? k : S.extCell[k - n], fc = k < n ? 0 : S.extFace[k - n];
    const y = (c / w) | 0, x = c - y * w, at = (dx, dv) => { const yy = y - dv; return yy < 0 || yy >= h ? -1 : yy * w + ((x + dx) % w + w) % w; };
    const ps = (i) => (i + 0.5) / SIDE, E = SIDE - 1;
    for (let dir = 0; dir < 8; dir++) {
        const du = DU[dir], dv = DV[dir], d = at(du, dv);
        if (d < 0) continue;
        if (S.cut[c] < 0 && S.cut[d] < 0) { f(d, dir, d); continue; }
        let seen = 0;
        const link = (la, lb) => { if (la === fc && !(seen >> lb & 1)) { seen |= 1 << lb; f(nodeOf(S, d, lb), dir, d); } };
        // (a line from a sample of c to one of d through cells: each piece tested in its own cell's coordinates)
        const pass = (cell, ox, oy, ax, ay, bx, by) => clearIn(S, cell, ax - ox, ay - oy, bx - ox, by - oy);
        if (du === 0 || dv === 0) {
            for (let s = 0; s < SIDE; s++) {
                const ia = du > 0 ? E : du < 0 ? 0 : s, ja = dv > 0 ? E : dv < 0 ? 0 : s, ib = du > 0 ? 0 : du < 0 ? E : s, jb = dv > 0 ? 0 : dv < 0 ? E : s;
                const ax = ps(ia), ay = ps(ja), bx = ps(ib) + du, by = ps(jb) + dv;
                if (pass(c, 0, 0, ax, ay, bx, by) && pass(d, du, dv, ax, ay, bx, by)) link(labelAt(S, c, ia, ja), labelAt(S, d, ib, jb));
            }
        } else {
            const ia = du > 0 ? E : 0, ja = dv > 0 ? E : 0, ib = du > 0 ? 0 : E, jb = dv > 0 ? 0 : E;
            const ax = ps(ia), ay = ps(ja), bx = ps(ib) + du, by = ps(jb) + dv, e = at(du, 0), m = at(0, dv);
            // (by way of e, beside c east or west: its sample (ib, ja); or of m, north or south: its sample (ia, jb))
            const ex = ps(ib) + du, ey = ps(ja), mx = ps(ia), my = ps(jb) + dv;
            const viaE = pass(c, 0, 0, ax, ay, ex, ey) && pass(e, du, 0, ax, ay, ex, ey) && pass(e, du, 0, ex, ey, bx, by) && pass(d, du, dv, ex, ey, bx, by);
            const viaM = m >= 0 && pass(c, 0, 0, ax, ay, mx, my) && pass(m, 0, dv, ax, ay, mx, my) && pass(m, 0, dv, mx, my, bx, by) && pass(d, du, dv, mx, my, bx, by);
            if (viaE || viaM) link(labelAt(S, c, ia, ja), labelAt(S, d, ib, jb));
        }
    }
}

/**
 * The pairs of faces across a river from each other: two faces of one cut cell whose samples touch side by side (the
 * river's line between them). Calls f(a, b) once a pair, a and b nodes.
 */
export function eachAcross(S, f) {
    const T = S.links;
    if (T) { const a = T.across; for (let i = 0; i < a.length; i += 2) f(a[i], a[i + 1]); return; }
    acrossOf(S, f);
}
function acrossOf(S, f) {
    const seen = new Uint8Array(MAX_FACES * MAX_FACES);
    for (let r = 0; r < S.nCut; r++) {
        if (S.faces[r] < 2) continue;
        const c = S.cellOf[r], o = r * SIDE * SIDE;
        seen.fill(0);
        for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
            const a = S.label[o + j * SIDE + i];
            for (let t = 0; t < 2; t++) {
                const ii = i + 1 - t, jj = j + t;
                if (ii >= SIDE || jj >= SIDE) continue;
                const b = S.label[o + jj * SIDE + ii], key = Math.min(a, b) * MAX_FACES + Math.max(a, b);
                if (b === a || seen[key]) continue;
                seen[key] = 1;
                f(nodeOf(S, c, a), nodeOf(S, c, b));
            }
        }
    }
}

/**
 * The shader's grid (history-glsl.js): RGBA bytes, w wide. Rows 0…h−1 (the first the south): RGB the barony + 1 of the
 * cell's face 0, A its faces (1: uncut). Rows h…2h−1: for a cut cell, RGB its record's first texel, A its river pieces.
 * From row 2h, the records one after another, each its pieces (a texel each: u0, v0, u1, v1), LABEL_TEXELS texels of
 * its samples' faces (two a byte, the low half first), and a texel a face, RGB that face's barony + 1.
 * `owner` per node (−1 none); with `land` (per cell), a node on land no barony holds — wilderness, never held — is
 * written 0xFFFFFF, so the shader tells it from the sea. Returns { data, rows }.
 */
export function semiTexture(S, owner, land = null) {
    const { w, h, n, nCut } = S;
    let total = 0;
    for (let r = 0; r < nCut; r++) total += S.segN[r] + LABEL_TEXELS + S.faces[r];
    const rows = 2 * h + Math.max(1, Math.ceil(total / w)), data = new Uint8Array(4 * w * rows);
    const put24 = (t, v) => { data[4 * t] = v & 255; data[4 * t + 1] = (v >> 8) & 255; data[4 * t + 2] = (v >> 16) & 255; };
    const code = k => (owner[k] >= 0 ? owner[k] + 1 : land && land[cellOfNode(S, k)] ? 0xFFFFFF : 0);
    for (let c = 0; c < n; c++) {
        const y = (c / w) | 0, q = (h - 1 - y) * w + (c - y * w), r = S.cut[c];
        put24(q, code(c)); data[4 * q + 3] = r < 0 ? 1 : S.faces[r];
    }
    let at = 0;
    const base = 2 * w * h;
    for (let r = 0; r < nCut; r++) {
        const c = S.cellOf[r], y = (c / w) | 0, q = (h - 1 - y) * w + (c - y * w);
        put24(w * h + q, at); data[4 * (w * h + q) + 3] = S.segN[r];
        data.set(S.segs.subarray(r * MAX_SEGS * 4, (r * MAX_SEGS + S.segN[r]) * 4), 4 * (base + at));
        at += S.segN[r];
        const L = S.label.subarray(r * SIDE * SIDE, (r + 1) * SIDE * SIDE);
        for (let b = 0; b < SIDE * SIDE / 2; b++) data[4 * (base + at) + b] = L[2 * b] | (L[2 * b + 1] << 4);
        at += LABEL_TEXELS;
        for (let f = 0; f < S.faces[r]; f++) put24(base + at + f, code(nodeOf(S, c, f)));
        at += S.faces[r];
    }
    return { data, rows };
}
