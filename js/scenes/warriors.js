// Terracotta warriors: the unarmoured vanguard stands either side of the glass, and behind it the armoured ranks
// recede down the brick-paved corridors of the pit, between rammed-earth walls, through pools of light that fall
// from the skylights of the hall.
import { TAU, clamp, rng } from '../engine.js';

const CR = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
// rectangles of the body atlas (canvas pixels of 1024 x 1024) as [u0, v0, u1, v1]
const AT = (x0, y0, x1, y1) => [(x0 + 3) / 1024, 1 - (y1 - 3) / 1024, (x1 - 3) / 1024, 1 - (y0 + 3) / 1024];
const ROBE = [0, 1 - 560 / 1024, 1, 1], PLATE = [0, 1 - 880 / 1024, 640 / 1024, 1 - 568 / 1024], PAUL = AT(648, 568, 1024, 752), SLEEVE = AT(648, 760, 1024, 1024), PLAIN = AT(0, 888, 312, 1024), WRAP = AT(320, 888, 640, 1024);

function finish(T, pos, uv, seg, rows) {
  const idx = [], g = new T.BufferGeometry();
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal;                                             // close the shading seam where the skin meets itself
  for (let j = 0; j <= rows; j++) { const a = j * (seg + 1), b = a + seg, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
  return g;
}
// a skin over rounded-box sections [y, rx, rz, cz]; the seam is at the back and u = .5 at the front
function loft(T, S, seg, rows, uvr, sq = 2) {
  const pos = [], uv = [], m = S.length - 1, at = (k, c) => S[clamp(k, 0, m)][c], ex = 2 / sq;
  for (let j = 0; j <= rows; j++) {
    const f = j / rows * m, k = Math.min(m - 1, f | 0), t = f - k, q = c => CR(at(k - 1, c), at(k, c), at(k + 1, c), at(k + 2, c), t), y = q(0), rx = q(1), rz = q(2), cz = q(3);
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * TAU, s = -Math.sin(a), c = -Math.cos(a);
      pos.push(rx * Math.sign(s) * Math.pow(Math.abs(s), ex), y, cz + rz * Math.sign(c) * Math.pow(Math.abs(c), ex));
      uv.push(uvr[0] + (uvr[2] - uvr[0]) * i / seg, uvr[1] + (uvr[3] - uvr[1]) * j / rows);
    }
  }
  return finish(T, pos, uv, seg, rows);
}
// a tube of varying radius along a smooth path of [x, y, z, r]; the start of the path is at the top of the uv rectangle
function tube(T, P, seg, rows, uvr) {
  const pos = [], uv = [], m = P.length - 1, at = (k, c) => P[clamp(k, 0, m)][c];
  const pt = f => { const k = Math.min(m - 1, Math.max(0, f) | 0), t = f - k; return [0, 1, 2, 3].map(c => CR(at(k - 1, c), at(k, c), at(k + 1, c), at(k + 2, c), t)); };
  const tan = new T.Vector3(), prev = new T.Vector3(), B = new T.Vector3(), q = new T.Quaternion(); let N = null;
  for (let j = 0; j <= rows; j++) {
    const f = j / rows * m, p = pt(f), p2 = pt(Math.min(m, f + .02)), p1 = pt(Math.max(0, f - .02));
    tan.set(p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]).normalize();
    if (!N) { N = new T.Vector3(0, 0, -1); N.addScaledVector(tan, -N.dot(tan)).normalize(); } else N.applyQuaternion(q.setFromUnitVectors(prev, tan)).normalize();
    prev.copy(tan); B.crossVectors(tan, N);
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * TAU, c = Math.cos(a) * p[3], s = Math.sin(a) * p[3];
      pos.push(p[0] + N.x * c + B.x * s, p[1] + N.y * c + B.y * s, p[2] + N.z * c + B.z * s);
      uv.push(uvr[0] + (uvr[2] - uvr[0]) * i / seg, uvr[3] + (uvr[1] - uvr[3]) * j / rows);
    }
  }
  return finish(T, pos, uv, seg, rows);
}
const remap = (g, r) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, r[0] + (r[2] - r[0]) * u.getX(i), r[1] + (r[3] - r[1]) * u.getY(i)); return g; };

