# War: peace terms, what changes hands

Part of [war](README.md). **Status: proposed, 2026-11-25.** Numbers are placeholders for the data pack.

## Scope

**In:** when a war ends, how well each side did, and what the peace treaty hands over: land, vassalage, tribute,
ransom.
**Out:** how a treaty is signed, kept and broken, and the truce ([treaties](../diplomacy/treaties.md)); loot taken during
the war ([casualties](casualties.md#sacking-feature-warsack-default-on)); who the new land goes to inside the winner's
realm ([vassals](../diplomacy/vassals.md)).

## Rules

A box is ticked when the rule is built and tested. Each group is a feature
([features](../modules.md#features-inside-modules)).

### The war score (core)

One number per war says how it went, from −1 (the defender won outright) to +1 (the attacker did).

```
score = SEAT_WEIGHT   × (share of the demanded title's seats the attacker holds
                         − share of the attacker's seats the defender holds)
      + BATTLE_WEIGHT × (battles won − battles lost) / max(1, battles)
      clamped to [−1, 1]
```

- [ ] Holding the demanded title's own seat counts double.

### When it ends (core)

- [ ] At each season's end, both sides compare their guesses ([causes](causes.md#demand-yield-or-fight-outline)). When
  the guesses roughly agree, or one side's army is gone, or one side's weariness passes its limit, they make peace on the
  current score.
- [ ] The attacker taking the demanded title's seat ends the war at once with `score = 1`.

### What changes hands (core)

The terms come from the demand and the score. The winner takes what the score buys, never more than it demanded.

```
if score >= WIN_SCORE:                 // the attacker won
    give the attacker what it demanded:
        a title  → the title and every seat in it          // held by the realm that started the war
        homage   → a vassalage treaty
        tribute  → a tribute treaty
        a module's demand → what that module says (conversion, a port, a toll)
elif score > -WIN_SCORE:               // nobody really won
    each side keeps the seats it holds of the other's
    if score > 0: the defender pays tribute for score × TRIBUTE_YEARS
else:                                  // the defender won
    the attacker pays tribute for |score| × TRIBUTE_YEARS
    seats the defender holds of the attacker's are kept
```

- [ ] **Captives** are ransomed: each side pays the other `RANSOM` per captive lord ([nobles](casualties.md)) and a
  little per common captive, or they are freed. With the [slavery module](../slavery/README.md#ways-in-each-a-hook-on-its-event-decided-2026-11-26), common captives may be kept unfree
  where hands are short.
- [ ] The **distrust premium** ([treaties](../diplomacy/treaties.md)) shifts the terms: a distrusted loser pays more, a
  distrusted winner gets less.
- [ ] **Craftsmen:** a winner that takes a title may move up to `CRAFT_TAKE` of its skilled workers to its own seat
  (Timur and Samarkand). They carry their skill ([production](../economy/production.md#skill-moves-with-people)); the
  taken land's mood drops by the share moved.
- [ ] Every peace starts a **truce** ([treaties](../diplomacy/treaties.md)).
- [ ] Taking a title can lift the winner's rank or let him restore a dormant one ([titles](../diplomacy/vassals.md#titles-grow-out-of-the-tree-core)).

## Needs clarifying

- None yet. Granting conquered land to a vassal instead of holding it comes later, with rulers as people.

## Data

| File | Columns |
|---|---|
| `pack.tsv` | `SEAT_WEIGHT`, `BATTLE_WEIGHT`, `WIN_SCORE` (placeholder 0.5), `TRIBUTE_YEARS`, `RANSOM`, `CRAFT_TAKE` |
