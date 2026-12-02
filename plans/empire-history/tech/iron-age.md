# Techs: Iron Age and classical (1,200 BCE–500 CE)

Part of the [tech tree](README.md). Iron is everywhere, unlike tin, so once smelting spreads, arms stop being a palace
monopoly: bigger armies, the first steppe empires, coins, roads and the great classical empires. Their end is the model
for loss in collapse: roads, concrete and literacy fade where the institutions behind them fall.

Columns: *Invent / spread* = how hard to invent / how easily it spreads (see [README](README.md)); † = fragile, can be
lost in a collapse. Every tech here is core unless its section names a module.

**Markers** (2026-11-26, `target_year`): Bloomery iron −1200, Coinage −600, Paper −100.

**Filled 2026-11-26** ([coverage](coverage.md)): Dromedary (Camel saddle needed it; a species since 2026-12-02, [land](../land/README.md)), State granaries (storage),
Inspectors (the treasury module's, for its corruption feature), Marsh drainage (the disease module's, the people's one defence against a vector, added 2026-11-26), Chancery standard (the culture module's; a chancery language is the same thing). Folded: sealed jars and amphorae into Merchant ships; a defence against crop pests
into Two-field rotation; the censorate into Inspectors. Left out: hardy breeds (the tsetse-tolerant N'Dama cattle came
from selection over millennia, not an invention; if anything models them, it is the disease module, herds that suffer
harden). Locust hunts wait for the castle era, where their dates are. The module branches (religion, culture, trade)
come with each module's own pass, after the castle era.

## Food

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Iron tools | Bloomery iron | — | `expand_cost −− forest`; `yield grain +` | common / fast | — |
| Water-lifting | Shaduf, geometry and engineering | Dry river land | `unlock_chip canals 3`; `yield grain ++ dry river land` | rare / normal | Archimedes' screw, the noria, the sakia |
| Rotary quern | Iron tools | — | `yield grain +` | common / fast | — |
| Water mill | Rotary quern, geometry and engineering | Rivers with fall | `yield grain ++ river` | rare / normal | ~300 BCE |
| Seed drill | Ard plough, iron tools | — | `yield grain +` (rows waste less seed) | rare / slow | Babylonian seeder plough ~1500 BCE; Han iron multi-tube drill, Zhao Guo ~85 BCE; Europe only in the 1700s |
| Sugar refining | Pottery | Hot, wet sugarcane land | `unlock_good sugar` (a new good) | rare / slow | Crystal sugar (khanda) in Gupta India ~350 CE; Jundishapur, Persia ~600; the Arab Mediterranean ~700–900 |
| Two-field rotation | Fallow and manuring | — | `yield grain +`; `modify outbreak_odds crops −` (pests lose their host every other year) | common / fast | — |
| Grafted orchards | Orchards and vines | — | `yield oil_fruit +`; `yield wine +` | rare / normal | — |

## Animals

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Hay and byres | Iron tools | Herders with cold winters | `modify lethality herds −`; `modify yield livestock +` | common / normal | Byres in north European longhouses ~1500 BCE; hay cut with the long scythe, Iron Age and Roman |
| Camel saddle | Pack animals | Hot desert, where a desert mount is kept | `modify trade_reach +++ desert`; `grant_edge camel_corps`; `unlock_way_of_life desert_nomads` | once / normal | North Arabian saddle ~500–100 BCE |
| Royal studs | Bit and bridle, kingship | Realms that keep horses | `modify army_size + cavalry` | rare / slow | Achaemenid Nisaean horses ~500 BCE; Han China's "heavenly horses" ~100 BCE |
| Mounted warfare | Bit and bridle, composite bow | Steppe | `unlock_way_of_life steppe_nomads`; `grant_edge cavalry` | rare / fast | Cimmerians, Scythians ~900 BCE |
| Horse archery | Mounted warfare | Steppe | `grant_edge horse_archers`; *use* needs horses + grass | rare / normal | Scythians, Xiongnu, Parthians |
| War elephants | Kingship | Where a war beast is caught: wild elephant range (Aw, Am, forest edge) | `grant_edge elephants`; *use* needs elephants | rare / slow | India, then the Hellenistic kingdoms and Carthage |
| Breast-strap harness | Wheel, bit and bridle | — | `modify trade_reach + land` | rare / normal | China |

