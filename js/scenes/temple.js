// Temple of Heaven: the Hall of Prayer for Good Harvests at blue hour, floodlit on its marble terrace and
// mirrored in a wet courtyard, seen through an arched palace gate whose studded doors stand open in front of the glass.
import { TAU, clamp, rng } from '../engine.js';

const FONT = '"Ma Shan Zheng","STKaiti","KaiTi","Kaiti SC",serif';

function cypress(e, seed) {
  return e.paint(256, 512, x => {
    const r = rng(seed);
    x.strokeStyle = '#0b0a08'; x.lineCap = 'round'; x.lineWidth = 13; x.beginPath(); x.moveTo(128, 512); x.quadraticCurveTo(120 + r() * 16, 400, 128, 250); x.stroke();
    for (let i = 0; i < 520; i++) {
      const t = Math.pow(r(), .75), y = 26 + t * 400, hw = (12 + t * 82) * (.78 + .22 * Math.sin(t * 11 + seed)), lx = 128 + (r() * 2 - 1) * hw, lit = clamp(.32 - (lx - 128) / 160 + (r() - .5) * .5 - t * .12);
      x.fillStyle = `rgb(${7 + lit * 14 | 0},${15 + lit * 30 | 0},${19 + lit * 34 | 0})`; x.beginPath(); x.ellipse(lx, y, 6 + r() * 9, 8 + r() * 13, r() - .5, 0, TAU); x.fill();
    }
  });
}

