/* Photographs for the course: sky, grass, sand, leaves and bark, in three sizes to suit the device. If they can't be loaded, everything is drawn in code instead. */
const Real = (() => {
  const T = THREE, KEY = 'truearc.look', saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })(), pick = { level: 'auto', time: 'eve', ...saved }; if (saved.time === 'day' && !saved.gold) { pick.time = 'eve'; } if (!saved.gold) { pick.gold = 1; try { localStorage.setItem(KEY, JSON.stringify(pick)); } catch (e) { } }      // golden hour is the main light since 2026-12-31; whoever picks Morning after that keeps it
  const LEVELS = { light: { name: 'Light', sky: 2048, ground: 512, leaf: 1024, people: 512 }, standard: { name: 'Standard', sky: 8192, ground: 1024, leaf: 2048, people: 1024 }, ultra: { name: '4K', sky: 8192, ground: 1024, leaf: 2048, people: 1024 } };
  /* where the sun stands in each picture (share of the way round), how high it shines on the course, and the colours that go with it */
  const TIMES = {
    day: { name: 'Morning', at: .6015, high: 41, sun: '#fff0da', power: 4.6, above: '#b5cdf0', below: '#6d6a45', fill: 1.5, haze: [.5, .62, .76], gain: 1.15, warm: [1.35, 1.2, 1.02], exposure: 1.04 },
    eve: { name: 'Golden hour', at: .6375, high: 18, sun: '#ffb468', power: 6.6, above: '#b3c0da', below: '#7f6f45', fill: 2.8, haze: [.56, .46, .375], gain: .8, warm: [1.7, 1.2, .72], exposure: 1.36 }
  };
  /* Phones, tablets and small-memory computers start light. 4K is only chosen by itself on a big screen with a strong graphics chip */
  function best() { if (window.AYUN_REAL && !touch) return 'standard'; const b = guess(); return pick.slow && b !== 'light' ? 'light' : b; }      // it was too slow here last time
  /* a smart TV has a phone's chip and memory behind a big screen. Some browsers there pretend to be a computer, so the chip is asked too; ?tv at the end of the address says so by hand */
  const tv = (() => { const u = navigator.userAgent, fingers = navigator.maxTouchPoints > 0; if (window.AYUN_REAL) return false; try { if (/[?&]tv\b/.test(location.search)) sessionStorage.setItem('truearc.tv', '1'); if (sessionStorage.getItem('truearc.tv')) return true; } catch (e) { }
    return /Smart-?TV|SmartTvA|NETTV|TitanOS|WhaleTV|HbbTV|Google ?TV|Android ?TV|BRAVIA|Web0S|webOS\.TV|NetCast|Tizen.*TV|VIDAA|Hisense|Philips|AFT[A-Z]|CrKey|_TV_|\bTV\b/i.test(u) || !fingers && !/CrOS|Mac|Windows|iPhone|iPad/.test(u) && (/Android/.test(u) && !/Mobile/.test(u) || /arm|aarch/i.test(navigator.platform + u)); })();
  if (tv) document.documentElement.classList.add('tv');
  /* on a TV everything shiny is drawn with the simplest light: far smaller programs for the chip to prepare and to run */
  if (tv) T.MeshStandardMaterial = class extends T.MeshLambertMaterial { constructor(o = {}) { const q = { ...o }; for (const k of ['roughness', 'metalness', 'roughnessMap', 'metalnessMap', 'envMapIntensity', 'normalMap', 'normalScale']) delete q[k]; super(q); if (!q.emissive) this.emissive.set('#0a0b0d'); } };      // a little light of its own, so black clothes keep their folds
  const touch = tv || matchMedia('(pointer:coarse)').matches || /iPhone|iPad|Android/.test(navigator.userAgent);      // touch means: little memory and a small chip. A TV counts
  /* graphics built into the processor, as in most laptops, can't keep the detailed course smooth: they start light, and a heavier choice made before this was known is put back to Auto once */
  let weak = false;
  function guess() {
    const mem = navigator.deviceMemory || 0; if (touch) return 'light'; if (mem && mem <= 4) { weak = true; return 'light'; }      // a laptop with 4 GB gets normal sharpness too, not the extra pixels of a scaled screen
    let chip = ''; try { const g = document.createElement('canvas').getContext('webgl'), x = g.getExtension('WEBGL_debug_renderer_info'); chip = g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER) || ''; const l = g.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); } catch (e) { }
    if (!/RTX|GTX|Radeon.*(RX|Pro)|Arc.*[AB]\d{3}|Apple/i.test(chip) && /Intel.*(U?HD|Iris|Graphics)|GeForce MX|Radeon(\(TM\))? (Vega|R\d|Graphics)|Mali|Adreno|Microsoft Basic/i.test(chip)) { weak = true; return 'light'; }
    return /RTX|GTX 1[0-9]|Radeon.*RX|Arc.*A[57]|Apple M\d/i.test(chip) && Math.max(screen.width, screen.height) * (devicePixelRatio || 1) >= 2500 ? 'ultra' : 'standard';
  }
  const auto = best(); if (weak && !pick.eased) { pick.eased = true; if (pick.level !== 'auto') pick.level = 'auto'; try { localStorage.setItem(KEY, JSON.stringify(pick)); } catch (e) { } }
  const level = LEVELS[pick.level] && !window.AYUN_REAL && !touch ? pick.level : auto, size = LEVELS[level], tex = {}; let on = false, held = null, over = null;
  const VER = (document.querySelector('meta[name=version]') || {}).content, kin = n => { const k = n.replace(/\d+$/, ''); return Object.keys(AYUN_REAL).find(q => q.replace(/\d+$/, '') === k); }, src = n => window.AYUN_REAL ? AYUN_REAL[n] || AYUN_REAL[kin(n)] : `real/${n}${/\.bin$/.test(n) ? '' : '.webp'}${VER ? '?v=' + VER : ''}`;
  async function bytes(n) { const u = src(n); if (u.startsWith('data:')) { const b = atob(u.slice(u.indexOf(',') + 1)), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a.buffer; } const r = await fetch(u); if (!r.ok) throw new Error('no file ' + n); return r.arrayBuffer(); }
  async function picture(n) { const i = new Image(); i.decoding = 'async'; const u = src(n); if (!u) throw new Error('no picture ' + n); i.src = u; await i.decode(); return i; }
  async function texture(n, o = {}) { const t = new T.Texture(await picture(n)); Object.assign(t, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, anisotropy: level === 'light' ? 4 : 8 }, o); t.onUpdate = () => { t.source.data = null; t.onUpdate = null; }; t.needsUpdate = true; return t; }      // once the graphics chip has it, the copy in memory can go
  async function load(tick = () => { }, when = pick.time) {
    let max = 4096; try { max = document.createElement('canvas').getContext('webgl2').getParameter(3379); } catch (e) { } const s = Math.min(window.AYUN_REAL ? 4096 : size.sky, max), time = when;
    const jobs = [['sky', `${time}_${s}`, { generateMipmaps: false, minFilter: T.LinearFilter, wrapT: T.ClampToEdgeWrapping, colorSpace: T.SRGBColorSpace, anisotropy: 1 }]]; if (!tex.leaf) jobs.push(...['mown', 'rough', 'sand', 'wild'].map(n => [n, `${n}_${size.ground}`]), ['leaf', `leaf_${size.leaf}`, { colorSpace: T.SRGBColorSpace, wrapS: T.ClampToEdgeWrapping, wrapT: T.ClampToEdgeWrapping }]);
    let n = 0; const got = await Promise.all(jobs.map(async ([k, f, o]) => { const t = await texture(f, o); tick(++n / jobs.length); return [k, t]; })); for (const [k, t] of got) { if (tex[k]) tex[k].dispose(); tex[k] = t; } on = true; held = time;
  }
  /* If a phone's browser runs out of memory it closes the page without a word. A note is kept while a hole is on screen, so a page that finds one knows, and starts with less */
  const RUN = 'truearc.run', note = v => { try { v ? localStorage.setItem(RUN, '1') : localStorage.removeItem(RUN); } catch (e) { } }; let fell = false, running = false; try { fell = touch && !!localStorage.getItem(RUN); } catch (e) { } note(false);
  const run = v => { if (v === running) return; running = v; if (touch) note(v && !document.hidden); }; addEventListener('pagehide', () => note(false)); document.addEventListener('visibilitychange', () => { if (touch && running) note(!document.hidden); });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(pick)); } catch (e) { } };
  if (fell && tv) pick.bare = VER || '1'; if (fell) { pick.safe = VER || ''; save(); }
  return { weak, load, texture, bytes, tex, level, auto, size, LEVELS, TIMES, get on() { return on; }, get held() { return held; }, get over() { return over; }, set over(v) { over = v; }, get time() { if (over) return over; const k = held || pick.time; return Worlds.light(k, TIMES[k]); }, get pick() { return pick; }, set(k, v) { pick[k] = v; save(); }, touch, tv, fell, run, get bare() { return tv && (fell || pick.bare === (VER || '1')); }, get safe() { return tv || touch && (fell || !!VER && pick.safe === VER); }, lite: level === 'light', ultra: level === 'ultra' };
})();
