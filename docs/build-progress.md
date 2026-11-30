# The build card: what the page is doing, bottom right

A card at the bottom right shows each new world's build from Generate (or an import) to its last layer. Asked for by
the owner, 2026-11-20, after zooming did nothing for a long time once the waterways were drawn. Code:
`js/build-progress.js`, wired in `js/main.js` and `js/import-main.js`. Back to [generate-load.md](generate-load.md).

## What it shows

Generate and Import count two steps. (Generate had a third, its states and regions, until the States view was
removed on 2026-11-30.)

- **Step 1 of 2 · Building the planet**: the planet worker's own progress and words (plates, the history, the Detail
  ladder).
- **Step 2 of 2 · Finishing the world**: the finish's stages, one bar for all of them, each named in plain words
  (`v2/js/finish/stage-words.js`, shared with Evolution): the surface, the climate, the rivers, the ice age, the fine
  detail, the rocks, the farming, the picture; and under the bar a thin one for the stage under way, its % after its
  words ([finish-progress.md](finish-progress.md)).
- **Zoom in for detail**: "waiting" until the fine detail is drawn, then "ready".
- **Done**: shown, then the card hides after 2.5 s. A finish that failed keeps the card up with its problem.
- **Starting the history** (Generate's Civilization tab): the realms' history's first steps, reading the land and
  cutting it into baronies, with its % and bar like the build's steps: the cut's own steps in words (slicing the land
  along the rivers, weighing the ground, growing the baronies, handing out the land left over, moving the borders onto
  the rivers, tidying the corners, counting each barony, drawing them), each given its share of the cut from its time
  on an Earth-sized land (`PREP` in `v2/js/history/history-worker.js`); the card goes once the baronies are cut and the film begins (owner,
  2026-11-30: that line belonged with the other loading words, not in the History card). The three long steps
  (growing the baronies, moving the borders onto the rivers, tidying the corners) also show their own thin bar and %,
  as the finish's stages do; the others are words alone. A land cut before in this browser skips all of it (the
  [world cache](world-cache.md#the-history)).

The legend card moves up while it shows; on a phone it spans the bottom.

## Why zooming stalled

Zoomed tiles are drawn from the fine detail's drivers (`DetailService.can` needs `raster.drivers`). The finish drew
them at its `detail` stage, ~70 % through, but sent them only with its final `done`, after the rocks, the second climate,
the deposits, the farming and the picture: ~5–8 s on a 204,000-Detail world with zooming dead. Now `finish.js` hands
them over right after `detail` (`onDrivers`); the finish worker posts them as `drivers` and `finish-view.js` adds them
to the terrain already shown. `done` then comes without them.

## Why the stages show with Progressive generation off

That toggle skips the Detail ladder (step 1's coarse-to-fine terrain). The finish's stages are not a ladder: each needs
the last (rivers need the surface and climate, the fine detail needs the rivers), so they run with it on or off. The
card names them, so the wait is readable.

## The bar's shares

Each finish stage has a share of the bar (`finish.js` STAGES), from its measured time. They summed to 1.17, so the bar
reached 100 % three stages early; they now sum to 1.

## Checked (browser pane, 2026-11-20)

Generate at 204,000: the card went through every build and finish stage. "Ready" came at "Drawing the fine detail",
~4 s before Done, and zoomed tiles drew while the finish was still weighing the land for farming. Then Done, then
hidden.
