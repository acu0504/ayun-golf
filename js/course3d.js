/* Turns one hole of a course file into a 3D scene and a ground the ball can roll on. */
const Course3D = (() => {
  const T = THREE, S = { r: 0, f: 1, g: 2, b: 3, w: 4, t: 5 }, STEP = 3, PAD = 130;
  function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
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
  const segd = (x, y, path) => { let m = 1e9; for (let i = 1; i < path.length; i++) { const [ax, ay] = path[i - 1], [bx, by] = path[i], l = (bx - ax) ** 2 + (by - ay) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)); m = Math.min(m, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay))); } return m; };

  function prep(raw) {                         // decimetres to metres, once
    if (raw.ready) return raw;
    raw.grid.z = raw.grid.z.map(v => Math.max(0, v / 10)); raw.far.z = raw.far.z.map(v => Math.max(-1, v));
    const m = a => a.map(v => v / 10);
    raw.feats = raw.feats.map(([k, p]) => ({ k, p: m(p) })); raw.wood = raw.wood.map(m); raw.bld = raw.bld.map(b => ({ h: b[0], p: m(b.slice(1)) }));
    raw.holes.forEach(h => h.green = m(h.green)); raw.ready = true; return raw;
  }

  function paint(ctx, feats, x0, y0, s, fine) {
    const path = p => { ctx.beginPath(); for (let i = 0; i < p.length; i += 2) ctx.lineTo((p[i] - x0) * s, (p[i + 1] - y0) * s); ctx.closePath(); };
    const by = k => feats.filter(f => f.k === k);
    if (fine) { ctx.lineJoin = 'round'; for (const f of by('f').concat(by('g'), by('t'))) { path(f.p); ctx.strokeStyle = '#5c9a3c'; ctx.lineWidth = 7 * s; ctx.stroke(); } }
    for (const f of by('f')) {
      path(f.p); ctx.fillStyle = '#79b94a'; ctx.fill();
      if (fine) {                              // mowing stripes along the fairway's long side
        const b = box(f.p); ctx.save(); path(f.p); ctx.clip(); ctx.fillStyle = 'rgba(166,214,104,.42)'; const n = f.p.length / 2; let mx = 0, my = 0, xx = 0, yy = 0, xy = 0;
        for (let i = 0; i < f.p.length; i += 2) { mx += f.p[i] / n; my += f.p[i + 1] / n; } for (let i = 0; i < f.p.length; i += 2) { const a = f.p[i] - mx, c = f.p[i + 1] - my; xx += a * a; yy += c * c; xy += a * c; }
        ctx.translate((mx - x0) * s, (my - y0) * s); ctx.rotate(Math.atan2(2 * xy, xx - yy) / 2); const L = Math.hypot(b[2] - b[0], b[3] - b[1]) * s;
        for (let y = -L; y < L; y += 14 * s) ctx.fillRect(-L, y, 2 * L, 7 * s); ctx.restore();
      }
    }
    for (const f of by('t')) { path(f.p); ctx.fillStyle = '#8ac957'; ctx.fill(); }
    for (const f of by('g')) {
      path(f.p); ctx.fillStyle = '#9be070'; ctx.fill();
      if (fine) { const b = box(f.p); ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(190,242,140,.4)'; for (let x = b[0]; x < b[2]; x += 3) ctx.fillRect((x - x0) * s, (b[1] - y0) * s, 1.5 * s, (b[3] - b[1]) * s); ctx.restore(); }
    }
    for (const f of by('b')) { path(f.p); if (fine) { ctx.strokeStyle = '#4c8a34'; ctx.lineWidth = 1.4 * s; ctx.stroke(); } ctx.fillStyle = '#f2e3b6'; ctx.fill(); }
    for (const f of by('w')) { path(f.p); if (fine) { ctx.strokeStyle = '#8d8a58'; ctx.lineWidth = 2.4 * s; ctx.stroke(); } ctx.fillStyle = '#2f8fa8'; ctx.fill(); }
  }
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

  function gridMesh(w, h, x0, z0, s, height, color, mat, skirt) {
    const n = w * h, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = color && new Float32Array(n * 3), ix = [];
    for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o++) {
      const x = x0 + i * s, z = z0 + j * s; let y = height(x, z); if (skirt && (!i || !j || i === w - 1 || j === h - 1)) y -= skirt;
      pos.set([x, y, z], o * 3); uv.set([i / (w - 1), 1 - j / (h - 1)], o * 2); if (col) col.set(color(x, y, z), o * 3);
      if (i && j) ix.push(o - w - 1, o - 1, o - w, o - w, o - 1, o);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); if (col) g.setAttribute('color', new T.BufferAttribute(col, 3));
    g.setIndex(n > 65535 ? new T.BufferAttribute(new Uint32Array(ix), 1) : ix); g.computeVertexNormals(); return new T.Mesh(g, mat);
  }
  function grass(mat) {                        // blades of grass up close, without a bigger texture
    mat.onBeforeCompile = sh => {
      sh.vertexShader = 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
      sh.fragmentShader = `varying vec3 vW;float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}\n` +
        sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat dd=length(vW-cameraPosition);float a1=1.-smoothstep(8.,60.,dd);diffuseColor.rgb*=.86+.16*nn(vW.xz*.06)+.13*nn(vW.xz*.35)+a1*.22*(nn(vW.xz*vec2(9.,5.))-.5)+a1*.16*(nn(vW.xz*31.)-.5);');
    }; return mat;
  }

  /* trees: three shapes that read as Malaysia (rain tree, palm, casuarina) */
  const paintGeo = (g, a, b) => { const p = g.attributes.position, c = new Float32Array(p.count * 3); g.computeBoundingBox(); const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y, A = new T.Color(a), B = new T.Color(b), C = new T.Color(); for (let i = 0; i < p.count; i++) { C.copy(A).lerp(B, (p.getY(i) - y0) / (y1 - y0 || 1)); c.set([C.r, C.g, C.b], i * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); return g; };
  function merge(list) {
    const p = [], n = [], c = []; for (let g of list) { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); for (const [o, k] of [[p, 'position'], [n, 'normal'], [c, 'color']]) for (const v of g.attributes[k].array) o.push(v); }
    const r = new T.BufferGeometry(); for (const [o, k] of [[p, 'position'], [n, 'normal'], [c, 'color']]) r.setAttribute(k, new T.Float32BufferAttribute(o, 3)); return r;
  }
  function blob(r, sy, x, y, z, seed) { const g = new T.IcosahedronGeometry(r, 1), p = g.attributes.position, R = v => { const q = Math.sin(v * 91.7 + seed * 13.3) * 43758.5; return q - Math.floor(q); }; for (let i = 0; i < p.count; i++) { const k = .84 + .3 * R(Math.round(p.getX(i) * 9) + 7 * Math.round(p.getY(i) * 9) + 31 * Math.round(p.getZ(i) * 9)); p.setXYZ(i, p.getX(i) * k + x, p.getY(i) * k * sy + y, p.getZ(i) * k + z); } return g; }
  function treeGeos() {
    const cyl = (a, b, h, y) => new T.CylinderGeometry(a, b, h, 5).translate(0, y, 0);
    const rain = merge([paintGeo(cyl(.25, .5, 5, 2.5), '#5b4632', '#6d563d'), paintGeo(blob(3.9, .5, 0, 7.2, 0, 1), '#1f5a26', '#63a83c'), paintGeo(blob(2.9, .55, 2.9, 6.4, 1.1, 2), '#1d5424', '#5a9e38'), paintGeo(blob(2.7, .55, -2.6, 6.5, -1.3, 3), '#1c5023', '#569a36')]);
    const fr = []; for (let k = 0; k < 9; k++) { const g = new T.PlaneGeometry(.95, 4.2, 1, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) + 2.1, w = p.getX(i) * (1 - Math.abs(v / 4.2 - .4)); p.setXYZ(i, w, 9 + v * .5 - v * v * .26 - Math.abs(w) * .5, v); } g.rotateY(k * Math.PI * 2 / 9 + (k % 2) * .2); fr.push(paintGeo(g, '#2d6b25', '#86bd45')); }
    const palm = merge([paintGeo(cyl(.17, .3, 9.2, 4.5), '#8a7355', '#a58f6d'), ...fr]);
    const cas = merge([paintGeo(cyl(.15, .28, 3, 1.5), '#57442f', '#66503a'), paintGeo(blob(2, 1.25, 0, 4.4, 0, 4), '#1c4f2d', '#357a40'), paintGeo(blob(1.6, 1.4, .2, 7.2, 0, 5), '#235c33', '#458b48'), paintGeo(blob(1, 1.7, 0, 9.9, 0, 6), '#2b6a3a', '#57a052')]);
    return [rain, palm, cas];
  }
  let TREES;

  function build(raw, holeIndex, quality) {
    prep(raw); const h = raw.holes[holeIndex], group = new T.Group(), R = rng(holeIndex * 7919 + raw.lon * 1e4 | 0);
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of h.path) { x0 = Math.min(x0, x - PAD); z0 = Math.min(z0, z - PAD); x1 = Math.max(x1, x + PAD); z1 = Math.max(z1, z + PAD); }
    const w = Math.ceil((x1 - x0) / STEP) + 1, d = Math.ceil((z1 - z0) / STEP) + 1; x1 = x0 + (w - 1) * STEP; z1 = z0 + (d - 1) * STEP;
    const feats = raw.feats.filter(f => { const b = f.b || (f.b = box(f.p)); return b[0] < x1 && b[2] > x0 && b[1] < z1 && b[3] > z0; });
    // what is underfoot, one cell per metre
    const sw = Math.ceil(x1 - x0) + 1, sh = Math.ceil(z1 - z0) + 1, surf = new Uint8Array(sw * sh);
    for (const k of ['f', 't', 'g', 'b', 'w']) for (const f of feats) if (f.k === k) scan(f.p, x0, z0, 1, sw, sh, (i, j) => surf[j * sw + i] = S[k]);
    // ground: real elevation, then shape water, sand and greens into it
    const G = { x: x0, y: z0, s: STEP, w, h: d, z: new Float32Array(w * d) };
    for (let j = 0, o = 0; j < d; j++) for (let i = 0; i < w; i++, o++) G.z[o] = bil(raw.grid, x0 + i * STEP, z0 + j * STEP);
    const base = (x, z) => bil(raw.grid, x, z), pools = [];
    for (const f of feats) {
      if (f.k === 'g') {                       // keep greens puttable: at most a 1.6 % tilt, plus a gentle swell
        const b = f.b, cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2, r = Math.max(b[2] - b[0], b[3] - b[1]) / 2, c = base(cx, cz);
        let gx = (base(cx + 15, cz) - base(cx - 15, cz)) / 30, gz = (base(cx, cz + 15) - base(cx, cz - 15)) / 30; const l = Math.hypot(gx, gz), k = l > .016 ? .016 / l : 1; gx *= k; gz *= k; const ph = (cx + cz) % 6;
        for (let j = 0, o = 0; j < d; j++) for (let i = 0; i < w; i++, o++) { const x = x0 + i * STEP, z = z0 + j * STEP, q = Math.hypot(x - cx, z - cz); if (q > r + 26) continue; const m = Math.max(0, Math.min(1, (r + 26 - q) / 22)), e = m * m * (3 - 2 * m); G.z[o] = G.z[o] * (1 - e) + (c + .5 + gx * (x - cx) + gz * (z - cz) + .07 * Math.sin(x / 7 + ph) * Math.cos(z / 8)) * e; }
      }
    }
    for (const f of feats) if (f.k === 'w') {
      let lo = 1e9, hi = -1e9; for (let i = 0; i < f.p.length; i += 2) { const y = base(f.p[i], f.p[i + 1]); lo = Math.min(lo, y); hi = Math.max(hi, y); }
      const flat = hi - lo < 5; f.y = lo - .35; if (flat) pools.push(f);
      scan(f.p, x0 - STEP / 2, z0 - STEP / 2, STEP, w, d, (i, j) => { const o = j * w + i; G.z[o] = flat ? f.y - .9 : G.z[o] - .4; });
    }
    for (const f of feats) if (f.k === 'b') scan(f.p, x0 - STEP / 2, z0 - STEP / 2, STEP, w, d, (i, j) => G.z[j * w + i] -= .45);
    const height = (x, z) => bil(G, x, z), surface = (x, z) => { const i = Math.floor(x - x0), j = Math.floor(z - z0); return i < 0 || j < 0 || i >= sw || j >= sh ? 0 : surf[j * sw + i]; };

    // trees: only where the map shows no play area; mapped woodland is thick, elsewhere they line the hole
    const trees = [], want = quality ? 1100 : 620, wood = raw.wood.map(p => ({ p, b: box(p) }));
    const free = (x, z, m) => !surface(x, z) && !surface(x + m, z) && !surface(x - m, z) && !surface(x, z + m) && !surface(x, z - m);
    for (let k = 0; k < want * 7 && trees.length < want; k++) {
      const x = x0 + 6 + R() * (x1 - x0 - 12), z = z0 + 6 + R() * (z1 - z0 - 12), dl = segd(x, z, h.path); if (dl < 21 || !free(x, z, 6)) continue;
      const [tx, tz] = h.path[0]; if (Math.hypot(x - tx, z - tz) < 26) continue;
      const inWood = wood.some(o => x > o.b[0] && x < o.b[2] && z > o.b[1] && z < o.b[3] && inside(o.p, x, z)), clump = Math.sin(x * .045) * Math.sin(z * .05 + 1) + Math.sin((x + z) * .021);
      if (!inWood && R() > .16 + Math.max(0, clump) * .75) continue;
      const kind = R() < .24 ? 1 : R() < .3 ? 2 : 0, s = .75 + R() * .75; trees.push({ x, z, y: height(x, z), kind, s, r: R() * 6.28 });
    }
    // paint
    const px = Math.min(quality ? 3 : 2, 2048 / Math.max(x1 - x0, z1 - z0)), c = canvas((x1 - x0) * px | 0, (z1 - z0) * px | 0), g = c.getContext('2d');
    g.fillStyle = '#47822f'; g.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < 2600; i++) { g.fillStyle = R() < .5 ? 'rgba(42,96,34,.16)' : 'rgba(130,170,70,.13)'; g.beginPath(); g.arc(R() * c.width, R() * c.height, (1 + R() * 7) * px, 0, 7); g.fill(); }
    paint(g, feats, x0, z0, px, true);
    for (const t of trees) { g.fillStyle = 'rgba(12,44,26,.3)'; g.beginPath(); const r = (t.kind === 0 ? 5.4 : 2.7) * t.s * px; g.ellipse((t.x - x0 + 3 * t.s) * px, (t.z - z0 + 2 * t.s) * px, r * 1.15, r * .8, .5, 0, 7); g.fill(); }
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    group.add(gridMesh(w, d, x0, z0, STEP, height, null, grass(new T.MeshLambertMaterial({ map: tex })), 14));
    // the rest of the course around it
    const M = raw.grid, mw = (M.w - 1) * M.s, md = (M.h - 1) * M.s, mp = Math.min(1, 1600 / Math.max(mw, md)), mc = canvas(mw * mp | 0, md * mp | 0), mg = mc.getContext('2d');
    mg.fillStyle = '#467f30'; mg.fillRect(0, 0, mc.width, mc.height); paint(mg, raw.feats, M.x, M.y, mp, false);
    const mt = new T.CanvasTexture(mc); mt.colorSpace = T.SRGBColorSpace; mt.anisotropy = 4;
    const cut = (x, z, m) => x > x0 + m && x < x1 - m && z > z0 + m && z < z1 - m, F = raw.far;
    group.add(gridMesh(M.w, M.h, M.x, M.y, M.s, (x, z) => { const e = Math.min(x - M.x, z - M.y, M.x + mw - x, M.y + md - z), k = Math.max(0, Math.min(1, e / 200)); return (cut(x, z, 18) ? -9 : -.25) + bil(M, x, z) * k + bil(F, x, z) * (1 - k); }, null, grass(new T.MeshLambertMaterial({ map: mt })), 20));
    const lowC = new T.Color('#4d8a3a'), hiC = new T.Color('#2c6238'), town = new T.Color('#9aa88c'), sea = new T.Color('#3f94a8'), cc = new T.Color();
    group.add(gridMesh(F.w, F.h, F.x, F.y, F.s, (x, z) => bil(F, x, z) - (x > M.x + 150 && x < M.x + mw - 150 && z > M.y + 150 && z < M.y + md - 150 ? 45 : 1), (x, y, z) => { y = bil(F, x, z); y <= .4 ? cc.copy(sea) : cc.copy(lowC).lerp(town, Math.max(0, .45 * Math.sin(x / 700) * Math.cos(z / 900))).lerp(hiC, Math.min(1, y / 160)); return [cc.r, cc.g, cc.b]; }, new T.MeshLambertMaterial({ vertexColors: true }), 0));
    // water
    const wm = new T.MeshPhongMaterial({ color: '#2b8ca6', specular: '#cfeefa', shininess: 90, transparent: true, opacity: .9 });
    wm.onBeforeCompile = sh_ => { wm.userData.sh = sh_; sh_.uniforms.uT = { value: 0 }; sh_.vertexShader = 'varying vec3 vW;\n' + sh_.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;'); sh_.fragmentShader = 'uniform float uT;varying vec3 vW;\n' + sh_.fragmentShader.replace('#include <normal_fragment_maps>', 'normal=normalize(normal+.09*(1.-smoothstep(25.,160.,length(vW-cameraPosition)))*vec3(sin(vW.x*.9+uT*1.3)+sin(vW.z*1.7-uT),0.,cos(vW.z*1.1+uT*1.1)+sin(vW.x*2.1+uT*.7)));').replace('#include <color_fragment>', '#include <color_fragment>\nfloat fr=pow(1.-clamp(dot(normalize(cameraPosition-vW),vec3(0.,1.,0.)),0.,1.),3.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.88,.95),fr*.75);'); };
    for (const f of pools) { const s = new T.Shape(); for (let i = 0; i < f.p.length; i += 2) s.lineTo(f.p[i], f.p[i + 1]); const q = new T.ShapeGeometry(s), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), f.y, p.getY(i)); const ix = q.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } q.computeVertexNormals(); wm.side = T.DoubleSide; group.add(new T.Mesh(q, wm)); }
    // tree instances
    TREES = TREES || treeGeos(); const tm = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, flatShading: true }), ob = new T.Object3D(), co = new T.Color();
    TREES.forEach((geo, k) => { const l = trees.filter(t => t.kind === k); if (!l.length) return; const m = new T.InstancedMesh(geo, tm, l.length); l.forEach((t, i) => { ob.position.set(t.x, t.y - .2, t.z); ob.rotation.set(0, t.r, 0); ob.scale.set(t.s, t.s * (.9 + (t.r % 1) * .35), t.s); ob.updateMatrix(); m.setMatrixAt(i, ob.matrix); m.setColorAt(i, co.setHSL(.27 + (t.r % .5) * .08, .25, .72 + (t.r % 1) * .28)); }); m.frustumCulled = false; group.add(m); });
    // real building footprints and heights
    if (raw.bld.length) {
      const P = [], U = [], C = [], tint = ['#efe9dc', '#e4ddd0', '#f4f1ea', '#d9cfc0', '#e9d8c4', '#cfd6d8'].map(q => new T.Color(q)), roof = [new T.Color('#b5563c'), new T.Color('#a8a49a')];
      const tri = (a, b, e, ua, ub, ue, k) => { P.push(...a, ...b, ...e); U.push(...ua, ...ub, ...ue); for (let q = 0; q < 3; q++) C.push(k.r, k.g, k.b); };
      raw.bld.slice(0, quality ? 1500 : 700).forEach((b, n) => {
        const p = b.p, m = p.length / 2, y = bil(M, p[0], p[1]) - 2, t = y + 2 + b.h, k = tint[n % 6], pts = []; if (cut(p[0], p[1], -4) && surface(p[0], p[1])) return;
        for (let i = 0; i < m; i++) { const j = (i + 1) % m, a = [p[2 * i], y, p[2 * i + 1]], e = [p[2 * j], y, p[2 * j + 1]], A = [a[0], t, a[2]], E = [e[0], t, e[2]], l = Math.hypot(a[0] - e[0], a[2] - e[2]) / 6, v = b.h / 6.4; tri(a, e, E, [0, 0], [l, 0], [l, v], k); tri(a, E, A, [0, 0], [l, v], [0, v], k); pts.push(new T.Vector2(p[2 * i], p[2 * i + 1])); }
        const rc = b.h < 14 ? roof[n % 3 ? 0 : 1] : roof[1]; for (const f of T.ShapeUtils.triangulateShape(pts, [])) { const [a, e, o] = f.map(q => [pts[q].x, t, pts[q].y]); tri(a, e, o, [0, 0], [0, 0], [0, 0], rc); }
      });
      const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); q.setAttribute('color', new T.Float32BufferAttribute(C, 3)); q.computeVertexNormals();
      const wc = canvas(64, 64), wg = wc.getContext('2d'); wg.fillStyle = '#fff'; wg.fillRect(0, 0, 64, 64); wg.fillStyle = '#7f97a5'; for (const a of [8, 40]) for (const e of [6, 38]) wg.fillRect(a, e, 17, 17); const wt = new T.CanvasTexture(wc); wt.wrapS = wt.wrapT = T.RepeatWrapping; wt.colorSpace = T.SRGBColorSpace;
      group.add(new T.Mesh(q, new T.MeshLambertMaterial({ map: wt, vertexColors: true, side: T.DoubleSide })));
    }
    // pin
    const gb = box(h.green); let px_ = (gb[0] + gb[2]) / 2, pz = (gb[1] + gb[3]) / 2; if (!inside(h.green, px_, pz)) [px_, pz] = h.path[h.path.length - 1];
    const pin = { x: px_, z: pz, y: height(px_, pz) }, flag = new T.Group(); flag.position.set(pin.x, pin.y, pin.z);
    flag.add(new T.Mesh(new T.CylinderGeometry(.022, .022, 2.5, 6).translate(0, 1.25, 0), new T.MeshLambertMaterial({ color: '#ffffff' })));
    const cloth = new T.Mesh(new T.PlaneGeometry(.95, .6, 8, 1).translate(.48, 2.15, 0), new T.MeshLambertMaterial({ color: '#d8202c', side: T.DoubleSide, emissive: '#5a0b10' })); flag.add(cloth);
    const cup = new T.Mesh(new T.CircleGeometry(.11, 20).rotateX(-Math.PI / 2).translate(0, .012, 0), new T.MeshBasicMaterial({ color: '#12200f' })); flag.add(cup);
    group.add(flag);
    const [tx, tz] = h.path[0];
    return {
      hole: h, group, height, surface, pin, flag, tee: { x: tx, z: tz, y: height(tx, tz) }, map: c, mapInfo: { x0, z0, px }, bounds: { x0, z0, x1, z1 },
      out: (x, z) => x < x0 + 8 || x > x1 - 8 || z < z0 + 8 || z > z1 - 8,
      tick(t) { if (wm.userData.sh) wm.userData.sh.uniforms.uT.value = t; const p = cloth.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(t * 6 - p.getX(i) * 6) * .09 * p.getX(i)); p.needsUpdate = true; },
      dispose() { group.traverse(o => { if (o.geometry && !TREES.includes(o.geometry)) o.geometry.dispose(); if (o.material) { o.material.map && o.material.map.dispose(); o.material.dispose(); } }); }
    };
  }

  function sky() {
    const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec3 d=normalize(v);float y=max(d.y,0.);vec3 c=mix(vec3(.80,.91,.94),vec3(.16,.50,.80),pow(smoothstep(0.,.62,y),.7));vec3 s=normalize(vec3(-.5,.62,-.45));float k=max(dot(d,s),0.);c+=vec3(1.,.9,.65)*(pow(k,500.)*2.+pow(k,14.)*.22);
      if(d.y>.02){vec2 p=d.xz/(d.y+.12)*1.5;float f=n(p)*.5+n(p*2.1+4.)*.27+n(p*4.3)*.15+n(p*9.)*.08;float a=smoothstep(.5,.78,f)*smoothstep(.02,.2,d.y);c=mix(c,mix(vec3(.86,.9,.94),vec3(1.),smoothstep(.5,.85,f)),a*.9);}
      gl_FragColor=vec4(c,1.);}` });
    return new T.Mesh(new T.SphereGeometry(10000, 24, 16), m);
  }

  /* the golfer: arms and club hang from the shoulders and turn on a tilted plane, driven by your swing */
  function golfer() {
    const g = new T.Group(), L = c => new T.MeshLambertMaterial({ color: c }), add = (p, geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); p.add(o); return o; };
    const skin = L('#a9714b'), shirt = L('#d8202c'), pant = L('#f3efe4'), dark = L('#1d2b2a'), steel = L('#dfe6ea'), cap = T.CapsuleGeometry;
    for (const s of [-1, 1]) { const l = add(g, new cap(.085, .7, 3, 8), pant, s * .17, .48, -.02); l.rotation.z = s * .1; add(g, new T.BoxGeometry(.11, .08, .28), dark, s * .22, .04, .05); }
    const body = new T.Group(); body.position.set(0, .92, 0); g.add(body); body.rotation.x = .42;
    add(body, new cap(.155, .36, 4, 10), shirt, 0, .3, 0).scale.set(1.18, 1, .8); add(body, new T.BoxGeometry(.33, .07, .24), dark, 0, .03, 0);
    const head = add(body, new T.SphereGeometry(.115, 14, 12), skin, 0, .77, .02); add(body, new T.SphereGeometry(.122, 14, 8, 0, 6.3, 0, 1.45), shirt, 0, .79, .01); add(body, new T.BoxGeometry(.17, .02, .14), shirt, 0, .8, .15);
    const plane = new T.Group(); plane.position.set(0, 1.31, .2); g.add(plane); plane.rotation.x = -.62;      // local -y runs from the shoulders to the ball
    const arms = new T.Group(); plane.add(arms); for (const s of [-1, 1]) { const a = add(arms, new cap(.045, .5, 3, 8), shirt, s * .1, -.27, 0); a.rotation.z = -s * .27; }
    add(arms, new T.SphereGeometry(.065, 10, 8), skin, 0, -.58, 0);
    const club = new T.Group(); club.position.set(0, -.58, 0); arms.add(club); add(club, new T.CylinderGeometry(.011, .008, .98, 6), steel, 0, -.47, 0); add(club, new T.CylinderGeometry(.016, .014, .26, 6), dark, 0, -.05, 0); const hd = add(club, new T.BoxGeometry(.07, .065, .12), dark, 0, -.98, .03);
    const tip = new T.Object3D(); tip.position.set(0, -.98, 0); club.add(tip);
    g.userData = { set(th, left) { const k = left ? 1 : -1, a = Math.max(-150, Math.min(260, th)) * Math.PI / 180; arms.rotation.z = k * a * .62; club.rotation.z = k * a * .38; body.rotation.y = k * Math.max(-1, Math.min(1.35, a * .42)); head.rotation.y = -body.rotation.y; }, tip };
    return g;
  }
  return { build, prep, sky, golfer, box };
})();
