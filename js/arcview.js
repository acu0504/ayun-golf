/* Draws the swing arc: the ideal ring, your trace, and what to aim for. Also turns a finger into a swing. */
const ArcView = (() => {
  const cv = document.getElementById('arc'), g = cv.getContext('2d'); let W = 0, H = 0, D = 1;
  const v = { mode: 'touch', left: false, live: null, trail: [], last: null, target: null, putt: false, cam: null, ready: false, face: null };
  const good = d => { d = Math.abs(d); return d < 9 ? '#c8f07a' : d < 18 ? '#ffc53d' : '#ff5a5f'; };
  function size(w, h) { D = Math.min(2, devicePixelRatio || 1); W = w; H = h; cv.width = w * D; cv.height = h * D; cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
  const geo = () => ({ cx: W / 2, cy: H * .485, R: Math.min(W * .4, H * .4) });
  const at = (th, dev, G) => { const a = th * Math.PI / 180, r = G.R * (1 + dev / (v.mode === 'motion' ? 80 : 60)), s = v.left ? 1 : -1; return [G.cx + s * Math.sin(a) * r, G.cy + Math.cos(a) * r]; };
  function arc(G, a, b, dev) { g.beginPath(); for (let i = 0; i <= 48; i++) g.lineTo(...at(a + (b - a) * i / 48, dev, G)); }
  function trace(G, pts, wide, fixed) { for (let i = 1; i < pts.length; i++) { g.beginPath(); g.moveTo(...at(pts[i - 1][0], pts[i - 1][1], G)); g.lineTo(...at(pts[i][0], pts[i][1], G)); g.strokeStyle = fixed || good(pts[i][1]); g.lineWidth = wide; g.stroke(); } }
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
    if (face) { g.fillStyle = 'rgba(255,253,246,.85)'; g.font = '600 13px Archivo,sans-serif'; g.textAlign = 'center'; g.fillText(face.pad ? 'Triggers at the ball, buttons up,' : 'Top edge at the ball, screen up,', G.cx, G.cy + G.R * .44); g.fillText('to see your club face', G.cx, G.cy + G.R * .44 + 17); }
    }
    if (!live && v.last) { trace(G, v.last.trace.slice(0, v.last.split), 3, 'rgba(120,205,235,.95)'); trace(G, v.last.trace.slice(v.last.split - 1), 6); }
    if (live) trace(G, v.trail, 6);
    const b = at(0, 0, G); g.beginPath(); g.arc(b[0], b[1], 8, 0, 7); g.fillStyle = '#fff'; g.fill(); if (v.ready) { g.beginPath(); g.arc(b[0], b[1], 14, 0, 7); g.strokeStyle = '#c8f07a'; g.lineWidth = 3; g.stroke(); }
    const p = v.live && !dial ? at(v.live.th, v.live.dev, G) : null;
    if (p) { g.beginPath(); g.moveTo(G.cx, G.cy - G.R * .12); g.lineTo(...p); g.strokeStyle = '#fffdf6'; g.lineWidth = 3; g.stroke(); g.beginPath(); g.arc(p[0], p[1], 9, 0, 7); g.fillStyle = '#d8202c'; g.fill(); }
    if (!live && v.last) { g.font = '600 13px Archivo,sans-serif'; g.textAlign = v.left ? 'right' : 'left'; const x = v.left ? W - 4 : 4; g.fillStyle = '#8fd6f0'; g.fillText('Back', x, 14); g.fillStyle = '#c8f07a'; g.fillText('Down', x, 32); }
  }
  /* mirror view of the player, with the ideal hand arc over it */
  function camera() {
    const { video, pose, ref } = v.cam, vw = video.videoWidth, vh = video.videoHeight; if (!vw) return; const k = Math.max(W / vw, H / vh), ox = (W - vw * k) / 2, oy = (H - vh * k) / 2, u = vh * k;
    g.save(); g.beginPath(); g.roundRect ? g.roundRect(0, 0, W, H, 16) : g.rect(0, 0, W, H); g.clip(); g.translate(W, 0); g.scale(-1, 1);
    g.drawImage(video, ox, oy, vw * k, vh * k); g.fillStyle = 'rgba(8,35,27,.28)'; g.fillRect(0, 0, W, H);
    const X = p => [ox + p.x * u, oy + p.y * u], side = v.left ? 1 : -1;
    if (pose) { g.strokeStyle = 'rgba(255,253,246,.85)'; g.lineWidth = 3; for (const [a, b] of [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]]) { if ((pose[a].visibility ?? 1) < .3 || (pose[b].visibility ?? 1) < .3) continue; g.beginPath(); g.moveTo(...X(pose[a])); g.lineTo(...X(pose[b])); g.stroke(); } }
    if (ref) {
      const pt = (th, dev) => { const a = ref.a + side * th * Math.PI / 180, r = ref.r * (1 + dev / 60); return X({ x: ref.c.x + Math.sin(a) * r, y: ref.c.y + Math.cos(a) * r }); };
      g.beginPath(); for (let t = -100; t <= (v.target || 150); t += 5) g.lineTo(...pt(t, 0)); g.strokeStyle = 'rgba(200,240,122,.3)'; g.lineWidth = ref.r * u * .24; g.stroke(); g.strokeStyle = '#fffdf6'; g.lineWidth = 2; g.setLineDash([2, 7]); g.stroke(); g.setLineDash([]);
      const L = v.trail.length > 1 ? v.trail : v.last && v.last.src === 'camera' ? v.last.trace : [];
      for (let i = 1; i < L.length; i++) { g.beginPath(); g.moveTo(...pt(...L[i - 1])); g.lineTo(...pt(...L[i])); g.strokeStyle = good(L[i][1]); g.lineWidth = 6; g.stroke(); }
    }
    g.restore();
  }
  /* finger swing: drag the club head from the ball, back round the ring, then through */
  let on = null, down = false, prev = null;
  function touch(det) { on = det; }
  const polar = e => { const r = cv.getBoundingClientRect(), G = geo(), x = e.clientX - r.left - G.cx, y = e.clientY - r.top - G.cy, s = v.left ? 1 : -1; return { a: Math.atan2(x * s, y) * 180 / Math.PI, dev: Math.max(-55, (Math.hypot(x, y) / G.R - 1) * 60) }; };
  cv.addEventListener('pointerdown', e => { if (!on || v.mode !== 'touch' || !on.armed()) return; const p = polar(e); if (Math.abs(p.a) > 24 || Math.abs(p.dev) > 28) { on.hint('Start on the white ball'); return; } cv.setPointerCapture(e.pointerId); down = true; prev = { th: 0, t: e.timeStamp / 1000, off: p.a, d0: p.dev, sp: 0 }; on.det.reset(); on.det.address(); on.begin(); on.sample({ t: prev.t, th: 0, dev: 0, sp: 0 }); });
  cv.addEventListener('pointermove', e => { if (!down) return; for (const q of (e.getCoalescedEvents ? e.getCoalescedEvents() : []).concat(e)) { const t = q.timeStamp / 1000; if (t <= prev.t) continue; const p = polar(q); let a = p.a - prev.off; a += 360 * Math.round((prev.th - a) / 360); const sp = Math.abs(a - prev.th) / Math.max(.004, t - prev.t); prev.sp += (sp - prev.sp) * .5; prev.th = a; prev.t = t; on.sample({ t, th: a, dev: p.dev - prev.d0 * Math.max(0, 1 - Math.abs(a) / 40), sp: prev.sp }); } });
  const up = () => { if (!down) return; down = false; on.end(); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  return { v, size, draw, touch, geo, canvas: cv };
})();
