/* Natural course sound, all made in code: birds, light wind, evening insects, and the ball landing on grass, sand, water, leaves and in the cup. No recordings, nothing to credit.
   Ambience.start(audioContext, destination)   begin, after the player's first tap (safe to call again)
   Ambience.stop()                              fade out
   Ambience.hit(kind, power)                    grass, fairway, green, rough, sand, water, trunk, leaves, house, cup. power 0 to 1. Returns false when sound is off
   Ambience.level = 'normal' | 'low' | 'off'    the player's setting
   Ambience.wind = metres per second            Ambience.evening = true or false            Ambience.duck(true) softens it while the coach talks */
const Ambience = (() => {
  const LEVEL = { normal: 1, low: .4, off: 0 }, made = {}; let ac = null, out = null, bed = null, fx = null, breeze = null, night = null, on = false, level = 'normal', wind = 2, evening = false, ducked = false, timer = 0, due = 0, kept = null;
  const rand = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;
  const buffer = (key, secs, fill) => { const id = key; if (made[id] && made[id].sampleRate === ac.sampleRate) return made[id]; const n = Math.ceil(secs * ac.sampleRate), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); fill(d, ac.sampleRate, n); return made[id] = b; };
  const level01 = (d, peak) => { let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); if (m) for (let i = 0; i < d.length; i++) d[i] *= peak / m; };
  /* one note: pitch glides from f0 to f1 (with a bend in the middle), soft at both ends */
  function note(d, sr, at, len, f0, f1, vol, o = {}) {
    let ph = 0; const a = at * sr | 0, n = len * sr | 0, bend = o.bend || 0, trill = o.trill || 0, rate = o.rate || 0, h = o.h || 0, up = o.attack || .18;
    for (let i = 0; i < n && a + i < d.length; i++) { const t = i / n, f = f0 + (f1 - f0) * t + bend * Math.sin(Math.PI * t) + trill * Math.sin(TAU * rate * i / sr); ph += TAU * f / sr; const e = Math.min(1, t / up) * Math.min(1, (1 - t) / .35), v = e * e * (3 - 2 * e); d[a + i] += vol * v * (Math.sin(ph) + h * Math.sin(2 * ph) + h * .4 * Math.sin(3 * ph)); }
  }
  /* bird calls in the style of birds heard on Malaysian courses, written note by note */
  const BIRDS = {
    koel: { secs: 5.2, day: .5, eve: .8, vol: .3, far: 1, make(d, sr) { for (let i = 0; i < 5; i++) { const k = 1 + i * .045, t = i * 1.0; note(d, sr, t, .17, 760 * k, 900 * k, .5 + i * .1, { h: .2 }); note(d, sr, t + .2, .5, 1020 * k, 1210 * k, .6 + i * .1, { h: .22, bend: 90 }); } } },
    bulbul: { secs: 1.5, day: 1.7, eve: .9, vol: .24, make(d, sr) { const f = [2300, 2750, 2050, 2600, 2900, 2200]; let t = 0; f.forEach((q, i) => { const l = .07 + (i % 3) * .03; note(d, sr, t, l, q, q * (i % 2 ? .84 : 1.13), .8, { h: .3, bend: 160 }); t += l + .05 + (i === 2 ? .12 : 0); }); } },
    robin: { secs: 2.9, day: 1.2, eve: .8, vol: .2, make(d, sr) { let t = 0; for (const [a, b, l, tr] of [[3100, 3500, .22, 0], [2700, 2500, .16, 0], [3600, 3100, .28, 90], [2900, 3900, .13, 0], [2450, 2450, .34, 140], [3300, 2800, .2, 0], [3900, 3400, .16, 0]]) { note(d, sr, t, l, a, b, .75, { trill: tr, rate: 24, h: .1, bend: 120 }); t += l + .13; } } },
    dove: { secs: 2.2, day: 1, eve: .9, vol: .34, far: 1, make(d, sr) { note(d, sr, 0, .2, 560, 590, .5, { h: .12 }); note(d, sr, .3, .42, 640, 570, .9, { h: .12, trill: 12, rate: 26 }); note(d, sr, .84, .38, 590, 540, .8, { h: .12, trill: 12, rate: 26 }); note(d, sr, 1.34, .34, 570, 520, .55, { h: .12 }); } },
    tailor: { secs: 1.9, day: 1, eve: .3, vol: .13, make(d, sr) { for (let i = 0; i < 9; i++) note(d, sr, i * .2, .075, 3500, 4500, .8, { h: .25, bend: 500 }); } },
    sparrow: { secs: 1.6, day: 1.3, eve: .5, vol: .12, make(d, sr) { for (const [t, f] of [[0, 3900], [.24, 4300], [.42, 3700], [.86, 4100], [1.1, 3800]]) note(d, sr, t, .08, f, f * .8, .8, { h: .35, bend: 700, attack: .1 }); } },
    nightjar: { secs: 2.6, day: 0, eve: 1.1, vol: .15, far: 1, make(d, sr) { for (const t of [0, .46, .92, 1.62, 2.08]) note(d, sr, t, .085, 1080, 760, .9, { h: .4, attack: .05 }); } }
  };
  const noiseLoop = () => buffer('air', 7, (d, sr, n) => { let a = 0, b = 0; const over = sr | 0; const raw = new Float32Array(n + over); for (let i = 0; i < raw.length; i++) { const w = Math.random() * 2 - 1; a = .985 * a + .015 * w; b = .8 * b + .2 * w; raw[i] = a * 5 + b * .22; } for (let i = 0; i < n; i++) { const k = i < over ? i / over : 1; d[i] = raw[i] * Math.sqrt(k) + (i < over ? raw[n + i] * Math.sqrt(1 - k) : 0); } level01(d, .8); });
  const insects = () => buffer('insects', 6, (d, sr, n) => { for (let i = 0; i < n; i++) { const t = i / sr, a = .5 + .5 * Math.sin(TAU * 17 * t), g = .6 + .4 * Math.sin(TAU * t / 3), c = Math.pow(Math.max(0, Math.sin(TAU * .5 * t)), .5) * (.5 + .5 * Math.sin(TAU * 31 * t)); d[i] = Math.sin(TAU * 4200 * t) * a * a * g * .5 + Math.sin(TAU * 5150 * t) * c * .3; } level01(d, .6); });
  function loop(b, gain, filter) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; g.gain.value = gain; let tail = s; if (filter) { const f = ac.createBiquadFilter(); Object.assign(f, { type: filter[0] }); f.frequency.value = filter[1]; f.Q.value = filter[2] || .5; s.connect(f); tail = f; } tail.connect(g).connect(bed); s.start(0, Math.random() * b.duration); return { s, g, f: filter && tail }; }
  function bird() {
    const time = evening ? 'eve' : 'day', all = Object.entries(BIRDS), sum = all.reduce((a, [, b]) => a + b[time], 0); let r = Math.random() * sum; const [k, b] = all.find(([, q]) => (r -= q[time]) <= 0) || all[1];
    const call = (delay, pan, near, rate) => { const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(), at = ac.currentTime + delay; s.buffer = buffer(k, b.secs, (d, sr) => { b.make(d, sr); level01(d, .8); }); s.playbackRate.value = rate; f.type = 'lowpass'; f.frequency.value = 1800 + near * 7000; g.gain.value = b.vol * (.16 + near * .84); let tail = s.connect(f).connect(g); if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; tail = tail.connect(p); } tail.connect(bed);
      const e = ac.createDelay(.5), eg = ac.createGain(); e.delayTime.value = .19 + (1 - near) * .16; eg.gain.value = .12 + (1 - near) * .22; tail.connect(e).connect(eg).connect(bed); s.start(at); s.onended = () => setTimeout(() => { try { tail.disconnect(); eg.disconnect(); } catch (q) { } }, 700); };
    const pan = rand(-.85, .85), near = b.far ? rand(0, .45) : rand(.1, 1), rate = rand(.95, 1.06); call(0, pan, near, rate); if (Math.random() < .28) call(b.secs / rate + rand(.3, 1.4), -pan * rand(.4, 1), near * .4, rate * rand(.96, 1.04));      // now and then another one answers
  }
  function tick() {                              // a gust now and then, and the next bird
    if (!on || !ac || ac.state !== 'running') return; const t = ac.currentTime; if (breeze) { const k = Math.min(1, .2 + wind / 9) * rand(.55, 1.15); breeze.g.gain.setTargetAtTime(.17 * k, t, 1.6); breeze.f.frequency.setTargetAtTime(330 + 420 * k, t, 1.9); }
    if (t >= due && !ducked) { bird(); due = t + rand(2.2, evening ? 9 : 7); }
  }
  const want = () => LEVEL[level] * (ducked ? .3 : 1);
  function apply(slow = .25) { if (!ac) return; bed.gain.setTargetAtTime(on && !document.hidden ? want() * .75 : 0, ac.currentTime, slow); fx.gain.setTargetAtTime(LEVEL[level], ac.currentTime, .05); }
  function quiet() { clearInterval(timer); timer = 0; clearTimeout(kept); kept = setTimeout(() => { if (on && level !== 'off' && !document.hidden) return; for (const q of [breeze, night]) if (q) { try { q.s.stop(); } catch (e) { } q.g.disconnect(); } breeze = night = null; }, 1500); }
  function wake() {
    if (!on || !ac || level === 'off' || document.hidden) { if (ac) { apply(); quiet(); } return; }
    clearTimeout(kept); if (!breeze) breeze = loop(noiseLoop(), .05, ['lowpass', 420, .4]); if (evening && !night) night = loop(insects(), .035); if (!evening && night) { night.s.stop(); night.g.disconnect(); night = null; }
    if (!timer) { due = ac.currentTime + rand(.6, 2); timer = setInterval(tick, 700); tick(); } apply(.8);
  }
  function start(ctx, dest) { if (!ctx) return; if (ctx !== ac) { ac = ctx; clearInterval(timer); timer = 0; breeze = night = null; bed = ac.createGain(); fx = ac.createGain(); bed.gain.value = 0; out = dest || ac.destination; bed.connect(out); fx.connect(out); } on = true; wake(); }
  function stop() { on = false; wake(); }

  /* ---------- the ball ---------- */
  const thud = (d, sr, f0, f1, len, vol) => { let ph = 0; const n = Math.min(d.length, len * sr | 0); for (let i = 0; i < n; i++) { const t = i / n; ph += TAU * (f1 + (f0 - f1) * Math.exp(-t * 6)) / sr; d[i] += vol * Math.sin(ph) * Math.min(1, i / (sr * .0015)) * Math.exp(-t * 5.5) * (1 - t); } };
  const hiss = (d, sr, at, len, lo, hi, vol, fall = 6, up = .002) => { let a = 0, b = 0; const s = at * sr | 0, n = len * sr | 0, ka = 1 - Math.exp(-TAU * hi / sr), kb = 1 - Math.exp(-TAU * lo / sr); for (let i = 0; i < n && s + i < d.length; i++) { const w = Math.random() * 2 - 1; a += ka * (w - a); b += kb * (a - b); d[s + i] += vol * (a - b) * Math.min(1, i / (up * sr)) * Math.exp(-i / n * fall) * (1 - i / n); } };
  const grains = (d, sr, n, t0, t1, lo, hi, vol) => { for (let i = 0; i < n; i++) { const t = t0 + (t1 - t0) * Math.pow(Math.random(), 1.6); hiss(d, sr, t, rand(.004, .016), lo, hi, vol * rand(.3, 1) * (1 - (t - t0) / (t1 - t0) * .8), 4, .0006); } };
  const HITS = {
    fairway: { secs: .3, vol: .62, make(d, sr) { thud(d, sr, 170, 78, .17, .9); hiss(d, sr, 0, .07, 300, 2400, .75); hiss(d, sr, .012, .14, 1400, 5200, .16, 5); } },
    green: { secs: .3, vol: .6, make(d, sr) { thud(d, sr, 205, 92, .15, 1); hiss(d, sr, 0, .035, 350, 1900, .6); } },
    rough: { secs: .45, vol: .55, make(d, sr) { thud(d, sr, 135, 70, .15, .65); hiss(d, sr, 0, .22, 900, 5200, .55, 5, .006); grains(d, sr, 26, .01, .3, 1800, 7500, .4); } },
    sand: { secs: .6, vol: .62, make(d, sr) { thud(d, sr, 105, 58, .14, .65); hiss(d, sr, 0, .24, 700, 5200, .95, 6, .004); grains(d, sr, 110, .03, .52, 2200, 8500, .3); } },
    water: { secs: 1.5, vol: .8, make(d, sr) { thud(d, sr, 250, 85, .16, .7); hiss(d, sr, 0, .42, 500, 4200, .95, 5, .008); for (let i = 0; i < 15; i++) { const t = .07 + Math.pow(i / 15, 1.25) * .95 + rand(0, .03), f = rand(420, 1250); note(d, sr, t, rand(.03, .08), f, f * rand(1.35, 2), .36 * (1 - i / 18), { attack: .06 }); } grains(d, sr, 46, .2, 1.05, 1400, 6000, .24); hiss(d, sr, .3, 1.1, 250, 1100, .2, 3, .2); } },
    trunk: { secs: .35, vol: .7, make(d, sr) { thud(d, sr, 640, 430, .09, .8); thud(d, sr, 300, 210, .16, .7); hiss(d, sr, 0, .03, 900, 5000, .8); hiss(d, sr, .02, .2, 500, 1600, .14, 5); } },
    leaves: { secs: .75, vol: .5, make(d, sr) { hiss(d, sr, 0, .3, 1500, 7000, .5, 4, .02); grains(d, sr, 95, 0, .65, 1900, 8000, .6); } },
    house: { secs: .5, vol: .7, make(d, sr) { thud(d, sr, 980, 760, .06, .6); thud(d, sr, 420, 330, .14, .7); hiss(d, sr, 0, .025, 1800, 7500, .9); for (const [t, v] of [[.13, .4], [.22, .22], [.285, .12]]) { hiss(d, sr, t, .02, 1500, 6500, v); note(d, sr, t, .035, 900, 820, v * .6, { attack: .04 }); } } },
    cup: { secs: .75, vol: .75, make(d, sr) { for (const [t, v, f] of [[0, .9, 1], [.085, .6, .93], [.15, .42, 1.05], [.2, .3, .97], [.24, .2, 1.02], [.27, .13, .95]]) { note(d, sr, t, .05, 1180 * f, 1120 * f, v * .5, { attack: .03, h: .35 }); note(d, sr, t, .1, 430 * f, 395 * f, v * .7, { attack: .03, h: .2 }); hiss(d, sr, t, .012, 2000, 8000, v * .6); } hiss(d, sr, .27, .3, 250, 900, .06, 3); } }
  }; HITS.grass = HITS.fairway;
  const SURFACE = ['rough', 'fairway', 'green', 'sand', 'water', 'fairway'];
  function hit(kind, power = 1) {
    if (!ac || level === 'off') return false; const key = typeof kind === 'number' ? SURFACE[kind] : HITS[kind] ? kind : 'grass', h = HITS[key], p = Math.max(0, Math.min(1, power)), s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    s.buffer = buffer('hit' + key, h.secs, (d, sr) => { h.make(d, sr); level01(d, .85); }); s.playbackRate.value = rand(.94, 1.06) * (1.08 - .1 * p); f.type = 'lowpass'; f.frequency.value = 2200 + 9000 * p; g.gain.value = h.vol * (.22 + .78 * p); s.connect(f).connect(g).connect(fx); s.start(); return true;
  }
  addEventListener('visibilitychange', wake);
  return { start, stop, hit, LEVELS: { normal: 'On', low: 'Low', off: 'Off' }, BIRDS, HITS, get ducked() { return ducked; }, duck(v) { if (ducked === !!v) return; ducked = !!v; apply(.3); }, get level() { return level; }, set level(v) { level = LEVEL[v] == null ? 'normal' : v; wake(); }, get wind() { return wind; }, set wind(v) { wind = Math.max(0, +v || 0); }, get evening() { return evening; }, set evening(v) { if (evening === !!v) return; evening = !!v; wake(); }, get playing() { return !!timer; } };
})();
