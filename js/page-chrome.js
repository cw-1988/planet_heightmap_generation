// The chrome Generate's and Import's pages share on the shared core (plans/SHARED_CORE_PLAN.md U3, U4): site storage that
// tolerates a browser forbidding it, the sliders' value bubbles and the Detail warning, the side panel (collapsed on a
// desktop, a bottom sheet dragged on a phone), the build overlay with its progress, and the tutorial.

import { clearBuildError } from './build-error.js';
import { memoryShare } from './detail-stops.js';
import { gpuOffered, setGpuWanted } from '../v2/js/terrain/gpu-surface.js';

const $ = (id) => document.getElementById(id);

/** Site storage, or nothing stored where the browser forbids it (privacy settings, some private windows). */
export const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch { /* not remembered where the browser forbids it */ } },
};

/** A slider's value bubble over its thumb while it is dragged (its label's text: #vX for #sX). */
export function sliderTooltip(slider) {
    const cg = slider.closest('.cg');
    if (!cg) return;
    cg.style.position = 'relative';
    const tip = document.createElement('div');
    tip.className = 'slider-tooltip'; cg.appendChild(tip);
    const label = $(slider.id.replace('s', 'v'));
    // (the label is written by the slider's own input handler, which may run after this one: read once every handler has run)
    const show = () => { tip.textContent = label ? label.textContent : slider.value; tip.style.left = ((+slider.value - +slider.min) / (+slider.max - +slider.min) * slider.offsetWidth) + 'px'; };
    slider.addEventListener('pointerdown', () => { show(); tip.classList.add('visible'); });
    slider.addEventListener('input', () => queueMicrotask(show));
    const hide = () => tip.classList.remove('visible');
    slider.addEventListener('pointerup', hide); slider.addEventListener('pointercancel', hide);
}

/** The Detail slider's warning, by the share of this machine's memory a build there takes at its peak
 *  (docs/detail-stops.md: the slider itself ends where it would no longer fit). */
export function detailWarning(detail, page) {
    const share = memoryShare(page, detail), cg = $('sN').closest('.cg'), warn = $('detailWarn');
    cg.classList.remove('detail-orange', 'detail-red'); warn.className = 'detail-warn';
    if (share > 0.75) { cg.classList.add('detail-red'); warn.classList.add('red'); warn.textContent = "Near this machine's memory — slow, and the tab may close"; }
    else if (share > 0.4) { cg.classList.add('detail-orange'); warn.classList.add('orange'); warn.textContent = 'High detail — slow to build'; }
    else warn.textContent = '';
}

/** The Progressive generation switch under the Detail slider (docs/progressive-detail.md): remembered on this browser,
 *  on unless switched off. The coarse steps are bare ground: rivers only at the chosen Detail (the owner, 2026-11-22,
 *  reversing the per-step water of 2026-11-20: docs/progressive-water.md). Returns a reader for the build's message
 *  ({progressive, progressiveWater, gpu}). Under it the Use the GPU switch (remembered, on unless switched off), shown
 *  only where the browser has WebGPU and not on a phone or tablet (off there): the planet worker's terrain pool shapes
 *  the surface, and the finish draws the picture's terrain (v2/js/finish/gpu-look.js), on the graphics card only while
 *  it is on. */
export function progressiveSwitch() {
    const box = $('progressive'), gpuBox = $('useGpu');
    if (gpuBox) {
        gpuBox.checked = gpuOffered() && store.get('useGpu') !== '0';
        setGpuWanted(gpuBox.checked);                    // (the finish's picture: finish-view.js sends it with each finish)
        gpuBox.addEventListener('change', () => { store.set('useGpu', gpuBox.checked ? '1' : '0'); setGpuWanted(gpuBox.checked); });
        $('gpuRow').hidden = !gpuOffered();
    }
    const gpu = () => (gpuBox ? gpuBox.checked : true);
    if (!box) return () => ({ progressive: true, progressiveWater: false, gpu: gpu() });
    box.checked = store.get('progressiveDetail') !== '0';
    box.addEventListener('change', () => store.set('progressiveDetail', box.checked ? '1' : '0'));
    return () => ({ progressive: box.checked, progressiveWater: false, gpu: gpu() });
}

