// Evolution — World Orogen's tectonic-history generator, a side page beside Generate and Import
// (plans/V2_FULL_PLANET_PLAN.md). Build New world runs the history in a worker and shows the planet AS IT BUILDS (each
// frame drawn as it arrives, rivers and all); then the whole history is a timeline to scrub and play. Three settings
// (starting continent size, history length, where it should end) and two resolutions (plates, terrain) — "way way fewer
// settings" than the lab (developer). The drawing is the lab's: a shaded equirectangular texture on a globe (fast to
// change every frame), inside V1's page layout, sidebar and bottom sheet.

import Delaunator from 'delaunator';
import { setDelaunator } from '../../../js/sphere-mesh.js';
import { buildSimMesh, meshFromArrays } from '../core/sim-mesh.js';
import { terrainMeshAsync } from '../terrain/terrain-mesh.js';
import { terrainConfig } from '../terrain/terrain-config.js';
import { colorByPlate } from '../view/palettes.js';
import { PlanetView } from '../view/planet-view.js';
import { mountLayerBar, CLIMATE_SUB } from '../view/layer-bar.js';
import { runHistory } from '../app/history-runner.js';
import { TERRAIN_SCENES } from '../tectonics/scenarios/terrain-scenes.js';
import { ENDINGS } from '../tectonics/ending.js';
import { TerrainPlayer } from './terrain-player.js';
import { heightLutOf, CRUST_WORDS, settingOf } from './looks.js';
import { ClimateService, CLIMATE_LAYERS, FINISHED_ONLY_LAYERS, readoutLines } from './climate-view.js';
import { FinishService } from './finish-view.js';
import { GEOLOGY_LAYERS } from './geology-view.js';
import { GEO_FRAME_FIELDS, GEOLOGY_READS } from '../tectonics/model/geology.js';
import { FARMING_LAYERS } from './farming-view.js';
import { FRAME_FIELDS } from '../terrain/terrain-pool.js';
import { gpuOffered, setGpuWanted } from '../terrain/gpu-surface.js';
import { stageClock, pctWords } from '../finish/stage-clock.js';   // (Add detail's progress: the whole, and the stage under way)
import { stageWords } from '../finish/stage-words.js';   // (Add detail's stages, as the loading screen and the card say them)
import { lakesLabel } from '../finish/lake-amount.js';
import { initEvolutionExport } from './export.js';
import { createLoading } from './loading.js';
import { savePlanet, planetBytes, openPlanet } from '../save/planet-file.js';
import { worldKey, findWorld, keepWorld } from '../save/world-cache.js';
import { pageFast } from '../finish/fast-mode.js';
import { DETAIL_STOPS, nearestStop, maxStop, fitSlider, stopWords } from '../../../js/detail-stops.js';
import { buildStarted, buildEnded, stopWaiting, WAIT_WORDS } from '../../../js/build-gate.js';
import { PackedFrame } from '../tectonics/frame-pack.js';
import { SMALL_DEVICE } from '../core/device.js';
import { seedOf, randomSeed, isWordSeed } from '../core/seed.js';
import { fileName } from '../view/export-raster.js';
import { liveBusy, liveView, whenReady } from '../../../js/live-hooks.js';
import { fillTip } from '../../../js/tip-text.js';

setDelaunator(Delaunator);

const MESH_SEED = 12345;               // the sim mesh is the same for every planet (as the lab's); the seed shapes the world on it
const SNAPSHOT_MYR = 10;
const IS_TOUCH = matchMedia('(pointer: coarse)').matches;
const SHARP_AFTER_MS = 300;               // (a scrub draws the lighter texture; the sharper one once it has settled)
// terrain workers: on a phone a few (each holds its own copy of the meshes: memory), elsewhere one per core but one
const WORKERS = Number(new URLSearchParams(location.search).get('workers')) || (IS_TOUCH ? 3 : null);
const SCENE = TERRAIN_SCENES.find(s => s.id === 'cycle');      // the start world, every rule on — its length and ending set here

const $ = id => document.getElementById(id);
const ui = { canvas: $('canvas'), map: $('mapCanvas'), cont: $('sCont'), len: $('sLen'), ending: $('ending'), sim: $('simCells'), terrain: $('terrainCells'),
    seed: $('seedCode'), build: $('generate'), status: $('buildStatus'), timeline: $('timeline'), play: $('playBtn'), time: $('timeSlider'),
    timeLabel: $('timeLabel'), rate: $('rate'), extend: $('extendBtn'), hover: $('hoverInfo'), panel: $('ui'), stats: $('stats'),
    railBuilt: $('railBuilt'), railShown: $('railShown'), ticks: $('timeTicks'), quality: $('quality'), world: $('worldSection'), tmp: $('sTmp'), prc: $('sPrc'), lk: $('sLk'), pd: $('sPd') };

// ── settings ──
ui.ending.innerHTML = ENDINGS.map(e => `<option value="${e.id}">${e.label}</option>`).join('');
const url = new URLSearchParams(location.search);
const setIf = (el, v) => { if (v !== null && [...(el.options ?? [])].some(o => o.value === v)) el.value = v; };
if (url.get('cont')) ui.cont.value = url.get('cont');
if (url.get('len')) ui.len.value = url.get('len');
// (Greenhouse, W/m²; an older link's temp= was the same slider in °C steps of 1)
if (url.get('greenhouse')) ui.tmp.value = url.get('greenhouse'); else if (url.get('temp')) ui.tmp.value = 2 * Number(url.get('temp'));
if (url.get('rain')) ui.prc.value = url.get('rain');
if (url.get('lakes')) ui.lk.value = url.get('lakes');
if (url.get('ponds')) ui.pd.value = url.get('ponds');
// The planet's Temperature and Precipitation (as Generate's): the climate's options, for the preview climate and for Add
// detail — they change the climate only, not the history (plans/V1_NEW_CLIMATE_PLAN.md, phase 7). Lakes (lake-amount.js)
// changes Add detail only: the previews' climates are keyed without it (climateKey), a detailed moment with it (detailKey)
const climateOptions = () => ({ greenhouseWm2: Number(ui.tmp.value), precipScale: Math.max(0, 1 + 0.5 * Number(ui.prc.value)), lakes: Number(ui.lk.value), ponds: Number(ui.pd.value) });
const climateKey = () => `${Number(ui.tmp.value)}|${Number(ui.prc.value)}`;
const detailKey = () => `${climateKey()}|${Number(ui.lk.value)}|${Number(ui.pd.value)}`;   // (Small lakes likewise)
// (a phone builds on 20K plates by default: a 1200 Myr history takes ~40 s on a desktop at 20K, ~85 s at 40K, and a phone's
// cores are several times slower — plans/V2_FULL_PLANET_PLAN.md, step A)
if (IS_TOUCH) ui.sim.value = '20000';
setIf(ui.ending, url.get('end')); setIf(ui.sim, url.get('sim')); setIf(ui.terrain, url.get('terrain'));
ui.seed.value = url.get('seed') ?? String(randomSeed());
// (the seed as typed: a word as it is, a number as the world reads it — core/seed.js)
const seedShown = () => (isWordSeed(ui.seed.value) ? ui.seed.value.trim() : String(seedOf(ui.seed.value)));
// Quality: the two resolutions in one choice (plans/V2_EVOLUTION_UI_PLAN.md) — Custom shows them; a link whose pair is a
// preset shows the preset
const QUALITY = { fast: { sim: '20000', terrain: '160000' }, balanced: { sim: '40000', terrain: '160000' }, best: { sim: '80000', terrain: '640000' } };
const QUALITY_WORDS = { fast: 'Fast', balanced: 'Balanced', best: 'Best', custom: 'Custom' };
ui.quality.value = Object.keys(QUALITY).find(k => QUALITY[k].sim === ui.sim.value && QUALITY[k].terrain === ui.terrain.value) ?? 'custom';
$('customGroup').hidden = ui.quality.value !== 'custom';
ui.quality.addEventListener('change', () => {
    const q = QUALITY[ui.quality.value];
    $('customGroup').hidden = !!q;
    if (q) {
        ui.sim.value = q.sim;
        if (ui.terrain.value !== q.terrain) { ui.terrain.value = q.terrain; setTerrainDetail(); }
    }
    labels(); saveUrl();
});
ui.sim.addEventListener('change', () => { labels(); saveUrl(); });
/** The World section's values, and its one-line summary (shown while it is folded). */
function labels() {
    $('vCont').textContent = `${ui.cont.value}%`; $('vLen').textContent = `${ui.len.value} Myr`;
    const t = Number(ui.tmp.value), p = Math.round(50 * Number(ui.prc.value));
    $('vTmp').textContent = t ? `${t > 0 ? '+' : '−'}${Math.abs(t)} W/m²` : '±0 W/m²';
    $('vPrc').textContent = p ? `${p > 0 ? '+' : '−'}${Math.abs(p)}%` : '±0%';
    const lk = Number(ui.lk.value), pd = Number(ui.pd.value); $('vLk').textContent = lakesLabel(lk); $('vPd').textContent = lakesLabel(pd);
    $('worldSummary').textContent = `Seed ${seedShown()} · ${ui.len.value} Myr · ${QUALITY_WORDS[ui.quality.value]}` +
        (t ? ` · temperature ${$('vTmp').textContent}` : '') + (p ? ` · ${$('vPrc').textContent} rain` : '') + (lk ? ` · lakes ${lakesLabel(lk)}` : '') + (pd ? ` · small lakes ${lakesLabel(pd)}` : '');
    // (the plates' resolution is the one setting a history cannot change: it waits for a build)
    $('worldPending').hidden = !B?.simCells || B.simCells === Number(ui.sim.value);
    // (a world kept in this browser by an earlier version of the code, its settings still the page's: Build new version)
    const old = outdatedShown(), btn = $('rebuildBtn');
    btn.textContent = old ? 'Build new version' : 'Build this world';
    btn.title = old ? `This world was kept in this browser on ${new Date(B.outdated.savedAt).toLocaleString()}, built by an earlier version of the code — build it again with today's`
        : 'Build the world of this seed with these settings';
}
/** Whether the world shown was kept by an earlier version of the history's code, and the settings still name it. */
const outdatedShown = () => !!B?.outdated && B.outdated.key === worldKey({ seed: seedOf(ui.seed.value), cont: Number(ui.cont.value),
    len: Number(ui.len.value), ending: ui.ending.value, sim: Number(ui.sim.value), more: B.moreTo });
