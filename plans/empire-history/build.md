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
- [ ] **Phase 1, the skeleton:** baronies cut from the world, hearths that emerge, realms that grow, the two mood
  meters with a few inputs, a crude revolt that splits a realm, and the film with a timeline to scrub
  ([playback](engine/playback.md)).
- [ ] **The skeleton runs the whole span, 10,000 BCE to 1450 CE, with every system as a stub (decided 2026-11-26).**
  It proves the month tick, keyframes, scrubbing and splitting realms over all ~137,000 months; each later phase swaps
  a stub for the real system. The stubs:
  - **Population:** the land's capacity times farming, with no migration and no stores.
  - **Realms grow** by a simple strength roll against a neighbouring barony, standing in for war.
  - **The people's meter** takes three inputs: tax (flat, by how the realm is held together), food (the harvest from
    the Food tab's potential against need) and distance from the seat. **The lords' meter** takes spoils and distance.
  - **A revolt** fires when the people are in the revolt band and can organise; the breakaway baronies become a new
    realm. No crushing and no buying off yet.
  - **The film:** a political map on the globe, plain speeds (no Auto), keyframes for scrubbing, and a minimal
    chronicle (founded, split, fell).
- [ ] Not chosen: the Neolithic only (cheap and its tuning would last, but almost no empire to watch and the long run
  untested), or starting at the first states with realms placed up front (drops hearths, and nothing should be placed).
- [ ] **Later phases deepen one system each, from the ground up (decided 2026-11-26):**
  1. **Food and population:** the tax base, army size, hearths and the farming front rest on them; the Neolithic knobs
     get tuned and frozen here, as the [scorecard](engine/scorecard.md) plans era by era.
  2. **War:** replaces the strength roll, and raises armies from real population.
  3. **Succession and titles:** the second way realms split, after revolt; realm lifespans become worth scoring.
  4. **Tech:** its gates (iron, cavalry, the fiscal techs) matter once war and rule are real.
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