export default {
  id: 'temple', name: 'Temple of Heaven',
  alt: 'The Hall of Prayer for Good Harvests at blue hour, lit from below and mirrored in a wet courtyard, seen through a red palace gate with studded doors and hanging lanterns',
  frame(a) { const h = Math.max(2.9 / a, 4.6), w = h * a; return { w, h, D: 1.3 * Math.max(w, h), unit: 1, eyeY: -.1 * h }; },

  build(e) {
    const { THREE: T, scene, F, mesh, std, M } = e, { w, h, D, eyeY } = F;
    const yw = eyeY - 1.25, ow = clamp(w * .3, .95, 1.6), yT = h / 2 - .8, ys = yT - ow, Tk = .9, X = w / 2 + 2, yt = h / 2 - .3;
    const HT = 44, hz = D - (HT - 1.25) * D / (yT - .7 - eyeY);      // far enough for the whole hall to stand inside the arch
    const V3 = (x, y, z) => new T.Vector3(x, y, z), r = rng(11);
    const rep = (t, u, v) => { const c = t.clone(); c.wrapS = c.wrapT = T.RepeatWrapping; c.repeat.set(u, v); c.needsUpdate = true; return c; };
    e.setWater(yw);
    scene.fog = new T.FogExp2(0x0b1830, .0022);
    e.post.bloom.value = .15; e.post.exposure.value = 1.1; e.post.vig.value = .5;

    // ---------- sky and light ----------
    const moonDir = V3(-.34 * ow, yT - .5 - eyeY, -D).normalize();
    e.sky({ zen: 0x020716, hor: 0x17305c, gnd: 0x070c16, glow: 0x33294a, glowP: 7, moonDir, moonSize: Math.atan(.11 / D), moonCol: [2.2, 2.15, 1.95], phase: [.72, .3, -.5], cloud: .22, halo: .2, cloudCol: 0x0a1226, cloudLit: 0x2c3a5e, stars: .06, env: .7 });
    e.sun([-.45, .7, .4], 0x86a4e0, .5);
    scene.add(new T.HemisphereLight(0x2c477a, 0x0a0c12, 1.1));

    // ---------- the gate wall ----------
    const yb = yw - .25, wallH = yt - yb;
    const beamT = e.canvasTex(256, 64, (x, cw, ch) => {
      x.fillStyle = '#1c4aa8'; x.fillRect(0, 0, cw, ch);
      for (let i = 0; i < 2; i++) { x.fillStyle = '#1b7a5c'; x.fillRect(i * 128 + 8, 8, 62, 48); x.strokeStyle = '#f0e2b0'; x.lineWidth = 2; x.strokeRect(i * 128 + 8, 8, 62, 48); x.fillStyle = '#e0b858'; x.beginPath(); x.ellipse(i * 128 + 99, 32, 20, 17, 0, 0, TAU); x.fill(); x.fillStyle = '#b3261a'; x.beginPath(); x.arc(i * 128 + 99, 32, 7, 0, TAU); x.fill(); }
      x.fillStyle = '#e0b858'; x.fillRect(0, 0, cw, 4); x.fillRect(0, ch - 4, cw, 4);
    }, { rep: [1, 1] });
    {
      const sh = new T.Shape(); sh.moveTo(-X, yb); sh.lineTo(X, yb); sh.lineTo(X, yt); sh.lineTo(-X, yt); sh.closePath();
      const ho = new T.Path(); ho.moveTo(ow, yb); ho.lineTo(ow, ys); ho.absarc(0, ys, ow, 0, Math.PI, false); ho.lineTo(-ow, yb); ho.closePath(); sh.holes.push(ho);
      const g = new T.ShapeGeometry(sh, 48), p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + X) / (2 * X), (p.getY(i) - yb) / wallH);
      const cw = 1024, ch = 1024, py = v => (1 - (v - yb) / wallH) * ch, mpp = ch / wallH;
      const plaster = e.grain(e.grain(e.paint(cw, ch, x => {
        x.fillStyle = '#8c2a1c'; x.fillRect(0, 0, cw, ch);
        const rr = rng(41);
        for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(190,110,84,${.04 + rr() * .08})`; x.beginPath(); x.ellipse(rr() * cw, rr() * ch, 30 + rr() * 110, 20 + rr() * 70, rr() * 3, 0, TAU); x.fill(); }
        for (let i = 0; i < 50; i++) { const sx = rr() * cw, sw = 3 + rr() * 22, sl = (.25 + rr() * 1.6) * mpp, g2 = x.createLinearGradient(0, py(yt), 0, py(yt) + sl); g2.addColorStop(0, `rgba(38,14,12,${.2 + rr() * .25})`); g2.addColorStop(1, 'rgba(38,14,12,0)'); x.fillStyle = g2; x.fillRect(sx, py(yt), sw, sl); }
        const g2 = x.createLinearGradient(0, py(yb + 1.3), 0, py(yb)); g2.addColorStop(0, 'rgba(30,16,14,0)'); g2.addColorStop(1, 'rgba(30,16,14,.6)'); x.fillStyle = g2; x.fillRect(0, py(yb + 1.3), cw, 1.3 * mpp);
        x.strokeStyle = 'rgba(40,12,10,.35)'; x.lineWidth = 1;
        for (let i = 0; i < 10; i++) { let cx = rr() * cw, cy = rr() * ch; x.beginPath(); x.moveTo(cx, cy); for (let k = 0; k < 7; k++) { cx += (rr() - .5) * 40; cy += 14 + rr() * 30; x.lineTo(cx, cy); } x.stroke(); }
      }), .14, 5, 4), .07, 9, 32);
      const bump = e.normal(e.fbm(256, 8, 5, 5), 256, 256, 1.6, { rep: [2 * X / 1.4, wallH / 1.4] });
      const redM = std({ map: e.fromCanvas(plaster), normalMap: bump, roughness: .9 });
      mesh(g, redM);
      // the passage through the wall, and a pale stone moulding around the arch
      const pts = [[ow, yb]]; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI; pts.push([ow * Math.cos(a), ys + ow * Math.sin(a)]); } pts.push([-ow, yb]);
      const pos = [], uvs = [], idx = []; let len = 0;
      pts.forEach((q, i) => { if (i) len += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]); pos.push(q[0], q[1], 0, q[0], q[1], -Tk); uvs.push(len / 2, 0, len / 2, 1); if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
      const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); sg.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2)); sg.setIndex(idx); sg.computeVertexNormals();
      mesh(sg, std({ color: 0x7c2418, roughness: .9, normalMap: e.normal(e.fbm(128, 8, 4, 12), 128, 128, 2, { rep: [4, 1] }), side: T.DoubleSide }));
      const stone = std({ color: 0xb4b0a4, roughness: .7 });
      mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q => V3(q[0], q[1], .02)), false, 'catmullrom', .01), 120, .05, 8), stone);
      mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q => V3(q[0] * 1.1, q[1] > ys ? ys + (q[1] - ys) * 1.1 : q[1], .01)), false, 'catmullrom', .01), 120, .022, 6), stone);
      // marble plinth either side, the threshold, and a painted beam under the eave
      const pb = e.blocks({ cols: 2, rows: 2, base: [196, 194, 186], vary: 9, gap: 3, seed: 8, depth: 3, wear: .25, rep: [(X - ow) / 1.1, 1] });
      for (const sx of [-1, 1]) { mesh(new T.BoxGeometry(X - ow, .62, .12), std({ ...pb, roughness: .7 }), { p: [sx * (X + ow) / 2, yw + .31, .06] }); mesh(new T.BoxGeometry(X - ow, .06, .17), stone, { p: [sx * (X + ow) / 2, yw + .65, .075] }); }
      mesh(new T.BoxGeometry(2 * ow, .16, .22), std({ color: 0x4a120c, roughness: .6 }), { p: [0, yw + .08, -.2] });
      const bt = rep(beamT, 2 * X / .9, 1);
      mesh(new T.BoxGeometry(2 * X, .2, .08), std({ map: bt, roughness: .6, emissive: 0xffffff, emissiveMap: bt, emissiveIntensity: .12 }), { p: [0, yt - .2, .04] });
    }

    // ---------- blue glazed coping ----------
    {
      const zr = -Tk / 2, yr = yt + .46, ze = .32, ye = yt - .05, L = Math.hypot(ze - zr, yr - ye), a = Math.atan2(yr - ye, ze - zr);
      const tile = std({ color: 0x1f3f8c, roughness: .3, metalness: .35 }), tl = e.tiles({ base: [36, 66, 150], seed: 4 });
      tl.map.repeat.set(2 * X / .17 / 4, L / .3 / 4); tl.normalMap.repeat.copy(tl.map.repeat);
      mesh(new T.BoxGeometry(2 * X, .06, L), std({ ...tl, roughness: .35, metalness: .3 }), { p: [0, (yr + ye) / 2, (zr + ze) / 2], r: [a, 0, 0] });
      const n = Math.ceil(2 * X / .17), mats = [], ends = [];
      for (let i = 0; i < n; i++) { const x = -X + (i + .5) * .17; mats.push(M(x, (yr + ye) / 2 + .02, (zr + ze) / 2 + .012, Math.PI / 2 + a, 0, 0)); ends.push(M(x, ye + .005, ze + .01, Math.PI / 2, 0, 0)); }
      e.inst(new T.CylinderGeometry(.052, .052, L, 10), tile, mats);
      e.inst(new T.CylinderGeometry(.06, .06, .025, 14), std({ color: 0xb58a36, roughness: .35, metalness: .8, emissive: 0x2a1c06 }), ends);
      mesh(new T.CylinderGeometry(.09, .09, 2 * X, 12).rotateZ(Math.PI / 2), tile, { p: [0, yr + .04, zr] });
      mesh(new T.BoxGeometry(2 * X, .16, .2), tile, { p: [0, yr - .06, zr] });
      mesh(new T.BoxGeometry(2 * X, .1, .16), std({ color: 0x1b6a52, roughness: .4, metalness: .2 }), { p: [0, yt - .05, .08] });
    }

    // ---------- the doors, open toward the viewer ----------
    const gold = std({ color: 0xd8a548, roughness: .32, metalness: 1, emissive: 0x3a2608, emissiveIntensity: .8 });
    {
      const lw = ow * .98, lh = ys - yw + ow * .2;
      const dt = e.fromCanvas(e.grain(e.paint(256, 1024, (x, cw, ch) => {
        x.fillStyle = '#8f1d13'; x.fillRect(0, 0, cw, ch);
        const rr = rng(23); for (let i = 0; i < 5; i++) { x.fillStyle = `rgba(${rr() < .5 ? '40,8,6' : '200,70,50'},${.05 + rr() * .08})`; x.fillRect(i * cw / 5, 0, cw / 5, ch); x.fillStyle = 'rgba(30,6,4,.55)'; x.fillRect(i * cw / 5, 0, 2, ch); }
        const g2 = x.createLinearGradient(0, ch * .8, 0, ch); g2.addColorStop(0, 'rgba(20,8,6,0)'); g2.addColorStop(1, 'rgba(20,8,6,.5)'); x.fillStyle = g2; x.fillRect(0, ch * .8, cw, ch * .2);
      }), .12, 7, 16));
      const doorM = std({ map: dt, roughness: .55, metalness: .05 }), studG = new T.SphereGeometry(.03, 12, 6, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2);
      for (const sx of [1, -1]) {
        const g = new T.Group(); g.position.set(sx * ow, yw + .04, .03); g.rotation.y = -sx * 1.36; g.scale.x = sx; scene.add(g);
        mesh(new T.BoxGeometry(lw, lh, .09).translate(lw / 2, lh / 2, 0), doorM, { parent: g });
        const mats = []; for (let i = 0; i < 7; i++) for (let j = 0; j < 9; j++) mats.push(M(lw * (.1 + i * .8 / 6), lh * (.08 + j * .84 / 8), .045));
        e.inst(studG, gold, mats, null, { parent: g, cast: false });
        mesh(new T.SphereGeometry(.05, 14, 8).scale(1, 1, .5), gold, { p: [lw * .833, lh * .4475, .05], parent: g, cast: false });
        mesh(new T.TorusGeometry(.06, .009, 8, 24), gold, { p: [lw * .833, lh * .4475 - .055, .07], parent: g, cast: false });
        for (const y of [.02, .98]) mesh(new T.BoxGeometry(lw, .05, .1), gold, { p: [lw / 2, lh * y, .001], parent: g, cast: false });
      }
    }

    // ---------- palace lanterns ----------
    const lan = [];
    {
      const off = Math.min(w / 2 - .3, ow + .3), sl = .2, bh = .3, br = .13;
      const em = e.canvasTex(256, 128, (x, cw, ch) => {
        const g = x.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, '#c85a1e'); g.addColorStop(.45, '#ffe6b4'); g.addColorStop(1, '#c2501a'); x.fillStyle = g; x.fillRect(0, 0, cw, ch);
        x.strokeStyle = 'rgba(60,14,6,.85)'; x.lineWidth = 5; for (let i = 0; i <= 6; i++) { x.beginPath(); x.moveTo(i * cw / 6, 0); x.lineTo(i * cw / 6, ch); x.stroke(); }
        x.lineWidth = 2; for (let i = 0; i < 6; i++) { const cx = (i + .5) * cw / 6; x.strokeRect(cx - 11, ch * .28, 22, ch * .44); x.beginPath(); x.moveTo(cx, ch * .28); x.lineTo(cx, ch * .72); x.moveTo(cx - 11, ch / 2); x.lineTo(cx + 11, ch / 2); x.stroke(); }
      });
      const body = std({ color: 0x5a2410, emissive: 0xffa040, emissiveMap: em, emissiveIntensity: 2.6, roughness: .6 }), frame = std({ color: 0x2a140c, roughness: .5, metalness: .3 }), cord = std({ color: 0x120a06, roughness: 1 }), tas = std({ color: 0x9a1d10, emissive: 0x4a0d06, roughness: .9 });
      const bg = new T.CylinderGeometry(br, br, bh, 6, 1, true), cg = new T.CylinderGeometry(br * 1.25, br * 1.05, .035, 6), sg = new T.CylinderGeometry(.005, .005, sl, 4), tg = new T.CylinderGeometry(.007, .022, .2, 8), kg = new T.CylinderGeometry(.004, .012, .11, 5);
      for (const sx of [-1, 1]) {
        const g = new T.Group(); g.position.set(sx * off, yt - .1, .34); scene.add(g);
        const add = (geo, mat, x, y, z) => mesh(geo, mat, { p: [x, y, z], parent: g, cast: false, recv: false });
        add(sg, cord, 0, -sl / 2, 0); add(bg, body, 0, -sl - bh / 2, 0); add(cg, frame, 0, -sl, 0); add(cg, frame, 0, -sl - bh, 0); add(tg, tas, 0, -sl - bh - .13, 0);
        for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; add(kg, tas, Math.cos(a) * br * 1.2, -sl - .075, Math.sin(a) * br * 1.2); }
        const L = new T.PointLight(0xffb070, 1.1, 0, 1.7); L.position.y = -sl - bh / 2; g.add(L);
        mesh(new T.BoxGeometry(.03, .03, .36), cord, { p: [sx * off, yt - .09, .18], cast: false });
        lan.push({ g, L, y: -sl - bh / 2 });
      }
    }

    // ---------- the wet courtyard ----------
    const pav = e.blocks({ cols: 2, rows: 3, base: [98, 102, 108], vary: 10, gap: 4, seed: 21, wear: .35 });
    const zf = D + 2, zb = hz - 120;
    const floor = e.mirror({ z: (zf + zb) / 2, w: 520, d: zf - zb, map: pav.map, mapScale: 1 / 3, strength: 1, f0: .09, rough: .05, distort: .012, streak: 2.2, puddle: .5, amb: 0x121c2e, nScale: .5, sunK: .5 });

    // ---------- the hall ----------
    const G = new T.Group(); G.position.set(0, yw, hz); scene.add(G);
    const ring = (rb, rt, y0, y1, mat, o = {}) => mesh(new T.CylinderGeometry(rt, rb, y1 - y0, 72, 1, true), mat, { p: [0, (y0 + y1) / 2, 0], parent: G, ...o });
    {
      // three tiers of white marble with balustrades, and the stairs facing the gate
      const marble = e.blocks({ cols: 3, rows: 3, base: [118, 116, 108], vary: 14, gap: 5, seed: 5, depth: 3, wear: .4, rep: [38, 1] });
      const balT = e.canvasTex(128, 128, x => {
        x.clearRect(0, 0, 128, 128); x.fillStyle = '#dedbd0'; x.fillRect(0, 16, 26, 112); x.fillRect(5, 0, 16, 18); x.fillRect(0, 36, 128, 13); x.fillRect(0, 104, 128, 24); x.fillRect(26, 60, 102, 46); x.clearRect(42, 68, 70, 22);
        x.fillStyle = '#a9a69a'; x.fillRect(0, 49, 128, 2); x.fillRect(26, 16, 2, 112);
      }, { rep: [1, 1] });
      const mm = std({ ...marble, roughness: .7 }), lip = std({ color: 0xcfccc0, roughness: .6 }), foot = std({ color: 0x55544e, roughness: .9 }), stairs = [], rails = [];
      [45, 39.5, 34].forEach((R, i) => {
        ring(R + .3, R, i * 2, i * 2 + 2, mm);
        ring(R + .36, R + .36, i * 2 + 1.72, i * 2 + 2, lip, { cast: false }); ring(R + .34, R + .32, i * 2, i * 2 + .3, foot, { cast: false });
        mesh(new T.RingGeometry(R - 6, R + .3, 96, 1).rotateX(-Math.PI / 2), lip, { p: [0, i * 2 + 2, 0], parent: G });
        ring(R - .2, R - .2, i * 2 + 2, i * 2 + 3.25, std({ map: rep(balT, Math.round(TAU * R / 1.7), 1), alphaTest: .5, side: T.DoubleSide, roughness: .6 }), { cast: false });
        for (let k = 0; k < 8; k++) { const hk = 2 - (k + 1) * 2 / 9; stairs.push(M(0, i * 2 + hk / 2, R + .3 + (k + .5) * .42, 0, 0, 0, 9, hk, .42)); }
        for (const sx of [-1, 1]) rails.push(M(sx * 4.75, i * 2 + 1.55, R + 2, .53, 0, 0, .4, .95, 4.3));
      });
      e.inst(new T.BoxGeometry(1, 1, 1), mm, stairs, null, { parent: G }); e.inst(new T.BoxGeometry(1, 1, 1), lip, rails, null, { parent: G });

      const bayT = e.canvasTex(256, 512, (x, cw, ch) => {
        x.fillStyle = '#7c1b11'; x.fillRect(0, 0, cw, ch);
        for (let i = 0; i < 4; i++) {
          const px = 24 + i * 53, pw = 47;
          x.fillStyle = '#56110a'; x.fillRect(px, 36, pw, 452);
          const g = x.createLinearGradient(0, 56, 0, 300); g.addColorStop(0, '#ffdc8c'); g.addColorStop(1, '#ff9c3c'); x.fillStyle = g; x.fillRect(px + 5, 56, pw - 10, 244);
          x.strokeStyle = '#64170c'; x.lineWidth = 2.5; x.beginPath();
          for (let k = 1; k < 5; k++) { const lx = px + 5 + k * (pw - 10) / 5; x.moveTo(lx, 56); x.lineTo(lx, 300); }
          for (let k = 1; k < 16; k++) { const ly = 56 + k * 244 / 16; x.moveTo(px + 5, ly); x.lineTo(px + pw - 5, ly); }
          x.stroke();
          x.fillStyle = '#8f2415'; x.fillRect(px + 5, 318, pw - 10, 160); x.strokeStyle = '#c9a24e'; x.lineWidth = 2; x.strokeRect(px + 10, 328, pw - 20, 140);
        }
        x.fillStyle = '#c9a24e'; x.fillRect(0, 24, cw, 5);
      }, { rep: [12, 1] });
      const winT = e.canvasTex(128, 128, (x, cw, ch) => {
        x.fillStyle = '#7c1b11'; x.fillRect(0, 0, cw, ch); x.fillStyle = '#56110a'; x.fillRect(14, 26, 100, 84);
        const g = x.createLinearGradient(0, 30, 0, 106); g.addColorStop(0, '#ffdc8c'); g.addColorStop(1, '#ffa040'); x.fillStyle = g; x.fillRect(20, 32, 88, 72);
        x.strokeStyle = '#64170c'; x.lineWidth = 3; x.beginPath(); for (let k = 1; k < 6; k++) { x.moveTo(20 + k * 88 / 6, 32); x.lineTo(20 + k * 88 / 6, 104); } for (let k = 1; k < 5; k++) { x.moveTo(20, 32 + k * 72 / 5); x.lineTo(108, 32 + k * 72 / 5); } x.stroke();
      }, { rep: [1, 1] });
      const bandT = e.canvasTex(256, 256, (x, cw, ch) => {
        x.fillStyle = '#0d1420'; x.fillRect(0, 0, cw, ch);
        for (let i = 0; i < 4; i++) { const cx = 32 + i * 64, col = i % 2 ? '#1f8a66' : '#2456c8'; for (let k = 0; k < 3; k++) { const ww = 22 + k * 14, yy = 92 - k * 30; x.fillStyle = col; x.fillRect(cx - ww / 2, yy, ww, 22); x.strokeStyle = '#e0b858'; x.lineWidth = 2.5; x.strokeRect(cx - ww / 2, yy, ww, 22); } }
        x.fillStyle = '#1c4aa8'; x.fillRect(0, 128, cw, 114);
        for (let i = 0; i < 2; i++) { x.fillStyle = '#1b7a5c'; x.fillRect(i * 128 + 10, 142, 60, 86); x.strokeStyle = '#f0e2b0'; x.lineWidth = 2; x.strokeRect(i * 128 + 10, 142, 60, 86); x.fillStyle = '#e0b858'; x.beginPath(); x.ellipse(i * 128 + 98, 185, 22, 30, 0, 0, TAU); x.fill(); }
        x.fillStyle = '#e0b858'; x.fillRect(0, 122, cw, 6); x.fillRect(0, 240, cw, 6); x.fillStyle = '#6a160c'; x.fillRect(0, 246, cw, 10);
      }, { rep: [1, 1] });
      const raftT = e.canvasTex(64, 64, (x, cw, ch) => { x.fillStyle = '#0f3a2c'; x.fillRect(0, 0, cw, ch); x.fillStyle = '#1f7a5a'; x.fillRect(14, 0, 36, ch); x.fillStyle = '#e0b858'; x.fillRect(14, ch - 14, 36, 14); }, { rep: [1, 1] });
      const glow = (t, k) => std({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: k, roughness: .6 });
      const tileB = e.tiles({ base: [34, 62, 150], seed: 6, sheen: .1 }), roofM = std({ ...tileB, roughness: .3, metalness: .35, side: T.DoubleSide, emissive: 0x2a4a9a, emissiveMap: tileB.map, emissiveIntensity: .35 });
      const trim = std({ color: 0xcaa24a, roughness: .35, metalness: .9, emissive: 0x4a3410, emissiveIntensity: 1 });
      let roofTop = 0;
      const tier = (rw, y0, eY, r0, r1, rh, p, wallM) => {
        ring(rw, rw, y0, eY - 1.2, wallM);
        ring(rw + .2, rw + 1.45, eY - 1.5, eY + .55, glow(rep(bandT, Math.round(TAU * (rw + .8) / 2.6), 1), .4), { cast: false });
        const st = rep(raftT, Math.round(TAU * r0 / .55), 1);
        ring(r0, rw + 1.45, eY - .06, eY + .55, std({ map: st, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: .3, roughness: .6, side: T.DoubleSide }), { cast: false });
        mesh(e.roof({ round: true, n: 72, r0, r1, h: rh, p, seg: 8, tile: .5, tileLen: .8 }), roofM, { p: [0, eY, 0], parent: G });
        mesh(new T.TorusGeometry(r0, .11, 6, 96).rotateX(Math.PI / 2), trim, { p: [0, eY, 0], parent: G, cast: false });
        roofTop = eY + rh;
      };
      ring(12.7, 12.5, 6, 6.5, lip);
      tier(11.6, 6.4, 15.3, 17.2, 9.9, 4.3, 1.7, glow(bayT, .9));
      tier(9.6, 19.2, 23.4, 13.9, 7.9, 3.7, 1.7, glow(rep(winT, 24, 1), .9));
      tier(7.6, 26.7, 31, 11.3, .5, 9.2, 1.45, glow(rep(winT, 20, 1), .9));
      const cols = []; for (let k = 0; k < 12; k++) { const a = (k + .5) / 12 * TAU; cols.push(M(Math.cos(a) * 11.75, 10.2, Math.sin(a) * 11.75, 0, 0, 0, 1, 7.6, 1)); }
      e.inst(new T.CylinderGeometry(.44, .48, 1, 14), std({ color: 0x8c1c12, roughness: .35, emissive: 0x3a0a06, emissiveIntensity: .6 }), cols, null, { parent: G });
      const fin = [[0, 0], [1.15, 0], [1.3, .3], [.8, .75], [1, 1.15], [1.18, 1.65], [.9, 2.25], [.45, 2.9], [.17, 3.5], [.06, 3.9], [0, 3.95]].map(p => new T.Vector2(p[0], p[1]));
      mesh(new T.LatheGeometry(fin, 24), std({ color: 0xe0b050, roughness: .28, metalness: 1, emissive: 0x7a5412, emissiveIntensity: 1 }), { p: [0, roofTop - .15, 0], parent: G });
      // floodlights out in the courtyard, aimed at the hall so that nothing spills back onto the gate
      for (const sx of [-1, 1]) { const L = new T.SpotLight(0xffb878, 560, 0, 1, .6, 1.2); L.position.set(sx * 52, 5, 92); L.target.position.set(0, 20, 0); G.add(L, L.target); }
    }
    // the name board between the upper eaves
    const pc = e.paint(128, 256, () => {}), drawP = () => {
      const x = pc.getContext('2d'); x.fillStyle = '#12357c'; x.fillRect(0, 0, 128, 256); x.strokeStyle = '#e0b858'; x.lineWidth = 10; x.strokeRect(7, 7, 114, 242);
      x.font = `66px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#f2cf78'; ['祈', '年', '殿'].forEach((c, i) => x.fillText(c, 64, 54 + i * 74));
    };
    drawP(); const pt = e.fromCanvas(pc);
    mesh(new T.PlaneGeometry(1.9, 3.7), std({ map: pt, emissive: 0xffffff, emissiveMap: pt, emissiveIntensity: .9, roughness: .5 }), { p: [0, 28.2, 9.5], r: [.2, 0, 0], parent: G, cast: false });

    // ---------- the courtyard: lamps along the way, old cypresses, the far wall ----------
    {
      const posts = [], globes = [];
      for (let z = -10; z > hz + 58; z -= 13) for (const sx of [-1, 1]) { posts.push(M(sx * 6.5, yw + 1.3, z, 0, 0, 0, 1, 2.6, 1)); globes.push(M(sx * 6.5, yw + 2.75, z)); }
      e.inst(new T.CylinderGeometry(.05, .07, 1, 8), std({ color: 0x14161a, roughness: .5, metalness: .6 }), posts);
      e.inst(new T.SphereGeometry(.24, 14, 10), std({ color: 0x402410, emissive: 0xffb060, emissiveIntensity: 5 }), globes, null, { cast: false });
      const ms = [3, 8, 14].map(s => new T.MeshBasicMaterial({ map: e.fromCanvas(cypress(e, s)), alphaTest: .4, alphaToCoverage: true, color: 0xa2acc0, side: T.DoubleSide })), pg = new T.PlaneGeometry(1, 2).translate(0, 1, 0);
      const tree = (x, z, s, k) => { mesh(pg, ms[k], { p: [x, yw - .1, z], s: [r() < .5 ? s : -s, s, 1], cast: false, recv: false }); };
      for (let i = 0; i < 46; i++) { const side = i % 2 ? 1 : -1, z = -14 - r() * (Math.abs(hz) + 40), x = side * (15 + r() * 55); if (Math.hypot(x, z - hz) < 52) continue; tree(x, z, 5.5 + r() * 4, i % 3); }
      for (let i = 0; i < 40; i++) tree(-150 + i * 7.6 + r() * 4, hz - 62 - r() * 25, 7 + r() * 4, i % 3);
      const wallM = std({ color: 0x6a1c12, roughness: .9 }), capM = std({ color: 0x1b3676, roughness: .4, metalness: .3 });
      mesh(new T.BoxGeometry(420, 5, 1.5), wallM, { p: [0, yw + 2.5, hz - 58], cast: false }); mesh(new T.BoxGeometry(420, .7, 2.6), capM, { p: [0, yw + 5.3, hz - 58], cast: false });
      for (const sx of [-1, 1]) { mesh(new T.BoxGeometry(1.5, 5, 320), wallM, { p: [sx * 78, yw + 2.5, hz + 60], cast: false }); mesh(new T.BoxGeometry(2.6, .7, 320), capM, { p: [sx * 78, yw + 5.3, hz + 60], cast: false }); }
    }

    // ---------- a few snowflakes ----------
    const sn = [e.points(150, { add: false, order: 40, soft: .6 }), e.points(26, { add: false, order: 60, soft: .6 })], sb = [[], []], rs = rng(91);
    for (let i = 0; i < 150; i++) { const z = -1 - Math.pow(rs(), 1.5) * 60, k = (D - z) / D; sb[0].push({ x: (rs() * 2 - 1) * (ow + .7) * k * 1.3, y: rs(), z, k, sp: .45 + rs() * .5, a: .2 + rs() * .5, p: rs() * TAU, s: .05 + rs() * .05 }); }
    for (let i = 0; i < 26; i++) { const z = .3 + rs() * 3.2, k = (D - z) / D; sb[1].push({ x: (rs() - .5) * w * k * 1.1, y: rs(), z, k, sp: .3 + rs() * .3, a: .06 + rs() * .1, p: rs() * TAU, s: .02 + rs() * .02 }); }

    return {
      fonts() { drawP(); pt.needsUpdate = true; },
      update(t, dt, inp) {
        lan.forEach((l, i) => {
          const st = inp.lan[i]; l.g.rotation.z = st.ph;
          const fk = .9 + .1 * Math.sin(t * 8 + i * 4) * Math.sin(t * 4.3 + i); l.L.intensity = 1.1 * fk;
          const u = floor.userData.u, wp = l.g.localToWorld(V3(0, l.y, 0)); u.plPos.value[i].copy(wp); u.plCol.value[i].setRGB(4.6 * fk, 2.4 * fk, 1.1 * fk);
        });
        sn.forEach((P, k) => {
          P.obj.visible = inp.particles; if (!inp.particles) return;
          sb[k].forEach((b, i) => {
            const H = h * b.k + 1, top = eyeY + (h / 2 - eyeY) * b.k + .5, y = top - ((b.y * H + t * b.sp) % H);
            P.pos[i * 3] = b.x + b.a * Math.sin(t * .5 * b.sp + b.p) + (k ? inp.ix * .06 : 0); P.pos[i * 3 + 1] = Math.max(y, yw + .02); P.pos[i * 3 + 2] = b.z;
            P.col[i * 3] = .95; P.col[i * 3 + 1] = .95; P.col[i * 3 + 2] = 1; P.size[i] = y < yw ? 0 : b.s;
          });
          P.flush();
        });
      },
    };
  },
};
