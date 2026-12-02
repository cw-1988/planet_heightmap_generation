# Earth life: plants and animals as regional resources (in design)

Part of the [empire history design](../README.md). **Status: scope decided 2026-11-28; the lists below are a first
draft, to confirm.** This is the first version of the life layer: a fixed list of Earth species, placed by what the
land allows, that the history reads as resources. The full design, where each world rolls its own life, is parked in
[rolled life](rolled.md) as the later target.

> **2026-12-02:** these lists are the inspiration, not the home: agriculture and husbandry own their species lists
> ([land](../land/README.md)).

## Scope (decided 2026-11-28)

- [ ] **Earth species only.** Nothing made up, nothing evolving. About 40 animals and 40 plants, plus the cash crops
  already in [crops](../economy/crops.md).
- [ ] **Placed by the land, not by Earth's map.** Each species has conditions the code holds per land cell: Köppen codes, a
  height range, and needs (forest, open, river, coast), listed below. A region holds every species whose conditions it meets. On a rolled
  planet there is no Eurasia, so where a species lived on Earth doesn't count.
- [ ] **Fixed.** Wild species don't spread, grow or die out. Only people move life: a tamed animal or a crop reaches
  new land with the people who keep it ([livestock](../economy/livestock.md): a continent with no wild horses has none
  until contact).