## Craft

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Bloomery iron | Copper smelting | Iron ore (bog iron, ironstone) + charcoal | `unlock_recipe iron`; `grant_edge iron_arms` | rare / normal | Anatolia, Levant ~1200 BCE; West Africa independently? (debated) |
| Steel | Bloomery iron | — | `grant_edge iron_arms` (strong); quality + | rare / normal | — |
| Cast iron | Bloomery iron, stoneware and glaze | A hot kiln tradition | `yield iron +++`; cheap tools | rare / **guarded** | China ~500 BCE, alone for a thousand years |
| Crucible steel | Steel | — | top-quality blades (luxury + edge) | once / **guarded** | South India, Sri Lanka (wootz) |
| Glassblowing | Faience and glass | — | `yield glass +++` (cheap glass) | once / fast | Levant ~50 BCE |
| Cotton gin | Weaving | Where cotton grows | `yield cloth + hot` (two cranked rollers pull the fibre off the seed) | rare / slow | Roller gin painted at Ajanta ~500 CE; India's worm-gear roller gin in the 1200s |
| Paper | Writing, weaving | Bark, hemp or rag fibre | `modify scholarship +`; `modify admin_reach +` | once / **guarded** | China: hemp paper ~100 BCE; Cai Lun's ~105 CE |
| Lacquer and fine silk weaving | Silk reeling | — | luxury quality + | rare / guarded | — |

## War

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Iron weapons | Bloomery iron | — | `grant_edge iron_arms`; `modify army_size ++` (cheap arms for many) | common / fast | — |
| Heavy infantry | Bronze cuirass, one of kingship or assemblies | A drilled people (a city-state or kingdom) | `grant_edge heavy_infantry`; `counter_edge chariots` | rare / normal | Phalanx, legion |
| Linen armour | Weaving | Flax | `modify defence +` in battle | common / normal | The Greek linothorax ~600 BCE, glued layers of linen |
| Lamellar | Scale armour | — | `modify defence +` in battle | rare / normal | Small plates laced to each other: Assyria ~800 BCE, then the steppe, China and Japan |
| Mail | Iron tools | — | `modify defence +` in battle; `counter_edge composite_bows` (part) | rare / normal | Riveted iron rings: Celtic Europe ~300 BCE, then Rome's *lorica hamata* |
| Cavalry | Mounted warfare | Grass and horses | `grant_edge cavalry`; `counter_edge chariots` | rare / fast | — |
| Torsion siege engines | Rams and ladders, geometry and engineering | — | `grant_edge siege_engines`; `modify siege ++`; `counter_edge walls` (part) | rare / normal | Syracuse ~400 BCE |
| Sapping | Rams and ladders, iron tools | — | `modify siege +`; `counter_edge walls` (tunnelling under walls and collapsing them) | rare / normal | Assyrian sappers on Ashurnasirpal II's reliefs, ~865 BCE; Lachish, 701 BCE; Rochester, 1215 |
| Early crossbow | Bronze weapons or bloomery iron, composite bow | — | `grant_edge crossbows` | rare / **guarded** | China ~500 BCE |
| Triremes | Plank ships, iron tools | Warm seas | `grant_edge navy` (strong) | rare / normal | — |
| Naval arsenal | Plank ships, census and tax | Realms that keep big fleets | `modify ship_upkeep −` (ships kept longer and cheaper, less rot) | rare / normal | Athens' ship sheds at Piraeus; Carthage's round harbour; later the Venice Arsenal (from 1104) |
| Coast watch | Plank ships, city walls | Coasts raided from the sea (raid experience) | `modify sea_surprise −−` (beacons and coast guards warn the coast) | common / normal | The Saxon Shore forts (3rd century CE); Byzantium's beacon line (9th century) |
| Professional army | Coinage, census and tax | — | `modify army_size ++`; paid soldiers: wages from the treasury, arrears when it runs dry | rare / normal † | Marian Rome, Qin |

