# Playback: watching a history like a playthrough

Part of the [empire history design](../README.md). **Status: proposed, 2026-11-26.** Numbers are placeholders.

A history is meant to be **watched as it happens**, like a playthrough of someone else's game: pick a realm, follow it,
and let the film slow down when something big comes. Compute is not the bottleneck; watching is. At a month a second,
10,000 BCE to 1,450 CE is about 38 hours; at a year a second, about 3 hours. So the viewer fast-forwards quiet stretches
and slows down for the moments that matter, and this file is the tooling for that.

## Scope

**In:** the sim running ahead of the viewer, following realms, the structured chronicle, notifications and auto-slow,
film frames and keyframes for scrubbing.
**Out:** what a month computes ([tick](tick.md)), cadences and the speed slider's steps ([time](time.md)), how each
event is caused (its own topic file).

## Rules

### The sim never depends on what's watched (core)

- [ ] Following a realm, the speed, notifications and scrubbing change **nothing** in the history. No realm is simulated
  in more detail because someone is looking at it. Rolls are keyed ([time](time.md)), so this holds by construction;
  it's written down so nobody is tempted to break it.

### Running ahead (core)

- [ ] The sim runs ahead of the playhead on worker threads, at low priority, with a few workers rather than all (no
  15 minutes of roaring fans). It runs to the end of the chosen era unless stopped.
- [ ] The timeline shows how far is computed; scrubbing past that point waits for the sim.
- [ ] The chronicle and notifications show **only up to the playhead**, so nothing is spoiled.
- [ ] Budget: the full Earth-sized run takes **10–15 minutes on several workers** at most. That's fine: at any
  watching speed the sim stays far ahead. Sleeping baronies and per-era cadences stay in reserve for profiling.

### The chronicle is structured (core)

Every entry is a record, not just text, so notifications, filters and the map can read it:

```
event = { month, type, realms[], baronies[], people_affected, severity 0..1, chain_id, text }
severity = people affected ÷ the realm's people     (scale invariant: counted in people, never baronies or cells)
chain_id  = the war, outbreak, famine or revolt this event belongs to
```

- [ ] Each topic emits its own events (war: declared, battle, siege fallen, peace; disease: outbreak, wave, ended;
  food: famine; stability: revolt, collapse; succession: death of a holder, crisis; diplomacy: title created, vassal
  breaks away; culture and faith: ethnogenesis, schism; tech: a new edge; shocks: volcanic winter).
- [ ] The text is written from the same record (the war's constellation, a battle's name), so it stays in step.

### Following (feature `play.follow`, default on)

- [ ] The viewer follows **one or more realms**. The camera can stay on the first; the chronicle filters to the
  followed set.
- [ ] **Following survives history:** when a followed realm splits, falls or is absorbed, the follow passes to the
  successor holding the largest share of its people (conquered: the conqueror; split: the biggest heir), and the
  chronicle says so. The viewer can switch to another successor at any time.
- [ ] **Follow puts realms in focus; it never changes the view (decided 2026-11-26).** The view stays the viewer's
  choice: switching it on follow would override them, and flip again each time the follow passes to a successor.
  - In any view, the followed realms' borders take a stronger line; the rest of the world keeps its full colour,
    without that line (as an atlas plate outlines its subject state).
  - Views that draw things (trade routes, armies on the move, roads) draw the followed realm's own at full strength and
    everyone else's a little quieter, so the network stays readable around it.
  - Event cards and the chronicle keep the scope they already have.

  Not chosen: a view picked per realm (culture for a conquest realm): the sim can't judge what a viewer wants to see.
- [ ] Later: follow a dynasty, a culture or a faith the same way.

**Off:** no follow; notifications use the whole world.

### Notifications and auto-slow (feature `play.notify`, default on)

The viewer picks **what** to be told about, **where**, and **what happens** when it comes:

