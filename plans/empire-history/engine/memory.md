# Memory: a whole run to 1450 CE in one tab

**Why (owner, 2026-12-02):** the tab died with Chrome's "Out of Memory" about 3,000 years short of 1450 CE, after two
earlier fixes (`470df76` keyframes, `fdb0688` loading a kept run). Rewriting the engine in Rust or WASM is not the
answer: the state is already flat typed arrays, so a port changes neither its size nor how much the run keeps. A
32-bit WASM heap is also capped at 4 GB and never shrinks. The problem is **what grows with the years**: the page and its
workers all share one renderer process and one memory limit, and several parts keep every month of the run in RAM.
`playback.md` already planned the film in IndexedDB "with a RAM window around the playhead"; this plan builds it.

**The aim:** the whole tab (page, history worker and helpers) stays under **2 GB** at 1450 CE on the 1.4M-cell world.
Its size should level off as the run goes on rather than climb with the years.

**The rule for every step:** only the film, the page's copies and the readout's records change how they are stored.
**The state does not:** narrowing a state field changes the history, so kept runs stop matching and `check-history`
hashes move. Every step here keeps the same history, bit for bit.

## What the run holds

| Part | Where | Grows with | Note |
|---|---|---|---|
| The state, per barony | worker (shared with helpers) | nothing | Fixed for the run |
| The land (`L`: about 15 grids and the climate) | page, **and a copy in the worker** | nothing | Copied to the worker (not moved) and held there for the whole run, though only the cut reads it |
| The planet itself (mesh, climate, views, Three.js) | page | nothing | The baseline under everything; not yet measured |
| The realm arrays (`st.R`, ~40 fields) | worker (shared) | realms ever made (100,007 by year 2,000 on seed 2) | Ids are never reused; doubled on growth |
| The film, whole | **worker** (`h.film`) | months × changes | 8 bytes a change; `List` doubles: up to 2× slack, 3× while growing |
| The film, whole | **page** (`r.film`) | months × changes | Grows by half: up to 1.5× slack, 2.5× while growing |
| The page's map checks | page (`r.checks`, every `CHECK` = 100 years) | years × (baronies + realms ever made) | Each one is a full `cloneMap` in Int32s, with `liege` sized 2 × realms; may be **hundreds of MB** by the end |
| Each realm's techs (`got`, `seen`) | worker | realms × techs | Plain JS arrays, one per realm |
| `years` (a tally and techs each year) | worker, page | years | A full tally copy each year |
| The chronicle | worker, page | events | 5 ints each |
| A checkpoint (every 15 s with keep on) | worker, briefly | — | `snapshot(st)` copies the whole state, then IndexedDB clones it again: a spike of 2–3× the state |
| A resumed run's film | worker, briefly | the kept run | `findHistory` joins every kept part into one array (the parts and the join at once), then slices pieces to send |
| Arrays the helpers held before a `sync` | helpers | each time an array grows | **Suspect:** a helper blocked in `Atomics.wait` hardly allocates, so it may rarely collect garbage and keep the old shared buffers |

Two limits, not one. Typed arrays' memory sits outside the JS heap, but **plain JS objects and arrays** (`got`, `years`,
the checks' objects, the names) also count against V8's heap for that thread, which is capped at about 4 GB. Growing
parts belong in typed arrays.

None of these sizes has been measured on the world that crashed. Step 1 measures them.

## Steps

**Where it stands (2026-12-02, not yet measured on a long run):**
- **Done:** 1 (`memory()`), 3, 4, 5's packing, 6 (narrow and thinned; not as differences), 7, 9, and 2 in a smaller
  form (below).
- **Step 2 as built:** lists and the realm table grow by half, not double, and with helpers the realm table's new
  arrays are made in shared memory at once (made plain, the pool then copied each into shared memory: three copies of
  the table at once). Growable buffers were left out: element access on them may be slower in the hot loops, and that
  can't be checked without a long run.
- **Step 4 as built:** the pairs keep their record order rather than being grouped by kind and sorted, because the
  names read which barony a realm took first. Each pair is two varints: the kind with the gap from the last index of
  its kind in the month, and the value as the gap from the last value of its kind. On made-up months that is 4.3–5.9
  bytes a change against 8; `check-history.mjs --sizes` prints a real run's figure.
- **Step 5 as built:** full centuries two or more behind the newest, and behind the page's head map, are deflated
  (`CompressionStream`, about 1.8 bytes a change on made-up months) and their bytes let go; scrubbing back unpacks them
  again (`warm`), the page drawing a frame or two later. Spilling them to IndexedDB is left out: deflated, a whole run's
  film should be tens of MB.
- **Step 9 as built:** a checkpoint is written field by field (`snapshotParts`, `keepRunNow`), each field copied into
  one of a few arrays reused and put at once; the head lists the fields. A head kept before still loads.
- **The worker's yearly records** are let go once kept, as the film is.
- **Left out:** 8 (the chronicle and the yearly tallies come to a few tens of MB over a whole run), and 10 (the
  helpers' old buffers: `memory()`'s split by thread will show whether they stay).