/** Ranges inside a <details> drawn again when it opens (a browser may not move a hidden slider's thumb). */
export function redrawFoldedSliders() {
    document.querySelectorAll('details.section').forEach((det) => det.addEventListener('toggle', () => {
        if (det.open) det.querySelectorAll('input[type="range"]').forEach((s) => { const v = s.value; s.value = ''; s.value = v; });
    }));
}

/** The side panel: collapsed by its button on a desktop; on a phone a bottom sheet, dragged or tapped by its handle. */
export function sidePanel() {
    const ui = $('ui'), mobile = () => innerWidth <= 768;
    if (mobile()) ui.classList.add('collapsed');
    $('sidebarToggle').addEventListener('click', () => {
        const collapsed = ui.classList.toggle('collapsed');
        $('sidebarToggle').innerHTML = collapsed ? '»' : '«';
        $('sidebarToggle').title = collapsed ? 'Show panel' : 'Collapse panel';
    });
    const handle = $('sheetHandle');
    if (handle) {
        let startY = 0, startT = 0, dragging = false, lastY = 0, lastTime = 0, velocity = 0, didDrag = false;
        const translateY = () => new DOMMatrix(getComputedStyle(ui).transform).m42, collapsedY = () => ui.offsetHeight - 60;
        handle.addEventListener('pointerdown', (e) => {
            if (!mobile()) return;
            e.preventDefault(); handle.setPointerCapture(e.pointerId);
            dragging = true; didDrag = false; startY = lastY = e.clientY; lastTime = performance.now(); velocity = 0;
            startT = ui.classList.contains('collapsed') ? translateY() : 0;
            ui.style.transition = 'none'; ui.classList.add('dragging');
        });
        handle.addEventListener('pointermove', (e) => {
            if (!dragging) return;
            const now = performance.now(), dt = now - lastTime;
            if (dt > 0) velocity = (e.clientY - lastY) / dt;
            lastY = e.clientY; lastTime = now;
            if (Math.abs(e.clientY - startY) > 5) didDrag = true;
            ui.style.transform = `translateY(${Math.max(0, Math.min(collapsedY(), startT + e.clientY - startY))}px)`;
        });
        const end = (e) => {
            if (!dragging) return;
            try { handle.releasePointerCapture(e.pointerId); } catch { /* (already released) */ }
            dragging = false; ui.style.transition = ''; ui.classList.remove('dragging');
            const progress = collapsedY() > 0 ? 1 - translateY() / collapsedY() : 0;
            ui.classList.toggle('collapsed', velocity > 0.3 || (velocity > -0.3 && progress < 0.3));
            ui.style.transform = '';
        };
        handle.addEventListener('pointerup', end); handle.addEventListener('pointercancel', end);
        handle.addEventListener('click', () => { if (!mobile()) return; if (didDrag) { didDrag = false; return; } ui.classList.toggle('collapsed'); });
    }
    return { mobile, collapse: () => { if (mobile()) ui.classList.add('collapsed'); } };
}

/** The build overlay: shown while a planet is built, with its progress, over the planet only (the controls stay live). */
export function buildOverlay() {
    const overlay = $('buildOverlay'), fill = $('buildBarFill'), label = $('buildBarLabel');
    roomForDialogs(overlay);
    const o = {
        active: true,
        progress(pct, text) { if (!o.active) return; fill.style.transform = `scaleX(${pct / 100})`; label.textContent = text; },
        show() {
            clearBuildError();
            fill.style.transition = 'none'; fill.style.transform = 'scaleX(0)'; label.textContent = '';
            fill.offsetWidth;                                         // (the bar snapped to 0 before it eases again)
            fill.style.transition = '';
            o.active = true; overlay.classList.remove('hidden', 'over-sketch');
        },
        // (a first sketch of the planet shown under it: the overlay clear, only its spinner and bar over the planet)
        sketch() { overlay.classList.remove('initial'); overlay.classList.add('over-sketch'); },
        hide() { setTimeout(() => { o.active = false; overlay.classList.add('hidden'); overlay.classList.remove('initial'); setTimeout(() => overlay.classList.remove('over-sketch'), 600); }, 300); },
    };
    return o;
}

