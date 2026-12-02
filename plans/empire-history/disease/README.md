# Disease: a layer across realms

Part of the [empire history design](../README.md). Status: **first ideas, 2026-11-25; a first form built 2026-12-02** (`v2/js/history/modules/disease.js`: the crowd
disease of people only, its outbreaks from crowds, spread over the barony graph and the sea lanes, a fat-tailed
severity with the virulence–transmission trade-off, hunger, fading immunity, and the people techs). Decided: disease is its own
layer, like [faiths](../religion/README.md), not a die roll inside stability.

> **Module:** disease. **Uses if present:** trade. **When absent:** no epidemics. See [modules](../modules.md).

Disease ignores borders. It lives where people are dense, travels where people travel (trade, armies, pilgrims) and
changes history out of all proportion: the Antonine and Justinian plagues weakened Rome, the Black Death remade Europe's
labour and lords. On a generated world it needs causes the world can trace: density, trade routes, climate and contact.

## What the layer holds

Per barony:

| Field | Meaning |
|---|---|
| Endemic load | Diseases that never leave (malaria in wet tropics, sleeping sickness where the tsetse lives): a steady cost |
| Immunity per disease | The share of people who survived it or were born among it; fades over generations without contact |
| Outbreak | A disease passing through now: share infected, share dying |

Per disease (rolled per world, named by the generator, like faiths):

| Field | Meaning |
|---|---|
| Reservoir | Where it comes from: dense towns with livestock (crowd diseases), wild rodents (plague-like), wet heat (fevers) |
| Spread | By contact (trade, armies), by vector (needs a climate), by water (towns without clean water) |
| Lethality | Share of the infected who die, without immunity |
| Immunity | Lifelong (smallpox-like: returns as a childhood disease) or none (plague-like: returns as waves) |

## Hosts and climate envelopes: people, herds and crops alike

Plagues, animal plagues, crop blights and locusts work the same way, so they share one table of **afflictions**. Each
has a **host** and two **climate envelopes**: where it lives, and where it can spread to. The envelopes are read
from the climate layer each world already has (warm months, wet months, dryness, with Köppen as the readable label),
so they work on any planet, not just Earth's map.

| Field | Meaning |
|---|---|
| **Host** | People, a kind of herd (cattle, horses, sheep and goats, camels), or a staple group (paddy, cool grains, warm grains, roots) |
| **Home envelope** | Where its reservoir lives and it never leaves (endemic): a vector's climate, a wild host's range |
| **Spread envelope** | Where an outbreak can travel: the same as home (it stays put), wider (it reaches warm humid lands), or anywhere people and goods go |
| **Carried by** | Contact (trade, armies, herds on the move), a vector (needs the climate), water (towns), wind and swarms |
| **Needs** | Crowds (crowd diseases), one staple grown everywhere (blights), a wet year after drought (locusts, rodent booms) |
| Lethality, immunity | As above; crops and herds have no immunity, only resistant breeds and varieties (a skill, slowly) |

**Archetypes**, rolled and named per world (a handful of each, not all):

| Archetype | Host | Home | Spreads to | Earth's models |
|---|---|---|---|---|
| Jungle fever | People | Wet tropics (Af, Am) | Nowhere else | Yellow fever, sleeping sickness |
| Marsh fever | People | Warm wet lowlands | Anywhere with enough warm months: seasonally into temperate marshes | Malaria (it reached the English fens and Rome) |
| Crowd pox | People | Old dense farming regions | Anywhere people are crowded enough | Smallpox, measles |
| Rodent plague | People | Dry steppe and mountain basins | Anywhere along trade, in waves | The Black Death |
| Flux | People | Towns without clean water | Towns, camps, sieges | Dysentery, typhus |
| Cattle plague | Cattle (and the people who live off them) | Steppe herds | Anywhere herds and armies go | Rinderpest |
| Fly belt | Cattle, horses | Wet tropics with tsetse-like flies | Nowhere else | Trypanosomiasis: it kept cattle and cavalry out of West and Central Africa |
| Rust or blast | One staple group | Where that staple grows | Its staple's lands, worst in wet springs or humid heat | Wheat rust, rice blast |
| Ergot | Cool grains, then people who eat them | Cool wet lands | Wet years in rye and barley country | St Anthony's fire |
| Locusts | Every crop | Hot deserts (BWh, BSh) | Neighbouring farmland, after a wet year in the breeding grounds | The desert locust across the Sahel, Arabia and India |

What this gives:

- **Some places are defended, some exposed.** A fly belt makes a land no herder or horse army can hold, which shapes
  [war](../war/edges.md) and ways of life; jungle fever is the "white man's grave" against invaders.
