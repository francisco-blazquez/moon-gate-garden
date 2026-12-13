// Moon gate garden: a whitewashed wall with a round gate at the glass, lanterns and bamboo in front of it,
// and behind it a pond with lotus, a stone bridge, a pavilion, a pagoda on a hill and karst peaks under the moon.
import { TAU, clamp, rng } from '../engine.js';

const FONT = '"Ma Shan Zheng","STKaiti","KaiTi","Kaiti SC",serif';

function treeCanvas(e, seed, kind) {
  return e.paint(512, 512, x => {
    const r = rng(seed), tips = []; x.lineCap = 'round';
    const branch = (px, py, a, len, wd, depth) => {
      const nx = px + Math.cos(a) * len, ny = py + Math.sin(a) * len;
      x.strokeStyle = '#0a0c0a'; x.lineWidth = wd; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo((px + nx) / 2 + (r() - .5) * len * .3, (py + ny) / 2, nx, ny); x.stroke();
      if (depth <= 0) { tips.push([nx, ny]); return; }
      const k = 2 + (r() < .45 ? 1 : 0);
      for (let i = 0; i < k; i++) branch(nx, ny, a + (r() - .5) * (kind === 'willow' ? 1.9 : 1.5), len * (.6 + r() * .22), wd * .6, depth - 1);
      if (depth < 3) tips.push([nx, ny]);
    };
    branch(256, 512, -Math.PI / 2 + (r() - .5) * .3, kind === 'willow' ? 150 : 125 + r() * 40, kind === 'willow' ? 15 : 17, 4);
    if (kind === 'willow') {
      for (const [tx, ty] of tips) for (let i = 0; i < 7; i++) {
        let px = tx + (r() - .5) * 30, py = ty; const len = 90 + r() * 170, sway = (r() - .5) * 26, lit = r();
        x.strokeStyle = `rgba(${22 + lit * 22 | 0},${40 + lit * 34 | 0},${26 + lit * 14 | 0},.9)`; x.lineWidth = 1.6;
        x.beginPath(); x.moveTo(px, py); x.bezierCurveTo(px + sway * .3, py + len * .3, px + sway, py + len * .7, px + sway * .8, py + len); x.stroke();
        for (let k = 0; k < 14; k++) { const t = k / 14, lx = px + sway * t * t, ly = py + len * t; x.fillStyle = x.strokeStyle; x.beginPath(); x.ellipse(lx + (r() - .5) * 5, ly, 1.6, 4.5, (r() - .5), 0, TAU); x.fill(); }
      }
    } else {
      for (const [tx, ty] of tips) for (let i = 0; i < 30; i++) {
        const a = r() * TAU, d = Math.sqrt(r()) * 48, lx = tx + Math.cos(a) * d, ly = ty + Math.sin(a) * d * .7, lit = clamp(.45 - (lx - tx) / 90 - (ly - ty) / 60 + (r() - .5) * .5);
        x.fillStyle = `rgb(${9 + lit * 24 | 0},${20 + lit * 40 | 0},${16 + lit * 28 | 0})`; x.beginPath(); x.ellipse(lx, ly, 5 + r() * 7, 3 + r() * 4, r() * 3, 0, TAU); x.fill();
      }
    }
  });
}

function pineCanvas(e) {
  return e.paint(1024, 512, x => {
    const s = 2.3, bx = 800, by = 500, P = (a, b) => [bx + a * s, by + b * s];
    x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#0a0f0d';
    const limb = (pts, w0, w1) => { for (let i = 1; i < pts.length; i++) { const a = P(...pts[i - 1]), b = P(...pts[i]); x.lineWidth = (w0 + (w1 - w0) * i / (pts.length - 1)) * s; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); } };
    limb([[0, 40], [-6, -14], [-26, -36], [-64, -42], [-112, -38], [-160, -50], [-214, -46], [-270, -56]], 13, 3);
    limb([[-26, -36], [-14, -62], [12, -80]], 7, 3); limb([[-112, -38], [-128, -70]], 5, 2); limb([[-6, -14], [28, -30], [44, -42]], 6, 2.5); limb([[-214, -46], [-236, -78]], 4, 2);
    for (const [a, b, w, hh] of [[-272, -60, 60, 17], [-220, -52, 56, 16], [-160, -64, 64, 19], [-86, -56, 54, 17], [-128, -84, 42, 13], [12, -86, 48, 15], [42, -48, 54, 17], [-36, -74, 38, 12], [-238, -84, 40, 12]]) {
      const [c0, c1] = P(a, b), ww = w * s, hs = hh * s, r = rng(1000 + a * 7 - b), pts = [];
      for (let i = 0; i < 13; i++) { const u = (i / 12 - .5) * ww * .9, lift = (1 - ((i / 12 - .5) * 2) ** 2) * hs * .45; pts.push([c0 + u, c1 - lift * (.6 + r() * .5)]); }
      x.fillStyle = '#07100c'; for (const [px, py] of pts) { x.beginPath(); x.ellipse(px, py, ww * (.09 + r() * .05), hs * (.32 + r() * .12), 0, 0, TAU); x.fill(); }
      x.beginPath(); x.ellipse(c0, c1 + hs * .05, ww * .48, hs * .3, 0, 0, TAU); x.fill();
      for (const [px, py] of pts) for (let j = 0; j < 12; j++) { const t = Math.PI * (1.02 + r() * .96), l = (4 + r() * 6) * s, sx = px + Math.cos(t) * ww * .07, sy = py + Math.sin(t) * hs * .3; x.strokeStyle = j < 7 ? '#07100c' : 'rgba(58,96,80,.7)'; x.lineWidth = j < 7 ? 2.4 : 1.4; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + Math.cos(t) * l, sy + Math.sin(t) * l); x.stroke(); }
    }
  });
}