// ---------- carved detail, painted as height: white stands proud, black is cut in ----------
function carver(x) {
  x.lineCap = 'round'; x.lineJoin = 'round';
  const G = v => `rgb(${v},${v},${v})`;
  // a soft-edged ridge (v > 128) or groove (v < 128) along a path
  const soft = (path, wd, v, n = 4) => { for (let i = 0; i < n; i++) { x.strokeStyle = `rgba(${v},${v},${v},.34)`; x.lineWidth = wd * (1 - .23 * i); x.beginPath(); path(); x.stroke(); } };
  const line = (pts, wd, v, n) => soft(() => { x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); }, wd, v, n);
  const curve = (a, c, b, wd, v, n) => soft(() => { x.moveTo(a[0], a[1]); x.quadraticCurveTo(c[0], c[1], b[0], b[1]); }, wd, v, n);
  return { G, soft, line, curve };
}
function plates(x, G, x0, y0, w, h, cols, rows, flip) {
  const cw = w / cols, ch = h / rows;
  x.fillStyle = G(52); x.fillRect(x0, y0, w, h);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const px = x0 + i * cw + 1.5, py = y0 + j * ch + 1.5, up = flip && j >= rows / 2, g = x.createLinearGradient(0, py, 0, py + ch - 3);
    g.addColorStop(0, G(up ? 206 : 138)); g.addColorStop(1, G(up ? 138 : 206)); x.fillStyle = g;
    x.beginPath(); x.roundRect(px, py, cw - 3, ch - 3, 3.5); x.fill();
    x.fillStyle = G(236); x.fillRect(px + cw / 2 - 2.2, py + (up ? ch - 12 : 2), 2.6, 10);                                        // the lacing between rows
    x.fillStyle = G(255); for (const [dx, dy] of [[.24, .26], [.76, .26], [.24, .74], [.76, .74]]) { x.beginPath(); x.arc(px + (cw - 3) * dx, py + (ch - 3) * dy, 2.1, 0, TAU); x.fill(); }
  }
}
function bodyCanvas(e) {
  return e.paint(1024, 1024, x => {
    const { G, soft, line, curve } = carver(x), rr = rng(17), py = m => (1.56 - m) * 513.8;
    x.fillStyle = G(128); x.fillRect(0, 0, 1024, 1024);
    // --- the robe: folds falling from the belt, a rolled hem, the overlap of the front closing on the right side ---
    for (let k = 0; k < 19; k++) { const xk = (k + rr() * .6) / 19 * 1024, sw = (rr() - .5) * 44, top = py(1.02) + rr() * 30; curve([xk, top], [xk + sw * .3, 420], [xk + sw, 556], 30, 176); curve([xk + 22, top + 18], [xk + 22 + sw * .3, 430], [xk + 20 + sw, 556], 12, 78); }
    for (let k = 0; k < 7; k++) { const s = k % 2 ? 1 : -1, x0 = 512 + s * (150 + rr() * 90), y0 = 70 + rr() * 110; curve([x0, y0], [x0 - s * 40, y0 + 50], [x0 - s * (70 + rr() * 60), y0 + 70 + rr() * 60], 13, 98); }
    line([[0, 548], [1024, 548]], 22, 196); line([[0, 531], [1024, 531]], 4, 60, 2);
    x.fillStyle = G(180); x.fillRect(0, py(1.075), 1024, 24); line([[0, py(1.075) - 1], [1024, py(1.075) - 1]], 3.5, 56, 2); line([[0, py(1.075) + 25], [1024, py(1.075) + 25]], 3.5, 56, 2);
    x.fillStyle = G(226); x.beginPath(); x.roundRect(528, py(1.075) + 3, 34, 18, 5); x.fill(); x.fillStyle = G(120); x.beginPath(); x.arc(552, py(1.075) + 12, 4, 0, TAU); x.fill();
    curve([548, 4], [470, 120], [318, py(1.075)], 15, 200); curve([557, 16], [482, 132], [330, py(1.075)], 4, 58, 2);
    curve([476, 4], [492, 50], [520, 78], 12, 196); curve([318, py(1.075) + 26], [300, 420], [288, 556], 6, 62, 2); curve([330, py(1.075) + 26], [312, 420], [300, 556], 12, 184);
    line([[1, 0], [1, 560]], 5, 70, 2); line([[1023, 0], [1023, 560]], 5, 70, 2);
    // --- armour: lacquered plates laced in rows, overlapping downward on the chest and upward below it ---
    plates(x, G, 0, 568, 640, 312, 20, 8, true); x.fillStyle = G(190); x.fillRect(0, 568, 640, 9); x.fillRect(0, 871, 640, 9);
    plates(x, G, 648, 568, 376, 184, 8, 5, false); x.fillStyle = G(190); x.fillRect(648, 744, 376, 8);
    // --- sleeve: rings of folds gathering toward the elbow, and a thick cuff ---
    for (let k = 0; k < 6; k++) { const y0 = 800 + k * 30 + rr() * 14, d = (rr() - .5) * 60, x0 = 648 + rr() * 150, x1 = x0 + 150 + rr() * 150; curve([x0, y0], [(x0 + x1) / 2, y0 + d], [x1, y0 + d * .4], 16, 152); curve([x0 + 10, y0 + 11], [(x0 + x1) / 2, y0 + 11 + d], [x1 - 10, y0 + 11 + d * .4], 6, 100, 3); }
    x.fillStyle = G(186); x.fillRect(648, 996, 376, 28); line([[648, 993], [1024, 993]], 4, 56, 2);
    // --- leg wrappings and the scarf ---
    for (let k = 0; k < 6; k++) { const y0 = 896 + k * 22; line([[320, y0], [640, y0 + 8]], 10, 150); line([[320, y0 + 8], [640, y0 + 16]], 3, 92, 2); }
  });
}
// the head, unrolled like a map: longitude a (0 is the nose, positive toward the figure's left) and latitude b, in radians
function headCanvases(e, v) {
  const W = 1024, H = 512, X = a => 256 + a * 163, Y = b => 256 - b * 163;
  const hairline = [[0, .56], [.6, .53], [1.0, .42], [1.3, .26], [1.75, .1], [2.2, -.25], [Math.PI, -.45]];
  const hairPath = x => { x.beginPath(); x.moveTo(X(-Math.PI), 0); for (let i = hairline.length - 1; i >= 0; i--) x.lineTo(X(-hairline[i][0]), Y(hairline[i][1])); for (const p of hairline) x.lineTo(X(p[0]), Y(p[1])); x.lineTo(X(Math.PI), 0); x.closePath(); };
  const wrap = (x, draw) => { for (const o of [-W, 0, W]) { x.save(); x.translate(o, 0); draw(); x.restore(); } };
  const hc = e.paint(W, H, x => {
    const { G, soft, line, curve } = carver(x), rr = rng(31 + v * 7);
    x.fillStyle = G(128); x.fillRect(0, 0, W, H);
    wrap(x, () => {
      // hair combed up toward the knot, a plait down the back of the head
      x.fillStyle = G(158); hairPath(x); x.fill();
      x.save(); hairPath(x); x.clip();
      for (let i = 0; i < 150; i++) { const xi = X(-Math.PI) + (i + rr() * .5) / 150 * W, sway = (rr() - .5) * 26; x.strokeStyle = G(i % 2 ? 92 : 206); x.lineWidth = 2 + rr() * 1.6; x.beginPath(); x.moveTo(xi, 0); x.quadraticCurveTo(xi + sway, 150, xi + sway * .4, 330); x.stroke(); }
      for (let k = 0; k < 9; k++) { const y0 = 40 + k * 30, xb = X(Math.PI); line([[xb - 15, y0], [xb, y0 + 16], [xb + 15, y0]], 8, 220, 3); line([[xb - 16, y0 + 12], [xb, y0 + 28], [xb + 16, y0 + 12]], 3, 60, 2); }
      x.restore();
      soft(() => { hairPath(x); }, 5, 60, 2);
      for (const s of [-1, 1]) {
        // brow, eye, the flank of the nose, cheek fold
        curve([X(s * .13), Y(.24)], [X(s * .38), Y(.34 + v * .02)], [X(s * .64), Y(.2)], 17, 204); curve([X(s * .15), Y(.27)], [X(s * .38), Y(.37 + v * .02)], [X(s * .62), Y(.25)], 5, 240, 3);
        const eg = x.createRadialGradient(X(s * .37), Y(.1), 2, X(s * .37), Y(.1), 31); eg.addColorStop(0, 'rgba(92,92,92,.85)'); eg.addColorStop(1, 'rgba(128,128,128,0)'); x.fillStyle = eg; x.fillRect(X(s * .37) - 32, Y(.1) - 24, 64, 48);
        const eye = () => { x.moveTo(X(s * .2), Y(.085)); x.quadraticCurveTo(X(s * .37), Y(.2), X(s * .55), Y(.1)); x.quadraticCurveTo(X(s * .37), Y(.025), X(s * .2), Y(.085)); };
        x.fillStyle = G(170); x.beginPath(); eye(); x.fill(); soft(eye, 3.4, 232, 2);
        curve([X(s * .22), Y(.09)], [X(s * .37), Y(.11)], [X(s * .53), Y(.1)], 2.2, 70, 2);
        curve([X(s * .09), Y(.2)], [X(s * .1), Y(-.05)], [X(s * .16), Y(-.2)], 9, 92); soft(() => x.arc(X(s * .1), Y(-.215), 9, 0, TAU), 5, 196, 3);
        x.fillStyle = G(34); x.beginPath(); x.ellipse(X(s * .055), Y(-.265), 5.5, 3.4, 0, 0, TAU); x.fill();
        curve([X(s * .18), Y(-.2)], [X(s * .27), Y(-.34)], [X(s * .27), Y(-.5)], 5, 96, 3);
        if (v === 0) { curve([X(s * .025), Y(-.325)], [X(s * .17), Y(-.33)], [X(s * .33), Y(-.5)], 11, 222); for (let k = 0; k < 5; k++) curve([X(s * (.04 + k * .012)), Y(-.31 - k * .012)], [X(s * .17), Y(-.32 - k * .014)], [X(s * .32), Y(-.48 - k * .012)], 1.4, 80, 1); }
        // ear
        soft(() => x.ellipse(X(s * 1.52), Y(-.03), 13, 29, 0, 0, TAU), 7, 222, 3); x.fillStyle = G(74); x.beginPath(); x.ellipse(X(s * 1.5), Y(-.02), 5.5, 15, 0, 0, TAU); x.fill();
      }
      // mouth: lips either side of a firm line, and a tuft below it
      soft(() => { x.moveTo(X(-.19), Y(-.42)); x.quadraticCurveTo(X(-.09), Y(-.365), X(0), Y(-.4)); x.quadraticCurveTo(X(.09), Y(-.365), X(.19), Y(-.42)); }, 9, 198);
      curve([X(-.15), Y(-.465)], [X(0), Y(-.55)], [X(.15), Y(-.465)], 11, 192); curve([X(-.21), Y(-.43)], [X(0), Y(-.452)], [X(.21), Y(-.43)], 3, 30, 2);
      if (v === 1) { line([[X(0), Y(-.58)], [X(0), Y(-.74)]], 15, 214); for (let k = -2; k <= 2; k++) line([[X(k * .012), Y(-.58)], [X(k * .016), Y(-.75)]], 1.4, 84, 1); }
    });
  });
  const mc = e.paint(W, H, x => { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; wrap(x, () => { hairPath(x); x.fill(); }); });
  return [hc, mc];
}
// turn carved height into fired clay: a normal map, and colour that is darker in the cuts and mottled like earth
function clay(e, canvas, seed, depth, mask) {
  const w = canvas.width, h = canvas.height, f = e.field(e.grain(canvas, .05, seed, 64)), n1 = e.fbm(512, 3, 5, seed + 1), n2 = e.fbm(512, 20, 4, seed + 2), mk = mask ? e.field(mask) : null, sx = 512 / w, sy = 512 / h;
  const map = e.data(w, h, d => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, j = ((y * sy | 0) & 511) * 512 + ((x * sx | 0) & 511), a = n1[j], b = n2[j];
      const k = (.58 + .56 * f[i]) * (.86 + .3 * a) * (.93 + .14 * b) * (mk ? 1 - .2 * mk[i] : 1), dust = clamp((a - .52) * 5) * .16;
      d[i * 4] = clamp(k * (178 + dust * 60 + (b - .5) * 14), 0, 255); d[i * 4 + 1] = clamp(k * (156 + dust * 70), 0, 255); d[i * 4 + 2] = clamp(k * (134 + dust * 84 - (a - .5) * 22), 0, 255); d[i * 4 + 3] = 255;
    }
  });
  return { map, normalMap: e.normal(f, w, h, depth) };
}

