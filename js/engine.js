// Shared 3D engine for the wallpapers.
// The screen is a window at z = 0 into a scene authored in metres; the eye sits about D in front of it
// and moves with the phone, so the camera uses an off-axis projection through the window rectangle.
// Rendering is HDR with bloom; still water and wet ground are real planar reflections.

export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const FS_V = 'varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';

const PRE_F = `uniform sampler2D t; uniform vec2 px; uniform float thr; varying vec2 vUv;
void main(){
  vec3 c = (texture2D(t, vUv + px * vec2(-.5, -.5)).rgb + texture2D(t, vUv + px * vec2(.5, -.5)).rgb + texture2D(t, vUv + px * vec2(-.5, .5)).rgb + texture2D(t, vUv + px * vec2(.5, .5)).rgb) * .25;
  c = clamp(c, 0., 30.);
  float l = max(c.r, max(c.g, c.b)), k = max(l - thr, 0.);
  gl_FragColor = vec4(c * k / (l + 1e-4), 1.);
}`;
const DOWN_F = `uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
void main(){ gl_FragColor = vec4((texture2D(t, vUv + px * vec2(-1., -1.)).rgb + texture2D(t, vUv + px * vec2(1., -1.)).rgb + texture2D(t, vUv + px * vec2(-1., 1.)).rgb + texture2D(t, vUv + px).rgb) * .25, 1.); }`;
const UP_F = `uniform sampler2D a, b; uniform vec2 px; varying vec2 vUv;
void main(){
  vec3 s = texture2D(b, vUv).rgb * 4.;
  s += (texture2D(b, vUv + px * vec2(1., 0.)).rgb + texture2D(b, vUv - px * vec2(1., 0.)).rgb + texture2D(b, vUv + px * vec2(0., 1.)).rgb + texture2D(b, vUv - px * vec2(0., 1.)).rgb) * 2.;
  s += texture2D(b, vUv + px).rgb + texture2D(b, vUv - px).rgb + texture2D(b, vUv + px * vec2(1., -1.)).rgb + texture2D(b, vUv + px * vec2(-1., 1.)).rgb;
  gl_FragColor = vec4(texture2D(a, vUv).rgb + s / 16., 1.);
}`;
const FIN_F = `uniform sampler2D tS, tB; uniform float bloom, exposure, vig, time, sat; uniform vec3 tint; varying vec2 vUv;
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main(){
  vec3 c = (texture2D(tS, vUv).rgb + texture2D(tB, vUv).rgb * bloom) * exposure * tint;
  vec2 q = vUv - .5; c *= 1. - vig * smoothstep(.3, .95, length(q) * 1.25);
  c = aces(c);
  float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, sat);
  c = pow(max(c, 0.), vec3(1. / 2.2));
  float n = fract(sin(dot(gl_FragCoord.xy + fract(time) * 71., vec2(12.9898, 78.233))) * 43758.5453);
  gl_FragColor = vec4(c + (n - .5) / 140., 1.);
}`;

const SKY_V = 'varying vec3 vDir; void main(){ vDir = position; vec4 p = viewMatrix * vec4(position, 0.); gl_Position = projectionMatrix * vec4(p.xyz, 1.); gl_Position.z = gl_Position.w * .9999; }';
const SKY_F = `uniform vec3 zen, hor, gnd, glow, moonDir, moonCol, cloudCol, cloudLit, phase;
uniform float glowP, moonSize, cloud, stars, time, cloudScale, haloK;
uniform sampler2D tN; varying vec3 vDir;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  vec3 d = normalize(vDir); float y = clamp(d.y, 0., 1.);
  vec3 c = mix(hor, zen, pow(y, .55)) + glow * pow(1. - y, glowP);
  vec2 sp = d.xy / (1. + abs(d.z)) * 170.; vec2 id = floor(sp), f = fract(sp) - .5; float r = h21(id);
  float st = step(1. - stars, r) * smoothstep(.1, 0., length(f - (vec2(h21(id + 7.), h21(id + 13.)) - .5) * .7));
  st *= (.65 + .35 * sin(time * (1. + r * 3.) + r * 40.)) * (.4 + 2.6 * pow(h21(id + 3.), 3.)) * smoothstep(.02, .3, d.y);
  float m = dot(d, moonDir), ang = acos(clamp(m, -1., 1.));
  vec3 mr = normalize(cross(vec3(0., 1., 0.), moonDir)), mup = cross(moonDir, mr);
  vec2 mu = vec2(dot(d, mr), dot(d, mup)) / sin(moonSize);
  float disc = smoothstep(1., .95, length(mu)) * step(0., m);
  vec3 n3 = vec3(mu, sqrt(max(1. - dot(mu, mu), 0.)));
  float lit = smoothstep(-.08, .12, dot(n3, phase));
  float tex = texture2D(tN, mu * .21 + .37).r * .6 + texture2D(tN, mu * .53 + .11).g * .4;
  vec3 moon = moonCol * (.5 + .7 * smoothstep(.3, .7, tex)) * (.7 + .3 * n3.z);
  vec2 cu = d.xz / (d.y + .2) * cloudScale;
  float n = texture2D(tN, cu * .05 + vec2(time * .002, 0.)).r * .62 + texture2D(tN, cu * .13 - vec2(time * .003, .1)).g * .38;
  float cd = smoothstep(1. - cloud, 1.3 - cloud, n) * smoothstep(-.01, .1, d.y);
  float halo = (exp(-ang * ang / (moonSize * moonSize * 10.)) * .2 + exp(-ang * 9.) * .04) * haloK;
  c += vec3(.85, .92, 1.) * st * (1. - cd);
  c = mix(c, moon, disc * lit * (1. - cd * .8));
  c += moonCol * halo * (1. - .5 * cd) * step(.001, moonSize);
  vec3 cc = mix(cloudCol, cloudLit, clamp(smoothstep(.35, .9, n) * .45 + exp(-ang * 3.) * .9 * haloK, 0., 1.)) + glow * pow(1. - y, glowP * .5) * .7;
  c = mix(c, cc, cd * .9);
  c = mix(c, gnd, smoothstep(0., -.04, d.y));
  gl_FragColor = vec4(max(c, 0.), 1.);
}`;

