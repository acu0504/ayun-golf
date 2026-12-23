/* reads steps.json every 20 seconds and redraws the list; nothing is sent anywhere */
const $ = s => document.querySelector(s), NS = 'http://www.w3.org/2000/svg', add = (p, n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); $(p).append(e); };
for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, w = i % 2 ? .05 : .09, p = (t, r) => `${200 + Math.cos(t) * r} ${200 + Math.sin(t) * r}`; add('#rays', 'path', { d: `M${p(a - w * .3, 90)}L${p(a - w, 420)}L${p(a + w, 420)}L${p(a + w * .3, 90)}Z`, fill: '#ffd766', opacity: i % 2 ? .16 : .3 }); }
for (let i = 0; i < 26; i++) { const a = i * 2.399, r = 120; add('#lines', 'path', { d: `M${200 + Math.cos(a) * r} ${200 + Math.sin(a) * r}L${200 + Math.cos(a) * 380} ${200 + Math.sin(a) * 380}` }); }
for (let i = 0; i < 60; i++) { const r = 74 * Math.sqrt((i + .5) / 60), a = i * 2.39996, k = Math.sqrt(1 - (r / 78) ** 2); add('#dim', 'ellipse', { cx: 200 + Math.cos(a) * r, cy: 200 + Math.sin(a) * r, rx: 1.2 + 3 * k, ry: 4.2, transform: `rotate(${a * 57.3} ${200 + Math.cos(a) * r} ${200 + Math.sin(a) * r})` }); }
for (const [x, y, r] of [[70, 92, 17], [334, 70, 13], [352, 268, 18], [92, 322, 13], [262, 38, 9], [30, 214, 10], [226, 366, 12]]) { const q = r * .13; add('#stars', 'path', { d: `M${x} ${y - r}L${x + q} ${y - q}L${x + r} ${y}L${x + q} ${y + q}L${x} ${y + r}L${x - q} ${y + q}L${x - r} ${y}L${x - q} ${y - q}Z` }); }
const LEN = 2 * Math.PI * 112; $('#ring').style.strokeDasharray = LEN; $('#ring').style.strokeDashoffset = LEN;
let at = 0; const ago = () => { if (!at) return; const m = Math.round((Date.now() - at) / 60000); $('#when').textContent = `Last updated ${new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}, ${m < 1 ? 'just now' : m === 1 ? '1 minute ago' : m < 90 ? m + ' minutes ago' : Math.round(m / 60) + ' hours ago'}. This page refreshes itself.`; };
async function read() {
  try {
    const d = await (await fetch('steps.json?t=' + Date.now(), { cache: 'no-store' })).json(), n = d.steps.filter(s => s[0] === 'done').length; at = Date.parse(d.updated);
    $('#sum').textContent = n === d.steps.length ? `All ${n} steps are done` : `${n} of ${d.steps.length} steps done`; $('#ring').style.strokeDashoffset = LEN * (1 - n / d.steps.length);
    $('#list').replaceChildren(...d.steps.map(([k, t]) => { const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('small'), w = document.createElement('div'); li.className = k; b.textContent = t; s.textContent = { done: 'Done', now: 'Working on it now' }[k] || 'Waiting'; w.append(b, s); li.append(document.createElement('i'), w); return li; })); ago();
  } catch (e) { if (!at) $('#sum').textContent = 'Could not load the steps. Trying again soon.'; }
}
read(); setInterval(read, 20000); setInterval(ago, 30000);
