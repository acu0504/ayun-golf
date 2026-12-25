/* The songs. One streamed player, so a song costs no memory to speak of. All six are original to TrueArc (made by songs/make in the project files).
   Music.use(audioContext)     after a tap: browsers only let a page play sound then
   Music.mood(name, level)     what should play now: menu, course, evening, last, end or '' for silence. level 0 to 1 softens it under a swing or a voice
   Music.sting(name)            a short sound over the music: join, ready or win. Ask only when the player's sounds are on
   Music.setting = 'normal' | 'low' | 'off'   the player's setting */
const Music = (() => {
  const LEVEL = { normal: .5, low: .22, off: 0 }, LISTS = { lobby: ['lobby'], menu: ['first-tee'], course: ['morning-dew', 'easy-fairway', 'golden-hour'], evening: ['golden-hour', 'easy-fairway', 'morning-dew'], last: ['last-hole'], end: ['winners-walk', 'first-tee'] }, REST = { lobby: 0, menu: 3, course: 9, evening: 9, last: 1.5, end: 2 };      // seconds of quiet between songs, so the birds get a turn
  const at = {}; let ac = null, el = null, out = null, setting = 'normal', want = '', now = '', song = '', soft = 1, timer = 0, tried = '';
  const meta = document.querySelector('meta[name=version]'), url = n => window.AYUN_SONGS ? AYUN_SONGS[n] : `songs/${n}.m4a${meta ? '?v=' + meta.content : ''}`;
  function fade(v, secs) { if (out) { const t = ac.currentTime; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(v, t, secs); } }
  const loud = () => LEVEL[setting] * soft;
  const play = () => { const p = el.play(); if (p) p.catch(() => { }); };            // refused before the first tap: the next tap tries again
  function start(next) { clearTimeout(timer); timer = 0; const l = LISTS[now]; at[now] = ((at[now] == null ? -1 : at[now]) + (next ? 1 : 0) + l.length) % l.length; song = l[at[now]]; el.src = url(song); out.gain.cancelScheduledValues(ac.currentTime); out.gain.setValueAtTime(0, ac.currentTime); fade(loud(), .5); play(); }
  function turn() {                               // bring what plays in line with what is wanted
    if (!el) return; const go = setting === 'off' || document.hidden ? '' : want;
    if (go === now) { if (go && !timer && el.paused && !el.ended) { fade(loud(), .5); play(); } return; }
    clearTimeout(timer); const was = now; now = go; if (!go) { fade(0, .25); timer = setTimeout(() => { timer = 0; el.pause(); }, 1100); return; }
    if (!was && LISTS[go].includes(song) && !el.ended && el.currentTime > 0) { timer = 0; fade(loud(), .5); play(); return; }      // back from a pause: carry on with the same song
    if (was && LISTS[go].includes(song) && !el.paused) { timer = 0; return; }
    fade(0, .25); timer = setTimeout(() => start(true), el.paused ? 0 : 900);
  }
  function use(ctx) {
    if (!ctx) return; if (!el) { ac = ctx; el = new Audio(); el.preload = 'auto'; out = ac.createGain(); out.gain.value = 0; ac.createMediaElementSource(el).connect(out).connect(ac.destination); el.onended = () => { if (now) timer = setTimeout(() => start(true), REST[now] * 1000); }; el.onerror = () => { if (!now || !el.src) return; clearTimeout(timer); timer = setTimeout(() => start(true), tried === song ? 60000 : 4000); tried = song; }; }
    if (setting !== 'off' && !now && want) turn(); else if (now && !timer && el.paused && !el.ended) play();
  }
  const bits = {}; function sting(n) {              // the music steps back while it sounds
    if (!ac || document.hidden) return; bits[n] = bits[n] || fetch(url(n)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => new Promise((ok, no) => { const q = ac.decodeAudioData(b, ok, no); q && q.catch && q.catch(no); })).catch(() => { delete bits[n]; return null; });
    bits[n].then(b => { if (!b) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = .7; s.connect(g).connect(ac.destination); s.start(); if (now && !timer) { fade(loud() * .4, .05); setTimeout(() => { if (now && !timer) fade(loud(), .3); }, b.duration * 800); } });
  }
  addEventListener('visibilitychange', turn);
  return { use, sting, LEVELS: { normal: 'On', low: 'Low', off: 'Off' }, mood(m, level = 1) { if (level !== soft) { soft = level; if (now && !timer) fade(loud(), level < .9 ? .12 : .6); } if (m !== want) { want = m; } turn(); }, get setting() { return setting; }, set setting(v) { setting = LEVEL[v] == null ? 'normal' : v; if (now && !timer) fade(loud(), .1); turn(); }, get song() { return now && el && !el.paused ? song : ''; }, get el() { return el; }, get level() { return out ? out.gain.value : 0; } };
})();
