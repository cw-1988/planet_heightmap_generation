// The Evolution page's side of the Finish step (plans/V2_FINISH_PLAN.md): the worker that finishes a moment
// (finish/finish-worker.js) — kept between finishes where asked (keep), so a fine mesh it built is built once — and the
// painting of a finished moment, its picture of heights, onto the page's textures: coloured by the palette and shaded as
// the live terrain is. The rivers drawn over it are river-draw.js's (re-exported here for the page and the exports).

export { REGIME_STYLE, riverYearWords, riverPaths, drawRivers, drawRiversWindow, drawOnLand, riverAt, riversReady, riversSoon } from './river-draw.js';
import { lakeMix, deepLakeRgb, nearestLake, lakeHere, blueSea } from './lake-water.js';
import { seaHere, wetDistanceSteps, seenDepthM, shoreT, shoreOpacity, rowCos, SHORE } from '../finish/shore-ramp.js';
import { worldLittoral, worldLittoralSteps, paintLittoral, LITTORAL } from '../finish/littoral.js';
import { drain, stepFor, sharedSteps } from '../core/steps.js';
import { shoreColours } from './shore-colours.js';
import { pageFast } from '../finish/fast-mode.js';
import { gpuWanted } from '../terrain/gpu-surface.js';

export class FinishService {
    constructor() { this.worker = null; this.jobs = new Map(); this.next = 1; this.prepared = 0; }

    /** Build a finish's meshes ahead in the worker, while nothing waits on them — the first Add detail at 2.5M then skips
     *  ~3 s of mesh. The worker keeps them, as it keeps those a finish built (keep). */
    prepare(cells, simCells) {
        if (this.prepared === cells && this.worker) return;
        this.prepared = cells;
        this.start().postMessage({ type: 'prepare', cells, simCells, delaunatorUrl: import.meta.resolve('delaunator') });
    }

    /**
     * Finish a moment. keep: the worker stays afterwards, with the mesh it built (a 10M-cell mesh takes ~15 s; a 640K one
     * under a second — its ~0.3 GB is not worth keeping); else it goes, its memory with it. transfer: buffers of `msg`
     * handed to the worker rather than copied (Generate's surface: plans/SHARED_CORE_PLAN.md U3). onTerrain({raster,
     * rivers, drain}): the terrain as soon as it is final, before the climate's, rocks' and farming's layers; its
     * raster's `drivers` (what zoomed tiles are drawn from) added a stage later, then onDrivers().
     * @returns {Promise<{raster: {w, h, heightM, ocean}, stats, ms}>} (rejects with an AbortError if cancelled)
     */
    finish(msg, { onStage = null, onProgress = null, onTerrain = null, onDrivers = null, keep = true, transfer = [] } = {}) {
        const w = this.start(), id = this.next++;
        return new Promise((resolve, reject) => {
            this.jobs.set(id, { resolve, reject, onStage, onProgress, onTerrain, onDrivers, keep });
            // (the page's fast mode, ?fast=…: finish/fast-mode.js — every page's finishes go through here)
            w.postMessage({ type: 'finish', id, fast: pageFast(), gpu: gpuWanted(), ...msg, earlyTerrain: !!onTerrain, delaunatorUrl: import.meta.resolve('delaunator') }, transfer);
        });
    }

    /** Stop a finish under way (the worker goes, and with it the meshes it held). */
    cancel() {
        if (!this.worker) return;
        this.worker.terminate(); this.worker = null; this.prepared = 0;
        for (const j of this.jobs.values()) j.reject(new DOMException('The finish was cancelled', 'AbortError'));
        this.jobs.clear();
    }