| Setting | Values |
|---|---|
| Event kind | Plague, famine, war, battle, siege, revolt, succession crisis, collapse, title created, schism or new people, new edge, volcanic winter; in the early world new hearth, first chiefdom on a landmass, the farming front reaching a new landmass or climate belt |
| Where | Followed realms; their neighbours; the whole world |
| Bar | Minimum `severity` (a plague that touches 1% isn't news; one that touches 30% is) |
| Action | Note in the chronicle only; pop-up; pop-up + slow to month speed; pause |

```
on each event the playhead reaches:
    for each subscription S matching (kind, where) with event.severity >= S.bar:
        act on S.action
    once per chain_id per action        // a war's twentieth battle doesn't pop up again
```

- [ ] **Pop-ups** carry the event's title ("Plague in Varnek"), its chronicle line, and *jump there* (camera to the
  baronies) and *follow this* (add the realm). Several at once stack into one card.
- [ ] **The event card (decided 2026-11-26).** Where the pop-up sits and how it looks:
  - **Docked just above the timeline**, aligned with its left edge: where the eye already is while the film plays. It
    never covers the legend card or the control panel.
  - **A plain card** from the style guide's card family, like the Readout: the head is the event and its year in
    sentence case ("Plague in Varnek, 812"); one chronicle line gives the size in words ("a third of the realm"), never
    in colour; then *Jump there →* and *Follow this*. No alarm red, no ornament: layer colours mark the interface, never
    the data.
  - **A map pin** marks the place while the card is up, so card and map point at the same spot.
  - **Several at once:** one card, "Plague in Varnek, and 2 more", that opens into a short list.
  - **It fades** after `NOTE_SECONDS` unless its action was *pause*; hovering holds it. The chronicle keeps every entry.
  - **On a phone:** a one-line strip above the timeline; a tap opens the card as a sheet, as the Readout does, with
    44 px targets.
  - Built through the `orogen-look` skill, and the event card joins the style guide's components in the same change.

  Not chosen: a corner notification (far from the playhead and the place); a modal (it stops the film, which the
  *pause* action already offers to those who want it).
- [ ] **Slowing ahead of time.** The sim runs ahead, so the playhead knows what's coming: auto-slow eases the speed down
  over the last `LEAD_MONTHS` (~6) before the event, so the viewer sees the build-up (the army gathering, the first
  deaths), not only the blow. Speed returns to where it was once the chain ends, or when the viewer speeds up.
- [ ] Sensible defaults: followed realm: war, plague, famine, revolt, succession crisis, collapse → pop-up + slow;
  neighbours: war on the followed realm → pop-up; world: collapse of a great realm, volcanic winter → chronicle only.