for (const el of [ui.cont, ui.len, ui.seed, ui.ending, ui.tmp, ui.prc, ui.lk, ui.pd]) el.addEventListener('input', labels);
// (a new Temperature or Precipitation: the previews' climates are worked out again when shown; a detailed moment keeps
// its old climate — its rivers, ice and Satellite were sculpted by it — until detail is added again; Lakes likewise)
for (const el of [ui.tmp, ui.prc, ui.lk, ui.pd]) el.addEventListener('change', () => { saveUrl(); labels(); dirty = true; updateClimateUi(); });
// ── tooltips (the "?" marks): drawn over the page — V1's own sit inside the panel, which scrolls and so clips what spills
// out of it (developer: "the tooltips are hidden inside the sidebar if they appear towards the right"); to the right of
// the mark where there is room, else above it (always above on a narrow screen: the bottom sheet); a tap shows one ──
const tipEl = document.createElement('div');
tipEl.className = 'evo-tooltip'; tipEl.hidden = true;
document.body.appendChild(tipEl);
let tipFor = null;
function showTip(el) {
    tipFor = el; fillTip(tipEl, el.dataset.tip); tipEl.hidden = false;
    const r = el.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight, m = 8;
    let x = r.right + m, y = r.top + r.height / 2 - h / 2;
    if (innerWidth <= 768 || x + w > innerWidth - m) {
        x = Math.max(m, Math.min(innerWidth - w - m, r.left + r.width / 2 - w / 2));
        y = r.top - h - m;
        if (y < m) y = r.bottom + m;
    }
    tipEl.style.left = `${x}px`; tipEl.style.top = `${Math.max(m, Math.min(innerHeight - h - m, y))}px`;
}
function hideTip() { tipFor = null; tipEl.hidden = true; }
document.addEventListener('pointerover', e => { const t = e.target.closest?.('.tip[data-tip]'); if (t && e.pointerType === 'mouse') showTip(t); });
document.addEventListener('pointerout', e => { if (tipFor && e.pointerType === 'mouse' && !tipFor.contains(e.relatedTarget)) hideTip(); });
document.addEventListener('click', e => {
    const t = e.target.closest?.('.tip[data-tip]');
    if (t) { e.preventDefault(); showTip(t); }                  // (a "?" inside a toggle's label does not flip it)
    else if (tipFor) hideTip();
}, true);
$('sidebarContent').addEventListener('scroll', hideTip, { passive: true });
ui.build.addEventListener('click', () => { ui.seed.value = String(randomSeed()); build(); });   // (New world: a new seed)
// (Settings: this seed, these settings — Build new version on a world kept by earlier code: built with today's)
$('rebuildBtn').addEventListener('click', () => build(outdatedShown()));
// Load planet…: a planet file saved from the Export panel (a phone's picker may not know .orogen: there it shows every file)
if (IS_TOUCH) $('loadFile').removeAttribute('accept');
$('loadBtn').addEventListener('click', () => $('loadFile').click());
$('loadFile').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) loadPlanet(f); });
// …or dropped anywhere on the page (not while the export panel or the tutorial is open over it)
{
    let depth = 0;
    const files = e => [...(e.dataTransfer?.types ?? [])].includes('Files'), covered = () => !$('exportOverlay').classList.contains('hidden') || !$('tutorialOverlay').classList.contains('hidden');
    const drop = on => { $('dropOverlay').hidden = !on; };
    addEventListener('dragenter', e => { if (!files(e) || covered()) return; e.preventDefault(); depth++; drop(true); });
    addEventListener('dragover', e => { if (!files(e) || covered()) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
    addEventListener('dragleave', e => { if (files(e) && --depth <= 0) { depth = 0; drop(false); } });
    addEventListener('drop', e => {
        if (!files(e)) return;
        e.preventDefault(); depth = 0; drop(false);
        const f = e.dataTransfer.files[0];
        if (f && !covered()) loadPlanet(f);
    });
}
// (terrain detail only redraws the terrain: the history is the same at any terrain resolution)
ui.terrain.addEventListener('change', () => setTerrainDetail());
// (more: how far the history was kept going — a link rebuilds the same history, run on as far)
const saveUrl = () => history.replaceState(null, '', `?seed=${encodeURIComponent(seedShown())}&cont=${ui.cont.value}&len=${ui.len.value}&end=${ui.ending.value}&sim=${ui.sim.value}&terrain=${ui.terrain.value}` +
    (Number(ui.tmp.value) ? `&greenhouse=${ui.tmp.value}` : '') + (Number(ui.prc.value) ? `&rain=${ui.prc.value}` : '') + (Number(ui.lk.value) ? `&lakes=${ui.lk.value}` : '') + (Number(ui.pd.value) ? `&ponds=${ui.pd.value}` : '') + (B?.moreTo ? `&more=${B.moreTo}` : ''));
let linkedMore = Number(url.get('more')) || 0;          // (the first build only: a new world starts at its length)
// Keep going: the history runs on in pieces this long, until stopped (a multiple of the step grid and of the snapshot
// interval — pieces of the one history, the same as a single run: tectonics/simulate.js, resume)
const GO_PIECE_MYR = 20;
// …and stops for good when the history holds this much (a frame, packed, is ~28–31 bytes a plate cell with its geological
// record, 13 % of it: ~0.11 GB per 1000 Myr at 40K) — some 12,000 Myr at 40K on a desktop, 6,500 Myr at 20K on a phone
const HISTORY_BYTES = IS_TOUCH ? 400e6 : 1.5e9, FRAME_BYTES_PER_CELL = 31;
ui.seed.addEventListener('keydown', e => { if (e.key === 'Enter') build(); });

// ── drawing: the planet view (view/planet-view.js — the globe and the map, the picture on the GPU or on canvases, the glint,
// the lines, the clouds, the Satellite view drawn ahead, the detail finer than the mesh, the legend, the hover) and the layer
// bar over it (view/layer-bar.js), shared with Generate (plans/SHARED_CORE_PLAN.md U2) ──
mountLayerBar();
const pv = new PlanetView({ isTouch: IS_TOUCH, gpu: url.get('gpu') !== '0', paletteKey: 'orogen.evolution.palette', onChange: viewChanged,
    band: { below: $('timeline'), gap: 26, phones: true }, frameHidden: () => !B?.frames?.length || loading.showing,
    // (the Satellite view drawn ahead only for a moment still kept)
    alive: fin => !!B && [...B.finishes.values()].includes(fin) });
const view = pv.view, gpu = pv.gpu;
console.info(`[evolution] painting ${gpu ? `on the GPU at ${pv.GPU_WIDTH} px` : 'on the CPU'}`);
/** The view changed (view/planet-view.js onChange): drawn again — and the rivers' switches change the card, a Food chip the
 *  link, another layer the climate's chip. */
function viewChanged(what) {
    dirty = true;
    if (what === 'water' || what === 'regime') updateCard();
    if (what === 'farm') saveUrl();
    if (what === 'layer') updateClimateUi();
}
const setLayer = layer => pv.setLayer(layer);
// (the loading screen, for the waits with nothing to watch: loading.js; the first world's over nothing yet)
const loading = createLoading($('buildOverlay'));
let firstWorld = true;
const climate = new ClimateService();   // the climate, on request, for the moment shown (climate-view.js)
const finisher = new FinishService();   // the Finish step, on request, for the moment shown (finish-view.js)
// (one detailed moment per history — its pictures, rivers and climate: ~50 MB on a phone, ~190 MB at 2.5M on a desktop,
// ~320 MB at 10M; the one before is kept until the next is done, so a cancel loses nothing: at most two at once)
/** The bytes of the typed arrays in a finished moment (each buffer once). */
function bytesOf(x, seen = new Set(), depth = 0) {
    if (!x || typeof x !== 'object' || depth > 4) return 0;
    if (ArrayBuffer.isView(x)) { if (seen.has(x.buffer)) return 0; seen.add(x.buffer); return x.buffer.byteLength; }
    let s = 0;
    for (const v of Array.isArray(x) ? x : Object.values(x)) s += bytesOf(v, seen, depth + 1);
    return s;
}
const finishBytes = f => (f.bytes ??= bytesOf({ raster: f.raster, rivers: f.rivers, climate: f.climate }));
// (the Detail slider: the shared stops from 120K, ×1.5 each, up to the finest this machine's memory holds —
// js/detail-stops.js, docs/detail-stops.md; a phone's at 610K. The Terrain detail's choices likewise)
const DETAIL_MIN = DETAIL_STOPS.indexOf(120e3);
fitSlider($('finishCells'), 'evolution', DETAIL_MIN);
for (const o of [...$('terrainCells').options]) if (nearestStop(Number(o.value)) > maxStop('evolution')) o.remove();
const TERRAIN_MAX = Math.max(...[...$('terrainCells').options].map(o => Number(o.value)));
/** The Detail chosen, in cells. */
const detailCells = () => DETAIL_STOPS[Number($('finishCells').value)];
let lastScrub = 0;
const simMeshes = new Map();
const simMeshOf = n => { if (!simMeshes.has(n)) simMeshes.set(n, buildSimMesh(n, MESH_SEED)); return simMeshes.get(n); };

// ── one build: the history streaming in, its terrain, the timeline ──
let B = null;                           // { controller, player, frames, simMesh, tMesh, raster, live, started, endMyr, error }
let playing = false, playTime = 0, lastTick = 0, preparing = null, painted = null, paintedT = null, paintedMesh = null, paintedSharp = false, dirty = true, simRgb = null;

/** A history's state, as build() starts one and loadPlanet() opens one (`o`: what differs). */
function newWorld(o) {
    return { controller: new AbortController(), player: null, frames: [], simMesh: null, tMesh: null, raster: null, live: true, started: performance.now(), error: null, doneText: null,
        climates: new Map(), climateJob: null, problem: null,         // (climates: frame → {tMesh, data}, while this history is open)
        run: null, going: false, wantGo: false, moreTo: 0,                 // (keep going: the history's run, kept to run on)
        finishes: new Map(), finishJob: null, finishNote: null, ...o };   // (finishes: frame → {cells, raster, secs} — the one detailed moment)
}
/** The world shown goes (its history's worker, its detail under way, its terrain's): another takes its place. */
function leaveWorld() {
    $('loadNote').hidden = true;
    loading.clear();                                       // (the old world's waits — Add detail, a terrain — go with it)
    if (B?.finishJob) finisher.cancel();
    B?.controller.abort();
    B?.player?.dispose();
}
/** The view emptied for a world that is starting (`len` Myr long, played as it builds) or opening. */
function clearView(len, { play, label }) {
    saveUrl(); labels();
    ui.world.open = false;                                                            // (the World section folds to its summary)
    playing = play; playTime = 0; preparing = null; painted = null; paintedT = null; paintedMesh = null; paintedSharp = false; dirty = true;
    updateClimateUi();
    setScale(len); ui.time.value = 0; rail();
    pv.blank();                                                                       // (the old world goes at once: a new one is starting)
    ui.timeLabel.textContent = label;
    showPlaying(play);
    ui.timeline.hidden = false;
    updateCard();
}

async function build(fresh = false) {
    const seed = seedOf(ui.seed.value), cont = Number(ui.cont.value) / 100, len = Number(ui.len.value), ending = ui.ending.value;
    const simCells = Number(ui.sim.value), terrainCells = Number(ui.terrain.value);
    // (this world kept in this browser, by today's code: opened instead of built — docs/world-cache.md)
    const ticket = ++buildTicket, key = worldKey({ seed, cont: Number(ui.cont.value), len, ending, sim: simCells, more: linkedMore });
    const kept = fresh ? null : await findWorld(key, pageFast());
    if (ticket !== buildTicket) return;
    if (kept) { linkedMore = 0; loadPlanet(kept.blob, kept); return; }
    leaveWorld();
    const b = B = newWorld({ simCells, endMyr: len, lengthMyr: len, moreTo: linkedMore, seedText: isWordSeed(ui.seed.value) ? ui.seed.value.trim() : null,
        contPct: Number(ui.cont.value), ending, cacheable: true });   // (the settings it was built with, for its planet file and the cache)
    linkedMore = 0;
    // (watching it build is playing it from the start, at the speed chosen — held at the newest moment built)
    clearView(len, { play: true, label: 'Starting…' });
    status(`Starting a world (seed ${seedShown()})…`, 0);
    // (the loading screen until its first moment is drawn — then the history builds in view)
    loading.show('start', { title: 'Starting a world', label: `Seed ${seedShown()} · laying out the plates…`, share: null, opaque: firstWorld });
    firstWorld = false;
    if (IS_TOUCH) ui.panel.classList.add('collapsed');
    await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));            // (let the status paint first)
    if (B !== b) return;
    try {
        b.simMesh = simMeshOf(simCells);
        loading.update('start', { label: `Seed ${seedShown()} · building the start world…` });
        const meshReady = terrainMeshAsync(terrainCells);
        const run = runHistory({ list: 'terrain', scene: SCENE, ending, start: { continentalFraction: cont }, lengthMyr: len, keep: true }, b.simMesh, seed, SNAPSHOT_MYR,
            t => { if (B === b) progress(b, t); },
            frame => { if (B !== b) return; if (!b.frames.length) console.info(`[evolution] first frame simulated at ${((performance.now() - b.started) / 1000).toFixed(1)} s`); b.frames.push(frame); b.player?.addFrame(frame); if (frame.time > Number(ui.time.max)) setScale(frame.time); rail(); },
            b.controller.signal);
        b.tMesh = await meshReady;
        if (B !== b) return;
        b.seed = seed;
        useTerrain(b, b.tMesh, terrainCells);
        if (Number(ui.terrain.value) !== terrainCells) setTerrainDetail();          // (changed while the world was starting)
        simRgb = new Uint8Array(b.simMesh.numCells * 3);
        const done = await run;
        if (B !== b) return;
        b.run = done; b.simMyr = done.time; b.steps = done.steps; b.stopped = done.stopped;
        b.live = false; b.endMyr = b.frames.at(-1).time;
        setScale(b.endMyr); rail();
        b.player.finish();
        const secs = (performance.now() - b.started) / 1000, stop = ENDINGS.find(e => e.id === ending);
        console.info(`[evolution] history: ${(done.ms / 1000).toFixed(1)} s in the worker, of which packing frames ${(done.packMs / 1000).toFixed(1)} s`);
        b.doneText = `${b.endMyr.toFixed(0)} Myr of history in ${secs.toFixed(0)} s · ${done.steps} steps` + (ending === 'none' ? '' : done.stopped ? ` — ends as ${stop.phrase}` : ` — did not reach ${stop.phrase} in time`);
        if (!b.retexturing) status(b.doneText, 1);
        dirty = true;
        updateCard();
        if (b.moreTo > b.simMyr) keepGoing(b, b.moreTo);                  // (a link to a history that was kept going)
        else { b.moreTo = 0; remember(b); }
    } catch (err) {
        if (err.name === 'AbortError' || B !== b) return;
        b.error = err;
        b.problem = `Could not build this world: ${String(err.message).split('\n')[0]}. Try a lower Quality, or reload the page.`;
        status(`Could not build this world: ${err.message}`, null);
        loading.hide('start');
        updateCard();
        console.error(err);
    }
}

