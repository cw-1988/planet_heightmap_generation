# Population: how many, where, and why they move

Part of the [empire history design](../README.md). Status: **design decided 2026-11-26; numbers to tune.** [Stability](stability/README.md) needs
it for famine (need against yield), lawlessness (need, loose men), elite numbers and the meters' weights; the
[treasury](treasury.md) taxes what it counts.

> **Core:** people per place, growth towards what the land and the jobs can carry, attraction, migration through
> layered frictions. **Uses if present:** trade (jobs and food from the market), religion and culture (who feels at
> home), disease (deaths, empty land), treasury (wages). **Later modules:** slavery (forced migration), piracy.

## Where it stands

| Piece | Status | Missing |
|---|---|---|
| Seats of higher titles | **Proposed:** a scored seat in the lord's own barony (below) | Weights |
| Barony size | **Decided:** sized by people within a min and max in travel days, borders by the States regions' grow (above) | `BARONY_PEOPLE`, the min and max, `SETTLE_PEOPLE` |
| How peoples appear | **Decided (core):** every people seeded at once at the start, all equal, a minimum travel time apart (below) | `PEOPLE_GAP_DAYS`, `START_PEOPLE` |
| People by way of life | **Decided, foragers module:** each barony counts foragers, farmers and herders; rich foragers switch on; foragers push back (below) | `wild_cap`'s source, `SEDENTARY_DENSITY`, `FORAGER_FRICTION`, `ADOPT_YEARS` |
| Places inside baronies | **Decided:** the barony is the umbrella; villages a count per barony with a settlement pattern, towns and up real places (below) | The pattern's weights |
| Growth towards a cap | **Decided:** one top rate per way of life; eras act through caps and deaths (below) | The rates' sources |
| Attraction: land and jobs | **Proposed** | Weights |
| Layered migration | **Decided:** frictions in months of income, raised by structures, never a hard stop (below) | The ranges' sources |
| Towns and the urban graveyard | **Proposed** | Town mortality |
| Who keeps the riches | **Decided:** `WAGE_SHARE` by who holds the source; free mining a charter (below) | The shares' ranges |

## Places: the layer under the barony

The States work already makes **villages, towns and cities** (a central-place hierarchy, Christaller 1933), sited by
the food the land around them could feed and by **deposits** (a mine counts its miners; a village by a rich enough
deposit grows into a town), plus forts and capitals. Today they belong to a state, not to a barony. In the history they
become the **location layer**:

```
place → barony → realm
```

- **The barony is the umbrella:** every place belongs to exactly one barony. Every barony has a seat (its village or
  castle), its countryside (villages, below) and its market town; towns and cities keep their wider spacing.
- **How big, and where towns go** (proposed): in rich farmland a barony is a castle's reach, about 10–15 km in radius
  (a ride there and back in a day), so roughly 300–700 km²; elsewhere it's sized by people (below). Christaller's spacings for southern Germany give the ladder: market villages
  ~7 km apart, small towns ~12–21 km, district towns ~36 km, regional cities ~60–110 km, the great cities ~190 km. So
  **about one market town per barony**, usually at the seat or at a ford, crossroads, river mouth or harbour inside it;
  **a city every few baronies**, where trade routes meet or the court sits. Today's `TIERS` (towns 130 km, cities 280 km)
  are the top of that ladder, so they become the history's cities and great cities, with the market towns new below them.
  Which market towns act as trade hubs is decided by trade's threshold and range ([hubs](../economy/trade.md#hubs-and-catchments)).
- **A place holds people and a source of living:** the land around it, or jobs (a mine, a port, a court, a shrine, a
  garrison).
- **The barony** sums its places for the meters, taxes and levies, exactly as before; the meters stay per barony.
- The States places are version 1, a placeholder: not a benchmark. Where towns end up is judged by the
  [scorecard](../engine/scorecard.md) (rank–size of cities, largest city per era).
- Places and fort sites carry walls: see [fortifications](fortifications.md).
- Every place, house and work is a **site** on the map, with its founding and fate in the film, and the States code is
  reused to place them: see [sites](sites.md).

### Villages: a count per barony (decided 2026-11-26)

Real villages stood close: Domesday England (1086) lists ~13,400 settlements in ~130,000 km², one per ~10 km², and
fields lay within an hour's walk (Chisholm, *Rural Settlement and Land Use*). A barony of 300–700 km² held **dozens of
villages**, not a handful.

- [ ] **Market towns and up are real places; villages are a count.** Each barony holds its countryside as a number of
  villages with a spread of sizes. The meters, taxes and levies are per barony anyway, so a million positioned villages
  would cost much and add little.