- [ ] Subscriptions are kept between sessions (the viewer's preferences, not part of the history).

**Off:** no pop-ups; speed only changes by hand.

### Auto speed: fast until something happens (core)

**Decided 2026-11-26.** The speed slider's default is **Auto**: the film runs at `FAST_CAP` between events and eases
down before each one (the auto-slow above), then back up when its chain ends. That's how the long quiet stretches (most
of the Neolithic's 6,700 years) pass quickly without hiding them.

```
Auto:   speed = FAST_CAP (~a century a second: the Neolithic in about a minute)
        eased down over LEAD_MONTHS before each event whose subscription says "slow", back up when its chain ends
        never past what the sim has computed: if the sim falls behind, the film waits
Fixed:  the slider's fixed speeds (every month, a month a second, a year a second, ...) stay as they are;
        events still slow the film or pause it if their subscription says so
```

- [ ] `FAST_CAP` is a watchable ceiling, not "as fast as it goes": in the cheap early eras the sim could run the whole
  Neolithic in seconds, and the farming waves would be a blink.
- [ ] A viewer who wants no slowing sets their subscriptions to "chronicle only"; nothing else changes.
- [ ] Viewing only: the sim runs the same months at any speed.

**Neolithic events.** No realm exists at the start, so the default subscriptions (tied to followed realms) have nothing
to fire on until the first chiefdoms. The early world gets event kinds of its own, all world-wide:

| Event | When | Default |
|---|---|---|
| New hearth | Foragers module only (in the core every people farms from the start, [so there are none](../tech/neolithic.md#where-farming-begins-in-the-core-everywhere-at-once)): a [hearth roll](../tech/neolithic.md#where-farming-begins-the-hearth-roll-foragers-module) tames a crop or animal far from anyone who knew it | Pop-up + slow |
| First chiefdom on a landmass | The first title of chiefdom rank on that landmass | Pop-up + slow |
| The farming front reaches a new landmass or climate belt | Farmers pass `SETTLE_PEOPLE` in a barony on a landmass or in a Köppen group with none yet | Pop-up + slow |
| Famine, volcanic winter | As before | As before |

### Film frames and keyframes (core)

Two kinds of snapshot, for two jobs. The viewer always watches stored film frames (the sim is ahead of the playhead),
never the live state.

| | Film frame | Keyframe |
|---|---|---|
| For | Showing and scrubbing the film | Resuming the sim from a point (after closing the tab, or to rebuild a past detail panel) |
| Holds | What the map shows that month: per barony owner, culture, faith, plague and famine marks; armies and their routes | The full live state, **lossless** (same floats the sim uses, so a resumed history is identical) |
| How often | Every month, stored as **only what changed** since the month before (a few KB a month) | Whenever the sim has run `KEY_SECONDS` of compute since the last |
| Where | IndexedDB, with a RAM window around the playhead | IndexedDB on disk; only the live state is in RAM |

- [ ] **Sizes (estimate, Earth, all modules):** the live state is ~120 MB as typed arrays, a few hundred MB as plain
  objects: fine. A keyframe is the same size on disk; writing one takes a second or two in the background. Film frames
  come to tens of MB for the whole run.
- [ ] **Keyframes spaced by compute, not years.** Jumping anywhere then replays at most `KEY_SECONDS`, and keyframes
  come out rare in the sparse Neolithic and dense in the busy castle era with no rule per era.
- [ ] Keyframes may be compressed (the browser's `CompressionStream`), never rounded: rounding a keyframe forks the
  history after a jump.
- [ ] Old keyframes are thinned (every other one dropped) only if the run passes a disk budget. Evolution's
  `frame-pack.js` is the model for packing frames as differences.
- [ ] **Same world in every browser:** `Math.exp` and friends may differ in the last bit between engines, so the sim's
  closed-form fading uses its own small `exp` in plain arithmetic.

### The hover readout (core, decided 2026-11-29)

Hovering a barony while the history shows tells its story at the playhead's month, as lines at the top of the readout
the page already has (on Generate, the world readout), not a card of its own: one readout, and a phone's tap already
opens it as a sheet.

- [x] **The barony:** its name, and "first settled by" its first people ([names](../cultures/README.md#names-the-first-build-decided-2026-11-29)).
- [x] **The realm:** its name; a vassal's line adds "vassal of" its liege, and the top realm when that is another.
  Unheld land says so.
- [x] **The people:** first how many live in the barony, to two figures ("~1,200"), then its name, and how close the barony's speech is to its court's, in words from the culture gap
  (`cultureGap`): *the court's own speech* (under ⅓), *a dialect* (under ⅔), *a far dialect* (under 1), *another
  tongue* (another people). Words, not the number: the gap is a placeholder scale.
  The count rides the film as (POP − b, people) pairs, only when a barony's people have moved by a tenth since the
  film last showed them, or to or from none (`POP_STEP`, `showPeople` in film.js), so the film stays small (owner,
  2026-11-29: "the people numbers in a barony, that isnt in the infobox").
- [x] **Mood:** the people's meter and the lords', each in words (*content*, *uneasy*, *angry*, *in revolt* at ≤ −80,
  where war.js reads revolt; the other bands are placeholders).
- [x] **Techs** (built 2026-12-02; owner: "when hovering the biggest empire … i could see the list of techs it has
  unlocked"): the free realm's techs at the month shown, how many and each by name, the latest first ("of" the free
  realm on a vassal's barony). Not from the film: the worker notes, once a year, the month each realm got each tech off
  the state's tech words (`history-worker.js` `watchTechs`; nothing is forgotten yet, so a realm's techs at a month are
  those got by then), and answers the page's `techsOf` question. A side record beside the film, never read by the sim,
  so the sim still doesn't depend on what's watched; to a year's precision, and a run resumed from a kept checkpoint
  counts what each realm knew there as known all along. When techs can be lost, they go in the film instead.
- [x] **Off with the module:** a line whose module is off isn't shown (no people line without culture).
- [x] **It reads only the film**, never the running sim ([the sim never depends on what's watched](#the-sim-never-depends-on-whats-watched-core)).
  The film has holders, lieges and cultures; it gains each barony's mood **as the readout words it** (built
  2026-11-29): the band of each meter and of the speech gap, recorded as a month's diff only when a word changes
  (`meters.js`, `film.js`), so the month shown is exact. A band moves only once its value is `MOOD_MARGIN` (3) or
  `GAP_MARGIN` (0.03) past the edge it crossed, so a meter idling on an edge doesn't fill the film. Not chosen: the
  meters as numbers, a diff whenever one moved 5 (measured, seed 2, 1,500 years: 9.2 million pairs against 0.8 million
  for everything else, 80 MB, about 600 MB for a full run), or a yearly sample in the keyframes (keyframes are spaced
  by compute and live in the worker, and a sample would be up to a year stale).
  Measured with words (seed 2, 1,500 years): 2.0 million mood pairs, the film 23 MB, still about 2.6 times the rest;
  a margin of 8 saves only a fifth (500 years: 133,000 → 103,000), so most of it is real change. Watch it as runs
  grow; next would be packing the film (`CompressionStream`) or keeping only the newest mood per barony between
  checkpoints.
- [x] **Names** come from the film too: a barony's first culture and a realm's first barony (its seat for a seeded
  realm) are read as the film arrives; a later realm founded on the same barony takes a numeral ("Varnek II").
- Waits: titles and rank words, the ruler's name and dynasty, the barony's people count and food (with the population
  core's readout).

### Vassal arrows (core, built 2026-11-29, removed the same day)

- Removed (owner, 2026-11-29: "remove the vassal arrows they were a bad idea"). They were: a thin arrow from each vassal realm to its liege at the month shown, on the globe and on every map: from the
  area-weighted middle of the vassal's own baronies to the liege's, along the great circle, its head at the liege's
  end (stopping a tenth short, so it points at the middle). A liege holding no land points on up the chain. Read from
  the film's holders and lieges alone. White over the map's halo, as the names (`history-arrows.js`); the card's
  Layers switch **Vassal arrows** hides them (owner, 2026-11-29: "arrow lines from a vassal to liege").
- War arrows, which were to follow them, are dropped with them.

### Peoples' names and the overlay's opacity (core, built 2026-11-29)

- [x] Each people's name across its land, laid by `states-overlay.js nameLayout` on labels from
  `states-view.js labelPoints` over the history's grid, in a worker (`names-worker.js`; on the page the layout held up
  a frame each time, owner 2026-11-29: the film "lags every couple of seconds"); laid again when who lives where
  changes, at most every 1.5 s while the film plays. Drawn in the ground's shader beneath the realm colours (owner,
  2026-11-29: "write the culture text below the barony colors"): each letter from a signed-distance atlas
  (`history-names-atlas.js`), the letters bucketed every 0.5° so a fragment reads only the few near it, all in one
  texture with the atlas (`uHnTex`; the map's shader stays under WebGL's 16 textures). The card's **People names**
  chip hides them.
- [x] **Opacity** on the card fades the whole overlay (the shader's `uHistAlpha` and the names' layer) over
  the land (owner, 2026-11-29: "set the general transparency of the civilization overlay").

## Needs clarifying

- ~~The pop-up's place in the layout and how it looks~~ (decided 2026-11-26: [the event card](#notifications-and-auto-slow-feature-playnotify-default-on), docked above the timeline).
- ~~Whether "follow" also picks what the map shows~~ (decided 2026-11-26: [focus, not a view](#following-feature-playfollow-default-on)).
- `LEAD_MONTHS`, `KEY_SECONDS` and the disk budget.

## Data

| File | Columns |
|---|---|
| `pack.tsv` | Event kinds and their default subscriptions, `FAST_CAP`, `LEAD_MONTHS`, `NOTE_SECONDS`, `KEY_SECONDS`, disk budget |
