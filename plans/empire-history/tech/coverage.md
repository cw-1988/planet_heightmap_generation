# Tech coverage: every mechanic's hook, era by era

Part of the [tech tree](README.md). **Status: draft, 2026-11-26.** The grid the tech pass fills in.

The tree was built field by field, so the counts per field look balanced while whole purposes have no tech serving
them. This file turns it round: each row is a **purpose**, a hook some mechanic reads (a stat, an unlock, a defence),
and each cell names the techs that serve it in that era. An empty cell is either fine (nothing to serve yet, said why)
or a **gap**: a tech to add, with candidates from Earth.

## Scope

**In:** which purposes the techs serve, which eras have gaps, and candidate techs for each gap.
**Out:** the techs' own rows (the [era files](README.md)), their numbers (the pack), and whether a candidate goes in
(decided era by era in conversation).

## Rules

- [ ] **Every tech serves a purpose here, and every purpose names its techs.** A new mechanic that reads a stat or an
  unlock adds its row in the same change.
- [ ] **A gap is filled from Earth's record**, the way the era files are: named, dated, with where it was invented.
- [ ] **Core or module:** each row says where its techs live. A module's row goes when the module is off
  ([modules](../modules.md#each-module-brings-its-own-techs)).
- [ ] The pack checker ([`check-pack.mjs`](../engine/packs.md), one section of it) flags needs and unlocks that
  name no tech, edges no tech grants, and stats nothing modifies.

### Food and land (core)

| Purpose | Reads | Neolithic | Bronze Age | Iron Age | Castle era |
|---|---|---|---|---|---|
| Food tab chips | [food](../realms/food.md#the-potential-the-food-tab-already-has-it) | Cultivation (flood 1), Irrigation ditches (canals 1), Terraces | Canal irrigation (canals 2, flood 2), Raised fields | Water-lifting (canals 3), Chinampas | Fast-ripening rice |
| Other yield | `yield`, `pop_cap` | Cultivation, Fallow and manuring | Ard plough, Shaduf, Orchards and vines | Iron tools, Two-field rotation, Water mill | Heavy plough, Three-field rotation, Horse collar, Windmill |
| Storage | `storage`, food's stores | Pits and drying, Pottery, Granaries, Salt-making | Palaces, Palace stores | State granaries, Merchant ships (jars) | none needed (the earlier stores serve) |
| Crop defences | `outbreak_*`, `lethality` crops ([disease](../disease/README.md#fighting-back-techs-per-host-learned-from-losses)) | Cultivation (seed), Mixed planting, Fallow and manuring (stubble) | none needed (the Neolithic's serve) | Two-field rotation | Three-field rotation, Locust hunts |
| Herd defences | `outbreak_*`, `lethality` herds | Transhumance | Animal healing | none needed (hardy breeds left out: selection, not invention) | Warhorse breeding (horse medicine) |

- **Chips** (decided 2026-11-26, [food](../realms/food.md#the-potential-the-food-tab-already-has-it)): `unlock_chip
  <chip> [grade]`. Flood farming 1 ← Cultivation, 2 ← Canal irrigation; canals 1 ← Irrigation ditches, 2 ← Canal
  irrigation, 3 ← Water-lifting; terraces ← Terraces; raised fields ← Raised fields, Chinampas. Paddy fields (Wet rice until 2026-12-02) stays a yield.
- **Storage, crop and herd defences:** filled through the castle era (2026-11-26); ice houses and hardy breeds left out.

### People's health (disease module's branch)

| Purpose | Reads | Neolithic | Bronze Age | Iron Age | Castle era |
|---|---|---|---|---|---|
| Prevent | `outbreak_odds`, `outbreak_spread` people | none needed (villages too small to keep a crowd disease) | Drains and latrines, Medicine (keeping the sick apart) | Aqueducts, Cisterns (clean water), Marsh drainage (vector) | Quarantine (the lazaretto folded in) |
| Recover | `lethality` people | Herbal lore | Medicine | Schools of medicine | Hospitals |

- Variolation stays past 1450.
- Each route has a people defence (decided 2026-11-26): water (Drains and latrines, Aqueducts, Cisterns), contact
  (Medicine, Quarantine), vector (Marsh drainage). Without Marsh drainage, marsh fever could only be healed, and healing
  did little before modern medicine. No defence against plague's fleas: nothing pre-modern fought it that way;
  Quarantine covers it by contact.
- Medicine, Schools of medicine and Hospitals are one Recover ladder, `modify lethality people −` (they did
  `collapse_resist +` before). All three moved into the disease branch (2026-11-26): with no epidemics, healing does
  nothing. Aqueducts and Cisterns have `modify outbreak_odds people − water`.

### War (core)

| Purpose | Reads | Neolithic | Bronze Age | Iron Age | Castle era |
|---|---|---|---|---|---|
| Field edges | [edges](../war/edges.md) | Sling and mace (bows are known from the start) | Bronze weapons, Composite bow, Chariot warfare | Iron weapons, Heavy infantry, Cavalry, Horse archery, Early crossbow, War elephants, Camel saddle | Heavy cavalry, Crossbows, Longbows, Pike square |
| Armour | `defence` | Shields | Helmets, Bronze cuirass, Scale armour | Linen armour, Lamellar, Mail | Gambeson, Coat of plates, Brigandine, Plate armour |
| Siege | `siege`, siege edges | none needed (few walls) | Rams and ladders | Torsion siege engines | Counterweight trebuchet, Siegecraft |
| Walls and forts | `defence`, walls and castles, [fortifications](../realms/fortifications.md) | Palisade and rampart, Mudbrick walls | City walls, Ashlar masonry | Stone fortifications, Frontier walls, Cisterns | Motte and bailey, Stone keep, Concentric castle |
| Army size and kind | `army_size`, [army](../war/army.md) | Wheel (supply) | Bronze weapons | Iron weapons, Professional army, Census and tax | Feudal vassalage, Land for service, Decimal army and horde |
| Navy | navy edge, [the sea](../world/sea.md) | none needed | Plank ships | Triremes, Galleys | Greek fire |

- Fortifications' earth rampart is Palisade and rampart (decided 2026-11-26).
- The Supply edge comes from goods (grain, salt, pack animals), not a tech.
- **Elephant taming** (Bronze Age) served as a step only: War elephants needed it (the needs pass, 2026-12-02). It left
  with the other species the same day ([land](../land/README.md)).

### Transport and the sea (core)

| Purpose | Reads | Neolithic | Bronze Age | Iron Age | Castle era |
|---|---|---|---|---|---|
| Land reach | `trade_reach`, `expand_cost` | Sledge, Wheel | Bit and bridle, Donkey caravans, Spoked wheel | Roads, Breast-strap harness, Caravanserais | Horseshoes, Stone bridges, Grand canals |
| Sea legs | `sea_reach` (the open leg), `sail_km_per_day` | Dugout canoe, Outrigger canoe | Square sail, Plank ships, Wayfinding | Galleys, Merchant ships, Monsoon sailing, Harbours | Lateen sail, Sternpost rudder, Cog, Dhow, Junk, Voyaging canoe, Compass, Carrack |

- **Sea legs** (decided 2026-11-26, [the sea ladder](../world/sea.md#the-sea-ladder-hulls-and-aids)): hulls set
  `sea_reach` and `sail_km_per_day` in km; star lore, maps, the compass, charts and harbours multiply the leg.
- **Voyaging canoe** added (castle, legs of 4,000 km, 2026-11-26).
- **Dromedary** added (Iron, a hearth roll, 2026-11-26).

### Trade and money (core; the treasury's tools are its module)

| Purpose | Reads | Neolithic | Bronze Age | Iron Age | Castle era |
|---|---|---|---|---|---|
| Exchange | `trade_volume`, `trade_reach` | Gift exchange (from the start), Counting tokens | Weights and measures, Seals, Merchant colonies | Coinage, Markets, Trading colonies | Fairs, Merchant leagues, Bills of exchange, Sea insurance |
| Credit | `credit` | none needed | Loans at interest | Banking | Bills of exchange, Parliaments |
| Fiscal tools | [treasury](../realms/treasury.md#how-the-tech-tree-weaves-in) | Chiefdom | Weights and measures (tolls) | Coinage, Census and tax, Banking, Provinces | Paper money, Feudal vassalage |

- **Neolithic exchange:** gift exchange is a starting skill; the obsidian and shell routes (Anatolian obsidian ~8000 BCE) are what it does, so no tech.
- **Stoneware and glaze** (Bronze Age) serves as a step only: Porcelain and Cast iron need its hot kilns (the needs pass, 2026-12-02).

### Rule (core; religion and culture are modules; corruption, elite numbers and conviction are features)

| Purpose | Reads | Neolithic | Bronze Age | Iron Age | Castle era |
|---|---|---|---|---|---|
| Title tiers | [structures](../cultures/structures.md) | Elders and big men, Villages (tribe, to tier 5); Chiefdom (to tier 4), Nobility (to tier 3) | Kingship (the state, tier 2), Emperors | — | — |
| Structures | the vassal link | — | Scribes (appointed), Tribute | Provinces (appointed), Assemblies (league, elective) | Feudal vassalage, Land for service, Mining freedom (free holding), Civil service exams (bureaucratic), Merchant leagues, Decimal army (decimal) |
| Reach and gather | `admin_reach`, `gather` | Chiefdom, Counting tokens | Kingship, Writing, Knot records, Scribes, Palaces | Provinces, Roads, Relay posts, Census, Paper, Maps | Bills of exchange, Grand canals, Paper mills |
| Cohesion | `cohesion`, `collapse_resist` | Megaliths | Monuments, Law code, Divine kingship, Canal irrigation | Civic religion, Assemblies | Primogeniture, Great temples, Parliaments, Civil service exams |
| Corruption and rule | `corruption_growth`, `rule_bound` | none needed | Law code | Inspectors (treasury module) | Civil service exams, Double-entry bookkeeping |

- **Title tiers** (decided 2026-11-26): one ladder. The state is the king tier; writing and records make it last
  (`admin_reach`, `gather`), they don't gate it. Tribe and chiefdom name realms below tier 2.

### Scholarship (core)

| Purpose | Reads | Neolithic | Bronze Age | Iron Age | Castle era |
|---|---|---|---|---|---|
| Scholarship odds (its own field only; decided 2026-11-26) | `scholarship` | none needed | Writing, Mathematics | Alphabet, Paper, Libraries | Hindu-Arabic numerals, Universities, Paper mills, printing |
| Spread | `spread` | none needed | Writing | Alphabet | Woodblock printing, Movable type |

### Ways of life (core)

Unlocked today: farming, herding, steppe nomads, desert nomads, island seafarers, Arctic hunters. [Ways of life](../cultures/ways-of-life.md)
names about fifteen. Most (river-valley, maritime cities, temperate kingdoms, fjord raiders) come from the ground and
the techs already held, not one tech. The Arctic hunters are the one that plainly needed a tech: Kayak and toggling
harpoon (castle, the Thule ~1000 CE; added 2026-11-26).

### Module branches

Corruption, elite numbers and conviction became features (2026-11-26, [modules](../modules.md#features-that-were-modules)):
Inspectors moved to the treasury; elite numbers rides on Primogeniture (`elite_growth −`) and Civil service exams
(`elite_posts +`); office sales stays the treasury's `sell_offices` response.

| Module | Branch techs [modules](../modules.md) names | In the era files |
|---|---|---|
| Religion | — | None (decided 2026-11-26): recitation and scripture are doctrines, gated by Chiefdom and Writing |
| Clergy | — | None (decided 2026-11-26): councils, orders and monastic lands are its actions, gated by core techs |
| Culture | Written standard, chancery language, translation schools | Chancery standard (Iron), Translation schools (castle) |
| Trade | Consulates | None (decided 2026-11-26): the trade techs stay core; the merchant quarter abroad (*funduq*, *fondaco*, *Kontor*) folded into Merchant colonies and Merchant leagues |
| Treasury | State debt, audits and a censorate | Funded public debt (castle, 2026-11-26); Inspectors (Iron, moved in with corruption, 2026-11-26); Banking's `debt` stays core (it also raises `trade_volume`) |
| Disease | The people's health rows above | Filled (2026-11-26): Herbal lore, Drains and latrines, Medicine, Schools of medicine, Marsh drainage, Hospitals, Quarantine |

## Needs clarifying

- The core is filled through all four eras, with their markers (2026-11-26), and so are the module branches
  (2026-11-26). Nothing left in the gap pass; new mechanics add their rows as they come.

## Data

| File | Columns |
|---|---|
| `techs.tsv` | The `module` column carries a row's module; this grid is a doc, not data |
