# The empire history's change log

Every change to how the history runs gets an entry, newest first. Each entry says **what changed**, **what we saw**
that made us change it (measured, with the seed and the years), and **what it tells us**: the lesson about how real
realms worked that the model had to learn. A change made only to measure says so.

The numbers are from Generate's world on seed 2 (about 48,000–52,000 baronies), the pack's defaults, unless an entry
says otherwise. Phase 1's numbers are placeholders: the shapes matter, not the exact counts.

---

## 2026-12-02

### The load waits for each step, not for quiet time (the page, not the rules)

**What changed.** No rule. On load the history starts once the world is built, its picture painted and the page has
drawn three frames in a row without a stall (it waited for 1.5 s without one), and its helpers and simulation once the
page has taken the baronies and drawn three frames in a row after them (it waited 1 s).

**What we saw.** Owner: "dont do a senseless waiting, but wait until its ready for the next step".

**What it tells us.** Nothing about realms: one thing after another is about order, and a step is ready when the one
before has been drawn, not after a set time.

### The map's colours over the living only (the page, not the rules)

**What changed.** No rule, and the same colours, flags and patterns (checked old against new over 60 draws of a
synthetic history). The realms' colours, their flags, the Cultures layer's grounds and the census go over the realms
holding land now, not every realm ever made, keeping their realm-sized arrays between draws; flags looks at each
neighbouring realm once, not once for every border edge it shares; a new people's pattern compares the middles of the
living peoples with a pattern by the cosine of the angle (no arc cosine for every pair), the baronies' seats worked
out once.

**What we saw.** Seed 2 around 4500 BCE, the frame meter: a whole draw 265 ms (flags 76, peoples 75.5, map 41.6, realm
colours 37.8, census 12.5), once a second; the page at 45 frames a second with a 265 ms hitch each second.

**What it tells us.** Nothing about realms: the dead outnumber the living many times over by then, and anything drawn
each time has to scale with the living.

**Then.** Peoples fell to 4 ms and the census to 3, but flags (62), realm colours (40) and people colours (16) barely
moved: each walked every barony's edges, looking each neighbour up in arrays as long as every realm ever made. Now one
walk a draw (`bordersOf`) lists which living realms border which, and colours and flags work from those lists; people
colours the same over the peoples. Old against new on 51,000 baronies and 2 million realms ever made: realm colours and
flags 24.9 ms → 5.0 ms, the same output.

### The pace read honestly (the page, not the rules)

**What changed.** No rule. The status's "ms a month" is the years the history thread sent over the last 30 seconds,
with a century's time beside it; it was the time since the baronies were cut over every month reached, which after
going on from a kept run counted the kept months (read from the browser in seconds) as simulated now. The frame meter
counts the frames over 50 ms, and shows the history's parts per draw (with how many draws a second) instead of spread
over all frames.

**What we saw.** Owner: "it says it only takes 2.4 ms a month to simulate but it definitely takes longer", and the meter
read smooth while the globe was not: a ~100 ms draw every fourth frame averaged to ~25 ms a frame.

**What it tells us.** Nothing about realms: a pace has to be measured over what was done now, and a stall has to be
counted, not averaged.

### The map drawn by its cost (the page, not the rules)

**What changed.** No rule. While the map moves on by itself, the page draws it again no sooner than four times what the
last draw took (and at most every 150 ms, as before). Following the history as it was built, it was drawn on every frame:
the 150 ms gate held only while playing. The frame meter (Shift + F) now times the history's parts.

**What we saw.** Seed 2 around 4500 BCE: the page at 10 frames a second, the history 97 ms a frame (slowest 177 ms).

**What it tells us.** Nothing about realms: the map's cost grows with the history (its realms, peoples and chronicle),
so how often it is drawn has to follow what it costs, not a fixed clock.

### Memory: the film packed and handed on, the checks small (engine/memory.md)

**What changed.** No rule: the same history, bit for bit. How the run is held:
- The history thread lets go of the land once the baronies are cut, and of the film once the page has it (and, keeping,
  the browser too): `trimFilm`. It held the whole film for the run beside the page's copy.
- The page keeps the film packed (`film-store.js`): centuries of months as byte arrays, each change two varints (its
  kind and the gap from the last barony or realm of that kind; its value as the gap from the last value). It was two
  ints, 8 bytes, in one list grown by copying.
- The page's map checks keep each field at its width (moods and epidemics a byte, peoples two bytes), the lieges only
  for the realms made, and thin out: every century in the last thousand years, every five centuries before.
- The techs watched for the readout are one int each, chained per realm, not a JS array per realm.
- A kept run's film loads into arrays made once (its size now kept with it), not joined from all its parts at once.
- `window.orogenHistory.memory()` reads what the page and the history thread hold, by part.
- Then: the page's old centuries of film deflated (`CompressionStream`) and unpacked again when scrubbed to; a
  checkpoint kept field by field rather than after a copy of the whole state; the worker's yearly records let go once
  kept; lists and the realm table grown by half, the realm table straight into shared memory with helpers.

**What we saw.** The tab ran out of memory about 3,000 years short of 1450 CE on the 1.4M-cell world. Not measured
since: `memory()` is there for the next long run. On made-up months the packed film took 5.9 bytes a change against 8
(random baronies and values, the worst case; a real film's changes run in barony order and should pack tighter).

**What it tells us.** Nothing about realms; about the engine, that what grows with the years must not be held twice.

### Disease: the crowd disease of people

**What changed.** The disease module was an empty hook (off). Now a first form of disease/README.md runs every 3
months (`modules/disease.js`, on by default): one archetype, the crowd disease of people.
- **Starting:** a barony crowded past `CROWD_DENSITY` (20 a km²) starts an epidemic with yearly odds `OUTBREAK_RATE`
  (0.2%) × (density ÷ 20 − 1) × its holder's `outbreak_odds` techs. Its lethality is rolled fat-tailed, `LETHALITY`
  (5%) ÷ √(1 − u), at most `LETHAL_MAX` (50%): about 3 in 100 kill more than 30%.
- **Spreading:** a barony catches it from its neighbours (graph and sea lanes its holder can sail) at yearly odds
  `SPREAD` (3) × their sickness × its share not immune × `outbreak_spread` techs × √(5% ÷ the strain's lethality),
  taking the strain of the neighbour that gives it most.
- **Killing:** an epidemic fades with a half-life of `OUTBREAK_YEARS` (½); over its course it reaches everyone not
  immune and kills its lethality of them, × (2 − food) when hungry, × `lethality` techs. The rest become immune, which
  fades with a half-life of `IMMUNE_YEARS` (30).
- Three tech stats wired, for people: `outbreak_odds`, `outbreak_spread`, `lethality` (the route named, water, vector
  or contact, counts for every epidemic for now).

**What we saw.** Not measured on a world. On a made-up grid of 400 baronies at 50 a km² it settled in as endemic
within 30 years: about a sixth of the baronies sick at any time, three quarters of the people immune, the population
about 4% under its cap, with waves as immunity fades.

**What it tells us.** A crowd disease needs crowds: it can't start among scattered villages, and once a region is big
and dense enough it never leaves, coming back every generation as the young grow up without immunity (Bartlett's
measles threshold). The deadliest strains are the rare ones, and they travel least.

### The treasury: books in grain, and the tax that war raises

**What changed.** The treasury module was an empty hook. Now a first form of realms/treasury.md runs once a year
(`modules/treasury.js`, on by default at 12 months), in rations (a person's food for a year):
- **In:** each barony's tax (the meters' `TAX_RATE`, `TRIBUTE_SHARE` under a liege, + the raise below) × its people ×
  e^(−days from the seat ÷ the realm's reach) × evasion (1 + its people's meter / 200, 0.5–1.2); the realm's sum ×
  (1 − corruption) × its `gather` techs. A vassal's tribute part goes to its liege × withhold (1 + its lords' meter /
  100, 0–1).
- **Out:** the court, `COURT_SHARE` (½) of what came in; each fight's campaign, `WAR_COST` (¼ year's food) a man on both
  sides, booked by `war.js`; interest, `INTEREST` (10%) of the debt ÷ its `credit` techs.
- **Books:** a surplus pays the debt, then fills the reserve up to `GOLD_YEARS` (1) of income × storage techs. A
  shortfall empties the reserve, borrows up to `CREDIT_YEARS` (0) + the credit techs' steps in years of income, and the
  rest raises the tax, `TAX_RAISE` (5%) × the shortfall's share of income, at most `TAX_MAX` (20%); a balanced year eases
  it back, half in `TAX_FALL_YEARS` (10). The meters read the raise as tax, so the people feel it.
- **Corruption** grows towards `CORRUPT_MAX` (½) at `CORRUPT_RATE` (2%) a year × (1 − e^(−baronies ÷ `CORRUPT_SIZE`
  20)) × its `corruption_growth` techs (Inspectors).
- Three tech stats wired: `gather`, `credit`, `corruption_growth`.

**What we saw.** Not measured. On a made-up realm of 300,000 people, five years of war emptied a year's reserve and
raised the tax by 6.6 points, which took about two decades to ease.

**What it tells us.** The death spiral needs no script: war costs more than a realm gathers, the shortfall becomes a
tax its people did not expect, and angry people pay less. Rome's third century and France before 1789 both ran it.

### Ships open the sea

**What changed.** The barony graph crossed open water only up to `SEA_HOP_KM` (60 km, rafts and skin boats) for
everyone. Now each realm's hulls and aids set how far it sails (world/sea.md, the sea ladder; `sea.js`):
- **Lanes:** each coastal barony is joined to the nearest other coastal barony in each of eight directions (its graph
  neighbours left out, lanes up to 60 km dropped), built once per land.
- **Tech stats:** `sea_reach =N` and `sail_km_per_day =N` (the hulls: Dugout canoe 80 km, Outrigger 400, Plank ships
  500, Wayfinding 1,500 … Carrack 5,000; the best known wins), and `sea_reach +` (the aids: each × `AID_STEP`, new knob
  1.25). `legOf` and `sailOf` in `state.js`.
- **Read by** spreading (settlers cross a lane its holder's hulls can risk, at the front's speed by km), war (a target
  across a lane, the lane's days at the realm's sailing speed counting against `ARMY_DAYS`), tech (a realm across a lane
  counts as across the border; trade's contact walk crosses lanes too) and distances (an overseas exclave counts at
  sailing speed, not cart speed).
A realm with no hull tech sails exactly as before.

**What we saw.** Not measured.

**What it tells us.** The sea was a road long before it was a barrier: the Austronesians, the Phoenicians and the
Norse held, settled and traded along coasts and across straits their neighbours could not cross, and the hull, not the
distance, decided who could.

### Bad years, stores and famine

**What changed.** `food.js` was a stub: a barony's food was its cap over its people, which growth held at about 1, so
no one ever went hungry. Now (realms/food.md, "Bad years" and "Stores"):
- **Bad years.** Each year's harvest is the cap × a luck of 1 + swing × a roll, the roll drawn once a year for the
  barony's region (squares about `REGION_KM` 600 km across) and once for the barony, `REGION_SHARE` (70%) of its
  variance the region's. The swing, `HARVEST_SWING` (10%), is × `DRY_SWING` (2) in steppe, savanna and desert and ×
  `WATERED_SWING` (½) on a river or a lake.
- **Stores** (`bar.store`, years of need): a good year puts `STORE_SHARE` (½) of its leftovers in, up to `STORE_YEARS`
  (0.1); `ROT_YEAR` (30%) rots a year, ×2 in the wet tropics, ×½ in dry or cold land. A short year eats from it.
- **Famine.** What is still short kills `FAMINE_DEATH` (½) of the people a year per unit short.
- Two tech stats are wired: `storage` (`tStore`: × the store's room, ÷ its rot; Pits and drying, Granaries, Pottery,
  Palace stores …) and `collapse_resist` (`tResist`: ÷ famine's deaths).
The meters read the new food as before, so a bad year now upsets the people.

**What we saw.** Not measured. Expect the people's meter to swing with the years and more revolts in dry lands; the
knobs are placeholders.

**What it tells us.** Hunger comes in bad years, not from too many people in an average one, and it comes by region:
the neighbours who might help are short too. Stores are a hedge: they carry a village through one bad year, rarely
three, and the people they keep alive soon need them.

### Trade carries techs past the border

**What changed.** `trade_reach` and `trade_volume` are wired (`techs.js` `WIRED`), under the tech module while no goods
flow: as tech/README.md decided, trade's techs widen contact for tech spread when the trade module is off.
- `trade_reach` (`tTrade`): a realm copies not only from the realms across its border but from every realm whose
  baronies lie within `TRADE_DAYS` × (`tTrade` − 1) days of its own land, walked over the barony graph through anyone's
  land (`tech.js` `tradeContact`). Before any trade tech that is nothing, so nothing changes; Donkey caravans' `+`
  reaches 3 days at the defaults (new knob `TRADE_DAYS` 20, 5–40).
- `trade_volume` (`tVolume`): the realm's copying odds × it, with `spread`'s.
`trade_border` (Merchant colonies, Merchant leagues) waits for trade proper.

**What we saw.** Not measured.

**What it tells us.** Ideas travelled with merchants, not only across fences: bronze, writing and the alphabet reached
peoples who never bordered their makers, along the caravan and sea routes.

### Foragers' land has a multiplier of its own

**What changed.** `wild_cap` is wired (`techs.js` `WIRED`, the population module): a barony that lives by gathering
(`B.way` 3) has its cap × its holder's `tWild`, each step `TECH_STEP`, where before it took the farmers' multiplier.
So a farming realm's ploughs and irrigation no longer raise the land its foragers gather on, and Game drives, Acorn
leaching and Clam gardens do. `pop_cap` raises it as it raises the farmers' and herders'. Named for some
land (temperate forest, grassland, coast), it counts everywhere for now.

**What we saw.** Not measured: wiring the techs that were easy (owner, 2026-12-02).

**What it tells us.** Foragers live on the wild, not on fields: what feeds them more is better gear and knowing the
land's seasons, never a better plough.

### War picks on the weak: gain minus cost, and no giving in to an equal

**What changed.** Two rules in `war.js`:
- **Whom to attack.** A realm scores each neighbouring barony by expected gain − expected cost, in people. Gain: the
  demand's value (the barony's people, or homage's tribute) if the target would give in, else the odds × it. Cost, if
  it would fight: the share of the attacker's own levy it can expect to lose, `p × LOSS_WIN + (1 − p) × LOSS_LOSE`.
  Before: the odds × the barony's people, with no cost. The demand (barony or homage) is now worked out for every
  candidate realm, not only the one picked.
- **Giving in** (`war.yield`): a realm gives in only to an attacker favoured to beat it (odds above ½), and then, as
  before, when that costs less than fighting.

**What we saw.** Not measured. The owner saw baronies of two competing big empires flip back and forth instead of
the empires taking smaller realms or lone baronies. Read from the code with the pack's defaults: a realm of more than
about ten baronies' worth of people gave a border barony to anyone, an equal rival too (its fight's damage,
`FIGHT_DAMAGE` × all its people, outweighs one barony), while a lone barony never gave in. So the rival's rich border
barony was the softest prize, the loser's land hunger rose, and it took the barony back the same way.

