/* Ball flight and roll. Metres, seconds. World: x east, y up, z south. */
const Physics = (() => {
  const CLUBS = [
    { id: 'D', name: 'Driver', v: 70, a: 12.5, rpm: 2600 }, { id: '3W', name: '3 wood', v: 63, a: 13, rpm: 3400 },
    { id: '4H', name: '4 hybrid', v: 58, a: 14.5, rpm: 4300 }, { id: '5i', name: '5 iron', v: 54, a: 15.5, rpm: 5200 },
    { id: '6i', name: '6 iron', v: 51.2, a: 17, rpm: 5900 }, { id: '7i', name: '7 iron', v: 48, a: 19, rpm: 6600 },
    { id: '8i', name: '8 iron', v: 44.5, a: 21.5, rpm: 7400 }, { id: '9i', name: '9 iron', v: 41, a: 24.5, rpm: 8100 },
    { id: 'PW', name: 'Pitching wedge', v: 37, a: 28, rpm: 8700 }, { id: 'SW', name: 'Sand wedge', v: 30.5, a: 34, rpm: 9200 },
    { id: 'P', name: 'Putter', v: 0, a: 0, rpm: 0, putt: true }
  ];
  const G = 9.81, K = .5 * 1.17 * Math.PI * .02135 ** 2 / .0459;       // warm Malaysian air
  // surface: b bounce, f friction on bounce, r rolling deceleration, p power kept when hit from here
  const SURF = [
    { name: 'Rough', b: .22, f: .55, r: 4.6, p: .88 }, { name: 'Fairway', b: .34, f: .64, r: 2.7, p: 1 },
    { name: 'Green', b: .3, f: .66, r: .62, p: 1 }, { name: 'Bunker', b: .05, f: .25, r: 14, p: .72 },
    { name: 'Water', b: 0, f: 0, r: 50, p: 1 }, { name: 'Tee', b: .34, f: .7, r: 2.2, p: 1 }
  ];
  /* bearing in radians (0 = north, clockwise); start/curve in degrees, + = right */
  function launch(club, power, bearing, start = 0, curve = 0, loft = 1, spin = 1) {
    const a = club.a * loft * Math.PI / 180, b = bearing + start * Math.PI / 180, v = club.v * power;
    const dir = { x: Math.sin(b), z: -Math.cos(b) }, tilt = curve * Math.PI / 180;
    // spin axis: pure backspin points to the player's right; tilting it down on the right makes a fade
    const w = spin * club.rpm * (.4 + .6 * Math.min(1, power)) * 2 * Math.PI / 60;
    return { vx: dir.x * v * Math.cos(a), vy: v * Math.sin(a), vz: dir.z * v * Math.cos(a), w, ax: Math.cos(b) * Math.cos(tilt), ay: -Math.sin(tilt), az: Math.sin(b) * Math.cos(tilt), air: !club.putt };
  }
  /* one fixed step. env: height(x,z), surf(x,z), wind{x,z} */
  function step(b, dt, env) {
    if (env.step) return env.step(b, dt);      // Kampung Mini Golf has walls and moving things of its own (js/mini.js)
    if (b.air) {
      const rx = b.vx - env.wind.x, ry = b.vy, rz = b.vz - env.wind.z, v = Math.hypot(rx, ry, rz) || .01;
      const sr = Math.min(.45, b.w * .02135 / v), cd = .22 + .28 * sr, cl = Math.min(.29, 1.25 * sr);
      // lift = spin axis x velocity
      const lx = b.ay * rz - b.az * ry, ly = b.az * rx - b.ax * rz, lz = b.ax * ry - b.ay * rx;
      b.vx += (-K * cd * v * rx + K * cl * v * lx) * dt; b.vy += (-G - K * cd * v * ry + K * cl * v * ly) * dt; b.vz += (-K * cd * v * rz + K * cl * v * lz) * dt;
      b.w *= 1 - .04 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      const h = env.height(b.x, b.z);
      if (b.y <= h) {
        b.y = h; const s = SURF[env.surf(b.x, b.z)];
        if (!b.landed) { b.landed = true; b.carry = { x: b.x, z: b.z }; }
        if (s.name === 'Water') { b.done = 'water'; return; }
        const n = normal(env, b.x, b.z), vn = b.vx * n.x + b.vy * n.y + b.vz * n.z;
        let tx = b.vx - vn * n.x, ty = b.vy - vn * n.y, tz = b.vz - vn * n.z;
        const bite = Math.max(.12, 1 - b.w / 1500), up = -vn * s.b;
        b.vx = tx * s.f * bite + n.x * up; b.vy = ty * s.f * bite + n.y * up; b.vz = tz * s.f * bite + n.z * up; b.w *= .45;
        b.bounced = (b.bounced || 0) + 1;
        if (up < .7) { b.air = false; b.vy = 0; }
      }
    } else {
      const k = env.surf(b.x, b.z), s = SURF[k]; if (s.name === 'Water') { b.done = 'water'; return; }
      const e = .6, gx = (env.height(b.x + e, b.z) - env.height(b.x - e, b.z)) / (2 * e), gz = (env.height(b.x, b.z + e) - env.height(b.x, b.z - e)) / (2 * e);
      const v = Math.hypot(b.vx, b.vz), pull = 5 / 7 * G, sl = Math.hypot(gx, gz) * pull;
      if (v < .06 && (sl < s.r * 1.15 || b.creep > 1.5)) { b.done = 'rest'; b.vx = b.vz = 0; return; }
      if (v < .3) b.creep = (b.creep || 0) + dt;
      const d = Math.min(s.r * dt, v) / (v || 1);
      b.vx += -gx * pull * dt - b.vx * d; b.vz += -gz * pull * dt - b.vz * d;
      b.x += b.vx * dt; b.z += b.vz * dt; b.y = env.height(b.x, b.z);
      b.roll = (b.roll || 0) + dt; if (b.roll > 25) b.done = 'rest';
    }
    if (env.out && env.out(b.x, b.z)) b.done = 'out';
  }
  function normal(env, x, z) { const e = 1, a = (env.height(x + e, z) - env.height(x - e, z)) / 2, c = (env.height(x, z + e) - env.height(x, z - e)) / 2, l = Math.hypot(a, 1, c); return { x: -a / l, y: 1 / l, z: -c / l }; }
  const flat = { height: () => 0, surf: () => 1, wind: { x: 0, z: 0 } };
  function carry(club, power = 1) {
    const b = Object.assign({ x: 0, y: 0, z: 0 }, launch(club, power, 0)); let i = 0; while (!b.landed && i++ < 4000) step(b, 1 / 120, flat);
    return Math.hypot(b.x, b.z);
  }
  for (const c of CLUBS) if (!c.putt) c.carry = Math.round(carry(c));
  /* power that carries d metres with this club */
  function powerFor(club, d) { let a = .15, b = 1.15; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; carry(club, m) < d ? a = m : b = m; } return (a + b) / 2; }
  return { CLUBS, SURF, launch, step, carry, powerFor };
})();
if (typeof module !== 'undefined') module.exports = Physics;
