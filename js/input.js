/* Turns the phone's motion sensor, a controller, the camera, or a finger into swings. */
const Input = (() => {
  const VENDOR = new URL('vendor/', document.baseURI).href, wait = ms => new Promise(r => setTimeout(r, ms));
  let perm = null, mode = null, det = null, trk = null, h = {}, armed = false, landmarker = null, stream = null, seen = 0, raf = 0, left = false, putt = false, chip = false, part = false, omega = 0, wake = null;
  if (window.claude && claude.use) claude.use('permissions').then(p => perm = p, () => { });
  const video = document.getElementById('cam');

  /* the hosting page may have to say yes before the browser asks */
  async function allow(what) { if (!perm || !perm.request) return; try { if (perm.state && await perm.state(what) === 'unavailable') throw Object.assign(new Error('unavailable'), { blocked: true }); await perm.request([what]); } catch (e) { if (e.blocked) throw e; } }
  function make(src) {
    level = face = null; tape = []; echo = src === 'pad' ? new Feel.Echo(GUESS.pad()) : null;
    det = new Swing.Detector(src, { ready: () => h.ready(), back: () => h.back && h.back(), top: () => h.top && h.top(), small: () => h.small && h.small(), impact: r => h.impact(r), finish: s => h.finish(s), cancel: w => h.cancel(w) });
    det.putt = putt; det.chip = chip; det.part = part; det.left = left; trk = src === 'motion' || src === 'pad' ? new Swing.MotionTracker(det) : src === 'camera' ? new Swing.BodyTracker(det) : src === 'stick' ? new Swing.StickTracker(det) : null; if (trk) trk.left = left; if (src === 'pad') trk.anyAxis = true; clock = new Swing.Clock(); if (src === 'motion') trk.gravity = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? -1 : 1;   /* Apple reports gravity the other way up */ mode = src;
  }
  /* before a swing the game can hold the sensor back until the club is held right: gate(face, turning speed) says true to let it through, 'again' to start over */
  let clock = null, gate = null; const pass = t => { if (!gate || trk.n || det.state !== 'idle' && det.state !== 'address') return true; const g = gate(face, omega, t); if (g === true) return true; if (g === 'again' || trk.set) { trk.clear(); det.reset(); } trk.lt = t; return false; };
  /* the last seconds of raw sensor readings. They stay in this page: nothing is stored or sent unless the player presses the button that saves them */
  let tape = []; const keep = (w, a, t) => { const now = performance.now(); if (mode === 'pad' && echo) echo.rest(a, now); tape.push([t, ...w, ...a, now]); if (tape.length > 400 && t - tape[0][0] > 14) tape.splice(0, 200); };
  /* how long this player's controller takes to feel a buzz, in milliseconds: measured from the buzz at every beep */
  let echo = null; const GUESS = { pad: () => /Blue/.test(Pad.link) ? 45 : 15, motion: () => 30 };
  let level = null, face = null; const flat = (w, a, t, pad) => { level = level || new Swing.Level(); level.push(w, a, t, pad ? 1 : trk.gravity); if (level.u) face = Swing.facing(level.u, pad, left); };
  let since = 0, early = -9; const EARLY = 'Too early. Hold still, then swing after the beep';
  function onMotion(e) {
    const r = e.rotationRate, a = e.accelerationIncludingGravity; if (!r || r.alpha == null || !a || a.x == null) return; seen++;
    const k = Math.PI / 180, w = [r.alpha * k, r.beta * k, r.gamma * k]   /* alpha, beta, gamma are about x, y, z here, unlike deviceorientation */; omega = Math.hypot(...w); if (mode !== 'motion') return; const t = clock.at(e.timeStamp / 1000); flat(w, [a.x, a.y, a.z], t, false); keep(w, [a.x, a.y, a.z], t);
    if (armed && !trk.set && det.state === 'idle' && omega > 7 && t - since > 1.2) early = t; if (!armed) { since = t; early = -9; }      // a full swing before the beep: say so, or it looks as if the game missed it
    if (!armed || !pass(t)) { if (armed && t - early < .1) h.hint(EARLY); return; }
    const s = trk.push(w, [a.x, a.y, a.z], t); h.hint(det.state === 'idle' ? trk.hint || (t - early < 2.5 ? EARLY : 'Hold still until it beeps') : ''); if (s && det.state !== 'idle') h.live(s);
  }
  async function motion() {
    const fail = m => Object.assign(new Error(m), { friendly: true }), inApp = 'Motion is blocked here. If you opened this inside another app, open it in Safari or Chrome instead.';
    if (!window.DeviceMotionEvent) throw fail('This device has no motion sensor. Try the camera or your finger.');
    const ask = DeviceMotionEvent.requestPermission && (() => DeviceMotionEvent.requestPermission());
    let ok = !ask; if (ask) try { ok = await ask() === 'granted'; } catch (e) { }
    if (!ok || perm) { try { await allow('motion'); } catch (e) { throw fail(inApp); } }
    if (!ok) { try { ok = await ask() === 'granted'; } catch (e) { if (perm) throw fail('Almost there. Tap Phone motion once more to finish allowing it.'); throw fail(inApp); } if (!ok) throw fail('Motion access was declined. In Safari, close this tab and open the page again to be asked again.'); }
    seen = 0; removeEventListener('devicemotion', onMotion); addEventListener('devicemotion', onMotion);
    for (let i = 0; i < 15 && !seen; i++) await wait(100);
    if (!seen) throw fail(/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? inApp : 'No motion sensor found on this device. Open this page on your phone, or use the camera.');
    stopCam(); Pad.close(); make('motion'); lock();
  }
  async function pad() {
    await Pad.open({
      key: k => { if (omega < 1.4) h.key(k); }, motion: r => {
        omega = Math.hypot(...r.w); if (mode !== 'pad') return; flat(r.w, r.a, r.t, true); keep(r.w, r.a, r.t); if (!armed || !pass(r.t)) return; const s = trk.push(r.w, r.a, r.t); h.hint(det.state === 'idle' ? 'Hold still until it beeps' : ''); if (s && det.state !== 'idle') h.live(s);
      }
    }); stopCam(); make('pad'); lock();
  }
  /* any controller the browser knows, by its thumbsticks: works on phones and iPads too, where the motion sensor is out of reach */
  let gp = null; const pads = () => { try { return [...navigator.getGamepads()].filter(p => p && p.connected && p.axes.length > 1); } catch (e) { return null; } };
  async function stick(note) {
    const fail = m => Object.assign(new Error(m), { friendly: true }); if (!navigator.getGamepads || !pads()) throw fail('Controllers are blocked here. Open the game\'s own website in Safari, Chrome or Edge.');
    note('Press any button on the controller'); const pressed = () => { const l = pads() || []; return l.find(p => p.buttons.some(b => b.pressed)) || (l.length === 1 ? l[0] : null); }; let p = null; for (let i = 0; i < 100 && !(p = pressed()); i++) await wait(100);
    if (!p) throw fail('No controller found. Pair it in your device\'s Bluetooth settings, press a button on it, then try again.');
    stopCam(); Pad.close(); make('stick'); lock(); gp = p.index; let use = 0, was = 0; const loop = () => {
      if (mode !== 'stick') return; raf = requestAnimationFrame(loop); const c = (pads() || []).find(q => q.index === gp) || (pads() || [])[0]; if (!c) { h.hint('Controller disconnected. Press a button on it'); return; } gp = c.index;
      const down = [12, 15, 13, 14, 0].reduce((m, b, i) => m | (c.buttons[b] && c.buttons[b].pressed ? 1 << i : 0), 0), fresh = down & ~was; was = down; if (fresh && !(trk.ph === 'down')) h.key(['up', 'right', 'down', 'left', 'cross'].find((_, i) => fresh & 1 << i));
      const at = i => [c.axes[i * 2] || 0, c.axes[i * 2 + 1] || 0]; if (!armed) return; if (det.state !== 'back' && det.state !== 'down' && c.axes.length > 3) use = Math.hypot(...at(1)) > Math.hypot(...at(0)) ? 1 : 0;
      const s = trk.push(...at(use), performance.now() / 1000); if (det.state === 'idle') { if (trk.hint) h.hint(trk.hint); trk.hint = ''; } else if (s) h.live(s);
    }; cancelAnimationFrame(raf); loop();
  }
  /* felt all the way through a motion swing: light going back, hard coming down. k is 0 to 1 */
  let pulse = 0, power = 1, beats = []; function rumble(k) {
    k *= power; if (!k) return; if (mode === 'pad') return Pad.rumble(k * 255); const now = performance.now();
    if (mode === 'stick') { if (now < quiet || now - pulse < 60) return; pulse = now; return play(150, k * 255); }
    if (mode !== 'motion' || !navigator.vibrate || now < quiet || now - pulse < 110) return; pulse = now; navigator.vibrate(Math.round(35 + 85 * k));      // Android phones only change length, not strength; iPhones allow neither
  }
  function play(ms, strong, light = strong) { const c = (pads() || []).find(q => q.index === gp), v = c && c.vibrationActuator; if (v && v.playEffect) try { const r = v.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong / 255, weakMagnitude: light / 255 }); r && r.catch && r.catch(() => { }); } catch (e) { } }
  /* can this browser make the controller vibrate? null while no controller has shown itself. Safari on iPhone and iPad has no such thing, so there it is false */
  const motor = () => { const l = pads() || [], c = l.find(q => q.index === gp) || l[0]; return c ? c.vibrationActuator && c.vibrationActuator.playEffect ? c.vibrationActuator : false : null; };
  /* one long shake at full strength, whatever the settings say. True if the browser took it */
  async function shake() { if (mode === 'pad') { Pad.buzz(600, 255); return true; } const v = motor(); if (!v) return v; try { await v.playEffect('dual-rumble', { duration: 600, strongMagnitude: 1, weakMagnitude: 1 }); return true; } catch (e) { return false; } }
  let quiet = 0; function buzz(ms, strong, light = strong) { strong *= power; light *= power; if (!strong && !light) return; quiet = performance.now() + ms; if (mode === 'pad') Pad.buzz(ms, strong, light); else if (mode === 'stick') play(ms, strong, light); else if (mode === 'motion' && navigator.vibrate) navigator.vibrate(ms); }
  /* several hits in a row: on for the first number, off for the next, and so on, in milliseconds */
  function hits(list) { beats.forEach(clearTimeout); beats = []; let t = 0; list.forEach((ms, i) => { if (!(i % 2)) beats.push(setTimeout(() => buzz(ms, 255), t)); t += ms; }); }
  /* a hit made of steps, each [milliseconds, heavy motor, light motor] from 0 to 1. Android phones have one motor and no strengths, so they get the same steps as on and off */
  function steps(list) {
    beats.forEach(clearTimeout); beats = []; if (!power || !list.length) return; let t = 0;
    if (mode === 'motion') { if (!navigator.vibrate) return; const v = []; for (const [ms, a, b] of list) { const on = Math.max(a, b) > .3; if (on === !(v.length % 2)) v.push(ms); else if (v.length) v[v.length - 1] += ms; else v.push(0, ms); } quiet = performance.now() + v.reduce((a, b) => a + b, 0); navigator.vibrate(v); return; }
    for (const [ms, a, b] of list) { if (a || b) { const go = () => buzz(ms, a * 255, b * 255); if (t) beats.push(setTimeout(go, t)); else go(); } t += ms; }
  }
  /* a moment of silence before the ball */
  function hush(ms) { quiet = performance.now() + ms; if (mode === 'pad') Pad.hush(ms); else if (mode === 'motion' && navigator.vibrate) navigator.vibrate(0); }
  async function bytes(url, note) { const r = await fetch(url); if (!r.ok) throw new Error('missing ' + url); const rd = r.body.getReader(), out = []; let n = 0; for (; ;) { const { done, value } = await rd.read(); if (done) break; out.push(value); n += value.length; note(n); } const b = new Uint8Array(n); n = 0; for (const c of out) { b.set(c, n); n += c.length; } return b; }
  async function camera(note) {
    const fail = m => Object.assign(new Error(m), { friendly: true });
    if (h.lighten) h.lighten(); try { await allow('camera'); } catch (e) { throw fail('The camera is blocked here. If you opened this inside another app, open it in Safari or Chrome instead.'); }
    let s; try { s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: Real.touch ? 640 : 960 }, height: { ideal: Real.touch ? 480 : 720 }, frameRate: { ideal: 60 } } }); }
    catch (e) { throw fail(e.name === 'NotFoundError' ? 'No camera found on this device.' : 'The camera was not allowed. If you just allowed it, tap Camera once more. If you opened this inside another app, use Safari or Chrome instead.'); }
    stopCam(); stream = s; video.srcObject = s; await video.play().catch(() => { });
    try {
      if (!landmarker && !body) {
        const load = tell => bytes(VENDOR + 'pose_landmarker_lite.task', n => tell(`Loading body tracking, ${(n / 1048576).toFixed(1)} of 5.5 MB`)); spare = async () => onPage(await load(() => { }));
        note('Loading body tracking'); const model = await load(note); note('Starting body tracking'); body = await helper(model).catch(e => { console.warn('body tracking stays on the page', e); return null; }); if (!body) await onPage(model);
      }
    } catch (e) { stopCam(); console.error(e); throw fail('Body tracking could not start on this device. Try phone motion or your finger.'); }
    Pad.close(); make('camera'); ClubCam.clear(); const shot = document.createElement('canvas'), sg = shot.getContext('2d'); ArcView.v.cam = { frame: shot, pose: null, ref: null }; let vt = -1, sent = 0; lock(); const mine = ++turn;
    const fit = (w, h) => { if (shot.width !== w || shot.height !== h) { shot.width = w; shot.height = h; } };
    const loop = () => { if (mine === turn) { raf = requestAnimationFrame(loop); take(); } };
    const take = () => {
      if (video.currentTime === vt || !video.videoWidth) return; const now = performance.now();
      if (body) {
        if (sent) { if (now - sent > 4000) lose('no answer'); return; }      // still busy with the last picture: the next one it gets is the newest
        vt = video.currentTime; sent = now; createImageBitmap(video).then(pic => { if (mine !== turn || !body) return pic.close(); body.onmessage = got; body.postMessage({ pic, t: now }, [pic]); }, e => lose(e)); return;
      }
      if (!landmarker) return; vt = video.currentTime; fit(video.videoWidth, video.videoHeight); sg.drawImage(video, 0, 0); const res = landmarker.detectForVideo(video, now); seen(res.landmarks && res.landmarks[0], now);
    };
    const lose = why => { if (!body) return; console.warn('body tracking moves to the page', why); body.terminate(); body = null; sent = 0; if (spare) spare().catch(e => console.error(e)); };
    const got = e => { const d = e.data; if (d.failed) return lose(d.failed); if (mine !== turn) return d.pic && d.pic.close(); sent = 0; fit(d.pic.width, d.pic.height); sg.drawImage(d.pic, 0, 0); d.pic.close(); take(); seen(d.p, d.t, d.stick); };      // the drawing goes over the very picture it was worked out from
    const seen = (p, now, stick) => {
      const cam = ArcView.v.cam; if (!cam) return;
      if (!p) { const t = now / 1000, S = ClubCam.miss(t), s = armed ? trk.miss(t) : null; if (!S.on) cam.pose = null; if (s && det.state !== 'idle') h.live(s); if (armed && det.state === 'idle') h.hint('Step back until your whole body is in view'); return; }
      const asp = shot.width / shot.height, q = p.map(o => ({ x: o.x * asp, y: o.y, z: (o.z || 0) * asp, visibility: o.visibility })); cam.pose = q; if (!armed) { ClubCam.push(q, left, 'idle', now / 1000, 0, stick); return; }
      const smp = trk.push(q, now / 1000); cam.ref = trk.ref; ClubCam.push(q, left, det.state, now / 1000, smp ? smp.th : 0, stick); h.hint(det.state === 'idle' ? trk.hint || 'Hold still at the ball' : ''); if (smp && det.state !== 'idle') h.live(smp);
    }; cancelAnimationFrame(raf); loop();
  }
  /* body tracking runs beside the page where the browser can do that, and on the page itself where it can't */
  const FIND = { runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: .5, minPosePresenceConfidence: .3, minTrackingConfidence: .3 }; let body = null, spare = null, turn = 0;
  function helper(model) {
    return new Promise((ok, no) => {
      if (!window.Worker || !window.createImageBitmap || window.AYUN_DATA) return no('not here'); const w = new Worker(VENDOR + 'body_worker.js?v=3'), end = why => { clearTimeout(late); w.terminate(); no(why); }, late = setTimeout(() => end('too slow'), 20000);
      w.onerror = e => end(e.message || 'error'); w.onmessage = e => { if (e.data.ready) { clearTimeout(late); w.onerror = null; ok(w); } else end(e.data.failed); }; const m = model.slice().buffer; w.postMessage({ base: VENDOR, model: m, options: FIND }, [m]);
    });
  }
  async function onPage(model) {
    const V = await import(VENDOR + 'vision_bundle.mjs');
    const go = d => V.PoseLandmarker.createFromOptions({ wasmLoaderPath: VENDOR + 'vision_wasm_internal.js', wasmBinaryPath: VENDOR + 'vision_wasm_internal.wasm' }, { ...FIND, baseOptions: { modelAssetBuffer: model.slice(), delegate: d } });
    landmarker = Real.touch ? await go('CPU').catch(() => go('GPU')) : await go('GPU').catch(() => go('CPU'));      // on a phone the graphics memory is already full of golf course
  }
  function stopCam() { turn++; cancelAnimationFrame(raf); if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; ArcView.v.cam = null; }
  function touch() { stopCam(); Pad.close(); make('touch'); ArcView.touch({ get det() { return det; }, armed: () => armed, hint: m => h.hint(m), begin: () => { }, sample: s => { det.feed(s); if (det.state !== 'idle') h.live(s); }, end: () => { if (det.state === 'through') { const s = det.s; det.reset(); h.finish(s); } else if (det.state !== 'idle') det.cancel('lift'); } }); }
  let watched = false; async function lock() { try { if (wake && !wake.released) return; wake = await navigator.wakeLock.request('screen'); } catch (e) { } }
  document.addEventListener('visibilitychange', () => { if ((mode || watched) && !document.hidden) lock(); });      // a browser drops the lock whenever the page is hidden
  return {
    on: x => h = x, start: (m, note = () => { }) => m === 'motion' ? motion() : m === 'pad' ? pad() : m === 'stick' ? stick(note) : m === 'camera' ? camera(note) : Promise.resolve(touch()),
    stop() { armed = false; stopCam(); Pad.close(); mode = null; removeEventListener('devicemotion', onMotion); watched = false; if (wake) wake.release().catch(() => { }); wake = null; },
    /* this screen is only being watched, while a phone somewhere else is the club: nobody touches it, so it must not go to sleep */
    watch() { watched = true; lock(); },
    arm(v) { if (v && !armed && det) { det.reset(); trk && trk.clear(); } armed = v; },
    set(o) { if (o.putt != null) putt = o.putt; if (o.chip != null) chip = o.chip; if (o.part != null) part = o.part; if (o.left != null) left = o.left; if (det) { det.putt = putt; det.chip = chip; det.part = part; det.left = left; } if (trk) trk.left = left; },
    set gate(f) { gate = f; }, get samples() { return det ? det.s : null; },
    recording() { if (tape.length < 30) return null; const t0 = tape[0][0], big = mode === 'pad' ? 1 : 100; return { game: 'TrueArc', kind: 'swing', v: 1, src: mode, link: mode === 'pad' ? Pad.link : '', left, putt, gravity: trk ? trk.gravity : 1, scale: [1e4, 1e3, big], rows: tape.map(r => [Math.round((r[0] - t0) * 1e4), ...r.slice(1, 4).map(v => Math.round(v * 1e3)), ...r.slice(4, 7).map(v => Math.round(v * big))]) }; },
    /* the last secs seconds, with when each reading reached the page (last number, in tenths of a millisecond) */
    clip(secs) { const d = this.recording(); if (!d) return null; const end = tape[tape.length - 1][0], i = tape.findIndex(r => r[0] > end - secs), z = d.rows[i][0], n0 = tape[i][7]; d.kind = 'swing-feel'; d.v = 2; d.lead = this.lead; d.rows = d.rows.slice(i).map((r, j) => [r[0] - z, ...r.slice(1), Math.round((tape[i + j][7] - n0) * 10)]); d.t0 = tape[i][0]; return d; },
    get lead() { return mode === 'pad' ? echo ? echo.ms : 45 : mode === 'motion' ? GUESS.motion() : 0; }, listen() { if (mode === 'pad' && echo && power) echo.start(performance.now()); },
    buzz, rumble, hits, steps, hush, shake, get motor() { return mode === 'pad' ? true : motor() === null ? null : !!motor(); }, set power(v) { power = v; }, get mode() { return mode; }, /* the club face right now: {tilt, face, ok}, or null without a motion sensor */ get face() { return mode === 'motion' || mode === 'pad' ? face : null; }, get moving() { return (mode === 'motion' || mode === 'pad') && omega > 1.4; }, get sway() { return trk && trk.sway || 0; }, make, get det() { return det; }, get tracker() { return trk; }
  };
})();
