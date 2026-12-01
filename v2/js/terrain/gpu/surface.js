// The GPU surface kernel's WGSL, put together: the packed plan's declarations (plan-pack.js), the point's state, then
// each part as synth/ has it. The settings are baked in as literals, so the source is the same for every frame of one
// run (only the packed offsets and scalars change), and gpu-surface.js caches the pipeline by it.

import { STATE_WGSL } from './state.js';
import { NOISE_WGSL } from './noise.js';
import { COMMON_WGSL } from './common.js';
import { MESH_WGSL } from './mesh.js';
import { SLOPES_WGSL } from './slopes.js';
import { PROFILES_WGSL } from './profiles.js';
import { STRIPES_WGSL } from './stripes.js';
import { VOLCANOES_WGSL } from './volcanoes.js';
import { LIPS_WGSL } from './lips.js';
import { CRATONS_WGSL } from './cratons.js';
import { RIDGE_NOISE_WGSL } from './ridge-noise.js';
import { COAST_WGSL } from './coast.js';
import { LAND_WGSL } from './land.js';
import { BELTS_WGSL } from './belts.js';
import { RELIEF_WGSL } from './relief.js';
import { SEA_WGSL } from './sea.js';
import { OUT_WGSL } from './out.js';
import { HEAD_WGSL } from './head.js';

/** The kernel's source for these settings, a packing's prelude and an output layout (out.js outLayout). */
export function surfaceWGSL(cfg, prelude, L) {
    return [prelude, STATE_WGSL, NOISE_WGSL, COMMON_WGSL(cfg), MESH_WGSL, SLOPES_WGSL, PROFILES_WGSL(cfg), STRIPES_WGSL(cfg),
        VOLCANOES_WGSL(cfg), LIPS_WGSL(cfg), CRATONS_WGSL(cfg), RIDGE_NOISE_WGSL(cfg), COAST_WGSL(cfg), LAND_WGSL(cfg),
        BELTS_WGSL(cfg), RELIEF_WGSL(cfg), SEA_WGSL(cfg), OUT_WGSL(cfg, L), HEAD_WGSL(cfg, L)].join('\n');
}
