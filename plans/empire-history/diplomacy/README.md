# Diplomacy

Part of the [empire history design](../README.md). **Status: proposed, 2026-11-25.** Numbers are placeholders for the
data pack.

Basic diplomacy is **core**: without it, war is thousands of baronies attacking each other with no reason to stop.
It answers four questions: who decides, how hierarchies grow, who stands together, and how wars end and deals are
kept. Richer diplomacy (marriages, envoys) comes as modules that build on it.

## Scope

**In:** which realms make decisions; vassals and tribute; creating titles; alliances and calls to arms; treaties, peace and truces; market access.
**Out:** why a war starts and whom it targets ([causes](../war/causes.md)), how a vassal's men turn out
([scope](../war/scope.md)), how wars are fought ([battle](../war/battle.md)), the mood meters that loyalty reads
([meters](../realms/stability/meters.md)).

## Where it stands

| Piece | Status | Missing |
|---|---|---|
| Deciders, vassals and tribute (one rule at every tier, bands to empires) | **Proposed** | Tribute size |
| Leaving: lords' revolts and breakaways | **Proposed** | `LEAVE_PRESSURE`, `LEAVE_RATIO`, `BID_ODDS` |
| Titles from the land | **Proposed** | The share needed; the mood bonus |
| Alliances | **Proposed** | Weights of the relation terms; how alliances end |
| Treaties: peace, truce, market access | **Proposed** | Term weights |

## Modules on top (later)

Each one requires basic diplomacy and is designed when we get to it.

| Module | Adds |
|---|---|
| Marriages | Claims by marriage, which feed succession wars |
| Gifts and hostages | A cheap way to raise relation; the main tool before states |
| Subsidies | Paying an ally to join a war |
| Arbitration | A faith's head settles disputes (with religion) |

## Still open

- What the loser of a war gives up is in [war: peace terms](../war/peace.md).

## Files

| File | What it holds |
|---|---|
| [vassals.md](vassals.md) | Only independent rulers decide; yielding makes a vassal or a tributary; titles form from the land; leaving |
| [alliances.md](alliances.md) | One relation score per pair of realms; alliances, calls to arms, deterrence |
| [treaties.md](treaties.md) | One rule for signing and breaking; peace treaty and truce; market access and embargo |
