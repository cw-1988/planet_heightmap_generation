# Cultures: peoples that drift, split and assimilate

Part of the [empire history design](../README.md). Status: **proposed, 2026-11-25.** Goes into `pack.tsv` (the culture
axes and drift rates); the flavours stay in [titles](titles.md) and [ways of life](ways-of-life.md).

> **Module:** culture. **Uses if present:** trade (contact), religion (a sacred language), tech (writing).
> **Absent:** each realm keeps its founder's flavour; no drift, no culture mismatch or banner, tech spread ignores
> language, homage reads only size and reach. See [modules](../modules.md).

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
  ([seeding](../realms/seeding.md), decided 2026-11-28). The rest of this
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
  `language_barrier −`) soften language's cut on tech spread. Oral epic and sacred song (Bronze Age), a literary
  canon (Iron Age) and vernacular literature (castle era) slow drift too (2026-12-02).
- **Shared rule.** One realm pulls its versions together, so cultures tend to split along old borders.
- **A sacred language** (with religion on): a faith with scripture pulls its believers' language towards its own
  (Arabic spreading with the Quran).

**Pull.** Versions that touch pull towards each other, weighted by **people × prestige**, both ways:

- **The court's pull** grows with techs (`court_pull`, added 2026-12-02): hostages and court schools (Bronze Age),
  colonies and new cities, mass resettlement and citizenship for subjects (Iron Age).
- **People:** the majority usually wins. Conquerors few in number become the people they rule.
- **Prestige:** whoever holds the court, the towns and the writing. Prestige can let a minority win: Latin in Gaul,
  Arabic in Egypt, Turkish in Anatolia (elite dominance).

Prestige is derived each tick per culture version where it touches another, not stored:

```
prestige_c = 1 + W_COURT × court_c + W_TOWN × town_c + W_WRITE × writes_c + W_LUX × lux_c
court_c    = share of the baronies there whose rulers are of culture c: each ruler up the chain counts
             TIER_W[tier] × Π grip (the same weights as religion's ruler pull; see below)
town_c     = share of c's people there in the jobs group (towns, mines, ports)
writes_c   = 1 if c's court has writing, else 0
lux_c      = the lords' prosperity of c's holders there, against the other version's (production's mood from goods)
pull(a→b)  ∝ people_a × prestige_a
```

- The baseline 1 keeps people alone enough for a majority to win; the terms let a ruling, urban, literate or rich
  minority win instead.
