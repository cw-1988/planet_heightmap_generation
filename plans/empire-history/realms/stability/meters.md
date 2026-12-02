# Stability: the two mood meters

Part of [stability](README.md). The people and the lords, expectations, what moves each,
bands, blame and banners.

## The core: two mood meters

### Two classes: the people and the lords

One mood per barony isn't enough: a peasant revolt and a lords' revolt are different things, and they matter most when
they meet. So each barony carries two meters, each from −100 (revolt) to +100 (golden):

- **The people's**, towards their lord and the crown: moved by food, health, taxes, war, faith and culture.
- **The lord's**, towards his liege: moved by his share of power and spoils, succession, distance, his rivals and how
  his own people feel.

The drama is where the two disagree: content lords over a starving people (a jacquerie the lords crush), or angry lords
over a people who hate the crown (a lords' revolt with the people behind it).

### Expectations: mood is actual minus expected

Core, with no switch (decided 2026-11-26, [modules](../../modules.md#module-or-feature-the-test)): it is the shape of
the meters, not a term on them.

People judge their lot against what they're used to, not against an absolute (**relative deprivation**: Ted Gurr, *Why
Men Rebel*, 1970; James Davies' **J-curve**, 1962: revolts come when a long rise is followed by a sudden fall; and
Tocqueville's paradox, that the old regime fell as things were getting better). So every input that has a level (food,
taxes, wages, peace, spoils) works the same way:

```
mood_i     = weight_i × (actual_i − expected_i)
expected_i → actual_i   with a half-life of about a generation (~25–30 years)
```

- **Long misery becomes normal.** A poor land that has always been poor sits near calm, not in revolt.
- **A golden age raises the bar.** Good years lift expectations, so a later fall hurts more than the same level would
  have hurt before.
- **Sudden change hurts; old burdens don't.** A new tax is felt; a tax a grandfather paid isn't (this replaces the
  "customary rate").
- **Clawing back gains** is the sharpest cut: after the Black Death wages rose, lords tried to push them back (the
  Statute of Labourers, 1351), and the English rising of 1381 followed.
- **Losses count double.** Below expected weighs about twice as much as the same distance above (**loss aversion**:
  Kahneman and Tversky, 1979, a factor of roughly 2): `mood_i = w_i × gap` when `gap > 0`, `2 × w_i × gap` when below.
  A pack weight, so it can be tuned or set to 1.
- **Conquered baronies keep their old expectations** (feature `stability.carried_expectations`, on in every preset).
  A barony taken by another realm judges its new masters by what it had under the old ones (its taxes, its peace, its
  faith's place), not by the conqueror's norms; the gap fades with the usual half-life. **Off:** a conquered barony
  takes on the conqueror's expected levels at once, so conquest is felt only through what actually changes.
- **The half-life outlasts a crisis.** Expectations must sink more slowly than a crisis lasts, or misery becomes normal before the next wave of a [disintegrative phase](README.md#calibration-earth-as-a-benchmark)
  can come, and the J-curve rebounds too fast.

Events without a level (a defeat, a plague, a festival) are plain modifiers that fade.

### The meter

```
S = baseline + Σ modifiers        (signed points, each fading with its own half-life)
H = 100 · tanh(S / 100)           (a soft clamp to −100…+100)
```

The soft clamp keeps stacking honest: the tenth grievance moves a meter already deep in unrest less than the first one
moved a calm one, and a meter can't sit pinned at the edge.

Cost: a few dozen floats per barony (each modifier's level, each expectation), in typed arrays. Trivial next to the
per-barony work that runs anyway.

### What moves the people

| Up | Down |
|---|---|
| Food above what they expect (`r` above its expected level) | Famine: a harvest below expectation (see [famine](factors.md#famine)) |
| Health: no outbreak, a low endemic load | Plague or endemic disease (see [disease](factors.md#disease)) |
| Peace | Levies, losses, raids (see [war](factors.md#war)) |
| Taxes below what they expect | Taxes and tithes above it; tax farming (see [taxes](factors.md#taxes-and-tithes)) |
| [Prosperity](../../economy/production.md#mood-from-goods): needs met and variety of goods above expected | Prosperity below expected; corruption |
| Safety above what they expect | [Lawlessness](order.md#the-watch-and-lawlessness) above it |
| Shared faith and culture with the ruler | Mismatch, exclusive faiths most of all (see [mismatch](factors.md#mismatch)) |
| A *Just* holder | A *Cruel* holder |
| A recent victory | A defeat |
| Labour scarcity after a die-off (land is plenty, wages rise) | Lords clawing those gains back |
| Festivals, monuments, holy sites held | A holy site lost |
| The dynasty's age, crowning by the clergy (tradition) | A usurper; a ruler of another faith |
| Order: [presence](order.md#military-presence-would-they-win) and the [watch](order.md#the-watch-and-lawlessness) in balance with relief ([stick and carrot](order.md#stick-and-carrot)) | A distant capital; stick without carrot (resentment) |
| Peace: few men away at war | Many men away at war (the share at war has its own expected level) |
| Safe borders: threat below what they expect | A strong foreign realm next door (threat above expected) |

### What moves the lords

| Up | Down |
|---|---|
| Spoils: land and posts per lord, plunder | Elite overproduction; a stalled realm with nothing to hand out |
| [Prosperity](../../economy/production.md#mood-from-goods): luxuries and variety above expected | Prosperity below expected |
| High [conviction](factors.md#conviction-ibn-khalduns-cycle): spoils matter less | Low conviction: everything is transactional |
| A *Lavish* liege | A *Thrifty* or centralising liege; taxes on lords |
| His liege nearby, and less so the capital | Distance to his liege, and a little to the capital (see [distance](factors.md#distance)) |
| A strong, adult heir | A weak, *Inept* or child heir; a regency |
| An outside threat of another faith or culture (*metus hostilis*, Sallust) | — (it wears off in a generation) |
| Shared faith and culture with the liege | Mismatch; a drifted faith he could adopt |
| His people content | His people unhappy with the crown (an easy following) |

### Bands: what each level makes likely

No hard thresholds. Each band gives a **yearly chance** of its events, and the chance grows with how deep into the band
the meter sits, so a meter at −52 rarely riots and one at −78 often does.

| Band | People | Lords |
|---|---|---|
| +60…+100 Golden | Festivals, growth, people moving in, scholarship and skill up (see [learning by doing](../../tech/README.md)), culture and faith spreading outward | Eager levies, gifts to the crown, founding temples and towns |
| +20…+60 Content | More of the tax collected, willing levies | Loyal service |
| −20…+20 Calm | — | — |
| −50…−20 Restless | Crime and banditry (trade and roads suffer), tax evasion, people leaving, folk sects (faiths drift faster) | Withheld levies and taxes |
| −80…−50 Unrest | Riots, sabotage, prophets more likely | Talking to rivals, adopting a drifted faith, defecting |
| −100…−80 Revolt | An uprising | A lords' revolt or secession |

**Events feed back** as modifiers of their own:

- A **festival** gives a short boost (a few years).
- **Banditry** raises [lawlessness](order.md#the-watch-and-lawlessness), which lowers prosperity and trade, which lowers the
  meter again: a spiral unless order is restored.
- **People leaving** lowers need and lets the land recover; they arrive somewhere else, raising need there (and adding
  loose men to its lawlessness).
- A revolt that is **crushed, bought off or won** leaves its own modifiers (see [revolt
  outcomes](order.md#revolt-outcomes-crushed-bought-off-or-won)).

### Blame: at whom the anger points

Each negative modifier carries a target: **the lord**, **the crown** or **no one**.

- Taxes and levies point at whoever raised them; a *Cruel* lord at the lord; a distant capital and a foreign faith at
  the crown.
- Plague, bad harvests and volcanic winters point at **no one** until a **prophet** gives them a target (the ruler's
  sins, a minority, the clergy). That's why prophets follow disasters.
- **Anger at the crown** plus an *Ambitious* lord gives a lords' revolt with popular backing. **Anger at the lord**
  gives a jacquerie, which the crown may even welcome.

### Banners: can they organise?

A deep meter alone makes riots, not revolts. A revolt needs a banner to gather under:

| Banner | Who raises it | Strength |
|---|---|---|
| Claimant | Succession | The claimant's closeness to the line × lords behind him |
| Local lord | A lord in unrest or revolt | His baronies' people × how deep their meter sits against the crown |
| Culture | Any | Culture distance from the ruler |
| Faith | Any | Faith distance; a drifted version a lord has adopted counts double |
| Prophet | Rare event after famine, plague or a volcanic winter | High, short-lived; more likely where faiths drift freely |
| The lords out of favour | [Elite numbers](factors.md#corruption-and-elite-overproduction): lords without land or a post, once spoils per lord fall below expectation (feature `stability.elite_numbers`) | Lords left out × how low the lords' meter sits |

Revolt size = `depth × Σ banners on the same line`, where depth is how far the meter sits below the revolt band's edge.
Revolts spread to neighbouring baronies that share a banner.

**Factions are this last banner (decided 2026-11-26).** No module and no named houses: one number per realm, the lords
left out, which elite numbers already counts. It does what a faction does:

- [ ] **Competes for posts:** it grows whenever posts run short, and shrinks with conquest (new land to hand out),
  Civil service exams (more posts) or a purge.
- [ ] **Backs claimants:** at a succession it joins the claimant who isn't the crown's heir, adding to the lords behind
  him.
- [ ] **Splits in civil wars:** a revolt under it is a fight among the elite, ended like any other (crushed, bought off
  with land or posts, or won). A win makes the left-out lords the new court, and the count starts again.
- [ ] Theory: Turchin's elite overproduction and intra-elite competition (debated, like his secular cycles). Earth:
  Rome's *optimates* and *populares*, the Wars of the Roses' Lancastrian and Yorkist followings, the Fronde, Song China's
  reformers and conservatives over Wang Anshi's New Policies.

Not chosen: a factions module with named houses and stances (state of its own, close to actors, for the same history).
**Off** (`stability.elite_numbers` off): no such banner; rival factions don't form.
