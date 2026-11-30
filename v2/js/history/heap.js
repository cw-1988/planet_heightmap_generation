// A binary min-heap of (key, value) pairs, lifted from the States view's (removed 2026-11-30). Ties pop in a fixed order for
// a fixed sequence of pushes, so every grow built on it is the same on every run.

export class Heap {
    constructor(cap = 1024) { this.k = new Float64Array(cap); this.v = new Int32Array(cap); this.n = 0; }
    push(k, v) {
        if (this.n === this.k.length) { const K = new Float64Array(this.n * 2), V = new Int32Array(this.n * 2); K.set(this.k); V.set(this.v); this.k = K; this.v = V; }
        let i = this.n++;
        const A = this.k, B = this.v;
        while (i > 0) { const p = (i - 1) >> 1; if (A[p] < k || (A[p] === k && B[p] <= v)) break; A[i] = A[p]; B[i] = B[p]; i = p; }
        A[i] = k; B[i] = v;
    }
    /** The smallest pair's value (its key is this.k[0] before the pop). Equal keys pop smallest value first. */
    pop() {
        const A = this.k, B = this.v, top = B[0], n = --this.n, k = A[n], v = B[n];
        let i = 0;
        for (;;) {
            let c = 2 * i + 1;
            if (c >= n) break;
            if (c + 1 < n && (A[c + 1] < A[c] || (A[c + 1] === A[c] && B[c + 1] < B[c]))) c++;
            if (A[c] > k || (A[c] === k && B[c] >= v)) break;
            A[i] = A[c]; B[i] = B[c]; i = c;
        }
        A[i] = k; B[i] = v;
        return top;
    }
    clear() { this.n = 0; }
}
