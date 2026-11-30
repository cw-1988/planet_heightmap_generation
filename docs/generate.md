# Generate

**A planet in seconds, shaped by hand:** [orogen.studio/generate](https://orogen.studio/generate)

Set the continents, plates and climate with sliders, then reshape any plate you don't like. Every planet comes with the
full seasonal climate (wind, ocean currents, rain, Köppen zones) and a planet code that rebuilds it exactly. Of the
Studio's tools it is the fastest and the most phone-friendly; its profile is in [VISION.md](../VISION.md#the-tools).

The view (the layer tabs, the map projections), the climate and the export panel are shared by every tool: see
[shared.md](shared.md). Back to the [README](../README.md).

## Building a planet

Click **Build new world** to create a new random planet. The button's label says what it will do, from what you've adjusted:
- **Build new world** — generates a fresh planet with a new random seed
- **Rebuild** — re-renders the current planet at a new detail/roughness level without changing continent shapes
- **Regenerate** — creates new tectonic plates when the Plates or Continents slider has changed

## Sharing planets

Every generated planet produces a **planet code** (shown below the Build button) that encodes the random seed, all slider values, and any plate edits. The seed is one of 2,147,483,646 (0 to 2,147,483,645: each its own world — the seeded generator's every starting state; before 2026-10 new planets drew from the first 16.7 million, whose codes read as they always did). An unedited planet is 22 characters; plate edits (applied via Rebuild) extend the code to include the toggled plates, and the paint layer follows a `_` (a version digit, then each stroke: its character, its width and its line on a ~5 km grid; see [Paint layer](#paint-layer)). Codes from before 2026-11 may carry plate-wide characters after a `~` (four characters a piece: its index, the character and the level); they still open as they were made, but nothing makes new ones. Older codes (13–21 characters) from previous versions are still supported — missing sliders default to their current default values. To share a planet:

- **Copy** the code with the copy button and send it to someone
- **Load** a code by pasting it into the planet code field and clicking Load (or pressing Enter). The Load button lights up in the accent when a new code is ready to apply.
- **URL sharing** — the code is also stored in the URL hash (e.g. `#a7f3kq9xp2b`), so you can share the full URL directly (`orogen.studio/generate#…`; a link from before Generate moved there, `orogen.studio/#…`, is sent on to it by the home page). Opening a URL with a valid hash auto-loads that planet, including any plate edits. The hash names a world from the moment its build begins, so reloading mid-build builds that world again. A world that finished before in this browser opens from the [world cache](world-cache.md#generate) in a second or two instead of being built again.

## Controls

### Shape your world

Core world parameters that control the planet's structure (changing these requires a full rebuild):

| Control | Range | Default | Description |
|---------|-------|---------|-------------|
| Detail | 5,000 – 10,000,000, 20 stops ~1.5× apart, ending at what the machine's memory holds ([detail-stops.md](detail-stops.md)) | 180,000 | Number of Voronoi cells on the sphere. Only affects rendering resolution — continent shapes are stable across detail levels (generated on a fixed ~20K reference grid) |
| Irregularity | 0 – 1 | 0.75 | Randomization of Fibonacci point positions |
| Plates | 4 – 120 | 80 | Number of tectonic plates |
| Continents | 1 – 10 | 4 | Target number of separate landmasses |
| Roughness | 0 – 0.5 | 0.40 | Fractal noise magnitude for terrain roughness |
| Continent size variety | 0 – 1 | 0.35 | How much continent sizes vary — 0 keeps continents similar in size, 1 allows a mix of large and small landmasses |
| Land coverage | 0 – 1 | 0.3 | Percentage of the planet covered by land. Low values create ocean worlds, high values create large continents whose interiors, far from the sea, are drier |

### Terrain sculpting

Knobs on the ground drawn from the present-day world (collapsed by default). They do not rebuild the world: adjusting any
slider lights up **Reapply**, which draws the ground again from the same plates and past, then finishes it again. At their
defaults the ground is drawn exactly as Evolution draws its own (`v2/js/present/knobs.js`).

| Control | Range | Default | What it scales |
|---------|-------|---------|-------------|
| Terrain warp | 0 – 1 | 0.75 | How far the records are read off-place: the organic wander of coasts and belts |
| Smoothing | 0 – 1 | 0.10 | Wear: crests spread wider and lower (the same bulk) |
| Glacial erosion | 0 – 1 | 0.50 | How far fjords reach up their valleys (the finish's ice age carves its own) |
| Hydraulic erosion | 0 – 1 | 0.50 | How long the rivers work: the first picture's carve and the finish's, by the climate's runoff |
| Thermal erosion | 0 – 1 | 0.10 | The valley sides' critical slope: more, gentler talus-softened slopes |
| Ridge sharpening | 0 – 1 | 0.50 | The parallel ridges, the ridge noise and the crests' ruggedness |

Roughness (in Shape your world) scales the hills, the coast's bays and the fine relief.

### Climate

| Control | Range | Default | Description |
|---------|-------|---------|-------------|
| Temperature | -30 – 30 W/m² | 0 | Warms or cools the whole planet. The value is the change in the heat its air holds in — a radiative forcing in the energy balance, in W/m². Snow, sea ice and ice sheets amplify a cooling far more than a warming: on Earth −10 cools the planet ≈ 8 °C and +10 warms it ≈ 6 °C, and past −20 the ice runs away — sea ice on a quarter of the sea at −20, a snowball planet by −28 to −30. The winds and currents shift with them, and warmer seas evaporate more, so a warm world is wetter and a cold one drier |
| Precipitation | -1 – 1 | 0 | The pace of the water cycle (±50 %): evaporation from the seas and land scaled, so about that much more or less rain overall — where it falls still follows the winds and mountains |
| Lakes | -1 – 1 | 0 | How readily the land's hollows hold water, from none to a lake district (the rain stays Precipitation's): [lakes-slider.md](lakes-slider.md) |
| Small lakes | -1 – 1 | 0 | The lakes too small for the mesh, where science puts them (glacial lowland, tundra, floodplains, wet flats), from none to a lake district: [small-lakes.md](small-lakes.md) |

Releasing any of them finishes the planet again (the ground stays): its rivers, lakes, ice, Satellite view, rocks and
food all follow. The panel stays live during a build; the button reads Cancel build, which stops it and leaves the world
shown before, and a change in the panel turns it into Rebuild, which restarts the build: [mid-build-rebuild.md](mid-build-rebuild.md). Lakes set is kept in the planet code (23 characters; at ±0 the code is the 22-character one as before).

### Look

How the rivers and beaches are drawn, at once on every view (`js/look-panel.js`; the owner, 2026-11-29). Each starts
at its value in `v2/js/view/look-config.js`; a change is remembered by this browser (`localStorage`
`orogen.generate.look`, only the values that differ from the config; a value that no longer fits its slider is dropped).

| Control | Range | Default | Description |
|---------|-------|---------|-------------|
| River branches | Few – Many | Many | Which rivers are drawn: those carrying at least 150, 80, 40, 20 or 8 m³/s (`riverQ`). Applies when the slider is let go |
| River width | ×0.1 – ×2 | ×0.6 | How thick the rivers' lines are drawn, × as made |
| Beach width | ×0 – ×3 | ×1 | How far the beach eats into the land where a coast has one (60 m calm … 240 m exposed at ×1) |
| Beach opacity | 0 – 100 % | 60 % | How strongly the beach's sand shows |
| Beach side | Sea – Land | Land | Which side of the shore the beach lies on |

River branches was once the view strip's Few / Normal / Many choice (150 / 40 / 8 m³/s); it was taken out of the
strip, with Many the config's default, the owner 2026-11-29.

### Inspect (advanced)

A folded section at the foot of the sidebar: **The world's past**, per region — Sea-floor age, Mountain belts by kind,
Mountain belts by age, Cratons. **None** returns to the tab shown.

## Tutorial & Help

A five-step tutorial modal introduces the tool on first visit (auto-shown via `localStorage`). It covers planet generation, slider controls, interactive editing, visualization, saving/sharing via planet codes, and map export. A **?** help button in the top-right corner reopens the tutorial at any time. The modal can be dismissed with the close button, backdrop click, Escape key, or the "Get started" button on the final step.

A **What's New** modal is shown once per release to returning users (those who have already dismissed the tutorial). It highlights new features, changes, and a heads-up when saved links, planet codes or planet files give a different world, with the address where the previous version still opens them. The modal uses a versioned `localStorage` flag (`wo-whatsnew-seen`) — bump the `VERSION` constant in `whatsNew()` (`js/main.js`) to trigger it again on the next release.

## Interaction

| Action | Desktop | Mobile |
|--------|---------|--------|
| Rotate globe / pan map | Drag | Drag (one finger) |
| Zoom | Scroll wheel (past the picture's own pixels, the detail finer than the mesh is drawn in tiles) | Pinch with two fingers |
| What is here | Hover | Tap |
| Mark a piece for reshaping | Ctrl-click it (Cmd-click on a Mac; the piece under the pointer lights while Ctrl is held) | Tap the edit button (pencil), then tap pieces |
| Undo a pending piece | Ctrl-click it again | Tap it again |
| Apply pending edits | Click the Rebuild button | Tap the Rebuild button |
| Cancel all pending edits | Press Escape | — |

The hover card reads as Evolution's (`v2/js/view/planet-view.js` readoutLines), with Generate's own lines first: the piece
(land or ocean, and what Ctrl-click would do), the plate it rides (its number and speed here) and its crust (an ocean
floor's age, a belt and when it was last active, a shield, a flood basalt). Then the height, the river (its flow, its year
and its floods) or lake, the place, and the layer's own — the climate, the rock and its record, the deposits or the age's
resources and the district's story, or the land's food. Over every view, as on the old page: the piece under the pointer
lightens while Ctrl (⌘) is held, and each pending piece is tinted by what it will become — green to rise as land, blue to
sink — with the ground showing through, to its own outline, drawn by the globe's shader at once at any zoom:
[plate-edit-tint.md](plate-edit-tint.md). The hover card steps up over the
Rebuild button while edits wait.

### Edit tools (fork addition)

A tool bar over the planet (`js/edit-tools.js`), on the Terrain tab only: leaving it hides the bar and drops the tool
back to Look. While a tool is on, the left button is the tool's; right-drag
turns the globe, and Ctrl-click still selects pieces. The globe's turn slows as you zoom in (`GlobeView.renderIfNeeded`). Undo (Ctrl+Z) takes back the
last waiting stroke or Apply. Over the planet: a ring of the brush's size at the pointer (`js/edit-marks.js`, placed by
`GlobeView.screenAt`; dashed while it erases), and the paint strokes waiting for Apply as a tint (`js/piece-overlay.js`).
The Split tool (cutting pieces along a drawn line) was removed in 2026-11: Paint shapes ground inside a piece without
needing new pieces.

- **Paint** (`js/terrain-brush.js`): paints characters onto the ground. Pick a character in the select beside the tool
  (its swatch shows the colour it is drawn in) and drag anywhere: no plate needs picking first, and a stroke runs across
  plate edges. **Erase** (or Shift-drag with Paint) takes paint off with the brush's size, under a dashed ring, and the
  ground under it goes back to what the plates made. Painting changes nothing yet: the strokes wait, drawn in their
  colours under a stronger tint, and can be taken back one by one with Undo. **Apply** (beside the tools, with how many
  strokes wait; Enter does the same) lays them all in one go, and one Undo takes that whole Apply back. Size is the
  band's half-width in km (Shift+wheel over the planet changes it: 15 % a notch, wheel down for more). Paint took the
  place of the Raise, Lower, Smooth and Flatten brushes and their Strength slider, and (2026-11) of the plate-wide
  characters and their card.
- **Keeping paint to chosen plates.** With Paint on, Ctrl-click (in edit mode on a phone, a tap) chooses the plates a
  stroke may paint in, tinted amber; again frees one, Escape frees them all. Choosing changes nothing on Rebuild (it is
  not a plate edit), so an ocean plate can take a few volcanic islands without its neighbours being touched. With none
  chosen, paint keeps to the plates selected for Rebuild (Ctrl-click in Look), if any. Each stroke
  keeps to the plates chosen when it began: outside them it lays nothing, and inside it fades in over 240 km from their
  outlines (measured to the nearest point of the outline, its foot wandering with noise), so it never ends in a cliff or
  a stepped line tracing the plate edge. The brush's ring shows it: drawn full over the
  chosen plates and faint beyond them, where the stroke lays nothing. With none chosen a stroke paints everywhere.

### Paint layer

The paint is a layer over the ground the plates made, never baked into it: a colour map where each colour is a
character, kept as the ordered list of strokes. The worker lays it again onto the unpainted ground after every ground it
draws (a Rebuild, a Reapply, a plate edit), so Ctrl-click → Rebuild still only flips land and sea, and the paint stays on
top of the new ground.

- **The characters.** Each reshapes the ground's own relief rather than stamping over it: **Flat** (a worn shield, low
  and level), **Hilly** (an old eroded range), **Mountainous** (a young range, ridges to ~4–5 km where the ground was
  already high), **Plateau** (a lifted block behind an escarpment), **Archipelago** (a drowned margin, its hills left as
  islands), **Shallow sea** (a shelf ~40 to ~200 m deep: it lifts deep floor to it across the band and floods any land
  there, islands too, too deep for the finish to lift its shoals into islands), **Lakeland** (a scoured shield pitted with closed hollows ~100 km across, which hold fresh lakes where it is
  wet and salt lakes and pans in the dry belts), **Swamp** (waterlogged flats barely above sea level), **Rifted** (crust
  stretched into parallel ridges and basins), **Volcanic** (cones on a basalt plain, or islands at sea) and **Ocean**
  (the deep floor: an abyssal plain ~4 km down, a continental slope where it meets land). Each option's tooltip says how
  it changes the surface; the picker's own tooltip and a second line of the Paint hint say it for the one picked (the
  hint is how a phone, which can't hover, reads it). A sea character floods the land it is painted on; a land character raises the sea floor. Painted over
  deeper water, Archipelago raises the floor toward the stroke's line, a broad swell with a ragged foot rather than a
  flat-topped ribbon tracing the stroke, its islands in groups (a slow noise opens straits between clusters and sets a
  few off the line); the islands keep their full height wherever they stand, and only the floor between them tapers.
  Shallow sea lifts it to the shelf over most of the band, tapering at its edge, with hollows a few hundred km across
  (only ever deeper, as a shoal brought near the surface would come up as an island in the finish). Shallow sea takes
  land under five times as fast across its fades, so islands (an earlier archipelago's too) go under rather than
  standing on in its transition or a kept plate's fade-in.
- **How a stroke is laid.** Each stroke is a band the brush's radius wide on each side of the line (its edges wander,
  its ends taper), the character in full across it, then a fixed transition of 140 km (`TRANSITION_KM`) out to the
  ground as it was, so a range still rises out of its foothills. The sea characters (Archipelago, Shallow sea, Ocean)
  move the ground kilometres, so theirs is wider: their band's edge wanders about twice as far, the transition is
  320 km (`SEA_TRANSITION_KM`), and the slope down to the old floor is smoothed over 110 km (`SEA_SOFTEN_KM`, in hops
  of the mesh), leaving what ends near or above the sea (islands, the shelf top) as it was. Without that, a 4 km drop
  over the few cells of a 140 km transition stands as a stepped cliff. Strokes compose in order, as paint on paint: a later
  stroke takes that much of every earlier character away and lays its own; the eraser only takes away. Strokes of the
  same character are laid as one area (their bands merged), so crossing strokes make one range, not two stacked. The
  character reads the ground's relief across the area and 300 km round it on the same side of the sea, so a plain keeps
  its place beside the old highlands instead of being stretched to the full range of heights. Its noise is in
  kilometres, so it looks the same at every Detail; the finish (rivers, lakes, climate) runs on the painted ground.
- **Seeing it.** Applied paint is drawn faintly in its character's colour over every view (the globe's shader, from the
  piece overlay's grid: `js/piece-overlay.js`), and the hover card names the paint under the pointer. **Layer** (shown
  once paint is applied) hides or shows it; the ground stays painted either way. The colours are the categorical
  tokens, one per family (`docs/style-guide/maps.md`), so the sea characters share sea blue and Plateau and Rifted share
  plum; the readout says which member it is.
- **Taking it off.** **Clear paint** removes the whole layer and puts the ground back as the plates made it; Undo brings
  it back.
- **In the link.** The layer is in the planet code after the seed, the sliders and the plate edits (`_…`), each stroke
  as its points on the paint grid (and, for a stroke kept to chosen plates, their indices among the pieces, flagged by
  its character digit), so a shared link lays the same paint at any Detail. A long stroke is a few hundred
  characters; when the code passes 2,000 characters the seed field's tooltip warns that some places may cut the link
  short (save a planet file instead, or use fewer, longer strokes).

## The panel's tabs: World and Civilization (fork addition)

The panel opens on two tabs under its title (`js/side-tabs.js`; the owner, 2026-11-28: the history "its own tab in the
generate window, named civilization, and everything that has lived in the generate tab until now should be under the
world tab"):

- **World**: every section the panel had: Shape your world, Terrain sculpting, Climate, Inspect, Stats.
- **Civilization**: the History card (below). Opening the tab shows the history over the map, and the World tab hides it
  (the owner, 2026-11-28: the tab is the switch; the view strip has no Civilizations switch). **Hide the history** at the
  card's foot turns it off while the tab is open and **Show the history** brings it back. Its hover card leaves out the
  plate lines (the piece, its plate and its crust) and the rain, gives the temperature a year, in winter and in summer
  (January in the north, July in the south, from the climate's months laid on the place's own height), and adds
  **Food**: how many people a km² the land could feed, by the Food tab's options (the owner, 2026-11-29). Plate edits are off there too: Ctrl-click (and a tap in
  edit mode) does nothing and lights no piece. The World tab's hover card and edits are unchanged.

Arrow keys move between the tabs. The browser remembers the tab chosen. Export map and the links stay under both. On a
phone the tabs are 44 px.

## Region, Empire, City size and States: off Generate (fork addition)

The owner, 2026-11-28: the states "are now obsolete…same as the empire city size and states tab under civilizations.
same for the region window to the side". So Generate no longer has the **Civilizations** map tab (Empire, City size,
States), the **States** switch, or the **Region pick** bar (choosing pieces and opening them as a flat regional map,
[region.md](region.md)). The Empire's and the Region pick's code stays in the repository (Evolution keeps City size), and
the section below describes the Empire as it was; the States' code is gone.

