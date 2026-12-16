// Temple of Heaven: the Hall of Prayer for Good Harvests at blue hour, floodlit on its three marble terraces above
// a rain-wet courtyard, seen through an arched palace gate whose studded doors stand open in front of the glass.
import { TAU, clamp, rng } from '../engine.js';

const FONT = '"Ma Shan Zheng","STKaiti","KaiTi","Kaiti SC",serif';
const BLUE = 0x2a5fd0, GREEN = 0x1f9a6c, GOLD = 0xe6bd58;

// an old cypress: a leaning trunk under ragged tiers of foliage, faintly lit from the floodlights below
function cypress(e, seed) {
  return e.paint(256, 512, x => {
    const r = rng(seed), lean = (r() - .5) * 40;
    x.strokeStyle = '#0d0b09'; x.lineCap = 'round'; x.lineWidth = 12; x.beginPath(); x.moveTo(128, 512); x.quadraticCurveTo(128 + lean, 380, 128 + lean * .4, 200); x.stroke();
    x.lineWidth = 5; for (let i = 0; i < 5; i++) { const y = 420 - i * 55, d = (i % 2 ? 1 : -1) * (30 + r() * 40); x.beginPath(); x.moveTo(128 + lean * (512 - y) / 400, y); x.quadraticCurveTo(128 + d * .6, y - 20, 128 + d, y - 34 - r() * 20); x.stroke(); }
    for (let i = 0; i < 900; i++) {
      const t = Math.pow(r(), .7), y = 20 + t * 390, hw = (10 + t * 86) * (.7 + .3 * Math.sin(t * 13 + seed)) * (.75 + .25 * Math.sin(t * 31 + seed * 2)), lx = 128 + lean * (1 - t) * .6 + (r() * 2 - 1) * hw;
      const lit = clamp(.2 + t * .55 - Math.abs(lx - 128) / 300 + (r() - .5) * .45);
      x.fillStyle = `rgb(${8 + lit * 34 | 0},${14 + lit * 30 | 0},${16 + lit * 18 | 0})`; x.beginPath(); x.ellipse(lx, y, 4 + r() * 8, 5 + r() * 10, r() - .5, 0, TAU); x.fill();
    }
  });
}