/**
 * Keep going: the finished history runs on, a piece at a time, in the worker that ran it (it kept its world), until
 * stopped — or, from a link, until `until` Myr. The pieces make one history: the same as had it been run that long.
 */
async function keepGoing(b, until = Infinity) {
    if (B !== b || !b.run?.more || b.going) return;
    b.going = true; b.wantGo = true; b.live = true;
    b.goFrom ??= b.simMyr; b.goUntil = until; b.goStarted = performance.now();      // (from: where the history first ended)
    updateCard();
    if (until === Infinity) { playTime = builtTo(); ui.time.value = playTime; setPlaying(true); dirty = true; }   // (watch it go on)
    progress(b, b.simMyr);
    let failed = null;
    try {
        while (b.wantGo && B === b && b.simMyr < until - 1e-9) {
            if (b.frames.length * FRAME_BYTES_PER_CELL * b.simMesh.numCells >= HISTORY_BYTES) { b.full = true; break; }
            const to = Math.min(until, b.simMyr + GO_PIECE_MYR);
            if (to > Number(ui.time.max)) { setScale(to); rail(); }
            const r = await b.run.more(to);
            if (B !== b) return;
            b.simMyr = r.time; b.steps = r.steps; b.moreTo = r.time;
            saveUrl();
        }
    } catch (err) {
        if (err.name === 'AbortError' || B !== b) return;
        failed = err; b.run = null;                                             // (its worker is gone)
        console.error(err);
    }
    if (B !== b) return;
    b.going = false; b.wantGo = false; b.live = false; b.endMyr = builtTo();
    setScale(b.endMyr); rail();
    b.player?.finish();
    b.goSecs = (b.goSecs ?? 0) + (performance.now() - b.goStarted) / 1000;
    if (b.full) { b.run.close(); b.run = null; }                             // (its world goes too)
    b.doneText = failed ? `Could not extend the history: ${String(failed.message).split('\n')[0]} — ${b.endMyr.toFixed(0)} Myr of history`
        : `${b.endMyr.toFixed(0)} Myr of history · ${b.steps} steps — extended from ${b.goFrom.toFixed(0)} Myr (${b.goSecs.toFixed(0)} s)` +
            (b.full ? ' — as long a history as this device can hold' : '');
    if (!b.retexturing) status(b.doneText, failed ? null : 1);
    if (failed) { b.problem = `Could not extend the history: ${String(failed.message).split('\n')[0]}`; updateCard(); }
    else remember(b);
    updateCard(); dirty = true;
}

// ── Extend history, on a history opened from a file: the simulation that made it is not in the file, so it is run again
// here from its seed — out of sight, each moment checked against the file's to the bit — and, where every one matches
// (this browser's arithmetic, this version's rules), it runs on from where the file ended. Where one differs (another
// browser, or an earlier World Orogen, built it), the history stays as it is, to view, and says so ──
/** The bytes of two typed arrays (or both absent) the same. */
function sameBytes(a, b) {
    if (!a || !b) return !a && !b;
    if (a.byteLength !== b.byteLength) return false;
    const x = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), y = new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false;
    return true;
}
/** Two frames (PackedFrames) the same: every field as packed, to the bit, and every property — but the fields in `skip`
 *  (those a planet file's frames lack: newer than the file), and then too the properties only `a` (the replay's) has. */
function sameFrame(a, b, skip = null) {
    const older = !!skip?.size, pa = a._packed, pb = b._packed, ka = Object.keys(pa).filter(k => !skip?.has(k)), ma = Object.keys(a).filter(k => !older || k in b);
    if (ka.length !== Object.keys(pb).filter(k => !skip?.has(k)).length || ma.length !== Object.keys(b).length) return false;
    for (const k of ka) {
        const x = pa[k], y = pb[k];
        if (!y || x.type !== y.type || x.length !== y.length || !Object.is(x.bg, y.bg) || x.first !== y.first) return false;
        if (!sameBytes(x.bits, y.bits) || !sameBytes(x.values, y.values) || !sameBytes(x.steps, y.steps) || !sameBytes(x.far, y.far)) return false;
    }
    return ma.every(k => JSON.stringify(a[k]) === JSON.stringify(b[k]));
}
async function replayHistory(b) {
    if (B !== b || b.run || b.replay) return;
    const ctl = new AbortController(), job = b.replay = { ctl, share: 0, started: performance.now() };
    b.controller.signal.addEventListener('abort', () => ctl.abort(), { once: true });          // (the world closed: the replay goes too)
    updateCard();
    let differs = null;
    const total = b.simMyr, onTime = t => {
        if (B !== b) return;
        if (b.replay !== job) { progress(b, t); return; }                                       // (run on: extending)
        job.share = Math.min(1, t / total);
        status(`Running the history again here, so that it can be extended… ${t.toFixed(0)} of ${total.toFixed(0)} Myr · ${((performance.now() - job.started) / 1000).toFixed(0)} s`, job.share);
        updateCard();
    };
    const onFrame = (frame, i) => {
        if (B !== b) return;
        if (i < b.frames.length) {
            if (!differs && !sameFrame(frame, b.frames[i], b.lacking)) { differs = b.frames[i]; ctl.abort(); }
            // (what the file lacked — the geological record, in a file saved before it was kept — taken from the replay)
            else if (!differs && b.lacking?.size) {
                const old = b.frames[i];
                for (const k of b.lacking) if (frame._packed[k]) { old._packed[k] = frame._packed[k]; delete old._open[k]; }
                for (const k of Object.keys(frame)) if (!(k in old)) old[k] = frame[k];
            }
            return;
        }
        // (past the file's end: the history running on — as build()'s)
        b.frames.push(frame); b.player?.addFrame(frame); if (frame.time > Number(ui.time.max)) setScale(frame.time); rail();
    };
    let run = null;
    try {
        run = await runHistory({ list: 'terrain', scene: SCENE, ending: b.ending, start: { continentalFraction: b.contPct / 100 }, lengthMyr: b.lengthMyr, keep: true, collect: false },
            b.simMesh, b.seed, SNAPSHOT_MYR, onTime, onFrame, ctl.signal);
        // (a history kept going before it was saved: run on as far, in the same pieces)
        let { time, steps } = run;
        while (time < b.simMyr - 1e-9 && !differs) ({ time, steps } = await run.more(Math.min(b.simMyr, time + GO_PIECE_MYR)));
        if (differs || steps !== b.steps || Math.abs(time - b.simMyr) > 1e-6) { differs ??= b.frames.at(-1); throw new Error('the history came out otherwise'); }
        if (B !== b) { run.close(); return; }
        console.info(`[evolution] history run again to ${time.toFixed(0)} Myr in ${((performance.now() - job.started) / 1000).toFixed(1)} s: every moment the same as the file's`);
        b.replay = null; b.run = run; b.stopped = run.stopped;
        if (b.lacking?.size) { b.lacking.clear(); b.noGeology = false; dirty = true; }     // (every frame has its record now)
        keepGoing(b);
    } catch (err) {
        run?.close();
        if (B !== b) return;
        b.replay = null;
        if (differs) {
            b.noReplay = true;
            b.doneText = `Run again in this browser, this history comes out otherwise from ${differs.time.toFixed(0)} Myr — another browser, or an earlier World Orogen, built it — so it is here to view, not to extend. Build this world builds it again here, to extend it.`;
            console.info(`[evolution] history run again: it differs from the file's at ${differs.time.toFixed(0)} Myr`);
        } else if (err.name !== 'AbortError') { b.doneText = `Could not run the history again: ${String(err.message).split('\n')[0]}`; console.error(err); }
        status(b.doneText, differs ? null : 1);
        updateCard();
    }
}

/** Draw a build's frames on a terrain mesh: a player of its own (the frames so far handed over; the rest arrive as they come). */
function useTerrain(b, tMesh, cells) {
    const old = b.player;
    b.tMesh = tMesh; b.terrainCells = cells;             // (the setting: a mesh has about that many cells)
    if (gpu) gpu.setMesh(tMesh); else b.raster = pv.tableOf(tMesh);       // (the GPU's triangles, or the CPU's pixel table)
    b.player = new TerrainPlayer({ simMesh: b.simMesh, tMesh, cfg: terrainConfig(), seed: b.seed, shading: pv.SHADING, workers: WORKERS, onBuilt: () => { dirty = true; } });
    for (const f of b.frames) b.player.addFrame(f);
    old?.dispose();
    preparing = null; dirty = true;
}

