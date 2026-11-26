# Stability: order and revolt

Part of [stability](README.md). Military presence, the watch, stick and carrot, revolts and
what they leave behind.

### Military presence: would they win?

**Military presence** `presence_b` (per barony; it replaces the old word "force", which could mean anything) is how
much armed strength the ruler can bring to bear there. **Army** means the units that march; **garrison** means troops
stationed in a place. Presence is a **shared sum**, so several modules add to it:

```
presence_b = (Σ bodies) × (Π multipliers)

bodies       core:      garrisons, castles, armies × e^(−travel / army_reach)
             clergy:    military orders, temple guards
             treasury:  mercenaries (later)
multipliers  conviction: discipline, 0.8 + 0.4·Z/100
             traits:     a Martial holder
             corruption: (1 − k), pay that never reaches the soldiers
```

A module that's off adds no bodies and a multiplier of 1 (see [modules](../../modules.md)).

A **third channel** doesn't add soldiers but shrinks the other side: religion (shared faith, preaching,
excommunication of rebels), conviction and a culture match lower the revolt's strength `R` (or the pressure behind it).

Whether a revolt wins:

```
p_win = R / (R + presence_b)
```

The same presence feeds the people's **order** modifier (through [stick and carrot](#stick-and-carrot)) and the
suppression of [lawlessness](#the-watch-and-lawlessness). A ruler who can't reach a province faces bolder revolts and
more bandits there.

| Revolt | Who | Needs | Usually |
|---|---|---|---|
| Uprising | The people | A meter in revolt and a banner (prophet, faith, culture) | Crushed unless lords join; leaves resentment and a martyr |
| Lords' revolt | One or more lords | A lord's meter in revolt and followers (the people angry at the *crown*) | A breakaway, a new realm or a change of ruler |
| Succession war | Claimants and their lords | A disputed heir | The realm splits, or a new dynasty |
| Secession | A governor or a province | Distance + mismatch + a lord with his own following | A new realm along the line its banners drew |

Revolts **spread** to neighbouring baronies that share the same banner, each new barony rolling with its own meter
and presence.

### The watch and lawlessness

Presence answers "would a revolt win?". Most days the question is smaller: **is the road safe?** That's the **watch**
(everyone who keeps the peace) against **lawlessness** `L` (0–1 per barony: theft, banditry, feuds).

**Crime is the last resort.** People under pressure take the exits in order:

1. **Work, relief or leaving:** wages, alms, a lord's grain, migration.
2. **Crime:** when those are shut, banditry pays better than starving.
3. **Revolt:** when crime is shut off too (a strong watch, no cover), the pressure has nowhere left to go. So a strong
   watch over a desperate people doesn't remove the pressure; it moves it up the ladder.

**Who keeps the watch:**

| Provider | Comes from | Fails when |
|---|---|---|
| Kin and village | Always there; strong in small, settled places | Towns grow, people move, kin scatter |
| The lords' retainers | Feudal lords' own men | The lords are disloyal (their meter low): they stop policing for the crown |
| Militia | The levy, at home | The levies are away at war: the watch empties exactly when men leave |
| Paid watch, constables | Towns, a law-code tech, the treasury | The money runs out; corruption sells it |

**How much watch a realm keeps** drifts towards an equilibrium: more watchmen until the last one costs as much as the
losses he prevents (Gary Becker, *Crime and Punishment: An Economic Approach*, 1968). It's capped by what the treasury
can pay and weakened by corruption. Nobody polices to zero crime: it costs too much.

**Lawlessness drifts towards pressure minus suppression**, with a lag of a few years:

```
L → clamp(pressure − suppression, 0, 1)        half-life a few years

pressure     need:       the people's meter below what they expect
             loot:       trade flow through the barony (something to steal)
             cover:      terrain far from roads (forest, hills, marsh)
             loose men:  returning levies, unpaid mercenaries, refugees
suppression  presence_b, the watch, officials, rule_bound;  all × (1 − k)
```

**What it does:**

- **Cuts trade and yield** (merchants avoid the road, fields near the woods go untended).
- **Adds a "safety" input** to the people's meter, with its own expected level like every other input: a land that has
  always been rough doesn't riot over it; a safe land turning unsafe does.
- **Makes garrisons a peacetime cost:** a realm that disbands its soldiers saves money and pays in banditry.
- **Feeds revolts:** `R` gains a share of `L` (bandit chiefs become rebel captains: Li Zicheng, who brought down the
  Ming in 1644, rose from bands of mutineers and outlaws).
- **A bandit lord** can take a barony with no presence at all: a new holder, a new small realm.
- **Rises at home when the army leaves:** the levies take the militia with them.

It sits in the **core**, next to presence. Modules add to it: religion brings alms (relief, less need) and a moral
watch (the parish knows who steals); conviction makes officials honest (less `k`); the treasury pays the watch.

### Piracy: lawlessness at sea (core)

Piracy grew where busy lanes ran past broken coast and no fleet watched, and boomed whenever a naval power stepped back:
Cilicia's pirates spread across the Mediterranean as Rhodes's navy declined, until Pompey cleared them in about three
months (67 BCE) and settled them inland; the Wokou thrived when Ming coastal defence lapsed; the Barbary corsairs became
regencies that Europe paid to be left alone. It is the same `L`, with one more source of loot:

```
yearly, per coastal barony b:
    pull(b)   = trade flow on lanes within b's reach × (1 − the share a fleet covers)    // fleet strength, the sea
              × (1 + BROKEN_COAST × coast intricacy near b)          // coast km per straight km
    pressure(b) adds pull(b) to its loot term                                          // no second meter
    a haven:  a coastal barony whose L passes HAVEN_BAR
```

- [ ] **Where:** poor or lawless coasts beside busy, unwatched lanes. The broken coast comes from the terrain, measured
  as coast intricacy (inlets, fjords, estuaries, river mouths and any islands), so it doesn't need island chains, which
  the terrain makes few of. A disbanded fleet uncovers its lanes, so pirates rise after it.
- [ ] **What pirates take:** a toll on the lanes near a haven (the sea's contested-lane toll, at peace), and people
  carried off like a raid's (with the [slavery module](../../slavery/README.md#ways-in-each-a-hook-on-its-event-decided-2026-11-26),
  kidnap at sea is a way in).
- [ ] **A haven can become a small realm**, as a bandit lord does on land (the Barbary regencies). Its neighbours may
  pay it to be left alone, by a [tribute treaty](../../diplomacy/vassals.md#yielding-makes-a-vassal-or-a-tributary-core).
- [ ] **What keeps it down:** fleet strength reaching the lanes ([the sea](../../world/sea.md#fleet-strength-one-number-per-realm-core)),
  or taking the haven by land and settling its people (Pompey). A cleared haven stays clear only while its lanes stay
  covered.
- [ ] Not chosen (decided 2026-11-26): pirates as roaming units, or a fleets module with squadrons at ports and sea
  battles (designed and cut the same day: costly, with little to show at this scale).

### Stick and carrot

Order comes from two things that **need each other**: the stick (presence, the watch, punishment) and the carrot
(relief, low taxes, justice, spoils, festivals). Either alone is a short-term fix.

```
order ≈ √(carrot × stick)          (both as shares of what the barony needs)
```

The square root means doubling one without the other gains little, and a zero in either gives no lasting order.

- **Too much stick** (stick well above carrot) adds to **resentment**: a slow-fading modifier blamed on whoever
  wields it. This generalises the old "crushed revolt leaves resentment" to any stick without carrot. There's no
  separate store of "bottled pressure": resentment and the expectation gap already carry it.
- **Too much carrot** ratchets expectations up (bread and circuses: what's given becomes owed), drains the treasury,
  and lets crime pay (a soft watch).
- **Traits pull off balance:** *Cruel* overshoots the stick, *Lavish* the carrot, *Just* sits near the balance.
- The realm drifts towards the balance on its own, slowly, and only as far as its money allows.

### Revolt outcomes: crushed, bought off or won

When a revolt loses (`1 − p_win`), the crown rolls **crush or buy off**, weighted by traits (*Cruel* crushes, *Just*
and *Lavish* buy off), the treasury (no money, no buying) and `rule_bound` (a rule-bound realm negotiates more):

| Outcome | Short term | What it leaves |
|---|---|---|
| **Crushed** | Fear: a short boost to order (a few years) | Lasting resentment blamed on the crown; martyrs; the odds of a prophet rise |
| **Bought off** | The meter lifts; privileges or a tax cut; the treasury pays | The **tax expectation drops** and stays down about a generation (the crown learned what people will bear) |
| **Won** | See the revolt types above: a new ruler, a breakaway, a new dynasty | A [reset](#resets-nothing-wipes-the-slate-clean) of whatever the winners replace |

### Resets: nothing wipes the slate clean

A **reset fully resets its own mechanic and only partly resets everything else.** Every other value carries over with
a carry factor of about **half** (per value, in the pack):

| Reset | Fully resets | Partly carries over |
|---|---|---|
| New dynasty | The dynasty clock (conviction), the holder's traits | Resentment, expectations, elite numbers, corruption |
| A reformer wins | The faith clock (conviction), the clergy's hold | The same |
| A reform roll | Corruption | Resentment, elite numbers |
| Conquest by outsiders | The dynasty clock, the court's elite | Resentment (now aimed at the conqueror), the old expectations |
| A great die-off | Land per person (food, wages) | Everything else |

This is why collapse isn't followed by an instant golden age: the new dynasty inherits a people still angry, lords
still too many, a treasury still empty. Conviction comes back only with a new group, the elite is pruned slowly, and
so a crisis comes in **waves** (see [calibration](README.md#calibration-earth-as-a-benchmark)).

### Structural-demographic theory

This follows the **structural-demographic theory**, Jack Goldstone's (*Revolution and Rebellion*, 1991), later put into
equations and tested by Peter Turchin (*Secular Cycles*, 2009, with Sergey Nefedov): population growth outruns the land,
the people grow poorer, the elite grows faster than the posts and spoils to go round (**elite overproduction**), elites
fight each other, the treasury runs dry and the state breaks. In the meters: the people's food falls below expectation,
the lords' spoils fall, and both meters sink together. It gives the simulation a cause for collapse that isn't a die
roll.

**What's debated, and what we take from it.** The mechanism is fairly well accepted; what's argued over is how far it
reaches:

| Debate | The criticism | What the simulation does |
|---|---|---|
| Regular cycles | Two-to-three-century cycles (and a ~50-year wave of violence) may be cases chosen and phases drawn after the fact | **Cycles are never scripted.** Only the mechanisms run; cycles appear or don't |
| Inside or outside | Climate and plague (Campbell, *The Great Transition*, 2016) may matter more than population | Separate layers for [disease](../../disease/README.md) and [climate shocks](../../world/shocks.md); a world can show either reading |
| Malthus or Boserup | Pressure also drives intensification (Ester Boserup), so the land holds more | Farming techs raise `pop_cap`, and learning by doing earns Food experience under pressure |
| What counts as elite | Hard to measure across societies | Lords per barony and posts per realm: countable in the simulation by construction |
| Prediction and determinism | Turchin's 2010 forecast for ~2020 called a hit or too vague; historians miss ideas and choices | Not our claim: one possible reading, named, with faiths, banners and chance alongside |
