# Live reload (dev server only)

When you save a file, `node tuning/dev-server.mjs` brings the open pages up to date without a hand reload. A saved
stylesheet is swapped in place, and so are the view's looks, the palettes and the shaders when only their values
changed. Any other file the page loaded reloads the page, and the view comes back as it was.
The live site doesn't change: only the dev server adds the script. Back to [shared.md](shared.md).

The owner asked on 2026-11-30: "any chance we can get hot reload for the js that reach the browser?"

## What it does

- **Only the pages that loaded the file.** The server learns each page's files from the requests themselves. Each
  request's Referer names the page, module or worker that asked for it, so a page's files are all those reachable from
  it, its workers' included. Saving an Evolution file doesn't touch a Generate tab, and saving a plan or a note
  touches nothing.
- **Saves, not reads.** A file counts as changed only when its modified time did. On Windows, `fs.watch` also reports a
  file that was only read (its last-access time updated, which `fsutil behavior query disablelastaccess` shows on), and
  the world cache's code fingerprint, the history's and other tools read every file a page loads; before this, each of
  those reads reloaded the pages.
- **Saves are gathered.** Changes are sent once saving has paused for 300 ms, so one save-all is one reload.
- **Stylesheets in place.** A changed CSS file the page links is loaded again beside the old one, and the old one is
  dropped once the new one has loaded (no flash). If any other file changed in the same batch, the page reloads.
- **A build isn't thrown away.** While a build is under way, the reload waits and the tab's title starts with ↻. The
  builds counted are Generate's and Import's world and finish, and Evolution's Add detail (`js/build-gate.js`'s slots),
  plus Evolution's history while it builds or replays, and Generate's history while it cuts the land into baronies.
  The reload happens as soon as the build ends. Generate's history itself isn't lost to a reload: it is kept as it
  runs and goes on from there ([world cache](world-cache.md#the-history)).
- **The view comes back.** The camera (globe position and zoom, the map's zoom and pan), the empire history's moment
  and whether it was playing, and Evolution's timeline moment are saved just before the reload and handed back once the
  world is on screen again. The rest already comes back on its own: the world (the world cache), the layer, Globe or
  Map and the side tab (localStorage), and the planet code (the address).
- **`?live=0`** in the address turns it off for that tab.

General hot module replacement isn't possible here. With native ES modules and no build step, the modules that
imported a file keep their old copy, and the pages' state lives inside the modules. A reload with the view kept is the
honest equivalent. The files of looks are the exception, below.

## Looks and shaders in place

A few files hold only looks: values the page reads while it paints. When one of them is saved and **only its named
values changed**, the page takes the new values in place and repaints, with no reload. The files are:

- `v2/js/view/look-config.js` (`LOOK`): the view's look values. A value nobody has moved in this tab takes the new
  default, and so does its Look slider (`js/look-panel.js`); a value someone moved keeps theirs. The beach's defaults
  follow too.
- `v2/js/evolution/looks.js` (`PALETTES`): the terrain palettes. Their colour tables are made again and the view
  repaints.
- The shaders: `v2/js/app/history-glsl.js`, `piece-glsl.js`, `region-glsl.js`, `v2/js/view/projection-glsl.js` and
  `v2/js/view/clouds.js` (their `*_GLSL` text). The globe, the cloud shell, its shadow and the map quad recompile with
  the new text.

How the client decides: it keeps each registered file's text as the page loaded it. When the file is saved, it takes
the named values out of both texts and compares what remains. If they match, it imports a fresh copy of the file
(`?live=…`) and hands its values to the file's handlers. If anything else changed (an import, a function, a new
export, even the line endings), the page reloads as usual. Workers keep their own copy: they use `look-config.js`
only for the coast's geometry, so the swap changes what the page paints, not what a worker computes.

A shader that fails to compile shows Three.js's error in the console, as it would after a reload; fixing it and
saving again recompiles.

## Code

- `tuning/live-reload.mjs`: the server side. It watches the project's files (`fs.watch`, recursive), keeps the request
  graph, serves the event stream at `/__live?page=<path>` and puts the client's script into each page it serves.
- `js/live-reload.js`: the client. It listens on `/__live`, swaps stylesheets and the registered files of looks, and
  waits for builds before reloading.
- `js/live-hooks.js`: what the pages register. `liveBusy(fn)` says a build is under way. `liveView(name, save,
  restore)` keeps a part of the view across a reload, and `whenReady(fn)` waits for the world before restoring it.
  The pages that use them are `js/build-gate.js`, `v2/js/view/planet-view.js` (the camera),
  `v2/js/history/history-layer.js` (the history's moment) and `v2/js/evolution/evolution-main.js` (the timeline and
  its build). `liveSwap(import.meta.url, file, names, apply)` registers a file whose named values can be taken in
  place; `apply(fresh, old)` gets the fresh module and the values as they were. `liveRepaint(fn)` repaints after a
  swap. Their users are `v2/js/evolution/looks.js` (the palettes), `v2/js/view/planet-view.js` (`LOOK` and the
  repaint), `js/look-panel.js` (the sliders) and `v2/js/app/globe-view.js` (the shaders). On the live site nothing
  registers anything visible: without the client, nothing is ever saved, restored or swapped.
