/* The other players of an online match, out on the course with you. Each one stands by their ball in their own clothes. When they hit, js/live.js brings the numbers
   of that swing, and their golfer makes it again here: the same length of backswing, the same tempo, and the ball flies with the same start in the same wind */
const Mates = (() => {
  const T = THREE, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), OLD = 15, STEP = 1 / 240, SET = .35, TOP = .06, HOLD = 1.75, SHOW = 1.6, WAIT = 12, TRAIL = 150, FAR = 45, GONE = 220;

  function make({ scene, P, height, env, bump, pin, cup, blob, max = 3, own = () => 'man', share = false, ended = () => { } }) {
    const men = [], all = new Map(), queue = [], balls = new Map(), cam = new T.PerspectiveCamera(36, 4 / 3, .3, 24000), told = { id: null, name: '', color: '', cam }, box = new T.SphereGeometry(.0214, 16, 12), flat = new T.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2);
    let act = null, tick = 0, dead = false, line = Promise.resolve(), my = null; const seen = { x: 1e9, z: 1e9, a: 0 };
    const kindOf = p => share ? own() : People.WHO[p.look && p.look.who] ? p.look.who : 'man';

    /* ---------- golfers: at most max of them, built one after the other in the background ---------- */
    function build(m, kind) {
      m.kind = kind; m.ready = false; const turn = m.turn = (m.turn || 0) + 1;
      line = line.then(async () => {
        if (dead || m.turn !== turn) return; let o; try { o = await People.double(kind); } catch (e) { console.warn('mates', e); m.kind = ''; m.fail = performance.now(); return; } if (dead || m.turn !== turn) return o.userData.dispose();
        /* no shadow of their own: the wide shadow map is drawn once and would keep them in it. A soft patch does */
        o.traverse(q => { q.castShadow = false; if (q.isSkinnedMesh) { q.frustumCulled = true; q.boundingSphere = new T.Sphere(new T.Vector3(0, .95, 0), 1.6); } });
        if (m.man) m.man.userData.dispose(); m.man = o; m.box.add(o); m.kit = ''; m.club = ''; m.easy = null; m.ready = true; m.home = false; dress(m);
        await new Promise(r => setTimeout(r, 30));
      });
    }
    function golfer() { const box = new T.Group(), shade = new T.Mesh(flat, new T.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false })); box.visible = shade.visible = false; scene.add(box, shade); const m = { box, shade, man: null, id: null, kind: '', kit: '', club: '', ready: false, easy: null, home: false, left: false }; men.push(m); return m; }
    function dress(m, q) {
      const p = q || all.get(m.id); if (!p || !m.ready) return; const k = JSON.stringify([p.i, p.look && p.look.kit || 0]); if (k === m.kit) return; m.kit = k; m.man.userData.kit(Wardrobe.kit(p.look && p.look.kit, p.i));
    }
    const of = id => men.find(m => m.id === id);
    /* a golfer for this player. must: they are about to swing, so somebody who only stands about gives theirs up */
    function cast(p, must) {
      const kind = kindOf(p); let m = of(p.id);
      if (!m) {
        m = men.find(q => q.id === null || !all.has(q.id) && !(act && act.m === q)); if (!m && men.length < max) m = golfer();
        if (!m && must) { const free = men.filter(q => !(act && act.m === q)); m = free.find(q => q.kind === kind) || free[0]; } if (!m) return null; m.id = p.id; m.home = false; m.kit = '';
      }
      if (m.kind !== kind && !(m.fail && performance.now() - m.fail < 5000) && !(act && act.m === m)) build(m, kind); else dress(m); return m;
    }
    function crew(list) {
      if (dead) return; all.clear(); list.forEach((p, n) => all.set(p.id, Object.assign({}, p, { n })));
      for (const m of men) if (m.id !== null && !all.has(m.id) && !(act && act.m === m)) { m.id = null; m.box.visible = m.shade.visible = false; }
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
      const near = my && Math.hypot(p.ball.x - my.ball.x, p.ball.z - my.ball.z) < 2.5, d = aside(near ? p.n * .9 + (act && act.near ? 2.1 : 0) : 0, x, z, p.ball.x, p.ball.z); if (d) { const q = my.left ? -1 : 1, on = near ? 1.5 * p.n + .25 : 0; x += Math.cos(my.aim) * q * d + Math.sin(my.aim) * on; z += Math.sin(my.aim) * q * d - Math.cos(my.aim) * on; } spot(m, x, z, a + .25 * s); m.box.visible = true;
    }

    /* ---------- a swing ---------- */
    function play(id, v) {
      if (dead || !Array.isArray(v) || v.length < 17 || !v.every(Number.isFinite) || !P.CLUBS[v[2]]) return false; const old = queue.findIndex(q => q.id === id); if (old >= 0) queue.splice(old, 1); const p = all.get(id); if (!p) return false; queue.push({ id, v, p, at: performance.now() }); return true;
    }
    function begin(q) {
      const p = all.get(q.id) || q.p, m = of(q.id), v = q.v, c = P.CLUBS[v[2]], putt = !!c.putt, left = !!v[9], u = m.man.userData; m.man.position.set(0, 0, 0); m.easy = false; m.left = left; u.stand(false); u.club(c.id, putt); u.set(0, left);
      const fx = Math.sin(v[5]), fz = -Math.cos(v[5]), s = left ? -1 : 1, rx = -fz * s, rz = fx * s, far = u.reach(), on = .045; let x = v[3] - rx * far - fx * on, z = v[4] - rz * far - fz * on, ox = 0, oz = 0;
      const d = aside(0, x, z, v[3], v[4]); if (d) { const k = my.left ? -1 : 1; ox = Math.cos(my.aim) * k * d; oz = Math.sin(my.aim) * k * d; x += ox; z += oz; } spot(m, x, z, Math.atan2(rx, rz)); m.box.visible = true;
      act = { id: q.id, m, v, putt, left, t: 0, ox, oz, near: !!my && Math.hypot(v[3] - my.ball.x, v[4] - my.ball.z) < 2.5, hit: false, at: 0, done: false, top: clamp(v[6], putt ? 8 : 25, 270), back: clamp(v[7], .5, 1.4), down: clamp(v[8], .18, .5) };
      if (act.near) for (const o of men) if (o !== m && !balls.has(o.id)) o.home = false;
      act.at = SET + act.back + TOP + act.down; told.id = p.id; told.name = p.name; told.color = p.color;
      /* the little picture looks the golfer in the face, from a bit behind the line, high enough to clear the ground */
      const h = height(), y = h(x, z), me = act.near && left !== !!my.left, along = me ? 3.7 : -1.35, out = me ? 1.7 : 4.25, cx = x + rx * out + fx * along, cz = z + rz * out + fz * along;      // somebody who faces you is seen from up the line: your own golfer would stand in the way
      let top = y + 1.3; for (let i = 1; i <= 4; i++) { const k = i / 4; top = Math.max(top, h(x + (cx - x) * k, z + (cz - z) * k) + .45); } cam.position.set(cx, top, cz); cam.lookAt(x + rx * .2, y + 1.02, z + rz * .2); cam.updateMatrixWorld();
      drop(q.id); const b = launch(p, act); b.mesh.position.set(v[3] + ox, h(v[3] + ox, v[4] + oz) + .0214, v[4] + oz); balls.set(q.id, b);
    }
    function launch(p, a) {
      const v = a.v, mesh = new T.Mesh(box, new T.MeshLambertMaterial({ color: p.color, emissive: p.color, emissiveIntensity: .45 })), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(TRAIL * 3), 3)); g.setDrawRange(0, 0);
      const trail = new T.Line(g, new T.LineBasicMaterial({ color: p.color, transparent: true, opacity: .85, fog: false, toneMapped: false })); trail.frustumCulled = false; trail.visible = !a.putt;
      /* a ball far away is drawn bigger, by whoever looks at it: the big picture and the small one each get their own size */
      mesh.frustumCulled = false; mesh.onBeforeRender = (R, s, view) => { const e = view.matrixWorld.elements, q = mesh.position, r = Math.max(1, Math.hypot(e[12] - q.x, e[13] - q.y, e[14] - q.z) * (a.putt ? .16 : .24)); mesh.scale.setScalar(r); mesh.updateMatrix(); mesh.matrixWorld.copy(mesh.matrix); };
      scene.add(mesh, trail); const y = height()(v[3], v[4]);
      const live = { x: v[3], y: y + .02, z: v[4], vx: v[10], vy: v[11], vz: v[12], w: v[13], ax: v[14], ay: v[15], az: v[16], air: !a.putt, acc: 0 }, b = { id: p.id, k: v[1], k0: p.strokes || 0, px: p.ball ? p.ball.x || .001 : 0, pz: p.ball ? p.ball.z : 0, x: v[3], z: v[4], ox: a.ox, oz: a.oz, putt: a.putt, mesh, trail, n: 0, since: 0, fly: false, t: 0, idle: 0, sure: false, live, env: env(a.putt) };
      const e = pin(); b.over = a.putt ? Math.max(1, Math.hypot(e.x - v[3], e.z - v[4]) * .9) : 60; return b;
    }
    function drop(id) { const b = balls.get(id); if (!b) return; balls.delete(id); scene.remove(b.mesh, b.trail); b.mesh.material.dispose(); b.trail.geometry.dispose(); b.trail.material.dispose(); }
    function finish(id) { drop(id); const m = of(id); if (m && !(act && act.m === m)) m.home = false; ended(id); }
    function fly(b, dt) {
      const q = b.live, e = pin(), hit = bump(); b.t += dt; q.acc += Math.min(dt, .1);
      while (q.acc >= STEP && !q.done) {
        q.acc -= STEP; P.step(q, STEP, b.env); if (!b.putt && q.air && hit) hit(q, STEP);
        if (!q.air) { const r = Math.hypot(q.x - e.x, q.z - e.z), c = cup(); if (r < c && Math.hypot(q.vx, q.vz) < 1.75 * (1.12 - .75 * r / c)) { q.done = 'cup'; q.x = e.x; q.z = e.z; q.y = e.y - .1; } }
      }
      const k = 1 - clamp(Math.hypot(q.x - b.x, q.z - b.z) / b.over, 0, 1), x = q.x + b.ox * k, z = q.z + b.oz * k; b.mesh.position.set(x, q.air || q.done === 'cup' ? q.y + .0214 : height()(x, z) + .0214, z);
      if (!b.putt && b.n < TRAIL && (b.since += dt) > .045) { b.since = 0; const a = b.trail.geometry.attributes.position; a.setXYZ(b.n++, x, q.y + .05, z); a.needsUpdate = true; b.trail.geometry.setDrawRange(0, b.n); }
      if (q.done === 'cup' || q.done === 'water') b.mesh.visible = false;
    }

    /* ---------- every picture ---------- */
    function frame(dt, t, s) {
      if (dead) return; my = s && s.ball ? s : null; tick++; const now = performance.now();
      while (queue.length && now - queue[0].at > OLD * 1000) queue.shift();
      if (!act && !(s && s.hold)) for (let i = 0; i < queue.length; i++) { const q = queue[i], m = cast(all.get(q.id) || q.p, true); if (m && m.ready) { queue.splice(i, 1); begin(q); break; } }
      if (act) {
        const a = act, m = a.m, u = m.man.userData; a.t += dt; const back = a.t - SET, down = back - a.back - TOP;
        if (!a.hit) {
          if (back > 0) u.go(down < 0 ? a.top * (.5 - .5 * Math.cos(Math.PI * clamp(back / a.back, 0, 1))) : a.top * Math.max(0, 1 - clamp(down / a.down, 0, 1) ** 1.7), a.left);
          if (down >= a.down) { a.hit = true; u.swing(); const b = balls.get(a.id); if (b) b.fly = true; }
        }
        const after = a.t - a.at; if (after < HOLD) u.flow(dt, t); if (after > HOLD + .45) { if (a.near) for (const o of men) if (!balls.has(o.id)) o.home = false; act = null; m.home = false; m.stay = !!balls.get(a.id); if (!all.has(m.id)) { m.id = null; m.box.visible = m.shade.visible = false; } }
      }
      for (const [id, b] of balls) {
        if (!b.fly) continue; if (!b.live.done) { fly(b, dt); if (!b.live.done) continue; } b.idle += dt; if (!(act && act.id === id) && (b.sure && b.idle > .25 || b.live.done === 'cup' && b.idle > 1 || !all.has(id) || b.idle > WAIT)) finish(id);
      }
      /* you moved to another ball or turned: those standing near you step aside again */
      const still = my && Math.hypot(my.ball.x - seen.x, my.ball.z - seen.z) < .5 && Math.abs(my.aim - seen.a) < .12 && my.putt === seen.p; if (my && !still) { seen.x = my.ball.x; seen.z = my.ball.z; seen.a = my.aim; seen.p = my.putt; }
      for (let i = 0; i < men.length; i++) {
        const m = men[i], p = all.get(m.id), on = act && act.m === m; if (on) { m.shade.visible = m.box.visible = true; continue; } if (!m.ready || !p) { m.box.visible = m.shade.visible = false; continue; }
        if (balls.has(m.id)) { if (!m.stay) m.home = false; }      // the finish is held until the ball has stopped
        else if (!m.home || my && !still) { m.stay = false; rest(m, p); }
        const d = my ? Math.hypot(m.box.position.x - my.ball.x, m.box.position.z - my.ball.z) : 0; m.box.visible = m.shade.visible = (!!p.ball || m.stay) && !(my && my.putt) && d < GONE;
        if (m.box.visible && m.home && d < FAR && (tick + i) % 3 === 0) m.man.userData.idle(t + p.n * 1.7);
      }
    }
    function acting() { return act && act.t - act.at < SHOW ? told : null; }
    function clear() { queue.length = 0; act = null; for (const id of [...balls.keys()]) drop(id); for (const m of men) { m.home = m.stay = false; m.box.visible = m.shade.visible = false; } for (const p of all.values()) p.ball = null; seen.x = 1e9; }
    function dispose() { if (dead) return; clear(); dead = true; for (const m of men) { m.turn++; if (m.man) m.man.userData.dispose(); scene.remove(m.box, m.shade); m.shade.material.dispose(); } men.length = 0; all.clear(); box.dispose(); flat.dispose(); }
    return { crew, play, frame, acting, busy: id => balls.has(id) || !!act && act.id === id, clear, dispose, get men() { return men; }, get act() { return act; }, get balls() { return balls; }, get queue() { return queue; } };
  }
  return { make };
})();
