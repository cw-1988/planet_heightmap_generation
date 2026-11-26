# The ~30 tradeable goods

Part of the [empire history design](../README.md). Goes into `goods.tsv`. The ~90 detailed names (Burgundy wine,
Ferghana horses, bog iron) are **flavour** on the map, listed in [livestock](livestock.md), [crops and wild
goods](crops.md) and [sources still to add](sources-to-add.md); they each belong to one of these goods.

> **Module:** goods and trade (with the other `economy/` files). **When absent:** contact by distance, stretched and thickened by the trade techs ([tech](../tech/README.md#how-techs-are-earned)); no tolls (they need trade's flow), no
> trade booms. See [modules](../modules.md).

| Category | Goods |
|---|---|
| Food | Grain, livestock, fish and sea goods, salt, oil and fruit, sugar and honey |
| Drink | Wine, ale and other brews (mead, cider, kumis, chicha, sake, palm wine, pulque) |
| Animals | Horses (breeds as quality), pack animals (camels, mules, yaks, llamas), elephants |
| Fibre | Wool, cloth (linen, cotton), silk, furs and leather |
| Luxuries | Spices, stimulants and medicines (tea, cacao, kola, coca, rhubarb, poppy), incense, dyes and alum, gems (diamonds, ruby, jade, pearls, coral, amber, lapis), animal luxuries (ivory, musk, ambergris, falcons) |
| Stone tools | Obsidian and flint (the Neolithic's metals) |
| Metals | Copper, tin, iron and steel, lead, gold and silver |
| Materials | Timber and naval stores (oak, cedar, teak, pitch, hemp), fuel (charcoal, coal, peat), stone and clay, pottery and glass, paper and parchment |
| Made for war | Arms and armour |

Tin stays apart from copper on purpose: it is scarce and bronze needs both, which drives early long-distance trade. Each
good names the tech that makes it exist (bronze needs bronze-working, silk needs silk-making).

## Properties every good carries (`goods.tsv` columns)

| Property | Why | Example |
|---|---|---|
| Value per weight (1–5) | How far it can travel | Spices, silk, gold cross the world; grain and stone stay local |
| Keeps (days / season / years / forever) | Rules out long trade | Fish rots unless salted; wine keeps, ale doesn't |
| Demand (everyone / elite / army) | Sets demand | Salt and grain for all; silk and spice for elites; iron and horses for armies |
| Strategic (y/n) | What realms fight over | Salt, silver, tin: monopolies and wars |
| Military edge | Links to [edges](../war/edges.md) | Horses → cavalry |
| Needs tech | When it exists | Bronze needs bronze-working |

Per source site: a **size and quality roll** → flavour names ("Ferghana horses", "a famous vintage", "poor bog iron");
quality can raise value a step.

## What the repo already has

Generate's States step already uses Evolution's geology and farming:

- **Deposits** (`v2/js/geology/deposits.js`): porphyry copper, epithermal and orogenic gold, massive sulfide, skarn,
  lead-zinc, tin-tungsten, IOCG, nickel-copper-platinum, native copper, kimberlite and placer diamonds, banded iron,
  laterites, enriched copper, gossan, placer gold and tin, salt (salt lakes, pans, old salt beds), ironstone, bog iron,
  coal, peat, wood, oil/gas/bitumen, flint, obsidian, jade, agate, pegmatite gems, emerald, ruby and sapphire.
- **Rocks** (`rocks.js`): young sediment, sandstone, shale, limestone, salt and gypsum, basalt, andesite, granite,
  slate, gneiss, shield, greenstone, ophiolite.
- **Aggregates** (`aggregates.js`): sand and gravel, desert sand, crushed rock, glass sand; river flow `q`.
- **Food** (`v2/js/farming/`): staples rice, wheat, maize, roots, herding, fish, wild; ways of life farming, herding,
  gathering.
