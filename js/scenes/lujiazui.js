// Lujiazui from straight above. The eye hangs over the street between the three giants: the crown of Shanghai
// Tower comes up to just under the glass and the streets lie a full tower's height further down, so every tower
// leans away from the point below the eye and swings as the eye moves. The city is the same scale model as the
// skyline scene (1 unit = 50 m) laid on its back: up in the city is towards the glass, north is up the screen.
import { TAU, rng, clamp } from '../engine.js';
import { BAY, FLOOR, TU, TV, facade } from './pudong.js';

// the layout in city units: the point under the eye is the origin, x runs east and z south
const ST = [-.55, 2.6], JM = [-1.55, -1.5], WF = [2.05, 1.2], OP = [-1.3, -6.6], RB = [.78, -4.3], PARK = [3.7, -7, 2.3, 2];
const BANK = [8, 9, 21.2], RR = BANK[2] - .95, AVX = .7809, AVZ = .6247;      // the river bends round the district: outside this circle is water

// thin mist lies over the streets and thins out with height, so the ground is soft and the crowns are crisp
const HAZE = `uniform vec3 hazeCol, hz;
vec3 haze(vec3 c, vec3 w){ return mix(c, hazeCol, hz.z * exp(-max((w.z - hz.x) * hz.y, 0.) * .25)); }`;
const VERT = `attribute vec3 color; varying vec2 vUv; varying vec3 vCol, vN, vW, vP;
void main(){ vUv = uv; vCol = color; vP = position; vN = mat3(modelMatrix) * normal; vec4 wp = modelMatrix * vec4(position, 1.); vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`;
// a glass wall at night: lit windows, a little sky on the glass (more where it slopes back), the glow of the street at its foot
const WALL_F = `uniform sampler2D map; uniform vec3 glass, street, tint; varying vec2 vUv; varying vec3 vCol, vN, vW;
${HAZE}
void main(){
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
  float fac = .5 + .5 * dot(N.xy, vec2(.6, .8)), hgt = max((vW.z - hz.x) * hz.y, 0.);
  vec3 col = texture2D(map, vUv).rgb * vCol * tint * (.6 + .5 * fac) + glass * (.3 + fac + 2.5 * max(N.z, 0.)) + street * exp(-hgt * 1.3) * (.5 + .5 * fac);
  gl_FragColor = vec4(haze(col, vW), 1.);
}`;
const FLAT_F = `uniform sampler2D map; uniform float gain; varying vec2 vUv; varying vec3 vCol, vW;
${HAZE}
void main(){ gl_FragColor = vec4(haze(texture2D(map, vUv).rgb * vCol * gain, vW), 1.); }`;
// the ground: a sharp painting of the middle of the district inside a wider, softer one, and ripples on the river
const GROUND_F = `uniform sampler2D map, map2, tN; uniform vec4 rect, rect2, bank; uniform vec3 base; uniform float time, gain; varying vec3 vP, vW;
${HAZE}
void main(){
  vec2 c = vP.xz, u1 = vec2((c.x - rect.x) / rect.z, 1. - (c.y - rect.y) / rect.w), u2 = vec2((c.x - rect2.x) / rect2.z, 1. - (c.y - rect2.y) / rect2.w), q1 = abs(u1 - .5) * 2., q2 = abs(u2 - .5) * 2.;
  vec3 col = mix(texture2D(map, u1).rgb, base, smoothstep(.9, 1., max(q1.x, q1.y)));
  col = mix(texture2D(map2, u2).rgb, col, smoothstep(.94, 1., max(q2.x, q2.y)));
  float rd = length(c - bank.xy) - bank.z, n = texture2D(tN, c * .09 + time * vec2(.006, .004)).r * texture2D(tN, c * .21 - time * vec2(.005, .007)).g;
  col += vec3(.5, .4, .32) * smoothstep(.27, .5, n) * (.02 + .22 * exp(-max(rd, 0.) * .45)) * step(0., rd);
  gl_FragColor = vec4(haze(col * gain, vW), 1.);
}`;
const PEARL_F = `uniform sampler2D map; uniform vec3 colA, colB; varying vec2 vUv; varying vec3 vCol, vN, vW;
${HAZE}
void main(){
  vec3 N = normalize(vN), E = normalize(cameraPosition - vW); float ndv = max(dot(N, E), 0.); vec3 t = texture2D(map, vUv).rgb;
  vec3 col = colA * (t.r * (1.3 + .7 * N.z) + .16) * (.5 + .5 * ndv) + colB * t.g * 2.2 + colA * pow(1. - ndv, 2.5) * 1.1;
  gl_FragColor = vec4(haze(col, vW), 1.);
}`;
const CLOUD_F = `uniform sampler2D tN; uniform vec3 colr, par; uniform vec2 off; varying vec3 vP;
void main(){
  vec2 p = vP.xz * par.x + off; float n = texture2D(tN, p).r * .62 + texture2D(tN, p * 2.3 + off.yx * 1.7 + par.z).g * .38, a = smoothstep(.5, .76, n) * par.y;
  gl_FragColor = vec4(colr * a, a);
}`;

