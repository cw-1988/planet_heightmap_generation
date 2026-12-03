# Maps and the globe

The globe is the product. These defaults decide how every world looks in every tool.

## The globe’s defaults

- **Light:** atlas light, a soft light from the upper left (the side the relief is shaded from), never dark. The face does not go flat and nothing falls into night. A day-and-night sun is an option for later, not the default.
- **Relief under every colour:** gentle. Shade thematic colours by `1 + ½ × (shade − 1)`, about 72–112 % of the colour, in every tool. (Evolution shades them fully today, which darkens the classes; Generate draws Köppen and climate flat.)
- **The quiet sea:** every land-only layer sits on `map-sea`, shaded gently by the sea floor. Layers that live at sea (rain, currents) keep their own sea.
- **Nothing here:** land with nothing to show is `map-paper`; ice is `map-ice`; lakes `map-lake`.
- **Around the globe:** the stage follows the page theme (`desk`: paper by day, navy at night). Black space with stars (`stage-space`) is an option, never the default.
- **Air:** a thin rim of `map-air`. No heavy glow.
- **Lines:** the 30° graticule in `map-grid`; the equator and tropics dashed in `map-tropics`, optional and useful in Climate; the degree ring in `gold` at home zoom, and the same in a map's frame: ticks where the grid lines meet the globe's edge or leave the map's outline, their degrees every 30° in `meta` beside them (`muted`; on the map itself, `map-label` over `map-halo`), always in step with the grid as the view turns, pans and zooms; a map zoomed past the view framed at the view's edge, matted in `desk`.
- **Names:** `map-land`, `map-sea`, `map-range`, white with `map-halo`.
- **Pins:** numbered, `pin-fill` and `pin-ink`, an open pin filled; a founder’s ring in `pin-founder`; a crop’s home ◆.
- Flat maps use the same colours and relief, with no globe light.

## Colour by job

Every map mode answers one question. The question picks the colours.

| The question | The rule | Examples | Palette |
|---|---|---|---|
| A standard exists | Use it exactly. Never restyle a standard. | Köppen (Beck et al. 2018), Relief and the other height palettes, Satellite, Rocks after the geological map’s families | `koppen-*`; the height and rock tables in code |
| How much | One hue, pale to dark. More than one hue only when the neighbours are kin. | Crop variety, people, one metal’s richness, when farming came, rain | `ramp-variety-*`, `ramp-came-*`, `rain-*` |
| Which side | Two hues and a quiet middle at the line that matters. | Temperature around 0 °C, pressure around 1012 hPa, currents | `temp-*`, `pressure-*` |
| Which kind | At most eight hues on screen; a family gets one. Members are words. | Staple food, ore families, animals, hearths | `staple-*`, `ore-*`, `cat-1` … `cat-8` |
| Where | Marks, not colour. | Hearths, districts, pinned places, a crop’s home, rivers, isochrones | pins, ◆, thin lines |

**Never generate hues.** No ±14° turns per crop, no cycling a palette. When there are more kinds than eight, colour the families and let the legend, the readout and the finder name the members. A picked member takes the spotlight: it lights up in its family’s hue, in strength, and everything else goes quiet.

**Patterns keep one meaning each.**