- Migration doesn't read prestige: a rich town already draws people through wages and the meters (population).
- **The court is every ruler above, by grip (decided 2026-11-29).** Not only the barony's own holder: his liege and
  theirs count too, each by `TIER_W[tier] × Π grip` up the chain ([grip](structures.md#grip-how-firmly-a-link-holds-decided-2026-11-29)),
  the weights religion's [ruler pull](../religion/README.md#the-rulers-pull-grip-and-zeal-decided-2026-11-29) uses.
  Culture reads them weakly (`W_COURT` stays small), because no ruler ever made a people change language by decree:
  a shift, once begun, takes about three generations and needs settlers, towns and a reason to use the new tongue
  (Joshua Fishman's three-generation pattern). Latin in Gaul and Arabic in Egypt took centuries; Persian outlasted
  both Arabic and Turkic rule. Faith reads the same weights strongly, because an official faith can change in a
  lifetime. Not chosen: a separate measure for culture.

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

## The first build (decided 2026-11-29)

What the culture module does before the pieces it leans on exist. Each line says what it waits for. Built 2026-11-29
(`modules/culture.js`, the drift engine `drift.js`), with the four choices below the list.

- [x] **One culture per barony for now: `SHARE_SLOTS = 1`.** Shares move by migration, and migration is part of the
  population core but not built yet ([population](../realms/population.md); `spreading.js` only settles empty
  neighbours). With one slot a barony keeps its culture, and new land takes its settlers'. Raised to ~3 when migration
  lands; same code.
- [x] **Prestige is the court term only** until towns, writing and luxuries exist: `W_TOWN`, `W_WRITE` and `W_LUX`
  read 0, so `prestige_c = 1 + W_COURT × court_c`. Each term switches on with what it reads.
- [x] **Pull within a culture, shares across.** Versions of one culture pull each other's axes together (the drift
  engine). Between two cultures only the shares move ([assimilation](#what-slows-and-pulls)); their axes never pull,
  or two peoples side by side would average into one and nothing would ever split. With one slot, nothing moves
  across a culture line but the court's culture ([the ruler's culture](#the-rulers-culture)).
- [x] **The split check, once a decade.** Each culture's anchor is its versions' mean, weighted by people. Baronies
  whose version is farther than `SPLIT_DIST` from it, grouped by adjacency, become a new culture when a group holds
  at least `SPLIT_MIN` people (placeholder: a barony's worth). A decade because drift is slow; in years, so scale
  invariant.
- [x] **The chronicle tells it.** A new kind of entry for each: *a new people* (the split: parent, new name, where)
  and *the court takes up its subjects' culture* (the ruler's switch). Filtered like the others on the card.
- [x] **The vassal bond reads it** from the start: homage is harder across a culture line, and kin reach a little
  farther ([the bond across a culture line](../diplomacy/vassals.md#the-bond-across-a-culture-line-culture-module-decided-2026-11-29)).
- [x] **The court by grip (decided and built 2026-11-29).** The court bonus once counted only when the barony's own
  holder shared its culture. Now it counts every ruler up the chain by `TIER_W × Π grip` ([above](#what-slows-and-pulls)),
  as the share of that weight keeping the barony's culture (`grip.js`, `courtShare`). Until tenure is built every link
  reads as inherited (`TENURE_GRIP`), and until the title ladder every tier weighs 1. `drift.js` also takes the option
  religion needs, a `cut(b, a)` on each neighbour's pull (`GAP_CUT × cultureGap`), which culture doesn't use. Measured:
  a small effect, as it should be ([change log](../CHANGELOG.md)).

- [x] **Built with it (decided 2026-11-29):** only the language axis drifts (the slow axes wait for what pulls
  them); mismatch is the language gap between a barony and its court, one flat weight `W_CULTURE` in the people's
  meter (culture banners come later); peoples were numbered ("people 12") until names came ([names](#names-the-first-build-decided-2026-11-29), built the same day); the ruler's core is the
  realm's own baronies. Knobs, all placeholders with ranges in `pack.tsv`: `DRIFT`, `PULL`, `PULL_BORDER`,
  `SPLIT_DIST`, `SPLIT_MIN`, `W_COURT`, `NATIVE`, `W_CULTURE`, `HOMAGE_FOREIGN`, `KIN_REACH`.

## Seeing cultures: the History card's layers (decided 2026-11-29)

**Swapped 2026-12-02** (owner: "using the patterns for realms, but the main color for people"): **colour is the people,
pattern is the realm.** Each people takes a colour from the ten as the realms did (`pcolours`: kept, the oldest first,
a clash between neighbouring peoples moving the younger); each realm draws its flag's pattern (`flags`, neighbours'
families kept apart) in a darker shade of the colour beneath. The peoples' lines are keyed on the colour, the realms'
lines (the Realm lines set) on the realm, with a hairline where two realms of one pattern meet. The shader's mode 3;
mode 2, the look below, is kept but no longer sent. The pairs and daughters below are therefore unused for now.

One map answers both questions at once (owner, 2026-11-29: "make the pattern a culture and the empire the colors"):
**colour is the realm, pattern is the people.** One people across many realms reads as one pattern running under
several colours; one realm over many peoples, as one colour with several patterns in it.

- [x] **Colour = realm.** The realms keep their fill from the ten and their colouring so no two touching realms share
  one. Nothing about the realm changes but its lines.
- [x] **Only the peoples are outlined** (owner, 2026-11-29: "only culture outlines"). Realms and vassals get no line:
  the colours already part them, and a realm split from another may still be close to it, so a line would claim a
  break the history may not hold. Where two realms of the same colour touch (all ten taken round one, rare) a
  hairline still parts them. The lines are thin (1.5 px) with no width control (owner, 2026-11-29: "did i ask for
  line thickness?"). Every line is one plain colour the card lets a person pick (the ink by default), with
  its opacity; never the realm's own colour darkened.
  Each people's line runs all round its land, along the coast and unheld land too, not only where it meets another
  people, so every people reads as one outlined shape (owner, 2026-11-29: "not only drawing them when the border another
  culture but always"); still none between a people and its daughter.
- [x] **Each people's name across its land** (owner, 2026-11-29: "write within the main culture border"), laid by the
  States overlay's own layout (`nameLayout`: along the land's spine, letter-spaced, every letter on the people's land,
  the biggest peoples first, none over another), in italic capitals as an atlas letters a people, on the ground beneath
  the realm colours (owner, 2026-11-29: "write the culture text below the barony colors"), laid in a worker. The card's
  **People names** chip turns them off, and its **Opacity** slider fades the whole overlay.
- [x] **Pattern = named culture.** Each barony's largest culture draws its pattern over the realm's fill, from twelve
  of the sixteen the flags use (`histBand`), in six pairs; not the waves and zigzags, which read as lines across a
  globe. A new people takes the pair fewest peoples have, so dots, checks, marks and grids are as common as lines
  (owner, 2026-11-29: "why is every pattern a line in a similar direction"; picking by hash among sixteen, ten of them
  stripes, with daughters keeping their parent's pair, had made nearly every people a stripe). Tone on tone: the pattern is a darker shade of the realm's own colour,
  not a second colour, so the colour still says the realm at a glance and only the texture says the people. (A
  second colour would read as a second realm.)
- [x] **Laid on the ground, not on the realm.** The pattern is fixed to the land in km, as the flags are, so where a
  people runs across a border its pattern runs on unbroken; only the shade changes with the colour under it. That
  seam-free run is how a people is read against its rulers.
- [x] **Coloured among peoples as realms are among realms:** no two touching cultures share a pattern, and none shares
  one with a culture it touches within the same realm's colour. Twelve patterns are enough for the handful to few
  dozen named cultures a continent holds (below); further away, patterns repeat.
- [x] **The realm flags give way.** Today each realm carries a flag (a second colour in a pattern) because there are no
  cultures yet. Once the culture module runs, the pattern belongs to the people and the realms lose their flags: the
  realm keeps only its colour. Until then the flags stay as they are.
- [x] **A Layers foldout on the History card**, not a map tab: the history is an overlay over any view, so its layers
  belong with it. It picks what the pattern shows: **Cultures**, later **Faiths**, or **None** (colour and outlines
  only). The colour is always the realm. (This replaces a separate Cultures fill: one map, not two.)
- [x] **On the GPU:** a texel per barony holds its culture's pattern (as `uHistHold`'s A holds the flag now), sent
  again as the month moves; the realm's fill, keys and outlines are untouched.
- [x] **The card names them:** the census lists the largest cultures by baronies held (the film carries baronies, not
  people), each with a swatch of its pattern, so
  pattern is never alone.
- [ ] **Later, with `SHARE_SLOTS` above 1:** a second share above `SHARE_MIN` could be shown, the two patterns
  alternating in bands; not in the first build.

### How fine a culture is

- **The pattern marks the named culture, about a language** (Barth's ethnic group: a people who call themselves one),
  never the per-barony versions. Each barony's culture drifts on its axes; those local versions are the dialects and
  customs, read in the readout, not drawn. A pattern changes only where the named culture does: at a split
  ([ethnogenesis](#ethnogenesis-when-a-version-becomes-a-people)), an assimilation, or a new people founded.
- **How many.** Seeded peoples start about 4,000 km apart as the crow flies (`PEOPLE_GAP_KM`, 2,500–6,000; decided
  2026-11-30), two to five founders per continent, about Earth's hearth count ([seeding](../realms/seeding.md#few-founders-that-branch)).
  Over one to two thousand years of drift (`SPLIT_DIST`) they split into families of language-sized peoples: Europe
  about 1000 CE held a few dozen, each a few hundred km across, which the 40 km pattern cells read well at.

### Kin patterns

- **A people that splits off takes the other pattern of its parent's pair.** Twelve of the sixteen flag patterns, in
  six pairs (`PAIRS` in `history-layer.js`): dots and rings, checks and lozenges, marks and saltire marks, the two
  grids, lines across and down, the two diagonals. The waves and zigzags are left out: across a globe they read as
  lines. Related peoples look related, as the Romance or Slavic peoples are, and a pair's spread on the map shows
  where an old people went.
- **Chosen once, at birth, and kept** (owner, 2026-11-29: "just seed a people with their own unique pattern that isnt
  similar to another one next to it"). When a people first holds land it takes, of the six pairs, the one whose nearest
  living people (between the middles of their lands) is farthest off; when every pair's nearest is beyond `FAR_KM`
  (1,500 km), the pair fewest peoples have, ties by a seeded hash, so shapes are as common as lines (owner,
  2026-11-29: "why is every pattern a line in a similar direction"). A daughter takes the other of its parent's pair
  unless another people of that pair lives within `FAR_KM`; then it chooses as any new people does. Older peoples
  choose first. A pattern never changes afterwards, so a people is always known by it.
- **Replaced, the same day:** patterns re-chosen as the map moved, by who touched whom and, later, who lived within
  8 days' travel (`NEAR_DAYS`); a people's pattern could change under it, which defeats the point of a pattern.
- **The cost, accepted:** sister peoples look more alike than strangers, so a border between them reads more faintly;
  the card names both. Peoples that drift together after they are born can end up side by side in one pair.
- **No people line inside a pair** (owner, 2026-11-29: "a subculture within a culture probably doesnt need a culture
  border as it already shows its minor difference in the pattern change"). The shader keys the people line on the
  pair, not the pattern, so a people and its daughters draw none between them; the pattern's change is the only mark.

## Names: the first build (decided 2026-11-29)

The [names decided 2026-11-26](../diplomacy/vassals.md#names-places-keep-their-first-names-decided-2026-11-26), the
part that needs nothing unbuilt. They live in the culture module, because a name is the language axis made audible.
Names come before the [hover readout](../engine/playback.md#the-hover-readout-core-decided-2026-11-29), which reads them.

- [x] **A people rolls its sounds when it is born.** A seeded subset of one shared inventory (the onsets, vowels and
  endings, `names.js`'s own, shaped like `states-view.js`'s), plus a lean towards short or long names, and at most one
  two-letter vowel a name (two read as a jumble). Seeded peoples roll theirs at
  the start; a people that splits off keeps its parent's set with a few sounds swapped (`SOUND_DRIFT`, 3, a placeholder read only by the page: the run is unchanged),
  so related peoples sound related, as Spanish and Italian names do.
- [x] **The people is named in its own sounds**, replacing "people 12" on the card, in the census and in the chronicle.
- [x] **A barony is named once, by its first settlers**, in their people's sounds, and keeps the name under every later
  owner. Its first settlers are the first culture the film shows there (built: the page reads it as the film arrives,
  so nothing is added to the sim). No renaming yet
  (`RENAME` waits for towns founded and seats moved).
- [x] **A realm takes its seat's name** when it is founded and keeps it for its life, even if the seat later moves or
  falls (built: its first barony, the seat for a seeded realm; a later realm founded on the same barony takes a
  numeral, "Varnek II", with no cap: owner, 2026-11-29, past "XX+" on to "XXIV" and beyond). No rank word yet: "Varnek", not "the Duchy of Varnek". The rank word comes with the title ladder
  ([titles](titles.md), the flavours); a word picked by size alone would claim a rank the history doesn't model.
- [x] **Names are seeded, not stored rolls:** a name is a function of the history seed, the people's sound set and the
  barony or realm, so the same history always names the same way; nothing is stored, the sets are made on the page
  from the history seed and the peoples' line of descent.
- [x] **The chronicle and the census use the names** (and the hover readout). Node tools still number them.
- Waits: dynasties (named for the founder's seat), region names for kingdoms (the states layer), rank words, `RENAME`,
  the flavours' name styles.
- **Known clash, accepted for now:** Generate's States overlay names its regions and towns with its own syllables, so
  its names don't match the history's. Later the States' place names come from the peoples who settled there.

## Still open

- `forager_range` and the drift rates; whether foragers should drift faster than farmers.
- The prestige weights `W_COURT`, `W_TOWN`, `W_WRITE`, `W_LUX`; `ASSIM`, `NATIVE`, `SHARE_SLOTS` (~3), `SHARE_MIN` (~5%).
- More axes only if they feed an existing sum (~~a candidate: honour and feud versus courts~~ decided 2026-11-26: [honour](#honour-decided-2026-11-26)).
- `HONOUR_FEUD`, `HONOUR_CURB` and honour's drift rates.
- `SPLIT_MIN`; `HOMAGE_FOREIGN` (1) and `KIN_REACH` (0.5), in [vassals](../diplomacy/vassals.md#the-bond-across-a-culture-line-culture-module-decided-2026-11-29).
