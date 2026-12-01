# The terrain look on the picture's workers

The terrain look (rock where steep, greener and barer slopes and valleys in dry country, the flow texture, the mountains'
texture and the riverside green) is drawn over the finished picture's climate colours. It used to run whole on the
finish's thread after the picture's bands were joined: 4.4 s of the 7.1 s picture at 2.5M cells.

It now lives in `v2/js/finish/terrain-look.js`, split where the picture is read whole and where it is not:

- `lookSetup` (the finish's thread): the heights at the climate's pixels, the land mask, the land's surroundings' mean
  and spread (`boxStats`, a box filter over the whole picture), the rivers' ribbons as segments (`riverSegments`: the
  smoothing and the meander noise, done once) and the lakes' pixels.
- `lookRows` (per band of rows): the riverside (`riparian`: the segments stamped and the lake fringes, clipped to the
  band's rows) and every pixel's tints. A pixel reads only its own band's colours and the whole-picture arrays from the
  setup; the riverside is the most of what covers a pixel, so the order of stamping does not matter.
- `terrainLook` is setup plus all rows at once: the path below 1024 px, with the same pixels.

`v2/js/finish/raster-workers.js` runs the rows as a second round on the same workers that drew the picture's bands,
before they stop (`lookOnWorkers`): each worker gets the setup's arrays once (`lookShare`, and lets go of its mesh copy),
then bands of rows with their own slices handed over; the sat views come back and are written into place.
`finish-raster.js` `rasterFinish` takes the look as a function, so the picture is a promise only on that path.

The small lakes (`pondRaster`) still run on the finish's thread before the look (0.7 s).

## On the GPU

Where the page's **Use the GPU** switch is on (the finish worker is told `gpu`), `raster-workers.js` `lookGpuOr` tries
`v2/js/finish/gpu-look.js` `gpuTerrainLook` first: `lookSetup` without the box statistics (the rivers' segments and the
lakes), then five WebGPU kernels — the box statistics (an init and two row/column passes), the riverside (each segment's
bell, the most kept by `atomicMax` on the float's bits) and the look itself, one invocation a pixel — and the sat views
read back. The kernels compile in the background as a finish begins (`warmGpuLook`); until they are ready
(`GpuNotReady`), without WebGPU, for a picture too big for one storage buffer, or on any error, the workers draw it
as above, the picture untouched. The GPU counts in f32, so a pixel may differ by one colour step from the CPU's (and
between GPUs); off, the picture is the same on every computer.

Measured, 180K seed 2, 2048 px: Deno 0.8 s on one thread → ~0.25 s (0.035 % of colour channels differ, each by one
step); Chrome, Generate: 0.64 s on the workers → 0.46 s.

## Measured

2.5M cells, seed of `v2/out/hash-finish.mjs`: picture 7.1 s → 5.0 s. All 126 hashed arrays are the same (2.5M on
workers; 250K on the finish's thread).
