# War: why wars start

Part of [war](README.md). Why a realm goes to war, whom it picks, and how the
threat of war can end without one.

## Why wars start: pressure that builds in peace

Every realm carries a **war pressure** `W`. It grows through the years of peace, a war releases it, and then it builds
again. So war comes on a kind of timer: you can't name the year, but each year of peace makes it likelier. What makes
each war interesting is the **constellation**, which terms pushed it over the edge.

### What builds it

`W` is a sum of terms, like the [mood meters](../realms/stability/meters.md#the-core-two-mood-meters). Each module adds its own
(see [modules](../modules.md)); an absent module adds 0.

| Term | What it is | Comes from | Theory |
|---|---|---|---|
| Years of peace | The memory of the last war fades; a generation grows up that never saw one | Core | Turchin's "fathers and sons" cycle of ~50 years; Goldstein's long cycles (1988). Both debated |
| Land hunger | People near the land cap, no open land left to settle | Core ([population](../realms/population.md)) | Carneiro's circumscription theory (1970) |
| Elite overproduction | Too many lords and sons for the land and posts there are | Core, feature `stability.elite_numbers` ([stability](../realms/stability/factors.md#corruption-and-elite-overproduction)) | Turchin's structural-demographic theory; Duby's landless "youths" |
| Empty treasury | A realm that can't pay its army or court looks for loot | [Treasury](../realms/treasury.md) | Plunder economies: Assyria, the steppe (Barfield) |
| Loot dependence | Income that leans on plunder has to keep flowing | Treasury | Barfield on steppe confederations |
| Glory culture | A warrior ethos: honour and rank come from victory | [Culture: honour](../cultures/README.md#honour-decided-2026-11-26) | Harris on Republican Rome (1979) |
| Split inheritance | Each new ruler starts with nothing and must win his own land | [Structures](../cultures/structures.md) (split at death) | The Inca's split inheritance (Conrad and Demarest, 1984) |
| The ruler | *Martial*, ambitious, young and unproven | Traits | Olson's stationary bandit; selection for ambition |
| Low stability | A ruler in trouble at home looks for an enemy abroad (the scapegoat) | Core ([stability](../realms/stability/README.md)) | Diversionary war theory. Debated: Levy finds the evidence mixed |
| Claims and revenge | A lost barony, a claim by marriage, a defeat to avenge | Core; diplomacy (marriage) | |
| Holy war | The faith calls for it, or the frontier is a faith border | [Religion](../religion/README.md) | |
| The turbulent frontier | Raids and unrest from beyond the border invite the next step | Core | Galbraith (1960) |

Some terms push the other way and slow the build-up: war weariness after a hard war, debt, a peaceful culture, trade
ties and truces ([treaties](../diplomacy/treaties.md)). More terms can be added as modules arrive; the shape stays the same.
Each term pushes toward raids, conquest or both; that split picks the war's style ([raids](raids.md)). Weariness
is in [costs](costs.md).

### The timer

Each year the chance that the realm goes to war is a rising curve of `W` (a hazard rate). Low pressure means almost
never; high pressure means within a few years. Placeholder shape, for the data pack: `p = 1 − exp(−(W / W₀)^k)`.

### Whom to attack: pressure picks *when*, opportunity picks *whom*

The target is the neighbour (within [`army_reach`](battle.md#the-shape-campaigns-month-by-month)) that scores highest on opportunity:

- weaker than us, by our own guess (see the demand below);
- in trouble: a succession crisis, low stability, already at war with someone else;
- rich, or holding land we claim;
- holding a hop that earns tolls (a pass, a strait, a ford), counted at its toll income
  ([tolls](../economy/trade.md#tolls-capped-by-the-way-around-core));
- across a faith or culture border, which makes wars likelier and harsher (Turchin's metaethnic frontier; debated).

Unclaimed land and chiefdoms are the first targets. Early on, pressure mostly drives the "grow" step into empty
baronies; war proper begins once realms touch.

**Built (crude, 2026-12-02):** the score is expected gain − expected cost, in people (`war.js`). Gain: the demand's
value (the barony's people, or homage's `TRIBUTE_YEARS` of tribute) if the target would give in, else the odds × it.
Cost, for a fight: the share of the attacker's own levy it can expect to lose, `p × LOSS_WIN + (1 − p) × LOSS_LOSE`.
Before, the score was the odds × the barony's people with no cost, so two equal empires kept trading rich border
baronies instead of turning on weaker neighbours. Trouble, tolls and the culture border don't count yet.

### No outside target: the pressure turns inward

If every neighbour is too strong or too far, the pressure doesn't vanish. It turns inward into feuds, revolts and civil
war, raising the odds of [revolts](../realms/stability/order.md#revolt-outcomes-crushed-bought-off-or-won) by the share of `W`
left over. This is Turchin's point: an elite surplus that can't go outward fights at home. It is also why realms that
stop expanding turn on themselves (Gilpin, *War and Change in World Politics*, 1981: a state expands until the next
conquest costs more than it brings in, then settles and slowly declines).

### Release

A war bleeds `W` off, whatever its outcome:

- **victory** pays the elites, fills the treasury and settles the land hungry;
- **defeat** kills the restless young men and leaves a weary generation behind;
- either way the "years of peace" term starts again from zero.

How much each outcome releases is a placeholder for the data pack.

### The constellation in the chronicle

When a war starts, the chronicle names the top two or three terms: "With the treasury empty and his barons restless, the
king marched on …"

## Demand, yield or fight (outline)

Wanting something isn't war; war is costly for both sides, so the weaker side could just give in. Bargaining theory
(Fearon 1995; Blainey, *The Causes of War*, 1973) says war only happens when the deal fails:

1. **They disagree on who would win.** Each side guesses the other's strength through fog. Wars start when they disagree
   and end when they agree.
2. **They can't trust a promise.** A rising neighbour will be back stronger: preventive war.
3. **The prize can't be split.** A holy city, a crown, the faith.

So once a target is picked, the attacker **demands** (a title, tribute or homage; modules add more, below). The target weighs
its own noisy guess of the odds against the cost of giving in, and **yields** (tribute or vassalage, no war) or
**fights**. Each campaign updates both guesses; when they roughly agree, they make peace on terms that fit.

### What can be demanded (core; decided 2026-11-26)

- [ ] **Three demands in the core**, each picked by the kind of pressure that drives the war most:

  | Demand | Driven by | Yielding makes | Earth |
  |---|---|---|---|
  | **A title** | Land hunger, elite overproduction, split inheritance, claims and revenge | The title and its seats change hands | A duke's war for a county |
  | **Tribute** | Empty treasury, loot dependence | A tribute treaty | Assyria's tribute; the steppe's payments from China |
  | **Homage** | The turbulent frontier, low stability, glory | A vassalage treaty | The Mongols' "submit or be destroyed" |

  The demand still names a target title ([scope](scope.md#the-war-is-about-a-title-core)): the title taken, or the
  realm the tribute or homage is asked of.

  **Homage (feature war.homage, default on), to tweak (2026-11-28).** In the skeleton a won or yielded homage hands
  the whole losing realm, with every vassal under it, to the winner, so one realm swallows another's whole tree at a
  stroke: on seed 2 one realm holds about 16,800 of 48,000 baronies by year 1,250. **Off:** every demand is a title,
  one barony at a time. **Yielding (feature war.yield, default on). Off:** the target always fights. Both switch in
  the Civilization tab's module picker. The first tweak (2026-11-28): homage is priced as `TRIBUTE_YEARS` of tribute,
  so it is yielded only to near-certain defeat (before, 5 % of the people against a fight's 10 % damage: always);
  **Rank (feature war.rank, default on)**, homage only from a realm of `HOMAGE_RATIO` (3, range 1.5–5) times its
  target's baronies or more (rank's stand-in until titles have ranks: each rank historically held about 3–10 of the
  one below; before 2026-11-28 any margin, even one barony, was enough), else the demand is a title, as tribute treaties aren't built; **Off:** anyone can demand homage.
  **The core is tribal (2026-11-28):** with no tech, culture or nobility built, a realm fights only within `ARMY_DAYS`
  (3, range 1–5; was 15, a castle-era army's range) of its seat, and homage binds only a realm whose seat is within
  the reach (`ADMIN_DAYS` × `ADMIN_REACH`, 3 days), seat to seat; farther, the demand is a barony. Tribal war was
  fought against neighbours a day or three away (the Turkana gather over 1–3 days; Talheim was a raid on a nearby
  village); the long raids (an Iroquois party's 20 days) were small and took no land. `army_reach` grows with tech,
  and the range counts from every seat in the realm's tree, not the ruler's alone; homage stops reading distance and
  reads the span, how many vassals a holder can handle ([a realm reaches from its vassals' seats too](../diplomacy/vassals.md#a-realm-reaches-from-its-vassals-seats-too-decided-2026-12-02),
  [the span](../diplomacy/vassals.md#the-span-how-many-a-ruler-can-handle-decided-2026-12-02); decided and built 2026-12-02: features `war.chain`, `war.span`, `war.grant`). With cultures on, the ratio grows across a culture line and the reach between kin ([the bond across a culture line](../diplomacy/vassals.md#the-bond-across-a-culture-line-culture-module-decided-2026-11-29)).
  Weariness and vassals leaving are built crudely too ([costs](costs.md#weariness-core),
  [vassals](../diplomacy/vassals.md#leaving-lords-revolts-and-breakaways-core)).
- [ ] **Modules add their own demands:** religion adds **conversion** (Charlemagne's Saxon wars, the Northern Crusades)
  and **holy places** that can't be yielded, Fearon's indivisible prize, so those wars are the hardest to end; trade
  adds **ports and tolls** (Venice's and Genoa's quarters, the Opium Wars' treaty ports); nomads add
  **pasture**, a whole people moving onto the target's land ([nomads](../nomads/README.md#whole-peoples-on-the-move-the-pasture-demand-decided-2026-11-26)). Each says what yielding makes
  and what the peace terms give.
- [ ] **The target yields when giving in costs less than fighting** (Fearon):

  ```
  cost_yield = value(demand) in years of the target's revenue
             + the meter hit of yielding (the lords' meter for land and homage, the people's for tribute)
  cost_fight = guess(p_lose) × value(demand) + expected war damage (casualties, ravaging, spending)
  yield if cost_yield < cost_fight
  ```

  `guess` is the target's noisy view of the odds. Cultures differ through what already feeds these sums: the glory
  term, faith's conviction and the [honour axis](../cultures/README.md#honour-decided-2026-11-26) raise the meter hit of
  yielding, so a proud people fights wars it should have bought off.

  **Built (crude):** `guess` is the true odds, the war damage is `FIGHT_DAMAGE` × the target's people, and (2026-12-02)
  a realm gives in only to an attacker favoured to beat it (p_lose > ½). Without that gate a big realm gave a barony to
  anyone, an equal rival too, since its fight's damage counts all its people against one barony's worth.
- [ ] Not chosen: titles only (no tribute empire without a war, no "submit"), or a full menu in the core (ports,
  faith, hostages, marriages: module content pulled into the core).

Who may decide, what yielding makes (a vassal or a tributary), titles and alliances are in basic
[diplomacy](../diplomacy/README.md), which is core. So are peace treaties and truces. Marriages come later as a module on top of it.
