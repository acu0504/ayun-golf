/* Turns one hole of a course file into a 3D scene and a ground the ball can roll on. */
const Course3D = (() => {
  const T = THREE, S = { r: 0, f: 1, g: 2, b: 3, w: 4, t: 5 }, STEP = 2, PAD = 130, OB = 58, Y = Scenery;
  const rng = Y.rng;
  const bil = (g, x, z, k = 1) => {
    const u = Math.max(0, Math.min(g.w - 1.001, (x - g.x) / g.s)), v = Math.max(0, Math.min(g.h - 1.001, (z - g.y) / g.s)), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * g.w + i;
    return ((g.z[o] * (1 - a) + g.z[o + 1] * a) * (1 - b) + (g.z[o + g.w] * (1 - a) + g.z[o + g.w + 1] * a) * b) * k;
  };
  const box = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); } return [a, b, c, d]; };
  const inside = (p, x, y) => { let r = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) r = !r; return r; };
  function scan(p, x0, y0, s, w, h, fn) {      // visit every grid cell inside a polygon
    const [, b, , d] = box(p);
    for (let j = Math.max(0, Math.floor((b - y0) / s)); j <= Math.min(h - 1, Math.ceil((d - y0) / s)); j++) {
      const y = y0 + (j + .5) * s, xs = [];
      for (let i = 0, k = p.length - 2; i < p.length; k = i, i += 2) if ((p[i + 1] > y) !== (p[k + 1] > y)) xs.push((p[k] - p[i]) * (y - p[i + 1]) / (p[k + 1] - p[i + 1]) + p[i]);
      xs.sort((m, n) => m - n);
      for (let q = 0; q + 1 < xs.length; q += 2) for (let i = Math.max(0, Math.ceil((xs[q] - x0) / s - .5)); i <= Math.min(w - 1, (xs[q + 1] - x0) / s - .5); i++) fn(i, j);
    }
  }
  const segd = (x, y, path) => { let m = 1e18; for (let i = 1; i < path.length; i++) { const p = path[i - 1], q = path[i], ax = p[0], ay = p[1], ux = q[0] - ax, uy = q[1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy || 1))), ex = x - ax - t * ux, ey = y - ay - t * uy, d = ex * ex + ey * ey; if (d < m) m = d; } return Math.sqrt(m); };

  function prep(raw) {                         // decimetres to metres, once
    if (raw.ready) return raw;
    raw.grid.z = raw.grid.z.map(v => Math.max(raw.floor || 0, v / 10)); raw.far.z = raw.far.z.map(v => Math.max(raw.floor || -1, v));
    const m = a => a.map(v => v / 10);
    // shores and bunkers are traced with straight pieces: their corners are cut again and again, so they curve
    const curve = p => { for (let r = 0; r < 3 && p.length < 500; r++) { const q = [], n = p.length; for (let i = 0; i < n; i += 2) { const ax = p[i], ay = p[i + 1], bx = p[(i + 2) % n], by = p[(i + 3) % n]; if (Math.hypot(bx - ax, by - ay) < 1.2) { q.push((ax + bx) / 2, (ay + by) / 2); continue; } q.push(ax * .75 + bx * .25, ay * .75 + by * .25, ax * .25 + bx * .75, ay * .25 + by * .75); } p = q; } return p; };
    raw.feats = raw.feats.map(([k, p]) => ({ k, p: k === 'w' || k === 'b' ? curve(m(p)) : m(p) })); raw.wood = raw.wood.map(m); if (raw.trees) raw.trees = m(raw.trees); raw.bld = raw.bld.map(b => ({ h: b[0], p: m(b.slice(1)) }));
    raw.holes.forEach(h => h.green = m(h.green)); raw.ready = true; return raw;
  }

  function paint(ctx, feats, x0, y0, s, fine, again) {
    const path = p => {     // corners are rounded off, as mowers and rakes leave them
      const n = p.length, X = i => (p[(i + n) % n] - x0) * s, Z = i => (p[(i + 1 + n) % n] - y0) * s; ctx.beginPath(); ctx.moveTo((X(n - 2) + X(0)) / 2, (Z(n - 2) + Z(0)) / 2); for (let i = 0; i < n; i += 2) ctx.quadraticCurveTo(X(i), Z(i), (X(i) + X(i + 2)) / 2, (Z(i) + Z(i + 2)) / 2); ctx.closePath();
    };
    const by = k => feats.filter(f => f.k === k);
    if (fine && !again) { ctx.lineJoin = 'round'; for (const f of by('f').concat(by('g'), by('t'))) { path(f.p); ctx.strokeStyle = '#4f6733'; ctx.lineWidth = 6 * s; ctx.stroke(); } }
    for (const f of by('f')) {
      path(f.p); ctx.fillStyle = '#597536'; ctx.fill();
      if (fine) {                              // mowing stripes along the fairway's long side
        const b = box(f.p); ctx.save(); path(f.p); ctx.clip(); ctx.fillStyle = 'rgba(126,150,84,.24)'; const n = f.p.length / 2; let mx = 0, my = 0, xx = 0, yy = 0, xy = 0;
        for (let i = 0; i < f.p.length; i += 2) { mx += f.p[i] / n; my += f.p[i + 1] / n; } for (let i = 0; i < f.p.length; i += 2) { const a = f.p[i] - mx, c = f.p[i + 1] - my; xx += a * a; yy += c * c; xy += a * c; }
        ctx.translate((mx - x0) * s, (my - y0) * s); ctx.rotate(Math.atan2(2 * xy, xx - yy) / 2); const L = Math.hypot(b[2] - b[0], b[3] - b[1]) * s;
        for (let y = -L; y < L; y += 14 * s) ctx.fillRect(-L, y, 2 * L, 7 * s); ctx.restore();
      }
    }
    for (const f of by('t')) { path(f.p); ctx.fillStyle = '#628040'; ctx.fill(); }
    for (const f of by('g')) {
      path(f.p); ctx.fillStyle = '#678e49'; ctx.fill();
      if (fine) { const b = box(f.p); ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(138,170,98,.34)'; for (let x = b[0]; x < b[2]; x += 3) ctx.fillRect((x - x0) * s, (b[1] - y0) * s, 1.5 * s, (b[3] - b[1]) * s); ctx.restore(); }
    }
    for (const f of by('b')) { path(f.p); if (fine) { ctx.strokeStyle = '#4a6229'; ctx.lineWidth = 1.5 * s; ctx.stroke(); } ctx.fillStyle = '#dacb9c'; ctx.fill();
      if (fine) { const kx = -Y.SUN.x / Math.hypot(Y.SUN.x, Y.SUN.z), kz = -Y.SUN.z / Math.hypot(Y.SUN.x, Y.SUN.z); ctx.save(); path(f.p); ctx.clip(); for (const [col, off, blur] of [['rgba(255,247,222,.8)', -.7, .8], ['rgba(96,78,42,.5)', .75, .7]]) { ctx.shadowColor = col; ctx.shadowBlur = blur * s; ctx.shadowOffsetX = kx * off * s; ctx.shadowOffsetY = kz * off * s; path(f.p); ctx.strokeStyle = col; ctx.lineWidth = .25 * s; ctx.stroke(); } ctx.restore(); } }
    for (const f of by('w')) { path(f.p); if (fine) { ctx.strokeStyle = '#4d592c'; ctx.lineWidth = 3.2 * s; ctx.globalAlpha = .5; ctx.stroke(); ctx.globalAlpha = 1; ctx.strokeStyle = '#3e3d24'; ctx.lineWidth = 1.5 * s; ctx.stroke(); } ctx.fillStyle = '#2f7486'; ctx.fill(); }
  }
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

  /* fewer triangles for a TV: a block of 4 by 4 that is nearly flat becomes a fan round its middle.
     The sides keep the points a finer neighbour uses, so no gaps open. */
  function thin(w, h, pos) {
    const K = 4, bw = Math.floor((w - 1) / K), bh = Math.floor((h - 1) / K), even = new Uint8Array(bw * bh), y = (i, j) => pos[(j * w + i) * 3 + 1], ix = [], is = (a, b) => a >= 0 && b >= 0 && a < bw && b < bh && even[b * bw + a];
    for (let b = 0; b < bh; b++) for (let a = 0; a < bw; a++) {
      const i = a * K, j = b * K, c = y(i + 2, j + 2), q = [y(i, j), y(i, j + K), y(i + K, j + K), y(i + K, j)]; let ok = 1;
      for (let v = 0; v <= K && ok; v++) for (let u = 0; u <= K; u++) {
        // the height of the fan here: which of its four sides are we towards?
        const X = u / 2 - 1, Z = v / 2 - 1, m = Math.max(Math.abs(X), Math.abs(Z)); let e = c;
        if (m) { const X1 = X / m, Z1 = Z / m, s0 = Math.abs(X) >= Math.abs(Z) ? (X > 0 ? q[3] + (q[2] - q[3]) * (Z1 + 1) / 2 : q[0] + (q[1] - q[0]) * (Z1 + 1) / 2) : (Z > 0 ? q[1] + (q[2] - q[1]) * (X1 + 1) / 2 : q[0] + (q[3] - q[0]) * (X1 + 1) / 2); e = c + (s0 - c) * m; }
        if (Math.abs(y(i + u, j + v) - e) > .05) { ok = 0; break; }
      }
      even[b * bw + a] = ok;
    }
    const cell = (i, j) => { const o = j * w + i; ix.push(o - w - 1, o - 1, o - w, o - w, o - 1, o); };
    for (let j = 1; j < h; j++) for (let i = 1; i < w; i++) if (!is((i - 1) / K | 0, (j - 1) / K | 0)) cell(i, j);
    for (let b = 0; b < bh; b++) for (let a = 0; a < bw; a++) if (even[b * bw + a]) {
      const o = b * K * w + a * K, c = o + 2 * w + 2, l = []; const side = (from, step, near) => { for (let k = 0; k < K; k += near ? K : 1) l.push(from + step * k); };
      side(o, w, is(a - 1, b)); side(o + K * w, 1, is(a, b + 1)); side(o + K * w + K, -w, is(a + 1, b)); side(o + K, -1, is(a, b - 1));
      for (let k = 0; k < l.length; k++) ix.push(c, l[k], l[(k + 1) % l.length]);
    }
    return ix;
  }
  function gridMesh(w, h, x0, z0, s, height, color, mat, skirt, few) {
    const n = w * h, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = color && new Float32Array(n * 3); let ix = [];
    for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o++) {
      const x = x0 + i * s, z = z0 + j * s; let y = height(x, z); if (skirt && (!i || !j || i === w - 1 || j === h - 1)) y -= skirt;
      pos.set([x, y, z], o * 3); uv.set([i / (w - 1), 1 - j / (h - 1)], o * 2); if (col) col.set(color(x, y, z), o * 3);
      if (i && j && !few) ix.push(o - w - 1, o - 1, o - w, o - w, o - 1, o);
    }
    if (few) ix = thin(w, h, pos);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); if (col) g.setAttribute('color', new T.BufferAttribute(col, 3));
    g.setIndex(n > 65535 ? new T.BufferAttribute(new Uint32Array(ix), 1) : ix); g.computeVertexNormals(); return new T.Mesh(g, mat);
  }
  let TREES, FAR, TUFT, LUMP, CARDS, MOWN = null, WOOD = null, TV_R = null, WD = null; const SP = [...Y.SPREAD], TL = [...Y.TALL];
  /* the trees, light and ground of the place this course is in */
  function place(raw) { Worlds.use(raw.world); const w = Worlds.now; if (w !== WD) { for (const l of [TREES, FAR, LUMP]) if (l) l.forEach(g => g.dispose()); TREES = FAR = LUMP = null; if (CARDS) { CARDS.rt.dispose(); CARDS = null; } if (WOOD) { WOOD.dispose(); WOOD = null; } WD = w; Object.assign(Y.SPREAD, w ? w.spread : SP); Object.assign(Y.TALL, w ? w.tall : TL); } }

  function build(raw, holeIndex, quality) {
    Worlds.marks = raw.marks || null; place(raw); prep(raw); const h = raw.holes[holeIndex], group = new T.Group(), R = rng(holeIndex * 7919 + raw.lon * 1e4 | 0), casters = []; { const a = h.path[0], b = h.path[h.path.length - 1]; Effects.aim(b[0] - a[0], b[1] - a[1], WD ? WD.sunAt : holeIndex % 2 ? 1.02 : -1.02); }
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of h.path) { x0 = Math.min(x0, x - PAD); z0 = Math.min(z0, z - PAD); x1 = Math.max(x1, x + PAD); z1 = Math.max(z1, z + PAD); }
    const w = Math.ceil((x1 - x0) / STEP) + 1, d = Math.ceil((z1 - z0) / STEP) + 1; x1 = x0 + (w - 1) * STEP; z1 = z0 + (d - 1) * STEP;
    const feats = raw.feats.filter(f => { const b = f.b || (f.b = box(f.p)); return b[0] < x1 && b[2] > x0 && b[1] < z1 && b[3] > z0; });
    // what is underfoot, one cell per metre
    const sw = Math.ceil(x1 - x0) + 1, sh = Math.ceil(z1 - z0) + 1, surf = new Uint8Array(sw * sh);
    for (const k of ['f', 't', 'g', 'b', 'w']) for (const f of feats) if (f.k === k) scan(f.p, x0, z0, 1, sw, sh, (i, j) => surf[j * sw + i] = S[k]);
    // ground: real elevation, then shape water, sand and greens into it
    const G = { x: x0, y: z0, s: STEP, w, h: d, z: new Float32Array(w * d) };
    for (let j = 0, o = 0; j < d; j++) for (let i = 0; i < w; i++, o++) G.z[o] = bil(raw.grid, x0 + i * STEP, z0 + j * STEP);
    const base = (x, z) => bil(raw.grid, x, z), bed = (x, z) => bil(G, x, z), height = WD && WD.sea ? (x, z) => Math.max(-.4, bil(G, x, z)) : bed, pools = [];      // a ball stops at the top of the sea, not at the bottom
    for (const f of feats) {
      if (f.k === 'g') {                       // keep greens puttable: at most a 2.4 % tilt, plus a gentle swell
        const b = f.b, cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2, r = Math.max(b[2] - b[0], b[3] - b[1]) / 2, c = base(cx, cz);
        let gx = (base(cx + 15, cz) - base(cx - 15, cz)) / 30, gz = (base(cx, cz + 15) - base(cx, cz - 15)) / 30; const l = Math.hypot(gx, gz), k = l > .024 ? .024 / l : 1; gx *= k; gz *= k; const ph = (cx + cz) % 6;
        for (let j = 0, o = 0; j < d; j++) for (let i = 0; i < w; i++, o++) { const x = x0 + i * STEP, z = z0 + j * STEP, q = Math.hypot(x - cx, z - cz); if (q > r + 26) continue; const m = Math.max(0, Math.min(1, (r + 26 - q) / 22)), e = m * m * (3 - 2 * m); G.z[o] = G.z[o] * (1 - e) + (c + .5 + gx * (x - cx) + gz * (z - cz) + .1 * Math.sin(x / 7 + ph) * Math.cos(z / 8)) * e; }
      }
    }
    for (const f of feats) if (f.k === 'w') {
      let lo = 1e9, hi = -1e9; for (let i = 0; i < f.p.length; i += 2) { const y = base(f.p[i], f.p[i + 1]); lo = Math.min(lo, y); hi = Math.max(hi, y); }
      const flat = hi - lo < 16; f.y = lo - .35; if (hi - lo >= 5) { const l = []; for (let i = 0; i < f.p.length; i += 2) l.push(base(f.p[i], f.p[i + 1])); l.sort((a, b) => a - b); f.y = l[l.length * .3 | 0] - .2; } if (raw.trees && flat) for (const q of feats) if (q.k === 'g' && f.b[0] < q.b[2] + 22 && f.b[2] > q.b[0] - 22 && f.b[1] < q.b[3] + 22 && f.b[3] > q.b[1] - 22) { let m = 1e9; const c = [(q.b[0] + q.b[2]) / 2, (q.b[1] + q.b[3]) / 2]; for (let i = 0; i < f.p.length; i += 2) m = Math.min(m, Math.hypot(f.p[i] - c[0], f.p[i + 1] - c[1])); if (m < 34) f.y = Math.max(f.y, height(...c) - 1.5); } if (flat) pools.push(f);
      if (!flat) { scan(f.p, x0 - STEP / 2, z0 - STEP / 2, STEP, w, d, (i, j) => { G.z[j * w + i] -= .4; }); continue; }
      // a gentle bank down to the water, shelving off underneath it. The height follows the distance to the shore, so the edge is smooth
      const wet = new Set(); scan(f.p, x0 - STEP / 2, z0 - STEP / 2, STEP, w, d, (i, j) => wet.add(j * w + i)); const rim = new Set(), shore = []; for (let i = 0; i <= f.p.length; i += 2) shore.push([f.p[i % f.p.length], f.p[(i + 1) % f.p.length]]);
      for (const o of wet) { const i = o % w, j = o / w | 0; if (wet.has(o - 1) && wet.has(o + 1) && wet.has(o - w) && wet.has(o + w)) { G.z[o] = f.y - 1; continue; } for (let a = -5; a < 6; a++) for (let b = -5; b < 6; b++) if (i + a >= 0 && j + b >= 0 && i + a < w && j + b < d) rim.add((j + b) * w + i + a); }
      for (const o of rim) { const q = segd(x0 + (o % w) * STEP, z0 + (o / w | 0) * STEP, shore); const t = Math.min(1, q / 10), e = t * t * (3 - 2 * t); G.z[o] = wet.has(o) ? f.y - Math.min(1, .16 * q + .02 * q * q) : (f.y + .15 * q + .02 * q * q) * (1 - e) + G.z[o] * e; }
    }
    // tees are built level, with a short bank round them
    for (const f of feats) if (f.k === 't') {
      const b = f.b, cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2; if (Math.max(b[2] - b[0], b[3] - b[1]) > 70) continue;
      const y = height(cx, cz) + .25, ring = []; for (let i = 0; i <= f.p.length; i += 2) ring.push([f.p[i % f.p.length], f.p[(i + 1) % f.p.length]]);
      const i0 = Math.max(0, Math.floor((b[0] - 9 - x0) / STEP)), i1 = Math.min(w - 1, Math.ceil((b[2] + 9 - x0) / STEP)), j0 = Math.max(0, Math.floor((b[1] - 9 - z0) / STEP)), j1 = Math.min(d - 1, Math.ceil((b[3] + 9 - z0) / STEP));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = x0 + i * STEP, z = z0 + j * STEP; if (surf[Math.floor(z - z0) * sw + Math.floor(x - x0)] === S.w) continue;
        const q = inside(f.p, x, z) ? 0 : Math.max(0, segd(x, z, ring) - 2), m = Math.max(0, 1 - q / 7), e = m * m * (3 - 2 * m); G.z[j * w + i] += (y - G.z[j * w + i]) * e;
      }
    }
    for (const f of feats) if (f.k === 'b') scan(f.p, x0 - STEP / 2, z0 - STEP / 2, STEP, w, d, (i, j) => G.z[j * w + i] -= .45);
    if (WD && WD.sea) for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) if (bed(x0 + i + .5, z0 + j + .5) < .1) surf[j * sw + i] = S.w;
    const surface = (x, z) => { const i = Math.floor(x - x0), j = Math.floor(z - z0); return i < 0 || j < 0 || i >= sw || j >= sh ? 0 : surf[j * sw + i]; };

    // trees: only where the map shows no play area; mapped woodland is thick, elsewhere they line the hole
    const cutIn = (x, z) => x > x0 + 5 && x < x1 - 5 && z > z0 + 5 && z < z1 - 5, trees = [], want = (quality ? 1300 : Real.tv ? 430 : 720) * (WD ? WD.want : 1), wood = raw.wood.map(p => ({ p, b: box(p) }));
    const free = (x, z, m) => !surface(x, z) && !surface(x + m, z) && !surface(x - m, z) && !surface(x, z + m) && !surface(x, z - m);
    if (raw.trees) {                          // traced courses: every tree stands where the satellite picture shows one, and the woods are filled in
      // the way out from the tee stays open: a lane that widens towards the fairway
      const shot = (x, z, r) => { const d = segd(x, z, h.path), t = Math.hypot(x - h.path[0][0], z - h.path[0][1]); return t < 12 || d < 5 + r + Math.min(9, t * .08); };
      const pick = (r, q) => raw.oil && q < .5 ? 5 : r > 4.4 ? 0 : r > 3 ? q < .62 ? 1 : 0 : q < .4 ? 2 : q < .72 ? 1 : 3;
      for (let i = 0; i < raw.trees.length && trees.length < want; i += 3) { const x = raw.trees[i], z = raw.trees[i + 1], r = raw.trees[i + 2]; if (!cutIn(x, z) || surface(x, z) || shot(x, z, r)) continue; const kind = pick(r, R()); trees.push({ x, z, y: height(x, z), kind, s: Math.max(.62, Math.min(1.35, r / Y.SPREAD[kind] * 1.12)), r: R() * 6.28, far: segd(x, z, h.path) > 62 }); }
      for (let k = 0; k < want * 5 && trees.length < want; k++) {
        const x = x0 + 6 + R() * (x1 - x0 - 12), z = z0 + 6 + R() * (z1 - z0 - 12); if (!wood.some(o => x > o.b[0] && x < o.b[2] && z > o.b[1] && z < o.b[3] && inside(o.p, x, z)) || !free(x, z, 5) || shot(x, z, 4)) continue;
        const q = R(), kind = raw.oil && q < .8 ? 5 : q < .36 ? 0 : q < .66 ? 1 : q < .8 ? 2 : q < .84 ? 3 : 4; trees.push({ x, z, y: height(x, z), kind, s: kind === 5 ? .85 + R() * .35 : .72 + R() * .7, r: R() * 6.28, far: segd(x, z, h.path) > 62 });
      }
    } else for (let k = 0; k < want * 7 && trees.length < want; k++) {
      const x = x0 + 6 + R() * (x1 - x0 - 12), z = z0 + 6 + R() * (z1 - z0 - 12), dl = segd(x, z, h.path); if (dl < 21 || !free(x, z, 6)) continue;
      const [tx, tz] = h.path[0]; if (Math.hypot(x - tx, z - tz) < 26) continue;
      const inWood = wood.some(o => x > o.b[0] && x < o.b[2] && z > o.b[1] && z < o.b[3] && inside(o.p, x, z)), clump = Math.sin(x * .045) * Math.sin(z * .05 + 1) + Math.sin((x + z) * .021);
      if (!inWood && R() > .16 + Math.max(0, clump) * .75 + (dl < 46 ? .2 : 0)) continue;
      const q = R(), kind = raw.oil && q < .82 && dl > 30 ? 5 : q < .34 ? 0 : q < .6 ? 1 : q < .75 ? 2 : q < .8 ? 3 : 4, s = kind === 5 ? .85 + R() * .35 : .72 + R() * .7; trees.push({ x, z, y: height(x, z), kind, s, r: R() * 6.28, far: dl > 62 });
    }
    if (WD) for (const t of trees.splice(0)) if (WD.clear(t)) { t.kind = WD.kinds(R(), t); trees.push(t); }
    // paint
    const px = Math.min(quality ? 6 : 3, (quality ? 4096 : Real.tv ? 1400 : 2048) / Math.max(x1 - x0, z1 - z0)), c = canvas((x1 - x0) * px | 0, (z1 - z0) * px | 0), g = c.getContext('2d');
    const soil = k => { g.fillStyle = WD ? WD[k] || WD.base : '#46562a'; g.fillRect(0, 0, c.width, c.height); }; soil('map');      // the little map shows the land in its own colour; the ground itself needs the dark green that means rough
    for (let i = 0; i < (Real.tv ? 400 : 1500); i++) { const q = R() < .5 ? '40,58,24' : '104,112,52', X = R() * c.width, Y_ = R() * c.height, r = (2 + R() * 9) * px, f = g.createRadialGradient(X, Y_, 0, X, Y_, r); f.addColorStop(0, `rgba(${q},.22)`); f.addColorStop(1, `rgba(${q},0)`); g.fillStyle = f; g.fillRect(X - r, Y_ - r, 2 * r, 2 * r); }
    paint(g, feats, x0, z0, px, true);
    const mini = canvas(c.width >> 1, c.height >> 1); if (WD && WD.sea) { g.fillStyle = '#2f7486'; for (let j = 0; j < sh; j += 2) for (let i = 0; i < sw; i += 2) if (surf[j * sw + i] === S.w) g.fillRect(i * px, j * px, 2 * px + 1, 2 * px + 1); } { const q = mini.getContext('2d'), o = canvas(mini.width, mini.height), e = o.getContext('2d'), k = px / 2; e.fillStyle = 'rgba(12,22,12,.55)'; e.fillRect(0, 0, o.width, o.height); e.globalCompositeOperation = 'destination-out'; e.lineWidth = OB * 2 * k; e.lineCap = e.lineJoin = 'round'; e.beginPath(); for (const [x, z] of h.path) e.lineTo((x - x0) * k, (z - z0) * k); e.stroke(); q.drawImage(c, 0, 0, mini.width, mini.height); q.drawImage(o, 0, 0); }
    if (WD && WD.map) { soil('base'); paint(g, feats, x0, z0, px, true); }
    // fallen leaves and thin, dark grass under the trees
    if (!WD) for (const t of trees) { const r = Y.SPREAD[t.kind] * t.s * .95 * px, X = (t.x - x0) * px, Z = (t.z - z0) * px; if (r < 2) continue; const q = g.createRadialGradient(X, Z, r * .1, X, Z, r); q.addColorStop(0, 'rgba(70,58,34,.62)'); q.addColorStop(.55, 'rgba(64,58,32,.34)'); q.addColorStop(1, 'rgba(60,60,32,0)'); g.fillStyle = q; g.fillRect(X - r, Z - r, 2 * r, 2 * r); }
    paint(g, feats.filter(f => f.k !== 'w'), x0, z0, px, true, true);
    for (const f of pools) { g.beginPath(); for (let i = 0; i < f.p.length; i += 2) g.lineTo((f.p[i] - x0) * px, (f.p[i + 1] - z0) * px); g.closePath(); g.fillStyle = '#3c4226'; g.fill(); }
    // tree shade as a picture, for the distance. Close by, real shadows take over
    const sp_ = px / 2, shc = canvas(c.width / 2 | 0, c.height / 2 | 0), sg = shc.getContext('2d'), KX = -Y.SUN.x / Y.SUN.y, KZ = -Y.SUN.z / Y.SUN.y; sg.fillStyle = '#fff'; sg.fillRect(0, 0, shc.width, shc.height);
    for (const t of trees) {
      const top = Y.TALL[t.kind] * t.s, sp = Y.SPREAD[t.kind] * t.s, bx = t.x - x0, bz = t.z - z0, cx = bx + KX * top, cz = bz + KZ * top, long = (t.kind === 3 ? 7 : t.kind === 0 ? 2.2 : 4) * t.s; if (t.kind !== 4) { sg.strokeStyle = 'rgba(0,0,0,.6)'; sg.lineWidth = Math.max(1, .5 * t.s * sp_); sg.beginPath(); sg.moveTo(bx * sp_, bz * sp_); sg.lineTo(cx * sp_, cz * sp_); sg.stroke(); }
      sg.fillStyle = 'rgba(0,0,0,.2)'; const n = quality ? 26 : Real.tv ? 7 : 14; for (let i = 0; i < n; i++) { const a = R() * 6.283, q = Math.sqrt(R()) * sp, l = (R() - .5) * long, r = sp * (.2 + R() * .26); sg.beginPath(); sg.arc((cx + Math.cos(a) * q * .85 + KX * l) * sp_, (cz + Math.sin(a) * q * .85 + KZ * l) * sp_, r * sp_, 0, 7); sg.fill(); }
    }
    const TV = Real.tv; if (TV) { g.globalCompositeOperation = 'multiply'; g.globalAlpha = .62; g.drawImage(shc, 0, 0, c.width, c.height); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; shc.width = shc.height = 1; }
    const shade = new T.CanvasTexture(shc); shade.anisotropy = 4;
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = TV ? 2 : 8;
    const land = gridMesh(w, d, x0, z0, STEP, bed, null, TV ? Y.flat.ground(tex) : Y.ground(new T.MeshLambertMaterial({ map: tex }), false, shade), 14, TV); land.receiveShadow = true; group.add(land);
    // the rest of the course around it
    const M = raw.grid, mw = (M.w - 1) * M.s, md = (M.h - 1) * M.s, mp = Math.min(1, (TV ? 900 : 1600) / Math.max(mw, md)), mc = canvas(mw * mp | 0, md * mp | 0), mg = mc.getContext('2d');
    mg.fillStyle = WD ? WD.base : '#46562a'; mg.fillRect(0, 0, mc.width, mc.height); paint(mg, raw.feats, M.x, M.y, mp, false);
    const mt = new T.CanvasTexture(mc); mt.colorSpace = T.SRGBColorSpace; mt.anisotropy = 4;
    const cut = (x, z, m) => x > x0 + m && x < x1 - m && z > z0 + m && z < z1 - m, F = raw.far;
    const mid = gridMesh(M.w, M.h, M.x, M.y, M.s, (x, z) => { const e = Math.min(x - M.x, z - M.y, M.x + mw - x, M.y + md - z), k = Math.max(0, Math.min(1, e / 200)); return (cut(x, z, 18) ? -9 : -.25) + bil(M, x, z) * k + bil(F, x, z) * (1 - k); }, null, TV ? Y.flat.ground(mt) : Y.ground(new T.MeshLambertMaterial({ map: mt })), 20); mid.receiveShadow = true; group.add(mid);
    const lowC = new T.Color('#3a5a28'), hiC = new T.Color('#1f3c1b'), town = new T.Color('#7d8069'), sea = new T.Color('#3b7687'), cc = new T.Color();
    group.add(gridMesh(F.w, F.h, F.x, F.y, F.s, (x, z) => bil(F, x, z) - (x > M.x + 150 && x < M.x + mw - 150 && z > M.y + 150 && z < M.y + md - 150 ? 45 : 1), (x, y, z) => { y = bil(F, x, z); y <= .4 ? cc.copy(sea) : cc.copy(lowC).lerp(town, Math.max(0, .45 * Math.sin(x / 700) * Math.cos(z / 900))).lerp(hiC, Math.min(1, y / 160)); return [cc.r, cc.g, cc.b]; }, TV ? Y.flat.far() : Y.ground(new T.MeshLambertMaterial({ vertexColors: true }), true), 0));
    // water
    let reeds = null, shore = null; if (quality && pools.length && !(WD && WD.sea)) { const k = Math.min(4, 1536 / Math.max(x1 - x0, z1 - z0)), e = canvas((x1 - x0) * k | 0, (z1 - z0) * k | 0), q = e.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, e.width, e.height); q.lineJoin = 'round';
      for (const f of pools) { q.beginPath(); for (let i = 0; i < f.p.length; i += 2) q.lineTo((f.p[i] - x0) * k, (f.p[i + 1] - z0) * k); q.closePath(); q.fillStyle = '#000'; q.fill(); q.save(); q.clip(); for (let i = 1; i <= 24; i++) { const v = i / 24 * 255 | 0; q.strokeStyle = `rgb(${v},${v},${v})`; q.lineWidth = 6.4 * (1 - i / 25) * k; q.stroke(); } q.restore(); }
      const t = new T.CanvasTexture(e); t.flipY = false; t.generateMipmaps = false; t.minFilter = T.LinearFilter; shore = { tex: t, box: new T.Vector4(x0, z0, x1 - x0, z1 - z0) }; }
    if (shore && !WD) reeds = pools;
    const wm = TV ? Y.flat.water() : Y.water(shore); Effects.mirror.pools = []; Effects.mirror.mat = wm;
    for (const f of pools) { const s = new T.Shape(), n = f.p.length; let area = 0; for (let i = 0; i < n; i += 2) area += f.p[i] * f.p[(i + 3) % n] - f.p[(i + 2) % n] * f.p[i + 1]; const sg = area > 0 ? 1 : -1;      // the sheet of water runs a little under the bank
      for (let i = 0; i < n; i += 2) { const ax = f.p[(i + n - 2) % n], ay = f.p[(i + n - 1) % n], bx = f.p[(i + 2) % n], by = f.p[(i + 3) % n], l = Math.hypot(bx - ax, by - ay) || 1; s[i ? 'lineTo' : 'moveTo'](f.p[i] + (by - ay) / l * 1.6 * sg, f.p[i + 1] - (bx - ax) / l * 1.6 * sg); } const q = new T.ShapeGeometry(s), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), f.y, p.getY(i)); const ix = q.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } q.computeVertexNormals(); const pm = new T.Mesh(q, wm); group.add(pm); q.computeBoundingSphere(); Effects.mirror.pools.push({ m: pm, y: f.y }); }
    if (WD && WD.sea) { const q = new T.PlaneGeometry(2, 2, TV ? 40 : 24, TV ? 40 : 24).rotateX(-Math.PI / 2), p = q.attributes.position, far = v => v * (300 + 8700 * v * v), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; for (let i = 0; i < p.count; i++) p.setXYZ(i, cx + far(p.getX(i)), 0, cz + far(p.getZ(i))); { const o = new T.Mesh(q, wm); o.frustumCulled = false; group.add(o); } }      // the sea: small squares near the hole, wide ones far out
    // tree instances
    if (TV && !CARDS) { const l = WD ? WD.trees(Y.maker, Y.CELL, 0) : Y.trees(0); CARDS = Y.cards(TV_R, l, !!WD && !WD.native); l.forEach(q => q.dispose()); TREES = FAR = CARDS.geos; }
    const GROWN = Trees.on && Real.on, stand = []; if (GROWN && !WOOD) WOOD = Trees.bake(TV_R, WD && !WD.native ? WD.trees(Y.maker, Y.CELL, 0) : Trees.grow(), !!WD && !WD.native);
    if (GROWN) TREES = FAR = WOOD.geos; TREES = TREES || (WD ? WD.trees(Y.maker, Y.CELL, 0) : Y.trees(0)); FAR = FAR || (WD ? WD.trees(Y.maker, Y.CELL, 1) : Y.trees(1)); TUFT = TUFT || Y.tuft(); const tm = TV ? Y.cardMat(CARDS.tex) : Y.leafMat('.006', !!WD && !WD.native), ob = new T.Object3D(), co = new T.Color();
    const pose = t => { ob.position.set(t.x, t.y - .15, t.z); ob.rotation.set((t.r % .3 - .15) * .25, t.r, (t.r % .7 - .35) * .12); ob.scale.set(t.s * (.86 + (t.r * 5.7 % 1) * .3), t.s * (.86 + (t.r % 1) * .42), t.s * (.86 + (t.r * 3.3 % 1) * .3)); ob.updateMatrix(); return ob.matrix; }, tint = t => { const q = t.r * 7.3 % 1; if (GROWN && !WD) { const k = .92 + q * .24, w = t.r * 3.1 % 1; return co.setRGB(k * (.94 + w * .20), k, k * (.84 + (t.r * 5.3 % 1) * .16)); } return WD ? co.setScalar(.82 + q * .36) : Real.on ? co.setRGB(.95 + q * .45, .95 + (t.r * 3.1 % 1) * .32, .86 + q * .3) : co.setRGB(.8 + q * .45, .84 + (t.r * 3.1 % 1) * .26, .72 + q * .3); };
    const plant = (geos, l0, near) => GROWN ? stand.push(...l0.map(t => ({ ...t, m: pose(t).clone(), c: tint(t).clone() }))) : geos.forEach((geo, k) => { const l = l0.filter(t => t.kind === k); if (!l.length) return; const m = new T.InstancedMesh(geo, tm, l.length); l.forEach((t, i) => { m.setMatrixAt(i, pose(t)); m.setColorAt(i, tint(t)); }); m.frustumCulled = false; m.receiveShadow = !!near; casters.push(m); group.add(m); });
    plant(TREES, trees.filter(t => !t.far), true); plant(FAR, trees.filter(t => t.far), true);
    // the woods beyond this hole, with fewer leaves each
    const outer = [], cap = quality ? 1500 : TV ? 420 : 650, onCourse = raw.solid || (raw.solid = raw.feats.map(f => ({ p: f.p, b: f.b || (f.b = box(f.p)) }))), cx_ = (x0 + x1) / 2, cz_ = (z0 + z1) / 2, reach = Math.max(x1 - x0, z1 - z0) / 2 + 420;
    for (let k = 0; k < cap * 9 && outer.length < cap; k++) { const x = cx_ + (R() * 2 - 1) * reach, z = cz_ + (R() * 2 - 1) * reach; if (cut(x, z, 0) || x < M.x + 9 || z < M.y + 9 || x > M.x + mw - 9 || z > M.y + md - 9) continue; const w_ = wood.some(o => x > o.b[0] && x < o.b[2] && z > o.b[1] && z < o.b[3] && inside(o.p, x, z)); if (!w_ && R() > .12 + Math.max(0, Math.sin(x * .02) * Math.sin(z * .023 + 1)) * .6) continue; if (onCourse.some(o => x > o.b[0] - 7 && x < o.b[2] + 7 && z > o.b[1] - 7 && z < o.b[3] + 7 && (inside(o.p, x, z) || inside(o.p, x + 6, z) || inside(o.p, x - 6, z) || inside(o.p, x, z + 6) || inside(o.p, x, z - 6)))) continue; const q = R(); outer.push({ x, z, y: bil(M, x, z) - .5, kind: raw.oil && q < .85 ? 5 : q < .4 ? 0 : q < .72 ? 1 : q < .88 ? 2 : 3, s: .85 + R() * .8, r: R() * 6.28 }); }
    if (WD) for (const t of outer.splice(0)) if (WD.clear(t)) { t.kind = WD.kinds(R(), t); outer.push(t); }
    plant(FAR, outer);
    // forest all the way to the hills: soft lumps of canopy, kept off the course, the houses and the sea
    if (!WD || WD.lump) { const homes = new Set(); for (const b of raw.bld) for (const [a, e] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) homes.add(((b.p[0] / 40 | 0) + a) + ',' + ((b.p[1] / 40 | 0) + e));
      const put = (n, r0, r1, size, geo) => { const l = []; if (!n) return; for (let k = 0; k < n * 8 && l.length < n; k++) { const a = R() * 6.283, r = Math.sqrt(r0 * r0 + R() * (r1 * r1 - r0 * r0)), x = cx_ + Math.cos(a) * r, z = cz_ + Math.sin(a) * r; if (cut(x, z, -14)) continue; if (Math.sin(x * .0052 + 1) * Math.cos(z * .0047) + .6 * Math.sin(x * .013 + z * .011) < -.35 + R() * .3) continue; if (homes.has((x / 40 | 0) + ',' + (z / 40 | 0))) continue;
          const inM = x > M.x + 30 && x < M.x + mw - 30 && z > M.y + 30 && z < M.y + md - 30, y = inM ? bil(M, x, z) : bil(F, x, z) - 1; if (y < 1.2 && !inM) continue; const s = size * (.65 + R() * .8); if (inM && onCourse.some(o => x > o.b[0] - s && x < o.b[2] + s && z > o.b[1] - s && z < o.b[3] + s && (inside(o.p, x, z) || [0, 1, 2, 3, 4, 5, 6, 7].some(i => inside(o.p, x + Math.cos(i * .785) * s, z + Math.sin(i * .785) * s))))) continue; l.push([x, y, z, s, R() * 6.28, R()]); }
        if (!l.length) return; if (!geo) return stand.push(...l.map(([x, y, z, s, r, q]) => { const t = { x, y, z, kind: raw.oil && q < .6 ? 5 : q < .5 ? 0 : q < .84 ? 1 : q < .95 ? 2 : 3, s: s / 6, r }; return { ...t, m: pose(t).clone(), c: tint(t).clone() }; })); const m = new T.InstancedMesh(geo, cm, l.length); l.forEach(([x, y, z, s, r, q], i) => { ob.position.set(x, y + s * .12, z); ob.rotation.set(0, r, 0); ob.scale.set(s, s * (.55 + q * .35), s); ob.updateMatrix(); m.setMatrixAt(i, ob.matrix); m.setColorAt(i, WD ? co.setRGB(...WD.tint(q)) : co.setRGB(.75 + q * .5, .8 + (q * 7 % 1) * .4, .7 + (q * 3 % 1) * .35)); }); m.frustumCulled = false; group.add(m); };
      const cm = TV ? Y.flat.lump() : Y.canopyMat(); if (GROWN && (!WD || WD.native)) { put(quality ? 2600 : Real.touch ? 450 : 1000, reach * .72, 950, 7, null); put(quality ? 3800 : Real.touch ? 500 : 1300, 950, 2100, quality ? 11 : 15, null); } LUMP = LUMP || (WD ? [WD.lump(), WD.lump()] : TV ? [Y.canopy(1), Y.canopy(1)] : [Y.canopy(2), Y.canopy(1)]); put(GROWN && (!WD || WD.native) ? 0 : quality ? 420 : TV ? 90 : 160, reach * .72, 900, 11, LUMP[0]); put(quality ? 1500 : TV ? 280 : 600, GROWN && (!WD || WD.native) ? 1300 : 700, 3400, TV ? 34 : 24, LUMP[1]); }
    // white stakes where out of bounds begins
    { const pts = []; const put = (x, z) => { if (segd(x, z, h.path) > OB - .4 && x > x0 + 4 && x < x1 - 4 && z > z0 + 4 && z < z1 - 4 && surface(x, z) !== 4 && !pts.some(p => Math.hypot(p[0] - x, p[1] - z) < 11)) pts.push([x, z]); };
      h.path.forEach(([bx, bz], i) => { for (let a = 0; a < 6.28; a += .16) put(bx + Math.cos(a) * OB, bz + Math.sin(a) * OB); if (!i) return; const [ax, az] = h.path[i - 1], l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l, nz = (bx - ax) / l; for (let t = 0; t < l; t += 14) for (const s of [-1, 1]) put(ax + (bx - ax) * t / l + nx * OB * s, az + (bz - az) * t / l + nz * OB * s); });
      if (pts.length) { const m = new T.InstancedMesh(new T.BoxGeometry(.09, 1.1, .09).translate(0, .5, 0), new T.MeshLambertMaterial({ color: '#ffffff', emissive: '#555' }), pts.length); pts.forEach(([x, z], i) => { m.setMatrixAt(i, ob.matrix.makeTranslation(x, height(x, z), z)); }); m.frustumCulled = false; group.add(m); } }
    // trees are solid: trunks bounce the ball, leaves catch it
    const cells = new Map(), key = (i, j) => i * 4096 + j, [TR, TH, CY, CR, CH, THICK] = WD ? [WD.trunk, WD.high, WD.mid, WD.wide, WD.deep, WD.thick] : [[.42, .3, .26, .22, 0, .42], [3.4, 5, 8.8, 9, 0, 4.6], [7.2, 6.6, 9, 6.2, .6, 5], [5, 3.5, 2.7, 1.6, 1.45, 3.8], [1.9, 3, 1.5, 4.6, .9, 1.7], [.2, .24, .1, .34, .8, .2]];
    for (const t of trees) { const k = key(t.x - x0 >> 3, t.z - z0 >> 3); cells.has(k) ? cells.get(k).push(t) : cells.set(k, [t]); }
    const around = (x, z, fn) => { const i = x - x0 >> 3, j = z - z0 >> 3; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const t of cells.get(key(i + a, j + b)) || []) fn(t, Math.hypot(x - t.x, z - t.z)); };
    const home = (x, z) => { const i = Math.floor(x - x0), j = Math.floor(z - z0); return i < 0 || j < 0 || i >= sw || j >= sh ? 0 : homes_[j * sw + i]; };
    /* is this point inside a tree or a house? For cameras that need a clear view */
    const solid = p => { const up = p.y - height(p.x, p.z); if (up < home(p.x, p.z)) return true; if (up > 24) return false; let r = false; around(p.x, p.z, (t, q) => { const k = t.kind, y = p.y - t.y; if (q < TR[k] * t.s + .15 && y < TH[k] * t.s) r = true; else { const ex = q / (CR[k] * t.s + .2), ey = (y - CY[k] * t.s) / (CH[k] * t.s + .2); if (ex * ex + ey * ey < 1) r = true; } }); return r; };
    function bump(b, dt) {
      { const q = home(b.x, b.z), up = b.y - height(b.x, b.z); if (q && up < q && !b.inside) { b.inside = true; if (up < q - 1.5) { b.vx *= -.3; b.vz *= -.3; b.vy *= .5; b.w *= .2; b.x += b.vx * dt * 2; b.z += b.vz * dt * 2; } return 'house'; } if (!q) b.inside = false; }
      if (b.y - height(b.x, b.z) > 19) return ''; let hit = ''; const v = Math.hypot(b.vx, b.vy, b.vz); if (v < .5) return '';
      around(b.x, b.z, (t, q) => {
        if (hit) return; const k = t.kind, y = b.y - t.y;
        if (q < TR[k] * t.s && y < TH[k] * t.s) { const nx = (b.x - t.x) / (q || 1), nz = (b.z - t.z) / (q || 1), n = b.vx * nx + b.vz * nz; if (n < 0) { b.vx = (b.vx - 1.6 * n * nx) * .42; b.vz = (b.vz - 1.6 * n * nz) * .42; b.vy *= .5; b.w *= .2; hit = 'trunk'; } return; }
        const ex = q / (CR[k] * t.s), ey = (y - CY[k] * t.s) / (CH[k] * t.s); if (ex * ex + ey * ey > 1) return;
        if (Math.random() < THICK[k] * v * dt) { const a = (Math.random() - .5) * 1.5, c = Math.cos(a), s = Math.sin(a), m = .2 + Math.random() * .4, x = b.vx; b.vx = (x * c - b.vz * s) * m; b.vz = (x * s + b.vz * c) * m; b.vy = b.vy * m - Math.random() * 2; b.w *= .25; hit = 'leaves'; }
      }); return hit;
    }
    // tufts of rough, kept around wherever you are standing
    const nT = TV || WD && !WD.blade ? 1 : quality ? 21000 : 5500, tufts = new T.InstancedMesh(TUFT, Y.bladeMat(), nT); tufts.frustumCulled = false; tufts.count = 0; tufts.receiveShadow = true; group.add(tufts); let last = [1e9, 1e9];
    const seedTufts = (x, z) => { if (WD && !WD.blade) { last = [x, z]; if (lawn && WD.lawn) seedLawn(x, z); return; }               // thick underfoot, thinner and wider further out
      let n = 0; const RR = quality ? 27 : 14, cap = Y.few ? nT * .45 | 0 : nT;
      for (const [r0, r1, st, big] of quality ? [[0, 9, .155, 1], [9, RR, .3, 1.55]] : [[0, 6, .17, 1], [6, RR, .34, 1.6]]) { const ns = Math.ceil(r1 / st); for (let i = -ns; i <= ns; i++) for (let j = -ns; j <= ns && n < cap; j++) {
        const gx = Math.round(x / st) + i, gz = Math.round(z / st) + j, h1 = Math.abs(Math.sin(gx * 127.1 + gz * 311.7) * 43758.5) % 1, h2 = Math.abs(Math.sin(gx * 269.5 + gz * 183.3) * 43758.5) % 1, X = (gx + h1) * st, Z = (gz + h2) * st, q = Math.hypot(X - x, Z - z); if (q > r1 || q < r0 || q < .32) continue; const e = (h1 * 7.7 + h2) % 1;
        if (surface(X, Z) || surface(X + .16, Z) || surface(X - .16, Z) || surface(X, Z + .16) || surface(X, Z - .16)) continue; const cut1 = surface(X + .8, Z) || surface(X - .8, Z) || surface(X, Z + .8) || surface(X, Z - .8) ? .42 : surface(X + 1.7, Z) || surface(X - 1.7, Z) || surface(X, Z + 1.7) || surface(X, Z - 1.7) ? .7 : 1; const lush = .75 + .35 * Math.sin(X * .8 + Math.sin(Z * .5) * 2) * Math.sin(Z * .7), k = (.55 + e * .6) * lush * big * Math.min(1, (RR - q) / 6) * Math.min(1, .45 + q * .4) * cut1;
        ob.position.set(X, height(X, Z) - .012, Z); ob.rotation.set(0, h2 * 6.28, 0); ob.scale.set(big * .8 + k * .4, k, big * .8 + k * .4); ob.updateMatrix(); tufts.setMatrixAt(n, ob.matrix); tufts.setColorAt(n++, WD ? co.setRGB((.72 + e * .5) * WD.blade[0], (.82 + h1 * .3) * WD.blade[1], (.62 + h2 * .3) * WD.blade[2]) : co.setRGB(.72 + e * .5, .82 + h1 * .3, .62 + h2 * .3)); } }
      tufts.count = n; tufts.instanceMatrix.needsUpdate = true; if (tufts.instanceColor) tufts.instanceColor.needsUpdate = true; last = [x, z]; if (lawn) seedLawn(x, z); };
    /* rushes and long grass in clumps along the banks, never where the short grass runs down to the water */
    if (reeds) { const l = [], gap = f => { let d = 1e9; for (let i = 0; i < f.p.length; i += 6) for (const q of h.path) d = Math.min(d, Math.hypot(f.p[i] - q[0], f.p[i + 1] - q[1])); return d; }; for (const [f] of reeds.map(f => [f, gap(f)]).sort((a, b) => a[1] - b[1])) { let ar = 0; for (let i = 0, m = f.p.length; i < m; i += 2) ar += f.p[i] * f.p[(i + 3) % m] - f.p[(i + 2) % m] * f.p[i + 1]; const sg = ar > 0 ? -1 : 1; for (let i = 0; i < f.p.length; i += 2) { const ax = f.p[i], az = f.p[i + 1], bx = f.p[(i + 2) % f.p.length], bz = f.p[(i + 3) % f.p.length], n = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / (n || 1), nz = (bx - ax) / (n || 1); for (let t = 0; t < n; t += .16) { const h1 = Math.abs(Math.sin(ax * 12.7 + t * 91.7 + az) * 43758.5) % 1, h2 = Math.abs(Math.sin(az * 7.3 + t * 57.1) * 24634.6) % 1, u = ax + (bx - ax) * t / n, v = az + (bz - az) * t / n, cl = Math.sin(u * .33) + Math.sin(v * .41 + 1) + .7 * Math.sin((u + v) * .9); if (cl < .15 + h2 * .9 || l.length > 4200) continue; const o = (h1 - .55) * 1.7, x = u + nx * o, z = v + nz * o; if ([0, 90, 180, 270].some(a => { const k = surface(x + Math.cos(a / 57.3) * 2.6, z + Math.sin(a / 57.3) * 2.6); return k === 1 || k === 2 || k === 5; })) continue; l.push([x, z, h1, h2, cl]); }
      /* an unmown collar all round the edge, where no mower goes */
      if (n) for (let t = 0; t < n && l.length < 13000; t += .05) { const h1 = Math.abs(Math.sin(ax * 3.7 + t * 71.3 + az) * 43758.5) % 1, h2 = Math.abs(Math.sin(az * 5.1 + t * 37.7) * 24634.6) % 1, d = .04 + h1 * 10, o = sg * d, x = ax + (bx - ax) * t / n + nx * o, z = az + (bz - az) * t / n + nz * o; if (surface(x, z) || d > 2.6 && Math.hypot(height(x + .6, z) - height(x - .6, z), height(x, z + .6) - height(x, z - .6)) < .19) continue; l.push([x, z, h1, h2, -3.2 + 1.1 * Math.sin(x * .7 + z * .4)]); } } }
      if (l.length) { const m = new T.InstancedMesh(TUFT, tufts.material, l.length); l.forEach(([x, z, a, b, c], i) => { const k = 2.1 + b * 2.3 + c * .5; ob.position.set(x, height(x, z) - .04, z); ob.rotation.set((a - .5) * .25, a * 40, (b - .5) * .25); ob.scale.set(1.3 + a * .7, k, 1.3 + a * .7); ob.updateMatrix(); m.setMatrixAt(i, ob.matrix); m.setColorAt(i, co.setRGB(.85 + a * .55, .78 + b * .25, .55 + a * .3)); }); m.receiveShadow = true; m.computeBoundingSphere(); group.add(m); } }
    const LAWN = quality && !Real.lite && !TV ? 22000 : 0, lawn = LAWN ? new T.InstancedMesh(MOWN = MOWN || Y.turfPatch(), tufts.material, LAWN) : null; if (lawn) { lawn.frustumCulled = false; lawn.count = 0; lawn.receiveShadow = true; group.add(lawn); }
    const seedLawn = (x, z) => { let n = 0; const st = .088, RR = 15, ns = Math.ceil(RR / st); for (let i = -ns; i <= ns; i++) for (let j = -ns; j <= ns && n < LAWN; j++) { const q = Math.hypot(i, j) * st; if (q > RR || q > 2.6 && (i + j & 1) || q > 5.4 && (i & 1) || q > 9.5 && (i + j & 2)) continue; const gx = Math.round(x / st) + i, gz = Math.round(z / st) + j, h1 = Math.abs(Math.sin(gx * 127.1 + gz * 311.7) * 43758.5) % 1, h2 = Math.abs(Math.sin(gx * 269.5 + gz * 183.3) * 43758.5) % 1, X = (gx + h1) * st, Z = (gz + h2) * st, k = surface(X, Z); if (k !== 1 && k !== 5 || Math.hypot(X - x, Z - z) < .075) continue;
        const s = (.75 + h1 * .6) * Math.min(1, (RR - q) / 6) * (.5 + .5 * Math.min(1, Math.hypot(X - x, Z - z) / .7)); ob.position.set(X, height(X, Z) - .003, Z); ob.rotation.set(0, h2 * 6.28, 0); ob.scale.set(q > 9.5 ? 3.1 : q > 5.4 ? 2.1 : q > 2.6 ? 1.5 : 1, s, q > 9.5 ? 3.1 : q > 5.4 ? 2.1 : q > 2.6 ? 1.5 : 1); ob.updateMatrix(); lawn.setMatrixAt(n, ob.matrix); const w = WD ? 1 : 1; lawn.setColorAt(n++, co.setRGB((.85 + h2 * .4) * w, .9 + h1 * .3, .8 + h2 * .4)); } lawn.count = n; lawn.instanceMatrix.needsUpdate = true; if (lawn.instanceColor) lawn.instanceColor.needsUpdate = true; };
    // tee markers
    if (h.path.length > 1) { const [a, b] = h.path, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, fx = (b[0] - a[0]) / l, fz = (b[1] - a[1]) / l, mk = TV ? new T.MeshLambertMaterial({ color: '#d8202c' }) : new T.MeshStandardMaterial({ color: '#a8262a', roughness: .5, envMapIntensity: .6 }), gm = new T.SphereGeometry(TV ? .065 : .058, 28, 18); for (const s of [-1, 1]) { const x = a[0] - fz * s * 2.7 + fx * .5, z = a[1] + fx * s * 2.7 + fz * .5, m = new T.Mesh(gm, mk); m.position.set(x, height(x, z) + (TV ? .055 : .040), z); m.castShadow = true; m.receiveShadow = true; casters.push(m); group.add(m); } }
    // real building footprints and heights
    const homes_ = new Uint8Array(sw * sh); let near = raw.bld; if (raw.bld.length) {
      { const X = (x0 + x1) / 2, Z = (z0 + z1) / 2; near = raw.bld.map(b => [Math.hypot(b.p[0] - X, b.p[1] - Z) - b.h * 6, b]).sort((a, b) => a[0] - b[0]).slice(0, quality ? 1500 : TV ? 110 : 700).map(q => q[1]); }
      const own = raw.clubhouse === undefined ? Buildings.club(raw) : raw.clubhouse; if (own && !near.includes(own) && Math.hypot(own.p[0] - x0, own.p[1] - z0) < 1500) near.push(own);
      near = near.filter(b => { const p = b.p; if (cut(p[0], p[1], -4) && surface(p[0], p[1])) return false; scan(p, x0, z0, 1, sw, sh, (i, j) => homes_[j * sw + i] = Math.min(255, Math.ceil(b.h) + 1)); return true; });
      const lay = (x, z) => { if (cut(x, z, 0)) return height(x, z); const e = Math.min(x - M.x, z - M.y, M.x + mw - x, M.y + md - z), k = Math.max(0, Math.min(1, e / 200)); return bil(M, x, z) * k + (bil(F, x, z) - (k ? 0 : 1)) * (1 - k); };
      const bm = Buildings.make(near, { ground: lay, dist: (x, z) => segd(x, z, h.path), club: own, front: h.path[0], lite: Real.lite, evening: Real.on && Real.time.high < 25 }); casters.push(bm); group.add(bm);
      // gardens: hedges and shrubs along the walls
      const hedge = [], most = quality ? 850 : TV ? 50 : 130; for (const b of near) { const p = b.p, n = p.length; if (hedge.length >= most || segd(p[0], p[1], h.path) > 190) continue; let ar = 0; for (let i = 0; i < n; i += 2) ar += p[i] * p[(i + 3) % n] - p[(i + 2) % n] * p[i + 1]; const o_ = ar > 0 ? 1 : -1;
        for (let i = 0; i < n; i += 2) { const ax = p[i], az = p[i + 1], bx = p[(i + 2) % n], bz = p[(i + 3) % n], l = Math.hypot(bx - ax, bz - az); if (l < 4) continue; const nx = (bz - az) / l * o_, nz = -(bx - ax) / l * o_, row = R(); if (row < .25) continue; for (let t = 1; t < l - 1; t += row > .72 ? 1.6 : 3 + R() * 5) { const x = ax + (bx - ax) * t / l + nx * 1.7, z = az + (bz - az) * t / l + nz * 1.7; if (cut(x, z, 0) && (surface(x, z) || home(x, z))) continue; hedge.push({ x, z, y: lay(x, z), kind: 4, s: (row > .72 ? .62 : .45) + R() * .28, r: R() * 6.28 }); } } }
      plant(TREES, hedge.filter(t => segd(t.x, t.z, h.path) < 75), true); plant(FAR, hedge.filter(t => segd(t.x, t.z, h.path) >= 75), true);
    }
    // the houses and landmarks of another part of the world
    if (WD) {
      const lay = (x, z) => { if (cut(x, z, 0)) return height(x, z); const e = Math.min(x - M.x, z - M.y, M.x + mw - x, M.y + md - z), k = Math.max(0, Math.min(1, e / 200)); return bil(M, x, z) * k + (bil(F, x, z) - (k ? 0 : 1)) * (1 - k); };
      const block = (x, z, a, bw, bl, tall) => { const c = Math.cos(a), s = Math.sin(a), p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([i, j]) => [x + (i * bw * c + j * bl * s) / 2, z + (-i * bw * s + j * bl * c) / 2]); scan(p, x0, z0, 1, sw, sh, (i, j) => homes_[j * sw + i] = Math.min(255, Math.ceil(tall))); };
      for (const o of [].concat(WD.props({ y: lay, block, n: holeIndex, rock: () => TV ? Y.flat.far() : Y.ground(new T.MeshLambertMaterial({ side: T.DoubleSide }), true) }))) { if (!o.userData.sky) casters.push(o); group.add(o); }
    }
    let grown = null; if (GROWN) { grown = Trees.wood(WOOD, WOOD.geos, stand, tm); group.add(grown.group); casters.push(grown.far); }
    // pin
    const gb = box(h.green); let px_ = (gb[0] + gb[2]) / 2, pz = (gb[1] + gb[3]) / 2; if (!inside(h.green, px_, pz)) [px_, pz] = h.path[h.path.length - 1];
    { // a hole is never cut right by the edge: walk it in until there is green all round, or as much as this green has
      const room = (x, z) => { let m = 6; for (let a = 0; a < 24; a++) for (let r = 0; r < m; r += .5) if (surface(x + r * Math.cos(a * Math.PI / 12), z + r * Math.sin(a * Math.PI / 12)) !== 2) { m = r; break; } return m; };
      let best = room(px_, pz); const cx = px_, cz = pz; if (best < 5) for (let r = 1; r <= 14 && best < 5; r++) for (let a = 0; a < 16; a++) { const x = cx + r * Math.cos(a * Math.PI / 8), z = cz + r * Math.sin(a * Math.PI / 8), m = room(x, z); if (m > best) { best = m; px_ = x; pz = z; } }
    }
    const pin = { x: px_, z: pz, y: height(px_, pz) }, flag = new T.Group(); flag.position.set(pin.x, pin.y, pin.z);
    flag.add(new T.Mesh(new T.CylinderGeometry(.022, .022, 2.5, 6).translate(0, 1.25, 0), new T.MeshLambertMaterial({ color: '#ffffff' })));
    const cloth = new T.Mesh(new T.PlaneGeometry(.95, .6, 8, 1).translate(.48, 2.15, 0), new T.MeshLambertMaterial({ color: '#d8202c', side: T.DoubleSide, emissive: '#7a0f16' })); flag.add(cloth);
    const cup = new T.Mesh(new T.CircleGeometry(.11, 20).rotateX(-Math.PI / 2).translate(0, .012, 0), new T.MeshBasicMaterial({ color: '#12200f' })); flag.add(cup); flag.children[0].castShadow = true; casters.push(flag.children[0], cloth);
    group.add(flag);
    /* the course king: the name of whoever holds the best score flies here, on a bigger flag that turns to face you */
    let kingly = false, facing = null; const W = 1.75, H = .92;
    function king(name) {
      const c = canvas(512, 268), g = c.getContext('2d'), a = g.createLinearGradient(0, 0, 0, 268); a.addColorStop(0, '#d3202c'); a.addColorStop(1, '#a5121d'); g.fillStyle = a; g.fillRect(0, 0, 512, 268); g.strokeStyle = '#f0c044'; g.lineWidth = 12; g.strokeRect(12, 12, 488, 244);
      g.fillStyle = '#f0c044'; g.strokeStyle = '#7a1018'; g.lineWidth = 3; g.beginPath(); [[196, 112], [184, 44], [226, 74], [256, 32], [286, 74], [328, 44], [316, 112]].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); g.stroke();
      const font = n => g.font = `800 ${n}px Archivo, "Noto Sans", sans-serif`; let n = 104; font(n); const w = g.measureText(name).width; if (w > 452) font(n = Math.max(30, n * 452 / w)); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, 256, 184, 460);
      const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = TV ? 2 : 8;
      cloth.geometry.dispose(); cloth.geometry = new T.PlaneGeometry(W, H, 12, 1).translate(W / 2 + .02, 2.45 - H / 2, 0);
      if (cloth.material.map) cloth.material.map.dispose(); cloth.material.dispose(); cloth.material = new T.MeshLambertMaterial({ map, side: T.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .3 }); kingly = true;
    }
    const face = e => { const to = Math.atan2(e.x - pin.x, e.z - pin.z) + .3, d = facing === null ? 0 : Math.atan2(Math.sin(to - facing), Math.cos(to - facing)); facing = facing === null ? to : facing + d * .08; cloth.rotation.y = facing; };
    const [tx, tz] = h.path[0];
    return {
      hole: h, group, height, surface, pin, flag, tee: { x: tx, z: tz, y: height(tx, tz) }, map: mini, mapInfo: { x0, z0, px: px * mini.width / c.width }, bounds: { x0, z0, x1, z1 },
      bump, inside: solid, off: (x, z) => segd(x, z, h.path), bushes: (x, z) => { let r = false; around(x, z, (t, q) => { if (t.kind === 4 && q < 1.2 * t.s) r = true; }); return r; }, clear(p) { around(p.x, p.z, (t, q) => { const m = .9 * t.s; if (t.kind !== 4 && q < m) { const a = q ? Math.atan2(p.z - t.z, p.x - t.x) : 0; p.x = t.x + Math.cos(a) * m; p.z = t.z + Math.sin(a) * m; } }); return p; },
      dry: (x, z) => surface(x, z) !== 4 && !(WD && WD.sea && (height(x, z) < 10 || Math.abs(height(x + 3, z) - height(x - 3, z)) + Math.abs(height(x, z + 3) - height(x, z - 3)) > 2.6)),      // where a ball may be dropped: never on the face of a cliff
      home, ob: (x, z) => segd(x, z, h.path) > OB || home(x, z) > 0, out: (x, z) => x < x0 + 8 || x > x1 - 8 || z < z0 + 8 || z > z1 - 8,
      king,
      tick(t, at, eye) { if (grown && eye) grown.near(eye); if (kingly && eye) face(eye); Y.clock.value = t; tufts.visible = !!at && !Y.lean && !(at.fly && at.y - height(at.x, at.z) > 5); if (lawn) lawn.visible = tufts.visible; if (tufts.visible && Math.hypot(at.x - last[0], at.z - last[1]) > (at.fly ? 9 : .3)) seedTufts(at.x, at.z); const p = cloth.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(t * 6 - p.getX(i) * 6) * (kingly ? .06 : .09) * p.getX(i)); p.needsUpdate = true; },
      casters, dispose() { if (shore) shore.tex.dispose(); if (grown) grown.dispose(); shade.dispose(); group.traverse(o => { if (o.geometry && !TREES.includes(o.geometry) && !FAR.includes(o.geometry) && !(LUMP || []).includes(o.geometry) && o.geometry !== TUFT && o.geometry !== MOWN) o.geometry.dispose(); if (o.material) { o.material.map && o.material.map.isCanvasTexture && o.material.map.dispose(); o.isInstancedMesh && o.dispose(); o.material.dispose(); } }); }
    };
  }

  return { use(r) { TV_R = r; }, build, prep, sky: Y.sky, golfer: Y.golfer, box };
})();