// a row of karst towers fading into haze at the base
function peaksCanvas(e, seed, top, base, haze, count, hmin, hmax) {
  return e.grain(e.paint(2048, 256, (x, w, h) => {
    const r = rng(seed), pk = []; for (let i = 0; i < count; i++) pk.push([(i + .2 + r() * .6) / count, .018 + r() * .02, hmin + r() * (hmax - hmin)]);
    x.beginPath(); x.moveTo(0, h);
    for (let i = 0; i <= w; i += 2) { const u = i / w; let y = .06; for (const [c, ww, hh] of pk) { const t = (u - c) / ww; if (Math.abs(t) < 1) y = Math.max(y, hh * Math.pow(1 - t * t, .42) * (1 + .03 * Math.sin(i * .37 + c * 90))); } x.lineTo(i, h - y * h); }
    x.lineTo(w, h); x.closePath();
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(.75, base); g.addColorStop(1, haze); x.fillStyle = g; x.fill();
  }), .1, seed, 32);
}

export default {
  id: 'garden', name: 'Moon gate garden',
  alt: 'A night garden seen through a round moon gate: lanterns on a white wall, bamboo, a pond with a stone bridge and a pavilion under a full moon',
  frame(a) { const R = 1.2, h = R / Math.min(a * .44, .34), w = h * a; return { w, h, D: 1.3 * Math.max(w, h), unit: R }; },

  build(e) {
    const { THREE: T, scene, F, mesh, std, M } = e, { w, h, D } = F, R = 1.2, Tk = .84;
    const gy = -.03 * h, yw = (gy - R) * (D + Tk) / D * 1.04, yt = h / 2 - Math.max(.3, (.53 * h - R) * .42), X = w / 2 + 1.8;
    const r = rng(7), V3 = (x, y, z) => new T.Vector3(x, y, z);
    e.setWater(yw);
    scene.fog = new T.FogExp2(0x15232d, .0026);
    e.post.bloom.value = .11; e.post.exposure.value = 1.05; e.post.vig.value = .5;

    // ---------- sky and light ----------
    const moonDir = V3(-.3 * R, gy + .74 * R, -D).normalize();
    e.sky({ zen: 0x01030a, hor: 0x1a2a36, gnd: 0x0a1016, glow: 0x16242e, glowP: 5, moonDir, moonSize: Math.atan(.15 * R / D), moonCol: [2.6, 2.45, 2.05], cloud: .44, cloudCol: 0x0c141b, cloudLit: 0x3c4852, stars: .07, env: .55 });
    e.sun([-.55, .62, -.5], 0xa9c0de, .75, { center: [0, 2, -30], size: 42, dist: 100 });
    scene.add(new T.HemisphereLight(0x3a516a, 0x0b0e0d, 1));
    const fill = new T.DirectionalLight(0x8ea6c8, .5); fill.position.set(-.35, .5, 1); scene.add(fill);   // cool bounce light on what faces the viewer

    // ---------- the wall ----------
    const yb = yw - .25, wallH = yt - yb;
    {
      const sh = new T.Shape(); sh.moveTo(-X, yb); sh.lineTo(X, yb); sh.lineTo(X, yt); sh.lineTo(-X, yt); sh.closePath();
      const ho = new T.Path(); ho.absarc(0, gy, R, 0, TAU, true); sh.holes.push(ho);
      const g = new T.ShapeGeometry(sh, 96), p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + X) / (2 * X), (p.getY(i) - yb) / wallH);
      const cw = 1024, ch = 1024, px = v => (v + X) / (2 * X) * cw, py = v => (1 - (v - yb) / wallH) * ch, mpp = ch / wallH;
      const plaster = e.grain(e.grain(e.paint(cw, ch, x => {
        x.fillStyle = '#cfccc1'; x.fillRect(0, 0, cw, ch);
        const rr = rng(41);
        for (let i = 0; i < 46; i++) { const sx = rr() * cw, sw = 3 + rr() * 22, sl = (.25 + rr() * 1.6) * mpp, g2 = x.createLinearGradient(0, py(yt), 0, py(yt) + sl); g2.addColorStop(0, `rgba(58,66,62,${.16 + rr() * .2})`); g2.addColorStop(1, 'rgba(58,66,62,0)'); x.fillStyle = g2; x.fillRect(sx, py(yt), sw, sl); }
        let g2 = x.createLinearGradient(0, py(yb + 1.1), 0, py(yb)); g2.addColorStop(0, 'rgba(52,64,54,0)'); g2.addColorStop(1, 'rgba(52,64,54,.62)'); x.fillStyle = g2; x.fillRect(0, py(yb + 1.1), cw, 1.1 * mpp);
        g2 = x.createLinearGradient(0, py(yt), 0, py(yt - .3)); g2.addColorStop(0, 'rgba(40,46,46,.5)'); g2.addColorStop(1, 'rgba(40,46,46,0)'); x.fillStyle = g2; x.fillRect(0, py(yt), cw, .3 * mpp);
        x.strokeStyle = 'rgba(40,44,44,.3)'; x.lineWidth = 1;
        for (let i = 0; i < 9; i++) { let cx = rr() * cw, cy = rr() * ch; x.beginPath(); x.moveTo(cx, cy); for (let k = 0; k < 7; k++) { cx += (rr() - .5) * 40; cy += 14 + rr() * 30; x.lineTo(cx, cy); } x.stroke(); }
        for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(60,80,58,${.05 + rr() * .1})`; x.beginPath(); x.ellipse(rr() * cw, py(yb + rr() * rr() * 1.4), 10 + rr() * 40, 6 + rr() * 18, 0, 0, TAU); x.fill(); }
        x.strokeStyle = 'rgba(40,46,44,.16)'; x.lineWidth = .07 * mpp; x.beginPath(); x.arc(px(0), py(gy), (R + .1) * mpp * (cw / (2 * X)) / (ch / wallH), 0, TAU); x.stroke();
      }), .13, 5, 4), .06, 9, 32);
      const bump = e.normal(e.fbm(256, 8, 5, 5), 256, 256, 1.4, { rep: [2 * X / 1.4, wallH / 1.4] });
      mesh(g, std({ map: e.fromCanvas(plaster), normalMap: bump, roughness: .93, metalness: 0 }));
      // brick-lined tunnel through the wall, a moulding around the gate, a stone sill
      const bricks = e.blocks({ cols: 2, rows: 3, base: [104, 110, 114], vary: 14, gap: 4, seed: 3, depth: 4, rep: [14, 1] });
      mesh(new T.CylinderGeometry(R, R, Tk, 96, 1, true).rotateX(Math.PI / 2), std({ ...bricks, roughness: .85, side: T.BackSide }), { p: [0, gy, -Tk / 2] });
      const stone = std({ color: 0x6f787d, roughness: .8, normalMap: e.normal(e.fbm(128, 8, 4, 12), 128, 128, 2, { rep: [30, 1] }) });
      mesh(new T.TorusGeometry(R * 1.05, .06, 12, 128), stone, { p: [0, gy, .01] });
      mesh(new T.TorusGeometry(R * 1.01, .03, 8, 128), stone, { p: [0, gy, -Tk] });
      mesh(new T.BoxGeometry(1.5, .17 + .25, .4), std({ color: 0x8a9296, roughness: .85 }), { p: [0, yw - .04, .2] });
      // plinth of grey brick
      const pb = e.blocks({ cols: 3, rows: 4, base: [150, 155, 158], vary: 12, gap: 4, seed: 8, depth: 4, rep: [2 * X / .9, .62 / .32] });
      // the plinth stops either side of the gate, so the round opening stays clear down to its sill
      const gx = Math.sqrt(Math.max(0, R * R - Math.pow(yw + .67 - gy, 2))) + R * .1, pw = X - gx, pm = std({ ...pb, roughness: .9 }), cm = std({ color: 0x7a8388, roughness: .8 });
      pb.map.repeat.set(pw / .9, .62 / .32); pb.normalMap.repeat.copy(pb.map.repeat);
      for (const sx of [-1, 1]) { mesh(new T.BoxGeometry(pw, .62, .09), pm, { p: [sx * (gx + pw / 2), yw + .31, .045] }); mesh(new T.BoxGeometry(pw + .02, .05, .13), cm, { p: [sx * (gx + pw / 2 - .01), yw + .64, .06] }); }
    }

    // ---------- tiled coping ----------
    {
      const zr = -Tk / 2, yr = yt + .46, ze = .32, ye = yt - .05, L = Math.hypot(ze - zr, yr - ye), a = Math.atan2(yr - ye, ze - zr);
      const tile = std({ color: 0x3a444c, roughness: .5, metalness: .15 }), tl = e.tiles({ base: [64, 74, 82], seed: 4 });
      tl.map.repeat.set(2 * X / .17 / 4, L / .3 / 4); tl.normalMap.repeat.copy(tl.map.repeat);
      mesh(new T.BoxGeometry(2 * X, .06, L), std({ ...tl, roughness: .55, metalness: .1 }), { p: [0, (yr + ye) / 2, (zr + ze) / 2], r: [a, 0, 0] });
      const n = Math.ceil(2 * X / .17), mats = [], ends = [];
      for (let i = 0; i < n; i++) { const x = -X + (i + .5) * .17; mats.push(M(x, (yr + ye) / 2 + .02, (zr + ze) / 2 + .012, Math.PI / 2 + a, 0, 0)); ends.push(M(x, ye + .005, ze + .01, Math.PI / 2, 0, 0)); }
      e.inst(new T.CylinderGeometry(.052, .052, L, 10), tile, mats);
      e.inst(new T.CylinderGeometry(.06, .06, .025, 14), std({ color: 0x4a555d, roughness: .45, metalness: .2 }), ends);
      mesh(new T.CylinderGeometry(.09, .09, 2 * X, 12).rotateZ(Math.PI / 2), tile, { p: [0, yr + .04, zr] });
      mesh(new T.BoxGeometry(2 * X, .16, .2), tile, { p: [0, yr - .06, zr] });
      mesh(new T.BoxGeometry(2 * X, .12, .14), std({ color: 0x8a8f8c, roughness: .9 }), { p: [0, yt - .06, .07] });
    }

    // ---------- plaque ----------
    const top = yt - .32, avail = top - (gy + R * 1.12), ph = Math.min(.34, avail * .62);
    let plaque = null;
    if (ph > .12) {
      const pw = ph * 2.5, c = e.paint(512, 205, () => {}), draw = () => {
        const x = c.getContext('2d'), cw = c.width, ch = c.height;
        x.fillStyle = '#1b2226'; x.fillRect(0, 0, cw, ch);
        x.strokeStyle = '#8a6a34'; x.lineWidth = 9; x.strokeRect(13, 13, cw - 26, ch - 26); x.strokeStyle = '#3a2c18'; x.lineWidth = 2; x.strokeRect(24, 24, cw - 48, ch - 48);
        x.font = `${ch * .62 | 0}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
        for (const [chx, k] of [['邀', .2], ['月', -.2]]) { x.fillStyle = '#0a0d0f'; x.fillText(chx, cw * (.5 + k) + 3, ch * .54 + 3); x.fillStyle = '#d9b667'; x.fillText(chx, cw * (.5 + k), ch * .54); }
      };
      draw(); const t = e.fromCanvas(c), side = std({ color: 0x2a2018, roughness: .7 });
      const m = new T.Mesh(new T.BoxGeometry(pw, ph, .05), [side, side, side, side, std({ map: t, roughness: .45, metalness: .25, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .12 }), side]);
      m.position.set(0, top - avail / 2 + .04, .03); scene.add(m); plaque = { draw, t, pw };
    }

    // ---------- lanterns ----------
    const lan = [];
    {
      const off = Math.min(w / 2 - .32, Math.max(R * .66, (plaque ? plaque.pw / 2 : .3) + .5)), sl = .17, bh = .38, bw = .31, prof = [];
      for (let i = 0; i <= 22; i++) { const a = (1 - i / 22) * Math.PI; prof.push(new T.Vector2(Math.max(.02, bw / 2 * Math.pow(Math.sin(a), .8)), -sl - bh / 2 + bh / 2 * Math.cos(a))); }
      const em = e.canvasTex(256, 128, (x, cw, ch) => { const g = x.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, '#5a1c0e'); g.addColorStop(.3, '#ffd9b0'); g.addColorStop(.55, '#ffffff'); g.addColorStop(.8, '#ffc79a'); g.addColorStop(1, '#4a1408'); x.fillStyle = g; x.fillRect(0, 0, cw, ch); x.fillStyle = 'rgba(70,10,4,.55)'; for (let i = 0; i < 14; i++) x.fillRect(i * cw / 14, 0, 3, ch); });
      const body = std({ color: 0x64160c, emissive: 0xff4c22, emissiveMap: em, emissiveIntensity: 2.4, roughness: .7 }), cap = std({ color: 0x3a2c14, roughness: .5, metalness: .6 }), cord = std({ color: 0x120a06, roughness: 1 }), tas = std({ color: 0x8a1d10, emissive: 0x4a0d06, roughness: .9 });
      const lg = new T.LatheGeometry(prof, 32), cg = new T.CylinderGeometry(bw * .27, bw * .27, .04, 20), sg = new T.CylinderGeometry(.005, .005, sl, 4), tg = new T.CylinderGeometry(.008, .03, .2, 8), rg = new T.TorusGeometry(bw * .27, .008, 6, 24).rotateX(Math.PI / 2);
      for (const sx of [-1, 1]) {
        const g = new T.Group(); g.position.set(sx * off, yt - .1, .34); scene.add(g);
        const add = (geo, mat, y) => mesh(geo, mat, { p: [0, y, 0], parent: g, cast: false, recv: false });
        add(sg, cord, -sl / 2); add(lg, body, 0); add(cg, cap, -sl); add(cg, cap, -sl - bh); add(rg, cap, -sl + .02); add(rg, cap, -sl - bh - .02); add(tg, tas, -sl - bh - .12);
        const L = new T.PointLight(0xffa868, 1.1, 0, 1.7); L.position.y = -sl - bh / 2; g.add(L);
        mesh(new T.BoxGeometry(.03, .03, .36), cord, { p: [sx * off, yt - .09, .18], cast: false });
        lan.push({ g, L, y: -sl - bh / 2 });
      }
    }

    // ---------- wet paving in front of the wall, and the pond behind it ----------
    const pav = e.blocks({ cols: 2, rows: 4, base: [84, 90, 94], vary: 12, gap: 5, seed: 21, wear: .4 });
    const floor = e.mirror({ z: (D + 2) / 2, w: 2 * X + 8, d: D + 2, map: pav.map, mapScale: 1 / 1.5, strength: 1, f0: .16, rough: .06, distort: .018, streak: 2.5, puddle: .6, amb: 0x222c36, nScale: .6, sunK: 0 });
    e.mirror({ z: -Tk - 400, w: 1400, d: 800, deep: 0x040c12, strength: 1, f0: .035, rough: .32, distort: .035, streak: 4, glint: 0, nScale: .22, flow: [.01, .006] });

    // ---------- bamboo in front of the glass ----------
    const bamboo = new T.Group(); scene.add(bamboo);
    {
      const ct = e.canvasTex(64, 256, (x, cw, ch) => { const g = x.createLinearGradient(0, 0, cw, 0); g.addColorStop(0, '#1c3a26'); g.addColorStop(.45, '#4f8a5c'); g.addColorStop(1, '#1a3423'); x.fillStyle = g; x.fillRect(0, 0, cw, ch); x.fillStyle = 'rgba(210,225,190,.5)'; x.fillRect(0, ch - 9, cw, 4); x.fillStyle = 'rgba(10,25,14,.7)'; x.fillRect(0, ch - 5, cw, 5); }, { rep: [1, 1] });
      const lt = e.canvasTex(256, 64, (x, cw, ch) => { x.beginPath(); x.moveTo(0, ch / 2); x.quadraticCurveTo(cw * .35, 0, cw, ch / 2); x.quadraticCurveTo(cw * .35, ch, 0, ch / 2); const g = x.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, '#3f7350'); g.addColorStop(.5, '#6aa377'); g.addColorStop(1, '#2f5c40'); x.fillStyle = g; x.fill(); x.strokeStyle = 'rgba(190,220,180,.7)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, ch / 2); x.lineTo(cw * .96, ch / 2); x.stroke(); });
      const leafM = std({ map: lt, alphaTest: .5, side: T.DoubleSide, roughness: .55, emissive: 0xffffff, emissiveMap: lt, emissiveIntensity: .05 }), lp = new T.PlaneGeometry(1, 1).translate(.5, 0, 0), leaves = [], rb = rng(61);
      const lanY = yt - .5, x0 = -w / 2;
      for (const [dx, z, rad] of [[-.05, .75, .034], [.3, 1.5, .055], [.62, 1.05, .042]]) {
        const f = (D - z) / D, x = (x0 + dx) * f, hh = h + 3, tex = ct.clone(); tex.repeat.set(1, hh / .42); tex.needsUpdate = true;
        mesh(new T.CylinderGeometry(rad, rad * 1.1, hh, 14, 1, true), std({ map: tex, roughness: .4, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .06 }), { p: [x, yw + hh / 2, z], r: [0, rb() * 6, (rb() - .5) * .03], parent: bamboo, cast: false });
        for (let y = yw + .5; y < h / 2 + .6; y += .16 + rb() * .16) {
          if (y > gy - R * .55 && y < gy + R * .8 && rb() < .8) continue;
          const dir = (y / f > lanY - .45 && y / f < lanY + .5) ? -1 : rb() < .62 ? 1 : -1, tl = .12 + rb() * .2, n = 3 + (rb() * 4 | 0);
          for (let i = 0; i < n; i++) { const droop = .3 + rb() * .8; leaves.push(M(x + dir * tl * .9 + (rb() - .5) * .05, y + tl * .3 + (rb() - .5) * .05, z + (rb() - .5) * .3, (rb() - .5) * 1.4, (rb() - .5) * 1.2, dir > 0 ? -droop : Math.PI + droop, .24 + rb() * .17, .05 + rb() * .025, 1)); }
        }
      }
      e.inst(lp, leafM, leaves, null, { parent: bamboo, cast: false });
    }

    // ---------- pine behind the wall ----------
    {
      const pt = e.fromCanvas(pineCanvas(e)), pw = Math.min(4.4, w * 1.5);
      mesh(new T.PlaneGeometry(pw, pw / 2), new T.MeshBasicMaterial({ map: pt, alphaTest: .4, alphaToCoverage: true, color: 0x9aa4a0 }), { p: [w / 2 - pw * .38, yt + pw * .19, -1.7], cast: false, recv: false });
    }

    // ---------- the garden ----------
    const flat = (pts, y0, dep, mat) => { const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))); return mesh(new T.ExtrudeGeometry(s, { depth: dep, bevelEnabled: false }).rotateX(-Math.PI / 2), mat, { p: [0, y0, 0] }); };
    const earth = std({ map: e.shade(e.fbm(256, 8, 5, 31), 256, v => [22 + v * 30, 34 + v * 40, 24 + v * 22], { rep: [.12, .12] }), roughness: 1 });
    const bankL = [[-120, .95], [-1.75, .95], [-2.2, 3], [-3.4, 6], [-5.5, 10], [-8, 16], [-9.5, 24], [-10, 34], [-10, 44], [-11, 52], [-14, 62], [-120, 62]];
    const bankR = [[120, .95], [2.5, .95], [3, 4], [4.2, 9], [5.6, 15], [6.2, 22], [6.4, 30], [5.6, 38], [5, 44], [6, 50], [9, 58], [14, 64], [120, 64]];
    flat(bankL, yw - .5, .78, earth); flat(bankR.slice().reverse(), yw - .5, .78, earth);
    flat([[-120, 64], [120, 64], [120, 120], [-120, 120]], yw - .5, .9, earth);

    // rocks along the shore, and a tall scholar's rock by the gate
    const n3 = (x, y, z) => { const s = Math.sin(x * 1.7 + y * 2.3) * Math.cos(z * 1.9 - x * .7) + .5 * Math.sin(x * 4.1 - z * 3.3 + y * 2.9) + .25 * Math.sin(y * 8.3 + x * 7.1) * Math.cos(z * 6.7); return s / 1.75; };
    const rockGeo = (seed, amp) => { const g = new T.IcosahedronGeometry(1, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + amp * n3(x * 1.6 + seed, y * 1.6 - seed, z * 1.6 + seed * .5); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; };
    const rockM = std({ map: e.shade(e.fbm(256, 8, 6, 44), 256, v => { const c = 60 + v * 80; return [c, c + 5, c + 8]; }, { rep: [2, 2] }), normalMap: e.normal(e.fbm(256, 16, 5, 45), 256, 256, 4, { rep: [3, 3] }), roughness: .85 });
    {
      const mats = []; const along = (pts, side) => { for (let i = 1; i < pts.length - 1; i++) for (let k = 0; k < 3; k++) { const a = pts[i], b = pts[Math.min(pts.length - 2, i + 1)], t = r(), s = .25 + r() * .5; mats.push(M(a[0] + (b[0] - a[0]) * t + side * (r() - .2) * .5, yw + s * .25, -(a[1] + (b[1] - a[1]) * t) + (r() - .5) * .5, r() * 3, r() * 6, r() * 3, s * (1 + r() * .8), s * (.6 + r() * .5), s * (1 + r() * .6))); } };
      along(bankL, -1); along(bankR, 1);
      e.inst(rockGeo(1, .32), rockM, mats);
      const tg = rockGeo(5, .5);
      for (const [x, y, z, sx, sy, sz, ry] of [[-1.5, .5, -2.6, .5, .7, .45, 0], [-1.6, 1.25, -2.7, .4, .65, .38, 1], [-1.42, 1.9, -2.65, .33, .46, .32, 2.2], [-2.1, .38, -2.2, .5, .5, .5, 4], [-1.05, .2, -2.9, .33, .28, .38, 3]]) mesh(tg, rockM, { p: [x, yw + y, z], r: [0, ry, .12 * Math.sin(ry * 3)], s: [sx, sy, sz] });
    }

    // stone moon bridge
    const stoneB = e.blocks({ cols: 3, rows: 6, base: [122, 128, 130], vary: 14, gap: 3, seed: 14, depth: 3, rep: [1 / 1.8, 1 / 1.8] });
    {
      const bx = -2.5, bz = -44, hw = 7.5, ar = 2.6, dep = 2.3, deck = u => .6 + 3.3 * Math.pow(Math.max(0, 1 - (u / hw) ** 2), .75), stone = std({ ...stoneB, roughness: .85 });
      const sh = new T.Shape(); sh.moveTo(-hw, -.6); sh.lineTo(-hw, deck(-hw)); for (let i = 1; i <= 48; i++) { const u = -hw + i * hw / 24; sh.lineTo(u, deck(u)); } sh.lineTo(hw, -.6); sh.lineTo(ar, -.6); sh.lineTo(ar, 0); sh.absarc(0, 0, ar, 0, Math.PI, false); sh.lineTo(-ar, -.6); sh.closePath();
      const g = new T.Group(); g.position.set(bx, yw, bz - dep / 2); scene.add(g);
      mesh(new T.ExtrudeGeometry(sh, { depth: dep, bevelEnabled: false, curveSegments: 32 }), stone, { parent: g });
      const light = std({ color: 0x9aa3a6, roughness: .8 });
      for (const z of [-.02, dep + .02]) mesh(new T.TorusGeometry(ar + .13, .12, 6, 40, Math.PI), light, { p: [0, 0, z], parent: g });
      const posts = [], panels = [];
      for (const z of [.08, dep - .08]) {
        for (let i = 0; i <= 22; i++) { const u = -hw + .3 + i * (2 * hw - .6) / 22; posts.push(M(u, deck(u) + .3, z, 0, 0, 0, .13, .62, .13)); if (i < 22) { const u2 = u + (2 * hw - .6) / 22, um = (u + u2) / 2, a = Math.atan2(deck(u2) - deck(u), u2 - u); panels.push(M(um, (deck(u) + deck(u2)) / 2 + .22, z, 0, 0, a, Math.hypot(u2 - u, deck(u2) - deck(u)), .3, .05)); panels.push(M(um, (deck(u) + deck(u2)) / 2 + .5, z, 0, 0, a, Math.hypot(u2 - u, deck(u2) - deck(u)), .07, .09)); } }
      }
      e.inst(new T.BoxGeometry(1, 1, 1), light, posts, null, { parent: g }); e.inst(new T.BoxGeometry(1, 1, 1), light, panels, null, { parent: g });
    }

    // pavilion over the water
    let pavL = null;
    {
      const g = new T.Group(); g.position.set(3.6, yw, -24); scene.add(g);
      const red = std({ color: 0x6d1a12, roughness: .4 }), dark = std({ color: 0x1d1512, roughness: .8 }), tl = e.tiles({ base: [58, 68, 76], seed: 9 }), roofM = std({ ...tl, roughness: .5, metalness: .12, side: T.DoubleSide });
      mesh(new T.CylinderGeometry(2.15, 2.25, .75, 6), std({ ...stoneB, roughness: .85 }), { p: [0, .2, 0], r: [0, TAU / 12, 0], parent: g });
      const cols = [], rails = [];
      for (let k = 0; k < 6; k++) { const a = TAU / 12 + k / 6 * TAU, a2 = a + TAU / 6, c = [Math.cos(a) * 1.65, Math.sin(a) * 1.65], c2 = [Math.cos(a2) * 1.65, Math.sin(a2) * 1.65]; cols.push(M(c[0], .575 + 1.35, c[1], 0, 0, 0, 1, 2.7, 1)); if (k !== 1 && k !== 4) for (const [y, th] of [[.95, .06], [.75, .04]]) rails.push(M((c[0] + c2[0]) / 2, .575 + y - .575 + .4, (c[1] + c2[1]) / 2, 0, -Math.atan2(c2[1] - c[1], c2[0] - c[0]), 0, 1.65, th, .05)); }
      e.inst(new T.CylinderGeometry(.09, .1, 1, 12), red, cols, null, { parent: g }); e.inst(new T.BoxGeometry(1, 1, 1), red, rails, null, { parent: g });
      const band = e.canvasTex(512, 64, (x, cw, ch) => { x.fillStyle = '#143a4a'; x.fillRect(0, 0, cw, ch); for (let i = 0; i < 24; i++) { x.fillStyle = i % 2 ? '#1f6a56' : '#274f8a'; x.fillRect(i * cw / 24 + 3, 10, cw / 24 - 6, ch - 20); x.fillStyle = '#c9a24e'; x.fillRect(i * cw / 24 + cw / 48 - 3, ch / 2 - 3, 6, 6); } x.fillStyle = '#c9a24e'; x.fillRect(0, 2, cw, 4); x.fillRect(0, ch - 6, cw, 4); }, { rep: [3, 1] });
      mesh(new T.CylinderGeometry(1.74, 1.74, .34, 6, 1, true), std({ map: band, roughness: .6, side: T.DoubleSide }), { p: [0, 3.2, 0], r: [0, TAU / 12, 0], parent: g });
      const rg = e.roof({ n: 6, r0: 2.85, r1: .1, h: 1.95, p: 1.9, up: .6, seg: 12, cols: 8, tile: .2, tileLen: .3, rot: TAU / 12 });
      mesh(rg, roofM, { p: [0, 3.3, 0], parent: g });
      mesh(e.hips(rg, 6, .07), std({ color: 0x343d44, roughness: .5, metalness: .15 }), { p: [0, 3.3, 0], parent: g });
      mesh(new T.CylinderGeometry(2.8, 1.7, .12, 6, 1, true), dark, { p: [0, 3.36, 0], r: [0, TAU / 12, 0], parent: g, cast: false });
      const fin = [[0, 0], [.16, 0], [.2, .12], [.1, .26], [.15, .4], [.07, .56], [.02, .85], [0, .86]].map(p => new T.Vector2(p[0], p[1]));
      mesh(new T.LatheGeometry(fin, 16), std({ color: 0x3d464d, roughness: .4, metalness: .4 }), { p: [0, 5.2, 0], parent: g });
      mesh(new T.SphereGeometry(.13, 16, 12), std({ color: 0x5a1408, emissive: 0xff6a30, emissiveIntensity: 3 }), { p: [0, 2.55, 0], s: [1, 1.25, 1], parent: g, cast: false });
      pavL = new T.PointLight(0xff8448, 5, 0, 1.6); pavL.position.set(0, 2.5, 0); g.add(pavL);
    }

    // pagoda on a far hill
    {
      const hx = -12, hz = -135; const hg = new T.SphereGeometry(1, 40, 20), hp = hg.attributes.position;
      for (let i = 0; i < hp.count; i++) { const k = 1 + .18 * n3(hp.getX(i) * 2.2, hp.getY(i) * 2.2, hp.getZ(i) * 2.2); hp.setXYZ(i, hp.getX(i) * k, hp.getY(i) * k, hp.getZ(i)); } hg.computeVertexNormals();
      const hillM = std({ color: 0x18251f, roughness: 1 });
      mesh(hg, hillM, { p: [hx, yw - 1, hz], s: [42, 7.6, 14], cast: false });
      mesh(hg, hillM, { p: [38, yw - 1, hz - 25], s: [46, 5.4, 14], r: [0, 2, 0], cast: false });
      const g = new T.Group(); g.position.set(-7.2, yw + 5.9, hz + 4); g.scale.setScalar(1.4); scene.add(g);
      const win = e.canvasTex(256, 64, (x, cw, ch) => { x.fillStyle = '#16191a'; x.fillRect(0, 0, cw, ch); for (let i = 0; i < 8; i++) { x.fillStyle = '#ffb060'; x.fillRect(i * cw / 8 + cw / 16 - 5, ch * .3, 10, ch * .45); } });
      const bodyM = std({ color: 0x1c2022, emissive: 0xffffff, emissiveMap: win, emissiveIntensity: 2.2, roughness: .9 }), rm = std({ color: 0x232b30, roughness: .6, side: T.DoubleSide });
      let y = 0, rb = 1.05;
      for (let i = 0; i < 7; i++) { const hh = i ? .82 : 1.05; mesh(new T.CylinderGeometry(rb * .93, rb, hh, 8), bodyM, { p: [0, y + hh / 2, 0], parent: g, cast: false }); y += hh; mesh(e.roof({ n: 8, r0: rb + .62, r1: rb * .86, h: .34, p: 1.6, up: .2, seg: 4, cols: 2 }), rm, { p: [0, y, 0], parent: g, cast: false }); y += .2; rb *= .885; }
      mesh(new T.ConeGeometry(rb * 1.5, .8, 8), rm, { p: [0, y + .4, 0], parent: g, cast: false });
      mesh(new T.CylinderGeometry(.03, .05, 1.5, 6), rm, { p: [0, y + 1.3, 0], parent: g, cast: false });
    }

    // trees on the banks
    {
      const tx = [1, 2, 3].map(s => e.fromCanvas(treeCanvas(e, s * 13, 'leaf'))), wt = e.fromCanvas(treeCanvas(e, 5, 'willow'));
      const tm = t => new T.MeshBasicMaterial({ map: t, alphaTest: .35, alphaToCoverage: true, color: 0x8f9a96, side: T.DoubleSide });
      const ms = tx.map(tm), wm = tm(wt), pg = new T.PlaneGeometry(1, 1).translate(0, .5, 0);
      const tree = (x, z, s, m, flip) => { mesh(pg, m, { p: [x, yw + .2, z], s: [flip ? -s : s, s, 1], recv: false }); mesh(pg, m, { p: [x + s * .12, yw + .2, z - s * .12], s: [flip ? s * .9 : -s * .9, s * .92, 1], recv: false }); };
      for (const [x, z, s, k] of [[-5, -7, 5.5, 0], [-7.5, -12, 7, 1], [-10.5, -19, 7.5, 2], [-12, -27, 8, 0], [-12.5, -36, 7.5, 1], [-13.5, -46, 8, 2], [-15, -56, 9, 0], [5.5, -6.5, 5, 2], [7.5, -11, 6.5, 0], [8.5, -18, 7.5, 1], [9.2, -29, 8, 2], [8.5, -38, 7, 0], [8.5, -48, 8, 1], [12, -58, 9, 2]]) tree(x, z, s, ms[k], r() < .5);
      for (let i = 0; i < 26; i++) tree(-75 + i * 5.8 + r() * 3, -70 - r() * 14, 5 + r() * 3, ms[i % 3], r() < .5);
      tree(6.6, -26.5, 6, wm, false); tree(-6.5, -9, 5.4, wm, true);
    }

    // karst peaks far across the lake, and low mist
    {
      const far = (seed, z, ww, hh, top, base, haze, n, a, b) => mesh(new T.PlaneGeometry(ww, hh), new T.MeshBasicMaterial({ map: e.fromCanvas(peaksCanvas(e, seed, top, base, haze, n, a, b)), alphaTest: .5, alphaToCoverage: true, fog: false }), { p: [0, yw + hh / 2 - 1, z], cast: false, recv: false });
      far(3, -880, 1750, 96, '#1e2c38', '#26394a', '#2a3d4c', 34, .3, 1); far(8, -540, 1200, 42, '#131e27', '#1b2a36', '#22333f', 30, .3, 1);
    }
    const mist = [];
    {
      const mt = e.glowTex([[0, 'rgba(150,175,190,1)'], [.5, 'rgba(150,175,190,.4)'], [1, 'rgba(150,175,190,0)']]);
      for (const [x, z, sx, sy, op, sp] of [[-6, -34, 30, 1.6, .12, .25], [9, -52, 40, 2.2, .12, -.18], [0, -66, 80, 3.6, .16, .12], [-20, -95, 90, 5, .14, .2]]) { const m = mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: mt, transparent: true, opacity: op, depthWrite: false, fog: false }), { p: [x, yw + sy * .45, z], s: [sx, sy, 1], cast: false, recv: false, order: 5 }); mist.push({ m, x, sp }); }
    }

    // lotus
    {
      const padT = e.canvasTex(128, 128, (x, cw) => { const g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, '#5f9a76'); g.addColorStop(1, '#2f6248'); x.fillStyle = g; x.fillRect(0, 0, cw, cw); x.strokeStyle = 'rgba(150,200,165,.55)'; x.lineWidth = 1.5; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; x.beginPath(); x.moveTo(64, 64); x.lineTo(64 + Math.cos(a) * 62, 64 + Math.sin(a) * 62); x.stroke(); } });
      const pads = [], rl = rng(31);
      for (let i = 0; i < 60; i++) { const z = -1.6 - Math.pow(rl(), 1.6) * 20, x = (rl() * 2 - 1) * (1.4 + -z * .17), s = .13 + rl() * .2; pads.push(M(x, yw + .012 + rl() * .004, z, -Math.PI / 2 + (rl() - .5) * .08, 0, rl() * TAU, s)); }
      e.inst(new T.CircleGeometry(1, 22, .25, TAU - .5), std({ map: padT, roughness: .35, side: T.DoubleSide }), pads, null, { cast: false });
      const petal = new T.SphereGeometry(1, 10, 8), parts = [];
      for (const [n, tilt, len, col] of [[9, .95, .17, 0xf2c4cc], [7, .5, .16, 0xf7d9dc], [5, .2, .13, 0xfdeeee]]) for (let k = 0; k < n; k++) { const a = k / n * TAU + tilt; parts.push([petal, new T.Matrix4().makeRotationY(a).multiply(new T.Matrix4().makeRotationZ(-tilt)).multiply(M(0, len * .9, 0, 0, 0, 0, len * .34, len, len * .1)), col]); }
      parts.push([new T.CylinderGeometry(.035, .025, .05, 10), M(0, .03, 0), 0xd9c05a], [new T.CylinderGeometry(.008, .008, .5, 5), M(0, -.25, 0), 0x2c5a3c]);
      const fg = e.merge(parts);
      e.inst(fg, std({ vertexColors: true, roughness: .6, emissive: 0x6a5054, emissiveIntensity: .5 }), [[.3, -3.2, .62], [1.1, -4.8, .55], [-.55, -5.6, .7], [.7, -8, .66], [-.95, -2.5, .5], [-1.6, -9.5, .7], [1.9, -11.5, .7], [-.2, -13, .75]].map(([x, z, s]) => M(x, yw + .34 * s, z, 0, x * 5, .06, s)), null, { cast: false });
    }

    // ---------- fireflies ----------
    const fl = [e.points(34, { order: 40 }), e.points(7, { order: 60 })], fb = [[], []], rf = rng(81);
    for (let i = 0; i < 34; i++) { const z = -1.5 - rf() * 22, k = (D - z) / D; fb[0].push({ x: (rf() * 2 - 1) * 1.25 * k, y: yw + .25 + rf() * 1.9, z, a: (.08 + rf() * .16) * k * .6, sp: .15 + rf() * .35, p: rf() * TAU, bs: .7 + rf() * 1.6, bp: rf() * TAU, s: .05 }); }
    for (let i = 0; i < 7; i++) { const z = .5 + rf() * 2.6, k = (D - z) / D; fb[1].push({ x: (rf() - .5) * w * k, y: (-h * .45 + rf() * h * .75) * k, z, a: .08 + rf() * .14, sp: .15 + rf() * .3, p: rf() * TAU, bs: .7 + rf() * 1.4, bp: rf() * TAU, s: .09 }); }

    return {
      fonts() { if (plaque) { plaque.draw(); plaque.t.needsUpdate = true; } },
      update(t, dt, inp) {
        lan.forEach((l, i) => {
          const st = inp.lan[i]; l.g.rotation.z = st.ph;
          const fk = .88 + .12 * Math.sin(t * 9 + i * 4) * Math.sin(t * 4.3 + i); l.L.intensity = 1.1 * fk;
          const u = floor.userData.u, wp = l.g.localToWorld(V3(0, l.y, 0)); u.plPos.value[i].copy(wp); u.plCol.value[i].setRGB(5 * fk, 2.3 * fk, 1 * fk);
        });
        if (pavL) pavL.intensity = 5 * (.9 + .1 * Math.sin(t * 7.3) * Math.sin(t * 3.1));
        bamboo.rotation.z = .006 * Math.sin(t * .6) + inp.ix * .012; bamboo.position.x = inp.ix * .02;
        for (const m of mist) m.m.position.x = m.x + Math.sin(t * .05 * m.sp + m.x) * 6;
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
