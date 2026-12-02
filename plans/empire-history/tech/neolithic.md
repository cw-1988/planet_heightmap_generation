# Techs: Neolithic (10,000–3,300 BCE)

Part of the [tech tree](README.md). Every people starts with fire, chipped stone, hunting, gathering, dogs and gift
exchange (hand-to-hand trade with neighbours). This era is about **taming plants and animals** and settling down; its
end brings copper, the wheel and the first chiefs.

Columns: *Invent / spread* = how hard to invent / how easily it spreads (see [README](README.md)); † = fragile, can be
lost in a collapse. *Hearth roll* = a taming, invented by the roll below (foragers module), not by research points. Every tech here is
core unless its section names a module.

**Markers** (decided 2026-11-26; the pace is tuned to their first appearance anywhere, `target_year` in `techs.tsv`,
see the [scorecard](../engine/scorecard.md)): Cultivation −9500, Copper working −5000 (smelting), Wheel −3500. Pottery
isn't one: it first appears around −18,000 in East Asia, before the history starts, so the start decides it, not the pace.

**What this era serves** ([coverage](coverage.md), filled 2026-11-26): a new tech where Earth has a real invention with
its own date and place; a habit that came with something already here folds into that tech's effects instead. So seed
picked from the fields that held is part of Cultivation, massed raids are what the sling-and-mace edge plays out as, the
earth rampart is part of the palisade, the obsidian and shell routes are what the starting gift exchange does, and lime-plastered floors are
part of Villages.
Burial away from wells is left out: the evidence for it is thin.

## Where farming begins in the core: everywhere at once

**Decided 2026-11-28.** The core has no separate hearths: every people is seeded at the start knowing Cultivation, and
Herding where its land is pasture ([seeding](../realms/seeding.md)), so no one gets a head start from the
dice. The other tamings below are invented by research like any other tech, wherever the Food tab says the land can
grow or graze them; their *Discover where* column reads wild ranges only with the foragers module. No wild plants or
animals are needed.

## Where farming begins: the hearth roll (foragers module)

> Moved out of the core 2026-11-28. Requires the life module's wild ranges and the foragers module's counts. When
> absent: every people farms from the start (above).

