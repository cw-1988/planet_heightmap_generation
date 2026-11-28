// Every module the history knows (modules.md): its phase in the month (the six hooks), what it hard-requires, and its
// code. A pack turns each on with a cadence in months (a divisor of 12) or leaves it off. An empty module is a hook with
// nothing in it yet: on or off, it must change nothing (check-history.mjs proves it).

import population from './modules/population.js';
import food from './modules/food.js';
import spreading from './modules/spreading.js';
import meters from './modules/meters.js';
import war from './modules/war.js';
import revolt from './modules/revolt.js';

export const PHASES = ['world', 'land', 'economy', 'meters', 'events', 'tech'];

const empty = (id, phase, more = {}) => ({ id, phase, requires: [], world: [], empty: true, run() {}, ...more });

/** In run order within each phase (the order never changes a result: modules only add terms or write intents). */
export const MODULES = [
    empty('shocks', 'world'), empty('disease', 'world'), empty('religion', 'world'), empty('culture', 'world'),
    empty('clergy', 'world', { requires: ['religion'] }),
    food, population, spreading,
    empty('foragers', 'land', { world: ['life'] }), empty('nomads', 'land'), empty('slavery', 'land'),
    empty('treasury', 'economy'), empty('trade', 'economy'),
    meters, empty('traits', 'meters'),
    war, revolt,
    empty('tech', 'tech'),
];
export const MODULE = Object.fromEntries(MODULES.map(m => [m.id, m]));
/** The world layers the history can stand on today (a module that needs another is refused). */
export const WORLD_LAYERS = ['people', 'koppen', 'height', 'ocean', 'lake', 'rivers'];