## Building

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Stone fortifications | City walls, ashlar masonry | Good stone | `grant_edge walls` (strong); `modify defence ++` | common / normal | — |
| Drainage wheels | Water mill, copper mining | Mines below the water table | `modify mine_depth +` (wheels lift water out of the shafts: the band under the water table opens; see [population](../realms/population.md#deposits-the-best-ore-goes-first-decided-2026-11-26)) | rare / slow | Roman wheels at Rio Tinto, 1st–2nd c. CE |
| Roads | Provinces and governors | — | `modify admin_reach ++`; `modify trade_reach ++ land`; `modify army_size +` (moves) | rare / normal † | Persian royal road, Roman roads, Qin roads |
| Wheelbarrow | Wheel, iron tools | — | `modify trade_volume +`; `modify army_size +` (supply) | rare / slow | Han tomb reliefs ~100 CE; Zhuge Liang's "wooden ox" for army supply ~230 CE; Europe only ~1170 |
| Arch and vault | Ashlar masonry, geometry and engineering | — | enables aqueducts, bridges, big halls | rare / normal | — |
| Concrete | Arch and vault | Volcanic ash (or lime) | `modify defence +`; harbours in open sea | once / normal † | Rome; lost in the west after 500 CE |
| Treadwheel crane | Geometry and engineering | — | `modify build_cost −` (a new stat); `modify trade_volume + port` | rare / normal | Lifting holes in Greek blocks from ~515 BCE; Vitruvius's polyspastos ~25 BCE; harbour cranes at Utrecht 1244, Bruges 1288, Gdańsk 1442 |
| Multi-storey houses | Ashlar masonry | Crowded big towns | `modify pop_cap + town` (more disease comes by itself: crowd diseases follow density) | rare / normal | Rome's insulae (Augustus capped them at ~20 m), Ostia; Fustat's 5–7 storey houses, up to 14 by Nasir Khusraw's count (1047) |
| Aqueducts | Arch and vault | Towns | `modify pop_cap ++ town`; `modify outbreak_odds people − water` | rare / normal † | — |
| Cisterns | City walls | Dry land | `modify defence +` (sieges); `modify pop_cap + dry town`; `modify outbreak_odds people − water` | common / normal | — |
| Frontier walls | Stone fortifications, census and tax | A long border with nomads | `counter_edge horse_archers` (part); upkeep from the treasury | rare / slow | Great Wall, Hadrian's Wall |

## Transport

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Galleys | Plank ships, iron tools | Enclosed seas | `modify sail_km_per_day =100` (oars); `grant_edge navy` | common / fast | — |
| Merchant ships | Plank ships, coinage | — | `modify trade_volume ++ sea` (bulk grain); `modify sea_reach =1000`; `modify sail_km_per_day =110`; `modify storage +` (sealed jars and amphorae: goods keep) | rare / fast | Grain ships to Rome; wine and oil amphorae across the Mediterranean |
| Monsoon sailing | Square sail, astronomy | **Coasts with reversing monsoon winds** | `modify trade_reach +++ sea`; `modify sea_reach =2500` in the monsoon's season | once / normal | Red Sea–India ~100 BCE |
| Harbours and lighthouses | Plank ships, ashlar masonry | Coast | `modify trade_volume + sea`; `modify sea_reach +` | rare / normal † | Pharos of Alexandria |

## Trade

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Coinage | Weights and measures | **owns gold_silver** (or bronze) | `modify trade_volume +++`; `modify admin_reach +` (tax in coin); `unlock_fiscal coin`; `unlock_fiscal debase` | rare / fast | Lydia ~600 BCE, China and India soon after |
| Markets | Coinage | Towns | `modify trade_volume ++`; market exchange takes over from the palace | common / fast | — |
| Caravanserais | Camel saddle or donkey caravans, roads | Long dry routes | `modify trade_reach ++ land` | rare / normal | — |
| Banking | Coinage, writing | Big towns | `modify trade_volume +`; `unlock_fiscal debt`; `modify credit +` | rare / normal † | — |
| Trading colonies | Merchant colonies, galleys | — | `modify trade_reach +++`; can seed a new realm overseas | rare / normal | Phoenicians, Greeks |

## Rule

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Alphabet | Writing | — | `modify spread ++`; `modify scholarship +`; writing is no longer fragile once it has the alphabet | once / **fast** | Proto-Sinaitic ~1800 BCE, then Phoenician |
| Provinces and governors | Writing, kingship | — | `unlock_structure appointed`; `modify admin_reach +++`; `unlock_fiscal sell_offices` | rare / normal | Assyria, Persia |
| Census and tax | Provinces and governors | — | `modify army_size +`; `unlock_fiscal land_tax` (full); `unlock_fiscal tax_farming`; `modify gather ++` | rare / normal † | — |
| Relay posts | Roads, bit and bridle | — | `modify admin_reach ++` | rare / normal † | Persian *angarium*, Roman *cursus publicus* |
| Assemblies | Law code | City-states | `unlock_structure league, elective`; `modify cohesion +` within a town | rare / slow | Athens, Rome, the Licchavi |
| Civic religion | Kingship | — | `modify cohesion +` | common / normal | — |
| State granaries | Granaries, writing | A state with a treasury and harvests that swing | `modify storage ++`; `modify collapse_resist +`; famine relief: the treasury buys cheap and sells dear | rare / normal † | Li Kui's price-levelling granaries in Wei ~400 BCE; Han China's ever-normal granaries, 54 BCE |

## Rule: culture (the culture module's branch)

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Chancery standard | Writing, provinces and governors | A realm ruling several peoples | `modify culture_drift −` (the versions it rules are pulled towards the court's); `modify admin_reach +` | rare / normal † | Persia's Imperial Aramaic ~500 BCE; Qin's one script, 221 BCE, which held Chinese together in writing while the spoken varieties drifted far apart |
| Colonies and new cities | Merchant colonies or provinces and governors | A realm with open or conquered land | `modify court_pull +` (new towns speak the founders' tongue) | rare / normal | Greek colonies from ~750 BCE; Alexander's Alexandrias ~330 BCE; Rome's coloniae, Latin spreading with them |
| Mass resettlement | Provinces and governors | A realm ruling several peoples | `modify court_pull +`; `modify culture_drift −` (peoples mixed, none left whole to split off) | rare / slow | Assyria moved whole peoples from ~745 BCE, and Aramaic spread in their wake; the Inca mitma |
| Citizenship for subjects | Law code, provinces and governors | A realm ruling several peoples | `modify court_pull ++` (subjects who can become citizens take up the court's ways) | rare / normal | Rome gave Latin rights and then citizenship to the Italians (89 BCE) and to every free man (212 CE) |
| A literary canon | Writing, libraries | Courts with schools | `modify culture_drift −` | rare / normal † | The Confucian classics; Homer as the Greek schoolbook; classical Sanskrit: one written standard every elite learned |

## Rule: treasury (the treasury module's branch)

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Inspectors | Provinces and governors | A realm with appointed governors (corruption felt) | `modify corruption_growth −` (the treasury's corruption feature); `modify gather +` | rare / normal † | Persia's "King's Eye" ~500 BCE; the Qin and Han censorate, which grew from it in China |
| State monopolies | Salt-making, census and tax | — | `unlock_fiscal monopoly` (a new tool); `modify gather +` | rare / slow | The Han salt and iron monopoly, 117 BCE; the Ptolemies' oil monopoly, ~259 BCE |

## Scholarship

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Geometry and engineering | Mathematics | — | needed by arches, siege engines, mills | rare / normal | — |
| Maps | Geometry and engineering, astronomy | — | `modify sea_reach +`; `modify admin_reach +` | rare / normal | — |
| Libraries | Writing, palaces or monuments (temples) | Big towns | `modify scholarship ++`; keeps fragile Scholarship techs through a collapse | rare / slow † | Alexandria, Nineveh |

## Culture: archetype trees (the land's own techs)

Specialities one people made of its land, in `techs/culture/<land>.tsv`. Rolled only by people living on that land (the `land` column); others can copy them. See [the archetype trees](README.md#archetype-trees-the-lands-own-techs).

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Felt and yurts (steppe) | Fleece breeding | Cold steppe herders | `expand_cost − steppe`; `modify pop_cap + cold` (warm housing that moves with the herds) | common / fast | Herodotus on Scythian felt tents ~440 BCE; Pazyryk felt hangings, Altai ~400 BCE |
| Qanats (desert) | Iron tools, irrigation ditches, wells | Dry land under mountains (groundwater) | `expand_cost −− desert foothills`; `yield +` | rare / normal | Persia ~800 BCE |
| Corvus (sea) | Galleys | — | `counter_edge navy` (soldiers board instead of out-rowing better seamen); can be lost | once / slow | Rome at Mylae, 260 BCE; dropped after storm losses ~255 BCE |
| Chinampas (rivers and lakes) | Raised fields | Shallow lake basins | `unlock_chip raised_fields`; `yield +++ lake`; `modify pop_cap ++` | once / slow | Valley of Mexico |
| Fish ponds (rivers and lakes) | Irrigation ditches | River land | `modify yield + river` | rare / normal | Roman piscinae, 1st century BCE; carp ponds credited to Fan Li (~500 BCE, by tradition) |

## Disease (the disease module's branch)

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Schools of medicine | Medicine | — | `modify lethality people −` | rare / normal | — |
| Marsh drainage | Irrigation ditches, iron tools | Warm wet lowland towns that have suffered marsh fever (disease experience) | `expand_cost − marsh`; `modify outbreak_odds people − vector` (fewer pools, fewer mosquitoes: drained for bad air, miasma, the wrong reason, and it worked) | rare / slow † | The Etruscan *cuniculi* in Latium (from ~500 BCE), Claudius's drain of the Fucine Lake (52 CE), Song China's polders |
