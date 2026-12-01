// Curved coasts (surfaceRange): distance fields read with each corner's slope.

import { R, smooth } from './util.js';

// ── curved coasts: a coast-distance field read with each corner's slope ──
// Linear interpolation over a sim triangle draws a distance's lines straight across it: a coastline of the sim's cells,
// polygonal at high terrain detail (developer: "the coast can look a bit polygonal, especially on island arcs"). Read
// with each corner's slope instead — Σ wᵢ (dᵢ + ∇dᵢ · (q − pᵢ)), q the point on the triangle — the lines curve between
// the cells as the coast they measure does; at a cell it is still exactly the cell's distance, along a triangle's edge
// it depends on that edge's two cells only (no seams), and a field that is linear stays exactly linear. Far from any
// coast (every corner over 1000 km) the slope term fades out: nothing there needs it.

/** Each sim cell's slope of a coast-distance field (km per unit length on the unit sphere, 3 per cell): found once per
 *  plan and field, as it is asked for; the arrays kept between frames (one per plate raster, one for the world). */
const slopePool = new Map();
let slopeStamp = 0;
export function slopeMemo(plan, mesh) {
    if (!plan._slopeStamp) {
        plan._slopeStamp = ++slopeStamp;
        // (a plate unseen for two plans lets its arrays go: new plates keep coming over a long history)
        for (const [key, m] of slopePool) if (m.stamp < slopeStamp - 2) slopePool.delete(key);
    }
    const stamp = plan._slopeStamp, n = mesh.numCells;
    return {
        of(key, field, range = false) {
            let m = slopePool.get(key);
            if (!m || m.mark.length !== n) slopePool.set(key, m = { grad: new Float32Array(3 * n), mark: new Uint32Array(n), stamp: 0, field: null, round: 0, lo: range ? new Float32Array(n) : null, hi: range ? new Float32Array(n) : null });
            if (m.stamp !== stamp || m.field !== field) { m.stamp = stamp; m.field = field; if (++m.round === 0xFFFFFFFF) { m.mark.fill(0); m.round = 1; } }
            return m;
        },
    };
}
/** The slope of `field` at cell c: a least-squares plane through its neighbours (those the field has), in the tangent
 *  plane — capped at 1.25 km per km for a distance (it rises about 1 km per km: a steeper fit is the field's crease along
 *  a coast's middle line, not a slope; m.cap), and, for m.range, the least and most of the cell and its neighbours. */
export function slopeAt(mesh, m, field, c) {
    if (m.mark[c] === m.round) return;
    m.mark[c] = m.round;
    if (m.lo) {
        let lo = field[c], hi = lo;
        for (let k = mesh.adjOffset[c]; k < mesh.adjOffset[c + 1]; k++) { const v = field[mesh.adjList[k]]; if (v < lo) lo = v; if (v > hi) hi = v; }
        m.lo[c] = lo; m.hi[c] = hi;
    }
    const { xyz, adjOffset, adjList } = mesh, x = xyz[3 * c], y = xyz[3 * c + 1], z = xyz[3 * c + 2], v = field[c];
    // a tangent basis: e ⟂ p (from whichever axis is further from p), n = p × e
    let ex, ey, ez;
    if (Math.abs(z) < 0.9) { ex = -y; ey = x; ez = 0; } else { ex = 0; ey = -z; ez = y; }
    const el = Math.hypot(ex, ey, ez); ex /= el; ey /= el; ez /= el;
    const nx = y * ez - z * ey, ny = z * ex - x * ez, nz = x * ey - y * ex;
    let a11 = 0, a12 = 0, a22 = 0, b1 = 0, b2 = 0, count = 0;
    for (let k = adjOffset[c]; k < adjOffset[c + 1]; k++) {
        const q = adjList[k], fq = field[q];
        if (fq !== fq) continue;
        const dx = xyz[3 * q] - x, dy = xyz[3 * q + 1] - y, dz = xyz[3 * q + 2] - z;
        const u = dx * ex + dy * ey + dz * ez, w = dx * nx + dy * ny + dz * nz, dv = fq - v;
        a11 += u * u; a12 += u * w; a22 += w * w; b1 += u * dv; b2 += w * dv; count++;
    }
    const det = a11 * a22 - a12 * a12, g = m.grad;
    if (count < 2 || !(Math.abs(det) > 1e-18) || v !== v) { g[3 * c] = g[3 * c + 1] = g[3 * c + 2] = 0; return; }
    let ge = (a22 * b1 - a12 * b2) / det, gn = (a11 * b2 - a12 * b1) / det;
    const len = Math.hypot(ge, gn), cap = m.lo ? Infinity : 1.25 * R;
    if (len > cap) { ge *= cap / len; gn *= cap / len; }
    g[3 * c] = ge * ex + gn * nx; g[3 * c + 1] = ge * ey + gn * ny; g[3 * c + 2] = ge * ez + gn * nz;
}
/**
 * A world field read over three cells with weights na, nb, nc (any: the platform's noisy shares), each corner's value
 * carried to the point along its slope and kept within its cell's neighbourhood range (m.lo … m.hi) — curved between the
 * cells, no overshoot at a steep front, seamless along an edge (a corner's reading does not depend on the triangle);
 * `k` blends it with the plain weighted mean (0: that mean). The point: the cells' positions, by the weights wa, wb, wc.
 */
