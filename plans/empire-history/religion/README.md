# Faiths: a layer across realms

Part of the [empire history design](../README.md). Status: **first ideas, 2026-11-25.** Goes into `doctrines.tsv` (and
the doctrine axes and drift rates in `pack.tsv`).

> **Modules:** religion (faiths and drift; absent: one faith everywhere) and clergy (requires religion; absent: faiths
> have no head, land, councils or holy wars). **Uses if present:** trade, culture, treasury, conviction (a core feature). See
> [modules](../modules.md).

Faiths are **not** a tech field. They are their own map layer: a faith's borders are not a realm's borders, it spreads
across them, and an organised faith can become a power of its own that spans many realms (Earth's models: the Papacy and
the Latin Church over a patchwork of kingdoms; the caliph's religious authority long after the caliphate broke up; the
Buddhist *sangha* from Sri Lanka to Japan; Tibet's lamas over Mongol khans).

Like cultures, **real faiths are flavour only.** A generated world gets generated faiths with generated names; the pack
describes doctrines and drift, never a real religion by name. And the closer to people, the more care (see `VISION.md`):
faiths are never ranked as better or truer. Their effects in the simulation are about **institutions** (who is
organised, who keeps the teaching fixed, who holds land, who crowns kings), not about what they believe.

## Drift: why some faiths stay one and others become many

Every faith **drifts**. Each barony holds a version of it, and each tick that version wanders a little, more the farther
it is from the faith's seat and the weaker the faith's **fidelity**. When neighbouring versions have wandered far enough
apart, they are different faiths.

### Doctrine axes

A version is a point on a few **doctrine axes** (each from −1 to 1, listed in `pack.tsv` so a pack can add its own), not
a single number. Drift is a small random step on every axis, scaled by `(1 − fidelity)` and by distance from the seat;
contact with other faiths pulls a version towards theirs (syncretism, stronger for a tolerant faith).

| Axis | −1 | +1 |
|---|---|---|
| Authority | One head over all | Each community its own |
| Text | A closed canon | A living tradition, open to new teaching |
| Exclusivity | Exclusive, one truth | Syncretic, many paths |
| Crown | Clergy above kings | The ruler heads the faith |
| Way | Withdrawal (monks, ascetics) | In the world (household, trade, war) |
| Practice | Temple ritual and priests | Inner ethics, direct devotion |

The distance between two versions is a weighted distance across the axes. Past the schism threshold, the split happens
along the axis with the biggest gap, so the new faith differs where it actually drifted and keeps the rest: one faith
splits over who leads it (authority), another over whether the king heads it (crown). Doctrines become the axis
positions at the founding, so `Exclusive` is just a start far along the exclusivity axis.

- [ ] **The Earth pack ships these six axes (decided 2026-11-26).** Each feeds a rule already written: Authority the
  councils, cohesion and the clergy's head; Text fidelity; Exclusivity holy war, the cost of zeal and syncretism; Crown
  the clergy against the ruler and clergy realms; Way monasteries and monastic lands; Practice reform (front 3). A pack
  may add an axis only if it feeds an existing rule, the test cultures use.
- [ ] **Weights: 1 each, Exclusivity 0.5.** Exclusivity already multiplies what distance costs (mismatch, zeal, holy war,
  policing; [factors](../realms/stability/factors.md)), so counting it fully in the distance too would charge it twice.
  Nothing in the literature ranks the other five: Earth's bitter splits ran along different axes (Sunni and Shia over
  authority; the Reformation over authority, text and practice; Theravada and Mahayana over text and way).
- [ ] **Each weight is a pack knob, range 0.5–2,** tuned by the [scorecard](../engine/scorecard.md) against how often
  schisms come and how long faiths last, never against particular Earth faiths.
- [ ] Not chosen: a ranking of the axes by hand (an invented order with no source behind it).

**Fidelity** is how well a teaching keeps its exact form:

| Source of fidelity | Effect | Comes from |
|---|---|---|
| Nothing (oral, no keepers) | High drift: every valley ends up with its own version | Default |
| Recitation schools | Medium drift: trained keepers drill the exact words | A doctrine; needs a chiefdom or more |
| Scripture | Low drift | Writing (tech) + the scripture doctrine |
| Cheap copies | Lower still | Alphabet, paper, printing (techs) |
| A seat and councils | Pulls versions back towards the seat's (see below) | An organised clergy |