// ---------- the figures. lod 0 stands at the glass, 1 a few rows back, 2 fills the far ranks ----------
// kind 0: armoured, right hand closed around a lost spear; 1: armoured, arms at the sides; 2: the robed vanguard
function body(e, lod, kind) {
  const T = e.THREE, M = e.M, P = [], sg = [28, 12, 6][lod], rw = [26, 10, 4][lod], as = [12, 6, 4][lod], ar = [14, 6, 2][lod];
  const add = (g, m, c) => P.push([g, m, c]);
  add(remap(new T.BoxGeometry(.4, .036, .4), PLAIN), M(0, .018, 0), 0xd8d0c6);
  if (lod < 2) for (const sx of [-1, 1]) {
    add(remap(new T.BoxGeometry(.105, .07, .27), PLAIN), M(sx * .095, .071, .05), 0xcfc6bc);
    add(tube(T, [[sx * .1, .6, 0, .09], [sx * .098, .4, 0, .078], [sx * .095, .22, 0, .066], [sx * .095, .09, .005, .06]], as, lod ? 3 : 6, WRAP));
  } else add(remap(new T.BoxGeometry(.3, .5, .17), PLAIN), M(0, .29, 0), 0xcfc6bc);
  add(loft(T, [[.47, .245, .175, 0], [.5, .25, .178, 0], [.62, .238, .168, 0], [.8, .215, .155, 0], [.98, .195, .145, .005], [1.05, .185, .14, .008], [1.12, .188, .148, .012], [1.22, .194, .153, .014], [1.34, .212, .15, .008], [1.42, .222, .132, 0], [1.475, .19, .112, -.005], [1.525, .1, .085, -.008], [1.56, .06, .06, -.008]], sg, rw, ROBE, 2.3));
  if (kind < 2) add(loft(T, [[.9, .2, .152, .006], [.9, .224, .172, .006], [1.0, .213, .163, .008], [1.06, .207, .159, .01], [1.22, .216, .173, .016], [1.34, .23, .168, .01], [1.42, .24, .15, .002], [1.48, .205, .128, -.003], [1.53, .125, .104, -.006]], sg, Math.max(4, rw >> 1), PLATE, 2.3));
  for (const sx of [-1, 1]) {
    const bent = kind === 0 && sx < 0, up = [[sx * .14, 1.44, -.005, .05], [sx * .232, 1.405, -.008, .074], [sx * .262, 1.29, -.012, .073]];
    const path = bent ? [...up, [sx * .278, 1.185, -.02, .071], [sx * .268, 1.15, .07, .068], [sx * .248, 1.15, .19, .068], [sx * .24, 1.15, .245, .073]] : [...up, [sx * .275, 1.17, -.015, .07], [sx * .272, 1.05, .012, .066], [sx * .262, .94, .045, .069], [sx * .26, .9, .055, .073]];
    add(tube(T, path, as, ar, SLEEVE));
    if (kind < 2 && lod < 2) add(tube(T, [[sx * .15, 1.47, -.005, .05], [sx * .24, 1.415, -.008, .094], [sx * .266, 1.3, -.011, .092], [sx * .276, 1.215, -.013, .095]], as, lod ? 3 : 6, PAUL));
    const hs = [10, 6, 4][lod], hand = g => remap(g, PLAIN);
    if (bent) { add(hand(new T.SphereGeometry(1, hs, hs - 2)), M(sx * .238, 1.15, .298, 0, 0, 0, .047, .054, .052), 0xf0e8de); if (!lod) add(hand(new T.SphereGeometry(1, 6, 5)), M(sx * .215, 1.19, .3, 0, 0, 0, .017, .03, .02), 0xf0e8de); }
    else { add(hand(new T.SphereGeometry(1, hs, hs - 2)), M(sx * .262, .835, .064, .16, 0, sx * .06, .021, .076, .037), 0xf0e8de); if (!lod) add(hand(new T.SphereGeometry(1, 6, 5)), M(sx * .256, .862, .098, .3, 0, 0, .012, .034, .014), 0xf0e8de); }
  }
  add(remap(new T.CylinderGeometry(.052, .058, .13, [12, 8, 5][lod], 1, true), PLAIN), M(0, 1.575, -.006), 0xe6ded4);
  if (lod < 2) add(remap(new T.TorusGeometry(.082, .031, lod ? 5 : 8, lod ? 10 : 18), WRAP), M(0, 1.548, -.004, Math.PI / 2, 0, 0, 1, 1, .8));
  const g = e.merge(P), n = g.attributes.normal, p = g.attributes.position, c = g.attributes.color;
  // dust settles on what faces up; the undersides and the feet stay dark
  for (let i = 0; i < p.count; i++) { const k = (.84 + .2 * Math.max(0, n.getY(i)) - .16 * Math.max(0, -n.getY(i))) * (.86 + .14 * clamp(p.getY(i) / .9)); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); }
  return g;
}
// the head is a sphere pushed into shape: jaw, brow, eye sockets, nose, cheeks, chin. v picks one of two faces.
function head(e, lod, v) {
  const T = e.THREE, M = e.M, g = new T.SphereGeometry(1, [36, 16, 7][lod], [26, 12, 5][lod]), p = g.attributes.position, gs = (x, w) => Math.exp(-x * x / (w * w));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), b = Math.asin(clamp(y, -1, 1)), ax = Math.abs(a), jaw = Math.max(0, -y);
    let X = x * (.079 + v * .003) * (1 - (.3 - v * .06) * Math.pow(jaw, 1.5) + .05 * Math.max(0, y)), Y = y * (.114 - v * .004), Z = z * (z > 0 ? .093 : .099);
    if (z > 0) {
      const nose = (b < .2 ? Math.pow(clamp((.2 - b) / .44), 1.3) : 0) * (b < -.22 ? gs(b + .22, .06) : 1);
      let d = (.025 + v * .003) * gs(a, .13) * nose + .006 * gs(b - .27, .085) * gs(ax, .75) - .0065 * gs(ax - .37, .17) * gs(b - .1, .085) + .0045 * gs(ax - .52, .26) * gs(b + .14, .2);
      d += .006 * gs(a, .3) * gs(b + .43, .12) + (.007 + v * .002) * gs(a, .36) * gs(b + .84, .2);
      Z += d * Math.min(1, z * 3);
    }
    const hl = ax < .6 ? .55 : ax < 1.3 ? .55 - (ax - .6) * .42 : ax < 1.75 ? .26 - (ax - 1.3) * .36 : .1 - (ax - 1.75) * .4, hair = clamp((b - hl) * 9) * .0045;
    p.setXYZ(i, X * (1 + hair / .08), Y * (1 + hair / .11), Z * (1 + hair / .09));
  }
  g.computeVertexNormals();
  const hairUV = [.6, .86, .9, .97], skinUV = [.47, .3, .53, .36], P = [[g]], kx = v ? .012 : -.036, ks = [12, 8, 5][lod];
  P.push([remap(new T.SphereGeometry(1, ks, ks - 2), hairUV), M(kx, .128, -.028, .25, 0, v ? 0 : .3, .047, .04, .05), 0xe8e0d8]);                 // the knot of hair, worn to the right
  if (lod < 2) P.push([remap(new T.CylinderGeometry(.03, .034, .022, ks, 1, true), hairUV), M(kx * .9, .098, -.024, .25, 0, v ? 0 : .3), 0xc8c0b8]);
  if (!lod) for (const s of [-1, 1]) P.push([remap(new T.SphereGeometry(1, 8, 6), skinUV), M(s * .081, -.004, .004, 0, 0, s * -.12, .011, .03, .017)]);
  const out = e.merge(P), n = out.attributes.normal, c = out.attributes.color;
  for (let i = 0; i < n.count; i++) { const k = .86 + .2 * Math.max(0, n.getY(i)) - .14 * Math.max(0, -n.getY(i)); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); }
  return out;
}