export default {
  id: 'temple', name: 'Temple of Heaven',
  alt: 'The Hall of Prayer for Good Harvests at blue hour, floodlit on its marble terraces above a rain-wet courtyard, seen through a red palace gate with studded doors and hanging lanterns',
  frame(a) { const h = Math.max(2.9 / a, 4.6), w = h * a; return { w, h, D: 1.3 * Math.max(w, h), unit: 1, eyeY: -.1 * h }; },

  build(e) {
    const { THREE: T, scene, F, mesh, std, M } = e, { w, h, D, eyeY } = F;
    const yw = eyeY - 1.25, ow = clamp(w * .3, .95, 1.6), yT = h / 2 - .8, ys = yT - ow, Tk = .9, X = w / 2 + 2, yt = h / 2 - .3;
    const HT = 44, hz = D - (HT - 1.25) * D / (yT - .7 - eyeY);      // far enough for the whole hall to stand inside the arch
    const V3 = (x, y, z) => new T.Vector3(x, y, z), r = rng(11);
    const rep = (t, u, v, ox = 0) => { const c = t.clone(); c.wrapS = c.wrapT = T.RepeatWrapping; c.repeat.set(u, v); c.offset.x = ox; c.needsUpdate = true; return c; };
    e.setWater(yw);
    scene.fog = new T.FogExp2(0x101c38, .0022);
    e.post.bloom.value = .13; e.post.exposure.value = 1.08; e.post.vig.value = .5;

    // ---------- sky and light ----------
    const moonDir = V3(-.34 * ow, yT - .5 - eyeY, -D).normalize();
    e.sky({ zen: 0x030817, hor: 0x26478a, gnd: 0x070c16, glow: 0x5c3a4e, glowP: 7, moonDir, moonSize: Math.atan(.11 / D), moonCol: [2.1, 2.05, 1.9], phase: [.72, .3, -.5], cloud: .55, cloudScale: 1.3, halo: .2, cloudCol: 0x0e1730, cloudLit: 0x5a6492, stars: .06, env: .7 });
    e.sun([-.25, .9, .4], 0xa8bcec, 2.1);
    scene.add(new T.HemisphereLight(0x2c477a, 0x0c0d12, 1.05));

    // ---------- the gate wall ----------
    const yb = yw - .25, wallH = yt - yb;
    const beamT = e.fromCanvas(e.grain(e.paint(512, 128, (x, cw, ch) => {
      x.fillStyle = '#17409a'; x.fillRect(0, 0, cw, ch);
      for (let i = 0; i < 2; i++) {
        const x0 = i * 256;
        x.fillStyle = i ? '#17409a' : '#157a58'; x.fillRect(x0, 10, 98, ch - 20);
        x.strokeStyle = '#e8c468'; x.lineWidth = 3; for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(x0 + 14 + k * 26, 12); x.lineTo(x0 + 36 + k * 26, ch / 2); x.lineTo(x0 + 14 + k * 26, ch - 12); x.stroke(); }
        x.fillStyle = i ? '#157a58' : '#17409a'; x.fillRect(x0 + 104, 16, 146, ch - 32); x.strokeStyle = '#f0d890'; x.lineWidth = 2.5; x.strokeRect(x0 + 104, 16, 146, ch - 32);
        x.strokeStyle = '#e0b040'; x.lineWidth = 5; x.beginPath(); x.moveTo(x0 + 118, ch * .62); x.bezierCurveTo(x0 + 140, ch * .2, x0 + 165, ch * .85, x0 + 190, ch * .42); x.bezierCurveTo(x0 + 205, ch * .2, x0 + 225, ch * .5, x0 + 238, ch * .36); x.stroke();
        x.fillStyle = '#b3261a'; x.beginPath(); x.arc(x0 + 177, ch / 2, 7, 0, TAU); x.fill();
      }
      x.fillStyle = '#e0b858'; x.fillRect(0, 0, cw, 7); x.fillRect(0, ch - 7, cw, 7); x.fillStyle = '#0c1a3a'; x.fillRect(0, 7, cw, 3); x.fillRect(0, ch - 10, cw, 3);
    }), .12, 3, 16), { rep: [1, 1] });
    const marbleN = e.normal(e.fbm(128, 8, 4, 12), 128, 128, 1.6, { rep: [6, 1] });
    {
      const sh = new T.Shape(); sh.moveTo(-X, yb); sh.lineTo(X, yb); sh.lineTo(X, yt); sh.lineTo(-X, yt); sh.closePath();
      const ho = new T.Path(); ho.moveTo(ow, yb); ho.lineTo(ow, ys); ho.absarc(0, ys, ow, 0, Math.PI, false); ho.lineTo(-ow, yb); ho.closePath(); sh.holes.push(ho);
      const g = new T.ShapeGeometry(sh, 48), p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + X) / (2 * X), (p.getY(i) - yb) / wallH);
      const cw = 1024, ch = 1024, py = v => (1 - (v - yb) / wallH) * ch, mpp = ch / wallH;
      const plaster = e.grain(e.grain(e.paint(cw, ch, x => {
        x.fillStyle = '#93301f'; x.fillRect(0, 0, cw, ch);
        const rr = rng(41);
        for (let i = 0; i < 46; i++) { x.fillStyle = `rgba(${rr() < .5 ? '205,120,90' : '60,16,12'},${.04 + rr() * .08})`; x.beginPath(); x.ellipse(rr() * cw, rr() * ch, 30 + rr() * 110, 20 + rr() * 70, rr() * 3, 0, TAU); x.fill(); }
        for (let i = 0; i < 60; i++) { const sx = rr() * cw, sw = 3 + rr() * 22, sl = (.25 + rr() * 1.8) * mpp, g2 = x.createLinearGradient(0, py(yt), 0, py(yt) + sl); g2.addColorStop(0, `rgba(38,14,12,${.2 + rr() * .25})`); g2.addColorStop(1, 'rgba(38,14,12,0)'); x.fillStyle = g2; x.fillRect(sx, py(yt), sw, sl); }
        const g2 = x.createLinearGradient(0, py(yb + 1.5), 0, py(yb)); g2.addColorStop(0, 'rgba(30,16,14,0)'); g2.addColorStop(1, 'rgba(30,16,14,.55)'); x.fillStyle = g2; x.fillRect(0, py(yb + 1.5), cw, 1.5 * mpp);
        x.strokeStyle = 'rgba(40,12,10,.4)'; x.lineWidth = 1;
        for (let i = 0; i < 14; i++) { let cx = rr() * cw, cy = rr() * ch; x.beginPath(); x.moveTo(cx, cy); for (let k = 0; k < 8; k++) { cx += (rr() - .5) * 40; cy += 14 + rr() * 30; x.lineTo(cx, cy); } x.stroke(); }
        for (let i = 0; i < 9; i++) { x.fillStyle = `rgba(178,150,130,${.1 + rr() * .14})`; x.beginPath(); x.ellipse(rr() * cw, rr() * ch, 8 + rr() * 26, 6 + rr() * 16, rr() * 3, 0, TAU); x.fill(); }      // patches where the wash has flaked
      }), .15, 5, 4), .08, 9, 32);
      const bump = e.normal(e.fbm(256, 8, 5, 5), 256, 256, 1.8, { rep: [2 * X / 1.4, wallH / 1.4] });
      mesh(g, std({ map: e.fromCanvas(plaster), normalMap: bump, roughness: .88 }));
      // the passage through the wall, and a pale stone moulding around the arch
      const pts = [[ow, yb]]; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI; pts.push([ow * Math.cos(a), ys + ow * Math.sin(a)]); } pts.push([-ow, yb]);
      const pos = [], uvs = [], idx = []; let len = 0;
      pts.forEach((q, i) => { if (i) len += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]); pos.push(q[0], q[1], 0, q[0], q[1], -Tk); uvs.push(len / .9, 0, len / .9, 1); if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
      const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); sg.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2)); sg.setIndex(idx); sg.computeVertexNormals();
      mesh(sg, std({ ...e.blocks({ cols: 2, rows: 3, base: [126, 44, 30], vary: 12, gap: 3, seed: 6, depth: 3, wear: .35 }), roughness: .9, side: T.DoubleSide }));
      const stone = std({ color: 0xbdb9ac, roughness: .65, normalMap: marbleN });
      mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q => V3(q[0], q[1], .02)), false, 'catmullrom', .01), 120, .055, 8), stone);
      mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q => V3(q[0] * 1.12, q[1] > ys ? ys + (q[1] - ys) * 1.12 : q[1], .01)), false, 'catmullrom', .01), 120, .024, 6), stone);
      // a carved marble base either side, the threshold, and a painted beam under the eave
      const pb = e.blocks({ cols: 2, rows: 1, base: [198, 195, 186], vary: 8, gap: 3, seed: 8, depth: 3, wear: .28, rep: [(X - ow) / 1.3, 1] });
      const pm = std({ ...pb, roughness: .65 }), sw = X - ow * 1.14;
      for (const sx of [-1, 1]) {
        const cx = sx * (X + ow * 1.14) / 2;
        mesh(new T.BoxGeometry(sw, .16, .2), stone, { p: [cx, yw + .08, .1] }); mesh(new T.BoxGeometry(sw, .36, .13), pm, { p: [cx, yw + .34, .065] });
        mesh(new T.BoxGeometry(sw, .05, .17), stone, { p: [cx, yw + .185, .085] }); mesh(new T.BoxGeometry(sw, .05, .17), stone, { p: [cx, yw + .495, .085] }); mesh(new T.BoxGeometry(sw, .1, .21), stone, { p: [cx, yw + .57, .105] });
      }
      mesh(new T.BoxGeometry(2 * ow, .16, .22), std({ color: 0x5a160e, roughness: .5 }), { p: [0, yw + .08, -.2] });
      const bt = rep(beamT, Math.round(2 * X / 1.25), 1);
      mesh(new T.BoxGeometry(2 * X, .22, .08), std({ map: bt, roughness: .55, emissive: 0xffffff, emissiveMap: bt, emissiveIntensity: .1 }), { p: [0, yt - .21, .04] });
      mesh(new T.BoxGeometry(2 * X, .035, .1), std({ color: GOLD, roughness: .35, metalness: .9 }), { p: [0, yt - .335, .05] });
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
    const gold = std({ color: 0xd8a548, roughness: .3, metalness: 1, emissive: 0x3a2608, emissiveIntensity: .8 });
    {
      const lw = ow * .98, lh = ys - yw + ow * .2;
      const planks = e.paint(256, 1024, (x, cw, ch) => { x.fillStyle = '#fff'; x.fillRect(0, 0, cw, ch); x.fillStyle = '#000'; for (let i = 0; i <= 5; i++) x.fillRect(i * cw / 5 - 2, 0, 4, ch); x.fillStyle = 'rgba(0,0,0,.25)'; const rr = rng(4); for (let i = 0; i < 90; i++) x.fillRect(rr() * cw, rr() * ch, 1.5, 30 + rr() * 160); });
      const dt = e.fromCanvas(e.grain(e.paint(256, 1024, (x, cw, ch) => {
        x.fillStyle = '#9a2014'; x.fillRect(0, 0, cw, ch);
        const rr = rng(23); for (let i = 0; i < 5; i++) { x.fillStyle = `rgba(${rr() < .5 ? '40,8,6' : '215,80,56'},${.05 + rr() * .09})`; x.fillRect(i * cw / 5, 0, cw / 5, ch); x.fillStyle = 'rgba(30,6,4,.6)'; x.fillRect(i * cw / 5 - 1, 0, 3, ch); }
        for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(50,10,8,${.06 + rr() * .1})`; x.fillRect(rr() * cw, rr() * ch, 1 + rr() * 2, 40 + rr() * 200); }
        const g2 = x.createLinearGradient(0, ch * .78, 0, ch); g2.addColorStop(0, 'rgba(20,8,6,0)'); g2.addColorStop(1, 'rgba(20,8,6,.55)'); x.fillStyle = g2; x.fillRect(0, ch * .78, cw, ch * .22);
      }), .14, 7, 16));
      const doorM = std({ map: dt, normalMap: e.normal(e.field(planks), 256, 1024, 2.5), roughness: .5, metalness: .05 }), studG = new T.SphereGeometry(.028, 12, 6, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2);
      for (const sx of [1, -1]) {
        const g = new T.Group(); g.position.set(sx * ow, yw + .04, .03); g.rotation.y = -sx * 1.3; g.scale.x = sx; scene.add(g);
        mesh(new T.BoxGeometry(lw, lh, .09).translate(lw / 2, lh / 2, 0), doorM, { parent: g });
        const mats = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) mats.push(M(lw * (.1 + i * .8 / 8), lh * (.09 + j * .82 / 8), .045));
        e.inst(studG, gold, mats, null, { parent: g, cast: false });
        const kx = lw * .85, ky = lh * (.09 + 3.5 * .82 / 8);                                          // a lion-mask plate with its ring, between two rows of studs
        mesh(new T.CylinderGeometry(.062, .062, .016, 6).rotateX(Math.PI / 2), gold, { p: [kx, ky, .05], parent: g, cast: false });
        mesh(new T.SphereGeometry(.04, 14, 8).scale(1, 1, .6), gold, { p: [kx, ky, .058], parent: g, cast: false });
        mesh(new T.TorusGeometry(.05, .008, 8, 24), gold, { p: [kx, ky - .05, .078], r: [.25, 0, 0], parent: g, cast: false });
        for (const y of [.015, .985]) mesh(new T.BoxGeometry(lw, .055, .1), gold, { p: [lw / 2, lh * y, .001], parent: g, cast: false });
        mesh(new T.BoxGeometry(.03, lh, .1), gold, { p: [lw - .015, lh / 2, .001], parent: g, cast: false });
      }
    }

    // ---------- palace lanterns, and a lamp in the vault of the gateway ----------
    const lan = [];
    {
      const off = Math.min(w / 2 - .3, ow + .3), sl = .2, bh = .3, br = .13;
      const em = e.canvasTex(256, 128, (x, cw, ch) => {
        const g = x.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, '#c85a1e'); g.addColorStop(.45, '#ffe6b4'); g.addColorStop(1, '#c2501a'); x.fillStyle = g; x.fillRect(0, 0, cw, ch);
        x.strokeStyle = 'rgba(60,14,6,.85)'; x.lineWidth = 5; for (let i = 0; i <= 6; i++) { x.beginPath(); x.moveTo(i * cw / 6, 0); x.lineTo(i * cw / 6, ch); x.stroke(); }
        x.lineWidth = 2; for (let i = 0; i < 6; i++) { const cx = (i + .5) * cw / 6; x.strokeRect(cx - 11, ch * .28, 22, ch * .44); x.beginPath(); x.moveTo(cx, ch * .28); x.lineTo(cx, ch * .72); x.moveTo(cx - 11, ch / 2); x.lineTo(cx + 11, ch / 2); x.stroke(); }
      });
      const body = std({ color: 0x5a2410, emissive: 0xffa040, emissiveMap: em, emissiveIntensity: 2.4, roughness: .6 }), frame = std({ color: 0x2a140c, roughness: .5, metalness: .3 }), cord = std({ color: 0x120a06, roughness: 1 }), tas = std({ color: 0x9a1d10, emissive: 0x4a0d06, roughness: .9 });
      const bg = new T.CylinderGeometry(br, br, bh, 6, 1, true), cg = new T.CylinderGeometry(br * 1.25, br * 1.05, .035, 6), sg = new T.CylinderGeometry(.005, .005, sl, 4), tg = new T.CylinderGeometry(.007, .022, .2, 8), kg = new T.CylinderGeometry(.004, .012, .11, 5);
      for (const sx of [-1, 1]) {
        const g = new T.Group(); g.position.set(sx * off, yt - .1, .34); scene.add(g);
        const add = (geo, mat, x, y, z) => mesh(geo, mat, { p: [x, y, z], parent: g, cast: false, recv: false });
        add(sg, cord, 0, -sl / 2, 0); add(bg, body, 0, -sl - bh / 2, 0); add(cg, frame, 0, -sl, 0); add(cg, frame, 0, -sl - bh, 0); add(tg, tas, 0, -sl - bh - .13, 0);
        for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; add(kg, tas, Math.cos(a) * br * 1.2, -sl - .075, Math.sin(a) * br * 1.2); }
        const L = new T.PointLight(0xffb070, 1.2, 0, 1.7); L.position.y = -sl - bh / 2; g.add(L);
        mesh(new T.BoxGeometry(.03, .03, .36), cord, { p: [sx * off, yt - .09, .18], cast: false });
        lan.push({ g, L, y: -sl - bh / 2 });
      }
    }
    const vault = new T.PointLight(0xffb478, 1.5, 0, 1.8); vault.position.set(0, yT - .3, .45); scene.add(vault);

    // ---------- the wet courtyard, with the paler imperial way down its middle ----------
    const pav = e.blocks({ cols: 2, rows: 3, base: [92, 96, 102], vary: 13, gap: 5, seed: 21, wear: .42, depth: 4 });
    const zf = D + 2, zb = hz - 130;
    const floor = e.mirror({ z: (zf + zb) / 2, w: 640, d: zf - zb, map: pav.map, mapN: pav.normalMap, mapScale: 1 / 3, strength: 1, f0: .06, rough: .07, distort: .014, streak: 2.6, puddle: .8, blur: 2.1, bump: .7, amb: 0x141e30, nScale: .5, sunK: .35, band: 4.5, bandCol: [1.3, 1.27, 1.2] });
    floor.userData.u.plPos.value[2].copy(vault.position); floor.userData.u.plCol.value[2].setRGB(2.6, 1.5, .8);

    // ---------- the hall ----------
    const G = new T.Group(); G.position.set(0, yw, hz); scene.add(G);
    const ring = (rb, rt, y0, y1, mat, o = {}) => mesh(new T.CylinderGeometry(rt, rb, y1 - y0, 96, 1, true), mat, { p: [0, (y0 + y1) / 2, 0], parent: G, ...o });
    const front = a => Math.cos(a) > -.12;                                   // only what faces the gate is ever seen
    const Rs = [45, 39.5, 34], DIRS = [0, Math.PI / 2, -Math.PI / 2];
    {
      // --- three tiers of white marble: moulded walls stained by rain, balustrades, dragon-head spouts ---
      const tw = 512, mY = v => (1 - v / 2) * tw;
      const tierC = e.grain(e.grain(e.paint(tw, tw, x => {
        x.fillStyle = '#b9b5a8'; x.fillRect(0, 0, tw, tw);
        const rr = rng(5), sh = (a, b, c0, c1) => { const g = x.createLinearGradient(0, mY(a), 0, mY(b)); g.addColorStop(0, c0); g.addColorStop(1, c1); x.fillStyle = g; x.fillRect(0, mY(a), tw, mY(b) - mY(a)); };
        sh(1.74, 1.1, 'rgba(34,33,32,.8)', 'rgba(34,33,32,0)'); sh(2, 1.74, 'rgba(255,255,250,.3)', 'rgba(255,255,250,.1)');
        sh(.52, .3, 'rgba(40,38,36,0)', 'rgba(40,38,36,.45)'); sh(.7, 0, 'rgba(56,58,50,0)', 'rgba(56,58,50,.6)');
        x.fillStyle = 'rgba(40,38,34,.5)'; for (const v of [1.74, 1.52, 1.42, .52, .3, .22]) x.fillRect(0, mY(v) - 1, tw, 2.5);
        for (const [a, b, o] of [[2, 1.74, 0], [1.42, .52, .5], [.22, 0, .25]]) for (let i = 0; i < 2; i++) x.fillRect((i + o) * tw / 2 % tw - 1, mY(a), 2.5, mY(b) - mY(a));
        for (let i = 0; i < 2; i++) { x.strokeStyle = 'rgba(70,66,58,.4)'; x.lineWidth = 2; x.strokeRect(((i + .5) * tw / 2 + 22) % tw, mY(1.3), tw / 2 - 44, mY(.64) - mY(1.3)); }
        for (let i = 0; i < 34; i++) { const sx = rr() * tw, sw = 2 + rr() * 12, top = rr() < .6 ? 1.74 : 2, sl = (.3 + rr() * 1.3) * tw / 2, g = x.createLinearGradient(0, mY(top), 0, mY(top) + sl); g.addColorStop(0, `rgba(44,48,40,${.14 + rr() * .3})`); g.addColorStop(1, 'rgba(44,48,40,0)'); x.fillStyle = g; x.fillRect(sx, mY(top), sw, sl); }
        for (let i = 0; i < 16; i++) { x.fillStyle = `rgba(70,84,60,${.06 + rr() * .1})`; x.beginPath(); x.ellipse(rr() * tw, mY(rr() * rr() * .7), 14 + rr() * 40, 6 + rr() * 16, 0, 0, TAU); x.fill(); }
      }), .1, 3, 8), .06, 4, 32);
      const tierH = e.paint(tw, tw, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, tw, tw); x.fillStyle = '#000'; for (const [a, b, o] of [[2, 1.74, 0], [1.42, .52, .5], [.22, 0, .25]]) for (let i = 0; i < 2; i++) x.fillRect((i + o) * tw / 2 % tw - 2, mY(a), 4, mY(b) - mY(a)); x.strokeStyle = '#999'; x.lineWidth = 4; for (let i = 0; i < 2; i++) x.strokeRect(((i + .5) * tw / 2 + 22) % tw, mY(1.3), tw / 2 - 44, mY(.64) - mY(1.3)); });
      const tierT = e.fromCanvas(tierC, { rep: [1, 1] }), tierN = e.normal(e.field(e.grain(tierH, .2, 6, 32)), tw, tw, 2.5, { rep: [1, 1] });
      const lip = std({ color: 0xcfccc0, roughness: .6 }), marble = std({ color: 0xe2ded2, roughness: .5, normalMap: marbleN }), posts = [], panels = [], spouts = [], steps = [], slopes = [], ramps = [];
      const bud = [[0, 0], [.1, 0], [.125, .05], [.085, .11], [.115, .2], [.1, .31], [.04, .37], [0, .38]].map(p => new T.Vector2(p[0], p[1]));
      const postG = e.merge([[new T.BoxGeometry(.2, 1.1, .2), M(0, .55, 0)], [new T.BoxGeometry(.26, .06, .26), M(0, 1.1, 0)], [new T.LatheGeometry(bud, 8), M(0, 1.12, 0)]]);
      const panelG = e.merge([[new T.BoxGeometry(1, .1, .14), M(0, .98, 0)], [new T.BoxGeometry(1, .5, .08), M(0, .29, 0)], [new T.BoxGeometry(.1, .4, .1), M(-.25, .73, 0)], [new T.BoxGeometry(.1, .4, .1), M(.25, .73, 0)]]);
      Rs.forEach((R, i) => {
        const y0 = i * 2, Rb = R + .32, n = Math.round(TAU * Rb / 1.75), ca = Math.cos(Math.PI / n);
        const prof = [[R + .55, 0], [R + .55, .22], [R + .42, .3], [R + .42, .42], [R + .3, .52], [R + .3, 1.42], [R + .42, 1.52], [R + .42, 1.66], [R + .55, 1.74], [R + .55, 2]].map(p => new T.Vector2(p[0], p[1]));
        const tg = new T.LatheGeometry(prof, 144), tp = tg.attributes.position, tu = tg.attributes.uv, reps = Math.round(TAU * R / 2.4);
        for (let k = 0; k < tp.count; k++) tu.setY(k, tp.getY(k) / 2);
        mesh(tg, std({ map: rep(tierT, reps, 1), normalMap: rep(tierN, reps, 1), roughness: .7 }), { p: [0, y0, 0], parent: G });
        mesh(new T.RingGeometry(R - 6.5, R + .55, 96, 1).rotateX(-Math.PI / 2), lip, { p: [0, y0 + 2, 0], parent: G });
        const open = a => DIRS.some(d => Math.cos(a - d) > 0 && Math.abs(Math.sin(a - d)) * Rb < 5);
        for (let k = 0; k < n; k++) {
          const a = k / n * TAU, am = (k + .5) / n * TAU; if (!front(a)) continue;
          if (!open(a)) { posts.push(M(Math.sin(a) * Rb, y0 + 2, Math.cos(a) * Rb, 0, a, 0)); spouts.push(M(Math.sin(a) * (R + .8), y0 + 1.62, Math.cos(a) * (R + .8), 0, a, 0)); }
          if (!open(a) && !open((k + 1) / n * TAU)) panels.push(M(Math.sin(am) * Rb * ca, y0 + 2, Math.cos(am) * Rb * ca, 0, am, 0, 2 * Rb * Math.sin(Math.PI / n) - .2, 1, 1));
        }
        // stairs to the south, east and west: nine risers each, a carved ramp up the middle, balustrades running down the sides
        const run = 9 * .4, sl = Math.hypot(run, 2), sa = Math.atan2(2, run);
        for (const d of DIRS) {
          const rot = new T.Matrix4().makeRotationY(d), put = (list, m) => list.push(rot.clone().multiply(m));
          for (let k = 0; k < 9; k++) put(steps, M(0, y0 + (k + .5) * 2 / 9, R + .55 + (8 - k + .5) * .4, 0, 0, 0, 9.4, 2 / 9, .4));
          put(ramps, M(0, y0 + 1.04, R + .55 + run / 2, sa, 0, 0, 3, .12, sl));
          for (const sx of [-1, 1]) {
            put(slopes, M(sx * 4.85, y0 + 1 + .98, R + .55 + run / 2, sa, 0, 0, .14, .1, sl)); put(slopes, M(sx * 4.85, y0 + 1 + .32, R + .55 + run / 2, sa, 0, 0, .08, .55, sl)); put(slopes, M(sx * 4.85, y0 + .55, R + .55 + run / 2 + .2, sa, 0, 0, .3, 1.1, sl * .92));
            for (let k = 0; k < 4; k++) { const t = k / 3; put(posts, M(sx * 4.85, y0 + 2 - t * 2, R + .45 + t * (run + .1), 0, 0, 0)); }
          }
        }
      });
      e.inst(postG, marble, posts, null, { parent: G, cast: false }); e.inst(panelG, marble, panels, null, { parent: G, cast: false });
      e.inst(new T.BoxGeometry(.16, .16, .62), marble, spouts, null, { parent: G, cast: false });
      const stepT = e.fromCanvas(e.grain(e.paint(256, 64, (x, cw, ch) => { const g = x.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, '#d8d4c8'); g.addColorStop(.55, '#b4b0a4'); g.addColorStop(1, '#5a5850'); x.fillStyle = g; x.fillRect(0, 0, cw, ch); x.fillStyle = 'rgba(50,48,44,.5)'; for (let i = 0; i < 6; i++) x.fillRect(i * cw / 6, 0, 2, ch); }), .12, 15, 16));
      e.inst(new T.BoxGeometry(1, 1, 1), std({ map: stepT, roughness: .7 }), steps, null, { parent: G });
      e.inst(new T.BoxGeometry(1, 1, 1), marble, slopes, null, { parent: G, cast: false });
      // the ramp is carved with clouds and dragons; here a swirl of relief
      const swirl = e.fbm(256, 3, 4, 61), rampN = e.normal(Float32Array.from(swirl, v => .5 + .5 * Math.sin(v * 22)), 256, 256, 1.1, { rep: [1, 1.4] });
      e.inst(new T.BoxGeometry(1, 1, 1), std({ color: 0xc4c0b2, roughness: .6, normalMap: rampN }), ramps, null, { parent: G, cast: false });

      // --- painted woodwork ---
      const lattice = (x, em, px, py, pw, ph) => {
        const g = x.createLinearGradient(0, py, 0, py + ph); g.addColorStop(0, em ? '#a85c1c' : '#b98c40'); g.addColorStop(1, em ? '#ff9a38' : '#d2a24c'); x.fillStyle = g; x.fillRect(px, py, pw, ph);
        x.save(); x.beginPath(); x.rect(px, py, pw, ph); x.clip(); x.strokeStyle = em ? '#1c0603' : '#5c140c'; x.lineWidth = 2.2; x.beginPath();
        for (let k = -ph; k < pw + ph; k += 9) { x.moveTo(px + k, py); x.lineTo(px + k + ph, py + ph); x.moveTo(px + k + ph, py); x.lineTo(px + k, py + ph); }
        x.stroke(); x.restore();
        if (!em) { x.strokeStyle = '#d0a84c'; x.lineWidth = 2; x.strokeRect(px, py, pw, ph); }
      };
      const under = (x, cw, d) => { const g = x.createLinearGradient(0, 0, 0, d); g.addColorStop(0, 'rgba(18,4,2,.6)'); g.addColorStop(1, 'rgba(18,4,2,0)'); x.fillStyle = g; x.fillRect(0, 0, cw, d); };
      // one bay of the ground storey: four door leaves, lattice above solid skirt panels, under a row of lattice lights
      const bay = em => e.fromCanvas(e.grain(e.paint(512, 512, (x, cw, ch) => {
        x.fillStyle = em ? '#000' : '#7c1c11'; x.fillRect(0, 0, cw, ch);
        for (let i = 0; i < 4; i++) {
          const px = 34 + i * 111, pw = 105;
          if (!em) { x.fillStyle = '#5a120b'; x.fillRect(px, 70, pw, 420); x.fillStyle = '#8f2014'; x.fillRect(px + 7, 345, pw - 14, 134); x.strokeStyle = '#c9a24e'; x.lineWidth = 2.5; x.strokeRect(px + 14, 354, pw - 28, 116); x.fillStyle = '#d8b050'; x.beginPath(); x.arc(px + pw / 2, 412, 13, 0, TAU); x.fill(); x.fillStyle = '#c9a24e'; x.fillRect(px + 7, 334, pw - 14, 5); }
          lattice(x, em, px + 8, 82, pw - 16, 246); lattice(x, em, px + 8, 12, pw - 16, 44);
        }
        if (!em) { x.fillStyle = '#c9a24e'; x.fillRect(0, 62, cw, 4); x.fillStyle = '#8d8a80'; x.fillRect(0, 492, cw, 20); under(x, cw, 110); }
      }), em ? 0 : .1, 13, 16), { rep: [1, 1] });
      const win = em => e.fromCanvas(e.paint(256, 128, (x, cw, ch) => {
        x.fillStyle = em ? '#000' : '#7c1c11'; x.fillRect(0, 0, cw, ch);
        for (let i = 0; i < 2; i++) { if (!em) { x.fillStyle = '#5a120b'; x.fillRect(12 + i * 122, 20, 110, 96); } lattice(x, em, 18 + i * 122, 26, 98, 84); }
        if (!em) under(x, cw, 46);
      }), { rep: [1, 1] });
      const bayT = bay(false), bayE = bay(true), winT = win(false), winE = win(true);
      const raftT = e.canvasTex(64, 64, (x, cw, ch) => { x.fillStyle = '#3a100b'; x.fillRect(0, 0, cw, ch); x.fillStyle = '#17684e'; x.fillRect(16, 0, 32, ch); x.fillStyle = '#1f8a66'; x.fillRect(22, 0, 20, ch); x.fillStyle = '#e0b858'; x.fillRect(16, ch - 12, 32, 12); x.fillStyle = '#17409a'; x.fillRect(16, ch - 18, 32, 5); }, { rep: [1, 1] });
      const wood = (map, em, k, u, ox = 0) => std({ map: rep(map, u, 1, ox), emissive: 0xffffff, emissiveMap: rep(em, u, 1, ox), emissiveIntensity: k, roughness: .5 });
      const tileB = e.tiles({ base: [40, 72, 165], seed: 6, sheen: .1, depth: 7 }), roofM = std({ ...tileB, roughness: .3, metalness: .35, side: T.DoubleSide, emissive: 0x16306e, emissiveMap: tileB.map, emissiveIntensity: .16 });
      const trim = std({ color: 0xcaa24a, roughness: .35, metalness: .9, emissive: 0x4a3410, emissiveIntensity: .7 }), red = std({ color: 0x8c1c12, roughness: .35, emissive: 0x2a0704, emissiveIntensity: .5 }), dark = std({ color: 0x2a0c08, roughness: .9 });
      // a bracket set: three tiers of bow arms stepping out from the wall, each carrying bearing blocks
      const dou = (ca, cb) => {
        const P = [[new T.BoxGeometry(.36, .22, .3), M(0, .11, .17), cb]];
        for (let j = 0; j < 3; j++) {
          const z = .16 + j * .38, y = .32 + j * .46, L = .72 + j * .22;
          P.push([new T.BoxGeometry(L, .15, .14), M(0, y, z), ca], [new T.BoxGeometry(L, .035, .012), M(0, y + .03, z + .075), GOLD], [new T.BoxGeometry(.15, .17, .5), M(0, y - .04, z - .05), ca]);
          for (const sx of [-1, 0, 1]) P.push([new T.BoxGeometry(.2, .13, .2), M(sx * (L / 2 - .1), y + .14, z), cb]);
        }
        return e.merge(P);
      };
      const douG = [dou(BLUE, GREEN), dou(GREEN, BLUE)], douM = [[], []], caps = [], tileEnd = new T.CylinderGeometry(.12, .12, .09, 8).rotateX(Math.PI / 2);
      let roofTop = 0;
      const tier = (rw, y0, eY, r0, r1, rh, p, wallM, colR) => {
        const yA = eY - 1.6, yB = eY - .72, nb = Math.round(TAU * (rw + .7) / 1.3), nt = Math.round(TAU * r0 / .56);
        ring(rw, rw, y0, yA, wallM);
        const bt = rep(beamT, Math.round(TAU * rw / 4.2), 1); ring(rw + .17, rw + .17, yA, yB, std({ map: bt, emissive: 0xffffff, emissiveMap: bt, emissiveIntensity: .22, roughness: .5 }), { cast: false });
        ring(rw + .19, rw + .19, yA - .09, yA, trim, { cast: false });
        ring(rw + .1, rw + .1, yB, eY + .95, dark, { cast: false });
        for (let k = 0; k < nb; k++) { const a = (k + .5) / nb * TAU; if (front(a)) douM[k % 2].push(M(Math.sin(a) * (rw + .1), yB + .02, Math.cos(a) * (rw + .1), 0, a, 0)); }
        const st = rep(raftT, Math.round(TAU * r0 / .42), 1);
        ring(r0 - .04, rw + 1.3, eY - .02, eY + .95, std({ map: st, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: .18, roughness: .6, side: T.DoubleSide }), { cast: false });
        mesh(e.roof({ round: true, n: 96, r0, r1, h: rh, p, seg: 10, tile: .56, tileLen: .8 }), roofM, { p: [0, eY, 0], parent: G });
        mesh(new T.TorusGeometry(r0 - .02, .07, 6, 128).rotateX(Math.PI / 2), trim, { p: [0, eY - .06, 0], parent: G, cast: false });
        for (let k = 0; k < nt; k++) { const a = (k + .5) / nt * TAU; if (front(a)) caps.push(M(Math.sin(a) * (r0 + .02), eY + .1, Math.cos(a) * (r0 + .02), 0, a, 0)); }
        const cols = [], bases = []; for (let k = 0; k < 12; k++) { const a = (k + .5) / 12 * TAU; if (!front(a)) continue; cols.push(M(Math.sin(a) * (rw + .12), (y0 + yA) / 2, Math.cos(a) * (rw + .12), 0, 0, 0, colR, yA - y0, colR)); bases.push(M(Math.sin(a) * (rw + .12), y0 + .12, Math.cos(a) * (rw + .12), 0, 0, 0, colR * 1.35, .24, colR * 1.35)); }
        e.inst(new T.CylinderGeometry(.95, 1, 1, 16), red, cols, null, { parent: G });
        if (colR > .4) e.inst(new T.CylinderGeometry(.9, 1, 1, 16), lip, bases, null, { parent: G });
        roofTop = eY + rh;
      };
      ring(12.9, 12.7, 6, 6.42, lip);
      tier(11.6, 6.4, 15.3, 17.2, 9.9, 4.3, 1.7, wood(bayT, bayE, .4, 12, .5), .45);
      tier(9.6, 19.2, 23.4, 13.9, 7.9, 3.7, 1.7, wood(winT, winE, .45, 12, .5), .3);
      tier(7.6, 26.7, 31, 11.3, .5, 9.2, 1.45, wood(winT, winE, .45, 12, .5), .26);
      douG.forEach((g, i) => e.inst(g, std({ vertexColors: true, roughness: .55, emissive: 0x0c1830, emissiveIntensity: .5 }), douM[i], null, { parent: G, cast: false }));
      e.inst(tileEnd, std({ color: 0x3058b8, roughness: .3, metalness: .4, emissive: 0x0a1840 }), caps, null, { parent: G, cast: false });
      // the gilded finial on its lotus collar
      const fin = [[0, 0], [1.3, 0], [1.42, .22], [1.0, .55], [.78, .9], [1.0, 1.25], [1.22, 1.75], [1.0, 2.35], [.55, 2.95], [.22, 3.55], [.08, 3.95], [0, 4]].map(p => new T.Vector2(p[0], p[1]));
      const gilt = std({ color: 0xe0b050, roughness: .25, metalness: 1, emissive: 0x7a5412, emissiveIntensity: .8 });
      mesh(new T.LatheGeometry(fin, 32), gilt, { p: [0, roofTop - .2, 0], parent: G });
      mesh(new T.TorusGeometry(1.25, .16, 8, 32).rotateX(Math.PI / 2), gilt, { p: [0, roofTop - .1, 0], parent: G, cast: false });
      // floodlights: one close under the eaves on the left, one far out in the courtyard for the terraces and stairs
      const spot = (c, I, pos, tgt, ang) => { const L = new T.SpotLight(c, I, 0, ang, 1, 1); L.position.set(...pos); L.target.position.set(...tgt); G.add(L, L.target); };
      spot(0xffb070, 105, [-22, 6.6, 27], [1, 17, 0], .8);
      spot(0xffc690, 85, [30, 2.5, 104], [0, 9, 12], .5);
    }
    // the name board between the upper eaves
    const pc = e.paint(128, 256, () => {}), drawP = () => {
      const x = pc.getContext('2d'); x.fillStyle = '#12357c'; x.fillRect(0, 0, 128, 256);
      x.strokeStyle = '#e0b858'; x.lineWidth = 12; x.strokeRect(6, 6, 116, 244); x.strokeStyle = '#8a6a22'; x.lineWidth = 2; x.strokeRect(14, 14, 100, 228); x.strokeRect(2, 2, 124, 252);
      x.font = `64px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; ['祈', '年', '殿'].forEach((c, i) => { x.fillStyle = '#0a1c48'; x.fillText(c, 66, 56 + i * 73); x.fillStyle = '#f2cf78'; x.fillText(c, 64, 54 + i * 73); });
    };
    drawP(); const pt = e.fromCanvas(pc);
    mesh(new T.BoxGeometry(2.15, 3.95, .16), std({ color: 0x9a7628, roughness: .4, metalness: .8 }), { p: [0, 28.2, 9.42], r: [.2, 0, 0], parent: G, cast: false });
    mesh(new T.PlaneGeometry(1.95, 3.75), std({ map: pt, emissive: 0xffffff, emissiveMap: pt, emissiveIntensity: .75, roughness: .5 }), { p: [0, 28.2, 9.52], r: [.2, 0, 0], parent: G, cast: false });

    // ---------- the courtyard: lamps along the way, old cypresses, the precinct wall, low mist ----------
    const mist = [];
    {
      const posts = [], globes = [], caps = [];
      for (let z = -12; z > hz + 62; z -= 16) for (const sx of [-1, 1]) { posts.push(M(sx * 6.4, yw + 1.3, z, 0, 0, 0, 1, 2.6, 1)); globes.push(M(sx * 6.4, yw + 2.78, z)); caps.push(M(sx * 6.4, yw + 3.02, z)); }
      const iron = std({ color: 0x14161a, roughness: .5, metalness: .6 });
      e.inst(new T.CylinderGeometry(.05, .08, 1, 8), iron, posts); e.inst(new T.ConeGeometry(.3, .2, 6), iron, caps, null, { cast: false });
      e.inst(new T.CylinderGeometry(.2, .15, .36, 6), std({ color: 0x402410, emissive: 0xffb060, emissiveIntensity: 4.2 }), globes, null, { cast: false });
      const ms = [3, 8, 14, 21].map(s => new T.MeshBasicMaterial({ map: e.fromCanvas(cypress(e, s)), alphaTest: .4, alphaToCoverage: true, color: 0xb4b2bc, side: T.DoubleSide })), pg = new T.PlaneGeometry(1, 2).translate(0, 1, 0);
      const tree = (x, z, s, k) => { mesh(pg, ms[k], { p: [x, yw - .1, z], s: [r() < .5 ? s : -s, s, 1], cast: false, recv: false }); };
      for (let i = 0; i < 70; i++) { const a = r() * TAU, d = 58 + r() * 60, x = Math.sin(a) * d, z = Math.cos(a) * d; if (z > 30 && Math.abs(x) < 60) continue; tree(x, hz + z, 9 + r() * 4, i % 4); }
      for (let i = 0; i < 44; i++) { const side = i % 2 ? 1 : -1; tree(side * (20 + r() * 50), -18 - r() * (Math.abs(hz) - 80), 6 + r() * 4, i % 4); }
      const wallM = std({ color: 0x6a1c12, roughness: .9 }), capM = std({ color: 0x1b3676, roughness: .4, metalness: .3 });
      mesh(new T.BoxGeometry(520, 5, 1.5), wallM, { p: [0, yw + 2.5, hz - 124], cast: false }); mesh(new T.BoxGeometry(520, .7, 2.6), capM, { p: [0, yw + 5.3, hz - 124], cast: false });
      for (const sx of [-1, 1]) { mesh(new T.BoxGeometry(1.5, 5, 400), wallM, { p: [sx * 128, yw + 2.5, hz + 60], cast: false }); mesh(new T.BoxGeometry(2.6, .7, 400), capM, { p: [sx * 128, yw + 5.3, hz + 60], cast: false }); }
      const mt = e.glowTex([[0, 'rgba(190,160,140,1)'], [.5, 'rgba(170,150,150,.4)'], [1, 'rgba(150,150,170,0)']]);
      for (const [x, z, sx, sy, op, sp] of [[-14, hz + 64, 120, 5, .1, .2], [20, hz + 90, 150, 4, .08, -.15], [0, hz * .45, 90, 2.4, .06, .12]]) { const m = mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: mt, transparent: true, opacity: op, depthWrite: false, fog: false }), { p: [x, yw + sy * .42, z], s: [sx, sy, 1], cast: false, recv: false, order: 5 }); mist.push({ m, x, sp }); }
    }

    // ---------- a light fall of snow ----------
    const sn = [e.points(260, { add: false, order: 40, soft: .7 }), e.points(34, { add: false, order: 60, soft: .85 })], sb = [[], []], rs = rng(91);
    for (let i = 0; i < 260; i++) { const z = -1 - Math.pow(rs(), 1.5) * 70, k = (D - z) / D; sb[0].push({ x: (rs() * 2 - 1) * (ow + .7) * k * 1.3, y: rs(), z, k, sp: .4 + rs() * .5, a: .2 + rs() * .5, p: rs() * TAU, s: .014 + rs() * .02 + (-z) * .0005 }); }
    for (let i = 0; i < 34; i++) { const z = .3 + rs() * 3.2, k = (D - z) / D; sb[1].push({ x: (rs() - .5) * w * k * 1.1, y: rs(), z, k, sp: .3 + rs() * .3, a: .06 + rs() * .1, p: rs() * TAU, s: .008 + rs() * .01 }); }

    return {
      fonts() { drawP(); pt.needsUpdate = true; },
      update(t, dt, inp) {
        lan.forEach((l, i) => {
          const st = inp.lan[i]; l.g.rotation.z = st.ph;
          const fk = .9 + .1 * Math.sin(t * 8 + i * 4) * Math.sin(t * 4.3 + i); l.L.intensity = 1.2 * fk;
          const u = floor.userData.u, wp = l.g.localToWorld(V3(0, l.y, 0)); u.plPos.value[i].copy(wp); u.plCol.value[i].setRGB(4.6 * fk, 2.4 * fk, 1.1 * fk);
        });
        for (const m of mist) m.m.position.x = m.x + Math.sin(t * .05 * m.sp + m.x) * 8;
        sn.forEach((P, k) => {
          P.obj.visible = inp.particles; if (!inp.particles) return;
          sb[k].forEach((b, i) => {
            const H = h * b.k + 1, top = eyeY + (h / 2 - eyeY) * b.k + .5, y = top - ((b.y * H + t * b.sp) % H);
            P.pos[i * 3] = b.x + b.a * Math.sin(t * .5 * b.sp + b.p) + (k ? inp.ix * .06 : 0); P.pos[i * 3 + 1] = Math.max(y, yw + .02); P.pos[i * 3 + 2] = b.z;
            const c = k ? .55 : .9; P.col[i * 3] = c; P.col[i * 3 + 1] = c; P.col[i * 3 + 2] = c * 1.05; P.size[i] = y < yw ? 0 : b.s;
          });
          P.flush();
        });
      },
    };
  },
};
