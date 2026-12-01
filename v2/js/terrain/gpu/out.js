// synth/out.js in WGSL: the cone, the height, the record cell, the cues, the carving's inputs and the parts — written
// as f32 channels of one output buffer, OUT[stride * t + channel]; outLayout gives the channels a run asks for.

import { fl } from './pack.js';

const PARTS = ['platform', 'relief', 'stripes', 'cones', 'lip', 'dcoast', 'dshelf', 'dplain', 'dcoastRaw'];
const CARVE = ['u', 'k', 'rain', 'micro', 'slope', 'inc', 'hold', 'lip', 'lipBase', 'lipTop', 'lipAge', 'lipNoise'];

/** The output channels: height first, then each asked-for group. { stride, ch: { name: index }, parts, carve } */
export function outLayout({ parts = false, carve = false, kAlt = false, rec = false, sampler = false }) {
    const ch = { height: 0 }; let n = 1;
    const add = (name) => { ch[name] = n++; };
    const partNames = parts ? PARTS : [], carveNames = carve ? (kAlt ? [...CARVE, 'kAlt'] : CARVE) : [];
    partNames.forEach(k => add(`part_${k}`));
    carveNames.forEach(k => add(`carve_${k}`));
    if (rec) { add('rec'); add('cue0'); add('cue1'); add('cue2'); }
    if (sampler) ['c0', 'c1', 'c2', 'w0', 'w1', 'w2'].forEach(add);
    return { stride: n, ch, parts: partNames, carve: carveNames };
}

/** The rain by latitude (terrain-config.js rainAtLatitude) as a WGSL function over the table's literals. */
function rainWGSL(table) {
    let body = '';
    for (let i = 1; i < table.length; i++) {
        const [l0, r0] = table[i - 1], [l1, r1] = table[i];
        body += `    if (a <= ${fl(l1)}) { return ${fl(r0)} + (${fl(r1)} - ${fl(r0)}) * (a - ${fl(l0)}) / ${fl(l1 - l0)}; }\n`;
    }
    return `fn rainAtLat(lat: f32) -> f32 {\n    let a = min(90.0, abs(lat));\n${body}    return ${fl(table[table.length - 1][1])};\n}`;
}