export default {
  id: 'warriors', name: 'Terracotta warriors',
  alt: 'Ranks of terracotta warriors standing in the corridors of their pit, seen from above their front line, with shafts of light falling through the dusty hall',
  frame(a) { const h = Math.max(2.9 / a, 4.4), w = h * a; return { w, h, D: 1.3 * Math.max(w, h), unit: 1, eyeY: .19 * h }; },

  build(e) {
    const { THREE: T, scene, F, mesh, std, M } = e, { w, h, D, eyeY } = F, yf = eyeY - 3.6, r = rng(5);
    const P = 5.7, WW = 2.5, wh = 1.62, zw = -3.5, V3 = (x, y, z) => new T.Vector3(x, y, z);
    scene.fog = new T.FogExp2(0x2c241c, .0118);
    e.post.bloom.value = .15; e.post.exposure.value = 1.12; e.post.vig.value = .66; e.post.tint.value.setRGB(1.02, 1, .97);
    e.bloomThreshold(1.05);

    // ---------- light: the sun through the skylights makes a lattice of pools, twelve metres apart ----------
    const sd = V3(-.55, .75, .32).normalize(), TILE = 24, PX = .35, PZ = -.7;
    e.sky({ zen: 0x0e0d0c, hor: 0x2a2018, gnd: 0x16100b, glow: 0, moonDir: V3(0, -1, 0), moonSize: .001, cloud: 0, stars: 0, env: .9 });
    e.sun([sd.x, sd.y, sd.z], 0xffdcb0, 5.2, { center: [0, yf, -9], size: 17, dist: 60, map: 2048, nbias: .03 });
    scene.add(new T.HemisphereLight(0x5c6c86, 0x2e2012, 1.2));
    const cookie = e.canvasTex(256, 256, x => {
      x.fillStyle = '#4c4c4c'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = 16;
      for (const o of [-256, 0, 256]) for (const q of [-256, 0, 256]) { x.fillRect(64 - 19 + o, 64 - 15 + q, 38, 30); x.fillRect(192 - 19 + o, 192 - 15 + q, 38, 30); }
    }, { rep: [1, 1] });
    const ckU = { tCookie: { value: cookie }, ckP: { value: new T.Vector4(sd.x / sd.y, sd.z / sd.y, yf, 1 / TILE) }, ckO: { value: new T.Vector2(.25 - PX / TILE, .75 - PZ / TILE) } };
    const lit = m => {
      m.onBeforeCompile = s => {
        Object.assign(s.uniforms, ckU);
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCkW;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 ckw = vec4( transformed, 1.0 );\n#ifdef USE_INSTANCING\nckw = instanceMatrix * ckw;\n#endif\nvCkW = ( modelMatrix * ckw ).xyz; }');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCkW; uniform sampler2D tCookie; uniform vec4 ckP; uniform vec2 ckO;')
          .replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n\t\tdirectLight.color *= texture2D( tCookie, ( vCkW.xz - ckP.xy * ( vCkW.y - ckP.z ) ) * ckP.w + ckO ).r;'));
      };
      return m;
    };
    const pools = []; for (let i = -2; i <= 2; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2 === 0) pools.push([PX + i * 12, PZ - j * 12]);

    // ---------- the pit: brick floor and rammed-earth walls ----------
    const brick = e.blocks({ cols: 3, rows: 6, base: [104, 92, 80], vary: 15, gap: 3, seed: 3, depth: 3.5, wear: .55, rep: [76 / 1.5, 140 / 1.5] });
    mesh(new T.PlaneGeometry(76, 140).rotateX(-Math.PI / 2), lit(std({ ...brick, roughness: 1 })), { p: [0, yf, -58], cast: false });
    {
      // the sides show the layers the earth was rammed in; the tops still carry the print of the roof timbers that lay across them
      const lay = e.fbm(256, 4, 6, 9), side = e.shade(lay, 256, (v, i) => { const y = i >> 8, b = Math.pow(.5 + .5 * Math.sin(y * .44 + v * 5), 3), c = 92 + v * 58 - b * 26; return [c * 1.1, c * .92, c * .7]; }, { rep: [1, 1] });
      const sideN = e.normal(Float32Array.from(lay, (v, i) => v * .6 + .25 * Math.pow(.5 + .5 * Math.sin((i >> 8) * .44 + v * 5), 3)), 256, 256, 5, { rep: [1, 1] });
      const tf = e.fbm(256, 6, 5, 14), tg = e.fbm(256, 2, 3, 15), topH = Float32Array.from(tf, (v, i) => .3 * Math.pow(.5 + .5 * Math.cos((i >> 8) / 256 * TAU * 7 + (v - .5) * 2.5), .8) * clamp(tg[i] * 2.4 - .5) + .7 * v);
      const top = e.shade(topH, 256, (v, i) => { const c = 78 + v * 60 + tf[i] * 40; return [c * 1.1, c * .93, c * .72]; }, { rep: [1, 1] }), topN = e.normal(topH, 256, 256, 5, { rep: [1, 1] });
      const len = 118, g = new T.BoxGeometry(WW, wh, len, 8, 4, 150), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i), y = p.getY(i); const z = p.getZ(i), t = y / wh + .5;
        if (Math.abs(n.getY(i)) > .5) uv.setXY(i, x / 2.25, z / 2.25); else if (Math.abs(n.getX(i)) > .5) uv.setXY(i, z / 2.4, y / 2.4); else uv.setXY(i, x / 2.4, y / 2.4);
        x *= 1 + .07 * (1 - t) + .025 * Math.sin(z * 1.3 + y * 4) + .02 * Math.sin(z * .31 + 2);
        if (t > .99) y += .07 * Math.sin(x * 2.1 + z * .7) * Math.sin(z * .23 + 1) + .05 * Math.sin(z * .09 + x) - .2 * Math.pow(Math.abs(p.getX(i)) / (WW / 2), 5);
        else if (t > .7) x *= 1 - .03 * Math.max(0, Math.sin(z * 2.3 + y * 9));
        p.setXYZ(i, x, y, z);
      }
      g.computeVertexNormals();
      const sm = lit(std({ map: side, normalMap: sideN, roughness: 1 })), tm = lit(std({ map: top, normalMap: topN, roughness: 1 }));
      const mats = []; for (let i = -5; i < 5; i++) mats.push(M((i + .5) * P, yf + wh / 2, zw - len / 2));
      e.inst(g, [sm, sm, tm, sm, sm, sm], mats);
    }

    // ---------- the army ----------
    {
      const skin = clay(e, bodyCanvas(e), 3, 5), faces = [0, 1].map(v => { const [hc, mc] = headCanvases(e, v); return clay(e, hc, 40 + v * 9, 5.5, mc); });
      const bodyM = lit(std({ ...skin, vertexColors: true, roughness: .93 })), headM = faces.map(f => lit(std({ ...f, vertexColors: true, roughness: .9 })));
      const B = [0, 1, 2].map(() => [0, 1, 2].map(() => ({ m: [], c: [] }))), H = [0, 1, 2].map(() => [0, 1].map(() => ({ m: [], c: [] }))), eye = V3(0, eyeY, D);
      const put = (x, z, kind) => {
        if (r() < .03) return;                                    // a few gaps in the ranks
        const s = .95 + r() * .09, sw = s * (.95 + r() * .11), px = x + (r() - .5) * .1, pz = z + (r() - .5) * .12, ry = (r() - .5) * .18, m = M(px, yf, pz, 0, ry, 0, sw, s, sw);
        const k = .84 + r() * .3, tone = r(), c = new T.Color().setRGB(k * (1 - tone * .05), k * (.97 + (tone - .5) * .05), k * (.93 + (tone - .5) * .12)), d = Math.hypot(px - eye.x, pz - eye.z), lod = d < 13 ? 0 : d < 29 ? 1 : 2;
        B[lod][kind].m.push(m); B[lod][kind].c.push(c);
        if (lod === 2 && r() < .03) return;                       // and, far back, a few whose heads were never found
        const hv = r() < .55 ? 0 : 1, hm = m.clone().multiply(M(0, 1.69, .004, (r() - .5) * .12, (r() - .5) * .34, (r() - .5) * .08, .96 + r() * .08));
        H[lod][hv].m.push(hm); H[lod][hv].c.push(c.clone().multiplyScalar(1.04));
      };
      const half = Math.min(28, w * .68 + 1.3);
      for (const z of [.9, -.45, -1.8]) for (let k = -Math.ceil(half / .8); k < Math.ceil(half / .8); k++) put((k + .5) * .8, z, 2);
      for (let i = -4; i <= 4; i++) {
        const a = Math.abs(i), z0 = [-4.5, -8, -26, -45, -60][a];
        for (let z = z0; z > -74; z -= 1.3) for (const dx of [-1.2, -.4, .4, 1.2]) put(i * P + dx, z, r() < .6 ? 0 : 1);
      }
      for (let lod = 0; lod < 3; lod++) {
        for (let kind = 0; kind < 3; kind++) if (B[lod][kind].m.length) e.inst(body(e, lod, kind), bodyM, B[lod][kind].m, B[lod][kind].c, { cast: lod < 2 });
        for (let v = 0; v < 2; v++) if (H[lod][v].m.length) e.inst(head(e, lod, v), headM[v], H[lod][v].m, H[lod][v].c, { cast: lod < 2 });
      }
    }

    // ---------- the hall over the pit ----------
    const RR = 46, cy = yf - 28, roofY = x => cy + Math.sqrt(RR * RR - x * x);
    {
      const arc = 1.5, len = 160, zc = -58, steel = std({ color: 0x2c3036, roughness: .6, metalness: .4 });
      mesh(new T.CylinderGeometry(RR, RR, len, 40, 1, true, -arc / 2, arc).rotateX(-Math.PI / 2), std({ color: 0x24262a, roughness: .9, side: T.BackSide }), { p: [0, cy, zc], cast: false, recv: false });
      const ribs = [], beams = [], ties = [], sky = [];
      for (let z = 16; z > -132; z -= 6) { ribs.push(M(0, cy, z)); for (let k = -4; k < 4; k++) { const a = (k + .5) * .17; const a2 = a + .085 * (k % 2 ? 1 : -1), a1 = a - .085 * (k % 2 ? 1 : -1), R1 = RR - 1.1, A = V3(R1 * Math.sin(a1), cy + R1 * Math.cos(a1), z), Bq = V3(R1 * Math.sin(a2), cy + R1 * Math.cos(a2), z - 6), dz = Bq.clone().sub(A), L = dz.length(), ry = V3(Math.sin(a), Math.cos(a), 0); dz.normalize(); ties.push(new T.Matrix4().makeBasis(V3().crossVectors(ry, dz).normalize(), ry, dz).scale(V3(.09, .09, L)).setPosition(A.add(Bq).multiplyScalar(.5))); } }
      for (const a of [-.68, -.51, -.34, -.17, 0, .17, .34, .51, .68]) beams.push(M((RR - .5) * Math.sin(a), cy + (RR - .5) * Math.cos(a), zc, 0, 0, -a, .22, .3, len));
      e.inst(new T.TorusGeometry(RR - .5, .26, 5, 40, arc).rotateZ(Math.PI / 2 - arc / 2), steel, ribs, null, { cast: false });
      e.inst(new T.TorusGeometry(RR - 1.7, .1, 4, 40, arc).rotateZ(Math.PI / 2 - arc / 2), steel, ribs, null, { cast: false });
      e.inst(new T.BoxGeometry(1, 1, 1), steel, beams, null, { cast: false }); e.inst(new T.BoxGeometry(1, 1, 1), steel, ties, null, { cast: false });
      // each pool of light has its skylight, where the ray through the middle of the pool leaves the roof
      for (const [px, pz] of pools) { let t = 23; for (let k = 0; k < 4; k++) t = (roofY(px + sd.x * t) - .9 - yf) / sd.y; const x = px + sd.x * t, a = Math.asin(clamp(x / RR, -1, 1)); sky.push(M(x, roofY(x) - .9, pz + sd.z * t, 0, 0, -a)); }
      e.inst(new T.PlaneGeometry(4.6, 3.8).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(4.2, 3.5, 2.5), fog: false }), sky, null, { cast: false, recv: false });
      const hw = RR * Math.sin(arc / 2), wy = roofY(hw) - yf, wallM = std({ color: 0x3a3028, roughness: .95 });
      for (const sx of [-1, 1]) mesh(new T.BoxGeometry(1, wy, len), wallM, { p: [sx * hw, yf + wy / 2, zc], cast: false });
      // the far wall, with a band of tall windows burning through the dust
      const winT = e.canvasTex(512, 128, (x, cw, ch) => { x.fillStyle = '#000'; x.fillRect(0, 0, cw, ch); for (let i = 0; i < 16; i++) { const g = x.createLinearGradient(0, 20, 0, 108); g.addColorStop(0, '#ffe9c4'); g.addColorStop(1, '#b98a58'); x.fillStyle = g; x.fillRect(i * 32 + 5, 20, 22, 88); x.fillStyle = '#000'; x.fillRect(i * 32 + 15, 20, 2, 88); x.fillRect(i * 32 + 5, 62, 22, 2); } });
      mesh(new T.PlaneGeometry(2 * hw, 30), wallM, { p: [0, yf + 15, -136], cast: false });
      mesh(new T.PlaneGeometry(2 * hw * .9, 9), new T.MeshBasicMaterial({ map: winT, color: new T.Color(2.6, 2.2, 1.7) }), { p: [0, yf + 12, -135.8], cast: false, recv: false });
    }

    // ---------- shafts of light and drifting dust ----------
    const shafts = [];
    {
      const sx = V3().crossVectors(sd, V3(0, 0, 1)).normalize(), rm = new T.Matrix4().makeBasis(sx, sd, V3().crossVectors(sx, sd));
      const st = e.canvasTex(64, 256, (x, cw, ch) => {
        const g = x.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.6, 'rgba(255,255,255,.6)'); g.addColorStop(.93, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, cw, ch);
        const g2 = x.createLinearGradient(0, 0, cw, 0); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(.22, 'rgba(0,0,0,.25)'); g2.addColorStop(.5, 'rgba(0,0,0,0)'); g2.addColorStop(.78, 'rgba(0,0,0,.25)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g2; x.fillRect(0, 0, cw, ch);
      });
      for (const [px, pz] of pools) {
        const L = (roofY(px + sd.x * 23) - yf) / sd.y, op = .2 * Math.exp(pz * .012) * (Math.abs(px) < 1 && pz > -5 ? .8 : 1);
        const m = mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: st, color: 0xffd6a0, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide }), { cast: false, recv: false, order: 30 });
        m.quaternion.setFromRotationMatrix(rm); m.scale.set(4.6, L, 1); m.position.set(px, yf, pz).addScaledVector(sd, L / 2); shafts.push({ m, op, p: px * 1.7 + pz });
      }
    }
    const du = [e.points(90, { order: 45 }), e.points(12, { order: 60 })], db = [[], []], rd = rng(77);
    for (let i = 0; i < 90; i++) { const pl = pools[rd() * 3 | 0], t = rd() * 9, z = pl[1] + sd.z * t + (rd() - .5) * 3; db[0].push({ x: pl[0] + sd.x * t + (rd() - .5) * 3.6, y: yf + .3 + sd.y * t, z, a: .2 + rd() * .4, sp: .08 + rd() * .16, p: rd() * TAU, s: .016 + rd() * .022, b: .5 + rd() * .9 }); }
    for (let i = 0; i < 12; i++) { const z = .4 + rd() * 3, k = (D - z) / D; db[1].push({ x: (rd() - .5) * w * k, y: eyeY + (rd() - .5) * h * .8 * k, z, a: .08 + rd() * .12, sp: .1 + rd() * .15, p: rd() * TAU, s: .01 + rd() * .01, b: .2 + rd() * .3 }); }

    return {
      update(t, dt, inp) {
        for (const s of shafts) s.m.material.opacity = s.op * (.84 + .16 * Math.sin(t * .23 + s.p));
        du.forEach((Pt, k) => {
          Pt.obj.visible = inp.particles; if (!inp.particles) return;
          db[k].forEach((b, i) => {
            Pt.pos[i * 3] = b.x + b.a * Math.sin(t * b.sp + b.p) + (k ? inp.ix * .05 : 0);
            Pt.pos[i * 3 + 1] = b.y + b.a * .5 * Math.sin(t * b.sp * 1.4 + b.p * 2) - (k ? inp.iy * .05 : 0);
            Pt.pos[i * 3 + 2] = b.z + b.a * .4 * Math.cos(t * b.sp * .7 + b.p);
            const br = b.b * (.6 + .4 * Math.sin(t * b.sp * 5 + b.p * 3));
            Pt.col[i * 3] = br; Pt.col[i * 3 + 1] = br * .8; Pt.col[i * 3 + 2] = br * .54; Pt.size[i] = b.s;
          });
          Pt.flush();
        });
      },
    };
  },
};
