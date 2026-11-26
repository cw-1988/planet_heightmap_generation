# Climate shocks: volcanic winters and slow swings

Part of the [empire history design](../README.md). Status: **first ideas, 2026-11-25.** Decided: both go in; both are
cheap because neither reruns the climate.

> **Module:** climate shocks. **When absent:** no volcanic winters or cold centuries. See [modules](../modules.md).

The climate layer is a fixed average: no bad years and no warm or cold centuries. History needs both, because some of
its biggest turns came from outside any society. The two Earth cases this file is built on:

- **536 and after.** Eruptions in early 536 (probably at high northern latitudes, the volcano still debated) and around
  539–540 dimmed the sun for a year and gave the coldest decade of the last two thousand years (European summers
  ~1.5–2.5 °C cooler). Famine, then Justinian's plague in 541; the cold lasted to ~660 (the **Late Antique Little Ice
  Age**, Büntgen and others 2016), with debated links to the Avar and Slavic migrations, the Turkic khaganate and the
  exhaustion of Rome and Persia before the 630s.
- **The 1300s.** The warm Medieval Climate Anomaly (~950–1250) let farming climb onto poor, high and wet land; then
  eruptions (Samalas on Lombok, 1257, among the largest in thousands of years), a quiet sun (the Wolf Minimum) and North
  Atlantic feedbacks began the **Little Ice Age**. Northern Europe's Great Famine (1315–1317) and a cattle plague hit a
  full continent; the Black Death followed. In China: floods and famine under the Yuan, the Red Turbans, the Ming.

These are the outside shocks in the debate around [structural-demographic
theory](../realms/stability/order.md#structural-demographic-theory): a full land makes a society fragile, a shock breaks it.
The simulation runs both, so a world can show either reading.

## Volcanic winters

### Where eruptions come from: the world's own volcanoes

The world already knows its volcanoes, so an eruption has a place and a cause:

| Source | From | Kind of eruption | Earth |
|---|---|---|---|
| Arc volcanoes | Subduction margins (Andean belts, island arcs) | Explosive, sulphur-rich: the big climate makers | Samalas 1257, Tambora 1815, Pinatubo 1991 |
| Hotspots | A plume under the plate now (the young end of a hotspot track) | Mostly lava flows; a hotspot on a rift can pour out sulphur | Laki 1783, Eldgjá ~939 (Iceland) |
| Rifts | Active rifts | Mostly small | East African Rift |

Each active volcano gets a yearly chance of a big eruption, weighted by its kind. What matters for climate is the
**sulphur** reaching the stratosphere, not just the size of the blast (Laki was modest in size and huge in sulphur).

**Counted as sources, not cones (decided 2026-11-26).** Single cones depend on the Detail slider, and Generate's
present-day world keeps no eruption ages, so the world counts what it does have, read once:

- [ ] **Arcs by trench length:** the km of present subducting boundary, weighted by its subduction factor. The arc rate
  is Earth's × (that length / Earth's ~55,000 km of trenches); each eruption picks its place along it, so it has a site
  to name.
- [ ] **Hotspots by count:** one source each, at the young end of its chain; Earth has ~40–50 (Courtillot and others,
  2003, list 49).
- [ ] **Rifts by length,** at a low rate, mostly small eruptions.
- [ ] Km and counts, so scale invariant; Earth comes out at Earth's ice-core rates by construction. Not chosen: counting
  cones (changes with Detail; no ages to filter by).

### Where the cooling goes

- **Latitude decides the reach.** A tropical eruption's haze spreads over both hemispheres; a high-latitude one stays in
  its own. So a world whose arcs sit near the equator gets world-wide winters, and one whose arcs sit far north gets
  northern ones. That's a cause the world can trace.
- **Strength and length:** a summer cooling of ~0.5–2 °C, strongest the first year and fading over 2–4 years. Eruptions
  a few years apart stack (536 + 540), which is what turns a bad year into a bad decade.