/** A card that opens while the loader shows (What's New, the survey, the tutorial, Export: often at startup, the
 *  planet still building or finishing): the loader goes over the card's veil, the card just under it, the two centred
 *  together under the map tabs, beside the panel (owner, 2026-12-01: everything shown at once in one column, the loader
 *  on top). */
function roomForDialogs(overlay) {
    const inner = overlay.querySelector('.build-overlay-inner');
    const dialogs = ['tutorialOverlay', 'whatsNewOverlay', 'surveyOverlay', 'exportOverlay'].map($).filter(d => d?.firstElementChild);
    const GAP = 20, EDGE = 12;
    // (the planet turnable under it — a first sketch, the finish, the history's first steps — the loader eases down to
    //  the bottom right, where the legend sits, the legend moving up over it: the planet left clear (owner, 2026-12-01).
    //  A card opened meanwhile leaves it there, over the card's veil, the card centred on its own (owner, 2026-12-01).
    //  On a phone, where the bottom sheet holds that corner, it goes compact under the globe instead: just above the round
    //  buttons, or above the readout (#hoverInfo) while that shows (owner, 2026-12-01); with a card open there it stacks
    //  over the card as before. Neither with a failure to read)
    const CORNER_RIGHT = 16, CORNER_BOTTOM = 24, CORNER_GAP = 12, COMPACT_GAP = 8;
    const narrow = matchMedia('(max-width: 768px)'), root = document.documentElement.style;
    const readout = $('hoverInfo'), fabs = ['refreshFab', 'editToggle'].map($).filter(Boolean);
    // (a phone's compact loader: how far up from the window's bottom its own bottom goes)
    const compactBottom = () => {
        const vh = innerHeight;
        let b = 0;
        for (const f of fabs) { const r = f.getBoundingClientRect(); if (r.height) b = Math.max(b, vh - r.top + COMPACT_GAP); }
        if (readout) {
            const r = readout.getBoundingClientRect();
            b = Math.max(b, r.height ? vh - r.top + COMPACT_GAP : parseFloat(getComputedStyle(readout).bottom) || 0);
        }
        return b || 128;
    };
    // (fading out from the corner, or from under the globe, it stays there while it fades — it slid back over the planet;
    //  the owner, 2026-12-01 — and is put back in the middle only once it is out of sight, without a slide)
    const FADE_MS = 550;
    let reset = 0;
    const place = () => {
        clearTimeout(reset);
        const shows = !overlay.classList.contains('hidden') || overlay.classList.contains('in-background');
        if (!shows && (overlay.classList.contains('corner') || overlay.classList.contains('compact'))) {
            root.removeProperty('--loader-room');
            reset = setTimeout(() => {
                inner.style.transition = 'none';
                overlay.classList.remove('corner', 'compact');                   // (place() runs again, from the observer)
                inner.style.translate = '';
                void inner.offsetWidth;
                inner.style.transition = '';
            }, FADE_MS);
            return;
        }
        const open = shows ? dialogs.find(d => !d.classList.contains('hidden')) : null;
        overlay.classList.toggle('above-dialog', !!open);
        const turnable = !overlay.classList.contains('failed')
            && (overlay.classList.contains('over-sketch') || overlay.classList.contains('in-background'));
        const corner = turnable && !narrow.matches, compact = turnable && narrow.matches && !open;
        overlay.classList.toggle('corner', corner);
        overlay.classList.toggle('compact', compact);
        for (const d of dialogs) if (d !== open || corner) { const c = d.firstElementChild; c.style.translate = ''; c.style.maxHeight = ''; }
        if (corner) {
            const W = inner.offsetWidth, H = inner.offsetHeight;
            inner.style.translate = `${Math.round(innerWidth / 2 - CORNER_RIGHT - W / 2)}px ${Math.round(innerHeight / 2 - CORNER_BOTTOM - H / 2)}px`;
            root.setProperty('--loader-room', `${H + CORNER_GAP}px`);
            return;
        }
        if (compact) {
            const H = inner.offsetHeight;
            inner.style.translate = `0 ${Math.round(innerHeight / 2 - compactBottom() - H / 2)}px`;
            root.removeProperty('--loader-room');
            return;
        }
        root.removeProperty('--loader-room');
        if (!open) { inner.style.translate = ''; return; }
        const card = open.firstElementChild, vh = innerHeight, L = inner.offsetHeight;
        card.style.maxHeight = `${Math.max(160, vh - 2 * EDGE - L - GAP)}px`;
        const H = card.offsetHeight, top = Math.max(EDGE, (vh - (L + GAP + H)) / 2);
        inner.style.translate = `0 ${Math.round(top - (vh - L) / 2)}px`;
        card.style.translate = `var(--open-shift, 0px) ${Math.round(top + L + GAP - (vh - H) / 2)}px`;
    };
    const watch = new MutationObserver(place);
    for (const el of [overlay, ...dialogs, document.body]) watch.observe(el, { attributes: true, attributeFilter: ['class'] });
    const sizes = new ResizeObserver(place);
    sizes.observe(inner); for (const d of dialogs) sizes.observe(d.firstElementChild);
    if (readout) {                                                     // (the readout shown, gone or resized: only a phone's compact loader minds)
        const onPhone = () => { if (overlay.classList.contains('compact')) place(); };
        new MutationObserver(onPhone).observe(readout, { attributes: true, attributeFilter: ['style'] });
        new ResizeObserver(onPhone).observe(readout);
    }
    addEventListener('resize', place);
}

