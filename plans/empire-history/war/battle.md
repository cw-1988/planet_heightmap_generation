# War: campaigns, battles and sieges

Part of [war](README.md).

## Resolving a war

**Status: proposed, 2026-11-25.** Agreed in outline with Christoph: battles happen at a place on the army's route, the
ground there is the map's terrain, and wars are slowed by sieges of seats and towns, not decided by one roll. The
numbers are placeholders for the data pack. The month tick is in [time](../engine/time.md#time-a-month-per-tick-played-at-any-speed).

### The shape: campaigns, month by month

A war is a run of **campaigns**, one per campaign season per army:

1. **Muster.** The army gathers at the realm's seat (or the border barony nearest the target). Size from
   [army size](army.md#army-size-who-can-be-called-who-actually-comes).
2. **March.** Each month the army moves along the **cheapest route** from where it stands to the **target seat** (the
   enemy barony seat the demand is about, or the enemy capital). Route cost is travel time on the City-size haul model
   (by land ~25 km a day, rivers and coasts cheaper once the realm has the boats; [what a step costs](../world/sea.md#what-a-step-costs-city-sizes-haul-opened-by-tech-core-decided-2026-11-28)).
3. **Battle, if the defender gives one.** See below.
4. **Siege.** A barony changes hands only when its **seat** falls. Towns inside it can hold out on their own.
5. **Ravage.** An army that isn't fighting or besieging lives off the land and burns it (see
   [casualties and devastation](casualties.md)).
6. **Go home** when the season, the levy's term or the supply runs out. Next season's route starts from the new border.

The **season** is the months between sowing and harvest when the levy is free and the roads are passable (from the
climate: months above freezing and out of the wet season). Campaign length = the shortest of the season, the levy's
term (feudal 40 days, citizen levy one season, paid troops and nomads all year) and how long supply holds.

A realm fields one army early on; a big realm splits into two or three (placeholder: one more army for each multiple
of the field army's supply cap it can raise). Each army runs its own campaign.

### Strength

```
S = Σ (men × quality) × edges × terrain × supply × commander
```

**Quality** = training × kit × morale:

| Part | What it is | Placeholder |
|---|---|---|
| Training | Who the men are | Levy 1, veteran levy 1.5, professional 2, nomads 1.5. An edge that needs skill (longbows, horse archers) is earned by use and fades without it ([tech](../tech/README.md)) |
| Kit | Whether there is metal for them | `min(1, metal stock ÷ metal needed)`: an army that outgrows its iron fights half-armed |
| Morale | Whether they want to be there | The people's meter (levies) or pay arrears (paid troops); faith's conviction; a bonus at home and in holy war |

**Edges against counters.** Each army has a share of men in each kind of troop its edges allow (from `edges.tsv`).
Each edge adds its bonus, cut by the ground and by the enemy's strongest counter:

```
E = Π over our edges (1 + v × share × terrain_fit × (1 − enemy counter))
```

- `v`: the edge's value (placeholder 0.2–0.6);
- `share`: the share of our army that uses it;
- `terrain_fit`: 1 on its "strong on" ground, ~0.3 on its "weak against" ground (the edges table, made into numbers);
- `enemy counter`: the share of the enemy army that counters it, times how hard the counter bites.

Example: knights (`v` 0.5, the whole army, open ground) against an army that is 60% pikes:
`1 + 0.5 × 1 × 1 × (1 − 0.6) = 1.2`. Against no pikes: 1.5. In forest with no pikes: 1.15.

So `edges.tsv` gets columns: `edge`, `value`, `strong_terrain`, `weak_terrain`, `countered_by`, `needs_skill`.
**Numbers** leaves the table: it is already `men` in the formula. **Walls**, **castles** and **siege engines** count in
[sieges](#sieges), not in the field.

**Terrain** comes from the map, read within ~10 km of the battle site. Defender's multiplier (placeholder): flat 1.0,
forest or hills 1.3, mountains or marsh 1.6, holding a river line ×1.2. Terrain also feeds each edge's `terrain_fit`.

**Supply** = food delivered ÷ food needed, capped at 1:

- Need: 1.5 kg grain per man and 10 kg fodder per horse per day (placeholder; Engels).
- **Forage** in enemy land (what the barony's [food](../realms/food.md) stores and fields hold, which devastates it)
  and requisition at home.
- **Haul** from home stores along the route at the City-size haul cost: delivery halves every `army_reach` of travel
  time (placeholder: ~10 days by cart; rivers and sea reach much farther).
- **Bought** with treasury money where there are markets.

An army short of food loses strength, and men to desertion and disease, each month. That is what caps the field army:
past a few tens of thousands, the land along one route can't feed it. (`army_reach` here is the same one
[military presence](../realms/stability/order.md#military-presence-would-they-win) uses.)

**Commander**: traits ([stability](../realms/stability/README.md)), e.g. *Martial* ×1.2, *Craven* ×0.8 (placeholders), plus
experience from past battles.

### Where the battle is fought

The defender chooses. Pre-modern generals avoided battle unless the ground favoured them (Vegetius; Gillingham on
medieval battle avoidance), so most campaigns were sieges and ravaging, and battles happened where a defender stood in
the invader's way.

- Each month the defender compares his strength with his guess of the invader's. If he expects to win, or can't afford
  to let his land burn (low stability, a precious town on the route), he **offers battle**.
- He picks the site: the barony **on the invader's route, in his own land**, with the best defender terrain he can
  reach first. A ford, a ridge, a pass: Stirling Bridge, Hastings, Thermopylae.
- **Surprise** (a small chance, more with a *Cunning* commander or horse archers): they meet where they meet, and the
  defender loses his terrain bonus.
- If he declines, he stays behind his walls and the invader besieges and ravages.

### The battle

```
p_attacker_wins = S_A^α / (S_A^α + S_B^α)       α placeholder ≈ 1.5
```

α above 1 means the stronger side wins more often than its share of strength (Lanchester's square law; debated for
pre-modern melee, so α is a knob).

**Victory size** is how far the result beat expectation: a likely winner who wins gains a little; an unlikely winner
gains a lot. It sets:

- **the loser's losses** (see [casualties](casualties.md)), worst in a rout;
- **how far the winner gets this season**: after a crushing win, the garrisons of the next baronies on the route flee
  or yield without a siege (placeholder: one barony per step of victory size);
- **both sides' guesses** in the [demand loop](causes.md#demand-yield-or-fight-outline): a surprising result is what makes a
  side sue for peace.

Crushing or surprising wins get a **name** in the chronicle, after the barony or the nearest feature on the map.

### Sieges

A seat or town falls in one of three ways, each rolled per month of siege:

| Way | What it needs | Placeholder per month |
|---|---|---|
| **Assault** | Siege engines (edge) and men to spare; costly in lives | Chance rises with engines × besiegers ÷ (walls × garrison) |
| **Starvation** | Time: the garrison's stores run out | Stores = months of food the place holds; after that a rising chance each month |
| **Betrayal** | A lord in [unrest](../realms/stability/README.md) who opens the gate | Follows the lords' meter: the lower, the likelier |

- **Walls** come from the place's [fortification level](../realms/fortifications.md): none, a palisade, mudbrick,
  stone, a castle (by tech, and at the existing fort sites on hills and narrows). Walls multiply the garrison against assault.
- **Stores** come from [food](../realms/food.md): a town fresh from a good harvest holds out longer.
- **Relief:** a field army can march to lift a siege, which gives the defender a reason to offer battle.
- A siege that outlasts the season ends; the besiegers go home and try again next campaign.

Big towns can hold out for years: Acre two years (1189–91), Candia twenty-one (1648–69). This is what makes wars take
several seasons. A barony changes hands when its seat falls; its towns follow when they fall or yield.

### What a campaign doesn't do

No whole-border checks: wars move along routes, as pre-modern ones did, not along a modern front. Raids along the
whole border are their own thing ([raids](raids.md)).

### When the war ends

After each battle and each fallen seat, both sides update their guesses. When they roughly agree on who is winning, or
one side's [weariness](costs.md#weariness-core) passes its limit, they make peace on terms that fit (see
[what changes hands](peace.md)). Otherwise next season brings another campaign.
