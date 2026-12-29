/* Courses outside Malaysia. A course file that names a world ("world":"frostbell") gets that place's ground, trees, light and buildings; every other course is untouched.
   Everything is drawn in code from the pictures the game already has: nothing more to download. All places, holes and names are our own.
   Worlds.use(name) switches, Worlds.now is the place on screen or null. */
const Worlds = (() => {
  const T = THREE, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

  /* ---------- one mesh for everything built ---------- */
  function mesher() {
    const P = [], N = [], C = [], c = new T.Color(), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
    const add = (geo, col, x = 0, y = 0, z = 0, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => { const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m.compose(new T.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), new T.Vector3(sx, sy, sz))); const p = g.attributes.position, n = g.attributes.normal; c.set(col); for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(c.r, c.g, c.b); } };
    /* a local frame, so a house can be built round its own middle */
    const at = (x, y, z, ry, k = 1) => { const cs = Math.cos(ry), sn = Math.sin(ry), put = (geo, col, a, b, d, w, h, l, ry2 = 0, rx = 0, rz = 0) => add(geo, col, x + (a * cs + d * sn) * k, y + b * k, z + (-a * sn + d * cs) * k, ry + ry2, w * k, h * k, l * k, rx, rz); return { box: (col, a, b, d, w, h, l, r, rx, rz) => put(BOX, col, a, b, d, w, h, l, r, rx, rz), cyl: (col, a, b, d, w, h, l = w, r, rx, rz) => put(CYL, col, a, b, d, w, h, l, r, rx, rz), cone: (col, a, b, d, w, h, l = w, r, rx, rz) => put(CONE, col, a, b, d, w, h, l, r, rx, rz), ball: (col, a, b, d, w, h, l = w) => put(BALL, col, a, b, d, w, h, l), roof: (col, a, b, d, w, h, l, r) => put(ROOF, col, a, b, d, w, h, l, r), hip: (col, a, b, d, w, h, l, r) => put(HIP, col, a, b, d, w, h, l, r) }; };
    const geometry = () => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g; };
    return { add, at, geometry, mesh() { const o = new T.Mesh(geometry(), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })); o.receiveShadow = true; return o; } };
  }
  const BOX = new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), CYL = new T.CylinderGeometry(1, 1, 1, 18).translate(0, .5, 0), CONE = new T.ConeGeometry(1, 1, 18).translate(0, .5, 0), BALL = new T.SphereGeometry(1, 20, 14);
  const solid = (v, f) => { const g = new T.BufferGeometry(), P = []; for (const q of f) for (let i = 1; i + 1 < q.length; i++) P.push(...v[q[0]], ...v[q[i]], ...v[q[i + 1]]); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; };
  const ROOF = solid([[-.5, 0, -.5], [.5, 0, -.5], [.5, 0, .5], [-.5, 0, .5], [0, 1, -.5], [0, 1, .5]], [[0, 3, 5, 4], [2, 1, 4, 5], [1, 0, 4], [3, 2, 5]]);      // ridge runs along z
  const HIP = solid([[-.5, 0, -.5], [.5, 0, -.5], [.5, 0, .5], [-.5, 0, .5], [-.36, .34, -.36], [.36, .34, -.36], [.36, .34, .36], [-.36, .34, .36], [0, 1, -.16], [0, 1, .16]], [[0, 3, 7, 4], [2, 1, 5, 6], [1, 0, 4, 5], [3, 2, 6, 7], [4, 7, 9, 8], [6, 5, 8, 9], [5, 4, 8], [7, 6, 9]]);      // eaves that sweep out

  const CONE6 = new T.ConeGeometry(1, 1, 6).translate(0, .5, 0);

  /* ---------- plants: leaf cards from the game's own leaf picture, in any colour ---------- */
  const V = (x, y, z) => new T.Vector3(x, y, z);
  function crown(m, R, lobes, count, size, cell, tint, CELL) {
    const tot = lobes.reduce((s, l) => s + l[3] * l[3], 0), mid = V(...[0, 1, 2].map(k => lobes.reduce((s, l) => s + l[k] / lobes.length, 0))), c = new T.Color();
    for (const [x, y, z, r, sy] of lobes) { const n = Math.max(6, Math.round(count * r * r / tot)); for (let i = 0; i < n; i++) {
      const h = 1 - 2 * (i + .5) / n, a = i * 2.399 + R(), s = Math.sqrt(1 - h * h), d = V(Math.cos(a) * s, h, Math.sin(a) * s), k = r * (.5 + R() * .6), p = V(x + d.x * k, y + d.y * k * sy, z + d.z * k), f = d.clone().multiplyScalar(.9).add(V(R() - .5, R() - .5, R() - .5).multiplyScalar(1.5)).normalize(), ax = V(0, 1, 0).cross(f).normalize(), ay = f.clone().cross(ax), roll = R() * 6.283, sz = size * r * (.75 + R() * .5);
      const X = ax.clone().multiplyScalar(Math.cos(roll) * sz).addScaledVector(ay, Math.sin(roll) * sz), Y = ax.clone().multiplyScalar(-Math.sin(roll) * sz).addScaledVector(ay, Math.cos(roll) * sz), j = .8 + R() * .4, u = R();
      m.quad(p, X, Y, CELL[cell], v => V(v[0] - mid.x, (v[1] - mid.y) * 1.3 + .6, v[2] - mid.z).normalize().add(d).normalize(), v => { const e = Math.min(1, Math.hypot((v[0] - x) / r, (v[1] - y) / (r * sy), (v[2] - z) / r)); return tint(c, u, d.y).multiplyScalar(j * (.5 + .5 * e)); }); } }
  }
  const paintLimb = (m, a, b, r0, r1, col, n = 6) => m.limb(a, b, r0, r1, col, col, n, col);

  function spruce(M, CELL, lod, H, seed, snow) {
    const m = M(), R = rng(seed), c = new T.Color(), tiers = lod ? 6 : 11, W = H * .2; paintLimb(m, [0, -.5, 0], [0, H * .3, 0], .24, .17, '#5a4a3c', 6); paintLimb(m, [0, H * .13, 0], [0, H * .97, 0], W * .34, .01, '#35553f', 7);
    for (let i = 0; i < tiers; i++) { const t = i / (tiers - .4), y = H * (.13 + .85 * t), r = W * (1 - t) ** .85 + .16, n = Math.max(4, Math.round((lod ? 5 : 9) * (.45 + .55 * (1 - t)))); for (let k = 0; k < n; k++) { const a = k / n * 6.283 + i * 1.3 + R() * .4, q = r * (.9 + R() * .3), d = V(Math.cos(a), 0, Math.sin(a)), s = V(-d.z, 0, d.x), o = V(d.x * q * .56, y - q * .22, d.z * q * .56), out = d.clone().multiplyScalar(q * .62).add(V(0, -q * .34, 0)), w = s.multiplyScalar(q * (lod ? .8 : .58)), u = R(), white = u < snow; m.quad(o, w, out, CELL.needle, () => V(d.x * .8, .85, d.z * .8).normalize(), v => { const e = clamp(Math.hypot(v[0], v[2]) / q); return white ? c.setRGB(.62, .7, .8).multiplyScalar(.45 + .75 * e) : c.setRGB(.035, .085, .05).lerp(new T.Color(.09, .17, .08), e * (.5 + u * .5)); }); } }
    return m.done();
  }
  const bush = (M, CELL, lod, seed, tint, h = .75) => { const m = M(), R = rng(seed); crown(m, R, [[0, h * .7, 0, 1, h], [.85, h * .5, .4, .75, h], [-.8, h * .5, -.3, .8, h], [.1, h * .45, -.9, .7, h]], lod ? 22 : 80, lod ? .85 : .55, 'broad', tint, CELL); return m.done(); };

  /* a little noise for rocks */
  const hash = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
  const fbm = (x, y, n = 4) => { let a = .5, s = 0; for (let i = 0; i < n; i++) { s += a * noise(x, y); [x, y] = [1.62 * x - 1.18 * y + 7, 1.18 * x + 1.62 * y + 3]; a *= .5; } return s; };
  function round(M, CELL, lod, seed, o) {      // a leafy tree on branches: cherry, maple and friends
    const m = M(), R = rng(seed), L = [], N = o.lobes || 9; paintLimb(m, [0, -.5, 0], [.15, o.fork, .05], o.trunk, o.trunk * .7, o.bark, 8);
    for (let k = 0; k < N; k++) { const a = k * 2.399 + R() * .4, r = o.wide * Math.sqrt((k + .4) / N), y = o.fork + o.rise * (1 - .55 * (r / o.wide) ** 2) + R() * .6; L.push([Math.cos(a) * r, y, Math.sin(a) * r, o.lobe * (.85 + R() * .35), .72]); if (k > 1 && (!lod || k % 3 === 0)) paintLimb(m, [.12, o.fork - .1, .04], [Math.cos(a) * r * .8, y - .3, Math.sin(a) * r * .8], o.trunk * .42, .05, o.bark, 5); }
    crown(m, R, L, lod ? 56 : Real.lite ? 130 : 230, lod ? 1.05 : Real.lite ? .74 : .58, 'broad', o.tint, CELL); return m.done();
  }
  const reeds = (M, CELL, lod, seed, col, h) => { const m = M(), R = rng(seed), c = new T.Color(), n = lod ? 3 : 7; for (let k = 0; k < n; k++) { const a = k * 2.4 + R(), w = .5 + R() * .3, hh = h * (.7 + R() * .5), x = (R() - .5) * 1.1, z = (R() - .5) * 1.1; m.quad(V(x, hh * .5, z), V(Math.cos(a) * w, 0, Math.sin(a) * w), V((R() - .5) * .3, hh * .52, (R() - .5) * .3), CELL.tuft, () => V(0, 1, 0), v => c.set(col).multiplyScalar(.45 + .75 * clamp(v[1] / h))); } return m.done(); };
  function saguaro(M, lod, seed, arms, H) {
    const m = M(), R = rng(seed), n = lod ? 7 : 11, G = '#5f7f48', r = .27; paintLimb(m, [0, -.4, 0], [0, H - .2, 0], r, r * .95, G, n); paintLimb(m, [0, H - .2, 0], [0, H + .1, 0], r * .95, .06, G, n);
    for (let k = 0; k < arms; k++) { const a = k * 2.6 + R(), y = H * (.36 + .16 * R()), o = .75 + R() * .3, x = Math.cos(a) * o, z = Math.sin(a) * o, u = H * (.24 + R() * .2); paintLimb(m, [0, y, 0], [x, y + .22, z], .17, .19, G, n); paintLimb(m, [x, y + .1, z], [x, y + u, z], .19, .18, G, n); paintLimb(m, [x, y + u, z], [x, y + u + .2, z], .18, .04, G, n); }
    return m.done();
  }
  function niwaki(M, CELL, lod, seed) { const m = M(), R = rng(seed), L = [], b = '#5a463a'; let p = [0, -.4, 0]; for (let i = 1; i <= 5; i++) { const q = [Math.sin(i * 1.5) * .7, i * 1.15, Math.cos(i * 1.9) * .4]; paintLimb(m, p, q, .3 - i * .04, .27 - i * .04, b, 6); p = q; if (i > 1) for (const s of i < 5 ? [0, 1] : [0]) { const a = i * 2 + s * 2.9, r = i < 5 ? 2.5 - i * .34 : 0, e = [q[0] + Math.cos(a) * r, q[1] + .35, q[2] + Math.sin(a) * r]; paintLimb(m, q, e, .1, .05, b, 4); L.push([...e, i < 5 ? 1.35 : 1.2, .36]); } } crown(m, R, L, lod ? 44 : Real.lite ? 110 : 170, lod ? .95 : Real.lite ? .75 : .62, 'needle', (c, u) => c.setRGB(.035, .09, .035).lerp(new T.Color(.1, .19, .06), u), CELL); return m.done(); }
  /* a boulder, in the same clothes as the trees so that it is drawn, shaded and bumped into like one */
  function boulder(CELL, lod, seed, lo, hi) {
    const g = new T.IcosahedronGeometry(1, lod ? 1 : 3), p = g.attributes.position, n = p.count, C = [], U = [], [u0, v0, u1, v1] = CELL.bark, a = new T.Color(lo), b = new T.Color(hi), c = new T.Color();
    for (let i = 0; i < n; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .72 + .55 * fbm(x * 1.3 + seed, y * 1.3 + z * 1.7 + 9, 3); p.setXYZ(i, x * k, y * k * .8 + .3, z * k * 1.15); c.copy(a).lerp(b, clamp(.35 + y * .4 + (noise(x * 4 + seed, y * 6 + z * 3) - .5))); C.push(c.r, c.g, c.b); U.push(mix(u0, u1, .2 + .6 * noise(x * 3, z * 3)), mix(v0, v1, .2 + .6 * noise(y * 3, x * 3 + 5))); }
    g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g;
  }
  const WING = solid([[0, 0, -.25], [0, 0, .25], [.75, .18, .16], [.75, .18, -.2], [1.6, .02, .3]], [[0, 1, 2, 3], [3, 2, 4]]);

  const W = {};
  /* ---------- snow mountains ---------- */
  const HUTS = [[-46, 474, .5, 1.25], [-78, 492, .9, 1], [-14, 482, .1, 1.1], [-50, 516, .3, 1], [-104, 470, 1.1, 1], [18, 512, -.3, 1.15], [-92, 524, .6, 1.05], [-20, 536, .1, 1], [52, 492, -.6, 1], [-300, 210, .9, 1.1], [-326, 186, .6, 1], [-60, -560, 1.7, 1.1], [-20, -580, 1.5, 1], [470, -230, -.8, 1.1], [492, -200, -.5, 1], [470, 380, -.9, 1.1]];      // x, z, turn, size
  W.frostbell = {
    /* light: what differs from the usual morning and evening. fog is how thin the haze is, sunAt where the sun stands seen from the tee */
    light: { day: { haze: [.50, .66, .88], above: '#c3d8fa', below: '#8d99a6', fill: 1.75, power: 4.4, high: 34, exposure: 1.18 }, eve: { haze: [.80, .66, .62], above: '#b9c4e0', below: '#8f8f9c', fill: 1.75, power: 3.6, exposure: 1.4 } },
    fog: -.00056, sunAt: 2.25, sky: 'c=mix(c,c*vec3(.92,1.,1.12),.8);', water: 'vec3(.02,.17,.19),vec3(.03,.24,.25)', grass: 'vec3(.98,1.05,.98)', sand: 'vec3(1.1,1.12,1.16)', blade: [.8, .95, .75], bump: '26.', bumpAt: '.012', base: '#2a3a16', want: .8, snow: 1, lake: 'vec3(.025,.2,.22)',
    ground: `vec3 wildC(vec3 p,float ny,float dd){float n=nn(p.xz*.07)*.45+nn(p.xz*.27)*.33+nn(p.xz*1.3)*.22;float up=smoothstep(40.,330.,p.y);
vec3 g=mix(vec3(.060,.082,.026),vec3(.125,.105,.045),nn(p.xz*.06+4.))*(.6+.8*nn(p.xz*2.1));float f=fbm(vec2(p.x+p.z*.6,p.y*2.4)*.013),f2=fbm(p.xz*.05);vec3 rock=mix(vec3(.060,.068,.085),vec3(.20,.195,.19),f*1.2)*(.6+.7*f2);
float wood=(1.-smoothstep(330.,560.,p.y+140.*nn(p.xz*.008)))*smoothstep(60.,130.,p.y);vec3 c=mix(rock,g,smoothstep(.7,.86,ny)*(1.-up));c=mix(c,vec3(.022,.042,.030)*(.5+1.*nn(p.xz*.09)),wood*.85*smoothstep(.45,.6,ny));
float s=smoothstep(.47,.56,n+.4*up)*(1.-.75*wood)*smoothstep(.55,.78,ny+.16*f+.1*up);return mix(c,vec3(.55,.63,.75)*(.86+.2*nn(p.xz*.6)),s);}`,
    /* spruces of three sizes, a small one, a snowy bush and one more */
    kinds: q => q < .5 ? 0 : q < .82 ? 1 : q < .92 ? 2 : 4, spread: [2.3, 1.7, 1.2, 1.6, 1.1, 2], tall: [9, 7, 4, 5.6, .8, 7.6],
    trunk: [.24, .22, .2, .22, 0, .24], high: [1.9, 1.4, .9, 1.2, 0, 1.6], mid: [5.6, 4.1, 2.6, 3.4, .6, 4.8], wide: [2, 1.5, 1, 1.3, 1.3, 1.8], deep: [4.8, 3.5, 2.2, 2.9, .8, 4], thick: [.36, .36, .36, .36, .8, .36],
    trees: (M, C, lod) => [spruce(M, C, lod, 13, 1, .3), spruce(M, C, lod, 9.5, 2, .36), spruce(M, C, lod, 6, 3, .45), spruce(M, C, lod, 8, 4, .4), bush(M, C, lod, 5, (c, u) => u < .4 ? c.setRGB(.6, .68, .78) : c.setRGB(.06, .1, .05)), spruce(M, C, lod, 11, 6, .4)],
    lump() { const m = mesher(), R = rng(8); for (let k = 0; k < 8; k++) { const a = k * 2.4, r = .85 * Math.sqrt(k / 8), h = 1.3 + R() * .7; m.add(CONE6, k % 5 ? '#1f3a29' : '#5f7a78', Math.cos(a) * r, -.1, Math.sin(a) * r, R() * 3, .26, h, .26); } return m.geometry(); }, tint: q => [.6 + q * .5, .65 + q * .45, .7 + q * .4],
    /* no trees inside the houses */
    clear: t => !HUTS.some(h => Math.hypot(t.x - h[0], t.z - h[1]) < 15 * h[3]) && Math.hypot(t.x - 14, t.z - 462) > 14 && !(t.x > -110 && t.x < 60 && t.z > 428 && t.z < 470 && t.r > 1.6),      // and the village can be seen from the ninth
   
    /* the village by the first tee, huts up the valley and the cable car. x.y(x, z) is the ground, x.block() makes a wall the ball bounces off */
    props(x) {
      const m = mesher(), R = rng(4), wood = ['#6b3f22', '#7d4c2a', '#5a3520'];
      const chalet = (X, Z, r, k) => { x.block(X, Z, r, 9.6 * k, 11.6 * k, 9 * k); const b = m.at(X, x.y(X, Z) - .4, Z, r, k); b.box('#d9d2c4', 0, 0, 0, 9, 3, 11); b.box(wood[R() * 3 | 0], 0, 3, 0, 9.4, 3.2, 11.4); b.roof(wood[1], 0, 6.2, 0, 9.4, 3.2, 11.4); b.box(wood[2], 0, 3.1, 6.4, 9.4, .25, 1.6); b.box(wood[2], 0, 4.1, 7.1, 9.4, .16, .12); for (let i = -4; i <= 4; i++) b.box(wood[2], i * 1.1, 3.3, 7.1, .12, .9, .1); for (const s of [-1, 1]) { b.box('#eef3f8', s * 3.25, 6.35, 0, 7.6, .55, 14, 0, 0, -s * .61); for (const w of [-2.8, 0, 2.8]) { b.box('#fff3cf', w, 4, s * 5.72, 1.2, 1.3, .12); b.box('#c0392b', w, 3.7, s * 5.8, 1.6, .28, .3); b.box('#ffeec0', w, 1, s * 5.52, 1.2, 1.2, .1); } for (const w of [-3, 0, 3]) b.box('#fff3cf', s * 4.72, 4, w, .12, 1.3, 1.2); } b.box('#8b8680', 2, 7, -2, 1, 3.6, 1); b.box('#eef3f8', 2, 10.6, -2, 1.2, .3, 1.2); };
      for (const h of HUTS) chalet(...h);
      { const X = 14, Z = 462; x.block(X, Z, .4, 6, 6, 26); const b = m.at(X, x.y(X, Z) - .5, Z, .4, 1.15); b.box('#d6cfc2', 0, 0, 0, 5, 17, 5); b.box('#6b3f22', 0, 17, 0, 5.6, .5, 5.6); for (const s of [-1, 1]) for (const t of [-1, 1]) b.box('#6b3f22', s * 2.3, 17.5, t * 2.3, .6, 3.4, .6); b.ball('#d6a640', 0, 19.2, 0, 1.1, 1.2); b.hip('#5d7f8c', 0, 20.8, 0, 7, 8, 7); b.cyl('#eee6cf', 0, 12.5, 2.46, 1.7, .2, 1.7, 0, 1.5708); }
      const line = [[-130, 500], [-330, 420], [-560, 330], [-900, 210], [-1420, 40]], tops = []; for (const [X, Z] of line) { const b = m.at(X, x.y(X, Z) - 1, Z, 1.2); b.cyl('#7d868c', 0, 0, 0, .8, 26); b.box('#7d868c', 0, 25, 0, 9, .8, .8); tops.push([X, x.y(X, Z) + 25, Z]); }
      for (let i = 0; i + 1 < tops.length; i++) { const a = tops[i], b = tops[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), yaw = Math.atan2(b[0] - a[0], b[2] - a[2]), pit = -Math.asin((b[1] - a[1]) / l); for (const s of [-4, 4]) { m.add(BOX, '#30363a', a[0] + Math.cos(yaw) * s, a[1], a[2] - Math.sin(yaw) * s, yaw, .14, .14, 2 * l, pit, 0); for (let t = s > 0 ? .2 : .45; t < 1; t += .5) { const q = m.at(mix(a[0], b[0], t) + Math.cos(yaw) * s, mix(a[1], b[1], t) - 6, mix(a[2], b[2], t) - Math.sin(yaw) * s, yaw, 1.5); q.box('#d8202c', 0, 0, 0, 2.4, 1.2, 3); q.box('#2b3b46', 0, 1.2, 0, 2.3, 1, 2.9); q.box('#d8202c', 0, 2.2, 0, 2.4, .3, 3); q.box('#30363a', 0, 2.5, 0, .15, 1.5, .15); } } }
      return m.mesh();
    }
  };

  /* ---------- red desert ---------- */
  const ARCH = [[-470, -262, .75, 1], [-172, 474, 1.45, .9]];      // x, z, turn, size
  W.ember = {
    light: { day: { haze: [.72, .62, .56], above: '#c2d2ee', below: '#a0603a', fill: 1.55, power: 4.3, high: 38, exposure: 1.2 }, eve: { haze: [.80, .56, .42], above: '#c4c0c6', below: '#a0603a', fill: 1.7, power: 4.1, high: 24, exposure: 1.36 } },
    fog: -.00054, sunAt: -2.0, sky: 'c=mix(c,c*vec3(1.02,.98,.98),.8);', water: 'vec3(.02,.09,.10),vec3(.03,.13,.13)', lake: 'vec3(.03,.13,.14)', grass: 'vec3(.96,1.10,.62)', sand: 'vec3(1.12,1.04,.98)', blade: null, lump: null, bump: '7.', bumpAt: '.03', base: '#2a3a16', map: '#8a4326', want: .85,
    ground: `vec3 wildC(vec3 p,float ny,float dd){float n=nn(p.xz*.08)*.5+nn(p.xz*.5)*.3+nn(p.xz*2.3)*.2;vec3 s=mix(vec3(.40,.165,.075),vec3(.56,.29,.15),n)*(.72+.5*nn(p.xz*5.));s=mix(s,vec3(.26,.10,.05),smoothstep(.6,.8,nn(p.xz*.031+3.))*.55);s=mix(s,vec3(.17,.16,.075),smoothstep(.62,.72,nn(p.xz*.19+8.))*.6*smoothstep(.9,.97,ny));
float y=p.y+7.*nn(p.xz*.012)+1.3*nn(p.xz*.07);float b=nn(vec2(y*.11,3.)),b2=nn(vec2(y*.42,9.));vec3 r=mix(vec3(.33,.095,.045),vec3(.55,.24,.12),b);r=mix(r,vec3(.68,.44,.29),smoothstep(.68,.8,b2)*.7);r*=.62+.6*nn(vec2((p.x-p.z)*.09,y*.05))+.18*b2;return mix(r,s,smoothstep(.72,.9,ny));}`,
    /* two cactuses, a grey bush, a yellow tree, a green bush and a boulder */
    kinds: q => q < .16 ? 0 : q < .3 ? 1 : q < .52 ? 2 : q < .62 ? 3 : q < .86 ? 4 : 5, spread: [.55, .3, 1, 2.6, 1, 1.1], tall: [4.5, 3, .5, 3, .5, .8],
    trunk: [.32, .3, 0, .18, 0, 1], high: [6.4, 4.2, 0, 1.6, 0, 1.05], mid: [3, 2, .5, 3.2, .5, .5], wide: [.9, .7, 1.2, 2.6, 1.2, .1], deep: [1.6, 1, .6, 1.5, .7, .1], thick: [.4, .4, .5, .2, .7, 0],
    trees: (M, C, lod) => [saguaro(M, lod, 1, 3, 6.4), saguaro(M, lod, 2, 1, 4.2), bush(M, C, lod, 3, (c, u) => c.setRGB(.19, .21, .13).lerp(new T.Color(.30, .27, .13), u), .6), round(M, C, lod, 4, { fork: 1.2, trunk: .16, wide: 2, rise: 2, lobe: 1.25, bark: '#77824a', lobes: 7, tint: (c, u) => c.setRGB(.17, .21, .05).lerp(new T.Color(.42, .37, .06), u) }), bush(M, C, lod, 5, (c, u) => c.setRGB(.13, .17, .08).lerp(new T.Color(.24, .24, .11), u), .7), boulder(C, lod, 6, '#5a2513', '#c4703f')],
    tint: q => [1, 1, 1], clear: t => t.y < 34 && !ARCH.some(a => Math.hypot(t.x - a[0], t.z - a[1]) < 42),
    /* stone arches and balloons */
    props(x) {
      const P = [], N = [];
      for (const [ax, az, turn, k] of ARCH) {
        const cs = Math.cos(turn), sn = Math.sin(turn), pts = [], mid = t => V(-Math.cos(Math.PI * t) * 31, Math.sin(Math.PI * t) ** .72 * 41, 5 * Math.sin(t * 5)); for (let i = 0; i <= 40; i++) pts.push(mid(i / 40)); const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts), Real.lite ? 56 : 90, 9, Real.lite ? 12 : 18, false), p = g.attributes.position, q = V(), ring = Real.lite ? 13 : 19, long = Real.lite ? 56 : 90, y0 = Math.min(x.y(ax - 31 * k * cs, az + 31 * k * sn), x.y(ax + 31 * k * cs, az - 31 * k * sn)) - 4;
        for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); const t = Math.floor(i / ring) / long, c = mid(t), n = .72 + .62 * fbm(q.x * .09 + 4, q.y * .16 + q.z * .09, 4), step = 1 + .07 * Math.sin(q.y * 1.1); q.sub(c).multiplyScalar((1.55 - Math.sin(Math.PI * t) * .85) * n * step).add(c); p.setXYZ(i, ax + (q.x * cs + q.z * sn) * k, y0 + q.y * k, az + (-q.x * sn + q.z * cs) * k); }
        g.computeVertexNormals(); const h = g.toNonIndexed(); P.push(...h.attributes.position.array); N.push(...h.attributes.normal.array); for (const s of [-31, 31]) x.block(ax + s * cs * k, az - s * sn * k, turn, 20 * k, 20 * k, 24 * k);
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(P.length).fill(1), 3)); const o = new T.Mesh(g, x.rock()); o.receiveShadow = true;
      const m = mesher(); for (const [X, Y, Z, k, cols] of [[-300, 118, -640, 1.25, ['#d8202c', '#ffd166', '#fff6e0']], [190, 150, -760, 1.35, ['#1f8a8a', '#fff6e0', '#f4a340']], [560, 104, -300, 1.05, ['#7b3fa0', '#f4a340', '#fff6e0']], [-560, 140, 260, 1.2, ['#1f6fb0', '#fff6e0', '#d8202c']], [-330, 95, 620, 1, ['#f4a340', '#d8202c', '#fff6e0']], [620, 130, 420, 1.2, ['#2f8f4e', '#ffd166', '#fff6e0']], [330, 165, 700, 1.3, ['#d8202c', '#fff6e0', '#1f8a8a']]]) { const n = 16; for (let i = 0; i < n; i++) m.add(new T.SphereGeometry(12, 3, 14, i / n * 6.2832, 6.2832 / n, 0, 2.25), cols[i % 3], X, Y, Z, 0, k, k * 1.12, k); m.add(new T.CylinderGeometry(9.4, 2.2, 8.4, 16, 1, true), cols[0], X, Y - 12.9 * k, Z, 0, k, k, k); const b = m.at(X, Y - 23 * k, Z, 0, k); b.box('#6b4526', 0, 0, 0, 2.6, 2, 2.6); for (const s of [-1, 1]) for (const t of [-1, 1]) b.box('#3a2a1a', s * 1.1, 2, t * 1.1, .1, 4.4, .1); }
      const sky = m.mesh(); sky.userData.sky = 1; return [o, sky];
    }
  };

  /* ---------- windy coast ---------- */
  const shore = z => 288 + 22 * Math.sin(z / 95 + .8) + 9 * Math.sin(z / 41) - 165 * Math.exp(-(((z + 36) / 42) ** 4)) + 92 * Math.exp(-(((z - 318) / 52) ** 2)) + 60 * Math.exp(-(((z + 330) / 60) ** 2));      // where the land ends, as in the course file
  const COTS = [[292, 296, 1.2, 1.1], [284, 334, .7, 1], [-330, 20, .4, 1.1], [-352, 52, 1.1, 1], [-300, 470, .8, 1.1], [20, -600, .2, 1.1], [-14, -612, 1.3, 1], [300, -300, 1.4, 1]];
  W.stormgull = {
    light: { day: { haze: [.60, .69, .78], above: '#c9d6e6', below: '#7d7450', fill: 1.9, power: 3.7, high: 36, exposure: 1.28 }, eve: { haze: [.56, .62, .68], above: '#c9d2da', below: '#7d7450', fill: 2.1, power: 2.9, sun: '#ffe2b8', high: 26, exposure: 1.5 } },
    fog: -.00046, sunAt: 1.9, sea: 1, sky: 'float gy=dot(c,vec3(.3,.55,.15));c=mix(vec3(gy),c,.42)*vec3(.80,.90,1.02);', water: 'vec3(.020,.075,.095),vec3(.035,.125,.14)', lake: 'vec3(.028,.10,.12)', grass: 'vec3(1.12,1.04,.82)', sand: 'vec3(1.05,1.05,1.05)', blade: [2.3, 1.55, .8], lump: null, bump: '2.2', bumpAt: '.09', base: '#2a3a16', map: '#6b6a34', want: 2,
    ground: `vec3 wildC(vec3 p,float ny,float dd){float a=nn(p.xz*.055+2.),b=nn(p.xz*.4),e=nn(p.xz*2.7);vec3 g=mix(vec3(.30,.215,.085),vec3(.42,.33,.15),b)*(.55+.8*e);g=mix(g,vec3(.11,.14,.045)*(.6+.8*e),smoothstep(.42,.72,a));g=mix(g,vec3(.17,.075,.12)*(.6+.8*e),smoothstep(.62,.74,nn(p.xz*.09+31.))*.75);g=mix(g,vec3(.12,.17,.06),smoothstep(260.,700.,-p.x)*.6);
float f=fbm(vec2((p.x+p.z)*.10,p.y*.42));vec3 r=mix(vec3(.045,.045,.045),vec3(.20,.185,.16),f*1.15);r=mix(r,vec3(.10,.115,.045),smoothstep(.62,.8,nn(p.xz*.3+p.y*.2))*.5);vec3 c=mix(r,g,smoothstep(.68,.84,ny));
c=mix(c,vec3(.035,.036,.034),1.-smoothstep(1.2,3.2,p.y));float fo=nn(p.xz*.5)*.6+nn(p.xz*1.7)*.4;return mix(c,vec3(.75,.8,.82),(1.-smoothstep(.5,2.1,p.y))*smoothstep(.36,.56,fo));}`,
    /* yellow gorse, tall grass, heather and more grass */
    kinds: q => q < .12 ? 0 : q < .74 ? 1 : q < .82 ? 2 : q < .86 ? 3 : q < .93 ? 4 : 5, spread: [1.1, .4, .8, 1, 1, .6], tall: [.6, .3, .3, .5, .5, .4],
    trunk: [0, 0, 0, 0, 0, 0], high: [0, 0, 0, 0, 0, 0], mid: [.6, .3, .3, .5, .55, .4], wide: [1.3, .5, 1.1, 1.2, 1.2, .5], deep: [.7, .3, .4, .6, .7, .4], thick: [.8, .1, .5, .7, .8, .1],
    trees: (M, C, lod) => [bush(M, C, lod, 1, (c, u) => u < .55 ? c.setRGB(.78, .52, .02) : c.setRGB(.09, .13, .03), .8), reeds(M, C, lod, 2, '#d8b970', .8), bush(M, C, lod, 3, (c, u) => c.setRGB(.26, .09, .2).lerp(new T.Color(.13, .12, .07), u), .4), bush(M, C, lod, 4, c => c.setRGB(.1, .13, .04)), bush(M, C, lod, 5, (c, u) => u < .3 ? c.setRGB(.7, .48, .03) : c.setRGB(.1, .15, .04), .75), reeds(M, C, lod, 6, '#c9a860', 1)],
    tint: q => [1, 1, 1], clear: t => t.y > 9 && t.x < shore(t.z) - 9 && !COTS.some(h => Math.hypot(t.x - h[0], t.z - h[1]) < 11),
    /* a lighthouse on each headland, cottages, an old tower, stone walls, boats and gulls */
    props(x) {
      const m = mesher(), R = rng(3);
      for (const [X, Z, a, b] of [[352, 318, '#c8372f', '#f3f0e8'], [318, -334, '#23303a', '#f3f0e8']]) {
        x.block(X, Z, 0, 9, 9, 40); const y = x.y(X, Z) - 1, l = m.at(X, y, Z, .3, 1.15), seg = 6, t = seg * 5.4; for (let i = 0; i < seg; i++) m.add(new T.CylinderGeometry(4.3 - (i + 1) * .3, 4.3 - i * .3, 5.4, 24).translate(0, 2.7, 0), i % 2 ? a : b, X, y + i * 5.4 * 1.15, Z, 0, 1.15, 1.15, 1.15);
        l.cyl('#2b3338', 0, t, 0, 3.6, .5); for (let i = 0; i < 14; i++) l.box('#2b3338', Math.cos(i * .449) * 3.4, t + .5, Math.sin(i * .449) * 3.4, .12, 1.2, .12); l.cyl('#2b3338', 0, t + 1.6, 0, 3.5, .12); l.cyl('#ffe9ad', 0, t + .5, 0, 1.9, 3); l.cone(a, 0, t + 3.5, 0, 2.5, 2); for (const h of [4, 14, 24]) l.box('#26313a', .2, h, 3.9 - h * .055, .9, 1.6, .4);
      }
      for (const [X, Z, r, k] of COTS) { x.block(X, Z, r, 7 * k, 12.6 * k, 7 * k); const q = m.at(X, x.y(X, Z) - .6, Z, r, k); q.box('#efece3', 0, 0, 0, 6.4, 3.4, 12); q.roof('#4a5258', 0, 3.4, 0, 7, 3, 12.6); for (const s of [-5.2, 5.2]) q.box('#cfc8ba', 0, 5.2, s, 1.2, 2.4, 1); for (const w of [-4, -1.4, 4]) for (const s of [-1, 1]) q.box('#2b3a44', s * 3.2, 1.2, w, .14, 1.3, 1); q.box('#24506b', 3.22, 0, 1.6, .14, 2.3, 1.1); }
      { const X = -330, Z = -250, Y = x.y(X, Z) - 1, r = 9; for (let i = 0; i < 32; i++) { const a = i / 32 * 6.283, h = 15 * (.35 + .65 * Math.abs(Math.sin(a * .5 + .5))) + R() * 1.6; if (i === 5 || i === 6) continue; for (let y0 = 0; y0 < h; y0 += 1.4) m.add(BOX, ['#8b8577', '#7a7568', '#9a9484'][R() * 3 | 0], X + Math.cos(a) * r, Y + y0, Z + Math.sin(a) * r, -a + (R() - .5) * .08, 1.6, 1.38, 1.9); } }
      for (const [X0, z0, z1, w] of [[-262, -80, -420, 60], [-250, 380, 90, 70], [-40, 380, 150, 55]]) for (let z = z0; z > z1; z -= 2.2) { const X = X0 - 9 * Math.sin(z / w), Y = x.y(X, z); if (Math.abs((z % 90) + 40) < 4) continue; m.add(BOX, ['#87816f', '#777262', '#969080'][R() * 3 | 0], X, Y - .3, z, R() * .2 - .1, .7, 1.3 + R() * .2, 2.3); }
      for (const [X, Z, r, c] of [[470, 60, .5, '#c8372f'], [430, -190, 2.1, '#1f5f8a'], [560, 420, 1.2, '#2f7a4e'], [520, -480, .2, '#d9a520']]) { const b = m.at(X, -.5, Z, r, 1.5); b.box(c, 0, 0, 0, 3, 1.6, 8); b.box('#f3f0e8', 0, 1.6, -1.6, 2, 2.2, 2.4); b.box('#26313a', 0, 2.5, -1.6, 2.1, .7, 2); b.box('#d8d2c2', 0, 1.6, 2.4, 2.4, .2, 2.4); b.cyl('#6b4a33', 0, 1.6, 1, .09, 5); }
      const o = m.mesh(), g = mesher(); for (let i = 0; i < 26; i++) { const Z = -440 + i * 34 + R() * 20, X = shore(Z) - 20 + R() * 90, Y = 30 + R() * 30, a = R() * 6, k = .8 + R() * .5, d = .25 + R() * .3; for (const s of [-1, 1]) g.add(WING, '#fbfbf8', X, Y, Z, a, s * k, k, k, 0, s * d); g.add(CONE6, '#ffffff', X, Y, Z - .5 * k, 0, .14 * k, 1.1 * k, .14 * k, 1.5708); }
      const sky = g.mesh(); sky.userData.sky = 1; return [o, sky];
    }
  };

  /* ---------- blossom garden ---------- */
  const TEA = [[92, 352, -.5, 1.05], [-60, 318, .7, .85], [-306, -8, 1, 1], [372, -330, -.6, 1]], KEEP = [60, -640], KOI = [20, 345];
  W.hanakaze = {
    light: { day: { haze: [.62, .70, .84], above: '#cfdcf6', below: '#8a7a68', fill: 1.85, power: 4.2, high: 36, exposure: 1.24 }, eve: { haze: [.84, .64, .62], above: '#d2c4d6', below: '#8a6a5c', fill: 1.9, power: 3.5, high: 20, exposure: 1.44 } },
    fog: -.000558, sunAt: -2.2, sky: 'c=mix(c,vec3(.62,.72,.92),.22);', water: 'vec3(.020,.075,.060),vec3(.03,.11,.08)', lake: 'vec3(.025,.095,.075)', grass: 'vec3(1.08,1.12,.86)', sand: 'vec3(1.12,1.12,1.12)', blade: [.9, 1.1, .7], bump: '6.', bumpAt: '.02', base: '#2a3a16', want: .62,
    ground: `vec3 wildC(vec3 p,float ny,float dd){float a=nn(p.xz*.06),b=nn(p.xz*.5),e=nn(p.xz*2.9);vec3 g=mix(vec3(.055,.095,.022),vec3(.115,.155,.04),b)*(.6+.8*e);float near=1.-smoothstep(600.,840.,length(p.xz-vec2(60.,-20.)));float pe=smoothstep(.5,.72,nn(p.xz*.075+5.))*(.45+.55*smoothstep(.35,.7,nn(p.xz*3.7)));g=mix(g,vec3(.82,.44,.52),pe*.72*near);
vec3 w=mix(vec3(.030,.058,.018),vec3(.075,.115,.032),nn(p.xz*.03))*(.55+.9*nn(p.xz*.11));w=mix(w,vec3(.44,.22,.27)*(.6+.8*nn(p.xz*.11)),smoothstep(.62,.72,nn(p.xz*.013+7.))*.75);vec3 c=mix(w,g,near);
float v=length(p.xz-vec2(700.,-7200.));float cone=1.-smoothstep(3600.,5200.,v);vec3 l=mix(vec3(.085,.090,.125),vec3(.15,.135,.155),fbm(p.xz*.004));float at=atan(p.x-700.,p.z+7200.);float sn=smoothstep(-90.,130.,p.y-1060.+520.*(nn(vec2(at*9.,2.))-.5)+260.*(nn(vec2(at*31.,5.))-.5));c=mix(c,mix(l,vec3(.60,.66,.76),sn),cone*smoothstep(200.,520.,p.y));return c;}`,
    /* pink cherry, cloud pine, green maple, cedar, azalea and pale cherry */
    kinds: q => q < .4 ? 0 : q < .5 ? 1 : q < .62 ? 2 : q < .68 ? 3 : q < .82 ? 4 : 5, spread: [4, 3, 3, 2, 1, 3], tall: [5.4, 5.6, 6, 6.6, .7, 5],
    trunk: [.3, .3, .24, .22, 0, .26], high: [1.9, 5.5, 2.4, 1.5, 0, 1.7], mid: [4.3, 4, 5, 4.4, .6, 3.7], wide: [4.2, 2.4, 3.4, 1.6, 1.3, 3.4], deep: [1.9, 2, 2.2, 3.8, .8, 1.7], thick: [.2, .16, .22, .34, .8, .2],
    trees: (M, C, lod) => { const pink = (c, u) => c.setRGB(.78, .34, .46).lerp(new T.Color(.95, .66, .72), u), green = (c, u) => c.setRGB(.07, .13, .03).lerp(new T.Color(.2, .28, .06), u); return [round(M, C, lod, 1, { fork: 1.9, trunk: .3, wide: 3.3, rise: 3, lobe: 1.7, bark: '#4a3a36', lobes: 11, tint: pink }), niwaki(M, C, lod, 2), round(M, C, lod, 3, { fork: 2.4, trunk: .24, wide: 2.5, rise: 3.8, lobe: 1.6, bark: '#5a4c40', tint: green }), spruce(M, C, lod, 10, 4, 0), bush(M, C, lod, 5, (c, u) => u < .5 ? c.setRGB(.62, .10, .26) : c.setRGB(.07, .14, .04), .7), round(M, C, lod, 6, { fork: 1.7, trunk: .24, wide: 2.6, rise: 2.4, lobe: 1.5, bark: '#4a3a36', tint: (c, u) => c.setRGB(.95, .72, .76).lerp(new T.Color(1, .9, .9), u) })]; },
    lump: () => Scenery.canopy(1), tint: q => q * 13 % 1 < .3 ? [4.6 + q * 1.6, 1.45 + q * .5, 10 + q * 3] : [.45 + q * .35, .5 + q * .3, .45 + q * .3],
    clear: t => !TEA.some(h => Math.hypot(t.x - h[0], t.z - h[1]) < 17) && Math.hypot(t.x - KEEP[0], t.z - KEEP[1]) > 46 && !(Math.abs(t.x - KOI[0]) < 78 && Math.abs(t.z - KOI[1]) < 44) && Math.hypot(t.x + 92, t.z + 10) > 42 && Math.hypot(t.x - 318, t.z + 20) > 34,
    /* a red bridge, tea houses, stone lanterns and a castle on its hill */
    props(x) {
      const m = mesher();
      { const [X, Z] = KOI, n = 26, L = 78, a0 = 1.5708 * .86, y = x.y(X, Z) + 1, b = m.at(X, y - .3, Z, a0), h = t => 7.2 * Math.sin(Math.PI * t) ** 1.05 + 1.5;
        for (let i = 0; i < n; i++) { const t = (i + .5) / n, a = -L / 2 + L * t, sl = Math.atan2(h((i + 1) / n) - h(i / n), L / n); b.box('#7a4a2c', a, h(t), 0, L / n + .25, .28, 4.4, 0, 0, sl); for (const s of [-1, 1]) { b.box('#c5281c', a, h(t) - .5, s * 2.2, L / n + .3, .6, .35, 0, 0, sl); b.box('#c5281c', a, h(t) + 1.55, s * 2.2, L / n + .3, .24, .3, 0, 0, sl); b.box('#c5281c', a, h(t) + .95, s * 2.2, L / n + .3, .14, .16, 0, 0, sl); if (i % 3 === 1) { b.box('#c5281c', a, h(t) - .2, s * 2.2, .34, 2.3, .34); b.cone('#2c2a28', a, h(t) + 2.1, s * 2.2, .3, .5); } } if (i % 6 === 3) for (const s of [-1, 1]) b.cyl('#a02318', a, -3, s * 1.8, .3, h(t) + 3); } }
      const roof = (b, y, w, h, l) => { b.box('#e9e2d2', 0, y - .35, 0, w * .96, .35, l * .96); b.hip('#39434a', 0, y, 0, w, h, l); };
      for (const [X, Z, r, k] of TEA) { x.block(X, Z, r, 15 * k, 11 * k, 9 * k); const b = m.at(X, x.y(X, Z) - .3, Z, r, k); b.box('#8a8478', 0, 0, 0, 15, .8, 11); b.box('#6b4a33', 0, .8, 0, 13.6, .4, 9.8); b.box('#f1e9d6', 0, 1.2, 0, 11, 3.3, 7.4); for (let i = -5; i <= 5; i++) for (const s of [-1, 1]) b.box('#4a3021', i * 1.1, 1.2, s * 3.76, .16, 3.3, .1); for (const s of [-1, 1]) { b.box('#4a3021', 0, 2.4, s * 3.78, 11, .12, .1); for (let i = -2; i <= 2; i++) b.box('#5a3a28', i * 3.1, 1, s * 4.6, .3, 3.6, .3); } b.hip('#39434a', 0, 4.4, 0, 17.6, 3.6, 13); b.box('#f1e9d6', 0, 6.4, 0, 6.6, 1.8, 4.2); b.hip('#39434a', 0, 8, 0, 11, 3.4, 8); b.box('#2b3338', 0, 11.1, 0, .6, .5, 3.4); }
      { const [X, Z] = KEEP, b = m.at(X, x.y(X, Z) - 4, Z, .35, 1.25); m.add(new T.CylinderGeometry(16, 23, 14, 4, 1).rotateY(.7854).translate(0, 7, 0), '#8b877c', X, x.y(X, Z) - 4, Z, .35, 1.25, 1.25, 1.25); let y = 14; for (const [w, l, h] of [[21, 18, 6], [16.5, 14, 5.4], [12, 10, 5]]) { b.box('#5b4a3c', 0, y, 0, w + .1, 1.6, l + .1); b.box('#f4f0e6', 0, y + 1.6, 0, w, h - 1.6, l); for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) { b.box('#33302c', i * w * .17, y + 2.6, s * (l / 2), w * .07, 1.5, .2); b.box('#33302c', s * (w / 2), y + 2.6, i * l * .17, .2, 1.5, l * .07); } y += h; roof(b, y, w + 5, 3.4, l + 5); y += 1.7; } b.box('#d6a640', 0, y + 1.7, -1.7, .5, 1.3, .8); b.box('#d6a640', 0, y + 1.7, 1.7, .5, 1.3, .8); }
      for (const [X, Z] of [[-312, 388], [-288, 388], [-160, 34], [52, -122], [28, -120], [-268, -392], [120, 172], [230, -384], [-160, 306], [-190, 304], [322, 372], [320, -184], [398, -72]]) { const b = m.at(X, x.y(X, Z) - .1, Z, .4, 1.25); b.box('#8f8b82', 0, 0, 0, 1, .3, 1); b.cyl('#99958b', 0, .3, 0, .22, 1.2); b.box('#8f8b82', 0, 1.5, 0, .9, .2, .9); b.box('#ffdf9a', 0, 1.7, 0, .55, .55, .55); b.hip('#8f8b82', 0, 2.25, 0, 1.4, .6, 1.4); }
      return m.mesh();
    }
  };

  /* ---------- the champions' course: warm hills with cypress, olive and lavender. raw.marks (from data/marks.json) says whose hole each one is ---------- */
  const cypress = (M, CELL, lod, H, seed) => { const m = M(), R = rng(seed), L = [], n = 6; paintLimb(m, [0, -.5, 0], [0, H * .2, 0], .22, .16, '#5b4a3a', 6); paintLimb(m, [0, H * .08, 0], [0, H * .95, 0], H * .045, .02, '#1c3320', 6); for (let i = 0; i < n; i++) { const t = i / (n - 1), r = H * .098 * (1 - .72 * t * t) * (i ? 1 : .8); L.push([0, H * (.17 + .72 * t), 0, r, 1.9]); } crown(m, R, L, lod ? 54 : Real.lite ? 130 : 210, lod ? 1.05 : .8, 'needle', (c, u) => c.setRGB(.03, .085, .034).lerp(new T.Color(.105, .195, .07), u), CELL); return m.done(); };
  const HILLTOP = [40, -560], YARD = [-620, 400];
  W.laurels = {
    light: { day: { haze: [.70, .72, .76], above: '#d3def2', below: '#9c8458', fill: 1.7, power: 4.4, high: 36, exposure: 1.2 }, eve: { haze: [.88, .68, .50], above: '#d6c8c8', below: '#a07a4c', fill: 1.8, power: 4, high: 22, exposure: 1.38 } },
    fog: -.00055, sunAt: 2.1, sky: 'c=mix(c,c*vec3(1.03,1.,.96),.7);', water: 'vec3(.018,.085,.095),vec3(.03,.13,.13)', lake: 'vec3(.025,.11,.12)', grass: 'vec3(1.06,1.08,.80)', sand: 'vec3(1.12,1.08,1.0)', blade: [1.5, 1.3, .65], bump: '6.', bumpAt: '.02', base: '#2a3a16', map: '#7c7a3c', want: .85,
    ground: `vec3 wildC(vec3 p,float ny,float dd){float a=nn(p.xz*.05+3.),b=nn(p.xz*.45),e=nn(p.xz*2.8);vec3 g=mix(vec3(.215,.195,.065),vec3(.33,.285,.10),b)*(.6+.7*e);g=mix(g,vec3(.095,.145,.035)*(.65+.7*e),smoothstep(.26,.56,a));float far=smoothstep(560.,900.,length(p.xz-vec2(40.,0.)));
float field=nn(floor(p.xz*.0045+.5)*7.3+2.),row=.5+.5*sin((p.x*(field>.5?1.:.3)+p.z*(field>.5?.25:1.))*.55);vec3 f=field>.62?mix(vec3(.13,.13,.05),vec3(.30,.17,.36),row*.9):field>.38?mix(vec3(.20,.15,.06),vec3(.10,.15,.04),row):vec3(.40,.31,.12)*(.8+.3*b);g=mix(g,f*(.7+.5*e),far*.85*smoothstep(.90,.97,ny));
vec3 r=mix(vec3(.17,.14,.11),vec3(.42,.38,.32),fbm(vec2(p.x+p.z,p.y*2.)*.012));r=mix(r,vec3(.07,.10,.035),smoothstep(.45,.62,nn(p.xz*.012+p.y*.004))*.8);return mix(g,r,smoothstep(150.,320.,p.y));}`,
    /* tall cypress, small cypress, olive, round bay tree, lavender, young olive */
    kinds: q => q < .24 ? 0 : q < .40 ? 1 : q < .62 ? 2 : q < .70 ? 3 : q < .88 ? 4 : 5, spread: [1.3, 1, 3, 2.2, 1, 2], tall: [11, 7, 4.4, 5, .5, 3],
    trunk: [.24, .2, .32, .24, 0, .2], high: [2, 1.4, 1.6, 1.8, 0, 1.2], mid: [6.4, 4.2, 3.5, 4, .4, 2.5], wide: [1.1, .8, 3.1, 2.3, 1.2, 2.1], deep: [5.6, 3.6, 1.5, 1.9, .5, 1.1], thick: [.4, .4, .2, .28, .7, .2],
    trees: (M, C, lod) => { const olive = (c, u) => c.setRGB(.11, .16, .06).lerp(new T.Color(.29, .37, .17), u); return [cypress(M, C, lod, 13, 1), cypress(M, C, lod, 8.5, 2), round(M, C, lod, 3, { fork: 1.6, trunk: .34, wide: 2.5, rise: 2.1, lobe: 1.45, bark: '#7a6b58', lobes: 9, tint: olive }), round(M, C, lod, 4, { fork: 1.9, trunk: .2, wide: 1.6, rise: 2.3, lobe: 1.25, bark: '#5a4a3a', lobes: 8, tint: (c, u) => c.setRGB(.04, .085, .025).lerp(new T.Color(.12, .2, .05), u) }), bush(M, C, lod, 5, (c, u) => u < .72 ? c.setRGB(.27, .15, .46).lerp(new T.Color(.47, .32, .68), u) : c.setRGB(.13, .17, .08), .55), round(M, C, lod, 6, { fork: 1.1, trunk: .2, wide: 1.6, rise: 1.4, lobe: 1.05, bark: '#7a6b58', lobes: 7, tint: olive })]; },
    lump: () => Scenery.canopy(1), tint: q => q < .45 ? [.34 + q * .3, .5 + q * .3, .26 + q * .2] : [.75 + q * .3, .82 + q * .25, .52 + q * .25],
    clear: t => Math.hypot(t.x - HILLTOP[0], t.z - HILLTOP[1]) > 34 && Math.hypot(t.x - YARD[0], t.z - YARD[1]) > 40 && !(Worlds.marks || []).some(m => Math.hypot(t.x - m.post[0], t.z - m.post[1]) < 11 || Math.hypot(t.x - m.sign[0], t.z - m.sign[1]) < 9),
    /* a round temple on the hill, a house in the yard, and beside every green a marble post: empty while the hole waits, with the champion's gold on it afterwards */
    props(x) {
      const m = mesher(), marble = '#e9e4d8', dim = '#cfc8b8', gold = '#e0a52c', marks = Worlds.marks || [];
      { const [X, Z] = HILLTOP, y = x.y(X, Z) - 1.2, b = m.at(X, y, Z, 0, 1.5); x.block(X, Z, 0, 24, 24, 16); for (let i = 0; i < 4; i++) b.cyl(i % 2 ? dim : marble, 0, i * .55, 0, 9.4 - i * .7, .56); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, c = Math.cos(a) * 6.2, s = Math.sin(a) * 6.2; b.cyl(dim, c, 2.2, s, .62, .35); b.cyl(marble, c, 2.5, s, .44, 6.2); b.box(dim, c, 8.6, s, 1.25, .4, 1.25, -a); } b.cyl(marble, 0, 9, 0, 7.1, 1.1); b.cyl(dim, 0, 10.1, 0, 7.5, .35); b.ball('#c9b27a', 0, 10.3, 0, 6.6, 3.9); b.cyl(gold, 0, 14, 0, .35, 1.2); b.ball(gold, 0, 15.6, 0, .6, .6); }
      { const [X, Z] = YARD, b = m.at(X, x.y(X, Z) - .6, Z, 1.2, 1.25); x.block(X, Z, 1.2, 26, 16, 10); b.box('#e8cfa2', 0, 0, 0, 16, 5.6, 9); b.hip('#b5603a', 0, 5.6, 0, 18.4, 3.6, 11.4); b.box('#dcbf8e', 9.4, 0, 1, 5, 9, 5); b.hip('#b5603a', 9.4, 9, 1, 6.4, 2.4, 6.4); for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) { b.box('#5c7a63', i * 2.1, 3.1, s * 4.55, 1.1, 1.5, .14); b.box('#6b4a33', i * 2.1, .4, s * 4.55, 1.1, 1.9, .14); } }
      for (const k of marks) {
        const [X, Z] = k.post, y = x.y(X, Z) - .25, b = m.at(X, y, Z, k.up > 0 ? Math.PI : 0, 1); x.block(X, Z, 0, 2.6, 2.6, 5); b.box(dim, 0, 0, 0, 2.5, .45, 2.5); b.box(marble, 0, .45, 0, 1.9, .3, 1.9); b.cyl(marble, 0, .75, 0, .72, 1.5); b.box(dim, 0, 2.25, 0, 1.8, .28, 1.8); if (!k.name) continue; const h = 2.53;
        if (k.thing === 'ball') { b.cone(gold, 0, h, 0, .5, .7); b.cyl(gold, 0, h + .45, 0, .34, .2); const g = new T.IcosahedronGeometry(1, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const e = 1 - .035 * Math.max(0, Math.sin(p.getX(i) * 17) * Math.sin(p.getY(i) * 17) * Math.sin(p.getZ(i) * 17 + 1)); p.setXYZ(i, p.getX(i) * e, p.getY(i) * e, p.getZ(i) * e); } g.computeVertexNormals(); m.add(g, gold, X, y + h + 1.5, Z, 0, 1, 1, 1); }
        else if (k.thing === 'cat') { b.ball(gold, 0, h + .62, -.1, .52, .66, .62); b.ball(gold, 0, h + 1.05, .16, .40, .55, .40); b.ball(gold, 0, h + 1.68, .24, .44, .39, .40); for (const s of [-1, 1]) { b.cone(gold, s * .27, h + 1.9, .2, .17, .42, .12); b.cyl(gold, s * .2, h, .42, .11, .9); b.ball(gold, s * .2, h + .1, .52, .15, .11, .2); b.ball(gold, s * .4, h + .3, -.05, .24, .32, .42); b.ball('#3a2a08', s * .17, h + 1.74, .60, .06, .08, .04); } b.ball('#3a2a08', 0, h + 1.62, .64, .05, .035, .03); for (let i = 0; i < 9; i++) { const a = 2.4 + i * .3; b.ball(gold, Math.cos(a) * .62, h + .12 + i * .015, -.1 + Math.sin(a) * -.62, .12, .11, .12); } }
        else { b.cyl(gold, 0, h, 0, .55, .22); b.cyl(gold, 0, h + .22, 0, .14, .75); b.ball(gold, 0, h + .6, 0, .24, .16); m.add(new T.LatheGeometry([[.05, 0], [.3, .08], [.52, .4], [.62, .85], [.66, 1.25], [.6, 1.25], [.55, .85], [.44, .45], [.05, .2]].map(p => new T.Vector2(...p)), 24), gold, X, y + h + .95, Z); for (const s of [-1, 1]) m.add(new T.TorusGeometry(.34, .065, 8, 18, 4.3).rotateZ(s > 0 ? -2.15 : Math.PI - 2.15), gold, X + s * .74, y + h + 1.72, Z); }
      }
      const out = [m.mesh()], k = marks[x.n];
      /* the board by the tee, with the hole's name on it */
      if (k) {
        const c = document.createElement('canvas'); c.width = 768; c.height = 384; const g = c.getContext('2d'), fit = (t, y, size, w, col) => { let s = size; do g.font = `${w} ${s}px Archivo, system-ui, sans-serif`; while (g.measureText(t).width > 660 && (s -= 3) > 20); g.fillStyle = col; g.fillText(t, 384, y); }; g.fillStyle = '#12352a'; g.fillRect(0, 0, 768, 384); g.strokeStyle = '#d9b04a'; g.lineWidth = 9; g.strokeRect(16, 16, 736, 352); g.textAlign = 'center';
        fit(`Hole ${x.n + 1}`, 92, 44, 700, '#d9b04a'); if (k.name) { fit(k.name, 208, 96, 850, '#fffdf6'); fit(`made by ${k.by}`, 300, 54, 650, '#d9b04a'); } else { fit('Waiting for its champion', 206, 66, 800, '#fffdf6'); fit('Win a season and design this hole', 292, 40, 600, '#d9b04a'); }
        const [X, Z] = k.sign, y = x.y(X, Z), ry = k.up > 0 ? Math.PI : 0, t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const p = new T.Mesh(new T.PlaneGeometry(3.4, 1.7), new T.MeshLambertMaterial({ map: t })); p.position.set(X, y + 1.75, Z - k.up * .085); p.rotation.y = ry; p.receiveShadow = true;
        const f = mesher(), b = f.at(X, y, Z, ry); for (const s of [-1, 1]) b.box('#6b4a33', s * 1.45, -.4, -.1, .16, 3.1, .16); b.box('#6b4a33', 0, .82, 0, 3.6, 1.86, .12); out.push(f.mesh(), p);
      }
      return out;
    }
  };

  let now = null; for (const k in W) { W[k].id = k; W[k].times = {}; }
  return { marks: null, use(id) { const w = W[id] || null, moved = w !== now; now = w; for (const k in T.ShaderLib) { const u = T.ShaderLib[k].uniforms; if (u && u.uHz) u.uHz.value = w ? w.fog : 0; } if (T.UniformsLib.fog.uHz) T.UniformsLib.fog.uHz.value = w ? w.fog : 0; return moved; }, get now() { return now; },
    /* the light for a time of day, as this place has it */
    light: (k, t) => now ? now.times[k] || (now.times[k] = { ...t, ...now.light[k] }) : t };
})();
