# Memory: a whole run to 1450 CE in one tab

**Why (owner, 2026-12-02):** the tab died with Chrome's "Out of Memory" about 3,000 years short of 1450 CE, after two
earlier fixes (`470df76` keyframes, `fdb0688` loading a kept run). Rewriting the engine in Rust or WASM is not the
answer: the state is already flat typed arrays, so a port changes neither its size nor how much the run keeps. A
32-bit WASM heap is also capped at 4 GB and never shrinks. The problem is **what grows with the years**: the page and its
workers all share one renderer process and one memory limit, and several parts keep every month of the run in RAM.
`playback.md` already planned the film in IndexedDB "with a RAM window around the playhead"; this plan builds it.

**The aim:** the whole tab (page, history worker and helpers) stays under **2 GB** at 1450 CE on the 1.4M-cell world.
Its size should level off as the run goes on rather than climb with the years.

## What the run holds

| Part | Where | Grows with | Note |
|---|---|---|---|
| The state, per barony | worker (shared with helpers) | nothing | Fixed for the run |
| The realm arrays (`st.R`, ~40 fields) | worker (shared) | realms ever made (100,007 by year 2,000 on seed 2) | Ids are never reused; doubled on growth |
| The film, whole | **worker** (`h.film`) | months × changes | `List` doubles: up to 2× slack, 3× while growing |
| The film, whole | **page** (`r.film`) | months × changes | Grows by half: up to 1.5× slack |
| The page's map checks | page (`r.checks`, every `CHECK` = 100 years) | years × (baronies + realms ever made) | Each one is a full `cloneMap`, with `liege` sized 2 × realms; may be **hundreds of MB** by the end |
| Each realm's techs (`got`, `seen`) | worker | realms × techs | Plain JS arrays, one per realm |
| `years` (a tally and techs each year) | worker, page | years | Small |
| The chronicle | worker, page | events | 5 ints each |
| A checkpoint (every 15 s with keep on) | worker, briefly | — | `snapshot(st)` copies the whole state, then IndexedDB clones it again: a spike of 2–3× the state |
| Arrays the helpers held before a `sync` | helpers | each time an array grows | **Suspect:** a helper blocked in `Atomics.wait` hardly allocates, so it may rarely collect garbage and keep the old shared buffers |

None of these sizes has been measured on the world that crashed. Step 1 measures them.

## Steps

1. **Measure first (owner's tab, owner's run).** Add `window.orogenHistory.memory()`. It returns the bytes of each part
   above: the page's parts counted on the page, the worker's sent back on request (a `memory` message, like `techsOf`).
   With the page cross-origin isolated, `performance.measureUserAgentSpecificMemory()` adds the true total, split by
   page, worker and helpers, which shows the **suspect** above (or clears it). The owner reads it every
   thousand years or so on a run of their own; nothing runs a history on its own to check (see the memory notes).
   Fix in order of size; the steps below are the expected order.
2. **The page's map checks get small.** Keep each check's `liege` only up to the realms made by then (`Rn`, not
   `Rn × 2`). Thin the old checks: keep one per 100 years for the last 1,000 years and one per 500 years before that,
   since scrubbing far back replays a little longer and that is fine. Or pack them as differences from the check before.
3. **The worker forgets the film once it is handed on.** The worker reads only the months it has not yet sent or kept.
   The film becomes a rolling buffer with a base month: after each `year` message, and each checkpoint when keep is on,
   everything before both is dropped. Resuming then streams the film from IndexedDB in pieces, as `FILM_PIECE` already
   does, rather than from a copy in RAM. This removes a whole copy of the film and its doubling slack.
4. **The page's film in chunks, the old ones packed.** The page holds the film as one Int32Array per century, never one
   list that grows by copying. Chunks far from the playhead are packed with `CompressionStream` (pairs of small ints
   pack well). Past a budget (e.g. 256 MB of chunks), the oldest go to IndexedDB and come back when scrubbed to.
   Playing and scrubbing near the playhead stay as now.
5. **Techs in typed lists.** `got` becomes one Int32 list of (month, tech) pairs, chained per realm by a `next` index
   (the state's linked-list pattern), and `seen` becomes one array per word that grows by half. That's about 12 bytes a
   tech gained, not a JS array per realm.
6. **Checkpoints without the spike.** Write the state to IndexedDB array by array, or reuse one snapshot buffer, rather
   than copying the whole state and then cloning it again.
7. **If the helpers keep old buffers:** after a `sync`, each helper drops its old mirror at once and does a small
   allocation, so it gets a chance to collect garbage. Or the realm arrays get their full room ahead of time (realms
   made so far × 2 at each sync), so syncs are rare.

Not planned: shrinking the realm arrays for dead realms. The film and the chronicle name them, and at ~300 bytes a
realm even 500,000 realms are ~150 MB, shared once across all threads. Revisit only if step 1 shows otherwise.

## Done when

- A run on the 1.4M-cell world reaches 1450 CE in one tab, with `memory()` read at each millennium, and the
  CHANGELOG records the figures.
- The film plays and scrubs as before, including back to the first month, and a kept run resumes to the same hash
  (`check-history.mjs`).
