/* The cats' dressing room: the same stage and glass panel as the golfer's (js/wardrobe.js), with the chosen cat in 3D.
   CatRoom.open(o) with o: R, env, back (picture behind), dlg, sheet, id (which cat), fits (its outfits: { dobby: "100000" ... }), gold (0 to 3, the champion's coat), done(id, fits) or quit().
   What a cat can wear is listed in js/catwear.js */
const CatRoom = (() => {
  const NONE = '<svg viewBox="0 0 46 32" aria-hidden="true" class="wn"><circle cx="23" cy="16" r="10"/><path d="M16 23L30 9"/></svg>', ic = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const ICON = { h: ic('<path d="M4.500 15C4.500 8.500 7.500 6 11.500 6S18 9 18 14.500L22 16.500C15 18 9 17.500 4.500 15Z"/>'), g: ic('<circle cx="6.500" cy="13" r="3.700"/><circle cx="17.500" cy="13" r="3.700"/><path d="M10.200 12.500Q12 11 13.800 12.500M2.800 12L5 7.500M21.200 12L19 7.500"/>'), n: ic('<path d="M12 12L4 7.500V16.500ZM12 12L20 7.500V16.500Z"/>') };
  function open(o) {
    const { dlg } = o, W = CatWear, { ids, LIST } = CatFace, fits = { ...o.fits }, S = Cats.SCALE, Q = Cats.POSES, calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let id = ids.includes(o.id) ? o.id : ids[0], tab = 'h', over = false, glad = 0;
    const cat = Cats.build({ layers: Real.tv ? 1 : Real.touch ? 6 : Real.lite ? 7 : 12, fine: !Real.lite && !Real.touch }); cat.root.scale.setScalar(S);
    const wear = () => { if (cat.mesh) cat.wear(CatFace.coatOf(id, o.gold, W.bare(fits[id]) ? '' : fits[id])); }, blend = Cats.blend, ss = Cats.ss;
    const tick = (t, dt) => { if (!cat.mesh) { if (!cat.work(12)) return; cat.U.uBag.value = 0; wear(); } cat.root.visible = true; glad = Math.max(0, glad - dt); const p = Q.sit(t); cat.set(glad > 0 && !calm ? blend(p, Q.cheer(t), Math.min(1, glad * 4, (1.1 - glad) * 5)) : p); const b = t % 4.3; cat.U.uLid.value.set(b < .16 ? -.6 : .66, -.80); };
    const st = Wardrobe.stage(o.R, { obj: cat.root, tick, turn: .45, ring: .7, views: { all: [.35, 3.3], h: [.54, 2.1], g: [.52, 2], n: [.42, 2.3] } }, o.env, o.back);
    const btn = (a, v, on, inner, label) => `<button data-a="${a}" data-v="${v}" aria-pressed="${!!on}"${label ? ` aria-label="${label}" title="${label}"` : ''}>${inner}</button>`;
    function show(keep) {
      const w = W.read(fits[id]), [name, list] = W.PIECES[tab], f = document.activeElement, was = keep && f && f.dataset.a ? `[data-a="${f.dataset.a}"][data-v="${f.dataset.v}"]` : '', el = dlg.querySelector('#wb'), y = el.scrollTop;
      dlg.querySelector('h2').textContent = `Dress ${LIST[id].name}`; dlg.querySelector('#wst').setAttribute('aria-label', `${LIST[id].name} in the chosen outfit`);
      dlg.querySelector('#wk5').innerHTML = ids.map(k => btn('who', k, k === id, `<i>${CatFace.face(k, k === id ? 'happy' : 'calm', o.gold, fits[k])}</i><span>${LIST[k].name}</span>`)).join('');
      dlg.querySelector('#wt').innerHTML = W.KINDS.map(k => btn('tab', k, k === tab, `${ICON[k]}<span>${W.PIECES[k][0]}</span>`)).join('');
      el.innerHTML = `<div class="wg wcat" role="group" aria-label="${name}">${btn('p', 0, !w[tab], `${NONE}<span>None</span>`)}${list.map(([, n], i) => btn('p', i + 1, w[tab] === i + 1, `${W.tile(tab, i, w[tab] === i + 1 ? w[tab + 'c'] : undefined)}<span>${n}</span>`)).join('')}</div>${w[tab] ? `<h3>Colour</h3><div class="wc" role="group" aria-label="Colour">${W.COLOURS.map(([n, h], i) => btn('c', i, w[tab + 'c'] === i, '', n).replace('<button', `<button style="--c:${h}"`)).join('')}</div>` : ''}${W.bare(fits[id]) ? '' : '<button class="btn woff" data-a="off">Take everything off</button>'}`;
      el.scrollTop = keep ? y : 0; st.look(tab === 'h' && !w.h || !w[tab] ? 'all' : tab); const n = was && dlg.querySelector(was); if (n) n.focus({ preventScroll: true });
    }
    const put = (w, happy) => { fits[id] = W.code(w); if (W.bare(fits[id])) delete fits[id]; wear(); if (happy) glad = 1.1; show(true); }, size = () => { const e = dlg.querySelector('#wst'); if (e) st.fit(e); };
    function end(keep) { if (over) return; over = true; dlg.classList.remove('ward'); document.body.classList.remove('dressing'); st.end(); if (cat.mesh) { cat.mesh.geometry.dispose(); cat.mesh.material.dispose(); cat.mesh.customDepthMaterial.dispose(); for (const m of Object.values(cat.on || {})) { m.geometry.dispose(); m.material.dispose(); } } dlg.close(); keep ? o.done(id, fits) : o.quit(); }
    document.body.classList.add('dressing'); dlg.classList.add('ward');
    o.sheet(`<div id="wst" role="img"><span>Drag to turn</span></div>${Wardrobe.TURN}<section id="wp"><header><h2 tabindex="-1" autofocus></h2><p>Each cat keeps its own outfit, and your friends see it</p><div id="wk5" role="group" aria-label="Your caddie"></div><nav id="wt"></nav></header><div id="wb"></div><footer><button class="btn" data-a="s">Surprise me${Wardrobe.DICE}</button><button class="btn" data-a="x">Cancel</button><button class="btn hot" data-a="ok">Wear this</button></footer></section>`, {
      who(b) { id = b.dataset.v; wear(); glad = 1.1; show(true); }, tab(b) { tab = b.dataset.v; show(); const n = dlg.querySelector(`#wt [data-v="${tab}"]`); if (n) n.focus({ preventScroll: true }); },
      p(b) { const w = W.read(fits[id]), v = +b.dataset.v; if (v) w[tab + 'c'] = w[tab] === v ? w[tab + 'c'] : W.first(tab, v - 1); w[tab] = v; put(w, v); }, c(b) { const w = W.read(fits[id]); w[tab + 'c'] = +b.dataset.v; put(w); }, off() { put({}); },
      s() { const w = {}, c = Math.random() * 10 | 0; W.KINDS.forEach((k, i) => { const n = W.PIECES[k][1].length; w[k] = !i || Math.random() < .6 ? 1 + Math.random() * n | 0 : 0; w[k + 'c'] = w[k] ? Math.random() < .5 ? c : Math.random() * 10 | 0 : 0; }); put(w, true); }, turn() { st.spin(); }, x() { end(false); }, ok() { end(true); }
    }, true);
    dlg.oncancel = e => { e.preventDefault(); end(false); }; dlg.addEventListener('close', () => end(false), { once: true });
    show(); size(); Wardrobe.turning(dlg.querySelector('#wst'), st);
    let last = 0; return { frame(ms) { if (over) return; const dt = Math.min(.1, (ms - last) / 1000 || .016); last = ms; size(); st.frame(dt, ms / 1000, calm); }, shut(keep) { end(keep); }, get over() { return over; }, get fits() { return fits; }, cat };
  }
  return { open };
})();
