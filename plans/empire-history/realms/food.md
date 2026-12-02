# Food: from what the land could feed to what people eat

Part of the [empire history design](../README.md). Status: **first ideas, 2026-11-25; core, one version, decided 2026-11-26.** [Population](population.md)
asks every place for food; [stability](stability/factors.md#famine) turns a shortfall into mood, deaths and revolts. This file
is the step in between.

> **Core:** the harvest from the Food tab's potential, skill per staple, bad years, stores, the shortfall and its
> effects. **Uses if present:** trade (grain from the market), climate shocks, disease (hands), treasury (state
> granaries); cash crops on the same land (below).

## Where it stands

| Piece | Status | Missing |
|---|---|---|
| Potential from the Food tab | **Proposed**; chips from techs **decided 2026-11-26** (`unlock_chip`, with grades) | Grade numbers |
| Skill per staple | **Proposed** | Learning and fading rates |
| Bad years and shocks | **Built 2026-12-02:** the weather's yearly swing by region and barony (`food.js`); shocks (blight, locusts, animal plague) still **proposed** (also in [stability](stability/factors.md#famine)) | Shock odds; the swing from the Food tab's `seasonRisk` (today by climate kind) |
| Stores | **Built 2026-12-02:** one store a barony, filled from good years, rot by climate, storage techs (`food.js`); need-driven experience, raids and state granaries still **proposed** | Rot rates measured |
| Getting food to people | **Proposed** | How hard prices bite |
| Seed and herds | **Proposed** | Recovery times |
| Cash crops | **Decided 2026-11-26:** land follows the margin above a safety floor | `r_land`, `SAFETY_FALL`, `SAFETY_MAX` |
| Core or slot | **Decided 2026-11-26:** core, one version, in every preset (below) | — |

### Food is core, in one version (decided 2026-11-26)

- [ ] **Every preset runs this model**, Lean included. Population's growth caps, famines and migration pull all read
  it, so a world without it has no cause for its famines.
- [ ] **The skeleton's stub is its first slice:** land capacity × farming ([build](../build.md)), deepened in the food
  and population phase. The pieces above come in one by one, each switchable as a feature where it has an Off.
- [ ] **What stays outside:** grain bought on the market is trade's, epidemics' toll on hands is disease's, weather
  shocks beyond the regional roll are climate shocks', state granaries are the treasury's: the "uses if present" above.
- [ ] Not chosen: a slot with a simple famine roll for Lean (two food models to keep in step, everything downstream
  tuned twice, and Lean's famines without a cause the world can trace), or splitting harvests from grain trade and
  prices (moves half of this file into the trade module for little gain).

## The potential: the Food tab already has it

The Food tab works out, for every place, what the land **could** feed before industry: farmland from soil, ground and
growing season; the **staple** it would live on best (paddy grains, cool-season grains, warm-season grains, roots and
tubers, livestock, fish or wild foods); the **way of life** (farming, herding, gathering); and **People**, how many it
could feed. Its **techniques** (flood farming, canals, terraces, raised fields) are chips switched on or off, and the
rain-fed harvests already carry a failure risk (`seasonRisk`).

So the history doesn't invent yields. Each barony reads the tab's People **with the techniques its realm knows**: the
tech tree switches the chips per realm instead of the user switching them for the whole map. A realm without canals
farms Mesopotamia by rain alone and feeds a fraction of what it later will.

**Decided 2026-11-26: techs switch chips with `unlock_chip <chip> [grade]`.** The chips with a reach (canals, flood
farming) come in three grades, because a village's ditches don't water what a state's canals do; the highest grade a
realm knows wins. The potential is worked out once per chip and grade and cached, so a realm reads it, never recomputes
it.

| Chip | Grade | Unlocked by | Earth |
|---|---|---|---|
| Flood farming | 1: planting the wet margin as the flood falls | Cultivation | Recession farming on every floodplain |
| Flood farming | 2: basins that hold the flood | Canal irrigation | Egypt's basin irrigation |
| Canals | 1: ditches a village digs | Irrigation ditches | Mesopotamia ~6000 BCE |
| Canals | 2: canals a state keeps | Canal irrigation | Sumer, Egypt |
| Canals | 3: water lifted onto higher ground | Water-lifting (later Grand canals) | The shaduf's heirs: the noria, the sakia |
| Terraces | — | Terraces | Andes, China, Levant |
| Raised fields | — | Raised fields, Chinampas | Lake Titicaca; the Valley of Mexico |

```
for a chip with a reach, at grade g:
    reach_km    = the tab's reach (canalKm, floodKm at the river's discharge) × GRADE_REACH[g]
    hand_height = the tab's height above the river (canalHandKm, floodHandKm)   × GRADE_HEIGHT[g]
GRADE_REACH  = [~0.2, 1, ~1.5]     // grade 2 is the tab's own numbers; placeholders for the pack
GRADE_HEIGHT = [~0.5, 1, ~2]
```

Wet rice, plough, rotation and the rest stay `yield` modifiers on top (the harvest below): they make a field give more,
not water more land.

## The harvest

```
harvest = potential(known techniques, way of life)
        × tech       (other farming techs: plough, rotation, better seed)
        × skill      (how well these people know this land, below)
        × hands      (enough workers for the fields; drops after a plague or heavy levies)
        × (1 − damage)   (war, a scorched march, a blight)
        × weather    (this year's roll, below)
```

## Skill: knowing the land

Farming is learned by doing, like the workshop skill in the [tech tree](../tech/README.md#learning-by-doing), and it
belongs to a kind of land. Each barony keeps a **skill per staple** (paddy, cool grains, warm grains, roots, herding,
fishing):

- **It rises with use** along the learning curve (fast at first, flattening out) and **fades when unused**.
- **It lives in the people, not the realm.** Herders who take farmland start as poor farmers and get better over
  generations; settlers bring their skill with them; a conqueror who leaves the farmers in place keeps their skill.
- **It spreads over the fence**, slowly, from neighbouring baronies that farm the same staple, and faster with
  migration, so the tech tree's catch-up has a local counterpart and nobody stays bad for long.
- **New land is the harshest test:** colonists moving to a different staple (cool grains to the tropics) start low,
  which is one reason early colonies starved.

## Bad years and shocks

- **Weather:** a yearly roll per **region** plus a smaller local one, because droughts and wet summers hit whole regions
  at once (so the neighbours often can't help). The swing grows with how variable the rain is (the tab's `seasonRisk`,
  semi-arid land and the monsoon's edge); watered land and mixed crops swing less.
- **Shocks that belong to food:** blight, locusts (in the dry belts), animal plague (rinderpest emptied herds), each with
  a host and a climate envelope from the shared [afflictions table](../disease/README.md#hosts-and-climate-envelopes-people-herds-and-crops-alike), and the
  [climate shocks](../world/shocks.md) (volcanic winters, cold centuries).
- **Human plague belongs to [disease](../disease/README.md)** and reaches food only through `hands`: fewer workers,
  but fewer mouths too.

## Stores

**Need drives storing, not surplus.** Storage is a hedge, so it's invented where food comes and goes: a long winter, a
dry season, harvests that swing. Foragers in seasonal lands stored (the Natufians, salmon-drying peoples of the
northwest coast, the Jōmon) while those with food all year round mostly didn't (Alain Testart, 1982). A surplus is only
the **gate**: there has to be something left over to keep.

- **Storage experience** (part of Food) is earned from `seasonality × swing × min(1, surplus share)`: the months the
  growing season leaves empty (from the Food tab), the size of the yearly swing, and whether anything is left over.
  Storage techs (pits, granaries, sealed jars, drying, salting, smoking) get cheaper with it, like every other field.
- **The climate sets how well food keeps:** a share **rots** each year, fastest in hot, wet lands and slowest in cold or
  dry ones. Drying is easy in dry air; salting needs **salt** (a good, so it ties to trade); cold keeps on its own.
- Each barony keeps a **store** in years of need: surplus goes in, rot comes out, and techs raise how much keeps.
- **State granaries** (with the [treasury](treasury.md)): a realm buys in good years and sells or hands out in bad ones
  (China's "ever-normal" granaries; Joseph's seven years in Egypt as the story everyone knows). They cost money.

**Why it doesn't run away.** Storing has its own brakes, so it's a buffer, not a positive feedback loop:

| Brake | What happens |
|---|---|
| Growth eats the margin | Stores let more children live, people grow towards the cap, and the buffer per head shrinks again (Malthus) |
| Stores are a target | Grain can be taxed, requisitioned and raided: granaries are what chiefs and lords first took control of, so a full store raises taxes and raids |
| Rot | Keeping more costs more, and a hot wet land can't keep much whatever it knows |
| Corruption | Officials skim state granaries |

So stores carry a barony through one bad year, rarely three in a row, and they shift the people they protect towards
needing them.

## Getting food to people

Amartya Sen (*Poverty and Famines*, 1981) showed that many famines happened while food was still there: prices spiked,
the poor couldn't buy, those who held grain kept it, and roads were cut. So a shortfall isn't only the harvest:

```
available = harvest + stores + imports within the market's reach (at the haul cost)
          − exports, requisitions and hoarding
shortfall = need − available, felt most by those who must buy (towns, jobs places, the poor)
```

- Imports use the same food reach and haul cost as [population](population.md#growth-two-caps-land-and-jobs):
  rivers and sea bring grain far, carts barely.
- **Lawlessness and war cut the roads,** so a famine is worst where order has failed.
- **Hoarding** grows with corruption; a lord's or the crown's requisition for an army takes food away first.
- Towns and jobs places feel a shortfall first, since they buy everything they eat.
- **Prices spike where grain is short** ([scarcity premium](../economy/trade.md#scarcity-premium-prices-rise-in-a-shortage-never-fall-below-base-core),
  decided 2026-11-26), so the poor afford less and rich hubs outbid poor ones: grain can leave a hungry countryside.

## The seed trap

Starving people eat their **seed grain** and slaughter their **draft animals and herds**. A share of a deep shortfall
comes out of next year's potential: fields go unsown, and a herd takes years to breed back. That's how one bad year
becomes three, and why herders fall harder than farmers once their animals are gone.

## What it feeds

| Into | What |
|---|---|
| [Population](population.md) | Deaths from hunger; emigration as attraction falls; growth only with food to spare |
| [Famine on the meters](stability/factors.md#famine) | The people's food modifier from available against need; the fading famine shock |
| [Lawlessness](stability/order.md#the-watch-and-lawlessness) | Need rises; people on the roads |
| [Treasury](treasury.md) | Taxes fall with the harvest; state granaries cost money |
| [War](../war/edges.md) | Armies eat; a march takes food and leaves damage |
| [Tech](../tech/README.md) | Food experience, more under pressure (Boserup) |

## Cash crops: land follows the margin, above a safety floor

**Decided 2026-11-26.** Wine, olives, dates, sugar, cotton, tea, dyes, incense and the other [crops](../economy/crops.md)
are **goods**, not the staple, and they grow on land that could grow it. How much land each gets is the
[workshop rule](../economy/production.md#workshop-capacity) applied to fields, with a floor that keeps people fed:

```
yearly, per barony B, per cash crop C whose source site lies in B and whose tech is known:
    gain(C)   = (sell(C) at B's hub − haul) × yield(C) per km²                  // what a km² of C earns
    keep(C)   = staple yield per km² × food_price at B's hub                    // what the grain it displaces is worth
    margin(C) = (gain(C) − keep(C)) / gain(C)
    land(C)  += r_land × land(C) × margin(C)        // grows if it beats grain, shrinks if not; a small seed to start
    land(C)  <= suitable land for C in B             // the source site's size

the safety floor:
    staple land >= the land that feeds SAFETY(B) × B's people from the barony's own fields
    SAFETY(B)  falls by SAFETY_FALL a year while grain bought at B's hub arrived in full    // trust in the market
               jumps to SAFETY_MAX after a famine in B, or when B's grain route is cut     // memory of a shock
    cash crops share what is left, the best margin first
```

- [ ] **Specialisation comes out of the margin** (Ricardo's comparative advantage; von Thünen's rings, with dear cash
  crops near the city and on cheap water routes). A wine coast, a sugar island or a cotton delta grows where the land
  suits and the buyers are within reach.
- [ ] **A specialised barony buys its grain** at its hub, like a [jobs place](population.md): it is exposed to the
  market. Athens on Black Sea grain, Rome on Egypt's: cut the route, or blockade the port ([the sea](../world/sea.md)),
  and it starves.
- [ ] **Safety first** (Lipton 1968; Scott, *The Moral Economy of the Peasant*, 1976): households keep enough staple to
  survive a bad year before they plant for sale. The floor sinks only as the market proves reliable, so a region
  specialises slowly over decades and pulls back after a shock. Where it went too far, the shock is a famine: that's when
  monocultures were hit hardest.
- [ ] `SAFETY` is one remembered number per barony, like the expectations in [stability](stability/meters.md).
- [ ] **Salt needs nothing new:** a good everyone wants, the salting recipe and herds need it, so salt pans and salt routes
  become things worth owning and taxing (the *gabelle*, the Salt Road).
- [ ] Cash crop land and staple land come out of the same farmland in the Food tab's potential; wild land and grazing
  stay as [population](population.md#people-by-way-of-life-foragers-farmers-herders) sets them.
- [ ] Scale invariant: everything counts km² and people, never cells.

## Still open

- `GRADE_REACH` and `GRADE_HEIGHT`, and which other techs scale the harvest.
- The staples skill is kept for, and its learning, fading and spreading rates.
- Region size for the weather roll; odds of blight, locusts and animal plague.
- Rot rates; how many years a granary holds is `cap[b]` in [production](../economy/production.md#the-money-loop).
- How much of a deep shortfall eats next year's seed, and how fast herds recover.