    start() {
        if (this.worker) return this.worker;
        const w = this.worker = new Worker(new URL('../finish/finish-worker.js', import.meta.url), { type: 'module' });
        w.onmessage = ({ data }) => {
            const j = this.jobs.get(data.id);
            if (!j) return;
            if (data.type === 'stage') j.onStage?.(data.stage);
            else if (data.type === 'progress') j.onProgress?.(data.share);
            else if (data.type === 'terrain') { j.terrain = data; j.onTerrain?.(data); }
            // (the fine detail's drivers, sent once drawn: the terrain shown zooms in from then on, and 'done' comes without them)
            else if (data.type === 'drivers') { j.drivers = data.drivers; if (j.terrain) j.terrain.raster.drivers = data.drivers; j.onDrivers?.(); }
            else if (data.type === 'done') { this.jobs.delete(data.id); if (data.raster && !data.raster.drivers) data.raster.drivers = j.drivers; j.resolve(data); }
            else { this.jobs.delete(data.id); j.reject(new Error(data.message)); }
            if ((data.type === 'done' || data.type === 'error') && !j.keep && !this.jobs.size && this.worker === w) { w.terminate(); this.worker = null; this.prepared = 0; }
        };
        w.onerror = e => {
            for (const j of this.jobs.values()) j.reject(new Error(e.message || 'the finishing worker stopped (out of memory?)'));
            this.jobs.clear(); w.terminate(); if (this.worker === w) { this.worker = null; this.prepared = 0; }
        };
        return w;
    }
}

/**
 * A finished picture at width W (× W/2): its heights (km), its sea (1) and, with `lakes`, its lakes (finish-hydro.js Water
 * kinds). Narrower than the picture, each pixel is the mean of its block (the sea, a lake, where at least half of it is);
 * wider — an export enlarged for use downstream — heights by a clamped bicubic (Catmull–Rom, held within the four nearest
 * values: smooth, with no halos), the sea where those heights are below 0 m beside the picture's sea (shore-ramp.js
 * seaHere), the lakes where their level meets the ground (lake-water.js lakeHere). `landOnly`: the land's own heights — a block's land pixels; enlarged, the sea as 0 m.
 */