- **The monsoon weakens** after big eruptions (Laki and Tambora were followed by failed monsoons and a low Nile), so dry
  margins suffer too, not only cold ones. Not a rule of its own: it falls out of the
  [rain belt's shift](#the-rain-channel-the-rain-belt-leans-to-the-warmer-hemisphere-decided-2026-11-26) when an
  eruption cools one hemisphere.

### What it does

- **Harvests:** the hit to a barony's yield depends on how close it farms to its limit: cool, high and wet land near the
  edge of its crops' growing season fails first; land in the middle of its range shrugs it off. That's from the farming
  layer and the climate's growing season, so no new climate is needed.
- **Near the volcano:** ash buries fields and kills people within reach; in the long run the ash makes rich soil.
- **Downstream:** [famine](../realms/stability/factors.md#famine) and a sinking mood, hungry people for the [disease
  layer](../disease/README.md) (and rodent booms), people on the move (steppe peoples pushed by bad grass), and a higher
  chance of a prophet banner after disaster.

### Rates (Earth benchmark)

Ice cores (Sigl and others 2015; Toohey and Sigl's eVolv2k record, 2017) give Earth's rates: a 1991 Pinatubo-sized
eruption every few decades, one that cools the world for a few years (Tambora, Samalas) a few times per thousand years.
The pack holds per-year rates with ranges, scaled by how many active arcs and hotspots the world has: a world with more
subduction gets more eruptions.

### Supereruptions: the long tail of one roll (decided 2026-11-26)

- [ ] **No special rule.** Eruption sulphur follows one size distribution with a long tail; its top end is set to the
  recent estimate of supereruptions, about one in 17,000 years (range ~5,000–48,000; Rougier and others, 2018), scaled
  by the world's sources. Over an ~11,500-year history about half of Earth-like worlds see one.
- [ ] **Where:** only arcs on continental crust and hotspots under continents (Toba, ~74,000 years ago; Yellowstone).
- [ ] **What it does** is the rules above: cooling follows the sulphur through a **saturating curve** (more sulphur
  makes bigger particles that dim the sun less per tonne; Timmreck and others, 2010), so a few degrees for a few
  years, not a decade-long ice age; the ash radius grows with size, so the region around it is ruined. The Toba
  bottleneck idea is largely rejected: people at Pinnacle Point lived through it (Smith and others, 2018), and Lake
  Malawi shows no long winter.
- [ ] Not chosen: leaving them out (cuts the tail by hand), or a scripted catastrophe (against the evidence).

## Slow swings

### What it is

A world-wide temperature offset that wanders over centuries: warm periods and cold ones of about ±0.5–1 °C (the size of
the swing from the Medieval Climate Anomaly to the Little Ice Age in the northern hemisphere, from the PAGES 2k
reconstructions). Built from:

- a slow random walk (ocean and ice feedbacks: periods of a few centuries),
- quiet-sun spells (rolled, decades to a century long),
- the volcanic winters above, whose clusters pull the curve down.

### The rain channel: the rain belt leans to the warmer hemisphere (decided 2026-11-26)

Wet and dry centuries along the monsoon margins, in the first version, from a cause rather than a second random walk.
Without it only cold margins ever break: no Maya Terminal Classic drought (~800–950), no Angkor in the 1300s–1400s, no
Ancestral Puebloan drought (1276–1299), no 4.2-kiloyear event (~2200 BCE, debated).

- [ ] **The swing runs per hemisphere:** mostly shared, with a part of its own in each (`HEMI_SHARE`). A high-latitude
  eruption already cools only its own hemisphere.
- [ ] **The tropical rain belt shifts towards the warmer hemisphere,** by `ITCZ_SHIFT` per °C of difference: the cooler
  side's monsoon margins dry, the warmer side's get wetter. The theory: Schneider, Bischoff and Haug (2014); the Cariaco
  Basin record of its southward move in the Little Ice Age (Haug and others, 2001).
- [ ] **A small rain-only wobble** (`RAIN_NOISE`, decades long) stands in for ocean cycles such as El Niño, so a drought
  can come without a temperature swing.
- [ ] **What it does:** it shifts each barony's growing-season rain and recomputes only the yields, as the temperature
  swing does. Baronies farming near their crops' rain limit fail first; land filled in a wet century breaks in a dry
  one. Nothing reruns the climate.
- [ ] Not chosen: rain later (no megadroughts), or rain as its own random walk (droughts with no cause the world can
  trace, and the volcanic monsoon failure as a separate rule).

### What it does

It doesn't rerun the climate. It shifts each barony's **growing season** by the offset and recomputes only the yields:

- In a **warm** period, farming climbs onto high, cool and northern land, population grows into it (the long squeeze of
  Turchin's cycle sets up).
- In a **cold** period, that marginal land fails first: famine, abandonment, people moving down and south. A land filled
  in a warm century is the one that breaks in a cold one, which is how the outside shock and the inside squeeze meet.
- Sea ice and passes: a cold period can close northern sea routes and high passes (Norse Greenland, debated how much).

## Rules

- **Per year, sampled inside a tick** (see [stability's rules](../realms/stability/README.md#rules-for-every-factor)): a
  50-year tick rolls the eruptions inside it and steps the swing year by year (cheap: one number per year).
- **From the seed.** Every eruption and swing comes from the world's seed, so a shared world replays the same history.
- **Shown on the timeline:** eruptions as marks (the volcano named on the globe), the swing as a thin curve under the
  timeline, so a famine can be traced to its cause.

## Still open

- Nothing left to decide; the rates and ranges go in the pack.
