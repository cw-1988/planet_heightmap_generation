# Empire history — design (fork addition)

Status: **design, nothing built yet.** Collected from a design conversation on 2026-11-25. This file is the overview;
the tables live beside it, one topic per file:

| Folder | File | Goes into | What it holds |
|---|---|---|---|
| `cultures/` | [README.md](cultures/README.md) | `pack.tsv` | Cultures: peoples on the faith drift engine, language and inheritance axes, assimilation, ethnogenesis; the flavour rides on them; the first build, and the History card's layers (colour the realm, pattern the people) |
| | [titles.md](cultures/titles.md) | `titles.tsv` | Title ladders per culture flavour |
| | [structures.md](cultures/structures.md) | `cultures.tsv` | Pre-state tiers and how realms are held together |
| | [ways-of-life.md](cultures/ways-of-life.md) | `cultures.tsv` | Ways of life, which biome forces which |
| `economy/` | [goods.md](economy/goods.md) | `goods.tsv` | The ~30 goods, their properties, what the repo already has |
| | [livestock.md](economy/livestock.md), [crops.md](economy/crops.md) | `sources.tsv` | Tamed animals and plants, wild ranges |
| | [sources-to-add.md](economy/sources-to-add.md) | `sources.tsv` | Sources the world layers don't place yet |
| | [recipes.md](economy/recipes.md) | `recipes.tsv` | Refined goods |
| | [production.md](economy/production.md) | `goods.tsv`, `recipes.tsv` | Needs, workshops, location by weight, quality tiers and chains, skill clusters, strategic premium, luxuries |
| | [trade.md](economy/trade.md) | (techs) | Hubs and catchments, hub-to-hub flow, routes that open with use, roads that grow with traffic, one currency, the eras |
| `war/` | [README.md](war/README.md) (index), [causes.md](war/causes.md), [army.md](war/army.md), [battle.md](war/battle.md), [edges.md](war/edges.md) | `edges.tsv` | Why wars start (war pressure), how they are fought; military edges and their counters |
| `diplomacy/` | [README.md](diplomacy/README.md) (index), [vassals.md](diplomacy/vassals.md), [alliances.md](diplomacy/alliances.md), [treaties.md](diplomacy/treaties.md) | (pack weights) | Who decides; yielding makes vassals or tributaries; titles form from the land; alliances, calls to arms, deterrence; peace, truces, market access |
| `realms/` | [stability/](realms/stability/README.md): [meters](realms/stability/meters.md), [order](realms/stability/order.md), [factors](realms/stability/factors.md), [succession](realms/stability/succession.md) | `traits.tsv`, pack weights | Two mood meters (people and lords) with expectations, bands, blame and banners: why realms hold or break; holders with traits and succession |
| | [population.md](realms/population.md) | (pack weights) | Places inside baronies, growth towards land and jobs caps, attraction, layered migration, the urban graveyard |
| | [sites.md](realms/sites.md) | `pack.tsv` | One layer of sites on the map: settlements from the chiefdom phase on, the clergy's houses, the military's works, roads; reuses the States code |
| | [fortifications.md](realms/fortifications.md) | `pack.tsv` | Walls and forts on places and fort sites: levels, when built, what they do |
| | [food.md](realms/food.md) | (pack weights) | The harvest from the Food tab's potential, skill per staple, bad years, stores, getting food to people, the seed trap |
| | [treasury.md](realms/treasury.md) | (pack weights) | Reserve, taxes by structure, debt and debasement, the death spiral and its responses; how fiscal techs plug in |
| `religion/` | [README.md](religion/README.md) | `doctrines.tsv` | Faiths: a layer across realms, drift on doctrine axes, institutions earned as a faith grows, clergies on three fronts (other faiths, drift, hollowness) |
| `disease/` | [README.md](disease/README.md) | (pack weights) | Disease: a layer across realms, crowd diseases, spread along trade, immunity and virgin soil |
| `nomads/` | [README.md](nomads/README.md) | — | **Designed:** steppe and desert peoples as a module: rank by riders, pastures, the Pasture demand, the unifier |
| `land/` | [README.md](land/README.md) | `animals.tsv`, `plants.tsv` | **Decided 2026-12-02:** agriculture and husbandry each own a list of Earth species, placed wild across the natural regions, tamed at hearths, spread only with people; techs ask for roles |
| `life/` | [README.md](life/README.md), [rolled.md](life/rolled.md) | — | **In design:** Earth life first, a fixed list of Earth plants and animals placed by climate as regional resources (the inspiration for [land](land/README.md)'s lists); rolled life parked as the later target |
| `slavery/` | [README.md](slavery/README.md) | — | **Designed:** the unfree as a share of a barony's people, made where land is cheap and labour scarce; captives, debt and birth; sold along trade's routes; fades by its causes (trimmed 2026-11-26) |
| `world/` | [shocks.md](world/shocks.md) | (pack rates) | Climate shocks: volcanic winters from the world's own volcanoes, slow warm and cold centuries |
| `world/` | [sea.md](world/sea.md) | (pack rates) | The sea: one travel graph for land and water, lanes gated by tech, seasonal winds, fleet strength |
| (top) | [modules.md](modules.md) | `pack.tsv` | Every mechanic past a small core is a module: what each needs, what it's like when off, presets |
| (top) | [build.md](build.md) | — | The build plan: a walking skeleton first (Lean preset), then phases that deepen one system each |
| (top) | [CHANGELOG.md](CHANGELOG.md) | — | Every change to how the history runs: what we saw (measured), why we changed it, and what it tells us about real realms |
| `tech/` | [README.md](tech/README.md) | `techs.tsv` | Tech columns, effects, stats, how techs are earned, learning by doing |
| | [neolithic.md](tech/neolithic.md), [bronze-age.md](tech/bronze-age.md), [iron-age.md](tech/iron-age.md), [castle-era.md](tech/castle-era.md) | `techs.tsv` | The techs, era by era |

## Why

Today's States step (`v2/js/evolution/states-*.js`, run on Generate's finished world) places empires in one go, and the
results don't convince. **States is version 1, a placeholder this history replaces** (decided 2026-11-26): nothing in
this design keeps in step with it. Which of its code is lifted while building (the regions' grow for barony borders,
haul costs, the deposit tables, the drawing: the tan overlay, road smoothing, names, cards; the worker plumbing) is
decided piece by piece then, not here.
The aim is a **proper history of peoples**, played like Evolution's tectonic history: realms
grow from a few starting places, rise, meet, fight, borrow from each other and fall, and the timeline can be scrubbed.
The fun to protect: watching empires collapse in fast-forward because a neighbour got bronze weapons, stirrups or
castles.

