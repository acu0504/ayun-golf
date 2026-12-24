/* What makes a swing feel like it meets a ball. Pure logic, no DOM and no sound: js/main.js wires it to the vibration, the whoosh and the sensor.
   Nerves are drowned out by a buzz that never stops, so the swing stays light, goes quiet for a moment, and the ball gets one short hard knock. */
const Feel = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* Says when the club will reach the ball, so the knock can leave early enough to arrive on time.
     Feed it every reading of the downswing ({t seconds, th degrees left to the ball}). It answers with the seconds left, or null while it can't tell. */
  class Ahead {
    constructor() { this.clear(); }
    clear() { this.q = []; this.fast = 0; }
    push(s) {
      const q = this.q, last = q[q.length - 1]; if (last && s.t <= last.t) return null; q.push({ t: s.t, th: s.th }); while (q.length > 4 && s.t - q[0].t > .045) q.shift(); if (q.length < 4) return null;
      /* a curve through the last few readings: where the club is, how fast it closes in, and how that is changing */
      const n = q.length; let a = 0, b = 0, c = 0, d = 0, y0 = 0, y1 = 0, y2 = 0; for (const p of q) { const x = p.t - s.t, x2 = x * x; a += x; b += x2; c += x2 * x; d += x2 * x2; y0 += p.th; y1 += p.th * x; y2 += p.th * x2; }
      const det = n * (b * d - c * c) - a * (a * d - b * c) + b * (a * c - b * b); if (Math.abs(det) < 1e-18) return null;
      const g = (y0 * (b * d - c * c) - a * (y1 * d - c * y2) + b * (y1 * c - b * y2)) / det, v = -(n * (y1 * d - c * y2) - y0 * (a * d - b * c) + b * (a * y2 - b * y1)) / det, acc = -2 * (n * (b * y2 - c * y1) - a * (a * y2 - b * y1) + y0 * (a * c - b * b)) / det;
      this.fast = Math.max(this.fast, v); if (v < 60 || v < this.fast * .7) return null;      // too slow to be sure, or the player is pulling out of it
      if (g <= 0) return 0; const even = g / v; if (even > .16) return null;      // still far off: too early to say
      const root = v * v + 2 * acc * g; return root > 0 ? clamp(2 * g / (v + Math.sqrt(root)), even * .7, even * 1.3) : even * 1.3;
    }
  }

  /* How long a vibration takes to go out to a wireless controller and come back as a movement its own sensor can see.
     The game buzzes the controller before every swing anyway, so it measures itself on the player's own setup. */
  class Echo {
    constructor(first) { this.seen = []; this.first = first; this.from = null; this.base = []; }
    rest(a, now) { if (this.from != null) return this.listen(a, now); this.base.push(a); if (this.base.length > 40) this.base.shift(); }
    start(now) { if (this.base.length < 25) return; const n = this.base.length; this.m = [0, 1, 2].map(i => this.base.reduce((p, a) => p + a[i], 0) / n); this.one = Math.hypot(...this.m); this.noise = Math.max(...this.base.map(a => Math.hypot(...a.map((v, i) => v - this.m[i])))); this.over = 0; this.from = this.noise < this.one * .05 ? now : null; }
    listen(a, now) {
      const ms = now - this.from; if (ms > 130) return this.stop();
      if (Math.hypot(...a.map((v, i) => v - this.m[i])) > Math.max(this.noise * 2, this.one * .02)) { if (!this.over++) this.at = ms; else { if (this.at >= 3) { this.seen.push(this.at); if (this.seen.length > 9) this.seen.shift(); } this.stop(); } } else this.over = 0;
    }
    stop() { this.from = null; this.base = []; }
    get ms() { if (this.seen.length < 3) return this.first; return clamp([...this.seen].sort((a, b) => a - b)[this.seen.length >> 1], 5, 80); }
  }

  /* strengths are 0 to 1: [milliseconds, heavy motor, light motor] */
  const PURE = [[60, 1, 1], [40, .5, .35], [40, .2, .1]], PUTT = [[45, .35, .6]], TICK = [[30, .5, .5]];
  const knock = slow => slow ? [[100, 1, 1], [50, .5, .4]] : PURE;      // the PS4 controller's motors need longer to get going
  /* a clean strike is over at once. A bad one rattles on: fat is dull and heavy, thin stings, off the toe or heel twists between the two */
  function tail(name) {
    if (!name) return []; const h = /fat|Chunk/.test(name), t = /thin|Top/.test(name);
    return h ? [[25, 0, 0], [70, .85, .1], [35, .1, 0], [70, .6, .1], [35, .1, 0], [60, .4, 0]] : t ? [[20, 0, 0], [35, .1, 1], [25, 0, 0], [35, .1, .9], [25, 0, 0], [35, .1, .75], [25, 0, 0], [35, 0, .55]] : [[25, 0, 0], [50, .8, .1], [50, .1, .8], [50, .6, .1], [50, .1, .5]];
  }
  /* during the swing: k is the speed, 0 to 1. Almost nothing going back, building on the way down but never close to the knock */
  const swing = (down, k) => down ? .08 + .35 * clamp(k, 0, 1) ** 1.4 : .1;

  /* ---- swing recorder: kept in this browser on this device, never sent anywhere ---- */
  const MAX = 60; let base = null; const db = () => base = base || new Promise((ok, no) => { const r = indexedDB.open('truearc-swings', 1); r.onupgradeneeded = () => r.result.createObjectStore('s', { autoIncrement: true }); r.onsuccess = () => ok(r.result); r.onerror = () => { base = null; no(r.error); }; });
  const run = async (mode, f) => { const d = await db(); return new Promise((ok, no) => { const x = d.transaction('s', mode), q = f(x.objectStore('s')); x.oncomplete = () => ok(q && q.result); x.onabort = x.onerror = () => no(x.error); }); };
  const Rec = {
    MAX, count: () => run('readonly', s => s.count()), all: () => run('readonly', s => s.getAll()), clear: () => run('readwrite', s => s.clear()),
    async add(o) { await run('readwrite', s => s.add(o)); const k = await run('readonly', s => s.getAllKeys()); if (k.length > MAX) await run('readwrite', s => { for (const q of k.slice(0, k.length - MAX)) s.delete(q); }); return Math.min(MAX, k.length); }
  };
  return { Ahead, Echo, knock, tail, swing, PUTT, TICK, Rec };
})();
if (typeof module !== 'undefined') module.exports = Feel;