export function rasterAt(r, W, opts = {}) { return drain(rasterSteps(r, W, opts)); }
/** rasterAt a row at a time (core/steps.js). */
function* rasterSteps(r, W, { lakes = false, landOnly = false } = {}) {
    const H = W >> 1, h = new Float32Array(W * H), sea = new Uint8Array(W * H), wat = lakes && r.water ? new Uint8Array(W * H) : null, k = r.w / W;
    // (and each lake pixel's level, km — its depth is the level less its ground: lake-water.js; NaN on a picture without)
    const LV = wat ? r.waterLevel ?? null : null, lev = LV ? new Float32Array(W * H).fill(NaN) : null, hit = [0, NaN];
    const val = i => (landOnly ? (r.ocean[i] ? 0 : Math.max(0, r.heightM[i])) : r.heightM[i]);
    if (k >= 1) {
        const K = Math.round(k);
        for (let y = 0; y < H; y++, yield) for (let x = 0; x < W; x++) {
            let s = 0, n = 0, m = 0, cnt = 0, wk = 0, wn = 0, wl = -Infinity;
            for (let dy = 0; dy < K; dy++) for (let dx = 0; dx < K; dx++) {
                const i = (y * K + dy) * r.w + x * K + dx;
                if (!landOnly || !r.ocean[i]) { s += r.heightM[i]; n++; }
                m += r.ocean[i]; cnt++;
                if (wat && r.water[i]) { wk = r.water[i]; wn++; if (LV) wl = Math.max(wl, LV[i]); }
            }
            const p = y * W + x;
            h[p] = (n ? s / n : 0) / 1000; sea[p] = 2 * m >= cnt ? 1 : 0;
            if (wat && 2 * wn >= cnt) { wat[p] = wk; if (lev) lev[p] = wl / 1000; }
        }
        return { h, sea, wat, lev };
    }
    // (enlarged: each output pixel's place on the picture, its four columns — round the globe — and four rows, and the
    // Catmull–Rom weights of each)
    const cx = new Int32Array(4 * W), wx = new Float32Array(4 * W), fxs = new Float32Array(W);
    const cy = new Int32Array(4 * H), wy = new Float32Array(4 * H), fys = new Float32Array(H);
    const weights = (t, out, o) => { const t2 = t * t, t3 = t2 * t; out[o] = 0.5 * (-t3 + 2 * t2 - t); out[o + 1] = 0.5 * (3 * t3 - 5 * t2 + 2); out[o + 2] = 0.5 * (-3 * t3 + 4 * t2 + t); out[o + 3] = 0.5 * (t3 - t2); };
    for (let x = 0; x < W; x++) {
        const u = (x + 0.5) * k - 0.5, x0 = Math.floor(u);
        fxs[x] = u - x0; weights(fxs[x], wx, 4 * x);
        for (let d = 0; d < 4; d++) cx[4 * x + d] = ((x0 - 1 + d) % r.w + r.w) % r.w;
    }
    for (let y = 0; y < H; y++) {
        const v = (y + 0.5) * k - 0.5, y0 = Math.floor(v);
        fys[y] = v - y0; weights(fys[y], wy, 4 * y);
        for (let d = 0; d < 4; d++) cy[4 * y + d] = Math.min(r.h - 1, Math.max(0, y0 - 1 + d)) * r.w;
    }
    const kinds = [0, 0, 0, 0];
    for (let y = 0; y < H; y++, yield) {
        const ry = 4 * y, fy = fys[y];
        for (let x = 0; x < W; x++) {
            const rx = 4 * x, fx = fxs[x];
            let s = 0;
            for (let j = 0; j < 4; j++) {
                const row = cy[ry + j];
                s += wy[ry + j] * (wx[rx] * val(row + cx[rx]) + wx[rx + 1] * val(row + cx[rx + 1]) + wx[rx + 2] * val(row + cx[rx + 2]) + wx[rx + 3] * val(row + cx[rx + 3]));
            }
            // (held within the four nearest: no ringing at a cliff or a coast)
            const a = cy[ry + 1] + cx[rx + 1], b = cy[ry + 1] + cx[rx + 2], c = cy[ry + 2] + cx[rx + 1], d = cy[ry + 2] + cx[rx + 2];
            const va = val(a), vb = val(b), vc = val(c), vd = val(d);
            s = Math.min(Math.max(va, vb, vc, vd), Math.max(Math.min(va, vb, vc, vd), s));
            const p = y * W + x, wa = (1 - fx) * (1 - fy), wb = fx * (1 - fy), wc = (1 - fx) * fy, wd = fx * fy;
            h[p] = s / 1000;
            const hs = landOnly ? (wa * r.heightM[a] + wb * r.heightM[b] + wc * r.heightM[c] + wd * r.heightM[d]) / 1000 : h[p];
            sea[p] = seaHere(hs, r.ocean, a, b, c, d, wa, wb, wc, wd);
            if (LV) {
                // (the shore: where the nearest lake's level meets this pixel's ground — its contour, not the pixels' edge)
                nearestLake(r.water, LV, a, b, c, d, wa, wb, wc, wd, hit);
                if (hit[0] && lakeHere(hit[1], h[p], hit[2])) { wat[p] = hit[0]; lev[p] = hit[1]; }
            } else if (wat) {
                kinds[0] = kinds[1] = kinds[2] = kinds[3] = 0;
                kinds[r.water[a]] += wa; kinds[r.water[b]] += wb; kinds[r.water[c]] += wc; kinds[r.water[d]] += wd;
                let best = 0;
                for (let q = 1; q < 4; q++) if (kinds[q] > kinds[best]) best = q;
                wat[p] = best;
            }
        }
    }
    return { h, sea, wat, lev };
}

/** The pictures the screen's textures are painted from (rasterAt, its lakes too), kept per picture and width: they change
 *  only with the moment, so each is made once rather than on every paint (~50 MB at 4096). Weakly, by the picture: they
 *  go with the moment. */
const shownRasters = new WeakMap();
function rasterShown(r, W, lakes) {
    const p = drain(shownSteps(r, W, false));
    return lakes ? p : { h: p.h, sea: p.sea, wat: null, shore: p.shore };
}
/** The kept picture at width W, its shore's distance with it, and — `lit` — its shore's colours (keptLit): made a row at
 *  a time (core/steps.js), each part shared with whoever is making it meanwhile (the paint and the paint ahead). */
