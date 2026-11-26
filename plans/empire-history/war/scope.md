# War: scope, who fights and for what

Part of [war](README.md). **Status: proposed, 2026-11-25.** Numbers are placeholders for the data pack.

## Scope

**In:** how big a war is, set by the rank of the title it is about; who joins the host; feuds between vassals inside a
realm.
**Out:** why the war starts ([causes](causes.md)), how big each contingent is ([army](army.md)), how it is fought
([battle](battle.md)), what the winner gets ([peace terms](peace.md)).

## Rules

A box is ticked when the rule is built and tested. Each group is a feature that can be switched off for a run
([features](../modules.md#features-inside-modules)).

### The war is about a title (core)

- [ ] Every war's demand names one **title** (the title to take, or the realm asked for tribute or homage; [demands](causes.md#what-can-be-demanded-core-decided-2026-11-26)): a barony, county, duchy, kingdom or empire. Before states, it names a
  village, tribe or chiefdom.
- [ ] The **target** is every seat inside that title's footprint ([titles](../diplomacy/vassals.md#a-title-remembers-its-lands-core)). The war is won when the title's own seat falls, or by peace terms
  first. Smaller seats inside it fall or yield along the way ([sieges](battle.md#sieges)).
- [ ] A realm may only claim a title one rank above its own or lower (placeholder): a baron fights for a barony, a duke
  for a county, a duchy or a kingdom.
- [ ] **Strength is enough; no claim is needed (decided 2026-11-26).** In the core, any title within the rank reach
  can be the demand. What holding it costs comes from rules that exist already: the winner's dynasty is young, so its
  tradition is low ([stability](../realms/stability/factors.md)), and a foreign conqueror adds culture and faith
  mismatch. Cnut (1016) and the Mongols needed no claim; under the Mandate of Heaven the rebel who won became emperor
  (Liu Bang, Zhu Yuanzhang). Cultures differ through what they already carry (mismatch, how fast tradition builds),
  not through a claim rule.
- [ ] **Claims come with the marriages module** ([diplomacy](../diplomacy/README.md#modules-on-top-later)): a claim
  by blood raises war pressure on that title and steadies the new ruler (William's promise, Edward III on France).
- [ ] Not chosen: a "usurper" grievance in the core (in the core no one has a claim, so every conquest would pay it,
  and it overlaps with tradition), or a claim needed to reach above one's rank (no Cnut, no Mongols, no Mandate).

### Who fights: the host (feature `war.host`, default on)

- [ ] The claimant calls his **own levy** ([army size](army.md)).
- [ ] He calls each **direct vassal**. Each vassal's contingent is his own army size times his **turnout**, read from his
  lords' meter ([meters](../realms/stability/meters.md)):

  | Vassal's mood | Sends (placeholder) |
  |---|---|
  | Loyal | his full share |
  | Content | about half |
  | Sulking | a token force (~10%) |
  | Unrest or worse | nobody; may join the enemy |

- [ ] Vassals call their own vassals the same way, down the tree. The host is the sum.
- [ ] Before states, tribes and chiefdoms summon their clans on the same table.
- [ ] A vassal whose own land is on the enemy's route may keep his men at home to guard it.
- [ ] Contingents keep their own quality and edges; the host's strength is their sum ([strength](battle.md#strength)).

- [ ] **A refusal leaves a grievance (decided 2026-11-26).** When a vassal sends less than his full share, his overlord
  gains a grievance against him, like the one a [raid](raids.md#what-a-raid-leaves-behind-core) leaves:

  ```
  on summons(L → V) answered:
      withheld = 1 − V.sent / V.full_share          // 0 for a loyal vassal, ~0.9 for a token force, 1 for none
      if V kept his men home to guard his own land on the enemy's route: withheld × GUARD_EXCUSE
      L.grievance toward V += REFUSE_GRIEVANCE × withheld × V.full_share / L.host
  grievance fades with a half-life of REFUSE_YEARS
  ```

- [ ] **Punishment is an ordinary war.** The grievance raises the overlord's war pressure towards that vassal; an
  overlord may always target his own vassals, so the usual [causes](causes.md) pick when. Forfeiture is that war's
  demand: the vassal's title ([peace terms](peace.md)). No separate event, no decree.
- [ ] **How hard a crown can punish follows from [central power](#central-power-the-overlords-share-of-the-force-core-decided-2026-11-26):**
  a weak one swallows the slight (early Capetians), a strong one strikes (Barbarossa stripped Henry the Lion of
  Saxony and Bavaria in 1180, after Henry refused his call before Legnano in 1176; Philip Augustus declared John's
  French fiefs forfeit in 1202 and took them by war). The steppe (a clan that ignored the khan's call was an enemy)
  and China (a governor has no levy to withhold; a general who refuses is in revolt) need no rule of their own.
- [ ] Scutage, paying instead of serving, is a possible later treasury feature: a sulking vassal's share turns into
  money for paid troops, with no grievance.
- [ ] Not chosen: mood only (a vassal never pays for leaving his lord alone), or a refusal event with its own
  forfeiture rules (it repeats war, demand and peace).

**Off:** the realm raises one army from all its land, with no vassal turnout.

### Small wars inside a realm (feature `war.feud`, default on)

- [ ] Two vassals of the same overlord can fight each other on the same rules, at their own scale, when the overlord's
  central power is low. No special system.
- [ ] A vassal keeps its own war pressure, but it may only target fellow vassals: wars outside the realm are the
  overlord's call, and his treaties bind everyone under him. So a restless baron looks inward, at the barony next door.
- [ ] When central power is too high for feuds, the pressure goes where it goes in any blocked realm: into unrest, and
  into the "greedy" leaving rule ([vassals](../diplomacy/vassals.md#leaving-lords-revolts-and-breakaways-core)).

### Central power: the overlord's share of the force (core; decided 2026-11-26)

- [ ] **Central power = the overlord's own force ÷ all the force his realm could field.** His own force is the levy
  from his demesne (the baronies he runs himself, [vassals](../diplomacy/vassals.md#grants-how-the-tree-gets-deep-core))
  plus the troops his treasury pays ([paid troops](army.md#3-paid-troops)). The realm's force adds every vassal's full
  share on top, before turnout. Counted in fighting men, never in land or cells.
- [ ] **Both roads to power count:** land early, money later. Early Capetian France (a king with little beyond the
  Île-de-France) scores low and its castellans feud; Angevin England (a wide demesne, scutage buying paid troops)
  scores high and private war is rare; the Empire's weak crown left the *Fehde* a legal procedure until the Perpetual
  Public Peace of 1495.
- [ ] **Structure acts through it, not beside it:** an appointed realm's governors raise no levies of their own, so
  nearly all the force is the centre's (Han and Song China). No separate rule per structure.
- [ ] Feuds are allowed below `feud_power_threshold` (a pack knob with a range), raised for an honour culture ([honour](../cultures/README.md#honour-decided-2026-11-26)); the same number can feed other rules
  that ask how strong the centre is.
- [ ] Not chosen: the demesne's share of people (money never helps, so Angevin England looks as weak as its land), the
  crown's share of income (misses early eras, when power was armed men), or a weighted mix of both (more knobs, saying
  what the force share already says).

**Off:** only whole realms go to war.

## Needs clarifying

Nothing yet: the measure of central power, claims and refusals are decided.

## Data

| File | Columns |
|---|---|
| `pack.tsv` | `claim_rank_reach`, `feud_power_threshold`, turnout per mood band, `REFUSE_GRIEVANCE`, `REFUSE_YEARS`, `GUARD_EXCUSE` |
