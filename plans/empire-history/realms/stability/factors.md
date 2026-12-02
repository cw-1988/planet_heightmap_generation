# Stability: the factors in detail

Part of [stability](README.md).

## The factors in detail

### Famine

- **Need** = people × food per person; **yield** and what's available from [food](../food.md) (harvest, skill, stores, imports). Ratio `r = yield / need`.
- **Population grows** towards `pop_cap` (logistic) when `r > 1`, so a long peace fills the land and thins the margin:
  Malthus, and the first half of Turchin's cycle.
- **Bad years** come from the climate: the more variable the rain (semi-arid land, the monsoon's edge), the higher the
  yearly chance of a harvest failure. Stored food (granaries, `collapse_resist`) carries a realm through one bad year,
  not three in a row.
- **World events:** volcanic winters from the world's own volcanoes, and slow warm and cold centuries that move the edge
  of farmable land (see [climate shocks](../../world/shocks.md); Earth: 536 CE, the 1300s).
- The people's food modifier = `r` against its expected level; a famine also adds a fading shock (half-life ~10 years),
  blamed on no one until a prophet names a target. People also die, which lowers need and lets the land recover (the
  second half of the cycle).
- **Bread prices:** in towns, a staple price above `RIOT_PRICE × base` (the
  [scarcity premium](../../economy/trade.md#scarcity-premium-prices-rise-in-a-shortage-never-fall-below-base-core))
  lowers the people's meter even before anyone starves: grain riots come with dear bread, not only with famine.

### Disease

From the [disease layer](../../disease/README.md): a fading shock sized by the share who died in the tick's worst outbreak,
half-life ~15 years. A plague also kills lords and heirs (succession) and soldiers, and after a great die-off **land is
plenty and labour scarce**, so the survivors' lot rises above expectation (the people's meter up, the lords' spoils
down: Western Europe after 1347). If the lords claw it back, the expectation gap turns the other way.

### War

- **Losses:** soldiers killed as a share of the barony's men.
- **Levies:** the share of men away at war, while they're away (harvests suffer: lowers yield too; the militia goes
  with them, so [lawlessness](order.md#the-watch-and-lawlessness) rises at home). The share at war is an input with its own
  **expected level**: a warrior people used to long campaigns minds less than a peaceful one called up. Weariness falls
  where the levies come from, not across the realm.
- **Threat:** foreign strength nearby ÷ the realm's own, against its expected level. A rising neighbour unsettles the
  people and, through *metus hostilis*, binds the lords; a threat that lasts becomes normal.
- **Raids:** baronies the enemy marched through (land burnt, people killed).
- A victory gives the people a short boost and the lords spoils; a defeat the opposite. Half-life ~10 years.

### Taxes and tithes

- The realm sets a rate from what it needs (army, buildings, court; see [treasury](../treasury.md)); a clergy takes its
  tithe.
- The people's tax modifier is the rate against the **expected** rate, which drifts towards whatever has been taken for
  a generation. Sudden new taxes hurt; old ones don't; a cut pleases for a while, then becomes the new normal.
- Tax farming and corruption add to what people pay without adding to what the realm gets.

### Corruption and elite overproduction

> **Features:** corruption is the treasury's (`treasury.corruption`, **Off:** `k = 0`); elite numbers is the core's
> (`stability.elite_numbers`, **Off:** spoils per lord stay at what's expected, so the lords' meter never sinks from
> numbers alone). On in Full ([modules](../../modules.md#features-that-were-modules)).

Two things that grow as a realm ages, and that a new dynasty only partly resets (see [resets](order.md#resets-nothing-wipes-the-slate-clean)):

- **Corruption:** the share of taxes lost between the people and the treasury (see [treasury](../treasury.md)). Grows with
  the number of officials and as [conviction](#conviction-ibn-khalduns-cycle) fades; cut by exams, law codes, a
  reforming ruler (rare event). It raises taxes paid, lowers taxes received, and sells justice (below). Officials can
  also be corrupt **for a cause**: zealous, honest with their own purse, and still sending money and justice somewhere
  other than the crown (see [whose cause](#whose-cause-zeal-has-a-direction)).
- **Elite numbers:** lords and their families grow faster than land and posts to give them (polygamy and big households
  make it faster; `elite_growth`, which Primogeniture lowers). Spoils per lord (land, plus posts: `elite_posts`, which
  Civil service exams raise; office sales add lords for money) fall below expectation → the lords' meters sink, rival
  factions form (the [lords out of favour](meters.md#banners-can-they-organise), a banner). Conquest relieves it (new land to hand
  out), which is why expanding realms are stable and stalled ones turn on themselves.

### Conviction: Ibn Khaldun's cycle

> **Feature** `stability.conviction` (the core's; on in Full). **Off:** `Z = 50`: average, so discipline, the lords'
> spoils weight and corruption's growth sit at their middle, and no reformer or zeal term moves. Religion plugs in
> when it's on: the faith clock, the cause leak, reformer and holy-war odds ([modules](../../modules.md#features-that-were-modules)).

Ibn Khaldun (*Muqaddimah*, 1377), a North African historian and official, watched dynasties rise and fall around him and
saw one pattern:

1. **A hard people with strong group feeling** (*asabiyyah*: solidarity, often bound by a faith) comes out of the desert
   or the steppe and conquers a rich, settled land whose rulers have gone soft. Religion amplifies it: his examples are
   the Almoravids and Almohads, reform movements that swept out of the Sahara and the Atlas on zeal.
2. **The founders rule as equals among kin**; the second generation still remembers the hardship.
3. **The ruler sets himself apart** from his kin, hires mercenaries and clients instead of relying on them, builds a
   court.
4. **Luxury and ease:** the third and fourth generations are born to wealth; the solidarity is gone, taxes rise to pay
   for the court and the hired army, officials take what they can.
5. **Decay:** the dynasty is hollow, and the next hard people with strong group feeling takes it. About **three or four
   generations, ~120 years** by his reckoning.

The structural-demographic theory is often read as its modern, quantified heir (Turchin credits him openly).

**In the simulation, conviction** `Z` (0–100, per realm) is how far its elite and officials still believe in something
larger than their own purse: a faith, Roman *virtus*, the Confucian official's duty, a clan's loyalty to its founder. It
replaces elite unity.

**It isn't stored: it's derived each tick from clocks the realm already keeps.** Conviction is freshness: it's highest
just after a founding and fades as the founders' grandchildren take over. Events don't push it; they reset a clock.

```
Z = 100 × max( e^(−dynasty_age / τ_d),  e^(−faith_age / τ_f) )
    + traits + threat − c × k                                    clamped to 0…100
```

| Term | What it is | Resets or moves it |
|---|---|---|
| `dynasty_age` | Years since the dynasty took the realm; `τ_d` ~ 60 years, so ~120 years leaves little | A new dynasty, a conquest |
| `faith_age` | Years since the realm took its faith, or since its last revival; `τ_f` ~ 80 years | Adopting a faith (a young faith is fresh by definition), a reformer winning |
| `traits` | The holder: *Pious* or *Just* +10, *Worldly* or *Cruel* −10 | Succession |
| `threat` | Up to +10 from the threat input (foreign strength ÷ own, above its expected level), more when the foe is of another faith or culture (Sallust's *metus hostilis*) | Neighbours rising and falling; it fades as the threat becomes normal |
| `− c × k` | **Visible corruption:** when everyone takes bribes, belief looks hollow | Graft |

The `max` means whichever is fresher carries the realm: a young dynasty in an old faith, or an old dynasty swept up by a
revival. Without the [religion module](../../modules.md) only the dynasty clock runs, which is Ibn Khaldun's original,
secular *asabiyyah*.

#### Whose cause: zeal has a direction

Conviction says how much the officials believe in something larger than their purse; it doesn't say **what**. A zealot
doesn't pocket the money, but he still bends the rules for whatever he believes in (police ethics calls it *noble-cause
corruption*). So the officials' zeal is split across **causes**, each a share derived from what the realm already holds.
No new state, only weights:

| Cause | Share comes from | Zeal for it does |
|---|---|---|
| **The crown** | Whatever is left | Clean and loyal: the full effect of `Z` |
| **The clergy** | Officials of the ruler's faith × the clergy's strength × the faith's Crown axis (`(1 − crown)/2`: none where the ruler heads the faith, most where the clergy stands above kings) | Tithes and land to the clergy, clerics tried in clergy courts, bishops who side with the seat against the king (Becket; the investiture fight) |
| **Another faith** | The share of officials not of the ruler's faith | Shields their own people, bends justice their way, a banner waiting for a revolt |
| **The rules** | `rule_bound`, a tech stat (Law code, Civil service exams) | The convinced bureaucrat (below) |

Lords' loyalty to their own house isn't a cause here: it's already `withhold` and their meter.

With `a` the share of zeal aligned with the realm (the crown plus the rules), a realm has **two leaks**:

```
graft       k                       grows as Z fades (see treasury)
cause leak  Z/100 × (1 − a)         routed to the clergy or the other faith, by their shares
```

| | Low conviction | High conviction |
|---|---|---|
| **Their cause is the crown's** | Graft: bribes, sold justice | Clean, and harsh against the realm's enemies |
| **Their cause is someone else's** | Graft | Corrupt for a cause: money and justice flow to that cause |

**The convinced bureaucrat** believes in the office: the law, the procedure, the duty of the post (Weber's ideal
official; the Confucian scholar who remonstrates with the emperor). He is the cleanest official there is, and his zeal
is aligned with the realm but **not with the ruler's will**:

- **Clean and fair:** `k` stays low, and his justice is neither sold nor bent against enemies, so the cost of zeal
  (mismatch, persecution) is damped by `× (1 − rule_bound)`.
- **A brake on the crown:** the arbitrary [responses to a shortfall](../treasury.md#responses-to-a-shortfall) (debase,
  default, confiscate, sell offices) and a *Cruel* holder's crackdowns are weighted `× (1 − rule_bound)`. Taxes still
  rise, but by the rules; a bad king does less harm and a bold one less good.
- **And it outlasts the dynasty:** a bureaucracy carries its rules over a change of dynasty (China's dynasties kept the
  exams), so `rule_bound` survives a collapse more often than other techs.

What it does:

- **Corruption:** low conviction lets graft `k` run (see [treasury](../treasury.md#money-in)); in feudal realms that's the
  lords' courts and mills taking more than custom. High conviction for someone else's cause opens the cause leak
  (above).
- **Justice:** an **injustice** modifier on the people's meter, `−w × k` (bribed judges, sold verdicts), blamed on the
  crown under appointed rule and on the lord under feudal rule.
- **Lords:** high conviction means they serve the ideal, so their meter leans less on spoils
  (spoils weight `× (1 − Z/200)`) and *Ambitious* lords act less often. Low conviction makes everything transactional:
  lords stay while they're paid.
- **The army:** discipline, a multiplier on [presence](order.md#military-presence-would-they-win), `0.8 + 0.4·Z/100`. Zealous armies punch above their weight (the early caliphate,
  the Almohads).
- **Faith:** low conviction plus a rich clergy raises the odds of a **reformer** banner; when a reformer wins,
  conviction jumps (see [religion](../../religion/README.md#the-clergy-an-empire-across-empires-fighting-on-three-fronts)).
- **The cost of zeal** depends on the faith's exclusivity. Under an **exclusive** faith, high conviction makes mismatch
  hurt more and raises holy-war odds (minorities pressed hard, forced conversion: the Almohads, the Albigensian
  crusade):

  ```
  mismatch_down × (1 + c · Z/100 · exclusivity · (1 − rule_bound))
  holy_war_odds × (1 + c · Z/100 · exclusivity)
  ```

  Under a **syncretic** faith zeal presses no one; its cost is the cause leak instead, pious giving that makes temples
  and monasteries rich (failure mode 1 below). It's a trade-off, not a dial to max out.

**The loop:** zeal → honest officials and loyal lords → order and prosperity → luxury and complacency → hollow belief →
corruption, sold justice, transactional lords → crisis → a reformer or a new dynasty → zeal. Ibn Khaldun's cycle, from
faith, treasury, stability and succession together; never scripted.

**Tradition and conviction.** "Legitimacy grows with dynasty age" and Ibn Khaldun's fading solidarity are both true, for
different classes: **tradition** (the people's acceptance) grows with age, while **conviction** (the elite's) fades with
it. The two meters resolve it.

### Distance

Measured as **travel time** along the cheapest path (roads, rivers, sea and pack animals faster; mountains, desert and
forest slower), not as km. Modifier = `−weight × max(0, travel / admin_reach − 1)`. Mostly hits the lords' meter (far
governors become kings). Recomputed only when borders, roads, a seat or the tree change.

**The lords count to their own liege, not the capital (decided 2026-12-02).** Built today, every barony's lords count
the travel to the realm's capital, so once homage stopped reading distance
([the span](../../diplomacy/vassals.md#the-span-how-many-a-ruler-can-handle-decided-2026-12-02)) a duke's men twenty
days from the king would fall into revolt at once, and realms would break at the same size as before, a moment
later. Loyalty ran up the tree one step at a time: a count's men answered to the duke a day away, and only the duke
had to keep faith with the king.

```
for the lords of a barony held by holder H, whose direct liege is L (none: H rules the realm):
    d_liege = travel(H's seat → L's seat)                 // 0 when H has no liege; the barony's own lords: to H
    d_cap   = travel(H's seat → the capital)
    reach   = ADMIN_DAYS × ADMIN_REACH × admin_reach(the realm)
    lords' distance = −W_DIST × ( max(0, d_liege / reach − 1) + CAPITAL_PULL × max(0, d_cap / reach − 1) )
```

- [ ] **Far provinces slip through their great lords.** The restless one is the vassal far from **his** liege: a duke
  twenty days from the king. His own counts, a day from him, stay content. So a far province leaves whole, with its
  duke, at a bad succession or a lost war ([leaving](../../diplomacy/vassals.md#leaving-lords-revolts-and-breakaways-core)),
  as Egypt's nomarchs and the Carolingian dukes did, not barony by barony.
- [ ] **A weak pull from the capital** (`CAPITAL_PULL`, placeholder 0.1, range 0–0.3): even through good lords, a
  province at the edge of the world is a little less attached. Twenty days out, beyond a 4.4-day reach, it costs
  about 7 on the meter, against about 70 for a duke whose own liege is that far away.
- [ ] **The tree is how a realm reaches far.** A king who binds a far duke directly has a restless duke; one who binds
  him through a nearer duke, a content one. Won land going to the nearest vassal
  ([vassals](../../diplomacy/vassals.md#yielding-makes-a-vassal-or-a-tributary-core)) builds that chain by itself.
- [ ] **The people's meter is unchanged:** it already counts the travel to the barony's own holder.
- [ ] **Scale invariant:** travel days.
- [ ] **Off** (feature `meters.liege`, default on; built 2026-12-02): the capital only, as before.

**Moving the capital is a roll**, like the other choices: its odds rise when the realm's people-weighted centre sits
far from the capital, when the old capital is lost or exposed to a strong threat, or with a new dynasty or faith
(Constantinople, 330; Baghdad, 762; Beijing, 1421). It costs the treasury and the old capital's lords' meter, and
resets the distance modifier.

### Mismatch

- **Faith:** distance on the [doctrine axes](../../religion/README.md) between barony and ruler, weighted by exclusivity
  (formula below).
- **Culture:** cultures drift too, on the same engine as faiths: each barony holds a version of its culture on a few
  **culture axes** (language, inheritance, way of life), and conquerors and conquered pull towards each other over
  generations (see [cultures](../../cultures/README.md)). The distance between barony and ruler works like faith distance, with a lower weight in tolerant structures (tribute
  hegemony, land for service) and a higher one in tight ones (appointed, bureaucratic).
