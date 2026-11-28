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

## Needs clarifying

- ~~The pop-up's place in the layout and how it looks~~ (decided 2026-11-26: [the event card](#notifications-and-auto-slow-feature-playnotify-default-on), docked above the timeline).
- ~~Whether "follow" also picks what the map shows~~ (decided 2026-11-26: [focus, not a view](#following-feature-playfollow-default-on)).
- `LEAD_MONTHS`, `KEY_SECONDS` and the disk budget.

## Data

| File | Columns |
|---|---|
| `pack.tsv` | Event kinds and their default subscriptions, `FAST_CAP`, `LEAD_MONTHS`, `NOTE_SECONDS`, `KEY_SECONDS`, disk budget |