/** Terrain Detail changed: the same history, its terrain built again at the new resolution (the old one shown until then). */
async function setTerrainDetail() {
    saveUrl();
    const b = B, cells = Number(ui.terrain.value);
    if (!b?.player || b.error) return;                          // (no world yet, or still starting: build() reads the setting)
    if (b.terrainCells === cells) {                              // (back to the detail shown: nothing to build)
        if (b.retexturing) { b.retexturing = null; if (b.doneText) status(b.doneText, 1); }
        loading.hide('terrain');
        return;
    }
    b.retexturing = cells; b.retextureAt = performance.now();
    status(`Building the terrain at ${ui.terrain.selectedOptions[0].textContent.split(' ·')[0]}…`, null);
    // (the loading screen until it is drawn — not over a history being built: that stays in view)
    if (!b.live) loading.show('terrain', { title: 'Building the terrain', label: `At ${ui.terrain.selectedOptions[0].textContent.split(' ·')[0]}: the same history, drawn again…`, share: null });
    try {
        const tMesh = await terrainMeshAsync(cells);
        if (B !== b || b.retexturing !== cells) return;
        useTerrain(b, tMesh, cells);
    } catch (err) {
        if (B === b) {
            b.retexturing = null;
            b.problem = `Could not build the terrain at this detail: ${String(err.message).split('\n')[0]}. Try a lower Terrain detail.`;
            status(`Could not build the terrain: ${err.message}`, null);
            loading.hide('terrain');
            updateCard();
        }
        console.error(err);
    }
}

// ── a planet file opened (plans/V2_SAVE_LOAD_PLAN.md): its history and its detailed moment as they were saved — the
// plates exactly so, in any browser — their terrain, previews and pictures drawn again here, with today's code. The
// history is to view, not to extend: the simulation that made it is not in the file (Build this world builds it again) ──
const mb = n => (n / 2 ** 20).toFixed(0);
// (a phone holds a detailed moment of its own size — ~60 MB at 2048 px — not a desktop's 4096 or 8192 px ones)
const DETAIL_BYTES = IS_TOUCH ? 150e6 : Infinity;
/** A planet file opened — or (`kept`: findWorld's) the world the settings name, kept in this browser by today's code:
 *  the settings as they are on the page, its detailed moment only if today's finish made it. */
async function loadPlanet(file, kept = null) {
    if (!kept) ++buildTicket;                                  // (a build still looking in the cache does not start after it)
    const name = kept ? 'this world, kept in this browser' : file.name || 'the planet file';
    // (a kept world that will not open: built instead, as were it not kept)
    const refuse = why => { if (kept) { console.warn(`[world cache] could not open the kept world (${why}): building it`); build(true); return; } const text = `Could not open ${name}: ${why}`; status(text, null); loading.hide('open'); $('loadNote').textContent = text; $('loadNote').hidden = false; };
    let planet;
    try { planet = await openPlanet(file); } catch (err) { refuse(String(err.message).split('\n')[0]); console.error(err); return; }
    const m = planet.manifest, s = m.settings;
    if (planet.historyBytes > HISTORY_BYTES) { refuse(`its history (${mb(planet.historyBytes)} MB) is longer than this device can hold — open it on a desktop`); return; }
    // (a kept moment detailed by an earlier finish or another fast mode: shown too, marked, as an earlier history is —
    // dropping it threw a 10M moment away at every edit to the ~130 files the finish loads, its output the same or not)
    const withDetail = planet.detailBytes > 0 && planet.detailBytes <= DETAIL_BYTES;
    // (the terrain drawn while scrubbing: as it was, but at most a phone's finest — a kept world's: the page's)
    const terrainCells = kept ? Number(ui.terrain.value) : Math.min(TERRAIN_MAX, s.terrain);
    leaveWorld();
    const b = B = newWorld({ simCells: s.sim, endMyr: m.history.toMyr, lengthMyr: s.len, live: false, loading: true, opened: name, cacheable: !!kept?.historyOk,
        seed: s.seed, seedText: s.seedText ?? null, contPct: s.cont, ending: s.ending, moreTo: s.more || 0, simMyr: m.history.simMyr, steps: m.history.steps, stopped: m.history.stopped,
        // (kept by an earlier version of the history's code: shown, not kept again, until Build new version)
        outdated: kept && !kept.historyOk ? { key: kept.key, savedAt: kept.savedAt } : null });
    // its settings, and the link to them (the same history again, built here) — a kept world's are the page's already
    if (!kept) {
        ui.seed.value = s.seedText ?? String(s.seed); ui.cont.value = s.cont; ui.len.value = s.len; setIf(ui.ending, s.ending); setIf(ui.sim, String(s.sim));
        setIf(ui.terrain, String(terrainCells)); ui.tmp.value = s.greenhouse; ui.prc.value = s.rain; ui.lk.value = s.lakes ?? 0; ui.pd.value = s.ponds ?? -1;   // (a file from before Small lakes: none, as it was made)
        ui.quality.value = Object.keys(QUALITY).find(k => QUALITY[k].sim === ui.sim.value && QUALITY[k].terrain === ui.terrain.value) ?? 'custom';
        $('customGroup').hidden = ui.quality.value !== 'custom';
    }
    clearView(m.history.toMyr, { play: false, label: 'Opening…' });
    status(`Opening ${name}…`, 0);
    // (the loading screen until its moment is drawn)
    loading.show('open', { title: `Opening ${name}`, label: 'Reading the file…', share: 0, opaque: firstWorld });
    firstWorld = false;
    if (IS_TOUCH) ui.panel.classList.add('collapsed');
    try {
        const { mesh, frames, detail, detailNote, lacking } = await planet.read({ detail: withDetail, onProgress: (share, text) => { if (B === b) { status(text, share); loading.update('open', { label: text, share }); } } });
        if (B !== b) return;
        // (a file saved without the mesh's neighbours: the same mesh's, found again here)
        const near = mesh.adjOffset ? mesh : simMeshOf(mesh.numCells);
        b.simMesh = meshFromArrays({ numCells: mesh.numCells, xyz: mesh.xyz, adjOffset: near.adjOffset, adjList: near.adjList });
        b.frames = frames.map(f => new PackedFrame(f));
        // (fields the file's frames lack, read as zeros: left out when its history is run again, and the geology off
        // without its record — until a replay that matches brings the record in)
        b.lacking = new Set(lacking); b.noGeology = GEO_FRAME_FIELDS.some(k => b.lacking.has(k));
        const shown = b.frames[m.detail?.frame ?? 0] ?? b.frames[0];
        // (a file saved before Lakes keyed its moment "greenhouse|rain": Lakes ±0, as it was made; before Small lakes
        // "…|lakes": it has none, Small lakes None — as its settings, ponds absent)
        const parts = detail?.moment.climateKey?.split('|').length ?? 4;
        if (parts === 2) detail.moment.climateKey += '|0';
        if (parts < 4) detail.moment.climateKey += '|-1';
        const older = b.outdated ? ' — built by an earlier version of the code: Build new version (under World) builds it with today’s' : '';
        // (its stamp kept with it — `earlier` — so the card marks it and the cache keeps it again as what it is)
        if (detail && kept && !kept.finishOk) detail.moment.earlier = { finishCode: kept.finishCode, fast: kept.fast ?? '', savedAt: kept.savedAt };
        if (detail) { b.finishes.set(b.frames[detail.frame], detail.moment); b.finishOk = true; b.finishNote = kept ? `Kept in this browser from an earlier session${older}` : `Opened from ${name}`; }
        // (a moment left in the file — too old to read, or more than a phone can show: this moment, ready to be detailed again)
        else if (m.detail) {
            b.loadFrame = shown;
            b.loadNote = detailNote ? `${detailNote} — add detail to see it again.` : `${name} holds this moment in detail, but at ${mb(planet.detailBytes)} MB it is more than a phone can show — add detail to see it at this device’s size.`;
        }
        if (older && !detail) { b.loadFrame = shown; b.loadNote = `${b.loadNote ? `${b.loadNote} ` : ''}Kept in this browser from an earlier session${older}.`; }
        status(`Building the terrain at ${ui.terrain.selectedOptions[0]?.textContent.split(' ·')[0] ?? terrainCells}…`, null);
        loading.update('open', { label: `Building the terrain at ${ui.terrain.selectedOptions[0]?.textContent.split(' ·')[0] ?? terrainCells}…`, share: null });
        const tMesh = await terrainMeshAsync(terrainCells);
        if (B !== b) return;
        b.loading = false;
        useTerrain(b, tMesh, terrainCells);
        simRgb = new Uint8Array(b.simMesh.numCells * 3);
        setScale(b.endMyr);
        playTime = shown.time; ui.time.value = playTime; rail();
        b.player.finish();
        view.finished = true;
        const secs = (performance.now() - b.started) / 1000;
        b.doneText = `Opened ${name} in ${secs.toFixed(0)} s — ${b.endMyr.toFixed(0)} Myr of history · ${b.steps} steps` + (detail ? `, detailed at ${shown.time.toFixed(0)} Myr` : '');
        console.info(`[evolution] opened ${name}: ${b.frames.length} frames, ${mb(planet.historyBytes)} MB of history + ${detail ? mb(planet.detailBytes) : 0} MB of detail in ${secs.toFixed(1)} s`);
        status(b.doneText, 1);
        loading.update('open', { label: detail ? `Painting the detailed ${shown.time.toFixed(0)} Myr…` : `Painting ${shown.time.toFixed(0)} Myr…` });
        saveUrl(); labels(); updateCard(); dirty = true;
    } catch (err) {
        if (B !== b) return;
        if (kept) { refuse(String(err.message).split('\n')[0]); return; }
        b.loading = false; b.error = err;
        b.problem = `Could not open ${name}: ${String(err.message).split('\n')[0]}`;
        status(b.problem, null);
        loading.hide('open');
        updateCard();
        console.error(err);
    }
}


function progress(b, t) {
    if (b.retexturing) return;
    if (b.going) {
        const secs = (performance.now() - b.goStarted) / 1000, linked = b.goUntil !== Infinity;
        status(linked ? `Running on to ${b.goUntil} Myr, as in the link… ${t.toFixed(0)} Myr · ${secs.toFixed(0)} s` : `Extending the history… ${t.toFixed(0)} Myr · ${secs.toFixed(0)} s (from ${b.goFrom.toFixed(0)} Myr)`,
            linked ? Math.min(1, (t - b.goFrom) / Math.max(1, b.goUntil - b.goFrom)) : null);
        return;
    }
    const target = b.lengthMyr, secs = (performance.now() - b.started) / 1000;
    status(t <= target ? `Simulating the history… ${t.toFixed(0)} of ${target} Myr · ${secs.toFixed(0)} s` : `Running on until it ends as asked… ${t.toFixed(0)} Myr · ${secs.toFixed(0)} s`, Math.min(1, t / target));
}
function status(text, share) {
    ui.status.hidden = false;
    ui.status.innerHTML = `${text}${share === null ? '' : `<div class="bar"><i style="width:${(100 * share).toFixed(1)}%"></i></div>`}`;
}

