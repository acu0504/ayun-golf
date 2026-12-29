/* Shot replays: every shot is remembered as the path its ball really took, and the best one of the hole and of the round can be watched again in slow motion and saved as a clip.
   js/main.js tells it about the shots: round() a new round, hole() a new hole, start(shot) at the hit, note(ball) on every small step of the flight, end(...) when it stops.
   button(last) is the button for a score card, open(last) shows the replay over the card. The picture is the game's own 3D scene; the game itself waits (frame() takes over) until it closes.
   A clip is made on this device, picture by picture, so it is smooth on a slow computer too. It goes nowhere unless the player sends it. */
window.Replay = (() => {
  const T = THREE, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const HZ = 60, SKIP = 240 / HZ;      // the flight is worked out 240 times a second; every fourth place is kept
  let X = null, now = null, ticks = 0, bestH = null, bestR = null;

  /* ---------- remembering ---------- */
  const round = () => { now = bestH = bestR = null; }, hole = () => { now = bestH = null; };
  const start = s => { now = { ...s, p: [s.from.x, s.from.y, s.from.z], land: -1 }; ticks = 0; };
  function note(b) { if (!now) return; if (b.landed && now.land < 0) now.land = now.p.length / 3; if (++ticks % SKIP === 0 || b.done) now.p.push(b.x, b.y, b.z); }
  /* how good a shot was: holing out counts most, then finishing close, then a long drive that found grass */
  function worth(s) {
    if (s.done === 'water' || s.done === 'out') return 0; const putt = s.club.putt;
    if (s.done === 'cup') return putt ? 120 + 40 * s.was : 1000 + s.was; if (putt) return 0;
    const near = s.lie === 2 ? 420 * Math.max(0, 1 - s.togo / 12) * Math.min(1, s.was / 60) : 0; return Math.max(near, s.far * (s.lie === 1 || s.lie === 2 || s.lie === 5 ? 1.1 : s.lie === 0 ? .6 : .3)) + (s.score || 0);
  }
  /* done: how it ended, was: metres to the hole before, togo: after, far: metres it went, lie: what it lies on */
  function end(o) { const s = now; now = null; if (!s || s.p.length < 12) return; Object.assign(s, o); s.worth = worth(s); if (s.worth < 90) return; if (!bestH || s.worth > bestH.worth) bestH = s; if (!bestR || s.worth > bestR.worth) bestR = s; }

  const metres = d => d < 10 ? `${d.toFixed(1)} m` : `${Math.round(d)} m`;
  function title(s) { if (s.done === 'cup') return s.stroke === 1 ? 'Hole in one!' : `Holed from ${metres(s.was)}`; return s.lie === 2 && s.togo < 12 ? `${s.club.name} to ${metres(s.togo)}` : `${s.club.name}, ${metres(s.far)}`; }
  const where = s => [s.name, `${s.holeName}, ${s.title}`].filter(Boolean).join(' \u00b7 ');
  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.500l12 7.500-12 7.500z"/></svg>';
  function button(last) { const s = last ? bestR : bestH; return !s || !X ? '' : `<button class="rpb" data-a="replay">${PLAY}<span><b>${last ? 'Watch the best shot of the round' : 'Watch the best shot again'}</b><small>${esc([s.name, title(s), last ? s.holeName : ''].filter(Boolean).join(' \u00b7 '))}</small></span></button>`; }

  /* ---------- playing it ---------- */
  const eye = new T.Vector3(), look = new T.Vector3(), ball = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  let on = false, S = null, st = null, H = null, view = null, sink = null, tall = false, clock = 0;
  const at = (f, v = ball) => { const p = S.p, n = p.length / 3 - 1, k = clamp(f * HZ, 0, n), i = Math.min(n - 1, Math.floor(k)), q = k - i, j = i * 3; return v.set(p[j] + (p[j + 3] - p[j]) * q, p[j + 1] + (p[j + 4] - p[j + 1]) * q, p[j + 2] + (p[j + 5] - p[j + 2]) * q); };
  /* the line behind the ball: a thin ribbon that always faces the camera and fades at its tail */
  const N = 110, geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 6), 3)); { const col = new Float32Array(N * 8), ix = []; for (let i = 0; i < N; i++) { for (let k = 0; k < 2; k++) col.set([1, .1, .05, Math.min(1, (i / (N - 1)) ** .7 * 1.15)], (i * 2 + k) * 4); if (i) { const q = i * 2; ix.push(q - 2, q - 1, q, q - 1, q + 1, q); } } geo.setAttribute('color', new T.BufferAttribute(col, 4)); geo.setIndex(ix); }
  const line = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, toneMapped: false })); line.frustumCulled = false; line.renderOrder = 7;
  function ribbon(f) {
    line.visible = st.hit && f > .03; if (!line.visible) return; const f0 = st.cam === 'climb' ? 0 : Math.max(0, f - 3), p = geo.attributes.position; at(f0, a);
    for (let i = 0; i < N; i++) { at(f0 + (f - f0) * i / (N - 1), b); const j = Math.min(N - 1, i + 1); at(f0 + (f - f0) * j / (N - 1), c); c.sub(i < N - 1 ? b : a); const d = b.distanceTo(X.cam.position), w = d * .003 * X.cam.fov / 45; c.cross(a.copy(b).sub(X.cam.position)); if (c.lengthSq() > 1e-12) c.setLength(w); const y = b.y + .03; p.setXYZ(i * 2, b.x + c.x, y + c.y, b.z + c.z); p.setXYZ(i * 2 + 1, b.x - c.x, y - c.y, b.z - c.z); a.copy(b); }
    p.needsUpdate = true;
  }

  const fw = () => ({ x: Math.sin(S.aim), z: -Math.cos(S.aim) }), height = (x, z) => X.course().height(x, z);
  /* is anything in the way between the camera and a point? Counts how much of the line is inside trees, houses or a hill */
  function blocked(p, q) { const g = X.course(), n = 26; let k = 0; for (let i = 0; i < n; i++) { b.lerpVectors(p, q, i / n); if (g.inside(b) || b.y < g.height(b.x, b.z) + .12) k++; } return k; }
  /* where the camera waits for the ball: ahead of it, to one side, with a clear view of the landing and of the end */
  function perch() {
    const putt = S.club.putt, T1 = (S.p.length / 3 - 1) / HZ, e = at(T1, new T.Vector3()), l = at(Math.max(0, (S.land < 0 ? T1 / 2 : S.land / HZ) - .7), new T.Vector3()); let dx = e.x - l.x, dz = e.z - l.z, m = Math.hypot(dx, dz); if (m < .5) { dx = fw().x; dz = fw().z; m = 1; } dx /= m; dz /= m;
    let best = null, low = 1e9; const focus = e.clone(); focus.y += putt ? .05 : .5;
    for (const r of putt ? [2.4] : [11, 8, 15]) for (const t of [.45, -.45, .9, -.9, 1.35, -1.35, .1, 2.1, -2.1, 2.7]) {
      const x = e.x + (dx * Math.cos(t) - dz * Math.sin(t)) * r, z = e.z + (dx * Math.sin(t) + dz * Math.cos(t)) * r, v = new T.Vector3(x, Math.max(height(x, z) + (putt ? .5 : 1.7), e.y + (putt ? .4 : 1.2)), z), k = (X.course().inside(v) ? 40 : 0) + blocked(v, focus) * 3 + blocked(v, l); if (k < low) { low = k; best = v; } if (!k) return v;
    }
    return best;
  }
  function plan() {
    const n = (S.p.length / 3 - 1) / HZ, L = S.land < 0 ? null : S.land / HZ, putt = !!S.club.putt, f = fw(), s = S.left ? -1 : 1, r = { x: -f.z * s, z: f.x * s }, o = S.from, y = height(o.x, o.z), put = (k, q, h) => { const x = o.x + f.x * k + r.x * q, z = o.z + f.z * k + r.z * q; return new T.Vector3(x, Math.max(y + h, height(x, z) + .45), z); };
    H = { T: n, L, putt, f, r, end: perch(), back: Math.min(1.4, Math.max(.5, S.bt || .9)), down: clamp(S.dt || .3, .18, .6), top: clamp(S.top || 200, 8, 235) };
    H.side = put(1.5, tall ? 4.9 : 4.1, 1.05); H.low = put(-2.5, .6, .8); H.tee = put(-6.5, 2.6, 2.9); const body = new T.Vector3(o.x - r.x * .5, y + 1, o.z - r.z * .5); if (!putt && blocked(H.side, body) > 1) H.side = put(-4.4, 1.7, 1.7);
    /* when the picture changes from one camera to the next */
    H.cut1 = putt ? n > 1.6 && S.was > 2.5 ? n * .5 : 1e9 : .5; H.cut2 = putt || L == null || L < 2.4 ? H.cut1 : L - 1.5;
  }
  /* how fast time runs, f seconds after the hit. The swing, the landing and the ball dropping are slow; the long middle is not */
  function speed(f) {
    if (f < .03) return .1; if (f < .14) return .3; const cup = S.done === 'cup' && f > H.T - .8 ? .35 : 0; if (cup) return cup; if (H.putt || H.L == null) return Math.max(.8, (H.T - 1) / 3.5);
    if (f < .5) return .6; if (f < H.L - 1.1) return Math.max(1, (H.L - 1.6) / 3.2); if (f < H.L + .4) return .4; return Math.max(.8, (H.T - H.L - 1) / 2.2);
  }
  const quiet = () => X.sound() === false;
  function hear(kind) { if (quiet()) return; const wood = /^(D|\dW|\dH)$/.test(S.club.id), k = kind === 'hit' ? S.club.putt ? ['putt2', .4] : wood ? ['drive2', .9] : S.was < 45 ? ['chip2', .6] : ['iron2', .8] : kind === 'cup' ? ['cup1', .8] : [S.lie === 3 ? 'sand1' : S.lie === 0 ? 'rough1' : 'turf1', .5]; if (sink) sink.push({ t: st.el, name: k[0], gain: k[1] }); else Sounds.play(k[0], { gain: k[1] }); }
  function rewind() { X.pose(S); st = { s: -(H.back + H.down + .45), f: 0, v: .9, el: 0, hold: 0, hit: false, swung: false, landed: false, cam: '' }; }
  /* one step of the replay. Answers true when it is over */
  function step(dt) {
    const g = X.man.userData; st.el += dt; const want = st.hit ? speed(st.f) : st.s < -H.down - .05 ? .9 : st.s < -.07 ? .28 : .13; st.v += (want - st.v) * (1 - Math.exp(-dt * 11)); const d = dt * st.v; clock += d;
    if (!st.hit) {
      st.s += d; const s = st.s, up = clamp((s + H.back + H.down) / H.back, 0, 1), k = clamp((s + H.down) / H.down, 0, 1);
      if (!st.swung) { if (s < 0) g.go(s < -H.down ? H.top * ease(up) : H.top * (1 - k * k), S.left); else { st.swung = true; g.swing(); } }
      g.flow(d, clock); if (st.swung && (g.now() <= 1 || s > .25)) { st.hit = true; hear('hit'); }      // the ball goes when the club is there
    } else {
      if (st.f < 1.6) g.flow(d, clock); if (st.f < H.T) st.f = Math.min(H.T, st.f + d); else st.hold += dt;
      if (!st.landed && H.L != null && st.f >= H.L) { st.landed = true; if (S.done !== 'cup' || H.T - H.L > .2) hear('land'); } if (!st.in && S.done === 'cup' && st.f >= H.T) { st.in = true; hear('cup'); }
    }
    return st.hold > 1.5;
  }
  /* the cameras: beside the golfer, behind the tee as the ball climbs, then waiting where it comes down. A putt has one behind the ball and one at the hole */
  function film(dt) {
    const f = st.f, cam = X.cam, o = S.from; at(f); const k = f < H.cut1 ? 'swing' : f < H.cut2 ? 'climb' : 'end', fresh = st.cam !== k; st.cam = k; let fov = 44;
    if (k === 'swing' && H.putt) { eye.copy(H.low); b.set(o.x + H.f.x * Math.min(3, S.was * .6), o.y + .1, o.z + H.f.z * Math.min(3, S.was * .6)); if (st.hit) b.lerp(ball, .7 * ease(f / 1.2)); fov = tall ? 56 : 46; }
    else if (k === 'swing') { eye.copy(H.side); eye.x -= H.f.x * st.el * .1; eye.z -= H.f.z * st.el * .1; b.set(o.x - H.r.x * .45, o.y + 1, o.z - H.r.z * .45); if (st.hit) b.lerp(ball, ease(f / .6) * .8); fov = tall ? 48 : 42; }
    else if (k === 'climb') { eye.copy(H.tee); b.copy(ball); fov = clamp(46 - 26 * ease(f / Math.max(1, H.cut2) * 1.2), 20, 46); }
    else { eye.copy(H.end); b.copy(ball); b.y += H.putt ? .02 : .25; const d = eye.distanceTo(ball); fov = H.putt ? 42 : clamp(2 * Math.atan(4.2 / d) * 57.3, 15, 46); if (tall) fov = Math.min(56, fov * 1.25); }
    if (fresh) { look.copy(b); view = fov; } else { const q = 1 - Math.exp(-dt * (k === 'swing' ? 7 : 11)); look.lerp(b, q); view += (fov - view) * (1 - Math.exp(-dt * 5)); }
    cam.position.copy(eye); cam.lookAt(look); if (Math.abs(cam.fov - view) > .01) { cam.fov = view; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
    const r = Math.max(1, eye.distanceTo(ball) * .2 * view / 45), up = height(ball.x, ball.z); X.ball.position.set(ball.x, ball.y + .0214 * r, ball.z); X.ball.scale.setScalar(r); X.shade.position.set(ball.x, up + .02, ball.z); X.shade.scale.setScalar(.03 * r); X.man.visible = X.feet.visible = k !== 'end' || H.putt;
    ribbon(f); X.air(clock, { x: X.ball.position.x, y: X.ball.position.y, z: X.ball.position.z, fly: st.hit && f < H.T }, f);
  }

  /* ---------- the screen ---------- */
  let box = null, el = {}, shown = [], url = '', file = null, making = false, stopped = false, pt = 0, over = false, busy = false;
  const can = () => !Real.tv && window.isSecureContext && 'VideoEncoder' in window && 'VideoFrame' in window;
  function build() {
    box = document.createElement('dialog'); box.id = 'rep'; box.setAttribute('aria-label', 'Shot replay'); document.body.append(box);
    box.innerHTML = '<div class="rp-t"><i>Replay</i><h2 tabindex="-1"></h2><p></p></div><video playsinline controls loop hidden></video><div class="rp-b"><p role="status"></p><u hidden><b></b></u><div></div></div>'; const q = s => box.querySelector(s);
    el = { h: q('h2'), p: q('.rp-t p'), film: q('video'), note: q('.rp-b p'), bar: q('u'), fill: q('u b'), row: q('.rp-b div') }; box.addEventListener('cancel', e => { e.preventDefault(); shut(); });
  }
  const add = (t, cls, go, a) => { const e = document.createElement('button'); e.type = 'button'; e.className = 'btn ' + cls; e.textContent = t; e.onclick = go; if (a) e.dataset.a = a; el.row.append(e); return e; };
  function buttons() {
    el.row.textContent = ''; el.bar.hidden = !making; if (making) { add('Cancel', '', () => { stopped = true; }, 'x').focus(); return; }
    if (file) {
      const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1; let ok = false; try { ok = !!navigator.canShare && navigator.canShare({ files: [file] }); } catch (e) { }
      const save = () => { const l = document.createElement('a'); l.href = url; l.download = file.name; document.body.append(l); l.click(); l.remove(); el.note.textContent = 'Saved to your downloads.'; };
      if (ok) add(ios ? 'Share or save' : 'Share', 'hot', async () => { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') { el.note.textContent = 'Sharing didn\'t open.'; if (ios) add('Save', '', save); } } }); if (!ok || !ios) add('Save', ok ? '' : 'hot', save);
    } else { add('Watch again', '', again); if (can()) add('Save as a clip', 'hot', make); }
    add('Close', '', shut, 'x'); if (!el.row.contains(document.activeElement)) (el.row.querySelector('.hot') || el.row.firstChild).focus({ preventScroll: true });
  }
  function again() { over = false; rewind(); el.note.textContent = ''; }
  function drop() { el.film.pause(); el.film.removeAttribute('src'); el.film.load(); el.film.hidden = true; if (url) URL.revokeObjectURL(url); url = ''; file = null; }
  function size(w, h, r) { X.R.setPixelRatio(r); X.R.setSize(w, h, false); X.cam.aspect = w / h; X.cam.clearViewOffset(); X.cam.updateProjectionMatrix(); const was = tall; tall = w < h; return was !== tall; }
  const fit = () => { if (on && !making && !busy && S && H) { if (size(innerWidth, innerHeight, X.ratio())) { plan(); again(); } else if (over) { film(0); X.draw(); } } }; addEventListener('resize', () => setTimeout(fit));
  let back = null;
  async function open(last) {
    const s = last ? bestR : bestH; if (on || !s || !X) return; on = busy = true; S = s; over = stopped = false; if (!box) build(); el.h.textContent = title(s); el.p.textContent = where(s); el.note.textContent = 'Getting the hole ready...'; el.row.textContent = ''; el.bar.hidden = true; document.documentElement.classList.add('rp'); box.showModal(); el.h.focus();
    await new Promise(r => setTimeout(r, 60));
    try {
      back = X.go(s); await X.dress(s); shown = X.scene.children.map(o => [o, o.visible]); const keep = X.keep(); for (const o of X.scene.children) if (!o.isLight && !keep.includes(o)) o.visible = false; for (const o of [X.man, X.ball, X.shade, X.feet]) o.visible = true;
      X.scene.add(line); size(innerWidth, innerHeight, X.ratio()); tall = innerWidth < innerHeight; plan(); rewind(); pt = 0; el.note.textContent = ''; busy = false; buttons();
    } catch (e) { console.error('replay', e); busy = false; shut(); }
  }
  function shut() {
    if (!on) return; if (busy) return; if (making) { stopped = true; return; } on = false; drop(); X.scene.remove(line); for (const [o, v] of shown) o.visible = v; shown = []; H = st = null; if (box.open) box.close(); document.documentElement.classList.remove('rp'); if (back) back(); back = null; X.layout();
  }
  function frame(ms) {
    if (!on || busy || making || !st || file || document.hidden) { pt = ms; return; } if (over || ms - pt < 15) return; const dt = pt ? Math.min(.06, (ms - pt) / 1000) : .016; pt = ms; if (step(dt)) over = true; film(dt); X.draw();
  }

  /* ---------- the clip ---------- */
  const FPS = 30;
  /* the words on the clip, drawn once and laid over every picture */
  async function words(w, h) {
    const font = (px, k) => `${k} ${px}px Archivo, system-ui, "Segoe UI", sans-serif`; await Promise.all([font(40, 850), font(24, 600)].map(f => document.fonts.load(f).catch(() => 0)));
    const cv = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = cv.getContext('2d'), m = 36, fitted = (t, px, k, max) => { do g.font = font(px, k); while (g.measureText(t).width > max && (px -= 2) > 16); g.fillText(t, m, y); }; let y = h - 78; const s = g.createLinearGradient(0, h - 230, 0, h); s.addColorStop(0, '#06201a00'); s.addColorStop(1, '#06201ad0'); g.fillStyle = s; g.fillRect(0, h - 230, w, 230);
    g.fillStyle = '#fffdf6'; fitted(title(S), 50, 850, w - 2 * m); y = h - 38; g.fillStyle = '#e4ecd8'; fitted(where(S), 25, 600, w - 2 * m); g.font = font(30, 850); g.shadowColor = '#06201a99'; g.shadowBlur = 8; g.fillStyle = '#fffdf6'; g.fillText('TrueArc', m, 58); const x = m + g.measureText('TrueArc').width + 8; g.font = font(30, 400); g.fillStyle = '#f6dc8c'; g.fillText('Beta', x, 58); return cv;
  }
  async function picker(w, h) { for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42002a', 'avc1.42001f']) for (const more of [{ hardwareAcceleration: 'prefer-hardware' }, {}]) { const q = { codec, width: w, height: h, framerate: FPS, bitrate: 5e6, avc: { format: 'avc' }, ...more }; try { if ((await VideoEncoder.isConfigSupported(q)).supported) return q; } catch (e) { } } return null; }
  /* the sounds of the shot, mixed into one track. Any trouble here only means a silent clip */
  async function track(list, secs) {
    try {
      if (!list.length || !('AudioEncoder' in window)) return null; const rate = 44100, q = { codec: 'mp4a.40.2', sampleRate: rate, numberOfChannels: 1, bitrate: 128000 }; if (!(await AudioEncoder.isConfigSupported(q)).supported) return null; const mix = await blend(list, secs, rate); if (!mix) return null;
      const chunks = []; let asc = null, bad = null; const enc = new AudioEncoder({ output(k, m) { const d = new Uint8Array(k.byteLength); k.copyTo(d); chunks.push(d); const x = m && m.decoderConfig && m.decoderConfig.description; if (x) asc = new Uint8Array(ArrayBuffer.isView(x) ? x.buffer.slice(x.byteOffset, x.byteOffset + x.byteLength) : x.slice(0)); }, error(e) { bad = e; } }); enc.configure(q);
      for (let i = 0; i < mix.length; i += 1024) { const d = new Float32Array(1024); d.set(mix.subarray(i, i + 1024)); const t = new AudioData({ format: 'f32-planar', sampleRate: rate, numberOfFrames: 1024, numberOfChannels: 1, timestamp: Math.round(i / rate * 1e6), data: d }); enc.encode(t); t.close(); } await enc.flush(); enc.close(); return bad || !chunks.length ? null : { rate, channels: 1, asc: asc || new Uint8Array([0x12, 0x08]), chunks };
    } catch (e) { console.warn('clip sound', e); return null; }
  }
  async function blend(list, secs, rate) {
    if (!await Sounds.need([...new Set([...list.map(q => q.name), 'breeze'])])) return null; const o = new OfflineAudioContext(1, Math.ceil(secs * rate), rate), play = (n, t, v, loop) => { const k = Sounds.clip(n); if (!k) return; const s = o.createBufferSource(), g = o.createGain(); s.buffer = k.b; g.gain.value = v; if (loop && k.to) { s.loop = true; s.loopStart = k.from; s.loopEnd = k.to; } s.connect(g).connect(o.destination); s.start(t, k.from); };
    play('breeze', 0, .25, true); for (const q of list) play(q.name, q.t, q.gain); return (await o.startRendering()).getChannelData(0);
  }
  async function make() {
    if (making || busy) return; making = true; stopped = false; el.note.textContent = 'Making your clip...'; el.fill.style.width = '0'; buttons(); const small = Real.pick.safe, L = small ? 960 : 1280, K = small ? 540 : 720, up = innerWidth < innerHeight, w = up ? K : L, h = up ? L : K; let enc = null, bad = null, out = null;
    try {
      const q = await picker(w, h); if (!q) throw Object.assign(new Error('no H.264 here'), { plain: 'This browser can\'t make clips. Try Chrome, Edge or Safari.' }); const over_ = await words(w, h), cv = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = cv.getContext('2d', { alpha: false }), video = []; let avcC = null;
      enc = new VideoEncoder({ output(k, m) { const d = new Uint8Array(k.byteLength); k.copyTo(d); video.push({ data: d, key: k.type === 'key' }); const x = m && m.decoderConfig && m.decoderConfig.description; if (x && !avcC) avcC = new Uint8Array(ArrayBuffer.isView(x) ? x.buffer.slice(x.byteOffset, x.byteOffset + x.byteLength) : x.slice(0)); }, error(e) { bad = e; } }); enc.configure(q);
      size(w, h, 1); plan(); rewind(); sink = []; let n = 0, end = false; const all = length();
      while (!end && n < FPS * 30) {
        if (stopped) return; if (bad) throw bad; end = step(1 / FPS); film(1 / FPS); X.draw(); g.drawImage(X.R.domElement, 0, 0, w, h); g.drawImage(over_, 0, 0); const v = new VideoFrame(cv, { timestamp: Math.round(n * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); enc.encode(v, { keyFrame: n % 60 === 0 }); v.close(); n++;
        el.fill.style.width = Math.min(97, 97 * n / FPS / all) + '%'; do await new Promise(r => setTimeout(r)); while (enc.encodeQueueSize > 4 && !bad && !stopped);
      }
      await enc.flush(); if (bad) throw bad; if (stopped) return; if (!avcC || !video.length) throw new Error('empty clip'); const list = sink; sink = null; const audio = await track(list, n / FPS); if (stopped) return;
      out = new File([Mp4.file({ w, h, fps: FPS, avcC, video, audio })], `truearc-${S.course}-hole-${S.n + 1}.mp4`, { type: 'video/mp4' }); el.fill.style.width = '100%';
    } catch (e) { console.warn('clip', e); el.note.textContent = e.plain || 'The clip could not be made. Please try again.'; }
    finally {
      sink = null; making = false; try { if (enc && enc.state !== 'closed') enc.close(); } catch (e) { } if (stopped) el.note.textContent = '';
      size(innerWidth, innerHeight, X.ratio()); plan(); if (out) { over = true; file = out; url = URL.createObjectURL(out); el.film.src = url; el.film.hidden = false; el.film.play().catch(() => { }); el.note.textContent = 'Your clip is ready.'; } else again(); buttons();
    }
  }
  /* how long the replay takes, near enough for the progress bar */
  function length() { let t = (H.back + .45) / .9 + (H.down - .07) / .28 + .07 / .13 + 1.5; for (let f = 0; f < H.T; f += .02) t += .02 / speed(f); return t; }
  return { init(x) { X = x; }, round, hole, start, note, end, button, open, shut, frame, get on() { return on; }, get best() { return { hole: bestH, round: bestR }; }, get test() { return { st, H, S, over, making, file, blend, step, film, plan, rewind }; } };
})();
