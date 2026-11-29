// The panel's two tabs (generate.html, .side-tabs): World — every control the panel had, the world's own — and
// Civilization — the peoples' history on it (v2/js/history/history-layer.js mounts its card into #panelCiv). The owner,
// 2026-11-28: the history "its own tab in the generate window, named civilization". The Civilization tab shows the
// history over the map and the World tab hides it (the owner, 2026-11-28: no switch for it, the tab is the switch). The
// tab chosen is remembered.

const PREF = 'orogen.generate.sideTab';

/** Wires the tabs. `onTab(civ)` runs each time a tab is chosen, and once at the start: civ true on the Civilization tab. */
export function mountSideTabs({ onTab = () => {} } = {}) {
    const tabs = [...document.querySelectorAll('.side-tabs [role="tab"]')];
    if (!tabs.length) return;
    const choose = (tab, focus = false) => {
        for (const t of tabs) {
            const on = t === tab;
            t.setAttribute('aria-selected', String(on));
            t.tabIndex = on ? 0 : -1;
            document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
        }
        if (focus) tab.focus();
        try { localStorage.setItem(PREF, tab.id); } catch { /* (kept for this visit only) */ }
        onTab(tab.id === 'tabCiv');
    };
    for (const t of tabs) {
        t.addEventListener('click', () => choose(t));
        // (arrow keys move between the tabs, as a tablist does)
        t.addEventListener('keydown', (e) => {
            const k = tabs.indexOf(t), d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
            if (d) { e.preventDefault(); choose(tabs[(k + d + tabs.length) % tabs.length], true); }
        });
    }
    let saved = null;
    try { saved = localStorage.getItem(PREF); } catch { /* (none) */ }
    const first = tabs.find(t => t.id === saved);
    choose(first || tabs[0]);
}
