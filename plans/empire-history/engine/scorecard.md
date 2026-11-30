# The scorecard and the tuner: judging a history without fitting Earth

Part of the [empire history design](../README.md). **Status: decided 2026-11-26.** Numbers are placeholders.

Earth is one draw from a noisy process: without the Black Death, or with one Mongol succession gone the other way, 1450
looks different. Matching Earth's path would fit the noise. But dozens of interacting knobs need something to hold them,
and nobody should tweak them by hand over hundreds of runs. So a history is judged on **patterns that recur across many
places and eras**, on many seeds and several worlds, and a tuner sets the knobs against that.

## Scope

**In:** what is measured, how it is scored, what the tuner may change and how it is kept honest, how runs are made cheap
enough.
**Out:** the mechanisms themselves (each topic's file), the climate's own checks (`tuning/climate/`).

## Rules

### Code the cause, never the pattern (core)

- [ ] No rule in the sim names a pattern it should produce. Lifespans of ~200 years come from the reasons realms age
  (elites outgrowing land, corruption with age, the treasury spiral, the expectation ratchet, split successions), not
  from "after 150 years, collapse is likelier". A realm whose dice went well lasts 600 years.
- [ ] When a pattern misses: (1) the tuner moves knobs inside their ranges; (2) if no setting inside the ranges hits it,
  a **cause is missing**, and that's a design question, not a cap; (3) safety nets only against runaway (like
  `STATELESS_MAX_RANK`), each counted in the report. A net that fires often means step 2.

### Four kinds of check (core)

**1. Health: needs no Earth, runs on any world.** Hard limits: a run that fails one scores zero.

