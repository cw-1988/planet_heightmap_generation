# Cultures: peoples that drift, split and assimilate

Part of the [empire history design](../README.md). Status: **proposed, 2026-11-25.** Goes into `pack.tsv` (the culture
axes and drift rates); the flavours stay in [titles](titles.md) and [ways of life](ways-of-life.md).

> **Module:** culture. **Uses if present:** trade (contact), religion (a sacred language), tech (writing).
> **Absent:** each realm keeps its founder's flavour; no drift, no culture mismatch or banner, tech spread ignores
> language. See [modules](../modules.md).

Not one culture per empire: an empire can rule many peoples, and one people can live under many realms (the Greeks
under the Romans, the Germans across the Holy Roman Empire's patchwork). A culture is a layer of its own, like faiths.

## Two things called culture

| | Flavour | The culture itself |
|---|---|---|
| What it is | A real-world style: English, Mali, Hawaiian | A generated people with a generated name |
| What it sets | Title ladder, name style, default structure | Mismatch, banners, tech spread, inheritance |
| Simulated? | No: presentation | Yes: a version per barony that drifts |
| Where it lives | [titles](titles.md), [ways of life](ways-of-life.md) | This file |

**The flavour rides on the culture.** Each culture carries one flavour, picked when it's born (the way of life narrows
the flavours, the seed picks one). When a culture splits, both halves inherit it, with a small chance that the new one
takes a neighbour's flavour instead (most often the flavour of the realm ruling it). So a far branch of a people can
end up with its own titles over the centuries, and real flavours never appear on the map, only their styles.

**Each culture has its own sounds (decided 2026-11-26).** Born, a culture rolls a sound set (onsets, vowels, endings)
in its flavour's style; when it splits, both halves inherit it with a few sounds drifted. Places keep the names their
first settlers gave them, so a map's names show who came first. See [names](../diplomacy/vassals.md#names-places-keep-their-first-names-decided-2026-11-26).

## One engine, used twice

