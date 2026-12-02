# Modules: build it in pieces, pick the complexity

Part of the [empire history design](README.md). Status: **proposed, 2026-11-25.**

Every mechanic past a small core is a **module** or a **feature** ([the test](#module-or-feature-the-test)): religion
is a module, the treasury another. Modules can be built one at a time, switched off to keep a history simple, or
replaced by a different take on the same idea.

**Modules are fixed for a run.** They're chosen before a history is generated (the pack lists them, and the knobs can
change the list before running) and never switched mid-history. So a module only needs a neutral value for when it's
off, not a way to appear or vanish while the world runs.

## Why it works here

Almost everything in the design already ends up as a **term in a shared sum**: points on the [mood
meters](realms/stability/meters.md#the-core-two-mood-meters), leaks from the [treasury](realms/treasury.md), banners on a
revolt, bodies and multipliers on [military presence](realms/stability/order.md#military-presence-would-they-win), suppression of
[lawlessness](realms/stability/order.md#the-watch-and-lawlessness). A module is mostly a set of terms it adds to those sums, plus whatever state it keeps.
Switching it off removes its terms; nothing else has to know.

## Module or feature: the test

Decided 2026-11-26. Two tiers, so a one-number idea doesn't carry the machinery of a whole economy.

- [ ] **A module** passes all three:
  1. **Own state** the core never needs (faiths, flows, a holder's traits, a hanging volcanic haze).
  2. **Real cost**: heavy compute, or real building work. Bringing its own content that a pack can swap (a traits
     table, a doctrines pack) counts as building work: that is what [replacing a module](#what-every-module-declares)
     is for.
  3. **Reads well off**: the world without it still makes sense.
- [ ] **A feature** is a named rule or theory inside a module or the core ([features](#features-inside-modules)): on or
  off for a run, with an **Off:** line, and nothing else. Something whose only claim is "a reasonable person might reject
  this theory" (a debated reading, a single number) is a feature, not a module.
- [ ] **Decided so far:** traits and climate shocks are modules. Traits keep each holder's traits, bring a table a
  pack can swap and weight nearly every roll; climate shocks keep the hazes and the slow temperature offset, site
  eruptions at the world's own volcanoes, and draw on the timeline.
- [ ] **The elite cluster is three features (decided 2026-11-26).** None passed alone: conviction keeps no state of its
  own (it's derived from the dynasty and faith clocks), corruption is one number on purpose, elite numbers is one corner
  of the core's lords. See [the features](#features-that-were-modules).
- [ ] **A feature can grow into a module** when it gains state and building work of its own. Elite numbers stays a
  feature: its factions are a banner, [the lords out of favour](realms/stability/meters.md#banners-can-they-organise)
  (decided 2026-11-26), not a module.
- [ ] **Expectations is core, with no switch (decided 2026-11-26).** It isn't a rule on the meters but their shape:
  every input with a level (taxes, food, spoils, threat, weariness, safety) is judged against what people are used to,
  and the tax rule, elite numbers and the J-curve rest on it. Off would read badly (a land that was always poor in
  revolt for ever) and need a second calibration. What stays tunable: loss aversion is a pack weight (1 turns it
  off), and conquered baronies keeping their old expectations is a feature, `stability.carried_expectations`
  ([meters](realms/stability/meters.md#expectations-mood-is-actual-minus-expected)).
- [ ] **The rest are modules** (nine): treasury, traits, goods and trade, religion, clergy, culture, disease, climate
  shocks, and foragers (moved out of the core 2026-11-28). The scoping pass is done.

## What every module declares

| Field | Meaning | Example: conviction (a core feature; features declare the same) |
|---|---|---|
| **Requires** | Can't run without these | — |
| **Uses if present** | Gets richer with these; works without them | Religion (the faith clock, the cause leak), treasury (`treasury.corruption`) |
| **Provides** | State or derived values other modules can read | `Z` |
| **Hooks** | The shared sums it adds terms to (below) | The lords' meter (spoils weight), presence (discipline), corruption growth, reform odds |
| **When absent** | The neutral value everyone else reads | `Z = 50`: average, no effect |

**"When absent" is what makes swapping safe.** Additive terms default to 0, multipliers to 1, derived values to an
average. A module that reads `Z` never checks whether conviction is loaded.

**Prefer "uses if present" to "requires".** Conviction runs on the dynasty clock alone (Ibn Khaldun's secular
*asabiyyah*); with religion it also gets the faith clock and the cause leak. Loose links keep the graph easy to cut.

**Replacing a module.** "Provides" names a slot, and one module fills each slot. A simple plague roll and the full
[disease](disease/README.md) model could both fill `disease`; a pack picks one. Food is not a slot: it is core, in one
version (decided 2026-11-26, [food](realms/food.md#food-is-core-in-one-version-decided-2026-11-26)).

## The hooks

The shared sums modules add to, and the fixed order each monthly tick runs them in
([time](engine/time.md#time-a-month-per-tick-played-at-any-speed)). Modules register into a phase; their order within it
never changes a result (they only add terms). A phase runs a module only in the months its cadence comes up.

| Phase | Hooks |
|---|---|
| 1. World | Climate shocks, disease spread, faith and culture drift and spread |
| 2. Land and people | Yield, population, food and famine |
| 3. Economy | Trade flow, `gather`, leaks from `crown_b`, spending, the yearly books, responses to a shortfall |
| 4. Meters | Terms on the people's and lords' meters (`S = baseline + Σ terms`), expectations |
| 5. Events | Band events, banners, presence, the watch and lawlessness, revolts and their outcomes, succession, wars, alliances, treaties and titles |
| 6. Tech | Experience, the tech rolls, spread and loss |

### Decide, then join: the rule every phase follows

So the phases can run on worker threads and still give the same world every time:

1. **Decide, in parallel.** Each barony, realm or army reads only the state as it was at the end of the last phase
   (frozen) and writes only its own row. Anything that touches someone else (people moving out, a plague carried along a
   route, goods shipped, an army stepping into a barony, a claim on a town) is written as an **intent**, not applied.
   Workers never see each other's half-done work, so who finishes first doesn't matter.
2. **Join, in one pass.** The intents are gathered and settled in a fixed order (sorted by id): migrants and goods
   arrive, two armies in the same barony meet and fight, two claims on one place go to the stronger. Then the new state
   is written, and the next phase reads that.

Rolls are keyed (`hash(seed, year, month, what, who)`) and the join order is fixed, so the number of workers changes
only the speed, never the result. This is how simultaneous-turn games resolve their moves.

Where the weight is: per-barony work (yield, food, growth, meters, disease within a barony) is almost all
decide-and-write-yourself, the part that spreads across workers. Spread between baronies (migration, plague, trade,
faith) is what needs a join. War is cheap: a few dozen armies at a time.

## The core (always on)

Baronies and realms, titles and [structures](cultures/structures.md), [seeding](realms/seeding.md) (the founding
peoples at month 0), [population](realms/population.md) (places, growth, attraction, migration) and [food](realms/food.md), the two [mood
meters](realms/stability/meters.md#the-core-two-mood-meters) with expectations, bands, blame, banners and revolts,
military presence, the watch and lawlessness, basic succession (holders
without traits), [war](war/edges.md), basic [diplomacy](diplomacy/README.md) (vassals, titles, alliances, treaties) and the
[tech tree](tech/README.md).

- [ ] **Seeding is core, filling a slot (decided 2026-11-30).** It fails the module test (a world without it has no
  people), so it has no switch; it has its own doc, knob block and code file, and fills the slot "how peoples appear".
  The foragers module is the one thing that can replace it, as a module can replace another in its slot
  ([seeding](realms/seeding.md#where-it-lives-a-core-part-not-a-module)).

## The modules

| Module | Requires | Uses if present | Absent means | Designed in |
|---|---|---|---|---|
| Traits | — | — | Every holder is average | [stability](realms/stability/succession.md#traits-decided-2026-11-26) |
| Goods and trade | — | — | Contact by distance, stretched by the trade techs; no tolls, no trade booms | [economy](economy/goods.md) |
| Treasury | — | Tech (fiscal tools), trade (tolls) | Taxes are a fixed term on the meters; no debt, no bankruptcy, no corruption | [treasury](realms/treasury.md) |
| Religion: faiths and drift | — | Trade (spread), culture | One faith everywhere; no mismatch, no schisms | [religion](religion/README.md) |
| Clergy: an actor across realms | Religion | Treasury | Faiths have no head, land, councils or holy wars | [religion](religion/README.md#the-clergy-an-empire-across-empires-fighting-on-three-fronts) |
| Culture | — | Trade, religion | Each realm keeps its founder's flavour; no drift, no culture banner or mismatch; homage reads only size and reach; the realms keep their flags as the pattern | [cultures](cultures/README.md) |
| Disease | — | Trade | No epidemics | [disease](disease/README.md) |
| Climate shocks | — | — | No volcanic winters or cold centuries | [shocks](world/shocks.md) |
| Foragers (2026-11-28) | Life (wild ranges, wild food) | Culture, climate shocks (the hearth roll's shock) | Every people is [seeded](realms/seeding.md) at the start, all equal, each farming from the start: no forager counts, no push-back, no hearth roll | [population](realms/population.md#people-by-way-of-life-foragers-farmers-herders), [Neolithic](tech/neolithic.md#where-farming-begins-the-hearth-roll-foragers-module) |

### Features that were modules

Decided 2026-11-26 ([the test](#module-or-feature-the-test)). Each is still switched off by name; the presets set them.

| Feature | In | Uses if present | Off | Designed in |
|---|---|---|---|---|
| `stability.conviction` | The core's stability | Religion (the faith clock, the cause leak, reformer and holy-war odds), treasury (corruption's growth) | `Z = 50`: average, no effect | [stability](realms/stability/factors.md#conviction-ibn-khalduns-cycle) |
| `stability.elite_numbers` | The core's lords | Treasury (spoils, office sales) | Spoils per lord stay at what's expected | [stability](realms/stability/factors.md#corruption-and-elite-overproduction) |
| `treasury.corruption` | The treasury | Conviction | `k = 0` | [treasury](realms/treasury.md#money-in) |

Conviction is a core feature that religion plugs into, not a second religion: its dynasty clock runs alone (Ibn
Khaldun's secular *asabiyyah*); religion adds the faith clock and everything that rides on it.

### Two shared sums in detail

| Sum | Core adds | Modules add | Absent module means |
|---|---|---|---|
| **Presence** `presence_b = Σ bodies × Π multipliers` | Garrisons, castles, armies by travel time | Clergy: military orders, temple guards. Treasury: mercenaries (later). Conviction: discipline ×. Traits: *Martial* ×. Corruption: `(1 − k)` ×. Religion, conviction, culture: shrink the revolt's `R` instead | No bodies, multiplier 1, no shrink |
| **The watch** (suppression of lawlessness `L`) | Kin and village, lords' retainers, militia | Treasury: a paid watch. Religion: alms (less need), a moral watch. Conviction: honest officials. Corruption: `(1 − k)` × | Adds nothing |

**Grip is core data, read by two modules (decided 2026-11-29).** How firmly each vassal link holds
([structures](cultures/structures.md#grip-how-firmly-a-link-holds-decided-2026-11-29)) comes from the link's tenure and
the reach, both core. Religion reads it strongly (the [ruler's pull](religion/README.md#the-rulers-pull-grip-and-zeal-decided-2026-11-29)
on his lands' faiths), culture weakly (the court's prestige). With both off nothing reads it. Religion also uses
culture's `cultureGap` to weaken the pull between versions across a culture line; with culture off, that cut is 0.

Only one hard link: **clergy requires religion**. Every other link is "uses if present", so any module can be cut
without breaking another.

## Each module brings its own techs

**Each module lists its own techs, in its own file** (`techs/<module>.tsv`, decided 2026-12-01, replacing one
`techs.tsv` with a `module` column; a long list can be a folder of group files, `techs/<module>/<group>.tsv`, decided
2026-12-02). **Any tech can be learned while the tech module is on, whichever module lists it;
its effects apply only while its own module is on** (decided 2026-12-01). Switching a module off no longer prunes its
techs: Trade off, bronze smelting is still learned so War's bronze weapons can follow, but its trade effects do nothing.
The settings list each module's techs under it, built or not, so a module's gaps show. The rules below now say which
file a tech belongs in.

- **Branches hang off the trunk, never hold it up.** A module's tech may need core techs; a core tech never needs a
  module's tech. Cutting a module prunes leaves and never cuts the trunk. Between modules, a tech may only need techs of
  a module its own module **requires** (a clergy tech can need a religion tech), never one it merely uses.
- **Core techs can still carry a module's effects.** Law code raises `rule_bound`, coinage unlocks the treasury's
  `coin`: these are core techs (law and coins matter without the modules), and the line is ignored when the module is
  off. A tech whose *only* reason is the module goes in the branch.
- **Not every module has something to invent.** Traits and climate shocks have no branch. Where one fits:

| Module | Its branch (examples) |
|---|---|
| Treasury | Funded public debt (decided 2026-11-26); Inspectors (moved in with corruption, 2026-11-26: it also raises `gather`). Banking, bills of exchange, census and tax (with tax farming) and bookkeeping stay core: they also feed trade, contact, armies or research, and their treasury effects are ignored when it's off |
| Religion | — (decided 2026-12-02: a faith earns its institutions as steps of its own, which core techs gate; the tech graph shows them in a Religion lane. See [religion](religion/README.md#steps-earned-over-time)) |
| Clergy | — (decided 2026-11-26: core techs gate its actions; see [religion](religion/README.md#the-clergy-an-empire-across-empires-fighting-on-three-fronts)) |
| Culture | Chancery standard (a written standard and chancery language in one), translation schools (decided 2026-11-26; see [cultures](cultures/README.md#what-slows-and-pulls)) |
| Goods and trade | — (decided 2026-11-26: the trade techs stay core, since they also widen contact for tech spread; the merchant quarter abroad is folded into Merchant colonies and Merchant leagues) |
| Nomads | — (decided 2026-11-26: Mounted warfare, Camel saddle, Composite bow and Frontier walls stay core: they open ways of life and edges, and defend against any raider) |
| Slavery | Debt release (decided 2026-11-26) |
| Disease | Human side only: Herbal lore, Drains and latrines, Medicine, Schools of medicine, Hospitals, Quarantine (the lazaretto folded in; decided 2026-11-26). Aqueducts and Cisterns stay core (they raise towns' size) and still cut water-borne outbreaks. Crop and herd defences are core Food and Animals techs ([disease](disease/README.md#fighting-back-techs-per-host-learned-from-losses)) |

**Features have no branch.** A tech only a feature needs carries the effect as a line that's ignored when the
feature is off: Primogeniture's `elite_growth −` and Civil service exams' `elite_posts +` (elite numbers), Law code's
`rule_bound` (conviction).

**Branches add rolls, not costs.** Each tech rolls on its own ([tech](tech/README.md#how-techs-are-earned)), so a branch
slows nothing in the core; it only adds techs to the frontier. Presets are still tuned with their branches on, like the
meters (below).

## Calibration: each module is mean-zero

Taking a module out must not shift the core. If religion added +10 on average to baronies of a shared faith, removing it
would sink every meter in the world. So each module tunes its terms to roughly **zero on average** and moves only the
spread (shared faith up, mismatch down), or it ships its own baseline offset. Then the core is calibrated alone, and
each module is checked against the same benchmark (realm lifespans, see
[stability](realms/stability/README.md#calibration-earth-as-a-benchmark)) with it on, by the
[scorecard](engine/scorecard.md).

## Features inside modules

A module (or the core) is made of small **features**, one per group of checkboxes in its doc. Each feature has an id
(`war.sack`, `war.feud`), says what the module does without it, and is on or off for a whole run, like modules. That
keeps the model modular down to the small rules, and the docs say what each switch does.

- **Doc format.** Each rule group's heading names its feature: `### Sacking (feature war.sack, default on)`, then the
  checkboxes, then one line "**Off:** what happens instead".
- **A feature is mean-zero** where it can be, like a module (below), so switching it off doesn't shift the rest.
- **A feature may need another** (`war.sack` needs sieges by assault); the pack checker ([`check-pack.mjs`](engine/packs.md)) refuses a run that breaks that.
- **Presets set features too.** Lean turns the extra ones off; Full turns everything on.
- `pack.tsv` lists the features that are on, next to the modules.

## Presets, not every combination

Eleven modules make 2,048 combinations; only presets get tested:

| Preset | Modules | For |
|---|---|---|
| **Lean** | Core (with expectations) + treasury | Building and tuning the core; fast runs |
| **Standard** | + traits, trade, religion, disease | The default |
| **Full** | Everything: + clergy, culture, climate shocks, nomads, slavery; foragers once the life module exists | Depth |

Nomads and slavery go in Full only (decided 2026-11-26): each adds depth on a few edges of the map (the steppe, the
labour frontier), and the core has a working placeholder for each. Not chosen: nomads in Standard (the core already
raids from the steppe edge, and every Standard module multiplies the tuning).

**Features by preset** (recounted 2026-11-26): Lean and Standard run with the elite cluster's features off
(conviction, elite numbers, corruption), as when they were modules; Full turns every feature on.
`stability.carried_expectations` is on in all three: it is cheap and it's how conquest is felt.

Any other mix runs, but it's on the user to judge it.

## In the data

`pack.tsv` lists the modules that are on. Each module keeps its numbers in its own TSV (or its own block of pack
weights), so switching one off is one line, and a pack that has no data for a module leaves it off.

## Still open

- ~~**Factions** (proposed module)~~ (decided 2026-11-26: no module; a banner of [the lords out of
  favour](realms/stability/meters.md#banners-can-they-organise), from elite numbers).
- ~~Which modules the first build ships with~~ (settled by the [build plan](build.md#rules): Lean first, then trade,
  disease, religion and traits one per phase, then Full's modules).
- Sorting today's techs into core and branches: part of the tech-tree pass.
- **Tech lists with no module yet** (2026-12-02, [the module sort](tech/README.md#the-module-sort-2026-12-02)):
  **administration**, **agriculture**, **husbandry**, **industry** and **transport** hold their techs; each is an empty hook until built.
  Agriculture and husbandry will each own a species list placed across the natural regions ([land](land/README.md), decided 2026-12-02).
- **Proposed later modules:** **nomads** (steppe and desert peoples: rank by men led, pastures that move, whole
  peoples on the move, living off the settled; see [nomads](nomads/README.md), designed 2026-11-26), **slavery** ([slavery](slavery/README.md), designed and trimmed 2026-11-26: the unfree as one share per barony,
  where land is cheap and labour scarce; serfdom stays the core's bondage). Fleets and piracy were designed and folded
  into the core the same day: piracy as [lawlessness at sea](realms/stability/order.md#piracy-lawlessness-at-sea-core),
  surprise in [raids](war/raids.md#how-a-raid-runs-core); squadrons and sea battles cut. **Rolled life**
  ([life](life/rolled.md), in design): plants and animals rolled per world, filling the roles Earth's species fill.
