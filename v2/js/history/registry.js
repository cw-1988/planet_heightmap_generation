// Every module the history knows (modules.md): its phase in the month (the six hooks), what it hard-requires, and its
// code. A pack turns each on with a cadence in months (a divisor of 12) or leaves it off. An empty module is a hook with
// nothing in it yet: on or off, it must change nothing (check-history.mjs proves it).

import population from './modules/population.js';
import food from './modules/food.js';
import spreading from './modules/spreading.js';
import meters from './modules/meters.js';
import war from './modules/war.js';
import revolt from './modules/revolt.js';
import succession from './modules/succession.js';
import culture from './modules/culture.js';
import tech from './modules/tech.js';
import treasury from './modules/treasury.js';
import disease from './modules/disease.js';

export const PHASES = ['world', 'land', 'economy', 'meters', 'events', 'tech'];

const empty = (id, phase, more = {}) => ({ id, phase, requires: [], world: [], empty: true, run() {}, ...more });

/** In run order within each phase (the order never changes a result: modules only add terms or write intents). */
export const MODULES = [
    empty('shocks', 'world'), disease, empty('religion', 'world'), culture,
    empty('clergy', 'world', { requires: ['religion'] }),
    food, empty('agriculture', 'land'), empty('husbandry', 'land'), population, spreading,
    empty('foragers', 'land', { world: ['life'] }), empty('nomads', 'land'), empty('slavery', 'land'),
    empty('administration', 'economy'), empty('industry', 'economy'), empty('transport', 'economy'), treasury, empty('trade', 'economy'),
    meters, empty('traits', 'meters'),
    war, revolt, succession,
    tech,
];
export const MODULE = Object.fromEntries(MODULES.map(m => [m.id, m]));
/** Each module's name and what it does, for the Civilization tab's module picker (history-layer.js). */
export const ABOUT = {
    population: ['Population', 'People have children until their land can feed no more.'],
    food: ['Food', 'How much each harvest brings in, against what people eat. Bad years come by region; good years fill the stores, and what the stores cannot cover is famine.'],
    agriculture: ['Agriculture', 'Not built yet. Crops and fields: what is grown, and how.'],
    husbandry: ['Husbandry', 'Not built yet. Tamed animals: herds, mounts and beasts of burden.'],
    administration: ['Administration', 'Not built yet. How a realm is ruled: chiefs and kings, scribes, laws, governors, assemblies.'],
    industry: ['Industry', 'Not built yet. Crafts that make goods: pots, cloth, metal, glass, mines.'],
    transport: ['Transport', 'Not built yet. Moving people and goods: carts, roads, boats and sails.'],
    spreading: ['Spreading', 'Farmers move into the empty land next to them.'],
    meters: ['Moods', 'How happy the common people and the lords are. Unhappy people can rebel.'],
    war: ['War', 'Realms demand land or loyalty from their neighbours, who give in or fight.'],
    revolt: ['Revolt', 'Unhappy baronies break away and become realms of their own.'],
    succession: ['Succession', 'Rulers grow old and die, and their children inherit. A simplified first version.'],
    tech: ['Technology', "Realms work out new techniques, more often the more people they have, and copy what their neighbours know. A few of each module's techs already change things; the rest are listed for later."], treasury: ['Treasury', 'Each realm keeps its books in grain: taxes and tribute come in, less the farther and the angrier the land; court and wars go out. A realm short of money borrows if it can, then raises taxes, and its people grow angry.'], traits: ['Traits', 'Not built yet.'],
    trade: ['Trade', 'Not built yet.'], religion: ['Religion', 'Not built yet.'], clergy: ['Clergy', 'Not built yet.'],
    culture: ['Culture', "Peoples drift apart in how they speak; far branches become new peoples, and courts can take up their subjects' culture."], disease: ['Disease', 'Epidemics start where people live crowded and spread to their neighbours and over the sea. Most are mild, a rare few are catastrophes; the hungry die more, and survivors are immune for a generation or two.'], shocks: ['Climate shocks', 'Not built yet.'],
    foragers: ['Foragers', 'Not built yet.'], nomads: ['Nomads', 'Not built yet.'], slavery: ['Slavery', 'Not built yet.'],
};
/** Every feature by its id (module.feature). */
export const FEATURE = Object.fromEntries(MODULES.flatMap(m => (m.features || []).map(f => [`${m.id}.${f.id}`, { ...f, module: m.id }])));
/** The world layers the history can stand on today (a module that needs another is refused). */
export const WORLD_LAYERS = ['people', 'koppen', 'height', 'ocean', 'lake', 'rivers'];
/** The knobs the module picker shows under each module (key: module id) or feature (module.feature), as
 *  [knob, name, how it is shown ('%' a share, else the number)]; each slider runs over the pack's low–high range.
 *  A knob is listed once, under the module or feature it matters most to. */
