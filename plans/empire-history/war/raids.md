# War: raids versus conquest

Part of [war](README.md). **Status: proposed, 2026-11-25.** Numbers are placeholders for the data pack.

## Scope

**In:** whether a realm raids or conquers; how a raid runs; what it does to raider and victim.
**Out:** walls and other fortifications ([fortifications](../realms/fortifications.md)); how a conquest runs
([battle](battle.md)); ravaging and sacking ([casualties](casualties.md)); tribute as a treaty
([vassals](../diplomacy/vassals.md)).

## Rules

A box is ticked when the rule is built and tested. Each group is a feature
([features](../modules.md#features-inside-modules)).

### Two kinds of pressure (core)

The terms of war pressure ([causes](causes.md#what-builds-it)) split by what they want:

| Pressures for raids | Pressures for conquest |
|---|---|
| Empty treasury | Land hunger |
| Loot dependence | Elite overproduction |
| Glory culture | Split inheritance |
| | Claims and revenge |

The rest (years of peace, the ruler, low stability, holy war, the turbulent frontier) count for both.

```
// conquest side
land_hunger    = people / land_cap of held land
elite_surplus  = max(0, lords / (baronies + posts) − 1)
split_heirs    = 1 if the culture splits at death and the ruler holds less than his father did
claims         = baronies or titles we claim that others hold ÷ our baronies
// raid side
empty_treasury = max(0, (yearly costs − yearly income) / yearly costs)
loot_share     = plunder ÷ total income over the last LOOT_YEARS
glory          = the culture's glory value              // (honour + 1) / 2, see cultures
// both
peace          = min(1, years since last war / PEACE_YEARS)
ruler          = (martial + ambitious + young) / 3                    // each 0 or 1
unrest         = 1 − stability
holy           = 1 if a faith border is within army_reach
frontier       = min(1, raids suffered over the last LOOT_YEARS / RAIDS_REF)

shared = c1·peace + c2·ruler + c3·unrest + c4·holy + c5·frontier
W_land = a1·land_hunger + a2·elite_surplus + a3·split_heirs + a4·claims + shared
W_loot = b1·empty_treasury + b2·loot_share + b3·glory + shared
W      = W_land + W_loot − shared                                   // the shared terms count once in the timer
```

- [ ] A term whose module is off is 0.

### Raid or conquer: one score per target (core)

```
per target T within army_reach:
    conquest(T) = p_win_siege(T) × (yearly revenue of T's title + TITLE_BONUS) × W_land
                − TRIBUTE_SHARE × yearly revenue of T × years left on T's tribute to us     // 0 if T pays us nothing
    raid(T)     = p_win_field(T) × loot(T)                                  × W_loot
    score(T)    = max(conquest(T), raid(T))      // and the war's style is whichever won
```

- [ ] `p_win_siege` needs the attacker to take seats: walls against siege engines ([battle](battle.md)). A realm with
  no siege edge has a low `p_win_siege` and so mostly raids.
- [ ] `p_win_field` only needs to beat whatever the target can gather in one season.
- [ ] **A paying neighbour is worth more alive (decided 2026-11-26).** Conquering a realm that pays us tribute gives up
  the tribute, so its score subtracts what's left of it. Barfield's "outer frontier": the Xiongnu milked the Han, the
  Uyghurs the Tang, rather than taking them. A tributary that stops paying has nothing left to lose, so conquest comes
  back (Assyria took the tributaries that rebelled). Core, because it holds for everyone. Not chosen: a nomad-only
  outer-frontier rule (a label instead of a cause), or tribute as a third war style (it is already a demand, and raids
  already make it pay).
- [ ] `loot(T)` = the stores and treasury of T's places within a season's ride, after shelter
  ([fortifications](../realms/fortifications.md)), plus `CRAFT_VALUE ×` the skilled workers it could carry off for
  recipes R can use (unlocked, or with demand at home).
- [ ] The target and the bar are the same as for any war ([causes](causes.md)). So who raids comes out of the terms, not a
  label: herders with glory, loot dependence, no siege edge and all-year campaigns raid; crowded farmers with too many
  sons conquer.

### How a raid runs (core)

A raid is a war of one season with no sieges.

```
for place in T's places within reach this season, best value first:
    value = loot(place) × (1 − SHELTER × fort_level(place) × sea(place)) − cost(travel, fight)
    // sea(place) = 1 − SEA_SURPRISE if reached by ship and its coast has no watch tech, else 1
    if value <= 0: skip                          // too walled or too far to be worth it
    take it: carried += loot; ravage the place's barony; season_days −= travel
    stop when carried >= CARRY × raiders or the season runs out
go home
```

- [ ] One raid hits several places. Fortifying one shifts the next raid to the next best.
- [ ] The defender may march to catch the raiders, on the normal battle rules ([battle](battle.md)). Raiders avoid
  battle unless they expect to win it.
- [ ] **By sea** (decided 2026-11-26): the ride runs on [the sea](../world/sea.md)'s one travel graph, along lanes and
  navigable rivers, so a fleet makes a small people's raids reach far (the Vikings, from Lindisfarne in 793 to Seville in
  844). Ships give no warning, so shelter counts for less (`SEA_SURPRISE`) until the coast has Coast watch. A fortified
  bridge or a walled town on a river reach stops a raid going further upstream (Charles the Bald's Seine bridges, from
  864; Alfred's *burhs*). Settling comes from the raid-or-conquest score, as on land (the Danelaw; Normandy, 911).
- [ ] The demand before a raid is loot or tribute. Yielding is a tribute treaty ([vassals](../diplomacy/vassals.md)):
  paying the raiders to stay away.
- [ ] A raid ends in no peace treaty and no truce; the next raid can come next season.
- [ ] A raid pays the same costs as any war ([costs](costs.md), [casualties](casualties.md)), with no exception. They
  stay small because it is short (sickness and desertion only rise after the first months), avoids sieges and battles,
  and its loot pays back its spending.

### Massacre raids before states (feature `war.massacre`, default on)

- [ ] **A raid on a small unwalled village can end in a massacre** before states (and on stateless edges later): most
  of its people are killed or carried off instead of its goods. The odds rise as the village is smaller than the raid,
  has no walls ([fortifications](../realms/fortifications.md)) and no help within reach.
- [ ] **Young women and children are carried off first**; men are mostly killed. The carried-off join the raiders'
  barony as people (and as `PERSON_VALUE` in the damage below).
- [ ] What becomes of captives (adopted, wed, enslaved) is the [slavery module](../slavery/README.md#ways-in-each-a-hook-on-its-event-decided-2026-11-26)'s: demand for labour decides. Cultures differed: the
  Iroquois "mourning wars" adopted captives to replace their own dead; elsewhere they were killed or kept as slaves.
- [ ] Earth: Talheim (~5000 BCE, 34 villagers killed, children among them), Asparn-Schletz (~200 dead in a ditch, young
  women missing among the bones), Crow Creek (~1325 CE, ~500 killed). Keeley (*War Before Civilization*, 1996) puts
  violent deaths in tribal societies at often 15–25% of men, through raids and ambushes, not battles; how high is
  debated. The rate is a check on the scorecard, not a knob.

**Off:** a raid takes goods and a few people, at any era.

### What a raid leaves behind (core)

```
on raid(R → T) ending:
    damage = loot taken + people killed or carried off × PERSON_VALUE      // the landed price with [slavery](../slavery/README.md#trade-along-trades-routes-priced-by-demand-decided-2026-11-26)
           + skill lost × the yearly output it made × SKILL_YEARS          // a long-term loss, not a one-off
    craftsmen carried off move their skill to R ([production](../economy/production.md#skill-moves-with-people))
    T.grievance toward R += damage / T.yearly_revenue        // feeds T's frontier and revenge terms
    relation(T, R)       −= RAID_RELATION × damage / T.yearly_revenue
    R: the loot goes to its treasury or stores; loot_share rises
    R.war_pressure       −= RAID_RELEASE × the raid-side terms           // the land-side terms stay
```

- [ ] Raiders take skilled workers first where they can use them; a raid on a workshop town hurts far longer than a
  raid on a granary, and builds grievance to match.
- [ ] A small raid on a rich realm barely registers; repeated raids on a poor one build up to a war of revenge.
- [ ] A raid releases only the raid side, so a realm with land hunger raids a few times and then conquers.
- [ ] The victim's `frontier` term grows toward the raider, so a raided empire ends up conquering the raiders' edge.

## Needs clarifying

- The weights `a`, `b`, `c` and the references `PEACE_YEARS`, `RAIDS_REF`, tuned so raids dominate before states and on
  the steppe and sea edges.

## Data

| File | Columns |
|---|---|
| `pack.tsv` | `a1`–`a4`, `b1`–`b3`, `c1`–`c5`, `LOOT_YEARS`, `PEACE_YEARS`, `RAIDS_REF`, `SHELTER`, `SEA_SURPRISE`, `CARRY`, `PERSON_VALUE`, `CRAFT_VALUE`, `SKILL_YEARS`, `RAID_RELATION`, `RAID_RELEASE` |
