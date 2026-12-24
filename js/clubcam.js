/* Camera swings with a stick or remote in your hands: finds it in the picture, follows its end as the club head, and works out how the
   lead hand has turned as a guess at the club face. Everything stays in the page; no picture is kept.
   Points are in picture heights: x runs 0 to the picture's shape, y runs 0 to 1. */
const ClubCam = (() => {
  const N = 224, cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true }); cv.width = cv.height = N;
  const RAD = Math.PI / 180, BODY = 50, L = new Float32Array(N * N), RIDGE = [0, 1, 2, 3].map(() => new Float32Array(N * N));                       // shoulders to hips is about 50 cm on an adult
  const wrap = a => { while (a > 180) a -= 360; while (a < -180) a += 360; return a; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }), see = p => (p.visibility ?? 1) > .3;
  const S = { on: false, sure: 0, ang: null, len: 0, head: null, ball: null, trail: [], face: null, face0: null, dist: null, hit: null, was: null, spin: 0, T: 0, down: false, near: null, bare: false, est: false, miss: 0, grip: {} };
  function clear() { Object.assign(S, { on: false, sure: 0, ang: null, head: null, ball: null, trail: [], face: null, face0: null, dist: null, was: null, spin: 0, near: null, last: null, h0: null, u: 0, top: 0, bare: false, est: false, miss: 0, odd: 0, grip: {} }); }

  /* a stick is a thin line that starts at the hands: brighter or darker than what is on both sides of it, all the way out */
  function look(pic, hands, T, skip, guess, body, arm, may) {
    const R = T * 2.1, vh = pic.height, k = N / (2 * R); g.fillStyle = '#777'; g.fillRect(0, 0, N, N); g.drawImage(pic, (hands.x - R) * vh, (hands.y - R) * vh, 2 * R * vh, 2 * R * vh, 0, 0, N, N);
    const d = g.getImageData(0, 0, N, N).data; for (let i = 0; i < N * N; i++) L[i] = d[i * 4] * .35 + d[i * 4 + 1] * .5 + d[i * 4 + 2] * .15;
    // how much each point looks like part of a thin line, for lines running four ways
    for (let m = 0; m < 4; m++) { const [ux, uy] = [[1, 0], [.7071, .7071], [0, 1], [-.7071, .7071]][m], M = RIDGE[m]; M.fill(0); for (const w of [2.6, 5]) { const o = Math.round(uy * w) * N + Math.round(ux * w), e = 6; for (let y = e; y < N - e; y++) for (let i = y * N + e, z = y * N + N - e; i < z; i++) { const p = L[i] - L[i + o], q = L[i] - L[i - o]; if (p * q > 0) { const v = Math.min(p < 0 ? -p : p, q < 0 ? -q : q); if (v > M[i]) M[i] = v; } } } }
    // your shirt and head are full of lines too, so nothing is looked for there
    const wipe = new Path2D(), at = q => [N / 2 + (q.x - hands.x) * k, N / 2 + (q.y - hands.y) * k]; body.forEach((q, i) => wipe[i ? 'lineTo' : 'moveTo'](...at(q))); wipe.closePath();
    g.save(); g.fillStyle = g.strokeStyle = '#f0f'; g.lineWidth = T * .16 * k; g.lineJoin = 'round'; g.fill(wipe); g.stroke(wipe); g.restore(); const m = g.getImageData(0, 0, N, N).data; for (let i = 0; i < N * N; i++) if (m[i * 4] > 235 && m[i * 4 + 1] < 20 && m[i * 4 + 2] > 235) RIDGE[0][i] = RIDGE[1][i] = RIDGE[2][i] = RIDGE[3][i] = 0;
    const r0 = T * .2 * k, r1 = Math.min(N / 2 - 7, R * k * .97), off = Math.round(T * .17 * k);
    // the stick rarely points exactly out of the middle of both wrists, so lines a little to either side count too
    const ray = deg => {
      const a = deg * RAD, dx = Math.sin(a), dy = Math.cos(a), nx = dy, ny = -dx, M = RIDGE[((Math.round(Math.atan2(ny, nx) / (Math.PI / 4)) % 4) + 4) % 4]; let top = null;
      for (let o = -off; o <= off; o += 1.5) {
        let run = 0, sum = 0, miss = 0, end = r0, x = N / 2 + nx * o + dx * r0, y = N / 2 + ny * o + dy * r0;
        for (let r = r0; r < r1; r++, x += dx, y += dy) { const xi = x + .5 | 0, yi = y + .5 | 0; if (xi < 6 || yi < 6 || xi > N - 7 || yi > N - 7) break; const v = M[yi * N + xi]; if (v > 5) { run++; sum += v > 40 ? 40 : v; end = r; miss = miss > .5 ? miss - .5 : 0; } else if (++miss > 7) break; }
        const len = (end - r0) / k / T, fill = run / Math.max(1, end - r0), score = fill < .62 ? 0 : Math.min(len, 1.3) * Math.sqrt(sum / Math.max(1, run)) * fill * (1 - .25 * Math.abs(o) / off); if (!top || score > top.score) top = { deg, len, end: end / k, score, o: o / k };
      }
      return top;
    };
    let best = null, any = null; const hinge = d => { const h = Math.abs(wrap(d - arm)); return h > 125 ? Math.max(.1, 1 - (h - 125) / 40) : 1; };
    for (let a = 0; a < 360; a += 2) {
      if ((may && !may(a)) || skip.some(s => Math.abs(wrap(a - s)) < 20)) continue; const q = ray(a), o = guess == null ? 0 : Math.abs(wrap(a - guess.a)); q.any = q.score * hinge(a); q.r = q.any * Math.max(.12, 1 - Math.max(0, o - guess.free) / 70);
      if (!best || q.r > best.r) best = q; if (!any || q.any > any.any) any = q;
    }
    const fine = q => { if (!q || q.len < .3) return null; let sx = 0, sw = 0; for (let a = -3; a <= 3; a++) { const v = ray(q.deg + a).score ** 3; sx += a * v; sw += v; } q.deg += sw ? sx / sw : 0; return q; };
    S.dbg = d => ray(d); return { best: fine(best), any: any === best ? null : fine(any) };
  }

  /* how the lead hand is turned about the forearm. Only the change since you set up means anything */
  function turn(p, left) {
    const [w, e, k, i] = left ? [16, 14, 18, 20] : [15, 13, 17, 19]; if (![w, k, i].every(n => see(p[n]))) return null;
    const ax = p[w].x - p[e].x, ay = p[w].y - p[e].y, l = Math.hypot(ax, ay) || 1, dx = p[i].x - p[k].x, dy = p[i].y - p[k].y, dz = (p[i].z || 0) - (p[k].z || 0); return Math.atan2(dz, (dx * ay - dy * ax) / l) / RAD;
  }

  /* where the club can be, as an angle back from the ball, when the hands have come th degrees round: the wrists hold it behind them on
     the way down and let it go past them after the ball */
  const likely = (th, top) => th > 0 ? Math.min(top, th + Math.min(90, th) * 1.15) : th * 1.55;
  /* p: landmarks in picture heights. state and th: what the swing detector is doing, and how far round the hands are */
  function push(pic, p, left, state, t, th = 0) {
    const sh = mid(p[11], p[12]), hip = mid(p[23], p[24]), T = Math.hypot(sh.x - hip.x, sh.y - hip.y), H = Swing.hands(p, S.grip, state === 'idle'); if (!H) { S.on = S.est = false; return S; }
    let hands = { x: H.x, y: H.y }; const side = left ? 1 : -1, dt = S.was ? clamp(t - S.was, .01, .2) : .03, dir = (a, b) => Math.atan2(b.x - a.x, b.y - a.y) / RAD, skip = [13, 14].filter(i => see(p[i]) && i + 2 !== H.bad).map(i => dir(hands, p[i])), low = H.low; S.T = T;
    const vx = S.h0 ? (hands.x - S.h0.x) / dt : 0, vy = S.h0 ? (hands.y - S.h0.y) / dt : 0, quick = Math.hypot(vx, vy) / T > 2.2; S.h0 = { x: hands.x, y: hands.y }; S.was = t;
    const still = state === 'idle' || state === 'address', fall = state === 'down' || state === 'through', arm = dir(sh, hands), stale = S.ang == null || t - (S.seen || 0) > .35;
    if (state === 'idle' && !low) { S.on = S.est = S.bare = false; S.sure = S.miss = 0; S.head = S.dist = S.ang = null; return S; }
    if (state === 'back') S.top = Math.max(S.top || 0, S.u || 0, th * 1.3); if (still) S.top = 0;
    const guess = fall ? { a: side * likely(th, S.top || 200), free: 50 } : stale ? { a: arm, free: still ? 35 : 95 } : { a: S.ang + S.spin * dt, free: 14 + Math.min(70, Math.abs(S.spin) * dt) };
    /* standing at the ball the club points down, whatever lines the room has. Going back it is always ahead of the hands, never left behind.
       So a shelf or a door frame can't be taken for a club */
    const may = still ? a => Math.abs(wrap(a - clamp(arm, -25, 25))) < 45 + th * 3 : state === 'back' && th > 15 ? a => Math.abs(wrap(side * a - th * 1.6)) < 60 + th * .7 : null;
    if (still && S.ang != null && !may(S.ang)) S.ang = null;
    // body tracking runs a little behind quick hands, so look where they are heading as well
    const out = p[11].x < p[12].x ? [11, 12, 24, 23] : [12, 11, 23, 24], body = out.map(i => p[i]), tries = S.bare && !still ? [] : quick ? [0, .035, .07] : [0]; let f = null;
    for (const k of tries) { const h = { x: hands.x + vx * k, y: hands.y + vy * k }, r = look(pic, h, T, skip, guess, body, dir(sh, h), may); if (r.best) r.best.h = h; if (r.any) r.any.h = h; if (!f || (r.best && r.best.r > (f.best ? f.best.r : 0))) f = r; }
    let q = f && f.best;
    // following the wrong line? A much clearer one somewhere else for a few pictures running takes over
    S.other = f && !fall && f.any && (!q || f.any.any > q.any * 1.35) ? (S.other || 0) + 1 : 0; if (S.other > 2) { q = f.any; q.r = q.any; S.ang = null; S.other = 0; } let ok = q && q.r > (fall ? 1.5 : 1.15);
    // a line that stays put while your hands go back is part of the room
    S.odd = ok && state === 'back' && th > 25 && side * wrap(q.deg) < th * .5 && side * wrap(q.deg) > -90 ? (S.odd || 0) + 1 : 0; if (S.odd > 1) { S.bare = true; S.trail = []; S.last = null; ok = false; S.sure = 0; }
    if (ok) {
      hands = q.h; const jump = S.ang == null ? 0 : wrap(q.deg - S.ang); S.spin = S.ang == null ? 0 : S.spin * .4 + jump / dt * .6; S.ang = wrap(q.deg);
      // degrees back from the ball, counted on past the half turn
      const u = side * S.ang; S.u = still ? u : u + 360 * Math.round(((fall ? likely(th, S.top || 200) : S.u || 0) - u) / 360); S.seen = t; S.sure = Math.min(1, S.sure + .25); if (still) S.len = S.len ? S.len + (Math.min(1.9, q.end / T) - S.len) * .2 : q.end / T;
    } else S.sure = Math.max(0, S.sure - (fall ? .06 : .12));
    if (still) { S.miss = ok ? 0 : S.miss + dt; S.bare = S.miss > .5; }
    S.on = S.sure >= .5 && !S.bare; S.est = false; if (!S.on || !ok) { S.head = null; S.dist = null; } else {
      // the club is drawn full length: from your hands down to the ground where you set up, and that long all the way round
      const a = S.ang * RAD, ground = Math.max(...[27, 28, 29, 30, 31, 32].map(i => p[i]).filter(see).map(v => v.y), hands.y + T * .8) + T * .1;
      if (still && low && Math.cos(a) > .5 && (!S.ball || (th < 1.5 && Math.abs(S.spin) < 25))) { const l = (ground - hands.y) / Math.cos(a), x = hands.x + Math.sin(a) * l, k = S.ball && Math.abs(S.ball.x - x) < T * .25 ? .15 : 1; S.reach = S.reach && k < 1 ? S.reach + (l - S.reach) * k : l; S.ball = k < 1 ? { x: S.ball.x + (x - S.ball.x) * k, y: S.ball.y + (ground - S.ball.y) * k } : { x, y: ground }; S.near = null; if (state === 'address') { S.trail = []; S.last = null; } }
      if (S.reach) {
        const put = (h, u, est) => { const b = side * u * RAD, q = { x: h.x + Math.sin(b) * S.reach, y: h.y + Math.cos(b) * S.reach, t, back: state === 'back' || state === 'address', est }; if (S.trail.length < 400) S.trail.push(q); return q; };
        if (still) S.head = { x: hands.x + Math.sin(a) * S.reach, y: hands.y + Math.cos(a) * S.reach, t };
        else {
          // between two pictures the head moves on a curve, so fill in the part nobody saw
          const L = S.last, turn = L ? S.u - L.u : 0, n = L && t - L.t < .3 ? Math.min(30, Math.floor(Math.abs(turn) / 8)) : 0; if (L && t - L.t >= .3) S.trail.push(null); const from = S.trail.length;
          for (let i = 1; i < n; i++) put({ x: L.h.x + (hands.x - L.h.x) * i / n, y: L.h.y + (hands.y - L.h.y) * i / n }, L.u + turn * i / n, Math.abs(turn) > 40); S.head = put(hands, S.u, false);
          // the closest the head came to the ball on the way down
          if (S.ball && fall) for (let i = Math.max(1, from); i < S.trail.length; i++) { const q = S.trail[i]; if (!q) continue; const dy = (q.y - S.ball.y) / T * BODY, d = Math.hypot(q.x - S.ball.x, q.y - S.ball.y) / T * BODY; if (!S.near || d < S.near.d) S.near = { d, low: dy, gap: Math.abs(turn) }; }
        }
        S.last = still ? { h: hands, u: S.u, t } : { h: hands, u: S.u, t };
      }
      if (S.ball && S.head) S.dist = Math.hypot(S.head.x - S.ball.x, S.head.y - S.ball.y) / T * BODY;
    }
    /* bare hands, or a club the camera can't see just now: draw one that carries on from your arms, so it still points where you point */
    if (still) S.a0 = clamp(side * arm, -25, 25); const gone = !still && !ok && t - (S.seen || 0) > .12;
    if ((S.bare && (low || !still)) || gone) {
      const u = still ? S.a0 + th * .6 : fall ? likely(th, S.top || 200) : th * 1.6 + (S.a0 || 0), a = side * u * RAD; if (still || !S.reach) S.reach = (Math.max(...[27, 28].map(i => p[i]).filter(see).map(v => v.y), hands.y + T * .8) + T * .1 - hands.y) / (still ? Math.cos(a) : 1);
      S.est = true; S.dist = null; S.last = null; S.head = { x: hands.x + Math.sin(a) * S.reach, y: hands.y + Math.cos(a) * S.reach, t }; if (S.bare) { S.u = u; S.ang = wrap(side * u); S.ball = S.near = null; }
      if (still) S.trail = []; else if (S.trail.length < 400) S.trail.push({ ...S.head, back: state === 'back', est: true });
    }
    const f2 = turn(p, left); if (f2 != null) { if (still && low && th < 1.5) { S.face0 = S.face0 == null ? f2 : S.face0 + wrap(f2 - S.face0) * .12; S.face = 0; } else if (S.face0 != null) { const v = clamp(wrap(f2 - S.face0), -60, 60); S.face = S.face == null ? v : S.face + (v - S.face) * .45; } }
    return S;
  }
  /* what the camera saw at the ball. Quick swings blur, so this only speaks up when it had a clear view */
  function result() { const n = S.near; if (!n || n.gap > 80) return null; return { d: n.d, low: n.low }; }
  return { push, clear, result, look, S, cv };
})();
