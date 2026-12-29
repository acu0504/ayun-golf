/* The dressing room: every player picks clothes for their golfer. The cloth itself is dyed in people.js; this is the choice, the ready-made outfits and the screen */
const Wardrobe = (() => {
  const T = THREE, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /* what players 1 to 4 wear until they choose something else */
  const BASE = [{ shirt: '#151412', legs: '#1f1d1b', trim: '#c9a04a', scarf: '#c4a25a', cap: '#141311' }, { shirt: '#d8a91c', legs: '#23252b', trim: '#1d1e22', scarf: '#33353c', cap: '#d8a91c' }, { shirt: '#cf5420', legs: '#2c3036', trim: '#f3ede2', scarf: '#efe6d6', cap: '#f1ece2' }, { shirt: '#1f6fae', legs: '#dcd8cc', trim: '#f4f6f8', scarf: '#e9eef2', cap: '#174f7d' }];
  const PLAIN = { pt: 0, pl: 0, ps: 0, legs2: '#c9a04a', scarf2: '#f4f1e8', trim3: '', legs3: '', sl: '', lg: 'long', shoes: '#1b1b1c', glove: '#f1f0ec', hat: '', glasses: 0 };
  const COLOURS = { White: '#f4f1e8', Sand: '#d9c7a0', Grey: '#8d9296', Charcoal: '#33363b', Black: '#151412', Gold: '#c9a04a', Yellow: '#f0c419', Orange: '#e0661b', Red: '#c22430', Burgundy: '#6d1a2c', Pink: '#ef8fae', Purple: '#6a3f98', Navy: '#1b2a4a', Blue: '#1f6fbe', 'Sky blue': '#8cc3ea', Teal: '#12807d', Green: '#1f6b3c', Lime: '#a5cf3a', Mint: '#aee0c8', Brown: '#6b4a30' };
  const C = COLOURS, PAT = ['Plain', 'Wide stripes', 'Thin stripes', 'Pinstripes', 'Colour sleeves', 'Chest band', 'Half and half', 'Small checks', 'Tartan', 'Dots', 'Argyle', 'Flowers', 'Fade', 'Zigzag', 'V-neck vest', 'Jumper and collar', 'Speckle', 'Window checks', 'Fine checks'];
  const LEGS = { 0: 'Plain', 4: 'Side stripe', 3: 'Pinstripes', 7: 'Small checks', 17: 'Window checks', 8: 'Tartan', 11: 'Flowers' }, SCARF = { 0: 'Plain', 9: 'Dots', 11: 'Flowers', 1: 'Stripes', 8: 'Tartan', 12: 'Fade', 13: 'Zigzag' }, HATS = { cap: 'Cap', visor: 'Visor', back: 'Cap backwards', flat: 'Flat cap', bucket: 'Bucket hat', sun: 'Sun hat', none: 'No hat' };
  const O = (name, shirt, trim, pt, legs, legs2, pl, cap, hat, scarf, scarf2, ps, shoes, more) => [name, { shirt: C[shirt], trim: C[trim], pt, legs: C[legs], legs2: C[legs2], pl, cap: C[cap], hat, scarf: C[scarf], scarf2: C[scarf2], ps, shoes: C[shoes], ...more }];
  const OUTFITS = [
    ['Black and gold', { ...BASE[0] }],
    O('Lemon vest', 'Yellow', 'Navy', 14, 'Navy', 'Grey', 17, 'Navy', 'cap', 'Navy', 'Yellow', 0, 'Black', { sl: 'short', glasses: 1 }),
    O('Lakeside', 'Red', 'White', 15, 'White', 'Red', 0, 'White', 'visor', 'White', 'Red', 0, 'White', { sl: 'long', lg: 'skirt' }),
    O('Speckle', 'Blue', 'Navy', 16, 'Charcoal', 'Blue', 0, 'Navy', 'cap', 'Navy', 'Blue', 0, 'White', { sl: 'short', lg: 'shorts' }),
    O('Backswing', 'Sand', 'Brown', 18, 'Charcoal', 'Sand', 0, 'Black', 'flat', 'Brown', 'Sand', 0, 'Black', { sl: 'short', glasses: 1 }),
    O('Marmalade', 'Orange', 'Orange', 0, 'Orange', 'Blue', 8, 'Sky blue', 'bucket', 'Sky blue', 'Orange', 0, 'White', { sl: 'short', legs3: C.White }),
    O('Diamonds', 'Grey', 'Red', 10, 'White', 'Grey', 0, 'White', 'cap', 'Red', 'White', 0, 'White', { sl: 'long', trim3: C.White }),
    O('Navy vest', 'Navy', 'White', 14, 'Navy', 'White', 0, 'Navy', 'cap', 'White', 'Navy', 0, 'White', { sl: 'short' }),
    O('Clubhouse', 'White', 'Navy', 0, 'Navy', 'White', 0, 'White', 'cap', 'Navy', 'White', 0, 'White'),
    O('Harbour', 'White', 'Navy', 1, 'Sand', 'Navy', 0, 'Navy', 'cap', 'Navy', 'White', 1, 'White'),
    O('Old school', 'White', 'Burgundy', 10, 'Charcoal', 'White', 0, 'Burgundy', 'bucket', 'Burgundy', 'White', 0, 'Brown', { glove: C.White }),
    O('Highland', 'Navy', 'White', 0, 'Red', 'Navy', 8, 'Navy', 'cap', 'Red', 'Navy', 8, 'White'),
    O('Garden', 'White', 'Pink', 11, 'White', 'Pink', 0, 'Pink', 'visor', 'Pink', 'White', 11, 'White', { glasses: 1 }),
    O('Batik night', 'Navy', 'Gold', 11, 'Black', 'Gold', 0, 'Navy', 'cap', 'Gold', 'Navy', 11, 'Black'),
    O('Sunset', 'Orange', 'Burgundy', 12, 'Burgundy', 'Orange', 0, 'Burgundy', 'visor', 'Orange', 'Burgundy', 12, 'White'),
    O('Island', 'Teal', 'Yellow', 11, 'White', 'Teal', 0, 'Sand', 'sun', 'Teal', 'Yellow', 11, 'Sand', { glasses: 1 }),
    O('Sprint', 'Charcoal', 'Lime', 5, 'Charcoal', 'Lime', 4, 'Lime', 'visor', 'Charcoal', 'Lime', 0, 'Lime', { glasses: 1, glove: C.Black }),
    O('Ice', 'White', 'Sky blue', 13, 'Sky blue', 'White', 0, 'Sky blue', 'cap', 'Sky blue', 'White', 13, 'White'),
    O('Picnic', 'White', 'Red', 7, 'Navy', 'Red', 0, 'Red', 'bucket', 'Red', 'White', 0, 'White'),
    O('Two sides', 'Purple', 'Yellow', 6, 'Black', 'Yellow', 4, 'Purple', 'cap', 'Purple', 'Yellow', 0, 'Yellow'),
    O('Fairway', 'Mint', 'Green', 4, 'Green', 'White', 0, 'Green', 'cap', 'Green', 'Mint', 9, 'White'),
    O('City', 'Grey', 'Black', 3, 'Black', 'Grey', 3, 'Black', 'none', 'Grey', 'Black', 0, 'Black', { glasses: 1, glove: C.Black }),
    O('Sweet', 'Pink', 'White', 9, 'Purple', 'Pink', 7, 'White', 'bucket', 'Purple', 'Pink', 9, 'Pink')
  ];
  const HEX = /^#[0-9a-f]{6}$/i, base = i => ({ ...PLAIN, ...BASE[i] || BASE[0] });
  /* only known things are ever worn, whatever was saved */
  function kit(fit, i = 0) {
    const o = base(i), f = fit && typeof fit === 'object' ? fit : {}; for (const k of ['shirt', 'trim', 'legs', 'legs2', 'scarf', 'scarf2', 'cap', 'shoes', 'glove']) if (HEX.test(f[k])) o[k] = f[k]; for (const k of ['trim3', 'legs3']) if (HEX.test(f[k])) o[k] = f[k]; if (f.sl === 'short' || f.sl === 'long') o.sl = f.sl; if (f.lg === 'shorts' || f.lg === 'skirt') o.lg = f.lg;
    const has = (l, k) => (typeof k === 'number' || typeof k === 'string') && Object.prototype.hasOwnProperty.call(l, k), num = (l, k) => has(l, k) && Number.isInteger(+k); if (num(PAT, f.pt)) o.pt = +f.pt; if (num(LEGS, f.pl)) o.pl = +f.pl; if (num(SCARF, f.ps)) o.ps = +f.ps; if (has(HATS, f.hat)) o.hat = f.hat; o.glasses = f.glasses ? 1 : 0; return o;
  }

  /* the same choice as one short line of text, for the other players in an online match. No clothes chosen: the line stops after the hand, and the kit of that player's number is worn */
  const WHO = { m: 'man', w: 'woman', h: 'hijab' }, INK = ['shirt', 'trim', 'legs', 'legs2', 'scarf', 'scarf2', 'cap', 'shoes', 'glove', 'trim3', 'legs3'], SL = { s: 'short', l: 'long' }, LG = { s: 'shorts', k: 'skirt', l: 'long' }, code = (l, v) => Object.keys(l).find(k => l[k] === v) || '';
  function pack(who, left, fit) {
    const a = [code(WHO, who) || 'm', left ? 1 : 0]; if (fit && typeof fit === 'object') { const o = kit(fit); a.push(...INK.map(k => (o[k] || '').slice(1).toLowerCase()), code(SL, o.sl), code(LG, o.lg), o.pt, o.pl, o.ps, o.hat, o.glasses); } return a.join(',');
  }
  /* null if the line isn't one of ours */
  function unpack(s) {
    const a = typeof s === 'string' && s.length <= 160 ? s.split(',') : [], own = (l, k) => Object.prototype.hasOwnProperty.call(l, k); if (a.length !== 2 && a.length !== 20 || !own(WHO, a[0]) || !/^[01]$/.test(a[1])) return null; const o = { who: WHO[a[0]], left: a[1] === '1', fit: null }; if (a.length === 2) return o;
    const c = a.slice(2, 13), [sl, lg, pt, pl, ps, hat, gl] = a.slice(13); if (!c.every((h, i) => /^[0-9a-f]{6}$/.test(h) || i > 8 && !h) || sl && !own(SL, sl) || !own(LG, lg) || ![pt, pl, ps].every(n => /^\d{1,2}$/.test(n)) || hat && !own(HATS, hat) || !/^[01]$/.test(gl)) return null;
    const f = { sl: SL[sl] || '', lg: LG[lg], pt: +pt, pl: +pl, ps: +ps, hat, glasses: +gl }; c.forEach((h, i) => { if (h) f[INK[i]] = '#' + h; }); o.fit = kit(f); return o;
  }

  /* little drawings for the buttons, with the same patterns */
  let uid = 0; function swatch(k, a, b) {
    const id = 'wp' + ++uid, box = (w, h, s) => `<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse"><rect width="${w}" height="${h}" fill="${a}"/>${s}</pattern>`, r = (x, y, w, h, o = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${b}" opacity="${o}"/>`;
    const D = { 1: [8, 8, r(0, 0, 8, 4)], 2: [8, 4, r(0, 0, 8, 1.3)], 3: [4, 8, r(0, 0, .8, 8)], 7: [4, 4, r(0, 0, 2, 4, .5) + r(0, 0, 4, 2, .5)], 18: [2.4, 2.4, r(0, 0, 1.2, 2.4, .5) + r(0, 0, 2.4, 1.2, .5)], 17: [8, 8, r(0, 0, .9, 8, .8) + r(0, 0, 8, .9, .8)], 16: [6, 6, r(0, 1, 2, 1.4) + r(3, 0, 1.4, 2) + r(2, 3, 2.4, 1.2) + r(5, 3, 1, 2) + r(0, 4.6, 1.6, 1.4)], 8: [11, 11, r(0, 0, 4, 11, .45) + r(0, 0, 11, 4, .45) + r(7, 0, 1, 11) + r(0, 7, 11, 1)], 9: [5, 5, `<circle cx="2.5" cy="2.5" r="1.1" fill="${b}"/>`], 10: [9, 13, `<path d="M4.500 0L9 6.500L4.500 13L0 6.500Z" fill="${b}"/>`], 11: [11, 11, [0, 72, 144, 216, 288].map(d => `<ellipse cx="5.500" cy="2.900" rx="1.300" ry="2.300" fill="${b}" transform="rotate(${d} 5.500 5.500)"/>`).join('')], 13: [8, 7, `<path d="M0 5L4 1L8 5" fill="none" stroke="${b}" stroke-width="2.200" stroke-linecap="butt" stroke-linejoin="miter"/>`] }[k];
    if (D) return [box(...D), `url(#${id})`]; if (k === 12) return [`<linearGradient id="${id}" x2="0" y2="1"><stop offset=".2" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`, `url(#${id})`]; return ['', a];
  }
  const SKIN = '#c98f6a', slOf = (o, who) => o.sl || (who === 'woman' ? 'short' : 'long');
  function top(o, y = 0, who = 'man') {
    const [d, f] = swatch(o.pt, o.shirt, o.trim), over = o.pt === 4 || o.pt === 14, sl = over ? o.trim : o.pt === 10 ? o.shirt : f, short = who !== 'hijab' && slOf(o, who) === 'short', arm = 'M15 3L4 9L1 25L9 27L13 16Z M33 3L44 9L47 25L39 27L35 16Z', P = (p, c) => `<path d="${p}" fill="${c}"/>`;
    return `${d ? `<defs>${d}</defs>` : ''}<g transform="translate(0 ${y})" stroke="#10231d33" stroke-width=".8">${P(arm, short ? SKIN : sl)}${short ? P('M15 3L4 9L2.500 17L11 20L13 16Z M33 3L44 9L45.500 17L37 20L35 16Z', sl) : ''}${P('M15 3Q24 8 33 3L36 12V34H12V12Z', f)}${o.pt === 6 ? P('M24 5.500Q29 5.500 33 3L36 12V34H24Z', o.trim) + P(short ? 'M33 3L44 9L45.500 17L37 20L35 16Z' : 'M33 3L44 9L47 25L39 27L35 16Z', o.trim) : ''}${o.pt === 5 ? P('M12 14H36V21H12Z', o.trim) : ''}${o.pt === 14 ? P('M17 4Q24 7 31 4L24 18Z', o.trim) : ''}${o.pt === 15 ? P('M17 4Q24 7 31 4L28 10L24 7L20 10Z', o.trim) : ''}${o.pt === 10 && o.trim3 ? P('M24 8L28.500 14.500L24 21L19.500 14.500Z M15 8L19.500 14.500L15 21L12 16V12Z M33 8L36 12V16L33 21L28.500 14.500Z', o.trim3) : ''}</g>`;
  }
  function doll(o, who) {
    const hat = o.hat || (who === 'hijab' ? 'none' : 'cap'), [ld, lf] = swatch(o.pl, o.legs, o.legs2), [sd, sf] = who === 'hijab' ? swatch(o.ps, o.scarf, o.scarf2) : ['', ''], long = who === 'hijab', lg = long ? 'long' : o.lg === 'skirt' && who !== 'woman' ? 'shorts' : o.lg || 'long', bare = lg !== 'long';
    const H = { cap: `<path d="M17 9A7 7 0 0 1 31 9L36 10.500H17Z" fill="${o.cap}"/>`, visor: `<path d="M17 7H31L36 10.500H17Z" fill="${o.cap}"/>`, back: `<path d="M17 9A7 7 0 0 1 31 9V10.500H12Z" fill="${o.cap}"/>`, flat: `<path d="M16 9.500Q15 3 25 3Q32 3.500 31.500 8.500L30 9.500L13 11Z" fill="${o.cap}"/>`, bucket: `<path d="M18 2H30L31 7L34 11H14L17 7Z" fill="${o.cap}"/>`, sun: `<path d="M18 2H30L31 8H39V10H9V8H17Z" fill="${o.cap}"/>`, none: '' }[hat];
    return `<svg viewBox="0 0 48 84" aria-hidden="true"><defs>${ld}${sd}</defs><path d="M14 48H34L35 80H26L24 56L22 80H13Z" fill="${bare ? SKIN : lf}" stroke="#10231d33" stroke-width=".8"/>${bare ? `<path d="M13 76H22V80H13Z M26 76H35V80H26Z" fill="#fff"/><path d="${lg === 'skirt' ? 'M14 48H34L38 64H10Z' : 'M14 48H34L34.800 65H25L24 56L23 65H13.200Z'}" fill="${lf}" stroke="#10231d33" stroke-width=".8"/>` : ''}${o.pl === 4 && !bare ? `<path d="M13.500 50L12.800 80H15L15.500 50ZM34.500 50L35.200 80H33L32.500 50Z" fill="${o.legs2}"/>` : ''}<path d="M12 80H22V83H10ZM36 80H26V83H38Z" fill="${o.shoes}"/>${long ? '<circle cx="24" cy="11" r="6" fill="#c98f6a"/>' : `<circle cx="24" cy="11" r="6.500" fill="${who === 'woman' ? '#3a2418' : '#c98f6a'}"/><path d="M18 9H30V13A6 6 0 0 1 18 13Z" fill="#c98f6a"/>`}${top(o, 17, who)}${long ? `<path fill-rule="evenodd" d="M24 2A9 9 0 0 1 33 11L36 25Q24 34 12 25L15 11A9 9 0 0 1 24 2ZM24 6A5 6 0 0 0 24 17A5 6 0 0 0 24 6Z" fill="${sf}" stroke="#10231d33" stroke-width=".8"/>` : ''}<g stroke="#10231d55" stroke-width=".7">${H}</g>${o.glasses ? '<path d="M18.500 10.800H29.500V12.500Q27 15 24.800 12L24 11.800L23.200 12Q21 15 18.500 12.500Z" fill="#101114"/>' : ''}</svg>`;
  }
  const patch = (k, a, b) => { if (k === 4 || k === 5 || k === 6 || k === 10 || k === 14 || k === 15) return `<svg viewBox="0 0 48 36" aria-hidden="true">${top({ pt: k, shirt: a, trim: b })}</svg>`; const [d, f] = swatch(k, a, b); return `<svg viewBox="0 0 48 36" aria-hidden="true"><defs>${d}</defs><rect width="48" height="36" rx="6" fill="${f}"/></svg>`; };
  const legPatch = (k, a, b) => { const [d, f] = swatch(k, a, b); return `<svg viewBox="0 0 48 36" aria-hidden="true"><defs>${d}</defs><path d="M14 1H34L37 35H26L24 12L22 35H11Z" fill="${f}" stroke="#10231d33"/>${k === 4 ? `<path d="M13.800 3L11 35H14L16 3ZM34.200 3L37 35H34L32 3Z" fill="${b}"/>` : ''}</svg>`; };

  /* a plain stage of its own, much lighter to draw than a course. It borrows the game's one graphics context, so a phone needs no second */
  function stage(R, man, env) {
    const sc = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, .1, 60), sun = new T.DirectionalLight('#fff0dc', 3.1), size = new T.Vector2(); sc.environment = env; sc.background = new T.Color('#0d3b2e');
    sun.position.set(-2.4, 4.4, 3.4); sun.castShadow = true; sun.shadow.mapSize.setScalar(1024); Object.assign(sun.shadow.camera, { left: -1.4, right: 1.4, top: 2.2, bottom: -1.4, near: 1, far: 12 }); sun.shadow.normalBias = .012; sun.shadow.radius = 3; const rim = new T.DirectionalLight('#cfe6ff', 1.1); rim.position.set(3, 3, -3); sc.add(sun, rim, new T.HemisphereLight('#d9e8f5', '#5f7350', 1.9));
    const c = Object.assign(document.createElement('canvas'), { width: 4, height: 256 }), g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, '#5f97b5'); l.addColorStop(.46, '#cfe0dc'); l.addColorStop(.52, '#7da05c'); l.addColorStop(1, '#2f6137'); g.fillStyle = l; g.fillRect(0, 0, 4, 256); const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace;
    const wall = new T.Mesh(new T.SphereGeometry(20, 24, 24), new T.MeshBasicMaterial({ map, side: T.BackSide, toneMapped: false, depthWrite: false })), floor = new T.Mesh(new T.CircleGeometry(1.05, 64).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#4c7f3c', roughness: 1, envMapIntensity: .3 })), edge = new T.Mesh(new T.CylinderGeometry(1.05, 1.09, .07, 64, 1, true), new T.MeshStandardMaterial({ color: '#c9a04a', roughness: .5 })); wall.position.y = 1; floor.receiveShadow = true; edge.position.y = -.036; sc.add(wall, floor, edge);
    const home = man.parent, was = { p: man.position.clone(), q: man.quaternion.clone(), v: man.visible, tm: R.toneMapping, ex: R.toneMappingExposure, au: R.shadowMap.autoUpdate, pr: R.getPixelRatio() }, sharp = Math.max(was.pr, Math.min(devicePixelRatio || 1, 2)); sc.add(man);
    const VIEW = { all: [.9, 5.1], top: [1.2, 3], head: [1.6, 1.75], feet: [.5, 2.9] }; let y = .9, d = 5.1, turn = .35, spin = 0, rect = null, goal = VIEW.all;
    return {
      look(k) { goal = VIEW[k]; }, drag(dx) { turn += dx * .011; spin = 0; }, fit(el) { const b = el.getBoundingClientRect(); rect = b.width > 9 && b.height > 9 ? b : null; },
      frame(dt, t, still) {
        if (!rect) return; const k = still ? 1 : 1 - Math.exp(-dt * 6), a = rect.width / rect.height; y += (goal[0] - y) * k; d += (goal[1] - d) * k; const far = d * Math.max(1, .56 / a); cam.aspect = a; cam.updateProjectionMatrix(); cam.position.set(0, y + far * .07, far); cam.lookAt(0, y, 0);
        man.visible = true; man.position.set(0, 0, 0); man.rotation.set(0, turn + (still ? 0 : Math.sin(t * .45) * .22), 0); man.userData.idle(t);
        if (R.getPixelRatio() !== sharp) R.setPixelRatio(sharp); R.getSize(size); R.setRenderTarget(null); R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = .95; R.shadowMap.autoUpdate = true; R.setScissorTest(false); R.setViewport(rect.left, size.y - rect.bottom, rect.width, rect.height); R.render(sc, cam); R.setViewport(0, 0, size.x, size.y);
      },
      end() { home.add(man); man.position.copy(was.p); man.quaternion.copy(was.q); man.visible = was.v; R.setPixelRatio(was.pr); R.toneMapping = was.tm; R.toneMappingExposure = was.ex; R.shadowMap.autoUpdate = was.au; if (sun.shadow.map) sun.shadow.map.dispose(); for (const m of [wall, floor, edge]) { m.geometry.dispose(); m.material.dispose(); } map.dispose(); sc.environment = null; }
    };
  }

  /* the screen. o: R, man, env, dlg, sheet, who, fit, i, name, WHO, done(who, fit) or back() */
  function open(o) {
    let fit = kit(o.fit, o.i), who = o.who, tab = 'outfits', over = false; const still = matchMedia('(prefers-reduced-motion:reduce)').matches, st = stage(o.R, o.man, o.env), { dlg } = o;
    const dress = () => o.man.userData.dress(fit), TAB = () => ({ outfits: 'Outfits', top: 'Top', legs: 'Bottoms', ...(who === 'hijab' ? { scarf: 'Scarf' } : {}), hat: 'Hat', more: 'Extras' });
    const pick = (label, k, list, on) => `<div class="set">${label} <div>${list.map(([v, n]) => `<button data-a="v" data-k="${k}" data-v="${v}" class="${v === on ? 'on' : ''}" aria-pressed="${v === on}">${n}</button>`).join('')}</div></div>`;
    const row = (label, k, or) => `<h3>${label}</h3><div class="wc" role="group" aria-label="${label}">${Object.entries(COLOURS).map(([n, c]) => `<button data-a="c" data-k="${k}" data-v="${c}" aria-label="${n}" title="${n}" aria-pressed="${c === (fit[k] || or)}" style="--c:${c}"></button>`).join('')}</div>`;
    const pats = (label, k, list, draw, a, b) => `<h3>${label}</h3><div class="wg" role="group" aria-label="${label}">${list.map(([v, n]) => `<button data-a="v" data-k="${k}" data-v="${v}" aria-pressed="${String(v) === String(fit[k])}">${draw(+v, a, b)}<span>${n}</span></button>`).join('')}</div>`;
    const hatNow = () => fit.hat || (who === 'hijab' ? 'none' : 'cap');
    const BODY = {
      outfits: () => `<div class="wg wo" role="group" aria-label="Ready-made outfits">${OUTFITS.map(([n, f], i) => `<button data-a="o" data-v="${i}" aria-pressed="${same(kit(f, 0), fit)}">${doll(kit(f, 0), who)}<span>${n}</span></button>`).join('')}</div>`,
      top: () => (who === 'hijab' ? '' : pick('Sleeves', 'sl', [['short', 'Short'], ['long', 'Long']], slOf(fit, who))) + pats('Pattern', 'pt', PAT.map((n, i) => [i, n]), patch, fit.shirt, fit.trim) + row('Colour', 'shirt') + row(fit.pt ? 'Second colour and trim' : 'Trim', 'trim') + (fit.pt === 8 || fit.pt === 10 ? row('Third colour', 'trim3', fit.trim) : ''),
      legs: () => { const lg = who === 'hijab' ? 'long' : fit.lg === 'skirt' && who !== 'woman' ? 'shorts' : fit.lg, sk = lg === 'skirt'; return (who === 'hijab' ? '' : pick('Length', 'lg', [['long', 'Trousers'], ['shorts', 'Shorts'], ...(who === 'woman' ? [['skirt', 'Skirt']] : [])], lg)) + (sk ? '' : pats('Pattern', 'pl', Object.entries(LEGS), legPatch, fit.legs, fit.legs2)) + row('Colour', 'legs') + (fit.pl && !sk ? row('Second colour', 'legs2') : '') + (fit.pl === 8 && !sk ? row('Third colour', 'legs3', fit.legs2) : ''); },
      scarf: () => pats('Pattern', 'ps', Object.entries(SCARF), patch, fit.scarf, fit.scarf2) + row('Colour', 'scarf') + (fit.ps ? row('Second colour', 'scarf2') : ''),
      hat: () => `<h3>Hat</h3><div class="wg" role="group" aria-label="Hat">${Object.entries(HATS).map(([k, n]) => `<button data-a="v" data-k="hat" data-v="${k}" aria-pressed="${k === hatNow()}">${doll({ ...fit, hat: k }, who).replace('0 0 48 84', '4 -1 40 30')}<span>${n}</span></button>`).join('')}</div>${hatNow() === 'none' ? '' : row('Colour', 'cap')}`,
      more: () => `<div class="set">Sunglasses <div>${[[0, 'Off'], [1, 'On']].map(([v, n]) => `<button data-a="v" data-k="glasses" data-v="${v}" class="${v === fit.glasses ? 'on' : ''}" aria-pressed="${v === fit.glasses}">${n}</button>`).join('')}</div></div>${row('Shoes', 'shoes')}${row('Glove', 'glove')}`
    };
    const same = (a, b) => Object.keys(PLAIN).concat(Object.keys(BASE[0])).every(k => k === 'hat' ? !a.hat || !b.hat || a.hat === b.hat : a[k] === b[k]);
    const body = keep => { const el = dlg.querySelector('#wb'), y = el.scrollTop, f = document.activeElement, id = keep && f && f.dataset && f.dataset.a ? [f.dataset.a, f.dataset.k, f.dataset.v] : null; el.innerHTML = BODY[tab](); el.scrollTop = keep ? y : 0; if (id) { const b = [...el.querySelectorAll('button')].find(b => b.dataset.a === id[0] && b.dataset.k === id[1] && b.dataset.v === id[2]); if (b) b.focus({ preventScroll: true }); } };
    const tabs = () => { const t = TAB(); if (!t[tab]) tab = 'outfits'; dlg.querySelector('#wt').innerHTML = Object.entries(t).map(([k, n]) => `<button data-a="t" data-v="${k}" aria-pressed="${k === tab}">${n}</button>`).join(''); st.look({ top: 'top', scarf: 'head', hat: 'head', more: 'all' }[tab] || 'all'); };
    const size = () => { const e = dlg.querySelector('#wst'); if (e) st.fit(e); };
    function end(keep) { if (over) return; over = true; removeEventListener('resize', size); dlg.classList.remove('ward'); document.body.classList.remove('dressing'); st.end(); o.man.userData.stand(false); o.man.userData.dress(null); dlg.close(); keep ? o.done(who, fit) : o.back(); }
    function surprise() {
      const one = l => l[Math.random() * l.length | 0], N = Object.values(COLOURS), calm = ['White', 'Sand', 'Grey', 'Charcoal', 'Black', 'Navy'].map(n => C[n]), loud = N.filter(c => !calm.includes(c)), a = one(loud), b = one([...calm, one(loud)].filter(c => c !== a)), flip = Math.random() < .5, busy = Math.random() < .25, l = one(calm);
      fit = { ...fit, trim3: '', legs3: '', sl: one(['short', 'short', 'long']), lg: one(who === 'woman' ? ['long', 'shorts', 'skirt'] : ['long', 'long', 'shorts']), shirt: flip ? a : b, trim: flip ? b : a, pt: Math.random() * PAT.length | 0, legs: l, legs2: l === a ? b : a, pl: busy ? +one(Object.keys(LEGS)) : 0, scarf: flip ? b : a, scarf2: flip ? a : b, ps: Math.random() < .5 ? +one(Object.keys(SCARF)) : 0, cap: one([a, b, C.White]), hat: one(who === 'hijab' ? ['none', 'none', 'none', 'cap', 'visor'] : ['cap', 'cap', 'visor', 'back', 'flat', 'bucket', 'sun']), shoes: one([C.White, C.Black, a]), glove: one([C.White, C.White, C.Black, a]), glasses: Math.random() < .35 ? 1 : 0 };
    }
    document.body.classList.add('dressing'); dlg.classList.add('ward');
    o.sheet(`<div id="wst" role="img" aria-label="Your golfer in the chosen clothes"><span>Drag to turn</span></div><section id="wp"><header><h2 tabindex="-1" autofocus>${esc(o.name ? `Dress ${o.name}` : 'Dress your golfer')}</h2><div class="set"><span>Golfer</span><div id="ww"></div></div><nav id="wt"></nav></header><div id="wb"></div><footer><button class="btn" data-a="s">Surprise me</button><button class="btn" data-a="x">Cancel</button><button class="btn hot" data-a="ok">Wear this</button></footer></section>`, {
      t(b) { tab = b.dataset.v; tabs(); body(); [...dlg.querySelectorAll('#wt button')].find(x => x.dataset.v === tab).focus({ preventScroll: true }); }, o(b) { fit = kit(OUTFITS[+b.dataset.v][1], 0); dress(); body(true); }, c(b) { fit[b.dataset.k] = b.dataset.v; dress(); body(true); },
      v(b) { const k = b.dataset.k; fit[k] = /^(hat|sl|lg)$/.test(k) ? b.dataset.v : +b.dataset.v; if (k === 'pt') fit.trim3 = ''; if (k === 'pl') fit.legs3 = ''; if (k === 'pl' && fit.legs2 === fit.legs) fit.legs2 = fit.legs === C.White ? C.Navy : C.White; if (k === 'ps' && fit.scarf2 === fit.scarf) fit.scarf2 = fit.scarf === C.White ? C.Navy : C.White; if (k === 'pt' && fit.trim === fit.shirt) fit.trim = fit.shirt === C.White ? C.Navy : C.White; dress(); body(true); },
      w(b) { who = b.dataset.v; people(); tabs(); body(); o.man.userData.who(who); }, s() { surprise(); dress(); body(true); }, x() { end(false); }, ok() { end(true); }
    }, true);
    const people = () => { dlg.querySelector('#ww').innerHTML = Object.entries(o.WHO).map(([k, v]) => `<button data-a="w" data-v="${k}" class="${k === who ? 'on' : ''}" aria-pressed="${k === who}">${v}</button>`).join(''); };
    dlg.oncancel = e => { e.preventDefault(); end(false); }; dlg.addEventListener('close', () => end(false), { once: true });
    people(); tabs(); body(); o.man.userData.stand(true); dress(); o.man.userData.who(who); addEventListener('resize', size); size();
    const el = dlg.querySelector('#wst'); let x = null; el.onpointerdown = e => { x = e.clientX; el.classList.add('used'); el.setPointerCapture(e.pointerId); }; el.onpointermove = e => { if (x == null) return; st.drag(e.clientX - x); x = e.clientX; }; el.onpointerup = el.onpointercancel = () => { x = null; };
    let last = 0; return { frame(ms) { if (over) return; const dt = Math.min(.1, (ms - last) / 1000 || .016); last = ms; size(); st.frame(dt, ms / 1000, still); }, get over() { return over; }, get fit() { return fit; } };
  }
  return { kit, pack, unpack, open, doll, OUTFITS, COLOURS, PAT, LEGS, SCARF, HATS };
})();
