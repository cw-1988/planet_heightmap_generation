# Treasury: how realms pay, borrow and go broke

Part of the [empire history design](../README.md). Status: **first ideas, 2026-11-25.** The treasury is the realm's
buffer between good years and bad, and where most collapses turn into a spiral. It feeds the mood meters in
[stability](stability/README.md) and is shaped by the [tech tree](../tech/README.md). Every number here is a placeholder for
the pack; the shapes are the proposal.

> **Module:** treasury. **Uses if present:** tech (fiscal tools), trade (tolls), conviction. **When absent:** taxes are
> a fixed term on the meters; no debt, no bankruptcy. Holds the **corruption** feature (`treasury.corruption`, **Off:**
> `k = 0`). See
> [modules](../modules.md).

## Where it stands

| Piece | Status | Missing |
|---|---|---|
| State and yearly books | **Built 2026-12-02, a first form** (`modules/treasury.js`): reserve, debt, corruption, the tax raise; income by reach, evasion and withhold; court, war costs, interest | Numbers; structures' shares, tolls, plunder |
| Income by structure | Proposed | — |
| Spending | Proposed | The army and [military presence](stability/order.md#military-presence-would-they-win) (wages, mercenaries), the paid watch |
| Responses to a shortfall | Raising taxes **built 2026-12-02** (borrowing first, with credit techs); the others proposed, as weighted rolls | Sizes |
| Techs | Mapped (below, and in the era tables) | The tech pass after stability |
| The treasury as a granary | Proposed: the ruler's granary, with a ceiling | Coin as its own module later |
| Lords' purses | Stored: each lord's granary `G[b]` | — |
| Prices | No price model: debasement is a delayed mood and trade hit | — |

## The unit: grain before coin

The treasury counts in **food-equivalents**, so it works long before coins exist. Each era unlocks more ways to handle
it, through techs:

| Era | Treasury | What it allows |
|---|---|---|
| Neolithic | The chief's stores and gifts: redistribution | A buffer against one bad year; feasts |
| Bronze Age | The palace economy: storehouses and scribes (Linear B, Ur III) | Rations for workers and soldiers; high gathering near the palace, little beyond |
| Iron Age | Coinage (Lydia, ~600 BCE) | Taxes in coin, paid armies, debasement, plunder that keeps |
| Castle era | Bankers and loans | Debt, selling offices, tax farming at scale |

**The treasury is a granary.** Until the coin module exists, `R` is the ruler's own barony granary: `R ≡ G[capital]`
from [production's money loop](../economy/production.md#the-money-loop), in rations. Taxes, tribute and plunder are
booked into it; wages, court and relief are paid out of it. So it rots, has a ceiling
(`cap = need × (storage + GRANARY_YEARS × granaries)`), and spends its overflow as feasts, by the same rules as every
lord's granary. A crown that wants a big reserve builds granaries at the capital (palace stores). Coin, which keeps
without rotting and without a granary, is parked as its own module; until then coinage only raises `trade_volume`
and slows rot.

## State

| Per realm | Meaning |
|---|---|
| `R` reserve | The crown's granary, `G[capital]`, in rations |
| `D` debt, `C` credit (0–1) | What's owed; how easily it can borrow |
| `t` tax rate | Share of yield taken |
| `k` corruption | Share lost on the way up |
| `P` coin purity (1 = full) | Lowered by debasement |
| `lords` | How many lords there are (spoils per lord, elite overproduction) |
| `prices` | A pending pool from debasement (below) |

Per barony nothing new: yield `Y`, the two meters `H` (people) and `L` (lord), travel time to the capital.

**Timing.** The books close once a year (after the harvest); war costs and pay are charged in the months they fall
([time](../engine/time.md#time-a-month-per-tick-played-at-any-speed)). Rates per year, as everywhere ([stability's
rules](stability/README.md#rules-for-every-factor)).

## Money in

```
gather_b  = reach_b × evasion(H_b) × (1 − k) × gather       // gather: the tech stat
reach_b   = exp(−travel_b / admin_reach)
evasion   = clamp(1 + H/200, 0.5, 1.2)     // Restless pays less, Content a little more
withhold  = clamp(1 + L/100, 0, 1)         // lords in unrest send less up

crown_b   = t × Y_b × gather_b × share_struct × withhold(L_b)
```

**Gathering depends on structure** (see [structures](../cultures/structures.md)):

| Structure | The crown gets (`share_struct`) | The people pay | The leak |
|---|---|---|---|
| Appointed officials | Most of it (~0.9) | The rate, plus a skim | Corruption, growing as conviction fades |
| Feudal (land for service) | Its own lands and feudal dues (~0.2) | The lord's rate | Lords keep most of it: strong lords, a poor crown |
| Tax farming | A fixed bid up front, ~`0.8 × t × Y` | `t × (1 + squeeze)`, squeeze ~0.3–0.5 | The people's meter, not the crown's purse |
| Tribute hegemony | A fixed tribute | Their own ruler's rate | Tributaries stop paying in unrest |

- **Tolls** = the realm's toll on each hop it holds × the flow through it, the toll capped by what the way around would
  cost ([tolls](../economy/trade.md#tolls-capped-by-the-way-around-core), decided 2026-11-26). A trade boom is just more
  flow; over-tolling sends it round.
- **Tribute:** each tributary pays a fixed sum; each year it pays with chance `withhold(L)` of its ruler.
- **Plunder:** a war won takes a share of the loser's `R` and the yield of the baronies raided.
- **One-off grabs** are responses (below): confiscation, selling offices.

**Corruption** (feature `treasury.corruption`; **Off:** `k = 0`: all that's owed arrives, no justice is sold) grows towards a ceiling, and faster as **conviction** fades (see
[stability](stability/factors.md#conviction-ibn-khalduns-cycle)):

```
dk/dt = corruption_growth × (officials / people) × (1 − Z/100) × (1 − k)
```

So it grows with the realm's size and the elite's hollowing belief, and a reform, a faith revival or a new dynasty cuts
it back. Corruption is one number on purpose: the feudal leak is already the lords keeping revenue (`share_struct`,
`withhold`), and the lord's own take is his tax rate against custom, blamed on him. It isn't only money: `k` also sells
justice (an injustice modifier on the people's meter) and feeds back into conviction (hollow belief).

**Corrupt for a cause.** Graft is officials serving their purse; zealous officials can serve a cause other than the
crown's instead (see [whose cause](stability/factors.md#whose-cause-zeal-has-a-direction)). It's derived each year from
conviction and the cause shares, not stored:

```
cause_leak = Z/100 × (1 − a)                  // a: the share of zeal for the crown or the rules
lost_b     = crown_b × cause_leak              // crown_b is then reduced by lost_b
clergy     += lost_b × clergy_share / (1 − a)  // tithes and gifts; land grants raise its land share
other faith += lost_b × other_share / (1 − a)  // shields its own; feeds its banner
```

So zeal for the clergy makes the clergy rich, a rich clergy goes hollow, and a hollow clergy breeds reformers (see
[religion](../religion/README.md#schisms-two-roads)): the conviction cycle runs inside the clergy too.

**Rule-bound officials brake the crown.** With `rule_bound` from law codes and exams, the arbitrary responses below
(debase, default, confiscate, sell offices) are weighted `× (1 − rule_bound)`.

## Money out

```
army     = paid × wage + mercs × 1.5·wage          // levies cost no coin: they cut yield instead
court    = c0 × √(realm people) × trait             // Lavish 1.5, Thrifty 0.7
admin    = o × Σ_b travel_b + upkeep(forts, walls)  // officials, forts, frontier walls
gifts    = G                                        // the lords' spoils: (G + land) / lords vs expected
interest = D × i0 / max(C, 0.05)
```

Also: buildings and monuments, festivals, buying off revolts (see [buying mood](#buying-mood)).

### The army's pay (decided 2026-11-26)

Almost all of it is wiring between rules that exist; the new pieces are one constant and one link.

- [ ] **A wage in food.** `wage = a worker's keep × WAGE_MULT` (about 1–1.5: food, kit and pay), so it works before
  coins and is dearer where food is dear. Earth: a Hellenistic mercenary's drachma a day, a skilled worker's wage;
  Augustus's legionary, about 225 denarii a year, near a labourer's. Mercenaries cost 1.5 × that.
- [ ] **Garrisons and field armies cost the same wage.** A field army adds campaign supply, already charged as
  [war spending](../war/costs.md#an-empty-purse-feature-wardebt-default-on-needs-the-treasury). Forts are the steady
  cost, campaigns the spike. The paid watch is the [watch](stability/order.md#the-watch-and-lawlessness) line under
  `admin`.
- [ ] **Short pay builds arrears.** What isn't paid is owed to the troops. Desertion rises with the arrears
  (`UNPAID_DESERT`); deserters go to [loose men](../war/casualties.md). Past `MUTINY_MONTHS` of arrears a **mutiny** may
  break out: an ordinary [revolt](stability/order.md#revolt-outcomes-crushed-bought-off-or-won) with the army as its
  faction, ended like any other (crushed, bought off by paying the arrears, or won). Mercenaries plunder or switch
  sides ([army](../war/army.md)). Earth: the Spanish Army of Flanders mutinied about 45 times, 1572–1607; Rome's
  soldier emperors.
- [ ] **Cutting the army** saves the wages; the disbanded go to loose men, and presence falls through
  [its formula](stability/order.md#military-presence-would-they-win). Both the saving and the price come from rules
  already there.
- [ ] **A culture flavour may lean** towards levies or paid troops (a citizen-soldier ideal against a warrior class for
  hire), as the other leans do.
- [ ] Not chosen: a finer cost model (dearer cavalry, lower garrison pay as with the late Roman *limitanei*, veterans'
  pensions), too fine for this setup; land grants to veterans (Roman colonies, the Ottoman *timar*), a way to disband
  without feeding the bandits, kept for later. Also not chosen: the army as a fixed share of revenue with no arrears,
  which loses the chain war → debt → unpaid troops → mutiny or banditry.

**Off** (`war.debt` off): wars cost no coin; standing troops are still paid from the treasury, without arrears.

## Each year

```
B = income − spending
if B ≥ 0:   R += B × (1 − lavish_skim)          // a Lavish holder spends part of every surplus
            R  = min(R, cap); the rest is spent as a feast (production's overflow rule)
else:       take from R; if R is empty and the realm has the debt tool:
              D += shortfall, up to D ≤ C × cap × income
            what's left is unpaid: mercenary arrears, levies unfed
R −= rot                                       // food's rot by climate, slowed by storage
```

**The tax rate is a rule, nudged by traits.** It aims at `t* = (spending + margin × income) / taxable yield`, with the
margin from the holder's traits (*Thrifty* saves, *Lavish* doesn't), and moves towards it over a few years, capped by
structure. The people's meter needs nothing extra: a rise in `t` shows up as a gap against what they expect, so the
[stability core](stability/meters.md#expectations-mood-is-actual-minus-expected) already makes it hurt.

## The death spiral

War → spending beyond income → debt and interest → a tax spike above what people expect → the people's meter falls →
evasion, so less is gathered → more debt. Meanwhile the lords withhold levies, so the crown hires mercenaries, which
costs more still. Nothing scripts it: each link is a formula above.

## Responses to a shortfall

Stress `σ = (deficit + interest) / income`. Each year a response happens with chance `1 − exp(−σ·s)`, drawn by weight:

```
w_j = base_j × feasible_j × trait_j × state_j
```

| Response | Feasible if | State weight | Does | Earth |
|---|---|---|---|---|
| Raise taxes | Always | σ | `t` rises fast; the expectation gap does the rest | Everywhere |
| Debase | Tool `debase`, `P > 0.5` | σ | `P ×= (1 − d)`; income `+ d × yearly income`; fills `prices` | Rome's third-century crisis |
| Default | `D > 0` | `D / income` | `D → 0`; `C ×= 0.2`; a lender hub elsewhere loses trade | Edward III and the Bardi and Peruzzi, 1340s |
| Confiscate | A clergy or minority holds wealth | Their share × (1 − *Pious*) | `R +=` their wealth; their meters crash; their faith's banner rises; blamed on the crown | The Templars 1307; Tang China 845 |
| Sell offices | Tool `sell_offices` | σ | `R +=` price; `lords += n`; `share_struct` drops a little | Late Rome, France |
| Cut the army | Paid soldiers | σ × *Peaceful* | Spending down; the disbanded go to loose men, presence falls ([pay](#the-armys-pay-decided-2026-11-26)) | Disbanded armies after the Thirty Years' War |
| Cut gifts | `G > 0` | σ × *Thrifty* | The lords' meters fall below expectation | — |
| Reform | Rare: base ~0.02, × 3 *Capable*, more with exams | `k` | `k ×= 0.3`; the lords' meters dip (they lose their cut) | Diocletian, Wang Anshi |

**Debasement is delayed.** A cut in purity fills the `prices` pool; it drains into the people's meter with a half-life
of ~3 years (two chained exponentials, still closed form), and trade flow is scaled by `P^α`. Inflation without a price
model. **Paper money** works the same with no floor on `P`.

**Credit** recovers towards the tech ceiling `credit` with a half-life of ~25 years.

**Unpaid mercenaries** build arrears; each year they turn with a chance growing with arrears, as a rebel army where they
stand.

**Ways back up:** peace; a trade boom; a conquest that pays for itself; a **new dynasty**, which repudiates part of the
debt, cuts corruption and pulls expectations partway towards what people actually have.

## The reserve: buffer and target

- **Spoilage and the ceiling:** `R` rots like any store, and holds at most `cap` (above). Before storage techs a realm
  can't hoard, only feast; granaries and palace stores raise both how long and how much it keeps.
- **Famine relief:** when `r < 1`, the realm spends from `R` to cover part of the shortfall, limited by reach. That
  shrinks the [famine](stability/factors.md#famine) shock, and is most of what `collapse_resist` means.
- **A target:** a neighbour's war weight gains `w × R_target / income_attacker`.

## Buying mood

| Spend | When | Effect |
|---|---|---|
| Festival | A roll: likelier when Golden, with a *Lavish* holder, or as bread and circuses when Restless | Short boost to the people's meter (half-life ~3 years) |
| Monument | A roll when `R` is large | Tradition modifier, half-life ~100 years; Building experience |
| Buy off a revolt | A revolt outcome | Cost ∝ revolt size; the meter rises; the tax expectation drops |

## Lords' purses: their granaries

A lord's purse is his granary, `G[b]` summed over his baronies. A feudal lord keeps most of the tax (`1 −
share_struct`), so his granary fills while the crown's doesn't. The purse goes into a revolt's strength, so a rich
province rebels well, and a feudal realm's lords are rich enough to.

## How the tech tree weaves in

Techs never call treasury code: they use the tree's existing `modify` and one new effect type (see the [tech
vocabulary](../tech/README.md#effect-vocabulary)).

**New stats:** `gather` (multiplies gathering), `corruption_growth` (negative is good), `storage` (years a granary
holds, and slower rot), `credit` (the ceiling credit recovers to; zero means no borrowing). `admin_reach` already feeds
`reach_b`, so roads and relay posts raise gathering with no new code.

**New effect:** `unlock_fiscal <tool>`. A line of income or a response is feasible only once its tool is unlocked:

| Tool | Allows | From |
|---|---|---|
| `tribute` | Fixed payments from tributaries | The start |
| `land_tax` | A rate on yield, not only gifts and tribute | Chiefdom (crude), Census and tax (full) |
| `tolls` | Income from trade flow | Weights and measures |
| `coin` | For now only `trade_volume`; later the coin module: a reserve that doesn't rot, coin wages | Coinage |
| `debase` | The debasement response | Coinage |
| `tax_farming` | The tax-farming branch | Census and tax |
| `debt` | Borrowing, default | Banking |
| `sell_offices` | That response | Provinces and governors, Feudal vassalage |
| `paper_money` | Debasement with no metal floor | Paper money |

**The mapping, era by era** (the effects are in the era tables):

| Era | Tech | Treasury effect |
|---|---|---|
| Neolithic | Pottery, Granaries | `storage +`: a reserve can exist at all |
| | Chiefdom | The first realm-level treasury; crude `land_tax` |
| | Counting tokens | `gather +` (small) |
| Bronze Age | Palaces, Palace stores | `storage ++`, a high crown share, but short reach: the palace economy, and why its collapse hits hard |
| | Writing, Knot records, Scribes | `gather +` |
| | Weights and measures | `tolls` |
| | Law code | `corruption_growth −` |
| | Monuments | Monument spending |
| Iron Age | Coinage | `coin`, `debase`; coin travels, so far baronies pay better |
| | Census and tax | Full `land_tax`, `tax_farming`, `gather ++` |
| | Inspectors | `corruption_growth −`, `gather +` (the treasury module's own tech) |
| | Markets, Fairs (castle era) | Tolls grow with the flow they bring |
| | Banking | `debt`, `credit +` |
| | Professional army | Paid soldiers, wages, arrears |
| | Provinces and governors | `sell_offices`; appointed rule |
| | Frontier walls | Upkeep under admin |
| Castle era | Feudal vassalage | Crown share ~0.2, levies instead of wages; it unlocks on **the loss of coin**, so a realm that loses coinage and census in a collapse falls back to feudal rule |
| | Bills of exchange | `credit +`; `gather +` for far provinces (taxes sent without carting coin) |
| | Double-entry bookkeeping | `corruption_growth −` |
| | Civil service exams | `corruption_growth −−`; reform odds up |
| | Paper money | `paper_money`: inflation without a metal floor (Song, then the Yuan) |
| | Funded public debt | `credit ++`: the city republics' pooled, tradeable debt borrows far cheaper than a king (the treasury module's own tech) |
| | Parliaments | Tax rises need consent: `t` moves in smaller steps, blame is shared, the lords' meters up, `credit +` |

**Pressure drives fiscal invention.** Rule experience is earned faster under fiscal stress σ, and Trade experience from
tolls collected. War debts push a realm towards census, banking, bills and bookkeeping: Charles Tilly's "war made the
state, and the state made war" (*Coercion, Capital, and European States*, 1990), as a cause rather than a date.

**Loss closes the loop.** The fragile fiscal techs (Census and tax, Palace stores, Relay posts, Paper money) can be lost
in a collapse; losing them cuts `gather`, so less arrives, so the spiral tightens, and a realm that loses its coin turns
feudal.

## Theories

Charles Tilly on war and the state (1990); Goldstone and Turchin on fiscal crisis as a stage of state breakdown (see
[stability](stability/order.md#structural-demographic-theory)); the palace economies from the Linear B and Ur III archives.
Named as one possible reading.

## Still open

- Whether plain tax revenue gives realms Arbesman's ~200-year lifespans, or the spiral needs tuning
  ([calibration](stability/README.md#calibration-earth-as-a-benchmark)).
- The tech pass after stability is honed: these mappings are a first cut.
