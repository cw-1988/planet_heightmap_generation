# Techs: Bronze Age (3,300–1,200 BCE)

Part of the [tech tree](README.md). Cities, writing, kings and bronze. Bronze needs **copper and tin**, and tin is
scarce, so this is the era of long tin routes and of palaces that gather and hand out goods. When the routes break, the
realms that depend on them fall hard.

Columns: *Invent / spread* = how hard to invent / how easily it spreads (see [README](README.md)); † = fragile, can be
lost in a collapse. Every tech here is core unless its section names a module.

**Markers** (2026-11-26, `target_year`): Writing −3200, Tin bronze −3000, Chariot warfare −2000.

**Filled 2026-11-26** ([coverage](coverage.md)): Rams and ladders (siege), Loans at interest (credit), Drains and
latrines (people), Animal healing (herds). Folded: sapping and ramps into Rams and ladders; Hammurabi's caps on interest
into Law code; keeping the sick apart into Medicine; culling sick herds into Animal healing; stubble burning into the
Neolithic's Fallow and manuring. Storage is served by Palaces and Palace stores; ice houses are left out as a luxury.

## Food

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Ard plough | Cultivation, herding | Light soils | `yield grain ++`; `modify pop_cap +` | rare / normal | Mesopotamia ~4000–3000 BCE; pulled by oxen |
| Canal irrigation | Irrigation ditches, writing | One big river through dry land | `unlock_chip canals 2, flood_farming 2`; `yield grain +++ dry river land`; `modify cohesion +` | rare / normal † | Mesopotamia, Egypt, Indus |
| Dams and reservoirs | Irrigation ditches | Dry land with seasonal floods (wadis) | `yield grain + dry`; `modify storage +` (the flood kept for the dry season) | rare / slow | Jawa, Jordan ~3000 BCE; Sadd el-Kafara, Egypt ~2600 BCE (washed out); Marib, Yemen from ~1750 BCE; Sri Lanka's tanks from ~300 BCE |
| Shaduf | Irrigation ditches | Dry river land | `yield grain +` | common / fast | ~2000 BCE |
| Orchards and vines | Cultivation | Mediterranean-type climate (Cs) | `unlock_good oil_fruit`; `yield wine +` | rare / normal | Levant, Aegean |
| Raised fields | Cultivation | Wet lowlands, lake shores | `unlock_chip raised_fields`; `expand_cost − marsh`; `yield +` | rare / slow | Lake Titicaca, Maya lowlands |

## Animals

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Fleece breeding | Dairying, weaving | Where sheep are kept | `unlock_good wool` | rare / normal | Woolly sheep in Mesopotamia, 4th millennium BCE; wool cloth common by ~3000 BCE |
| Bit and bridle | Herding | Steppe, where a mount is kept | `modify trade_reach + steppe`; `modify expand_cost − steppe` | rare / normal | Riding with a bit ~2000 BCE (Sintashta); Botai's earlier bit wear is disputed |
| Mule breeding | Bit and bridle, pack animals | Where horses and donkeys are both kept | `modify trade_reach + land` | rare / normal | Anatolia and the Near East, 2nd millennium BCE |
| Hive beekeeping | Pottery | Where honeybees live wild | none yet (a step) | rare / normal | Niuserre's relief, Egypt ~2400 BCE; the hives of Tel Rehov ~900 BCE |
| Animal healing | Herding, herbal lore | Herders who have lost herds (herd losses suffered) | `modify lethality herds −` | common / slow | The Kahun veterinary papyrus, Egypt ~1800 BCE |
| Chariot horses | Bit and bridle, spoked wheel | Steppe edge | `unlock_recipe chariots` | once / normal | Sintashta ~2000 BCE |

