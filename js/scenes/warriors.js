// Terracotta warriors: the vanguard stands in front of the glass, and behind it the ranks recede down the
// brick-paved corridors of the pit, between rammed-earth walls, under shafts of light from the hall roof.
import { TAU, rng } from '../engine.js';

const CLAY = 0xffffff, DARK = 0xc4bbb0, PALE = 0xfff4e6;

// one standing soldier, about 1.85 m tall, facing +z. lod 0 is detailed, lod 1 is for the far ranks.
function soldier(e, lod, v) {
  const T = e.THREE, M = e.M, P = [], hi = lod === 0, rs = hi ? 14 : 6, as = hi ? 8 : 4;
  const up = new T.Vector3(0, 1, 0), q = new T.Quaternion(), one = new T.Vector3(1, 1, 1);
  const add = (g, m, c) => P.push([g, m, c]);
  const limb = (a, b, r0, r1, c) => { const va = new T.Vector3(...a), vb = new T.Vector3(...b), d = vb.clone().sub(va), len = d.length(); q.setFromUnitVectors(up, d.normalize()); add(new T.CylinderGeometry(r1, r0, len, as, 1), new T.Matrix4().compose(va.add(vb).multiplyScalar(.5), q, one), c); };
  const lathe = (pts, sx, sz, c) => add(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), rs), new T.Matrix4().makeScale(sx, 1, sz), c);
  add(new T.BoxGeometry(.4, .04, .4), M(0, .02, 0), DARK);
  if (hi) for (const sx of [-1, 1]) { add(new T.BoxGeometry(.1, .07, .27), M(sx * .095, .075, .04), DARK); add(new T.CylinderGeometry(.088, .07, .48, 10), M(sx * .1, .33, 0), CLAY); }
  else add(new T.BoxGeometry(.27, .5, .16), M(0, .29, 0), CLAY);
  lathe([[.2, .47], [.246, .49], [.24, .7], [.224, .92], [.205, 1.03]], 1.1, .82, CLAY);                                   // skirt of the robe
  lathe([[.2, 1], [.218, 1.16], [.226, 1.3], [.208, 1.43], [.14, 1.5], [.06, 1.545]], 1.12, .8, hi || v ? CLAY : DARK);      // chest
  for (const sx of [-1, 1]) {
    const el = [sx * .31, 1.13, -.02], hand = sx > 0 && v === 0 ? [.27, 1.05, .22] : v === 1 ? [sx * .2, .93, .17] : [sx * .3, .85, .05];   // v 0: right hand closed around a lost spear
    limb([sx * .275, 1.44, 0], el, .074, .068, CLAY); limb(el, hand, .064, .052, CLAY);
    add(new T.SphereGeometry(.048, hi ? 8 : 5, hi ? 6 : 4), M(...hand), PALE);
  }
  add(new T.CylinderGeometry(.056, .07, .1, hi ? 10 : 5), M(0, 1.565, 0), CLAY);
  add(new T.SphereGeometry(.1, hi ? 16 : 6, hi ? 12 : 5), M(0, 1.685, .005, 0, 0, 0, .86, 1.12, .96), PALE);
  if (hi) {
    add(new T.TorusGeometry(.078, .028, 6, 14), M(0, 1.53, .005, Math.PI / 2, 0, 0), DARK);                                // scarf
    add(new T.BoxGeometry(.026, .055, .036), M(0, 1.675, .098), PALE); for (const sx of [-1, 1]) add(new T.SphereGeometry(.016, 6, 5), M(sx * .036, 1.698, .086, 0, 0, 0, 1.3, .6, .6), 0x6a6258); add(new T.BoxGeometry(.1, .012, .02), M(0, 1.714, .084), DARK); add(new T.BoxGeometry(.07, .012, .012), M(0, 1.643, .092), DARK);
    for (const sx of [-1, 1]) add(new T.SphereGeometry(.024, 6, 5), M(sx * .09, 1.685, 0, 0, 0, 0, .5, 1, .8), PALE);
    add(new T.SphereGeometry(.103, 12, 8, 0, TAU, 0, 1.25), M(0, 1.7, -.022, -.35, 0, 0, .93, 1.12, 1.04), DARK);               // hair
  }
  add(new T.SphereGeometry(.05, hi ? 10 : 5, hi ? 8 : 4), M(v ? -.03 : .045, 1.83, -.02, 0, 0, 0, 1, .9, 1), DARK);        // topknot
  return e.merge(P);
}
function armour(e) {
  const T = e.THREE, M = e.M, P = [[new T.LatheGeometry([[.222, .9], [.236, 1], [.24, 1.3], [.222, 1.43], [.165, 1.495]].map(p => new T.Vector2(p[0], p[1])), 16), new T.Matrix4().makeScale(1.12, 1, .82)]];
  for (const sx of [-1, 1]) P.push([new T.SphereGeometry(.098, 10, 6, 0, TAU, 0, 1.6), M(sx * .275, 1.395, 0, 0, 0, sx * -.25, .95, .75, 1.1)]);
  return e.merge(P);
}

