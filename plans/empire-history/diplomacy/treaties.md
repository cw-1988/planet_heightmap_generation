# Diplomacy: treaties

Part of [diplomacy](README.md). **Status: proposed, 2026-11-25.** Numbers are placeholders for the data pack.

## Scope

**In:** what a treaty is, how one is signed and broken, how a break is punished; peace treaties and their truce;
market access.
**Out:** what the winner takes in a peace ([peace terms](../war/peace.md)); alliances
([alliances](alliances.md), a treaty of the same shape); marriages (a later module).

## Rules

A box is ticked when the rule is built and tested. Each group is a feature
([features](../modules.md#features-inside-modules)).

### One rule for every treaty (core)

Every treaty is kept on honour: nothing enforces it except what breaking it costs.

```
treaty = { kind, realm_a, realm_b, start_year, years, terms }

// the less trusted side pays a premium out of its own gain
premium = (distrust(A) - distrust(B)) * PREMIUM * value(treaty)
gain(A) -= premium;  gain(B) += premium               // negative premium flows the other way
sign   if gain(A) > SIGN_BAR and gain(B) > SIGN_BAR
break  if gain_from_breaking(X) > BREAK_COST          // checked yearly by each side
```

- [ ] A treaty ends when its years run out, when either holder dies (unless the kind says otherwise), or when it is
  broken.
- [ ] Only independent realms sign treaties ([vassals](vassals.md)).
- [ ] **Kin** is a treaty nobody signs: a new village gets it with its mother realm when it switches on outside the
  mother's reach ([a new village and its mother](vassals.md#a-new-village-and-its-mother-core)). It lasts `KIN_YEARS`
  and survives holders' deaths.
- [ ] Which kinds exist depends on the era: before writing, only peace by oath and gifts; written terms come with
  writing (a core tech).

### Punishing a break (core)

Nobody above the realms enforces a treaty, so the punishment comes from three places: the victim and its friends, every
other realm, and the breaker's own people.

```
on X breaks treaty with Y:
    // 1. the victim and its friends
    Y.war_pressure += BREAK_GRIEVANCE toward X         // a just war; feeds the revenge term
    Y's allies join against X regardless of JOIN_BAR
    // 2. everyone else
    distrust(X) = min(1, distrust(X) + BREAK_TRUST[kind])   // one number per realm
    // 3. at home
    X's lords' meter -= BREAK_MOOD
    X's people's meter -= BREAK_MOOD_PEOPLE              // only with the religion module: the clergy condemns it
```

- [ ] **Distrust** is one number per realm, 0 to 1 (not one per pair). Each break adds the treaty kind's weight
  (`BREAK_TRUST` per kind: peace and truce highest, alliance middle, market access lowest), capped at 1. It falls by
  `1 / TRUST_YEARS` a year. A new ruler inherits it times `TRUST_INHERIT` (placeholder 0.5): the realm remembers,
  less.
- [ ] It touches how others deal with the realm, and nothing inside it (mood and armies take only the one-off hit
  above):
  - **Paying on top:** every treaty costs the breaker a premium (the `premium` line above): market access in the
    partner's favour, harsher peace terms. Past a point no deal pays for it, and it ends up alone.
  - **Yielding:** a target trusts the breaker's terms less, so it yields less often and fights instead:
    `yield if p_T < YIELD_P × (1 − distrust(R))` ([causes](../war/causes.md)).
  - **Being a target:** attackers value it more, a just war against a known oathbreaker:
    `prize(R, T) *= 1 + TARGET_DISTRUST × distrust(T)` ([causes](../war/causes.md)).
  - **Threat:** neighbours add it to `common_threat` against the breaker ([alliances](alliances.md)), so they band
    together.
- [ ] The breaker's own allies may refuse its call (their relation to it falls by `BREAK_RELATION`).

### Peace treaty and truce (core)

A war ends in a peace treaty. It sets the terms and a truce.

- [ ] **Terms:** what the loser gives up ([peace terms](../war/peace.md)).
- [ ] **Truce:** for `TRUCE_YEARS` (placeholder 5–10), neither side may target the other ([causes](../war/causes.md)).
- [ ] Breaking a truce is a treaty break, so only very high war pressure does it. Ramesses II and Hattusili III signed
  the first known peace treaty (around 1259 BCE).
- [ ] A **lasting peace** (a "perpetual peace") is the same treaty with no end year, signed when both sides' relation is
  above `ALLY_BAR` after the war. It is the honest version of a non-aggression pact.

### Market access (feature `diplo.trade`, default on)

Goods move by [trade](../economy/trade.md) between hubs, inside a realm and across borders alike, always paying the
haul. A border without market access adds `BORDER_FRICTION` to every good; market access removes it for every good, so
the partners trade as freely as inside one realm. It never picks goods: the pressure system decides what flows.

```
yearly, per pair (A, B) at peace with hubs that trade across their border:
    held_back(X) = the flow X lost to BORDER_FRICTION last year, in value   // the trade layer knows it
    if held_back(A) > 0 and held_back(B) > 0 and relation(A, B) > TRADE_BAR:
        sign market access for TRADE_YEARS
while it holds:
    border(A, B) = 0 ([trade](../economy/trade.md#borders))
    relation(A, B) += TRADE_RELATION
```

- [ ] A war between the two ends it at once.
- [ ] An **embargo** is one side ending it early, which closes the border entirely, to hurt the other (a treaty break, but at a lower cost: `EMBARGO_COST`).
- [ ] The gain shows up as trade flow itself: cheaper imports and more sales, no separate income.
- [ ] Deals for particular goods (exclusive contracts, staple rights, monopolies) are not treaties here; they come with
  the later merchant league module. Tolls on held hops are core in [trade](../economy/trade.md#tolls-capped-by-the-way-around-core).

**Off:** borders always carry `BORDER_FRICTION` (embargo and war still close them).

## Needs clarifying

- None yet.

## Data

| File | Columns |
|---|---|
| `pack.tsv` | `SIGN_BAR`, `PREMIUM`, `TARGET_DISTRUST`, `BREAK_COST`, `BREAK_MOOD`, `BREAK_MOOD_PEOPLE`, `BREAK_RELATION`, `BREAK_GRIEVANCE`, `BREAK_TRUST` per kind, `TRUST_YEARS`, `TRUST_INHERIT`, `TRUCE_YEARS`, `TRADE_BAR`, `TRADE_YEARS`, `TRADE_RELATION`, `EMBARGO_COST` |
