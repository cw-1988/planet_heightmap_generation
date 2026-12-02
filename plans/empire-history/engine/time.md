# Time

Part of the [empire history design](../README.md).

## Time: a month per tick, played at any speed

**The tick is one month, in every era.** Seasons matter everywhere: sowing and harvest, the campaign season, winter
hunger, the plague summer. About 137,000 months from 10,000 BCE to 1,450 CE. (Agreed 2026-11-25; this replaces the
earlier 50/25/20/10-year ticks.)

**How fast it plays is a viewing choice, not a sim choice.** A speed slider: **Auto** (the default: fast until an
event, see [playback](playback.md#auto-speed-fast-until-something-happens-core)), pause after every month, a month every
few seconds, a month a second, a year a second, or as fast as it goes. Fast-forward runs the same months, only without
drawing them, so it lands on exactly the same world.

**Seeded and deterministic.** Every roll is keyed by `hash(seed, year, month, what, who)`, never drawn from a running
stream, so a roll is the same whether you reach that month by playing, fast-forwarding or replaying from a keyframe,
and doesn't depend on the order things run in. The modules are fixed for a run. One live state is kept, not the whole
history. To go back in time the sim keeps **keyframes**, saved to IndexedDB, and replays forward from the nearest
one; they are spaced by compute time, not years (built: `run.js` and the checks keep them; the page's worker and
`run-history.mjs` turn them off, `keyframes: false`, as nothing there replays yet and on a big world they ran the
worker out of memory, 2026-12-02; once replaying from the past is built they go to IndexedDB alone, not memory), and the film scrubs on lighter film frames (see
[playback](playback.md)). The chronicle is kept whole, it is small.

**Each module has its own cadence.** The tick is a month, but a module steps only every `n` months, where `n`
divides 12 (1, 2, 3, 4, 6 or 12), so every cadence lines up at the new year and at every keyframe. Slow things are
rates per year in closed form, as [stability](../realms/stability/README.md) writes them, applied over `Δt` = `n` months, so a
history looks nearly the same at any cadence. Three things keep a slow module from missing what matters:

- **Calendar events fire in their month**, whatever the cadence: sowing, harvest, the start of winter, the new year's
  books. These are dates, not steps.
- **Shocks are applied when they happen.** A lost battle, a famine or a fallen seat adds its modifier to the meters at
  once; the module's next step only lets it fade.
- **Staggered start months.** Modules on the same cadence start in different months, so each month's work is
  about even.

Default cadences (placeholders, in `pack.tsv`): war and campaigns 1 (in season); disease 1 while an outbreak runs,
otherwise 3; food stores 1 (cheap: eat, spoil), yield at harvest; population and migration 3; meters 3; trade 3;
treasury books 12 (pay and war costs charged in the month they fall); faith and culture drift 12; research and tech 12.

Each module's card in Generate's History panel has a **Runs every** slider (built 2026-11-30) over the cadences its
`pack.tsv` row offers (its low and high, 1 to 12 for every built module); it starts at the pack's cadence. A run at
other cadences is a different history (its id hashes the pack), not the same one computed faster.

Modules run **one after another** in the fixed phase order of [modules](../modules.md), and within a module the decide
pass over the baronies (or living realms) is split across **worker threads** (built 2026-11-30): the history's worker
and up to 7 helpers (`v2/js/history/pool.js`, `pool-worker.js`; one fewer than the cores). A pass is cut into chunks
of 1,024, and each thread takes the next chunk not yet taken, so a fast thread takes more and none sits idle while work
is left. The state's arrays are shared memory, so nothing is copied; the threads meet through `Atomics`, with no
message per pass. The passes that can run this way register as jobs (`v2/js/history/jobs.js`): food, population, the
meters, the war hazard, revolt, culture drift, the court share and succession, and at each month's end the check of
which baronies' people the film shows again. The joins stay on the history's worker,
in their fixed order, except the meters' realm sums: each thread adds its chunks into a slot of its own and the slots
are added up per realm, with every term rounded to a multiple of 1/4,096 first, so that the sums are exact and come out
the same in any order. Where the page cannot share memory (not cross-origin isolated) there are no helpers and every
pass runs on the history's worker, with the same result.

Band → tribe → chiefdom → state is Elman Service's typology, a known simplification (societies didn't always climb it in
order). Collapse can step a realm *down* a tier too.

**Knobs:** start era and end era (a later start runs the earlier eras fast in the background so hearths, cultures and
old borders still exist), and the farming front's speed (`FRONT_KM_PER_YEAR`, see
[the farming front](../realms/population.md#the-farming-front-a-wave-of-advance): slow = long-isolated cultures, fast =
a crowded, connected world). "Speed" alone always means the viewing speed.

**Watching:** the history is watched like a playthrough, with the sim running ahead, realms to follow and
notifications that slow the film down: [playback](playback.md).

**The Neolithic plays visibly** (decided 2026-11-26): the slider's default is **Auto**, fast until an event, so the quiet
stretches pass in about a minute and hearths, first chiefdoms and the farming front still slow the film
([auto speed](playback.md#auto-speed-fast-until-something-happens-core)).
