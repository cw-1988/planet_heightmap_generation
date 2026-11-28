# Trade: getting goods from A to B

Part of the [empire history design](../README.md). Status: **first ideas, 2026-11-25.** [Production](production.md)
decides what each barony makes and wants; this file moves the surplus to where it's wanted, through trade hubs, along
the roads, rivers and ports the map already draws.

> **Core:** hubs and their catchments, flow between neighbouring hubs, routes that open with use, roads that grow with
> traffic, one world currency. **Uses if present:** treaties (open or closed borders), war (closed borders, risk),
> stability (lawlessness as risk), treasury (toll income). **Later modules:** goods-specific tolls and staple rights
> (with merchant leagues), own currencies and exchange rates, piracy, espionage.

## Where it stands

- [ ] **Hubs and catchments** (Proposed; hub count decided 2026-11-26): every barony sells to and buys from its nearest hub; hubs are the market towns whose reach pays Christaller's threshold
- [ ] **Hub to hub flow** (Proposed): goods move one hop at a time when the price gap beats the cost
- [ ] **Goods spread by pressure** (Proposed): surplus pushes outward hub to hub; a good is discovered when it arrives
- [ ] **Routes open with use** (Proposed): relay trade turns into direct routes
- [ ] **Roads grow with traffic** (Proposed): the map's network is the end state, history decides when
- [ ] **Fixed prices** (Proposed): one price per good, derived from the data; market prices are a later submodule
- [ ] **Scarcity premium** (Decided 2026-11-26): a price rises above its base where demand outruns supply, damped and capped at the ceiling
- [ ] **One currency** (Agreed): one world unit; a realm's worth is what it makes, at its quality
- [ ] **Borders** (Proposed): open with market access, closed by embargo or war
- [ ] **Tolls** (Decided 2026-11-26): a realm tolls the hops it holds, never more than the way around would cost

## Hubs and catchments

Goods go **producer → hub → hub → buyer**, or producer → hub → buyer when both sit in the same catchment.

- A **hub** is a place (town) on the road network. Every barony belongs to the hub it reaches in the fewest travel
  days: its **catchment**. Inside a catchment there is one market and one price per good; a barony pays the haul to
  and from its hub (a farm far out sells cheaper and buys dearer).
- Hubs are re-picked every `HUB_YEARS` by **Christaller's threshold and range** (decided 2026-11-26), with no spacing
  knob:

```
range           = HUB_RANGE_DAYS                     // the furthest a buyer travels to market, in days (fixed)
reach(place)    = baronies within range of it, on the travel graph
trade_in(place) = trade its reach would bring it: flow and sales of those baronies, at their prices
hub_score(place)= trade_in + people + road tier at the place + river or port bonus
re-pick, strongest first:
    a place becomes a hub if trade_in(place) ≥ HUB_THRESHOLD     // enough to keep its merchants
        counting only baronies not already in a stronger hub's catchment
    an existing hub stays while trade_in ≥ HUB_THRESHOLD × 0.5    // so hubs don't flicker
at the start, with no trade yet: people + road junction + port decide
```

- **Both directions from one rule.** Faster roads and boats widen what a fixed number of days reaches, so one hub's
  reach swallows its neighbours' and markets merge. More trade per person (`trade_volume`, the scarcity premium) lets a
  smaller reach pay the threshold, so new markets fill the gaps: England chartered over a thousand between 1200 and 1350,
  and G. William Skinner traced the same for China's periodic markets.
- `HUB_THRESHOLD` is in rations (merchants' keep), `HUB_RANGE_DAYS` in days: both scale invariant. The hub layer sits
  over population's ladder ([population](../realms/population.md#places-the-layer-under-the-barony)): every market town is a candidate,
  and the hubs are the ones that pay.

- **Outputs:** the hub list, the catchments, and trade jobs for each hub's town (into population's `jobs_cap`).
  Today's hubs on the map are where this should end up by the castle era.

## Hub to hub flow

Each hub trades only with the hubs whose catchments border its own. Long-distance trade is the same rule repeated: a
good walks hub to hub, and each hop takes a margin. Runs every 3 months, food included.

**Prices are fixed in the core.** Every good has one price, `base_g`, worked out once from the data (below). What
changes from place to place is only the **landed cost**: the price plus what it took to get there. A buyer pays up to a
ceiling, and goods stop travelling where the landed cost passes it.

```
landed[a,g] = base_g where it's made; otherwise the mean landed cost of a's stock
c(a→b,g)    = travel_days(a,b) × mode_rate / value_per_kg_g / trade_reach
            + HUB_MARGIN × base_g                         // the middleman's cut, per hop
            + risk(lawlessness, war on the way) + border(a,b) + strategic premium
keep        = e^(−travel_days / keeps_g)                  // spoilage
landed(a→b) = (landed[a,g] + c(a→b,g)) / keep
ceiling_g   = base_g × HOUSEHOLD_MULT  (goods households can make; above it they make their own)
            = base_g × CEIL_MULT       (goods they can't: tin, luxuries, fine tiers)
f(a→b,g)    = κ × trade_volume × min(surplus_a, deficit_b)   if landed(a→b) ≤ ceiling_g, cheapest source first
```

