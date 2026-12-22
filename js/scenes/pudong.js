// Pudong at night from across the Huangpu: the skyline is a scale model (1 unit = 50 m) standing on real
// reflecting water, so the towers slide against each other as the eye moves; the railing and a lamp of the
// riverside promenade stand in front of the glass.
import { TAU, rng } from '../engine.js';

export const BAY = .06, FLOOR = .08, TU = 16 * BAY, TV = 16 * FLOOR;        // one facade tile is 16 bays by 16 floors

// lit windows. 0: offices lit at random, 1: ribbon glazing, 2: flats and hotel rooms, 3: light fins running up the facade
export function facade(e, style, seed) {
  return e.canvasTex(512, 512, x => {
    const rr = rng(seed);
    x.fillStyle = '#04060b'; x.fillRect(0, 0, 512, 512);
    for (let j = 0; j < 16; j++) {
      const fl = rr(), warm = rr();
      for (let i = 0; i < 16; i++) {
        const v = rr(), px = i * 32, py = j * 32;
        const [wx, wy, ww, wh] = [[3, 5, 26, 21], [0, 7, 32, 17], [7, 7, 18, 19], [2, 6, 28, 20]][style];
        const on = style === 0 ? (fl < .1 ? v > .93 : fl > .9 ? v > .15 : v > .52) : style === 1 ? fl > .16 : style === 2 ? v > .7 : v > .62;
        if (!on) { x.fillStyle = `rgba(50,70,110,${.1 + rr() * .14})`; x.fillRect(px + wx, py + wy, ww, wh); continue; }
        const b = style === 1 ? (.3 + fl * .5) * (.7 + v * .3) : style === 3 ? .2 + rr() * .35 : .35 + rr() * .65, t = style === 2 ? .5 + rr() * .5 : warm * .5 + rr() * .3;
        x.fillStyle = style === 2 && rr() < .13 ? `rgb(${80 * b | 0},${125 * b | 0},${255 * b | 0})` : `rgb(${255 * b | 0},${255 * b * (1 - t * .22) | 0},${255 * b * (1 - t * .55) | 0})`;
        x.fillRect(px + wx, py + wy, ww, wh);
        const g = x.createLinearGradient(0, py + wy, 0, py + wy + wh); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); x.fillStyle = g; x.fillRect(px + wx, py + wy, ww, wh);
        x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(px + wx + ww / 2 - 1, py + wy, 2, wh); if (style === 1) x.fillRect(px + 7, py + wy, 1.5, wh);
      }
    }
    if (style === 3) for (let i = 0; i < 16; i++) { const b = 150 + rr() * 105 | 0; x.fillStyle = `rgb(${b},${b},${b})`; x.fillRect(i * 32 + 14.5, 0, 3, 512); }
  }, { rep: [1, 1] });
}

export const CITY_V = `attribute vec3 color; varying vec2 vUv; varying vec3 vCol, vN, vW;
void main(){ vUv = uv; vCol = color; vN = mat3(modelMatrix) * normal; vec4 wp = modelMatrix * vec4(position, 1.); vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`;
// a glass tower at night: its own lit windows, a dim reflection of the sky on the faces turned to the river, and the glow of the streets around its foot
export const CITY_F = `uniform sampler2D map; uniform vec3 fogColor, glass, street, tint; uniform float fogDensity, y0, K; varying vec2 vUv; varying vec3 vCol, vN, vW;
void main(){
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
  float fac = .5 + .5 * dot(N, normalize(vec3(.5, .1, .86))), hgt = (vW.y - y0) / K;
  vec3 col = texture2D(map, vUv).rgb * vCol * tint * (.5 + .7 * fac) + glass * (.2 + fac * fac * 1.3) + street * exp(-max(hgt, 0.) * 1.5) * (.3 + .7 * fac);
  float d = length(cameraPosition - vW); col = mix(col, fogColor, 1. - exp(-fogDensity * fogDensity * d * d));
  gl_FragColor = vec4(col, 1.);
}`;
// the spheres of the Oriental Pearl: a lattice of lights under glass, brighter bands, a glowing rim
const PEARL_F = `uniform sampler2D map; uniform vec3 fogColor, colA, colB; uniform float fogDensity; varying vec2 vUv; varying vec3 vCol, vN, vW;
void main(){
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float ndv = max(dot(N, V), 0.); vec3 t = texture2D(map, vUv).rgb;
  vec3 col = colA * (t.r * (1.5 + .9 * N.y) + .2) * (.5 + .5 * ndv) + colB * t.g * 2.6 + colA * pow(1. - ndv, 2.5) * 1.1;
  float d = length(cameraPosition - vW); col = mix(col, fogColor, 1. - exp(-fogDensity * fogDensity * d * d));
  gl_FragColor = vec4(col, 1.);
}`;

