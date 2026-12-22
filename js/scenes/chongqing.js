// Chongqing, the mountain city, at night from a terrace high above the Jialing: a monorail train leaves the tower block
// it runs through and passes the glass on its viaduct, a riverside expressway on stilts leads the eye along the cliff
// to a cable-stayed bridge, the golden terraces of Hongyadong and the skyline in the fog. 1 unit is 4 metres.
import { TAU, rng } from '../engine.js';
import { facade, CITY_V, CITY_F } from './pudong.js';

const BAY = 1, FLOOR = .8, TU = 16 * BAY, TV = 16 * FLOOR;

export default {
  id: 'chongqing', name: 'Chongqing river city',
  alt: 'Chongqing at night from a hillside above the river: a monorail train leaves a tower block on its viaduct, a riverside expressway and a cable-stayed bridge lead to the golden terraces of Hongyadong and the skyline in the fog',
  frame(a) { const h = Math.max(2.9 / a, 4.6), w = h * a; return { w, h, D: 1.05 * Math.max(w, h), unit: 1, eyeY: (a < 1 ? .1 : .04) * h }; },

  build(e) {
    const { THREE: T, scene, F, mesh, std, M } = e, { w, h, D, eyeY: E } = F, yw = E - 24, TRK = E - 2.2, BASE = E - 9, DECK = yw + 6;
    const R = rng(77), V3 = (x, y, z) => new T.Vector3(x, y, z), col = (r, g, b) => new T.Color(r, g, b), o0 = { cast: false, recv: false };
    e.setWater(yw);
    scene.fog = new T.FogExp2(0x241c36, .0023);
    e.post.bloom.value = .17; e.post.exposure.value = 1.05; e.post.vig.value = .5; e.post.sat.value = 1.08;
    e.bloomThreshold(.95);
    e.sky({ zen: 0x04050d, hor: 0x2b1f3c, gnd: 0x06060b, glow: 0x6a3a52, glowP: 6, moonDir: V3(0, -1, 0), moonSize: .001, cloud: .7, cloudScale: 1.3, cloudCol: 0x17111f, cloudLit: 0x614763, stars: .008, env: .5 });
    scene.add(new T.HemisphereLight(0x4a3c6c, 0x0c0b12, 1.3));
    const glowL = new T.DirectionalLight(0xb08ac0, .9); glowL.position.set(-.7, .25, -.5); scene.add(glowL);      // the glow of the city across the water
    const front = new T.DirectionalLight(0x7c88b0, .5); front.position.set(-.2, .5, 1); scene.add(front);
    const fogU = { fogColor: { value: scene.fog.color }, fogDensity: { value: scene.fog.density } };
    const haloT = e.glowTex([[0, 'rgba(255,255,255,.6)'], [.2, 'rgba(255,255,255,.26)'], [.5, 'rgba(255,255,255,.07)'], [1, 'rgba(255,255,255,0)']]);
    const halo = (x, y, z, s, c, op, parent) => mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: haloT, color: c, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, fog: false }), { p: [x, y, z], s, parent, ...o0, order: 25 });
    // a box laid along a line on the ground plan
    const span = (x0, z0, x1, z1, wd, y0, y1, mat, o = {}) => mesh(new T.BoxGeometry(Math.hypot(x1 - x0, z1 - z0), y1 - y0, wd), mat, { p: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], r: [0, -Math.atan2(z1 - z0, x1 - x0), 0], ...o0, ...o });

    // ---------- the river, and the far bank that turns to face us ----------
    e.mirror({ x: -150, z: -250, w: 900, d: 640, deep: 0x02030a, strength: 1, f0: .06, rough: .45, distort: .02, streak: 5, nScale: .012, flow: [.004, .0025], blur: 1.1 });
    const P1 = [.5, -330], P2 = [-160, -480], LB = Math.hypot(P2[0] - P1[0], P2[1] - P1[1]), dB = [(P2[0] - P1[0]) / LB, (P2[1] - P1[1]) / LB], nB = [dB[1], -dB[0]];      // nB points out over the water
    const onB = (t, d) => [P1[0] + dB[0] * LB * t - nB[0] * d, P1[1] + dB[1] * LB * t - nB[1] * d];
    const stone = std({ ...e.blocks({ cols: 4, rows: 6, base: [70, 68, 74], vary: 12, gap: 3, seed: 5, depth: 3, rep: [60, 3] }), roughness: .95 }), dark = new T.MeshBasicMaterial({ color: 0x08080d });
    mesh(new T.PlaneGeometry(350, BASE - yw + 2).rotateY(-Math.PI / 2), stone, { p: [.5, (BASE + yw) / 2 - 1, -163], ...o0 });                                        // the cliff under the terrace
    mesh(new T.PlaneGeometry(200, 350).rotateX(-Math.PI / 2), std({ color: 0x15151b, roughness: .85 }), { p: [100.5, BASE, -163], ...o0 });
    [[0, 12], [26, 20], [56, 28], [100, 38]].forEach(([d, top], i, a) => { const d1 = a[i + 1] ? a[i + 1][0] : 320, p = onB(-.3, (d + d1) / 2), q = onB(1.6, (d + d1) / 2); span(p[0], p[1], q[0], q[1], d1 - d, yw - 1, yw + top, i ? dark : stone); });

    // ---------- the city: flat walls of lit windows, merged by facade style ----------
    const cityMat = (map, o = {}) => new T.ShaderMaterial({ uniforms: { map: { value: map }, tint: { value: V3(1, 1, 1) }, glass: { value: V3(.016, .016, .034) }, street: { value: V3(.16, .1, .09) }, y0: { value: yw + 12 }, K: { value: 12 }, ...fogU }, vertexShader: CITY_V, fragmentShader: CITY_F, ...o });
    const tex = [0, 1, 2, 3].map(s => facade(e, s, 31 + s * 7)), sides = [[], [], [], []], glow = [], tops = [], snap = (v, s) => Math.max(s, Math.round(v / s) * s);
    const walls = (wd, dp, hh) => {
      const pos = [], nor = [], uv = [], hw = wd / 2, hd = dp / 2, ov = (R() * 16 | 0) / 16, v1 = ov + hh / TV; let u = (R() * 16 | 0) / 16;
      for (const [x0, z0, x1, z1, nx, nz] of [[-hw, hd, hw, hd, 0, 1], [hw, hd, hw, -hd, 1, 0], [hw, -hd, -hw, -hd, 0, -1], [-hw, -hd, -hw, hd, -1, 0]]) {
        const L = Math.hypot(x1 - x0, z1 - z0) / TU; pos.push(x0, 0, z0, x1, 0, z1, x1, hh, z1, x0, 0, z0, x1, hh, z1, x0, hh, z0); for (let k = 0; k < 6; k++) nor.push(nx, 0, nz); uv.push(u, ov, u + L, ov, u + L, v1, u, ov, u + L, v1, u, v1); u += L;
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return g;
    };
    const lit = (x, z, wd, dp, y0, hh, c, rot = 0) => glow.push([new T.BoxGeometry(1, 1, 1), M(x, y0 + hh / 2, z, 0, rot, 0, wd, hh, dp), c]);
    const WHITE = [[1.5, 1.25, .85], [.85, 1.05, 1.5], [1.25, 1.25, 1.3], [1.45, 1.2, .8], [.95, 1.1, 1.4]], ACC = [[.5, 1.2, 2.6], [2.6, 2, 1], [2.6, .5, 1.9], [.4, 2.2, 2.2], [2.6, .7, .5], [.6, 2.4, 1], [2.4, .4, .6]], pick = a => a[R() * a.length | 0];
    const tower = (x, z, wd, dp, y0, hh, rot) => {
      wd = snap(wd, BAY); dp = snap(dp, BAY); hh = snap(hh, FLOOR); const st = R() * 4 | 0, c0 = pick(WHITE), k = .7 + R() * .8, c = col(c0[0] * k, c0[1] * k, c0[2] * k), a = pick(ACC);
      sides[st].push([walls(wd, dp, hh), M(x, y0, z, 0, rot, 0), c]); lit(x, z, wd, dp, y0 + hh, .05, 0x040408, rot);
      if (hh > 22 && R() < .65) lit(x, z, wd * 1.03, dp * 1.03, y0 + hh - .7, .6, col(...a), rot);                                                   // a lit crown
      if (hh > 30 && R() < .4) for (const sx of [-1, 1]) glow.push([new T.BoxGeometry(.3, hh, .3), M(x, y0 + hh / 2, z, 0, rot, 0).multiply(M(sx * wd / 2, 0, dp / 2)), col(a[0] * .7, a[1] * .7, a[2] * .7)]);
      if (hh > 12 && R() < .3) glow.push([new T.BoxGeometry(1, 1, 1), M(x, y0, z, 0, rot, 0).multiply(M((R() - .5) * wd * .3, hh - 1.8 - R() * 2, dp / 2 + .15, 0, 0, 0, wd * (.3 + R() * .4), 1.1, .1)), col(...pick(ACC))]);   // a sign
      if (hh > 36) { const sh = 3 + R() * 8; lit(x, z, .3, .3, y0 + hh, sh, col(.5, .5, .6)); tops.push([x, y0 + hh + sh + .4, z]); }
    };
    for (let i = 0; i < 250; i++) {                                                                                 // downtown, terraced up the hill behind the facing bank
      const t = -.25 + R() * 1.75, d = 4 + Math.pow(R(), 1.3) * 190, [x, z] = onB(t, d), core = Math.exp(-Math.pow((t - .42) / .3, 2)) * Math.exp(-Math.pow((d - 70) / 60, 2));
      if (t > .1 && t < .48 && d < 24) continue;
      tower(x, z, 6 + R() * 7, 6 + R() * 6, yw + (d < 26 ? 12 : d < 56 ? 20 : d < 100 ? 28 : 38), d < 20 ? 4 + R() * 9 : 8 + Math.pow(R(), 2) * 46 + core * (20 + R() * 40), Math.atan2(nB[0], nB[1]) + (R() - .5) * .5);
    }
    for (let i = 0; i < 46; i++) { const z = -48 - R() * 285, x = 4.5 + Math.pow(R(), 1.5) * 90; tower(x, z, 6 + R() * 5, 6 + R() * 8, BASE, x < 12 ? 6 + R() * 22 : 10 + R() * R() * 50, (R() - .5) * .3); }       // along our own bank
    for (let i = 0; i < 44; i++) { const z = -90 - R() * 300, x = -84 - Math.pow(R(), 1.4) * 120; tower(x, z, 6 + R() * 7, 6 + R() * 6, yw + 5, 8 + Math.pow(R(), 2) * 55, (R() - .5) * .4); }             // across the river
    span(-80, -60, -80, -420, 3, yw - 1, yw + 5, stone);
    tex.forEach((t, s) => mesh(e.merge(sides[s]), cityMat(t), o0));

    // ---------- Hongyadong: tiers of golden galleries stepping up the cliff, each under a dark eave edged with light ----------
    {
      const [gx, gz] = onB(.13, 0), g = new T.Group(); g.position.set(gx, 0, gz); g.rotation.y = Math.atan2(nB[0], nB[1]); scene.add(g);
      const lat = e.canvasTex(512, 128, (x, cw, ch) => {
        const rr = rng(4); x.fillStyle = '#1c0d04'; x.fillRect(0, 0, cw, ch);
        for (let i = 0; i < 16; i++) { const b = .55 + rr() * .45, gr = x.createLinearGradient(0, 14, 0, ch - 22); gr.addColorStop(0, `rgb(${255 * b | 0},${150 * b | 0},${40 * b | 0})`); gr.addColorStop(1, `rgb(${255 * b | 0},${205 * b | 0},${105 * b | 0})`); x.fillStyle = gr; x.fillRect(i * 32 + 3, 14, 26, ch - 36); x.fillStyle = 'rgba(40,16,4,.75)'; for (let k = 1; k < 4; k++) x.fillRect(i * 32 + 3 + k * 6.5 - .7, 14, 1.4, ch - 36); x.fillRect(i * 32 + 3, 44, 26, 2); }
        x.fillStyle = '#ffb050'; x.fillRect(0, ch - 18, cw, 3); x.fillStyle = '#6a3410'; x.fillRect(0, ch - 15, cw, 9);
      }, { rep: [1, 1] });
      const gold = [], plain = [], rr = rng(12), GL = col(2.6, 1.6, .55), DK = 0x0b090a, TH = 3, len = 78;
      let x0 = 0, x1 = -len;
      for (let i = 0; i < 10; i++) {
        const y = DECK + .4 + i * TH, zf = -i * 1.7, L = x0 - x1, xc = (x0 + x1) / 2, pg = new T.PlaneGeometry(L, TH - 1), uv = pg.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * L / 12);
        gold.push([pg, M(xc, y + (TH - 1) / 2, zf), col(1.5, 1.2, .85)]);
        plain.push([new T.BoxGeometry(L + 1.4, .7, 2.8), M(xc, y + TH - .62, zf - .2), DK], [new T.BoxGeometry(L + 1, .09, .09), M(xc, y + TH - .25, zf + 1), GL], [new T.BoxGeometry(L, TH, 3), M(xc, y + TH / 2 - .5, zf - 1.6), DK]);
        for (const xe of [x0, x1]) plain.push([new T.BoxGeometry(.09, .09, 2.4), M(xe + (xe === x0 ? .5 : -.5), y + TH - .25, zf - .2), GL]);
        if (i > 1) { x0 -= rr() * (i > 5 ? 11 : 6); x1 += rr() * (i > 5 ? 12 : 6); }
        if (i === 9 || (i > 4 && rr() < .7)) {                                                                       // a pavilion roof riding on this tier
          const px = (i === 9 ? xc : rr() < .5 ? x0 - 3 : x1 + 3), rg = e.roof({ n: 4, r0: 5.6, r1: .1, h: 3.6, p: 1.8, up: 1.2, seg: 6, cols: 3, rot: Math.PI / 4 }), m = M(px, y + TH + 1.9, zf - 2.4);
          gold.push([new T.PlaneGeometry(4.4, 1.9), M(px, y + TH + .95, zf - .2), col(2.1, 1.75, 1.3)]); plain.push([rg, m, DK], [e.hips(rg, 4, .09, 6), m, GL], [new T.BoxGeometry(6.4, .09, .09), M(px, y + TH + 1.92, zf + .8), GL]);
        }
      }
      for (let x = -1; x > -len; x -= 2.6) plain.push([new T.BoxGeometry(.3, DECK - yw + 1, .3), M(x, (DECK + yw) / 2, .6), 0x100c0a]);
      mesh(e.merge(gold), new T.MeshBasicMaterial({ map: lat, vertexColors: true }), { parent: g, ...o0 });
      mesh(e.merge(plain), new T.MeshBasicMaterial({ vertexColors: true }), { parent: g, ...o0 });
      halo(-len / 2, DECK + 14, 3, [110, 46, 1], 0xff9a3a, .22, g);
    }

    // ---------- the riverside expressway on stilts, and its traffic ----------
    const LA = 345, right = [-nB[0], -nB[1]], RX = -2.55, road = (s, l, out) => { if (s < LA) { out[0] = RX + l; out[1] = 12 - s; } else { const q = s - LA; out[0] = RX + dB[0] * q + right[0] * l; out[1] = -333 + dB[1] * q + right[1] * l; } return out; }, LR = LA + 225;
    {
      const rt = e.canvasTex(256, 256, (x, cw, ch) => { x.fillStyle = '#23232c'; x.fillRect(0, 0, cw, ch); const g = x.createLinearGradient(0, 0, cw, 0); g.addColorStop(0, 'rgba(255,170,90,.3)'); g.addColorStop(.25, 'rgba(255,170,90,.05)'); g.addColorStop(.75, 'rgba(255,170,90,.05)'); g.addColorStop(1, 'rgba(255,170,90,.3)'); x.fillStyle = g; x.fillRect(0, 0, cw, ch); x.fillStyle = '#8c8c88'; x.fillRect(0, 0, 10, ch); x.fillRect(cw - 10, 0, 10, ch); x.fillStyle = '#8a7a4a'; x.fillRect(124, 0, 8, ch); x.fillStyle = '#5a5a5c'; for (const lx of [64, 186]) x.fillRect(lx, 0, 5, ch); }, { rep: [1, 1] });
      const deck = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), t = rt.clone(); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1, L / 7); t.rotation = Math.PI / 2; t.needsUpdate = true; span(x0, z0, x1, z1, 3.9, DECK - .4, DECK, [dark, dark, new T.MeshBasicMaterial({ map: t, color: 0xb0b0b0 }), dark, dark, dark]); };
      const a = road(0, 0, []), b = road(LA, 0, []), c = road(LR, 0, []); deck(a[0], a[1], b[0], b[1]); deck(b[0], b[1], c[0], c[1]);
      const piers = [], p = []; for (let s = 4; s < LR; s += 9) for (const l of [-1.3, 1.3]) { road(s, l, p); piers.push(M(p[0], (DECK + yw) / 2 - .7, p[1], 0, 0, 0, .5, DECK - yw + 1, .5)); }
      e.inst(new T.BoxGeometry(1, 1, 1), std({ color: 0x4a4a52, roughness: .9 }), piers, null, o0);
    }
    const nLamp = Math.floor(LR / 7) * 2 + 80, lamps = e.points(nLamp, { order: 30 }); let nl = 0;
    const lamp = (x, y, z, c, s) => { lamps.pos.set([x, y, z], nl * 3); lamps.col.set(c, nl * 3); lamps.size[nl++] = s; };
    { const p = []; for (let s = 3; s < LR - 4; s += 7) for (const l of [-2.05, 2.05]) { road(s, l, p); lamp(p[0], DECK + 1.7, p[1], [1.5, .9, .4], .5); } for (let z = -44; z > -330; z -= 6) lamp(.62, BASE + 1.3, z, [1.3, 1.05, .7], .4); }
    const cars = e.points(96, { order: 31 }), carS = []; for (let i = 0; i < 96; i++) { const away = i % 2; carS.push({ s: R() * LR, v: (away ? 1 : -1) * (3.2 + R() * 2.2), l: (away ? 1 : -1) * (R() < .5 ? .5 : 1.4), c: away ? [1.7, .16, .1] : [1.5, 1.4, 1.2] }); }

    // ---------- the cable-stayed bridge ----------
    const BZ = -172, BY = E - 10, bcars = e.points(22, { order: 31 }), bcarS = [];
    {
      const g = new T.Group(); g.position.set(0, 0, BZ); scene.add(g); const o = { parent: g, ...o0 }, TX = -31, cm = std({ color: 0x3a3a44, roughness: .8 });
      mesh(new T.BoxGeometry(100, .7, 5.4), cm, { p: [-44, BY - .35, 0], ...o });
      for (const z of [-2.75, 2.75]) mesh(new T.BoxGeometry(100, .1, .1), new T.MeshBasicMaterial({ color: col(1.5, 1.7, 2.3) }), { p: [-44, BY + .35, z], ...o });
      const tm = new T.MeshBasicMaterial({ vertexColors: true }), parts = [], rod = (a, b, r0, r1, c) => { const d = b.clone().sub(a), q = new T.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()); parts.push([new T.CylinderGeometry(r1, r0, d.length(), 10), new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), q, V3(1, 1, 1)), c]); };
      for (const s of [-1, 1]) { rod(V3(TX, yw - 1, s * 3.6), V3(TX, BY + 4, s * 3.2), 1.1, .9, col(.34, .22, .11)); rod(V3(TX, BY + 4, s * 3.2), V3(TX, BY + 20, s * .5), .9, .7, col(.8, .52, .24)); }
      rod(V3(TX, BY + 19.5, 0), V3(TX, BY + 40, 0), .95, .5, col(1.05, .72, .34)); parts.push([new T.BoxGeometry(1.2, 1.2, 8), M(TX, BY - 1.2, 0), col(.6, .4, .18)]);
      for (const x of [-72, 4]) parts.push([new T.BoxGeometry(1.4, BY - yw, 4), M(x, (BY + yw) / 2 - .6, 0), col(.05, .045, .055)]);
      mesh(e.merge(parts), tm, o);
      const lp = []; for (const sd of [-1, 1]) for (const z of [-2.5, 2.5]) for (let i = 0; i < 13; i++) lp.push(TX, BY + 21 + i * 1.45, z * .15, TX + sd * (5 + i * 3.1), BY + .3, z);
      const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); g.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: col(1.25, .9, .5) })));
      halo(TX, BY + 26, 1, [16, 44, 1], 0xff9a40, .25, g); tops.push([TX, BY + 40.8, BZ]);
      for (let i = 0; i < 22; i++) bcarS.push({ x: -94 + R() * 100, v: (i % 2 ? 1 : -1) * (3 + R() * 2), z: (i % 2 ? -1 : 1) * (.7 + R() * 1.2), c: i % 2 ? [1.5, 1.4, 1.2] : [1.6, .2, .12] });
    }

    // ---------- the tower block the monorail runs through ----------
    const BX0 = .6, BX1 = 7.8, BZ0 = -14, BZ1 = -38, BH = 22 * .75, PX0 = .72, PX1 = 2.44, PY0 = TRK - .5, PY1 = TRK + 1.8;
    {
      const ca = e.paint(1024, 1024, () => {}), cl = e.paint(1024, 1024, () => {}), xa = ca.getContext('2d'), xl = cl.getContext('2d'), rr = rng(19);
      xa.fillStyle = '#8f8878'; xa.fillRect(0, 0, 1024, 1024); xl.fillStyle = '#000'; xl.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 60; i++) { const sx = rr() * 1024, sl = 60 + rr() * 500, g = xa.createLinearGradient(0, 0, 0, sl); g.addColorStop(0, `rgba(40,36,32,${.1 + rr() * .25})`); g.addColorStop(1, 'rgba(40,36,32,0)'); xa.fillStyle = g; xa.fillRect(sx, rr() * 700, 5 + rr() * 22, sl); }
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
        const x = i * 128, y = j * 128, big = i % 4 === 1 || i % 4 === 2, [wx, wy, ww, wh] = big ? [x + 8, y + 20, 112, 80] : [x + 30, y + 26, 68, 62], v = rr();
        xa.fillStyle = 'rgba(30,28,26,.55)'; xa.fillRect(x, y + 116, 128, 12); xa.fillStyle = 'rgba(255,255,255,.1)'; xa.fillRect(x, y + 112, 128, 4);
        xa.fillStyle = '#5a5a58'; xa.fillRect(wx - 3, wy - 3, ww + 6, wh + 6); xa.fillStyle = '#0c1016'; xa.fillRect(wx, wy, ww, wh);
        if (v > .4) {
          const wm = rr(), b = .45 + rr() * .55; xl.fillStyle = wm < .2 ? `rgb(${120 * b | 0},${170 * b | 0},${255 * b | 0})` : `rgb(${255 * b | 0},${(190 + wm * 40) * b | 0},${(110 + wm * 90) * b | 0})`; xl.fillRect(wx, wy, ww, wh);
          const g = xl.createLinearGradient(0, wy, 0, wy + wh); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.5)'); xl.fillStyle = g; xl.fillRect(wx, wy, ww, wh);
          xl.fillStyle = 'rgba(0,0,0,.55)'; if (rr() < .6) xl.fillRect(wx, wy, ww * (.15 + rr() * .3), wh); if (rr() < .5) xl.fillRect(wx + ww * (.6 + rr() * .2), wy, ww * .4, wh); if (rr() < .3) xl.fillRect(wx + ww * rr() * .7, wy + wh * .45, ww * .16, wh * .55);
        }
        xl.fillStyle = '#000'; xa.fillStyle = '#6a6a66'; for (let k = 1; k < (big ? 4 : 2); k++) { xl.fillRect(wx + k * ww / (big ? 4 : 2) - 1.5, wy, 3, wh); xa.fillRect(wx + k * ww / (big ? 4 : 2) - 1.5, wy, 3, wh); } xl.fillRect(wx, wy + wh * .3, ww, 2.5);
        if (big && rr() < .7) { xa.fillStyle = 'rgba(28,30,34,.85)'; for (let k = 0; k < 12; k++) xa.fillRect(wx + k * ww / 12, wy + wh - 26, 2, 30); xa.fillRect(wx - 4, wy + wh - 28, ww + 8, 3); xl.fillStyle = 'rgba(0,0,0,.5)'; for (let k = 0; k < 12; k++) xl.fillRect(wx + k * ww / 12, wy + wh - 26, 2, 26); }
        if (!big && rr() < .6) { xa.fillStyle = '#b4b2a8'; xa.fillRect(x + 36 + rr() * 30, y + 94, 30, 18); xa.fillStyle = '#55554f'; xa.fillRect(x + 44, y + 98, 12, 10); }
      }
      e.grain(ca, .18, 7, 6);
      const map = e.fromCanvas(ca, { rep: [1, 1] }), em = e.fromCanvas(cl, { rep: [1, 1] }), bm = std({ map, emissive: 0xffffff, emissiveMap: em, emissiveIntensity: 1.5, roughness: .85 });
      const sh = new T.Shape(); sh.moveTo(BX0, BASE); sh.lineTo(BX1, BASE); sh.lineTo(BX1, BASE + BH); sh.lineTo(BX0, BASE + BH); sh.closePath();
      const ho = new T.Path(); ho.moveTo(PX0, PY0); ho.lineTo(PX0, PY1); ho.lineTo(PX1, PY1); ho.lineTo(PX1, PY0); ho.closePath(); sh.holes.push(ho);
      const fg = new T.ShapeGeometry(sh), fu = fg.attributes.uv, fp = fg.attributes.position; for (let i = 0; i < fu.count; i++) fu.setXY(i, (fp.getX(i) - BX0) / 6 + .04, (fp.getY(i) - BASE) / 6);
      mesh(fg, bm, { p: [0, 0, BZ0], ...o0 });
      const sg = new T.PlaneGeometry(BZ0 - BZ1, BH).rotateY(-Math.PI / 2), su = sg.attributes.uv; for (let i = 0; i < su.count; i++) su.setXY(i, su.getX(i) * (BZ0 - BZ1) / 6, su.getY(i) * BH / 6);
      mesh(sg, bm, { p: [BX0, BASE + BH / 2, (BZ0 + BZ1) / 2], ...o0 });
      // its neighbour up the street, seen when the eye moves or the screen is wide
      { const g2 = new T.PlaneGeometry(9, 13.5), u2 = g2.attributes.uv; for (let i = 0; i < u2.count; i++) u2.setXY(i, u2.getX(i) * 1.5 + .25, u2.getY(i) * 2.25 + .5); mesh(g2, bm, { p: [13.6, BASE + 6.75, -19], ...o0 });
        const g3 = new T.PlaneGeometry(20, 13.5).rotateY(-Math.PI / 2), u3 = g3.attributes.uv; for (let i = 0; i < u3.count; i++) u3.setXY(i, u3.getX(i) * 20 / 6, u3.getY(i) * 2.25 + .5); mesh(g3, bm, { p: [9.1, BASE + 6.75, -29], ...o0 }); }
      // the station inside: rows of lamps running into the block
      const it = e.canvasTex(256, 256, (x, cw, ch) => { x.fillStyle = '#23262a'; x.fillRect(0, 0, cw, ch); x.fillStyle = '#eaf6ff'; for (let i = 0; i < 8; i++) { x.fillRect(i * 32 + 4, 20, 22, 7); x.fillRect(i * 32 + 4, 228, 22, 7); } x.fillStyle = '#3c4a44'; x.fillRect(0, 120, cw, 40); x.fillStyle = '#8aa89a'; x.fillRect(0, 150, cw, 5); }, { rep: [6, 1] });
      mesh(new T.BoxGeometry(PX1 - PX0, PY1 - PY0, 24), new T.MeshBasicMaterial({ map: it, side: T.BackSide, color: 0xa0a8a8 }), { p: [(PX0 + PX1) / 2, (PY0 + PY1) / 2, BZ0 - 12.02], ...o0 });
      const conc = std({ color: 0x77777c, roughness: .9 }), parts = [], cx = (PX0 + PX1) / 2;
      for (const [x, y, sx, sy] of [[cx, PY1 + .12, PX1 - PX0 + .5, .24], [cx, PY0 - .1, PX1 - PX0 + .5, .2], [PX0 - .12, (PY0 + PY1) / 2, .24, PY1 - PY0], [PX1 + .12, (PY0 + PY1) / 2, .24, PY1 - PY0]]) parts.push([new T.BoxGeometry(sx, sy, .3), M(x, y, BZ0 + .1), 0xffffff]);
      for (let f = 0; f < 22; f++) { const y = BASE + f * .75; if (f) parts.push([new T.BoxGeometry(4.3, .07, .36), M(BX0 + 5, y - .02, BZ0 + .18), 0xb8b8b8], [new T.BoxGeometry(4.3, .3, .03), M(BX0 + 5, y + .15, BZ0 + .35), 0x60626a]); }
      for (let i = 0; i < 26; i++) { const f = 1 + rr() * 20 | 0, bx = PX1 + .5 + (rr() * 3 | 0) * .75; if (Math.abs(BASE + f * .75 - TRK) > 3 || bx > PX1 + .4) parts.push([new T.BoxGeometry(.24, .17, .13), M(bx, BASE + f * .75 + .1, BZ0 + .07), 0xd0d0cc]); }
      mesh(e.merge(parts), std({ vertexColors: true, roughness: .8 }), o0);
      const band = e.canvasTex(256, 32, (x, cw, ch) => { x.fillStyle = '#0c5a3c'; x.fillRect(0, 0, cw, ch); x.fillStyle = '#d8fff0'; for (let i = 0; i < 9; i++) x.fillRect(14 + i * 27, 9, 16 + (i * 7 % 5) * 2, 14); });
      mesh(new T.BoxGeometry(PX1 - PX0 + .5, .34, .08), new T.MeshBasicMaterial({ map: band, color: col(1.5, 1.8, 1.6) }), { p: [cx, PY1 + .42, BZ0 + .3], ...o0 });
      const sign = e.canvasTex(32, 256, (x, cw, ch) => { x.fillStyle = '#2a0410'; x.fillRect(0, 0, cw, ch); for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? '#ff3a6a' : '#ffd0e0'; x.fillRect(6, 10 + i * 41, 20, 30); } });
      mesh(new T.BoxGeometry(.5, 4.2, .1), new T.MeshBasicMaterial({ map: sign, color: col(2, 1.2, 1.5) }), { p: [BX0 - .32, TRK + 5.4, BZ0 - .3], ...o0 }); halo(BX0 - .32, TRK + 5.4, BZ0 + .1, [3.2, 6.5, 1], 0xff3a70, .3);
      const shop = e.canvasTex(256, 32, (x, cw, ch) => { const r2 = rng(6); x.fillStyle = '#141210'; x.fillRect(0, 0, cw, ch); for (let i = 0; i < 8; i++) { const b = .5 + r2() * .5; x.fillStyle = `rgb(${255 * b | 0},${(160 + r2() * 80) * b | 0},${(60 + r2() * 150) * b | 0})`; x.fillRect(i * 32 + 3, 8, 26, 22); x.fillStyle = ['#c02030', '#2050c0', '#d0a020', '#20a060'][i % 4]; x.fillRect(i * 32 + 2, 1, 28, 6); } }, { rep: [1, 1] });
      mesh(new T.BoxGeometry(BX1 - BX0, .78, .2), new T.MeshBasicMaterial({ map: shop, color: col(.8, .75, .7) }), { p: [(BX0 + BX1) / 2, BASE + .39, BZ0 + .1], ...o0 });
      // the two beams of the viaduct and their piers
      const ct = e.grain(e.paint(128, 128, x => { x.fillStyle = '#8c8c94'; x.fillRect(0, 0, 128, 128); x.fillStyle = 'rgba(30,30,36,.5)'; x.fillRect(0, 0, 3, 128); x.fillStyle = 'rgba(20,20,24,.28)'; x.fillRect(0, 30, 128, 22); x.fillRect(0, 76, 128, 22); x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(0, 60, 128, 8); }), .3, 4, 8), cm = e.fromCanvas(ct, { rep: [1, 1] });
      const vp = [], bg = new T.BoxGeometry(.24, .42, 46), bu = bg.attributes.uv; for (let i = 0; i < bu.count; i++) i < 8 ? bu.setX(i, bu.getX(i) * 23) : i < 16 ? bu.setXY(i, bu.getY(i) * 23, bu.getX(i)) : 0;
      for (const x of [1.1, 2.0]) vp.push([bg, M(x, TRK - .21, BZ0 - 9 + 23), 0xffffff]);
      const gt = e.canvasTex(64, 64, x => { x.strokeStyle = '#8a8c94'; x.lineWidth = 3; for (let i = 0; i <= 64; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.moveTo(0, i); x.lineTo(64, i); x.stroke(); } }, { rep: [2, 150] });
      mesh(new T.PlaneGeometry(.5, 46).rotateX(-Math.PI / 2), std({ map: gt, alphaTest: .4, alphaToCoverage: true, side: T.DoubleSide, roughness: .5, metalness: .5 }), { p: [1.55, TRK - .32, BZ0 - 9 + 23], ...o0 });
      const rails = []; for (const x of [1.3, 1.8]) { for (let z = BZ0 + .4; z < 12; z += 1.1) rails.push(M(x, TRK - .06, z, 0, 0, 0, .025, .52, .025)); for (const y of [.2, -.05]) rails.push(M(x, TRK + y, BZ0 + 12.9, 0, 0, 0, .025, .025, 26)); }
      e.inst(new T.BoxGeometry(1, 1, 1), std({ color: 0x9a9ca6, roughness: .4, metalness: .6 }), rails, null, o0);
      for (let z = BZ0 + 3.4; z < 9; z += 5.3) vp.push([new T.BoxGeometry(1.7, .3, .42), M(1.55, TRK - .57, z), 0xf0f0f0], [new T.BoxGeometry(.42, TRK - .7 - BASE, .42), M(1.55, (TRK - .7 + BASE) / 2, z), 0xe0e0e0]);
      mesh(e.merge(vp), std({ map: cm, vertexColors: true, roughness: .85 }), o0);
      for (const [x, z] of [[3.4, -12.6], [5.6, -12.6], [.8, -11], [3.6, -9.6]]) { lamp(x, BASE + 1.5, z, [1.5, 1.1, .6], .9); halo(x, BASE + .06, z, [2.6, 2.6, 1], 0xff9a50, .16).rotation.x = -Math.PI / 2; }
    }

    // ---------- the trains: four cars astride the beam ----------
    const trains = [];
    {
      const ca = e.paint(512, 256, () => {}), cl = e.paint(512, 256, () => {}), xa = ca.getContext('2d'), xl = cl.getContext('2d'), rr = rng(3);
      xa.fillStyle = '#e4e8ea'; xa.fillRect(0, 0, 512, 256); xl.fillStyle = '#000'; xl.fillRect(0, 0, 512, 256);
      xa.fillStyle = '#1a8c58'; xa.fillRect(0, 70, 512, 9); xa.fillStyle = '#3a3d42'; xa.fillRect(0, 96, 512, 32); xa.fillStyle = '#b8bcc0'; xa.fillRect(0, 0, 512, 6);
      for (let i = 0; i < 9; i++) { const door = i === 2 || i === 6, x = 14 + i * 55, ww = door ? 30 : 46; xa.fillStyle = '#0c1014'; xa.fillRect(x, 20, ww, door ? 68 : 40); xl.fillStyle = '#ffeccc'; xl.fillRect(x + 2, 22, ww - 4, 36); xl.fillStyle = 'rgba(0,0,0,.6)'; for (let k = 0; k < 3; k++) if (rr() < .6) xl.fillRect(x + 4 + rr() * (ww - 14), 34 + rr() * 8, 7, 24); if (door) { xa.fillStyle = '#9aa0a4'; xa.fillRect(x + ww / 2 - 1, 20, 2, 68); } }
      xa.fillStyle = '#e4e8ea'; xa.fillRect(0, 128, 128, 128); xa.fillStyle = '#0a0e12'; xa.fillRect(10, 142, 108, 58); xa.fillStyle = '#1a8c58'; xa.fillRect(0, 204, 128, 8); xa.fillStyle = '#3a3d42'; xa.fillRect(0, 226, 128, 30);
      xl.fillStyle = '#ffb040'; xl.fillRect(38, 132, 52, 8); xl.fillStyle = '#ffffff'; for (const x of [16, 96]) { xl.beginPath(); xl.arc(x + 8, 216, 7, 0, TAU); xl.fill(); } xl.fillStyle = '#1c2a30'; xl.fillRect(12, 144, 104, 54);
      xa.fillStyle = '#a8acb0'; xa.fillRect(140, 136, 100, 110);
      const map = e.fromCanvas(ca), em = e.fromCanvas(cl), UV = [[0, .5, 1, .5], [1, .5, -1, .5], [.3, .08, .15, .36], [.3, .08, .15, .36], [0, 0, .25, .5], [0, 0, .25, .5]], parts = [], roofG = new T.BoxGeometry(.5, .1, 1.3);
      for (let i = 0; i < roofG.attributes.uv.count; i++) roofG.attributes.uv.setXY(i, .37, .25);
      for (let c = 0; c < 4; c++) {
        const g = new T.BoxGeometry(.76, .98, 3.56), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const m = UV[i >> 2]; uv.setXY(i, m[0] + uv.getX(i) * m[2], m[1] + uv.getY(i) * m[3]); }
        parts.push([g, M(0, .37, -1.83 - c * 3.7)], [roofG, M(0, .9, -1.2 - c * 3.7)], [roofG, M(0, .9, -2.6 - c * 3.7)], [roofG, M(0, -.2, -1.83 - c * 3.7, 0, 0, 0, 1.2, 2.4, 2.5), 0x50545a]);
      }
      const tg = e.merge(parts);
      const tm = std({ map, vertexColors: true, emissive: 0xffffff, emissiveMap: em, emissiveIntensity: 2.2, roughness: .45, metalness: .1 });
      for (const [x, dir, ph] of [[1.1, 1, 6], [2.0, -1, 17]]) { const g = new T.Group(); g.position.set(x, TRK, 0); g.rotation.y = dir > 0 ? 0 : Math.PI; scene.add(g); mesh(tg, tm, { parent: g, ...o0 }); for (const sx of [-.24, .24]) halo(sx, .08, .06, 1.5, 0xfff0d8, .7, g); trains.push({ g, dir, ph }); }
    }

    // ---------- boats ----------
    const boats = [];
    for (const [x, z, v, c] of [[-24, -118, -.9, [2.2, 1.5, .5]], [-46, -190, .7, [.5, 1.6, 2.2]], [-30, -270, -.6, [2.2, .6, 1.6]], [-62, -90, .5, [2, 1.6, .9]]]) {
      const g = new T.Group(); g.position.set(x, yw, z); scene.add(g); const k = col(...c), w2 = col(.5, .42, .28); g.scale.setScalar(.8);
      mesh(e.merge([[new T.BoxGeometry(2.2, .9, 11), M(0, .35, 0), 0x08090c], [new T.BoxGeometry(2, .5, 8.4), M(0, 1.05, -.2), w2], [new T.BoxGeometry(1.8, .5, 6), M(0, 1.7, -.6), w2], [new T.BoxGeometry(2.3, .08, 11.2), M(0, .82, 0), k], [new T.BoxGeometry(2.1, .08, 8.6), M(0, 1.38, -.2), k], [new T.BoxGeometry(1.9, .08, 6.2), M(0, 2, -.6), k], [new T.BoxGeometry(.5, .5, 1), M(0, 2.3, -1.5), 0x101014]]), new T.MeshBasicMaterial({ vertexColors: true }), { parent: g, ...o0 });
      g.rotation.y = v > 0 ? Math.PI : 0; boats.push({ g, v, z });
    }

    // ---------- fog banks over the water ----------
    const mists = [];
    { const mt = e.glowTex([[0, 'rgba(150,125,175,1)'], [.5, 'rgba(150,125,175,.4)'], [1, 'rgba(150,125,175,0)']]); for (const [x, y, z, sx, sy, op, sp] of [[-60, 6, -115, 300, 22, .1, .3], [-110, 10, -235, 420, 34, .13, -.2], [-70, 22, -322, 520, 50, .1, .15], [-120, 54, -560, 900, 150, .34, .1], [40, 30, -420, 500, 70, .2, -.1]]) mists.push({ m: mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: mt, transparent: true, opacity: op, depthWrite: false, fog: false }), { p: [x, yw + y, z], s: [sx, sy, 1], ...o0, order: 8 }), x, sp }); }

    // ---------- in front of the glass: slack wires and the leaves of a banyan ----------
    const fgG = new T.Group(); scene.add(fgG);
    {
      const wire = std({ color: 0x0a0a0e, roughness: .6 }), cab = (a, b, sag) => { const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(a.clone().lerp(b, t).add(V3(0, -4 * sag * t * (1 - t), 0))); } mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, .013, 5), wire, { parent: fgG, ...o0 }); };
      const k = (D - 2.2) / D, top = (h / 2 - E) * k;
      for (let i = 0; i < 3; i++) cab(V3(w / 2 * k + .6, E + top * (.62 + i * .1), 2.2 - i * .1), V3(-9 - i * .4, E + 4.6 + i * .35, -12), .9 + i * .12);
      cab(V3(-w / 2 * k - .5, E + top * .34, 2.6), V3(BX0 - .2, TRK + 8.4, BZ0 + .2), .8); cab(V3(-w / 2 * k - .5, E + top * .42, 2.5), V3(BX0 - .2, TRK + 8.8, BZ0 + .2), .65);
      const lt = e.canvasTex(512, 512, x => { const rr = rng(8); for (let i = 0; i < 9; i++) { const cx0 = 256 + (rr() - .5) * 230, cy0 = 256 + (rr() - .5) * 230; x.strokeStyle = '#1c1a14'; x.lineWidth = 5; x.beginPath(); x.moveTo(256, 256); x.lineTo(cx0, cy0); x.stroke(); for (let k2 = 0; k2 < 16; k2++) { const a = rr() * TAU, d = rr() * 110, c = 60 + rr() * 90; x.save(); x.translate(cx0 + Math.cos(a) * d, cy0 + Math.sin(a) * d); x.rotate(rr() * TAU); x.fillStyle = `rgb(${c * .45 | 0},${c | 0},${c * .5 | 0})`; x.beginPath(); x.ellipse(0, 0, 34 + rr() * 16, 14 + rr() * 6, 0, 0, TAU); x.fill(); x.strokeStyle = 'rgba(170,210,150,.5)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-36, 0); x.lineTo(36, 0); x.stroke(); x.restore(); } } });
      const cards = [], rl = rng(15); for (let i = 0; i < 16; i++) { const z = .7 + rl() * 2.6, f = (D - z) / D, u = rl(); cards.push(M((-w / 2 + .05 + u * 1.15 * (1 - rl() * .5)) * f, E + ((h / 2 - E) - .1 - (1 - u) * rl() * 1.2) * f, z, (rl() - .5) * .8, (rl() - .5) * .9, rl() * TAU, (.8 + rl() * .6) * f)); }
      e.inst(new T.PlaneGeometry(1, 1), std({ map: lt, alphaTest: .5, alphaToCoverage: true, side: T.DoubleSide, roughness: .6 }), cards, null, { parent: fgG, ...o0 });
      const kb = (D - 1.8) / D; mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V3((-w / 2 - .4) * kb, E + (h / 2 - E + .5) * kb, 1.8), V3((-w / 2 + .3) * kb, E + (h / 2 - E - .25) * kb, 1.8), V3((-w / 2 + 1.1) * kb, E + (h / 2 - E - .1) * kb, 1.9)]), 16, .05, 6), std({ color: 0x1a1612, roughness: .9 }), { parent: fgG, ...o0 });
    }

    mesh(e.merge(glow), new T.MeshBasicMaterial({ vertexColors: true }), o0);
    const beac = e.points(tops.length, { order: 32 }); tops.forEach((p, i) => { beac.pos.set(p, i * 3); beac.size[i] = 2.4; });
    lamps.flush();

    const p2 = [];
    return {
      update(t, dt, inp) {
        carS.forEach((c, i) => { c.s = ((c.s + c.v * dt) % LR + LR) % LR; road(c.s, c.l, p2); cars.pos[i * 3] = p2[0]; cars.pos[i * 3 + 1] = DECK + .35; cars.pos[i * 3 + 2] = p2[1]; cars.col.set(c.c, i * 3); cars.size[i] = .62; }); cars.flush();
        bcarS.forEach((c, i) => { c.x += c.v * dt; if (c.x > 6) c.x = -94; else if (c.x < -94) c.x = 6; bcars.pos[i * 3] = c.x; bcars.pos[i * 3 + 1] = BY + .3; bcars.pos[i * 3 + 2] = BZ + c.z; bcars.col.set(c.c, i * 3); bcars.size[i] = .6; }); bcars.flush();
        for (const tr of trains) { const s = (t + tr.ph) % 26; tr.g.position.z = tr.dir > 0 ? -26 + s * 3.3 : 30 - s * 3.3; tr.g.visible = s < 20; }
        for (const b of boats) { b.g.position.z = b.z + ((t * b.v) % 120); b.g.position.y = yw + .03 * Math.sin(t * .8 + b.z); }
        for (const m of mists) m.m.position.x = m.x + Math.sin(t * .02 * m.sp * 10 + m.x) * 12;
        tops.forEach((p, i) => { const b = .25 + .75 * Math.pow(.5 + .5 * Math.sin(t * 2.2 + i * 1.7), 6); beac.col[i * 3] = 2.4 * b; beac.col[i * 3 + 1] = .2 * b; beac.col[i * 3 + 2] = .15 * b; }); beac.flush();
        fgG.rotation.z = .004 * Math.sin(t * .5) + inp.ix * .008; fgG.position.x = inp.ix * .02;
      },
    };
  },
};
