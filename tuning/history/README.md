# tuning/history: the empire history's scorecard and tuner

The history's knobs (each a placeholder in its pack, `v2/data/packs/<pack>/pack.tsv`, with the range it may move in) are
never set by hand. They are set here, by a tuner (CMA-ES, each knob kept inside its range) against the scorecard of
`plans/empire-history/engine/scorecard.md`: patterns that recur across many places and eras, on many seeds and several
worlds, never Earth's own path.

**Status: Phase 1 (the walking skeleton).** Nothing is tuned yet. What exists:

- `node v2/tools/check-pack.mjs`: every pack's rows are well formed, inside their ranges, and name modules and knobs
  the code knows.
- `node v2/tools/check-history.mjs`: the scorecard's first health check, determinism (twice the same seed, the chunks
  walked backwards, the empty modules switched on, a replay from a keyframe, the film played to the end, another seed).
- `node v2/tools/run-history.mjs [--seed 2] [--years N] [--every 500]`: one headless run, a census line every few
  hundred years, the chronicle's counts and the speed.

To watch a history: Generate's **History** switch (in the view strip) runs it on the planet shown, in a worker, and plays it over
the globe or any map projection (each free realm with its vassals in one colour; the card has play, speed, a scrub back
over what has run, the census and the chronicle). `view.html` here is the same on a flat map of its own, with a hover
readout: `node v2/tools/history-view-data.mjs [--seed 2] [--cells 160000]` writes its world to `builds/history/`, then
open `tuning/history/view.html` from the local server.

Next, in order: the rest of the health checks (not frozen, no runaway, every mechanic fires, scale invariance), then
the patterns, then the tuner, once the skeleton's stubs give it something worth tuning (build.md: knobs tuned against
the skeleton are expected to be redone).
