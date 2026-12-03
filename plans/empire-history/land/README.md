# Agriculture and husbandry: plants and animals across the regions

Part of the [empire history design](../README.md). **Status: decided 2026-12-02, to build.** The two modules
`agriculture` and `husbandry` (empty hooks today, [modules](../modules.md)) each own a list of Earth species and place
it across the planet's natural regions. The species leave the tech lists: a tech is a technique (a plough, a canal, a
saddle), never "this animal is here".

> **Modules:** agriculture (plants) and husbandry (animals), both in the land phase. **Absent:** the techs that ask for
> a role (below) read it as present everywhere, as today. **Uses if present:** foragers (the hearth roll), trade and
> population (how tamed species spread).

## Why

The two lists held 13 species standing in as techs (removed from the tech files 2026-12-02): Maize, Root crops, Date palms, Fast-ripening rice and Crop spread;
Cattle, Pigs, Horse taming, Llamas and alpacas, Donkeys, Bactrian camel, Dromedary and Elephant taming. "Is this
species here, and tamed" is a question for the map, not for research. With the species on the map, the world's own
plants and animals decide who gets ploughs, cavalry and caravans: a continent with no wild horses has no cavalry until
contact, for a reason the map shows, not a tech lock.

[Earth life](../life/README.md)'s draft lists are the inspiration for the rows (its Köppen, height and needs columns,
its useful animals and staples); the lists themselves belong to these modules.

## The regions

- [ ] **Species live in the natural regions**, the ones the Regions switch highlights
  (`v2/js/evolution/states-nature.js`, `naturalTree`): land of one character, merged from alike neighbours, nested five
  levels deep from ~20,000 km² to ~3.2 million km². Each region already knows its climate groups' shares, height,
  ruggedness, wetness, coast and river.
- [ ] **A new world layer, `regions`.** The history doesn't read them yet (its layers are people, Köppen, height,
  ocean, lake and rivers). The tree is lifted from the States code into the history's world inputs, and each barony
  belongs to the finest region holding most of its people. States stays a placeholder the history replaces
  ([why](../README.md#why)); this is one of the pieces lifted from it.
- [ ] Scale invariant as it stands: the regions are sized in km², so a finer Detail doesn't add regions.

## The lists

- [x] **`husbandry/animals.tsv` and `agriculture/plants.tsv`**, in the pack beside the techs (written 2026-12-02 from
  [life](../life/README.md)'s draft and [crops](../economy/crops.md), 46 animals and 48 plants; not yet listed in a
  meta row: the history doesn't read them, and a new meta row would let go of a kept run), each to be listed in a meta
  row like the techs. Earth species only, nothing made up. A row:

  | Column | Animals | Plants |
  |---|---|---|
  | `id`, `name` | `horse`, Horse | `wheat`, Wheat |
  | `roles` | Mount, draught, pack, war beast, helper; milk, fibre, meat, hides | Staple grain (the Food tab's group), tuber, pulse, oil, fibre, brew, sweet, stimulant, dye, fodder |
  | `gives` | Meat, milk, hides, wool, eggs, ivory | Grain, oil, fibre (the [goods](../economy/goods.md)) |
  | `koppen` | Classes, comma-separated | The same |
  | `height` | `min`, `max` in km; empty is no limit | The same |
  | `needs` | `forest`, `open`, `river`, `coast` (any one) | The same |
  | `kept` | `herded` (bred), `caught` (taken wild and worked: elephants) | — |
  | `richness` | How rich the wild stock is, for the hearth roll (wild horses low) | The same |

- [ ] **Roles, not species,** as [livestock](../economy/livestock.md#roles-not-species-decided-2026-11-26) decided:
  every rule asks for a role, so a pack can swap the rows (and a rolled world later) without touching a rule.
- [ ] Wild-only animals (deer, furs, fish) and dangerous ones stay out of husbandry's list; they are hunting and
  wild goods, for later.

## Where they live wild

- [ ] **A region holds a species wild where at least `WILD_SHARE` of its land meets the row's conditions** (Köppen,
  height and needs, read per cell, summed by area). `WILD_SHARE` ≈ 0.3, a placeholder. Worked out once per world on the
  finest regions; a bigger region holds what its pieces hold, so the map reads when zoomed out.
- [ ] **Fixed.** Wild ranges don't move during the run.

## Taming: the hearth

- [ ] **Each species is tamed on its own, where it lives wild,** by [the hearth roll](../tech/neolithic.md#where-farming-begins-the-hearth-roll-foragers-module):
  per barony, per species wild in its region, odds from the species' richness, how settled and crowded the people
  are, and shocks. The roll no longer runs per taming tech but per species row.
- [ ] **Cultivation and Herding stay techs**, the two techniques: a people's first tamed plant brings Cultivation,
  its first tamed animal Herding, and both spread as techs. From then on a people that knows them tames the further
  species wild in its region by the same roll, more easily than the first.
- [ ] **Without the foragers module** every people farms from the start (as today), and each species counts as tamed
  everywhere it lives wild.

## Spread: only with people

- [ ] **A tamed species moves region to region, never by itself**, and only into a region whose land suits it (its
  conditions met on at least `WILD_SHARE`, the same test). It goes:
  - **with people:** migrants and settlers take their crops and herds;
  - **along trade:** a slower rate along the same contact techs spread by;
  - **with conquest:** a realm's own regions share what it keeps.
- [ ] **Long jumps come free.** Contact across a sea brings what the other side keeps (crops crossing between
  continents after contact), and a tamed species reaches land its wild form never had.
- [ ] Fast-ripening rice and crop spread were tokens for this: a variety or a crop reaching new land is spread, not a
  tech.

## Techs ask for roles

- [ ] **A tech's needs can name a role** (`has draught`), true where one of the realm's regions keeps a tamed species
  filling it. `check-pack` learns the role words.

  | Tech | Needed (a token) | Needs instead |
  |---|---|---|
  | Ard plough, Wheel | Cattle | A draught animal |
  | Riding, Breast-strap harness | Horse taming | A mount |
  | Donkey caravans | Donkeys | A pack animal |
  | Camel saddle | Bactrian camel or Dromedary | A desert mount (a mount that lives in BWh, BWk) |
  | War elephants | Elephant taming | A war beast |
  | Lacquer and fine silk weaving | Silk-making | Silkworms (Silk-making became Silk reeling, the craft, in industry) |

- [x] **The 13 tokens leave the tech lists** (done 2026-12-02; until role needs are read, each tech names its role in
  `where` and keeps its other needs; Root crops' `yield roots` moved to Cultivation) (above), and their effects move to the species: what `unlock_good`
  livestock, horses, pack animals and wool did comes from a tamed species' `gives` in the realm's regions.
- [x] Wet rice becomes **Paddy fields**, the technique, needing a paddy staple (`river`).

## Still open

- The taming itself: how long a people lives beside a wild species before it is tamed, and whether some need another
  first (horses after cattle).
- `WILD_SHARE`, the spread rates, and how the Food tab's staple groups read which named crop fills them in a region.
- How the regions and species show on the map: **the Regions switch is back on Generate (2026-12-02)**, and its
  readout lists each region's wild staples, trade crops, tamable animals, game and dangers by the test above
  (`v2/js/evolution/region-life.js`, on the switch's regions, ~600,000 km² each, not yet the finest natural regions).
  Since 2026-12-03 they show as round badges inside each region, and a species lives in only part of the land that
  suits it: a `range` column (narrow, middling, wide, everywhere) gives it homes rolled per world and how many regions
  it spreads out from them over land that suits it (a first stand-in for the hearths and taming above). A species
  finder (where does the horse live?) is still open.
