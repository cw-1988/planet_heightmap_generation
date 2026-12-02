// (fork addition) Generate's History overlay (v2/js/history/history-layer.js, GlobeView.setHistoryGrid): the realms of the
// month shown, drawn by the shader over the picture and its zoomed-in tiles, as the plate edits are (piece-glsl.js).
// uHistId: the barony + 1 under each texel of the history's grid (RGB, 0: none; the first row the south) — sent once a
// history; uHistState's first rows (the fill): a texel per barony, RGB its free realm's colour (sRGB), A 255 where it is held (0: no one's);
// its next as many (the hold): a texel per barony, RGB its holder + 1 — both sent again as the month shown moves, a few hundred KB.
// uHistSize: the grid's width and height, the baronies' width and rows. Painted into the picture instead, each new month
// painted every zoomed tile in view again, a few a frame: the tiles showed different years, a patchwork (owner,
// 2026-11-28: "weird grid like fragments"). The four texels round the place, each side of a border taking the
// place where its texels weigh more (bilinear), so the borders run smooth at any zoom, not in the grid's steps; in a
// cell a drawn river slices (semi-cells.js), each piece its own barony's, so there the colour changes on the line.
// the hold's A: the free realm's flag, 0 none, else 1 + second colour + 10 × pattern (uHistCat, the realms' ten): its
// field the realm's colour, the second colour in one of sixteen patterns (histBand), chosen when the realm first holds
// land and kept for its life (owner, 2026-11-29: the colours as "official flags", more patterns that feel discernible).
// In the Cultures layer (the culture module on) the hold's A is instead 1 + the pattern of the barony's people
// (cultures/README.md, "Seeing cultures"): colour the realm, pattern the people, tone on tone — the pattern a darker
// shade of the realm's own colour, picked by the corners' majority of peoples, so a culture line inside a realm is as
// smooth as a border. There the lines change too: each people's land is outlined all round (coasts and unheld land too), thin (1.5 px), and none between a people and its daughter (the two patterns of one pair), and a realm's
// only where two realms of one colour meet, as the colours already part realms and only the pattern parts peoples (owner, 2026-11-29).
// uHistLines: the line widths in px: x the realms' borders (Flags and None, 3.5), w the realms' lines over the peoples'
// patterns (the Cultures layer: 0, so only the peoples are outlined, but where two realms of one colour meet a line of at
// least 1.5 px still parts them; owner, 2026-11-30: "two sets, one for the pattern style and one for its border style"),
// y a people's (1.5), z between baronies; uHistLines2.x a people's line where its land meets land no realm holds yet
// (uHistLineU its colour and opacity; 1.5 px and 90 %, as the people's own, by default; owner, 2026-11-30: "another set
// for when a border touches a barony that isnt occupied yet"); uHistLines2.y and uHistLineW the same where it meets the
// wild, land too poor for any barony (as the unheld land's by default; owner, 2026-11-30: a foldout of its own for
// "un inhabitable land"), (any layer, 0 by default: none; owner, 2026-11-30, "so i can figure out the shapes"); under
// 1 px a line fades rather than thins. uHistLineR, uHistLineS, uHistLineP, uHistLineB: the realms' borders', the realms'
// lines over the patterns, the peoples' and the baronies'
// lines' colours (sRGB) and opacities, each kind's own foldout on the card (owner, 2026-11-30: "2 sliders. one for width
// and the other for opacity, and also add a color picker"), the ink by default (owner, 2026-11-29: not a border in the
// realm's colour). A realm's line where it is only a vassal's (the holder's) is drawn at about half its opacity.
// uHistAlpha: the whole overlay's opacity (the card's Opacity slider), 1 by default. uHistFill: how solid the main
// colour (the peoples' with Cultures, the realms' with Flags) lies over the land, its own foldout's Opacity: 1 solid, the
// land hidden; 0.55 by default. (It was a fixed 55 %, so at full the land still showed through by almost half; owner,
// 2026-12-02: "why is opacity of the layers not applying fully", then "the main color opacity slider for the peoples")
// The state texture's third row (2026-12-02, the Epidemics layer): R each barony's epidemic band × 85 (0 none, 1 fading,
// 2 passing, 3 raging; film.js sickBand); G, B, A spare. uHistSick: x 1 while the card's Epidemics is on, y the time in
// seconds the mottle drifts by (held still under prefers-reduced-motion). Where an epidemic passes, the land takes a
// slow drifting mottle (histMottle: two layers of noise, about 140 and 60 km, moving apart), greyed and darkened, as
// strong as its band, blended across the corners as the colours are, so an outbreak reads as a wave, never as tiles; a
// texture, not a hue, so it never says a people or a realm.
// uHistPick: the picked realm's outline (the History card's Biggest name, clicked; owner, 2026-12-02), its colour (sRGB,
// map-pick until the card's Picked realm foldout picks another) and its width in px (w; 0 none), uHistPickA its opacity: all round the baronies whose fill A is 255 (history-layer.js marks the
// picked top realm so, in place of its realm key), coasts too, drawn over every other line and at full strength
// whatever the overlay's opacity.
// The Cultures layer now draws mode 3, the other way round (owner, 2026-12-02: "using the patterns for realms, but the
// main color for people"): the fill's RGB is the barony's people's colour (history-layer.js pcolours), the hold's A
// its free realm's flag (1 + second colour + 10 × pattern, as in Flags mode). The peoples' lines are keyed on the
// colour, the realms' lines (uHistLineS, the realm lines set) on the fill's A, the realm key, at their own width and at
// least 1.5 px where two realms of one flag meet; the pattern is drawn in the flag's second colour (chosen apart from the
// colour of most of the realm's people and from its neighbours'), or a shade of the people's colour where the two match. Mode 2 above is kept, unused.
// uHistStripe: x the mode (0 none, 1 flags, 2 cultures (realm colour, people pattern), 3 cultures (people colour,
// realm pattern)), y a pattern cell's size on the ground in km, z the share of
// each cell in the pattern — the History card's Layers choice and sliders, live, mid-run.
// The peoples' names (v2/js/history/names-worker.js lays them, history-names-atlas.js draws their letters), written over
// the realms' colours, patterns and lines at uHnAlpha (the card's People names Opacity; they lay beneath the colours,
// tinted by them (owner, 2026-11-29: "write the culture text below the barony colors"), until a solid colour hid them;
// owner, 2026-12-02: "paint those names on top"): uHnTex, one byte texture HN_SIDE wide and uHnSize.x rows (the ground's shader
// has sixteen textures at most, so the atlas and the tables share one; history-layer.js namesBack): its first rows the
// letters' atlas, each letter's signed distance to its edge (history-names-atlas.js), mipmapped; from texel uHnOff.x the
// buckets of the ground (uHnSize.zw across and down, the first row the north), each the first of its letters in the list
// and how many; from uHnOff.y the list, the letters' numbers; from uHnOff.z the letters, three texels each: u, v (v from
// the north), its turn, its cell in the atlas, its size in km. uHnSize.y 1 while the names show. uHnInk, uHnHalo: the
// letters' colour and their halo's (linear), map-label over map-halo, as the map's other names. A letter under
// HN_MIN_PX on the screen fades out.
export const HISTORY_GLSL = `uniform sampler2D uHistId, uHistState; uniform vec4 uHistSize; uniform float uHistOn; uniform vec3 uHistInk; uniform vec3 uHistCat[10]; uniform vec3 uHistStripe; uniform vec4 uHistLineR, uHistLineS, uHistLineP, uHistLineU, uHistLineW, uHistLineB; uniform vec4 uHistLines, uHistLines2, uHistPat, uHistPick; uniform float uHistAlpha, uHistPickA, uHistFill; uniform vec2 uHistSick;
uniform sampler2D uHnTex; uniform vec4 uHnSize; uniform vec3 uHnOff; uniform vec3 uHnInk, uHnHalo; uniform float uHnAlpha;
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
vec4 histBytes(vec2 t) { return floor(texelFetch(uHistId, ivec2(t), 0) * 255.0 + 0.5); }
float hist24(vec4 b) { return b.r + 256.0 * b.g + 65536.0 * b.b; }
// (a stored barony + 1 as the barony: 0 the sea (-1), 0xFFFFFF wilderness, land no barony holds (-2))
float histCode(float v) { return v > 16777214.5 ? -2.0 : v - 1.0; }
float histId(vec2 i) {
    i.x = mod(i.x, uHistSize.x); i.y = clamp(i.y, 0.0, uHistSize.y - 1.0);
    return histCode(hist24(histBytes(i)));
}
// (the cells the drawn rivers slice, semi-cells.js: a cell's A its faces, 1 uncut; for a cut cell the row uHistSize.y
// above holds its record's first texel (RGB) and its river pieces (A); the records from row 2 × uHistSize.y on, each
// its pieces (u0, v0, u1, v1 bytes, the cell's own coordinates), HIST_LABELS texels of its 16 × 16 samples' faces (two
// a byte, the low half first), and a texel a face, its barony + 1)
const int HIST_SEGS = 24; const float HIST_SIDE = 16.0, HIST_LABELS = 32.0;
vec4 histRec(float t) { return histBytes(vec2(mod(t, uHistSize.x), 2.0 * uHistSize.y + floor(t / uHistSize.x))); }
// (whether the line a–b, in the cell's coordinates, crosses none of the river's pieces in it)
bool histClear(float start, float cnt, vec2 a, vec2 b) {
    vec2 r = b - a;
    for (int k = 0; k < HIST_SEGS; k++) {
        if (float(k) >= cnt) break;
        vec4 e = histRec(start + float(k)) / 255.0;
        vec2 s = e.zw - e.xy, o = e.xy - a;
        float den = r.x * s.y - r.y * s.x;
        if (den == 0.0) continue;
        float t = (o.x * s.y - o.y * s.x) / den, u = (o.x * r.y - o.y * r.x) / den;
        if (t >= 0.0 && t <= 1.0 && u >= 0.0 && u <= 1.0) return false;
    }
    return true;
}
float histLabel(float at, vec2 s) {
    float k = s.y * HIST_SIDE + s.x;
    vec4 b = histRec(at + floor(k / 8.0));
    float v = b[int(mod(floor(k / 2.0), 4.0))];
    return mod(k, 2.0) < 0.5 ? mod(v, 16.0) : floor(v / 16.0);
}
// (the barony under place f (0…1 each way) of cell ci: an uncut cell's own; in a cut cell, the face of the nearest
// sample f sees with no river between, so the colour changes exactly on the drawn line)
float histFace(vec2 ci, vec2 f) {
    ci.x = mod(ci.x, uHistSize.x); ci.y = clamp(ci.y, 0.0, uHistSize.y - 1.0);
    vec4 m = histBytes(ci);
    if (m.a < 1.5) return histCode(hist24(m));
    vec4 rb = histBytes(vec2(ci.x, ci.y + uHistSize.y));
    float start = hist24(rb), cnt = rb.a, lab = -1.0;
    vec2 g = clamp(floor(f * HIST_SIDE), 0.0, HIST_SIDE - 1.0);
    for (int k = 0; k < 9; k++) {
        vec2 o = k == 0 ? vec2(0.0) : k == 1 ? vec2(1.0, 0.0) : k == 2 ? vec2(-1.0, 0.0) : k == 3 ? vec2(0.0, 1.0) : k == 4 ? vec2(0.0, -1.0) : k == 5 ? vec2(1.0, 1.0) : k == 6 ? vec2(-1.0, 1.0) : k == 7 ? vec2(1.0, -1.0) : vec2(-1.0, -1.0);
        vec2 s = g + o;
        if (s.x < 0.0 || s.y < 0.0 || s.x > HIST_SIDE - 1.0 || s.y > HIST_SIDE - 1.0) continue;
        if (histClear(start, cnt, f, (s + 0.5) / HIST_SIDE)) { lab = histLabel(start + cnt, s); break; }
    }
    if (lab < 0.0) lab = histLabel(start + cnt, g);
    return histCode(hist24(histRec(start + cnt + HIST_LABELS + lab)));
}
// (in a cut cell: f's distance to the nearest river piece and the barony across it)
float histAcrossRiver(vec2 ci, vec2 f, out float across) {
    ci.x = mod(ci.x, uHistSize.x);
    vec4 rb = histBytes(vec2(ci.x, ci.y + uHistSize.y));
    float start = hist24(rb), cnt = rb.a, dist = 1e3;
    vec2 q = f;
    for (int k = 0; k < HIST_SEGS; k++) {
        if (float(k) >= cnt) break;
        vec4 e = histRec(start + float(k)) / 255.0;
        vec2 a = e.xy, s = e.zw - e.xy;
        float t = clamp(dot(f - a, s) / max(dot(s, s), 1e-9), 0.0, 1.0);
        vec2 near = a + s * t;
        float dd = length(f - near);
        if (dd < dist) {
            dist = dd;
            vec2 nrm = normalize(vec2(-s.y, s.x));
            q = near - nrm * sign(dot(f - near, nrm) + 1e-9) * 0.02;
        }
    }
    across = histFace(ci, clamp(q, 0.0, 1.0));
    return dist;
}
// (the fills in the state texture's first uHistSize.w rows, the holders in the next as many: one texture for both,
// a fragment shader having 16 at most)
vec2 histAt(float id, float half_) { return (vec2(mod(id, uHistSize.z), floor(id / uHistSize.z) + half_ * uHistSize.w) + 0.5) / vec2(uHistSize.z, 3.0 * uHistSize.w); }
// (a barony's epidemic band, 0…3, from the third row)
float histSick(float id) { return id < 0.0 ? 0.0 : floor(textureLod(uHistState, histAt(id, 2.0), 0.0).r * 255.0 + 0.5) / 85.0; }
vec4 histFill(float id) { return id < 0.0 ? vec4(0.0) : textureLod(uHistState, histAt(id, 0.0), 0.0); }
float histHold(float id) {
    if (id < 0.0) return -1.0;
    vec3 k = floor(textureLod(uHistState, histAt(id, 1.0), 0.0).rgb * 255.0 + 0.5);
    return k.r + 256.0 * k.g + 65536.0 * mod(k.b, 16.0) - 1.0;
}
// (the flag's turn, in 15° steps: the hold's B's high half (the holder takes 20 bits at most))
float histTurn(float id) { return id < 0.0 ? 0.0 : floor(floor(textureLod(uHistState, histAt(id, 1.0), 0.0).b * 255.0 + 0.5) / 16.0); }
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
// (turn: in 15° steps, anticlockwise; 16 to 19 marks in alternating rows (histMark); pattern p: 0 lines across, 1 down, 2 and 3 the diagonals, 4 a grid, 5 a diagonal grid, 6 dots, 7 rings, 8 checks,
// 9 lozenges, 10 and 11 waves across and down, 12 and 13 zigzags across and down, 14 plus marks, 15 saltire marks; by
// lat/long km, so they meet at the date line unevenly; where a cell is under a few pixels the pattern fades into the
// two colours' mix)
// (one mark in a cell, c the place from its middle: 0 a dot, 1 a ring, 2 a plus mark, 3 a saltire mark, 4 a square)
float histMark(vec2 c, float m, float d, float w) {
    if (m < 0.5) return histCov(length(c) - sqrt(d / 3.14159265), w);
    if (m < 1.5) return histCov(abs(length(c) - 0.3) - d / (4.0 * 3.14159265 * 0.3), w);
    vec2 k = m < 2.5 ? c : vec2(c.x + c.y, c.y - c.x) * 0.70710678;
    float h = d / 2.56;
    if (m < 3.5) return histCov(min(histBox(k, vec2(0.32, h)), histBox(k, vec2(h, 0.32))), w);
    return histCov(histBox(c, vec2(0.5 * sqrt(d))), w);
}
float histBand(vec2 tc, float p, float turn) {
    float lat = (tc.y - 0.5) * 3.14159265, y = tc.y * 3.14159265 * 6371.0, x = fract(tc.x) * 6.2831853 * 6371.0 * cos(lat);
    vec2 q = vec2(x, y) / max(uHistStripe.y, 1.0);
    // (the pixel's width from the unturned place, so a turn changing at a border draws no seam; turning keeps the scale)
    float w = max(max(fwidth(q.x), fwidth(q.y)), 1e-5), d = uHistStripe.z, mean = d, v;
    float an = turn * 0.26179939, ca = cos(an), sa = sin(an);
    q = vec2(ca * q.x - sa * q.y, sa * q.x + ca * q.y);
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
    else if (p < 15.5) {
        vec2 k = p < 14.5 ? c : vec2(c.x + c.y, c.y - c.x) * 0.70710678;
        float h = d / 2.56;
        v = histCov(min(histBox(k, vec2(0.32, h)), histBox(k, vec2(h, 0.32))), w);
    } else {
        // (alternating rows: 16 dots and rings, 17 plus marks and dots, 18 rings and saltire marks, 19 squares and plus
        // marks)
        bool odd = mod(floor(q.y), 2.0) > 0.5;
        float m = p < 16.5 ? (odd ? 1.0 : 0.0) : p < 17.5 ? (odd ? 0.0 : 2.0) : p < 18.5 ? (odd ? 3.0 : 1.0) : (odd ? 2.0 : 4.0);
        v = histMark(c, m, d, w);
    }
    return mix(v, mean, clamp(w * 4.0 - 1.0, 0.0, 1.0));
}
// (the meander of the borders, owner 2026-11-30: "similar meandering ... just like the rivers do ... (excluding the
// river borders which should be clean)", then "i wanted believable zones not a weird mosaic": the colour is the majority
// of the four cells round a place, and two cells against two part exactly on a cell's edge, so left alone the borders
// follow the grid. Two cures, both in the history's grid, so the same on the ground at any zoom and any Detail, the
// noise wrapping at the date line:
// - histMeander: the place the four cells are read at is pushed aside by a smooth noise, two octaves (6 and 2.5 cells,
//   up to about 1.3 cells), fading out over two cells round any cell a river slices or the sea (histCalm, read with
//   B-spline weights over the 4 × 4 cells round it, so the fade is smooth), so a border on a river stays on its line;
// - histWobble: inside each cell the four cells' weights are bent by a finer noise (0.6 cells, up to a quarter cell
//   at the cell's middle, none at the cells' centres, so nothing jumps where the four cells change). Safe beside a river
//   too (the cells read are the same; only where between them the border falls moves), so no border runs straight
//   along a cell's edge there either)
float histHash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float histNoise(vec2 p, float per) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    float x0 = mod(i.x, per), x1 = mod(i.x + 1.0, per);
    return mix(mix(histHash(vec2(x0, i.y)), histHash(vec2(x1, i.y)), f.x), mix(histHash(vec2(x0, i.y + 1.0)), histHash(vec2(x1, i.y + 1.0)), f.x), f.y) - 0.5;
}
// (an octave: amplitude a, wavelength s cells, rounded so it wraps at the date line; k sets it apart from the others)
vec2 histOctave(vec2 Pg, float a, float s, float k) {
    float per = max(floor(uHistSize.x / s + 0.5), 1.0);
    vec2 q = Pg * per / uHistSize.x + vec2(k, 0.0);
    return a * vec2(histNoise(q, per), histNoise(q + vec2(0.0, 517.0), per));
}
vec2 histMeander(vec2 Pg) { return histOctave(Pg, 1.8, 6.0, 0.0) + histOctave(Pg, 0.8, 2.5, 31.0); }
vec2 histWobble(vec2 Pg, vec2 f) { return f + histOctave(Pg, 0.5, 0.6, 77.0) * 4.0 * f * (1.0 - f); }
vec4 histSpline(float t) { float t2 = t * t, t3 = t2 * t; return vec4((1.0 - t) * (1.0 - t) * (1.0 - t), 3.0 * t3 - 6.0 * t2 + 4.0, -3.0 * t3 + 3.0 * t2 + 3.0 * t + 1.0, t3) / 6.0; }
float histCalm(vec2 ci) {
    ci.x = mod(ci.x, uHistSize.x); ci.y = clamp(ci.y, 0.0, uHistSize.y - 1.0);
    vec4 m = histBytes(ci);
    return m.a > 1.5 || hist24(m) < 0.5 ? 1.0 : 0.0;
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
// (the same with the pixel's size s given: h pixels to each side before it fades over one)
float histLineS(float m, float s, float h) { return 1.0 - clamp(m / max(s, 1e-5) - h, 0.0, 1.0); }
// (a line px wide: half each side of the border, the last pixel a ramp; thinner than 1 px, fainter)
float histLinePx(float m, float px) { return min(px, 1.0) * histLineW(m, 0.5 * max(px, 1.0) - 1.0); }
// (in a cut cell: where the neighbour other (at distance dist, in cells) differs from id in each layer's key — the
// fill, the holder, the people's pair, the fill's A — the nearest such distance so far)
// (the key a people's line parts: mode 3 the people's colour, else its pattern's pair; and the pattern's own key: mode 3
// the realm's pattern itself, else the pair)
float histFolk(float id) { return uHistStripe.x > 2.5 ? histKey(histFill(id)) : floor((histStripe(id) + 1.0) * 0.5); }
float histPatKey(float id) { return uHistStripe.x > 2.5 ? histStripe(id) + 256.0 * histTurn(id) : floor((histStripe(id) + 1.0) * 0.5); }
void histEdge(float id, float other, float dist, inout vec4 m) {
    if (other == id) return;
    vec4 fi = histFill(id), fo = histFill(other);
    if (histKey(fo) != histKey(fi)) m.x = min(m.x, dist);
    if (histHold(other) != histHold(id)) m.y = min(m.y, dist);
    if (histPatKey(other) != histPatKey(id)) m.z = min(m.z, dist);
    if (floor(fo.a * 255.0 + 0.5) != floor(fi.a * 255.0 + 0.5)) m.w = min(m.w, dist);
}
// (smooth value noise, 0…1, and the epidemics' mottle from two layers of it drifting apart over t seconds)
float histVN(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(histHash(i), histHash(i + vec2(1.0, 0.0)), f.x), mix(histHash(i + vec2(0.0, 1.0)), histHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float histMottle(vec2 tc, float t) {
    float lat = (tc.y - 0.5) * 3.14159265, y = tc.y * 3.14159265 * 6371.0, x = fract(tc.x) * 6.2831853 * 6371.0 * cos(lat);
    vec2 q = vec2(x, y) / 140.0;
    return 0.6 * histVN(q + vec2(0.05, 0.02) * t) + 0.4 * histVN(q * 2.3 + vec2(-0.04, 0.06) * t + 7.1);
}
vec3 withHistory(vec3 base, vec2 tc) {
    if (uHistOn < 0.5) return base;
    // (a screen pixel in cells, worked out first, outside any branch)
    vec2 dt = fwidth(tc); dt.x = min(dt.x, abs(1.0 - dt.x));
    float pxc = max(max(dt.x * uHistSize.x, dt.y * uHistSize.y), 1e-5);
    vec2 Pg = vec2(fract(tc.x), tc.y) * uHistSize.xy, own = floor(Pg), fo = Pg - own;
    own.y = clamp(own.y, 0.0, uHistSize.y - 1.0);
    // (the place the four cells round it are read at, meandered (histMeander) where no river's cell nor the sea is near:
    // calm, the B-spline weight of such cells over the 4 × 4 round it, fades the meander out over two cells)
    vec2 i0 = floor(Pg - 0.5), f0 = Pg - 0.5 - i0;
    vec4 sx = histSpline(f0.x), sy = histSpline(f0.y);
    float calm = 0.0;
    for (int u = 0; u < 4; u++) for (int v = 0; v < 4; v++)
        calm += sx[u] * sy[v] * histCalm(i0 + vec2(float(u) - 1.0, float(v) - 1.0));
    vec2 Pm = Pg + (1.0 - smoothstep(0.0, 0.03, calm)) * histMeander(Pg);
    vec2 i = floor(Pm - 0.5), f = histWobble(Pg, Pm - 0.5 - i);
    // (the four cells round the place, each by its piece nearest the place: a cell the rivers slice gives the piece on
    // the place's side)
    float a = histFace(i, clamp(Pm - i, 0.0, 1.0)), b = histFace(i + vec2(1.0, 0.0), clamp(Pm - i - vec2(1.0, 0.0), 0.0, 1.0));
    float c = histFace(i + vec2(0.0, 1.0), clamp(Pm - i - vec2(0.0, 1.0), 0.0, 1.0)), d = histFace(i + vec2(1.0, 1.0), clamp(Pm - i - vec2(1.0, 1.0), 0.0, 1.0));
    vec4 w = vec4((1.0 - f.x) * (1.0 - f.y), f.x * (1.0 - f.y), (1.0 - f.x) * f.y, f.x * f.y);
    // (the most any margin can change over a pixel: the weights are bilinear in f, so a margin moves at most twice f's
    // own change (f wraps from 1 to 0 where the four cells change, and the margin with it). A margin's fwidth caps at
    // this: where a corner's key jumps (a cut cell read from outside it changes its piece along a straight line from
    // where its river meets its edge), fwidth spiked and drew a hairline along the jump, straight along the grid, where
    // no border is. Owner, 2026-11-30: "still having those weird fragmented grid lines")
    vec2 dfw = fwidth(f); dfw = min(dfw, abs(1.0 - dfw));
    float sMax = 2.0 * (dfw.x + dfw.y) + 1e-6;
    // (a cell a drawn river slices: its pieces (semi-cells) each coloured by its own barony, so the colour changes exactly
    // on the drawn line, meanders in, and the lines run at their true distance from the river and the cell's edges.
    // Owner, 2026-11-30: "use the cell approach, slice it with the river lines")
    bool cut = histBytes(vec2(mod(own.x, uHistSize.x), own.y)).a > 1.5;
    // (in a cut cell, a corner whose nearest place to here lies across a river in this cell weighs nothing: each bank
    // takes its colour from its own side alone, so a border on the river runs on the drawn line and one off it runs as
    // smooth as anywhere; the own cell's corner, here itself, always counts)
    vec4 wc = w, me = vec4(1e3);
    float mb = 1e3;
    if (cut) {
        vec4 rb = histBytes(vec2(mod(own.x, uHistSize.x), own.y + uHistSize.y));
        float start = hist24(rb), cnt = rb.a;
        vec2 o0 = i, o1 = i + vec2(1.0, 0.0), o2 = i + vec2(0.0, 1.0), o3 = i + vec2(1.0, 1.0);
        if (!histClear(start, cnt, fo, o0 + clamp(Pg - o0, 0.0, 1.0) - own)) wc.x = 0.0;
        if (!histClear(start, cnt, fo, o1 + clamp(Pg - o1, 0.0, 1.0) - own)) wc.y = 0.0;
        if (!histClear(start, cnt, fo, o2 + clamp(Pg - o2, 0.0, 1.0) - own)) wc.z = 0.0;
        if (!histClear(start, cnt, fo, o3 + clamp(Pg - o3, 0.0, 1.0) - own)) wc.w = 0.0;
        // (the corners kept, weighed to one again: left as they were, one weak corner alone outweighed nothing, so a
        // margin fell near 0 with one key all round and drew a line, thin straight lines along the grid and dots by the
        // rivers. Owner, 2026-11-30: "sometimes the grid slicers still show"; none kept: all four, as off the rivers)
        float ws = dot(wc, vec4(1.0));
        wc = ws > 1e-4 ? wc / ws : w;
    }
    // (the river's own line: where the bank across is another barony's, at its true distance from the line, read from
    // the rivers of every cut cell round the place, not this cell's alone: read from one cell, a line on a river near a
    // cell's edge was cut off straight along it, and notched where the river crossed one. Owner, 2026-11-30: "alot of
    // fragments like this")
    // (mu, mw: the same for a people's line on a river whose other bank, or this one, is unheld land or the wild, so
    // the line there takes its own set as it does off the rivers; the corners alone never see across a river)
    float id = histFace(own, fo), mu = 1e3, mw = 1e3, mk = 1e3;
    for (int u = 0; u < 2; u++) for (int v = 0; v < 2; v++) {
        vec2 j = i0 + vec2(float(u), float(v));
        if (j.y < 0.0 || j.y > uHistSize.y - 1.0 || histBytes(vec2(mod(j.x, uHistSize.x), j.y)).a < 1.5) continue;
        float across, rd = histAcrossRiver(j, Pg - j, across);
        if (rd < 3.0 * pxc) {
            histEdge(id, across, rd, me);
            if (across != id && across >= 0.0 && id >= 0.0) mb = min(mb, rd);
            if (across != id && (histFill(across).a > 0.999) != (histFill(id).a > 0.999)) mk = min(mk, rd);
            if (across != id && histFolk(across) != histFolk(id)) {
                if (id < -1.5 || across < -1.5) mw = min(mw, rd);
                else if ((id >= 0.0 && histFill(id).a < 0.5) || (across >= 0.0 && histFill(across).a < 0.5)) mu = min(mu, rd);
            }
        }
    }
    vec4 mp = me / pxc;
    vec4 fa = histFill(a), fb = histFill(b), fc = histFill(c), fd = histFill(d);
    vec4 kR = vec4(histKey(fa), histKey(fb), histKey(fc), histKey(fd)), kH = vec4(histHold(a), histHold(b), histHold(c), histHold(d));
    vec4 pk = vec4(histStripe(a), histStripe(b), histStripe(c), histStripe(d));
    // (the peoples' line: all round each people's land, along the coast and unheld land too (0: no people there), so
    // every people reads as one outlined shape (owner, 2026-11-29: "not only ... when the border another culture but
    // always"); keyed on the pattern's pair (1 + pattern: 1 and 2 one pair, 3 and 4 the next), so a people and its
    // daughter, the other pattern of one pair, draw no line: the pattern's change already parts them)
    bool folk = uHistStripe.x > 2.5;
    vec4 kPc = folk ? pk : floor((pk + 1.0) * 0.5);
    // (fill's A: 129 + the free realm mod 126, so two realms of one colour that touch (all ten round one: rare) still
    // part: a hairline where the realm changes but the colour doesn't)
    vec4 kT = floor(vec4(fa.a, fb.a, fc.a, fd.a) * 255.0 + 0.5);
    // (the picked realm: its baronies' fill A is 255)
    vec4 kK = step(vec4(254.5), kT);
    float sK = min(fwidth(histMajority(kK, w).y), sMax);
    // (the lines' scale, a pixel of each margin, from all four corners: worked out whatever the cell, so the derivatives
    // stay in uniform control flow and are smooth across a river; the margins themselves from this side's corners)
    float sR = min(fwidth(histMajority(kR, w).y), sMax), sH = min(fwidth(histMajority(kH, w).y), sMax), sC = min(fwidth(histMajority(kPc, w).y), sMax), sT = min(fwidth(histMajority(kT, w).y), sMax);
    // (the baronies' line: between any two baronies, never along the coast — the sea's corners weigh nothing here)
    vec4 kB = vec4(a, b, c, d), land = step(vec4(0.0), kB);
    float sB = min(fwidth(histMajority(kB, w * land).y), sMax);
    vec4 wl = wc * land;
    vec2 Bm = histMajority(kB, wl / max(dot(wl, vec4(1.0)), 1e-6));   // (weighed to one too: no line where the sea's corners drop out)
    float hb = 0.5 * max(uHistLines.z, 1.0) - 1.0;
    float lineB = min(uHistLines.z, 1.0) * step(1e-4, dot(wc, land)) * max(histLineS(Bm.y, sB, hb), histLineS(mb / pxc, 1.0, hb));
    vec2 R = histMajority(kR, wc), H = histMajority(kH, wc), P = histMajority(pk, wc), Pc = histMajority(kPc, wc), T = histMajority(kT, wc);
    vec4 fill = R.x < 0.5 ? fa : R.x < 1.5 ? fb : R.x < 2.5 ? fc : fd;
    vec3 lin = pow(fill.rgb, vec3(2.2));   // (linear light: the colours are sRGB)
    // (each kind of line in its own colour and opacity, the History card's, never the realm's own darkened)
    vec3 lcR = pow(uHistLineR.rgb, vec3(2.2)), lcS = pow(uHistLineS.rgb, vec3(2.2)), lcP = pow(uHistLineP.rgb, vec3(2.2)), lcB = pow(uHistLineB.rgb, vec3(2.2));
    float held = step(0.5, fill.a);
    bool tone = uHistStripe.x > 1.5;
    float hc = 0.5 * max(uHistLines.y, 1.0) - 1.0, ht = 0.5 * max(uHistLines.x, 1.0) - 1.0;
    float lineR = min(uHistLines.x, 1.0) * max(histLineS(R.y, sR, ht), histLineS(mp.x, 1.0, ht));
    float lineH = min(uHistLines.x, 1.0) * max(histLineS(H.y, sH, ht), histLineS(mp.y, 1.0, ht));
    // (the people's key: in mode 3 its colour (R, mp.x), else its pattern's pair (Pc, mp.z))
    vec2 Pq = folk ? R : Pc;
    float sq = folk ? sR : sC, mq = folk ? mp.x : mp.z;
    float lineC = min(uHistLines.y, 1.0) * max(histLineS(Pq.y, sq, hc), histLineS(mq, 1.0, hc));
    // (the peoples' line where it meets land no realm holds yet: its own set, wherever the line runs between two pieces
    // of land and either is a barony no realm holds, whether a people lives there or not (a barony keeps its people when
    // its realm goes: keyed on the people, the line round such land was the plain one. Owner, 2026-11-30: "the orange
    // line ... borders habitable land"). Found three ways: the border of a second key, unheld land against all else (as
    // wide as either line), this side being unheld land itself (a line between two peoples both on unheld land), and on a
    // river, mu; never along the coast, the sea's own key's border, which keeps the plain people line)
    float wU = uHistLines2.x, hu = 0.5 * max(wU, 1.0) - 1.0, hm = max(hc, hu);
    vec4 kU = land * (1.0 - step(vec4(-0.5), kR));
    vec4 kS = step(vec4(-1.5), kB) * (1.0 - land);
    float sU = min(fwidth(histMajority(kU, w).y), sMax), sS = min(fwidth(histMajority(kS, w).y), sMax);
    vec2 Bh = histMajority(kB, wc);
    int ih = int(Bh.x);
    float unheldHere = step(-0.5, kB[ih]) * (1.0 - step(-0.5, kR[ih]));
    float maskS = histLineS(histMajority(kS, wc).y, sS, hm);
    float maskU = max((1.0 - maskS) * max(histLineS(histMajority(kU, wc).y, sU, hm), unheldHere), histLineS(mu / pxc, 1.0, hm));
    float lineCU = maskU * min(wU, 1.0) * max(histLineS(Pq.y, sq, hu), histLineS(mq, 1.0, hu));
    // (and where it meets the wild, -2, land too poor for any barony: its own set again, by a third key, the wild against
    // all else, and on a river mw. Owner, 2026-11-30: the wild had the people's line of a coast, then "adding another
    // [foldout] for un inhabitable land border would make sense")
    float wW = uHistLines2.y, hw = 0.5 * max(wW, 1.0) - 1.0;
    vec4 kW = 1.0 - step(vec4(-1.5), kB);
    float sW = min(fwidth(histMajority(kW, w).y), sMax);
    float maskW = max(histLineS(histMajority(kW, wc).y, sW, max(hc, hw)), histLineS(mw / pxc, 1.0, max(hc, hw)));
    float lineCW = maskW * min(wW, 1.0) * max(histLineS(Pq.y, sq, hw), histLineS(mq, 1.0, hw));
    lineCU *= 1.0 - maskW;
    lineC *= (1.0 - maskU) * (1.0 - maskW);
    // (over the peoples' patterns: the realms' own set, any realm border at its width, and where two realms of one colour
    // meet at 1.5 px or more, as the colours cannot part them there; the colours' change, whatever the width, masks it)
    float wS = uHistLines.w, hs = 0.5 * max(wS, 1.0) - 1.0, hsame = 0.5 * max(wS, 1.5) - 1.0;
    // (mode 3: the realms' lines on the realm key itself, and the 1.5 px where two realms of one pattern meet, the
    // pattern's change masking it as the colour's does in mode 2)
    float lineRS = min(wS, 1.0) * (folk ? max(histLineS(T.y, sT, hs), histLineS(mp.w, 1.0, hs)) : max(histLineS(R.y, sR, hs), histLineS(mp.x, 1.0, hs)));
    float maskR = folk ? max(histLineS(Pc.y, sC, hsame), histLineS(mp.z, 1.0, hsame)) : max(histLineS(R.y, sR, hsame), histLineS(mp.x, 1.0, hsame));
    float lineSame = max(lineRS, max(histLineS(T.y, sT, hsame), histLineS(mp.w, 1.0, hsame)) * (1.0 - maskR));
    // (where a people's line meets the unheld or the wild, their line wins over the realm's: drawn last on the held side,
    // the realm line covered the unheld one along a held realm's edge, a river too. Where no people's line runs there, the
    // realm line stays. Owner, 2026-11-30: "the orange line here that covers the green line (which shouldnt happen)")
    float peopleS = max(histLineS(Pq.y, sq, hsame), histLineS(mq, 1.0, hsame));
    lineSame *= 1.0 - max(maskU * step(0.01, uHistLineU.a * wU), maskW * step(0.01, uHistLineW.a * wW)) * peopleS;
    float px = folk ? T.x : tone ? P.x : R.x;
    float sc = histStripe(px < 0.5 ? a : px < 1.5 ? b : px < 2.5 ? c : d) - 1.0;
    float band = histBand(tc, tone && !folk ? max(sc, 0.0) : floor(max(sc, 0.0) / 10.0), tone && !folk ? 0.0 : histTurn(px < 0.5 ? a : px < 1.5 ? b : px < 2.5 ? c : d));
    vec3 tint = lin;
    // (the pattern's second colour: the card's Realm pattern colour, or the realm's own, a shade of its colour with the
    // Cultures pattern and its flag's second colour with Flags; uHistPat.a its opacity. Owner, 2026-11-30: "the pattern
    // should also have color and opacity")
    if (uHistStripe.x > 0.5 && sc >= 0.0 && held > 0.5) {
        vec3 second = uHistPat.r >= 0.0 ? pow(uHistPat.rgb, vec3(2.2)) : tone && !folk ? lin * 0.45 : pow(uHistCat[int(mod(sc, 10.0))], vec3(2.2));
        // (mode 3: the realm's flag's second colour; where it is the very colour of the people beneath (a minority people
        // of the realm's ground colour), a shade of it instead, so the pattern never vanishes)
        if (folk && uHistPat.r < 0.0 && distance(second, lin) < 0.02) second = lin * 0.45;
        tint = mix(lin, second, band * uHistPat.a);
    }
    vec3 col = mix(base, tint, uHistFill * held);
    // (the epidemics: their bands blended over the corners, a drifting mottle greying and darkening the land)
    float sk = dot(wc, vec4(histSick(a), histSick(b), histSick(c), histSick(d))) / 3.0;
    float mot = smoothstep(0.35, 0.7, histMottle(tc, uHistSick.y));
    col = mix(col, vec3(dot(col, vec3(0.2126, 0.7152, 0.0722))) * 0.4, uHistSick.x * sk * mix(0.3, 0.85, mot));
    // (in the Cultures layer only the peoples are outlined: the colours already part the realms, and a vassal or a
    // realm split from another is no line (owner, 2026-11-29: "only culture outlines"); the one realm line left is
    // where two realms of one colour meet)
    col = mix(col, lcB, uHistLineB.a * lineB);
    if (tone) col = mix(mix(mix(mix(col, lcP, uHistLineP.a * lineC), pow(uHistLineU.rgb, vec3(2.2)), uHistLineU.a * lineCU), pow(uHistLineW.rgb, vec3(2.2)), uHistLineW.a * lineCW), lcS, uHistLineS.a * held * lineSame);
    else col = mix(mix(col, lcR, 0.53 * uHistLineR.a * lineH * held), lcR, uHistLineR.a * lineR);
    // (the peoples' names, over the colours, the patterns and the lines, at uHnAlpha (the card's People names Opacity).
    // They lay beneath the colours, tinted as the land is, so a solid colour hid them; owner, 2026-12-02: "we should
    // paint those names on top and also have an opacity slider for them")
    vec2 nm = histNames(tc) * uHnAlpha;
    col = mix(mix(col, uHnHalo, 0.85 * nm.y), uHnInk, nm.x);
    // (the whole overlay's opacity, the card's Opacity slider: 0 the land alone)
    // (the picked realm's outline, over everything, whatever the opacity)
    float hk = 0.5 * max(uHistPick.w, 1.0) - 1.0;
    float lineK = min(uHistPick.w, 1.0) * max(histLineS(histMajority(kK, wc).y, sK, hk), histLineS(mk / pxc, 1.0, hk));
    return mix(mix(base, col, uHistAlpha), pow(uHistPick.rgb, vec3(2.2)), uHistPickA * lineK);
}`;