export const KNOBS = {
    population: [['R_FARM', 'Farmers: growth a year', '%'], ['R_HERD', 'Herders: growth a year', '%'], ['R_FORAGE', 'Gatherers: growth a year', '%'],
        ['FIELD_SHARE', 'Share of the land the first farmers till', '%'],
        ['BANK_KM', 'Riverbank the first gardens water, km each side']],
    food: [['HARVEST_SWING', 'How much harvests vary from year to year', '%'], ['DRY_SWING', 'How much more in dry lands, ×'], ['WATERED_SWING', 'How much less by a river or lake, ×'],
        ['REGION_KM', 'How wide a bad year strikes, km'], ['REGION_SHARE', 'Share of a bad year the whole region shares', '%'],
        ['STORE_SHARE', 'Share of a good year put in store', '%'], ['STORE_YEARS', 'Most a store holds before any tech, years of food'], ['ROT_YEAR', 'Share of a store that rots in a year', '%'],
        ['FAMINE_DEATH', 'Deaths a year from a famine, per share short', '%']],
    spreading: [['SETTLE_PEOPLE', 'Settlers needed to found a barony'], ['FRONT_KM_PER_YEAR', 'How fast farming spreads, km a year'], ['KIN_YEARS', 'How long family ties last, years']],
    meters: [['ADMIN_DAYS', 'How far a realm can rule, days of travel'], ['ADMIN_REACH', 'Share of that distance it really holds', '%'], ['TAX_RATE', 'Tax taken from the people', '%'],
        ['EXPECT_YEARS', 'How long people take to get used to things, years'], ['W_TAX', 'How much tax upsets people'], ['W_FOOD', 'How much hunger upsets people'],
        ['W_DIST', 'How much a far-off ruler upsets people'], ['W_SPOILS', 'How much winning land pleases the lords'], ['SPOILS_YEARS', 'How long the lords stay pleased, years']],
    war: [['ARMY_DAYS', 'How far armies march, days'], ['WAR_W0', 'How eager realms are for war'], ['WAR_K', 'How sharply that eagerness rises'], ['WAR_PEACE', 'Restlessness from each year of peace'],
        ['WAR_LAND', 'War from too little land'], ['WAR_STAB', 'War from restless lords'], ['LEVY_SHARE', 'Share of the people who fight', '%'],
        ['BATTLE_GAMMA', 'How much the bigger army is favoured'], ['LOSS_WIN', 'Soldiers the winner loses', '%'], ['LOSS_LOSE', 'Soldiers the loser loses', '%']],
    'war.homage': [['TRIBUTE_SHARE', 'Extra tax a vassal pays its overlord', '%'], ['TRIBUTE_YEARS', 'How costly being a vassal feels, years of tax']],
    'war.yield': [['FIGHT_DAMAGE', 'Damage a fight is expected to do', '%'], ['YIELD_MOOD', 'Shame of giving in', '%'], ['KIN_YIELD', 'Giving in to family feels this costly, ×']],
    'war.rank': [['HOMAGE_RATIO', 'How many times bigger to take a vassal']],
    'war.span': [['SPAN_BASE', 'Vassals a lord can handle before any tech'], ['SPAN_STEP', 'How much each step of writing, governors or coin widens that, ×']],
    'meters.liege': [['CAPITAL_PULL', "How much a vassal's lords still mind the distance to the capital", '%']],
    'war.weariness': [['W_DEAD', 'How much the dead weigh on the next war'], ['WEARY_YEARS', 'How long weariness lasts, years']],
    'war.leave': [['LEAVE_PRESSURE', 'Eagerness a vassal needs to break free'], ['LEAVE_RATIO', 'Strength it needs against its overlord, ×'], ['BID_ODDS', 'Chance of winning it needs before it rebels', '%']],
    revolt: [['REVOLT_P', 'Yearly chance of revolt when people are angry', '%'], ['BANNER_MIN', 'People needed to start a revolt']],
    culture: [['DRIFT', 'How fast speech drifts'], ['PULL', 'How strongly neighbours keep speaking alike'], ['PULL_BORDER', 'That pull across a border', '%'],
        ['SPLIT_DIST', 'How far speech drifts before a new people forms'], ['SPLIT_MIN', 'People needed to form a new people'], ['W_COURT', "Pull of the court's speech"], ['TENURE_GRIP', "How much an overlord's court reaches a vassal's land", '%'],
        ['NATIVE', "Chance a ruler takes up the subjects' culture", '%'], ['W_CULTURE', 'How much a foreign ruler upsets people'],
        ['HOMAGE_FOREIGN', 'How much harder a foreign vassal is to take, ×'], ['KIN_REACH', 'How much farther a realm reaches for its own people', '%'],
        ['SOUND_DRIFT', 'Sounds a new people changes in its names']],
    tech: [['TECH_PACE', 'How fast techs come, ×'], ['TECH_PEOPLE', 'People per inventing chance'], ['RATE_COMMON', 'Common techs: yearly chance per that many'],
        ['RATE_RARE', 'Rare techs: yearly chance'], ['RATE_ONCE', 'Once-only techs: yearly chance'], ['RATE_HEARTH', 'Domestications: yearly chance'],
        ['COPY_FAST', 'Copying a fast tech from a neighbour, a year', '%'], ['COPY_NORMAL', 'Copying a normal tech, a year', '%'], ['COPY_SLOW', 'Copying a slow tech, a year', '%'],
        ['COPY_GUARDED', 'Copying a guarded tech, a year', '%'], ['TECH_STEP', 'What each + of a tech adds', '%'],
        ['TRADE_DAYS', 'How far trade carries techs, days for each + of reach']],
    disease: [['OUTBREAK_RATE', 'How often a crowded place starts an epidemic, a year', '%'], ['CROWD_DENSITY', 'People a km² before epidemics can start'],
        ['SPREAD', 'How easily an epidemic passes to the next place'], ['OUTBREAK_YEARS', 'How long an epidemic lasts in a place, years'],
        ['LETHALITY', 'Share an ordinary epidemic kills', '%'], ['LETHAL_MAX', 'Share the worst can kill', '%'], ['IMMUNE_YEARS', 'How long immunity lasts, years']],
    treasury: [['COURT_SHARE', 'Share of income the court and officials spend', '%'], ['WAR_COST', 'What a campaign costs, years of food a soldier'],
        ['INTEREST', 'Interest on debt a year', '%'], ['CREDIT_YEARS', 'Years of income a realm can borrow before any tech'], ['GOLD_YEARS', 'Years of income its stores can hold'],
        ['TAX_RAISE', 'How far an empty treasury raises taxes', '%'], ['TAX_MAX', 'Most taxes can be raised', '%'], ['TAX_FALL_YEARS', 'How long a raise takes to ease, years'],
        ['CORRUPT_RATE', 'How fast corruption grows a year', '%'], ['CORRUPT_MAX', 'Most corruption can take', '%'], ['CORRUPT_SIZE', 'Baronies a realm needs before corruption grows fully']],
    succession: [['DEATH_AT_20', 'Yearly chance a ruler dies at 20', '%'], ['DEATH_DOUBLING', 'Years until that chance doubles'], ['HEIR_AGE', 'Age of a new ruler (± 10)']],
    'succession.split': [['HEIR_MORE', 'Chance of each extra heir', '%'], ['HEIRS_MAX', 'Most heirs']],
};
