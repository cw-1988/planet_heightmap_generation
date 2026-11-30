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
| Few founders that branch | **Built 2026-11-30:** `PEOPLE_GAP_DAYS` 100, about Earth's hearth count (below) | A run to check the count (seed 2's world: 19–20 founders) |
| The peopling pass | **Built 2026-11-30:** only the cradle's ice-age landmass is seeded (below) | What the continents it misses get ([open](#open-the-continents-the-pass-misses)) |
| Where it lives | **Decided 2026-11-30:** a core part with its own doc and knob block, not a module (below) | The pack row (the pack's cadences have no "once" yet) |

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
    cradle     = the first seed; only candidates on the cradle's ice-age landmass stay (the peopling pass, below)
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
    candidates   = only those on the cradle's landmass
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
- [x] **One cradle, rolled.** The first seed is the cradle, and its landmass is the peopled world. In Africa on Earth;
  on a rolled world anywhere, weighted by the land's potential, so most often on the biggest, richest landmass.
- [x] **The floor on landmass size is gone.** It was a stand-in for this: a size rule that gave Madagascar and New
  Zealand founders they never had. The pass leaves them empty for the right reason.
- [x] **In km and metres**, so the same at every grid size; keyed by the seed like the scatter.
- [ ] Cost: one cradle on a world whose continents lie farther apart than a hop leaves them empty
  ([open](#open-the-continents-the-pass-misses)).

### Open: the continents the pass misses

Seen on seed 2's world (2026-11-30, a count, not a history run): even with the shelves and 100 km hops it is four
continents of ~17,000, ~16,000, ~11,000 and ~6,000 baronies, plus ~26 islands. The cradle's one is peopled (19–20
founders); the other two-thirds or so of the land start empty, and with no seafaring in Phase 1 they stay empty for
the whole run. On Earth that would be true too (a continent across 1,000 km of ocean waited for the Polynesians or
Columbus), but it makes a thin political map. Waiting on the owner's call.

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
| `PEOPLE_GAP_DAYS` | 100 days of travel (~2,500 km by land at 25 km a day) | 40–150 days: from Earth's hearth count and how long the first act lasts | ~12–20 founders on an Earth-sized world, about Earth's ~7–10 hearths plus the isolated landmasses; the fronts meet after ~1,200 years. ~40 gives ~60–80 unrelated peoples (the old value); ~150 leaves most continents to one founder |
| `START_PEOPLE` | 500, as ~5 villages of ~100 | 150–1,500: one Dunbar-sized village up to a few dialect tribes | The classic size of a dialect tribe (Birdsell), about the smallest group that stays viable over centuries; it matches "a handful of villages". After a few centuries of growth it barely matters |
| `PEOPLING_SEA_DROP` | 120 m | 60–130 m: from a milder glacial to the Last Glacial Maximum's low stand | Opens the shelves: Earth's land bridges (Beringia, Sunda, Sahul, Doggerland) |
| `PEOPLING_HOP_KM` | 100 km | 60–150 km: from the raft's 60 km leg to the longest Palaeolithic crossings argued for | Sahul's ~90 km gap is crossed; Madagascar's ~400 km and remote Oceania aren't |

These are starting points for the [tuner](../engine/scorecard.md#the-tuner-core), which moves each inside its range.

## Needs clarifying

- The founder count needs one run on Earth to check the ~12–20 estimate (measure only when asked).
- What the continents the pass misses get ([open](#open-the-continents-the-pass-misses)).