### Empire (as it was)

**Civilizations → Empire** (`v2/js/evolution/empire-view.js`) is a heat map of where cities could best be founded,
with the best spots pinned and listed. It is Generate's alone: it focuses on the valleys chosen with the Region pick,
and only Generate has one.

- **Focus**: choosing the Empire view turns the Region pick on (and off again when you leave, if it turned it on).
  Click valleys to take them in or out; the map then ranks only within them and greys the land outside. One choice is
  shared: the same valleys open as a region. With none chosen, the whole planet is ranked. A new planet or valley size
  starts the choice again.
- **The metrics** (the legend's chips, each on or off):
  - **Food**: the people the land within the Reach could feed (City size's count, the largest town it could feed, on a log scale over four tenfolds).
  - **Fresh water**: a river or fresh lake at hand, fading over about 8 km; a big river counts more than a stream.
  - **Trade**: a sea coast (fading over 12 km), a navigable river or a lake (over 8 km).
  - **Ground**: flat and dry, not too high, with a rise nearby to hold (the relief of a ring 8 km out, 15–60 m best);
    marsh, steep slopes and high peaks are scored down.
  A site's score is the geometric mean of the metrics on (each as 0.1 + 0.9 × it), so a place weak in one is weak.
  All distances are in km, so the map reads the same at any Detail.
- **Cities** (− / + in the legend, 1–20, 5 at first): the spots. The best place in focus comes first, then the next
  best at least the Reach away (25 km a day by cart; two of the map's cells at least) from every one taken. Each is
  pinned (white with a dark ring) and listed with its grade, score, place and why.
- **Reach**: City size's slider (or Shift+wheel over the planet) sets both the food's reach and how far apart the
  spots stand.
- **Readout**: the site's grade and score under the pointer, and what makes it so.
- **Export**: Food → Empire, as shown (colour) or the score itself (data, 0…1).

On a phone the legend moves under the Region bar, and its buttons are 44 px.

### States and the Regions switch (removed)

The States view drew a political map of the whole planet as it is now (states, their regions, capitals, towns, roads
and forts), and the view strip's **Regions** switch and **Names** slider laid its regions and their engraved names over
every view. They were removed on 2026-11-30, with the build's third step ("Drawing the regions") and the States export
row: the realms' history (the **Civilization** tab, below) replaced them. Their method is in the history of
`v2/js/evolution/states-view.js` and `states-overlay.js` (deleted in commit `7c0cd1a`); the history keeps what it took from
them: the peoples' name layout (`v2/js/history/name-layout.js`), the crests and divides its baronies' borders follow
(`v2/js/history/baronies.js`) and its heap (`v2/js/history/heap.js`).

## History (fork addition, Phase 1)

The **History** (the panel's Civilization tab; `v2/js/history/history-layer.js`) runs the empire history (`plans/empire-history/`) on the
planet shown, from 10,000 BCE to 1450 CE, one month per step, and plays it as it runs. This is Phase 1, the walking
skeleton: its numbers are placeholders (`v2/data/packs/earth-castle/pack.tsv`), so the world fills within a few thousand
years and then barely changes.

- **Start**: the first time the Civilization tab is opened, Show the history pressed over a finished planet. The land and its people are read off the planet on the
  page; the baronies are cut and the history run in a worker (`v2/js/history/history-worker.js`), so the page stays
  live. A new planet stops it. The same planet and history seed always give the same history.
- **The map**: each free realm and all its vassals in one of ten colours (the eight categorical colours and two more, `realm-9` orchid and `realm-10` indigo), laid over whichever view is
  shown (Terrain, Satellite, Köppen…), so the globe, every map projection and zoom show it. The globe's shader draws it
  (`v2/js/app/history-glsl.js`), so every zoomed-in tile shows the same year, and borders run smooth at any zoom. Dark lines are where free realms meet (or a
  realm meets unheld land or the sea); faint lines inside a colour are its vassals' borders; bare land is held by no
  one. A realm keeps its colour from one year to the next; when two neighbours clash, the younger one changes.
  **Cultures** (while the Culture module runs, as it does at first): colour is the realm, the pattern is the people
  who live there, tone on tone: a darker shade of the realm's own colour in one of twelve of the patterns below (not the waves or zigzags, which read as lines across a globe), laid on
  the ground in km, so a people that runs under several realms runs on unbroken and only the shade changes. Each people's pattern is
  chosen once, when it first appears, and kept for good: of the six pairs (dots and rings, checks and lozenges, plus
  and saltire marks, the two grids, lines across and down, the two diagonals), the one whose nearest people, measured
  between the middles of their lands, is farthest off, so it looks like none next to it (beyond 1,500 km, whichever pair fewest peoples have), so lines are no commoner
  than shapes, and a people that splits off takes the other of its parent's pair, so related peoples look related. Where a people's line crosses a realm, the pattern changes along it as smoothly as a
  border runs. The lines change with it: only the peoples are outlined, a thin line all round each people's land (inside a realm too, along
  coasts and unheld land), none between a people and its daughter; realms and their vassals have no line, since their colours already tell them apart, and a
  realm split from another may still be close to it. Only where two realms of the same colour touch (all ten taken
  round one, rare) is a hairline drawn between them. With the Culture module off, the realms fly flags instead:
  **Flags**: every free realm flies its own, so neighbours that look alike can be told apart. Its field is the realm's
  colour; a second colour (never the field's) is drawn over it in one of sixteen patterns: lines across, down and on
  both diagonals, a grid, a diagonal grid, dots, rings, checks, lozenges, waves across and down, zigzags across and
  down, plus marks and saltire marks. A realm's flag is chosen the first time it holds land, from the history seed and
  the realm, avoiding its neighbours' patterns (the look-alike pairs first) and their second colours, and kept for the
  realm's life; a realm that loses all its land and comes back chooses again. The pattern cells are 40 km by default, a
  third of each the second colour; where a cell is under a few pixels the pattern fades into the two colours' mix.
  Under the card's **Layers** (folded), **Opacity** (0–100 %, full by default) sets how strongly the whole overlay (its colours, patterns, lines and names) shows over the land; **Cultures** (or **Flags**, with the Culture module off) and **None** pick what
  the pattern shows (None: the colours and lines only). **Realm pattern**, its own foldout, shown whenever a pattern is
  (Flags or Cultures): **Size** sets a cell's size (10–300 km), **Weight** how much of each cell the pattern covers
  (15–60 %; checks and lozenges are always half), **Opacity** how strongly the pattern shows (full by default) and
  **Colour** its second colour (by default the realm's own: a shade of the realm's colour with Cultures, its flag's
  second colour with Flags; **Realm's own** puts it back). Each kind of line has its own foldout, each with a **Width**
  (under 1 px a line fades rather than thins), an **Opacity** and a **Colour** (the ink by default, never the realm's
  own; **Ink** puts it back). The realms have two sets, as the two layers draw them differently: **Realm borders** with
  Flags or None (0–6 px, 3.5 by default, 85 %; a border that is only a vassal's is drawn at about half) and **Realm
  lines** over the Cultures pattern (0–6 px, 0 by default, 60 %: only the peoples are outlined, as the colours already
  part the realms, but where two realms of one colour meet a line of at least 1.5 px still parts them); only the realm
  lines for the layer shown are listed.
  **People lines** (with the Culture module on; 0–10 px, 1.5, 90 %), with their own set, **People lines on unheld
  land**, where a people's line meets land no realm holds yet, the wilderness too (the same defaults), and **Barony lines** (0–4 px, 0,
  none, by default, 70 %). A people's line runs all round its land, along the coast and
  unheld land too, so every people reads as one outlined shape; no line falls between a people and the daughter people
  that split from it, as the pattern's change already parts them. A barony's border on a river keeps to the drawn line;
  on dry land it meanders (the meander fades out near the rivers and the coast), and the edges between the history's
  cells wobble a little everywhere, so no border runs along the grid in straight steps; **People names** (with the Culture
  module on; on by default) writes each people's name across its land as an atlas letters a country, in white italic
  capitals over a dark halo, laid as the old States overlay laid a state's name (along the land's long way, letter-spaced
  to fill it, every letter on the people's own land, the biggest peoples first and none over another), sized in km so
  it turns and zooms with the land and left out where its letters would be too small to read; the names lie on the
  ground beneath the realms' colours and patterns (drawn by the map's own shader from a letter atlas), and are laid
  off the page in a worker, so the film never stops for them, again at most every 1.5 s while it plays; all change the map at once,
  mid-run, with no run again, and this browser remembers them (with the Speed) for the next visit.
- **The card** (in the panel's Civilization tab; until the History is on it explains itself and offers **Show the
  history**):
  - The playback pill: **Play backward** (play's mark flipped; it runs the history back to its first month), **Pause** and
    **Play**, the one in force raised; and **Speed**, a dropdown from 1 month a second to 50 years a second (50 at first).
    While the card is on screen, **Space** plays or pauses, and **Left** and **Right** step the playhead a year back or
    forward (ten with **Shift**), pausing it; not while typing in a field or with a control focused.
  - **Pause simulation** holds the simulation itself (the pill only holds the playback): nothing more is worked out
    until **Resume simulation**. It stays held for a new planet too, until resumed or **Run again**; it hides once the run is done.
  - **The scrub bar**: any month already simulated; the playhead never runs past the simulation. Its track is
    filled up to the playhead, then tinted as far as the history is built, so it shows how far the worker has got.
  - **The year and the census** (the census in the Info foldout, closed by default): free realms, vassals, baronies held, the biggest realm, people, and everyone killed
    in war so far; with the Culture module, how many peoples, and the six largest by baronies held, each with its
    pattern as a swatch and the people it split from. Realms, peoples and baronies have names: each people has its own
    sounds (a people that splits off keeps most of its parent's), a barony is named by its first settlers and keeps the
    name, and a realm takes the name of the barony it was founded on (a later realm founded there gets a numeral,
    "Varnek II", counting on with no cap: "Varnek XXIV"). The census, the chronicle and the hover use them.
  - **Chronicle** (a foldout, open at first): the latest entries, newest first; click one to jump to it. Its chips pick the kinds shown (Founded,
    off at first; Rose up, baronies in revolt breaking away; Conquered, a realm losing its last barony to a conqueror
    or to rebels; Broke free, a vassal winning its freedom, its lords in revolt or grown stronger than its liege; Beaten
    back, a vassal's failed bid; Heirs, a younger heir taking a share of the realm at its ruler's death; New peoples, a people splitting from
    another; Courts, a new ruler taking up the culture of most of the realm), and **Only realm** narrows it to one realm's entries.
  - **Break-aways, measured** (folded): up to the month shown, how many of each kind of chronicle entry, by how many
    baronies broke away, and the realm they left (its size in baronies, and how deep it sat: 0 a free realm, 1 its
    vassal, …), counted on the worker once a year. For tuning the history by eye.
  - **Modules and features** (folded): a box for each module the history has built (Population, Food, Spreading, Moods,
    War, Revolt, Succession, Culture) and, under each, its features (War: **Vassals**, a won war making the whole losing realm a vassal, off
    so every war takes one barony; **Giving in**, the target giving in when that costs less than fighting, where homage
    costs years of tribute, so a realm gives it only when it would almost surely lose; **Only big realms take vassals**, homage demanded only
    by a realm three times its target's baronies or more (`HOMAGE_RATIO`, a rank's stand-in), a smaller one taking a
    barony; **War weariness**, the dead of a war slowing the next
    one; **Vassals break free**, a vassal that has outgrown its liege, or whose lords are in revolt and that has a fair chance (`BID_ODDS`, 1 in 4), fighting to go free;
    **Loyal vassals**, the liege's other vassals whose lords are not in revolt fighting a break-away on its side). War
    is tribal while no tech or culture lets a realm reach farther: a realm fights only for baronies within 3 days' walk of its seat
    (`ARMY_DAYS`), and homage binds only a realm whose seat lies within its reach (3 days), else the demand is a barony.
    Succession is a simplified first version of the planned module: every realm has a ruler who ages, and dies each
    year with a chance that rises with age (`DEATH_AT_20`, 1.2%, doubling every `DEATH_DOUBLING`, 9 years); a new
    ruler is 15 to 35. Its feature **Shared inheritance** lets the land be shared at a death, as chiefdoms passed it
    on: each further heir with `HEIR_MORE` (35%), up to 4; the eldest keeps the seat, each younger heir takes the
    barony farthest from the seats so far and the baronies nearest it, a realm of its own, kin to the eldest and under
    the same liege. Off, one heir takes all.
    Culture is the first build of the planned module (`modules/culture.js`, on the drift engine `drift.js`; see
    `plans/empire-history/cultures/README.md`): each barony holds one people and a version of its language, which takes
    a small random step each year and is pulled towards the versions it touches of the same people, less across a free
    realm's border and more towards baronies whose lord keeps that people at court. Once a decade, baronies that have
    drifted far from their people, grouped by adjacency, become a new people if they hold enough people and less than
    half of it. Settlers take their people with them. Each realm keeps a court culture, its seat's; a new ruler may
    take up the culture of most of the realm, the likelier the less of it shares the court's. The gap between a
    barony's version and its court's lowers its people's mood, and homage across a people's line needs a bigger
    realm, while a vassal of the same people is held a little farther.
    A module with several features (War) folds them under **Features**. Under a module or feature, a folded **Settings** list holds its knobs as sliders (`KNOBS` in
    `v2/js/history/registry.js`), each running over the pack's low–high range with its value beside it (shares in %):
    Population's growth rates, the land the first farmers work and the riverbank their gardens water; Spreading's settlers, front speed and how long
    kinship lasts; Moods' reach, tax and weights; War's army reach (`ARMY_DAYS`, 1 to 5 days), pressure, levy and
    losses, and each war feature's own; Revolt's chance and smallest following; Succession's death chance, its
    doubling and the new ruler's age, and Shared inheritance's chance of each further heir and most heirs; Culture's
    drift, pull (and across a border), split distance and size, the court's weight, a new ruler's chance to take up
    the realm's culture, and its weights on mood, homage and reach.
    They start as
    the pack sets them (`pack.tsv`); a change shows "Changed: run again to see it" and applies on **Run again with
    these**. A module off greys its features, and a module or feature off greys its settings. The modules not built
    yet are listed below.
  - **History seed** and **Run again**: the same planet with another history.
  - **Hide the history** turns the switch off (the card stays, offering Show the history).
- **The hover** (the world readout's first lines while the history shows, at the month drawn; a tap on a phone):
  the barony's name and its first settlers; its realm, with "vassal of" its liege and the top realm; its people: first
  how many (to two figures, as the film last showed them: it shows a barony's count again when it moves by a tenth),
  then with the Culture module who they are and how close its speech is to its court's (the court's own speech, a dialect, a far dialect,
  another tongue); and the mood of its people and its lords (content, uneasy, angry, in revolt). The **Coord** line ends with the month drawn (June 1203 CE), so a place and
  its moment can be found again.
- **Not yet**: clicking a realm on the planet; export.

On a phone the card is in the bottom sheet's Civilization tab, and its controls are 44 px.

`tuning/history/view.html` is a stand-alone viewer of the same history on a flat map, with a hover readout (see
`tuning/history/README.md`).

### World map detail (fork addition)

The globe and the map zoom down to 9.5 m a pixel, with a region's rolling and ridged ground and fractal coasts:
[world-map-detail.md](world-map-detail.md).

### Export past 16,384 px (fork addition)

Maps up to 65,536 px wide, drawn and saved a band of rows at a time: [export-bands.md](export-bands.md).

## Mobile Support

Generate is fully usable on phones and tablets:

- **Bottom-sheet sidebar** — on screens 768px or narrower, the sidebar becomes a bottom sheet with a drag handle. Drag or tap the handle to expand/collapse. The globe stays visible above.
- **Pinch-to-zoom** — two-finger pinch zooms the globe and map.
- **View switcher** — the layer list (top-left, across to the help button) holds every view: Terrain, Satellite, Heightmap, Plates, the climate's, Geology's and Food's; the Geology pickers stay under it.
- **Edit-mode toggle** — a floating pencil button (bottom-right on a phone; on a wider touch screen, a tablet, under the help button) activates plate editing. Tap it to toggle edit mode (it fills with the accent colour when active), then tap pieces to mark them. Tap the Rebuild button to apply all changes at once.
- **Touch-friendly targets** — buttons, chips, pickers and sliders are 44 px or more.
- **Performance** — detail warning thresholds are lowered on touch devices (orange at 200K, red at 500K); the finished picture is 2048 px wide; export widths above 4096 px are off.
- **Tips** — a tap on a **?** opens its words above it, kept on the screen (a tap elsewhere closes them); the **?** takes a finger's 44 px.

## What it builds

Generate builds one moment of a believable history — today's — in closed form, then finishes it with Evolution's own
finish (plans/GENERATE_REDESIGN_PLAN.md, plans/SHARED_CORE_PLAN.md):

- **The pieces** (the plates the sliders lay out and Ctrl-click reshapes; the layout is today's, so every planet code ever
  shared keeps its continents) are grouped whole into ~1.5 √P plates that move and carry continent and ocean, their
  edges along some coasts, their motion fitted from the pieces' own.
- **Today's boundaries** by kind — ridges, rifts, trenches (some splitting off island arcs and back-arc seas), collisions,
  transforms — and the sea floor's age away from its ridges.
- **The past in closed form** — the continents assembled from their pieces as old orogenies, their ages spread as a
  history's are (the cores ~2000 Myr old, the docking rings younger outward to the margins' 40–300 Myr, the pieces'
  seams 5–150 Myr), each worn as Evolution's history wears a range — faster the higher it stands, on Evolution's own
  clocks — so a range's age shows: young ranges high and sharp, middle-aged ones ridged hills, old ones worn low; cratons;
  seams closing into ranges or sagging into gulfs; the pieces' outlines bent by today's plates; continents that fit
  across their ocean; plumes, hotspot tracks and flood basalts; the far field pushing ranges inland.
- **A geological record** (plans/GENERATE_DEPOSITS_PLAN.md) — written by the history's own steps, in shortcut: the old
  crust worn deep before anything else, each range since by its age; a foreland basin in front of every range, today's
  and the past's; rift basins along every coast where an ocean opened and in the old failed rifts; shelves and inland
  seas; each place's sediment laid layer on layer by the latitude it lay at (limestone in warm seas, salt in the dry
  belts, coal in the wet ones, black mud where the sea was cut off); the arcs docked in the past and those swept inland
  behind today's; old flood basalts worn to their roots. Evolution's rocks, deposits and food read it on Evolution's
  clock, so Generate's ores sit where Evolution's would and in about its shares.
- **Ranges carved into massifs** (plans/GENERATE_RANGES_PLAN.md) — each range of the past, each rift and each range the
  far field squeezes up runs where its pieces met, on its own outline, but swells and pinches and rises and falls along
  it, and a fractal mask of its own carves it into massifs, lobes and spurs (the original Generate's way); where the mask
  leaves nothing, no belt and none of its rocks. Each is one of several kinds by what raised it and a roll of its own —
  a spine, a plateau behind a rim range, a broad fold belt, basement blocks, a narrow sliver, a knot. A rift is a chain
  of basins, each a half-graben whose high shoulder flips side to side, deepest where its plates open fastest and dying
  out where they barely part.
- **A Frame** written from all of it, as Evolution's history writes one — so Evolution's terrain draws the ground on
  Generate's mesh (fine relief, rift valleys, interlocking coasts, the ground held to the pieces), carved by its rivers:
  the first picture, in seconds.
- **Evolution's finish**, in the background (a few seconds more): the climate, the rivers carved again by its runoff with
  closed basins and sediment, lakes, the last ice age, dunes and loess, the rocks and their deposits, the land's cover
  (the Satellite view, with clouds), and its food.

## How It Works

### Pipeline

1. **The mesh** — a Fibonacci sphere of Detail regions (`js/sphere-mesh.js`).
2. **The layout** — Generate's pieces on a fixed ~20K reference grid, projected onto the mesh (`js/coarse-plates.js`, `js/plates.js`, `js/ocean-land.js`) and their motion (`js/plate-physics.js`); a planet code's edits toggle pieces. An edit reshapes the place edited, as on the old page: the
   world's past is the layout's as first built, the plates there before keep their pieces and their motion (a raised piece
   joins the plate it borders most), and each mechanism's draws are keyed by who they belong to, so the rest of the planet
   stays as it was (`v2/js/present/world.js`, `plates.js`) — a planet code's edits build the same.
3. **The present-day world** — on Evolution's 40K sim mesh (`v2/js/present/`): plates, boundaries, sea floor, coast, past, belts, plumes and far field (their ranges shaped by `ranges.js`), record, Frame.
4. **The ground** — Evolution's synthesis and carving (`v2/js/terrain/`) on Generate's mesh, with Generate's fine relief, rift valleys, interlocking coasts and hold to the pieces (`v2/js/present/world.js`); the uncarved surface kept for the finish. The ranges' ridges have the variety the owner asked of Evolution's on 2026-10-28, the same in both tools: old belts a little less even than young ones, the ridges undulating at every scale about their own wavelength, and more ridge noise at three scales (`v2/js/terrain/terrain-config.js`).
5. **The first picture** — the ground and its hillshade, painted on the GPU (`v2/js/view/planet-view.js`).
6. **The finish** — Evolution's (`v2/js/finish/finish.js`), in its own worker, from that surface: the climate (`v2/js/climate/`), bedrock, rivers, sediment, hillslopes, the ice age, wind, sea, water, detail drivers, geology, the land's climate and cover, deposits, farming — then its pictures. Rivers end at the shore, not out at sea: [river-mouths.md](river-mouths.md).

## Code

Generate and Import live in `js/` (the climate they run is `v2/js/climate/`; Generate's present-day world is
`v2/js/present/`, listed in `v2/README.md`):

```
js/
  main.js               Generate's page, on the shared core (plans/SHARED_CORE_PLAN.md): the worker's present-day world as
                        the first picture, Evolution's finish in the background, on Evolution's planet view, layer bar and
                        export (v2/js/view/planet-view.js, layer-bar.js; v2/js/evolution/export.js); its own: the sliders,
                        the planet code, the plate edits, the build overlay, the tutorial and What's New
  import-main.js        Import's page, on the shared core: the image's heights as the first picture, Evolution's
                        finish in the background (its climate, rivers, lakes, ice, dunes, Satellite, Food — no Frame, so
                        no Geology)
  look-panel.js         The World tab's Look foldout: river branches and width, the beach; from look-config.js, live, remembered
  page-chrome.js        The chrome both pages share: slider bubbles, the Detail warning, the side panel and bottom sheet,
                        the build overlay, the tutorial
  a11y.js               Every tool page's keyboard and screen-reader basics (Evolution's too, loaded after each page's own
                        module): the dialogs (named, focus in and back, Tab kept inside, inert while closed), the "?" tips
                        (buttons with their words as a description, shown beside or above them, never off screen), the
                        controls' names from their labels and the sliders' values as shown
  generate-plates.js    Generate's own layers on the planet view: the Plates view (colours, boundaries, arrows; its export
                        map), the Inspect list's layers of the world's past, the edits pending drawn over the picture
  present-crust.js      The present-day world's crust in words (the hover's Crust line)
  planet-worker.js      The worker: the present-day world (v2/js/present/) or an imported heightmap, sent with the finish's job
  state.js              The touch device and edit mode
  planet-code.js        Planet code encode/decode (seed + sliders + edits → base36)
  piece-shapes.js       The characters (Flat, Hilly, … Ocean), each with its paint colour token, and how each reshapes ground
                        (the paint layer's; also an old link's plate-wide characters and Level)
  detail-stops.js       The Detail stops every page shares and each page's machine-dependent top stop
  build-gate.js         Every tab's builds share the memory budget (a build waits for room)
  live-hooks.js         What the pages tell the dev server's live reload: a build under way, the view to keep
  live-reload.js        The live reload's client, put into the pages by the dev server only (docs/live-reload.md)
  world-keep.js         The world cache: a finished world kept in this browser by its planet code, opened again in a second
                        instead of built (docs/world-cache.md, Generate)
  world-keep-worker.js  Saves a world for the cache: deflates the bytes world-keep.js hands it, puts the ZIP in IndexedDB
  build-error.js        A failed build or import shown in the build overlay, with a Close button (every control stays live during a build)
  view-strip.js         The view strip above the layer tabs (every page), folded behind an arrow: Globe | Map and what applies,
                        the projection picker; in the sheet on phones
  stage.js              The stage round the globe (the theme's desk, or space with Stars), the air, map colours from tokens
  graticule-frame.js    The gold ring round the globe (at home zoom) and the gold frame round a map, in every projection:
                        ticks and degrees where the grid lines meet them, in step as the view turns, pans and zooms
  graticule-view.js     Generate's and Import's globe and map, handed to the graticule frame each frame
  open-area.js          The room beside the open sidebar: where the globe, the map and the bars over them sit (--open-left,
                        --open-shift; centred on the window with room to spare, on the space beside the sidebar when short)
  map-band.js           The band a flat map is fitted in (every page, Evolution too): below all that sits over the planet,
                        above the hint or the timeline, room for its frame's numerals; it glides when the tabs' rows change
  theme.js              Classic script in each page's <head>: Paper or Night, the device's choice until the theme switch
                        saves one (before the first paint, so no flash); window.orogenTheme lets the globes' stage follow
  support-check.js      Classic script run before the modules: a browser that cannot run the app (no import maps, no
                        WebGL) or app code that fails to load gets a plain message instead of a blank page
  rng.js                Seeded PRNG (Park-Miller LCG)
  simplex-noise.js      3D Simplex noise with fBm and ridged fBm
  sphere-mesh.js        Fibonacci sphere, Delaunay, SphereMesh dual-mesh
  coarse-plates.js      The pieces' layout on a fixed ~20K reference grid, projected onto the mesh
  plates.js             The pieces' growth (farthest-point seeding, round-robin flood fill, compactness) and smoothing
  ocean-land.js         Ocean/land assignment of the pieces with continent seeding
  plate-physics.js      The pieces' motion (drag, slab pull, ridge push, mantle flow)
  terrain-config.js     The layout's and the old terrain's constants
  terrain-post.js       Import's image shaping (warp, smoothing, ridge sharpening, soil creep); the old terrain's erosion
  color-map.js          Generate's elevation scale ↔ km (an imported image's grey is read through it)
  climate-layers.js     The climate's colour scales, legends and words (shared with Evolution's climate views)
  climate-new.js        The new climate on a V1 mesh (the climate's tuning tools)
  elevation.js, super-plates.js, koppen.js, climate-config.js, climate-util.js, wind.js … temperature.js
                        The old pipeline (terrain and climate) — no longer run by the pages; kept as the climate's tuning
                        tools' synthetic planets (tuning/climate/lib/gen-planets.mjs) and the climate lab
```
