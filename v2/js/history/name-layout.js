// The atlas's name layout for the History's peoples (names-worker.js): where each people's name goes on the history's
// grid (labelPoints: the land it holds farthest from its edge, and its spine, the long way through it) and its letters
// along that spine (nameLayout), each on its own land, clear of the names laid before it. Lifted from the States view
// (states-view.js labelPoints and states-overlay.js nameLayout; the States view left Generate 2026-11-30, its code kept unused).
// No page here: it runs in a worker, the letters' widths measured on the page and handed in.

const R = 6371, D = Math.PI / 180, KM_DEG = Math.PI * R / 180;
const wrap = (l) => ((l + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;

/** Where each state's name goes (the overlay's labels): the land it holds farthest from its edge (a chamfer distance in
 *  km, round the world east–west), and how far that is — s.label = { lat, lon, km }. */
export function labelPoints(S, states, own1, key1, L) {
    const { w, h, n, land } = S, ns = Math.PI * R / h, d = new Float32Array(n);
    const held = c => (land[c] && own1[c] >= 0 && key1[c] <= L ? own1[c] : -1);
    for (let c = 0; c < n; c++) {
        const a = held(c), y = (c / w) | 0, x = c - y * w;
        const edge = a < 0 || y === 0 || y === h - 1 || held(y * w + (x + 1) % w) !== a || held(y * w + (x + w - 1) % w) !== a || held(c - w) !== a || held(c + w) !== a;
        d[c] = a < 0 ? 0 : edge ? 0.5 * ns : Infinity;
    }
    const ew = y => Math.max(1, 2 * Math.PI * R / w * Math.cos(Math.PI / 2 - (y + 0.5) * Math.PI / h));
    for (let pass = 0; pass < 2; pass++) {
        for (let y = 1; y < h; y++) { const e = ew(y), g = Math.hypot(e, ns); for (let x = 0; x < w; x++) { const c = y * w + x; if (!(d[c] > 0)) continue;
            d[c] = Math.min(d[c], d[y * w + (x + w - 1) % w] + e, d[c - w] + ns, d[(y - 1) * w + (x + w - 1) % w] + g, d[(y - 1) * w + (x + 1) % w] + g); } }
        for (let y = h - 2; y >= 0; y--) { const e = ew(y), g = Math.hypot(e, ns); for (let x = w - 1; x >= 0; x--) { const c = y * w + x; if (!(d[c] > 0)) continue;
            d[c] = Math.min(d[c], d[y * w + (x + 1) % w] + e, d[c + w] + ns, d[(y + 1) * w + (x + 1) % w] + g, d[(y + 1) * w + (x + w - 1) % w] + g); } }
    }
    const best = new Float32Array(states.length).fill(-1), at = new Int32Array(states.length).fill(-1);
    for (let c = 0; c < n; c++) { const a = held(c); if (a >= 0 && d[c] > best[a]) { best[a] = d[c]; at[a] = c; } }
    for (const s of states) {
        const c = at[s.i];
        s.label = c >= 0 ? { lat: 90 - ((c / w | 0) + 0.5) / h * 180, lon: (c % w + 0.5) / w * 360 - 180, km: best[s.i] } : null;
    }
    spines(S, states, held, d, at, best);
}

// The names written along the land, as an atlas does (fork addition; the owner, 2026-11-24: the empire and region names
// should be "edged into the terrain ... or at least write them on top instead of a floating text ... just like the
// normal atlases in geography class do"). Each state's and region's name runs along its spine: the long way through its
// land, bent as the land bends, spaced out to fill it.
/** core: the cells that weigh in the land's long way (those at least this share as far from the edge as its farthest);
 *  bins: the slices across it; keep: the slices the spine runs through (their land at least this share as thick as the
 *  thickest); round: under this ratio of its long way to its short, the land counts as round and its name runs east–west;
 *  span: the least the spine runs, a share of the land's breadth (twice its farthest from the edge), where it has land;
 *  bend: the most the spine bows from its chord (a share of its length); trim: the share of the kept slices it spans. */
// (keep 0.25, was 0.4: a land that narrows somewhere had its spine, and so its name, stop at the narrowing; owner,
// 2026-12-02: the names "oftentimes" don't stretch "across its whole area")
export const SPINE = { core: 0.3, bins: 24, keep: 0.25, span: 1.2, round: 1.5, bend: 0.12, trim: 0.9, points: 9 };
/** Each item's spine — item.label.spine = [[lat, lon], …] (west to east as far as it can), item.label.len (km) — from
 *  the cells it holds weighted by how far each is from its edge (d): their long axis (the weighted principal axis, in a
 *  plane about the label point), each slice across it its weighted middle, a curve (a bounded quadratic) fitted to
 *  those middles over the slices thick enough to hold the name. */
function spines(S, items, held, d, at, best) {
    const m = at.length, byI = new Array(m);
    for (const it of items) if (it.i >= 0 && it.i < m) byI[it.i] = it;
    const { w, h, n } = S, KD = Math.PI * R / 180, F = SPINE, NB = F.bins;
    const la0 = new Float64Array(m), lo0 = new Float64Array(m), cl = new Float64Array(m);
    for (let i = 0; i < m; i++) if (at[i] >= 0) {
        la0[i] = 90 - ((at[i] / w | 0) + 0.5) / h * 180; lo0[i] = (at[i] % w + 0.5) / w * 360 - 180;
        cl[i] = Math.max(0.05, Math.cos(la0[i] * Math.PI / 180));
    }
    let X = 0, Y = 0;
    const xy = (c, i) => {
        const lat = 90 - ((c / w | 0) + 0.5) / h * 180, lon = (c % w + 0.5) / w * 360 - 180;
        X = ((lon - lo0[i] + 540) % 360 - 180) * cl[i] * KD; Y = (lat - la0[i]) * KD;
    };
    // (the weighted moments of the core)
    const M = new Float64Array(m * 6);
    for (let c = 0; c < n; c++) {
        const i = held(c);
        if (i < 0 || at[i] < 0 || !(d[c] >= F.core * best[i])) continue;
        xy(c, i); const wt = d[c], o = 6 * i;
        M[o] += wt; M[o + 1] += wt * X; M[o + 2] += wt * Y; M[o + 3] += wt * X * X; M[o + 4] += wt * X * Y; M[o + 5] += wt * Y * Y;
    }
    const ax = new Float64Array(m * 4);   // (mx, my, ux, uy)
    for (let i = 0; i < m; i++) {
        const o = 6 * i, sw = M[o];
        if (!(sw > 0)) continue;
        const mx = M[o + 1] / sw, my = M[o + 2] / sw, cxx = M[o + 3] / sw - mx * mx, cxy = M[o + 4] / sw - mx * my, cyy = M[o + 5] / sw - my * my;
        const tr = (cxx + cyy) / 2, df = Math.sqrt(((cxx - cyy) / 2) ** 2 + cxy * cxy), l1 = tr + df, l2 = Math.max(1e-6, tr - df);
        const th = Math.sqrt(l1 / l2) < F.round ? 0 : 0.5 * Math.atan2(2 * cxy, cxx - cyy);
        ax.set([mx, my, Math.cos(th), Math.sin(th)], 4 * i);
    }
    // (how far each reaches along its axis, then its slices: their weight, weighted middle and thickest land)
    const lo = new Float64Array(m).fill(Infinity), hi = new Float64Array(m).fill(-Infinity);
    const U = (i) => (X - ax[4 * i]) * ax[4 * i + 2] + (Y - ax[4 * i + 1]) * ax[4 * i + 3];
    for (let c = 0; c < n; c++) {
        const i = held(c);
        if (i < 0 || !(M[6 * i] > 0) || !(d[c] > 0)) continue;
        xy(c, i); const u = U(i);
        if (u < lo[i]) lo[i] = u; if (u > hi[i]) hi[i] = u;
    }
    const B = new Float64Array(m * NB * 3);
    for (let c = 0; c < n; c++) {
        const i = held(c);
        if (i < 0 || !(M[6 * i] > 0) || !(d[c] > 0)) continue;
        xy(c, i); const u = U(i), v = -(X - ax[4 * i]) * ax[4 * i + 3] + (Y - ax[4 * i + 1]) * ax[4 * i + 2];
        const k = Math.min(NB - 1, Math.floor((u - lo[i]) / Math.max(1e-6, hi[i] - lo[i]) * NB)), o = 3 * (i * NB + k);
        B[o] += d[c]; B[o + 1] += d[c] * v; if (d[c] > B[o + 2]) B[o + 2] = d[c];
    }
    for (let i = 0; i < m; i++) {
        const item = byI[i];
        if (!item?.label || !(M[6 * i] > 0) || !(hi[i] > lo[i])) continue;
        const [mx, my, ux, uy] = ax.subarray(4 * i, 4 * i + 4), bw = (hi[i] - lo[i]) / NB;
        // (the slices thick enough, run out both ways from the label point's)
        const u0 = -mx * ux - my * uy, k0 = Math.max(0, Math.min(NB - 1, Math.floor((u0 - lo[i]) / bw))), ok = k => B[3 * (i * NB + k)] === 0 || B[3 * (i * NB + k) + 2] >= F.keep * best[i];
        // (a slice with no cells passes: on land under 24 cells across the slices are thinner than a cell, every other
        // one empty, and the walk stopped at the first, so a small land's name was squeezed into one slice, its letters
        // a few km tall, and a middling land's ran short; owner, 2026-12-02: names that don't stretch. The pieces are
        // joined, so an empty slice inside the land is one the cells fell either side of)
        let a = k0, b = k0;
        while (a > 0 && ok(a - 1)) a--;
        while (b < NB - 1 && ok(b + 1)) b++;
        // (and at least as long as the land is broad, where it has land there: a round land's name spans it, as an atlas's)
        const has = k => B[3 * (i * NB + k)] > 0;
        while ((b - a + 1) * bw < F.span * 2 * best[i]) {
            const l = a > 0 && has(a - 1) ? B[3 * (i * NB + a - 1) + 2] : -1, r = b < NB - 1 && has(b + 1) ? B[3 * (i * NB + b + 1) + 2] : -1;
            if (l < 0 && r < 0) break;
            if (l >= r) a--; else b++;
        }
        // (a quadratic v = p + q t + r t² through the slices' middles, t from the span's middle, weighted by their land)
        const uc = lo[i] + (a + b + 1) / 2 * bw, half = (b - a + 1) / 2 * bw;
        const N = new Float64Array(9), Z = new Float64Array(3);
        for (let k = a; k <= b; k++) {
            const o = 3 * (i * NB + k), wt = B[o];
            if (!(wt > 0)) continue;
            const t = (lo[i] + (k + 0.5) * bw - uc) / half, v = B[o + 1] / wt, f = [1, t, t * t];
            for (let r = 0; r < 3; r++) { Z[r] += wt * f[r] * v; for (let s = 0; s < 3; s++) N[3 * r + s] += wt * f[r] * f[s]; }
        }
        let [p, q, r] = solve3(N, Z);
        // (kept gentle: an atlas's name bows, it never snakes)
        const lim = F.bend * 2 * half;
        q = Math.max(-0.35 * half, Math.min(0.35 * half, q)); r = Math.max(-lim, Math.min(lim, r));
        const pts = [];
        for (let j = 0; j < F.points; j++) {
            const t = F.trim * (2 * j / (F.points - 1) - 1), u = uc + t * half, v = p + q * t + r * t * t;
            const x = mx + u * ux - v * uy, y = my + u * uy + v * ux;
            pts.push([+(la0[i] + y / KD).toFixed(3), +(lo0[i] + x / (cl[i] * KD)).toFixed(3)]);
        }
        item.label.spine = pts; item.label.len = 2 * F.trim * half;
    }
}
/** The solution of a 3×3 system (row-major N, right side Z); a straight line, or the mean, where it is singular. */
function solve3(N, Z) {
    const det = (a) => a[0] * (a[4] * a[8] - a[5] * a[7]) - a[1] * (a[3] * a[8] - a[5] * a[6]) + a[2] * (a[3] * a[7] - a[4] * a[6]);
    const D0 = det(N);
    if (Math.abs(D0) > 1e-9 * (N[0] * N[4] * N[8] || 1)) {
        const out = [];
        for (let c = 0; c < 3; c++) { const A = N.slice(); for (let r = 0; r < 3; r++) A[3 * r + c] = Z[r]; out.push(det(A) / D0); }
        if (out.every(Number.isFinite)) return out;
    }
    const d2 = N[0] * N[4] - N[1] * N[3];
    if (Math.abs(d2) > 1e-9) return [(Z[0] * N[4] - N[1] * Z[1]) / d2, (N[0] * Z[1] - Z[0] * N[3]) / d2, 0];
    return [N[0] ? Z[0] / N[0] : 0, 0, 0];
}

/** How the names are laid. A people's look (history-layer.js PEOPLE_NAME): breadth, the letters' height as a share of
 *  the land's half-breadth at its label (label.km); maxKm, the tallest they may be; style, the font's style and weight;
 *  or km, every name this tall (then slid and moved off the spine before it is left out). fill: the share of the spine
 *  a name fills; lineH: a two-line name's line height (em); twoLines: how much bigger two lines must let a name stand to
 *  be split; spaceMin / spaceMax: the letters' least and most spacing (em; a look's spaceMax, if it has one, wins); shrink: how small a name may get (of its
 *  first size) to fit; shifts: where else it is tried, off the spine (em, along its normal); regionShift and slides: how
 *  far a fixed-size name may also move off it (em) and slide along it (a share of its length; a people's name slides as
 *  far before it is left out); slack: the share of its letters' points a people's name may have off its land, over
 *  holes in it, when it fits no other way; gap: the room each letter keeps (em). */
export const SURFACE_NAMES = {
    fill: 0.92, lineH: 1.1, twoLines: 1.25, spaceMin: 0.12, spaceMax: 0.6, shrink: 0.3, shifts: [0, 0.6, -0.6, 1.2, -1.2], gap: 0.1,
    regionShift: 6, slides: [0, 0.15, 0.3], slack: 0.15,
};
/** A name split in two lines at the space nearest its middle ("Copper Hills | of Breinul"), or null. */
const twoLines = (t) => {
    let best = -1;
    for (let i = t.indexOf(' '); i >= 0; i = t.indexOf(' ', i + 1)) if (best < 0 || Math.abs(i - t.length / 2) < Math.abs(best - t.length / 2)) best = i;
    return best < 0 ? null : [t.slice(0, best), t.slice(best + 1)];
};
/** The atlas's name layout: lay(label, text, look, ownAt, reg) lays one name along its label's spine (label = { lat,
 *  lon, km, spine }, labelPoints) where every letter lies on its own land (ownAt(u, v): u, v the map's 0…1, v from the
 *  north) clear of the names laid before it; out: the names laid, [{ style, alpha, reg, fs (km), u0, u1, v0, v1,
 *  glyphs: [{ ch, u, v, cl, ang }] }] (u, v a letter's middle, u unwrapped; cl the cosine of its latitude; ang its turn,
 *  radians, east toward south). em(style, ch): a letter's width in ems, measured on the page. */
export function nameLayout(em) {
    const out = [];
    const F = SURFACE_NAMES;
    // (the letters laid so far, as circles in km, bucketed by 2° of latitude and longitude)
    const grid = new Map(), B = 2;
    const cells = (lat, lon, rKm, f) => {
        const dLa = rKm / KM_DEG, dLo = rKm / (KM_DEG * Math.max(0.05, Math.cos(lat * D)));
        for (let a = Math.floor((lat - dLa) / B); a <= Math.floor((lat + dLa) / B); a++)
            for (let o = Math.floor((lon - dLo) / B); o <= Math.floor((lon + dLo) / B); o++) if (f(`${a}|${(((o % 180) + 180) % 180)}`)) return true;
        return false;
    };
    const km = (a, b) => { const dl = wrap((b[1] - a[1]) * D) / D; return Math.hypot(dl * KM_DEG * Math.cos((a[0] + b[0]) / 2 * D), (b[0] - a[0]) * KM_DEG); };
    const hits = (c) => cells(c[0], c[1], c[2] + 400, k => grid.get(k)?.some(o => km(o, c) < o[2] + c[2]));
    const keep = (c) => cells(c[0], c[1], 0, k => { let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(c); });
    const lay = (lab, text, look, own, reg = -1) => {
        if (!lab || !text) return;
        // (the spine, its longitudes unwrapped, read west to east; a land with none: a line across it at its label)
        let sp = lab.spine?.length > 1 ? lab.spine.map(p => p.slice())
            : [[lab.lat, lab.lon - lab.km / (KM_DEG * Math.max(0.05, Math.cos(lab.lat * D)))], [lab.lat, lab.lon + lab.km / (KM_DEG * Math.max(0.05, Math.cos(lab.lat * D)))]];
        for (let i = 1; i < sp.length; i++) sp[i][1] = sp[i - 1][1] + wrap((sp[i][1] - sp[i - 1][1]) * D) / D;
        if (sp[sp.length - 1][1] < sp[0][1]) sp.reverse();
        const cum = [0];
        for (let i = 1; i < sp.length; i++) cum.push(cum[i - 1] + km(sp[i - 1], sp[i]));
        const L = cum[cum.length - 1];
        if (!(L > 0)) return;
        // (a point s km along it, beyond its ends along its end segments)
        const at = (s) => {
            let i = 1;
            while (i < cum.length - 1 && cum[i] < s) i++;
            const t = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1), a = sp[i - 1], b = sp[i];
            return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
        };
        // (its forms: on one line, or on two split at the space nearest its middle where that lets it stand bigger)
        const forms = [[text]], two = twoLines(text);
        if (two) forms.push(two);
        let best = null;
        const cands = [];
        for (const lines of forms) {
            const ls = lines.map(t => { const chars = [...t], ems = chars.map(ch => em(look.style, ch)); return { chars, ems, sumEm: ems.reduce((x, y) => x + y, 0) }; });
            const fit = Math.min(...ls.map(l => F.fill * L / (l.sumEm + F.spaceMin * Math.max(0, l.chars.length - 1))));
            const fs0 = Math.min(look.maxKm, look.breadth * lab.km / (1 + (lines.length - 1) * F.lineH), fit);
            cands.push({ ls, fs0: look.km });
            if (!best || fs0 > best.fs0 * (lines.length > best.ls.length ? F.twoLines : 1 / F.twoLines)) best = { ls, fs0 };
        }
        // (a region's name: one size for all, on one line or two, whichever fits; a state's: as big as its land allows)
        const tries = look.km ? cands : [best];
        // (its letters at size fs, the whole name moved n·fs off the spine along its normal: each line along the spine,
        //  the lines either side of it; the letters' circles, and circles every half em along each line's span, gaps too,
        //  so no other name runs between the letters)
        const place = (ls, fs, n, sl = 0, tight = false) => {
            const glyphs = [], letters = [], circles = [];
            const off = (s, o) => {
                const p0 = at(s), a = at(s - fs / 2), b = at(s + fs / 2);
                const cl = Math.max(0.05, Math.cos(p0[0] * D)), e = (b[1] - a[1]) * KM_DEG * cl, so = (a[0] - b[0]) * KM_DEG, el = Math.hypot(e, so) || 1;
                // (moved off along its normal, south of it toward +o)
                return { p: [p0[0] - o * (e / el) / KM_DEG, p0[1] - o * (so / el) / (KM_DEG * cl)], cl, ang: Math.atan2(so, e) };
            };
            ls.forEach((l, k) => {
                const nc = l.chars.length, o = (n + (k - (ls.length - 1) / 2) * F.lineH) * fs;
                const gap = nc > 1 ? (tight ? F.spaceMin * fs : Math.min((look.spaceMax ?? F.spaceMax) * fs, Math.max(F.spaceMin * fs, (F.fill * L - l.sumEm * fs) / (nc - 1)))) : 0;
                const x0 = (L - l.sumEm * fs - gap * (nc - 1)) / 2 + sl;
                let x = x0;
                for (let j = 0; j < nc; j++) {
                    const { p, cl, ang } = off(x + l.ems[j] * fs / 2, o);
                    glyphs.push({ ch: l.chars[j], u: (p[1] + 180) / 360, v: (90 - p[0]) / 180, cl, ang });
                    letters.push([p[0], p[1], fs * 0.5]);
                    x += l.ems[j] * fs + gap;
                }
                for (let s = x0; s <= x; s += fs / 2) { const { p } = off(s, o); circles.push([p[0], p[1], fs * (0.5 + F.gap)]); }
            });
            return { glyphs, letters, circles };
        };
        // (every letter on its own land: its middle and the four points half an em out, north, south, east and west; or,
        // with slack, all but that share of those points, the first and last letters' middles on it all the same, so a
        // name runs over a small hole in its land (another people's patch, a lake) as an atlas's does, but never off its
        // end. All or nothing, a few such patches left a big people unnamed at every size; owner, 2026-12-02: "the orange
        // part here should have the Waethrid... name written on top of it, but it never does")
        const ownAt = (a, o) => own((o + 180) / 360 - Math.floor((o + 180) / 360), Math.min(1, Math.max(0, (90 - a) / 180)));
        const inside = (letters, slack = 0) => {
            let off = 0;
            const most = slack * 5 * letters.length;
            for (let i = 0; i < letters.length; i++) {
                const [la, lo, r] = letters[i];
                const dLa = 0.9 * r / KM_DEG, dLo = 0.9 * r / (KM_DEG * Math.max(0.05, Math.cos(la * D)));
                const mid = ownAt(la, lo);
                if (!mid && (!slack || i === 0 || i === letters.length - 1)) return false;
                off += (mid ? 0 : 1) + (ownAt(la + dLa, lo) ? 0 : 1) + (ownAt(la - dLa, lo) ? 0 : 1) + (ownAt(la, lo + dLo) ? 0 : 1) + (ownAt(la, lo - dLo) ? 0 : 1);
                if (off > most) return false;
            }
            return true;
        };
        const put = (fs, { glyphs, circles }) => {
            circles.forEach(keep);
            const us = glyphs.map(g => g.u), vs = glyphs.map(g => g.v), pu = fs / 40030 * 2, pv = fs / 20015, cmin = Math.min(...glyphs.map(g => g.cl));
            out.push({ style: look.style, alpha: look.alpha, reg, fs, glyphs, u0: Math.min(...us) - pu / cmin, u1: Math.max(...us) + pu / cmin, v0: Math.min(...vs) - pv, v1: Math.max(...vs) + pv });
        };
        // (the biggest size, and the nearest place to the spine, where it lies on its own land clear of the names already
        //  laid; none: it is left out — a name over another, or over its neighbour's land, reads worse than none)
        // (look.over: laid over the names before it, as a small people's over the big one's that crosses it)
        const ok = (g, slack = 0) => (look.over || !g.circles.some(hits)) && inside(g.letters, slack);
        if (!look.km) {
            // (at each size, the biggest first: on the spine and either side of it; then slid along it; then over a few
            // holes, SLACK of its letters' points off its land)
            for (const { ls, fs0 } of tries)
                for (let fs = fs0; fs >= fs0 * F.shrink && fs > 0; fs *= 0.88) {
                    for (const n of F.shifts) { const g = place(ls, fs, n); if (ok(g)) { put(fs, g); return; } }
                    for (const f of F.slides) if (f) for (const sg of [1, -1]) for (const n of F.shifts) {
                        const g = place(ls, fs, n, sg * f * L);
                        if (ok(g)) { put(fs, g); return; }
                    }
                    for (const n of F.shifts) { const g = place(ls, fs, n); if (ok(g, F.slack)) { put(fs, g); return; } }
                }
            return;
        }
        // (a region's name, at its one size: spread along its spine, else, letters closer, slid along it and moved off it
        //  up to its land's half-breadth — round a state's name laid across the same land, the owner, 2026-11-25: regions
        //  "still not showing their names")
        const fs = look.km, far = Math.max(1.2, Math.min(F.regionShift, lab.km / fs));
        for (const { ls } of tries) for (const n of F.shifts) { const g = place(ls, fs, n); if (ok(g)) { put(fs, g); return; } }
        const offs = [0];
        for (let k = 0.6; k <= far + 1e-9; k += 0.6) offs.push(k, -k);
        for (const { ls } of tries)
            for (const n of offs)
                for (const f of F.slides) for (const sg of f ? [1, -1] : [1]) {
                    const g = place(ls, fs, n, sg * f * L, true);
                    if (ok(g)) { put(fs, g); return; }
                }
    };
    return { lay, out };
}