function* shownSteps(r, W, lit) {
    let byWidth = shownRasters.get(r);
    if (!byWidth) shownRasters.set(r, byWidth = new Map());
    // (the heights and the sea are the same either way)
    const p = yield* sharedSteps(r, `raster|${W}`, () => byWidth.has(W), () => byWidth.get(W), function* () { const ras = yield* rasterSteps(r, W, { lakes: true }); if (!byWidth.has(W)) byWidth.set(W, ras); });
    yield* sharedSteps(p, 'shore', () => !!p.shore, () => p.shore, function* () { const d = yield* shoreSteps(p, W, 0, W >> 1); p.shore ??= d; });
    if (lit) yield* sharedSteps(p.h, 'lit', () => keptLit.has(p.h), () => keptLit.get(p.h), function* () { const l = yield* worldLittoralSteps(r, p, W); if (!keptLit.has(p.h)) keptLit.set(p.h, l); });
    return p;
}
/** How far each water pixel of a picture (or a window of one, rows y0 … y0 + h of a W-wide planet) is from its shore. */
const shoreSteps = (p, W, y0, h) => wetDistanceSteps(p.sea, p.wat, p.sea.length / h, h, 2 * Math.PI * 6371 / W, rowCos(W, y0, h));
const shoreOf = (p, W, y0, h) => drain(shoreSteps(p, W, y0, h));
/** The shore's colours of a picture shown (littoral.js worldLittoral) — kept with it where it is kept (by its heights,
 *  which both of rasterShown's forms share). */
const keptLit = new WeakMap();
function litOf(r, ras, W, keep) {
    if (!keep) return worldLittoral(r, ras, W);
    if (!keptLit.has(ras.h)) keptLit.set(ras.h, worldLittoral(r, ras, W));
    return keptLit.get(ras.h);
}
/**
 * What paintFinished needs before it paints a row of the kept picture at width W, coloured by `lut` and `colorAt`
 * (finished-painter.js): the picture, its shore's distance, its shore's colours — made a step at a time, so the first
 * paint of a moment (a world opened, ~2 s of these at 10 M cells) never stalls the page. step(ms): true once all is made.
 */
export function paintSetup(r, W, lut, colorAt) {
    const g = shownSteps(r, W, !!(colorAt ? colorAt.shoreline : blueSea(lut)));
    let done = false;
    return { step: ms => done || (done = !!stepFor(g, ms)) };
}
/** The relief's share of its light under water, by the water's share over the bed (a, shoreOpacity): all of it at the
 *  shore, 0.35 where the water shows whole. (It dropped to 0.35 at the waterline, so the ground's grain stopped at every
 *  shore and a small lake sat in it like a patch pasted in — the owner, 2026-11-22, docs/small-lakes.md.) */
const underWater = a => 1 - 0.65 * a;
/** The depth (m) a sea or lake pixel is shown at (shore-ramp.js), t of the way out of its shore's ramp: its own (sea:
 *  under 0 m; lake: lakeDepthM), held under the ramp's. */
const seenAt = (wet, lake, v, depthM, t) => (wet ? seenDepthM(Math.max(0, -1000 * v), t) : lake ? seenDepthM(depthM, t) : 0);

/**
 * Paint a finished picture onto a texture ({width, image}: width × width/2): its heights averaged down (or enlarged,
 * rasterAt) to the texture's pixels, coloured by `lut` (looks.js heightLutOf — land by its height, the sea by its depth,
 * its bed showing through the shallows: paintSea; a hollow below sea level the ocean does not reach is land) and, for a shaded palette, hillshaded from the same light as the
 * live terrain (terrain-shade.js). `seaImage` (optional, RGBA of any width × width/2): 255 on the sea, for the glint.
 * `colorAt(out, o, x, y, wet, kk, k3, v, lake, depthM, seenM, a)` (optional; a: the water's share over its bed, shoreOpacity): another colouring per pixel — a climate layer's
 * (climate-view.js finishedClimateColor) — given the pixel's light kk (0.35…1, always shaded), its palette entry k3, its
 * height v (km), its lake kind (with `lakes`), a lake's depth (m) and the depth shown of its water (seenAt). `shaded: false` leaves the hillshade out (flat colour, the light 1 —
 * for an export to shade elsewhere). `keep`: the picture at this width kept with the moment for the next paint (the
 * screen's few widths; an export's are made once and let go). `rows` [y0, y1]: only those rows painted — the screen's
 * picture a slice at a time between frames (view/finished-painter.js); the glint, with `seaImage`, whole.
 */
