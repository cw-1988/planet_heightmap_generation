# Diplomacy: deciders, vassals and titles

Part of [diplomacy](README.md). **Status: proposed, 2026-11-25.** Numbers are placeholders for the data pack.

## Scope

**In:** who makes war and diplomacy decisions; what yielding to a demand does; how counties, duchies and kingdoms are
created and remembered; when a vassal or tributary leaves.
**Out:** the demand itself ([causes](../war/causes.md#demand-yield-or-fight-outline)), how vassals' men turn out
([scope](../war/scope.md)), whether a revolt wins and its outcomes ([order](../realms/stability/order.md)).

## Rules

A box is ticked when the rule is built and tested. Each group is a feature
([features](../modules.md#features-inside-modules)).

### Only independent rulers decide (core)

- [ ] A **realm** is an independent ruler and everything under him. Only realms run the war and diplomacy steps.
- [ ] A **vassal** doesn't choose wars or allies. His overlord does; he is called up ([scope](../war/scope.md)).
- [ ] So the number of deciders falls as vassals are gathered: thousands of independent baronies at the start, a few
  dozen to a few hundred realms later.

### Yielding makes a vassal or a tributary (core)

```
on demand(R → T) answered with yield:
    if R.rank > T.rank and R may hold vassals and a holder in R's tree has room:
        T becomes a vassal of the holder with room whose seat is nearest T's  // under its own holder; R's span first
    else:                T pays tribute to R        // TRIBUTE_SHARE of T's yearly revenue, for TRIBUTE_YEARS
```

- [ ] **Room is the span, not the distance (decided 2026-12-02).** A holder has room while his direct vassals number
  fewer than his realm's span ([below](#the-span-how-many-a-ruler-can-handle-decided-2026-12-02)), and the holder
  himself may still take vassals under the rank gate. Distance no longer refuses homage: a far vassal is allowed, and
  the lords' meter makes him restless instead.

- [ ] Both are **treaties** ([treaties](treaties.md)) of kind `vassalage` (no end year) or `tribute` (`TRIBUTE_YEARS`).
  Leaving one is a treaty break, with the same distrust and grievance.
- [ ] A vassal keeps its holder and its own land; its realm is now part of R's.
- [ ] Tribute goes into R's treasury each year (or into its stores, without the treasury module).
- [ ] Tribute is taken from production, not only from the surplus: a loser can be made to pay more than it can spare,
  which cuts into its own food and treasury.
- [ ] A conquered seat (war, not yield) goes to the realm that started the war. A realm without
  Chiefdom can't hold a second barony: its won war ends in tribute instead ([the rank gate](#rank-before-states-the-techs-are-the-gate-decided-2026-12-02)).
- [ ] **Won land goes to the nearest vassal with room (decided 2026-12-02).** The barony goes to the holder in the
  winner's tree whose seat is nearest it and who has room (his span, and a tier left under the rank gate), the ruler
  among them, as a new vassal barony; only when none has room is it held by the ruler himself (the demesne limit
  below hands it down later). Rewarding the men who fought with the land they won is how followers were kept
  (William's barons after 1066, the Frankish counts), and it puts a lord a day or two away in charge of the new land,
  not the distant ruler. **Built 2026-12-02** (feature `war.grant`): any lord of the tree with room may take it, a
  vassal of one barony too, so the tree deepens at the front as it is won.

### The bond across a culture line (culture module, decided 2026-11-29)

Homage is a personal bond, and a lord swears it more readily to a ruler of his own people. Built today, the bond reads
only size and distance ([causes](../war/causes.md): `HOMAGE_RATIO`, and the reach `ADMIN_DAYS × ADMIN_REACH`, seat to
seat). With cultures on, both read the two courts' culture as well.

```
cd     = culture distance between the two courts' versions, 0 … 1        // the split test's weighted distance, scaled by SPLIT_DIST
ratio  = HOMAGE_RATIO × (1 + HOMAGE_FOREIGN × cd)                         // a foreign lord yields only to a bigger edge
reach  = ADMIN_DAYS × ADMIN_REACH × (1 + KIN_REACH × same)               // same: 1 when both courts are of one culture
```

- [ ] **Harder across a culture line.** A realm demands homage of a foreign one only with a bigger edge; short of it,
  the demand is a barony, as today. Placeholder `HOMAGE_FOREIGN` 1 (range 0–2): at the farthest distance, twice the
  ratio.
- [ ] **Kin reach a little farther.** Two courts of one culture keep the bond `KIN_REACH` (0.5, range 0–1) beyond the
  reach: shared speech, custom and kin ties carry an oath farther than a stranger's would.
- [ ] **The bond keeps reading it.** Once sworn, the vassal's lords' meter already counts a culture apart from the
  liege's ([meters](../realms/stability/meters.md): shared faith and culture with the liege), so a foreign vassal is the
  likelier to [leave](#leaving-lords-revolts-and-breakaways-core). Nothing new is needed for that.
- [ ] **Scale invariant:** a ratio of baronies, a distance in travel days and a culture distance, none in cells.
- [ ] **Off** (no culture module): the ratio and the reach as built.

### Titles grow out of the tree (core)

Nothing above the barony is drawn in advance. A **title is what a ruler actually holds**: a baron who gathers the
baronies around him as vassals becomes a count, and his county is those baronies; a count who gathers counts becomes a
duke, and so on. A culture's [title ladder](../cultures/titles.md) only names the rank.

```
yearly, per holder H:
    top = the highest rank among H's direct vassals
    if H has >= MIN_VASSALS direct vassals of rank top:   H.rank = top + 1     // creates the new title, named for H's seat
    else:                                                 H.rank = max(H.rank − 1 if lapsing, top)
```

- [ ] **Rank counts vassals, not land.** A baron is rank 1; a holder over barons is rank 2 (count), over counts rank 3
  (duke), and so on. Rank decides what he may claim ([scope](../war/scope.md)) and how his host is called (through each
  tier of vassals).
- [ ] Creating a title gives the people's and lords' meters a one-off bonus (`TITLE_MOOD`) that fades over a few years.
- [ ] A holder whose vassals fall below `MIN_VASSALS` of his tier for `LAPSE_YEARS` drops a rank; the title goes
  **dormant** (below), not away.
- [ ] Before states the same rule runs, up to the rank the realm's techs allow ([the rank gate](#rank-before-states-the-techs-are-the-gate-decided-2026-12-02)).

### Two titles, one holder (core)

- [ ] **Personal union:** one holder record can hold several titles of the same rank (by conquest, restoring a dormant
  title, or a vassal title whose own holder died out). Each title keeps its own footprint, law and seat.
- [ ] Each extra title of his own rank counts toward his `MIN_VASSALS` for the rank above, so a holder of two kingdoms
  is an emperor.
- [ ] The union breaks at succession when the titles' laws differ: each title goes by its own law, and the shares can
  end up with different holders.

### A split succession splits along the tree (core)

The core's split law ([succession](../realms/stability/succession.md)) divides a title at a holder's death. No children
are simulated: the number of shares is the law's roll (more with *Many heirs*). The split follows the tree:

```
on a split succession of title T into N shares:
    blocks = T's direct vassal titles, plus T's demesne as one block
    deal the blocks into N shares, biggest block first, each to the share with the fewest people so far
    the share holding T's seat keeps T; every other share becomes a new title of T's rank,
        footprint = its blocks, seat = the best-scored seat among them, a fresh holder of the same dynasty
```

- [ ] Splits follow borders the realm already has, so nothing is cut through a county (the Treaty of Verdun, 843,
  divided along existing counts' lands).
- [ ] Shares can be unequal when the blocks are; that's real, and a grievance for the next war.
- [ ] The shares are separate realms at once; brothers fighting to rejoin them is the ordinary war rule, with the old
  title's footprint as the claim.
- [ ] A title with fewer blocks than shares gives some shares nothing: the roll is capped at the blocks.

### Rank before states: the techs are the gate (decided 2026-12-02)

**Decided 2026-12-02** (was: any realm stacks vassals from the start, capped at `STATELESS_MAX_RANK` 4). The rank a
realm may reach is set by its Rule techs, the `unlock_title_tier` effects:

| The realm knows | Highest rank | Called | On Earth |
|---|---|---|---|
| Nothing yet, or Villages, or Elders and big men | 1: one barony, no vassals | Village, tribe | Each village or kin group ruled itself; leagues (the Iroquois) were alliances, not rule |
| Chiefdom | 2: the count tier | Chiefdom | One chief over a few villages: most Polynesian islands, the early Mississippian centres |
| Nobility | 3: the duke tier | High chiefdom | A high chief over district chiefs over villages, all of ranked chiefly families: Hawaii, Cahokia, Wessex |
| Kingship | 4: the king tier | State | — |
| Emperors | 5: the emperor tier | Empire | A king who rules other kings |

- [ ] **Below Chiefdom a realm is one barony.** A demand met gives tribute, never a vassal; a war won ends in tribute
  (and the raid's loot), never in a second barony; a village founded by its settlers is independent, with the kin tie
  below. Historically no one ruled beyond their own village or kin group before chiefs did.
- [ ] **A holder never rises past the rank his realm allows.** The rank rule above stops there: a holder with enough
  vassals for the next rank stays put until the tech comes.
- [ ] **Losing the tech** (a collapse that forgets it, later) drops the rank to what the realm still allows; the
  vassals beyond it go free, as on a lapse.
- [ ] **The soft limit still works below the gate:** without writing and roads, `admin_reach` is short, so the demesne
  limit and the span (below) hand land down early and the lords' meter falls with distance. Big chiefdoms can form, but
  they break at the next bad succession (Cahokia, the high chiefdoms of Hawaii and Polynesia).
- [ ] The culture's ladder names the stateless ranks (village, tribe, chiefdom, high chiefdom).

### A realm reaches from its vassals' seats too (decided 2026-12-02)

**Decided 2026-12-02** (was: reach and the army's range measured from the ruler's own seat only). Built today, a realm
fights only within `ARMY_DAYS` (3) of its own seat, and homage binds only a seat within its reach (`ADMIN_DAYS` ×
`ADMIN_REACH` × its techs' `admin_reach`), so every realm is boxed into a circle a few days across, whatever it knows.
On Generate's world at 910K detail the biggest realm sat at 27–37 baronies from 8,300 BCE to 3,500 BCE while Kingship
spread from a tenth of the held land to most of it, and vassals fell from about 350 to 100: the techs rose, the
realms didn't. A ruler doesn't project power from one point. He reaches through his vassals: a chief through his
village headmen, a king through his chiefs, each of whom knows the country a few days round his own hall.

```
seats(R) = R's own seat and the seat of every realm under it, every tier down
war:     R may pick a target within ARMY_DAYS of any s in seats(R)
         the levy as built: LEVY_SHARE of the people within ARMY_DAYS of each seat
homage:  no distance test; bound while a holder in R's tree has room in his span (yielding, above)
```

- [ ] **Distance stops gating homage (decided 2026-12-02, same day):** the reach `ADMIN_DAYS × ADMIN_REACH ×
  admin_reach` no longer refuses a bond; it is the distance the lords' meter tolerates before it falls. How many a
  realm binds is the span's job ([below](#the-span-how-many-a-ruler-can-handle-decided-2026-12-02)), how far its
  armies go is the seats'. The culture line's `KIN_REACH` then reads as kin tolerating a farther liege in the meter.
- [ ] **The rank gate makes it grow with the techs.** A realm's tree is only as deep as its rank allows
  ([the rank gate](#rank-before-states-the-techs-are-the-gate-decided-2026-12-02)): a chief reaches one tier of vassals
  past his own hall, a high chief two, a king three, an emperor four. So Kingship matters because it lets a realm hold
  vassals farther out, not by a bigger multiplier: growth comes from the shape of the tree.
- [ ] **The brake is the lords' meter.** Each vassal's lords count the distance to **his own liege**, with a weak pull
  from the capital ([distance](../realms/stability/factors.md#distance), decided 2026-12-02), so a vassal bound far
  from his liege grows restless and [leaves](#leaving-lords-revolts-and-breakaways-core) at the next weak moment, taking
  his own vassals with him. A realm grows as far as its chain of lords holds, and breaks back along it when it can't:
  Cahokia, the Akkadian empire.
- [ ] **Only the top realm picks targets**, as today: a vassal's seat is a place its liege reaches from, not a realm
  that starts its own wars (phase 1).
- [ ] **A broken link cuts the reach behind it.** When a vassal leaves, its seat and its own vassals' seats drop out of
  `seats(R)` at once; land the liege holds beyond them stays his, but further out of reach, and the meter shows it.
- [ ] **Trade and goods come later as what decides the liege:** a richer realm wins the wars and pays for the levies.
  They make a realm stronger; this rule lets the stronger realm's reach grow with it.
- [ ] **Scale invariant:** travel days, seat to seat, none in cells.
- [ ] **Off** (feature `war.chain`, default on; built 2026-12-02): the ruler's own seat only, as before.

### The span: how many a ruler can handle (decided 2026-12-02)

The rank gate sets how **deep** a realm's tree may go; the span sets how **wide** each tier may be. History kept the
depth shallow: even the great empires ruled three or four tiers down (Persia: king, satrap, district, village; Rome:
emperor, province, city, village; Han: emperor, commandery, county, village). What grew was how many units one ruler
could handle: a Polynesian high chief had a handful of district chiefs, Achaemenid Persia some 20–30 satrapies, Qin
36 commanderies, Han about 100. What widened it was records and paid staff: writing, appointed governors, paper,
coin to pay officials. Roads and relay posts did something else: they let a ruler reach **far**, not **many**.

```
span(R) = SPAN_BASE × SPAN_STEP ^ (R's span steps)     // each `span +` a tech carries is one step; `−` takes one off
holder H (R's ruler or any vassal in R's tree, above barony) has room while H's direct vassals < span(R)
```

- [ ] **Each step multiplies, not adds:** the gains compound, as a bureaucracy built on writing builds on itself.
  Placeholders: `SPAN_BASE` 4 (range 3–6: a chief over a handful of villages), `SPAN_STEP` 1.5 (range 1.2–2).
- [ ] **A realm's size is span to the power of its depth**, the most it may bind; what it really holds is set by its
  wars and how long its far vassals stay content:

  | Realm | Span | Depth | At most |
  |---|---|---|---|
  | Chief | 4 | 1 | 4 villages under him |
  | High chief | 4 | 2 | about 16 |
  | King with Writing | 6 | 3 | about 200 |
  | Empire with Provinces and governors | about 14 | 4 | tens of thousands: the meter is the limit |
  | Han-style bureaucracy (Paper, Coinage) | 30–100 | 4 | |

- [ ] **Feudal realms come out narrow:** Feudal vassalage takes a step off, so its kings rule through a few great lords
  who rule many in turn, as they did.
- [ ] **One span per realm**, read from the ruler's techs and used by every holder in its tree: a vassal's court runs
  by his liege's methods. (A vassal's own techs, later.)
- [ ] **Built 2026-12-02** (feature `war.span`, with the rank gate's tiers for vassals): homage and grants read the span
  and the tiers. Not built yet: the over-span rule below, and the gate's "below Chiefdom, one barony".
- [ ] **Over the span:** a holder with more direct vassals than his span (the span fell with a lost tech, or a vassal
  was raised) bundles them under a new middle title ([grants](#grants-how-the-tree-gets-deep-core)) if his rank
  allows; if not, the farthest go free, as on a lapse.
- [ ] **Scale invariant:** a count of titles, none in cells. A barony is cut by people, so a span of baronies means the
  same at any detail.
- [ ] **The techs:** the `span` effect in the [tech tree](../tech/README.md#stats-a-tech-can-modify).

### A new village and its mother (core)

**Decided 2026-11-26.** When a barony [switches on](../realms/population.md#how-baronies-are-cut-sized-by-people), it
becomes a polity. Whether it belongs to the polity its settlers came from depends on that polity's reach, so one rule
fits every era: Neolithic colonists were independent villages (the LBK had no state to hold them), Greek colonies were
independent but tied to their mother city, Roman *coloniae* stayed in the state.

```
on switch-on of barony B:
    mother M = the realm holding the barony most of B's settlers came from (none for foragers settling down)
    if M may hold vassals and travel(M's seat → B) <= ADMIN_DAYS × admin_reach(M):
        B joins M as a vassal barony, under the grants rule below
    else:
        B is independent, with a kin tie to M: a treaty of kind `kin` for KIN_YEARS
            no war between them (declaring one breaks the treaty, with its distrust and grievance)
            M's demands on B are likelier to be met with yield (KIN_YIELD on the yield odds)
```

- [ ] In the Neolithic `admin_reach` is tiny, so villages come out independent, linked by kin ties that the
  [yielding rule](#yielding-makes-a-vassal-or-a-tributary-core) can later turn into chiefdoms. In state eras colonies
  within reach stay attached.
- [ ] Foragers settling down (rich foragers, or foragers taking up farming) have no mother: always independent.
- [ ] Faith, culture and techs come with the people: the barony's own shares and [tech list](../tech/README.md#before-a-realm-techs-per-barony).

### Grants: how the tree gets deep (core)

There are no people to grant land to, only titles: a barony acts as one unit with an abstract holder
([succession](../realms/stability/succession.md): age, dynasty, a trait or two). So a "grant" is a barony **becoming
a vassal unit** instead of land run by the crown, and a new middle tier is a **title raised over a cluster**.

```
yearly, per realm R:
    demesne(R) = people in the baronies R runs itself
    while demesne(R) > DEMESNE_PEOPLE × admin_reach(R):
        the run barony furthest from R's seat (in travel time) becomes a vassal barony
            on the link's default tenure (structure: inherited, appointed, life grant)
            with a fresh abstract holder
    per holder H with more than SPAN direct vassals of one rank:
        pick the vassal V with the most people in its own tree; take the vassals nearest V's seat
            (travel time) until the cluster holds MIN_VASSALS..SPAN of them
        raise V one rank over the cluster: a new title, footprint = the cluster, seat = V's seat
```

- [ ] **The demesne limit** keeps conquests from staying flat: what the crown can't run, it hands down. The limit is
  counted in people, so it is scale invariant, and grows with admin techs (writing, roads, a bureaucracy).
- [ ] **The span** makes counties and duchies out of big realms: kings did create earls and dukes, and empires carved
  provinces (Roman, Chinese, Inca). Under appointed tenure the raised title is a province; under inherited tenure, a
  county.
- [ ] Both run only on the realm's own tree; nobody's choice is simulated. A realm's structure and techs set
  `DEMESNE_PEOPLE` and the span (a bureaucratic realm can run more itself and keep a wider span): the span is
  `span(R)` from [the span](#the-span-how-many-a-ruler-can-handle-decided-2026-12-02), where `SPAN` below reads.

### A title remembers its lands (core)

Every title keeps a **footprint**: the baronies it held when it was created. The footprint outlives the realm that made
it, so the Kingdom of Varnek can survive its dynasty, be claimed, fall apart and be restored.

```
yearly, per title T:
    barony held under T for DRIFT_YEARS and not in T's footprint  → joins it (and leaves any other footprint of T's rank)
    barony in T's footprint, held by someone else for DRIFT_YEARS → leaves it
```

- [ ] A barony sits in **at most one footprint per rank**, so footprints of one rank never overlap.
- [ ] A **dormant** title (nobody holds it at its rank) keeps its name and footprint. Anyone holding `RESTORE_SHARE` of
  its footprint, directly or through vassals, may restore it. A title dormant for `FORGET_YEARS` is forgotten.
- [ ] Footprints are what claims, war aims and revolt banners point at: a war "for the Duchy of Arn" targets the seats
  in its footprint, and a breakaway rallies to an old title.
- [ ] **Strategy:** in target scoring, a target inside a footprint the realm holds or could restore is worth more:

  ```
  prize(R, T) += TITLE_BONUS   if T lies in a footprint of a title R holds or could restore
  ```

- [ ] The map can show either: **realms** (who holds what now) or **titles** (the footprints, the "de jure" map), which
  is drawn by history rather than by terrain.

### Leaving: lords' revolts and breakaways (core)

A vassal or tributary leaves by breaking its treaty. For a vassal this is the [lords'
revolt](../realms/stability/order.md) that stability already has; this rule only says when it starts and how it is
fought.

Built crudely so far (feature `war.leave`, default on, 2026-11-28): yearly, angry = the vassal's lords' meter ≤ −80,
greedy as below with host = its whole following's people and own levy = the liege's own people; then one battle by
strength. Won, it goes free (the chronicle's "broke away"); lost, both sides only lose men. With `war.loyal`
(default on), the liege's other vassals whose lords aren't in revolt join its side: their people count in own_levy
(for greedy and the battle) and their levies bleed with it. An angry vassal rises only when its odds of winning
reach `BID_ODDS` (0.25); below that it stays angry and waits for its chance (measured: without it, three in four angry
bids had under a 1 % chance and the same vassals tried every year; see the CHANGELOG). No one joins the rebel, no claimants, no tributaries yet.
**Off:** vassals never leave.

```
yearly, per vassal V of overlord O (and per tributary, against the realm it pays):
    angry  = V's lords' meter in the revolt band                 // stability's trigger
    greedy = V.war_pressure > LEAVE_PRESSURE and host(V) > own_levy(O) × LEAVE_RATIO
    if greedy or (angry and odds(host(V), own_levy(O)) ≥ BID_ODDS):  V breaks its treaty   // anger alone is no plan
on break:
    every other vassal of O whose lords' meter is in unrest or worse, and who shares V's banner, may join V
    the rebels fight O as a war on the normal rules (war/), at their own scale
    won:   V and those who joined become independent, or the banner's claimant takes O's title
    lost:  stability's crushed or bought off; V stays, its title may be taken away
```

- [ ] A tributary that stops paying is the same break with no meter check: it stops when it feels strong enough, and
  the realm it paid gets a grievance, which usually means war.
- [ ] Many barons against one count, or a duchy falling apart, is the same rule: each joining vassal rolls on its own
  meter and banner.

### Names: places keep their first names (decided 2026-11-26)

The first build, what needs nothing unbuilt: [cultures, names](../cultures/README.md#names-the-first-build-decided-2026-11-29) (decided 2026-11-29).

- [ ] **Each culture speaks its own sounds.** When a culture forms it rolls a sound set (onsets, vowels, endings) in
  its flavour's style, and every name it gives comes from that set. A culture that
  [splits](../cultures/README.md#ethnogenesis-when-a-version-becomes-a-people) hands its set to both halves with a few sounds drifted, so the two
  peoples' names still sound related, as Spanish and Italian names do. This is the Language axis made audible.
- [ ] **A place is named by its first settlers** and keeps that name under later owners. Earth: the Thames and the
  Avon are older than the English; the Guadalquivir is *al-wādī al-kabīr*; Massachusetts and the Mississippi kept
  their first peoples' names. A conqueror renames only by a small chance, `RENAME`, which is higher for a town it
  founds or a seat it moves to.
- [ ] **A title takes its seat's name** with its ladder's rank word, from `titles.tsv` ("the Duchy of Varnek"), and
  keeps it for its life even if its seat moves (Wessex kept its name long after Winchester).
- [ ] **King tier and up take a region's name** when the title's core holds most of a named region (the states layer
  names them): Bohemia and Normandy, against the Kingdom of Jerusalem, named for its seat.
- [ ] **The realm carries its top title's name;** a dynasty is named for its founder's seat, in the founder's sounds
  (Habsburg, the Capetians' Paris).
- [ ] Not chosen: renaming everything on conquest (it would wipe out the layers of names that make a map read as old).
- [ ] **Off:** names follow the present owner's sounds.

## Needs clarifying

- ~~**Headcount links**~~ (decided 2026-11-26: [rank by riders led](../nomads/README.md#rank-by-riders-led-decided-2026-11-26), in the nomads module).
  Until then nomads hold land and rank by vassals like everyone else.
- ~~**Naming** a title~~ (decided 2026-11-26: [names](#names-places-keep-their-first-names-decided-2026-11-26)).

## Data

| File | Columns |
|---|---|
| `pack.tsv` | `TRIBUTE_SHARE`, `TRIBUTE_YEARS`, `ADMIN_DAYS`, `KIN_YEARS`, `KIN_YIELD`, `MIN_VASSALS` (placeholder 2), `SPAN_BASE` (4), `SPAN_STEP` (1.5), `DEMESNE_PEOPLE`, `LAPSE_YEARS`, `DRIFT_YEARS` (~100), `RESTORE_SHARE` (0.5), `FORGET_YEARS`, `TITLE_MOOD`, `TITLE_BONUS`, `LEAVE_PRESSURE`, `LEAVE_RATIO`, `BID_ODDS`, `RENAME`, `HOMAGE_FOREIGN` (1), `KIN_REACH` (0.5) |
