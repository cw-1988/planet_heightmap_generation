// synth/slopes.js in WGSL: a field's slope at a sim cell (slopeAt), worked out where it is read instead of kept (the
// GPU has no memo between points, and the fit is a dozen neighbours), and the two reads that use it, curveOf and
// curvedRead. A field is an offset into F (o_<name> + cell); NaN is packed as NAN_S, so `v === v` is `v > NAN_T`.
// Needs MESH_WGSL (X3) in the same shader.

export const SLOPES_WGSL = /* wgsl */`
fn sl_v(fo: i32, c: i32) -> f32 { return F[fo + c]; }

/** The slope of field fo at cell c (capped at 1.25 R km per unit for a distance; none for a range read). */
fn sl_grad(fo: i32, c: i32, capped: bool) -> vec3<f32> {
    let P = X3(c); let x = P.x; let y = P.y; let z = P.z; let v = sl_v(fo, c);
    var e = vec3<f32>(0.0, -z, y);
    if (abs(z) < 0.9) { e = vec3<f32>(-y, x, 0.0); }
    e = e / length(e);
    let nv = vec3<f32>(y * e.z - z * e.y, z * e.x - x * e.z, x * e.y - y * e.x);
    var a11 = 0.0; var a12 = 0.0; var a22 = 0.0; var b1 = 0.0; var b2 = 0.0; var count = 0;
    let end = I[o_adjOff + c + 1];
    for (var k = I[o_adjOff + c]; k < end; k++) {
        let q = I[o_adjList + k]; let fq = sl_v(fo, q);
        if (!(fq > NAN_T)) { continue; }
        let dq = X3(q) - P;
        let u = dot(dq, e); let w = dot(dq, nv); let dv = fq - v;
        a11 += u * u; a12 += u * w; a22 += w * w; b1 += u * dv; b2 += w * dv; count++;
    }
    let det = a11 * a22 - a12 * a12;
    if (count < 2 || !(abs(det) > 1e-30) || !(v > NAN_T)) { return vec3<f32>(0.0); }
    var ge = (a22 * b1 - a12 * b2) / det; var gn = (a11 * b2 - a12 * b1) / det;
    let len = sqrt(ge * ge + gn * gn);
    if (capped) { let cap = 1.25 * R_KM; if (len > cap) { ge *= cap / len; gn *= cap / len; } }
    return ge * e + gn * nv;
}

/** The least and most of field fo over cell c and its neighbours. */
fn sl_range(fo: i32, c: i32) -> vec2<f32> {
    var lo = sl_v(fo, c); var hi = lo;
    let end = I[o_adjOff + c + 1];
    for (var k = I[o_adjOff + c]; k < end; k++) { let v = sl_v(fo, I[o_adjList + k]); if (v > NAN_T) { lo = min(lo, v); hi = max(hi, v); } }
    return vec2<f32>(lo, hi);
}

/** The slope term of reading field fo at weights w on cells cs (curveOf). */
fn sl_curveOf(fo: i32, cs: vec3<i32>, w: vec3<f32>) -> f32 {
    let near = min(abs(sl_v(fo, cs.x)), min(abs(sl_v(fo, cs.y)), abs(sl_v(fo, cs.z))));
    if (!(near < 1000.0)) { return 0.0; }
    let A = X3(cs.x); let B = X3(cs.y); let C = X3(cs.z);
    let q = w.x * A + w.y * B + w.z * C;
    let ta = dot(sl_grad(fo, cs.x, true), q - A); let tb = dot(sl_grad(fo, cs.y, true), q - B); let tc = dot(sl_grad(fo, cs.z, true), q - C);
    return (w.x * ta + w.y * tb + w.z * tc) * sm(1000.0, 700.0, near);
}

/** A field read over cells cs with shares ns, each corner carried along its slope within its neighbourhood's range,
 *  blended by k with the plain mean (curvedRead); w: the point's weights on the cells. */
fn sl_curvedRead(fo: i32, cs: vec3<i32>, ns: vec3<f32>, w: vec3<f32>, k: f32) -> f32 {
    let sum = ns.x + ns.y + ns.z;
    if (!(sum > 0.0)) { return 0.0; }
    let fa = sl_v(fo, cs.x); let fb = sl_v(fo, cs.y); let fc = sl_v(fo, cs.z);
    let flat = (ns.x * fa + ns.y * fb + ns.z * fc) / sum;
    if (!(k > 0.0)) { return flat; }
    let A = X3(cs.x); let B = X3(cs.y); let C = X3(cs.z);
    let q = w.x * A + w.y * B + w.z * C;
    let ra = sl_range(fo, cs.x); let rb = sl_range(fo, cs.y); let rc = sl_range(fo, cs.z);
    let ea = min(ra.y, max(ra.x, fa + dot(sl_grad(fo, cs.x, false), q - A)));
    let eb = min(rb.y, max(rb.x, fb + dot(sl_grad(fo, cs.y, false), q - B)));
    let ec = min(rc.y, max(rc.x, fc + dot(sl_grad(fo, cs.z, false), q - C)));
    return flat + k * ((ns.x * ea + ns.y * eb + ns.z * ec) / sum - flat);
}
`;
