// (fork addition) Generate's History overlay (v2/js/history/history-layer.js, GlobeView.setHistoryGrid): the realms of the
// month shown, drawn by the shader over the picture and its zoomed-in tiles, as the plate edits are (piece-glsl.js).
// uHistId: the barony + 1 under each texel of the history's grid (RGB, 0: none; A 255 a river cell, split down the
// river's middle between the banks: histAround; the first row the south) — sent once a
// history; uHistState's first rows (the fill): a texel per barony, RGB its free realm's colour (sRGB), A 255 where it is held (0: no one's);
// its next as many (the hold): a texel per barony, RGB its holder + 1 — both sent again as the month shown moves, a few hundred KB.
// uHistSize: the grid's width and height, the baronies' width and rows. Painted into the picture instead, each new month
// painted every zoomed tile in view again, a few a frame: the tiles showed different years, a patchwork (owner,
// 2026-11-28: "weird grid like fragments"). No loops: the four texels round the place, each side of a border taking the
// place where its texels weigh more (bilinear), so the borders run smooth at any zoom, not in the grid's steps.
// the hold's A: the free realm's flag, 0 none, else 1 + second colour + 10 × pattern (uHistCat, the realms' ten): its
// field the realm's colour, the second colour in one of sixteen patterns (histBand), chosen when the realm first holds
// land and kept for its life (owner, 2026-11-29: the colours as "official flags", more patterns that feel discernible).
// In the Cultures layer (the culture module on) the hold's A is instead 1 + the pattern of the barony's people
// (cultures/README.md, "Seeing cultures"): colour the realm, pattern the people, tone on tone — the pattern a darker
// shade of the realm's own colour, picked by the corners' majority of peoples, so a culture line inside a realm is as
// smooth as a border. There the lines change too: each people's land is outlined all round (coasts and unheld land too), thin (1.5 px), and none between a people and its daughter (the two patterns of one pair), and a realm's
// only where two realms of one colour meet, as the colours already part realms and only the pattern parts peoples (owner, 2026-11-29).
// uHistLines: the Cultures layer's line widths in px, x where two realms of one colour meet, y a people's, both 1.5
// (owner, 2026-11-29: no width control); under 1 px a line fades rather than thins. uHistLineCol: every line's one colour (sRGB) and opacity,
// the card's Line colour and Line opacity, the ink by default (owner, 2026-11-29: not a border in the realm's colour).
// uHistAlpha: the whole overlay's opacity (the card's Opacity slider), 1 by default.
// uHistStripe: x the mode (0 none, 1 flags, 2 cultures), y a pattern cell's size on the ground in km, z the share of
// each cell in the pattern — the History card's Layers choice and sliders, live, mid-run.
// The peoples' names (v2/js/history/names-worker.js lays them, history-names-atlas.js draws their letters), written on
// the land beneath the realms' colours and patterns, which tint them as they tint the land (owner, 2026-11-29: "write the
// culture text below the barony colors"): uHnTex, one byte texture HN_SIDE wide and uHnSize.x rows (the ground's shader
// has sixteen textures at most, so the atlas and the tables share one; history-layer.js namesBack): its first rows the
// letters' atlas, each letter's signed distance to its edge (history-names-atlas.js), mipmapped; from texel uHnOff.x the
// buckets of the ground (uHnSize.zw across and down, the first row the north), each the first of its letters in the list
// and how many; from uHnOff.y the list, the letters' numbers; from uHnOff.z the letters, three texels each: u, v (v from
// the north), its turn, its cell in the atlas, its size in km. uHnSize.y 1 while the names show. uHnInk, uHnHalo: the
// letters' colour and their halo's (linear), map-label over map-halo, as the map's other names. A letter under
// HN_MIN_PX on the screen fades out.
export const HISTORY_GLSL = `uniform sampler2D uHistId, uHistState; uniform vec4 uHistSize; uniform float uHistOn; uniform vec3 uHistInk; uniform vec3 uHistCat[10]; uniform vec3 uHistStripe; uniform vec4 uHistLineCol; uniform vec2 uHistLines; uniform float uHistAlpha;
uniform sampler2D uHnTex; uniform vec4 uHnSize; uniform vec3 uHnOff; uniform vec3 uHnInk, uHnHalo;
const float HN_CELL = 64.0, HN_EM = 44.0, HN_SPREAD = 8.0, HN_SIDE = 1024.0, HN_HALO = 0.07, HN_MIN_PX = 7.0;
vec4 hnBytes(float k) { return floor(texelFetch(uHnTex, ivec2(int(mod(k, HN_SIDE)), int(floor(k / HN_SIDE))), 0) * 255.0 + 0.5); }
float hn24(vec4 b) { return b.r + 256.0 * b.g + 65536.0 * b.b; }
// (how much of a name's letter and of its halo lie here: the bucket's letters, each read in its own frame — the map's
// km east and south of its middle, east squeezed back by its latitude's cosine, turned back by its turn — in its atlas
// cell; the pixel's size in km worked out first, outside the loop, so the derivative stays in uniform control flow)
vec2 histNames(vec2 tc) {
    if (uHnSize.y < 0.5) return vec2(0.0);
    vec2 dt = fwidth(tc); dt.x = min(dt.x, abs(1.0 - dt.x));
    float u = fract(tc.x), v = 1.0 - tc.y, lat = (tc.y - 0.5) * 3.14159265;
    float kmPx = max(max(dt.x * 40030.0 * max(cos(lat), 0.05), dt.y * 20015.0), 1e-4);
    float bk = clamp(floor(v * uHnSize.w), 0.0, uHnSize.w - 1.0) * uHnSize.z + clamp(floor(u * uHnSize.z), 0.0, uHnSize.z - 1.0);
    vec4 e = hnBytes(uHnOff.x + bk);
    float start = hn24(e), cnt = min(e.a, 16.0);
    vec2 res = vec2(0.0);
    for (int j = 0; j < 16; j++) {
        if (float(j) >= cnt) break;
        float gi = hn24(hnBytes(uHnOff.y + start + float(j)));
        vec4 b0 = hnBytes(uHnOff.z + 3.0 * gi), b1 = hnBytes(uHnOff.z + 3.0 * gi + 1.0), b2 = hnBytes(uHnOff.z + 3.0 * gi + 2.0);
        float gu = hn24(b0) / 16777215.0, gv = hn24(b1) / 16777215.0, fs = (b2.r + 256.0 * b2.g) / 16.0;
        if (fs <= 0.0) continue;
        float ang = (b0.a * 256.0 + b2.b) / 65535.0 * 6.28318531, cl = max(0.05, cos((0.5 - gv) * 3.14159265));
        vec4 g0 = vec4(gu, gv, ang, fs), g1 = vec4(b1.a, cl, 0.0, 0.0);
        float du = u - g0.x; du -= floor(du + 0.5);
        vec2 m = vec2(du * 40030.0 * g1.y, (v - g0.y) * 20015.0);
        float ca = cos(g0.z), sa = sin(g0.z);
        vec2 q = vec2(m.x * ca + m.y * sa, -m.x * sa + m.y * ca) / fs;
        if (abs(q.x) > 0.72 || abs(q.y) > 0.72) continue;
        float emPx = fs / kmPx, fade = smoothstep(HN_MIN_PX, HN_MIN_PX * 1.5, emPx);
        if (fade <= 0.0) continue;
        vec2 cell = vec2(mod(g1.x, HN_SIDE / HN_CELL), floor(g1.x / (HN_SIDE / HN_CELL))) * HN_CELL + 0.5 * HN_CELL;
        float tpp = HN_EM / emPx;   // (atlas px a screen px)
        float d = (0.5 - textureLod(uHnTex, (cell + q * HN_EM) / vec2(HN_SIDE, uHnSize.x), clamp(log2(tpp), 0.0, 5.0)).r) * 2.0 * HN_SPREAD;   // (atlas px, + outside)
        float aa = max(tpp, 1e-3);
        float ink = clamp(0.5 - d / aa, 0.0, 1.0), halo = clamp(0.5 - (d - HN_HALO * HN_EM) / aa, 0.0, 1.0);
        res = max(res, vec2(ink, halo) * fade);
    }
    return res;
}
vec2 histIdR(vec2 i) {                                             // (the barony there, and 1 on a river cell)
    i.x = mod(i.x, uHistSize.x); i.y = clamp(i.y, 0.0, uHistSize.y - 1.0);
    vec4 k = floor(textureLod(uHistId, (i + 0.5) / uHistSize.xy, 0.0) * 255.0 + 0.5);
    return vec2(k.r + 256.0 * k.g + 65536.0 * k.b - 1.0, step(127.5, k.a));
}
float histId(vec2 i) { return histIdR(i).x; }
// (the four texels a place takes its barony from, and their weights. A river cell is split down the river's middle,
// each half the bank's barony (owner, 2026-11-29: "cut those left out baronies just in half along their spine"): its
// texels weigh nothing while a bank's is among the four, so the border lies halfway between the banks' texels, on the
// river; where all four are river (a river two cells wide), the four corners of the ring round them, weighed over its
// three texels' span; where those are river too, the cells' own baronies (baronies.js joins each to a bank).)
void histAround(vec2 i, vec2 f, out vec4 id, out vec4 w) {
    vec2 A = histIdR(i), B = histIdR(i + vec2(1.0, 0.0)), C = histIdR(i + vec2(0.0, 1.0)), D = histIdR(i + vec2(1.0, 1.0));
    id = vec4(A.x, B.x, C.x, D.x);
    w = vec4((1.0 - f.x) * (1.0 - f.y), f.x * (1.0 - f.y), (1.0 - f.x) * f.y, f.x * f.y);
    vec4 riv = vec4(A.y, B.y, C.y, D.y);
    if (dot(riv, vec4(1.0)) < 0.5) return;
    vec4 bank = w * (1.0 - riv);
    if (dot(bank, vec4(1.0)) > 0.0) { w = bank; return; }
    vec2 E = histIdR(i - 1.0), F = histIdR(i + vec2(2.0, -1.0)), G = histIdR(i + vec2(-1.0, 2.0)), H = histIdR(i + 2.0);
    vec2 g = (f + 1.0) / 3.0;
    vec4 wo = vec4((1.0 - g.x) * (1.0 - g.y), g.x * (1.0 - g.y), (1.0 - g.x) * g.y, g.x * g.y) * (1.0 - vec4(E.y, F.y, G.y, H.y));
    if (dot(wo, vec4(1.0)) > 0.0) { id = vec4(E.x, F.x, G.x, H.x); w = wo; }
}
// (the fills in the state texture's first uHistSize.w rows, the holders in the next as many: one texture for both,
// a fragment shader having 16 at most)
vec2 histAt(float id, float half_) { return (vec2(mod(id, uHistSize.z), floor(id / uHistSize.z) + half_ * uHistSize.w) + 0.5) / vec2(uHistSize.z, 2.0 * uHistSize.w); }
vec4 histFill(float id) { return id < 0.0 ? vec4(0.0) : textureLod(uHistState, histAt(id, 0.0), 0.0); }
float histHold(float id) {
    if (id < 0.0) return -1.0;
    vec3 k = floor(textureLod(uHistState, histAt(id, 1.0), 0.0).rgb * 255.0 + 0.5);
    return k.r + 256.0 * k.g + 65536.0 * k.b - 1.0;
}
float histStripe(float id) { return id < 0.0 ? 0.0 : floor(textureLod(uHistState, histAt(id, 1.0), 0.0).a * 255.0 + 0.5); }
// (the flags' patterns: how much of the second colour here, 0 or 1 inside the pattern, smoothed over a pixel; q is the
// place on the ground in pattern cells (uHistStripe.y km each), w a pixel in cells, worked out once outside any branch,
// so the derivatives stay in uniform control flow; d the share of the cell in the second colour)
float histCov(float dist, float w) { return 1.0 - smoothstep(-w, w, dist); }
float histLines(float s, float d, float w) { return histCov((abs(fract(s) - 0.5) * 2.0 - d) * 0.5, w); }
float histBox(vec2 c, vec2 b) { vec2 e = abs(c) - b; return length(max(e, 0.0)) + min(max(e.x, e.y), 0.0); }
float histChecks(vec2 q, float w) {
    float tx = abs(fract(q.x) - 0.5) - 0.25, ty = abs(fract(q.y) - 0.5) - 0.25;
    return 0.5 - 0.5 * clamp(tx / w, -1.0, 1.0) * clamp(ty / w, -1.0, 1.0);
}
// (pattern p: 0 lines across, 1 down, 2 and 3 the diagonals, 4 a grid, 5 a diagonal grid, 6 dots, 7 rings, 8 checks,
// 9 lozenges, 10 and 11 waves across and down, 12 and 13 zigzags across and down, 14 plus marks, 15 saltire marks; by
// lat/long km, so they meet at the date line unevenly; where a cell is under a few pixels the pattern fades into the
// two colours' mix)
float histBand(vec2 tc, float p) {
    float lat = (tc.y - 0.5) * 3.14159265, y = tc.y * 3.14159265 * 6371.0, x = fract(tc.x) * 6.2831853 * 6371.0 * cos(lat);
    vec2 q = vec2(x, y) / max(uHistStripe.y, 1.0);
    float w = max(max(fwidth(q.x), fwidth(q.y)), 1e-5), d = uHistStripe.z, mean = d, v;
    vec2 r = vec2(q.x + q.y, q.y - q.x) * 0.70710678, c = fract(q) - 0.5;
    if (p < 0.5) v = histLines(q.y, d, w);
    else if (p < 1.5) v = histLines(q.x, d, w);
    else if (p < 2.5) v = histLines(r.x, d, w);
    else if (p < 3.5) v = histLines(r.y, d, w);
    else if (p < 4.5) { float g = 1.0 - sqrt(1.0 - d); v = max(histLines(q.x, g, w), histLines(q.y, g, w)); }
    else if (p < 5.5) { float g = 1.0 - sqrt(1.0 - d); v = max(histLines(r.x, g, w), histLines(r.y, g, w)); }
    else if (p < 6.5) v = histCov(length(c) - sqrt(d / 3.14159265), w);
    else if (p < 7.5) v = histCov(abs(length(c) - 0.3) - d / (4.0 * 3.14159265 * 0.3), w);
    else if (p < 8.5) { v = histChecks(q, w); mean = 0.5; }
    else if (p < 9.5) { v = histChecks(r, w); mean = 0.5; }
    else if (p < 10.5) v = histLines(q.y + 0.2 * sin(6.2831853 * q.x), d, w * 1.6);
    else if (p < 11.5) v = histLines(q.x + 0.2 * sin(6.2831853 * q.y), d, w * 1.6);
    else if (p < 12.5) v = histLines(q.y + abs(fract(q.x) - 0.5), d, w * 1.4);
    else if (p < 13.5) v = histLines(q.x + abs(fract(q.y) - 0.5), d, w * 1.4);
    else {
        vec2 k = p < 14.5 ? c : vec2(c.x + c.y, c.y - c.x) * 0.70710678;
        float h = d / 2.56;
        v = histCov(min(histBox(k, vec2(0.32, h)), histBox(k, vec2(h, 0.32))), w);
    }
    return mix(v, mean, clamp(w * 4.0 - 1.0, 0.0, 1.0));
}
float histKey(vec4 f) { return f.a < 0.5 ? -1.0 : floor(f.r * 255.0 + 0.5) + 256.0 * floor(f.g * 255.0 + 0.5) + 65536.0 * floor(f.b * 255.0 + 0.5); }
// (the corner whose key weighs most here, and by how much it outweighs the next key: 0 on the border between them)
vec2 histMajority(vec4 k, vec4 w) {
    vec4 s = vec4(dot(w, vec4(equal(k, vec4(k.x)))), dot(w, vec4(equal(k, vec4(k.y)))), dot(w, vec4(equal(k, vec4(k.z)))), dot(w, vec4(equal(k, vec4(k.w)))));
    float top = max(max(s.x, s.y), max(s.z, s.w));
    float win = s.x == top ? 0.0 : s.y == top ? 1.0 : s.z == top ? 2.0 : 3.0;
    float kw = win < 0.5 ? k.x : win < 1.5 ? k.y : win < 2.5 ? k.z : k.w;
    vec4 other = s * (vec4(1.0) - vec4(equal(k, vec4(kw))));
    return vec2(win, top - max(max(other.x, other.y), max(other.z, other.w)));
}
// (a line about 1.5 screen pixels wide along the border where margin m reaches 0)
float histLine(float m) { return 1.0 - clamp(m / max(fwidth(m), 1e-5) - 0.75, 0.0, 1.0); }
// (the same, h pixels to each side of the border before it fades over one: 0.75 the usual line)
float histLineW(float m, float h) { return 1.0 - clamp(m / max(fwidth(m), 1e-5) - h, 0.0, 1.0); }
// (a line px wide: half each side of the border, the last pixel a ramp; thinner than 1 px, fainter)
float histLinePx(float m, float px) { return min(px, 1.0) * histLineW(m, 0.5 * max(px, 1.0) - 1.0); }
vec3 withHistory(vec3 base, vec2 tc) {
    if (uHistOn < 0.5) return base;
    vec2 p = vec2(fract(tc.x), tc.y) * uHistSize.xy - 0.5, i = floor(p), f = p - i;
    vec4 ids, w;
    histAround(i, f, ids, w);
    float a = ids.x, b = ids.y, c = ids.z, d = ids.w;
    vec4 fa = histFill(a), fb = histFill(b), fc = histFill(c), fd = histFill(d);
    vec2 R = histMajority(vec4(histKey(fa), histKey(fb), histKey(fc), histKey(fd)), w);
    vec2 H = histMajority(vec4(histHold(a), histHold(b), histHold(c), histHold(d)), w);
    vec4 fill = R.x < 0.5 ? fa : R.x < 1.5 ? fb : R.x < 2.5 ? fc : fd;
    vec3 lin = pow(fill.rgb, vec3(2.2));   // (linear light: the colours are sRGB)
    // (every line in one colour, the History card's, never the realm's own darkened; its opacity scales them all)
    vec3 lc = pow(uHistLineCol.rgb, vec3(2.2)); float lo = uHistLineCol.a;
    float held = step(0.5, fill.a);
    bool tone = uHistStripe.x > 1.5;
    vec4 pk = vec4(histStripe(a), histStripe(b), histStripe(c), histStripe(d));
    vec2 P = histMajority(pk, w);
    // (the peoples' line: all round each people's land, along the coast and unheld land too (0: no people there), so
    // every people reads as one outlined shape (owner, 2026-11-29: "not only ... when the border another culture but
    // always"); keyed on the pattern's pair (1 + pattern: 1 and 2 one pair, 3 and 4 the next), so a people and its
    // daughter, the other pattern of one pair, draw no line: the pattern's change already parts them)
    vec2 Pc = histMajority(floor((pk + 1.0) * 0.5), w);
    float lineR = histLine(R.y), lineC = histLinePx(Pc.y, uHistLines.y);
    // (fill's A: 129 + the free realm mod 126, so two realms of one colour that touch (all ten round one: rare) still
    // part: a hairline where the realm changes but the colour doesn't)
    vec2 T = histMajority(floor(vec4(fa.a, fb.a, fc.a, fd.a) * 255.0 + 0.5), w);
    float lineSame = histLinePx(T.y, uHistLines.x) * (1.0 - histLine(R.y));
    float px = tone ? P.x : R.x;
    float sc = histStripe(px < 0.5 ? a : px < 1.5 ? b : px < 2.5 ? c : d) - 1.0;
    float band = histBand(tc, tone ? max(sc, 0.0) : floor(max(sc, 0.0) / 10.0));
    vec3 tint = lin;
    if (uHistStripe.x > 0.5 && sc >= 0.0 && held > 0.5) tint = tone ? mix(lin, lin * 0.45, band) : mix(lin, pow(uHistCat[int(mod(sc, 10.0))], vec3(2.2)), band);
    // (the peoples' names, on the land beneath the colours: the colours tint them as they tint the land)
    vec2 nm = histNames(tc);
    vec3 under = mix(mix(base, uHnHalo, 0.85 * nm.y), uHnInk, nm.x);
    vec3 col = mix(under, tint, 0.55 * held);
    // (in the Cultures layer only the peoples are outlined: the colours already part the realms, and a vassal or a
    // realm split from another is no line (owner, 2026-11-29: "only culture outlines"); the one realm line left is
    // where two realms of one colour meet)
    if (tone) col = mix(mix(col, lc, lo * 0.9 * lineC), lc, lo * 0.6 * held * lineSame);
    else col = mix(mix(col, lc, lo * 0.45 * histLine(H.y) * held), lc, lo * 0.85 * lineR);
    // (the whole overlay's opacity, the card's Opacity slider: 0 the land alone)
    return mix(base, col, uHistAlpha);
}`;

/** The uniforms HISTORY_GLSL reads, before any history is sent. */
export function historyUniforms(THREE) {
    return { uHistId: { value: null }, uHistState: { value: null }, uHistSize: { value: new THREE.Vector4(1, 1, 1, 1) }, uHistOn: { value: 0 }, uHistInk: { value: new THREE.Vector3(0.1, 0.1, 0.1) }, uHistCat: { value: Array.from({ length: 10 }, () => new THREE.Vector3(0.5, 0.5, 0.5)) }, uHistStripe: { value: new THREE.Vector3(1, 40, 0.34) }, uHistLines: { value: new THREE.Vector2(1.5, 1.5) }, uHistLineCol: { value: new THREE.Vector4(0.1, 0.1, 0.1, 1) }, uHistAlpha: { value: 1 }, uHnTex: { value: null }, uHnSize: { value: new THREE.Vector4(1, 0, 1, 1) }, uHnOff: { value: new THREE.Vector3() }, uHnInk: { value: new THREE.Vector3(1, 1, 1) }, uHnHalo: { value: new THREE.Vector3(0.004, 0.007, 0.017) } };
}