- [ ] **Roles, not species,** as already decided ([livestock](../economy/livestock.md#roles-not-species-decided-2026-11-26)):
  every rule asks for a role (mount, draught, staple grain), so the rolled version can replace these rows
  later without changing a rule.
- [ ] **Two kinds of animal.** **Useful animals** are resources: what they give (meat, milk, hides, wool or fur, eggs,
  ivory or horn, oil), whether people can herd them, their work (mount, draught, pack, war beast, helper), and a hunt
  risk (0–2) that rolls hunter losses when they're hunted. **Dangerous animals** also take a small yearly toll in
  their regions, on herds or people (danger 2 or 3, and a Harms column).
- [ ] **A plant row:** its kind (staple, with its Food tab group; or cash crop), its conditions, and for a staple a
  yield class. The Food tab's numbers keep doing the real work; the row says which crop fills its staple group in a
  region.
- [ ] **Out for now:** herbs and medicine ([remedies](rolled.md#disease-remedies-medicine-isnt-universal-decided-2026-11-27)
  wait in rolled life, with what else it adds to the core); and everything in [rolled life](rolled.md): body plans, lineages,
  taming tests, migration, wild populations over time, breeds, pests.

## What a row can ask for

Only what the code already has per land cell, so every condition is a lookup. In the TSV each cell is a plain list:
codes separated by commas, no "all but" and no "as X's".

| Column | Reads | In the TSV |
|---|---|---|
| Köppen | The cell's class: `KOPPEN_ID` in `v2/js/climate/koppen.js` (`Ocean` is class 0) | Codes, comma-separated |
| Height | The cell's `heightKm` (`v2/js/finish/finish.js`; sea level 0, land above it), the same `z` the farming reads | `min`, `max` in km; empty is no limit |
| Needs | Any one of these passes | Words, comma-separated; empty is none |

The Needs words:

| Word | Test | Where it comes from |
|---|---|---|
| `forest` | Tree cover ≥ 0.5 | `cv.tree` from `landCover` (`v2/js/finish/finish-cover.js`), worked out per place from its twelve months, as the farming already does |
| `open` | Tree cover ≤ 0.3 | The same |
| `river` | On a river or a lake shore within reach | `canal > 0` from `farmCells` (`v2/js/farming/farming.js`): rivers past `canalQ` and lake shores, within `canalKm` |
| `coast` | A land cell within `coastKm` of the sea | **New:** the `coast` helper below |

- [ ] **The `coast` helper (decided 2026-11-28), new code.** A breadth-first pass from every ocean cell's land
  neighbours over the mesh (`adjOffset`, `adjList`, `ocean`, as `farmCells` already walks it), marking land cells
  up to `hops = max(1, round(coastKm / avgEdgeKm))` steps in, where `avgEdgeKm = (π × 6371) / √numRegions`. Counting
  in km rather than hops keeps the coastal band the same width at every Detail. `coastKm` ≈ 25 km, a placeholder, kept
  with the other life tunables. Lakes don't count (they sit in `lake`, not `ocean`); their shores pass `river`. One
  `Uint8Array` per cell, worked out once with the farming cells.

The 0.5 and 0.3 are my placeholders. Sea ice is only on the climate's 1° sea grid (`C.seaIce`, read in
`v2/js/farming/living.js`), not per land cell, so no row asks for it: walrus and polar bear use `coast` on ET and EF.

## Animals (draft)

Two lists. **Useful animals** are resources: kept or hunted for what they give, and the only harm they do is to the
hunter. **Dangerous animals** take a toll every year in the regions they live in; hunting them gives pelts and the
like at the same risk.

### Useful animals

Kept: `herded` (people can keep it once they meet it), `wild` (hunted only), `caught` (taken from the wild and worked,
never bred). Hunt risk: 0 none, 1 fights back when cornered, 2 can kill the hunter.

| Animal | Köppen | Height | Needs | Kept | Gives | Work | Hunt risk |
|---|---|---|---|---|---|---|---|
| Horse | BSk, Cfb, Dfa, Dfb, Dsa, Dsb, Dwa, Dwb | | open | herded | Meat, milk, hides | Mount, draught | 0 |
| Cattle | BSk, Cfa, Cfb, Csa, Csb, Dfa, Dfb, Dwa, Dwb | | | herded | Meat, milk, hides | Draught | 1 |
| Zebu | Aw, BSh, Cwa | | | herded | Meat, milk, hides | Draught | 1 |
| Water buffalo | Am, Aw, Cfa, Cwa | | river | herded | Meat, milk, hides | Draught | 1 |
| Yak | BSk, BWk, Dsc, Dwc, ET | ≥ 3 | | herded | Meat, milk, wool, hides | Pack, mount | 1 |
| Sheep | BSh, BSk, Cfb, Cfc, Csa, Csb, Dfb, Dsb | | | herded | Meat, milk, wool, hides | | 0 |
| Goat | BSh, BSk, BWh, BWk, Csa, Csb, Dsa, Dsb | | | herded | Meat, milk, hair, hides | | 0 |
| Pig | Af, Am, Aw, Cfa, Cfb, Cwa, Dfa, Dfb | | forest | herded | Meat | | 1 |
| Dromedary | BSh, BWh | | | herded | Meat, milk, hair, hides | Mount, pack | 0 |
| Bactrian camel | BSk, BWk | | | herded | Meat, milk, wool, hides | Mount, pack | 0 |
| Reindeer | Dfc, Dfd, Dsc, Dwc, Dwd, ET | | | herded | Meat, milk, hides | Pack, sledge, mount | 0 |
| Llama | BSk, BWk, Cwb, Cwc, ET | ≥ 3 | | herded | Meat, wool | Pack | 0 |
| Alpaca | Cwb, Cwc, ET | ≥ 3.5 | | herded | Wool, meat | | 0 |
| Donkey | BSh, BSk, BWh, Csa, Csb | | | herded | Milk | Pack, draught | 0 |
| Chicken | Af, Am, Aw, Cfa, Cfb, Csa, Csb, Cwa, Dfa, Dfb, Dwa | | | herded | Meat, eggs | | 0 |
| Duck, goose | Am, Aw, Cfa, Cfb, Cwa, Dfa, Dfb, Dwa | | river | herded | Meat, eggs, down | | 0 |
| Turkey | Cfa, Cwa, Dfa | | forest | herded | Meat, feathers | | 0 |
| Guinea pig | Cfb, Cwb | ≥ 2.5 | | herded | Meat | | 0 |
| Honeybee | Af, Am, Aw, BSh, BSk, Cfa, Cfb, Cfc, Csa, Csb, Csc, Cwa, Cwb, Cwc, Dfa, Dfb, Dfc, Dsa, Dsb, Dsc, Dwa, Dwb, Dwc | | | herded | Honey, wax | | 0 |
| Dog | Af, Am, Aw, BWh, BWk, BSh, BSk, Cfa, Cfb, Cfc, Csa, Csb, Csc, Cwa, Cwb, Cwc, Dfa, Dfb, Dfc, Dfd, Dsa, Dsb, Dsc, Dsd, Dwa, Dwb, Dwc, Dwd, ET | | | herded | | Helper | 0 |
| Elephant | Af, Am, Aw | | | caught | Ivory | War beast, draught | 2 |
| Deer | Cfa, Cfb, Csa, Csb, Dfa, Dfb, Dfc, Dwa, Dwb | | forest | wild | Meat, hides, antler | | 0 |
| Moose | Dfb, Dfc, Dfd, Dwc, Dwd | | forest | wild | Meat, hides | | 1 |
| Bison | BSk, Dfa, Dfb, Dwa, Dwb | | open | wild | Meat, hides | | 1 |
| Ibex, wild sheep | BSk, BWk, Csb, Dfc, Dsb, Dsc, ET | ≥ 1.5 | | wild | Meat, hides, horn | | 0 |
| Antelope, gazelle | Aw, BSh, BSk, BWh, BWk | | open | wild | Meat, hides | | 0 |
| Ostrich | Aw, BSh, BWh | | open | wild | Meat, eggs, feathers | | 0 |
| Hare, rabbit | Am, Aw, BWh, BWk, BSh, BSk, Cfa, Cfb, Cfc, Csa, Csb, Csc, Cwa, Cwb, Cwc, Dfa, Dfb, Dfc, Dfd, Dsa, Dsb, Dsc, Dsd, Dwa, Dwb, Dwc, Dwd, ET | | | wild | Meat, fur | | 0 |
| Beaver | Cfb, Dfb, Dfc, Dwb, Dwc | | river | wild | Fur | | 0 |
| Sable, marten, fox | Dfc, Dfd, Dsc, Dwc, Dwd | | forest | wild | Fur | | 0 |
| Wildfowl | Af, Am, Aw, BSh, BSk, Cfa, Cfb, Cfc, Csa, Csb, Csc, Cwa, Cwb, Cwc, Dfa, Dfb, Dfc, Dfd, Dsa, Dsb, Dsc, Dsd, Dwa, Dwb, Dwc, Dwd, ET | | river, coast | wild | Meat, feathers, eggs | | 0 |
| Fish (sea) | Ocean | | | wild | Meat, oil | | 0 |
| Fish (fresh) | Af, Am, Aw, BWh, BWk, BSh, BSk, Cfa, Cfb, Cfc, Csa, Csb, Csc, Cwa, Cwb, Cwc, Dfa, Dfb, Dfc, Dfd, Dsa, Dsb, Dsc, Dsd, Dwa, Dwb, Dwc, Dwd, ET | | river | wild | Meat | | 0 |
| Seal | Cfc, Dfc, Dfd, Dwd, EF, ET | | coast | wild | Meat, oil, hides | | 0 |
| Walrus | EF, ET | | coast | wild | Meat, oil, hides, ivory | | 1 |
| Whale | Ocean | | | wild | Oil, meat, ambergris | | 1 |
| Rhinoceros | Aw, BSh | | open | wild | Horn, hides | | 2 |

### Dangerous animals

Danger: 2 attacks herds and sometimes people; 3 kills people. Harms says what the yearly toll falls on. Hunting one
carries its danger as the hunt risk.

| Animal | Köppen | Height | Needs | Gives | Danger | Harms |
|---|---|---|---|---|---|---|
| Wolf | BSk, BWk, Cfb, Csb, Dfa, Dfb, Dfc, Dfd, Dsb, Dsc, Dwa, Dwb, Dwc, Dwd, ET | | | Fur | 2 | Herds |
| Brown bear | Cfb, Csb, Dfb, Dfc, Dfd, Dsc, Dwb, Dwc | | forest | Meat, fur, fat | 2 | Herds, people |
| Leopard | Af, Am, Aw, BSh, Cwa, Cwb | | | Pelt | 2 | Herds |
| Venomous snakes | Af, Am, Aw, BSh, BWh, Cfa, Csa, Cwa | | | | 2 | People |
| Polar bear | EF, ET | | coast | Fur | 3 | People |
| Tiger | Af, Am, Aw, Cfa, Cwa, Dwa, Dwb | | forest | Pelt | 3 | People, herds |
| Lion | Aw, BSh, BWh | | open | Pelt | 3 | Herds, people |
| Crocodile | Af, Am, Aw | | river, coast | Hides | 3 | People |
| Hippopotamus | Am, Aw | | river | Meat, hides, ivory | 3 | People |

## Plants (draft)

### Staples

The Food tab already decides how well each staple group grows in a place, from its own crop model. A row only says
which named crop fills its group there; where several match, the region holds them all.

| Plant | Group | Köppen | Height | Needs | Notes |
|---|---|---|---|---|---|
| Wheat | Cool-season grain | BSk, Cfb, Csa, Csb, Cwb, Dfa, Dfb, Dsa, Dsb, Dwa, Dwb | | | Stores well |
| Barley | Cool-season grain | BSh, BSk, BWk, Cfb, Cfc, Csa, Csb, Cwb, Dfa, Dfb, Dfc, Dsa, Dsb, Dwa, Dwb | ≤ 4.5 | | Hardiest grain; ale |
| Rye | Cool-season grain | Cfb, Cfc, Dfb, Dfc, Dwb | | | Ergot in wet years |
| Oats | Cool-season grain | Cfb, Cfc, Dfb, Dwb | | | Horse fodder too |
| Buckwheat | Cool-season grain | Cwb, Dfb, Dfc, Dwb, Dwc | | | |
| Quinoa | Cool-season grain | BSk, Cwb, Cwc, ET | ≥ 2.5 | | |
| Rice | Paddy grain | Af, Am, Aw, Cfa, Cwa | | river | Highest grain yield |
| Maize | Warm-season grain | Am, Aw, BSh, Cfa, Cwa, Cwb, Dfa, Dwa | | | |
| Sorghum | Warm-season grain | Aw, BSh | | | |
| Pearl millet | Warm-season grain | Aw, BSh | | | Survives drought |
| Foxtail millet | Warm-season grain | BSk, Dwa, Dwb | | | |
| Potato | Roots and tubers | Cfb, Cfc, Cwb, Dfb, Dfc, Dwb | | | Keeps badly; blight |
| Sweet potato | Roots and tubers | Am, Aw, Cfa, Cwa | | | |
| Cassava | Roots and tubers | Af, Am, Aw | | | Keeps in the ground; must be processed |
| Yam | Roots and tubers | Am, Aw | | | |
| Taro | Roots and tubers | Af, Am | | | |
| Banana, plantain | Roots and tubers | Af, Am | | | |
| Coconut | Roots and tubers | Af, Am, Aw | | coast | Oil and fibre too |
| Dates | Oasis food | BSh, BWh | | river | |
| Peas, lentils, chickpeas | Pulses | BSk, Cfb, Csa, Csb, Dfb, Dsa, Dsb | | | |
| Beans | Pulses | Aw, Cfa, Cwa, Cwb, Dfa | | | |
| Soybean | Pulses | Cfa, Cwa, Dfa, Dwa | | | |
| Acorns, chestnuts | Wild foods | Cfa, Cfb, Csa, Csb, Dfa, Dfb | | forest | |

### Cash crops

The [crops](../economy/crops.md) table as it stands, each given conditions in these same three columns when it's
written up.

## Still open

- Confirm the two animal lists and the plant lists.
- How big the yearly toll is per danger level, and how hunting rolls hunter losses.
- What "region" the rows are counted per: the Food tab's places, or the history's baronies.
