/* The caddies in 3D: one cat body with a skeleton, made here in code, that wears the coat of whichever cat was chosen (js/catface.js), carries a small golf bag and has feelings about every shot.
   Cats.build({ layers, fine }) gives one cat: work(ms) builds it a little at a time, wear(coat) dresses it, set(pose) places it. What it does and when is in js/caddie.js.
   A pose is a plain object of numbers, so any pose can fade into any other. +z is where the cat looks, y is up, metres as in life; the cat is then shown larger, or nobody would see it */
const Cats = (() => {
  const T = THREE, V3 = T.Vector3, v = (x, y, z) => new V3(x, y, z), cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k, PI = Math.PI, sin = Math.sin, cos = Math.cos;
  /* bones: 0 hips 1 chest 2 head 3 jaw 4 5 ears | 6 7 upper arms 8 9 forearms 10 11 front paws | 12 13 thighs 14 15 shins 16 17 hind feet | 18.. tail. All hang from the root: a pose places each one directly */
  const NT = 8, NB = 18 + NT, TL = .27, A1 = .088, A2 = .094, H1 = .092, H2 = .088, H3 = .062, HS = 1.17, EARP = [.038 * HS, .080 * HS, .012 * HS], EYE = [.0268, .0490, .0572], ER = .0160, SCALE = 1.5;

  /* ---------- posing ---------- */
  const BM = Array.from({ length: NB }, () => new T.Matrix4()), X = v(1, 0, 0), M1 = new T.Matrix4(), M2 = new T.Matrix4(), EU = new T.Euler(), J = {};
  const frame = (o, y, xh) => { const Y = y.clone().normalize(), Z = xh.clone().cross(Y).normalize(); return new T.Matrix4().makeBasis(Y.clone().cross(Z), Y, Z).setPosition(o); };
  const reach = (a, b, l1, l2, pole) => { const d = b.clone().sub(a); let L = d.length(); const mx = (l1 + l2) * .998, mn = Math.abs(l1 - l2) + .012; if (L > mx) { d.multiplyScalar(mx / L); L = mx; } else if (L < mn) { d.multiplyScalar(mn / Math.max(L, 1e-4)); L = mn; } const dn = d.clone().normalize(), c = (l1 * l1 + L * L - l2 * l2) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - c * c)), pl = pole.clone().addScaledVector(dn, -pole.dot(dn)).normalize(); return { mid: a.clone().addScaledVector(dn, c).addScaledVector(pl, h), end: a.clone().add(d), side: pl.clone().cross(dn).normalize() }; };
  /* hip place, a1 a2 slope of hips and chest (0 level, 1.5 upright), tw turn of the chest, hd head [nod down, turn, tilt], nk head moved, jaw, ear [back, out], fr front paws and hi hind toes [x, y, z, pitch], tl tail [lift at the root, lift at the tip, swing at the root, swing at the tip], bd whole body [forward roll, sideways roll, lift, slide] */
  function pose(o) {
    const hip = v(...o.hip), dir = a => v(0, sin(a), cos(a)), ch = hip.clone().addScaledVector(dir(o.a1), .11).addScaledVector(dir(o.a2), .11); ch.x += o.sx || 0;
    BM[0].makeRotationFromEuler(EU.set(-o.a1, 0, 0, 'YXZ')).setPosition(hip); BM[1].makeRotationFromEuler(EU.set(-o.a2, o.tw || 0, 0, 'YXZ')).setPosition(ch);
    const nk = v(0, .034, .064).applyMatrix4(BM[1]).add(v(...o.nk)); BM[2].makeRotationFromEuler(EU.set(o.hd[0], o.hd[1], o.hd[2], 'YXZ')).setPosition(nk); J.neck = nk;
    const on = (i, m, p, x, y, z) => BM[i].copy(m).multiply(M1.makeTranslation(...p)).multiply(M2.makeRotationFromEuler(EU.set(x, y, z, 'XYZ'))).multiply(M1.makeTranslation(-p[0], -p[1], -p[2]));
    on(3, BM[2], [0, .030 * HS, .030 * HS], o.jaw, 0, 0); for (const [i, s] of [[0, 1], [1, -1]]) on(4 + i, BM[2], [s * EARP[0], EARP[1], EARP[2]], -o.ear[0] * .9, s * o.ear[0] * .9, -s * (o.ear[0] * .75 + o.ear[1] * .3));
    J.arm = []; J.leg = []; J.mouth = v(0, .0155 * HS, .1000 * HS).applyMatrix4(BM[2]); let fr = o.fr; if (o.cv > 0) fr = o.fr.map((f, i) => { const e = v((i ? -1 : 1) * .0235 * HS, .040 * HS, .098 * HS).applyMatrix4(BM[2]); return [mix(f[0], e.x, o.cv), mix(f[1], e.y - .026, o.cv), mix(f[2], e.z, o.cv), mix(f[3], -1.25, o.cv)]; });
    for (const [i, s] of [[0, 1], [1, -1]]) {
      const sh = v(s * .040, -.032, .004).applyMatrix4(BM[1]), f = fr[i], wr = v(f[0], f[1] + .026, f[2] - .010), r = reach(sh, wr, A1, A2, v(s * (.15 + o.el), -.1 - o.el * .6, -1 + o.el * .8)); BM[6 + i].copy(frame(sh, r.mid.clone().sub(sh), r.side)); BM[8 + i].copy(frame(r.mid, r.end.clone().sub(r.mid), r.side)); BM[10 + i].makeRotationFromEuler(EU.set(f[3], s * .08, 0, 'YXZ')).setPosition(r.end); J.arm[i] = [sh, r.mid, r.end];
      const hj = v(s * .040, -.012, -.022).applyMatrix4(BM[0]), q = o.hi[i], toe = v(q[0], q[1] + .014, q[2]), hk = toe.clone().add(v(0, sin(q[3]) * H3, -cos(q[3]) * H3)), k = reach(hj, hk, H1, H2, v(s * (o.kn || .3), .25, 1)); BM[12 + i].copy(frame(hj, k.mid.clone().sub(hj), k.side)); BM[14 + i].copy(frame(k.mid, k.end.clone().sub(k.mid), k.side)); BM[16 + i].copy(frame(k.end, toe.clone().sub(hk), X)); J.leg[i] = [hj, k.mid, k.end, k.end.clone().add(toe).sub(hk)];
    }
    let at = v(0, .030, -.066).applyMatrix4(BM[0]), sd = X.clone(); J.tail = at.clone(); const low = o.tf == null ? .012 : o.tf; for (let j = 0; j < NT; j++) { const t = (j + .5) / NT, e = mix(o.tl[0], o.tl[1], t), a = o.tl[2] + (o.tl[3] - o.tl[2]) * t, d = v(sin(a) * cos(e), sin(e), -cos(a) * cos(e)); if (at.y + d.y * TL / NT < low && !o.bd) d.y = Math.max(d.y, (low - at.y) / (TL / NT)); d.normalize(); sd.addScaledVector(d, -sd.dot(d)).normalize(); BM[18 + j].copy(frame(at, d, sd)); at = at.addScaledVector(d, TL / NT); } J.tip = at;
    if (o.bd) { M1.makeTranslation(o.bd[3] || 0, .16 + o.bd[2], 0).multiply(M2.makeRotationFromEuler(EU.set(o.bd[0], 0, o.bd[1], 'XZY'))); M1.multiply(M2.makeTranslation(0, -.16, 0)); for (const m of BM) m.premultiply(M1); J.mouth.applyMatrix4(M1); }
  }
  const P0 = [0, 0, 0], STAND = { hip: [0, .222, -.112], a1: 0, a2: 0, tw: 0, sx: 0, hd: [0, 0, 0], nk: P0, jaw: 0, ear: [0, 0], fr: [[.040, 0, .118, 0], [-.040, 0, .118, 0]], hi: [[.046, 0, -.128, .95], [-.046, 0, -.128, .95]], kn: .3, cv: 0, el: 0, tl: [.15, .15, 0, 0] };
  const mk = o => ({ ...STAND, ...o }), lerpA = (a, b, k) => typeof a === 'number' ? mix(a, b, k) : a.map((x, i) => lerpA(x, b[i], k)), BD = [0, 0, 0, 0];
  const blend = (a, b, k) => { if (k <= 0) return a; if (k >= 1) return b; const o = {}; for (const n in STAND) o[n] = lerpA(a[n], b[n], k); o.tf = mix(a.tf == null ? .012 : a.tf, b.tf == null ? .012 : b.tf, k); if (a.bd || b.bd) o.bd = lerpA(a.bd || BD, b.bd || BD, k); return o; };
  const br = (t, k = 1) => .0022 * k * sin(t * 2.6), SITF = [[.036, 0, .098, 0], [-.036, 0, .098, 0]], SITH = [[.074, 0, .030, .06], [-.074, 0, .030, .06]];
  const POSES = {
    stand: t => mk({ hip: [0, .222 + br(t), -.112], tl: [.9 + .1 * sin(t * 1.3), 1.5 + .25 * sin(t * 1.9), .1 * sin(t), .5 * sin(t * 1.4)] }),
    sit: t => mk({ hip: [0, .092, -.085], a1: .62, a2: .86 + br(t) * 4, hd: [.04, 0, 0], nk: [0, br(t), 0], fr: SITF, hi: SITH, kn: .75, tl: [-.55, .10 + .1 * sin(t * 1.7), .5, 2.5 + .22 * sin(t * 1.3)] }),
    /* low in front, ready to pounce, the hips swing */
    crouch: t => mk({ hip: [.010 * sin(t * 13), .150, -.115], a1: -.06, a2: -.14, hd: [-.05, 0, 0], nk: [0, -.012, .012], fr: [[.050, 0, .150, 0], [-.050, 0, .150, 0]], hi: [[.058, 0, -.090, .5], [-.058, 0, -.090, .5]], kn: .6, tl: [-.1, .25, .25 * sin(t * 7), .9 * sin(t * 7 - .8)] }),
    loaf: t => mk({ hip: [0, .082 + br(t, 1.6), -.10], a1: 0, a2: .02, hd: [.36, 0, .06], nk: [0, -.040, .008], fr: [[.044, .012, .150, .05], [-.044, .012, .138, .05]], hi: [[.070, 0, .000, .05], [-.070, 0, .000, .05]], kn: .9, ear: [.12, .15], tl: [-.7, 0, .7, 2.9] }),
    /* one paw up to the mouth, the head goes with it */
    wash: t => { const q = sin(t * 5.2), h = ss(-.2, .7, q); return mk({ ...POSES.sit(t), hd: [.42 - .30 * h, -.30, -.18 - .22 * h], fr: [SITF[0], [-.034, .218 + .050 * h, .180 - .012 * h, -.9]] }); },
    /* over the eyes: it can't look */
    hide: t => mk({ ...POSES.sit(t), a2: .74, hd: [.34, .10 * sin(t * 7), 0], cv: 1, el: .9, ear: [.75, .5], tl: [-.55, 0, .4, 2.2] }),
    /* flat on its side */
    flop: t => mk({ hip: [0, .16, -.10], a1: .05, a2: -.05, hd: [-.15, 0, .25], nk: [0, 0, 0], fr: [[.045, .035, .185, .6 + .05 * sin(t * 3)], [-.040, .02, .165, .6]], hi: [[.045, .035, -.170, 1.2], [-.045, .02, -.145, 1.2]], ear: [.35, .5], tl: [0, .1, .1, .7 * ss(.5, 1, sin(t * 2.2))], bd: [0, PI / 2 - .08, -.098, 0] }),
    /* bolt upright on the hind legs, paws in the air */
    cheer: t => { const w = sin(t * 11); return mk({ hip: [0, .150 + .006 * w, -.045], a1: 1.28, a2: 1.36, hd: [-.10, 0, .10 * sin(t * 5.5)], fr: [[.112, .372 + .024 * w, .110, -1.1], [-.112, .372 - .024 * w, .110, -1.1]], el: 1.6, hi: [[.056, 0, -.004, .18], [-.056, 0, -.004, .18]], kn: .55, jaw: .22, tl: [-.75, .35, .25 * sin(t * 6), .9 * sin(t * 6)] }); },
    yawn: t => { const k = ss(.1, .7, t) * (1 - ss(1.5, 2, t)); return mk({ ...POSES.sit(t), hd: [.04 - .42 * k, 0, .1 * k], jaw: .85 * k, ear: [.45 * k, .2 * k] }); },
    /* one wet front paw, shaken */
    shake: t => { const w = sin(t * 34) * (.5 + .5 * sin(t * 4)); return mk({ hip: [0, .218, -.118], a1: .06, a2: .10, hd: [.34, -.35, -.12], fr: [STAND.fr[0], [-.046 + .014 * w, .098, .190, .5 + .5 * w]], ear: [.6, .4], tl: [.2, 1.2, 0, .4 * sin(t * 9)] }); }
  };
  const step = (p, z0, A, up) => { const a = p * 2 * PI, s = sin(a); return [Math.max(0, s) * up, z0 + A * cos(a), s]; };
  function walk(ph) { const f = [step(ph, .112, .055, .034), step(ph + .5, .112, .055, .034)], h = [step(ph + .75, -.13, .055, .030), step(ph + .25, -.13, .055, .030)], s = sin(ph * 4 * PI); return mk({ hip: [.004 * sin(ph * 2 * PI), .220 + .003 * s, -.112], hd: [.05 + .02 * s, 0, 0], fr: [0, 1].map(i => [i ? -.030 : .030, f[i][0], f[i][1], f[i][2] > 0 ? .7 * f[i][2] : 0]), hi: [0, 1].map(i => [i ? -.036 : .036, h[i][0], h[i][1], .95 + .25 * Math.max(0, h[i][2])]), tl: [1.0, 1.75, .15 * sin(ph * 2 * PI), .3 * sin(ph * 2 * PI)] }); }
  function run(ph) { const c = cos(ph * 2 * PI), s = sin(ph * 2 * PI), f = [step(ph + .04, .12, .125, .07), step(ph - .06, .12, .125, .07)], h = [step(ph + .54, -.10, .125, .06), step(ph + .44, -.10, .125, .06)]; return mk({ hip: [0, .208 + .020 * s, -.108], a1: .16 * c, a2: -.16 * c, hd: [.04 - .08 * c, 0, 0], fr: [0, 1].map(i => [i ? -.032 : .032, f[i][0], f[i][1], f[i][2] > 0 ? 1.1 * f[i][2] : 0]), hi: [0, 1].map(i => [i ? -.038 : .038, h[i][0], h[i][1], .9 + .5 * Math.max(0, h[i][2])]), ear: [.3, 0], tl: [.35 + .15 * s, .5 + .35 * s, .1 * c, .25 * c] }); }
  /* a leap with all four feet off the ground, u from 0 to 1. flip turns it right over */
  function leap(u, h = .30, flip = 0, look = 0) { const up = 4 * u * (1 - u), k = ss(0, .12, u) * (1 - ss(.86, 1, u)); return blend(mk({ hip: [0, .165, -.112], a1: .10, a2: .05, hi: [[.05, 0, -.10, .6], [-.05, 0, -.10, .6]], tl: [.5, 1.2, 0, 0] }), mk({ hip: [0, .225, -.112], a1: .18, a2: .30, hd: [-.15, look, .1], jaw: .25, fr: [[.062, .13, .215, -.4], [-.062, .13, .215, -.4]], hi: [[.056, .040, -.215, 1.4], [-.056, .040, -.215, 1.4]], tl: [.7, 1.6, .3, -.5], bd: [-flip * 2 * PI * ss(.08, .92, u), 0, up * h, 0] }), k); }

  /* ---------- the body ---------- */
  const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
  const ell = (c, r, b, k = .02) => ({ b, k, d(x, y, z) { const X_ = (x - c[0]) / r[0], Y = (y - c[1]) / r[1], Z = (z - c[2]) / r[2], a = Math.sqrt(X_ * X_ + Y * Y + Z * Z), g = Math.hypot(X_ / r[0], Y / r[1], Z / r[2]); return g < 1e-6 ? -Math.min(...r) : a * (a - 1) / g; } });
  const cap = (a, c, ra, rb, b, k = .02) => { const dx = c[0] - a[0], dy = c[1] - a[1], dz = c[2] - a[2], l = dx * dx + dy * dy + dz * dz; return { b, k, d(x, y, z) { const h = cl(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / l); return Math.hypot(x - a[0] - dx * h, y - a[1] - dy * h, z - a[2] - dz * h) - ra - (rb - ra) * h; } }; };
  /* an ear: a rounded triangle, thin from front to back, hollow in front */
  const ear = s => { const c = cap([s * .036, .076, .012], [s * .0520, .1140, .008], .0265, .0080, 4, .012); return { b: s > 0 ? 4 : 5, k: .013, d: (x, y, z) => Math.max(c.d(x, y, z), Math.abs(z - .008 + (y - .08) * .16) - mix(.0135, .0050, ss(.074, .108, y))) }; };
  const field = (add, cut = []) => (x, y, z) => { let d = 9; for (const p of add) d = smin(d, p.d(x, y, z), p.k); for (const c of cut) d = -smin(-d, c.d(x, y, z), c.k); return d; };
  /* kinds: 0 fur 1 eye 2 nose 3 mouth 4 inside of the ear 5 collar 6 tag 7 bell 8 bag 9 gold trim 10 club 11 whisker */
  function put(o, p, n, q) { o.p.push(p.x, p.y, p.z); o.n.push(n.x, n.y, n.z); o.k.push(q.m || 0, q.ao == null ? 1 : q.ao, q.l || 0, q.t == null ? -1 : q.t); let w = q.w.slice().sort((a, b) => b[1] - a[1]).slice(0, 4); const s = w.reduce((a, b) => a + b[1], 0); while (w.length < 4) w.push([0, 0]); o.b.push(...w.map(a => a[0])); o.w.push(...w.map(a => a[1] / s)); return o.p.length / 3 - 1; }
  function* skin(out, f, lo, hi, h, paint) {      // surface nets: a smooth skin over the field
    const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1, D = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), at = (i, j, k) => i + nx * (j + ny * k);
    for (let k = 0; k < nz; k++) { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) D[at(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h); if (k % 5 === 4) yield; }
    const E = []; for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) { const q = a ^ b; if (q === 1 || q === 2 || q === 4) E.push([a, b]); } const n = new V3(), p = new V3(), c = [];
    for (let k = 0; k < nz - 1; k++) { for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let m = 0; for (let q = 0; q < 8; q++) { c[q] = D[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (c[q] < 0) m |= 1 << q; } if (!m || m === 255) continue; let x = 0, y = 0, z = 0, w = 0;
      for (const [a, b] of E) if (c[a] < 0 !== c[b] < 0) { const t = c[a] / (c[a] - c[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; w++; }
      p.set(lo[0] + (i + x / w) * h, lo[1] + (j + y / w) * h, lo[2] + (k + z / w) * h); const e = h * .6; n.set(f(p.x + e, p.y, p.z) - f(p.x - e, p.y, p.z), f(p.x, p.y + e, p.z) - f(p.x, p.y - e, p.z), f(p.x, p.y, p.z + e) - f(p.x, p.y, p.z - e)).normalize();
      const q = paint(p, n); q.ao = .4 + .6 * cl(f(p.x + n.x * .03, p.y + n.y * .03, p.z + n.z * .03) / .03); id[at(i, j, k)] = put(out, p, n, q);
    } if (k % 6 === 5) yield; }
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = D[at(i, j, k)] < 0; for (let q = 0; q < 3; q++) { const b = D[q === 0 ? at(i + 1, j, k) : q === 1 ? at(i, j + 1, k) : at(i, j, k + 1)] < 0; if (a === b) continue; const s = q === 0 ? [id[at(i, j, k)], id[at(i, j - 1, k)], id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)]] : q === 1 ? [id[at(i, j, k)], id[at(i, j, k - 1)], id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)]] : [id[at(i, j, k)], id[at(i - 1, j, k)], id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)]]; if (s.some(u => u < 0)) continue; if (!a) s.reverse(); out.ix.push(s[0], s[1], s[2], s[0], s[2], s[3]); } }
  }
  /* any three.js shape, placed with a matrix, as one stiff piece */
  const lump = (o, g, m, q) => { const a = g.attributes.position, b = g.attributes.normal, base = o.p.length / 3, p = new V3(), n = new V3(), N = new T.Matrix3().getNormalMatrix(m); for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).applyMatrix4(m); n.fromBufferAttribute(b, i).applyMatrix3(N).normalize(); put(o, p, n, q); } for (const i of g.index.array) o.ix.push(base + i); g.dispose(); };
  const at = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new T.Matrix4().compose(v(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), Array.isArray(s) ? v(...s) : v(s, s, s));
  function* make(out, fine) {
    pose(STAND); const HP = J.neck.toArray(), A = p => p.toArray(), hx = HP[0], hy = HP[1], hz = HP[2];
    /* the head, broad and round with full cheeks */
    { const P = [ell([0, .044, .026], [.0585, .0500, .0530], 2), ell([.031, .028, .038], [.0330, .0285, .0310], 2, .022), ell([-.031, .028, .038], [.0330, .0285, .0310], 2, .022), cap([0, .052, .066], [0, .034, .0855], .0125, .0085, 2, .016), ell([.0120, .0215, .0770], [.0172, .0128, .0160], 2, .009), ell([-.0120, .0215, .0770], [.0172, .0128, .0160], 2, .009), ell([0, .0085, .0680], [.0165, .0115, .0165], 3, .018), ear(1), ear(-1)];
      const cut = [1, -1].flatMap(s => [ell([s * EYE[0], EYE[1], EYE[2] + .010], [.0182, .0168, .014], 2, .006), ell([s * .0440, .0975, .0225], [.0135, .0215, .0115], 2, .004)]), f = field(P, cut);
      yield* skin(out, (x, y, z) => f(x - hx, y - hy, z - hz), [-.080 + hx, -.040 + hy, -.055 + hz], [.080 + hx, .135 + hy, .112 + hz], fine ? .0040 : .0056, (p, n) => {
        const x = p.x - hx, y = p.y - hy, z = p.z - hz, ax = Math.abs(x), up = ss(.074, .086, y) * ss(.012, .022, ax), hol = up * ss(.0120, .0085, Math.hypot((ax - .0440) / 1.0, (y - .0960) / 1.55)) * ss(.2, .6, n.z), face = ss(.035, .062, z) * (1 - up), cheek = ss(.030, .055, ax) * ss(.062, .030, y) * (1 - up), jaw = ss(.0150, .0110, y) * ss(.040, .055, z) * ss(.034, .024, ax);
        return { l: Math.max(.0012, (mix(.0095, .0022, face) + .010 * cheek - .006 * up) * (1 - hol)), w: up > .02 ? [[2, 1 - up], [x > 0 ? 4 : 5, up]] : [[2, 1 - jaw], [3, jaw]] };
      });
      const hd = (x, y, z, ...r) => at(hx + x, hy + y, hz + z, ...r); for (const s of [1, -1]) lump(out, new T.SphereGeometry(1, fine ? 26 : 16, fine ? 20 : 12), hd(s * EYE[0], EYE[1], EYE[2], 0, 0, 0, ER), { m: 1, w: [[2, 1]] });
      lump(out, new T.SphereGeometry(1, 14, 10), hd(0, .0348, .0925, 0, 0, 0, [.0078, .0050, .0050]), { m: 2, w: [[2, 1]] }); lump(out, new T.SphereGeometry(1, 12, 8), hd(0, .0170, .0660, 0, 0, 0, [.0150, .0085, .0180]), { m: 3, w: [[2, 1]] }); lump(out, new T.SphereGeometry(1, 10, 6), hd(0, .0145, .0700, 0, 0, 0, [.0085, .0030, .0140]), { m: 3, t: 1, w: [[3, 1]] });
      if (fine) for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const g = new T.CylinderGeometry(.00012, .00042, .062, 3, 1, true).translate(0, .031, 0); lump(out, g, hd(s * .021, .0205 + .0028 * (i % 3), .079, 0, 0, 0).multiply(at(0, 0, 0, 0, s * (.35 + .12 * i) + (s < 0 ? 0 : 0), -s * (1.32 + .13 * (i - 2)))), { m: 11, w: [[2, 1]] }); } for (let i = 0; i < out.p.length; i++) out.p[i] = HP[i % 3] + (out.p[i] - HP[i % 3]) * HS; yield; }
    /* body and legs */
    { const ST = b => ({ s: b }), P = [ell([0, .212, -.110], [.073, .072, .080], 'S', .04), ell([0, .200, -.02], [.074, .068, .100], 'S', .05), ell([0, .208, .085], [.068, .070, .072], 'S', .04), ell([0, .212, .130], [.050, .054, .042], 1, .03), cap([0, .225, .105], [hx, hy + .022, hz + .008], .058, .052, 'N', .04)];
      for (const i of [0, 1]) { const [s, e, w] = J.arm[i].map(A), [h, k, c, t] = J.leg[i].map(A), sx = i ? -1 : 1; P.push(cap(s, e, .034, .0245, 6 + i, .026), cap(e, w, .0235, .0185, 8 + i, .012), ell([w[0], w[1] - .010, w[2] + .012], [.0205, .0160, .0265], 10 + i, .010), cap(h, k, .052, .042, 12 + i, .034), ell([h[0] + sx * .014, h[1] - .024, h[2] + .016], [.040, .058, .058], 12 + i, .034), cap(k, c, .036, .0185, 14 + i, .024), cap(c, t, .0158, .0165, 16 + i, .012), ell([t[0], t[1] + .001, t[2] + .008], [.0190, .0145, .0245], 16 + i, .010)); for (const q of [-1, 0, 1]) { P.push(ell([w[0] + q * .0105, w[1] - .0155, w[2] + .0345 - Math.abs(q) * .004], [.0072, .0085, .0095], 10 + i, .005), ell([t[0] + q * .0100, t[1] - .003, t[2] + .0290 - Math.abs(q) * .004], [.0070, .0085, .0095], 16 + i, .005)); } }
      yield* skin(out, field(P), [-.115, -.012, -.215], [.115, .345, .235], fine ? .0074 : .0100, p => {
        const m = {}; let best = 9; const d = P.map(q => { const e = q.d(p.x, p.y, p.z); best = Math.min(best, e); return e; }); P.forEach((q, i) => { const w = Math.exp(-(d[i] - best) * 70); if (w < .02) return; const g = (b, k) => { m[b] = Math.max(m[b] || 0, w * k); }; if (q.b === 'S') { const u = ss(-.085, .065, p.z); g(0, 1 - u); g(1, u); } else if (q.b === 'N') { const u = ss(hy - .035, hy + .020, p.y + (p.z - hz) * .35); g(1, 1 - u); g(2, u); } else g(q.b, 1); });
        const low = ss(.125, .045, p.y), ruff = ss(.07, .14, p.z) * ss(.17, .21, p.y); return { l: mix(.0125, .0042, low) + .008 * ruff + .004 * ss(.19, .15, p.y) * (1 - low), w: Object.entries(m).map(([b, w]) => [+b, w]) };
      }); }
    { const R = fine ? 34 : 20, S = fine ? 12 : 8, base = out.p.length / 3, p = new V3(), n = new V3(), o = J.tail, d = v(0, sin(.15), -cos(.15)), u = v(0, cos(.15), sin(.15)); for (let j = 0; j <= R; j++) for (let i = 0; i <= S; i++) { const t = j / R, a = i / S * 2 * PI, r = mix(.0205, .0165, t) * (t > .9 ? Math.sqrt(Math.max(.02, 1 - ((t - .9) / .1) ** 2)) : 1), b = t * NT - .5, k = cl(Math.floor(b), 0, NT - 1), f = cl(b - k); n.copy(X).multiplyScalar(cos(a)).addScaledVector(u, sin(a)); p.copy(o).addScaledVector(d, t * TL - .012 * (1 - t)).addScaledVector(n, r); if (j === R) n.copy(d); put(out, p, n, { l: .0135, t, w: k + 1 < NT ? [[18 + k, 1 - f], [19 + k, f]] : [[18 + k, 1]] }); } for (let j = 0; j < R; j++) for (let i = 0; i < S; i++) { const a = base + j * (S + 1) + i, b = a + S + 1; out.ix.push(a, b, a + 1, b, b + 1, a + 1); } yield; }
    /* collar, tag and bell go with the neck; the bag rides on the back like a quiver */
    { const w = [[1, .55], [2, .45]], nk = (x, y, z, ...r) => at(hx + x, hy - .012 + y, hz - .008 + z, ...r); lump(out, new T.TorusGeometry(.0600, .0052, 6, fine ? 36 : 20), nk(0, 0, 0, PI / 2 + .42, 0, 0, [1, 1.04, 1.5]), { m: 5, w });
      const f = [0, -.0320, .0600]; lump(out, new T.CylinderGeometry(.0115, .0115, .0024, 20), nk(f[0], f[1] - .010, f[2] + .0150, PI / 2 - .25, 0, 0), { m: 6, w }); lump(out, new T.SphereGeometry(.0082, 14, 10), nk(.0215, f[1] - .006, f[2] + .0110), { m: 7, w });
      const B = [[1, 1]], bag = (x, y, z, ...r) => at(-.010, .306, .018, PI / 2 - .10, 0, .10).multiply(at(x, y, z, ...r)), R = fine ? 18 : 10; lump(out, new T.CylinderGeometry(.0275, .0245, .150, R, 1), bag(0, 0, 0), { m: 8, w: B }); for (const y of [.075, -.074, .018]) lump(out, new T.TorusGeometry(y > .02 ? .0275 : y > 0 ? .0268 : .0245, .0032, 5, R), bag(0, y, 0, PI / 2), { m: 9, w: B }); lump(out, new T.BoxGeometry(.030, .060, .014), bag(0, -.026, -.0265), { m: 8, t: 1, w: B });
      [[-.011, -.006, .046, .2], [.010, -.004, .058, -.5], [0, .010, .038, 1.6]].forEach(([x, z, l, a], i) => { lump(out, new T.CylinderGeometry(.0016, .0016, l + .02, 5), bag(x, .075 + l / 2, z), { m: 10, w: B }); lump(out, new T.SphereGeometry(1, 10, 8), bag(x + .006 * cos(a), .078 + l, z + .006 * sin(a), 0, a, 0, i === 1 ? [.0145, .0085, .0100] : [.0125, .0090, .0034]), { m: 10, t: i === 1 ? 1 : 0, w: B }); });
      lump(out, new T.TorusGeometry(.0755, .0042, 5, fine ? 34 : 18), at(0, .226, .062, .22, 0, 0, [.96, 1.10, 1.9]), { m: 9, t: 1, w: B }); }
    out.head = HP;
  }

  /* ---------- the coat ---------- */
  const VERT = `attribute vec4 aC;attribute float aH;uniform float uLong,uTag,uBell,uBag;uniform vec3 uHd;varying vec3 vR;varying vec4 vC;varying float vH;\n`;
  const VERT2 = `vec3 transformed=vec3(position);vR=position;vC=aC;vH=aH;{float k=aC.x;if(k>5.5&&k<6.5)transformed=mix(uHd,transformed,uTag);if(k>6.5&&k<7.5)transformed=mix(uHd,transformed,uBell);if(k>5.5&&k<7.5)transformed+=vec3(0.,-.004,.016)*uLong;if(k>7.5&&k<10.5)transformed=mix(vec3(0.,.21,0.),transformed,uBag);
if(k<.5||(k>3.5&&k<4.5)){vec3 cb=normalize(vec3(sign(position.x)*.25,-.55,-1.));if(aC.w>=0.)cb=vec3(0.,0.,-1.);cb-=objectNormal*dot(cb,objectNormal);float rn=fract(sin(dot(position,vec3(91.7,47.3,63.1)))*437.5),L=aC.z*mix(1.,2.2,uLong*step(.0030,aC.z));transformed+=objectNormal*L*.42*uLong+(objectNormal*aH*(1.-.45*aH)*.85+cb*aH*(.30+.85*aH))*L*(.78+.44*rn);}}`;
  const FRAG = `#define HSC ${HS}
varying vec3 vR;varying vec4 vC;varying float vH;uniform vec3 uHd,uBase,uMark,uEyeC,uNose,uEar,uCol,uTagC,uBellC;uniform vec3 uAuC,uAuT;uniform float uAu,uSt,uRg,uFq,uLong,uPup,uN;uniform vec2 uLid,uGz;vec3 glowC=vec3(0.);float glossC=-1.,metalC=0.;
float c3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(c3(i),c3(i+vec3(1,0,0)),f.x),mix(c3(i+vec3(0,1,0)),c3(i+vec3(1,1,0)),f.x),f.y),mix(mix(c3(i+vec3(0,0,1)),c3(i+vec3(1,0,1)),f.x),mix(c3(i+vec3(0,1,1)),c3(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 coat(vec3 r){vec3 h=(r-uHd)/HSC;float ax=abs(h.x),w=n3(r*38.),head=smoothstep(-.012,.012,h.y+h.z*.35)*step(vC.w,-.5);float s=0.;
/* the head: bars that run up from the brow, and one from the corner of each eye */
float bar=smoothstep(.50,.80,cos(ax*560.+w*1.2)*.5+.5)*smoothstep(.066,.076,h.y)*smoothstep(.034,.026,ax)*smoothstep(-.02,.01,h.z);float ck=smoothstep(.0035,.0015,abs(h.y-.046+(ax-.046)*.35+w*.004-.002))*smoothstep(.043,.049,ax);ck=max(ck,smoothstep(.0030,.0012,abs(h.y-.030+(ax-.046)*.25+w*.004-.002))*smoothstep(.040,.048,ax));s=max(bar,ck)*head;
/* body and legs: soft broken bands */
float b=cos(r.z*105.+w*5.+r.y*16.)*.5+.5,leg=smoothstep(.150,.115,r.y);b=mix(b,cos(r.y*175.+w*2.5)*.5+.5,leg);b=smoothstep(.56,.86,b)*mix(.62,.75,leg)*smoothstep(.0,.035,r.y)*smoothstep(.02,.05,abs(r.x)+max(r.y-.24,0.)*2.);s=max(s,b*(1.-head)*step(vC.w,-.5));s*=uSt;
if(vC.w>=0.){float t=vC.w;s=smoothstep(.42,.66,cos(t*39.+w*.9)*.5+.5)*uRg;s=max(s,smoothstep(.86,.93,t)*max(uRg,.35));}
vec3 c=mix(uBase,uMark,clamp(s,0.,1.));float pale=max(smoothstep(.030,.012,length(vec2(ax-.012,(h.y-.020)*1.2)))*step(.060,h.z)*.8,(1.-head)*smoothstep(.175,.150,r.y)*smoothstep(.04,.02,abs(r.x))*.4*step(vC.w,-.5));c=mix(c,min(uBase*1.35+.02,vec3(1.)),pale);
/* dark rim round each eye, the line under the nose and the mouth */
if(head>.5&&h.z>.03){float e=length(vec2(ax-${EYE[0]},h.y-${EYE[1].toFixed(4)})*vec2(1.,1.06))/${ER};c=mix(c,uMark*.35,smoothstep(1.22,1.02,e)*.9);float m=abs(h.y-(.0205-.0060*sin(min(ax/.0165,1.)*3.1416)));float l=max(smoothstep(.0016,.0006,m)*step(ax,.0165),smoothstep(.0013,.0005,ax)*step(.0195,h.y)*step(h.y,.0320))*step(.070,h.z);c=mix(c,uMark*.22,l*.85);}
float in_=smoothstep(.0135,.0105,length(vec2(ax-.0445,(h.y-.0950)*.62)))*smoothstep(.0085,.0115,h.z)*step(.078,h.y)*head;c=mix(c,uEar*(.62+.5*smoothstep(.075,.11,h.y)),in_);
return c*(.86+.28*n3(r*160.));}\n`;
  const MAP = `float kd=vC.x;vec3 cc=vec3(.5);if(vH>0.&&(kd>.5&&kd<3.5||kd>4.5))discard;
if(kd<.5||(kd>3.5&&kd<4.5)){cc=kd<.5?coat(vR):uEar*(.75+.35*vC.y);if(vH>0.){if(vC.z<.0016)discard;vec3 q=vR*uFq;vec3 i=floor(q),f=fract(q)-.5;float a=c3(i),len=.42+.58*fract(a*7.31)*(.6+.7*n3(vR*70.));vec3 o=(vec3(a,fract(a*13.7),fract(a*29.3))-.5)*.45;float R=.55*(1.-vH/len);if(R<=0.||length(f-o)>R+.06)discard;cc*=mix(.86,1.20,fract(a*17.9));}cc*=mix(1.,mix(.52,1.12,vH),FURK)*mix(.55,1.,vC.y);
/* gold, silver or bronze: the hairs shine like metal thread, and here and there one catches the sun */
if(uAu>.5&&kd<.5){glossC=.34;metalC=.3;float gl=c3(floor(vR*210.)),tw=pow(.5+.5*sin(uN*2.3+gl*90.),12.);cc=mix(cc,cc*uAuT,.8);vec3 sheen=uAuC*pow(.5+.5*sin(vR.y*52.+vR.z*24.-uN*1.4),9.);glowC+=uBase*.17+sheen*.16*mix(.4,1.,vC.y)+(uAuC*1.4+.1)*step(.985,gl)*tw;}}
else if(kd<1.5){float sd=sign(vR.x);vec3 e=((vR-uHd)/HSC-vec3(sd*${EYE[0]},${EYE[1].toFixed(4)},${EYE[2]}))/${ER};e.x-=sd*.16;e.y-=.02;float up=uLid.x-.12*e.x*e.x-uLid.x*.0,dn=uLid.y+.16*e.x*e.x;if(e.y>up||e.y<dn){float cr=min(abs(e.y-up),abs(e.y-dn));cc=uBase*mix(.25,.80,smoothstep(0.,.10,cr));}else{vec2 q=e.xy-uGz;float d=length(q),pw=mix(.20,.60,uPup);float p=length(q/vec2(pw,mix(.62,.62,uPup)));vec3 ir=uEyeC*(.62+.55*smoothstep(-.8,.7,-e.y))*(.82+.36*n3(vec3(atan(q.x,q.y)*8.,d*3.,1.)));ir*=mix(1.,.22,smoothstep(.74,.92,d));cc=mix(vec3(.004),ir,smoothstep(.92,1.06,p));cc*=mix(.35,1.,smoothstep(0.,.35,min(up-e.y,e.y-dn)));glowC=ir*.16*smoothstep(.95,1.05,p)+vec3(1.5)*smoothstep(.20,.13,length(e.xy-vec2(-.24,.34)))+vec3(.4)*smoothstep(.10,.05,length(e.xy-vec2(.25,-.25)));glossC=.12;}}
else if(kd<2.5){cc=uNose*(.8+.4*n3(vR*900.));glossC=.38;}else if(kd<3.5){cc=vC.w>.5?vec3(.62,.17,.18):vec3(.09,.012,.014);glossC=.4;}
else if(kd<5.5){cc=uCol;glossC=.55;}else if(kd<6.5){cc=uTagC;glossC=.32;metalC=.75;}else if(kd<7.5){cc=uBellC*(.35+.65*step(.0012,abs(vR.y-uHd.y+.0465)));glossC=.25;metalC=.8;}
else if(kd<8.5){cc=mix(vec3(.010,.060,.036),vec3(.016,.088,.052),vC.w)*(.85+.3*n3(vR*600.));}else if(kd<9.5){cc=vec3(.56,.36,.075);glossC=vC.w>.5?.6:.34;metalC=vC.w>.5?0.:.6;}else if(kd<10.5){cc=vC.w>.5?vec3(.50,.02,.03):vec3(.60,.62,.65);glossC=.28;metalC=vC.w>.5?0.:.7;}else cc=vec3(.85);
diffuseColor.rgb=cc;`;

  /* the shape is the same for every cat, so it is made once. Whoever needs it next carries on with the same work */
  const SHAPE = {};
  function build(o) {
    const layers = Math.max(1, o.layers || 1), col = () => ({ value: new T.Color() }), U = { uHd: { value: new V3() }, uBase: col(), uMark: col(), uEyeC: col(), uNose: col(), uEar: col(), uCol: col(), uTagC: col(), uBellC: col(), uAu: { value: 0 }, uAuC: { value: new V3() }, uAuT: { value: new V3() }, uSt: { value: 0 }, uRg: { value: 0 }, uLong: { value: 0 }, uTag: { value: 1 }, uBell: { value: 0 }, uBag: { value: 1 }, uFq: { value: 420 }, uPup: { value: .5 }, uLid: { value: new T.Vector2(.66, -.80) }, uGz: { value: new T.Vector2() }, uN: { value: 0 } };
    const kit = SHAPE[!!o.fine] = SHAPE[!!o.fine] || (raw => ({ raw, job: make(raw, o.fine), at: null }))({ p: [], n: [], k: [], b: [], w: [], ix: [] }), raw = kit.raw, self = { U, layers, mesh: null, bones: null, root: new T.Group(),
      work(ms) { if (self.mesh) return true; if (kit.at) { done(); return true; } const t = performance.now(); let r; do r = kit.job.next(); while (!r.done && performance.now() - t < ms); if (!r.done) return false; done(); return true; },
      set(p) { pose(p); for (let i = 0; i < NB; i++) self.bones[i].matrix.copy(BM[i]); if (self.hold) self.hold(self); },
      wear(c) { for (const [k, u] of [['base', 'uBase'], ['mark', 'uMark'], ['eye', 'uEyeC'], ['nose', 'uNose'], ['ear', 'uEar'], ['collar', 'uCol']]) U[u].value.set(c[k]); U.uTagC.value.set(c.tag || '#000'); U.uBellC.value.set(c.bell || '#000'); U.uTag.value = c.tag ? 1 : 0; U.uBell.value = c.bell ? 1 : 0; U.uAu.value = c.gold ? 1 : 0; if (c.gold) { U.uAuC.value.set(...[[1, .80, .34], [.80, .88, 1], [1, .56, .30]][c.gold - 1]); U.uAuT.value.set(...[[1.12, 1.04, .72], [.98, 1.02, 1.08], [1.12, .96, .80]][c.gold - 1]); } self.coat = c; if (self.mesh) { crown(c.hat ? {} : c); CatWear.fit(self, c.wear); } U.uSt.value = c.stripes; U.uRg.value = c.rings; U.uLong.value = c.long; } };
    /* the crown of the month's best three: a ring with five points, pearls on the tips and stones in the band. It sits between the ears and goes wherever the head goes */
    let ring = null;
    function crown(c) {
      if (!c.gold) { if (ring) ring.visible = false; return; }
      if (!ring) {
        const n = 60, R = .0365, P = [], ix = [], top = i => .0150 + .0215 * Math.pow(Math.abs(cos(i / n * PI * 5)), 1.6), at = (i, r, y) => P.push(sin(i / n * 2 * PI) * r, y, cos(i / n * 2 * PI) * r);
        for (let i = 0; i <= n; i++) { const h = top(i), w = R * (1 + h * 4.5); at(i, R, 0); at(i, w, h); at(i, w - .0032, h); at(i, R - .0032, 0); } for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4; ix.push(a, a + 4, b, b, a + 4, b + 4); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); ring = new T.Group(); ring.metal = new T.MeshStandardMaterial({ metalness: .72, roughness: .26, side: T.DoubleSide, envMapIntensity: 1.3 }); ring.gem = new T.MeshStandardMaterial({ metalness: .1, roughness: .12, envMapIntensity: 1.3 });
        const put = (geo, m, r, y, a) => { const o = new T.Mesh(geo, m); o.position.set(sin(a) * r, y, cos(a) * r); ring.add(o); }, ball = new T.SphereGeometry(.0050, 10, 8), stone = new T.SphereGeometry(.0058, 10, 8), rim = new T.TorusGeometry(R, .0024, 6, 40).rotateX(PI / 2);
        put(g, ring.metal, 0, 0, 0); put(rim, ring.metal, 0, .0010, 0); put(rim, ring.metal, 0, .0125, 0); for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; put(ball, ring.metal, R * 1.155, .0385, a); put(stone, ring.gem, R + .0014, .0068, a); }
        ring.position.set(0, .0905 * HS, -.004); ring.rotation.x = -.10; ring.scale.setScalar(1.1); self.bones[2].add(ring);
      }
      ring.visible = true; ring.metal.color.set(c.crown); ring.metal.emissive.set(c.crown); ring.metal.emissiveIntensity = .16; ring.gem.color.set(['#c81e3a', '#2f6fd0', '#2f9a5a'][c.gold - 1]); ring.gem.emissive.copy(ring.gem.color); ring.gem.emissiveIntensity = .25;
    }
    function done() {
      const g = new T.InstancedBufferGeometry(); if (!kit.at) { const l = kit.at = {}, f = (n, a, s, C = Float32Array) => { l[n] = new T.BufferAttribute(new C(a), s); }; f('position', raw.p, 3); f('normal', raw.n, 3); f('aC', raw.k, 4); f('skinIndex', raw.b, 4, Uint16Array); f('skinWeight', raw.w, 4); g.setIndex(raw.ix); kit.ix = g.index; for (const k in raw) if (k !== 'head') raw[k] = []; } for (const n in kit.at) g.setAttribute(n, kit.at[n]); g.setIndex(kit.ix); g.instanceCount = layers; g.setAttribute('aH', new T.InstancedBufferAttribute(new Float32Array(Array.from({ length: layers }, (_, i) => layers > 1 ? i / (layers - 1) : 0)), 1)); U.uHd.value.fromArray(raw.head);
      const m = new T.MeshStandardMaterial({ roughness: .92, metalness: 0, envMapIntensity: .4 }); m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = VERT + sh.vertexShader.replace('#include <begin_vertex>', VERT2); sh.fragmentShader = FRAG + sh.fragmentShader.replace('#include <map_fragment>', MAP.replace('FURK', layers > 1 ? '1.' : '0.')).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=glossC>0.?glossC:roughness;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metalC;').replace('#include <opaque_fragment>', `if(vC.x<.5){float rf=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.6);outgoingLight+=(uBase*.7+.05)*rf*.55*(.35+.65*vC.y);}outgoingLight+=glowC;\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'cat' + (layers > 1);
      const mesh = self.mesh = new T.SkinnedMesh(g, m), bones = self.bones = Array.from({ length: NB }, () => { const b = new T.Bone(); b.matrixAutoUpdate = false; return b; }); pose(STAND); const inv = BM.map(b => b.clone().invert()); bones.forEach((b, i) => { b.matrix.copy(BM[i]); mesh.add(b); }); mesh.bind(new T.Skeleton(bones, inv), new T.Matrix4()); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true;
      const dm = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); dm.onBeforeCompile = sh => { sh.uniforms.uBag = U.uBag; sh.vertexShader = 'attribute float aH;attribute vec4 aC;uniform float uBag;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nif(aH>0.||aC.x>7.5&&aC.x<10.5&&uBag<.5)gl_Position=vec4(9.,9.,9.,1.);'); }; mesh.customDepthMaterial = dm; self.root.add(mesh); self.root.visible = false;
    }
    return self;
  }
  /* a putt must stay in sight. True if a cat at x, z would sit on the line of the putt (from the ball past the hole, and wherever the player aims) or, seen from eye, in front of the ball, the hole or that line.
     ball, pin: { x, z }, aim: the direction, room: metres to keep free beside the line */
  function inWay(x, z, eye, ball, pin, aim, room = .7) {
    const L = Math.hypot(pin.x - ball.x, pin.z - ball.z), a0 = Math.atan2(pin.x - ball.x, ball.z - pin.z), far = L + 1.4; let was = 0;
    for (const a of [a0, aim]) {
      const fx = Math.sin(a), fz = -Math.cos(a), on = (x - ball.x) * fx + (z - ball.z) * fz, side = (x - ball.x) * -fz + (z - ball.z) * fx;
      if (on > -.3 && on < far && (Math.abs(side) < room || was * side < 0)) return true; if (on > -.3 && on < far) was = side;
      if (eye) for (let i = 0; i <= 6; i++) {
        const k = L * i / 6, tx = ball.x + fx * k - eye.x, tz = ball.z + fz * k - eye.z, d2 = tx * tx + tz * tz, u = ((x - eye.x) * tx + (z - eye.z) * tz) / d2; if (u < .02 || u > 1.02) continue;
        if (Math.abs((x - eye.x) * tz - (z - eye.z) * tx) / Math.sqrt(d2) < .34 * SCALE && (1 - u) * (eye.y - (ball.y || 0)) < .62 * SCALE) return true;
      }
    }
    return false;
  }
  return { build, inWay, POSES, STAND, mk, blend, walk, run, leap, SCALE, ss, cl, mix, J };
})();