## Craft

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Silk reeling | Weaving | Where silkworms are kept (mulberry: Cfa, Cwa) | `unlock_good silk` | once / **guarded** | China ~3000 BCE (Silk-making until 2026-12-02) |
| Copper smelting | Copper working, kilns, copper mining | Copper ore (most deposit types) | `unlock_good copper` from ore, not just native copper | rare / normal | — |
| Arsenical bronze | Copper smelting | Copper ores with arsenic (sulfide deposits) | `grant_edge bronze_arms` (weak) | rare / normal | ~4000 BCE |
| Tin bronze | Copper smelting | **owns copper and tin** | `unlock_recipe bronze`; `grant_edge bronze_arms` | rare / normal; *use* needs tin | ~3000 BCE |
| Lost-wax casting | Tin bronze | — | `yield bronze +`; luxury quality + | rare / normal | — |
| Potter's wheel | Pottery | Towns | `yield pottery ++` | rare / fast | Mesopotamia ~3500 BCE |
| Stoneware and glaze | Potter's wheel | Kaolin or fire clay; a hot kiln tradition | none yet (Porcelain and Cast iron need it: the hot kiln) | rare / slow | China (Shang) ~1500 BCE: high-fired, glazed |
| Faience and glass | Pottery, copper smelting | Glass sand + soda | `unlock_recipe glass` | rare / slow | Egypt, Mesopotamia ~1500 BCE |
| Purple dye | Weaving | Murex shells on a warm coast | `unlock_good dyes` (purple); top luxury | once / **guarded** | Crete, Phoenicia |
| Gold- and silver-working | Copper smelting | Gold or silver deposits | `unlock_good gold_silver` as treasure | common / fast | — |

## War

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Bronze weapons | Tin bronze | — | `grant_edge bronze_arms`; `modify army_size +` | rare / normal; *use* needs bronze | — |
| Composite bow | Herding | Horn, sinew and wood | `unlock_recipe composite_bows`; `grant_edge composite_bows` | rare / normal | ~2000 BCE |
| Chariot warfare | Chariot horses, bronze weapons | Flat open land | `grant_edge chariots` | rare / fast | ~1800–1200 BCE |
| Helmets | Copper working | — | `modify defence +` in battle | common / normal | Copper helmets in the royal tombs of Ur ~2500 BCE |
| Bronze cuirass | Tin bronze | Bronze in plenty | `modify defence +` in battle | rare / normal | The Dendra panoply ~1400 BCE; the hoplite bell cuirass ~700 BCE |
| Scale armour | Tin bronze, weaving | — | `modify defence +` in battle | rare / normal | Bronze scales sewn on cloth or leather: Nuzi and Egypt ~1500 BCE |
| Rams and ladders | Bronze weapons | Realms that have fought walled seats (war experience) | `grant_edge siege_engines` (weak); `modify siege +` | common / normal | Egyptian reliefs ~2400 BCE; sapping; earth ramps, later Assyria's at Lachish (701 BCE) |
| City walls | Mudbrick walls, kingship | Towns | `grant_edge walls` (strong); `modify defence +++` | common / fast | — |

## Building

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Monuments | Chiefdom, granaries | — | `modify cohesion ++`; monument spending from the treasury | common / slow | Pyramids, ziggurats |
| Ashlar masonry | Monuments, copper working | Good building stone | `modify defence +`; enables stone castles later | rare / normal | — |
| Palaces | Kingship | — | `modify admin_reach +`; `modify trade_volume +` (redistribution); `modify storage +`; a high crown share near the palace | common / normal † | Knossos, Mycenae |

## Transport

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Spoked wheel | Wheel, tin bronze | — | `modify trade_reach +`; enables chariots | once / normal | ~2000 BCE |
| Square sail | Dugout canoe, weaving | Coasts, big rivers with steady wind | `modify sea_reach =150`; `modify sail_km_per_day =80`; `modify trade_reach ++ sea` | rare / normal | Nile ~3500 BCE |
| Plank ships | Square sail, tin bronze | Ship timber | `unlock_recipe ships`; `grant_edge navy`; `modify sea_reach =500`; `modify sail_km_per_day =90` | rare / normal | — |
| Wayfinding | Outrigger canoe | Island seas | `modify sea_reach =1500` (open ocean) | once / slow | Austronesian, later Polynesian voyages |
| Donkey caravans | Pack animals | Dry land | `modify trade_reach ++ land` | common / fast | Assyrian tin trade |

## Trade

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Weights and measures | Counting tokens | Towns | `modify trade_volume +`; `unlock_fiscal tolls` | rare / fast | — |
| Seals | Weights and measures | — | `modify trade_volume +`; `modify trade_reach +` | rare / fast | Indus seals in Mesopotamia |
| Palace stores | Palaces, writing | — | `modify trade_volume ++` (redistribution); `modify collapse_resist +`; `modify storage ++` | common / normal † | — |
| Loans at interest | Writing, weights and measures | Towns with temple or palace stores | `modify credit +` | rare / normal | Sumerian temple loans of silver and grain, before 2000 BCE |
| Merchant colonies | Seals, donkey caravans or plank ships | — | `modify trade_reach +++`; `modify trade_border −` (a protected merchant quarter abroad, by treaty with the host) | rare / normal | Assyrian *karum* at Kanesh; later the *funduq* and the Venetian *fondaco* |