export const OUT_WGSL = (cfg, L) => {
    const at = (name) => `OUT[${L.stride}u * li + ${L.ch[name]}u]`;
    const lipFeather = cfg.lipFeatherKm ?? 0, has = (n) => n in L.ch;
    const ca = cfg.carveAlt;
    return /* wgsl */`
${rainWGSL(cfg.rainByLatitude)}
fn outPart(li: u32) {
    let cone = vo_coneAt(cn, vec3<f32>(px, py, pz), h);
    let hk = h + cone;
    ${at('height')} = hk;
    ${has('rec') ? `
    {
        var n0r = 0.0; var n1r = 0.0; var n2r = 0.0;
        if (landAt(c0)) { n0r = noisy(c0, w0); } if (landAt(c1)) { n1r = noisy(c1, w1); } if (landAt(c2)) { n2r = noisy(c2, w2); }
        var rc = c2;
        if (n0r + n1r + n2r > 0.0) { if (n0r >= n1r && n0r >= n2r) { rc = c0; } else if (n1r >= n2r) { rc = c1; } }
        else { if (w0 >= w1 && w0 >= w2) { rc = c0; } else if (w1 >= w2) { rc = c1; } }
        ${at('rec')} = f32(rc);
        var q0 = 0.0; if (combOld > 0.0 && grainDen > 0.0) { q0 = floor(127.0 * combOld * clamp(grainNum / grainDen, -1.0, 1.0) + 0.5); }
        ${at('cue0')} = q0;
        ${at('cue1')} = floor(127.0 * foldCue + 0.5);
        ${at('cue2')} = keelCue;
    }` : ''}
    ${L.carve.length ? `
    {
        var quiet = 0.0; var shield = 0.0;
        let cs = vec3<i32>(c0, c1, c2); let ws = vec3<f32>(w0, w1, w2);
        for (var j = 0; j < 3; j++) {
            let c = cs[j];
            var qm = 1e4; if (I[o_beltKind + c] != 0) { qm = F[o_quietMyr + c]; }
            quiet += ws[j] * qm; shield += ws[j] * F[o_craton + c];
        }
        if (coast >= 0.0) { shield = shieldS; }
        var belt = 0.0; if (coast >= 0.0) { belt = max(0.0, relief); }
        let actv = exp(-quiet / ${fl(cfg.carveActiveMyr)});
        ${at('carve_u')} = ${fl(cfg.carveBgUplift)} + ${fl(cfg.carveUpliftPerKm)} * belt * actv;
        ${at('carve_hold')} = select(0.0, actv, coast >= 0.0);
        let crestShare = clamp(stripes / 0.3, 0.0, 1.0); let kShield = 1.0 - ${fl(cfg.carveCratonHardness)} * shield;
        var k = ${fl(cfg.carveK)} * kShield * (1.0 - ${fl(cfg.carveCrestHardness)} * crestShare);
        var kA = ${ca ? `${fl(ca.carveK)} * kShield * (1.0 - ${fl(ca.carveCrestHardness)} * crestShare)` : '0.0'};
        if (notchMax > 0.0) { k *= 1.0 + ${fl(cfg.ridgeBreakSoft)} * notchMax; kA *= 1.0 + ${fl(cfg.ridgeBreakSoft)} * notchMax; }
        if (combOld > 0.0 && grainDen > 0.0) { let g = 1.0 - ${fl(cfg.oldGrainHardness)} * combOld * clamp(grainNum / grainDen, -1.0, 1.0); k *= g; kA *= g; }
        ${at('carve_rain')} = rainAtLat(asin(clamp(pz, -1.0, 1.0)) * 180.0 / PI) / ${fl(cfg.rainRefMm)};
        var slope = ${fl(cfg.carveHillSlope)} * (1.0 + ${fl(cfg.carveHillRelief)} * belt) * (1.0 + ${fl(cfg.carveHillNoise)} * fbm(o_noise, x * s_slopeF + 4.4, y * s_slopeF + 8.2, z * s_slopeF + 1.6, 2, 0.5) * 1.6);
        ${lipFeather > 0
            ? `var lavaKm = 0.0; if (lavaCover > 0.0) { lavaKm = max(0.0, hk - cone - lavaBelow); }
        var basalt = 0.0; if (coast >= 0.0) { basalt = sm(0.0, 0.05, lavaKm) * lavaCover; }
        ${at('carve_lipTop')} = lavaKm;`
            : `let lavaKm = lipKeep * ramp;
        var basalt = 0.0; if (coast >= 0.0) { basalt = sm(0.0, 0.05, lipTop * ramp); }
        ${at('carve_lipTop')} = lipTop * ramp;`}
        ${at('carve_lip')} = basalt; ${at('carve_lipBase')} = hk - lavaKm;
        ${at('carve_lipAge')} = select(0.0, lipAge, basalt > 0.0);
        ${at('carve_lipNoise')} = select(0.0, 1.6 * fbm(o_noise, x * s_lipNoiseF + 2.9, y * s_lipNoiseF + 1.3, z * s_lipNoiseF + 6.1, 3, 0.5), basalt > 0.0);
        if (basalt > 0.0) {
            slope *= 1.0 + ${fl(cfg.lipCliff)} * basalt; k *= 1.0 - ${fl(cfg.lipHardness)} * basalt; kA *= 1.0 - ${fl(cfg.lipHardness)} * basalt;
            ${cfg.lipYoungMyr > 0 ? `let fresh = 1.0 - basalt * (1.0 - ${fl(cfg.lipYoungFloor)}) * (1.0 - min(1.0, lipAge / ${fl(cfg.lipYoungMyr)})); k *= fresh; kA *= fresh;` : ''}
        }
        ${at('carve_slope')} = slope; ${at('carve_k')} = k; ${has('carve_kAlt') ? `${at('carve_kAlt')} = kA;` : ''}
        ${at('carve_micro')} = ${fl(cfg.carveMicroKm)} * fbm(o_noise, x * s_microF + 7.3, y * s_microF + 2.9, z * s_microF + 5.1, 3, 0.5) * 1.6;
        let l0 = select(0.0, w0, landAt(c0)); let l1 = select(0.0, w1, landAt(c1)); let l2 = select(0.0, w2, landAt(c2)); let lw2 = l0 + l1 + l2;
        var inc = 0.0; if (coast >= 0.0 && lw2 > 0.0) { inc = (l0 * F[o_riverIncKm + c0] + l1 * F[o_riverIncKm + c1] + l2 * F[o_riverIncKm + c2]) / lw2; }
        ${at('carve_inc')} = inc;
    }` : ''}
    ${L.parts.length ? `
    ${at('part_platform')} = select(h, platform, coast >= 0.0); ${at('part_relief')} = relief; ${at('part_stripes')} = stripes; ${at('part_cones')} = cone;
    ${lipFeather > 0 ? `var pl = 0.0; if (lavaCover > 0.0) { pl = max(0.0, h - lavaBelow); } ${at('part_lip')} = pl;` : `${at('part_lip')} = lipKeep * ramp;`}
    ${at('part_dcoast')} = dcoast; ${at('part_dshelf')} = dshelf; ${at('part_dplain')} = dplain; ${at('part_dcoastRaw')} = dcoastRaw;` : ''}
}
`;
};
