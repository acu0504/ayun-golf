/* The leaderboard: one for each course, with every player's best 18-hole score. Scores stay on this device, and also go to the shared board once SHARED names one.
   A shared score holds the nickname, strokes, par, holes, level and the time. Nothing else is sent. */
window.Board = (() => {
  const SHARED = 'truearc-1c883';      // the Firebase project's id. Not a secret: what anyone may do is decided by the rules kept there. Empty = this device only
  const LEVELS = ['easy', 'real', 'tour', 'acu'], TOP = 20, KEY = 'ayun.board18', WAIT = 'ayun.board18.wait', SELF = 'ayun.board.me';
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const shared = !!SHARED && location.protocol !== 'file:' && !window.claude && !!(window.crypto && crypto.subtle);
  const BASE = `projects/${SHARED}/databases/(default)/documents`, API = `https://firestore.googleapis.com/v1/${BASE}`;

  /* ---------- names ---------- */
  /* ROOT is refused anywhere in a name, even spaced out or written with numbers. WORD only as a whole word, because real names contain them (Nazim, Babita, Fukuda, Rishit) */
  const ROOT = /fuck|bitch|cunt|nigger|nigga|faggot|pukimak|kimak|kontol|memek|lancau|lanjiao|cibai|chibai|cheebye|pundek|butoh|asshole|arsehole|bastard|penis|vagina|pussy|whore|bullshit|shithead|motherf|jancok|ngentot/;
  const WORD = /^(fuk|fck|fcuk|shit|shitty|shite|babi|puki|anjing|anjir|sial|sialan|kote|pantat|jubo|jubur|burit|keling|nazi|hitler|rape|rapist|cock|dick|slut|fag|tits|porn|porno|sex|penis|anus|bodoh|celaka|haram jadah|pepek|tetek|pelacur|paedo|pedo|kkk|isis)$/;
  const plain = s => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[0134578@$!]/g, c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i' })[c]);
  const rude = s => { const p = plain(s), run = p.replace(/[^a-z]/g, ''); return [run, run.replace(/(.)\1{2,}/g, '$1$1'), run.replace(/(.)\1+/g, '$1')].some(x => ROOT.test(x) || WORD.test(x)) || p.split(/[^a-z]+/).some(w => WORD.test(w) || WORD.test(w.replace(/(.)\1+/g, '$1'))); };
  const tidy = s => String(s || '').normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, 12).trim(), same = s => tidy(s).toLowerCase();
  /* '' when the name is fine, otherwise what to tell the player */
  const wrong = s => { const n = tidy(s); return !n ? 'Type a nickname first.' : /[^\p{L}\p{M}\p{N} .'_-]/u.test(n) ? 'Use letters, numbers and spaces only.' : !/[\p{L}\p{N}]/u.test(n) ? 'Use at least one letter or number.' : (n.match(/\p{N}/gu) || []).length > 4 ? 'Use four numbers at most, so nobody posts a phone number.' : rude(n) ? 'Please pick a friendlier nickname.' : ''; };

  /* ---------- scores ---------- */
  const order = (a, b) => a.s - b.s || a.t - b.t;
  const possible = r => Number.isInteger(r.s) && Number.isInteger(r.p) && r.h === 18 && r.s >= r.h * 2 && r.s <= r.h * 25;
  const mine = k => (get(KEY, {})[k] || []).filter(r => r && typeof r.n === 'string' && Number.isFinite(r.s) && Number.isFinite(r.p) && LEVELS.includes(r.l)).sort(order);
  /* one line for each name: a better round replaces the old one, a worse one changes nothing */
  function keep(k, r) { const all = get(KEY, {}), l = mine(k), i = l.findIndex(x => same(x.n) === same(r.n)); if (i >= 0 && l[i].s <= r.s) return false; if (i >= 0) l.splice(i, 1); l.push(r); all[k] = l.sort(order).slice(0, TOP); put(KEY, all); return true; }

  /* ---------- the shared board ---------- */
  const ask = async (url, body) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 9000); try { const r = await fetch(url, { signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer', ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) }); if (!r.ok) throw Object.assign(new Error('board ' + r.status), { status: r.status }); return await r.json(); } finally { clearTimeout(t); } };
  /* a line's address: made from a random number that never leaves this device, so the lines of one player can't be tied together */
  async function line(k, n) { let id = get(SELF, ''); if (!id) put(SELF, id = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')); const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${id}|${k}|${same(n)}`)); return Array.from(new Uint8Array(h).slice(0, 16), b => b.toString(16).padStart(2, '0')).join(''); }
  async function send(k, r) {
    const name = `${BASE}/boards/${k}/scores/${await line(k, r.n)}`, int = v => ({ integerValue: String(v) });
    await ask(`${API}:commit`, { writes: [{ update: { name, fields: { n: { stringValue: r.n }, s: int(r.s), p: int(r.p), h: int(r.h), l: { stringValue: r.l } } }, updateTransforms: [{ fieldPath: 't', setToServerValue: 'REQUEST_TIME' }] }] });
  }
  /* rounds that could not be sent wait here and go the next time the board is used */
  let going = null; const flush = () => going || (going = (async () => { for (const [k, r] of get(WAIT, [])) { try { await send(k, r); } catch (e) { if (!(e.status >= 400 && e.status < 500 && e.status !== 429)) return false; console.warn('board', e.status); } put(WAIT, get(WAIT, []).slice(1)); } return true; })().finally(() => { going = null; }));
  const seen = {};
  async function fetchTop(k, fresh) {
    if (!fresh && seen[k] && Date.now() - seen[k].at < 60000) return seen[k].rows;
    const got = await ask(`${API}/boards/${k}:runQuery`, { structuredQuery: { from: [{ collectionId: 'scores' }], orderBy: [{ field: { fieldPath: 's' } }], limit: TOP } });
    const rows = got.filter(x => x.document).map(({ document: { fields: f } }) => ({ n: tidy(f.n && f.n.stringValue), s: +(f.s && f.s.integerValue), p: +(f.p && f.p.integerValue), l: (f.l || {}).stringValue, t: Date.parse(f.t && f.t.timestampValue) || 0 })).filter(r => Number.isFinite(r.s) && Number.isFinite(r.p) && LEVELS.includes(r.l) && !wrong(r.n)).sort(order).filter((r, i, a) => a.findIndex(x => same(x.n) === same(r.n)) === i);      // a player on two devices is one player
    seen[k] = { at: Date.now(), rows }; return rows;
  }

  return {
    LEVELS, shared, wrong, tidy, same, possible,
    /* a finished round. rows: [{ n, s, p, h }] */
    post(k, level, rows) { const wait = get(WAIT, []); for (const q of rows) { const r = { n: tidy(q.n), s: q.s, p: q.p, h: q.h, l: level, t: Date.now() }; if (wrong(r.n) || !possible(r)) continue; if (keep(k, r) && shared) wait.push([k, r]); } if (shared) put(WAIT, wait.slice(-40)); },
    /* names this device has put on a board, so a player finds their own line */
    names: k => mine(k).map(r => same(r.n)),
    /* the best twenty: { rows, all } where all says whether these are everyone's */
    async top(k) { if (!shared) return { rows: mine(k), all: false }; const had = get(WAIT, []).length; try { const sent = !had || await flush(); return { rows: await fetchTop(k, had && sent), all: true, waiting: !sent }; } catch (e) { console.warn('board', e.message); return { rows: mine(k), all: false, failed: true }; } }
  };
})();