// ── the timeline's scale: the whole history from the start (not only what is built), what is built so far, the moment shown ──
/** The scale runs to `max` Myr (the history's length — or further, when it runs on to reach its ending), with a few labels. */
function setScale(max) {
    ui.time.max = max;
    const step = [100, 200, 250, 300, 500, 1000, 2000, 2500, 5000].find(s => max / s <= 6) ?? 10000, marks = [];
    for (let t = 0; t < max - step * 0.6; t += step) marks.push(t);
    marks.push(max);
    ui.ticks.innerHTML = marks.map(t => `<span style="left:${(100 * t / max).toFixed(2)}%">${t}</span>`).join('');
}
/** The rail: built so far (faint), up to the moment shown (bright). */
function rail() {
    const max = Number(ui.time.max) || 1, built = B?.frames.length ? B.frames.at(-1).time : 0, shown = painted ? painted.time : Number(ui.time.value);
    ui.railBuilt.style.width = `${(100 * Math.min(1, built / max)).toFixed(2)}%`;
    ui.railShown.style.width = `${(100 * Math.min(1, shown / max)).toFixed(2)}%`;
}
/** Latest time the history has reached (a scrub may not go past it while it is still building). */
const builtTo = () => (B?.frames.length ? B.frames.at(-1).time : 0);

/** The recorded frame nearest to time t. */
function frameAt(t) {
    const f = B.frames;
    let lo = 0, hi = f.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (f[mid].time < t) lo = mid + 1; else hi = mid; }
    return lo > 0 && Math.abs(f[lo - 1].time - t) <= Math.abs(f[lo].time - t) ? f[lo - 1] : f[lo];
}

function paint(frame, sharpTable = null, sharp = !!sharpTable) {
    // (a finished moment: its picture instead of the live terrain, on the height layers — and its own climate, at its
    // detail, on the climate layers)
    const fin = finishedShown(frame), T = B.player.terrainOf(frame);
    pv.syncClouds(fin, B.seed);
    if (fin) pv.paintFinished(fin, sharp, frame.time);
    else {
        pv.paintLive({ T, tMesh: B.tMesh, table: B.raster, C: climateOf(frame), sharpTable, legendHead: 'Preview climate — Add detail for this moment’s own',
            // the plates, carried from the sim cells onto the terrain and shaded by it
            cells: (layer, out, shade) => {
                if (layer !== 'plates') return false;
                colorByPlate(frame, simRgb);
                const { cells: sc, weights: sw } = T.sampler;
                for (let t = 0; t < B.tMesh.numCells; t++) {
                    const k = 0.45 + 0.55 * shade[t];
                    for (let ch = 0; ch < 3; ch++) out[3 * t + ch] = Math.min(255, k * (sw[3 * t] * simRgb[3 * sc[3 * t] + ch] + sw[3 * t + 1] * simRgb[3 * sc[3 * t + 1] + ch] + sw[3 * t + 2] * simRgb[3 * sc[3 * t + 2] + ch]));
                }
                return true;
            } });
        if (!B.firstDrawn) { B.firstDrawn = true; console.info(`[evolution] first frame drawn at ${((performance.now() - B.started) / 1000).toFixed(1)} s`); }
    }
    loading.hide('start'); loading.hide('open');
    painted = frame; paintedT = T; paintedMesh = B.tMesh; paintedSharp = sharp;
    updateClimateUi();
    terrainDrawn();
    ui.timeLabel.textContent = `${frame.time.toFixed(0)} Myr`;
    rail();
    stats(T, frame);
}

/** The finished moment shown for a frame on the layer shown, if any (view/planet-view.js shows): on the height layers, and
 *  on the climate layers (a finish brings the moment's own climate) — or null. */
const finishedShown = frame => (B ? pv.shows(B.finishes.get(frame)) : null);

/** Terrain Detail's new terrain drawn (under a preview, or under a detailed moment's picture): its wait over. */
function terrainDrawn() {
    if (!B.retexturing || B.retexturing !== B.terrainCells) return;
    console.info(`[evolution] terrain at ${B.retexturing} cells drawn in ${((performance.now() - B.retextureAt) / 1000).toFixed(1)} s`);
    B.retexturing = null; if (B.doneText) status(B.doneText, 1);
    loading.hide('terrain');
}

// ── the Finish step: on request, for the moment shown — kept per moment while the history is open ──
const CANCEL_GRACE_MS = 600;
// (Add detail refines as Cycles' viewport does — docs/finish-ladder.md: the Finish run first at coarser Details, each pass
// shown as it is done and replacing the one before; the last is the detail chosen. A pass costs ~21.5 s whatever its
// detail (the climate, the ice age, the geology…) plus ~15.6 s per million cells (measured, bench-ladder.mjs). The passes
// are the Detail slider's stops, from the coarsest up: a stop is a pass where it costs at most half the last pass, and at
// least twice the pass before it — the first picture as soon as can be, each pass then a real step finer: 10M → 120K,
// 2M, 10M; 6.7M → 120K, 2M, 6.7M; 2M–4.5M → 120K and itself; 1.4M and under alone. A coarse pass before the last
// paints its picture 2048 wide (finer than its cells still): ~8 s less. ?passes=1 — a developer's: the detail chosen
// alone, as before)
const ONE_PASS = url.get('passes') === '1';
const passWidth = (cells, last) => (IS_TOUCH || (!last && cells < 1e6) ? 2048 : cells >= 5e6 ? 8192 : 4096);
const passCost = (cells, last = true) => (passWidth(cells, last) === 2048 ? 13.5 : 21.5) + 15.6 * cells / 1e6;
/** Add detail's passes up to `final` cells, those above `done` (a pass of this moment already shown, same climate). */
function finishPasses(final, done = 0) {
    if (ONE_PASS) return [final];
    // (judged at full width: the picture's saving would let finer stops in, a later first picture for more in all)
    const out = [], half = 0.5 * passCost(final);
    for (const c of DETAIL_STOPS.slice(DETAIL_MIN)) if (c > done && c < final && passCost(c) <= half && (!out.length || passCost(c) >= 2 * passCost(out.at(-1)))) out.push(c);
    out.push(final);
    return out;
}
async function finishMoment(again = null) {
    const b = B, frame = again?.frame ?? painted;
    if (!b?.simMesh || !frame) return;
    // (the button cancels a finish under way — but not in its first moments: it turns into Cancel where Add detail was,
    // so a double click would otherwise start a finish and stop it at once)
    if (b.finishJob) { if (performance.now() - b.finishJob.startedAt >= CANCEL_GRACE_MS) { stopWaiting('evolution'); finisher.cancel(); } return; }
    setPlaying(false);
    // (the timeline held on the moment taken: in playback it has run ahead of the one drawn, and would move on from it)
    if (!again) { playTime = frame.time; ui.time.value = playTime; dirty = true; rail(); }
    const final = detailCells(), key = detailKey(), had = b.finishes.get(frame);
    // (a moment shown at a coarser pass — a ladder cancelled — goes on from the next pass up, not from the first)
    const passes = again?.passes ?? finishPasses(final, had && had.climateKey === key ? had.cells : 0);
    // (each pass's share of the bar: its cost)
    const costs = passes.map((c, i) => passCost(c, i === passes.length - 1)), weights = costs.map(c => c / costs.reduce((s, x) => s + x, 0));
    let started = performance.now();
    b.finishNote = null; b.finishOk = false;
    b.finishJob = { frame, cells: final, passes, pass: 0, stage: 'starting', share: 0, startedAt: performance.now() };
    loading.show('detail', { title: `Adding detail to ${frame.time.toFixed(0)} Myr`, label: 'Starting…', share: 0 });
    updateClimateUi();
    // (the terrain's fields, and the geological record for the rocks: geology/rocks.js — none from a history saved before
    // it was kept: its frames read the record as zeros, and the finish then makes no geology)
    const slim = Object.fromEntries([...FRAME_FIELDS, ...(b.noGeology ? [] : GEO_FRAME_FIELDS), ...GEOLOGY_READS].map(k => [k, frame[k]]));
    slim.plates = frame.plates.map(p => p && { quat: p.quat });
    // (progress: the passes done, then this pass's by its clock — its stages so far and the one under way, timed by the
    // laps of the finishes before: finish/stage-clock.js — each pass by its weight; and the stage's own share)
    let base = 0, w = weights[0], pass = 0, firstSecs = 0, clock = null;
    const tick = () => { if (!b.finishJob || !clock) return; Object.assign(b.finishJob, { share: base + w * clock.total, task: clock.task }); loading.update('detail', { share: b.finishJob.share, task: clock.task }); updateClimateUi(); };
    const onStage = s => { if (!b.finishJob) return; b.finishJob.stage = s; loading.update('detail', { label: `${passes.length > 1 ? `Pass ${pass + 1} of ${passes.length} · ` : ''}${stageWords(s)}…` }); clock.begin(s); };
    const onProgress = p => { if (b.finishJob) clock.progress(p); };
    try {
        // (it starts once every tab's builds fit the machine's memory — Cancel drops the wait: build-gate.js)
        if (!await buildStarted('evolution', final, () => loading.update('detail', { label: WAIT_WORDS }))) throw new DOMException('Waiting cancelled', 'AbortError');
        started = performance.now();                                            // (its time from here: the wait not counted)
        const { simMesh } = b;
        // (a small device: the finish's own surface workers few, the terrain's workers let go while it runs — every worker
        // holds its copies of the meshes, and a phone closes a tab at well under 2 GB — and the finishing worker let go after
        // unless its mesh takes long to build again)
        if (SMALL_DEVICE) b.player?.rest();
        for (; pass < passes.length; pass++) {
            const cells = passes[pass], last = pass === passes.length - 1, width = passWidth(cells, last);
            base = weights.slice(0, pass).reduce((s, x) => s + x, 0); w = weights[pass];
            Object.assign(b.finishJob, { pass, passCells: cells, stage: 'starting' });
            clock?.stop(); clock = stageClock({ page: 'evolution', cells, onTick: tick }); tick();
            // (a pass before the last keeps the worker, and the last pass's meshes it built ahead, on a desktop)
            const res = await finisher.finish({ frame: slim, simMesh: { numCells: simMesh.numCells, xyz: simMesh.xyz, adjOffset: simMesh.adjOffset, adjList: simMesh.adjList }, seed: b.seed, cells, width, climateOptions: climateOptions(), poolSize: SMALL_DEVICE ? 3 : null, keepCells: SMALL_DEVICE ? 0 : final },
                { onStage, onProgress, keep: !SMALL_DEVICE && (!last || cells >= 2.5e6) });
            clock.done(res.ms);
            if (B !== b) return;
            const secs = (performance.now() - started) / 1000;
            if (!pass) firstSecs = secs;
            // (one detailed moment: each pass replaces the one before — and the moment detailed before — now that it is done)
            b.finishes.clear();
            b.finishes.set(frame, { cells, raster: res.raster, rivers: res.rivers, climate: res.climate, stats: res.stats, secs, climateKey: key });
            b.finishOk = true; b.finishJob.share = base + w; dirty = true;
            b.finishNote = `Detail added in ${secs.toFixed(0)} s` + (passes.length > 1 ? ` (${passes.map(cellsWords).join(' → ')}, the first shown at ${firstSecs.toFixed(0)} s)` : '') +
                (again ? ' (after running short of memory: the moment kept in detail before was let go to make room)' : '');
            console.info(`[evolution] finish of ${frame.time.toFixed(0)} Myr at ${cells} cells (pass ${pass + 1} of ${passes.length}): on screen at ${secs.toFixed(1)} s, ${(finishBytes(b.finishes.get(frame)) / 2 ** 20).toFixed(0)} MB kept`, Object.fromEntries(Object.entries(res.ms).map(([k, v]) => [k, +(v / 1000).toFixed(1)])), res.stats);
            view.finished = true;
            if (view.layer === 'plates') setLayer('terrain');
            // (the first pass on screen: the loading screen goes — the passes after it sharpen the moment in view)
            loading.hide('detail');
            updateClimateUi();
        }
        remember(b);                                                            // (kept in this browser, with its history)
    } catch (err) {
        // (out of memory — every worker of a page shares one browser process: the finishing worker is let go, its memory
        // with it, and the finer details are named as the likely cause)
        const oom = /allocation failed|out of memory/i.test(String(err.message));
        if (oom) finisher.cancel();
        // (once: the moment kept in detail let go — it holds memory — and the finish tried again in a fresh worker, the old
        // one's memory gone with it)
        // (a ladder: from the pass that ran short — the passes before it let go with the rest)
        if (oom && !again && B === b) {
            b.finishes.clear(); b.finishJob = null; dirty = true;
            console.warn('[evolution] out of memory finishing: the detailed moment kept and the old worker let go, trying again');
            setTimeout(() => finishMoment({ frame, passes: passes.slice(pass) }), 300);
            return;
        }
        const kept = b.finishes.get(frame);
        if (B === b) b.finishNote = err.name === 'AbortError' ? 'Adding detail cancelled' + (kept && pass ? ` — kept at ${cellsWords(kept.cells)}` : '')
            : oom ? 'Not enough memory for this detail — try a coarser one, or close other tabs (other World Orogen tabs can share this one’s memory)' : `Could not add detail: ${String(err.message).split('\n')[0]}`;
        if (err.name !== 'AbortError') console.error(err);
    } finally {
        buildEnded('evolution');
        clock?.stop();
        b.player?.wake();
        loading.hide('detail');
        if (B === b && b.finishJob?.frame === frame) { b.finishJob = null; dirty = true; updateClimateUi(); }
    }
}

