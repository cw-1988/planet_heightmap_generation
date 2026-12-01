// The point's state in WGSL: synth/surface.js's $Q, as private globals one invocation owns, under the JS names. The
// head (gpu/head.js) resets what JS sets fresh for each point; the parts read and write the rest.

import { NAN_T } from './pack.js';

const F32 = ['w0', 'w1', 'w2', 'coastR', 'freshR', 'shelfR', 'plainR', 'matureR', 'combD', 'combOld', 'envCover', 'envHere',
    'foldCue', 'foldLow', 'grainDen', 'grainNum', 'h', 'jitter', 'keelCue', 'lavaBelow', 'lavaCover', 'lipAge', 'lipKeep',
    'lipPile', 'lipTop', 'lw', 'massif', 'massifAmp', 'massifWear', 'n0', 'n1', 'n2', 'nt0', 'nt1', 'nt2', 'notchMax',
    'platform', 'px', 'py', 'pz', 'ramp', 'relief', 'rimFade', 'rootCover', 'rootHere', 'shelf', 'shieldS', 'stripes',
    'x', 'y', 'z', 'floorHere', 'dcoastRaw', 'dcoast', 'dshelf', 'dplain', 'coast', 'atEdge'];
const I32 = ['c0', 'c1', 'c2', 'cn', 'o', 'carryO'];
const BOOL = ['anchored', 'carried', 'coastROk'];

export const STATE_WGSL = /* wgsl */`
const NAN_T: f32 = ${NAN_T.toExponential()};
${F32.map(k => `var<private> ${k}: f32;`).join('\n')}
${I32.map(k => `var<private> ${k}: i32;`).join('\n')}
${BOOL.map(k => `var<private> ${k}: bool;`).join('\n')}
var<private> cr3: vec3<i32>;
var<private> cw3: vec3<f32>;
var<private> rr: vec3<i32>;
var<private> rrw: vec3<f32>;
`;
