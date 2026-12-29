/* Camera swings: draws the club from your hands and body. Rooms are full of lines that look like a stick, so a stick counts only when it is seen moving with the hands (vendor/body_worker.js),
   and then the club turns to match it.
   At the ball the club runs from your hands down to the ball. In the swing it carries on from your arms, with the wrists hinging the way a golfer's do.
   It follows your hands in every picture and is never held back; it goes only when nobody is seen.
   Points are in picture heights: x runs 0 to the picture's shape, y runs 0 to 1. */
const ClubCam = (() => {
  const RAD = Math.PI / 180, wrap = a => { while (a > 180) a -= 360; while (a < -180) a += 360; return a; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }), see = p => (p.visibility ?? 1) > .3;
  const S = {}; let wrist = 1, wristT = 0;      // how much this player's wrists hinge, 1 is a golfer's usual, learned from a stick that is seen going back
  /* on: sure enough to draw. ang: where the club points, 0 is straight down. u: the same as an angle back from the ball. h0: the hands */
  function clear() { Object.assign(S, { on: false, ang: null, u: 0, th: 0, head: null, ball: null, trail: [], face: null, face0: null, h0: null, was: null, good: null, rest: 0, r0: 0, reach: 0, last: null, grip: {}, off: 0, saw: null, sawT: 0, sure: 0, seen: 0, fall: 0, fell: 0, coast: 0 }); }
  clear();

  /* how the lead hand is turned about the forearm. Only the change since you set up means anything */
  function turn(p, left) {
    const [w, e, k, i] = left ? [16, 14, 18, 20] : [15, 13, 17, 19]; if (![w, k, i].every(n => see(p[n]))) return null;
    const ax = p[w].x - p[e].x, ay = p[w].y - p[e].y, l = Math.hypot(ax, ay) || 1, dx = p[i].x - p[k].x, dy = p[i].y - p[k].y, dz = (p[i].z || 0) - (p[k].z || 0); return Math.atan2(dz, (dx * ay - dy * ax) / l) / RAD;
  }
  /* the club's angle back from the ball when the hands have come th degrees round. Going back the arms lead and the wrists hinge later;
     coming down the wrists hold the club behind the hands, then let it go past them after the ball */
  const hinge = th => { const s = clamp((th - 20) / 80, 0, 1); return 90 * s * s * (3 - 2 * s); };
  const back = th => clamp(th, -40, 140) + hinge(th), down = th => th > 0 ? th + Math.min(90, th) * 1.15 : Math.max(-220, th * 1.55);

  /* fast arms blur on the way down, and then the hands are often seen on the chest for a few pictures, as if the swing had stopped. A swing that has come down this far and this fast can't stop dead,
     so the drawn club carries on towards the ball at its own speed for a moment, until the hands are found again. Drawing only: the score never uses this */
  function carry(th, far, dt) {
    const v = (th - S.seen) / dt; if (S.fall < -700 && S.fell > 50 && (S.coast || S.th > 25) && v > S.fall * .35 && far < (S.r0 || .8) * .85 && S.coast < .16) { S.coast += dt; return Math.min(S.th, Math.max(0, S.th + S.fall * dt)); }
    if (S.coast && th > S.th) { S.fall = 0; const to = S.th + (th - S.th) * (1 - Math.exp(-dt * 10)); if (th - to < 4) S.coast = 0; return to; }
    S.coast = 0; S.fall += (v - S.fall) * .6; S.fell = v < 0 ? S.fell - v * dt : 0; return th;
  }
  /* the club always follows the hands: it is worked out again from the arms in every picture and is never held back or thrown away.
     p: landmarks in picture heights. state and th: what the swing detector is doing, and how far round it says the hands are */
  function push(p, left, state, t, th = 0, stick = null) {
    const sh = mid(p[11], p[12]), hip = mid(p[23], p[24]), T = Math.hypot(sh.x - hip.x, sh.y - hip.y), still = state === 'idle' || state === 'address', fall = state === 'down' || state === 'through', side = left ? 1 : -1;
    const dt = S.was == null ? .03 : clamp(t - S.was, .005, .2), H = Swing.hands(p, S.grip, state === 'idle' ? 1 : state === 'address' ? .5 : 0, t); if (!H) return miss(t); S.was = S.good = t;
    const c = { x: sh.x, y: sh.y + T * .12 }, k = S.h0 ? 1 - Math.exp(-dt * (still && Math.hypot(H.x - S.h0.x, H.y - S.h0.y) < T * .08 ? 10 : 60)) : 1, o = S.h0 || H, h = S.h0 = { x: o.x + (H.x - o.x) * k, y: o.y + (H.y - o.y) * k }, far = Math.hypot(h.x - c.x, h.y - c.y) / T;
    // how far round the arms are, from the arms alone. Hands right on the chest point nowhere, so there the last direction counts for more
    if (state === 'idle') { const raw = Math.atan2(h.x - c.x, h.y - c.y) / RAD * side; let a = raw + 360 * Math.round((S.th - raw) / 360); if (a > 260) a -= 360; if (a < -260) a += 360; S.th += (a - S.th) * clamp((far - .12) / .25, 0, 1); } else S.th = state === 'down' ? carry(th, far, dt) : th; if (state !== 'down') S.fall = S.coast = S.fell = 0; S.seen = th; const arm = S.th, at = clamp((Math.abs(arm) - 8) / 32, 0, 1);
    if (still && H.low && at < .2) {
      // the ball lies on the ground below your hands, a little to the side your arms lean
      const ground = Math.max(...[27, 28, 29, 30, 31, 32].map(i => p[i]).filter(see).map(v => v.y), h.y + T * .8) + T * .1, l = ground - h.y, x = h.x + Math.tan(clamp(Math.atan2(h.x - sh.x, h.y - sh.y), -.17, .17)) * l;
      const q = S.ball ? 1 - Math.exp(-dt * 2) : 1, b = S.ball || { x, y: ground }; S.ball = { x: clamp(b.x + (x - b.x) * q, h.x - l * .36, h.x + l * .36), y: b.y + (ground - b.y) * q }; S.reach = Math.hypot(S.ball.x - h.x, S.ball.y - h.y); S.rest = Math.atan2(S.ball.x - h.x, S.ball.y - h.y) / RAD; S.trail = []; S.r0 = S.r0 ? S.r0 + (far - S.r0) * q : far;
    }
    if (!S.reach) S.reach = T * 1.5;
    // hands pulled in close to the body aren't a backswing, even when they move across: the wrists stay long until the arms swing out on the arc
    const out = clamp((far / (S.r0 || .8) - .55) / .25, 0, 1), w = out + (1 - out) * clamp((arm - 60) / 30, 0, 1), bend = t - wristT < 20 ? wrist : 1, full = arm > 0 ? arm + (fall ? down(arm) - arm : hinge(arm)) * w * bend : arm + (down(arm) - arm) * bend;
    const rest = S.ball && H.low ? side * S.rest : arm, aim = rest + (full - rest) * at;
    // a stick: two sightings in a row that agree turn the club to it. When it is lost, in a blur or over the ball, the club eases back to your arms
    if (stick) { const d = wrap(side * stick.deg - aim); if (Math.abs(d) < 95) { S.sure = S.saw != null && t - S.sawT < .3 && Math.abs(d - S.saw) < 35 ? S.sure + 1 : 1; S.saw = d; S.sawT = t; } }
    const held = S.sure > 1 && t - S.sawT < .35 && at > .2, off = held ? S.saw : 0; S.off += (off - S.off) * (1 - Math.exp(-dt * (held ? 25 : 6))); if (t - S.sawT > .35) S.sure = 0;
    if (held && stick && state === 'back' && arm > 45) { const now = clamp((aim + S.saw - arm) / (hinge(arm) * w || 90), 0, 1.3); wrist = t - wristT < 20 ? wrist + (now - wrist) * .3 : now; wristT = t; }
    const to = aim + S.off, from = S.u, most = (still ? 900 : state === 'back' ? 1500 : 3000) * dt; S.u = S.ang == null ? to : S.u + clamp((to - S.u) * (1 - Math.exp(-dt * (still && at < .2 ? 12 : fall ? 70 : 35))), -most, most); S.ang = wrap(side * S.u);
    const tip = (c, u) => ({ x: c.x + Math.sin(side * u * RAD) * S.reach, y: c.y + Math.cos(side * u * RAD) * S.reach, t, back: !fall }); S.head = tip(h, S.u);
    if (!still) {
      // between two pictures the head moves on a curve, so fill in the part nobody saw
      const L = S.last, n = L ? Math.min(30, Math.floor(Math.abs(S.u - from) / 8)) : 0; for (let i = 1; i < n; i++) S.trail.push({ ...tip({ x: L.x + (h.x - L.x) * i / n, y: L.y + (h.y - L.y) * i / n }, from + (S.u - from) * i / n), est: Math.abs(S.u - from) > 40 }); S.trail.push(S.head); if (S.trail.length > 400) S.trail.splice(0, 100);
    }
    S.last = { ...h }; S.on = true;
    const f = turn(p, left); if (f != null) { if (still && H.low && Math.abs(arm) < 15) { S.face0 = S.face0 == null ? f : S.face0 + wrap(f - S.face0) * .12; S.face = 0; } else if (S.face0 != null) { const v = clamp(wrap(f - S.face0), -60, 60); S.face = S.face == null ? v : S.face + (v - S.face) * .45; } }
    return S;
  }
  /* you weren't found in this picture: the club waits where it is for a moment, then goes until you are back */
  function miss(t) { if (S.good != null && t - S.good < .4) return S; if (S.on) clear(); return S; }
  return { push, miss, clear, S };
})();
