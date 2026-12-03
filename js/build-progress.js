// The build's progress, in the centre loader (#buildOverlay: the mark, its bar and words; docs/build-progress.md): a
// world is built in two steps — the planet (the worker's: its plates, its past, its ground, and the Detail ladder's
// steps) and its finish in the background (the climate, rivers, lakes, ice, rocks and food: v2/js/finish/finish.js, its
// stages and their share of the time) — and the loader says which runs, what it is doing and how far along it is. (Until
// 2026-12-01 a line under it said when zooming in starts adding detail: the owner, not needed.)
// The planet's step shows it over the stage as before (js/page-chrome.js buildOverlay); the finish and the history's
// first steps run with the planet already on screen, so the loader shows them see-through, clicks passing to the planet
// (`in-background`). Until 2026-12-01 this was a card of its own at the bottom right (owner: one loader, not two).
// Generate (js/main.js) and Import (js/import-main.js) share it.

import { stageWords } from '../v2/js/finish/stage-words.js';
import { pctWords } from '../v2/js/finish/stage-clock.js';

const HIDE_MS = 2500;                                                // (the finished loader stays this long, then fades)
const PROBLEM_MS = 8000;                                             // (a finish that failed: said this long; the chip keeps it, with Try again)

export function buildProgress(steps = 2) {
    const overlay = document.getElementById('buildOverlay'), inner = overlay.querySelector('.build-overlay-inner');
    const fill = document.getElementById('buildBarFill'), label = document.getElementById('buildBarLabel');
    overlay.setAttribute('role', 'status'); overlay.setAttribute('aria-live', 'polite');
    const make = (cls, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d; };
    const head = make('progress-step', '<span class="progress-step-name"></span><span class="progress-step-pct"></span>');
    const task = make('progress-task', '<div class="progress-task-fill"></div>'); task.hidden = true;
    inner.querySelector('.progress-bar-container').before(head);
    inner.querySelector('.progress-bar-container').after(task);
    const step = head.firstChild, pct = head.lastChild, taskFill = task.firstChild;
    let timer = 0;
    const away = () => { clearTimeout(timer); overlay.classList.remove('in-background'); delete overlay.dataset.kind; };
    // (`own`: the step under way's own share — the finish's stage, finish/stage-clock.js — a thin bar and its number; null: none.
    //  `behind`: the planet on screen, the loader see-through over it)
    const show = (stepText, frac, text, kind = '', own = null, behind = true) => {
        clearTimeout(timer);
        overlay.classList.toggle('in-background', behind);
        overlay.dataset.kind = kind;
        step.textContent = stepText;
        const p = Math.max(0, Math.min(1, frac));
        pct.textContent = frac === frac ? `${Math.round(100 * p)} %` : '';
        fill.style.transform = `scaleX(${frac === frac ? p : 0})`;
        task.hidden = own === null;
        if (own !== null) taskFill.style.transform = `scaleX(${Math.max(0, Math.min(1, own))})`;
        label.textContent = own === null ? text : `${text} ${pctWords(own)}`;
    };
    return {
        /** A build begins: the planet's step (the overlay's own bar and words run it: page-chrome.js). */
        start() { show(`Step 1 of ${steps} · Building the planet`, 0, 'Starting…', 'planet', null, false); },
        /** The planet worker's progress (0 … 100), its words, and the step under way's own share (0 … 1: a Detail step's,
         *  the thin bar and its %; null: none). */
        build(p, text, own = null) { show(`Step 1 of ${steps} · Building the planet`, p / 100, text ?? '', 'planet', own ?? null, false); },
        /** The finish's stage, its share of the whole finish (0 … 1) and the stage's own (0 … 1, or null: not known). */
        finishing(stage, share, own = null) { show(`Step 2 of ${steps} · Finishing the world`, share, `${stageWords(stage)}…`, 'finish', own); },
        /** The regions, and the states they divide (the States view's third step; unused since it was taken off Generate,
         *  kept for when it comes back): how far along (0 … 1) and what it is doing. */
        states(share, text) { show(`Step 3 of ${steps} · Drawing the regions`, share, text); },
        /** The regions of the Regions switch (Generate, 2026-12-02), worked out once it is turned on: their words and how
         *  far along (0 … 1); text null: done, the loader goes (if it still shows them). The owner, 2026-12-03: "its
         *  generation also doesnt show up in the loader it just randomly pops in". */
        regions(text, share = 0) {
            if (text) show('Drawing the regions', share, text, 'regions');
            else if (overlay.dataset.kind === 'regions') away();
        },
        /** The realms' history getting ready (the Civilization tab: reading the land, cutting it into baronies), its
         *  words, how far along (0 … 1) and the step's own share (0 … 1: the thin bar and its %; null: none); text
         *  null: ready, the loader goes (if it still shows the history). */
        history(text, share = 0, own = null) {
            if (text) show('Starting the history', share, text, 'history', own);
            else if (overlay.dataset.kind === 'history') away();
        },
        /** A world opened from the world cache (js/world-keep.js) instead of built: `text` what it is doing (reading it
         *  from this browser, then drawing its picture), how far along (0 … 1), `behind` whether the planet is on screen. */
        opening(text, share, behind = true, own = null) { show('Opening the saved world', share, text, 'open', own, behind); },
        /** The finish's fine detail drawn: zooming in now adds it (said nowhere since 2026-12-01: the owner). */
        zoomReady() {},
        /** The finish over: done (the loader fades a moment later), or `problem` (said a while; the chip keeps it). */
        done(problem = null) {
            if (problem) show(`Step 2 of ${steps} · Finishing the world`, NaN, problem, 'failed');
            else { show('Done', 1, 'Every layer is ready', 'done'); }
            timer = setTimeout(away, problem ? PROBLEM_MS : HIDE_MS);
        },
        /** The build failed (the overlay says why) or was cancelled: the loader's own lines go. */
        failed() { away(); },
    };
}