/** The uniforms HISTORY_GLSL reads, before any history is sent. */
export function historyUniforms(THREE) {
    return { uHistId: { value: null }, uHistState: { value: null }, uHistSize: { value: new THREE.Vector4(1, 1, 1, 1) }, uHistOn: { value: 0 }, uHistInk: { value: new THREE.Vector3(0.1, 0.1, 0.1) }, uHistCat: { value: Array.from({ length: 10 }, () => new THREE.Vector3(0.5, 0.5, 0.5)) }, uHistStripe: { value: new THREE.Vector3(1, 40, 0.34) }, uHistLines: { value: new THREE.Vector4(3.5, 1.5, 0, 0) }, uHistLineR: { value: new THREE.Vector4(0.1, 0.1, 0.1, 0.85) }, uHistLineS: { value: new THREE.Vector4(0.1, 0.1, 0.1, 0.6) }, uHistLineP: { value: new THREE.Vector4(0.1, 0.1, 0.1, 0.9) }, uHistLineU: { value: new THREE.Vector4(0.1, 0.1, 0.1, 0.9) }, uHistLineW: { value: new THREE.Vector4(0.1, 0.1, 0.1, 0.9) }, uHistLines2: { value: new THREE.Vector4(1.5, 1.5, 0, 0) }, uHistPat: { value: new THREE.Vector4(-1, 0, 0, 1) }, uHistPick: { value: new THREE.Vector4(1, 1, 1, 0) }, uHistPickA: { value: 1 }, uHistLineB: { value: new THREE.Vector4(0.1, 0.1, 0.1, 0.7) }, uHistAlpha: { value: 1 }, uHistFill: { value: 0.55 }, uHistSick: { value: new THREE.Vector2(0, 0) }, uHnTex: { value: null }, uHnSize: { value: new THREE.Vector4(1, 0, 1, 1) }, uHnOff: { value: new THREE.Vector3() }, uHnInk: { value: new THREE.Vector3(1, 1, 1) }, uHnHalo: { value: new THREE.Vector3(0.004, 0.007, 0.017) }, uHnAlpha: { value: 1 } };
}
