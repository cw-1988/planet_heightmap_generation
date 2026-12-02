# The tech tree

Part of the [empire history design](../README.md). Goes into the pack's `techs/<module>.tsv`, one file per module
(decided 2026-12-01: one central `techs.tsv` was hard to read and to extend), or a folder of group files,
`techs/<module>/<group>.tsv`, when a module's list grows long (decided 2026-12-02; War is split this way). To see them all as a graph (needs,
effects, odds), run `node v2/tools/tech-graph.mjs` and open `builds/tech-graph.html` (each module under a heading
bar of its own; a module split into groups shows a sub-row per group, and Agriculture, Husbandry and Food sit as sub-rows under one Food heading). The techs themselves, era by era:

> **Core.** Modules add stats and effects to it (the treasury's `unlock_fiscal`; features' too, like conviction's `rule_bound`); a stat
> whose module is off is ignored. Each module lists its own techs in its own file. **Any tech can be learned while the
> tech module is on, whichever module lists it; each effect counts only while the module that reads its stat is on**
> (decided 2026-12-01: Trade off, bronze smelting is still learned, so War's bronze weapons can follow; a crop's yield
> counts under Food whichever list holds it). See
> [modules](../modules.md#each-module-brings-its-own-techs).

- [Neolithic](neolithic.md) (10,000–3,300 BCE)
- [Bronze Age](bronze-age.md) (3,300–1,200 BCE)
- [Iron Age and classical](iron-age.md) (1,200 BCE–500 CE)
- [Castle era](castle-era.md) (500–1,450 CE)

Earth dates are only a guide for the pack; on a generated world a tech appears when some realm earns it.

[Coverage](coverage.md) checks the tree the other way round: each mechanic's hook, era by era, with the gaps.

## Fields

| Field | Covers |
|---|---|
| Food | Crops, farming methods, irrigation, mills |
| Animals | Taming, herding, riding, breeding |
| Craft | Stone, pottery, cloth, metals, glass, paper, printing |
| War | Weapons, armour, ways of fighting, sieges |
| Building | Houses, walls, monuments, castles, roads, canals |
| Transport | Boats, ships, wheels, pack animals, navigation |
| Trade | How goods change hands: weights, seals, coins, markets, credit |
| Rule | How a realm is run and held together: chiefs, kings, writing, law, governors, inheritance |
| Scholarship | The written, scholarly tradition: counting, calendars, mathematics, astronomy, medicine, schools |

Belief is not a field: faiths are their own layer across realms (see [religion](../religion/README.md)). Writing, the
alphabet, paper and printing lower a faith's drift, and core techs gate the institutions a faith earns ([steps](../religion/README.md#steps-earned-over-time)).

## Columns (`techs/<module>.tsv`)

The module is the file a tech is in, or the folder: `techs/war/armour.tsv` is the War module's armour group. A group
only organises the list; nothing in a run reads it.

| Column | Meaning | Example |
|---|---|---|
| `id` | Unique key | `tin_bronze` |
| `name` | Shown name | Tin bronze |
| `field` | One of the fields above | Craft |
| `era` | The era it belongs to: a label, never a gate (the needs set when it can come) | bronze |
| `needs` | Prerequisite techs (all needed) | `copper_smelting` |
| `needs_any` | Alternatives (one needed) | `pack_animals \| plank_ships` |
| `discover` | Conditions for inventing it locally | `owns copper; owns tin` |
| `practice` | Who must be doing the work for the invent roll to count (any of them; never empty): `foragers`, `fishers`, `farmers`, `herders`, `riders`, `miners`, `smiths`, `potters`, `weavers`, `builders`, `carters`, `sailors`, `merchants`, `officials`, `scribes`, `priests`, `healers`, `soldiers` | `smiths soldiers` |
| `land` | The kinds of land it can be invented in (any of them; empty: anywhere): `tropical_forest`, `savanna`, `desert`, `steppe`, `mediterranean`, `temperate_forest`, `boreal_forest`, `tundra`, `sea_ice`, `mountains`, `hills`, `loess`, `river`, `lake`, `marsh`, `coast`, `islands` | `desert steppe` |
| `use` | Conditions for its effects to work (if different); not in the files yet | `owns tin` |
| `effects` | From the effect vocabulary below | `unlock_recipe bronze; grant_edge bronze_arms` |
| `invent` | How hard it is to invent rather than copy: `common` / `rare` / `once` | rare |
| `spread` | How easily it spreads by contact: `fast` / `normal` / `slow` / `guarded` | normal |
| `fragile` | Can be lost when a realm collapses (y/n) | n |
| `target_year` | Marker techs only: the Earth year the pace is tuned to (first appearance anywhere) | -3200 |
| `where` | The ground it needs, in words, for the coverage pass | Dry land, clay |
| `earth` | When and where Earth first had it, for the realism pass | Jericho ~8000 BCE |

The module is the file a tech is in (no column). `discover` reads `farmers`, `herders` and `coast` so far (all named
must be in the realm's own baronies); the owned goods (`owns copper`) wait for the goods. `check-pack.mjs` checks the
files: the columns, unique ids across files, known fields, eras and classes, needs that exist, effects that parse;
and that the needs and the eras agree: only a Neolithic tech may need nothing, no tech needs one of a later era, and
every tech can be reached (no loop of needs).

**Practice and land gate the invent roll** (decided and built 2026-12-02). You only
find the next step in mining, fishing or town building while you mine, fish or build: a realm rolls a tech only if
some of its people do one of the tech's `practice` words, and only in a barony whose land is one of its `land` words
(empty: anywhere). People spread, so the land under them changes, and every year they get a chance at that land's
techs. `check-pack.mjs` checks both vocabularies, that no tech lacks a practice, and that every tech can still be
reached with the practices (no practice that only its own techs give).

**Copying needs practice too, on both sides** (decided 2026-12-02). A realm picks a tech up from a neighbour only
while it holds the tech's needs and does its work itself: copying is a bonus on top of its own roll, never a roll of its
own, so the copy chance is lower than today's `COPY_*` and can't outrun the first invention. And only neighbours that
use the tech pass it on: a known tech whose work nobody along a border does is never seen there, so a belt of land that
doesn't practise it stops it spreading. Copying ignores `land`: steppe riders' horse archery reaches the farmers who keep
riders, not the ones who don't.

### Archetype trees: the land's own techs

Decided 2026-12-02 (still being explored). The main tree stays as general as it can: a tech stays in it if three
peoples not in touch found it on their own, or it spread across most of the world's people in its era; techs that
open a whole kind of land (kayak, camel saddle, wayfinding) stay too. A speciality one people made of its land goes to
an **archetype tree** instead, Civilization-style, so small cultures are still acknowledged without the main tree
filling up with niches. They replace the culture module's tree: `techs/culture/every_land.tsv` keeps its techs
for any land, and `steppe`, `desert`, `mountains`, `forest`, `sea` and `rivers_and_lakes` hold the land's own. The
archetype is **never picked**: it is whatever land a people lives on, year by year, through the `land` column, so a
people that moves onto the steppe starts rolling steppe techs, and its neighbours can copy them.

**Discover vs use is what makes the land matter.** A farming realm can learn horse archery from steppe neighbours but
can't field it well without grass and horses, so Byzantium and China hired steppe peoples. Tin bronze can be known
everywhere but works only with tin, which is why the tin routes mattered so much.

**Roles, not species** (decided 2026-11-26): `needs`, `discover` and `use` ask for an animal's or a crop's role
(`owns mount; grass`), never its species, so a world with [rolled life](../life/rolled.md) keeps the same tree. See
[livestock](../economy/livestock.md#roles-not-species-decided-2026-11-26) for the roles.

**Invent:** `common` was invented many times on Earth (pottery, fermenting); `rare` a handful of times (farming,
writing, bronze); `once` barely ever, so it almost always spreads from one place (the stirrup, paper, silk, the
compass). On a generated world `once` means very low odds of inventing it (the roll below), not a fixed place.

## Effect vocabulary

| Effect | What it does | Example |
|---|---|---|
| `unlock_good` | A good can now exist | Silk reeling → silk |
| `unlock_recipe` | A recipe can now run | Tin bronze → bronze |
| `unlock_way_of_life` | A way of life becomes possible | Cultivation → farming; mounted warfare → steppe nomads |
| `unlock_structure` | A realm structure becomes possible | Provinces and governors → appointed, bureaucratic |
| `unlock_title_tier` | A tier becomes possible | Kingship → tier 2 |
| `unlock_chip <chip> [grade]` | Switches on a Food tab technique for the realm; for a chip with a reach (canals, flood farming), the grade sets how far and how high it waters, and the highest grade known wins (see [food](../realms/food.md#the-potential-the-food-tab-already-has-it)) | Irrigation ditches → `unlock_chip canals 1`; Canal irrigation → `unlock_chip canals 2` |
| `grant_edge` | Adds a military edge | Stirrups → heavy cavalry |
| `counter_edge` | Weakens an enemy edge | Pike square halves cavalry |
| `unlock_holding` | A way of holding a source becomes possible: who keeps its surplus (see [population](../realms/population.md#who-keeps-the-riches-holding-sets-the-wage-share-decided-2026-11-26)) | Mining freedom → `unlock_holding free` |
| `unlock_fiscal` | A way to raise or handle money becomes possible (see [treasury](../realms/treasury.md#how-the-tech-tree-weaves-in)) | Coinage → `coin`, `debase`; banking → `debt` |
| `modify <stat> <amount> [where]` | Changes a stat, optionally only on some ground | Heavy plough → `modify yield grain +30% clay` |

Amounts are steps (`+`, `++`, `−`) or percentages, except on a **ladder**: `=N` means "at least N", and the highest
known wins. `sea_reach` and `sail_km_per_day` are ladders, set by hulls (see [the sea](../world/sea.md#the-sea-ladder-hulls-and-aids)).

A new effect type is a code change; new techs never are.

## Stats a tech can modify

| Stat | Meaning |
|---|---|
| `yield <good or way of life> [ground]` | How much land produces |
| `pop_cap` | How many people a barony can feed |
| `expand_cost [ground]` | How hard it is to take in new land (forest, marsh, mountain, desert, sea) |
| `admin_reach` | How far from the capital (km) the realm holds well before cohesion drops: ruling **far** (roads, relay posts, bridges). Since 2026-12-02 it no longer refuses homage ([vassals](../diplomacy/vassals.md#a-realm-reaches-from-its-vassals-seats-too-decided-2026-12-02)) |
| `span` | How many direct vassals each holder in the realm can handle: ruling **many** (records and paid staff). Each step multiplies, `SPAN_BASE × SPAN_STEP^steps` ([the span](../diplomacy/vassals.md#the-span-how-many-a-ruler-can-handle-decided-2026-12-02)). Planned steps: Writing +, Provinces and governors ++, Chancery standard +, Paper +, Coinage +, Feudal vassalage − (decided and in the files 2026-12-02; wired: `tSpan`, read by war's `war.span`) |
| `cohesion` | How well the realm holds together |
| `trade_reach` | How far its trade goes (km); without the trade module, how far its contact links carry |
| `trade_volume` | How much it trades; without the trade module, how thick its contact links are |
| `trade_border` | How much border friction its merchants meet abroad (trade module) |
| `scholarship` | Raises the odds of **Scholarship** techs only (writing, libraries, schools, printing); every other field learns by doing |
| `spread` | How easily techs reach it from others |
| `army_size` | Soldiers per head of population |
| `siege` | Taking walled places |
| `defence` | Holding walled places |
| `sea_reach` | The longest open-water leg its ships can make (km); the sea's `open_leg`. A ladder: hulls set it (`=N`), navigation aids multiply it (`+`) ([the sea](../world/sea.md#the-sea-ladder-hulls-and-aids)) |
| `sail_km_per_day` | How fast its ships go, before season and wind along the lane. A ladder, set by hulls (`=N`) |
| `collapse_resist` | How well it survives a bad tick (famine, a lost war, succession) |
| `gather` | How much of the tax owed reaches the treasury ([treasury](../realms/treasury.md)) |
| `corruption_growth` | How fast corruption grows with age and officials (negative is good; `treasury.corruption`) |
| `elite_growth` | How fast lords' families grow against the land to give them; primogeniture slows it by keeping land whole (`stability.elite_numbers`) |
| `elite_posts` | Posts per lord the realm can hand out, besides land (`stability.elite_numbers`) |
| `mine_depth` | How deep a realm's mines reach into a deposit's bands; drainage opens the band under the water table ([population](../realms/population.md#deposits-the-best-ore-goes-first-decided-2026-11-26)) |
| `storage` | How long the reserve keeps (grain rots, coin doesn't) and how much it holds |
| `credit` | How much a realm can borrow; zero means no borrowing |
| `culture_drift` | How fast the culture versions a realm rules wander apart; a lower drift also pulls them towards the court's version ([cultures](../cultures/README.md#what-slows-and-pulls); culture module) |
| `court_pull` | How hard the court's culture pulls the peoples it rules (its prestige, `W_COURT`): assimilation and the court's culture spreading ([cultures](../cultures/README.md#what-slows-and-pulls); culture module) |
| `language_barrier` | How much language distance cuts contact when techs spread (culture module) |
| `debt_bond` | How freely hard years turn debtors unfree ([slavery](../slavery/README.md#ways-in-each-a-hook-on-its-event-decided-2026-11-26); slavery module) |
| `ship_upkeep` | What ships cost to keep, and how fast they rot ([the sea](../world/sea.md#fleet-strength-one-number-per-realm-core)) |
| `sea_surprise` | How little warning its coasts get of raiders by sea ([raids](../war/raids.md#how-a-raid-runs-core)) |
| `outbreak_odds <host> [route]` | How likely an affliction of that host (people, herds, crops) takes hold, optionally only for one route it travels by (contact, vector, water, wind, swarm), from the [afflictions table](../disease/README.md#fighting-back-techs-per-host-learned-from-losses) |
| `outbreak_spread <host> [route]` | How fast it spreads once it has taken hold |
| `lethality <host> [route]` | How many of the sick die (or how much of the herd or crop is lost) |
| `rule_bound` | How far officials serve the rules rather than the ruler's will: clean and fair, a brake on arbitrary fiscal moves, fewer zealous excesses (see [stability](../realms/stability/factors.md#whose-cause-zeal-has-a-direction)) |

## How techs are earned

**Decided 2026-11-26: a monthly roll per tech, no research pool.** Nobody chooses what to research. Every tech a realm
could get rolls each month, the same way the [hearth roll](neolithic.md#where-farming-begins-the-hearth-roll-foragers-module) tames
crops, so a tech turns up where the people who would invent it are, and copying is the same roll made likelier by
contact.

```
monthly, per realm R, per tech T not known in R whose needs are all known in R (needs_any: one):
    if T's discover conditions fail in R (owns copper, ...):  skip
    if none of R's people do T's practice:  skip                 // inventing and copying alike
    invent part: only in baronies whose land is one of T's land; copy part: any barony
    odds = RATE[T.invent]
         × practitioners(R, T.field)           // people who do the work, below
         × experience(R, T.field, T.needs)     // learning by doing: rises with practice of the field and of T's needs
         × (1 + min(CONTACT_MAX, contact_share(R, T) × SPREAD[T.spread]))   // links to neighbours who know T and practise it
         × scholarship(R) if T.field is Scholarship, else 1   // writing, libraries, schools, printing
    if keyed roll(seed, R, T, month) < odds:  R learns T
    it counts as an invention if no realm within CONTACT_DAYS knew T; otherwise it was copied
```

- [ ] **Practitioners, not population.** The odds grow with the people who actually do the field's work, counted in
  people (scale invariant): farmers for Food, herders and riders for Animals, workers at the field's recipes for Craft,
  soldiers who fought this decade for War, builders for Building, sailors and carters for Transport, merchants at hubs
  for Trade, officials and baronies governed for Rule, scribes, scholars and the literate clergy for Scholarship. A big realm of peasants
  invents farming techs, not sails. This is Kremer's argument (1993: more people, more inventors) narrowed to the
  people who could have the idea.
- [ ] **Scholarship speeds only its own field (decided 2026-11-26).** Writing, libraries, schools, paper and
  printing raise the odds of Scholarship techs (mathematics leads to geometry, astronomy, maps), never of the trades.
  Craft, Food, Animals, War, Building, Transport, Trade and Rule advance only through their practitioners, their
  experience and contact. Outside Scholarship, writing acts through `spread` (a written tech travels farther) and by
  keeping fragile Scholarship techs through a collapse (below), and Scholarship techs reach the trades only as `needs`
  (geometry before arches, siege engines and mills) and their own effects (a sky calendar's sowing, astronomy's sea
  reach). The theory: before ~1700 practical progress came from craftsmen tinkering and training apprentices, not from
  books (Joel Mokyr, *The Gifts of Athena*, 2002: scholarly "useful knowledge" fed the trades only from the late 1600s;
  S. R. Epstein, 1998: apprenticeship carried and grew craft skill). How much science drove the later Industrial
  Revolution is debated; that it barely drove craft before it is the mainstream view. The rare exception, a monk's
  manual of glass and metalwork (Theophilus Presbyter, ~1100–1120), changes nothing here. Not chosen: a research stat
  multiplying every roll (a library would make a realm breed better horses).
- [ ] **Connected beats big.** `contact_share` counts the share of R's trade, border and migration links that already
  know T, so a small realm on a busy route copies faster than a big one at the edge. It also lets ideas meet: the
  practitioners term counts practitioners in R's trade partners at `CONTACT_WEIGHT`. This is Henrich's collective brain
  (2004): the size of the *connected* population sets what a people can keep and invent; Tasmania, cut off by the sea
  ~10,000 years ago, lost bone tools and fishing.
- [ ] **Trade techs widen contact, module or not (decided 2026-11-26).** With the trade module off there are no goods
  flows, so `contact_share` falls back to links by distance; `trade_reach` stretches how far those links carry (in
  travel days) and `trade_volume` thickens them. So the exchange and transport techs (Seals, Merchant colonies,
  Caravanserais, Fairs, Cog, Sea insurance) do something in the core and stay core; with the module on, the goods
  arrivals carry the contact instead. Ideas travel along trade routes: the Silk Road's transmissions (paper, the
  stirrup), Diamond's argument (1997) that a continent's axis sets how far crops and crafts spread; how much trade
  weighs against migration and war is debated.
- [ ] **Catch-up comes free.** Copying (contact) raises the odds up to `1 + CONTACT_MAX` times; inventing has only the
  base rate. The backward close the gap faster than the leader widens it (Gerschenkron's advantage of backwardness).
- [ ] **Invent class sets the base.** `RATE[common]` > `RATE[rare]` > `RATE[once]`; `once` is so low it almost always
  spreads from wherever it first appears.
- [ ] **The knob is a pace, set by target dates.** `TECH_PACE` scales every `RATE`. At the start the sim works it out so
  that, on an Earth-like world, the pack's marker techs (writing, iron, the stirrup, paper) first appear somewhere near
  their Earth dates (`target_year` per marker in `techs.tsv`), as `HEARTH_TARGET` does for hearths. The check is a run,
  not a promise: markers may land centuries off on another world.
- [ ] Only rows whose `needs` are met roll, so the work per month is the realm's frontier of a few dozen techs: cheap at
  a few hundred realms.
- [ ] Before a realm exists, baronies keep their own list (below) and only tamings roll.

### The groundwork built (2026-12-01)

`v2/js/history/modules/tech.js`, `techs.js`. A first slice of the roll above, with the terms not yet built left out:

- **The odds,** yearly, of each tech a realm could learn now (all of `needs`, one of `needs_any`, its `discover`
  ground held): inventing `TECH_PACE × RATE_<invent> × people / TECH_PEOPLE` (the realm's people, not yet its
  practitioners; no experience, no scholarship) if one of its baronies has one of the tech's `land`, **plus** copying
  `TECH_PACE × COPY_<spread>` if a realm across one of its borders knows it and does its practice (no contact share
  yet). Both only while the realm does one of the tech's `practice` itself. Copying is added, not the multiplier
  `1 + CONTACT_MAX` above: times a `once` tech's tiny rate, contact could never carry the stirrup across a continent.
  To be confirmed. The `COPY_*` defaults were halved when practice came in (2026-12-02): a bonus on the realm's own
  roll, not a roll that outruns the first invention.
- **A realm's practices** (`techs.js` `PRACTICE_BY`): foragers, farmers and herders where one of its baronies lives
  that way, fishers where one has a coast, a river or a lake; the rest from the first techs that put people to that
  work (Herding: herders; Bit and bridle, Chariot horses, Camel saddle, Mounted warfare: riders; Flint and copper
  mining: miners; Copper working: smiths; Pottery: potters; Weaving: weavers; Villages: builders; Wheel, Animal
  packing, Sledge: carters; Dugout and outrigger canoes: sailors; Weights and measures, Donkey caravans, Merchant
  colonies, Markets: merchants; Chiefdom: officials; Writing: scribes; Ancestor shrines, Megaliths, Monuments:
  priests; Herbal lore: healers; Sling and mace: soldiers).
- **A barony's kinds of land** (`baronies.js` `landKinds`, cut with the baronies): a Köppen climate (A f/m tropical
  forest, Aw/As savanna, BW desert, BS steppe, Cs mediterranean, Cf/Cw and the warm-summer D temperate forest, the
  cold-summer D boreal forest, ET tundra) or ground (mountains: 2500 m or a rise of 900 m over ~8 km; hills: a rise of
  300 m; marsh: the farming picture's wetland) counts where it covers a fifth of the barony's land, and its most common
  climate always. A river the map draws through it, a lake or the sea beside it, a landmass under 1 million km²
  (islands), and sea ice (a coast in the tundra, or in the boreal forest past 60°) count wherever they are. **Loess**
  has no map yet: flat steppe or temperate forest between 30° and 55° stands in for it.
- **One roll a realm,** against the sum of those odds, and if it hits one more for which tech (by its share), again
  until it misses (at most 4 a round): the same odds as a roll per tech, far cheaper. It runs on the tech module's
  cadence, on the pool's helpers; the learned techs are set after every realm has rolled.
- **Hearth** (domestications) rolls at `RATE_HEARTH`, as rare as `once`, until the wild ranges are read.
- **A few effects are wired** (`techs.js` `WIRED`): `pop_cap` (the farmers' and herders' cap), `yield` of a food or of
  livestock (the same caps), `admin_reach` (the meters' distance, spreading's mother realm, war's homage bond),
  `army_size` and `defence` (war's levy and walls), each step `TECH_STEP` (+15%), only while its module is on. Fish
  counts as a food (farming's cap), and an effect named for some land only (`where`: river, dry, forest, town …) counts
  for the whole realm for now, a plain step (2026-12-02: Fish weirs and nets, Irrigation ditches, Paddy fields, Wells,
  Aqueducts …; Decimal army and horde's steppe reach, Royal studs' cavalry, Pile dwellings' lake walls). The rest are
  listed in the settings as "later". Wired the same day: `siege` (war: a target's walls count walls ÷ siege,
  never below open ground), `expand_cost` (spreading: the front's time to a new barony × the source holder's
  multiplier, at least 0.5) and `cohesion` (meters: the people's standing grievances, far rule and a foreign court, ÷
  the holder's cohesion) and `culture_drift` (culture: the random step of a barony's version × its holder's
  multiplier, at least half), `scholarship` (tech: × the realm's inventing) and `spread` (tech: × its copying from
  a neighbour). Then `wild_cap` (population: the cap of a barony that lives by gathering, its own
  multiplier `tWild`, which farming's yields no longer raise; `pop_cap` raises it too); `trade_reach` and `trade_volume` (tech, trade as contact
  until goods flow: a realm also copies from realms within `TRADE_DAYS` × (`tTrade` − 1) days of its land over the
  barony graph, through anyone's land, and its copying odds × `tVolume`); `storage` and `collapse_resist` (food: the
  store's room and rot, famine's deaths); `sea_reach =N`, `sail_km_per_day =N` and the sea aids' `sea_reach +` (the
  sea lanes, `sea.js`); `gather`, `credit` and `corruption_growth` (the treasury); `outbreak_odds`, `outbreak_spread`
  and `lethality` of people (disease). Still later: trade's goods (`trade_border`), crafts' yields, the herds' and
  crops' afflictions, and the single stats.
- **Every seeded people starts with Cultivation** (and Herding on herders' land), whose effects are already the
  field shares. A new realm takes its techs from the realm it came from; nothing is forgotten yet.
- **The settings list every module's techs** (Modules and features, under each module, built or not), with how many
  are at work, so what is missing shows.

### The needs pass (2026-12-02)

**A need is a real step, never a gate.** Each need is something the tech is made from or grew out of on Earth: a
material, a tool, a skill, an animal, an institution. Never a stand-in to hold a tech back. Being redundant isn't enough
either: what Cultivation already brings isn't asked for again. The era is only a label: a tech comes when its needs are
known, never because a year or an era came. Eight techs need nothing: the first crafts of foragers and the first
domestications (Cultivation, Herding, Villages, Herbal lore, Pits and drying, Ground stone, Pottery and Sledge;
Jōmon and Chinese foragers made pots before anyone farmed).

The rows changed, with their reasons (2026-12-02 since: the species named below left the tech lists for
[land](../land/README.md)'s species lists, and a tech that needed one names its role in **Discover where**):

- **Kilns and pots:** Copper smelting needs Kilns (the heat) and Copper mining (the ore), and Kilns need Pottery. Salt-making needs Pottery too (brine
  boiled in pots). Drains and latrines need Mudbrick walls and Pottery (brick channels, clay pipes). Pigs need Villages:
  boar were tamed by people who stayed put.
- **Copper tools:** the Wheel needs Copper working (the axle and the hub) as well as Cattle. Ashlar masonry needs it too
  (stone cut with copper chisels). Copper working itself needs Ground stone (native copper was hammered with stone).
- **Animals:** Animal healing needs Herbal lore. Transhumance and Milk and wool need Herding. The Breast-strap harness
  needs Horse taming. Horseshoes need Riding. Feudal vassalage needs Riding (mounted retainers). Fulling mills need Milk
  and wool. War elephants need the new **Elephant taming** (wild elephants caught and trained, never bred).
  (2026-12-02: Riding is now Bit and bridle, Milk and wool split into Dairying and Fleece breeding, and the species
  tokens left the lists; see the era files.)
- **Water and stone:** Date palms and Qanats need Irrigation ditches. Cisterns need City walls (water for a siege).
  Harbours and lighthouses need Plank ships and Ashlar masonry. Great temples need Civic religion. Stone bridges need
  Roads.
- **Ships and sails:** the Square sail needs Weaving (sailcloth). The Lateen sail needs Plank ships. Greek fire needs
  Galleys (its siphons were shipborne). The Compass needs Iron tools (a magnetised needle).
- **Writing and rule:** Paper needs Writing. Woodblock printing needs Seals (carved seals were its start). Civil service
  exams need Provinces and governors. Inspectors need them too (they inspected governors). Medicine needs Herbal lore.
  Heavy infantry needs Bronze armour and a kingdom or an assembly (drilled citizens).
- **Hot kilns:** the new **Stoneware and glaze** (Bronze Age) leads to Porcelain and to Cast iron. China's cast iron
  came from its kilns.
- **No more strays:** the Kayak and toggling harpoon needs Ground stone (ground-slate harpoon blades). Longbows need
  Iron weapons, plus Feudal vassalage or Land for service (the levy that trained them). Stirrups need Mounted warfare.
- **One loop broken:** Kingship could come from City walls, which need Kingship. Now it needs Mudbrick walls or
  Monuments.

What this doesn't fix: a tech whose real steps are few (the Spinning wheel, the Composite bow) can still come early, if a
realm rolls it. That is the pace's job (its invent class and rate), not the needs'.

The other ways techs move and fade stay as they were:

1. **Counters.** Edges are measured against the enemy (see [edges](../war/edges.md)): heavy cavalry wins until pikes,
   longbows or castles. An edge fades even when no one copies it.
2. **Espionage.** A rare event that steals one tech, mostly `guarded` ones (a later module). Earth's models: monks
   smuggling silkworm eggs to Byzantium (c. 552 CE); Chinese papermakers captured at Talas (751 CE), which is espionage
   by conquest.
3. **Loss in collapse.** A collapsing realm can lose `fragile` techs whose inputs or institutions are gone (Rome's
   concrete and roads, Mycenaean writing): dark ages, and history that doesn't only go up. Skill going to zero is the
   trigger (below). Books outlast workshops: a realm with Libraries, or a clergy's monastic lands inside it
   ([religion](../religion/README.md#what-a-faith-does-for-scholarship-decided-2026-11-26)), keeps its fragile
   **Scholarship** techs; craft techs still go with their skill.

### The module sort (2026-12-02)

**A tech is listed under what it is, not what it touches.** The first lists put a tech wherever one of its effects
landed, so Trade held salt, fermenting, pottery, bronze, donkeys and the wheel. Now each list is one kind of thing,
and five lists came in for what had no home (each module "Not built yet", off in the pack, its techs listed):

| List | What it holds |
|---|---|
| **Agriculture** | Crops and fields: Cultivation, the ploughs, irrigation, terraces, rotations, mills, orchards, date palms. Its plants are its own list, not techs ([land](../land/README.md)) |
| **Husbandry** | How tamed animals are kept and used: culling and folding, dairying, pack animals, fleece breeding, bit and bridle, mules, hives, hay and byres, studs, fish ponds, sheep walks, warhorses (2026-12-02). Its animals are its own list, not techs ([land](../land/README.md)) |
| **Administration** | How a realm is ruled: elders, chiefs, kings and emperors, writing and scribes, law codes, tribute, palaces, governors, relay posts, assemblies, vassals, exams, parliaments |
| **Industry** | Crafts that make goods: stone, pots and kilns, glass, metals from copper to the blast furnace, cloth, dye, mines |
| **Transport** | Moving people and goods: sledge, wheels, harness, roads, bridges, canals, every boat, sail and navigator's tool |
| **Moods** | What binds people to their rulers: megaliths, monuments, civic religion, great temples |
| **Food** | Keeping food: pits and drying, salt, fermenting, distilling, granaries |
| **Trade** | Only trade: weights, seals, markets, caravanserais, colonies, banking, bills, guilds, fairs, paper money |
| **Technology** | Knowing: counting tokens, the sky calendar, astronomy, maps, writing's heirs, printing, numerals, schools |

**Groups (2026-12-02).** A module with a long list becomes a folder of group files, each listed in `pack.tsv`'s
`meta techs` row (`war/weapons`); the folder is the module, the groups only organise, and `check-pack` flags a group
file the row leaves out. War is the first, in seven: weapons, armour, fortifications, siege, mounted, naval and
armies. Industry is split into stone, clay and glass; metals and mines; cloth; and building (Ashlar masonry and
Concrete moved there from War with Arch and vault: building crafts, not war). Transport is split into overland
(wheels, beasts, roads, bridges, canals), ships, and navigation (wayfinding to the astrolabe, harbours).

And the strays: chariot horses, the decimal army and motte-and-bailey to War, the arch and vault to Industry,
primogeniture to Succession (a rule of inheritance), villages to Population, the kayak
and toggling harpoon to Foragers. Spreading's list is empty (its boats went to Transport). Nothing in a run changes:
a wired effect counts under the module that reads its stat (`WIRED` in `techs.js`), whichever list holds the tech.

### Before a realm: techs per barony

**Decided 2026-11-26.** A barony that hasn't switched on has no realm to earn research, so it keeps a short list of
the techs its people know:

- [ ] Every barony starts with the common start (fire, chipped stone, hunting, gathering, dogs, gift exchange).
- [ ] A seeded people starts with Cultivation, and Herding on pasture ([the core](neolithic.md#where-farming-begins-in-the-core-everywhere-at-once)).
  It gains other tamings by research or from settlers who bring them (their source barony's list, weighted by how many came). With the foragers module, also by the
  [hearth roll](neolithic.md#where-farming-begins-the-hearth-roll-foragers-module) or by foragers taking up what their
  farming neighbours know (the adoption roll in [population](../realms/population.md#people-by-way-of-life-foragers-farmers-herders)).
- [ ] When the barony switches on, its new polity starts with that list; from then on it learns as a realm, as above.
  A barony that joins a realm brings its list, and contact spreads it inside the realm.
- [ ] A short bitset per barony: cheap at 30–60k baronies.

## Learning by doing

There is no research pool. **A realm learns most in the fields it practises**, so its direction comes from
its land and its history, not from a knob: a steppe people at war learns war and animals, a delta kingdom learns food
and building, a coast of merchants learns transport and trade.

**Experience per field.** Each tick every field earns experience from what the realm actually did:

| Field | Earns experience from |
|---|---|
| Food | Grain and root yield (people fed); blights and locusts suffered |
| Animals | Herds and horses kept, ridden and bred; animal plagues suffered |
| Craft | Recipes run (goods made), weighted by skill |
| War | Battles and sieges fought, **more when lost** (a beaten realm learns fastest) |
| Building | Walls, monuments, castles, roads and canals built |
| Transport | Distance traded, length of coast and river used |
| Trade | Trade volume, markets and hubs held, tolls collected |
| Rule | Baronies held, distance from the capital governed, peoples ruled; faster under fiscal stress (Tilly: war made the state) |
| Scholarship | Towns, writing, libraries and schools; the clergy's houses and schools ([religion](../religion/README.md#what-a-faith-does-for-scholarship-decided-2026-11-26)); epidemics suffered (for medicine and the disease branch) |

Experience raises the odds of every tech in that field (the `experience` term in the roll), and raises them most for
techs whose prerequisites have been **in use** longest. Bronze cast for three centuries makes lost-wax casting cheap; bronze known but never cast doesn't. All
experience is counted in people and goods, never in baronies or cells, so it is scale invariant.

**The learning curve.** The odds rise by a fixed share each time experience doubles (Wright's law: about 20% per
doubling for aircraft in 1936, the same shape seen since in ships, chips and solar panels; Arrow's "learning by doing",
1962). So the first centuries of practice matter most, and an old lead flattens out, which helps catch-up.

**Skill: learning by doing at the workshop.** Every recipe running in a barony carries a **skill** that rises with use
and fades when unused:

- Skill raises the **quality** of what it makes (the quality roll of a source is the land; skill is the people).
  Damascus blades, Flemish cloth and Song porcelain are long-practised skill on good material.
- Some edges need skill as well as a tech: longbows (decades of training), horse archery (a childhood in the saddle),
  wayfinding. Knowing the tech without the skill gives only a weak edge, which is why a farming realm hires horse
  archers instead of fielding its own.
- **Skill moves with people.** Conquest, migration and captured craftsmen carry it (Talas, 751 CE; Timur moving the
  craftsmen of conquered cities to Samarkand). Copying a tech by contact gives the tech but not the skill; skill has to
  be earned again or brought in.
- **Skill is lost before the tech is.** A collapse empties the workshops first; once skill hits zero, a `fragile` tech
  can be forgotten. This makes dark ages come from the ground up rather than from a die roll.

**Knobs:** none per realm. A culture flavour can carry a small lean (a warrior culture earns war experience a little
faster), and `TECH_PACE` scales everything.

## Data

| File | Columns |
|---|---|
| `techs/<module>.tsv` or `techs/<module>/<group>.tsv` | The columns above, with `target_year` on the marker techs; the files read are listed in `pack.tsv`'s `meta techs` row (a group as `war/weapons`) |
| `pack.tsv` | `RATE` per invent class (derived from `TECH_PACE`), `TECH_PACE`, `SPREAD` per spread class, `CONTACT_MAX` (~4: copying up to five times likelier than inventing), `CONTACT_WEIGHT`, `CONTACT_DAYS`. Built (2026-12-01): `TECH_PACE`, `TECH_PEOPLE`, `RATE_COMMON`/`RARE`/`ONCE`/`HEARTH`, `COPY_FAST`/`NORMAL`/`SLOW`/`GUARDED`, `TECH_STEP` |
