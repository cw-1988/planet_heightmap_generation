// The GPU heights' data (gpu-surface.js): everything the WGSL kernel reads, packed into two storage buffers — F (f32)
// and I (i32) — so the shader needs few bindings. Each array is registered under a name; the shader reads it as
// F[o_<name> + i] or I[o_<name> + i], its offset loaded once per invocation from I's header (loadHeader(), made by
// prelude()). Per-frame numbers go in as scalars: s_<name> (f32, from F's header) and n_<name> (i32, from I's header).
// The names come in the order the packing code registers them, the same every frame, so the shader built for the first
// frame (cached by its source) serves the rest; only the offsets and scalars change.
//
// WGSL may assume no NaN or infinity (its floats are "finite math"), so a NaN is packed as NAN_S (a huge negative
// number; the shader tests `v > NAN_T` where JS tests `v === v`) and an infinity as ±BIG.

export const NAN_S = -3.0e38, NAN_T = -1.0e38, BIG = 3.0e38;

/** A number as a WGSL f32 literal. */
export function fl(v) {
    if (v !== v) return `${NAN_S.toExponential()}`;
    if (v === Infinity) return '3.0e38';
    if (v === -Infinity) return '-3.0e38';
    const s = String(Math.fround(v) === 0 ? 0 : v);
    return /[.e]/.test(s) ? s : `${s}.0`;
}

export class Pack {
    constructor() {
        this.fArrays = []; this.iArrays = []; this.names = []; this.fScalars = []; this.iScalars = [];
        this.fLen = 0; this.iLen = 0;
    }
    /** A float array (any typed array or plain array); NaN → NAN_S, ±Infinity → ±BIG. Returns its offset. */
    f(name, arr) {
        const src = arr ?? [], len = src.length, a = new Float32Array(len);
        for (let k = 0; k < len; k++) { const v = src[k]; a[k] = v !== v ? NAN_S : v === Infinity ? BIG : v === -Infinity ? -BIG : v; }
        const off = this.fLen;
        this.fArrays.push(a); this.fLen += a.length; this.names.push(['f', name, off]);
        return off;
    }
    /** An integer array. Returns its offset. */
    i(name, arr) {
        let a = arr;
        if (!(arr instanceof Int32Array)) { const src = arr ?? [], len = src.length; a = new Int32Array(len); for (let k = 0; k < len; k++) a[k] = src[k] | 0; }
        const off = this.iLen;
        this.iArrays.push(a); this.iLen += a.length; this.names.push(['i', name, off]);
        return off;
    }
    /** A per-frame f32 scalar, s_<name>. */
    s(name, v) { this.fScalars.push([name, v !== v ? NAN_S : v === Infinity ? BIG : v === -Infinity ? -BIG : v]); }
    /** A per-frame i32 scalar, n_<name>. */
    n(name, v) { this.iScalars.push([name, v | 0]); }

    /** The two buffers: F = [float scalars, arrays…], I = [offsets…, int scalars, arrays…]; offsets are absolute. */
    build() {
        const fHead = this.fScalars.length, iHead = this.names.length + this.iScalars.length;
        const F = new Float32Array(Math.max(4, fHead + this.fLen)), I = new Int32Array(Math.max(4, iHead + this.iLen));
        this.fScalars.forEach(([, v], k) => { F[k] = v; });
        let o = fHead;
        for (const a of this.fArrays) { F.set(a, o); o += a.length; }
        o = iHead;
        for (const a of this.iArrays) { I.set(a, o); o += a.length; }
        this.names.forEach(([kind, , off], k) => { I[k] = off + (kind === 'f' ? fHead : iHead); });
        this.iScalars.forEach(([, v], k) => { I[this.names.length + k] = v; });
        return { F, I };
    }

    /** The shader's declarations and loadHeader(): one private variable per array offset and scalar. */
    prelude() {
        const decl = [], load = [];
        this.names.forEach(([, name], k) => { decl.push(`var<private> o_${name}: i32;`); load.push(`o_${name} = I[${k}];`); });
        this.iScalars.forEach(([name], k) => { decl.push(`var<private> n_${name}: i32;`); load.push(`n_${name} = I[${this.names.length + k}];`); });
        this.fScalars.forEach(([name], k) => { decl.push(`var<private> s_${name}: f32;`); load.push(`s_${name} = F[${k}];`); });
        return `${decl.join('\n')}\nfn loadHeader() {\n    ${load.join('\n    ')}\n}\n`;
    }
}
