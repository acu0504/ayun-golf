/* The leaderboards: two for each course, with every player's best 18-hole score and best 9-hole score. Scores stay on this device, and also go to the shared board once SHARED names one.
   A shared score holds the nickname, strokes, par, holes, level and the time. Nothing else is sent. */
window.Board = (() => {
  const SHARED = 'truearc-1c883';      // the Firebase project's id. Not a secret: what anyone may do is decided by the rules kept there. Empty = this device only
  const LEVELS = ['easy', 'real', 'tour', 'acu', 'cup'], TOP = 20, KEY = 'ayun.board18', WAIT = 'ayun.board18.wait', SELF = 'ayun.board.me';
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const shared = !!SHARED && location.protocol !== 'file:' && !window.claude && !!(window.crypto && crypto.subtle);
  const BASE = `projects/${SHARED}/databases/(default)/documents`, API = `https://firestore.googleapis.com/v1/${BASE}`;

  /* ---------- names ---------- */
  /* ROOT is refused anywhere in a name, even spaced out or written with numbers. WORD only as a whole word, because real names contain them (Nazim, Babita, Fukuda, Rishit) */
  const ROOT = /fuck|bitch|cunt|nigger|nigga|faggot|pukimak|kimak|kontol|memek|lancau|lanjiao|cibai|chibai|cheebye|pundek|butoh|asshole|arsehole|bastard|penis|vagina|pussy|whore|bullshit|shithead|motherf|jancok|ngentot/;
  const WORD = /^(fuk|fck|fcuk|shit|shitty|shite|babi|puki|anjing|anjir|sial|sialan|kote|pantat|jubo|jubur|burit|keling|nazi|hitler|rape|rapist|cock|dick|slut|fag|tits|porn|porno|sex|penis|anus|anal|bodoh|celaka|haram jadah|pepek|tetek|pelacur|paedo|pedo|kkk|isis)$/;
  /* letters that only look like plain ones */
  const ALIKE = { ƒ: 'f', ı: 'i', ø: 'o', ł: 'l', đ: 'd', ħ: 'h', ß: 's', а: 'a', е: 'e', о: 'o', с: 'c', р: 'p', х: 'x', у: 'y', і: 'i', к: 'k', т: 't', м: 'm', н: 'h', в: 'b', ѕ: 's', α: 'a', ε: 'e', ι: 'i', κ: 'k', ν: 'v', ο: 'o', ρ: 'p', τ: 't', υ: 'u' };
  const plain = s => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\x00-\x7f]/g, c => ALIKE[c] || c).replace(/[0134578@$!]/g, c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i' })[c]);
  const rude = s => { const p = plain(s), run = p.replace(/[^a-z]/g, ''); return [run, run.replace(/(.)\1{2,}/g, '$1$1'), run.replace(/(.)\1+/g, '$1')].some(x => ROOT.test(x) || WORD.test(x)) || p.split(/[^a-z]+/).some(w => WORD.test(w) || WORD.test(w.replace(/(.)\1+/g, '$1'))); };
  const tidy = s => String(s || '').normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, 12).trim(), same = s => tidy(s).toLowerCase();
  /* '' when the name is fine, otherwise what to tell the player */
  const wrong = s => { const n = tidy(s); return !n ? 'Type a nickname first.' : /[^\p{L}\p{M}\p{N} .'_-]/u.test(n) ? 'Use letters, numbers and spaces only.' : !/[\p{L}\p{N}]/u.test(n) ? 'Use at least one letter or number.' : (n.match(/\p{N}/gu) || []).length > 4 ? 'Use four numbers at most, so nobody posts a phone number.' : rude(n) ? 'Please pick a friendlier nickname.' : ''; };

  /* ---------- scores ---------- */
  /* a board is a course (18 holes), a course with .9 behind it (9 holes), or a week of the tournament */
  const nine = k => /\.9$/.test(k), at = k => nine(k) ? `nines/${k.slice(0, -2)}/scores` : `${Week.is(k) ? 'weeks' : 'boards'}/${k}/scores`;
  /* the tournament is played on its own fixed level only */
  const fits = (k, l) => Week.is(k) ? l === 'cup' : LEVELS.includes(l);
  const order = (a, b) => a.s - b.s || a.t - b.t;
  const possible = r => Number.isInteger(r.s) && Number.isInteger(r.p) && (r.h === 18 || r.h === 9) && r.s >= r.h * 2 && r.s <= r.h * 25;
  const mine = k => (get(KEY, {})[k] || []).filter(r => r && typeof r.n === 'string' && Number.isFinite(r.s) && Number.isFinite(r.p) && fits(k, r.l)).sort(order);
  const HELD = 26;      // weeks a tournament score stays here: it is the only proof that this device is the champion's (js/champion.js)
  /* one line for each name: a better round replaces the old one, a worse one changes nothing */
  function keep(k, r) { const all = get(KEY, {}), l = mine(k), i = l.findIndex(x => same(x.n) === same(r.n)); if (i >= 0 && l[i].s <= r.s) return false; if (i >= 0) l.splice(i, 1); l.push(r); for (const w in all) if (Week.is(w) && +w < Week.n() - HELD) delete all[w]; all[k] = l.sort(order).slice(0, TOP); put(KEY, all); return true; }

  /* ---------- the shared board ---------- */
  const ask = async (url, body) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 9000); try { const r = await fetch(url, { signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer', ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) }); if (!r.ok) throw Object.assign(new Error('board ' + r.status), { status: r.status }); return await r.json(); } finally { clearTimeout(t); } };
  /* a line's address: made from a random number that never leaves this device, so the lines of one player can't be tied together */
  async function line(k, n) { let id = get(SELF, ''); if (!id) put(SELF, id = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')); const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${id}|${k}|${same(n)}`)); return Array.from(new Uint8Array(h).slice(0, 16), b => b.toString(16).padStart(2, '0')).join(''); }
  async function send(k, r) {
    const name = `${BASE}/${at(k)}/${await line(k, r.n)}`, int = v => ({ integerValue: String(v) });
    await ask(`${API}:commit`, { writes: [{ update: { name, fields: { n: { stringValue: r.n }, s: int(r.s), p: int(r.p), h: int(r.h), l: { stringValue: r.l } } }, updateTransforms: [{ fieldPath: 't', setToServerValue: 'REQUEST_TIME' }] }] });
  }
  /* rounds that could not be sent wait here and go the next time the board is used. One the board refuses gets three visits, and the player is told; it stays on this device either way */
  const refused = new Set(); let late = false;      // late: a tournament score was still waiting when its week ended
  let going = null; const flush = () => going || (going = (async () => { for (const [k, r, n = 0] of get(WAIT, [])) { let again = []; if (Week.over(k)) { late = true; put(WAIT, get(WAIT, []).slice(1)); continue; } try { await send(k, r); refused.delete(k + '|' + same(r.n)); } catch (e) { if (!(e.status >= 400 && e.status < 500 && e.status !== 429)) return false; console.warn('board', e.status); refused.add(k + '|' + same(r.n)); if (n < 2) again = [[k, r, n + 1]]; } put(WAIT, [...get(WAIT, []).slice(1), ...again]); } return true; })().finally(() => { going = null; }));
  if (shared) { const go = () => { if (get(WAIT, []).length) flush().catch(() => { }); }; setTimeout(go, 6000); addEventListener('online', go); }      // a score still waiting from last time goes by itself
  const seen = {};
  async function fetchTop(k, fresh) {
    if (!fresh && seen[k] && Date.now() - seen[k].at < 60000) return seen[k].rows;
    /* twenty lines at a time is all the rules allow. When some are left out (a repeated player, a rude name), the next lines fill the board, up to four times */
    let rows = [], from = null, docs = []; for (let i = 0; i < 4; i++) {
      const got = (await ask(`${API}/${at(k).slice(0, -7)}:runQuery`, { structuredQuery: { from: [{ collectionId: 'scores' }], orderBy: [{ field: { fieldPath: 's' } }, { field: { fieldPath: '__name__' } }], limit: TOP, ...(from ? { startAt: { values: from, before: false } } : {}) } })).filter(x => x.document);
      docs = docs.concat(got); rows = clean(docs, k); if (got.length < TOP || rows.length >= TOP) break; const d = got[got.length - 1].document; from = [d.fields.s, { referenceValue: d.name }];
    }
    rows = rows.slice(0, TOP); seen[k] = { at: Date.now(), rows }; first(k, rows[0]); return rows;
  }
  /* the best score of a board, for the course list. Kept for ten minutes, so opening the game often doesn't read every board again */
  const BEST = 'ayun.board.best', first = (k, r) => { const all = get(BEST, {}); all[k] = { at: Date.now(), r: r || null }; put(BEST, all); }, asked = {};
  async function readBest(k) {
    const old = get(BEST, {})[k]; if (old && Date.now() - old.at >= 0 && Date.now() - old.at < 6e5) return old.r;
    try {
      const got = (await ask(`${API}/${at(k).slice(0, -7)}:runQuery`, { structuredQuery: { from: [{ collectionId: 'scores' }], orderBy: [{ field: { fieldPath: 's' } }], limit: 3 } })).filter(x => x.document), l = clean(got, k);
      if (got.length === 3 && (!l.length || got.every(x => x.document.fields.s.integerValue === got[0].document.fields.s.integerValue))) return (await fetchTop(k, true))[0] || null;      // three hidden names, or a tie: the whole board decides
      first(k, l[0]); return l[0] || null;
    } catch (e) { if (old) return old.r; throw e; }
  }
  const clean = (docs, k) => docs.map(({ document: { fields: f } }) => ({ n: tidy(f.n && f.n.stringValue), s: +(f.s && f.s.integerValue), p: +(f.p && f.p.integerValue), l: (f.l || {}).stringValue, t: Date.parse(f.t && f.t.timestampValue) || 0 })).filter(r => Number.isFinite(r.s) && Number.isFinite(r.p) && fits(k, r.l) && !wrong(r.n)).sort(order).filter((r, i, a) => a.findIndex(x => same(x.n) === same(r.n)) === i);      // a player on two devices is one player

  /* a round that is still waiting to be sent shows on this device's view of the board already */
  const withMine = (k, rows) => { const w = get(WAIT, []).filter(x => x[0] === k && !refused.has(k + '|' + same(x[1].n))).map(x => x[1]); return w.length ? [...rows, ...w].sort(order).filter((r, i, a) => a.findIndex(x => same(x.n) === same(r.n)) === i).slice(0, TOP) : rows; };

  /* ---------- rivals ---------- */
  /* who beat this device's score since its player last looked. For each board: t, the newest score already seen; at, when it was asked; a, the scores already known; top, whether this device was first */
  const RIVAL = 'ayun.board.rival', known = o => new Map(Array.isArray((o || {}).a) ? o.a : []), ahead = (m, s) => new Map([...m].filter(x => x[1] < s).slice(0, 40));
  const record = (k, o) => { const all = get(RIVAL, {}); for (const w in all) if (Week.over(w)) delete all[w]; all[k] = o; put(RIVAL, all); }, newest = (t, rows) => rows.reduce((a, r) => Math.max(a, r.t), t || 0);
  /* the player has just seen this board */
  function looked(k, rows) { const m = mine(k); if (!m.length || !rows.length) return; const names = m.map(r => same(r.n)); record(k, { t: newest((get(RIVAL, {})[k] || {}).t, rows), at: Date.now(), a: [...ahead(new Map(rows.map(r => [same(r.n), r.s])), m[m.length - 1].s)], top: names.includes(same(rows[0].n)) }); }
  /* asks each board only for scores newer than the last one seen, so a quiet board costs one read. Twelve boards at a time, each once in half an hour */
  async function rivals(nick) {
    if (!shared) return []; const all = get(RIVAL, {}), now = Date.now(), at_ = k => { const a = (all[k] || {}).at || 0; return a > now ? 0 : a; };
    const keys = Object.keys(get(KEY, {})).filter(k => mine(k).length && !Week.over(k) && now - at_(k) > 18e5).sort((a, b) => at_(a) - at_(b)).slice(0, 12);
    return (await Promise.all(keys.map(async k => {
      try {
        const m = mine(k), names = m.map(r => same(r.n)), me = m.find(r => same(r.n) === same(nick)) || m[0], o = all[k] || {}, from = o.t || me.t - 12e4;
        const rows = clean((await ask(`${API}/${at(k).slice(0, -7)}:runQuery`, { structuredQuery: { from: [{ collectionId: 'scores' }], where: { fieldFilter: { field: { fieldPath: 't' }, op: 'GREATER_THAN', value: { timestampValue: new Date(from).toISOString() } } }, orderBy: [{ field: { fieldPath: 't' }, direction: 'DESCENDING' }], limit: TOP } })).filter(x => x.document), k).filter(r => !names.includes(same(r.n)));
        const x = { k, me, rows, t: newest(o.t || from, rows), top: !!o.top }; if (!beat(x).length) { told(x); return null; } return x;
      } catch (e) { console.warn('rivals', e.message); return null; }
    }))).filter(Boolean);
  }
  /* the scores of x that beat this player's and are still news */
  const beat = x => { const a = known(get(RIVAL, {})[x.k]); return x.rows.filter(r => r.s < x.me.s && !(a.get(same(r.n)) < x.me.s)); };
  function told(x) { const o = get(RIVAL, {})[x.k] || {}, a = known(o); for (const r of x.rows) a.set(same(r.n), Math.min(r.s, a.get(same(r.n)) ?? r.s)); const m = mine(x.k); record(x.k, { t: Math.max(o.t || 0, x.t), at: Date.now(), a: [...ahead(a, m.length ? m[m.length - 1].s : x.me.s)], top: !!o.top && !x.rows.some(r => r.s < m[0].s) }); }

  return {
    rivals, beat, told,
    LEVELS, shared, wrong, tidy, same, possible,
    /* a finished round. rows: [{ n, s, p, h }] */
    post(k, level, rows) { const wait = get(WAIT, []); for (const q of rows) { const r = { n: tidy(q.n), s: q.s, p: q.p, h: q.h, l: level, t: Date.now() }; if (wrong(r.n) || !possible(r) || (r.h === 9) !== nine(k)) continue; if (keep(k, r) && shared) wait.push([k, r]); } if (shared) put(WAIT, wait.slice(-40)); },
    /* the board for a round of h holes on a course */
    key: (id, h) => h === 9 ? id + '.9' : id,
    /* names this device has put on a board, so a player finds their own line */
    names: k => mine(k).map(r => same(r.n)),
    /* the fewest strokes this device has put on a board, null for none */
    low: k => (mine(k)[0] || { s: null }).s,
    /* the one best score, null for an empty board. Fails when the board can't be reached and nothing is kept */
    best: k => !shared ? Promise.resolve(mine(k)[0] || null) : asked[k] || (asked[k] = readBest(k).then(r => withMine(k, r ? [r] : [])[0] || null).finally(() => { delete asked[k]; })),
    /* a tournament week exactly as the shared board has it, nothing of this device mixed in. Fails when it can't be reached */
    week: w => shared ? fetchTop(String(w)) : Promise.reject(new Error('no shared board')),
    /* did this device play that score? */
    had: (k, n, s) => mine(String(k)).some(r => same(r.n) === same(n) && r.s === s),
    /* the best twenty: { rows, all } where all says whether these are everyone's */
    async top(k) { if (!shared) return { rows: mine(k), all: false }; const had = get(WAIT, []).length; try { const sent = !had || await flush(), l = await fetchTop(k, had && sent); looked(k, l); return { rows: withMine(k, l), all: true, waiting: !sent, late: late && !(late = false), refused: [...refused].filter(x => x.startsWith(k + '|')).map(x => x.slice(k.length + 1)) }; } catch (e) { console.warn('board', e.message); return { rows: mine(k), all: false, failed: true }; } }
  };
})();