// ── the context card (plans/V2_EVOLUTION_UI_PLAN.md; developer, 2026-10-13: the page was "too sparse and confusing. It
// isn't intuitive what a user should be doing"): one card that says what is on screen and the one thing to do next —
// Add detail, Cancel, Export — its button mirrored on the timeline, beside the moment chosen. One moment of a history is
// kept in detail; the timeline's moments are previews — the card says when adding detail replaces the one kept (the
// button says what it does, not what it costs: developer, "the 'replace' wording on the timeline is a bit confusing") ──
const cellsWords = n => (n >= 1e6 ? `${n / 1e6}M` : `${n / 1e3}K`);
/** The history's one detailed moment, as [frame, finished], or null. */
const detailedOf = b => (b?.finishes.size ? b.finishes.entries().next().value : null);
const showIf = (el, on) => { el.hidden = !on; return on; };
/** The card, the timeline's button and badge, the Extend history button, the sheet's line and the Satellite tab's lock. */
function updateCard() {
    const b = B, frame = painted, job = b?.finishJob, det = detailedOf(b), detFrame = det?.[0], fin = det?.[1];
    const isDet = !!frame && frame === detFrame, cells = detailCells();
    // (on a desktop, once the history is there, the Finish's meshes are built ahead — those it keeps, from 2.5M: the first
    // Add detail skips ~3 s of building them — once per world and detail: not again after a cancel or a run out of memory
    // let the worker go)
    if (b && !b.live && !b.loading && b.simMesh && !job && !SMALL_DEVICE && cells >= 2.5e6 && b.prepared !== cells) {
        b.prepared = cells;
        finisher.prepare(cells, b.simMesh.numCells);
    }
    const t = frame ? frame.time.toFixed(0) : '', dt = detFrame?.time.toFixed(0), pct = job ? (100 * Math.min(1, job.share)).toFixed(0) : 0;
    // the one thing to do next: the card's button and the timeline's
    let main = 'Add detail', short = main, title = 'Sculpt the moment shown again, in detail: its rivers, lakes and glaciers, its own climate, the Satellite view and its geology (seconds to a few minutes)';
    // (a ladder's pass: which, of how many, at what detail — docs/finish-ladder.md)
    const passOf = job && job.passes.length > 1 ? `pass ${job.pass + 1} of ${job.passes.length}, ${cellsWords(job.passCells ?? job.passes[0])}` : null;
    if (job) { main = short = `Cancel · ${pct}%`; title = `Adding detail to ${job.frame.time.toFixed(0)} Myr (${passOf ? `${passOf}: ` : ''}${stageWords(job.stage).toLowerCase()}${job.task != null ? ` ${pctWords(job.task)}` : ''}; ${pct} % in all) — click to cancel${passOf ? '; the passes done stay' : ''}`; }
    else if (isDet) { main = short = 'Export'; title = 'Save this detailed moment as map files: heightmaps (the sea floor too), a land mask and the colour map'; }
    else if (detFrame) title = `Add detail to ${t} Myr — it replaces the detailed ${dt} Myr once it is done (one moment is kept in detail)`;
    for (const [btn, label] of [[$('cardAction'), main], [$('timelineAction'), short]]) {
        btn.disabled = !frame || !b?.simMesh;
        btn.textContent = label; btn.title = title;
        btn.classList.toggle('busy', !!job);
    }
    $('finishBar').hidden = $('cardBar').hidden = !job;
    if (job) for (const bar of [$('finishBar'), $('cardBar')]) bar.firstElementChild.style.width = `${(100 * Math.min(1, job.share)).toFixed(1)}%`;
    // what is on screen: the moment, a preview or detailed
    const refining = !!passOf && frame === job.frame;
    const badge = !frame ? null : refining ? `Pass ${job.pass + 1}/${job.passes.length} · ${cellsWords(job.passCells ?? job.passes[0])}` : isDet ? `Detailed · ${cellsWords(fin.cells)}` : 'Preview';
    for (const el of [$('cardBadge'), $('momentBadge')]) {
        if (showIf(el, !!badge)) { el.textContent = badge; el.classList.toggle('detailed', isDet); }
    }
    // (before its first moment: a planet file opening, until it is drawn; a world starting; or either failed — the note
    // below says why)
    const failed = !!b?.error, opening = !!b?.opened && !failed;
    $('cardTitle').textContent = frame ? `${t} Myr` : failed ? (b.opened ? 'Could not open' : 'Could not start') : opening ? 'Opening…' : 'Starting…';
    const computing = !!b?.live && !b.going;
    $('cardText').textContent = !frame ? (b?.problem ? '' : opening ? 'Opening a planet file…' : 'A new world is starting…')
        : job ? `Adding detail to ${job.frame.time.toFixed(0)} Myr${passOf ? ` — ${passOf}` : ''}: ${stageWords(job.stage).toLowerCase()}…${job.task != null ? ` ${pctWords(job.task)} (${pct} % in all)` : ''}` + (isDet ? ' Each pass sharpens the one shown; cancel keeps it.' : '')
        : isDet ? 'This moment, sculpted in detail. Look around — Satellite, Climate and Geology show it at its detail — then export it as map files.'
        : playing ? (computing ? 'Computing the history — scrub through any of it as it fills in. Pause on a moment you like, then add detail.' : 'Pause on a moment you like, then add detail.')
        : 'This is a preview. Add detail sculpts it again, finely: rivers and lakes, glaciers, its own climate, the Satellite view and its geology — ready to export.';
    showIf($('detailGroup'), !!frame && !job);
    showIf($('waterGroup'), isDet && !job);
    const again = $('cardAgain'), stale = isDet && fin.climateKey !== detailKey(), earlier = isDet && !!fin.earlier;
    if (showIf(again, isDet && !job && (fin.cells !== cells || stale || earlier))) again.textContent = stale ? 'Add detail again with the new climate' : earlier && fin.cells === cells ? 'Add detail again with today’s finish' : `Add detail again at ${cellsWords(cells)}`;
    if (showIf($('cardDetailed'), !!detFrame && !isDet)) {
        $('cardDetailed').innerHTML = (job ? `Replaces the detailed ${dt} Myr once it is done.` : `Replaces the detailed ${dt} Myr — one moment is kept in detail.`) +
            ` <a href="#" data-t="${detFrame.time}">Go to ${dt} Myr</a>`;
    }
    const note = b?.problem ? b.problem
        : stale && !job ? 'Detailed with the Temperature, Precipitation and Lakes as they were — its rivers, ice and Satellite view too.'
        : earlier && !job ? `Kept in this browser: detailed ${new Date(fin.earlier.savedAt).toLocaleString()} by an earlier version of the finish${fin.earlier.fast !== pageFast() ? ' (or another fast mode)' : ''} — Add detail again makes it with today’s.`
        : b?.finishNote && (isDet || !b.finishOk) ? b.finishNote
        : b?.loadNote && frame === b.loadFrame && !job ? b.loadNote : null;
    if (showIf($('cardNote'), !!note)) $('cardNote').textContent = note;
    // Extend history: once the history has reached its end — Stop while it runs on, Stopping… until its piece is done
    const ext = ui.extend, replay = b?.replay, canReplay = !!b?.opened && !b.run && !b.noReplay && !b.loading && !b.error;
    if (showIf(ext, !!b?.run?.more || canReplay)) {
        if (!b.run) {
            // (a history opened from a file: run again first — Stop while it is)
            ext.disabled = false;
            ext.classList.toggle('on', !!replay);
            ext.textContent = replay ? `Stop · ${Math.round(100 * replay.share)}%` : 'Extend history';
            ext.title = replay ? 'Stop running the history again (you can start it again later)'
                : 'Run the history on from where it ended — first run again here from its seed, out of sight, as long as it took to build (a planet file holds the history, not the simulation that made it)';
        } else {
            ext.disabled = b.going && !b.wantGo;
            ext.classList.toggle('on', b.going);
            ext.textContent = !b.going ? 'Extend history' : b.wantGo ? 'Stop extending' : 'Stopping…';
            ext.title = !b.going ? 'Run the history on from where it ended, for as long as you like' : b.wantGo ? 'Stop the history here (you can extend it again later)' : 'Stopping once this piece of history is done';
        }
    }
    // (the collapsed bottom sheet: the moment and what is going on, in a line)
    $('sheetLine').textContent = b?.problem && !frame ? b.problem : !frame ? (b?.loading ? 'Opening a planet…' : 'Starting a world…') : `${t} Myr · ${badge}` + (job ? ` · adding detail${passOf ? ` ${job.pass + 1}/${job.passes.length}` : ''} ${pct}%` : computing ? ' · computing the history…' : b?.going ? ' · extending the history…' : replay ? ' · running the history again…' : '');
    // Satellite and Geology come with detail: their tabs locked on previews
    const satOk = !!(frame && b?.finishes.get(frame)?.climate?.raster?.sat), geoOk = !!(frame && b?.finishes.get(frame)?.raster.geology), farmOk = !!(frame && b?.finishes.get(frame));
    document.querySelector('#mapTabs [data-layer="satellite"]').classList.toggle('locked', !satOk);
    $('mobileViewSwitch').querySelector('option[value="satellite"]').textContent = satOk ? 'Satellite' : 'Satellite (with detail)';
    document.querySelector('#mapTabs [data-layer="geology"]').classList.toggle('locked', !geoOk);
    $('mobileGeology').label = geoOk ? 'Geology' : 'Geology (with detail)';
    document.querySelector('#mapTabs [data-layer="farming"]').classList.toggle('locked', !farmOk);
    $('mobileFarming').label = farmOk ? 'Food' : 'Food (with detail)';
    pv.syncLegendCard(isDet);
}
/** The card's and the timeline's button: Cancel while adding detail; Export on the detailed moment; else Add detail. */
function mainAction() {
    const b = B, frame = painted;
    if (!b || !frame) return;
    if (!b.finishJob && b.finishes.get(frame)) exportPanel.open();
    else finishMoment();
}

