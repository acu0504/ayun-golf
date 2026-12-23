/* Draws the swing arc: the ideal ring, your trace, and what to aim for. Also turns a finger into a swing. */
const ArcView = (() => {
  const cv = document.getElementById('arc'), g = cv.getContext('2d'); let W = 0, H = 0, D = 1;
  const v = { mode: 'touch', left: false, live: null, trail: [], last: null, target: null, putt: false, cam: null, ready: false, face: null };
  const good = d => { d = Math.abs(d); return d < 9 ? '#c8f07a' : d < 18 ? '#ffc53d' : '#ff5a5f'; };
  function size(w, h) { D = Math.min(2, devicePixelRatio || 1); W = w; H = h; cv.width = w * D; cv.height = h * D; cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
  const geo = () => ({ cx: W / 2, cy: H * .485, R: Math.min(W * .4, H * .4) });
  const at = (th, dev, G) => { const a = th * Math.PI / 180, r = G.R * (1 + (Swing.gyro(v.mode) ? .42 * Math.tanh(dev / 26) : dev / 60)), s = v.left ? 1 : -1; return [G.cx + s * Math.sin(a) * r, G.cy + Math.cos(a) * r]; };
  function arc(G, a, b, dev) { g.beginPath(); for (let i = 0; i <= 48; i++) g.lineTo(...at(a + (b - a) * i / 48, dev, G)); }
  /* readings are far apart when the club moves fast: a smooth line through them, not straight cuts across the ring */
  function smooth(p) {
    const out = [p[0]]; for (let i = 1; i < p.length; i++) { const a = p[Math.max(0, i - 2)], b = p[i - 1], c = p[i], d = p[Math.min(p.length - 1, i + 1)], n = Math.min(12, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 5)); for (let j = 1; j <= n; j++) { const t = j / n, f = k => b[k] + .5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + t * (3 * (b[k] - c[k]) + d[k] - a[k]))); out.push([f(0), f(1)]); } } return out;
  }
  function trace(G, pts, wide, fixed) { if (pts.length > 1 && v.mode !== 'touch') pts = smooth(pts); for (let i = 1; i < pts.length; i++) { g.beginPath(); g.moveTo(...at(pts[i - 1][0], pts[i - 1][1], G)); g.lineTo(...at(pts[i][0], pts[i][1], G)); g.strokeStyle = fixed || good(pts[i][1]); g.lineWidth = wide; g.stroke(); } }
  function draw() {
    if (!W) return; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = 'round'; g.lineJoin = 'round';
    if (v.cam) return camera();
    const G = geo(), top = v.putt ? Math.max(30, (v.target || 25) * 1.7) : v.target || 250, tol = v.putt ? 5 : 9;
    arc(G, -115, top, 0); g.strokeStyle = 'rgba(200,240,122,.17)'; g.lineWidth = G.R * tol / 40; g.stroke();
    arc(G, -115, top, 0); g.strokeStyle = 'rgba(255,253,246,.55)'; g.setLineDash([2, 8]); g.lineWidth = 2; g.stroke(); g.setLineDash([]);
    if (v.target) { const a = at(v.target, -13, G), b = at(v.target, 13, G); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.strokeStyle = '#fffdf6'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#fffdf6'; g.font = '700 13px Archivo,sans-serif'; g.textAlign = 'center'; const c = at(v.target, v.putt ? -30 : 20, G); g.textAlign = v.putt ? 'center' : v.left ? 'right' : 'left'; g.fillText(v.putt ? 'Back to here' : 'Top', c[0], c[1] + 4); }
    const live = v.trail.length > 1, still = !live || !v.live || Math.abs(v.live.th) < 6, face = v.face && (v.face.at || still) ? v.face : null, dial = face && face.a != null;
    // in the middle: where the club face points, or a quiet figure when nothing can tell
    if (dial) Grip.dial(g, G.cx, G.cy - G.R * .1, G.R * .5, face.a, v.left, face.at ? 'at the ball' : '');
    else {
    g.strokeStyle = 'rgba(255,253,246,.32)'; g.lineWidth = G.R * .1; g.beginPath(); g.arc(G.cx, G.cy - G.R * .42, G.R * .08, 0, 7); g.moveTo(G.cx, G.cy - G.R * .18); g.lineTo(G.cx, G.cy + G.R * .18); g.moveTo(G.cx, G.cy + G.R * .18); g.lineTo(G.cx - G.R * .17, G.cy + G.R * .72); g.moveTo(G.cx, G.cy + G.R * .18); g.lineTo(G.cx + G.R * .17, G.cy + G.R * .72); g.stroke();
    if (face) { g.fillStyle = 'rgba(255,253,246,.85)'; g.font = '600 13px Archivo,sans-serif'; g.textAlign = 'center'; g.fillText(face.pad ? 'Far handle down, buttons sideways,' : 'Top edge down, screen sideways,', G.cx, G.cy + G.R * .44); g.fillText('looking at the target', G.cx, G.cy + G.R * .44 + 17); }
    }
    if (!live && v.last) { trace(G, v.last.trace.slice(0, v.last.split), 3, 'rgba(120,205,235,.95)'); trace(G, v.last.trace.slice(v.last.split - 1), 6); }
    if (live) { if (Swing.gyro(v.mode) && v.path) { const p = v.path(); if (p && p.length > 1) v.trail = Swing.curve(p); } trace(G, v.trail, 6); }
    const b = at(0, 0, G); g.beginPath(); g.arc(b[0], b[1], 8, 0, 7); g.fillStyle = '#fff'; g.fill(); if (v.ready) { g.beginPath(); g.arc(b[0], b[1], 14, 0, 7); g.strokeStyle = '#c8f07a'; g.lineWidth = 3; g.stroke(); }
    const p = v.live && !dial ? at(v.live.th, v.live.dev, G) : null;
    if (p) { g.beginPath(); g.moveTo(G.cx, G.cy - G.R * .12); g.lineTo(...p); g.strokeStyle = '#fffdf6'; g.lineWidth = 3; g.stroke(); g.beginPath(); g.arc(p[0], p[1], 9, 0, 7); g.fillStyle = '#d8202c'; g.fill(); }
    if (!live && v.last) { g.font = '600 13px Archivo,sans-serif'; g.textAlign = v.left ? 'right' : 'left'; const x = v.left ? W - 4 : 4; g.fillStyle = '#8fd6f0'; g.fillText('Back', x, 14); g.fillStyle = '#c8f07a'; g.fillText('Down', x, 32); }
  }
  /* mirror view of the player, the whole picture, with the ideal hand arc and the stick or remote in their hands drawn as a club */
  const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
  function mirror(g, W, H, o = {}) {
    const { frame, pose, ref } = v.cam, vw = frame.width, vh = frame.height; if (!pose && !frame.getContext) return; const k = Math.min(W / vw, H / vh), ox = (W - vw * k) / 2, oy = (H - vh * k) / 2, u = vh * k, z = Math.max(1, Math.min(W, H) / 330);
    g.save(); g.beginPath(); g.roundRect ? g.roundRect(0, 0, W, H, 16) : g.rect(0, 0, W, H); g.clip(); g.fillStyle = '#07251c'; g.fillRect(0, 0, W, H); g.translate(W, 0); g.scale(-1, 1); g.lineCap = g.lineJoin = 'round';
    g.drawImage(frame, ox, oy, vw * k, vh * k); g.fillStyle = 'rgba(8,35,27,.22)'; g.fillRect(0, 0, W, H);
    const X = p => [ox + p.x * u, oy + p.y * u], side = v.left ? 1 : -1, line = (a, b, c, w) => { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
    const text = (t, x, y, c, px) => { g.save(); g.translate(x, y); g.scale(-1, 1); g.font = `800 ${Math.round(px)}px Archivo,sans-serif`; g.textAlign = 'center'; g.lineWidth = px * .22; g.strokeStyle = 'rgba(7,37,28,.85)'; g.strokeText(t, 0, 0); g.fillStyle = c; g.fillText(t, 0, 0); g.restore(); };
    if (pose) for (const [a, b] of BONES) if ((pose[a].visibility ?? 1) >= .3 && (pose[b].visibility ?? 1) >= .3) line(X(pose[a]), X(pose[b]), 'rgba(255,253,246,.75)', 2.5 * z);
    if (ref && !o.plain) {
      const pt = (th, dev) => { const a = ref.a + side * th * Math.PI / 180, r = ref.r * (1 + dev / 60); return X({ x: ref.c.x + Math.sin(a) * r, y: ref.c.y + Math.cos(a) * r }); };
      g.beginPath(); for (let t = -100; t <= (v.target || 150); t += 5) g.lineTo(...pt(t, 0)); g.strokeStyle = 'rgba(200,240,122,.3)'; g.lineWidth = ref.r * u * .24; g.stroke(); g.strokeStyle = '#fffdf6'; g.lineWidth = 2 * z; g.setLineDash([2 * z, 7 * z]); g.stroke(); g.setLineDash([]);
      const L = v.trail.length > 1 ? v.trail : v.last && v.last.src === 'camera' ? v.last.trace : [];
      for (let i = 1; i < L.length; i++) line(pt(...L[i - 1]), pt(...L[i]), good(L[i][1]), 5 * z);
    }
    const S = ClubCam.S; if (pose) {
      // the path of the club head: blue going back, green coming down
      const P = S.trail; for (let i = 1; i < P.length; i++) if (P[i] && P[i - 1]) line(X(P[i - 1]), X(P[i]), P[i].back ? '#8fd6f0' : P[i].est ? 'rgba(200,240,122,.55)' : '#c8f07a', (P[i].est ? 2.5 : 4) * z);
      if (S.ball) { const b = X(S.ball); g.beginPath(); g.arc(...b, 6 * z, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2 * z; g.strokeStyle = '#d8202c'; g.stroke(); }
      const h = [15, 16].filter(i => (pose[i].visibility ?? 1) > .3).map(i => pose[i]), hands = h.length ? { x: h.reduce((a, q) => a + q.x, 0) / h.length, y: h.reduce((a, q) => a + q.y, 0) / h.length } : null;
      if (S.on && S.head && hands) {
        const a = X(hands), b = X(S.head), c = S.face == null || S.dist > 70 ? '#c8f07a' : Grip.hue(S.face), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; line(a, b, 'rgba(7,37,28,.7)', 8 * z); line(a, b, '#fffdf6', 4 * z);
        const w = 13 * z; line([b[0] - n[0] * w, b[1] - n[1] * w], [b[0] + n[0] * w, b[1] + n[1] * w], c, 7 * z);
        if (S.dist != null && !o.plain) { const m = S.dist; text(m < 6 ? 'At the ball' : m < 100 ? `${Math.round(m)} cm` : `${(m / 100).toFixed(1)} m`, clamp(b[0], 46 * z, W - 46 * z), clamp(b[1] - 20 * z, 24 * z, H - 8), c, 17 * z); }
      }
    }
    g.restore();
  }
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), camera = () => mirror(g, W, H);
  /* finger swing: drag the club head from the ball, back round the ring, then through */
  let on = null, down = false, prev = null;
  function touch(det) { on = det; }
  const polar = e => { const r = cv.getBoundingClientRect(), G = geo(), x = e.clientX - r.left - G.cx, y = e.clientY - r.top - G.cy, s = v.left ? 1 : -1; return { a: Math.atan2(x * s, y) * 180 / Math.PI, dev: Math.max(-55, (Math.hypot(x, y) / G.R - 1) * 60) }; };
  cv.addEventListener('pointerdown', e => { if (!on || v.mode !== 'touch' || !on.armed()) return; const p = polar(e); if (Math.abs(p.a) > 24 || Math.abs(p.dev) > 28) { on.hint('Start on the white ball'); return; } cv.setPointerCapture(e.pointerId); down = true; prev = { th: 0, t: e.timeStamp / 1000, off: p.a, d0: p.dev, sp: 0 }; on.det.reset(); on.det.address(); on.begin(); on.sample({ t: prev.t, th: 0, dev: 0, sp: 0 }); });
  cv.addEventListener('pointermove', e => { if (!down) return; for (const q of (e.getCoalescedEvents ? e.getCoalescedEvents() : []).concat(e)) { const t = q.timeStamp / 1000; if (t <= prev.t) continue; const p = polar(q); let a = p.a - prev.off; a += 360 * Math.round((prev.th - a) / 360); const sp = Math.abs(a - prev.th) / Math.max(.004, t - prev.t); prev.sp += (sp - prev.sp) * .5; prev.th = a; prev.t = t; on.sample({ t, th: a, dev: p.dev - prev.d0 * Math.max(0, 1 - Math.abs(a) / 40), sp: prev.sp }); } });
  const up = () => { if (!down) return; down = false; on.end(); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  return { v, size, draw, touch, geo, mirror, canvas: cv };
})();