So the kinds of faith **emerge** instead of being rolled:

- **Folk faiths** are what high drift makes: every people's version is its own, and nothing holds them together.
- **Temple faiths** are held together by a realm and its king, so they drift apart when the realm breaks.
- **Universal faiths** are those whose fidelity is high enough to stay one faith across far-apart realms and peoples.
  Nothing fixes when they appear: they appear wherever writing, keepers and a missionary doctrine first come together.

This replaces the Axial Age (Karl Jaspers: new teachings in several literate regions ~800–200 BCE) as a gate. The idea
is debated: the dates are stretched to fit, older ethics (Egypt's *ma'at*) are left out, and written teachings simply
survive where oral ones don't. A 2018 test on the Seshat database (Mullins and others) found the "axial" traits appear
at different times, tracking how complex a society is rather than one shared age. Drift fits that.

The theories behind drift: Jack Goody (writing fixes a teaching so it can travel unchanged; oral tradition quietly
reshapes itself), Jan Assmann (from holding together by ritual to holding together by a fixed text) and Harvey
Whitehouse's two modes (the *doctrinal* mode, standardised, repeated and kept by specialists, spreads across strangers;
the *imagistic* mode binds small groups). The Vedas, passed down orally with great accuracy for well over a thousand
years, are why recitation schools count as fidelity too: the ingredient is a fixed form plus trained keepers, and
writing is just the cheapest way to get it.

## Doctrines (`doctrines.tsv`)

A faith is founded with a few doctrines rolled from the pack, each with effects in the same [effect
vocabulary](../tech/README.md) plus a few faith-only ones (`modify drift`, `modify conversion`). When a faith splits,
the new one inherits its parent's doctrines with one or two changed, so faiths have family trees.

**Doctrines are the faith's; techs only gate them (decided 2026-11-26).** Religion has no branch of the tech tree. What
holds a teaching together is a doctrine, carried by the faith across realms; a core tech decides whether it can work in
a barony's realm: Recitation school needs Chiefdom, Scripture needs Writing, and Alphabet, Paper and the printing techs
lower drift further. One switch per idea, so a realm can't know a craft its faith lacks, or the other way round. Trained
memory was a habit everywhere (Vedic reciters, druids, griots, Homeric bards), not an invention with a date and a place.

| Doctrine | Effects |
|---|---|
| Missionary | Spreads faster beyond its realms |
| Exclusive | Converts away other faiths; less tolerant; raises unrest among other faiths |
| Tolerant | Other faiths live alongside; less unrest; converts slowly; absorbs others' ideas (more drift) |
| Organised clergy | A hierarchy with one head: can hold land, crown rulers, call holy wars, hold councils |
| Scripture | `modify drift −−` (needs writing) |
| Recitation school | `modify drift −` (needs no writing) |
| Monastic | Monasteries: hold land, keep skills and books through collapse, spread techs |
| Pilgrimage | Holy sites draw people: `modify trade_volume +` along the routes; pilgrims carry the seat's version home (drift −) |
| Holy kingship | The ruler is the faith's head or its chosen one: cohesion up, a failed ruler shakes the faith |
| Tithe | The clergy takes a share of output: its power up, the realm's down |

### What leans the roll: the world, not the people (decided 2026-11-26)

- [ ] **A founding's doctrine roll is weighted by the founding realm's conditions**, never by its culture's flavour:

  | Doctrine | Likelier where | Earth |
  |---|---|---|
  | Organised clergy, Tithe | A state with towns and a surplus to take | Temple economies of Sumer and Egypt |
  | Monastic | A surplus and writing | The *sangha*'s *vihara*, Benedict's rule |
  | Holy kingship | Chiefdoms and sacral kingships | Divine kings from Egypt to Polynesia |
  | Missionary | Trade routes through the founding barony | Buddhism on the Silk Road, Islam on the Indian Ocean |
  | Exclusive | A border where faiths meet | — |
  | Recitation school, Scripture | Keepers, writing (they are gated anyway) | — |

  Weights are pack knobs; nothing is certain, so any doctrine can still come up anywhere.
- [ ] **The theory, named:** Max Weber's sociology of religion (1920s) tied faiths to the social layer carrying them
  (warriors to heroic gods, peasants to nature and magic, townsmen and merchants to ethical salvation faiths,
  officials to an ethic of order). Used as a weighting, never a fixed tie; how far it holds is debated.
