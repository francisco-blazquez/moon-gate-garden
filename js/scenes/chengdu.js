// Chengdu: giant pandas in a bamboo grove at night. A red garden wall and a flagstone path curve away under strings of
// lanterns; bamboo stands at every depth from in front of the glass to the mist, so the stalks slide past each other as
// the eye moves. The pandas are sculpted as one soft body from a distance field and coloured by the same field.
import { TAU, rng, clamp } from '../engine.js';

// ---------- distance field to mesh (surface nets) ----------
function nets(T, f, lo, hi, s) {
  const nx = Math.ceil((hi[0] - lo[0]) / s) + 1, ny = Math.ceil((hi[1] - lo[1]) / s) + 1, nz = Math.ceil((hi[2] - lo[2]) / s) + 1, sy = nx, sz = nx * ny, v = new Float32Array(nx * ny * nz);
  for (let k = 0, p = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[p++] = f(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s);
  const id = new Int32Array(v.length).fill(-1), pos = [], idx = [], off = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const p = i + sy * j + sz * k; let m = 0; for (let n = 0; n < 8; n++) if (v[p + off[n]] < 0) m |= 1 << n;
    if (!m || m === 255) continue;
    let x = 0, y = 0, z = 0, c = 0;
    for (const [a, b] of E) { const va = v[p + off[a]], vb = v[p + off[b]]; if ((va < 0) === (vb < 0)) continue; const t = va / (va - vb); x += (a & 1) + t * ((b & 1) - (a & 1)); y += (a >> 1 & 1) + t * ((b >> 1 & 1) - (a >> 1 & 1)); z += (a >> 2) + t * ((b >> 2) - (a >> 2)); c++; }
    id[p] = pos.length / 3; pos.push(lo[0] + (i + x / c) * s, lo[1] + (j + y / c) * s, lo[2] + (k + z / c) * s);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const p = i + sy * j + sz * k, a = v[p] < 0;
    for (const [d, du, dv] of [[1, sy, sz], [sy, sz, 1], [sz, 1, sy]]) { if (a === (v[p + d] < 0)) continue; const A = id[p], B = id[p - du], C = id[p - du - dv], E2 = id[p - dv]; if (A < 0 || B < 0 || C < 0 || E2 < 0) continue; idx.push(A, B, C, A, C, E2); }
  }
  const n = pos.length / 3, nor = new Float32Array(n * 3), e = s * .6;
  for (let i = 0; i < n; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1; nor[i * 3] = gx / l; nor[i * 3 + 1] = gy / l; nor[i * 3 + 2] = gz / l; }
  for (let t = 0; t < idx.length; t += 3) {                                                                  // wind every triangle to face out of the body
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    if ((uy * vz - uz * vy) * nor[a] + (uz * vx - ux * vz) * nor[a + 1] + (ux * vy - uy * vx) * nor[a + 2] < 0) { const q = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = q; }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}

// ---------- the panda: ellipsoids (E) and capsules (C), white (0) or black (1); P are patches of black coat only ----------
// seated, about 1.17 tall, facing +z; +x paw lifts a bamboo stem to the mouth
const BODY = (() => {
  const L = [
    ['E', 0, [0, .33, -.03], [.41, .34, .37]], ['E', 0, [0, .54, .03], [.34, .25, .30]], ['E', 0, [0, .17, -.37], [.08, .07, .07]],
    ['E', 0, [0, .925, .10], [.275, .235, .245]], ['E', 0, [0, .835, .30], [.122, .09, .115]],
    ['E', 1, [0, .675, -.03], [.375, .155, .28]], ['E', 1, [0, .858, .413], [.045, .032, .024]], ['P', 1, [0, .79, .40], [.012, .034, .05], 0], ['P', 1, [0, .762, .38], [.05, .011, .06], 0],
    ['C', 1, [.29, .64, .03], [.42, .44, .25], .105], ['C', 1, [.42, .44, .25], [.20, .665, .36], .09], ['E', 1, [.165, .69, .375], [.09, .08, .085]],
    ['C', 1, [-.29, .64, .03], [-.45, .43, .16], .105], ['C', 1, [-.45, .43, .16], [-.33, .27, .36], .09], ['E', 1, [-.315, .245, .395], [.095, .075, .095]],
  ];
  for (const s of [-1, 1]) L.push(['E', 0, [s * .15, .865, .13], [.168, .148, .168]], ['E', 1, [s * .215, 1.125, .04], [.098, .098, .056]],
    ['C', 1, [s * .25, .17, .08], [s * .385, .135, .47], .128], ['E', 1, [s * .40, .165, .545], [.11, .135, .08]],
    ['P', 1, [s * .118, .925, .30], [.05, .082, .1], s * .62]);
  return L;
})();
const sdE = (x, y, z, c, r) => { x -= c[0]; y -= c[1]; z -= c[2]; const k0 = Math.hypot(x / r[0], y / r[1], z / r[2]), k1 = Math.hypot(x / (r[0] * r[0]), y / (r[1] * r[1]), z / (r[2] * r[2])); return k1 > 1e-6 ? k0 * (k0 - 1) / k1 : -Math.min(r[0], r[1], r[2]); };
const sdC = (x, y, z, a, b, r) => { const px = x - a[0], py = y - a[1], pz = z - a[2], bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - r; };
const smin = (a, b, k) => { const hh = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - hh * hh * k * .25; };
const bodyD = (x, y, z) => { let d = 9; for (const p of BODY) if (p[0] !== 'P') d = smin(d, p[0] === 'E' ? sdE(x, y, z, p[2], p[3]) : sdC(x, y, z, p[2], p[3], p[4]), .05); return Math.max(d, -y); };
const v3 = a => `vec3(${a.map(v => v.toFixed(4)).join(',')})`;
// the same field in the fragment shader decides where the coat is black, so the markings stay crisp at any distance
const COAT = `varying vec3 vObj; uniform sampler2D tN;
float sE(vec3 p, vec3 r){ float k0 = length(p / r), k1 = length(p / (r * r)); return k0 * (k0 - 1.) / k1; }
float sC(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)) - r; }
float sm(float a, float b){ float h = max(.05 - abs(a - b), 0.) / .05; return min(a, b) - h * h * .0125; }
vec3 rz(vec3 q, float a){ float c = cos(a), s = sin(a); return vec3(c * q.x + s * q.y, c * q.y - s * q.x, q.z); }
vec3 coat(vec3 p){ float w = 9., b = 9.;
${BODY.map(p => { const k = p[1] ? 'b' : 'w'; return p[0] === 'E' ? `${k} = sm(${k}, sE(p - ${v3(p[2])}, ${v3(p[3])}));` : p[0] === 'C' ? `${k} = sm(${k}, sC(p, ${v3(p[2])}, ${v3(p[3])}, ${p[4].toFixed(4)}));` : `b = min(b, sE(rz(p - ${v3(p[2])}, ${p[4].toFixed(3)}), ${v3(p[3])}));`; }).join('\n')}
  vec4 n = texture2D(tN, p.xy * 2.3 + p.z * 1.3), f = texture2D(tN, p.xy * vec2(17., 5.) + p.z * vec2(4., 11.));
  float k = smoothstep(-.007, .007, w - b + (n.b - .5) * .03 + (f.r - .5) * .012);
  vec3 fur = vec3(.80, .78, .72) * (.72 + .5 * f.g) * mix(vec3(.62, .55, .44), vec3(1.), smoothstep(.0, .3, p.y + (n.r - .5) * .2));
  return mix(fur, vec3(.022, .022, .026) * (.6 + .9 * f.g), k); }`;
// the head nods as it chews and the flanks breathe
const NOD = `#include <begin_vertex>
  vObj = position; { float wh = smoothstep(.68, .86, position.y), a = wh * (.04 * sin(uT * 5.2) * (.5 + .5 * sin(uT * .7)) + .05 * sin(uT * .43)), b = wh * .07 * sin(uT * .31), c = cos(a), s = sin(a);
  transformed.xz *= 1. + .014 * sin(uT * 1.3) * (1. - wh);
  vec3 q = transformed - vec3(0., .72, .02); q.yz = vec2(c * q.y - s * q.z, s * q.y + c * q.z); c = cos(b); s = sin(b); q.xz = vec2(c * q.x + s * q.z, c * q.z - s * q.x); transformed = q + vec3(0., .72, .02); }`;
// bamboo sways more the higher it stands; one slow wave passes through the whole grove
const SWAY = `#include <begin_vertex>
  { float hh = max(transformed.y - uY0, 0.), ph = transformed.x * .21 + transformed.z * .17; transformed.x += (sin(uT * .8 + ph) + .5 * sin(uT * 1.9 + ph * 2.3)) * .0004 * hh * hh; transformed.z += sin(uT * .6 + ph * 1.7) * .00018 * hh * hh; }`;

export default {
  id: 'chengdu', name: 'Chengdu bamboo grove',
  alt: 'Giant pandas in a bamboo grove in Chengdu at night: one sits eating bamboo beside a flagstone path, a red garden wall and strings of lanterns curve away into the mist',
  frame(a) { const h = Math.max(2.9 / a, 4.6), w = h * a; return { w, h, D: 1.05 * Math.max(w, h), unit: 1, eyeY: (a < 1 ? -.14 : -.05) * h }; },

  build(e) {
    const { THREE: T, scene, F, mesh, std, M } = e, { w, h, D, eyeY } = F, yw = eyeY - 1.6, R = rng(2024), V3 = (x, y, z) => new T.Vector3(x, y, z);
    const uT = { value: 0 }, uY0 = { value: yw }, PX = .98, PZ = -3.3, CX = -.5, CZ = -8.4;
    scene.fog = new T.FogExp2(0x15282b, .024);
    e.post.bloom.value = .13; e.post.exposure.value = 1.08; e.post.vig.value = .55; e.post.sat.value = 1.05;
    e.sky({ zen: 0x02070c, hor: 0x1d3438, gnd: 0x09120e, glow: 0x35585c, glowP: 4, moonDir: V3(.6, .62, -.28).normalize(), moonSize: .03, moonCol: [1.6, 1.6, 1.4], halo: .6, cloud: .3, cloudCol: 0x0b1518, cloudLit: 0x2c4044, stars: .05, env: .55 });
    const sunL = e.sun([.6, .62, -.28], 0xb9d0f2, 1.7, { center: [0, yw + 3, -9], size: 16, dist: 70, map: 2048 });
    scene.add(new T.HemisphereLight(0x3c5a62, 0x0a110c, 1));
    const fill = new T.DirectionalLight(0x86a6bc, .38); fill.position.set(-.3, .35, 1); scene.add(fill);

    // ---------- the line of the wall: straight past the glass, then curving right into the distance ----------
    const wx = z => -1.75 + (z < 0 ? .0023 * z * z : 0), curve = []; { let s = 0, px = wx(6), pz = 6; for (let i = 0; i <= 88; i++) { const z = 6 - 84 * Math.pow(i / 88, 1.25), x = wx(z), dz = z < 0 ? .0046 * z : 0, l = Math.hypot(1, dz); s += Math.hypot(x - px, z - pz); px = x; pz = z; curve.push([x, z, 1 / l, -dz / l, s]); } }
    const at = (z, o) => { const dz = z < 0 ? .0046 * z : 0, l = Math.hypot(1, dz); return [wx(z) + o / l, z - o * dz / l]; };
    // sweep a profile [offset from the wall line, height] along it; u runs along the wall, v up the profile
    const sweep = (prof, us, vs, mat, o = {}) => {
      const pos = [], uv = [], idx = [], N = curve.length; let pl = 0;
      for (let k = 0; k < prof.length - 1; k++) {
        const b = pos.length / 3, l = Math.hypot(prof[k + 1][0] - prof[k][0], prof[k + 1][1] - prof[k][1]);
        for (let i = 0; i < N; i++) { const [x, z, nx, nz, s] = curve[i]; for (const j of [k, k + 1]) { pos.push(x + nx * prof[j][0], yw + prof[j][1], z + nz * prof[j][0]); uv.push(s / us, (pl + (j - k) * l) / vs); } }
        for (let i = 0; i < N - 1; i++) { const a = b + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
        pl += l;
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      return mesh(g, mat, o);
    };

    // ---------- ground, path, wall ----------
    const earthT = e.shade(e.fbm(256, 8, 5, 31), 256, v => [30 + v * 46, 40 + v * 52, 24 + v * 26], { rep: [22, 22] });
    mesh(new T.PlaneGeometry(260, 200).rotateX(-Math.PI / 2), std({ map: earthT, normalMap: e.normal(e.fbm(256, 12, 5, 33), 256, 256, 3, { rep: [40, 40] }), roughness: 1 }), { p: [0, yw, -70], cast: false });
    const slab = e.blocks({ cols: 2, rows: 3, base: [118, 122, 116], vary: 16, gap: 5, seed: 7, depth: 4, wear: .4 });
    sweep([[.3, .03], [2.1, .03]], 2.4, 1.8, std({ ...slab, roughness: .62, side: T.DoubleSide }), { cast: false });
    sweep([[2.1, .03], [2.2, 0]], 2.4, 1.8, std({ color: 0x3a4238, roughness: 1, side: T.DoubleSide }), { cast: false });
    {
      const wallC = e.grain(e.grain(e.paint(1024, 512, x => {
        const rr = rng(5); x.fillStyle = '#a03224'; x.fillRect(0, 0, 1024, 512);
        for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(${130 + rr() * 60 | 0},${40 + rr() * 30 | 0},${28 + rr() * 20 | 0},${.05 + rr() * .12})`; x.beginPath(); x.ellipse(rr() * 1024, rr() * 512, 20 + rr() * 90, 10 + rr() * 50, rr() * 3, 0, TAU); x.fill(); }
        for (let i = 0; i < 44; i++) { const sx = rr() * 1024, sw = 4 + rr() * 34, sl = 40 + rr() * rr() * 380, g = x.createLinearGradient(0, 0, 0, sl); g.addColorStop(0, `rgba(30,14,12,${.1 + rr() * .2})`); g.addColorStop(1, 'rgba(30,14,12,0)'); x.fillStyle = g; x.fillRect(sx, 0, sw, sl); }
        let g = x.createLinearGradient(0, 330, 0, 512); g.addColorStop(0, 'rgba(26,30,20,0)'); g.addColorStop(1, 'rgba(26,30,20,.78)'); x.fillStyle = g; x.fillRect(0, 330, 1024, 182);
        for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${40 + rr() * 30 | 0},${62 + rr() * 30 | 0},${36 + rr() * 16 | 0},${.1 + rr() * .2})`; x.beginPath(); x.ellipse(rr() * 1024, 512 - rr() * rr() * 150, 12 + rr() * 50, 6 + rr() * 22, 0, 0, TAU); x.fill(); }
        for (let i = 0; i < 14; i++) { x.fillStyle = `rgba(190,150,130,${.06 + rr() * .1})`; x.beginPath(); x.ellipse(rr() * 1024, rr() * 420, 8 + rr() * 34, 5 + rr() * 20, rr() * 3, 0, TAU); x.fill(); }
      }), .18, 5, 4), .08, 9, 32);
      const wallT = e.fromCanvas(wallC, { rep: [1, 1] }), wallM = std({ map: wallT, emissive: 0xffffff, emissiveMap: wallT, emissiveIntensity: .1, normalMap: e.normal(e.fbm(256, 8, 5, 5), 256, 256, 1.6, { rep: [3, 1.5] }), roughness: .92, side: T.DoubleSide });
      sweep([[0, .6], [0, 4.2]], 8.4, 3.6, wallM);
      const brick = e.blocks({ cols: 4, rows: 4, base: [88, 92, 94], vary: 14, gap: 4, seed: 12, depth: 3 });
      sweep([[.08, 0], [.08, .6], [0, .6]], 2.2, .68, std({ ...brick, roughness: .9, side: T.DoubleSide }));
      const tl = e.tiles({ base: [58, 66, 70], seed: 4 });
      sweep([[.36, 4.25], [-.12, 4.64]], .62, .62, std({ ...tl, roughness: .55, metalness: .1, side: T.DoubleSide }));
      sweep([[0, 4.2], [.36, 4.25], [.36, 4.19], [0, 4.14]], 3, 3, std({ color: 0x23282b, roughness: .8, side: T.DoubleSide }));
      sweep([[-.02, 4.6], [-.02, 4.78], [-.22, 4.78], [-.22, 4.6]], 3, 3, std({ color: 0x353d42, roughness: .6, side: T.DoubleSide }));
    }

    // ---------- the grove ----------
    const stalks = [], bendAt = (s, t) => { const k = s.b * Math.pow(t, 2.1); return [s.x + Math.cos(s.a) * k, s.z + Math.sin(s.a) * k]; };
    const free = (x, z) => { const o = x - wx(z); return !(o > -.8 && o < 2.7) && Math.hypot(x - PX, z - PZ) > 1.8 && Math.hypot(x - CX, z - CZ) > 1.3 && !(z > -6 && x > -.3 && x < 2.9 - (z + 6) * .12 && o > 0); };
    const TINT = [[1, 1, 1], [1, 1, 1], [1.3, 1.2, .72], [.72, .86, .8], [1.12, 1.1, .9]];
    const plant = (x, z, o = {}) => { const side = x - wx(z) > 0, s = { x, z, rad: o.rad || .055 + R() * .075, H: o.H || 15 + R() * 11, a: (side ? Math.PI : 0) + (R() - .5) * 2.4, b: o.b ?? 1 + R() * 4.2, tint: TINT[R() * TINT.length | 0], young: !!o.young, seg: z > -14 ? 12 : z > -34 ? 8 : 6 }; stalks.push(s); return s; };
    for (let c = 0; c < 112; c++) {
      const z = -1 - Math.pow(R(), 1.35) * 76, xm = (w / 2 + 2.6) * (D - z) / D, x = (R() * 2 - 1) * xm, n = 2 + R() * 5 | 0;
      for (let i = 0; i < n; i++) { const xx = x + (R() - .5) * 2, zz = z + (R() - .5) * 2; if (free(xx, zz)) plant(xx, zz); }
    }
    for (let c = 0; c < 60; c++) { const z = -1.5 - Math.pow(R(), 1.6) * 34, xm = (w / 2 + 2.2) * (D - z) / D, x = (R() * 2 - 1) * xm; if (free(x, z) || (Math.hypot(x - PX, z - PZ) > 1.5 && x - wx(z) > 2.8 && z < PZ - .6)) plant(x, z, { rad: .018 + R() * .02, H: 3.5 + R() * 5, b: .6 + R() * 2.2, young: true }); }
    // lantern ropes are tied to stalks across the path
    const ropes = [-4.4, -9.5, -15.5, -22.5, -30.5, -40, -51].map(z => { const [bx, bz] = at(z, 4.3 + R() * .8), s = plant(bx, bz, { rad: .1, H: 22, b: 1.5 }); s.a = Math.PI + .4; return { z, s }; });
    {
      const P = [], N = [], U = [], C = [], I = [], sets = [0, 1].map(() => [[], [], [], [], []]), m4 = new T.Matrix4(), q = V3(), eu = new T.Euler();
      const card = (x, y, z, sw, sh, yaw, pitch, roll, row, tint, set) => {
        const [cP, cN, cU, cC, cI] = sets[set], b = cP.length / 3; m4.makeRotationFromEuler(eu.set(pitch, yaw, roll, 'YXZ'));
        for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { q.set((u - .08) * sw, (v - .5) * sh, 0).applyMatrix4(m4); cP.push(x + q.x, y + q.y, z + q.z); cU.push(u, (row + v) / 2); cC.push(...tint); }
        q.set(0, 0, 1).applyMatrix4(m4); const nx = q.x * .45, ny = Math.abs(q.y) * .45 + .75, nz = q.z * .45, l = Math.hypot(nx, ny, nz); for (let k = 0; k < 4; k++) cN.push(nx / l, ny / l, nz / l);
        cI.push(b, b + 1, b + 2, b, b + 2, b + 3);
      };
      for (const s of stalks) {
        const yv = ((h / 2 - eyeY) + 2.2) * (D - s.z) / D + 5, top = Math.min(s.H, yv), J = s.young ? 6 : 9, S = s.young ? 5 : s.seg, b = P.length / 3;
        for (let j = 0; j <= J; j++) { const t = top / s.H * j / J, [cx, cz] = bendAt(s, t), r = s.rad * (1 - .62 * t); for (let i = 0; i <= S; i++) { const a = i / S * TAU; P.push(cx + Math.cos(a) * r, yw + s.H * t, cz + Math.sin(a) * r); N.push(Math.cos(a), 0, Math.sin(a)); U.push(i / S, s.H * t / (s.young ? .34 : .62)); C.push(...s.tint); } }
        for (let j = 0; j < J; j++) for (let i = 0; i < S; i++) { const a = b + j * (S + 1) + i, c = a + S + 1; I.push(a, c, a + 1, a + 1, c, c + 1); }
        const far = s.z < -30, step = s.young ? .32 : far ? 1.5 : .95;
        for (let y = s.H * (s.young ? .22 : .3) + R() * step; y < top; y += step * (.6 + R() * .8)) {
          const t = y / s.H, [cx, cz] = bendAt(s, t), a = R() * TAU, d = s.young ? .05 : .15 + R() * .5, g = .55 + R() * .6, k = s.young ? .5 + R() * .4 : (far ? 1.5 : s.z > -12 ? .78 : 1) * (.85 + R() * .6);
          card(cx + Math.cos(a) * d, yw + y, cz + Math.sin(a) * d, 2 * k, k, -a + (R() - .5), (R() - .5) * .9, -.15 - R() * .7, R() * 2 | 0, [g * s.tint[0], g, g * s.tint[2]], s.young || R() < .3 ? 1 : 0);
        }
      }
      const G = (p, n, u, c, i) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(i); return g; };
      const caneT = e.canvasTex(64, 256, (x, cw, ch) => { const g = x.createLinearGradient(0, 0, cw, 0); g.addColorStop(0, '#3d7048'); g.addColorStop(.5, '#5d9a66'); g.addColorStop(1, '#3d7048'); x.fillStyle = g; x.fillRect(0, 0, cw, ch); const g2 = x.createLinearGradient(0, 0, 0, ch); g2.addColorStop(0, 'rgba(0,20,8,.28)'); g2.addColorStop(.5, 'rgba(0,0,0,0)'); x.fillStyle = g2; x.fillRect(0, 0, cw, ch); x.fillStyle = 'rgba(214,226,190,.6)'; x.fillRect(0, ch - 10, cw, 4); x.fillStyle = 'rgba(8,22,12,.8)'; x.fillRect(0, ch - 6, cw, 6); }, { rep: [1, 1] });
      const sway = (m, flat) => { m.onBeforeCompile = s => { s.uniforms.uT = uT; s.uniforms.uY0 = uY0; s.vertexShader = 'uniform float uT, uY0;\n' + s.vertexShader.replace('#include <begin_vertex>', SWAY); if (flat) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);'); }; return m; };
      mesh(G(P, N, U, C, I), sway(std({ map: caneT, vertexColors: true, roughness: .42, emissive: 0xffffff, emissiveMap: caneT, emissiveIntensity: .035 })));
      // sprays of leaves on a twig, two to choose from
      const sprayT = e.canvasTex(1024, 1024, x => {
        const rr = rng(77);
        for (let row = 0; row < 2; row++) {
          const y0 = row * 512 + 256, tw = i => [40 + i * 880, y0 + 60 * Math.sin(i * 2.2 + row) - 30 + i * i * 90];
          x.strokeStyle = '#3c5a34'; x.lineWidth = 5; x.beginPath(); for (let i = 0; i <= 20; i++) { const p = tw(i / 20); i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); } x.stroke();
          for (let i = 0; i < 46; i++) {
            const t = .06 + rr() * .94, p = tw(t), sd = i % 2 ? 1 : -1, an = sd * (.35 + rr() * .9) + (rr() - .5) * .3, len = 150 + rr() * 170, wd = 13 + rr() * 11, c = 70 + rr() * 80;
            x.save(); x.translate(p[0], p[1]); x.rotate(an); const g = x.createLinearGradient(0, -wd, 0, wd); g.addColorStop(0, `rgb(${c * .42 | 0},${c * .95 | 0},${c * .5 | 0})`); g.addColorStop(.5, `rgb(${c * .62 | 0},${c * 1.25 | 0},${c * .66 | 0})`); g.addColorStop(1, `rgb(${c * .36 | 0},${c * .8 | 0},${c * .42 | 0})`);
            x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(len * .32, -wd, len, 0); x.quadraticCurveTo(len * .32, wd, 0, 0); x.fill(); x.strokeStyle = 'rgba(200,230,180,.5)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, 0); x.lineTo(len * .95, 0); x.stroke(); x.restore();
          }
        }
      });
      // only some of the foliage casts shadows, so moonlight still reaches the wall and the path in patches
      const sprayM = sway(std({ map: sprayT, vertexColors: true, alphaTest: .4, alphaToCoverage: true, side: T.DoubleSide, roughness: .6, emissive: 0xffffff, emissiveMap: sprayT, emissiveIntensity: .03 }), true);
      sets.forEach((a, i) => mesh(G(...a), sprayM, { cast: !!i }));
    }

    // ---------- rocks, ferns and fallen leaves ----------
    const n3 = (x, y, z) => (Math.sin(x * 1.7 + y * 2.3) * Math.cos(z * 1.9 - x * .7) + .5 * Math.sin(x * 4.1 - z * 3.3 + y * 2.9) + .25 * Math.sin(y * 8.3 + x * 7.1) * Math.cos(z * 6.7)) / 1.75;
    const rockGeo = (seed, amp) => { const g = new T.IcosahedronGeometry(1, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + amp * n3(x * 1.6 + seed, y * 1.6 - seed, z * 1.6 + seed * .5); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; };
    const rockM = std({ map: e.shade(e.fbm(256, 8, 6, 44), 256, v => [44 + v * 66, 62 + v * 74, 50 + v * 56], { rep: [2, 2] }), normalMap: e.normal(e.fbm(256, 16, 5, 45), 256, 256, 4, { rep: [3, 3] }), roughness: .9 });
    {
      const rocks = [M(PX + .25, yw + .55, PZ - 1.15, .2, 1, .1, 1.25, .95, .9), M(3.2, yw + .2, -2.2, 0, 1, 0, .7, .45, .6)];
      for (let i = 0; i < 46; i++) { const z = 1 - Math.pow(R(), 1.4) * 50, o = R() < .5 ? 2.25 + R() * .5 : -.02 + R() * .3, [x, zz] = at(z, o), s = .1 + R() * .22; if (Math.hypot(x - PX, zz - PZ) > 1.3) rocks.push(M(x, yw + s * .2, zz, R() * 3, R() * 6, R() * 3, s * (1 + R()), s * (.5 + R() * .5), s * (1 + R() * .6))); }
      e.inst(rockGeo(1, .34), rockM, rocks);
      const grassT = e.canvasTex(256, 256, x => { const rr = rng(9); for (let i = 0; i < 70; i++) { const bx = 128 + (rr() - .5) * 150, lean = (rr() - .5) * 150, hh = 90 + rr() * 150, c = 60 + rr() * 70; x.strokeStyle = `rgb(${c * .75 | 0},${c * 1.5 | 0},${c * .62 | 0})`; x.lineWidth = 2 + rr() * 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(bx, 256); x.quadraticCurveTo(bx + lean * .2, 256 - hh * .6, bx + lean, 256 - hh); x.stroke(); } });
      const tufts = [], gp = new T.PlaneGeometry(1, 1).translate(0, .5, 0);
      for (let i = 0; i < 190; i++) { const z = 1.6 - Math.pow(R(), 1.5) * 44, near = R() < .55, o = near ? (R() < .6 ? 2.2 + R() * .8 : .05 + R() * .22) : 3 + R() * 9, [x, zz] = at(z, o), s = .35 + R() * .55; if (Math.hypot(x - PX, zz - PZ) < 1.25 || Math.hypot(x - CX, zz - CZ) < .9 || (zz > PZ - .4 && Math.abs(x - PX - .1) < 1.5)) continue; for (let k = 0; k < 2; k++) tufts.push(M(x, yw - .02, zz, 0, R() * 3 + k * 1.57, 0, s * 1.3, s, 1)); }
      e.inst(gp, std({ map: grassT, alphaTest: .4, alphaToCoverage: true, side: T.DoubleSide, roughness: .7 }), tufts, null, { cast: false });
    }
    const leafT = e.canvasTex(256, 64, (x, cw, ch) => { x.beginPath(); x.moveTo(0, ch / 2); x.quadraticCurveTo(cw * .35, 0, cw, ch / 2); x.quadraticCurveTo(cw * .35, ch, 0, ch / 2); const g = x.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, '#3f7350'); g.addColorStop(.5, '#6aa377'); g.addColorStop(1, '#2f5c40'); x.fillStyle = g; x.fill(); x.strokeStyle = 'rgba(190,220,180,.7)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, ch / 2); x.lineTo(cw * .96, ch / 2); x.stroke(); });
    const leafM = std({ map: leafT, alphaTest: .5, side: T.DoubleSide, roughness: .55, emissive: 0xffffff, emissiveMap: leafT, emissiveIntensity: .05 }), leafG = new T.PlaneGeometry(1, 1).translate(.5, 0, 0);
    { const lit = [], cols = []; for (let i = 0; i < 300; i++) { const z = 1.8 - Math.pow(R(), 1.6) * 26, x = wx(z) + .2 + R() * 6.5, g = .5 + R() * .5; lit.push(M(x, yw + .045 + R() * .01, z, -Math.PI / 2 + (R() - .5) * .3, 0, R() * TAU, .2 + R() * .14, .045 + R() * .02, 1)); cols.push(new T.Color(g * (1 + R() * .9), g, g * .5)); } e.inst(leafG, std({ map: leafT, alphaTest: .5, side: T.DoubleSide, roughness: .7 }), lit, cols, { cast: false }); }

    // ---------- bamboo in front of the glass ----------
    const fg = new T.Group(); scene.add(fg);
    {
      const leaves = [], rb = rng(61), caneT = e.canvasTex(64, 256, (x, cw, ch) => { const g = x.createLinearGradient(0, 0, cw, 0); g.addColorStop(0, '#1c3a26'); g.addColorStop(.45, '#4f8a5c'); g.addColorStop(1, '#1a3423'); x.fillStyle = g; x.fillRect(0, 0, cw, ch); x.fillStyle = 'rgba(210,225,190,.5)'; x.fillRect(0, ch - 9, cw, 4); x.fillStyle = 'rgba(10,25,14,.7)'; x.fillRect(0, ch - 5, cw, 5); }, { rep: [1, 1] });
      const tuft = (x, y, z, dir, n) => { const tl = .12 + rb() * .2; for (let i = 0; i < n; i++) { const droop = .3 + rb() * .8; leaves.push(M(x + dir * tl * .9 + (rb() - .5) * .05, y + tl * .3 + (rb() - .5) * .05, z + (rb() - .5) * .3, (rb() - .5) * 1.4, (rb() - .5) * 1.2, dir > 0 ? -droop : Math.PI + droop, .26 + rb() * .2, .05 + rb() * .03, 1)); } };
      for (const [ix, z, rad, dir] of [[-w / 2 + .16, 2.5, .05, 1], [w / 2 - .1, 1.5, .06, -1], [w / 2 + .22, 3.2, .04, -1], [-w / 2 - .1, .7, .045, 1]]) {
        const f = (D - z) / D, x = ix * f, hh = h + 4, tex = caneT.clone(); tex.repeat.set(1, hh / .5); tex.needsUpdate = true;
        mesh(new T.CylinderGeometry(rad, rad * 1.1, hh, 14, 1, true), std({ map: tex, roughness: .4, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .05 }), { p: [x, yw + hh / 2 - 1, z], r: [0, rb() * 6, dir * .012], parent: fg, cast: false });
        for (let y = eyeY - h * .12; y < h / 2 + .5; y += .2 + rb() * .22) { if (y < eyeY + h * .2 && rb() < .75) continue; tuft(x, y * f, z, rb() < .8 ? dir : -dir, 3 + (rb() * 4 | 0)); }
      }
      // twigs hanging in from the top corners
      for (const [ix, z, dir, len] of [[-w / 2 + .5, 1.7, 1, 1.5], [w / 2 - .3, 2.4, -1, 1.2], [-w / 2 + .1, 3.4, 1, .9]]) {
        const f = (D - z) / D, x0 = ix * f, y0 = (h / 2 + .25) * f, pts = [];
        for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(V3(x0 + dir * len * t * .8, y0 - len * t * t * .9, z + .1 * Math.sin(t * 3))); if (i > 1) tuft(pts[i].x, pts[i].y, z, i % 2 ? dir : -dir, 3 + (rb() * 3 | 0)); }
        mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 14, .012, 5), std({ color: 0x3f6a44, roughness: .6 }), { parent: fg, cast: false });
      }
      e.inst(leafG, leafM, leaves, null, { parent: fg, cast: false });
    }

    // ---------- lanterns on ropes across the path ----------
    const lanterns = [], haloT = e.glowTex([[0, 'rgba(255,255,255,.6)'], [.22, 'rgba(255,255,255,.25)'], [.5, 'rgba(255,255,255,.07)'], [1, 'rgba(255,255,255,0)']]);
    {
      const skin = e.canvasTex(128, 128, (x, cw, ch) => { const g = x.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, '#5a0c06'); g.addColorStop(.3, '#ff4a1e'); g.addColorStop(.55, '#ffb060'); g.addColorStop(.8, '#f23a16'); g.addColorStop(1, '#4a0a05'); x.fillStyle = g; x.fillRect(0, 0, cw, ch); x.fillStyle = 'rgba(60,6,2,.4)'; for (let i = 0; i < 12; i++) x.fillRect(i * cw / 12, 0, 1.6, ch); });
      const lg = e.merge([[new T.SphereGeometry(.22, 20, 14).scale(1, .86, 1), null, 0xffffff], [new T.CylinderGeometry(.09, .09, .05, 12), M(0, .19, 0), 0x241a08], [new T.CylinderGeometry(.08, .08, .05, 12), M(0, -.19, 0), 0x241a08], [new T.CylinderGeometry(.012, .03, .3, 6), M(0, -.36, 0), 0x70180c], [new T.CylinderGeometry(.005, .005, .14, 4), M(0, .28, 0), 0x241a08]]);
      const lm = new T.MeshBasicMaterial({ map: skin, vertexColors: true, color: new T.Color(1.9, 1.25, 1.05), fog: true }), hm = new T.MeshBasicMaterial({ map: haloT, color: 0xff6a30, transparent: true, opacity: .5, blending: T.AdditiveBlending, depthWrite: false });
      ropes.forEach((r, k) => {
        const [ax, az] = at(r.z, -.1), A = V3(ax, yw + 4.78, az), bt = (5.1 + (k % 3) * .25) / r.s.H, [bx, bz] = bendAt(r.s, bt), B = V3(bx, yw + r.s.H * bt, bz), g = new T.Group(), mid = A.clone().lerp(B, .5); g.position.copy(mid); scene.add(g);
        const pt = t => A.clone().lerp(B, t).add(V3(0, -4 * (.75 + k % 2 * .2) * t * (1 - t), 0)).sub(mid), pts = []; for (let i = 0; i <= 16; i++) pts.push(pt(i / 16));
        mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, .012, 4), std({ color: 0x14100c, roughness: 1 }), { parent: g, cast: false });
        const ms = [.2, .4, .6, .8].map(t => { const p = pt(t); return M(p.x, p.y - .42, p.z, 0, t * 9, 0, 1); });
        e.inst(lg, lm, ms, null, { parent: g, cast: false });
        ms.forEach((m, i) => { const p = V3().setFromMatrixPosition(m); mesh(new T.PlaneGeometry(1, 1), hm, { p: [p.x, p.y, p.z + .05], s: 1.9, parent: g, cast: false, recv: false, order: 30 }); });
        const L = k < 3 ? new T.PointLight(0xffac70, [4.5, 4, 3.5][k], 0, 1.8) : null; if (L) { const p = pt(.45); L.position.set(p.x, p.y - .45, p.z); g.add(L); }
        lanterns.push({ g, L, ph: k * 1.7 });
      });
    }

    // ---------- a pavilion beyond the wall ----------
    {
      const [gx, gz] = at(-33, -6.5), g = new T.Group(); g.position.set(gx, yw, gz); g.rotation.y = .5; scene.add(g);
      const tl = e.tiles({ base: [50, 58, 64], seed: 9 }), roofM = std({ ...tl, roughness: .5, metalness: .12, side: T.DoubleSide }), o = { parent: g, cast: false };
      const win = e.canvasTex(256, 64, (x, cw, ch) => { x.fillStyle = '#1a0d08'; x.fillRect(0, 0, cw, ch); for (let i = 0; i < 6; i++) { x.fillStyle = '#ffb25c'; x.fillRect(i * cw / 6 + 6, 8, cw / 6 - 12, ch - 16); x.fillStyle = '#3a1608'; for (let k = 1; k < 4; k++) { x.fillRect(i * cw / 6 + 6 + k * (cw / 6 - 12) / 4 - 1, 8, 2, ch - 16); x.fillRect(i * cw / 6 + 6, 8 + k * (ch - 16) / 4 - 1, cw / 6 - 12, 2); } } }, { rep: [4, 1] });
      mesh(new T.CylinderGeometry(3.1, 3.1, 5.2, 4, 1, true), std({ color: 0x4a1610, emissive: 0xffffff, emissiveMap: win, emissiveIntensity: 1.7, roughness: .8 }), { p: [0, 2.6, 0], r: [0, Math.PI / 4, 0], ...o });
      for (const [y, r0, hh] of [[5.2, 5.2, 1.5], [7.6, 3.9, 2.4]]) { const rg = e.roof({ n: 4, r0, r1: y > 6 ? .1 : 2.2, h: hh, p: 1.9, up: .8, seg: 10, cols: 8, tile: .26, tileLen: .34, rot: Math.PI / 4 }); mesh(rg, roofM, { p: [0, y, 0], ...o }); mesh(e.hips(rg, 4, .09), std({ color: 0x2c3438, roughness: .5 }), { p: [0, y, 0], ...o }); }
      mesh(new T.CylinderGeometry(1.9, 1.9, 1.6, 4, 1, true), std({ color: 0x4a1610, emissive: 0xffffff, emissiveMap: win, emissiveIntensity: 1.5, roughness: .8 }), { p: [0, 6.6, 0], r: [0, Math.PI / 4, 0], ...o });
      mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: haloT, color: 0xff8a40, transparent: true, opacity: .32, blending: T.AdditiveBlending, depthWrite: false }), { p: [gx, yw + 5, gz + 3], s: [22, 14, 1], cast: false, recv: false, order: 20 });
    }

    // ---------- the pandas ----------
    const pandas = [];
    {
      const geo = nets(T, bodyD, [-.62, -.04, -.5], [.62, 1.26, .68], .02), tN = { value: e.noiseTex };
      const nod = (m, u, fur) => { m.onBeforeCompile = s => { s.uniforms.uT = u; s.uniforms.tN = tN; s.vertexShader = 'varying vec3 vObj; uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', NOD); s.fragmentShader = (fur ? COAT : 'varying vec3 vObj;') + '\n' + s.fragmentShader; if (fur) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = coat(vObj);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 fz = texture2D(tN, vObj.xy * vec2(13., 6.) + vObj.z * vec2(5., 9.)).rgb - .5; normal = normalize(normal + fz * .5); }'); }; m.customProgramCacheKey = () => 'panda' + fur; return m; };
      const eyeG = e.merge([-1, 1].map(s => [new T.SphereGeometry(.021, 12, 10), M(s * .106, .95, .322)]));
      const caneG = new T.CylinderGeometry(.013, .016, 1, 8).translate(0, .5, 0), a = V3(.36, .47, .33), b = V3(-.03, .815, .40), dir = b.clone().sub(a);
      const put = (x, z, ry, sc, flip, ph, lift = 0) => {
        const g = new T.Group(), u = { value: ph }; g.position.set(x, yw + lift, z); g.rotation.y = ry; g.scale.set(flip ? -sc : sc, sc, sc); scene.add(g);
        mesh(geo, nod(new T.MeshPhysicalMaterial({ roughness: .95, sheen: 1, sheenRoughness: .55, sheenColor: new T.Color(.3, .36, .42) }), u, true), { parent: g });
        mesh(eyeG, nod(std({ color: 0x050403, roughness: .08, metalness: .2 }), u, false), { parent: g, cast: false });
        const st = mesh(caneG, nod(std({ color: 0x5f9a58, roughness: .5 }), u, false), { p: [a.x, a.y, a.z], s: [1, dir.length(), 1], parent: g }); st.quaternion.setFromUnitVectors(V3(0, 1, 0), dir.clone().normalize());
        const lv = [0, 1, 2, 3, 4].map(i => M(a.x + .03 * i, a.y + .02 * i, a.z, (i - 2) * .5, .4 * i, -2.4 + i * .35, .2, .04, 1)); e.inst(leafG, nod(std({ map: leafT, alphaTest: .5, side: T.DoubleSide, roughness: .6 }), u, false), lv, null, { parent: g, cast: false });
        pandas.push({ u, ph });
      };
      put(PX, PZ, -.3, 1.7, false, 0); put(CX, CZ, .55, 1.02, true, 2.3);
    }

    // ---------- mist, moonbeams, fireflies ----------
    const mist = [];
    {
      const mt = e.glowTex([[0, 'rgba(165,200,205,1)'], [.5, 'rgba(165,200,205,.4)'], [1, 'rgba(165,200,205,0)']]);
      for (const [x, y, z, sx, sy, op, sp] of [[-3, 1.2, -9, 16, 2.2, .1, .3], [5, 2, -16, 26, 3.4, .13, -.22], [-4, 3, -26, 40, 5, .16, .16], [8, 5, -40, 60, 9, .2, -.12], [-8, 8, -58, 90, 16, .24, .1], [0, 2.2, -5.5, 12, 1.4, .06, .4]]) { const m = mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: mt, transparent: true, opacity: op, depthWrite: false, fog: false }), { p: [x, yw + y, z], s: [sx, sy, 1], cast: false, recv: false, order: 10 }); mist.push({ m, x, sp }); }
      const beamT = e.canvasTex(256, 256, (x, cw, ch) => { const rr = rng(3); x.fillStyle = '#000'; x.fillRect(0, 0, cw, ch); for (let i = 0; i < 16; i++) { const bx = rr() * cw, bw = 6 + rr() * 30, g = x.createLinearGradient(bx - bw, 0, bx + bw, 0), a = .15 + rr() * .5; g.addColorStop(0, 'rgba(190,220,235,0)'); g.addColorStop(.5, `rgba(190,220,235,${a})`); g.addColorStop(1, 'rgba(190,220,235,0)'); x.fillStyle = g; x.fillRect(bx - bw, 0, bw * 2, ch); } const g = x.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, 'rgba(0,0,0,.2)'); g.addColorStop(.35, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = g; x.fillRect(0, 0, cw, ch); const g2 = x.createLinearGradient(0, 0, cw, 0); g2.addColorStop(0, '#000'); g2.addColorStop(.25, 'rgba(0,0,0,0)'); g2.addColorStop(.75, 'rgba(0,0,0,0)'); g2.addColorStop(1, '#000'); x.fillStyle = g2; x.fillRect(0, 0, cw, ch); });
      for (const [x, y, z, s, op] of [[1.5, 5.5, -7, 13, .5], [-1, 7, -13, 19, .45], [3, 9, -22, 30, .4]]) mist.push({ m: mesh(new T.PlaneGeometry(1, 1.5), new T.MeshBasicMaterial({ map: beamT, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, fog: false }), { p: [x, yw + y, z], r: [0, 0, -.77], s, cast: false, recv: false, order: 12 }), x, sp: .05, beam: op });
    }
    const fl = [e.points(40, { order: 40 }), e.points(8, { order: 60 })], fb = [[], []], rf = rng(81);
    for (let i = 0; i < 40; i++) { const z = -1 - rf() * 26, k = (D - z) / D; fb[0].push({ x: (rf() * 2 - 1) * 1.5 * k, y: yw + .3 + rf() * 3.4, z, a: (.1 + rf() * .2) * k * .6, sp: .15 + rf() * .35, p: rf() * TAU, bs: .7 + rf() * 1.6, bp: rf() * TAU, s: .05 }); }
    for (let i = 0; i < 8; i++) { const z = .5 + rf() * 3, k = (D - z) / D; fb[1].push({ x: (rf() - .5) * w * k, y: eyeY + (-h * .3 + rf() * h * .7) * k, z, a: .08 + rf() * .14, sp: .15 + rf() * .3, p: rf() * TAU, bs: .7 + rf() * 1.4, bp: rf() * TAU, s: .08 }); }

    let first = true;
    return {
      update(t, dt, inp) {
        if (first) { first = false; sunL.shadow.autoUpdate = false; sunL.shadow.needsUpdate = true; }       // nothing that casts a shadow moves
        uT.value = t; for (const p of pandas) p.u.value = t + p.ph;
        fg.rotation.z = .006 * Math.sin(t * .6) + inp.ix * .012; fg.position.x = inp.ix * .02;
        lanterns.forEach((l, i) => { l.g.rotation.x = .035 * Math.sin(t * .9 + l.ph) + inp.iy * .02; l.g.rotation.z = .012 * Math.sin(t * .7 + l.ph * 2); if (l.L) l.L.intensity = [4.5, 4, 3.5][i] * (.9 + .1 * Math.sin(t * 8 + i * 4) * Math.sin(t * 3.3 + i)); });
        for (const m of mist) { m.m.position.x = m.x + Math.sin(t * .05 * m.sp * 20 + m.x) * (m.beam ? .4 : 3); if (m.beam) m.m.material.opacity = m.beam * (.8 + .2 * Math.sin(t * .23 + m.x)); }
        fl.forEach((P, k) => {
          P.obj.visible = inp.particles; if (!inp.particles) return;
          fb[k].forEach((b, i) => {
            P.pos[i * 3] = b.x + b.a * Math.sin(t * b.sp + b.p) + b.a * .4 * Math.sin(t * b.sp * 2.7 + b.p * 1.3) + (k ? inp.ix * .05 : 0);
            P.pos[i * 3 + 1] = b.y + b.a * .6 * Math.sin(t * b.sp * 1.3 + b.p * .7) - (k ? inp.iy * .05 : 0);
            P.pos[i * 3 + 2] = b.z + (k ? b.a * .6 * Math.sin(t * b.sp * .8 + b.p) : 0);
            const br = Math.pow(Math.max(0, Math.sin(t * b.bs + b.bp)), 3) * 2.6 + .15, s = k ? .35 : 1;
            P.col[i * 3] = br * .8 * s; P.col[i * 3 + 1] = br * s; P.col[i * 3 + 2] = br * .35 * s; P.size[i] = b.s;
          });
          P.flush();
        });
      },
    };
  },
};
