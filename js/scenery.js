/* What the course is made of: leaves, bark, grass, water, sky and the golfer. Every texture is drawn here, nothing is downloaded. */
const Scenery = (() => {
  const T = THREE, LITE = Math.min(innerWidth, innerHeight) < 700, SUN = new T.Vector3(-.547, .678, -.492).normalize(), clock = { value: 0 };
  function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const NOISE = `float hh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*p.y*7.13+p.x*3.1);}
float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<${LITE ? 4 : 5};i++){s+=a*nn(p);p=mat2(1.62,1.18,-1.18,1.62)*p;a*=.5;}return s;}\n`;
  const SKY = `const vec3 SUN=vec3(${SUN.x.toFixed(4)},${SUN.y.toFixed(4)},${SUN.z.toFixed(4)});
vec3 air(vec3 d){float y=max(d.y,0.);vec3 c=mix(vec3(.50,.71,.88),vec3(.035,.17,.56),pow(smoothstep(0.,.6,y),.6));float k=max(dot(d,SUN),0.);return c+vec3(1.,.85,.6)*(pow(k,10.)*.16+pow(k,90.)*.3);}\n`;

  /* leaf atlas, 2 x 2 cells: broad leaves, palm frond, needles, and bark beside a grass tuft */
  let ATLAS;
  function atlas() {
    if (ATLAS) return ATLAS; const N = 512, H = N / 2, c = canvas(N, N), g = c.getContext('2d', { willReadFrequently: true }), R = rng(5);
    const grey = v => { v = Math.max(0, Math.min(255, v | 0)); return `rgb(${v},${v},${v})`; };
    const leaf = (x, y, l, w, a, v) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = grey(v); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(w, l * .45, 0, l); g.quadraticCurveTo(-w, l * .45, 0, 0); g.fill(); g.strokeStyle = grey(v + 26); g.lineWidth = .7; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, l * .9); g.stroke(); g.restore(); };
    for (let i = 0; i < 520; i++) { const q = i / 520, a = R() * 6.283, r = Math.sqrt(R()) * (102 - 8 * Math.sin(a * 5)) * (1 - q * .12), x = H / 2 + Math.cos(a) * r, y = H / 2 + Math.sin(a) * r; leaf(x, y, 15 + R() * 11, 6 + R() * 3, R() * 6.283, 105 + q * 90 + R() * 45); }
    g.save(); g.translate(H, 0); g.strokeStyle = grey(190); g.lineWidth = 5; g.beginPath(); g.moveTo(H / 2, H - 2); g.lineTo(H / 2, 6); g.stroke();
    for (let i = 0; i < 74; i++) { const y = H - 14 - i * 3.15, l = 108 * Math.sin(Math.PI * Math.min(1, .16 + i / 74 * .84)) ** .6 + 10; for (const s of [-1, 1]) leaf(H / 2, y, Math.min(l, 122), 4.6, s > 0 ? -Math.PI / 2 - .55 - R() * .1 : Math.PI / 2 + .55 + R() * .1, 130 + R() * 80); } g.restore();
    g.save(); g.translate(0, H); g.lineCap = 'round'; for (let i = 0; i < 1700; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * 84, x = H / 2 + Math.cos(a) * r, y = H / 2 + Math.sin(a) * r, b = a + (R() - .5) * 1.4, l = 14 + R() * 22; g.strokeStyle = grey(95 + i / 17 + R() * 50); g.lineWidth = 1.1 + R() * .7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l + 5); g.stroke(); } g.restore();
    g.save(); g.translate(H, H); g.fillStyle = grey(170); g.fillRect(0, 0, 64, H); for (let i = 0; i < 260; i++) { g.fillStyle = grey(95 + R() * 150); g.globalAlpha = .5; g.fillRect(R() * 62, R() * H, 1 + R() * 3, 10 + R() * 34); } g.globalAlpha = 1;
    for (let i = 0; i < 150; i++) { const x = 84 + R() * 156, l = 90 + R() * 150, b = (x - 162) * .45 + (R() - .5) * 40, v = 120 + R() * 120, gr = g.createLinearGradient(0, H, 0, H - l); gr.addColorStop(0, grey(v * .55)); gr.addColorStop(1, grey(v)); g.fillStyle = gr; g.beginPath(); g.moveTo(x - 2.4, H); g.quadraticCurveTo(x + b * .3 - 2, H - l * .6, Math.max(72, Math.min(254, x + b)), H - l); g.quadraticCurveTo(x + b * .3 + 2, H - l * .6, x + 2.4, H); g.fill(); } g.restore();
    // clear pixels keep a leaf grey, so edges never fade to black
    const d = g.getImageData(0, 0, N, N).data, o = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, j = ((N - 1 - y) * N + x) * 4, a = d[i + 3], v = a > 40 ? d[i] : 150; o[j] = o[j + 1] = o[j + 2] = v; o[j + 3] = a; }
    ATLAS = new T.DataTexture(o, N, N); ATLAS.colorSpace = T.SRGBColorSpace; ATLAS.generateMipmaps = true; ATLAS.minFilter = T.LinearMipmapLinearFilter; ATLAS.magFilter = T.LinearFilter; ATLAS.anisotropy = 4; ATLAS.needsUpdate = true; return ATLAS;
  }
  const CELL = { broad: [0, .5, .5, 1], palm: [.5, .5, 1, 1], needle: [0, 0, .5, .5], bark: [.51, .02, .61, .48], tuft: [.64, .003, .997, .5] };

  /* repeating close-up grass: red is mown turf, green is rough, blue is sand */
  let TURF;
  function turf() {
    if (TURF) return TURF; const N = 512, R = rng(11), px = new Uint8Array(N * N * 4), lay = n => {
      const c = canvas(N, N), g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = 'rgb(118,118,118)'; g.fillRect(0, 0, N, N); g.lineCap = 'round';
      const many = [9000, 5200, 7000][n]; for (let i = 0; i < many; i++) { const x = R() * N, y = R() * N, v = 60 + R() * 140 | 0; g.strokeStyle = g.fillStyle = `rgba(${v},${v},${v},${n === 2 ? .5 : .75})`; const a = n ? R() * 6.283 : -1.57 + (R() - .5) * 1.5, l = n ? 12 + R() * 20 : 5 + R() * 8, s = n === 2 ? 1 + R() * 1.6 : 0;
        for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { const X = x + ox, Y = y + oy; if (X < -40 || Y < -40 || X > N + 40 || Y > N + 40) continue; g.beginPath(); if (n === 2) { g.arc(X, Y, s, 0, 7); g.fill(); } else { g.lineWidth = n ? 2.4 : 1.5; g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); g.stroke(); } } }
      const d = g.getImageData(0, 0, N, N).data; let m = 0; for (let i = 0; i < d.length; i += 4) m += d[i]; m /= N * N; for (let i = 0; i < d.length; i += 4) px[i + n] = Math.max(0, Math.min(255, 128 + (d[i] - m) * 1.15)); };
    lay(0); lay(1); lay(2); for (let i = 3; i < px.length; i += 4) px[i] = 255;
    TURF = new T.DataTexture(px, N, N); TURF.wrapS = TURF.wrapT = T.RepeatWrapping; TURF.generateMipmaps = true; TURF.minFilter = T.LinearMipmapLinearFilter; TURF.magFilter = T.LinearFilter; TURF.anisotropy = 8; TURF.needsUpdate = true; return TURF;
  }
  function ground(mat, far) {
    mat.onBeforeCompile = sh => {
      sh.uniforms.uD = { value: turf() };
      sh.vertexShader = 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
      sh.fragmentShader = 'varying vec3 vW;uniform sampler2D uD;\n' + NOISE + sh.fragmentShader.replace('#include <map_fragment>', far ? `
        float dd=length(vW-cameraPosition),land=smoothstep(.2,1.5,vW.y+1.);float cn=nn(vW.xz*.05)*.5+nn(vW.xz*.021)*.5;
        diffuseColor.rgb*=mix(1.,.62+.8*cn,land);` : `
        float dd=length(vW-cameraPosition),near=1.-smoothstep(12.,90.,dd);
        vec2 wob=(vec2(nn(vW.xz*2.3),nn(vW.zx*2.3+9.))-.5)*.0009*near;
        vec4 mc=texture2D(map,vMapUv+wob);
        float sand=smoothstep(-.02,.05,mc.r-mc.g),rough=1.-smoothstep(.17,.24,mc.g+mc.r*.2),t=0.;
        vec3 d1=texture2D(uD,vW.xz*.62).rgb,d2=texture2D(uD,mat2(.8,-.6,.6,.8)*vW.xz*.13).rgb,d3=texture2D(uD,mat2(.6,.8,-.8,.6)*vW.xz*.027).rgb;
        vec3 d=(d1-.5)*(1.-smoothstep(5.,38.,dd))*.9+(d2-.5)*(1.-smoothstep(30.,160.,dd))*.75+(d3-.5)*.5;
        t=mix(mix(d.r*.75,d.g*1.35,rough),d.b*.42,sand);
        if(mc.b>mc.r*1.6)mc.rgb=vec3(.035,.085,.07);
        float big=nn(vW.xz*.045)*.6+nn(vW.xz*.17)*.4;
        mc.rgb*=1.+t; mc.rgb*=mix(mix(.92+.16*big,.72+.5*big,rough),1.,sand);
        mc.rgb=mix(mc.rgb,mc.rgb*vec3(1.22,1.06,.72),(1.-sand)*smoothstep(.5,.85,nn(vW.xz*.09+7.))*mix(.25,.7,rough));
        diffuseColor*=mc;`);
    }; mat.customProgramCacheKey = () => 'ground' + !!far; return mat;
  }

  /* ---------- trees made of leaf cards ---------- */
  function maker() {
    const P = [], N = [], U = [], C = [], c = new T.Color();
    const quad = (o, ax, ay, cell, nrm, col, bend = 0) => {     // o is the middle; ax and ay are half sides
      const v = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [o.x + ax.x * a + ay.x * b, o.y + ax.y * a + ay.y * b, o.z + ax.z * a + ay.z * b]), [u0, v0, u1, v1] = cell, uv = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
      for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...v[i]); U.push(...uv[i]); const n = nrm(v[i]); N.push(n.x, n.y, n.z); const k = col(v[i]); C.push(k.r, k.g, k.b); }
    };
    const limb = (a, b, r0, r1, dark, lite, n = 7) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), l = A.distanceTo(B), g = new T.CylinderGeometry(r1, r0, l, n, 1, true).toNonIndexed(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); g.applyQuaternion(q).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); const p = g.attributes.position, m = g.attributes.normal, u = g.attributes.uv, [u0, v0, u1, v1] = CELL.bark, D = new T.Color(dark), L = new T.Color(lite); for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(m.getX(i), m.getY(i), m.getZ(i)); U.push(u0 + (u1 - u0) * u.getX(i), v0 + (v1 - v0) * u.getY(i)); c.copy(D).lerp(L, u.getY(i)); C.push(c.r, c.g, c.b); } };
    const crown = (R, lobes, count, size, cell, lo, hi, y0, y1) => {
      const Lo = new T.Color(lo), Hi = new T.Color(hi), tot = lobes.reduce((s, l) => s + l[3] * l[3], 0), mid = new T.Vector3(...lobes.reduce((s, l) => [s[0] + l[0] / lobes.length, s[1] + l[1] / lobes.length, s[2] + l[2] / lobes.length], [0, 0, 0]));
      for (const [x, y, z, r, sy] of lobes) { const n = Math.max(7, Math.round(count * r * r / tot)), o = new T.Vector3(x, y, z); for (let i = 0; i < n; i++) {
        const h = 1 - 2 * (i + .5) / n, a = i * 2.399 + R(), s = Math.sqrt(1 - h * h), dir = new T.Vector3(Math.cos(a) * s, h, Math.sin(a) * s); if (h < -.55 && R() < .6) continue; const k = r * (.7 + R() * .28), p = new T.Vector3(x + dir.x * k, y + dir.y * k * sy, z + dir.z * k);
        const face = dir.clone().multiplyScalar(.9).add(new T.Vector3(R() - .5, R() - .5, R() - .5).multiplyScalar(1.5)).normalize(), ax = new T.Vector3(0, 1, 0).cross(face).normalize(), ay = face.clone().cross(ax), roll = R() * 6.283, sz = size * r * (.75 + R() * .5), X = ax.clone().multiplyScalar(Math.cos(roll) * sz).addScaledVector(ay, Math.sin(roll) * sz), Y = ax.multiplyScalar(-Math.sin(roll) * sz).addScaledVector(ay, Math.cos(roll) * sz);
        const jit = .82 + R() * .36; quad(p, X, Y, CELL[cell], v => new T.Vector3((v[0] - x) / r, (v[1] - y) / (r * sy) + .25, (v[2] - z) / r).normalize().add(new T.Vector3(v[0] - mid.x, (v[1] - mid.y) * 1.4, v[2] - mid.z).normalize().multiplyScalar(.7)).normalize(), v => { const t = Math.max(0, Math.min(1, (v[1] - y0) / (y1 - y0))), e = Math.min(1, Math.hypot((v[0] - x) / r, (v[1] - y) / (r * sy), (v[2] - z) / r)); return c.copy(Lo).lerp(Hi, t * .75 + .25 * e).multiplyScalar(jit * (.6 + .4 * e)); });
      } } };
    const done = () => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g; };
    return { quad, limb, crown, done };
  }
  const SPREAD = [5.6, 4.1, 3.2, 1.9, 1.5], TALL = [7.6, 7.2, 9.2, 6.4, .8];     // for the shadows painted under them
  function trees(lod) {                        // rain tree, angsana, palm, casuarina, shrub
    const out = [], near = !lod, n = (a, b) => near ? a : b, sz = near ? 1 : 1.75;
    { const m = maker(), R = rng(21); m.limb([0, -.4, 0], [.15, 2.8, 0], .46, .3, '#4a3b2c', '#75624b'); const L = [[0, 7.9, 0, 2.9, .5], [3.1, 6.9, 1, 2.3, .52], [-3, 7, -.9, 2.4, .5], [.6, 6.9, -3.1, 2.2, .52], [-.8, 7, 3, 2.2, .52]]; if (near) for (const l of L) m.limb([.15, 2.7, 0], [l[0] * .8, l[1] - .5, l[2] * .8], .2, .07, '#6a5842', '#5c4c38', 5); m.crown(R, L, n(100, 20), .44 * sz, 'broad', '#365a1c', '#a3bf55', 5.4, 9.4); out.push(m.done()); }
    { const m = maker(), R = rng(22); m.limb([0, -.4, 0], [0, 3.6, 0], .32, .2, '#453829', '#6b5a45'); const L = [[0, 7.7, 0, 2.5, .95], [1.7, 6, .7, 1.9, .9], [-1.6, 6.1, -.7, 2, .9], [.2, 5.7, -1.8, 1.8, .9], [-.3, 5.9, 1.8, 1.8, .9]]; if (near) for (const l of L.slice(1)) m.limb([0, 3.2, 0], [l[0] * .7, l[1], l[2] * .7], .13, .05, '#5c4c39', '#4c3e2d', 5); m.crown(R, L, n(92, 18), .5 * sz, 'broad', '#2a4d1c', '#7ba544', 4.2, 9.8); out.push(m.done()); }
    { const m = maker(), R = rng(23); let a = [0, -.3, 0]; for (let i = 1; i < 6; i++) { const b = [.07 * i * i * .55, i * 1.78, 0]; m.limb(a, b, .27 - i * .025, .245 - i * .025, '#77684f', '#9a8a6e', 8); a = b; } const top = new T.Vector3(...a), K = n(19, 10), one = new T.Color(), A = new T.Color('#4f7a28'), B = new T.Color('#aac45c');
      for (let k = 0; k < K; k++) { const az = k * 2.399, up = 1.05 - k / K * 1.5, S = n(4, 2), len = 3.6 + R() * .6, d = new T.Vector3(Math.cos(az), 0, Math.sin(az)), side = new T.Vector3(-d.z, 0, d.x), pt = t => top.clone().addScaledVector(d, len * t * Math.cos(up * .7)).add(new T.Vector3(0, len * (t * Math.sin(up) - t * t * (.75 + .2 * R() * 0)), 0)); for (let s = 0; s < S; s++) { const p0 = pt(s / S), p1 = pt((s + 1) / S), mid = p0.clone().add(p1).multiplyScalar(.5), ay = p1.clone().sub(p0).multiplyScalar(.5), [u0, v0, u1, v1] = CELL.palm, um = (u0 + u1) / 2, va = v0 + (v1 - v0) * s / S, vb = v0 + (v1 - v0) * (s + 1) / S; for (const q of [-1, 1]) { const ax = side.clone().multiplyScalar(q * .42).add(new T.Vector3(0, -.2, 0)), o = mid.clone().add(ax), sh = .75 + .25 * s / S; m.quad(o, ax, ay, [um, va, q > 0 ? u1 : u0, vb], () => new T.Vector3(d.x * .35, 1, d.z * .35).normalize(), () => one.copy(A).lerp(B, Math.max(0, Math.min(1, up * .55 + .45))).multiplyScalar(sh)); } } } out.push(m.done()); }
    { const m = maker(), R = rng(24); m.limb([0, -.4, 0], [0, 9, 0], .24, .05, '#43352a', '#5a4939'); const L = [[0, 3.6, 0, 1.75, 1.05], [.2, 5.4, .1, 1.55, 1.1], [-.1, 7.2, 0, 1.25, 1.2], [0, 8.9, 0, .9, 1.35], [0, 10.2, 0, .6, 1.7]]; m.crown(R, L, n(84, 18), .62 * sz, 'needle', '#2f5233', '#7da262', 2, 11); out.push(m.done()); }
    { const m = maker(), R = rng(25); m.crown(R, [[0, .7, 0, 1.15, .75], [1, .5, .4, .85, .75], [-.9, .5, -.3, .9, .75]], n(30, 9), .55 * sz, 'broad', '#31551f', '#88ab4a', -.2, 1.6); out.push(m.done()); }
    return out;
  }
  const oneSided = T.ShaderChunk.normal_fragment_begin.replace(/gl_FrontFacing \? 1\.0 : - ?1\.0/, '1.0');
  function leafMat(sway) {
    const m = new T.MeshLambertMaterial({ map: atlas(), vertexColors: true, side: T.DoubleSide, alphaTest: .42, alphaToCoverage: true });
    m.onBeforeCompile = sh => { sh.uniforms.uT = clock; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec2 ip=instanceMatrix[3].xz;float sw=${sway};transformed.x+=sw*sin(uT*1.3+ip.x*.4+position.y*.5+position.z)*max(0.,position.y);transformed.z+=sw*.7*sin(uT*1.7+ip.y*.3+position.x)*max(0.,position.y);\n#endif`); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', oneSided).replace('#include <map_fragment>', '#include <map_fragment>\nvec2 lx=dFdx(vMapUv)*512.,ly=dFdy(vMapUv)*512.;diffuseColor.a*=1.+.38*max(0.,.5*log2(max(dot(lx,lx),dot(ly,ly))));'); };
    m.customProgramCacheKey = () => 'leaf' + sway; return m;
  }
  function tuft() { const m = maker(), up = () => new T.Vector3(0, 1, 0), c = new T.Color(), a = new T.Color('#4d7a2a'), b = new T.Color('#93b856'); for (const r of [0, 1.05, 2.1]) m.quad(new T.Vector3(0, .085, 0), new T.Vector3(Math.cos(r) * .24, 0, Math.sin(r) * .24), new T.Vector3(0, .095, 0), CELL.tuft, up, v => c.copy(a).lerp(b, v[1] / .18)); return m.done(); }

  /* ---------- water and sky ---------- */
  function water() {
    return new T.ShaderMaterial({ side: T.DoubleSide, fog: true, uniforms: Object.assign(T.UniformsUtils.clone(T.UniformsLib.fog), { uT: clock }),
      vertexShader: 'varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){vW=position;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: 'uniform float uT;varying vec3 vW;\n#include <common>\n#include <fog_pars_fragment>\n' + NOISE + SKY + `void main(){vec3 v=cameraPosition-vW;float dd=length(v);v/=dd;vec2 p=vW.xz;float e=.12,cl=1./(1.+dd*.05);
#define RIP(q) (nn(q*.9+vec2(uT*.5,uT*.2))*.55+nn(q*2.3-vec2(uT*.4,-uT*.6))*.3+nn(q*5.7+uT*.8)*.12)
float a=RIP(p),b=RIP(p+vec2(e,0.)),c=RIP(p+vec2(0.,e));vec3 n=normalize(vec3((a-b)*.15*cl/e,1.,(a-c)*.15*cl/e));vec3 r=reflect(-v,n);r.y=abs(r.y);
float bank=.10+.07*nn(vec2(atan(r.x,r.z)*22.,1.))+.03*nn(vec2(atan(r.x,r.z)*60.,4.));vec3 s=air(r);s=mix(vec3(.035,.075,.03),s,smoothstep(bank-.05,bank+.05,r.y));
float cld=smoothstep(.48,.7,fbm(r.xz/(r.y+.16)*1.15));s=mix(s,vec3(.85,.89,.92),cld*.55*smoothstep(.12,.35,r.y));
float f=.04+.96*pow(1.-max(dot(v,n),0.),4.);vec3 deep=mix(vec3(.030,.095,.085),vec3(.055,.13,.09),nn(p*.03));vec3 k=mix(deep,s,clamp(f+.12,0.,1.));k+=vec3(1.,.9,.7)*pow(max(dot(r,SUN),0.),420.)*2.5;gl_FragColor=vec4(k,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}` });
  }
  function sky() {
    const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 v;\n#include <common>\n' + NOISE + SKY + `void main(){vec3 d=normalize(v);vec3 c=air(d);float k=max(dot(d,SUN),0.);c+=vec3(1.,.93,.78)*pow(k,1800.)*12.;
if(d.y>.005){vec2 p=d.xz/(d.y+.16)*1.15;vec2 w=vec2(nn(p*2.4),nn(p*2.4+5.))*.22;float f=fbm(p+w),g=fbm(p+w+SUN.xz*.11);float a=smoothstep(.515,.62,f)*smoothstep(.005,.1,d.y);float lit=clamp(.62+(f-g)*3.4-(f-.55)*.9,0.,1.);
vec3 q=mix(vec3(.47,.55,.63),vec3(1.12,1.09,1.03),lit);q=mix(q,vec3(.66,.77,.83),1.-smoothstep(.0,.22,d.y));c=mix(c,q,a*.93);float ci=smoothstep(.5,.8,fbm(p*vec2(.5,2.1)+20.));c=mix(c,vec3(.8,.87,.93),ci*.22*smoothstep(.1,.4,d.y)*(1.-a));}
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    return new T.Mesh(new T.SphereGeometry(10000, 32, 20), m);
  }

  /* ---------- the golfer: arms and club hang from the shoulders and turn on a tilted plane, driven by your swing ---------- */
  function golfer() {
    const g = new T.Group(), M = (c, r = .85, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), skin = M('#9a6240', .62), shirt = M('#b3202a'), trim = M('#f2efe6'), pant = M('#d9d3c4', .95), dark = M('#1c2322', .6), shoe = M('#f1efe9', .5), hair = M('#17110d', .9), steel = M('#c9d0d4', .28, .85), glove = M('#f6f4ee', .8);
    const add = (p, geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; }, V = (...a) => new T.Vector3(...a);
    const limb = (p, a, b, r0, r1, m, bulge = 1.06) => { const A = V(...a), B = V(...b), l = A.distanceTo(B), pts = []; for (let i = 0; i <= 5; i++) pts.push(new T.Vector2(r0 * Math.cos(i / 5 * 1.57 + 1.57) * -1 || .0001, -r0 * Math.cos(i / 5 * 1.57))); for (let i = 1; i < 6; i++) { const t = i / 6; pts.push(new T.Vector2((r0 + (r1 - r0) * t) * (1 + (bulge - 1) * Math.sin(Math.PI * t)), l * t)); } for (let i = 0; i <= 5; i++) pts.push(new T.Vector2(Math.max(.0001, r1 * Math.cos(i / 5 * 1.57)), l + r1 * Math.sin(i / 5 * 1.57))); pts[0].x = .0001; const o = add(p, new T.LatheGeometry(pts, 16), m, ...a); o.quaternion.setFromUnitVectors(V(0, 1, 0), B.sub(A).normalize()); return o; };
    for (const s of [-1, 1]) {
      limb(g, [s * .08, .88, -.02], [s * .17, .5, .055], .092, .07, pant, 1.05); limb(g, [s * .17, .5, .055], [s * .2, .12, -.03], .073, .062, pant, 1.1);
      add(g, new T.CylinderGeometry(.064, .075, .07, 16), pant, s * .2, .11, -.03); const f = add(g, new T.SphereGeometry(.06, 16, 12), shoe, s * .212, .055, .045); f.scale.set(.86, .8, 2.25); f.rotation.y = s * .18; const so = add(g, new T.SphereGeometry(.062, 16, 6), dark, s * .212, .018, .045); so.scale.set(.88, .28, 2.27); so.rotation.y = s * .18;
    }
    const body = new T.Group(); body.position.set(0, .92, 0); g.add(body); body.rotation.x = .42;
    const lathe = (pts, m, sz) => { const o = add(body, new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), 28), m); o.scale.z = sz; return o; };
    lathe([[.0001, -.16], [.1, -.14], [.155, -.08], [.166, -.02], [.152, .035]], pant, .8); lathe([[.152, .02], [.158, .022], [.158, .055], [.152, .057]], dark, .79); add(body, new T.BoxGeometry(.045, .034, .01), steel, 0, .038, .126);
    lathe([[.15, .05], [.158, .07], [.152, .14], [.158, .23], [.178, .32], [.188, .39], [.176, .44], [.13, .485], [.07, .51], [.055, .515]], shirt, .68);
    lathe([[.062, .5], [.078, .505], [.072, .545], [.06, .55]], trim, .85); limb(body, [0, .5, 0], [0, .62, .025], .052, .05, skin, 1);
    const head = new T.Group(); head.position.set(0, .72, .045); body.add(head); add(head, new T.SphereGeometry(.098, 24, 20), skin, 0, .005, 0).scale.set(.86, 1.12, 1); add(head, new T.SphereGeometry(.06, 16, 12), skin, 0, -.065, .035).scale.set(.95, .8, 1); add(head, new T.SphereGeometry(.101, 20, 14, 0, 6.3, 0, 1.75), hair, 0, .008, -.012).scale.set(.88, 1.08, 1); add(head, new T.ConeGeometry(.016, .05, 8), skin, 0, -.01, .103).rotation.x = -.25;
    for (const s of [-1, 1]) { add(head, new T.SphereGeometry(.02, 10, 8), skin, s * .086, -.005, -.005).scale.set(.45, 1, .8); add(head, new T.SphereGeometry(.009, 8, 6), hair, s * .032, .015, .09); }
    add(head, new T.SphereGeometry(.109, 24, 12, 0, 6.3, 0, 1.42), shirt, 0, .028, -.004).scale.set(.9, 1, 1.02); add(head, new T.CylinderGeometry(.101, .101, .014, 24), trim, 0, .042, -.004).scale.set(.905, 1, 1.02); const br = add(head, new T.CylinderGeometry(.092, .095, .011, 20, 1, false, -1.57, 3.14), shirt, 0, .036, .072); br.scale.set(.9, 1, 1.15); br.rotation.x = .16;
    const plane = new T.Group(); plane.position.set(0, 1.31, .2); g.add(plane); plane.rotation.x = -.62;      // local -y runs from the shoulders to the ball
    const arms = new T.Group(); plane.add(arms); for (const s of [-1, 1]) { const S = [s * .158, .0, 0], E = [s * .112, -.29, .022], Hd = [s * .014, -.55, 0]; limb(arms, S, E, .055, .044, skin, 1.03); limb(arms, S, [s * .13, -.2, .015], .064, .062, shirt, 1); limb(arms, E, Hd, .043, .028, skin, 1.12); }
    add(arms, new T.SphereGeometry(.043, 14, 12), glove, 0, -.565, .004).scale.set(.9, 1.15, 1.05); add(arms, new T.SphereGeometry(.043, 14, 12), skin, 0, -.63, .004).scale.set(.9, 1.15, 1.05);
    const club = new T.Group(); club.position.set(0, -.58, 0); arms.add(club); add(club, new T.CylinderGeometry(.0085, .0065, .95, 10), steel, 0, -.47, 0); add(club, new T.CylinderGeometry(.0145, .012, .27, 10), dark, 0, -.03, 0);
    const wood = add(club, new T.SphereGeometry(.056, 20, 14), dark, 0, -.975, .035); wood.scale.set(1.05, .6, 1.12); const iron = add(club, new T.BoxGeometry(.018, .052, .085), steel, 0, -.97, .035); iron.rotation.z = .12; const put = add(club, new T.BoxGeometry(.03, .026, .115), steel, 0, -.985, .015);
    club.traverse(o => { o.receiveShadow = false; });
    const tip = new T.Object3D(); tip.position.set(0, -.98, 0); club.add(tip);
    g.userData = { set(th, left) { const k = left ? 1 : -1, a = Math.max(-150, Math.min(260, th)) * Math.PI / 180; arms.rotation.z = k * a * .62; club.rotation.z = k * a * .38; body.rotation.y = k * Math.max(-1, Math.min(1.35, a * .42)); head.rotation.y = -body.rotation.y; }, club(id, putt) { put.visible = !!putt; wood.visible = !putt && /^(d|\dw|\dh|w)/i.test(id); iron.visible = !putt && !wood.visible; }, tip };
    g.userData.shirt = c => shirt.color.set(c); g.userData.club('d'); return g;
  }
  const soft = () => { const c = canvas(64, 64), g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(8,16,8,.5)'); q.addColorStop(1, 'rgba(8,16,8,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); };
  return { soft, SUN, clock, rng, ground, trees, leafMat, tuft, water, sky, golfer, SPREAD, TALL };
})();
