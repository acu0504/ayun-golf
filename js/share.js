/* A picture of a finished round, to share or keep. It is drawn here, on the player's device, and goes nowhere unless the player sends it.
   Share.open({ id, title, place, nine, level, pic, players: [{ name, color, scores: [{ par, n }] }] }) shows it with its buttons, on top of whatever is open. */
window.Share = (() => {
  const W = 1080, H = 1350, INK = '#10231d', DEEP = '#0d3b2e', PAPER = '#fffdf6', RED = '#d8202c', GOLD = '#f6dc8c', MUTE = '#4d625a', LINE = '#d5dccf';
  const LINK = '';      // a web address to print on the picture. Empty = none
  const sum = (l, k) => l.reduce((a, s) => a + s[k], 0), plus = v => v === 0 ? 'E' : v > 0 ? `+${v}` : `\u2212${-v}`, words = v => v === 0 ? 'Level par' : v > 0 ? `${v} over par` : `${-v} under par`;
  const many = (n, one, more) => n === 1 ? `1 ${one}` : `${n} ${more || one + 's'}`;
  const font = (px, w = 600, narrow) => `${w} ${narrow ? 'semi-condensed ' : ''}${px}px Archivo, system-ui, "Segoe UI", sans-serif`;
  const picture = src => new Promise(ok => { if (!src) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

  /* the best thing about the round, in a few words. '' when there is nothing to boast about */
  function best(scores) {
    const ace = scores.findIndex(s => s.n === 1); if (ace >= 0) return `Hole in one on hole ${ace + 1}!`;
    const c = f => scores.filter(f).length, e = c(s => s.n - s.par <= -2), b = c(s => s.n - s.par === -1), p = c(s => s.n === s.par), l = [];
    if (e) l.push(many(e, 'eagle')); if (b) l.push(many(b, 'birdie')); if (p && l.length < 2) l.push(many(p, 'par')); return l.join(', ');
  }

  async function draw(q) {
    await Promise.all([font(40, 600), font(40, 850), font(40, 850, true), font(40, 400, true)].map(f => document.fonts.load(f).catch(() => 0)));
    const img = await picture(q.pic), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    const text = (t, x, y, f, color, align = 'left', max) => { g.font = f; g.fillStyle = color; g.textAlign = align; if (max) { let px = +/([\d.]+)px/.exec(f)[1]; while (px > 20 && g.measureText(t).width > max) g.font = f.replace(/[\d.]+px/, `${px -= 2}px`); while (t.length > 2 && g.measureText(t).width > max) t = t.replace(/.…?$/u, '…'); } g.fillText(t, x, y); return g.measureText(t).width; };
    const box = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    const ps = q.players.map(p => ({ ...p, s: sum(p.scores, 'n'), p: sum(p.scores, 'par') })).sort((a, b) => a.s - b.s), one = ps.length === 1, top = ps[0], holes = top.scores.length, v = top.s - top.p;
    const M = 48, rows = one ? Math.ceil(holes / 9) : ps.length, cardH = one ? 190 + rows * 158 + 50 : 190 + rows * 86 + 62, cardY = H - M - cardH, photoH = Math.max(780, cardY + 90);

    /* the course */
    g.fillStyle = DEEP; g.fillRect(0, 0, W, H);
    if (img) { const k = Math.max(W / img.width, photoH / img.height), w = img.width * k, h = img.height * k; g.imageSmoothingQuality = 'high'; g.drawImage(img, (W - w) / 2, (photoH - h) / 2, w, h); }
    const shade = (y0, y1, stops) => { const s = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([a, c]) => s.addColorStop(a, c)); g.fillStyle = s; g.fillRect(0, y0, W, y1 - y0); };
    shade(0, 260, [[0, '#06201ab8'], [1, '#06201a00']]); shade(cardY - 520, photoH, [[0, '#06201a00'], [.38, '#06201a96'], [.65, '#06201ac0'], [1, DEEP]]);

    /* name of the game */
    const w1 = text('TrueArc', M, 106, font(66, 850, true), PAPER); text('Beta', M + w1 + 14, 106, font(66, 400, true), GOLD);
    text(q.date || new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }), W - M, 102, font(28, 600), PAPER, 'right');

    /* the score */
    const by = cardY - 52, big = plus(v), bw = text(big, M - 8, by, font(300, 880, true), PAPER), tx = M + bw + 26;
    const line = one ? best(top.scores) : '', room = W - M - tx; let y = by - (line ? 114 : 62);
    if (one && top.name) text(top.name, M, by - 252, font(58, 800), GOLD, 'left', W - 2 * M);
    if (!one) { const tie = ps[1].s === top.s; text(tie ? 'All square' : `${top.name} wins!`, M, by - 252, font(58, 800), GOLD, 'left', W - 2 * M); }
    text(words(v), tx, y, font(52, 800), PAPER, 'left', room); text(`${top.s} strokes, ${holes} holes`, tx, y + 52, font(36, 600), PAPER, 'left', room); if (line) text(line, tx, y + 104, font(36, 750), GOLD, 'left', room);

    /* the card */
    g.fillStyle = PAPER; box(M, cardY, W - 2 * M, cardH, 28); g.fill(); const x0 = M + 40, x1 = W - M - 40;
    text(q.title, x0, cardY + 72, font(46, 820), INK, 'left', x1 - x0); text([q.nine, q.place].filter(Boolean).join(' · '), x0, cardY + 116, font(28, 500), MUTE, 'left', x1 - x0);
    const rule = y => { g.fillStyle = LINE; g.fillRect(x0, y, x1 - x0, 2); }; let cy = cardY + 146;
    if (one) for (let r = 0; r < rows; r++) {
      const part = top.scores.slice(r * 9, r * 9 + 9), lab = 74, tot = 104, cw = (x1 - x0 - lab - tot) / 9; rule(cy);
      text('Hole', x0, cy + 38, font(22, 600), MUTE); text('Par', x0, cy + 70, font(22, 600), MUTE); text(rows > 1 ? r ? 'In' : 'Out' : 'Total', x1, cy + 38, font(22, 600), MUTE, 'right'); text(sum(part, 'par'), x1, cy + 70, font(22, 600), MUTE, 'right'); text(sum(part, 'n'), x1, cy + 131, font(44, 850), INK, 'right');
      part.forEach((s, i) => {
        const x = x0 + lab + cw * (i + .5), d = s.n - s.par, my = cy + 116; text(r * 9 + i + 1, x, cy + 38, font(22, 750), INK, 'center'); text(s.par, x, cy + 70, font(22, 600), MUTE, 'center');
        /* as on any scorecard: a circle is under par, a square over */
        g.lineWidth = 3; if (d < 0) { g.fillStyle = RED; g.beginPath(); g.arc(x, my, 26, 0, 7); g.fill(); if (d < -1) { g.strokeStyle = RED; g.beginPath(); g.arc(x, my, 32, 0, 7); g.stroke(); } } else if (d > 0) { g.strokeStyle = '#9fb0a6'; box(x - 24, my - 24, 48, 48, 6); g.stroke(); if (d > 1) { box(x - 30, my - 30, 60, 60, 9); g.stroke(); } }
        text(s.n, x, my + 11, font(s.n > 9 ? 28 : 32, 780), d < 0 ? '#fff' : INK, 'center');
      }); cy += 158;
    } else ps.forEach(p => {
      rule(cy); g.fillStyle = p.color || DEEP; g.beginPath(); g.arc(x0 + 15, cy + 43, 13, 0, 7); g.fill(); text(p.name, x0 + 46, cy + 56, font(38, p.s === top.s ? 820 : 650), INK, 'left', 480);
      text(plus(p.s - p.p), x1 - 130, cy + 56, font(36, 650), p.s < p.p ? RED : MUTE, 'right'); text(p.s, x1, cy + 57, font(44, 850), INK, 'right'); cy += 86;
    });
    rule(cy); text(q.level ? `Level: ${q.level}` : '', x0, cardY + cardH - 24, font(24, 600), MUTE); text(LINK || 'No club. No caddie. No excuses.', x1, cardY + cardH - 24, font(24, 600), MUTE, 'right');
    return cv;
  }
  const file = async q => { const cv = await draw(q), b = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', .93)); if (!b) throw new Error('no picture'); return new File([b], `truearc-${q.id || 'round'}.jpg`, { type: 'image/jpeg' }); };

  const CSS = '#shr{width:min(430px,calc(100vw - 24px));padding:16px;text-align:center}#shr .shp{display:block;margin:0 auto 12px;width:auto;height:auto;max-width:100%;max-height:calc(100dvh - 208px);aspect-ratio:4/5;border-radius:14px;background:#0d3b2e;-webkit-touch-callout:default;-webkit-user-select:auto;user-select:auto}#shr p{font-size:14px;color:var(--mute);margin:0 0 10px}#shr p:empty{display:none}#shr .shb{display:flex;gap:8px;margin-bottom:8px}#shr .shb .btn{flex:1;padding:0 12px}#shr .shb:empty{display:none}@media(max-height:520px){#shr[open]{width:min(660px,calc(100vw - 24px));display:grid;grid-template-columns:auto 1fr;gap:0 16px;align-content:center}#shr .shp{grid-row:1/9;max-height:calc(100dvh - 60px);margin:0}#shr .shb{flex-direction:column;align-self:end}#shr .shb .btn{flex:none}}';
  let dlg = null, url = '', turn = 0;
  async function open(q) {
    if (!dlg) { const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); dlg = document.createElement('dialog'); dlg.id = 'shr'; dlg.setAttribute('aria-label', 'Picture of your score'); document.body.append(dlg); dlg.addEventListener('close', () => { turn++; if (url) URL.revokeObjectURL(url); url = ''; dlg.textContent = ''; }); }
    const my = ++turn; dlg.innerHTML = '<img class="shp" alt="" width="1080" height="1350"><p role="status">Drawing your picture...</p><div class="shb"></div><button class="btn wide" type="button">Close</button>'; const [img, note, row, shut] = dlg.children; shut.onclick = () => dlg.close(); if (!dlg.open) dlg.showModal();
    /* the file is ready before the button shows: phones only open their share menu straight from a press */
    let f; try { f = await file(q); } catch (e) { console.warn('share', e.message); if (my === turn) note.textContent = 'The picture could not be made. Please try again.'; return; }
    if (my !== turn) return; url = URL.createObjectURL(f); const p = q.players.length === 1 ? q.players[0] : null; img.src = url; img.alt = p ? `${p.name ? p.name + ': ' : ''}${sum(p.scores, 'n')} strokes, ${words(sum(p.scores, 'n') - sum(p.scores, 'par'))}, at ${q.title}` : `Scores of ${q.players.length} players at ${q.title}`; note.textContent = '';
    const add = (t, hot, go) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (hot ? ' hot' : ''); b.textContent = t; b.onclick = go; row.append(b); return b; };
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1; let can = false; try { can = !!navigator.canShare && navigator.canShare({ files: [f] }); } catch (e) { }
    const hold = 'Press and hold the picture, or right-click it, to save it.';
    if (can) add(ios ? 'Share or save' : 'Share', true, async () => { try { await navigator.share({ files: [f] }); } catch (e) { if (e.name !== 'AbortError' && my === turn) note.textContent = `Sharing didn't open. ${hold}`; } });
    if (!can || !ios) add(can ? 'Save' : 'Save picture', !can, () => { const a = document.createElement('a'); a.href = url; a.download = f.name; document.body.append(a); a.click(); a.remove(); note.textContent = window.claude ? hold : 'Saved to your downloads.'; });
    row.firstChild.focus();
  }
  return { open, draw, file, best };
})();
