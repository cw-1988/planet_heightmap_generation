# War: why it starts, how it's fought, what it changes

Part of the [empire history design](../README.md). Status: **first ideas, 2026-11-25.** The [edges](edges.md) table says
who has an advantage; [stability](../realms/stability/factors.md#war) turns losses, levies, threat and raids into mood. This
file is everything in between, written up topic by topic as it is agreed.

> **Core:** war pressure, the target, the demand, campaigns. **Uses if present:** traits, culture (glory), treasury
> (an empty purse, loot), elite numbers, religion (holy war), basic [diplomacy](../diplomacy/README.md) (allies, deterrence, truces; core), marriages (a later module).

## Where it stands

| Piece | Status | Missing |
|---|---|---|
| Why wars start: war pressure | **Proposed** | Term weights, the hazard curve, how much a war releases |
| Whom to attack: the target | **Proposed** (outline) | How opportunity is scored |
| Demand, yield or fight | **Proposed** (outline); demands **decided 2026-11-26** (title, tribute, homage; modules add theirs) | How noisy each side's guess is; the value of each demand |
| Army size: levy, volunteers, paid troops | **Proposed** | Shares per structure, turnout curve, training multipliers |
| Resolving a war | **Proposed** | All numbers; when the defender offers battle; armies per realm. Armies by sea and fleet strength: [the sea](../world/sea.md) |
| Scope: who fights and for what | **Proposed**; central power **decided 2026-11-26** (the overlord's share of the force); claims **decided 2026-11-26** (strength is enough); refusals **decided 2026-11-26** (a grievance) | Numbers |
| Casualties and devastation | **Proposed**; early eras **decided 2026-11-26** (one set of curves; massacre raids); deserter bands **decided 2026-11-26** (a stock of loose men with exits); refugees **decided 2026-11-26** (migration with a fear push) | Curves and rates |
| What changes hands: peace terms | **Proposed** | War score weights; holding or granting new land |
| Costs and limits: weariness, war debt | **Proposed** | The four weariness weights |
| Raids versus conquest | **Proposed** | Term weights; shelter and carry |

## Still open

- Weights of the pressure terms, the hazard curve's shape, and how much victory and defeat release.
- How opportunity is scored, and how noisy a realm's guess of a neighbour's strength is.
- The value of each demand and the meter hit of yielding (what can be demanded is decided 2026-11-26: [causes](causes.md#what-can-be-demanded-core-decided-2026-11-26)).
- **Later:** succession wars (need rulers with families and claims by marriage). Fleets on the map and sea battles are not planned (crossings, tolls and blockades by fleet strength are core: [the sea](../world/sea.md)).
- Army size: the share per structure, how strongly mood scales turnout, the training multipliers, how pay compares with
  the net wage.
- Resolving a war: edge values and terrain fits per edge, the battle exponent α, `army_reach`, siege odds, the
  season's months, how many armies a realm splits into, how surprise is rolled.

## Files

| File | What it holds |
|---|---|
| [causes.md](causes.md) | Why wars start (war pressure), whom to attack, demand, yield or fight |
| [army.md](army.md) | Army size: levy, volunteers, paid troops; ceilings; quality |
| [scope.md](scope.md) | Scope: the war is about a title; the host of vassals and their turnout; feuds inside a realm |
| [battle.md](battle.md) | Resolving a war: campaigns month by month, strength, battle ground, battles, sieges |
| [peace.md](peace.md) | When a war ends, the war score, what changes hands |
| [costs.md](costs.md) | Weariness and how it ends wars; an empty purse and war debt |
| [raids.md](raids.md) | Raid or conquer: the pressure split, one score per target, how a raid runs and what it leaves |
| [casualties.md](casualties.md) | Losses that grow with time in the field, battle deaths, conquest versus punishment, ravaging, refugees |
| [edges.md](edges.md) | Military edges and their counters (`edges.tsv`) |
