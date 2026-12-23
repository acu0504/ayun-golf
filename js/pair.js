/* Phone as the club, laptop as the screen, with nothing in between: the two devices read a code off each other's screens and then
   talk straight to each other over the home network. No outside service, so no STUN or relay: iceServers stays empty. */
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
  function guest(code, box) {
    let stop = false, pc = null;
    const done = (async () => {
      while (!stop) {
        pc = newPc(); const p = pc, ch = chan(p), failed = new Promise(ok => { p.onconnectionstatechange = () => { if (p.connectionState === 'failed') ok('failed'); }; });
        await p.setRemoteDescription(unpack(code, 'offer')); await p.setLocalDescription(await p.createAnswer()); await draw(box, 'TA1~' + pack(await gathered(p)));
        if (await Promise.race([opened(ch, p), failed]) !== 'failed') return stop ? null : wrap(p, ch); p.close();
      }
      return null;
    })();
    return { done, cancel() { stop = true; pc && pc.close(); } };
  }
  return { host, guest, valid: c => { try { return !!unpack(c, 'offer'); } catch (e) { return false; } }, get can() { return !!(window.RTCPeerConnection && window.isSecureContext && location.protocol !== 'file:'); } };
})();
