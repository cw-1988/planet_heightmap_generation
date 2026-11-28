// (fork addition) Generate's History overlay (v2/js/history/history-layer.js, GlobeView.setHistoryGrid): the realms of the
// month shown, drawn by the shader over the picture and its zoomed-in tiles, as the plate edits are (piece-glsl.js).
// uHistId: the barony + 1 under each texel of the history's grid (RGB, 0: none; the first row the south) — sent once a
// history; uHistFill: a texel per barony, RGB its free realm's colour (sRGB), A 255 where it is held (0: no one's);
// uHistHold: a texel per barony, RGB its holder + 1 — both sent again as the month shown moves, a few hundred KB.
// uHistSize: the grid's width and height, the baronies' width and rows. Painted into the picture instead, each new month
// painted every zoomed tile in view again, a few a frame: the tiles showed different years, a patchwork (owner,
// 2026-11-28: "weird grid like fragments"). No loops: the four texels round the place, each side of a border taking the
// place where its texels weigh more (bilinear), so the borders run smooth at any zoom, not in the grid's steps.
export const HISTORY_GLSL = `uniform sampler2D uHistId, uHistFill, uHistHold; uniform vec4 uHistSize; uniform float uHistOn; uniform vec3 uHistInk;
float histId(vec2 i) {
    i.x = mod(i.x, uHistSize.x); i.y = clamp(i.y, 0.0, uHistSize.y - 1.0);
    vec3 k = floor(textureLod(uHistId, (i + 0.5) / uHistSize.xy, 0.0).rgb * 255.0 + 0.5);
    return k.r + 256.0 * k.g + 65536.0 * k.b - 1.0;
}
vec2 histAt(float id) { return (vec2(mod(id, uHistSize.z), floor(id / uHistSize.z)) + 0.5) / uHistSize.zw; }
vec4 histFill(float id) { return id < 0.0 ? vec4(0.0) : textureLod(uHistFill, histAt(id), 0.0); }
float histHold(float id) {
    if (id < 0.0) return -1.0;
    vec3 k = floor(textureLod(uHistHold, histAt(id), 0.0).rgb * 255.0 + 0.5);
    return k.r + 256.0 * k.g + 65536.0 * k.b - 1.0;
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
vec3 withHistory(vec3 base, vec2 tc) {
    if (uHistOn < 0.5) return base;
    vec2 p = vec2(fract(tc.x), tc.y) * uHistSize.xy - 0.5, i = floor(p), f = p - i;
    float a = histId(i), b = histId(i + vec2(1.0, 0.0)), c = histId(i + vec2(0.0, 1.0)), d = histId(i + vec2(1.0, 1.0));
    vec4 w = vec4((1.0 - f.x) * (1.0 - f.y), f.x * (1.0 - f.y), (1.0 - f.x) * f.y, f.x * f.y);
    vec4 fa = histFill(a), fb = histFill(b), fc = histFill(c), fd = histFill(d);
    vec2 R = histMajority(vec4(histKey(fa), histKey(fb), histKey(fc), histKey(fd)), w);
    vec2 H = histMajority(vec4(histHold(a), histHold(b), histHold(c), histHold(d)), w);
    vec4 fill = R.x < 0.5 ? fa : R.x < 1.5 ? fb : R.x < 2.5 ? fc : fd;
    vec3 ink = pow(uHistInk, vec3(2.2)), lin = pow(fill.rgb, vec3(2.2));   // (linear light: the colours are sRGB)
    float held = step(0.5, fill.a);
    vec3 col = mix(base, lin, 0.55 * held);
    col = mix(col, mix(lin, ink, 0.3), 0.6 * held * histLine(H.y));
    return mix(col, held > 0.5 ? mix(lin, ink, 0.55) : ink, 0.85 * histLine(R.y));
}`;

/** The uniforms HISTORY_GLSL reads, before any history is sent. */
export function historyUniforms(THREE) {
    return { uHistId: { value: null }, uHistFill: { value: null }, uHistHold: { value: null }, uHistSize: { value: new THREE.Vector4(1, 1, 1, 1) }, uHistOn: { value: 0 }, uHistInk: { value: new THREE.Vector3(0.1, 0.1, 0.1) } };
}
