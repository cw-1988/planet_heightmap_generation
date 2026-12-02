# The sea: one travel graph, the winds, fleet strength

Part of the [empire history design](../README.md). **Status: decided 2026-11-26.** Numbers are placeholders for the
data pack.

Seas join as much as they divide. The Aegean, the Indian Ocean, the Baltic, the South China Sea and the Pacific islands
were each held together by boats long before roads, and Venice, Athens, Srivijaya and the Danish North Sea empire were
sea realms. The design needs the sea to carry settlers, trade and armies, and to let a realm that holds it act like one,
without simulating ships.

## Scope

**In:** water as part of the one travel graph; how far boats reach, by tech; sailing time by season and wind; armies
crossing water; fleet strength as one number per realm, and what it decides (crossings, tolls, blockades).
**Out:** fleets moving on the map, sea battles, naval bases and ship counts (not planned, below). What goods
flow along the lanes ([trade](../economy/trade.md)). How ships are made ([recipes](../economy/recipes.md)).

## Rules

A box is ticked when the rule is built and tested. Each group is a feature
([features](../modules.md#features-inside-modules)).

### One travel graph for land and water (core)

Everything that asks for a travel time (trade hops, migration, the farming front, `admin_reach`, `army_reach`, the
mother realm's reach, contact for techs, faith and disease) reads the **same graph**. Its nodes are the baronies' seats
and ports; its edges are land routes, rivers and sea lanes.

```
sea lane edge (port P → port Q):
    leg        = the longest stretch of open water on the way, in km (out of sight of land)
    usable     if leg <= open_leg(techs of whoever travels)
    days       = length_km / sail_km_per_day(techs, season, wind along the lane)
    risk       = STORM_RISK[climate along the lane, season] × length_km      // losses per crossing
```

- [ ] **Reach by tech, not by distance.** What gates a lane is its longest open-water leg. Coast-hugging works with the
  first boats; open sea waits for better ones. Placeholder `open_leg` by tech: dugouts and rafts ~a day (Sahul was
  reached ~65,000 years ago across legs under ~100 km), plank boats and sail a few days (Crete, Cyprus), voyaging
  canoes weeks (Lapita, then Polynesia), ocean ships with the compass and charts unlimited. These are rows in
  `techs.tsv` (the `sea_reach` stat), set by the ladder below.
- [ ] **The leg is measured out of sight of land (decided 2026-11-26).** It is the longest stretch of the lane's sea
  path from which no land is in sight. How far land shows comes from its height, by the geometric horizon:
  `sight_km ≈ 3.57 × (√EYE_M + √land_m)`, with `EYE_M` ~3 m from a small boat. A low atoll drops from sight within
  ~6 km, a 1,000 m peak shows from ~120 km, so high islands make stepping stones and flat coasts don't. Earth: the
  Wallacea and Sahul crossings ran between islands in sight of each other; Polynesia's first legs left from high
  islands. Km and metres only, so scale invariant.
- [ ] **Sea ice closes a lane** for the share of the year the climate's sea ice covers it, as storm seasons do (the
  Baltic and White Sea froze each winter; ice cut the Norse Greenland route). It never changes the leg.
- [ ] **Currents join the wind in speed:** the current along the lane adds to the wind's effect on `days` (the climate's
  ocean stage already gives them, the Gulf Stream and the Kuroshio among them). They never change the leg.
- [ ] Not chosen: a straight line between headlands (ignores islands and height; a flat coast would count as a short leg).
- [ ] **Ports** are the seats and market towns on a coast or navigable river mouth. A lane joins two ports; the graph
  holds lanes only between ports a few hops apart along the coast, plus the open-water legs, so it stays small.
- [ ] **Scale invariant:** lane lengths and legs are in km from the coastline, never in cells; days come from km.
- [ ] Boats are cheaper per tonne-km than any land haul, so heavy goods and big armies prefer water once it's open
  ([location by weight](../economy/production.md#location-by-weight)).

### What a step costs: City size's haul, opened by tech (core; decided 2026-11-28)

The graph isn't built from scratch. City size already finds what a place can reach by cart, river, lake and sea on
Generate's world ([city-haul.js](../../../v2/js/evolution/city-haul.js),
[city-view.js](../../../v2/js/evolution/city-view.js); [City size](../../../docs/evolution.md)), and the history reuses
that machinery, so both agree on what's near.

```
reused from City size:
    the water cells        sea, lakes, and rivers from HAUL.navQ (50 m³/s): the rivers' NAVIGABLE_FLOW
    the cart leg           km by land to the nearest water (a chamfer distance, round the world east–west)
    the waterways          a shortest-path search over a water grid kept about square at every latitude
    the land               plain km at CART_KM (25 km a day); no slope or forest, as City size
each step carries two numbers:
    cost   in cart-days    land 1 a cart-km; river, lake and sea at HAUL's rates        // trade's mode_rate
    days   of travel       land km ÷ CART_KM; water km ÷ sail_km_per_day (the hull table below)
a water step is open to a realm only by what it knows:
    sea                    where its open-water leg <= the realm's open_leg, and not under sea ice
    rivers and lakes       with the Dugout canoe (tech/neolithic.md); rafts and skin boats don't open them
```

- [ ] **At the start, mostly walking.** Every people knows only rafts and skin boats: land at 25 km a day, plus sea
  hops of 60 km or less at 30 km a day. Wider seas and every river and lake are closed until boats are researched, so
  the [seeding](../realms/seeding.md) and the first farming front
  run by land, and an island beyond a raft's leg starts with its own people or none.
- [ ] **City size's cheap water arrives with the hulls.** `HAUL`'s rates (sea a twentieth of a cart-km, river a fifth)
  are what medieval ships and barges cost; the history applies them only once a realm has the boats. Before that, a
  water step it can't take doesn't exist for it.
- [ ] **Cost and time are separate.** Cost (cart-days) is what trade's flow and a city's food haul pay; days are what
  migration, the seeding gap, `admin_reach`, `army_reach` and contact read. 500 km of sea is one cart-day of cost but
  about a week of sailing on plank ships.
- [ ] **Per realm, by what it knows,** so two neighbours can see different graphs: a seafaring people reaches the island
  its inland neighbour can't.
- [ ] **Scale invariant:** km and days only, never cells, as City size already is.
- [ ] Not chosen: a land speed by terrain (slope, forest, marsh, snow): City size has none, and the two would then
  disagree on the same map. Using City size's rates from month 0: they'd let a people with no boats travel along every
  river and coast.

### Rivers: their own mode on the travel graph (core; decided 2026-11-26)

A river is neither a sea lane (its gates are legs, storms and fleets, none of which apply) nor a road tier (which
loses its one-way speed and its seasons).

- [ ] **Navigable reaches only:** a river edge exists where the map's river flow passes `NAVIGABLE_FLOW`; smaller
  streams stay land.
- [ ] **Boats, not sea legs:** a river edge needs a boat tech but never `sea_reach`. The [Dugout canoe](../tech/neolithic.md#craft) opens rivers and lakes (rafts and skin boats don't);
  river barges later carry more.
- [ ] **Cost:** about 5× sea freight and about a sixth of land, in `mode_rate`. Diocletian's Price Edict (301 CE) puts
  sea, river and land at about 1 : 5 : 30–55.
- [ ] **One-way speed:** downstream faster than up (`UPSTREAM_SLOW`). The wind rule above can sail a boat back
  upstream: the Nile's current ran north, its prevailing wind south.
- [ ] **Seasons from the climate:** a reach closes in the months its climate freezes (the Rus' rivers in winter) and
  runs shallow in its dry months (monsoon rivers), read from the monthly temperature and rain; nothing new simulated.
- [ ] **Everything else is existing rules:** a realm tolls the reaches it holds
  ([tolls](../economy/trade.md#tolls-capped-by-the-way-around-core)), armies travel the same graph, and a portage is just
  a short land edge between two navigable rivers (the Varangian route from the Baltic to the Black Sea).
- [ ] Not chosen: rivers as sea lanes (gated by legs and storms that don't apply), or a plain road tier (no one-way
  speed, no seasonal closing).

**Off:** none; rivers are core, part of the one travel graph.

### The sea ladder: hulls and aids

**Built 2026-12-02, a first form** (`v2/js/history/sea.js`): hulls set `tSea` (leg) and `tSail` (speed), the best
known winning; aids add steps (`tAid`), `AID_STEP` 1.25 each. Lanes join each coastal barony to the nearest other in
each of eight directions (its graph neighbours left out; lanes up to `SEA_HOP_KM` dropped, the rafts' water already in
the graph). A lane's leg is its whole length, not the stretch out of sight of land; no winds, seasons, currents or ice
yet. Read by spreading (settlers cross a lane at the front's speed), war (a target across a lane, its days at the
realm's sailing speed against `ARMY_DAYS`), tech contact (a realm across a lane counts as a neighbour; trade's walk
crosses lanes too) and distances (an overseas exclave at sailing speed).

**Decided 2026-11-26.** Two kinds of tech set a realm's sea legs. **Hulls** set them outright (`modify sea_reach =N`,
`modify sail_km_per_day =N`; the best hull known wins). **Aids** (star lore, maps, the compass, charts, the astrolabe,
harbours) stretch the leg a hull can risk: each `+` is ×`AID_STEP` on `sea_reach`. Numbers are placeholders for the pack.

```
open_leg(R)        = max over hulls R knows of their leg  × AID_STEP ^ (aid steps R knows)
sail_km_per_day(R) = max over hulls R knows of their speed     // then season and wind along the lane, above
AID_STEP = ~1.25
```

| Hull | Era | Leg (km) | km a day | Earth |
|---|---|---|---|---|
| Rafts and skin boats (from the start) | — | 60 | 30 | Sahul's crossings, legs under ~100 km |
| Dugout canoe | Neolithic | 80 | 40 | — |
| Outrigger canoe | Neolithic | 400 | 80 | Austronesians |
| Square sail | Bronze | 150 | 80 | The Nile, the Gulf |
| Plank ships | Bronze | 500 | 90 | Crete to Egypt in four or five days |
| Wayfinding (voyaging canoes) | Bronze | 1,500 | with the outrigger | Lapita, Fiji to Samoa |
| Galleys | Iron | with plank ships | 100 (oars) | — |
| Merchant ships | Iron | 1,000 | 110 | Rome's grain ships |
| Monsoon sailing | Iron | 2,500, only in the monsoon's season | with the hull | Arabia to India across open sea |
| Lateen sail | Castle | with the hull | 120 (into the wind) | — |
| Sternpost rudder | Castle | 1,500 | with the hull | — |
| Dhow | Castle | with the hull | 130 | — |
| Junk with watertight bulkheads | Castle | 3,000 | 130 | — |
| Voyaging canoe | Castle | 4,000 | 120 | East Polynesia: Hawaii, Rapa Nui, Aotearoa |
| Carrack | Castle | 5,000 | 150 | The ship that closes the era |


### The winds set the seasons of the sea (core)

- [ ] Sailing speed along a lane follows the climate's **seasonal wind** for that month: with the wind fast, against it
  slow or closed. The monsoon is the clearest case: across the Arabian Sea out in one season and back in the other, so
  the Indian Ocean trade ran on a yearly rhythm (the Greek *Periplus*, 1st century CE).
- [ ] Storm seasons close lanes or raise `risk` (the Mediterranean's closed sea, *mare clausum*, from November to March;
  typhoons, North Atlantic winters).
- [ ] Read from the climate layer's monthly wind and the [shocks](shocks.md) only; nothing reruns.

### Armies cross water (core)

- [ ] An army can take a sea lane like any edge, if its realm has the tech for the leg and **enough ships**: shipping
  capacity comes from fleet strength (below), in men carried.
- [ ] Landing costs `LANDING_DAYS` and a strength penalty for the first battle (`LANDING_MALUS`) against a defended
  coast; storms take `risk` of the men at sea ([casualties](../war/casualties.md)).
- [ ] `army_reach` and the [season](../war/battle.md) read the same graph, so a realm across a narrow strait can be
  as near as one over a mountain pass (the Norman crossing of 1066, the Mongol invasions of Japan in 1274 and 1281,
  lost to storms).

### Fleet strength: one number per realm (core)

```
yearly, per realm R:
    ships(R)       = ships made and kept (the Ships recipe: timber, hemp, iron, pitch), minus losses and rot
    sailors(R)     = R's people in coastal baronies × SAILOR_SHARE (fishers and boatmen become crews)
    fleet(R)       = min(ships(R), sailors(R) / CREW) × quality(skill, naval edges)
    reach of a fleet: lanes within FLEET_DAYS of R's ports
```

What it decides, per lane both sides can reach:

- [ ] **Crossing:** an army can't sail where an enemy fleet is clearly stronger (`fleet(E) > fleet(R) × CROSS_RATIO`).
  Who holds the sea decides whether a war goes overseas (Salamis, 480 BCE; the Armada's failure kept England out of
  reach, 1588, just past this design's end).
- [ ] **Contested lanes:** at war, trade on a lane both fleets reach pays a toll on its flow, scaled by the enemy's share
  of the fleets there (`TOLL_RATE × fleet(E) / (fleet(R) + fleet(E))`).
- [ ] **Blockade:** a much stronger fleet (`> BLOCKADE_RATIO`) closes an enemy port: its sea trade stops and food from
  overseas stops, so a city that eats imported grain starves (Athens after Aegospotami, 405 BCE).
- [ ] Ships cost upkeep in the [treasury](../realms/treasury.md) or in stores, so only realms that live by the sea keep
  big fleets.
- [ ] Learning: fleet actions earn experience in the Transport and War fields ([tech](../tech/README.md#learning-by-doing)).

**Off:** without the feature, armies cross any lane their tech allows and nothing is blocked or tolled; the sea is just
faster roads.

## Not planned: fleets on the map

Fleets as squadrons at ports, sea battles and naval bases were designed as a module and cut (2026-11-26): costly, with
little to show at this scale. Fleet strength above keeps crossings, tolls and blockades. Piracy is core, as
[lawlessness at sea](../realms/stability/order.md#piracy-lawlessness-at-sea-core); raiding by sea is core too
([raids](../war/raids.md#how-a-raid-runs-core): the ride on this travel graph, and surprise from the sea).

## Needs clarifying

- `SAILOR_SHARE`, `CREW` and the ratios.

## Data

| File | Columns |
|---|---|
| `techs.tsv` | `sea_reach` as the open-water leg in km; `sail_km_per_day` by ship tech |
| `pack.tsv` | `EYE_M`, `NAVIGABLE_FLOW`, `UPSTREAM_SLOW`, `STORM_RISK` per climate and season, `LANDING_DAYS`, `LANDING_MALUS`, `SAILOR_SHARE`, `CREW`, `FLEET_DAYS`, `CROSS_RATIO`, `TOLL_RATE`, `BLOCKADE_RATIO` |
