/* The game: screens, camera work, shots, scoring, training. */
(() => {
  const T = THREE, $ = s => document.querySelector(s), P = Physics, clamp = Swing.clamp, V = ArcView.v;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('ayun.' + k)) ?? d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem('ayun.' + k, JSON.stringify(v)); } catch (e) { } } };
  const set = Object.assign({ hand: 'right', help: .25, gain: {}, speak: true, sound: 'normal', music: 'normal', golf: true, knock: 'sharp', swish: true, rec: false, buzz: false, setface: false, who: 'man', watch: 'swing', cat: 'dobby', gold: true, star: true, course: 'saujana' }, store.get('set', {})); if (set.cat !== 'none' && !CatFace.ids.includes(set.cat)) set.cat = 'dobby'; CatWear.own(set.catfit); if (!set.v2) { set.v2 = 1; set.help = .25; delete set.gain.motion; } if (!set.v3) { set.v3 = 1; delete set.gain.motion; delete set.gain.pad; } set.speedK = set.speedK || {}; set.base = set.base || {}; if (!set.v4) { set.v4 = 1; for (const c of [set, ...(set.players || []).map(p => p && p.cal)]) for (const o of c ? [c.gain, c === set && c.speedK] : []) for (const [m, k] of [['pad', .84], ['motion', .82]]) if (o && o[m]) o[m] *= k; }      /* club speed is read in full since this version, about a fifth higher than before: a full swing learned earlier still counts as 100% */ let mine = null; const save = () => store.set('set', mine ? { ...set, ...mine } : set);      // mine: this phone's own choices, kept safe while it follows a big screen
  const G = { mode: 'home', drill: 'full', phase: 'wait', hole: 0, scores: [], swings: [], log: (l => Array.isArray(l) ? l.filter(Array.isArray) : [])(store.get('log', [])), aim: 0, club: P.CLUBS[0], wind: { x: 0, z: 0 }, ps: [], me: 0 };
  /* up to six people take turns; each keeps a ball, a card, a hand and a full swing of their own. Alone, everything lives in G and set as usual */
  const LOOK = [['#ffffff', '#b3202a', '#d8202c'], ['#ffe14d', '#d9a400', '#a87800'], ['#ff9d6b', '#d9581c', '#c2470f'], ['#7fd6ff', '#1c78b0', '#156b9f'], ['#cdaaff', '#7440b0', '#6a35a6'], ['#ff9fd2', '#c43a86', '#b02a75']], NUM = ['one', 'two', 'three', 'four', 'five', 'six'];
  const me = () => G.ps.length > 1 ? G.ps[G.me] : null, cal = () => me() && me().cal || set, KEEP = ['ball', 'tee', 'strokes', 'putts', 'pens', 'plug', 'scores', 'swings'];
  const earns = () => !me() || !G.me;      // badges (js/badges.js) belong to this device: the player alone, or player 1 of several
  const keep = () => { const p = me(); if (p) for (const k of KEEP) p[k] = G[k]; }, take = p => { G.me = G.ps.indexOf(p); for (const k of KEEP) G[k] = p[k]; };
  /* how strict the game is. tight = room for error in the swing score (less is stricter), show = how much of your miss reaches the ball, hand = the same again for swings
     without a face reading, pull = how much distance is corrected for you, strike = cost of a poor swing */
  /* show = 1 - forgiveness: how much of a mistake reaches the ball. pull = how much of the distance is corrected for you */
  const LEVEL = {
    easy: { name: 'Beginner', off: 80, text: 'Forgives 80% of a mistake.', tight: 1.5, hand: 1, show: .2, pull: .8, strike: .8, wind: [1.2, 3.6], line: 1, cup: .13, fast: 2.4, gimme: .45 },
    real: { name: 'Intermediate', off: 60, text: 'Forgives 60% of a mistake.', tight: 1, hand: 1, show: .4, pull: .6, strike: 1, wind: [1.5, 4.8], line: .45, cup: .1, fast: 1.75, gimme: .3 },
    tour: { name: 'Expert', off: 40, text: 'Forgives 40% of a mistake.', tight: .75, hand: 1.3, show: .6, pull: .4, strike: 1.3, wind: [2.2, 6.4], line: .22, cup: .08, fast: 1.55, gimme: 0 },
    acu: { name: 'Pro Golfer', off: 25, text: 'Forgives only 25%. Swears at every mistake.', tight: .65, hand: 1.6, show: .75, pull: .25, strike: 1.35, wind: [2.2, 6.4], line: .22, cup: .08, fast: 1.55, gimme: 0 }
  };
  /* the weekly tournament: one level for everyone. It stays out of the lists, so nobody can pick it or change it. set.was keeps the player's own level, course and holes until the tournament is left */
  Object.defineProperty(LEVEL, 'cup', { value: { name: 'Tournament', off: 20, tight: .65, hand: 1.6, show: .8, pull: .2, strike: 1.4, wind: [2.2, 6.4], line: .22, cup: .08, fast: 1.55, gimme: 0 } });
  let cup = false, going = false; const mineBack = () => { const w = typeof set.was === 'string' ? { level: set.was } : set.was; delete set.was; if (w) { const { course, ...q } = w; Object.assign(set, q); return course; } };
  const cupUp = () => { cup = true; set.was = set.was || { level: set.level, course: set.course, long: !!set.long, nine: { ...set.nine } }; set.long = true; set.nine = { ...set.nine, [Week.course()]: 0 }; save(); };
  const uncup = () => { cup = false; G.duel = G.air = G.pin = G.mini = null; if (!set.was) return; const c = mineBack(); save(); level(); if (c) choice(c); }; { const c = mineBack(); if (c) set.course = c; }
  /* an online match (js/live.js): the room this device is playing in. Course, holes and level come from the room, and the player's own come back through set.was, as with the tournament */
  let match = null, pals = null, dressed = ''; const live = () => match && G.mode === 'play';
  if (!LEVEL[set.level]) set.level = 'real'; const LV = () => LEVEL[set.level], pro = () => set.level === 'tour' || set.level === 'acu' || set.level === 'cup', level = () => { Swing.strict(LV().tight); Coach.be(set.level === 'acu' ? 'acu' : 'coach'); }; level(); const bestKey = () => set.level === 'easy' ? 'best' : 'best.' + set.level;
  const PUTT = P.CLUBS.find(c => c.putt), small = Math.min(innerWidth, innerHeight) < 700, quality = !Real.lite;
  let list = [], raw = {}, scene3 = null, room = null, link = null;
  /* Kampung Mini Golf: the little world the ball rolls in (js/mini.js), or nothing on a real course. cid: the course being set up or played */
  const mw = () => scene3 && scene3.mini, cid = () => G.mini ? 'kampung' : set.course;

  /* ---------- sound ---------- */
  let ac = null;
  const audio = () => { if (!ac) try { ac = new (window.AudioContext || webkitAudioContext)(); } catch (e) { } if (ac && ac.state === 'suspended') ac.resume(); if (ac) { Coach.use(ac); Sounds.use(ac); Music.use(ac); if (G.mode === 'play' || G.mode === 'train') Ambience.start(ac); } };
  function tone(f, d = .12, vol = .16, type = 'sine', when = 0, to) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + when; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.012, d / 4)); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02); }
  function noise(d, f, vol, q = 1) { if (!ac) return; const n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; l.type = 'bandpass'; l.frequency.value = f; l.Q.value = q; g.gain.value = vol; s.connect(l).connect(g).connect(ac.destination); s.start(); }
  /* the sound of the club through the air: one real swoosh as the club comes down, louder and sharper the faster it moves */
  let air = null, airOff = 0; function swish(rate, down) {
    if (!ac) return; const k = Math.min(1.2, rate / 1500), now = performance.now();
    if (air) { if (now < air.until) { air.top = Math.max(air.top, k); air.s.vol.setTargetAtTime(.9 * air.top ** 2, ac.currentTime, .015); return; } if (k < .2 || now > air.until + 350) air = null; return; }
    if (!down || k < .28 || now < airOff) return; const s = Sounds.any('swish', 4, { gain: .9 * k * k, rate: .82 + .36 * k }); if (s) air = { s, top: k, until: now + 400 };
  }
  /* the ball cuts the whoosh off */
  function hushAir() { airOff = performance.now() + 450; if (air) { air.s.stop(.05); air = null; } }
  const wood = c => c && /^(D|\dW|\dH)$/.test(c.id);
  const snd = {
    ready() { tone(660, .12, .11); tone(990, .2, .11, 'sine', .11); },
    /* the strike: which club, how hard, and what the ball is lying on */
    hit(p, dull = 1) {
      const c = G.club, r = .96 + Math.random() * .08, chip = !wood(c) && p < .45, g = .3 + .7 * Math.min(1, p); if (!ac) return;
      const s = wood(c) ? Sounds.any('drive', 4, { gain: g, rate: r * dull }) : chip ? Sounds.any('chip', 3, { gain: .25 + p, rate: r * dull }) : Sounds.any('iron', 4, { gain: g, rate: r * dull });
      if (!s) { noise(.07, 2600, .5 + p * .7, .8); tone(300, .07, .3 * p + .1, 'triangle', 0, 120); noise(.35, 700, .12 * p); return; }
      if (G.lie === 3) Sounds.any('sand', 3, { gain: .7 * g, rate: 1.1 }); else if (G.lie === 0) Sounds.any('rough', 3, { gain: .4 * g, rate: 1.1 });
    },
    putt(p = .4) { if (!Sounds.any('putt', 4, { gain: .16 + .42 * Math.min(1, p), rate: .97 + Math.random() * .06 })) tone(900, .04, .2, 'triangle'); },
    cup() { Ambience.hit('cup', .8); }, lip() { if (!Sounds.any('cup', 1, { gain: .3, rate: 1.15 })) tone(420, .05, .16, 'triangle'); else setTimeout(() => Ambience.crowd('ooh', .16), 250); },
    /* polite applause: a little for a par, more for something special */
    claps(under) { Ambience.crowd('claps', Math.min(.5, .16 + .1 * under)); },
    splash() { Ambience.hit('water'); }, land(kind = 'grass', p = .6) { Ambience.hit(kind, p); },
    poor(n, p = .7) {
      if (/thin|Top/.test(n)) { if (Sounds.play('thin1', { gain: .4 + .5 * p })) return; tone(1500, .05, .3, 'square', 0, 700); noise(.05, 3400, .5, 2); }
      else if (/fat|Chunk/.test(n)) { if (Sounds.any('fat', 2, { gain: .5 + .5 * p })) { Sounds.any('iron', 4, { gain: .16, rate: .85, when: .012 }); return; } noise(.2, 170, 1, .7); tone(95, .14, .4, 'sine', 0, 60); }
      else snd.hit(p * .8, .86);
    },
    tree(k) { Ambience.hit(k); }, groan() { setTimeout(() => Ambience.crowd('sigh', .36), 350); }, no() { tone(210, .16, .08, 'triangle'); }
  };
  function say(t) { if (set.speak) Coach.speak(t); }
  /* which song fits the moment, and how loud: soft under a swing, a voice or a special move, silent for the tempo beat and on a phone that is the club */
  const ended = () => dlg.open && G.phase !== 'address' && G.route && (G.ps.length ? G.ps.every(p => p.scores.length >= G.route.length) : G.scores.length >= G.route.length);
  function music() {
    const m = G.mode, big = ult.active || mo.part.skybreaker && mo.part.skybreaker.active || mo.part.fireworks && mo.part.fireworks.active; let k = m === 'home' ? dlg.open && dlg.querySelector('.lv-h') ? 'lobby' : 'menu' : m === 'control' || m === 'train' && G.drill === 'tempo' ? '' : m === 'play' && ended() ? 'end' : m === 'play' && G.route && G.route.length > 1 && G.hole === G.route.length - 1 ? 'last' : G.mini || Real.time.high < 25 ? 'evening' : 'course';
    Music.mood(k, Ambience.ducked || big ? .3 : m !== 'home' && G.phase === 'address' && !dlg.open ? .45 : 1);
  }
  Music.setting = set.music; setInterval(music, 200); addEventListener('click', () => { if (set.music === 'off') return; if (!ac) try { ac = new (window.AudioContext || webkitAudioContext)(); } catch (e) { } if (ac && ac.state === 'suspended') ac.resume(); Music.use(ac); Sounds.use(ac); }, true);      // the first tap anywhere starts the menu song
  const musicBtn = () => { $('#bMusic span').textContent = `Music: ${Music.LEVELS[Music.setting].toLowerCase()}`; $('#bMusic').classList.toggle('off', Music.setting === 'off'); }; musicBtn(); $('#bMusic').onclick = () => { const l = Object.keys(Music.LEVELS); Music.setting = set.music = l[(l.indexOf(Music.setting) + 1) % l.length]; save(); audio(); musicBtn(); };
  let beat = 0; function metronome() { clearInterval(beat); beat = 0; if (G.mode !== 'train' || G.drill !== 'tempo') return; const go = () => { if (G.phase !== 'address' || !ac) return; tone(620, .06, .13); tone(620, .06, .13, 'sine', .28); tone(620, .06, .13, 'sine', .56); tone(1240, .12, .22, 'sine', .84 + .28); tone(820, .06, .16, 'sine', .84); }; go(); beat = setInterval(go, 3200); }

  /* ---------- 3D ---------- */
  const R = new T.WebGLRenderer({ canvas: $('#scene'), antialias: !Real.touch, powerPreference: 'high-performance' }), fx = Real.tv ? null : Effects.make(R, quality), scene = new T.Scene(), cam = new T.PerspectiveCamera(58, 1, .3, 24000);
  scene.fog = new T.Fog('#c3d3da', 220, 7500); if (fx) scene.fog.color.setRGB(.56, .7, .82, T.LinearSRGBColorSpace); R.toneMapping = fx ? T.NoToneMapping : T.ACESFilmicToneMapping; R.toneMappingExposure = .9; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; let ratio = Math.min(devicePixelRatio || 1, small ? 1.7 : 1.6); if (Real.weak) { ratio = Math.min(ratio, 1); if (fx) fx.set.samples = 2; } if (Real.touch) { ratio = Math.min(ratio, 1.5); if (fx) fx.set.samples = 2; } if (Real.tv) ratio = Math.min(ratio, (Real.bare ? 432 : 540) * (Real.pick.tvr || 1) / Math.max(360, innerHeight));
  const sun = new T.DirectionalLight('#ffdcae', 5.4); sun.position.copy(Scenery.SUN).multiplyScalar(40); sun.castShadow = true; sun.shadow.mapSize.set(quality ? 2048 : 1024, quality ? 2048 : 1024); Object.assign(sun.shadow.camera, { left: -3.6, right: 3.6, top: 3.6, bottom: -3.6, near: 20, far: 60 }); sun.shadow.normalBias = .012; sun.shadow.radius = 3; const bounce = new T.HemisphereLight('#b4d0f0', '#626b3a', 1.55); scene.add(sun, sun.target, bounce);
  function daylight() { if (!Real.on) return; const d = Real.time; sun.color.set(d.sun); sun.intensity = d.power; bounce.color.set(d.above); bounce.groundColor.set(d.below); bounce.intensity = d.fill; if (fx) scene.fog.color.setRGB(...d.haze, T.LinearSRGBColorSpace); else scene.fog.color.setRGB(...d.haze.map(v => v * .9), T.LinearSRGBColorSpace); const m = sky.material; sky.material = Course3D.sky().material; m.dispose(); }
  /* tree shadows over the whole view. The trees stand still, so this map is only drawn again when you move on */
  const wide = new T.DirectionalLight('#ffffff', 0); wide.castShadow = true; wide.shadow.mapSize.setScalar(quality ? 4096 : Real.touch ? 1024 : 2048); wide.shadow.autoUpdate = false; wide.shadow.bias = -.0007; wide.shadow.normalBias = .05; wide.shadow.radius = 2.6; scene.add(wide, wide.target);
  let baked = {}, baking = false; function bake(x, z, r) { if (!wide.castShadow || baked.s === scene3 && baked.r === r && Math.hypot(x - baked.x, z - baked.z) < r * .3) return; baked = { s: scene3, x, z, r }; const y = scene3.height(x, z); wide.target.position.set(x, y, z); wide.position.copy(wide.target.position).addScaledVector(Scenery.SUN, 420); wide.target.updateMatrixWorld(); Object.assign(wide.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 60, far: 900 }); wide.shadow.camera.updateProjectionMatrix(); baking = wide.shadow.needsUpdate = true; }
  /* motion blur: a fast ball leaves a short soft smear, and on strong computers the course smears a little as the camera flies along */
  const smear = new T.Mesh(new T.SphereGeometry(.0214, 10, 8), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .34, depthWrite: false })), sb = new T.Vector3(), sc = new T.Vector3(), sv = new T.Vector3(); smear.visible = false; scene.add(smear); let st = 0;
  /* the golfer's shoes and the ball press a soft dark patch into the grass */
  const pr = Scenery.press, PW = [[-.21, .10, .17, .62], [-.21, -.05, .16, .62], [.21, .10, .17, .62], [.21, -.05, .16, .62], [0, .06, .62, .30]];
  function streaked() {
    if (Scenery.pressing()) { const on = manShade.visible, c = Math.cos(man.rotation.y), n = Math.sin(man.rotation.y), b = ballM.position; PW.forEach(([x, z, r, k], i) => pr[i].set(manShade.position.x + x * c + z * n, manShade.position.z - x * n + z * c, r, on ? k : 0));
      pr[5].set(b.x, b.z, .045, ballM.visible && scene3 && b.y - scene3.height(b.x, b.z) < .06 ? .75 : 0); if (!mo.part.caddie || !mo.part.caddie.rests) pr[6].w = pr[7].w = 0; else mo.part.caddie.rests(pr[6], pr[7]); }
    if (Real.tv) return; const t = performance.now(), k = Math.min(1.5, 16.7 / Math.max(1, t - st)), fly = G.phase === 'flight' && ballM.visible && !G.club.putt && t - st < 90; st = t; if (fx) fx.blur = fly ? ballM.position : null; sv.copy(ballM.position).sub(sb).sub(cam.position).add(sc); sb.copy(ballM.position); sc.copy(cam.position);
    const s = ballM.scale.x, l = sv.length() * k * .5; smear.visible = fly && l > .0214 * s * .8 && l < 6; if (smear.visible) { smear.position.copy(ballM.position).addScaledVector(sv, -k * .25); smear.scale.set(s * .86, s * .86, l / .0428 + s * .5); smear.lookAt(ballM.position); }
  }
  function draw() {
    const cast = (l, v) => l.forEach(o => o.castShadow = v), cat = caddie.mesh(), movers = cat ? [...manM, cat] : manM; if (baking) { cast(scene3.casters, true); cast(movers, false); sun.shadow.autoUpdate = false; }
    streaked(); if (fx) fx.render(scene, cam); else if (plate) plate.draw(scene3); else R.render(scene, cam);
    if (baking) { cast(scene3.casters, false); cast(movers, true); sun.shadow.autoUpdate = true; baking = false; }
  }
  const sky = Course3D.sky(); scene.add(sky); Course3D.use(R); if (Real.tv) { sky.renderOrder = 5; R.debug.checkShaderErrors = false; } const plate = Real.tv ? Still.make(R, scene, cam, sky) : null;      // on a TV the sky is drawn last, only where nothing stands in front
  const ballM = new T.Mesh(new T.SphereGeometry(.0214, 16, 12), new T.MeshLambertMaterial({ color: '#fff', emissive: '#777' })), shade = new T.Mesh(new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#0c2413', transparent: true, opacity: .35, depthWrite: false }));
  /* the golfer: a simple drawn one at first, then a real-looking man or woman once the files are in */
  let fitting = null;      // the dressing room, while it is open
  const man = new T.Group(), manM = [], drawnMan = Course3D.golfer(), at = { th: 0, left: false, id: 'd', putt: false, i: 0, who: '', fit: null, stand: false }; let him = null;
  /* what the golfer wears: this player's own choice, or the kit that goes with their number */
  const clothe = () => { const f = me() ? (G.ps[at.i] || {}).fit : at.i ? null : set.fit, k = at.fit || Wardrobe.kit(f, at.i, at.who), u = him.userData; if (u.kit) u.kit(k); else u.shirt(at.fit || f ? k.shirt : LOOK[at.i][1]); };
  function wear(m) { if (him) man.remove(him); him = m; man.add(m); manM.length = 0; m.traverse(o => o.castShadow && manM.push(o)); const u = m.userData; clothe(); u.club(at.id, at.putt); u.set(at.th, at.left); if (at.stand && u.stand) u.stand(true); }
  man.userData = { set(th, left) { at.th = th; at.left = left; him.userData.set(th, left); }, go(th, left) { const u = him.userData; at.left = left; if (u.go) u.go(th, left); else u.set(th, left); }, swing() { if (him.userData.swing) him.userData.swing(); }, now() { const u = him.userData; return u.now ? u.now() : 0; }, rest(left) { const u = him.userData; at.th = 0; at.left = left; if (u.rest) u.rest(left); else u.set(0, left); }, flow(dt, t) { if (him.userData.flow) him.userData.flow(dt, t); }, club(id, putt) { at.id = id; at.putt = putt; him.userData.club(id, putt); }, player(i) { at.i = i; clothe(); }, dress(f) { at.fit = f; clothe(); }, stand(v) { at.stand = v; if (him.userData.stand) him.userData.stand(v); him.userData.set(v ? 0 : at.th, at.left); },
    async who(k) { k = People.WHO[k] ? k : 'man'; if (at.who === k || !Real.on) return; at.who = k; try { const m = await People.load(k), old = him; if (at.who !== k) return; wear(m); if (scene3 && G.phase === 'address') place3(); if (Real.lite && old.userData.free && old !== m) old.userData.free(); } catch (e) { at.who = ''; console.warn('golfer', e); } }, reach: () => him.userData.reach ? [him.userData.reach(), .045] : [1.13, .13], idle(t) { if (him.userData.idle) him.userData.idle(t); } };
  wear(drawnMan); scene.add(ballM, shade, man);
  const manShade = new T.Mesh(new T.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: Scenery.soft(), transparent: true, depthWrite: false })); scene.add(manShade);
  /* everyone else still playing this hole: on this screen, or in the online match */
  const others = () => G.pin ? [] : me() ? G.ps.filter(p => p !== me() && !p.done && p.ball) : live() ? rivals() : [];
  /* the other players' balls, with their names, so you can see where everyone lies */
  /* a name on a coloured tag that stays the same size however far away it is */
  function nameTag(t, color) {
    const c = Object.assign(document.createElement('canvas'), { width: 256, height: 64 }), x = c.getContext('2d'); x.font = '800 34px Archivo, system-ui, sans-serif'; const w = Math.min(250, x.measureText(t).width + 36); x.fillStyle = color; x.beginPath(); x.roundRect ? x.roundRect(128 - w / 2, 6, w, 52, 16) : x.rect(128 - w / 2, 6, w, 52); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 128, 34, 230);
      const m = new T.CanvasTexture(c); m.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: m, sizeAttenuation: false, depthTest: false, fog: false, toneMapped: false })); s.scale.set(.14, .035, 1); s.renderOrder = 9; return s;
  }
  const mateM = []; function mates() {
    for (const o of mateM) { scene.remove(o); o.material.map && o.material.map.dispose(); o.material.dispose(); if (!o.isSprite) o.geometry.dispose(); } mateM.length = 0; if (!me()) { man.userData.player(0); ballM.material.color.set('#fff'); if (!live()) return; }
    for (const p of others()) {
      if (!p.strokes || pals && pals.busy(p.id)) continue; const y = scene3.height(p.ball.x, p.ball.z), b = new T.Mesh(new T.SphereGeometry(.05, 14, 10), new T.MeshLambertMaterial({ color: LOOK[p.i][0], emissive: LOOK[p.i][0], emissiveIntensity: .35 })); b.position.set(p.ball.x, y + .05, p.ball.z);
      const s = nameTag(p.name, LOOK[p.i][2]); s.position.set(p.ball.x, y + .7, p.ball.z); mateM.push(b, s); scene.add(b, s);
    }
  }
  const DOTS = 46, dots = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({ color: '#fffdf6', transparent: true, opacity: .85, fog: false, toneMapped: false }), DOTS); dots.frustumCulled = false; scene.add(dots);
  const ring = new T.Mesh(new T.RingGeometry(.82, 1, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#d8202c', side: T.DoubleSide, transparent: true, opacity: .9, depthTest: false, fog: false, toneMapped: false })); scene.add(ring);
  const trailN = 240, trailG = new T.BufferGeometry(); trailG.setAttribute('position', new T.BufferAttribute(new Float32Array(trailN * 3), 3)); const trail = new T.Line(trailG, new T.LineBasicMaterial({ color: '#fffdf6', transparent: true, opacity: .8, fog: false, toneMapped: false })); trail.frustumCulled = false; scene.add(trail); let trailC = 0;
  const ult = Ultimate.make({ scene, cam, R, fx, sun, small: small || Real.lite, audio: () => ac, height: () => scene3.height, shout: k => { if (set.speak) Coach.shout(k); } }); if (Real.tv) ult.level = set.ultTv = set.ultTv || 'off'; else if (set.ult) ult.level = set.ult; else set.ult = ult.level;
  const mo = Moments.make({ ult, audio: () => ac, height: () => scene3.height }), caddie = mo.part.caddie; caddie.wear(set.cat); caddie.quiet(set.sound === 'off'); caddie.note = t => toast(t);
  const m4 = new T.Matrix4(), look = new T.Vector3(), eye = new T.Vector3(), lookT = new T.Vector3(), eyeT = new T.Vector3();
  const fwd = a => ({ x: Math.sin(a), z: -Math.cos(a) }), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  const beside = () => innerWidth >= 900 || (innerWidth > innerHeight && innerHeight <= 560);
  let midY = 0, panelY = 0;      // on the screen: the middle of the picture, and where the panel starts
  function layout() {
    const w = innerWidth, h = innerHeight, side = beside(); R.setPixelRatio(ratio); R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 62 : 50;
    let ox = 0, oy = 0; if (G.mode !== 'home') { const p = $('#panel').getBoundingClientRect(); if (side) ox = (w - p.left) / 2; else oy = (h - p.top) / 2 + (G.phase === 'address' ? Math.max(0, h * .262 + 12 - p.top / 2) : 0); }      // a tall panel must not hide the ball
    midY = h / 2 - oy; panelY = side || G.mode === 'home' ? h : $('#panel').getBoundingClientRect().top; cam.setViewOffset(w, h, ox, oy, w, h); cam.updateProjectionMatrix(); if (pals) unpeek();
  }
  /* with the camera, its picture is big while you set up and swing, and steps aside while the ball flies */
  function dress() { const h = document.documentElement.classList; h.toggle('cam', Input.mode === 'camera' && G.mode !== 'home'); h.toggle('fly', G.phase !== 'address'); if (pals) unpeek(); }
  function sizeArc() {
    dress(); if (G.mode === 'home') return; const h = innerHeight, side = beside(), train = G.mode === 'train', low = h <= 560 && side, el = $('#panel'), box = getComputedStyle(el), big_ = document.documentElement.matches('.cam:not(.fly)'), aw = $('#arcwrap'), ab = getComputedStyle(aw), pw = aw.clientWidth - parseFloat(ab.paddingLeft) - parseFloat(ab.paddingRight), big = big_, tall = q => { const e = $(q), c = getComputedStyle(e); return c.display === 'none' ? 0 : e.offsetHeight + parseFloat(c.marginTop) + parseFloat(c.marginBottom); };
    const room = (low ? h - 16 : side ? h - (big ? 24 : 86) : h * (big ? .74 : train ? .66 : .62)) - parseFloat(box.paddingTop) - parseFloat(box.paddingBottom) - tall('#how') - parseFloat(ab.paddingTop) - parseFloat(ab.paddingBottom) - 10 - tall('#tools') - tall('#ff') - tall('#drills') - (big ? 0 : Math.max(44, tall('#state')));      // what is left for the picture
    if (big) { const c = $('#cam'), a = c.videoWidth ? c.videoWidth / c.videoHeight : 4 / 3, ah = Math.max(120, Math.min(room, pw / a)); ArcView.size(Math.round(Math.min(pw, ah * a)), Math.round(ah)); }
    else ArcView.size(Math.min(pw, 440), Math.round(low ? clamp(room, 104, 300) : side ? clamp(h - 86 - (train ? 420 : 250), 170, 360) : clamp(h * .27, 150, Math.max(150, Math.min(300, room)))));
    const m = $('#club'), D = Math.min(2, devicePixelRatio || 1); if (m.clientWidth) { m.width = m.clientWidth * D; m.height = m.clientHeight * D; } layout();
  }
  addEventListener('resize', () => { sizeArc(); layout(); if (scene3 && G.phase === 'address' && (G.mode === 'play' || G.mode === 'train') && G.club) behind(); });

  /* ---------- courses ---------- */
  /* the website stamps every file with its version. If a newer one is out, the home screen loads it, so nobody plays an old saved copy */
  const VER = (document.querySelector('meta[name=version]') || {}).content, VQ = VER ? '?v=' + VER : '';
  async function fresh() { if (!VER || G.mode !== 'home' || dlg.open || match) return; try { const v = (await (await fetch('version.txt', { cache: 'no-store' })).text()).trim(); if (/^[0-9a-f]{8}$/.test(v) && v !== VER && sessionStorage.getItem('went') !== v && G.mode === 'home' && !dlg.open && !match) { sessionStorage.setItem('went', v); location.replace(location.pathname + '?v=' + v); } } catch (e) { } }
  addEventListener('visibilitychange', () => document.hidden || fresh()); setInterval(fresh, 120000);
  const flat = Real.lite || Real.tv; if (flat) document.documentElement.classList.add('still');
  const pic = (id, v) => id === 'kampung' && !(window.AYUN_PIC && AYUN_PIC[id]) ? `img/c/kampung_${v}.webp${VQ}` : window.AYUN_PIC ? AYUN_PIC[id] : `img/c/${id}_${v}.webp${VQ}`;
  /* the loading picture: a hole of the course you are going to, and a ball charging up */
  const pct = w => $('#load').style.setProperty('--p', w + '%');
  async function veil(id, v, words) { const i = $('#loadpic'), t = new Image(); t.src = pic(id, v); await Promise.race([t.decode().then(() => { i.replaceWith(t); t.id = 'loadpic'; t.alt = ''; }, () => { }), new Promise(r => setTimeout(r, 900))]); $('#loadtxt').textContent = words; pct(35); $('#load').classList.remove('off'); await new Promise(r => setTimeout(r, 60)); }
  async function course(id) { if (id === 'kampung') { if (Real.on && Real.held !== 'eve') try { await Real.load(k => pct(35 + k * 35), 'eve'); } catch (e) { console.warn('evening sky', e); } return Kampung.INFO; } const oil = () => { raw[id].oil = id === 'carey'; return raw[id]; }; if (!raw[id] && window.AYUN_DATA) raw[id] = AYUN_DATA[id]; if (!raw[id]) { const r = await fetch(`data/${id}.json${VQ}`, window.AbortSignal && AbortSignal.timeout ? { signal: AbortSignal.timeout(60000) } : {}); if (!r.ok) throw new Error('course file ' + r.status); raw[id] = await r.json(); } return oil(); }
  /* the light of the evening, hole by hole, and the hole itself */
  function mountMini(n) {
    if (scene3) { scene.remove(scene3.group); scene3.dispose(); } Worlds.use(null); Real.over = Kampung.light(n); daylight(); Kampung.sky(sky.material, n); scene3 = Kampung.build(n, { who: at.who }); Ambience.alps = Ambience.coast = false; if (!me()) { ballM.material.emissive.set('#777'); ballM.material.color.set('#fff'); }
    mw().on = heardMini; scene3.boom = () => { noise(.5, 160, .5, .6); noise(.9, 2400, .07); };
  }
  function mount(id, hole) {
    if (id === 'kampung') mountMini(hole); else { if (scene3) { scene.remove(scene3.group); scene3.dispose(); } if (Real.over) { Real.over = null; daylight(); Kampung.free(); } { const w = Worlds.now; Worlds.use(raw[id].world); if (Worlds.now !== w) daylight(); } scene3 = Course3D.build(raw[id], hole, quality); Ambience.alps = !!Worlds.now; Ambience.coast = !!(Worlds.now && Worlds.now.sea); { const snow = Worlds.now && Worlds.now.snow && !me(); ballM.material.emissive.set(snow ? '#7a2c00' : '#777'); if (!me()) ballM.material.color.set(snow ? '#ff6a10' : '#fff'); } }      // an orange ball is easy to find in the snow
    scene3.id = id; scene3.n = hole; scene.add(scene3.group); sun.position.copy(sun.target.position).addScaledVector(Scenery.SUN, 40); if (!Real.tv) { const e = new T.Scene(); e.add(sky); const p = new T.PMREMGenerator(R), was = scene.environment; sky.position.set(0, 0, 0); const t = p.fromScene(e, .02, 1, 20000); scene.environment = t.texture; if (was) (was.owner || was).dispose(); t.texture.owner = t; p.dispose(); scene.add(sky); }
    if (mw()) { G.wind = { x: 0, z: 0, s: 0, a: 0 }; Ambience.wind = .6; mini0 = null; return; }
    const air = !match && G.mode === 'play' && G.air && G.air(hole), w = live() ? matchWind() : [Math.random(), Math.random()], B = match && match.state.free ? LEVEL.real.wind : LV().wind, s = air ? air.s : B[0] + w[0] * B[1], a = air ? air.a : w[1] * 6.28; G.wind = { x: Math.sin(a) * s, z: -Math.cos(a) * s, s, a }; Ambience.wind = s; mini0 = null; crownFlag(id, scene3);
  }
  /* the course king: the leader of the board you are playing for (9 or 18 holes, the other one if that is empty) has their nickname on the flag. Told once, on the first tee */
  let kingTold = null;
  async function crownFlag(id, s) {
    const play = G.mode === 'play' && G.route, h = (play ? G.route.length : route().length) === 9 ? 9 : 18; let r = null, k = '';
    try { for (const n of [h, 27 - h]) if (r = await Board.best(k = Board.key(id, n))) { k = [k, n]; break; } } catch (e) { return; } if (!r || s !== scene3) return; s.king(r.n);
    if (!play || G.hole !== 0 || G.duel || G.pin || match || kingTold === G.route) return; kingTold = G.route; const own = Board.names(k[0]).includes(Board.same(r.n));
    setTimeout(() => { if (s === scene3 && G.mode === 'play' && G.phase === 'address' && !dlg.open) toast(own ? 'You are the course king. Your name is on the flag.' : `${r.n} is the course king: ${r.s} for ${k[1]} holes`); }, 2700);
  }
  const info = id => id === 'kampung' ? Kampung.INFO : list.find(c => c.id === id);

  /* ---------- home ---------- */
  function home() {
    quitMatch(); ult.stop(); mo.stop(); Ambience.stop(); const was = G.mode; uncup(); if (mw()) backHome(); level(); G.ps = []; hand(); mates(); if (Plan.run) { Plan.stop(); G.drill = 'full'; } G.mode = 'home'; G.phase = 'wait'; G.fast = G.away = false; pinMarks(); Input.stop(); dress(); metronome(); clearTimeout(G.timer); $('#hud').hidden = true; $('#home').hidden = false; if (link && was === 'control') { link.leave && link.leave(); link = null; try { sessionStorage.removeItem('truearc.club'); } catch (e) { } } if (mine) { Object.assign(set, mine); mine = null; level(); hand(); }
    man.visible = manShade.visible = ballM.visible = shade.visible = dots.visible = ring.visible = trail.visible = false; layout(); drawPick(); setTimeout(invited, 0); setTimeout(remind, 1200); setTimeout(news, 1800);
  }
  /* from the kampung back to the chosen course and its own time of day */
  async function backHome() {
    $('#loadtxt').textContent = info(set.course).title; $('#load').classList.remove('off');
    try { if (Real.on && Real.held !== Real.pick.time) await Real.load(); await course(set.course); if (G.mode === 'home' && mw() && !flat) mount(set.course, showcase()); } catch (e) { console.warn('back home', e); toast('The course did not load. Check your connection.'); } finally { if (!entering) $('#load').classList.add('off'); }
  }
  /* a TV, a phone or a light laptop shows a picture of the course on the first screen, and only draws the real one once you play: nothing to work on, so the menu scrolls smoothly and the battery lasts */
  const photo = () => { if (flat) $('#home').style.setProperty('--shot', `url("${new URL(pic(set.course, 'b'), location.href)}")`); };
  async function ready() { if (!Real.on) { try { await Real.load(k => pct(35 + k * 35)); daylight(); } catch (e) { console.warn('photos', e); } hand(); } }
  function drawPick() {
    const best = store.get(bestKey(), {}), box = $('#courses');
    const tag = (k, t) => `<em><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${k === 'heart' ? 'M12 21C5 15.5 2.5 12 2.5 8.2A5.2 5.2 0 0 1 12 5.4a5.2 5.2 0 0 1 9.500 2.800C21.500 12 19 15.500 12 21z' : 'M12 2l3 6.700 7.300.800-5.400 4.900 1.500 7.200L12 18l-6.400 3.600 1.500-7.200L1.700 9.500 9 8.700z'}"/></svg>${esc(t)}</em>`;
    tags = c => { const l = [].concat(c.star || []), own = l.map(t => /^(.+)'s signature course$/.exec(t)), n = own.filter(Boolean).map(m => m[1]); return `${c.heart || l.length ? '<span class="tg">' : ''}${c.heart ? tag('heart', c.heart) : ''}${n.length ? tag('star', n.length > 1 ? `${n.slice(0, -1).join(', ')} & ${n[n.length - 1]}` : n[0]) : ''}${l.filter((t, i) => !own[i]).map(t => tag('star', t)).join('')}${c.heart || l.length ? '</span>' : ''}`; };
    const row = c => { const n = nines(c.id); return `<button data-n="${n.length > 1 ? 18 : 9}"${c.star ? ' data-star' : ''} role="radio" aria-checked="${c.id === set.course}" tabindex="${c.id === set.course ? 0 : -1}" data-id="${c.id}"><span class="ph"><img src="${pic(c.id, 'a_s')}" alt="" loading="lazy" width="320" height="180"></span><span class="tx"><b>${esc(c.title)}</b><small>${esc(c.place)}</small>${tags(c)}${n.length > 1 && !/9$/.test(n[0].name) ? `<small>${n.map(q => esc(q.name)).join(', ')} nines</small>` : ''}<span class="ft"><span>Par ${c.par}</span><span>${n.length * 9} holes</span>${n.length > 1 ? '' : `<span>${c.len.toLocaleString('en')} m</span>`}${best[roundKey(c.id)] ? `<b>Your best ${best[roundKey(c.id)]}</b>` : ''}</span><span class="tb">${[9, 18].map(h => `<span data-b="${Board.key(c.id, h)}"><i>Best, ${h} holes</i><q>\u2013</q></span>`).join('')}</span></span></button>`; };
    box.innerHTML = [['Signature courses', list.filter(c => c.star)], ['Made by champions', list.filter(c => c.id === Mark.COURSE)], ['More courses', list.filter(c => !c.star && !c.world)], ['Around the world', list.filter(c => c.world && c.id !== Mark.COURSE)]].map(([t, l]) => l.length ? `<h3${l[0].id === Mark.COURSE ? ` class="mkc">${t}<a role="button" tabindex="0" data-mark>Champion's prize</a>` : `>${t}`}</h3>${l.map(row).join('')}` : '').join(''); sift(); now(); topScores();
  }
  /* the buttons over the course list: 9 holes, 18 different holes, or the friends' signature courses */
  let only = ''; let tags; function sift() {
    document.querySelectorAll('.flt button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === only)); let h = null, any = false; for (const e of $('#courses').children) { if (e.tagName === 'H3') { if (h) h.hidden = !any; h = e; any = false; } else { e.hidden = !!only && (only === 'star' ? !e.hasAttribute('data-star') : e.dataset.n !== only); any = any || !e.hidden; } } if (h) h.hidden = !any;
  }
  $('.flt').onclick = e => { const b = e.target.closest('button'); if (!b) return; only = b.dataset.f; sift(); $('#courses').scrollLeft = $('#courses').scrollTop = 0; };
  /* Use a big screen and Full screen sit in the bar on wide screens, and in a row of their own on a phone, where the bar holds five */
  { const q = matchMedia('(min-width:900px),(orientation:landscape) and (max-height:560px)'), put = () => { const a = $('#bPair'), b = $('#home .bFull'); if (q.matches) { $('#bLive').after(a); $('.more').append(b); } else $('.xt').append(a, b); }; put(); q.addEventListener ? q.addEventListener('change', put) : q.addListener(put); }
  /* the best score on each course's two leaderboards, read as the course comes into view */
  let looking = null; const CROWN = Champ.CROWN.replace('crown', 'crn');
  function topScores() {
    const fill = b => b.querySelectorAll('[data-b]').forEach(e => Board.best(e.dataset.b).then(r => { e.classList.toggle('has', !!r); e.lastChild.innerHTML = r ? `${CROWN}<span>${esc(r.n)}</span> ${r.s}` : 'No score yet'; }, () => { e.lastChild.textContent = '\u2013'; })), all = $('#courses').querySelectorAll('button');
    if (looking) looking.disconnect(); if (!window.IntersectionObserver) return all.forEach(fill);
    looking = new IntersectionObserver(l => l.forEach(x => { if (x.isIntersecting && G.mode === 'home') { looking.unobserve(x.target); fill(x.target); } }), { rootMargin: '150px 0px' }); all.forEach(b => looking.observe(b));
  }
  /* the chosen course, next to the Play button: the nine you will play, its par and length, and your best there */
  function now() {
    const c = info(set.course); if (!c) return; photo(); const l = nines(), k = nine(), q = long() ? [l[k], l[(k + 1) % l.length]] : [l[k]], add = f => q.reduce((a, n) => a + (n[f] || c[f]), 0), best = store.get(bestKey(), {})[roundKey()], cell = (t, v) => `<span>${t} <b>${v}</b></span>`;
    $('#nowc').innerHTML = `<img src="${pic(c.id, 'a')}" alt=""><div class="nh"><h2>${esc(c.title)}</h2><p>${esc(c.place)}${l.length > 1 ? `. <b>${esc(q.map(n => n.name).join(' and '))}</b>` : ''}</p>${tags ? tags(c) : ''}</div><div class="cells">${cell('Holes', route().length)}${cell('Par', add('par'))}${cell('Metres', add('len').toLocaleString('en'))}${cell('Best', best || 'None')}${Handicap.cell()}</div>`; $('#bPlay small').textContent = `1 to ${NUM.length} players`;
    $('#bYou').innerHTML = `${Face.wrap(Face.svg(Wardrobe.kit(set.fit, 0, set.who), set.who, 0, LOOK[0][2]), 'var(--mintc)')}<span><b>${esc(Board.tidy(set.nick || '') || 'You')}</b><small>${Handicap.text ? `Handicap ${Handicap.text}` : 'No handicap'}</small></span>`; weekCard();
  }
  $('#dlg').addEventListener('close', () => { if (G.mode !== 'home') return; if (match && !going && !dlg.open) return leaveMatch(); if ((cup || G.duel || G.pin || G.mini) && !going && !dlg.open) uncup(); now(); setTimeout(invited, 0); });      // backed out of the tournament: the player's own choices return
  /* the weekly tournament (js/week.js): its card on the first screen. Everyone plays the same 18, from the first nine on, at 20% forgiveness */
  function weekCard() { const c = info(Week.course()), b = $('#wk'); if (!c) return; b.innerHTML = `<img src="${pic(c.id, 'a')}" alt=""><span><b>${CUP}Weekly tournament</b><small>${esc(c.title)}</small></span><i>${Week.left()}</i><em>Enter<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></em>`; b.hidden = false; }
  $('#wk').onclick = () => { audio(); leaders({ wk: Week.n() }); };
  async function choice(id) {
    if (!id || id === set.course) return; set.course = id; save(); $('#courses').querySelectorAll('button').forEach(b => { const on = b.dataset.id === id; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; }); now();
    try { await course(id); if (G.mode === 'home' && set.course === id && !flat) mount(id, showcase()); } catch (e) { toast('That course did not load. Check your connection.'); }
  }
  $('#courses').onclick = e => { const b = e.target.closest('button'); if (b) choice(b.dataset.id); };
  $('#courses').onkeydown = e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const l = [...$('#courses').querySelectorAll('button')], b = l[(l.findIndex(x => x.dataset.id === set.course) + d + l.length) % l.length]; b.focus(); choice(b.dataset.id); };
  /* courses with several nines: which one, and whether to go on to the next one for 18 */
  const nines = (id = set.course) => info(id).nines || [{ name: '', from: 0, n: 9 }], nine = (id = set.course) => Math.min(nines(id).length - 1, (set.nine || {})[id] || 0), long = () => !!set.long;
  const route = () => { const l = nines(), k = nine(); return (long() ? [l[k], l[(k + 1) % l.length]] : [l[k]]).flatMap(q => Array.from({ length: q.n }, (_, i) => q.from + i)); };
  const l1 = () => long() && nines().length < 2;      // one nine, played twice for 18
  const holeName = () => { if (mw()) return `${scene3.n + 1}. ${mw().H.name}`; const q = nines().find(q => scene3.n >= q.from && scene3.n < q.from + q.n) || {}, no = l1() && G.hole > 8 ? G.hole + 1 : scene3.hole.no || scene3.n + 1; return `${/9$/.test(q.name || '9') ? '' : q.name + ' '}${q.name && !/9$/.test(q.name) ? 'h' : 'H'}ole ${no}`; };
  const roundKey = (id = set.course) => { const c = info(id); return c.nines || long(id) ? `${id}.r${long(id) ? '18.' : ''}${nine(id)}` : id; };
  const nineName = () => { const l = nines(), k = nine(); if (l1()) return ', 18 holes'; return l[k].name ? `, ${l[k].name}${long() ? ` and ${l[(k + 1) % l.length].name}` : ''}` : ''; };
  const showcase = () => { const h = info(set.course).holes; let k = 0; h.forEach((q, i) => { if (q[0] === 5) k = i; }); return k; };

  /* ---------- dialogs ---------- */
  const dlg = $('#dlg'); function sheet(html, on = {}, stay) { dlg.innerHTML = html; dlg.classList.toggle('d-end', html.includes('class="fin')); dlg.classList.toggle('d-set', html.includes('su-cols')); dlg.classList.toggle('d-room', html.includes('lv-w"')); if (/d-(end|room|set)/.test(dlg.className)) dlg.style.setProperty('--pic', `url("${new URL(pic(set.course, 'a'), location.href)}")`); dlg.onclick = e => { const b = e.target.closest('[data-a]'); if (b && on[b.dataset.a]) on[b.dataset.a](b); }; dlg.oncancel = e => { if (stay) e.preventDefault(); }; if (!dlg.open) dlg.showModal(); }
  const ico = { stick: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="M10.500 6l1.500-1.500L13.500 6M10.500 18l1.500 1.500 1.500-1.500"/></svg>', pad: '<svg viewBox="0 0 24 24"><path d="M7 7h10c2 0 3 1.500 3.500 4l1 5c.4 2.300-2 3-3.300 1.200L16 15H8l-2.200 2.200C4.500 19 2.100 18.300 2.500 16l1-5C4 8.500 5 7 7 7z"/><path d="M7.500 9.500v3M6 11h3M15.500 10v0M17.500 12v0"/></svg>', motion: '<svg viewBox="0 0 24 24"><rect x="8" y="3" width="8" height="15" rx="2" transform="rotate(18 12 11)"/><path d="M3 9c-1 3-1 6 1 9M21 6c1 3 1 6-1 9"/></svg>', camera: '<svg viewBox="0 0 24 24"><circle cx="12" cy="4.5" r="2.2"/><path d="M12 7v7M12 9l-5 4M12 9l5 4M12 14l-4 7M12 14l4 7"/></svg>', touch: '<svg viewBox="0 0 24 24"><path d="M9 12V5.5a1.6 1.6 0 013.2 0V11l5 1.2a2 2 0 011.5 2.3L18 19a3 3 0 01-3 2.4h-2.4a3 3 0 01-2.3-1.1L6 15"/><path d="M5 7a6 6 0 0111 0"/></svg>' };
  const LM = 'If a launch monitor or radar measured the same swing, type its reading here and every speed after it will be matched.';
  const LVTXT = { easy: 'Beginner forgives 80% of a mistake: a slice bends only a fifth as much, and putts are lined up for you.', real: 'Intermediate forgives 60% of a mistake. You line up your own putts.', tour: 'Expert forgives 40% of a mistake and wants a tighter arc, with more wind and no help on the greens.', acu: 'Pro Golfer forgives only 25% of a mistake, and swears at you every time you make a mistake.' };
  const GOLF = 'Your ball goes as far as your swing speed sends it. The full swing you made in practice is 100%, so a slower swing falls short. Quiet on the way down, one hard knock at the ball, and a whoosh that follows your speed. For phone and PlayStation controller swings.';
  const strictness = () => Object.entries(LEVEL).map(([k, v]) => [k, `${v.name} <small>${v.off}%</small>`]);
  /* open the dressing room for player i, then go back to the screen it came from. room3: the course's light has to be there first */
  async function room3() {
    if (flat && !scene3) { $('#loadtxt').textContent = 'Opening the dressing room'; $('#load').classList.remove('off'); try { await ready(); await course(set.course); mount(set.course, showcase()); } catch (e) { toast('The dressing room did not load. Check your connection.'); return false; } finally { $('#load').classList.add('off'); } } return true;
  }
  async function dressUp(i, p, back, side) {
    if (!await room3()) return;
    fitting = Wardrobe.open({ R, man, env: scene.environment, back: window.AYUN_PIC ? AYUN_PIC.stage || pic('saujana', 'b') : 'img/stage.webp' + VQ, dlg, sheet, i, who: p.who, fit: p.fit, name: p.name, WHO: People.WHO, side, pal: { id: set.cat, fits: CatWear.mine, gold: set.gold ? Champ.rank() : 0 }, done(who, fit, pal) { fitting = null; CatWear.own(pal.fits); set.catfit = CatWear.mine; newCat(pal.id); p.who = who; p.fit = fit; if (!i) { set.who = who; set.fit = fit; } if (set.players && set.players[i]) Object.assign(set.players[i], { who, fit }); save(); hand(); man.userData.player(at.i); back(); }, quit() { fitting = null; hand(); man.userData.player(at.i); back(); } });
  }
  /* the same screen on the caddie's side. Each animal keeps its own look; the one you dress last comes along */
  const dressCat = back => { const p = me(); return p ? dressUp(p.i, p, back, 'caddie') : dressUp(0, { who: set.who, fit: set.fit }, back, 'caddie'); };
  const dollOf = (p, i) => Wardrobe.doll(Wardrobe.kit(p.fit, i, p.who), p.who);
  const NOSHAKE = 'This browser does not let games vibrate a controller. Safari on iPhone and iPad never does. You can still play with it.';
  addEventListener('gamepadconnected', () => { if (!Input.mode && !Real.tv && matchMedia('(pointer:coarse)').matches) toast('Controller connected. Choose Controller thumbstick to play with it'); });
  /* an iPad or other tablet: a fine screen to watch, too big and heavy to swing. So a phone is the club there, or the camera */
  const tablet = !Real.tv && matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) >= 700;
  function choose(then) {
    if (link && then) { V.mode = 'motion'; return taught('motion') ? then() : lesson('motion', true, then); }       // the paired phone is already the club
    const seg = (k, o) => `<div>${o.map(([v, t]) => `<button data-a="set" data-k="${k}" data-v="${v}" class="${String((k === 'hand' || k === 'who') && me() ? me()[k] : set[k]) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
    const look = (k, o) => `<div>${o.map(([v, t]) => `<button data-a="look" data-k="${k}" data-v="${v}" class="${Real.pick[k] === v ? 'on' : ''}">${t}</button>`).join('')}</div>`, was = { ...Real.pick };
    const phone = !Real.tv && matchMedia('(pointer:coarse)').matches;
    const opts = [['motion', 'Phone motion', 'Grip the phone like a club and swing it.'], ['camera', 'Camera, whole body', 'Stand 2 to 3 m back, facing the camera. Video stays on this device.'], ['touch', 'Finger or mouse', 'Drag the club round the ring. Good for learning.']]; opts.push(['pad', 'PlayStation controller', phone ? 'Swinging the controller itself needs Chrome or Edge on a computer. Here, use the thumbstick.' : 'PS5 or PS4. Grip it like a club and swing it. Chrome or Edge, by USB or Bluetooth.']); opts.splice(3, 0, ['stick', 'Controller thumbstick', `Xbox, PS5 or PS4${phone ? ', paired in Bluetooth settings' : ''}. Pull a stick back, then push it through.`]); if (phone && Input.motor !== null) opts.unshift(...opts.splice(3, 1)); if (!phone) opts.unshift(...opts.splice(navigator.hid && !window.claude ? 4 : 1, 1)); if (window.AYUN_DATA) opts.splice(opts.findIndex(o => o[0] === 'camera'), 1);
    if (Pair.can && !room && (!phone || tablet)) opts.splice(1, 0, ['link', tablet ? 'Swing your phone, watch here' : 'Your phone, with this as the screen', link ? 'Connected. Press to show its code again.' : 'Scan a code with your phone and swing it. Any internet connection works.']); if (tablet) { const o = ['stick', 'link', 'camera', 'touch', 'pad'].map(k => opts.find(x => x[0] === k)).filter(Boolean); if (Input.motor === null) o.splice(3, 0, o.shift()); const c = o.find(x => x[0] === 'camera'); if (c) c[2] = 'Stand this screen up, step 2 to 3 m back and swing. Video stays on this device.'; opts.splice(0, 9, ...o); } if (Real.tv) opts.splice(0, 9, ...['link', 'stick', 'touch'].map(k => opts.find(o => o[0] === k)).filter(Boolean));      // a TV has no motion sensor or camera
    const now = m => m === 'link' || link ? !!link && m === 'link' : Input.mode ? Input.mode === m : set.input === m, group = (t, d, h) => h.trim() ? `<details class="su-g"><summary><span><b>${t}</b><small>${d}</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary><div class="su-i">${h}</div></details>` : '';
    const bare = G.mode === 'home' && !then;
    sheet(`${bare ? '' : `<h2>How will you swing?</h2><div id="opts">${opts.map(([m, t, d]) => `<button class="opt${now(m) ? ' now' : ''}" data-a="${m}">${ico[m] || ico.motion}<span><b>${t}${now(m) ? ` <em>${Input.mode || link ? 'In use' : 'Last used'}</em>` : ''}</b>${d}</span></button>`).join('')}<button class="btn howto" data-a="lesson">How to play, in 30 seconds</button><button class="btn howto" data-a="hold">Your hold for each shot</button></div>`}<div class="su-s${bare ? ' su-o' : ''}">${bare ? '<h2 tabindex="-1" autofocus>Settings</h2>' : '<h3>Settings</h3>'}${group('Swing', 'Hand, forgiveness, club face', `<div class="set">Hold and club face guide <div><button data-a="grip">Show me</button></div></div><div class="set">I play ${seg('hand', [['right', 'Right'], ['left', 'Left']])}</div>${match ? `<div class="set">Swing forgiveness <b>${100 - Math.round(LV().show * 100)}%, fixed for this match</b></div>` : cup ? '<div class="set">Swing forgiveness <b>20%, fixed for the tournament</b></div>' : G.duel ? `<div class="set">Swing forgiveness <b>${LV().off}%, fixed for this challenge</b></div>` : `<div class="set col">Swing forgiveness ${seg('level', strictness())}</div><p id="lvl">${LVTXT[set.level]}</p>`}<div id="rg"${set.level === 'acu' && !cup ? '' : ' hidden'}><div class="set">Real Golf mode ${seg('golf', [[true, 'On'], [false, 'Off']])}</div><p>${GOLF}</p></div><div class="set">Set the club face myself ${seg('setface', [[true, 'On'], [false, 'Off']])}</div><p>Off: however you hold it at the beep is square. On: hold it open or shut before the beep to shape the shot.</p>`)}
      ${match && fx ? group('Online match', 'See the other player', `<div class="set col">Show the other player ${seg('watch', [['swing', 'When they swing'], ['all', 'All the time']])}</div><p>You can also press a player's name during the match to keep them in view. Press it again to stop.</p>`) : ''}
      ${group('Sound', 'Course, music, coach voice', `<div class="set">Course sound ${seg('sound', Object.entries(Ambience.LEVELS))}</div><div class="set">Music ${seg('music', Object.entries(Music.LEVELS))}</div><div class="set">Coach voice ${seg('speak', [[true, 'On'], [false, 'Off']])}</div><div class="set">Swing whoosh ${seg('swish', [[true, 'On'], [false, 'Off']])}</div><div class="set">Sound when off the arc ${seg('buzz', [[true, 'On'], [false, 'Off']])}</div>`)}
      ${group('Look', 'Golfer, caddie, time of day, effects', `<div class="set">Golfer ${seg('who', Object.entries(People.WHO))}</div><div class="set">Golfer and caddie looks <div><button data-a="fit">Customise</button></div></div>${cats()}<div class="set">Time of day ${look('time', Object.entries(Real.TIMES).map(([k, v]) => [k, v.name]))}</div>${window.AYUN_REAL || Real.touch ? '' : `<div class="set">Graphics ${look('level', [['auto', 'Auto'], ...Object.entries(Real.LEVELS).map(([k, v]) => [k, v.name])])}</div>`}<p>${window.AYUN_REAL || Real.touch ? 'Time of day changes' : `Auto picks ${Real.LEVELS[Real.auto].name} for this device. 4K needs a strong computer. Time of day and graphics change`} when the game restarts.</p><button class="btn wide" data-a="again" id="again" hidden>Restart the game now</button><div class="set">Special effects ${seg(Real.tv ? 'ultTv' : 'ult', [['full', 'Full'], ['calm', 'Calm'], ['off', 'Off']])}</div>${Champ.rank() ? `<div class="set">${Champ.TRAIL[Champ.rank()]} ${seg('star', [[true, 'On'], [false, 'Off']])}</div>` : ''}${canFull && G.mode !== 'home' ? `<div class="set">Full screen <div><button data-a="full">${isFull() ? 'Leave' : 'Turn on'}</button></div></div>` : ''}`)}
      ${group('Feel', 'Vibration and hit', `${phone && !navigator.vibrate && !Input.motor ? '' : `<div class="set">Vibration ${seg('rumble', [['off', 'Off'], ['normal', 'Normal'], ['max', 'Max']])}</div><div class="set">Hit feel ${seg('knock', [['sharp', 'Sharp'], ['classic', 'Long buzz']])}</div>`}<div class="set">Controller vibration <div><button data-a="shake">Test</button></div></div><p id="shk" role="status">${Input.motor === false ? NOSHAKE : 'Connect a controller, press a button on it, then press Test.'}</p>`)}
      ${group('Fix my swing', 'Power, speed and practice', `${Swing.gyro(Input.mode) ? `<div class="set">Swing feels off <div><button data-a="prac">Practise again</button></div></div><div class="set">Arc looks wrong <div><button data-a="tape">Save my last swing</button></div></div><p>Saves a small file of sensor numbers on this device. Nobody gets it unless you send it.</p><div class="set">Swing recorder ${seg('rec', [[true, 'On'], [false, 'Off']])}</div><div class="set">My recordings <div><button data-a="recsave" disabled>Save file</button><button data-a="recdel" disabled>Delete</button></div></div><p id="recn"></p>` : ''}${G.lastPower && G.lastSrc !== 'remote' ? `<div class="set">My last swing was full power <div><button data-a="cal">Set as 100%</button></div></div>` : ''}${G.lastSpeed ? `<div class="set"><label for="lm">Real speed of my last swing</label><div><input id="lm" type="number" inputmode="numeric" min="20" max="160" placeholder="${Math.round(G.lastSpeed.raw * (set.speedK[G.lastSpeed.src] || 1))}"><button data-a="lm">Match, mph</button></div></div><p id="lmn">${LM}</p>` : ''}`)}</div><div class="su-f"><p id="dmsg" class="warn" role="status">${bare ? '' : 'Hold on tightly and check the space around you. Swing at half speed first.'}</p><button class="btn" data-a="close">${Input.mode || bare ? 'Done' : 'Back'}</button></div>`, {
      fit() { const p = me(); p ? dressUp(p.i, p, () => choose(then)) : dressUp(0, { who: set.who, fit: set.fit }, () => choose(then)); },
      cw: () => dressCat(() => choose(then)), cat(b) { newCat(b.dataset.v); b.closest('.cats').outerHTML = cats(); const n = dlg.querySelector('.cats .on'); if (n) n.focus({ preventScroll: true }); }, gold(b) { set.gold = b.dataset.v === '1'; save(); prize(); if (match) lookOut(); b.closest('.cats').outerHTML = cats(); const n = dlg.querySelector('.cats-au'); if (n) n.focus({ preventScroll: true }); },
      tape: () => sendSwing(), async recsave() { const l = await Feel.Rec.all(); giveFile({ game: 'TrueArc', kind: 'swings', v: 2, swings: l }, 'truearc-swings', `Saved ${l.length} swings to your downloads. Only sensor numbers and shot results are in the file.`); },
      async recdel(b) { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Really delete?'; return; } await Feel.Rec.clear(); delete b.dataset.sure; b.textContent = 'Delete'; recRow(); }, again: () => location.reload(), async full(b) { await full(); if (b.isConnected) b.textContent = isFull() ? 'Leave' : 'Turn on'; },
      look(b) { Real.set(b.dataset.k, b.dataset.v); if (b.dataset.k === 'level') Real.set('slow', false); b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); $('#again').hidden = ['level', 'time'].every(k => Real.pick[k] === was[k]); },
      lm() { const v = +$('#lm').value, L = G.lastSpeed, n = $('#lmn'); if (!(v >= 20 && v <= 160)) { n.textContent = 'Type a speed from 20 to 160 mph.'; return; } const k = v / L.raw; if (k < .5 || k > 2) { n.textContent = 'That is too far from what the sensor read. Check it is the same swing.'; return; } set.speedK[L.src] = k; save(); n.textContent = `Matched. That swing now reads ${v} mph.`; },
      set(b) { const v = b.dataset.v; if ((b.dataset.k === 'hand' || b.dataset.k === 'who') && me()) { const p = me(), k = b.dataset.k; p[k] = v; if (set.players && set.players[p.i]) set.players[p.i][k] = v; if (!p.i) set[k] = v; } else set[b.dataset.k] = v === 'true' ? true : v === 'false' ? false : isNaN(v) ? v : +v; save(); b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); const L = $('#lvl'); if (L) L.textContent = LVTXT[set.level]; const R = $('#rg'); if (R) R.hidden = set.level !== 'acu'; if (b.dataset.k === 'level') { level(); if (set.level === 'acu') say(Coach.line('hello')); } if (/^ult/.test(b.dataset.k)) ult.level = v; if (b.dataset.k === 'music') { Music.setting = v; audio(); musicBtn(); } if (b.dataset.k === 'sound') { caddie.quiet(v === 'off'); Ambience.level = v; Ambience.hit('green', .7); } if (b.dataset.k === 'rumble') { Input.power = POWER[v]; Input.steps(Feel.knock(slowPad())); } if (b.dataset.k === 'knock') { if (v === 'classic') Input.hits([550]); else Input.steps(Feel.knock(slowPad())); } if (b.dataset.k === 'speak' && set.speak) say(Coach.line('hello')); hand(); if (G.mode !== 'home' && G.phase === 'address') stance(true); },
      cal(b) { cal().gain[G.lastSrc] = clamp(1 / G.lastPower, .5, 4); save(); b.textContent = 'Saved'; b.disabled = true; },
      lesson() { audio(); lesson(Input.mode || G.tried || set.input || (phone ? 'motion' : 'pad'), false, () => { if (G.mode !== 'home' && G.phase === 'address') stance(); choose(then); }); },
      async shake() { const n = $('#shk'), ok = await Input.shake(); if (n) n.textContent = ok ? 'Sent. You should have felt one long shake.' : ok === null ? 'No controller found. Pair it in Bluetooth settings, press a button on it, then press Test again.' : NOSHAKE; },
      hold() { audio(); holds(Input.mode ? Input.mode === 'pad' : G.tried ? G.tried === 'pad' : !phone && !link, G.mode === 'play' && G.club ? G.club.putt ? 'putt' : G.need < .5 ? 'chip' : 'full' : 'full', () => { if (G.mode !== 'home' && G.phase === 'address') stance(); choose(then); }); },
      grip() { audio(); guide(() => { if (G.mode !== 'home' && G.phase === 'address') stance(); choose(then); }); },
      link() { audio(); bigScreen(then); }, prac() { dlg.close(); const all = shorts() ? ['chip', 'putt'] : [], more = () => all.length ? practise(more, all.shift()) : stance(); practise(more); }, close() { dlg.close(); firstShort(); }, motion: () => pick('motion'), camera: () => pick('camera'), touch: () => pick('touch'), pad: () => pick('pad'), stick: () => pick('stick')
    }); recRow(); dlg.querySelectorAll('.su-g').forEach(d => { d.ontoggle = () => d.open && d.scrollIntoView({ block: 'nearest' }); });
    async function pick(m) { audio(); if (m === 'motion' || m === 'pad') G.tried = m; const msg = $('#dmsg'); msg.textContent = m === 'motion' ? 'Asking for the motion sensor' : m === 'camera' ? 'Asking for the camera' : m === 'pad' ? 'Pick the controller in the browser window that opens' : ''; try { await Input.start(m, t => msg.textContent = t); if (!dlg.open) return Input.stop(); if (m === 'stick' && Input.motor === false) toast('Controller connected. This browser cannot make it vibrate'); if (link && G.mode !== 'control') { link.leave(); link = null; } V.mode = m === 'pad' ? 'motion' : m; V.last = null; set.input = m; save(); dlg.close(); const go = () => then ? then() : stance(), start = () => Swing.gyro(m) && !tuned(m) ? practise(go) : go(), learn = held => taught(m) ? start() : lesson(m, held, start); Swing.gyro(m) && !set.held || m === 'camera' && !set.heldCam ? guide(() => learn(true)) : learn(false); } catch (e) { msg.textContent = e.friendly ? e.message : 'That did not start. Try another way to swing.'; if (!e.friendly) console.error(e); } }
  }
  /* the 30-second guide, once for each way of playing. Players from before it existed are not new, so it waits for them in the settings */
  if (!set.taught) { set.taught = {}; if (set.input) set.taught[set.input] = 1; if (set.held) set.taught.motion = set.taught.pad = 1; if (set.heldCam) set.taught.camera = 1; }
  const taught = m => !!set.taught[m];
  function lesson(way, held, then) {
    if (Input.mode) Input.arm(false); G.guiding = true; Guide.open({ sheet, way, held, left: V.left, more: Swing.gyro(way) && !link && Input.mode === way && !tuned(way) ? 'Try a practice swing' : 'Start playing', done() { G.guiding = false; set.taught[way] = 1; save(); dlg.close(); then(); } });
  }
  /* where to point it and which way to twist it, on a picture that turns with your hands. Without a sensor running it plays as a demonstration */
  function guide(then, kind) {
    if (Input.mode === 'camera' || kind === 'cam') return camGuide(then);
    const live = Input.mode === 'motion' || Input.mode === 'pad', pad = live ? Input.mode === 'pad' : kind != null ? kind : G.tried ? G.tried === 'pad' : !matchMedia('(pointer:coarse)').matches; if (live) Input.arm(false); G.guiding = true;
    Grip.guide({ sheet, pad, left: V.left, show: LV().show, easy: !set.setface, live: live ? () => Input.face : null, swap: k => guide(then, k), cam: window.AYUN_DATA ? null : () => camGuide(then), tick(n) { if (n === 6) snd.ready(); else tone(620 + n * 70, .11, .16); Input.buzz(110, 255); }, square() { Input.buzz(45, 160); }, done() { G.guiding = false; if (live) { set.held = 1; save(); } dlg.close(); then(); } });
  }
  /* the camera: how to hold a stick or remote, then the live picture with three things to get right before you start */
  function camGuide(then) {
    const live = Input.mode === 'camera', it = 'a stick, umbrella or TV remote'; G.guiding = true; let on = true, ok = 0, was = 0; if (live) Input.arm(false);
    const end = () => { on = false; G.guiding = false; if (live) { set.heldCam = 1; save(); } dlg.close(); then(); };
    const pic = `<img class="holdp" src="img/hold_cam.webp${VQ}" width="960" height="420" alt="A golfer facing the camera, holding the club down at the ball, then at the top of the swing, then after the ball"${V.left ? ' style="transform:scaleX(-1)"' : ''}>`, how = `<ol><li>Stand 2 to 3 m back, facing the camera, with your whole body in the picture.</li><li>Hold ${it} in both hands, <b>pointing down at the ball like a club</b>.</li><li>Keep still until it beeps. Turn back, then swing through.</li></ol>`;
    sheet(live ? `<h2>Hold it like a club</h2><div class="cg"><canvas id="cG"></canvas><div>${innerHeight > 700 ? pic : ''}<div class="ck" role="status"><span id="k0"><i></i>Whole body in the picture</span><span id="k1"><i></i>Both hands together, down low</span><span id="k2"><i></i><b style="font-weight:inherit">Club at the ball <small>With a stick or bare hands</small></b></span></div><button class="btn hot wide" data-a="next" style="margin-bottom:10px">Start</button><p>Point it down at the ball like a club. The club follows your hands as you swing. The picture stays on this device.</p></div></div>` : `<h2>Swing with a stick or remote</h2><div class="set gk"><div><button data-a="p0">Phone</button><button data-a="p1">PS5 or PS4</button><button class="on" aria-pressed="true">Camera</button></div></div>${pic}${how}<p>The camera follows your hands and draws the club from them, so bare hands work too. Hold on tightly and check the space around you.</p><button class="btn hot wide" data-a="next">Got it</button>`, { next: end, p0: () => { on = false; guide(then, false); }, p1: () => { on = false; guide(then, true); } }, true);
    if (!live) return; const c = $('#cG'), g = c.getContext('2d'), v = $('#cam'), a = v.videoWidth / v.videoHeight || 4 / 3, wide = beside(), H = Math.round(wide ? Math.min(innerHeight - 110, 560) : innerHeight * .4), W = Math.min(Math.round(H * a), wide ? Math.round(Math.min(innerWidth, 1000) - 340) : dlg.clientWidth - 40), h = Math.round(W / a), D = Math.min(2, devicePixelRatio || 1); c.width = W * D; c.height = h * D; c.style.width = W + 'px';
    const step = () => {
      if (!on || !dlg.open) return; requestAnimationFrame(step); const cam3 = ArcView.v.cam; if (!cam3) return; g.setTransform(D, 0, 0, D, 0, 0); ArcView.mirror(g, W, h, { plain: true }); const p = cam3.pose, see = i => p && (p[i].visibility ?? 1) > .5 && p[i].y < 1 && p[i].y > 0;
      const s = [see(0) && see(27) && see(28), (q => !!q && q.low && q.together)(p && Swing.hands(p, {}, true)), ClubCam.S.on]; s.forEach((q, i) => $('#k' + i).classList.toggle('on', q));
      const now = performance.now(); if (!s[0] || !s[1]) ok = 0; else ok = ok || now; if (ok && now - ok > 700 && !was) { was = 1; snd.ready(); }
    }; step();
  }
  /* two practice swings teach the game how big and fast your full swing is */
  /* Calibration happens in the practice pop-up, never in the settings: the first time each player picks a motion control on a visit, and for anyone whose saved swing is from before strikes were learned */
  const warm = new Set(), who_ = m => `${me() ? me().i : 0} ${m}`, skipped = new Set(), tuned = m => skipped.has(who_(m)) || warm.has(who_(m)) && cal().gain[m] && Object.keys(cal().habit || {}).some(k => k.startsWith(m));
  /* Expert, Pro Golfer and the tournament forgive little, so there the chip and the putt are learned too, each in its own stance: the first time one comes up, or with
     "Practise again". Beginner and Intermediate go by the full swing alone */
  const NEAR = 15, FAR = 3, AT15 = .37, AT3 = 56.2;      // a 15 m chip takes .37 of a full swing on level ground, a level 3 m putt 56 degrees a second
  const shorts = () => pro() && Swing.gyro(Input.mode), learned = kind => { const q = cal().short, m = q && q[Input.mode]; return m && m[kind]; }, passed = new Set();
  const chipK = () => { const c = shorts() && learned('chip'); if (!c) return 1; return clamp((golf(Input.mode) ? AT15 : AT15 ** (1 / .85)) / (c.q * (cal().gain[Input.mode] || 1)), .6, 1.7); }, puttK = () => { const c = shorts() && learned('putt'); return c ? clamp(AT3 / c.q, .6, 1.7) : 1; };
  /* what the player's own chip and putt say about this one: how hard, and where square is. Longer chips lean less on it, and from 60% power on it is a full swing. need: share of a full swing */
  function own(r, need) {
    if (!shorts()) return; if (r.putt) { const c = learned('putt'); if (c && r.stroke) { r.stroke *= puttK(); r.face -= c.face; } return; }
    const c = learned('chip'), k = clamp((.6 - need) / .2, 0, 1); if (c && k) r.power *= 1 + (chipK() - 1) * k;
  }
  /* the first chip and the first putt: practice on the strict levels, a look at the hold on the others */
  function firstShort() {
    if (G.mode !== 'play' || G.phase !== 'address' || dlg.open || G.practice || G.guiding || Replay.on || !Swing.gyro(Input.mode) || !G.club) return; const kind = G.club.putt ? 'putt' : G.need < .5 ? 'chip' : ''; if (!kind) return;
    set.stood = set.stood || {}; if (shorts()) { if (!learned(kind) && !passed.has(who_(Input.mode) + kind)) practise(() => stance(), kind); return; }
    if (set.stood[kind] || match) return; set.stood[kind] = 1; save(); holds(Input.mode === 'pad', kind, () => stance(), true);
  }
  function holds(pad, kind, done, only) {
    if (Input.mode) Input.arm(false); G.guiding = true; Stance.open({ sheet, pad, left: V.left, kind, only, any: !set.setface, swap: (p, k) => holds(p, k, done), done() { G.guiding = false; dlg.close(); done(); } });
  }
  const asked = new Set();
  function practise(go, kind = 'full') {
    const full = kind === 'full', known = full ? !!cal().gain[Input.mode] : !!learned(kind); if (full) warm.add(who_(Input.mode));
    const got = [], pad = Input.mode === 'pad', putt = kind === 'putt'; G.trying = kind; Input.set({ putt, chip: kind === 'chip', part: !putt }); V.trail = []; const W = Stance.words(kind, pad, V.left);
    sheet(`<div class="prq"><h2>${me() ? `${esc(me().name)}: ` : ''}${full ? 'Practise your full swing' : `Practise your ${kind}`}</h2><div class="stq-p"></div><div><ol>${W[1].map(x => `<li>${x}</li>`).join('')}</ol><p id="pstat" class="warn big" role="status">Hold still until it beeps</p><p id="pnote">${full ? `Make 2 comfortable full swings. What feels normal to you then counts as a good hit. Check the space around you. ${pad ? 'The controller buzzes when it is ready.' : 'Turn silent mode off to hear the beep.'}` : putt ? `Imagine a flat putt of ${FAR} m. Make 2 strokes that would roll it there. The game sets your putting from them.` : `Imagine a hole ${NEAR} m away. Make 2 soft chips that would reach it. The game sets your chips from them.`}</p>${full && !pad && /iPhone|iPad/.test(navigator.userAgent) ? '<p><b>An Undo box pops up when you swing?</b> That is iPhone\'s Shake to Undo, and a web page can\'t block it. Turn it off in Settings, Accessibility, Touch, Shake to Undo.</p>' : ''}<button class="btn wide" data-a="skip">${known ? 'Skip, keep my last calibration' : 'Skip practice'}</button></div></div>`, { skip: () => { full ? skipped.add(who_(Input.mode)) : passed.add(who_(Input.mode) + kind); end(); } }, true);
    const pic = Stance.view($('.stq-p'), { kind, pad, left: V.left, busy: () => Input.moving || !!V.live }), end = () => { pic.end(); G.practice = null; Input.arm(false); dlg.close(); go(); };
    /* how unlike two practice swings are, 1 or more is too much: in power, and on a phone in where the face ended up too, because one odd wrist there would bend every shot of the round */
    const r0 = r => r.src === 'motion', apart = (a, b) => Math.max(Math.abs(Math.log(a.power / b.power)) / .288, r0(a) ? Math.abs(a.face - b.face) / 15 : 0);
    const otherHand = () => {
      pic.end(); G.practice = null; Input.arm(false); const now = V.left ? 'right' : 'left';
      sheet(`<h2>Do you swing ${now}-handed?</h2><p>Your swings went the ${now}-handed way, but the game is set to ${V.left ? 'left' : 'right'}-handed. With the wrong hand, a slice shows up as a hook.</p><div class="row"><button class="btn hot" data-a="y">Yes, ${now}-handed</button><button class="btn" data-a="n">No, keep ${V.left ? 'left' : 'right'}-handed</button></div>`, { y() { if (me()) { me().hand = now; const p = (set.players || [])[me().i]; if (p) p.hand = now; } if (!me() || !me().i) set.hand = now; save(); hand(); dlg.close(); practise(go, kind); }, n() { asked.add(who_(Input.mode)); dlg.close(); practise(go, kind); } }, true);
    };
    G.practice = r => {
      told = performance.now() + 1500; putt ? snd.putt(.5) : snd.hit(full ? .8 : .3); if (!full) return shortDone(r); got.push(r); const n = $('#pnote'), s = $('#pstat');
      if (got.length < 2) { const sp = speedOf(r, P.CLUBS.find(c => c.id === '7i')); n.textContent = `Got it${sp ? `, ${sp.text} with a 7 iron` : ''}. One more, about the same.`; s.textContent = 'Swing 1 done. Hold still for the next beep'; say(Coach.line('again')); return; }
      if (got.length > 1 && got.every(q => q.mirror) && G.mode !== 'control' && !asked.has(who_(Input.mode))) return otherHand();
      if (got.length === 2 && apart(got[0], got[1]) > 1) { s.textContent = 'One more swing'; n.textContent = 'Those two were quite different, so one more decides which is your normal swing.'; say(Coach.line('again')); return; }
      if (got.length === 3) got.splice(0, 3, ...[[got[1], got[2]], [got[0], got[2]], [got[0], got[1]]].sort((a, b) => apart(...a) - apart(...b))[0]);
      cal().gain[Input.mode] = clamp(2 / (got[0].power + got[1].power), .4, 4); Swing.learn(cal(), got, Input.mode); cal()[pad ? 'topPad' : 'top'] = Math.round(clamp((got[0].topTh + got[1].topTh) / 2, 90, 270)); save(); s.textContent = 'Calibrated to your swing'; { const sp = speedOf(got[1], P.CLUBS.find(c => c.id === '7i')); n.textContent = `Power, club face and strike are set${sp ? `. Your full swing: ${sp.text} with a 7 iron` : ''}.`; } say(Coach.line('ready')); setTimeout(() => { if (G.practice) end(); }, 1500);
    };
    /* two chips or putts that agree. One made like a full swing is not a chip, so it doesn't count */
    const shortDone = r => {
      const n = $('#pnote'), s = $('#pstat'), of = r => putt ? r.stroke : r.power; if (!(of(r) > 0) || !putt && r.topTh > 130) { s.textContent = 'That was too big. Try again'; n.textContent = 'Take your hands back only to your waist.'; return; }
      got.push(r); if (got.length < 2) { s.textContent = `${putt ? 'Putt' : 'Chip'} 1 done. Hold still for the next beep`; n.textContent = 'One more, about the same.'; say(Coach.line('again')); return; }
      if (got.length === 2 && Math.min(...got.map(of)) < .75 * Math.max(...got.map(of))) { s.textContent = 'One more'; n.textContent = 'Those two were quite different, so one more decides which is yours.'; say(Coach.line('again')); return; }
      if (got.length > 2) { const q = got.slice().sort((a, b) => of(a) - of(b)); got.splice(0, got.length, ...(of(q[1]) - of(q[0]) < of(q[2]) - of(q[1]) ? [q[0], q[1]] : [q[1], q[2]])); }
      const c = cal(), m = Input.mode, lim = putt ? 8 : 20, avg = f => got.reduce((a, r) => a + f(r), 0) / got.length; c.short = c.short || {}; c.short[m] = c.short[m] || {}; c.short[m][kind] = { q: avg(of), face: clamp(avg(r => r.face), -lim, lim) };
      if (!putt) { c.base = c.base || {}; if (c.habit) for (const k of Object.keys(c.habit)) if (k === m + ' small') delete c.habit[k]; for (const r of got) Swing.habit(c, r); } save();
      s.textContent = `Your ${kind} is set`; n.textContent = `What feels like ${putt ? FAR : NEAR} m to you now goes about ${putt ? FAR : NEAR} m.`; say(Coach.line('ready')); setTimeout(() => { if (G.practice) end(); }, 1700);
    };
    rearm();
  }
  addEventListener('click', e => { if (Input.moving) { e.stopPropagation(); e.preventDefault(); } }, true);       // thumbs land on buttons mid-swing
  const hand = () => { V.left = (me() ? me().hand : set.hand) === 'left'; Input.set({ left: V.left }); man.userData.who(me() ? me().who : set.who); if (match) lookOut(); }; hand();

  /* ---------- starting ---------- */
  async function enter(mode) { if (entering) return; entering = going = true; try { return await enter2(mode); } finally { entering = going = false; if ((cup || G.duel || G.pin || G.mini) && G.mode === 'home') uncup(); } }
  /* the cover goes up before the course file is fetched, so nothing on the first screen can be changed while it loads */
  let entering = false; const unveil = () => $('#load').classList.add('off');
  async function enter2(mode) {
    const id = cid(); await veil(id, 'b', info(id).title); const slow = setTimeout(() => { $('#loadtxt').textContent = 'Slow connection. Still loading ' + info(id).title; }, 5000);
    try { await course(id); } catch (e) { console.warn('course', e); unveil(); return toast('The course did not load. Check your connection.'); } finally { clearTimeout(slow); }
    if (flat) await ready();
    if (!G.mini) set.course = id; $('#loadtxt').textContent = info(id).title; if (mode === 'play') dispatchEvent(new Event('truearc:round')); G.mode = mode; Ambience.level = set.sound; Ambience.evening = !!G.mini || Real.time.high < 25; Ambience.start(ac); $('#home').hidden = true; $('#hud').hidden = false; $('#hud').className = mode + (G.mini ? ' kmg' : ''); document.body.className = mode; $('#card').hidden = true; G.swings = []; G.scores = []; Replay.round(); for (const p of G.ps) { p.scores = []; p.swings = []; } G.route = mode === 'train' ? null : G.duel ? [G.duel.h] : G.pin ? [G.pin.h] : G.mini ? Mini.HOLES.map((h, i) => i) : route(); G.easiest = 9; if (cup && mode === 'play') { G.week = Week.n(); set.level = 'cup'; save(); } else { cup = false; G.week = 0; } level(); G.hole = mode === 'train' ? showcase() : match ? seatBack() : 0; V.last = null; strip(); man.visible = manShade.visible = ballM.visible = shade.visible = true; if (mode === 'train') { Plan.stop(); $('#drills').innerHTML = DRILLS; drill(G.drill); } sizeArc(); pct(80); try { startHole(); if (live()) { mates(); if (G.scores.length >= G.route.length) matchOver(); } } catch (e) { console.error(e); home(); toast('The round could not start. Please try again.'); } finally { pct(100); setTimeout(() => $('#load').classList.add('off'), 250); } }
  $('#bYou').onclick = () => { audio(); dressUp(0, { who: set.who, fit: set.fit }, () => { dlg.close(); now(); }); }; $('#bSet').onclick = () => { audio(); choose(); };
  $('#bPlay').onclick = () => { audio(); uncup(); who(() => choose(() => enter('play'))); }; $('#bPin').onclick = async () => { audio(); uncup(); try { await course(set.course); } catch (e) { return toast('The course did not load. Check your connection.'); } if (G.mode !== 'home' || dlg.open || going || match) return; const l = par3s(); if (!l.length) return; G.pin = { h: l[0], balls: [] }; who(() => choose(() => enter('play'))); }; $('#bMini').onclick = () => { audio(); uncup(); if (G.mode !== 'home' || going || match) return; G.mini = {}; who(() => choose(() => enter('play'))); }; $('#bTrain').onclick = () => { audio(); uncup(); G.ps = []; choose(() => enter('train')); };
  $('#bQuit').onclick = () => { if (live()) return leaveMatch(); if (G.mode === 'play' && (G.scores.length + G.strokes > 0 || G.pin && G.pin.balls.some(l => l.length))) sheet('<h2>Leave this round?</h2><p>Your score for this round will not be kept. Your swing history stays.</p><div class="row"><button class="btn hot" data-a="y">Leave</button><button class="btn" data-a="n">Keep playing</button></div>', { y() { dlg.close(); home(); }, n() { dlg.close(); } }); else home(); };
  $('#bInput').onclick = () => { audio(); choose(); };
  /* full screen where the browser allows it. iPhones only do it for games added to the Home Screen, so there it shows how */
  const root = document.documentElement, goFull = root.requestFullscreen || root.webkitRequestFullscreen, isFull = () => document.fullscreenElement || document.webkitFullscreenElement, alone = matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches || navigator.standalone, ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const canFull = !alone && (goFull && (document.fullscreenEnabled || document.webkitFullscreenEnabled) || ios && !(window.claude && claude.use));
  async function full() {
    if (isFull()) return (document.exitFullscreen || document.webkitExitFullscreen).call(document); if (goFull) try { await goFull.call(root, { navigationUI: 'hide' }); return; } catch (e) { }
    sheet('<h2>Play in full screen</h2><p>On an iPhone, Safari only gives a game the whole screen when it is on your Home Screen. It takes a few seconds:</p><ol><li>Tap the <b>Share</b> button in Safari, the square with an arrow pointing up.</li><li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li><li>Open <b>TrueArc</b> from your Home Screen.</li></ol><p>Your scores and swing settings start fresh there, because an iPhone keeps them separate from Safari.</p><button class="btn hot wide" data-a="x">Got it</button>', { x: () => dlg.close() });
  }
  document.querySelectorAll('.bFull').forEach(b => { b.hidden = !canFull; b.onclick = full; }); for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, () => { document.querySelectorAll('#home .bFull span').forEach(b => b.textContent = isFull() ? 'Leave full screen' : 'Full screen'); setTimeout(() => { sizeArc(); layout(); }, 60); });
  /* Ghostlight and Wind Whisper are weather, not a blow: each says its name once a round, on a tee, and never both on one tee.
     Fireflies when an evening round begins, the wind on the first tee where it blows near the top of what this level gets. lines = what the coach says after it */
  function herald(lines) {
    if (mw()) return;
    const h = G.hole, here = () => G.mode === 'play' && G.hole === h && G.phase === 'address', then = (ms, f) => setTimeout(() => here() && f(), ms);
    then(400, () => requestAnimationFrame(() => {     // by now the round knows if a storm is on, and one frame has gone by, so the wind and the night have picked their look
      const p = mo.part, w = LV().wind; if (!G.told || G.told.of !== G.route) G.told = { of: G.route }; const ok = k => p[k] && !p[k].broken && !G.told[k]; let n = '';
      if (G.tee && mo.on() && !p.storm.live && !dlg.open) n = Real.time.high < 25 && ok('ghostlight') ? 'ghostlight' : G.wind.s > w[0] + .7 * w[1] && ok('whisper') ? 'whisper' : '';
      if (!n) return lines && say(lines); G.told[n] = true; mo.kit.words(...n === 'whisper' ? [mo.kit.named('whisper', p.whisper.look), `${(G.wind.s * 3.6).toFixed(0)} km/h. Watch the wind`, '#ffb3c4', 2.2] : [mo.kit.named('ghost', p.ghostlight.look), 'The night is glowing', '#cfe86a', 2.2]);
      if (lines) then(500, () => say(lines));      // the shout is loading: speak() then waits for it to end
    }));
  }
  function startHole() { G.eased = 9; Replay.hole(); if (pals) { endBig(); big = []; shots = {}; them = null; pals.clear(); crewed = ''; unpeek(); } mount(cid(), G.route ? G.route[G.hole] : G.hole); G.strokes = G.putts = G.pens = G.wet = 0; G.plug = false; G.ball = { x: scene3.tee.x, z: scene3.tee.z }; G.ball.y = scene3.height(G.ball.x, G.ball.z); G.tee = true; if (match) { fresh_(); mates(); crew(); } if (me()) { const last = p => p.scores.length ? p.scores[p.scores.length - 1].n : 0; for (const p of G.ps) Object.assign(p, { ball: { ...G.ball }, tee: true, strokes: 0, putts: 0, pens: 0, plug: false, done: false }); G.order = G.ps.slice().sort((a, b) => last(a) - last(b)); toast(`${holeName()}, par ${scene3.hole.par}`); if (G.pin) pinMarks(); return handOver(G.order[0]); } if (G.pin) pinMarks(); stance(true); if (G.mode === 'train') { G.club = P.CLUBS.find(c => c.id === '7i'); stance(); } const h = scene3.hole; if (mw()) return greet(); if (G.mode === 'play') { toast(`${holeName()}, par ${h.par}${Mark.tee(h)}`); herald([`Par ${h.par}.`, Coach.line('tee')]); } }

  /* ---------- setting up a shot ---------- */
  function along(d) {        // the point d metres further up the hole from the ball
    const p = scene3.hole.path; let best = [1e9, 0, 0]; for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], [bx, bz] = p[i], l = Math.hypot(bx - ax, bz - az) || 1, t = clamp(((G.ball.x - ax) * (bx - ax) + (G.ball.z - az) * (bz - az)) / l / l, 0, 1), q = Math.hypot(G.ball.x - ax - t * (bx - ax), G.ball.z - az - t * (bz - az)); if (q < best[0]) best = [q, i, t]; }
    let i = best[1], x = p[i - 1][0] + (p[i][0] - p[i - 1][0]) * best[2], z = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * best[2]; for (; i < p.length; i++) { const l = Math.hypot(p[i][0] - x, p[i][1] - z); if (l >= d) return { x: x + (p[i][0] - x) * d / l, z: z + (p[i][1] - z) * d / l }; d -= l; x = p[i][0]; z = p[i][1]; } return scene3.pin;
  }
  const roll = c => c.putt ? 0 : ({ D: 17, '3W': 13, '4H': 10, '5i': 8, '6i': 6 })[c.id] || (c.carry < 100 ? 2 : 4);
  function stance(fresh) {
    if (!scene3 || G.mode === 'home') return; const b = G.ball, pin = scene3.pin, d = dist(b, pin), lie = G.tee ? 5 : scene3.surface(b.x, b.z); if (fresh || G.lie !== lie) G.lieN = lieAt(b, lie); G.lie = lie; G.toPin = d; const lp = G.lp = G.lieN[1];
    if (fresh && mw()) aimMini(); else if (fresh) {
      const p = lp, bag = P.CLUBS.filter(c => !c.putt && !(c.id === 'D' && !G.tee) && !(lie === 0 && ['3W'].concat(lp < .8 ? ['4H', '5i', '6i'] : []).includes(c.id)) && !(lie === 3 && !['8i', '9i', 'PW', 'SW'].includes(c.id)));
      const onG = lie === 2 || (lie === 1 && d < 9) || (lie === 0 && d < 7 && lp > .8), top = bag[0]; let t = pin;
      if (onG) G.club = PUTT; else if (d <= top.carry * p + roll(top) + 6 || G.mode === 'train' && 0) G.club = bag.slice().reverse().find(c => c.carry * p + roll(c) >= d) || top; else { G.club = top; t = along(top.carry * p + roll(top)); if (dist(b, t) > top.carry * p + 40) t = pin; }
      G.aim = Math.atan2(t.x - b.x, -(t.z - b.z)); G.aim0 = G.aim; G.target = t;
    }
    const c = G.club; G.need = c.putt ? 1 : P.powerFor(c, Math.max(8, Math.min(dist(b, G.target), c.carry * lp + roll(c)) - roll(c))) / lp; if (!c.putt && dist(b, G.target) < 22) G.need = mw() ? chipMini() : chip(dist(b, G.target)); G.need = Math.min(1, G.need);
    if (c.putt) { G.ideal = clamp(9 + d * 2.1, 13, 55); const dh = scene3.height(pin.x, pin.z) - b.y; G.puttV = Math.sqrt(2 * Math.max(.18, .62 + 7 * dh / Math.max(1, d)) * (d + .35)); if (fresh && !mw()) { const a0 = G.aim; read(d); G.tipP = ''; if (set.level !== 'easy') { const off = (G.aim - a0) * d * 100, up = Math.round(dh * 100); G.tipP = (Math.abs(off) < 6 ? 'Straight putt' : pro() ? `Breaks ${off < 0 ? 'right' : 'left'}` : `Aim ${Math.round(Math.abs(off) / 5) * 5} cm ${off < 0 ? 'left' : 'right'}`) + (Math.abs(up) < 4 ? '' : up > 0 ? ', uphill' : ', downhill'); G.aim = G.aim0 = a0; G.target = pin; } } }
    if (c.putt && mw()) { G.ideal = clamp(9 + G.md * 2.1, 13, 55); G.puttV = mw().speed(b, G.aim, G.md, G.mlast ? .35 : .12); G.tipP = ''; }
    if (c.putt && (Swing.gyro(Input.mode) || link)) G.ideal = clamp(G.puttV * 5.26 / puttK(), 5, 45);      // the backswing that gives this pace at an easy rhythm
    V.putt = !!c.putt; V.trail = []; V.live = null; V.ready = false; Input.set({ putt: !!c.putt, chip: !c.putt && G.mode === 'play' && G.need < .5, part: !c.putt && G.mode === 'play' && G.need < .8 });
    const pf = Object.assign({}, Swing.PROFILE[Input.mode || 'motion']); const ft = Input.mode === 'pad' ? cal().topPad : V.mode === 'motion' ? cal().top : 0; if (ft) { pf.full = ft; pf.half = ft * .5; } V.target = c.putt ? G.ideal : G.mode === 'train' && G.drill === 'half' ? pf.half : pf.full; if (V.last && V.last.putt !== V.putt) V.last = null;
    G.phase = 'address'; hitAt = 0; sizeArc(); $('#panel').scrollTop = 0; rearm(); hint(Input.mode === 'stick' ? (c.putt && G.tipP ? G.tipP + '. ' : '') + (c.putt ? 'Pull back to the mark, then push through' : 'Pull the stick back, then push through') : Input.mode === 'touch' ? c.putt ? (G.tipP ? G.tipP + '. ' : '') + 'Drag back to the mark, then through' : 'Drag from the ball, back round the ring, then through' : Swing.gyro(Input.mode) ? 'Hold still until it beeps' : Input.mode === 'camera' ? 'Stand back, hands low at the ball' : link ? 'Swing with the paired phone' : 'Choose how to swing');
    preview(); hud(); drawMini(); trail.visible = false; trailC = 0; sendCtx();
    place3(); behind(); if (fresh) { eye.copy(eyeT); look.copy(lookT); } if (!G.handing) firstShort();
  }
  /* the camera behind the ball */
  function behind() {
    const b = G.ball, c = G.club, d = mw() ? G.md : dist(b, scene3.pin), f = fwd(G.aim), s = V.left ? -1 : 1, low_ = c.putt || mw();
    const tall = innerHeight > innerWidth; let back = low_ ? tall ? 3.9 : 3.1 : tall ? 7.2 : 5.4, h = low_ ? tall ? 2.1 : 1.75 : tall ? 3.1 : 2.5, sx = tall ? -.45 * s : .45 * s; eyeT.set(b.x - f.x * back - f.z * sx, 0, b.z - f.z * back + f.x * sx); eyeT.y = Math.max(b.y + h, scene3.height(eyeT.x, eyeT.z) + 1.2); if (mw()) back = eyeMini(b, f, back, h, sx);
    let far = 34; if (low_) { if (!beside() && Math.abs($('#panel').getBoundingClientRect().top - panelY) > 1) layout(); const up = eyeT.y - b.y, low = panelY - Math.max(30, panelY * .14) - midY, tip = Math.atan2(up, back) - Math.atan(low / innerHeight * 2 * Math.tan(cam.fov * Math.PI / 360)); far = Math.min(d, 9, tip > .02 ? Math.max(.3, up / Math.tan(tip) - back) : 9); }      // a putt: look down enough to keep the ball clear of the panel
    lookT.set(b.x + f.x * far, b.y + (low_ ? 0 : tall ? -1.4 : 1.6), b.z + f.z * far);
  }
  /* a short chip: how hard to hit it so that it stops by the target, with the ground and the roll there taken into account */
  function chip(d) {
    let a = .03, z = .9; const e = Object.assign(env(), { wind: { x: 0, z: 0 } });
    for (let k = 0; k < 11; k++) { const m = (a + z) / 2, b = newBall(m, 0, 0); for (let i = 0; i < 1800 && !b.done; i++) P.step(b, 1 / 120, e); dist(b, G.ball) < d ? a = m : z = m; } return (a + z) / 2;
  }
  /* ---- Kampung Mini Golf: putt along a bearing for so many metres, or chip from the gold mat ---- */
  function aimMini(chipIt) {
    const W = mw(), H = W.H, b = G.ball, c = chipIt && H.chipTo; G.club = c ? P.CLUBS.find(q => q.id === 'SW') : PUTT; const t = c || W.next(b); G.aim = G.aim0 = Math.atan2(t.x - b.x, -(t.z - b.z)); G.md = clamp(dist(b, t), .5, 14); G.mlast = !!t.last; G.target = { x: t.x, z: t.z }; chipBtn();
  }
  const onMat = () => !!(mw() && G.tee && mw().H.chip);
  function chipBtn() { const e = $('#bChip'), on = onMat(); e.hidden = !on; if (on) { e.textContent = G.club.putt ? 'Chip' : 'Putt'; e.setAttribute('aria-label', G.club.putt ? 'Chip from the gold mat' : 'Putt from the tee'); } }
  function swapMini() { if (!onMat()) return; const go = G.club.putt, [x, z] = go ? mw().H.chip : mw().H.tee; G.ball = { x, z }; G.ball.y = scene3.height(x, z); aimMini(go); stance(); eye.copy(eyeT); look.copy(lookT); if (go) toast(mw().H.cut); }
  /* the putt a metre longer or shorter. Past the longest putt, + takes the wedge where there is a gold mat, so a controller gets there too */
  function reach(k) { const c = !G.club.putt, m = G.md + k; if (onMat() && (c ? m < 2 : m > 13.6)) return swapMini(); G.md = clamp(Math.round(m * 2) / 2, 1, 14); G.mlast = false; const f = fwd(G.aim); G.target = { x: G.ball.x + f.x * G.md, z: G.ball.z + f.z * G.md }; stance(); }
  /* how hard to chip so that the ball comes down that far away, at the height of what it is aimed at */
  function chipMini() {
    const to = mw().H.chipTo, y = to ? to.y : scene3.tee.y; let a = .02, z = .6;
    for (let k = 0; k < 14; k++) { const m = (a + z) / 2, b = newBall(m, 0, 0); for (let i = 0; i < 1500 && !(b.vy < 0 && b.y < y); i++) mw().fly(b, 1 / 120); dist(b, G.ball) < G.md ? a = m : z = m; } return (a + z) / 2;
  }
  /* the camera looks past roofs, stalls and walls: the first place from which the ball can be seen */
  const eyeM = new T.Vector3(); function eyeMini(b, f, back, h, sx = 0) {
    for (const [k, u] of [[1, 0], [.8, 0], [.8, .8], [1, 1.2], [.6, .5], [.6, 1.3], [.4, .9], [.4, 1.8], [.2, 1.6], [.2, 2.8]]) { const x = b.x - f.x * back * k - f.z * sx * k, z = b.z - f.z * back * k + f.x * sx * k, y = Math.max(b.y + h + u, scene3.height(x, z) + 1); eyeT.set(x, y, z); let ok = true; for (let i = 0; i < 16 && ok; i++) { const t = i / 16 * .96; eyeM.set(x + (b.x - x) * t, y + (b.y + .1 - y) * t, z + (b.z - z) * t); if (scene3.inside(eyeM)) ok = false; } if (ok) return back * k; } return back * .2;
  }
  /* the first words on a tee: the hole, and what is clever about it. The surau is only quiet */
  function greet() { const H = mw().H, n = scene3.n; toast(`${holeName()}, par ${H.par}`); say(`Par ${H.par}.`); setTimeout(() => { if (mw() && scene3.n === n && G.phase === 'address' && !G.strokes && !dlg.open) toast(H.trick); }, 2300); }
  /* what the ball meets on its way */
  const WORDS = { coop: 'Chickens everywhere!', shopper: 'Eh, sorry sorry!', flip: 'Roti canai flip!', freezer: 'Koyee was sleeping there!', keeper: 'Saved by the goalkeeper!', flow: 'Riding the longkang!', buffalo: 'Off the buffalo! Still asleep', gol: 'GOL!' }, LOST = { longkang: 'Alamak, masuk longkang! +1', plop: 'Plop! The frog says hello. +1', out: 'Off the course. +1', teh: 'Straight into the teh tarik! Free drop' };
  let saidM = ''; function heardMini(k, o) {
    if (G.phase !== 'flight' || Replay.on) return; const v = Math.min(1, (o.v || 1) / 4), g = .1 + .45 * v; scene3.on(k, o);
    if (/^(wall|leg|stool|crate|coop|door|goalpost)$/.test(k)) Ambience.hit('trunk', g); else if (/^(brick|pillar|slippers|freezer)$/.test(k)) Ambience.hit('house', g * .8); else if (/^(metal|tray|pot)$/.test(k)) { tone(1180, .3, .05 + .1 * v, 'triangle'); tone(1770, .22, .03 + .05 * v); } else if (/^(tyre|sack|keeper|buffalo|shopper)$/.test(k)) noise(.09, 260, .3 + .5 * v, .8); else if (k === 'land' || k === 'drop') snd.land('green', g); else if (k === 'flow' || k === 'plop' || k === 'teh') snd.splash();
    if (k === 'gol') Ambience.crowd('claps', .5); if (v > .25) Input.buzz(60, 160); const w = WORDS[k]; if (w && saidM !== k + G.strokes + scene3.n) { saidM = k + G.strokes + scene3.n; toast(w); }
  }
  function settleMini(b) {
    const pin = scene3.pin, W = mw(), H = W.H; let msg = '', wait = 900; Replay.end({ done: b.done === 'cup' ? 'cup' : 'rest', was: dist(G.from, pin), togo: dist(b, pin), far: dist(G.from, b), lie: 2 }); G.phase = 'wait';
    if (b.done === 'cup') { snd.cup(); if (scene3.n === 8) scene3.show(G.strokes === 1 ? 16 : 8); G.timer = setTimeout(holed, scene3.n === 8 ? 4200 : 1000); return; }
    if (b.done === 'back') { G.strokes += b.pen; G.pens += b.pen; G.ball = { ...b.back }; msg = LOST[b.why] || ''; if (b.why === 'teh') msg = LOST.teh; else snd.groan(); wait = 1700; }
    else { G.ball = W.clear({ x: b.x, z: b.z }); if (dist(G.ball, pin) < LV().gimme && W.open([G.ball.x, G.ball.z], [pin.x, pin.z])) { G.strokes++; G.putts++; toast('Tap-in given'); snd.cup(); if (scene3.n === 8) scene3.show(6); G.timer = setTimeout(holed, scene3.n === 8 ? 3600 : 900); return; } if (b.lip) msg = 'Lipped out!'; }
    G.tee = [H.tee, H.chip].some(q => q && Math.hypot(q[0] - G.ball.x, q[1] - G.ball.z) < .02); G.ball.y = scene3.height(G.ball.x, G.ball.z); if (msg) toast(msg); if (G.strokes >= H.par + 6) { toast('Picked up'); G.timer = setTimeout(holed, wait); return; } G.timer = setTimeout(next, wait);
  }
  const NAMES = { '-3': 'Three under!', '-2': 'Eagle!', '-1': 'Birdie!', 0: 'Par', 1: 'Bogey', 2: 'Double bogey' }, nameOf = d => G.strokes === 1 ? 'Hole in one!' : NAMES[d] || `${d} over par`;
  function holedMini() {
    const h = scene3.hole, d = G.strokes - h.par, p = me(), quiet = scene3.n === 7; if (p && p.done) return; G.scores.push({ par: h.par, n: G.strokes, len: h.len, putts: G.putts, pens: G.pens }); if (d <= 0 && !quiet) snd.claps(-d); clearTimeout(G.timer); G.phase = 'wait';
    if (p) { keep(); p.done = true; toast(`${p.name}: ${nameOf(d)}`); G.timer = setTimeout(next, 1100); return; }
    const last = G.scores.length >= G.route.length, tot = G.scores.reduce((a, q) => a + q.n, 0), v = tot - G.scores.reduce((a, q) => a + q.par, 0), own = store.get('mini', {}), old = own[set.level], best = last && old && tot < old; if (last && (!old || tot < old)) { own[set.level] = tot; store.set('mini', own); }
    say(last ? Coach.line('end') : quiet ? '' : d < 1 ? `${nameOf(d).replace('!', '')}.` : Coach.line('over')); cardMini(last, last ? best ? 'New best!' : 'What an evening' : nameOf(d), last ? `Kampung Mini Golf, ${LV().name}${old ? `. Your best was ${old}` : ''}` : `${holeName()}: ${G.strokes} stroke${G.strokes === 1 ? '' : 's'} on a par ${h.par}`, last ? v < 0 || best : d < 0, tot, vsPar(v), paper(G.scores, G.route.length));
  }
  function boardMini() {
    const last = G.hole >= G.route.length - 1, sum = p => p.scores.reduce((a, q) => a + q.n, 0), rank = G.ps.slice().sort((a, b) => sum(a) - sum(b)), top = rank[0], tie = sum(top) === sum(rank[1]); if (last) say(tie ? 'All square. Go again.' : `Player ${NUM[top.i]} wins.`);
    cardMini(last, last ? tie ? 'All square' : `${tag(top)} wins!` : `After ${G.hole + 1} hole${G.hole ? 's' : ''}`, `Kampung Mini Golf, ${LV().name}`, last, sum(top), vsPar(total(top)), `${ranks(rank, last)}${papers(rank)}`);
  }
  function cardMini(last, title, sub, good, big_, vs, body) {
    sheet(`<div class="fin${good ? ' good' : ''}"><div><h2 tabindex="-1" autofocus>${title}</h2><p>${sub}</p></div><div class="sum"><b>${big_}</b><span>${vs}</span></div></div>${body}${Replay.button(last)}<div class="row">${last ? '<button class="btn" data-a="again">Play again</button>' : ''}<button class="btn hot${last ? '' : ' wide'}" data-a="next">${last ? 'Back to the menu' : 'Next hole'}</button></div>`, {
      replay: () => Replay.open(last), next() { dlg.close(); if (last) return home(); G.hole++; startHole(); }, again() { dlg.close(); G.hole = 0; G.scores = []; G.swings = []; for (const p of G.ps) { p.scores = []; p.swings = []; } Replay.round(); startHole(); }
    }, true);
  }
  const PUTTB = 2.4;      // a putted ball is drawn this much bigger (the hole is too), so it shows past the putter's head and on a phone
  function place3() {      // stand the golfer at the ball
    const b = G.ball, c = G.club, f = fwd(G.aim), s = V.left ? -1 : 1, r = { x: -f.z * s, z: f.x * s }; man.userData.set(0, V.left); man.userData.club(c.id, !!c.putt); const [far, on_] = man.userData.reach(), on = on_ + (c.putt ? .0214 * (PUTTB - 1) + .05 : 0), mx_ = b.x - r.x * far - f.x * on, mz_ = b.z - r.z * far - f.z * on;
    man.position.set(mx_, scene3.height(mx_, mz_), mz_); man.rotation.y = Math.atan2(r.x, r.z); sun.target.position.copy(man.position); sun.position.copy(man.position).addScaledVector(Scenery.SUN, 40); manShade.position.set(man.position.x, man.position.y + .03, man.position.z);
  }
  /* read the green: find the aim and pace that drop a perfect stroke, so practice is about the stroke */
  function read(d) {
    const pin = scene3.pin, straight = G.aim; let a = straight, best = [1e9, straight, G.puttV];
    for (let k = 0; k < 14; k++) {
      G.aim = a; const b = newBall(1, 0, 0), e = env(), f = fwd(straight); let near = 1e9, side = 0; for (let i = 0; i < 3000 && !b.done; i++) { P.step(b, 1 / 120, e); const q = dist(b, pin); if (q < near) { near = q; side = (b.x - pin.x) * -f.z + (b.z - pin.z) * f.x; } }
      const past = (b.x - pin.x) * f.x + (b.z - pin.z) * f.z; if (near < best[0]) best = [near, a, G.puttV]; if (near < .05 && past > .1) break; a -= side / Math.max(1, d) * .8; G.puttV *= clamp(1 + (.35 - past) / Math.max(2, d) * .45, .7, 1.4);
    }
    G.aim = G.aim0 = best[1]; G.puttV = best[2]; const f = fwd(G.aim); G.target = { x: G.ball.x + f.x * d, z: G.ball.z + f.z * d };
  }
  const env = () => ({ height: scene3.height, surf: scene3.surface, step: scene3.step, wind: G.club.putt ? { x: 0, z: 0 } : G.wind, out: G.mode === 'play' && set.level !== 'easy' ? null : scene3.out });
  function newBall(power, start, curve, loft = 1, spin = 1) { const b = Object.assign({ x: G.ball.x, y: G.ball.y + .02, z: G.ball.z }, P.launch(G.club, power * G.lp, G.aim, start, curve, loft, spin)); if (G.club.putt) { const f = fwd(G.aim + start * Math.PI / 180), v = G.puttV * power; b.vx = f.x * v; b.vz = f.z * v; b.vy = 0; } return b; }
  function preview() {       // a true, straight swing in still air
    const b = newBall(G.need, 0, 0), e = Object.assign(env(), { wind: { x: 0, z: 0 } }), pts = []; for (let i = 0; i < 2600 && !b.done && !(b.landed && !G.club.putt); i++) { P.step(b, 1 / 120, e); pts.push([b.x, b.y, b.z]); }
    let far_ = 0, px_ = G.ball; const n = G.club.putt && mw() ? Math.max(1, (k => k < 0 ? pts.length : k)(pts.findIndex(q => (far_ += Math.hypot(q[0] - px_.x, q[2] - px_.z), px_ = { x: q[0], z: q[2] }, far_ > Math.max(2.5, G.md * LV().line * 1.15))))) : G.club.putt && G.mode === 'play' ? Math.max(1, (k => k < 0 ? pts.length : k)(pts.findIndex(q => LV().line < 1 && Math.hypot(q[0] - G.ball.x, q[2] - G.ball.z) > G.toPin * LV().line))) : pts.length; for (let i = 0; i < DOTS; i++) { const p = pts[Math.min(n - 1, Math.floor((i + 1) / DOTS * n))], d = Math.hypot(p[0] - G.ball.x, p[2] - G.ball.z), s = G.club.putt ? d < .3 ? 0 : .016 : .035 + d * .0022; m4.makeScale(s, s, s).setPosition(p[0], p[1] + (G.club.putt ? .03 : 0), p[2]); dots.setMatrixAt(i, m4); }
    dots.instanceMatrix.needsUpdate = true; dots.visible = true; const p = pts[n - 1] || [G.ball.x, G.ball.y, G.ball.z]; ring.visible = !G.club.putt; ring.position.set(p[0], scene3.height(p[0], p[2]) + .3, p[2]); ring.scale.setScalar(clamp(dist(G.ball, { x: p[0], z: p[2] }) * .035, mw() ? .3 : 1, 7)); G.land = { x: p[0], z: p[2] };
  }
  function hud() {
    const h = scene3.hole, c = info(scene3.id), d = G.toPin; $('#hHole').textContent = G.mode === 'train' ? 'Swing training' : holeName(); $('#hCourse').innerHTML = G.mode === 'train' ? esc(c.title) : `<em>${G.pin ? `Ball ${Math.min(Pin.N, pinL().length + 1)} of ${Pin.N}` : `Par ${h.par}<i class="sk">, stroke ${G.strokes + 1}</i>`}</em> ${me() ? `<em class="pn"><i style="background:${LOOK[me().i][0]}"></i>${esc(me().name)}</em>` : `<em>${G.duel ? `${esc(G.duel.n || 'Score')} to beat: ${G.duel.k}` : G.pin ? 'Nearest the Pin' : esc(mw() ? 'Mini Golf' : c.title.replace(/ Golf (?:&|Resort|Club|Course).*/, ''))}</em>`}`; const v = G.scores.reduce((a, s) => a + s.n - s.par, 0), vs = $('#hVs'); vs.textContent = v > 0 ? '+' + v : v < 0 ? '\u2212' + -v : 'E'; vs.setAttribute('aria-label', standing()); vs.parentNode.classList.toggle('un', v < 0); vs.nextElementSibling.textContent = G.pin ? 'total m' : 'score'; if (G.pin) { vs.textContent = Pin.m(Pin.total(pinL())); vs.setAttribute('aria-label', `${vs.textContent} metres in total`); }
    $('#hDist').textContent = d < 20 ? d.toFixed(1) + ' m' : Math.round(d) + ' m'; $('#hLie').textContent = $('#sL').textContent = G.lieN[0]; $('#sN').textContent = G.strokes + 1; how(); $('#hWind').textContent = (G.wind.s * 3.6).toFixed(0) + ' km/h'; $('.wind').dataset.w = G.wind.s < 3 ? 1 : G.wind.s < 6 ? 2 : 3; $('#windArrow').style.transform = `rotate(${G.wind.a - G.aim}rad)`;
    $('#cName').innerHTML = mw() ? `${G.club.putt ? 'Putt' : 'Chip'} <small>${G.md < 1 ? G.md.toFixed(1) : Math.round(G.md * 2) / 2} m</small>` : G.club.putt ? 'Putter' : `${G.club.name} <small>${G.club.carry} m</small>`; const o = Math.round((G.aim - G.aim0) * 57.3 * 10) / 10; $('#aName').innerHTML = `${Math.abs(o) < .1 ? 'Centre' : `${Math.abs(o)}° ${o < 0 ? 'left' : 'right'}`} <small>Aim</small>`;
  }
  /* the little sign over the dial: how you swing now, and a green light once the game is ready for it */
  const HOW = { motion: 'Motion sensor', pad: 'Controller', stick: 'Thumbstick', touch: 'Touch swing', camera: 'Camera' }; let how_ = '';
  function how() { const m = link ? 'Phone is the club' : HOW[Input.mode] || 'Swing', on = G.phase === 'address' && (V.ready || Input.mode === 'touch' || Input.mode === 'stick'), k = m + on; if (k === how_) return; how_ = k; const e = $('#how'); e.classList.toggle('on', on); e.lastElementChild.textContent = m; }
  /* the bar at the top is taller with more players in it; the map and messages start below */
  if (!Real.touch && !Real.weak && !Real.lite && !Real.tv) document.documentElement.classList.add('frost');
  if (window.ResizeObserver) new ResizeObserver(() => { const h = $('.hb').offsetHeight; if (h) $('#hud').style.setProperty('--ht', h + 18 + 'px'); }).observe($('.hb'));
  const standing = () => { const v = G.scores.reduce((a, s) => a + s.n - s.par, 0); return v === 0 ? 'level' : v > 0 ? `${v} over` : `${-v} under`; };
  const busy = f => () => { if (Input.moving || G.phase !== 'address') return; f(); };
  $('#bChip').onclick = busy(swapMini); const shift = k => busy(() => { if (mw()) return reach(-k); const i = clamp(P.CLUBS.indexOf(G.club) + k, 0, P.CLUBS.length - 1); G.club = P.CLUBS[i]; G.target = G.club.putt ? scene3.pin : { x: G.ball.x + fwd(G.aim).x * Math.min(G.toPin, 400), z: G.ball.z + fwd(G.aim).z * Math.min(G.toPin, 400) }; stance(); });
  let turns = 0, turnAt = 0;
  $('#cPrev').onclick = shift(1); $('#cNext').onclick = shift(-1); const turn = k => busy(() => { const now = performance.now(); turns = now - turnAt < 450 ? turns + 1 : 0; turnAt = now; const s = (G.club.putt ? .4 : 1.5) * (turns > 4 ? 4 : 1) * Math.PI / 180 * k; G.aim += s; G.mlast = false; const d = dist(G.ball, G.target); G.target = { x: G.ball.x + fwd(G.aim).x * d, z: G.ball.z + fwd(G.aim).z * d }; stance(); }); $('#aL').onclick = turn(-1); $('#aR').onclick = turn(1);
  /* a computer keyboard: arrows aim and change club, Escape leaves */
  addEventListener('keydown', e => {
    if (dlg.open || G.mode === 'home' || G.mode === 'control' || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (moving() && /^[sf]$/i.test(e.key)) { e.preventDefault(); if (!e.repeat) /s/i.test(e.key) ? skipBall() : fast(); return; }
    const b = { ArrowLeft: '#aL', ArrowRight: '#aR', ArrowUp: '#cNext', ArrowDown: '#cPrev', Escape: '#bQuit' }[e.key]; if (!b || G.mode === 'train' && /^#a/.test(b)) return; e.preventDefault(); $(b).click();
  });
  if (matchMedia('(hover:hover)').matches) for (const [b, t] of [['#aL', 'Aim left (left arrow key)'], ['#aR', 'Aim right (right arrow key)'], ['#cPrev', 'Shorter club (down arrow key)'], ['#cNext', 'Longer club (up arrow key)'], ['#bInput', 'Swing settings'], ['#bQuit', 'Leave (Esc)'], ['#bFast', 'Fast forward (F key)'], ['#bSkip', 'Skip to where the ball stops (S key)']]) $(b).title = t;
  /* my plan: weak point, ten swings, better or not. The game waits while its screen is open, so no swing is made behind it */
  let planned = false; const DRILLS = $('#drills').innerHTML;
  function runStrip() { const h = Plan.run ? Plan.strip() : DRILLS; $('#drills').innerHTML = h; if (!Plan.run) drill(G.drill, true); sizeArc(); }
  function plan(done) {
    if (G.mode !== 'train' || dlg.open) return; planned = true; if (G.phase === 'address') { G.phase = 'wait'; Input.arm(false); V.live = null; V.ready = false; }
    Plan.open({ sheet, log: G.log, src: link ? 'remote' : Input.mode, done, close() { dlg.close(); }, go(id, side, src) { audio(); Plan.start(id, side, src); $('#card').hidden = true; drill(Plan.mode()); runStrip(); dlg.close(); } }); dlg.scrollTop = 0;
  }
  dlg.addEventListener('close', () => { if (!planned) { if (G.mode === 'train' && G.phase === 'address' && !dlg.open && Plan.over()) teeUp(); return; } planned = false; if (G.mode === 'train' && G.phase === 'wait') { clearTimeout(G.timer); teeUp(); } });
  const planBtn = b => { audio(); if (b.dataset.p === 'open') plan(); else { Plan.stop(); drill('full'); runStrip(); if (G.phase === 'address') stance(); } };
  $('#card').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) planBtn(b); });
  $('#drills').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.p) return planBtn(b); audio(); drill(b.dataset.d); if (G.phase === 'address') stance(); };
  function drill(d, quiet) { G.drill = d; document.querySelectorAll('#drills button').forEach(b => { b.classList.toggle('on', b.dataset.d === d); if (b.dataset.d) b.setAttribute('aria-pressed', b.dataset.d === d); }); if (!quiet) metronome(); }

  /* ---------- the swing ---------- */
  let told = 0; let hintT = ''; const hint = t => { if (t !== hintT) { $('#state').textContent = hintT = t; } const e = (performance.now() > told && $('#pstat')); if (e && t && e.textContent !== t) e.textContent = t; };
  let tt; function toast(t) { const e = $('#toast'), off = $('#hud').hidden, box = off ? document.body : $('#hud'); if (e.parentNode !== box) box.append(e); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), off ? 4000 : 2100); }
  /* a swing you can feel: it builds with speed, much harder on the way down */
  const POWER = { off: 0, normal: .5, max: 1 }; Input.power = POWER[set.rumble = set.rumble || 'max'];
  /* The knock at the ball stands out because little else is going on: a light swing, a moment of silence, then one short hit at full strength.
     It leaves early by as long as the controller takes to feel it, so it lands with the ball. Real Golf mode stays silent until the ball. */
  let topAt = 0, over = false; const ahead = new Feel.Ahead(), hit = { t: 0, at: 0, tail: 0, sent: false, hush: false, early: null };
  const slowPad = () => Input.mode === 'pad' && /PS4/.test(Pad.link) || Input.mode === 'stick' && Real.touch, classic = () => set.knock === 'classic', quietSwing = () => golf(Input.mode) && !G.practice;
  function calm() { clearTimeout(hit.t); hit.t = 0; hit.sent = hit.hush = false; ahead.clear(); topAt = 0; over = false; }
  function knock() { clearTimeout(hit.t); hit.t = 0; if (hit.sent) return; hit.sent = true; hit.at = performance.now(); Input.steps(Feel.knock(slowPad())); }
  /* the ball was reached. bad: what went wrong, if anything */
  function strikeFeel(bad) {
    clearTimeout(hit.tail); hit.early = hit.sent ? Math.round(performance.now() - hit.at) : null;
    if (classic()) { calm(); return Input.hits(quietSwing() ? bad ? [60, 40, 60, 40, 120] : [110] : bad ? [260, 70, 200, 70, 200, 70, 260] : [550]); }
    knock(); if (bad) hit.tail = setTimeout(() => Input.steps(Feel.tail(bad)), Math.max(0, Feel.knock(slowPad()).reduce((a, x) => a + x[0], 0) - (hit.early || 0))); calm();
  }
  function feel(s) {
    const gyro = Swing.gyro(Input.mode); if (!gyro && Input.mode !== 'stick') return; const st = Input.det ? Input.det.state : ''; if (st === 'through' || st === 'idle') return;
    if (s.th < 4 || s.th < topAt * .02) { if (st !== 'down') calm(); return; } topAt = Math.max(topAt, s.th); const old = classic(), down = s.th < topAt - 6, k = clamp((s.sp || 0) * (cal().gain[Input.mode] || 1) / Swing.PROFILE.motion.ref, 0, 1);
    if (G.club.putt && !G.practice) { if (!quietSwing()) Input.rumble(old ? .3 + .4 * clamp(s.th / 40, 0, 1) : .12 + .12 * clamp(s.th / 40, 0, 1)); return; }
    if (set.swish && s.sp > 90) swish(k * 1500, down);
    if (gyro && !old && topAt > 30) {
      if (st === 'down') {
        const left = ahead.push(s), lead = Input.lead / 1000;
        if (left != null && !hit.sent) { if (left < lead + .06 && !hit.hush) { hit.hush = true; Input.hush(110); } if (left < lead + .02) { clearTimeout(hit.t); const ms = (left - lead) * 1000; if (ms < 1) knock(); else hit.t = setTimeout(knock, ms); } }
        else if (hit.t) { clearTimeout(hit.t); hit.t = 0; }      // pulled out of it
        if (hit.hush || hit.sent) return;
      } else { ahead.clear(); clearTimeout(hit.t); hit.t = 0; hit.hush = hit.sent = false; }
    }
    if (quietSwing()) return;
    if (down && !over && topAt > 40) { over = true; if (old) Input.buzz(70, 255); else return Input.steps(Feel.TICK); }      // a knock at the top, where the swing turns round
    Input.rumble(old ? down ? .8 + .2 * Math.sqrt(k) : .35 + .35 * clamp(s.th / 180, 0, 1) : Feel.swing(down, k));
  }
  /* ---------- swing recorder: raw sensor numbers of real swings, kept on this device ---------- */
  let recT = 0; function record(why, r, wait) {
    if (!set.rec || !Swing.gyro(Input.mode)) return; const at = r && Input.det.hit ? Input.det.hit.t : null, secs = r ? Math.min(9, r.bt + r.dt + 1.2 + wait / 1000) : 5;
    const about = { club: G.practice ? 'practice' : G.club.id, where: G.practice ? 'practice' : G.mode, level: set.level, end: why, feel: set.knock, early: r && !r.putt ? hit.early : null }; clearTimeout(recT);
    recT = setTimeout(async () => {
      const d = Input.clip(secs); if (!d) return; Object.assign(d, about); if (at != null) d.hit = Math.round((at - d.t0) * 1e4); delete d.t0;
      if (r) d.read = { score: r.score, top: Math.round(r.topTh), power: +(r.power || 0).toFixed(2), face: Math.round(r.face), path: Math.round(r.path), ratio: +r.ratio.toFixed(2), contact: r.putt || about.where !== 'play' && about.where !== 'train' ? '' : G.contact || '' };
      try { const n = await Feel.Rec.add(d); if (n < 4 || n % 5 === 0) toast(n === Feel.Rec.MAX ? `${n} swings recorded. The oldest make room for new ones` : `Swing ${n} recorded`); } catch (e) { set.rec = false; toast('This browser will not keep recordings. Is it a private window?'); }
    }, wait);
  }
  async function recRow() { const n = $('#recn'); if (!n) return; let c = 0; try { c = await Feel.Rec.count(); } catch (e) { } n.textContent = c ? `${c} swing${c === 1 ? '' : 's'} saved on this device. Nobody gets them unless you send the file.` : 'Turn it on, then swing as usual. 20 to 30 swings is plenty. They stay on this device.'; document.querySelectorAll('[data-a=recsave],[data-a=recdel]').forEach(b => b.disabled = !c); }
  /* ---------- helping the player hold it right, before every swing ---------- */
  const aim = { k: null, since: 0, ok: false, t0: 0, said: 0, last: '', spoke: false }, aimEl = $('#aim'); V.path = () => Input.samples;
  /* About how far the ball is from your feet, going by how steeply the club points down. A sensor knows angles, not distances, so this takes hands 78 cm up. */
  const INCH = { D: 45, '3W': 43, '4H': 40, '5i': 38, '6i': 37.5, '7i': 37, '8i': 36.5, '9i': 36, PW: 35.75, SW: 35.25, P: 34 };
  function stand() {
    const f = Input.face; if (!f || !G.club || f.tilt < 8 || G.practice) return {}; const best = Math.asin(78 / ((INCH[G.club.id] || 37) * 2.54)) * 57.3, off = f.tilt - best, cm = Math.round(78 / Math.tan(Math.min(86, f.tilt) / 57.3) / 5) * 5, w = off > 13 ? 'Too close' : off < -13 ? 'Too far' : 'Good distance';
    if (cm < 25 || cm > 200) return { w, text: w === 'Too close' ? 'Too close to the ball' : w === 'Too far' ? 'Too far from the ball' : w }; return { cm, w, text: `${w}, about ${cm} cm from the ball` };
  }
  /* how far the face has turned since the hold was taken as square */
  const fromBeep = f => { const h = Input.tracker && Input.tracker.set && Input.tracker.hold; return h && h.face != null && f.face != null ? ((f.face - h.face + 540) % 360) - 180 : 0; };
  const faceNow = f => set.setface ? f.ok ? f.face : null : fromBeep(f);
  const aimWord = k => { const pad = Input.mode === 'pad', it = pad ? 'buttons' : 'screen', way = V.left ? 'right' : 'left'; return { down: ['Point it down at the ball', pad ? 'The far handle is your club head' : 'The top edge is your club head', '↓'], steep: ['Too steep', 'Point it out at the ball, not at your feet', '↗'], front: [`Turn the ${it} to your ${way}`, `${pad ? 'They look' : 'It looks'} at the target`, way === 'left' ? '←' : '→'], left: ['Twist now: a little left', 'Your club face points right of the target', '↺'], right: ['Twist now: a little right', 'Your club face points left of the target', '↻'], still: [set.setface ? 'Square. Stop twisting' : 'Hold still', stand().text || 'Swing after the beep', '✓'], kept: ['Face kept as you set it', 'Keep still until the beep', '✓'] }[k]; };
  function showAim(k, good) { if (aimEl.dataset.k === (k || '')) return; aimEl.dataset.k = k || ''; aimEl.hidden = !k; if (!k) return; const w = k === 'go' ? [G.club && G.club.putt && !G.practice ? 'Putt now' : 'Swing now', set.setface ? 'Don\'t twist, just swing' : 'No need to line anything up', '✓'] : aimWord(k); aimEl.className = good ? 'good' : ''; aimEl.innerHTML = `<i>${w[2]}</i><div><b>${w[0]}</b>${w[1] ? `<span>${w[1]}</span>` : ''}</div>`; const n = $('#pstat'); if (G.practice && n && k !== 'go') n.textContent = w[0]; if (!G.practice && k !== 'go') hint(w[0]); }
  function rearm() { Object.assign(aim, { k: '', since: 0, ok: false, t0: 0, spoke: false }); showAim(null); Input.arm(false); Input.arm(true); }
  /* However the player holds it at the beep is a square face, so there is nothing to line up. Only a device that is not pointing down gets a word,
     and even that is let through after a moment. */
  function anyHold(f, speed, t) {
    const now = t * 1000, k = f.tilt < (aim.ok ? -5 : 2) ? 'down' : null; if (!aim.t0) aim.t0 = now; if (k !== aim.k) { aim.k = k; aim.since = now; } const held = now - aim.since;
    if (aim.ok) return true; if (!k ? held > 60 : now - aim.t0 > 2500 && speed < .5) { aim.ok = true; showAim('still', true); return true; }
    if (held > 400 && k) { showAim(k); if (!aim.spoke) { aim.spoke = true; say(Coach.line('aim_down')); } } return false;
  }
  function holding(f, speed, t) {      // t: the sensor's own clock, in seconds
    if (!f) return true; if (!set.setface) return anyHold(f, speed, t); const now = t * 1000, clock = performance.now(), near = aim.ok ? 17 : 10, a = f.face, k = f.tilt < (aim.ok ? 9 : 14) ? 'down' : f.tilt > (aim.ok ? 84 : 79) ? 'steep' : a == null || Math.abs(a) > (aim.ok ? 62 : 50) ? 'front' : Math.abs(a) > near ? (a > 0) !== V.left ? 'left' : 'right' : null, twist = k === 'left' || k === 'right';
    if (!aim.t0) aim.t0 = now; if (k !== aim.k) { aim.k = k; aim.since = now; } const held = now - aim.since;
    if (aim.ok) { if (k && !twist && held > 700 && speed < 1.2) { aim.ok = false; aim.t0 = now; V.ready = false; return 'again'; } return true; }
    /* a face held open or shut on purpose is allowed after a moment, and any hold at all in the end, so nobody gets stuck */
    if (!k ? held > 120 : twist ? held > 1700 && speed < .5 : now - aim.t0 > 6000 && speed < .4) { aim.ok = true; if (!k && aim.spoke) say(Coach.line('aim_still')); showAim(k ? 'kept' : 'still', true); return true; }
    if (held > 260 && k) showAim(k);
    if (k && held > 480 && clock - aim.said > 1500 && (k !== aim.last || clock - aim.said > 4500)) { aim.said = clock; aim.last = k; aim.spoke = true; Input.buzz(60, 150); say(Coach.line('aim_' + (k === 'front' ? `${Input.mode === 'pad' ? 'buttons' : 'screen'}_${V.left ? 'right' : 'left'}` : k))); }
    return false;
  }
  Input.gate = holding;
  /* hands over the sensor readings of the last swing as a file, only when asked */
  async function sendSwing() {
    const d = Input.recording(); if (!d) return toast('Make a swing first, then press this again.'); const l = V.last; if (l) d.read = { score: l.score, top: Math.round(l.topTh), power: +(l.power || 0).toFixed(2), face: Math.round(l.face), path: Math.round(l.path) };
    await giveFile(d, 'truearc-swing', 'Saved truearc-swing.json to your downloads. It only has sensor numbers in it.');
  }
  async function giveFile(d, name, done) {
    const f = new File([JSON.stringify(d)], name + '.json', { type: 'application/json' }), txt = new File([f], name + '.txt', { type: 'text/plain' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [txt] })) try { await navigator.share({ files: [txt], title: 'My TrueArc swing' }); return; } catch (e) { if (e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast(done);
  }
  let buzzAt = 0; const act = {
    ready() { V.ready = true; V.trail = []; if (Swing.gyro(Input.mode)) showAim('go', true); if (G.mode !== 'touchless' && Input.mode !== 'touch') { snd.ready(); Input.buzz(130, 255); Input.listen(); } calm(); hint(G.practice && G.trying === 'putt' ? 'Ready. Stroke it' : G.practice && G.trying === 'chip' ? 'Ready. Chip it' : G.club.putt && !G.practice ? `Ready. ${G.mode === 'play' && G.tipP || 'Stroke it'}` : !G.practice && G.mode === 'play' && G.need < .93 ? `Ready. About ${golf(Input.mode) ? `${Math.round(G.need * ownMph(Input.mode, G.club.id))} mph` : `${Math.round(G.need ** 1.18 * 20) * 5}% power`}${Input.mode === 'stick' ? ', so pull back part way' : ''}` : Swing.gyro(Input.mode) ? 'Ready. Turn back, then swing through' : Input.mode === 'stick' ? 'Ready. Pull back, then push through' : 'Ready. Swing'); },
    hint(t) { if ((G.phase === 'address' || G.practice) && t) { V.ready = false; hint(t); } },
    live(s) { V.live = s; rising(s.th); feel(s); if (Swing.gyro(Input.mode)) V.trail.length < 2 && V.trail.push([0, 0], [s.th, s.dev]); else { V.trail.push([s.th, s.dev]); if (V.trail.length > 400) V.trail.shift(); } man.userData.go(s.th, V.left); if (set.buzz && s.th > 15 && Math.abs(s.dev) > 14 && performance.now() - buzzAt > 90) { buzzAt = performance.now(); tone(s.dev > 0 ? 330 : 165, .08, .09, 'sawtooth'); } if (link && G.mode === 'control' && s.t - (act.sent || 0) > .07) { act.sent = s.t; link.emit('live', { th: Math.round(s.th), dev: Math.round(s.dev) }).catch(() => { }); } },
    top() { }, small() { hint('Too small to count. Take it back a little further'); },
    impact(r) { hushAir(); showAim(null); if (r.src === 'motion' && Input.tracker) r.mirror = Input.tracker.mirrored; if (Input.tracker && (Input.mode === 'motion' || Input.mode === 'pad')) r.addr = set.setface && Input.tracker.addr || 0; if (!G.practice) { const gr = !r.putt && Swing.gyro(r.src), need = G.mode === 'train' ? 1 : G.need ?? 1, b = gr ? (!pro() && Swing.settle(cal(), r), Swing.habit(cal(), r)) : cal().base[r.src], c = gr && need < .5 && shorts() && learned('chip'); if (c) b.face = c.face; Swing.grade(r, b, V.left); own(r, need); if (gr) save(); } if (G.practice) { man.userData.swing(); strikeFeel(''); record('hit', r, 650); return G.practice(r); } if (G.mode === 'control') { if (r.putt && !classic()) { Input.steps(Feel.PUTT); calm(); } else strikeFeel(''); record('hit', r, 650); snd.hit(.8); r.power *= cal().gain.motion || 1; link && link.emit('swing', { r }).catch(() => { }); show(r); return; } shot(r); record('hit', r, 650); },
    finish() { V.live = null; V.trail = []; V.ready = false; if (G.practice) return setTimeout(() => { if (G.practice) { rearm(); } }, 600); if (G.mode === 'control') { G.busy = false; clearTimeout(G.again); G.again = setTimeout(() => { if (G.mode === 'control' && !G.busy) { G.phase = 'address'; rearm(); } }, 2500); } },
    back() { $('#card').hidden = true; },
    cancel(w) { if (topAt > 20) record(w, null, 300); calm(); hushAir(); V.trail = []; V.live = null; V.ready = false; if (w === 'unread') { V.last = null; hint('I could not read that swing, so no score. Try again'); } else if (w === 'short' ? 0 : w === 'lift' || w === 'slow') hint(w === 'lift' ? Input.mode === 'stick' ? 'Push through past the middle' : 'Swing through past the ball' : 'That was too slow to count. Try again'); else if (w === 'direction') hint(`Take the club away from the target first${Input.mode === 'touch' ? '' : '. Check left or right hand in settings'}`); man.userData.rest(V.left); }
  };
  act.key = k => {           // controller buttons: d-pad picks club and aim, Cross moves on
    audio(); if (Replay.on) { if (k === 'cross') Replay.shut(); return; } if (ult.active) { if (k === 'cross') ult.skip(); return; } { const q = ['fireworks', 'grave', 'dragon', 'cyclone', 'stink', 'heist', 'skybreaker', 'caddie'].map(n => mo.part[n]).find(p => p && (p.on === true || p.active)); if (q) { if (k === 'cross') q.skip(); return; } } if (k === 'cross' && (dlg.open || G.phase !== 'flight')) { const b = dlg.open && $('#dlg [data-a=next]'); if (b) b.click(); return; } if (dlg.open) return; if (G.phase === 'flight') { if (G.flyT > .6) k === 'cross' ? skipBall() : k === 'up' && fast(); return; }
    ({ left: $('#aL'), right: $('#aR'), up: $('#cNext'), down: $('#cPrev') })[k].click();
  };
  act.lighten = () => lighten(); Input.on(act);
  /* how hard a putt was hit against what it needed. With a motion sensor that is the speed of the putter head at the ball, about 1.3 m from
     the point it turns about, and a ball leaves a putter about 1.6 times as fast as the head is moving. */
  const pace = r => clamp(r.stroke ? r.stroke / 57.3 * 1.3 * 1.6 / G.puttV : r.topTh / G.ideal, .2, 2.4);
  /* Real Golf mode, on Pro Golfer: the ball goes as far as the swing speed sends it, against the player's own full swing from practice. A phone or controller
     without a real club turns far slower than a 94 mph driver, so that speed (FULL) is only another way to get there, never what a player needs. */
  const ownMph = (m, id) => Swing.headSpeed(Swing.PROFILE[m].ref / (cal().gain[m] || 1), id) * 2.23694 * (set.speedK[m] || 1);
  const FULL = 94 / Swing.headSpeed(1, 'D') / 2.23694, golf = src => set.level === 'acu' && set.golf && (src === 'remote' || Swing.gyro(src));
  const soft = v => 12 * Math.tanh(v / 22);      // a phone twists far more than a club face, so big readings are eased in
  function shot(r) {
    if (G.phase !== 'address' || !scene3) return; endBig(); Input.arm(false); G.phase = 'flight'; G.strokes++; let fire = -1; const cloud = !!(mo.part.curse && mo.part.curse.on); if (G.mode === 'play') { const l = Board.LEVELS.indexOf(set.level); G.easiest = Math.min(G.easiest, l); G.eased = Math.min(G.eased, l); } V.last = r; V.ready = false; const L = LV(), h = L.show; let p, st, cu, k = { v: 1, loft: 1, spin: 1, side: 0, name: '' };
    if (r.putt) { p = r.pace = pace(r); if (r.stroke) p **= 1 - L.pull; st = soft(r.face + Math.sign(r.addr || 0) * Math.max(0, Math.abs(r.addr || 0) - 3)) * h * .4; cu = 0; G.putts++; if (classic()) Input.hits([160]); else Input.steps(Feel.PUTT); calm(); snd.putt(p); }
    else { G.lastPower = r.power; G.lastSrc = r.src; p = clamp((r.power * (cal().gain[r.src] || 1)) ** .85, Math.min(.12, G.need * .6), 1.08); if (golf(r.src) && r.rate) p = clamp(Math.max(r.power * (cal().gain[r.src] || 1), r.rate * (set.speedK[r.src === 'pad' ? 'pad' : 'motion'] || 1) / FULL), .03, 1.1); if (G.need < .97) p = p + (G.need - p) * L.pull; if (r.turn != null) { const hard = G.lie === 3 ? 1.35 : G.lie === 0 ? (G.lp < .8 ? 1.3 : 1.12) : G.lie === 5 ? .85 : 1; k = Swing.flight(r, { show: h, strike: L.strike * hard }, V.left); st = k.start; cu = k.curve; k.side = 0; } else { const fc = soft(r.face), pa = soft(r.path); st = (fc * .8 + pa * .2) * h * L.hand; cu = (fc - pa) * 1.4 * h * L.hand; k = strike(r); for (const q of ['v', 'loft', 'spin']) k[q] = 1 + (k[q] - 1) * h; k.side *= h; } if (G.mode === 'train' && G.drill === 'half') p = Math.min(p, .75); p *= k.v; cu += k.side; if (G.lie === 0 && G.lp < .8) cu += (V.left ? 5 : -5) * L.strike; strikeFeel(k.name); if (k.name) snd.poor(k.name, p); else snd.hit(p); }
    V.face = r.turn == null ? null : { a: r.turn * (V.left ? -1 : 1), at: true, name: k.shape };
    r.pw = p; G.from = { x: G.ball.x, z: G.ball.z }; G.live = newBall(p, st, cu, k.loft, k.spin); if (mw()) { G.live.live = true; $('#bChip').hidden = true; } if (live()) match.swing(swingOf(r, G.live)); if (G.mode === 'play') Replay.start({ from: { ...G.ball, y: scene3.height(G.ball.x, G.ball.z) }, club: G.club, aim: G.aim, left: V.left, me: G.me, name: me() ? me().name : '', course: scene3.id, n: scene3.n, holeName: holeName(), title: info(scene3.id).title, stroke: G.strokes, mt: mw() ? mw().t : 0, score: r.putt ? 0 : r.score, bt: r.bt, dt: r.dt, top: r.topTh }); G.live.acc = 0; G.contact = k.name; G.live.lip = 0; swungAt = 0; man.userData.swing(); caddie.hit(); G.shape = k.shape || (Math.abs(st) < 1.2 && Math.abs(cu) < 4 ? 'Straight' : cu > 4 ? 'Fades right' : cu < -4 ? 'Draws left' : st > 0 ? 'Pushed right' : 'Pulled left'); r.mark = r.putt ? 0 : Swing.pure(r); r.b0 = { vx: G.live.vx, vy: G.live.vy, vz: G.live.vz, ax: G.live.ax, ay: G.live.ay, az: G.live.az }; const beast = !r.putt && !mw() && mo.part.wild && !mo.part.wild.broken ? mo.part.wild.call(G, r, V.left) : null;      // one big effect for each shot: the fire stays home when an animal comes
    if (!r.putt && !beast && !k.name && r.score >= 82 && G.club.carry * p > 90) ult.drive(fire = clamp((r.score - 82) / 14, 0, 1), G.ball, k.shape ? k.shape === 'Draw' : (V.left ? cu : -cu) > 4 && Math.abs(cu) < 10);
    G.flyT = 0; G.teed = G.tee; G.tee = false; dots.visible = ring.visible = false; trail.visible = !r.putt; trailC = 0;
    if (!r.putt) { G.swings.push(r.score); if (earns() && !mw()) Badges.swing({ score: r.score, level: set.level }); if (!me() || !G.me) { const x = [Date.now(), r.score, Math.round(r.ratio * 10) / 10, r.src], raw = (G.mode === 'train' ? G.drill === 'full' : G.need >= .8) && Plan.detail(r, V.left); if (raw) x.push(raw); G.log.push(x); if (G.mode === 'train' && Plan.swing(x)) toast('New way of swinging, so the ten start again'); } G.log = G.log.slice(-200); store.set('log', G.log); } toldShot(r, fire, cloud, beast); show(r);
    if (link && G.mode !== 'control') link.emit('ctx', { busy: true, fly: true, fast: !!G.fast }).catch(() => { });
    near0 = nearHit(r); hitAt = performance.now(); sizeArc(); if (!$('#card').hidden && innerHeight <= 600) $('#panel').scrollTop = $('#card').offsetTop - 8 - $('#ff').offsetHeight;
  }
  /* what the club did to the ball: a clean arc flies as it should, a poor one is hit fat, thin or off the toe or heel */
  function strike(r) {
    const L = LV(), hard = G.lie === 3 ? 1.35 : G.lie === 0 ? (G.lp < .8 ? 1.3 : 1.12) : G.lie === 5 ? .85 : 1, m = clamp((80 - r.score) / 55, 0, 1) * L.strike * hard, a = r.parts, s = V.left ? -1 : 1;
    if (m < .1) return { v: 1, loft: 1, spin: 1, side: 0, name: '' }; const e = Math.min(1, m), out = Math.min(a.plane, a.match), low = Math.min(a.tempo, a.release, out);
    if (m > 1.02) return { v: .42, loft: .16, spin: .25, side: 0, name: 'Topped it' };
    if (low === a.release) return { v: 1 - .5 * e, loft: 1.12, spin: .7, side: 0, name: 'Hit it fat' };
    if (low === a.tempo) return r.ratio < 3 ? { v: 1 - .14 * e, loft: 1 - .62 * e, spin: .55, side: 0, name: 'Hit it thin' } : { v: 1 - .42 * e, loft: 1.1, spin: .75, side: 0, name: 'Hit it fat' };
    return r.over > 0 ? { v: 1 - .3 * e, loft: .95, spin: .85, side: 13 * e * s, name: 'Off the heel' } : { v: 1 - .3 * e, loft: 1, spin: .85, side: -13 * e * s, name: 'Off the toe' };
  }
  /* the lie you find: the same spot always gives the same one */
  function lieAt(b, lie) {
    const S = P.SURF[lie]; if (G.plug && lie === 3) return ['Plugged in sand', .5]; if (lie || set.level === 'easy' || G.mode !== 'play') return [S.name, S.p]; if (scene3.bushes(b.x, b.z)) return ['In the bushes', .5];
    let near = false; for (let i = 0; i < 8; i++) { const q = scene3.surface(b.x + 4 * Math.cos(i * .785), b.z + 4 * Math.sin(i * .785)); if (q === 1 || q === 2 || q === 5) near = true; } if (near) return ['Light rough', .92];
    const q = Math.abs(Math.sin(b.x * 12.9898 + b.z * 78.233) * 43758.5453) % 1; return q < (scene3.off(b.x, b.z) > 34 ? .6 : .3) ? ['Deep rough', .68] : ['Rough', .84];
  }
  /* repeatability: how closely this downswing follows your previous five, in the same units as the arc */
  let past = []; function repeat(r) {
    const d = r.trace.slice(r.split), key = r.src + (G.mode === 'train' ? G.drill : ''), line = []; for (let th = 20; th <= 120; th += 20) { let v = null; for (let i = 1; i < d.length; i++) if ((d[i - 1][0] - th) * (d[i][0] - th) <= 0) { v = d[i][1]; break; } line.push(v); }
    const old = past.filter(p => p.key === key).slice(-5); past.push({ key, line }); past = past.slice(-40); if (old.length < 2) return null; let s = 0, n = 0; line.forEach((v, i) => { const o = old.map(p => p.line[i]).filter(x => x != null); if (v == null || !o.length) return; s += (v - o.reduce((a, b) => a + b, 0) / o.length) ** 2; n++; }); return n ? Math.sqrt(s / n) : null;
  }
  /* club head speed for motion swings, in both units */
  function speedOf(r, club = G.club) { if (r.rate == null || r.putt || club.putt) return null; const raw = Swing.headSpeed(r.rate, club.id) * 2.23694, k = set.speedK[r.src === 'pad' ? 'pad' : 'motion'] || 1, m = raw * k; return { raw, mph: Math.round(m), kmh: Math.round(m * 1.609344), more: !!r.clip, text: `${r.clip ? 'over ' : ''}${Math.round(m)} mph (${Math.round(m * 1.609344)} km/h)`, say: m >= 19.5 && m < 150.5 ? `${Math.round(m)} miles an hour.` : '' }; }
  const bar = (n, v, t) => `<span>${n}</span><i class="${v > 72 ? '' : v > 40 ? 'mid' : 'low'}"><u style="width:${Math.max(4, v)}%"></u></i><b>${t}</b>`;
  function show(r) {
    const c = $('#card'), [t, d] = r.tip; if (r.putt) { c.hidden = true; const q = r.pace || 1, w = Math.round(Math.abs(q - 1) * 100), a = Math.round(Math.abs(r.face)); hint(r.stroke ? (w < 9 ? 'Good pace' : `Hit ${w}% too ${q > 1 ? 'hard' : 'soft'}`) + (a > 4 ? `, face ${a}° ${(r.face > 0) !== V.left ? 'open' : 'shut'}` : '') : t); return; }
    const train = G.mode !== 'play', club = G.mode === 'control'; const word = Coach.line(G.contact && r.src !== 'remote' ? G.contact : r.score >= 92 ? 'top' : /^Good swing/.test(t) ? 'good' : t) || Coach.line('good'), sp = speedOf(r); if (sp) G.lastSpeed = { raw: sp.raw, src: r.src === 'pad' ? 'pad' : 'motion' }; hint(train ? '' : `${sp ? `${sp.text}. ` : ''}${r.score}/100. ${word}`); const tone = r.score >= 80 ? 'hi' : r.score >= 55 ? 'mid' : 'lo'; if (!train) { $('#state').innerHTML = `<span class="res"><span><b class="${tone}">${r.score}<small>/100</small></b> ${sp ? `<em>${sp.text}</em>` : ''}</span> <span>${esc(word)}</span></span>`; c.hidden = true; say(word); return; }
    const rep = repeat(r), l = G.log.slice(-30), avg = a => Math.round(a.reduce((q, x) => q + x[1], 0) / a.length); const deg = v => (Math.abs(v) < 1 ? 'square' : Math.abs(v).toFixed(0) + '° ' + (v > 0 ? 'right' : 'left'));
    c.innerHTML = `<div class="hd"><div class="big ${tone}">${r.score}${sp ? `<small>${sp.mph} mph</small>` : ''}</div><div><h3>${esc(t)}</h3><p>${esc(d)}</p><p class="coach">${Coach.name}: ${esc(word)}</p></div></div>${sp ? `<div class="spd"><b>${sp.more ? '<small>over</small> ' : ''}${sp.mph}</b><span>mph club speed, ${esc(G.club.name.toLowerCase())}<br>${sp.kmh} km/h</span><i>Sensor read ${Math.round(r.rate).toLocaleString('en')}°/s${sp.more ? ', its limit' : ''}</i></div>` : ''}<div class="bars">${bar('On the arc', r.parts.plane, r.rms.toFixed(0) + (Swing.gyro(r.src) ? '° off' : ' off'))}${bar('Down matches back', r.parts.match, Math.abs(r.over).toFixed(0) + (r.over > 0 ? ' out' : ' in'))}${bar('Tempo', r.parts.tempo, r.ratio.toFixed(1) + ' to 1')}${r.turn == null ? '' : bar('Face at the ball', r.parts.face, Math.abs(r.turn) < 3 ? 'square' : `${Math.round(Math.abs(r.turn))}° ${(r.turn > 0) !== V.left ? 'open' : 'shut'}`) + bar('Strike', r.parts.low, Math.abs(r.z) < 4 ? 'clean' : r.z < 0 ? 'low, heavy' : 'high, thin')}${bar('Speed at the ball', r.parts.release, Math.round(100 - clamp(r.release, 0, 1) * 100) + '%')}${rep == null ? '' : bar('Repeats your last swings', 100 * clamp(1 - (rep - 2) / 16, 0, 1), 'within ' + Math.max(1, Math.round(rep)) + (Swing.gyro(r.src) ? '°' : ''))}</div>
      <div class="facts"><span>Path <b>${deg(r.path)}</b></span>${r.turn == null ? `<span>Face <b>${deg(r.face)}</b>${r.measured ? '' : ' (est.)'}</span>` : ''}<span>Back <b>${r.bt.toFixed(2)} s</b></span><span>Down <b>${r.dt.toFixed(2)} s</b></span>${r.src === 'camera' ? `<span>Head sway <b>${Math.round(Input.sway * 100)}%</b> of torso</span>` : ''}<span id="fly"></span></div>
      ${l.length > 2 ? `<svg class="trend" viewBox="0 0 300 54" preserveAspectRatio="none">${l.map((x, i) => `<rect x="${i * 10 + 1}" y="${52 - x[1] * .5}" width="8" height="${x[1] * .5}" rx="2" fill="${i === l.length - 1 ? '#d8202c' : '#a9c99a'}"/>`).join('')}</svg><div class="facts"><span>Last ${Math.min(10, l.length)} average <b>${avg(l.slice(-10))}</b></span><span>Best <b>${Math.max(...G.log.map(x => x[1]))}</b></span><span>Swings <b>${G.log.length}</b></span></div>` : ''}${train && !club ? Plan.line(G.log, r.src) : ''}`;
    c.hidden = false; sizeArc(); if (!club) say([word, `${r.score}.`, sp && sp.say]);      // as the club of a big screen, only the big screen talks
  }
  /* out of the sand and stone dead by the pin: a move of its own, then on with the game */
  function breakout(b, then) {
    if (G.mode !== 'play' || G.club.putt || ult.level === 'off' || b.done === 'water' || b.done === 'out' || scene3.surface(G.from.x, G.from.z) !== 3 || scene3.surface(b.x, b.z) !== 2 || dist(b, scene3.pin) > 3) return false;
    ult.play('bunker', { pin: scene3.pin, ball: G.from, end: { x: b.x, z: b.z }, mark: ballM, golfer: man, shade: manShade, left: V.left, aim: G.aim, height: scene3.height }, then); toldBig('bunker'); return true;
  }
  /* training: a new ball on the tee. The drill of the plan (js/plan.js) moves on here */
  function teeUp() {
    if (G.mode !== 'train' || planned) return; G.ball = { x: scene3.tee.x, z: scene3.tee.z, y: scene3.tee.y }; G.tee = true; G.strokes = 0; const cl = G.club, a = G.aim, tg = G.target; stance(true); G.club = cl; G.aim = a; G.target = tg; stance(); eye.copy(eyeT); look.copy(lookT);
    if (!Plan.run) return; const d = Plan.mode(), was = G.drill; if (Plan.over() && !dlg.open) { const q = Plan.finish(G.log); drill('full'); runStrip(); return plan(q); }
    runStrip(); drill(d, d === was); if (d !== was) { stance(); if (d === 'full') toast('Now full swings. These are measured'); }
  }
  /* the caddie has a feeling about it. Answers with the extra time it would like. An ultimate move comes first, so then it asks for none */
  const opine = (b, k = '') => { const over = G.strokes - scene3.hole.par, l = V.last || {}, ms = G.mode === 'play' ? caddie.see({ k, over, ball: { x: b.x, y: scene3.height(b.x, b.z), z: b.z }, putt: !!G.club.putt, contact: G.contact, score: l.score }) : 0; return k === 'cup' && ult.level !== 'off' && ult.rank(G.strokes, scene3.hole.par) ? 0 : ms; };
  function settle(b) {
    if (mw()) return settleMini(b);
    const pin = scene3.pin, carry = b.carry ? dist(G.from, b.carry) : 0, total = dist(G.from, b); let msg = '', wait = 1500, mood = ''; Replay.end({ done: b.done, was: dist(G.from, pin), togo: dist(b, pin), far: total, lie: scene3.surface(b.x, b.z) });
    if (G.mode === 'play' && earns()) Badges.ball({ n: G.strokes, par: scene3.hole.par, tee: !!G.teed, putt: !!G.club.putt, from: dist(G.from, pin), left: dist(b, pin), far: total, lie: scene3.surface(G.from.x, G.from.z), end: b.done, level: set.level });
    if (G.mode === 'train') { const f = $('#fly'); if (f) f.innerHTML = `${G.contact ? `${G.contact}. ` : ''}Ball <b>${Math.round(b.done === 'water' ? carry : total)} m, ${G.shape.toLowerCase()}</b>`; G.phase = 'wait'; G.timer = setTimeout(teeUp, Input.mode === 'camera' ? 4500 : 1100); return; }
    if (G.pin && b.done !== 'cup') return pinBall(b);
    if (b.done === 'cup') { G.phase = 'wait'; snd.cup(); if (G.mode === 'play' && (G.club.putt && stage('dragon', { from: G.from, pin }, won) || G.strokes > 1 && scene3.surface(G.from.x, G.from.z) !== 2 && stage('cyclone', { from: G.from }, won))) return; G.timer = setTimeout(won, 700 + opine(b, 'cup')); return; }
    if (b.done === 'water') { snd.splash(); snd.groan(); msg = 'In the water. +1 penalty'; G.strokes++; G.pens++; G.wet++; const f = b.dry || G.from; G.ball = { x: f.x, z: f.z }; }
    else if (b.done === 'out') { snd.no(); snd.groan(); msg = 'Out of bounds. +1, and play it again'; G.strokes++; G.pens++; G.ball = { x: G.from.x, z: G.from.z }; G.tee = !!G.teed; }
    else { G.ball = scene3.clear({ x: b.x, z: b.z }); const d = dist(G.ball, pin); if (d < LV().gimme) { G.strokes++; G.putts++; toast('Tap-in given'); snd.cup(); G.phase = 'wait'; if (breakout(b, () => ult.rank(G.strokes, scene3.hole.par) === 'par' ? holed() : won())) return; G.timer = setTimeout(won, 900 + opine(b, 'cup')); return; } const where = scene3.surface(b.x, b.z); G.plug = where === 3 && set.level !== 'easy' && b.steep && Math.random() < .4; if (!G.club.putt) { const l = where === 5 ? P.SURF[5].name : lieAt(G.ball, where)[0]; msg = `${G.contact ? G.contact + '. ' : ''}${Math.round(total)} m, ${b.tree === 'house' ? 'hit a house' : b.tree ? 'hit a tree' : G.shape.toLowerCase()}`; if (where === 3 || where === 0) { msg += `. ${l}`; if (where === 3 || /Deep|bushes/.test(l)) snd.groan(); } wait = 2000; } else if (b.lip) msg = 'Lipped out!'; else if (d > 1.2) msg = `${d.toFixed(1)} m left`; }
    { const q = dist(G.ball, pin), lie = scene3.surface(G.ball.x, G.ball.z), past = dist(G.from, b) - dist(G.from, pin), near = dist(G.from, pin), k = b.done === 'water' ? 'water' : b.done === 'out' ? 'out' : G.club.putt ? b.lip ? 'lip' : q > 1 ? past < 0 ? 'short' : 'long' : set.level === 'acu' ? 'miss' : '' : b.tree ? 'tree' : lie === 3 ? 'sand' : lie === 0 && lieAt(G.ball, 0)[1] < .8 ? 'deep' : lie === 2 && q < 4 ? 'stiff' : ''; if (k) { const w = Coach.line(k, k === 'water' && G.wet > 1 ? 'water2' : k !== 'miss' && k !== 'lip' && k !== 'short' && k !== 'long' ? '' : G.putts === 3 ? 'three' : k === 'miss' && near < 1.6 ? 'metre' : ''); say(w); hint(w); } mood = k; }
    G.ball.y = scene3.height(G.ball.x, G.ball.z); if (msg) toast(msg); G.phase = 'wait'; if (live()) match.shot({ h: G.hole, k: G.strokes, x: Math.round(G.ball.x * 10) / 10, z: Math.round(G.ball.z * 10) / 10 });
    if (G.strokes >= scene3.hole.par + 6) { toast('Picked up'); G.timer = setTimeout(holed, wait + opine(G.ball, mood)); return; }
    if (breakout(b, next)) return;
    if (b.done === 'water' && mo.part.grave && mo.part.grave.play({ x: b.x, z: b.z, from: G.from, scene3 }, next)) return toldBig('grave'); if (b.done === 'out' && (Math.random() < .5 && stage('caddie', { x: b.x, z: b.z }, next) || stage('heist', { x: b.x, z: b.z }, next) || stage('caddie', { x: b.x, z: b.z }, next))) return; G.timer = setTimeout(next, wait + opine(G.ball, mood));
  }
  /* ---------- playing together ---------- */
  /* score cards: portraits, the cup for a winner and the standings */
  const pm = v => v === 0 ? 'E' : v > 0 ? '+' + v : '\u2212' + -v, spell = v => v === 0 ? 'level par' : v > 0 ? `${v} over par` : `${-v} under par`, vsN = v => `<span aria-label="${spell(v)}">(${pm(v)})</span>`;
  const face = p => Face.wrap(Face.svg(Wardrobe.kit(p.fit, p.i, p.who), p.who, p.i, LOOK[p.i][2]), LOOK[p.i][2]), CUP = '<svg class="cup" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v7a5 5 0 0 1-10 0zM7 5H3.500c0 3.500 1.500 5 4 5M17 5h3.500c0 3.500-1.500 5-4 5M12 15v3.500M8 21h8M9 21c0-1.700 1-2.500 3-2.500s3 .8 3 2.500"/></svg>';
  const ranks = (l, last) => `<div class="rk"><div class="rk-h" aria-hidden="true"><span>${last ? 'Leaderboard' : 'So far'}</span><b>Score</b><em>To par</em></div><ol class="rank">${l.map(p => `<li>${face(p)}<span>${tag(p)}</span><b>${p.scores.reduce((a, q) => a + q.n, 0)}</b><em aria-label="${spell(total(p))}"${total(p) < 0 ? ' class="un"' : ''}>${pm(total(p))}</em></li>`).join('')}</ol></div>`;
  /* under par gets a ring, over par a square; two or more are filled in */
  const markOf = s => { const d = s.n - s.par; return d <= -2 ? 'r2' : d === -1 ? 'r1' : d === 1 ? 's1' : d >= 2 ? 's2' : ''; };
  const tag = p => esc(p.name), total = p => p.scores.reduce((a, s) => a + s.n - s.par, 0), vsPar = v => v === 0 ? 'level' : v > 0 ? `${v} over` : `${-v} under`;
  const nineRow = () => { const l = nines(), k = nine(), on = v => `class="${v ? 'on' : ''}" aria-pressed="${!!v}"`, q = l[k], w = l[(k + 1) % l.length], c = info(set.course), n = f => (q[f] || c[f]) + (long() ? w[f] || c[f] : 0), one = l.length < 2;
    return `<div class="set">Holes <div><button data-a="long" data-v="0" ${on(!long())}>9</button><button data-a="long" data-v="1" ${on(long())}>18</button></div></div>${one ? '' : `<div class="set">${long() ? 'Start on' : 'Which nine'} <div>${l.map((x, i) => `<button data-a="nine" data-v="${i}" ${on(i === k)}>${esc(x.name)}</button>`).join('')}</div></div>`}<p id="nineN">${one ? long() ? 'The same nine twice' : '9 holes' : `${esc(q.name)}${long() ? ` then ${esc(w.name)}` : ''}`}: par ${n('par')}, ${n('len').toLocaleString('en')} m.</p><p class="su-l${long() ? ' yes' : ''}">${long() ? 'This round counts for the leaderboard.' : 'Only 18-hole rounds go on the leaderboard.'}</p>`; };
  /* the tournament has nothing to choose: the same holes and the same forgiveness for everyone */
  const cupRow = () => { const l = nines(), w = l[1 % l.length], c = info(set.course), n = f => (l[0][f] || c[f]) + (w[f] || c[f]); return `<div class="set">Holes <b>18${l.length < 2 ? ', the same nine twice' : `, ${esc(l[0].name)} then ${esc(w.name)}`}</b></div><div class="set">Swing forgiveness <b>20%</b></div><p id="nineN">Par ${n('par')}, ${n('len').toLocaleString('en')} m.</p><p class="su-l yes">The weekly tournament is the same for everyone. Your score goes on its leaderboard and on the course leaderboard.</p>`; };
  /* the caddie: one cat for everybody. It only looks on, so it can change at any time (js/caddie.js) */
  /* the best three of the month (js/champion.js): a coat and a crown for the caddie and a ball trail in gold, silver or bronze, on the winner's own device. Both can be switched off */
  const cats = () => CatFace.row(set.cat, { tv: Real.tv, fits: CatWear.mine, gold: set.gold ? Champ.rank() : 0, prize: set.cat !== 'none' && Champ.COAT[Champ.rank()] }), prize = () => { caddie.gild(set.gold ? Champ.rank() : 0); }; Object.defineProperty(mo, 'star', { get: () => set.star && earns() ? Champ.rank() : 0 }); addEventListener('champ', () => { prize(); setTimeout(remind, 500); }); prize();
  const newCat = v => { set.cat = v; save(); caddie.wear(v, true); if (match) lookOut(); };
  /* the caddie's face on a score card: d strokes against par, over so many holes */
  const pal = (d, holes, ace) => set.cat === 'none' ? '' : `<i class="fin-c">${CatFace.face(set.cat, CatFace.mood(d, holes, ace), set.gold ? Champ.rank() : 0, CatWear.mine[set.cat])}</i>`;
  function who(go) {
    const old = set.players || []; let n = clamp(set.count || 1, 1, NUM.length); const draft = NUM.map((_, i) => ({ name: old[i] && old[i].name || '', hand: i ? old[i] && old[i].hand || 'right' : set.hand, who: i ? old[i] && old[i].who || 'man' : set.who || 'man', fit: i ? old[i] && old[i].fit : set.fit }));
    const read = () => document.querySelectorAll('#who input').forEach((e, i) => { draft[i].name = e.value.trim().slice(0, 12); });
    const title = () => G.pin ? 'Nearest the Pin' : G.mini ? 'Kampung Mini Golf' : cup ? 'Weekly tournament' : 'Match setup', man_ = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.600"/><path d="M5 20c.4-4.300 3-6.500 7-6.500s6.600 2.200 7 6.500"/></svg>', two_ = $('#bLive svg').outerHTML;
    const mode_ = (a, on, svg, t, d) => `<button data-a="${a}" class="md${on ? ' on' : ''}"${a === 'net' ? '' : ` aria-pressed="${on}"`}>${svg}<span><b>${t}</b>${d}</span></button>`, wear = i => `<button class="fit" data-a="fit" data-i="${i}">Clothes</button>`;
    const show = () => sheet(`<div class="su-h"><img src="${pic(cid(), 'a')}" alt=""><h2>${title()}</h2><p>${G.mini ? '' : `<b>${esc(info(cid()).title)}</b>`}${esc(info(cid()).place)}</p></div><div class="su-b su-cols"><section class="gl"><h3>How many of you?</h3>${mode_('solo', n < 2, man_, 'On my own', 'Just you and the course')}${mode_('pass', n > 1, two_, 'Pass and play', `2 to ${NUM.length} players on this screen`)}${G.pin || G.mini || cup ? '' : mode_('net', false, '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c5 5.500 5 11.500 0 17M12 3.500c-5 5.500-5 11.500 0 17"/></svg>', 'Play online', 'Everyone on their own device')}
      ${n > 1 ? `<div class="set">Players <div>${NUM.map((_, i) => i + 1).filter(i => i > 1).map(i => `<button data-a="n" data-v="${i}" class="${i === n ? 'on' : ''}" aria-pressed="${i === n}">${i}</button>`).join('')}</div></div><p class="nt">${G.pin ? `Hit your ${Pin.N} balls in a row, then pass the phone or controller to the next player.` : 'You take turns on this screen and pass the phone or controller round. Whoever is furthest from the hole plays next.'}</p>` : ''}</section>
      <section class="gl c3"><h3>${n > 1 ? 'Who is playing?' : 'Your golfer'}</h3>${n > 1 ? `<div id="who">${draft.slice(0, n).map((p, i) => `<div class="pl">${face({ ...p, i })}<input maxlength="12" autocomplete="off" aria-label="Name of player ${NUM[i]}" placeholder="Player ${i + 1}" value="${esc(p.name)}"><button data-a="h" data-i="${i}">${p.hand === 'left' ? 'Left' : 'Right'}-handed</button><button data-a="w" data-i="${i}">${People.WHO[p.who]}</button>${wear(i)}</div>`).join('')}</div>` : `<div class="me1">${face({ ...draft[0], i: 0 })}<div role="group" aria-label="Golfer">${Object.entries(People.WHO).map(([k, v]) => `<button data-a="w1" data-v="${k}" class="${k === draft[0].who ? 'on' : ''}" aria-pressed="${k === draft[0].who}">${v}</button>`).join('')}</div>${wear(0)}</div>`}${G.mini ? '' : cats()}</section>
      <section class="gl c2"><h3>Course and rules</h3><img class="cp" src="${pic(cid(), 'a')}" alt=""><div class="cn"><b>${G.mini ? 'Kampung Mini Golf' : esc(info(cid()).title)}</b>${esc(info(cid()).place)}</div>${G.pin ? `<p class="pin-r">${Pin.RULE}</p>${pinRow()}` : G.mini ? '<p class="pin-r">Nine tiny holes through one kampung evening. Every hole has a trick and all but one a shortcut. Putt your way round, and chip from the gold mats on holes 6, 7 and 9.</p>' : ''}${cup ? cupRow() : `${G.pin || G.mini ? '' : nineRow()}<h3>How strict should it be?</h3><div class="lv" role="group" aria-label="Swing strictness">${Object.entries(LEVEL).map(([k, v]) => `<button data-a="lv" data-v="${k}" class="${k === set.level ? 'on' : ''}" aria-pressed="${k === set.level}"><b>${v.name}</b>${v.text}</button>`).join('')}</div>`}</section></div><div class="su-f"><button class="btn" data-a="x">Back</button><button class="btn hot" data-a="go">Next</button></div>`, {
      lv(b) { set.level = b.dataset.v; save(); level(); b.parentNode.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); if (set.level === 'acu') say(Coach.line('hello')); },
      par3(b) { read(); G.pin.h = +b.dataset.v; draw(); }, nine(b) { read(); set.nine = { ...set.nine, [set.course]: +b.dataset.v }; save(); draw(); }, long(b) { read(); set.long = b.dataset.v === '1'; save(); draw(); },
      solo() { read(); n = 1; draw(); }, pass() { read(); if (n < 2) n = Math.max(2, set.count || 2); draw(); }, net() { read(); dlg.close(); $('#bLive').click(); },
      n(b) { read(); n = +b.dataset.v; draw(); }, h(b) { read(); const p = draft[+b.dataset.i]; p.hand = p.hand === 'left' ? 'right' : 'left'; draw(); }, w(b) { read(); const p = draft[+b.dataset.i], k = Object.keys(People.WHO); p.who = k[(k.indexOf(p.who) + 1) % k.length]; draw(); }, w1(b) { draft[0].who = b.dataset.v; draw(); }, fit(b) { read(); const i = +b.dataset.i; dressUp(i, draft[i], draw); }, cw() { read(); dressCat(draw); }, cat(b) { read(); newCat(b.dataset.v); draw(); }, gold(b) { read(); set.gold = b.dataset.v === '1'; save(); prize(); draw(); const q = dlg.querySelector('.cats-au'); if (q) q.focus({ preventScroll: true }); }, x: () => dlg.close(),
      go() {
        read(); set.count = n; set.who = draft[0].who; if (n > 1) { set.hand = draft[0].hand; const keepCal = i => old[i] && old[i].cal && old[i].name === draft[i].name ? old[i].cal : { gain: {}, base: {} }; set.players = draft.map((p, i) => i < n ? { ...p, cal: i ? keepCal(i) : null } : old[i] || p); }
        G.ps = n > 1 ? set.players.slice(0, n).map((p, i) => ({ i, name: p.name || `Player ${i + 1}`, hand: p.hand, who: p.who, fit: p.fit, cal: p.cal, scores: [], swings: [] })) : []; G.me = 0; hand(); man.userData.player(0); save(); dlg.close(); go();
      }
    }), draw = () => { const f = document.activeElement, q = f && f.dataset.a && dlg.contains(f) && ['a', 'v', 'i'].filter(k => f.dataset[k]).map(k => `[data-${k}="${f.dataset[k]}"]`).join(''), y = dlg.scrollTop; show(); dlg.scrollTop = y; const e = q && dlg.querySelector(q); if (e) e.focus({ preventScroll: true }); }; draw();
  }
  function next() {
    if (!me()) return stance(true); keep(); const left = G.order.filter(p => !p.done); if (!left.length) return board();
    const p = left.find(p => !p.strokes) || left.slice().sort((a, b) => dist(b.ball, scene3.pin) - dist(a.ball, scene3.pin))[0]; p === me() ? stance(true) : handOver(p);
  }
  /* hand over: nothing listens for a swing until the next player says they are ready */
  function handOver(p) {
    take(p); hand(); man.userData.player(p.i); ballM.material.color.set(LOOK[p.i][0]); V.last = null; G.handing = true; stance(true); G.handing = false; mates(); Input.arm(false); G.phase = 'wait'; G.live = null; say(`Player ${NUM[p.i]}. You're up.`);
    const go = () => { dlg.close(); const m = Input.mode; (m === 'motion' || m === 'pad') && !tuned(m) ? practise(() => stance(true)) : stance(true); herald(); };
    if (G.pin) return pinUp(p, go);
    sheet(`<h2><i class="chip" style="background:${LOOK[p.i][2]}"></i>${tag(p)}, you're up</h2><p>${holeName()}, par ${scene3.hole.par}. Stroke ${p.strokes + 1}, ${Math.round(dist(p.ball, scene3.pin))} m to go.</p><table class="sc">${G.ps.map(q => `<tr${q === p ? ' class="on"' : ''}><td><i class="chip" style="background:${LOOK[q.i][2]}"></i>${tag(q)}</td><td>${q.done ? `in for ${q.scores[q.scores.length - 1].n}` : q.strokes ? `${q.strokes} played` : 'on the tee'}</td><td><b>${vsPar(total(q))}</b></td></tr>`).join('')}</table><div class="row"><button class="btn hot wide" data-a="next">Take my shot</button></div>`, { next: go }, true);
  }
  function board() {
    if (mw()) return boardMini();
    const last = G.hole >= G.route.length - 1, sum = p => p.scores.reduce((a, s) => a + s.n, 0), rank = G.ps.slice().sort((a, b) => sum(a) - sum(b)), tie = sum(rank[0]) === sum(rank[1]), top = rank[0];
    if (last && party(total(top), board)) return;
    if (last && !tie && top === G.ps[0]) Badges.beat({ way: 'here', players: G.ps.length, level: counts() });
    if (last) say(tie ? 'All square. Go again.' : `Player ${NUM[top.i]} wins.`);
    sheet(`<div class="fin${last ? ' good win' : ''}"><div>${last && tie ? '' : face(top)}${pal(total(top), top.scores.length)}<h2 tabindex="-1" autofocus>${last ? CUP : ''}${last ? tie ? 'All square' : `${tag(top)} wins!` : `After ${G.hole + 1} hole${G.hole ? 's' : ''}`}</h2><p>${esc(info(scene3.id).title)}${nineName()}, ${LEVEL[counts()].name}</p></div><div class="sum"><b>${sum(top)}</b>${vsN(total(top))}</div></div>${ranks(rank, last)}${papers(rank)}${Replay.button(last)}${last ? nameBox() : ''}${last ? Handicap.strip(me() ? G.ps[0].name : '') : ''}${Badges.strip()}<div class="row end">${last ? SHARE : ''}<button class="btn hot" data-a="next">${last ? endWord() : 'Next hole'}</button></div>`, { post: postNames, share: shareRound, replay: () => Replay.open(last), next() { if (last && adds()) return postNames(); if (last && !leave()) return; dlg.close(); if (last) home(); else { G.hole++; startHole(); } } }, true);
  }
  /* ---------- Nearest the Pin (js/pin.js) ---------- */
  /* G.pin: the hole and every ball so far, one list for each player. The wind is picked once for the hole, so it is the same for everybody */
  const par3s = (id = set.course) => info(id).holes.flatMap((h, i) => h[0] === 3 ? [i] : []), pinI = () => me() ? G.me : 0, pinL = () => G.pin.balls[pinI()] || (G.pin.balls[pinI()] = []);
  const par3Name = i => { const q = nines().find(q => i >= q.from && i < q.from + q.n), d = raw[set.course], no = d && d.holes[i].no || i - q.from + 1; return /9$/.test(q.name || '9') ? `Hole ${no}` : `${q.name} ${no}`; };
  const pinRow = () => `<h3>Which hole?</h3><div class="pin-h" role="group" aria-label="Which hole">${par3s().map(i => `<button data-a="par3" data-v="${i}" class="${i === G.pin.h ? 'on' : ''}" aria-pressed="${i === G.pin.h}"><b>${esc(par3Name(i))}</b>${info(set.course).holes[i][1]} m</button>`).join('')}</div>`;
  /* the balls already hit stay where they stopped, and the closest one carries its distance */
  const pinM = []; function pinMarks() {
    for (const o of pinM) { scene.remove(o); if (o.material.map) o.material.map.dispose(); o.material.dispose(); if (!o.isSprite) o.geometry.dispose(); } pinM.length = 0; if (!G.pin || !scene3) return; let top = null;
    G.pin.balls.forEach((l, i) => l.forEach(b => {
      if (!top || b.m < top.b.m) top = { b, i }; if (b.end === 'cup' || b.end === 'water' || b.end === 'out') return; const c = me() ? LOOK[i][0] : '#ffe14d', q = new T.Mesh(new T.SphereGeometry(.09, 12, 8), new T.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: .35 })); q.position.set(b.x, scene3.height(b.x, b.z) + .09, b.z); pinM.push(q);
    }));
    if (top && top.b.m < Pin.CAP) { const p = me() && G.ps[top.i], s = nameTag(`${p ? p.name + ' ' : ''}${Pin.m(top.b.m)} m`, p ? LOOK[p.i][2] : '#0d3b2e'); s.position.set(top.b.x, scene3.height(top.b.x, top.b.z) + .7, top.b.z); pinM.push(s); }
    if (pinM.length) scene.add(...pinM);
  }
  function pinBall(b) {
    const d = dist(b, scene3.pin), l = pinL(), q = { m: Pin.count(b.done, d), end: b.done, x: b.x, z: b.z }, lie = scene3.surface(b.x, b.z), k = b.done === 'water' || b.done === 'out' ? b.done : b.tree ? 'tree' : ''; l.push(q); clearTimeout(G.timer); G.phase = 'wait'; pinMarks(); drawMini();
    if (k === 'water') snd.splash(); if (k === 'out') snd.no(); if (k && k !== 'tree') snd.groan(); if (q.m < 5) snd.claps(q.m < 2 ? 2 : 1); if (k) { const w = Coach.line(k); say(w); hint(w); }
    toast(Pin.say(q)); $('#hVs').textContent = Pin.m(Pin.total(l)); G.timer = setTimeout(pinNext, b.done === 'cup' ? 1500 : 1900 + opine(b, k || (lie === 2 && q.m < 4 ? 'stiff' : '')));
  }
  function pinNext() {
    if (!G.pin || G.mode !== 'play') return; if (pinL().length < Pin.N) {      // a new ball on the tee, with the club and aim this player chose
      const c = G.club, a = G.aim, t = G.target; G.ball = { x: scene3.tee.x, z: scene3.tee.z }; G.ball.y = scene3.height(G.ball.x, G.ball.z); G.tee = true; G.plug = false; G.strokes = G.putts = G.pens = G.wet = 0; stance(true); if (c !== G.club || Math.abs(a - G.aim) > 1e-6) { G.club = c; G.aim = a; G.target = t; stance(); } return;
    }
    const p = me() && G.ps[G.me + 1]; p ? handOver(p) : pinOver();
  }
  function pinUp(p, go) {
    const did = G.ps.filter(q => (G.pin.balls[q.i] || []).length).sort((a, b) => Pin.order(G.pin.balls[a.i], G.pin.balls[b.i])), top = did[0];
    sheet(`<h2><i class="chip" style="background:${LOOK[p.i][2]}"></i>${tag(p)}, you're up</h2><p>${esc(holeName())}, ${Math.round(G.toPin)} m to the pin. ${Pin.N} balls, closest total wins.${top ? ` To beat: ${tag(top)} with <b>${Pin.m(Pin.total(G.pin.balls[top.i]))} m</b>.` : ''}</p>${top ? Pin.table(did.map(pinCard)) : ''}<div class="row"><button class="btn hot wide" data-a="next">Hit my ${Pin.N} balls</button></div>`, { next: go }, true);
  }
  const pinCard = q => ({ name: q.name, color: LOOK[q.i][2], balls: G.pin.balls[q.i] });
  function pinOver() {
    const B = G.pin.balls, ps = me() ? G.ps.slice().sort((a, b) => Pin.order(B[a.i], B[b.i])) : null, l = ps ? B[ps[0].i] : B[0], t = Pin.total(l), even = !!ps && !Pin.order(l, B[ps[1].i]), close = !!ps && !even && t === Pin.total(B[ps[1].i]), key = `${scene3.id}.${scene3.n}.${counts()}`, old = ps ? null : Pin.own(key), better = !ps && old != null && t < old, more = par3s().length > 1;
    if (!ps && (old == null || t < old)) Pin.keep(key, t); clearTimeout(G.timer); G.phase = 'wait'; if (ps || better) snd.claps(2); say(!ps ? Coach.line('end') : even ? 'All square. Go again.' : `Player ${NUM[ps[0].i]} wins.`);
    const again = h => { dlg.close(); G.pin = { h, balls: [] }; G.route = [h]; G.easiest = 9; G.swings = []; Replay.round(); startHole(); };
    sheet(`<div class="fin${ps || better ? ' good' : ''}"><div><h2 tabindex="-1" autofocus>${!ps ? better ? 'New best!' : `${Pin.N} balls done` : even ? 'All square' : `${tag(ps[0])} wins!`}</h2><p>Nearest the Pin. ${esc(holeName())}, ${esc(info(scene3.id).title)}, ${LEVEL[counts()].name}</p></div><div class="sum"><b class="pin-t">${Pin.m(t)}</b><span>metres in total</span></div></div>${Pin.table(ps ? ps.map(pinCard) : [{ name: 'You', balls: l }])}<p>${ps ? close ? 'Level on metres, so the single closest ball wins it.' : '' : `Closest ball ${Pin.m(Pin.best(l))} m. ${old == null ? 'This is your first total here, so it is the one to beat.' : better ? `Your old best here was ${Pin.m(old)} m.` : `Your best here is ${Pin.m(old)} m.`}`}</p>${Replay.button(true)}${Badges.strip()}<div class="row"><button class="btn hot wide" data-a="again">Play again</button>${more ? '<button class="btn wide" data-a="other">Another hole</button>' : ''}<button class="btn wide" data-a="next">Finish</button></div>`, { replay: () => Replay.open(true), again: () => again(scene3.n), other() { const h = par3s(scene3.id); again(h[(h.indexOf(scene3.n) + 1) % h.length]); }, next() { dlg.close(); home(); } }, true);
  }
  /* a card like the paper one: holes across, nine to a row. A ring is under par, a square is over */
  function paper(scores, n) {
    const cls = markOf, sum = (l, k) => l.reduce((a, s) => a + (s[k] || 0), 0), rows = [];
    for (let f = 0; f < n; f += 9) { const l = scores.slice(f, f + 9), at = Array.from({ length: Math.min(9, n - f) }, (_, i) => i), tr = (t, k, w) => `<tr${w ? ` class="${w}"` : ''}><th scope="row">${t}</th>${at.map(i => `<td>${l[i] ? k === 'n' ? `<b class="${cls(l[i])}">${l[i].n}</b>` : l[i][k] || (k === 'pens' ? '' : 0) : ''}</td>`).join('')}<td>${l.length ? sum(l, k) : ''}</td></tr>`;
      rows.push(`<table class="paper"><tr><th scope="row">Hole</th>${at.map(i => `<th scope="col">${f + i + 1}</th>`).join('')}<th scope="col">Total</th></tr>${tr('Par', 'par')}${tr('You', 'n', 'you')}${tr('Putts', 'putts')}${sum(l, 'pens') ? tr('Penalty', 'pens') : ''}</table>`); if (!scores[f + 9]) break; }
    return rows.join('');
  }
  /* the same card for several players: one line each, nine holes to a table */
  function papers(ps) {
    const add = (l, k) => l.reduce((a, s) => a + s[k], 0), n = ps[0].scores.length, out = [];
    for (let f = 0; f < n; f += 9) { const cut = p => p.scores.slice(f, f + 9), par = cut(ps[0]), pad = '<td></td>'.repeat(9 - par.length);
      out.push(`<table class="paper many"><tr><th scope="row">Hole</th>${par.map((s, i) => `<th scope="col">${f + i + 1}</th>`).join('')}${pad}<th scope="col">Total</th></tr><tr><th scope="row">Par</th>${par.map(s => `<td>${s.par}</td>`).join('')}${pad}<td>${add(par, 'par')}</td></tr>${ps.map(p => `<tr class="you"><th scope="row"><i class="chip" style="background:${LOOK[p.i][2]}"></i>${tag(p)}</th>${cut(p).map(s => `<td><b class="${markOf(s)}">${s.n}</b></td>`).join('')}${pad}<td>${add(cut(p), 'n')}</td></tr>`).join('')}</table>`); }
    return out.join('');
  }
  /* par or better sets off the ultimate move first, then the score */
  /* three good holes in a row bring the champions' crown instead of the usual par or birdie */
  function won() { let k = G.mode === 'play' && ult.rank(G.strokes, scene3.hole.par); if (!k) return holed(); if ((k === 'par' || k === 'birdie') && Mark.three((me() || G).scores, G.strokes, scene3.hole.par)) k = 'crown'; if (ult.level === 'off') toldBig(k); else setTimeout(() => toldBig(k)); ult.play(k, { pin: scene3.pin, ball: G.from, golfer: man, shade: manShade, left: V.left, aim: G.aim, height: scene3.height }, holed); }
  /* a whole round under par: fireworks over the clubhouse, once, before the final card. v is the score against par */
  /* a short scene of its own from js/n-*.js, before the game goes on */
  function stage(k, c, then) { const p = mo.part[k]; return !!p && !p.broken && p.play({ scene3, man, ballM, shade: manShade, left: V.left, ...c }, then) && (k === 'caddie' || toldBig(k, c.over), true); }
  /* a new personal best on this course: the kites, once, before the fireworks and the final card. A first round has nothing to beat */
  function record(n, go) { const f = mo.part.skybreaker, old = store.get(bestKey(), {})[roundKey()]; if (!f || f.broken || !old || n >= old || G.broke === G.route) return false; G.broke = G.route; return f.play({ scene3, golfer: man, left: V.left, aim: G.aim, hide: [manShade, ballM, shade, trail, dots, ring], score: n }, go) && (toldBig('skybreaker', n), true); }
  function party(v, go) { const f = mo.part.fireworks; if (!f || v >= 0 || G.partied === G.route) return false; G.partied = G.route; return f.play({ scene3, hide: [man, manShade, ballM, shade, trail], score: v }, go) && (toldBig('fireworks', -v), true); }
  /* tell the badges about the hole just added to the card. up: it was given up, not holed */
  const badge = () => { if (earns() && G.scores.length === G.route.length) Handicap.round({ scores: G.scores, level: counts(), course: set.course }); return earns() && Badges.hole({ scores: G.scores, holes: G.route.length, course: set.course, cup: !!G.week, level: counts(), up: G.strokes >= scene3.hole.par + 6, old: me() ? 0 : store.get(bestKey(), {})[roundKey()] }); };
  function holed() {
    if (G.mode !== 'play') return; if (mw()) return holedMini(); if (G.pin) return G.live && pinBall(G.live); if (!(me() && me().done) && G.strokes - scene3.hole.par > 2 && stage('stink', { over: G.strokes - scene3.hole.par, key: [G.route, G.hole, me()] }, holed)) return; if (me()) { const h = scene3.hole, d = G.strokes - h.par, p = me(); if (p.done) return; G.scores.push({ par: h.par, n: G.strokes, len: h.len, putts: G.putts, pens: G.pens }); badge(); keep(); p.done = true; if (d <= 0) snd.claps(-d); toast(`${p.name}: ${G.strokes === 1 ? 'Hole in one!' : ({ '-3': 'Albatross!', '-2': 'Eagle!', '-1': 'Birdie!', 0: 'Par', 1: 'Bogey', 2: 'Double bogey' })[d] || `${d} over par`}`); clearTimeout(G.timer); G.phase = 'wait'; G.timer = setTimeout(next, 1100); return; }
    if (G.duel) return duelDone();
    if (G.scores.length + 1 >= G.route.length && record(G.scores.reduce((a, q) => a + q.n, 0) + G.strokes, holed)) return;
    if (G.scores.length + 1 >= G.route.length && party(G.scores.reduce((a, q) => a + q.n - q.par, 0) + G.strokes - scene3.hole.par, holed)) return;
    const h = scene3.hole, d = G.strokes - h.par; G.scores.push({ par: h.par, n: G.strokes, len: h.len, putts: G.putts, pens: G.pens }); badge(); if (match) matchScore(); const name = G.strokes === 1 ? 'Hole in one!' : ({ '-3': 'Albatross!', '-2': 'Eagle!', '-1': 'Birdie!', 0: 'Par', 1: 'Bogey', 2: 'Double bogey' })[d] || `${d} over par`; if (d <= 0) snd.claps(-d);
    const last = G.scores.length >= G.route.length, tot = G.scores.reduce((a, s) => a + s.n, 0), par = G.scores.reduce((a, s) => a + s.par, 0), v = tot - par, vs = v === 0 ? 'level par' : v > 0 ? `${v} over` : `${-v} under`, av = G.swings.length ? Math.round(G.swings.reduce((a, b) => a + b, 0) / G.swings.length) : null;
    if (last) { const b = store.get(bestKey(), {}); const k = roundKey(); if (!b[k] || tot < b[k]) { b[k] = tot; store.set(bestKey(), b); } }
    say(last ? [tot < 100 ? `${tot} strokes.` : '', v ? `${Math.abs(v)} ${v > 0 ? 'over' : 'under'} par.` : 'Level par.', Coach.line('end')] : G.strokes === 1 ? Coach.line('ace') : [d === 0 ? '' : d > 2 ? `${d} over par.` : name.replace('!', '') + '.', Coach.line(d < 0 ? 'under' : d === 0 ? 'par' : d < 3 ? 'over' : 'bad', d > 2 && Input.mode === 'pad' ? 'bin' : '')]); sheet(`<div class="fin${v < 0 && last || d < 0 && !last ? ' good' : ''}"><div>${last ? pal(v, G.scores.length) : pal(d, 1, G.strokes === 1)}<h2 tabindex="-1" autofocus>${last ? 'Round done' : name}</h2><p>${last ? `${esc(info(scene3.id).title)}${nineName()}, ${LEVEL[counts()].name}` : `${G.strokes} stroke${G.strokes === 1 ? '' : 's'} on a par ${h.par}`}</p></div><div class="sum"><b>${tot}</b>${vsN(v)}</div></div>${match ? '<div id="mt" aria-live="polite"></div>' : ''}${paper(G.scores, G.route.length)}${av != null ? `<p class="avg">Average arc score <b>${av}</b></p>` : ''}${Replay.button(last)}${last ? nameBox() : ''}${last ? Handicap.strip(me() ? G.ps[0].name : '') : ''}${Badges.strip()}${cup || G.match ? '' : '<button class="btn wide" data-a="duel">Challenge a friend to this hole</button>'}<div class="row end">${last ? SHARE : ''}<button class="btn hot" data-a="next">${last ? endWord() : 'Next hole'}</button></div>`, { post: postNames, share: shareRound, replay: () => Replay.open(last), duel: () => dare(), next() { if (last && adds()) return postNames(); if (last && !leave()) return; dlg.close(); if (last) home(); else { G.hole++; startHole(); mates(); } } }, true); if (match) matchCard();
  }

  /* ---------- an online match ---------- */
  /* Everyone plays their own ball on the same holes, each on their own device. js/live.js carries the scores, js/lobby.js draws the waiting room and the standings */
  const holesOf = q => { const l = nines(q.course), k = l[q.nine] ? +q.nine : 0; return (q.long ? [l[k], l[(k + 1) % l.length]] : [l[k]]).flatMap(n => Array.from({ length: n.n }, (_, i) => n.from + i)); };
  const parsOf = q => { const c = info(q.course); return c ? holesOf(q).map(i => c.holes[i][0]) : null; };
  const rivals = () => match.state.players.filter(p => p.id !== match.me && !p.left && p.shot && p.shot.h === G.hole && p.scores.length <= G.hole && Number.isFinite(p.shot.x) && Number.isFinite(p.shot.z)).map(p => ({ id: p.id, i: p.i % LOOK.length, name: p.name, strokes: p.shot.k, ball: { x: p.shot.x, z: p.shot.z } }));
  /* two numbers from 0 to 1 that come out the same on every device for this hole of this match */
  function matchWind(n = G.hole) { let a = (match.state.seed ^ Math.imul(n + 1, 0x9E3779B1)) >>> 0; const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; return [f(), f()]; }
  mo.part.storm.fate = () => match ? matchWind(40) : null;      // one storm for the whole match, or none
  const levelOf = id => { const p = match && match.state.players.find(p => p.id === id); return p && LEVEL[p.level] || LV(); };
  const sfx = k => { audio(); if (k !== 'go') { if (set.sound !== 'off') Music.sting(k); return; } const n = [523, 659, 784, 1047]; n.forEach((f, i) => tone(f, .16, .12, 'triangle', i * .11)); };
  /* the room has started: take its course, holes and level, then ask how to swing */
  function playMatch(r) {
    if (match === r) return; const lev = r.state.free ? (r.state.players.find(p => p.id === r.me) || {}).level : r.state.level; if (!info(r.state.course) || !LEVEL[lev]) return toast('This match needs a newer version. Reload the page.'); quitMatch(); uncup();
    const q = r.state; set.was = { level: set.level, course: set.course, long: !!set.long, nine: { ...set.nine } }; Object.assign(set, { course: q.course, level: lev, long: !!q.long, nine: { ...set.nine, [q.course]: q.nine } }); save(); level(); G.ps = []; hand(); man.userData.player(0);
    match = r; G.match = true; off_ = false; seen = {}; news(true); for (const [k, f] of Object.entries(EV)) r.on(k, f); dressed = ''; lookOut(); fresh_(); tell = Date.now() % 1000; heard(true); swingMatch();
  }
  const swingMatch = () => choose(async () => { await enter('play'); if (match && G.mode === 'home') leaveMatch(); });
  const EV = {
    change() { news(); const l = fresh_(); if (G.mode !== 'play') return; strip(); heard(); crew(l); const k = JSON.stringify(rivals()); if (k !== shown) { shown = k; mates(); if (G.phase === 'address') drawMini(); } if (dlg.open) matchCard(); },
    lost() { off_ = true; toast('Connection lost. Keep playing, your score is kept'); if (dlg.open) matchCard(); }, back() { off_ = false; toast('Back online'); if (dlg.open) matchCard(); }, end() { toast('The match has closed. You can still finish your round'); }
  };
  /* seeing each other swing (js/mates.js): the golfers of the others stand on the course and copy every swing their players make. Each device sends its golfer's looks, and with each shot
     how it was swung and how the ball left, so the same flight can be drawn here */
  let swung = {}, peekBad = 0, peeked = false, crewed = ''; const num_ = (v, d) => Math.round((+v || 0) * d) / d;
  /* what the others see of me: golfer, side, clothes and caddie */
  const looks = () => Wardrobe.pack(set.who, V.left, set.fit, set.cat, set.gold ? Champ.rank() : 0, CatWear.mine[set.cat]);
  function lookOut() { const s = looks(); if (s !== dressed) { dressed = s; match.look(s); } }
  /* the club goes back: the others see my golfer start now, not when the ball is gone. Once for a swing, again after one I pulled out of */
  let rose = 0, rises = 0; function rising(th) {
    if (!live() || G.phase !== 'address' || G.practice || !G.club || th < (G.club.putt ? 7 : 35) || performance.now() - rose < 3500) return; rose = performance.now(); rises = rises % 99 + 1;
    const need = clamp(G.need ?? 1, .3, 1); match.swing(swingOf({ topTh: G.club.putt ? 25 : 220 * need, bt: .8, dt: .25 }, { x: G.ball.x, z: G.ball.z, vx: 0, vy: 0, vz: 0, w: rises, ax: 0, ay: 0, az: 0 }).map((n, i) => i === 1 ? n + 1 : n));
  }
  const swingOf = (r, b) => [G.hole, G.strokes, P.CLUBS.indexOf(G.club), num_(b.x, 100), num_(b.z, 100), num_(G.aim, 1e4), num_(r.topTh, 1), num_(r.bt, 100), num_(r.dt, 100), V.left ? 1 : 0, num_(b.vx, 1e3), num_(b.vy, 1e3), num_(b.vz, 1e3), num_(b.w, 10), num_(b.ax, 1e4), num_(b.ay, 1e4), num_(b.az, 1e4)];
  /* the swings that came in since the last look, on the hole being played here */
  function fresh_() { const l = []; for (const p of match.state.players) { if (p.id === match.me || !p.swing) continue; const k = p.swing.v.join(); if (swung[p.id] !== k) { swung[p.id] = k; if (!p.left && (p.swing.h === G.hole || p.id === watchId())) l.push(p); } } return l; }
  /* one player can stay in the small picture for the whole match (set.watch 'all'): the one whose name was pressed, or else the first who is still playing. On another hole than you they stand on
     your tee, in the picture only, and make their swings there */
  let watchP = null; const watchId = () => {
    if (!match || !fx || set.watch !== 'all') return null; const l = match.state.players.filter(p => p.id !== match.me && !p.left); const p = l.find(p => p.id === watchP) || l.find(p => !p.done && p.here !== false) || l[0]; return p ? p.id : null;
  };
  function crew(got = []) {
    if (!live() || !scene3) return; if (!pals) pals = Mates.make({ scene, P, height: () => scene3.height, env: putt => ({ height: scene3.height, surf: scene3.surface, wind: putt ? { x: 0, z: 0 } : G.wind, out: null }), bump: () => scene3.bump, pin: () => scene3.pin, cup: id => levelOf(id).cup, wet: (x, z) => scene3.surface(x, z) === 4, blob: Scenery.soft(), max: Real.lite || Real.touch ? 1 : 5, own: () => at.who || 'man', share: Real.safe, hit: lit, ended() { mates(); crewed = ''; crew(); } });
    const w = watchId(), l = got.filter(p => p.swing.h === G.hole); pals.watch(w);
    const now = match.state.players.filter(p => p.id !== match.me && !p.left && (p.scores.length === G.hole || p.scores.length < G.hole && p.shot && p.shot.h === G.hole || l.includes(p) || pals.busy(p.id) || showing && showing.id === p.id || big.some(q => q.id === p.id))).map(p => { const i = p.i % LOOK.length, o = p.look && Wardrobe.unpack(p.look) || {}, b = p.shot && p.shot.h === G.hole; return { id: p.id, i, name: p.name, color: LOOK[i][2], look: { who: People.WHO[o.who] ? o.who : 'man', left: !!o.left, kit: Wardrobe.kit(o.fit, i, o.who), cat: o.cat || '', gold: o.gold || 0, wear: o.wear || '' }, ball: b ? { x: p.shot.x, z: p.shot.z } : { x: scene3.tee.x, z: scene3.tee.z }, strokes: b ? p.shot.k : 0 }; });
    if (w !== null && !now.some(p => p.id === w)) { const p = match.state.players.find(p => p.id === w), i = p.i % LOOK.length, o = p.look && Wardrobe.unpack(p.look) || {}; now.push({ id: w, i, name: p.name, color: LOOK[i][2], away: true, look: { who: People.WHO[o.who] ? o.who : 'man', left: !!o.left, kit: Wardrobe.kit(o.fit, i, o.who), cat: o.cat || '', gold: o.gold || 0, wear: o.wear || '' }, ball: { x: scene3.tee.x, z: scene3.tee.z }, strokes: 0 }); const s = got.find(p => p.id === w); if (s && s.swing.h !== G.hole) l.push(s); }
    const k = JSON.stringify(now); if (k !== crewed) { crewed = k; pals.crew(now); } for (const p of l) { if (showing && showing.id === p.id) endBig(); pals.play(p.id, p.swing.v, clamp(((p.ping || 0) + ((match.state.players.find(q => q.id === match.me) || {}).ping || 0)) / 2000, 0, 1)); } if (l.length) mates();
  }
  /* and each other's effects. My device tells which effect started, where, and which of its looks came up. The others on the same hole see that very one:
     what goes with a shot (fire, trail, splash, tiger, aura, curse) is drawn round their golfer and ball, a big scene waits until I am standing still */
  const BIG = ['', 'par', 'birdie', 'eagle', 'albatross', 'ace', 'bunker', 'grave', 'dragon', 'cyclone', 'heist', 'stink', 'skybreaker', 'fireworks'], MISS = [/^$/, /fat|chunk/i, /thin/i, /top/i, /toe/i, /heel/i], MISSED = ['', 'Hit it fat', 'Hit it thin', 'Topped it', 'Off the toe', 'Off the heel'];
  let tell = 0, known = {}, shots = {}, big = [], showing = null, them = null; const whose = $('#whose');
  const still = () => G.phase === 'address' && !V.live && !Input.moving && !dlg.open, scenes = () => ['fireworks', 'grave', 'dragon', 'cyclone', 'stink', 'heist', 'skybreaker', 'caddie'].some(n => { const p = mo.part[n]; return p && (p.on === true || p.active); });
  const streak = l => { let n = 0; for (let i = l.length - 1; i >= 0 && l[i] >= 82; i--) n++; return n; };
  function sendFx(kind, look, a = 0, b = 0, c = 0, d = 0, e = 0) { if (live()) match.effect([tell = (tell + 1) % 1000, kind, G.hole, Math.min(99, G.strokes), look || 0, num_(a, 100), num_(b, 100), num_(c, 100), num_(d, 100), clamp(Math.round(e) || 0, 0, 999)]); }
  function toldBig(name, e = 0) { if (live()) { const b = G.live || G.ball, f = G.from || G.ball; sendFx(name === 'crown' ? 1 : BIG.indexOf(name), (name === 'crown' ? 3 : 0) + (ult.level === 'off' || ult.got[name] == null ? ult.pick(name) : ult.got[name]), f.x, f.z, b.x, b.z, e); } }
  function toldShot(r, fire, cursed, beast) {
    if (!live()) return; const n = r.putt ? 0 : streak(G.swings), a = mo.part.aura && mo.part.aura.look, au = a >= 0 ? a : n >= 2 ? ult.pick('aura') : 0, got = ult.got.fury || 0;
    sendFx(0, got % 3 + 3 * ult.pick('impacts') + 9 * ult.pick('trail') + 27 * ult.pick(r.putt ? 'close' : beast ? 'wild' : 'predator') + 81 * au, r.putt ? r.score || 0 : Math.min(99, r.score || 0) + (r.mark || 0) / 100, Math.max(0, MISS.findIndex(q => q.test(G.contact || ''))) + Math.round(Math.min(.98, (r.pw || 0) / 2) * 100) / 100, fire >= 0 ? 1 + fire : 0, n, (cursed ? 1 + (ult.got.curse || 0) : 0) + (r.putt ? 0 : 10 * mo.star));      // tens: the trail, 1 gold, 2 silver, 3 bronze
  }
  /* what came in since the last look */
  function heard(quiet) {
    for (const p of match.state.players) if (p.id !== match.me) { const was = known[p.id] || []; known[p.id] = (p.fx || []).map(e => e.join()); if (quiet) continue; for (const e of p.fx || []) { if (was.includes(e.join()) || e[2] !== G.hole || p.left && !e[1]) continue; if (!e[1]) shots[p.id] = e; else if (ult.level !== 'off') big.push({ id: p.id, name: p.name, color: LOOK[p.i % LOOK.length][2], e, at: performance.now() }); } }
  }
  const shotOf = (id, v) => { const e = shots[id]; return e && e[2] === v[0] && e[3] === v[1] ? e : null; };
  function lit(id, ball, mesh, line, a) { const e = shotOf(id, a.v); if (e && e[7] >= 1 && !a.putt) ult.wear({ fury: e[4] % 3 }, () => ult.drive(clamp(e[7] - 1, 0, 1), { x: a.v[3] + a.ox, y: mesh.position.y, z: a.v[4] + a.oz }, 'drive', { guest: true, show: still() })) && still() && !showing && tag_(id); }
  /* whose fire that is, for as long as its title stands */
  let tagT = 0; function tag_(id) { const p = match.state.players.find(p => p.id === id); if (!p) return; whose.textContent = p.name; whose.style.background = LOOK[p.i % LOOK.length][2]; whose.hidden = false; clearTimeout(tagT); tagT = setTimeout(() => { if (!showing) whose.hidden = true; }, 1900); }
  /* the shot of one other player at a time, told to js/moments.js the way my own is */
  function guest() {
    let s = null; if (match && pals && ult.level !== 'off' && !showing && !ult.active && !scenes()) {
      let q = null, id = them && them.id; if (them) { const c = pals.state(id); if (c && c.man && c.act === them.act && them.over < 60) { q = c; if (c.live && c.live.done) them.over++; } }
      if (!q) for (const p of match.state.players) { const c = p.id !== match.me && pals.state(p.id); if (c && c.man && shotOf(p.id, c.act.v) && !(c.live && c.live.done) && !(them && them.act === c.act)) { q = c; id = p.id; break; } }
      if (q) {
        const v = q.act.v, e = them && them.act === q.act ? them.e : shotOf(id, v), club = P.CLUBS[v[2]], k = e[4], c = Math.floor(e[6]), n = e[8];
        if (!them || them.act !== q.act) them = { id, e, act: q.act, over: 0, hit: false, last: { score: Math.floor(e[5]), mark: Math.round(e[5] % 1 * 100), pw: Math.round((e[6] - c) * 200) / 100, putt: q.act.putt, b0: { vx: v[10], vy: v[11], vz: v[12], ax: v[14], ay: v[15], az: v[16] } }, looks: { impacts: (k / 3 | 0) % 3, trail: (k / 9 | 0) % 3, predator: (k / 27 | 0) % 3, wild: (k / 27 | 0) % 3, close: (k / 27 | 0) % 3, aura: k / 81 | 0, curse: Math.max(0, e[9] % 10 - 1), star: Math.floor(e[9] / 10) % 4 }, G: { mode: 'play', club, contact: MISSED[c] || '', from: q.from, ball: q.from, aim: v[5], teed: v[1] === 1, flyT: 0, swings: Array(Math.max(0, Math.min(9, q.act.putt ? n : n - 1))).fill(90), scores: e[9] % 10 ? [{ n: 2, par: 1 }] : [], wind: G.wind, strokes: v[1], hole: G.hole, route: G.route } };
        const g = them.G; g.flyT = q.t; if (q.live && !them.hit) { them.hit = true; if (!q.act.putt) g.swings.push(e[5]); }
        s = { G: g, phase: !q.live ? 'address' : q.live.done ? 'wait' : 'flight', live: q.live, man: q.man, ballM: q.mesh, flag: scene3.flag, left: q.left, scene3, busy: false, line: q.line, last: them.last, lead: still() };
      } else them = null;
    }
    mo.guest(s, s && them.looks); return s;
  }
  /* a big scene of another player. It never holds me up: the moment I start my swing it is over */
  function bigOne() {
    if (showing) { if (!still() || showing.hole !== G.hole || !match) endBig(); else { dots.visible = ring.visible = aimM.visible = false; const m = showing.l.man.position; if (dist(m, man.position) < 2.6) man.visible = manShade.visible = false; } return; }
    while (big.length && (big[0].e[2] !== G.hole || performance.now() - big[0].at > 60000)) big.shift(); if (!big.length || !pals || ult.level === 'off') return; const q = big[0], [, kind, , , look, x, z, ex, ez, over] = q.e, name = kind === 1 && look > 2 ? 'crown' : BIG[kind];      // the champions' crown travels as a par with a look above 2
    if (!still() || ult.active || scenes() || pals.busy(q.id) || mo.pace < .99 || performance.now() - q.at < 400) return; const pin = scene3.pin, from = { x, z }, sw = match.state.players.find(p => p.id === q.id), l = pals.lend(q.id, { x, z, aim: Math.atan2(pin.x - x, z - pin.z), club: sw && sw.swing ? sw.swing.v[2] : undefined }); if (!l) return; big.shift();
    const now = showing = { id: q.id, name, l, hole: G.hole, dots: dots.visible, ring: ring.visible }, done = () => { if (showing === now) endBig(true); }, c = { guest: true, scene3, man: l.man, golfer: l.man, ballM: l.ball, mark: kind === 6 ? l.ball : undefined, shade: l.shade, left: l.left, pin, from, ball: from, end: { x: ex, z: ez }, aim: Math.atan2(pin.x - x, z - pin.z), height: scene3.height, x: ex, z: ez, over, key: [q.id, G.hole], score: kind === 13 ? -over : over, hide: [man, manShade, ballM, shade, trail, dots, ring, l.shade, l.ball] };
    whose.textContent = q.name; whose.style.background = q.color; whose.hidden = false; let ok = true;
    try { ult.wear({ [name]: name === 'crown' ? look - 3 : look % 3 }, () => { if (kind < 7) { ult.play(name, c, done); ok = ult.active; } else { const p = mo.part[name]; ok = !!p && !p.broken && p.play(c, done) !== false; } }); } catch (e) { console.error('scene', e); ok = false; } if (!ok) done();
  }
  function endBig(over) {
    const s = showing; if (!s) return; showing = null; whose.hidden = true; if (!over) { const p = mo.part[s.name]; if (p && p.stop) p.stop(); else ult.stop(); } if (pals) { pals.back(s.id); crewed = ''; if (match && G.mode === 'play') crew(); } if (G.phase === 'address') { dots.visible = s.dots; ring.visible = s.ring; }
  }
  /* the small picture of whoever is swinging. It takes the map's place, or stands beside it where there is room */
  const peekE = $('#peek'); let box_ = null, peekId = '';
  function peekBox() {
    const m = $('#mini').getBoundingClientRect(), w = innerWidth, h = innerHeight, cam_ = document.documentElement.classList.contains('cam'), wide_ = w >= 900 && h > 700 && !cam_, tall = w < h && w < 700 && !cam_, s = Math.round(Math.min(210, (w - 414) * .25)); if (!m.width) return null;
    box_ = wide_ ? { x: m.right + 14, y: m.top + 2, w: s, h: s } : { x: m.left - (tall && m.left > w / 2 ? 24 : 0), y: m.top, w: m.width + (tall ? 24 : 0), h: m.height + (tall ? 14 : 0) }; { const p = $('#panel').getBoundingClientRect(); if (p.left < box_.x + box_.w && p.top > box_.y + 60) box_.h = Math.min(box_.h, Math.round(p.top - box_.y - 8)); } box_.small = w < 760 && h <= 700; peekE.style.cssText = `left:${box_.x}px;top:${box_.y}px;width:${box_.w}px;height:${box_.h}px`; const hud_ = $('#hud'); hud_.classList.toggle('pk', !wide_); if (wide_) hud_.style.setProperty('--sl', Math.round(box_.x + box_.w + 14) + 'px'); return box_;
  }
  function unpeek() { if (peekE.hidden && !held_) return; peekE.hidden = true; if (fx) fx.drop(); held_ = false; box_ = null; peekId = ''; const h = $('#hud'); h.classList.remove('pk'); h.style.removeProperty('--sl'); h.style.removeProperty('--sr'); }
  /* where the picture that stays goes: clear of the map wherever there is room, in the map's place where there is none. dodge: the ball came where it was, so it takes the map's place for a while */
  let held_ = false, dodge = 0, drawn = 0, sub_ = '';
  function holdBox() {
    const m = $('#mini').getBoundingClientRect(), c = $('#club').getBoundingClientRect(), p = $('#panel').getBoundingClientRect(), w = innerWidth, h = innerHeight, cam_ = document.documentElement.classList.contains('cam'); if (!m.width) return null; let b = null, sl = 0, sr = 0;
    if (!cam_ && performance.now() > dodge) {
      if (w >= 900 && h > 700) { const s = Math.round(Math.min(210, (w - 414) * .25)); b = { x: m.right + 14, y: m.top + 2, w: s, h: s }; sl = b.x + s + 14; }
      else if (w >= 1200 && h > 560) { const s = Math.round(Math.min(150, (p.left - 276) * .3)); b = { x: 276, y: m.top + 2, w: s, h: Math.round(s * 1.2) }; sl = b.x + s + 14; }
      else if (w > h && h <= 560 && w >= 760) b = { x: 10, y: m.top + 2, w: 104, h: Math.min(150, h - m.top - 14) };
      else if (w < h && h > 700) { const s = w < 700 ? 106 : 150; b = { x: w - 10 - s, y: m.top + 2, w: s, h: Math.round(s * 1.26) }; b.h = Math.min(b.h, p.top - b.y - 10); sr = s + 20; if (b.h < 90) b = null; }
    }
    const over = !b; if (over) { sl = sr = 0; b = { x: m.left, y: m.top, w: m.width, h: m.height }; if (p.left < b.x + b.w && p.top > b.y + 60) b.h = Math.min(b.h, p.top - b.y - 8); }
    for (const k in b) b[k] = Math.round(b[k]); b.over = over; b.small = over && w < 760 && h <= 700; peekE.style.cssText = `left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px`; const u = $('#hud'); u.classList.toggle('pk', over); sl ? u.style.setProperty('--sl', Math.round(sl) + 'px') : u.style.removeProperty('--sl'); sr ? u.style.setProperty('--sr', sr + 'px') : u.style.removeProperty('--sr'); return b;
  }
  const inBox = (q, b) => { eyeB.set(q.x, q.y || 0, q.z).project(cam); if (eyeB.z > 1) return false; const x = (eyeB.x + 1) / 2 * innerWidth, y = (1 - eyeB.y) / 2 * innerHeight; return x > b.x - 14 && x < b.x + b.w + 14 && y > b.y - 14 && y < b.y + b.h + 14; }, eyeB = new T.Vector3();
  function holdPic(id) {
    peeked = false; if (ult.active || showing || them && mo.pace < .99 || dlg.open || G.mode !== 'play') return unpeek(); if (!held_) { unpeek(); held_ = true; }
    if (pals.want !== id) { crewed = ''; crew(); } const v = pals.view(); if (!v) return unpeek(); if (box_ && box_.over && !box_.small && dodge && performance.now() > dodge) { dodge = 0; box_ = null; } if (!box_ && !(box_ = holdBox())) return unpeek();
    /* never over the ball, and on a putt not over the hole either */
    const covers = () => inBox(G.live || G.ball, box_) || G.club && G.club.putt && inBox(scene3.pin, box_); if (covers()) { if (!box_.over) { dodge = performance.now() + 2500; box_ = holdBox(); if (!box_) return unpeek(); } if (covers()) { peekE.hidden = true; $('#hud').classList.remove('pk'); return; } } $('#hud').classList.toggle('pk', box_.over);
    if (box_.small && ($('#toast').classList.contains('on') || !$('#aim').hidden)) { peekE.hidden = true; return; }
    const p = match.state.players.find(p => p.id === v.id); if (!p) return unpeek(); const n = p.scores.length, t = p.name + (p.done || n >= G.route.length ? ', done' : p.here === false ? ', away' : n !== G.hole ? `, hole ${n + 1}` : ''); let again = false; if (peekE.hidden) { peekE.hidden = false; again = true; } if (sub_ !== t || peekId !== v.id) { peekId = v.id; sub_ = t; const e = peekE.firstElementChild; e.textContent = t; e.style.background = LOOK[p.i % LOOK.length][2]; again = true; }
    peekE.classList.toggle('wait', !v.cam); if (!v.cam) return;
    /* drawn again only as often as it needs: often while they swing, seldom while you do */
    const now = performance.now(); if (again || now - drawn >= (Input.moving ? 260 : V.live ? 160 : v.busy ? 30 : 110)) { again = true; drawn = now; }
    const r = R.getPixelRatio(), H = R.domElement.height, w = Math.round(box_.w * r), h = Math.round(box_.h * r), k = w / h; if (Math.abs(v.cam.aspect - k) > 1e-3) { v.cam.aspect = k; v.cam.updateProjectionMatrix(); }
    const x = sky.position.x, y = sky.position.y, z = sky.position.z; sky.position.copy(v.cam.position); pals.pose(v, [man, manShade, ballM, shade], () => fx.hold(scene, v.cam, Math.round(box_.x * r), H - Math.round(box_.y * r) - h, w, h, again)); sky.position.set(x, y, z);
  }
  function watch(id) { if (set.watch === 'all' && watchId() === id) set.watch = 'swing'; else { set.watch = 'all'; watchP = id; } save(); dodge = 0; unpeek(); crewed = ''; crew(); strip(); }
  { const e = $('#rivals'); let on = null; const of = t => { const b = t.closest && t.closest('[data-w]'); return b && match ? match.state.players.find(p => String(p.id) === b.dataset.w) : null; };      // the strip is written anew with every ping, so a press is not left to the click
    e.addEventListener('pointerdown', v => { const p = of(v.target); on = p ? p.id : null; }); e.addEventListener('pointerup', v => { const p = of(v.target); if (p && p.id === on && !Input.moving) watch(p.id); on = null; }); e.addEventListener('click', v => { if (v.detail) return; const p = of(v.target); if (p) watch(p.id); }); }
  function peek() {
    const id_ = watchId(); if (id_ !== null) return holdPic(id_); if (held_ || pals.want !== null) { unpeek(); pals.watch(null); crewed = ''; crew(); }
    peeked = false; peekE.classList.remove('wait'); const a = peekBad < 12 && !Input.moving && !V.live && !ult.active && !showing && !(them && mo.pace < .99) && !dlg.open && G.mode === 'play' ? pals.acting() : null; if (!a || !a.cam || box_ && box_.small && ($('#toast').classList.contains('on') || !$('#aim').hidden)) return unpeek();
    if (!box_ && !peekBox()) return; if (peekE.hidden) peekE.hidden = false; if (peekId !== a.id) { peekId = a.id; const e = peekE.firstElementChild; e.textContent = a.name; e.style.background = a.color; }
    const r = R.getPixelRatio(), H = R.domElement.height, w = Math.round(box_.w * r), h = Math.round(box_.h * r), k = w / h; if (Math.abs(a.cam.aspect - k) > 1e-3) { a.cam.aspect = k; a.cam.updateProjectionMatrix(); }
    const x = sky.position.x, y = sky.position.y, z = sky.position.z; sky.position.copy(a.cam.position); const me_ = man.visible; fx.peek(scene, a.cam, Math.round(box_.x * r), H - Math.round(box_.y * r) - h, w, h); man.visible = me_; sky.position.set(x, y, z); peeked = true;
  }
  let shown = '', seen = {}, won_ = false, off_ = false;
  /* a word when somebody finishes a hole or leaves, but never over a swing or a card */
  function news(quiet) {
    for (const p of match.state.players) { const o = seen[p.id] || { n: 0 }, n = p.scores.length; if (!quiet && p.id !== match.me && !dlg.open && !Input.moving) { if (n > o.n) toast(`${p.name}: ${p.scores[n - 1]} on hole ${n}`); else if (p.left && !o.left && !p.done) toast(`${p.name} left the match`); } seen[p.id] = { n, left: p.left }; }
  }
  function strip() { const e = $('#rivals'), on = !!live(); if (e.hidden === on) e.hidden = !on; if (!on) return; const h = Lobby.strip(match, fx ? watchId() === null ? '' : watchId() : undefined) || ''; if (e.innerHTML !== h) e.innerHTML = h; }
  /* a player coming back carries on at the first hole they have not finished. This device's own card also knows the putts */
  function seatBack() {
    won_ = false; shown = ''; const my = match.state.players.find(p => p.id === match.me) || { scores: [] }, kept = store.get('match', {}), hs = raw[set.course].holes, sent = my.scores.map((n, i) => { const h = hs[G.route[i]]; return { par: h.par, n, len: h.len, putts: 0, pens: 0 }; });
    G.scores = kept.code === match.code && kept.me === match.me && Array.isArray(kept.scores) && kept.scores.length >= sent.length ? kept.scores : sent; if (G.scores.length > sent.length) match.score(G.scores.map(s => s.n)); return Math.min(G.scores.length, G.route.length - 1);
  }
  function matchScore() { store.set('match', { code: match.code, me: match.me, scores: G.scores }); match.score(G.scores.map(s => s.n)); }
  const sum_ = p => p.scores.reduce((a, n) => a + n, 0);
  /* the standings on the open card, changed in place so a nickname being typed is left alone */
  function matchCard() {
    const e = $('#mt'); if (!e) return; const last = G.scores.length >= G.route.length, v = Lobby.verdict(match, match.me) || {}, t = `${off_ ? '<p class="lbno">No connection. Keep playing: your score is safe and goes out when you are back online.</p>' : ''}${Lobby.table(match) || ''}${last && !v.over ? '<p class="lbno">Waiting for the others to finish. The winner shows here.</p>' : ''}`;
    if (e.dataset.h !== t) { e.dataset.h = t; e.innerHTML = t; } if (last) { const h = dlg.querySelector('.fin h2'), w = v.over ? v.title : 'Round done'; if (h && h.textContent !== w) { h.textContent = w; const f = dlg.querySelector('.fin'), o = v.over && v.top && v.top[0]; f.classList.toggle('win', !!o); f.classList.toggle('good', !!o); f.querySelectorAll('.pf').forEach(e => e.remove()); if (o) { h.insertAdjacentHTML('afterbegin', CUP); if (v.top.length < 2) f.firstElementChild.insertAdjacentHTML('afterbegin', Lobby.face(o.p)); f.querySelector('.sum').innerHTML = `<b>${o.n}</b>${o.par ? vsN(o.to) : ''}`; } } if (v.over && !won_) { won_ = true; if (v.win) { sfx('win'); const ps = match.state.players, best = Math.min(...ps.filter(p => p.done).map(sum_)); if (ps.filter(p => p.done).length > 1 && ps.filter(p => p.done && sum_(p) === best).length === 1) dispatchEvent(new CustomEvent('truearc-beat', { detail: { way: 'lobby', id: `${match.code}-${match.state.seed}`, players: ps.length } })); } } }      // somebody who was away can come back, and then it isn't over yet
  }
  /* back in a match whose holes are all played already: only the card is left to see */
  function matchOver() {
    Input.arm(false); G.phase = 'wait'; const { s: tot, p: par } = sumOf(G.scores), v = tot - par; sheet(`<div class="fin"><div>${pal(v, G.scores.length)}<h2 tabindex="-1" autofocus>Round done</h2><p>${esc(info(set.course).title)}${nineName()}, ${LEVEL[set.level].name}</p></div><div class="sum"><b>${tot}</b>${vsN(v)}</div></div><div id="mt" aria-live="polite"></div>${paper(G.scores, G.route.length)}${nameBox()}<div class="row end">${SHARE}<button class="btn hot" data-a="next">${endWord()}</button></div>`, { post: postNames, share: shareRound, next() { if (adds()) return postNames(); if (!leave()) return; dlg.close(); home(); } }, true); matchCard();
  }
  function leaveMatch() {
    sheet('<h2>Leave this match?</h2><p>The others play on without you, and you can\'t come back to it.</p><div class="row"><button class="btn hot" data-a="y">Leave</button><button class="btn" data-a="n">Keep playing</button></div>', { y() { quitMatch(); dlg.close(); home(); }, n() { if (G.mode === 'home') return swingMatch(); dlg.close(); } }, true);
  }
  function quitMatch() { if (!match) return; endBig(); mo.guest(null); big = []; known = {}; shots = {}; them = null; const r = match; match = null; G.match = false; unpeek(); if (pals) pals.dispose(); pals = null; swung = {}; crewed = ''; watchP = null; peekBad = 0; peeked = false; for (const [k, f] of Object.entries(EV)) r.off(k, f); try { store.set('match', {}); Promise.resolve(r.leave()).catch(() => { }); } catch (e) { console.warn('match', e); } strip(); }
  /* the first screen's button, and links that carry a match's code */
  function online() {
    Lobby.init({ sheet, dlg, esc, pic, info, list, LEVEL, nines, set, save, sfx, play: playMatch, pars: parsOf, look: LOOK.map(l => l[2]), looks,
      /* the dressing room, from the waiting room. shut: the match starts without waiting for it */
      dress: back => dressUp(0, { who: set.who, fit: set.fit }, back), shut() { if (fitting) fitting.shut(true); return !fitting; }, dressing: () => !!fitting }); const seat = Live.shared && Live.seat(); $('#bLive span').textContent = seat ? 'Back to match' : 'Play online';
    const q = new URLSearchParams(location.search), code = q.get('join'); if (!code) return; q.delete('join'); history.replaceState(null, '', location.pathname + (q.size ? '?' + q : '') + location.hash); if (!dlg.open) Lobby.open(Live.tidyCode(code));
  }

  /* ---------- challenge a friend by link (js/duel.js) ---------- */
  const duelView = (c, name, h) => ({ pic: pic(c.id, 'a'), title: c.title, place: c.place, hole: name, par: h.par, len: h.len });
  /* send the hole just finished. In a challenge it keeps the wind and level of the link */
  function dare() {
    const d = G.duel, c = info(scene3.id); Duel.send({ c: scene3.id, h: scene3.n, l: d ? d.l : Board.LEVELS[G.eased] || set.level, s: G.wind.s, a: G.wind.a, k: G.strokes, hole: holeName(), title: c.title }, set.nick, n => { set.nick = n; save(); });
  }
  let dared = null;      // a challenge from a link, waiting for the first screen to be free
  function fromLink() {
    const m = location.hash.match(/^#duel=(.*)/); if (!m) return; history.replaceState(null, '', location.pathname + location.search);
    const d = Duel.read(m[1], id => { const c = info(id); return c ? c.holes.length : 0; }); if (!d) return toast('That challenge link is broken. Ask your friend to send it again.');
    dared = d; if (G.mode === 'home') invited(); else toast('You have a challenge. It opens when you finish here.');
  }
  async function invited() {
    if (!dared || match || G.mode !== 'home' || dlg.open || going || fitting) return; const d = dared; dared = null; let h; try { h = (await course(d.c)).holes[d.h]; } catch (e) { dared = d; return toast('The challenge did not load. Check your connection.'); }
    if (G.mode !== 'home' || dlg.open || going || fitting) { dared = d; return; }
    const c = info(d.c), q = nines(d.c).find(n => d.h >= n.from && d.h < n.from + n.n) || {}, pre = q.name && !/9$/.test(q.name) ? `${q.name} hole` : 'Hole', L = LEVEL[d.l];
    d.view = { ...duelView(c, `${pre} ${h.no || d.h + 1}`, h), level: L.name, off: L.off }; d.tries = 0;
    const up = async () => { going = true; set.was = set.was || { level: set.level, course: set.course, long: !!set.long, nine: { ...set.nine } }; G.duel = d; G.air = () => ({ s: d.s, a: d.a }); set.level = d.l; save(); level(); try { await choice(d.c); } finally { going = false; } };
    sheet(Duel.invite(d, d.view), { x: () => dlg.close(), async go() { audio(); going = true; dlg.close(); G.ps = []; hand(); await up(); choose(async () => { if (G.duel !== d) await up(); enter('play'); }); } });
  }
  function duelDone() {
    const d = G.duel, k = G.strokes, by = k - scene3.hole.par; clearTimeout(G.timer); G.phase = 'wait'; d.tries++; if (k <= d.k) snd.claps(Math.max(0, -by)); say(Coach.line(k < d.k ? 'under' : k === d.k ? 'par' : 'over'));
    sheet(Duel.result(d, k, d.view, d.tries).replace('<div><h2', () => `<div>${pal(by, 1, k === 1)}<h2`).replace('<div id="duelx">', q => Replay.button(true) + q), { replay: () => Replay.open(true), back: () => dare(), again() { dlg.close(); G.scores = []; startHole(); }, next() { dlg.close(); home(); } }, true); if (k < d.k && !d.own) Duel.beat(d);
  }

  /* ---------- the leaderboard ---------- */
  /* a round counts for the easiest level used in it, so switching to a harder one at the end gains nothing */
  const counts = () => Board.LEVELS[G.easiest] || set.level, sumOf = l => ({ s: l.reduce((a, q) => a + q.n, 0), p: l.reduce((a, q) => a + q.par, 0), h: l.length });
  const boardWhere = () => Board.shared ? 'Everyone who plays TrueArc can see the leaderboard. Use a nickname, not your full name. Leave it empty to stay off.' : 'Kept on this device only. Leave it empty to stay off.';
  /* under the last score card: one box for each player */
  function nameBox() {
    const ps = me() ? G.ps : [null], one = p => { const saved = p ? (set.players && set.players[p.i] || {}).name : set.nick; return `<div class="pl">${p ? `<i style="background:${LOOK[p.i][2]}"></i>` : ''}<input maxlength="12" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" data-p="${p ? p.i : 0}" aria-label="Nickname${p ? ` of player ${NUM[p.i]}` : ''}" placeholder="${p ? `Player ${p.i + 1}` : 'Your nickname'}" value="${esc(Board.tidy(saved))}"></div>`; };
    return `<div id="lb"${me() ? '' : ' class="solo"'}><h3>${me() ? 'Put your names' : 'Put your name'} on the ${G.route.length}-hole leaderboard</h3><div class="lbi">${ps.map(one).join('')}<button class="btn hot" data-a="post">Add</button></div><p id="lbn" role="status">${boardWhere()}</p></div>`;
  }
  /* the big button under the last card: with a nickname in the box it adds the score too, so nobody leaves without it by mistake. An empty box stays off */
  const adds = () => [...dlg.querySelectorAll('#lb input')].some(e => Board.tidy(e.value)), END = ['Finish without adding', 'Add score and finish'];
  const endWord = () => END[(me() ? G.ps.some(p => Board.tidy((set.players && set.players[p.i] || {}).name)) : !!Board.tidy(set.nick)) ? 1 : 0];
  /* leaving with an empty box takes a second press, so nobody stays off the board by mistake */
  const leave = () => { const n = $('#lbn'), e = $('#lb input'); if (!n || !e || n.dataset.asked) return true; n.dataset.asked = 1; n.textContent = 'Your score is not on the leaderboard yet. Type a nickname to add it, or press Finish again to stay off.'; n.className = 'warn'; $('#lb').scrollIntoView({ block: 'center' }); return false; };
  dlg.addEventListener('input', e => { const b = e.target.closest('#lb') && dlg.querySelector('[data-a=next]'); if (b) b.textContent = END[adds() ? 1 : 0]; });
  /* a round finished on this device that beats what it has put on the board: it can still be added from the leaderboard */
  /* rounds from before the handicap was kept are only in the personal bests: strokes for each course, nine and level */
  function finished(id, h) {
    const c = info(id), l = nines(id), all = [Handicap.best(id, h)], par = k => l[k].par || c.par;
    for (const v of Board.LEVELS) { const b = store.get(v === 'easy' ? 'best' : 'best.' + v, {}) || {}; l.forEach((_, k) => { const n = b[h === 18 ? `${id}.r18.${k}` : c.nines ? `${id}.r${k}` : id]; if (Number.isInteger(n)) all.push({ n, p: h === 18 ? par(k) + par((k + 1) % l.length) : par(k), l: v }); }); }
    return all.filter(r => r && !(h === 9 && r.l === 'cup')).sort((a, b) => a.n - b.n)[0];
  }
  const missed = (id, h) => { const r = finished(id, h), low = Board.low(Board.key(id, h)); return r && Board.possible({ s: r.n, p: r.p, h }) && (low == null || r.n < low) ? r : null; };
  function lateBox(q) {
    const r = !q.wk && !q.done && missed(q.id, q.h); if (!r) return ''; return `<div id="lb" class="solo"><h3>You finished ${q.h} holes here with ${r.n}</h3><div class="lbi"><div class="pl"><input maxlength="12" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" aria-label="Nickname" placeholder="Your nickname" value="${esc(Board.tidy(set.nick))}"></div><button class="btn hot" data-a="late">Add</button></div><p id="lbn" role="status">${LEVEL[r.l].name}. This round isn't on the leaderboard yet. ${Board.shared ? 'Everyone can see the board, so use a nickname.' : ''}</p></div>`;
  }
  function addLate(q) {
    const e = $('#lb input'), r = missed(q.id, q.h); if (!e || !r) return; const n = Board.tidy(e.value), w = Board.wrong(n); if (w) { const t = $('#lbn'); t.textContent = w; t.className = 'warn'; return e.focus(); }
    set.nick = n; save(); Board.post(Board.key(q.id, q.h), r.l, [{ n, s: r.n, p: r.p, h: q.h }]); leaders({ id: q.id, h: q.h, mark: [Board.same(n)], added: true });
  }
  /* on the first screen, once for each such round: finished rounds on this device that never reached the leaderboard */
  const forgot = () => list.flatMap(c => [18, 9].map(h => ({ id: c.id, h, r: missed(c.id, h) }))).filter(x => x.r);
  function remind() {
    if (!Board.shared || match || dared || G.mode !== 'home' || dlg.open || going || fitting) return; if (Champ.news(hall())) return; const no = store.get('late', {}), l = forgot(), key = x => Board.key(x.id, x.h); if (!l.some(x => !(no[key(x)] <= x.r.n))) return;
    sheet(`<h2 tabindex="-1" autofocus>${l.length === 1 ? 'A round is' : `${l.length} rounds are`} missing from the leaderboard</h2><p>You finished ${l.length === 1 ? 'it' : 'them'} on this device, but your name was never added.</p><ul class="fgt">${l.map(x => `<li><span><b>${esc(info(x.id).title)}</b><small>${x.h} holes, ${LEVEL[x.r.l].name}</small></span><b>${x.r.n}</b></li>`).join('')}</ul><div id="lb" class="solo"><div class="lbi"><div class="pl"><input maxlength="12" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" aria-label="Nickname" placeholder="Your nickname" value="${esc(Board.tidy(set.nick))}"></div><button class="btn hot" data-a="add">Add</button></div><p id="lbn" role="status">Everyone who plays TrueArc can see the leaderboard. Use a nickname, not your full name.</p></div><button class="btn wide" data-a="x">Not now</button>`, {
      x() { store.set('late', { ...no, ...Object.fromEntries(l.map(x => [key(x), x.r.n])) }); dlg.close(); },
      add() { const e = $('#lb input'), n = Board.tidy(e.value), w = Board.wrong(n); if (w) { const t = $('#lbn'); t.textContent = w; t.className = 'warn'; return e.focus(); } set.nick = n; save(); for (const x of l) Board.post(key(x), x.r.l, [{ n, s: x.r.n, p: x.r.p, h: x.h }]); leaders({ id: l[0].id, h: l[0].h, mark: [Board.same(n)], added: true }); }
    });
  }
  /* the picture of a finished round (js/share.js). Names come from the boxes if they are showing, otherwise from what was saved; a refused nickname is left out */
  const SHARE = '<button class="btn" data-a="share">Share my score</button>';
  function shareRound() {
    const c = info(set.course), boxes = [...dlg.querySelectorAll('#lb input')], nine = nineName().slice(2), name = (i, old) => { const b = boxes.find(e => +e.dataset.p === i), n = Board.tidy(b ? b.value : old); return Board.wrong(n) ? '' : n; };
    Share.open({ id: c.id, title: c.title, place: `${c.place}, ${c.country || 'Malaysia'}`, nine: nine === '18 holes' ? '' : nine, level: LEVEL[counts()].name, pic: pic(c.id, 'a'), players: me() ? G.ps.map(p => ({ name: name(p.i, p.name) || `Player ${p.i + 1}`, color: LOOK[p.i][2], scores: p.scores })) : [{ name: name(0, set.nick), scores: G.scores }] });
  }
  function postNames() {
    const box = $('#lb'), bad = t => { const n = $('#lbn'); n.textContent = t; n.className = 'warn'; }, rows = []; if (!box) return;
    for (const e of box.querySelectorAll('input')) { const n = Board.tidy(e.value), i = +e.dataset.p, w = n && Board.wrong(n); if (w) { bad(w); return e.focus(); } if (!n) continue; if (rows.some(r => Board.same(r.n) === Board.same(n))) { bad('Two players have the same nickname. Change one.'); return e.focus(); } rows.push({ i, n, ...sumOf(me() ? G.ps[i].scores : G.scores) }); }
    if (!rows.length) { bad('Type a nickname first.'); return box.querySelector('input').focus(); }
    if (!rows.every(Board.possible)) return bad('This round can\'t go on the leaderboard.');
    for (const r of rows) if (me()) { if (set.players && set.players[r.i]) set.players[r.i].name = r.n; } else set.nick = r.n; save();
    const wk = G.week && G.week === Week.n() ? G.week : 0; Board.post(Board.key(set.course, G.route.length), counts(), rows); if (wk) Board.post(String(wk), counts(), rows);
    if (match) { box.outerHTML = '<p class="lbno">Your score is going on the leaderboard.</p>'; const b = dlg.querySelector('[data-a=next]'); if (b) b.textContent = 'Finish'; return; }      // the match card stays open for the winner
    leaders({ id: set.course, h: G.route.length, wk, ended: !!G.week && !wk, mark: rows.map(r => Board.same(r.n)), done: true });
  }
  dlg.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('#lb input')) { e.preventDefault(); const b = $('#lb [data-a]'); if (b) b.click(); } });
  /* one board for each course, all levels together. q.id: the course. mark: names to light up. done: opened from a finished round, so it ends at the course list */
  const vsGolf = v => v === 0 ? 'Par' : v > 0 ? `+${v}` : `\u2212${-v}`, under = v => v < 0 ? ' class="un"' : '';
  /* q.wk: a week of the tournament instead of a course */
  const hall = () => ({ sheet, dlg, pic: pic(set.course, 'a'), cat: set.cat === 'none' ? 'dobby' : set.cat, play: () => leaders({ wk: Week.n() }) });
  async function playBoard(q) { set.long = q.h === 18; save(); going = true; dlg.close(); try { await choice(q.id); } finally { going = false; } drawPick(); $('#bPlay').click(); }
  /* on the first screen: someone beat a score this device has on a board (Board.rivals). Waits until nothing else is open */
  let beaten = [], asking = false;
  async function news() { if (asking || !Board.shared || G.mode !== 'home' || match) return; asking = true; try { const l = (await Board.rivals(set.nick)).filter(x => info(Week.is(x.k) ? Week.course(+x.k) : x.k.replace(/\.9$/, ''))); if (l.length) beaten = l; } catch (e) { } finally { asking = false; } alarm(); }
  function alarm() {
    if (!beaten.length || G.mode !== 'home' || dlg.open || match || dared || going || fitting || document.hidden || !$('#load').classList.contains('off')) return;
    const l = beaten.map(x => { const wk = Week.is(x.k) ? +x.k : 0, id = wk ? Week.course(wk) : x.k.replace(/\.9$/, ''); return { x, r: Board.beat(x), wk, id, h: /\.9$/.test(x.k) ? 9 : 18, me: x.me, top: x.top }; }).filter(q => q.r.length); beaten = []; if (!l.length) return;
    const who = q => esc(q.r[0].n) + (q.r.length > 1 ? ` and ${q.r.length - 1} other${q.r.length > 2 ? 's' : ''}` : ''), where = q => q.wk ? `Weekly tournament, ${esc(info(q.id).title)}` : `${esc(info(q.id).title)}, ${q.h} holes`, open = q => leaders(q.wk ? { wk: q.wk } : { id: q.id, h: q.h }), one = l.length === 1 && l[0], no = '<button class="btn wide" data-a="x">Not now</button>';
    sheet(one ? `<h2 tabindex="-1" autofocus>${one.top ? esc(one.r[0].n) : who(one)} ${one.top ? 'took your crown' : 'beat your score'}</h2><p>${where(one)}</p><div class="rvl"><div><small>${CROWN_IF(one.top)}${esc(one.r[0].n)}</small><b>${one.r[0].s}</b></div><div><small>${Board.names(one.x.k).length < 2 || Board.same(one.me.n) === Board.same(set.nick) ? 'You' : esc(one.me.n)}</small><b>${one.me.s}</b></div></div><p>Play ${one.r[0].s - 1} or better to ${one.top ? 'take it back' : 'get back in front'}.</p><button class="btn hot wide" data-a="go" style="margin-bottom:8px">${one.top ? 'Take it back' : 'Play this course'}</button><div class="row"><button class="btn" data-a="see">Leaderboard</button><button class="btn" data-a="x">Not now</button></div>`
      : `<h2 tabindex="-1" autofocus>Your rivals beat ${l.length} of your scores</h2><p>Choose one to see its leaderboard and play.</p><ul class="fgt rvs">${l.map((q, i) => `<li><button data-a="see" data-i="${i}"><span><b>${CROWN_IF(q.top)}${who(q)}</b><small>${where(q)}</small><small>${q.r[0].s} against your ${q.me.s}</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></li>`).join('')}</ul>${no}`,
      { x: () => dlg.close(), see: b => open(l[+b.dataset.i || 0]), go() { audio(); one.wk ? open(one) : playBoard(one); } }); l.forEach(q => Board.told(q.x));
  }
  const CROWN_IF = v => v ? CROWN : '';
  dlg.addEventListener('close', () => { if (beaten.length) setTimeout(alarm, 600); }); addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(news, 1500); });
  function leaders(q) {
    q.wk = +q.wk || 0; if (q.wk) q.id = Week.course(q.wk); q.h = q.wk ? 18 : q.h === 9 ? 9 : 18; const key = q.wk ? String(q.wk) : Board.key(q.id, q.h), past = !!q.wk && q.wk < Week.n();
    const pick = (a, l, v, t) => `<label class="lbp ${a}"><select data-s="${a}" aria-label="${t}">${l.map(([k, n]) => `<option value="${k}"${k === v ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></label>`;
    sheet(`<div class="lbh"><img src="${pic(q.id, 'a')}" alt=""><h2 tabindex="-1" autofocus>${q.wk ? 'Weekly tournament' : 'Leaderboard'}</h2>${!q.wk ? pick('id', list.map(c => [c.id, c.title]), q.id, 'Course') : `${Week.n() > Week.FIRST && !q.done ? pick('wk', [[Week.n(), 'This week'], [Week.n() - 1, 'Last week']], q.wk, 'Week') : ''}<p><b>${esc(info(q.id).title)}</b></p>`}${q.wk ? '' : `<div class="lb9" role="group" aria-label="Holes">${[9, 18].map(h => `<button data-a="holes" data-v="${h}" aria-pressed="${h === q.h}">${h} holes</button>`).join('')}</div>`}<p>${!q.wk ? `Every player's best ${q.h}-hole score` : past ? 'Final scores' : `18 holes at 20% swing forgiveness, the same for everyone. Play as often as you like. Your best score counts. Ends ${Week.when()}, your time.`}</p></div>
      <div class="lbx">${lateBox(q)}${q.wk && !q.done && Champ.ready ? `<button class="hofb" data-a="hall">${Champ.CROWN}<span><b>Hall of Fame</b>This week counts towards the champion of the month</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>` : ''}<div id="lbt" aria-live="polite" aria-busy="true"><p class="wait">Loading scores...</p></div></div><div class="lbf">${q.done ? '<button class="btn" data-a="share">Share my score</button>' : past ? '' : `<button class="btn hot" data-a="play">Play ${q.wk ? 'the tournament' : 'this course'}</button>`}<button class="btn${q.done ? ' hot' : ''}" data-a="x">${q.done ? 'Finish' : 'Close'}</button></div>`, { share: shareRound, late: () => addLate(q), hall: () => Champ.open(hall()), holes(b) { if (+b.dataset.v === q.h) return; q.h = +b.dataset.v; leaders(q); const n = dlg.querySelector(`.lb9 [data-v="${q.h}"]`); n && n.focus({ preventScroll: true }); },
      x() { dlg.close(); if (q.done) home(); }, 
      /* the same course, set to this board's holes, ready to start */
      async play() { if (q.wk) { const up = async () => { going = true; cupUp(); try { await choice(Week.course()); } finally { going = false; } }; audio(); going = true; dlg.close(); await up(); drawPick(); return who(() => choose(async () => { if (!cup) await up(); enter('play'); })); } return playBoard(q); }
    }, q.done);
    dlg.querySelectorAll('.lbh select').forEach(e => { e.onchange = () => { q[e.dataset.s] = e.value; leaders(q); const n = dlg.querySelector(`[data-s=${e.dataset.s}]`); n && n.focus({ preventScroll: true }); }; });
    const box = $('#lbt'), here = Board.names(key); Board.top(key).then(({ rows, all, failed, waiting, late, refused = [] }) => {
      if (!box.isConnected) return; box.removeAttribute('aria-busy'); const place = r => 1 + rows.filter(x => x.s < r.s).length, just = r => (q.mark || []).includes(Board.same(r.n)), own = r => just(r) || here.includes(Board.same(r.n));
      const stand = [1, 0, 2].map(i => { const r = rows[i]; return `<li class="p${i + 1}${r ? '' : ' free'}${r && own(r) ? ' me' : ''}" style="order:${[1, 0, 2].indexOf(i)}"><b>${r ? (i ? '' : CROWN) + esc(r.n) : 'Free'}</b><span>${r ? `${r.s} <i${under(r.s - r.p)}>${vsGolf(r.s - r.p)}</i>` : '&nbsp;'}</span><small>${r && !q.wk ? LEVEL[r.l].name : '&nbsp;'}</small><u>${r ? place(r) : i + 1}</u></li>`; });
      box.innerHTML = `<ol class="pod">${[stand[1], stand[0], stand[2]].join('')}</ol>${rows.length ? '' : '<p class="none"><b>No scores here yet.</b>' + (past ? '' : ` Finish ${q.h} holes to take first place.`) + '</p>'}${rows.length > 3 ? `<ol class="lbr" start="4">${rows.slice(3).map(r => `<li${own(r) ? ' class="me"' : ''}><u>${place(r)}</u><b>${esc(r.n)}${q.wk ? '' : `<small>${LEVEL[r.l].name}</small>`}</b><span>${r.s}</span><i${under(r.s - r.p)}>${vsGolf(r.s - r.p)}</i></li>`).join('')}</ol>` : ''}
        <p class="lbs">${q.ended ? 'The tournament week ended before you finished, so this round is on the course leaderboard only. ' : ''}${late ? 'A tournament score on this device couldn\'t be sent before its week ended. ' : ''}${(q.done || q.added) && !rows.some(just) ? refused.some(n => (q.mark || []).includes(n)) ? 'The shared leaderboard didn\'t accept this score. It\'s saved on this device. ' : waiting ? '' : 'This round didn\'t reach the top 20. ' : ''}${failed ? 'The shared leaderboard can\'t be reached now, so these are the scores from this device.' : all ? `${rows.length ? 'The best 20 players. Fewest strokes wins' + (q.wk ? '.' : ', on any level.') : ''}${waiting ? ' Your score will be sent when the connection is back.' : ''}` : 'Scores from this device only.'}</p>`;
      const on = (q.done || q.added) && box.querySelector('.lbr .me'); if (on) on.scrollIntoView({ block: 'nearest' });
    });
  }
  $('#bLive').onclick = () => { audio(); uncup(); Lobby.open(); };
  $('#bHall').hidden = !Champ.ready; $('#bHall').onclick = () => { audio(); Champ.open(hall()); };
  $('#bBadge').onclick = () => { audio(); Badges.open({ sheet, dlg, pic: pic(set.course, 'a'), total: list.length }); };
  $('#nowc').onclick = e => { if (e.target.closest('[data-hc]')) { audio(); Handicap.open({ sheet, dlg, pic: pic(set.course, 'a'), title: id => (info(id) || {}).title }); } };
  $('#bBoard').onclick = () => { audio(); leaders({ id: set.course, h: long() ? 18 : 9 }); };

  /* ---------- phone as the club, laptop or TV as the screen ---------- */
  if (window.claude && claude.use) claude.use('room').then(r => { room = r; $('#bPair').hidden = !r; }, () => { $('#bPair').hidden = true; }); $('#bPair').hidden = !!(window.claude && claude.use) || !Pair.can;
  const num = (v, a, b) => { v = Number(v); return Number.isFinite(v) ? clamp(v, a, b) : 0; };
  function clean(r) { if (!r || typeof r !== 'object' || !r.parts || !Array.isArray(r.trace) || !Array.isArray(r.tip)) return null; const o = { src: 'remote', putt: !!r.putt, measured: true, tip: r.tip.slice(0, 2).map(x => String(x).slice(0, 220)), parts: {}, worst: { th: num(r.worst && r.worst.th, 0, 400), dev: num(r.worst && r.worst.dev, -90, 90) } }; for (const k of ['plane', 'match', 'tempo', 'release']) o.parts[k] = num(r.parts[k], 0, 100); for (const [k, a, b] of [['score', 0, 100], ['ratio', 0, 20], ['bt', 0, 9], ['dt', 0, 9], ['topTh', 0, 400], ['rms', 0, 90], ['over', -90, 90], ['release', 0, 1], ['speed', 0, 5000], ['rate', 0, 6000], ['stroke', 0, 2000], ['power', 0, 5], ['path', -30, 30], ['face', -90, 90], ['turn', -90, 90], ['z', -40, 40], ['arc', 0, 100], ['split', 1, 40]]) o[k] = num(r[k], a, b); for (const k of ['face', 'low']) o.parts[k] = num(r.parts[k], 0, 100); o.clip = !!r.clip; if (r.rate == null) o.rate = null; if (!r.stroke) o.stroke = null; o.score = Math.round(o.score); o.split = Math.round(o.split); o.trace = r.trace.slice(0, 82).map(p => [num(p && p[0], -200, 400), num(p && p[1], -90, 90)]); return o; }
  function sendCtx() { if (link && G.mode !== 'control') link.emit('ctx', { putt: !!G.club.putt, ideal: G.ideal || 0, half: G.mode === 'train' && G.drill === 'half', club: G.club.name, level: set.level, hand: V.left ? 'left' : 'right', setface: !!set.setface, golf: !!set.golf, need: G.mode === 'train' ? 1 : +(G.need || 1).toFixed(3), chip: !G.club.putt && G.mode === 'play' && G.need < .5, part: !G.club.putt && G.mode === 'play' && G.need < .8 }).catch(() => { }); }
  if (tablet) $('#bPair span').textContent = 'Swing your phone';
  $('#bPair').onclick = () => { audio(); if (!room) return !Real.tv && matchMedia('(pointer:coarse)').matches && !tablet ? sheet(`<h2>Your phone as the club</h2><ol><li>On your laptop, iPad or TV, open this website.</li><li>Press <b>Use a big screen</b> there. On an iPad it says <b>Swing your phone</b>. A code appears.</li><li>Point this phone's camera app at the code and open the link.</li></ol><p>Any internet connection works. The phone can be on mobile data and the big screen on Wi-Fi.</p><button class="btn wide" data-a="x">Close</button>`, { x: () => dlg.close() }) : bigScreen(); sheet('<h2>Use a big screen</h2><p>Open this page on a laptop or TV browser and on your phone, signed in to the same account. The big screen shows the course and the phone is your club.</p><button class="btn hot wide" data-a="scr" style="margin-bottom:8px">This is the big screen</button><button class="btn wide" data-a="ph" style="margin-bottom:8px">This is my phone</button><button class="btn wide" data-a="x">Back</button>', { x: () => dlg.close(), scr: screenSide, ph: phoneSide }); };
  /* the website: this screen shows a code and the phone scans it. then: what to start once the phone is ready. Without it, the first screen asks, and a round carries on */
  let after = null;
  function bigScreen(then) {
    after = then || null; if (link && link.url) return showCode('Scan again with your phone', 'The round waits here.');
    sheet('<h2>Your phone as the club</h2><div id="pair"><div id="qr" role="img" aria-label="Code for your phone"></div><video id="qcam" muted playsinline hidden></video></div><p id="dmsg" class="warn big" role="status">Making a code</p><ol id="pairh"><li>Point your phone\'s camera app at the code and open the link.</li><li>Tap <b>Start</b> on the phone and follow its steps.</li></ol><p id="pairp">Any internet connection works, also when the phone and this screen are on different ones. Only your swings are sent, never your name or a picture.</p><button class="btn wide" data-a="x">Cancel</button>', { x() { h.cancel(); if (link) { link.leave(); link = null; } dlg.close(); } });
    const tell = t => { const m = $('#dmsg'); if (m) m.textContent = t; }, h = Pair.screen($('#qr'), $('#qcam'), location.origin + location.pathname, k => {
      if (k === 'cam' && $('#qcam')) { $('#qcam').hidden = false; $('#pairh').innerHTML = '<li>Point your phone\'s camera app at the code and open the link.</li><li>Tap <b>Start</b> on the phone. It shows a code of its own.</li><li>Hold the phone up to this screen\'s camera until it connects.</li>'; $('#pairp').textContent = 'The game\'s online link can\'t be reached now, so use the same Wi-Fi on both. The camera picture never leaves this device, and the camera turns off once you are connected.'; }
      tell({ cam: 'Allow the camera, so this screen can read your phone', ready: 'Scan the code with your phone', read: 'Got it. Connecting', lost: 'They could not reach each other. Check both are on the same Wi-Fi, then scan the new code with your phone' }[k]); });
    dlg.addEventListener('close', () => h.cancel(), { once: true });
    h.done.then(l => { if (l) { link = l; screenLink(); tell('Connected. Follow the steps on your phone'); const p = $('#pair'); if (p) p.hidden = true; } }, e => { console.warn('pair', e); tell(/NotAllowed|NotFound|NotReadable/.test(e.name) ? 'This needs the camera on this screen. Allow it in the address bar, then try again' : 'Pairing did not start. Check the internet connection, then try again'); });
  }
  /* the phone stopped answering, or needs its code again: say so, show the code, and go on by itself once it is back */
  function showCode(title, text) {
    const on = link; sheet(`<h2>${title}</h2><div id="pair"><div id="qr" role="img" aria-label="Code for your phone"></div><video hidden></video></div><p id="dmsg" class="warn big" role="status">${text}</p><p>If the game is no longer open on your phone, scan this code to link it again.</p><button class="btn hot wide" data-a="other" style="margin-bottom:8px">Swing another way</button><button class="btn wide" data-a="x">Close</button>`, { x: () => dlg.close(), other() { if (link === on && on) { on.leave(); link = null; } dlg.close(); if (G.mode !== 'home') choose(); } }); if (on && on.url) Pair.draw($('#qr'), on.url).catch(() => { }); lkUp = true;
  }
  let lkUp = false; const lkOk = t => { if (lkUp && dlg.open) dlg.close(); lkUp = false; toast(t); }; dlg.addEventListener('close', () => { lkUp = false; });
  async function screenSide() {
    const code = String(1000 + Math.random() * 9000 | 0); try { link = await room.join('golf-' + code); } catch (e) { return sheet('<h2>Pairing is not available</h2><p>This page could not open a link between devices. You can still play on one device.</p><button class="btn wide" data-a="x">Close</button>', { x: () => dlg.close() }); }
    screenLink();
    sheet(`<h2>Enter this code on your phone</h2><p id="code" style="border:0">${code}</p><p>On the phone, open this page and choose Use a big screen, then This is my phone.</p><button class="btn wide" data-a="x">Cancel</button>`, { x() { link.leave(); link = null; dlg.close(); } });
  }
  function screenLink() {
    link.on('live', m => { if (G.phase === 'address' && m.data) { const s = { th: num(m.data.th, -200, 400), dev: num(m.data.dev, -60, 60) }; V.live = s; rising(s.th); V.trail.push([s.th, s.dev]); man.userData.go(s.th, V.left); } });
    link.on('skip', () => dlg.open || skipBall()); link.on('fast', m => fast(!!(m.data && m.data.on)));
    link.on('swing', m => { const r = clean(m.data && m.data.r); V.live = null; V.trail = []; if (r && !!r.putt === !!G.club.putt && G.phase === 'address') shot(r); else if (G.phase === 'address') sendCtx(); else if (link) link.emit('ctx', { busy: true }).catch(() => { }); });
    const it = link; it.on('quiet', m => { if (link !== it) return; const z = m.data === 'away'; if (dlg.open || G.mode === 'home') return toast(z ? 'The game is not open on your phone' : 'Your phone is not answering'); showCode(z ? 'Wake your phone' : 'Your phone is not answering', z ? 'Its screen is off, or another app is open. Open the game there and the round goes on.' : 'Check that it is on and has internet. The round waits, and goes on by itself.'); });
    it.on('back', () => lkOk('Your phone is back')); it.on('offline', () => { if (dlg.open || G.mode === 'home') return toast('This screen is offline'); showCode('This screen is offline', 'Check its internet connection. The round waits, and goes on by itself.'); }); it.on('online', () => lkOk('Back online'));
    link.on('hello', () => { V.mode = 'motion'; Input.stop(); Input.watch(); dlg.open && dlg.close(); if (after) { const go = after; after = null; go(); } else if (G.mode === 'home') sheet('<h2>Phone connected</h2><div class="row"><button class="btn hot" data-a="t">Train my arc</button><button class="btn" data-a="p">Play a round</button></div>', { t() { dlg.close(); uncup(); enter('train'); }, p() { dlg.close(); uncup(); enter('play'); } }); else if (G.phase === 'address') stance(); else link.emit('ctx', { busy: true }).catch(() => { }); });
    link.on('gone', () => { link = null; Input.mode || (V.mode = 'touch'); V.live = null; V.trail = []; if (G.mode !== 'home' && !dlg.open) choose(); toast('The phone disconnected'); });
  }
  function phoneSide() {
    sheet('<h2>Enter the code from the big screen</h2><input id="code" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="Pairing code"><p id="dmsg" class="warn" role="status">Hold the phone tightly and check the space around you.</p><button class="btn hot wide" data-a="go" style="margin-bottom:8px">Connect</button><button class="btn wide" data-a="x">Back</button>', {
      x: () => dlg.close(), async go() {
        audio(); const code = $('#code').value.replace(/\D/g, ''), msg = $('#dmsg'); if (code.length !== 4) return msg.textContent = 'The code has four digits.';
        try { msg.textContent = 'Asking for the motion sensor'; await Input.start('motion'); if (!set.held) await new Promise(ok => guide(ok)); if (!tuned('motion')) await new Promise(ok => practise(ok)); msg.textContent = 'Connecting'; link = await room.join('golf-' + code); } catch (e) { return msg.textContent = e.friendly ? e.message : 'Could not connect. Check the code and try again.'; }
        club();
      }
    });
  }
  /* the phone's own screen while it is the club */
  function club() {
    const it = link; it.on('gone', () => { dlg.open && dlg.close(); toast('The big screen disconnected'); home(); });
    const wait = (t, p) => { if (link !== it) return; if (dlg.open && !lkUp) return toast(t); sheet(`<h2>${t}</h2><p id="dmsg" class="warn big" role="status">${p}</p><button class="btn wide" data-a="x">Stop using this phone as the club</button>`, { x() { dlg.close(); home(); } }, true); lkUp = true; };
    it.on('quiet', m => wait('The big screen is not answering', m.data === 'away' ? 'Another tab or window is in front of the game there. Open it again and the round goes on.' : 'Check that the game is still open there and has internet. The round goes on by itself.')); it.on('offline', () => wait('This phone is offline', 'Check its Wi-Fi or mobile data. The round goes on by itself.')); it.on('back', () => lkOk('The big screen is back')); it.on('online', () => { if (!it.quiet) lkOk('Back online'); });
    it.on('lost', () => { if (G.mode !== 'control') return; G.busy = false; G.phase = 'address'; rearm(); toast('That swing did not arrive. Swing again'); });
        const ctx = m => { const c = m.data || {}; if (G.practice) { if (!c.busy) G.held = m; return; } if (c.busy) { G.busy = true; G.phase = 'wait'; Input.arm(false); V.ready = false; hint('Watch the big screen'); G.away = !!c.fly; G.fast = !!c.fast; sizeArc(); rush(); return; } G.busy = false; G.away = false; clearTimeout(G.again); follow(c); G.club = c.putt ? PUTT : P.CLUBS[0]; G.need = typeof c.need === 'number' ? clamp(c.need, 0, 1) : 1; V.putt = !!c.putt; V.target = c.putt ? num(c.ideal, 10, 60) / puttK() : c.half ? (cal().top || 220) * .5 : cal().top || 220; Input.set({ putt: !!c.putt, chip: !!c.chip, part: !!c.part }); $('#hCourse').textContent = String(c.club || '').slice(0, 30); G.phase = 'address'; sizeArc(); rush(); const kind = c.putt ? 'putt' : c.chip ? 'chip' : ''; if (kind && shorts() && !dlg.open && !learned(kind) && !passed.has(who_(Input.mode) + kind)) return practise(() => { const h = G.held || m; G.held = null; ctx(h); }, kind); rearm(); }; link.on('ctx', ctx);
        dlg.close(); G.mode = 'control'; V.mode = 'motion'; G.club = P.CLUBS[0]; V.target = cal().top || 220; $('#home').hidden = true; $('#hud').hidden = false; $('#hud').className = document.body.className = 'control'; $('#hHole').textContent = 'Phone is your club'; $('#hDist').textContent = $('#hLie').textContent = $('#hWind').textContent = ''; $('#mini').hidden = true; $('#tools').hidden = true; G.phase = 'address'; sizeArc(); rearm(); link.emit('hello', {}).catch(() => { });
  }
  /* score and speak by the big screen's rules, not by what this phone was last set to */
  function follow(c) {
    if (!LEVEL[c.level]) return; if (!mine) mine = { level: set.level, hand: set.hand, setface: set.setface, golf: set.golf }; set.level = c.level; set.hand = c.hand === 'left' ? 'left' : 'right'; set.setface = !!c.setface; if (typeof c.golf === 'boolean') set.golf = c.golf; level(); hand();
  }
  /* opened from the code on the big screen */
  const CLUB = 'truearc.club', clubIs = id => { try { id ? sessionStorage.setItem(CLUB, JSON.stringify([id, Date.now()])) : sessionStorage.removeItem(CLUB); } catch (e) { } }, clubWas = () => { try { const [id, t] = JSON.parse(sessionStorage.getItem(CLUB)) || []; return Date.now() - t < 108e5 && Pair.any(id) ? id : ''; } catch (e) { return ''; } };
  function fromCode(e) {
    const code = decodeURIComponent((location.hash.match(/^#club=(.+)/) || [])[1] || '') || !e && clubWas(), again = !/^#club=/.test(location.hash), net = Pair.any(code); if (!code) return; if (!again) history.replaceState(null, '', location.pathname + location.search);
    if (!Pair.can || !net && !Pair.valid(code)) return toast('That code did not work. Scan it again'); let g = null; const bye = () => { clubIs(); g && g.cancel(); Input.stop(); dlg.close(); };
    sheet((again ? '<h2>Go on as the club?</h2>' : '<h2>This phone is your club</h2>') + '<div id="qr" hidden role="img" aria-label="Code for the big screen"></div><p id="dmsg" class="warn big" role="status">Tap Start, then allow the motion sensor</p><button class="btn hot wide" data-a="go" style="margin-bottom:8px">Start</button><button class="btn wide" data-a="x">Cancel</button>', {
      x: bye, async go(b) {
        audio(); const msg = $('#dmsg'); b.disabled = true;
        try { msg.textContent = 'Asking for the motion sensor'; await Input.start('motion'); if (net) { msg.textContent = 'Connecting to the big screen'; g = Pair.join(code); } else { b.hidden = true; $('#qr').hidden = false; g = Pair.guest(code, $('#qr'), () => { msg.textContent = 'Not connected yet. If the big screen shows a new code, press Cancel here and scan that one. Both need the same Wi-Fi'; }); msg.textContent = 'Hold this code up to the camera on the big screen'; } const l = await g.done; if (!l) return; g = null; link = l; if (net) clubIs(code); let lost = false; l.on('gone', () => lost = true); snd.ready(); if (!set.held) await new Promise(ok => guide(ok)); if (again && cal().gain.motion) warm.add(who_('motion')); if (!tuned('motion')) await new Promise(ok => practise(ok)); if (lost) { link = null; clubIs(); toast('The big screen disconnected'); return home(); } club(); } catch (e) { console.warn('pair', e); g = null; b.hidden = b.disabled = false; $('#qr') && ($('#qr').hidden = true); if (msg.isConnected) msg.textContent = e.friendly ? e.message : navigator.onLine === false ? 'This phone is offline. Turn on Wi-Fi or mobile data, then tap Start again' : 'That did not connect. Check this phone\'s internet and tap Start again, or scan the code on the big screen again'; }
      }
    }, true);
  }
  addEventListener('hashchange', () => { fromCode(); fromLink(); });


  /* ---------- hole map ---------- */
  let mini0 = null; const mc = $('#mini'), mx = mc.getContext('2d');
  function drawMini() {
    const s = scene3, p = s.hole.path, a = p[0], b = [s.pin.x, s.pin.z], I = s.mapInfo, ang = Math.atan2(b[0] - a[0], -(b[1] - a[1])), L = Math.hypot(b[0] - a[0], b[1] - a[1]), W = mc.width, H = mc.height, k = Math.min(H * .78 / L, W / (s.mini ? 9 : 110)), cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2;
    const tf = c => { c.setTransform(1, 0, 0, 1, W / 2, H / 2); c.rotate(-ang); c.scale(k, k); c.translate(-cx, -cz); };
    if (!mini0) { mini0 = Object.assign(document.createElement('canvas'), { width: W, height: H }); const c = mini0.getContext('2d'); c.fillStyle = '#283a1b'; c.fillRect(0, 0, W, H); tf(c); c.drawImage(s.map, I.x0, I.z0, s.map.width / I.px, s.map.height / I.px); }
    mx.setTransform(1, 0, 0, 1, 0, 0); mx.drawImage(mini0, 0, 0); tf(mx); const q = G.live && G.phase === 'flight' ? G.live : G.ball; if (G.phase === 'address' && G.land) { mx.beginPath(); mx.moveTo(q.x, q.z); mx.lineTo(G.land.x, G.land.z); mx.strokeStyle = '#fffdf6'; mx.setLineDash([5 / k, 6 / k]); mx.lineWidth = 3 / k; mx.stroke(); mx.setLineDash([]); }
    const dot = (x, z, r, f) => { mx.beginPath(); mx.arc(x, z, r / k, 0, 7); mx.fillStyle = f; mx.fill(); mx.lineWidth = 2.5 / k; mx.strokeStyle = '#10231d'; mx.stroke(); }; dot(s.pin.x, s.pin.z, 7, '#d8202c'); if (G.pin) G.pin.balls.forEach((l, i) => l.forEach(b => b.end !== 'out' && dot(b.x, b.z, 5, me() ? LOOK[i][0] : '#ffe14d'))); for (const p of others()) dot(p.ball.x, p.ball.z, 6, LOOK[p.i][0]); dot(q.x, q.z, 8, me() ? LOOK[me().i][0] : '#fff');
  }

  /* ---------- every frame ---------- */
  let pt = 0, slow = 0, n = 0;
  function advance(dt, k = 1, hush = false) {
    const b = G.live; if (G.phase !== 'flight' || !b) return; const e = env(), h = 1 / 240; b.acc += Math.min(dt, Real.tv ? .25 : .05) * k; G.flyT += dt * k; const pin = scene3.pin;
    while (b.acc >= h && !b.done) { b.acc -= h; const was = b.bounced || 0; const fall_ = b.vy, aloft = b.air; P.step(b, h, e); if (aloft && b.landed && b.steep == null) b.steep = fall_ < -.55 * Math.hypot(b.vx, b.vz) - 6; if (!G.club.putt && b.air) { const c = scene3.bump(b, h); if (c) { b.tree = c; if (!hush) { snd.tree(c); Input.hits([220]); } } } if (!hush && (b.bounced || 0) > was && was < 3) { snd.land(scene3.surface(b.x, b.z), Math.min(1, .12 + Math.abs(fall_) / 20)); Input.buzz([170, 110, 70][was], 255); } if (scene3.dry(b.x, b.z) && (!b.air || !b.dry) && !scene3.out(b.x, b.z)) b.dry = { x: b.x, z: b.z }; if (b.air && scene3.dry(b.x, b.z)) b.dry = { x: b.x, z: b.z }; if (G.mode === 'play' && !b.air && Math.hypot(b.x - pin.x, b.z - pin.z) < LV().cup) { const L = LV(), v = Math.hypot(b.vx, b.vz), q = Math.hypot(b.x - pin.x, b.z - pin.z) / L.cup; if (v < L.fast * (set.level === 'easy' ? 1 : 1.12 - .75 * q)) { b.done = 'cup'; b.x = pin.x; b.z = pin.z; b.y = pin.y - .1; } else if (!b.lip && q > .5 && q < .8 && v < L.fast * 1.5 && set.level !== 'easy') { b.lip = 1; const s = (b.vx * (pin.z - b.z) - b.vz * (pin.x - b.x)) > 0 ? 1 : -1, a = .8 * s, x = b.vx; b.vx = (x * Math.cos(a) - b.vz * Math.sin(a)) * .6; b.vz = (x * Math.sin(a) + b.vz * Math.cos(a)) * .6; if (!hush) snd.lip(); } } Replay.note(b); }
    if (!G.club.putt && trailC < trailN) { const a = trailG.attributes.position; a.setXYZ(trailC++, b.x, b.y + .05, b.z); a.needsUpdate = true; trailG.setDrawRange(0, trailC); }
    if (++n % 5 === 0) { drawMini(); $('#hDist').textContent = G.mode === 'train' ? Math.round(dist(G.from, b)) + ' m' : (d => d < 20 ? d.toFixed(1) + ' m' : Math.round(d) + ' m')(dist(b, pin)); }
    const f = { x: Math.sin(G.aim), z: -Math.cos(G.aim) };
    if (mw()) { const up = innerHeight > innerWidth ? .5 : 0; eyeMini({ x: b.x, y: Math.min(b.y, 1.2), z: b.z }, f, 3.3 + up, 2 + up); lookT.set(b.x + f.x * .8, Math.min(b.y, 1.4), b.z + f.z * .8); }
    else if (G.club.putt) { eyeT.set(b.x - f.x * 3.1, b.y + 1.75, b.z - f.z * 3.1); lookT.set(b.x + f.x * 2, b.y, b.z + f.z * 2); }
    else if (G.flyT > .55) { const back = b.landed ? 11 : 17; eyeT.set(b.x - f.x * back, 0, b.z - f.z * back); eyeT.y = Math.max(b.y + (b.landed ? 5 : 3), scene3.height(eyeT.x, eyeT.z) + 3); lookT.set(b.x + f.x * 6, b.y - (b.landed ? 0 : 1), b.z + f.z * 6); } else lookT.set(b.x, b.y, b.z);
    if (b.done) { if (b.done === 'rest' && G.mode === 'play' && set.level !== 'easy' && scene3.ob(b.x, b.z)) b.done = 'out'; settle(b); }
  }
  /* Fast forward and Skip while the ball is moving. Both run the same small steps as a normal flight, so the ball always ends up in the same place */
  const FAST = 4, slowed = () => ult.pace < .99 || mo.pace < .99 || (mo.part.predator || {}).active || (mo.part.wild || {}).active, rate = () => G.fast && G.phase === 'flight' && G.flyT > .55 && !slowed() ? FAST : 1;
  const moving = () => G.mode === 'control' ? !!G.away : G.phase === 'flight' && !!G.live;
  function rush() { const on = moving(), a = $('#bFast'), b = $('#bSkip'); if (a.disabled === on) a.disabled = b.disabled = !on; if (a.classList.contains('on') !== !!G.fast) { a.classList.toggle('on', !!G.fast); a.setAttribute('aria-pressed', !!G.fast); } }
  function fast(v = !G.fast) { if (!moving()) return; G.fast = v; if (G.mode === 'control') link && link.emit('fast', { on: v }).catch(() => { }); rush(); }
  function skipBall() {
    if (!moving()) return; if (G.mode === 'control') { G.away = false; rush(); link && link.emit('skip', {}).catch(() => { }); return; }
    const b = G.live, air = b.air; for (const n of ['predator', 'wild', 'trail']) { const q = mo.part[n]; if (q && q.stop) q.stop(); } trail.visible = false; let i = 0; while (G.phase === 'flight' && i++ < 60) advance(.05, 60, true);
    eye.copy(eyeT); look.copy(lookT); if (air && b.done === 'rest') snd.land(scene3.surface(b.x, b.z), .35); rush();
  }
  $('#bFast').onclick = () => fast(); $('#bSkip').onclick = skipBall;
  /* where your club face points while you set up: a dial in the panel and an arrow on the grass */
  const aimM = new T.Mesh(new T.ShapeGeometry(new T.Shape([[-.035, .3], [-.035, 1.95], [-.13, 1.95], [0, 2.4], [.13, 1.95], [.035, 1.95], [.035, .3]].map(p => new T.Vector2(...p)))).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: .92, depthTest: false, side: T.DoubleSide, fog: false, toneMapped: false })); aimM.renderOrder = 8; aimM.rotation.order = 'YXZ'; aimM.visible = false; scene.add(aimM);
  function faceUp() {
    if (aimEl.dataset.k && G.phase !== 'address' && !G.practice || V.live && V.live.th > 12) showAim(null);
    const f = Input.face, on = G.phase === 'address' && G.mode !== 'home' && f; if (G.phase === 'address') V.face = on ? { a: faceNow(f), pad: Input.mode === 'pad' } : null;
    aimM.visible = !!(on && faceNow(f) != null && G.mode !== 'control' && scene3 && (!V.live || Math.abs(V.live.th) < 6)); if (!aimM.visible) return;
    const fa = faceNow(f), a = G.aim + fa * (V.left ? -1 : 1) * Math.PI / 180, k = G.club.putt ? .4 : 1, d = fwd(a), b = G.ball; aimM.position.set(b.x, b.y + .03, b.z); aimM.scale.setScalar(k); aimM.rotation.set(Math.atan2(scene3.height(b.x + d.x * 2.4 * k, b.z + d.z * 2.4 * k) - b.y, 2.4 * k), -a, 0); aimM.material.color.set(Grip.hue(fa));
  }
  /* the small picture of the club face beside the ball: live while you set up and swing, then what happened at the ball */
  let hitAt = 0, near0 = null; const REACH = 160;      // hands' circle plus the club, in cm: enough to turn an angle into a distance
  function nearHit(r) {
    const a = r.putt || r.turn == null ? r.face * (V.left ? -1 : 1) : r.turn * (V.left ? -1 : 1), z = r.z || 0, c = G.contact || '';
    const cm = Math.max(1, Math.round(/fat|chunk/i.test(c) ? Math.max(3, Math.abs(z) * 2.8) : /thin|top/i.test(c) ? Math.max(1, REACH * (1 - Math.cos(z / 57.3))) : 2)), t = /fat|chunk/i.test(c) ? `${cm} cm behind` : /thin|top/i.test(c) ? `${cm} cm too high` : /toe/i.test(c) ? '2 cm off, toe' : /heel/i.test(c) ? '2 cm off, heel' : 'middle of the face';
    return { a: clamp(a, -60, 60), d: 0, left: V.left, hit: t };
  }
  const clubC = $('#club'), clubG = clubC.getContext('2d'); function clubView() {
    const on = (G.mode === 'play' || G.mode === 'train') && scene3 && !link && (G.phase === 'address' || hitAt); if (clubC.hidden === !!on) { clubC.hidden = !on; if (on) sizeArc(); } if (!on || !clubC.width) return;
    if (G.phase !== 'address' && near0) return Grip.near(clubG, clubC.width, clubC.height, near0);
    const f = Input.face, S = ClubCam.S, l = V.live, cam3 = Input.mode === 'camera', th = l ? Math.abs(l.th) : 0; let a = f ? faceNow(f) : cam3 ? S.on ? S.face : null : l && l.face != null && Input.mode === 'stick' ? l.face * (V.left ? -1 : 1) : null, d = l ? 2 * REACH * Math.sin(Math.min(180, th) / 114.6) + Math.abs(l.dev || 0) * .6 : V.ready || Input.mode === 'touch' ? 0 : null;
    if (cam3) { if (!l) a = null; if (d > 70) a = null; } Grip.near(clubG, clubC.width, clubC.height, { a: a == null ? null : clamp(a, -75, 75), d, left: V.left, note: cam3 ? S.on ? 'at the ball' : 'step into view' : 'get set', stand: f && th < 4 && stand().w ? stand().w + (stand().cm ? `, ${stand().cm} cm` : '') : null });
  }
  /* a TV films golf the way television does: the camera stands still and cuts to the next place when the ball gets far away or leaves the picture. The course is then drawn once for each place, not for every picture */
  let shotT = 0, shotLand = false; const shotV = new T.Vector3();
  function tvCam(b, dt) {
    if (!b) { shotT = 0; shotLand = false; if (!eye.equals(eyeT) || !look.equals(lookT)) { eye.copy(eyeT); look.copy(lookT); plate.cut(); } return; }
    shotT += dt; const putt = G.club.putt, land = b.landed && !shotLand && !putt, d = Math.hypot(b.x - eye.x, b.y - eye.y, b.z - eye.z); shotV.set(b.x, b.y, b.z).project(cam); const side = beside(), out = shotV.z > 1 || Math.abs(shotV.x) > .92 || Math.abs(shotV.y) > .9 || side && shotV.x > .55 && shotV.y < 0;
    if (!(land || shotT > .4 && (out || d > (putt ? 11 : b.landed ? 42 : 120)))) return;
    shotT = 0; shotLand = !!b.landed; eye.copy(eyeT); look.copy(lookT); if (!putt) { const s = b.landed ? .7 : 1.3, x = b.x + b.vx * s, z = b.z + b.vz * s, f = fwd(G.aim); if (!b.landed && G.flyT <= .55) { eye.set(b.x - f.x * 17, Math.max(b.y + 3, scene3.height(b.x - f.x * 17, b.z - f.z * 17) + 3), b.z - f.z * 17); } look.set(x + f.x * 6, Math.max(b.y + b.vy * s * (b.landed ? 0 : .6), scene3.height(x, z)), z + f.z * 6); } plate.cut();
  }
  let swungAt = 0; function place(dt, t) {
    faceUp(); if (!Real.tv || beats_) clubView(); rush(); how();
    if (!scene3) return; if (mw() && G.mode === 'play' && G.phase !== 'flight') mw().idle(dt, G.ball); if (G.mode === 'home') { const p = scene3.hole.path, a = scene3.tee, e = scene3.pin, L = dist(a, e), f = { x: (e.x - a.x) / L, z: (e.z - a.z) / L }, k = Math.sin(t * .06) * .5 + .5, s = -60 + k * L * .55, side = Math.sin(t * .045) * 26; cam.position.set(a.x + f.x * s - f.z * side, Math.max(scene3.height(a.x + f.x * Math.max(0, s), a.z + f.z * Math.max(0, s)), a.y) + 27, a.z + f.z * s + f.x * side); cam.lookAt(e.x, e.y + 3, e.z); }
    else if (G.mode === 'control') { cam.position.set(scene3.tee.x, scene3.tee.y + 26, scene3.tee.z); cam.lookAt(scene3.pin.x, scene3.pin.y, scene3.pin.z); }
    else {
      const fly = G.phase === 'flight', q = rate(), k = 1 - Math.exp(-dt * q * (fly ? 5.5 : 4)); if (plate) tvCam(fly && G.live, dt * q); else { eye.lerp(eyeT, k); look.lerp(lookT, 1 - Math.exp(-dt * q * 7)); } cam.position.copy(eye); cam.lookAt(look);
      const b = fly || G.phase === 'wait' && G.live ? G.live : G.ball, d = Math.hypot(b.x - eye.x, b.y - eye.y, b.z - eye.z), small_ = G.club.putt || mw(), r = Math.max(small_ ? PUTTB : 1, d * (small_ ? .16 : .24)); ballM.position.set(b.x, b.y + .0214 * r, b.z); ballM.scale.setScalar(r); ballM.material.emissiveIntensity = G.club.putt ? 1.7 : 1; const gy = scene3.height(b.x, b.z); shade.position.set(b.x + .02 * r, gy + .02, b.z + .01 * r); shade.scale.setScalar(.03 * r);
      if (fly) { if (G.flyT < 1.1) man.userData.flow(Math.max(0, G.flyT - swungAt), t); swungAt = G.flyT; } else man.userData.flow(dt, t);      // slow motion slows the golfer too
      man.visible = manShade.visible = !(fly && G.flyT > 1) && G.phase !== 'wait';
      if (pals) pals.frame(dt * (them && still() ? mo.pace : 1), t, { ball: G.ball, aim: G.aim, left: V.left, putt: !!(G.club && G.club.putt), eye: eyeT });
    }
    sky.position.copy(cam.position); const fd = dist(cam.position, scene3.pin); scene3.flag.scale.setScalar(clamp(fd / 70, 1, 2.6)); scene3.tick(t, G.mode === 'home' || G.mode === 'control' ? null : { x: ballM.position.x, z: ballM.position.z, y: ballM.position.y, fly: G.phase === 'flight' }, cam.position);
    if (mw()) bake(0, -1, 17); else if (G.mode === 'home' || G.mode === 'control') { const d = cam.getWorldDirection(eyeW), l = Math.hypot(d.x, d.z) || 1; bake(cam.position.x + d.x / l * 105, cam.position.z + d.z / l * 105, 140); } else { const b = ballM.position, f = fwd(G.aim), putt = G.club && G.club.putt, r = putt ? 45 : 85, a = putt ? 14 : 52; bake(b.x + f.x * a, b.z + f.z * a, r); }
  }
  const eyeW = new T.Vector3();
  /* if the device can't keep up, give away the least visible things first */
  /* a step that changes nothing here answers false, and the next one is taken at once */
  const scale = (v, own) => () => { if (Real.tv && !own || ratio <= v) return false; ratio = v; layout(); }, ladder = [() => { const c = document.documentElement.classList; if (!c.contains('frost')) return false; c.remove('frost'); }, scale(1.25), () => { if (fx) fx.set.rays = false; Scenery.few = true; }, () => ult.lean(), scale(1), () => { if (!fx) return false; fx.set.bloom = false; fx.set.samples = 2; }, () => { Scenery.lean = true; sun.castShadow = false; }, scale(.8), () => { if (fx) fx.set.samples = 0; }, scale(.65)]; if (Real.tv) { const b = ratio / (Real.pick.tvr || 1); for (const k of [.8, .6]) if (k < (Real.pick.tvr || 1)) ladder.push(() => { scale(b * k, 1)(); Real.set('tvr', k); }); }      // what this TV could keep up with is remembered
  /* what this device could not keep up with is remembered, so the next visit starts smooth and nothing has to be prepared again in the middle of a hole. One step is given back for every week without trouble */
  const week = () => Date.now() / 6048e5 | 0; let taken = 0; const down = () => { while (ladder.length) { taken++; if (ladder.shift()() !== false) break; } };
  if (!Real.tv) { const l = Real.pick.steps; if (Array.isArray(l) && l[0] === Real.level) { const n = Math.min(ladder.length, Math.max(0, l[1] - Math.max(0, week() - l[2]))); while (taken < n) { taken++; ladder.shift()(); } } }
  /* the programs of the special effects are prepared one at a time while you stand at the ball, so the picture never stops at the moment of the hit */
  const RARE = new Set(['grave', 'fireworks', 'storm', 'curse', 'ghostlight']);      // to save a phone's memory, these wait until they are wanted
  let ready_ = new WeakSet(), stood = 0, tiny = null; function prebuild() {
    if (Real.tv || eased || !fx || !fx.set.bloom || ult.level === 'off') return false; let m = null; for (const c of mo.kit.root.children) { if (m) break; if (Real.touch && RARE.has(c.userData.part)) continue; c.traverse(o => { if (!m && o.material && !Array.isArray(o.material) && !ready_.has(o.material)) m = o; }); } if (!m) return false; ready_.add(m.material); if (R.properties.get(m.material).currentProgram) return true;
    const t = R.getRenderTarget(), kids = m.children; if (!tiny) tiny = new T.WebGLRenderTarget(2, 2, { type: T.HalfFloatType, depthBuffer: false }); m.children = []; try { R.setRenderTarget(tiny); R.compile(m, cam, scene); } catch (e) { console.warn('ahead', e); } m.children = kids; R.setRenderTarget(t); return true;
  }
  /* phones have little memory for a page: with the camera tracking your body, or after the page was closed for using too much, the course is drawn the light way from the start */
  let eased = false; function lighten() { if (eased || !Real.touch) return; eased = true; while (ladder.length > 3) ladder.shift()(); if (fx) fx.set.samples = 0; wide.castShadow = false; for (const l of [sun, wide]) if (l.shadow.map) { l.shadow.map.dispose(); l.shadow.map = null; } }
  if (Real.safe) lighten(); if (Real.fell) setTimeout(() => toast('The game closed last time, so the graphics are now lighter.'), 1500);
  let moved = 0; for (const e of ['pointerdown', 'pointermove', 'keydown']) addEventListener(e, () => { moved = performance.now(); }, { passive: true });
  R.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); if (Real.touch) Real.set('safe', VQ.slice(3)); if (Real.tv) Real.set('bare', VQ.slice(3) || '1'); setTimeout(() => document.hidden ? document.addEventListener('visibilitychange', () => location.reload(), { once: true }) : location.reload(), 300); });      // the device took the graphics memory back: start clean
  const burning = () => { if (!pals || ult.burns !== 'guest') return null; for (const p of match.state.players) { const q = p.id !== match.me && pals.state(p.id), e = q && shotOf(p.id, q.act.v); if (e && e[7] >= 1 && q.live && !q.live.done && !q.act.putt) return { x: q.live.x, y: q.live.y + .05, z: q.live.z, low: !!q.live.landed }; } return null; };
  const flare = dt => ult.frame(dt, G.phase === 'flight' && G.live && !G.club.putt ? { x: G.live.x, y: G.live.y + .05, z: G.live.z, low: !!G.live.landed } : burning());
  const moment = (dt, t) => { const G_ = G; if (mw()) { const G = { ...G_, mode: 'home', swings: [], scores: [] }; mo.frame(dt, t, { G, phase: 'wait', live: null, swing: null, eyeT, lookT, man, ballM, flag: scene3.flag, left: V.left, scene3, busy: true, line: trail, last: null }); return; } if (match && G.mode === 'play') { bigOne(); guest(); } mo.frame(dt, t, { G, phase: G.phase, live: G.live, swing: V.live, eyeT, lookT, man, ballM, flag: scene3 && scene3.flag, left: V.left, scene3, busy: ult.active, line: trail, last: V.last }); };
  /* the match results fill a phone's screen: no need to draw the course behind them at full speed */
  const covered = () => dlg.classList.contains('d-end') && innerWidth < 600 && innerWidth < innerHeight;
  let beats_ = 0; function frame(ms) {
    requestAnimationFrame(frame); Real.run(G.mode !== 'home' || Input.mode === 'camera'); if (fitting) { if (ms - pt > 24) { pt = ms; fitting.frame(ms); } return; } if (Replay.on) { pt = ms; if (pals) unpeek(); return Replay.frame(ms); } if (flat && G.mode === 'home') return; if (Grip.on || Guide.now || window.__ayun && __ayun.hold) return; if (dlg.open && (G.mode === 'home' || covered()) && ms - pt < 240) return; const calm = eased || G.mode === 'home' || G.mode === 'control' || Real.tv && G.phase === 'address' && !V.live && !hitAt && ms - moved > 1500; if (ms - pt < (calm ? 31 : 15)) return; const dt = Math.min(Real.tv ? .2 : .1, (ms - pt) / 1000 || .016); pt = ms; if (dlg.open && (G.mode === 'home' || covered()) || document.hidden) slow = 0; else if (peeked) { if (dt > .06) peekBad++; } else if (dt > (calm ? .042 : .036)) slow += dt > .06 ? 2 : 1; else slow = Math.max(0, slow - .5); if (slow > (Real.tv ? 10 : 24) && ladder.length) { slow = 0; down(); if (!Real.tv) Real.set('steps', [Real.level, taken, week()]); if (ladder.length < 4 && Real.level !== 'light' && Real.pick.level === 'auto') Real.set('slow', true); }
    advance(dt * ult.pace * mo.pace, rate()); place(dt, ms / 1000); flare(dt); moment(dt, ms / 1000); draw(); if (G.phase === 'address' && !V.live && (G.mode === 'play' || G.mode === 'train')) { if (++stood > 45 && stood % 3 === 0) prebuild(); } else stood = 0; if (pals && fx) peek(); if (G.mode !== 'home' && (!Real.tv || (beats_ ^= 1))) ArcView.draw();
  }
  /* the best shot again (js/replay.js). It borrows the course, the golfer and the ball, and puts the last hole back when it closes */
  let rep = null; Replay.init({ R, cam, scene, man, ball: ballM, shade, feet: manShade, draw, layout, ratio: () => ratio, sound: () => set.sound !== 'off', course: () => scene3, keep: () => [scene3.group, sky],
    air(t, b, f) { if (mw() && rep) mw().at = rep.mt + (b.fly ? f : 0); sky.position.copy(cam.position); scene3.flag.scale.setScalar(clamp(dist(cam.position, scene3.pin) / 70, 1, 2.6)); scene3.tick(t, b, cam.position); mw() ? bake(0, -1, 17) : bake(b.x, b.z, 85); },
    go(s) { rep = s; const was = [scene3.id, scene3.n], w = G.wind, wear_ = [ballM.material.color.clone(), V.left]; const to = (id, n) => { if (scene3.id !== id || scene3.n !== n) { mount(id, n); G.wind = w; Ambience.wind = w.s; } }; to(s.course, s.n); return () => { to(...was); rep = null; if (mw()) mw().at = null; ballM.material.color.copy(wear_[0]); V.left = wear_[1]; }; },
    async dress(s) { const p = G.ps.length > 1 ? G.ps[s.me] : null; await man.userData.who(p ? p.who : set.who); man.userData.player(p ? p.i : 0); if (p) ballM.material.color.set(LOOK[p.i][0]); },
    pose(s) { const q = [G.ball, G.club, G.aim]; Object.assign(G, { ball: s.from, club: s.club, aim: s.aim }); V.left = s.left; place3(); [G.ball, G.club, G.aim] = q; } });
  /* the handle our own tests use: only when the game runs from this computer, never on the public website */
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__ayun = { G, get match() { return match; }, mates, mateM, others, choose, fresh, uncup, marks: [dots, ring, trail, manShade, ballM, shade], golfer: k => man.userData.who(k), get room() { return fitting; }, get worn() { return Wardrobe.kit(me() ? me().fit : set.fit, at.i, (me() || set).who); }, man, set, holding, startHole, me, next, handOver, act, shot, advance, stance, enter, home, holed, hold: false, ult, step(dt = 1 / 60, t = 1) { advance(dt * ult.pace * mo.pace, rate()); place(dt, t); flare(dt); moment(dt, t); }, prebuild, down, get slowed() { return [taken, ladder.length, ratio]; }, render() { draw(); if (pals && fx) peek(); ArcView.draw(); }, get pals() { return pals; }, get showing() { return showing; }, get big() { return big; }, get them() { return them; }, toldBig, fx, mo, wide, get scene3() { return scene3; }, scene, cam, R, eyeT, lookT, eye, look, plate };

  (async () => {
    { const i = $('#loadpic'), k = set.course; if (k && k !== 'saujana' || window.AYUN_PIC) { i.onerror = () => { i.onerror = null; i.src = pic('saujana', 'a'); }; i.src = pic(k || 'saujana', 'a'); } }
    try { list = window.AYUN_DATA ? AYUN_DATA.courses : await (await fetch('data/courses.json' + VQ)).json(); pct(35); if (!info(set.course)) set.course = 'saujana'; await course(set.course); pct(45); if (!flat) { try { await Real.load(k => pct(45 + k * 35)); daylight(); } catch (e) { console.warn('photos', e); } pct(80); $('#loadtxt').textContent = `Growing trees at ${info(set.course).title}`; await new Promise(r => setTimeout(r, 40)); mount(set.course, showcase()); } pct(100); home(); $('#load').classList.add('off'); requestAnimationFrame(frame); fromCode(); fromLink(); online(); fresh(); }
    catch (e) { console.error(e); $('#loadtxt').textContent = 'The game could not load here. Check your connection and that 3D graphics are on, then reload.'; }
  })();
})();
