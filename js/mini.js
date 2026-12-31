/* Kampung Mini Golf, the rules of the ground: nine tiny holes, their walls, moving things, water and ramps, and how the ball rolls and bounces there.
   No drawing in here (js/kampung.js draws, from the same outlines, so what you see is what the ball hits). Metres and seconds; x right, z towards the first camera, y up.
   A bounce is the same at every speed: the ball leaves a wall at the angle it came, a little slower. Nothing in here is random. */
const Mini = (() => {
  const PI = Math.PI, R = .05, LH = .1, GR = 9.81, ROLL = .62, PULL = 5 / 7 * GR, WALLH = .27, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot;
  const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const inP = (P, x, z) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
  /* a smooth line through points (centripetal enough for these gentle bends) */
  const spline = (C, n) => { const o = [], p = i => C[clamp(i, 0, C.length - 1)]; for (let i = 0; i < C.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2); o.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); } o.push(C[C.length - 1]); return o; };
  /* outline of a strip from its middle line and half width */
  const strip = (C, w) => { const L = [], Q = []; C.forEach((c, i) => { const p = C[Math.max(0, i - 1)], q = C[Math.min(C.length - 1, i + 1)], u = [c[0] - p[0], c[1] - p[1]], v = [q[0] - c[0], q[1] - c[1]], lu = hyp(...u), lv = hyp(...v); if (lu) { u[0] /= lu; u[1] /= lu; } if (lv) { v[0] /= lv; v[1] /= lv; } const a = lu ? u : v, b = lv ? v : u, n = [-(a[1] + b[1]), a[0] + b[0]], l = n[0] * n[0] + n[1] * n[1], k = 2 * w / l; L.push([c[0] + n[0] * k, c[1] + n[1] * k]); Q.push([c[0] - n[0] * k, c[1] - n[1] * k]); }); return L.concat(Q.reverse()); };
  const box = (x, z, w, d, ry = 0, o = {}) => ({ x, z, w, d, ry, h: 1, ...o }), post = (x, z, r, o = {}) => ({ x, z, r, h: 1, ...o });
  /* back and forth from -1 to 1 with a rest at each end, once in T seconds */
  const pace = (t, T, rest) => { const u = ((t / T) % 1 + 1) % 1, s = u < .5 ? u * 2 : 2 - u * 2, k = clamp((s - rest) / (1 - 2 * rest), 0, 1); return Math.cos(PI * k) * -1; };

  /* ---------- the holes ---------- */
  const S6 = spline([[-1.2, 8], [-3.2, 4.9], [-1.4, 2.2], [2.3, .9], [3.6, -1.7], [1.2, -4.3], [.4, -7.2]], 10), S8 = spline([[-6.8, 4.9], [-4.1, 3.0], [-.8, 2.7], [2.2, 3.6], [5.0, 2.6], [6.5, .6]], 8);
  const TRAY = { x: -2.25, z: 2.75, ry: -.8, w: .95, d: 1.15, h: .34 }, POT = { x: 0, z: -3.75, r: 1.36, y: 1.36 }, RAMP = { z0: .95, z1: -2.39, z2: -2.655, k: .3 };
  /* the coop's front: sticks on both sides of a little door on the straight line from tee to hole */
  const COOPA = -Math.atan2(4, 11.95) + PI / 2, coopAt = u => [2.35 - Math.cos(COOPA) * u, 3.346 + Math.sin(COOPA) * u];
  const COOP = [[-.76, 1.09], [.76, 1.09]].map(([u, w]) => [...coopAt(u), w]);
  const HOLES = [
    { name: 'Rumah Kampung', par: 4, t: .1, tee: [-6.6, .35], cup: [5.35, 4.35], trick: 'Putt under the house, between the pillars', cut: 'Straight through the chicken coop',
      lanes: [[[-7.3, -.9], [6.6, -.9], [6.6, 5.3], [3.4, 5.3], [3.4, 4.08], [-4.2, 1.5], [-7.3, 1.5]]],
      solid: [box(4.05, 1.55, 2.2, 1.5, 0, { k: 'brick' }), ...[-4.55, -2.6, -.6, 1.35].flatMap(x => [post(x, .1, .15, { k: 'pillar' }), post(x, 2.7, .15, { k: 'pillar' })]),
        /* the coop: a small open door in the middle of a wall of sticks */
        ...COOP.map(q => box(q[0], q[1], q[2], .07, COOPA, { k: 'coop' }))], cutz: [[2.35, 3.36, .3]],
      route: [[-3.3, -.58], [2.2, -.42], [5.85, -.2], [5.85, 1.6], [5.35, 4.35]] },
    { name: 'Longkang', par: 5, t: .4, tee: [-4.55, 5.1], cup: [5.6, -3.1], trick: 'Cross the drain on the narrow plank', cut: 'Drop in by the green slide and ride the water',
      lanes: [rect(-5.8, .5, -1.6, 6), rect(-5.8, -4.5, 6.6, -1.85), Object.assign(rect(-5.01, -1.85, -4.39, .5), { open: 1 }), Object.assign(rect(-2.8, -.15, -2.2, .5), { open: 1 })],
      solid: [post(-2.2, -2.6, .42, { k: 'tyre' }), post(.4, -3.7, .42, { k: 'tyre' }), post(2.6, -2.75, .42, { k: 'tyre' })],
      height: (x, z) => z > -1.5 && z < .15 && (x < -5.01 || x > -4.39) && (x < -2.8 || x > -2.2) ? -.4 : x > -2.8 && x < -2.2 && z < .5 && z > -1.5 ? Math.max(-.4, LH - (.5 - z) * .72) : null,
      route: [[-4.68, 1.0], [-4.7, -2.95], [-2.2, -3.65], [-.9, -3.2], [.6, -2.75], [2.6, -3.75], [5.6, -3.1]] },
    { name: 'Pasar Malam', par: 5, t: .95, tee: [-2.2, 5.9], cup: [-2.2, -5.2], trick: 'Wait for a gap between the shoppers', cut: 'Under the apam balik table',
      lanes: [strip([[-2.2, 6.6], [-2.2, 2.6], [2.1, 2.6], [2.1, -2.2], [-2.2, -2.2], [-2.2, -6]], .78), rect(-2.4, -1.42, -2.04, 1.82)], cutz: [[-2.2, .2, .5]],
      solid: [], movers: [
        t => { const p = pace(t, 6.4, .2); return post(.4, 2.6 + 1.5 * p, .17, { k: 'shopper', i: 0, face: p }); },
        t => { const p = pace(t + 1.7, 7.2, .22); return post(2.1 + 1.45 * p, .3, .17, { k: 'shopper', i: 1, face: p }); }],
      route: [[-2.2, 2.55], [2.1, 2.55], [2.1, -2.15], [-2.2, -2.2], [-2.2, -5.2]] },
    { name: 'Mamak Stall', par: 3, t: 1.15, tee: [-4.2, 4.7], cup: [3.5, -2.7], trick: 'Bounce past the table legs and stools', cut: 'Up the roti canai tray',
      lanes: [rect(-5.2, -3.7, 4.6, 5.6)],
      tables: [[-3.1, 1.0], [.5, 3.1], [-.1, -1.3], [-3.5, -2.3], [3, .7]], stools: [[-2.2, .3], [-3.9, 1.7], [1.35, 2.4], [-.4, 3.75], [.75, -1.9], [-1, -.8], [-2.65, -2.9], [-4.4, -1.6], [3.9, 1.3], [2.1, .1], [1.75, -2.9]],
      get solid() { const l = []; for (const [x, z] of this.tables) for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .6; l.push(post(x + Math.cos(a) * .44, z + Math.sin(a) * .44, .035, { k: 'leg', h: .7 })); } for (const [x, z] of this.stools) l.push(post(x, z, .2, { k: 'stool', h: .55 })); return l; },
      height(x, z, b) { if (!b || !b.tray) return null; const q = tray(x, z); return LH + .02 + clamp(.5 - q[1] / TRAY.d, 0, 1) * TRAY.h; },
      route: [[-1.55, 4.35], [2.75, 4.2], [2.5, 1.7], [1.35, .5], [2.9, -1.4], [3.5, -2.7]] },
    { name: 'Kedai Runcit', par: 3, t: 1.25, tee: [-6, .35], cup: [5.0, 4.6], trick: 'Time your putt past the swinging door', cut: 'Straight at the ice cream freezer',
      lanes: [[[-6.7, -.9], [3.75, -.9], [6.3, 1.65], [6.3, 5.5], [3.6, 5.5], [3.6, 1.15], [-6.7, 1.15]]],
      solid: [box(4.02, 2.9, .62, .46, .1, { k: 'crate' }), post(-1.75, .92, .27, { k: 'sack' })],
      movers: [t => { const a = .12 + 1.4 * (.5 + .5 * pace(t, 5.2, .17)), l = 1.4; return { x: -2.6 + Math.cos(a) * l / 2, z: -1.1 + Math.sin(a) * l / 2, w: l, d: .07, ry: -a, h: 2.2, k: 'door', a, hx: -2.6, hz: -1.1 }; }],
      route: [[-3.2, .35], [1.2, .3], [3.6, .3], [4.95, 1.9], [5.0, 4.6]] },
    { name: 'Sawah', par: 6, t: 1.12, tee: [-1.5, 7.45], cup: [.42, -6.5], chip: [.1, 6.9], chipTo: { x: -.55, z: -1.55, y: 1.0 }, trick: 'Follow the narrow path', cut: 'Chip off the sleeping buffalo',
      line: S6, lanes: [Object.assign(strip(S6, .52), { open: 1 }), Object.assign(rect(-.45, 6.5, .65, 7.3), { open: 1, mat: 1 })], solid: [], base: .2, wet: 1, buffalo: [-.55, -1.55],
      route: S6.filter((p, i) => i % 5 === 0 && i > 5 && p[1] > -6).concat([[.42, -6.5]]) },
    { name: 'Padang Bola', par: 2, t: 1.85, tee: [-.55, 5.5], cup: [0, -5], chip: [.85, 5.35], chipTo: { x: 1.22, z: -4, y: 1.62 }, trick: 'Get past the goalkeeper', cut: 'Chip into the top corner',
      lanes: [rect(-1.75, -5.6, 1.75, 6.4)], solid: [post(-1.72, -4, .055, { k: 'goalpost', h: 2.1 }), post(1.72, -4, .055, { k: 'goalpost', h: 2.1 })],
      movers: [t => { const p = pace(t, 4.4, .06); return box(1.12 * p, -3.35, .92, .24, 0, { k: 'keeper', h: .5, face: p }); }],
      route: [[0, -5]] },
    { name: 'Surau Lane', par: 6, t: 1.6, tee: [-6.3, 4.5], cup: [6.25, 1.0], trick: 'Roll quietly past the slippers', cut: '', calm: 1,
      line: S8, lanes: [strip(S8, .85)], solid: [[-3.7, 3.42, .4], [-2.05, 2.28, -.2], [-.35, 3.25, .1], [1.55, 2.95, .5], [3.3, 3.85, -.4], [4.75, 2.2, .3]].map(([x, z, ry]) => box(x, z, .26, .28, ry, { k: 'slippers', e: .35, h: .08 })),
      route: S8.filter((p, i) => i % 6 === 0 && i > 5 && p[0] < 5.6).concat([[6.25, 1.0]]) },
    { name: 'Kenduri', par: 2, t: 2.3, tee: [0, 5.9], cup: [POT.x, POT.z], chip: [2.35, 4.3], chipTo: { x: 0, z: -3.75, y: 1.0 }, trick: 'Up the ramp and into the giant periuk', cut: 'One perfect putt sets off the fireworks',
      lanes: [[[-.8, RAMP.z2], [.8, RAMP.z2], [.8, .95], [1.05, 1.5], [1.05, 6.7], [-1.05, 6.7], [-1.05, 1.5], [-.8, .95]], Object.assign(rect(1.85, 3.9, 2.85, 4.7), { open: 1, mat: 1 })], solid: [], noend: 1,
      height(x, z) { const r = hyp(x - POT.x, z - POT.z); if (r < POT.r) return .46 + .6 * r / POT.r; if (Math.abs(x) < 1.1 && z < RAMP.z0 && z > RAMP.z2 - .02) { const d = RAMP.z0 - Math.max(z, RAMP.z1), s = .5; return LH + (d < s ? d * d / (2 * s) : d - s / 2) * RAMP.k * 1.18; } return null; },
      route: [[0, -3.75]] }
  ];
  /* a point on the tray, seen from its middle: across, and down its slope */
  const tray = (x, z) => { const c = Math.cos(TRAY.ry), s = Math.sin(TRAY.ry), a = x - TRAY.x, b = z - TRAY.z; return [a * c - b * s, a * s + b * c]; };

  /* ---------- one hole, ready to play ---------- */
  function world(n) {
    const H = HOLES[n], lanes = H.lanes, solid = H.solid.slice(), walls = [], W = { H, n, t: 0, walls, solid, lanes, on: null, hold: false };
    const lane = (x, z) => { for (const P of lanes) if (inP(P, x, z)) return P; return null; };
    /* walls stand along every outline, except where two lanes meet */
    for (const P of lanes) if (!P.open) P.forEach((a, i) => {
      const b = P[(i + 1) % P.length], L = hyp(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, N = Math.max(1, Math.ceil(L / .02)); if (H.noend && a[1] === RAMP.z2 && b[1] === RAMP.z2) return; let st = null;
      for (let k = 0; k <= N; k++) { const m = (k + .5) / N * L, x = a[0] + ux * m, z = a[1] + uz * m, open = k < N && lanes.some(Q => Q !== P && (inP(Q, x + uz * .03, z - ux * .03) || inP(Q, x - uz * .03, z + ux * .03))); if (k === N || open) { if (st !== null) { walls.push([a[0] + ux * st, a[1] + uz * st, a[0] + ux * L * k / N, a[1] + uz * L * k / N]); st = null; } } else if (st === null) st = L * k / N; }
    });
    if (n === 3) { const c = Math.cos(TRAY.ry), s = Math.sin(TRAY.ry), at = (a, b) => [TRAY.x + a * c + b * s, TRAY.z - a * s + b * c], w = TRAY.w / 2, d = TRAY.d / 2; W.trayW = [[...at(-w, d), ...at(-w, -d)], [...at(w, d), ...at(w, -d)], [...at(-w, -d), ...at(w, -d)]]; }
    const base = H.base == null ? LH : H.base;
    W.lane = lane; W.height = (x, z, b) => { const h = H.height ? H.height(x, z, b) : null; if (h !== null) return h; const p = lane(x, z); return p ? p.mat ? base + .06 : base : 0; };
    const movers = H.movers || []; W.movers = (t = W.t) => movers.map(f => f(t));
    const say = (b, k, o) => { if (b.live && W.on) W.on(k, { x: b.x, y: b.y, z: b.z, v: hyp(b.vx, b.vz), ...o }); };
    /* what the ball touches: answers [push x, push z, how deep] or null */
    const seg = (b, q) => { const dx = q[2] - q[0], dz = q[3] - q[1], l = dx * dx + dz * dz, t = l ? clamp(((b.x - q[0]) * dx + (b.z - q[1]) * dz) / l, 0, 1) : 0, x = b.x - q[0] - dx * t, z = b.z - q[1] - dz * t, d = hyp(x, z); return d < R && d > 1e-9 ? [x / d, z / d, R - d] : null; };
    const hit = (b, o) => {
      if (o.r) { const x = b.x - o.x, z = b.z - o.z, d = hyp(x, z) || 1e-9; return d < R + o.r ? [x / d, z / d, R + o.r - d] : null; }
      const c = Math.cos(o.ry), s = Math.sin(o.ry), a = b.x - o.x, e = b.z - o.z, u = a * c - e * s, v = a * s + e * c, w = o.w / 2, d = o.d / 2, qx = clamp(u, -w, w), qz = clamp(v, -d, d); let nx = u - qx, nz = v - qz, l = hyp(nx, nz), deep;
      if (l > 1e-9) { if (l >= R) return null; nx /= l; nz /= l; deep = R - l; } else { const px = w - Math.abs(u), pz = d - Math.abs(v); if (px < pz) { nx = Math.sign(u) || 1; nz = 0; deep = px + R; } else { nx = 0; nz = Math.sign(v) || 1; deep = pz + R; } }
      return [nx * c + nz * s, -nx * s + nz * c, deep];
    };
    const bounce = (b, h, e, mx = 0, mz = 0) => { b.x += h[0] * h[2]; b.z += h[1] * h[2]; const vn = (b.vx - mx) * h[0] + (b.vz - mz) * h[1]; if (vn >= 0) return 0; b.vx -= (1 + e) * vn * h[0]; b.vz -= (1 + e) * vn * h[1]; return -vn; };
    /* walls and things, a few times over so that a corner is a corner */
    function touch(b, dt, ghost) {
      const low = b.y - b.g0 < WALLH - .1;
      for (let k = 0; k < 3; k++) {
        let any = false;
        if (low) for (const q of walls) { const h = seg(b, q); if (h) { any = true; const v = bounce(b, h, .78); if (v > .12) say(b, 'wall', { v }); } }
        if (W.trayW && low) for (let i = 0; i < 3; i++) { if (i === 2 && b.tray) continue; const h = seg(b, W.trayW[i]); if (h) { any = true; const v = bounce(b, h, .6); if (v > .12) say(b, 'metal', { v }); } }
        for (const o of solid) { if (b.y - LH > o.h) continue; const h = hit(b, o); if (h) { any = true; const v = bounce(b, h, o.e || .74); if (v > .08) say(b, o.k, { v, o }); } }
        if (!ghost) for (let i = 0; i < movers.length; i++) {
          const o = movers[i](W.t); if (b.y - LH > o.h) continue; const h = hit(b, o); if (!h) continue; any = true; const p = movers[i](W.t - .01); let mx = (o.x - p.x) / .01, mz = (o.z - p.z) / .01;
          if (o.k === 'door') { const w = (o.a - p.a) / .01, cx = b.x - o.hx, cz = b.z - o.hz; mx = -w * cz; mz = w * cx; }
          const v = bounce(b, h, .6, mx, mz); if (v > .05) say(b, o.k, { v, i });
          /* squeezed between a walker and a wall: the walker waits, the ball is never pushed through anything */
          if (walls.some(q => seg(b, q)) || solid.some(q => hit(b, q))) W.t -= dt;
        }
        if (!any) break;
      }
    }
    const back = (b, x, z, pen, k) => { b.done = 'back'; b.back = { x, z }; b.pen = pen; b.why = k; say(b, k); };
    /* the last good place on a lane, a step in from the edge */
    const safe = b => b.ok || { x: H.tee[0], z: H.tee[1] };
    /* throw the ball so that it comes down at a place after T seconds */
    const throwTo = (b, x, y, z, T) => { b.vx = (x - b.x) / T; b.vz = (z - b.z) / T; b.vy = (y - b.y) / T + GR * T / 2; b.air = true; };

    function one(b, dt, ghost) {
      if (b.ride != null) {      // on the water wheel: up, over, and out by the hole
        b.ride += dt; const a = -PI / 2 - Math.min(1, b.ride / 1.9) * 1.25 * PI, r = .92; b.x = 4.05 + Math.cos(a) * r; b.y = .25 + Math.sin(a) * r; b.z = -.7; b.vx = b.vz = 0; if (b.ride >= 1.9) { b.ride = null; b.out = 1; b.soft = .32; throwTo(b, 4.95, LH, -2.75, .55); say(b, 'drop'); } return;
      }
      if (b.flow) {      // carried along by the drain
        b.vx += (1.7 - b.vx) * dt * 2; b.vz += ((-.7 - b.z) * 2 - b.vz) * dt * 4; b.x += b.vx * dt; b.z += b.vz * dt; b.y = -.42 + .015 * Math.sin(b.x * 5); if (b.x > 4.02) { b.flow = 0; b.ride = 0; say(b, 'wheel'); } return;
      }
      b.g0 = W.height(b.x, b.z, b); const px = b.x, pz = b.z, py = b.y;
      if (b.air) {
        const v = hyp(b.vx, b.vy, b.vz), k = .006 * v * dt; b.vx -= b.vx * k; b.vz -= b.vz * k; b.vy -= (GR + b.vy * .006 * v) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
        if (n === 5 && b.vy < 0 && !b.moo) { const u = (b.x - H.buffalo[0]) / 1.35, w = (b.z - H.buffalo[1]) / .85; if (u * u + w * w < 1 && b.y < 1.0) { b.y = 1.0; b.moo = 1; b.soft = .1; throwTo(b, .62 + u * .3, .2, -5.95 + w * .3, 1.0); say(b, 'buffalo'); return; } }
        if (n === 6 && pz > -4 && b.z <= -4) {
          if (Math.abs(b.x) < 1.67 && b.y < 2.05) { b.goal = 1; const s = Math.sign(b.x) || 1; if (hyp(b.x - s * 1.22, b.y - 1.62) < .27) { b.tyre = 1; b.soft = .12; throwTo(b, s * .16, LH, -4.93, .62); } say(b, 'gol', { tyre: b.tyre }); } else if (Math.abs(b.x) < 1.8 && b.y < 2.27) { b.z = pz; b.vz *= -.45; b.vx *= .6; say(b, 'goalpost', { v: 3 }); }
        }
        if (b.goal && !b.tyre) { if (b.z < -5.25 && b.vz < 0) { b.z = -5.25; b.vz = .25; b.vx *= .15; if (b.vy > 0) b.vy = 0; } if (Math.abs(b.x) > 1.55) { b.x = Math.sign(b.x) * 1.55; b.vx *= -.2; } }
        if (n === 6 && !ghost && !b.goal && b.y < 1.85) { const o = movers[0](W.t); if (Math.abs(b.z - o.z) < .16 && Math.abs(b.x - o.x) < .5) { b.vz = Math.abs(b.vz) * .3; b.vx *= .4; b.vy = Math.min(b.vy, 0); b.z = o.z + .17; say(b, 'keeper', { v: 2, i: 0 }); } }
        if (n === 8) { const r = hyp(b.x - POT.x, b.z - POT.z), r0 = hyp(px - POT.x, pz - POT.z); if (r0 < POT.r - R && r >= POT.r - R && b.y < POT.y + .5) { const nx = (POT.x - b.x) / r, nz = (POT.z - b.z) / r; bounce(b, [nx, nz, r - POT.r + R], .35); say(b, 'metal', { v: 2 }); } else if (r0 >= POT.r && r < POT.r && b.y < POT.y) { bounce(b, [(b.x - POT.x) / r, (b.z - POT.z) / r, POT.r - r], .4); say(b, 'metal', { v: 2 }); } }
        touch(b, dt, ghost); const g = W.height(b.x, b.z, b);
        if (b.y <= g) {
          const L = lane(b.x, b.z), pot = n === 8 && hyp(b.x - POT.x, b.z - POT.z) < POT.r; b.y = g; if (!b.landed) { b.landed = true; b.carry = { x: b.x, z: b.z }; } if (!L && !pot) return n === 1 && b.z > -1.6 && b.z < .3 ? back(b, b.x < -3.5 && b.ok && b.ok.z > .4 || b.x < -3.5 ? -4.7 : safe(b).x, b.x < -3.5 ? .95 : safe(b).z, 1, 'longkang') : back(b, safe(b).x, safe(b).z, 1, H.wet ? 'plop' : 'out');
          b.bounced = (b.bounced || 0) + 1; const vy = -b.vy, f = b.soft || (pot ? .55 : .5); b.soft = 0; b.vx *= f; b.vz *= f; if (pot && !b.pot) { b.pot = 1; say(b, 'pot'); } else if (vy > .4) say(b, 'land', { v: vy }); b.vy = vy * .3; if (b.vy < .55) { b.air = false; b.vy = 0; }
        }
        return;
      }
      /* rolling */
      const e = .04, H_ = W.height, h0 = b.g0, gx = (H_(b.x + e, b.z, b) - H_(b.x - e, b.z, b)) / (2 * e), gz = (H_(b.x, b.z + e, b) - H_(b.x, b.z - e, b)) / (2 * e), edge = Math.abs(gx) > 1.2 || Math.abs(gz) > 1.2, pot = n === 8 && hyp(b.x - POT.x, b.z - POT.z) < POT.r - .05, ax = edge ? 0 : gx * PULL, az = edge ? 0 : gz * PULL;
      const v = hyp(b.vx, b.vz), fr = pot ? 1.6 : ROLL; if (v < .06 && hyp(ax, az) < fr * 1.15) { b.done = 'rest'; b.vx = b.vz = 0; return; }
      const d = Math.min(fr * dt, v) / (v || 1); b.vx += -ax * dt - b.vx * d; b.vz += -az * dt - b.vz * d; b.x += b.vx * dt; b.z += b.vz * dt; b.roll = (b.roll || 0) + dt; if (b.roll > 30) { b.done = 'rest'; return; }
      if (n === 3 && !b.tray) { const q = tray(b.x, b.z), p = tray(px, pz); if (p[1] > TRAY.d / 2 && q[1] <= TRAY.d / 2 && Math.abs(q[0]) < TRAY.w / 2) { b.tray = 1; say(b, 'tray'); } }
      if (n === 3 && b.tray) { const q = tray(b.x, b.z); if (q[1] > TRAY.d / 2 + .02) b.tray = 0; else if (q[1] < -TRAY.d / 2) { const s = hyp(b.vx, b.vz); b.tray = 0; b.y = LH + TRAY.h + .1; if (Math.abs(q[0]) > .33) { b.teh = 1; throwTo(b, .62, 1.3, 3.05, .8); } else { b.soft = .22; const far = clamp(5.95 + (s - 2.2) * .3, 5.5, 6.9), a = PI - TRAY.ry - PI + q[0] * -.12; throwTo(b, b.x + Math.sin(a) * far, LH, b.z - Math.cos(a) * far, 1.05); } say(b, 'flip'); return; } }
      touch(b, dt, ghost); const g = W.height(b.x, b.z, b);
      if (n === 1) {
        if (b.z < -.12 && b.x > -2.9 && b.x < -2.1 && b.z > -1.5) { b.flow = 1; b.vx *= .3; b.vz *= .4; say(b, 'flow'); return; }
        if (b.x < -3.5 && b.z < .45 && b.z > -1.8 && !lane(b.x, b.z)) return back(b, -4.7, .95, 1, 'longkang');
      }
      if (n === 8 && pot && !b.pot) { b.pot = 1; say(b, 'pot'); }
      if (h0 - g > .035) { b.air = true; b.y = h0; b.vy = clamp(-(gx * -b.vx + gz * -b.vz), 0, 4); if (n === 8 && !b.rim) { b.rim = 1; say(b, 'jump'); } if (!lane(b.x, b.z) && H.wet) b.slip = 1; return; }
      b.y = g; const L = lane(b.x, b.z); if (!L && !pot) return back(b, safe(b).x, safe(b).z, 1, H.wet ? 'plop' : 'out'); if (L && !L.mat && b.live) { b.ok = b.ok || { x: b.x, z: b.z }; if (!H.wet || near(b.x, b.z) < .3) { b.ok.x = b.x; b.ok.z = b.z; } }
    }
    /* how far a place is from the middle of a path */
    function near(x, z) { let m = 9; const C = H.line; if (!C) return 0; for (let i = 1; i < C.length; i++) { const a = C[i - 1], b = C[i], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); m = Math.min(m, hyp(x - a[0] - dx * t, z - a[1] - dz * t)); } return m; }
    /* one step of the game. Fast balls take smaller steps, so nothing is ever jumped through. Only the ball in play meets the moving things and moves their clock */
    W.step = (b, dt) => { const m = Math.max(1, Math.ceil(hyp(b.vx, b.vz) * dt / .02)), h = dt / m; for (let i = 0; i < m && !b.done; i++) { if (b.live) W.t += h; one(b, h, !b.live); if (b.teh && b.y <= 1.32 && b.vy < 0 && !b.done) { b.x = .62; b.z = 3.05; back(b, .35, 4.35, 0, 'teh'); } } };
    /* a ball in the air and nothing else, for working out a chip */
    W.fly = (b, dt) => { const v = hyp(b.vx, b.vy, b.vz), k = .006 * v * dt; b.vx -= b.vx * k; b.vz -= b.vz * k; b.vy -= (GR + b.vy * .006 * v) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; };
    /* between shots: time goes on, but nobody walks over a ball that is lying still */
    W.idle = (dt, ball) => { const t = W.t + dt; if (ball && W.movers(t).some(o => hit({ x: ball.x, z: ball.z }, o.r ? { ...o, r: o.r + .12 } : { ...o, w: o.w + .2, d: o.d + .24 }))) return; W.t = t; };
    /* a ball that stopped against something comes out by a hand's width, so the putter fits behind it */
    W.clear = p => { const q = { x: p.x, z: p.z }, m = .11; for (let k = 0; k < 6; k++) { let any = false; for (const s of walls.concat(W.trayW || [])) { const dx = s[2] - s[0], dz = s[3] - s[1], l = dx * dx + dz * dz, t = clamp(((q.x - s[0]) * dx + (q.z - s[1]) * dz) / l, 0, 1), x = q.x - s[0] - dx * t, z = q.z - s[1] - dz * t, d = hyp(x, z); if (d < R + m && d > 1e-9) { q.x += x / d * (R + m - d + 1e-4); q.z += z / d * (R + m - d + 1e-4); any = true; } } for (const o of solid) { const h = hit(q, o.r ? { ...o, r: o.r + m * .7 } : { ...o, w: o.w + m * 1.4, d: o.d + m * 1.4 }); if (h) { q.x += h[0] * (h[2] + 1e-4); q.z += h[1] * (h[2] + 1e-4); any = true; } } if (!any) break; } return lane(q.x, q.z) ? q : { x: p.x, z: p.z }; };
    /* can a ball roll straight from a to b? Moving things don't count */
    W.open = (a, b, way) => { const L = hyp(b[0] - a[0], b[1] - a[1]), N = Math.ceil(L / .04), q = { x: 0, z: 0 }; for (let i = 1; i <= N; i++) { q.x = a[0] + (b[0] - a[0]) * i / N; q.z = a[1] + (b[1] - a[1]) * i / N; if (!lane(q.x, q.z) && !(n === 8 && q.z < RAMP.z2)) return false; if (way && H.cutz && H.cutz.some(c => hyp(q.x - c[0], q.z - c[1]) < c[2])) return false; if (walls.some(s => seg(q, s)) || solid.some(o => hit(q, o.r ? { ...o, r: o.r + .03 } : { ...o, w: o.w + .06, d: o.d + .06 })) || W.trayW && W.trayW.some(s => seg(q, s)) || H.wet && near(q.x, q.z) > .44) return false; } return true; };
    /* where to putt next: the furthest corner of the way round that is in the open. rest: metres from there to the hole */
    W.next = p => { const r = H.route, L = r.length; for (let i = L - 1; i >= 0; i--) if (W.open([p.x, p.z], r[i], 1)) return { x: r[i][0], z: r[i][1], last: i === L - 1 }; let m = 1e9, k = r[0]; for (const q of r) { const d = hyp(q[0] - p.x, q[1] - p.z); if (d > .4 && d < m) { m = d; k = q; } } return { x: k[0], z: k[1], last: false }; };
    /* how fast a putt must leave to roll d metres along a bearing, slopes included */
    W.speed = (p, a, d, past = .35) => { const f = { x: Math.sin(a), z: -Math.cos(a) }; let v2 = 2 * ROLL * (d + past), y0 = W.height(p.x, p.z), y1 = y0; for (let i = 1; i <= 40; i++) y1 = Math.max(y1, n === 8 ? W.height(p.x + f.x * d * i / 40, p.z + f.z * d * i / 40) : y0); return Math.sqrt(v2 + 2 * PULL * (y1 - y0) * 1.03); };
    return W;
  }
  return { HOLES, world, R, LH, TRAY, POT, RAMP, inP, strip, spline, rect, pace };
})();
if (typeof module !== 'undefined') module.exports = Mini;
