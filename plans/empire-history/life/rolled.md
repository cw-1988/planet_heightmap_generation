# Rolled life: plants and animals of the world's own (in design)

Part of the [empire history design](../README.md). **Status: in design, 2026-11-26.** Until it's built, every world
gets Earth's species ([livestock](../economy/livestock.md), [crops](../economy/crops.md)).

## Why

[Disease](../disease/README.md#new-afflictions-are-rolled-from-the-place-they-start) already rolls afflictions of the
world's own, each tied to a cause. Plants and animals are the bigger version: a world where the best mount is a large
dog-like hunter, or where nothing can pull a plough, makes a different history (the Americas had no draught animals,
so the wheel stayed on toys). Earth's species are one roll out of many.

## What's decided

- [ ] **Roles, not species** (decided 2026-11-26): every rule asks for a role (mount, draught, pack, staple grain…), and
  species fill them. Earth's species are the default fill. See
  [livestock](../economy/livestock.md#roles-not-species-decided-2026-11-26).
- [ ] **A world layer, under the history** (decided 2026-11-26). A seed rolls its life once, before any history, and
  every layer reads the same rows: farming's food map, the map views, and the history's goods, techs and edges. An
  imported Earth keeps Earth's species. This reaches into farming's code (its crop list becomes the rolled one), which
  is the cost.
- [ ] Not chosen: a module of the history (the food map would show Earth's wheat while the history grew a rolled grain:
  two answers for one world).
- [ ] **Lineages per landmass** (decided 2026-11-26). Each landmass rolls its own lineages; landmasses that touch, or
  sit within a short crossing (Britain and Europe), share them. Inside a landmass a species reaches along its climate
  band, so a long east–west landmass spreads crops and herds further than a north–south one (Jared Diamond's axis
  argument, debated). Herds, crops and the diseases from the herds cross between landmasses only when their peoples
  meet, so a Columbian exchange comes out of contact with no rule of its own. This works on Generate's world, which has
  landmasses but no plate history.
- [ ] Not chosen: lineages only from the plate history (splitting when continents rift, mixing when they join).
  Generate has no plate history; Evolution could refine the per-landmass roll this way later without changing what the
  history reads.
- [ ] **A few physical traits; size and diet make the trade-offs** (decided 2026-11-26). Each trait is read by a rule
  that already exists, and no species gets a point budget.
  - **Animals:** body mass; diet (grazer, browser, omnivore, meat-eater); temperament, as Diamond's tests rolled pass or
    fail (debated); and a climate band. The roles follow from mass: only an animal past a mass can be a mount or
    draught beast, and below it a pack animal, helper or meat animal. Mass costs food, which grows as mass to the ¾
    power (Kleiber's law), and slows breeding, so big herds are hungry and slow to come back after a famine or a war.
    Each step up the diet costs about ten times the land (Lindeman).
  - **Plants:** farming's climate envelope, plus yield, storage life and harvest timing. The highest yields (tubers) keep
    worst; grains store and ripen together, so they can be counted and taxed (James C. Scott, *Against the Grain*,
    2017, debated).
- [ ] Not chosen: a point budget per species (an arbitrary number, and no one could trace why a roll came out as it
  did).
- [ ] **The food chain is checked once, against what the land grows** (decided 2026-11-26). Each place's plant growth
  comes from its temperature and rain (the Miami model, Helmut Lieth, 1975). Grazers may eat a share of the growth in
  their climate band on their landmass; each step up the diet gets about a tenth of the step below (Lindeman). A species
  whose land can't feed enough of it to last (a few thousand head, after the "50/500" rule of conservation biology,
  debated) is rolled again. Kept herds use the same sum per barony: pasture feeds head × mass^¾, so big beasts need
  more pasture a head with no rule of their own.
- [ ] Not chosen: wild populations simulated through time (predators and prey rising and falling): costly, and nothing
  in the history reads it.

## The idea (a sketch; each part is still a question)

- **Roll species into roles, don't simulate evolution.** As with diseases: the place decides what is possible, each
  number is rolled inside its range, and trade-offs keep a roll from being the best at everything.
- **Plants** are rolled inside the climate envelopes farming already uses for its crops (the base, best and too-hot
  temperatures, wetness and season length in `v2/js/farming/farming-config.js`), each with a yield, a storage life and
  soil needs.
- **Animals** are rolled by body mass, diet and temperament, and tamed only if they pass Jared Diamond's tests
  (*Guns, Germs and Steel*, 1997, debated): diet, growth rate, breeding in captivity, disposition, panic, herd structure.
  Most can't be tamed, as on Earth.
- **The food chain holds by energy, not evolution.** Grazers' numbers follow what the land grows (from the climate);
  each step up keeps about a tenth of the energy (Lindeman's ten-percent rule, 1942). A meat-eating mount needs about
  ten times the land of a grazing one, so ridable wolves are possible, but as a rare elite, not a cavalry army.
- **Lineages follow the land.** Species belong to landmasses and reach along their climate bands; contact carries them
  across (decided, see [what's decided](#whats-decided)).
- **Other layers read it.** Crowd diseases come from the herds kept, so a world without herd animals has fewer
  (the Americas' case); goods, edges and ways of life read the roles.

## Questions to settle

- ~~Where it sits~~ (decided 2026-11-26: a world layer, see [what's decided](#whats-decided)).
- ~~Lineages: per landmass, or from the plate history~~ (decided 2026-11-26: per landmass, see
  [what's decided](#whats-decided)).
- ~~The trait space for animals and plants, and its trade-offs~~ (decided 2026-11-26: a few physical traits, see
  [what's decided](#whats-decided)).
- ~~The food-chain check, in numbers~~ (decided 2026-11-26: once, against what the land grows, see
  [what's decided](#whats-decided)).
- Names and looks: how a rolled species is named and shown.