export default {
  id: 'lujiazui', name: 'Pudong from above',
  alt: 'Lujiazui at night seen from straight above: the crown of Shanghai Tower just under the glass, the World Financial Center and Jin Mao falling away to streets of moving traffic, and the Oriental Pearl Tower leaning out over the dark Huangpu River',
  frame(a) { const L = Math.max(a < 1 ? 2.9 / a : 2.9 * a, 5.2), w = a < 1 ? L * a : L, h = a < 1 ? L : L / a; return { w, h, D: .82 * L, unit: 1, eyeY: a < 1 ? -.08 * h : 0 }; },

  build(e) {
    const { THREE: T, scene, F, mesh, M } = e, { w, h, eyeY } = F, L = Math.max(w, h), land = w > h;
    // the long side of the screen runs north to south; on a wide screen the whole city is turned a quarter
    const K = .127 * L, G = .2 + 12.64 * K, th = land ? Math.PI / 2 : 0, cs = Math.cos(th), sn = Math.sin(th), ox = land ? .08 * L : 0;
    const V3 = (x, y, z) => new T.Vector3(x, y, z), col = (r, g, b) => new T.Color(r, g, b), R = rng(4521), pick = a => a[R() * a.length | 0];
    const white = g => { g.setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
    const snap = (v, s) => Math.max(s, Math.round(v / s) * s);
    const W = (x, y, z) => [ox + (cs * x + sn * z) * K, eyeY + (sn * x - cs * z) * K, -G + y * K];        // city to world
    e.post.bloom.value = .2; e.post.exposure.value = 1.05; e.post.vig.value = .5; e.post.sat.value = 1.08; e.bloomThreshold(.9);
    const O = new T.Group(); O.position.set(ox, eyeY, -G); O.rotation.z = th; scene.add(O);
    const C = new T.Group(); C.rotation.x = Math.PI / 2; C.scale.setScalar(K); O.add(C);
    const hazeU = { hazeCol: { value: new T.Vector3(.03, .032, .058) }, hz: { value: new T.Vector3(-G, 1 / K, .46) } };
    const o0 = { parent: C, cast: false, recv: false };

    // ---------- streets ----------
    const roads = [];
    const line = (ax, az, bx, bz, wd, o) => {                // a straight street, cut off where it meets the riverside road
      let dx = bx - ax, dz = bz - az; const l0 = Math.hypot(dx, dz); dx /= l0; dz /= l0;
      const px = ax - BANK[0], pz = az - BANK[1], b = px * dx + pz * dz, q = b * b - (px * px + pz * pz - RR * RR); if (q <= 0) return;
      const t0 = Math.max(0, -b - Math.sqrt(q)), t1 = Math.min(l0, -b + Math.sqrt(q)); if (t1 - t0 < 1) return;
      roads.push({ ax: ax + dx * t0, az: az + dz * t0, dx, dz, len: t1 - t0, w: wd, sw: .24, lanes: 2, ...o });
    };
    for (const x of [-10.7, -6.8, 7.5, 11.4, 15.3]) line(x, -30, x, 24, .46);
    line(-2.9, RB[1], -2.9, 24, .46); line(3.6, RB[1], 3.6, 24, .46);
    line(RB[0], -30, RB[0], RB[1] - .8, .5); line(RB[0], RB[1] + .8, RB[0], 24, .5);
    line(-30, RB[1], RB[0] - .8, RB[1], .5); line(RB[0] + .8, RB[1], 30, RB[1], .5);
    for (const z of [0, 4.5, 8.6, 12.7, 16.8, 20.9]) line(-30, z, 30, z, z ? .46 : .54);
    line(7.5, -8.2, 30, -8.2, .46);
    line(RB[0] + .8 * AVX, RB[1] + .8 * AVZ, RB[0] + 40 * AVX, RB[1] + 40 * AVZ, 1.04, { sw: .5, lanes: 4, av: 1 });      // the avenue
    roads.push({ arc: 1, cx: BANK[0], cz: BANK[1], r: RR, a0: -3.6, a1: -.5, len: RR * 3.1, w: .44, sw: .2, lanes: 2 });     // the riverside road
    roads.push({ arc: 1, full: 1, cx: RB[0], cz: RB[1], r: .8, a0: 0, a1: TAU, len: .8 * TAU, w: .46, sw: .16, lanes: 2 }); // the roundabout
    let px_ = 0, pz_ = 0, dx_ = 0, dz_ = 0;
    // the point s along a street and off to the right of its direction, and the direction there
    const locate = (rd, s, off) => {
      if (rd.arc) { const a = rd.a0 + s / rd.r, c = Math.cos(a), n = Math.sin(a), r = rd.r - off; px_ = rd.cx + c * r; pz_ = rd.cz + n * r; dx_ = -n; dz_ = c; }
      else { px_ = rd.ax + rd.dx * s - rd.dz * off; pz_ = rd.az + rd.dz * s + rd.dx * off; dx_ = rd.dx; dz_ = rd.dz; }
    };
    const dist = (rd, x, z) => {
      if (rd.arc) { const px = x - rd.cx, pz = z - rd.cz; if (!rd.full) { const a = rd.a0 + ((Math.atan2(pz, px) - rd.a0) % TAU + TAU) % TAU; if (a > rd.a1) return 99; } return Math.abs(Math.hypot(px, pz) - rd.r); }
      const px = x - rd.ax, pz = z - rd.az, t = clamp(px * rd.dx + pz * rd.dz, 0, rd.len); return Math.hypot(px - t * rd.dx, pz - t * rd.dz);
    };
    const near = (x, z, m, skip) => { for (const rd of roads) if (rd !== skip && dist(rd, x, z) < rd.w / 2 + m) return true; return false; };
    const lamps = [], trees = [], quay = [], xings = [], RT = rng(907);
    for (const rd of roads) {
      for (let s = .3, i = 0; s < rd.len - .2; s += .34, i++) { locate(rd, s, (i % 2 ? 1 : -1) * (rd.w / 2 + .07)); if (!near(px_, pz_, .05, rd)) lamps.push([px_, pz_]); }
      if (rd.av) for (let s = .5; s < rd.len; s += .5) { locate(rd, s, 0); lamps.push([px_, pz_]); }
      for (const side of [-1, 1]) for (const row of rd.av ? [.3, .64] : [.55]) for (let s = .1 + RT() * .2; s < rd.len; s += .19 + RT() * .09) {
        locate(rd, s, side * (rd.w / 2 + rd.sw * row + (RT() - .5) * .04)); const g = RT(), r = .07 + RT() * .035; if (!near(px_, pz_, .2, rd)) trees.push([px_, pz_, r, g]);
      }
    }
    for (let a = -3.6; a < -.5; a += .3 / BANK[2]) quay.push([BANK[0] + Math.cos(a) * (BANK[2] - .13), BANK[1] + Math.sin(a) * (BANK[2] - .13)]);
    for (const a of roads) if (!a.arc && !a.av && Math.abs(a.dx) < .01) for (const b of roads) if (!b.arc && !b.av && Math.abs(b.dz) < .01) { const xi = a.ax, zi = b.az; if (zi > a.az + .3 && zi < a.az + a.len - .3 && xi > b.ax + .3 && xi < b.ax + b.len - .3) xings.push([xi, zi, a.w, b.w]); }

    // ---------- where the buildings stand ----------
    const occ = [], blds = [], feats = [], lots = [], keep = [[ST[0], ST[1], 1.22], [JM[0], JM[1], .95], [WF[0], WF[1], 1], [OP[0], OP[1], 2.2], [RB[0], RB[1], 1.72]];
    const fits = b => {
      const cr = Math.cos(b.rot), sr = Math.sin(b.rot), hw = b.wd / 2, hd = b.dp / 2, hx = hw * Math.abs(cr) + hd * Math.abs(sr), hz = hw * Math.abs(sr) + hd * Math.abs(cr), rad = Math.hypot(hw, hd);
      if (Math.hypot(b.x - BANK[0], b.z - BANK[1]) > RR - .45 - rad) return false;
      for (const k of keep) if (Math.hypot(b.x - k[0], b.z - k[1]) < k[2] + rad * .85) return false;
      { const ex = (b.x - PARK[0]) / (PARK[2] + rad), ez = (b.z - PARK[1]) / (PARK[3] + rad); if (ex * ex + ez * ez < 1) return false; }
      for (const rd of roads) { let ext = rad * .85; if (!rd.arc) { const nx = -rd.dz, nz = rd.dx; ext = hw * Math.abs(nx * cr - nz * sr) + hd * Math.abs(nx * sr + nz * cr); } if (dist(rd, b.x, b.z) < rd.w / 2 + rd.sw + ext + .02) return false; }
      for (const o of occ) if (Math.abs(b.x - o[0]) < hx + o[2] && Math.abs(b.z - o[1]) < hz + o[3]) return false;
      occ.push([b.x, b.z, hx, hz]); return true;
    };
    const prox = (x, z) => Math.exp(-(x * x + z * z) / 110);
    const PODS = [[JM[0] + .1, JM[1] - 1.52, 1.7, .95, .46, 4], [ST[0] - 1.42, ST[1] + .55, .8, 1.3, .5, 2], [WF[0] + .1, WF[1] + 1.6, 1.1, .9, .42, 4]];      // the low halls beside the giants
    for (const p of PODS) occ.push([p[0], p[1], p[2] / 2, p[3] / 2]);
    // every block between four streets is cut into plots; a plot gets a tower, a lower building, or is left open
    const XS = [-18.5, -14.6, -10.7, -6.8, -2.9, RB[0], 3.6, 7.5, 11.4, 15.3, 19.2], ZS = [-16.4, -12.3, -8.2, RB[1], 0, 4.5, 8.6, 12.7, 16.8, 20.9, 25];
    const cut = (x0, z0, x1, z1, d) => {
      const wd = x1 - x0, dp = z1 - z0, big = Math.max(wd, dp);
      if (big > 1.9 || (big > 1.2 && d < 4 && R() < .5)) { const k = .38 + R() * .24, g = .06 + R() * .05; if (wd > dp) { const xm = x0 + wd * k; cut(x0, z0, xm - g, z1, d + 1); cut(xm + g, z0, x1, z1, d + 1); } else { const zm = z0 + dp * k; cut(x0, z0, x1, zm - g, d + 1); cut(x0, zm + g, x1, z1, d + 1); } }
      else lots.push([x0, z0, x1, z1, pick(['#1b191c', '#1e1b1a', '#17181d', '#1f1c1f', '#151518'])]);
    };
    for (let i = 0; i < XS.length - 1; i++) for (let j = 0; j < ZS.length - 1; j++) cut(XS[i] + .5, ZS[j] + .5, XS[i + 1] - .5, ZS[j + 1] - .5, 0);
    for (const [x0, z0, x1, z1] of lots) {
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, lw = x1 - x0, ld = z1 - z0, sm = Math.min(lw, ld), p = prox(cx, cz), u = R(); let b;
      if (sm > .6 && u < .36 + .3 * p) {
        const s = Math.min(sm, 1.12) * (.8 + R() * .16), round = R() < .15, wd = round ? s : Math.min(lw * .94, s * (.85 + R() * .4)), dp = round ? s : Math.min(ld * .94, s * (.85 + R() * .4));
        b = { x: cx + (lw - wd) * (R() - .5) * .8, z: cz + (ld - dp) * (R() - .5) * .8, wd, dp, hh: 1.9 + Math.pow(R(), 1.4) * (1.7 + 3 * p), rot: 0, kind: round ? 'round' : 'tower' };
      } else if (u < .86) {
        if (Math.max(lw, ld) > sm * 1.8 && sm < 1 && R() < .55) b = { x: cx, z: cz, wd: Math.max(lw, ld) * .92, dp: Math.min(.5, sm * .8), hh: 1.4 + R() * 1.9, rot: lw > ld ? 0 : Math.PI / 2, kind: 'slab' };
        else b = { x: cx, z: cz, wd: lw - .06, dp: ld - .06, hh: .22 + R() * R() * .8, rot: 0, kind: 'low' };
      } else {
        const type = pick(sm > .9 ? ['lot', 'lawn', 'lawn', 'fount'] : ['lot', 'lawn', 'court']); b = { x: cx, z: cz, wd: lw - .1, dp: ld - .1, rot: 0, type, sd: 1 + (R() * 1e5 | 0) };
        if (type === 'fount') b.wd = b.dp = Math.min(sm - .1, .85); if (type === 'court') { b.wd = .62; b.dp = .36; b.rot = lw > ld ? 0 : Math.PI / 2; }
      }
      if (fits(b)) (b.type ? feats : blds).push(b); else if (b.kind === 'low' || b.kind === 'tower') { b.wd *= .6; b.dp *= .6; if (fits(b)) blds.push(b); else if (Math.hypot(cx - BANK[0], cz - BANK[1]) < RR - 1 && !keep.some(k => Math.hypot(cx - k[0], cz - k[1]) < k[2] + .5)) feats.push({ x: cx, z: cz, wd: lw, dp: ld, rot: 0, type: 'lawn', sd: 1 + (R() * 1e5 | 0) }); }
    }

    // ---------- the ground, painted ----------
    const paintGround = (x, CW, CH, [X0, Z0, X1, Z1]) => {
      const sx = CW / (X1 - X0), sz = CH / (Z1 - Z0), rr = rng(31);
      x.setTransform(sx, 0, 0, sz, -X0 * sx, -Z0 * sz); x.lineJoin = 'round';
      const disc = (cx, cz, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(cx, cz, r, 0, TAU); x.fill(); };
      const pool = (cx, cz, r, rgb, a) => { const g = x.createRadialGradient(cx, cz, 0, cx, cz, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(cx - r, cz - r, 2 * r, 2 * r); };
      const run = (rd, wd, c, off = 0, dash) => {
        x.strokeStyle = c; x.lineWidth = wd; x.setLineDash(dash || []); x.beginPath();
        if (rd.arc) x.arc(rd.cx, rd.cz, rd.r - off, rd.a0, rd.a1); else { x.moveTo(rd.ax - rd.dz * off, rd.az + rd.dx * off); x.lineTo(rd.ax + rd.dx * rd.len - rd.dz * off, rd.az + rd.dz * rd.len + rd.dx * off); }
        x.stroke(); x.setLineDash([]);
      };
      const ring = (cx, cz, r, wd, c) => { x.strokeStyle = c; x.lineWidth = wd; x.beginPath(); x.arc(cx, cz, r, 0, TAU); x.stroke(); };
      x.fillStyle = '#0d0c10'; x.fillRect(X0, Z0, X1 - X0, Z1 - Z0);
      for (let i = 0; i < 700; i++) { const g = 9 + rr() * 15 | 0; x.fillStyle = `rgba(${g + 4},${g},${g + 6},.5)`; x.fillRect(-17 + rr() * 34, -22 + rr() * 44, .4 + rr() * 2, .4 + rr() * 2); }
      // plots
      for (const [x0, z0, x1, z1, tone] of lots) { x.fillStyle = tone; x.fillRect(x0, z0, x1 - x0, z1 - z0); x.strokeStyle = 'rgba(255,235,200,.07)'; x.lineWidth = .014; x.strokeRect(x0 + .03, z0 + .03, x1 - x0 - .06, z1 - z0 - .06); }
      // the central green: lawns, groves, a pond with a path round it
      x.save(); x.beginPath(); x.ellipse(PARK[0], PARK[1], PARK[2], PARK[3], 0, 0, TAU); x.clip();
      x.fillStyle = '#0a150d'; x.fillRect(PARK[0] - 3, PARK[1] - 3, 6, 6);
      for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(${24 + rr() * 14 | 0},${48 + rr() * 22 | 0},${24 + rr() * 10 | 0},.55)`; x.beginPath(); x.ellipse(PARK[0] + (rr() * 2 - 1) * 1.9, PARK[1] + (rr() * 2 - 1) * 1.6, .3 + rr() * .6, .2 + rr() * .4, rr() * 3, 0, TAU); x.fill(); }
      const pond = () => { const a = PARK[0], b = PARK[1]; x.beginPath(); x.moveTo(a - .95, b + .2); x.bezierCurveTo(a - 1, b - .35, a - .3, b - .6, a + .25, b - .42); x.bezierCurveTo(a + .8, b - .25, a + 1.05, b + .05, a + .7, b + .3); x.bezierCurveTo(a + .35, b + .55, a - .05, b + .2, a - .35, b + .45); x.bezierCurveTo(a - .6, b + .65, a - .92, b + .55, a - .95, b + .2); x.closePath(); };
      x.strokeStyle = '#4b4132'; x.lineWidth = .2; pond(); x.stroke(); x.fillStyle = '#07101a'; pond(); x.fill();
      x.strokeStyle = '#4b4132'; x.lineWidth = .05;
      for (const [a, b, c, d, f, g] of [[-2.3, .5, -1.6, -.2, -1.05, .5], [2.3, -.6, 1.6, .3, 1, -.35], [.4, -2, .9, -1.2, .45, -.7], [-.6, 2, -1.3, 1.3, -.75, .8], [1.6, 1.3, 1.1, 1.1, .6, .45]]) { x.beginPath(); x.moveTo(PARK[0] + a, PARK[1] + b); x.quadraticCurveTo(PARK[0] + c, PARK[1] + d, PARK[0] + f, PARK[1] + g); x.stroke(); }
      for (let i = 0; i < 620; i++) { const a = rr() * TAU, r = Math.pow(rr(), .45), tx = PARK[0] + Math.cos(a) * r * PARK[2], tz = PARK[1] + Math.sin(a) * r * PARK[3], g = rr(); if (Math.hypot((tx - PARK[0]) / 1.3, (tz - PARK[1]) / .85) < 1) continue; disc(tx, tz, .06 + rr() * .08, `rgb(${10 + g * 24 | 0},${24 + g * 32 | 0},${11 + g * 13 | 0})`); }
      x.fillStyle = '#8f897c'; x.beginPath(); x.ellipse(PARK[0] + 1.2, PARK[1] + .85, .13, .08, .6, 0, TAU); x.fill();
      x.restore(); x.strokeStyle = '#3d352a'; x.lineWidth = .05; x.beginPath(); x.ellipse(PARK[0], PARK[1], PARK[2] - .04, PARK[3] - .04, 0, 0, TAU); x.stroke();
      // forecourts of the landmarks
      disc(OP[0], OP[1], 2.05, '#1c1722'); x.strokeStyle = 'rgba(200,160,240,.2)'; x.lineWidth = .02;
      for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; x.beginPath(); x.moveTo(OP[0] + Math.cos(a) * 1.3, OP[1] + Math.sin(a) * 1.3); x.lineTo(OP[0] + Math.cos(a) * 2.05, OP[1] + Math.sin(a) * 2.05); x.stroke(); }
      for (const r of [1.5, 1.78, 2.05]) ring(OP[0], OP[1], r, .025, 'rgba(210,170,250,.28)');
      disc(ST[0], ST[1], 1.25, '#1b1b21'); for (const r of [1.02, 1.13, 1.25]) ring(ST[0], ST[1], r, .02, 'rgba(170,200,255,.22)');
      for (const [p, s] of [[JM, .98], [WF, 1.02]]) { x.fillStyle = '#1d1a1b'; x.fillRect(p[0] - s, p[1] - s, 2 * s, 2 * s); x.strokeStyle = 'rgba(255,225,170,.16)'; x.lineWidth = .02; for (const k of [.78, .89, 1]) x.strokeRect(p[0] - s * k, p[1] - s * k, 2 * s * k, 2 * s * k); }
      // what lies between the buildings: car parks, lawns, floodlit courts, fountains
      for (const f of feats) {
        const q = rng(f.sd), hw = f.wd / 2, hd = f.dp / 2; x.save(); x.translate(f.x, f.z); x.rotate(-f.rot);
        if (f.type === 'lot') {
          x.fillStyle = '#19181c'; x.fillRect(-hw, -hd, f.wd, f.dp);
          for (let zz = -hd + .06; zz < hd - .1; zz += .17) for (let xx = -hw + .04; xx < hw - .06; xx += .062) { if (q() < .3) continue; const g = 34 + q() * 70 | 0; x.fillStyle = q() < .12 ? `rgb(${g + 40},${g * .4 | 0},${g * .35 | 0})` : `rgb(${g},${g},${g + 8})`; x.fillRect(xx, zz, .042, .09); }
        } else if (f.type === 'lawn') {
          x.fillStyle = '#0c1a10'; x.beginPath(); x.ellipse(0, 0, hw, hd, 0, 0, TAU); x.fill();
          for (let i = 0; i < 5 + hw * hd * 60; i++) { const a = q() * TAU, r = Math.sqrt(q()), g = q(); disc(Math.cos(a) * r * hw * .9, Math.sin(a) * r * hd * .9, .06 + q() * .05, `rgb(${14 + g * 22 | 0},${30 + g * 30 | 0},${14 + g * 12 | 0})`); }
        } else if (f.type === 'court') {
          x.fillStyle = q() < .5 ? '#14503a' : '#173c66'; x.fillRect(-hw, -hd, f.wd, f.dp); x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = .012; x.strokeRect(-hw + .04, -hd + .04, f.wd - .08, f.dp - .08); x.beginPath(); x.moveTo(0, -hd + .04); x.lineTo(0, hd - .04); x.stroke();
        } else { disc(0, 0, hw, '#201c22'); ring(0, 0, hw * .92, .02, 'rgba(255,220,170,.3)'); ring(0, 0, hw * .55, .02, 'rgba(255,220,170,.22)'); disc(0, 0, hw * .32, '#0f3a4a'); }
        x.restore();
      }
      for (const b of blds) { x.save(); x.translate(b.x, b.z); x.rotate(-b.rot); x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(-b.wd / 2 - .04, -b.dp / 2 - .04, b.wd + .08, b.dp + .08); x.restore(); }
      // streets: light spilling over the kerbs, pavements and their trees, the carriageway and its markings
      for (const rd of roads) { run(rd, rd.w + 2 * rd.sw + 1.3, 'rgba(255,140,50,.045)'); run(rd, rd.w + 2 * rd.sw + .6, 'rgba(255,150,60,.06)'); }
      for (const rd of roads) run(rd, rd.w + 2 * rd.sw, '#2b241f');
      for (const [tx, tz, r, g] of trees) { disc(tx, tz, r, `rgb(${20 + g * 22 | 0},${30 + g * 26 | 0},${13 + g * 10 | 0})`); disc(tx + r * .2, tz - r * .2, r * .5, `rgb(${40 + g * 30 | 0},${50 + g * 30 | 0},${20 + g * 12 | 0})`); }
      for (const rd of roads) run(rd, rd.w + .05, '#5c4831');
      for (const rd of roads) run(rd, rd.w, '#37281b');
      for (const rd of roads) run(rd, rd.w * .5, 'rgba(255,170,80,.05)');
      for (const rd of roads) {
        if (rd.full) continue; if (rd.av) run(rd, .09, '#15301a'); else run(rd, .022, 'rgba(255,200,100,.6)');
        for (let l = 1; l < rd.lanes; l++) for (const s of [-1, 1]) run(rd, .014, 'rgba(255,238,205,.32)', s * (l * .085 + .0075), [.16, .2]);
      }
      for (const [xi, zi, wn, we] of xings) {
        x.fillStyle = '#3c2b1d'; x.fillRect(xi - wn / 2, zi - we / 2, wn, we); x.fillStyle = 'rgba(255,238,205,.5)';
        for (const s of [-1, 1]) {
          const zb = zi + s * (we / 2 + .07), xb = xi + s * (wn / 2 + .07);
          for (let u = -wn / 2 + .02; u < wn / 2 - .03; u += .055) x.fillRect(xi + u, Math.min(zb, zb + s * .15), .028, .15);
          for (let u = -we / 2 + .02; u < we / 2 - .03; u += .055) x.fillRect(Math.min(xb, xb + s * .15), zi + u, .15, .028);
        }
      }
      disc(RB[0], RB[1], .55, '#0c1a0f'); for (let i = 0; i < 26; i++) { const a = rr() * TAU, r = Math.sqrt(rr()) * .46, g = rr(); disc(RB[0] + Math.cos(a) * r, RB[1] + Math.sin(a) * r, .07, `rgb(${16 + g * 22 | 0},${32 + g * 28 | 0},${14 + g * 10 | 0})`); }
      // the promenade along the river, landing stages, then the water with the lights of the bank smeared across it
      x.strokeStyle = '#2c2723'; x.lineWidth = .5; x.beginPath(); x.arc(BANK[0], BANK[1], BANK[2] - .25, -3.7, -.4); x.stroke();
      x.fillStyle = '#04070d'; x.beginPath(); x.rect(-60, -60, 120, 120); x.arc(BANK[0], BANK[1], BANK[2], 0, TAU, true); x.fill('evenodd');
      x.strokeStyle = '#514538'; x.lineWidth = .04; x.beginPath(); x.arc(BANK[0], BANK[1], BANK[2] - .02, -3.7, -.4); x.stroke();
      for (const a of [-2.86, -2.52, -2.22, -1.93, -1.66, -1.4]) { x.save(); x.translate(BANK[0] + Math.cos(a) * BANK[2], BANK[1] + Math.sin(a) * BANK[2]); x.rotate(a); x.fillStyle = '#2a2622'; x.fillRect(0, -.07, .7, .14); x.fillRect(.55, -.3, .16, .6); x.restore(); }
      x.globalCompositeOperation = 'lighter';
      for (const [lx, lz] of lamps) pool(lx, lz, .42, '255,160,72', .24);
      for (const [lx, lz] of quay) pool(lx, lz, .3, '255,205,150', .3);
      pool(RB[0], RB[1], .5, '200,230,255', .35); pool(OP[0], OP[1], 3, '190,90,220', .16); pool(ST[0], ST[1], 2.2, '120,170,255', .1); pool(JM[0], JM[1], 1.9, '255,190,100', .12);
      for (const f of feats) if (f.type === 'court') pool(f.x, f.z, .6, '150,255,210', .12); else if (f.type === 'fount') pool(f.x, f.z, .3, '90,220,255', .26);
      for (const b of blds) if (b.kind !== 'low') { const cr = Math.cos(b.rot), sr = Math.sin(b.rot), d = b.dp / 2 + .1; pool(b.x + d * sr, b.z + d * cr, .3, '255,225,180', .3); }        // the entrance canopy
      for (const [wd, a] of [[1.8, .03], [.8, .05], [.3, .07]]) { x.strokeStyle = `rgba(255,170,95,${a})`; x.lineWidth = wd; x.beginPath(); x.arc(BANK[0], BANK[1], BANK[2] + wd / 2, -3.7, -.4); x.stroke(); }
      { const dx = OP[0] - BANK[0], dz = OP[1] - BANK[1], d = Math.hypot(dx, dz), r = BANK[2] + 1.5; x.save(); x.beginPath(); x.rect(-60, -60, 120, 120); x.arc(BANK[0], BANK[1], BANK[2], 0, TAU, true); x.clip('evenodd'); pool(BANK[0] + dx / d * r, BANK[1] + dz / d * r, 3.2, '230,90,210', .2); x.restore(); }
      const TONE = ['255,190,120', '255,190,120', '255,240,220', '120,220,255', '255,110,200', '255,150,70'];
      for (let a = -3.7; a < -.4; a += .004 + rr() * .009) { const l = .15 + rr() * rr() * 1.3, c = Math.cos(a), s = Math.sin(a); x.strokeStyle = `rgba(${TONE[rr() * TONE.length | 0]},${.035 + rr() * .09})`; x.lineWidth = .05 + rr() * .1; x.beginPath(); x.moveTo(BANK[0] + c * (BANK[2] + .03), BANK[1] + s * (BANK[2] + .03)); x.lineTo(BANK[0] + c * (BANK[2] + l), BANK[1] + s * (BANK[2] + l)); x.stroke(); }
      x.globalCompositeOperation = 'source-over';
    };
    const RECT = [[-15.5, -21, 15.5, 21], [-7.5, -15, 7.5, 11.5]], gt = RECT.map(r => e.fromCanvas(e.paint(2048, 2048, x => paintGround(x, 2048, 2048, r))));
    const gu = { map: { value: gt[0] }, map2: { value: gt[1] }, tN: { value: e.noiseTex }, rect: { value: new T.Vector4(RECT[0][0], RECT[0][1], RECT[0][2] - RECT[0][0], RECT[0][3] - RECT[0][1]) }, rect2: { value: new T.Vector4(RECT[1][0], RECT[1][1], RECT[1][2] - RECT[1][0], RECT[1][3] - RECT[1][1]) }, bank: { value: new T.Vector4(BANK[0], BANK[1], BANK[2], 0) }, base: { value: new T.Color('#0b0a0e') }, time: { value: 0 }, gain: { value: 1.1 }, ...hazeU };
    mesh(white(new T.PlaneGeometry(600, 600).rotateX(-Math.PI / 2)), new T.ShaderMaterial({ uniforms: gu, vertexShader: VERT, fragmentShader: GROUND_F }), o0);

    // ---------- the buildings ----------
    const wallMat = (map, tint = [1, 1, 1], o = {}) => new T.ShaderMaterial({ uniforms: { map: { value: map }, tint: { value: new T.Vector3(...tint) }, glass: { value: new T.Vector3(.011, .014, .028) }, street: { value: new T.Vector3(.2, .11, .055) }, ...hazeU }, vertexShader: VERT, fragmentShader: WALL_F, ...o });
    const flatMat = (map, gain = 1) => new T.ShaderMaterial({ uniforms: { map: { value: map }, gain: { value: gain }, ...hazeU }, vertexShader: VERT, fragmentShader: FLAT_F });
    const tex = [0, 1, 2, 3].map(s => facade(e, s, 11 + s * 7)), sides = [[], [], [], []], roofs = [], glow = [], tops = [];
    // roofs seen from above: plant, a helipad, a garden, cooling towers, a lit atrium, a pool, solar panels, a lift house
    const roofT = e.canvasTex(1024, 512, x => {
      const q = rng(77), S = 256;
      for (let k = 0; k < 8; k++) {
        x.save(); x.translate((k % 4) * S, (k / 4 | 0) * S); x.beginPath(); x.rect(0, 0, S, S); x.clip();
        x.fillStyle = k === 7 ? '#1b1c22' : '#272931'; x.fillRect(0, 0, S, S);
        for (let i = 0; i < 240; i++) { x.fillStyle = `rgba(${q() < .5 ? '255,255,255' : '0,0,0'},${.02 + q() * .05})`; x.fillRect(q() * S, q() * S, 2 + q() * 30, 2 + q() * 30); }
        const unit = (px, py, sw, sh) => { x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(px + 3, py + 3, sw, sh); x.fillStyle = '#343741'; x.fillRect(px, py, sw, sh); x.fillStyle = '#4a4e5a'; x.fillRect(px, py, sw, 2); x.fillStyle = '#23252c'; x.fillRect(px + 3, py + 4, sw - 6, sh - 7); };
        const fan = (cx, cy, r) => { x.fillStyle = 'rgba(0,0,0,.5)'; x.beginPath(); x.arc(cx + 3, cy + 3, r, 0, TAU); x.fill(); x.fillStyle = '#4b505c'; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); x.fillStyle = '#14151a'; x.beginPath(); x.arc(cx, cy, r * .78, 0, TAU); x.fill(); x.strokeStyle = '#5a606e'; x.lineWidth = 2.5; for (let a = 0; a < 3; a++) { x.beginPath(); x.moveTo(cx - Math.cos(a * 1.047) * r * .75, cy - Math.sin(a * 1.047) * r * .75); x.lineTo(cx + Math.cos(a * 1.047) * r * .75, cy + Math.sin(a * 1.047) * r * .75); x.stroke(); } };
        const lightDot = (cx, cy, r, c) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r * 2.4); g.addColorStop(0, c); g.addColorStop(.35, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(cx - r * 3, cy - r * 3, r * 6, r * 6); };
        if (k === 0) { for (let i = 0; i < 7; i++) unit(24 + q() * 180, 24 + q() * 180, 12 + q() * 30, 10 + q() * 22); x.strokeStyle = '#3a3d47'; x.lineWidth = 3; x.beginPath(); x.moveTo(30, 200); x.lineTo(150, 200); x.lineTo(150, 120); x.stroke(); }
        else if (k === 1) { x.fillStyle = '#262830'; x.beginPath(); x.arc(128, 128, 96, 0, TAU); x.fill(); x.strokeStyle = '#c8c4a4'; x.lineWidth = 7; x.beginPath(); x.arc(128, 128, 84, 0, TAU); x.stroke(); x.strokeStyle = '#b89a3a'; x.lineWidth = 3; x.beginPath(); x.arc(128, 128, 62, 0, TAU); x.stroke(); x.fillStyle = '#d6d2bc'; x.fillRect(98, 88, 13, 80); x.fillRect(145, 88, 13, 80); x.fillRect(98, 121, 60, 13); for (let i = 0; i < 8; i++) lightDot(128 + Math.cos(i * .785 + .39) * 96, 128 + Math.sin(i * .785 + .39) * 96, 3.5, '#5dffa0'); }
        else if (k === 2) { x.fillStyle = '#3a342c'; x.fillRect(18, 18, 220, 220); for (const [a, b, c, d] of [[26, 26, 90, 70], [130, 26, 100, 50], [26, 110, 60, 120], [100, 90, 130, 60], [100, 166, 130, 64]]) { x.fillStyle = '#17341d'; x.fillRect(a, b, c, d); for (let i = 0; i < c * d / 260; i++) { x.fillStyle = `rgb(${18 + q() * 22 | 0},${44 + q() * 34 | 0},${20 + q() * 14 | 0})`; x.beginPath(); x.arc(a + 6 + q() * (c - 12), b + 6 + q() * (d - 12), 5 + q() * 5, 0, TAU); x.fill(); } } for (let i = 0; i < 12; i++) lightDot(22 + q() * 212, 22 + q() * 212, 3, '#ffd9a0'); }
        else if (k === 3) { for (const [cx, cy] of [[62, 62], [128, 62], [194, 62], [62, 128]]) fan(cx, cy, 26); unit(104, 104, 120, 44); unit(30, 172, 90, 50); unit(140, 164, 84, 60); x.strokeStyle = '#3a3d47'; x.lineWidth = 4; x.beginPath(); x.moveTo(62, 154); x.lineTo(62, 172); x.moveTo(194, 88); x.lineTo(194, 104); x.stroke(); }
        else if (k === 4) { unit(22, 22, 40, 26); unit(190, 200, 44, 30); x.fillStyle = '#0a0806'; x.fillRect(58, 58, 140, 140); for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) { const b = .3 + q() * .4; x.fillStyle = `rgb(${255 * b | 0},${200 * b | 0},${125 * b | 0})`; x.fillRect(61 + i * 19.5, 61 + j * 19.5, 16.5, 16.5); } }
        else if (k === 5) { x.fillStyle = '#463c32'; x.fillRect(18, 18, 220, 220); const g = x.createLinearGradient(40, 0, 216, 0); g.addColorStop(0, '#1fd3e0'); g.addColorStop(1, '#0f8fc0'); x.fillStyle = g; x.beginPath(); x.roundRect(40, 84, 176, 78, 20); x.fill(); x.strokeStyle = 'rgba(220,255,255,.7)'; x.lineWidth = 3; x.stroke(); for (let i = 0; i < 9; i++) { x.fillStyle = '#d8d2c4'; x.fillRect(44 + i * 19, 52, 10, 20); x.fillRect(44 + i * 19, 176, 10, 20); } for (let i = 0; i < 8; i++) lightDot(30 + q() * 196, i % 2 ? 36 : 218, 3, '#ffd9a0'); unit(196, 22, 38, 24); }
        else if (k === 6) { for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) { x.fillStyle = '#0d1832'; x.fillRect(26 + i * 53, 26 + j * 42, 46, 34); x.strokeStyle = '#2b3f72'; x.lineWidth = 1.5; x.strokeRect(26 + i * 53, 26 + j * 42, 46, 34); x.beginPath(); x.moveTo(49 + i * 53, 26 + j * 42); x.lineTo(49 + i * 53, 60 + j * 42); x.stroke(); } }
        else { fan(80, 128, 34); fan(176, 128, 34); x.strokeStyle = '#353842'; x.lineWidth = 4; x.strokeRect(30, 30, 196, 196); }
        x.strokeStyle = '#444852'; x.lineWidth = 8; x.strokeRect(4, 4, S - 8, S - 8); x.strokeStyle = 'rgba(0,0,0,.55)'; x.lineWidth = 3; x.strokeRect(10, 10, S - 20, S - 20);
        x.restore();
      }
    });
    const roofUV = (g, k) => { const uv = g.attributes.uv, q = R() * 4 | 0, c = [1, 0, -1, 0][q], n = [0, 1, 0, -1][q]; for (let i = 0; i < uv.count; i++) { const a = uv.getX(i) - .5, b = uv.getY(i) - .5; uv.setXY(i, (k % 4 + .03 + (.5 + a * c - b * n) * .94) / 4, (1 - (k / 4 | 0) + .03 + (.5 + a * n + b * c) * .94) / 2); } return g; };
    // four flat walls with whole bays and floors on each
    const walls = (wd, dp, hh) => {
      const pos = [], nor = [], uv = [], hw = wd / 2, hd = dp / 2, ov = (R() * 16 | 0) / 16, v1 = ov + hh / TV; let u = (R() * 16 | 0) / 16;
      for (const [x0, z0, x1, z1, nx, nz] of [[-hw, hd, hw, hd, 0, 1], [hw, hd, hw, -hd, 1, 0], [hw, -hd, -hw, -hd, 0, -1], [-hw, -hd, -hw, hd, -1, 0]]) {
        const l = Math.hypot(x1 - x0, z1 - z0) / TU;
        pos.push(x0, 0, z0, x1, 0, z1, x1, hh, z1, x0, 0, z0, x1, hh, z1, x0, hh, z0); for (let k = 0; k < 6; k++) nor.push(nx, 0, nz);
        uv.push(u, ov, u + l, ov, u + l, v1, u, ov, u + l, v1, u, v1); u += l;
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return g;
    };
    const drum = (r, hh) => { const g = new T.CylinderGeometry(r, r, hh, 32, 1, true).translate(0, hh / 2, 0), uv = g.attributes.uv, n = Math.max(1, Math.round(TAU * r / TU * 16)) / 16, v0 = (R() * 16 | 0) / 16; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * n, v0 + uv.getY(i) * hh / TV); return g; };
    const RC = col(1, 1, 1.08);
    const tower = (x, z, wd, dp, y0, hh, st, c, rot = 0, tile = 0, rc = RC) => { wd = snap(wd, BAY); dp = snap(dp, BAY); hh = snap(hh, FLOOR); sides[st].push([walls(wd, dp, hh), M(x, y0, z, 0, rot, 0), c]); roofs.push([roofUV(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), tile), M(x, y0 + hh, z, 0, rot, 0, wd, 1, dp), rc]); return y0 + hh; };
    const box = (x, y, z, lx, ly, lz, c, rot = 0) => glow.push([new T.BoxGeometry(lx, ly, lz), M(x, y, z, 0, rot, 0), c]);
    // a line of light round the edge of a roof
    const rim = (x, z, wd, dp, y, c, rot = 0, t = .024) => { const m = M(x, y, z, 0, rot, 0); for (const [px, pz, lx, lz] of [[0, dp / 2, wd + t, t], [0, -dp / 2, wd + t, t], [wd / 2, 0, t, dp], [-wd / 2, 0, t, dp]]) glow.push([new T.BoxGeometry(lx, t, lz), m.clone().multiply(M(px, 0, pz)), c]); };
    const WHITE = [[1.5, 1.25, .85], [.85, 1.05, 1.5], [1.25, 1.25, 1.3], [1.45, 1.2, .8], [.95, 1.1, 1.4], [1.3, 1.3, 1.25]], ACC = [[.5, 1.2, 2.6], [2.6, 2, 1], [2.4, .6, 2], [.4, 2.2, 2.2], [2.6, 2.5, 2.3], [2.6, .8, .5], [.6, 2.4, 1]];
    const make = b => {
      const { x, z, rot, kind, wd, dp, hh } = b, c0 = pick(WHITE), k = (kind === 'low' ? .5 : .7) + R() * .8, c = col(c0[0] * k, c0[1] * k, c0[2] * k), a = pick(ACC), ac = col(a[0] * .8, a[1] * .8, a[2] * .8), g = .8 + R() * .8, rc = col(g, g, g * 1.08), dk = col(.06, .065, .08);
      const cc = Math.cos(rot), ss = Math.sin(rot), off = (bx, bz, dx, dz) => [bx + dx * cc + dz * ss, bz - dx * ss + dz * cc];
      if (kind === 'low') { const top = tower(x, z, wd, dp, 0, hh, R() < .6 ? 2 : 0, c, rot, pick([0, 0, 3, 4, 6, 2, 2, 0, 3, 7, 5]), rc); if (R() < .14) rim(x, z, wd, dp, top, col(.5, .42, .3), rot, .016); return; }
      if (kind === 'slab') { const top = tower(x, z, wd, dp, 0, hh, 2, c, rot, 0, rc); for (const i of [-1, 0, 1]) { const [px, pz] = off(x, z, i * wd * .3, 0); tower(px, pz, .18, dp * .55, top, .1, 0, dk, rot, 7, rc); } if (R() < .45) rim(x, z, wd, dp, top, col(1.5, 1.05, .5), rot, .016); return; }
      if (kind === 'round') {
        const r = wd / 2, hs = snap(hh, FLOOR), st = R() < .5 ? 1 : 3, two = R() < .5;
        sides[st].push([drum(r, hs), M(x, 0, z), c]); roofs.push([roofUV(new T.CircleGeometry(r, 32).rotateX(-Math.PI / 2), two ? 0 : R() < .7 ? 1 : 3), M(x, hs, z), rc]); glow.push([new T.TorusGeometry(r, .012, 4, 40).rotateX(Math.PI / 2), M(x, hs, z), ac]);
        if (two) { const r2 = r * .55, h2 = snap(.24 + R() * .3, FLOOR); sides[st].push([drum(r2, h2), M(x, hs, z), c]); roofs.push([roofUV(new T.CircleGeometry(r2, 24).rotateX(-Math.PI / 2), 7), M(x, hs + h2, z), rc]); glow.push([new T.TorusGeometry(r2, .01, 4, 32).rotateX(Math.PI / 2), M(x, hs + h2, z), ac]); tops.push([x, hs + h2 + .05, z]); } else tops.push([x + r * .7, hs + .05, z]);
        return;
      }
      const st = R() * 4 | 0, t = R(); let top, tw = wd, td = dp, tx = x, tz = z;
      if (t < .3) {                    // stepped back twice or three times, a terrace on each step
        const n = hh > 3.6 && R() < .5 ? 3 : 2, fr = n === 2 ? [.6 + R() * .22] : [.5 + R() * .1, .78 + R() * .08]; let y = 0;
        for (let i = 0; i < n; i++) { y = tower(x, z, tw, td, y, (i === n - 1 ? hh : hh * fr[i]) - y, st, c, rot, i === n - 1 ? 0 : pick([2, 0, 5, 2, 0]), rc); if (i < n - 1) { if (R() < .3) rim(x, z, tw, td, y, ac.clone().multiplyScalar(.45), rot, .016); tw *= .72; td *= .72; } }
        top = y;
      } else if (t < .5) {             // a slimmer shaft rising from one corner of a broad lower block
        const y = tower(x, z, wd, dp, 0, hh * (.4 + R() * .3), st, c, rot, pick([2, 5, 0, 4]), rc); tw = wd * .6; td = dp * .6; [tx, tz] = off(x, z, (R() < .5 ? -1 : 1) * wd * .2, (R() < .5 ? -1 : 1) * dp * .2); top = tower(tx, tz, tw, td, y, hh - y, st, c, rot, 0, rc);
      } else top = tower(x, z, wd, dp, 0, hh, st, c, rot, 0, rc);
      tw = snap(tw, BAY); td = snap(td, BAY);
      const u = R(), m = Math.min(tw, td);
      if (u < .2 && m > .45) {         // a glass pyramid on top
        const ph = m * (.45 + R() * .5), gg = new T.ConeGeometry(.7071, 1, 4, 1, true).rotateY(Math.PI / 4).translate(0, .5, 0).toNonIndexed(), uv = gg.attributes.uv, nu = Math.round(2 * (tw + td) / TU * 16) / 16;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * nu, uv.getY(i) * ph * 1.2 / TV); gg.computeVertexNormals();
        sides[3].push([gg, M(tx, top, tz, 0, rot, 0, tw * .96, ph, td * .96), col(a[0] * .55, a[1] * .55, a[2] * .55)]); tops.push([tx, top + ph + .04, tz]);
      } else {
        if (u < .46 && m > .6) roofs.push([roofUV(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), 1), M(tx, top + .015, tz, 0, rot, 0, m * .8, 1, m * .8), col(1.5, 1.5, 1.5)]);
        else for (let i = 0, n = 1 + (R() * 3 | 0); i < n; i++) { const sw = m * (.22 + R() * .2), sd = m * (.22 + R() * .2), [px, pz] = off(tx, tz, (R() - .5) * (tw - sw - .12), (R() - .5) * (td - sd - .12)); tower(px, pz, sw, sd, top, .08 + R() * .14, 0, dk, rot, pick([3, 7, 7]), rc); }
        if (hh > 4 && R() < .4) { const sh = .3 + R() * .6; box(tx, top + sh / 2, tz, .03, sh, .03, col(.3, .32, .4)); tops.push([tx, top + sh + .03, tz]); } else if (hh > 2.6) { const [px, pz] = off(tx, tz, tw * .42, td * .42); tops.push([px, top + .05, pz]); }
      }
      if (R() < .6) rim(tx, tz, tw, td, top, R() < .3 ? ac : col(1.1 * k, 1.02 * k, .88 * k), rot, .02);
    };
    blds.forEach(make);
    PODS.forEach(([x, z, wd, dp, hh, tile], i) => { const top = tower(x, z, wd, dp, 0, hh, 2, col(1.5, 1.2, .8), 0, tile, col(1.2, 1.2, 1.3)); rim(x, z, wd, dp, top, [col(1.3, 1, .5), col(.5, .8, 1.5), col(.5, .9, 1.6)][i], 0, .018); });

    // Jin Mao: tiers that shorten as they climb, each with a lit lip, under a stepped crown and spire
    {
      const [jx, jz] = JM, seg = [16, 14, 12, 10, 8, 7, 6, 5, 4, 3, 2, 2], tot = seg.reduce((a, b) => a + b); let y = 0;
      seg.forEach((s, i) => {
        const hh = s / tot * 7.35, wd = 1.06 - i * .042; sides[3].push([walls(wd, wd, hh), M(jx, y, jz), col(1.25, .94, .5)]); y += hh;
        box(jx, y - .012, jz, wd + .06, .024, wd + .06, col(.05, .042, .032)); rim(jx, jz, wd + .06, wd + .06, y, col(1.5, 1.12, .55), 0, .022); for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) box(jx + sx * wd / 2, y - hh / 2, jz + sz * wd / 2, .03, hh, .03, col(1.1, .82, .42));
      });
      for (let k = 0; k < 5; k++) { const s = .52 - k * .095; sides[3].push([walls(s, s, .11), M(jx, y + k * .11, jz), col(1.6, 1.2, .62)]); box(jx, y + k * .11 + .104, jz, s, .012, s, col(.06, .05, .035)); rim(jx, jz, s, s, y + k * .11 + .11, col(1.6, 1.25, .65), 0, .016); }
      box(jx, y + .88, jz, .03, .66, .03, col(2.2, 2, 1.6)); tops.push([jx, y + 1.24, jz]);
    }
    tex.forEach((t, s) => mesh(e.merge(sides[s]), wallMat(t), o0));
    mesh(e.merge(roofs), flatMat(roofT, 1.45), o0);
    const whiteT = e.data(1, 1, d => d.fill(255)), glowM = flatMat(whiteT);
    mesh(e.merge(glow), glowM, o0);

    const haloT = e.glowTex([[0, 'rgba(255,255,255,.55)'], [.2, 'rgba(255,255,255,.27)'], [.45, 'rgba(255,255,255,.09)'], [.7, 'rgba(255,255,255,.025)'], [1, 'rgba(255,255,255,0)']]);
    // a soft glow that faces the glass
    const halo = (x, y, z, s, c, op) => mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: haloT, color: c, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false }), { p: W(x, y, z), s: [s * K, s * K, 1], cast: false, recv: false, order: 25 });
    const basic = c => new T.MeshBasicMaterial({ color: c }), up = V3(0, 1, 0), qt = new T.Quaternion();
    const limb = (a, b, r0, r1, m, parent) => { const d = b.clone().sub(a), len = d.length(), ms = mesh(new T.CylinderGeometry(r1, r0, len, 12), m, { parent, cast: false, recv: false }); ms.position.copy(a).add(b).multiplyScalar(.5); ms.quaternion.copy(qt.setFromUnitVectors(up, d.normalize())); };

    // Oriental Pearl: two great spheres and a small one on three columns, braced by three slanted struts
    const pearlA = col(2.3, .6, 1.9);
    {
      const g = new T.Group(); g.position.set(OP[0], 0, OP[1]); C.add(g);
      const dots = e.canvasTex(512, 256, (x, cw, ch) => {
        x.fillStyle = '#000'; x.fillRect(0, 0, cw, ch);
        for (let j = 0; j < 16; j++) for (let i = 0; i < 32; i++) { const b = .35 + .65 * Math.abs(Math.sin(i * 1.7 + j * 2.3)); x.fillStyle = `rgb(${255 * b | 0},0,0)`; x.beginPath(); x.arc(i * 16 + (j % 2 ? 12 : 4), j * 16 + 8, 3.6, 0, TAU); x.fill(); }
        x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgb(0,255,0)'; x.fillRect(0, ch * .5 - 5, cw, 10); x.fillStyle = 'rgb(0,120,0)'; x.fillRect(0, ch * .3 - 2, cw, 4); x.fillRect(0, ch * .7 - 2, cw, 4);
      }, { rep: [2, 1] });
      const pearlM = new T.ShaderMaterial({ uniforms: { map: { value: dots }, colA: { value: pearlA }, colB: { value: col(1.6, 1.5, 1.8) }, ...hazeU }, vertexShader: VERT, fragmentShader: PEARL_F });
      const shaft = e.canvasTex(8, 256, (x, cw, ch) => { const gr = x.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, '#fff'); gr.addColorStop(.25, '#8a86b8'); gr.addColorStop(.6, '#5a5890'); gr.addColorStop(.72, '#fff'); gr.addColorStop(.85, '#6a68a0'); gr.addColorStop(1, '#c8c4e8'); x.fillStyle = gr; x.fillRect(0, 0, cw, ch); for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(0, i * 10, cw, 1.5); } });
      const colM = new T.MeshBasicMaterial({ map: shaft, color: col(1.5, 1.45, 2) }), white1 = basic(col(2.4, 2.4, 2.7)), o = { parent: g, cast: false, recv: false };
      for (const [rr, y] of [[.5, 1.9], [.45, 5.4], [.16, 6.95]]) { mesh(white(new T.SphereGeometry(rr, 40, 24)), pearlM, { ...o, p: [0, y, 0] }); mesh(new T.TorusGeometry(rr * 1.005, .02, 6, 48).rotateX(Math.PI / 2), white1, { ...o, p: [0, y, 0] }); halo(OP[0], y + rr, OP[1], rr * 5, pearlA, .16); }
      for (const y of [2.78, 3.22, 3.66, 4.1, 4.54]) mesh(white(new T.SphereGeometry(.1, 16, 10)), pearlM, { ...o, p: [0, y, 0] });
      for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + .5, cx = Math.cos(a), cz = Math.sin(a); limb(V3(cx * .19, 0, cz * .19), V3(cx * .19, 5.4, cz * .19), .085, .085, colM, g); limb(V3(-cx * 1.1, 0, -cz * 1.1), V3(-cx * .2, 1.75, -cz * .2), .07, .07, colM, g); }
      limb(V3(0, 5.4, 0), V3(0, 6.95, 0), .12, .09, colM, g); limb(V3(0, 7.05, 0), V3(0, 7.9, 0), .05, .03, colM, g); limb(V3(0, 7.9, 0), V3(0, 9.36, 0), .03, .01, basic(col(2.4, .7, .7)), g);
      // the round hall at its foot
      const hall = e.canvasTex(512, 512, (x, cw) => {
        const c = cw / 2; x.fillStyle = '#1b1524'; x.fillRect(0, 0, cw, cw);
        for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; x.strokeStyle = i % 2 ? 'rgba(210,170,255,.22)' : 'rgba(0,0,0,.4)'; x.lineWidth = 3; x.beginPath(); x.moveTo(c + Math.cos(a) * 60, c + Math.sin(a) * 60); x.lineTo(c + Math.cos(a) * 250, c + Math.sin(a) * 250); x.stroke(); }
        for (const [r, wd, cl] of [[248, 8, '#e9d8ff'], [200, 3, 'rgba(220,180,255,.5)'], [150, 16, '#0a0810'], [142, 3, 'rgba(255,220,170,.8)'], [96, 4, 'rgba(220,180,255,.45)']]) { x.strokeStyle = cl; x.lineWidth = wd; x.beginPath(); x.arc(c, c, r, 0, TAU); x.stroke(); }
        for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; x.fillStyle = '#ffdcae'; x.beginPath(); x.arc(c + Math.cos(a) * 224, c + Math.sin(a) * 224, 5, 0, TAU); x.fill(); }
      });
      mesh(new T.CylinderGeometry(1.26, 1.32, .24, 48, 1, true), basic(col(.55, .38, .8)), { ...o, p: [0, .12, 0] }); mesh(new T.CircleGeometry(1.26, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: hall, color: col(1.25, 1.25, 1.25) }), { ...o, p: [0, .24, 0] });
      tops.push([OP[0], 9.4, OP[1]]);
    }

    // Shanghai Tower: a rounded triangle that twists and tapers as it rises, a notch spiralling up it, the glass skin
    // carried on past the last floor as an open crown cut on the slant
    {
      const Ht = 12.64, nj = 80, ni = 72, pos = [], uv = [], idx = [], tw = 2.1, rimP = [];
      const shell = (a, t) => { const rr = (.86 - .4 * t) * (1 + .1 * Math.cos(3 * a)) * (1 - .1 * Math.exp(-Math.pow((a - 1) / .12, 2))), q = clamp((t - .86) / .14), th2 = a + tw * t; return [rr * Math.cos(th2), t * Ht - .75 * (.5 + .5 * Math.cos(a - 1)) * q * q * (3 - 2 * q), rr * Math.sin(th2)]; };
      for (let j = 0; j <= nj; j++) for (let i = 0; i <= ni; i++) { const p = shell(i / ni * TAU, j / nj); pos.push(...p); uv.push(i / ni, j / nj); if (j === nj && i < ni) rimP.push(V3(...p)); }
      for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) { const a = j * (ni + 1) + i, b = a + 1, c = a + ni + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const st = e.canvasTex(512, 1024, (x, cw, ch) => {
        const rr = rng(5); x.fillStyle = '#04070f'; x.fillRect(0, 0, cw, ch);
        for (let j = 0; j < 128; j++) { const fl = rr(); for (let i = 0; i < 48; i++) { const b = rr(); if (b < .35 || fl < .12) continue; x.fillStyle = `rgba(${150 + b * 60 | 0},${190 + b * 40 | 0},255,${.12 + b * .4})`; x.fillRect(i * cw / 48, j * 8 + 2, cw / 48 - 1.5, 3.5); } }
        for (let k = 1; k <= 9; k++) { const y = ch - k * ch / 9.2; x.fillStyle = '#f2f7ff'; x.fillRect(0, y, cw, 4); x.fillStyle = 'rgba(130,180,255,.45)'; x.fillRect(0, y + 4, cw, 9); }
        const u0 = 1 / TAU * cw; x.fillStyle = '#000'; x.fillRect(u0 - 7, 0, 14, ch); x.fillStyle = 'rgba(255,255,255,.95)'; x.fillRect(u0 - 10, 0, 3, ch); x.fillRect(u0 + 7, 0, 3, ch);
        const gr = x.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, 'rgba(235,245,255,.26)'); gr.addColorStop(.05, 'rgba(200,225,255,.1)'); gr.addColorStop(.16, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, cw, ch);
      });
      const grp = new T.Group(); grp.position.set(ST[0], 0, ST[1]); C.add(grp); const o = { parent: grp, cast: false, recv: false };
      mesh(white(g), wallMat(st, [.85, 1, 1.4], { side: T.DoubleSide }), o);
      mesh(new T.TubeGeometry(new T.CatmullRomCurve3(rimP, true), 160, .01, 6, true), basic(col(1, 1.2, 1.55)), o);
      // inside the crown: the roof of the last floors, the steel that carries the glass, the plant in the middle
      const yf = Ht - 1.3, deck = e.canvasTex(512, 512, (x, cw) => {
        const c = cw / 2, q = rng(8); x.fillStyle = '#101218'; x.fillRect(0, 0, cw, cw);
        for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; x.strokeStyle = 'rgba(150,170,210,.2)'; x.lineWidth = 2; x.beginPath(); x.moveTo(c + Math.cos(a) * 120, c + Math.sin(a) * 120); x.lineTo(c + Math.cos(a) * 256, c + Math.sin(a) * 256); x.stroke(); }
        for (const [r, wd, cl] of [[236, 4, 'rgba(190,215,255,.55)'], [180, 2, 'rgba(150,170,210,.3)'], [122, 10, '#2c313d'], [112, 3, 'rgba(190,215,255,.7)']]) { x.strokeStyle = cl; x.lineWidth = wd; x.beginPath(); x.arc(c, c, r, 0, TAU); x.stroke(); }
        x.fillStyle = '#181b23'; x.beginPath(); x.arc(c, c, 108, 0, TAU); x.fill();
        for (let i = 0; i < 9; i++) { const a = q() * TAU, r = q() * 70, s = 12 + q() * 22; x.fillStyle = '#2f343f'; x.fillRect(c + Math.cos(a) * r - s / 2, c + Math.sin(a) * r - s / 2, s, s * .7); x.fillStyle = '#4a505e'; x.fillRect(c + Math.cos(a) * r - s / 2, c + Math.sin(a) * r - s / 2, s, 2); }
        x.fillStyle = '#eaf3ff'; x.fillRect(c - 46, c - 4, 92, 8); x.fillRect(c - 4, c - 46, 8, 92);
        for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; x.fillStyle = '#cfe2ff'; x.beginPath(); x.arc(c + Math.cos(a) * 212, c + Math.sin(a) * 212, 4, 0, TAU); x.fill(); }
      });
      mesh(new T.CircleGeometry(.6, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: deck, color: col(1.2, 1.25, 1.4) }), { ...o, p: [0, yf, 0] });
      mesh(new T.CylinderGeometry(.25, .25, .34, 32, 1, true), basic(col(.07, .08, .11)), { ...o, p: [0, yf + .17, 0] });
      mesh(new T.CircleGeometry(.25, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: deck, color: col(.9, .95, 1.1) }), { ...o, p: [0, yf + .34, 0] });
      const steel = basic(col(.2, .24, .33));
      for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + .1, p = shell(a, .985), th2 = Math.atan2(p[2], p[0]); limb(V3(Math.cos(th2) * .25, yf + .32, Math.sin(th2) * .25), V3(p[0] * .97, p[1], p[2] * .97), .009, .009, steel, grp); }
      tops.push([ST[0], Ht - .55, ST[1]]); halo(ST[0], Ht, ST[1], 3.2, col(.5, .65, 1), .07);
    }
    // World Financial Center: a square shaft cut by two long curves that meet in a single edge across its diagonal
    {
      const Hs = 9.84, nl = 30, a = .56, l = .52, tk = .04, s2 = Math.SQRT1_2, pos = [], uv = [];
      const B = [[a, -a], [a, -a], [a, a], [a, a], [-a, a], [-a, a], [-a, -a], [-a, -a]], U = [l * s2, -l * s2], N = [tk * s2, tk * s2];
      const TP = [[U[0] - N[0], U[1] - N[1]], [U[0] + N[0], U[1] + N[1]], [U[0] + N[0], U[1] + N[1]], [-U[0] + N[0], -U[1] + N[1]], [-U[0] + N[0], -U[1] + N[1]], [-U[0] - N[0], -U[1] - N[1]], [-U[0] - N[0], -U[1] - N[1]], [U[0] - N[0], U[1] - N[1]]];
      const P = (k, t) => { const q = Math.pow(t, 1.7); return [B[k][0] + (TP[k][0] - B[k][0]) * q, t * Hs, B[k][1] + (TP[k][1] - B[k][1]) * q]; };
      const us = [0]; for (let k = 0; k < 8; k++) { const p = P(k, .5), q = P((k + 1) % 8, .5); us.push(us[k] + Math.hypot(q[0] - p[0], q[2] - p[2]) / TU); }
      for (let j = 0; j < nl; j++) for (let k = 0; k < 8; k++) {
        const t0 = j / nl, t1 = (j + 1) / nl, p0 = P(k, t0), p1 = P((k + 1) % 8, t0), p2 = P((k + 1) % 8, t1), p3 = P(k, t1), v0 = t0 * Hs / TV, v1 = t1 * Hs / TV;
        pos.push(...p0, ...p3, ...p2, ...p0, ...p2, ...p1); uv.push(us[k], v0, us[k], v1, us[k + 1], v1, us[k], v0, us[k + 1], v1, us[k + 1], v0);
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
      const grp = new T.Group(); grp.position.set(WF[0], 0, WF[1]); C.add(grp); const o = { parent: grp, cast: false, recv: false };
      mesh(white(g), wallMat(tex[1], [.8, 1.1, 1.9]), o);
      const edge = basic(col(.55, .75, 1.1));
      for (const k of [1, 3, 5, 7]) { const pts = []; for (let j = 0; j <= nl; j++) pts.push(V3(...P(k, j / nl))); mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, .014, 5), edge, o); }
      const ridge = mesh(new T.BoxGeometry(2 * l, .02, 2 * tk), basic(col(.75, .95, 1.3)), { ...o, p: [0, Hs, 0] }); ridge.rotation.y = Math.PI / 4;
      // the opening near the top, outlined in light on both faces
      for (const k of [2, 6]) {
        const at = (t, f) => { const p = P(k, t), q = P(k + 1, t); return V3(p[0] + (q[0] - p[0]) * f, p[1], p[2] + (q[2] - p[2]) * f); }, c = [at(.855, .33), at(.855, .67), at(.95, .76), at(.95, .24)];
        const n = c[1].clone().sub(c[0]).cross(c[3].clone().sub(c[0])).normalize(); if (n.x * c[0].x + n.z * c[0].z < 0) n.negate(); for (const v of c) v.addScaledVector(n, .012);
        const hg = new T.BufferGeometry().setFromPoints([c[0], c[1], c[2], c[0], c[2], c[3]]); mesh(hg, new T.MeshBasicMaterial({ color: col(.004, .005, .009), side: T.DoubleSide }), o);
        for (let i = 0; i < 4; i++) limb(c[i], c[(i + 1) % 4], .008, .008, edge, grp);
      }
      tops.push([WF[0] + l * s2, Hs + .06, WF[1] - l * s2], [WF[0] - l * s2, Hs + .06, WF[1] + l * s2]);
    }
    // the ring of the footbridge over the roundabout
    {
      const o = { ...o0, p: [RB[0], .2, RB[1]] };
      mesh(white(new T.RingGeometry(1.35, 1.49, 96).rotateX(-Math.PI / 2)), flatMat(whiteT, 1), o).geometry.attributes.color.array.fill(.075);
      for (const r of [1.35, 1.49]) mesh(new T.TorusGeometry(r, .006, 4, 96).rotateX(Math.PI / 2), basic(col(.6, .78, 1.1)), o);
    }
    halo(JM[0], 8, JM[1], 2.6, col(1, .75, .35), .16);

    // ---------- thin cloud drifting between the towers ----------
    const clouds = [[2.3, .034, .32, .21, [.3, .23, .22]], [4.9, .041, .24, .37, [.21, .19, .23]], [7.6, .03, .18, .55, [.15, .155, .2]], [10, .047, .12, .83, [.12, .13, .18]]].map(([y, sc, op, sd, cl], i) => {
      const u = { tN: { value: e.noiseTex }, colr: { value: new T.Vector3(...cl) }, par: { value: new T.Vector3(sc, op, sd) }, off: { value: new T.Vector2() } };
      mesh(white(new T.PlaneGeometry(140, 140).rotateX(-Math.PI / 2)), new T.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: CLOUD_F, transparent: true, depthWrite: false, premultipliedAlpha: true }), { ...o0, p: [0, y, 0], order: 12 + i });
      return { u, v: .005 + i * .0025, sd };
    });

    // ---------- boats on the river ----------
    const wakeT = e.canvasTex(128, 64, (x, cw, ch) => { for (let i = 0; i < cw; i++) { const t = 1 - i / cw, hw = 3 + t * 28; const g = x.createLinearGradient(0, ch / 2 - hw, 0, ch / 2 + hw); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.25, `rgba(255,255,255,${.9 * (1 - t)})`); g.addColorStop(.5, `rgba(255,255,255,${.25 * (1 - t)})`); g.addColorStop(.75, `rgba(255,255,255,${.9 * (1 - t)})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(i, 0, 1, ch); } });
    const boats = [[1.3, 1.3, .012, [.3, 1.6, 2]], [2.1, 1, -.009, [2, .5, 1.6]], [3.6, 1.6, .007, [2, 1.5, .4]], [2.8, 1.1, -.011, [.5, 2, .8]], [5.2, 2.4, .005, null], [4.4, 2.1, -.006, null]].map(([dr, len, v, c], i) => {
      const parts = [], bx = (lx, ly, lz, x, y, z, cc, ry = 0) => parts.push([new T.BoxGeometry(lx, ly, lz), M(x, y, z, 0, ry, 0), cc]);
      bx(len, .06, .26, 0, .03, 0, 0x07080b); bx(.184, .06, .184, len / 2, .03, 0, 0x07080b, Math.PI / 4);
      if (c) {
        const cc = col(...c);
        for (const s of [-1, 1]) bx(len, .014, .014, 0, .066, s * .13, cc); bx(.014, .014, .26, -len / 2, .066, 0, cc);
        bx(len * .62, .07, .18, -len * .06, .095, 0, 0x14110e); bx(len * .6, .012, .16, -len * .06, .136, 0, 0x1c1e25); for (const s of [-1, 1]) bx(len * .62, .012, .012, -len * .06, .136, s * .09, col(c[0] * .7, c[1] * .7, c[2] * .7));
        for (let k = 0; k < 5; k++) bx(.03, .012, .03, len * (.26 + k * .04), .066, (R() - .5) * .16, col(2, 1.6, .9));
        bx(.03, .03, .03, -len * .06, .16, 0, col(3, 3, 3));
      } else { for (let k = 0; k < 6; k++) bx(len * .12, .05, .2, -len * .33 + k * len * .135, .085, 0, [0x2a1410, 0x10202a, 0x242410][k % 3]); bx(len * .1, .12, .2, -len * .44, .12, 0, 0x16181c); bx(.035, .035, .035, len * .5, .08, 0, col(.3, 3, .5)); bx(.035, .035, .035, -len * .44, .2, 0, col(3, 2.4, 1.2)); }
      const g = new T.Group(); C.add(g); mesh(e.merge(parts), glowM, { parent: g, cast: false, recv: false });
      mesh(new T.PlaneGeometry(len * 2.4, .9).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: wakeT, transparent: true, opacity: c ? .07 : .05, blending: T.AdditiveBlending, depthWrite: false }), { parent: g, p: [-len * 1.7, .012, 0], cast: false, recv: false, order: 5 });
      return { g, r: BANK[2] + dr, v, a: -3.1 + (i + R() * .7) * .36 };
    });

    // ---------- lights: street lamps, traffic, warning lights on the towers, sky lanterns ----------
    const all = lamps.concat(quay), lp = e.points(all.length, { order: 28 });
    all.forEach((p, i) => { const q = W(p[0], .16, p[1]), pr = i >= lamps.length; lp.pos.set(q, i * 3); lp.col.set(pr ? [1.5, 1.25, .95] : [1.9, 1.25, .55], i * 3); lp.size[i] = (pr ? .05 : .062) * K; });
    lp.flush();
    const cars = [];
    for (const rd of roads) for (const dir of [1, -1]) { if (rd.full && dir > 0) continue; for (let l = 0; l < rd.lanes; l++) for (let i = 0, n = Math.round(rd.len * (rd.full ? .5 : .32) * (.7 + R() * .6)); i < n; i++) cars.push({ rd, dir, off: dir * (.05 + l * .085), s: R() * rd.len, v: .2 + R() * .12 + l * .05 }); }
    const cp = e.points(cars.length * 2, { order: 29 });
    for (let i = 0; i < cars.length; i++) { cp.size[i * 2] = .075 * K; cp.size[i * 2 + 1] = .05 * K; }
    const bc = e.points(tops.length, { order: 30 }), bp = tops.map(() => R() * TAU);
    tops.forEach((p, i) => { bc.pos.set(W(p[0], p[1], p[2]), i * 3); bc.size[i] = .1 * K; });
    const sl = e.points(9, { order: 40 }), lan = [];
    for (let i = 0; i < 9; i++) lan.push({ x: (R() * 2 - 1) * 4.6, z: -7 + R() * 12, y: R(), sp: .011 + R() * .011, a: .3 + R() * .5, p: R() * TAU });

    const hsl = new T.Color();
    return {
      update(t, dt, inp) {
        gu.time.value = t;
        for (const c of clouds) c.u.off.value.set(t * c.v + c.sd, t * c.v * .4 + c.sd * 2.3);
        for (let i = 0; i < cars.length; i++) {
          const c = cars[i], rd = c.rd, j = i * 6; c.s = (c.s + c.v * dt) % rd.len; locate(rd, c.dir > 0 ? c.s : rd.len - c.s, c.off);
          const f = rd.full ? 1 : Math.min(1, c.s * 2, (rd.len - c.s) * 2), hx = px_ + dx_ * c.dir * .05, hz = pz_ + dz_ * c.dir * .05, tx = px_ - dx_ * c.dir * .035, tz = pz_ - dz_ * c.dir * .035;
          cp.pos[j] = ox + (cs * hx + sn * hz) * K; cp.pos[j + 1] = eyeY + (sn * hx - cs * hz) * K; cp.pos[j + 2] = -G + .03 * K; cp.col[j] = 1.5 * f; cp.col[j + 1] = 1.38 * f; cp.col[j + 2] = 1.1 * f;
          cp.pos[j + 3] = ox + (cs * tx + sn * tz) * K; cp.pos[j + 4] = eyeY + (sn * tx - cs * tz) * K; cp.pos[j + 5] = -G + .03 * K; cp.col[j + 3] = 1.7 * f; cp.col[j + 4] = .1 * f; cp.col[j + 5] = .05 * f;
        }
        cp.flush();
        for (const b of boats) { b.a += b.v * dt; if (b.a > -.9) b.a = -3.3; else if (b.a < -3.3) b.a = -.9; const c = Math.cos(b.a), s = Math.sin(b.a), d = Math.sign(b.v); b.g.position.set(BANK[0] + c * b.r, .01, BANK[1] + s * b.r); b.g.rotation.y = Math.atan2(-c * d, -s * d); }
        hsl.setHSL((.86 + .08 * Math.sin(t * .05)) % 1, .82, .5); pearlA.setRGB(hsl.r * 2.6 + .25, hsl.g * 2.6 + .25, hsl.b * 2.6 + .25);
        for (let i = 0; i < tops.length; i++) { const on = Math.pow(Math.max(0, Math.sin(t * 2.2 + bp[i])), 6) * 3 + .25; bc.col[i * 3] = on; bc.col[i * 3 + 1] = on * .08; bc.col[i * 3 + 2] = on * .06; }
        bc.flush();
        sl.obj.visible = inp.particles;
        if (inp.particles) {
          lan.forEach((b, i) => {
            const u = (b.y + t * b.sp) % 1, f = Math.min(1, u * 8, (1 - u) * 6), q = W(b.x + b.a * Math.sin(t * .13 + b.p), 1 + u * 11.2, b.z + b.a * Math.cos(t * .11 + b.p * 1.7)), br = (1.4 + .4 * Math.sin(t * 6 + b.p * 5)) * Math.max(0, f);
            sl.pos.set(q, i * 3); sl.col[i * 3] = br; sl.col[i * 3 + 1] = br * .52; sl.col[i * 3 + 2] = br * .14; sl.size[i] = .09 * K;
          });
          sl.flush();
        }
      },
    };
  },
};
