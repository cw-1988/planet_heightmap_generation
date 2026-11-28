# Rolled life: plants and animals of the world's own (in design)

Part of the [empire history design](../README.md). **Status: parked (2026-11-28), the later target.** The land animals are worked out (steps 1–16, 2026-11-27); plants and
the sea were still to come. It was too much to build first, so the first version is a fixed list of Earth species
([Earth life](README.md)). This design replaces those rows later; every rule asks for roles, so nothing else changes.

## Why

[Disease](../disease/README.md#new-afflictions-are-rolled-from-the-place-they-start) already rolls afflictions of the
world's own, each tied to a cause. Plants and animals are the bigger version: a world where the best mount is a large
dog-like hunter, or where nothing can pull a plough, makes a different history (the Americas had no draught animals,
so the wheel stayed on toys). Earth's species are one roll out of many.

## What's decided

- [ ] **Roles, not species** (decided 2026-11-26): every rule asks for a role (mount, draught, pack, staple grain…), and
  species fill them. Earth's species are the default fill. See
  [livestock](../economy/livestock.md#roles-not-species-decided-2026-11-26).
- [ ] **A world layer, under the history** (decided 2026-11-26). A seed rolls its life once, before any history, and
  every layer reads the same rows: farming's food map, the map views, and the history's goods, techs and edges. An
  imported Earth keeps Earth's species. This reaches into farming's code (its crop list becomes the rolled one), which
  is the cost.
- [ ] Not chosen: a module of the history (the food map would show Earth's wheat while the history grew a rolled grain:
  two answers for one world).
- [ ] **Lineages per landmass** (decided 2026-11-26). Each landmass rolls its own lineages; landmasses that touch, or
  sit within a short crossing (Britain and Europe), share them. Inside a landmass a species reaches along its climate
  band, so a long east–west landmass spreads crops and herds further than a north–south one (Jared Diamond's axis
  argument, debated). Herds, crops and the diseases from the herds cross between landmasses only when their peoples
  meet, so a Columbian exchange comes out of contact with no rule of its own. This works on Generate's world, which has
  landmasses but no plate history.
- [ ] Not chosen: lineages only from the plate history (splitting when continents rift, mixing when they join).
  Generate has no plate history; Evolution could refine the per-landmass roll this way later without changing what the
  history reads.
- [ ] **A few physical traits; size and diet make the trade-offs** (decided 2026-11-26). Each trait is read by a rule
  that already exists, and no species gets a point budget.
  - **Animals:** body mass; diet (grazer, browser, omnivore, meat-eater); temperament, worked out as Diamond's tests
    in [step 6](#6-tamability-why-horses-and-not-zebras-decided-2026-11-27) (an animal fails on its weakest trait, and
    wariness of people carries over); and a climate band. The roles follow from four work traits (load, pull, speed,
    endurance) gated by temper and panic, in [step 8](#8-work-what-a-kept-animal-can-do-decided-2026-11-27); mass sets
    their ceiling. Mass costs food, which grows as mass to the ¾
    power (Kleiber's law), and slows breeding, so big herds are hungry and slow to come back after a famine or a war.
    Each step up the diet costs about ten times the land (Lindeman).
  - **Plants:** farming's climate envelope, plus yield, storage life and harvest timing. The highest yields (tubers) keep
    worst; grains store and ripen together, so they can be counted and taxed (James C. Scott, *Against the Grain*,
    2017, debated).
- [ ] Not chosen: a point budget per species (an arbitrary number, and no one could trace why a roll came out as it
  did).
- [ ] **The food chain is checked once, against what the land grows** (decided 2026-11-26). Each place's plant growth
  comes from its temperature and rain (the Miami model, Helmut Lieth, 1975). Grazers may eat a share of the growth in
  their climate band on their landmass; each step up the diet gets about a tenth of the step below (Lindeman). A species
  whose land can't feed enough of it to last (a few thousand head, after the "50/500" rule of conservation biology,
  debated) is rolled again. Kept herds use the same sum per barony: pasture feeds head × mass^¾, so big beasts need
  more pasture a head with no rule of their own.
- [ ] **Wild populations move through time, cheaply** (decided 2026-11-27, replacing an earlier "not chosen"). Each
  species grows toward its region's ceiling at its own rate
  ([step 10](#10-growth-one-rate-for-every-species-people-too-decided-2026-11-27)), predators and prey rise and fall
  through diet breadth, and herds move by month on four guild fields
  ([step 13](#13-seasons-and-migration-the-wild-in-time-decided-2026-11-27)). The history reads it all: hunting returns,
  danger, furs, and the routes nomads follow. Region totals and four fields keep it cheap; no animal is moved one by
  one.

## The generator, step by step

Depth is welcome here: this layer is the cause behind how lopsided a world's history is, so it gets as many traits as
the history can read.

1. [Body plans: what an animal is built from](#1-body-plans-what-an-animal-is-built-from-decided-2026-11-27)
2. [Deep history: which lines exist, and where](#2-deep-history-which-lines-exist-and-where-decided-2026-11-27)
3. [Radiation: filling the niches](#3-radiation-filling-the-niches-decided-2026-11-27)
4. [Ranges: habitat regions, and species that wander](#4-ranges-habitat-regions-and-species-that-wander-decided-2026-11-27)
5. [People arrive: what hunting leaves](#5-people-arrive-what-hunting-leaves-decided-2026-11-27)
6. [Tamability: why horses and not zebras](#6-tamability-why-horses-and-not-zebras-decided-2026-11-27)
7. [Wild danger: hunts and attacks, fought like battles](#7-wild-danger-hunts-and-attacks-fought-like-battles-decided-2026-11-27)
8. [Work: what a kept animal can do](#8-work-what-a-kept-animal-can-do-decided-2026-11-27)
9. [Products: what a herd yields, in real units](#9-products-what-a-herd-yields-in-real-units-decided-2026-11-27)
10. [Growth: one rate for every species, people too](#10-growth-one-rate-for-every-species-people-too-decided-2026-11-27)
11. [Commensals and pests: who comes to people uninvited](#11-commensals-and-pests-who-comes-to-people-uninvited-decided-2026-11-27)
12. [Breeds and hybrids](#12-breeds-and-hybrids-decided-2026-11-27)
13. [Seasons and migration: the wild in time](#13-seasons-and-migration-the-wild-in-time-decided-2026-11-27)
14. [Looks and names: from numbers to animals](#14-looks-and-names-from-numbers-to-animals-decided-2026-11-27)
15. [Arrivals: what happens when a species reaches new land](#15-arrivals-what-happens-when-a-species-reaches-new-land-decided-2026-11-27)
16. [People: the ladder to civilization](#16-people-the-ladder-to-civilization-decided-2026-11-27)

- [Presets](#presets-decided-2026-11-27): which plans a world leans toward

### 1. Body plans: what an animal is built from (decided 2026-11-27)

Each axis is a deep choice, made once when a line is founded and barely changed after (a slow trait). Every option
below exists on Earth somewhere, except six limbs, which breaks no physics but has no Earth precedent.

| Axis | Options | What it changes |
|---|---|---|
| Skeleton | Bones inside; a shell outside (insect- and crab-like); soft with a shell (snail-like) | A shell doesn't cap size by itself; its line's breathing and moulting do (see the locks below). Small things still matter: silk, honey, wax, lac and cochineal dyes, pollinators, locust plagues |
| Limbs | Four, six or none with bones inside; six, eight, ten or more with a shell | Dear to change with bones inside (six is a founding roll, Random only); cheap with a shell |
| Warmth | Warm-blooded; in between; cold-blooded | Food: a cold-blooded animal eats roughly a tenth of a warm-blooded one its size (Kenneth Nagy, 1987). Growth: warm-blooded young grow many times faster (Grady et al., 2014, who put many dinosaurs in between, debated). Cold slows the cold-blooded: no ploughing in a cool spring, no mount in a northern winter |
| Breathing | Lungs breathed in and out; flow-through lungs with air sacs (bird-like); through damp skin; gills | Air sacs take more oxygen per breath (bar-headed geese cross the Himalaya) and lighten the body: the way to giants and to mounts for high plateaus. Skin breathing caps size and needs damp |
| Cover | Fur; feathers; scales or scutes; armour plates; bare damp skin | Warmth (how cold a place it can live in) and goods: wool, down and quills, scaled leather, shell and horn |
| Young | Born inside; born tiny and finished in a pouch; shelled eggs on land; eggs in water that hatch as swimming young; born alive without milk | How fast a herd grows back, and whether it needs water to breed. Pouch-bearers run about a third cheaper on food than placental mammals (Dawson and Hulbert, 1970) |
| Milk | From glands; from the crop (pigeons and flamingos feed their young a secreted milk); none | Dairy without mammals is possible but rare: a bird-like line rolls crop milk at low odds |
| Stance | Legs under the body; sprawling; two legs; hopping; limbless | Riding and endurance. A sprawling animal can't breathe and run at once (David Carrier's constraint, 1987), so it's poor over distance and in harness. Legs under the body carry and pull best; a two-legged runner takes a light rider (ostriches have been raced); a hopper is cheap at speed but bounces a rider; the limbless are never ridden |
| Flight | Flies; lost it; never had it | Flyers have a mass cap (the largest flying bird, *Argentavis*, ~70 kg; the largest pterosaurs perhaps 200–250 kg, debated). Flight is lost where nothing hunts on the ground (the dodo, the moa) |
| Gut | Grinding teeth and a simple stomach; a chambered stomach that chews the cud; a big hindgut; a beak and a gizzard; a short meat-eater's gut | Cud-chewers get the most from middling forage; hindgut feeders live on poor, bulky forage by eating more of it (Christine Janis, 1976), which is why horses outlast cattle on a winter steppe. Sets fodder per head and which pasture will do |
| Society | Alone; pairs; territories; herds that follow a leader; colonies of sterile workers | Herding needs a leader a person can replace; colonies give honey and wax |
| Defence | None; horns or tusks; armour; spines; venom | Hunting risk and wild danger; ivory and horn |
| Mind | Instinct; learns; learns from others | How trainable it is, and how cunning a hunter |

- [ ] **Size has a ceiling per plan** (the square–cube law: weight grows faster than the strength of the bones):
  bones inside with air sacs ~50–80 t (sauropods); bones inside with in-and-out lungs ~15–20 t (*Paraceratherium*,
  the largest land mammal); skin breathers a few hundred kilograms on land; shelled lines whatever their locks allow. The
  step-2 top size for a landmass can't exceed it.
- [ ] **Physics rules out what can't work:** bare damp skin in a desert, a cold-blooded animal active through a polar
  winter, eggs in water far from water.
- [ ] **History reads the plan**, with no rules of its own: milk, wool or down, pasture per head, work in the cold,
  where an animal can live, how far it walks, what it carries.

#### Shyness, wariness and adaptability (decided 2026-11-27)

How an animal reacts to people, hunters, prey and anything new runs through hunting (step 5), taming (step 6), danger
(step 7), pests (step 11) and arrivals (step 15). It's three numbers, two traits and one state, for predators and prey
alike.

- [ ] **Shyness, a trait:** how an animal treats anything it doesn't know. A shy one flees or hides from the
  unfamiliar, a bold one walks up to it (neophobia; the bold–shy scale of animal personality: Wilson et al., 1994; Sih
  et al., 2004). It's where every new entry on the wariness list starts.
- [ ] **Wariness, a state: a short list per species, one entry per thing it has met,** each from 0 (ignores it) to 1
  (flees on sight): a hunter kind (people among them), a bigger rival, a toxic prey, a trap or a poison. An entry moves
  away from shyness either way: up when the thing proves dangerous (a kangaroo learns dingoes), down when it proves
  harmless (**habituation**: Nara's deer taking crackers, city foxes, Galápagos birds landing on Darwin's gun). A
  kangaroo might hold dingoes 0.9, people 0.8, eagles 0.6, and foxes nothing until the first fox. An entry fades back
  toward shyness when its thing has been gone for long. A byte an entry, kept only for things actually met.
- [ ] **Adaptability, a trait:** how fast entries move to the value that fits. Learning moves them within a lifetime,
  and the Mind axis above decides whether the young pick them up from their elders: crows trapped by people in masks
  taught the mask to their young and to crows that had never been trapped (Marzluff et al., 2010). A slow learner
  adapts only by evolving, over generations at step 10's pace (rabbits and myxomatosis; snakes and cane toads, step 15).
  Flexible animals take hold as invaders more often (introduced birds with bigger brains for their size: Sol et al.,
  2005; mammals: Sol et al., 2008) and invent new ways to feed (Lefebvre's counts of new foraging tricks track brain
  size).
- [ ] **Shyness and adaptability are independent of diet,** and of each other. Clever specialists exist (the aye-aye
  tapping for grubs, the woodpecker finch with its cactus spine); generalists are often flexible, but that's a pattern,
  not a rule.
- [ ] **Both settle where the land puts them, and fade where nothing needs them.** Shyness costs food (fleeing what was
  harmless, trying fewer new foods), boldness costs lives; a brain costs energy (the "expensive tissue" idea: Aiello and
  Wheeler, 1995, debated). So both rise with the land's pressure: how many kinds of hunter and rival a line lives with
  (step 15's record), how much the climate swings through the year and between years (big brains where seasons are
  hard: the "cognitive buffer" idea, Allman; Sol, 2009, debated), and how recently an extinction pulse (step 2) or a
  newcomer shook things up. Without pressure they drift down (**relaxed selection**: Lahti et al., 2009). Island
  tameness: Darwin pushed a Galápagos hawk off a branch with his gun; island lizards let a person come much closer than
  mainland ones (Cooper, Pyron and Garland, 2014). *Myotragus*, the Balearic cave goat, spent ~5 million years without
  predators and its brain shrank by about half for its size (Köhler and Moyà-Solà, 2004).
- [ ] **On the history's clock,** wild adaptability barely moves in ~10,000 years and is set at world setup from each
  landmass's pressure (Generate has no deep past; like the isolation ages of step 2). Shyness moves faster, and keeping
  moves both: Belyaev's foxes lost their fear of people within ~40 generations (step 6), and kept animals have brains
  10–30 % smaller than their wild kin (Kruska); feral herds seem not to regain it (debated).

| Shyness | Adaptability | What it looks like | Earth |
|---|---|---|---|
| Low | Low | Walks up to a new hunter and never learns: the island loss | The dodo; Galápagos birds |
| High | Low | Avoids everything new, food and people included: hard to hunt, hard to keep, slow to spread | Many antelope |
| High | High | Careful first, quick to learn what's safe: the survivor | Wolves, crows |
| Low | High | Bold and quick to learn: the pest, the invader, the town animal | Rats, raccoons, macaques, gulls |

- [ ] **Predators are shy too.** A spotted ambusher gives up: leopards that Diana monkeys have called out leave and hunt
  elsewhere (Zuberbühler et al., 1999). Smaller hunters keep away from bigger ones (cheetahs from lions, coyotes from
  wolves). And nearly everything is shy of people: pumas fled their kills at recordings of human voices (Smith et al.,
  2017), and most savanna mammals fled human voices more than lions' roars (Zanette et al., 2023).
- [ ] Not chosen: wariness as one fixed number per species (it can't tell a kangaroo's fear of dingoes from its
  naivety toward foxes); adaptability tied to diet; a list with no shyness (no reaction to the unknown, and nothing to
  start a new entry from).

#### Locks and keys (decided 2026-11-27)

Earth's animals are held back by a handful of named constraints. Each is a **lock** with a **key**: a trait a line can
roll when it's founded (a slow trait, at low odds; the presets set how low). A key frees the line from the lock, so a
world can have what Earth's luck ruled out. Every key below exists somewhere on Earth, only not in the line that needed
it.

**What's lost comes back as a makeshift, slowly** (a soft reading of Dollo's law: the strict "never" is wrong, since a
tree-frog line regrew lower teeth after 200 million years without them; Wiens, 2011). Fast traits (how wide a diet is,
temper, size) move quickly, and breeding moves them too: wolves becoming dogs gained extra copies of a starch-digesting
gene (Axelsson et al., 2013). A lost organ or build doesn't return as it was; it comes back as a cheaper substitute that
works less well, at low odds. The giant panda is a meat-eater's line living on bamboo with a meat-eater's gut: it digests
about a fifth of what it eats and feeds some 14 hours a day, and its "thumb" is a wrist bone. So a line that left a niche
can re-enter it, but poorly, and the history reads that (more fodder per head, more time eating).

| Lock | Why it holds | Key | Earth's proof the key works |
|---|---|---|---|
| Breathing by diffusion | Insects' air tubes and spiders' book lungs (stacked plates in a pocket, air between, blood inside) work only over short distances: ~30 cm at 21 % oxygen | A pumped lung and blood that carries oxygen | The coconut crab's lung-like gill chamber: the largest land arthropod, ~4 kg |
| Moulting | A shelled animal is soft for days after each moult and sags on land | Stop moulting once adult; or moult in water or a burrow | Insects stop at adulthood; crabs moult hidden |
| Legs straightened by blood pressure | Spiders' legs extend by pressure, which fails at size | Muscles on both sides of each joint | Insects and crabs |
| Can't breathe while running | Sprawling legs squeeze the chest with each stride (Carrier's constraint, 1987) | Pumping air with the throat | Monitor lizards |
| Drying skin | Damp breathing skin loses water | Waxy skin, with lungs doing the breathing | The waxy monkey frog |
| Slowed by cold | A cold-blooded body is as warm as the air | Warmth from bulk and insulation; warm muscles | The leatherback turtle in cold seas; tuna |
| One set of replacement teeth | Grinding wears teeth down; an elephant dies when its last molars wear out | Teeth replaced all life long | Crocodiles, sharks, many dinosaurs |
| Newborns crawl to the pouch | A pouch-bearer is born tiny, a few weeks into its growth, and must climb its mother's fur to the pouch with its front legs. So its front legs have to be grasping, clawed hands from the very first day, and the line can never turn them into hooves, flippers or wings (Sears, 2004, debated) | Young carried or born straight into the pouch | — (no pouch-bearer has it: the lock that kept marsupials off the sea and out of the air) |
| Milk only from glands | Dairy needs mammary glands | Crop milk | Pigeons and flamingos |
| Flight's mass cap | Wing loading and take-off power | Air-sac lungs, hollow bones and a four-legged launch | The giant pterosaurs, perhaps 200–250 kg (Habib, 2008, debated) |
| Small bodies can't live on grass | Grass is poor food; a small body burns energy fast for the size of its gut, so small animals need rich food and grazers must be big (the Jarman–Bell principle) | Eating its own droppings for a second pass through the gut | Rabbits and hares |
| Big bodies overheat | A big warm-blooded body makes heat faster than its skin can lose it, so giants struggle to work in the heat | Sweating; panting; big thin ears | Horses and people sweat; elephants' ears |
| Water lost in urine | Mammals flush their waste out with water, so they must drink often | Waste passed as a near-dry paste; kidneys that save water | Reptiles and birds; camels |
| The cost of a brain | A brain burns energy all the time, so only well-fed, warm-blooded lines can afford a clever mind | Brain cells packed densely | Crows and parrots: clever with small brains |

- [ ] **What a key does to the history** comes through the traits it changes: a pony-sized shelled draught beast (lungs,
  no moult once adult), a lizard-like mount that runs all day (throat pumping), a grazer that works thirty years (teeth
  for life), a hoofed pouch-bearer.
- [ ] **Water to breed is a habitat need, not a lock.** A line whose eggs and young live in water needs ponds that last
  a few weeks in its breeding season, which keeps it thin where dry seasons are long (though spadefoot toads breed in
  desert puddles that last days). Kept, such an animal needs a breeding pond, as a horse needs a stable: one more piece
  of husbandry, and a place where a village pond or a well's pool could become custom.
- [ ] **Not every lock opens in an Earth-like world.** A flyer big enough to carry a person would need denser air or
  weaker gravity; those are world settings, not keys.

#### World settings that move the ceilings

- [ ] **Oxygen**, Earth's 21 % by default. More raises the diffusion ceiling (about a metre at 30–35 %: the
  Carboniferous's 70 cm *Meganeura* dragonflies and 2.5 m *Arthropleura* millipedes, debated) and makes fires start and
  spread more easily, which the history reads as faster clearing and towns that burn. Above ~35 % forests may burn too
  often to stand (debated).
- [ ] **Gravity and air density** come later, as exotic settings. They move every ceiling at once: size, flight, and
  whether anything can be ridden through the air.

### 2. Deep history: which lines exist, and where (decided 2026-11-27)

- [ ] **Founders.** A world rolls a handful of founding lines on land, each a body plan with starting numbers (on
  Earth: the four-limbed backboned line, which split into the mammal and reptile lines; insects and their kin; snails).
- [ ] **Extinction pulses.** A few mass extinctions are rolled; each culls lines, and the survivors spread into the empty
  niches. The plan that holds the big niches is whoever came through the last one best, as mammals did after the
  asteroid 66 million years ago. This replaces a direct pick of the winner; the presets tilt who survives.
- [ ] **Continents keep their own.** Lines spread over joined land; landmasses apart for long keep their own (Australia's
  pouch-bearers; South America's own before the Great American Interchange). Generate has no plate history, so each
  pair of landmasses gets a rolled isolation age (deep, middle or recent), likelier deep the further apart they lie.
  Deep isolation gives a landmass its own plans; recent gives sister species.
- [ ] **Islands are reached by sweepstakes** (George Gaylord Simpson, 1940): flyers, swimmers and small rafters cross,
  big walkers don't. So a far island's big niches fall to birds and reptiles (the moa, the dodo, giant tortoises, the
  Komodo dragon), and its birds lose flight where nothing hunts on the ground, because flight is costly and pays only
  when something chases.

### 3. Radiation: filling the niches (decided 2026-11-27)

- [ ] **Niches come from the climate.** Biomes come from the Köppen zones and plant growth (the Miami model). A niche is
  a diet (grazer, browser, seed or fruit eater, root digger, insect eater, small hunter, big hunter, scavenger,
  omnivore), a size class and a habitat (ground, trees, fresh water, sea shore, air).
- [ ] **How many species** follows the species–area rule (Olof Arrhenius, 1921: species ≈ c × area^0.25) and plant
  growth, so rainforests are crowded and tundra sparse. **The top size** grows with the landmass's area and food
  (Burness, Diamond and Flannery, 2001, debated), bent on small isolated land by the island rule (J. Bristol Foster,
  1964, debated: big animals shrink, small ones grow), and capped by the plan's ceiling.
- [ ] **Any line can reach any niche physics allows.** The odds fall with how far the niche's needs sit from the line's
  start: fast traits (size, temper, climate band) are cheap to move, slow ones (the axes above) dear. A well-fitted
  incumbent holds its niche against newcomers (incumbency, debated). So a lucky start makes the odd mount: a bird line
  that gives a 300 kg runner, a mammal line that flies.
- [ ] **Convergence comes free.** Different lines pulled into the same niche come out alike (Tasmania's pouched wolf
  and the wolf).
- [ ] **A species is its parent plus drift plus the niche's pull.** Sisters share slow traits and differ in fast ones
  (the horse, the donkey and the zebra). The tree has branches but no dates.
- [ ] **Empty niches stay empty**, and the history reads that (nothing to ride, nothing to milk).
- [ ] **Disease reads the animals.** The [disease layer](#disease-farming-makes-homes-for-disease-decided-2026-11-27)
  starts with Earth's rats, fleas, mosquitoes and herds; this layer hands up what replaces them: a **spillover** number
  per kept species (higher the closer its line is to people's: furred milk-givers share most germs, bird-like flocks a
  few bad ones, reptile-like herds fewest), whether store-eating rodents exist and what carries their fleas, and whether
  a mouser exists.
- [ ] **Plants get their own steps** with the same depth: growth forms by climate (big-seeded annuals where a hard dry
  season comes each year: Mark Blumler, 1992), and their own axes (seed or spore, pollination, life span, storage
  organ, defences). Crops are rolled inside the climate envelopes farming already uses (the base, best and too-hot
  temperatures, wetness and season length in `v2/js/farming/farming-config.js`), each with a yield, a storage life
  and soil needs, so the food map reads them with no new rule.
- [ ] Not chosen: Earth's classes with rerolled numbers (similar species, never a world without milk); a fixed cast per
  biome; simulated evolution through deep time (Generate has only today's land and climate; the rolled founders,
  pulses and isolation ages stand in for it).

### 4. Ranges: habitat regions, and species that wander (decided 2026-11-27)

Life lives in its own regions, drawn before any people, and the history reads them; it never owns the animals.

- [ ] **Habitat regions are the natural regions, drawn from nature only.** Evolution's States already draws natural
  regions, land of one character nested five deep, from ~20,000 km² (a stretch of hills, a marsh) to ~3 million km² (a
  plateau, a desert), by merging alike neighbours (`v2/js/evolution/states-nature.js`). The life version merges by
  height, ruggedness, wetland, climate and plant growth (the Miami model) only, leaving out how people would live and how
  many the land could feed. The finest level, ~20,000 km², is the unit of a range: small enough to follow a river valley
  or a mountain chain.
- [ ] **Species sit in regions like special resources:** each region holds a list of species, each with an
  **abundance** from the food-chain check (rich grassland holds many grazers, and they hold hunters). On the map they
  show as icons, as ores do; plants too (wild grains, fruit trees, timber).
- [ ] **Each species has a suitability per region**, from how well its climate band, habitat and diet fit there.
- [ ] **Species wander** to neighbouring regions in proportion to how suitable they are. Barriers slow them: a desert
  stops a forest animal, mountains a lowland one, the sea all but flyers, swimmers and rafters (step 2's sweepstakes).
- [ ] **Before people,** the wandering runs until ranges settle: each species ends up wherever it can reach and live.
  Step 5 then runs on the regions.
- [ ] **During the history it goes on, slowly:**
  - animals return to abandoned land and leave land that is cleared or hunted (wolves were gone from England by ~1500;
    forest and its animals came back to land emptied by the Black Death);
  - a climate shock moves ranges with it;
  - a species carried to a new landmass spreads region by region from where it landed (rabbits crossed Australia at
    ~100 km a year after 1859).
- [ ] **Baronies read what lies under them:** their animals and plants, hunting, tamable candidates and the wild danger.
  The history only thins and clears; the untouched wild world stays visible beneath it.
- [ ] Not chosen: species placed per barony (the history's grid, which doesn't exist before people); one range per
  species with no regions (nothing for a species to wander between, and no unit for a map icon).

### 5. People arrive: what hunting leaves (decided 2026-11-27)

Where people reached late, the big animals vanished soon after (the Americas lost ~70 % of their big mammal genera
~13,000–11,000 years ago; Australia nearly all ~45,000 years ago); where people began, most survived. Nobody hunted to
wipe a species out: hunters take what pays best, and a species disappears only if it keeps paying as it gets rare.

- [ ] **Where people began** (where their line cleared the [ladder](#16-people-the-ladder-to-civilization-decided-2026-11-27)) **and when they reached each landmass** are rolled when the world is set up, before the
  history starts (Generate has no deep past; like the isolation ages of step 2). Arrival comes later the further and
  harder the crossing.
- [ ] **Every big species has a hunting return** (food per hour of hunting) and a **wariness** of people (its entry on the
  [list](#shyness-wariness-and-adaptability-decided-2026-11-27)). Hunters take the best
  return (optimal foraging); as a species gets rare a wary one's return drops fast (it flees early, hides, the cautious
  survive) and hunters switch, so it recovers; a naive one stays easy to kill, and is taken on sight while hunters live
  on other things.
- [ ] **Wariness comes from time alongside hunters,** starting at the species' shyness and rising at its
  adaptability's pace: high where people began (Africa's animals learned through over a
  million years of slowly improving hunters; elephants still tell apart the voices of men who spear them: McComb et
  al., 2014), low where people arrived with their whole toolkit at once. Animals bigger than any native hunter can kill
  start least wary: their size was their defence (Owen-Smith, 1988), and prey fear the hunters they evolved with, not a
  new one (prey naivety: Cox and Lima, 2006).
- [ ] **Losses run against breeding.** A naive, slow-breeding giant (one calf every four or five years) is gone within
  a few centuries of people arriving; wary or fast-breeding animals thin out and hold on. Few hunters, held down by
  disease where it's heavy, mean slower losses. A climate shift at the time can deepen them (why overkill, Paul Martin's
  1967 idea, is debated).
- [ ] **What's left is what the history gets:** the same hunting return tells foragers what they live on, the same
  entry for people feeds tamability (a skittish animal is hard to keep), and a landmass people reached late has fewer big
  animals to tame.
- [ ] Not chosen: a direct extinction roll per species (it hides why Africa kept its giants); no extinctions (the
  Americas' missing horses are one of history's big causes).

### 6. Tamability: why horses and not zebras (decided 2026-11-27)

Of the world's ~148 big wild plant-eaters, people domesticated 14 (Diamond, *Guns, Germs, and Steel*, 1997). The rest
failed at least one test, and one failure is enough: Diamond's **Anna Karenina principle** (debated in its details, but
the tests are the standard list). Each species carries six tamability traits, read from its plan and its fast traits:

| Trait | What fails it | Earth's case |
|---|---|---|
| **Diet** | Eats meat, or only rare food | No herds of lions: ~10 kg of fodder makes 1 kg of plant-eater, ten times that for a meat-eater |
| **Growth** | Years to grow up | Elephants take 12–15 years, so they were caught wild and trained, never bred |
| **Breeding in captivity** | Won't mate penned | Cheetahs and vicuñas: courtship needs room |
| **Temper** | Attacks people | Grizzlies, Cape buffalo; zebras bite and won't let go |
| **Panic** | Bolts or hurts itself penned | Gazelles break their necks on fences; zebras duck the lasso |
| **Herd order** | No hierarchy a person can take over | Sheep, horses and cattle follow a leader; solitary, territorial antelope don't |

- [ ] **An animal tames as well as its weakest trait.** The hearth roll's `richness` in
  [the Neolithic](../tech/neolithic.md#where-farming-begins-the-hearth-roll-foragers-module) reads it in place of a hand-set weight per source.
- [ ] **Wariness carries over from step 5.** The species' entry for people, as it stands when taming is tried, raises
  temper and panic, which is why Africa's
  big animals, which survived people, are also the hardest to keep (zebras, buffalo): the same cause both times.
- [ ] **Three routes in** (Melinda Zeder, 2012), each with its own tests, and a fourth once someone has tamed:
  - **Moving in** (cats, dogs, mice): drawn by camps and stores; needs little temper and panic and a low entry for people
    (bold wolves at the middens), only a reason to stay.
  - **Hunted, then managed** (sheep, goats, cattle, pigs): hunters cull the young males and spare breeding females;
    needs herd order and breeding in pens.
  - **Tamed on purpose** (horses, camels, donkeys), by people who already keep animals: needs all six, but people bring
    their herding know-how.
  - **Taken back** from feral herds another people tamed ([step 15](#feral-herds-kept-animals-going-wild)): the tests
    were passed once already.
- [ ] **Breeding moves the fast traits.** Belyaev's silver foxes, bred for tameness from 1959, were dog-like within
  ~40 generations, with floppy ears, curled tails and spotted coats following (the domestication syndrome). So kept
  animals' temper, panic, shyness and size drift over centuries, and a near miss on temper can be bred out; diet, growth and herd
  order can't (step 3's "what's lost comes back as a makeshift, slowly").
- [ ] **Captured but not bred:** a species that fails only on growth or breeding can still be caught and trained one
  by one (war elephants), at a steady cost in wild captures.
- [ ] Not chosen: one tamability number per species (it can't say why the zebra fails); Earth's domesticated list
  as fact (a world's own animals must be able to pass or fail).

### 7. Wild danger: hunts and attacks, fought like battles (decided 2026-11-27)

Danger belongs to the animals, so it lives in the habitat regions (step 4), before any people: each region's danger is
its species' danger traits × their abundance, summed, and shows as a map layer. Once people live there, every meeting
with an animal is resolved like a [battle](../war/battle.md#the-battle), so better weapons, skills and defences make it
less lethal.

- [ ] **Danger traits per species:** how strong it is in a fight (mass, weapons: horns, tusks, claws, venom, armour),
  its **temper** (flees, stands, or charges: hippos and buffalo kill more people than lions), its group (alone, pack,
  herd that closes ranks), and how often it **comes for people** (man-eaters) or their herds, which its entry for people sets: a predator
  shy of people keeps away from settlements; one that has lost that fear (habituated, or hungry where its prey is gone)
  raids herds and stores and sometimes kills.
- [ ] **A hunt targets a species, but you meet what's there.** A barony's hunts each month pick their target by the
  best hunting return (step 5). Each hunt draws its encounters from the region's species: the target far likelier, the
  rest by abundance and how easily they're met, and hunters on a kill draw scavengers and big hunters. So a deer hunt
  can meet a bear. Rolls are keyed, as everywhere.
- [ ] **Each encounter is a small battle**, with the war's own formula:
  ```
  p_hunters_win = S_h^α / (S_h^α + S_a^α)
  S_h = party × skill × kit × edges × terrain
  S_a = the animal's strength × group × temper
  ```
  Skill is earned by hunting and fades without it, like a war edge; kit is the weapons the barony's techs give (fire-
  hardened spear, spear-thrower, bow, poison, iron). **Edges and counters** as in war: dogs counter fleeing; nets and
  pits counter fast prey but not big; a crossbar spear counters a charge (the boar spear); thick hide counters arrows;
  forest helps the ambusher, open ground the bow; a herd that closes ranks (musk oxen) counters dogs.
- [ ] **Outcomes:** a kill (food, hides, horn, ivory), an escape (the day lost), or hunters hurt or killed, sized by how
  badly the hunt beat expectation, as the battle's victory size sizes losses. A wary animal flees more often, so it
  feeds less and kills fewer; a charger feeds a lot and kills hunters.
- [ ] **Animals come to people too:** each month a region's man-eaters and herd-raiders roll attacks on its baronies by
  abundance × how often they come. The defence is the same fight: herders with **guard dogs**, **corrals and pens**
  (walls, as in a siege: an attack must break in), **watch fires**; villages with fences. Being seen makes an ambusher give up (the leopards and the
  monkeys' calls), so watchmen, dogs and herds that give the alarm are edges against an attack before it starts. Losses
  are herd heads first, then people.
- [ ] **Danger falls as people push back:** kills and clearing thin a species' abundance in its region (step 4), so a
  hunted-out region is safe and a frontier is not. A landmass whose dangerous species survived people (step 5) stays
  dangerous longer.
- [ ] **A man-eater gets a name** in the chronicle, as a crushing battle does, when one animal's kills pass a mark (the
  Tsavo lions, 1898; the Champawat tiger, credited with over 400 deaths).
- [ ] **The history reads danger** as slower settling of a dangerous region, costlier routes through it, herd losses, and
  each hunt's risk, which lowers its hunting return.
- [ ] Not chosen: a fixed danger number per barony (it can't drop with better weapons or fewer wolves, and baronies
  don't exist before people).

### 8. Work: what a kept animal can do (decided 2026-11-27)

After disease, what animals could do for people made history most lopsided: a plough team, a pack train, a rider who
covers a week's walk in a day. Each species gets four **work traits**, worked out from its plan, its size and its locks,
never set by hand:

| Trait | What it is | Comes from |
|---|---|---|
| **Load** | What it carries on its back over a day | ~¼–⅓ of its body mass with legs under the body; less sprawling or hopping |
| **Pull** | How hard it hauls, and for how long | Mass, stance and gut: steady cud-chewers pull long and slow |
| **Speed** | Its pace with a rider or a load | Stance, legs and size |
| **Endurance** | How far it goes a day, and how long without water | Breathing and warmth (the locks of step 1: a sprawling, cold-blooded beast tires fast unless it has the throat-pumping key), plus its water lock |

Earth's numbers, which the traits must reproduce for Earth's animals:

| Animal | Carries | A day | Pulls |
|---|---|---|---|
| Ox | — | 15–20 km | About its own weight, slow and steady: the plough animal |
| Horse | ~100 kg ridden | 30–40 km; relay couriers 100+ | Fast, but only with the right harness |
| Camel | 150–300 kg | 30–40 km, for days without water | — |
| Donkey | 50–70 kg | 20–30 km | Light carts |
| Llama | 25–30 kg | 15–25 km | Can't pull or take a rider |

- [ ] **The traits fill the roles.** Which [roles](../economy/livestock.md#roles-not-species-decided-2026-11-26) a
  species can fill (mount, draught, pack, war beast) comes from its work traits against a threshold per role: a mount
  takes a rider at a pace over distance, a draught animal pulls a plough all day, a pack animal carries a useful load.
  Temper and panic (step 6) gate them too: a strong animal that bolts is no war beast.
- [ ] **The animal sets the ceiling; tech decides how much of it people use.** The harness techs already in the tree
  are how much pull reaches the load: a throat-and-girth harness chokes a horse, the breast strap (China, ~300 BC) lets
  it pull, the collar (China by ~500 AD, Europe ~1000) lets it pull its full strength. A saddle and stirrups decide how
  much of a mount's speed and strength a rider can fight with (stirrups made the charge practical; China ~300 AD).
- [ ] **Breeding moves work over centuries,** as it moves temper (step 6): size, and with it load and pull, drift up
  under breeding for work (the heavy warhorse). The plan's ceiling stays.
- [ ] **A meat-eating mount is a rare elite.** Each step up the diet costs about ten times the land (Lindeman's
  ten-percent rule, 1942), and a kept hunter eats meat that herds must grow first. A realm can ride a wolf-like hunter
  if its traits pass, but it feeds a guard of them, never a cavalry army: the same pasture sum as any herd, one step
  higher.
- [ ] Not chosen: work traits set per species by hand (a rolled animal would have none); one "usefulness" number (it
  can't tell a camel from an ox).

### 9. Products: what a herd yields, in real units (decided 2026-11-27)

Work is what an animal does alive; products are what it gives. Like work, they're worked out from the plan, size and
cover, never set by hand, and the economy reads litres and kilograms, not a "yield".

Earth's numbers, pre-modern and approximate, which the traits must give back for Earth's animals:

| Animal | Milk a year | Fibre a year | Meat a head | Dung |
|---|---|---|---|---|
| Cow | ~500–1,000 L | — | ~half its 250–400 kg | ~1 t dry a year: fuel, manure, floors |
| Sheep | ~50–100 L | ~1–1.5 kg wool | ~15–20 kg | Manure for the fields it's folded on |
| Goat | ~200–400 L | ~0.1–0.2 kg down (cashmere) | ~12–15 kg | — |
| Yak | ~200–500 L | ~1 kg hair, a little down | ~100+ kg | The plateau's main fuel |
| Llama, alpaca | Never milked in the Andes | ~1–3 kg | ~30–50 kg | Fuel above the treeline |
| Horse | Mares milked for kumis (a few hundred L a season) | — | Eaten on the steppe | — |

- [ ] **Milk needs a milk key and a temper that allows milking** (step 6). The Andes never milked the llama, though it
  has milk: a herd's milk is an outcome, not a given.
- [ ] **Dung counts**: fuel where there's no wood, manure that the [food](../realms/food.md) layer reads as fertility,
  a tanning agent, and the saltpetre beds of later gunpowder.

#### Skin and coat

A hide is more than meat's leftovers. People chose skins for what they did. Each species gets **skin and coat traits**
from its cover (step 1), its size and the climate it lives in:

| Trait | What it gives | Earth |
|---|---|---|
| **Thickness** | Protection: shields, armour | Grows with size: a cow's hide ~5 mm, an elephant's ~2.5 cm, a rhino's up to 5 cm. Rhino and buffalo shields in Africa and India; boiled leather (cuir bouilli) |
| **Scales or plates** | Armour that turns blades; grips that don't slip | The pangolin-scale coat given to George III (1820, Royal Armouries); sharkskin (shagreen) sword grips |
| **Sheds rain** | Waterproof clothing, tents, bags | Inuit seal-gut parkas; fish-skin clothes of the Hezhen and Ainu |
| **Warmth** | Winter clothing (mostly the coat, not the skin) | Caribou and reindeer hair is hollow: among the warmest furs |
| **Shade** | Clothing for the heat | Loose wool and camel-hair robes of the desert |

- [ ] **Size sets how much you get.** A hide's area grows slower than body mass (about mass^⅔): one hide covers a
  shield only above a size, and small skins are sewn together, which costs labour.
- [ ] **Tanning techs decide how much of it people use**, as harness does for work: the animal sets the ceiling.
  [Leather](../economy/recipes.md) is known from the start; boiled leather and scale armour come later.

#### Toxins

Poison is a product of its own, not a hide. Toxic skin is too small and too risky to be leather; its worth is the
toxin. Each species with venom or poison (the venom defence of step 1, or poison skin) gets three traits:

| Trait | Options | Earth |
|---|---|---|
| **Where it sits** | In skin glands (touched or eaten); in a bite or sting (injected, and can be milked) | Toad bufotoxins and newt tetrodotoxin (a man died in Oregon in 1979 after swallowing a rough-skinned newt); snake and scorpion venom |
| **Strength** | How little kills | The golden poison frog: enough on one frog for many darts (the Emberá wipe darts across its back) |
| **Made or eaten** | Made by the animal; taken from its food | Captive poison frogs lose their poison; the pitohui bird's feathers are toxic from the beetles it eats |

- [ ] **Only a toxin the animal makes itself survives keeping.** Venom from food can only be gathered from the wild,
  where the species lives (step 4), so it stays a regional resource, like a mine.
- [ ] **A resource and a tech, both needed.** A poison tech (arrow poison, dart poison) lists the toxin in its `needs`:
  a realm must earn the tech and also hold, or trade for, the source. That gives realms with toxins a line of
  progress the others can't follow. Most of Earth's hunting poisons were plants (curare, strophanthus, aconite), which
  the plant layer adds later; the San poison arrows with beetle larvae, and the Scythians' viper venom is debated.
- [ ] **What toxins give:** an edge in the hunting battle (step 7: a wounded animal dies later instead of fleeing) and
  in [war](../war/edges.md); fewer hunters killed by big game; **hunters leave warning-coloured animals alone**, so
  poisonous species aren't hunted out in step 5.
- [ ] **Toxins cut both ways.** A realm rich in poison is dangerous to its neighbours and to itself. With no actors,
  this works through the rolls that already exist: holding a strong toxin raises the holder's yearly
  [death chance](../realms/stability/succession.md) and the odds of a disputed succession. A poison realm can rise fast
  and still break from within. Mithridates VI of Pontus built an empire against Rome, took daily small doses against
  poisoning, and fell when his own son rose against him (63 BC). How many court poisonings were real is debated: most
  are rumour.
- [ ] Not chosen: products set per species by hand; hides as one "leather" good with no traits; poisons as a hide
  property.

#### Compounds: poison and medicine are one thing

"The dose makes the poison" (Paracelsus). Foxglove kills, and digitalis from it treats a failing heart (William
Withering, 1785); curare paralyses and became a muscle relaxant for surgery; the venom of a Brazilian pit viper led to
captopril, a blood-pressure drug. So a toxin has no separate medicine roll. Every **compound**, from an animal now and
from plants and minerals later, carries the same few traits:

| Trait | What it is | Earth |
|---|---|---|
| **Action** | What it does to a body (one or two): stops the heart, paralyses, numbs pain, lowers fever, kills parasites, kills germs, stops bleeding, purges, sedates | Digitalis on the heart; opium on pain; quinine on the malaria parasite |
| **Strength** | How little does it | — |
| **Margin** | The gap between a dose that helps and one that kills | Willow bark is wide; foxglove and aconite narrow |

- [ ] **A narrow margin makes a strong but risky medicine**: it works, and some of the treated die of the cure.
- [ ] **The same compound serves war, hunting and healing** by its action: a paralysing toxin tips an arrow and, with
  the right lore, eases spasms. What a realm does with it is up to its techs.
- [ ] **Shared by every source.** Animals roll compounds now (venom, skin poison, and the rest: musk, bile, beeswax); the
  plant layer adds herbs on the same table; minerals (mercury, arsenic, sulphur) are rolled with the rocks. Until rolled
  life, Earth's compounds stand in (`compounds.tsv` in the pack). How a disease uses them is in
  [disease](#disease-remedies-medicine-isnt-universal-decided-2026-11-27).
- [ ] Not chosen: a "medicine" property rolled on its own (it would split one substance into two); a single healing
  value per compound (it can't tell quinine from willow bark).

### 10. Growth: one rate for every species, people too (decided 2026-11-27)

How fast a species breeds sits under most of the steps above, so it's one trait, read everywhere, never set per use:

- **Wandering** (step 4): a spreading front moves at about `2√(growth × dispersal)` (Fisher, 1937; Skellam, 1951).
  Rabbits crossed Australia at ~100 km a year; elephants never could.
- **Hunting** (step 5): losses run against this rate. Slow breeders (mammoths, moa, elephants) are the ones hunting
  can finish; rabbits shrug it off.
- **Kept herds:** how fast a herd rebuilds after a drought, a plague or a raid.
- **Pests:** rats and locusts boom because they breed fast.

Each species gets two numbers:

| Number | What it is | Comes from |
|---|---|---|
| **Top rate** | How fast numbers rise with food to spare | Size (falling roughly as mass^−¼; Fenchel, 1974), the young trait, the age at first breeding, and warmth (what each birth costs in food) |
| **Ceiling** | How many a place holds | Per habitat region (step 4): its suitability for the species and how much grows there (the Miami model) |

Earth's top rates, which the traits must give back (the best a population does in a year):

| Animal | Growth in a year |
|---|---|
| Mice | Many times over |
| Rabbits | Several times over |
| Pigs | About doubling |
| Deer | +30–50 % |
| Cattle | +20–30 % |
| Elephants | +5–7 % |
| People | +3–4 % at most (the Hutterites in the 1950s, ~4 %; the Bounty's descendants on Pitcairn, ~3 %) |

- [ ] **Kept herds swap the ceiling:** the fodder and pasture people give them, less what they take for meat and sale.
  Breeding for fertility nudges the top rate up, slowly, as it moves temper and size.
- [ ] **People are a species too.** Their top rate is the ceiling the ways of life work under: the
  [population](../realms/population.md#growth-rates-one-top-rate-per-way-of-life-decided-2026-11-26) layer's foragers,
  herders and farmers each reach a share of it (foragers least, with births spaced by carrying and nursing). With
  people's traits read from the same table as any animal's (top rate, size and food per head, warmth, the climates
  they can live in, lifespan), a world can **replace people with a rolled species**, and later hold **several species
  that can build realms**, each people belonging to one, competing for the same land. Until then the pack has one:
  humans.
- [ ] The fast-or-slow split was once called r/K selection (MacArthur and Wilson, 1967); it's debated and mostly
  replaced by life-history theory, which this follows.
- [ ] Not chosen: a growth rate per use (herds, hunting and spread would drift apart); a separate rule for people.

### 11. Commensals and pests: who comes to people uninvited (decided 2026-11-27)

People make new niches: stores, waste, fields and herds. Wild species that fit them move in. Nobody picks them; they're
rolled from the species already in each habitat region (step 4), by what they eat, their size and their boldness (low
[shyness](#shyness-wariness-and-adaptability-decided-2026-11-27) toward people).

| Niche people make | Who it draws | Earth |
|---|---|---|
| **Stores** | Small seed eaters that slip in and breed fast | House mice moved in with the first settled villages of the Levant, ~15,000 years ago, before farming (Weissbrod et al., 2017): settling, not farming, did it |
| **Waste** | Scavengers | Wolves at camp middens (one debated route to dogs); kites, crows, jackals |
| **Fields** | Crop raiders | Baboons, elephants, wild boar, birds at the ripening grain: why farms kept watchmen, scarecrows and fences |
| **Herds** | Their hunters | Step 7's wild danger |
| **The pests themselves** | Hunters of the pests | Wildcats came for the mice (and became cats); owls, snakes, mongooses |

- [ ] **Their suitability rises near people.** A commensal's suitability in a habitat region grows with what people
  bring: store size for seed eaters, town size for scavengers, field area for raiders. Their numbers follow the growth
  step (step 10), so a fast breeder near a big granary booms.
- [ ] **What they cost:** a share of the [stores](../realms/food.md#stores) eaten (with the rot), a share of the harvest
  raided, and the germs they carry, which the [disease layer](#disease-farming-makes-homes-for-disease-decided-2026-11-27)
  reads (store rodents and their fleas).
- [ ] **People's answers are techs and animals.** Sealed jars, raised granaries, watchmen and fences are storage and
  farming techs; a mouser or a guard dog is an animal that arrived the same way. Adaptable pests wear the answers down: they habituate to scarecrows,
  and rats are bait-shy (they taste a little of anything new and shun a food that made them ill), so poisons and traps
  lose their bite against a bold, quick learner and keep it against a slow one. A commensal that stays long enough is
  the start of the "moving in" route to taming (step 6): dogs and cats came in by themselves.
- [ ] **They travel with people.** Commensals ride along trade routes and ships, past the barriers that stopped them
  wandering (step 4): the black rat spread with Roman trade, the house mouse with Mediterranean shipping (Cucchi, 2005),
  the Pacific rat with the Polynesians, who brought it to every island they reached, where it ate the ground-nesting
  birds. An island's naive birds (step 5) suffer from them as from hunters.
- [ ] Not chosen: a fixed list of pests per world (a rolled world would have none, or the wrong ones); pests as a flat
  loss with no species behind them.

### 12. Breeds and hybrids (decided 2026-11-27)

Breeding has come up in taming (temper), work (size) and growth (fertility). This step is the one model behind all
three.

#### Breeds

- [ ] **A breed is a kept population whose traits have drifted** under what its people bred for: milk, wool, size,
  temper, hardiness. The fast traits move over centuries; the slow ones (the plan, step 1) don't.
- [ ] **Breeds split wherever herds are cut apart,** by distance, mountains, sea or culture, and each drifts towards
  its own people's needs and its own land: N'Dama cattle that tolerate the tsetse, the heavy warhorse, the fine-wooled
  sheep of Spain. Herds that meet through trade or war mix again.
- [ ] **A breed can be a trade good and a secret.** Spain forbade exporting merino sheep for centuries; Arab and
  Central Asian horses were sought and traded across empires.

#### Hybrids: how far apart the parents are

Why hybrids fail: to make sperm or eggs, each chromosome must pair with its match from the other parent. In lines long
apart the chromosomes have been rearranged and the genes no longer work together (the Dobzhansky–Muller
incompatibilities), so the pairing fails. The hybrid's own body is fine; its sex cells aren't. **Haldane's rule**
(1922): the sex with two different sex chromosomes fails first (males in mammals, females in birds).

Hybrids are read from how far apart the two lines sit on the family tree (step 2):

| Distance | What a cross gives | Earth |
|---|---|---|
| Same species | Fully fertile young | Every breed cross; wolf × dog |
| Close | Fertile young, stronger in the first cross (**hybrid vigour**); weaker and ill-tempered after (**hybrid breakdown**) | Bactrian × dromedary camels, the caravans' prized first cross |
| Near | One sex fertile, the other sterile (Haldane's rule); bred on by crossing back | The dzo: yak × cattle, fertile females, sterile males |
| Far | Strong and sterile: bred anew every generation | The mule (horse × donkey, 64 and 62 chromosomes; ~60 fertile mare mules recorded since 1527) |
| Too far | No young | — |

- [ ] **A hybrid takes the best of both, once.** Its work traits (step 8) lean to the stronger parent in each, and it
  gets a vigour bonus; the mule carries like a horse, endures like a donkey and lives longer than either.
- [ ] **Sterile hybrids are a trade.** Every mule needs a donkey jack and a horse mare, so mule breeding sits where
  both are kept and sells outward: Poitou's mules were famous across Europe; Spain's carried the silver trains of the
  Americas.
- [ ] **Which sex fails is rolled per line:** a hidden trait, set when the line is founded, says which sex carries two
  different sex chromosomes (males, as in mammals, or females, as in birds). Lines whose sex is set by warmth, as in
  crocodiles and many turtles, follow the distance alone.
- [ ] Not chosen: hybrids listed by hand (a rolled world would have none); a single fertile/sterile flag (it would miss
  the dzo and the camels).

### 13. Seasons and migration: the wild in time (decided 2026-11-27)

Steps 4–12 give each species a fixed abundance per region all year. That leaves the wild flat in time and misses the
biggest herds Earth ever had: every one of them migrated.

| Herd | Size | Distance |
|---|---|---|
| Bison on the Great Plains | Perhaps 30–60 million (estimates vary widely) | A few hundred km a year, shorter than the legend (isotope studies, debated) |
| Caribou (the Porcupine herd and others) | Hundreds of thousands a herd | Some over 1,000 km a year |
| Saiga on the Eurasian steppe | Once millions | Up to ~1,000 km |
| Wildebeest in the Serengeti | ~1.3 million | A loop of several hundred km |

#### Why migrants outnumber residents

- [ ] **Migration raises the ceiling** (step 10). A herd that moves eats each pasture at its best and leaves behind the
  predators that can't follow. Serengeti migrants outnumber the residents on the same land roughly tenfold (Fryxell,
  Greever and Sinclair, 1988).
- [ ] **Migration needs two places within reach whose best season differs,** not many biomes. The Serengeti is mostly
  grass. Its southern short-grass plains, on mineral-rich volcanic soil (McNaughton, 1990), are the best food for a
  calving mother in the wet season and dry out after it; the wetter Mara holds green grass through the dry season. A
  gradient like that blurs away in a region-sized average, which is why it's read at a fine scale (below).
- [ ] **No roll of its own.** A species migrates when its best place swings a lot through the year and its endurance
  (step 8) can make the trip: big, enduring grazers do, small animals can't. Its route is **fixed** where the seasons
  repeat (caribou, wildebeest: the same passes and fords for thousands of years) or **wandering** where the rain falls
  where it likes (Mongolian gazelles follow wherever it fell this year).
- [ ] **Other answers to a hard season,** rolled per line, for species that can't travel: sleeping through the winter
  (bears, marmots), caching food, living on fat. They change the hunt and the danger by month: a bear in its den is a
  different hunt from a bear in summer.

#### Predators: prey size, diet breadth, and what they do about migrants

- [ ] **A prey size window,** from the predator's size and society (step 1). Predators under ~21.5 kg live mostly on
  prey much smaller than themselves; bigger ones take prey their own size or larger (Carbone et al., 1999). Hunting in
  groups raises the window: lions prefer prey of 190–550 kg (Hayward and Kerley, 2005); wolf packs take moose.
- [ ] **Diet breadth, rolled per line:** a specialist (the cheetah on gazelles, the Canada lynx on snowshoe hares) or a
  generalist (wolves, bears, leopards). Even a generalist narrows to the best prey when it's plentiful and widens when
  it's scarce (optimal diet theory: MacArthur and Pianka, 1966), the prey switching of step 5. People are a predator
  too, the biggest generalist, under the same rule.
- [ ] **Specialists make cycles.** The lynx and the hare rise and crash about every ten years; Charles Elton read the
  cycle from the Hudson's Bay Company's fur records (Elton and Nicholson, 1942). A specialist in a rolled world gives
  booms and busts in furs, danger and hunting returns; generalists keep numbers steady.
- [ ] **What a predator does about a migrant comes from its young, warmth and endurance:**

  | Answer | Who | Why |
  |---|---|---|
  | **Follows** | Wolves outside denning (Walton et al., 2001); birds of prey | Young that can travel, or breeding between the herd's passes |
  | **Commutes** | Spotted hyenas: mothers walk 40–80 km to the herds and leave cubs in the den for days (Hofer and East, 1993) | Dens, and the endurance to walk to the herds |
  | **Waits at crossings** | Nile crocodiles at the Mara River | Cold-blooded: it can fast for months between passes |
  | **Stays with residents** | Lions | Dens and a short range; a lean season when the herds are away |

  Prey's young are built the other way: a wildebeest calf runs within minutes of birth, a caribou calf within hours.
  Caribou may calve far north partly to escape the denning wolves (Bergerud's "spacing out", debated in how much it
  explains).

#### Two layers: regions keep the books, a fine field shows where

- [ ] **Regions keep what they do now:** which species live where, their totals, the icons, what baronies read, and
  the history's hunting and danger rolls.
- [ ] **A fine field per month, per feeding guild,** on the map's finest grid (the mesh the climate runs on): grazers,
  browsers, omnivores, predators. Grazers follow the month's grass and browsers its leaves, from the monthly
  temperature and rain; predators follow their prey's guild within their size window. Four guilds × twelve months fit
  at one byte each. A field per species would be hundreds of times that, so none is kept: where a species sits inside
  its region is its guild's field × its own suitability, worked out only when it's needed (to draw it, or when a hunt
  looks closer).
- [ ] **Migrants follow the green wave:** they track the spring green-up as it moves across the land (Drent's
  green-wave hypothesis, 1980; confirmed in geese, and in mule deer that "surf" it: Aikens et al., 2017).
- [ ] **Routes are flow lines across the field,** following each month's best forage, slowed by step 4's barriers.
  Where they narrow (passes, fords, gaps between mountains and sea) the map marks **crossings**. Each month the region
  totals move with the herds.
- [ ] **Scale-invariant** like the climate: smoothing and route widths are in kilometres, never in steps of the grid.

#### What the history reads

- [ ] **Plenty comes in pulses.** A hunt (step 5) or an attack (step 7) reads the month's numbers. A crossing in season
  gives a huge return for a big group: Head-Smashed-In Buffalo Jump was used for ~6,000 years; desert kites (stone
  walls kilometres long) funnelled gazelles into pits across the Levant and Arabia; Inuit and Nunamiut speared caribou
  from kayaks at river crossings. Drive lanes, pounds and kites are hunting techs, edges in step 7's battle.
- [ ] **Pulses force storing.** A month's meat must last the year (pemmican, dried caribou), so migration hunters earn
  [storage experience](../realms/food.md#stores) as farmers in a harsh climate do.
- [ ] **Fixed routes let people settle; wandering ones keep them moving.** A people at a crossing can wait for the food
  to come; a people living off wandering herds must follow them.
- [ ] **Routes are cut point by point.** One town at a crossing, one walled valley, one band of fields across a corridor
  can cut a route. The herd detours if the detour is short enough for its endurance; if not, the route breaks and the
  ceiling falls back to the resident level over years. Bison fell from tens of millions to under 1,000 by 1889 once the
  railways split the herds and the hide trade did the rest; tens of thousands of Kalahari wildebeest died against the
  Kuke fence in the 1980s; Tarangire's corridors are closing to farms today. Mass kills count too (desert kites may have
  thinned the Levant's gazelles: Bar-Oz et al., 2011, debated). **Farmers end the hunters' herds without hunting them,**
  and the crossings people settled at to hunt are the ones they cut.
- [ ] **Herders follow the wild routes.** Reindeer herding grew out of following wild reindeer (when and how it began
  among the Sámi and Nenets is debated; it may be only ~2,000 years old). A migrant tamed by the "hunted, then managed"
  route (step 6) keeps its wild round, which hands the [nomads](../nomads/README.md) module a route. Wild routes cross
  regions; a herding round (50–300 km) stays below the map's scale, as the nomads doc
  [decided](../nomads/README.md#pastures-the-cores-footprint-on-a-shorter-clock-decided-2026-11-26).
- [ ] **Disease moves with the season.** Wildebeest calves carry malignant catarrhal fever, deadly to cattle, so the
  Maasai move their herds away from the calving grounds each year. The [disease](../disease/README.md) layer's envelopes
  change by month, and herders' rounds bend around them.
- [ ] **On the map:** the guild fields and the herds' flows animate by month, with the crossings marked.
- [ ] Not chosen: migration as a hand-set flag per species (a rolled world would have none, or the wrong ones); animals
  moved one by one (far too costly for the same history); a fine field per species (hundreds of times the memory); routes
  drawn across whole regions only (a hop, not a flow).

### 14. Looks and names: from numbers to animals (decided 2026-11-27)

Until here a rolled species is a list of numbers: a worldbuilder can't picture it, a map can't label it, and a history
that says "the realm lost its herds of species 41" reads as nothing. Looks and names turn the numbers into animals, and
both come from what the steps above already hold.

#### Looks follow the rules biologists named

| Rule | What it says | Earth |
|---|---|---|
| **Bergmann's rule** (1847) | Within a line, bigger in the cold (less heat lost for the weight; holds for many groups, debated for some) | Siberian against Sumatran tigers; moose in the north |
| **Allen's rule** (1877) | Shorter limbs, ears and tails in the cold | The arctic fox's small ears against the fennec's huge ones |
| **Gloger's rule** (1833) | Darker in warm, wet places, paler in dry ones | Sand-pale desert larks; dark rainforest birds |
| **Camouflage** | Coats match their ground, some changing with the season | The ermine and the arctic hare white in winter; lions the colour of dry grass |
| **Warning colours** | Toxic animals advertise (Alfred Russel Wallace; Edward Poulton, 1890) | Poison frogs: the toxins of step 9, which hunters leave alone |
| **Display** | Where mates choose, one sex grows showy (Darwin's sexual selection, 1871) | Peacocks, birds of paradise, a stag's antlers |

- [ ] **Each species' colour, pattern, proportions and display** come from these rules, applied to its cover (step 1),
  its climate (step 4), its toxins (step 9) and its society. A few bytes a species, set at world setup.
- [ ] **Looks set the price of furs and feathers.** Fine furs and plumes were luxuries for how they looked: ermine in
  winter white trimmed royal robes; sable drew Russia across Siberia for its fur tribute (*yasak*); quetzal feathers
  were Aztec tribute; ostrich plumes were a trade of their own out of Africa. A showy or winter-white coat raises its
  fur or feathers as a [luxury good](../economy/goods.md), which gives realms a reason to push into cold and wild
  land that the food never would.

#### Names come from the peoples who meet the animal

- [ ] **Peoples who live with an animal name it in their own language,** from the same generator that names faiths and
  realms.
- [ ] **Newcomers borrow the name or name by likeness.** Borrowed names: jaguar from Tupi, llama from Quechua,
  kangaroo from Guugu Yimithirr. Names by likeness: the bison called "buffalo"; the American "robin", a thrush named for
  the bird back home; the turkey, named for a country because it reached England by way of the Turkish trade. A culture
  meeting a new species borrows the name if it trades with the peoples who know it; if not, it names it after the
  nearest animal it already knows (the closest match in plan and size) with a qualifier: "river ox", "spotted dog".
- [ ] **Names travel along trade and conquest** like any borrowing, so one animal goes by different names across the
  map.
- [ ] **A neutral name for the viewer,** built from the family tree (step 2) as Linnaean names are built from genus and
  species, shown beside the local names.
- [ ] **A short description from the traits,** for tooltips and the guide: "a horse-sized, scaled grazer of the cold
  steppe, white in winter, kept for milk and riding", written from the actual numbers.
- [ ] **Cost:** almost nothing. A name per culture that meets a species, rolled once when it first meets it.

#### Not chosen

- **One name everywhere** (the neutral one only): it loses the borrowing, the names by likeness and the sense of many
  peoples meeting the same animal.
- **Looks rolled freely,** with no rules: a white desert grazer or a showy animal that lives alone would be noise, not
  a cause the world can trace.

#### Later

- **Pictures of each species,** drawn from the looks: a silhouette from the plan, size and proportions, coloured by the
  rules above. Worth doing once the look traits are settled and the guide needs them; hand-drawn art per species never
  fits a rolled world.
- **Names that change over time** (a word drifting as its language does): worth it when the cultures module rolls
  languages that drift; until then a name stays as it was first given.
- **Sacred and symbolic animals** (totems, heraldry, the animals a faith reveres or forbids): worth it when religion
  and culture read the life layer; the looks and the danger above are what they'd read.

### 15. Arrivals: what happens when a species reaches new land (decided 2026-11-27)

Lineages per landmass (what's decided) and isolation ages (step 2) make continents different; contact (trade, conquest,
step 11's stowaways) carries their species across. This step makes the difference matter. On Earth the animals people
carried often changed a landmass more than the people did:

| Arrival | What happened |
|---|---|
| Spanish horses, feral after the Pueblo Revolt (1680) | Millions on the Great Plains by the late 1700s; the Comanche and Lakota became horse peoples without ever taming a wild horse |
| 24 rabbits, released by Thomas Austin (1859) | Perhaps ten billion by the 1920s (estimates vary); pastures stripped, the Rabbit-Proof Fence (1907), myxomatosis (1950) |
| 102 cane toads, Queensland (1935) | Around 200 million today; northern quolls, goannas and snakes that eat them die of a toxin nothing in Australia had |
| The brown tree snake, Guam (after 1945) | 10 of the island's 12 native forest birds gone from the wild |
| Mosquitoes, Hawaii (1826), then bird malaria | Most of the honeycreepers lost; the survivors hold on above ~1,500 m, too cool for the mosquito |
| The dingo, Australia (~3,500 years ago, debated) | The thylacine and the Tasmanian devil vanished from the mainland and lived on in dingo-free Tasmania (people's part debated) |
| Rinderpest, with imported cattle (1887) | ~90 % of East Africa's cattle dead in a decade, the Maasai famine; wildebeest and buffalo crashed too, and the Serengeti herds grew from ~250,000 to over a million once it was gone (1960s) |

Most arrivals fail, though: about one in ten introduced species takes hold, and one in ten of those becomes a pest
(Williamson and Fitter's "tens rule", 1996, a rough guide). And the Great American Interchange (Panama, ~3 million years
ago) went both ways, unevenly: northern lines did far better in the south than southern ones in the north (about half
of South America's mammal genera today came from the north: Marshall, 1988, causes debated), yet the opossum, the
armadillo and the porcupine went north. So the outcome can't be a flat chance or a rule that invaders win; it has to
come from the stats.

#### The mismatch is read, never rolled

- [ ] **Each landmass keeps a record of what its lines have met,** built at world setup from its own species (steps
  2–3): which kinds of hunter (size window, ground, tree or air, pack, ambush or pursuit, egg eaters), which toxin
  actions (step 9), which germ families ([disease](../disease/README.md)), which kinds of grazer (hard hooves or soft
  feet), and how hard its competition was. A few bytes a landmass.
- [ ] **An arrival is compared against that record on five axes,** and each feeds a number an earlier step already
  holds:

  | Mismatch | What's compared | Feeds | Earth |
  |---|---|---|---|
  | **Hunter** | The arrival's way of hunting against the hunters native prey have met | Native prey meet it with their shyness alone (no entry on their [list](#shyness-wariness-and-adaptability-decided-2026-11-27)) if nothing like it ever hunted there. Alien predators harm native prey about twice as much as native ones (Salo et al., 2007) | Foxes and cats in Australia; the tree snake on Guam; rats on any island with ground-nesting birds |
  | **Defence** | The arrival's toxins and armour against what native hunters have met | Native hunters die eating it until they learn or evolve; warning colours (step 14) mean nothing to hunters that never met them | The cane toad |
  | **Competition** | The arrival against the incumbent in its niche, weighted by how hard each one's home was | Who holds the niche (step 3's incumbency). Darwin guessed (1859) that species from bigger, more crowded lands beat those from smaller ones; the weight is the home landmass's area × how long it was joined to others | The northern lines in South America; few island species ever took a continent |
  | **Enemies left behind** | The arrival's predators and germs at home against those on the new land | Its growth runs near its top rate (step 10) until the new land's enemies catch up (enemy release: Keane and Crawley, 2002). Introduced animals carry about half the parasite species they had at home (Torchin et al., 2003) | Rabbits before myxomatosis |
  | **Germs** | The germs the arrival carries against the germ families native lines have met | A virgin-soil outbreak among native wild species and herds, through the [disease](../disease/README.md) layer's spillover and lethality | Rinderpest; bird malaria in Hawaii |

- [ ] **It closes with time, in generations.** Natives learn at their adaptability's pace (some quolls learn to leave toads alone) and evolve:
  Australia's red-bellied black snakes grew smaller mouths and some toad resistance within ~70 years (Phillips and
  Shine, 2004); rabbits evolved resistance to myxomatosis as the virus grew milder (Fenner and Ratcliffe, 1965). Each
  mismatch shrinks at a pace set by the generation time step 10 already gives, so the worst comes first and short-lived
  natives recover faster than slow giants, which may not last that long.
- [ ] **Refuges come from the climate.** Where an arrival's suitability (step 4) is low, the natives hold on: Hawaii's
  high forests, a cold mountain, a dry island, a strait it hasn't crossed.
- [ ] **Booms, then a settle.** A species that takes hold often sits low for years, then booms, then falls back once
  enemies, germs and the natives' answers catch up (lag and boom-and-bust, debated in how general it is). Its ceiling
  is step 10's ceiling with the natives it displaced subtracted.

#### Feral herds: kept animals going wild

- [ ] **Kept animals that escape or are left behind can go feral** where they can live, and drift back toward the wild
  in their fast traits (step 6): temper and panic rise, breeds blur (feral pigs grow bristles and tusks within
  generations; mustangs; Australia's feral camels, about a million by 2008).
- [ ] **Feral herds are a fourth way in to taming: taken back.** They already passed step 6's tests once, so a people
  with no herding past can catch and ride them, and gets the riding know-how through contact like any tech. That's how
  horse peoples came out of the Plains in a few generations. On a rolled world, whatever another landmass tamed can
  turn a hunting people into herders or riders without a domestication of their own.

#### What the history reads

- [ ] **Each arrival that takes hold is an event,** named in the history's log and shown on the map as a spread over
  the years ("rabbits reached the southern plains; pastures fell by a third").
- [ ] **Food:** pasture an arrival eats comes off the herds' pasture sum (what's decided) and the food map; a boom in a
  drought year makes a famine through the food rules that already exist.
- [ ] **Goods and hunts:** natives that fall take their furs, feathers, meat and hunting returns with them; feral herds
  add new ones.
- [ ] **Ways of life:** feral mounts and herds open riding and herding to peoples who never tamed anything, and hand the
  [nomads](../nomads/README.md) module new herders.
- [ ] **Danger and disease:** feral pigs and dogs are step 7's attacks on herds and fields; germs carried with herds
  are the disease layer's outbreaks, in wild herds too, so a herd plague can break step 13's migration for decades and
  its end can bring the herds back.
- [ ] **People answer with techs,** as with pests (step 11): fences, bounties, poisons, hunting dogs, and late, a
  brought-in enemy (biological control). That cuts both ways: the cane toad was itself brought in against cane beetles,
  and the mongoose brought to Jamaica and Hawaii against rats ate native birds instead. A brought-in enemy is an arrival
  like any other, compared on the same five axes.
- [ ] **Who carries what comes from what already moves:** herds with settlers and conquest, stowaways with trade (step
  11), feral herds from herds left behind when a realm falls back. No actor chooses a release.
- [ ] **Cost:** five comparisons per arrival against the native species in its niche and its prey window, once when it
  first takes hold, then a shrinking number per generation.
- [ ] Not chosen: arrivals settling or failing by a flat chance (it loses the booms, the island losses and the uneven
  interchange, the part that changes the history); a hand-set "invasive" flag (a rolled world would have none, or the
  wrong ones); invaders always winning (most fail, and the interchange went both ways).
- [ ] Later: deliberate releases for game or for the look of home (the acclimatisation societies of the 1860s), when
  cultures read the life layer; the plant side (grasslands that never met hard hooves, weeds that travel with crops),
  with the plant steps; arrivals in rivers, lakes and the sea, with the sea's steps.

### 16. People: the ladder to civilization (decided 2026-11-27)

Step 10 made people a species, so humans can be replaced, or several realm-building species can share a world. This
step decides which species becomes people, where and when, and what about it the history reads.

It doesn't try to find the moment a species becomes conscious: there's no agreed test, and many animals likely have
some of it (crows plan, elephants mourn, octopuses play) without building anything. What the history needs is a
species that **piles up knowledge across generations** until it farms, builds and writes: **cumulative culture**, or
the **ratchet** (Michael Tomasello, 1999; Tennie, Call and Tomasello, 2009). Chimpanzees have culture (stone nut-cracking
sites dug up from ~4,300 years ago), but each generation re-learns the same trick and never builds on it; people keep
what the last generation knew and add to it. Every tech in the [tech tree](../tech/README.md) is that ratchet turning.

#### The ladder

A species that clears every rung is people. One that clears some is a **near-people**: clever neighbours like Earth's
apes, crows and elephants, which the history meets as animals.

| Rung | What it needs | Read from | Earth |
|---|---|---|---|
| **1. Something to hold and shape with** | Any organ that grips and works material: hands, a trunk, tentacles, lips, a beak with feet, prehensile ears. Its **precision**, **strength** and **number** are traits | Step 1's limbs and stance (two legs frees the hands; six limbs could free a pair while walking on four) | Hands; the elephant's trunk (no bones, tens of thousands of muscle units; it can shell a single peanut). Asian elephants trim branches into fly switches (Hart et al., 2001) and use a foot as a second hand |
| **2. Enough brain** | Many neurons in the thinking parts, in absolute numbers, not as a share of the body | Mass × plan: bird-like brains pack neurons densely, so a smaller body will do | People ~16 billion cortical neurons; elephants ~5.6 billion, though 257 billion in all, 98 % of them in the cerebellum, likely running the trunk (Herculano-Houzel et al., 2014); crows and parrots as many forebrain neurons as many monkeys (Olkowicz et al., 2016); *Homo floresiensis*, ~25–30 kg with a chimp-sized brain, made stone tools |
| **3. Learning from others, with teaching** | Copying faithful enough to keep a trick unchanged, and adults who show the young | Step 1's Mind axis at "learns from others"; [adaptability](#shyness-wariness-and-adaptability-decided-2026-11-27) | The ratchet. Elephants remember (old matriarchs led their herds to distant water in Tarangire's 1993 drought and lost fewer calves: Foley et al., 2008; they judge calls better than young ones: McComb et al., 2001) but show little teaching |
| **4. Language** | An open-ended channel: sound, gesture, colour, touch | Breathing and cover (a voice; colour-changing skin could carry signs), society, rung 3 | When it arose is debated, from hundreds of thousands of years ago to ~100,000 |
| **5. A slow life** | A long childhood and a long life: time to learn | Step 10's growth rate, at the slow end | The grandmother idea: older women feeding the young let childhood stretch out (Hawkes et al., 1998, debated) |
| **6. Tolerance** | Low temper toward its own kind beyond close kin, so big groups work together | Temper and shyness toward its own kind | **Self-domestication**: people may have bred out their own quick aggression, as Belyaev's foxes were bred tame, with the same softening of the face (Brian Hare; Richard Wrangham, 2017–2019, debated). Bonobos against chimpanzees are the comparison |

- [ ] **Diet is no rung.** A brain must be paid for, so a grazer needs a richer food or cooking to afford one; that's a
  cost on rung 2, not a gate.
- [ ] **Pressure pushes lines up the ladder,** as it pushes adaptability: climate swings, many rivals, extinction
  pulses. The human brain grew through East Africa's most unstable climate stretch (variability selection: Richard
  Potts, 1996, debated). Like adaptability, it's set at world setup from each landmass's pressure; Generate has no deep
  past to run it through.

#### The people traits: ten numbers per candidate line

The ladder reads numbers, so a line that could become people carries these. They're kept only for candidate lines (at
most 12 a world, below), a byte or two each.

| Trait | Range | Comes from | Earth anchors (rough) |
|---|---|---|---|
| `mind` | 0–1.5 | Neurons in the thinking parts ÷ people's ~16 billion. Starts from step 1's Mind axis (instinct ≤ 0.01; learns 0.01–0.1; learns from others 0.05–0.4, rolled) | People 1; chimpanzees ~0.4; elephants ~0.35; macaws ~0.12; ravens ~0.08; dogs ~0.03 |
| `organ` | one of: none, forelimbs, trunk, lips, tentacles, beak and foot, tail, ears | Rolled from the body plan; hooves rule out forelimbs (a lost finger doesn't come back: Dollo's law, debated in its exceptions) | Hands; the elephant's trunk; the parrot's beak and foot |
| `grip` | 0–1 | How precisely the organ works material | People 1; chimpanzees ~0.6; elephant trunk ~0.5; capuchins ~0.5; raccoons ~0.4; crows ~0.25 |
| `grips` | 1 or 2 | One organ or a pair | A trunk is 1, hands are 2 |
| `teach` | 0–1 | How much adults show the young | People 1; meerkats (live scorpions to pups: Thornton and McAuliffe, 2006) ~0.3; chimpanzees, elephants ~0.1 |
| `channel` | 0–1 | How much a signal can carry. Capped by the body: a voice (lungs breathed in and out, or air sacs) 1; colour-changing skin 0.7; gesture 0.6 if `grip` ≥ 0.4; touch 0.3 | People 1; chimpanzee calls and gestures ~0.1 |
| `tolerance` | 0–1 | 1 − temper toward its own kind beyond close kin | Bonobos ~0.7; people ~0.8; chimpanzees ~0.4 |
| `childhood` | years | Age at first breeding, from step 10 | People ~15–19; chimpanzees ~13; elephants ~12; crows 2–3 |
| `diet` | grass, browse, mixed, omnivore, meat | Step 1's gut and step 3's niche | — |
| curiosity, adaptability | 0–1 | Curiosity is 1 − [shyness](#shyness-wariness-and-adaptability-decided-2026-11-27); adaptability as decided | — |

Two caps on `mind`, both parameters:

- **Body:** `mind ≤ D × (mass / 60 kg)^(2/3)`, with `D` 1 for primate-like brains, 3 for bird-like ones (denser:
  Olkowicz et al., 2016) and 0.4 for other mammal-like ones. Brains scale at about two-thirds of body mass across
  mammals (Harry Jerison, 1973). People (60 kg) get 1; ravens (1.2 kg, bird-like) 0.22; dogs (30 kg) 0.25.
- **Food:** a brain must be paid for, so `mind ≤ CAP[diet]`: grass 0.4, browse 0.5, mixed 0.7, omnivore and meat 1.2,
  plus 0.3 once a line has fire (cooking). This is where specialization becomes distance: a grazer can't grow a big
  mind until it first moves its diet up (the expensive-tissue idea: Aiello and Wheeler, 1995, debated).

**People are a line over every threshold** (parameters, each checked against Earth): `grip` ≥ 0.5, `mind` ≥ 0.5,
`teach` ≥ 0.5, `channel` ≥ 0.5, `childhood` ≥ 10 years, `tolerance` ≥ 0.6. Chimpanzees fail on `mind` and `teach`,
elephants on `teach` and `channel`, crows on `mind`. Once over, a line stays people unless it falls below 0.6 × each
threshold: *Homo floresiensis* kept making tools with a chimp-sized brain.

#### The road to people: a walk through the last few million years

No line jumps from grazer to people. Each moves up one notch at a time, a habit first and the body after, and each
notch has a cause the log can name. Mutations are random but selection isn't, and the animal's own choices steer
what's selected (the **Baldwin effect**: James Mark Baldwin, 1896; behavioural drive: Wyles, Kunkel and Wilson, 1983).
Human evolution ran this way: stone tools ~3.3 million years ago (Lomekwi, debated), brains tripling over ~2 million
years, and a cousin, *Paranthropus boisei*, that went the other way into grasses and sedges (Cerling et al., 2011) and
died out ~1.2 million years ago.

- [ ] **The walk runs at world setup, after ranges (step 4):** the last `WALK_SPAN` (6 million years) in epochs of
  `EPOCH` (100,000 years), so 60 epochs. Candidates are the land lines with Mind at "learns" or "learns from others",
  warm-blooded or in between, the 12 best by `mind × grip × curiosity × adaptability`. Cost: 12 lines × 60 epochs × 10
  traits, nothing.
- [ ] **Each epoch, each candidate, each trait not yet at its cap rolls to move up one notch:**

  ```
  P(up) = BASE_UP × opportunity(trait) × pressure × flexibility
  P(down) = BASE_DOWN × (1 − pressure)        (relaxed selection)
  flexibility = curiosity × adaptability
  ```

  A notch is 0.05 for the 0–1 traits, ×1.15 for `mind`, a year for `childhood`, one class for `diet` (grass → browse →
  mixed → omnivore; meat only from omnivore). An up roll first sets a **habit** for the epoch ("took to cracking
  shellfish"); the trait moves the next epoch only if its opportunity is still there.
- [ ] **Pressure** is one number per line per epoch, 0–1:

  ```
  pressure = 0.3 × swing + 0.3 × habitat_loss + 0.2 × rivals + 0.2 × own_kind
  ```

  - **swing:** how far the line's range moves between warm and cold. Evolution already builds the last ice age
    (`v2/js/finish/finish-ice.js`), so each place's swing is the difference between that climate and today's
    (temperature and rain), scaled 0–1. An epoch's strength comes from a rolled series that rises toward the present
    (on Earth, ice-age cycles deepened ~1 million years ago, the Mid-Pleistocene Transition). The idea that big swings
    make flexible minds is variability selection (Potts, 1996, debated); the bursts of new species at climate turns
    are the turnover pulse (Elisabeth Vrba, 1985, debated).
  - **habitat_loss:** the share of the line's suitable range (step 4) lost in the cold state.
  - **rivals:** the lines in its niche on its landmass, from [step 15's record](#the-mismatch-is-read-never-rolled).
  - **own_kind:** `tolerance × mind × group size`, zero until `teach` ≥ 0.2. This is the social brain (Byrne and Whiten,
    1988; Dunbar, 1998): once a line lives by learning, its rivals are its own kind, so the last notches come faster
    than the first.
- [ ] **Opportunity** is what in the range pays the next notch, 0–1:

  | Trait | Paid by |
  |---|---|
  | `mind`, `grip` | Stone that flakes (Evolution's geology: flint and chert in chalk and limestone, obsidian near volcanoes), carcasses (big grazers and big hunters, step 13), hard foods (a flat 0.5 until the plant steps), coast (shellfish: Pinnacle Point, ~164,000 years ago, Marean et al., 2007) |
  | `diet` up | Carcasses and coast; with neither, `diet` drifts back down |
  | `teach`, `channel` | Living in groups (Society at herds or territories) and `mind` ≥ 0.15 (teach) or `teach` ≥ 0.2 (channel) |
  | `tolerance` | Group size × the hunters it lives with (bigger groups pay under predators) |
  | `childhood` | Few hunters for its size, or `teach` already up (a long childhood pays when there's something to learn) |

- [ ] **Gates make specialization a distance, not a wall.** `mind` can't pass its two caps; forelimb `grip` grows
  only on two-legged, six-limbed or tree-living lines; a hoofed line grows a trunk, lips or ears instead at three times
  the notch cost; fire can be found once `grip` ≥ 0.4 and `teach` ≥ 0.3.
- [ ] **Lines split.** When the cold state cuts a candidate's range into separate pieces, it splits into two sister
  lines that walk apart, one maybe up the ladder, one down into its food (the *Paranthropus* branch). A sister that ends
  sharing a range with a fitter one is dropped and logged as a lost cousin: the world's fossils.
- [ ] **The first epoch a line is over every threshold, it's people,** and where its range was then is step 5's "where
  people began". The log keeps the reasons notch by notch ("−1.9 million years: the lakes came and went, the coast
  paid; it took to stone").
- [ ] **On Earth the walk is skipped:** the Earth preset has real humans and real apes.

#### Fire is a discovery, and its worth depends on the species

Fire isn't a rung. What it gave humans splits in two:

| What fire gives | Depends on the species? |
|---|---|
| Warmth | Yes: a furred, cold-proof people needs it less |
| Cooking (more energy from food; Wrangham, 2009, debated) | Yes: a gut that gets enough from raw food needs it less |
| Light at night | Yes: a people that sees in the dark needs it less |
| Keeping predators away | Yes: a big or armoured people needs it less |
| Burning land to drive game and green the grass | Partly |
| **Pottery, metal, glass, lime, brick** | **No: heat over ~800–1,200 °C is physics** |

- [ ] **Fire is a tech, found by exposure and kept by need.** It's found likelier where natural fire is common
  (lightning, dry seasons, volcanoes), and kept in proportion to how many of the species' needs it meets. Neanderthals
  at Roc de Marsal and Pech de l'Azé IV used fire *less* in cold periods, likely because they collected it rather than
  made it, and lightning fires are rarer in cold, dry times (Dibble et al., 2018, debated).
- [ ] **Fire opens the heat techs.** A cold-proof, night-seeing, raw-eating people can stay a good stone-age people for
  a long time, then find fire late and with it pottery and metal. Volcanic heat and hot springs aren't hot enough to
  smelt, so there's no way round it on land, and a water-bound people never gets there.
- [ ] **In numbers:** each epoch (during the walk) or each year (in the history), a line past the fire gate finds fire
  at `FIRE_BASE × exposure`, where exposure is the share of its range with a wet season and a dry one (savanna,
  steppe and Mediterranean climates, from the Köppen map) plus closeness to volcanoes. It keeps fire if its need is at
  least `FIRE_NEED` (0.25), where need is the mean of four parts, each 0–1: warmth (the share of the year below its
  comfort band, less its coat), cooking (1 for omnivores and meat-eaters, 0.5 for mixed, 0 for grazers), light (1
  unless it sees in the dark), and predators (1 for small people, falling to 0 at a tonne). Below the need, fire is
  found and dropped again, until the heat techs make it worth keeping for its own sake.

#### When civilization starts

- [ ] **Where people began** (step 5) is where the line's range was when it cleared the last rung; it spreads at step
  5's arrival times.
- [ ] **The history starts when a people exists and the climate has turned steady.** People were fully modern for
  ~200,000 years before anyone farmed. Peter Richerson, Robert Boyd and Robert Bettinger (2001) argue farming couldn't
  pay in the Ice Age's swinging climate and became nearly unavoidable in the steadier Holocene. In numbers: the
  history starts at the end of the walk's last cold state, which is today's climate. A line that becomes people after
  that point starts the history as foragers, and its Neolithic waits until enough generations have passed to settle
  its range.
- [ ] **Several peoples can share a world,** where rolled lines clear the ladder in different places: the Earth of
  50,000 years ago held Neanderthals, Denisovans, *floresiensis* and modern people. When they meet, existing rules
  apply: close lines interbreed ([step 12](#hybrids-how-far-apart-the-parents-are); people outside Africa carry ~2 %
  Neanderthal DNA), one may replace the other through [step 15](#the-mismatch-is-read-never-rolled)'s mismatches, germs
  included, or both build realms side by side.

#### Learning: find, show, carry, take in, keep

Knowledge passes through five stages, and it can stall at each. Every factor is 1 for Earth humans, so the tech tree
as decided is unchanged for them.

| Stage | Reads | Earth |
|---|---|---|
| **1. Someone finds it** | `mind`, curiosity, and the roll's practitioners and experience | Species that invent more new feeding tricks also learn more from others (Reader and Laland, 2002; Lefebvre) |
| **2. Someone shows it** | `teach`, `tolerance`, and a culture's openness | Orangutans in the tolerant, crowded swamp at Suaq Balimbing use far more tools than solitary ones, because the young can watch up close (van Schaik et al., 2003). People point to inform; apes mostly point to get things (Tomasello's shared intentionality) |
| **3. It gets across** | `channel` | People taught Oldowan knapping: copying alone barely worked, gesture did better, speech by far the best (Morgan et al., 2015) |
| **4. The learner takes it in** | The learner's `mind` and `childhood` | Children copy every step, even useless ones; chimpanzees skip them (Horner and Whiten, 2005), so long recipes don't survive with them. People copy the successful and the many (Henrich and Gil-White, 2001; Boyd and Richerson, 1985) |
| **5. It's kept** | How many hold it, connected, times how well it's passed on | Tasmania (Henrich, 2004, debated); bigger groups kept complex skills in the lab that small ones lost (Derex et al., 2013) |

Between groups it spreads by contact, trust and how far apart their languages are; partly connected groups out-invent
both cut-off and merged ones, because each explores on its own and then they swap (Derex and Boyd, 2016).

- [ ] **Finding** gains a factor in the [tech roll](../tech/README.md#how-techs-are-earned):

  ```
  × mind^K[T.invent] × (0.5 + 0.5 × curiosity / curiosity_people)
  K = 0.5 (common), 1 (rare), 2 (once)
  ```

  So a people at `mind` 0.5 finds `common` techs at 0.71 of people's pace, `rare` at 0.5 and `once` at 0.25: a ceiling
  that's a slope, not a wall. Craft techs also take `× grip × (1 if grips is 2, else 0.6)`.
- [ ] **Copying** (the roll's contact term) takes `× channel × teach × mind^(K / 2)`: a mind matters for taking in what
  you're shown, half as steeply as for finding it.
- [ ] **Keeping** joins the decided rule that skill is lost before the tech is
  ([learning by doing](../tech/README.md#learning-by-doing)):

  ```
  fidelity = channel × teach × (0.5 + 0.5 × min(mind, 1)) × min(1, childhood / 15)
  kept     = connected practitioners × fidelity ≥ KEEP[T.invent]
  ```

  Below the line, the tech's skill drains in proportion to the shortfall, and a `fragile` tech can then be forgotten.
  `KEEP` is set so that people cut off at Tasmania's size (a few thousand) keep `common` techs and slowly lose `rare`
  ones. A poor channel or a solitary temper means a people finds things and loses them; a modest mind that's tolerant
  and talkative keeps everything and ratchets.
- [ ] **Openness is a culture's lean,** 0–1: spread × (0.4 + 0.6 × open), fidelity × (1 + 0.3 × (1 − open)). Secrecy
  keeps a craft pure and stops it spreading: Venice kept Murano's glassmakers from leaving; Greek fire's recipe was held
  so close it was lost. Open knowledge spread fastest (Mokyr's Industrial Enlightenment).
- [ ] **Numbers and contact stay as decided for every people** (practitioners, connected beats big). Neanderthals had
  brains as large as ours and were still replaced, perhaps because modern people lived in bigger, better-linked groups
  (debated); across Oceania, more people and more contact meant more complex fishing kits (Kline and Boyd, 2010).
- [ ] **In early contests, the body counts too:** mass, strength, growth rate (step 10), senses and climate band
  decide wars, crowding and who holds which land, read like step 15's mismatches.

#### What the history reads

- [ ] **Everywhere the core says "people", it reads the species' traits:** growth (step 10: a slow-breeding people
  recovers slowly from war and plague), climate band (a furred people begins in the cold), diet (a meat-eating people
  needs about ten times the land, so it builds few, thin realms), mass (food per head), fire (the heat techs), grip (the
  crafts), tolerance (how big a group holds before it splits). The pack has Earth humans, who pass every rung; for them
  every factor is 1.
- [ ] Not chosen: a single intelligence number, or mind alone setting tech speed (crows, elephants and people are all
  clever and only one ratchets; one number can't tell finding from showing, carrying or keeping, and human brains
  shrank by roughly a tenth over the last ~20,000 years while techs piled up: Henneberg, 1988, timing debated);
  specialists barred from the ladder (they start further along a longer road); fire as a rung (it's a need for people like us, not for every people);
  the history starting the moment a species clears the ladder (Earth's ~200,000-year wait was the climate's doing).
- [ ] Not chosen (2026-11-27): inventions judged by an LLM, live or from a library it wrote offline, and behaviours
  (migration, hunting, inventing) written as code by an LLM and evolved against the simulation, as FunSearch
  (Romera-Paredes et al., 2023) and Voyager (Wang et al., 2023) do. Both are real methods, but they bring a scorer that
  evolved code would learn to cheat, hours of offline runs, and seeds that no longer rebuild their world. Where
  they'd help most is inventing, and there the hand-written [tech tree](../tech/README.md) stays: an animal becoming a
  people is achievement enough for now. The rest needs neither. Migration, hunting and taming are already rules that
  read each species' traits and settle where the land puts them, so evolved code would only rediscover them.
- [ ] **Still to talk about:**
  - **Consciousness itself:** whether a world should show degrees of self-awareness at all (the mirror test: Gordon
    Gallup, 1970; passed by apes, elephants (Plotnik et al., 2006), and magpies (Prior et al., 2008, debated)), and what
    the history would read from it beyond the ladder: faith, art, how a people treats near-people.
  - A candidate frame: Jonathan Birch, Alexandra Schnell and Nicola Clayton's five dimensions of animal consciousness
    (2020): perceptual richness, evaluative richness (what it feels), unity, temporality (planning ahead and
    remembering: scrub jays remember what they hid, where and when, Clayton and Dickinson, 1998) and selfhood. Each
    could come from traits already here; temporality might gate farming (delayed returns), selfhood burials and faith,
    and the felt life of near-people a people's taboos.

#### Before code: what's still loose

Everything above has a number or a rule. These need a decision or a test first:

1. **A world where no line clears the ladder.** Proposed: Earth humans from the pack are placed where the best candidate
   lived, and the log says so. The other choice is a world with no history.
2. **How many peoples a world may have.** Proposed: up to 3, and a second line can't become people within ~1,000 km of
   one that already is (it would have been outcompeted, as in step 15).
3. **Generate's deep past.** Generate has no ice-age climate. Proposed: roll a swing per latitude band, larger toward
   the poles and in dry continental interiors, rather than paying for a second climate run.
4. **Hard foods.** A flat 0.5 until the plant steps exist.
5. **The tuning numbers:** `BASE_UP`, `BASE_DOWN`, notch sizes, thresholds, the pressure weights, `K`, `KEEP`,
   `FIRE_BASE`, `FIRE_NEED`. They need a harness, like the climate's (`tuning/life/`), run over a few hundred
   synthetic worlds with targets: on Earth-like presets about one people a world, clearing the ladder in the last
   ~0.5 million years; near-people (a candidate stopped short) on most other big landmasses; lost cousins in most
   worlds; Tasmania's loss from the keep rule.
6. **The trait anchors are rough** (the neuron counts for chimpanzees, birds and dogs come from a handful of studies)
   and set the scale only; the harness sets the rest.
7. **Ranges in the past.** The walk uses today's ranges and the ice-age ones, nothing between. Good enough for
   pressure; if splits look wrong, add one middle state.
8. **Consciousness.** Not ready to code (above).


### Presets (decided 2026-11-27)

A preset tilts which lines survive the extinction pulses; physics still decides what can live where, so a preset
never puts an impossible animal on the map. Six limbs only come up under Random.

| Preset | What it does |
|---|---|
| **Earth** | Earth's own species (the default, and always for an imported Earth) |
| **Earth-like** | Rolled species; warm-blooded fur-and-milk plans win the big niches |
| **One class** | One plan wins everywhere it can: amphibian-, reptile-, bird- or mammal-like |
| **Fit** | The plan that suits the world's main biomes best wins (a dry, hot world leans reptile-like, a wet warm one amphibian-like, a cold one furred or feathered) |
| **Random** | Every plan equally likely, per landmass |

- [ ] Where a preset's plan can't live (amphibian-like on dry land), the next-best plan for that place fills the niche.
- [ ] Not chosen: presets that lock the plan regardless of climate (an amphibian on a desert breaks the physics the
  history reads).

## Before code: what's still loose in steps 1–15 (found 2026-11-27)

Steps 1–15 say what causes what, but many rules have no formula, range or stopping point yet. Each gap below comes
with a **proposed default**: a number or formula to start from, fitted later against the Earth tables in each step.
None is decided until talked through. Step 16 has its own list ([before code](#before-code-whats-still-loose)).

### Across every step

| Loose | Proposed default |
|---|---|
| **One trait record.** Every step reads traits, but no step says how each is stored: which are numbers, their ranges, which are choices from a list | One record per species: mass in kg (a float); temper, shyness, adaptability, panic and diet breadth each 0–1; a climate band as a temperature and rain envelope (coldest and hottest month, driest and wettest), the same shape as farming's crop envelopes; the step-1 axes as choices from their lists; keys as flags. The Mind axis stays a choice (how it learns); step 16's `mind` number is separate |
| **Earth's own table.** An imported Earth keeps Earth's species, and every Earth table above is a test, so Earth's animals need their traits filled in | A hand-filled table of Earth's big animals and the small ones the history reads, a few hundred rows, from the literature. It's both what an imported Earth runs on and the test set for every formula below. The biggest single job here |
| **Which species are rolled one by one** | Every species over ~1 kg, plus small ones only where the history reads them (store pests, pollinators, silk, honey and wax makers, germ carriers). The rest live in step 13's guild fields as totals |
| **The clocks** | World setup runs once (steps 1–5 and the walk of step 16); the history runs yearly for numbers and ranges, monthly for migration, hunts and attacks |
| **The family tree has branches but no dates** (step 3), yet step 2's isolation and step 12's hybrids need a distance | Distance is counted in branch points: sisters 1, cousins 2 and so on. Each branch can also shift a hidden chromosome count by one, so lines long apart can still cross (Bactrian and dromedary camels, millions of years apart with matching chromosomes) |
| **What the presets move** | Each preset names its numbers: key odds, founders, pulses and their severity, how far isolation reaches. A preset is a short list of overrides, nothing more |
| **Tests** | Step 16's `tuning/life/` harness covers every step: each Earth table above becomes a check that the formulas give back Earth's animals within the table's range |

### Step 1: body plans, shyness, keys, settings

| Loose | Proposed default |
|---|---|
| How shyness and adaptability settle from pressure | Reuse step 16's `pressure` (climate swing, habitat loss, rivals, own kind) per landmass: target = 0.2 + 0.6 × pressure for both, each line rolled ±0.15 around it |
| How a wariness entry moves | Each year: `entry += adaptability × 0.2 × (danger − entry)`, where danger is 1 for a thing that killed members that year and 0 for one met and harmless. When a thing is gone, the entry fades toward shyness with a half-life of 10 generations |
| The odds of a key | Per founding line, per key: 5 % on an Earth-like preset, 15 % on Random, 0 % where the key's physics can't work |
| A makeshift's worth | A substitute works at half the original (the panda's gut and "thumb"), rolled at 5 % per radiation step for a line re-entering a niche it left |
| Oxygen | The diffusion ceiling scales as about (O₂ / 21 %)^2.6: 30 cm today, ~1 m at 33 %. Fire's start and spread is the fire model's to say. Shipped fixed at 21 % until exotic settings come |

### Step 2: deep history

| Loose | Proposed default |
|---|---|
| How many founders and pulses | 2–6 founding lines (Earth 3); 2–6 pulses (Earth's land life went through about five big ones) |
| The cull | Each pulse rolls a severity of 0.5–0.95; each line dies with that chance, raised for big bodies (after the asteroid, almost no land animal over ~25 kg survived). At least one line always lives. The line with the most survivors holds the big niches |
| Isolation ages | Deep, middle and recent are read by step 3 as how far their lines differ: deep gives its own plans, middle its own families, recent sister species. The roll leans on distance between landmasses: deep likelier the further apart, recent only within ~1,500 km |
| Sweepstakes odds | Chance a line ever reaches an island = e^(−distance / D), with D about 2,000 km for flyers, 500 km for small rafters (under ~5 kg), 300 km for swimmers, 30 km for big walkers. Madagascar, ~400 km out, got lemurs, tenrecs, rodents and carnivorans, perhaps one rafting each |

### Step 3: radiation

| Loose | Proposed default |
|---|---|
| How many species per region | c × area^0.25 × (plant growth / Earth's mean)^0.5, with c fitted so Earth's continents get about their number of species over 5 kg; spread over the niches by each niche's share of the food |
| How far a niche sits from a line | A weighted sum of trait differences: each fast trait counts 1 (scaled to its range), each slow axis that must change counts 10. A line fills the niche with odds ∝ e^(−distance) × how many species it already has |
| Incumbency | A newcomer takes a held niche only if its fit beats the incumbent's by 20 % |
| Drift between sisters | Fast traits vary about ±15 % (mass on a log scale), slow ones not at all |
| Spillover | 1 − (branch points to people's line ÷ the most on the tree), so it reads people's line, whatever it is, not Earth's mammals |

### Step 4: ranges

| Loose | Proposed default |
|---|---|
| Suitability | climate fit × habitat fit × food fit, each 0–1. Climate fit is the same base–best–too-hot shape farming uses for crops, month by month; habitat fit the share of the region in the species' habitats; food fit its diet's share of plant growth |
| Wandering | Each round, a share of each species flows to neighbouring regions, ∝ dispersal × the neighbour's suitability × (1 − barrier). Barriers: desert to a wet-band species 0.9, mountains above its band 0.8, sea as step 2's sweepstakes. Dispersal grows with body size (Sutherland et al., 2000), fitted so rabbits spread ~100 km a year through step 10's `2√(growth × dispersal)` |
| When ranges have settled | When no range has grown for 10 rounds, capped at 500 |
| Return and leave in the history | Each year a region's ceiling for a species falls with the share cleared (forest animals) or hunted, and returns at the same spreading speed once the land is left |

### Step 5: people arrive

| Loose | Proposed default |
|---|---|
| The hunting return, in units | kcal an hour: (edible mass × 1,500 kcal a kg × the kill chance) ÷ (search time + handling time). Search time falls with abundance and rises with wariness. Earth's anchor: big game ~15,000–30,000 kcal an hour, grass seeds a few hundred (Robert Kelly, *The Foraging Spectrum*, 1995) |
| When people reach each landmass | A spread from where they began: ~0.5 km a year over land, faster along coasts and open plains; a sea gap waits for a crossing, with a chance per century of e^(−gap / 100 km), at the low sea level of the last ice age where Evolution has one |
| The loss rate | Yearly: growth − hunters × effort share × catchability, where catchability = 1 − 0.8 × the entry for people, and hunters' effort goes to the best returns first. Forager density from the population layer |

### Step 6: tamability

| Loose | Proposed default |
|---|---|
| The six traits as numbers | Each a 0–1 pass score. Diet: grazer or browser 1, omnivore 0.8, meat-eater 0.2, rare food 0. Growth: 1 at first breeding by 3 years, falling to 0 at 12. Breeding penned: herd 1, territory 0.4, alone or with a wide courtship 0.2. Temper: 1 − temper. Panic: 1 − panic. Herd order: follows a leader 1, pairs or territories 0.3, alone 0.1 |
| Where panic comes from | Panic = 0.5 × shyness + 0.5 × the entry for people, so the wary are the panicky |
| Passing | Weakest score ≥ 0.5 for "tamed on purpose"; herd order and breeding ≥ 0.5 for "hunted, then managed"; temper and panic ≥ 0.6 for "moving in". The chance per century where people live with it ∝ the weakest score |
| Breeding drift | Kept traits close ~3 % of the gap to what people breed for each generation: about two-thirds in 40 generations, Belyaev's pace |

### Step 7: wild danger

| Loose | Proposed default |
|---|---|
| The animal's strength | `S_a = (mass / 70 kg)^0.75 × weapons × group × temper`: weapons none 1, horns, tusks or claws 1.5, venom 2, armour 1.5 more; group alone 1, pack √members, a herd that closes ranks 2; temper flees 0.3, stands 1, charges 1.5. α as in war |
| How often animals come | Attacks a region-month = abundance × how often it comes × (1 − its entry for people) × how short its wild prey is that month |
| When a man-eater gets a name | When a solitary hunter kills ~25 people in one region in a year (the Tsavo lions killed at least 28) |

### Step 8: work

| Loose | Proposed default |
|---|---|
| Load | 0.25 × mass with legs under the body, 0.15 on two legs, 0.1 sprawling or hopping, 0 limbless |
| Pull | A sustained pull of ~10 % of body weight over a working day, the draught-animal rule of thumb; cud-chewers keep it longest, hindgut feeders pull faster for shorter. Harness techs multiply it |
| Speed | From leg length, scaling as mass^⅓, at the same gait (dynamic similarity: R. McNeill Alexander, 1976), times the stance's factor |
| Endurance | ~30 km a day for warm-blooded animals with legs under the body; × 0.5 in between, × 0.2 cold-blooded, × 0.4 sprawling unless it has the throat-pumping key. Days without water: 1, or ~10 with the water-saving key |
| Role thresholds | Mount: load ≥ 70 kg and ≥ 25 km a day. Pack: load ≥ 25 kg. Draught: pull ≥ the ard's draught, which the plough tech states. War beast: a mount or draught animal with temper and panic scores ≥ 0.7 |

### Step 9: products

| Loose | Proposed default |
|---|---|
| Milk | L a year = k × mass^0.75 × a rolled milk trait (0.3–2), which breeding raises; k fitted to the cow, goat, sheep and yak |
| Fibre | kg a year = 0.09 × coat density × mass^⅔ (a sheep's ~1.2 kg) |
| Meat | Half the live mass |
| Dung | About 0.9 % of body mass dry a day for cud-chewers (a 300 kg cow's ~1 t a year), more for hindgut feeders, which digest less |
| Hide thickness | ~5 mm × (mass / 400 kg)^0.6: ~2 cm for an elephant |
| Toxins and compounds | Strength as a lethal dose on a log scale, one byte; margin as the gap between helping and killing doses, 1–100 on a log scale; action one or two from the list of nine |
| A poison realm's risk | An added yearly death chance for the holder, a number the succession doc's table must hold |

### Step 10: growth

| Loose | Proposed default |
|---|---|
| The top rate | Solved once per species from the age at first breeding and the young a year, by the Euler–Lotka equation; both come from mass by life-history scaling (William Calder, 1984; Eric Charnov, 1993), moved by the young trait and warmth. Fitted to the Earth table, people included |
| The ceiling | The food its guild gets in the region × its share among the species that eat the same, ÷ food a head (Kleiber's mass^¾, a tenth for the cold-blooded) |
| The step | Yearly logistic growth toward the ceiling |

### Step 11: commensals and pests

| Loose | Proposed default |
|---|---|
| Who qualifies | Entry for people (or shyness) below 0.4, and the right size: under 1 kg for stores, 1–50 kg for waste, any plant-eater or omnivore in its climate band for fields |
| The boost near people | suitability × (1 + B × what people bring per km²), with B per niche (store size, town size, field area) |
| What they cost | Fitted to pre-modern losses: roughly 10–30 % of stores a year with the rot (estimates vary), less behind sealed jars and raised granaries |
| Riding along | A chance per trade route per year ∝ the commensal's abundance at the start and the route's traffic, higher by ship |

### Step 12: breeds and hybrids

| Loose | Proposed default |
|---|---|
| When a breed splits | After ~50 generations cut apart, once its traits sit more than 0.2 from the parent's on step 3's distance |
| What people breed for | The goods their economy wants most from the species (milk, wool, work, meat), at step 6's 3 % a generation |
| Hybrid distance | In branch points (the tree has no dates): same species 0, close 1, near 2, far 3, too far 4+, shifted one way or the other by the hidden chromosome count |
| Vigour and breakdown | +10 % to work and growth in the first cross, −10 % after |

### Step 13: seasons and migration

| Loose | Proposed default |
|---|---|
| When a species migrates | When its best place within reach (endurance × ~60 days) is at least 1.5 times better in another season |
| Why migrants are more | A resident's ceiling is set by its region's worst month; a migrant's by the mean of each month's best place along its route. That gives the Serengeti's tenfold where the seasons swing hard, and almost nothing where they don't |
| Fixed or wandering | From how much the rain varies between years: under ~25 % fixed, over ~35 % wandering |
| Sleeping through the lean season | For species that can't migrate, where it lasts over ~3 months: sleeping (small to bear-sized), caching (seed eaters), fat (the rest) |
| The monthly guild fields | Each month's plant growth by the Miami model run on that month's temperature and rain; routes follow it uphill, smoothed over ~100 km |
| When a route is cut | The herd detours if the detour adds under ~20 % to the route and stays within its endurance; otherwise the ceiling falls to the resident level, ~10 % of the gap a year |
| Which predator answer | Young that travel: follows; dens and endurance ≥ ~40 km a day: commutes; cold-blooded: waits at crossings; else stays |

### Step 14: looks and names

| Loose | Proposed default |
|---|---|
| How strong the rules are | Bergmann, Allen and Gloger as slopes per °C and per mm of rain, fitted by eye against Earth's pairs (the tigers, the foxes, the larks) |
| Camouflage's colour | The map's own land colour where the species lives, so coats match the ground the world shows |
| Who displays | Step 1 has no mating trait: showy males where the society is a herd or a lek with one male to many females, plain ones in pairs |
| Likeness names | The nearest known animal on step 3's distance |
| The description | Size by the nearest Earth animal in mass ("horse-sized"), the rest from the trait record with a fixed vocabulary |
| Names | Need the cultures layer's name generator |

### Step 15: arrivals

| Loose | Proposed default |
|---|---|
| The landmass record | Flags: hunter kinds as size window (4 bins) × ground, tree or air × pack or alone × ambush or pursuit; the nine toxin actions; the germ families; hard or soft feet; and a competition score (area × how long joined) |
| A mismatch, in numbers | 1 where nothing like it was met, 0.5 where the nearest kind was, 0 where it was |
| What a hunter mismatch does | Native prey's entry starts at their shyness and their catchability doubles (Salo et al., 2007) |
| Enemy release | Growth at the top rate × (1 − enemies' share), the share starting at half the home level (Torchin et al., 2003) and catching up over ~20 generations |
| How fast it closes | Each mismatch halves in ~10 generations, faster with adaptability |
| Taking hold | A chance from suitability and how many arrive, fitted so about one arrival in ten takes hold (the tens rule) |
| Going feral | All herds left behind when a realm falls back; elsewhere ~0.1 % a year escape where suitability is above 0.5. They drift back at breeding's 3 % a generation |

## What the life module adds to the core (moved here 2026-11-28)

These were first written into the core's docs (disease, population, tech, the Neolithic, livestock). The core stays
simple and says nothing about species, minds, compounds or tamability, so they wait here until this module is built.
Each one is a hook the module fills; with the module off, the core runs without it.

### Disease: a new field per disease

| Field | What it holds |
|---|---|
| Treated by | The actions that cure it, ease it or harm it ([remedies](#disease-remedies-medicine-isnt-universal-decided-2026-11-27)) |

### Disease: farming makes homes for disease (decided 2026-11-27)

Many of history's worst diseases came from how people fed themselves: the food system builds the homes germs live in.
Each practice adds a home envelope where it's practised, read from what [food](../realms/food.md) already holds:

| Practice | Home it makes | Affliction | Earth's case |
|---|---|---|---|
| Stored grain | Rodents in stores and towns | Rodent plague near people, not only in its steppe home | Justinian's plague (541) on the grain ships from Egypt |
| Irrigation and paddies | Standing water | Marsh fever; snail fever (bilharzia), even in dry lands | Egypt's canals; China's rice lands |
| Clearing wet tropical forest | Sunny puddles | More marsh fever | West Africa's yam farmers, and the sickle-cell trait that spread among them (Livingstone, 1958) |
| One staple everywhere | A crop everyone depends on; a narrow diet | Blights; deficiency disease | Ireland's potato blight (1845); pellagra from maize eaten without lime |
| Kept herds | Herds living with people | Crowd diseases, and germs in milk and meat | Measles from cattle's rinderpest; bovine tuberculosis; brucellosis from goats and sheep |

- [ ] **Earth's animals first.** The homes use Earth's rats, fleas, mosquitoes, snails and herds. This layer replaces
  them later: how close a kept animal is to people sets how easily its germs jump (spillover), and whether the world
  has store-eating rodents, and what carries their fleas, sets the plague's home.
- [ ] **Cats come by themselves.** Wherever grain is stored, mousers move in (the Near Eastern wildcat did ~10,000 years
  ago; Driscoll et al., 2007; Vigne, 2004) and slightly lower the rodent plague's odds near towns. They catch mice far
  better than rats, so they help at the granary and little on ships; the story that killing cats let the Black Death in
  is mostly myth.
- [ ] **Farmers pay for it.** Early farmers were shorter and sicker than the foragers before them (Cohen and Armelagos,
  1984, debated how much): their bigger numbers came with a heavier load.
- [ ] **Separate byres.** Keeping animals out of the house joins the herds' prevent list:
  `Separate byres  modify outbreak_odds people − contact` (fewer germs jumping from herds).
- [ ] Not chosen: one "farming" multiplier on disease (it hides which practice brings which disease, so no defence
  could target it).

### Disease: remedies, medicine isn't universal (decided 2026-11-27)

Before modern medicine, a remedy helped against some diseases and did nothing for the rest. Each culture's remedies hold
what it happened to learn, so each is good against different things.

- [ ] **Each disease is treated by a few actions** (the compounds' actions, from
  [compounds](#compounds-poison-and-medicine-are-one-thing)): the new per-disease field, **Treated by**, with each
  action marked by what it does:

  | Kind | Effect | Earth |
  |---|---|---|
  | **Cures** | A big cut to `lethality` for that disease | Quinine from cinchona bark against malaria; artemisia (Ge Hong, ~340 AD; Tu Youyou rediscovered it, 1972) |
  | **Eases** | A small cut | Willow bark for pain and fever; opium |
  | **Harms** | Lethality up | Mercury for syphilis; bloodletting |

- [ ] **A remedy is a mix, and only the ingredients with the right action count.** The rest add cost, and some harm.
  The *mithridatium* of Mithridates VI and the theriac that followed it had dozens of ingredients and were trusted for
  some 1,800 years; most of what was in them did nothing.
- [ ] **A culture knows actions, not cures.** Herbal lore opens remedies (its effect gains "opens remedies"); from then
  on each culture earns known actions the way the disease techs are earned, from outbreaks suffered and from compounds
  it holds, and they spread along trade and culture like other techs. A known action helps only where the realm holds
  or trades for a compound that has it: Europe learned the "Jesuits' bark" in the 1630s, and quinine became a trade
  good.
- [ ] **Care still counts on its own.** Medicine, Schools of medicine and Hospitals keep their plain `lethality` cut:
  nursing helps whatever the disease. Remedies add on top, for the diseases they fit.
- [ ] **Wrong remedies are rolled too.** A culture can come to trust a harmful action (it seemed to work); it fades as
  the experience of losses grows, slowly.
- [ ] Not chosen: medicine as one universal multiplier (a culture with herbs would heal everything equally); remedies
  named and set by hand (a rolled world would have none).

### Population: the species' top rate

- [ ] The ways of life's top rates `r_max` all sit under the **species' top rate** (~3–4 % a year for humans), which
  comes from [growth](#10-growth-one-rate-for-every-species-people-too-decided-2026-11-27), so a world whose people
  are a rolled species, or holds several, moves every way of life's rate with it.

### Tech: a people that isn't human adds its mind (decided 2026-11-27)

- [ ] On a world with [rolled people](#learning-find-show-carry-take-in-keep), the tech roll gains
  `mind^K[T.invent]` (K 0.5, 1, 2 by invent class) and a curiosity factor; copying takes the people's channel and
  teaching and half the mind's slope; and a tech is kept only while connected practitioners × fidelity reach `KEEP`,
  below which its skill drains. For Earth humans every factor is 1, so nothing changes.

### The Neolithic and livestock: tamability and work traits

- [ ] **Tamability weighs the hearth roll.** A wild animal's weight comes from its
  [tamability](#6-tamability-why-horses-and-not-zebras-decided-2026-11-27) (its weakest trait); `sources.tsv` holds
  them for Earth's species until this layer rolls its own.
- [ ] **Roles from work traits.** Which roles a rolled species fills comes from its
  [work traits](#8-work-what-a-kept-animal-can-do-decided-2026-11-27).

## Questions to settle

- ~~Where it sits~~ (decided 2026-11-26: a world layer, see [what's decided](#whats-decided)).
- ~~Lineages: per landmass, or from the plate history~~ (decided 2026-11-26: per landmass, see
  [what's decided](#whats-decided)).
- ~~The trait space for animals and plants, and its trade-offs~~ (decided 2026-11-26: a few physical traits, see
  [what's decided](#whats-decided)).
- ~~The food-chain check, in numbers~~ (decided 2026-11-26: once, against what the land grows, see
  [what's decided](#whats-decided)).
- Consciousness: still to talk about, and the loose ends before the ladder can be coded (see
  [step 16](#16-people-the-ladder-to-civilization-decided-2026-11-27)).
- The numbers steps 1–15 still need before code: proposed defaults, each to settle (see
  [before code](#before-code-whats-still-loose-in-steps-115-found-2026-11-27)).
- ~~Names and looks: how a rolled species is named and shown~~ (decided 2026-11-27: from the rules biologists named
  and the peoples who meet the animal, see
  [step 14](#14-looks-and-names-from-numbers-to-animals-decided-2026-11-27)).
