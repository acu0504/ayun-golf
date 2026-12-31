/* The trees. Each kind is grown here from a seed, branch by branch, with sprigs cut from the leaf photographs.
   Close to the camera a tree is a real model. Further off it is a picture of that model, taken from eight sides with the direction
   every leaf faces, so the sun, shade and haze still work on it: two triangles instead of thousands. Only looks: where trees stand and what they do to a ball is decided in course3d.js. */
const Trees = (() => {
  const T = THREE, Y = Scenery, LITE = Real.lite, VIEWS = 8, eye = { value: new T.Vector3() }, on = !Real.tv;
  const NEAR = Real.touch ? 13 : LITE ? 20 : 34, CAPS = Real.touch ? 30 : LITE ? 60 : 160;
  /* centre of the round photograph of twigs, and how far the twigs reach: a quarter of it is one sprig */
  const WREATH = { broad: [.247, .765, .197], needle: [.25, .235, .228] };

  /* ---------- growing ---------- */
  function plant(seed) {
    const P = [], N = [], U = [], C = [], R = Y.rng(seed), v3 = (x, y, z) => new T.Vector3(x, y, z), [bu0, bv0, bu1, bv1] = Y.CELL.bark;
    const put = (p, n, u, v, c) => { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); U.push(u, v); C.push(c[0], c[1], c[2]); };
    /* one unbroken tube through many points: no seams, and the bark runs along it */
    function tube(pts, rad, n, tint, flare) {
      let dir = v3(0, 1, 0), side = v3(1, 0, 0), v = bv0 + R() * (bv1 - bv0) * .5, go = 1, prev = null;
      pts.forEach((p, i) => {
        dir = (pts[i + 1] || p).clone().sub(pts[i - 1] || p).normalize(); side = side.clone().addScaledVector(dir, -side.dot(dir)).normalize(); const up = dir.clone().cross(side), ring = [];
        if (i) { v += go * p.distanceTo(pts[i - 1]) * .17; if (v > bv1 - .01) { v = bv1 - .01; go = -1; } if (v < bv0 + .01) { v = bv0 + .01; go = 1; } }
        for (let k = 0; k <= n; k++) { const a = k / n * 6.28319, o = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)), lump = 1 + (flare ? flare * Math.max(0, 1 - p.y / .9) * (.45 + .55 * Math.sin(a * 3 + 1) * Math.sin(a * 5)) : 0) + .05 * Math.sin(a * 2 + p.y * 2.3); ring.push([p.clone().addScaledVector(o, rad[i] * lump), o, bu0 + (bu1 - bu0) * (.03 + .94 * Math.abs(2 * k / n - 1)), v]); }
        if (prev) for (let k = 0; k < n; k++) for (const [r, j] of [[prev, k], [ring, k + 1], [ring, k], [prev, k], [prev, k + 1], [ring, k + 1]]) { const q = r[j]; put(q[0], q[1], q[2], q[3], tint(q[0])); }
        prev = ring;
      });
    }
    /* a sprig: a quarter of the photograph, folded a little along its own twig, which starts at the branch */
    function sprig(o, dir, size, kind, shade, norm, flip = R() < .5) {
      const [cx, cy, r] = WREATH[kind], q = R() * 4 | 0, sx = q & 1 ? 1 : -1, sy = q & 2 ? 1 : -1, any = v3(R() - .5, R() - .5, R() - .5), a = dir.clone().cross(any).normalize(), face = a.clone().cross(dir), s = size * .7071, lift = face.clone().multiplyScalar(size * -.1);
      const A = dir.clone().multiplyScalar(s).addScaledVector(a, s).add(lift), B = dir.clone().multiplyScalar(s).addScaledVector(a, -s).add(lift), tip = dir.clone().multiplyScalar(size * 1.4142), c = [[o, 0, 0], [o.clone().add(A), 1, 0], [o.clone().add(tip), 1, 1], [o.clone().add(B), 0, 1]];
      for (const i of flip ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { const [p, u, w] = c[i]; put(p, norm(p, face), cx + sx * r * (.02 + .98 * u), cy + sy * r * (.02 + .98 * w), shade(p)); }
    }
    const done = () => { const g = new T.BufferGeometry(); for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(a, n)); return g; };
    return { P, R, v3, put, tube, sprig, done };
  }

  /* branches reach for points of light scattered through the crown, and stop when they get there. That is how real crowns fill */
  function broad(o) {
    const g = plant(o.seed), { R, v3 } = g, light = [], nodes = [], mid = v3(0, (o.lo + o.hi) / 2, 0);
    for (let tries = 0; light.length < o.light && tries < 60000; tries++) { const x = (R() * 2 - 1) * o.wide * 1.15, z = (R() * 2 - 1) * o.wide * 1.15, y = o.lo + R() * (o.hi - o.lo), d = o.crown(x, y, z); if (d < 1 && R() < .25 + d * .95) light.push(v3(x, y, z)); }
    const add = (p, from) => { nodes.push({ p, from, kids: 0, r: 0, d: v3(0, 0, 0), n: 0 }); if (from >= 0) nodes[from].kids++; return nodes.length - 1; };
    let at = add(v3(0, -.5, 0), -1); const S = o.step; for (const [x, y, z] of o.trunk) at = add(v3(x, y, z), at); if (o.forks) { const base = at; for (let k = 0; k < o.forks; k++) { const a = k / o.forks * 6.283 + R() * .7; let j = base; for (let s = 1; s < 5; s++) j = add(nodes[base].p.clone().add(v3(Math.cos(a) * s * S * o.open, s * S * (.95 - s * .06), Math.sin(a) * s * S * o.open)), j); } }
    for (let turn = 0; turn < 70 && light.length; turn++) {
      for (const n of nodes) { n.n = 0; n.d.set(0, 0, 0); }
      for (const l of light) { let b = null, bd = 1e9; for (const n of nodes) { const d = n.p.distanceToSquared(l); if (d < bd) { bd = d; b = n; } } b.d.add(l.clone().sub(b.p).normalize()); b.n++; }
      const was = nodes.length; for (let i = 0; i < was; i++) { const n = nodes[i]; if (!n.n || n.kids > 3) continue; n.d.normalize().add(v3(R() - .5, R() - .5 + o.up, R() - .5).multiplyScalar(.5)).normalize(); const p = n.p.clone().addScaledVector(n.d, S); if (n.last && n.last.distanceToSquared(p) < S * S * .1) continue; n.last = p; add(p, i); }
      if (nodes.length === was) break;
      for (let i = light.length - 1; i >= 0; i--) for (let k = was; k < nodes.length; k++) if (nodes[k].p.distanceToSquared(light[i]) < S * S * 1.25) { light.splice(i, 1); break; }
    }
    /* thickness comes from what a branch carries */
    const E = 2.35, tipR = o.tip; for (let i = nodes.length - 1; i >= 0; i--) { const n = nodes[i]; n.r = n.kids ? Math.pow(n.sum, 1 / E) : tipR; if (n.from >= 0) nodes[n.from].sum = (nodes[n.from].sum || 0) + Math.pow(n.r, E); }
    const big = nodes[1].r, k = o.girth / big; for (const n of nodes) n.r = Math.max(tipR * .8, n.r * (n.r > tipR * 3 ? k + (1 - k) * Math.max(0, 1 - n.r / big) * .5 : 1)); nodes[0].r = nodes[1].r * 1.12;
    const out = p => Math.min(1, o.crown(p.x, p.y, p.z)), bark = p => { const s = .52 + .4 * Math.min(1, Math.max(0, p.y) / o.lo) - .42 * Math.max(0, Math.min(1, (p.y - o.lo) / 1.5)) * (1 - out(p) * .5), t = .62 * Math.max(.26, s + .25); return [t, t * .97, t * .93]; };
    const kids = nodes.map(() => []); nodes.forEach((n, i) => n.from >= 0 && kids[n.from].push(i)); const walk = (i, from) => { const pts = from >= 0 ? [nodes[from].p] : [], rad = from >= 0 ? [Math.min(nodes[from].r, nodes[i].r * 1.35)] : [];
      if (from > 0 && nodes[i].r > .07) { const f = nodes[from], up = nodes[f.from]; if (up) { pts.unshift(up.p.clone().lerp(f.p, .25)); rad.unshift(Math.min(up.r * .86, nodes[i].r * 1.5)); rad[1] = Math.min(f.r * .98, nodes[i].r * 1.45); } } /* a thick branch starts inside the trunk and swells out of it */ let j = i; for (;;) { pts.push(nodes[j].p); rad.push(nodes[j].r); const l = kids[j]; if (!l.length) break; let b = l[0]; for (const q of l) if (nodes[q].r > nodes[b].r) b = q; for (const q of l) if (q !== b) walk(q, j); j = b; }
      if (pts.length > 1 && (rad[0] > o.thin || pts.length > 5)) g.tube(pts, rad, rad[0] > .16 ? 9 : rad[0] > .05 ? 5 : 3, bark, from < 0 ? .5 : 0); }; walk(0, -1);
    /* leaves on every thin twig, more at the ends */
    const norm = (p, f) => { const e = v3(p.x - mid.x, (p.y - mid.y) * 1.25 + .5, p.z - mid.z).normalize(); if (f.dot(e) < 0) f = f.clone().negate(); return e.multiplyScalar(1.15).addScaledVector(f, .75).normalize(); };
    const holes = nodes.filter(n => !n.kids || n.r < o.leafy); const per = o.sprigs / holes.length;
    for (const n of holes) { const c = Math.floor(per * (n.kids ? .75 : 1.5) + R()), way = nodes[n.from] ? n.p.clone().sub(nodes[n.from].p).normalize() : v3(0, 1, 0), tone = .8 + R() * .4, warm = R();
      for (let i = 0; i < c; i++) { const d = way.clone().multiplyScalar(.75).add(v3(R() - .5, R() - .5 - o.droop, R() - .5).multiplyScalar(1.7)).normalize(), size = o.size * (.7 + R() * .6);
        g.sprig(n.p.clone().addScaledVector(d, -size * .12), d, size, o.leaf, p => { const e = out(p), h = Math.max(0, Math.min(1, (p.y - o.lo) / (o.hi - o.lo))), q = (LITE ? .13 + .87 * e * e * (.42 + .58 * h) : .20 + .80 * e * e * (.50 + .50 * h)) * tone; return [q * (.93 + warm * .2), q * .92, q * (.8 + .15 * (1 - warm))]; }, norm); } }
    return g.done();
  }

  function palm(o) {
    const g = plant(o.seed), { R, v3, put } = g, pts = [], rad = [], n = o.rings; for (let i = 0; i <= n; i++) { const t = i / n; pts.push(v3(o.lean * t * t, -.4 + (o.high + .4) * t, o.lean * .3 * t)); rad.push(o.girth * (1.1 - .42 * t + .55 * Math.pow(1 - t, 9) + (i % 2 ? .035 : -.02))); }
    g.tube(pts, rad, 9, p => { const t = p.y / o.high, k = (.62 + .1 * Math.sin(p.y * 21)) * (1 - .6 * Math.max(0, t - .86) / .14); return [k, k * .97, k * .9]; }, 0); const top = pts[n], [u0, v0, u1, v1] = Y.CELL.palm, um = (u0 + u1) / 2, S = o.parts;
    for (let k = 0; k < o.fronds; k++) {
      const u = (k + .5) / o.fronds, az = k * 2.39996 + R() * .35, up = 1.38 - u * o.fall, len = o.len * (.8 + R() * .3) * (.8 + .3 * Math.sin(Math.min(1, u * 1.6) * 1.57)), d = v3(Math.cos(az), 0, Math.sin(az)), side = v3(-d.z, 0, d.x), twist = (R() - .5) * .9, dry = u > .9 && R() < .75; let p = top.clone().addScaledVector(d, .08), ang = up, was = null;
      for (let i = 0; i <= S; i++) { const t = i / S, dir = d.clone().multiplyScalar(Math.cos(ang)).add(v3(0, Math.sin(ang), 0)), over = d.clone().multiplyScalar(-Math.sin(ang)).add(v3(0, Math.cos(ang), 0)), tw = twist * t, s2 = side.clone().multiplyScalar(Math.cos(tw)).addScaledVector(over, Math.sin(tw)), o2 = over.clone().multiplyScalar(Math.cos(tw)).addScaledVector(side, -Math.sin(tw)), w = o.width * Math.pow(Math.sin(Math.PI * Math.min(.985, .1 + t * .86)), .55), hang = .32 + .55 * t + (dry ? .5 : 0);
        const row = { p: p.clone(), l: p.clone().addScaledVector(s2, -w).addScaledVector(o2, -w * hang), r: p.clone().addScaledVector(s2, w).addScaledVector(o2, -w * hang), nl: o2.clone().addScaledVector(s2, -.55).add(v3(0, .25, 0)).normalize(), nr: o2.clone().addScaledVector(s2, .55).add(v3(0, .25, 0)).normalize(), v: v0 + (v1 - v0) * (.02 + .97 * t) };
        const lit = (.34 + .74 * Math.min(1, t * 1.7)) * (.62 + .5 * Math.max(0, Math.min(1, (up + .6) / 1.7))), c = dry ? [lit * 1.45, lit * .86, lit * .62] : [lit * (.86 + .3 * (1 - u)), lit * .97, lit * .8];
        if (was) for (const [e, eu, en] of [['l', u0, 'nl'], ['r', u1, 'nr']]) { put(was.p, was[en], um, was.v, was.c); put(row[e], row[en], eu, row.v, c); put(row.p, row[en], um, row.v, c); put(was.p, was[en], um, was.v, was.c); put(was[e], was[en], eu, was.v, was.c); put(row[e], row[en], eu, row.v, c); }
        row.c = c; was = row; p.addScaledVector(dir, len / S); ang -= o.sag / S * (.35 + 1.5 * t) * (.35 + .65 * Math.cos(Math.max(-1.4, ang))); }
    }
    return g.done();
  }

  const ell = (cy, a, b, flat = 2) => (x, y, z) => { const h = (y - cy) / b, r = Math.hypot(x, z) / a; return Math.sqrt(r * r + Math.pow(Math.abs(h), flat)); };
  /* rain tree, angsana, coconut palm, casuarina, shrub, oil palm: the same places in the list, sizes and heights as always */
  function grow() {
    const f = LITE ? .62 : 1, big = LITE ? 1.2 : 1;
    const lumps = (base, seed, k) => (x, y, z) => { const a = Math.atan2(z, x), w = 1 + k * (Math.sin(a * 3 + seed) * .5 + Math.sin(a * 5 + seed * 2 + y * .6) * .35 + Math.sin(y * 1.7 + a * 2) * .3); return base(x / w, y, z / w); };
    return [
      broad({ seed: 21, wide: 6.6, lo: 4.7, hi: 9.6, light: 620, step: .52, trunk: [[.02, .4, 0], [.05, 1.1, .02], [.1, 1.8, .05]], forks: 5, open: .82, up: .12, tip: .016, girth: .4, thin: .02, leafy: .03, sprigs: (LITE ? 1650 : 4300) * f, size: (LITE ? .60 : .34) * big, leaf: 'broad', droop: .1, crown: lumps((x, y, z) => { const r = Math.hypot(x, z) / 6.4, roof = 9.3 - 2.9 * r * r, floor = 6.9 - 1.6 * r; return y > floor ? Math.sqrt(r * r * .75 + Math.pow(Math.max(0, (y - floor) / Math.max(.3, roof - floor)), 2)) : 1 + floor - y; }, 1, .24) }),
      broad({ seed: 22, wide: 4.5, lo: 3.3, hi: 10, light: 640, step: .46, trunk: [[0, .5, 0], [.03, 1.3, .02], [.02, 2.1, 0], [0, 2.7, .03]], forks: 4, open: .5, up: .2, tip: .015, girth: .27, thin: .018, leafy: .028, sprigs: (LITE ? 1600 : 4100) * f, size: (LITE ? .54 : .31) * big, leaf: 'broad', droop: .16, crown: lumps(ell(6.7, 4.3, 3.3), 4, .55) }),
      palm({ seed: 23, high: 9, girth: .185, lean: .9, rings: 30, fronds: LITE ? 22 : 30, len: 4.3, width: .5, fall: 2.35, sag: 1.75, parts: LITE ? 7 : 11 }),
      broad({ seed: 24, wide: 2, lo: 1.2, hi: 11.4, light: 420, step: .42, trunk: Array.from({ length: 24 }, (_, i) => [Math.sin(i * .5) * .05, .4 + i * .44, Math.cos(i * .6) * .05]), forks: 0, open: 0, up: .05, tip: .012, girth: .23, thin: .014, leafy: .024, sprigs: 1050 * f, size: .72 * big, leaf: 'needle', droop: .35, crown: lumps((x, y, z) => Math.hypot(x, z) / Math.max(.12, 1.85 * Math.pow(Math.max(0, 1 - (y - 1.2) / 10.6), .75)), 2, .25) }),
      broad({ seed: 25, wide: 1.6, lo: .05, hi: 1.75, light: 230, step: .2, trunk: [[0, .02, 0]], forks: 5, open: .9, up: .25, tip: .008, girth: .05, thin: .012, leafy: .016, sprigs: (LITE ? 420 : 700) * f, size: (LITE ? .36 : .27) * big, leaf: 'broad', droop: 0, crown: lumps(ell(.62, 1.42, 1.02), 3, .2) }),
      palm({ seed: 26, high: 4.5, girth: .36, lean: .1, rings: 14, fronds: LITE ? 30 : 42, len: 4.7, width: .44, fall: 2.3, sag: 1.5, parts: LITE ? 7 : 10 })
    ];
  }

  /* ---------- the pictures ---------- */
  const PX = Real.ultra ? 512 : LITE ? Real.touch ? 128 : 256 : 448;
  function bake(R, geos, own, size) {
    const n = geos.length, w = PX * VIEWS, h = PX * n, mk = () => new T.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, anisotropy: LITE ? 1 : 4 }), tile = new T.WebGLRenderTarget(PX, PX, { samples: Real.touch ? 0 : 4, minFilter: T.NearestFilter, magFilter: T.NearestFilter }), a = mk(), b = mk(), box = [];
    const vs = 'attribute vec3 color;varying vec2 u;varying vec3 c,n;void main(){u=uv;c=color;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', head = `uniform sampler2D m;varying vec2 u;varying vec3 c,n;void main(){vec4 t=texture2D(m,u);if(t.a<.42)discard;float bk=step(.5,u.x)*step(u.x,.63)*step(u.y,.5);`;
    const mat = f => new T.ShaderMaterial({ uniforms: { m: { value: Y.atlas() } }, vertexShader: vs, fragmentShader: head + f, side: T.DoubleSide, toneMapped: false });
    const col = mat(own ? 'vec3 q=vec3(dot(t.rgb*c,vec3(.3,.6,.1))*mix(5.2,3.4,bk));gl_FragColor=vec4(sqrt(clamp(q,0.,1.)),1.);}' : 'gl_FragColor=vec4(sqrt(clamp(t.rgb*c,0.,1.)),1.);}'), nor = mat('gl_FragColor=vec4(normalize(n)*.5+.5,mix(clamp(c.g*1.3-.3,.04,1.),0.,bk));}');
    /* each view is drawn on one small smoothed tile and then laid into the sheet: smoothing the whole sheet at once would hold 200 MB */
    const lay = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { t: { value: tile.texture } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t;varying vec2 u;void main(){gl_FragColor=texture2D(t,u);}', depthTest: false, depthWrite: false, blending: T.NoBlending, toneMapped: false })), ls = new T.Scene(); lay.frustumCulled = false; ls.add(lay);
    const sc = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 200), o = new T.Mesh(new T.BufferGeometry(), col); sc.add(o); o.frustumCulled = false;
    const keep = [R.getRenderTarget(), R.autoClear, R.getClearColor(new T.Color()), R.getClearAlpha(), R.shadowMap.autoUpdate]; R.autoClear = false; R.shadowMap.autoUpdate = false;
    geos.forEach(g => { let r = 0, lo = 0, hi = 0; const p = g.attributes.position; for (let i = 0; i < p.count; i++) { r = Math.max(r, Math.hypot(p.getX(i), p.getZ(i))); lo = Math.min(lo, p.getY(i)); hi = Math.max(hi, p.getY(i)); } box.push([r * 1.03, lo - (hi - lo) * .012, hi + (hi - lo) * .035 + .1]); });
    for (const [rt, m, clear, al] of [[a, col, own ? '#777777' : '#7c8a4e', 0], [b, nor, '#80ff80', .7]]) {
      R.setClearColor(new T.Color().setStyle(clear, T.LinearSRGBColorSpace), al); o.material = m;
      geos.forEach((g, k) => { o.geometry = g; const [r, lo, hi] = box[k]; for (let v = 0; v < VIEWS; v++) { const s = v / VIEWS * 6.28319; Object.assign(cam, { left: -r, right: r, top: hi, bottom: lo }); cam.updateProjectionMatrix(); cam.position.set(Math.sin(s) * 60, 7, Math.cos(s) * 60); cam.lookAt(0, 0, 0); cam.position.y = 0; cam.rotation.set(0, s, 0); cam.updateMatrixWorld(); R.setRenderTarget(tile); R.clear(); R.render(sc, cam); rt.viewport.set(v * PX, (n - 1 - k) * PX, PX, PX); rt.scissor.set(v * PX, (n - 1 - k) * PX, PX, PX); rt.scissorTest = true; R.setRenderTarget(rt); R.render(ls, cam); } });
      rt.viewport.set(0, 0, w, h); rt.scissorTest = false;
    }
    R.setRenderTarget(keep[0]); R.autoClear = keep[1]; R.setClearColor(keep[2], keep[3]); R.shadowMap.autoUpdate = keep[4]; col.dispose(); nor.dispose(); tile.dispose(); lay.geometry.dispose(); lay.material.dispose();
    return { geos, a, b, box, n, own, dispose() { a.dispose(); b.dispose(); geos.forEach(g => g.dispose()); } };
  }

  /* turns a flat card to face the camera (or, for its shadow, the sun) and finds the two pictures nearest that side */
  const FACE = (to, sun) => `
    vec3 io=instanceMatrix[3].xyz;vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    vec2 tv=${to};float az=atan(tv.x,tv.y),turn=atan(-instanceMatrix[0].z,instanceMatrix[0].x);
    float vi=(az-turn)/6.2831853*${VIEWS}.+${VIEWS * 2}.;vF=fract(vi);float v0=mod(floor(vi),${VIEWS}.),v1=mod(v0+1.,${VIEWS}.);
    vec3 bx=aBox;float wd=(sc.x+sc.z)*.5;vec2 rt=vec2(cos(az),-sin(az)),q=position.xy;
    vec3 wp=io+vec3(rt.x*q.x*bx.x*wd,(bx.y+(bx.z-bx.y)*q.y)*sc.y,rt.y*q.x*bx.x*wd);
    vec2 cu=vec2((q.x*.5+.5)*.992+.004,q.y*.992+.004);vU=vec4((v0+cu.x)/${VIEWS}.,(v1+cu.x)/${VIEWS}.,(uN-1.-aKind+cu.y)/uN,q.y);
    vR=vec2(cos(turn),sin(turn));vI=io;`;
  const ATT = 'attribute vec3 aBox;attribute float aKind;uniform float uN,uT;uniform vec3 uSun,uFrom;varying vec4 vU;varying vec2 vR;varying float vF;varying vec3 vI;\n';
  function cards(B) {
    const m = new T.MeshLambertMaterial({ alphaTest: .4, alphaToCoverage: true, side: T.DoubleSide }), px = `vec2(${PX * VIEWS}.,${PX * B.n}.)`;
    if (!Real.touch) m.defines = { A2C: '' };
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { uA: { value: B.a.texture }, uB: { value: B.b.texture }, uN: { value: B.n }, uT: Y.clock, uSun: { value: Y.SUN }, uFrom: eye });
      sh.vertexShader = ATT.replace('uniform vec3 uSun,uFrom;', sh.vertexShader.includes('uniform vec3 uSun') ? 'uniform vec3 uFrom;' : 'uniform vec3 uSun,uFrom;') + 'varying float vD;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);').replace('#include <begin_vertex>', FACE('cameraPosition.xz-instanceMatrix[3].xz') + `
        vD=distance(cameraPosition.xz,io.xz);float sw=.0055*q.y*bx.z*sc.y;wp.x+=sw*sin(uT*1.3+io.x*.4+q.y*2.);wp.z+=sw*.7*sin(uT*1.7+io.z*.3);vec3 transformed=wp;`)
        .replace('#include <project_vertex>', 'vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);gl_Position=projectionMatrix*mvPosition;')
        .replace('#include <worldpos_vertex>', `vec4 worldPosition=vec4(transformed+uSun*bx.x*wd*.95,1.);`);
      sh.fragmentShader = 'uniform sampler2D uA,uB;uniform float uT;varying vec4 vU;varying vec2 vR;varying float vF,vD;varying vec3 vI;\n' + Y.NOISE + sh.fragmentShader.replace('#include <map_fragment>', `
        vec2 wv=vec2(sin(uT*2.1+vU.w*31.+vI.x),sin(uT*2.7+vU.x*170.+vI.z))*vec2(.00022,.0011)*vU.w;
        float hs=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));${NEAR > 0 ? `if(vD<${NEAR}.+3.&&hs>(vD-${NEAR}.)/3.)discard;` : ''}
        vec2 p0=vec2(vU.x,vU.z)+wv,p1=vec2(vU.y,vU.z)+wv;float fm=smoothstep(.3,.7,vF);vec2 gx=dFdx(p0),gy=dFdy(p0);
        ${LITE ? 'if(hs<fm)p0=p1;vec4 ca=textureGrad(uA,p0,gx,gy),cb=textureGrad(uB,p0,gx,gy);' : 'vec4 ca=mix(texture2D(uA,p0),texture2D(uA,p1),fm),cb=mix(texture2D(uB,p0),texture2D(uB,p1),fm);'}
        vec2 dl=gx*${px},dm=gy*${px};float ll=max(0.,.5*log2(max(max(dot(dl,dl),dot(dm,dm)),1e-6)));ca.a*=1.+${LITE ? '.22' : '.11'}*min(ll,5.);
        diffuseColor.rgb*=ca.rgb*ca.rgb${B.own || LITE ? '' : '*vec3(.90,1.05,1.02)'};diffuseColor.a=ca.a;vec3 bn=cb.xyz*2.-1.;float open_=cb.a;`)
        .replace('#include <normal_fragment_begin>', `vec3 normal=normalize((viewMatrix*vec4(bn.x*vR.x+bn.z*vR.y,bn.y,-bn.x*vR.y+bn.z*vR.x,0.)).xyz);vec3 nonPerturbedNormal=normal;`)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse*=.45+.75*open_;\n' + Y.THRU(B.own ? .5 : 1.7, 'open_*.6'));
      if (!B.own) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', '');
    };
    m.customProgramCacheKey = () => 'card' + B.n + !!B.own; return m;
  }
  function shadows(B) {
    return new T.ShaderMaterial({ uniforms: { uA: { value: B.a.texture }, uN: { value: B.n }, uT: { value: 0 }, uSun: { value: Y.SUN }, uFrom: eye }, side: T.DoubleSide,
      vertexShader: ATT + 'varying vec2 vZ;void main(){' + FACE('uSun.xz') + 'gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);vZ=gl_Position.zw;}',
      fragmentShader: '#include <packing>\nuniform sampler2D uA;varying vec4 vU;varying float vF;varying vec2 vZ;void main(){float a=vF<.5?texture2D(uA,vU.xz).a:texture2D(uA,vU.yz).a;if(a<.45)discard;gl_FragColor=packDepthToRGBA(.5*vZ.x/vZ.y+.5);}' });
  }
  let CARD = null; const card = () => { if (CARD) return CARD; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); return CARD = g; };

  /* everything that grows on one hole: B is the set of pictures, geos the models, list the trees with a finished matrix and colour */
  function wood(B, geos, list, leaf) {
    const group = new T.Group(), n = list.length, g = new T.InstancedBufferGeometry(), c = card(); g.index = c.index; for (const k in c.attributes) g.setAttribute(k, c.attributes[k]);
    const bx = new Float32Array(n * 3), kd = new Float32Array(n); list.forEach((t, i) => { bx.set(B.box[t.kind], i * 3); kd[i] = t.kind; }); g.setAttribute('aBox', new T.InstancedBufferAttribute(bx, 3)); g.setAttribute('aKind', new T.InstancedBufferAttribute(kd, 1));
    const far = new T.InstancedMesh(g, cards(B), Math.max(1, n)); far.count = n; list.forEach((t, i) => { far.setMatrixAt(i, t.m); far.setColorAt(i, t.c); }); far.frustumCulled = false; far.receiveShadow = true; far.customDepthMaterial = shadows(B); group.add(far);
    const close = geos.map((q, k) => { const l = list.filter(t => t.kind === k); if (!l.length) return null; const m = new T.InstancedMesh(q, leaf, Math.min(CAPS, l.length)); m.count = 0; m.setColorAt(0, l[0].c); m.frustumCulled = false; m.receiveShadow = true; m.visible = false; group.add(m); return { m, l }; }).filter(Boolean);
    let at = null; function near(e) { if (at && Math.hypot(e.x - at.x, e.z - at.z) < 1.5) return; at = { x: e.x, z: e.z }; for (const { m, l } of close) { const q = []; for (const t of l) { const d = Math.hypot(t.x - e.x, t.z - e.z); if (d < NEAR + 5) q.push([d, t]); } q.sort((a, b) => a[0] - b[0]); const c = Math.min(q.length, m.instanceMatrix.count); for (let i = 0; i < c; i++) { m.setMatrixAt(i, q[i][1].m); m.setColorAt(i, q[i][1].c); } m.count = c; m.visible = c > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
    return { group, far, near, dispose() { far.customDepthMaterial.dispose(); } };
  }
  return { on, NEAR, grow, bake, wood };
})();
