# Places: fortifications

Part of [population](population.md#places-the-layer-under-the-barony). **Status: proposed, 2026-11-25.** Numbers are
placeholders for the data pack.

## Scope

**In:** walls and forts on places and on fort sites; when they are built; what they do.
**Out:** how sieges are rolled ([battle](../war/battle.md)); how a raid picks its places ([raids](../war/raids.md));
presence and the watch ([order](stability/order.md)).

## Rules

A box is ticked when the rule is built and tested. Each group is a feature
([features](../modules.md#features-inside-modules)).

### Fortification levels (feature `places.forts`, default on)

```
every place (village, town, seat) and every fort site has fort_level 0..N
levels open with techs, for example: palisade and rampart (a ditch, its earth bank and a fence on top) → stone wall → castle → concentric castle
fort sites: passes, river crossings, narrows, borders (today's forts at narrows; where they stand: sites.md)

yearly, per place or fort site:
    threat = raids suffered nearby over LOOT_YEARS + hostile realms within army_reach
    if threat × value(place) > cost(next level):  build the next level
```

- [ ] `value(place)` is its people and stores, plus a bonus for a seat or a fort site that guards a route, plus its
  workshops' skill (yearly output × `SKILL_YEARS`, as in [raids](../war/raids.md)), so workshop towns get walls early.
- [ ] The cost comes from the [treasury](treasury.md), or in labour (hands taken from [food](food.md)) before there is one.
  Each level has a yearly upkeep; without it a level falls by one every `DECAY_YEARS`.
- [ ] A sacked place loses a level.

### What walls do

- [ ] **Raids:** loot within reach falls to `loot × (1 − SHELTER × fort_level)`: people and stores go behind the walls
  ([raids](../war/raids.md)).
- [ ] **Sieges:** walls multiply the garrison against assault, and stores make starvation slower
  ([battle](../war/battle.md)).
- [ ] **Order:** each level adds to [presence](stability/order.md#military-presence-would-they-win).
- [ ] **Seats:** walls count in the seat's defence score ([population](population.md#seats-of-the-higher-titles)).

**Off:** every place is open; sieges use terrain alone.

## Needs clarifying

- The level ladder per era and its costs, in the tech packs.

## Data

| File | Columns |
|---|---|
| `pack.tsv` | `SHELTER`, `DECAY_YEARS`, cost and upkeep per level |
