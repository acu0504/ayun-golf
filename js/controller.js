/* PS5 (DualSense) and PS4 (DualShock 4) controllers over WebHID: motion sensor in, vibration out. Chrome or Edge on a computer only.
   Report layout and calibration follow the Linux driver, drivers/hid/hid-playstation.c. */
const Pad = (() => {
  const PS4 = [0x05c4, 0x09cc, 0x0ba0], IDS = [0x0ce6, 0x0df2, ...PS4], FILTERS = IDS.map(productId => ({ vendorId: 0x054c, productId }));
  let dev = null, cb = null, scale = null, prev = null, clock = 0, seq = 0, was = 0, bt = false, four = false;
  const RAD = Math.PI / 180, fallback = 2048 / 32767;
  function calibration(dv) {                      // degrees per second for one count, per axis
    const o = four ? dv.byteLength % 2 : dv.getUint8(0) === 5 && dv.byteLength >= 41 ? 1 : 0, g = i => dv.getInt16(o + i * 2, true), speed = g(9) + g(10), split = four && bt;
    return [0, 1, 2].map(i => { const d = Math.abs(g(split ? 3 + i : 3 + i * 2) - g(i)) + Math.abs(g(split ? 6 + i : 4 + i * 2) - g(i)), k = speed / d; return k > .03 && k < .12 ? k : fallback; });
  }
  /* returns {w: rad/s, a: any unit, t: seconds, keys} or null when the report carries no motion */
  function parse(id, dv) {
    if (four) return parse4(id, dv);
    const o = id === 0x31 ? 1 : 0; if (!(id === 0x31 && dv.byteLength >= 60) && !(id === 1 && dv.byteLength >= 60)) return null;
    const s = i => dv.getInt16(o + i, true), stamp = dv.getUint32(o + 27, true); if (prev != null) clock += ((stamp - prev) >>> 0) / 3e6; prev = stamp;
    const b0 = dv.getUint8(o + 7), hat = b0 & 15, k = scale || [fallback, fallback, fallback];
    return { w: [s(15) * k[0] * RAD, s(17) * k[1] * RAD, s(19) * k[2] * RAD], a: [s(21), s(23), s(25)], t: clock, keys: (hat === 0 ? 1 : 0) | (hat === 2 ? 2 : 0) | (hat === 4 ? 4 : 0) | (hat === 6 ? 8 : 0) | (b0 & 0x20 ? 16 : 0) };
  }
  /* the PS4 controller: same axes, different places, and a clock that ticks every 16/3 microseconds */
  function parse4(id, dv) {
    const o = id === 0x11 ? 2 : 0; if (!(id === 0x11 && dv.byteLength >= 60) && !(id === 1 && dv.byteLength >= 60)) return null;
    const s = i => dv.getInt16(o + i, true), stamp = dv.getUint16(o + 9, true); if (prev != null) clock += ((stamp - prev) & 0xffff) * 16 / 3e6; prev = stamp;
    const b0 = dv.getUint8(o + 4), hat = b0 & 15, k = scale || [fallback, fallback, fallback], a = [s(18), s(20), s(22)]; if (!a[0] && !a[1] && !a[2]) return null;      // copies without a motion sensor send zeros
    return { w: [s(12) * k[0] * RAD, s(14) * k[1] * RAD, s(16) * k[2] * RAD], a, t: clock, keys: (hat === 0 ? 1 : 0) | (hat === 2 ? 2 : 0) | (hat === 4 ? 4 : 0) | (hat === 6 ? 8 : 0) | (b0 & 0x20 ? 16 : 0) };
  }
  function report(e) { const r = parse(e.reportId, e.data); if (!r || !cb) return; bt = e.reportId === (four ? 0x11 : 0x31); cb.motion(r); const down = r.keys & ~was; was = r.keys; if (down) cb.key(['up', 'right', 'down', 'left', 'cross'].filter((_, i) => down & 1 << i)[0]); }
  async function open(handlers) {
    const fail = m => Object.assign(new Error(m), { friendly: true });
    if (/iPhone|iPad|Android/i.test(navigator.userAgent) || !navigator.hid) throw fail('Web pages can only read a PlayStation controller\'s motion in Chrome or Edge on a computer.');
    let d; try { const own = v => v.vendorId === 0x054c && IDS.includes(v.productId); d = (await navigator.hid.getDevices()).find(own) || (await navigator.hid.requestDevice({ filters: FILTERS })).find(own); }
    catch (e) { throw fail('This page is not allowed to reach the controller here. Use the game\'s own website or the computer file, in Chrome or Edge.'); }
    if (!d) throw fail('No controller was picked. Connect it by USB or Bluetooth, press the PS button, then tap PlayStation controller again.');
    try { if (!d.opened) await d.open(); } catch (e) { throw fail('The controller is busy. Close other games or apps that use it, then try again.'); }
    close(); dev = d; prev = null; clock = 0; was = 0; scale = null; four = PS4.includes(d.productId); bt = four && (d.collections || []).some(c => (c.inputReports || []).some(r => r.reportId === 0x11));
    for (const id of four ? bt ? [5, 2] : [2] : [5]) try { scale = calibration(await d.receiveFeatureReport(id)); break; } catch (e) { }     // over Bluetooth this also switches on full reports
    let got = 0; cb = { motion: r => { got++; handlers.motion(r); }, key: handlers.key }; d.addEventListener('inputreport', report);
    for (let i = 0; i < 25 && !got; i++) await new Promise(r => setTimeout(r, 100));
    if (!got) { close(); throw fail('The controller connected but sent no motion. Unplug it, plug it in again and retry. Some copies of PS4 controllers have no motion sensor.'); }
  }
  function close() { if (dev && level) drive(0); clearTimeout(stopT); until = 0; if (dev) dev.removeEventListener('inputreport', report); dev = null; cb = null; }
  function crc32(bytes) { let c = ~0; for (const b of bytes) { c ^= b; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xEDB88320 : 0); } return ~c >>> 0; }
  function packet(left, right, wireless) {
    if (four) {                                   // flags 3: vibration and a green light together
      if (!wireless) { const u = new Uint8Array(31); u[0] = 3; u[3] = right; u[4] = left; u[6] = 70; u[7] = 24; return [5, u]; }
      const u = new Uint8Array(77); u[0] = 0xC4; u[2] = 3; u[5] = right; u[6] = left; u[8] = 70; u[9] = 24; new DataView(u.buffer).setUint32(73, crc32([0xA2, 0x11, ...u.subarray(0, 73)]), true); return [0x11, u];
    }
    if (!wireless) { const u = new Uint8Array(47); u[0] = 3; u[1] = 0x40; u[2] = right; u[3] = left; return [2, u]; }
    const u = new Uint8Array(77); seq = seq + 1 & 15; u[0] = seq << 4; u[1] = 0x10; u[2] = 3; u[3] = 0x40; u[4] = right; u[5] = left; new DataView(u.buffer).setUint32(73, crc32([0xA2, 0x31, ...u.subarray(0, 73)]), true); return [0x31, u];
  }
  /* 0x40 with a zero further on asks the PS5 controller for its motors at full power, in case something turned them down */
  /* vibration: rumble follows the swing from moment to moment, buzz is one hit that nothing interrupts */
  let level = 0, sent = 0, until = 0, stopT = 0; const now = () => performance.now();
  /* v: the heavy motor on the left. r: the light one on the right, the same unless given */
  function drive(v, r = v) { level = Math.max(v, r); sent = now(); if (dev) dev.sendReport(...packet(Math.round(v), Math.round(r), bt)).catch(() => { }); }
  function halt(ms) { clearTimeout(stopT); stopT = setTimeout(() => { until = 0; drive(0); }, ms); }
  function rumble(v) { if (!dev || now() < until) return; v = Math.max(0, Math.min(255, Math.round(v))); if (now() - sent > 28 && Math.abs(v - level) > 6) drive(v); halt(130); }
  function buzz(ms, strong = 120, light = strong) { if (!dev) return; until = now() + ms; drive(strong, light); halt(ms); }
  /* silence right now, and for the next ms nothing but a buzz gets through */
  function hush(ms) { if (!dev) return; until = now() + ms; if (level) drive(0); halt(ms); }
  return { get link() { return four ? bt ? 'PS4 Bluetooth' : 'PS4 USB' : bt ? 'PS5 Bluetooth' : 'PS5 USB'; }, open, close, buzz, hush, rumble, parse, calibration, packet, crc32 };
})();
if (typeof module !== 'undefined') module.exports = Pad;
