/* Real recordings for the game, all CC0 from freesound.org (list in sound/CREDITS.md). Two packs: base (hits, landings, birds, people) and fx (thunder, fire, crowds) for the special moments.
   Sounds.use(audioContext)      fetch and decode the base pack, after the player's first tap (safe to call again)
   Sounds.need(['thunder'])      get clips ready to play; the fx pack is fetched the first time one of its clips is asked for. Resolves to true or false
   Sounds.play(name, { gain, rate, pan, when, dest, loop })   plays now, or returns null if the clip isn't ready, so the caller can fall back.
                                 The answer is the source node: .stop(fadeSeconds) ends it softly, .vol is its volume
   Sounds.any('drive', 4, o)     one of drive1 to drive4, never the same twice in a row
   Sounds.clip(name)             { b: buffer, from, to } for a loop, or null */
const Sounds = (() => {
  const ROOM = 12e6, packs = {}, clips = {}, asked = {}, last = {}; let ac = null, room = 0;      // ROOM: bytes of decoded fx clips kept at a time
  const LATER = /^(birds|night|breeze|koel|robin|claps|ooh|aww)/;                          // base clips decoded only when first wanted
  const where = name => Object.keys(packs).find(p => packs[p].ix && packs[p].ix[name]);
  async function get(p) {
    if (window.AYUN_SOUND) { const V = AYUN_SOUND[p], t = atob(V.bin), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return { ix: V.ix, b: b.buffer }; }
    const m = document.querySelector('meta[name=version]'), q = m ? '?v=' + m.content : '', [ix, b] = await Promise.all([`sound/${p}.json`, `sound/${p}.bin`].map(u => fetch(u + q).then(r => { if (!r.ok) throw new Error(r.status); return r; }))); return { ix: await ix.json(), b: await b.arrayBuffer() };
  }
  function pack(p) { const k = packs[p] = packs[p] || {}; return k.wait = k.wait || get(p).then(r => { Object.assign(k, r); return true; }).catch(() => { setTimeout(() => { k.wait = null; }, 15000); return false; }); }
  /* where the sound really starts: some browsers leave a few hundredths of silence in front of an mp3 */
  function lead(b) { const d = b.getChannelData(0), n = Math.min(d.length, b.sampleRate * .09 | 0); let top = 0; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > top) top = v; } for (let i = 0; i < n; i++) if (Math.abs(d[i]) > top * .03) return Math.max(0, i / b.sampleRate - .001); return 0; }
  const size = c => c.b.length * 4;
  /* the calls of the other caddies, made here in code: [seconds, pitch at t, loudness at t, how breathy, how reedy]. k runs from 0 to 1 */
  const sw = (k, a, b) => Math.max(0, Math.min(1, (k - a) / (b - a))), MADE = {
    whinny: [1.15, (t, k) => (980 - 520 * k + 260 * Math.sin(Math.min(1, k * 5) * 1.57)) * (1 + (.05 + .07 * k) * Math.sin(t * 72)), (t, k) => sw(k, 0, .07) * sw(k, 1, .45) * (.72 + .28 * Math.sin(t * 72)), .16, .62],
    bark: [.62, (t, k) => { const q = t % .33; return 250 + 330 * Math.exp(-q * 9) * sw(q, 0, .02); }, (t, k) => { const q = t % .33; return sw(q, 0, .012) * Math.exp(-q * 17) * (t < .33 ? 1 : .8); }, .34, .80],
    yip: [.55, (t, k) => { const q = t % .19; return 780 + 620 * Math.sin(Math.min(1, q / .11) * 3.1); }, (t, k) => { const q = t % .19; return sw(q, 0, .015) * sw(q, .13, .05) * (1 - .25 * k); }, .14, .60],
    wheek: [.86, (t, k) => { const q = t % .29 / .29; return 900 + 1300 * q * q; }, (t, k) => { const q = t % .29 / .29; return sw(q, 0, .1) * sw(q, 1, .72) * (.55 + .45 * k); }, .07, .42]
  };
  function make(name) {
    if (!ac) return false; if (clips[name]) return true; const [len, hz, amp, air, reed] = MADE[name], R = ac.sampleRate, n = len * R | 0, b = ac.createBuffer(1, n, R), d = b.getChannelData(0); let ph = 0, lp = 0, seed = 7;
    for (let i = 0; i < n; i++) { const t = i / R, k = t / len; ph += hz(t, k) / R * 6.28318; let v = 0, g = 1; for (let h = 1; h < 7; h++) { v += Math.sin(ph * h + h) * g; g *= reed; } seed = seed * 16807 % 2147483647; lp += ((seed / 1073741824 - 1) - lp) * .35; d[i] = (v * (1 - air) * .30 + lp * air * 1.3) * amp(t, k); }
    clips[name] = { b, busy: 0, at: performance.now(), from: 0, to: 0 }; return true;
  }
  function tidy() { if (room <= ROOM) return; for (const [n, c] of Object.entries(clips).filter(([, c]) => c.fx && !c.busy).sort((a, b) => a[1].at - b[1].at)) { room -= size(c); delete clips[n]; delete asked[n]; if (room <= ROOM) return; } }
  function decode(name) {
    return asked[name] = asked[name] || (async () => {
      const p = where(name); if (!p || !ac) { delete asked[name]; return false; } const at = packs[p].ix[name];
      const b = await new Promise(ok => { const q = ac.decodeAudioData(packs[p].b.slice(at[0], at[0] + at[1]), ok, () => ok(null)); q && q.catch && q.catch(() => { }); }); if (!b) return false;
      const c = clips[name] = { b, fx: p === 'fx', busy: 0, at: performance.now(), from: at[2] ? .1 : lead(b), to: at[2] ? .1 + at[2] : 0 }; if (c.fx) { room += size(c); tidy(); } return true;
    })();
  }
  async function need(names) { names = [].concat(names); if (!ac) return false; names = names.filter(n => !(MADE[n] && make(n))); if (!names.length) return true; if (!await pack('base')) return false; if (names.some(n => !packs.base.ix[n]) && !await pack('fx')) return false; return (await Promise.all(names.map(decode))).every(Boolean); }
  async function use(ctx) { if (!ctx) return false; ac = ctx; if (!await pack('base')) return false; for (const n in packs.base.ix) if (!LATER.test(n)) await decode(n); return true; }
  function clip(name) { const c = clips[name]; if (!c) { if (ac) need(name); return null; } c.at = performance.now(); return c; }
  function play(name, o = {}) {
    if (!ac || ac.state !== 'running') return null; const c = clip(name); if (!c) return null; const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime + (o.when || 0), end = s.stop.bind(s);
    s.buffer = c.b; s.playbackRate.value = o.rate || 1; g.gain.value = o.gain == null ? 1 : o.gain; if (o.loop && c.to) { s.loop = true; s.loopStart = c.from; s.loopEnd = c.to; }
    let tail = s.connect(g); if (o.pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = o.pan; tail = tail.connect(p); } tail.connect(o.dest || ac.destination);
    c.busy++; s.onended = () => { c.busy--; tail.disconnect(); if (c.fx) tidy(); }; s.start(t, c.from); s.vol = g.gain;
    s.stop = (fade = 0) => { const n = ac.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0, n, Math.max(.004, fade / 4)); try { end(n + Math.max(.02, fade)); } catch (e) { } }; return s;
  }
  function any(name, n, o) { let i; do i = 1 + Math.floor(Math.random() * n); while (n > 1 && i === last[name]); last[name] = i; return play(name + i, o); }
  return { use, need, play, any, clip, get memory() { return Object.values(clips).reduce((a, c) => a + size(c), 0); } };
})();
