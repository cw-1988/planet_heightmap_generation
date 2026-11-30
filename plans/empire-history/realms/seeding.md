# Seeding: the founding peoples at month 0

Part of the [empire history design](../README.md). Status: **decided 2026-11-28; its own core part, fewer founders and
the peopling pass decided and built 2026-11-30; numbers to tune.** Moved out of [population](population.md) the same day.

> **Core, always on:** there is no history without people, so seeding has no switch. It fills one **slot**, how peoples
> appear ([modules](../modules.md#what-every-module-declares)), and the [foragers module](population.md#people-by-way-of-life-foragers-farmers-herders)
> is the one thing that can replace it. **Runs once**, at month 0, before the first tick. **Code:**
> `v2/js/history/seed-peoples.js`; its knobs are a block of its own in `pack.tsv`.

## Where it stands

| Piece | Status | Missing |
|---|---|---|
| One seeding, everyone equal | **Decided 2026-11-28** (below) | — |
| Few founders that branch | **Built 2026-11-30:** `PEOPLE_GAP_KM` 4,000 km as the crow flies, about Earth's hearth count (below) | — (counted on four worlds: 11–14 founders, 2–5 a continent) |
| The peopling pass | **Built 2026-11-30:** only land ice-age foragers reached is seeded: the cradle's landmass and every continent-sized one, each from a cradle of its own (below) | — |
| Where it lives | **Decided 2026-11-30:** a core part with its own doc and knob block, not a module (below) | The pack row (the pack's cadences have no "once" yet) |

## One seeding at the start (core)

**Decided 2026-11-28.** The core needs no wild plants, animals or foragers: a people is a number of people with a
founder's flavour, and its food is the Food tab's potential. Every people is **seeded at once, at the start, all
equal**, so no one gets a head start from the dice: the land and the neighbours make the winners. This replaces the
forager counts and the hearth roll in the core; both live on in the foragers module.

```
at month 0, once:
    candidates = baronies whose land can feed START_PEOPLE with the first techniques
    scatter    = each next seed a random candidate, weighted by its potential, at least PEOPLE_GAP_KM as the
                 crow flies from every seed already placed, until no candidate is left    // a minimum-distance
                                                                               // scatter, like the barony seeds
    reached    = only candidates on the cradle's ice-age landmass, or on one of PEOPLING_CRADLE_KM2 or more, stay
                 (the peopling pass, below)
    each seed  = one barony switched on: START_PEOPLE people in a handful of villages, a founder's flavour,
                 an independent village polity, a culture of its own
    every seed farms from the start, at the first farming techniques' potential × FIELD_SHARE (herds where the Food tab
                 says pasture)

after month 0: no new seeds; the empty baronies between fill by growth and migration (the farming front)
```

- [ ] **Everyone equal at the start.** Same size, same techs, same month. What differs is the land (a rich river
  valley grows faster than a dry hill) and the neighbours (a people boxed in grows slower than one with open land).
- [ ] **No separate hearths in the core.** Every seed farms, so every seed is in effect a hearth. Staggered hearths and
  head starts belong to the foragers module.
- [ ] **The flavour comes from the land.** A people's flavour is picked by the seed among those its biome allows
  (steppe, desert, river, forest, coast); it keeps it unless the culture module is on.
- [ ] **Keyed by the seed**, so the scatter is the same every time a world is rebuilt.
- [ ] **`START_PEOPLE` ≥ `SETTLE_PEOPLE`**, a rule rather than a number, so a seed's barony is switched on from month 0.
- [ ] **With the foragers module on**, its counts and hearth roll replace this seeding; the rest of the core reads the
  same baronies switching on either way.
- [ ] The cost: the first act looks even, every people growing at once, until the land sorts them.

## Few founders that branch

**Decided 2026-11-30.** A continent's peoples should mostly descend from a few founders. On Earth farming began in
~7–10 hearths, and the big language families spread out from them with the farmers (the farming/language dispersal
hypothesis, Bellwood and Renfrew; debated in its details, not in the broad pattern): Bantu from the Nigeria–Cameroon
borderlands from ~3000 BCE, now ~500 languages; Austronesian from Taiwan to Madagascar and Easter Island; Indo-European,
Sino-Tibetan and Afroasiatic each from one homeland. The older forager diversity mostly vanished in their path (in
Europe only Basque is left) and lasted only in refuges: mountains (the Caucasus), rugged islands (New Guinea), deserts.

The core seeds every founder as a farmer, so every founder is a hearth. At ~40 travel days apart that made ~60–80
unrelated founders, several times Earth's hearth count (Europe alone 6–8, where Earth had essentially one farmer
lineage, from Anatolia). The map filled with unrelated peoples before any could branch.

- [x] **Fewer founders, about Earth's hearth count.** `PEOPLE_GAP_KM` 4,000 km as the crow flies: 11–14 founders on
  a world of four continents, two to five each (counted on four worlds;
  [the gap is a distance](#the-gap-is-a-distance-not-a-travel-time-decided-2026-11-30)).
- [ ] **The variety comes from branching.** With the culture module on, a founder's people drift and split into
  daughters after ~1,000–2,000 years cut off from each other (`SPLIT_DIST`, [cultures](../cultures/README.md#ethnogenesis-when-a-version-becomes-a-people)),
  and the [kin patterns](../cultures/README.md#kin-patterns) make daughters look related. By 3300 BCE each founder is a
  family of a few peoples, and by 1000 CE a few dozen, as Latin became the Romance languages and Proto-Bantu became
  Bantu. Families stay recognisable for ~6,000–10,000 years, so they still read as families at the end of the run.
- [ ] **The fronts meet late enough.** At `FRONT_KM_PER_YEAR` ~1, neighbouring founders ~4,000 km apart meet after
  ~2,000 years; farming took ~3,000 years to cross Europe from the Aegean to Britain.
- [ ] Cost: with the culture module off there are no splits, so the world keeps ~11–14 peoples for the whole run
  (realms still rise and fall within them).
- [ ] Cost: in the core the land between founders is empty, not forager country, so the first act shows a few peoples
  spreading into empty land. The foragers module fills it.

## The peopling pass: who reached which land

**Decided and built 2026-11-30**, replacing a floor on landmass size decided the same morning. Before month 0 the
foragers of the Upper Palaeolithic spread from one cradle over the world as it was in the last ice age (the Last
Glacial Maximum, ~26,000–19,000 years ago). It runs instantly and isn't played: all it leaves is which land is peopled
at the start. Only that land is seeded; the rest waits for boats.

```
before month 0, once (in the barony cut, baronies.js iceAgeLands):
    ice-age land = today's land and lakes, and the sea floor above −PEOPLING_SEA_DROP      // the shelves: land bridges
    a landmass   = ice-age land that touches, joined to another across open water (or ice) of PEOPLING_HOP_KM or less
    each barony  = the number of its landmass
at month 0 (seed-peoples.js):
    cradle       = the first seed (the scatter's first roll, weighted by potential)
    candidates   = only those on the cradle's landmass, or on a landmass of PEOPLING_CRADLE_KM2 or more of baronies' land
                   (each reached from a cradle of its own)
```

- [x] **The sea ~120 m lower.** With it Earth's land bridges open: Beringia (Asia to the Americas), Sunda (the Malay
  peninsula, Sumatra, Java, Borneo), Sahul (Australia with New Guinea and Tasmania), Doggerland (Britain to Europe).
  Evolution's finish already uses the same low sea for its raised shorelines
  ([raised shorelines](../../../docs/raised-shorelines.md)). The history reads the finished world's heights in metres,
  so the drop is the real one.
- [x] **Hops of up to ~100 km.** Sahul was reached ~50,000–65,000 years ago across Wallacea, whose widest gap at low sea
  was ~90 km; nothing much wider was crossed before the Neolithic. With it Earth's peopled land at 10,000 BCE comes out
  right: Afro-Eurasia, the Americas, Australia and New Guinea, Japan, Britain; not Madagascar (~400 km), New Zealand,
  Iceland, Hawaii or remote Oceania, all reached between ~1000 BCE and 1300 CE.
- [x] **One cradle, rolled.** The first seed is the cradle, and its landmass is the peopled world (with the continents below). In Africa on Earth;
  on a rolled world anywhere, weighted by the land's potential, so most often on the biggest, richest landmass.
- [x] **The floor on landmass size is gone.** It was a stand-in for this: a size rule that gave Madagascar and New
  Zealand founders they never had. The pass leaves them empty for the right reason.
- [x] **In km and metres**, so the same at every grid size; keyed by the seed like the scatter.
- [x] **A cradle for each continent the pass misses** (decided by the owner 2026-11-30). A rolled world's continents
  can lie farther apart than any hop: seed 2's world is four continents even at the ice-age coasts (31, 25, 23 and
  15 million km² of baronies' land), plus ~26 islands. With one cradle, two-thirds of its land started empty and, with
  no seafaring in Phase 1, stayed so for the whole run: true to the rule (a continent across 1,000 km of ocean waited
  for the Polynesians or Columbus), but a thin political map. So an ice-age landmass of `PEOPLING_CRADLE_KM2` (1 million
  km²) or more of baronies' land is peopled anyway, as if reached in a crossing no one recorded. Smaller ones still
  wait: Madagascar (~590,000 km²), New Zealand, Iceland, Hawaii. On Earth it changes nothing, since every continent is
  joined to Africa at the ice-age coasts.
- [ ] Cost: on a far continent the "cause" is an unrecorded crossing, not a traced one.

### The gap is a distance, not a travel time (decided 2026-11-30)

The first gap, 100 travel days, gave ~3× the estimate: ~65 founders on seed 2's world (history seeds 0–3: 64–67, 10–20
a continent). On the travel graph a day of land travel covers ~15 km on average (median 20 km, a tenth of the edges
under 8 km), not the 25 km the estimate took, slowed by grades, rough ground and river crossings. A gap in km along the
graph did no better: even at 6,500 km a continent kept 5–10 founders, since paths wind and every long arm or peninsula
is far from the rest by the graph. So the gap is now `PEOPLE_GAP_KM`, **as the crow flies** between seats: Earth's
hearths sit a few thousand km apart on the map (the Yellow River ~6,500 km from the Fertile Crescent, Mesoamerica
~4,000 km from the Andes, the Sahel ~2,500 km from Ethiopia), whatever lay between them. The ice-age landmasses already
keep the seas between founders; within a landmass the straight distance is the one that matters.

Counted on four worlds (seeds 2, 5, 11 and 23 at 160,000 cells, each four continents of 15–33 million km² of baronies'
land; history seeds 0–2), 2026-11-30, a count, not a history run:

| `PEOPLE_GAP_KM` | Founders a world | A continent |
|---|---|---|
| 3,000 | 16–23 | 3–7 |
| **4,000** | **11–14** | **2–5** |
| 5,000 | 6–11 | 1–4 |

At 4,000 km the ~94–98 million km² of seeded land holds 11–14 founders, about Earth's ~7–10 hearths on ~135 million
km² of ice-age land plus the cradles' share.

## Where it lives: a core part, not a module

**Decided 2026-11-30.** A module must read well off ([the test](../modules.md#module-or-feature-the-test)); a world
with no seeding has no people, so seeding is not a module. It is a core part with its own doc (this file), its own
knob block and its own code file, filling the slot the foragers module can take over. In `pack.tsv` the core's parts
are already `module` rows marked "core:", so it gets one: `module seeding once core: the founding peoples at month 0`.

## Not chosen

- **Seeding over time** (2026-11-28): early seeds and the first hearth got centuries of head start from the dice alone.
- **The forager counts and the hearth roll in the core** (2026-11-28): they need wild ranges, which belong to the life
  module, and no layer computes them yet.
- **Many founders** (~40 days apart, 2026-11-28 to 2026-11-30): see [above](#few-founders-that-branch).
- **A guaranteed founder on every landmass the first rafts could reach** (2026-11-30): with today's coasts the rafts
  can't reach the Americas or Australia, which ice-age foragers walked or hopped to over land bridges. Reach needs the
  ice-age sea level: the peopling pass.
- **A floor on landmass size** (feature `seeding.landmass_floor`, `LANDMASS_MIN_DAYS` ~25 days; decided and dropped
  2026-11-30, never built): a landmass narrower than the floor got no founder. A size rule standing in for reach, it
  seeded Madagascar and New Zealand, which Earth peopled only ~500 CE and ~1250 CE.
- **Seeding earlier, with pre-humans or early *Homo sapiens*** (2026-11-30). *Homo sapiens* is ~300,000 years old,
  symbolic culture ~100,000–75,000, and the first settled foragers (the Natufians) ~15,000–11,500 years ago. For almost
  all of that time people lived as small forager bands, a few million at most by 10,000 BCE, leaving nothing a
  political map can use: no states, borders or dynasties. Earth went from the first farming to the first states in
  ~6,000 years and to castles in ~4,000 more, so 10,000 BCE is enough: it is the span real history used. Over human
  time the plates barely move (a few cm a year, ~10–30 km in 300,000 years); the ice-age sea level matters far more.
  The deep past's only legacy worth having is the picture of 10,000 BCE (which land is peopled, where foragers are
  dense), and month 0 stands for it. A start that far back would also bring back head starts from the dice.
- **The peopling pass in the foragers module** (2026-11-30): what it leaves is forager country, but it decides where
  the core seeds, so it is core. The foragers module can later fill the peopled land with bands.

## Data

| Knob | First value | Range | Why |
|---|---|---|---|
| `PEOPLE_GAP_KM` | 4,000 km as the crow flies, seat to seat | 2,500–6,000 km: Earth's hearths, from the Sahel–Ethiopia ~2,500 km to the Fertile Crescent–Yellow River ~6,500 km | 11–14 founders on a world of four continents, two to five each, about Earth's ~7–10 hearths; the fronts meet after ~2,000 years. 3,000 gives 16–23; 5,000 gives 6–11, some continents one founder |
| `START_PEOPLE` | 500, as ~5 villages of ~100 | 150–1,500: one Dunbar-sized village up to a few dialect tribes | The classic size of a dialect tribe (Birdsell), about the smallest group that stays viable over centuries; it matches "a handful of villages". After a few centuries of growth it barely matters |
| `PEOPLING_SEA_DROP` | 120 m | 60–130 m: from a milder glacial to the Last Glacial Maximum's low stand | Opens the shelves: Earth's land bridges (Beringia, Sunda, Sahul, Doggerland) |
| `PEOPLING_HOP_KM` | 100 km | 60–150 km: from the raft's 60 km leg to the longest Palaeolithic crossings argued for | Sahul's ~90 km gap is crossed; Madagascar's ~400 km and remote Oceania aren't |
| `PEOPLING_CRADLE_KM2` | 1,000,000 km² of baronies' land | 500,000–3,000,000 km² | Continents the pass misses get a cradle of their own; Madagascar (~590,000 km²) and smaller still wait |

These are starting points for the [tuner](../engine/scorecard.md#the-tuner-core), which moves each inside its range.

## Needs clarifying

