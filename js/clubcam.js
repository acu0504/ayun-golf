/* Camera swings: draws the club from your hands and body. A stick seen clearly in the picture may only turn it a little (LEAN), because
   rooms are full of lines that look like a stick. At the ball the club runs from your hands down to the ball. In the swing it carries on from your arms, with
   the wrists hinging the way a golfer's do. It turns no faster than a real club can, and hides while your hands can't be followed.
   Points are in picture heights: x runs 0 to the picture's shape, y runs 0 to 1. */
const ClubCam = (() => {
  const N = 224, LEAN = 20, cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true }); cv.width = cv.height = N; const L = new Float32Array(N * N), RIDGE = [0, 1, 2, 3].map(() => new Float32Array(N * N));
  const RAD = Math.PI / 180, wrap = a => { while (a > 180) a -= 360; while (a < -180) a += 360; return a; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }), see = p => (p.visibility ?? 1) > .3;
  const S = {};
  /* on: sure enough to draw. ang: where the club points, 0 is straight down. u: the same as an angle back from the ball. h0: the hands */
  function clear() { Object.assign(S, { on: false, sure: 0, ang: null, u: 0, head: null, ball: null, trail: [], face: null, face0: null, h0: null, was: null, rest: 0, r0: 0, top: 0, reach: 0, last: null, grip: {}, off: 0, saw: null, sawT: 0, good: 0 }); }
  clear();

  /* a stick is a thin line that starts at the hands and points about where the arms say (aim). This gives how many degrees it is off that: brighter or darker than what is on both sides of it, all the way out */
  function look(pic, hands, T, skip, aim, body) {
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
    let best = null; for (let a = aim - LEAN; a <= aim + LEAN; a += 2) { if (skip.some(s => Math.abs(wrap(a - s)) < 15)) continue; const q = ray(a); if (!best || q.score > best.score) best = q; }
    if (!best || best.len < .45 || best.score < 1.6) return null; let sx = 0, sw = 0; for (let a = -3; a <= 3; a++) { const v = ray(best.deg + a).score ** 3; sx += a * v; sw += v; } return wrap(best.deg + (sw ? sx / sw : 0) - aim);
  }

  /* how the lead hand is turned about the forearm. Only the change since you set up means anything */
  function turn(p, left) {
    const [w, e, k, i] = left ? [16, 14, 18, 20] : [15, 13, 17, 19]; if (![w, k, i].every(n => see(p[n]))) return null;
    const ax = p[w].x - p[e].x, ay = p[w].y - p[e].y, l = Math.hypot(ax, ay) || 1, dx = p[i].x - p[k].x, dy = p[i].y - p[k].y, dz = (p[i].z || 0) - (p[k].z || 0); return Math.atan2(dz, (dx * ay - dy * ax) / l) / RAD;
  }
  /* the club's angle back from the ball when the hands have come th degrees round. Going back the arms lead and the wrists hinge later;
     coming down the wrists hold the club behind the hands, then let it go past them after the ball */
  const hinge = th => { const s = clamp((th - 20) / 80, 0, 1); return 90 * s * s * (3 - 2 * s); };
  const back = th => clamp(th, -40, 140) + hinge(th), down = (th, top) => th > 0 ? Math.min(top, th + Math.min(90, th) * 1.15) : Math.max(-220, th * 1.55);

  /* p: landmarks in picture heights. state and th: what the swing detector is doing, and how far round the hands are */
  function push(pic, p, left, state, t, th = 0) {
    const sh = mid(p[11], p[12]), hip = mid(p[23], p[24]), T = Math.hypot(sh.x - hip.x, sh.y - hip.y), still = state === 'idle' || state === 'address', fall = state === 'down' || state === 'through', side = left ? 1 : -1;
    const dt = S.was == null ? .03 : clamp(t - S.was, .005, .2), H = Swing.hands(p, S.grip, state === 'idle'); S.was = t;
    // hands lost for a moment: the club waits where it is, then goes
    if (!H || (state === 'idle' && !H.low)) { if (S.on && t - S.good < .4) return S; S.on = false; S.sure = 0; S.head = S.ang = S.h0 = S.last = S.ball = null; return S; }
    // can these hands be right? Not on top of the chest, and not further from the last picture than hands can go
    const far = Math.hypot(H.x - sh.x, H.y - sh.y - T * .12) / T, pace = S.h0 ? Math.hypot(H.x - S.h0.x, H.y - S.h0.y) / T / Math.max(dt, t - S.good) : 0, bad = far < .4 || (state === 'through' && th > 20) || pace > (still ? 5 : state === 'back' ? 10 : 26); if (!bad) S.good = t;
    S.sure = clamp(S.sure + (bad ? -1.6 : 5) * dt, 0, 1);
    if (!bad || !S.h0) { const k = S.h0 ? 1 - Math.exp(-dt * (still ? 9 : 60)) : 1, o = S.h0 || H; S.h0 = { x: o.x + (H.x - o.x) * k, y: o.y + (H.y - o.y) * k }; }
    const h = S.h0;
    if (still && Math.abs(th) < 3) {
      // the ball lies on the ground below your hands, a little to the side your arms lean
      const ground = Math.max(...[27, 28, 29, 30, 31, 32].map(i => p[i]).filter(see).map(v => v.y), h.y + T * .8) + T * .1, l = ground - h.y, x = h.x + Math.tan(clamp(Math.atan2(h.x - sh.x, h.y - sh.y), -.17, .17)) * l;
      const k = S.ball ? 1 - Math.exp(-dt * 2) : 1, b = S.ball || { x, y: ground }; S.ball = { x: clamp(b.x + (x - b.x) * k, h.x - l * .36, h.x + l * .36), y: b.y + (ground - b.y) * k }; S.reach = Math.hypot(S.ball.x - h.x, S.ball.y - h.y); S.rest = Math.atan2(S.ball.x - h.x, S.ball.y - h.y) / RAD; S.top = 0; S.trail = []; if (!bad) S.r0 = S.r0 ? S.r0 + (far - S.r0) * k : far;
    }
    if (!S.reach) S.reach = T * 1.5;
    /* a stick that keeps the same angle to your arms for a quarter of a second is yours. Lines in the room don't turn with you */
    if (!bad && S.ang != null && !fall && T > .08) {
      const aim = S.ang - S.off, body = (p[11].x < p[12].x ? [11, 12, 24, 23] : [12, 11, 23, 24]).map(i => p[i]), d = look(pic, h, T, [13, 14].filter(i => see(p[i]) && i + 2 !== S.grip.bad).map(i => Math.atan2(p[i].x - h.x, p[i].y - h.y) / RAD), aim, body);
      if (d == null || S.saw == null || Math.abs(d - S.saw) > 7) S.sawT = t; if (d != null) S.saw = S.saw == null || Math.abs(d - S.saw) > 7 ? d : S.saw + (d - S.saw) * .3; else S.saw = null;
      S.off += clamp((d != null && t - S.sawT > .25 ? clamp(S.saw, -LEAN, LEAN) : 0) - S.off, -60 * dt, 60 * dt);
    } else if (fall) S.off -= clamp(S.off, -60 * dt, 60 * dt);
    if (!bad) {
      // hands pulled in close to the body aren't a backswing, even when they move across: the club stays down until the arms swing out on the arc
      const out = clamp((far / (S.r0 || far) - .6) / .25, 0, 1), w = out + (1 - out) * clamp((th - 70) / 25, 0, 1), up = back(th * w); if (state === 'back') S.top = Math.max(S.top, S.u);
      const lean = side * S.rest * (1 - clamp(Math.abs(th) / 40, 0, 1)), to = side * S.off + lean + (still && Math.abs(th) < 3 ? 0 : fall ? down(th * w, S.top || 200) : up), most = (still ? 200 : state === 'back' || to > S.u ? 1000 : 2000) * dt, from = S.u;
      S.u = S.ang == null ? to : S.u + clamp((to - S.u) * (1 - Math.exp(-dt * (still ? 12 : state === 'back' ? 25 : 70))), -most, most); S.ang = wrap(side * S.u);
      const tip = (c, u) => ({ x: c.x + Math.sin(side * u * RAD) * S.reach, y: c.y + Math.cos(side * u * RAD) * S.reach, t, back: !fall }); S.head = tip(h, S.u);
      if (!still) {
        // between two pictures the head moves on a curve, so fill in the part nobody saw
        const L = S.last, n = L ? Math.min(30, Math.floor(Math.abs(S.u - from) / 8)) : 0; for (let i = 1; i < n; i++) S.trail.push({ ...tip({ x: L.x + (h.x - L.x) * i / n, y: L.y + (h.y - L.y) * i / n }, from + (S.u - from) * i / n), est: Math.abs(S.u - from) > 40 }); S.trail.push(S.head); if (S.trail.length > 400) S.trail.splice(0, 100);
      }
      S.last = { ...h };
    }
    S.on = S.ang != null && (S.on ? S.sure > .4 : S.sure > .75);
    const f = turn(p, left); if (f != null) { if (still && H.low && th < 1.5) { S.face0 = S.face0 == null ? f : S.face0 + wrap(f - S.face0) * .12; S.face = 0; } else if (S.face0 != null) { const v = clamp(wrap(f - S.face0), -60, 60); S.face = S.face == null ? v : S.face + (v - S.face) * .45; } }
    return S;
  }
  return { push, clear, S };
})();
