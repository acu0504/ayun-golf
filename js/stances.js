/* How to stand and hold the phone or controller for each kind of swing: full swing, chip and putt.
   A figure built here (not one of the game's golfers) makes the swing over and over, from the front like a mirror and from the target's side.
   Stance.view(box, {kind, pad, left, busy}) the moving picture, in any element. busy() true: stand still, a real swing is being read. Answers {end()}
   Stance.words(kind, pad, left)             [name, three short instructions]
   Stance.open({sheet, pad, left, kind, any, swap, done})   the screen with all three */
const Stance = (() => {
  const T = THREE, RAD = Math.PI / 180, LIME = '#c8f07a', PAPER = '#fffdf6', RED = '#d8202c', clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => t * t * (3 - 2 * t);
  /* tilt: how steeply it points down, cm: how far away the ball then is, both as the game itself works them out in stand() with hands 78 cm up.
     foot: half the stance, bend: from the hips, arm and hinge: how far back the arms turn and the wrists fold, all in degrees */
  const KIND = {
    full: { name: 'Full swing', tilt: 56, cm: 50, foot: .21, bend: 25, z: -.24, arm: 122, hinge: 88, turn: 80, lean: 0, bt: 1.05, dt: .3, stop: .22 },
    chip: { name: 'Chip', tilt: 61, cm: 45, foot: .085, bend: 28, z: -.25, arm: 42, hinge: 14, turn: 24, lean: .045, bt: .7, dt: .36, stop: .08 },
    putt: { name: 'Putt', tilt: 65, cm: 35, foot: .16, bend: 40, z: -.3, arm: 17, hinge: 0, turn: 13, lean: 0, bt: .8, dt: .42, stop: .04 }
  }, ORDER = ['full', 'chip', 'putt'], UP = .78;

  function words(kind, pad, left) {
    const to = left ? 'right' : 'left', own = left ? 'left' : 'right', end = pad ? 'far handle' : 'top edge', K = KIND[kind];
    const grip = pad ? `Hold only the ${own} handle, in both hands, with the buttons facing ${to}, at the target.` : `Hold the bottom half in both hands, with the screen facing ${to}, at the target.`;
    return [K.name, {
      full: [grip, `Feet as wide as your shoulders. Point the ${end} down at a ball about ${K.cm} cm away.`, 'Turn back until your hands are up by your shoulder, then swing through.'],
      chip: [`Same grip, ${pad ? 'buttons' : 'screen'} facing ${to}.`, `Feet close together, a bit more weight on your ${to} foot. The ball is nearer, about ${K.cm} cm away.`, 'Take your hands back only to your waist, then go softly through.'],
      putt: [`Same grip, ${pad ? 'buttons' : 'screen'} facing ${to}.`, `Bend more, so your eyes are over the ball. The ${end} points more steeply down, about ${K.cm} cm away.`, 'Rock your shoulders like a clock\'s pendulum. Keep your wrists still.']
    }[kind]];
  }

  /* where the swing is at t seconds: k from 1 (furthest back) through 0 (the ball) to -1 (furthest through) */
  function beat(K, t) {
    const A = .9, B = A + K.bt, C = B + K.stop, D = C + K.dt, E = D + K.dt * 1.5, F = E + .8, G = F + .6; t %= G + .2;
    if (t < A) return 0; if (t < B) return ease((t - A) / K.bt); if (t < C) return 1; if (t < D) { const u = (t - C) / K.dt; return K === KIND.putt ? Math.cos(u * Math.PI / 2) : 1 - u ** 1.8; }
    if (t < E) { const u = (t - D) / (E - D); return -(1 - (1 - u) ** 2); } if (t < F) return -1; return -1 + ease(clamp((t - F) / .6, 0, 1));
  }

  function view(box, o) {
    const pad = !!o.pad, left = !!o.left, side = left ? 1 : -1; let kind = o.kind || 'full', K = KIND[kind], raf = 0, t = 0, last = 0, over = false, W = 0, H = 0;
    const gl = document.createElement('canvas'), cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.setAttribute('role', 'img'); box.classList.add('stv'); box.prepend(cv);
    let R; try { R = new T.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: true }); } catch (e) { box.hidden = true; return { end() { }, set kind(k) { }, step() { } }; }
    const S = new T.Scene(); S.background = new T.Color('#bfe0f0'); S.fog = new T.Fog('#bfe0f0', 8, 26); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
    const sun = new T.DirectionalLight('#fff1d6', 2.4); sun.position.set(-side * 1.2, 3.4, -1.6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: .5, far: 8 }); sun.shadow.normalBias = .02; S.add(sun, new T.HemisphereLight('#e6f3ff', '#5f8f4a', 2.2));
    const ph = (color, q = {}) => new T.MeshPhongMaterial(Object.assign({ color, shininess: 12, specular: '#222' }, q)), put = (p, geo, mat, x = 0, y = 0, z = 0, cast = true) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; p.add(m); return m; };
    const gc = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), q = gc.getContext('2d'); q.fillStyle = '#4b9a3d'; q.fillRect(0, 0, 256, 256); q.fillStyle = '#55a445'; q.fillRect(0, 0, 256, 128); for (let i = 0; i < 3000; i++) { q.fillStyle = i % 2 ? 'rgba(20,70,20,.13)' : 'rgba(190,230,120,.11)'; q.fillRect(Math.random() * 256, Math.random() * 256, 2, 1); }
    const gt = new T.CanvasTexture(gc); gt.colorSpace = T.SRGBColorSpace; gt.wrapS = gt.wrapT = T.RepeatWrapping; gt.repeat.set(26, 26); gt.anisotropy = 4; put(S, new T.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ map: gt }), 0, 0, 0, false).receiveShadow = true;
    const ball = put(S, new T.SphereGeometry(.034, 20, 14), ph('#ffffff', { emissive: '#555' }));
    /* the figure: limbs are rods between joints, so any pose can be drawn from where the joints are */
    const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), up = V3(0, 1, 0), shirt = ph(RED), pants = ph('#26323c'), skin = ph('#c98f68'), white = ph('#f4f4ef');
    const limb = (r1, r2, mat) => { const m = put(S, new T.CylinderGeometry(r2, r1, 1, 16), mat), a = put(S, new T.SphereGeometry(r1, 14, 10), mat), b = put(S, new T.SphereGeometry(r2, 14, 10), mat); return (p, q) => { m.position.copy(p).add(q).multiplyScalar(.5); m.scale.y = Math.max(.01, p.distanceTo(q)); m.quaternion.setFromUnitVectors(up, V3().subVectors(q, p).normalize()); a.position.copy(p); b.position.copy(q); }; };
    const thigh = [0, 1].map(() => limb(.082, .06, pants)), shin = [0, 1].map(() => limb(.06, .046, pants)), arm = [0, 1].map(() => limb(.052, .042, shirt)), fore = [0, 1].map(() => limb(.042, .033, shirt)), neck = limb(.05, .048, skin);
    const trunk = new T.Group(), hips = new T.Group(), head = new T.Group(); S.add(trunk, hips, head);
    { const pts = [[0, -.05], [.1, -.04], [.135, .02], [.128, .14], [.142, .3], [.16, .4], [.14, .465], [.07, .5], [0, .505]].map(([x, y]) => new T.Vector2(x, y)), m = put(trunk, new T.LatheGeometry(pts, 24), shirt); m.scale.set(1.22, 1, .8); }
    { const m = put(hips, new T.SphereGeometry(.15, 20, 14), pants); m.scale.set(1.08, .82, .88); const b = put(hips, new T.CylinderGeometry(.137, .142, .035, 24), ph('#14181b'), 0, .08, 0); b.scale.set(1.2, 1, .82); }
    put(head, new T.SphereGeometry(.1, 24, 18), skin).scale.set(.84, 1.15, .96); put(head, new T.SphereGeometry(.107, 24, 14, 0, 6.29, 0, 1.4), white, 0, .022, .004); put(head, new T.CylinderGeometry(.088, .092, .012, 20), white, 0, .032, -.085).scale.set(.92, 1, .9);
    const shoe = [0, 1].map(() => { const m = put(S, new T.CapsuleGeometry(.044, .15, 4, 12).rotateX(Math.PI / 2), white); m.scale.y = .8; return m; });
    /* the club: the device, and a faint line from it to the ball */
    const club = new T.Group(), dev = new T.Group(); S.add(club); club.add(dev); dev.rotation.y = side * Math.PI / 2; const end = Grip.device(dev, pad, side, ph, put), X = V3(1, 0, 0);

    const J = {}, m4 = new T.Matrix4(), turnY = new T.Quaternion();
    /* two joints and the length of both bones: where the elbow or knee goes, bent towards the hint */
    function bend(a, b, l1, l2, hint) { const d = V3().subVectors(b, a), l = clamp(d.length(), .05, l1 + l2 - .001); d.normalize(); const x = (l1 * l1 - l2 * l2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), n = hint.clone().addScaledVector(d, -hint.dot(d)).normalize(); return a.clone().addScaledVector(d, x).addScaledVector(n, h); }
    function place(k) {
      const b = K.bend * RAD, spine = V3(0, Math.cos(b), -Math.sin(b)), lean = side * K.lean, hip = V3(lean, .9, .2), top = hip.clone().addScaledVector(spine, .47), back = k > 0 ? 1 : 0, away = -side;
      const phi = -away * K.turn * k * RAD, turn = new T.Quaternion().setFromAxisAngle(spine, -phi), half = new T.Quaternion().setFromAxisAngle(up, -phi * (k < 0 && kind === 'full' ? .75 : .42));
      const tilt = K.tilt * RAD, h0 = V3(lean * .6, UP, K.z), d0 = V3(0, -Math.sin(tilt), -Math.cos(tilt)), n = V3().crossVectors(V3().subVectors(h0, top), X).normalize();
      const s = V3().crossVectors(n, V3().subVectors(h0, top)).dot(X) * away > 0 ? 1 : -1, A = s * K.arm * k * (k < 0 && kind === 'full' ? .95 : 1) * RAD, hin = s * K.hinge * (k > 0 ? Math.min(1, k * 1.05) : k * .9) * RAD, Q = new T.Quaternion().setFromAxisAngle(n, A), Q2 = new T.Quaternion().setFromAxisAngle(n, A + hin);
      const hand = V3().subVectors(h0, top).applyQuaternion(Q).add(top), dir = d0.clone().applyQuaternion(Q2);
      const sh = [-1, 1].map(i => V3(i * .185, -.035, 0).applyQuaternion(turn).add(top)), hp = [-1, 1].map(i => V3(i * .085, -.03, 0).applyQuaternion(half).add(hip)), lead = side < 0 ? 0 : 1;
      { const d = V3().subVectors(hand, sh[lead]), l = d.length(); if (l > .66) hand.copy(sh[lead]).addScaledVector(d, .66 / l); }      // the straight arm says how far the hands can be
      trunk.position.copy(hip); m4.makeBasis(X.clone().applyQuaternion(turn), spine, V3().crossVectors(X.clone().applyQuaternion(turn), spine)); trunk.quaternion.setFromRotationMatrix(m4); hips.position.copy(hip); hips.quaternion.copy(half);
      const hd = top.clone().addScaledVector(V3(0, Math.cos(b * 1.15), -Math.sin(b * 1.15)), .2); neck(top.clone().addScaledVector(spine, -.02), hd.clone().addScaledVector(spine, -.05)); head.position.copy(hd); const look = k < 0 ? k * (kind === 'full' ? 65 : kind === 'chip' ? 25 : 0) * -side * RAD : 0; head.quaternion.setFromAxisAngle(up, look).multiply(turnY.setFromAxisAngle(X, -(K.bend + 12) * (k < 0 && kind === 'full' ? 1 + k * .7 : 1) * RAD));
      for (const i of [0, 1]) {
        const e = i ? 1 : -1, foot = V3(e * K.foot, .075, .16), ft = i === lead ? .28 : .08; const kn = bend(hp[i], foot, .44, .42, V3(e * .15, 0, -1)); thigh[i](hp[i], kn); shin[i](kn, foot); shoe[i].position.set(foot.x + e * ft * .06, .04, foot.z - .07); shoe[i].rotation.y = -e * ft;
        const el = bend(sh[i], hand, .33, .335, V3(e * .5, -1, .35)); arm[i](sh[i], el); fore[i](el, hand);
      }
      club.position.copy(hand); const Y = dir, x = X.clone().applyQuaternion(Q2), z = V3().crossVectors(x, Y).normalize(); m4.makeBasis(x, Y, z); club.quaternion.setFromRotationMatrix(m4);
      J.hand = hand; J.dir = dir; J.tip = hand.clone().addScaledVector(dir, end); J.reach = UP / Math.sin(tilt); return J;
    }
    let trail = [], thru = [];
    function set(k) {
      kind = k; K = KIND[k]; t = 0; ball.position.set(side * K.lean * .6, .034, K.z - UP / Math.tan(K.tilt * RAD));
      trail = []; thru = []; for (let i = 0; i <= 30; i++) { trail.push(place(i / 30).tip.clone()); thru.push(place(-i / 30).tip.clone()); } place(0);
    }
    const F = new T.PerspectiveCamera(30, 1, .1, 60), D = new T.PerspectiveCamera(27, 1, .1, 60);
    function shot(cam, x, w, h, flip) {
      cam.aspect = w / h; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const r = Math.min(2, devicePixelRatio || 1); R.setPixelRatio(1); R.setSize(Math.round(w * r), Math.round(h * r), false); R.render(S, cam);
      g.save(); g.beginPath(); g.rect(x, 0, w, h); g.clip(); g.translate(x, 0); if (flip) { g.translate(w, 0); g.scale(-1, 1); } g.drawImage(gl, 0, 0, w, h); const at = p => { const v = p.clone().project(cam); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; }; draw(at, w, h, flip, cam); g.restore();
    }
    const path = (l, at, c, wd, dash) => { g.beginPath(); for (const p of l) g.lineTo(...at(p)); g.strokeStyle = c; g.lineWidth = wd; g.setLineDash(dash || []); g.lineCap = g.lineJoin = 'round'; g.stroke(); g.setLineDash([]); };
    /* the flag: on the player's own target side, as everything here is a mirror */
    function target(w, h) { const x = left ? w - 14 : 14, y = h - 26, q = clamp(h * .16, 22, 40), d = left ? -1 : 1; g.save(); g.translate(w, 0); g.scale(-1, 1); g.strokeStyle = PAPER; g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - q); g.stroke(); g.fillStyle = RED; g.beginPath(); g.moveTo(x, y - q); g.lineTo(x + d * q * .5, y - q * .78); g.lineTo(x, y - q * .56); g.fill(); g.fillStyle = PAPER; g.font = '750 13px Archivo,sans-serif'; g.textAlign = left ? 'right' : 'left'; g.shadowColor = 'rgba(9,38,29,.9)'; g.shadowBlur = 4; g.fillText('Target', left ? w - 8 : 8, h - 10); g.restore(); }
    function draw(at, w, h, flip, cam) {
      if (cam === F) target(w, h);
      if (cam === F) { path(thru, at, 'rgba(255,253,246,.75)', 2.5, [1, 7]); path(trail, at, LIME, 4); const a = at(trail[30]), b = at(trail[27]), l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, ux = (a[0] - b[0]) / l, uy = (a[1] - b[1]) / l, z = kind === 'putt' ? 8 : 11; g.fillStyle = LIME; g.beginPath(); g.moveTo(a[0] + ux * z, a[1] + uy * z); g.lineTo(a[0] - uy * z * .7, a[1] + ux * z * .7); g.lineTo(a[0] + uy * z * .7, a[1] - ux * z * .7); g.fill(); }
      else {
        const p = at(J.tip), q = at(ball.position), y = Math.min(h - 24, Math.max(...[V3(0, 0, K.z), V3(ball.position.x, 0, ball.position.z)].map(v => at(v)[1])) + 12); if (shown < .06) path([J.tip, ball.position], at, LIME, 3, [1, 7]);
        const a = at(V3(ball.position.x, 0, K.z))[0], b = q[0]; g.strokeStyle = PAPER; g.lineWidth = 2; g.beginPath(); g.moveTo(a, y - 5); g.lineTo(a, y + 5); g.moveTo(a, y); g.lineTo(b, y); g.moveTo(b, y - 5); g.lineTo(b, y + 5); g.stroke(); g.save(); g.translate((a + b) / 2, y + 17); if (flip) g.scale(-1, 1); g.font = '750 14px Archivo,sans-serif'; g.textAlign = 'center'; g.fillStyle = PAPER; g.shadowColor = 'rgba(9,38,29,.9)'; g.shadowBlur = 4; g.fillText(`${K.cm} cm`, 0, 0); g.restore();
      }
    }
    let shown = 0; const tags = [0, 1].map(() => box.appendChild(document.createElement('i')));
    function paint() {
      const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width), h = Math.round(r.height); if (!w || !h) return; if (w !== W || h !== H || cv.width !== Math.round(w * d)) { W = w; H = h; cv.width = Math.round(w * d); cv.height = Math.round(h * d); } g.setTransform(d, 0, 0, d, 0, 0);
      const k = calm ? 0 : beat(K, t); shown = Math.abs(k); place(k); const a = Math.round(W * .54), hi = kind === 'full' ? 1.02 : .86, fit = kind === 'full' ? 2.4 : 2.3, far = (c, asp, wide) => Math.max(fit, wide / asp) / 2 / Math.tan(c.fov / 2 * RAD);
      F.position.set(0, hi + .25, -far(F, a / H, kind === 'full' ? 2.1 : 1.5) - .2); F.lookAt(0, hi - .12, 0); D.position.set(side * (far(D, (W - a) / H, 1.35) + .1), hi + .2, -.2); D.lookAt(0, hi - .12, -.2);
      shot(F, 0, a - 1, H, true); shot(D, a + 1, W - a - 1, H, false); tags[0].textContent = 'Copy this, like a mirror'; tags[1].textContent = 'From the target'; tags[1].style.left = a + 7 + 'px';
    }
    const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    function step(dt) { if (!cv.isConnected) return stop(); t += dt; paint(); }
    function frame(ms) { if (over) return; raf = requestAnimationFrame(frame); if (ms - last < 30 || o.busy && o.busy()) return; const dt = clamp((ms - last) / 1000, 0, .1); last = ms; step(dt); }
    function stop() { if (over) return; over = true; cancelAnimationFrame(raf); S.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } }); R.dispose(); R.forceContextLoss(); }
    set(kind); cv.setAttribute('aria-label', `A golfer making a ${K.name.toLowerCase()} with a ${pad ? 'controller' : 'phone'}`); raf = requestAnimationFrame(frame);
    return { end: stop, step, set, get t() { return t; }, set t(v) { t = v; } };
  }

  /* o: sheet, pad, left, kind, any (true: any hold counts as square), swap(pad, kind) to show the other device, done(). only: just this kind, the first time it comes up */
  function open(o) {
    let kind = o.kind || 'full', v = null; const li = () => words(kind, o.pad, o.left)[1].map(x => `<li>${x}</li>`).join('');
    o.sheet(`<div class="stq"><div class="stq-t"><h2 tabindex="-1" autofocus>${o.only ? `Your first ${kind} with ${o.pad ? 'the controller' : 'the phone'}` : 'Your hold for each shot'}</h2>${o.only ? '' : `<div class="set gk"><div>${ORDER.map(k => `<button data-a="kind" data-k="${k}">${KIND[k].name}</button>`).join('')}</div></div>`}</div><div class="stq-p"></div><div class="stq-w"><ol>${li()}</ol>${o.only ? '' : `<p>${o.any ? 'Any hold at the beep counts as square.' : 'Hold it square until the beep.'}</p>`}<div class="row">${o.swap && !o.only ? `<button class="btn" data-a="swap">${o.pad ? 'With a phone' : 'With a PS5 or PS4'}</button>` : ''}<button class="btn hot" data-a="next">Got it</button></div></div></div>`,
      { kind(b) { kind = b.dataset.k; v.set(kind); mark(); document.querySelector('.stq ol').innerHTML = li(); }, swap() { v.end(); o.swap(!o.pad, kind); }, next() { v.end(); o.done(); } }, true);
    const mark = () => document.querySelectorAll('.stq .gk button').forEach(b => { b.classList.toggle('on', b.dataset.k === kind); b.setAttribute('aria-pressed', b.dataset.k === kind); }); mark();
    now = v = view(document.querySelector('.stq-p'), { kind, pad: o.pad, left: o.left });
  }
  let now = null;
  return { view, words, open, KIND, ORDER, get now() { return now; } };
})();