const MIR_V = 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const MIR_F = `uniform sampler2D tRefl, tRip, tMap, tMapN, tNoise; uniform vec2 res, flow;
uniform float time, strength, f0, rough, distort, streak, nScale, useMap, mapScale, puddle, glint, fogDensity, sunK, blur, bump, band;
uniform vec3 deep, amb, sunDir, sunCol, fogColor, bandCol, plPos[4], plCol[4];
varying vec3 vW;
void main(){
  vec3 toEye = cameraPosition - vW; float dist = length(toEye); vec3 V = toEye / dist;
  vec2 uv = vW.xz * nScale;
  vec2 n2 = (texture2D(tRip, uv + time * flow).xy + texture2D(tRip, uv * 1.73 - time * flow.yx * 1.3 + .37).xy - 1.) * 2. * rough;
  float pm = mix(1., smoothstep(.38, .62, texture2D(tNoise, vW.xz * .13).b), puddle);
  // slab joints and tooling break the reflection up wherever no water stands on the stone
  vec2 pn = vec2(0.);
  if (bump > 0.) pn = (texture2D(tMapN, vW.xz * mapScale).xy * 2. - 1.) * bump * (1. - .9 * pm);
  vec3 N = normalize(vec3(n2.x + pn.x, 1., n2.y + pn.y));
  float fr = (f0 + (1. - f0) * pow(1. - max(dot(N, V), 0.), 5.)) * strength * mix(.3, 1., pm);
  vec2 suv = gl_FragCoord.xy / res;
  float att = mix(.3, 1., exp(-dist * .04));
  vec2 ruv = vec2(suv.x, 1. - suv.y) + (n2 * vec2(distort, distort * streak) + pn * vec2(.03, .06)) * att;
  vec2 sv = vec2(0., distort * streak * .9 * att);
  float lod = blur * mix(1., 1. - .75 * pm, step(.001, puddle));      // damp stone gives a soft image, standing water a sharp one
  vec3 r = textureLod(tRefl, ruv, lod).rgb * .4 + textureLod(tRefl, ruv + sv * (.6 + n2.y), lod).rgb * .22 + textureLod(tRefl, ruv - sv * (.5 - n2.x), lod).rgb * .22 + textureLod(tRefl, ruv + sv * 1.7, lod).rgb * .16;
  vec3 base = deep;
  if (useMap > .5) {
    vec3 al = texture2D(tMap, vW.xz * mapScale).rgb;
    if (band > 0.) { float ax = abs(vW.x); al *= mix(vec3(1.), bandCol, step(ax, band)) * (1. - .45 * smoothstep(.07, 0., abs(ax - band))); }
    vec3 li = amb + sunCol * max(dot(N, sunDir), 0.) * sunK;
    for (int i = 0; i < 4; i++) { vec3 L = plPos[i] - vW; float d2 = dot(L, L); li += plCol[i] * max(dot(N, normalize(L)), 0.) / (d2 + .05); }
    base = al * li * mix(1., .55, pm * puddle);
  }
  vec3 col = mix(base, r, clamp(fr, 0., 1.));
  vec3 Hh = normalize(V + sunDir); col += sunCol * pow(max(dot(N, Hh), 0.), 300.) * glint;
  col = mix(col, fogColor, 1. - exp(-fogDensity * fogDensity * dist * dist));
  gl_FragColor = vec4(max(col, 0.), 1.);
}`;

const PT_V = `attribute float aSize; attribute vec3 aCol; uniform float pscale; varying vec3 vC; varying float vA;
void main(){ vC = aCol; vec4 mv = viewMatrix * modelMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv;
  float s = aSize * pscale / max(-mv.z, .05); vA = clamp(s, 0., 1.); gl_PointSize = clamp(s, 1., 220.); }`;
