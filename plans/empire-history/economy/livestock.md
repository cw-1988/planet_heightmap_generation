# Sources: livestock

Part of the [empire history design](../README.md). Rows for `sources.tsv`; each belongs to a [good](goods.md). Each
carries a `wild_range` (where its wild ancestor lives) for the hearths: an animal exists only once it is tamed, then it
spreads with people. A continent with no wild horses or oxen has none until contact.

## Roles, not species (decided 2026-11-26)

- [ ] **Rules name roles; species fill them.** Techs, edges, ways of life and recipes ask for a role ("a mount and
  grass"), never a species ("horses"). Each row below says which roles its animal fills, and the Earth rows are the
  default set. A world with [rolled life](../life/README.md) swaps the rows and keeps every rule.
- [ ] **The roles:**

| Role | What it does in the model | Earth's default |
|---|---|---|
| Mount | Carries a rider: riding, cavalry, horse archers, the steppe and desert ways of life | Horses; camels in deserts; reindeer (ridden, small) |
| Warhorse | A mount bred heavy for the charge (Warhorse breeding) | Destriers |
| Draught | Pulls a plough, a cart or a chariot (Ard plough, Wheel, Chariot horses, Horse collar) | Oxen, horses, water buffalo |
| Pack | Carries loads on trade routes (`pack_animals`) | Donkeys, mules, camels, llamas, yaks |
| War beast | Shock in battle, not ridden for speed | Elephants |
| Milk, fibre, meat, hides | Food and goods | Cattle, sheep, goats, pigs, yaks, camelids |
| Helper | Hunting, herding, guarding | Dogs |

- [ ] **The names stay readable.** The docs keep Earth's names as the labels people know ("Horse archery"); the
  `techs.tsv` columns (`needs`, `discover`, `use`) carry the role. Renaming the rows is part of the tech-tree pass.
- [ ] Not chosen: a species per tech (every rolled world would need its own tech tree).

| Animal | Where (cause) | Trade goods | Military edge |
|---|---|---|---|
| Horses | Steppe and temperate grass (BSk, Dfb, Cfb), not the wet tropics | Horses, leather | Cavalry; horse archers with herding |
| Cattle | Grass and mixed farmland | Beef, hides, cheese | Oxen for ploughing, hauling |
| Sheep | Cool hills, dry grass | Wool, mutton, cheese | Wool money pays armies |
| Goats | Dry scrub, mountains | Milk, cheese, hair (cashmere high and cold) | — |
| Pigs | Forest and humid farmland (Cfa, Cfb, Dfa) | Pork, salted pork | Army rations |
| Camels | Hot deserts (BWh, BSh); Bactrian in cold desert (BWk) | Caravans, milk | Desert cavalry; frightens horses |
| Yaks | Cold plateau above ~3 km | Wool, butter, pack | Mountain passes |
| Reindeer | Tundra, subarctic (ET, Dfc) | Meat, hides, sledges | — |
| Llamas, alpacas | Dry high tropical mountains | Wool, pack | Supply lines |
| Water buffalo | Monsoon rice land (Am, Aw, Cwa) | Ploughing paddies, milk | — |
| Donkeys, mules | Warm, dry, Mediterranean | Pack | Supply lines |
| Elephants | Savanna and forest edge (Aw, Am) | Ivory | Shock troops |
| Fish, whales | Upwelling and cold shelf seas | Salt fish (needs salt), whale oil | Feeds sailors |
| Famous horse breeds | Rare quality roll on the best pasture (Arabian, Nisean, Ferghana flavour) | War horses | Better cavalry |
| Dogs | Everywhere people are | — | Hunting, herding, guarding |