- [ ] **Culture pulls only through its simulated axes**, where an axis says something about the founders' lives (way of
  life: herders and farmers carry different conditions). After founding, a faith takes on local colour through
  syncretism (contact, above), so Buddhism changes from India to Japan without any culture owning a doctrine.
- [ ] **The flavour stays presentation.** One people held many faiths in turn (the Arabs before and after Islam), one
  faith spread across many peoples, so no real people is tied to a real faith. Not chosen: the flavour leaning the roll
  (ties presentation to the sim and real peoples to real faiths, Meitzen's mistake again), or doctrines rolled at random
  (a herder chiefdom founds a monastic tithe church as easily as a trading city).

## Where faiths start

**Decided 2026-11-26.** Each starting forager culture ([cultures](../cultures/README.md#where-cultures-start)) is seeded
with **its own folk faith**, at the same places, with no keepers, so it drifts fast. There's no world faith to split and
no separate grid of faiths. Bigger faiths form later the way the table above says: peoples mix, chiefdoms train keepers,
writing and a clergy hold a faith together. A barony's faith shares start equal to its culture shares, and part ways
from then on.

## How a faith spreads

- **Along trade routes.** Merchants carry it first: Buddhism on the Silk Road, Islam across the Indian Ocean and the
  Sahara. Uses the same contact as tech spread.
- **From the top.** A ruler converts (for an alliance, for trade, for a clergy that crowns him) and the realm follows
  slowly, the court and towns first, the countryside last. Clovis, Vladimir of Kiev, Ashoka.
- **By conquest,** but the conquered often stay as they are and the conquerors convert instead (the Mongols in Persia
  and China): the same culture drift that runs for cultures.
- **By migration,** with a people.

Each barony holds **shares** of faiths rather than one, so conversion can be slow and a frontier can be mixed.

## The clergy: an empire across empires, fighting on three fronts

**Why "clergy".** "Church" is a Christian word (Weber and Troeltsch's church-and-sect types grew out of Christian
history). *Clergy* is the neutral term here for a faith's body of religious specialists, organised or not; the pack
names it per faith (a priesthood, a *sangha*, the *ulama*, a church).

An **organised clergy** is an actor of its own beside the realms. It has a head and a seat (a holy site or a great
town), its reach is every barony where the faith is strong, it holds land inside other realms (temple estates, monastery
lands) and takes a share of their output. It works like a realm made of loyalty instead of land, and the same mechanics
run it: cohesion falls with distance from the seat, and it collapses by splitting.

**Its vassals are rulers.** Kings and lords of the faith are the clergy's military arm. It gives them legitimacy
(crowning: cohesion up; excommunicating: cohesion down and a rival emboldened), and in return it can call them to war.
It can also rule land itself, at its seat or through **military orders** on a frontier (see
[clergy realms](#clergy-realms-and-military-orders-features-clergyrealm-and-clergyorders-default-on-decided-2026-11-26)).

**What it can do, and when (decided 2026-11-26).** The clergy has no branch of the tech tree: its tools are its own
actions and its faith's doctrines, and core techs decide when each can happen, so its acts never run ahead of the world
it lives in.

| Action | Needs (in the seat's realm) | Earth |
|---|---|---|
| Hold a council | Writing, roads (bishops travel; the ruling is written down) | Nicaea, 325 |
| Found a military order | Any walls (Palisade and rampart or better), and a holy-war frontier or rich temple estates under a weak overlord | Shaolin, 621; the ribāṭs, 8th century; the Templars, 1119 |
| Hold monastic lands that keep books through a collapse | The Monastic doctrine, writing | The Buddhist *vihara* networks; Benedict's rule, ~529 |

Canon law (Gratian's *Decretum*, ~1140; al-Shafi'i's legal method, ~800) is left out as a tech: most of what it does is
core Law code's and Civil service exams', and a clergy's own courts are an action more than a craft.

### Clergy realms and military orders (features `clergy.realm` and `clergy.orders`, default on; decided 2026-11-26)

A clergy realm is an **ordinary realm** (title, baronies, levy, central power, stability) whose holder the clergy picks.
Only two rules are new: its succession and an order's recruits.

- [ ] **At the seat** (`clergy.realm`, needs the clergy module). Where the overlord's
  [central power](../war/scope.md#central-power-the-overlords-share-of-the-force-core-decided-2026-11-26) over the
  seat's baronies is low, the clergy may take them as its own realm, under him or free. No tech beyond an organised
  clergy, so it can happen from the Bronze Age: Thebes' high priests of Amun (~1080 BCE), the Papal States (from 756),
  the prince-bishoprics, Tibet's Dalai Lamas.
- [ ] **Military orders** (`clergy.orders`, needs `clergy.realm`). The clergy founds an order at a walled post (any
  walls: Palisade and rampart or better) where one of two causes holds:

  | Cause | What it holds | Earth |
  |---|---|---|
  | **A holy-war frontier** ([holy war](#holy-war-feature-religionholy_war-default-on-decided-2026-11-26)) | Border forts against another faith; can conquer a realm there | The ribāṭs (Monastir, 796), the Almoravids (~1040, a ribāṭ movement turned empire), the Templars and Hospitallers, the Teutonic Order in Prussia |
  | **Rich temple estates under a weak overlord** | The clergy's own estates, against rivals and the court; any faith, tolerant ones too | Shaolin (621), Japan's *sōhei* (from the 900s), the Ikkō-ikki in Kaga (1488–1580) |

  The causes set when orders appear, not a tech: exclusive faiths with organised clergies are an Iron Age thing, so
  frontier orders come typically from ~700 CE. An order fields the best troops of its era (infantry and archers in a
  ribāṭ, knights by 1200); heavy cavalry is what a late order uses, never a gate.
- [ ] **Recruits and money from the whole faith.** An order draws men and donations from every realm of its faith, a
  share of the tithe and of each realm's loose and younger sons, scaled by conviction, so it can hold a frontier its own
  baronies could never pay for. It falls when the holy war cools or the faith's conviction runs low.
- [ ] **Succession by the clergy's doctrine**, a roll on the faith, never a people's trait:

  | Way | Effect | Earth |
  |---|---|---|
  | **Elected** (celibate clergy) | No dynasty, no split inheritance; short reigns (the chosen are old) | Popes, grand masters, prince-bishops |
  | **Hereditary** (married clergy) | Like a lord's line | The Honganji abbots |
  | **Reincarnation** | Every succession starts with a regency | The Dalai Lamas |

  Legitimacy comes from the faith, not from a young dynasty, so a clergy realm skips that penalty.
- [ ] **How they end** falls out of existing rules: a ruler who adopts a reform version may make the realm hereditary
  and secular (the Teutonic grand master became Duke of Prussia, 1525: the [lord's choice](#the-clergy-an-empire-across-empires-fighting-on-three-fronts)),
  and a stronger neighbour can take it in an ordinary war (Oda Nobunaga against Enryaku-ji, 1571, and the Ikkō-ikki).
- [ ] Not chosen: the seat's realm only (no crusader states, ribāṭs or temple armies; the action table's order
  waits), or both later (a landless clergy: no Papal States, no Tibet). Also not chosen: gating orders behind Heavy
  cavalry and Stone keep, which copies the Templars' look and puts every order at the end of the era.

**Off:** `clergy.realm` off: the clergy holds estates and takes a share, never a title. `clergy.orders` off: holy-war
frontiers stay with the realms' own armies.

### What a faith does for scholarship (decided 2026-11-26)

A faith touches research only where scholarship lived with its clergy: calendars, astronomy, mathematics, medicine, the
schools and the books (the [Scholarship](../tech/README.md) field). It never speeds a trade: smiths, weavers and
shipwrights learned at the bench ([scholarship speeds only its own field](../tech/README.md)).

- [ ] **Practitioners.** Where a faith has an organised clergy or keepers, its literate members count as Scholarship's
  practitioners: Babylon's temple scribes and their sky records, Maya calendar priests, Bede reckoning Easter, Yi Xing's
  astronomical clock (725), the *ulama* who were also physicians and astronomers.
- [ ] **Experience.** Monasteries (Monastic doctrine) and the Recitation and Scripture doctrines' schools add Scholarship
  experience, as libraries do: the *vihara* universities (Nalanda), the madrasas, the scriptoria.
- [ ] **Keeping.** Monastic lands keep fragile Scholarship techs through a collapse (the action above); craft techs still
  go with their skill.
- [ ] **A cost of suppression.** Forcing drifted baronies back burns books and drives scholars out: those baronies lose
  Scholarship experience, and the scholars are migrants who carry it elsewhere.
- [ ] **Monks at work are workers.** Cistercian granges, mills and forges count as farmers and workers by what they do,
  not as clergy; how far the Cistercians spread techniques is debated.
- [ ] Not chosen: a faith axis "values learning" multiplying research (hard-codes the discredited "faith against science"
  picture, Draper and White's conflict thesis of the 1870s, and ties real faiths to a verdict), or no effect (the
  clergy's best-documented role, keeping books, would do nothing).

**Off** (the clergy module off): the literate count as ordinary scribes; monastic lands and their keeping go with the
module.

**Front 1: outward, against other faiths.** An exclusive faith's clergy calls its vassal rulers to holy war, joining
armies across realms against another faith's realms. (Named neutrally in the pack.) Missionaries are the peaceful arm of
the same front.

### Holy war (feature `religion.holy_war`, default on; decided 2026-11-26)

Built from the war system; nothing here is a second war engine.

- [ ] **A pressure term.** A realm whose faith is **Exclusive** and that borders realms of another faith gains the
  `holy` term in its [war pressure](../war/causes.md#what-builds-it), raised by [conviction](../realms/stability/factors.md).
  Tolerant faiths get none of it: Buddhist, Hindu and Chinese realms fought constantly, but rarely called it holy.
- [ ] **Its demands** are conversion or a [holy place](#holy-sites)
  ([demands](../war/causes.md#what-can-be-demanded-core-decided-2026-11-26)). A holy place can't be yielded, so
  those wars are the hardest to end.
- [ ] **A call across realms** (needs the clergy module and the Organised clergy doctrine). The clergy picks a target
  realm of another faith (a holy place it lacks, a frontier losing baronies) and **calls**: every ruler of its faith
  gains pressure towards that target, scaled by his conviction and his relation to the clergy, and those who go join
  as allies on the [calls to arms](../diplomacy/alliances.md#calls-to-arms-feature-diplocall-default-on-needs-diploalliance)
  rules. A crusade without a new system, and the clergy needs no realm of its own. Earth: Urban II at Clermont (1095),
  the Reconquista, the Northern Crusades; jihad declared by a caliph or the scholars is the debated parallel.
- [ ] **In the field:** the morale bonus ([battle](../war/battle.md)) and `holy` in the resolve against weariness
  ([costs](../war/costs.md)) switch on.
- [ ] **Later, a pack may add a ritual-war doctrine** with a captives demand, wars fought for captives rather than land
  (the Aztec "flower wars"); captives' fate is the [slavery module](../slavery/README.md)'s.
- [ ] Not chosen: out of the first version (faith only as mismatch: no crusades, no jihad, the module's sharpest effect
  lost), or the pressure term with no calls (each realm its own holy wars: no armies of many realms).

**Off:** faith feeds only mismatch and banners; the `holy` terms stay 0.

**Front 2: inward, against drift.** Far from the seat, versions wander; when they wander far enough a **schism** opens
and a new faith (with its own clergy, if it has the doctrine) takes the baronies that drifted (a drift schism: see [two
roads](#schisms-two-roads)). The clergy fights back with what keeps versions together:

- **Councils:** gather the versions and fix one; every version is pulled back towards the seat's. Costly, and the losers
  of a council can walk out and split anyway (East and West, the councils of the early church).
- **Scripture and schools:** lower drift everywhere, slowly (canon, translation, training keepers).
- **Pilgrims and missions** carry the seat's version back out.
- **Suppression:** force the drifted baronies back with its vassal rulers. Works, but costs cohesion with the people and
  can turn a heresy into a rebellion.

**Front 3: inward, against hollowness.** A clergy can win every council and still go hollow: rich, worldly, selling its
offices, its bishops lords like any other. Where a realm's
[conviction](../realms/stability/factors.md#conviction-ibn-khalduns-cycle) runs low and its clergy is rich, the odds of a
**reformer** rise: a banner that calls the faith back to what it claims to be, not a drift away from it. A reformer can
be taken in (the clergy reforms itself: Cluny, the Gregorian reform), win a ruler (conviction jumps, clergy land may be
confiscated) or be pushed out and become a reform schism after all (Wycliffe, Hus: see [two roads](#schisms-two-roads)).
Each outcome is a roll weighted by how far the seat is, how rich the clergy and the holders' traits. A desert or steppe
people swept up by a reformer is Ibn Khaldun's conqueror (the Almoravids, the Almohads).

**Where the fronts meet: drift is a banner, not a cause.** A schism rarely topples anything on its own. What it does is
give people whose mood is already low (famine, taxes, a lost war, a far-off capital) a banner to gather under, and give
an ambitious lord a following. So in code a schism feeds into [stability](../realms/stability/README.md) in two ways:

1. **Mismatch.** A barony whose version sits far from its ruler's loses mood points, more for an exclusive faith (where
   difference is error) and less for a syncretic one.
2. **Mobilisation.** When a barony's meter sinks into revolt, the size of the revolt is `depth × banner`. Banners are
   anything that marks "us" against the ruler: a rival claimant, a different culture, and a faith version far from the
   ruler's. Several banners on the same line (a far province with its own culture and its own drifted faith) add up.

**A lord's choice.** Each tick a powerful vassal whose meter sits in unrest weighs adopting the local drifted version as
his own: it raises his following (banner) and lets him keep the tithes, at the cost of excommunication. A seat that's
far, weak or held by a rival makes the choice cheap. That's how a schism becomes a power struggle in peacetime, and why
it opens fastest where a strong realm sits far from the seat. On Earth: Rome and Constantinople, rival popes backed by
rival kings, the Sunni and Shia split over who leads, the Hussites (1419–1434) right at the end of the era.

**And the seat's choice.** The clergy sides with whichever ruler keeps its version and its lands: crowning him raises
his legitimacy, so the clergy can tip a succession war. A clergy that wins abroad but stretches too far is the one that
splits at home, the same way an empire overextends.

On the map, faiths get their own view, painted over baronies independently of realm borders. The timeline shows them
spreading, drifting into families of faiths and splitting.

### Schisms: two roads

A faith splits in two different ways, and only one depends on conviction:

| | Drift schism | Reform schism |
|---|---|---|
| Cause | Distance from the seat, time, no councils: versions wander apart (front 2) | A hollow, rich clergy where conviction runs low: a reformer calls it back (front 3) |
| Depends on conviction? | No: geography and the clergy's reach | Yes: born from low conviction, zeal the clergy couldn't take in |
| What the new faith claims | "Our way": a different doctrine, split along the axis that drifted most | "The true way": the same faith, purified (it keeps the axes, moves Practice and Way) |
| Earth | East and West drifting apart; local churches far from the seat | Wycliffe, Hus; the Almoravids as a movement inside Islam |

A reform schism is **redirected zeal**, and the clergy's own wealth feeds it: zeal for the clergy makes the clergy rich
(the cause leak in [stability](../realms/stability/factors.md#whose-cause-zeal-has-a-direction)), and a rich clergy goes hollow.
The conviction cycle runs inside the clergy as well as the realm.

**Conviction shapes drift too.** Under an exclusive faith, high conviction means the clergy polices doctrine: drift is
damped (`× (1 − Z/200 × exclusivity)`), but a split that comes anyway comes with a fight. Low conviction lets drift run
freely, with folk sects everywhere, but the splits are quiet. A syncretic faith barely polices at all.

**Schisms recharge conviction on both sides.**

- **The new faith is young:** the conviction of the realms that adopt it jumps.
- **The old clergy faces a rival** of its own family. That counts as an outside threat, so its realms' conviction rises
  too: a counter-reform (after the Hussites; the Council of Trent is just past the era).

So a split makes both sides zealous at once. Under an exclusive faith that means a religious war, the bitterest kind.
Under a syncretic one the new faith becomes **a school beside the old** (Buddhist schools, Hindu traditions): the cost
of zeal scales with exclusivity, so there's little to fight over.

## Holy sites

Come from the land, so they have a cause: striking mountains, river sources, great springs and lakes, a hearth town, the
founder's town, a battle. A holy site raises cohesion for whoever holds it and is worth fighting over. A clergy whose
seat falls to another faith loses its pull on drift until it finds a new seat.

## Still open

- ~~Shares of faiths per barony or one faith each?~~ Shares, as in [cultures](../cultures/README.md#one-engine-used-twice) (`SHARE_SLOTS`, `SHARE_MIN`).