// ── the export (plans/V2_FULL_PLANET_PLAN.md C): the finished moment shown, as map files — V1's dialog ──
// (the panel: every map as colour and as data, in a projection — v2/js/view/export-panel.js, export.js)
// …and beside the maps the planet file (plans/V2_SAVE_LOAD_PLAN.md): the history and its detailed moment, to open again
// later without building them again
const planetFile = {
    status: ({ fin }) => (B.live || B.going
        ? { ok: false, note: 'Once the history has finished building, it can be saved here with this detailed moment' }
        : { ok: true, note: `The ${B.endMyr.toFixed(0)} Myr history and this detailed moment, to open again later · about ${Math.round(planetBytes(B.frames, fin) / 2 ** 20)} MB before compression` }),
    save: async ({ frame, fin }, progress) => {
        const b = B;
        if (b.finishes.get(frame) !== fin) throw new Error('this moment is no longer the detailed one');
        const { blob } = await savePlanet({ ...planetOf(b, frame, fin), onProgress: progress });
        return { blob, name: fileName(['orogen', b.seedText ?? b.seed, `${Math.round(frame.time)}Myr`], 'orogen') };
    },
};
/** A world's planet file's parts (savePlanet's): its settings, its history, and its detailed moment if `fin`. */
function planetOf(b, frame, fin) {
    const [greenhouse, rain, lakes = 0, ponds = 0] = (fin?.climateKey ?? detailKey()).split('|').map(Number);
    return {
        settings: { seed: b.seed, ...(b.seedText ? { seedText: b.seedText } : {}), cont: b.contPct, len: b.lengthMyr, ending: b.ending, sim: b.simCells, terrain: b.terrainCells, greenhouse, rain, lakes, ponds, more: b.moreTo || 0 },
        history: { frames: b.frames, simMesh: b.simMesh, simMyr: b.simMyr, steps: b.steps, stopped: b.stopped ?? null, snapshotMyr: SNAPSHOT_MYR, omit: [...(b.lacking ?? [])] },
        detail: fin ? { frame, fin } : null };
}
// ── the world cache (docs/world-cache.md): a world built here, its history done, kept in this browser's IndexedDB as its
// planet file — again with its detailed moment once one is done — so the same settings open it next session instead of
// building it, while the code is the same (build(), findWorld) ──
let buildTicket = 0;
async function remember(b) {
    if (!b.cacheable || b.live || b.going || !b.frames.length) return;
    if (b.remembering) { b.rememberAgain = true; return; }
    b.remembering = true;
    try {
        do {
            b.rememberAgain = false;
            const [frame, fin] = detailedOf(b) ?? [], started = performance.now();
            const { blob } = await savePlanet(planetOf(b, frame, fin));
            const key = worldKey({ seed: b.seed, cont: b.contPct, len: b.lengthMyr, ending: b.ending, sim: b.simCells, more: b.moreTo });
            // (a moment from an earlier finish keeps its own stamp: kept again with its history, still marked earlier)
            if (await keepWorld(key, blob, { detail: fin ? { time: frame.time, cells: fin.cells } : null, fast: fin?.earlier?.fast ?? pageFast(), finishCode: fin?.earlier?.finishCode ?? null })) {
                console.info(`[world cache] kept ${key}${fin ? ` with ${frame.time.toFixed(0)} Myr at ${cellsWords(fin.cells)}` : ''}: ${mb(blob.size)} MB in ${((performance.now() - started) / 1000).toFixed(1)} s`);
            }
        } while (b.rememberAgain);
    } catch (err) { console.warn('[world cache] could not keep this world', err); } finally { b.remembering = false; }
}
const exportPanel = initEvolutionExport({
    moment: () => { const frame = painted, fin = frame && B?.finishes.get(frame); if (!fin) return null; setPlaying(false); return { frame, fin, seed: B.seedText ?? B.seed, cloudSeed: B.seed }; },
    look: () => ({ lut: heightLutOf(view.palette), exaggeration: pv.SHADING.exaggeration, water: view.water, riverQ: view.riverQ, riverWidth: view.riverWidth, byRegime: view.byRegime, deposit: view.deposit }),
    centerLon: () => view.centerLon, projection: () => (view.mode === 'map' ? { id: view.projection, opts: view.projOpts } : null), isTouch: IS_TOUCH, planetFile,
    // (an export wider than the picture: the whole planet drawn with the detail finer than the mesh, in bands)
    // (its valleys cut along the rivers it draws alone)
    fine: (fin, _seed, W, onProgress, win = { W, x0: 0, y0: 0, w: W, h: W >> 1 }) => pv.detail.window(fin, B.seed, win, null, onProgress, view.water && fin.rivers ? view.riverQ : Infinity) });

// ── the climate (step D): calculated on request for the moment shown, kept per moment while the history is open ──
const climateOf = frame => { const e = B?.climates.get(frame); return e && e.tMesh === B.tMesh && e.key === climateKey() ? e.data : null; };
// Preview climates are kept while the history is open, within a memory budget: each holds the 1° grid's fields
// (≈ 9.5 MB) and ≈ 13 bytes per terrain cell. Any made for other settings or another terrain mesh go at once, then the
// oldest — so scrubbing through many moments on the Climate tab no longer fills a phone's memory.
const CLIMATE_BUDGET = IS_TOUCH ? 120e6 : 600e6;
function keepClimate(b, frame, entry) {
    for (const [f, e] of b.climates) if (e.tMesh !== entry.tMesh || e.key !== entry.key) b.climates.delete(f);
    b.climates.delete(frame);
    b.climates.set(frame, entry);
    const each = 9.5e6 + 13 * entry.tMesh.numCells;
    while (b.climates.size > 1 && b.climates.size * each > CLIMATE_BUDGET) b.climates.delete(b.climates.keys().next().value);
}

async function calculateClimate() {
    const b = B, frame = painted, T = paintedT;
    if (!b?.tMesh || !frame || paintedMesh !== b.tMesh || b.climateJob || climateOf(frame)) return;
    setPlaying(false);                                  // (it is this moment you are looking at)
    const tMesh = b.tMesh, started = performance.now(), key = climateKey();
    b.climateJob = { frame };
    updateClimateUi();
    try {
        const data = await climate.compute(tMesh, T.heightKm, climateOptions());
        if (B !== b) return;
        keepClimate(b, frame, { tMesh, data, key });
        if (b.problem?.startsWith('Could not work out the climate')) b.problem = null;
        const secs = (performance.now() - started) / 1000;
        console.info(`[evolution] climate for ${frame.time.toFixed(0)} Myr: ${(data.ms / 1000).toFixed(2)} s in the worker, ${secs.toFixed(2)} s in all`);
        if (!CLIMATE_LAYERS.has(view.layer)) setLayer('koppen');
    } catch (err) {
        if (B === b) b.problem = `Could not work out the climate for ${frame.time.toFixed(0)} Myr: ${String(err.message).split('\n')[0]}`;
        console.error(err);
    } finally {
        if (B === b) { b.climateJob = null; dirty = true; updateClimateUi(); }
    }
}

/** The Calculate button, the moments with a climate, the season choice, and the chip over the planet. */
function updateClimateUi() {
    const b = B, frame = painted, have = frame ? climateOf(frame) : null, job = b?.climateJob;
    const fin = frame && b ? b.finishes.get(frame) : null;
    // (the Climate tab works the climate out by itself — about a second — for the moment paused on; a finished moment brings
    // its own. Once per moment and terrain detail: a failure is not retried in a loop)
    if (b && CLIMATE_SUB.has(view.layer) && frame && !playing && !have && !fin?.climate && !job && !b.finishJob && paintedMesh === b.tMesh) {
        const key = `${frame.time}|${b.terrainCells}|${climateKey()}`;
        if (!(b.autoClimate ??= new Set()).has(key)) { b.autoClimate.add(key); setTimeout(() => calculateClimate(), 0); }
    }
    const chip = $('climateChip'), shown = frame ? finishedShown(frame) : null, t = frame ? frame.time.toFixed(0) : '';
    let text = null, act = null;
    if (frame && GEOLOGY_LAYERS.has(view.layer) && b.noGeology) {
        text = 'This planet was saved before Evolution kept a record of its rocks — Build this world (under World) builds its history again with one, to see its geology';
    } else if (frame && (view.layer === 'satellite' || GEOLOGY_LAYERS.has(view.layer) || FARMING_LAYERS.has(view.layer)) && !shown && !b.finishJob) {
        // (none while detail is added: its loader and the Add detail button show it — the owner, 2026-12-01)
        const fjob = b.finishJob, again = !!fin && GEOLOGY_LAYERS.has(view.layer);
        const what = view.layer === 'satellite' ? 'Satellite view comes' : GEOLOGY_LAYERS.has(view.layer) ? 'Geology views come' : 'Food views come';
        text = fjob ? `Adding detail to ${fjob.frame.time.toFixed(0)} Myr…` : again ? `${t} Myr was detailed before its geology was — add detail again to see it`
            : `The ${what} with detail — add detail to ${t} Myr to see ${view.layer === 'satellite' ? 'it' : 'them'}`;
        act = fjob ? null : again ? 'Add detail again' : 'Add detail';
    } else if (frame && CLIMATE_SUB.has(view.layer) && !shown && !have) {
        text = job ? `Working out the climate of ${job.frame.time.toFixed(0)} Myr…` : playing ? 'Pause on a moment to see its climate' : `No climate for ${t} Myr`;
        act = job || playing ? null : 'Calculate';
    }
    chip.hidden = !text;
    if (text) { $('climateChipText').textContent = text; $('climateChipBtn').hidden = !act; $('climateChipBtn').textContent = act ?? ''; }
    updateCard();
}

function stats(T, frame) {
    if (!$('statsDetails').open) return;
    const h = T.hyps, km = v => `${Math.round(v * 1000).toLocaleString()} m`;
    ui.stats.innerHTML = `<div>${frame.time.toFixed(0)} Myr</div><div>Land: ${(100 * h.landShare).toFixed(1)} % of the planet</div>` +
        `<div>Below 400 m: ${(100 * h.below400).toFixed(0)} % of the land</div><div>Median land: ${km(h.landKm[2])} · 90 % below ${km(h.landKm[4])}</div>` +
        `<div>Plates: ${frame.plates.filter(p => p.alive && !p.isBackground).length}</div>`;
}