**What it tells us.** A realm doesn't give in to an equal, whatever a fight would cost: yielding to one you could beat
only invites the next demand (Fearon's commitment problem). And once a fight's cost is counted, a ruler picks on the
weak: against an equal, the expected loss of his own men dwarfs any one barony.

### Siege, the cost of new land, cohesion, culture drift and learning at work

**What changed.** Three more tech stats are wired (`techs.js` `WIRED`), each step `TECH_STEP` (15%):
- `siege` (`tSiege`, war): a target's walls count walls ÷ the attacker's siege, never below open ground. Rams and
  ladders, Torsion siege engines, Siegecraft, Counterweight trebuchet, Sapping.
- `expand_cost` (`tExpand`, spreading): the farming front's time to a new barony × the source holder's multiplier, at
  least 0.5 (at most twice as fast). Iron tools, Swidden, Ground stone, Heavy plough, Terraces, Wells, Qanats, Pile
  dwellings, Raised fields, Marsh drainage, Dug houses, Felt and yurts, Bit and bridle, Skis and snowshoes, Dog sleds.
- `cohesion` (`tCoh`, meters): the people's standing grievances, far rule (`W_DIST`) and a foreign court
  (`W_CULTURE`), divided by the holder's cohesion. Scribes, Law code, Divine kingship, Assemblies, Civil service exams,
  Parliaments, Canal irrigation, Ancestor shrines, Megaliths, Monuments, Civic religion, Great temples, Causewayed
  enclosures, Primogeniture.
- `culture_drift` (`tDrift`, culture): the random step of a barony's culture version × its holder's multiplier, at
  least half (`drift.js` `rateOf`). Oral epic, Chancery standard, Resettlement, Literary canon, Vernacular literature,
  Ancestor shrines.
- `scholarship` (`tSchol`, tech): × the realm's odds of inventing. Writing, Mathematics, Paper, Alphabet, Libraries,
  Paper mills, Woodblock printing, Movable type, Hindu-Arabic numerals, Universities and madrasas, Spectacles.
- `spread` (`tSpread`, tech): × its odds of copying from a neighbour. Writing, Alphabet, Woodblock printing, Movable
  type.

**What we saw.** Not measured. The owner: "maybe its generally time to finally implement those techs that are
actually easy to implement".

**What it tells us.** Nothing yet: each is a stat the sim already had a place for (walls, the front's pace, the
people's grievances).

### The food techs named for some land count as food

**What changed.** An effect of a stat already in the sim that names some land (`where`: `yield grain + dry river land`,
`pop_cap + town`, `admin_reach + steppe`) now counts for the whole realm as a plain step; before, it did nothing. Fish
counts as a food, farming's cap. That wires 30 more effects, most of them food: Fish weirs and nets, Irrigation
ditches, Canal irrigation (+45%), Water lifting, Paddy fields, Water mill, Windmill, Tidal mills, Dams and reservoirs,
Heavy plough (+30%), Terraces, Swidden, Chinampas (yield +45%, cap +30%), Fish ponds, Wells, Cisterns, Aqueducts,
Multi-storey houses, Longhouses, Windcatchers, Felt and yurts, Chimneys; and Decimal army and horde's reach, Royal
studs' and Stirrups' army, Pile dwellings' walls.

**What we saw.** Not measured. The owner: "fish weirs can actually just be a food increase for now, do the same for the
other food stuff".

**What it tells us.** Nothing yet. Realm-wide, a land's tech overstates itself where the realm has little of that land
(irrigation on a wet realm); honouring `where` barony by barony is the later step.

### Realms grow through their vassals: seats, span, grants, the liege's distance

**What changed.** Four features, all on:
- `war.chain`: armies march and levies gather from every seat in the realm's tree (`dist.js` `distS`).
- `war.span`: homage no longer reads distance. A new vassal goes under the nearest lord of the winner's tree with room:
  fewer direct vassals than the span (`SPAN_BASE` 4 × `SPAN_STEP` 1.5 per span step: Writing +, Provinces and governors
  ++, Chancery standard +, Paper +, Coinage +, Feudal vassalage −), and a tier left under the rank the Rule techs open
  (`unlock_title_tier`: tribe 1, chiefdom 2, nobility 3, king 4, emperor 5; a realm's tree goes rank − 1 tiers deep).
- `war.grant`: a barony won goes to the nearest lord with room as a vassal of one barony; no room, the ruler keeps it.
- `meters.liege`: a vassal's lords count the distance to their own liege, plus `CAPITAL_PULL` (0.1) of the distance
  to the capital.

**What we saw.** On Generate's world at 910K detail (71,248 baronies) the biggest realm stayed at 27–37 baronies from
8,300 BCE to 871 BCE, while Kingship spread to most of the held land and vassals fell from about 350 to 40. A realm
reached only 3 days from its own seat, homage bound only seats within about 4 days, and no tech raised either.

**What it tells us.** Rulers didn't project power from one point: they reached through their vassals, and what grew
with writing and paid officials was how many they could handle, not how far one seat reached (Persia's 20–30
satrapies, Han's 100 commanderies, all three or four tiers deep). Not measured yet. Not built yet: below Chiefdom a
realm still takes baronies; a lord over his span keeps his vassals; no middle title is raised over a cluster.

### The roll reads practice and land

**What changed.**
- A realm rolls a tech only while its people do one of the tech's `practice` (inventing and copying alike). Its
  practices: foragers, farmers and herders where a barony lives that way, fishers where one has a coast, a river or a
  lake, and the rest from the first techs that put people to that work (`techs.js` `PRACTICE_BY`: Villages gives
  builders, Writing scribes, Sling and mace soldiers...).
- Inventing counts only where one of the realm's baronies has one of the tech's `land`. Each barony's kinds of land
  are cut with it (`baronies.js` `landKinds`): its Köppen climates and its ground (mountains, hills, marsh), the
  rivers, lakes and sea beside it, islands and sea ice. Loess has no map yet: flat mid-latitude steppe and temperate
  forest stand in for it.
- Copying needs a neighbour that knows the tech **and** does its practice, and ignores land. The `COPY_*` defaults and
  ranges are halved.
- Herbal lore and Sling and mace now need foragers, farmers or herders (they needed healers and soldiers, which only
  they give, so nobody could ever start them). `check-pack.mjs` now checks that every tech can be reached with the
  practices.

**Measured.** Not measured.

**What it tells us.** A tech belongs to the people who do its work and the land that asks for it: paddy fields to river
and marsh farmers, horse archery to steppe riders. Through copying it still reaches farmers who border those riders, but
not past a belt of peoples who never use it.

### Copying needs practice too

**What changed.** Design only (`tech/README.md`), nothing built: a realm copies a tech only while it holds the tech's
needs and does its practice, and only from neighbours that practise it too. Copying becomes a smaller bonus on its own
roll instead of a separate chance; it ignores `land`.

**Measured.** Not measured.

**What it tells us.** Copying as an open extra chance spread a tech round the world faster than the people who used it
could carry it, and swamped the first inventor's lead. Tied to practice, a tech travels along the peoples who do its
work and stops at a belt of land that doesn't: horse archery moves through riders, not through farmers.

### Practice and land columns; the archetype trees

**What changed.**
- Every tech gets two new columns: **`practice`**, who must be doing the work for the invent roll to count (any of 18
  words: foragers, fishers, farmers, herders, riders, miners, smiths, potters, weavers, builders, carters, sailors,
  merchants, officials, scribes, priests, healers, soldiers), and **`land`**, the kinds of land it can be invented in
  (any of 17 words, from tropical forest to islands; empty: anywhere). The roll doesn't read them yet.
- The culture module's tree becomes the **archetype trees**: `techs/culture/every_land.tsv` (the old culture.tsv) and
  one file per land. Fourteen land-tied specialities move out of the main tree: steppe (Felt and yurts, Decimal army
  and horde), desert (Windcatchers, Qanats), mountains (Mining freedom), forest (Acorn leaching, Longbows), sea (Clam
  gardens, Corvus, Greek fire, Tidal mills), rivers and lakes (Chinampas, Fish ponds, Pound locks). Their effects are
  unchanged and still count under the module that reads each stat.
- Kayak, dog sleds, camel saddle and the other techs that open a whole kind of land stay in the main tree.

**Measured.** Not measured. Moving techs between files changes the order the techs are listed in, so a run's rolls
shift a little.

**What it tells us.** The main tree can stay general without cutting the small cultures' specialities: they belong to
the land, and the land is what a people lives on, not a label picked for it. Practice is the other half: inventions
come from the people doing the work, so a realm of peasants finds plough techs, not sails.

### Eight techs for the thin modules

**What changed.**
- Foragers: **Game drives** (Neolithic: grassland wild food +15%), **Acorn leaching** (Neolithic: temperate forest wild
  food +15%), **Clam gardens** (Bronze Age: coast wild food +15%); and in overland transport **Dog sleds** (Neolithic:
  tundra and ice expand cost −15%, tundra trade reach +15%).
- Succession: **Co-regency** (Bronze Age: claimants −15%).
- War: **Corvus** (Iron Age naval: counters the navy edge; can be lost), **Sapping** (Iron Age siege: siege +15%,
  counters walls).
- Treasury: **State monopolies** (Iron Age: a monopoly fiscal tool, gather +15%).
- New names nothing reads yet: the stats wild_cap and claimants, the fiscal tool monopoly.

**Measured.** Not measured.

**What it tells us.** The foragers module had no tech raising its own cap, wild food; now each kind of rich wild land has
one. Slavery, Spreading and the armies, moods and navigation files stay as they are: slavery fades by its causes, not by
techs; the farming front's pace already comes from the expand-cost techs; and the candidates for the rest copied techs
already in the tree or weren't inventions. Cultural burning is older than the Neolithic, so it belongs to the starting
kit.

### Three population techs

**What changed.**
- **Dug houses** (Neolithic: loess and soft rock expand cost −15%), **Windcatchers** (Bronze Age: hot, dry pop cap
  +15%), **Multi-storey houses** (Iron Age: big-town pop cap +15%).

**Measured.** Not measured.

**What it tells us.** Population stays a small module: food sets how many people the land feeds, cities grow out of
food and trade, and living together belongs to culture. What is left is what lets people live where they couldn't, or
more densely. Multi-storey houses carry no disease effect of their own: crowd diseases already follow density, so a
second penalty would count the crowding twice.

### Twelve more techs, Bronze Age to Castle era

**What changed.**
- Bronze Age: **Dams and reservoirs** (dry: grain yield +15%, storage +15%).
- Iron Age: **Felt and yurts** (steppe expand cost −15%, cold pop cap +15%), **Seed drill** (grain yield +15%),
  **Sugar refining** (unlocks sugar), **Cotton gin** (hot: cloth yield +15%), **Treadwheel crane** (build cost −15%,
  port trade volume +15%), **Wheelbarrow** (trade volume +15%, army size +15%).
- Castle era: **Tidal mills** (coast grain yield +15%), **Chimneys** (cold pop cap +15%), **Coal** (unlocks coal, iron
  yield +15%), **Pound locks** (river trade volume and reach +15%), **Spectacles** (scholarship, trade volume and admin
  reach +5% each).
- New names nothing reads yet: the stat build_cost, the goods sugar and coal.

**Measured.** Not measured.

**What it tells us.** A longer first list was cut back to real inventions: baked brick is what kilns already do,
sundials and water clocks had no effect worth a tech, mechanical clocks only got accurate after 1450, and gunpowder is
where the history stops. Early-ripening rice is a crop variety, not an invention: varieties belong in the life layer,
turning up by chance, good or bad.

### Six more Neolithic techs

**What changed.**
- Population: **Wells** (dry land −15% expand cost, +15% pop cap), **Longhouses** (forest pop cap +15%, storage +15%),
  **Pile dwellings** (marsh and lake expand cost −15%, lake defence +15%).
- Metals: **Copper mining** (mine depth +15%, the first step of the chain Drainage wheels and Adits continue). Copper
  smelting and Drainage wheels need it; it needs only Copper working, since Rudna Glava (~5000 BCE) is older than
  Europe's flint mines.
- Meters: **Causewayed enclosures** (cohesion +15%, trade reach +15%).
- Culture: **Ancestor shrines** (cohesion +15%, culture drift −15%), the culture module's first Neolithic tech.
- Qanats need Wells.

**Measured.** Not measured. None of the new effects is wired yet.

**What it tells us.** The Neolithic was the thinnest era for its length (40 techs over ~6,700 years). Each new row is
a real invention with its own date and place, and its pace follows how it spread: the Linear Pottery longhouse and
Britain's enclosures spread fast; lake villages stayed regional for millennia.

### Five Stone Age techs; fire stays in the starting kit

**What changed.**
- Fire is not a tech: every people had it long before 10,000 BCE, so it stays in the starting kit. A Stone Age tech
  gets a row only if it came after the start, spread unevenly, and does something.
- New Neolithic techs:
  - **Fish weirs and nets** (food): fish on rivers, lakes and coasts, and more people there.
  - **Swidden** (agriculture, needs Cultivation): clearing forest by fire, so forest is cheaper to farm.
  - **Kilns** (stone and clay, needs Pottery): Copper smelting now needs Kilns instead of Pottery.
  - **Flint mining** (stone and clay, needs Ground stone): flint as a good.
  - **Skis and snowshoes** (overland): reach and expansion on snow.
- Lime-plastered floors fold into Villages.

**Measured.** Not measured. None of the new effects is wired yet.

**What it tells us.** Fire enters the tree where its uses differ between peoples: burning forest, and the heat of a
kiln that leads to smelting.

### Castration goes; the ard plough needs Herding

**What changed.** Castration is no longer a tech. It had no effect of its own and only gated four others.
- The Ard plough needs Cultivation and Herding (its Earth note now says it was pulled by oxen).
- The Wheel needs only Copper working.
- Pack animals and Bit and bridle need Herding.

**Measured.** Not measured.

**What it tells us.** A step with no effect of its own only earns its place where it truly gates something. Castration
gated the wheel, pack animals and riding, which never needed it: the ox belongs to the plough. A tech that is
really part of another belongs inside that one.

### Industry and Transport in groups

**What changed.**
- Industry is split into stone, clay and glass; metals and mines; cloth; and building. Ashlar masonry and Concrete move
  from War's fortifications to building, beside Arch and vault: they are building crafts, not war.
- Transport is split into overland (wheels, beasts, roads, bridges, canals), ships, and navigation.
- The tech graph shows a sub-row per group for both.
- No tech's needs or effects change.

**Measured.** Not measured: no rule changes.

### War in seven groups, and armour from shields to plate

**What changed.**
- A module's techs can be a folder of group files, `techs/<module>/<group>.tsv`, each listed in `pack.tsv`'s `techs`
  row (`war/weapons`). The folder is the module; the groups only organise. `check-pack` flags a group file the row
  leaves out.
- War is split into weapons, armour, fortifications, siege, mounted, naval and armies.
- Armour goes from two techs to eleven, each `modify defence +`:

| Era | Armour |
|---|---|
| Neolithic | Shields |
| Bronze Age | Helmets, Bronze cuirass (was Bronze armour; needs tin bronze now), Scale armour |
| Iron Age | Linen armour, Lamellar, Mail |
| Castle era | Gambeson, Coat of plates, Brigandine, Plate armour (`defence ++`) |

- Mail and plate splits into Mail and Plate armour; both counter composite bows. Heavy cavalry needs Mail.

**What we saw.** Not measured. War's list was 42 rows of mixed kinds, and armour was two techs for 4,000 years.

**What it tells us.** Armour came in steps, each from a craft the people already had: hide and wood, then bronze
sheet, then scales sewn on cloth, then iron rings, then plates riveted into coats, then whole plates. The groups keep
the long lists readable as they grow.

### Nobility: a step between Chiefdom and Kingship

**What changed.**
- **Nobility** (Rule, Neolithic, needs Chiefdom) is a new tech: ranked chiefly families rule districts under a high
  chief. It opens the duke tier.
- Chiefdom now stops at the count tier.
- Kingship needs Nobility instead of Chiefdom.

The ladder follows Henry Wright's count (1984) of the levels of rule above the village:

| Levels above the village | Tech | Tier |
|---|---|---|
| One | Chiefdom | Count |
| Two | Nobility | Duke |
| Three, with officials | Kingship | King (the state) |

**What we saw.** Not measured.

**What it tells us.** Chiefdoms grew one level of rule at a time, and the second level came with a hereditary class of
chiefly families (Hawaii's aliʻi). That class is what later kings rose from.

### Ranks before states: the techs are the gate

**What changed.** Each Rule tech now sets the highest rank a realm can reach. Without Chiefdom, a realm is one barony
with no vassals:
- a demand that is met gives tribute, never a vassal;
- a war that is won ends in tribute, never in a second barony;
- a new village is independent, tied to its mother by kin.

Above that:
- Chiefdom allows vassals up to the duke tier;
- Kingship opens the king tier;
- Emperors opens the emperor tier.

This replaces "any realm stacks vassals from the start, capped at `STATELESS_MAX_RANK` 4". That knob is gone from the
pack, and the docs had contradicted each other on it: [vassals](diplomacy/vassals.md) said there was no gate, while
titles and structures said there was one.

**What we saw.** Not measured. The code doesn't read `unlock_title_tier` yet.

**What it tells us.** Historically, nobody ruled beyond their own village or kin group until chiefs did; leagues like
the Iroquois were alliances, not rule. A tech gate states that cause directly, where a cap on numbers didn't.

### Husbandry: real techniques

**What changed.** Husbandry's techs are now techniques of keeping and using animals, with 16 rows instead of 6. The
dates were checked against the archaeology, and the doubtful ones are marked in the earth notes.
- **Kept:** Herding, Transhumance, Camel saddle and Warhorse breeding.
- **Replaced:** Milk and wool became Dairying (needs Pottery) and Fleece breeding (needs Dairying and Weaving). Riding
  became Bit and bridle (needs Castration).
- **New:**
  - Neolithic: Culling and folding, Castration, Pack animals.
  - Bronze Age: Mule breeding, Hive beekeeping.
  - Iron Age: Hay and byres, Royal studs, Fish ponds.
  - Castle era: Sheep walks.

Every tech that needed a species role now needs a technique instead:
- the Ard plough and the Wheel need Castration;
- Donkey caravans and the Camel saddle need Pack animals;
- Fallow and manuring needs Culling and folding;
- Warhorse breeding needs Royal studs;
- the Fulling mill needs Fleece breeding;
- Weaving needs Cultivation or Herding;
- whatever needed Riding needs Bit and bridle.

Castration and Hive beekeeping have no effect yet (honey is not a good yet). The era docs' Animals tables were
rewritten from the files, which dropped a few side notes.

**What we saw.** Not measured. `check-pack` passes.

**What it tells us.** Each animal tech now grows from something people actually did with animals, so the graph shows
why ploughs and caravans came when they did.

### Techs: the species tokens are gone

**What changed.** The 13 species tokens are out of the tech files: Maize, Root crops, Date palms, Fast-ripening rice and
Crop spread from agriculture, and Cattle, Pigs, Horse taming, Llamas and alpacas, Donkeys, Bactrian camel, Dromedary and
Elephant taming from husbandry ([land](land/README.md)). They wait for agriculture's and husbandry's species lists.

Wet rice is now Paddy fields, and Silk-making is now Silk reeling, moved to industry. A tech that needed a species keeps
its other needs and names the role in `where`; for example, the Ard plough's `where` now reads "where a draught animal is
kept".
- Riding, Donkey caravans and Camel saddle now need Herding.
- The Breast-strap harness needs Riding.
- War elephants need Kingship.

Root crops' `yield roots` moved to Cultivation. Root crops no longer opens a second way into farming, and Fast-ripening
rice's `pop_cap ++` is gone. The tech graph is now a local page, built by `node v2/tools/tech-graph.mjs` into
`builds/tech-graph.html`. There are 212 techs.

**What we saw.** Not measured. `check-pack` passes.

**What it tells us.** With the tokens gone, every tech row is a technique, and the graph shows what people learn, not
what lives where.

### Agriculture and husbandry: species on the map, not in the tech lists

**What changed.** Agriculture and husbandry each own a list of Earth species: `plants.tsv` and `animals.tsv`.
- Each list is placed wild across the natural regions the Regions switch highlights. A species lives in a region where enough of the land meets its conditions.
- The regions become a new world layer.
- Each species is tamed on its own by the hearth roll, and spreads only with people, trade and conquest.
- Techs that needed a species ask for a role instead (a draught animal, a mount, a pack animal, a war beast).
- The 13 species tokens leave the tech lists, and Wet rice becomes Paddy fields.

See [land](land/README.md). Design only; the tech tables keep the tokens until the lists are built.

**What we saw.** Not measured. The two tech lists held 13 species (Maize, Cattle, Dromedary and others) standing in as
techs.

**What it tells us.** Who got ploughs, cavalry and caravans depended on what lived wild where they lived, and what
reached them later with people. That belongs to the map, not to research.

### Religion: a folk faith moves with its people

**What changed.** A faith with no steps follows its culture. Its share in each barony moves with the share of the
culture that holds it, and a new people (ethnogenesis) gets a daughter folk faith of its own. The Keepers step cuts the
tie, and from then on the faith moves only by its own pulls
([a folk faith moves with its people](religion/README.md#a-folk-faith-moves-with-its-people-decided-2026-12-02)).
Design only.

**What we saw.** Not measured: folk faiths and cultures started as the same shares and then drifted apart for no reason.
A folk faith with no keepers had nothing to carry it but its people.

**What it tells us.** A faith becomes separable from a people only once someone keeps it. Before that, it is part of the
people's culture.

### Religion: a faith earns its institutions as it grows

**What changed.** A faith is no longer founded with its clergy, monasteries and missions. Its founding rolls only its
leanings (Open or Closed, Exclusive or Tolerant, Holy kingship). Its institutions are eight steps it earns over time:
Keepers, Temples, Scripture, Missions, Hierarchy, Monasteries, Tithe and Pilgrimage
([steps](religion/README.md#steps-earned-over-time)). Each step needs the faith's standing (followers × backing ×
wealth) to pass a threshold, plus a core tech where the faith is held, and steps spread between faiths by contact. A new
section says how a faith differs from a culture: what separates the two is the faith's establishment. This replaces the
2026-11-26 founding roll of doctrines. Design only; nothing runs yet.

**What we saw.** Not measured: the old design read as if a faith decided to be a church on the day it was founded.

**What it tells us.** Faiths began as a people's folk cult. They became powers step by step, as keepers, patrons,
temple wealth, a scripture, missions and a hierarchy came in turn, and each step paid for the next.

### Tech: culture's list, what holds a people together and what spreads the court's culture

**What changed.** Seven culture techs. Against breaking apart (`culture_drift −`): Oral epic and sacred song (Bronze
Age), A literary canon (Iron Age), Vernacular literature (castle era), beside the Chancery standard. For the court's
culture spreading (`court_pull`, a new stat on `W_COURT`, not wired yet): Hostages and court schools (Bronze Age),
Colonies and new cities, Mass resettlement and Citizenship for subjects (Iron Age). 225 techs now.

**What we saw.** Not measured: the culture list held two techs, neither about holding a people together or spreading
its culture.

**What it tells us.** What kept peoples whole was a fixed text (the Vedas, the classics, the Shahnameh); what spread a
court's culture was people and status moving: heirs raised at court, colonists, deportees, new citizens.

### Tech, the module sort: each list one kind of thing

**What changed.** 131 techs moved to the list they belong to ([the module sort](tech/README.md#the-module-sort-2026-12-02)),
with five new lists, each an empty module for now: Administration (rule, from chiefs to parliaments), Agriculture
(crops), Husbandry (animals), Industry (crafts, metals, mines) and Transport (land and sea travel). Trade keeps only
trade, Food keeps storing and preserving, and Moods what binds people to their rulers.

**What we saw.** Not measured, and nothing to measure: a wired effect counts under the module that reads its stat,
whichever list holds the tech, so a run is unchanged. The lists showed salt-making and fermenting under Trade.

**What it tells us.** A tech belongs where it comes from (a field, a herd, a workshop, a road, a court), not where one
of its effects lands; listed that way, a missing tech shows.

### Tech, the needs pass: every need a real step

**What changed.** Every tech's needs were checked against how it came about on Earth
([the needs pass](tech/README.md#the-needs-pass-2026-12-02)): a need is what the tech was made from or grew out of
(a material, a tool, an animal, an institution), never a stand-in to hold it back. About forty rows changed; two step
techs came in (Elephant taming, Stoneware and glaze; 218 techs now), and one loop was broken (Kingship and City walls).
`check-pack.mjs` now checks that a tech with no needs is a Neolithic one, that none needs a tech of a later era, and
that every tech can be learned.

**What we saw.** Not measured: the tree was revised as a whole first. The groundwork run had war elephants and longbows
around 9000 BCE, with few needs between them and the first techs.

**What it tells us.** A tree holds its late techs late by its real chains of steps; the era is a label, not a gate.

## 2026-12-01

### Tech, the groundwork: realms invent and copy techs, a few of them change things

**What changed.** A new core module, Tech (`modules/tech.js`, `techs.js`; [the tech tree](tech/README.md#the-groundwork-built-2026-12-01)).
Each module lists its techs in its own file, `techs/<module>.tsv` (216 techs in 12 files). Any tech can be learned
while Tech is on; its effects work only while its own module is on. Each round a realm rolls once against the summed
yearly odds of every tech it could learn now (needs known, ground held), inventing at `RATE_<invent>` per
`TECH_PEOPLE` people and copying at `COPY_<spread>` from a realm across its border, both times `TECH_PACE`; on a hit,
once more for which. Wired effects: the farmers' and herders' cap (Population, Food), the reach of rule (Moods,
Spreading's mother realm, War's homage bond), the levy and the walls (War), +15 % a step (`TECH_STEP`). Every people
starts with Cultivation (and Herding on herders' land); a new realm keeps its mother's techs. The first to learn a
tech goes into the chronicle (Inventions). The settings list every module's techs, built or not, with what is still
"later".

**What we saw.** Seed 2, 160,000 cells, 2,000 years, one thread. At the first rates every tech was known by
8000 BCE; the `RATE_*` knobs came down about 500 times. Copying as the README's multiplier on inventing
(`1 + CONTACT_MAX`) could not carry a `once` tech (the stirrup, paper) beyond its first realm, so it is added instead
(to be confirmed). A roll per tech made the module a third of the run (119 s against 79 s off); one summed roll per
realm, the realm table's lookups hoisted and the decide on the pool's helpers brought it to 76 s (the module 6.9 s),
within the noise of the run without it, with the same results at each step: 45 of 216 techs known somewhere, a realm
knowing 24.6 on average, the farmers' cap up to ×1.9, reach up to ×1.3, no army tech yet. Not tuned: war elephants and
longbows turn up around 9000 BCE (the tree is too shallow: few needs between them and the first techs), and copper
around 8300 BCE.

**What it tells us.** Contact is what moves a rare idea: a tech invented once has to travel, so copying cannot be a
multiple of a rate that is almost nil. And the tree's depth, not the pace knob, is what keeps the late techs late:
the realism pass has to give them their real chains of needs.

## 2026-11-30

### Fix: the helpers answer a first message before the history waits on them

**What changed.** No rule changed. When the helpers start (`pool.js` `create`), each now answers a first message (a
ping) while the history's thread can still wait without blocking. Only then does `attach` send them the state and block
until all have it.

**What we saw.** In Chrome, on a world at 1,400,000 cells going on from kept baronies, the history never started:
the card stayed at "Cutting the land into baronies…" and the console said the helpers did not answer. Six of the seven
helpers had their state; the seventh got its first message only after the history's thread had blocked 60 s and given
up. With the ping, the same world runs (to 7,911 BCE within a minute, 1.2 ms a month). Node never showed it, so
check-history passed throughout.

**What it tells us.** A browser need not deliver a message to a worker while the thread that sent it is blocked.
Blocking waits are safe only once each helper has already received a message.

### Each module's cadence on a slider

**What changed.** No default changed. Each module's card gets a **Runs every** slider (a month, 2, 3, 4 or 6 months,
or a year) over the low–high its `pack.tsv` row now carries (1 to 12 for every built module), starting at the pack's
cadence. The tick stays a month; a module on `n` months steps with `dt = n/12`, and modules on the same cadence were
already staggered across the months (their start month is offset by their id). Switching a module back on keeps the
cadence its card shows instead of a year. The pack's id changes with the new ranges, so kept histories run again once.

**What we saw.** Generate's seed 2, 7 helpers, in node, 2,000 years: the defaults 19.2 s, with the same living realms,
realms and chronicle as before (10,136; 99,860; 957,765), so nothing moved. Food, spreading and war every 3 months:
14.5 s, about a quarter faster, with a history of the same size (9,938 living realms, 100,146 realms, 962,585
chronicle lines) but a different timeline, as expected.

**What it tells us.** Most of a month's work is the monthly modules; how often a realm reweighs its wars or its stores
is a choice of detail, not of the model, so it belongs on a slider rather than in the code.

### Speed: the rivers are sliced while the baronies grow

**What changed.** No rule changed. Slicing the cells along the drawn rivers (semi-cells.js) ran first, and only then
did the cut begin; but the cut's first steps (weighing the ground, growing the baronies, handing out the land left
over) cut as if there were no rivers and never read the pieces. The history's worker now slices them on a worker of its
own (semi-worker.js) while those steps run, and the cut (baronies.js cutSteps) takes the pieces when it reaches the
borders onto the rivers, waiting there only if the slicing isn't done. Where a worker can't start one, the slicing runs
on the history's worker as before. The build card says "Slicing the land along the rivers" only while it waits.

**What we saw.** Generate's seed 2, 160K cells, the rivers at 40 m³/s, in node with a second thread: slicing and
cutting took 9.3–9.6 s one after the other and 8.3 s side by side, the cut waiting 0.7 s for the pieces. The
baronies, the pieces' owners and the travel graph are identical. The history's serial joins (war's target search,
the distance walks, revolt, the courts) were measured too: each is about a second or less of a 2,000-year run, and
the micro-fixes tried there were within the run-to-run noise, so they were left out.

**What it tells us.** Steps that don't read each other's results needn't wait for each other; the ordering was the
order they were written in, not one the cut needs.

### Speed: the barony cut works out the river pieces' links once

**What changed.** No rule changed. Where the rivers slice the cells into pieces, which pieces touch across a cell's
edge is a test of the river's lines (semi-cells.js eachLink). The cut asked it again every time it stepped from a
piece: in growing the borders onto the rivers, and in each of up to 32 rounds of keeping a border off a river, twice.
Now the links of every piece in or beside a sliced cell, and the pairs across each river, are worked out once at the
start of that step and read from a table (the same pieces, in the same order), and dropped at its end. The line tests
skip the river pieces whose box is nowhere near the line.

**What we saw.** Generate's seed 2, 160K cells, the rivers at 40 m³/s, run side by side with the last commit: the cut
took 15.5 s before and 9.1 s after. Alone it takes 17.6 s before and 6.5 s after: the borders onto the rivers 8.9 s →
3.3 s, the corners 5.2 s → 0.6 s. Slicing the cells along the rivers takes 2.5 s → 2 s. The baronies, the pieces'
owners, their labels and the travel graph are identical, on seeds 2 and 5. The build card's steps are re-weighted to
the new times.

**What it tells us.** The rivers make the cut's ground a graph of 2.2 million pieces whose links cost a geometry test
each. A graph that does not change belongs in a table, built once.

### Speed: the month's small overheads

**What changed.** No rule changed. The distances walk only the realms marked out of date, kept in a list as they are
marked, instead of looking at every realm ever made (most are long dead). Each realm's top liege is worked out again
only when a liege changed or a realm was made. The lists take values without making an array per push, and the
film's flagged baronies are read four at a time. The helpers are handed chunks sized to the pass (128 to 1,024, about
four per thread), so a short pass is still shared, and the pool looks over its shared arrays only for new ones.

**What we saw.** Seed 2, 160K cells, 2,000 years, 7 helpers, run side by side with the last commit: 36 s before, 31 s
after. The film, the chronicle, the cultures, the baronies and the living realms are identical at every 500 years to
2,000; `check-history.mjs` passes at 300 and 1,500 years (a keyframe must list the dead realms still marked, or their
marks outlive the walk that clears them).

**What it tells us.** With 10,000 realms alive and many more dead by 2,000 years, a walk over every realm ever made
costs more than the work it finds.

### Speed: the people the film shows are checked on every core

**What changed.** No rule changed. At the end of each month one thread walked every barony to see whether its people
had moved far enough (a tenth, or to or from none) for the film to show them again. Timed on its own, that walk was
nearly all of a month's time outside the modules: 0.35 ms of a 2.8 ms month at 1,500–2,000 years (dropping the fallen
realms took 0.01 ms, clearing last month's marks less). It is now a decide pass: each thread checks its chunks and flags
the baronies that moved, and the history's thread lists the flagged ones in barony order, as before.

**What we saw.** Seed 2, 160K cells, 2,000 years, 7 helpers, run side by side with the last commit at the same load:
37 s before, 35 s after. The film, the chronicle, the cultures, the baronies and the living realms are identical at
every 500 years to 2,000; `check-history.mjs` passes at 300 and 1,500 years.

**What it tells us.** The month's own work outside the modules is now small; what stays on one thread is the joins
(war's wars above all) and the modules not yet split (culture, spreading).

### Speed: war's join does less

**What changed.** No rule changed. War's join, on one thread, did a lot of small work: it worked out the odds against
a target once for every border edge it looked across (one target has many), kept the month's armies and busy realms in
a Map and a Set, built each army's barony list as an array sorted with a comparison, and faded every living realm's
weariness after the hazard pass. Now the odds are worked out once per target in each search, the armies and the busy
realms are flat arrays by realm id (a stamp says which entries are this month's), an army's list is a sorted Int32Array,
and each realm's weariness fades in the hazard pass, on every core, after its hazard has read it.

**What we saw.** Seed 2, 160K cells, 2,000 years, 7 helpers, timed against the last commit on the same machine at the
same load: 35.5 s before, 33 s after. At 1,500–2,000 years about 85 realms come due a month and the join built about
165 armies; the hazard pass on the helpers takes 0.39 ms a month (1.59 ms on one thread). The film, the chronicle, the
cultures, the baronies and the living realms are identical to before at every 500 years to 2,000; `check-history.mjs`
passes at 300 and 1,500 years.

**What it tells us.** The rest of war's join is the wars themselves, one after another: each one's bleeding and
conquest changes the next one's armies, so it stays on one thread.

### Speed: the meters' realm sums run on every core

**What changed.** No rule changed. The meters' join added each barony's people, room and lords' meter into its realm's
and its top realm's sums, in barony order, on one thread; with the film's mood bands it was the biggest part of a
month's time left on one thread. Now the mood bands are worked out in the decide pass (each barony's own), and each
thread adds its chunks' terms into a slot of its own; a second pass adds the slots up per realm and finishes the lords'
meter, the spoils and the shame. Floating-point sums depend on their order, so every term is first rounded to a multiple
of 1/4,096 (a person, or a lords' meter point times a person): such sums are exact, the same in any order and on any
number of threads, while they stay under 2^41 (about 2 × 10^12; a world's people times 100 stays far below).

**What we saw.** Seed 2, 160K cells, 2,000 years, 7 helpers, timed against the last commit on the same machine at the
same load:

| | Before | After |
|---|---|---|
| 2,000 years | 48 s | 40 s |
| The meters, a month at 1,500–2,000 years | 1.37 ms | 0.62 ms |
| A whole month at 1,500–2,000 years | 3.67 ms | 2.52 ms |

The rounding changes the history once, at the last digits, and so its course: at 2,000 years 10,136 realms live and the
chronicle holds 957,765 entries (before: 10,083 and 959,995). With and without helpers it is identical, at each 500 years
to 2,000; `check-history.mjs` passes at 300 and 1,500 years.

**What it tells us.** A join that only adds up can run on every core, if the adding is made exact: rounding each term
to a fixed grid costs nothing anyone could see and buys an order that no longer matters. What is left on one thread is
mostly war's join.

### Speed: the decide passes run on every core

**What changed.** No rule changed; only how fast the history runs. The decide passes are now jobs
(`v2/js/history/jobs.js`) that the history's worker and up to 7 helper threads (`pool.js`, `pool-worker.js`; one
fewer than the cores) step together: food, population, the meters, the war hazard, revolt, culture drift, the court
share and succession. A pass is cut into chunks of 1,024 baronies or realms, and each thread takes the next chunk not
yet taken (a shared counter), so a thread that finishes early takes more and none waits while work is left. The state's
arrays live in shared memory and the threads meet through `Atomics`, so a pass costs no copying and no messages. The
joins stay on the history's worker, in their fixed order. The passes that used a fresh array or a module's own memory
each month (war's due list, revolt's risings, succession's deaths, drift's new versions, the grips and court shares) now
keep it in `st.scratch`, which the helpers share. Without shared memory (a page that is not cross-origin isolated) there
are no helpers and every pass runs on the history's worker, as before.

**What we saw.** Seed 2, 160K cells, 50,022 baronies, 2,000 years, on 8 cores:

| | One thread | 7 helpers |
|---|---|---|
| 2,000 years | 63 s | 36 s |

The film, the chronicle, the cultures, every barony array and every living realm's numbers are identical, with and
without helpers, at each 500 years up to 2,000. `check-history.mjs` now also runs with helpers (`--threads`, default
3), forwards, backwards and gone on from a kept checkpoint, and passes at 300 and at 1,500 years. About half of each
month is still the joins, on one thread, so more cores add little: 1.75× is close to the ceiling.

**What it tells us.** Decide-then-join pays off: because every decide pass writes only its own rows and every roll is
keyed, the threads can take the work in any order and the history cannot tell. What is left to speed up is the joins.

### Speed: the modules walk only the living realms

**What changed.** No rule changed; only how fast the history runs. Realm ids are never reused, since the film and the
chronicle name them. Every loop over realms used to walk every realm ever made: the meters, the war hazard and
weariness, leaving a liege, the distances' dirty scan, the grips, the courts, the culture split, succession and each
realm's top. Now they walk `st.live`, the living realms in id order. `newRealm` adds to it, each month's start drops
the fallen, and a run gone on from a keyframe rebuilds it from `alive`. A fallen realm's numbers (spoils, shame,
weariness) now stay as they were when it fell; nothing reads them.

**What we saw.** Seed 2, 160K cells, 50,022 baronies, profiled per module. By year 2,000, 100,007 realms had been made
and 10,073 were alive, so nine loops in ten were over the dead. A month cost:

| Years | Before (ms) | After (ms) |
|---|---|---|
| 0–500 | 0.8 | 0.8 |
| 500–1,000 | 2.6 | 2.3 |
| 1,000–1,500 | 7.3 | 4.8 |
| 1,500–2,000 | 18.1 | 8.7 |
| 2,000–2,500 | 32.0 | 13.7 |

Before, the cost grew with every realm ever made; now it grows with the living. The film, the chronicle, the cultures,
every barony array and every living realm's numbers are identical to the old code's at each 500 years up to 2,000.
`check-history.mjs` passes at 300 and at 1,500 years. The film record and the keyframes are under 0.5% of the time; the
meters (46%) and war (32%) are still most of it.

**What it tells us.** Realms come and go about ten times over in 2,000 years, so the ruler of a long history is its dead.
Anything walked every month has to be walked over what is alive now, never over everything there has ever been.

### Spreading: the front no longer waits for the source to grow

**What changed.** The spreading stub settles an empty neighbour `distance ÷ FRONT_KM_PER_YEAR` years after its source
was settled, whatever the source holds. The new barony starts with `SETTLE_PEOPLE`; the source gives what it has beyond
`SETTLE_PEOPLE`, up to that many, and the rest stands for the villages the front fills inside a barony as it crosses.
Before, a source sent settlers only once it held `2 × SETTLE_PEOPLE`.

**What we saw.** Not measured with a history run; seen by eye and worked out from the pack. On seed
`tlt26h6xixat459taquna4` (59% land) large farmable lowlands were still empty at 5600 BCE, 4,400 years in. Each new
barony had to double from 100 to 200 before the front could move on: ~70 years at farmers' 1% a year, ~230 at
gatherers' 0.3%, against 20–40 years for the front to cross a barony of 20–40 km. So the front ran at ~0.1–0.4 km a
year, not the knob's 1, and each founder reached only ~500–1,000 km.

**What it tells us.** Earth's ~1 km a year (Ammerman and Cavalli-Sforza; Pinhasi, Fort and Ammerman 2005: 0.6–1.3) is
the speed of the whole wave, growth and moving on together (Fisher's `2√(r·D)`). A barony is many villages, and the
front fills them one by one as it crosses; gating it on the barony's own growth counts that growth twice. How long the
land takes to fill depends on the gap between founders, not on how much land there is.

### Seeding: the founders' gap is a distance as the crow flies

**What changed.** `PEOPLE_GAP_DAYS` (100 travel days) becomes `PEOPLE_GAP_KM`, 4,000 km as the crow flies between
seats (range 2,500–6,000). The scatter closes every candidate within it; no search along the travel graph any more.

**What we saw.** Counts, not history runs. At 100 days seed 2's world got 64–67 founders, ~3× the ~12–20 estimated: a
day of land travel on the graph covers ~15 km, not 25. Measured in km along the graph it barely improved: 2,500 km gave
37–48 founders on seeds 2, 5, 11 and 23, and even 6,500 km left 14–29, 5–10 on a continent, since paths wind and every
arm of a continent is far from the rest by the graph. As the crow flies, 4,000 km gives 11–14 founders on each of the
four worlds (history seeds 0–2), two to five a continent of 15–33 million km².

**What it tells us.** Earth's farming hearths are spaced by distance on the map, not by how hard the ground between
them was to cross: the Yellow River ~6,500 km from the Fertile Crescent, Mesoamerica ~4,000 km from the Andes. They
arose independently, so no path joined them; the seas between them are the ice-age landmasses' job.

### Seeding: a cradle for each continent the peopling pass misses

**What changed.** An ice-age landmass of `PEOPLING_CRADLE_KM2` (1 million km² of baronies' land, range 0.5–3 million;
a new knob) or more is seeded even when the cradle's foragers couldn't reach it, as if reached from a cradle of its
own. Smaller ones still start empty.

**What we saw.** Not measured with a history run. A count on seed 2's world: with one cradle, three of its four
continents (31, 25, 23 and 15 million km²) started empty and, with no seafaring yet, stayed so for the whole run. With a
cradle each, history seeds 0–3 place 64–67 founders, 10–20 on each continent. That is ~3× the ~12–20 estimated: a day of
land travel on the graph covers ~15 km on average (median 20 km), not the 25 km the estimate assumed. Open.

**What it tells us.** On Earth every continent was joined to Africa at the ice-age coasts, so the rule and history
agree there; on a rolled world they can part, and a political map with empty continents tells less than one where a
crossing went unrecorded.

### Seeding: fewer founders, and only on land the ice-age foragers reached

**What changed.** `PEOPLE_GAP_DAYS` goes from 40 to 100 travel days (range 40–150, was 25–60). And a peopling pass now
decides which land is peopled at the start ([seeding](realms/seeding.md#the-peopling-pass-who-reached-which-land)):
the barony cut numbers each barony's landmass in the last ice age (the sea `PEOPLING_SEA_DROP` 120 m lower, so the
shelves are land, joined across open water of `PEOPLING_HOP_KM` 100 km or less; both new knobs), and the seeding's
first seed is the cradle: only baronies on its landmass are seeded. The metrics grid now keeps the sea floor's depth
(`seabed`) for it.

**What we saw.** Not measured with a history run. A count on seed 2's world: 50,022 baronies on 30 ice-age landmasses,
four of them continents (~17,000, ~16,000, ~11,000 and ~6,000 baronies); history seeds 0–3 each place 19–20 founders,
all on the cradle's continent, so about two-thirds of the land starts empty and, with no seafaring yet, stays so.
At 40 days the scatter placed ~60–80 founders over every landmass.

**What it tells us.** Most of the world's peoples descend from a few farming hearths, whose language families spread
with them; and where people could be at all was settled long before farming, by who could walk there when the sea was
low. Australia was peopled 50,000 years before Madagascar, not because it was bigger but because it was within reach.
Open: whether a world of far-apart continents should leave all but one empty for the whole castle era.

### Rough ground: baronies stop growing as squares

**What changed.** Each step of a barony's reach is also multiplied by exp(`ROUGH` × a fractal noise), a 3D value noise
on the sphere in three octaves from `ROUGH_KM` (80 km) down, between −1 and 1: the ground the map does not show, woods,
marsh and broken ground. `ROUGH` (0.6, range 0.2–1.2) and `ROUGH_KM` (80, 40–200) are new pack knobs. On the map, the
barony colours and lines no longer follow the grid's cell edges either: the dry-land meander now fades by a smooth
(B-spline) look at the river and coast cells nearby, and the edges between cells wobble by up to about half a cell
everywhere, river cells included, which the meander could not touch.

**What we saw.** The owner's close-up of seed 2: barony lines in long straight runs and right angles, rectangles and
octagons. Two causes. The cut grows by travel time on the 8-neighbour grid, and on smooth ground travel time is a
distance on that grid, so a barony's edge is an octagon's. And the map drew each cell as a square, so where two cells
met two others the border ran exactly along the cell edge. Not measured: judged by eye on offline renders of a port
of the shader, the straight runs and right angles are gone at the close-up zoom, and rough ground alone already breaks
the octagons at the wide view.

**What it tells us.** A border is where two reaches meet, and reach is never even: a wood, a bog, a stretch of broken
ground bends it. Uniform ground makes uniform shapes, and uniform shapes read as made, not grown.

### Elevation: Tobler's hiking function, and steep steps are walls

**What changed.** Each step of a barony's reach is now slowed by Tobler's hiking function on the grade between the
two cells (6 km/h × exp(−3.5 |grade + 0.05|), against flat ground's pace), so a steep descent is slow too, not only a
climb. A grade over `STEEPEST_GRADE` (4 %, a new pack knob) between neighbouring cells is a wall: the barony walks
round it or stops. It is one step, used in the grow, the leftovers, the river regrow and the graph between baronies.

**What we saw.** The cells are about 20 km apart, so their grades are gentle: the median step is 0.15 %, 1 in 1,000
is over 4.4 %, and the steepest on seed 2 is 22 %. Only escarpments and mountain fronts reach the wall, and most of
them are wilderness no barony holds. Steep steps (over 4 %) inside one barony: seed 2 34 → 16, seed 7 40 → 22.
Baronies with a spread over 4: seed 2 44 → 38, seed 7 36 → 32, nearly all from Tobler's function (with the wall off,
the same). River crossings seed 2 59 → 55, seed 7 72 → 73. People cv 0.46, 0.48 unchanged; seed 7's largest barony
4.0 → 4.3 times the mean.

**What it tells us.** At this grid, the cells average the land, so a jump in elevation shows up only as a few steep
steps. The wall matters at the mountain fronts; the everyday effect is Tobler's function making hills cost time both
ways, which keeps baronies rounder about their seats.

### A river is a toll by its flow: the land beside it goes to the nearer seat

**What changed.** The regrow after the river slice no longer treats every river as a wall, and no longer grows from
the nearest edge of each barony's land. Now it grows from the seats. Each opened piece goes to the barony whose seat
reaches it first. Crossing a river costs `RIVER_DAYS` (2) for each tenfold of its flow above `RIVER_FORD_Q`
(10 m³/s), never less than `RIVER_MIN_DAYS` (3): a brook 3 days, 3,000 m³/s about 5. All three are new knobs in
the pack. The crossing repair (`unCross`) had a bug: it looked at only one barony beside a bank. It now tries each
one, and no barony grows past GROW2 times its plain-cut people.

**What we saw.** The owner saw baronies stretched thin along the rivers. Over the walls, a bank piece went to whoever
was on its side, however far their seat was. "Spread" is a barony's moment about its seat over a disc's (1 is a disc
round its seat). Baronies with a spread over 4: seed 2 54 → 44 of about 1,300, seed 7 57 → 36 of about 1,500. River
crossings (a border straight over a river): seed 2 324 → 59, seed 7 251 → 72; on rivers of 3,000 m³/s and more,
1 each. Without the repair fix there were 6,675. Rivers that are a border: 81 % → 70 % of bank pairs on seed 2 (brooks
76 % → 67 %, great rivers 90 % → 81 %). People cv 0.48 → 0.46, the largest barony 3.9 → 4.0 times the mean. The
first try had no floor (a brook cost about 0.3 days): spread over 4 fell further, to 31, but rivers as borders fell to
60 %, and a close-up showed borders weaving bank to bank along brooks, with strips on the far bank. Close-up with the
floor: no weaving, and the long wedges between rivers are shorter; one strip is left by a seat on a 34,000 m³/s river.
The uncapped repair made one barony 4.9 times the mean.

**What it tells us.** A wall decides the border by which side a piece is on, not by who can reach it. A toll alone
is no better: where two seats are about as near, a small toll lets the line weave across the river. A toll with a
floor of a few days keeps borders on the rivers and still gives cut-off land to the nearer seat.

### Four-way corners on the river-sliced cells too

**What changed.** The four-way corner pass now looks at the land that holds each grid corner: a whole cell, or the
piece of a river-sliced cell at that corner. That piece can move to a barony beside it, as a whole cell can; before,
cells a river slices never moved.

**What we saw.** The owner's close-up still had two checker corners after the first pass. One was beside a sliced cell.
On seed 2 both are gone, and the inspector found no others in the window. Four-way corners counted by whole cells
1,633 → 1,525; river crossings 347 → 324; people cv 0.48, the largest barony 3.9 times the mean (unchanged).

**What it tells us.** A rule that skips the sliced cells leaves its faults exactly where the eye looks: by the rivers.

### No four baronies meeting at one corner

**What changed.** After the river snap, wherever four cells around a grid corner each border the next (four
baronies meeting at a point, or two crosswise like a checkerboard), one of them goes to a barony beside it in the
square: the cells with the fewest people first, to the smaller barony first, and only if fewer such corners are
left around the cell. Seats and cells a river slices never move. Then the river-crossing repair runs again.

**What we saw.** The owner saw a two-colour checker corner on the close-up. Seed 2, away from rivers: 4,853 four-way
corners (866 crosswise) → 1,633 (2 crosswise); seed 7 → 2,050 (5). A first try, moving the cell with the fewest
same-barony neighbours, made one barony 7.2 times the mean people; a move then only shifted the corner along, so 4,000
cells flipped back and forth each pass. People cv 0.48, the largest barony 3.9 times the mean (3.8 before); river
crossings 347 (308).

**What it tells us.** Borders on a square grid meet four at a point unless something breaks the tie. The corners left
sit where the land is so rich that each cell is a barony of its own, and four of them must meet.

### Barony borders on the rivers' exact lines: the cells sliced by the rivers

**What changed.** The cells a drawn river runs through are sliced by its line (meanders in) into their pieces, their
semi-cells (`semi-cells.js`), and the barony cut works on the pieces: the baronies are cut plain, then the land within
`SNAP_DAYS` (1.5) of a border grows back piece by piece from each barony's land, the river a wall, first capped at
`GROW` 1.5, then what is left from the nearest barony on its own bank capped at `GROW2` 2. Where both banks are one
barony and both meet a second at that point, the second takes the one bank's piece. The shader colours each piece by
its own barony, so a border on a river lies exactly on the drawn line. This replaces the quad cut (`river-cut.js`), the
stagger repair and the balance pass.

**What we saw.** The owner: colours crossing rivers, meanders ignored; "use the cell approach, slice it with the river
lines". On seed 2, of 107,257 piece pairs across a river (both held), 86,710 have a barony on each bank (the river is
the border) and 308 are a border straight over the river; seed 7 similar. With the second pass uncapped, 88,506 and
174, but the largest barony held 4.4 times the mean people (plain cut 2.6; capped at 2: 3.8). People cv 0.35 plain →
0.48.

**What it tells us.** The river only becomes a border where the land beside it is free to move: a cap on how much a
barony may gain is what keeps most borders on rivers without letting one barony swallow a valley.

### No barony colour crosses a drawn river

**What changed.** After the snap, a border that still crosses a river head on (the river inside one barony above the
point and inside another below it, so both banks change colour at once) is repaired: on one bank the barony across
takes the bank's cells at the crossing, or the land within `STAGGER_DAYS` (1 day) of it, so along a river only one
bank changes barony at a time and the border runs on the river before it leaves it. Of the four ways (either bank,
either barony) the one leaving the fewest crossings in the quads around it wins, and a move that leaves more is never
taken. Then a balance pass moves cells over the dry borders, from baronies above their plain-cut people to those
below. The snap's cap `GROW` went from 1.3 to 2.

**What we saw.** The snap fixed borders running beside a river but not the head-on crossings, which are what the
owner saw: seed 2 still had 7,189 quads where a border crossed a river (8,991 in the plain cut). With the repair: 0
(seed 7: 6,307 → 0); river quads where the river is the border between two baronies 13,828 → 24,670, baronies
in more than one piece 697 → 152. The cells per barony stay as spread as before (cv 1.62, against 1.59 plain and
1.67 snapped; the same largest). The people spread more (cv 0.39 → 0.44; 1,003 of 49,840 over twice `BARONY_PEOPLE`). The first try capped each repair at the
snap's `GROW` and left 3,300 crossings, and without the "no move that leaves more" rule two neighbouring quads traded
one cell back and forth for every pass.

**What it tells us.** The people that crossings cost sit in single dense riverbank cells, which can hold a third of a
barony's people, so a one-cell move is a big change in people but a small one on the map. Where the drawn rivers are
a cell apart, a border meets most rivers at a T-junction and runs a cell along it; that is the finest the history
grid can draw.

### Barony borders snapped onto the rivers, after a plain cut

**What changed.** The rivers are no longer walls while the baronies grow. The baronies are cut as if there were no
rivers; then every border moves onto a drawn river near it. The land within `SNAP_DAYS` (1.5 days) of a border
between two baronies is opened, and each barony grows back into it from the rest of its land and its seat, over a
river only at a toll, so a border with a river nearby lands on the river, each bank another barony's. No barony takes
more than `GROW` − 1 (0.3) of its people from its neighbours. The line is the one the map draws at its closest zoom,
meanders in (river-draw.js `drawnRiverLine`, cut into the grid's quads by river-cut.js), and the map's shader colours
each bank from the cells on its own side of that line, looking into the next quad when none of a quad's corners is
on its side.

**What we saw.** The owner: with every drawn river a wall, "the baronies are completely cut up". Seed 2, people per
barony: the plain cut has cv 0.35, 21 baronies under a quarter of `BARONY_PEOPLE` and 12 over twice it, and 19.7 % of
the border links between baronies lie on a river. Snapped: 24.6 % on a river, cv 0.39, 420 under, 139 over. Without
the cap (and a band of 0.75 days) 32.4 % lie on a river, but the sizes spread (cv 0.50, 680 under, 1,914 over).

**What it tells us.** At 8 m³/s the drawn rivers run about one cell (20 km) apart and a barony is 3–5 cells across,
so most rivers rise and run inside a barony, and no cut can make every river a border without cutting baronies into
strips. Rivers make borders where a border was going to be anyway; the rest of a border runs along the ridges between
streams and crosses small ones.

## 2026-11-29

### Villages off the banks of rivers that flood

**What changed.** A barony's seat (its village, where its travel times start) is no longer beside a river with a
flood season (the rivers' own regime from their twelve monthly flows, finish-hydro.js `Regime.FLOOD`, the Nile's). A
seed beside one still grows the barony as before, so the cut is unchanged, cell for cell; then the seat moves to the
barony's richest holdable cell beside no flooding river, if it has one. The floodplain stays the barony's land, farmed.
Steady rivers keep their villages on the bank. New villages as peoples spread sit at the same seats.

**What we saw.** The owner: "not to build villages etc close to rivers that are known to flood". Seeds are the
richest cells, and the riverbank makes a cell rich, so seats sat on floodplains. Seed 2: 13,484 of 34,357 seats beside a
flooding river before; 5,998 moved (median 25 km, nine in ten under 46 km, to a cell with a median 91 % of the old
one's people per km²); 7,486 stay, all in baronies with no cell beside no flooding river (an independent check finds
none that could have moved). Seed 7: 11,968 before, 5,038 moved, 0 that could have moved left. Seats beside steady
rivers 19,279 → 19,566.

**What it tells us.** People farm the flood's silt but live above its reach: on a terrace, a levee, a mound. A cell
here is about 20 km wide, so the baronies that stay are those lying wholly within a cell of a flooding river; their
village would be on the higher ground inside that cell, which the grid doesn't show.

### The land along the rivers held to the bank

**What changed.** The barony cut's leftovers pass (the land the seeds' grow didn't reach) now runs on plain travel
time, without the crests' tolls, and still never over a river. What no barony on its own side reaches within
`BARONY_MAX_DAYS` then goes over the river to the nearest barony across: stepping onto the river line is free, so a
bank can join the barony on the other side (only there does a barony hold both banks). A river cell joins a barony
whenever held land borders it, and chains along the river only through river cells with no other land beside them, so
a river can no longer carry a barony through unheld land.

**What we saw.** After the walls went in the owner saw baronies stop short of the rivers, leaving bare strips along
them. Seed 2, the cut alone: 18,754 holdable cells within 3 days of a barony's land were left bare, and 2,299 river
cells sat bare beside held land; 31,295 holdable cells beside a river were free. The cause was three things: the
leftovers pass kept the crests' tolls, so a strip between a river and a ridge cost more than 3 days to reach; a river
cell joined only if it was holdable itself; and land on a bank whose own side had no barony within reach was left out.
After: 0 and 0 (seed 7 too: 14,521 and 1,145 before, 0 and 0 after); 15,585 riverside cells free, all beyond 3 days
of any barony (steep land where one step takes days, and high-latitude frontier); free people 117 M → 51 M; held
1.779 B → 1.845 B; 34,357 baronies as before, median 75,185 → 76,966 people, largest 319 → 518 cells (a high-latitude
one, whose cells are small). A river is now a border for 88 % of its cells, against 96 % before. A first try that ran
the crossing again and again let baronies creep along river after river (the largest reached 1,045 cells), so it runs
once.

**What it tells us.** A border can follow a river without the river being a no-man's-land: the people on its bank
farm it, and where only the far side's lord is near, they answer across the water. Floods, which would keep people off
a bank, aren't modelled yet.

The walls now read their threshold from the map's (`LOOK.riverQ` in look-config.js, 8 m³/s) instead of `BANK_Q`
(5 m³/s), so a barony border follows only a river the map draws (owner: "only align baronies to rivers that are
visible"). This changes nothing today: the land's rivers are the traced ones, and tracing starts at 8 m³/s
(finish-config.js `riverMinM3s`), so no 5–8 m³/s river was ever a wall. Seed 2: the same cut, cell for cell.

### Rivers cut the land into its two sides

**What changed.** Every river with banks (from `BANK_Q`, 5 m³/s) is a wall in the barony cut: no barony seeds on a
river cell or grows over one, nor slips across where a river runs diagonally between two cells. Afterwards each river
cell joins the barony that borders it most (where it touches none, as where rivers meet, the river cells beside it
already joined). So a river is always a border, and the riverbank split below now does what it says.

**What we saw.** The split below had changed nothing: it claimed the cut made rivers borders, but only rivers over
150 m³/s carried a toll, and a soft one, so a barony usually held both banks and there was no far-bank barony to give
half to. The owner saw the river still uncut. Seed 2, 160,000 cells, the cut alone (no run): before, rivers ran through
baronies' middles, and the richest seeds sat on river cells and grew along them into one-cell strips. The banks either
side of a river cell were different baronies for 84 % of cells on 5–20 m³/s rivers and 97 % on 1,000 m³/s and more,
mostly because baronies are small. After: 96 % and 99.7 % (the rest where a barony wraps round a river's source). With the strips gone there are 34,357 baronies instead of 52,006, each larger.

**What it tells us.** A river parts the land as a ridge does: the people on each bank answer to the lord on their
side, and crossing it is what joins them. Check a claim about the cut on the cut itself.

### The riverbank cut into its two sides

**What changed.** A river cell's bank strip is split: half to the barony that owns the river cell, half shared among
the baronies owning the cells beside it that are not the river itself (none: the owner keeps both). (It assumed the
cut made rivers borders; it didn't until the entry above.)

**What we saw.** Nothing measured. The owner saw that the far bank got nothing: the whole strip, both sides, went to
whichever barony held the river cell.

**What it tells us.** A river feeds both its banks; where it is a border, each side's farmers garden their own.

### Settlers take the riverbanks first: a bank strip feeds as watered land, and a source settles its richest neighbour first

**What changed.** A river's banks count at the first techniques. Each river cell of at least `BANK_Q` (5 m³/s,
fading in up to twice that) adds a strip each side, `BANK_KM` (1.5 km) wide at 100 m³/s and × (q / 100)^0.4 as the
valley widens, that feeds as the land does watered (its castle-era potential, which leads the river onto it) instead
of rain-fed (`riverside` in baronies.js; the strip's share of a cell is its width over the cell's side, so it is the
same land at every Detail). A barony's `first`, and so its cap, gains it. Spreading arms one neighbour at a time, the
one whose cap is the largest (ties to the lowest barony), and the next once that one is settled; before, a source
armed every empty neighbour at once and the nearest seat came first.

**What we saw.** Nothing measured. The owner saw the first farmers pass the rivers by and settle dry baronies that
feed fewer, and asked why they don't take the riverbanks, "because plants grow there the best". Not flood farming:
that is a later technique.

**What it tells us.** The first farmers sought water before any technique moved it: the LBK's loess by streams, the
Fertile Crescent's springs and wadi banks, the Nile's and Indus's levees. A river's water table and silt water gardens
on its banks with no canal, so the banks fed as irrigated land did later. And a front of farmers picks where to go:
it follows the best land first and fills the rest after.

### The hover shows a barony's people; no line between a people and its daughter; numerals without a cap (the run unchanged)

**What changed.** The film carries each barony's people as (POP − b, people) pairs, shown again only when the count
moves by a tenth or to or from none (`showPeople`, `POP_STEP` in film.js; the shown count is the state's `bar.pop`, so
a replay from a keyframe matches). The hover's People line opens with it, to two figures ("~1,200 · Zisfe · the
court's own speech"). The shader keys the people line on the pattern's pair, so a daughter people draws no line against
its parent. A realm's numeral counts on past XX ("Varnek XXIV"), where it stopped at "XX+".

**What we saw.** Nothing measured. The owner asked for the people numbers in the hover, and found the line between a
people and its subculture needless: the pattern's change already shows the small difference.

**What it tells us.** Nothing about realms; a readout and drawing change. The run's choices are untouched (`bar.pop`
is read by nothing in the sim).

### Sites: tiers by people, roles on top; the capital at the ruler's best seat (plans only)

**What changed.** In [sites](realms/sites.md#tiers-by-people-roles-on-top-decided-2026-11-29) a settlement's tier is
its size by people (village a count, then market town, city, great city at `TOWN_PEOPLE`, `CITY_PEOPLE`,
`GREAT_PEOPLE`, ~1,000 / 10,000 / 100,000), and seat, capital, port, mining town, shrine town and garrison are roles on
top of it. The capital, in the first build too, is the ruler's best seat by population's seat score (wealth read as
people for now) instead of his own barony. The seat score's wealth later fills from the money chain already planned
(workshops, trade, the treasury, paid troops).

**What we saw.** Nothing measured. Three ladders disagreed: the States tiers by spacing, Christaller's spacings in
population, and seat and capital listed as sizes beside town and city.

**What it tells us.** Size and function are two things: Aachen was a capital and a small town. Capitals still drift to
the big, rich cities (Paris, Constantinople), because wealth draws the court, and a rich city's taxes and tolls are
what pay the stronger armies.

### Sites, the first build: seats and capitals, drawn by the map (plans only)

**What changed.** [Sites](realms/sites.md#first-build-seats-and-capitals-decided-2026-11-29) gets its first build:
two kinds, seats (every barony's seat from `baronies.js`) and capitals (the seat of each top realm's current holder's
barony), read from the film by the map, with no change to the simulation and no new film data. Capitals are pinned
always, seats as you zoom in, named in the hover card. Towns, houses, works, roads and ruins wait for the rules they
need.

**What we saw.** Nothing measured. Everything the two kinds need is already in the film: the seats, the holders and
their lieges.

**What it tells us.** A capital is where the court sits, not where the realm began: Aachen, then Paris. Tying it to the
holder's barony lets it move with the court for free, and the old capital stays a place on the map.

### Sites: one layer of places on the map, the States code to reuse (plans only)

**What changed.** A new plan, [sites](realms/sites.md): every place the history stands on the land is a site in a
barony, with a kind, an owner, a founding year, a cause and a fate. Settlements (seats, capitals, market towns, cities;
villages still a count) are drawn from the chiefdom phase on; the clergy's houses (temples, monasteries, mission posts,
shrines) and the military's works (castles, forts, watchtowers, walls) join them, and roads join them all. It answers
where the clergy's houses go, left open in religion.

**What we saw.** Nothing measured. The map shows realms but no places, though every barony already has a seat, and the
clergy's pull now counts houses that had nowhere to stand. The removed States tab already sites towns, mines, forts,
marches, castles and roads, and that code works.

**What it tells us.** Towns, temples and castles are one thing to the map: a point with a cause and a story. One layer
keeps one way to place, store and draw them. The States code is the starting point when it is built, not copied yet.


### The court's prestige reaches a barony through every ruler above it, by grip (culture; the run changes a little)

- **Changed:** in the culture drift, a barony's weight was `people × (1 + W_COURT)` when its own holder kept its
  culture at court, else `people`. Now the bonus is the share of all its rulers' weight that keeps its culture: its
  holder counts 1, each liege above × the grips of the links between (`grip.js`). A link's grip is `TENURE_GRIP` (0.5,
  every link inherited until tenure is built) × 1 within the reach (`ADMIN_DAYS × ADMIN_REACH`), else reach ÷ days,
  seat to seat. Every tier weighs 1 until the title ladder. `drift.js` also takes a `cut(b, a)` on each neighbour's
  pull, for religion's `GAP_CUT`; culture passes none.
- **Seen (seed 2, 3,000 years, 52,006 baronies):** almost no change. Until year 1,500 every 500-year reading is the
  same to the decimal. At year 3,000: 1,171 → 1,168 peoples alive, mean gap to the court 0.237 → 0.237, foreign holder
  7.9 → 8.0% of people, 1,484 → 1,479 broke free, 888 → 885 new peoples, 13,217 → 13,193 courts adopted. The share
  differs from the old rule in no barony before year 900 and in 62 of 43,694 at 1,200. The mean grip is 0.48 (the
  lowest 0.14), so the falloff works. `check-history` passes.
- **What it tells us:** the chain only matters where a barony's rulers keep different peoples at court, and on this
  world a barony, its holder and the lords above are one people in about 97% of places. Rank and tenure won't change
  that; mixed realms (conquest and homage across a culture line) will, and they grow late in a run. The rule is built
  for religion, where faiths cross peoples and a ruler's grip and zeal decide how fast his faith spreads.
- **Bugs:** none found. The chronicle counts that looked wrong were the reader's: realms made = founded + parted among
  heirs (600 years: 10,908 + 21,672 = 32,580), and every fall is a conquest. No barony rising up is known (see below,
  "war targets were kept within the reach").

### The clergy converts on its own, not only through the ruler (plans only)

- **Changed (in the plans):** the clergy gets its own pull on a barony's faith shares, from its houses (seat, temples,
  monasteries, mission posts) by travel days, multiplied by a ruler of the faith as patron (backing, by grip) and
  raised by the Missionary doctrine ([religion](religion/README.md#the-clergys-own-pull-decided-2026-11-29)). It
  replaces the booster on the ruler's zeal (`W_CLERGY`), which did nothing where no ruler of the faith pushed.
- **Why:** clergies converted ahead of rulers (Patrick, Ansgar a century before Scandinavia's kings, the Sufi orders,
  Buddhist monks into Han China), deepened belief after them (parishes and monasteries closing the lag), and kept a
  faith alive under rulers of another (Elizabethan Catholics, Orthodox monasteries under the Ottomans).
- **What it tells us:** a faith has two reaches, the ruler's chain and the clergy's houses, and they only partly
  overlap. Where the houses go is still open.

### Rulers pull faith by grip and zeal; a culture line weakens a faith's pull (plans only; the run is unchanged)

- **Changed (in the plans):** a **grip** on every vassal link, its tenure × a falloff past the reach, multiplied up the
  chain ([structures](cultures/structures.md#grip-how-firmly-a-link-holds-decided-2026-11-29)). Religion's ruler pull
  reads it strongly: each ruler above a barony pulls its faith shares by tier weight × grip × his faith's zeal
  (exclusivity and clergy), faster in towns ([religion](religion/README.md#the-rulers-pull-grip-and-zeal-decided-2026-11-29)).
  Culture's court prestige reads the same weights weakly. Between versions of one faith, the pull is cut by the
  culture gap of the people holding them, but the seat's pull isn't
  ([religion](religion/README.md#doctrine-axes)). The official faith gets no field: it is the ruler's.
- **Why:** three questions, worked through one after the other. *Is religion part of culture?* At the start, yes (each
  people has its own folk faith), but faiths cross peoples, a people can hold several, and the clergy acts across
  realms, so it stays a module of its own. *Do schisms follow culture lines?* Often (Latin and Greek in 1054;
  Chalcedon in 451; the Reformation along the Germanic–Romance line), but splits come within one people too (the Old
  Believers) and a strong head held a faith across many (the Latin Church), so culture works through weaker contact,
  not a schism roll. *Who decides a realm's faith, and how fast?* Whoever really holds the land: a centralised king
  (Henry's England), the middle tier in a loose realm (the princes at Augsburg, 1555), a baron hardly at all. And the
  official faith can turn in a lifetime (Vladimir, 988; England four times in 25 years) while belief follows over
  generations (Duffy on the English parishes; Bulliet's two to three centuries for Iran), and many rulers didn't push
  (the Ottoman Balkans, the Mughals). Language never turned by decree: about three generations once a shift begins
  (Fishman), centuries for Latin in Gaul and Arabic in Egypt.
- **What it tells us:** a ruler's reach into belief is a matter of how he holds the land, not how high his title is,
  and of whether his faith pushes. A weight fixed per layer (strong for faith, weak for culture) was the first idea
  and the wrong shape: it would make every ruler a Vladimir.
- **Built so far:** the culture half, the court by grip (the entry above). Religion's half waits for the religion module.

### Names, and the hover reads the mood off the film (page only; the run is unchanged)

- **Changed:** every people, barony and realm has a name (`names.js`). A seeded people rolls a sound set (onsets,
  vowels, endings, a lean to short or long names); one that splits off keeps its parent's with `SOUND_DRIFT` (3) sounds
  swapped. A barony is named by its first settlers and keeps it; a realm takes its first barony's name, a later realm
  there a numeral. Names are functions of the history seed and the film, so nothing is stored. The census, chronicle
  and a new hover readout use them. The film gains each barony's mood as the readout words it: the band of each meter
  (content, uneasy, angry, in revolt) and of the speech gap, a diff only when a word changes, with a margin of 3
  (0.03 for the gap) past the edge before it moves back.
- **Seen before:** "realm 12" and "people 3" told nothing, and the map had no way to ask a place its story. A first
  try put the meters on the film as numbers, a diff whenever one moved 5: 9.2 million pairs in 1,500 years against
  0.8 million for holders, lieges and cultures, an 80 MB film. As words: 2.0 million, 23 MB. A margin of 8 instead of
  3 saved only a fifth (500 years: 133,000 → 103,000 pairs), so most of what is left is real change.
- **What it tells us:** names make a history readable, and related peoples sounding alike make the splits visible
  in words. The film should carry what the viewer reads, not what the sim computes: the meters churn every month, but
  their words change only every few decades a barony.
- `check-history` passes (the played film's moods match the last map's).

### Peoples: cultures drift, split, and colour how realms hold together (the culture module, first build)

- **Changed:** a culture module (`modules/culture.js`) on a drift engine faiths will share (`drift.js`). Each barony
  holds one culture and a version of its language, a point that takes a random step each year (`DRIFT` 0.015 a
  year's root) and is pulled towards the versions it touches of the same people (`PULL` 0.02 a year, a quarter as
  much across a top realm's border, `PULL_BORDER`; a barony whose holder keeps that culture at court weighs
  `1 + W_COURT`). Once a decade, baronies farther than `SPLIT_DIST` (0.7) from their people's mean, grouped by
  adjacency, become a new people if they hold `SPLIT_MIN` (3,000) people and less than half of it. Seeded peoples
  start one per seed; settlers take theirs along. Each realm keeps a court culture, its seat's; at a crowning the
  ruler may take up the core's (`NATIVE` 0.3 × the share not of the court's culture ÷ (1 + `W_COURT`)). It reaches
  the rest through three terms: the people's meter loses `W_CULTURE` (20) × the gap between a barony and its court
  (1 across a people's line, else the distance ÷ `SPLIT_DIST`); homage across a culture line needs a ratio
  `1 + HOMAGE_FOREIGN` (1) times as high; a vassal of the same people is held `1 + KIN_REACH` (0.5) as far. The
  chronicle has two new kinds, New peoples and Courts. On the map, colour stays the realm and the pattern becomes
  the people, tone on tone; the realms' flags give way while culture runs.
- **Seen before:** the map said only who rules. A realm over many peoples and one people under many realms looked the
  same, and nothing made a conquered land harder to hold than a home one.
- **What it tells us:** a people is the line it keeps (Barth, 1969): versions of one speech drift apart where nothing
  binds them, and shared rule and a court that speaks it hold them together. Rule over another people costs more
  (mismatch, the harder homage), which is why empires of many peoples needed more to hold them.
- **Not measured.** A smoke run (40,000 cells, 600 years): 255 peoples seeded, 15 courts switched, no splits yet (a
  split takes the drift about 700 years or more at these knobs). `check-history` passes.

## 2026-11-28

### Rulers die, and heirs share the land (succession, simplified)

- **Changed:** a first, simplified succession module (`modules/succession.js`, marked simplified in its code). Every
  realm has a ruler with an age and a dynasty; each year the ruler may die, a Gompertz chance by age (`DEATH_AT_20`
  0.012, doubling every `DEATH_DOUBLING` 9 years); the new ruler is `HEIR_AGE` 25 ± 10. With `succession.split`, the
  land is shared among one to `HEIRS_MAX` (4) heirs, each further heir with `HEIR_MORE` (0.35): the eldest keeps the
  seat, each younger heir takes the farthest barony and the land nearest it, kin to the eldest, under the same liege.
  The chronicle has a new kind, Heirs.
- **Seen before:** after war targets were kept within the reach, no barony rose up and nothing broke realms apart
  but vassals leaving; realms only grew.
- **What it tells us:** chiefdoms broke at succession more than at revolt. A chief's land was shared among his kin,
  and a chiefdom grown under one strong chief came apart at the next death (Anderson's chiefly cycling; Cahokia,
  Hawaii before Kamehameha).
- **Not measured yet.** A smoke run (seed 2, 40,000 cells, 300 years): 3,482 heirs' shares, ruler ages 15–66
  (median 34). `check-history` passes.

### Fields before the plough: a tenth of the land worked

- **Changed:** a barony's cap with the first techniques is the Food tab's potential × `FIELD_SHARE`, 0.1 (range
  0.05–0.25), in growth, food, the meters' room, seeding and spreading. The barony cut is unchanged.
- **Seen before:** about 40 people a km² from the start, so 2,150 million by 7500 BCE on seed 2 (Earth then: a few
  million), and a 56-barony realm ruled millions.
- **What it tells us:** the land's potential is the land fully worked. Hoe farmers with stone axes cleared gardens by
  the village (Bogaard), a few people a km² across a region (Linear Pottery: about 5–10 in its settled loess). The
  other half of the surplus stays: every seed farms from the first year, which the foragers module is for.
- **Measured** (seed 2, 2,500 years): 1.1 M people at 9750 BCE, 56 M at 9000 BCE, 196 M by 8000 BCE and level
  after (was 2,150 M). The land fills by 8500 BCE (47,600 baronies held, was 51,400: 4,400 can't hold a seed or
  settlers now). Earth had a few million then, so still about 40× too many: everyone farms from the start.

### War targets lie within the reach

- **Changed:** a war's target barony must itself lie within `ARMY_DAYS` of the attacker's seat. Before, any
  neighbour of a barony in reach would do, one more hop of about 2.4 days, so the real reach was about 5 days.
- **Seen before:** the biggest realm held 55–64 baronies (60,000–95,000 km², a state's size) though 3 days from a
  seat reach only 7 baronies at the median (about 11,000 km², a complex chiefdom).
- **What it tells us:** a reach is where the army can walk to, not where its last village can see.
- **Measured** (seed 2, 2,500 years, with the field share below): the biggest realm with its vassals holds 32–38
  baronies (was 55–64); about 14,900 free realms hold 47,600 baronies, 3 each (was 5,100 and 10); 1,640 vassals;
  211 broke free, 164 beaten back. **No barony rose up** (was 10,961): the meters anger only land past the reach,
  and a realm now never holds any. A chiefdom that never breaks from within is the next gap: real ones split at a
  succession (Anderson's chiefly cycling), not from distance.

### The core is tribal: war within 3 days, homage only within reach

- **Changed:** a realm fights only within `ARMY_DAYS` of its seat, now 3 travel days (range 1–5; was 15, a
  castle-era army's range), and homage binds only a realm whose seat is within the reach (`ADMIN_DAYS` ×
  `ADMIN_REACH`, 3 days), seat to seat over the two realms' land; farther, the demand is a barony.
- **Seen before:** with no culture, religion or tech, the core grew realms of 450–600 baronies and vassal trees of
  thousands. Wars looked 15 days out and kept what they took however far it was; homage bound a realm at any
  distance. The 3-day reach only made the far lands angry.
- **What it tells us:** without writing, roads or a nobility to hand land down to, a realm is a tribe or a chiefdom:
  a few villages, breaking at the next bad succession (Cahokia, Hawaii before Kamehameha). Tribal war was fought
  against neighbours a day or three away (Turkana raiders gather over 1–3 days; Talheim and Schöneck-Kilianstädten
  were raids on nearby villages); the long raids, an Iroquois party's 20 days, were small and took no land. Bigger
  states should come only from the modules that cause them: vassalage in diplomacy, an elite, admin tech raising
  the reach.
- **Measured** (seed 2, 2,500 years, 9750–7500 BCE; the old run's figures at 6000 BCE after 4,000): the biggest realm
  with its vassals tops out at 55–64 baronies from 9250 BCE on and stays there (was 450–840); about 5,100 free
  realms hold 51,400 baronies, 10 each on average (was 878 and about 59); 1,000 vassals (was 8,800); 268 vassals
  broke free and 176 bids were beaten back in 2,500 years (19,272 and 29,805 in 4,000). Expected a few baronies to
  about ten: the average is that, the biggest is five times it.
- **Checked (barony size, seed 2):** a barony is 1,188 km² at the median (p10 381, p90 3,009; 34 km across), cut to
  hold 60,000 people at castle-era potential, so small where food is rich. A barony's neighbour is 2.4 days away at
  the median, and 3 days from a seat reach 7 baronies (p90 17), about 11,000 km²: a complex chiefdom's size. A
  realm of 56 baronies is 60,000–95,000 km², a state's. It outgrows the reach because a target only needs a
  neighbour within 3 days (one more hop, about 5 days), and vassals within reach bring land beyond it.
- **Seen beside it:** the people are far too many for the time. A barony holds about 50,000 at the first
  techniques' potential, about 40 a km², and the world reaches 2,150 million by 7500 BCE (Earth then: a few
  million; early farmers lived at a few a km²). So a 56-barony realm rules millions, not a chiefdom's thousands.

### Homage needs three times the target's baronies (`HOMAGE_RATIO`)

- **Changed:** with `war.rank` on, a realm demands homage only of a target it outnumbers `HOMAGE_RATIO` (3, range
  1.5–5) to one in baronies, a stand-in for one rank of difference until titles have ranks; otherwise it demands a
  barony. Before, any margin was enough, even one barony.
- **Seen (4,000 years; before → after):** vassals broke free 19,272 → 6,181; failed bids 29,805 → 10,320; vassals
  8,788 → 7,539; free realms 878 → 1,030; the biggest realm 599 → 460 baronies; people 2,049 → 2,196 million.
  Revolts (baronies rising) 42,625 → 50,318, realms fallen 66,676 → 76,143.
- **What it tells us:** a lord swore to a clearly greater lord. A rank was about 3–10 of the one below (a county a
  dozen castellanies, England about 200 baronies under one king), and a vassal nearly as big as its liege soon
  outgrows it: with the gap, two in three of the break-aways never happen.

### Open: one ordinary attack in five is hopeless (measured only, nothing changed)

- **Seen (4,000 years, loyal vassals and `BID_ODDS` on):** ordinary wars between realms kill about 0.015–0.037 % of
  the people a year, angry and greedy bids another 0.004–0.026 %: about 0.06 % a year in all, under the 0.1–0.5 % a
  year usually guessed for pre-modern war. The 3.0 billion dead over 4,000 years is that rate adding up, not a
  slaughter. Wars come due 0.05 → 0.34 times per free realm a year; 14–27 % find no one in reach. Most demands are
  for a title; 45 → 81 % are yielded, and attackers win about half the fights that follow. Fights grow from about 3
  to 24 baronies a side.
- **The one odd number:** about 19 % of fights start with the attacker's odds under 0.1, and only 3–5 % of those win.
- **What it tells us:** the war dead are plausible; the count looked large only because 4,000 years is long. But a
  ruler, like an angry vassal, rarely starts a war he can't win. The likely next step is the same gate as `BID_ODDS`
  for ordinary wars, measured first.

### Stripes in nine patterns; the card's speed is a slider (the map)

- **Changed:** a break-away's stripes are lines in six directions (every 30°) or one of three crosses, nine patterns
  that sibling break-aways take in turn (were four directions). The stripe controls moved into a Visuals foldout, the
  chronicle into a foldout of its own. Speed is a log slider from 5 seconds a month to 50 years a second (was 10, 50,
  200 or 1,000 years a second), and a bar under the scrub shows how far the history is built. Only the map and the
  card changed, not the rules.
- **Seen:** not looked at over a long run yet.
- **What it tells us:** nothing about history; more siblings of one empire can be told apart.

### Ten realm colours, and the stripes stay with a live switch (the map)

- **Changed:** the realms take ten colours, the eight categorical ones and two more (`realm-9` orchid, `realm-10`
  indigo). The History card has a Stripes switch, Spacing (30–300 km) and Width (15–60 %), live during a run. Only
  the map changed, not the rules.
- **Seen:** the stripes first read as confusing; once empires grew large they read fine, so they stay, adjustable.
  Ten colours pass the palette check on every pair (normal sight 15.1 at worst, colour-blind 6.0, legal with
  labels); an eleventh does not. Grey and white fail: they read as no colour, and on this map as unheld land or ice.
- **What it tells us:** nothing about history; it is how the map tells more neighbours apart.

### An angry vassal rises only when it could win (`BID_ODDS`)

- **Changed:** a vassal whose lords are in revolt fights to go free only when its odds of winning reach `BID_ODDS`
  (0.25, range 0.1–0.5); below that it stays angry and waits for its chance. Greedy bids (a vassal that has outgrown
  its liege) are unchanged.
- **Seen (4,000 years, loyal vassals on; before → after):** failed bids 6.1 million → 29,800, or 193 → 1.5 per vassal
  freed; vassals freed 31,400 → 19,300; people at the end **177 → 2,049 million**; 1,488 → 878 free realms, 10,280 →
  8,788 vassals, the biggest realm 487 → 599 baronies. No vassal bid over 100 times in the first 2,000 years. With
  loyal vassals off: failed bids 2.1 million → 46,700, people 1,177 → 1,984 million.
- **Loyal vassals, measured again with the gate:** on against off, 878 against 1,010 free realms, 8,788 against 6,737
  vassals, 19,300 against 42,100 freed. Now it does what it should: realms hold together because their loyal
  vassals stand with them, and the population isn't hurt by it.
- **What it tells us:** anger is not a plan. Discontented lords grumble for generations and rise when the liege is
  weak: a minority, a disputed succession, a lost war (the Anarchy under Stephen; the barons against John after
  Bouvines). A revolt with no chance isn't fought; it waits.
- **Still open:** war deaths over 4,000 years are now 3.0 billion, against about 2 billion living at the end. About
  40 % are angry bids and nearly all the rest ordinary wars between realms, measured since (the Open entry above: the rate is
  plausible). A failed bid still costs the rebel nothing but men.

### Break-aways are striped in the colour of the empire they left (the map)

- **Changed:** a realm that rose up or went free is striped in its old empire's colour while the realm it left still
  holds land; break-aways from one realm take the four stripe directions in turn. Only the map changed, not the rules.
- **Seen before:** when an empire split, the two halves looked like any two strangers: nothing on the map said they
  had been one.
- **What it tells us:** a split leaves a claim behind. The realm that was left still calls the break-away its own (a
  rebel duchy, a lost province), and that claim is history's next war; the map should show it until the old realm is
  gone.

### Loyal vassals fight on the liege's side (feature `war.loyal`, on): measured, it makes things worse for now

- **Changed:** when a vassal fights to go free, the liege's other direct vassals whose lords are not in revolt fight on
  its side: their people count in the "has it outgrown its liege" test and in the battle, and their levies bleed too.
- **Seen (4,000 years, `war.loyal` off → on):** failed bids 2.1 million → 6.1 million (31 → 193 per vassal freed);
  vassals freed 67,300 → 31,400; at the end 1,758 → 1,488 free realms, 4,097 → 10,280 vassals, and **1,177 → 177
  million people**. Fewer died in war in all (5.9 → 1.9 billion), only because there were far fewer people to die.
- **What it tells us:** loyal vassals do hold realms together (more vassals, fewer break-aways), as Henry II's barons
  did in 1173–74. But with every angry vassal still trying every year, a stronger liege only means more doomed
  revolts, and now the loyal vassals' men die in them too: the population never recovers. The missing piece is the
  one the open entry below names: a rebel rises only when it has a real chance, and a failed bid costs it. Until
  then, these numbers are not history.

### Open, now answered by `BID_ODDS` above: most bids for freedom fail, and they kill too many

- **Seen:** by about 6,770 BCE (3,230 years), 149,000 vassals tried to break free and were beaten back, against
  14,000 that made it, 10 to 1. Nearly all were small, 1 to 10 baronies, leaving big realms (11 or more baronies),
  most often a free realm's direct vassals. War deaths reached 51 million of 227 million people by 8,950 BCE, mostly
  from these failed bids: every angry or strong vassal tries every single year.
- **What it suggests:** a liege doesn't stand alone against a rebel. Its loyal vassals fight on its side (it was their
  oath, and the rebel's lands went to the winners: Henry II's barons crushed his sons' revolt of 1173–74). A bid needs
  a real cause and a chance, not a yearly try; a failed one should cost the rebel (its title, its lands). Not built
  yet: the next step, measured first.
- **Measured (2,000 years, each bid's odds of winning as it was made):** the angry bids are the whole problem. Without
  loyal vassals, three in four angry bids had under a 1 % chance and 3–5 % of angry bids won; with them, 91 % had under
  1 % and 0.6 % won. The same vassals try again and again: by year 2,000, 1,233 vassals (2,933 with loyal vassals) had
  bid over 100 times. Angry bids made 68 % of the war dead by then (92–97 % with loyal vassals). The greedy bids are
  sound: by their rule they are made at better than even odds, and about two in three win.
- **Why they keep trying:** a vassal's lords are angry mostly at distance from the top seat and at the shame of having
  yielded. Losing changes neither, so the anger never cools, and nothing asks whether the bid could win.

### The chronicle names the cause, counts the dead and is measured

- **Changed:** "fell" became "A conquered B" (or "overthrew", when rebels take the last barony). A revolt ("rose up and
  broke away"), a vassal breaking free (its lords in revolt, or grown stronger than its liege) and a failed bid
  ("beaten back") are separate entries. The History card counts everyone killed in war, filters the chronicle by kind
  and by realm, and measures the break-aways: how many, how big, and the size and depth of the realm they left.
- **Why:** to measure before changing anything. "Broke away" mixed two causes, and nothing showed at what level the
  break-aways happened.
- **What it tells us:** break-aways happen at the bottom. Almost none is over 10 baronies, none over 50; a realm
  breaks off its edges, it doesn't split in halves.

### Vassals can leave (feature `war.leave`)

- **Changed:** once a year a vassal may fight to go free: when its lords' meter is in the revolt band (≤ −80), or when
  its war pressure passes `LEAVE_PRESSURE` and its whole following outnumbers its liege's own people `LEAVE_RATIO` to
  one. One battle by strength; won, it is free.
- **Seen before:** a vassal stayed a vassal forever, so realms could only grow. On seed 2, by year 2,500: 51 free
  realms, 22,982 vassals, the biggest realm 16,802 baronies. After all four of this day's war changes: 1,890 free
  realms, 4,450 vassals, the biggest 414 baronies.
- **What it tells us:** loyalty is kept, not owned. A lord whose lords are furious, or whose vassal has outgrown him,
  holds his realm only as long as he can answer them. Great vassals outgrowing their kings is how the Carolingian
  realm came apart, and why the dukes of Normandy and Burgundy could act as kings.

### War weariness (feature `war.weariness`)

- **Changed:** each battle adds `W_DEAD` × the share of a side's people killed; it fades with a half-life of
  `WEARY_YEARS` (10) and divides the war pressure, W / (1 + weariness).
- **Seen before:** the dead didn't matter. A realm that had just lost a sixth of its levy could start the next war the
  moment its pressure came due.
- **What it tells us:** wars exhaust the people who fight them. A generation that has buried its sons is slow to start
  another war, which is why peace tends to follow the bloodiest wars, not the cheap ones.

### Only a greater realm demands homage (feature `war.rank`)

- **Changed:** homage (the whole realm becoming a vassal) is demanded only by a realm of more baronies than its target,
  a stand-in for rank until titles have ranks; a smaller realm demands a single barony instead.
- **Seen before:** any realm that won a war could make any other its vassal, a small one swallowing a big one's whole
  tree.
- **What it tells us:** a lord swears to a greater lord, not a lesser one. Homage follows rank and power; a small realm
  can't credibly ask a bigger one to kneel, so it fights over land instead.

### Homage costs years of tribute (`TRIBUTE_YEARS`)

- **Changed:** giving homage is priced as `TRIBUTE_YEARS` (15) of tribute, `TRIBUTE_SHARE` of the people a year, not
  one year's. A realm now yields it only when it would almost surely lose a fight (about 97 % odds against it).
- **Seen before:** homage was always yielded: it cost 5.5 % of the target's people, a fight at least 10 %. Whole realms
  with all their vassals flipped from one liege to the next at every demand, so empires built up and flipped at a
  stroke, and one realm held about 16,800 of 48,000 baronies by year 1,250.
- **What it tells us:** power isn't given away lightly. Submitting means paying for a generation and losing your
  freedom, so rulers fought rather than kneel, and empires that grew by agreement alone hardly existed. They were
  built by force, or by marriage and inheritance, and the people who built them had to want power badly enough to
  take it.

### The module picker

- **Changed:** the History card lists the modules and their features as switches; a change applies on Run again.
- **Why:** to see what one rule does by running without it (homage first: with it off, every war takes one barony).
