# Faiths: a layer across realms

Part of the [empire history design](../README.md). Status: **first ideas, 2026-11-25; faiths grow their institutions, 2026-12-02.** Goes into `doctrines.tsv` (and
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

## Faith and culture: how they differ

At the start they are nearly one thing, and the design says so: each forager culture is seeded with its own folk faith,
at the same places and in the same shares ([where faiths start](#where-faiths-start)). A folk faith is a people's way
with the sacred, and it lives and drifts with that people. The two part ways over what a faith can become and a culture
can't:

| | Culture | Faith |
|---|---|---|
| How a person comes to it | Born and raised in it; a people changes it over generations | Can be taken up within one lifetime, by choice or by command: a ruler converts and the realm follows |
| What it is | A way of life: language, customs, kin | A teaching about the sacred, which keepers or a scripture can hold fixed |
| Who carries it | Everyone, with no one in charge | Specialists, once it has them: keepers, priests, monks |
| Can it own and act | No: a culture has no head, land or purse | Yes, once established: houses, land, an income, a head, councils, holy war |
| How far it reaches | One people; others join it slowly, by assimilation | Many peoples at once, once it is open and established (the *sangha* from Sri Lanka to Japan) |
| How it breaks | Distance and separation | Drift too, and also splits over who leads it and what is true (schisms), which cultures don't have |

So what separates a faith from its culture is **its establishment**: the [steps](#steps-earned-over-time) are exactly
what pull it loose. A faith with no steps is part of its culture, and moves with it ([a folk faith moves with its
people](#a-folk-faith-moves-with-its-people-decided-2026-12-02)); each step makes it more its own thing, able to outlive
its people or win over others.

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

**A culture line weakens the pull (decided 2026-11-29).** Neighbouring versions of one faith pull each other back
together less when the people holding them differ in culture: people who speak differently meet less, read different
translations and stop being pulled back. Drift goes on as before, so schisms come out along culture lines by
themselves:

```
pull(a↔b) × (1 − GAP_CUT × cultureGap(a, b))      // cultureGap: 0 the same version, 1 another people
```

- **Earth:** East and West parted along the Latin–Greek line (1054), after centuries of liturgy and theology that
  didn't translate cleanly; at Chalcedon (451) the Coptic, Syriac and Armenian churches broke from the Greek-speaking
  one; the Reformation rode on vernacular Bibles and split roughly along the Germanic–Romance line.
- **But culture is an accelerant, not the cause.** Splits came within one people too (the Old Believers, 1666; American
  denominations over slavery, the Baptists in 1845), from authority and politics; those are the drift and reform roads
  [below](#schisms-two-roads). And a faith with a strong head held across many peoples (the Latin Church across Latin
  America, the Philippines and much of Africa).
- **So the seat's pull isn't cut.** A seat and councils pull versions back by distance from the seat alone, whatever
  the culture: that is how a strong head holds a faith across peoples.
- `GAP_CUT` ~0.5 (range 0–0.9; a placeholder in `pack.tsv`); it reads the culture module's `cultureGap`, and is 0 with
  culture off.
- Not chosen: a separate schism chance raised by culture difference (a second rule for what weaker contact already does).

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
| Recitation schools | Medium drift: trained keepers drill the exact words | The Keepers step; needs a chiefdom |
| Scripture | Low drift | The Scripture step (needs Writing) |
| Cheap copies | Lower still | Alphabet, paper, printing (techs) |
| A seat and councils | Pulls versions back towards the seat's (see below) | The Hierarchy step (an organised clergy) |

So the kinds of faith **emerge** instead of being rolled:

- **Folk faiths** are what high drift makes: every people's version is its own, and nothing holds them together.
- **Temple faiths** are held together by a realm and its king, so they drift apart when the realm breaks.
- **Universal faiths** are those whose fidelity is high enough to stay one faith across far-apart realms and peoples.
  Nothing fixes when they appear: they appear wherever a faith first earns Keepers, Scripture and Missions.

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

## Leanings and steps (`doctrines.tsv`)

**A faith grows its institutions; it isn't founded with them (decided 2026-12-02).** This replaces the founding roll of
2026-11-26, where a faith was founded with its clergy, monasteries and missions in place, as if it had decided to be a
church. Faiths start as folk faiths with none of that, and earn their institutions one by one as they gather followers,
patrons and wealth; each institution then wins them more of all three. `doctrines.tsv` holds two kinds of row:

- **Leanings**, rolled when a faith is founded or splits off, and kept: what a faith's origins set early.
- **Steps**, earned over time, each when the faith's [standing](#standing-what-a-faith-has-to-build-with) passes its
  threshold and a core tech is known where the faith is held.

Each has effects in the same [effect vocabulary](../tech/README.md) plus a few faith-only ones (`modify drift`,
`modify conversion`). When a faith splits, the new one inherits its parent's leanings with one or two changed, and
keeps the steps whose needs it still meets, so faiths have family trees.

### Leanings: rolled at founding

| Leaning | Effects |
|---|---|
| Open | Takes converts from any people; can earn the Missions step |
| Closed | Held by birth within a people or a caste; never earns Missions and spreads only with its people, but can earn every other step (Earth: the Parsis, the Druze) |
| Exclusive | Converts away other faiths; less tolerant; raises unrest among other faiths |
| Tolerant | Other faiths live alongside; less unrest; converts slowly; absorbs others' ideas (more drift) |
| Holy kingship | The ruler is the faith's head or its chosen one: cohesion up, a failed ruler shakes the faith |

Open and Closed are one pair, Exclusive and Tolerant another (a faith may be neither of the second pair).

**What leans the roll: the world, not the people (decided 2026-11-26, now for leanings only).**

- [ ] **A founding's leaning roll is weighted by the founding realm's conditions**, never by its culture's flavour:

  | Leaning | Likelier where | Earth |
  |---|---|---|
  | Holy kingship | Chiefdoms and sacral kingships | Divine kings from Egypt to Polynesia |
  | Open | Trade routes through the founding barony; peoples mixing there | Buddhism on the Silk Road, Islam on the Indian Ocean |
  | Closed | One people, few neighbours of other faiths | — |
  | Exclusive | A border where faiths meet | — |
  | Tolerant | Several faiths held side by side in the founding realm | — |

  Weights are pack knobs; nothing is certain, so any leaning can still come up anywhere.
- [ ] **The theory, named:** Max Weber's sociology of religion (1920s) tied faiths to the social layer carrying them
  (warriors to heroic gods, peasants to nature and magic, townsmen and merchants to ethical salvation faiths,
  officials to an ethic of order). Used as a weighting, never a fixed tie; how far it holds is debated.
- [ ] **Culture pulls only through its simulated axes**, where an axis says something about the founders' lives (way of
  life: herders and farmers carry different conditions). After founding, a faith takes on local colour through
  syncretism (contact, above), so Buddhism changes from India to Japan without any culture owning a leaning.
- [ ] **The flavour stays presentation.** One people held many faiths in turn (the Arabs before and after Islam), one
  faith spread across many peoples, so no real people is tied to a real faith. Not chosen: the flavour leaning the roll
  (ties presentation to the sim and real peoples to real faiths, Meitzen's mistake again), or leanings rolled at random.

### Standing: what a faith has to build with

- [ ] **A faith's standing is its followers × its backing × its wealth:**
  - **Followers:** the people who hold it (its shares summed over the baronies) and how far they reach (the realms and
    regions they live in).
  - **Backing:** the rulers who hold it, weighted by the size of their realms (the same backing as the
    [clergy's pull](#the-clergys-own-pull-decided-2026-11-29)).
  - **Wealth:** what its houses hold and take (temple lands, offerings, tithe), once it has any.
- [ ] **It feeds itself.** Each step raises the faith's pull or its income, which wins it followers and patrons, which
  pays for the next step. A faith no ruler backs can still grow, slowly, on followers alone.
- Still open: the formula and each step's threshold, and whether a faith that loses its patrons loses steps or keeps
  them.

### Steps: earned over time

| Step | Needs (the faith) | Needs (a core tech, where it is held) | Effects | Earth |
|---|---|---|---|---|
| Keepers | Held in a chiefdom | Chiefdom | Trained keepers drill the exact words: `modify drift −`; its first house, a shrine | The Vedic reciters, the druids, the griots |
| Temples | Keepers; a ruler of the faith as patron | Monuments | Temple houses with land and offerings: wealth and presence | The temple estates of Sumer, Egypt's priesthoods |
| Scripture | Keepers | Writing | `modify drift −−`; Alphabet, Paper and the printing techs lower it further | The Torah, the Avesta, the Pali canon (written ~1st century BCE) |
| Missions | The Open leaning; followers in more than one realm | — | Raises the clergy's pull (`W_MISSION`) and lets it found mission posts beyond its realms | Ashoka's missions, the Nestorians in China |
| Hierarchy | Temples; followers across several realms | Writing, Roads | An organised clergy with a head and a seat: councils, crowning, holy war, land in other realms ([the clergy](#the-clergy-an-empire-across-empires-fighting-on-three-fronts)) | The bishops after Constantine, the Tibetan lamas |
| Monasteries | Temples, Scripture | Writing | Houses that hold land, keep books and skills through a collapse and spread techs | The *vihara* networks, Benedict's rule (~529) |
| Tithe | Hierarchy | Census and tax | The clergy takes a share of output: its power up, the realm's down | The Carolingian tithe (779), *zakat* collected by the state |
| Pilgrimage | A [holy site](#holy-sites); followers in several realms | Roads | `modify trade_volume +` along the routes; pilgrims carry the seat's version home (`modify drift −`) | The Hajj, Bodh Gaya, Santiago |

- [ ] **Steps spread between faiths by contact,** the way techs do and along the same contact: a faith meeting one that
  has missions or monasteries earns them sooner (both were copied along the Silk Road). Each step still needs its own
  standing and tech.
- [ ] **Techs gate steps, never the faith's leanings.** A core tech decides whether a step can work in a barony's realm,
  so a realm can't hold a step its techs can't carry. Trained memory (Keepers) was a habit everywhere, not an invention
  with a date and a place, so it needs only a chiefdom.
- [ ] **The tech graph shows the steps** in a Religion lane of their own, marked as earned by a faith, not learned by a
  people.

## Where faiths start

**Decided 2026-11-26.** Each starting forager culture ([cultures](../cultures/README.md#where-cultures-start)) is seeded
with **its own folk faith**, at the same places, with no steps (no keepers), so it drifts fast. There's no world faith to split and
no separate grid of faiths. Bigger faiths form later as they earn [steps](#steps-earned-over-time): peoples mix, chiefdoms train keepers,
writing and a clergy hold a faith together. A barony's faith shares start equal to its culture shares.

### A folk faith moves with its people (decided 2026-12-02)

- [ ] **A faith with no steps follows its culture.** In each barony, a stepless faith's share moves with the share of
  the culture that holds it: where the people spreads, settles or migrates, its folk faith comes along; where the
  people is assimilated, the folk faith fades with it. The faith's own pulls (the ruler's, trade's) still act on top,
  so a folk faith can still be lost to a bigger faith while its people stays.
- [ ] **A new people takes its folk faith with it.** When a culture's version becomes a people of its own
  ([ethnogenesis](../cultures/README.md#ethnogenesis-when-a-version-becomes-a-people)), the folk faith it holds splits
  the same way, so a new people gets its own folk faith, a daughter of the old one.
- [ ] **Keepers cut the tie.** From its first step on, a faith moves only by its own pulls, and parts ways with its
  people: it can outlive them, and win others.
- [ ] **Why:** a folk faith has no one to carry it but its people (Whitehouse's imagistic mode: rites that bind one
  group, with no specialists to take them further). A faith travels apart from its people only once someone keeps it.

## How a faith spreads

- **Along trade routes.** Merchants carry it first: Buddhism on the Silk Road, Islam across the Indian Ocean and the
  Sahara. Uses the same contact as tech spread.
- **From the top.** A ruler converts (for an alliance, for trade, for a clergy that crowns him) and the realm follows
  slowly, the court and towns first, the countryside last. Clovis, Vladimir of Kiev, Ashoka. How hard it follows is
  [the ruler's pull](#the-rulers-pull-grip-and-zeal-decided-2026-11-29), below.
- **By conquest,** but the conquered often stay as they are and the conquerors convert instead (the Mongols in Persia
  and China): the same culture drift that runs for cultures.
- **By migration,** with a people.

Each barony holds **shares** of faiths rather than one, so conversion can be slow and a frontier can be mixed.

### The ruler's pull: grip and zeal (decided 2026-11-29)

A ruler can change a realm's **official** faith within a lifetime; what its people believe follows over generations,
and only as hard as he pushes and as firmly as he holds the land.

- **Official in a lifetime:** Rus baptised by Vladimir's order (988), Poland under Mieszko (966), Iceland by an assembly
  vote (1000); England's official faith changed four times in about 25 years (Henry, Edward, Mary, Elizabeth).
- **Believed over generations:** after England's switches, parish practice lagged the law by decades (Eamon Duffy,
  *The Stripping of the Altars*, 1992). Under the caliphates most of Iran converted over two to three centuries
  (Richard Bulliet's conversion curve, 1979), partly because rulers didn't want to lose the tax non-Muslims paid.
- **Often not pushed at all:** the Ottomans ruled a Christian majority in the Balkans for centuries, the Mughals a
  Hindu one; Akbar's court mixed faiths on purpose.
- **Decided by whoever really holds the land:** a centralised king carries his lands with him (Henry's barons had no
  say); in a loose realm the middle tier decides (in the Holy Roman Empire the emperor stayed Catholic, but the princes
  chose for their own lands, made law at Augsburg in 1555: *cuius regio, eius religio*); a baron alone can shelter a
  preacher, no more.

**The official faith needs no field of its own.** It is the ruler's faith: [mismatch](../realms/stability/factors.md#mismatch)
already reads it against the people's shares, and conviction's `faith_age` already counts from the day the realm took
it. The lag is the shares moving slowly towards it, which is what calms or angers a realm in the meantime.

**The pull.** Each ruler in a barony's chain (its holder, his liege, and on up) pulls its shares towards his own faith,
once a year, the way [assimilation](../cultures/README.md#what-slows-and-pulls) moves culture shares:

```
weight_r = TIER_W[tier_r] × Π grip(links from the barony up to r)       // the holder's own link counts 1
zeal_r   = TOLERANT_PULL + (1 − TOLERANT_PULL) × (1 − exclusivity_r)/2   // the ruler's faith's Exclusivity axis
w_f      = share_f × (1 + W_RULER × Σ_{r of faith f} weight_r × zeal_r
                        + preach_f(b))                                    // the clergy's own pull (below; 0 without the clergy module)
share_f += CONVERT × (1 + W_TOWN_CONV × town_b) × (w_f / Σ_f w_f − share_f)
```

- **Grip** is the core's measure of how firmly a lord holds a vassal: the link's tenure times a falloff past the reach
  ([structures](../cultures/structures.md#grip-how-firmly-a-link-holds-decided-2026-11-29)). Multiplied up the chain,
  it reaches a village almost whole through appointed governors and barely through tributaries.
- **The tier weight** makes a baron's own faith count little and a king's much: `TIER_W` rises with the title ladder.
  So a strong king decides for his realm, and where the links to him are loose (inherited, then elected) the duke or
  prince between carries more than the emperor above. Augsburg's patchwork comes out of the weights; no rule names it.
- **Zeal:** an exclusive faith with a strong clergy pushes hard; a tolerant one pushes at `TOLERANT_PULL` (~0.1) of
  that, so its rulers govern other faiths for centuries. Conviction already polices drift under an exclusive faith
  ([schisms](#schisms-two-roads)); it doesn't enter here a second time.
- **Towns first, the countryside last:** conversion runs faster where the jobs group is large (`town_b`, its share of
  the barony's people), the court's and the market's people.
- **Off** (no religion module): one faith everywhere, nothing to pull. Without the clergy module `preach_f = 0`.
- Knobs, placeholders with ranges in `pack.tsv`: `TIER_W` (per tier), `TOLERANT_PULL`, `W_RULER`,
  `CONVERT`, `W_TOWN_CONV`. Tuned by the [scorecard](../engine/scorecard.md) against how long a realm's people take to
  share its ruler's faith (generations, not years), never against particular Earth faiths.
- Not chosen: a fixed strong weight for religion and a weak one for culture (it would make every ruler a Vladimir;
  most weren't), and a separate official-faith field (the ruler's faith already is one).

### The clergy's own pull (decided 2026-11-29)

The clergy converts on its own, not only through the ruler. A first draft had it only as a booster on the ruler's zeal
(`× (1 + W_CLERGY × clergy_r)`), so its priests did nothing where no ruler of the faith pushed. History has them
working in three places the ruler's pull can't reach:

- **Ahead of the ruler.** Missionaries convert people before any king does, and the king is often last: Patrick in
  Ireland (5th century) with no king behind him, Ansgar in Scandinavia (from 829) a century before its kings were
  baptised, the Sufi orders in Anatolia, Bengal and Indonesia, Buddhist monks into Han China along the Silk Road.
- **After the ruler.** Once a king converts, bishops, parishes and monasteries turn the countryside over generations.
  They are the lag behind the official faith ([above](#the-rulers-pull-grip-and-zeal-decided-2026-11-29)), and what
  closes it.
- **Against the ruler.** A clergy keeps a faith alive under a ruler of another: Catholic priests in Elizabeth's England,
  the Orthodox monasteries under the Ottomans, Nestorian churches under the caliphs.

```
presence_f(b) = min(1, Σ_{houses h of f} size_h × fall(days from h to b))   // the clergy's houses, by travel days
backing_f(b)  = the share of b's rulers' weight (TIER_W × Π grip) that keeps faith f   // courtShare, as for culture
preach_f(b)   = W_PREACH × (1 + W_MISSION × missionary_f) × presence_f(b) × (1 + W_PATRON × backing_f(b))
```

- **Houses** are the clergy's places: its seat, temples, monasteries and mission posts, each in a barony. `fall` is the
  same falloff past the reach as grip's ([structures](../cultures/structures.md#grip-how-firmly-a-link-holds-decided-2026-11-29)),
  so a house works on its neighbourhood, not the whole realm.
- **Its own chain, not the ruler's.** Presence runs by distance from the houses, so it works under a ruler of another
  faith too, only without his backing: weaker, never nothing.
- **The ruler is a patron.** A ruler of the faith multiplies the clergy's pull (`W_PATRON`): he grants it land, protects
  it, builds it houses. That is what the old booster term was trying to say.
- **Missions** (a step, [the table](#steps-earned-over-time)) raises the pull, and lets the clergy found mission posts beyond
  its own realms (along trade routes); without it, houses are founded only where a ruler of the faith holds the land.
- **A hostile ruler can close houses**, an action for later: Tang China against the Buddhist monasteries (845), the
  Dissolution in England (1536–1541).
- Knobs: `W_PREACH`, `W_MISSION`, `W_PATRON`. Where the houses go (which barony, why there): [sites](../realms/sites.md#the-clergys-houses).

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
actions and its faith's steps, and core techs decide when each can happen, so its acts never run ahead of the world
it lives in.

| Action | Needs (in the seat's realm) | Earth |
|---|---|---|
| Hold a council | Writing, roads (bishops travel; the ruling is written down) | Nicaea, 325 |
| Found a military order | Any walls (Palisade and rampart or better), and a holy-war frontier or rich temple estates under a weak overlord | Shaolin, 621; the ribāṭs, 8th century; the Templars, 1119 |
| Hold monastic lands that keep books through a collapse | The Monasteries step, writing | The Buddhist *vihara* networks; Benedict's rule, ~529 |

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
- [ ] **Experience.** Monasteries and the Keepers and Scripture steps' schools add Scholarship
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
- [ ] **A call across realms** (needs the clergy module and the Hierarchy step). The clergy picks a target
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
- `TIER_W`, `TOLERANT_PULL`, `W_RULER`, `CONVERT`, `W_TOWN_CONV` ([the ruler's pull](#the-rulers-pull-grip-and-zeal-decided-2026-11-29)), `W_PREACH`, `W_MISSION`, `W_PATRON` ([the clergy's own pull](#the-clergys-own-pull-decided-2026-11-29)) and `GAP_CUT` ([a culture line](#doctrine-axes)); `TENURE_GRIP` in [structures](../cultures/structures.md#grip-how-firmly-a-link-holds-decided-2026-11-29).