1. **Measure first (owner's tab, owner's run).** Add `window.orogenHistory.memory()`. It returns the bytes of each part
   above: the page's parts counted on the page, the worker's sent back on request (a `memory` message, like `techsOf`).
   It also gives `performance.memory`'s JS heap (plain objects, as against buffers), and, since the page is
   cross-origin isolated, `performance.measureUserAgentSpecificMemory()`'s true total, split by page, worker and helpers.
   That split shows the **suspect** above or clears it. The owner reads it every thousand years or so on a run of
   their own; nothing runs a history on its own to check (see the memory notes). The steps below then go in order of
   what the figures show; this order is the expected one.
2. **Grow in place: resizable buffers.** `List`, the realm arrays and the page's film lists sit on a resizable
   `ArrayBuffer` (`new ArrayBuffer(n, { maxByteLength })`), or a growable `SharedArrayBuffer` where the helpers share
   them. Growing then never holds the old array and the new at once: the spike that sank both earlier runs is gone.
   Helpers see a growable shared array grow without a `sync`, which also ends the suspect. Chrome 111+, Firefox 128+,
   Safari 16.4+; elsewhere the copy as now.
3. **The worker lets go.** It drops `L` once the cut is made (only the cut reads it). It forgets the film once it is
   handed on: it reads only the months it has not yet sent or kept, so the film becomes a rolling buffer with a base
   month, and everything before both the last `year` message and the last checkpoint is dropped. A whole copy of the
   film and its slack go.
4. **Pack the film.** Each year's months as one byte block, with an offset per month into it, as the worker sends it,
   the page holds it and IndexedDB keeps it. Within a month the pairs are grouped by kind (holder, liege, culture, mood,
   people, epidemic) and sorted by barony. Each barony is a varint gap from the one before (mostly 1 byte), and each
   value at its own width: mood 1 byte, epidemic bands four to a byte, culture and liege as varints. Holder is a varint
   too, small when it is a realm made recently. About **2–3 bytes a change instead of 8**. `playTo` decodes as it
   plays, front to back, as it reads now. Kept runs in the old pairs are packed as they load.
   - *Owner's call, not in by default:* people as the index of their `POP_STEP` step (log base 1.1 of the count, one
     byte) rather than the exact count. The readout would then show a count up to 5 % off.
5. **The page's film in chunks, the old ones packed further.** One block per century, never one list grown by
   copying. Centuries far from the playhead are packed again with `CompressionStream` (the grouped columns pack well);
   past a budget (e.g. 256 MB of blocks) the oldest go to IndexedDB and come back when scrubbed to. Playing and
   scrubbing near the playhead stay as now.
6. **Smaller map checks.** Each check's mood in a `Uint8Array`, its epidemic bands four to a byte, culture in a
   `Uint16Array` while there are fewer than 65,536 peoples, `liege` only up to the realms made by then (`Rn`, not
   `Rn × 2`). Stored as differences from the check before (like Evolution's `frame-pack.js`), and thinned: one per 100
   years for the last 1,000 years, one per 500 before that, since scrubbing far back can replay a little longer.
7. **Techs as one Int32 each.** `got` becomes one list of month (18 bits: about 140,000 months to 1450 CE) and tech
   (9 bits) in one Int32, chained per realm by a `next` index (the state's linked-list pattern), so about 8 bytes a
   tech gained, not a JS array per realm. `seen` grows by half, in place (step 2).
8. **Small records.** The chronicle's kind goes in 4 bits of another field: 4 ints a record, not 5. Each year's tally
   is kept as its change from the year before, not a full copy.
9. **No spikes when keeping or resuming.** A checkpoint writes the state to IndexedDB array by array, or from one
   snapshot buffer reused, rather than copying the whole state and then cloning it again. A resumed run reads its kept
   parts and hands each on as it is read, rather than joining them all first.
10. **If the helpers still keep old buffers** (step 1 says so and step 2 is not yet in): after a `sync`, each helper
    drops its old mirror at once and allocates a little, so it gets a chance to collect garbage.

Habits, not code: run a long history with DevTools closed, or its console cleared. An object logged to the console is
kept as long as the console shows it, and DevTools' own memory counts toward the tab's.

## Not planned

- **Narrower state fields** (`Float64` to `Float32`, flags as bits): they change the history (the rule above), and the
  state is fixed in size, so they don't touch what grows.
- **Shrinking dead realms' arrays:** the film and the chronicle name them, and at ~300 bytes a realm even 500,000
  realms are ~150 MB, shared once across all threads. Revisit only if step 1 shows otherwise.
- **A port to Rust or WASM:** the reasons are at the top.

## Done when

- A run on the 1.4M-cell world reaches 1450 CE in one tab, with `memory()` read at each millennium, and the
  CHANGELOG records the figures.
- The film plays and scrubs as before, including back to the first month, and a kept run resumes to the same hash
  (`check-history.mjs`).