export function paintFinished(r, t, lut, { seaImage = null, seaWidth = 0, exaggeration = 20, lakes = false, colorAt = null, shaded = true, keep = false, rows = null } = {}) {
    const W = t.width, H = W >> 1, ras = keep ? rasterShown(r, W, lakes) : rasterAt(r, W, { lakes }), { h, sea, wat, lev } = ras;
    const out = t.image.data, L = lut.rgb, { minM, stepM, zero } = lut, top = lut.n - 1, see = blueSea(lut);
    const pxKm = 2 * Math.PI * 6371 / W, Le = -0.5, Ln = 0.5, Lu = Math.SQRT1_2, shore = ras.shore ?? shoreOf(ras, W, 0, H);
    // (the shore's own colours — beaches, cliffs, flats, marsh, surf: littoral.js — where the colouring draws a shoreline)
    const lit = (colorAt ? colorAt.shoreline : see) ? litOf(r, ras, W, keep) : null, sc = colorAt ? LITTORAL.rgb : shoreColours(lut);
    for (let y = rows ? rows[0] : 0, yEnd = rows ? rows[1] : H; y < yEnd; y++) {
        const cl = Math.max(0.05, Math.cos(((y + 0.5) / H - 0.5) * Math.PI)), up = Math.max(0, y - 1) * W, dn = Math.min(H - 1, y + 1) * W;
        for (let x = 0; x < W; x++) {
            const i = y * W + x, v = h[i], wet = sea[i], lake = wat && !wet ? wat[i] : 0, depthM = lake ? lakeDepthM(lev, i, v) : 0;
            const t = wet || lake ? shoreT(shore[i], pxKm) : 1, a = wet || lake ? shoreOpacity(t) : 0;
            let kk = 1;
            if (shaded && (lut.shaded || colorAt)) {
                // (under water — the sea, a lake — the floor's relief in a gentler light, as through the water, as much as
                // the water shows over it: underWater)
                const ex = exaggeration * underWater(a);
                const ge = (h[y * W + (x + 1) % W] - h[y * W + (x - 1 + W) % W]) / (2 * pxKm * cl), gn = (h[up + x] - h[dn + x]) / (2 * pxKm);
                const px = -ex * ge, py = -ex * gn, len = Math.sqrt(px * px + py * py + 1);
                kk = 0.35 + 0.65 * Math.max(0, (px * Le + py * Ln + Lu) / len) / Lu;
            }
            const j = Math.round((v * 1000 - minM) / stepM), k3 = 3 * (wet ? Math.max(0, Math.min(zero - 1, j)) : Math.min(top, Math.max(zero, j)));
            const o = 4 * i, seenM = seenAt(wet, lake, v, depthM, t);
            if (colorAt) colorAt(out, o, x, y, wet, kk, k3, v, wat ? wat[i] : 0, depthM, seenM, a);
            else if (lake) { paintLake(out, o, lut, lake, depthM, kk, L, k3, seenM, a); continue; }
            else if (wet && see) paintSea(out, o, sc.sand, L, k3, kk, seenM, a);
            else { out[o] = Math.min(255, L[k3] * kk); out[o + 1] = Math.min(255, L[k3 + 1] * kk); out[o + 2] = Math.min(255, L[k3 + 2] * kk); out[o + 3] = 255; }
            if (lit && !(colorAt && lake)) paintLittoral(out, o, lit, i, wet, a, kk, pxKm, sc);
        }
    }
    if (seaImage) {
        // (the glint: the sea — and the lakes)
        const SW = seaWidth, SH = SW >> 1, f = W / SW;
        for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
            const i = Math.min(H - 1, Math.floor((y + 0.5) * f)) * W + Math.min(W - 1, Math.floor((x + 0.5) * f));
            const v = sea[i] || (wat && (wat[i] === 1 || wat[i] === 2)) ? 255 : 0, o = 4 * (y * SW + x);
            seaImage[o] = seaImage[o + 1] = seaImage[o + 2] = v; seaImage[o + 3] = 255;
        }
    }
}

/**
 * Paint a window of the planet (fine-detail.js fineWindow: its heights, sea and lakes, `win` {W, x0, y0, w, h} — W the
 * full width it is a window of) onto an RGBA image `out` (w × h), as paintFinished paints the whole planet: the palette,
 * the hillshade from the same light, the lakes, `colorAt` (a climate layer's or the Satellite's colours, asked for at
 * the window's place on a W-wide planet). `rows` [y0, y1]: only those rows of the window painted — a tile a band at a
 * time within the frame's budget (view/planet-view.js paintTileBase).
 */
