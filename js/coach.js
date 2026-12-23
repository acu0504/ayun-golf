/* The coaches: two original characters. The coach is calm and intense, with few words and high standards. Trainer Acu is the top level's trainer: loud, blunt and
   foul-mouthed about the swing. Every line is written for this game, and both voices are recorded from a voice model, not from a real person. */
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
    end: ['Good work. Same time tomorrow.', 'Now go and practise the shot you hated most.'],
    hello: ['I\'m your coach. Give me one good swing.'], again: ['Got it. One more.'], ready: ['Your full swing is set.'], ace: ['Hole in one. Enjoy that. Briefly.']
  };
  /* Trainer Acu, the level above Expert: swears at every mistake. Always about the swing, never about the person. */
  const ACU = {
    top: ['Holy shit. That was actually good.', 'Damn. Who the hell was that?', 'Finally! Do that every bloody time.', 'That was filthy. Again, before you forget.', 'Cantik! Don\'t get cocky.'],
    good: ['Not bad. Not Acu, but not bad.', 'Fine. My expectations were on the damn floor.', 'Decent. Don\'t you dare smile yet.', 'I\'ve seen worse. From you. Today.'],
    'Coming over the top': ['Over the top again? What the hell, man!', 'Are you chopping a damn tree? Hips first!', 'Shoulders, shoulders, shoulders. Cut that shit out!'],
    'Dropping too far inside': ['Stuck inside! What the hell are you hiding from?', 'Too far inside. Turn your damn chest!'],
    'Arc got too wide': ['Too bloody wide! Are you waving down a bus?', 'Stop reaching! The damn ball is right there!'],
    'Arc got too narrow': ['Chicken wings! Straighten that damn arm!', 'Too narrow. Give it some bloody width!'],
    'Club above the arc': ['Too steep! You\'re not digging a bloody well!', 'What the hell was that, an axe?'],
    'Club under the arc': ['Too flat! This isn\'t baseball, damn it!', 'Lift your hands! Shit, that was low.'],
    'Smoother takeaway': ['Slow down! Where\'s the damn fire?', 'You yanked that back like a lawnmower. What the hell!', 'Why the hell are you in such a hurry?'],
    'Commit to the downswing': ['You quit on it! Hit the damn thing!', 'Half-assed swing, half-assed shot. Commit!', 'Don\'t baby it! Swing the bloody club!'],
    'Save the speed for the ball': ['All that speed, in the wrong bloody place!', 'You spent it at the top. Hit the ball, not the damn air!'],
    'Hit it fat': ['Fat! You hit half of Malaysia before the damn ball!', 'That\'s the ground, genius. The ball is in front of it!'],
    'Hit it thin': ['Thin as shit. Stay down on it!', 'You bladed it! Stay the hell down!'],
    'Topped it': ['You topped it! Are your bloody eyes open?', 'What the fuck was that? It rolled!'],
    'Chunked it': ['You dug up half the damn course!', 'Chunked! Somebody call the bloody greenkeeper.'],
    'Hit the ground first': ['Ground first, ball second. That\'s ass-backwards!', 'Heavy as shit. Keep turning!'],
    'Came up out of it': ['Why the hell are you jumping?', 'You stood up! Stay the hell down!'],
    'Face left open': ['Face wide open! Shut the damn door!', 'Slice! You really love those bloody trees.', 'Open face again? Are you shitting me?'],
    'Face turned shut': ['Hook! Calm your damn wrists!', 'Shut face! You strangled that shit.', 'Quiet hands! What the hell was that flip?'],
    'Nearly there': ['Close. Close is still shit.', 'Nearly. Nobody claps for bloody nearly.'],
    'Off the toe': ['Off the toe! The middle is bigger, damn it!', 'The toe? Find the bloody sweet spot!'],
    'Off the heel': ['Off the heel! Back the hell up!', 'Heel! Give it some damn room!'],
    water: ['Splash! Stop feeding the damn fish!', 'In the bloody water. Of course.', 'Shit! Golf balls can\'t swim!'],
    out: ['Out of bounds! That\'s somebody\'s damn house!', 'Where the fuck is that going?', 'Gone! Hit another one, and aim this time, damn it!'],
    tree: ['That tree has been there for fifty bloody years!', 'You found the only damn tree that mattered.', 'Tree! What the hell did it do to you?'],
    sand: ['Bunker! Enjoy the bloody beach.', 'Sand again? Bring a damn towel.'],
    deep: ['Deep shit. Literally. Get it out.', 'Good luck finding that one, damn it.'],
    stiff: ['Damn! Now don\'t screw it up.', 'Okay, that\'s filthy. Make the putt.'],
    lip: ['Lipped out! Too bloody hard!', 'Shit! So close, and so useless.'],
    short: ['Short! Hit the damn putt!', 'It\'s not going to walk there, damn it!', 'Short again? What the hell are you scared of?'],
    long: ['It\'s a putt, not a damn drive!', 'Slow down, killer. Where the hell is that going?', 'Too hard! Touch, damn it, touch!'],
    miss: ['How the hell did you miss that?', 'You read that like shit.', 'Tap it in, and think about what you did.'],
    tee: ['Don\'t embarrass me out there.', 'One job. Don\'t screw it up.', 'Show me something. Not that shit from before.', 'Grip it, shut up, and swing.', 'Breathe. Then hit the damn thing.'],
    under: ['Under par! Who the hell taught you? Me!', 'Damn right. Do it again.', 'Hell yes! Keep your foot down!'],
    par: ['Par. Fine. No bloody parade.', 'Par. I\'ve almost stopped crying.'],
    over: ['Bogey golf is bullshit golf.', 'You gave that away for free, damn it!', 'Over par. Shit, that hurt to watch.'],
    bad: ['What the fuck was that hole?', 'Burn that scorecard. Next damn tee.', 'I need a teh tarik after that shit.'],
    end: ['Go and practise. Seriously. What the hell.', 'Same time tomorrow, and bring a damn swing.'],
    hello: ['I\'m Trainer Acu. Don\'t waste my damn time.'], again: ['Again. Harder, damn it!'], ready: ['Good. Now I know what you\'ve got.'], ace: ['Hole in one! Holy shit! Drinks are on you!']
  };
  const VOICES = { coach: { name: 'Coach', lines: LINES }, acu: { name: 'Trainer Acu', lines: ACU } }; let who = 'coach';
  const used = {};
  function line(k) { const l = VOICES[who].lines[k]; if (!l) return ''; const u = who + k; let i = Math.floor(Math.random() * l.length); if (l.length > 1 && i === used[u]) i = (i + 1) % l.length; used[u] = i; return l[i]; }
  /* recorded lines, one file for each voice: every phrase and number it can say. If it can't load, the words still show on screen. */
  let ac = null, turn = 0, playing = []; const packs = {}, clips = { coach: {}, acu: {} };
  function use(ctx) { ac = ctx; const w = who; if (!packs[w]) packs[w] = load(w).catch(e => { console.warn('coach voice', e); setTimeout(() => { packs[w] = null; }, 5000); return null; }); }
  function be(w) { if (w === who) return; who = w; hush(); if (ac) use(ac); }
  async function load(w) {
    if (window.AYUN_VOICE) { const V = AYUN_VOICE[w], t = atob(V.bin), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return { ix: V.ix, b: b.buffer }; }
    const [ix, b] = await Promise.all([`voice/${w}.json`, `voice/${w}.bin`].map(u => fetch(u + (document.querySelector('meta[name=version]') ? '?v=' + document.querySelector('meta[name=version]').content : ''))).map(p => p.then(r => { if (!r.ok) throw new Error(r.status); return r; }))); return { ix: await ix.json(), b: await b.arrayBuffer() };
  }
  /* parts: a line, or several said one after another with a breath between */
  async function speak(parts) {
    if (!ac || !packs[who]) return; const me = ++turn, mine = clips[who]; hush(); const p = await packs[who]; if (!p || me !== turn) return;
    const list = (await Promise.all([].concat(parts).filter(Boolean).map(t => { const at = p.ix[t]; if (!at) return null; return mine[t] = mine[t] || new Promise((ok, no) => { const q = ac.decodeAudioData(p.b.slice(at[0], at[0] + at[1]), ok, no); q && q.catch && q.catch(no); }).catch(() => null); }))).filter(Boolean);
    if (me !== turn) return; let t = ac.currentTime + .05; for (const b of list) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = .95; s.connect(g).connect(ac.destination); s.start(t); t += b.duration + .06; playing.push(s); } last = list.length;
  }
  function hush() { for (const s of playing) try { s.stop(); } catch (e) { } playing = []; }
  let last = 0;
  return { line, speak, use, hush, be, VOICES, get name() { return VOICES[who].name; }, get last() { return last; } };
})();
