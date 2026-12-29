/* How to hold the phone or controller as a club: a picture that turns as yours does, and the small face dial used on the course. */
const Grip = (() => {
  const T = THREE, RAD = Math.PI / 180, LIME = '#c8f07a', AMBER = '#ffc53d', HOT = '#ff5a5f', SQUARE = 4.5;
  const hue = a => (a = Math.abs(a)) < SQUARE ? LIME : a < 15 ? AMBER : HOT;
  const word = a => Math.abs(a) < SQUARE ? 'Square' : `${Math.round(Math.abs(a))}° ${a > 0 ? 'open' : 'shut'}`;
  /* what the game would do with this face and an otherwise perfect swing */
  const ball = (a, left, show = .7) => Swing.flight({ turn: a * (left ? -1 : 1), path: 0, z: 0, arc: 100, parts: { plane: 100, match: 100, tempo: 100, release: 100 } }, { show, strike: 1 }, left);

  /* seen from above with the target at the top. a: degrees open, negative is shut */
  function dial(g, x, y, r, a, left, note) {
    const t = a * (left ? -1 : 1) * RAD, c = hue(a), s = left ? -1 : 1; g.save(); g.translate(x, y); g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = 'rgba(255,253,246,.6)'; g.lineWidth = 2; g.setLineDash([2, 7]); g.beginPath(); g.moveTo(0, -r * .2); g.lineTo(0, -r); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.moveTo(0, -r); g.lineTo(0, -r * 1.3); g.strokeStyle = '#fffdf6'; g.stroke(); g.beginPath(); g.moveTo(0, -r * 1.3); g.lineTo(r * .24, -r * 1.2); g.lineTo(0, -r * 1.1); g.fillStyle = '#d8202c'; g.fill();
    g.save(); g.rotate(t); g.strokeStyle = g.fillStyle = c; g.lineWidth = Math.max(4, r * .09); g.beginPath(); g.moveTo(0, -r * .2); g.lineTo(0, -r * .74); g.stroke(); g.beginPath(); g.moveTo(0, -r * .98); g.lineTo(r * .15, -r * .7); g.lineTo(-r * .15, -r * .7); g.fill();
    g.beginPath(); g.moveTo(-s * r * .3, r * .3); g.lineTo(-s * r * .56, r * .5); g.strokeStyle = 'rgba(255,253,246,.5)'; g.lineWidth = r * .07; g.stroke();
    g.beginPath(); g.moveTo(-s * r * .36, r * .13); g.lineTo(s * r * .4, r * .13); g.lineTo(s * r * .46, r * .34); g.quadraticCurveTo(s * r * .1, r * .46, -s * r * .36, r * .31); g.closePath(); g.fillStyle = '#cfd8d3'; g.fill(); g.beginPath(); g.moveTo(-s * r * .36, r * .13); g.lineTo(s * r * .4, r * .13); g.strokeStyle = c; g.lineWidth = Math.max(3, r * .07); g.stroke(); g.restore();
    g.beginPath(); g.arc(0, 0, r * .1, 0, 7); g.fillStyle = '#fff'; g.fill();
    g.textAlign = 'center'; g.fillStyle = c; g.font = `800 ${Math.round(Math.max(17, r * .32))}px Archivo,sans-serif`; g.fillText(word(a), 0, r * 1.04); g.fillStyle = 'rgba(255,253,246,.8)'; g.font = '600 13px Archivo,sans-serif'; g.fillText(note || ball(a, left).shape, 0, r * 1.04 + 18); g.restore();
  }

  /* the club head beside the ball, seen from above with the target at the top. a: degrees open or null, d: centimetres from the ball or null,
     hit: what happened at the ball, once it has been hit */
  function near(g, W, H, { a, d, left, hit, note, stand }) {
    const s = left ? -1 : 1, c = a == null ? '#cfd8d3' : hue(a), z = Math.min(W / 116, H / 138), x = W / 2 + s * 8 * z, y = 45 * z, floor = H - 49 * z; g.clearRect(0, 0, W, H); g.fillStyle = '#0d3b2e'; g.fillRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = 'rgba(255,253,246,.6)'; g.lineWidth = 1.6 * z; g.setLineDash([1.5 * z, 5 * z]); g.beginPath(); g.moveTo(x, floor); g.lineTo(x, 15 * z); g.stroke(); g.setLineDash([]); g.beginPath(); g.moveTo(x, 6 * z); g.lineTo(x, 19 * z); g.strokeStyle = '#fffdf6'; g.stroke(); g.beginPath(); g.moveTo(x, 5 * z); g.lineTo(x + 9 * z, 8.5 * z); g.lineTo(x, 12 * z); g.fillStyle = '#d8202c'; g.fill();
    const gap = 7 * z + (d == null ? 0 : Math.max(0, floor - y - 27 * z) * (1 - Math.exp(-Math.max(0, d - 2) / 45))); g.save(); g.translate(x, y + (hit ? 5.5 * z : gap)); g.rotate((a || 0) * s * RAD);
    if (a != null) { g.strokeStyle = g.fillStyle = c; g.lineWidth = 2.6 * z; g.beginPath(); g.moveTo(0, -8 * z); g.lineTo(0, -30 * z); g.stroke(); g.beginPath(); g.moveTo(0, -38 * z); g.lineTo(5 * z, -28 * z); g.lineTo(-5 * z, -28 * z); g.fill(); }
    g.beginPath(); g.moveTo(-s * 13 * z, 5 * z); g.lineTo(-s * 40 * z, 17 * z); g.strokeStyle = 'rgba(255,253,246,.55)'; g.lineWidth = 3 * z; g.stroke();
    g.beginPath(); g.moveTo(-s * 14 * z, 0); g.lineTo(s * 15 * z, 0); g.lineTo(s * 17 * z, 8 * z); g.quadraticCurveTo(s * 4 * z, 13 * z, -s * 14 * z, 7 * z); g.closePath(); g.fillStyle = '#cfd8d3'; g.fill(); g.beginPath(); g.moveTo(-s * 14 * z, 0); g.lineTo(s * 15 * z, 0); g.strokeStyle = c; g.lineWidth = 3.4 * z; g.stroke(); g.restore();
    g.beginPath(); g.arc(x, y, 4.6 * z, 0, 7); g.fillStyle = '#fff'; g.fill();
    const line = (t, px, yy, col, w) => { g.font = `${w} ${px * z}px Archivo,sans-serif`; const m = g.measureText(t).width; if (m > W - 8 * z) g.font = `${w} ${px * z * (W - 8 * z) / m}px Archivo,sans-serif`; g.fillStyle = col; g.fillText(t, W / 2, yy); }; g.textAlign = 'center';
    line(a == null ? hit ? 'Hit' : 'Your club' : word(a), 18, H - 31 * z, c, 800); line(hit || stand || (d == null ? note || '' : d < 4 ? 'at the ball' : d < 100 ? `${d < 20 ? Math.round(d) : Math.round(d / 5) * 5} cm from ball` : `${(d / 100).toFixed(1)} m from ball`), 13.5, H - 16 * z, '#fffdf6', 700); line('estimate', 9.5, H - 5 * z, 'rgba(255,253,246,.7)', 600);
  }

  const rods = put => (p, a, b, r, mat) => { const u = new T.Vector3(...a), v = new T.Vector3(...b), l = u.distanceTo(v), m = put(p, new T.CapsuleGeometry(r, l, 5, 12), mat); m.position.copy(u).add(v).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.sub(u).normalize()); return m; };
  /* the phone or controller with the hands round it, club end along +y, its front along +z. Answers how far the club end sticks out */
  function device(dev, pad, side, ph, put) {
    const rod = rods(put);
    const edge = ph('#e3202e', { emissive: '#8a0c16' }), dark = ph('#1a2024'), skin = ph('#c98f68', { shininess: 12 });
    const slab = (w, h, d, r) => { const s = new T.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -d / 2); };
    let end;
    if (!pad) {
      const w = .17, h = .34, d = .02; end = h / 2 + .05; put(dev, slab(w, h, d, .026), dark, 0, .05); const sc = Object.assign(document.createElement('canvas'), { width: 128, height: 256 }), q = sc.getContext('2d'); q.fillStyle = '#0d3b2e'; q.fillRect(0, 0, 128, 256); q.strokeStyle = LIME; q.lineWidth = 7; q.beginPath(); q.arc(64, 104, 36, -2.2, 3.6); q.stroke(); q.fillStyle = '#fffdf6'; q.beginPath(); q.moveTo(64, 12); q.lineTo(82, 38); q.lineTo(46, 38); q.fill();
      const st = new T.CanvasTexture(sc); st.colorSpace = T.SRGBColorSpace; put(dev, new T.PlaneGeometry(w - .014, h - .016), new T.MeshBasicMaterial({ map: st }), 0, .05, d / 2 + .0045, false); put(dev, slab(w + .02, h + .02, d - .004, .03), edge, 0, .05);
      for (const k of [-1, 1]) { rod(dev, [k * .088, -.1, -.022], [k * .092, -.005 + (k === side ? .045 : 0), -.022], .032, skin); rod(dev, [k * .092, -.06, .012], [k * .036, .0 + (k === side ? .045 : 0), .03], .0165, skin); }
    } else {
      // one handle in your hands, the rest sticking out like a club: buttons look at the target, triggers look up at you
      const white = ph('#eef1f4'), s = new T.Shape(); end = .345; s.moveTo(-.1, .09); s.bezierCurveTo(-.06, .1, .06, .1, .1, .09); s.bezierCurveTo(.16, .085, .175, .03, .178, -.03); s.bezierCurveTo(.182, -.1, .175, -.165, .145, -.168); s.bezierCurveTo(.11, -.17, .1, -.075, .062, -.058); s.lineTo(-.062, -.058); s.bezierCurveTo(-.1, -.075, -.11, -.17, -.145, -.168); s.bezierCurveTo(-.175, -.165, -.182, -.1, -.178, -.03); s.bezierCurveTo(-.175, .03, -.16, .085, -.1, .09);
      const body = new T.Group(); body.rotation.z = side * Math.PI / 2; body.position.set(-side * .08, .15, 0); dev.add(body); put(body, new T.ExtrudeGeometry(s, { depth: .034, bevelEnabled: true, bevelSize: .012, bevelThickness: .014, bevelSegments: 4, curveSegments: 14 }).translate(0, 0, -.017), white); const top = .033;
      put(body, slab(.12, .062, .006, .012), edge, 0, .048, top); for (const k of [-1, 1]) { put(body, new T.CylinderGeometry(.025, .029, .016, 24).rotateX(Math.PI / 2), dark, k * .055, -.022, top + .004); put(body, new T.CylinderGeometry(.021, .018, .012, 24).rotateX(Math.PI / 2), ph('#30383e'), k * .055, -.022, top + .017); put(body, new T.BoxGeometry(.055, .022, .034), dark, k * .11, .1, -.004); }
      put(body, new T.BoxGeometry(.044, .015, .01), ph('#59646c'), -.118, .034, top); put(body, new T.BoxGeometry(.015, .044, .01), ph('#59646c'), -.118, .034, top); [['#3fb68b', 0, .021], ['#e0483e', .021, 0], ['#5d8fe0', 0, -.021], ['#d77fb4', -.021, 0]].forEach(([c, x, y]) => put(body, new T.CylinderGeometry(.0088, .0088, .01, 16).rotateX(Math.PI / 2), ph(c, { emissive: c, emissiveIntensity: .25 }), .118 + x, .034 + y, top + .002));
      const hx = 0; for (const [y, k] of [[.0, -side], [-.07, side]]) { rod(dev, [hx - .04, y, -.028], [hx + .04, y, -.028], .034, skin); rod(dev, [hx + k * .05, y - .012, .004], [hx + k * .012, y + .035, .044], .0165, skin); }
    }
    return end;
  }
  /* ---- two pictures of one scene: from the side, to show it pointing down like a club, and looking down at your own hands, to show the face ---- */
  const TILT = 57, REACH = 1.07, HANDS = new T.Vector3(0, REACH * Math.sin(TILT * RAD) + .03, -.3);
  function scene(cv, pad, left) {
    let R; try { R = new T.WebGLRenderer({ canvas: cv, antialias: true }); } catch (e) { return null; }
    const S = new T.Scene(), C = new T.PerspectiveCamera(46, 1, .05, 60), D = new T.PerspectiveCamera(34, 1, .05, 60), M = new T.PerspectiveCamera(34, 1, .05, 60), side = left ? 1 : -1, SKY = new T.Color('#bfe0f0'), TURF = new T.Color('#3f8a37'); S.fog = new T.Fog('#bfe0f0', 7, 26); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
    C.position.set(side * .36, 2.2, -.2); C.lookAt(side * .36, 0, -.68); D.position.set(side * 2.5, 1.32, -.3); D.lookAt(0, .63, -.58); M.position.set(side * 4.1, 1.6, -2.3); M.lookAt(0, .97, -.32); D.layers.enable(1); M.layers.enable(1);
    const sun = new T.DirectionalLight('#fff1d6', 2.5); sun.position.set(1.1 * -side, 3, .5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: .5, far: 7 }); sun.shadow.normalBias = .01; sun.shadow.radius = 4; S.add(sun, new T.HemisphereLight('#e6f3ff', '#5f8f4a', 2.1));
    const ph = (color, o = {}) => new T.MeshPhongMaterial(Object.assign({ color, shininess: 40, specular: '#333' }, o)), flat = (color, o = {}) => new T.MeshBasicMaterial(Object.assign({ color, transparent: true }, o));
    const put = (p, geo, mat, x = 0, y = 0, z = 0, cast = true) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; p.add(m); return m; };
    // grass, mown along the line to the target
    const gc = Object.assign(document.createElement('canvas'), { width: 512, height: 512 }), g = gc.getContext('2d'); g.fillStyle = '#4b9a3d'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#57a746'; for (let i = 0; i < 4; i++) g.fillRect(0, i * 128, 512, 64); for (let i = 0; i < 9000; i++) { g.fillStyle = i % 2 ? 'rgba(20,70,20,.16)' : 'rgba(190,230,120,.13)'; g.fillRect(Math.random() * 512, Math.random() * 512, 3, 1.5); }
    const gt = new T.CanvasTexture(gc); gt.colorSpace = T.SRGBColorSpace; gt.wrapS = gt.wrapT = T.RepeatWrapping; gt.repeat.set(20, 20); gt.anisotropy = 8; const lawn = put(S, new T.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ map: gt }), 0, 0, 0, false); lawn.receiveShadow = true;
    const at = new T.Vector3(0, 0, HANDS.z - REACH * Math.cos(TILT * RAD)), B = new T.Vector3(side * .07, .04, at.z);
    put(S, new T.SphereGeometry(.04, 24, 18), ph('#ffffff', { emissive: '#555' }), B.x, B.y, B.z);
    for (let i = 0; i < 9; i++) put(S, new T.PlaneGeometry(.06, .014).rotateX(-Math.PI / 2), flat('#fffdf6', { opacity: .75 }), side * (.2 + i * .105), .004, B.z, false);
    put(S, new T.CylinderGeometry(.008, .008, .4, 8), ph('#ffffff'), side * 1.16, .2, B.z); { const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(.17 * side, -.055); s.lineTo(0, -.11); put(S, new T.ShapeGeometry(s), new T.MeshLambertMaterial({ color: '#d8202c', side: T.DoubleSide, emissive: '#5a0008' }), side * 1.16, .39, B.z); }
    // the arrow the face points along, and the way the ball would fly
    const arrow = new T.Group(); arrow.position.set(B.x, .012, B.z); S.add(arrow); const am = flat(LIME, { depthTest: false }); { const s = new T.Shape(); for (const [x, y] of [[.07, -.018], [.33, -.018], [.33, -.055], [.46, 0], [.33, .055], [.33, .018], [.07, .018]]) s.lineTo(x, y); const m = put(arrow, new T.ShapeGeometry(s).rotateX(-Math.PI / 2), am, 0, 0, 0, false); m.renderOrder = 2; }
    const N = 16, dm = flat('#ffffff', { opacity: .95, depthTest: false }), dots = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), dm, N); dots.renderOrder = 3; dots.frustumCulled = false; S.add(dots);
    // the club: phone or controller for a handle, a faint shaft, and a head whose face is the red edge
    const club = new T.Group(), dev = new T.Group(); S.add(club); club.add(dev); dev.rotation.y = side * Math.PI / 2;      // its front looks at the target
    const rod = rods(put), end = device(dev, pad, side, ph, put);
    const steel = ph('#dfe6ea', { transparent: true, opacity: .8, shininess: 90 }); { const m = put(club, new T.CylinderGeometry(.009, .012, REACH - end, 12), steel); m.position.y = end + (REACH - end) / 2; }
    const basis = new T.Matrix4(), q = new T.Quaternion(), qr = new T.Quaternion(), X = new T.Vector3(1, 0, 0), Y = new T.Vector3(), Z = new T.Vector3(), up = new T.Vector3(0, 1, 0);
    function pose(tilt, face) { const t = tilt * RAD; Y.set(0, -Math.sin(t), -Math.cos(t)); Z.set(0, Math.cos(t), -Math.sin(t)); basis.makeBasis(X, Y, Z); club.quaternion.setFromRotationMatrix(basis).multiply(qr.setFromAxisAngle(up, -side * face * RAD)); club.position.copy(HANDS); }
    // the head is built standing square behind the ball, then fixed to the shaft
    pose(TILT, 0); club.updateMatrixWorld(); { const s = new T.Shape(); for (const [x, y] of [[.05, 0], [-.13, 0], [-.165, .03], [-.16, .115], [-.1, .1], [.03, .05], [.05, .03]]) s.lineTo(x, y); const head = new T.Group(), geo = new T.ExtrudeGeometry(s, { depth: .022, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2 }).rotateY(Math.PI / 2); put(head, geo, ph('#c9d2d7', { shininess: 90 }), side < 0 ? 0 : -.022, 0, 0); const f = put(head, new T.ShapeGeometry(s).rotateY(Math.PI / 2), new T.MeshBasicMaterial({ color: '#e3202e', side: T.DoubleSide }), side < 0 ? -.0055 : .0055, 0, 0, false); f.scale.set(1, .86, .9); f.position.y = .006; head.position.set(side * .0, .006, at.z); S.add(head); club.attach(head); }
    // you, standing to the ball: drawn only when seen from the side, so your head never hides your hands
    { const shirt = ph('#d8202c', { shininess: 8 }), trouser = ph('#26323c', { shininess: 8 }), face = ph('#c98f68', { shininess: 12 }), hair = ph('#1d1713'), you = new T.Group(); S.add(you);
      rod(you, [0, .98, .3], [0, 1.36, .1], .135, shirt); rod(you, [-.13, 1.42, .06], [.13, 1.42, .06], .085, shirt); rod(you, [-.07, .95, .31], [.07, .95, .31], .125, trouser); for (const k of [-1, 1]) { rod(you, [k * .09, .9, .3], [k * .17, .5, .14], .075, trouser); rod(you, [k * .17, .5, .14], [k * .2, .1, .2], .055, trouser); rod(you, [k * .2, .045, .22], [k * .22, .045, .03], .045, ph('#f4f4ef')); }
      rod(you, [0, 1.47, .03], [0, 1.56, -.04], .052, face); put(you, new T.SphereGeometry(.105, 24, 18), face, 0, 1.65, -.09).scale.set(.86, 1.12, .98); put(you, new T.SphereGeometry(.112, 24, 14, 0, 6.29, 0, 1.45).rotateX(-.42), ph('#f7f7f2'), 0, 1.675, -.085); { const b = put(you, new T.CylinderGeometry(.095, .1, .012, 20), ph('#f7f7f2'), 0, 1.66, -.19); b.rotation.x = .62; b.scale.set(.95, 1, .8); }
      you.traverse(o => { o.layers.set(1); }); sun.layers.enable(1); sun.shadow.camera.layers && sun.shadow.camera.layers.enable(1); }
    // a fat arrow out of the end that has to point at the ball
    const down = new T.Group(), dw = new T.MeshBasicMaterial({ color: LIME }); club.add(down); put(down, new T.CylinderGeometry(.021, .021, .3, 14), dw, 0, end + .23, 0, false); put(down, new T.ConeGeometry(.06, .13, 20), dw, 0, end + .44, 0, false); down.traverse(o => o.layers.set(1));
    // sleeves run back to you, whatever the wrists do
    const arms = [-1, 1].map(k => ({ k, m: put(S, new T.CylinderGeometry(.036, .06, 1, 16), ph('#d8202c', { shininess: 8 })) })), el = new T.Vector3(), hd = new T.Vector3();
    const m4 = new T.Matrix4(); let ct = TILT, cf = 0, W = 0, H = 0;
    return {
      size(w, h) { if (w === W && h === H) return; W = w; H = h; R.setPixelRatio(Math.min(Real.touch ? 1.5 : 2, devicePixelRatio || 1)); R.setSize(w, h, false); },
      /* tilt: degrees the club end points below level. face: degrees open */
      draw(tilt, face, dt, show, boxes) {
        const want = tilt > 22 && tilt < 72 ? TILT : tilt, e = 1 - Math.exp(-dt * 14); ct += (want - ct) * e; let d = face - cf; if (Math.abs(d) > 180) cf += Math.sign(d) * 360; cf += (face - cf) * e; pose(ct, cf); club.updateMatrixWorld();
        for (const a of arms) { hd.set(a.k * (pad ? .03 : .075), pad ? -.08 : -.13, -.03).applyMatrix4(dev.matrixWorld); el.set(a.k * .2, 1.4, .08); a.m.position.copy(hd).add(el).multiplyScalar(.5); a.m.scale.set(1, hd.distanceTo(el), 1); a.m.quaternion.setFromUnitVectors(up, hd.clone().sub(el).normalize()); }
        const on = Math.abs(ct - TILT) < 12 && Math.abs(cf) < 75; arrow.visible = dots.visible = on; if (on) {
          const right = cf * (left ? -1 : 1), head = r => side < 0 ? Math.PI - r * RAD : -r * RAD; arrow.rotation.y = head(right); am.color.set(hue(cf)); dm.color.set(hue(cf));      // turning right, seen from above, is clockwise
          const f = ball(cf, left, show); let x = B.x, z = B.z, r = f.start; for (let i = 0; i < N; i++) { const k = i / (N - 1), a = head(r); x += Math.cos(a) * .074; z -= Math.sin(a) * .074; r += f.curve * 2.2 / N * k * 1.4; const s = .011 + .007 * k; m4.makeScale(s, s, s).setPosition(x, .05 + .1 * Math.sin(Math.PI * k), z); dots.setMatrixAt(i, m4); } dots.instanceMatrix.needsUpdate = true;
        }
        R.setScissorTest(true); dw.color.set(Math.abs(ct - TILT) < 12 ? LIME : HOT); for (const [k, b] of boxes) { const cam = { close: D, body: M, down: C }[k], flat_ = cam === C; down.visible = !flat_ && boxes[0][2]; cam.aspect = b[2] / b[3]; cam.fov = flat_ ? cam.aspect < 1.2 ? 52 : 41 : cam === M ? 27 : 31; cam.updateProjectionMatrix(); S.background = flat_ ? TURF : SKY; S.fog.near = flat_ ? 50 : 8; S.fog.far = flat_ ? 60 : 30; const y = H - b[1] - b[3]; R.setViewport(b[0], y, b[2], b[3]); R.setScissor(b[0], y, b[2], b[3]); R.render(S, cam); }
      },
      end() { S.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); R.dispose(); R.forceContextLoss(); }
    };
  }

  /* ---- the guide: one thing at a time, ticked off as you do it ---- */
  function steps(pad, left, easy) {
    const front = pad ? 'buttons' : 'screen', are = pad ? 'are' : 'is', away = left ? 'left' : 'right', across = left ? 'right' : 'left';
    const all = [
      pad ? ['Point the controller down at the ball', `Hold only the ${left ? 'left' : 'right'} handle, like a club grip. The other handle sticks out, down at the ball.`] : ['Point the top of the phone down at the ball', 'Hold the bottom half in both hands, like a club handle. The top points down at the ball, never flat.'],
      [`Turn the ${front} sideways, to your ${across}`, `The ${front} ${are} your club face, so ${pad ? 'they look at the target. The triggers face up at you' : 'it looks at the target'}.`],
      ['Twist it square', 'Turn it until the arrow points at the flag. A square face sends the ball straight.'],
      [`Turn the ${front} up a little`, `The face opens. Swing like this and the ball slices ${away}.`],
      [`Turn the ${front} down a little`, `The face shuts. Swing like this and the ball hooks ${across}.`],
      ['Bring it back to square', 'Start every swing here, and bring it back here at the ball.'],
      ['That is your hold', 'Before every swing I tell you what to change, then beep when it is right.']
    ];
    if (easy) { all[2] = ['That is all. No twisting', 'However you hold it when it beeps counts as square. Hold still, wait for the beep, then swing.']; all[6] = ['That is your hold', 'Hold still until the beep, then swing. There is nothing to line up.']; }
    return all;
  }
  let run = null;
  /* o: sheet, pad, left, show, live() gives {tilt, face} or null for a demonstration, swap(pad) to change what is shown in a demonstration, tick(n), square(), done() */
  function guide(o) {
    stop(); const st = steps(o.pad, o.left, o.easy), demo = !o.live; let n = 0, since = 0, was = false, last = performance.now(), t0 = last, shown = -1, raf = 0;
    o.sheet(`<h2 id="gT"></h2><p id="gD"></p>${demo && o.swap ? `<div class="set gk"><div>${[[false, 'Phone'], [true, 'PS5 or PS4'], ...(o.cam ? [['cam', 'Camera']] : [])].map(([v, t]) => `<button data-a="${v === 'cam' ? 'gcam' : v ? 'gpad' : 'gphone'}" class="${v === !!o.pad ? 'on' : ''}" aria-pressed="${v === !!o.pad}">${t}</button>`).join('')}</div></div>` : ''}<div class="gv"><canvas id="gC" role="img" aria-label="${o.pad ? 'Controller' : 'Phone'} held in both hands like a club, pointing down at the ball"></canvas><i id="gA"></i><i id="gE"></i></div><div class="gr" role="status"><b id="gF"></b><span id="gB"></span></div><div class="gs">${st.slice(0, o.easy ? 3 : 6).map(() => '<i></i>').join('')}</div><button class="btn wide" data-a="next" id="gN"></button>`, { next: () => finish(), gpad: () => o.pad || o.swap(true), gphone: () => o.pad && o.swap(false), gcam: () => { stop(); o.cam(); } }, true);
    const $ = i => document.getElementById(i), cv = $('gC'), v = scene(cv, o.pad, o.left), finish = () => { stop(); o.done(); };
    if (!v) cv.hidden = true;
    const text = () => { if (shown === n) return; shown = n; $('gT').textContent = st[n][0]; $('gD').textContent = st[n][1]; $('gN').textContent = n === 6 ? 'Continue' : demo ? 'Got it' : 'Skip'; $('gN').classList.toggle('hot', n === 6 || demo); document.querySelectorAll('.gs i').forEach((e, i) => e.className = demo ? i === n ? 'on' : '' : i < n ? 'on' : ''); };
    /* wide screens show both pictures; a phone shows the one that matters for this step large, and the other in the corner */
    const CAP = { body: 'How you stand', close: 'From the side', down: 'Looking down' };
    function views(w, h, first) {
      const both = w / h > 1.45, [one, two] = both ? first ? ['body', 'close'] : ['close', 'down'] : first ? ['close', 'body'] : ['down', 'close'], m = Math.round(w * .5), iw = Math.round(w * .36);
      const b1 = both ? [0, 0, m - 2, h] : [0, 0, w, h], b2 = both ? [m + 2, 0, w - m - 2, h] : [w - iw - 8, 8, iw, Math.round(iw * 1.02)];
      for (const [id, k, b, big] of [['gA', one, b1, 1], ['gE', two, b2, both]]) { const el = $(id); el.textContent = CAP[k]; el.style.left = b[0] + 8 + 'px'; el.style.top = b[1] + (big ? 7 : b[3] - 24) + 'px'; el.className = big ? '' : 'sm'; }
      return [[one, b1, first], [two, b2, first]];
    }
    const up = () => { n = o.easy && n === 2 ? 6 : n + 1; since = 0; if (o.tick) o.tick(n); };
    function frame(ms) {
      raf = requestAnimationFrame(frame); step((ms - last) / 1000, ms);
    }
    function step(dt, ms) {
      if (!cv.isConnected) return stop(); dt = Math.min(.1, Math.max(0, dt)); last = ms; let p;
      if (demo) { const t = Math.max(0, ms - t0) / 1000 % (o.easy ? 9 : 18), k = Math.floor(t / 3); n = k; p = { tilt: k === 0 ? TILT - 34 * Math.max(0, 1 - t / 1.4) : TILT, face: [0, 62 * Math.max(0, 1 - (t - 3) / 1.3), 16 * Math.max(0, 1 - (t - 6) / 1.2), 32 * Math.min(1, (t - 9) / 1), 32 - 64 * Math.min(1, (t - 12) / 1), -32 * Math.max(0, 1 - (t - 15) / 1)][k] }; }
      else {
        p = o.live() || { tilt: 0, face: null }; if (o.easy && n > 1) p = { ...p, face: 0 }; const aimed = p.tilt > 18 && p.tilt < 78, f = p.face == null ? 180 : p.face, ok = [aimed, aimed && Math.abs(f) < (o.easy ? 75 : 60), aimed && Math.abs(f) < SQUARE, aimed && f > 14 && f < 90, aimed && f < -14 && f > -90, aimed && Math.abs(f) < SQUARE][n];
        if (n < 6) { since = ok ? since + dt : 0; if (since > [.5, .4, .6, .3, .3, .6][n]) up(); }
        const sq = aimed && Math.abs(f) < SQUARE; if (sq && !was && n > 1 && o.square) o.square(); was = sq || (was && aimed && Math.abs(f) < SQUARE + 2);
      }
      text(); const f = p.face, on = p.tilt > 18 && p.tilt < 78 && f != null && Math.abs(f) < 75, a = $('gF'), b = $('gB');
      a.textContent = on ? word(f) : p.tilt >= 78 ? 'Too steep' : p.tilt <= 18 ? 'Not at the ball yet' : `${o.pad ? 'Buttons' : 'Screen'} not at the target`; b.textContent = on ? ball(f, o.left, o.show).shape : p.tilt >= 78 ? 'Point it out at the ball, not at your feet' : p.tilt <= 18 ? `Tip the ${o.pad ? 'far handle' : 'top'} further down` : `Turn ${o.pad ? 'them' : 'it'} to your ${o.left ? 'right' : 'left'}`; a.style.color = on ? hue(f) : '#fffdf6';
      if (v) { const r = cv.getBoundingClientRect(); if (r.width) { v.size(Math.round(r.width), Math.round(r.height)); v.draw(p.tilt, f == null ? 0 : f, dt, o.show, views(Math.round(r.width), Math.round(r.height), n < 1)); } }
    }
    run = { end() { cancelAnimationFrame(raf); if (v) v.end(); }, step, get n() { return n; } }; text(); raf = requestAnimationFrame(frame);
  }
  function stop() { if (run) { const r = run; run = null; r.end(); } }
  return { device, rods, guide, stop, dial, near, word, hue, SQUARE, get on() { return !!run; }, get now() { return run; } };
})();
