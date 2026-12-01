// The flood-basalt provinces' dykes and plumes (terrain/lips.js dykeAt, lipPlumeAt) in WGSL. The pieces are found on the
// CPU (lipPieces); this packs them. Each piece's plume shields depend only on the piece (its salt, radius, age and the
// settings), so they are placed here on the CPU, in f64, exactly as lipPlumeAt places them: the sin-based hash would
// not survive f32 (sin of an argument in the thousands, times 43758, keeps no correct digit after the point).

import { fl } from './pack.js';

const R = 6371, MAX_SHIELDS = 3, SH_STRIDE = 1 + 5 * MAX_SHIELDS;
/** (lips.js) a number in [0, 1) from a province's salt and a key */
const hash = (s, k) => { const v = Math.sin(s * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };

/**
 * Pack plan.L. edgeKm: the terrain mesh's spacing (synthesize.js's fade). Per piece also: the dome's height at its centre
 * (lp_dome) and its shields (lp_shield: count, then per shield its centre x, y, z (plate frame), radius km, height km).
 */
export function packLips(P, plan, cfg, edgeKm) {
    const L = plan.L ?? { count: 0 }, n = L.count | 0;
    const dome = new Float64Array(n), shield = new Float64Array(n * SH_STRIDE);
    for (let i = 0; i < n; i++) {
        const Rp = L.rKm[i], age = L.age[i], cx = L.c[3 * i], cy = L.c[3 * i + 1], cz = L.c[3 * i + 2];
        dome[i] = cfg.lipSwellKm > 0 ? cfg.lipSwellKm * Math.exp(-age / cfg.lipSwellTauMyr) : 0;
        if (!(cfg.lipShieldKm > 0 && Rp >= cfg.lipShieldMinRadiusKm)) continue;
        const H0 = cfg.lipShieldKm * Math.exp(-age / cfg.lipShieldTauMyr);
        if (H0 < 0.01) continue;
        const count = 1 + Math.floor(Math.min(2, (Rp - cfg.lipShieldMinRadiusKm) / 400 + hash(L.salt[i], 9.1) * 1.2)), b = i * SH_STRIDE;
        shield[b] = count;
        for (let k = 0; k < count; k++) {
            const ang = 2 * Math.PI * hash(L.salt[i], 1.3 + 2.7 * k), dist = Rp * (0.12 + 0.33 * hash(L.salt[i], 4.9 + 1.9 * k)) / R;
            const ca = Math.cos(ang), sa = Math.sin(ang), cd = Math.cos(dist), sd = Math.sin(dist);
            const q = b + 1 + 5 * k;
            shield[q] = cd * cx + sd * (ca * L.e1[3 * i] + sa * L.e2[3 * i]);
            shield[q + 1] = cd * cy + sd * (ca * L.e1[3 * i + 1] + sa * L.e2[3 * i + 1]);
            shield[q + 2] = cd * cz + sd * (ca * L.e1[3 * i + 2] + sa * L.e2[3 * i + 2]);
            shield[q + 3] = cfg.lipShieldRadiusKm * (0.7 + 0.6 * hash(L.salt[i], 7.7 + 3.1 * k));
            shield[q + 4] = H0 * (0.6 + 0.4 * hash(L.salt[i], 2.2 + 5.3 * k));
        }
    }
    P.n('lp_count', n); P.s('lp_edgeKm', edgeKm);
    P.f('lp_c', n ? L.c : []); P.f('lp_e1', n ? L.e1 : []); P.f('lp_e2', n ? L.e2 : []);
    P.f('lp_rKm', n ? L.rKm : []); P.f('lp_age', n ? L.age : []); P.i('lp_owner', n ? L.owner : []); P.f('lp_salt', n ? L.salt : []);
    P.f('lp_dome', dome); P.f('lp_shield', shield);
}

export const LIPS_WGSL = (cfg) => /* wgsl */`
const LP_R: f32 = 6371.0;
const LP_SH_STRIDE: i32 = ${SH_STRIDE};

fn lp_v3(o: i32, i: i32) -> vec3<f32> { return vec3<f32>(F[o + 3 * i], F[o + 3 * i + 1], F[o + 3 * i + 2]); }
/** synthesize.js fade: how much of a wavelength lam (km) the terrain mesh shows */
fn lp_fade(lam: f32) -> f32 { return sm(${fl(cfg.minWavesPerCell)}, ${fl(cfg.fullWavesPerCell)}, lam / s_lp_edgeKm); }
/** (lips.js hash, for reference only: in f32 it does not match f64: the shields' numbers are made on the CPU) */
fn lp_hash(s: f32, k: f32) -> f32 { let v = sin(s * 12.9898 + k * 78.233) * 43758.5453; return v - floor(v); }

/** The radiating dyke swarm at p (plate owner's frame), km; nb: the kernel's main noise. */
fn lp_dykeAt(po: i32, p: vec3<f32>, nb: i32) -> f32 {
    var v = 0.0;
    let x = p.x; let y = p.y; let z = p.z;
    let reach = ${fl(cfg.dykeReach)};
    for (var i = 0; i < n_lp_count; i++) {
        if (I[o_lp_owner + i] != po) { continue; }
        let c = lp_v3(o_lp_c, i);
        let dt = x * c.x + y * c.y + z * c.z; let Rp = F[o_lp_rKm + i];
        let rKm = acos(min(1.0, max(-1.0, dt))) * LP_R;
        if (rKm >= reach * Rp) { continue; }
        let env = sm(0.15 * Rp, 0.45 * Rp, rKm) * (1.0 - sm(0.55 * reach * Rp, reach * Rp, rKm)) * sm(0.0, 20.0, F[o_lp_age + i]);
        if (env <= 0.0) { continue; }
        let tx = x - dt * c.x; let ty = y - dt * c.y; let tz = z - dt * c.z; let s = F[o_lp_salt + i];
        let e1 = lp_v3(o_lp_e1, i); let e2 = lp_v3(o_lp_e2, i);
        let a0 = atan2(tx * e2.x + ty * e2.y + tz * e2.z, tx * e1.x + ty * e1.y + tz * e1.z);
        let c0 = cos(a0); let s0 = sin(a0);
        let fan = sm(-0.55, 0.05, noise3(nb, 1.3 * c0 + 3.3 * s, 1.3 * s0 + 1.1 * s, 4.4 + 0.9 * s));
        if (fan <= 0.0) { continue; }
        let a = a0 + ${fl(cfg.dykeWanderKm)} / max(rKm, 1.0) * 1.6 * noise3(nb, 4.0 * c0 + 7.7 * s, 4.0 * s0 + 2.9 * s, rKm / 350.0 + 1.3 * s);
        let wave = ${fl(cfg.dykeAcrossKm)} / Rp; let ca = cos(a); let sa = sin(a);
        var n = 0.0; var amp = 1.0; var norm = 0.0; var f = 1.0;
        for (var o = 0; o < 2; o++) {
            norm += amp;
            let show = lp_fade(1.5 * wave * rKm / f);
            if (show > 0.0) {
                n += amp * show * noise3(nb, ca * f / wave + 5.3 * s + 1.7 * f32(o), sa * f / wave + 2.1 * s, rKm * f / ${fl(cfg.dykeAlongKm)} + 0.7 * s);
            }
            amp *= 0.5; f *= 2.0;
        }
        v += ${fl(cfg.dykeKm)} * env * fan * 1.4 * n / norm;
    }
    return v;
}

/** The plume under a young province at p (plate owner's frame), km: (dome, shield). */
fn lp_plumeAt(po: i32, p: vec3<f32>) -> vec2<f32> {
    var dome = 0.0; var shield = 0.0;
    for (var i = 0; i < n_lp_count; i++) {
        if (I[o_lp_owner + i] != po) { continue; }
        let c = lp_v3(o_lp_c, i);
        let dt = p.x * c.x + p.y * c.y + p.z * c.z; let Rp = F[o_lp_rKm + i];
        let rKm = acos(min(1.0, max(-1.0, dt))) * LP_R;
        ${cfg.lipSwellKm > 0 ? `{
            let reach = ${fl(cfg.lipSwellReach)} * Rp;
            if (rKm < 3.0 * reach) { let q = rKm / reach; dome += F[o_lp_dome + i] * exp(-(q * q)); }
        }` : ''}
        let b = o_lp_shield + i * LP_SH_STRIDE;
        let count = i32(F[b]);
        if (count > 0 && rKm < 0.8 * Rp) {
            for (var k = 0; k < count; k++) {
                let q = b + 1 + 5 * k;
                let rs = F[q + 3];
                let d = acos(min(1.0, max(-1.0, p.x * F[q] + p.y * F[q + 1] + p.z * F[q + 2]))) * LP_R;
                if (d >= rs) { continue; }
                let w = d / rs; let u = 1.0 - w * w;
                shield += F[q + 4] * u * u;
            }
        }
    }
    return vec2<f32>(dome, shield);
}
`;
