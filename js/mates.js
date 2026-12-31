/* The other players of an online match, out on the course with you. Each one stands by their ball in their own clothes. When they hit, js/live.js brings the numbers
   of that swing, and their golfer makes it again here: the same length of backswing, the same tempo, and the ball flies with the same start in the same wind */
const Mates = (() => {
  const T = THREE, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), OLD = 6, STEP = 1 / 240, SET = .35, TOP = .06, HOLD = 3.7, SOON = 1.75, SHOW = 1.6, WAIT = 12, TRAIL = 150, FAR = 45, GONE = 220;

  const PETS = [], PI_ = Math.PI;      // cats left over from the last match

  function make({ scene, P, height, env, bump, pin, cup, blob, max = 3, own = () => 'man', share = false, ended = () => { }, hit = null, wet = null }) {
    const men = [], all = new Map(), queue = [], balls = new Map(), cam = new T.PerspectiveCamera(36, 4 / 3, .3, 24000), told = { id: null, name: '', color: '', cam }, box = new T.SphereGeometry(.0214, 16, 12), flat = new T.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2);
    let want = null; const eyeW = new T.PerspectiveCamera(36, 4 / 3, .3, 24000); let act = null, tick = 0, dead = false, line = Promise.resolve(), my = null; const seen = { x: 1e9, z: 1e9, a: 0 };
    const kindOf = p => share ? own() : People.WHO[p.look && p.look.who] ? p.look.who : 'man';

    /* ---------- golfers: at most max of them, built one after the other in the background ---------- */
    function build(m, kind) {
      m.kind = kind; m.ready = false; const turn = m.turn = (m.turn || 0) + 1;
      line = line.then(async () => {
        if (dead || m.turn !== turn) return; let o; try { o = await People.double(kind); } catch (e) { console.warn('mates', e); m.kind = ''; m.fail = performance.now(); return; } if (dead || m.turn !== turn) return o.userData.dispose();
        /* no shadow of their own: the wide shadow map is drawn once and would keep them in it. A soft patch does */
        o.traverse(q => { q.castShadow = false; if (q.isSkinnedMesh) { q.frustumCulled = true; q.boundingSphere = new T.Sphere(new T.Vector3(0, .95, 0), 1.6); } });
        if (m.man) m.man.userData.dispose(); m.man = o; m.box.add(o); m.kit = ''; m.club = ''; m.easy = null; m.ready = true; m.home = false; reach_(m); dress(m);
        await new Promise(r => setTimeout(r, 30));
      });
    }
    /* the effects treat the box as if it were your own golfer: what they ask of its userData goes on to the golfer inside */
    function reach_(m) { const d = m.box.userData; for (const k of ['set', 'go', 'swing', 'rest', 'flow', 'club', 'stand', 'idle', 'reach', 'kit']) d[k] = (...a) => m.man && !dead ? m.man.userData[k](...a) : 0; }
    function golfer() { const box = new T.Group(), shade = new T.Mesh(flat, new T.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false })); box.visible = shade.visible = false; scene.add(box, shade); const m = { box, shade, lent: null, man: null, id: null, kind: '', kit: '', club: '', ready: false, easy: null, home: false, left: false }; men.push(m); return m; }
    function dress(m, q) {
      const p = q || all.get(m.id); if (!p || !m.ready) return; const k = JSON.stringify([p.i, p.look && p.look.kit || 0]); if (k === m.kit) return; m.kit = k; m.man.userData.kit(Wardrobe.kit(p.look && p.look.kit, p.i));
    }
    const of = id => men.find(m => m.id === id);
    /* a golfer for this player. must: they are about to swing, so somebody who only stands about gives theirs up */
    function cast(p, must) {
      const kind = kindOf(p); let m = of(p.id); if (m && m.lent) return m;
      if (!m) {
        m = men.find(q => q.id === null || !all.has(q.id) && !(act && act.m === q) && !q.lent); if (!m && men.length < max) m = golfer();
        if (!m && must) { const free = men.filter(q => !(act && act.m === q) && !q.lent); m = free.find(q => q.kind === kind) || free[0]; } if (!m) return null; m.id = p.id; m.home = false; m.kit = '';
      }
      if (m.kind !== kind && !(m.fail && performance.now() - m.fail < 5000) && !(act && act.m === m)) build(m, kind); else dress(m); return m;
    }
    function crew(list) {
      if (dead) return; all.clear(); list.forEach((p, n) => all.set(p.id, Object.assign({}, p, { n })));
      for (const m of men) if (m.id !== null && !all.has(m.id) && !(act && act.m === m) && !m.lent) { m.id = null; m.box.visible = m.shade.visible = false; }
      for (const p of all.values()) { cast(p); const m = of(p.id), b = balls.get(p.id); if (m) m.home = false; if (b && landed(b, p)) b.sure = true; }
      for (const [id, b] of balls) if (!all.has(id) && b.live.done) finish(id);
    }
    const landed = (b, p) => p.ball && p.strokes >= b.k && (p.strokes > b.k0 || !b.px || Math.hypot(p.ball.x - b.px, p.ball.z - b.pz) > .001);

    /* ---------- where they stand ---------- */
    /* lateral metres to move a golfer who would stand on you, on your line or in front of your eyes. x, z: where the body is, bx, bz: their ball */
    function aside(n, x, z, bx, bz) {
      if (!my) return 0; const fx = Math.sin(my.aim), fz = -Math.cos(my.aim), s = my.left ? -1 : 1, rx = -fz * s, rz = fx * s, ox = x - my.ball.x, oz = z - my.ball.z, on = ox * fx + oz * fz, side = ox * rx + oz * rz, near = Math.hypot(bx - my.ball.x, bz - my.ball.z);
      if (near < 2.5) return 1.45 + n - side;      // next to you, on your free side
      const e = pin(), end = my.putt ? Math.hypot(e.x - my.ball.x, e.z - my.ball.z) + 1 : 12, room = my.putt ? 1 : 1.4; return on > -8 && on < end && Math.abs(side) < room ? room + .3 - side : 0;
    }
    const spot = (m, x, z, turn) => { const y = height()(x, z); m.box.position.set(x, y, z); m.box.rotation.y = turn; m.shade.position.set(x, y + .03, z); };
    function easy(m, p) {
      if (m.easy !== true) { m.man.userData.club('7i', false); m.man.userData.stand(true); m.easy = true; m.club = ''; } m.left = !!(p.look && p.look.left); m.man.userData.set(0, m.left); m.man.userData.idle(m.phase = m.phase || p.n * 1.7 + 1);
    }
    /* standing by the ball, looking at the flag */
    function rest(m, p) {
      m.home = true; m.box.visible = false; if (!p.ball) return; easy(m, p); const e = pin(), a = Math.atan2(e.x - p.ball.x, e.z - p.ball.z), fx = Math.sin(a), fz = Math.cos(a), s = m.left ? -1 : 1, rx = -fz * s, rz = fx * s; let x = p.ball.x - rx * .75 - fx * .25, z = p.ball.z - rz * .75 - fz * .25;
      /* at your own ball they line up beside you, one a little further on than the other, and make room for the one who swings */
      const near = my && Math.hypot(p.ball.x - my.ball.x, p.ball.z - my.ball.z) < 2.5, d = p.away ? 0 : aside(near ? p.n * .9 + (act && act.near ? 2.1 : 0) : 0, x, z, p.ball.x, p.ball.z); if (d) { const q = my.left ? -1 : 1, on = near ? 1.5 * p.n + .25 : 0; x += Math.cos(my.aim) * q * d + Math.sin(my.aim) * on; z += Math.sin(my.aim) * q * d - Math.cos(my.aim) * on; } spot(m, x, z, a + .25 * s); m.box.visible = true; if (m.id === want) facing(m);
    }
    /* the picture that stays: looks at the golfer a little from the side, wherever they stand and whichever way they turn */
    function facing(m) {
      const h = height(), q = m.box.position, a = m.box.rotation.y + .42, x = q.x + Math.sin(a) * 3.9, z = q.z + Math.cos(a) * 3.9; let top = q.y + 1.35; for (let i = 1; i <= 4; i++) top = Math.max(top, h(q.x + (x - q.x) * i / 4, q.z + (z - q.z) * i / 4) + .5);
      eyeW.position.set(x, top, z); eyeW.lookAt(q.x, q.y + .95, q.z); eyeW.updateMatrixWorld();
    }

    /* ---------- their caddies: the same cats as your own (js/cats.js), one by each golfer. The cat is part of the golfer's box, so it shows and hides with them ---------- */
    const S = Cats.SCALE, POSE = Cats.POSES;
    function pet(m, p, t, dt, d, busy) {
      const id = p && p.look && p.look.cat, c = m.cat; if (!id || m.lent) { if (c) c.root.visible = false; return; }
      if (!c) { if (tick % 2) return; const n = m.cat = PETS.pop() || Cats.build({ layers: Real.tv ? 1 : Real.touch || Real.lite ? 3 : 5, fine: !(Real.touch || Real.lite) }); n.root.rotation.order = 'YXZ'; n.root.visible = false; m.box.add(n.root); m.paw = { coat: '', key: '', y: 0, p: 0, blink: 2, up: 0, joy: -1, t: 0 }; return; }
      c.be(CatFace.kindOf(id)); if (!c.mesh) { if (!c.work(Real.touch ? 2 : 3)) return; c.mesh.castShadow = false; }
      const w = m.paw, coat = id + p.look.gold + (p.look.wear || ''); if (w.coat !== coat) { w.coat = coat; c.wear(CatFace.coatOf(id, p.look.gold, p.look.wear)); }
      /* across the ball from a golfer who swings, else by the feet, on the side away from your own ball */
      const h = height(), B = m.box.position, a = m.box.rotation.y, on = !!(act && act.m === m) || m.stay, key = [B.x.toFixed(2), B.z.toFixed(2), a.toFixed(2), on].join(), world = (x, z) => [B.x + Math.cos(a) * x + Math.sin(a) * z, B.z - Math.sin(a) * x + Math.cos(a) * z];
      if (w.key !== key) {
        w.key = key; let x, z; if (on) { const s = m.left ? 1 : -1; x = -s * .45; z = m.man.userData.reach() + .75; } else { const [l, r] = [-.62, .62].map(x => world(x, .2)), far = q => my ? Math.hypot(q[0] - my.ball.x, q[1] - my.ball.z) : 0; x = far(l) > far(r) ? -.62 : .62; z = .2; }
        const [gx, gz] = world(x, z); w.x = gx; w.z = gz; w.yaw = on ? PI_ + (x > 0 ? .35 : -.35) : x > 0 ? -.25 : .25; const y = h(gx, gz), q = a + w.yaw, sx = Math.sin(q) * .25, sz = Math.cos(q) * .25; w.gy = y; w.ok = Math.abs(y - B.y) < .8 && !(wet && wet(gx, gz)); c.root.position.set(x, y - B.y, z); c.root.rotation.set(-Math.atan2(h(gx + sx, gz + sz) - h(gx - sx, gz - sz), .5) * .9, w.yaw, 0); c.root.scale.setScalar(S);
      }
      const gone = my && my.putt && Cats.inWay(w.x, w.z, my.eye, my.ball, pin(), my.aim, .8); c.root.visible = w.ok && !gone; if (!c.root.visible ||      // never in the way of your own putt
         !m.box.visible && m.id !== want) return; const each = busy ? 1 : d < 14 ? 2 : 6; if ((w.t += dt) && (tick + p.n) % each) return; const step = Math.min(.25, w.t); w.t = 0;
      /* it follows its player's ball, gets up when that is hit, and jumps for joy when it drops */
      const b = balls.get(m.id), fly = b && b.fly && !b.live.done; w.up += ((fly ? 1 : 0) - w.up) * Math.min(1, step * 6); if (b && b.live.done === 'cup' && w.won !== b) { w.won = b; w.joy = 0; } if (w.joy >= 0 && (w.joy += step) > 2.4) w.joy = -1;
      const v = t + p.n * 2.3; let o = w.joy >= 0 ? w.joy < 1.26 ? Cats.leap(w.joy / .42 % 1, .28) : POSE.cheer(v) : Cats.blend(POSE.sit(v), POSE.stand(v), Cats.ss(0, 1, w.up));
      const e = b ? b.mesh.position : my && !on && d < 14 ? my.ball : p.ball, k = 1 - Math.exp(-step * 7); let yaw = 0, nod = 0; if (e && w.joy < 0) { const q = Math.atan2(e.x - w.x, e.z - w.z) - a - w.yaw; yaw = clamp(Math.atan2(Math.sin(q), Math.cos(q)), -1.25, 1.25); nod = clamp(Math.atan2(w.gy + .33 * S - (e.y || h(e.x, e.z)), Math.hypot(e.x - w.x, e.z - w.z)), -.7, .6); } w.y += (yaw - w.y) * k; w.p += (nod - w.p) * k; o.hd = [o.hd[0] + w.p, o.hd[1] + w.y, o.hd[2] + w.y * .12]; c.set(o);
      if ((w.blink -= step) < -.13) w.blink = 1.6 + 4 * Math.random(); const lid = w.blink < 0 ? 1 : 0; c.U.uLid.value.set(lid ? -.25 : .66, lid ? -.28 : -.8); c.U.uPup.value = fly ? 1 : .45; c.U.uN.value = v; const px = Math.max(1.5, d) * .0011 / S; c.U.uFq.value = 420 / Math.pow(2, Math.max(0, Math.ceil(Math.log2(px * 420 * 1.15) * 2) / 2)); c.mesh.geometry.instanceCount = d < 14 || m.id === want ? c.layers : Math.min(2, c.layers);
    }

    /* ---------- a swing ---------- */
    /* real time: a swing comes in twice. First, with a ball that stands still, when the club goes back (pre), then the moment the ball is hit. lag: how long it was on its way, in seconds */
    const early = v => !v[10] && !v[11] && !v[12];
    function play(id, v, lag = 0) {
      if (dead || !Array.isArray(v) || v.length < 17 || !v.every(Number.isFinite) || !P.CLUBS[v[2]]) return false; const old = queue.findIndex(q => q.id === id); if (old >= 0) queue.splice(old, 1); const p = all.get(id); if (!p) return false; const at = performance.now(), pre = early(v); if (!pre && act && act.pre && act.id === id && act.v[0] === v[0] && act.v[1] === v[1] && act.v[2] === v[2]) { strike(act, v, at, lag); return true; } queue.push({ id, v, p, at, pre, lag }); return true;
    }
    /* at a ball at bx, bz with a club in hand, ready to hit along aim. What comes back: where they stand, their side of the ball, and how far they had to step aside for you */
    function address(m, bx, bz, aim, c, left) {
      const putt = !!c.putt, u = m.man.userData; m.man.position.set(0, 0, 0); m.easy = false; m.left = left; u.stand(false); u.club(c.id, putt); u.set(0, left);
      const fx = Math.sin(aim), fz = -Math.cos(aim), s = left ? -1 : 1, rx = -fz * s, rz = fx * s, far = u.reach(), on = .045; let x = bx - rx * far - fx * on, z = bz - rz * far - fz * on, ox = 0, oz = 0;
      const d = aside(0, x, z, bx, bz); if (d) { const k = my.left ? -1 : 1; ox = Math.cos(my.aim) * k * d; oz = Math.sin(my.aim) * k * d; x += ox; z += oz; } spot(m, x, z, Math.atan2(rx, rz)); m.box.visible = true; return { x, z, ox, oz, fx, fz, rx, rz };
    }
    function begin(q) {
      const p = all.get(q.id) || q.p, m = of(q.id), away = !!p.away, v = away ? q.v.slice() : q.v; if (away) { const e = pin(); v[3] = p.ball.x; v[4] = p.ball.z; v[5] = Math.atan2(e.x - p.ball.x, p.ball.z - e.z); } const c = P.CLUBS[v[2]], putt = !!c.putt, left = !!v[9], { x, z, ox, oz, fx, fz, rx, rz } = address(m, v[3], v[4], v[5], c, left);
      act = { id: q.id, m, v, putt, left, t: 0, ox, oz, near: !!my && Math.hypot(v[3] - my.ball.x, v[4] - my.ball.z) < 2.5, hit: false, at: 0, done: false, top: clamp(v[6], putt ? 8 : 25, 270), pre: !!q.pre, recv: q.at, lag: q.lag || 0, back: q.pre ? .75 : .4, down: clamp(v[8], .18, .28) }; act.t = SET;      // the ball is already on its way over there: no time for a long backswing
      if (act.near) for (const o of men) if (o !== m && !balls.has(o.id)) o.home = false;
      act.at = act.pre ? 1e9 : SET + act.back + TOP + act.down; told.id = p.id; told.name = p.name; told.color = p.color;
      /* the little picture looks the golfer in the face, from a bit behind the line, high enough to clear the ground */
      const h = height(), y = h(x, z), me = act.near && left !== !!my.left, along = me ? 3.7 : -1.35, out = me ? 1.7 : 4.25, cx = x + rx * out + fx * along, cz = z + rz * out + fz * along;      // somebody who faces you is seen from up the line: your own golfer would stand in the way
      let top = y + 1.3; for (let i = 1; i <= 4; i++) { const k = i / 4; top = Math.max(top, h(x + (cx - x) * k, z + (cz - z) * k) + .45); } cam.position.set(cx, top, cz); cam.lookAt(x + rx * .2, y + 1.02, z + rz * .2); cam.updateMatrixWorld(); if (q.id === want) { eyeW.position.copy(cam.position); eyeW.quaternion.copy(cam.quaternion); eyeW.updateMatrixWorld(); }
      act.away = away; drop(q.id); if (away) act.near = false; else if (!act.pre) tee(p, act);
    }
    function tee(p, a) { const h = height(), x = a.v[3] + a.ox, z = a.v[4] + a.oz, b = launch(p, a); b.mesh.position.set(x, h(x, z) + .0214, z); balls.set(p.id, b); }
    const turned = a => a.top * (.5 - .5 * Math.cos(Math.PI * clamp((a.t - SET) / a.back, 0, 1)));
    /* they hit it: down from wherever the club is now */
    function strike(a, v, at, lag) { a.top = Math.max(a.putt ? 5 : 15, turned(a)); a.v = v; a.pre = false; a.recv = at; a.lag = lag; a.down = clamp(v[8], .15, .25); a.t = SET + a.back + TOP; a.at = a.t + a.down; if (!a.away) tee(all.get(a.id), a); }
    function launch(p, a) {
      const v = a.v, mesh = new T.Mesh(box, new T.MeshLambertMaterial({ color: p.color, emissive: p.color, emissiveIntensity: .45 })), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(TRAIL * 3), 3)); g.setDrawRange(0, 0);
      const trail = new T.Line(g, new T.LineBasicMaterial({ color: p.color, transparent: true, opacity: .85, fog: false, toneMapped: false })); trail.frustumCulled = false; trail.visible = !a.putt;
      /* a ball far away is drawn bigger, by whoever looks at it: the big picture and the small one each get their own size */
      mesh.frustumCulled = false; mesh.onBeforeRender = (R, s, view) => { const e = view.matrixWorld.elements, q = mesh.position, r = Math.max(1, Math.hypot(e[12] - q.x, e[13] - q.y, e[14] - q.z) * (mesh.userData.zoom || (a.putt ? .16 : .24))); mesh.scale.setScalar(r); mesh.updateMatrix(); mesh.matrixWorld.copy(mesh.matrix); };      // zoom: the close call and the tiger want it bigger
      scene.add(mesh, trail); const y = height()(v[3], v[4]);
      const live = { x: v[3], y: y + .02, z: v[4], vx: v[10], vy: v[11], vz: v[12], w: v[13], ax: v[14], ay: v[15], az: v[16], air: !a.putt, acc: 0 }, b = { id: p.id, k: v[1], k0: p.strokes || 0, px: p.ball ? p.ball.x || .001 : 0, pz: p.ball ? p.ball.z : 0, x: v[3], z: v[4], ox: a.ox, oz: a.oz, putt: a.putt, mesh, trail, n: 0, since: 0, debt: 0, fly: false, t: 0, idle: 0, sure: (p.strokes || 0) >= v[1] && p.strokes < v[1] + 3, live, env: env(a.putt), act: a };
      /* the ball as you see it: beside its true line at first, when their golfer had to step aside */
      b.seen = Object.create(live, { x: { get: () => mesh.position.x }, z: { get: () => mesh.position.z } });
      const e = pin(); b.over = a.putt ? Math.max(1, Math.hypot(e.x - v[3], e.z - v[4]) * .9) : 60; return b;
    }
    function drop(id) { const b = balls.get(id); if (!b) return; balls.delete(id); scene.remove(b.mesh, b.trail); b.mesh.material.dispose(); b.trail.geometry.dispose(); b.trail.material.dispose(); }
    /* what another player's swing looks like from outside, for the effects: null when they neither swing nor have a ball on its way. live is null until the club meets the ball, and stays, with its done, until the ball is put away */
    function state(id) { const b = balls.get(id); if (!b) return null; const m = of(id), a = b.act; return { live: b.fly ? b.seen : null, mesh: b.mesh, line: b.trail, act: a, t: b.t, from: { x: a.v[3] + a.ox, z: a.v[4] + a.oz }, man: m ? m.box : null, shade: m ? m.shade : null, left: a.left }; }
    function finish(id) { drop(id); const m = of(id); if (m && !(act && act.m === m)) m.home = false; ended(id); }
    function fly(b, dt) {
      const q = b.live, e = pin(), hit = bump(), more = b.sure ? dt * 2 : Math.min(b.debt, dt * .8); b.debt -= more; dt += more; b.t += dt; q.acc += Math.min(dt, .3);      // makes up for the time the news was on its way, and hurries when theirs lies still already
      while (q.acc >= STEP && !q.done) {
        q.acc -= STEP; P.step(q, STEP, b.env); if (!b.putt && q.air && hit) hit(q, STEP);
        if (!q.air) { const r = Math.hypot(q.x - e.x, q.z - e.z), c = cup(b.id); if (r < c && Math.hypot(q.vx, q.vz) < 1.75 * (1.12 - .75 * r / c)) { q.done = 'cup'; q.x = e.x; q.z = e.z; q.y = e.y - .1; } }
      }
      const k = 1 - clamp(Math.hypot(q.x - b.x, q.z - b.z) / b.over, 0, 1), x = q.x + b.ox * k, z = q.z + b.oz * k; b.mesh.position.set(x, q.air || q.done === 'cup' ? q.y + .0214 : height()(x, z) + .0214, z);
      if (!b.putt && b.n < TRAIL && (b.since += dt) > .045) { b.since = 0; const a = b.trail.geometry.attributes.position; a.setXYZ(b.n++, x, q.y + .05, z); a.needsUpdate = true; b.trail.geometry.setDrawRange(0, b.n); }
      if (q.done === 'cup' || q.done === 'water') b.mesh.visible = false;
    }

    /* ---------- every picture ---------- */
    function frame(dt, t, s) {
      if (dead) return; my = s && s.ball ? s : null; tick++; const now = performance.now();
      while (queue.length && now - queue[0].at > OLD * 1000) ended(queue.shift().id);
      if (want && !act && !queue.length && !balls.size && tick % 20 === 0 && all.has(want)) { const w = of(want); if (!w || w.fail && !w.ready) { const n = cast(all.get(want), true); if (n) n.home = false; } }
      if (!act) for (let i = 0; i < queue.length; i++) { const q = queue[i]; if ((of(q.id) || {}).lent) continue; const m = cast(all.get(q.id) || q.p, true); if (m && m.ready) { queue.splice(i, 1); begin(q); break; } }
      if (act && act.pre && ((act.t += dt) > SET + 6 || queue.some(q => !q.pre))) { const m = act.m; act = null; m.home = m.stay = false; if (!all.has(m.id)) { m.id = null; m.box.visible = m.shade.visible = false; } }      // pulled out of it
      if (act) {
        const a = act, m = a.m, u = m.man.userData; if (a.pre) u.go(turned(a), a.left); else {
        a.t += dt; const back = a.t - SET, down = back - a.back - TOP;
        if (!a.hit) {
          if (back > 0) u.go(down < 0 ? a.top * (.5 - .5 * Math.cos(Math.PI * clamp(back / a.back, 0, 1))) : a.top * Math.max(0, 1 - clamp(down / a.down, 0, 1) ** 1.7), a.left);
          if (down >= a.down) { a.hit = true; u.swing(); const b = balls.get(a.id); if (b) { b.fly = true; b.debt = clamp((now - a.recv) / 1000 + a.lag, 0, OLD); if (hit) try { hit(a.id, b.seen, b.mesh, b.trail, a); } catch (e) { console.error('mates hit', e); } } }
        }
        const after = a.t - a.at; const hold = queue.some(q => !q.pre) && all.size > 2 ? .3 : queue.length ? SOON : HOLD; /* several at once: the next one doesn't wait for a long finish */ if (after < hold) u.flow(dt, t); if (after > hold + (hold < 1 ? 0 : .45)) { if (a.near) for (const o of men) if (!balls.has(o.id)) o.home = false; act = null; m.home = false; m.stay = !!balls.get(a.id); if (!all.has(m.id)) { m.id = null; m.box.visible = m.shade.visible = false; } } }
      }
      for (const [id, b] of balls) {
        if (!b.fly) continue; if (!b.live.done) { fly(b, dt); if (!b.live.done) continue; } b.idle += dt; if (!(act && act.id === id) && !(b.mesh.userData.zoom && b.idle < WAIT) && (b.sure && b.idle > .25 || b.live.done === 'cup' && b.idle > 1 || !all.has(id) || b.idle > WAIT)) finish(id);
      }
      /* you moved to another ball or turned: those standing near you step aside again */
      const still = my && Math.hypot(my.ball.x - seen.x, my.ball.z - seen.z) < .5 && Math.abs(my.aim - seen.a) < .12 && my.putt === seen.p; if (my && !still) { seen.x = my.ball.x; seen.z = my.ball.z; seen.a = my.aim; seen.p = my.putt; }
      for (let i = 0; i < men.length; i++) {
        const m = men[i], p = all.get(m.id), on = act && act.m === m; if (m.lent) { pet(m); continue; } if (on) { m.shade.visible = m.box.visible = !act.away; pet(m, p, t, dt, my ? Math.hypot(m.box.position.x - my.ball.x, m.box.position.z - my.ball.z) : 0, true); continue; } if (!m.ready || !p) { m.box.visible = m.shade.visible = false; continue; }
        if (balls.has(m.id)) { if (!m.stay) m.home = false; }      // the finish is held until the ball has stopped
        else if (!m.home || my && !still) { m.stay = false; rest(m, p); }
        const d = my ? Math.hypot(m.box.position.x - my.ball.x, m.box.position.z - my.ball.z) : 0; m.box.visible = m.shade.visible = (!!p.ball || m.stay) && !(my && my.putt) && d < GONE && !p.away; if (m.box.visible || m.id === want) pet(m, p, t, dt, d, balls.has(m.id));
        if ((m.box.visible && d < FAR || m.id === want) && m.home && (tick + i) % 3 === 0) m.man.userData.idle(t + p.n * 1.7);
      }
    }
    /* ---------- lent to a big effect, which moves them as it likes. Until back() nothing here touches them ---------- */
    /* at: { x, z, aim, club } stands them at a ball there, club in hand. Without it they stay where they are. Null while nobody is ready (one is on the way then) or they are in the middle of a swing */
    function lend(id, at) {
      const p = all.get(id); if (dead || !p) return null; let m = of(id); if (m && m.lent) return m.lent; if (act && act.id === id) return null; m = cast(p, true); if (!m || !m.ready || !m.man) return null;
      const left = !!(p.look && p.look.left), c = at && P.CLUBS[at.club] || P.CLUBS.find(q => q.id === '7i') || P.CLUBS[0]; if (at) address(m, at.x, at.z, at.aim || 0, c, left); else { if (!m.home) rest(m, p); m.easy = false; m.left = left; m.man.userData.stand(false); m.man.userData.set(0, left); } m.box.visible = m.shade.visible = true;
      const ball = new T.Mesh(box, new T.MeshLambertMaterial({ color: p.color, emissive: p.color, emissiveIntensity: .45 })), b = at || p.ball || m.box.position; ball.position.set(b.x, height()(b.x, b.z) + .0214, b.z); ball.visible = false; scene.add(ball); return m.lent = { man: m.box, shade: m.shade, ball, left };
    }
    function back(id) { const m = men.find(q => q.lent && q.id === id); if (m) returned(m); }
    function returned(m) { const l = m.lent; if (!l) return; m.lent = null; scene.remove(l.ball); l.ball.material.dispose(); m.box.rotation.set(0, m.box.rotation.y, 0); m.box.scale.setScalar(1); m.home = m.stay = false; m.easy = false; m.box.visible = m.shade.visible = false; if (!all.has(m.id)) m.id = null; }
    function acting() { return act && act.t - act.at < SHOW ? told : null; }
    /* one player to keep in the picture for good, or null */
    function watch(id) { if (id === want) return; want = id; const m = of(id); if (!m || !m.ready) return; if (act && act.id === id) { eyeW.position.copy(cam.position); eyeW.quaternion.copy(cam.quaternion); eyeW.updateMatrixWorld(); } else if (m.box.position.lengthSq()) facing(m); }
    /* what that picture shows now. cam is null while nobody can be drawn. Where only one golfer fits, whoever swings borrows it */
    function view() {
      const p = all.get(want); if (!p) return null; const m = of(want); if (m && m.ready && !m.lent && (m.home || m.stay || act && act.m === m || balls.has(want))) return { id: p.id, cam: eyeW, busy: !!act && act.m === m, m };
      return act && act.t - act.at < SHOW ? { id: act.id, cam, busy: true, m: act.m } : { id: p.id, cam: null };
    }
    /* draws that picture: the golfer it is about shows, also when they are hidden from your own view, and nobody stands in front of them. others: your own golfer and its shadow */
    function pose(v, others, draw) {
      const was = [], put = (o, on) => { was.push([o, o.visible]); o.visible = on; }, a = v.cam.position, g = v.m.box.position, gx = g.x - a.x, gz = g.z - a.z, L = gx * gx + gz * gz || 1, p = all.get(v.m.id), away = p && p.away;
      const front = q => { const k = clamp(((q.x - a.x) * gx + (q.z - a.z) * gz) / L, 0, 1); return Math.hypot(a.x + gx * k - q.x, a.z + gz * k - q.z) < (k > .97 ? .5 : .75); };
      for (const m of men) if (m !== v.m && !m.lent && m.box.visible && (away || front(m.box.position))) { put(m.box, false); put(m.shade, false); }
      if (others[0].visible && (away || front(others[0].position))) for (const o of others) put(o, false); put(v.m.box, true); put(v.m.shade, true);
      try { draw(); } finally { for (let i = was.length - 1; i >= 0; i--) was[i][0].visible = was[i][1]; }
    }
    function clear() { queue.length = 0; act = null; for (const id of [...balls.keys()]) drop(id); for (const m of men) { if (m.lent) continue; m.home = m.stay = false; m.box.visible = m.shade.visible = false; } for (const p of all.values()) p.ball = null; seen.x = 1e9; }
    function dispose() { if (dead) return; clear(); for (const m of men) returned(m); dead = true; for (const m of men) { m.turn++; if (m.cat) { m.box.remove(m.cat.root); PETS.push(m.cat); m.cat = null; } if (m.man) m.man.userData.dispose(); scene.remove(m.box, m.shade); m.shade.material.dispose(); } men.length = 0; all.clear(); box.dispose(); flat.dispose(); if (blob) blob.dispose(); }
    return { crew, play, frame, acting, watch, view, pose, get want() { return want; }, lend, back, state, busy: id => queue.some(q => q.id === id) || balls.has(id) || !!act && act.id === id, clear, dispose, get men() { return men; }, get act() { return act; }, get balls() { return balls; }, get queue() { return queue; } };
  }
  return { make };
})();