export function paintWindow(fw, win, out, lut, { exaggeration = 20, lakes = false, colorAt = null, shaded = true, rows = null } = {}) {
    const { W, x0, y0, w, h } = win, HE = W >> 1, { h: hh, sea, wat, lev = null } = fw, L = lut.rgb, { minM, stepM, zero } = lut, top = lut.n - 1;
    const pxKm = 2 * Math.PI * 6371 / W, Le = -0.5, Ln = 0.5, Lu = Math.SQRT1_2, see = blueSea(lut);
    // (the shore distance the window was drawn with — on its margin grid, so tiles agree — else the window's own)
    const shore = fw.shore ?? (fw.shore = shoreOf({ sea, wat: lakes ? wat : null }, W, y0, h));
    const lit = fw.lit && (colorAt ? colorAt.shoreline : see) ? fw.lit : null;   // (the shore's own colours, littoral.js)
    const sc = colorAt ? LITTORAL.rgb : shoreColours(lut);                          // (… in the palette's own: shore-colours.js)
    // (fork) the picture's exaggeration at every level: the fine detail's slopes fall gently (fine-ladder.js LADDER), so the
    // shading of the broad forms stays the world map's and the finer ones join it. (Lowered as the pixels shrank, the
    // picture's forms faded to flat and only the finest detail shaded: a uniform crinkle up close.)
    for (let y = rows ? rows[0] : 0, yEnd = rows ? rows[1] : h; y < yEnd; y++) {
        const Y = Math.min(HE - 1, Math.max(0, y0 + y)), cl = Math.max(0.05, Math.cos(((Y + 0.5) / HE - 0.5) * Math.PI)), up = Math.max(0, y - 1) * w, dn = Math.min(h - 1, y + 1) * w;
        for (let x = 0; x < w; x++) {
            const i = y * w + x, v = hh[i], wet = sea[i], lake = lakes && wat && !wet ? wat[i] : 0, depthM = lake ? lakeDepthM(lev, i, v) : 0;
            const t = wet || lake ? shoreT(shore[i], pxKm) : 1, a = wet || lake ? shoreOpacity(t) : 0;
            let kk = 1;
            if (shaded && (lut.shaded || colorAt)) {
                const ex = exaggeration * underWater(a);
                const ge = (hh[y * w + Math.min(w - 1, x + 1)] - hh[y * w + Math.max(0, x - 1)]) / ((x > 0 && x < w - 1 ? 2 : 1) * pxKm * cl), gn = (hh[up + x] - hh[dn + x]) / ((y > 0 && y < h - 1 ? 2 : 1) * pxKm);
                const px = -ex * ge, py = -ex * gn, len = Math.sqrt(px * px + py * py + 1);
                kk = 0.35 + 0.65 * Math.max(0, (px * Le + py * Ln + Lu) / len) / Lu;
            }
            const j = Math.round((v * 1000 - minM) / stepM), k3 = 3 * (wet ? Math.max(0, Math.min(zero - 1, j)) : Math.min(top, Math.max(zero, j)));
            const o = 4 * i, seenM = seenAt(wet, lake, v, depthM, t);
            if (colorAt) colorAt(out, o, ((x0 + x) % W + W) % W, Y, wet, kk, k3, v, lakes && wat ? wat[i] : 0, depthM, seenM, a);
            else if (lake) { paintLake(out, o, lut, lake, depthM, kk, L, k3, seenM, a); continue; }
            else if (wet && see) paintSea(out, o, sc.sand, L, k3, kk, seenM, a);
            else { out[o] = Math.min(255, L[k3] * kk); out[o + 1] = Math.min(255, L[k3 + 1] * kk); out[o + 2] = Math.min(255, L[k3 + 2] * kk); out[o + 3] = 255; }
            if (lit && !(colorAt && lake)) paintLittoral(out, o, lit, i, wet, a, kk, pxKm, sc);
        }
    }
}

