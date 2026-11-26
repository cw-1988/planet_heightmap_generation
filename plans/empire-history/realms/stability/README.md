# Stability: why realms hold or break

Part of the [empire history design](../../README.md). Status: **first ideas, being detailed, 2026-11-25.** How a realm
breaks depends on its [structure](../../cultures/structures.md); *whether* it breaks is this file.

> **Core:** the two mood meters with expectations, bands, blame, banners, military presence, the watch and lawlessness, revolts and their
> outcomes, basic succession. **Modules here:**
> traits. **Features here:** conviction (`stability.conviction`), elite numbers (`stability.elite_numbers`), carried
> expectations (`stability.carried_expectations`) (each says what it's like when off in [modules](../../modules.md)).

## Where it stands

| Piece | Status | Missing |
|---|---|---|
| The core: two mood meters with expectations and bands | **Decided** (below) | Weights and half-lives to tune |
| Famine | Named | A food model: people, need, yield, bad harvests in their month |
| Disease | **Its own layer** (decided) | See [disease](../../disease/README.md) |
| War | Named | Casualties, levies, raids; war weariness where the levies come from |
| Taxes and tithes | Through expectations (decided) | See [treasury](../treasury.md) |
| Corruption | Graft grows as conviction fades; zeal for a cause other than the crown's leaks too (see [treasury](../treasury.md)) | Numbers; the cause weights |
| Conviction (replaces elite unity) | **Decided** (below) | Weights; the reform banner's odds |
| Distance | Named | Measured in travel time, not km |
| Mismatch (faith, culture) | Faith formula; cultures drift on the same engine ([cultures](../../cultures/README.md)) | Culture weights |
| Succession | Decided: holders with traits, no actors; semi-random succession | Trait list and weights to tune |
| Band events | Listed | Each event's size and feedback |
| Blame, banners | Listed | Banner sizes to tune |
| Military presence (was "force") | **Decided** (below): a shared sum of bodies × multipliers | Body sizes, `army_reach` |
| The watch and lawlessness | **Decided** (below): crime as the last resort before revolt | Pressure and suppression weights, the lag |
| Stick and carrot | **Decided** (below): complementary, `√(carrot × stick)` | The overshoot costs |
| Revolt outcomes | **Decided** (below): crushed, bought off or won | The odds, each outcome's sizes |
| Resets | **Decided** (below): a reset clears its own mechanic, carries the rest about half | The carry factors |
| Calibration | Benchmarks named, incl. the disintegrative phase | Running it on seeds |

**Depends on:** the [population model](../population.md) (places, growth, attraction, migration) and [food](../food.md) (harvest, stores, shortfall), first ideas.

## Rules for every factor

- **Rates per year, never per tick.** The tick is a month, but each module steps on its own cadence
  ([time](../../engine/time.md#time-a-month-per-tick-played-at-any-speed)), so every factor is a per-year rate with a
  **half-life in years**, applied in closed form over whatever step `Δt` it gets:
  `M ← M·e^(−Δt/τ) + input·τ·(1 − e^(−Δt/τ))`. A history then looks the same whichever step a process uses (the time version of scale invariance).
- **Events happen in their month.** A famine follows a bad harvest, a plague a summer, a campaign the season; each is
  rolled in the month it belongs to.
- **Moods are points.** Each modifier is a signed number of points on a meter from −100 to +100, fading with its own
  half-life; the pack holds the sizes and half-lives.
- **Counted in people and travel time, never in baronies or cells** (scale invariance).

## What it feeds

- **Band events and revolts** (the tables above).
- **The structure's breaking point:** split inheritance, governors breaking away and tributaries revolting all check the
  lords' meters first.
- **Collapse:** when the realm's average meters (weighted by people) sit in unrest, it steps down a tier, puts fragile
  techs at risk, drains skill (see [learning by doing](../../tech/README.md)).
- **Research and trade:** golden and content baronies raise both; restless ones lower them.
- **Faith drift:** folk sects in restless baronies, prophets in unrest, reformers where conviction runs low (see
  [religion](../../religion/README.md)).

The existing stats map onto this: `cohesion` raises the baselines, `admin_reach` sets the distance modifier,
`collapse_resist` damps the shocks from famine, disease and defeat.

## Calibration: Earth as a benchmark

- **How long realms last.** Samuel Arbesman (2011) found the lifespans of 41 ancient empires fall off exponentially,
  with a mean of roughly two centuries. A history's realms should land near that, on a few seeds.
- **Secular cycles** of two to three centuries in big, long-lived states (Turchin).
- **Golden ages** as the upward check: a few stretches per long-lived realm where the meters sit high (Pax Romana, the
  high Tang, the Abbasid golden age), not one long plateau.
- **Peaks of size** in the castle era within Earth's range (Taagepera's measures of empire area over time).
- **The disintegrative phase comes in waves.** A collapse is followed by **two or three waves** of unrest over 50–150
  years, about a generation apart (Turchin's "fathers and sons" rhythm of 40–60 years), not by an instant golden age.
  It comes from the [partial resets](order.md#resets-nothing-wipes-the-slate-clean): elites pruned slowly, an empty treasury,
  resentment carried over, conviction back only with a new group. If a history's crises are single spikes, the carry
  factors or the expectation half-life are too short.

As with the climate: a benchmark, not a target, and tuned within each weight's range in the pack. How these are measured, scored and tuned: [the scorecard](../../engine/scorecard.md).

## Still open

- **Presence:** the size of each body (garrison, castle, army, military order), `army_reach`, and how much the third
  channel (faith, conviction, culture) shrinks `R`.
- **The watch and lawlessness:** the pressure and suppression weights, the lag, and when a bandit lord takes a barony.
  **Piracy**, lawlessness at sea ([order](order.md#piracy-lawlessness-at-sea-core)): `BROKEN_COAST` and `HAVEN_BAR`.
  **Hideouts** as places of their own (a bandit or pirate base on the map, found, raided and cleared) would be a
  specialised later module; the core keeps lawlessness as a number per barony.
- **Stick and carrot:** how fast resentment and the expectation ratchet build when one overshoots.
- **Revolt outcomes:** the crush-or-buy-off odds and each outcome's sizes.
- **Resets:** the carry factor per value (about half to start).
- Choices (reform, confiscate clergy land, convert, raise taxes, move the capital) are **rolls** from the realm's state (a short treasury
  and a rich clergy make confiscation likely), weighted by the holder's traits. Actors who choose come later, if at all.
- ~~Which traits the first version ships with~~ (decided 2026-11-26: born, temperament and earned traits, with age drift; [succession](succession.md#traits-decided-2026-11-26)).
- **Whose cause:** the weights of the causes and `rule_bound` per tech.
- **Conviction:** the two half-lives and the term sizes.
- The population model: see [population](../population.md) for its own open questions.

## Files

| File | What it holds |
|---|---|
| [meters.md](meters.md) | The two mood meters: the people and the lords, expectations, what moves each, bands, blame, banners |
| [order.md](order.md) | Military presence, the watch and lawlessness, stick and carrot, revolt outcomes, resets, structural-demographic theory |
| [factors.md](factors.md) | Famine, disease, war, taxes, corruption and elite overproduction, conviction, distance, mismatch |
| [succession.md](succession.md) | Succession and traits; exclusive and syncretic faiths as different ways to fail |
