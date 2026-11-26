# Production: from raw goods to what people buy

Part of the [empire history design](../README.md). Status: **first ideas, 2026-11-25.** [Goods](goods.md) says what
the land yields, [recipes](recipes.md) say what can be made from it, and [trade](trade.md) moves both. This file is the
step in between: who wants finished goods, who makes them, and where.

> **Core:** needs per group, workshops that grow with their margin, the household baseline, location by weight, two
> quality tiers. **Uses if present:** trade (imports and prices), population (workers, `jobs_cap`), treasury (tolls,
> gifts), tech (recipes, skill). **Later:** guilds and leagues, merchant actors, naval supply.

## Where it stands

- [ ] **Needs and demand** (Proposed): each group has a budget and buys the best value per need first; luxuries take the leftover
- [ ] **Derived demand** (Proposed): workshops pass their demand back to their inputs
- [ ] **Workshop capacity** (Proposed): sells at the local price, grows with its margin, shrinks with losses until it's gone
- [ ] **Household baseline** (Agreed): households make basics until workshops undercut them
- [ ] **Location by weight** (Agreed): weight-losing work sits at the source, weight-gaining work near buyers
- [ ] **Quality tiers** (Proposed): common and fine, traded as separate goods; quality multiplies down the chain
- [ ] **Skill clusters** (Proposed): neighbouring specialists pool experience; techs spread, skill doesn't
- [ ] **Strategic premium** (Proposed): foreign supply of strategic goods costs extra, so realms make their own
- [ ] **The money loop** (Proposed): food is money; the lord's granary seeds workshops, every ration spent is someone's income
- [ ] **Cash crops** (Decided 2026-11-26): field land follows the margin like a workshop, above a safety floor; see [food](../realms/food.md#cash-crops-land-follows-the-margin-above-a-safety-floor)
- [ ] **Mood from goods** (Proposed): needs met times variety feeds the meters; special effects per good from `goods.tsv`
- [ ] **Luxuries** (Proposed): elite demand that feeds the carrot, prestige and coin drain

## Needs and demand

People want **finished goods**: pottery, cloth, tools, ale, not clay, wool or copper. They want them for a **need**
(drink, clothing, tools, protection, display…), and several goods can fill the same need: a wooden shield or a bronze
helmet, ale or wine. Each group has a **budget** and buys the best value first. Every rule here is per good, need and
group, read from the data; no good is special-cased.

### Groups

Nobody is simulated one by one. Each barony holds **three groups**, each shopping as one average household
(heads × per-head income). They follow the splits [population](../realms/population.md) and the
[meters](../realms/stability/meters.md) already make: land people and jobs people, the people and the lords.

| Group | Who | Heads from | Income from | Needs |
|---|---|---|---|---|
| Land | Farmers, herders | Population's land share | Their yield's worth, minus rent and tax | Food, salt, clothing, tools, vessels, drink |
| Jobs | Miners, craftsmen, traders, court and town folk | Population's jobs share (`jobs_cap`) | Wages from the places' sources, minus tax | The same |
| Lords | Lords, their households and office holders | Elite numbers | Rent, their share of tax, posts | The same, plus display (luxuries, fine tiers) |
| Army | Men under arms (per realm, not per barony) | Army size | The treasury's war spending | Arms, protection, horses, rations |

```
income[land]  = worth of the land's yield × (1 − RENT − tax)
income[jobs]  = Σ wages paid by the barony's workshops, mines, trade and court × (1 − tax)
income[lords] = worth of the land's yield × RENT + their share of tax and posts
```

- So the cost is baronies × 3 × goods per tick, not per person. Thousands of baronies stay cheap.
- **No spread inside a group.** A rich and a poor farmer in one barony average out. Inequality shows between groups
  (lords against people) and between places (a rich mining town against a poor upland), which is where the meters
  read it.
- The jobs group is what makes towns buyers: a mine or a port puts coin in hands that don't farm, so they buy food
  and cloth from outside.

### Shopping

Each tick, per barony and group:

```
budget   = income[group] + savings
offers   = every good known at b's hub, at its local price p[b,g]
           (landed cost of the cheapest supply; household price for household goods; fine tier as its own offer)
value(g) = benefit_g × (1 − met[need_g] / want[group, need_g])     // a need already met is worth less
repeat in small steps: buy the offer with the highest value(g) / p[b,g]
        until the budget is spent or nothing has value left
savings  = min(leftover, SAVE_CAP × budget)                       // leftover rolls over
D[b,g]   = what was bought
```

- **Best value first.** The cheap good that fills a need well goes first, then the next-best ratio. Basics fill up,
  their value drops, and the money moves on to dearer and better goods, ending in luxuries.
- **Luxuries come from the leftover.** Display has a large `want`, so it soaks up whatever is left. Savings carry over,
  so a dear good gets bought once enough builds up. That is why luxury demand rises faster than income without a
  separate rule.
- **Prices bite.** When an input gets dear (say tin), its goods slip down the list. The bronze helmet loses to the leather cap, and the
  coin goes to ale and wine instead. Poor baronies go short on the dear goods first and on basics last.
- **Unmet demand** (for workshops and trade's pull): run the same shopping with a missing or short good offered at its
  ceiling price. What the shoppers would have bought, minus what arrives, is the unmet demand.
- **Inputs:** heads and income per group, army spending, tax, rent, local prices, `need`, `benefit`, `want`.
- **Outputs:** demand per barony and good, savings, met share per need (feeds [mood](#mood-from-goods)).

## Derived demand

A workshop that sells cloth wants wool, dye and alum. Its planned output becomes demand for its inputs at the same
barony, so demand for finished goods pulls on raw goods and creates the intent to get them: locally, by trade, or (in
war's opportunity score) by taking the land that has them.

```
D_input[b,i] += Σ_recipes capacity[b,r] × kg_in[r,i]
```

## Workshop capacity

Each recipe has a capacity per barony (units per tick). It grows when the work pays and shrinks when it doesn't.

```
sell     = min(landed cost of the cheapest other supply at its hub, ceiling_g)   // what it can charge here
margin   = sell − Σ landed_in × kg_in − wage
unmet    = demand its hub could still sell to (shopping, above)
if margin > 0: capacity += r × capacity × (margin / sell) × min(1, unmet / capacity)   // grows into unmet demand
else:          capacity += r × capacity × margin / sell                                // losing money: shrinks
capacity −= SHRINK × unsold stock                                                       // gluts close workshops
capacity ≤ workers it can draw (population's jobs_cap and attraction) × output per worker
capacity < seed → 0                       // gone; restarting needs a new seed from the granary
```

- **Selling at the local price** lets a bronze smith far from the tin work, as long as no cheaper bronze reaches its
  hub. Fixed `base_out` would have killed it once the tin's haul ate the markup.
- **Collapse needs no timer.** When an input's source closes or a route is cut, the input gets dear, the margin goes
  negative and the workshop shrinks a little each year. One bad year only dents it; years of losses take it below its
  seed, and then it's gone and its skill fades as idle. A whole industry can go this way, and comes back only with new supply and new learning.

- A new workshop starts at a small seed capacity where the recipe is unlocked and the inputs are on hand (local or
  imported). Existing **trade hubs**, where several resources meet, are where most seeds take.
- **Inputs:** fixed prices, landed cost of inputs, unmet demand, wage, workers, recipe unlocked, skill.
- **Outputs:** goods, jobs (into `jobs_cap`), input demand, and Craft experience for the tech tree.
- **Skill** per recipe and barony grows with years worked and fades when idle; it raises output per worker and quality.

## The money loop

The money is **food**. Every price, wage and budget is counted in **rations** (a person's daily grain), and the first
wealth is a full granary. Coins come later as a tech; they change how wealth keeps, not what it's counted in.

**The granary is the barony's purse.** `G[b]` is the barony's **store** from [food](../realms/food.md#stores), in
rations, held by its lord: one stock, not a second one. Food's rules for it (rot by climate, the brakes, raids) apply.

```
G[b] += rent from the land group + workshop profit + hub margin (if b holds the hub) − tax to the realm
G[b] −= rot                   // food's rot by climate; storage techs and coinage slow it
```

**A granary has a ceiling.** It holds a number of years of the barony's food need:

```
cap[b]  = need[b] × (storage + GRANARY_YEARS × granaries[b])   // need: rations eaten per year at b
storage = the tech stat (pits and jars a little, granaries and palace stores more)
over    = max(0, G[b] − cap[b])     // checked once a year, after the harvest
```

- **The overflow is spent that year.** It goes into the lords' shopping first (luxuries, buildings); what's still left
  is a **feast**: eaten, and a short boost to the people's meter (treasury's
  [festival](../realms/treasury.md#buying-mood)). Before storage techs a lord can't hoard, only feast.
- **Building a granary** is a seed like any other: when `G[b]` is at its cap and no workshop is worth seeding, the lord
  pays `GRANARY_COST × need[b]` from `G[b]` and `granaries[b] += 1`. Raids and sacks can burn one
  (`granaries[b] −= 1`).
- The realm's treasury is the ruler's own granary under the same rule ([treasury](../realms/treasury.md#the-unit-grain-before-coin)).

**How it starts.** At first everyone farms, the land group eats its own yield, and rent fills the granary. The lord
spends the granary to start work:

```
seed a workshop of recipe r at b if: r unlocked, inputs on hand,
    G[b] − RESERVE × cap[b] ≥ SEED_COST × seed capacity × base_out   // never spend the famine buffer
    G[b] −= that cost                  // the lord pays it up front
    best expected margin first, one new seed per barony per year
until sales come in, the granary pays its wages
```

**Every ration spent is someone's income.** A sale splits like this:

| Part of the price | Goes to |
|---|---|
| Inputs | The sellers of the inputs (their own sale, split the same way) |
| Wages | The jobs group where it was made |
| Profit (the rest) | The owner's granary (the lord who seeded it) |
| Haul | The jobs group of the hub that carried it (carters, boatmen) |
| Hub margin | The granary of the barony holding the hub |

- Rations enter only by harvest and leave only by eating and rot. So the check is
  `Σ stocks' change = harvest − eaten − rotted`, and nothing drifts.
- **Payments are booked, not hauled.** A far buyer's grain doesn't travel with the goods. Moving payments is the
  exchange techs' job: coinage, markets and credit raise `trade_volume` (see [trade](trade.md#one-currency)).
- **A hub pays for itself** once its margin covers its carters. Before that, its lord feeds them from the granary, as
  with a new workshop.

**One wage per barony.** Wages are paid in grain, and the same number is population's draw for migrants (wage minus
the cost of living):

```
wage[b] = max(SUBSIST, WAGE_SHARE × (revenue − inputs) per worker, averaged over b's jobs)
```

`WAGE_SHARE` depends on who holds the source: a lord's or the crown's pays the base share, a free mine by charter a
high one ([population](../realms/population.md#who-keeps-the-riches-holding-sets-the-wage-share-decided-2026-11-26)).

**Food and shopping.** The land group eats its own yield first and sells only the surplus. The jobs group and the
lords buy their food through shopping, out of grain wages and the granary. Famine stays in
[food](../realms/food.md) (need against yield); a town's hunger is then a trade question: does grain reach it?

**A bad year** runs through rules that already exist, so it needs no extra regulator:

| Step | What happens | Rule |
|---|---|---|
| Harvest fails | Farmers eat first, so rent and the granary's income fall | Above |
| The buffer | The granary and the realm's reserve cover part of the gap | [food](../realms/food.md#stores), [treasury](../realms/treasury.md#the-reserve-buffer-and-target) |
| Spending turns to food | Food's value is high while unmet, so budgets go to grain; crafts and luxuries go unbought | Shopping |
| Workshops shrink | Their margin goes negative; the shrink is proportional, so one bad year dents them and several close them | Workshop capacity |
| Towns starve first | They buy everything they eat; cut roads and hoarding make it worse | [food](../realms/food.md#getting-food-to-people) (Sen) |
| Recovery | Fewer mouths per field, so yield per head rises again; skill fades slowly, so workshops restart | Population, skill |

So a single bad year dents crafts and moods. Several in a row, or a bad year on top of war and a drained
granary, can collapse an industry or a realm. That's intended.

## Household baseline

Before and beside workshops, households make their own basics at **low quality and high labour cost**. This supplies
every barony at a floor, so no one goes without cloth just because there's no weaver nearby.

**Rule:** a recipe is household-makeable if it needs no smelting, no special fuel or kiln, no mill, and no guarded
skill. It's marked `household = y` in `recipes.tsv`.

| Household (`y`) | Workshop only (`n`) |
|---|---|
| Homespun cloth (wool, flax) | Metals and metal tools (copper, bronze, iron) |
| Open-fired pottery | Kiln pottery, glazes, porcelain |
| Ale, beer, mead, cider | Spirits, wine for trade |
| Cheese, butter | Salt itself (from its sources) |
| Stone, wood and bone tools | Glass, paper, coins, ships |
| Basic leather | Silk, dyes, any fine tier |
| Salted food (with bought salt) | |

- Metal tools are a workshop good that **replaces** stone tools: same need, better good. Where they arrive, households
  stop making stone tools.
- A household recipe needs its raw input on hand (wool, clay, grain, milk, hides). A barony without sheep can't spin
  wool, so it buys cloth or goes short.
- The same column sets the trade ceiling: household goods cap at `HOUSEHOLD_MULT`, everything else at `CEIL_MULT`
  (see [trade](trade.md)).

```
household price = base_g × HOUSEHOLD_MULT      (above workshop price, so a workshop that reaches here undercuts it)
household quality = low (never fine)
```

Workshops win a barony once their delivered price drops below the household price. That's how towns pull crafts
out of the villages.

## Location by weight

A recipe's `kg_in` (kg of inputs per kg of output) in `recipes.tsv` decides where it settles, with no extra rule:
haul cost is paid per kg, so the side that saves the most kg wins.

| Kind | Example | Settles |
|---|---|---|
| Weight-losing (`kg_in` > 1) | Ore → copper, wood → charcoal, grapes → wine | At the source |
| Weight-gaining or perishable | Ale, bread, bricks | Near the buyers |
| Light and valuable | Silk, fine blades | Where the skill is |

A higher value per kg also makes the output cheaper to haul per unit of value, so refining at the source lets goods
travel further.

## Quality tiers

Each good has a **common** and a **fine** tier, traded as separate goods. Home production and imports then serve
different buyers instead of competing.

| | Common | Fine |
|---|---|---|
| Bought by | Everyone and the army | The elite and the army's best troops |
| Made from | Any source, any skill, households too | `q ≥ FINE_Q` |
| Price | `base_g` | `base_g × FINE_MULT` (~3–5) |
| Value per kg | As listed | Higher, so it travels further |
| Counts as | A need | A luxury (below) |

Quality carries down the chain (ore → copper → tools, wool → yarn → cloth), multiplied at each stage:

```
q_out[b,r] = q_in × skill[b,r]
q_in       = kg-weighted mean of the inputs' quality
             (raw good: its source roll; made here: that stage's q_out; bought: the tier's quality)
fine if q_out ≥ FINE_Q (households never)
```

- A realm makes its own common cloth and still imports fine cloth; famous wares emerge where good material meets long
  skill at every stage.
- Great weavers with poor wool must **import fine wool** to make fine cloth. Long chains lose a little at every weak
  stage, so top goods come from realms strong at every stage, or that buy the weak stages in.
- **Fine arms and horses raise troop quality** in battle's `men × quality`.
- **Outputs:** two supplies and prices per good, a fine share per barony.

## Skill clusters and catch-up

Skill (see [tech](../tech/README.md)) learns from the whole **cluster**: neighbouring baronies of the same realm
running the same recipe pool their experience. Three copper baronies in one county each learn faster than a lone mine.

```
X[b,r]       = Σ output of r in b's realm within CLUSTER_DAYS travel, summed over the years
skill target = S_MAX × (1 − e^(−X / X0))
skill[b,r]   moves toward the target each year (rises fast, fades slowly)
```

- A realm holding mine, smelter and smith at high skill makes fine goods others can't, and pays no border friction
  between the stages.
- **Techs spread, skill doesn't.** A laggard picks up known techs cheaply (contact share, Wright's law) but has to earn
  skill again or bring it in (migration, conquest, captured craftsmen). So it soon makes *what* the leader makes, while
  the leader keeps making it *better*: the lead lives on in the fine tier, troop quality and luxury income.
- The curve flattens: a 300-year head start beats a 100-year one, but not threefold.

### Skill moves with people

Whenever workers of a recipe leave a barony (migration, a raid carrying people off, a conquest moving craftsmen), they
take a share of its experience with them.

```
on moving n workers of recipe r from a to b:
    moved     = n / workers[a,r]
    X[b,r]   += moved × X[a,r] × SKILL_KEEP      // SKILL_KEEP < 1: some know-how is tied to the place
    X[a,r]   −= moved × X[a,r]
```

- Stolen wares are a one-time loss; stolen skill is a loss for generations, because the victim must earn it again.
- So a workshop cluster is worth defending for its people, not just its stock (see [raids](../war/raids.md),
  [peace terms](../war/peace.md), [fortifications](../realms/fortifications.md)).
- Captives here only carry skill. What they are worth as labour, and their status, is the [slavery module](../slavery/README.md).

## Strategic premium

On border links, goods marked `strategic = y` (salt, tin, iron, horses) cost extra the less the two realms trust each
other. Inside a realm it is 0.

```
c_border += σ × base_g × (1 − trust)        trust = relation scaled to 0..1, σ ≈ 0.3
dependency[realm,g] = imports ÷ use
```

- Realms then grow their own capacity for strategic goods first, because it pays.
- **Outputs:** the dependency share feeds war's opportunity score (a realm short of tin eyes the tin).

## Mood from goods

What people buy decides how well off they feel. Two things count: **how fully their needs are met**, and **how many
different goods they have**. A few goods also carry a **special effect** of their own, read from a table. All of it is
per barony and group, after shopping; no good is special-cased in code.

```
m[n]       = min(1, met[n] / want[group, n])               // met share per need, from shopping
comfort    = Σ_n weight_n × m[n]                            // weight per need, from needs.tsv
distinct   = number of goods bought above VARIETY_MIN of their need's want
variety    = 1 + VARIETY × ln(distinct)                     // each new good adds less than the last
prosperity = comfort × variety                              // the level the meter reads
```

- **It feeds the meters as actual minus expected** ([meters](../realms/stability/meters.md#expectations-mood-is-actual-minus-expected)):
  land and jobs groups into the people's meter (weighted by heads), the lords group into the lords' meter. So a
  golden age of plenty raises the bar, and losing a good hurts more than never having had it.
- **Variety lets goods stand in for each other.** Several goods can fill one need, so losing one (tin cut off, no
  more bronze) is partly covered by the others, and `distinct` drops by one instead of a need going empty. A
  diversified economy is steadier, and that's the reward for it.
- **The army group** has no meter. What it buys works through [edges](../war/edges.md) (arms, horses) and its effects
  below.

### Special effects per good

Some goods do something beyond filling a need: wine for feasts, incense for faith, salt for health. These come from
an `effects` column in `goods.tsv`: a short list like `lords +2; collapse_resist +5%`. A target is either one of the two
[meters](../realms/stability/meters.md) (`people`, `lords`: a plain modifier) or a stat from the
[tech list](../tech/README.md#stats-a-tech-can-modify), so effects use only what already exists. Most goods leave it
empty:

```
have_g    = min(1, bought_g / (want[group, need_g] × share_g))    // share_g: its fair share of its need (1 / goods filling it)
effect   += size_{g,stat} × have_g × variety                       // per barony, group and stat
```

- **Variety boosts the special effects too**, so the more different goods a place has, the more each one's bonus is
  worth. A place rich in many goods gets more out of each.
- The effects are flat modifiers on their stat while the good is had, not a mood level, so they don't fade with
  expectations; they stop when the good stops.
- Example rows (data, not code): wine → `lords +`; salt → `collapse_resist +` (food keeps through a bad year).
  Horses and arms need no row: [edges](../war/edges.md) already handle them.

**Inputs:** met per need, bought per good, `weight`, `effects`. **Outputs:** prosperity per barony and group
(into the meters), stat modifiers per barony.

## Luxuries

Luxuries (fine tiers and goods marked luxury in `goods.tsv`) fill the display need, bought from what's left after the
basics (see shopping above), so their demand rises faster than income.

- What the ruler holds and gives out counts toward the **carrot** (fills the gifts line in [treasury](../realms/treasury.md)).
- Through the lords' prosperity they add to **prestige** (`lux_c` in [culture](../cultures/README.md)'s pull).
- Buying from afar **drains coin** outward.
- They're light and valuable, so they make the long routes and carry most contact (tech, faith, disease).

## Data

| File | Column | Meaning |
|---|---|---|
| `goods.tsv` | `need` | The need it fills (drink, clothing, tools, protection, display…) |
| `goods.tsv` | `benefit` | How well one unit fills that need |
| `needs.tsv` | `want` | Units per head per group and need |
| `needs.tsv` | `weight` | How much a fully met need counts for prosperity |
| `goods.tsv` | `effects` | Special effects while had: `target ±size` pairs, a meter or a tech stat; usually empty |
| `goods.tsv` | `luxury` | y/n |
| `goods.tsv` | `fine` | y/n: has a fine tier |
| `recipes.tsv` | `kg_in` | Kg of inputs per kg of output |
| `recipes.tsv` | `workers` | Workers per unit of capacity |
| `recipes.tsv` | `household` | y/n: households can make it (rule above) |

## Still open

- [ ] `RENT`, `RESERVE` (share of the cap kept back, ~0.5), `GRANARY_YEARS` (~1), `GRANARY_COST`, `storage` per tech, `SEED_COST`, `SUBSIST`, `WAGE_SHARE`, `SAVE_CAP`, `VARIETY`, `VARIETY_MIN`, `weight` per need, `benefit` per good, `want` per need, `ε` per good class (market prices submodule), `r`, `SHRINK`, seed capacity, `HOUSEHOLD_MULT`, `FINE_Q`, `FINE_MULT`, `σ`, `CLUSTER_DAYS` (~5), `X0`, `S_MAX` (~1.2), `SKILL_KEEP` (calibration pass)
- [ ] Skill rise and fade rates
- [ ] How much of the carrot a unit of luxury is worth

## Follow-up edits elsewhere

- [x] [treaties](../diplomacy/treaties.md): no more "one pool inside a realm"; market access removes border friction
- [x] [trade](trade.md): rewritten as hubs and hub-to-hub flow
- [ ] [treasury](../realms/treasury.md): gifts via luxuries
- [ ] `goods.tsv`, `recipes.tsv`, `needs.tsv`: add the columns above