export default {
  id: 'warriors', name: 'Terracotta warriors',
  alt: 'Ranks of terracotta warriors standing in the corridors of their pit, seen from above their front line, with shafts of light falling through the dusty hall',
  frame(a) { const h = Math.max(2.9 / a, 4.4), w = h * a; return { w, h, D: 1.3 * Math.max(w, h), unit: 1, eyeY: .19 * h }; },

  build(e) {
    const { THREE: T, scene, F, mesh, std, M } = e, { w, h, D, eyeY } = F, yf = eyeY - 3.6, r = rng(5);
    const P = 5.7, WW = 2.5, wh = 1.55, zw = -3.4, V3 = (x, y, z) => new T.Vector3(x, y, z);
    scene.fog = new T.FogExp2(0x1b140e, .0105);
    e.post.bloom.value = .12; e.post.exposure.value = 1.15; e.post.vig.value = .62; e.post.tint.value.setRGB(1.02, 1, .96);
    e.bloomThreshold(1.1);

    // ---------- light ----------
    const Ld = [-.42, .8, .44];
    e.sky({ zen: 0x0b0907, hor: 0x241a12, gnd: 0x120d09, glow: 0, moonDir: V3(0, -1, 0), moonSize: .001, cloud: 0, stars: 0, env: 1 });
    e.sun(Ld, 0xffe2c2, 2.7, { center: [0, yf, -12], size: 19, dist: 60 });
    scene.add(new T.HemisphereLight(0x4e443a, 0x1e140b, 1.25));

    // ---------- the pit: brick floor and rammed-earth walls ----------
    const brick = e.blocks({ cols: 3, rows: 6, base: [98, 86, 74], vary: 14, gap: 3, seed: 3, depth: 3, wear: .5, rep: [70 / 1.5, 132 / 1.5] });
    mesh(new T.PlaneGeometry(70, 132).rotateX(-Math.PI / 2), std({ ...brick, roughness: 1 }), { p: [0, yf, -55], cast: false });
    {
      const earthT = e.shade(e.fbm(256, 4, 6, 9), 256, (v, i) => { const b = .5 + .5 * Math.sin((i >> 8) * .39 + v * 6), c = 74 + v * 60 + b * 20; return [c * 1.12, c * .9, c * .62]; }, { rep: [1, 1] });
      const earthN = e.normal(e.fbm(256, 8, 6, 10), 256, 256, 5, { rep: [1, 1] });
      const len = 112, g = new T.BoxGeometry(WW, wh, len, 8, 3, 140), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i), y = p.getY(i); const z = p.getZ(i), t = y / wh + .5;
        if (Math.abs(n.getY(i)) > .5) uv.setXY(i, x / 2.2, z / 2.2); else if (Math.abs(n.getX(i)) > .5) uv.setXY(i, z / 2.2, y / 2.2); else uv.setXY(i, x / 2.2, y / 2.2);
        x *= 1 + .1 * (1 - t) + .03 * Math.sin(z * 1.3 + y * 4);
        if (t > .99) y += .12 * Math.sin(x * 2.1 + z * .7) * Math.sin(z * .23 + 1) - .07 * Math.pow(Math.max(0, Math.sin(z * 5.2)), 4) - .13 * Math.pow(Math.abs(x) / (WW / 2), 4);
        p.setXYZ(i, x, y, z);
      }
      g.computeVertexNormals();
      const mats = []; for (let i = -5; i < 5; i++) mats.push(M((i + .5) * P, yf + wh / 2, zw - len / 2));
      e.inst(g, std({ map: earthT, normalMap: earthN, roughness: 1 }), mats);
    }

    // ---------- the army ----------
    {
      const hiM = [[], []], hiC = [[], []], arm = [], armC = [], loM = [[], []], loC = [[], []];
      const put = (x, z, far) => {
        if (r() < .035) return;                                  // a few gaps in the ranks
        const s = .96 + r() * .08, m = M(x + (r() - .5) * .1, yf, z + (r() - .5) * .12, 0, (r() - .5) * .2, 0, s * (.96 + r() * .1), s, s * (.96 + r() * .1));
        const k = .8 + r() * .35, c = new T.Color().setRGB(.4 * k, (.32 + r() * .03) * k, (.25 + r() * .03) * k), v = r() < .6 ? 0 : 1;
        if (far) { loM[v].push(m); loC[v].push(c); } else { hiM[v].push(m); hiC[v].push(c); if (r() < .78) { arm.push(m); armC.push(c.clone().multiplyScalar(.82)); } }
      };
      for (const z of [.9, -.45, -1.8]) for (let k = -10; k < 10; k++) put((k + .5) * .8, z, false);
      for (let i = -4; i <= 4; i++) {
        const a = Math.abs(i), z0 = [-4.4, -8, -26, -45, -60][a];
        for (let z = z0; z > -80; z -= 1.3) for (const dx of [-1.2, -.4, .4, 1.2]) put(i * P + dx, z, a > 0 || z < -20);
      }
      const clayT = e.shade(e.fbm(256, 6, 6, 3), 256, v => { const c = 168 + v * 76; return [c, c * .94, c * .87]; }, { rep: [2, 2] });
      const bodyM = std({ map: clayT, normalMap: e.normal(e.fbm(256, 12, 5, 4), 256, 256, 3, { rep: [3, 3] }), vertexColors: true, roughness: .95 });
      const pl = e.blocks({ cols: 4, rows: 4, base: [206, 192, 176], vary: 14, gap: 5, seed: 7, depth: 5, wear: .3, rep: [3, 2] });
      for (const v of [0, 1]) { e.inst(soldier(e, 0, v), bodyM, hiM[v], hiC[v]); e.inst(soldier(e, 1, v), bodyM, loM[v], loC[v], { cast: false }); }
      e.inst(armour(e), std({ ...pl, roughness: .9 }), arm, armC);
    }

    // ---------- the hall over the pit ----------
    {
      const RR = 46, cy = yf - 28, arc = 1.5, len = 150, zc = -55, steel = std({ color: 0x33373c, roughness: .65, metalness: .35 });
      mesh(new T.CylinderGeometry(RR, RR, len, 40, 1, true, -arc / 2, arc).rotateX(-Math.PI / 2), std({ color: 0x1d1f22, roughness: .9, side: T.BackSide }), { p: [0, cy, zc], cast: false, recv: false });
      const ribs = [], sky = [], beams = [];
      for (let z = 14; z > -124; z -= 6) { ribs.push(M(0, cy, z)); for (const a of [-.5, -.2, .2, .5]) if ((z / 6 | 0) % 2 === 0) sky.push(M((RR - .7) * Math.sin(a), cy + (RR - .7) * Math.cos(a), z - 3, 0, 0, -a)); }
      for (const a of [-.62, -.35, 0, .35, .62]) beams.push(M((RR - .5) * Math.sin(a), cy + (RR - .5) * Math.cos(a), zc, 0, 0, -a, .25, .3, len));
      e.inst(new T.TorusGeometry(RR - .45, .24, 5, 36, arc).rotateZ(Math.PI / 2 - arc / 2), steel, ribs, null, { cast: false });
      e.inst(new T.BoxGeometry(1, 1, 1), steel, beams, null, { cast: false });
      e.inst(new T.PlaneGeometry(4.4, 3.6).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(3.2, 2.7, 2) }), sky, null, { cast: false, recv: false });
      const hw = RR * Math.sin(arc / 2), wy = cy + RR * Math.cos(arc / 2) - yf, wallM = std({ color: 0x3a3028, roughness: .95 });
      for (const sx of [-1, 1]) mesh(new T.BoxGeometry(1, wy, len), wallM, { p: [sx * hw, yf + wy / 2, zc], cast: false });
      mesh(new T.PlaneGeometry(2 * hw, 26), wallM, { p: [0, yf + 13, -122], cast: false });
          }

    // ---------- shafts of light and drifting dust ----------
    const shafts = [];
    {
      const sd = V3(...Ld).normalize(), sx = V3().crossVectors(sd, V3(0, 0, 1)).normalize(), rm = new T.Matrix4().makeBasis(sx, sd, V3().crossVectors(sx, sd));
      const st = e.canvasTex(64, 256, (x, cw, ch) => {
        const g = x.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.18, 'rgba(255,255,255,1)'); g.addColorStop(.75, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, cw, ch);
        const g2 = x.createLinearGradient(0, 0, cw, 0); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(.3, 'rgba(0,0,0,.35)'); g2.addColorStop(.5, 'rgba(0,0,0,0)'); g2.addColorStop(.7, 'rgba(0,0,0,.35)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g2; x.fillRect(0, 0, cw, ch);
      });
      for (const [x, z, wd, op] of [[-1.5, -6, 2.6, .2], [3.2, -15, 3.4, .16], [-6, -24, 4, .15], [1, -36, 5, .14], [9, -44, 5, .12], [-11, -52, 6, .12], [3, -66, 7, .1]]) {
        const L = 30, m = mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: st, color: 0xffd9a0, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide }), { cast: false, recv: false, order: 30 });
        m.quaternion.setFromRotationMatrix(rm); m.scale.set(wd, L, 1); m.position.set(x, yf, z).addScaledVector(sd, L / 2 - 1); shafts.push({ m, op, p: x * 1.7 });
      }
    }
    const du = [e.points(70, { order: 45 }), e.points(10, { order: 60 })], db = [[], []], rd = rng(77);
    for (let i = 0; i < 70; i++) { const z = -1 - Math.pow(rd(), 1.4) * 34, k = (D - z) / D; db[0].push({ x: (rd() * 2 - 1) * w * .55 * k, y: yf + .4 + rd() * 5.5, z, a: .25 + rd() * .5, sp: .08 + rd() * .16, p: rd() * TAU, s: .022 + rd() * .03, b: .25 + rd() * .5 }); }
    for (let i = 0; i < 10; i++) { const z = .4 + rd() * 3, k = (D - z) / D; db[1].push({ x: (rd() - .5) * w * k, y: eyeY + (rd() - .5) * h * .8 * k, z, a: .08 + rd() * .12, sp: .1 + rd() * .15, p: rd() * TAU, s: .012 + rd() * .012, b: .2 + rd() * .3 }); }

    return {
      update(t, dt, inp) {
        for (const s of shafts) s.m.material.opacity = s.op * (.82 + .18 * Math.sin(t * .23 + s.p));
        du.forEach((Pt, k) => {
          Pt.obj.visible = inp.particles; if (!inp.particles) return;
          db[k].forEach((b, i) => {
            Pt.pos[i * 3] = b.x + b.a * Math.sin(t * b.sp + b.p) + (k ? inp.ix * .05 : 0);
            Pt.pos[i * 3 + 1] = b.y + b.a * .5 * Math.sin(t * b.sp * 1.4 + b.p * 2) - (k ? inp.iy * .05 : 0);
            Pt.pos[i * 3 + 2] = b.z + b.a * .4 * Math.cos(t * b.sp * .7 + b.p);
            const br = b.b * (.6 + .4 * Math.sin(t * b.sp * 5 + b.p * 3));
            Pt.col[i * 3] = br; Pt.col[i * 3 + 1] = br * .78; Pt.col[i * 3 + 2] = br * .5; Pt.size[i] = b.s;
          });
          Pt.flush();
        });
      },
    };
  },
};
