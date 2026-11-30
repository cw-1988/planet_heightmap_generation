# Seeding: the founding peoples at month 0

Part of the [empire history design](../README.md). Status: **decided 2026-11-28; its own core part and fewer founders
decided 2026-11-30; numbers to tune.** Moved out of [population](population.md) the same day.

> **Core, always on:** there is no history without people, so seeding has no switch. It fills one **slot**, how peoples
> appear ([modules](../modules.md#what-every-module-declares)), and the [foragers module](population.md#people-by-way-of-life-foragers-farmers-herders)
> is the one thing that can replace it. **Runs once**, at month 0, before the first tick. **Code:**
> `v2/js/history/seed-peoples.js`; its knobs are a block of its own in `pack.tsv`.

## Where it stands

| Piece | Status | Missing |
|---|---|---|
| One seeding, everyone equal | **Decided 2026-11-28** (below) | — |
| Few founders that branch | **Decided 2026-11-30:** `PEOPLE_GAP_DAYS` ~100, about Earth's hearth count (below) | A run to check the count |
| A floor on landmass size | **Decided 2026-11-30**, feature `seeding.landmass_floor` (below) | `LANDMASS_MIN_DAYS`; not built |
| Where it lives | **Decided 2026-11-30:** a core part with its own doc and knob block, not a module (below) | The pack row |

## One seeding at the start (core)

**Decided 2026-11-28.** The core needs no wild plants, animals or foragers: a people is a number of people with a
founder's flavour, and its food is the Food tab's potential. Every people is **seeded at once, at the start, all
equal**, so no one gets a head start from the dice: the land and the neighbours make the winners. This replaces the
forager counts and the hearth roll in the core; both live on in the foragers module.

```
at month 0, once:
    candidates = baronies whose land can feed START_PEOPLE with the first techniques
    scatter    = each next seed a random candidate, weighted by its potential, at least PEOPLE_GAP_DAYS of travel
                 from every seed already placed, until no candidate is left    // a minimum-distance scatter, like the
                                                                               // barony seeds; travel time keeps seas,
                                                                               // mountains and deserts between them
    floor      = (seeding.landmass_floor) skip candidates on a landmass narrower than LANDMASS_MIN_DAYS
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

- [ ] **Fewer founders, about Earth's hearth count.** `PEOPLE_GAP_DAYS` ~100 travel days (~2,500 km by land), roughly
  12–20 founders on an Earth-sized world (scaled from the old estimate, not measured): one to three per continent, plus
  the isolated landmasses.
- [ ] **The variety comes from branching.** With the culture module on, a founder's people drift and split into
  daughters after ~1,000–2,000 years cut off from each other (`SPLIT_DIST`, [cultures](../cultures/README.md#ethnogenesis-when-a-version-becomes-a-people)),
  and the [kin patterns](../cultures/README.md#kin-patterns) make daughters look related. By 3300 BCE each founder is a
  family of a few peoples, and by 1000 CE a few dozen, as Latin became the Romance languages and Proto-Bantu became
  Bantu. Families stay recognisable for ~6,000–10,000 years, so they still read as families at the end of the run.
- [ ] **The fronts meet late enough.** At `FRONT_KM_PER_YEAR` ~1, neighbouring founders ~2,500 km apart meet after
  ~1,200 years; farming took ~3,000 years to cross Europe from the Aegean to Britain.
- [ ] Cost: with the culture module off there are no splits, so the world keeps ~12–20 peoples for the whole run
  (realms still rise and fall within them).
- [ ] Cost: in the core the land between founders is empty, not forager country, so the first act shows a few peoples
  spreading into empty land. The foragers module fills it.

## A floor on landmass size (feature `seeding.landmass_floor`, default on)

**Decided 2026-11-30.** The scatter already seeds every landmass the gap doesn't reach: a landmass farther than
`PEOPLE_GAP_DAYS` from every founder (across a sea wider than a raft's 60 km leg, [travel](../world/sea.md#what-a-step-costs-city-sizes-haul-opened-by-tech-core-decided-2026-11-28))
stays a candidate and gets one. So no continent sits empty for millennia waiting for boats, as it shouldn't: Australia
had people 50,000 years before farming. But a small remote island that can feed `START_PEOPLE` gets one too, where on
Earth the small remote islands were the last land people reached (Iceland 870 CE, Hawaii ~1000 CE).

- [ ] **A landmass narrower than `LANDMASS_MIN_DAYS` gets no founder of its own**; it waits for the farming front or for
  boats. A landmass here is a group of land linked by the start's travel (land and raft hops), and its width is the
  longest travel time between two of its baronies, in days, so it is scale invariant.
- [ ] Earth at ~25 days (~600 km): Iceland and Hawaii start empty; Madagascar and New Zealand get a founder, which
  Earth didn't give them until ~500 CE and ~1250 CE. Leaving those empty would need the ice-age coasts and a peopling
  pass (below), so the floor stays a size rule.
- [ ] **Off:** every landmass that can feed `START_PEOPLE` and lies beyond the gap gets a founder, however small.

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
  ice-age sea level, so the floor is by size instead.
- **Seeding earlier, with pre-humans or early *Homo sapiens*** (2026-11-30). *Homo sapiens* is ~300,000 years old,
  symbolic culture ~100,000–75,000, and the first settled foragers (the Natufians) ~15,000–11,500 years ago. For almost
  all of that time people lived as small forager bands, a few million at most by 10,000 BCE, leaving nothing a
  political map can use: no states, borders or dynasties. Earth went from the first farming to the first states in
  ~6,000 years and to castles in ~4,000 more, so 10,000 BCE is enough: it is the span real history used. Over human
  time the plates barely move (a few cm a year, ~10–30 km in 300,000 years); the ice-age sea level matters far more.
  The deep past's only legacy worth having is the picture of 10,000 BCE (which land is peopled, where foragers are
  dense), and month 0 stands for it. A start that far back would also bring back head starts from the dice.
- **Later, maybe: a peopling pass.** Before month 0, run instantly and not played: people spread from a cradle over
  the ice-age coasts' land bridges, deciding which land is peopled at the start. It belongs with the foragers module,
  since what it leaves is forager country.

## Data

| Knob | First value | Range | Why |
|---|---|---|---|
| `PEOPLE_GAP_DAYS` | ~100 days of travel (~2,500 km by land at 25 km a day) | 40–150 days: from Earth's hearth count and how long the first act lasts | ~12–20 founders on an Earth-sized world, about Earth's ~7–10 hearths plus the isolated landmasses; the fronts meet after ~1,200 years. ~40 gives ~60–80 unrelated peoples (the old value); ~150 leaves most continents to one founder |
| `START_PEOPLE` | 500, as ~5 villages of ~100 | 150–1,500: one Dunbar-sized village up to a few dialect tribes | The classic size of a dialect tribe (Birdsell), about the smallest group that stays viable over centuries; it matches "a handful of villages". After a few centuries of growth it barely matters |
| `LANDMASS_MIN_DAYS` | ~25 days across (~600 km) | 10–60 days | Small remote islands start empty, as on Earth; anything continent-sized gets a founder |

These are starting points for the [tuner](../engine/scorecard.md#the-tuner-core), which moves each inside its range.

## Needs clarifying

- The founder count needs one run on Earth to check the ~12–20 estimate (measure only when asked).
- How the landmass width is measured cheaply (two sweeps of the start's travel graph per landmass is enough).
