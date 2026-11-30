# Handoff: where the empire-history design stands

Written 2026-11-25 at the end of a long design session, so the next one can start cold. Read this first, then
[README.md](README.md) and [modules.md](modules.md).

## How we work

- We hone the design **topic by topic, in conversation**. Christoph raises an idea, the topic gets talked through
  (with history and named theories behind each mechanic), and once he agrees it's written into the matching file.
- **Design-doc edits are fine. No commits, pushes or PRs without asking.** `plans/empire-history/` is still
  untracked. The working tree also has unrelated changes to `docs/generate.md`, `js/main.js` and two
  `states-*.js` files, so don't touch those.
- **Don't argue from `VISION.md`.** It's upstream's file, not Christoph's vision for this fork.
- Each doc keeps a status table ("Where it stands") and a "Still open" list. Update both when a topic moves.
- Style: plain sentences, rates per year, everything counted in km and people, never in cells (scale invariance).
  Every number is a placeholder for the data pack. Name the theory behind each mechanic, and say "debated" where it
  is.
- **Answer in implementable form:** inputs, a rule or formula (pseudocode is fine), outputs, data-pack placeholders.
  Keep mechanics general across cultures and eras. Don't open new topics or ask follow-ups unless Christoph asks.
- **Docs are small files** (~100–200 lines), one per subtopic, with Scope, Rules as checkboxes grouped into features
  ([features](modules.md#features-inside-modules)), Needs clarifying, Data.

## Done this session (proposed, agreed in conversation)

| Topic | Where | The gist |
|---|---|---|
| Stability | [realms/stability/](realms/stability/README.md) | Two mood meters; military presence; the watch and lawlessness; stick and carrot; revolt outcomes; partial resets |
| Population | [realms/population.md](realms/population.md) | place → barony → realm. A barony is a castle's reach, 10–15 km in radius. Christaller's ladder: one market town per barony, a city every few. Land and jobs caps; net wage against haul cost; attraction; layered migration; the urban graveyard. Seats of higher titles are scored |
| Structures | [cultures/structures.md](cultures/structures.md) | One title tree. Each vassal→lord link carries its own record (tenure, split at death, land or headcount, seat). Tenure drift is a roll |
| Food | [realms/food.md](realms/food.md) (new) | The Food tab gives the potential, with realm techs switching its technique chips. Skill per staple; regional weather rolls; need-driven stores with brakes; access after Sen; the seed trap. Special goods are left to trade |
| Disease | [disease/README.md](disease/README.md) | One afflictions table for people, herds and crops, each with a host and climate envelopes. New afflictions are rolled from their birthplace (fat tail, virulence–transmission trade-off, named in the chronicle). Three ways a disease stays endemic. Hunger × plague; flight; scapegoats. Defences go by host: crops → core Food, herds → core Animals, people → the disease module's branch. They're learned from outbreaks suffered, and prevention beats cure |
| Diplomacy | [diplomacy/](diplomacy/README.md) | Only independent realms decide; yielding makes a vassal or tributary; titles grow out of the vassal tree and remember their footprint (nothing pre-drawn above the barony, 2026-11-26); one relation score drives alliances, calls to arms and deterrence; every treaty is kept on honour (peace with a truce, market access) |
| Playback (2026-11-26) | [engine/playback.md](engine/playback.md) | Compute is settled: watching is the bottleneck (38 h at a month a second), 10–15 min on workers is fine. The sim runs ahead; following realms survives splits; a structured chronicle; notifications by kind, place and severity bar that pop up, slow ahead of time or pause; film frames monthly as changes, lossless keyframes on disk spaced by compute |
| Modules | [modules.md](modules.md) | Each module ships its own tech branch. Food is in the core, one version in every preset (decided 2026-11-26). Module or feature: a test (2026-11-26); traits and climate shocks are modules; corruption, elite numbers and conviction are features; expectations is core (eight modules; presets recounted) |

**Parked as later modules:** nomads (steppe and desert peoples, [nomads/](nomads/README.md): ~~to design~~ designed 2026-11-26: rank by riders,
pastures on a shorter clock, the Pasture demand, the unifier's two rules; the core treats them like everyone else until it's built), fleets and piracy (folded into the core 2026-11-26: piracy as [lawlessness at sea](realms/stability/order.md#piracy-lawlessness-at-sea-core), surprise in [raids](war/raids.md#how-a-raid-runs-core); squadrons and sea battles cut) and slavery ([slavery/](slavery/README.md), ~~in design~~ designed 2026-11-26: the unfree as a share of a barony's people, made where
land is cheap and labour scarce; every way in a hook on its event, demand decides the fate, sold along trade's routes, fading by its causes; trimmed the same day, so serfdom stays the core's bondage; raids already carry off skilled workers, see economy/production.md) and espionage (stealing
skill and techs by stealth). Animal husbandry as its own module is a later option; the Animals field carries it for now.

## War (done, all seven questions proposed)

War is the biggest gap. What exists today:

- [war/edges.md](war/edges.md): the edges table (what grants an advantage, what counters it, by era).
- [realms/stability/factors.md](realms/stability/factors.md#war): war's terms on the meters (losses, levies, threat, raids, victory
  and defeat).
- The engine step in the README: "odds from edges, measured against the enemy's edges and counters; forts and terrain
  for the defender".
- Hooks waiting on it: levies take `hands` from [food](realms/food.md) and the militia from the watch; armies eat and
  devastate; armies carry disease; the treasury's army costs are open ([treasury.md](realms/treasury.md)); military
  presence needs army sizes.

Questions to settle:

1. ~~**Why wars start**~~ **Proposed** in [war/causes.md](war/causes.md): war pressure that builds in peace, a target by opportunity, demand then yield or fight. Basic diplomacy (vassals, titles, alliances) is core, in [diplomacy/](diplomacy/README.md); truces, peace and market access are in it too; marriages are a later module on top.
2. ~~**Army size**~~ **Proposed** in [war/army.md](war/army.md#army-size-who-can-be-called-who-actually-comes): levy by structure (turnout by mood), volunteers (jobs, younger sons, glory), paid troops and mercenaries; ceilings and quality.
   need the treasury); nomad armies, where every man rides.
3. ~~**Resolving a war**~~ **Proposed** in [war/battle.md](war/battle.md#resolving-a-war): campaigns month by month
   along a route, strength = men × quality × edges × terrain × supply × commander, the defender picks the battle
   ground, sieges of seats slow wars. Time is now a month per tick ([README](engine/time.md#time-a-month-per-tick-played-at-any-speed)).
4. ~~**Casualties and devastation**~~ **Proposed** in [war/casualties.md](war/casualties.md): losses grow with time in
   the field, the war aim (conquest or punishment) decides whether an army ravages. Also new:
   [war/scope.md](war/scope.md), where a war is about a title, the host is the vassals' turnout, and weak realms allow feuds. Central power is the overlord's share of the force: demesne levy plus paid troops over the realm's whole (decided 2026-11-26). No claim is needed to reach a bigger title; legitimacy comes from tradition and mismatch, claims from the marriages module (decided 2026-11-26). A refused summons leaves the overlord a grievance; punishment is an ordinary war with forfeiture as its demand (decided 2026-11-26).
   Early eras use the same curves; massacre raids before states carry the difference (decided 2026-11-26).
   Deserter bands are a stock of loose men per barony, drained by going home, being hired, sent abroad, hunted or settling (decided 2026-11-26). Refugees are migration with a fear push; in a walled town they eat its stores and may be expelled as useless mouths; they keep a home tie (decided 2026-11-26). Demands: a title, tribute or homage in the core, picked by the pressure behind the war; religion and trade add theirs; the target yields when giving in costs less than fighting (decided 2026-11-26).
   New files use a checkbox format: Scope (in, out), Rules as boxes ticked when built, Needs clarifying, Data.
5. ~~**What changes hands**~~ **Proposed** in [war/peace.md](war/peace.md): a war score from seats and battles; the demand, scaled by the score; ransom; a truce. Vassalage and tribute are treaties, and leaving one is a lords' revolt ([diplomacy/vassals.md](diplomacy/vassals.md)).
6. ~~**Costs and limits**~~ **Proposed** in [war/costs.md](war/costs.md): weariness from the dead, spending, lost seats and time ends wars and fades after; an empty purse and war debt. The season and `army_reach` stay in [war/battle.md](war/battle.md).
7. ~~**Raids versus conquest**~~ **Proposed** in [war/raids.md](war/raids.md): pressure terms split into land and loot; one score per target picks raid or conquest; a raid runs through places in one season; grievance by damage. Walls are a places rule: [realms/fortifications.md](realms/fortifications.md).

## Still open elsewhere (shortest list; details in each file)

- **README:** baronies are now **sized by people** (decided 2026-11-26, in [population](realms/population.md#how-baronies-are-cut-sized-by-people)):
  cut once up front, switched on when settled. Borders follow the land with the States regions' grow (decided).
  **The core seeds its peoples (decided 2026-11-28):** every people is seeded once at the start, all equal, a minimum
  travel time from each other, and every one farms from the start, so the core has no separate hearths (seeding over
  time was dropped the same day: it gave the first seeds a head start from the dice); a people is a number of people with a
  founder's flavour, fed by the Food tab's potential ([seeding](realms/seeding.md)).
  First values decided the same day: `PEOPLE_GAP_DAYS` ~40 travel days (~60–80 peoples on an Earth-sized world), `START_PEOPLE` 500 (~5 villages), never below `SETTLE_PEOPLE`. **Seeding moved to its own page (decided 2026-11-30):** [realms/seeding.md](realms/seeding.md), a core part filling a slot (not a module: a world without it has no people), with fewer founders (`PEOPLE_GAP_DAYS` ~100, ~12–20 peoples that branch into families, about Earth's hearth count), a peopling pass (only the land ice-age foragers reached from one cradle is seeded: the sea `PEOPLING_SEA_DROP` 120 m lower, hops up to `PEOPLING_HOP_KM` 100 km; it replaced a floor on landmass size) and why the deep past isn't seeded. Built the same day; a continent the pass misses (`PEOPLING_CRADLE_KM2`, 1 million km² or more) gets a cradle of its own. The gap is `PEOPLE_GAP_KM` 4,000 km as the crow flies (a gap in travel days or graph km gave 3–5× too many, since paths are slow and wind): 11–14 founders on four test worlds, two to five a continent. **Travel time (decided 2026-11-28):** the travel graph reuses City size's haul (`city-haul.js`: water cells, cart leg to water, the waterways' search; land as plain km at 25 km a day), each step carrying a cost in cart-days and a time in days; water steps open per realm by tech, so at the start only land and raft hops of 60 km or less, rivers and lakes with the Dugout canoe ([what a step costs](world/sea.md#what-a-step-costs-city-sizes-haul-opened-by-tech-core-decided-2026-11-28)). The skeleton spreads people with a [stub](build.md#rules): an empty neighbour is settled after its distance ÷ `FRONT_KM_PER_YEAR` years, with `SETTLE_PEOPLE` settlers from the neighbour. The scorecard's hearth count, its 10,000 BCE population, the hearth health check and the tamable-animals continent check now run only with the foragers module ([scorecard](engine/scorecard.md#checks-that-need-the-foragers-module-decided-2026-11-28)); the two seeding knobs are tuner starting points with ranges. The forager counts per way of life and
  the hearth roll from wild ranges (decided 2026-11-26) moved into a **foragers module** that needs the life module
  ([population](realms/population.md#people-by-way-of-life-foragers-farmers-herders),
  [the hearth roll](tech/neolithic.md#where-farming-begins-the-hearth-roll-foragers-module), [modules](modules.md#the-modules)).
  Farming spreads as a wave of advance, knob `FRONT_KM_PER_YEAR` (decided 2026-11-26,
  [the farming front](realms/population.md#the-farming-front-a-wave-of-advance)).
  A new village: each starting culture has its own folk faith ([religion](religion/README.md#where-faiths-start)),
  techs are kept per barony until switch-on ([tech](tech/README.md#before-a-realm-techs-per-barony)), and it joins its
  mother realm if within reach, else independent with a kin tie
  ([vassals](diplomacy/vassals.md#a-new-village-and-its-mother-core)) (all decided 2026-11-26).
  The Neolithic plays visibly: the speed slider defaults to Auto, fast until an event, with Neolithic event kinds
  ([playback](engine/playback.md#auto-speed-fast-until-something-happens-core)). The forager topic is done.
  The sea is one travel graph with lanes gated by tech, seasonal winds and fleet strength per realm (decided
  2026-11-26, [the sea](world/sea.md)). States is version 1, a placeholder the history replaces; its code is
  reused piece by piece while building. Packs live in `v2/data/packs/` (both decided 2026-11-26). The README has no open
  design items left.
- **Population:** ~~village spacing~~ (decided: a count per barony, a settlement pattern feature); ~~how culture weighs on the pattern~~ (decided: tradition with inertia, carried by settlers; settlement and inheritance axes); ~~growth rates~~ (decided: one top rate per way of life); ~~migration frictions~~ (decided: months of income, raised never closed); ~~who keeps the riches~~ (decided: holding sets the wage share; Mining freedom); ~~whether
  deposits run out~~ (decided: best ore first, drainage techs reach deeper).
- **Food:** the chip grades' numbers; skill rates; weather region size; rot rates; seed-trap sizes.
- **Disease:** how often new afflictions and strains appear; how strongly hunger raises lethality; ~~which people techs
  ship first~~ (decided 2026-11-26: all six plus Marsh drainage, [coverage](tech/coverage.md#peoples-health-disease-modules-branch)).
- **Stability:** sizes of presence bodies; watch weights; revolt odds; carry factors; ~~the first trait list~~ (decided 2026-11-26, [traits](realms/stability/succession.md#traits-decided-2026-11-26)); conviction
  half-lives.
- **Treasury:** ~~the army's costs~~ (decided 2026-11-26: a wage in food, arrears, mutiny as a revolt, the disbanded to loose men; [pay](realms/treasury.md#the-armys-pay-decided-2026-11-26)).
- **Scorecard** (decided 2026-11-26, [engine/scorecard.md](engine/scorecard.md)): code causes, never patterns; health checks, recurring patterns, continents as experiments, Earth as one draw inside the spread; a CMA-ES tuner inside literature ranges with held-out worlds, on small worlds, era by era. Open: the ranges, `SEEDS`; ~~the synthetic worlds~~ (decided 2026-11-26).
- **Religion and culture:** shares per barony; ~~the Earth pack's axes~~ (decided 2026-11-26: the six, weights 1 and Exclusivity 0.5, tuned in 0.5–2); ~~holy war~~ (decided: in, feature `religion.holy_war`, an Exclusive faith's pressure term and the clergy's call across realms); ~~clergy realms~~ (decided: in, features `clergy.realm` and `clergy.orders`; orders gated by a holy-war frontier or temple estates, not by heavy cavalry); ~~whether culture leans faith~~ (decided: the world's conditions lean the doctrine roll, never the flavour); drift rates; ~~the
  split threshold~~ (decided 2026-11-26: a weighted distance, language alone can split, set in ~1,000–2,000 years).
- **Climate shocks:** ~~volcano counts~~ (decided 2026-11-26: sources, not cones: trench km, hotspots, rift km); ~~the monsoon channel~~ (decided 2026-11-26: in, the rain belt leans to the warmer hemisphere); ~~Toba-scale eruptions~~ (decided 2026-11-26: the long tail of one size roll, cooling saturates).
- **Sea:** ~~where a lane's longest leg is measured~~ (decided 2026-11-26: out of sight of land by the horizon from land height; sea ice closes, currents speed); ~~rivers as lanes or a land tier~~ (decided 2026-11-26: their own mode, navigable reaches, Diocletian's ratios, closed when frozen or low); crew and fleet ratios.
- **Tech:** earning is a monthly roll per tech (decided 2026-11-26, [tech](tech/README.md#how-techs-are-earned)); Scholarship (renamed from Knowledge) speeds only its own field, the trades learn by doing, and a faith acts only on Scholarship (decided 2026-11-26); `RATE` per invent class, `CONTACT_MAX`, `CONTACT_WEIGHT`, the marker techs. A full pass once stability, food and war are settled (sort techs into core and module branches). The pass has started (2026-11-26): names in the tables fixed, and [tech/coverage.md](tech/coverage.md) is the purpose-by-era grid with the gaps to fill era by era. Three questions settled (2026-11-26): defences are `modify outbreak_odds/outbreak_spread/lethality <host> [route]` ([disease](disease/README.md#fighting-back-techs-per-host-learned-from-losses)); techs switch Food tab chips with `unlock_chip <chip> [grade]` ([food](realms/food.md#the-potential-the-food-tab-already-has-it)); one title ladder, the state is the king tier and records make it last, not gate it ([structures](cultures/structures.md)). The Neolithic's gaps are filled (2026-11-26): Pits and drying, Mixed planting, Transhumance, Sling and mace, Herbal lore added; seed selection, the rampart and gift exchange folded; markers Cultivation, Copper working, Wheel. The Bronze Age's too: Rams and ladders, Loans at interest, Drains and latrines, Animal healing; the sea ladder (hulls set `sea_reach` and `sail_km_per_day` in km, aids multiply, [the sea](world/sea.md#the-sea-ladder-hulls-and-aids)). The Iron Age's too: Dromedary, State granaries, Inspectors (corruption module); amphorae, rotation's pest defence and the censorate folded; hardy breeds left out; markers Bloomery iron, Coinage, Paper. The castle era's too: Locust hunts, Quarantine (disease module), Voyaging canoe, Kayak and toggling harpoon (Arctic hunters); three-field rotation's pest defence, horse medicine and the lazaretto folded; markers Stirrups, Woodblock printing, Compass, Carrack. The core is filled. Next: the module branches, one module at a time. Religion has none (decided 2026-11-26): its doctrines are the faith's, gated by core techs. The clergy has none either: core techs gate its actions (councils, military orders, monastic lands). Culture has two (2026-11-26): Chancery standard (Iron, `culture_drift −`) and Translation schools (castle, `language_barrier −`). Trade has none (2026-11-26): its techs stay core because `trade_reach` and `trade_volume` also widen contact for tech spread when the module is off; the merchant quarter abroad folds into Merchant colonies and Merchant leagues (`trade_border −`). Disease's branch is filled (2026-11-26): the healing ladder (Medicine, Schools of medicine, Hospitals) moved in beside Herbal lore, Drains and latrines and Quarantine. Treasury has one (2026-11-26): Funded public debt (castle, `credit ++`; Venice 1262); its other techs stay core. Elite numbers became a feature (2026-11-26, [the test](modules.md#module-or-feature-the-test)): no branch, `elite_growth −` on Primogeniture and `elite_posts +` on Civil service exams; corruption's Inspectors moved to the treasury's branch. The module-branch pass is done (traits and climate shocks have none).
- **Build:** [build.md](build.md): Lean first, as a walking skeleton, then phases that deepen one system each
  (decided 2026-11-26). The skeleton runs the whole span with stubs; then food and population, war, succession, tech, treasury.
  Modules after Lean (trade, disease, religion, traits), their hooks built empty from the skeleton on. Done.
- **Module scoping** (started 2026-11-26): the test is written; the elite cluster became three features (Inspectors
  moved to the treasury; Primogeniture `elite_growth −`, Civil service exams `elite_posts +`); expectations became core
  with no switch (carried expectations a feature); the presets recounted. Done. ~~Factions proposed as a later module~~ (decided 2026-11-26: a banner of the lords out of favour, [meters](realms/stability/meters.md#banners-can-they-organise)).

## Remaining topics after war (rough order)

1. War (above).
2. Trade and goods: cash crops and salt are done (land follows the margin above a safety floor, [food](realms/food.md#cash-crops-land-follows-the-margin-above-a-safety-floor), decided 2026-11-26). Tolls are done: a realm tolls the hops it holds, capped by the detour, so chokepoints emerge ([trade](economy/trade.md#tolls-capped-by-the-way-around-core), decided 2026-11-26). Prices stay fixed but rise with a damped scarcity premium, never below base ([trade](economy/trade.md#scarcity-premium-prices-rise-in-a-shortage-never-fall-below-base-core), decided 2026-11-26). Hub counts come from Christaller's threshold and range, no spacing knob ([trade](economy/trade.md#hubs-and-catchments), decided 2026-11-26). The trade pass is done.
3. ~~The tech-tree pass~~ done (2026-11-26): the core and every module branch filled; module scoping done.
4. ~~The open items in the README~~ done: barony shape, foragers, the Neolithic, the sea, packs, States as v1. Also done:
   earning techs (a roll per tech) and the [scorecard](engine/scorecard.md).
5. Optimise the barony cut (the regions' grow, or a true watershed cut): a reminder, not now.
6. Later modules: ~~nomads, slavery~~ (designed 2026-11-26; slavery trimmed); piracy folded into the core; [rolled life](life/rolled.md) in design (roles, not species, decided 2026-11-26); animal husbandry stays a later option.
7. ~~A build plan~~ **Done** in [build.md](build.md): the skeleton, the phase order, when modules come in.
