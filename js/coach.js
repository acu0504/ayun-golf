/* The coaches: two original characters. The coach is calm and intense, with few words and high standards. Pro Golfer is the top level's trainer: loud, blunt and
   foul-mouthed about the swing. Every line is written for this game, and both voices are recorded from a voice model, not from a real person. */
const Coach = (() => {
  /* how the coach talks: whole, everyday sentences, the way a person beside you on the range would say them */
  const LINES = {
    top: ['Oh, that\'s the one. Remember exactly how that felt.', 'That was pure. Come on, do it again.', 'I\'ve got nothing to add. Same swing, please.', 'See? That\'s what all the work is for.', 'Cantik! Now that one belongs to you.', 'You didn\'t guess that time, you just swung.', 'Ooh, listen to that strike. Lovely.'],
    good: ['Yeah, that\'s good. We\'re not finished, though.', 'Solid. Let\'s just tighten it up a little.', 'I\'ll take that one. You should still want more.', 'That\'s close, really close. One more.', 'Better. You\'re getting there, so stay hungry.', 'There you go. Nice and simple.'],
    'Coming over the top': ['You came over the top there. Let the hips go first, then the arms.', 'Ah, you rushed it from the shoulders. Start it from the ground.', 'The arms went a bit early. Just let them drop.'],
    'Dropping too far inside': ['That dropped too far inside. Keep the chest turning.', 'You got a little stuck behind it. Just keep turning.'],
    'Arc got too wide': ['That got a bit wide. Stay over the ball for me.', 'You reached for that one. Turn, don\'t reach.'],
    'Arc got too narrow': ['You pulled your arms in. Keep that lead arm long.', 'A bit narrow, that one. Give it some width.'],
    'Club above the arc': ['Too steep, that one. Think round, not up.', 'The club got a bit high. Bring it back onto the arc.'],
    'Club under the arc': ['A bit flat there. Lift the hands a touch.', 'The club dropped under. Try and hold your arc.'],
    'Smoother takeaway': ['That was too quick going back. Give me a slow count of three.', 'Easy, easy. Slow is smooth. Take it back again.', 'You were in a hurry there. The ball isn\'t going anywhere.'],
    'Commit to the downswing': ['You quit on that one, didn\'t you? Commit to it.', 'That was half a decision. Go right through the ball.', 'Don\'t steer it. Just hit it.'],
    'Save the speed for the ball': ['You spent it all at the top. Save some for the ball.', 'That was fast too early. We want the speed at the bottom.'],
    'Hit it fat': ['You got the ground first. Let\'s find the ball first next time.', 'Bit heavy, that one. Stay tall through it.'], 'Hit it thin': ['Caught it thin. Stay down on it a little longer.', 'You came up on that one. Stay in it.'], 'Topped it': ['Ah, you topped it. Keep the head still, and breathe.', 'Yeah, that one hurts. That\'s fine. Let\'s fix it.'],
    'Chunked it': ['Chunked it. Ball first, and then the ground.', 'Well, you dug a hole there. Keep turning through it.'], 'Hit the ground first': ['A little heavy. Carry your speed all the way through.', 'You\'re bottoming out behind the ball. Move that forward a touch.'], 'Came up out of it': ['You stood up on that one. Try and stay in your height.', 'Eyes down, and stay with it a bit longer.'],
    'Face left open': ['The face was open, and that\'s where your slice comes from.', 'You held it open there. Let it turn back to square.'], 'Face turned shut': ['The face was shut that time, and there\'s your hook.', 'Too much hands in that one. Keep the wrists quiet.'], 'Nearly there': ['So close. Just square it up.', 'Almost! Clean up the strike and you\'ve got it.'],
    'Off the toe': ['That was off the toe. Let\'s find the middle.', 'You just missed the middle. Slow down and find it.'], 'Off the heel': ['Bit off the heel. Give yourself some room.', 'That caught the heel. Get your balance first, then swing.'],
    water: ['Ah, that\'s wet. It\'s only one shot, let it go.', 'Well, you paid for that one. On to the next.', 'The water doesn\'t care, you know. Pick a smarter line.'], out: ['That\'s out of bounds. Reload, same routine.', 'It\'s gone. Own it, and then hit a better one.'],
    tree: ['The trees win that one. Take your medicine.', 'Just get it back in play. No heroes, all right?'], sand: ['You\'re in the sand. Commit to it, and splash it out.', 'Bunker. That\'s all right, just keep your speed through the sand.'], deep: ['That\'s deep rough. Let\'s just get it out of there.', 'Not a great lie, so play the smart shot.'],
    stiff: ['Oh, look at that. Now go and finish it.', 'You earned that one. Go on, make it.'], lip: ['Ohh, it lipped out! The stroke was good, though.', 'A bit too much pace. Try and die it in the hole.'], short: ['Well, short never goes in, does it?', 'It never got there. Be a bit braver.'], long: ['Too strong, that one. Feel the pace.', 'It raced right past. Softer hands next time.'],
    tee: ['Pick yourself a small target, and trust it.', 'Just this one shot. Nothing else matters.', 'See it first, and then swing.', 'Quiet mind, full turn. Off you go.', 'Nobody remembers the last hole. Go on.'],
    under: ['Now that\'s how you close out a hole.', 'Good stuff. Stay right there.', 'Love it. Keep your foot down.'], par: ['That\'s a steady par. Now go and get one back.', 'Par\'s fine. But fine isn\'t the plan, is it?'], over: ['You gave one away there. Let\'s go and take it back.', 'Just a dropped shot. Shake it off.', 'Not good enough, and you know it. Next one.'], bad: ['Rough hole. It\'s over now, so on to the next tee.', 'Champions have ugly holes too, you know. Move on.'],
    end: ['Good work today. Same time tomorrow?', 'Now go and practise the shot you hated most.'],
    hello: ['Hey, I\'m your coach. Let\'s see one good swing.'], again: ['Got it. Give me one more.'], ready: ['There we go, that\'s your full swing set.'], ace: ['Hole in one! Ha, go on, enjoy that. Briefly.']
  };
  /* Pro Golfer, the level above Expert: swears at every mistake. Always about the swing, never about the person. */
  /* Pro Golfer talks like a Malaysian uncle at the range: Manglish, blunt, and swearing at the swing */
  const ACU = {
    metre: ['One bloody metre! A blind chicken would\'ve sunk that shit!'],
    three: ['Three putts? Take off your shoes and go home, bodoh!'],
    water2: ['Another ball drowned. You\'re a bloody serial killer!'],
    bin: ['Give me the controller. Actually no, throw yourself in the bin!'],
    top: ['Wah, cantik! Now that is a bloody swing!', 'Power lah! Who the hell are you today?', 'Fuyoh! Do that every damn time, can or not?', 'Syok! Again, before you forget.', 'Holy shit, that one is good lah. Don\'t be action already.', 'Holy shit, you actually hit it! Who are you and where\'s the idiot from just now?', 'Fuck me, that was beautiful! Do it again or it doesn\'t count!', 'Finally! I almost quit this shit job because of you!'],
    good: ['Okay lah. Not bad. Not Pro Golfer, but not bad.', 'Can lah. My hope for you was damn low.', 'Boleh lah. Don\'t you dare smile first.', 'Not bad ah. I have seen worse. From you, just now.'],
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
    hello: ['I am Pro Golfer. Don\'t waste my damn time, ya.'], again: ['Again. Harder lah, damn it!'], ready: ['Okay. Now I know your power.'], ace: ['Hole in one! Holy shit! Tonight you belanja everybody, ya!']
  };
  /* short calls that help you hold the phone or controller right before each swing */
  const AIM = {
    coach: { down: 'Point it down at the ball for me.', steep: 'That\'s a bit steep. Point it out towards the ball.', screen_left: 'Turn the screen to your left, so it faces the target.', screen_right: 'Turn the screen to your right, so it faces the target.', buttons_left: 'Turn the buttons to your left, so they face the target.', buttons_right: 'Turn the buttons to your right, so they face the target.', left: 'Twist it a little to the left.', right: 'Twist it a little to the right.', still: 'Good, that\'s it. Now keep still.' },
    acu: { down: 'Point it down lah, at the ball!', steep: 'Too steep lah! Point it out at the ball.', screen_left: 'Screen to your left lah, at the target.', screen_right: 'Screen to your right lah, at the target.', buttons_left: 'Buttons to your left lah, at the target.', buttons_right: 'Buttons to your right lah, at the target.', left: 'Twist left a bit.', right: 'Twist right a bit.', still: 'Okay, good. Don\'t move ah.' }
  }; for (const [w, L] of [['coach', LINES], ['acu', ACU]]) for (const k in AIM[w]) L['aim_' + k] = [AIM[w][k]];
  /* move names: a cheerful announcer calls them on every level, so they carry no swearing and sit in both packs. Each recording has its own little tune (the coach may talk over its last 0.9 s) */
  const MOVES = { goat: 'Stubborn Send!', wolf: 'Pack Hunter!', rhino: 'Fairway Stampede!', elephant: 'Tusk Thunder!', hawk: 'Sky Hunter!', gorilla: 'Kong Smash!', wyrm: 'Dragon\'s Wrath!', monitor: 'Biawak Dash!', boar: 'Boar Digger!', cheetah: 'Low Rider!', crab: 'Sideways Sam!', cobra: 'Cobra Hook!', frog: 'Moon Hopper!', tiger: 'Apex Predator!', dragon: 'Dragon Drain!', cyclone: 'Category Five!', heist: 'The Great Ball Heist!', stink: 'Stink Bomb!', skybreaker: 'Skybreaker!', ghost: 'Ghostlight!', whisper: 'Wind Whisper!', bunker: 'Bunker Breakout!', showdown: 'Final Putt Showdown!', merdeka: 'Merdeka!', drive: 'Curve of Fury!', par: 'Par Punisher!', birdie: 'Birdie Barrage!', eagle: 'Eagle Annihilation!', albatross: 'Albatross Armageddon!', ace: 'One Shot Apocalypse!', crown: 'The Unnamed!',
    /* the other two looks of each: the names must be those in NAMES in js/ultimate.js */
    drive1: 'Bolt from the Blue!', drive2: 'Deep Freeze!', par1: 'Stone Fist!', par2: 'Crystal Crusher!', birdie1: 'Wings of Light!', birdie2: 'Icicle Ambush!', eagle1: 'Golden Talon!', eagle2: 'Eagle Eruption!', albatross1: 'Tidal Titan!', albatross2: 'Aurora Ascension!', ace1: 'Meteor Mayhem!', ace2: 'Total Eclipse!', bunker1: 'Sand Twister!', bunker2: 'Glass Cannon!', tiger1: 'Snow Phantom!', tiger2: 'Midnight Hunter!', dragon1: 'Ice Cold Finish!', dragon2: 'Lava Drop!', cyclone1: 'Rip Tide!', cyclone2: 'Firestorm!', heist1: 'The Golden Getaway!', heist2: 'The Masked Bandit!', stink1: 'The Big Cheese!', stink2: 'Rotten Luck!', skybreaker1: 'Lantern Rise!', skybreaker2: 'Up and Away!', merdeka1: 'Gold Rush!', merdeka2: 'Grand Finale!', showdown1: 'Moonlight Duel!', showdown2: 'Sunset Standoff!', ghost1: 'Stardust Drift!', ghost2: 'Spirit Glow!', whisper1: 'Autumn Rush!', whisper2: 'Dandelion Drift!' };
  for (const L of [LINES, ACU]) for (const k in MOVES) L['ult_' + k] = [MOVES[k]];
  const VOICES = { coach: { name: 'Coach', lines: LINES }, acu: { name: 'Pro Golfer', lines: ACU } }; let who = 'coach';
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
    const left = cry ? cry.end - ac.currentTime : 0; if (left > .05) { const me = ++turn; hush(); await new Promise(ok => setTimeout(ok, left * 1000)); if (me !== turn) return; }      // let the shout finish first
    if (!ac || !packs[who]) return; const me = ++turn, mine = clips[who]; hush(); const p = await packs[who]; if (!p || me !== turn) return;
    const list = (await Promise.all([].concat(parts).filter(Boolean).map(t => { const at = p.ix[t]; if (!at) return null; return mine[t] = mine[t] || new Promise((ok, no) => { const q = ac.decodeAudioData(p.b.slice(at[0], at[0] + at[1]), ok, no); q && q.catch && q.catch(no); }).catch(() => null); }))).filter(Boolean);
    { const k = Object.keys(mine); for (let i = 0; i < k.length - 12; i++) delete mine[k[i]]; }      // unpacked sound is big, so only the latest lines stay in memory
    if (me !== turn) return; let t = ac.currentTime + .05; for (const b of list) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = .95; s.connect(g).connect(ac.destination); s.start(t); t += b.duration + .2; playing.push(s); } last = list.length; if (list.length) { Ambience.duck(true); setTimeout(() => { if (me === turn) Ambience.duck(false); }, (t - ac.currentTime) * 1000); }
  }
  /* a shout has a channel of its own: it lands just behind the blast (wait, in seconds), nothing talks over it, and only skipping the effect stops it */
  let cry = null;
  async function shout(k, wait = .16) {
    if (cry) { const c = cry; cry = null; try { c.g.gain.setTargetAtTime(0, ac.currentTime, .05); c.s.stop(ac.currentTime + .3); } catch (e) { } if (!playing.length) Ambience.duck(false); } const t = MOVES[k]; if (!t || !ac || !packs[who]) return; const from = ac.currentTime, w = who, p = await packs[w], at = p && p.ix[t]; if (!at) return; turn++; hush();
    const b = await new Promise(ok => { const q = ac.decodeAudioData(p.b.slice(at[0], at[0] + at[1]), ok, () => ok(null)); q && q.catch && q.catch(() => { }); }); if (!b) return; const s = ac.createBufferSource(), g = ac.createGain(), go = Math.max(ac.currentTime + .01, from + wait); s.buffer = b; s.connect(g).connect(ac.destination); s.start(go);
    const me = cry = { s, g, end: go + b.duration - .9 }; Ambience.duck(true); s.onended = () => { if (cry === me) { cry = null; if (!playing.length) Ambience.duck(false); } };
  }
  function hush() { for (const s of playing) try { s.stop(); } catch (e) { } playing = []; Ambience.duck(false); }
  let last = 0;
  /* the champions' names for their move come from data/marks.json: crown, crown1, crown2... */
  const names = o => { Object.assign(MOVES, o); for (const L of [LINES, ACU]) for (const k in o) L['ult_' + k] = [o[k]]; };
  return { names, line, speak, shout, use, hush, be, VOICES, get name() { return VOICES[who].name; }, get last() { return last; } };
})();