const PT_F = `uniform float soft; varying vec3 vC; varying float vA;
void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = mix(smoothstep(1., .55, d), exp(-d * d * 5.) - .0067, soft) * vA; if (a <= 0.) discard; gl_FragColor = vec4(vC * a, a); }`;

export function createEngine(THREE, canvas, opt = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  renderer.info.autoReset = false;
  const HDR = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
  const RTT = HDR ? THREE.HalfFloatType : THREE.UnsignedByteType;
  // multisampling only where this GPU offers it for the HDR format
  let MSAA = Math.min(4, renderer.capabilities.maxSamples || 0);
  try { const gl = renderer.getContext(), s = gl.getInternalformatParameter(gl.RENDERBUFFER, HDR ? gl.RGBA16F : gl.RGBA8, gl.SAMPLES); MSAA = s && s.length ? Math.min(MSAA, Math.max(...s)) : 0; } catch (err) { MSAA = 0; }
  const ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(), rcam = new THREE.PerspectiveCamera();
  cam.layers.enable(1);                       // layer 1: drawn, but not reflected in water
  const persist = new Set(), mirrors = [], timeU = [], rts = [];
  const uRefl = { value: null }, uRes = { value: new THREE.Vector2(1, 1) }, uPscale = { value: 1 };
  let F = null, cur = null, yw = null, envRT = null, frames = 0, ez = 1;
  let bw = 2, bh = 2, rw = 2, rh = 2, q = 1, sceneRT = null, reflRT = null, bl = [], slow = 0, reflMips = false;

  // ---------- full-screen passes ----------
  const fsGeo = new THREE.BufferGeometry();
  fsGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const fsMesh = new THREE.Mesh(fsGeo, null), fsScene = new THREE.Scene(), fsCam = new THREE.Camera();
  fsMesh.frustumCulled = false; fsScene.add(fsMesh);
  const pass = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: FS_V, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
  const blit = (mat, target) => { fsMesh.material = mat; renderer.setRenderTarget(target); renderer.render(fsScene, fsCam); };
  const v2 = () => ({ value: new THREE.Vector2() });
  const uPre = { t: { value: null }, px: v2(), thr: { value: 1 } }, mPre = pass(PRE_F, uPre);
  const uDown = { t: { value: null }, px: v2() }, mDown = pass(DOWN_F, uDown);
  const uUp = { a: { value: null }, b: { value: null }, px: v2() }, mUp = pass(UP_F, uUp);
  const post = { tS: { value: null }, tB: { value: null }, bloom: { value: .1 }, exposure: { value: 1 }, vig: { value: .45 }, time: { value: 0 }, sat: { value: 1 }, tint: { value: new THREE.Color(1, 1, 1) } };
  const mFin = pass(FIN_F, post);

  function alloc() {
    for (const r of rts) r.dispose(); rts.length = 0;
    const cap = Math.min(1, Math.sqrt((opt.maxPixels || 2.4e6) / (bw * bh)));
    rw = Math.max(2, Math.round(bw * q * cap)); rh = Math.max(2, Math.round(bh * q * cap));
    const mk = (w, h, o = {}) => { const r = new THREE.WebGLRenderTarget(w, h, { type: RTT, depthBuffer: !!o.depth, samples: o.samples || 0, ...(o.mips ? { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter } : {}) }); rts.push(r); return r; };
    sceneRT = mk(rw, rh, { depth: true, samples: MSAA });
    reflRT = mk(Math.max(2, rw >> 1), Math.max(2, rh >> 1), { depth: true, mips: reflMips });     // mip levels serve as the blurred reflection
    uRefl.value = reflRT.texture;
    bl = []; let w = rw >> 1, h = rh >> 1;
    for (let i = 0; i < 5; i++) { w = Math.max(2, w); h = Math.max(2, h); bl.push([mk(w, h), mk(w, h)]); w >>= 1; h >>= 1; }
  }
  function resize(cssW, cssH) {
    const pr = Math.min(window.devicePixelRatio || 1, opt.maxPR || 2);
    bw = Math.max(2, Math.round(cssW * pr)); bh = Math.max(2, Math.round(cssH * pr));
    renderer.setSize(bw, bh, false);
    alloc();
  }

  // ---------- procedural textures ----------
  // tileable fractal value noise in [0, 1]
  function fbm(size, freq, oct, seed, gain = .5) {
    const out = new Float32Array(size * size); let amp = 1, tot = 0;
    for (let o = 0; o < oct; o++) {
      const p = Math.min(size, freq << o), r = rng(seed * 977 + o * 101), lat = new Float32Array(p * p), k = p / size;
      for (let i = 0; i < p * p; i++) lat[i] = r();
      for (let y = 0; y < size; y++) {
        const fy = y * k, y0 = fy | 0, ty = fy - y0, sy = ty * ty * (3 - 2 * ty), ya = (y0 % p) * p, yb = ((y0 + 1) % p) * p;
        for (let x = 0; x < size; x++) {
          const fx = x * k, x0 = fx | 0, tx = fx - x0, sx = tx * tx * (3 - 2 * tx), xa = x0 % p, xb = (x0 + 1) % p;
          const a = lat[ya + xa], b = lat[ya + xb], c = lat[yb + xa], d = lat[yb + xb];
          out[y * size + x] += amp * (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy);
        }
      }
      tot += amp; amp *= gain;
    }
    for (let i = 0; i < out.length; i++) out[i] /= tot;
    return out;
  }
  function data(w, h, fill, o = {}) {
    const d = new Uint8Array(w * h * 4); fill(d);
    const t = new THREE.DataTexture(d, w, h);
    t.colorSpace = o.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = ANISO; if (o.rep) t.repeat.set(o.rep[0], o.rep[1]); t.needsUpdate = true;
    return t;
  }
  // colour a height field: fn(height, index) -> [r, g, b] in 0..255
  const shade = (f, size, fn, o) => data(size, size, d => { for (let i = 0; i < size * size; i++) { const c = fn(f[i], i); d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255; } }, o);
  // tangent-space normal map from a height field (row 0 is the bottom of the texture)
  const normal = (f, w, h, k, o = {}) => data(w, h, d => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, dx = (f[y * w + (x + w - 1) % w] - f[y * w + (x + 1) % w]) * k, dy = (f[((y + h - 1) % h) * w + x] - f[((y + 1) % h) * w + x]) * k, l = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      d[i * 4] = (dx * l * .5 + .5) * 255; d[i * 4 + 1] = (dy * l * .5 + .5) * 255; d[i * 4 + 2] = (l * .5 + .5) * 255; d[i * 4 + 3] = 255;
    }
  }, { ...o, srgb: false });
  function paint(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d', { willReadFrequently: true }), w, h); return c; }
  function fromCanvas(c, o = {}) {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = o.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = ANISO;
    if (o.rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(o.rep[0], o.rep[1]); }
    return t;
  }
  const canvasTex = (w, h, draw, o) => fromCanvas(paint(w, h, draw), o);
  // red channel of a canvas as a height field, flipped so it lines up with a CanvasTexture of the same drawing
  function field(c) {
    const w = c.width, h = c.height, px = c.getContext('2d').getImageData(0, 0, w, h).data, f = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) f[(h - 1 - y) * w + x] = px[(y * w + x) * 4] / 255;
    return f;
  }
  // multiply a canvas by tileable noise so no painted surface is perfectly flat
  function grain(c, amt, seed = 3, freq = 8) {
    const w = c.width, h = c.height, x = c.getContext('2d'), im = x.getImageData(0, 0, w, h), d = im.data, n = fbm(256, freq, 5, seed);
    for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const k = 1 + (n[(y & 255) * 256 + (i & 255)] - .5) * 2 * amt, j = (y * w + i) * 4; d[j] *= k; d[j + 1] *= k; d[j + 2] *= k; }
    x.putImageData(im, 0, 0); return c;
  }
  // courses of stone blocks or bricks: returns { map, normalMap } that tile
  function blocks({ w = 512, h = 512, cols = 4, rows = 8, stagger = .5, base = [128, 132, 134], vary = 16, gap = 3, seed = 1, depth = 3, wear = .3, rep } = {}) {
    const r = rng(seed), cw = w / cols, rh2 = h / rows, cells = [];
    for (let j = 0; j < rows; j++) for (let i = -1; i <= cols; i++) cells.push([(i + (j % 2) * stagger) * cw, j * rh2, (r() - .5) * 2]);
    const col = grain(paint(w, h, x => {
      x.fillStyle = `rgb(${base.map(v => v * .42 | 0)})`; x.fillRect(0, 0, w, h);
      for (const [bx, by, v] of cells) { x.fillStyle = `rgb(${base.map(c => clamp(c + v * vary, 0, 255) | 0)})`; x.fillRect(bx + gap / 2, by + gap / 2, cw - gap, rh2 - gap); }
    }), wear, seed + 5, 16);
    const hc = paint(w, h, x => {
      x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
      for (const [bx, by, v] of cells) for (let k = 0; k < 3; k++) { const g = 130 + k * 35 + v * 20 | 0; x.fillStyle = `rgb(${g},${g},${g})`; x.fillRect(bx + gap / 2 + k, by + gap / 2 + k, cw - gap - 2 * k, rh2 - gap - 2 * k); }
    });
    const f = field(grain(hc, .25, seed + 9, 32));
    const map = fromCanvas(col, { rep: rep || [1, 1] }), normalMap = normal(f, w, h, depth, { rep: rep || [1, 1] });
    return { map, normalMap };
  }
  // rows of Chinese barrel roof tiles: u runs across the tile rows, v down the slope. One texture repeat = 4 rows x 4 tiles.
  function tiles({ base = [58, 66, 74], seed = 1, depth = 5, sheen = 0 } = {}) {
    const S = 256, r = rng(seed), hf = new Float32Array(S * S), cv2 = paint(S, S, () => {}), x = cv2.getContext('2d'), im = x.createImageData(S, S);
    for (let y = 0; y < S; y++) for (let i = 0; i < S; i++) {
      const u = (i / S * 4) % 1, v = (y / S * 4) % 1, a = Math.abs(u - .5) * 2;
      const barrel = a < .45 ? Math.sqrt(1 - (a / .45) ** 2) : 0, pan = a >= .45 ? .12 * (1 - ((a - .725) / .275) ** 2) : 0;
      const lip = v > .9 ? (v - .9) * 4 : 0, hgt = Math.max(barrel * (.75 + .25 * v), pan) + lip * (a < .45 ? .25 : .1);
      hf[(S - 1 - y) * S + i] = hgt;
      const sh = .45 + .55 * hgt + (v > .9 ? -.18 : 0), j = (y * S + i) * 4;
      im.data[j] = base[0] * sh; im.data[j + 1] = base[1] * sh; im.data[j + 2] = base[2] * sh; im.data[j + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    for (let k = 0; k < 16; k++) { x.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${.05 + r() * .1})`; x.fillRect((k % 4) * 64, (k >> 2) * 64, 64, 64); }
    grain(cv2, .22 + sheen, seed + 2, 32);
    return { map: fromCanvas(cv2, { rep: [1, 1] }), normalMap: normal(hf, S, S, depth) };
  }

  const noiseTex = (() => { const S = 256, ch = [fbm(S, 4, 6, 11), fbm(S, 4, 6, 23), fbm(S, 8, 5, 37), fbm(S, 16, 4, 51)]; return data(S, S, d => { for (let i = 0; i < S * S; i++) for (let c = 0; c < 4; c++) d[i * 4 + c] = ch[c][i] * 255; }, { srgb: false }); })();
  const rippleTex = normal(fbm(256, 6, 5, 71, .55), 256, 256, 5);
  persist.add(noiseTex); persist.add(rippleTex);

  // ---------- scene helpers ----------
  const std = o => new THREE.MeshStandardMaterial(o);
  const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
  function mesh(geo, mat, o = {}) {
    const m = new THREE.Mesh(geo, mat);
    if (o.p) m.position.set(o.p[0], o.p[1], o.p[2]);
    if (o.r) m.rotation.set(o.r[0], o.r[1], o.r[2]);
    if (o.s != null) Array.isArray(o.s) ? m.scale.set(o.s[0], o.s[1], o.s[2]) : m.scale.setScalar(o.s);
    m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false;
    if (o.order != null) m.renderOrder = o.order;
    if (o.layer) m.layers.set(o.layer);
    (o.parent || scene).add(m); return m;
  }
  // instanced copies: list of Matrix4, optional colours
  function inst(geo, mat, mats, colors, o = {}) {
    const m = new THREE.InstancedMesh(geo, mat, mats.length);
    mats.forEach((mm, i) => { m.setMatrixAt(i, mm); if (colors) m.setColorAt(i, colors[i]); });
    m.instanceMatrix.needsUpdate = true; if (colors) m.instanceColor.needsUpdate = true;
    m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false; m.frustumCulled = false;
    (o.parent || scene).add(m); return m;
  }
  // merge geometries (each optionally transformed and tinted) into one, with vertex colours. with index set, vertices
  // shared between triangles stay shared, which is several times less work for the many-times-instanced figures
  function merge(parts, index) {
    let n = 0, ni = 0; const gs = parts.map(([g, m, c]) => {
      const k = g.index && !(index && g.attributes.normal) ? g.toNonIndexed() : g.clone(); if (m) k.applyMatrix4(m); if (!k.attributes.normal) k.computeVertexNormals();
      n += k.attributes.position.count; ni += k.index ? k.index.count : k.attributes.position.count; return [k, c];
    });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3), cc = new THREE.Color(), idx = index ? new (n > 65535 ? Uint32Array : Uint16Array)(ni) : null; let o = 0, q = 0;
    for (const [k, c] of gs) {
      const cnt = k.attributes.position.count;
      pos.set(k.attributes.position.array, o * 3); nor.set(k.attributes.normal.array, o * 3); if (k.attributes.uv) uv.set(k.attributes.uv.array, o * 2);
      cc.set(c == null ? 0xffffff : c); for (let i = 0; i < cnt; i++) { col[(o + i) * 3] = cc.r; col[(o + i) * 3 + 1] = cc.g; col[(o + i) * 3 + 2] = cc.b; }
      if (idx) { if (k.index) { const ia = k.index.array; for (let i = 0; i < ia.length; i++) idx[q++] = ia[i] + o; } else for (let i = 0; i < cnt; i++) idx[q++] = o + i; }
      o += cnt; k.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (idx) out.setIndex(new THREE.BufferAttribute(idx, 1));
    return out;
  }
  // swooping Chinese roof on an n-sided (or round) plan: steep at the ridge, flattening to the eave, corners turned up
  function roof({ n = 6, r0, r1 = .05, h, p = 1.8, up = 0, seg = 10, cols = 6, tile = .25, tileLen = .3, rot = 0, round = false } = {}) {
    const pos = [], uv = [], idx = [], cs = round ? 1 : cols, len = Math.hypot(r0 - r1, h);
    const prof = (t, c) => h * Math.pow(1 - t, p) + up * Math.pow(t, 3) * Math.pow(c, 2.5);
    for (let k = 0; k < n; k++) {
      const a0 = rot + k / n * TAU, a1 = rot + (k + 1) / n * TAU, ax = Math.cos(a0), az = Math.sin(a0), bx = Math.cos(a1), bz = Math.sin(a1), side = Math.hypot(bx - ax, bz - az), b0 = pos.length / 3;
      for (let j = 0; j <= seg; j++) {
        const t = j / seg, r = r1 + (r0 - r1) * t;
        for (let i = 0; i <= cs; i++) {
          const s = i / cs;
          pos.push(r * (ax + (bx - ax) * s), prof(t, Math.abs(s - .5) * 2), r * (az + (bz - az) * s));
          uv.push(round ? (k + s) * Math.max(1, Math.round(r0 * side / tile)) / 4 : (k * 7.3 + (s - .5) * side * r / tile) / 4, t * len / tileLen / 4);
        }
      }
      for (let j = 0; j < seg; j++) for (let i = 0; i < cs; i++) { const a = b0 + j * (cs + 1) + i, b = a + 1, c = a + cs + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    g.userData.corner = (k, t) => { const a = rot + k / n * TAU, r = r1 + (r0 - r1) * t; return new THREE.Vector3(r * Math.cos(a), prof(t, 1), r * Math.sin(a)); };
    return g;
  }
  // the ribs along the hips of a roof made with roof()
  function hips(g, n, rad = .05, seg = 12) {
    const parts = [];
    for (let k = 0; k < n; k++) { const pts = []; for (let j = 0; j <= seg; j++) pts.push(g.userData.corner(k, j / seg).add(new THREE.Vector3(0, rad * .6, 0))); parts.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg * 2, rad, 6)]); }
    return merge(parts);
  }
  // soft round sprite texture
  const glowTex = (stops, size = 128) => canvasTex(size, size, x => { const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); for (const s of stops) g.addColorStop(s[0], s[1]); x.fillStyle = g; x.fillRect(0, 0, size, size); });

  // ---------- sky, sun, reflections, particles ----------
  function sky(o) {
    const C = v => new THREE.Color(v), u = {
      zen: { value: C(o.zen) }, hor: { value: C(o.hor) }, gnd: { value: C(o.gnd ?? o.hor) }, glow: { value: C(o.glow ?? 0) }, glowP: { value: o.glowP ?? 6 },
      moonDir: { value: o.moonDir || new THREE.Vector3(0, 1, 0) }, moonCol: { value: new THREE.Vector3(...(o.moonCol || [0, 0, 0])) }, moonSize: { value: o.moonSize ?? 0 },
      phase: { value: new THREE.Vector3(...(o.phase || [0, 0, 1])).normalize() }, cloud: { value: o.cloud ?? .4 }, cloudScale: { value: o.cloudScale ?? 1 },
      cloudCol: { value: C(o.cloudCol ?? 0x0c1218) }, cloudLit: { value: C(o.cloudLit ?? 0x4a5866) }, stars: { value: o.stars ?? .05 }, haloK: { value: o.halo ?? 1 }, time: { value: 0 }, tN: { value: noiseTex },
    };
    const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: SKY_V, fragmentShader: SKY_F, side: THREE.BackSide, depthTest: false, depthWrite: false });
    const geo = new THREE.SphereGeometry(1, 32, 16), s = new THREE.Mesh(geo, mat);
    s.frustumCulled = false; s.renderOrder = -1000; scene.add(s); timeU.push(u.time);
    const es = new THREE.Scene(); es.add(new THREE.Mesh(geo, mat));
    const pm = new THREE.PMREMGenerator(renderer); envRT = pm.fromScene(es, 0, .1, 10); pm.dispose();
    scene.environment = envRT.texture; scene.environmentIntensity = o.env ?? 1;
    return u;
  }
  function sun(dir, color, intensity, sh) {
    const l = new THREE.DirectionalLight(color, intensity), d = new THREE.Vector3(...dir).normalize();
    if (sh) {
      const c = new THREE.Vector3(...sh.center), dist = sh.dist || 80, sc = l.shadow.camera;
      l.position.copy(c).addScaledVector(d, dist); l.target.position.copy(c); l.castShadow = true;
      sc.left = -sh.size; sc.right = sh.size; sc.top = sh.sizeY ?? sh.size; sc.bottom = -(sh.sizeY ?? sh.size); sc.near = 1; sc.far = dist * 2;
      l.shadow.mapSize.set(sh.map || 2048, sh.map || 2048); l.shadow.bias = sh.bias ?? -.0004; l.shadow.normalBias = sh.nbias ?? .04;
    } else l.position.copy(d);
    scene.add(l, l.target); e.sunDir = d; e.sunCol = new THREE.Color(color).multiplyScalar(intensity);
    return l;
  }
  // a reflective horizontal surface at the water level: open water by default, wet paving when given a map
  function mirror(o = {}) {
    const fog = scene.fog, C = v => new THREE.Color(v), u = {
      tRefl: uRefl, tRip: { value: rippleTex }, tMap: { value: o.map || null }, tMapN: { value: o.mapN || null }, tNoise: { value: noiseTex }, res: uRes, time: { value: 0 }, flow: { value: new THREE.Vector2(...(o.flow || [.012, .007])) },
      strength: { value: o.strength ?? 1 }, f0: { value: o.f0 ?? .03 }, rough: { value: o.rough ?? .5 }, distort: { value: o.distort ?? .03 }, streak: { value: o.streak ?? 3 }, nScale: { value: o.nScale ?? .25 },
      useMap: { value: o.map ? 1 : 0 }, mapScale: { value: o.mapScale ?? 1 }, puddle: { value: o.puddle ?? 0 }, glint: { value: o.glint ?? 0 }, sunK: { value: o.sunK ?? 1 },
      blur: { value: o.blur ?? 0 }, bump: { value: o.mapN ? o.bump ?? 0 : 0 }, band: { value: o.band ?? 0 }, bandCol: { value: new THREE.Vector3(...(o.bandCol || [1, 1, 1])) },
      deep: { value: C(o.deep ?? 0x050d14) }, amb: { value: C(o.amb ?? 0x10151a) }, sunDir: { value: e.sunDir || new THREE.Vector3(0, 1, 0) }, sunCol: { value: e.sunCol || C(0) },
      fogColor: { value: fog ? fog.color : C(0) }, fogDensity: { value: fog ? fog.density : 0 },
      plPos: { value: [0, 1, 2, 3].map(() => new THREE.Vector3(0, -999, 0)) }, plCol: { value: [0, 1, 2, 3].map(() => new THREE.Color(0, 0, 0)) },
    };
    if (u.blur.value > 0 && !reflMips) { reflMips = true; alloc(); }
    const g = new THREE.PlaneGeometry(o.w, o.d); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: MIR_V, fragmentShader: MIR_F }));
    m.position.set(o.x || 0, yw + (o.lift || 0), o.z || 0); m.frustumCulled = false; scene.add(m); mirrors.push(m); timeU.push(u.time);
    m.userData.u = u; return m;
  }
  function points(n, o = {}) {
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    const mat = new THREE.ShaderMaterial({ uniforms: { pscale: uPscale, soft: { value: o.soft ?? 1 } }, vertexShader: PT_V, fragmentShader: PT_F, transparent: true, depthWrite: false, blending: o.add === false ? THREE.NormalBlending : THREE.AdditiveBlending, premultipliedAlpha: true });
    if (o.add === false) { mat.blending = THREE.CustomBlending; mat.blendSrc = THREE.OneFactor; mat.blendDst = THREE.OneMinusSrcAlphaFactor; }
    const p = new THREE.Points(g, mat); p.frustumCulled = false; p.renderOrder = o.order ?? 50; if (o.layer !== 0) p.layers.set(1); scene.add(p);
    return { pos, col, size, obj: p, n, flush() { g.attributes.position.needsUpdate = true; g.attributes.aCol.needsUpdate = true; g.attributes.aSize.needsUpdate = true; } };
  }

  // ---------- cameras ----------
  function setCams(ex, ey) {
    const { w, h, D, near: n, far } = F, y = F.eyeY + ey;
    ez = Math.sqrt(Math.max(D * D * .3, D * D - ex * ex - ey * ey));
    cam.position.set(ex, y, ez); cam.updateMatrixWorld();
    cam.projectionMatrix.makePerspective((-w / 2 - ex) * n / ez, (w / 2 - ex) * n / ez, (h / 2 - y) * n / ez, (-h / 2 - y) * n / ez, n, far);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    if (yw == null) return;
    // the mirrored eye looks through the mirrored window; the image comes out upside down, which the surface shader undoes
    const ry = 2 * yw - y;
    rcam.position.set(ex, ry, ez); rcam.updateMatrixWorld();
    rcam.projectionMatrix.makePerspective((-w / 2 - ex) * n / ez, (w / 2 - ex) * n / ez, (2 * yw + h / 2 - ry) * n / ez, (2 * yw - h / 2 - ry) * n / ez, n, far);
    // oblique near plane at the water surface, so nothing under the water shows up in the reflection
    const pe = rcam.projectionMatrix.elements, cw = ry - yw + .01, qx = pe[8] / pe[0], qy = (1 + pe[9]) / pe[5], qw = (1 + pe[10]) / pe[14], sc = 2 / (qy + cw * qw);
    pe[2] = 0; pe[6] = sc; pe[10] = 1; pe[14] = cw * sc;
    rcam.projectionMatrixInverse.copy(rcam.projectionMatrix).invert();
  }

  function clear() {
    const seen = new Set();
    scene.traverse(o => {
      if (o.geometry) seen.add(o.geometry);
      if (o.isInstancedMesh) o.dispose();
      for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) {
        seen.add(m);
        for (const k in m) { const v = m[k]; if (v && v.isTexture) seen.add(v); }
        if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k].value; if (v && v.isTexture) seen.add(v); }
      }
      if (o.isLight && o.shadow && o.shadow.map) seen.add(o.shadow.map);
    });
    for (const o of seen) if (!persist.has(o) && o !== reflRT.texture && o.dispose) o.dispose();
    for (const o of e.extra) if (o.dispose) o.dispose();
    e.extra.length = 0;
    scene.clear(); scene.fog = null; scene.environment = null;
    if (envRT) { envRT.dispose(); envRT = null; }
    mirrors.length = 0; timeU.length = 0; yw = null; cur = null; e.sunDir = null; e.sunCol = null;
    if (reflMips) { reflMips = false; alloc(); }
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  const e = {
    THREE, renderer, scene, cam, post, TAU, clamp, lerp, sstep, rng, HDR,
    fbm, data, shade, normal, paint, fromCanvas, canvasTex, field, grain, blocks, tiles, glowTex, noiseTex,
    std, M, mesh, inst, merge, roof, hips, sky, sun, mirror, points, extra: [],
    get F() { return F; }, get yw() { return yw; },
    setWater(y) { yw = y; },
    resize,
    // build a scene: def = { frame(aspect) -> { w, h, D, unit, eyeY }, build(engine) -> { update(t, dt, input) } }
    load(def, cssW, cssH) {
      clear();
      F = { eyeY: 0, ...def.frame(cssW / cssH) };
      F.near ??= F.D * .06; F.far ??= F.D * 600; F.aspect = cssW / cssH; F.cssW = cssW; F.cssH = cssH;
      Object.assign(post, {}); post.bloom.value = .1; post.exposure.value = 1; post.vig.value = .45; post.sat.value = 1; post.tint.value.set(1, 1, 1); uPre.thr.value = 1;
      e.bloomThreshold = v => { uPre.thr.value = v; };
      cur = def.build(e) || {};
      renderer.shadowMap.needsUpdate = true; frames = 0; slow = 0;
    },
    // keep the scene but show more or less of it when the window changes size a little
    refit(cssW, cssH) { const k = F.w / F.cssW; F.w = cssW * k; F.h = cssH * k; F.cssW = cssW; F.cssH = cssH; F.aspect = cssW / cssH; },
    // called once per display frame with the time since the last one; lowers the internal resolution on slow phones
    pace(dt) {
      if (opt.fixed || frames < 40) return;
      slow = dt > 1 / 42 ? slow + 1 : Math.max(0, slow - 2);
      if (slow > 70 && q > .5) { q = Math.max(.5, q * .8); slow = 0; alloc(); }
    },
    render(t, dt, input) {
      renderer.info.reset();
      if (!cur || !F) return;
      if (cur.update) cur.update(t, dt, input);
      for (const u of timeU) u.value = t;
      post.time.value = t;
      setCams(input.ex, input.ey);
      if (++frames === 3) renderer.shadowMap.needsUpdate = true;
      if (mirrors.length) {
        for (const m of mirrors) m.visible = false;
        uPscale.value = ez * reflRT.height / F.h;
        renderer.setRenderTarget(reflRT); renderer.render(scene, rcam);
        for (const m of mirrors) m.visible = true;
      }
      uPscale.value = ez * rh / F.h; uRes.value.set(rw, rh);
      renderer.setRenderTarget(sceneRT); renderer.render(scene, cam);
      uPre.t.value = sceneRT.texture; uPre.px.value.set(1 / rw, 1 / rh); blit(mPre, bl[0][0]);
      for (let i = 1; i < 5; i++) { const s = bl[i - 1][0]; uDown.t.value = s.texture; uDown.px.value.set(1 / s.width, 1 / s.height); blit(mDown, bl[i][0]); }
      let prev = bl[4][0];
      for (let i = 3; i >= 0; i--) { uUp.a.value = bl[i][0].texture; uUp.b.value = prev.texture; uUp.px.value.set(1 / prev.width, 1 / prev.height); blit(mUp, bl[i][1]); prev = bl[i][1]; }
      post.tS.value = sceneRT.texture; post.tB.value = prev.texture; blit(mFin, null);
    },
    fonts() { if (cur && cur.fonts) cur.fonts(); },
    info: () => ({ hdr: HDR, msaa: MSAA, q, rw, rh, calls: renderer.info.render.calls, tris: renderer.info.render.triangles }),
  };
  return e;
}