function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.1, (now - lastTick) / 1000);
    lastTick = now;
    if (B?.player && B.frames.length) {
        // wall-clock playback at the speed chosen; a frame still being built holds the clock, and so does the newest
        // moment built while the history is still arriving (it goes on as the next arrive)
        if (playing && B.player.isReady(frameAt(playTime))) {
            playTime += dt * Number(ui.rate.value);
            const end = builtTo();
            if (playTime >= end) { playTime = end; if (!B.live) setPlaying(false); }
            ui.time.value = playTime;
        }
        const frame = frameAt(Number(ui.time.value));
        // (paused and settled: the sharper texture — on the CPU once its table is built; on the GPU every moment is that
        // sharp, but a detailed moment's picture is painted on a canvas still)
        const settled = !playing && now - lastScrub > SHARP_AFTER_MS;
        const sharpTable = settled && !gpu ? pv.sharpTableOf(B.tMesh) : null, sharp = gpu ? settled && pv.SHARP_WIDTH > 0 : !!sharpTable;
        if (B.player.isReady(frame)) { if (frame !== painted || dirty || sharp !== paintedSharp) { paint(frame, sharpTable, sharp); dirty = false; } }
        else if (!preparing && !(B.drawFailed?.frame === frame && now < B.drawFailed.retryAt)) {
            const b = B;
            const p = preparing = b.player.prepare(frame)
                .then(() => { if (b.drawFailed?.frame === frame) { b.drawFailed = null; b.problem = null; updateCard(); } })
                .catch(err => {
                    console.error(err);
                    if (B !== b) return;
                    const tries = (b.drawFailed?.frame === frame ? b.drawFailed.tries : 0) + 1;
                    b.drawFailed = { frame, tries, retryAt: performance.now() + (tries >= 3 ? Infinity : 2000 * tries) };
                    b.problem = `Could not draw ${frame.time.toFixed(0)} Myr: ${String(err.message).split('\n')[0]}` +
                        (tries >= 3 ? '. Try a lower Terrain detail, or reload the page.' : ' — trying again…');
                    updateCard();
                })
                .finally(() => { if (preparing === p) preparing = null; dirty = true; });
        }
    }
    pv.updatePatch(now, painted && !playing ? finishedShown(painted) : null, detailedOf(B)?.[1], B?.seed);
    pv.render(now);
}
requestAnimationFrame(tick);

// (dev only, js/live-hooks.js: a live reload waits while the history builds, is kept going or replayed, and comes back
// to the moment shown once the world has opened again)
liveBusy(() => !!(B?.live || B?.replay));
liveView('timeline', () => (B?.frames.length ? { t: playTime } : null), (s) => whenReady(() => {
    if (!B?.frames.length || B.live || B.replay) return false;
    playTime = Math.min(s.t, builtTo()); ui.time.value = playTime; setPlaying(false); dirty = true; rail();
    return true;
}));

// ── the timeline ──
/** The play button: the line icon and the name of what a press does (Pause while playing, else Play). */
function showPlaying(on) {
    ui.play.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${on ? 'M9 6v12M15 6v12' : 'M8 5.5v13l10.5-6.5z'}"/></svg>`;
    ui.play.setAttribute('aria-label', on ? 'Pause' : 'Play');
}
function setPlaying(on) {
    playing = on;
    showPlaying(on);
    if (on && !B.live && playTime >= builtTo()) playTime = 0;                      // (at the end: from the start again)
    updateClimateUi();
}
ui.play.addEventListener('click', () => { if (B?.frames.length) setPlaying(!playing); });
ui.time.addEventListener('input', () => {
    // (not past what is built: the rest of the scale is the history still to come)
    if (Number(ui.time.value) > builtTo()) ui.time.value = builtTo();
    playTime = Number(ui.time.value); dirty = true; lastScrub = performance.now(); rail();
});
// Extend history / Stop (a stop lets the piece under way finish: the worker is in the middle of it)
ui.extend.addEventListener('click', () => {
    const b = B;
    if (b?.replay) { b.replay.ctl.abort(); return; }
    if (b?.opened && !b.run) { replayHistory(b); return; }
    if (!b?.run?.more) return;
    if (!b.going) keepGoing(b);
    else { b.wantGo = false; b.goUntil = Infinity; updateCard(); }
});
addEventListener('keydown', e => {
    if (e.target.closest('input, select, textarea') || !$('exportOverlay').classList.contains('hidden') || !$('tutorialOverlay').classList.contains('hidden')) return;
    if (e.code === 'Space') { e.preventDefault(); ui.play.click(); }
});

// ── the card's and the chip's buttons (the view's own controls: view/layer-bar.js, view/planet-view.js) ──
$('cardAction').addEventListener('click', mainAction);
$('timelineAction').addEventListener('click', mainAction);
$('cardAgain').addEventListener('click', () => finishMoment());
// (the Detail slider: its words as it is dragged — the cells, their spacing, about how long with the passes — the card
// once it is let go, so the Finish's meshes are built ahead for the stop chosen, not each one passed)
const detailLabel = () => { const c = detailCells(); $('vDetail').textContent = stopWords(c, finishPasses(c).reduce((s, x, i, a) => s + passCost(x, i === a.length - 1), 0)); };
$('finishCells').addEventListener('input', detailLabel);
$('finishCells').addEventListener('change', () => updateCard());
detailLabel();
// (Use the GPU: the surface on the graphics card — terrain/gpu-surface.js; shown where there is WebGPU and not on a phone or
// tablet (off there), remembered where the browser allows)
{
    const GPU_KEY = 'orogen.evolution.gpu', box = $('chkGpu');
    let on = true;
    try { on = localStorage.getItem(GPU_KEY) !== '0'; } catch { /* (on, then) */ }
    $('gpuRow').hidden = !gpuOffered();
    if (!gpuOffered()) on = false;
    box.checked = on; setGpuWanted(on);
    box.addEventListener('change', () => {
        setGpuWanted(box.checked);
        try { localStorage.setItem(GPU_KEY, box.checked ? '1' : '0'); } catch { /* (for this page only) */ }
    });
}
$('cardDetailed').addEventListener('click', e => {
    const a = e.target.closest('a[data-t]');
    if (!a || !B?.frames.length) return;
    e.preventDefault(); setPlaying(false);
    playTime = Number(a.dataset.t); ui.time.value = playTime; dirty = true; rail();
});
$('climateChipBtn').addEventListener('click', () => (FINISHED_ONLY_LAYERS.has(view.layer) || GEOLOGY_LAYERS.has(view.layer) || FARMING_LAYERS.has(view.layer) ? finishMoment() : calculateClimate()));
$('statsDetails').addEventListener('toggle', () => { dirty = true; });

// ── hover readout (V1's): the crust and plate, height, position, crust age and setting under the pointer — and the layer's
// own (view/planet-view.js readoutLines) ──
function readout(e) {
    const p = painted && paintedMesh ? pv.placeUnder(e) : null;
    if (!p) { pv.hover(null); return; }
    const t = pv.cellUnder(paintedMesh, p), h = paintedT.heightKm[t] - pv.SHADING.seaLevelKm;
    // (the sim cell that weighs most in this terrain cell: its crust, plate and history)
    const { cells, weights } = paintedT.sampler;
    let w = cells[3 * t];
    if (weights[3 * t + 1] > weights[3 * t] && weights[3 * t + 1] >= weights[3 * t + 2]) w = cells[3 * t + 1];
    else if (weights[3 * t + 2] > weights[3 * t] && weights[3 * t + 2] > weights[3 * t + 1]) w = cells[3 * t + 2];
    const f = painted, fin = finishedShown(f), plate = f.owner[w], type = f.type[w], oceanic = type === 0, head = [], after = [];
    if (plate >= 0) head.push(`<span style="color:${oceanic ? '#4af' : '#6b3'}">●</span> <b>${CRUST_WORDS[type] ?? 'Crust'}</b> · plate ${plate}`);
    if (plate >= 0) after.push(`<span class="hi-label">Age</span> ${Math.max(0, Math.round(f.time - f.formedAt[w])).toLocaleString()} Myr`);
    const setting = plate >= 0 ? settingOf(f, w) : null;
    if (setting) after.push(`<span class="hi-label">Setting</span> ${setting}`);
    // (the climate, where this moment has one: its own, finished; or the preview's)
    const C = climateOf(f);
    pv.hover(pv.readoutLines({ p, fin, heightKm: h, head, after, story: f, rec: w,
        preview: C && paintedMesh === B.tMesh ? () => readoutLines(C, paintedT, B.tMesh, t, view.layer, view.season) : null }));
}
pv.onPointer(readout);

// ── the side panel: collapse on desktop, a draggable bottom sheet on phones (as V1's) ──
$('sidebarToggle').addEventListener('click', () => { ui.panel.classList.toggle('collapsed'); updateClimateUi(); });
(function bottomSheet() {
    const handle = $('sheetHandle'), mobile = () => matchMedia('(max-width: 768px)').matches;
    let startY = 0, startOffset = 0, dragging = false, moved = false, lastY = 0, lastT = 0, velocity = 0;
    const collapsedOffset = () => ui.panel.offsetHeight - 60;
    handle.addEventListener('pointerdown', e => {
        if (!mobile()) return;
        e.preventDefault(); handle.setPointerCapture(e.pointerId);
        dragging = true; moved = false; startY = lastY = e.clientY; lastT = performance.now(); velocity = 0;
        startOffset = ui.panel.classList.contains('collapsed') ? collapsedOffset() : 0;
        ui.panel.classList.add('dragging'); ui.panel.style.transition = 'none';
    });
    handle.addEventListener('pointermove', e => {
        if (!dragging) return;
        const now = performance.now();
        velocity = (e.clientY - lastY) / Math.max(1, now - lastT); lastY = e.clientY; lastT = now;
        if (Math.abs(e.clientY - startY) > 4) moved = true;
        const y = Math.max(0, Math.min(collapsedOffset(), startOffset + e.clientY - startY));
        ui.panel.style.transform = `translateY(${y}px)`;
    });
    const end = () => {
        if (!dragging) return;
        dragging = false;
        ui.panel.classList.remove('dragging'); ui.panel.style.transition = ''; ui.panel.style.transform = '';
        if (!moved) { ui.panel.classList.toggle('collapsed'); return; }
        const y = startOffset + lastY - startY, collapse = velocity > 0.4 || (velocity > -0.4 && y > collapsedOffset() / 2);
        ui.panel.classList.toggle('collapsed', collapse);
    };
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
    if (mobile()) ui.panel.classList.add('collapsed');
})();

// ── the tutorial (V1's, js/main.js): over a history already building, on the first visit; the "?" opens it again ──
(function tutorial() {
    const overlay = $('tutorialOverlay'), steps = overlay.querySelectorAll('.tutorial-step'), dots = overlay.querySelectorAll('.dot');
    const KEY = 'orogen.evolution.tutorial-seen';
    let current = 0;
    const show = i => {
        current = i;
        steps.forEach((s, k) => s.classList.toggle('active', k === i));
        dots.forEach((d, k) => d.classList.toggle('active', k === i));
        $('tutorialBack').disabled = i === 0;
        $('tutorialNext').textContent = i === steps.length - 1 ? 'Get started' : 'Next';
        $('tutorialCard').scrollTop = 0;     // (a card taller than the screen scrolls: each step from its top)
    };
    const open = () => { show(0); overlay.classList.remove('hidden'); };
    const close = () => { overlay.classList.add('hidden'); try { localStorage.setItem(KEY, '1'); } catch { /* (remembered only where the browser allows) */ } };
    $('tutorialNext').addEventListener('click', () => (current < steps.length - 1 ? show(current + 1) : close()));
    $('tutorialBack').addEventListener('click', () => { if (current > 0) show(current - 1); });
    $('tutorialClose').addEventListener('click', close);
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && !overlay.classList.contains('hidden')) close(); });
    $('helpBtn').addEventListener('click', open);
    // (a finger taps where a mouse hovers)
    if (IS_TOUCH) {
        for (const el of overlay.querySelectorAll('[data-touch]')) el.textContent = el.dataset.touch;
        for (const s of overlay.querySelectorAll('.tutorial-step p')) s.innerHTML = s.innerHTML.replace('<strong>scroll</strong> to zoom', '<strong>pinch</strong> to zoom');
    }
    const seen = (() => { try { return localStorage.getItem(KEY); } catch { return '1'; } })();
    if (!seen) open();
})();

labels();
build();