It targets **Generate's present-day world** (the fork's people layers; Evolution can be ignored for now). Everything
stays adjustable and rerollable by knobs.

## Decisions so far

| Decision | Choice |
|---|---|
| Start | **First farming (Neolithic, ~10,000 BCE on Earth's clock).** In the core, every people is seeded at once at the start, all equal, a minimum travel time from each other, and every one farms from the start; a people is a number of people with a founder's flavour, fed by the Food tab's potential (decided 2026-11-28, [seeding](realms/seeding.md)). The foragers module adds foragers, farmers and herders counted per barony and hearths that emerge from wild ranges ([population](realms/population.md#people-by-way-of-life-foragers-farmers-herders)). |
| End | **Castle era, before gunpowder (~1,450 CE).** Later eras come as packs that extend this one. |
| Smallest unit | A **barony**, sized by **people, not area** (decided 2026-11-26): each holds about the same land that can feed people (the Food tab's People at castle-era potential), so ~15 km across in rich farmland and huge in desert or steppe, within a minimum and a maximum size in travel days. Land that feeds nobody is wilderness. Shapes are cut once, up front; a barony **switches on** when settled. Borders follow the land with the States regions' grow (tolls on crests), at barony size, and every river with banks is a border: each bank another barony's. See [population](realms/population.md#how-baronies-are-cut-sized-by-people). |
| Hierarchy | Built bottom up: barony → county → duchy → kingdom → empire. Nothing above the barony is drawn in advance: a holder with enough vassals of one rank becomes the rank above, and each title remembers the baronies it held (its footprint) so it can be claimed and restored (decided 2026-11-26, [vassals](diplomacy/vassals.md#titles-grow-out-of-the-tree-core)). A culture's title ladder only names the ranks. Before states: band → tribe → chiefdom. |
| Cultures | **Real cultures as flavour only.** Names are generated in a culture's style; no real culture's name appears on the map. The cultures themselves are generated peoples, a layer across realms that drifts like faiths ([cultures](cultures/README.md)). |
| Culture choice | A new people's **biome narrows its flavours** (steppe, desert, river, forest, coast); the seed picks one. With the foragers module, the biome sets each barony's mix of ways of life and a culture's dominant way of life narrows its flavours. |
| Goods | **About 30 tradeable goods**, each with properties; the ~90 detailed names (Burgundy wine, Ferghana horses, bog iron) are **flavour** on the map. |
| Quality | Each source site rolls a **size and a quality**; quality gives the flavour name and can raise the good's value by a step. |
| Data | **Everything specific lives in TSV data packs**, so alien planets and later eras need no code change. |
| Tech | A **tech tree** per realm, with spread by contact, catch-up, counters, espionage and loss in collapse. |
| Research | **A monthly roll per tech**, likelier with the people who practise its field, experience and contact; copying beats inventing. Scholarship (writing, libraries, schools) speeds only its own field; the trades learn at the bench. **Learning by doing:** workshop skill moves with people. One pace knob, tuned to marker dates; none per realm. |
| Faiths | **Their own layer across realms**, not a tech field. Real faiths are flavour only; organised clergies can act as powers across realms. |

## Eras and time

How time runs (a month per tick, cadences, the speed slider, keyframes): [engine/time.md](engine/time.md).

| Era | Earth years | What happens | Tiers available |
|---|---|---|---|
| Neolithic | 10,000–3,300 BCE | Farming spreads from hearths; villages, tribes, chiefdoms; obsidian, flint and shells passed hand to hand | Band → tribe → chiefdom |
| Bronze Age | 3,300–1,200 BCE | Cities, writing, kings, first empires; chariots; tin and copper shipped far, palaces gather and hand out goods | Up to king, first emperors |
| Iron Age and classical | 1,200 BCE–500 CE | Iron is common, armies grow; riding gives steppe nomads; great empires; coins, markets, the first long routes | All |
| Castle era | 500–1,450 CE | Feudal realms, castles; the long routes at their height | All |

Eras and tier unlocks live in `pack.tsv` / `techs.tsv`.

## Trade runs in every era

Trade runs from the first tick (obsidian travelled hundreds of km in the Neolithic). What changes from era to era is how
far goods go, which goods exist and how they change hands (Polanyi's gifts → palace redistribution → markets), and all
three come from data: transport techs set trade reach, exchange techs trade volume, and goods name the tech that makes
them exist. Details and Earth examples: [economy/trade.md](economy/trade.md).

## The engine

| File | What it holds |
|---|---|
| [engine/packs.md](engine/packs.md) | Data packs: the files, conditions and effects |
| [engine/time.md](engine/time.md) | A month per tick, module cadences, the speed slider, keyframes, workers |
| [engine/tick.md](engine/tick.md) | What happens each step, in order |
| [engine/playback.md](engine/playback.md) | Watching it: running ahead, following realms, notifications and auto-slow, frames and keyframes |
| [engine/memory.md](engine/memory.md) | A whole run in one tab: what grows with the years, the 2 GB budget, the steps to it |
| [engine/scorecard.md](engine/scorecard.md) | Judging a history: health checks, recurring patterns, continents as experiments, Earth as one draw; the tuner and its guards |
| [modules.md](modules.md) | Core and modules, phases, decide-then-join |

## How it starts: one seeding, everyone equal

**Decided 2026-11-28** ([seeding](realms/seeding.md)): the core needs no
wild plants, animals or foragers, and gives no one a head start.

1. **One seeding at the start.** Peoples are scattered across the land that can feed people, each at least a set
   distance from the next (`PEOPLE_GAP_KM`, as the crow flies). Each switches on one barony with the
   same number of people, a handful of villages and a founder's flavour from its biome. These are the "random
   locations" empires grow from. They are few, ~11–14 about 4,000 km apart, about Earth's hearth count, and
   with the culture module each branches into a family of related peoples (decided 2026-11-30). Seeding is a core
   part with its own page and knobs ([seeding](realms/seeding.md)).
2. **Everyone farms from the start**, at the first farming techniques' potential (herding on pasture). There are no
   separate hearths: what sorts the peoples is the land and their neighbours, not the dice.
3. **Spread as a wave of advance.** Farmers grow and their surplus moves outward into the empty baronies between, at
   ~1 km a year on easy land (the knob, in km a year). Another climate and the sea bend it: farming moves easily along
   a climate belt and slowly across belts, so east–west spread emerges with no special code (decided 2026-11-26,
   [the farming front](realms/population.md#the-farming-front-a-wave-of-advance)).
4. **The foragers module** (moved out of the core 2026-11-28) swaps the first two for causes: wild ancestors with a
   `wild_range`, foragers counted per barony, and staggered hearths that [emerge from a roll](tech/neolithic.md#where-farming-begins-the-hearth-roll-foragers-module)
   where wild food is rich and foragers settled. It needs the life module's wild ranges. Only then does "no wild
   horses, no horse peoples" hold.

## Still open

- The numbers left in each file's Still open list: [religion](religion/README.md),
  [stability](realms/stability/README.md), [population](realms/population.md), [cultures](cultures/README.md),
  [disease](disease/README.md) and the rest. Their design questions are decided (2026-11-26).
- The later modules: ~~[nomads](nomads/README.md)~~ (designed 2026-11-26), ~~[slavery](slavery/README.md)~~ (designed and trimmed 2026-11-26); ~~fleets and piracy~~ (folded into the core 2026-11-26: [piracy](realms/stability/order.md#piracy-lawlessness-at-sea-core), [raids by sea](war/raids.md#how-a-raid-runs-core)); [rolled life](life/rolled.md) in design
  ([modules](modules.md)).
- **A pass on the tech tree** once the stability factors are honed: the treasury's mappings in the era tables are a
  first cut.
- ~~The pack checker's name~~ (decided 2026-11-26: one [`check-pack.mjs`](engine/packs.md) for the whole pack). Packs live in `v2/data/packs/` (decided 2026-11-26).
