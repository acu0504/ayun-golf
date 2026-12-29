/* Phone as the club, laptop as the screen, on any internet connection. The laptop shows a code with a long random name in it, the
   phone reads it, and the two leave notes for each other under that name in the game's own Firebase (Realtime Database). When both
   are on one network they also find each other directly, and then nothing goes through Firebase any more.
   If Firebase can't be reached, the older way still works on one network: both screens show a code and read each other's.
   No STUN and no relay service: iceServers stays empty. */
const Pair = (() => {
  const wait = ms => new Promise(r => setTimeout(r, ms)), ver = document.querySelector('meta[name=version]');
  const need = (name, file) => window[name] ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = file + (ver ? '?v=' + ver.content : ''); s.onload = ok; s.onerror = () => no(new Error(file)); document.head.append(s); });
  const b64 = a => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  const hex = t => [...atob(t.replace(/-/g, '+').replace(/_/g, '/'))].map(c => c.charCodeAt(0).toString(16).padStart(2, '0').toUpperCase()).join(':');
  /* everything the other side needs, short enough for a code a webcam can read: key fingerprint, two passwords, addresses */
  function pack(sdp) {
    const g = r => (sdp.match(r) || [])[1], fp = g(/a=fingerprint:sha-256 (\S+)/i), c = [];
    for (const m of sdp.matchAll(/a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gi)) if (!m[1].includes(':')) c.push(m[1].replace(/\.local$/, '') + '!' + m[2]);
    if (!fp || !c.length) throw new Error('no local address'); return [b64(fp.split(':').map(h => parseInt(h, 16))), g(/a=ice-ufrag:(\S+)/), g(/a=ice-pwd:(\S+)/), ...c.slice(0, 3)].join('~');
  }
  function unpack(t, type) {
    const [fp, u, p, ...c] = t.split('~'); if (!/^[\w-]{43}$/.test(fp) || !/^[\w+/]{4,64}$/.test(u) || !/^[\w+/]{22,64}$/.test(p) || !c.length || !c.every(x => /^[\w.-]{7,60}!\d{2,5}$/.test(x))) throw new Error('not a pairing code');
    const l = c.slice(0, 3).map((x, i) => { const [a, port] = x.split('!'); return `a=candidate:${i + 1} 1 udp ${2113937151 - i} ${/^\d+(\.\d+){3}$/.test(a) ? a : a + '.local'} ${port} typ host`; });
    return { type, sdp: ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', ...l, `a=ice-ufrag:${u}`, `a=ice-pwd:${p}`, `a=fingerprint:sha-256 ${hex(fp)}`, `a=setup:${type === 'offer' ? 'actpass' : 'active'}`, 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ''].join('\r\n') };
  }
  /* the same shape the game already uses for a link: on, emit, leave. 'gone' fires once when the other side drops off */
  function wrap(pc, ch) {
    const h = {}, fire = (t, d) => (h[t] || []).forEach(f => f({ data: d })); let over = false, last = Date.now();
    const gone = () => { if (over) return; over = true; clearInterval(beat); pc.close(); fire('gone'); };
    ch.onmessage = e => { last = Date.now(); if (typeof e.data !== 'string' || e.data.length > 20000) return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (Array.isArray(m) && m[0] !== 'beat' && m[0] !== 'gone') fire(m[0], m[1]); };
    ch.onclose = gone; pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') gone(); };
    const beat = setInterval(() => { if (ch.readyState === 'open') ch.send('["beat"]'); if (Date.now() - last > 12000 && !document.hidden) gone(); }, 2000);
    return { on: (t, f) => { (h[t] = h[t] || []).push(f); }, emit: async (t, d) => { if (ch.readyState === 'open') ch.send(JSON.stringify([t, d])); }, leave() { over = true; clearInterval(beat); pc.close(); } };
  }
  /* ---------- notes through Firebase ---------- */
  const DB = 'https://truearc-1c883-default-rtdb.asia-southeast1.firebasedatabase.app', dev = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), at = (id, side) => { const [u, q] = (dev && window.PAIRDB || DB).split('?'); return `${u}/links/${id}/${side}.json${q ? '?' + q : ''}`; };
  /* a screen that was simply switched off leaves its notes behind, so clear this device's old ones the next time */
  function tidy(id) { try { const K = 'truearc.links', old = Date.now() - 216e5, l = (JSON.parse(localStorage.getItem(K)) || []).filter(x => Array.isArray(x) && ID.test(x[0])); for (const [i] of l.filter(x => !(x[1] > old))) for (const s of ['h', 'g']) fetch(at(i, s), { method: 'DELETE' }).catch(() => { }); localStorage.setItem(K, JSON.stringify([...l.filter(x => x[1] > old), [id, Date.now()]].slice(-20))); } catch (e) { } }
  const rand = n => b64(crypto.getRandomValues(new Uint8Array(n))), ID = /^[\w-]{22}$/, BEAT = 6000, QUIET = 16000;
  /* One side of the link. Each side owns one note and rewrites all of it: who it is, everything the other side hasn't confirmed yet, what
     it has confirmed itself, and its half of the direct link. So a lost, late or repeated write does no harm, and a side that drops out
     catches up by reading one note. Events: the game's own messages, plus quiet and back (the other side stopped or started answering),
     offline and online (this side), lost (a swing that never arrived) and gone (the other side left for good) */
  function relay(id, host) {
    const me = rand(6), side = host ? 'h' : 'g', h = {}, fire = (t, d) => (h[t] || []).forEach(f => f({ data: d }));
    let over = false, es = null, n = 0, q = [], got = 0, peer = '', joined = false, heard = 0, quiet = false, off = false, rtc = null, ch = null, mine = 0, theirs = 0, half = null, dirty = false, busy = false, fails = 0, away = document.hidden, wake = 0;
    const live = () => !!ch && ch.readyState === 'open', note = bye => JSON.stringify({ s: me, p: peer, a: got, q, d: half, z: away ? 1 : 0, ...(bye ? { x: 1 } : {}) });
    const put = (body, keep) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 7000); return fetch(at(id, side), { method: 'PUT', body: JSON.stringify({ m: body, t: { '.sv': 'timestamp' } }), signal: c.signal, keepalive: !!keep }).then(r => { if (!r.ok) throw Object.assign(new Error('note ' + r.status), { status: r.status }); }).finally(() => clearTimeout(t)); };
    const net = ok => { if (ok === !off || over) return; off = !ok; fire(off ? 'offline' : 'online'); };
    /* one write at a time, and only the newest state */
    async function flush() {
      dirty = true; if (busy || over) return; busy = true;
      while (dirty && !over) { dirty = false; try { await put(note()); fails = 0; if (navigator.onLine !== false) net(true); } catch (e) { dirty = true; fails++; if (!live() && fails > 1) net(false); await new Promise(ok => { wake = ok; setTimeout(ok, Math.min(8000, 500 * 2 ** fails)); }); } }
      busy = false;
    }
    const send = () => { if (live()) { try { ch.send(note()); return; } catch (e) { } } flush(); };
    function alive() { heard = Date.now(); if (quiet) { quiet = false; fire('back'); } }
    const hush = why => { if (quiet || !joined || over) return; quiet = true; fire('quiet', why); };
    function read(text) {
      let m; if (over || typeof text !== 'string' || text.length > 9000) return; try { m = JSON.parse(text); } catch (e) { return; } if (!m || typeof m.s !== 'string' || m.s.length > 12) return;
      if (m.x) { if (m.s === peer) end(); return; }
      if (m.p !== me) { if (!host && m.p && joined) end(); return; }                       // for a phone: another one has taken over
      let reply = false; if (m.s !== peer) { const again = !!peer; peer = m.s; got = 0; q = again ? [] : q; theirs = 0; reply = true; if (host) direct(); }
      if (m.z) hush('away'); else alive(); if (!joined) { joined = true; fire('joined'); }
      if (m.p === me && Number.isInteger(m.a)) q = q.filter(x => x[0] > m.a);
      for (const x of Array.isArray(m.q) ? m.q.slice(0, 8) : []) if (Array.isArray(x) && Number.isInteger(x[0]) && x[0] > got) { got = x[0]; reply = true; fire(String(x[1]), x[2]); }
      if (m.v) fire('live', m.v); if (Array.isArray(m.d) && Number.isInteger(m.d[0]) && typeof m.d[1] === 'string') meet(m.d[0], m.d[1]); if (reply) send();
    }
    /* the direct link on a shared network. The screen offers, the phone answers, and if it doesn't work out nobody notices */
    function open(k) { shut(); const pc = rtc = newPc(), c = chan(pc); mine = k; c.onmessage = e => { if (rtc === pc) read(e.data); }; c.onopen = () => { if (rtc !== pc) return; ch = c; send(); setTimeout(() => { if (live() && es) { es.close(); es = null; } }, 3000); }; const lost = () => { if (rtc !== pc) return; const was = ch; shut(); if (was) { flush(); if (host && mine < 6) setTimeout(direct, 3000); } }; c.onclose = lost; pc.onconnectionstatechange = () => { if (/failed|closed/.test(pc.connectionState)) lost(); }; return pc; }
    function shut() { const pc = rtc; rtc = ch = null; pc && pc.close(); if (!es && !over) listen(); }
    async function direct() { if (over || live()) return; try { const pc = open(mine + 1), k = mine; await pc.setLocalDescription(await pc.createOffer()); const t = pack(await gathered(pc)); if (rtc === pc) { half = [k, t]; flush(); } } catch (e) { } }
    async function meet(k, t) {
      try {
        if (host) { if (k !== mine || theirs === k || !rtc) return; theirs = k; await rtc.setRemoteDescription(unpack(t, 'answer')); }
        else { if (k === theirs) return; theirs = k; const pc = open(k); await pc.setRemoteDescription(unpack(t, 'offer')); await pc.setLocalDescription(await pc.createAnswer()); const a = pack(await gathered(pc)); if (rtc === pc) { half = [k, a]; flush(); } }
      } catch (e) { }
    }
    function listen() { if (over) return; es && es.close(); es = new EventSource(at(id, host ? 'g' : 'h')); es.addEventListener('put', e => { try { const d = JSON.parse(e.data); if (d && d.path === '/' && d.data) read(d.data.m); else if (d && d.path === '/' && joined && !live()) end(); else if (d && d.path === '/m') read(d.data); } catch (x) { } }); es.addEventListener('cancel', () => setTimeout(listen, 4000)); es.onerror = () => { if (es && es.readyState === 2) setTimeout(listen, 4000); }; }
    const beat = setInterval(() => {
      if (over) return; if (!document.hidden && joined) send(); const gap = Date.now() - heard; if (joined && gap > (live() ? 10000 : QUIET)) { if (live()) { shut(); flush(); } hush('silent'); }
      for (const x of q.filter(x => x[1] === 'swing' && Date.now() - x[3] > 9000)) { q = q.filter(y => y !== x); flush(); fire('lost'); }
    }, BEAT);
    const again = () => { if (over) return; heard = Date.now(); away = document.hidden; if (away) { if (joined) { live() && ch.send(note()); put(note(), true).catch(() => { }); } return; } listen(); wake && wake(); flush(); }, up = () => { listen(); wake && wake(); flush(); }, down = () => { live() || net(false); }, leaves = () => { if (host) leave(); };
    function close() { over = true; clearInterval(beat); es && es.close(); shut(); document.removeEventListener('visibilitychange', again); removeEventListener('online', up); removeEventListener('offline', down); removeEventListener('pagehide', leaves); }
    function end() { if (over) return; close(); fire('gone'); for (const s of ['h', 'g']) fetch(at(id, s), { method: 'DELETE' }).catch(() => { }); }
    function leave() { if (over) return; const m = note(true); if (live()) try { ch.send(m); } catch (e) { } if (joined) put(m, true).catch(() => { }); else fetch(at(id, side), { method: 'DELETE', keepalive: true }).catch(() => { }); const pc = rtc; rtc = null; setTimeout(() => pc && pc.close(), 300); close(); }
    document.addEventListener('visibilitychange', again); addEventListener('online', up); addEventListener('offline', down); addEventListener('pagehide', leaves);
    return {
      id, on: (t, f) => { (h[t] = h[t] || []).push(f); }, leave, get direct() { return live(); }, get quiet() { return quiet; },
      async emit(t, d) { if (over) return; if (t === 'live') { if (live()) ch.send(JSON.stringify({ s: me, p: peer, a: got, v: d })); return; } if (t === 'ctx') q = q.filter(x => x[1] !== 'ctx'); q.push([++n, t, d, Date.now()]); q = q.slice(-6); send(); const k = n; setTimeout(() => { if (!over && live() && q.some(x => x[0] === k)) flush(); }, 2500); },
      /* the first write says whether Firebase can be reached at all */
      async start() { heard = Date.now(); if (host) { await put(note()); tidy(id); } listen(); if (!host) { const m = await fetch(at(id, 'h')).then(r => { if (!r.ok) throw new Error('note ' + r.status); return r.json(); }); if (!m || !m.m) { close(); throw Object.assign(new Error('That code is no longer in use. Ask the big screen for a new one'), { friendly: true }); } peer = (JSON.parse(m.m) || {}).s || ''; await put(note()); } }
    };
  }

  const opened = (ch, pc, ms) => new Promise((ok, no) => { if (ch.readyState === 'open') return ok(); ch.addEventListener('open', () => ok()); if (ms) setTimeout(() => no(new Error('time')), ms); });
  async function gathered(pc) { for (let i = 0; i < 30 && pc.iceGatheringState !== 'complete'; i++) await wait(100); return pc.localDescription.sdp; }
  const newPc = () => new RTCPeerConnection({ iceServers: [] }), chan = pc => pc.createDataChannel('club', { negotiated: true, id: 1 });
  async function draw(box, text) { await need('qrcode', 'vendor/qrcode.js'); const q = qrcode(0, 'M'); q.addData(text); q.make(); box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 16, scalable: true }); }

  /* laptop: shows a code, then watches its camera for the phone's answer. say(state) is ready, read or lost */
  function host(box, video, base, say) {
    let stop = false, pc = null, cam = null; const end = () => { cam && cam.getTracks().forEach(t => t.stop()); video.srcObject = null; };
    const done = (async () => {
      cam = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }); if (stop) { end(); return null; }
      video.srcObject = cam; await video.play().catch(() => { }); await need('jsQR', 'vendor/jsqr.js'); const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true }); let old = '';
      while (!stop) {
        pc = newPc(); const ch = chan(pc); await pc.setLocalDescription(await pc.createOffer()); await draw(box, base + '#club=' + pack(await gathered(pc))); say('ready'); let code = null;
        while (!stop && !code) {
          await wait(120); if (video.readyState < 2 || !video.videoWidth) continue; const k = Math.min(1, 960 / video.videoWidth); cv.width = video.videoWidth * k; cv.height = video.videoHeight * k; cx.drawImage(video, 0, 0, cv.width, cv.height);
          const r = jsQR(cx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: 'dontInvert' }); if (r && r.data.startsWith('TA1~') && r.data !== old) code = r.data;
        }
        if (stop) break; old = code; say('read');
        try { await pc.setRemoteDescription(unpack(code.slice(4), 'answer')); await opened(ch, pc, 15000); end(); const l = wrap(pc, ch); pc = null; return l; } catch (e) { if (pc) pc.close(); say('lost'); await wait(2500); }
      }
      return null;
    })().catch(e => { end(); throw e; });
    return { done, cancel() { stop = true; end(); pc && pc.close(); } };
  }
  /* phone: answers the code it was opened with, and makes a fresh answer if nobody has read this one yet */
  function guest(code, box, say) {
    let stop = false, pc = null;
    const done = (async () => {
      while (!stop) {
        pc = newPc(); const p = pc, ch = chan(p), failed = new Promise(ok => { p.onconnectionstatechange = () => { if (p.connectionState === 'failed') ok('failed'); }; });
        await p.setRemoteDescription(unpack(code, 'offer')); await p.setLocalDescription(await p.createAnswer()); await draw(box, 'TA1~' + pack(await gathered(p)));
        if (await Promise.race([opened(ch, p), failed]) !== 'failed') return stop ? null : wrap(p, ch); p.close(); say && say();
      }
      return null;
    })();
    return { done, cancel() { stop = true; pc && pc.close(); } };
  }
  /* The screen: a code the phone can use on any network. If Firebase can't be reached, the older way with two codes. say adds 'cam': this screen's camera is needed */
  function screen(box, video, base, say) {
    let stop = false, l = null, old = null;
    const done = (async () => {
      l = relay(rand(16), true);
      try { await l.start(); if (stop) return null; l.url = base + '#club=' + l.id; await draw(box, l.url); say('ready'); await new Promise(ok => { l.on('joined', ok); l.stop = ok; }); if (stop) return null; const r = l; l = null; return r; }
      catch (e) { console.warn('pair', e); l && l.leave(); l = null; if (stop) return null; if (Real.tv) throw e; say('cam'); old = host(box, video, base, say); return old.done; }
    })();
    return { done, cancel() { stop = true; if (l) { l.leave(); l.stop && l.stop(); } old && old.cancel(); } };
  }
  /* The phone. Resolves once the screen has answered */
  function join(id) {
    let l = relay(id, false), stop = false, no = null;
    const done = (async () => { await l.start(); await new Promise((ok, fail) => { l.on('joined', ok); no = fail; setTimeout(() => fail(Object.assign(new Error('The big screen did not answer. Check it is online and still shows the code, then try again'), { friendly: true })), 20000); }); const r = l; l = null; return stop ? null : r; })().catch(e => { l && l.leave(); l = null; if (stop) return null; throw e; });
    return { done, cancel() { stop = true; no && no(new Error('stopped')); l && l.leave(); } };
  }
  return { screen, join, host, guest, draw, any: c => ID.test(c), valid: c => { try { return !!unpack(c, 'offer'); } catch (e) { return false; } }, get can() { return !!((window.RTCPeerConnection || Real.tv) && window.isSecureContext && location.protocol !== 'file:'); } };
})();
