/* The coach: an original character. Calm, intense, few words, high standards. Every line is written for this game, and the voice is one of the device's own. */
const Coach = (() => {
  const LINES = {
    top: ['That is the one. Remember how it felt.', 'Pure. Now do it again.', 'No notes. Same swing.', 'That is what the work is for.', 'Cantik. Own it.', 'You did not guess. You swung.'],
    good: ['Good. Not finished.', 'Solid. Tighten it up.', 'I will take that. You should want more.', 'Close. Close is not the goal.', 'Better. Stay hungry.'],
    'Coming over the top': ['Over the top. Hips first, then arms.', 'You rushed it from the shoulders. Start from the ground.', 'Arms too early. Let them drop.'],
    'Dropping too far inside': ['Too far inside. Keep the chest turning.', 'You got stuck behind it. Keep turning.'],
    'Arc got too wide': ['Too wide. Stay over the ball.', 'You reached for it. Turn, do not reach.'],
    'Arc got too narrow': ['You pulled in. Lead arm long.', 'Too narrow. Give it width.'],
    'Club above the arc': ['Too steep. Swing round, not up.', 'The club got high. Back on the arc.'],
    'Club under the arc': ['Too flat. Lift the hands.', 'The club dropped under. Hold the arc.'],
    'Smoother takeaway': ['Too quick going back. Three counts.', 'Slow is smooth. Take it back again.', 'You were in a hurry. The ball is not.'],
    'Commit to the downswing': ['You quit on it. Commit.', 'Half a decision. Go through the ball.', 'Do not steer it. Hit it.'],
    'Save the speed for the ball': ['You spent it at the top. Save it for the ball.', 'Fast too early. Speed belongs at the bottom.'],
    'Hit it fat': ['Ground first. Ball first next time.', 'Heavy. Stay tall through it.'], 'Hit it thin': ['Thin. Stay down on it.', 'You came up. Stay in it.'], 'Topped it': ['Topped. Head still. Breathe.', 'That one hurts. Good. Fix it.'],
    'Off the toe': ['Off the toe. Find the middle.', 'You missed the middle. Slow down and find it.'], 'Off the heel': ['Off the heel. Give yourself room.', 'Heel. Balance, then swing.'],
    water: ['Wet. That is one. Let it go.', 'You paid for that one. Next shot.', 'Water does not care. Pick a smarter line.'], out: ['Out of bounds. Reload. Same routine.', 'Gone. Own it, then hit a better one.'],
    tree: ['Trees win that one. Take your medicine.', 'Get it back in play. No heroes.'], sand: ['Sand. Commit and splash it out.', 'Bunker. Speed through the sand.'], deep: ['Deep rough. Just get it out.', 'Bad lie. Smart shot.'],
    stiff: ['Now finish it.', 'You earned that look. Make it.'], lip: ['Lipped out. The stroke was there.', 'Too much pace. Die it in.'], short: ['Short never goes in.', 'Never got there. Be brave.'], long: ['Too strong. Feel the pace.', 'Raced past. Softer hands.'],
    tee: ['Pick a small target. Trust it.', 'One shot. Nothing else.', 'See it first. Then swing.', 'Quiet mind. Full turn.', 'Nobody remembers the last hole. Go.'],
    under: ['That is how you close a hole.', 'Good. Stay on it.', 'Keep your foot down.'], par: ['Par. Steady. Now go get one.', 'Par is fine. Fine is not the plan.'], over: ['You gave one away. Take it back.', 'Dropped shot. Shake it off.', 'Not good enough. You know it. Next.'], bad: ['Rough hole. It is over. Next tee.', 'Champions have ugly holes too. Move on.'],
    end: ['Good work. Same time tomorrow.', 'Now go and practise the shot you hated most.']
  };
  const used = {}; let voice = null, looked = 0;
  function line(k) { const l = LINES[k]; if (!l) return ''; let i = Math.floor(Math.random() * l.length); if (l.length > 1 && i === used[k]) i = (i + 1) % l.length; used[k] = i; return l[i]; }
  /* a low, steady English voice if the device has one */
  function pick() {
    const l = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)); if (!l.length) return null; const want = [/evan|nathan/i, /^aaron|^arthur|^daniel|^gordon/i, /guy|davis|andrew|ryan|christopher|roger/i, /male/i, /david|mark|alex|fred|george|james/i];
    for (const w of want) { const v = l.filter(x => w.test(x.name) && !/female/i.test(x.name)).sort((a, b) => /enhanced|premium|natural/i.test(b.name) - /enhanced|premium|natural/i.test(a.name))[0]; if (v) return v; } return l.find(v => v.default) || l[0];
  }
  function speak(t) { if (!window.speechSynthesis || !t) return; try { if (!voice || looked++ < 4) voice = pick() || voice; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); if (voice) { u.voice = voice; u.lang = voice.lang; } u.rate = .92; u.pitch = .78; speechSynthesis.speak(u); } catch (e) { } }
  if (window.speechSynthesis && speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', () => { voice = pick(); });
  return { line, speak, LINES };
})();
