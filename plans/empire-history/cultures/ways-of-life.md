# Ways of life and how tightly the land binds them

Part of the [empire history design](../README.md). Goes into `cultures.tsv`.

At the extremes the land decides the way of life; in the temperate middle, history and chance decide (feudalism in both
France and Japan, bureaucratic empires in both China and Rome). The steppe reliably gives steppe *nomads*, not an
empire: that took a unifier. A steppe with no wild horses gives no steppe nomads at all.

| Way of life | Needs | Historical flavours | How tightly bound |
|---|---|---|---|
| Steppe horse nomads | Big grassland (BSk, cold steppe), horses | Scythians, Xiongnu, Huns, Turks, Mongols | Very tight |
| Desert camel nomads | Hot desert with scattered oases, camels | Bedouin, Tuareg | Very tight |
| Rich foragers | Rich coasts and salmon rivers, no farming needed | Pacific Northwest, Calusa, Jōmon, Natufians | Tight |
| Arctic hunters and herders | Tundra, sea ice, reindeer | Inuit, Sámi, Nenets | Very tight |
| Island seafarers | Scattered islands, warm seas | Polynesians, Austronesians | Very tight |
| High Andean | Tropical high mountains, llamas, terraces | Inca, Tiwanaku | Tight |
| River-valley states | One big river through dry land | Egypt, Mesopotamia, Indus | Tight (Wittfogel's irrigation theory is contested) |
| Sahel horse empires | Savanna next to desert, horses (tsetse stops them further south) | Mali, Songhai, Kanem | Tight |
| Maize civilisations, no draught animals | Tropical highlands and lowlands, no horses or oxen | Aztec, Maya | Tight |
| Fjord sea-raiders | Poor rocky farmland on the sea | Norse | Medium |
| Mountain confederacies | Steep valleys easy to defend | Swiss, highland Scots, Afghan tribes | Medium |
| Maritime trading cities | Good harbour, poor hinterland | Venice, Phoenicians, Swahili coast | Medium |
| Temperate farming kingdoms | Mixed farmland, forest, rivers | France, England, Japan, China, the HRE | Loose |

## How the generator uses it

1. The biome sets each barony's **mix** of ways of life (foragers, farmers, herders: counted per barony, see
   [population](../realms/population.md#people-by-way-of-life-foragers-farmers-herders)). At the extremes the mix is
   nearly pure (the steppe herds, the tundra hunts); in the middle it's a real mix. A way of life is how a place
   feeds itself, not who its people are: one culture can live several ways at once (decided 2026-11-26).
2. A culture's **dominant** way of life (by people) narrows its flavours from the table above; the seed picks one.
3. Ways of life can also be unlocked by techs (cultivation → farming, riding → steppe nomads, outrigger canoe → island
   seafarers): see [the tech tree](../tech/README.md).
4. Conquerors slowly adopt the conquered's ways (steppe rulers in farming land), giving mixed and inherited cultures.
   With the culture module on, the culture itself drifts, splits and assimilates: see [cultures](README.md).