- [ ] **The count follows the people and the pattern** (below): nucleated means fewer, bigger villages; dispersed
  means many hamlets. Villages appear as the land fills and empty after a plague.
- [ ] **Migration's first step** is the barony's countryside to its market town (Ravenstein's steps).
- [ ] **Drawn, not simulated.** Zoomed in, the map draws villages from sites seeded and scored once (the States
  siting), as many as the count says, laid out by the pattern. A village on the map is not followed through the history.
- [ ] Not chosen: every village a real place (about a million on Earth by 1450, little gain), or a handful of places
  each standing for a cluster (neither true nor cheap, and no pattern).

### Settlement pattern (feature population.settlement_pattern, default on)

Each barony has a **pattern**, a score from nucleated (everyone in one village, the fields around it) to dispersed
(hamlets and farmsteads across the land). The pattern moves towards a target set by causes the sim already has:

| Cause | Pulls towards | Earth |
|---|---|---|
| Insecurity (lawlessness, raids) | Nucleated, walled, on hilltops | Italy's *incastellamento* after ~950 |
| Scarce water | Clustered at the water | Mesopotamian tells, the Nile, oases |
| Communal fields (heavy plough, open fields) | Nucleated | The English Midlands' "village moment", ~850–1200 (why it happened is debated) |
| Wet rice | Dense villages along the works | China, Java |
| Rugged or wet land, herding | Dispersed | Wales, Brittany, Ireland, Norway, the Alps |
| A strong lord wanting people under his eye | Nucleated | Manorial Europe |

- [ ] **What it changes:** nucleated is easier to defend and to tax and works the land close in, but crowds (more
  disease); dispersed works far land, but is harder to protect, harder to tax and more open to raiders.
- [ ] **Tradition with inertia (decided 2026-11-26).** A barony's pattern moves towards the causes' target slowly, with
  a half-life of a few centuries (a pack knob). **Newly settled land starts with the settlers' pattern**: their
  culture's with the culture module on, their home barony's without it. So colonists carry their village plan and the
  land wears it down: the planned street, green and forest-strip villages of the German *Ostsiedlung* (12th–14th c.)
  across Bohemia, Silesia and Poland; Roman colonies' grids; China's frontier farming colonies (*tuntian*).
- [ ] **Culture weighs in through two axes** (culture module): the **settlement** axis, a culture's average pattern,
  pulls its baronies a little towards it, as language does; the **inheritance** axis pulls split inheritance towards
  hamlets that keep dividing (Irish *rundale* and *clachan*; how strong the link is, is debated). See
  [cultures](../cultures/README.md#culture-axes).
- [ ] **No people is tied to a pattern.** August Meitzen (1890s) read village forms as ethnic, Germanic nucleated
  against Celtic dispersed; the idea fed nationalist and racial thinking and has been abandoned, since the same land
  switched pattern within a century (Italy) and the same people built differently on different land. So no culture has
  a fixed pattern: tradition is carried, then worn down. Not chosen: a fixed lean per culture (Meitzen's mistake),
  culture only through existing axes (settlers carry nothing), or no culture at all (no *Ostsiedlung*).

**Off:** every barony has one middling pattern.
: sized by people

**Decided 2026-11-26.** A barony holds about the same amount of land that can feed people, not the same area. So it's
small where the land is rich and huge where it's poor: one desert barony takes in an oasis and the sand around it, with
its people at the farmable spot.

```
once, before the run:
    capacity(cell) = the Food tab's People at castle-era potential (farm and herd land; all techniques on)
    seeds: the best farm and herd land first, each next seed the richest cell at least a barony's reach from the others
    grow baronies from seeds by travel time until Σ capacity >= BARONY_PEOPLE
        // each step's time: the ground, times Tobler's hiking function on the grade between the two cells (a steep
        // descent is slow too), plus the climb; a grade over STEEPEST_GRADE (4 %, between cells about 20 km apart: an
        // escarpment, a mountain front) is a wall, walked round, never climbed straight. The same step everywhere the
        // cut measures travel (the leftovers, the river regrow, the graph between baronies). Owner, 2026-11-30: "a
        // certain jump of elevation should be inaccesible to a zone unless it is able to walk around that jump"
        // and times exp(ROUGH × a fractal noise, -1…1) on the sphere: the ground the map does not show (woods, marsh,
        // broken ground), three octaves down from ROUGH_KM (80 km), ROUGH 0.6, so smooth ground does not grow
        // octagons and rectangles on the grid. Owner, 2026-11-30: "have you ever seen a SQUARE or rectangular barony zone?"
        // the States regions' grow (states-view.js regionsOf): crests carry a toll, so borders run along them;
        // the rivers are ignored here
    leftovers: each unheld cell to the nearest barony within BARONY_MAX_DAYS of its land by plain travel time
        (no crest tolls), so the strip between a river and a ridge is held too
    borders onto the rivers: every cell the river line the map draws runs through (from LOOK.riverQ, 8 m³/s,
        meanders in) is sliced by that line into its pieces, its semi-cells (semi-cells.js). A river is a toll, not a
        wall: crossing it costs RIVER_DAYS (2) for each tenfold of its flow above RIVER_FORD_Q (10 m³/s), never less
        than RIVER_MIN_DAYS (3), so a border near a river keeps to it (3,000 m³/s: about 5 days). The land within SNAP_DAYS (1.5) of a border between
        two baronies is opened, and each piece of it goes to the barony whose seat reaches it first, through its own
        land and the opened band, rivers at their toll; so a piece cut off by a river goes to the nearer seat, unless
        the river is too big to be worth crossing, and no barony stretches thin along a bank far from its seat. In a
        first pass no barony takes more than (GROW − 1) of its people (GROW 1.5) from its neighbours; then what is
        left, from where each barony got to, up to (GROW2 − 1) (GROW2 2); land outside the band stays its barony's
        (owner, 2026-11-30: "depending on the rivers m³ flow it should go to the side who's center is closer,
        meaning that the river is a zone growth resistance")
    no crossings: where both banks of a river are one barony and both meet a second barony at that point (a border
        running straight over the river), the second takes the one bank's piece, again until none is left; so along
        a river only one bank changes barony at a time, and the river is the border between; no barony past GROW2
        times its plain-cut people
    no four-way corners: borders meet three at a point; where the four pieces of land at a grid corner (a whole
        cell, or the piece of a river-sliced cell that holds the corner) each border the next (four baronies, or two
        crosswise), a piece of the four goes to a barony beside it in the square, the one with the fewest people
        first, to the smaller barony first, kept only if fewer such corners are left around it; never a seat. Then the river crossings again. Left: where every cell is its own barony
        (owner, 2026-11-30: "normally we wouldn't have a 4 corner border like this")
        (owner, 2026-11-30: "ignore the river first when making the baronies then extend or reduce the baronies when
        adjusting for the rivers ... make sure that the baronies dont grow out of proportions")
    seats: a seat beside a river with a flood season (Regime.FLOOD) moves to its barony's richest cell beside none,
        if it has one; the floodplain stays its land (owner, 2026-11-29: no villages by rivers known to flood)
    clamp: no barony narrower than BARONY_MIN_DAYS, none wider than BARONY_MAX_DAYS (one lord can only hold so far;
           past that a poor barony is cut anyway)
    cells with capacity ~0 (deep desert, ice, bare high mountains) belong to no barony: wilderness, passable, never held
```

- [ ] **Borders follow the land (decided 2026-11-26):** reuse the States regions' grow, with its tolls on crests and
  big rivers (from `REG_Q`) and its warp, at barony size instead of province size. It isn't perfect, but it's good
  enough for now; a closer watershed cut can replace it later without changing anything else. **Later (owner's reminder,
  2026-11-26):** optimise that grow, or a true watershed cut, for barony size; not now.
- [ ] **Fixed for the whole run.** Shapes are cut once, from castle-era potential, so ids stay stable for titles, war
  aims and scrubbing. In the Neolithic many are still too big for their few villages; that's fine.
- [ ] **Switched on when settled.** A barony is inactive (stepped coarsely, holding nobody) until a people is
  [seeded](#how-peoples-appear-one-seeding-at-the-start-core) in it or settlers moving in pass `SETTLE_PEOPLE`; then it's a new
  independent village polity, and the war, yield and title rules gather such polities into chiefdoms and states. With
  the [foragers module](#people-by-way-of-life-foragers-farmers-herders), its settled people of any way of life count.
- [ ] Counted in people and travel time, never in cells (scale invariance). Earth comes out at roughly 30–60k baronies
  (against ~200k at a fixed 500 km²).

### How peoples appear: one seeding at the start (core)

**Decided 2026-11-28.** The core needs no wild plants, animals or foragers: a people is a number of people with a
founder's flavour, and its food is the Food tab's potential. Every people is **seeded at once, at the start, all
equal**, so no one gets a head start from the dice: the land and the neighbours make the winners. This replaces the
forager counts and the hearth roll in the core; both live on in the
[foragers module](#people-by-way-of-life-foragers-farmers-herders).

```
at month 0, once:
    candidates = baronies whose land can feed people (capacity above wilderness)
    scatter    = each next seed a random candidate, weighted by its potential, at least PEOPLE_GAP_DAYS of travel
                 from every seed already placed, until no candidate is left    // a minimum-distance scatter, like the
                                                                               // barony seeds; travel time keeps seas,
                                                                               // mountains and deserts between them
    each seed  = one barony switched on: START_PEOPLE people in a handful of villages, a founder's flavour,
                 an independent village polity
    every seed farms from the start, at the first farming techniques' potential × FIELD_SHARE (herds where the Food tab
                 says pasture)

after month 0: no new seeds; the empty baronies between fill by growth and migration (the farming front)
```

- [ ] **Everyone equal at the start.** Same size, same techs, same month. What differs is the land (a rich river
  valley grows faster than a dry hill) and the neighbours (a people boxed in grows slower than one with open land).
- [ ] **No separate hearths in the core.** Every seed farms, so every seed is in effect a hearth. Staggered hearths and
  head starts belong to the foragers module.
- [ ] **One knob that matters.** `PEOPLE_GAP_DAYS` sets how many peoples the world starts with; it's in travel days,
  so it's scale invariant.
- [ ] **The flavour comes from the land.** A people's flavour is picked by the seed among those its biome allows
  (steppe, desert, river, forest, coast); it keeps it unless the culture module is on.
- [ ] **Keyed by the seed**, so the scatter is the same every time a world is rebuilt.
- [ ] **With the foragers module on**, its counts and hearth roll replace this seeding; the rest of the core reads the
  same baronies switching on either way.
- [ ] Not chosen: seeding over time (2026-11-28, same day: early seeds and the first hearth got centuries of head
  start from the dice alone); the forager counts and the hearth roll in the core (they need wild ranges, which belong
  to the life module, and no layer computes them yet).
- [ ] The cost: the first act looks even, every people growing at once, until the land sorts them.

- [ ] **First values (decided 2026-11-28):** starting points for the [tuner](../engine/scorecard.md#the-tuner-core), which moves
  each inside its range in the pack:

| Knob | First value | Range | Why |
|---|---|---|---|
| `PEOPLE_GAP_DAYS` | ~40 days of travel (~1,000 km by land at 25 km a day; at the start no sea wider than a raft's 60 km leg is crossed, [travel](../world/sea.md#what-a-step-costs-city-sizes-haul-opened-by-tech-core-decided-2026-11-28)) | 20–80 days: a range from the look (how many peoples, how long the first act lasts), not from the literature | ~60–80 peoples on an Earth-sized world: several per big continent (Europe ~6–8, Australia ~3–4), small islands mostly none until the front or the sea reaches them. At `FRONT_KM_PER_YEAR` ~1, neighbours grow apart ~500 years before their fronts meet, so the first act reads as separate peoples spreading out and the land fills well before bronze. ~20 crowds the map and they meet at once; ~80 leaves whole continents to one or two peoples for a thousand years |
| `START_PEOPLE` | 500, as ~5 villages of ~100 | 150–1,500: one Dunbar-sized village up to a few dialect tribes | The classic size of a dialect tribe (Birdsell), about the smallest group that stays viable over centuries; it matches "a handful of villages". After a few centuries of growth it barely matters |

- [ ] **`START_PEOPLE` ≥ `SETTLE_PEOPLE`**, a rule rather than a number, so a seed's barony is switched on from month 0.
- [ ] The gap mostly sets how many peoples there are and how long the first act lasts; the start size hardly matters.

### People by way of life: foragers, farmers, herders

> **Foragers module** (moved out of the core 2026-11-28). Requires the life module's wild ranges and wild food. When
> absent: [seeding](#how-peoples-appear-one-seeding-at-the-start-core).

**Decided 2026-11-26.** A way of life is how a place feeds itself, not who its people are: one culture can farm the
valleys, herd the uplands and fish the coast, and farmers still hunt and gather on the side. Foragers (hunter-gatherers:
hunting, gathering, fishing) aren't a passive background either. They fought (Jebel Sahaba, Nataruk), they held farming
off for centuries where they were rich (the Ertebølle on the Baltic stalled the farmers' advance for over a thousand
years), and on rich coasts and rivers they lived in villages with chiefs, ranks and war, with no farming at all (the
Pacific Northwest, the Calusa, the Jōmon, the Natufians). Farmers mostly won on numbers (farming feeds roughly 10–100
times more people per km²) and on crowd diseases.

So each barony counts its people **per way of life**, active or not:

```
per barony:  people[forage], people[farm], people[herd]
caps:        wild_cap  = the wild food on its land not yet farmed (game, plants, fish; rich coasts and salmon rivers high)
             farm_cap, herd_cap = the Food tab's potential at the culture's techs, on the land each way uses
             farming and herding take land from the wild: wild_cap shrinks as the farmed and grazed share grows
each way grows towards its own cap (rates per era and way of life)

settled = people[farm] + people[herd] + (people[forage] if wild_cap per km² >= SEDENTARY_DENSITY else 0)
switch on when settled >= SETTLE_PEOPLE           // rich foragers switch on and form chiefdoms without farming
```

- [ ] **Baronies are mixed.** A frontier barony holds foragers and farmers side by side for generations; the foragers
  shrink as fields take the wild land, or take up farming themselves. Each way of life keeps its own share of the
  barony's cultures ([cultures](../cultures/README.md#where-cultures-start)), so taking up farming keeps a people's
  culture (cultural spread) and being crowded out replaces it (demic spread).
- [ ] **Foragers push back.** Farmers moving into a barony pay a settling friction that grows with its forager share
  (`FORAGER_FRICTION`), and settling can fail. Foragers next to a farming frontier raise **frontier raids** on its
  villages, scaled by their people: light [raids](../war/raids.md) with no realm behind them, taking stores and killing a
  few, which raise the friction further. Rich, dense foragers hold the line for centuries; thin ones give way fast.
- [ ] **Taking up farming.** After `ADOPT_YEARS` of contact with farmers, foragers roll to take it up, with odds that go
  with how many farmers there are against them ([cultures](../cultures/README.md#where-cultures-start)).
- [ ] **Switched-on foragers act like everyone else.** A forager chiefdom (a Calusa) goes to war, yields, takes tribute
  and gathers vassals by the same rules; its levies come from its people like any other.
- [ ] Scale invariant: counted in people and people per km², never cells.

Needs clarifying: where `wild_cap` comes from (the climate's growing season and rain, the sea's productivity along
coasts, salmon-sized rivers from flow; none of it exists yet); `SEDENTARY_DENSITY`, `FORAGER_FRICTION`, `ADOPT_YEARS`
and the frontier raid rate. Herders on the steppe count as settled here until the [nomads](../nomads/README.md) module
says otherwise.

### Seats of the higher titles

**How higher titles formed:** bottom up. A strong baron gained more baronies (conquest, marriage, inheritance, a grant
from above) and became a count; counts gathered under a duke the same way. So a higher lord is always a baron first:
he **holds one barony directly** (his demesne) and rules the rest through vassals. His seat starts in his home barony,
not at the middle of his lands.

**Picking or moving a seat** scores each barony he holds directly, or could take over:

```
seat_score = wealth            (people, the town's size, trade through it)
           + defence           (a rock, a river bend, walls)
           + reach             (travel time to his other baronies, people-weighted; the same measure as distance)
           + lineage           (a bonus for the home barony: the family's lands, tombs, loyal lords)
```

- On even land the central barony wins on reach; a rich port or a fortress at the edge can still beat it.
- **A march lord** (marquis, margrave) weighs defence against his frontier above reach, so his seat leans towards the
  border he guards.
- The score feeds the existing [capital-move roll](stability/factors.md#distance): a seat moves rarely, when a much better one
  exists, the old one is lost or exposed, or a new dynasty comes in. Every tier uses the same rule, from count to emperor.

## Growth: two caps, land and jobs

Each place grows towards what can keep its people, from two sources:

| Source | Cap | Paid in | Examples |
|---|---|---|---|
| **Land** | `pop_cap` from the yield its fields can bring (soil, climate, farming techs) | Food | Farming villages, herders' camps |
| **Jobs** | Workers the source needs: a deposit's worth, the trade flow, the court's size, the shrine's draw | Coin, or a share of what they produce | Mining towns, ports, capitals, holy sites, garrisons |

```
cap_place = land_cap + jobs_cap                 jobs_cap = Σ over the place's sources (every deposit, trade, court, ...)
people → cap   logistic, at the way of life's top rate r_max (a rate per year, closed form per tick)
```

**The land cap before the plough: `FIELD_SHARE` (decided 2026-11-28).** The Food tab's potential is the land fully
worked. Before the plough, oxen and iron axes, farmers cleared and worked only gardens near the village (Bogaard's
intensive Neolithic plots), so the first techniques' cap is that potential × `FIELD_SHARE`, 0.1 (range 0.05–0.25):
about 4 people a km² where the plough era holds about 40, as Linear Pottery regions held about 5–10 and the land
between much less. Later techniques raise the share. The barony cut still counts the castle-era potential.

**The riverbanks: `BANK_KM` (decided 2026-11-29).** A river's water table and silt water gardens on its banks with no
technique, so a strip each side of a river (`BANK_KM`, 1.5 km, range 0.5–3, at 100 m³/s, × (q / 100)^0.4 downstream;
none below `BANK_Q`, 5 m³/s, fading in up to twice that) feeds at the first techniques as the land does watered, its
castle-era potential. Settlers take these baronies first (the spreading stub sends each source's settlers to its
richest empty neighbour). Not flood farming, which stays a later technique.

- [ ] Which techniques raise `FIELD_SHARE`, and by how much (the plough, draught oxen, iron axes; the tech tree).
- [ ] The other half of the early surplus of people: every seed farms from the start. The foragers module (above)
  keeps most land with foragers until farming reaches it.

### Growth rates: one top rate per way of life (decided 2026-11-26)

- [ ] **Three knobs, no table per era.** Each way of life has a top rate `r_max` in the pack, with a literature range:
  foragers lowest, herders between, farmers highest. First-cut ranges, still to check against sources: foragers
  ~0.1–0.5 % a year, herders ~0.3–1 %, farmers ~0.5–1.5 %. Farmers' higher fertility is the Neolithic Demographic
  Transition (Bocquet-Appel); how big the jump was is debated.
- [ ] **Eras act through caps and deaths, not rates.** Techs raise the land and jobs caps; famine, disease, war and the
  towns' graveyard kill. A barony with a mixed people grows each way of life at its own rate.
- [ ] **The tiny long-run average emerges.** Earth went from ~5M to ~200M over 10,000 years, about 0.04 % a year, while
  people below their cap (empty land, after a plague, colonists) grew 0.5–1 % a year and more. With people near their
  cap most of the time, the average follows how slowly the caps rise: the Malthusian picture (Malthus; how tight the
  trap was is debated). Nothing fits the curve; the [scorecard](../engine/scorecard.md) checks the world totals.
- [ ] Not chosen: a rate table per era and way of life (twelve knobs that mostly fit the curve and double-count caps
  and deaths), or births and deaths kept apart (the most causal, but twice the knobs and state; the shocks already
  give the deaths). Births and deaths can come later inside the food and population phase if crashes and recoveries
  look too smooth: the logistic is their balance, simplified.


A place mixes sources freely: a mining town in a fertile valley on a trade road feeds itself, works its ores and
earns tolls, so it's the steadiest place there is.

**Cost against gain sets where jobs places stand.** What a worker keeps is the wage minus what living there costs:

```
net_wage = wage[b] − food_price × need − danger   // wage[b]: production's one wage per barony, in rations
food_price = local share × farm price + imported share × (farm price + haul cost by travel time)
```

In good land the food is local and cheap, so even a modest deposit is worth working. In the desert or high mountains
every meal is hauled in and the place is harsh, so only a **really valuable** source pays enough to fill it. People
flow in until the net gain matches what they'd have elsewhere, and out when it falls below: a **spatial equilibrium**
(von Thünen's rings for the food; Rosen and Roback for wages against the cost of living). No rule says "mines in
deserts must be rich": it falls out of the haul cost.

**A jobs place has to buy its food.** It eats from the market around it (the food reach the States cities already
use: a cart's day or two, further by river and sea). So it lives only while the roads are open: lawlessness, a war or
a famine in its hinterland starves it first, and its people leave or die. Mining towns boom and empty with their
roads and their deposits (Kutná Hora, Potosí).

### Deposits: the best ore goes first (decided 2026-11-26)

- [ ] **A stock in bands.** Each deposit has a stock, from Evolution's richness mask and its kind
  ([geology](../../../docs/evolution.md)), in three bands: shallow rich ore (a placer, a vein's weathered top), leaner
  ore below, and ore under the water table. The kind sets the shape: placers are rich, shallow and short; veins run
  deep; porphyries are big and lean.
- [ ] **Mining draws the top band down**, so output per worker falls, the [wage](#who-keeps-the-riches-holding-sets-the-wage-share-decided-2026-11-26)
  falls, and people leave through the net-wage balance above. No rule closes a mine: it empties because it stops
  paying (Laurion, Rio Tinto, Kutná Hora once its shafts flooded).
- [ ] **Drainage techs reach deeper bands** (`modify mine_depth`): drainage wheels in the Iron Age, adits and pumps in
  the castle era. A drowned mine can come back when one arrives.
- [ ] The stock per unit of richness, and each kind's band shares, are pack knobs with ranges. Counted in tonnes of
  ore, never per cell.
- [ ] Not chosen: deposits that never run out (no boom and empty, the same mines for 11,000 years), or a fixed stock
  that closes at zero (real mines faded with their grade and came back with new techs; it ignores the kind).

## Attraction: why people come

Every place has an **attraction** for someone thinking of moving there: what they'd have, against what they have now.

```
attraction_place = income per person         (food from land + wage or share from jobs, against need)
                 + safety                    (1 − L)
                 + the people's meter        (a content barony draws, a restless one pushes)
                 + match                     (faith and culture against the mover's; 0 without those modules)
                 − crowding                  (people against cap)
                 − danger                    (mines, the march, a town's disease load)
```

The push and pull of migration (Everett Lee, *A Theory of Migration*, 1966): people leave when they'd have more
elsewhere, and the gap has to be worth the trip.

**Who keeps the riches** sets the pull of a jobs place. Free miners who keep a share pull hard (the free mining towns
of medieval Bohemia and Saxony); a lord's or the crown's mine pays a wage, a lower pull; a mine nobody comes to
freely is where forced labour comes in (Laurion's slaves, Potosí's *mita*: the [slavery module](../slavery/README.md)). The share comes
from the realm's [structure](../cultures/structures.md) and the treasury.

### Who keeps the riches: holding sets the wage share (decided 2026-11-26)

- [ ] **It plugs into production's wage.** A jobs place pays `wage[b] = max(SUBSIST, WAGE_SHARE × (revenue − inputs) per
  worker)` ([production](../economy/production.md)); what is left is rent. Who holds the source sets `WAGE_SHARE`.
- [ ] **Three holdings.** A **lord's** or the **crown's** source pays the base `WAGE_SHARE`, the rest going to rent (the
  default follows the structure: feudal realms hold lord's mines, appointed realms crown's mines). A **free** source,
  by charter, pays a high `WAGE_SHARE`: the miners keep most of the surplus and pay an ore tithe to the crown. Both
  shares are pack knobs with ranges.
- [ ] **Free mining is a castle-era tech** ([Mining freedom](../tech/castle-era.md#rule), `unlock_holding free`). A realm
  that knows it grants it where a source can't fill with wage miners: rent now traded for people and taxes later, as
  Bohemia and Saxony did. Where even the free share can't draw enough people, forced labour is the
  [slavery module](../slavery/README.md)'s.
- [ ] Not chosen: a share table per structure and kind of source (a large guessed grid saying what structure and
  holding already say), or a labour market setting the wage (no share knob, but it loses the free miners' rush that
  filled Kutná Hora and the Erzgebirge, and needs a balance solved every tick).

## Migration: one gradient, layered frictions

People move from lower to higher attraction. The flow grows with the gap and the people who could move, and shrinks
with travel time (a gravity model). Each line they cross adds a **friction**, so the layers don't need separate
scores:

| Move | Friction | What it looks like |
|---|---|---|
| Inside a barony: village to town | Low | Towns grow from their countryside |
| Barony to barony, same realm | Medium | Settling a frontier, fleeing a famine next door |
| Realm to realm | High: a border, another faith or language | Refugees, colonists, whole peoples on the move ([slavery](../slavery/README.md#ways-in-each-a-hook-on-its-event-decided-2026-11-26): famine refugees may sell themselves into debt bondage) |

```
flow(a → b) = m × people_a × max(0, attraction_b − attraction_a − friction_ab) × e^(−travel_ab / move_reach)
```

- **Most moves are short and in steps** (Ravenstein's laws of migration, 1885): village to town, town to city.
- **A realm's attraction** is its baronies' average, weighted by people; it decides the rare long moves.
- **Cheap to run:** flows only between neighbouring places plus each place's way up its tier (village to town to city),
  so step migration carries people far over several ticks without an all-pairs sum.
- Counted in people and travel time, never in cells (scale invariance).

### Frictions: months of income, raised but never closed (decided 2026-11-26)

- [ ] **One unit: months of income per person.** Attraction is counted in it; safety and the people's meter convert at
  pack weights. Frictions are subtracted in the same unit, so the formula adds like with like.
- [ ] **Three frictions, pack knobs with ranges.** First cut: inside a barony ~1 month, barony to barony in the same
  realm ~6, realm to realm ~24. Another faith or culture is the match term's job, not counted again here.
- [ ] **`move_reach` in travel days**, first cut ~5–20: most moves are short and in steps (Ravenstein).
- [ ] **No hard stops.** A structure or a tech raises a friction instead: **bondage** (serfdom) raises the friction of
  leaving a barony, a **closed border** raises the one between realms. Desperate people still go: refugees from a
  famine or a war get through, and peasants slipping off to towns and frontiers wear bondage down ("town air makes you
  free"; how much flight ended serfdom is debated).
- [ ] Not chosen: hard stops (simple, but nobody flees a famine and bondage never leaks), or frictions derived from the
  cost of moving (the same knobs come back under other names, and travel would be counted twice with `move_reach`).

### The farming front: a wave of advance

**Decided 2026-11-26.** Farming spreads with no rule of its own: farmers grow towards their cap, and the surplus flows
outward by the migration above. That's Ammerman and Cavalli-Sforza's wave of advance (1971), whose front runs at about
Fisher's `v = 2√(r·D)` (r the growth rate, D how far people move). Earth's front averaged ~1 km a year across Europe,
ran faster on easy soils (the LBK) and by sea (the Cardial coasts), and stalled for over a thousand years at the
Baltic and at climate edges.

In the skeleton, before migration is built, a [simple spreading stub](../build.md#rules) stands in for this:
an empty neighbour is settled after its distance ÷ `FRONT_KM_PER_YEAR` years (decided 2026-11-28).

```
knob:  FRONT_KM_PER_YEAR (~1), the speed on easy farmland in a matching climate with no foragers in the way
start: D = FRONT_KM_PER_YEAR² ÷ (4 × r_farm)     // r_farm from the pack's Neolithic growth rate
       move_reach for farmers set from D            // the flow above, per travel time, so barony size doesn't matter
then everything bends it, each by its own cause:
    foragers in the way     FORAGER_FRICTION, frontier raids, foragers taking up farming (foragers module only)
    another climate         the crops' yield, so the cap, falls with climate distance from where they're grown;
                            CROP_ADAPT_YEARS of farming a climate raises it again, so stalls end
    the sea                 boats shorten travel time along coasts and rivers, so the front leaps
```

- [ ] **Speed in km a year, never baronies a tick.** The flow is per travel time between places, so a front crosses a
  big barony as slowly as several small ones.
- [ ] **Big baronies don't hold the front up.** Settlers fill a barony's villages one by one, so the front moves
  through its land and the barony switches on partway through, not after it's full.
- [ ] **East–west comes free.** Climate distance slows the front across belts and not along them (Diamond's axes);
  no special code.
- [ ] **The check is a run, not the formula.** Foragers taking up farming adds speed on top of `2√(r·D)` (Fort's
  models of cultural diffusion), so tuning checks an Earth run: the front crosses Europe in ~3,000 years and stalls at
  rich forager coasts.

Needs clarifying: the climate distance measure (Köppen class, or growing season and rain), `CROP_ADAPT_YEARS`, how
much boats shorten travel per era.

## Towns: the urban graveyard

Before modern sanitation, towns died faster than they were born: crowding, dirty water, disease (the "urban graveyard",
argued by E. A. Wrigley and others for early modern London; the size of the gap is debated). So a town's natural growth
is near zero or below, and **towns grow only by people coming in**. A town is an attraction pole that keeps pulling its
countryside, and a plague empties it fastest. With the disease layer on, the town's endemic load is that layer's;
without it, a flat town mortality from the pack.

## What it feeds

| Into | What |
|---|---|
| [Famine](stability/factors.md#famine) | Need = people × food per person, against the yield |
| [Lawlessness](stability/order.md#the-watch-and-lawlessness) | Need (pressure); loose men: refugees, a town emptying |
| [Elite numbers](stability/factors.md#corruption-and-elite-overproduction) | Lords grow with the people; posts with the places (a court, a town's offices) |
| [Mismatch](stability/factors.md#mismatch) | Newcomers bring their faith and culture |
| [Treasury](treasury.md) | Taxes per head and from jobs places (mines, tolls) |
| [War](../war/edges.md) | Levies are a share of the men |
| A die-off | Land per person rises, attraction of the empty land with it: people flow back in, wages rise ([disease](stability/factors.md#disease)) |

## Still open

- The settlement pattern's weights per cause, and its half-life.
- The sources for each way of life's `r_max` range (the first cut is in [growth rates](#growth-rates-one-top-rate-per-way-of-life-decided-2026-11-26)).
- Sources for the friction ranges and `move_reach`; which structures and techs carry bondage and closed borders.
- The ranges of the base and free `WAGE_SHARE`, and the crown's ore tithe on free mines.
- The stock per unit of richness, each deposit kind's band shares, and how much each drainage tech reaches.
- ~~**Slavery** as its own module~~ (designed 2026-11-26: the [slavery module](../slavery/README.md), the unfree as a
  share of people).
