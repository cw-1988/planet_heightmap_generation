// The history on a worker thread (playback.md: the sim runs ahead of the playhead). In: { B, pack, seed } (the baronies
// cut on the page, baronies.js, and the loaded pack), or { L, pack, seed } (the land, land.js: the baronies cut here, and
// sent back first as { type: 'baronies', n, owner, graph: { off, to } }, what the page draws them with). Out, once a year of sim: { type: 'year', from, m, people, offsets, frames,
// chronicle, keys }: months [from, m) of the film (offsets into frames, one per month), the chronicle's new records
// (5 ints each, chronicle.js) and any new keyframes, as maps only ({ m, Rn, R: { liege }, bar: { holder } }, what
// film.js mapOf reads; the full ones are dropped, so a whole run stays small); at the end { type: 'done', m, hash }. Phase 1 runs on one worker:
// decide-then-join is in place for more (tick.js), the split comes later.

import { runHistory, stateHash } from './run.js';
import { cutBaronies } from './baronies.js';

const slim = k => (k.bar.people ? { m: k.m, Rn: k.Rn, R: { liege: k.R.liege }, bar: { holder: k.bar.holder } } : k);

self.onmessage = ({ data: { B, L, pack, seed } }) => {
    if (!B) {
        B = cutBaronies(L, pack.knobs);
        self.postMessage({ type: 'baronies', n: B.n, owner: B.owner, graph: { off: B.graph.off, to: B.graph.to } });
    }
    let fromM = 0, fromC = 0, fromK = 0;
    const send = (st, film, keys) => {
        const base = film.off.a[fromM];
        let people = 0;
        for (let b = 0; b < st.n; b++) people += st.bar.people[b];
        self.postMessage({
            type: 'year', from: fromM, m: st.m, people,
            offsets: film.off.a.slice(fromM, st.m).map(o => o - base),
            frames: film.data.a.slice(base, film.data.n),
            chronicle: st.chronicle.a.slice(fromC, st.chronicle.n),
            keys: keys.slice(fromK).map((k, i) => (keys[fromK + i] = slim(k))),
        });
        fromM = st.m; fromC = st.chronicle.n; fromK = keys.length;
    };
    const { st, film, keys } = runHistory(B, pack, { seed, onYear: send });
    if (fromM < st.m) send(st, film, keys);
    self.postMessage({ type: 'done', m: st.m, hash: stateHash(st) });
};