- **Endemic load feeds [population](../realms/population.md#attraction-why-people-come)'s `danger`**, so people avoid
  fever coasts unless the jobs pay (gold on a fever coast is the mining equation again).
- **Monoculture is risky:** a barony on one staple takes a blight in full, one with mixed crops loses a part.
- **Who reads it:** human afflictions belong to this module; herd and crop afflictions belong to
  [food](../realms/food.md#bad-years-and-shocks), which is core, so blights and locusts still run with disease off.

## New afflictions are rolled, from the place they start

New afflictions keep appearing during the history, as events, rather than all existing from the start. Each is rolled,
but **every roll is tied to a cause**, so they don't read as generic:

1. **Where first.** The odds of a new one are per place, from its conditions: crowds and livestock living together for
   long (crowd diseases), people pushing into wet tropics or steppe rodent country (spillover), one staple over a wide
   region (blights), a wet year after drought (locusts, rodent booms), a [climate shock](../world/shocks.md).
2. **What it is follows from where.** The birthplace picks which archetypes are possible: a crowd disease can't be born
   among foragers, a fly belt can't start on the steppe. The host, envelopes and way of travel come from that
   archetype, then each number is rolled inside its range.
3. **Severity is fat-tailed.** Most outbreaks are local and soon forgotten; a rare few are catastrophes. Real epidemic
   sizes follow a heavy tail, so a Black Death is rare but always possible.
4. **The trade-off keeps it honest.** A disease that kills fast spreads less, because the sick die before they travel
   (the virulence–transmission trade-off). So a roll can't give the worst of everything; the deadliest strains burn out
   and the ones that last are milder.
5. **It becomes part of the history.** It's named in the birthplace's culture ("the Sorrow of Varn"), with a year, a
   route and a toll in the chronicle. Afterwards it either fades, settles in as endemic, or returns in waves, and an old
   disease can throw a **new strain** that sidesteps the immunity people built up.

## How diseases appear

- **Crowd diseases need crowds.** A new one can appear only in a region where enough people live close together, with
  livestock, for long enough (McNeill, *Plagues and Peoples*, 1976; Diamond: the "civilised" disease pool). So the first
  big diseases appear in the oldest, densest farming regions, by cause rather than date.
- **Wild reservoirs** sit in the land: rodent plague in dry steppe and mountain basins, fevers in wet tropics. They
  spill over when people move in or trade passes through.
- **Climate shocks** raise the odds (a run of wet years after drought: rodent booms; hungry people after a volcanic
  winter, as with Justinian's plague in 541). See [climate shocks](../world/shocks.md).

## How it spreads

- Along **trade routes**, with the volume of trade: the same network as goods and techs. A world joined by trade is a
  world joined by disease (the Black Death along the Silk Road and the sea routes, 1346–1353).
- With **armies** (sieges especially) and with **pilgrims** to holy sites.
- **Vector diseases** spread only where the climate lets the vector live (from the climate layer: temperature, wet
  months), so they stay in their zone and act as an endemic load instead.
- **Flight spreads it.** When an outbreak hits a town, those who can leave do (the rich first, as in Boccaccio's
  Florence), so it reaches the countryside faster: a burst of [migration](../realms/population.md#migration-one-gradient-layered-frictions)
  against the usual pull of towns.
- **Too few hosts and it burns out.** A crowd disease with lifelong immunity needs a big enough connected population to
  keep finding new children to infect (measles needs a few hundred thousand; Bartlett, 1957). Below that it dies out
  and comes back only from outside; above it, it settles in as a childhood disease. So whether an outbreak fades or
  becomes endemic falls out of the region's people and trade, not a separate roll.
- **Three ways to stay:** a disease becomes endemic if it has (1) a **reservoir** outside people (mosquitoes,
  rodents, herds: malaria, plague in its steppe home), (2) **enough newcomers**: births or migrants in a crowd big enough
  (measles), or (3) a **slow course** that lets each host carry it for years (leprosy, tuberculosis). Spreading fast
  doesn't help on its own: a fast, deadly outbreak runs out of hosts and burns out. That's the virulence–transmission
  trade-off above, so over time diseases that stay tend to get milder.

## What it does

- **Kills people:** lethality × (1 − immunity) × hunger. **Hunger and plague go together:** the starving die more of
  what they catch (the Great Famine of 1315–1317 came a generation before the Black Death; how much it weakened people
  is debated), and the dead leave fields unworked, so a famine and an epidemic feed each other through
  [food](../realms/food.md)'s `hands`. A disease meeting a people that never had it (**virgin soil**) is far
  deadlier: when long-separated regions first trade, the side with the poorer disease pool suffers most (the Americas
  after 1492 lie past the era, but the mechanism is general).
- **Mood:** a shock to the people's meter in [stability](../realms/stability/README.md), sized by the share who died, half-life
  ~15 years; blamed on no one until a prophet names a target. **Scapegoats:** with religion or culture on, a great plague
  raises persecution of minorities (the pogroms of 1348–1349), a spike in mismatch and a push to migrate for those
  blamed.
- **Kills rulers, heirs and lords**: succession crises.
- **Labour scarcity:** after a big die-off, land per person rises; the people's lot rises above what they expect and the
  lords' spoils fall (Western Europe after 1347; the end of serfdom in the west, debated how much).
- **Endemic load** lowers `pop_cap` and slows growth where it sits, but **defends**: invaders without immunity lose
  armies to it (West Africa's fevers, Rome's malaria; whether malaria "protected" Rome is debated).
- **Prophets:** a great plague raises the chance of a prophet banner and of faith drift.

## Fighting back: techs per host, learned from losses

No separate medicine tree. Each host's techs live where that host lives, so they come and go with the right module:

| Host | Field | Lives in | Prevent | Recover |
|---|---|---|---|---|
| Crops | Food | Core ([food](../realms/food.md)) | Rotation and fallow, mixed planting, seed picked from the fields that held (resistant varieties), burning stubble | Organised locust hunts and egg digging (Song China), resowing from stores |
| Herds | Animals | Core (breeding is already there) | Isolating and culling sick herds, moving herds out of the fly and fever belts with the seasons, hardy breeds (N'Dama cattle tolerate the tsetse) | Animal healers (the Byzantine *hippiatrica*), restocking from the unhit |
| People | Disease | This module's branch | Clean water (aqueducts and cisterns are Building techs that count here too), latrines and sewers, burial away from wells, quarantine (Ragusa, 1377), lazarettos; variolation late | Nursing and hospitals (`collapse_resist`), herbal lore |

**Learned by exposure.** Each of these fields earns experience from **outbreaks suffered**, more the harder they hit
(like War, which learns more from losses). A realm that has lived through three plagues invents quarantine; one that
has never had one doesn't. That's how it went: Venice and Ragusa learned isolation from repeated plague, and sanitation
came after cholera kept killing in the crowded cities.

**Prevention beats cure** before modern medicine. Prevent techs cut spread and the odds of an outbreak taking hold;
recover techs give little, mostly fewer deaths among the sick who are cared for. A wrong theory can still work: miasma
(bad air) was wrong, but it got streets cleaned and swamps drained, so the tech doesn't need the right reason.

Kept small: three or four techs per host, each a plain multiplier on the afflictions table's numbers for its host.
**Decided 2026-11-26:** the effect is the tech tree's ordinary `modify`, with three stats (`outbreak_odds`,
`outbreak_spread`, `lethality`) qualified by the host and, optionally, the route the affliction travels by (the table's
"Carried by": contact, vector, water, wind, swarm). No new effect type:

```
Quarantine            modify outbreak_spread people −− contact
Latrines and drains   modify outbreak_odds people − water
Seasonal moves        modify outbreak_odds herds − vector        (out of the fly belts)
Locust hunts          modify outbreak_spread crops − swarm; modify lethality crops −
Marsh drainage        modify outbreak_odds people − vector       (fewer mosquitoes)
Hospitals             modify lethality people −
```

So a defence only helps against what travels its way: clean water does nothing for a plague carried by fleas, and
quarantine little for malaria. Animal husbandry as its own module (better breeds, horses for war, wool) stays a later
option; for now the Animals field carries it.

## Time

Outbreaks last a year or a few; the tick is a month ([time](../engine/time.md#time-a-month-per-tick-played-at-any-speed)).
Each month rolls new outbreaks from the risk (a rate per year, scaled by season) and spreads running ones along routes;
immunity fades in closed form. Rates per year, as everywhere ([stability's
rules](../realms/stability/README.md#rules-for-every-factor)).

## On the map

A disease view: endemic load as a fill, outbreaks as waves spreading along the routes on the timeline.

## Theories

William McNeill, *Plagues and Peoples* (1976): disease pools and civilisations; Jared Diamond, *Guns, Germs, and Steel*
(1997): crowd diseases from livestock (debated in its details); Alfred Crosby on virgin-soil epidemics. Named in the app
as one possible reading, not destiny.

## Still open

- How often new afflictions appear, and the shape of the severity tail.
- How often an old disease throws a new strain.
- ~~Which of the people techs the first version ships with~~ (decided 2026-11-26: all six, Herbal lore, Drains and
  latrines, Medicine, Schools of medicine, Hospitals and Quarantine, plus Marsh drainage so a vector has a defence; see
  [coverage](../tech/coverage.md#peoples-health-disease-modules-branch)).
- How strongly hunger raises lethality.
