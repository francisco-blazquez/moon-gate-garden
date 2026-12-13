// Pudong at night from across the Huangpu: the skyline is a scale model (1 unit = 50 m) standing on real
// reflecting water, so the towers slide against each other as the eye moves; a riverside railing and lamp
// stand in front of the glass.
import { TAU, rng } from '../engine.js';

// lit windows: 16 floors of 16 bays per tile. style 0 is offices lit at random, 1 is continuous floor bands, 2 is vertical light fins.
function winTex(e, style, seed) {
  return e.canvasTex(256, 256, x => {
    const rr = rng(seed); x.fillStyle = '#0a0e17'; x.fillRect(0, 0, 256, 256);
    for (let j = 0; j < 16; j++) {
      const floor = rr(), warm = rr();
      if (style === 2) continue;
      for (let i = 0; i < 16; i++) {
        const v = rr(); if (style === 0 ? (floor < .12 || v < .5) : floor < .22) continue;
        const b = (style === 0 ? 30 + v * 190 : 90 + floor * 150 + v * 15) | 0, t = style === 0 ? warm * .25 + rr() * .1 : .05;
        x.fillStyle = `rgb(${b},${b * (1 - t * .3) | 0},${b * (1 - t) | 0})`;
        if (style === 0) x.fillRect(i * 16 + 3, j * 16 + 4, 11, 9); else x.fillRect(i * 16, j * 16 + 5, 16, 6);
      }
    }
    if (style === 2) for (let i = 0; i < 16; i++) { const b = 110 + rr() * 145 | 0; x.fillStyle = `rgb(${b},${b},${b})`; x.fillRect(i * 16 + 6, 0, 3, 256); for (let j = 0; j < 16; j++) if (rr() < .3) { x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(i * 16, j * 16 + 4, 16, 7); } }
  }, { rep: [1, 1] });
}

