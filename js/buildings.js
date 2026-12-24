/* Malaysian-style buildings on the real map outlines: a tiered-roof clubhouse, terrace houses, bungalows, shophouses, malls and condos.
   Original designs, drawn in code: no downloads. The whole town is one mesh with one material, so it costs a single draw call. */
const Buildings = (() => {
  const T = THREE;
  /* pictures for the walls and roofs, one layer each */
  const PLASTER = 0, WINDOW = 1, DOOR = 2, BALCONY = 3, FLAT = 4, GLASS = 5, TILES = 6, SLAB = 7, TIMBER = 8, METAL = 9, CLUB = 10, SHOP = 11, SHUTTER = 12, COUNT = 13;
  let art = null;
  function rng(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function paint(S) {
    const data = new Uint8Array(S * S * 4 * COUNT), R = rng(11), c = Object.assign(document.createElement('canvas'), { width: S, height: S }), g = c.getContext('2d', { willReadFrequently: true });
    let panes = [];
    const box = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x * S, y * S, w * S, h * S); };
    const glass = (x, y, w, h, a = '#5d7482', b = '#22303a') => { const q = g.createLinearGradient(0, y * S, 0, (y + h) * S); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(x * S, y * S, w * S, h * S); panes.push([x, y, w, h]); };
    const solid = (x, y, w, h, col) => { box(x, y, w, h, col); panes.push([x, y, w, h, 1]); };      // something in front of the glass
    const soft = (x, y, w, h, k) => { const q = g.createLinearGradient(0, y * S, 0, (y + h) * S); q.addColorStop(0, `rgba(20,18,14,${k})`); q.addColorStop(1, 'rgba(20,18,14,0)'); g.fillStyle = q; g.fillRect(x * S, y * S, w * S, h * S); };
    const stains = (n, k) => { for (let i = 0; i < n; i++) { const x = R() * S, y = R() * S, r = (.05 + R() * .16) * S; for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); q.addColorStop(0, `rgba(70,64,52,${k})`); q.addColorStop(1, 'rgba(70,64,52,0)'); g.fillStyle = q; g.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r); } } };
    const DRAW = {
      [PLASTER]() { stains(5, .035); },
      [WINDOW]() {                               // a framed window under a concrete hood, with a grille
        stains(3, .05); box(.17, .2, .66, .045, '#f4f2ec'); soft(.17, .245, .66, .16, .5); box(.21, .27, .58, .46, '#f6f4ef'); glass(.235, .295, .53, .41);
        for (const x of [.4, .585]) solid(x, .295, .018, .41, '#ece9e2'); for (const y of [.4, .5, .6]) solid(.235, y, .53, .007, '#8f918f'); box(.19, .73, .62, .03, '#d8d3c8'); soft(.2, .76, .6, .2, .13);
      },
      [DOOR]() {                                 // sliding doors behind a folding grille, as on a terrace house
        stains(3, .05); box(.08, .16, .84, .05, '#f4f2ec'); soft(.08, .21, .84, .2, .55); box(.11, .24, .78, .76, '#efece5'); glass(.14, .27, .72, .73, '#4d5c62', '#1b2226'); for (let x = .14; x < .86; x += .045) solid(x, .27, .008, .73, '#b9b6ae'); for (const x of [.31, .495, .68]) solid(x, .27, .02, .73, '#f0ede6'); solid(.14, .62, .72, .014, '#b9b6ae');
      },
      [BALCONY]() {                              // a deep balcony: slab, shade, glass door, railing
        box(0, 0, 1, 1, '#c9c6bf'); box(.04, .1, .92, .9, '#6f6d68'); soft(.04, .1, .92, .5, .75); glass(.12, .2, .54, .8, '#54656f', '#26323a'); solid(.375, .2, .02, .8, '#d9d6cf'); box(.7, .3, .2, .3, '#e4e1da'); glass(.72, .32, .16, .26);
        for (let x = .04; x < .96; x += .04) solid(x, .66, .01, .34, '#e2dfd8'); solid(.04, .645, .92, .022, '#f1eee7'); box(0, 0, 1, .1, '#f7f5f0'); soft(0, .09, 1, .03, .35); box(0, 0, .04, 1, '#f2efe8'); box(.96, 0, .04, 1, '#f2efe8');
      },
      [FLAT]() {                                 // flat windows and a ledge for the air conditioner
        stains(2, .05); box(0, .95, 1, .05, '#dedad1'); box(.1, .22, .46, .5, '#f5f3ee'); glass(.12, .245, .42, .45); solid(.32, .245, .018, .45, '#ece9e2'); solid(.12, .4, .42, .012, '#ece9e2'); box(.68, .3, .2, .28, '#f5f3ee'); glass(.695, .32, .17, .24); box(.66, .66, .26, .035, '#cfcac0'); box(.7, .7, .17, .15, '#d9d8d4'); g.fillStyle = '#8b8c8a'; g.beginPath(); g.arc(.77 * S, .775 * S, .055 * S, 0, 7); g.fill(); soft(.66, .87, .26, .08, .2); box(.08, .72, .5, .025, '#d3cec3'); soft(.1, .745, .46, .12, .13);
      },
      [GLASS]() { box(0, 0, 1, 1, '#8c979c'); glass(0, .02, 1, .66, '#6f8b99', '#34505f'); box(0, .68, 1, .32, '#dfe1df'); for (const x of [0, .25, .5, .75]) solid(x, 0, .014, 1, '#a8aeb0'); solid(0, .67, 1, .016, '#9da3a5'); soft(0, 0, 1, .1, .3); },
      [TILES]() {                                // curved clay tiles in staggered rows
        const n = 9, m = 12; for (let j = 0; j < n; j++) for (let i = -1; i <= m; i++) { const w = 1 / m, h = 1 / n, x = (i + (j % 2 ? .5 : 0)) * w, k = .84 + (Math.sin((i + (j % 2) * m + m) % m * 12.9 + j * 78.2) * 43758.5 % 1 + 1) % 1 * .16, q = g.createLinearGradient(x * S, 0, (x + w) * S, 0), v = a => `rgb(${255 * a * k | 0},${250 * a * k | 0},${244 * a * k | 0})`; q.addColorStop(0, v(.5)); q.addColorStop(.3, v(.95)); q.addColorStop(.6, v(1)); q.addColorStop(1, v(.52)); g.fillStyle = q; g.fillRect(x * S, j * h * S, w * S + 1, h * S + 1); }
        for (let j = 0; j < n; j++) { soft(0, j / n, 1, .035, .62); } stains(8, .13);
      },
      [SLAB]() { stains(16, .13); for (const k of [0, .5]) { box(k, 0, .006, 1, 'rgba(60,58,52,.35)'); box(0, k, 1, .006, 'rgba(60,58,52,.35)'); } },
      [TIMBER]() { for (let i = 0; i < 10; i++) { const k = 205 + R() * 50 | 0; box(i / 10, 0, .1, 1, `rgb(${k},${k - 5},${k - 12})`); for (let q = 0; q < 7; q++) box((i + .1 + R() * .7) / 10, 0, .004, 1, 'rgba(60,40,20,.16)'); box(i / 10, 0, .013, 1, 'rgba(22,12,4,.62)'); } },
      [METAL]() { for (let i = 0; i < 8; i++) { box(i / 8, 0, .125, 1, i % 2 ? '#f4f5f5' : '#eceded'); box(i / 8, 0, .016, 1, '#fff'); box(i / 8 + .016, 0, .02, 1, 'rgba(30,34,36,.42)'); } stains(5, .09); },
      [CLUB]() {                                 // tall glass doors in timber frames under a cut-out timber screen of our own pattern
        box(0, 0, 1, 1, '#4e3322'); glass(.05, .3, .9, .66, '#5f6f70', '#2a3432'); for (const x of [.265, .49, .715]) solid(x, .3, .028, .66, '#5a3b27'); solid(.05, .78, .9, .018, '#5a3b27'); box(.05, .06, .9, .2, '#1d1711');
        g.strokeStyle = '#a87845'; g.lineWidth = .011 * S; for (let i = 0; i < 9; i++) { const x = (.05 + (i + .5) * .1) * S, y = .16 * S, r = .085 * S; g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x + r * .15, y - r * .15, x + r * .6, y); g.quadraticCurveTo(x + r * .15, y + r * .15, x, y + r); g.quadraticCurveTo(x - r * .15, y + r * .15, x - r * .6, y); g.quadraticCurveTo(x - r * .15, y - r * .15, x, y - r); g.stroke(); g.beginPath(); g.arc(x, y, r * .2, 0, 7); g.stroke(); }
        box(0, .27, 1, .025, '#6d4a31'); box(0, 0, 1, .045, '#6d4a31'); soft(0, 0, 1, .3, .4);
      },
      [SHOP]() {                                 // the five-foot way: a shaded walkway behind pillars, one shop open, one shut
        box(0, 0, 1, 1, '#4a4640'); glass(.06, .36, .38, .6, '#606b6c', '#23292a'); solid(.24, .36, .012, .6, '#c9c5bc'); box(.56, .34, .38, .66, '#9ea3a3'); for (let y = .36; y < 1; y += .03) box(.56, y, .38, .01, '#747a7b'); soft(0, .2, 1, .45, .8); box(0, 0, 1, .2, '#f0ede5'); box(.05, .045, .4, .12, '#a83a2c'); box(.55, .045, .4, .12, '#2c6a60'); for (const x of [0, .5]) { box(x - .035, .2, .07, .8, '#f3f0e8'); box(x + .025, .2, .012, .8, '#a9a59b'); } box(.965, .2, .035, .8, '#f3f0e8');
      },
      [SHUTTER]() {                              // timber louvre shutters with a small arch, as on old shophouses
        stains(4, .08); for (const x0 of [.12, .56]) { box(x0 - .02, .2, .36, .6, '#fbf9f4'); glass(x0 + .1, .24, .12, .52, '#46545a', '#1e2628'); for (const x of [x0, x0 + .22]) { solid(x, .24, .1, .52, '#47705f'); for (let y = .26; y < .75; y += .026) solid(x + .012, y, .076, .009, '#2c4a3e'); } g.fillStyle = '#fbf9f4'; g.beginPath(); g.ellipse((x0 + .16) * S, .2 * S, .18 * S, .07 * S, 0, Math.PI, 0); g.fill(); box(x0 - .03, .79, .38, .025, '#d8d2c5'); soft(x0 - .02, .815, .36, .13, .15); } box(0, 0, 1, .04, '#efebe2'); soft(0, .04, 1, .03, .3);
      }
    };
    for (let k = 0; k < COUNT; k++) {
      panes = []; g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); DRAW[k](); const d = g.getImageData(0, 0, S, S).data, o = k * S * S * 4;
      for (let i = 0; i < d.length; i += 4) { const q = k === GLASS || k === CLUB ? 1 : (R() - .5) * 9 + 1; data[o + i] = Math.max(0, Math.min(255, d[i] + q)); data[o + i + 1] = Math.max(0, Math.min(255, d[i + 1] + q)); data[o + i + 2] = Math.max(0, Math.min(255, d[i + 2] + q)); data[o + i + 3] = 255; }
      for (const [x, y, w, h, back] of panes) for (let j = Math.max(0, Math.round(y * S)); j < Math.min(S, Math.round((y + h) * S)); j++) for (let i = Math.max(0, Math.round(x * S)); i < Math.min(S, Math.max(Math.round(x * S) + 1, Math.round((x + w) * S))); i++) data[o + (j * S + i) * 4 + 3] = back ? 255 : 0;      // see-through value = glass
    }
    const t = new T.DataArrayTexture(data, S, S, COUNT); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = S > 256 ? 8 : 4; t.needsUpdate = true; return t;
  }
  const GRAIN = `float h1(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
  /* glass shows the photographed sky above and dark trees below */
  const PANE = () => Real.on ? 'vec3 rw=(vec4(r+(n3(vAt*1.3)-.5)*.05,0.)*viewMatrix).xyz;float su=(atan(rw.x,-rw.z)-atan(uSun.x,-uSun.z))/6.2831853+uSk.x;vec3 sp=textureLod(uSkyP,vec2(su,1.-min(acos(clamp(abs(rw.y)+.02,-1.,1.))/3.14159265/.53125,.985)),0.).rgb;sk=mix(vec3(.05,.075,.03),sp/(1.12-sp)*uSk.y,smoothstep(.0,.16,rw.y+.05*n3(vAt*.7)));f=.2+.8*f;' : '';
  function material(o) {
    art = art || paint(o.lite ? 256 : 512); const m = new T.MeshLambertMaterial({ vertexColors: true }), sky = new T.Color(...(o.evening ? [1.15, .74, .46] : [.62, .8, 1.02]));
    m.onBeforeCompile = s => {
      s.uniforms.uArt = { value: art }; if (Real.on) { s.uniforms.uSkyP = { value: Real.tex.sky }; s.uniforms.uSk = { value: new T.Vector4(Real.time.at, Real.time.gain, 0, 0) }; s.uniforms.uSun = { value: Effects.SUN }; } s.uniforms.uSky = { value: sky }; s.uniforms.uDusk = { value: o.evening ? 1 : 0 };
      s.vertexShader = 'attribute vec3 tile;varying vec3 vTile,vAt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTile=tile;vAt=position;');
      s.fragmentShader = (Real.on ? '#ifndef USE_FOG\nuniform vec3 uSun;\n#endif\nuniform sampler2D uSkyP;uniform vec4 uSk;\n' : '') + GRAIN + 'varying vec3 vTile,vAt;uniform highp sampler2DArray uArt;uniform vec3 uSky;uniform float uDusk;float pane=0.;\n' + s.fragmentShader
        .replace('#include <map_fragment>', 'vec4 art=texture(uArt,vec3(vTile.xy,floor(vTile.z+.5)));pane=1.-art.a;')
        .replace('#include <color_fragment>', `diffuseColor.rgb*=art.rgb*mix(vColor.rgb,vec3(1.),pane);
          {float wall=1.-pane,big=n3(vAt*.33),fine=n3(vAt*5.),run=n3(vec3(vAt.x*2.6,vAt.y*.22,vAt.z*2.6));      // rain marks, damp and the grain of paint
          diffuseColor.rgb*=mix(1.,(.80+.26*big)*(.94+.12*fine),wall);diffuseColor.rgb*=mix(vec3(1.),vec3(.70,.67,.58),wall*.62*smoothstep(.56,.86,run));
          float r=h1(vec3(floor(vTile.xy),vTile.z*3.1)+.5),cu=step(.45,r)*step(.25,fract(vTile.x*.5+r));      // some windows have curtains
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.42,.38,.31),vec3(.30,.34,.37),fract(r*5.))*(.72+.28*sin(vTile.x*70.)),pane*cu*.55);diffuseColor.rgb*=mix(1.,.55,pane);}`)
        .replace('#include <opaque_fragment>', `if(pane>.02){vec3 V=normalize(vViewPosition),r=reflect(-V,normal);float up=(vec4(r,0.)*viewMatrix).y,f=.1+.9*pow(1.-max(dot(V,normal),0.),4.);
          vec3 sk=uSky*mix(.28,1.,smoothstep(-.12,.4,up));${PANE()}outgoingLight=mix(outgoingLight,sk,pane*min(f,.88));
          vec2 id=floor(vTile.xy);float h=fract(sin(dot(id,vec2(127.1,311.7))+vTile.z*7.3)*43758.55);outgoingLight+=pane*uDusk*step(.72,h)*vec3(.82,.4,.13)*(.3+.4*fract(h*17.));}
          #include <opaque_fragment>`);
    }; m.customProgramCacheKey = () => 'buildings'; return m;
  }

  /* ---------- shapes ---------- */
  const area = p => { let a = 0; for (let i = 0, n = p.length; i < n; i += 2) a += p[i] * p[(i + 3) % n] - p[(i + 2) % n] * p[i + 1]; return a / 2; };
  function frame(p) {                            // the tightest rectangle round an outline
    let best = null; const n = p.length; for (let i = 0; i < n; i += 2) {
      let ux = p[(i + 2) % n] - p[i], uz = p[(i + 3) % n] - p[i + 1]; const l = Math.hypot(ux, uz); if (l < .5) continue; ux /= l; uz /= l; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
      for (let k = 0; k < n; k += 2) { const a = p[k] * ux + p[k + 1] * uz, b = -p[k] * uz + p[k + 1] * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
      const s = (a1 - a0) * (b1 - b0); if (!best || s < best.s) best = { s, ux, uz, a: (a1 - a0) / 2, b: (b1 - b0) / 2, ca: (a0 + a1) / 2, cb: (b0 + b1) / 2 };
    }
    if (!best) return null; const f = best, x = f.ca * f.ux - f.cb * f.uz, z = f.ca * f.uz + f.cb * f.ux; if (f.b > f.a) { [f.a, f.b] = [f.b, f.a];[f.ux, f.uz] = [-f.uz, f.ux]; }
    return { x, z, ux: f.ux, uz: f.uz, a: f.a, b: f.b, fill: Math.abs(area(p)) / (f.s || 1) };
  }
  /* which building plays the clubhouse: a good-sized, plain one close to where a nine starts and ends */
  function club(raw) {
    if (raw.clubhouse !== undefined) return raw.clubhouse; let best = null, bs = 330; const at = []; raw.holes.forEach((h, i) => { if (i % 9 === 0) at.push([h.path[0], 1]); if (i % 9 === 8) at.push([h.path[h.path.length - 1], 1]); });
    for (const b of raw.bld) { const s = Math.abs(area(b.p)); if (s < 420 || s > 6000 || b.h > 16) continue; const f = frame(b.p); if (!f || f.fill < .8 || f.b < 8 || f.b > 34 || f.a > 62) continue; const d = at.map(([q]) => Math.hypot(q[0] - f.x, q[1] - f.z)).sort((m, n) => m - n), k = d[0] * .7 + d[1] * .3 + Math.abs(s - 1900) * .012; if (k < bs) { bs = k; best = b; } }
    return raw.clubhouse = best;
  }

  /* list: [{h, p}] outlines in metres. o: ground(x,z), dist(x,z) to the line of play, club, front [x,z], lite, evening */
  function make(list, o) {
    const cols = new Map(), col = h => { let c = cols.get(h); if (!c) { const q = new T.Color(h); cols.set(h, c = [q.r * 255 | 0, q.g * 255 | 0, q.b * 255 | 0]); } return c; };
    let cap = 60000, n = 0, P = new Float32Array(cap * 3), N = new Int8Array(cap * 4), U = new Float32Array(cap * 3), C = new Uint8Array(cap * 4);
    const vert = (p, nx, ny, nz, u, v, l, c) => {
      if (n === cap) { cap *= 2; const g = (A, k) => { const b = new A.constructor(cap * k); b.set(A); return b; }; P = g(P, 3); N = g(N, 4); U = g(U, 3); C = g(C, 4); }
      P[n * 3] = p[0]; P[n * 3 + 1] = p[1]; P[n * 3 + 2] = p[2]; N[n * 4] = nx; N[n * 4 + 1] = ny; N[n * 4 + 2] = nz; U[n * 3] = u; U[n * 3 + 1] = v; U[n * 3 + 2] = l; C[n * 4] = c[0]; C[n * 4 + 1] = c[1]; C[n * 4 + 2] = c[2]; C[n * 4 + 3] = 255; n++;
    };
    /* a flat piece with 3 or 4 corners, turned to face the way (hx,hy,hz) points */
    const face = (q, uv, l, c, hx, hy, hz) => {
      const a = q[0], b = q[1], d = q[2], e = q[3] || d, x1 = d[0] - a[0], y1 = d[1] - a[1], z1 = d[2] - a[2], x2 = e[0] - b[0], y2 = e[1] - b[1], z2 = e[2] - b[2]; let nx, ny, nz;
      if (q[3]) { nx = y1 * z2 - z1 * y2; ny = z1 * x2 - x1 * z2; nz = x1 * y2 - y1 * x2; } else { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2]; nx = y * z1 - z * y1; ny = z * x1 - x * z1; nz = x * y1 - y * x1; }
      const s = Math.hypot(nx, ny, nz); if (s < 1e-4) return; const f = nx * hx + ny * hy + nz * hz < 0 ? -127 / s : 127 / s; nx *= f; ny *= f; nz *= f; const o3 = f < 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3], m = q[3] ? 6 : 3; for (let i = 0; i < m; i++) { const k = o3[i]; vert(q[k], nx, ny, nz, uv[k][0], uv[k][1], l, c); }
    };
    /* a wall between two points, with whole windows only */
    const wall = (ax, az, bx, bz, y0, y1, l, w, h, c, hx, hz, seed = 0) => {
      const len = Math.hypot(bx - ax, bz - az); if (len < .05 || y1 - y0 < .05) return; if (l !== PLASTER && l !== TIMBER && len < w * .55) { l = PLASTER; w = h = 4; } const exact = l === PLASTER || l === TIMBER || l === SLAB || l === METAL, u = exact ? len / w : Math.max(1, Math.round(len / w)), v = exact ? (y1 - y0) / h : Math.max(1, Math.round((y1 - y0) / h));
      face([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], [[seed, v], [seed + u, v], [seed + u, 0], [seed, 0]], l, c, hx, 0, hz);
    };
    const kit = f => {                           // the same shapes, in a building's own directions
      const at = (a, b, y) => [f.x + a * f.ux - b * f.uz, y, f.z + a * f.uz + b * f.ux], dir = (a, b) => [a * f.ux - b * f.uz, a * f.uz + b * f.ux];
      const side = (a0, b0, a1, b1, y0, y1, l, w, h, c, ha, hb, s) => { const p = at(a0, b0, 0), q = at(a1, b1, 0), d = dir(ha, hb); wall(p[0], p[2], q[0], q[2], y0, y1, l, w, h, c, d[0], d[1], s); };
      const top = (a0, b0, a1, b1, y, l, w, c, up = 1) => face([at(a0, b0, y), at(a1, b0, y), at(a1, b1, y), at(a0, b1, y)], [[a0 / w, b0 / w], [a1 / w, b0 / w], [a1 / w, b1 / w], [a0 / w, b1 / w]], l, c, 0, up, 0);
      const box = (a0, b0, a1, b1, y0, y1, l, w, h, c, o = {}) => { side(a0, b0, a1, b0, y0, y1, l, w, h, c, 0, -1, o.seed); side(a0, b1, a1, b1, y0, y1, l, w, h, c, 0, 1, o.seed); side(a0, b0, a0, b1, y0, y1, l, w, h, c, -1, 0, o.seed); side(a1, b0, a1, b1, y0, y1, l, w, h, c, 1, 0, o.seed); if (!o.open) top(a0, b0, a1, b1, y1, o.top == null ? PLASTER : o.top, 4, o.tc || c); if (o.under) top(a0, b0, a1, b1, y0, PLASTER, 4, o.uc || c, -1); };
      const slope = (q, w, l, c, ha, hb) => { const d = dir(ha, hb), run = (m, k) => Math.hypot(q[m][0] - q[k][0], q[m][1] - q[k][1], q[m][2] - q[k][2]), e = run(0, 1), rise = q.length > 3 ? Math.hypot((q[2][0] + q[3][0] - q[0][0] - q[1][0]) / 2, q[2][1] - q[0][1], (q[2][2] + q[3][2] - q[0][2] - q[1][2]) / 2) : Math.hypot(q[2][0] - (q[0][0] + q[1][0]) / 2, q[2][1] - q[0][1], q[2][2] - (q[0][2] + q[1][2]) / 2), t = q.length > 3 ? run(2, 3) : 0, m = (e - t) / 2; face(q, q.length > 3 ? [[0, 0], [e / w, 0], [(e - m) / w, -rise / w], [m / w, -rise / w]] : [[0, 0], [e / w, 0], [e / 2 / w, -rise / w]], l, c, d[0], 1.2, d[1]); };
      /* a roof whose four sides all lean in, from one rectangle up to a smaller one */
      const lean = (ca, cb, a0, b0, y0, a1, b1, y1, l, c) => { const e = [at(ca - a0, cb - b0, y0), at(ca + a0, cb - b0, y0), at(ca + a0, cb + b0, y0), at(ca - a0, cb + b0, y0)], i = [at(ca - a1, cb - b1, y1), at(ca + a1, cb - b1, y1), at(ca + a1, cb + b1, y1), at(ca - a1, cb + b1, y1)], w = l === METAL ? 4 : 3;
        const put = (m, k, ha, hb) => slope(Math.hypot(i[m][0] - i[k][0], i[m][2] - i[k][2]) < .02 ? [e[m], e[k], i[k]] : [e[m], e[k], i[k], i[m]], w, l, c, ha, hb); put(0, 1, 0, -1); put(1, 2, 1, 0); put(2, 3, 0, 1); put(3, 0, -1, 0); };
      const eaves = (ca, cb, a, b, y, c, deep = .22) => { box(ca - a, cb - b, ca + a, cb + b, y - deep, y + .02, PLASTER, 4, 4, c, { open: true, under: true, uc: col('#9b958a') }); };
      /* hipped, or gabled when gable is set */
      const pitched = (ca, cb, a, b, y, rise, over, l, c, wc, gable, trim) => {
        const A = a + (gable ? over * .6 : over), B = b + over, r = Math.max(0, gable ? A : A - B * .95), lo = y - (gable || !trim ? 0 : 0), t = y + rise, w = l === METAL ? 4 : 3; if (trim) eaves(ca, cb, A, B, lo, trim);
        if (!gable) return lean(ca, cb, A, B, lo, r, 0, t, l, c), t;
        for (const s of [-1, 1]) { slope([at(ca - A, cb + s * B, lo), at(ca + A, cb + s * B, lo), at(ca + r, cb, t), at(ca - r, cb, t)], w, l, c, 0, s); const d = dir(s, 0), g = ca + s * a; face([at(g, cb - b, lo), at(g, cb + b, lo), at(g, cb, t - .12)], [[0, 0], [b / 2, 0], [b / 4, -rise / 4]], PLASTER, wc, d[0], 0, d[1]); } return t;
      };
      return { at, side, top, box, lean, eaves, pitched, slope, dir };
    };
    const WHITE = col('#f1ede4'), TRIM = col('#e9e4d8'), STONE = col('#a59d8f'), DARK = col('#4a2f1e'), GREY = col('#bdb9b0');
    const HOUSE = ['#f3ede0', '#efe2c8', '#f4f1ea', '#ecd9c2', '#e3e6df', '#f1dcc9', '#e9e2d2'].map(col), CLAY = ['#a56a50', '#94604b', '#8a5f50', '#75584e', '#66625f'].map(col), OLD = ['#efe0bd', '#cfe0d6', '#f0d3c0', '#d6dfe8', '#f3ecdc', '#e8cf9d'].map(col), TIN = ['#8f5a4a', '#6f8794', '#b9bfc0', '#5f7f70'].map(col), PAINT = ['#e8c9a4', '#c9d3cf', '#d9b79f', '#b9c4cc', '#d8cfb8'].map(col);

    function clubhouse(f, y, lo, near) {
      const K = kit(f), CREAM = col('#f3ead6'), ROOF = col('#8c5a44'), WOOD = col('#7a4c2e'), a = f.a, b = f.b, s = o.front ? Math.sign((o.front[0] - f.x) * -f.uz + (o.front[1] - f.z) * f.ux) || 1 : 1, floor = y + .5, up = floor + 4.1, eave = up + 3.7, deep = Math.min(3.6, b * .28);
      K.box(-a, -b, a, b, lo - 1.5, floor, PLASTER, 4, 4, STONE, { top: SLAB, tc: col('#cfc3ae') });
      K.box(-a + deep, -b + deep, a - deep, b - deep, floor, up, CLUB, 4.2, 4.1, WHITE, { open: true, seed: 3 });
      K.box(-a + deep, -b + deep, a - deep, b - deep, up, eave + .4, SHUTTER, 4.4, 3.9, CREAM, { open: true, seed: 9 });
      K.box(-a, -b, a, b, up - .36, up, PLASTER, 4, 4, CREAM, { top: TIMBER, tc: WOOD, under: true, uc: col('#b9a583') });
      // pillars and a railing all the way round the veranda
      const pil = (p, q, w = .26, t = eave) => { K.box(p - w, q - w, p + w, q + w, floor, up - .36, PLASTER, 4, 4, CREAM, { open: true }); K.box(p - w * .7, q - w * .7, p + w * .7, q + w * .7, up, t, TIMBER, 3, 3, WOOD, { open: true }); if (near) K.box(p - w * 1.4, q - w * 1.4, p + w * 1.4, q + w * 1.4, floor, floor + .45, PLASTER, 4, 4, STONE); };
      const na = Math.max(2, Math.round(2 * a / 5.2)), nb = Math.max(2, Math.round(2 * b / 5.2)), ea = a - .35, eb = b - .35; for (let i = 0; i <= na; i++) for (const q of [-eb, eb]) pil(-ea + 2 * ea * i / na, q); for (let i = 1; i < nb; i++) for (const q of [-ea, ea]) pil(q, -eb + 2 * eb * i / nb);
      if (near) for (const [t, k] of [[1.02, .05], [.55, .025], [.2, .025]]) for (const q of [-1, 1]) { K.box(-ea, q * eb - k, ea, q * eb + k, up + t - k, up + t + k, TIMBER, 3, 3, WOOD); K.box(q * ea - k, -eb, q * ea + k, eb, up + t - k, up + t + k, TIMBER, 3, 3, WOOD); }
      // lower roof, a band of light, then a second roof with small gables and crossed boards at its ends
      const over = 1.3, A = a + over, B = b + over, inn = Math.min(B * .46, 10), y1 = eave + inn * .6; K.eaves(0, 0, A, B, eave, WOOD, .3); K.lean(0, 0, A, B, eave, A - inn, B - inn, y1, TILES, ROOF); const la = A - inn - .5, lb = B - inn - .5, y2 = y1 + 1.35; K.box(-la, -lb, la, lb, y1 - .6, y2, CLUB, 4, 1.95, WHITE, { open: true, seed: 21 });
      const bays = Math.max(1, Math.min(3, Math.round(la / (lb * 1.7)))), w = la / bays; for (let i = 0; i < bays; i++) {
        const c = -la + w * (2 * i + 1), g = i % 2 === 0 || bays === 2 ? 1 : 1, p = w + (bays > 1 ? 0 : 1.1), q = lb + 1.1, cut = q * .5, m = y2 + cut * .68, t = m + Math.min((q - cut) * .86, 7.5), r = p - cut; K.eaves(c, 0, p, q, y2, WOOD, .26); K.lean(c, 0, p, q, y2, r, q - cut, m, TILES, ROOF);
        for (const e of [-1, 1]) { K.slope([K.at(c - r - .5, e * (q - cut + .12), m - .1), K.at(c + r + .5, e * (q - cut + .12), m - .1), K.at(c + r + .5, 0, t), K.at(c - r - .5, 0, t)], 3, TILES, ROOF, 0, e); const d = K.dir(e, 0); face([K.at(c + e * r, -(q - cut), m - .1), K.at(c + e * r, q - cut, m - .1), K.at(c + e * r, 0, t - .1)], [[0, 0], [2, 0], [1, -1]], TIMBER, WOOD, d[0], 0, d[1]);
          const x = c + e * (r + .55), ln = q - cut + .12, sl = (t - m + .1) / ln; for (const v of [-1, 1]) { const z0 = v * ln, z1 = -v * 1.0, h0 = m - .1, h1 = t + sl * .95; for (const w2 of [-.07, .07]) { const n2 = K.dir(w2, 0); face([K.at(x + w2, z0, h0 - .12), K.at(x + w2, z1, h1 - .05), K.at(x + w2, z1, h1 + .3), K.at(x + w2, z0, h0 + .28)], [[0, 0], [1, 0], [1, 1], [0, 1]], PLASTER, col('#e7d3a6'), n2[0], 0, n2[1]); } } }
        K.box(c - r - .5, -.16, c + r + .5, .16, t - .1, t + .2, PLASTER, 4, 4, col('#7a4c3a'));
      }
      // the entrance: a gabled porch facing the course
      const pw = Math.min(7.5, a * .34), z0 = s * (b + 1.55), back = s * (b - inn), ph = pw * .82, py = eave + .25; for (const e of [-1, 1]) { K.slope([K.at(e * (pw + 1), z0, py - .55), K.at(e * (pw + 1), back - s * 2, py - .55), K.at(0, back - s * 2, py + ph), K.at(0, z0, py + ph)], 3, TILES, ROOF, e, 0); const d = K.dir(0, s); face([K.at(e * (pw + 1.05), z0 + s * .06, py - .85), K.at(-e * .9, z0 + s * .06, py + ph + .55), K.at(-e * .9, z0 + s * .06, py + ph + .95), K.at(e * (pw + 1.05), z0 + s * .06, py - .4)], [[0, 0], [1, 0], [1, 1], [0, 1]], PLASTER, col('#e7d3a6'), d[0], 0, d[1]); }
      { const d = K.dir(0, s), g = s * (b + .6); face([K.at(-pw - .2, g, py - .5), K.at(pw + .2, g, py - .5), K.at(0, g, py + ph - .35)], [[0, 0], [2 * pw / 3, 0], [pw / 3, -ph / 3]], TIMBER, WOOD, d[0], 0, d[1]); K.box(-pw - .2, g - .12, pw + .2, g + .12, py - .85, py - .45, PLASTER, 4, 4, CREAM, { under: true }); face([K.at(-pw * .42, g + s * .05, py), K.at(pw * .42, g + s * .05, py), K.at(0, g + s * .05, py + ph * .52)], [[0, .26], [2, .26], [1, .06]], CLUB, WHITE, d[0], 0, d[1]); }
      for (const e of [-1, -.36, .36, 1]) { const x = e * pw, z = s * (b + .3); K.box(x - .36, z - .36, x + .36, z + .36, floor - 2, py - .5, PLASTER, 4, 4, CREAM, { open: true }); }
      if (near) for (let i = 0; i < 3; i++) K.box(-pw * .8, Math.min(s * b, s * (b + .5 + .45 * (2 - i))), pw * .8, Math.max(s * b, s * (b + .5 + .45 * (2 - i))), y - 1.5, floor - .16 * (2 - i) - .02, PLASTER, 4, 4, STONE, { top: SLAB, tc: col('#cfc3ae') });
    }
    function terrace(f, y, h, R, near) {         // a row of link houses: shared roof, party walls, a porch each
      const K = kit(f), c = HOUSE[R() * 7 | 0], r = CLAY[R() * 5 | 0], s = R() < .5 ? 1 : -1, top = y + Math.min(h, 7) * .94, mid = y + (top - y) / 2, seed = R() * 90 | 0, u = Math.max(1, Math.round(2 * f.a / 7)), w = 2 * f.a / u, { a, b } = f;
      K.box(-a, -b, a, b, mid, top, WINDOW, w / 2 > 4.6 ? w / 3 : w / 2, 3.3, c, { open: true, seed }); K.box(-a, -b, a, b, y, mid, DOOR, w / 2, 3.3, c, { open: true, seed }); const ridge = K.pitched(0, 0, a, b, top, Math.min(4, b * .55), .7, TILES, r, c, true, near ? TRIM : null);
      if (near) for (let i = 0; i <= u; i++) { const x = -a + w * i; if (i && i < u) { const e = ridge - top; for (const q of [-1, 1]) { const m = [K.at(x - .12, q * (b + .72), top + .1), K.at(x + .12, q * (b + .72), top + .1), K.at(x + .12, 0, ridge + .32), K.at(x - .12, 0, ridge + .32)]; face(m, [[0, 0], [.1, 0], [.1, 1], [0, 1]], PLASTER, WHITE, 0, 1, 0); } } if (i < u) { const g0 = s * b, g1 = s * (b + 2.6); K.slope([K.at(x + .3, g1, mid - .25), K.at(x + w - .3, g1, mid - .25), K.at(x + w - .3, g0, mid + .75), K.at(x + .3, g0, mid + .75)], 3, TILES, r, 0, s); for (const q of [.5, w - .5]) K.box(x + q - .14, g1 - s * .3 - .14, x + q + .14, g1 - s * .3 + .14, y - 1.5, mid - .2, PLASTER, 4, 4, WHITE, { open: true }); K.box(x + .3, Math.min(g1 - .06, g1 + .06), x + w - .3, Math.max(g1 - .06, g1 + .06), mid - .5, mid - .24, PLASTER, 4, 4, WHITE, { under: true }); } }
      if (near) for (let i = 0; i < u; i++) if (R() < .5) { const x = -a + w * (i + .5); K.box(x - .6, -s * b * .5 - .6, x + .6, -s * b * .5 + .6, top + .6, top + b * .28 + 1.3, PLASTER, 4, 4, GREY); }
    }
    function bungalow(f, y, h, R, near) {
      const K = kit(f), c = HOUSE[R() * 7 | 0], r = CLAY[R() * 5 | 0], top = y + Math.min(h, 7) * .92, mid = y + (top - y) / 2, seed = R() * 90 | 0, { a, b } = f, s = R() < .5 ? 1 : -1, small = 4 * a * b < 75, base = small ? y : mid;
      if (!small) K.box(-a, -b, a, b, y, mid, DOOR, 4, 3.3, c, { open: true, seed }); const t = small ? y + 3.3 : top; K.box(-a, -b, a, b, base, t, WINDOW, 3.7, 3.3, c, { open: true, seed }); const gable = R() < .3; K.pitched(0, 0, a, b, t, Math.min(4.2, b * .62), .95, TILES, r, c, gable, near ? TRIM : null);
      if (near && !small && b > 4) {             // a wing with its own roof, and a porch slab
        const g = s * b, w = Math.min(3.2, a * .42), x = (R() < .5 ? -1 : 1) * (a - w - .4), e = g + s * 1.5; K.box(x - w, Math.min(g, e), x + w, Math.max(g, e), y - 1, t, WINDOW, 3.2, 3.4, c, { open: true, seed: seed + 5 }); const ry = w * .66; for (const q of [-1, 1]) K.slope([K.at(x + q * (w + .7), e + s * .7, t), K.at(x + q * (w + .7), 0, t), K.at(x, 0, t + ry), K.at(x, e + s * .7, t + ry)], 3, TILES, r, q, 0); const d = K.dir(0, s); face([K.at(x - w - .2, e, t), K.at(x + w + .2, e, t), K.at(x, e, t + ry - .1)], [[0, 0], [1, 0], [.5, -.5]], PLASTER, c, d[0], 0, d[1]);
        const pa = -Math.sign(x) * a, p0 = Math.min(pa, x - Math.sign(x) * (w + .2)), p1 = Math.max(pa, x - Math.sign(x) * (w + .2)); if (p1 - p0 > 2.5) { K.box(p0, Math.min(g, g + s * 3), p1, Math.max(g, g + s * 3), mid - .2, mid + .1, PLASTER, 4, 4, WHITE, { under: true, top: SLAB }); for (const q of [p0 + .3, p1 - .3]) K.box(q - .15, g + s * 2.7 - .15, q + .15, g + s * 2.7 + .15, y - 1.5, mid - .2, PLASTER, 4, 4, WHITE, { open: true }); }
      }
    }
    function shops(f, y, h, R, near) {           // a shophouse row: each lot its own colour, arcade below, shutters above
      const K = kit(f), { a, b } = f, u = Math.max(1, Math.round(2 * a / 7)), w = 2 * a / u, g = y + 4, top = y + h, seed = R() * 90 | 0, old = R() < .6, roof = R() < .6, r = CLAY[R() * 3 | 0]; let last = -1;
      for (let i = 0; i < u; i++) { let k = R() * 6 | 0; if (k === last) k = (k + 1) % 6; last = k; const c = OLD[k], x = -a + w * i; for (const q of [-1, 1]) { K.side(x, q * b, x + w, q * b, y, g, SHOP, w, 4, WHITE, 0, q, seed + i * 3); K.side(x, q * b, x + w, q * b, g, top, old ? SHUTTER : FLAT, w / 2, (h - 4) / Math.max(1, Math.round((h - 4) / 3.4)), c, 0, q, seed + i * 3); if (near) { K.box(x + .1, q > 0 ? b : -b - .35, x + w - .1, q > 0 ? b + .35 : -b, g - .1, g + .25, PLASTER, 4, 4, c, { under: true }); if (!roof) K.box(x + w * .2, q * b - .15, x + w * .8, q * b + .15, top, top + 1.5, PLASTER, 4, 4, c); } } }
      for (const q of [-1, 1]) K.side(q * a, -b, q * a, b, y, top, PLASTER, 4, 4, OLD[last], q, 0); if (roof) { K.pitched(0, 0, a, b, top, Math.min(3.8, b * .42), .6, TILES, r, OLD[last], true, near ? TRIM : null); } else { parapet(f, top, WHITE, near); }
    }
    function parapet(f, y, c, near) { const K = kit(f), { a, b } = f; K.top(-a, -b, a, b, y, SLAB, 8, GREY); const w = .22, t = y + .9; for (const q of [-1, 1]) { K.box(-a, q > 0 ? b - w : -b, a, q > 0 ? b : -b + w, y - .1, t, PLASTER, 4, 4, c); K.box(q > 0 ? a - w : -a, -b, q > 0 ? a : -a + w, b, y - .1, t, PLASTER, 4, 4, c); } if (a > 6 && b > 4) { K.box(-a * .22, -b * .3, a * .12, b * .25, y, y + 2.7, PLASTER, 4, 4, c, { top: SLAB }); if (near) for (const x of [.4, .62]) K.box(a * x - 1, -1, a * x + 1, 1, y + .4, y + 2.1, METAL, 4, 4, GREY); } }
    function hall(f, y, h, R, near) {            // school, hall, factory or mall
      const K = kit(f), { a, b } = f, top = y + h, c = PAINT[R() * 5 | 0], seed = R() * 90 | 0, big = b > 21, l = big ? GLASS : R() < .5 ? FLAT : WINDOW; K.box(-a, -b, a, b, y, y + Math.min(h, 4), big ? SHOP : DOOR, big ? 7 : 4, Math.min(h, 4), WHITE, { open: true, seed }); if (h > 4.5) K.box(-a, -b, a, b, y + 4, top, l, 4, (h - 4) / Math.max(1, Math.round((h - 4) / 3.4)), c, { open: true, seed });
      if (!big) K.pitched(0, 0, a, b, top, Math.min(5, b * .36), 1, R() < .5 ? TILES : METAL, R() < .5 ? CLAY[R() * 3 | 0] : TIN[R() * 4 | 0], c, R() < .5, near ? TRIM : null); else { parapet(f, top, c, near); if (a > 24) { const w = Math.min(9, a * .2); for (const q of [-1, 1]) K.box(-w, q > 0 ? b : -b - .7, w, q > 0 ? b + .7 : -b, y + 4, top + 2.4, PLASTER, 4, 4, CLAY[R() * 3 | 0], { under: true }); } }
    }
    function outline(b, p, y, R, near) {         // any other shape, and every tower
      const m = p.length / 2, sg = area(p) > 0 ? 1 : -1, top = y + b.h, tall = b.h >= 18, c = tall ? WHITE : HOUSE[R() * 7 | 0], accent = PAINT[R() * 5 | 0], seed = R() * 90 | 0, style = tall ? R() < .16 && b.h > 45 ? GLASS : BALCONY : b.h < 8 ? WINDOW : FLAT, fl = 3.25, pod = tall ? y + 6.5 : y; let X = 0, Z = 0;
      for (let i = 0; i < m; i++) { X += p[2 * i] / m; Z += p[2 * i + 1] / m; }
      const pts = []; for (let i = 0; i < m; i++) {
        const j = (i + 1) % m, ax = p[2 * i], az = p[2 * i + 1], bx = p[2 * j], bz = p[2 * j + 1], l = Math.hypot(bx - ax, bz - az); pts.push(new T.Vector2(ax, az)); if (l < .1) continue; const dx = (bx - ax) / l, dz = (bz - az) / l, nx = dz * sg, nz = -dx * sg, s = seed + i * 11;
        if (tall) { wall(ax, az, bx, bz, y, pod, SHOP, 6, 6.5, WHITE, nx, nz, s); const cap = top - Math.min(9.75, (top - pod) * .2), lay = style === GLASS ? GLASS : i % 2 ? FLAT : BALCONY; wall(ax, az, bx, bz, pod, cap, lay, 4.2, fl, c, nx, nz, s); wall(ax, az, bx, bz, cap, top, lay, 4.2, fl, accent, nx, nz, s + 5);
          if (near !== 0 && style !== GLASS && l > 11) { const k = Math.max(1, Math.floor(l / 9)), g = l / k; for (let q = 0; q < k; q++) { const u = g * (q + .5), e = 1.35, x0 = ax + dx * (u - 2.1), z0 = az + dz * (u - 2.1), x1 = ax + dx * (u + 2.1), z1 = az + dz * (u + 2.1), ox = nx * e, oz = nz * e, lift = top - 1.2; wall(x0 + ox, z0 + oz, x1 + ox, z1 + oz, pod, lift, BALCONY, 4.2, fl, accent, nx, nz, s + q * 3 + 40); wall(x0, z0, x0 + ox, z0 + oz, pod, lift, PLASTER, 4, 4, accent, -dx, -dz); wall(x1, z1, x1 + ox, z1 + oz, pod, lift, PLASTER, 4, 4, accent, dx, dz); face([[x0, lift, z0], [x1, lift, z1], [x1 + ox, lift, z1 + oz], [x0 + ox, lift, z0 + oz]], [[0, 0], [1, 0], [1, 1], [0, 1]], SLAB, WHITE, 0, 1, 0); } }
        } else { const n2 = Math.max(1, Math.round(b.h / fl)), f1 = y + b.h / n2; wall(ax, az, bx, bz, y, f1, b.h < 8 ? DOOR : SHOP, b.h < 8 ? 4 : 6, 3.3, c, nx, nz, s); if (n2 > 1) wall(ax, az, bx, bz, f1, top, style, 4, fl, c, nx, nz, s); }
      }
      const T_ = T.ShapeUtils.triangulateShape(pts, []), lid = (q, h, l, w, k) => T_.forEach(t => face(t.map(i => [q[i].x, h, q[i].y]), t.map(i => [q[i].x / w, q[i].y / w]), l, k, 0, 1, 0));
      if (!tall && m < 14) {                     // lean the roof in from every side, if the outline allows it
        const D = Math.min(3.2, Math.sqrt(Math.abs(area(p))) * .22), r = CLAY[R() * 5 | 0], q = [], e = []; let ok = true; for (let i = 0; i < m; i++) { const a = pts[(i + m - 1) % m], o_ = pts[i], d = pts[(i + 1) % m], l1 = Math.hypot(o_.x - a.x, o_.y - a.y) || 1, l2 = Math.hypot(d.x - o_.x, d.y - o_.y) || 1, n1x = -(o_.y - a.y) / l1 * sg, n1z = (o_.x - a.x) / l1 * sg, n2x = -(d.y - o_.y) / l2 * sg, n2z = (d.x - o_.x) / l2 * sg, k = 1 + n1x * n2x + n1z * n2z; if (k < .3) { ok = false; break; } const mx = (n1x + n2x) / k, mz = (n1z + n2z) / k; q.push(new T.Vector2(o_.x + mx * D, o_.y + mz * D)); e.push(new T.Vector2(o_.x - mx * .7, o_.y - mz * .7)); }
        for (let i = 0; ok && i < m; i++) { const j = (i + 1) % m; if ((q[j].x - q[i].x) * (pts[j].x - pts[i].x) + (q[j].y - q[i].y) * (pts[j].y - pts[i].y) <= 0) ok = false; }
        if (ok) { const hi = top + D * .6; for (let i = 0; i < m; i++) { const j = (i + 1) % m, l = Math.hypot(e[j].x - e[i].x, e[j].y - e[i].y), nx = (e[j].y - e[i].y) / l * sg, nz = -(e[j].x - e[i].x) / l * sg, w = Math.hypot(D + .7, D * .6 + .2); face([[e[i].x, top - .15, e[i].y], [e[j].x, top - .15, e[j].y], [q[j].x, hi, q[j].y], [q[i].x, hi, q[i].y]], [[0, 0], [l / 3, 0], [(l - D) / 3, -w / 3], [D / 3, -w / 3]], TILES, r, nx, 1.2, nz); } return lid(q, hi, TILES, 3, r); }
      }
      lid(pts, top, SLAB, 8, GREY); for (let i = 0; i < m; i++) { const j = (i + 1) % m, a = pts[i], e = pts[j], l = Math.hypot(e.x - a.x, e.y - a.y) || 1, nx = (e.y - a.y) / l * sg, nz = -(e.x - a.x) / l * sg; wall(a.x, a.y, e.x, e.y, top, top + 1.1, PLASTER, 4, 4, tall ? accent : c, nx, nz); wall(a.x, a.y, e.x, e.y, top, top + 1.1, PLASTER, 4, 4, c, -nx, -nz); }
      if (tall) { const f = frame(p); if (f && f.fill > .55) { const K = kit(f), a = f.a * .42, q = f.b * .42; K.box(-a, -q, a, q, top, top + 4.2, PLASTER, 4, 4, c, { top: SLAB }); K.box(-a - .8, -q - .8, a + .8, q + .8, top + 4.2, top + 4.6, PLASTER, 4, 4, accent, { under: true, top: SLAB }); K.box(-a * .4, -q * .4, a * .4, q * .4, top + 4.6, top + 6.8, TIMBER, 3, 3, GREY, { top: SLAB }); } }
    }

    const reach = o.lite ? 150 : 330;
    for (const b of list) {
      const p = b.p, f = b.f || (b.f = frame(p)); if (!f || f.b < .8) continue; const R = rng(Math.round(p[0] * 13 + p[1] * 7919)), d = o.dist(f.x, f.z), near = d < reach + (b.h > 18 ? 200 : 0);
      let lo = 1e9, hi = -1e9, mean = 0; for (let i = 0; i < p.length; i += 2) { const y = o.ground(p[i], p[i + 1]); lo = Math.min(lo, y); hi = Math.max(hi, y); mean += y * 2 / p.length; } const y = hi - lo < 2.5 ? hi : mean + .5;
      const box = f.fill > .87, s = 4 * f.a * f.b; if (box && b.h < 18) { if (b !== o.club) kit(f).box(-f.a, -f.b, f.a, f.b, lo - 1.5, y, PLASTER, 4, 4, STONE, { open: true }); } else { const sg = area(p) > 0 ? 1 : -1, m = p.length; for (let i = 0; i < m; i += 2) { const j = (i + 2) % m; wall(p[i], p[i + 1], p[j], p[j + 1], lo - 1.5, y, PLASTER, 4, 4, STONE, (p[j + 1] - p[i + 1]) * sg, -(p[j] - p[i]) * sg); } }
       if (b === o.club) clubhouse(f, y, lo, near); else if (!box || b.h >= 18) outline(b, p, y, R, near && !o.lite ? 1 : 0); else if (b.h < 8.5) { if (f.b > 11 || s > 700) hall(f, y, b.h, R, near); else if (f.a > 8.5 && f.a > f.b * 1.25) terrace(f, y, b.h, R, near); else bungalow(f, y, b.h, R, near); } else if (f.b < 11 && s < 1800 && f.a > f.b) shops(f, y, b.h, R, near); else hall(f, y, b.h, R, near);
    }
    const g = new T.BufferGeometry(), put = (k, A, s, q) => g.setAttribute(k, new T.BufferAttribute(A.slice(0, n * s), s, q)); put('position', P, 3); put('normal', N, 4, true); put('tile', U, 3); put('color', C, 4, true);
    const mesh = new T.Mesh(g, material(o)); mesh.receiveShadow = true; mesh.name = 'buildings'; return mesh;
  }
  return { make, club, frame };
})();
