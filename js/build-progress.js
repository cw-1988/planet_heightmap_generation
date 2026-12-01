// The build's progress, in the centre loader (#buildOverlay: the mark, its bar and words; docs/build-progress.md): a
// world is built in two steps — the planet (the worker's: its plates, its past, its ground, and the Detail ladder's
// steps) and its finish in the background (the climate, rivers, lakes, ice, rocks and food: v2/js/finish/finish.js, its
// stages and their share of the time) — and the loader says which runs, what it is doing and how far along it is, and
// when zooming in starts adding detail (the finish's fine detail drawn: its drivers, well before the finish is done).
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
    const zoom = make('progress-zoom');
    inner.querySelector('.progress-bar-container').before(head);
    inner.querySelector('.progress-bar-container').after(task);
    label.after(zoom);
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
    const zoomNote = (ready) => { zoom.textContent = ready ? 'Zoom in for detail: ready' : 'Zoom in for detail: once the fine detail is drawn'; zoom.dataset.ready = ready ? '1' : ''; };
    return {
        /** A build begins: the planet's step (the overlay's own bar and words run it: page-chrome.js). */
        start() { show(`Step 1 of ${steps} · Building the planet`, 0, 'Starting…', 'planet', null, false); zoomNote(false); },
        /** The planet worker's progress (0 … 100) and its words. */
        build(p, text) { show(`Step 1 of ${steps} · Building the planet`, p / 100, text ?? '', 'planet', null, false); },
        /** The finish's stage, its share of the whole finish (0 … 1) and the stage's own (0 … 1, or null: not known). */
        finishing(stage, share, own = null) { if (stage === 'starting') zoomNote(false); show(`Step 2 of ${steps} · Finishing the world`, share, `${stageWords(stage)}…`, 'finish', own); },
        /** The regions, and the states they divide (the States view's third step; unused since it was taken off Generate,
         *  kept for when it comes back): how far along (0 … 1) and what it is doing. */
        states(share, text) { show(`Step 3 of ${steps} · Drawing the regions`, share, text); },
        /** The realms' history getting ready (the Civilization tab: reading the land, cutting it into baronies), its
         *  words, how far along (0 … 1) and the step's own share (0 … 1: the thin bar and its %; null: none); text
         *  null: ready, the loader goes (if it still shows the history). */
        history(text, share = 0, own = null) {
            if (text) show('Starting the history', share, text, 'history', own);
            else if (overlay.dataset.kind === 'history') away();
        },
        /** The finish's fine detail drawn: zooming in now adds it. */
        zoomReady() { zoomNote(true); },
        /** The finish over: done (the loader fades a moment later), or `problem` (said a while; the chip keeps it). */
        done(problem = null) {
            if (problem) show(`Step 2 of ${steps} · Finishing the world`, NaN, problem, 'failed');
            else { show('Done', 1, 'Every layer is ready', 'done'); zoomNote(true); }
            timer = setTimeout(away, problem ? PROBLEM_MS : HIDE_MS);
        },
        /** The build failed (the overlay says why) or was cancelled: the loader's own lines go. */
        failed() { away(); },
    };
}