export default {
  id: 'pudong', name: 'Pudong skyline',
  alt: 'The Pudong skyline at night across the Huangpu River: the Oriental Pearl Tower, Jin Mao, the World Financial Center and Shanghai Tower, their lights streaking in the water behind a riverside railing and lamp',
  frame(a) { const h = Math.max(2.9 / a, 4.6), w = h * a; return { w, h, D: 1.3 * Math.max(w, h), unit: 1, eyeY: -.17 * h }; },

  build(e) {
    const { THREE: T, scene, F, mesh, std, M } = e, { w, h, D, eyeY } = F;
    const Hy = .24 * h, yw = eyeY - Hy, B = .37 * h - eyeY, K = D * (B + Hy) / (12.64 * D - 20.5 * B);      // model scale that stands the tallest tower just inside the frame
    const V3 = (x, y, z) => new T.Vector3(x, y, z), col = (r, g, b) => new T.Color(r, g, b), R = rng(88);
    const rep = (t, u, v) => { const c = t.clone(); c.wrapS = c.wrapT = T.RepeatWrapping; c.repeat.set(u, v); c.needsUpdate = true; return c; };
    e.setWater(yw);
    scene.fog = new T.FogExp2(0x1a1426, .012);
    e.post.bloom.value = .2; e.post.exposure.value = 1.05; e.post.vig.value = .5; e.post.sat.value = 1.08;
    e.bloomThreshold(.9);
    e.sky({ zen: 0x04050c, hor: 0x241a38, gnd: 0x05060a, glow: 0x4a2c40, glowP: 9, moonDir: V3(0, -1, 0), moonSize: .001, cloud: .55, cloudScale: 1.3, cloudCol: 0x15101f, cloudLit: 0x4a3856, stars: .012, env: .5 });
    scene.add(new T.HemisphereLight(0x3a3260, 0x0a0a10, 1.2));
    const rim = new T.DirectionalLight(0x8a7ac8, .8); rim.position.set(.3, .5, -1); scene.add(rim);        // the glow of the city on the back of the railing

    // ---------- the river ----------
    const zf = 5, zb = -44 * K;
    e.mirror({ z: (zf + zb) / 2, w: 90 * K + 40, d: zf - zb, deep: 0x03050a, strength: 1, f0: .05, rough: .55, distort: .045, streak: 7, nScale: 1.1, flow: [.02, .012] });

    // ---------- the city ----------
    const C = new T.Group(); C.position.set(0, yw, 0); C.scale.setScalar(K); scene.add(C);
    const tex = [0, 1, 2].map(s => winTex(e, s, 11 + s * 7)), sides = [[], [], []], glow = [], tops = [];
    const prism = (list, x, z, wd, dp, y0, hh, c, ru = 1, rv = 1, rot = 0) => {
      const g = new T.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2, 1, 4, 1, true).rotateY(Math.PI / 4), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ru, uv.getY(i) * rv);
      list.push([g, M(x, y0 + hh / 2, z, 0, rot, 0, wd, hh, dp), c]);
    };
    const tower = (x, z, wd, dp, hh, st, c, rot = 0) => { prism(sides[st], x, z, wd, dp, 0, hh, c, Math.max(1, Math.round((wd + dp) * 2 / .9)), Math.max(1, Math.round(hh / .8)), rot); glow.push([new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), M(x, hh, z, 0, rot, 0, wd, 1, dp), 0x020203]); };
    const lit = (x, z, wd, dp, y0, hh, c, rot = 0) => prism(glow, x, z, wd, dp, y0, hh, c, 1, 1, rot);
    const PAL = [[1.5, 1.2, .8], [.8, 1.05, 1.55], [1.25, 1.25, 1.3], [1.45, 1.15, .7], [.9, 1.1, 1.4], [1.3, .7, 1.4], [.55, 1.25, 1.4], [1.6, 1.25, .55]];
    const keep = [[-2.5, -15.2, 1.5], [1, -19, 1], [2.2, -22.5, 1], [3.5, -20.5, 1.3]];
    for (let i = 0; i < 150; i++) {
      const x = (R() * 2 - 1) * 18, z = -14 - R() * R() * 17, prox = Math.exp(-Math.pow((x - 1.5) / 8, 2)), rot = (R() - .5) * .5;
      let hh = .5 + Math.pow(R(), 2.2) * 5.6 * (.3 + .7 * prox) + (-z - 14) * .09;
      const wd = .42 + R() * .5, dp = .4 + R() * .4, c = PAL[R() * PAL.length | 0], k = .55 + R() * .75, st = R() * 3 | 0, crown = R(), cc = PAL[R() * PAL.length | 0];
      if (keep.some(o => Math.abs(x - o[0]) < o[2] && z > o[1] - 1)) hh = Math.min(hh, .5 + R() * .9);        // nothing tall in front of the landmarks
      tower(x, z, wd, dp, hh, st, col(c[0] * k, c[1] * k, c[2] * k), rot);
      if (hh > 2.2 && crown < .5) lit(x, z, wd * 1.03, dp * 1.03, hh - .07, .07, col(cc[0] * 2.4, cc[1] * 2.4, cc[2] * 2.4), rot);
      if (hh > 3) tops.push([x, hh + .06, z]);
    }
    // Jin Mao: tiers that shorten as they climb, each with a lit lip, under a stepped crown and spire
    {
      const jx = 1, jz = -19, seg = [16, 14, 12, 10, 8, 7, 6, 5, 4, 3, 2, 2], tot = seg.reduce((a, b) => a + b); let y = 0;
      seg.forEach((s, i) => { const hh = s / tot * 7.35, wd = 1.06 - i * .042; prism(sides[2], jx, jz, wd, wd, y, hh, col(1.75, 1.3, .62), Math.round(wd * 4 / 1.1), Math.max(1, Math.round(hh / 1.1)), .25); y += hh; lit(jx, jz, wd + .07, wd + .07, y - .05, .05, col(2.6, 2, 1), .25); });
      for (let k = 0; k < 4; k++) lit(jx, jz, .5 - k * .11, .5 - k * .11, y + k * .13, .13, col(2.3, 1.8, .95), .25);
      lit(jx, jz, .035, .035, y + .52, .62, col(2.4, 2.2, 1.8)); tops.push([jx, y + 1.18, jz]);
    }
    for (let s = 0; s < 3; s++) mesh(e.merge(sides[s]), new T.MeshBasicMaterial({ map: tex[s], vertexColors: true }), { parent: C, cast: false, recv: false });

    // Oriental Pearl: two great spheres and a small one on three columns, braced by three slanted struts
    const pearlM = new T.MeshBasicMaterial({ color: col(2.4, .7, 1.9) });
    {
      const g = new T.Group(); g.position.set(-2.5, 0, -15.2); C.add(g);
      pearlM.map = e.canvasTex(256, 128, (x, cw, ch) => {
        x.fillStyle = '#2a0c22'; x.fillRect(0, 0, cw, ch);
        for (let j = 0; j < 16; j++) for (let i = 0; i < 32; i++) { const b = .4 + .6 * Math.abs(Math.sin(i * 1.7 + j * 2.3)); x.fillStyle = `rgba(255,${190 + 60 * b | 0},245,${b})`; x.beginPath(); x.arc(i * 8 + 4, j * 8 + 4, 2.4, 0, TAU); x.fill(); }
        const gr = x.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, 'rgba(255,255,255,.3)'); gr.addColorStop(.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.45)'); x.fillStyle = gr; x.fillRect(0, 0, cw, ch);
      }, { rep: [2, 1] });
      const colM = new T.MeshBasicMaterial({ color: col(.8, .82, 1.3) }), white = new T.MeshBasicMaterial({ color: col(3, 3, 3.2) }), o = { parent: g, cast: false, recv: false };
      const up = V3(0, 1, 0), q = new T.Quaternion();
      const limb = (a, b, r0, r1, m) => { const d = b.clone().sub(a), len = d.length(), ms = mesh(new T.CylinderGeometry(r1, r0, len, 10), m, o); ms.position.copy(a).add(b).multiplyScalar(.5); ms.quaternion.copy(q.setFromUnitVectors(up, d.normalize())); };
      for (const [rr, y] of [[.5, 1.9], [.45, 5.4], [.16, 6.95]]) { mesh(new T.SphereGeometry(rr, 32, 20), pearlM, { ...o, p: [0, y, 0] }); mesh(new T.TorusGeometry(rr * 1.01, .022, 6, 48).rotateX(Math.PI / 2), white, { ...o, p: [0, y, 0] }); }
      for (const y of [2.78, 3.22, 3.66, 4.1, 4.54]) mesh(new T.SphereGeometry(.1, 14, 10), pearlM, { ...o, p: [0, y, 0] });
      for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + .5, cx = Math.cos(a), cz = Math.sin(a); limb(V3(cx * .19, 0, cz * .19), V3(cx * .19, 5.4, cz * .19), .085, .085, colM); limb(V3(-cx * 1.15, 0, -cz * 1.15), V3(-cx * .2, 1.75, -cz * .2), .07, .07, colM); }
      limb(V3(0, 5.4, 0), V3(0, 6.95, 0), .12, .09, colM); limb(V3(0, 7.05, 0), V3(0, 9.36, 0), .05, .012, new T.MeshBasicMaterial({ color: col(2.2, .7, .6) }));
      mesh(new T.CylinderGeometry(1.5, 1.6, .2, 24), new T.MeshBasicMaterial({ color: col(.5, .25, .6) }), { ...o, p: [0, .1, 0] });
      tops.push([-2.5, 9.4, -15.2]);
    }
    // Shanghai Tower: a rounded triangle that twists and tapers as it rises, with lit seams spiralling up it
    {
      const Ht = 12.64, nj = 64, ni = 48, pos = [], uv = [], idx = [], tw = 2.1;
      for (let j = 0; j <= nj; j++) { const t = j / nj, Rr = .86 - .4 * t; for (let i = 0; i <= ni; i++) { const a = i / ni * TAU, th = a + tw * t, rr = Rr * (1 + .1 * Math.cos(3 * a)), cut = j === nj ? .6 * (.5 + .5 * Math.cos(a - 1)) : 0; pos.push(rr * Math.cos(th), t * Ht - cut, rr * Math.sin(th)); uv.push(i / ni, t); } }
      for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) { const a = j * (ni + 1) + i, b = a + 1, c = a + ni + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
      const st = e.canvasTex(256, 1024, (x, cw, ch) => {
        const rr = rng(5); x.fillStyle = '#060a14'; x.fillRect(0, 0, cw, ch);
        for (let j = 0; j < 128; j++) for (let i = 0; i < 16; i++) { const b = rr(); if (b < .3) continue; x.fillStyle = `rgba(170,205,255,${.15 + b * .5})`; x.fillRect(i * 16, j * 8 + 2, 16, 3); }
        for (let k = 1; k <= 9; k++) { const y = ch - k * ch / 9.2; x.fillStyle = '#eef5ff'; x.fillRect(0, y, cw, 5); x.fillStyle = 'rgba(120,170,255,.5)'; x.fillRect(0, y + 5, cw, 10); }
        for (const u of [0, 85, 171, 252]) { x.fillStyle = 'rgba(255,255,255,.95)'; x.fillRect(u, 0, 4, ch); }
        const gr = x.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, 'rgba(255,255,255,.5)'); gr.addColorStop(.12, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, cw, ch);
      });
      mesh(g, new T.MeshBasicMaterial({ map: st, color: col(1.2, 1.4, 1.9), side: T.DoubleSide }), { p: [3.5, 0, -20.5], parent: C, cast: false, recv: false });
      tops.push([3.5, 12.7, -20.5]);
    }
    // World Financial Center: a blade that narrows to a line at the top, pierced by a trapezoid
    {
      const Hs = 9.84, sh = new T.Shape(); sh.moveTo(-.56, 0); sh.lineTo(.56, 0); sh.lineTo(.56, Hs); sh.lineTo(-.56, Hs); sh.closePath();
      const ho = new T.Path(); ho.moveTo(-.2, 8.5); ho.lineTo(.2, 8.5); ho.lineTo(.3, 9.42); ho.lineTo(-.3, 9.42); ho.closePath(); sh.holes.push(ho);
      const g = new T.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false, steps: 1 }).translate(0, 0, -.5), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const t = p.getY(i) / Hs; p.setXYZ(i, p.getX(i) * (1 - .34 * Math.pow(t, 1.4)), p.getY(i), p.getZ(i) * (1.15 * (1 - t) + .05)); }
      mesh(g, new T.MeshBasicMaterial({ map: rep(tex[1], 1 / .9, 1 / .8), color: col(.75, 1.05, 1.8) }), { p: [2.2, 0, -22.5], r: [0, .55, 0], parent: C, cast: false, recv: false });
      tops.push([2.2, 9.9, -22.5]);
    }
    // towers that carry giant screens, the far bank and its promenade lights
    const scrT = e.canvasTex(128, 256, (x, cw, ch) => {
      const g = x.createLinearGradient(0, 0, cw, ch); g.addColorStop(0, '#ffffff'); g.addColorStop(.5, '#5a5a5a'); g.addColorStop(1, '#d0d0d0'); x.fillStyle = g; x.fillRect(0, 0, cw, ch);
      const rr = rng(9); for (let i = 0; i < 9; i++) { x.fillStyle = `rgba(255,255,255,${.15 + rr() * .3})`; x.beginPath(); x.arc(rr() * cw, rr() * ch, 10 + rr() * 34, 0, TAU); x.fill(); }
      x.fillStyle = 'rgba(0,0,0,.4)'; for (let y = 0; y < ch; y += 4) x.fillRect(0, y, cw, 1.5); for (let i = 0; i < cw; i += 4) x.fillRect(i, 0, 1.2, ch);
    }, { rep: [1, 1] });
    const screens = [[-.4, -14.3, .8, .45, 2.9, 0], [-5.4, -14.6, .8, .5, 2.4, 2.1], [6.3, -15.5, 1, .5, 3.6, 4]].map(([x, z, wd, dp, hh, ph]) => {
      tower(x, z, wd, dp, hh, 1, col(.6, .75, 1.1));
      const m = new T.MeshBasicMaterial({ map: scrT, color: col(2, 1.4, .4) }); mesh(new T.PlaneGeometry(wd * .84, hh * .5), m, { p: [x, hh * .66, z + dp / 2 + .012], parent: C, cast: false, recv: false }); return { m, ph };
    });
    mesh(new T.BoxGeometry(70, .16, 26), new T.MeshBasicMaterial({ color: 0x06070a }), { p: [0, .08, -26], parent: C, cast: false, recv: false });
    mesh(new T.BoxGeometry(70, .2, .3), new T.MeshBasicMaterial({ color: 0x0a1a10 }), { p: [0, .26, -13.4], parent: C, cast: false, recv: false });
    { const ms = []; for (let x = -24; x < 24; x += .27) ms.push(M(x + (R() - .5) * .05, .23, -13.02)); e.inst(new T.BoxGeometry(.035, .035, .035), new T.MeshBasicMaterial({ color: col(2.6, 1.8, .8) }), ms, null, { parent: C, cast: false, recv: false }); }
    const glowM = new T.MeshBasicMaterial({ vertexColors: true });
    mesh(e.merge(glow), glowM, { parent: C, cast: false, recv: false });

    // boats on the river
    const boats = [[-2.6, 1.5, .13, [.3, 1.6, 2]], [-5, 1.1, -.1, [2, .5, 1.6]], [-7.6, 2, .08, [2, 1.5, .4]], [-10.4, 1.3, -.16, [.5, 2, .8]], [-11.7, 2.8, .05, null]].map(([z, len, v, c]) => {
      const parts = [], box = (lx, ly, lz, x, y, zz, cc) => parts.push([new T.BoxGeometry(lx, ly, lz), M(x, y, zz), cc]);
      box(len, .07, .24, 0, .035, 0, 0x08090c);
      if (c) { box(len * .72, .09, .18, -len * .04, .115, 0, col(1.9, 1.4, .7)); box(len * .5, .06, .15, -len * .08, .19, 0, col(1.5, 1.1, .55)); box(len * 1.01, .015, .25, 0, .075, 0, col(c[0] * 1.6, c[1] * 1.6, c[2] * 1.6)); box(len * .74, .012, .19, -len * .04, .165, 0, col(...c)); }
      else { box(len * .1, .16, .2, -len * .42, .15, 0, 0x14161a); box(.035, .035, .035, len * .49, .1, 0, col(.3, 3, .5)); box(.035, .035, .035, -len * .42, .25, 0, col(3, 2.4, 1.2)); for (let k = 0; k < 6; k++) box(len * .11, .09, .18, -len * .3 + k * len * .125, .115, 0, [0x2a1410, 0x10202a, 0x242410][k % 3]); }
      const m = mesh(e.merge(parts), glowM, { parent: C, p: [R() * 30 - 15, 0, z], s: [v < 0 ? -1 : 1, 1, 1], cast: false, recv: false }); return { m, v };
    });
    // searchlights behind the skyline
    const beamT = e.canvasTex(32, 128, (x, cw, ch) => { const g = x.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = g; x.fillRect(0, 0, cw, ch); const g2 = x.createLinearGradient(0, 0, cw, 0); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(.5, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g2; x.fillRect(0, 0, cw, ch); });
    const beams = [[-7, -24, 0], [9, -26, 2]].map(([x, z, ph]) => ({ ph, m: mesh(new T.PlaneGeometry(.7, 17).translate(0, 8.5, 0), new T.MeshBasicMaterial({ map: beamT, color: 0x9fb8ff, transparent: true, opacity: .2, blending: T.AdditiveBlending, depthWrite: false, fog: false }), { p: [x, 2, z], parent: C, cast: false, recv: false, order: 20 }) }));

    // ---------- the riverside: an iron railing and a lamp in front of the glass ----------
    let lampL = null;
    {
      const zr = 1.2, kr = (D - zr) / D, yTop = eyeY + (-.415 * h - eyeY) * kr, yFl = yTop - 1.1, Xr = w / 2 + 2.2, iron = std({ color: 0x1b1d22, roughness: .38, metalness: .85 });
      mesh(new T.BoxGeometry(2 * Xr, .05, .09), iron, { p: [0, yTop, zr] }); mesh(new T.BoxGeometry(2 * Xr, .03, .05), iron, { p: [0, yTop - .13, zr] }); mesh(new T.BoxGeometry(2 * Xr, .04, .06), iron, { p: [0, yFl + .5, zr] });
      const bal = [], post = [], ring = [], y0 = yFl + .5, y1 = yTop - .13;
      for (let i = 0, x = -Xr; x < Xr; x += .1, i++) { if (i % 9 === 0) post.push(M(x, (yFl + yTop) / 2 + .04, zr, 0, 0, 0, 1, yTop - yFl + .08, 1)); else bal.push(M(x, (y0 + y1) / 2, zr, 0, 0, 0, 1, y1 - y0, 1)); if (i % 9 !== 0 && i % 9 !== 8) ring.push(M(x + .05, y1 - .06, zr)); }
      e.inst(new T.CylinderGeometry(.008, .008, 1, 6), iron, bal); e.inst(new T.CylinderGeometry(.024, .028, 1, 8), iron, post); e.inst(new T.TorusGeometry(.036, .006, 5, 14), iron, ring);
      e.inst(new T.SphereGeometry(.034, 10, 8), iron, post.map(m => M(new T.Vector3().setFromMatrixPosition(m).x, yTop + .09, zr)));
      mesh(new T.BoxGeometry(2 * Xr, 3, .34), std({ ...e.blocks({ cols: 2, rows: 3, base: [96, 98, 104], vary: 10, gap: 3, seed: 4, rep: [2 * Xr / .9, 3] }), roughness: .8 }), { p: [0, yFl + .5 - 1.52, zr] });
      // lamp
      const zl = 1, kl = (D - zl) / D, lx = -(w / 2 - .42) * kl, ly = eyeY + (-.27 * h - eyeY) * kl, g = new T.Group(); g.position.set(lx, ly, zl); scene.add(g);
      const globeM = std({ color: 0x3a2a14, emissive: 0xffd49a, emissiveIntensity: 3.4, roughness: .4 }), o = { parent: g, cast: false, recv: false };
      mesh(new T.CylinderGeometry(.018, .03, ly - yFl, 10), iron, { ...o, p: [0, -(ly - yFl) / 2 - .06, 0] });
      mesh(new T.CylinderGeometry(.04, .022, .07, 10), iron, { ...o, p: [0, -.045, 0] }); mesh(new T.SphereGeometry(.088, 20, 14), globeM, { ...o, p: [0, .07, 0] }); mesh(new T.ConeGeometry(.03, .06, 8), iron, { ...o, p: [0, .185, 0] });
      for (const sx of [-1, 1]) { mesh(new T.TorusGeometry(.085, .009, 6, 16, Math.PI), iron, { ...o, p: [sx * .085, -.14, 0], r: [0, 0, Math.PI] }); mesh(new T.CylinderGeometry(.03, .016, .05, 8), iron, { ...o, p: [sx * .17, -.125, 0] }); mesh(new T.SphereGeometry(.066, 18, 12), globeM, { ...o, p: [sx * .17, -.04, 0] }); }
      lampL = new T.PointLight(0xffc890, .9, 0, 1.8); lampL.position.set(0, 0, .15); g.add(lampL);
    }

    // ---------- warning lights on the tall towers, and sky lanterns drifting up ----------
    const bc = e.points(tops.length, { order: 30 }), bp = tops.map(() => R() * TAU);
    tops.forEach((p, i) => { bc.pos[i * 3] = p[0] * K; bc.pos[i * 3 + 1] = yw + p[1] * K; bc.pos[i * 3 + 2] = p[2] * K; bc.size[i] = .16 * K; });
    const sl = [e.points(9, { order: 40 }), e.points(3, { order: 60 })], sb = [[], []];
    for (let i = 0; i < 9; i++) { const z = -1 - R() * 11 * K, k = (D - z) / D; sb[0].push({ x: (R() * 2 - 1) * w * .5 * k, y: R(), z, k, sp: .1 + R() * .1, a: .2 + R() * .4, p: R() * TAU, s: .1 + R() * .08 }); }
    for (let i = 0; i < 3; i++) { const z = .5 + R() * 2.6, k = (D - z) / D; sb[1].push({ x: (R() - .5) * w * k, y: R(), z, k, sp: .05 + R() * .05, a: .05 + R() * .08, p: R() * TAU, s: .05 + R() * .03 }); }

    const hsl = new T.Color();
    return {
      update(t, dt, inp) {
        for (const b of boats) { b.m.position.x += b.v * dt; if (b.m.position.x > 22) b.m.position.x = -22; else if (b.m.position.x < -22) b.m.position.x = 22; }
        screens.forEach(s => { hsl.setHSL((t * .025 + s.ph * .16) % 1, .85, .5); const k = 1.25 + .35 * Math.sin(t * .7 + s.ph); s.m.color.setRGB(hsl.r * k + .2, hsl.g * k + .2, hsl.b * k + .2); s.m.map.offset.y = (t * .02 + s.ph) % 1; });
        hsl.setHSL((.86 + .1 * Math.sin(t * .05)) % 1, .8, .5); pearlM.color.setRGB(hsl.r * 3 + .3, hsl.g * 3 + .3, hsl.b * 3 + .3);
        for (const b of beams) b.m.rotation.z = .55 * Math.sin(t * .1 + b.ph) + (b.ph ? -.2 : .2);
        tops.forEach((p, i) => { const on = Math.pow(Math.max(0, Math.sin(t * 2.2 + bp[i])), 6) * 3 + .25; bc.col[i * 3] = on; bc.col[i * 3 + 1] = on * .08; bc.col[i * 3 + 2] = on * .06; });
        bc.flush();
        if (lampL) lampL.intensity = .9 * (.96 + .04 * Math.sin(t * 13) * Math.sin(t * 5.1));
        sl.forEach((P, k) => {
          P.obj.visible = inp.particles; if (!inp.particles) return;
          sb[k].forEach((b, i) => {
            const H = h * b.k * .9, y = yw + .3 + ((b.y * H + t * b.sp) % H), f = Math.min(1, (y - yw - .3) * 2, (yw + .3 + H - y) * 1.2);
            P.pos[i * 3] = b.x + b.a * Math.sin(t * .2 * (1 + b.sp) + b.p) + (k ? inp.ix * .05 : 0); P.pos[i * 3 + 1] = y; P.pos[i * 3 + 2] = b.z;
            const br = (1.5 + .4 * Math.sin(t * 6 + b.p * 5)) * Math.max(0, f); P.col[i * 3] = br; P.col[i * 3 + 1] = br * .52; P.col[i * 3 + 2] = br * .14; P.size[i] = b.s;
          });
          P.flush();
        });
      },
    };
  },
};