**Base prices from the data**, so nobody types a price list:

```
raw good:  base_g = VALUE_STEP^(value_per_weight − 1)        // the 1–5 column in goods.tsv
made good: base_g = (Σ base_in × kg_in + WORK_r × WAGE_REF) × (1 + MARKUP)   // WAGE_REF = SUBSIST (production)
fine tier: base_g × FINE_MULT
```

What a good *does* (mood from needs met, troop quality, prestige) comes from consuming it, not from its price.

### Scarcity premium: prices rise in a shortage, never fall below base (core)

Fixed prices can't make a famine dear, so a rich town couldn't outbid the countryside and a bad harvest wouldn't pull
grain any harder than a good one. One damped term adds that:

```
quarterly, per hub h and good g (known there):
    short[h,g]  = max(0, D[h,g] − arrived_and_local[h,g]) / D[h,g]     // share of demand left unmet, 0..1
    target      = min(ceiling_g, base_g × (1 + SCARCITY_g × short[h,g]))
    p[h,g]     += PRICE_EASE × (target − p[h,g])                       // eases up and back down, never jumps
in the flow rule: the buyer's side uses p[b,g] in place of base_g
    f(a→b,g) goes to the dearest hubs first among those it can reach    // the highest bidder
    value of a cargo = p[b,g] − landed(a→b)                            // a dear hub draws from farther away
```

