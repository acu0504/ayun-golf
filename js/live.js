/* Online matches: up to six people, each on their own device, playing the same holes at the same time. The room lives in Boss's free Realtime Database.
   A room holds the course, the nicknames, the scores and where each ball lies, nothing else, and it is cleared away after a day.
   No sign-in: a seat belongs to whoever knows its secret, a random number that never leaves the device. Every write shows the last key and leaves the next one. */
window.Live = (() => {
  const ON = true, HOST = 'https://truearc-1c883-default-rtdb.asia-southeast1.firebasedatabase.app', MAX = 6;      // The address is not a secret: what anyone may do is decided by the rules kept there
  const test = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && window.LIVE_URL, home = new URL(test || HOST), shared = !!(test || ON) && location.protocol !== 'file:' && !window.claude && !!(window.crypto && crypto.subtle);
  const KEY = 'ayun.live', AWAY = 75000, BEAT = 25000, HELD = 6 * 36e5, FREE = 185000, TS = { '.sv': 'timestamp' };
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }, put = v => { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch (e) { } };
  const wait = ms => new Promise(r => setTimeout(r, ms)), hex = a => Array.from(a, b => b.toString(16).padStart(2, '0')).join(''), random = n => crypto.getRandomValues(new Uint8Array(n));
  const sha = async t => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))), fail = (why, m) => Object.assign(new Error(m || 'match ' + why), { why });
  const holes = long => long ? 18 : 9, nums = s => typeof s === 'string' ? s.split(',').filter(Boolean).map(Number).filter(n => n > 0 && n < 100) : [], line = l => l.map(n => Math.min(99, Math.max(1, Math.round(n) || 1)) + ',').join('');

  /* ---------- talking to the database ---------- */
  const url = (path, q = {}) => { const u = new URL(home.origin + '/' + path + '.json'); for (const [k, v] of [...home.searchParams, ...Object.entries(q)]) u.searchParams.set(k, v); return u.href; };
  async function ask(path, { q, method = 'GET', body } = {}) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 9000);
    try {
      const r = await fetch(url(path, q), { method, signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', ...(body === undefined ? {} : { body: JSON.stringify(body), keepalive: true }) });
      if (!r.ok) throw Object.assign(fail('offline', 'match ' + r.status), { status: r.status }); return r.status === 204 ? null : await r.json();
    } catch (e) { throw e.why ? e : fail('offline', e.message); } finally { clearTimeout(t); }
  }
  const refused = e => e.status === 401 || e.status === 403, patch = body => ask('', { method: 'PATCH', q: { print: 'silent' }, body }), read = code => sure(() => ask('rooms/' + code));
  /* on a weak connection one request in a few gets lost: try three times before giving up */
  async function sure(f) { for (let k = 0; ; k++) try { return await f(); } catch (e) { if (k > 1 || refused(e)) throw e; await wait(400 << k); } }
  /* the server's clock: writing this one shared number hands back the time */
  let skew = null; const now = () => Date.now() + (skew || 0);
  async function clock() { if (skew != null) return; let a = 0; try { const t = await sure(() => { a = Date.now(); return ask('clock', { method: 'PUT', body: TS }); }); if (Number.isFinite(t)) skew = Math.round(t - (a + Date.now()) / 2); } catch (e) { if (!refused(e)) throw e; } }

  /* ---------- codes ---------- */
  /* no vowels, so no words, and none of the letters that look like another */
  const ABC = 'BCDFGHJKMNPRSTVWXYZ', LIKE = { 0: 'D', O: 'D', Q: 'D', 1: 'J', I: 'J', L: 'J', 2: 'Z', 5: 'S', 6: 'G', 7: 'T', 8: 'B', U: 'V' };
  function tidyCode(s) { s = String(s || ''); const m = s.match(/[?&]join=([^&#\s]+)/); s = (m ? m[1] : s).toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/./g, c => LIKE[c] || c); return s.length === 5 && [...s].every(c => ABC.includes(c)) ? s : ''; }
  const newCode = () => { for (; ;) { const c = Array.from(crypto.getRandomValues(new Uint32Array(5)), n => ABC[n % ABC.length]).join(''); if (!Board.wrong(c)) return c; } };
  const called = (n, i) => { n = Board.tidy(n); return !n || Board.wrong(n) ? `Player ${+i + 1}` : n; };

  /* ---------- a swing, so that the others can see it ---------- */
  /* 17 numbers: hole, stroke, club, ball x and z, aim, top of the backswing, seconds back and down, left-handed, then how the ball left (speed x y z, spin, its axis x y z) */
  const DIG = [0, 0, 0, 2, 2, 4, 1, 2, 2, 0, 2, 2, 2, 1, 4, 4, 4], LOW = [0, 1, 0, -20000, -20000, -100, 0, .1, .05, 0, -120, -120, -120, -2000, -1.01, -1.01, -1.01], TOP = [17, 99, 10, 20000, 20000, 100, 360, 4, 3, 1, 120, 120, 120, 2000, 1.01, 1.01, 1.01];
  const swungOf = v => v.length === 17 && v.every((n, i) => Number.isFinite(n) && n >= LOW[i] && n <= TOP[i] && (DIG[i] || n % 1 === 0)) ? v : null;
  const packSwing = l => { if (!Array.isArray(l) || l.length !== 17 || !l.every(Number.isFinite)) return ''; const v = swungOf(l.map((n, i) => +(i > 5 && i < 9 ? Math.max(LOW[i], Math.min(TOP[i], n)) : n).toFixed(DIG[i]) || 0)); return v ? v.join(',') : ''; };
  const readSwing = s => { if (typeof s !== 'string' || s.length > 160 || !/^-?\d+(\.\d+)?(,-?\d+(\.\d+)?)*$/.test(s)) return null; const v = swungOf(s.split(',').map(Number)); return v && { h: v[0], k: v[1], v }; };
  /* 10 numbers for an effect: running number, kind, hole, strokes, look, four that depend on the kind, one more. A seat keeps the last three, ';' between them */
  const FLOW = [0, 0, 0, 0, 0, -20000, -20000, -20000, -20000, 0], FTOP = [999, 13, 17, 99, 242, 20000, 20000, 20000, 20000, 999], cents = i => i > 4 && i < 9;
  const effectOf = v => v.length === 10 && v.every((n, i) => Number.isFinite(n) && n >= FLOW[i] && n <= FTOP[i] && (cents(i) || n % 1 === 0)) ? v : null;
  const packEffect = l => Array.isArray(l) && l.length === 10 && l.every(Number.isFinite) ? effectOf(l.map((n, i) => +n.toFixed(cents(i) ? 2 : 0) || 0)) : null;
  const readEffects = s => { if (typeof s !== 'string' || s.length > 220 || !/^-?\d+(\.\d\d?)?([,;]-?\d+(\.\d\d?)?)*$/.test(s)) return []; const l = s.split(';').map(e => effectOf(e.split(',').map(Number))); return l.length < 4 && l.every(Boolean) ? l : []; };
  const readLevel = s => typeof s === 'string' && /^(easy|real|tour|acu)$/.test(s) ? s : '';
  const readLook = s => typeof s === 'string' && s.length <= 160 && /^[0-9a-zA-Z,.]*$/.test(s) ? s : '';

  /* ---------- what everyone sees ---------- */
  const here = s => !s.z && now() - s.b < AWAY, list4 = v => Array.isArray(v) ? v : v && typeof v === 'object' ? Object.assign([], v) : [];      // the database hands 0, 1, 2 back as a list
  const seats = d => list4(d && d.seats).map((s, i) => [s, i]).filter(([s, i]) => s && i < MAX && typeof s.u === 'string');
  function view(d, mine, ping = 0) {
    const f = d.info, n = holes(f.l), l = seats(d), first = [...l].sort((a, b) => a[0].j - b[0].j), host = first.find(([s]) => here(s)) || first.find(([s]) => !s.z) || first[0];
    const names = {}, name = (s, i) => { const a = called(s.m, i), k = Board.same ? Board.same(a) : a; names[k] = (names[k] || 0) + 1; return names[k] > 1 ? `${a.slice(0, 10)} ${names[k]}` : a; };      // two players with one nickname
    return {
      s: f.st, course: f.c, nine: f.k, long: !!f.l, level: f.v, free: f.v === 'free', open: !!f.o, seed: f.seed, startedAt: f.go || 0, hostId: host ? host[0].u : '',
      players: l.filter(([s]) => f.st === 'play' || !s.z).map(([s, i]) => { const scores = nums(s.s).slice(0, n); return { id: s.u, i, name: name(s, i), me: s.u === mine, host: !!host && s === host[0], ready: s.r === f.e, here: here(s), left: !!s.z, ping: s.u === mine ? ping : s.g > 0 ? s.g : 0, scores, shot: s.h ? { h: s.h.h, k: s.h.k, x: s.h.x, z: s.h.z } : null, level: f.v === 'free' ? readLevel(s.v) || 'real' : f.v, look: readLook(s.d), swing: readSwing(s.w), fx: readEffects(s.f), done: scores.length === n }; })
    };
  }

  /* ---------- taking a seat ---------- */
  const own = (secret, i, n, w) => Promise.all([sha(`${secret}|${n}`), w ? sha(`${secret}|${n - 1}`) : '']).then(([k, w]) => ({ k, w, n }));
  const face = (n, u, m, extra) => ({ n, u, m, j: TS, b: TS, r: 0, z: false, s: '', ...extra });
  /* a write whose answer got lost may still have landed, so look before trying again. True when seat i is ours */
  async function claim(code, i, me, n, m, more) {
    for (let k = 0; ; k++) {
      let e = null; try { await patch({ [`keys/${code}/${i}`]: await own(me.secret, i, n), [`rooms/${code}/seats/${i}`]: face(n, me.u, m), ...more }); return true; } catch (x) { e = x; }
      try { const s = await ask(`rooms/${code}/seats/${i}`); if (s && s.u === me.u) return true; if (refused(e) || s && s.n >= n) return false; } catch (x) { e = x; }
      if (k > 1) throw fail('offline', e.message); await wait(500 << k);
    }
  }
  const fresh = async () => { const secret = hex(random(16)); return { secret, u: (await sha(secret + '|id')).slice(0, 16) }; };
  /* remember the seat at once: if the next request gets lost, joining again goes back to it instead of taking a second one */
  const hold = (code, i, me, course) => put({ code, i, secret: me.secret, u: me.u, course, t: Date.now(), scores: [] });
  const shape = o => ({ c: o.course, k: o.nine || 0, l: !!o.long, v: o.level, o: !!o.open });
  const ready = () => { if (!shared) throw fail('offline', 'no matches here'); };
  async function create(o) {
    ready(); await clock(); const me = await fresh();
    for (let k = 0; k < 6; k++) { const code = newCode(), s = shape(o); if (await claim(code, 0, me, 1, called(o.name, 0), { [`rooms/${code}/info`]: { t: TS, st: 'wait', seed: crypto.getRandomValues(new Uint32Array(1))[0] % 1e9, q: s.o ? TS : 0, ...s, e: 1, by: '0' } })) { hold(code, 0, me, o.course); return room(code, 0, me); } }
    throw fail('offline', 'no free code');
  }
  async function join(code, name) {
    ready(); code = tidyCode(code); if (!code) throw fail('none'); const held = seat(); if (held && held.code === code) try { return await resume(); } catch (e) { if (e.why === 'offline') throw e; }
    await clock(); const me = await fresh(); let d = await read(code);
    for (let k = 0; k < 8; k++) {
      if (!d || !d.info) throw fail('none'); if (d.info.st !== 'wait') throw fail('started'); const l = list4(d.seats);
      /* an empty chair first, then one whose player left, then one that has been empty for three minutes */
      const all = Array.from({ length: MAX }, (_, i) => i), i = all.find(i => !l[i]) ?? all.find(i => l[i].z) ?? all.find(i => now() - l[i].b > FREE); if (i === undefined || i >= MAX) throw fail('full');
      let got; try { got = await claim(code, i, me, l[i] ? l[i].n + 1 : 1, called(name, i)); } catch (e) { if (!seat()) hold(code, i, me, d.info.c); throw e; }      // it may still have landed
      if (got) { hold(code, i, me, d.info.c); return room(code, i, me); } d = await read(code);      // someone was quicker: look again
    }
    throw fail('full');
  }
  /* a seat this device still holds */
  function seat() { const h = get(); return shared && h && h.code && Date.now() - h.t < HELD ? { code: h.code, course: h.course } : null; }
  async function resume() {
    ready(); const h = seat() && get(); if (!h) throw fail('none'); await clock(); const d = await read(h.code), s = d && d.info && list4(d.seats)[h.i];
    if (!s || s.u !== h.u) { put(null); throw fail(!d || !d.info ? 'none' : d.info.st === 'wait' ? 'none' : 'started'); } return room(h.code, h.i, { secret: h.secret, u: h.u }, h.scores);
  }
  /* open rooms that still wait. Looking also clears away a few old ones */
  const floor = ms => Math.floor(now() / ms) * ms;      // the rules only take a whole hour or a whole day here
  async function list() {
    ready(); await clock(); const got = await ask('rooms', { q: { orderBy: '"info/q"', startAt: floor(36e5) - HELD, limitToLast: 40 } }) || {}, out = [], dead = []; sweep(got);
    for (const [code, d] of Object.entries(got)) { if (!d.info || d.info.st !== 'wait') continue; const v = view(d), on = v.players.filter(p => p.here), host = v.players.find(p => p.host); if (on.length && on.length < MAX && host) out.push({ code, host: host.name, course: v.course, long: v.long, level: v.level, n: on.length, t: d.info.t }); }
    return out.sort((a, b) => b.t - a.t).slice(0, 20);
  }
  async function sweep(got) {
    const drop = code => patch({ [`rooms/${code}`]: null, [`keys/${code}`]: null }).catch(() => { }), empty = Object.entries(got).filter(([, d]) => d.info && seats(d).every(([s]) => s.z || now() - s.b > 660000)).map(([c]) => c);
    try { const old = await ask('rooms', { q: { orderBy: '"info/t"', endAt: floor(864e5) - 864e5, limitToFirst: 5 } }) || {}; for (const c of new Set([...Object.keys(old), ...empty.slice(0, 5)])) await drop(c); } catch (e) { }
  }

  /* ---------- in the room ---------- */
  async function room(code, i, me, kept) {
    const data = { v: await read(code) }; let mine = data.v && list4(data.v.seats)[i]; if (!mine || !data.v.info) throw fail('none');
    const on = {}, fire = (ev, x) => (on[ev] || []).slice().forEach(f => { try { f(x); } catch (e) { console.error(e); } });
    let ping = 0, n = mine.n, over = false, last = '', src = null, heard = Date.now(), lost = false, tries = 0, again = 0;
    const was = nums(mine.s), old = Array.isArray(kept) && kept.length > was.length ? kept : was;      // a hole that never reached the server is still on this device
    const my = { m: mine.m, r: mine.r, z: false, s: old, h: mine.h || null, d: readLook(mine.d), v: readLevel(mine.v), w: readSwing(mine.w) ? mine.w : '', f: readEffects(mine.f) };
    let rich = true;      // false: the database has older rules and refuses clothes, swings and effects, so this match goes on without them
    const r = { code, me: me.u, state: view(data.v, me.u), on(ev, f) { (on[ev] = on[ev] || []).push(f); return r; }, off(ev, f) { on[ev] = (on[ev] || []).filter(x => x !== f); return r; }, ready: v => { my.r = v ? data.v.info.e : 0; return push(); }, set: o => ops(info => info.st !== 'wait' ? null : { ...info, ...clean(o), ...(same(info, clean(o)) ? {} : { e: info.e + 1 }) }), start: () => ops(info => info.st !== 'wait' ? null : { ...info, st: 'play', go: TS }), score, shot, swing, effect, look, level, leave };
    const clean = o => { const q = {}, s = shape({ ...o }); for (const [a, b] of [['course', 'c'], ['nine', 'k'], ['long', 'l'], ['level', 'v'], ['open', 'o']]) if (o[a] !== undefined) q[b] = s[b]; return q; };
    const same = (info, q) => ['c', 'k', 'l', 'v'].every(k => q[k] === undefined || q[k] === info[k]);      // a changed game asks everyone to be ready again; opening the room to all does not
    const save = () => put({ code, i, secret: me.secret, u: me.u, course: data.v.info.c, t: Date.now(), scores: my.s });
    /* the last hole is in and has landed: nothing left to come back to */
    const full = () => data.v && data.v.info && my.s.length >= holes(data.v.info.l);
    function end() { if (over) return; close(); if ((get() || {}).u === me.u) put(null); fire('end'); }
    function close() { over = true; if (src) src.close(); src = null; clearTimeout(again); clearTimeout(asks); clearInterval(beat); clearInterval(tick); clearInterval(pinger); for (const [t, e, f] of ears) t.removeEventListener(e, f); }
    function show() { if (over) return; if (!data.v || !data.v.info) return end(); const s = list4(data.v.seats)[i]; if (!s || s.u !== me.u) return end(); const v = view(data.v, me.u, ping), own_ = v.players.find(p => p.me); if (own_ && v.s === 'play' && my.s.length > own_.scores.length) { own_.scores = [...my.s]; own_.done = my.s.length === holes(v.long); } const t = JSON.stringify(v); if (t === last) return; last = t; r.state = v; fire('change', v); }

    /* ---------- writing: one at a time, always the whole seat, so a repeat does no harm ---------- */
    let dirty = false, pump = null, jobs = [], woke = null; const nap = ms => new Promise(ok => { woke = ok; setTimeout(ok, ms); });
    const push = () => { dirty = true; return pump = pump || run().finally(() => { pump = null; if (!over && (dirty || jobs.length)) push(); }); };
    const ops = f => new Promise((ok, no) => { jobs.push({ f, ok, no }); push(); });
    async function run() {
      for (let bad = 0, slow = 0; (dirty || jobs.length) && !over;) {
        dirty = false; const job = jobs[0], info = job && data.v && data.v.info; let next = info ? job.f(info) : null; if (job && !next) { jobs.shift(); job.no(fail('started')); dirty = true; continue; }
        const moved = next && next.e !== info.e; if (moved && my.r === info.e) my.r = next.e; const { go, ...rest } = next || {}, key = await own(me.secret, i, n + 1, true), play = data.v && data.v.info && data.v.info.st === 'play';
        dirty = dirty && !!next && next.st === 'play';      // what was called while the key was made goes out now, in this one write. Only the write that starts the match can't hold it yet
        const body = { [`keys/${code}/${i}`]: key, [`rooms/${code}/seats/${i}`]: { n: n + 1, u: me.u, m: my.m, j: mine.j, b: TS, r: my.r, z: my.z, g: ping, s: play ? line(my.s) : '', ...(my.v ? { v: my.v } : {}), h: play ? my.h : null, ...(rich && my.d ? { d: my.d } : {}), ...(rich && play && my.w ? { w: my.w } : {}), ...(rich && play && my.f.length ? { f: my.f.map(e => e.join(',')).join(';') } : {}) } };
        if (next) body[`rooms/${code}/info`] = { ...rest, ...(go ? { go } : {}), q: next.st === 'wait' && next.o ? next.t : 0, by: String(i) };
        const sent = body[`rooms/${code}/seats/${i}`], done = () => { bad = slow = 0; if (job) { data.v.info = { ...next, ...(next.go ? { go: now() } : {}) }; jobs.shift(); job.ok(); show(); } if (play && full() && sent.s === line(my.s) && (get() || {}).u === me.u) put(null); };
        try { await patch(body); n++; done(); const k = n, line_ = src; setTimeout(() => { if (!over && line_ && src === line_ && told < k && data.v && data.v.info && data.v.info.st === 'play') ask_(); }, 1600); setTimeout(() => { const s = data.v && list4(data.v.seats)[i]; if (!over && line_ && src === line_ && s && s.u === me.u && s.n < k) drop(); }, 7000); } catch (e) {
          let d; try { d = await read(code); } catch (x) { dirty = true; await nap(Math.min(8000, 700 << slow++)); if (my.z && slow > 2) return; continue; }
          const s = d && d.info && list4(d.seats)[i]; if (!s || s.u !== me.u) { jobs.splice(0).forEach(j => j.no(fail('none'))); if (d) data.v = d; else data.v = null; end(); return; }
          data.v = d; if (s.n > n) { const landed = s.n === n + 1 && s.s === sent.s && s.z === sent.z && s.r === sent.r && (!next || d.info.st === next.st && ['c', 'k', 'l', 'v', 'o', 'e'].every(k => d.info[k] === next[k])); n = s.n; if (landed) done(); else dirty = true; show(); continue; }
          if (d.info.st === 'play' && my.v !== readLevel(s.v)) { my.v = readLevel(s.v); if (refused(e)) { dirty = true; continue; } }      // picked just as the match began: the one that landed counts
          if (refused(e)) { if (rich && (sent.d || sent.w || sent.f) && !(job && d.info.st !== 'wait') && line(my.s).startsWith(s.s || '')) { rich = false; dirty = true; continue; } if (job && d.info.st !== 'wait') { jobs.shift(); job.no(fail('started')); } const told = nums(s.s); if (!line(my.s).startsWith(s.s)) { my.s = told.concat(my.s.slice(told.length)); save(); } if (++bad > 3) { if (job) { jobs.shift(); job.no(e); } console.warn('match', e.message); if (!jobs.length) { dirty = false; return; } bad = 0; } }
          dirty = true; await nap(Math.min(8000, 400 << slow++)); show();
        }
      }
    }
    /* holes already told stay as they were told */
    function score(l) { if (!Array.isArray(l) || l.length <= my.s.length) return pump || Promise.resolve(); my.s = my.s.concat(l.slice(my.s.length)).slice(0, holes(data.v.info.l)); save(); show(); return push(); }
    let shotT = 0, shotAt = 0; const near = v => Math.max(-20000, Math.min(20000, Math.round((+v || 0) * 100) / 100));
    function shot(q) { my.h = { h: Math.max(0, Math.min(17, q.h | 0)), k: Math.max(0, Math.min(99, q.k | 0)), x: near(q.x), z: near(q.z) }; clearTimeout(shotT); const w = shotAt + 1000 - Date.now(), go = () => { shotAt = Date.now(); if (!over) push(); }; w > 0 ? shotT = setTimeout(go, w) : go(); }
    /* what my golfer wears (Wardrobe.pack), and each swing the moment the ball is hit. A shot still waiting its turn goes out with it */
    /* my own swing level, in a match where everybody picks (level 'free'). Settled once the match is on */
    function level(s) { s = readLevel(s); if (!s || s === my.v || data.v.info.st !== 'wait') return pump || Promise.resolve(); my.v = s; return push(); }
    function look(s) { s = readLook(s); if (s === my.d) return pump || Promise.resolve(); my.d = s; return rich ? push() : Promise.resolve(); }
    function swing(l) { const s = packSwing(l); if (!s || s === my.w) return pump || Promise.resolve(); my.w = s; if (!rich) return Promise.resolve(); clearTimeout(shotT); shotAt = Date.now(); return push(); }
    /* an effect on my screen, for the others to see. In the same moment as a swing it goes out in the same write */
    function effect(l) { const e = packEffect(l), z = my.f[my.f.length - 1]; if (!e || z && z.join() === e.join()) return pump || Promise.resolve(); my.f = [...my.f, e].slice(-3); if (!rich) return Promise.resolve(); clearTimeout(shotT); shotAt = Date.now(); return push(); }
    async function leave() { if (over) return; my.z = true; put(null); clearTimeout(shotT); woke && woke(); const p = push(); await Promise.race([p.then(() => dirty && pump), wait(2500)]); if (!over) close(); }

    /* ---------- listening ---------- */
    /* the server sends the whole room once, then only what changed. path: where, data: what is there now */
    function apply(path, v, merge) {
      const keys = path.split('/').filter(Boolean); if (merge) return Object.entries(v || {}).forEach(([k, x]) => apply(`${path}/${k}`, x)); if (!keys.length) { data.v = v; return; }
      if (!data.v || typeof data.v !== 'object') data.v = {}; let o = data.v; for (const k of keys.slice(0, -1)) { if (!o[k] || typeof o[k] !== 'object') o[k] = {}; o = o[k]; } const k = keys[keys.length - 1]; if (v === null) delete o[k]; else o[k] = v;
    }
    const alive = () => { heard = Date.now(); tries = 0; if (lost) { lost = false; fire('back'); } };
    function listen() {
      if (over) return; clearTimeout(asks); asks = 0; if (src) src.close(); const me_ = src = new EventSource(url('rooms/' + code)); heard = Date.now();
      const took = merge => e => { if (src !== me_ || over) return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } alive(); if (m && typeof m.path === 'string') { apply(m.path, m.data, merge); const s = data.v && list4(data.v.seats)[i]; if (s && s.u === me.u) told = s.n; show(); } };
      src.addEventListener('put', took(false)); src.addEventListener('patch', took(true)); src.addEventListener('keep-alive', () => src === me_ && alive()); for (const ev of ['cancel', 'auth_revoked']) src.addEventListener(ev, () => src === me_ && drop()); src.onerror = () => src === me_ && drop();
    }
    /* some networks hold the stream back and hand it over in lumps: my own news should come round within a moment. If it doesn't, ask every second instead,
       and try the stream again later. After the second time it stays with asking */
    let told = 0, lumps = 0, asks = 0; function ask_() {
      if (src) src.close(); src = null; clearTimeout(asks); lumps++; const since = Date.now();
      (async function go() { if (over || src) return; try { const d = await read(code); if (over || src) return; data.v = d; alive(); show(); } catch (e) { if (!over && !src && Date.now() - heard > 9000) return drop(); } if (over || src) return; if (lumps < 2 && Date.now() - since > 30000) return listen(); asks = setTimeout(go, document.hidden ? 5000 : 1000); })();
    }
    /* the line went dead, or the database is full: ask plainly every few seconds until it streams again */
    function drop() { if (over) return; clearTimeout(asks); asks = 0; if (src) src.close(); src = null; if (!lost) { lost = true; fire('lost'); } clearTimeout(again); again = setTimeout(async () => { if (over) return; try { const d = await read(code); if (over) return; data.v = d; show(); } catch (e) { } if (!over) listen(); }, Math.min(8000, 600 << Math.min(4, tries++))); }
    /* ping: how long the server takes to answer a tiny question, in ms, there and back. The middle one of the last three, so one hiccup doesn't count.
       The others see it with this seat's next sign of life. 0: not known */
    const took3 = []; let asking = false; async function gauge() {
      if (over || asking || document.hidden) return; asking = true; const a = performance.now(); let ms = 0; try { await ask(`rooms/${code}/info/st`); ms = Math.max(1, Math.min(9999, Math.round(performance.now() - a))); } catch (e) { } asking = false; if (over) return;
      if (!ms) { took3.length = 0; ping = 0; return show(); } took3.push(ms); if (took3.length > 3) took3.shift(); const first = !ping; ping = [...took3].sort((x, y) => x - y)[took3.length >> 1]; if (first) push(); show();
    }
    const pinger = setInterval(gauge, 6000); ask(`rooms/${code}/info/st`).catch(() => { }).then(gauge);      // the first question only opens the line
    const wake = () => { if (over || document.hidden) return; if (woke) woke(); push(); if (!src && !asks || Date.now() - heard > 35000) { tries = 0; drop(); } }, gone = () => { if (!over && src) drop(); };
    const ears = [[document, 'visibilitychange', wake], [window, 'online', wake], [window, 'pageshow', wake], [window, 'offline', gone]]; for (const [t, e, f] of ears) t.addEventListener(e, f);
    const beat = setInterval(() => document.hidden || push(), BEAT), tick = setInterval(() => { if (Date.now() - heard > 42000) { heard = Date.now(); drop(); } show(); }, 3000);
    last = JSON.stringify(r.state); if (data.v.info.st !== 'play' || !full()) save(); listen(); if (mine.z || old.length > was.length || now() - mine.b > 10000) push(); return r;
  }

  return { shared, MAX, create, join, list, seat, resume, tidyCode };
})();
