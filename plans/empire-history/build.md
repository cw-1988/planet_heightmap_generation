# Build plan

Part of the [empire history design](README.md). Status: **proposed, 2026-11-26.**

## Scope

The order the design gets built in: what ships first, what each phase adds, and how each phase is checked. The design
docs say what the sim does; this file says in what order it comes to exist.

## Rules

- [ ] **A walking skeleton first, then deepen (decided 2026-11-26).** Phase 1 is the thinnest loop that runs end to end
  and plays as a film. Each later phase deepens one system inside that loop instead of finishing systems one by one
  before anything runs.
- [ ] **The Lean preset first.** The core plus the treasury
  ([modules](modules.md#presets-not-every-combination)); other modules come after the core's phases.
- [ ] **Phase 1, the skeleton:** baronies cut from the world, peoples [seeded](realms/seeding.md) once at the start, all equal and a minimum distance apart, each farming from the start, realms that grow, the two mood
  meters with a few inputs, a crude revolt that splits a realm, and the film with a timeline to scrub
  ([playback](engine/playback.md)).
- [ ] **The skeleton runs the whole span, 10,000 BCE to 1450 CE, with every system as a stub (decided 2026-11-26).**
  It proves the month tick, keyframes, scrubbing and splitting realms over all ~137,000 months; each later phase swaps
  a stub for the real system. The stubs:
  - **Population:** each barony's people grow up to the land's capacity times farming, with no stores.
  - **Spreading** (decided 2026-11-28): the only way people move in the skeleton. Without it the land would stay as the
    ~12–20 seeded baronies forever. An empty barony that borders a settled one gets settlers once farming has had time
    to cross between them: the distance between their centres divided by `FRONT_KM_PER_YEAR` (~1 km a year, the
    speed farming crossed Europe), so 30 km takes 30 years. The new barony starts with `SETTLE_PEOPLE`; the neighbour
    gives what it has beyond `SETTLE_PEOPLE`, up to that many, and the rest stands for the villages the front fills
    inside a barony as it crosses (decided 2026-11-30: the front never waits for the neighbour to grow, since
    `FRONT_KM_PER_YEAR` is Earth's measured front, its growth already in it). A people sends them to its richest empty neighbour first (the most people its land feeds, a
    riverbank's strip counted: [population](realms/population.md)), and to the next once that one is settled (decided
    2026-11-29). Repeated, this makes a ring of farming that spreads out from each
    people until the rings meet. It's in km, so it doesn't change with the Detail slider, and it uses the same speed
    knob as the real [farming front](realms/population.md#the-farming-front-a-wave-of-advance) that replaces it in the
    food and population phase, so its tuning carries over.
  - **Realms grow** (decided 2026-11-28) by the core's own rules, not a stand-in. Settling: a settled barony joins
    the realm its settlers came from if it lies within that realm's reach, else it starts independent
    ([a new village and its mother](diplomacy/vassals.md#a-new-village-and-its-mother-core)). War, at its simplest:
    [war pressure](war/causes.md#why-wars-start-pressure-that-builds-in-peace) picks when, opportunity picks whom,
    the target [yields or fights](war/causes.md#demand-yield-or-fight-outline), and armies are the
    [levy](war/army.md#1-the-levy-men-who-owe-service) raised from the barony's real people, fought by
    [strength](war/battle.md#strength) with no edges, terrain or supply yet.
  - **The people's meter** takes three inputs: tax (flat, by how the realm is held together), food (the harvest from
    the Food tab's potential against need) and distance from the seat. **The lords' meter** takes spoils and distance.
  - **A revolt** fires when the people are in the revolt band and can organise; the breakaway baronies become a new
    realm. No crushing and no buying off yet.
  - **The film:** a political map on the globe, plain speeds (no Auto), keyframes for scrubbing, and a minimal
    chronicle (founded, split, fell).
- [ ] Not chosen: the Neolithic only (cheap and its tuning would last, but almost no empire to watch and the long run
  untested), or starting at the first states with realms placed up front (skips the film's whole first act). Hearths that emerge
  from wild ranges (2026-11-26) were dropped from the skeleton and the core on 2026-11-28: they need the life module.
- [ ] **Later phases deepen one system each, from the ground up (decided 2026-11-26):**
  1. **Food and population:** the tax base, army size, hearths and the farming front rest on them; the Neolithic knobs
     get tuned and frozen here, as the [scorecard](engine/scorecard.md) plans era by era.
  2. **War:** the rest of it on top of the simple war: volunteers and paid troops, campaigns, battles and sieges,
     casualties, peace terms, costs and raids.
  3. **Succession and titles:** the second way realms split, after revolt; realm lifespans become worth scoring.
     A simplified first slice is built (2026-11-28, `modules/succession.js`): rulers with an age and a dynasty, a
     yearly death chance by age, and the land shared among heirs; see [succession](realms/stability/succession.md#the-simplified-first-slice-built-2026-11-28).
  4. **Tech:** its gates (iron, cavalry, the fiscal techs) matter once war and rule are real. The groundwork is built
     (2026-12-01, `modules/tech.js`): each module's techs in its own file, realms inventing and copying them, a few
     effects wired (caps, reach, levy, walls), every tech listed in the settings; see
     [the tech tree](tech/README.md#the-groundwork-built-2026-12-01). The tree, coverage and realism pass comes next.
  5. **The treasury:** completes the Lean preset.

  Each phase is built on real inputs from the ones before it, so its tuning holds. Not chosen: war first (the film gets
  interesting sooner, but war is tuned on stub populations and redone) or tech second (little to act on yet).
- [ ] **Modules come after Lean, but their hooks exist from the skeleton on (decided 2026-11-26).** Each core phase
  builds its [hooks](modules.md#the-hooks) for real, with every module's contribution empty, and adds one check:
  switching on an empty module changes nothing in the history. After the treasury, the Standard modules come one per
  phase: **trade** (disease travels along it and the treasury taxes it), then **disease**, **religion**, **traits**.
  Full's modules (clergy, culture, climate shocks) follow, then nomads and slavery (decided 2026-11-26). Not chosen: modules only after Lean with no hooks (a
  misshapen hook means reworking the core) or interleaved with the core phases (Lean takes far longer and each phase is
  tuned twice).
- [ ] **Culture came ahead of its turn (decided 2026-11-29),** before tech, the treasury and the Standard modules: the
  map needed a second thing to read besides who rules (owner: "make the pattern a culture and the empire the colors"),
  and peoples drifting apart under shifting realms is what makes the film read as history. Its first build leans on
  nothing unbuilt (one culture per barony, the court as the only prestige, the language axis only), so later phases
  switch its other terms on rather than rework it.
- [ ] **Every phase ends with something to watch** (a history that plays and looks different from the last phase's)
  **and a [scorecard](engine/scorecard.md) check** that nothing already passing got worse.
- [ ] **States v1 is lifted piece by piece**, as each piece is needed (the barony cut, places, roads, the overlay), not
  ported whole up front.
- [ ] **Early tuning is expected to be redone.** Knobs tuned against the skeleton get retuned once the deeper systems
  land; the scorecard's ranges stay, the settings move.

## Needs clarifying

- Nothing yet; the slicing, the skeleton, the phase order and when modules come in are decided.

## Data

None of its own; each phase brings its pack files as it needs them (`v2/data/packs/`).
