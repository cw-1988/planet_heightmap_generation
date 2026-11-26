# Nomads: steppe and desert peoples (module, designed)

Part of the [empire history design](../README.md). **Status: designed, 2026-11-26** (its questions are
settled below; the numbers go in the pack). Set aside earlier the same day while settling titles
([vassals](../diplomacy/vassals.md#titles-grow-out-of-the-tree-core)); the core runs without it.

## Why it's needed

The core is built for people who stay put: a barony is land that feeds a fixed number of people, a title counts the
vassals under it, and a footprint is the baronies a title held. That fits farmers. It fits the steppe and the desert
badly, and the core alone gets five things wrong:

1. **Nomad realms rank too low.** Steppe and desert baronies are huge and thinly peopled, so a nomad confederation
   holds few baronies with few people. On the vassal-counting rank rule it barely registers, yet the steppe produced the
   biggest land empire there was.
2. **Their land isn't fixed.** Herds move between summer and winter pastures, and whole peoples moved across the
   steppe (Huns, Avars, Magyars, Turks heading west). A footprint of fixed baronies doesn't describe that.
3. **Their power is counted in riders, not people fed.** On the steppe nearly every man rides and fights
   ([army](../war/army.md)). Units were counted in men (10, 100, 1,000, 10,000: the Mongol *tumen*), and the
   `unit basis = headcount` field on a title link ([structures](../cultures/structures.md)) already exists, but nothing
   uses it yet.
4. **Their rise and fall have a rhythm of their own.** A unifier pulls the clans together very fast; at his death the
   realm splits among his kin or fights over tanistry, just as fast. The steppe reliably gives nomads, but an empire only
   when a unifier comes ([ways of life](../cultures/ways-of-life.md)).
5. **They live off their settled neighbours.** Nomads need grain, cloth and metal they can't make. They trade for it,
   raid for it or extort it as tribute, and a rich neighbour is worth more alive and paying than conquered. Sometimes they
   do conquer, and then settle and adopt the ways of the conquered (Ibn Khaldun's cycle, already in
   [factors](../realms/stability/factors.md)).

## What it's for

A module that makes steppe and desert peoples behave like the steppe and the desert, on top of the core:

- **Rank by men led** for headcount links: a nomad title's rank counts the riders under it, not baronies.
- **A footprint of pastures used**, refreshed by season, so a nomad realm's land moves with its herds.
- **Whole peoples on the move:** pushed by a stronger confederation, a drought or a cold century
  ([shocks](../world/shocks.md)), a people moves west or south with its herds, pushing others in turn.
- **The unifier and the split:** a roll for a unifier that gathers the clans quickly, and a succession that breaks it
  up as quickly.
- **Living off the settled:** trade, raids and tribute weighed against each other. Barfield's "outer frontier": a
  confederation that milks a rich empire rather than taking it, and rises and falls with it.
- **Settling down:** conquerors who stay in farmland drift to the farmers' ways over generations
  ([cultures](../cultures/README.md)).

## Until it's built (the core's placeholder)

Nomads are treated like everyone else: steppe and desert baronies are just big, held as land, ranked by vassals. The
ways of life, the steppe techs (riding, mounted warfare, horse archery, the decimal army, the camel saddle, frontier
walls) and the steppe's split-among-sons succession already work. What's missing is the five points above.

## Declares

| Field | Value |
|---|---|
| Requires | — |
| Uses if present | Treasury (tribute), trade (grain, horses, the routes across the steppe), culture (settling down), disease (plague along the steppe), climate shocks (droughts that push peoples) |
| Hooks | The rank rule (rank by men led), footprints (pastures), migration (whole peoples), war target scoring (raid, tribute or conquest), succession (the split) |
| Absent means | The core's placeholder above |

## Theories to lean on

- **Thomas Barfield, *The Perilous Frontier* (1989):** steppe empires rose and fell in step with China's, living off it
  through the "outer frontier" strategy. Debated in its details, widely used.
- **Anatoly Khazanov, *Nomads and the Outside World* (1984):** pastoral nomads can't be self-sufficient; they depend on
  the settled, which shapes everything they do.
- **Ibn Khaldun's *asabiyyah*:** the hard people from the margins conquer the soft centre, then soften themselves.
- **Peter Turchin's mirror empires (2009):** big steppe and farming empires form in pairs along the frontier.
  Debated.
- **Joseph Fletcher on tanistry:** "bloody tanistry", a fight at every death, as the steppe's succession.

## Rank by riders led (decided 2026-11-26)

- [ ] **A headcount title's rank counts the riders under it**, ten times as many per rank, on the same rank words as
  settled titles (`titles.tsv`), so nomad and settled titles compare directly:

  | Riders led | Rank | Steppe unit |
  |---|---|---|
  | ~100 | Baron | *jaghun* |
  | ~1,000 | Count | *mingghan* |
  | ~10,000 | Duke | *tumen* |
  | ~100,000 | King | |
  | more | Emperor | |

- [ ] **Earth check:** in 1206 Chinggis organised about 95 *mingghans*, some 95,000 riders, and stood at the top; the
  Xiongnu *shanyu* ruled through 24 "lords of ten thousand", a king over dukes.
- [ ] **Riders are fighting men**, counted the way [central power](../war/scope.md#central-power-the-overlords-share-of-the-force-core-decided-2026-11-26)
  counts force: the herders' [turnout](../war/army.md) the title could field. Never land, cells or people fed.
- [ ] **The decimal army doesn't change the counts.** It is what makes links headcount links (the Decimal / steppe
  [structure](../cultures/structures.md)) and holds the units together; before it, clans still rank by men, loosely.
- [ ] **In the pack:** `RIDERS_PER_RANK` (~10, the step) and `RIDERS_BARON` (~100), each with a range.
- [ ] Not chosen: counts that scale with techs (a rank would mean something different each era), or riders turned into
  "equivalent baronies" (an exchange rate with no basis on Earth).
- [ ] **Off:** nomads rank by vassals like everyone else ([the core's placeholder](#until-its-built-the-cores-placeholder)).

## Pastures: the core's footprint on a shorter clock (decided 2026-11-26)

- [ ] **No seasonal footprint.** Baronies are [sized by people](../realms/population.md#how-baronies-are-cut-sized-by-people)
  up to a travel-time limit, so a thin steppe barony is a few days' ride across. A herding round from summer pasture to
  winter camp (typically 50–300 km) mostly falls within one to three of them: below the map's scale.
- [ ] **A headcount title holds the baronies where its herders graze**, under the core's one holder per barony, and
  keeps a [footprint](../diplomacy/vassals.md#a-title-remembers-its-lands-core) by the core's rule, with
  `PASTURE_YEARS` (~25, about a generation) in place of `DRIFT_YEARS` (~100). Its land joins and leaves the footprint
  about four times as fast as a settled title's, because grazing rights shifted within a generation.
- [ ] **So a footprint follows its people.** A people that moves away loses its old land within a generation; a long
  wander (the Magyars from the Volga to the Danube) leaves a trail of forgotten footprints, not a claim on all it crossed.
- [ ] **Herders inside a settled realm** are its subjects in their barony, as the Qashqai were in Persia. No second
  holder.
- [ ] Not chosen: seasonal pairs of baronies (a twice-yearly flip below the map's scale), or a range around the herds (a
  second kind of land that claims, wars and banners would all have to learn).
- [ ] **Off:** nomad titles use `DRIFT_YEARS` like everyone else.

## Whole peoples on the move: the Pasture demand (decided 2026-11-26)

On Earth a people moving with its herds was nearly always an armed move, and it set others moving: the Huns pushed the
Goths over the Danube (376), the Pechenegs pushed the Magyars west (895), the Kalmyks came to the Volga (~1630) and
part of them went back (1771). So the move is a war, with a demand of its own.

- [ ] **The module adds a fourth [demand](../war/causes.md#what-can-be-demanded-core-decided-2026-11-26), Pasture.** A
  nomad realm turns its war pressure into a Pasture demand when the push is behind it:
  - a stronger confederation on its land (a lost war, or a demand it refused);
  - grass cut below its herds by a drought or a cold century ([shocks](../world/shocks.md));
  - land hunger on the steppe.
- [ ] **Where it goes** is the core's target scoring: weaker neighbours, better grass, a rich settled frontier to milk.
  The drift west on Earth comes from where the good grass lies (the Pontic steppe), not from code.
- [ ] **Winning moves the whole people:** herders, holder and army take the pasture. The beaten people either
  **yields** and is absorbed as a vassal (the Avars and Mongols took in the beaten), or **moves on**, taking the whole
  push itself, and may make its own Pasture demand on the next people. That is the chain, with no special code.
- [ ] **How far:** no set distance. Each step is one war; the move stops when the pressure falls below the bar (good
  grass, nobody stronger behind). A people that reaches farmland may settle there ([settling down](#what-its-for)).
- [ ] **The theory, named:** Lee's push and pull, already in [population](../realms/population.md#attraction-why-people-come);
  Khazanov on nomads' need for the settled. The climate trigger is debated: Pederson et al. (2014) tie the Mongols'
  rise to wet years, not drought, so both kinds of shock can push.
- [ ] Not chosen: a migration system beside war (it would duplicate targets, armies and outcomes), or moving herders by
  the core's migration flow (too slow and smooth for a whole people moving at once).
- [ ] **Off:** nomads make only the core's three demands, and their people move only by the core's migration.

## The unifier and the split: no roll, two rules (decided 2026-11-26)

The core already has what makes a unifier: [traits](../realms/stability/succession.md#traits-decided-2026-11-26)
(Capable, Martial, Ambitious, the rare Gifted, the earned Conqueror), the homage demand and succession among the sons or
by tanistry. On the steppe two things made them snowball and then break.

- [ ] **Joining a winner was cheap.** In a headcount realm, yielding homage to a stronger nomad realm costs
  `NOMAD_YIELD` (low) × the usual [meter hit of yielding](../war/causes.md#what-can-be-demanded-core-decided-2026-11-26):
  a clan that submits keeps its herds and its chief. Its riders count towards the overlord's host from then on, so each
  win makes the next demand likelier to be yielded. A Gifted, or Capable and Martial, holder with a few wins snowballs
  (Temüjin, Modu); an average one stays a chief among chiefs.
- [ ] **The oath was to the man.** When a headcount realm's holder dies, every vassal checks the
  [leaving rule](../diplomacy/vassals.md#leaving-lords-revolts-and-breakaways-core) at once, with no war-pressure bar:
  it leaves unless the heir's own host beats its own by `LEAVE_RATIO`. Then the core's succession among the sons or by
  tanistry splits what stays. A strong heir keeps much of it (Ögedei); a weak one loses it at once (Attila's realm was
  gone within ~15 years of 453; the Mongol empire was four within two generations).
- [ ] **The theory, named:** Fletcher's "bloody tanistry"; Weber's charismatic authority; Barfield on steppe empires
  built by a unifier and rarely outliving his line for long.
- [ ] Not chosen: a unifier roll or event (a cause the world can't trace), or a conviction spike (a second meter for what
  the treaty rules already do).
- [ ] **Off:** nomad realms yield and inherit like everyone else: slower to rise, slower to fall.

## Questions to settle

- ~~How many riders make each rank, and does it scale with the culture's decimal techs?~~ (decided 2026-11-26: [rank by riders led](#rank-by-riders-led-decided-2026-11-26)).
- ~~How a footprint of pastures is kept: seasonal pairs of baronies, or a range around the herds?~~ (decided 2026-11-26: [pastures](#pastures-the-cores-footprint-on-a-shorter-clock-decided-2026-11-26)).
- ~~What triggers a whole people to move, and how far it goes before it stops or settles.~~ (decided 2026-11-26: [the Pasture demand](#whole-peoples-on-the-move-the-pasture-demand-decided-2026-11-26)).
- ~~How the unifier roll works without actors (a holder trait, a conviction spike, a run of victories?).~~ (decided 2026-11-26: [no roll, two rules](#the-unifier-and-the-split-no-roll-two-rules-decided-2026-11-26)).
- ~~When a nomad realm raids, extorts tribute or conquers~~ (decided 2026-11-26: the core already chooses, and one core
  term finishes it). With no siege edge herders mostly [raid](../war/raids.md#raid-or-conquer-one-score-per-target-core);
  loot pressure makes the demand tribute, and raids make yielding cheaper than fighting; conquest comes when the settled
  neighbour's walls or armies fail; and conquering a paying tributary gives up its tribute. Next to [raids](../war/raids.md) and
  [causes](../war/causes.md).
- ~~Desert camel nomads: the same module with other numbers, or rules of their own (oases, caravan routes)?~~
  (decided 2026-11-26: the same module, no desert rules). Camel riders count as riders and the Pasture demand works on
  desert grazing. Oases are already clustered baronies ([population](../realms/population.md#settlement-pattern-feature-populationsettlement_pattern-default-on)),
  caravan routes are trade's routes, hubs and tolls ([trade](../economy/trade.md)), protection money (*khuwa*) is tribute
  and tolls, and camels are in [livestock](../economy/livestock.md). A desert carries few riders, so most tribes rank as
  barons and counts; the rare big unifier (the early Caliphate, the Almoravids) comes from faith's conviction and the
  unifier rules, Ibn Khaldun's case. Not chosen: oasis and caravan rules of their own (they would repeat population's
  clustering and trade's routes).