**Decided 2026-11-26.** Hearths aren't placed up front. They emerge during the run, where the world makes them likely:
farming began where foragers had already settled down on rich wild food and were pressing against it (the Natufians
harvested wild grain from villages before they sowed any), and late or never where the wild ancestors were poor
(Diamond's founder crops). Each taming is rolled on its own, crops and animals alike, so a place tames what grows and
lives there (cattle in the Sahara before its crops).

```
monthly, per barony B with foragers, per taming tech T (the hearth-roll rows below) not yet known in B,
where B lies inside T's wild range:
    odds = HEARTH_RATE
         × richness(B, T)     // how many of T's wild sources live in B, and how good (size and quality rolls)
         × settled(B)         // min(1, foragers per km² ÷ SEDENTARY_DENSITY): rich villages, not mobile bands
         × crowding(B)        // foragers ÷ wild_cap, rising steeply as it nears 1
         × shock(B)           // a cold or dry century raises it (the Younger Dryas idea; debated)
    if keyed roll(seed, B, T, month) < odds:  B tames T
    it counts as a new hearth only if no barony within HEARTH_GAP_DAYS knew T; otherwise it's ordinary spread
```

- [ ] **The knob is a count, not a rate.** `HEARTH_TARGET` (Earth ~7–10 farming hearths) is the knob; at the start the
  sim works out `HEARTH_RATE` from the world's total richness, settled and crowding odds, so the expected number of
  hearths over the Neolithic matches the target. The actual count varies with the seed, as it should.
- [ ] **Never all foragers.** If no barony has tamed a crop by `FIRST_HEARTH_YEARS` (~1,000), the barony with the
  highest odds tames it.
- [ ] **Staggering comes free.** Rich, crowded wild ranges tame first, poor ones late or never, and spread can reach a
  range before it tames on its own. No dates are set.
- [ ] **Rarity is richness.** Tamed horses stay near-unique because wild horses are rich only on a big steppe, not by a
  special rule (wild horses get a low richness weight in `sources.tsv`).
- [ ] Scale invariant: odds are per barony per month, and baronies are sized by people, so a finer map doesn't add
  hearths. Rolls are keyed, so a hearth doesn't move when something is being watched.

Needs clarifying: `HEARTH_GAP_DAYS`, `SEDENTARY_DENSITY` (shared with [population](../realms/population.md#people-by-way-of-life-foragers-farmers-herders)),
the crowding curve, and the richness weights per source in `sources.tsv`.

## Food

> **Species leave the tech lists (decided 2026-12-02).** Maize, Root crops, Cattle, Pigs, Llamas and alpacas, Donkeys and
> Horse taming below (and Dromedary, Bactrian camel, Elephant taming, Date palms, Fast-ripening rice and Crop spread in
> later eras) become rows in agriculture's and husbandry's own species lists, tamed per species by the hearth roll
> and spread with people ([land](../land/README.md)). Wet rice becomes Paddy fields; techs that needed a species ask for
> a role (written in **Discover where** until `check-pack` reads role needs). Done in the tech files 2026-12-02.

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Cultivation | — | Wild big-seeded grasses in a seasonal climate (wild grain range) | `unlock_way_of_life farming`; `unlock_good grain`; `unlock_chip flood_farming 1`; `modify pop_cap +`; `modify lethality crops −` (seed picked from the fields that held) | hearth roll / slow | Fertile Crescent ~9500 BCE; also China, New Guinea, Mesoamerica, Andes, Sahel |
| Paddy fields | Cultivation | Where a paddy staple grows: monsoon floodplains | `yield grain ++ floodplain` | hearth roll / slow | Yangtze ~7000 BCE |
| Irrigation ditches | Cultivation | Dry land beside a river | `unlock_chip canals 1`; `yield grain + dry river land` | common / normal | Mesopotamia ~6000 BCE |
| Terraces | Cultivation | Steep farmed slopes | `unlock_chip terraces`; `expand_cost − mountain`; `yield + slopes` | common / normal | Andes, China, Levant |
| Fallow and manuring | Cultivation, culling and folding | Mixed farming and herding | `yield grain +`; `modify outbreak_odds crops −` (stubble burnt, fields rested) | common / fast | — |
| Mixed planting | Cultivation | Several crops in reach; harvests that swing (crop losses suffered) | `modify outbreak_spread crops −`; the weather swing is smaller (food reads it) | common / normal | Maslin (wheat and barley sown together) in the Near East; later the Three Sisters in the Americas |
| Pits and drying | — | Seasonal lands: a long winter or a dry season (storage experience) | `modify storage +`; `modify collapse_resist +` | common / fast | Natufian pits in the Levant, before 10,000 BCE; the salmon-drying peoples |
| Fish weirs and nets | — | Rivers, lakes and shallow coasts with runs of fish | `yield fish + rivers lakes coasts`; `modify pop_cap + rivers lakes coasts` | common / fast | The Antrea net, Karelia ~8300 BCE; wooden weirs in Ireland and Denmark ~6000 BCE |
| Game drives | — | Open grassland with herds | `modify wild_cap + grassland` (herds driven into funnels, pens or over cliffs) | common / normal | Desert kites, stone funnels for gazelle herds, Jordan and Arabia from ~7000 BCE; Head-Smashed-In buffalo jump, Alberta, from ~3700 BCE |
| Swidden | Cultivation | Forest and woodland, cleared by fire | `expand_cost − forest`; `yield + forest` | common / fast | Burned clearings in tropical and temperate woods; how much early European farmers burned is debated |

## Animals

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Herding | — | Wild sheep and goat range: dry hills | `unlock_way_of_life herding`; `unlock_good livestock` | hearth roll / normal | Zagros ~9000 BCE |
| Culling and folding | Herding | Herding peoples | `modify yield livestock +` | common / normal | Keep the females, cull young males (Ganj Dareh ~8000 BCE); dung from night folds on fields (~6000 BCE) |
| Dairying | Herding, pottery | Herding peoples with pots | `unlock_recipe cheese`; `modify yield livestock +` | common / fast | Milk residue in pots, northwest Anatolia, 7th millennium BCE; Linear Pottery cheese sieves ~5500 BCE |
| Transhumance | Herding | Herders with hills or mountains beside lowlands (herd losses suffered) | `modify outbreak_odds herds − vector`; `modify yield livestock +` | common / normal | Alpine and Zagros herding (Neolithic is debated; firm by the Bronze Age); East African herders' moves away from the tsetse |
| Pack animals | Herding | Where a pack animal is kept | `modify trade_reach +` | common / normal | Pack donkeys in Egypt and Uruk, 4th millennium BCE |

## Craft

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Ground stone | — | Flint, greenstone or jade nearby | `unlock_recipe polished_stone_tools`; `expand_cost − forest` | common / fast | — |
| Pottery | — | Settled people (farming or rich fishing); clay nearby | `unlock_recipe pottery`; `modify collapse_resist +` (stored food); `modify storage +` (grain keeps longer) | common / fast | Japan (Jōmon) ~14,000 BCE, before farming |
| Weaving | Cultivation or herding | Flax, cotton or wool | `unlock_recipe cloth` | common / fast | — |
| Fermenting | Cultivation | Grain, grapes, honey or fruit | `unlock_recipe wine, ale, mead` | common / fast | China ~7000 BCE, Georgia (wine) ~6000 BCE |
| Salt-making | Pottery | Brine springs, salt lakes, warm coasts | `unlock_good salt`; `unlock_recipe salted_food` | common / normal | — |
| Kilns | Pottery | Potters with fuel to spare | `yield pottery +`; the heat that copper smelting needs | common / normal | Two-chamber updraft kilns in Mesopotamia (Halaf, Samarra) ~6000 BCE |
| Flint mining | Ground stone | Chalk or limestone with flint beds | `unlock_good flint`; `yield polished_stone_tools +` | common / normal | Spiennes, Grimes Graves, Krzemionki, ~4300–2000 BCE |
| Copper working | Ground stone | Native copper or rich copper ore | `unlock_recipe copper_tools` | rare / normal | Balkans, Anatolia ~5000 BCE |
| Copper mining | Copper working | Copper ore in veins (malachite, azurite) | `modify mine_depth +` (the first step of the mine-depth chain) | rare / normal | Rudna Glava, Serbia ~5000 BCE (shafts dug with antler picks); Ai Bunar, Bulgaria ~4500 BCE |

## Building

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Villages | — | Farmers, or foragers on rich fishing | `modify pop_cap +`; `unlock_title_tier tribe` | common / fast | — |
| Palisade and rampart | Villages | — | `grant_edge walls` (weak); `modify defence +` | common / fast | — |
| Mudbrick walls | Villages | Dry land, clay | `grant_edge walls`; `modify defence ++` | common / normal | Jericho ~8000 BCE |
| Megaliths | Villages | Big stone nearby | `modify cohesion +` | common / slow | Göbekli Tepe ~9500 BCE, Stonehenge |
| Wells | Villages | Dry land with groundwater, no river or spring | `expand_cost − dry`; `modify pop_cap + dry` | common / normal | The Mylouthkia and Shillourokambos wells, Cyprus ~9000–8500 BCE; Atlit-Yam ~7000 BCE; Kückhoven's timber-lined well ~5100 BCE |
| Longhouses | Villages, ground stone | Forest farmland | `modify pop_cap + forest`; `modify storage +` | common / fast | Linear Pottery houses 30–40 m long, Hungary to the Paris Basin ~5500–4900 BCE; Iroquois longhouses ~1100 CE |
| Pile dwellings | Villages, ground stone | Lake shores and marshes | `expand_cost − marsh lake`; `modify defence + lake` | common / slow | Hemudu stilt houses on the Yangtze ~5000 BCE; Alpine lake villages ~5000–800 BCE; crannogs from ~800 BCE |
| Dug houses | Villages | Loess and soft rock | `expand_cost − loess` (dug, not built: warm in winter, cool in summer, no timber needed) | common / slow | Longshan cave houses (yaodong) on the Loess Plateau ~2500 BCE; Cappadocia's rock houses and underground cities from ~800 BCE; Matmata, Tunisia |
| Causewayed enclosures | Villages | Scattered farming villages with no towns | `modify cohesion +`; `modify trade_reach +` | common / fast | About 70 in Britain, built in a burst of ~200 years from ~3700 BCE; Langdale and Cornish axes found at them |
| Ancestor shrines (culture module) | Villages | Villages that bury their dead at home | `modify cohesion +`; `modify culture_drift −` | common / normal | Plastered skulls at Jericho and 'Ain Ghazal, burials under house floors at Çatalhöyük, ~7500–6000 BCE |

## War

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Sling and mace | Ground stone | Peoples who have fought (war experience) | `grant_edge slings_and_maces` | common / fast | Clay sling shot at Çatalhöyük ~7000 BCE; the mace, the first weapon made only for people; Talheim's massacre ~5000 BCE |
| Shields | Sling and mace | — | `modify defence +` in battle | common / fast | Shown on the Stele of the Vultures ~2450 BCE; older ones of hide and wood rotted, so how old is unknown |

Bows are known from the start; this is the Neolithic's first war tech.

## Culture: archetype trees (the land's own techs)

Specialities one people made of its land, in `techs/culture/<land>.tsv`. Rolled only by people living on that land (the `land` column); others can copy them. See [the archetype trees](README.md#archetype-trees-the-lands-own-techs).

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Acorn leaching (forest) | Pits and drying | Oak woods | `modify wild_cap + temperate forest` (washing out the tannin makes acorns a staple) | rare / slow | Jōmon Japan's waterlogged acorn pits from ~5000 BCE; California, whose acorn-eaters were among the densest foragers anywhere |

## Disease (the disease module's branch)

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Herbal lore | — | Peoples who have suffered outbreaks (disease experience) | `modify lethality people −` | common / slow | Ötzi's birch polypore ~3300 BCE |

## Transport

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Dugout canoe | Ground stone | Rivers, lakes, sheltered coasts with big trees | `modify trade_reach + rivers`; `modify sea_reach =80`; `modify sail_km_per_day =40` | common / fast | — |
| Outrigger canoe | Dugout canoe | Warm coasts and islands | `modify sea_reach =400`; `modify sail_km_per_day =80`; `unlock_way_of_life island_seafarers` | once / slow | Austronesians ~3000 BCE |
| Skis and snowshoes | — | Long snowy winters | `modify trade_reach + snow`; `expand_cost − snow` | common / fast | Ski fragments at Vis I, northwest Russia ~6000 BCE; the Kalvträsk ski, Sweden ~3200 BCE |
| Dog sleds | Sledge | Tundra and sea ice | `expand_cost − tundra ice`; `modify trade_reach + tundra` | rare / normal | Zhokhov Island, Siberia, ~7000 BCE: sled runners and bred sled dogs |
| Sledge | — | Snow and ice, or for hauling stone | `modify trade_reach + snow` | common / fast | — |
| Wheel | Copper working | Flat open land | `modify trade_reach +`; `modify army_size +` (supply) | once / normal | Mesopotamia / steppe ~3500 BCE; known in Mesoamerica only on toys (no draught animals) |

## Rule

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Elders and big men | Villages | — | `unlock_title_tier tribe` | common / fast | — |
| Granaries | Pottery or mudbrick walls, cultivation | Grain surplus | `modify collapse_resist +`; enables redistribution; `modify storage +` | common / normal | — |
| Chiefdom | Granaries | A big surplus in a few baronies | `unlock_title_tier chiefdom`; `modify admin_reach +`; `unlock_fiscal land_tax` (crude: gifts and dues); the first realm treasury | common / normal | — |
| Nobility | Chiefdom | A chiefdom whose chiefs rule chiefs | `unlock_title_tier nobility`: a ranked class of chiefly families ruling districts under a high chief | common / normal | Hawaii's aliʻi, Cahokia ~1050 CE, Wessex in Stonehenge's time |

## Scholarship

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Sky calendar | Cultivation | — | `modify yield grain +` (sowing on time) | common / fast | — |
| Counting tokens | Granaries | — | `modify trade_volume +`; leads to writing; `modify gather +` | rare / normal | Clay tokens in Mesopotamia ~8000 BCE |
