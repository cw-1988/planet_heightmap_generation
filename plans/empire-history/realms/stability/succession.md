# Stability: succession, and ways to fail

Part of [stability](README.md).

### Succession

**Holders with traits, no actors.** Every title, from barony up, has a **holder**: a ruler with a few traits. Holders
are abstract: no relationships, opinions, marriages, plots, courtiers or memory of each other. Actors may come later;
for now the line is:

| In | Out (for now) |
|---|---|
| A holder per title, barony up | Named courtiers, families as trees |
| Age, dynasty, reign start | Opinions of each other, friendships, rivalries |
| Born, temperament and earned [traits](#traits-decided-2026-11-26) | Marriages and alliances by marriage |
| Traits **weight rolls that already exist** | Traits that add new decisions or new mechanics, or need other people (lustful, paranoid) |
| Succession as a yearly chance, shaped by law and traits | Plots, assassinations as a choice, intrigue |

Each holder keeps:

| Field | Why |
|---|---|
| Dynasty (an id and a generated name) | Tradition grows and conviction fades with the dynasty's age |
| Age | Death chance; a child holder means a regency |
| Reign start | For the timeline |
| Traits | Below |

The title's succession law comes from culture, structure and techs. A few bytes per barony, so even thousands of
baronies cost nothing next to the per-barony work that runs anyway.

### The simplified first slice (built 2026-11-28)

`v2/js/history/modules/succession.js` is a stripped-down stand-in for this module, marked so in its code. Every
realm has a ruler with an age and a dynasty (no traits). Each year the ruler dies with a Gompertz chance by age,
`DEATH_AT_20` × 2^((age − 20) / `DEATH_DOUBLING`) (pre-modern life tables: about 1% a year at 20, doubling every
7–12 years), and a new ruler of `HEIR_AGE` ± 10 follows. One law for everyone, the tribal one: the land is shared
among the heirs (partible inheritance, Anderson's chiefly cycling). One heir, then each further heir with `HEIR_MORE`,
up to `HEIRS_MAX`. The eldest keeps the realm and its seat; each younger heir is seated at the barony farthest from the
seats so far and takes the baronies nearest it over the realm's land, a new realm of the same dynasty, kin to the
eldest for `KIN_YEARS` and under the same liege; each vassal goes to the heir seated nearest it.

Still to come from the design above: the laws (eldest takes all, seniority, tanistry, elective) from culture,
structure and techs; traits; child rulers and regencies; claimants and succession wars; a line dying out; rulers
killed in battle; titles above the realm.

### Traits (decided 2026-11-26)

Traits are cheap: each is one weight on a roll the realm already makes, so the list can be rich. Every holder carries
three kinds, all from `traits.tsv` in the pack (numbers are the pack's). None adds a decision or a mechanic of its own.

- [ ] **Born traits** run in the dynasty and are fixed for life. An heir matches the last holder's born traits much more
  often than his temperament (`BORN_MATCH` against `TEMPER_MATCH`), so a dynasty can have a sickly streak or die out:
  the Capetians had sons for three centuries, then none.

  | Trait | Weights |
  |---|---|
  | Hale / Sickly | The yearly death chance |
  | Many heirs / Few heirs | Claimants under split, seniority and tanistry; the line failing under eldest son |
  | *Mad* (rare, about 1 in 50) | Every bad roll likelier, the lords' meter down; a regency rules, as for a child (Charles VI of France, Juana of Castile) |
  | *Gifted* (rare, about 1 in 50) | Sharpens the holder's other traits |

- [ ] **Temperament** is rolled at succession: one to three marks, each from a different pair, and most pairs left
  neutral (`TEMPER_MARKS`), so a mark means something when it shows. The odds lean towards the last holder's (a dynasty's
  character) and towards the culture's and faith's leans: a warrior culture rolls *Martial* a little more often, a strict
  faith *Pious*. Hard times lean too: *Cruel* is a little likelier after a crushed revolt.

  | Trait | Weights |
  |---|---|
  | Capable / Inept | Corruption, tax gathered, admin reach; an inept heir draws more claimants |
  | Martial / Peaceful | War odds, how often the realm goes to war, levies |
  | Pious / Worldly | Conviction; the clergy's support and tithe; conversion and clergy-land confiscation rolls |
  | Zealous / Tolerant | How other faiths are treated: conversion speed, persecution, the minority faith's meter. Not Pious: Akbar was pious and tolerant, Aurangzeb pious and zealous, and one empire went two ways. Needs the religion module |
  | Just / Cruel | The people's meter; conviction; how hard revolts are put down and what that costs |
  | Honest / Deceitful | The chance of breaking a [treaty](../../diplomacy/treaties.md#punishing-a-break-core) (and so distrust), and how fast allies trust again (Louis XI, "the Universal Spider", against Saint Louis) |
  | Ambitious / Content | For lords: how fast a deep meter becomes a revolt or a lord adopting a drifted faith |
  | Lavish / Thrifty | Spoils for the lords (their meter up) against taxes (the people's down) |
  | Learned / Unlettered | The monthly tech roll in Scholarship's fields (al-Ma'mun's House of Wisdom, Alfred, Frederick II) |

- [ ] **Earned traits** come from what the realm did in the reign, not from a roll at its start.

  | Trait | Earned by | Weights |
  |---|---|---|
  | *Conqueror* | Large gains in a war | Lords' meter up, war odds up |
  | *Usurper* | Taking the title by a fought succession or a revolt | More claimants at his death; conviction starts low |
  | *Defeated* | A lost war, land ceded | Lords' meter down; ambitious lords revolt faster |
  | *Survivor* | Living through a plague or a lost battle | A chance to flip one temperament mark (`SURVIVOR_FLIP`) |

- [ ] **Age drift.** A small yearly chance (`DRIFT_YEARLY`) moves temperament with age: young holders lean *Martial*
  and *Ambitious*, old ones *Content* and *Pious*. A tendency, not a script; Charles V abdicating to a monastery is the
  textbook case.
- [ ] **They combine by multiplying.** Every trait on a roll multiplies into it, so combinations come out without a
  table: a *Martial*, *Inept* holder fights often and loses often; a *Lavish*, *Cruel* one taxes hard and pays the lords
  well.
- [ ] **The epithet.** The timeline names a holder by his strongest earned trait, or else his strongest temperament
  mark: "the Conqueror", "the Mad", "the Learned". Chroniclers named rulers by one striking quality (Louis the Pious,
  Pedro the Cruel, Charles the Bold), so this reads like a chronicle and costs nothing.
- [ ] A child holder has no temperament until he comes of age: the regent rules, the lords' meters fall. His born traits
  are there from birth.

Not chosen: traits about other people (lustful, paranoid, jealous), which need actors to act on; inbreeding as a
born-trait risk, which needs marriages.

**Off** (traits module off): every holder is average; succession still rolls from law, age and the realm's state.

**Succession is semi-random.** Each year a holder may die: a chance from age, raised by war, plague and *Sickly*. When
it happens, the law and traits roll the outcome: how many claimants (more with *Many heirs*, an *Inept* or child heir, a
lavish court that left lords expecting spoils), whether the realm splits, and whether a fight follows. A lost succession
war or a usurpation starts a new dynasty. A claimant is a banner with a strength; it's a holder only if it wins.

Earth benchmarks: reigns of roughly two decades in many dynasties; about a fifth of European monarchs (600–1800) died
violently (Manuel Eisner, *Killing Kings*, 2011).

| Law | How it works | Risk | Earth |
|---|---|---|---|
| Split among sons | Every son gets a share | The realm divides along its vassal blocks ([how](../../diplomacy/vassals.md#a-split-succession-splits-along-the-tree-core)), brothers fight to rejoin it | Franks (Verdun, 843), the steppe |
| Eldest son | One heir, known in advance | Child rulers and regencies; distant claimants when the line ends | Capetian France (987–1328, then the Hundred Years' War) |
| Seniority | The dynasty's oldest man | Uncles against nephews | Kievan Rus' "ladder", Ottomans from 1617 |
| Tanistry | The fittest kinsman, by choice or force | A fight at every death (Fletcher's "bloody tanistry" on the steppe) | Gaelic Ireland and Scotland, the early Ottomans |
| Election | Electors choose from candidates | Weak rulers, lords buy privileges with their votes | The Holy Roman Empire (Golden Bull, 1356), Poland from 1573, the papacy, Venice |
| Acclamation | Whoever the army or court accepts | Coups: the guard decides | Rome, Byzantium |
| Sister's son | The heir comes through the mother's line | The queen mother's faction becomes a power | The Akan, parts of Kerala |
| Designation | The ruler names an heir, even an adopted one | A disappointed son or a favourite's faction | Rome's adoptive emperors (96–180), Chinese emperors |
| Youngest son | The youngest keeps the home land, older sons go out to conquer | Older brothers turn on the hearth | Mongol hearth custom |

Polygamy multiplies sons and so raises the risk under every law but election (Jack Goody on households). A disputed
succession creates **claimants**, the strongest banner there is; a claimant is a banner with a strength, not a person.

**Generated names, for the timeline only.** The history can name its rulers and date their reigns ("the third of the
Varesh dynasty") from these events, as decoration that doesn't drive anything. Cheap, and it makes the timeline read
like a chronicle.

## Exclusive and syncretic: different ways to fail

The exclusivity axis of the ruler's faith changes how faith feeds the meters. History doesn't favour one: each fails in
its own way.

**Exclusive faiths** lift the meters strongly where everyone shares them, and are brittle where they don't. Minorities
and schisms hurt; suppression works for a while and leaves resentment. Earth: Byzantium and the Monophysites of Egypt
and Syria (whether it eased the Arab conquest of the 630s is debated), the Sasanians against the Mazdakites, the
Albigensian crusade, the Hussite wars.

**Syncretic or tolerant rule** absorbs conquered peoples cheaply (the Achaemenids, Rome before the Christian emperors,
the Mongols, the Ottoman millets): a small mismatch penalty, a smaller shared-faith lift, and three failure modes:

1. **One faith grows too strong.** It gathers land and tax-free wealth and rivals the crown; the state cracks down or is
   captured (Tang China against the Buddhist monasteries in 845; the Investiture Controversy is the same struggle inside
   one faith). Zeal speeds it: the clergy's growth is the cause leak. In code: a clergy whose land share passes a
   threshold can back claimants, and a ruler can confiscate its land (treasury up, the faithful's meter down, blamed on
   the crown).
2. **The ruler picks a side.** Conversion lifts one group's meter and sinks all others (the Mongol khanates drifting
   apart along their faiths; Aurangzeb, how much is debated).
3. **Sects:** where faiths mix and drift freely, prophets rise more often (the Yellow Turbans, the White Lotus).

```
faith_up   = A × shared_share × (0.5 + 0.5 × exclusivity)                  (points)
faith_down = B × Σ other_shares × distance × (0.2 + 0.8 × exclusivity)     (points)
           + dominance_penalty   (syncretic realms where one organised clergy holds too much land)
```

exclusivity from 0 (syncretic) to 1 (exclusive); A, B and the shares' weights are placeholders for the pack.
