/* Older browsers, such as the ones built into smart TVs: adds the few things they lack. New browsers skip all of it. */
(() => {
  /* scripts */
  for (const C of [Array, String, Object.getPrototypeOf(Int8Array)]) if (!C.prototype.at) Object.defineProperty(C.prototype, 'at', { configurable: true, writable: true, value(n) { n = Math.trunc(n) || 0; return this[n < 0 ? this.length + n : n]; } });
  if (!String.prototype.replaceAll) String.prototype.replaceAll = function (a, b) { return a instanceof RegExp ? this.replace(a, b) : this.split(a).join(typeof b === 'function' ? b(a) : b); };
  /* styles */
  const can = (p, v) => { try { return CSS.supports(p, v); } catch (e) { return false; } }, sel = s => { try { document.querySelector(s); return true; } catch (e) { return false; } };
  const has = sel(':has(a)'), is = sel(':is(a)'), fv = sel(':focus-visible'), inset = can('inset', '0'), dvh = can('height', '1dvh'), ratio = can('aspect-ratio', '1');
  const gap = (() => { const d = document.createElement('div'); d.style.cssText = 'display:flex;flex-direction:column;row-gap:1px;position:absolute;visibility:hidden'; d.append(document.createElement('i'), document.createElement('i')); document.documentElement.append(d); const ok = d.scrollHeight === 1; d.remove(); return ok; })();
  if (has && is && fv && inset && dvh && ratio && gap) return;
  /* "a box that holds x" can't be asked for in these styles, so the page marks such boxes itself */
  const marks = []; function close(t, i) { let n = 0; for (; i < t.length; i++) { if (t[i] === '(') n++; else if (t[i] === ')' && !--n) return i; } return t.length; }
  function holds(t) {
    for (let i; (i = t.indexOf(':has(')) >= 0;) { const e = close(t, i + 4), q = t.slice(i + 5, e); let k = marks.indexOf(q); if (k < 0) k = marks.push(q) - 1; t = t.slice(0, i) + '.holds' + k + t.slice(e + 1); } return t;
  }
  const four = (n, v) => { const a = []; let d = 0, w = ''; for (const c of v.trim().replace(/\s*!important$/, '')) { if (c === '(') d++; if (c === ')') d--; if (c === ' ' && !d) { if (w) a.push(w); w = ''; } else w += c; } if (w) a.push(w); const [t, r = t, b = t, l = r] = a, x = /!important/.test(v) ? '!important' : ''; return n.map((k, i) => `${k}:${[t, r, b, l][i]}${x}`).join(';'); };
  function fix(css) {
    css = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/([^{};]+)\{/g, (m, s) => { if (/^\s*@/.test(s)) return m; if (!has) s = holds(s); if (!is) s = s.replace(/:(is|where)\(/g, ':-webkit-any('); if (!fv) s = s.replace(/:focus-visible/g, ':focus'); return s + '{'; });
    if (!inset) css = css.replace(/([{;]\s*)inset:([^;}]+)/g, (m, a, v) => a + four(['top', 'right', 'bottom', 'left'], v));
    if (!dvh) css = css.replace(/([\d.])[ds]v([hw])/g, '$1v$2');
    if (!gap) css = css.replace(/([^{}]+)\{([^{}]*)\}/g, (m, s, b) => {
      if (/^\s*@/.test(s) || /::/.test(s)) return m; const g = /(?:^|;)\s*gap:([^;]+)/.exec(b); if (!g || !/display:(inline-)?flex/.test(b)) return m; const [r, c = r] = g[1].trim().split(/\s+/), col = /flex-direction:column/.test(b), kids = s.split(/,(?![^(]*\))/).map(q => q.trim() + '>*+*').join();
      return `${m}${kids}{${col ? 'margin-top:' + r : 'margin-left:' + c}}`;
    });
    return css;
  }
  const mark = () => marks.forEach((q, k) => { const c = 'holds' + k, on = new Set(); try { document.querySelectorAll(q).forEach(e => { for (let p = e.parentElement; p; p = p.parentElement) on.add(p); }); } catch (e) { return; } document.querySelectorAll('.' + c).forEach(e => on.has(e) || e.classList.remove(c)); on.forEach(e => e.classList.contains(c) || e.classList.add(c)); });
  /* boxes with a fixed shape get their height, or their width, worked out here */
  const SHAPES = [['.orb', 1], ['#gC', () => innerWidth > innerHeight ? 2.05 : 1.04], ['#pair video', 1], ['#qr', 1], ['.gd .pic', 1.15]];
  const shape = () => { if (!ratio) for (const [q, r] of SHAPES) document.querySelectorAll(q).forEach(e => { const w = e.clientWidth; if (w) { const h = Math.round(w / (typeof r === 'function' ? r() : r)) + 'px'; if (e.style.height !== h) e.style.height = h; } }); };
  let due = 0; const soon = () => { if (!due) due = requestAnimationFrame(() => { due = 0; mark(); shape(); }); };
  const redo = s => { if (s.dataset.old) return; s.dataset.old = 1; const t = fix(s.textContent); if (t !== s.textContent) s.textContent = t; };
  const sheets = [...document.querySelectorAll('link[rel=stylesheet][href*="css/"]')].filter(l => /css\/(game|duel|glass|home)/.test(l.href));
  sheets.forEach(async l => { try { const t = await (await fetch(l.href)).text(), s = document.createElement('style'); s.dataset.old = 1; s.textContent = (inset ? '' : 'dialog{position:fixed;top:0;bottom:0}') + (fix(t) + (gap ? '' : '.btn>svg,.more button>svg,#courses em>svg{margin-right:7px}')).replace(/url\((['"]?)(?!data:|\/|https?:)([^)'"]+)\1\)/g, (m, q, u) => `url(${new URL(u, l.href)})`); l.replaceWith(s); soon(); } catch (e) { } });
  new MutationObserver(l => { for (const m of l) for (const n of m.addedNodes) if (n.nodeName === 'STYLE') redo(n); soon(); }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class', 'open'] });
  addEventListener('resize', soon); addEventListener('DOMContentLoaded', soon);
})();
