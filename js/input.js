/* Turns the phone's motion sensor, the camera, or a finger into swings. */
const Input = (() => {
  const VENDOR = new URL('vendor/', document.baseURI).href, wait = ms => new Promise(r => setTimeout(r, ms));
  let perm = null, mode = null, det = null, trk = null, h = {}, armed = false, landmarker = null, stream = null, seen = 0, raf = 0, left = false, putt = false, omega = 0, wake = null;
  if (window.claude && claude.use) claude.use('permissions').then(p => perm = p, () => { });
  const video = document.getElementById('cam');

  /* the hosting page may have to say yes before the browser asks */
  async function allow(what) { if (!perm || !perm.request) return; try { if (perm.state && await perm.state(what) === 'unavailable') throw Object.assign(new Error('unavailable'), { blocked: true }); await perm.request([what]); } catch (e) { if (e.blocked) throw e; } }
  function make(src) {
    det = new Swing.Detector(src, { ready: () => h.ready(), back: () => h.back && h.back(), top: () => h.top && h.top(), impact: r => h.impact(r), finish: s => h.finish(s), cancel: w => h.cancel(w) });
    det.putt = putt; det.left = left; trk = src === 'motion' || src === 'pad' ? new Swing.MotionTracker(det) : src === 'camera' ? new Swing.BodyTracker(det) : null; if (trk) trk.left = left; if (src === 'pad') trk.anyAxis = true; if (src === 'motion') trk.gravity = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? -1 : 1;   /* Apple reports gravity the other way up */ mode = src;
  }
  const last = { t: 0 };
  function onMotion(e) {
    const r = e.rotationRate, a = e.accelerationIncludingGravity; if (!r || r.alpha == null || !a || a.x == null) return; seen++;
    const k = Math.PI / 180, w = [r.alpha * k, r.beta * k, r.gamma * k]   /* alpha, beta, gamma are about x, y, z here, unlike deviceorientation */; omega = Math.hypot(...w); if (mode !== 'motion' || !armed) return;
    const s = trk.push(w, [a.x, a.y, a.z], e.timeStamp / 1000); h.hint(det.state === 'idle' ? trk.hint || 'Hold still until it beeps' : ''); if (s && det.state !== 'idle') h.live(s);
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
        omega = Math.hypot(...r.w); if (mode !== 'pad' || !armed) return; const s = trk.push(r.w, r.a, r.t); h.hint(det.state === 'idle' ? 'Hold still until it beeps' : ''); if (s && det.state !== 'idle') h.live(s);
      }
    }); stopCam(); make('pad'); lock();
  }
  async function bytes(url, note) { const r = await fetch(url); if (!r.ok) throw new Error('missing ' + url); const rd = r.body.getReader(), out = []; let n = 0; for (; ;) { const { done, value } = await rd.read(); if (done) break; out.push(value); n += value.length; note(n); } const b = new Uint8Array(n); n = 0; for (const c of out) { b.set(c, n); n += c.length; } return b; }
  async function camera(note) {
    const fail = m => Object.assign(new Error(m), { friendly: true });
    try { await allow('camera'); } catch (e) { throw fail('The camera is blocked here. If you opened this inside another app, open it in Safari or Chrome instead.'); }
    let s; try { s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 60 } } }); }
    catch (e) { throw fail(e.name === 'NotFoundError' ? 'No camera found on this device.' : 'The camera was not allowed. If you just allowed it, tap Camera once more. If you opened this inside another app, use Safari or Chrome instead.'); }
    stopCam(); stream = s; video.srcObject = s; await video.play().catch(() => { });
    try {
      if (!landmarker) {
        note('Loading body tracking'); const V = await import(VENDOR + 'vision_bundle.mjs');
        const model = await bytes(VENDOR + 'pose_landmarker_lite.task', n => note(`Loading body tracking, ${(n / 1048576).toFixed(1)} of 5.5 MB`));
        note('Starting body tracking'); const files = { wasmLoaderPath: VENDOR + 'vision_wasm_internal.js', wasmBinaryPath: VENDOR + 'vision_wasm_internal.wasm' };
        const go = d => V.PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetBuffer: model.slice(), delegate: d }, runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: .5, minTrackingConfidence: .4 });
        landmarker = await go('GPU').catch(() => go('CPU'));
      }
    } catch (e) { stopCam(); console.error(e); throw fail('Body tracking could not start on this device. Try phone motion or your finger.'); }
    Pad.close(); make('camera'); ArcView.v.cam = { video, pose: null, ref: null }; let vt = -1; lock();
    const loop = () => {
      raf = requestAnimationFrame(loop); if (video.currentTime === vt || !video.videoWidth) return; vt = video.currentTime;
      const now = performance.now(), res = landmarker.detectForVideo(video, now), p = res.landmarks && res.landmarks[0], cam = ArcView.v.cam; if (!cam) return;
      if (!p) { cam.pose = null; if (armed && det.state === 'idle') h.hint('Step back until your whole body is in view'); return; }
      const asp = video.videoWidth / video.videoHeight, q = p.map(o => ({ x: o.x * asp, y: o.y, visibility: o.visibility })); cam.pose = q; if (!armed) return;
      const smp = trk.push(q, now / 1000); cam.ref = trk.ref; h.hint(det.state === 'idle' ? trk.hint || 'Hold still at the ball' : ''); if (smp && det.state !== 'idle') h.live(smp);
    }; cancelAnimationFrame(raf); loop();
  }
  function stopCam() { cancelAnimationFrame(raf); if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; ArcView.v.cam = null; }
  function touch() { stopCam(); Pad.close(); make('touch'); ArcView.touch({ get det() { return det; }, armed: () => armed, hint: m => h.hint(m), begin: () => { }, sample: s => { det.feed(s); if (det.state !== 'idle') h.live(s); }, end: () => { if (det.state === 'through') { const s = det.s; det.reset(); h.finish(s); } else if (det.state !== 'idle') det.cancel('lift'); } }); }
  async function lock() { try { wake = await navigator.wakeLock.request('screen'); } catch (e) { } }
  return {
    on: x => h = x, start: (m, note = () => { }) => m === 'motion' ? motion() : m === 'pad' ? pad() : m === 'camera' ? camera(note) : Promise.resolve(touch()),
    stop() { armed = false; stopCam(); Pad.close(); mode = null; removeEventListener('devicemotion', onMotion); if (wake) wake.release().catch(() => { }); wake = null; },
    arm(v) { if (v && !armed && det) { det.reset(); trk && trk.clear(); } armed = v; },
    set(o) { if (o.putt != null) putt = o.putt; if (o.left != null) left = o.left; if (det) { det.putt = putt; det.left = left; } if (trk) trk.left = left; },
    get mode() { return mode; }, get moving() { return (mode === 'motion' || mode === 'pad') && omega > 1.4; }, get sway() { return trk && trk.sway || 0; }, make, get det() { return det; }, get tracker() { return trk; }
  };
})();
