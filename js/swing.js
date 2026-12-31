/* Swing analysis. Pure logic, no DOM: every input (phone, camera, finger) feeds the same samples.
   A sample is {t, th, dev, sp, face?}:
     t    seconds
     th   degrees round the arc from address. 0 = ball, positive = backswing, negative = through-swing
     dev  how far off the ideal arc. + is outside/above it, - is inside/under it
          (phone: degrees off the address plane; camera and finger: radius error scaled to match)
     sp   angular speed, degrees per second */
const Swing = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const PROFILE = {
    motion: { full: 220, half: 110, ref: 1100, minBack: 32, free: 6, bad: 27 },
    camera: { full: 150, half: 80, ref: 750, minBack: 30, free: 7, bad: 28 },
    touch:  { full: 210, half: 100, ref: 1300, minBack: 30, free: 3, bad: 20 }
  };

Object.assign(PROFILE.motion, { free: 8, bad: 34 });      // a phone or controller is short and light, with no club head to steady it, so it wanders more in the same good swing
  PROFILE.pad = PROFILE.motion; PROFILE.stick = { full: 210, half: 105, ref: 1000, minBack: 30, free: 3, bad: 20 };
  let tight = 1; const strict = k => { tight = k; };        // how strict the scoring is: below 1 forgives less
  const gyro = s => s === 'motion' || s === 'pad' || s === 'remote';

  class Detector {
    constructor(source, on) { this.src = source; this.p = PROFILE[source]; this.on = on; this.putt = false; this.left = false; this.reset(); }
    reset() { this.state = 'idle'; this.s = []; }
    address(t = 0) {                     // the player is holding still over the ball
      const fresh = this.state !== 'address';
      this.state = 'address'; this.s = []; this.start = t;
      if (fresh) this.on.ready && this.on.ready();
    }
    cancel(why) { this.reset(); this.on.cancel && this.on.cancel(why); }
    /* a gap in the readings, or a club that left the arc altogether, means there is nothing honest to score */
    lost() { const q = this.s.filter(x => x.t >= this.start); let far = 0; for (let i = 1; i < q.length; i++) { if (q[i].t - q[i - 1].t > .12 && q[i].t > this.top.t) return true; if (Math.abs(q[i].dev) > 72) far++; } return far > q.length * .12; }
    /* with only a phone in the hands and no ball to hit, many people stop the swing just before the ball. It was still a swing: a fast one that came nearly all the way
       down and then stopped. It is read where it began to brake, because after that the speed and the wrists belong to the stop and not to the shot */
    halted(x) {
      if (this.top.th < 45 || x.th > clamp(this.top.th * .3, 20, 45)) return false; const q = this.s.filter(y => y.t >= this.top.t); let k = 0; q.forEach((y, i) => { if (y.sp > q[k].sp) k = i; });
      const pk = q[k].sp; if (pk < 200 || x.sp > pk * .15 || x.t - q[k].t < .03) return false; let i = k; while (i < q.length - 1 && q[i + 1].sp > pk * .6) i++;
      if (this.lost()) { this.cancel('unread'); return true; }
      const h = q[i]; this.hit = { t: h.t, th: h.th, dev: h.dev, sp: h.sp, face: h.face, pl: h.pl }; this.state = 'through'; const r = analyse(this); r.halted = true; this.on.impact && this.on.impact(r); return true;
    }
    /* arms take a third of a second or more to go back. Hands that were at the ball and then suddenly at the top were misread, so no swing was made */
    leapt() { const q = this.s, m = q.findIndex(y => y.t >= this.top.t); let hi = m, lo; while (hi > 0 && q[hi - 1].th > this.top.th * .85) hi--; lo = hi; while (lo > 0 && q[lo].th > this.top.th * .25) lo--; return m < 0 || q[hi].t - q[lo].t < .14; }
    feed(x) {
      if (this.state === 'idle') return;
      const own = this.putt && gyro(this.src), wee = this.chip && !this.putt && gyro(this.src), go = own ? 3 : this.putt ? 3 : wee ? 6 : 10, drop = own ? Math.max(1, (this.max ? this.max.th : 0) * .2) : this.putt ? 1.5 : wee ? clamp(this.max ? this.max.th * .3 : 0, 3, 7) : 7, min = own ? 4 : this.putt ? 6 : wee ? 12 : this.p.minBack;      // a short chip is a small swing, so a small one counts there
      const prev = this.s[this.s.length - 1];
      this.s.push(x);
      if (this.state === 'address') {
        if (x.th < (this.putt ? 1.2 : 3)) { this.s = this.s.slice(-3); this.start = x.t; }
        if (x.th < -25) return this.cancel('direction');
        if (x.th > go) { this.state = 'back'; this.max = x; this.on.back && this.on.back(); }
      } else if (this.state === 'back') {
        if (x.th > this.max.th) this.max = x;
        if (x.t - this.start > 7) return this.cancel('slow');
        if ((gyro(this.src) || this.src === 'camera') && !own && this.max.th < min && x.th < this.max.th - 1) {      // a waggle over the ball, not a swing: follow it back and keep waiting
          this.max = x; this.start = x.t; this.peak = Math.max(this.peak || 0, this.s.reduce((a, y) => Math.max(a, y.th), 0)); if (x.th < 3) { const far = this.peak; this.peak = 0; this.state = 'address'; this.s = []; this.stir = true; if (far > (wee ? 7 : this.part ? 10 : 1e9) && this.on.small) this.on.small(); } return;
        }
        if (x.th < this.max.th - drop) {
          if (this.max.th < min || (own && x.t - this.start < .3)) { if (!own) return this.cancel('short'); this.state = 'address'; this.s = []; this.start = x.t; this.stir = true; return; }      // trembling hands over a putt, not a stroke
          this.state = 'down'; this.top = this.max; this.on.top && this.on.top();
        }
      } else if (this.state === 'down') {
        if (x.th > this.max.th + 2) { this.max = x; this.state = 'back'; return; }
        if (this.src === 'motion' && !this.putt && x.th > 0 && this.halted(x)) return;
        if (x.t - this.top.t > (this.putt ? 2.5 : 1.8)) return this.cancel('slow');
        if (x.th <= 0) {
          if (own) { const q = this.s.filter(y => y.t > x.t - .08), v = q.reduce((a, y) => a + Math.abs(y.pl || 0), 0) / q.length; if (v < 14 || v < this.top.th * 1.7) { this.state = 'address'; this.s = []; this.start = x.t; this.stir = true; return; } }      // drifted back to the ball: no stroke was made
          if (wee && this.top.th < 30) { const q = this.s.filter(y => y.t > x.t - .08), v = q.reduce((a, y) => a + Math.abs(y.pl || 0), 0) / q.length; if (v < Math.max(35, this.top.th * 2.2)) { this.state = 'address'; this.s = []; this.start = x.t; this.stir = true; this.on.small && this.on.small(); return; } }      // a slow waggle, not a chip
          const k = prev && prev.th > x.th ? prev.th / (prev.th - x.th) : 1;
          const mix = n => prev && prev[n] != null && x[n] != null ? prev[n] + (x[n] - prev[n]) * k : x[n];
          if (gyro(this.src) && this.lost()) return this.cancel('unread');
          if (this.src === 'camera' && !this.putt && this.leapt()) { this.state = 'address'; this.s = []; this.start = x.t; return; }
          this.hit = { t: mix('t'), th: 0, dev: mix('dev'), sp: Math.max(prev ? prev.sp : 0, x.sp), face: mix('face'), pl: mix('pl') };
          this.state = 'through';
          this.on.impact && this.on.impact(analyse(this));
        }
      } else if (this.state === 'through') {
        if (x.t - this.hit.t > .45 || x.th < -170) {
          const s = this.s; this.state = 'idle'; this.s = [];
          this.on.finish && this.on.finish(s);
        }
      }
    }
  }

  const at = (arr, th) => {           // deviation at a given point of the arc
    for (let i = 1; i < arr.length; i++) {
      const a = arr[i - 1], b = arr[i];
      if ((a.th - th) * (b.th - th) <= 0 && a.th !== b.th) return a.dev + (b.dev - a.dev) * (th - a.th) / (b.th - a.th);
    }
    return null;
  };
  /* the swing so far as one clean curve, [th, dev] pairs: every reading counts, evened out over a few hundredths of a second */
  function curve(s, want = 150) {
    const out = [], n = s.length; if (!n) return out; const step = Math.max(.004, (s[n - 1].t - s[0].t) / want), W = .02; let a = 0, next = s[0].t;
    for (let i = 0; i < n; i++) { const t = s[i].t; if (t < next && i < n - 1) continue; next = t + step; while (s[a].t < t - W) a++; let k = 0, dv = 0, th = 0; const near = Math.min(W, s[n - 1].t - t + .001, t - s[0].t + .001); for (let j = a; j < n && s[j].t <= t + near; j++) if (s[j].t >= t - near) { const w = 1 - Math.abs(s[j].t - t) / (near + .002); k += w; dv += w * s[j].dev; th += w * s[j].th; } out.push([th / k, dv / k]); }
    return out;
  }
  /* when the backswing and the downswing really began. Waiting over the ball is not part of the backswing, and a stop at the top belongs to it,
     so go by when the club was moving, not by when it was furthest back */
  function turns(s, top, hit) {
    const sum = [0]; for (let i = 1; i < s.length; i++) sum.push(sum[i - 1] + (s[i].pl || 0) * (s[i].t - s[i - 1].t));
    const pace = (i, W = .03) => { let a = i, b = i; while (a > 0 && s[i].t - s[a - 1].t <= W) a--; while (b < s.length - 1 && s[b + 1].t - s[i].t <= W) b++; if (a === b) a = Math.max(0, a - 1); return b > a ? Math.abs(sum[b] - sum[a]) / (s[b].t - s[a].t) : 0; };
    let from = s[0].t, down = top.t; const m = s.findIndex(x => x.t >= top.t), cut = (i, j, v) => { const a = pace(i), b = pace(j); return s[i].t + (s[j].t - s[i].t) * clamp((v - a) / (b - a || 1), 0, 1); };
    let i = m; while (i > 0 && s[i].th > top.th * .5) i--; for (; i > 0; i--) if (pace(i) < 30) { from = cut(i, i + 1, 30); break; }
    let j = s.length - 1; while (j > m && (s[j].t >= hit.t || s[j].th < top.th * .5)) j--; for (; j > m; j--) if (pace(j) < 90) { down = cut(j, Math.min(j + 1, s.length - 1), 90); break; }
    return { from: Math.min(from, down - .05), down };
  }
  /* how fast the club drifts off the arc for each degree it turns, near the ball */
  function slope(list, a, b) { let n = 0, x = 0, y = 0, xx = 0, xy = 0; for (const p of list) if (p.th >= a && p.th <= b) { n++; x += p.th; y += p.dev; xx += p.th * p.th; xy += p.th * p.dev; } const v = n * xx - x * x; return n > 1 && v > n * n * 9 ? (n * xy - x * y) / v : null; }
  const fall = (v, free, bad) => 100 * clamp(1 - (Math.abs(v) - free) / (bad - free), 0, 1);

  function analyse(d) {
    const { s, top, hit, p, putt, src } = d;
    const back = s.filter(x => x.t >= d.start && x.t <= top.t), down = s.filter(x => x.t >= top.t && x.t <= hit.t).concat(hit);
    if (src === 'camera') { const sp = down.map((x, i) => { const a = down[Math.max(0, i - 1)], b = down[Math.min(down.length - 1, i + 1)]; return b.t > a.t ? Math.abs(b.th - a.th) / (b.t - a.t) : x.sp; }); down.forEach((x, i) => { x.sp = sp[i]; }); }      // a camera sees a fast swing in five to ten pictures, so the speed at one of them alone says little
    const real = gyro(src) && !putt, beat = real ? turns(s, top, hit) : { from: d.start, down: top.t }, bt = Math.max(.05, beat.down - beat.from), dt = Math.max(.04, hit.t - beat.down);
    const ratio = bt / dt, want = putt ? 2 : real ? 3.3 : 3, ease = real ? .25 : .1;
    // plane: how far the downswing strays from the ideal arc. The half nearest the ball counts double.
    let sum = 0, w = 0, worst = { dev: 0, th: 0 };
    for (const x of down) { const k = x.th < 100 ? 2 : 1; sum += k * x.dev * x.dev; w += k; if (Math.abs(x.dev) > Math.abs(worst.dev)) worst = x; }
    const rms = Math.sqrt(sum / w);
    // match: does the club come down on the path it went up?
    let m = 0, n = 0;
    for (let th = 20; th <= Math.min(140, top.th - 10); th += 10) { const a = at(back, th), b = at(down, th); if (a != null && b != null) { m += b - a; n++; } }
    const over = n ? m / n : 0;
    // speed should peak close to the ball, not at the top
    let pk = down[0], top_ = 0; const even = (x, n = 'sp') => { let q = 0, c = 0; for (const y of down) if (Math.abs(y.t - x.t) < .011 && y[n] != null) { q += Math.abs(y[n]); c++; } return c ? q / c : Math.abs(x[n] || 0); };
    for (const x of down) { const v = src === 'pad' ? even(x) : x.sp; if (v > top_) { top_ = v; pk = x; } }      // a controller sends 250 readings a second and buzzes in the hand: one shaky reading is not the fastest point
    const release = top.th > 0 ? pk.th / top.th : 0;
    /* speed through the ball: evened out over about 20 ms and taken from the last 60 ms, so one shaky or late reading can't decide the shot */
    const last = down.filter(x => x.t > hit.t - .06), near = gyro(src) ? Math.max(...last.map(x => even(x))) : src === 'camera' && !putt ? (a => Math.min(1500, a.th / Math.max(.04, hit.t - a.t) * 1.15))(down.filter(x => x.t <= hit.t - .1).pop() || down[0]) : down.slice(-4).reduce((a, x) => Math.max(a, x.sp), 0);
    /* a putt goes as far as the putter was moving: the average over the last stretch of the stroke */
    const roll = putt && gyro(src) ? (q => q.reduce((a, x) => a + Math.abs(x.pl || 0), 0) / q.length)(down.filter(x => x.t > hit.t - Math.min(.09, dt * .35))) : null;
    const parts = {
      plane: fall(rms, p.free * tight, p.bad * tight),
      match: fall(over, p.free * .8 * tight, p.bad * .9 * tight),
      tempo: 100 * clamp(1 - (Math.abs(Math.log(ratio / want)) - ease * tight) / (.85 * tight), 0, 1),
      release: 100 * clamp(1 - (release - .3) / (.5 * tight), 0, 1)
    };
    let score = Math.round(parts.plane * .42 + parts.match * .2 + parts.tempo * .26 + parts.release * .12);
    /* the score can never be better than the arc that is drawn, going back as well as coming down */
    let sway = null; if (gyro(src)) { let q = 0, far = 0; for (const x of curve(back, 60).concat(curve(down, 60))) { q += x[1] * x[1]; far = Math.max(far, Math.abs(x[1])); } q = Math.sqrt(q / 120); sway = [q, far]; score = Math.min(score, Math.round(30 + 70 * Math.min(fall(q, p.free * 1.3 * tight, p.bad * 1.1 * tight), fall(far, p.free * 2.6 * tight, p.bad * 2.2 * tight)) / 100)); }
    // path: is the club still moving outward (+) or cutting inward (-) through the last 40 degrees?
    const hand = d.left ? -1 : 1, d40 = at(down, Math.min(40, top.th * .5));
    let path = d40 == null ? 0 : Math.atan((hit.dev - d40) / Math.min(40, top.th * .5)) * 57.3 * .6 * hand;
    /* with a motion sensor, the way back from the ball shows where straight is: the path is how far the club comes down across it */
    if (real) { const close = down.filter(x => x.th < 50).length < 6, far = Math.min(close ? 75 : 50, top.th * .5), a = slope(down, 4, far), b = slope(back.filter(x => x.t >= beat.from), 4, far); if (a != null && b != null) path = Math.atan(b - a) * 57.3 * hand; }
    let face = hit.face; const measured = face != null; let low = hit.dev;
    /* a hole in the readings during the downswing hides part of the turn, so the face and path after it are partly a guess: don't punish the player for a guess */
    if (real) { let hole = 0; for (let i = 1; i < down.length - 1; i++) { const g = (down[i].t - down[i - 1].t) * (down[i].sp + down[i - 1].sp) / 2; if (down[i].t - down[i - 1].t > .03) hole += g; } const sure = clamp(1.2 - hole / 60, .1, 1); face *= sure; path *= sure; low *= sure; }
    if (!measured) { path = clamp(path, -10, 10); face = clamp(hand * (-hit.dev * .5 + (ratio < 2 && !putt ? 3 : 0)), -10, 10); }
    const up = curve(back, 40), r = {
      src, putt, score, parts, ratio, bt, dt, topTh: top.th, rms, over, sway, worst: { th: worst.th, dev: worst.dev }, release,
      rate: hit.pl == null ? null : Math.max(...last.map(x => even(x, putt ? 'pl' : 'sp'))), stroke: roll, clip: last.some(x => x.clip), speed: near, power: near / p.ref, path: clamp(path, -30, 30), face: clamp(face, -90, 90), low: clamp(low, -45, 45), slow: clamp(near / (top_ || 1), 0, 1), measured,
      trace: up.concat(curve(down, 40)).map(x => x.map(v => Math.round(v * 10) / 10)), split: up.length
    };
    r.tip = tip(r); if (!putt && score >= 86 && !/^Cantik/.test(r.tip[0])) r.tip = ['Good swing', 'One thing to polish: ' + r.tip[0].toLowerCase() + '. ' + r.tip[1]];
    return r;
  }
  /* which animal of js/n-wild.js a swing has earned: halfway between its score and one hard ruler that is the same on every level, but every swing of 60 or more earns at least 60. The score itself is not touched */
  function pure(r) {
    const p = PROFILE[r.src] || PROFILE.motion, real = gyro(r.src), k = real ? .18 : .8, want = real ? 3.3 : 3, ease = real ? .25 : .1, f = r.release;
    let n = fall(r.rms, p.free * k, p.bad * k) * .42 + fall(r.over, p.free * .8 * k, p.bad * .9 * k) * .2 + 26 * clamp(1 - (Math.abs(Math.log(r.ratio / want)) - ease * k) / (.85 * k), 0, 1) + 12 * clamp(1 - (f - .3) / (.5 * k), 0, 1);
    if (r.sway) n = Math.min(n, 30 + .7 * Math.min(fall(r.sway[0], p.free * 1.3 * k, p.bad * 1.1 * k), fall(r.sway[1], p.free * 2.6 * k, p.bad * 2.2 * k)));
    if (r.turn != null) { const z = slack(r), zl = z * (r.room || 1); n *= .35 + .4 * clamp(1 - (Math.abs(r.turn) - 4 * k * z) / (32 * k * z), 0, 1) + .25 * clamp(1 - (Math.abs(r.z) - 4 * k * zl) / (16 * k * zl), 0, 1); }
    return r.score >= 60 ? clamp(Math.round((r.score + Math.min(n || 0, r.score)) / 2), 60, 99) : 0;
  }
  /* A sensor can't see the ground, so how the club met the ball is worked out from its height and from when it was fastest. Everybody has their own habit there:
     hands that come back higher, a swing that slows before the ball. What counts as a miss is a swing unlike the player's own last few, never the habit itself. */
  const met = r => r.low - Math.max(0, r.release - .3) * 35 - Math.max(0, .75 - r.slow) * 40 + Math.max(0, 1.8 - r.ratio) * 8;
  const middle = a => { const q = [...a].sort((x, y) => x - y), n = q.length; return n % 2 ? q[n >> 1] : (q[n / 2 - 1] + q[n / 2]) / 2; }, slack = r => gyro(r.src) ? 1.5 : 1;
  const kind = r => r.src + (r.topTh < 100 ? ' small' : '');
  /* two practice swings teach where this player's face and strike sit */
  function learn(cal, got, src) { const lim = src === 'motion' ? 60 : 20; cal.base[src] = { face: clamp(got.reduce((a, r) => a + r.face, 0) / got.length, -lim, lim), low: clamp(got.reduce((a, r) => a + r.low, 0) / got.length, -8, 8) }; if (src === 'motion') cal.square = got.map(r => r.face); cal.habit = cal.habit || {}; for (const k of Object.keys(cal.habit)) if (k.startsWith(src)) delete cal.habit[k]; for (const r of got) (cal.habit[kind(r)] = cal.habit[kind(r)] || []).push(Math.round(met(r) * 10) / 10); }
  /* two practice swings are few to go by, and one odd one of them would bend every shot after it. So the first three real swings on a phone still count towards where square is:
     the middle one of the five decides. After that it stays put, and a slice is a slice */
  function settle(cal, r) { const l = cal.square; if (!l || r.src !== 'motion' || r.putt || r.topTh < 100 || !cal.base || !cal.base.motion) return; cal.base.motion.face = clamp(middle(l.concat(r.face)), -60, 60); l.push(r.face); if (l.length > 4) delete cal.square; }
  /* what to measure this swing against. The swing then joins the player's last five */
  function habit(cal, r) { cal.habit = cal.habit || {}; const l = cal.habit[kind(r)] = (cal.habit[kind(r)] || []).filter(Number.isFinite), now = Math.round(met(r) * 10) / 10, b = { face: 0, low: 0, ...(cal.base || {})[r.src], strike: l.length ? middle(l) : now };
    /* one hand on a controller is less steady than two on a club: a player whose swings naturally differ more gets more room, up to three times as much */
    if (r.src === 'pad' && l.length > 1) { const m = middle(l), usual = l.reduce((a, x) => a + Math.abs(x - m), 0) / l.length; b.room = clamp(usual / 5, 1, 3); }
    if (Number.isFinite(now)) l.push(now); if (l.length > 5) l.shift(); return b; }
  /* Motion swings only: what twisting the handle and missing the low point do to the ball.
     base = where this player's square, clean practice swings end up, so a natural habit is not read as a miss.
     turn: degrees the face is twisted from square, + = to the right. z: how high (+) or low (-) the club came into the ball, in degrees of swing. */
  function grade(r, base, left) {
    if (r.putt || r.turn != null || !gyro(r.src)) return r;
    const b = base || { face: 0, low: 0 }, open = left ? -1 : 1, what = r.src === 'pad' ? 'controller' : 'phone';
    const set = r.addr || 0; r.turn = clamp(r.face + set - b.face, -90, 90); const early = Math.abs(set) > 5 && set * r.turn > 0 && Math.abs(set) > Math.abs(r.turn) * .6, ns = Math.round(Math.abs(set));
    const z = slack(r), zl = z * (b.room || 1); r.room = b.room; r.z = clamp(met(r) - (b.strike ?? b.low), -40, 40);
    r.arc = r.score; r.parts.face = 100 * clamp(1 - (Math.abs(r.turn) - 4 * tight * z) / (32 * tight * z), 0, 1); r.parts.low = 100 * clamp(1 - (Math.abs(r.z) - 4 * tight * zl) / (16 * tight * zl), 0, 1);
    r.score = Math.round(r.arc * (.35 + .4 * r.parts.face / 100 + .25 * r.parts.low / 100));
    const lf = (100 - r.parts.face) * .4, lz = (100 - r.parts.low) * .25, n = Math.round(Math.abs(r.turn));
    if (Math.max(lf, lz) > Math.max(6, 100 - r.arc)) r.tip = lf >= lz
      ? r.turn * open > 0 ? ['Face left open', early ? `You set up with the face ${ns}° open and it stayed open. Twist it square before you swing.` : `The ${what} was twisted ${n}° open at the ball. Turn your forearms back to square.`] : ['Face turned shut', early ? `You set up with the face ${ns}° shut and it stayed shut. Twist it square before you swing.` : `The ${what} was twisted ${n}° shut at the ball. Keep your wrists quiet through it.`]
      : r.z < 0 ? ['Hit the ground first', 'The club bottomed out before the ball. Keep turning and carry your speed through it.'] : ['Came up out of it', 'The club rose before the ball. Stay down and keep the same height.'];
    else if (/^Cantik|^Good swing/.test(r.tip[0]) && r.score < 86) r.tip = ['Nearly there', n > 4 ? `The face was ${n}° off square at the ball.` : 'The strike was a little off the middle.'];
    return r;
  }
  /* the shot a graded swing hits. L: show = how much of a miss reaches the ball, strike = how strict contact is (more is stricter) */
  function flight(r, L, left) {
    const s = left ? -1 : 1, z = slack(r), f = Math.sign(r.turn) * 26 * Math.tanh(Math.max(0, Math.abs(r.turn) / z - 3 * tight) / 45), pa = 12 * Math.tanh(r.path / 22);
    const start = (f * .8 + pa * .2) * L.show; let curve = clamp((f - pa) * 1.9 * L.show, -45, 45), v = 1 - .008 * Math.abs(f), loft = clamp(1 + f * s * .02, .55, 1.15), spin = 1, name = '';
    const over = Math.abs(r.z) / z / (r.room || 1) - 6 / L.strike, k = clamp(over / 7, 0, 1), m = clamp((80 - r.arc) / 55, 0, 1) * L.strike, e = Math.min(1, m), a = r.parts;
    if (over > 0 && r.z < 0) { if (over < 7) { name = 'Hit it fat'; v *= .88 - .28 * k; loft *= 1.08; spin = .7; } else { name = 'Chunked it'; v *= .3; loft *= .9; spin = .4; } }
    else if (over > 0) { if (over < 7) { name = 'Hit it thin'; v *= .95 - .13 * k; loft *= .75 - .4 * k; spin = .55; } else { name = 'Topped it'; v *= .4; loft = .16; spin = .25; } }
    else if (m > .1 && Math.min(a.plane, a.match) <= Math.min(a.tempo, a.release)) { const heel = r.over > 0; name = heel ? 'Off the heel' : 'Off the toe'; v *= 1 - .3 * e; spin = .85; curve = clamp(curve + (heel ? 13 : -13) * e * s * L.show, -45, 45); }
    else if (m > .1) v *= 1 - .3 * e;
    /* forgiveness: only this much of what a poor strike costs reaches the ball */
    const keep = Math.min(1, L.show), ease = q => 1 + (q - 1) * keep;
    return { start, curve, v: ease(v), loft: ease(loft), spin: ease(spin), name, shape: shape(start, curve, left) };
  }
  function shape(st, cu, left) {
    const c = Math.abs(cu), away = (cu > 0) !== !!left;
    if (c < 3) return Math.abs(st) < 1.2 ? 'Straight' : (st > 0) !== !!left ? 'Push' : 'Pull';
    return away ? c < 10 ? 'Fade' : c < 24 ? 'Slice' : 'Big slice' : c < 10 ? 'Draw' : c < 24 ? 'Hook' : 'Snap hook';
  }
  /* club head speed in metres a second, from how fast the handle turns round the swing. The head sits about a club length plus 10 cm from the point it turns about:
     that takes off the part above the hands and adds the hands' own movement. With it, a driver and a 6 iron turned equally fast come out in the same ratio as TrackMan's averages (94 and 80 mph). */
  const LENGTH = { D: 45, '3W': 43, '4H': 40, '5i': 38, '6i': 37.5, '7i': 37, '8i': 36.5, '9i': 36, PW: 35.75, SW: 35.25 };
  const headSpeed = (rate, club, k = 1) => rate / 57.29578 * ((LENGTH[club] || 37) * .0254 + .1) * k;
  const thin = (a, n) => a.length <= n ? a : Array.from({ length: n }, (_, i) => a[Math.round(i * (a.length - 1) / (n - 1))]);

  function tip(r) {
    if (r.putt) {
      if (r.ratio > 2.9) return ['Let the putter swing', 'The stroke down was quick compared with the stroke back. Aim for a count of two back, one through.'];
      if (r.ratio < 1.3) return ['Slow the takeaway', 'You took the putter back faster than you brought it through.'];
      return ['Good stroke', 'Back and through stayed in rhythm.'];
    }
    const lose = [
      ['match', (100 - r.parts.match) * .2], ['plane', (100 - r.parts.plane) * .42],
      ['tempo', (100 - r.parts.tempo) * .26], ['release', (100 - r.parts.release) * .12]
    ].sort((a, b) => b[1] - a[1]);
    if (lose[0][1] < 4) return ['Cantik! Keep that one', 'Arc, tempo and release were all close to ideal. Repeat it.'];
    const cam = !gyro(r.src), where = r.worst.th > 150 ? 'near the top' : r.worst.th > 70 ? 'halfway down' : 'close to the ball';
    switch (lose[0][0]) {
      case 'match': return r.over > 0
        ? ['Coming over the top', 'The downswing sat outside your backswing. Start down with your hips and let the arms drop before you turn.']
        : ['Dropping too far inside', 'The downswing fell under your backswing. Keep your chest turning so your arms stay in front of you.'];
      case 'plane': return r.worst.dev > 0
        ? cam ? ['Arc got too wide', `Your hands moved out ${where}. Keep your chest over the ball and turn round it.`]
              : ['Club above the arc', `The club rose off the arc ${where}. Feel the club brush a tilted wall behind you.`]
        : cam ? ['Arc got too narrow', `Your hands pulled in ${where}. Keep your lead arm long.`]
              : ['Club under the arc', `The club flattened out ${where}. Lift your hands a little higher as you turn.`];
      case 'tempo': return r.ratio < 3
        ? ['Smoother takeaway', `Your tempo was ${r.ratio.toFixed(1)} to 1. Take longer going back: count one, two, three, then swing down on one.`]
        : ['Commit to the downswing', `Your tempo was ${r.ratio.toFixed(1)} to 1. Swing down more freely after the top.`];
      default: return ['Save the speed for the ball', 'You were fastest near the top. Start down gently and speed up through the ball.'];
    }
  }

  /* where the club face points, from gravity alone. The club end is the phone's top edge, or the controller's far handle: one handle sits in the
     hands and the rest sticks out like a club. The face is the front: the phone's screen or the controller's buttons, held sideways to look at the target.
     u: up, in the device's own axes. face: degrees open, negative is shut */
  const shaft = (u, pad, left) => pad ? [Math.abs(u[0]) > .17 ? -Math.sign(u[0]) : left ? 1 : -1, 0, 0] : [0, 1, 0];
  function facing(u, pad, left) {
    const s = shaft(u, pad, left), tilt = Math.asin(clamp(-V.dot(u, s), -1, 1)) * DEG, L = V.cross(u, s), l = Math.hypot(...L); if (l < .2) return { tilt, face: null, ok: false };
    const side = left ? -1 : 1, to = V.mul(L, side / l), c = pad ? [0, 1, 0] : [0, 0, 1], face = Math.atan2(V.dot(V.cross(to, c), s), V.dot(to, c)) * DEG * side; return { tilt, face, to, ok: tilt > 12 && tilt < 82 && Math.abs(face) <= 50 };
  }
  /* follows which way is up while the device moves: the gyroscope for quick turns, gravity to keep it true */
  class Level {
    constructor() { this.u = null; this.t = null; this.l = 0; }
    push(w, a, t, sign = 1) {
      const l = Math.hypot(...a); if (!(l > 0)) return; const m = V.mul(a, sign / l); if (!this.u || t - this.t > .5 || t < this.t) { this.u = m; this.l = l; this.t = t; return; }
      const dt = clamp(t - this.t, 0, .1), k = Math.min(1, dt * (Math.hypot(...w) < 2 && Math.abs(l / this.l - 1) < .15 ? 5 : .4)); this.t = t; this.l += (l - this.l) * Math.min(1, dt * .5);
      this.u = V.norm(V.add(V.mul(V.add(this.u, V.mul(V.cross(this.u, w), dt)), 1 - k), V.mul(m, k)));
    }
  }

  /* ---- phone: integrate the gyroscope into a club direction ---- */
  const V = {
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    norm: a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  };
  const qmul = (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
  const qrot = (q, v) => { const u = [q[1], q[2], q[3]], c = V.mul(V.cross(u, v), 2), d = V.cross(u, c); return [v[0] + q[0] * c[0] + d[0], v[1] + q[0] * c[1] + d[1], v[2] + q[0] * c[2] + d[2]]; };
  const DEG = 180 / Math.PI;

  /* The player never aims the phone. Any grip works: we remember how it sat at address, find the plane of the
     swing from the way it turns, and measure everything against that plane. */
  /* A web page stamps a phone reading when it gets round to it, not when the sensor took it, so a busy moment bunches readings together.
     The sensor itself is steady: count its readings, and lean on the ones that arrived with the least delay. */
  class Clock {
    constructor() { this.seen = []; this.t = null; this.n = 0; }
    at(ts) {
      const q = this.seen, was = q.length ? q[q.length - 1][0] : ts; if (ts - was > .25 || ts < was) { q.length = 0; this.t = null; }
      const k = q.length ? q[q.length - 1][1] + 1 : 0; q.push([ts, k]); if (q.length > 121) q.shift(); if (this.t == null || q.length < 12) return this.t = Math.max(ts, (this.t ?? ts - 1) + .001);
      const T = (ts - q[0][0]) / (k - q[0][1]), late = ts - this.t - T, gap = ts - was;
      /* after a hold-up the waiting readings arrive all at once. If the next ones come at their usual pace instead, the ones between were lost, and their time has to be put back */
      this.n = late > T * .85 && gap > T * .5 && gap < T * 1.6 ? this.n + 1 : 0;
      if (this.n > 1) { this.n = 0; q[q.length - 1][1] += Math.round(late / T); return this.t += T + late; }
      this.t += late > .15 ? T + late : Math.max(T * .3, T + (late < 0 ? late * .3 : late * .01)); return this.t;
    }
  }
  class MotionTracker {
    constructor(det) { this.d = det; this.left = false; this.gravity = 1; this.known = { b: [0, 0, 0], t: 0 }; this.clear(); }
    clear() { this.q = [1, 0, 0, 0]; this.w0 = null; this.past = []; this.f1 = this.f2 = null; this.calm = 9; this.still = 0; this.rest = 0; this.calmly = null; this.bias = this.known.b; this.acc = []; this.set = false; this.lt = null; this.fresh(); this.hint = ''; }
    fresh() { this.n = null; this.buf = []; this.th = 0; this.fits = 0; this.looks = 0; this.hist = []; this.again = 0; }
    /* w: rotation rate about device x,y,z in rad/s; a: acceleration including gravity; t: seconds */
    push(w, a, t) {
      if (this.lt == null) { this.lt = t; return; }
      const dt = clamp(t - this.lt, 0, .25); if (!dt) return; this.lt = t;       // a wireless controller can lose readings: its own clock says how long the gap was
      this.drift(w, dt); const st = this.d.state, putt = this.d.putt; this.calm += (Math.hypot(...w) - this.calm) * Math.min(1, dt / .05);
      /* Hands are never quite still. Lock the start once they settle, and after that only lock again when they are calmer still:
         a slow takeaway has to count as part of the swing. */
      if ((st === 'idle' || st === 'address') && !this.n && this.calm < (putt ? this.set ? .12 : .3 : this.set ? .2 : .5)) {
        this.still += dt; this.acc.push([...w, ...a, dt]); let span = 0; for (const r of this.acc) span += r[6]; while (span > .3) span -= this.acc.shift()[6];
        if (this.still > .35) { if (!putt && this.set && 2 * Math.acos(clamp(Math.abs(this.q[0]), 0, 1)) * DEG > 6) this.d.reset(); this.zero(); this.still = .1; }      // a new hold after the beep gets its own beep, because the hold at the beep is what counts as square
      } else { this.still = 0; this.acc = []; }
      /* moved, but then settled over the ball again without swinging: that is a new address, not half a swing */
      if (this.n && (st === 'back' || st === 'address') && this.calm < (putt ? .08 : .3)) {
        this.rest += dt; this.acc.push([...w, ...a, dt]); let span = 0; for (const r of this.acc) span += r[6]; while (span > .3) span -= this.acc.shift()[6];
        if (this.rest > .7) { const u = V.norm(V.mul(this.acc.reduce((m, r) => V.add(m, r.slice(3, 6)), [0, 0, 0]), this.gravity)), f = facing(u, this.anyAxis, this.left); this.rest = .4; if (this.hold && f.ok && Math.abs(f.tilt - this.hold.tilt) < 18) { this.d.reset(); this.zero(); this.still = .1; return; } }
      } else this.rest = 0;
      /* a putt is slow, so buzzing motors and trembling hands are a big part of what the sensor sees: smooth them out first */
      if (putt) { const k = 1 - Math.exp(-Math.min(dt, .006 + (this.pace = (this.pace || dt) + (dt - (this.pace || dt)) * .02)) / .014), mix = (m, v) => m ? m.map((q, i) => q + (v[i] - q) * k) : v; this.f1 = mix(this.f1, w); w = this.f2 = mix(this.f2, this.f1); } else this.f1 = this.f2 = null;
      const old = this.w0 || w; this.w0 = w; if (!this.set) return;
      /* between two readings the turning speeds up and changes direction: bend the line through the last three readings, spaced alike, instead of cutting the corner */
      const past = this.past; past.push([t - dt, old]); while (past.length > 2 && past[1][0] <= t - 2 * dt || past.length > 60) past.shift();
      let g = V.sub(V.mul(V.add(w, old), .5), this.bias); if (!putt) { const [pt, pw] = past[0], h = t - dt - pt; if (h > dt * .5) for (let i = 0; i < 3; i++) g[i] -= ((w[i] - old[i]) / dt - (old[i] - pw[i]) / h) * dt * dt / 6 / (dt + h); g = V.add(g, V.mul(V.cross(V.sub(old, this.bias), V.sub(w, this.bias)), dt / 12)); }
      const l = Math.hypot(...g), k = l > 1e-6 ? Math.sin(l * dt / 2) / l : dt / 2;
      this.q = qmul(this.q, [Math.cos(l * dt / 2), g[0] * k, g[1] * k, g[2] * k]);
      const x = { t, q: this.q, s: qrot(this.q, this.s0), sp: l * DEG, dt, th: 0, dev: 0, g: qrot(this.q, g), clip: w.some(v => Math.abs(v) * DEG > 1980) };      // most of these sensors stop reading near 2000 degrees a second
      if (!this.n) {                                    // not turning yet, or only just
        const all = 2 * Math.acos(clamp(Math.abs(this.q[0]), 0, 1)) * DEG, bend = Math.acos(clamp(V.dot(x.s, this.s0), -1, 1)) * DEG; if (all > (!putt && this.hold.tilt > 14 ? 40 : 9) && bend < all * .15) this.club = false;      // held crossways: the end we took for the club head is the one thing that stays put. If it points down at the ball it is the club, and hands that roll a little are only settling
        const turn = this.club ? bend : all; this.buf.push(x);      // rolling the wrists over a putt moves nothing: only the club leaving its place counts
        if (turn < (putt ? .8 : 4)) this.buf = this.buf.slice(-2);
        if (turn < (putt ? 2.5 : this.club ? 13 : 16)) return x;
        /* a small push towards the target first is part of getting ready, not the start of a backswing */
        if (this.hold.ok && turn < (putt ? 12 : 45) && V.dot(V.sub(x.s, this.s0), this.hold.to) > 0) return x;
        this.begin(this.buf); this.buf = []; return x;
      }
      if (!putt && this.again < 3 && this.fits === 0) {    // a waggle or hip bump came first: start again from the real turn
        const turn = this.club ? Math.acos(clamp(V.dot(x.s, this.s0), -1, 1)) * DEG : 2 * Math.acos(clamp(Math.abs(this.q[0]), 0, 1)) * DEG; this.hist.push(x);
        if (turn > [30, 60, 100][this.again] && this.th < turn * .5) { this.again++; this.begin(this.hist); return x; }
      }
      this.measure(x); if (this.d.stir) { this.d.stir = false; this.fresh(); return x; }
      if (this.d.state === 'idle') { this.set = false; this.still = 0; this.acc = []; this.fresh(); }
      return x;
    }
    begin(list) {
      const q = this.q, sg = (q[0] < 0 ? -1 : 1) * (this.left ? 1 : -1); this.th = 0; this.d.reset(); this.d.state = 'address'; this.d.start = list[0].t;
      this.plane(this.club ? V.norm(V.mul(V.cross(this.s0, list[list.length - 1].s), this.left ? 1 : -1)) : V.mul(V.norm([q[1], q[2], q[3]]), sg)); this.n0 = this.n; this.hist = list.slice(); for (const y of list) this.measure(y);
    }
    measure(x) {
      this.place(x, this.th); this.th = x.th; const was = this.d.state; this.d.feed(x); const now = this.d.state;
      if (!this.d.putt && this.club && this.fits === 0 && now === 'back' && x.th > [30, 45, 60, 1e9][this.looks]) { this.looks++; this.refit(0); }
      if (!this.d.putt && ((this.fits === 0 && now === 'back' && x.th > 75) || (this.fits < 2 && now === 'down' && was === 'back'))) { if (now === 'down' && this.club && this.d.top.th < 30) this.line(); else this.refit(now === 'down' ? 2 : 1); }
      if (this.d.putt && was === 'back' && now === 'down') this.line();
    }
    /* true when the club went back on the other side of the body than this player's hand says. The axis of a swing leans up and out from the player, so one that points down was turned the other way */
    get mirrored() { return !!this.n && V.dot(this.n, this.up) < -.25; }
    plane(n) {                                          // n points out and up from the player
      this.n = n; const c = V.dot(this.s0, n); this.c0 = Math.asin(clamp(c, -1, 1)) * DEG;
      let u = V.sub(this.s0, V.mul(n, c)); if (Math.hypot(...u) < .35) { this.s0 = this.low(n); for (const y of this.buf.concat(this.d.s)) if (y.q) y.s = qrot(y.q, this.s0); this.c0 = 0; u = this.s0; }
      this.u = V.norm(u); this.tg = V.mul(V.cross(n, this.u), this.left ? -1 : 1);
    }
    low(n) { const d = V.mul(this.up, -1), v = V.sub(d, V.mul(n, V.dot(d, n))); return Math.hypot(...v) > .1 ? V.norm(v) : V.norm(V.cross(n, Math.abs(n[0]) < .8 ? [1, 0, 0] : [0, 1, 0])); }
    place(x, near) {
      const raw = -Math.atan2(V.dot(x.s, this.tg), V.dot(x.s, this.u)) * DEG; x.th = raw + 360 * Math.round((near - raw) / 360);
      x.dev = Math.asin(clamp(V.dot(x.s, this.n), -1, 1)) * DEG - this.c0;
      x.pl = V.dot(x.g, this.n) * DEG; if (Math.abs(x.dev + this.c0) > 62 && near != null && x.dt) x.th = near - x.pl * x.dt;      // almost along the axis its angle means little, so follow the turning instead
      /* only what moves the far end of the club counts as speed: rolling the wrists spins the handle, not the club head.
         A device far off the swing's plane isn't held like a club, so there only the turning itself can be trusted */
      const sure = this.d.putt ? 0 : clamp((50 - Math.abs(this.c0)) / 12, 0, 1); x.sp = Math.hypot(...V.sub(x.g, V.mul(x.s, V.dot(x.g, x.s)))) * DEG * sure + Math.abs(x.pl) * (1 - sure);
      const f = qrot(x.q, this.tg); x.face = Math.atan2(V.dot(f, this.n), V.dot(f, this.tg)) * DEG * (this.left ? -1 : 1);
    }
    /* once there is enough of the backswing to see its true plane, measure the whole swing against that */
    refit(k) {
      this.fits = k; const p = this.d.s.filter(y => y.s); if (p.length < 6) return; const first = this.n0 || this.n, wt = y => Math.max(0, y.sp - 12) * y.dt * (y.th < 120 ? 1 : .25) + 1e-4, all = p.reduce((a, y) => a + wt(y), 0), m = [0, 1, 2].map(i => p.reduce((a, y) => a + wt(y) * y.s[i], 0) / all), C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      for (const y of p) { const d = V.sub(y.s, m); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i][j] += wt(y) * d[i] * d[j]; }      // each stretch of the arc counts once, however long the club waited there
      const tr = C[0][0] + C[1][1] + C[2][2]; let n = first; for (let i = 0; i < 60; i++) n = V.norm([0, 1, 2].map(r => tr * n[r] - V.dot(C[r], n)));   // smallest spread = plane normal
      if (V.dot(n, first) < (k ? .35 : .8)) return; this.plane(n); let th = 0; for (const y of p) { this.place(y, th); th = y.th; } this.th = th; this.d.max = p.reduce((a, y) => y.th > a.th ? y : a, p[0]); if (k === 2) this.d.top = this.d.max;
    }
    /* the top of a putt shows which way it turned far better than its first few degrees */
    line() {
      this.fits = 1; const p = this.d.s.filter(y => y.s), q = this.d.max.q, club = this.club, c = club ? V.cross(this.s0, this.d.max.s) : [q[1], q[2], q[3]], l = Math.hypot(...c); if (l < (club ? .04 : .02)) return; const n = V.mul(c, (club || q[0] >= 0 ? 1 : -1) * (this.left ? 1 : -1) / l); if (V.dot(n, this.n) < .1) return;
      this.plane(n); let th = 0; for (const y of p) { this.place(y, th); th = y.th; } this.th = th; this.d.max = this.d.top = p.reduce((a, y) => y.th > a.th ? y : a, p[0]);
    }
    /* what the sensor reads when nothing turns. Trembling evens out over a second or more of holding still, so that average is the sensor's own error,
       and it is remembered from one swing to the next */
    drift(w, dt) {
      if (this.n || this.calm > .3) { this.calmly = null; return; } const c = this.calmly = this.calmly || { s: [0, 0, 0], t: 0, from: this.known }; c.s = V.add(c.s, V.mul(w, dt)); c.t += dt;
      if (c.t < .8 || Math.hypot(...c.s) / c.t > .09) return; const f = c.from; this.known = { b: V.mul(V.add(V.mul(f.b, f.t), c.s), 1 / (f.t + c.t)), t: Math.min(8, f.t + c.t) }; if (!this.d.putt || this.d.state === 'idle') this.bias = this.known.b;
    }
    zero() {
      const n = this.acc.length, m = [0, 0, 0, 0, 0, 0]; for (const r of this.acc) r.forEach((v, i) => m[i] += v / n);
      this.up = V.norm(V.mul(m.slice(3, 6), this.gravity)); let off = 0; for (const r of this.acc) off = Math.max(off, Math.hypot(r[0] - m[0], r[1] - m[1], r[2] - m[2])); if (!this.known.t && off < .03 && Math.hypot(...m.slice(0, 3)) < .09) this.bias = m.slice(0, 3); this.q = [1, 0, 0, 0]; this.fresh();
      const o = facing(this.up, this.anyAxis, this.left), m0 = this.up.reduce((k, v, i, u) => Math.abs(v) > Math.abs(u[k]) ? i : k, 0); this.hold = o; this.club = o.tilt > 8;
      this.s0 = o.ok || (this.anyAxis ? o.tilt : Math.abs(o.tilt)) > 14 ? shaft(this.up, this.anyAxis, this.left).map(v => o.tilt < 0 ? -v : v) : this.anyAxis ? [0, 1, 2].map(i => i === m0 ? -Math.sign(this.up[i]) : 0) : V.mul(this.up, -1);
      this.addr = o.ok ? o.face * (this.left ? -1 : 1) : 0;      // how far right of the target the face starts
      this.set = true; this.d.address(this.lt);
    }
  }

  /* ---- camera: hands travelling round the chest, seen face-on ---- */
  /* where your hands are. Both hold one club, so when the two wrists are seen far apart one of them is a mistake. Body tracking makes two kinds:
     an arm that crosses your body gets lost against it and is put hanging straight down by your side, and an arm that hangs gets folded up on the chest.
     Every picture each wrist gets a price for looking like one of those and for jumping, and the cheaper one counts for more. Nothing is ever
     locked out: a wrong choice rights itself within a few pictures. An arm that was already seen wrongly while you stood still (still: 1 waiting, .5 ready, 0 swinging)
     is remembered with its spot, so that spot isn't taken for the start of a swing. m keeps { at, v, c, t, spot } from picture to picture; bad is the landmark not to trust */
  function hands(p, m, still, t) {
    const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }), sh = mid(p[11], p[12]), hip = mid(p[23], p[24]), T = Math.hypot(sh.x - hip.x, sh.y - hip.y), sure = i => p[i].visibility ?? 1;
    if (T < .05 || Math.max(sure(15), sure(16)) < .15) { m.at = m.bad = m.c = null; return null; }
    const dt = t == null || m.t == null ? .033 : clamp(t - m.t, .004, .25), a = p[15], b = p[16], d = Math.hypot(a.x - b.x, a.y - b.y) / T, low = q => q.y > sh.y + T * .62, spot = m.spot = m.spot || { 15: { k: 0 }, 16: { k: 0 } }, next = m.at && m.v ? { x: m.at.x + m.v.x * dt * .6, y: m.at.y + m.v.y * dt * .6 } : m.at;
    const price = i => {
      const q = p[i], s = p[i - 4], from = (x, y) => Math.hypot(q.x - x, q.y - y) / T, hang = clamp(1 - from(s.x + (s.x - sh.x) * .1, sh.y + T * .78) / .35, 0, 1), fold = clamp((.42 - from(sh.x, sh.y + T * .22)) / .2, 0, 1);
      const z = spot[i], known = z.k * clamp(1.3 - from(sh.x + z.x * T, sh.y + z.y * T) / .35, 0, 1) || 0; still = +still; return fold * 1.3 + known * 1.6 + still * (low(q) ? 0 : 1.5) + (1 - still) * hang * 1.6 + (next ? Math.min(1.5, from(next.x, next.y) * .9) : 0) - sure(i) * .8;
    };
    const old = m.c && dt < .2 ? .35 : 0, c = [price(15), price(16)].map((v, i) => v + ((m.c ? m.c[i] : v) - v) * old); m.c = c;
    const k = clamp((d - .22) / .3, 0, 1), w = .5 + (1 / (1 + Math.exp((c[0] - c[1]) * 5)) - .5) * k, h = { x: b.x + (a.x - b.x) * w, y: b.y + (a.y - b.y) * w }, bad = k > .4 && Math.abs(w - .5) > .3 ? w > .5 ? 16 : 15 : null;
    if (still) for (const i of [15, 16]) { const z = spot[i], q = p[i], x = (q.x - sh.x) / T, y = (q.y - sh.y) / T, e = Math.min(1, dt * 4); if (bad === i) { if (z.k < .1) { z.x = x; z.y = y; } else { z.x += (x - z.x) * e; z.y += (y - z.y) * e; } z.k += (1 - z.k) * e; } else z.k -= z.k * Math.min(1, dt * 2); }
    if (t != null) { const v = m.at && m.t != null ? { x: (h.x - m.at.x) / dt, y: (h.y - m.at.y) / dt } : { x: 0, y: 0 }, z = Math.min(1, 14 * T / (Math.hypot(v.x, v.y) || 1)); m.v = { x: v.x * z, y: v.y * z }; m.t = t; }
    m.bad = bad; m.at = h; return { x: h.x, y: h.y, T, low: low(h), together: bad != null || d < .6, bad };
  }
  /* seen from the front, good swings look narrower as the shoulders turn away and the hands come nearer the body. That isn't pulling in */
  const reach = th => { const s = clamp(Math.abs(th) / 110, 0, 1); return 1 - .3 * s * s * (3 - 2 * s); };
  class BodyTracker {
    constructor(det) { this.d = det; this.left = false; this.clear(); }
    clear() { this.ref = null; this.grip = {}; this.high = 0; this.hist = []; this.last = null; this.hint = ''; this.sway = 0; this.rest = 0; this.seen = null; }
    /* nobody in this picture. A swing that is on its way down carries on for a moment, because fast arms blur just before the ball. After that the swing is dropped, so nothing waits for ever */
    miss(t) {
      const st = this.d.state; this.hint = 'Step back until your whole body is in view'; if (this.seen == null || st === 'idle') return;
      const gone = t - this.seen, l = this.last; if (gone > .7) { this.d.reset(); this.ref = null; this.hist = []; return; }
      if ((st === 'down' || st === 'through') && l && l.w < -120 && gone < .2) { const th = l.th + l.w * (t - l.t), s = { t, th, dev: l.dev, sp: Math.abs(l.w) }; this.last = { ...l, th, t }; this.d.feed(s); return s; }
    }
    /* p: 33 pose landmarks in image units already multiplied by the aspect ratio */
    push(p, t) {
      const P = i => p[i], mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      const sh = mid(P(11), P(12)), hip = mid(P(23), P(24)), torso = Math.hypot(sh.x - hip.x, sh.y - hip.y), st = this.d.state, H = hands(p, this.grip, st === 'idle' ? 1 : st === 'address' ? .5 : 0, t);
      if (!H) return this.miss(t); this.seen = t;
      /* both hands clearly seen and far apart: you let go of the club, so this is no swing */
      const wide = Math.min(P(15).visibility ?? 1, P(16).visibility ?? 1) > .5 && Math.hypot(P(15).x - P(16).x, P(15).y - P(16).y) > torso * .95; this.open = wide ? this.open || t : 0;
      if (this.open && t - this.open > .12 && (st === 'back' || st === 'down')) { this.d.reset(); this.ref = null; this.hist = []; this.open = 0; this.hint = 'Keep both hands together'; return; }
      const h = { x: H.x, y: H.y }; this.hands = h; this.hist.push({ h, t }); while (this.hist.length && t - this.hist[0].t > .5) this.hist.shift();
      /* walked up to the camera, or away from where you stood: that is not a swing */
      if (this.ref && (st === 'address' || st === 'back' && this.last.th < 50) && (Math.abs(Math.log(torso / this.ref.torso)) > .3 || Math.hypot(sh.x - this.ref.sh.x, sh.y - this.ref.sh.y) > this.ref.torso * .75)) { this.away = this.away ?? t; if (t - this.away > .15) { this.d.reset(); this.ref = null; this.hist = []; this.away = null; this.hint = 'Hold still at the ball'; return; } } else this.away = null;
      const move = Math.max(...this.hist.map(q => Math.hypot(q.h.x - h.x, q.h.y - h.y))) / torso, { low, together } = H, calm = low && together && move < .09 && t - this.hist[0].t > .4;
      if (st === 'idle' || st === 'address') {
        this.high = low ? 0 : this.high || t; this.hint = !low ? t - this.high > 4 ? 'Hands not seen clearly. Try more light, or step closer' : 'Lower your hands to the ball' : !together ? 'Bring your hands together' : '';
        if (calm) { this.lock(sh, h, torso, P(0), t); return { t, th: 0, dev: 0, sp: 0 }; }
      } else if ((st === 'back' || st === 'down') && !this.d.putt && this.last && (calm && this.last.th < 45 || this.idle(p, sh, h, torso, t))) {      // moved, then settled over the ball again: that is a new start, not half a swing
        this.rest = this.rest || t; if (t - this.rest > .5) { this.d.reset(); if (!calm) { this.ref = null; this.hist = []; this.rest = 0; return; } this.lock(sh, h, torso, P(0), t); return { t, th: 0, dev: 0, sp: 0 }; }
      } else this.rest = 0;
      if (!this.ref) return;
      const c = this.ref.c, side = this.left ? 1 : -1;            // a right-hander's backswing goes to image left
      const raw = (Math.atan2(h.x - c.x, h.y - c.y) - this.ref.a) * DEG * side, r = Math.hypot(h.x - c.x, h.y - c.y);
      /* hands over your shoulder come right in front of the middle of your chest, where a tiny move looks like half a turn: there the last direction counts for more */
      let near = raw + 360 * Math.round((this.last.th - raw) / 360);
      /* on the way down, fast hands blur and are next seen on the far side of the ball. The shorter way round may then be over your head, but a swing coming down went through the ball */
      if (st === 'down' && !this.d.putt && this.last.th < this.d.top.th - 25 && near - this.last.th > 90 && near > 180 && t - this.last.t < .25) near -= 360;
      const th = clamp(this.last.th + (near - this.last.th) * (this.d.putt ? 1 : clamp((r / this.ref.r - .2) / .3, 0, 1)), -200, 190), dt = Math.max(.008, t - this.last.t), sp = Math.abs(th - this.last.th) / dt, flat = clamp((Math.abs(th) - 65) / 55, 0, 1), dev = clamp((r / (this.ref.r * reach(th)) - 1) * 60, -60, 60) * (1 - .7 * flat);      // near the top the hands move towards and away from the camera, which it can't see
      this.last = { th, t, dev, w: (th - this.last.th) / dt }; this.sway = Math.max(this.sway, Math.abs(P(0).x - this.ref.nose.x) / torso);
      const s = { t, th, dev, sp }; this.d.feed(s); return s;
    }
    /* neither arm has moved for a while and one hangs down: you are standing there, whatever the other arm looks like. Not at the top of a swing, where the hands are high */
    idle(p, sh, h, torso, t) {
      const q = this.arms = this.arms || []; q.push({ t, a: p[15], b: p[16] }); while (t - q[0].t > .5) q.shift(); if (h.y < sh.y + torso * .15 || t - q[0].t < .35 || Math.max(p[15].y, p[16].y) < sh.y + torso * .6) return false;
      return q.every(o => Math.hypot(o.a.x - p[15].x, o.a.y - p[15].y) < torso * .13 && Math.hypot(o.b.x - p[16].x, o.b.y - p[16].y) < torso * .13);
    }
    lock(sh, h, torso, nose, t) { const c = { x: sh.x, y: sh.y + torso * .12 }; this.ref = { c, sh, r: Math.hypot(h.x - c.x, h.y - c.y), a: Math.atan2(h.x - c.x, h.y - c.y), torso, nose }; this.last = { th: 0, t, dev: 0, w: 0 }; this.sway = 0; this.rest = 0; this.d.address(t); }
  }
  /* ---- thumbstick: pull back to load, push through to hit. How far you pull sets the power, how straight you push sets the line ---- */
  class StickTracker {
    constructor(det) { this.det = det; this.clear(); }
    clear() { this.ph = 'wait'; this.hint = ''; }
    push(x, y, now) {                    // y is + when the stick is pulled back
      const d = this.det, full = d.putt ? 60 : d.p.full, dt = Math.min(.1, Math.max(.001, now - (this.at ?? now))), hand = d.left ? -1 : 1; this.at = now; const y0 = this.y ?? 0, x0 = this.x ?? 0; this.y = y; this.x = x;
      const send = (th, sx, sp) => { const s = { t: this.t, th, dev: sx * 25 * hand, sp, face: sx * 22 }; d.feed(s); return s; };
      if (d.state === 'idle') { this.ph = 'wait'; if (Math.hypot(x, y) < .2) { this.t = 0; this.max = 0; this.ph = 'back'; d.address(0); return send(0, 0, 0); } this.hint = 'Let the stick go back to the middle'; return null; }
      const th = v => full * clamp((v - .1) / .86, 0, 1);
      if (this.ph === 'back') {
        if (y > this.max - .12) { if (y > this.max + .004 || y < .1) { this.t += dt; this.max = Math.max(this.max, y); } this.left = now; return send(th(this.max), y < .1 ? 0 : x, 0); }      // waiting at the top does not count against tempo
        this.ph = 'down'; this.top = th(this.max); this.from = now - dt; this.y0 = this.max;
        if (this.top < (d.putt ? 6 : d.p.minBack)) { d.cancel('short'); return null; }
      }
      if (this.ph === 'down') {
        const T = now - this.from; if (T > .4) { d.cancel('lift'); this.ph = 'wait'; return null; }
        const a = this.y0, pos = v => (v + .5) / (this.max + .5); let s; this.y0 = Math.min(a, y);
        for (let i = 1; i <= 5; i++) { this.t += dt * 2.2 / 5; const v = a + (this.y0 - a) * i / 5, q = pos(v), quick = clamp(1.15 - (T - .1) * 1.5, .6, 1); s = send(q > 0 ? this.top * q : q * 90, x0 + (x - x0) * i / 5, d.p.ref * (this.top / full) * quick * (.4 + .6 * (1 - clamp(q, 0, 1)))); if (d.state === 'through') { this.ph = 'through'; break; } if (d.state === 'idle') return null; }
        return s;
      }
      this.t += dt * 2.2; return send(-90, x, 0);
    }
  }

  return { hands, reach, curve, PROFILE, Detector, StickTracker, MotionTracker, Clock, BodyTracker, analyse, pure, clamp, gyro, headSpeed, learn, settle, habit, grade, flight, facing, Level, strict };
})();
if (typeof module !== 'undefined') module.exports = Swing;
