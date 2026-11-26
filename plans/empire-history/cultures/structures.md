# How a realm holds together (structures)

Part of the [empire history design](../README.md). The structure decides how a realm grows and how it breaks, which
matters more to the simulation than the title names. Each [culture flavour](titles.md) has a default structure, and
[techs](../tech/README.md) can unlock others (`unlock_structure`).

## Before states

| Tier | Size | Led by | Notes |
|---|---|---|---|
| Band | Dozens | No fixed leader | Hunter-gatherers in baronies not yet switched on |
| Tribe | Hundreds to a few thousand | Elders, big men | Farming villages linked by kin |
| Chiefdom | Thousands to tens of thousands | A hereditary chief | Needs a stored surplus; redistributes it |
| State | — | A king and officials | The king tier (tier 2), unlocked by Kingship; writing or a record (the Inca quipu) makes it last and reach far |

Band → tribe → chiefdom → state is Elman Service's typology, a known simplification: real societies didn't always climb
it in order, and some went back down. Collapse can step a realm down a tier.

**One ladder (decided 2026-11-26).** Service's names aren't a second ladder beside the [title tiers](titles.md); they
name what a realm is called below tier 2. A tribe holds at most a barony-sized realm (tier 5), a chiefdom up to the
duke tier (tier 3), and a **state** is the king tier, unlocked by Kingship (the emperor tier by Emperors). Writing and
Knot records don't gate it: they raise `admin_reach` and `gather`, so a state with records lasts and reaches further.
Kongo, Benin, Buganda and Great Zimbabwe were states without writing; the Inca ran one on the quipu.

## State structures

| Kind | Land held by | Grows by | Breaks by | Examples |
|---|---|---|---|---|
| Feudal, hereditary | Inheritance | Marriage, conquest | Split inheritances, rebel vassals | English, French, German, Spanish |
| Appointed, bureaucratic | Governors rotated by the court | Conquest, then provinces carved out | A dynasty collapsing, governors breaking away | Chinese, Byzantine, Roman, Inca |
| Land for service | Grants that aren't inherited, given for soldiers | Fast conquest paid in land | Grants turning hereditary over time | Ottoman timar, Mughal jagir, Islamic iqta |
| Decimal / steppe | Units counted in men (10, 100, 1,000, 10,000) | Very fast and very wide | Split among sons at the ruler's death | Mongol, Turkic, partly Inca |
| Tribute hegemony | Local rulers keep their seat and pay tribute | Threat and tribute | Tributaries revolting | Aztec, Maya, early Mali |
| Elective / assembly | Elected ruler, strong nobles or assemblies | Slowly | Weak centre, factions (but hard to conquer outright) | Polish, Norse |
| City-state league | Each city rules itself, allied for trade or war | Colonies, alliances | Rival cities, a stronger outsider | Greek poleis, Hanseatic League, Swahili coast |

## The same tree, held in different ways

Nearly every state nests small units into bigger ones, which is why one [title ladder](titles.md) of six tiers fits
cultures this different. What changes between structures is **how each link in the tree is held**, so the simulation
keeps **one title tree for everyone** and stores a small record on every **link** (vassal → lord), not on the realm.

| Field | Values | What it drives |
|---|---|---|
| **Tenure** | Inherited, appointed, life grant, elected, tribute, ally | How the lords' meter weighs loyalty to the lord against their own line; what a revolt looks like (a vassal's war, a governor breaking away, a tributary stopping payment) |
| **Split at death** | To one heir, among the sons, back to the lord | [Succession](../realms/stability/succession.md#succession): partible splits fragment realms, a return keeps them whole |
| **Unit basis** | Land, or headcount | Land: the barony's borders come from the terrain. Headcount: units are sized by people (10, 100, 1,000, 10,000) and redrawn as they grow or shrink |
| **Seat** | Fixed with a lineage bonus, court-assigned, mobile | The [seat score](../realms/population.md#seats-of-the-higher-titles): appointed seats have no lineage term, mobile seats follow the pastures |

How the structures above fill it in (defaults; each link can differ):

| Structure | Tenure | Split | Basis | Seat |
|---|---|---|---|---|
| Feudal, hereditary | Inherited | One heir or sons, by culture | Land | Fixed, lineage |
| Appointed, bureaucratic | Appointed, rotated | Back to the court | Land | Court-assigned |
| Land for service | Life grant | Back to the lord (drifts to inherited) | Land | Fixed, weak lineage |
| Decimal / steppe | Appointed or inherited | Among the sons | Headcount | Mobile |
| Tribute hegemony | Tribute (the local ruler keeps his seat) | The local rule's own | Land | The local ruler's |
| Elective / assembly | Elected at the top, inherited below | Elected | Land | Fixed |
| City-state league | Ally | — (each city keeps its own) | Land | Each city |

**Why on the link and not the realm:** real empires mixed them. Rome ruled its core through appointed governors and
its edges through client kings who paid tribute; the Mughals held some land as *jagir* grants and left Rajput rajas in
place as tributaries. A conquest can add a link of any tenure: annex and appoint, or leave the old ruler and take
tribute.

**Drift is a roll**, like the other choices: life grants turn hereditary when the centre is weak (the *iqta*, the
Frankish *benefice*), appointed governors entrench when terms stretch, a tributary is annexed when the centre is strong.
Each roll changes one link's tenure; techs and culture shift the odds.

**In the data:** the culture flavour gives each tier a default link record (`titles.tsv` or a `structures.tsv`), techs
unlock other tenures (`unlock_structure`), and a missing tier on a ladder (no Norse emperor, no Ottoman king) is simply
skipped.