/**
 * The tutorial (#tutorialOverlay): its steps, Back and Next, the "?" to open it, opened after the first planet on a first
 * visit (`firstDone`: an element that hears 'generate-done'). `touchStep2`: step 2's words on a touch device.
 */
export function tutorial({ key, firstDone, isTouch, touchStep2 = null }) {
    const overlay = $('tutorialOverlay'), card = $('tutorialCard'), steps = card.querySelectorAll('.tutorial-step'), dots = card.querySelectorAll('.dot');
    let current = 0;
    const show = (i) => { current = i; steps.forEach((s, k) => s.classList.toggle('active', k === i)); dots.forEach((d, k) => d.classList.toggle('active', k === i)); $('tutorialBack').disabled = i === 0; $('tutorialNext').textContent = i === steps.length - 1 ? 'Get started' : 'Next'; card.scrollTop = 0; };
    const open = () => { show(0); overlay.classList.remove('hidden'); };
    const close = () => { overlay.classList.add('hidden'); store.set(key, '1'); };
    $('tutorialNext').addEventListener('click', () => (current < steps.length - 1 ? show(current + 1) : close()));
    $('tutorialBack').addEventListener('click', () => { if (current > 0) show(current - 1); });
    $('tutorialClose').addEventListener('click', close);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && !overlay.classList.contains('hidden')) close(); });
    $('helpBtn')?.addEventListener('click', open);
    if (isTouch && touchStep2) { const p = card.querySelector('.tutorial-step[data-step="2"] p'); if (p) p.innerHTML = touchStep2; }
    overlay.classList.add('hidden');
    if (!store.get(key)) firstDone.addEventListener('generate-done', () => setTimeout(open, 600), { once: true });
}
