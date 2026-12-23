/* The coach: an original character. Calm, intense, few words, high standards. Every line is written for this game, and the voice is recorded from a voice model, not from a real person. */
const Coach = (() => {
  const LINES = {
    top: ['That\'s the one. Remember how it felt.', 'Pure. Now do it again.', 'No notes. Same swing.', 'That\'s what the work is for.', 'Cantik. Own it.', 'You didn\'t guess. You swung.'],
    good: ['Good. Not finished.', 'Solid. Tighten it up.', 'I\'ll take that. You should want more.', 'Close. Close isn\'t the goal.', 'Better. Stay hungry.'],
    'Coming over the top': ['Over the top. Hips first, then arms.', 'You rushed it from the shoulders. Start from the ground.', 'Arms too early. Let them drop.'],
    'Dropping too far inside': ['Too far inside. Keep the chest turning.', 'You got stuck behind it. Keep turning.'],
    'Arc got too wide': ['Too wide. Stay over the ball.', 'You reached for it. Turn, don\'t reach.'],
    'Arc got too narrow': ['You pulled in. Lead arm long.', 'Too narrow. Give it width.'],
    'Club above the arc': ['Too steep. Swing round, not up.', 'The club got high. Back on the arc.'],
    'Club under the arc': ['Too flat. Lift the hands.', 'The club dropped under. Hold the arc.'],
    'Smoother takeaway': ['Too quick going back. Three counts.', 'Slow is smooth. Take it back again.', 'You were in a hurry. The ball isn\'t.'],
    'Commit to the downswing': ['You quit on it. Commit.', 'Half a decision. Go through the ball.', 'Don\'t steer it. Hit it.'],
    'Save the speed for the ball': ['You spent it at the top. Save it for the ball.', 'Fast too early. Speed belongs at the bottom.'],
    'Hit it fat': ['Ground first. Ball first next time.', 'Heavy. Stay tall through it.'], 'Hit it thin': ['Thin. Stay down on it.', 'You came up. Stay in it.'], 'Topped it': ['Topped. Head still. Breathe.', 'That one hurts. Good. Fix it.'],
    'Chunked it': ['Chunked. Ball first. Then the ground.', 'You dug a hole. Keep turning.'], 'Hit the ground first': ['Heavy. Carry your speed through it.', 'Low point is behind the ball. Move it forward.'], 'Came up out of it': ['You stood up. Stay in your height.', 'Eyes down. Stay with it.'],
    'Face left open': ['Face open. That\'s your slice.', 'You held it open. Turn it back to square.'], 'Face turned shut': ['Shut face. That\'s your hook.', 'Too much hands. Quiet wrists.'], 'Nearly there': ['Close. Square it up.', 'Almost. Clean up the strike.'],
    'Off the toe': ['Off the toe. Find the middle.', 'You missed the middle. Slow down and find it.'], 'Off the heel': ['Off the heel. Give yourself room.', 'Heel. Balance, then swing.'],
    water: ['Wet. That\'s one. Let it go.', 'You paid for that one. Next shot.', 'Water doesn\'t care. Pick a smarter line.'], out: ['Out of bounds. Reload. Same routine.', 'Gone. Own it, then hit a better one.'],
    tree: ['Trees win that one. Take your medicine.', 'Get it back in play. No heroes.'], sand: ['Sand. Commit and splash it out.', 'Bunker. Speed through the sand.'], deep: ['Deep rough. Just get it out.', 'Bad lie. Smart shot.'],
    stiff: ['Now finish it.', 'You earned that look. Make it.'], lip: ['Lipped out. The stroke was there.', 'Too much pace. Die it in.'], short: ['Short never goes in.', 'Never got there. Be brave.'], long: ['Too strong. Feel the pace.', 'Raced past. Softer hands.'],
    tee: ['Pick a small target. Trust it.', 'One shot. Nothing else.', 'See it first. Then swing.', 'Quiet mind. Full turn.', 'Nobody remembers the last hole. Go.'],
    under: ['That\'s how you close a hole.', 'Good. Stay on it.', 'Keep your foot down.'], par: ['Par. Steady. Now go get one.', 'Par is fine. Fine isn\'t the plan.'], over: ['You gave one away. Take it back.', 'Dropped shot. Shake it off.', 'Not good enough. You know it. Next.'], bad: ['Rough hole. It\'s over. Next tee.', 'Champions have ugly holes too. Move on.'],
    end: ['Good work. Same time tomorrow.', 'Now go and practise the shot you hated most.']
  };
  const used = {};
  function line(k) { const l = LINES[k]; if (!l) return ''; let i = Math.floor(Math.random() * l.length); if (l.length > 1 && i === used[k]) i = (i + 1) % l.length; used[k] = i; return l[i]; }
  /* recorded lines, packed in one file: every phrase and number the coach can say. If it can't load, the words still show on screen. */
  let ac = null, pack = null, turn = 0, playing = []; const clips = {};
  function use(ctx) { ac = ctx; if (!pack) pack = load().catch(e => { console.warn('coach voice', e); setTimeout(() => { pack = null; }, 5000); return null; }); }
  async function load() {
    if (window.AYUN_VOICE) { const t = atob(AYUN_VOICE.bin), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return { ix: AYUN_VOICE.ix, b: b.buffer }; }
    const [ix, b] = await Promise.all(['voice/coach.json', 'voice/coach.bin'].map(u => fetch(u + (document.querySelector('meta[name=version]') ? '?v=' + document.querySelector('meta[name=version]').content : ''))).map(p => p.then(r => { if (!r.ok) throw new Error(r.status); return r; }))); return { ix: await ix.json(), b: await b.arrayBuffer() };
  }
  /* parts: a line, or several said one after another with a breath between */
  async function speak(parts) {
    if (!ac || !pack) return; const me = ++turn; hush(); const p = await pack; if (!p || me !== turn) return;
    const list = (await Promise.all([].concat(parts).filter(Boolean).map(t => { const at = p.ix[t]; if (!at) return null; return clips[t] = clips[t] || new Promise((ok, no) => { const q = ac.decodeAudioData(p.b.slice(at[0], at[0] + at[1]), ok, no); q && q.catch && q.catch(no); }).catch(() => null); }))).filter(Boolean);
    if (me !== turn) return; let t = ac.currentTime + .05; for (const b of list) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = .95; s.connect(g).connect(ac.destination); s.start(t); t += b.duration + .06; playing.push(s); } last = list.length;
  }
  function hush() { for (const s of playing) try { s.stop(); } catch (e) { } playing = []; }
  let last = 0;
  return { line, speak, use, hush, LINES, get last() { return last; } };
})();
