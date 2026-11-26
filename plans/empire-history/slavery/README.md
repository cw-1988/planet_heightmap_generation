# Slavery: unfree people (module, designed)

Part of the [empire history design](../README.md). **Status: designed, 2026-11-26; trimmed the same day** to what the
core doesn't already do (see [cut in the trim](#cut-in-the-trim-2026-11-26)). Until it's built, the core runs without
it (see [until it's built](#until-its-built-the-cores-placeholder)).

## Why it's needed

The core already carries people off and already has places nobody comes to freely, but has no word for what follows:

1. **Captives** from [raids and massacres](../war/raids.md#massacre-raids-before-states-feature-warmassacre-default-on)
   join the raiders' barony, and captive workers carry their [skill](../economy/production.md), but their labour and
   their status are undecided.
2. **Mines and fields nobody comes to freely** stay short of hands, even under free mining
   ([population](../realms/population.md#who-keeps-the-riches-holding-sets-the-wage-share-decided-2026-11-26)). On
   Earth these were worked by the unfree: Laurion's silver, the sugar frontier.
3. **A ritual-war doctrine** may add a captives demand ([religion](../religion/README.md)); what becomes of those
   captives is this module's.

Serfdom is not this module's: the core's [bondage](../realms/population.md#frictions-months-of-income-raised-but-never-closed-decided-2026-11-26)
is already a friction on leaving that famine, war and "town air" wear down.

## What slavery is in the model (decided 2026-11-26)

- [ ] **One number per barony: its unfree share.** The unfree are people, counted in people, growing and dying by
  population's rules. Their culture and faith go into the barony's [culture shares](../cultures/README.md#one-engine-used-twice)
  like any captive's, so no second culture count is kept.
- [ ] **It arises where land is cheap and labour scarce.** Domar's hypothesis (1970, debated): where land is plentiful
  and hands are few, free people won't work another's land for a low wage, so holders buy or capture labour. It is
  already in the model: a source that can't fill at the free wage ([production](../economy/production.md), the jobs
  cap) is filled by the unfree at bare survival (`SUBSIST`), and the gap goes to rent.
- [ ] **What it costs:** the unfree are a [banner](../realms/stability/meters.md#banners-can-they-organise) of their own
  (Spartacus, the Zanj); runaways feed [lawlessness](../realms/stability/order.md#the-watch-and-lawlessness) through
  the core's own bondage leak.
- [ ] **Shown plainly**, as a share and its cause, never as a reward.
- [ ] **The theories, named:** Orlando Patterson, *Slavery and Social Death* (1982), for what bondage is; Moses Finley's
  line between *slave societies* and *societies with slaves*, which the share shows as a number; Domar for the cause.
- [ ] Not chosen: slaves as a good where they live (they would vanish from population and revolts), or a yes/no flag per
  realm (it would miss the societies with slaves, which were most of them).

## Ways in: each a hook on its event (decided 2026-11-26)

No way in has machinery of its own: each is a hook on an event the core already has.

| Way in | The event it hooks | Earth |
|---|---|---|
| **Raids and kidnap at sea** | A raid's carry-off ([raids](../war/raids.md), the massacre raids; [piracy](../realms/stability/order.md#piracy-lawlessness-at-sea-core) at sea) | Viking thralls; the Crimean Tatars; the Barbary corsairs |
| **War and sacks** | A sacked seat ([`war.sack`](../war/casualties.md#sacking-feature-warsack-default-on)); captives in the [peace terms](../war/peace.md) | Carthage, 146 BCE: some 50,000 sold; Melos |
| **Debt** | A hunger year: debtors, and famine refugees who sell themselves (`DEBT_BOND`) | Hammurabi's three-year cap; Solon's cancellation (~594 BCE); selling oneself in Chinese famines |
| **Purchase** | [Trade](#trade-along-trades-routes-priced-by-demand-decided-2026-11-26) | The Saharan and Indian Ocean trades |
| **Birth** | Population's own growth (`BORN_UNFREE`, by culture and faith) | Kopytoff and Miers (1977) on absorption over generations |

- [ ] **Demand decides what the people taken become.** Where sources nearby, or ones reachable by trade, are short of
  hands at the free wage, they become unfree and are put to work or sold. Otherwise they are ransomed, adopted or
  settled as free people, as the core does today. So the same raiders make thralls in one century and settlers in
  another, and no culture label picks the fate.
- [ ] **Leaving the share:** freeing at `FREE_RATE` (by culture and faith), rising as labour stops being scarce; deaths
  by population's rules.
- [ ] Not chosen: one generic "captives" source (it would hide which event made a slave society), or a fixed fate per
  culture (a label instead of a cause).

## Trade: along trade's routes, priced by demand (decided 2026-11-26)

```
price[hub]  = best gain per worker among the sources within reach of the hub
              (yield per hand − SUBSIST) × WORK_YEARS
landed      = price × (1 − LOSS_LAND × km by land − LOSS_SEA × km by sea)   // deaths on the way
seller      = whoever holds people made unfree (ways in, above) with no work for them at home
sells to    = the hub within reach with the best landed price
```

- [ ] **A good in trade's own flow, a share on arrival.** No network of its own: people sold move like any traded flow
  ([trade](../economy/trade.md#hub-to-hub-flow)), change hands at the [hubs](../economy/trade.md#hubs-and-catchments),
  and join the buying barony's unfree share when they land. The great markets were ordinary trade hubs: Delos, Kaffa,
  Zanzibar, Timbuktu. Without the trade module, they are moved only within the realm.
- [ ] **The price is the labour they buy**, so it follows demand: high on an open frontier with a mine or cash crop,
  near nothing where hands are plenty.
- [ ] **A captive counts at that price** in the raid and war scores ([raids](../war/raids.md), `PERSON_VALUE`
  becomes the landed price where the module is on). Where prices run high, raiding for people pays, and slaving states
  grow on the supply side (the Crimean Khanate; the gun–slave cycle, debated).
- [ ] Not chosen: a fixed price per culture or era (it would cut the link to the demand for labour).

## How it fades: by its causes, no switch (decided 2026-11-26)

In western Europe chattel slavery gave way to serfdom between ~800 and 1100 (why is debated: Bloch and Duby point to the
church, cheaper tenants and the end of the wars of expansion). No switch ends it; the share falls by causes already here:

- [ ] **Supply dries up** when the frontier wars stop (Rome after its expansion).
- [ ] **Labour stops being scarce:** `FREE_RATE` rises, and the freed join the core's bound peasantry (Bloch's road from
  slave to serf: Domar running backwards).
- [ ] **The faith's protected circle:** a faith can forbid enslaving its own (`PROTECT_OWN`), as Christianity and Islam
  came to. It pushes the supply outward, to raids across the faith line and the routes that cross it.
- [ ] **Revolts**, through the unfree's banner.
- [ ] **One tech:** Debt release ([Bronze Age](../tech/bronze-age.md)) lowers `DEBT_BOND`.

## Cut in the trim (2026-11-26)

Cut because the core already does it, or because it is niche at this scale:

- A **bound** kind beside chattel: the core's bondage friction is serfdom, worn down by "town air".
- The **runaways' own migration pull** and return clauses in treaties: a second migration solve, where the core's
  bondage already leaks to towns and frontiers.
- **Tribute in people, levies, land grants and punishment** as ways in: niche (a grant carries its barony's share
  anyway).
- **A ban on the trade:** rare, and mostly after the design's end.

## Until it's built (the core's placeholder)

Captives join the captors' barony as free people (and still carry their skill). A source that can't fill with free
workers stays short of hands. Bondage stays what [population](../realms/population.md#frictions-months-of-income-raised-but-never-closed-decided-2026-11-26)
already makes it: a friction on leaving, not a status.

## Declares

| Field | Value |
|---|---|
| Requires | — |
| Uses if present | Trade (sale along its routes), culture and religion (freeing odds, the protected circle), treasury (rent) |
| Hooks | Production (who fills a source the free won't), raids, sacks and peace terms (what captives become), banners (the unfree) |
| Absent means | The core's placeholder above |

## Questions to settle

All decided; what remains is numbers: `DEBT_BOND`, `BORN_UNFREE`, `FREE_RATE`, `PROTECT_OWN`, `WORK_YEARS`,
`LOSS_LAND`, `LOSS_SEA`.
