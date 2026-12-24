/* The 30-second guide a new player sees before the first hole: how to hold it, when to go, how to swing, how to hit it shorter, and how to pick a club and aim.
   One set of cards for each way of playing. The cards turn by themselves; nothing here touches the swing. */
const Guide = (() => {
  const CSS = `
dialog:has(.gd){width:min(940px,calc(100vw - 24px));padding:16px}
.gd{display:grid;gap:12px}.gd h2{font-size:clamp(25px,6.4vw,34px);line-height:1.02;font-weight:880;font-stretch:84%;margin:0 0 6px;outline:0}.gd p{font-size:17px;line-height:1.4;margin:0}
.gd .txt{min-height:9.6em}.gd .num{display:block;text-align:left;font-size:14px;font-weight:650;color:var(--mute);margin-bottom:4px}
.gd .bar{display:flex;gap:6px;margin:-8px 0 -6px}.gd .bar button{flex:1;height:28px;display:flex;align-items:center}.gd .bar i{display:block;width:100%;height:6px;border-radius:6px;background:var(--line);overflow:hidden}.gd .bar u{display:block;height:100%;width:100%;border-radius:6px;background:#3f9a3a;transform:scaleX(0);transform-origin:left}
.gd .pic{position:relative;border-radius:14px;overflow:hidden;background:#4d8a3a;aspect-ratio:1.18;max-height:46dvh;width:100%}.gd canvas{display:block;width:100%;height:100%}
.gd .say{position:absolute;left:10px;bottom:10px;padding:6px 12px;border-radius:10px;background:var(--deep);color:#fffdf6;font-size:18px;font-weight:780;line-height:1.2;font-style:normal}.gd .say.r{left:auto;right:10px}.gd .say:empty{display:none}.gd .say.go{background:var(--lime);color:var(--ink)}
.gd .tag{position:absolute;left:10px;top:10px;padding:4px 9px;border-radius:7px;background:rgba(9,38,29,.72);color:#fffdf6;font-size:13px;font-weight:700;line-height:1.2;font-style:normal}.gd .tag:empty{display:none}
.gd .mock{position:absolute;left:10px;right:10px;bottom:10px;display:flex;gap:8px;color:#fffdf6;pointer-events:none}.gd .mock[hidden]{display:none}.gd .mock .seg{background:var(--deep);min-height:50px;border-radius:12px;transition:box-shadow .2s}.gd .mock .seg.on{box-shadow:0 0 0 3px var(--lime)}.gd .mock em{flex:none;width:40px;font-style:normal;font-size:24px;font-weight:600;text-align:center;line-height:1}.gd .mock b{font-size:15px}
#opts .howto{width:100%;min-height:48px;background:#e6ebdd;font-size:16px}
.gd .act{display:grid;grid-template-columns:1fr 1.7fr;gap:10px}.gd .act .btn{padding:0 10px}
@media(min-width:760px){.gd{grid-template-columns:1.25fr 1fr;grid-template-rows:auto 1fr auto;gap:6px 24px}.gd .bar{grid-column:1/-1}.gd .pic{grid-row:2/4;aspect-ratio:1.12;max-height:min(62dvh,470px)}.gd .txt{padding-top:10px}.gd p{font-size:20px}.gd .act{align-self:end}}
@media(orientation:landscape) and (max-height:560px){dialog:has(.gd){padding:10px 14px}.gd{grid-template-columns:1.1fr 1fr;grid-template-rows:auto 1fr auto;gap:4px 16px}.gd .bar{grid-column:1/-1}.gd .pic{grid-row:2/4;aspect-ratio:auto;height:calc(100dvh - 90px);max-height:none}.gd .txt{min-height:0;padding-top:2px}.gd h2{font-size:24px}.gd p{font-size:16px;line-height:1.32}.gd .act{align-self:end}.gd .act .btn{min-height:46px}}
@media(max-width:350px){.gd .txt{min-height:11.4em}.gd .act .btn{font-size:16px}}
`;
  /* where the end of the phone, controller or club is in each picture of the strip, in thousandths of the picture */
  const PATH = {"phone":[[498,665],[544,663],[590,654],[633,641],[673,623],[711,603],[749,578],[783,548],[811,517],[833,483],[848,450],[863,415],[871,377],[873,337],[866,298],[851,262],[831,233],[807,209],[779,190],[748,175],[715,163],[682,156],[649,152],[617,152],[588,155],[563,161],[420,650],[335,618],[250,551],[193,449],[188,349],[229,251],[282,191],[323,199],[372,215],[415,220]],"pad":[[488,639],[531,637],[574,629],[614,616],[651,600],[685,581],[721,556],[752,528],[778,497],[797,465],[810,433],[823,400],[831,365],[832,328],[825,291],[812,258],[793,231],[769,209],[742,191],[712,177],[680,167],[648,161],[615,159],[584,161],[555,167],[529,175],[414,625],[335,593],[256,529],[207,430],[210,332],[252,236],[305,182],[347,198],[395,219],[438,228]],"club":[[495,914],[569,909],[642,894],[711,870],[774,838],[833,800],[893,746],[941,685],[973,620],[990,553],[993,488],[992,427],[980,366],[956,307],[921,254],[877,207],[826,172],[769,144],[708,124],[645,113],[581,111],[518,118],[457,133],[402,156],[352,186],[310,222],[366,897],[230,843],[93,731],[14,548],[41,352],[177,184],[328,136],[426,248],[539,364],[626,432]]};
  const N = 26, TOP = 230, THRU = [-15, -32, -50, -68, -86, -104, -120, -132, -142, -150], FW = 320, FH = 360, COLS = 6;
  const cell = th => th >= 0 ? Math.min(N - 1, Math.round(th / TOP * (N - 1))) : N + THRU.reduce((b, v, i) => Math.abs(v - th) < Math.abs(THRU[b] - th) ? i : b, 0);
  const LIME = '#c8f07a', PAPER = '#fffdf6', RED = '#d8202c', clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = t => t * t * (3 - 2 * t);

  /* the words. L is the side the target is on for this player */
  function cards(way, left, held) {
    const T = left ? 'right' : 'left', hand = left ? 'left' : 'right', motion = way === 'motion' || way === 'pad', it = way === 'pad' ? 'controller' : 'phone', all = [];
    if (way === 'motion' && !held) all.push(['hold', 'Hold your phone like a club', `Grip the bottom half in both hands. Point the top edge down at the ball, with the screen facing ${T}, at the target.`]);
    if (way === 'pad' && !held) all.push(['hold', 'Hold it like a club', `Grip only the ${hand} handle, in both hands. The other handle points down at the ball, with the buttons facing ${T}, at the target.`]);
    if (way === 'camera' && !held) all.push(['hold', 'Stand where it can see you', 'Stand 2 to 3 m back, facing the camera, with your whole body in the picture. Hold a stick or TV remote like a club, or use bare hands.']);
    if (motion) all.push(['still', 'Wait for the beep', `Hold the ${it} still, down at the ball. When it beeps, you can swing. No beep, no swing.`]);
    if (way === 'camera') all.push(['still', 'Wait for the beep', 'Keep your hands together, low at the ball, and stay still. When it beeps, you can swing.']);
    if (motion || way === 'camera') all.push(['swing', 'Turn back, then swing through', 'Take about a second to turn back. Stop for a moment at the top, then swing down fast and keep going past the ball.']);
    if (way === 'touch') all.push(['swing', 'Drag round the ring', 'Press on the white ball. Drag back round the ring to the top, then swing down and through the ball without lifting.'], ['line', 'Stay on the ring', 'The closer you stay to the ring, the straighter the ball flies. Drift off it and the ball bends.']);
    if (way === 'stick') all.push(['swing', 'Pull back, then push through', 'Let the stick rest in the middle. Pull it back towards you, then push it straight forward past the middle.'], ['line', 'Push it straight', 'Push straight and the ball flies straight. Push off to one side and the ball goes that way.']);
    all.push(['short', 'Swing softer for short shots', way === 'stick' ? 'How far you pull back sets the distance. On the green, pull back only to the mark.' : way === 'touch' ? 'A slower finger sends the ball a shorter way. On the green, drag back only to the mark.' : 'The speed of your swing sets the distance. Near the green, swing slowly. To putt, just rock your arms gently.']);
    all.push(['aim', 'Pick your club and aim', `The game picks a club and aims for you. To change it, press − or + for the club, and the arrows to aim.${way === 'pad' || way === 'stick' ? ' The arrow buttons on the controller do the same.' : ''}`]);
    return all;
  }

  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS }));
  let run = null; const pics = {};
  const src = n => window.AYUN_GUIDE ? AYUN_GUIDE[n] : `img/guide/${n}.webp${(v => v ? '?v=' + v : '')((document.querySelector('meta[name=version]') || {}).content)}`;
  const strip = way => way === 'motion' ? 'phone' : way === 'pad' ? 'pad' : 'club';
  function load(way) { const s = strip(way), l = ['back', 'swing_' + s]; if (s !== 'club') l.push('hold_' + s); for (const n of l) if (!pics[n] && src(n)) { const i = pics[n] = new Image(); i.decoding = 'async'; i.src = src(n); } }
  const pic = n => { const i = pics[n]; return i && i.complete && i.naturalWidth ? i : null; };

  /* one swing: address, about a second back, a short stop, down fast, through, and a look at the ball. Returns the angle and what is happening */
  function motion(t, size = 1, soft = 1) {
    const top = TOP * size, end = -150 * Math.min(1, size * 1.05), A = .7, B = A + 1.05, C = B + .25, D = C + .26 / soft, E = D + .4 / soft;
    if (t < A) return { th: 0, k: 'set' }; if (t < B) return { th: top * ease((t - A) / (B - A)), k: 'back' }; if (t < C) return { th: top, k: 'stop' }; if (t < D) { const u = (t - C) / (D - C); return { th: top * (1 - u * u), k: 'down' }; }
    const u = clamp((t - D) / (E - D), 0, 1); return { th: end * (1 - (1 - u) * (1 - u)), k: 'thru', fly: t - D };
  }

  /* o: sheet, way, left, held (the hold was just shown), more (words for the last button), done(skipped) */
  function open(o) {
    stop(); load(o.way);
    const { way, left } = o, list = cards(way, left, o.held), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, self = way === 'touch' || way === 'stick', EACH = clamp(30 / list.length, 5.5, 7);
    let n = -1, t = 0, last = performance.now(), raf = 0;
    o.sheet(`<div class="gd"><div class="bar">${list.map((c, i) => `<button data-a="to" data-i="${i}" aria-label="Step ${i + 1}: ${c[1]}"><i><u></u></i></button>`).join('')}</div><div class="pic"><canvas role="img"></canvas><i class="tag"></i><i class="say"></i><div class="mock" aria-hidden="true" hidden><div class="seg"><em>−</em><b>7 iron</b><em>+</em></div><div class="seg"><em>‹</em><b>Aim</b><em>›</em></div></div></div><div class="txt" aria-live="polite"><span class="num"></span><h2 tabindex="-1" autofocus></h2><p></p></div><div class="act"><button class="btn" data-a="skip">Skip</button><button class="btn hot" data-a="next"></button></div></div>`,
      { to: b => go(+b.dataset.i), skip: () => finish(true), next: () => n < list.length - 1 ? go(n + 1) : finish(false) }, true);
    const box = document.querySelector('.gd'), q = s => box.querySelector(s), cv = q('canvas'), g = cv.getContext('2d'), bars = [...box.querySelectorAll('.bar u')], say = q('.say'), tag = q('.tag'), mock = q('.mock'), segs = [...box.querySelectorAll('.mock .seg')], end = n => n === list.length - 1;
    const put = (e, s) => { if (e.textContent !== s) e.textContent = s; };
    function finish(skipped) { stop(); o.done(skipped); }
    function go(i) { n = i; t = 0; const c = list[n]; put(q('.num'), `${n + 1} of ${list.length}`); put(q('h2'), c[1]); put(q('p'), c[2]); q('[data-a=next]').textContent = end(n) ? o.more || 'Start playing' : 'Next'; q('[data-a=skip]').style.visibility = end(n) ? 'hidden' : ''; cv.setAttribute('aria-label', c[1]); mock.hidden = c[0] !== 'aim'; say.className = !self && left ? 'say r' : 'say'; put(say, ''); put(tag, ''); mark(); draw(); }
    const mark = () => bars.forEach((b, i) => b.style.transform = `scaleX(${i < n ? 1 : i > n ? 0 : calm ? 1 : Math.min(1, t / EACH)})`);

    /* ---- drawing. Phone, controller and camera show the golfer as in a mirror, so you can copy it: the target is on your own side */
    let W = 0, H = 0; const mirror = self ? left : !left;         // the strips are drawn as a mirror image of a right-hander
    function fit() { const r = cv.getBoundingClientRect(), D = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * D), h = Math.round(r.height * D); if (w && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; } W = r.width; H = r.height; g.setTransform(cv.width / (W || 1), 0, 0, cv.height / (H || 1), 0, 0); }
    const flip = f => { g.save(); if (!mirror) { g.translate(W, 0); g.scale(-1, 1); } f(); g.restore(); }, X = x => mirror ? x : W - x;
    function back(dim) { const i = pic('back'); if (i) { const k = Math.max(W / i.naturalWidth, H / i.naturalHeight), w = i.naturalWidth * k, h = i.naturalHeight * k; g.drawImage(i, -(w - W) * .2, (H - h) * .6, w, h); } else { const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#8fbfe0'); s.addColorStop(.45, '#cfe3e6'); s.addColorStop(.46, '#5c9a45'); s.addColorStop(1, '#4b8a3a'); g.fillStyle = s; g.fillRect(0, 0, W, H); } if (dim) { g.fillStyle = `rgba(9,38,29,${dim})`; g.fillRect(0, 0, W, H); } }
    const place = (cx = .62, k = 1) => { const h = H * 1.02 * k, w = h * FW / FH; return { x: W * cx - w / 2, y: H - h * .985, w, h }; };
    const man = (th, p) => { const i = pic('swing_' + strip(way)); if (!i) return; const c = cell(th); g.drawImage(i, c % COLS * FW, (c / COLS | 0) * FH, FW, FH, p.x, p.y, p.w, p.h); };
    const ball = (x, y, r, a = 1) => { g.globalAlpha = a; g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1; g.strokeStyle = 'rgba(16,35,29,.35)'; g.stroke(); g.globalAlpha = 1; };
    const spot = p => [p.x + p.w * .488, p.y + p.h * .962];
    /* the light trail behind the end of the phone, controller or club */
    function trail(p, m) { const L = PATH[strip(way)], pt = i => [p.x + L[i][0] / 1000 * p.w, p.y + L[i][1] / 1000 * p.h], c = cell(m.th); g.lineCap = g.lineJoin = 'round'; const line = (a, b, col) => { if (b - a < 1) return; g.beginPath(); for (let i = a; i <= b; i++) g.lineTo(...pt(i)); g.strokeStyle = col; g.lineWidth = Math.max(4, p.w * .016); g.stroke(); }; if (m.k === 'back' || m.k === 'stop') line(0, c, 'rgba(143,214,240,.9)'); else if (m.k === 'down') line(c, cell(m.top || TOP), LIME); else if (m.k === 'thru') { const P = [pt(0)]; for (let i = N; i <= c; i++) P.push(pt(i)); g.beginPath(); g.moveTo(...P[0]); for (let i = 1; i < P.length - 1; i++) g.quadraticCurveTo(...P[i], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2); g.lineTo(...P[P.length - 1]); g.strokeStyle = LIME; g.lineWidth = Math.max(4, p.w * .016); g.stroke(); } }
    /* the ball leaves towards the target, up and away */
    function fly(p, s, far = 1, low) { const [x, y] = spot(p), u = clamp(s / (low ? 1.1 : .9), 0, 1), e = 1 - (1 - u) * (1 - u), tx = x + (W * .07 - x) * far, arc = low ? H * .1 : H * .26 * far; const at = k => [x + (tx - x) * k, y + (H * .56 - y) * k * (low ? .35 : 1) - Math.sin(Math.PI * Math.min(1, k * (low ? 1 : .72))) * arc]; g.beginPath(); for (let i = 0; i <= 20; i++) g.lineTo(...at(e * i / 20)); g.strokeStyle = 'rgba(255,253,246,.75)'; g.lineWidth = 2.5; g.setLineDash([2, 7]); g.lineCap = 'round'; g.stroke(); g.setLineDash([]); const b = at(e); ball(b[0], b[1], Math.max(2.6, p.w * .017 * (1 - e * .4))); }
    const words = (s, on) => { put(say, s); say.classList.toggle('go', !!on); };
    const ringAt = (x, y, t0) => { g.beginPath(); g.arc(x, y, 11 + 3 * Math.sin(t0 * 5), 0, 7); g.strokeStyle = LIME; g.lineWidth = 3; g.stroke(); };
    const flag = (x, y, h) => { g.strokeStyle = PAPER; g.lineWidth = Math.max(2, h * .05); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h); g.stroke(); g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + h * .5, y - h * .8); g.lineTo(x, y - h * .6); g.fillStyle = RED; g.fill(); };

    /* the ring on the screen, with a finger on the club head */
    const RING = () => ({ cx: W / 2, cy: H * .5, R: Math.min(W, H) * .39 }), side = left ? 1 : -1, on = (G, th, off = 0) => { const a = th * Math.PI / 180, r = G.R * (1 + off); return [G.cx + side * Math.sin(a) * r, G.cy + Math.cos(a) * r]; };
    function ring(m, off = () => 0) {
      const G = RING(); g.lineCap = 'round'; const arc = (a, b, f) => { g.beginPath(); for (let i = 0; i <= 60; i++) { const th = a + (b - a) * i / 60; g.lineTo(...on(G, th, f ? f(th) : 0)); } };
      arc(-115, 250); g.strokeStyle = 'rgba(200,240,122,.24)'; g.lineWidth = G.R * .22; g.stroke(); arc(-115, 250); g.strokeStyle = 'rgba(255,253,246,.7)'; g.lineWidth = 2; g.setLineDash([2, 8]); g.stroke(); g.setLineDash([]);
      const p = { h: G.R * 1.5, w: G.R * 1.5 * FW / FH }; p.x = G.cx - p.w / 2; p.y = G.cy - p.h * .56; flip(() => man(m.th, { ...p, x: W - G.cx - p.w / 2 }));
      if (m.k === 'back' || m.k === 'stop') { arc(0, m.th, off); g.strokeStyle = '#8fd6f0'; g.lineWidth = 6; g.stroke(); } if (m.k === 'down' || m.k === 'thru') { arc(TOP, m.th, off); const bad = Math.abs(off(20)) > .08; g.strokeStyle = bad ? '#ff5a5f' : LIME; g.lineWidth = 6; g.stroke(); }
      const b = on(G, 0); ball(b[0], b[1], 8); const f = on(G, Math.max(m.th, -115), off(m.th)); g.beginPath(); g.arc(...f, 24, 0, 7); g.fillStyle = 'rgba(255,253,246,.35)'; g.fill(); g.beginPath(); g.arc(...f, 11, 0, 7); g.fillStyle = RED; g.fill(); g.lineWidth = 2.5; g.strokeStyle = PAPER; g.stroke();
    }
    /* a controller from above with one stick moving. x and y from -1 to 1, y is towards you */
    function pad(x, y, path) {
      const s = Math.min(W * .52, H * .62), cx = left ? W - s * .62 : s * .62, cy = H * .58, u = s / 2; g.save(); g.translate(cx, cy); g.fillStyle = 'rgba(9,38,29,.28)'; g.beginPath(); g.ellipse(0, u * .62, u * .95, u * .16, 0, 0, 7); g.fill();
      g.beginPath(); g.moveTo(-u * .5, -u * .5); g.bezierCurveTo(-u * .2, -u * .56, u * .2, -u * .56, u * .5, -u * .5); g.bezierCurveTo(u * .9, -u * .5, u, u * .1, u * .98, u * .42); g.bezierCurveTo(u * .95, u * .78, u * .7, u * .7, u * .5, u * .34); g.lineTo(-u * .5, u * .34); g.bezierCurveTo(-u * .7, u * .7, -u * .95, u * .78, -u * .98, u * .42); g.bezierCurveTo(-u, u * .1, -u * .9, -u * .5, -u * .5, -u * .5); g.closePath(); g.fillStyle = '#f2f4f5'; g.fill(); g.strokeStyle = '#c3ccd0'; g.lineWidth = 2; g.stroke();
      const dot = (a, b, r, c) => { g.beginPath(); g.arc(a * u, b * u, r * u, 0, 7); g.fillStyle = c; g.fill(); }; for (const [a, b] of [[.62, -.3], [.62, -.06], [.5, -.18], [.74, -.18]]) dot(a, b, .055, '#59646c'); g.fillStyle = '#59646c'; g.fillRect(-u * .74, -u * .22, u * .24, u * .08); g.fillRect(-u * .66, -u * .3, u * .08, u * .24);
      dot(-.3, .12, .17, '#1a2024'); dot(-.3, .12, .11, '#39434a'); dot(.3, .12, .21, '#1a2024'); const r = u * .2, sx = .3 * u + x * r, sy = .12 * u + y * r; if (path) { g.strokeStyle = path; g.lineWidth = u * .05; g.lineCap = 'round'; g.beginPath(); g.moveTo(.3 * u, .12 * u); g.lineTo(sx, sy); g.stroke(); } g.beginPath(); g.arc(sx, sy, u * .15, 0, 7); g.fillStyle = RED; g.fill(); g.lineWidth = 2.5; g.strokeStyle = PAPER; g.stroke();
      if (Math.hypot(x, y) > .15) { const d = Math.sign(y), ax = .3 * u + x * r, ay = .12 * u + d * u * .62; g.fillStyle = path || LIME; g.strokeStyle = '#10231d'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(ax, ay + d * u * .16); g.lineTo(ax - u * .13, ay); g.lineTo(ax + u * .13, ay); g.closePath(); g.fill(); g.stroke(); }
      g.restore();
    }
    const stickAt = m => m.k === 'set' ? 0 : m.th > 0 ? m.th / TOP : m.fly > .7 ? 0 : -clamp(-m.th / 60, 0, 1);

    function draw() {
      fit(); if (!W) return; g.clearRect(0, 0, W, H); const c = list[n][0], cam = way === 'camera'; g.lineCap = g.lineJoin = 'round';
      if (c === 'aim') {
        back(0); const a = Math.sin(clamp((t - 2.6) % 6 / 2.6, 0, 1) * Math.PI * 2) * .2, k = calm || t < 2.6, s = Math.max(W / 960, H / 495), bx = W * .5, by = H * .8, fx = 325.5 * s - (960 * s - W) * .2, fy = 226 * s + (H - 495 * s) * .6, d = k ? 0 : a, dx = fx - bx, dy = fy - by, ex = bx + dx * Math.cos(d) - dy * Math.sin(d) * .55, ey = by + dy * .97;
        g.beginPath(); g.moveTo(bx, by - 10); g.lineTo(ex, ey); g.strokeStyle = PAPER; g.lineWidth = 3; g.setLineDash([3, 9]); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(ex, ey, 9, 0, 7); g.strokeStyle = LIME; g.lineWidth = 3.5; g.stroke(); ball(bx, by - 6, 7); flag(fx, fy + 3, Math.max(24, H * .1));
        segs[0].classList.toggle('on', t < 2.6 && !calm); segs[1].classList.toggle('on', t >= 2.6 && !calm); put(segs[0].children[1], !calm && t > 1.3 ? '6 iron' : '7 iron'); return;
      }
      back(self ? .42 : c === 'hold' && !cam ? .05 : .1);
      if (c === 'hold' && !cam) {
        const i = pic('hold_' + strip(way)); put(tag, 'Copy this, like a mirror'); if (!i) return; const k = Math.max(H / 600 * 1.02, W / 900 * 1.02), w = 900 * k, h = 600 * k, m = HOLD[strip(way)], x = W * .56 - w * m.mid, y = Math.min(0, (H - h) * .8);
        flip(() => { g.drawImage(i, x, y, w, h); const A = [x + m.tip[0] * w, y + m.tip[1] * h], B = [x + m.ball[0] * w, y + m.ball[1] * h], l = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / l, uy = (B[1] - A[1]) / l, p = calm ? 1 : .5 + .5 * Math.sin(t * 4);
          g.strokeStyle = LIME; g.lineWidth = 4; g.setLineDash([2, 10]); g.lineDashOffset = -t * 22; g.beginPath(); g.moveTo(A[0] + ux * 14, A[1] + uy * 14); g.lineTo(B[0] - ux * 24, B[1] - uy * 24); g.stroke(); g.setLineDash([]); g.fillStyle = LIME; g.beginPath(); g.moveTo(B[0] - ux * 13, B[1] - uy * 13); g.lineTo(B[0] - ux * 29 - uy * 9, B[1] - uy * 29 + ux * 9); g.lineTo(B[0] - ux * 29 + uy * 9, B[1] - uy * 29 - ux * 9); g.fill(); ball(B[0], B[1], Math.max(6, H * .024));
          /* which way it looks: at the target */
          const S = [x + m.look[0] * w, y + m.look[1] * h], e = S[0] - W * .2 - 6 * p; g.strokeStyle = g.fillStyle = PAPER; g.lineWidth = 5; g.beginPath(); g.moveTo(S[0], S[1]); g.lineTo(e + 14, S[1] + 6); g.stroke(); g.beginPath(); g.moveTo(e, S[1] + 7); g.lineTo(e + 18, S[1] - 4); g.lineTo(e + 17, S[1] + 16); g.fill(); });
        const tx = W * .1; flag(X(tx), H * .56, H * .2); g.fillStyle = PAPER; g.font = '750 15px Archivo,sans-serif'; g.textAlign = mirror ? 'left' : 'right'; g.shadowColor = 'rgba(9,38,29,.9)'; g.shadowBlur = 5; g.fillText('Target', mirror ? 12 : W - 12, H * .56 + 20); g.shadowBlur = 0; return;
      }
      const T = calm ? 1.9 : t % 3.9;
      if (c === 'hold') { const p = place(.5, .8); put(tag, 'This is what the camera should see'); flip(() => man(0, p)); const m = 14, l = 26; g.strokeStyle = LIME; g.lineWidth = 4; const x0 = p.x + p.w * .12, x1 = p.x + p.w * .88, y0 = H * .2, y1 = H - m; g.beginPath(); for (const [x, y, a, b] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) { g.moveTo(x + a * l, y); g.lineTo(x, y); g.lineTo(x, y + b * l); } g.stroke(); return; }
      if (c === 'still') { const p = place(.7), go = calm || t > 2.4; flip(() => { man(0, p); const [x, y] = spot(p); ball(x, y, p.w * .018); if (go) ringAt(x, y, t); }); put(tag, 'Copy this, like a mirror'); words(go ? 'Beep! Now swing' : 'Hold still', go); return; }
      const soft = c === 'short', lap = Math.floor(t / 3.9) % 2, m = motion(T, soft ? .3 : 1, soft ? .55 : 1); m.top = soft ? TOP * .3 : TOP;
      const beat = { set: soft ? 'Short shot' : 'Ready', back: way === 'stick' ? soft ? 'Pull back a little' : 'Pull back' : way === 'touch' ? 'Drag back' : 'Turn back', stop: way === 'stick' || way === 'touch' ? soft ? 'Not too far' : 'To the top' : 'Stop a moment', down: soft ? 'Softly' : way === 'stick' ? 'Push!' : 'Through!', thru: soft ? 'Short and soft' : 'Keep going' }[m.k];
      if (way === 'touch') { const off = c === 'line' && lap ? th => m.k === 'down' || m.k === 'thru' ? .3 * Math.sin(clamp((TOP - th) / 260, 0, 1) * Math.PI) : 0 : () => 0; ring(m, off); if (c === 'line') words(m.k === 'thru' ? lap ? 'Off the ring: it bends' : 'On the ring: straight' : lap ? 'Drifting off' : 'Staying on', !lap); else words(beat, m.k === 'down' || m.k === 'thru'); return; }
      if (way === 'stick') { const y = stickAt(m), x = c === 'line' && lap && y < 0 ? .75 : 0, p = place(.5, .86), sx = left ? -p.w * .12 : W - p.w * .88; p.x = mirror ? sx : W - sx - p.w; flip(() => { man(m.th, p); const [bx, by] = spot(p); if (!m.fly) ball(bx, by, p.w * .02); }); pad(x, y, y > 0 ? '#8fd6f0' : x ? '#ff5a5f' : LIME); if (c === 'line') words(m.k === 'thru' ? lap ? 'Off to one side' : 'Straight' : lap ? 'Now a crooked push' : 'A straight push', !lap); else words(beat, m.k === 'down' || m.k === 'thru'); return; }
      const p = place(); flip(() => { trail(p, m); man(m.th, p); if (m.fly == null) ball(...spot(p), p.w * .018); else fly(p, m.fly, soft ? .55 : 1, soft); }); put(tag, 'Copy this, like a mirror'); words(beat, m.k === 'down' || m.k === 'thru');
    }
    function step(dt) { if (!cv.isConnected) return stop(); if (!cv.closest('dialog').open) return finish(true); t += dt; if (!calm && t >= EACH && !end(n)) go(n + 1); mark(); draw(); }
    const frame = ms => { raf = requestAnimationFrame(frame); const dt = clamp((ms - last) / 1000, 0, .1); last = ms; step(dt); };
    run = { end() { cancelAnimationFrame(raf); for (const k in pics) { if (/^(swing|hold)/.test(k)) { pics[k].src = ''; delete pics[k]; } } }, step, go, get n() { return n; }, get t() { return t; }, list, EACH }; go(0); raf = requestAnimationFrame(frame);
  }
  function stop() { if (run) { const r = run; run = null; r.end(); } }
  const HOLD = {"phone":{"mid":0.42,"tip":[0.527,0.489],"ball":[0.665,0.968],"look":[0.48200000000000004,0.399]},"pad":{"mid":0.42,"tip":[0.51,0.451],"ball":[0.665,0.968],"look":[0.465,0.361]}};
  return { open, stop, load, cards, get now() { return run; } };
})();
