# Live reload (dev server only)

When you save a file, `node tuning/dev-server.mjs` brings the open pages up to date without a hand reload. A saved
stylesheet is swapped in place. Any other file the page loaded reloads the page, and the view comes back as it was.
The live site doesn't change: only the dev server adds the script. Back to [shared.md](shared.md).

The owner asked on 2026-11-30: "any chance we can get hot reload for the js that reach the browser?"

## What it does

- **Only the pages that loaded the file.** The server learns each page's files from the requests themselves. Each
  request's Referer names the page, module or worker that asked for it, so a page's files are all those reachable from
  it, its workers' included. Saving an Evolution file doesn't touch a Generate tab, and saving a plan or a note
  touches nothing.
- **Saves are gathered.** Changes are sent once saving has paused for 300 ms, so one save-all is one reload.
- **Stylesheets in place.** A changed CSS file the page links is loaded again beside the old one, and the old one is
  dropped once the new one has loaded (no flash). If any other file changed in the same batch, the page reloads.
- **A build isn't thrown away.** While a build is under way, the reload waits and the tab's title starts with ↻. The
  builds counted are Generate's and Import's world and finish, and Evolution's Add detail (`js/build-gate.js`'s slots),
  plus Evolution's history while it builds or replays. The reload happens as soon as the build ends.
- **The view comes back.** The camera (globe position and zoom, the map's zoom and pan), the empire history's moment
  and whether it was playing, and Evolution's timeline moment are saved just before the reload and handed back once the
  world is on screen again. The rest already comes back on its own: the world (the world cache), the layer, Globe or
  Map and the side tab (localStorage), and the planet code (the address).
- **`?live=0`** in the address turns it off for that tab.

Real hot module replacement isn't possible here. With native ES modules and no build step, the modules that imported
a file keep their old copy, and the pages' state lives inside the modules. A reload with the view kept is the honest
equivalent.

## Code

- `tuning/live-reload.mjs`: the server side. It watches the project's files (`fs.watch`, recursive), keeps the request
  graph, serves the event stream at `/__live?page=<path>` and puts the client's script into each page it serves.
- `js/live-reload.js`: the client. It listens on `/__live`, swaps stylesheets, and waits for builds before reloading.
- `js/live-hooks.js`: what the pages register. `liveBusy(fn)` says a build is under way. `liveView(name, save,
  restore)` keeps a part of the view across a reload, and `whenReady(fn)` waits for the world before restoring it.
  The pages that use them are `js/build-gate.js`, `v2/js/view/planet-view.js` (the camera),
  `v2/js/history/history-layer.js` (the history's moment) and `v2/js/evolution/evolution-main.js` (the timeline and
  its build). On the live site nothing registers anything visible: without the client, nothing is ever saved or
  restored.
