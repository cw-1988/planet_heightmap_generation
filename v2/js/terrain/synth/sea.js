// surfaceRange's per-point part (synth/surface.js): the sea side: the slope, the floor, trenches, rises, fracture zones. Moved from synthesize.js as it was:
// the setup's names come in $S (once a call), the point's in and out through $Q.

import { SEGMENT_KM } from '../../tectonics/model/segments.js';
import { smooth } from './util.js';

export function makeSea($S) {
    let { ageMyr, cfg, d, depthKm, fabricKm, fade, fractureU, land, noise, riseKm, slopeKm, trenchDepthKm,
          trenchKm } = $S;
    return function seaPart($Q) {
        let { c0, c1, c2, coast, h, platform, w0, w1, w2, x, y, z } = $Q;
        // ── sea side: the slope from the shelf break down to the floor the ocean corners give ──
        const ow = (land[c0] ? 0 : w0) + (land[c1] ? 0 : w1) + (land[c2] ? 0 : w2);
        const oc = (c, w) => (land[c] ? 0 : w);
        const floor = ow > 0 ? (oc(c0, w0) * depthKm[c0] + oc(c1, w1) * depthKm[c1] + oc(c2, w2) * depthKm[c2]) / ow : 3;
        const slope = w0 * slopeKm[c0] + w1 * slopeKm[c1] + w2 * slopeKm[c2];
        h = cfg.shelfEdgeKm + (-floor - cfg.shelfEdgeKm) * smooth(0, slope, -coast);
        // abyssal hills along the isochrons, faded where the mesh cannot show them
        if (ow > 0) {
            const age = (oc(c0, w0) * ageMyr[c0] + oc(c1, w1) * ageMyr[c1] + oc(c2, w2) * ageMyr[c2]) / ow;
            const lam = (oc(c0, w0) * fabricKm[c0] + oc(c1, w1) * fabricKm[c1] + oc(c2, w2) * fabricKm[c2]) / ow, f = fade(lam);
            if (f > 0) h += f * smooth(0, 150, -coast) * (cfg.fabricOldKm + (cfg.fabricKm - cfg.fabricOldKm) * Math.exp(-age / cfg.fabricTauMyr))
                * Math.sin(2 * Math.PI * age / cfg.fabricPeriodMyr + 2 * noise.noise3D(x * 20, y * 20, z * 20));
        }
        // the trench, and the outer rise on the plate going down
        const tk = w0 * trenchKm[c0] + w1 * trenchKm[c1] + w2 * trenchKm[c2];
        if (tk < 450) h -= (w0 * trenchDepthKm[c0] + w1 * trenchDepthKm[c1] + w2 * trenchDepthKm[c2]) * Math.exp(-((tk / cfg.trenchHalfKm) ** 2)) * smooth(0, 40, -coast);
        const rk = w0 * riseKm[c0] + w1 * riseKm[c1] + w2 * riseKm[c2];
        if (rk < 450) h += cfg.riseKm * Math.exp(-(((rk - cfg.riseAtKm) / 70) ** 2));
        // a fracture zone's trough, where the fracture-zone coordinate (records.js) passes a whole number — read across
        // the triangle from its ocean corners; not where they disagree by a segment or more (a pole that jumped, two
        // plates' floor) — where the mesh can draw it
        if (fractureU && ow > 0) {
            const u0 = fractureU[c0], u1 = fractureU[c1], u2 = fractureU[c2];
            const has0 = !land[c0] && u0 !== 0, has1 = !land[c1] && u1 !== 0, has2 = !land[c2] && u2 !== 0;
            const uw = (has0 ? w0 : 0) + (has1 ? w1 : 0) + (has2 ? w2 : 0);
            const lo = Math.min(has0 ? u0 : Infinity, has1 ? u1 : Infinity, has2 ? u2 : Infinity), hi = Math.max(has0 ? u0 : -Infinity, has1 ? u1 : -Infinity, has2 ? u2 : -Infinity);
            if (uw > 0.5 && hi - lo < 0.8) {
                const u = ((has0 ? w0 * u0 : 0) + (has1 ? w1 * u1 : 0) + (has2 ? w2 * u2 : 0)) / uw, d = Math.abs(u - Math.round(u)) * SEGMENT_KM;
                if (d < 4 * cfg.fractureHalfKm) h -= cfg.fractureTroughKm * fade(4 * cfg.fractureHalfKm) * Math.exp(-((d / cfg.fractureHalfKm) ** 2)) * smooth(0, 150, -coast);
            }
        }
        platform = h;
        $Q.h = h;
        $Q.platform = platform;
    };
}
