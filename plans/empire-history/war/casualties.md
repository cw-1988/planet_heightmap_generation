# War: casualties and devastation

Part of [war](README.md). **Status: draft, 2026-11-25, still being brainstormed.** Numbers are placeholders for the
data pack.

## Scope

**In:** who dies or leaves in a war and how; what an army does to the land and towns it takes; what that leaves behind.
**Out:** how battles are won ([battle](battle.md)), captives and ransom once taken ([peace terms](peace.md)),
disease outbreaks themselves ([disease](../disease/README.md)).

## Rules

A box is ticked when the rule is built and tested. Each group is a feature that can be switched off for a run
([features](../modules.md#features-inside-modules)).

### Battle deaths (core)

- [ ] The **winner** loses about 5–10%, the **loser** 10–20%, and up to half in a rout. Most of the loser's dead fall in
  the pursuit, so the winner's cavalry share raises them.
- [ ] Some of the loser's men are taken **captive** (ransomed in the [peace terms](peace.md)).
- [ ] The dead are taken from their **home baronies** as working-age men: fewer hands at the next harvest, and less
  land hunger in the [war pressure](causes.md).

### Early eras: one set of curves (decided 2026-11-26)

- [ ] **The same battle, sickness and desertion rules run in every era.** Neolithic and Bronze Age campaigns are a few
  weeks long, so sickness and desertion (near zero for the first months, below) cost them almost nothing with no
  special case.
- [ ] **The difference in kind lives in raids:** before states, a raid on a small unwalled village can end in a
  massacre, young women and children carried off ([massacre raids](raids.md#massacre-raids-before-states-feature-warmassacre-default-on)).
  Tribes already call every able man through the [host](scope.md#who-fights-the-host-feature-warhost-default-on).
- [ ] Not chosen: the same curves and nothing else (early war as small medieval war: no Talheim, no captives), or a
  separate early-war model with yearly death rates from feuds and ambushes (a second war system beside this one).

### Losses grow with time in the field (feature `war.attrition`, default on)

A prepared army on a short campaign loses almost nobody outside battle. Losses grow only when the campaign goes wrong.

- [ ] **Sickness:** each month, a share of the army dies. Near zero for the first months, then rising with months in the
  field, months camped in one place (sieges), supply below 1 and summer heat (placeholder: 0% for the first 2 months,
  then +1% a month, doubled when supply is under half).
- [ ] **Desertion:** each month, a share of the army leaves. Near zero at first, then rising with months in the field,
  pay arrears, a low people's meter and the harvest coming up at home.
- [ ] Armies and siege camps are **carriers** for the disease module: a sick army brings its sickness home.

**Off:** an army only shrinks in battle; supply shortfall still cuts its strength.

### Deserters (feature `war.deserters`, default on, needs `war.attrition`)

- [ ] **Deserters go home** as working men. If home is occupied or ravaged, they become **bandits** in the barony where
  they left, raising its lawlessness ([order](../realms/stability/order.md)). Unpaid mercenaries may join the enemy.
- [ ] **A strong realm can punish desertion** (a stick choice): desertion halves next season, the people's meter drops.

- [ ] **Loose men are a stock per barony (decided 2026-11-26).** Deserters who can't go home, unpaid mercenaries and
  disbanded soldiers join the barony's `loose_men`, a count of armed men with no master. The stock is the "loose men"
  pressure on [lawlessness](../realms/stability/order.md#the-watch-and-lawlessness). No band is an actor and none
  moves on the map; a stock spills into neighbouring baronies as migration intents, like anyone else.
- [ ] **It drains through the exits history used**, each month:

  | Exit | Open when | Earth |
  |---|---|---|
  | **Home** | Their home barony is no longer occupied or ravaged and has food | Most of any disbanded host |
  | **Hired** | A realm wants troops and can pay: levy, mercenaries, a standing army ([paid troops](army.md#3-paid-troops)) | Charles VII took the best *Écorcheurs* into his standing companies (1445) and dismissed the rest |
  | **Sent abroad** | A war elsewhere hires them; a realm may push its loose men into a war it backs | Du Guesclin led the Great Companies to Castile (1366) |
  | **Hunted** | Suppression: the watch, the lord's men ([order](../realms/stability/order.md#the-watch-and-lawlessness)) | Royal and town leagues against the companies |
  | **Settling** | Always, slowly: men find work, marry, die | — |

- [ ] **How long a band lasts falls out of which exits are open.** A peace that disbands armies into a ravaged, broke
  land keeps the stock high for years (France after Brétigny, 1360, and after Arras, 1435; the Thirty Years' War); a
  rich realm hires them off in a season.
- [ ] **A big stock with no exits** raises the [bandit lord](../realms/stability/order.md#the-watch-and-lawlessness)
  odds and feeds revolts (Li Zicheng rose from mutineers and outlaws).
- [ ] Not chosen: bands as groups roaming the map (vivid, but an actor in the core with its own movement rules), or
  deserters only adding to lawlessness (only time clears them: no hiring off, no export).

**Off:** deserters simply go home.

### Ravaging, set by the war aim (feature `war.ravage`, default on)

- [ ] Each war has a **style**, picked from its demand:

  | Style | When | Ravages? |
  |---|---|---|
  | **Conquest** | The demand is a title the claimant means to hold | No: the army forages lightly or pays its way |
  | **Punishment** | Revenge, a revolt to crush | Yes |
  | **Raid** | Loot or tribute, one season, no sieges ([raids](raids.md)) | Yes, along the way |

- [ ] A *Cruel* or desperate commander (supply under half) may ravage in a conquest anyway.
- [ ] **Ravaging** costs the barony a share of its harvest for each month an army is there, scaled by army size against
  the barony's yield (placeholder: 10% a month per army the size of the barony's own men).
- [ ] **Recovery** depends on what was burnt: grain fields in a year, vines and orchards in about ten, canals and
  terraces in decades or never.
- [ ] Ravaging lowers the enemy's treasury and people's meter, and raises the betrayal odds in his sieges.
- [ ] A ravaged barony **hates the ravager**: this feeds the revenge term in the next war's pressure, and if the
  ravager takes the barony, its people's meter starts low under him.
- [ ] Its people **blame their own ruler** for not protecting them.

**Off:** armies forage without lasting damage.

### Sacking (feature `war.sack`, default on)

The "law of storm": a town that surrenders gets terms; a town that makes the attacker storm its walls is forfeit.

- [ ] Each month of siege, the town weighs **surrender on terms** against holding out. The threat of a sack pushes it
  to surrender; hope of relief, full stores or a stubborn lord push the other way.
- [ ] A town that falls to **assault** is sacked: it loses a share of its people and goods (placeholder: 10–30% of
  each), the loot goes to the army and its treasury, and the town's people's meter starts very low under its new lord.
- [ ] A town that falls to **starvation**, **betrayal** or **surrender** is not sacked.
- [ ] With the [slavery module](../slavery/README.md#ways-in-each-a-hook-on-its-event-decided-2026-11-26), part of a sacked town's lost people are carried off as captives.

**Off:** a town that falls just changes hands.

### Nobles die too (feature `war.nobles`, default on)

- [ ] Each battle has a chance to kill or capture lords on the losing side, the commander most of all (placeholder:
  higher in a rout). A ruler or heir killed triggers [succession](../realms/stability/succession.md); one captured is
  ransomed ([peace terms](peace.md)). Harold at Hastings ended a kingdom.

**Off:** lords always survive their battles.

### Refugees (feature `war.refugees`, default on)

- [ ] **Ordinary migration with a fear push (decided 2026-11-26).** An enemy army in a barony sends its safety input
  very low, so the [migration](../realms/population.md#migration-one-gradient-layered-frictions) formula picks where people go, within
  `move_reach`: mostly short, to the nearest walls or out of the army's path. Desperation already lowers the
  frictions ([population](../realms/population.md#frictions-months-of-income-raised-but-never-closed-decided-2026-11-26)).
- [ ] **Whose food:** refugees inside a walled town eat the town's stores, so its siege runs down faster. Outside towns
  they eat their host barony's food, like any migrant ([food](../realms/food.md)).
- [ ] **Useless mouths:** a besieged town may expel its refugees, a [stick](../realms/stability/order.md#stick-and-carrot)
  choice: the stores last longer, the people's meter falls, and the expelled die between the lines or scatter (the
  Mandubii at Alesia, 52 BCE; ~500 expelled at Calais, 1347; Rouen's, left in the ditch by Henry V, 1418–19).
- [ ] **A home tie:** refugees keep their home barony, like deserters, and go back once it is safe and fed. How many
  return falls out of the rules: a raid's refugees are home in a season, a long war's settle where they fled and whole
  regions empty for good (the Thirty Years' War).
- [ ] Not chosen: a fixed rule (flee one barony into the town's food, half come back: the same in a raid and a
  thirty-year war), or refugees as their own group with their own food (repeats migration and stores).

**Off:** nobody moves because of war.

### The long tail (feature `war.long_tail`, default off)

- [ ] Widows, crippled veterans and a missing generation: births fall for a generation in baronies that lost many young
  men, and veterans raise the training of the next levy.

**Off:** the dead are subtracted and that's all.

## Needs clarifying

Nothing yet: early eras, deserter bands and refugees are decided; the numbers stay in the pack.

## Data

| File | Columns |
|---|---|
| `pack.tsv` | sickness and desertion curves, battle loss bands, captive share, ravage rate, recovery years per crop type, the fear push and the expel choice's cost, sack losses, noble death odds, the exit rates for loose men; the features that are on |
