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
  /* Trainer Acu talks like a Malaysian uncle at the range: Manglish, blunt, and swearing at the swing */
  const ACU = {
    metre: ['One bloody metre! A blind chicken would\'ve sunk that shit!'],
    three: ['Three putts? Take off your shoes and go home, bodoh!'],
    water2: ['Another ball drowned. You\'re a bloody serial killer!'],
    bin: ['Give me the controller. Actually no, throw yourself in the bin!'],
    top: ['Wah, cantik! Now that is a bloody swing!', 'Power lah! Who the hell are you today?', 'Fuyoh! Do that every damn time, can or not?', 'Syok! Again, before you forget.', 'Holy shit, that one is good lah. Don\'t be action already.', 'Holy shit, you actually hit it! Who are you and where\'s the idiot from just now?', 'Fuck me, that was beautiful! Do it again or it doesn\'t count!', 'Finally! I almost quit this shit job because of you!'],
    good: ['Okay lah. Not bad. Not Acu, but not bad.', 'Can lah. My hope for you was damn low.', 'Boleh lah. Don\'t you dare smile first.', 'Not bad ah. I have seen worse. From you, just now.'],
    'Coming over the top': ['Aduh! Over the top again! What the hell, bro!', 'You want to chop tree or play golf? Hips first lah!', 'Shoulder, shoulder, shoulder! Cut that shit out lah!'],
    'Dropping too far inside': ['Too inside lah! What the hell are you hiding from?', 'Alamak, stuck again! Turn your damn chest!'],
    'Arc got too wide': ['Too wide lah! You want to stop a bus, is it?', 'Don\'t reach lah! The bloody ball is right there!'],
    'Arc got too narrow': ['Apa ni, chicken wing? Straighten the damn arm!', 'So small the swing! Give it some bloody width lah!'],
    'Club above the arc': ['Too steep lah! You want to dig a well, is it?', 'Aiyo! That is a golf club, not a bloody axe!'],
    'Club under the arc': ['Too flat lah! This one golf, not badminton!', 'Lift your hands lah! Shit, so low!'],
    'Smoother takeaway': ['Slow down lah! Where is the damn fire?', 'Aiyo, why the hell so fast? Nobody is chasing you!', 'Relax lah, bro! You pull it like a bloody lawn mower!'],
    'Commit to the downswing': ['Why you stop halfway? Hit the damn thing lah!', 'Half swing, half brain! Commit lah!', 'Don\'t manja lah! Swing the bloody club!', 'My roti canai flips harder than that, you soft bugger!', 'You swinging or waving goodbye? Hit the damn thing!'],
    'Save the speed for the ball': ['All the power, wrong place! Aduh, wasted lah!', 'You finish your power at the top! Hit the ball lah, not the damn air!'],
    'Hit it fat': ['Alamak! You hit half of Malaysia before the damn ball!', 'That one the ground lah, genius! The ball is in front!', 'You hit Malaysia, you bodoh! The ball is on TOP of the grass!', 'The grass did nothing to you, you violent idiot!', 'Shit contact, shit sound, shit result. Very consistent!'],
    'Hit it thin': ['Thin like roti canai! Stay down lah, damn it!', 'Aiyo, so thin! Stay the hell down!', 'That\'s not a golf shot, that\'s a fucking cockroach running!', 'That shot was so low, the ants had to duck, damn it!', 'Shit contact, shit sound, shit result. Very consistent!'],
    'Topped it': ['Aduh! You hit the hair only! Open your bloody eyes!', 'What the fuck was that? It rolled only!', 'That\'s not a golf shot, that\'s a fucking cockroach running!', 'You topped it! Is your brain also on Bluetooth, dumbass?', 'That shot was so low, the ants had to duck, damn it!'],
    'Chunked it': ['Habis lah! You dug up half the damn course!', 'You want to plant durian, is it? Bloody hell!', 'You hit Malaysia, you bodoh! The ball is on TOP of the grass!', 'Nice hole. Now bury that shit swing inside it!', 'The grass did nothing to you, you violent idiot!', 'Shit contact, shit sound, shit result. Very consistent!'],
    'Hit the ground first': ['Ground first, ball second? Terbalik lah!', 'Heavy like shit! Keep turning lah!', 'You hit Malaysia, you bodoh! The ball is on TOP of the grass!', 'The grass did nothing to you, you violent idiot!'],
    'Came up out of it': ['Why the hell you jump? You kangaroo, is it?', 'Don\'t stand up lah! Stay the hell down!'],
    'Face left open': ['Face wide open! Close the damn door lah!', 'Slice again! You damn love the jungle, ah?', 'Open face lagi? Are you shitting me?', 'What the fuck was that? The ball just migrated to Singapore!', 'Slice again, dumbass! You swing like you\'re chasing mosquitoes!', 'That ball took the bloody scenic route through Pahang!', 'Straight, dumbass! You know what straight means or not?', 'Even Waze can\'t find that fucking ball!'],
    'Face turned shut': ['Hook! Relax your damn wrist lah!', 'Aduh, shut face! You choke the club until dead lah!', 'Quiet hands lah! What the hell was that flip?', 'Holy shit, that one hit somebody\'s nasi lemak stall! Run!', 'Hook like that, even your own ball wants to get the hell away from you!', 'That ball took the bloody scenic route through Pahang!', 'Straight, dumbass! You know what straight means or not?', 'Even Waze can\'t find that fucking ball!'],
    'Nearly there': ['Close. But close is still shit lah.', 'Nearly. Nobody belanja you for nearly.'],
    'Off the toe': ['Off the toe! The middle so big, you cannot find, ah?', 'Toe again! Find the bloody sweet spot lah!'],
    'Off the heel': ['Off the heel! Stand back a bit lah, damn it!', 'Aiyo, heel! Give it some damn space!'],
    water: ['Splash! You want to feed the ikan, is it?', 'Masuk air! Of course lah. Bloody hell!', 'Shit! Golf ball cannot swim lah!', 'Splash! Go swim and get it, you useless bugger!', 'The fish are laughing at your sorry ass!'],
    out: ['Out already! That is somebody\'s damn house lah!', 'Where the fuck is that going? Kajang?', 'Gone lah! Hit another one. Aim this time, damn it!'],
    tree: ['That tree stand there fifty years, you still can hit!', 'So many space, you choose the bloody tree!', 'Aduh, tree! What the hell did it do to you?', 'The tree has been there fifty years, and you still didn\'t bloody see it!', 'Monkeys got your ball now, and they swing better than you!'],
    sand: ['Bunker! You think this one Port Dickson, ah?', 'Sand again? Next time bring a damn towel lah.', 'Sand again? Build a damn house there and pay rent!', 'So much sand up your ass, you can open a beach resort!'],
    deep: ['Deep shit, bro. Really. Get it out lah.', 'Good luck finding that one. Bring a parang.'],
    stiff: ['Wah, so close! Now don\'t screw it up lah.', 'Damn, cantik! Finish it lah.'],
    lip: ['Aiyo! Lip out! Too bloody hard lah!', 'Alamak, so close! Still useless.'],
    short: ['Short! Eat rice already or not? Hit it lah!', 'It cannot walk there by itself, damn it!', 'Short again? What the hell are you scared of?'],
    long: ['This one a putt lah, not a damn drive!', 'Slow down, boss! Where the hell is that going?', 'Too hard! Slowly lah, damn it!'],
    miss: ['Aduh! How the hell can you miss that?', 'You read that like shit, bro.', 'Tap it in. Then go and think what you did.', 'The hole is right there! Right fucking there!', 'You read the green like you read terms and conditions. You fucking didn\'t!'],
    tee: ['Don\'t make me malu out there.', 'One job only. Don\'t screw it up lah.', 'Come, show me something. Not that shit just now.', 'Grip it, shut up, and swing lah.', 'Breathe first. Then hit the damn thing.'],
    under: ['Under par! Who the hell teach you? Me lah!', 'Damn power! Do it again, boss!', 'Bagus! Don\'t slow down now!'],
    par: ['Par. Okay lah. No bloody party.', 'Par. I stop crying already.'],
    over: ['Bogey lagi? Bullshit golf lah this one.', 'You give it away for free, damn it! You think this one charity?', 'Over par. Aduh, my heart. Shit.'],
    bad: ['What the fuck was that hole, bro?', 'Habis. Burn the scorecard. Next damn tee.', 'After that shit, I need a teh tarik.', 'I\'ve seen potholes with a better score than you!'],
    end: ['Go home and practise lah. Seriously. What the hell.', 'Tomorrow, same time. Bring a proper swing lah, damn it.'],
    hello: ['I am Trainer Acu. Don\'t waste my damn time, ya.'], again: ['Again. Harder lah, damn it!'], ready: ['Okay. Now I know your power.'], ace: ['Hole in one! Holy shit! Tonight you belanja everybody, ya!']
  };
  /* short calls that help you hold the phone or controller right before each swing */
  const AIM = {
    coach: { down: 'Point it down at the ball.', steep: 'Too steep. Point it out at the ball.', screen_left: 'Turn the screen to your left, at the target.', screen_right: 'Turn the screen to your right, at the target.', buttons_left: 'Turn the buttons to your left, at the target.', buttons_right: 'Turn the buttons to your right, at the target.', left: 'Twist it a little left.', right: 'Twist it a little right.', still: 'Good. Keep still.' },
    acu: { down: 'Point it down lah, at the ball!', steep: 'Too steep lah! Point it out at the ball.', screen_left: 'Screen to your left lah, at the target.', screen_right: 'Screen to your right lah, at the target.', buttons_left: 'Buttons to your left lah, at the target.', buttons_right: 'Buttons to your right lah, at the target.', left: 'Twist left a bit.', right: 'Twist right a bit.', still: 'Okay, good. Don\'t move ah.' }
  }; for (const [w, L] of [['coach', LINES], ['acu', ACU]]) for (const k in AIM[w]) L['aim_' + k] = [AIM[w][k]];
  /* ultimate move names: Trainer Acu shouts them on every level, so they carry no swearing and sit in both packs */
  const MOVES = { drive: 'Curve of Fury!', par: 'Par Punisher!', birdie: 'Birdie Barrage!', eagle: 'Eagle Annihilation!', albatross: 'Albatross Armageddon!', ace: 'One Shot Apocalypse!' };
  for (const L of [LINES, ACU]) for (const k in MOVES) L['ult_' + k] = [MOVES[k]];
  const VOICES = { coach: { name: 'Coach', lines: LINES }, acu: { name: 'Trainer Acu', lines: ACU } }; let who = 'coach';
  const used = {};
  function line(k, special) { const L = VOICES[who].lines, l = special && L[special] ? [].concat(L[special], L[k] || []) : L[k]; if (!l) return ''; const u = who + k; if (special && L[special] && Math.random() < .5) return L[special][0]; let i = Math.floor(Math.random() * l.length); if (l.length > 1 && i === used[u]) i = (i + 1) % l.length; used[u] = i; return l[i]; }
  /* recorded lines, one file for each voice: every phrase and number it can say. If it can't load, the words still show on screen. */
  let ac = null, turn = 0, playing = []; const packs = {}, clips = { coach: {}, acu: {} };
  function use(ctx) { ac = ctx; const w = who; if (!packs[w]) packs[w] = load(w).catch(e => { console.warn('coach voice', e); setTimeout(() => { packs[w] = null; }, 5000); return null; }); }
  function be(w) { if (w === who) return; who = w; turn++; hush(); if (ac) use(ac); }
  async function load(w) {
    if (window.AYUN_VOICE) { const V = AYUN_VOICE[w], t = atob(V.bin), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return { ix: V.ix, b: b.buffer }; }
    const [ix, b] = await Promise.all([`voice/${w}.json`, `voice/${w}.bin`].map(u => fetch(u + (document.querySelector('meta[name=version]') ? '?v=' + document.querySelector('meta[name=version]').content : ''))).map(p => p.then(r => { if (!r.ok) throw new Error(r.status); return r; }))); return { ix: await ix.json(), b: await b.arrayBuffer() };
  }
  /* parts: a line, or several said one after another with a breath between */
  async function speak(parts) {
    if (!ac || !packs[who]) return; const me = ++turn, mine = clips[who]; hush(); const p = await packs[who]; if (!p || me !== turn) return;
    const list = (await Promise.all([].concat(parts).filter(Boolean).map(t => { const at = p.ix[t]; if (!at) return null; return mine[t] = mine[t] || new Promise((ok, no) => { const q = ac.decodeAudioData(p.b.slice(at[0], at[0] + at[1]), ok, no); q && q.catch && q.catch(no); }).catch(() => null); }))).filter(Boolean);
    { const k = Object.keys(mine); for (let i = 0; i < k.length - 12; i++) delete mine[k[i]]; }      // unpacked sound is big, so only the latest lines stay in memory
    if (me !== turn) return; let t = ac.currentTime + .05; for (const b of list) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = .95; s.connect(g).connect(ac.destination); s.start(t); t += b.duration + .06; playing.push(s); } last = list.length; if (list.length) { Ambience.duck(true); setTimeout(() => { if (me === turn) Ambience.duck(false); }, (t - ac.currentTime) * 1000); }
  }
  function shout(k) { const t = MOVES[k]; if (t) speak(t); }
  function hush() { for (const s of playing) try { s.stop(); } catch (e) { } playing = []; Ambience.duck(false); }
  let last = 0;
  return { line, speak, shout, use, hush, be, VOICES, get name() { return VOICES[who].name; }, get last() { return last; } };
})();
