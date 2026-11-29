# Places: sites on the map

Part of [population](population.md#places-the-layer-under-the-barony). **Status: proposed, 2026-11-29. Plans only:
nothing here is built yet.** Numbers are placeholders for the data pack.

## Scope

**In:** one layer of **sites**, the places the history puts on the land and the map draws as markers: settlements
(villages, market towns, cities, seats, capitals), the clergy's houses (temples, monasteries, mission posts, shrines),
the military's works (castles, forts, watchtowers, walls) and the roads between them. What a site is, where it goes,
when it appears and what becomes of it.
**Out:** what walls do ([fortifications](fortifications.md)); how the clergy's houses pull on faith
([religion](../religion/README.md#the-clergys-own-pull-decided-2026-11-29)); how trade uses the roads
([trade](../economy/trade.md#roads-grow-with-traffic)); the film and the timeline ([playback](../engine/playback.md)).

## Why one layer

Towns, temples and castles are all the same thing to the map and the film: **a point in a barony, with a kind, a cause
and a story**. One layer means one way to place them, one way to store them in the film, one way to draw them, and
every module that needs a place (a mine, a holy site, a garrison, a port) asks the same layer instead of keeping its
own. It also keeps the line between the layers clear: the sites layer says *where* things stand; the modules say what
they do.

```
site = { barony, cell, kind, tier, roles, owner, founded, cause, size, fate }
    kind:    settlement | temple | monastery | mission | shrine | castle | fort | tower | wall
    tier:    a settlement's size, by its people: market town | city | great city (villages are a count, below)
    roles:   any of seat | capital | port | mining town | shrine town | garrison: what the place does, on top of its tier
    owner:   the realm (settlements, works) or the clergy (houses); a seat's owner is its holder
    founded: the year it appeared; cause: why here (the WHY reasons below)
    fate:    standing | taken | ruined | closed | abandoned, with the year
```

- **Every site belongs to one barony** (the umbrella, as in [population](population.md#places-the-layer-under-the-barony)).
  Sites move with their barony when it changes hands; a site's own owner differs only for the clergy's houses (a
  monastery inside another realm, its land the clergy's) and for a castle held against its barony's lord.
- **Villages stay a count**, as decided ([villages](population.md#villages-a-count-per-barony-decided-2026-11-26)):
  zoomed in, the map draws them from sites seeded and scored once, as many as the count says. Every other kind is a
  real site, followed through the history.
- **The film carries the sites**: a site's founding and fate are the events the frames need, so scrubbing shows a town
  growing, a monastery founded, a castle razed. Keyframes hold the full list.

## Settlements: drawn from the chiefdom phase on

Even a world of chieftains has places: every barony already has a **seat** (`baronies.js` picks one per barony). So the
map can show settlements from the first year.

### Tiers by people, roles on top (decided 2026-11-29)

A settlement's **tier is its size**, set by the people living in it; what it **does** is a set of **roles**, separate
from the tier. A seat or a capital is not a size: a chief's hill fort sits in a village, and a capital can be a market
town (Aachen) or a great city (Chang'an).

| Tier | People | What it is |
|---|---|---|
| Village | under `TOWN_PEOPLE` (~1,000) | The countryside: a count per barony, not a site |
| Market town | `TOWN_PEOPLE` to `CITY_PEOPLE` (~1,000–10,000) | The barony's market, about one per farming barony |
| City | `CITY_PEOPLE` to `GREAT_PEOPLE` (~10,000–100,000) | A town that draws on several baronies: a court, a crossroads, a port |
| Great city | over `GREAT_PEOPLE` (~100,000) | The largest of their age: Babylon, Rome, Chang'an, Baghdad |

- [ ] **The numbers are round placeholders** (the usual cut-offs for pre-industrial towns, cities and great cities),
  pack knobs judged by the [scorecard](../engine/scorecard.md) (rank–size of cities, largest city per era). The same
  words and numbers hold in every era: a chiefdom world simply has few places past the village.
- [ ] **The Christaller spacings are what comes out**, not what places them: the thresholds decide the tiers, and the
  spacings in [population](population.md#places-the-layer-under-the-barony) are what the result is checked against.
  The States `TIERS` live on only as the least gap between two cities, so two don't share one hinterland.
- [ ] **Which places the map shows** at a zoom is the pin placement's (by importance, below), not the tier's.

The roles:

- [ ] **Seat**: the barony's chief place, its marker on the world map: a hill fort or the chief's village in the
  chiefdom phase, a castle or manor later.
- [ ] **Capital**: the top realm's court, at the ruler's best seat by population's
  [seat score](population.md#seats-of-the-higher-titles) (wealth + defence + reach + the home barony's lineage), moved
  only by its capital-move roll. Wealth weighs most, so the capital leans to the biggest, richest city the ruler holds,
  as Paris and Constantinople became theirs. When a realm falls or moves its court, the old capital keeps its tier, as
  Babylon, Aachen and Kaifeng did.
- [ ] **Port, mining town**: from the land, a good harbour or a rich deposit inside the barony (the States siting below).
- [ ] **Shrine town**: a [holy site](../religion/README.md#holy-sites) that pilgrims grew into a town.
- [ ] **Garrison**: a long-held fort that grew a town (the works below).

**Wealth is people for now**, the only thing the history tracks. When they are built, the seat score's wealth term
fills from the money chain the plans already have: [workshops](../economy/production.md) gather in towns,
[trade](../economy/trade.md) runs through their hubs and pays tolls, the [treasury](treasury.md) turns taxes and tolls
into paid troops, and paid troops outfight a farm levy ([army](../war/army.md)). So the big cities are the rich ones,
and the realms that hold them can field the stronger armies, with no new rule.

- [ ] **Towns appear** when the barony's people pass the threshold (and only in farming or herding baronies: no town
  before farming has a surplus), and shrink or empty after a plague, a sack or a famine.

## The clergy's houses

These are the **houses** the clergy's own pull counts ([religion](../religion/README.md#the-clergys-own-pull-decided-2026-11-29)),
so this section answers where they go.

| Kind | Where | Cause | Earth |
|---|---|---|---|
| **Temple** (a cathedral, a great temple) | In a town or city, the bigger the town the bigger the house | The faith is strong there and the town can pay | Every cathedral town; the temple cities of Mesopotamia and India |
| **Monastery** | On remote or gifted land: a valley, an island, a mountain, a desert edge, land a ruler gave | A doctrine with monks (the Way axis), a patron's gift, or a retreat from the world | Monte Cassino, Cluny, Iona, Mount Athos, the Shaolin temple, the Tibetan gompas |
| **Mission post** | At the faith's edge, in a barony where it is weak and a neighbour's is strong | A Missionary doctrine; often with a patron's backing | The Irish missions in Francia, the Nestorian posts on the Silk Road, the Spanish missions |
| **Shrine** | At a [holy site](../religion/README.md#holy-sites) from the land: a striking mountain, a river's source, a great spring, the founder's town, a battle | The site itself; pilgrims grow it into a town | Delphi, Santiago, Varanasi, Mount Tai |

- [ ] **Founding**: yearly, per faith with a clergy, a house is founded where the faith's pull and its wealth say so,
  spaced by kind (temples per town, monasteries a day or more apart).
- [ ] **Monasteries hold land**: their barony's yield partly goes to the clergy, and they draw raiders (the Vikings at
  Lindisfarne, 793), so a monastery raises its barony's value in [raids](../war/raids.md).
- [ ] **Closing**: a hostile ruler can close houses (an action for later, see religion), and a conquest by another
  faith can take them over (the Hagia Sophia, 1453). A closed house leaves a ruin or becomes a site of the new faith.

## The military's works

These are the **fort sites** in [fortifications](fortifications.md): the walls and their levels live there; this
section says where the works stand.

| Kind | Where | Cause | Earth |
|---|---|---|---|
| **Castle** | On a hill over a town, a road or a river crossing | A lord holding his barony; a contested crossing | The Norman castles in England after 1066; the Rhine's toll castles |
| **Fort** | At a pass, a narrows or a river crossing on a road | A route an army must take | Thermopylae, the Iron Gates, the Khyber's forts |
| **Watchtower** | Along a march: a border road, a coast raided from the sea | Raids and a hostile neighbour within reach | The Roman *limes* towers, the Saxon Shore, the Tang beacon lines |
| **Wall** | A line across a long frontier, joining forts and towers | A rich realm facing raiders it can't chase (herders, the [nomads](../nomads/README.md)) | Hadrian's Wall, the Great Wall, the Sasanian Gorgan wall |

- [ ] **Built by threat**, by the rule in [fortifications](fortifications.md#fortification-levels-feature-placesforts-default-on):
  a site's `fort_level` rises when threat × value pays for it. A fort site with level 0 is only a candidate and isn't
  drawn.
- [ ] **Garrisons** are jobs ([population](population.md#growth-two-caps-land-and-jobs)): a fort draws soldiers and
  the people who feed them, so a long-held fort grows a town (the Roman camps that became Chester, York and Vienna).
- [ ] **Fate**: a taken castle changes owner, a sacked one loses a level, an unkept one falls to ruin.

## Roads

- [ ] **Roads join the sites**: the seat to its market town, towns to their cities, each city to its capital, and the
  capitals that border each other, as the States roads do today.
- [ ] **They grow with use**: a track first, a road when traffic and a [treasury](treasury.md) say so; how traffic
  raises them is [trade's](../economy/trade.md) (roads that grow with traffic).
- [ ] **They keep to one river bank**, cross at fords and bridges, and their crossings and narrows are the fort sites
  above.

## Reuse, don't rewrite

The removed **States** tab (`v2/js/evolution/`) already places all of this, and the code works. It isn't copied over
yet; when the sites layer is built, start from it:

| What | Where | What it does |
|---|---|---|
| Settlement tiers | `states-view.js`, `TIERS` (cities 280 km, towns 130 km, villages 65 km), `PEOPLE` | A central-place hierarchy (Christaller 1933) sited by the food the land around could feed |
| Mining towns and villages | `states-view.js`, `MINE`, `WORTH`, `KIND` | A place by a rich enough deposit, its miners counted; a village grows into a town |
| Forts at narrows | `states-view.js`, `FORT` | Valley and river narrows on roads (a rise of 300 m within 15 km), Thermopylae-style |
| Marches | `states-view.js`, `MARCH` | Forts on border roads and contested flashpoints |
| Castles | `states-view.js`, `CASTLE` | A hill standing 100 m over rings of 3, 6 and 9 km, over a road or a place |
| Why it's there | `states-view.js`, `WHY`, `whyWords` | The reasons and their icons: trade, port, farm, mine, precious, mineral, gem, stone, hold |
| Roads | `states-view.js`, `roadsOf`, `ROAD`, `ROAD_FLOW`, `ROAD_LAY` | Road tiers by what they join, climb costs, smoothing and forks |
| River banks | `road-banks.js`, `BANK` | Roads keep to one bank of a river |
| Pins and names | `states-overlay.js` | Markers and names placed by importance in screen space, borders through the map's lines |
| City detail | `city-view.js`, `city-haul.js` | A city's surroundings and the haul costs to it |

What changes on the way in: places belong to a **barony** instead of a state; they **appear and fall over time**
instead of in one go; their kinds grow by the houses and works above; and the States numbers are a starting point,
judged by the [scorecard](../engine/scorecard.md), not a benchmark (as [population](population.md#places-the-layer-under-the-barony)
says of the States places).

## On the world map

- [ ] **Markers by importance**, as the States pins do: capitals and cities always, towns and seats as you zoom in,
  houses and works with their own small icons, villages only close up.
- [ ] **A ruin is drawn** (greyed) for a while after a site falls, so the film shows what was there.
- [ ] **Hover and click** read the site: its name, kind, owner, founding year, why it's there and what became of it.
- [ ] The look follows the style guide's map pins (`docs/style-guide/`), as the States overlay already does.

## First build: seats and capitals (decided 2026-11-29)

The first build carries two kinds, **seats and capitals**, and is the map's alone: it reads the film the history
already writes and changes nothing in the simulation, and the film carries no new data.

- [ ] **Seats**: every barony's seat cell from `baronies.js` (`B.seat`), the barony's marker. In the chiefdom phase a
  held seat is drawn as a small hill fort.
- [ ] **Capitals**: for each top realm, its holder (from the film's holders and lieges), and the capital is that
  holder's best seat by the [seat score](#tiers-by-people-roles-on-top-decided-2026-11-29), wealth read as people. It
  belongs to the **current holder**, not the founding barony, so the capital moves when the court changes hands, as
  Aachen gave way to Paris. The old capital stays a seat. (The founding barony was weighed and not chosen: it would
  leave a capital in a barony the court no longer holds. The holder's own home barony alone was replaced by the seat
  score, so the capital leans to the biggest place he holds.)
- [ ] **Pins by importance**, after `states-overlay.js`: capitals always, with a larger mark and the realm's name; seats
  as you zoom in (all of them at once, tens of thousands, would be noise).
- [ ] **Names** from `names.js`; the hover card adds "the seat of X" or "capital of Y".

What waits, and why:

| Kind | Waits for |
|---|---|
| Market towns and cities | The people in each place (the [tiers](#tiers-by-people-roles-on-top-decided-2026-11-29) are decided; how a town's people come out of its barony's is not) |
| The clergy's houses | The [religion](../religion/README.md) module |
| Castles, forts, towers, walls | [Fortifications](fortifications.md) |
| Roads | Towns to join; then `roadsOf` from the States code |
| Ruins | A fate to draw: in the first build a seat never falls, and an old capital simply stays a seat |

## Needs clarifying

- The tier thresholds' values, the spacing per kind, the founding rates: pack knobs.
- How the town's people come out of the barony's: a share of them, or the population plan's towns rules.
- How much of the site list each film frame carries, against the keyframes.

## Data

| File | Columns |
|---|---|
| `pack.tsv` | `TOWN_PEOPLE`, `CITY_PEOPLE`, `GREAT_PEOPLE` (the tier thresholds), spacing per kind, house founding rates, ruin years |
