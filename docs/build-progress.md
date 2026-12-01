# The build's progress: what the page is doing, in the centre loader

The centre loader (`#buildOverlay`: the mark, its bar and words) shows each new world's build from Generate (or an
import) to its last layer. Asked for by the owner, 2026-11-20, after zooming did nothing for a long time once the
waterways were drawn; first a card at the bottom right, moved into the centre loader on 2026-12-01 (owner: one loader,
not two). Code: `js/build-progress.js`, wired in `js/main.js` and `js/import-main.js`; the cards beside it in
`js/page-chrome.js` (`roomForDialogs`). Back to [generate-load.md](generate-load.md).

## Where it shows

- **Step 1**, before there is a planet: the loader as it always was, over the stage, from the page's first paint. (Until
  2026-12-01 it showed only ~0.5 s in: the globe's canvas came after it in the page, so the bare globe was painted over
  it until a sketch showed. The canvas, and the map's frame with it, now come before it: `js/main.js`,
  `js/import-main.js`.)
- **Step 2 and the history's first steps**, with the planet on screen: the loader see-through over it (its words
  haloed in the stage's colour), its clicks passing to the planet, so you can turn and zoom while it works. On a wider
  screen (over 768 px) it eases down to the bottom right (0.6 s), 280 px wide like the legend, and the legend moves up
  over it (`--loader-room`), so the planet stays clear (owner, 2026-12-01). The same while a first sketch of the planet
  shows under step 1. On a phone (the bottom sheet holds that corner) it goes compact under the globe instead: the
  mark small beside the step and its %, then the bar and one line of words (no title), just above the
  round buttons, or 8 px above the readout (`#hoverInfo`) while a tap's readout shows.
- **A card opened meanwhile** (What's New, the survey, the tutorial, Export): with the loader in the bottom right, it
  stays there, crisp over the card's veil, and the card is centred on its own. Otherwise (a phone, or before there is
  a planet) the loader, full size, and the card are centred together, the card just under it.
- Both, and the cards on their own, are centred on the open area beside the panel, under the map tabs
  (`--open-shift`, `js/open-area.js`). From the first paint, before the page has measured, the loader already sits
  where the planet will, beside the open panel (the stylesheet's default `--open-shift`, and `open-area.js` taking the
  planet to fill its room until the page says), so it no longer slides over a moment in. Fading out from the bottom
  right (or from under the globe on a phone), it stays there until it is gone, then goes back to the centre unseen
  (`js/page-chrome.js`; owner, 2026-12-01).

## What it shows

Generate and Import count two steps. (Generate had a third, its states and regions, until the States view was
removed on 2026-11-30.)

- **Step 1 of 2 · Building the planet**: the planet worker's own progress and words (plates, the history, the Detail
  ladder). Generate's Detail steps ("Detail 455,000…") each show their own thin bar and % too: the step's mesh, then
  its ground (the surface, the relief and hold, the carving's meshes and fields, the carving), reported from inside the
  work (`v2/js/core/progress.js`; the shares in `GROUND_SHARE`, `v2/js/present/world.js`). The steps share the
  planet's bar from 35 to 95 % by their cells. Import's steps are words alone.
- **Step 2 of 2 · Finishing the world**: the finish's stages, one bar for all of them, each named in plain words
  (`v2/js/finish/stage-words.js`, shared with Evolution): the surface, the climate, the rivers, the ice age, the fine
  detail, the rocks, the farming, the picture; and under the bar a thin one for the stage under way, its % after its
  words ([finish-progress.md](finish-progress.md)).
- **Opening the saved world**, in place of both steps when Generate opens a world from its
  [world cache](world-cache.md#generate) (owner, 2026-12-01: the loader had gone while the planet was still blank):
  *Reading it from this browser…* over the stage, its % from the bytes unpacked (the bar's first 80 %), then *Drawing
  the picture…* see-through in the corner until the view's finished picture is on the globe (`PlanetView.onShown`; the
  Satellite view's styled picture is drawn again on open, a few seconds), or at once on a view with no finished
  picture, and after 30 s at most. Each shows its own thin bar and % too; the picture's comes from the painter
  (`FinishedPainter.onShare`, `PlanetView.onPicture`): the Satellite's styled colours ~83 % of it where they are still
  to draw (`satelliteShare`, `v2/js/evolution/sat-style.js`: its shared fields ~23 %, its rows the rest), then the
  painting's setup and rows, the shares from their times at a 4096 picture. Where the Satellite's colours are still to
  draw (none kept for that world yet: [world-cache.md](world-cache.md#generate)), its Terrain picture is painted first,
  about a second, and shown meanwhile, as a new build shows its terrain first: the globe isn't bare until the end
  (owner, 2026-12-01: "the satellite view shows nothing until 90%"; `PlanetView.paintFinished`, the stand-in). While
  nothing of the world is on the globe, its picture is painted in longer slices (30 ms, not 8: `OPENING_SLICE_MS`),
  and the other seasons' Satellite colours wait until the picture asked for is up.
- **Done**: shown, then the loader hides after 2.5 s (8 s with a problem). A failed finish shows its problem, then hides.
- **Starting the history** (Generate's Civilization tab): the realms' history's first steps, reading the land and
  cutting it into baronies, with its % and bar like the build's steps: the cut's own steps in words (slicing the land
  along the rivers, weighing the ground, growing the baronies, handing out the land left over, moving the borders onto
  the rivers, tidying the corners, counting each barony, drawing them), each given its share of the cut from its time
  on an Earth-sized land (`PREP` in `v2/js/history/history-worker.js`); the loader goes once the baronies are cut and the film begins (owner,
  2026-11-30: that line belonged with the other loading words, not in the History card). The three long steps
  (growing the baronies, moving the borders onto the rivers, tidying the corners) also show their own thin bar and %,
  as the finish's stages do; the others are words alone. A land cut before in this browser skips all of it (the
  [world cache](world-cache.md#the-history)).

## Why zooming stalled

Zoomed tiles are drawn from the fine detail's drivers (`DetailService.can` needs `raster.drivers`). The finish drew
them at its `detail` stage, ~70 % through, but sent them only with its final `done`, after the rocks, the second climate,
the deposits, the farming and the picture: ~5–8 s on a 204,000-Detail world with zooming dead. Now `finish.js` hands
them over right after `detail` (`onDrivers`); the finish worker posts them as `drivers` and `finish-view.js` adds them
to the terrain already shown. `done` then comes without them.

## Why the stages show with Progressive generation off

That toggle skips the Detail ladder (step 1's coarse-to-fine terrain). The finish's stages are not a ladder: each needs
the last (rivers need the surface and climate, the fine detail needs the rivers), so they run with it on or off. The
loader names them, so the wait is readable.

## The bar's shares

Each finish stage has a share of the bar (`finish.js` STAGES), from its measured time. They summed to 1.17, so the bar
reached 100 % three stages early; they now sum to 1.

## Checked (browser pane, 2026-11-20)

Generate at 204,000: the card (then at the bottom right) went through every build and finish stage. "Ready" came at "Drawing the fine detail",
~4 s before Done, and zoomed tiles drew while the finish was still weighing the land for farming. Then Done, then
hidden.

## Checked (browser pane, 2026-12-01)

Generate: step 1 in the loader; step 2 see-through over the globe; Starting the history shown, then
gone; What's New on a fresh visit under the loader, both centred under the map tabs with the panel open, and on its own
once the loader went.
