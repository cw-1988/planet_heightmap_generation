# Diplomacy: alliances

Part of [diplomacy](README.md). **Status: proposed, 2026-11-25.** Numbers are placeholders for the data pack.

## Scope

**In:** how two realms feel about each other; when they ally; who joins a war; how allies change target choice.
**Out:** truces, peace and market access ([treaties](treaties.md); an alliance is signed and broken by the same rule),
marriages (a later module, see the [README](README.md#modules-on-top-later)).

## Rules

A box is ticked when the rule is built and tested. Each group is a feature
([features](../modules.md#features-inside-modules)).

### Relation score (core)

```
yearly, per pair of realms (A, B) within army_reach of each other:
    relation = w_faith  * same_faith
             + w_culture* same_culture
             + w_enemy  * common_threat(A, B)
             - w_claims * rival_claims(A, B)
             - w_border * border_friction(A, B)
             - w_war    * recent_war(A, B)
```

- [ ] `same_faith`, `same_culture`: 1 or 0 (0 when the religion or culture module is off).
- [ ] `common_threat`: the strongest third realm both border, as its strength ÷ the pair's combined strength, capped
  at 1. A rising power raises it for all its neighbours, which drives them together (balance of power; Waltz).
- [ ] `rival_claims`: both want the same barony or title.
- [ ] `border_friction`: length of shared border ÷ the smaller realm's border.
- [ ] `recent_war`: 1 right after a war between them, fading to 0 over `WAR_MEMORY_YEARS`.

### Alliances (feature `diplo.alliance`, default on)

- [ ] `if relation(A, B) > ALLY_BAR`: A and B ally. `if relation < BREAK_BAR`: the alliance ends.
- [ ] A realm has at most `MAX_ALLIES` alliances (placeholder 3); it keeps the highest relations.
- [ ] A vassal has no alliances of its own (see [vassals](vassals.md)).

**Off:** every realm fights alone.

### Calls to arms (feature `diplo.call`, default on, needs `diplo.alliance`)

```
on start_war(R, T):
    for ally in allies(R) + allies(T):
        if relation(ally, side) > JOIN_BAR and not at war already:
            ally joins side      // raises its host as in war/scope.md, runs its own campaign
```

- [ ] An ally who refuses loses relation with the side that called (`REFUSE_COST`), which may end the alliance.
- [ ] Allies leave the war at peace, or when their own weariness passes its limit.

**Off:** allies exist (for deterrence) but never join.

### Deterrence (feature `diplo.deter`, default on, needs `diplo.alliance`)

- [ ] When scoring a target ([causes](../war/causes.md)), the attacker adds the strength of the target's allies,
  weighted by how likely each is to join (`relation ÷ JOIN_BAR`, capped at 1). A well-allied small realm is rarely
  picked.

**Off:** attackers ignore the target's allies when choosing.

## Needs clarifying

- The weights `w_*` and the bars: tuned against how often real wars drew in allies.

## Data

| File | Columns |
|---|---|
| `pack.tsv` | `w_faith`, `w_culture`, `w_enemy`, `w_claims`, `w_border`, `w_war`, `ALLY_BAR`, `BREAK_BAR`, `MAX_ALLIES`, `JOIN_BAR`, `REFUSE_COST`, `WAR_MEMORY_YEARS` |