Cultures run on **the same drift engine as [faiths](../religion/README.md#drift-why-some-faiths-stay-one-and-others-become-many)**:
a version per barony as a point on a few axes, a small random step each tick, pulls towards the versions it touches, a
distance between versions, and a split when neighbours drift too far apart. One piece of code, two settings files. What
differs:

| | Faith | Culture |
|---|---|---|
| Spreads by | Conversion: trade, rulers, missions | People: settlement, migration, slow assimilation |
| Drift speed | Slow where scripture and keepers hold it | Faster, language most of all |
| Slowed by | Fidelity (recitation, scripture, cheap copies) | Writing and a written standard; shared rule |
| Pulled together by | Councils, pilgrims, contact | Contact, trade, shared rule |
| An actor of its own | The clergy | None |
| The ruler switches | By converting (a roll) | By assimilating to the people under him (below) |
| A split is | A schism | Ethnogenesis: a new people |
| Feeds | Mismatch, banners, holy war | Mismatch, banners, tech spread, inheritance |

**Shares per barony** (Agreed, for cultures and faiths alike, since it's the same engine). Each barony keeps up to
`SHARE_SLOTS` cultures (~3) with their share of its people; anything under `SHARE_MIN` (~5%) folds into the largest. A
frontier barony can be half one people and half another, assimilation is the shares shifting, and migrants carry their
share with them. Mismatch and banners are weighted by share. `SHARE_SLOTS = 1` gives one culture per barony with the
same code, so the simple version is a setting, not a second module.

## Culture axes

Few, and each one feeds a sum that already exists. Listed in `pack.tsv` so a pack can add its own.

| Axis | Values | Feeds |
|---|---|---|
| Language | Two unnamed coordinates; only the distance means anything | Mismatch, banners, tech spread |
| Inheritance | −1 split among the heirs … +1 the eldest takes all | The succession law (split inheritance breaks realms up; see [succession](../realms/stability/succession.md#succession)) |
| Way of life | A category, not a number: same or different | Mismatch (a steppe ruler over farmers is far apart), the default structure |
| Settlement | −1 dispersed … +1 nucleated: the culture's baronies' average [pattern](../realms/population.md#settlement-pattern-feature-populationsettlement_pattern-default-on), drifting as they change | Pulls its baronies' pattern a little; settlers carry it to new land (needs the settlement pattern feature) |
| Honour | −1 law (wrongs go to courts, a killing is settled by a fine) … +1 honour (rank comes from victory, a wrong is answered in person) | The culture's glory value for war, how dear yielding is, when feuds are allowed, the lords' meter under a strong crown (see [honour](#honour-decided-2026-11-26)) |

Language has no poles because languages don't sit on a line from one kind to another: it's a random walk in an abstract
space, and two dialects that wandered far apart become two languages. The way of life changes only by event (a tech
unlocks a new one, or conquerors take up the conquered's; see [ways of life](ways-of-life.md#how-the-generator-uses-it)),
never by drift.

### Honour (decided 2026-11-26)

- [ ] **One axis, and it is the glory value** that the war rules read. Rescaled to 0–1 there (`glory = (honour + 1) / 2`):
  volunteers ([army](../war/army.md)), war pressure and the meter hit of yielding ([causes](../war/causes.md)), resolve
  ([costs](../war/costs.md)) and the raid weight ([raids](../war/raids.md)).
- [ ] **Feuds and the crown.** An honour culture's lords feud under a stronger overlord: feuds are allowed below
  `feud_power_threshold × (1 + HONOUR_FEUD × honour)` ([scope](../war/scope.md#small-wars-inside-a-realm-feature-warfeud-default-on)).
  Where the crown is strong enough to stop them anyway, the lords' meter takes `HONOUR_CURB × honour` a year: they
  resent the loss of their right to settle things themselves. A law culture's lords lose nothing.
- [ ] **Where it starts:** from the way of life. Herders and foragers lean towards honour, farmers under a chief or a
  state towards the middle, plus the seed's roll.
- [ ] **What pulls it.** Over generations it drifts towards law under high central power, writing and courts, and towards
  honour on war-torn frontiers and where the centre is weak. Earth: Germanic blood feud giving way to wergild and then
  royal justice; the Highlands and Iceland holding on to feud for centuries; Pashtunwali today. Slow like the other
  axes, in years, so scale invariant.
- [ ] **The theory, named:** Nisbett and Cohen, *Culture of Honor* (1996): honour cultures grow where wealth is easy to
  steal (herds) and the state can't protect it. Debated (the herding link more than the pattern). Background:
  Peristiany, *Honour and Shame* (1965); Harris on Rome's glory ethos (1979).
- [ ] Not chosen: two axes, one for glory and one for feud (they move together on Earth and would double the knobs), or
  glory as a fixed flavour value (a people could never settle down).
- [ ] **Off:** glory is 0 everywhere, feuds use only the central power threshold, the lords' meter has no honour term.

## Where cultures start

- **In the core: seeded peoples.** Every people is seeded at once at the start, all equal, a minimum travel time from each
  other; each starts as its own culture with a flavour its biome allows, and each farms from the start
  ([seeding](../realms/population.md#how-peoples-appear-one-seeding-at-the-start-core), decided 2026-11-28). The rest of this
  list is what the foragers module adds.
- **Foragers first (foragers module).** At the start everyone forages, so the land is seeded with cultures that all live by foraging,
  one per stretch of a set travel time (`forager_range` in the pack, in travel days, so it's scale invariant), drifting
  fast with nothing to hold them. "Forager" is a way of life, not a kind of culture: a culture can later live several
  ways at once, and each barony counts its people per way of life
  ([population](../realms/population.md#people-by-way-of-life-foragers-farmers-herders)). Foragers aren't passive: they
  raid farming frontiers, slow them down, and on rich coasts form chiefdoms of their own.
- **The hearths (foragers module).** A farming [hearth](../tech/neolithic.md#where-farming-begins-the-hearth-roll-foragers-module) is the forager
  culture that tames first; it keeps its culture and takes the flavour its new way of life allows.
- **Farming spreads with people and with ideas.** Where farmers move into forager land, their culture moves with them
  (demic spread: in Neolithic Europe ancient DNA shows the farmers largely replaced the foragers). Where foragers take up
  farming from neighbours, they keep their culture (cultural spread: the Baltic foragers who farmed late). The odds go
  with how many farmers there are against foragers: dense hearths settle, thin edges teach.

## What slows and pulls

**Drift.** Language drifts fastest: two halves of a people cut off from each other speak different languages within a
millennium or two (the Romance languages from Latin; Swadesh's rough rate of about a fifth of core words replaced per
thousand years). Drift is faster with isolation (mountains keep many small languages, as in the Caucasus or New
Guinea) and slower with:

- **Writing and a written standard.** A court or chancery that writes one form pulls every version it rules towards it
  (Classical Chinese held a written standard over spoken varieties that drifted far apart). The culture branch's Chancery standard
  ([Iron Age](../tech/iron-age.md), `culture_drift −`); Translation schools ([castle era](../tech/castle-era.md),
  `language_barrier −`) soften language's cut on tech spread.
- **Shared rule.** One realm pulls its versions together, so cultures tend to split along old borders.
- **A sacred language** (with religion on): a faith with scripture pulls its believers' language towards its own
  (Arabic spreading with the Quran).

**Pull.** Versions that touch pull towards each other, weighted by **people × prestige**, both ways:

- **People:** the majority usually wins. Conquerors few in number become the people they rule.
- **Prestige:** whoever holds the court, the towns and the writing. Prestige can let a minority win: Latin in Gaul,
  Arabic in Egypt, Turkish in Anatolia (elite dominance).

Prestige is derived each tick per culture version where it touches another, not stored:

```
prestige_c = 1 + W_COURT × court_c + W_TOWN × town_c + W_WRITE × writes_c + W_LUX × lux_c
court_c    = share of the baronies there whose holder is of culture c (weighted by title tier)
town_c     = share of c's people there in the jobs group (towns, mines, ports)
writes_c   = 1 if c's court has writing, else 0
lux_c      = the lords' prosperity of c's holders there, against the other version's (production's mood from goods)
pull(a→b)  ∝ people_a × prestige_a
```

- The baseline 1 keeps people alone enough for a majority to win; the terms let a ruling, urban, literate or rich
  minority win instead.
- Migration doesn't read prestige: a rich town already draws people through wages and the meters (population).

**Assimilation inside a barony.** The shares move towards their pull, once a year:

```
w_c      = share_c × prestige_c
share_c += ASSIM × (w_c / Σ_c w_c − share_c)
```

- A big or prestigious group grows; a small, low-status one fades over a few centuries.
- **Between baronies, migration does the work:** people who move carry their share
  ([population](../realms/population.md)), so there is no separate border pull.

## The ruler's culture

The dynasty has a culture too, the court's. At each succession it may shift towards the largest culture of the core
it rules:

```
p_native = NATIVE × (1 − its own culture's share in the core) × distance(court, core) / (prestige_court / prestige_core)
```

So the odds grow with how outnumbered it is and how far it is from them, and fall with its prestige edge. The Normans
became English in about three centuries; the Bulgars became Slavs; the Mongol khans of Persia took up its language and
faith. A conqueror with writing over a people without keeps its culture and pulls them instead.

Assimilating closes the gap that mismatch measures, so it **calms a realm** at the price of the old homeland: the
conquerors' own baronies now find their ruler foreign.

## Ethnogenesis: when a version becomes a people

When two neighbouring versions drift past the split threshold, the far one becomes a new culture with a generated name,
inheriting its parent's flavour (with the small chance of taking a neighbour's). Cultures get family trees, like faiths
and languages on Earth. A split along a realm border is the common case, because shared rule held each side together.

- [ ] **The split test (decided 2026-11-26)** is a weighted distance across the axes, as for faiths: Language 1,
  Inheritance and Settlement 0.5 each, and a step of 1 for a different way of life. So language alone can split a
  people, and the others hasten it (a herder half and a farmer half part sooner).
- [ ] **The threshold is set in time.** `SPLIT_DIST` is the distance two versions cut off from each other reach in
  ~1,000–2,000 years at the base drift rate (Swadesh's rough rate; Latin to the Romance languages). Writing, a standard
  and shared rule slow drift and so delay splits, which is why they fall along old borders. In years, so scale
  invariant.
- [ ] **The theory, named:** Fredrik Barth, *Ethnic Groups and Boundaries* (1969): a people is the boundary it keeps,
  not a list of traits; language is the clearest marker, not the only one. How far language and identity coincide is
  debated (Serbs and Croats share one language; Austrians and Germans one across a border).
- [ ] Not chosen: two axes required (the slow axes would almost never get there, and the far half of an empire would
  never become its own people).

A new culture is a banner waiting to be raised: the far half of an empire that has become its own people is where
[culture banners](../realms/stability/meters.md#banners-can-they-organise) gather.

## What it feeds

| Into | How |
|---|---|
| The people's meter | [Mismatch](../realms/stability/factors.md#mismatch): culture distance from the ruler, weighted lower in tolerant structures (tribute hegemony, land for service), higher in tight ones (appointed, bureaucratic) |
| Revolts | The culture banner, its strength the culture distance |
| Conviction | `threat` while at war with another culture |
| Tech spread | Contact counts more with a shared language: `contact share × (1 − language distance × language_barrier)` |
| Succession | The inheritance axis sets the default law |
| Settlement pattern | The settlement axis pulls a barony's pattern; split inheritance pulls towards hamlets |
| Presentation | The flavour's titles and names |

## Still open

- `forager_range` and the drift rates; whether foragers should drift faster than farmers.
- The prestige weights `W_COURT`, `W_TOWN`, `W_WRITE`, `W_LUX`; `ASSIM`, `NATIVE`, `SHARE_SLOTS` (~3), `SHARE_MIN` (~5%).
- More axes only if they feed an existing sum (~~a candidate: honour and feud versus courts~~ decided 2026-11-26: [honour](#honour-decided-2026-11-26)).
- `HONOUR_FEUD`, `HONOUR_CURB` and honour's drift rates.
