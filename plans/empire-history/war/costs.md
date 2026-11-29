# War: costs and limits

Part of [war](README.md). **Status: proposed, 2026-11-25.** Numbers are placeholders for the data pack.

## Scope

**In:** war weariness, how it ends wars and how it fades; what an empty purse does to a war.
**Out:** the campaign season and `army_reach` ([battle](battle.md#the-shape-campaigns-month-by-month)); the dead
themselves ([casualties](casualties.md)); how losses turn into mood ([stability](../realms/stability/factors.md#war)).

## Rules

A box is ticked when the rule is built and tested. Each group is a feature
([features](../modules.md#features-inside-modules)).

### Weariness (core)

Built crudely so far (feature `war.weariness`, default on, 2026-11-28): each battle adds `W_DEAD` × the share of the
side's people killed; it fades with a half-life of `WEARY_YEARS` and divides the war pressure, W / (1 + weariness).
No wars that last yet, so no asking for peace. **Off:** no weariness.

Every side at war builds weariness each month from four things it can count:

```
monthly, per side at war:
    weariness += W_DEAD × dead this month / men of fighting age
               + W_COST × war spending this month / yearly revenue
               + W_LOST × seats lost this month / seats held
               + W_TIME                                    // every month at war, win or lose

resolve = glory + holy + DEFEND_RESOLVE × (the war is for its own home seat)     // each 0..1
ask for peace if weariness > WEARY_LIMIT × (1 + resolve)
```

- [ ] `glory` is the culture's glory value (its [honour](../cultures/README.md#honour-decided-2026-11-26) axis, rescaled to 0–1), `holy` is 1 in a holy war; both are 0 with their module off.
- [ ] Passing the limit ends the war on the current score ([peace](peace.md#when-it-ends-core)). An ally whose
  weariness passes its own limit leaves the war ([alliances](../diplomacy/alliances.md)).
- [ ] At peace, weariness falls in a straight line to 0 over `WEARY_YEARS`.
- [ ] While it lasts, weariness is subtracted from war pressure ([causes](causes.md#what-builds-it)): a realm fresh from
  a hard war doesn't start another.

### An empty purse (feature `war.debt`, default on, needs the treasury)

- [ ] War spending comes from the [treasury](../realms/treasury.md) each month: paid troops' wages and the haul of
  supplies.
- [ ] When the treasury is empty, pay falls into arrears: unpaid troops leave at `UNPAID_DESERT` a month, rising with
  the arrears, mutiny past `MUTINY_MONTHS` ([the army's pay](../realms/treasury.md#the-armys-pay-decided-2026-11-26)),
  and `W_COST` counts double.
- [ ] With credit techs ([trade](../economy/trade.md)) the realm may borrow instead, up to `DEBT_CAP` × yearly revenue.
  Debt is paid back from revenue after the war and, while it lasts, slows the build-up of war pressure (the "debt" term
  in [causes](causes.md#what-builds-it)).

**Off:** wars cost no coin; only the dead, lost seats and time make a side weary.

## Needs clarifying

- The four weights, tuned so a typical war lasts a few seasons and a crushing defeat ends one within a season.

## Data

| File | Columns |
|---|---|
| `pack.tsv` | `W_DEAD`, `W_COST`, `W_LOST`, `W_TIME`, `WEARY_LIMIT`, `DEFEND_RESOLVE`, `WEARY_YEARS`, `UNPAID_DESERT`, `MUTINY_MONTHS`, `WAGE_MULT`, `DEBT_CAP` |
