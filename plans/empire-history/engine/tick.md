# The history engine

Part of the [empire history design](../README.md). What happens, in order; the phases and
cadences are in [modules](../modules.md) and [time](time.md).

## The history engine, per tick

- **Climate shocks:** roll this tick's eruptions from the world's volcanoes and step the slow warm-cold swing; shift
  each barony's growing season and yields (see [shocks](../world/shocks.md)).
- **Grow:** realms gain baronies two ways only: settlers founding a village that joins its mother realm if within reach
  ([a new village and its mother](../diplomacy/vassals.md#a-new-village-and-its-mother-core)), and war
  ([why wars start](../war/causes.md#why-wars-start-pressure-that-builds-in-peace)). Distances are
  [travel](../world/sea.md#what-a-step-costs-city-sizes-haul-opened-by-tech-core-decided-2026-11-28), not terrain cost.
- **Produce and trade (every era):** goods from sources and recipes; how far a good goes is set by its value per weight
  and how long it keeps, times the realm's trade reach from transport techs.
- **Research:** experience per field from what the realm did this tick (learning by doing); then a keyed roll per tech
  on the realm's frontier, likelier with practitioners, experience and contact ([how techs are earned](../tech/README.md#how-techs-are-earned)).
- **Faiths spread, drift and split:** across realm borders, along trade, from rulers and by conquest; clergies hold
  councils or call holy wars.
- **War:** odds from edges, measured against the enemy's edges and counters; forts and terrain for the defender.
- **Hold together or break:** each barony carries two mood meters from −100 to +100, the people's and the lords' (see
  [stability](../realms/stability/README.md)). Each input (food, health, taxes, war, spoils, distance, faith and culture) counts
  against what people have come to expect, so sudden change hurts and old burdens don't; bands make events likely
  (festivals and growth when content; crime, riots and revolts when not), and blame and banners (claimants, culture,
  faith, prophets) decide against whom and who rises; a treasury (see [treasury](../realms/treasury.md)) gathers taxes by
  structure, borrows and debases once techs allow, and can spiral from war debt into revolt; every title has a holder
  with an age, a dynasty and 1–2 traits (no actors yet), and successions come as a yearly chance shaped by the law and
  the traits; then by the realm's structure (see [structures](../cultures/structures.md)): split inheritance, rebel
  governors, sons dividing a steppe empire, tributaries revolting, overextension (distance from the capital).
- **Cultures drift:** on the same engine as faiths; peoples split into new ones, and rulers outnumbered by the people
  under them assimilate (see [cultures](../cultures/README.md)).
- **Chronicle, frames and keyframes:** events are written as structured records, a film frame is kept every month (as what changed) and a
  keyframe whenever enough compute has passed (see [playback](playback.md)).
