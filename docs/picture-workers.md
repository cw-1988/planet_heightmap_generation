# The finished picture on workers

The Finish's last step draws the planet as an equirectangular picture: heights, sea, water, the climate grid, rock and
farming per pixel. Each row reads only the mesh and the cells' fields, so from 1024 px wide it is drawn on worker threads
by bands of rows: `v2/js/finish/finish-raster.js` (`rasterBand`, `rasterFinish`), `v2/js/finish/raster-workers.js`
(`finishRasterAsync`) and the worker `v2/js/finish/raster-worker.js`, spawned by `terrain-pool.js`'s `spawn`.

- At most 4 workers, 4 bands each; each worker gets the mesh and the fields once (a copy, about 350 MB at 2.5M,
  held only while the picture is drawn), then bands, the next as soon as one is done. The workers are kept from picture
  to picture (holding nothing between them: `drop`), and start as a finish begins (`warmRasterWorkers`, from
  `finish-worker.js`), so no picture waits on their start; a picture asked for while they draw another, or after one of
  them died, gets short-lived ones. The
  finish's own thread draws bands too ([picture-shares.md](picture-shares.md)). Cross-origin isolated (the default; `?isolate=0` off),
  the workers share one copy and there are as many as the pool's ([shared-memory.md](shared-memory.md)).
- Band starts are multiples of the climate grid's step, so each band's climate rows are whole; the bands are joined in
  row order.
- What reads the picture whole runs on the finish's thread after the join: the small lakes (`pondRaster`) and the
  terrain look's setup; the terrain look's rows go back to the same workers in a second round
  ([terrain-look-workers.md](terrain-look-workers.md)), or, where Use the GPU is on, run on the GPU instead.
- Below 1024 px (until 2026-11-22: below 300K cells, though the cost goes with the pixels), or where no worker starts,
  `finishRaster` draws it on the finish's own thread, and the result is the same. The pixels' cells (`located`, filled
  by the terrain's picture and reused by the finished one) go with the bands: each band's share sent with it, or filled
  by it and sent back. (Until 2026-12-01, `located` kept the picture on the finish's thread: Generate's at 180K, 2048 px,
  ~1.8 s on one thread.)

## Measured

2.5M cells, seed of `v2/out/hash-finish.mjs`: picture 9.7 s → 7.1 s. All 126 hashed arrays of the finish and the
picture are the same before and after (2.5M on workers, 250K on the finish's thread).

Generate at 180K (2048 px), Chrome, 8 workers, 2026-12-01: the terrain's picture ~0.9 s → 0.25 s, the finished one
2.4–2.8 s → 1.6–1.8 s (starting 8 workers cost ~0.7 s, paid by each picture; drawing on one thread instead, ~1.8 s and
~2 s in Node). What is left of the finished one: the terrain look's setup on the finish's thread (0.5–0.8 s: its box
statistics and the rivers' segments) and its rows. In Node, the same arrays as on one thread (finished 2.0 s → 1.0 s).

## The hang it once had

The first version hung after every band was in: the count of bands done was raised inside `onRow?.(++done / n)`, and
optional chaining skips the arguments when `onRow` is null, so it never counted. The count now goes up on its own line.
The same shape was fixed in `detail-view.js` and `history-runner.js`.