export function curvedRead(mesh, m, field, a, b, c, na, nb, nc, wa, wb, wc, k) {
    const sum = na + nb + nc;
    if (!(sum > 0)) return 0;
    const flat = (na * field[a] + nb * field[b] + nc * field[c]) / sum;
    if (!(k > 0)) return flat;
    slopeAt(mesh, m, field, a); slopeAt(mesh, m, field, b); slopeAt(mesh, m, field, c);
    const X = mesh.xyz, g = m.grad;
    const qx = wa * X[3 * a] + wb * X[3 * b] + wc * X[3 * c], qy = wa * X[3 * a + 1] + wb * X[3 * b + 1] + wc * X[3 * c + 1], qz = wa * X[3 * a + 2] + wb * X[3 * b + 2] + wc * X[3 * c + 2];
    const at = i => Math.min(m.hi[i], Math.max(m.lo[i], field[i] + g[3 * i] * (qx - X[3 * i]) + g[3 * i + 1] * (qy - X[3 * i + 1]) + g[3 * i + 2] * (qz - X[3 * i + 2])));
    return flat + k * ((na * at(a) + nb * at(b) + nc * at(c)) / sum - flat);
}

/** The slope term of reading `field` at the point with barycentric weights wa, wb, wc on cells a, b, c. */
export function curveOf(mesh, m, field, a, b, c, wa, wb, wc) {
    const near = Math.min(Math.abs(field[a]), Math.abs(field[b]), Math.abs(field[c]));
    if (!(near < 1000)) return 0;
    slopeAt(mesh, m, field, a); slopeAt(mesh, m, field, b); slopeAt(mesh, m, field, c);
    const X = mesh.xyz, g = m.grad;
    const qx = wa * X[3 * a] + wb * X[3 * b] + wc * X[3 * c], qy = wa * X[3 * a + 1] + wb * X[3 * b + 1] + wc * X[3 * c + 1], qz = wa * X[3 * a + 2] + wb * X[3 * b + 2] + wc * X[3 * c + 2];
    const ta = g[3 * a] * (qx - X[3 * a]) + g[3 * a + 1] * (qy - X[3 * a + 1]) + g[3 * a + 2] * (qz - X[3 * a + 2]);
    const tb = g[3 * b] * (qx - X[3 * b]) + g[3 * b + 1] * (qy - X[3 * b + 1]) + g[3 * b + 2] * (qz - X[3 * b + 2]);
    const tc = g[3 * c] * (qx - X[3 * c]) + g[3 * c + 1] * (qy - X[3 * c + 1]) + g[3 * c + 2] * (qz - X[3 * c + 2]);
    return (wa * ta + wb * tb + wc * tc) * smooth(1000, 700, near);
}