- Stripes: a second answer nearly as good (a place whose second staple does nearly as well), or a second owner with a claim. Generate's history overlay gives every free realm a flag instead: its field the realm's colour, a second of the realms' ten drawn over it in one of sixteen patterns (lines across, down and on both diagonals, a grid, a diagonal grid, dots, rings, checks, lozenges, waves and zigzags each across and down, plus and saltire marks), so that realms whose colours read alike still differ; neighbours keep clear of each other's patterns and second colours, look-alike pairs first. A flag is kept for the realm's life. Cells 40 km and a third of each in the second colour by default, both set on the History card, which also turns the patterns off; a pattern finer than a few pixels fades to the two colours' mix; in `v2/js/app/history-glsl.js`. While the history's culture module runs the flags give way to peoples: colour the realm, pattern the people, tone on tone (the pattern a darker shade, 45 %, of the realm's own colour, never a second colour, which would read as a second realm), twelve of the sixteen laid on the ground (waves and zigzags left out, as across a globe they read as lines), in six pairs (dots and rings, checks and lozenges, plus and saltire marks, the two grids, lines across and down, the two diagonals), a new people taking the pair fewest peoples have so lines are no commoner than shapes, so a people runs on unbroken under several realms; touching peoples never share one, and a daughter people takes the other of its parent's pair. Only the peoples are outlined, thin (1.5 px): realms and vassals get no line, as their colours already part them, save a 1.5 px hairline where two realms of one colour touch. Every line is one plain colour, `pin-ink` by default, never a darker shade of the realm's (a border in the realm's colour read as part of the realm); the card lets a person pick its colour and opacity. The History card's Layers picks Cultures or None, and its census shows each large people's pattern as a swatch in the text's ink, so the pattern is never alone.
- Hatching: a barrier (the fly belt). Don’t also hatch “could grow but hasn’t arrived”; leave that pale.
- Stipple (`map-stipple` on `map-paper`): lived off the wild, not farmed.
- A picked realm (the History card's Biggest name, clicked): outlined all round in `map-pick`, white, 3 px (the card's **Picked realm** foldout changes its width, opacity and colour), over every other line and the overlay's opacity, so it stands out from the ink lines and from all ten realm and people colours. A second click clears it.

**The realms' ten, the one exception to eight hues.** Generate's History overlay colours each free realm with the eight and then `realm-9` orchid `#BA48DE` and `realm-10` indigo `#483FD5`, searched for as the two that sit farthest from the eight within the light band and no stronger than OKLCH chroma 0.23. A third that clears the floors doesn't exist at that strength. Hundreds of realms meet there, and eight left too many look-alikes next door (owner, 2026-11-28). It holds because a graph colouring keeps neighbours apart, borders are ink lines, and the card names any realm. Nowhere else.

**The categorical eight** (`cat-1` … `cat-8`): ochre, teal, brick, periwinkle, olive, plum, sea blue, rose. Assign in order for invented kinds (hearths 1–8, animals). Generate's paint layer colours its characters by family: hilly `cat-1`, swamp `cat-2`, mountainous `cat-3`, lakeland `cat-4`, flat `cat-5`, plateau and rifted `cat-6`, the sea family (archipelago, shallow sea, ocean) `cat-7`, volcanic `cat-8`; the hover card names the member. Generate's States view (a fork addition) coloured its states with the eight and marked each place's reasons with badges, a resource's in its own colour (`res-*` in `tokens.css`, `.why-is-<name>` in `styles.css`); it was removed on 2026-11-30, when the realms' history replaced it, and its full rules are in this file's git history. Generate's Regions switch marks what lives wild in each region with the same badges, one per species, coloured by family: staples `cat-5`, trade crops `cat-1`, tamable animals `cat-7`, game `cat-2`, dangers `cat-3` (`.life-*` in `styles.css`), the kind drawn inside, the name shown above a badge hovered or tapped (`.life-tip`), never colour alone.

**Ore families** (in the code: `ORE_FAMILIES`, `v2/js/geology/deposits.js`): `ore-alloy` (iron, nickel, platinum and chromium), `ore-base` (copper, tin, lead and zinc, aluminium), `ore-precious` (gold, silver, diamonds), `ore-salt`. They pass every check (21.1 / 8.2). Three views: by family; worth mining (moderate or richer only); one metal at a time, in its family’s colour, richness by strength (Poor, Moderate, Rich), its richest districts numbered.

**Staple food:** `staple-paddy`, `staple-cool`, `staple-warm`, `staple-roots`, `staple-livestock`, `staple-fish`, `staple-tree`, and wild foods as stipple. Paler where it feeds less well; striped where a second does nearly as well. These keep the Food view’s own hue choices, tuned to pass (16.7 / 7.5, with labels).

## Legends, readouts and finders

- **The legend card** holds at most eight rows: swatch, name, share. Members fold inside their row as words; a finder lists every item; settings sit in one folded line at the foot. Never a chip per item.
- **The readout** names everything at one place, richest first, with the view’s own labels and real values. It carries what the colours leave out.
- **The finder** searches every item a view knows (“Find a crop: 208 of 245 grow on Arden”); one the world doesn’t grow says why.
- **Pinned places** list the user’s pins under the map: number, class swatch, name, where, the values for the view.

## Adding a map mode

1. Name its question: a standard, how much, which side, which kind, or where.
2. If a standard exists, use it and stop.
3. Draw from the palettes above, in their fixed order.
4. Keep the map to eight hues; group the rest into families with a spotlight.
5. Put the rest in words: readout, legend rows, finder.
6. Check it: every pair through the colour check (on a map any two colours can touch), then look at it on the globe, on paper and at night.

## Checked, not eyeballed

| Palette | Colours | Closest pair (normal) | Colour-blind | Verdict |
|---|---|---|---|---|
| Ores before (all metals) | 11 | 5.0, copper and aluminium | 3.6 | Fails |
| Ore families | 4 | 21.1, precious and base | 8.2 | Passes |
| Staples before | 8 | 8.6, warm grains and tree crops | 3.2 | Fails |
| Staples, tuned | 7 + stipple | 16.7, tree crops and warm grains | 7.5 | Passes with labels |
| The categorical eight | 8 | 15.6, olive and ochre | 7.2 | Passes with labels |
| The realms (the eight + `realm-9` orchid, `realm-10` indigo) | 10 | 15.1, indigo and plum | 6.0, indigo and orchid | Passes with labels; History overlay only |

The floor is 15 for normal sight and 8 for colour-blind readers (6 to 8 allowed when labels back it up), measured over every pair.
