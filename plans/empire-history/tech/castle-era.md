# Techs: Castle era (500–1,450 CE)

Part of the [tech tree](README.md). After the classical empires break, power goes local: lords, castles and armoured
riders, while the steppe produces the biggest land empire of all. Farming moves into heavy, wet soils, trade revives
through leagues, credit and the Indian Ocean, and paper and printing spread learning. The era (and the simulation) ends
**before gunpowder**: the edges here are the last ones the pack knows.

Columns: *Invent / spread* = how hard to invent / how easily it spreads (see [README](README.md)); † = fragile, can be
lost in a collapse. Every tech here is core unless its section names a module.

**Markers** (2026-11-26, `target_year`): Stirrups 300 (before the era's start; a marker is a tech's first appearance
anywhere), Woodblock printing 700, Compass 1040, Carrack 1400.

**Filled 2026-11-26** ([coverage](coverage.md)): Locust hunts (crops), Quarantine (people, the disease module's),
Voyaging canoe (the sea), Kayak and toggling harpoon (the Arctic hunters' way of life), Translation schools (the culture
module's), Funded public debt (the treasury module's). Folded: a defence against crop
pests into Three-field rotation; horse medicine (the *Hippiatrica*, the *baytara*) into Warhorse breeding; the
lazaretto into Quarantine. Storage needs nothing new: State granaries and the earlier stores serve.

## Food

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Heavy plough | Ard plough, iron tools | Heavy, wet clay soils (cool and wet: Cfb, Dfb) | `yield grain +30% clay`; `expand_cost − forest clay` | rare / normal | Northern Europe ~600–900 CE |
| Three-field rotation | Two-field rotation, heavy plough | Summer rain | `yield grain ++`; `yield livestock +`; `modify outbreak_odds crops −` (a third of the land rests each year) | rare / normal | — |
| Horse collar | Breast-strap harness | — | `yield grain +` (horses plough); `modify trade_reach + land` | once / normal | China, then Europe ~1000 CE |
| Windmill | Water mill | Windy, flat, few rivers | `yield grain + flat dry` | rare / normal | Persia (vertical axle) ~900, Europe (post mill) ~1180 |
| Locust hunts | State granaries | Locust lands (dry grassland edges) with crops lost to swarms | `modify outbreak_spread crops − swarm`; `modify lethality crops −` | rare / normal | Song China's 1075 edict paying for locust eggs and caught locusts |

## Animals

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Sheep walks | Transhumance, fleece breeding, merchant leagues and guilds | Herders with hills or mountains beside lowlands | `modify trade_reach +` | rare / slow | Cistercian granges, 12th century; the Mesta's charter, 1273 |
| Warhorse breeding | Royal studs, three-field rotation | — | `unlock_good warhorses`; `modify lethality herds −` | rare / normal | Destrier; the Byzantine *Hippiatrica* (10th century), the Arab *baytara* |
| Stirrups | Mounted warfare | — | enables heavy cavalry; `modify army_size + cavalry` | once / **fast** | China ~300 CE, spread west by ~700 |
| Kayak and toggling harpoon | Ground stone | Sea-ice coasts (seals, whales) | `unlock_way_of_life arctic_hunters`; `modify sea_reach + ice coasts` | once / normal | The Thule, ~1000 CE, from Alaska to Greenland |
| Horseshoes | Iron tools, bit and bridle | Wet or stony ground | `modify trade_reach + land`; cavalry works in the wet | rare / fast | — |

## Craft

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Water-powered forges | Water mill, steel | Rivers with fall | `yield iron ++` | rare / normal | — |
| Blast furnace | Water-powered forges, cast iron | — | `yield iron +++` | rare / normal | Europe ~1150 (China much earlier) |
| Spinning wheel | Weaving | — | `yield cloth ++` | rare / fast | India ~500–1000 CE |
| Treadle loom | Weaving | — | `yield cloth ++` | rare / fast | — |
| Fulling mill | Water mill, fleece breeding | Wool | `yield cloth + wool` | rare / normal | — |
| Porcelain | Stoneware and glaze | Kaolin clay; a hot kiln tradition | `unlock_good porcelain` (top luxury) | once / **guarded** | China; copied in Europe only in 1708 |
| Distilling | Fermenting, faience and glass | — | `unlock_recipe spirits` | rare / normal | — |
| Paper mills | Paper, water mill | — | `modify scholarship +`; `modify admin_reach +` | rare / normal | Baghdad ~800, after Talas |
| Woodblock printing | Paper, seals | — | `modify scholarship +`; `modify spread +` | rare / normal | China ~700 |
| Movable type | Woodblock printing | — | `modify scholarship ++`; `modify spread ++` | rare / slow | Bi Sheng ~1040, Korea's metal type ~1377 |

## War

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Heavy cavalry | Stirrups, warhorse breeding, mail | — | `grant_edge heavy_cavalry`; *use* needs warhorses | rare / normal | Frankish, Byzantine *kataphraktoi*, Persian |
| Gambeson | Linen armour, mail | — | `modify defence +` in battle | common / fast | Quilted cloth under mail or worn alone, from the 1100s |
| Coat of plates | Mail, steel | — | `modify defence +` in battle | rare / normal | Iron plates riveted inside a cloth or leather coat, ~1250 |
| Brigandine | Coat of plates | — | `modify defence +` in battle | common / normal | Small plates riveted inside cloth, ~1350 |
| Plate armour | Coat of plates, water-powered forges | Iron and water-powered forges | `modify defence ++` in battle; `counter_edge composite_bows` (part) | rare / normal | First pieces ~1300; a full harness by ~1400 (Milan, Augsburg) |
| Crossbows | Early crossbow (or steel) | — | `grant_edge crossbows`; `counter_edge heavy_cavalry` (part) | rare / fast (once out) | Europe ~1000 |
| Pike square | Iron weapons, heavy infantry | Mountains or towns of free men | `grant_edge pikes`; `counter_edge heavy_cavalry` | rare / normal | Scots *schiltron*, Swiss |
| Counterweight trebuchet | Torsion siege engines | — | `modify siege +++`; `counter_edge castles` (part) | rare / normal | — |
| Siegecraft | Torsion siege engines | Realms used to long campaigns (the supply edge) | `modify siege ++` (mining, blockade) | common / normal | — |

## Building

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Motte and bailey | Palisade and rampart, feudal vassalage | — | `grant_edge castles` (weak); `modify admin_reach +` (a lord holds his ground) | common / fast | Normans |
| Adits and pumps | Drainage wheels, water-powered forges | Old mines drowned or worked out | `modify mine_depth ++` (drainage tunnels and water-driven pumps reach far below the old workings; see [population](../realms/population.md#deposits-the-best-ore-goes-first-decided-2026-11-26)) | rare / normal | Central European adits; the Erzgebirge and Kutná Hora |
| Chimneys | Ashlar masonry | Cold lands | `modify pop_cap + cold` (heated rooms without smoke) | common / normal | English castles ~1185 (Conisbrough); ordinary houses in the 1400s–1500s |
| Coal | Copper mining | Coal seams, most where the forests are gone | `unlock_good coal` (a new good); `yield iron +` | rare / slow | Han coal ~1st century; Song ironworks on coal, ~125,000 t of iron in 1078; Newcastle sea coal to London in the 1200s |
| Stone keep | Motte and bailey, stone fortifications | Good stone, hills, river narrows (today's fort sites) | `grant_edge castles`; `modify defence +++` | rare / normal | — |
| Concentric castle | Stone keep, siegecraft | — | `grant_edge castles` (strong) | rare / normal | Crusader castles, Edward I in Wales |
| Great temples | Arch and vault, civic religion | Big towns | `modify cohesion ++` | rare / normal | — |
| Stone bridges | Arch and vault, roads | Rivers | `modify trade_reach + land`; `modify admin_reach +` | rare / normal | — |
| Grand canals | Canal irrigation, census and tax | Two big rivers close together | `modify trade_volume +++`; `modify admin_reach ++` | rare / slow † | China's Grand Canal ~600 |

## Transport

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Voyaging canoe | Outrigger canoe, wayfinding | Island seas | `modify sea_reach =4000`; `modify sail_km_per_day =120` | once / slow | Double-hulled canoes; East Polynesia settled ~1000–1200 CE, Hawaii, Rapa Nui, Aotearoa |
| Lateen sail | Square sail, plank ships | Warm seas | `modify sail_km_per_day =120` (sails into the wind) | rare / fast | Indian Ocean, Mediterranean |
| Sternpost rudder | Plank ships | — | `modify sea_reach =1500`; bigger ships | rare / normal | China ~100 CE, Europe ~1200 |
| Cog | Sternpost rudder | Rough northern seas | `modify trade_volume ++ sea` (bulk goods) | rare / normal | Hanseatic League |
| Dhow | Lateen sail, monsoon sailing | — | `modify trade_reach ++ sea`; `modify sail_km_per_day =130` | rare / normal | — |
| Junk with watertight bulkheads | Sternpost rudder | — | `modify sea_reach =3000`; `modify sail_km_per_day =130`; `modify trade_volume + sea` | rare / **guarded** | Song China; Zheng He's voyages ~1405 |
| Compass | Maps, iron tools | **owns lodestone** (magnetite) | `modify sea_reach ++` (cloudy weather, open sea) | once / normal | China ~1040, Europe ~1190 |
| Portolan charts | Compass, maps | — | `modify sea_reach +` | rare / normal | — |
| Carrack | Cog, lateen sail | — | `modify sea_reach =5000`; `modify sail_km_per_day =150` (the ocean-going ship that closes the era) | rare / normal | ~1400 |

## Trade

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Bills of exchange | Banking | — | `modify trade_reach ++` (money travels without coin); `modify credit +`; `modify gather + far` | rare / normal | — |
| Double-entry bookkeeping | Hindu-Arabic numerals, bills of exchange | — | `modify trade_volume +`; `modify corruption_growth −` | rare / normal | Italy ~1300 |
| Merchant leagues and guilds | Markets, charters and free towns | Towns along one sea or river | `unlock_structure league`; `modify trade_volume ++`; `modify trade_border −` (members' own quarters abroad) | rare / normal | Hanseatic League and its *Kontore* in London, Bruges, Bergen and Novgorod |
| Fairs | Markets | Crossroads of routes | `modify trade_volume +` | common / fast | Champagne fairs |
| Paper money | Paper, woodblock printing, civil service exams | — | `modify trade_volume +++`; `unlock_fiscal paper_money` (inflation with no metal floor) | once / slow † | Song China ~1024, Yuan |
| Sea insurance | Bills of exchange | — | `modify trade_volume + sea` | rare / normal | — |

## Rule

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Feudal vassalage | Kingship, bit and bridle | Realms whose central rule has broken, with heavy cavalry or after coin ran short | `unlock_structure feudal`; `modify admin_reach −`; `modify army_size +`; crown share ~0.2 (lords keep most revenue); `unlock_fiscal sell_offices` | common / normal | Carolingian Europe, Japan |
| Land for service | Feudal vassalage or provinces and governors | — | `unlock_structure land_for_service`; `modify army_size +`; vassals hold baronies for duty | common / fast | *Iqta*, *pronoia*, fief |
| Primogeniture | Feudal vassalage | — | `modify cohesion +`: realms no longer split between all sons; `modify elite_growth −` (younger sons get no land: they go to the church, the army or abroad) | rare / slow | — |
| Civil service exams | Provinces and governors, paper | — | `unlock_structure bureaucratic`; `modify cohesion ++`; `modify corruption_growth −−`; `modify rule_bound ++`; `modify elite_posts +` (posts open to the examined, not only the born); reform odds up | once / slow | China, Korea |
| Charters and free towns | Markets, feudal vassalage | — | `modify trade_volume +`; towns can break away | rare / normal | — |
| Parliaments | Feudal vassalage, charters and free towns | — | `modify cohesion +`; `modify collapse_resist +`; tax rises in smaller steps, blame shared; `modify credit +` | rare / slow | England, Aragon, Iceland's *Althing* |

## Rule: treasury (the treasury module's branch)

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Funded public debt | Banking, charters and free towns | Town republics with war debts | `modify credit ++` (loans pooled into one fund, paid from taxes set aside for it, shares that can be sold: lower interest) | rare / normal † | Venice's *Monte Vecchio*, 1262; Florence's *Monte Comune*, 1345; Genoa's *compere*, run by the Casa di San Giorgio from 1407 |

## Scholarship

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Hindu-Arabic numerals | Mathematics | — | `modify scholarship +`; `modify trade_volume +` | once / normal | India ~500, Baghdad, Europe ~1200 |
| Astrolabe | Astronomy, geometry and engineering | — | `modify sea_reach +` | rare / normal | — |
| Universities and madrasas | Libraries, charters and free towns or civic religion | Big towns | `modify scholarship ++` | rare / normal | Al-Qarawiyyin, Bologna, Nalanda (earlier) |
| Spectacles | Glassblowing | — | `modify scholarship +5%`; `modify trade_volume +5%`; `modify admin_reach +5%` (whoever reads: scholars, ledgers, clerks) | once / fast | Pisa ~1286 (Giordano da Pisa's sermon of 1306); all over Italy by the 1350s |

## Scholarship: culture (the culture module's branch)

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Translation schools | Libraries, paper | Big towns where several languages meet | `modify language_barrier −` (language distance counts less when techs spread) | rare / normal † | Baghdad's House of Wisdom ~830; Toledo's translators ~1150 |
| Vernacular literature | A literary canon | Courts with writers in the people's own tongue | `modify culture_drift −` (a people's own written tongue holds it together under foreign rule) | rare / normal † | Ferdowsi's Shahnameh ~1010, which kept Persian alive under Arabic letters; the Tale of Genji ~1010; Dante ~1310 |

## Culture: archetype trees (the land's own techs)

Specialities one people made of its land, in `techs/culture/<land>.tsv`. Rolled only by people living on that land (the `land` column); others can copy them. See [the archetype trees](README.md#archetype-trees-the-lands-own-techs).

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Decimal army and horde (steppe) | Mounted warfare, writing (borrowed) | Steppe | `unlock_structure decimal`; `modify army_size ++`; `modify admin_reach +++ steppe` | once / normal | The Mongol *tumen* |
| Mining freedom (mountains) | Charters and free towns | Realms with rich ore that wage miners won't fill | `unlock_holding free` (a source can be granted to free miners, who keep most of its surplus and pay an ore tithe; see [population](../realms/population.md#who-keeps-the-riches-holding-sets-the-wage-share-decided-2026-11-26)) | rare / normal | Bohemia's and Saxony's mining law: Jihlava, Kutná Hora (*Ius regale montanorum* ~1300), the Erzgebirge |
| Longbows (forest) | Iron weapons, one of feudal vassalage or land for service | Yew, a people of trained archers | `grant_edge longbows`; `counter_edge heavy_cavalry` | rare / slow (decades of training) | Wales, England |
| Greek fire (sea) | Distilling, galleys | Oil seeps nearby (crude oil) | `grant_edge greek_fire` | once / **guarded** † | Byzantium ~672; the recipe was lost |
| Tidal mills (sea) | Water mill | Tidal estuaries | `yield grain + coast` | rare / slow | Nendrum, Strangford Lough 619 CE; Basra, 900s; Atlantic Europe from the 1100s (Woodbridge 1170) |
| Pound locks (rivers and lakes) | Grand canals | Canal and river lands | `modify trade_volume + river`; `modify trade_reach + river` (a gated chamber lifts boats uphill) | rare / slow | Qiao Weiyue on the Grand Canal 984 CE; Vreeswijk, Netherlands 1373; Milan's Naviglio 1438 |

## Disease (the disease module's branch)

| Tech | Needs | Discover where | Effects | Invent / spread | Earth |
|---|---|---|---|---|---|
| Hospitals | Schools of medicine | — | `modify lethality people −` | rare / normal | Bimaristans |
| Quarantine | Hospitals, charters and free towns | Ports that have suffered plague (disease experience) | `modify outbreak_spread people −− contact` | rare / normal | Ragusa's thirty days, 1377; Venice's lazaretto, 1423 |
