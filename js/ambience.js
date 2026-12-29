/* The sound of being on the course: birds, wind, evening insects and people, from real recordings (js/sounds.js), and the ball landing on grass, sand, water, leaves and in the cup.
   Until the recordings have arrived, landings use the simple sounds made in code below.
   Ambience.start(audioContext, destination)   begin, after the player's first tap (safe to call again)
   Ambience.stop()                              fade out
   Ambience.hit(kind, power)                    grass, fairway, green, rough, sand, water, trunk, leaves, house, cup. power 0 to 1. Returns false when sound is off
   Ambience.crowd('claps' | 'sigh' | 'ooh', loudness)   the people watching
   Ambience.level = 'normal' | 'low' | 'off'    the player's setting
   Ambience.wind = metres per second            Ambience.evening = true or false            Ambience.duck(true) softens it while the coach talks */
const Ambience = (() => {
  const LEVEL = { normal: 1, low: .4, off: 0 }, made = {}; let ac = null, out = null, bed = null, fx = null, breeze = null, birds = null, night = null, on = false, level = 'normal', wind = 2, evening = false, ducked = false, timer = 0, due = 0, gust = 0, kept = null, alps = false, coast = false, surf = null, wave = 0;
  const rand = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;
  const buffer = (key, secs, fill) => { const id = key; if (made[id] && made[id].sampleRate === ac.sampleRate) return made[id]; const n = Math.ceil(secs * ac.sampleRate), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); fill(d, ac.sampleRate, n); return made[id] = b; };
  const level01 = (d, peak) => { let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); if (m) for (let i = 0; i < d.length; i++) d[i] *= peak / m; };
  /* one note: pitch glides from f0 to f1 (with a bend in the middle), soft at both ends */
  function note(d, sr, at, len, f0, f1, vol, o = {}) {
    let ph = 0; const a = at * sr | 0, n = len * sr | 0, bend = o.bend || 0, trill = o.trill || 0, rate = o.rate || 0, h = o.h || 0, up = o.attack || .18;
    for (let i = 0; i < n && a + i < d.length; i++) { const t = i / n, f = f0 + (f1 - f0) * t + bend * Math.sin(Math.PI * t) + trill * Math.sin(TAU * rate * i / sr); ph += TAU * f / sr; const e = Math.min(1, t / up) * Math.min(1, (1 - t) / .35), v = e * e * (3 - 2 * e); d[a + i] += vol * v * (Math.sin(ph) + h * Math.sin(2 * ph) + h * .4 * Math.sin(3 * ph)); }
  }
  /* a looping recording */
  function loop(name, gain, cutoff) { const c = Sounds.clip(name); if (!c) return null; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = c.b; s.loop = true; s.loopStart = c.from; s.loopEnd = c.to; g.gain.value = 0; g.gain.setTargetAtTime(gain, ac.currentTime, 1); let tail = s, f = null; if (cutoff) { f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; tail = s.connect(f); } tail.connect(g).connect(bed); s.start(0, c.from + Math.random() * (c.to - c.from)); return { s, g, f }; }
  const end = q => { if (!q) return; try { q.s.stop(); } catch (e) { } q.g.disconnect(); };
  /* one bird, somewhere around the player: farther means softer and duller */
  function call(name, near, pan, when = 0, rate = 1) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2200 + near * 9000; f.connect(bed); const s = Sounds.play(name, { gain: .05 + near * .2, pan, when, rate, dest: f }); if (s) setTimeout(() => f.disconnect(), (when + 5) * 1000); return s; }
  function bird() {
    const pan = rand(-.85, .85), near = Math.random() ** 2;
    if (Math.random() < (evening ? .5 : .3)) { const n = 3 + Math.floor(Math.random() * 4), k = rand(.94, 1); if (Sounds.clip('koel') && Sounds.clip('koel2')) for (let i = 0; i < n; i++) call(i % 2 ? 'koel2' : 'koel', near * .5, pan, i * rand(1.25, 1.4), k * (1 + i * .025)); }      // a koel calls again and again, a little higher each time
    else { const n = 1 + Math.floor(Math.random() * 5); call('robin' + n, near, pan, 0, rand(.97, 1.03)); if (Math.random() < .3) call('robin' + (n % 5 + 1), near * .3, -pan, rand(2.8, 4.5)); }      // now and then another one answers
  }
  function tick() {                              // the wind swells and drops, leaves stir in a gust, and the next bird
    if (!on || !ac || ac.state !== 'running') return; const t = ac.currentTime; beds(); if (breeze && t >= gust) { const k = Math.min(1, (alps ? .3 : .12) + wind / 9) * rand(.4, 1.25); gust = t + rand(2.5, 6); breeze.g.gain.setTargetAtTime(.42 * k, t, 1.5); breeze.f.frequency.setTargetAtTime(500 + 2600 * k, t, 1.7); if (k > .5 && Math.random() < .5) Sounds.any('leaves', 3, { gain: .1 * k, pan: rand(-.8, .8), when: rand(.5, 1.5), rate: rand(.7, .9), dest: bed }); }
    if (surf && t >= wave) { const top = rand(.10, .2), run = rand(1.8, 2.8); wave = t + run + rand(4, 6.5); const g = surf.g.gain, f = surf.f.frequency; g.setTargetAtTime(top, t, run / 2.5); g.setTargetAtTime(.03, t + run, 1.6); f.setTargetAtTime(1500, t, run / 2.5); f.setTargetAtTime(380, t + run, 1.3); }      // waves: the wind recording, swelling and drawing back
    if (t >= due && !ducked && !alps) { bird(); due = t + rand(5, evening ? 18 : 13); }
  }
  /* starts whatever should be playing and has arrived */
  function beds() { if (coast && !surf) surf = loop('breeze', .03, 500); if (!coast && surf) { end(surf); surf = null; } if (!breeze) breeze = loop('breeze', .06, 700); if (!evening && !alps && !birds) birds = loop('birds', .2); if (evening && !alps && !night) night = loop('night', .22); if ((evening || alps) && birds) { end(birds); birds = null; } if ((!evening || alps) && night) { end(night); night = null; } }
  const want = () => LEVEL[level] * (ducked ? .3 : 1);
  function apply(slow = .25) { if (!ac) return; bed.gain.setTargetAtTime(on && !document.hidden ? want() * .75 : 0, ac.currentTime, slow); fx.gain.setTargetAtTime(LEVEL[level], ac.currentTime, .05); }
  function quiet() { clearInterval(timer); timer = 0; clearTimeout(kept); kept = setTimeout(() => { if (on && level !== 'off' && !document.hidden) return; [breeze, birds, night, surf].forEach(end); breeze = birds = night = surf = null; }, 1500); }
  function wake() {
    if (!on || !ac || level === 'off' || document.hidden) { if (ac) { apply(); quiet(); } return; }
    clearTimeout(kept); beds(); if (!timer) { due = ac.currentTime + rand(2, 5); gust = 0; timer = setInterval(tick, 700); tick(); } apply(.8);
  }
  function start(ctx, dest) { if (!ctx) return; Sounds.use(ctx); if (ctx !== ac) { ac = ctx; clearInterval(timer); timer = 0; breeze = birds = night = surf = null; bed = ac.createGain(); fx = ac.createGain(); bed.gain.value = 0; out = dest || ac.destination; bed.connect(out); fx.connect(out); } on = true; wake(); }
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
  /* the same moments as recordings: [clip, how many, volume, highest tone let through] */
  const REAL = { fairway: ['turf', 3, .8, 5200], green: ['turf', 3, .75, 2600], rough: ['rough', 3, .7, 8000], sand: ['sand', 3, .85, 9000], water: ['water', 3, .9, 11000], trunk: ['trunk', 2, .9, 9000], leaves: ['leaves', 3, .7, 11000], house: ['hard', 2, .55, 9000], cup: ['cup', 1, .8, 9000] }; REAL.grass = REAL.fairway;
  const SURFACE = ['rough', 'fairway', 'green', 'sand', 'water', 'fairway'];
  function hit(kind, power = 1) {
    if (!ac || level === 'off') return false; const key = typeof kind === 'number' ? SURFACE[kind] : HITS[kind] ? kind : 'grass', h = HITS[key], p = Math.max(0, Math.min(1, power)), f = ac.createBiquadFilter(), [clip, n, vol, top] = REAL[key]; f.type = 'lowpass'; f.connect(fx);
    f.frequency.value = top * (.45 + .55 * p); if (Sounds.any(clip, n, { gain: vol * (.12 + .88 * p), rate: rand(.94, 1.06), dest: f })) { setTimeout(() => f.disconnect(), 4000); return true; }
    const s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = buffer('hit' + key, h.secs, (d, sr) => { h.make(d, sr); level01(d, .85); }); s.playbackRate.value = rand(.94, 1.06) * (1.08 - .1 * p); f.frequency.value = 2200 + 9000 * p; g.gain.value = h.vol * (.22 + .78 * p); s.connect(g).connect(f); s.start(); return true;
  }
  const CROWD = { claps: ['claps', 'claps2'], sigh: ['aww'], ooh: ['ooh', 'ooh2'] };
  function crowd(kind, loud = .3) { if (!ac || level === 'off') return; const l = CROWD[kind], n = l[Math.floor(Math.random() * l.length)]; Sounds.need(n).then(ok => ok && Sounds.play(n, { gain: loud, rate: rand(.96, 1.04), pan: rand(-.4, .4), dest: fx })); }
  addEventListener('visibilitychange', wake);
  return { start, stop, hit, crowd, LEVELS: { normal: 'On', low: 'Low', off: 'Off' }, HITS, get ducked() { return ducked; }, duck(v) { if (ducked === !!v) return; ducked = !!v; apply(.3); }, get level() { return level; }, set level(v) { level = LEVEL[v] == null ? 'normal' : v; wake(); }, get wind() { return wind; }, set wind(v) { wind = Math.max(0, +v || 0); }, get evening() { return evening; }, get coast() { return coast; }, set coast(v) { if (coast === !!v) return; coast = !!v; wake(); }, get alps() { return alps; }, set alps(v) { if (alps === !!v) return; alps = !!v; wake(); },      // in the mountains: only the wind, no tropical birds or insects
    set evening(v) { if (evening === !!v) return; evening = !!v; wake(); }, get playing() { return !!timer; } };
})();