| Check | Fails when |
|---|---|
| Determinism | The same seed gives a different history (compared by the hash of each keyframe) |
| Not frozen | An era passes with almost no wars, splits or new realms |
| No runaway | One realm holds most of a large landmass for longer than `RUNAWAY_YEARS` |
| Every mechanic fires | A mechanic that should fire (plague, famine, revolt, split succession; a new hearth with the foragers module) never does across the seeds |
| Scale invariance | The same world at twice the baronies gives patterns outside each other's spread |
| Safety nets | A net fires more than `NET_BAR` times a run |
| Modules | Turning a module on moves its patterns in the expected direction by a sensible amount, and stays mean-zero ([modules](../modules.md#calibration-each-module-is-mean-zero)) |

**2. Recurring patterns: shapes, not events.** Regularities seen across many independent places, scored on the shape of
each seed's distribution, never on which realm or city:

| Pattern | Source | Measured as |
|---|---|---|
| Realm lifespans fall off exponentially, mean ~2 centuries | Arbesman 2011 (41 empires) | Fitted mean and the fit of an exponential |
| City sizes follow rank–size | Zipf; Rome's world, Song China, medieval Europe | Slope of log size against log rank, ~−1 |
| War sizes follow a power law | Richardson 1948, 1960 | Tail exponent of deaths per war |
| Secular cycles of 2–3 centuries in long-lived realms | Turchin and Nefedov 2009 | Spacing of population peaks and crises |
| Unrest comes back in 2–3 waves after a collapse | Turchin ("fathers and sons") | Revolt counts in the 150 years after a collapse |
| A few giant realms, many small ones | Taagepera | Skew of realm sizes per century |
| Population grows with ceilings and crashes | Malthus; McEvedy and Jones 1978 | Share of centuries with a fall, size of falls |
| Golden ages are stretches, not plateaus | Stability's [calibration](../realms/stability/README.md#calibration-earth-as-a-benchmark) | Count of high-meter stretches per long-lived realm |

**3. Earth's continents as separate experiments.** Eurasia, Africa, the Americas and Oceania developed largely apart,
so they are several samples of what land does. Relative checks, on an Earth import and on synthetic worlds alike:

- [ ] Farming spreads faster along a climate belt than across one (Diamond's axes).
- [ ] Land without big tamable animals reaches states later and without draft animals (foragers module only, below).
- [ ] Small islands stay chiefdoms longer; well-connected regions gain techs sooner than isolated ones (Henrich).

**4. Earth as one draw inside the spread.** On an Earth import, Earth's real numbers must fall **somewhere inside** the
seeds' spread, not at its middle:

- [ ] World population ~200M at 1 CE, ~350–400M at 1450 (~5M at 10,000 BCE with the foragers module only, below).
- [ ] The farming front at ~1 km a year (7–10 farming hearths with the foragers module only, below).
- [ ] Marker techs' first appearance ([tech](../tech/README.md#how-techs-are-earned) `target_year`).
- [ ] Largest realm's share of land per era; largest city per era.

Outside every seed is a fail; anywhere inside is a pass.

### Checks that need the foragers module (decided 2026-11-28)

The core seeds every people at once, all farming ([seeding](../realms/seeding.md)),
with no foragers, no hearths and no wild animals. Four checks score what only the
[foragers module](../modules.md) makes, so they run only when it's on:

| Check | Kind | Why not in the core |
|---|---|---|
| 7–10 farming hearths | Earth | Every seeded people farms: the core has ~12–20 starting points ([seeding](../realms/seeding.md#few-founders-that-branch)), and no hearths after month 0 |
| World population ~5M at 10,000 BCE | Earth | That number is mostly foragers; the core starts with only its seeds (~15 × 500 ≈ 7,500) |
| A new hearth fires | Health (every mechanic fires) | The core has no hearth mechanic |
| Land without big tamable animals reaches states later | Continents | Without wild ranges, every people with pasture can herd |

- [ ] The core keeps the farming front's speed, population at 1 CE and 1450, and every other check.
- [ ] `scorecard.tsv` gets a `module` column (empty means core), like `techs.tsv`.

### Scoring (core)

```
per check C, per batch of seeds:
    value(C)  = the measure, averaged or pooled over seeds
    score(C)  = pass inside [lo, hi]; warn within WARN_MARGIN outside; fail beyond
batch score  = 0 if any health check fails
               else sum over patterns of weight(C) × closeness(value, [lo, hi])   // 1 inside the range, falling outside
```

- [ ] Ranges, never targets: anywhere inside a range scores the same, so nothing is pulled to a point.
- [ ] The report lists every check with pass, warn or fail, its value and range, and every safety net that fired. You
  read it when something is red.
- [ ] The ranges live in `scorecard.tsv` with their source, like the knobs' ranges.

### The tuner (core)

```
per tuning pass (one system, one era):
    knobs   = the pass's knobs, each inside its literature range from the pack (as the climate's PARAM_PRIORS)
    worlds  = an Earth import + synthetic worlds; split into tuning worlds and held-out worlds
    search  = CMA-ES (handles noisy scores) over the knobs, scoring each candidate on SEEDS seeds per tuning world
    accept  = the best candidate only if the held-out worlds score no worse than before
```

- [ ] **Knobs stay inside their ranges.** Each tunable has a literature range in the pack; a knob without one isn't
  tunable.
- [ ] **Held-out worlds catch overfitting.** A candidate that helps the tuning worlds and hurts a held-out one is
  rejected; Earth is never scored alone.
- [ ] **System by system:** stability knobs against lifespans and cycles, tech knobs against marker dates, population
  against the curve and city sizes, war against war sizes. A few knobs per pass, not all of them.
- [ ] **Era by era:** the Neolithic knobs (the seeding, the front, growth; hearths with the foragers module) only need runs to 3,300 BCE; then they freeze and the
  next era is tuned from a saved keyframe.
- [ ] Order: health first; a pass that breaks a health check is thrown away whatever its score.

### Making runs cheap (core)

- [ ] **Small worlds.** By scale invariance, a world with a few thousand baronies should give statistically the same
  patterns as one with 50,000, at a fraction of the cost (target ~30 s a run). The scale-invariance health check proves
  it before the tuner relies on it.
- [ ] **Headless:** the same sim on workers, without the map or film frames.
- [ ] Budget: a tuning pass is an overnight job on a few workers (a few hundred candidates × `SEEDS` × worlds).

### The worlds and where it lives (decided 2026-11-26)

- [ ] **Generate's own worlds, set by a seed and sliders**, frozen in one list (as the climate's
  `tuning/climate/lib/gen-planets.mjs` does), plus an Earth import:

  | World | How it's made |
  |---|---|
  | Pangaea | One continent (`numContinents: 1`) |
  | Scattered continents | Many continents (`numContinents: 7`) |
  | Archipelago | Little land (`landCoverage: 0.1`), the end the climate's set already uses |
  | East–west continent | Screened: at default sliders, the seed whose main landmass runs most east–west |
  | North–south continent | Screened: the seed whose main landmass runs most north–south |
  | Earth | The Earth import |

  Generate has no slider for a continent's direction, so a screen ranks seeds by the main landmass's long axis and keeps
  the two ends: picked, never drawn.
- [ ] **Tuning and held-out worlds.** The tuner tunes on Earth, Pangaea and east–west; scattered, archipelago and
  north–south are held out. Held-out worlds are still scored, so Diamond's axes check sees both directions.
- [ ] **Where it lives:** `tuning/history/` (`node tuning/history/scorecard.mjs [--quick]`, `--tune`), loading worlds
  through the climate's `gen-planets.mjs` (imported, not copied); results and cached runs in `tuning/results/history/`.
  Each world's climate is the shared climate, so the history is judged on the ground the user sees.
- [ ] Runs use a moderate barony count; the scale-invariance health check compares against twice as many.

Not chosen: hand-drawn test continents, like the climate's test planets: they shape land by hand and aren't worlds the
app makes.

## Needs clarifying

- Each range's numbers and each pattern's weight.
- How many seeds make a batch's average steady enough (`SEEDS`, probably 8–16).
- ~~Which synthetic worlds~~ and ~~where it lives~~ (decided 2026-11-26: [Generate worlds, screened where no slider
  fits, in `tuning/history/`](#the-worlds-and-where-it-lives-decided-2026-11-26)).

## Data

| File | Columns |
|---|---|
| `scorecard.tsv` | Check id, kind (health, pattern, continents, Earth), measure, `lo`, `hi`, weight, source, `module` (empty means core) |
| `pack.tsv` | Each tunable's literature range; `RUNAWAY_YEARS`, `NET_BAR`, `WARN_MARGIN`, `SEEDS` |