## Rule

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Kingship | Nobility, one of mudbrick walls or monuments | — | `unlock_title_tier king`; `modify admin_reach ++` | rare / normal | — |
| Writing | Counting tokens, kingship | Cities | `modify admin_reach ++`; `modify scholarship +`; `modify spread +`; `modify gather +` | rare / slow † | Mesopotamia, Egypt, China, Mesoamerica (independently) |
| Knot records | Chiefdom | No writing nearby | Same as writing but weaker; `modify gather +` (weaker) | rare / slow † | Inca *quipu* |
| Scribes | Writing | — | `unlock_structure appointed` (early); `modify cohesion +`; `modify gather +` | rare / normal † | — |
| Law code | Writing, kingship | — | `modify cohesion ++`; `modify corruption_growth −`; `modify rule_bound +` (caps on interest, Hammurabi ~1750 BCE: a fifth on silver, a third on grain) | rare / normal | Code of Ur-Nammu, Hammurabi |
| Divine kingship | Kingship, monuments | — | `modify cohesion ++`; `modify collapse_resist −` when the dynasty fails | common / slow | Egypt |
| Tribute | Kingship | — | `unlock_structure tribute` | common / fast | — |
| Emperors | Kingship, writing | A king who rules other kings | `unlock_title_tier emperor` | rare / normal | Sargon of Akkad ~2300 BCE |

## Rule: slavery (the slavery module's branch)

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Debt release | Law code | Realms with many debt-bound after hunger years | `modify debt_bond −−` (fewer debtors fall unfree in hard years) | rare / normal | Hammurabi's three-year cap ~1750 BCE; Solon's cancellation (*seisachtheia*) ~594 BCE |
| Co-regency | Kingship | — | `modify claimants −` (a new stat: the heir is crowned while the ruler lives) | rare / slow | Amenemhat I and Senusret I, Egypt ~1960 BCE; the Capetians crowned each heir in his father's lifetime, 987–1179 |

## Scholarship

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Mathematics | Writing | — | `modify scholarship +`; needed by later building and astronomy | rare / normal | Base 60 in Mesopotamia |
| Astronomy | Sky calendar, writing | — | `yield grain +`; `modify sea_reach +` | rare / normal | — |

## Culture (the culture module's branch)

Added 2026-12-02: what holds a people together, and what spreads the court's culture to the peoples it rules.

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Oral epic and sacred song | Chiefdom | Peoples with chiefs and bards | `modify culture_drift −` (a fixed text sung word for word holds the language) | common / normal | The Vedas, passed on word for word from ~1500 BCE; Homer's songs and Gilgamesh, sung long before they were written |
| Hostages and court schools | Kingship | A realm with vassal lords | `modify court_pull +` (vassals' heirs raised at court take its culture home) | common / normal | Egypt raised Nubian and Syrian princes at court ~1450 BCE; Rome its client kings' sons; the Inca schooled conquered lords' heirs in Cusco |

## Culture: archetype trees (the land's own techs)

Specialities one people made of its land, in `techs/culture/<land>.tsv`. Rolled only by people living on that land (the `land` column); others can copy them. See [the archetype trees](README.md#archetype-trees-the-lands-own-techs).

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Windcatchers (desert) | Villages | Hot, dry land | `modify pop_cap + hot dry` (a tower catches the wind and cools the house) | rare / slow | A windcatcher (malqaf) painted in Nebamun's tomb, Egypt ~1350 BCE; the Persian badgir towers of Yazd; the Gulf towns |
| Clam gardens (sea) | Fish weirs and nets | Sheltered rocky coasts | `modify wild_cap + coast` (rock walls at low tide build up beaches for clams) | rare / slow | Quadra Island, British Columbia, ~1500 BCE; the Northwest Coast up to Alaska |

## Disease (the disease module's branch)

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Medicine | Writing, herbal lore | — | `modify lethality people −`; `modify outbreak_spread people − contact` (keeping the sick apart: a Mari letter, ~1770 BCE) | common / slow | — |
| Drains and latrines | Mudbrick walls, pottery | Towns that have suffered outbreaks (disease experience) | `modify outbreak_odds people − water` | common / normal | Indus cities (Mohenjo-daro) ~2500 BCE; Mesopotamian drains |
