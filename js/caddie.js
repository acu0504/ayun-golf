/* The caddie: the chosen cat trots in beside you, watches the ball, waits by the hole when you putt, and shows what it thinks of the shot. A different cat may run off with a ball hit out of bounds.
   Only for looks: it never touches the ball, the score or whose turn it is. It lives with the other moments (js/moments.js) but has its own switch, "No caddie", so it stays when special effects are off */
Moments.part('caddie', (K, api) => {
  const T = K.T, V3 = K.V3, { scene, sun, cam, small } = K, { ss, cl, mix, POSES: Q, blend, walk, run, leap, SCALE: S, J } = Cats, lite = Real.touch || Real.lite, P = { pace: 0, on: false }, PI = Math.PI;
  const VOICE = { dobby: ['cat-meow2', 1], mylo: ['cat-meow3', 1.05], koyaa: ['cat-meow4', 1.06], koyee: ['cat-meow1', 1], becky: ['cat-meow1', .84], fluffy: ['whinny', 1], golden: ['bark', 1], fox: ['yip', 1], pig: ['wheek', 1] }, kind = () => CatFace.kindOf(id), big = () => Cats.KIND[kind()].size, CLIPS = ['cat-chirp', 'cat-purr', 'cat-yowl', 'cat-hiss'];
  let id = 'none', gold = 0, cat = null, dull = null, made = '', now = null, from = null, fade = 1, len = .3, last = null;
  const at = { x: 0, z: 0, yaw: 0, on: false }, home = { x: 0, z: 0, yaw: 0, ok: false }, gaze = { y: 0, p: 0 }, eye = { lid: .66, low: -.8, pup: .45, blink: 2 }; let key = '', act = null, idle = null, next = 6, still = 0, clock = 0, hitT = -1, job = null, thief = null, mute = false, purr = null;
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), near = (a, b, k) => a + wrap(b - a) * k, coat = k => { const g = k === id ? gold : 0, w = CatWear.mine[k] || '', n = k + (g ? '+' + g : '') + '.' + w; if (made !== n) { made = n; cat.wear(CatFace.coatOf(k, g, w)); } };
  const play = (n, o) => { if (mute) return null; const s = Sounds.play(n, o); if (!s) Sounds.need([n]); return s; }, meow = (who, v = .5) => { const [n, r] = VOICE[who]; play(n, { gain: v, rate: r * (.97 + .06 * Math.random()) }); }, hush = () => { if (purr) { purr.stop(.4); purr = null; } };
  /* a new pose fades in from wherever the cat is */
  const to = (f, d = .3) => { if (now) { from = last; fade = 0; len = d; } now = f; };
  P.wear = (k, hello) => { id = CatFace.LIST[k] ? k : 'none'; if (id === 'none') { hide(); key = ''; act = null; } else if (hello) Sounds.need([VOICE[id][0]]).then(ok => ok && !P.on && meow(id, .4)); };
  P.gild = v => { gold = +v || 0; }; P.quiet = v => { mute = v; if (v) hush(); }; P.mesh = () => cat && cat.mesh;
  const hide = () => { at.on = false; hush(); if (cat) cat.root.visible = false; if (dull) dull.visible = false; };
  function ready(ms) {      // made a little at a time while the first hole is on screen
    if (!cat) { const tv = Real.tv; cat = Cats.build({ layers: tv ? 1 : Real.touch ? 5 : lite ? 6 : 11, fine: !lite }); K.root.add(cat.root); cat.root.rotation.order = 'YXZ'; dull = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: Scenery.soft(), transparent: true, depthWrite: false })); { const c = dull.clone(); c.visible = true; c.position.y = .004; c.scale.set(.74, 1, .78); dull.add(c); } dull.visible = false; K.root.add(dull); } return cat.work(ms);
  }
  /* somewhere dry, level and open */
  const free = (s, x, z, y) => { if (s.surface(x, z) === 4 || s.bushes(x, z) || s.home && s.home(x, z) > 0) return false; const q = s.clear({ x, z }); return q.x === x && q.z === z && Math.abs(s.height(x, z) - y) < .7; };
  const dirs = (a, left) => ({ fx: Math.sin(a), fz: -Math.cos(a), rx: Math.cos(a) * (left ? -1 : 1), rz: Math.sin(a) * (left ? -1 : 1) });
  function seat(s) {      // where to wait: across the ball from the golfer (closer in an online match, where the others stand further out), or by the hole for a putt it can see
    const G = s.G, b = G.ball, d = dirs(G.aim, s.left), putt = G.club && G.club.putt, pin = s.scene3.pin, L = Math.hypot(pin.x - b.x, pin.z - b.z), tall = cam.aspect < .8, by = putt && L < 9 && L > 1.6, c = by ? pin : b, y = s.scene3.height(c.x, c.z); home.by = by; home.aim = G.aim; home.ok = false;
    for (const [r, f] of by ? [[1.05, .45], [-1.05, .45], [1.3, 0], [-1.3, 0], [1.3, 1], [-1.3, 1], [1.7, .6], [-1.7, .6]] : putt ? tall ? [[.78, .3], [.9, .8], [1, 1.4], [1.15, 2.2]] : [[1, -.15], [1.1, .4], [1.3, 1], [1.5, 1.8]] : G.match ? [[.72, .5], [.72, -.45]] : [[tall ? 1.15 : 1.5, .35], [tall ? 1.15 : 1.5, -.5], [tall ? 1.2 : 1.7, 1.2]]) { const x = c.x + d.rx * r + d.fx * f, z = c.z + d.rz * r + d.fz * f; if (!free(s.scene3, x, z, y) || putt && Cats.inWay(x, z, s.eyeT, b, pin, G.aim)) continue; home.x = x; home.z = z; home.ok = true; home.yaw = Math.atan2(b.x - x - d.fx * (by ? 0 : 1.4), b.z - z - d.fz * (by ? 0 : 1.4)); break; }
  }
  /* ---------- what it thinks. Each is [seconds added before the game goes on, camera comes closer, what happens at t seconds] ---------- */
  const sit = t => Q.sit(t), MOOD = {
    flip: [.8, 1, t => t < .16 ? Q.crouch(t) : t < .92 ? leap((t - .16) / .76, .42, -1) : Q.cheer(t)],
    joy: [.6, 1, t => t < 1.26 ? leap(t / .42 % 1, .24 + .05 * (t / .42 | 0), 0, Math.floor(t / .42) % 2 ? .4 : -.4) : Q.cheer(t)],
    proud: [.2, 1, t => { const o = sit(t); o.hd = [.04 - .16 * ss(0, .4, t) + .13 * Math.max(0, Math.sin(t * 6)) * ss(1.5, .9, t), 0, .10 * Math.sin(t * 2)]; o.tl = [.35, 1.35, .3, .5 * Math.sin(t * 4)]; return o; }],
    fine: [0, 0, sit],
    grump: [.5, 1, t => { const o = sit(t); o.ear = [.85, .5]; o.hd = [-.02, -.95 * ss(.7, 1.1, t), 0]; o.tl = [-.45, .15 + .45 * Math.abs(Math.sin(t * 5)), .2, .9 * Math.sin(t * 5)]; return o; }],
    wet: [.7, 1, t => Q.shake(t)],
    hide: [.5, 1, t => { const o = Q.hide(t), k = ss(1.25, 1.5, t) * ss(2.1, 1.8, t); o.cv = 1 - .55 * k; return o; }],
    flop: [.7, 1, t => blend(Q.stand(t), Q.flop(t), ss(0, .38, t) ** 2)]
  };
  const NOISE = { flip: 'cat-chirp', joy: 'cat-chirp', grump: 'cat-yowl', wet: 'cat-hiss' }, LID = { proud: .30, grump: .16, flop: -.2, joy: .85, flip: .85, wet: .8 };
  /* o: k what happened, contact how it was hit, score, lie, over (strokes against par, when holed). Answers with the milliseconds it would like before the next shot */
  P.see = o => {
    if (id === 'none' || !cat || !cat.mesh || document.hidden) return 0; const c = o.contact || '', k = o.k, m = k === 'cup' ? o.over < 0 ? 'flip' : !o.over ? 'joy' : o.over === 1 ? 'proud' : o.over === 2 ? 'grump' : 'flop' : k === 'water' ? 'wet' : k === 'out' || k === 'lip' || k === 'miss' || k === 'tree' ? 'hide' : /Top/.test(c) ? 'flop' : k === 'sand' || k === 'deep' || /fat|thin/.test(c) ? 'grump' : k === 'stiff' ? 'joy' : o.putt ? 'fine' : o.score >= 90 ? 'joy' : o.score >= 78 ? 'proud' : 'fine';
    act = { m, t: 0, k, putt: !!o.putt, ball: o.ball, stay: at.on && home.by && (o.putt || k === 'cup'), set: false }; return MOOD[m][0] * 1000;
  };
  P.hit = () => { hitT = clock; idle = null; still = 0; };
  function start(s) {      // it runs up to the ball, unless it is waiting by the hole already
    const b = act.ball, sc = s.scene3, d = dirs(s.G.aim, s.left), y = sc.height(b.x, b.z); act.set = true; act.d = d; act.y = y; if (act.stay) { act.x = at.x; act.z = at.z; act.run = 0; act.yaw = Math.atan2(cam.position.x - at.x, cam.position.z - at.z); return true; }
    for (const [r, f] of [[.55, .15], [-.55, .15], [.5, -.5], [-.5, -.5], [.9, .5], [0, -.7]]) { const x = b.x + d.rx * r + d.fx * f, z = b.z + d.rz * r + d.fz * f; if (!free(sc, x, z, y) || act.putt && act.k !== 'cup' && Math.hypot(x - sc.pin.x, z - sc.pin.z) < .75) continue; const q = Math.sign(r) || 1; act.x = x; act.z = z; act.fx = x + d.rx * q * 2.3 + d.fx * .5; act.fz = z + d.rz * q * 2.3 + d.fz * .5; act.run = .62; act.yaw = Math.atan2(-d.fx + d.rx * -r * .5, -d.fz + d.rz * -r * .5); at.yaw = Math.atan2(x - act.fx, z - act.fz); at.on = true; to(t => run(act ? act.t * 2.9 : 0), .01); return true; }
    return false;
  }
  /* ---------- the thief ---------- */
  const LEN = 4.1, IN = .85, PICK = 1.25, OUT = 2.75;
  P.play = (c, done) => {
    if (id === 'none' || document.hidden || P.broken || !cat || !cat.mesh || K.ult.active) return false; const s = c.scene3, B = s.bounds, cx = cl(c.x, B.x0 + 14, B.x1 - 14), cz = cl(c.z, B.z0 + 14, B.z1 - 14), sa = Math.atan2(Scenery.SUN.x, Scenery.SUN.z); let best = null;
    for (let i = 0; i < 50 && !best; i++) { const r = i ? 1.3 * Math.sqrt(i) : 0, x = cx + r * Math.cos(i * 2.4), z = cz + r * Math.sin(i * 2.4), y = s.height(x, z); for (let k = 0; k < 8; k++) { const a = sa + .6 + (k & 1 ? -1 : 1) * Math.ceil(k / 2) * .78, sx = Math.sin(a), cz_ = Math.cos(a); if ([[0, 0], [sx * 1.4, cz_ * 1.4], [sx * 2.6, cz_ * 2.6], [cz_ * 1.4, -sx * 1.4], [-cz_ * 1.4, sx * 1.4]].every(([p, q]) => free(s, x + p, z + q, y))) { best = { x, z, a }; break; } } }
    if (!best) return false; const others = CatFace.ids.filter(k => k !== id && CatFace.kindOf(k) === 'cat'); if (kind() !== 'cat') return false; const who = others[Math.random() * others.length | 0]; stop(false); act = null; coat(who); thief = { ...best, who, t: 0, s, done, cue: 0, tar: sun.target.position.clone(), pos: sun.position.clone() }; Sounds.need(['cat-chirp', VOICE[who][0]]); P.on = true; now = null; btn.hidden = false; document.body.classList.add('ulting', 'heist'); return true;
  };
  const btn = document.createElement('div'); btn.id = 'catch'; btn.hidden = true; btn.innerHTML = '<button type="button">Skip</button>'; document.body.append(btn); btn.onclick = e => { e.stopPropagation(); P.skip(); }; addEventListener('keydown', e => { if (P.on && /^(Escape| |Enter)$/.test(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); P.skip(); } }, true);
  function stop(call) { if (!thief) return; const r = thief; thief = null; P.on = false; sun.target.position.copy(r.tar); sun.position.copy(r.pos); sun.target.updateMatrixWorld(); btn.hidden = true; document.body.classList.remove('ulting', 'heist'); if (id !== 'none') coat(id); hide(); key = ''; now = null; if (P.ball) { P.ball.visible = true; } if (call) r.done(); }
  P.skip = () => stop(true); P.stop = () => { stop(false); act = null; key = ''; hide(); };
  const steal = (dt, s) => {
    const r = thief; if (s.busy || s.G.mode !== 'play' || s.scene3 !== r.s) return stop(false); r.t += dt; const q = r.t; if (q >= LEN) return stop(true); P.ball = s.ballM;
    const f = v => { const a = r.a, c = Math.cos(a), n = Math.sin(a); return [r.x + v[0] * c + v[1] * n, r.z - v[0] * n + v[1] * c]; }, bx = f([0, .16]);      // [sideways, towards the camera]
    let p, yaw, o; if (q < IN) { const k = 1 - (1 - q / IN) ** 1.5; p = [mix(-2.9, -.14, k), mix(-1.6, .02, k)]; yaw = mix(Math.atan2(2.76, 1.62), 1.0, ss(.7, 1, k)); o = blend(run(q * 3), Q.crouch(q), ss(.72, 1, q / IN)); o.hd = [.05 + .5 * ss(.7, 1, q / IN), 0, 0]; }
    else if (q < PICK) { p = [-.14, .02]; yaw = 1.0; o = Q.crouch(0); o.hip = [0, .150, -.115]; const k = Math.sin((q - IN) / (PICK - IN) * PI); o.hd = [.5 + .35 * k, 0, 0]; o.nk = [0, -.012 - .045 * k, .012 + .03 * k]; o.jaw = .5 * k; }
    else if (q < OUT) { p = [mix(-.14, 0, ss(PICK, PICK + .3, q)), .02]; const k = ss(PICK, PICK + .35, q); yaw = mix(1.0, .12, k); const g = Q.sit(q); g.hd = [-.03, .22 * Math.sin((q - PICK) * 2.4), .10 * Math.sin((q - PICK) * 2.4)]; g.jaw = .16; o = blend(Q.crouch(0), g, k); }
    else { const e = q - OUT, D = 1.2 * e + 2.6 * e * e, k = ss(0, .28, e); p = [D * .72, .02 - D * .70]; yaw = mix(.12, Math.atan2(.72, -.70), k); o = blend(Q.sit(q), run(e * 3.1), ss(.05, .3, e)); o.jaw = .16; o.hd = [-.12, e < .8 ? -.9 * ss(.2, .4, e) * ss(.8, .6, e) : 0, 0]; o.tl = [.9, 1.5, 0, .3 * Math.sin(e * 9)]; }
    const w = f(p); at.x = w[0]; at.z = w[1]; at.yaw = r.a + yaw; at.on = true; const wide = ss(PICK, PICK + .3, q) * ss(OUT, OUT - .2, q); eye.lid = mix(.7, .30, wide * ss(1.6, 1.9, q) * ss(2.5, 2.3, q)); eye.low = mix(-.8, -.45, wide); eye.pup = mix(.9, .35, wide); put(o, dt, s);
    sun.target.position.copy(cat.root.position); sun.position.copy(cat.root.position).addScaledVector(Scenery.SUN, 40); sun.target.updateMatrixWorld();
    const CUE = [[.05, () => play('cat-chirp', { gain: .5 })], [PICK + .25, () => { const a = 'Cat Burglar', b = `${CatFace.LIST[r.who].name} has your ball`; api.on() ? K.words(a, b, '#ffc83d', 1.7) : P.note && P.note(`${a}! ${b}`); }], [PICK + .75, () => meow(r.who, .55)]]; while (r.cue < CUE.length && q >= CUE[r.cue][0]) CUE[r.cue++][1]();
    if (s.ballM) { const m = s.ballM, z = mix(1.7, 1.25, ss(IN, PICK, q)); m.visible = true; m.scale.setScalar(z); if (q < IN + (PICK - IN) * .55) m.position.set(bx[0], K.height(bx[0], bx[1]) + .0214 * z, bx[1]); else { cat.root.updateMatrixWorld(true); m.position.copy(J.mouth); m.position.y -= .012; m.position.applyMatrix4(cat.root.matrixWorld); } }
    const port = cam.aspect < .8 ? 1.5 : 1, g = ss(OUT, OUT + .7, q), d = mix(mix(2.3, 1.75, ss(.5, 1.6, q)), 2.3, g) * port, side = .35 * Math.sin(q * .5), c = f([side, d]), y0 = K.height(r.x, r.z), tx = f([p[0] * g * .8, 0]); cam.position.set(c[0], Math.max(K.height(c[0], c[1]) + .25, y0 + mix(.75, 1.05, g)), c[1]); cam.lookAt(tx[0], y0 + mix(.33, .25, g), tx[1]);
  };
  /* ---------- every frame ---------- */
  const qv = new V3(), wp = new V3(), mute2 = () => !api.on(); K.METAL = [, [1.5, 1.0, .35], [1.15, 1.25, 1.4], [1.5, .75, .38]]; let shine = 0;
  function put(o, dt, s) {
    if (from) { fade += dt / len; if (fade >= 1) from = null; else o = blend(from, o, ss(0, 1, fade)); } last = o; cat.set(o); const y = K.height(at.x, at.z), h = .25, sx = Math.sin(at.yaw), sz = Math.cos(at.yaw), up = K.height(at.x + sx * h, at.z + sz * h), dn = K.height(at.x - sx * h, at.z - sz * h); cat.root.position.set(at.x, y, at.z); cat.root.rotation.set(-Math.atan2(up - dn, 2 * h) * .9, at.yaw, 0); cat.root.scale.setScalar(S); cat.root.visible = true; dull.visible = true; dull.position.set(at.x, y + .025, at.z); dull.rotation.set(0, at.yaw, 0); dull.scale.set(.62 * big(), 1, .95 * big());
    if (gold && made.includes('+')) { cat.U.uN.value = clock; if (!mute2() && (shine -= dt) < 0) { shine = .22 + .35 * Math.random(); K.grit(1, at.x, y, at.z, (r, a, q) => ({ x: Math.cos(a) * .22, z: Math.sin(a) * .22, y: .1 + .45 * r, vy: .10 + .08 * q, life: .9 + .5 * q, size: .012 + .012 * r, g: 0, drag: .5, kind: 4, c: K.METAL[gold] })); } }
    eye.blink -= dt; if (eye.blink < -.13) eye.blink = 1.6 + 4 * Math.random(); const b = eye.blink < 0 ? Math.sin(-eye.blink / .13 * PI) : 0, U = cat.U; U.uLid.value.set(mix(eye.lid, -.25, b), mix(eye.low, -.28, b)); U.uPup.value += (eye.pup - U.uPup.value) * Math.min(1, dt * 9);
    /* hairs never thinner than about a pixel, or they would sparkle */
    const px = cam.position.distanceTo(cat.root.position) * 2 * Math.tan(cam.fov * .00873) / Math.max(300, innerHeight) / S; U.uFq.value = 420 / Math.pow(2, Math.max(0, Math.ceil(Math.log2(px * 420 * 1.15) * 2) / 2));
  }
  function look(o, x, y, z, dt, k = 1) {      // turn the head to a point, as far as a neck goes
    qv.set(x, y, z); wp.set(at.x, K.height(at.x, at.z) + .33 * S, at.z); const a = wrap(Math.atan2(qv.x - wp.x, qv.z - wp.z) - at.yaw), d = Math.hypot(qv.x - wp.x, qv.z - wp.z), q = 1 - Math.exp(-dt * 7); gaze.y += (cl(a, -1.25, 1.25) * k - gaze.y) * q; gaze.p += (cl(Math.atan2(wp.y - qv.y, d), -.7, .6) * k - gaze.p) * q; o.hd = [o.hd[0] + gaze.p, o.hd[1] + gaze.y, o.hd[2] + gaze.y * .12];
  }
  const IDLE = [[2.6, t => Q.wash(t)], [2.1, t => Q.yawn(t)], [1.8, t => { const o = Q.sit(t); o.ear = [.35 * Math.max(0, Math.sin(t * 14)) * ss(1, .5, t), 0]; return o; }]];
  P.frame = (dt, t, s) => {
    const G = s.G, m = G.mode; dt = Math.min(dt, .1); if (thief) return steal(dt, s); if (id === 'none' || !s.scene3 || m !== 'play' && m !== 'train') { if (at.on) hide(); key = ''; act = null; return; }
    if (!ready(Real.touch ? 2.5 : 4)) return; if (!P.warm) { P.warm = true; Sounds.need([...kind() === 'cat' ? CLIPS : [], VOICE[id][0]]); } coat(id);
    const other = s.busy || Object.keys(api.part).some(n => n !== 'caddie' && (api.part[n].on === true || n !== 'trail' && n !== 'predator' && n !== 'wild' && n !== 'whisper' && n !== 'ghostlight' && api.part[n].active === true)); if (other) { if (at.on) hide(); if (act) act = null; key = ''; return; }
    clock += dt;
    /* the shot is over: up to the ball, and an opinion */
    if (act) {
      if (s.phase !== 'wait') { act = null; hush(); } else {
        if (!act.set && !start(s)) { act = null; hide(); return; } const a = act, M = MOOD[a.m]; a.t += dt; const u = a.t - a.run; let o;
        if (u < 0) { const k = 1 - (1 - a.t / a.run) ** 1.4; at.x = mix(a.fx, a.x, k); at.z = mix(a.fz, a.z, k); o = now(a.t); eye.lid = .66; eye.low = -.8; eye.pup = .7; }
        else { if (!a.go) { a.go = true; to(M[2], a.run ? .16 : .25); if (NOISE[a.m] && kind() !== 'cat') play(VOICE[id][0], { gain: .36, rate: a.m === 'grump' || a.m === 'wet' ? .8 : 1.08 }); else if (NOISE[a.m]) play(NOISE[a.m], { gain: a.m === 'grump' || a.m === 'wet' ? .34 : .5 }); else if (a.m === 'proud') { meow(id, .4); if (kind() === 'cat') purr = play('cat-purr', { gain: .5, loop: true }); } else if (a.m === 'flop' || a.m === 'hide') meow(id, .38); }
          at.x = a.x; at.z = a.z; at.yaw = near(at.yaw, a.yaw + (a.m === 'grump' ? 2.5 * ss(.15, .6, u) : a.m === 'flop' ? .9 : 0), 1 - Math.exp(-dt * 9)); o = M[2](u); if (a.m === 'fine' || a.m === 'proud') look(o, u > .7 && a.k !== 'x' ? cam.position.x : a.ball.x, u > .7 ? cam.position.y - .5 : a.y, u > .7 ? cam.position.z : a.ball.z, dt); eye.lid = LID[a.m] == null ? .66 : LID[a.m]; eye.low = a.m === 'proud' ? -.55 : a.m === 'flop' ? -.3 : -.8; eye.pup = a.m === 'joy' || a.m === 'flip' || a.m === 'wet' ? 1 : .4; if (a.m === 'flop') { const w = ss(.9, 1.0, u) * ss(1.7, 1.6, u); eye.lid = mix(-.25, .5, w); eye.low = mix(-.3, -.7, w); } }
        if (M[1] && (!a.putt || a.k === 'cup') && s.eyeT && s.G.phase === 'wait') { const d = a.d, port = cam.aspect < .8 ? 1.35 : 1, D = (a.stay ? 3.1 : 3.3) * port, hx = a.stay ? a.x : (a.x + a.ball.x) / 2, hz = a.stay ? a.z : (a.z + a.ball.z) / 2; s.eyeT.set(hx - d.fx * D, 0, hz - d.fz * D); s.eyeT.y = Math.max(a.y + 1.25, K.height(s.eyeT.x, s.eyeT.z) + .7); s.lookT.set(hx, a.y + (port > 1 ? .55 : .32), hz); if (!a.stay) { sun.target.position.set(a.x, a.y, a.z); sun.position.copy(sun.target.position).addScaledVector(Scenery.SUN, 40); } }
        return put(o, dt, s);
      }
    }
    if (s.phase === 'wait') { if (!at.on || !now) return; const o = now(clock); look(o, G.ball.x, G.ball.y || 0, G.ball.z, dt); return put(o, dt, s); }
    /* setting up: come along to the new place, sit down, and pass the time */
    const k = [s.scene3.id, s.scene3.n, G.ball.x.toFixed(1), G.ball.z.toFixed(1), G.club && !!G.club.putt, s.left].join();
    if (s.phase === 'address' && k !== key) { key = k; seat(s); if (!home.ok) { hide(); return; } const d = dirs(G.aim, s.left); at.on = true; hush(); at.x = home.x + (home.by ? 0 : d.rx * 1.3 - d.fx * .5); at.z = home.z + (home.by ? 0 : d.rz * 1.3 - d.fz * .5); at.yaw = home.by ? home.yaw : Math.atan2(home.x - at.x, home.z - at.z); from = null; now = null; to(home.by ? sit : t => walk(t * 2.3), .01); at.walk = !home.by; idle = null; next = 5 + 4 * Math.random(); still = 0; hitT = -1; eye.blink = 1; }
    const flying = s.phase === 'flight', live = s.live, sw = s.swing, putt = !!(G.club && G.club.putt); let o;
    /* turning the aim of a putt: it moves over when it would now be in the way */
    if (putt && s.phase === 'address' && Math.abs(wrap(home.aim - G.aim)) > .004) { home.aim = G.aim; if (!home.ok || Cats.inWay(home.x, home.z, s.eyeT, G.ball, s.scene3.pin, G.aim)) { const was = at.on; seat(s); if (!home.ok) { hide(); return; } if (was) { at.walk = true; idle = null; at.nap = false; to(t => walk(t * 2.3), .2); } else { at.on = true; at.walk = false; at.x = home.x; at.z = home.z; at.yaw = home.yaw; from = null; to(sit, .01); } } }
    if (!at.on) return;
    /* a rolling putt that comes its way: it makes room */
    if (putt && flying && live && !at.walk) { const dx = home.x - live.x, dz = home.z - live.z, D = Math.hypot(dx, dz), v = Math.hypot(live.vx, live.vz) || 1, nx = -live.vz / v, nz = live.vx / v, q = dx * nx + dz * nz < 0 ? -1 : 1; if (D < .95) { const st = Math.min(.95 - D, 2.6 * dt), x = home.x + nx * q * st, z = home.z + nz * q * st; if (s.scene3.surface(x, z) !== 4) { home.x = x; home.z = z; at.x = x; at.z = z; } } }
    if (at.walk) { const dx = home.x - at.x, dz = home.z - at.z, D = Math.hypot(dx, dz), st = 1.25 * dt; if (D <= st || flying) { at.x = home.x; at.z = home.z; at.walk = false; to(sit, .35); } else { at.x += dx / D * st; at.z += dz / D * st; at.yaw = near(at.yaw, Math.atan2(dx, dz), .3); } o = now(clock); eye.pup = .5; eye.lid = .66; eye.low = -.8; return put(o, dt, s); }
    at.yaw = near(at.yaw, home.yaw, 1 - Math.exp(-dt * 6)); if (flying && G.flyT > 1.1 && !home.by) { hide(); key = ''; return; }
    const awake = flying || sw && Math.abs(sw.th || 0) > 12; if (awake) { still = 0; if (idle || at.nap) { idle = null; at.nap = false; to(sit, .22); } } else { still += dt; next -= dt; if (idle && (idle.t += dt) > idle.d) { idle = null; to(sit, .35); } if (!idle && !at.nap && still > 32) { at.nap = true; to(q => Q.loaf(q), .8); } else if (!idle && !at.nap && next < 0) { const [d, f] = IDLE[Math.random() * IDLE.length | 0]; idle = { d, t: 0 }; const c0 = clock; to(q => f(q - c0), .35); next = d + 6 + 7 * Math.random(); } }
    if (flying && hitT >= 0 && !at.up && !home.by) { at.up = true; to(Q.stand, .25); } if (!flying) { if (at.up) to(sit, .3); at.up = false; }
    o = now(clock); eye.lid = at.nap ? -.2 : awake ? .85 : .62; eye.low = at.nap ? -.24 : -.8; eye.pup = awake ? 1 : .42;
    if (!idle && !at.nap) { const b = flying && live ? live : G.ball, c = Math.floor(clock / 3.1) % 4 === 2 && !awake; c ? look(o, cam.position.x, cam.position.y, cam.position.z, dt) : look(o, b.x, (b.y || 0) + .02, b.z, dt); } else { gaze.y *= 1 - Math.min(1, dt * 5); gaze.p *= 1 - Math.min(1, dt * 5); }
    put(o, dt, s);
  };
  P.rests = (a, b) => { const on = !!(cat && cat.root.visible && dull.visible && (!act || !act.up)); if (!on) return a.w = b.w = 0; const x = at.x, z = at.z, f = Math.sin(at.yaw), g = Math.cos(at.yaw); a.set(x - f * .05 * S, z - g * .05 * S, .30 * S, .62); b.set(x + f * .10 * S, z + g * .10 * S, .17 * S, .55); };
  P.state = () => ({ on: at.on, act: act && act.m, home, at, thief: !!thief, id }); return P;
});