export default {
  id: 'pudong', name: 'Pudong skyline',
  alt: 'The Pudong skyline at night across the Huangpu River: the Oriental Pearl Tower, Jin Mao, the World Financial Center and Shanghai Tower, their lights streaking in the water behind a riverside railing and lamp',
  frame(a) { const h = Math.max(2.9 / a, 4.6), w = h * a; return { w, h, D: 1.3 * Math.max(w, h), unit: 1, eyeY: -.17 * h }; },

  build(e) {
    const { THREE: T, scene, F, mesh, std, M } = e, { w, h, D, eyeY } = F;
    const Hy = .24 * h, yw = eyeY - Hy, B = .37 * h - eyeY, K = D * (B + Hy) / (12.64 * D - 20.5 * B);      // model scale that stands the tallest tower just inside the frame
    const V3 = (x, y, z) => new T.Vector3(x, y, z), col = (r, g, b) => new T.Color(r, g, b), R = rng(88);
    const rep = (t, u, v) => { const c = t.clone(); c.wrapS = c.wrapT = T.RepeatWrapping; c.repeat.set(u, v); c.needsUpdate = true; return c; };
    const white = g => { g.setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
    e.setWater(yw);
    scene.fog = new T.FogExp2(0x1c1730, .011);
    e.post.bloom.value = .17; e.post.exposure.value = 1.05; e.post.vig.value = .5; e.post.sat.value = 1.06;
    e.bloomThreshold(.95);
    e.sky({ zen: 0x03040b, hor: 0x1f1838, gnd: 0x05060a, glow: 0x56304a, glowP: 8, moonDir: V3(0, -1, 0), moonSize: .001, cloud: .62, cloudScale: 1.2, cloudCol: 0x15101f, cloudLit: 0x5a4263, stars: .012, env: .5 });
    scene.add(new T.HemisphereLight(0x3a3260, 0x0a0a10, 1.2));
    const rim = new T.DirectionalLight(0x8a7ac8, .8); rim.position.set(.3, .5, -1); scene.add(rim);        // the glow of the city on the back of the railing

    // ---------- the river ----------
    const zf = 5, zb = -44 * K;
    e.mirror({ z: (zf + zb) / 2, w: 110 * K + 40, d: zf - zb, deep: 0x02040a, strength: 1, f0: .06, rough: .5, distort: .04, streak: 8, nScale: 1.0, flow: [.02, .012], blur: 1.2 });

    // ---------- the city ----------
    const C = new T.Group(); C.position.set(0, yw, 0); C.scale.setScalar(K); scene.add(C);
    const fogU = { fogColor: { value: scene.fog.color }, fogDensity: { value: scene.fog.density } };
    const cityMat = (map, tint = [1, 1, 1], o = {}) => new T.ShaderMaterial({ uniforms: { map: { value: map }, tint: { value: new T.Vector3(...tint) }, glass: { value: new T.Vector3(.014, .016, .032) }, street: { value: new T.Vector3(.2, .12, .09) }, y0: { value: yw }, K: { value: K }, ...fogU }, vertexShader: CITY_V, fragmentShader: CITY_F, ...o });
    const tex = [0, 1, 2, 3].map(s => facade(e, s, 11 + s * 7)), sides = [[], [], [], []], glow = [], tops = [], o0 = { parent: C, cast: false, recv: false };
    const snap = (v, s) => Math.max(s, Math.round(v / s) * s);
    // four flat walls with whole bays and floors on each
    const walls = (wd, dp, hh) => {
      const pos = [], nor = [], uv = [], hw = wd / 2, hd = dp / 2, ov = (R() * 16 | 0) / 16, v1 = ov + hh / TV; let u = (R() * 16 | 0) / 16;
      for (const [x0, z0, x1, z1, nx, nz] of [[-hw, hd, hw, hd, 0, 1], [hw, hd, hw, -hd, 1, 0], [hw, -hd, -hw, -hd, 0, -1], [-hw, -hd, -hw, hd, -1, 0]]) {
        const L = Math.hypot(x1 - x0, z1 - z0) / TU;
        pos.push(x0, 0, z0, x1, 0, z1, x1, hh, z1, x0, 0, z0, x1, hh, z1, x0, hh, z0); for (let k = 0; k < 6; k++) nor.push(nx, 0, nz);
        uv.push(u, ov, u + L, ov, u + L, v1, u, ov, u + L, v1, u, v1); u += L;
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return g;
    };
    const tower = (x, z, wd, dp, y0, hh, st, c, rot = 0) => { wd = snap(wd, BAY); dp = snap(dp, BAY); hh = snap(hh, FLOOR); sides[st].push([walls(wd, dp, hh), M(x, y0, z, 0, rot, 0), c]); glow.push([new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), M(x, y0 + hh, z, 0, rot, 0, wd, 1, dp), 0x030305]); };
    const lit = (x, z, wd, dp, y0, hh, c, rot = 0) => glow.push([new T.BoxGeometry(1, 1, 1), M(x, y0 + hh / 2, z, 0, rot, 0, wd, hh, dp), c]);
    const WHITE = [[1.5, 1.25, .85], [.85, 1.05, 1.5], [1.25, 1.25, 1.3], [1.45, 1.2, .8], [.95, 1.1, 1.4], [1.3, 1.3, 1.25]], ACC = [[.5, 1.2, 2.6], [2.6, 2, 1], [2.4, .6, 2], [.4, 2.2, 2.2], [2.6, 2.5, 2.3], [2.6, .8, .5], [.6, 2.4, 1]];
    const pick = a => a[R() * a.length | 0], keep = [[-2.5, -15.2, 1.6], [1, -19, 1], [2.2, -22.5, 1], [3.5, -20.5, 1.3], [-.9, -17.6, 1.3]];
    const block = (x, z, wd, dp, hh, st, rot) => {
      const c0 = pick(WHITE), k = .7 + R() * .8, c = col(c0[0] * k, c0[1] * k, c0[2] * k), a = pick(ACC), ac = col(...a), type = R();
      let top = hh, tw = wd, td = dp;
      if (hh > 2.2 && type < .4) { const h1 = hh * (.55 + R() * .25); tower(x, z, wd, dp, 0, h1, st, c, rot); tw = wd * .7; td = dp * .7; tower(x, z, tw, td, snap(h1, FLOOR), hh - h1, st, c, rot); }
      else if (hh > 3 && type < .55) { const h1 = hh * .85; tower(x, z, wd, dp, 0, h1, st, c, rot); tw = wd * .55; td = dp * .55; tower(x, z, tw, td, snap(h1, FLOOR), hh - h1, (st + 1) % 4, c, rot); }
      else tower(x, z, wd, dp, 0, hh, st, c, rot);
      top = snap(hh, FLOOR);
      if (hh > 1.8 && R() < .6) lit(x, z, tw * 1.03, td * 1.03, top - .05, .05, ac, rot);                                                                 // a lit crown
      if (hh > 2.6 && R() < .28) for (const [sx, sz] of [[-1, 1], [1, 1]]) glow.push([new T.BoxGeometry(.02, 1, .02), M(x, 0, z, 0, rot, 0).multiply(M(sx * wd / 2, hh * .5, sz * dp / 2, 0, 0, 0, 1, top, 1)), col(a[0] * .7, a[1] * .7, a[2] * .7)]);   // light strips up the corners
      if (hh > 1 && R() < .3) glow.push([new T.BoxGeometry(1, 1, 1), M(x, 0, z, 0, rot, 0).multiply(M((R() - .5) * tw * .3, top - .14 - R() * .1, td / 2 + .012, 0, 0, 0, tw * (.3 + R() * .3), .07, .01)), col(...pick(ACC))]);                    // a rooftop sign
      if (hh > 3 && R() < .5) { const sh = .3 + R() * .7; lit(x, z, .025, .025, top, sh, col(.5, .5, .6)); tops.push([x, top + sh + .04, z]); } else if (hh > 2.6) tops.push([x, top + .05, z]);
    };
    for (let i = 0; i < 190; i++) {
      const x = (R() * 2 - 1) * 22, z = -14.4 - R() * R() * 20, prox = Math.exp(-Math.pow((x - 1.5) / 8, 2)), rot = (R() - .5) * .5;
      let hh = .5 + Math.pow(R(), 2.2) * 5.4 * (.3 + .7 * prox) + (-z - 14) * .1;
      if (keep.some(o => Math.abs(x - o[0]) < o[2] && z > o[1] - 1)) hh = Math.min(hh, .5 + R() * .8);        // nothing tall in front of the landmarks
      block(x, z, .42 + R() * .5, .4 + R() * .4, hh, R() * 4 | 0, rot);
    }
    for (let x = -24; x < 24; x += .5 + R() * .9) { const wd = .45 + R() * .9; if (Math.abs(x + 2.5) < 1.7) continue; tower(x, -13.75 - R() * .3, wd, .4, 0, .22 + R() * R() * .7, R() < .6 ? 2 : 0, col(1.5, 1.15, .7)); }      // the low riverfront

    // Jin Mao: tiers that shorten as they climb, each with a lit lip, under a stepped crown and spire
    {
      const jx = 1, jz = -19, seg = [16, 14, 12, 10, 8, 7, 6, 5, 4, 3, 2, 2], tot = seg.reduce((a, b) => a + b); let y = 0;
      seg.forEach((s, i) => { const hh = s / tot * 7.35, wd = 1.06 - i * .042; sides[3].push([walls(wd, wd, hh), M(jx, y, jz, 0, .25, 0), col(2, 1.5, .78)]); y += hh; lit(jx, jz, wd + .06, wd + .06, y - .035, .035, col(2.5, 1.95, 1.05), .25); for (const a of [0, 1, 2, 3]) glow.push([new T.BoxGeometry(.03, hh, .03), M(jx, y - hh / 2, jz, 0, .25 + a * Math.PI / 2, 0).multiply(M(wd / 2, 0, wd / 2)), col(1.5, 1.15, .6)]); });
      for (let k = 0; k < 5; k++) lit(jx, jz, .52 - k * .095, .52 - k * .095, y + k * .11, .11, col(2.5 - k * .1, 2 - k * .08, 1.1), .25);
      lit(jx, jz, .03, .03, y + .55, .66, col(2.5, 2.3, 1.9)); tops.push([jx, y + 1.24, jz]);
    }
    // the twin towers of the finance centre, between the Pearl and Jin Mao
    for (const [x, z, hh] of [[-1.3, -17.4, 5.2], [-.45, -17.9, 5]]) {
      const c = col(.95, 1.15, 1.6); tower(x, z, .6, .6, 0, hh * .9, 1, c, .3); tower(x, z, .48, .48, snap(hh * .9, FLOOR), hh * .1, 1, c, .3);
      for (const a of [0, 1, 2, 3]) glow.push([new T.BoxGeometry(.03, .5, .03), M(x, hh + .2, z, 0, .3 + a * Math.PI / 2, 0).multiply(M(.22, 0, .22)), col(2.4, 2.5, 2.8)]);
      lit(x, z, .5, .5, hh - .04, .05, col(2.4, 2.5, 2.8), .3); tops.push([x, hh + .5, z]);
    }
    tex.forEach((t, s) => mesh(e.merge(sides[s]), cityMat(t), o0));

    // Oriental Pearl: two great spheres and a small one on three columns, braced by three slanted struts
    const pearlA = col(2.3, .6, 1.9), halos = [];
    const haloT = e.glowTex([[0, 'rgba(255,255,255,.55)'], [.2, 'rgba(255,255,255,.27)'], [.45, 'rgba(255,255,255,.09)'], [.7, 'rgba(255,255,255,.025)'], [1, 'rgba(255,255,255,0)']]);
    const halo = (x, y, z, sx, sy, c, op, parent = C) => mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: haloT, color: c, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, fog: false }), { p: [x, y, z], s: [sx, sy, 1], parent, cast: false, recv: false, order: 25 });
    {
      const g = new T.Group(); g.position.set(-2.5, 0, -15.2); C.add(g);
      const dots = e.canvasTex(512, 256, (x, cw, ch) => {
        x.fillStyle = '#000'; x.fillRect(0, 0, cw, ch);
        for (let j = 0; j < 16; j++) for (let i = 0; i < 32; i++) { const b = .35 + .65 * Math.abs(Math.sin(i * 1.7 + j * 2.3)); x.fillStyle = `rgb(${255 * b | 0},0,0)`; x.beginPath(); x.arc(i * 16 + (j % 2 ? 12 : 4), j * 16 + 8, 3.6, 0, TAU); x.fill(); }
        x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgb(0,255,0)'; x.fillRect(0, ch * .5 - 5, cw, 10); x.fillStyle = 'rgb(0,120,0)'; x.fillRect(0, ch * .3 - 2, cw, 4); x.fillRect(0, ch * .7 - 2, cw, 4);
      }, { rep: [2, 1] });
      const pearlM = new T.ShaderMaterial({ uniforms: { map: { value: dots }, colA: { value: pearlA }, colB: { value: col(1.6, 1.5, 1.8) }, ...fogU }, vertexShader: CITY_V, fragmentShader: PEARL_F });
      const shaft = e.canvasTex(8, 256, (x, cw, ch) => { const gr = x.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, '#fff'); gr.addColorStop(.25, '#8a86b8'); gr.addColorStop(.6, '#5a5890'); gr.addColorStop(.72, '#fff'); gr.addColorStop(.85, '#6a68a0'); gr.addColorStop(1, '#c8c4e8'); x.fillStyle = gr; x.fillRect(0, 0, cw, ch); for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(0, i * 10, cw, 1.5); } });
      const colM = new T.MeshBasicMaterial({ map: shaft, color: col(1.5, 1.45, 2) }), white1 = new T.MeshBasicMaterial({ color: col(3, 3, 3.2) }), o = { parent: g, cast: false, recv: false };
      const up = V3(0, 1, 0), q = new T.Quaternion();
      const limb = (a, b, r0, r1, m) => { const d = b.clone().sub(a), len = d.length(), ms = mesh(new T.CylinderGeometry(r1, r0, len, 12), m, o); ms.position.copy(a).add(b).multiplyScalar(.5); ms.quaternion.copy(q.setFromUnitVectors(up, d.normalize())); };
      for (const [rr, y] of [[.5, 1.9], [.45, 5.4], [.16, 6.95]]) { mesh(white(new T.SphereGeometry(rr, 40, 24)), pearlM, { ...o, p: [0, y, 0] }); mesh(new T.TorusGeometry(rr * 1.005, .02, 6, 48).rotateX(Math.PI / 2), white1, { ...o, p: [0, y, 0] }); halos.push(halo(-2.5, y, -15.2 + rr, rr * 5.5, rr * 5.5, pearlA, .2)); }
      mesh(new T.CylinderGeometry(.53, .53, .06, 40, 1, true), white1, { ...o, p: [0, 5.3, 0] });
      for (const y of [2.78, 3.22, 3.66, 4.1, 4.54]) mesh(white(new T.SphereGeometry(.1, 16, 10)), pearlM, { ...o, p: [0, y, 0] });
      for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + .5, cx = Math.cos(a), cz = Math.sin(a); limb(V3(cx * .19, 0, cz * .19), V3(cx * .19, 5.4, cz * .19), .085, .085, colM); limb(V3(-cx * 1.15, 0, -cz * 1.15), V3(-cx * .2, 1.75, -cz * .2), .07, .07, colM); }
      limb(V3(0, 5.4, 0), V3(0, 6.95, 0), .12, .09, colM); limb(V3(0, 7.05, 0), V3(0, 7.9, 0), .05, .03, colM); limb(V3(0, 7.9, 0), V3(0, 9.36, 0), .03, .01, new T.MeshBasicMaterial({ color: col(2.4, .7, .7) }));
      mesh(new T.CylinderGeometry(1.45, 1.6, .22, 32), new T.MeshBasicMaterial({ color: col(.5, .3, .7) }), { ...o, p: [0, .11, 0] }); mesh(new T.CylinderGeometry(1.5, 1.5, .03, 32, 1, true), white1, { ...o, p: [0, .22, 0] });
      tops.push([-2.5, 9.4, -15.2]);
    }
    // Shanghai Tower: a rounded triangle that twists and tapers as it rises, with a notch spiralling up it
    {
      const Ht = 12.64, nj = 72, ni = 60, pos = [], uv = [], idx = [], tw = 2.1;
      for (let j = 0; j <= nj; j++) { const t = j / nj, Rr = .86 - .4 * t; for (let i = 0; i <= ni; i++) { const a = i / ni * TAU, th = a + tw * t, rr = Rr * (1 + .1 * Math.cos(3 * a)) * (1 - .1 * Math.exp(-Math.pow((a - 1) / .12, 2))), cut = j === nj ? .7 * (.5 + .5 * Math.cos(a - 1)) : 0; pos.push(rr * Math.cos(th), t * Ht - cut, rr * Math.sin(th)); uv.push(i / ni, t); } }
      for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) { const a = j * (ni + 1) + i, b = a + 1, c = a + ni + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const st = e.canvasTex(512, 1024, (x, cw, ch) => {
        const rr = rng(5); x.fillStyle = '#04070f'; x.fillRect(0, 0, cw, ch);
        for (let j = 0; j < 128; j++) { const fl = rr(); for (let i = 0; i < 48; i++) { const b = rr(); if (b < .35 || fl < .12) continue; x.fillStyle = `rgba(${150 + b * 60 | 0},${190 + b * 40 | 0},255,${.12 + b * .4})`; x.fillRect(i * cw / 48, j * 8 + 2, cw / 48 - 1.5, 3.5); } }
        for (let k = 1; k <= 9; k++) { const y = ch - k * ch / 9.2; x.fillStyle = '#f2f7ff'; x.fillRect(0, y, cw, 4); x.fillStyle = 'rgba(130,180,255,.45)'; x.fillRect(0, y + 4, cw, 9); }
        const u0 = 1 / TAU * cw; x.fillStyle = '#000'; x.fillRect(u0 - 7, 0, 14, ch); x.fillStyle = 'rgba(255,255,255,.95)'; x.fillRect(u0 - 10, 0, 3, ch); x.fillRect(u0 + 7, 0, 3, ch);
        const gr = x.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, 'rgba(235,245,255,.75)'); gr.addColorStop(.05, 'rgba(200,225,255,.25)'); gr.addColorStop(.16, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, cw, ch);
      });
      mesh(white(g), cityMat(st, [1.3, 1.5, 2], { side: T.DoubleSide }), { ...o0, p: [3.5, 0, -20.5] });
      tops.push([3.5, 12.7, -20.5]); halo(3.5, 12.2, -19.6, 4.5, 3.6, col(.5, .65, 1), .16);
    }
    // World Financial Center: a blade that narrows to a line at the top, pierced by a trapezoid outlined in light
    {
      const Hs = 9.84, sh = new T.Shape(); sh.moveTo(-.56, 0); sh.lineTo(.56, 0); sh.lineTo(.56, Hs); sh.lineTo(-.56, Hs); sh.closePath();
      const ho = new T.Path(); ho.moveTo(-.2, 8.5); ho.lineTo(.2, 8.5); ho.lineTo(.3, 9.42); ho.lineTo(-.3, 9.42); ho.closePath(); sh.holes.push(ho);
      const squeeze = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = Math.max(0, p.getY(i) / Hs); p.setXYZ(i, p.getX(i) * (1 - .34 * Math.pow(t, 1.4)), p.getY(i), p.getZ(i) * (1.15 * (1 - t) + .05)); } g.computeVertexNormals(); return g; };
      const g = squeeze(new T.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false, steps: 1 }).translate(0, 0, -.5)), grp = new T.Group(); grp.position.set(2.2, 0, -22.5); grp.rotation.y = .55; C.add(grp);
      mesh(white(g), cityMat(rep(tex[1], 1 / TU, 1 / TV), [.8, 1.1, 1.9]), { parent: grp, cast: false, recv: false });
      const edge = new T.MeshBasicMaterial({ color: col(1.6, 2.2, 3) });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(squeeze(new T.BoxGeometry(.03, Hs, .03, 1, 12, 1).translate(sx * .56, Hs / 2, sz * .5)), edge, { parent: grp, cast: false, recv: false });
      for (const [a, b] of [[[-.2, 8.5], [.2, 8.5]], [[.2, 8.5], [.3, 9.42]], [[.3, 9.42], [-.3, 9.42]], [[-.3, 9.42], [-.2, 8.5]]]) { const k = y => 1 - .34 * Math.pow(y / Hs, 1.4), p0 = V3(a[0] * k(a[1]), a[1], 0), p1 = V3(b[0] * k(b[1]), b[1], 0), d = p1.clone().sub(p0), m = mesh(new T.BoxGeometry(d.length() + .03, .035, .2), edge, { parent: grp, cast: false, recv: false }); m.position.copy(p0).add(p1).multiplyScalar(.5); m.rotation.z = Math.atan2(d.y, d.x); }
      tops.push([2.2, 9.9, -22.5]);
    }
    // towers that carry giant screens
    const heart = (x, cx, cy, s) => { x.beginPath(); x.moveTo(cx, cy + s * .9); x.bezierCurveTo(cx - s * 1.5, cy - s * .1, cx - s * .7, cy - s * 1.1, cx, cy - s * .35); x.bezierCurveTo(cx + s * .7, cy - s * 1.1, cx + s * 1.5, cy - s * .1, cx, cy + s * .9); x.fill(); };
    const led = (x, cw, ch) => { x.fillStyle = 'rgba(0,0,0,.42)'; for (let y = 0; y < ch; y += 4) x.fillRect(0, y, cw, 1.4); for (let i = 0; i < cw; i += 4) x.fillRect(i, 0, 1.2, ch); };
    const scr = [
      e.canvasTex(128, 256, (x, cw, ch) => { x.fillStyle = '#0a1a5a'; x.fillRect(0, 0, cw, ch); x.fillStyle = '#fff'; x.font = 'bold 76px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('I', 64, 50); x.fillText('SH', 64, 206); x.fillStyle = '#ff2a3a'; heart(x, 64, 126, 30); led(x, cw, ch); }),
      e.canvasTex(128, 256, (x, cw, ch) => { const g = x.createLinearGradient(0, 0, cw, ch); g.addColorStop(0, '#ffd070'); g.addColorStop(.5, '#b85a10'); g.addColorStop(1, '#ffe9a0'); x.fillStyle = g; x.fillRect(0, 0, cw, ch); const rr = rng(9); for (let i = 0; i < 12; i++) { x.strokeStyle = `rgba(255,245,200,${.25 + rr() * .4})`; x.lineWidth = 2 + rr() * 5; x.beginPath(); x.arc(rr() * cw, rr() * ch, 14 + rr() * 50, 0, TAU); x.stroke(); } led(x, cw, ch); }, { rep: [1, 1] }),
      e.canvasTex(128, 256, (x, cw, ch) => { for (let y = 0; y < ch; y += 2) { x.fillStyle = `hsl(${190 + 120 * Math.sin(y / ch * TAU)},90%,${42 + 14 * Math.sin(y / ch * TAU * 3)}%)`; x.fillRect(0, y, cw, 2); } const rr = rng(4); for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(255,255,255,${.15 + rr() * .4})`; x.fillRect(rr() * cw, rr() * ch, 3 + rr() * 30, 2 + rr() * 5); } led(x, cw, ch); }, { rep: [1, 1] }),
    ];
    const screens = [[-.4, -14.3, .8, .45, 2.9, 0], [-5.4, -14.6, .8, .5, 2.4, 1], [6.3, -15.5, 1, .5, 3.6, 2]].map(([x, z, wd, dp, hh, k]) => {
      const m = new T.MeshBasicMaterial({ map: scr[k], color: col(1.5, 1.5, 1.5) }), s = snap(hh, FLOOR);
      mesh(new T.PlaneGeometry(snap(wd, BAY) * .92, s * (k ? .62 : .5)), m, { ...o0, p: [x, s * (k ? .66 : .72), z + snap(dp, BAY) / 2 + .012] }); return { m, k };
    });
    { const m = cityMat(tex[1]), parts = []; for (const [x, z, wd, dp, hh] of [[-.4, -14.3, .8, .45, 2.9], [-5.4, -14.6, .8, .5, 2.4], [6.3, -15.5, 1, .5, 3.6]]) parts.push([walls(snap(wd, BAY), snap(dp, BAY), snap(hh, FLOOR)), M(x, 0, z), col(.7, .85, 1.2)]); mesh(e.merge(parts), m, o0); }
    // the conference centre on the waterfront with its two glass globes, the embankment, trees and promenade lights
    {
      tower(-4.6, -13.85, 2.2, .5, 0, .46, 2, col(1.6, 1.3, .9));
      const gm = new T.ShaderMaterial({ uniforms: { map: { value: rep(tex[1], 3, 1.5) }, colA: { value: col(.5, .9, 1.9) }, colB: { value: col(.6, .7, 1) }, ...fogU }, vertexShader: CITY_V, fragmentShader: PEARL_F });
      for (const sx of [-1, 1]) mesh(white(new T.SphereGeometry(.3, 28, 18)), gm, { ...o0, p: [-4.6 + sx * 1.25, .42, -13.85] });
      mesh(new T.BoxGeometry(80, .16, 30), new T.MeshBasicMaterial({ color: 0x05060a }), { ...o0, p: [0, .08, -28.4] });
      mesh(new T.BoxGeometry(80, .05, .06), new T.MeshBasicMaterial({ color: col(.5, .34, .16) }), { ...o0, p: [0, .19, -13.38] });
      const trees = [], lamps = [];
      for (let x = -26; x < 26; x += .16 + R() * .1) trees.push(M(x, .23 + R() * .04, -13.5 + (R() - .5) * .1, 0, R() * 3, 0, .1 + R() * .05, .07 + R() * .04, .1));
      for (let x = -26; x < 26; x += .27) lamps.push(M(x + (R() - .5) * .05, .2, -13.36));
      e.inst(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({ color: col(.012, .03, .018) }), trees, trees.map(() => { const k = .4 + R() * 1.4; return col(k, k * (1 + R() * .4), k * .8); }), o0);
      e.inst(new T.BoxGeometry(.03, .03, .03), new T.MeshBasicMaterial({ color: col(2.8, 2, .9) }), lamps, null, o0);
    }
    const glowM = new T.MeshBasicMaterial({ vertexColors: true });
    mesh(e.merge(glow), glowM, o0);
    // haze: the glow of the streets behind the towers, light caught around the crowns
    halo(0, 1.5, -34, 70, 8, col(.5, .28, .5), .5); halo(-9, 1, -24, 30, 5, col(.55, .35, .25), .3); halo(1, 8.1, -18.4, 3, 3, col(1, .75, .35), .2);

    // boats on the river: excursion boats outlined in light, and a dark barge
    const boats = [[-2.6, 1.5, .13, [.3, 1.6, 2]], [-5, 1.1, -.1, [2, .5, 1.6]], [-7.6, 2, .08, [2, 1.5, .4]], [-10.4, 1.3, -.16, [.5, 2, .8]], [-11.7, 2.8, .05, null]].map(([z, len, v, c]) => {
      const parts = [], box = (lx, ly, lz, x, y, zz, cc) => parts.push([new T.BoxGeometry(lx, ly, lz), M(x, y, zz), cc]);
      box(len, .07, .24, 0, .035, 0, 0x08090c);
      if (c) {
        box(len * .74, .08, .19, -len * .04, .11, 0, 0x1a1410); box(len * .52, .06, .16, -len * .08, .18, 0, 0x1a1410);
        for (let k = 0; k < len * .74 / .05; k++) if (R() < .85) box(.03, .04, .192, -len * .41 + k * .05, .115, 0, col(2, 1.5, .8));                          // lit saloon windows
        for (let k = 0; k < len * .52 / .05; k++) if (R() < .8) box(.03, .03, .162, -len * .34 + k * .05, .185, 0, col(1.7, 1.3, .7));
        box(len * 1.01, .014, .25, 0, .075, 0, col(c[0] * 1.6, c[1] * 1.6, c[2] * 1.6)); box(len * .76, .012, .2, -len * .04, .155, 0, col(...c)); box(len * .54, .012, .17, -len * .08, .215, 0, col(c[0] * 1.2, c[1] * 1.2, c[2] * 1.2));
        box(.012, .16, .012, -len * .1, .3, 0, 0x101014); box(.03, .03, .03, -len * .1, .39, 0, col(3, 3, 3));
      } else { box(len * .1, .16, .2, -len * .42, .15, 0, 0x14161a); box(.035, .035, .035, len * .49, .1, 0, col(.3, 3, .5)); box(.035, .035, .035, -len * .42, .25, 0, col(3, 2.4, 1.2)); for (let k = 0; k < 6; k++) box(len * .11, .09, .18, -len * .3 + k * len * .125, .115, 0, [0x2a1410, 0x10202a, 0x242410][k % 3]); }
      const m = mesh(e.merge(parts), glowM, { parent: C, p: [R() * 30 - 15, 0, z], s: [v < 0 ? -1 : 1, 1, 1], cast: false, recv: false }); return { m, v };
    });
    // searchlights behind the skyline
    const beamT = e.canvasTex(32, 128, (x, cw, ch) => { const g = x.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = g; x.fillRect(0, 0, cw, ch); const g2 = x.createLinearGradient(0, 0, cw, 0); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(.5, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g2; x.fillRect(0, 0, cw, ch); });
    const beams = [[-7, -24, 0], [9, -26, 2]].map(([x, z, ph]) => ({ ph, m: mesh(new T.PlaneGeometry(.7, 17).translate(0, 8.5, 0), new T.MeshBasicMaterial({ map: beamT, color: 0x9fb8ff, transparent: true, opacity: .14, blending: T.AdditiveBlending, depthWrite: false, fog: false }), { p: [x, 2, z], parent: C, cast: false, recv: false, order: 20 }) }));

    // ---------- the riverside: an iron railing and a lamp in front of the glass ----------
    let lampL = null;
    {
      const zr = 1.2, kr = (D - zr) / D, yTop = eyeY + (-.415 * h - eyeY) * kr, yFl = yTop - 1.1, Xr = w / 2 + 2.2, iron = std({ color: 0x1b1d22, roughness: .36, metalness: .85 });
      mesh(new T.BoxGeometry(2 * Xr, .05, .09), iron, { p: [0, yTop, zr] }); mesh(new T.CylinderGeometry(.03, .03, 2 * Xr, 10).rotateZ(Math.PI / 2), iron, { p: [0, yTop + .03, zr] }); mesh(new T.BoxGeometry(2 * Xr, .03, .05), iron, { p: [0, yTop - .13, zr] }); mesh(new T.BoxGeometry(2 * Xr, .04, .06), iron, { p: [0, yFl + .5, zr] });
      const bal = [], post = [], ring = [], y0 = yFl + .5, y1 = yTop - .13;
      for (let i = 0, x = -Xr; x < Xr; x += .1, i++) { if (i % 9 === 0) post.push(M(x, (yFl + yTop) / 2 + .04, zr, 0, 0, 0, 1, yTop - yFl + .08, 1)); else bal.push(M(x, (y0 + y1) / 2, zr, 0, 0, 0, 1, y1 - y0, 1)); if (i % 9 !== 0 && i % 9 !== 8) ring.push(M(x + .05, y1 - .06, zr)); }
      e.inst(new T.CylinderGeometry(.008, .008, 1, 6), iron, bal); e.inst(new T.CylinderGeometry(.024, .028, 1, 8), iron, post); e.inst(new T.TorusGeometry(.036, .006, 5, 14), iron, ring);
      e.inst(new T.SphereGeometry(.034, 10, 8), iron, post.map(m => M(new T.Vector3().setFromMatrixPosition(m).x, yTop + .1, zr)));
      mesh(new T.BoxGeometry(2 * Xr, 3, .34), std({ ...e.blocks({ cols: 2, rows: 3, base: [96, 98, 104], vary: 10, gap: 3, seed: 4, rep: [2 * Xr / .9, 3] }), roughness: .8 }), { p: [0, yFl + .5 - 1.52, zr] });
      // lamp: three frosted globes on a cast-iron standard
      const zl = 1, kl = (D - zl) / D, lx = -(w / 2 - .42) * kl, ly = eyeY + (-.27 * h - eyeY) * kl, g = new T.Group(); g.position.set(lx, ly, zl); scene.add(g);
      const globeT = e.canvasTex(64, 64, (x, cw, ch) => { const gr = x.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, '#b89a6a'); gr.addColorStop(.45, '#fff6e0'); gr.addColorStop(.7, '#ffe0a8'); gr.addColorStop(1, '#8a6a40'); x.fillStyle = gr; x.fillRect(0, 0, cw, ch); });
      const globeM = std({ color: 0x3a2a14, emissive: 0xffd49a, emissiveMap: globeT, emissiveIntensity: 3.2, roughness: .4 }), o = { parent: g, cast: false, recv: false };
      const prof = [[.03, 0], [.034, .3], [.022, .34], [.03, .38], [.02, .44], [.018, 1]].map(p => new T.Vector2(p[0], p[1] * (ly - yFl)));
      mesh(new T.LatheGeometry(prof, 12), iron, { ...o, p: [0, -(ly - yFl) - .06, 0] });
      mesh(new T.CylinderGeometry(.042, .022, .07, 10), iron, { ...o, p: [0, -.045, 0] }); mesh(new T.SphereGeometry(.088, 24, 16), globeM, { ...o, p: [0, .07, 0] }); mesh(new T.ConeGeometry(.03, .06, 8), iron, { ...o, p: [0, .185, 0] }); mesh(new T.TorusGeometry(.03, .008, 6, 14).rotateX(Math.PI / 2), iron, { ...o, p: [0, -.012, 0] });
      for (const sx of [-1, 1]) { mesh(new T.TorusGeometry(.085, .009, 6, 16, Math.PI), iron, { ...o, p: [sx * .085, -.14, 0], r: [0, 0, Math.PI] }); mesh(new T.TorusGeometry(.03, .006, 6, 14, Math.PI * 1.5), iron, { ...o, p: [sx * .085, -.17, 0], r: [0, 0, sx > 0 ? 0 : Math.PI / 2] }); mesh(new T.CylinderGeometry(.03, .016, .05, 8), iron, { ...o, p: [sx * .17, -.125, 0] }); mesh(new T.SphereGeometry(.066, 20, 14), globeM, { ...o, p: [sx * .17, -.04, 0] }); mesh(new T.ConeGeometry(.022, .045, 8), iron, { ...o, p: [sx * .17, .045, 0] }); }
      lampL = new T.PointLight(0xffc890, .9, 0, 1.8); lampL.position.set(0, 0, .15); g.add(lampL);
      const hm = halo(0, .02, .1, .9, .9, col(1, .72, .4), .22, g); hm.layers.set(1);
    }

    // ---------- warning lights on the tall towers, and sky lanterns drifting up ----------
    const bc = e.points(tops.length, { order: 30 }), bp = tops.map(() => R() * TAU);
    tops.forEach((p, i) => { bc.pos[i * 3] = p[0] * K; bc.pos[i * 3 + 1] = yw + p[1] * K; bc.pos[i * 3 + 2] = p[2] * K; bc.size[i] = .14 * K; });
    const sl = [e.points(7, { order: 40 }), e.points(2, { order: 60 })], sb = [[], []];
    for (let i = 0; i < 7; i++) { const z = -1 - R() * 11 * K, k = (D - z) / D; sb[0].push({ x: (R() * 2 - 1) * w * .5 * k, y: R(), z, k, sp: .1 + R() * .1, a: .2 + R() * .4, p: R() * TAU, s: .08 + R() * .06 }); }
    for (let i = 0; i < 2; i++) { const z = .5 + R() * 2.6, k = (D - z) / D; sb[1].push({ x: (R() - .5) * w * k, y: R(), z, k, sp: .05 + R() * .05, a: .05 + R() * .08, p: R() * TAU, s: .05 + R() * .03 }); }

    const hsl = new T.Color();
    return {
      update(t, dt, inp) {
        for (const b of boats) { b.m.position.x += b.v * dt; if (b.m.position.x > 24) b.m.position.x = -24; else if (b.m.position.x < -24) b.m.position.x = 24; }
        screens.forEach(s => { const k = 1.35 + .25 * Math.sin(t * .7 + s.k * 2); s.m.color.setRGB(k, k, k); if (s.k) s.m.map.offset.y = (t * .02 + s.k * .3) % 1; });
        hsl.setHSL((.86 + .08 * Math.sin(t * .05)) % 1, .82, .5); pearlA.setRGB(hsl.r * 2.6 + .25, hsl.g * 2.6 + .25, hsl.b * 2.6 + .25);
        for (const b of beams) b.m.rotation.z = .55 * Math.sin(t * .1 + b.ph) + (b.ph ? -.2 : .2);
        tops.forEach((p, i) => { const on = Math.pow(Math.max(0, Math.sin(t * 2.2 + bp[i])), 6) * 3 + .25; bc.col[i * 3] = on; bc.col[i * 3 + 1] = on * .08; bc.col[i * 3 + 2] = on * .06; });
        bc.flush();
        if (lampL) lampL.intensity = .9 * (.96 + .04 * Math.sin(t * 13) * Math.sin(t * 5.1));
        sl.forEach((P, k) => {
          P.obj.visible = inp.particles; if (!inp.particles) return;
          sb[k].forEach((b, i) => {
            const H = h * b.k * .9, y = yw + .3 + ((b.y * H + t * b.sp) % H), f = Math.min(1, (y - yw - .3) * 2, (yw + .3 + H - y) * 1.2);
            P.pos[i * 3] = b.x + b.a * Math.sin(t * .2 * (1 + b.sp) + b.p) + (k ? inp.ix * .05 : 0); P.pos[i * 3 + 1] = y; P.pos[i * 3 + 2] = b.z;
            const br = (1.4 + .4 * Math.sin(t * 6 + b.p * 5)) * Math.max(0, f); P.col[i * 3] = br; P.col[i * 3 + 1] = br * .52; P.col[i * 3 + 2] = br * .14; P.size[i] = b.s;
          });
          P.flush();
        });
      },
    };
  },
};