// ── lakes and rivers (plans/V2_FINISH_PLAN.md R2): lakes water you see into, over their bed (lake-water.js), rivers blue
// lines tapering with their discharge, seasonal ones dashed, those dry most of the year dotted; or coloured by their regime ──
const PAN_RGB = [226, 220, 204], deepRgb = [0, 0, 0], bedRgb = [0, 0, 0];
/** A lake pixel's depth (m): its level less its ground (v, km); ∞ on a picture without its lakes' levels. */
const lakeDepthM = (lev, i, v) => (lev && lev[i] === lev[i] ? Math.max(0, 1000 * (lev[i] - v)) : Infinity);
/** A lake pixel into out[o…]: a salt pan pale salt; open water its bed — the palette's land colour at the bed's
 *  height (k3, on the land's side), shaded — seen through the depth shown (seenM), over its deep colour at its own. */
function paintLake(out, o, lut, kind, depthM, kk, L, k3, seenM, a) {
    if (kind === 3) { out[o] = PAN_RGB[0] * kk; out[o + 1] = PAN_RGB[1] * kk; out[o + 2] = PAN_RGB[2] * kk; out[o + 3] = 255; return; }
    const zero3 = 3 * lut.zero, b = k3 < zero3 ? zero3 : k3;
    bedRgb[0] = L[b] * kk; bedRgb[1] = L[b + 1] * kk; bedRgb[2] = L[b + 2] * kk;
    lakeMix(out, o, deepLakeRgb(lut, depthM, kind === 2, kk, deepRgb), bedRgb, seenM, kind === 2, undefined, a);
}
/** A sea pixel into out[o…], in a palette whose sea is blue: its depth colour (k3, at its own depth) over its bed — the
 *  sea's sand `s` (the palette's own, shore-colours.js), shaded — seen through the depth shown (seenM), the sea's water
 *  (shore-ramp.js SHORE.kSea), the water's share `a` (shoreOpacity). (The bed was the palette's lowest land: a green
 *  smear kilometres out from every coast up close, the owner, 2026-11-20: "wtf is this?" — a sea floor is sediment,
 *  not grass; under clear water it reads turquoise, as the Satellite's.) */
function paintSea(out, o, s, L, k3, kk, seenM, a) {
    deepRgb[0] = L[k3] * kk; deepRgb[1] = L[k3 + 1] * kk; deepRgb[2] = L[k3 + 2] * kk;
    bedRgb[0] = s[0] * kk; bedRgb[1] = s[1] * kk; bedRgb[2] = s[2] * kk;
    lakeMix(out, o, deepRgb, bedRgb, seenM, false, SHORE.kSea, a);
}
const lakeCache = new Map();
/** A lake's colour as the Terrain view draws it (fresh, salt, a pan) in a palette — for the exports' rivers-and-lakes layer. */
export const lakeColor = (lut, kind) => (kind === 3 ? PAN_RGB : lakeRgb(lut, kind));
/** A lake's colour in a palette: its water at ~150 m deep (fresh), turned toward teal (salt). */
function lakeRgb(lut, kind) {
    const key = `${lut.minM}|${lut.rgb[0]}|${lut.rgb[3 * (lut.zero - 15)]}|${kind}`;
    if (!lakeCache.has(key)) {
        const j = 3 * Math.max(0, lut.zero - 15), c = [lut.rgb[j], lut.rgb[j + 1], lut.rgb[j + 2]];
        // (a palette whose sea is not blue — Grey, Heightmap — still gets water-coloured lakes)
        const blue = c[2] > c[0] + 20 ? c : [70, 130, 200];
        lakeCache.set(key, kind === 2 ? [blue[0] * 0.6 + 40, blue[1] * 0.75 + 55, blue[2] * 0.7 + 25] : blue);
    }
    return lakeCache.get(key);
}

/** The finished picture's height (m) and lake kind at a point of the map (u, v as river-draw.js riverAt). */
export function finishedAt(fin, u, v) {
    const r = fin.raster, i = Math.min(r.h - 1, Math.floor(v * r.h)) * r.w + Math.min(r.w - 1, Math.floor(u * r.w));
    const water = r.water?.[i] ?? 0, depthM = water && r.waterLevel ? Math.max(0, r.waterLevel[i] - r.heightM[i]) : null;
    return { heightM: r.heightM[i], ocean: r.ocean[i], water, depthM };
}
