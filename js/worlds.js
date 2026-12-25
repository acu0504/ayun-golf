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

  const W = {};
  /* ---------- snow mountains ---------- */
  const HUTS = [[-46, 474, .5, 1.25], [-78, 492, .9, 1], [-14, 482, .1, 1.1], [-50, 516, .3, 1], [-104, 470, 1.1, 1], [18, 512, -.3, 1.15], [-92, 524, .6, 1.05], [-20, 536, .1, 1], [52, 492, -.6, 1], [-300, 210, .9, 1.1], [-326, 186, .6, 1], [-60, -560, 1.7, 1.1], [-20, -580, 1.5, 1], [470, -230, -.8, 1.1], [492, -200, -.5, 1], [470, 380, -.9, 1.1]];      // x, z, turn, size
  W.frostbell = {
    /* light: what differs from the usual morning and evening. fog is how thin the haze is, sunAt where the sun stands seen from the tee */
    light: { day: { haze: [.50, .66, .88], above: '#c3d8fa', below: '#8d99a6', fill: 1.75, power: 4.4, high: 34, exposure: 1.18 }, eve: { haze: [.80, .66, .62], above: '#b9c4e0', below: '#8f8f9c', fill: 1.75, power: 3.6, exposure: 1.4 } },
    fog: -.00056, sunAt: 2.25, sky: 'c=mix(c,c*vec3(.92,1.,1.12),.8);', water: 'vec3(.02,.17,.19),vec3(.03,.24,.25)', grass: 'vec3(.98,1.05,.98)', sand: 'vec3(1.1,1.12,1.16)', blade: [.8, .95, .75], bump: '26.', bumpAt: '.012', base: '#2a3a16', want: .8,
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

  let now = null; for (const k in W) { W[k].id = k; W[k].times = {}; }
  return { use(id) { const w = W[id] || null, moved = w !== now; now = w; for (const k in T.ShaderLib) { const u = T.ShaderLib[k].uniforms; if (u && u.uHz) u.uHz.value = w ? w.fog : 0; } if (T.UniformsLib.fog.uHz) T.UniformsLib.fog.uHz.value = w ? w.fog : 0; return moved; }, get now() { return now; },
    /* the light for a time of day, as this place has it */
    light: (k, t) => now ? now.times[k] || (now.times[k] = { ...t, ...now.light[k] }) : t };
})();