- [ ] **Never below base.** A glut doesn't cheapen anything; the surplus just piles up and pushes outward
  ([pressure](#goods-spread-by-pressure)). Falling prices come with the market-prices submodule.
- [ ] **Damped, so nothing swings:** `PRICE_EASE` (~0.3 a quarter) and the ceiling keep a high price from flooding a
  hub and crashing; a price only comes down as the shortage closes.
- [ ] **Famine prices are literal** (Sen, *Poverty and Famines*, 1981): grain costs more where it's short, those who
  must buy (towns, jobs places, the poor) can afford less, and rich hubs outbid poor ones, so grain can leave a hungry
  countryside for a richer city ([food](../realms/food.md#getting-food-to-people)).
- [ ] `food_price` at a hub is `p[h, staple]`, so cash crops lose ground when grain gets dear
  ([cash crops](../realms/food.md#cash-crops-land-follows-the-margin-above-a-safety-floor)) and wages buy less.
- [ ] A price above `RIOT_PRICE × base` for the staple feeds the people's meter as a bread price term
  ([stability](../realms/stability/factors.md)) ("bread or blood", the grain riots of Rome and of every era since).
- [ ] `SCARCITY_g` is per good class: high for staples (people will pay nearly anything), low for luxuries (they go
  without). Scale invariant: shares of demand, never hub or cell counts.

**Off:** prices stay at `base_g`; a shortfall still falls on buyers first, by the access rule.

**Later submodule: market prices.** Adds the way down (gluts cheapen goods) and demand that answers price. Prices float with supply and demand at each hub,
`p[h,g] = base_g × clamp(D / S, 0.2, 5)^ε_g`, demand responds to price, and flow follows the price gap
`max(0, (p_b × keep − p_a − c) / p_b)`. Scarcity then gets expensive, gluts get cheap, and goods go to the highest
bidder. The core rules don't change; `base_g` is just replaced by `p[h,g]`.

- `travel_days` and `mode_rate` come from the map's network: road tier, river reach ([rivers](../world/sea.md#rivers-their-own-mode-on-the-travel-graph-core-decided-2026-11-26): navigable reaches, downstream faster than up, closed when frozen or low),
  sea lane between ports ([the sea](../world/sea.md): lanes open by tech, sailing time by seasonal wind, tolls
  on contested lanes and blockades by fleet strength). Boats and ships need their techs. Both are City size's haul, reused: `mode_rate` its cost in cart-days, `travel_days` km ÷ the speed by land or boat, each water step open only by tech ([what a step costs](../world/sea.md#what-a-step-costs-city-sizes-haul-opened-by-tech-core-decided-2026-11-28)).
- Cheap, heavy or perishable goods die out after a hop or two; light, valuable, keeping goods (luxuries, fine tiers,
  tin) cross a continent by relay. That's [location by weight](production.md#location-by-weight) again.
- **Outputs:** flow per hop and good, imports into [food](../realms/food.md) and `food_price`, "has tin" for techs
  (local or imported, so a broken route can cause a collapse), contact share per hop for tech, faith and disease.

## Goods spread by pressure

Surplus pushes outward like water, even where nobody asked for it yet. That's how a good is **discovered**: it has to
hop hub to hub until it reaches you. Demand for a good only counts once it is known there.

```
known[h,g] in 0..1                                   // 1 where it is made, 0 where it has never arrived
D[h,g]    ×= known[h,g]                              // nobody wants what they've never seen
latent[h,g] = what h would buy if it knew g (production's shopping, with g offered at its ceiling)
pull[h,g]   = latent[h,g] + DECAY × max over h's neighbours n of pull[n,g]     // a few passes over the hub graph
push(a→b,g) = PUSH × surplus_a × (1 − known[b,g]) × pull[b,g] / Σ_n pull[n,g]  // samples go where buyers are
yearly: known[b,g] += LEARN × arrived / (arrived + ARRIVE_REF)
        known[b,g] −= FORGET × known[b,g] if nothing arrived for FORGET_YEARS
```

- Surplus that can't sell piles up and keeps pushing outward: the pressure.
- `pull` is word of rich markets travelling back along the roads: samples head toward big unknown markets instead of
  spreading evenly, and empty steppe or forest gets almost none. It's a few relaxation passes per tick over the hubs,
  per good class rather than per good.
- `surplus` is always what's left **after local demand**, and `PUSH < 1` per hop. So buyers near the source soak it
  up, and only real overproduction reaches far places: the spread regulates itself.
- Once known, the normal flow rule takes over: demand pulls, and the good keeps coming as long as the gap pays.
- A good that stops arriving is slowly forgotten, so a broken route can make a luxury vanish within a few generations.
- The same arrivals feed the contact share for tech, faith and disease.

## Routes open with use

Goods find their way by relay (above); routes follow. A hub only trades with the hubs next to it until relay trade
proves a longer route:

```
yearly, for hubs a – b – c in a row:
    if flow a→b and b→c of the same good both stayed above LINK_BAR for LINK_YEARS
       and travel_days(a,c) ≤ trade_reach:
        open a direct link a–c                            // one margin fewer; repeat to build longer links
a direct link unused for LINK_YEARS × 2 closes again
```

- Sea lanes between ports open the same way, once ships can make the crossing.
- So long routes are found step by step (down-the-line trade first, caravans and sea lanes later), and they close
  when the trade dies.

## Roads grow with traffic

The map's roads, rivers and ports are the **end state**. History starts every link at the lowest tier and lets traffic
raise it:

```
a link rises one tier if its flow stays above TIER_BAR[tier] for ROAD_YEARS, up to the map's tier
a link falls one tier if its flow stays below TIER_BAR[tier − 1] for ROAD_YEARS × 3
```

- A higher tier cuts `travel_days`. Built roads (a state paying for them) can come with the treasury later.

## One currency

All prices are in one world unit: the **ration**, a person's daily grain (see production's
[money loop](production.md#the-money-loop)). Grain's `base_g` is 1. A realm's worth is what it makes, at its prices, so quality counts through the fine
tier's higher price:

```
worth(realm) = Σ over its baronies and goods of output × price
```

- Exchange techs (weights and seals, coinage, markets, credit) raise `trade_volume`; there is no money supply. Coinage
  also slows the granary's rot: wealth in coin keeps.
- Each realm with its own currency, its strength and exchange rates is a later module.

## Borders

| Between the two realms | `border(a,b)` |
|---|---|
| Same realm | 0 |
| Market access ([treaties](../diplomacy/treaties.md)) | 0 |
| Neither | `BORDER_FRICTION × base_g × trade_border` (the merchant's realm's; Merchant colonies and Merchant leagues lower it) |
| Embargo or war | Closed |

## Tolls: capped by the way around (core)

A realm that holds a pass, a ford, a strait or a river reach charges what goes through. What stops it charging
anything it likes is the **detour**: traders pay up to what the way around would cost them, and no more. So the toll a
hop can bear comes from the graph, and chokepoints (the Bosporus, the Sound, the Alpine passes, the oasis chains of the
Sahara) earn because there is no cheap way around them, not because a rule names them.

```
every TOLL_YEARS (about a decade), per hop a→b held by realm R with flow above TOLL_BUSY:
    detour(a→b,g) = cost of the cheapest route a→b that avoids every hop R holds
                  − cost of the hop itself                          // same c(a→b,g) as the flow rule, in rations
    cap(a→b,g)    = max(0, detour(a→b,g))                           // no way around: cap = TOLL_MAX × base_g
monthly, in the flow rule:
    toll(a→b,g)   = R.toll_share × cap(a→b,g)                        // R.toll_share in 0..1, 0 before the fiscal tool
    c(a→b,g)     += toll(a→b,g)
    R.toll_income += toll(a→b,g) × f(a→b,g)
```

- [ ] **Over-tolling diverts by itself.** A toll past the cap makes the way around cheaper, and the flow rule's
  "cheapest source first" sends the goods round it. No separate rule; the realm sees its income fall.
- [ ] **How much of the cap a realm takes** (`toll_share`) is a realm setting chosen yearly: it rises while income
  grows and steps back when flow falls by more than `TOLL_FLOW_DROP`, so it settles below the cap. It starts at 0 and
  opens with the `tolls` fiscal tool (Weights and measures, [treasury](../realms/treasury.md)); before that, chiefs take
  gifts, which the flow already prices as the hub margin.
- [ ] **Where it goes:** into the [treasury](../realms/treasury.md) as tolls; without that module, into the realm's
  stores at the grain price ([food](../realms/food.md)).
- [ ] **A prize in war:** war's target scoring adds a hop's toll income to what taking it is worth
  ([causes](../war/causes.md)), so realms fight over straits and passes because they pay.
- [ ] **Inside one realm** a hop is tolled once, by the realm, not by each vassal on the way (the lords' share comes
  through the treasury's split). Market access ([treaties](../diplomacy/treaties.md)) removes border friction, not
  tolls.
- [ ] **Sea lanes** are tolled where a realm holds both shores of a narrow strait or the only port of call; a contested
  lane in war pays the fleet toll instead ([the sea](../world/sea.md)).
- [ ] **Cheap:** the detour search runs only for hops with flow above `TOLL_BUSY`, and only every `TOLL_YEARS`, or when
  the hop's owner or a neighbouring hop's owner changes.
- [ ] **Scale invariant:** costs come from travel days and goods, never from hop counts.

**Off:** no tolls; treasury tolls are 0.

**Later, with merchant leagues:** tolls per good, staple rights (goods must be offered for sale at a town first),
exemptions bought by a league.

## The eras

The eras below aren't code. They come out of the data: transport techs raise `trade_reach`, exchange techs raise
`trade_volume`, and goods appear with their techs.

| Era | How goods change hands | What carries them | Typical long-distance goods | Earth examples |
|---|---|---|---|---|
| Neolithic | Hand to hand between neighbours (down-the-line), gifts | People on foot, dugouts | Obsidian, flint, shells, jade, amber, salt | Anatolian obsidian, Spondylus shells across Europe |
| Bronze Age | Palaces gather and hand out goods; merchants on contract | Donkeys, river boats, oared and early sailing ships | Tin, copper, lapis, ivory, glass, wine, oil | Uluburun shipwreck (copper and tin ingots, glass, ivory), lapis from Afghanistan to Egypt, Indus seals in Mesopotamia |
| Iron Age and classical | Markets and coins (from ~600 BCE) | Camels, roads, big sailing ships, monsoon winds | Silk, spices, incense, iron, grain by sea | Silk Road, Incense Route, Rome–India, Phoenicians |
| Castle era | Markets, coins, merchant leagues, credit | Caravans, cogs and dhows, river networks | All of the above, plus cloth, furs, salt fish, wine | Hanseatic League, trans-Saharan gold and salt, Indian Ocean |

The three ways goods change hands follow Karl Polanyi's reciprocity, redistribution and market. That's a known
simplification: they overlap in every era.

## In the data

- **Transport techs** set **trade reach** (`modify trade_reach`): dugouts and pack animals → sail → camel saddle, roads,
  monsoon sailing → cogs, compass.
- **Exchange techs** raise trade **volume** (`modify trade_volume`): gift exchange → palace stores, weights and seals →
  coinage, markets → credit, merchant leagues.
- Without this module, both still count: they widen contact for tech spread ([tech](../tech/README.md#how-techs-are-earned)).
- **Goods** name the tech that makes them exist.
- How far a single good goes = its value per weight and how long it keeps, times the realm's trade reach.
- A realm that depends on goods from far away falls hard when the route breaks (roughly the Bronze Age collapse around
  1200 BCE, when the tin routes broke).

All the trade techs are in the [tech tree](../tech/README.md), field *Trade*.

## Still open

- [ ] `SCARCITY_g` per good class, `PRICE_EASE`, `RIOT_PRICE`
- [ ] `TOLL_YEARS`, `TOLL_BUSY`, `TOLL_MAX`, `TOLL_FLOW_DROP`
- [ ] `VALUE_STEP`, `MARKUP`, `CEIL_MULT`, `κ`, `PUSH`, `DECAY`, `LEARN`, `ARRIVE_REF`, `FORGET`, `FORGET_YEARS`, `HUB_MARGIN`, `HUB_THRESHOLD`, `HUB_RANGE_DAYS`, `HUB_YEARS`, `LINK_BAR`, `LINK_YEARS`, `TIER_BAR`, `ROAD_YEARS`,
  `BORDER_FRICTION`, `mode_rate` per road tier, river and sea (calibration pass)
