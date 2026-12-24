/* The tense ones: the Final Putt Showdown, the Rage Aura and the Close Call. Parts of js/moments.js, in this order, so the close call has the last word on the camera. */
{
  /* how the three share the ear, the light and small pieces of ground */
  const share = K => K.drama || (K.drama = (() => {
    const { T, V3, glow, ss } = K;
    const drape = (rad, rings = 12, seg = 48) => { const g = new T.BufferGeometry(), P = new Float32Array(rings * (seg + 1) * 3), L = new Float32Array(rings * (seg + 1) * 2), ix = []; for (let j = 0; j < rings - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } g.setIndex(ix); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('aL', new T.BufferAttribute(L, 2));
      g.lay = (x, z) => { let k = 0; for (let j = 0; j < rings; j++) { const r = rad * j / (rings - 1); for (let i = 0; i <= seg; i++, k++) { const a = i / seg * Math.PI * 2, u = Math.cos(a) * r, v = Math.sin(a) * r; P.set([x + u, K.height(x + u, z + v) + .02 + r * .006, z + v], k * 3); L[k * 2] = u; L[k * 2 + 1] = v; } } g.attributes.position.needsUpdate = g.attributes.aL.needsUpdate = true; }; return g; };
    const GV = 'attribute vec2 aL;varying vec2 p;void main(){p=aL;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', off = { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 };
    const lamp = (x, y, z, k, r, g, b) => { if (k < .01) return; glow.position.set(x, y, z); glow.intensity = Math.max(glow.intensity, k); glow.color.setRGB(r, g, b, T.LinearSRGBColorSpace); };
    const ease = (v, to, dt, up, down) => v < to ? Math.min(to, v + dt / up) : Math.max(to, v - dt / down);
    const css = document.createElement('style'); css.textContent = '@media(min-width:900px){#ult.quick.high .t{top:84px}#ult.quick.high .t b{max-width:none;white-space:nowrap;font-size:clamp(34px,min(5.6vw,10vh),92px)}#ult.quick.far .t{left:52vw;padding-left:0}}'; document.head.append(css); const high = (...w) => document.querySelector('#ult').classList.add('high', ...w);
    /* evening falls a little round the tense moments: asked for afresh every frame, the darkest wins */
    const veil = K.add(new T.PlaneGeometry(2, 2), K.mat({ uK: K.val(0), uTn: K.val(new V3(.42, .36, .46)) }, 'void main(){gl_Position=vec4(position.xy,0.,1.);}', 'uniform float uK;uniform vec3 uTn;void main(){gl_FragColor=vec4(mix(vec3(1.),uTn,uK),1.);}', { depthTest: false, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor }), 18.5), shade = k => { K.u(veil).uK.value = k = k ? Math.max(k, K.u(veil).uK.value) : 0; veil.visible = k > .003; };
    return { drape, GV, off, lamp, ease, shade, high };
  })());

  /* ---------- the last putt of the round ---------- */
  Moments.part('showdown', (K, api) => {
    const { T, V3, mat, add, val, u, dim, dome, S, sun, scene, cam, HDR, ss, calm, clip } = K, { drape, GV, off, lamp, ease, shade, high } = share(K);
    /* heavy cloud has come over the course, and one gap in it lets the sun through on the green. The gap drifts, and its edge is soft and uneven */
    const RP = 6.5, pg = drape(RP * 1.3, 14, 48), pool = add(pg, mat({ uK: val(0), uDr: val(0) }, GV, 'varying vec2 p;uniform float uK,uDr;void main(){vec2 q=p+vec2(uDr,uDr*.4);float r=length(p*vec2(1.,1.25))/' + RP.toFixed(1) + ';r+=(nn(q*.32)-.5)*.62+(nn(q*.9+7.)-.5)*.2;float s=smoothstep(1.,.45,r)*uK;' + (HDR ? 'gl_FragColor=vec4(mix(vec3(1.),vec3(5.2,4.55,3.6),s),1.);}' : 'gl_FragColor=lit(vec3(.20,.17,.10)*s,0.);}'), Object.assign(HDR ? { blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor } : {}, off)), 22);
    /* the light seen in the damp air: one wide, very faint shaft leaning with the sun, far behind the flag */
    const shaft = add(new T.PlaneGeometry(2, 1).translate(0, .5, 0), mat({ uK: val(0) }, 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', 'varying vec2 q;uniform float uK;void main(){float x=abs(q.x),y=q.y;float a=smoothstep(1.,.1,x)*smoothstep(0.,.12,y)*smoothstep(1.,.45,y);a*=.55+.9*nn(vec2(q.x*4.+uT*.03,1.))*nn(vec2(q.x*11.-uT*.05,5.));gl_FragColor=lit(vec3(.95,.86,.68)*a*uK,a*uK*.25);}'), 21.5);
    const all = [pool, shaft]; let k = 0, on = false, beat = 0, n = 0, told = null, bolt = 3, fl = 0, mine = false, sunWas = 0, gust = 0; const at = new V3(), ALL = v => { for (const m of all) m.visible = v; };
    const far = (at_, v) => { if (!clip('thunder-far', v, { at: at_, rate: .9 + .2 * Math.random() }) && !clip('thunder', v * .6, { at: at_, rate: .7 })) for (let i = 0, q = at_; i < 6; i++) { K.air('lowpass', 110 + 90 * Math.random(), 45, 1.3 + 1.2 * Math.random(), v * (1 - i * .13) * (.5 + .6 * Math.random()), { at: q, atk: .1 + .2 * Math.random(), q: .5 }); q += .22 + .4 * Math.random(); } };
    const blow = v => { if (!clip('wind-gust', v, { atk: .4, rate: .85 + .3 * Math.random() })) for (const [f, w] of [[260, 1], [620, .45]]) K.air('bandpass', f * (.8 + .4 * Math.random()), f * 1.5, 2.6 + Math.random(), v * w, { atk: 1.1, q: .5 }); };
    /* the sun goes in only while the picture is drawn, so nothing else ever sees it changed */
    const b0 = scene.onBeforeRender, a0 = scene.onAfterRender; scene.onBeforeRender = function (...a) { b0.apply(this, a); if (k > 0) { sunWas = sun.intensity; sun.intensity = sunWas * (1 - .86 * k); } }; scene.onAfterRender = function (...a) { if (k > 0) sun.intensity = sunWas; a0.apply(this, a); };
    const hide = () => { ALL(false); if (mine) { dim.visible = dome.visible = false; mine = false; } };
    return {
      get k() { return k; },
      frame(dt, t, s) {
        shade(0); const G = s.G, last = G.mode === 'play' && G.route && G.hole === G.route.length - 1, putt = G.club && G.club.putt, want = api.on() && !s.busy && last && putt && (s.phase === 'address' || s.phase === 'flight' || s.phase === 'wait' && s.live && s.live.done !== 'cup' && on);
        if (s.busy) { if (k) { k = 0; on = false; ALL(false); mine = false; } return; }      // an ultimate move owns the sky now
        if (want && !on) { on = true; beat = .4; n = 0; bolt = 1.75; K.paint('birdie'); K.open(); if (told !== G.scores.length + ':' + G.me + ':' + G.hole) { told = G.scores.length + ':' + G.me + ':' + G.hole; far(.3, .5); blow(.3); this.title = 1.1; } }
        if (!want && on) { on = false; this.title = 0; if (!s.busy) K.hush(.5); }
        k = ease(k, want ? 1 : 0, dt, 2.4, .9); if (k <= 0) { if (mine) hide(); return; } const e = ss(0, 1, k);
        if (this.title > 0 && (this.title -= dt) <= 0) { K.words('Final Putt Showdown', G.scores.length ? (v => v === 0 ? 'Level par. This one decides it' : v < 0 ? `${-v} under. Bring it home` : `${v} over. Finish strong`)(G.scores.reduce((a, q) => a + q.n - q.par, 0) + G.strokes + 1 - s.scene3.hole.par) : 'Last hole', '#ffd98a', 2.6); high(); clip('drum', .5, { rate: .8 }) || S.drum(.5, 0, .7); }
        if (on && (beat -= dt) <= 0) { beat = s.phase === 'flight' ? 1.1 : 2.7; if (n++) clip('drum', .26, { rate: .72 }) || S.drum(.3, 0, .66); if (n % 4 === 3) blow(.22 + .1 * Math.random()); }      // low and slow, under the wind
        const p = s.scene3.pin, SN = Scenery.SUN; at.set(p.x, p.y, p.z);
        shade(.52 * e); mine = true; dim.visible = false; dome.visible = true; dome.position.copy(cam.position); const D = u(dome).uD.value.set(p.x - cam.position.x, 0, p.z - cam.position.z).normalize(); D.y = .42; D.normalize(); u(dome).uK.value = .86 * e; fl = Math.max(0, fl - dt * 1.6); u(dome).uF.value = fl;
        if (on) bolt -= dt; if (!calm() && k > .9 && bolt <= 0) { bolt = 8 + Math.random() * 6; const a = Math.atan2(D.x, -D.z) + (Math.random() - .5) * 1.1, q = 700, x = p.x + Math.sin(a) * q, z = p.z - Math.cos(a) * q; K.strike(x, p.y - 10, z, 420, 3.2, 60, 10); fl = .28; far(1.6, .42); }
        const up = ss(.35, 1, k), key = p.x + ':' + p.z; ALL(true); u(pool).uK.value = up * (calm() ? .7 : 1); u(pool).uDr.value = t * .12; if (pg.key !== key || pg.h !== s.scene3) { pg.key = key; pg.h = s.scene3; pg.lay(p.x, p.z); }
        const X = p.x - cam.position.x, Z = p.z - cam.position.z, L = Math.hypot(X, Z) || 1, B = 34; shaft.position.set(p.x + X / L * B, p.y - 2, p.z + Z / L * B); const lean = Math.max(-.5, Math.min(.5, (SN.x * -Z + SN.z * X) / L / Math.max(.25, SN.y) * .5)); shaft.rotation.set(0, Math.atan2(-X, -Z), 0); shaft.rotateZ(-lean); shaft.scale.set(9, 58, 1); u(shaft).uK.value = up * .09;
        /* a little warm light comes back up off the green on to the player */
        const c = s.man.position, tc = cam.position, f = Math.hypot(tc.x - c.x, tc.z - c.z) || 1; lamp(c.x + (tc.x - c.x) / f * 1.6, c.y + 1.7, c.z + (tc.z - c.z) / f * 1.6, 13 * up, 1, .9, .72);
        const W = G.wind; if (W && Math.random() < dt * (2 + W.s) * e) { const w = Math.max(1.2, W.s * .5) / Math.max(.1, W.s); K.grit(1, p.x, p.y, p.z, (r, a, q) => ({ x: Math.cos(a) * 7 * r - W.x * w * 2, z: Math.sin(a) * 7 * r - W.z * w * 2, y: .3 + q * 2, vx: W.x * w * 1.6, vz: W.z * w * 1.6, vy: .5 * q, life: 3, size: .03 + .02 * q, kind: 3, c: r < .5 ? [.22, .2, .06] : [.10, .17, .04], g: -.5, drag: .12, floor: p.y + .02 })); }
      }, stop() { k = 0; on = false; this.title = 0; told = null; hide(); }
    };
  });

  /* ---------- good swings in a row ---------- */
  Moments.part('aura', (K, api) => {
    const { T, V3, mat, add, val, u, S, ss, mix, calm, small, cam } = K, { drape, GV, off, lamp, ease, shade } = share(K);
    const { clip } = K;
    /* a low grass fire round the player. Each sheet is one tongue: noise that climbs and tears, hot at the root, thin and red at the tip, and it lets go of loose licks */
    const N = small ? 11 : 17, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(2, 1, 1, 1).translate(0, .5, 0); g.setAttribute('position', q.attributes.position); g.setIndex(q.index); g.instanceCount = N; const I = new Float32Array(N * 4); for (let i = 0; i < N; i++) I.set([i / N * Math.PI * 2 + (Math.random() - .5) * .3, Math.random(), Math.random(), Math.random()], i * 4); g.setAttribute('aI', new T.InstancedBufferAttribute(I, 4));
    const fire = add(g, mat({ uK: val(0), uL: val(1), uR: val(.8), uW: val(new T.Vector2()) }, `attribute vec4 aI;uniform float uL,uR,uK;uniform vec2 uW;varying vec2 q;varying float sd,hh_;void main(){q=position.xy;sd=aI.z;float a=aI.x,R=uR*(.86+.28*aI.y);vec3 o=(modelMatrix*vec4(0.,0.,0.,1.)).xyz,c=o+vec3(cos(a)*R,0.,sin(a)*R),l=c-cameraPosition;l.y=0.;l=normalize(l);vec3 r=normalize(cross(l,vec3(0.,1.,0.)));float bk=dot(normalize(c-o),l)*.5+.5;
float pu=.78+.22*nn(vec2(uT*1.7,sd*50.))+.18*nn(vec2(uT*4.3,sd*90.));float on=smoothstep(aI.w-.15,aI.w+.12,.42+.24*uL);float H=(.18+.165*uL)*(.6+.8*aI.y)*pu*mix(.62,1.15,bk)*uK*on,W=(.17+.035*uL)*(.7+.6*sd)*on;hh_=H;float y=position.y;vec3 w=c+r*(position.x*W*(1.-.25*y))+vec3(uW.x,0.,uW.y)*y*y*H*.55+vec3(0.,y*H*1.35-.02,0.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      `varying vec2 q;varying float sd,hh_;uniform float uK;void main(){float y=q.y,t=uT*(1.35+.5*sd)+sd*40.;float x=q.x+(nn(vec2(q.x*1.1+sd*9.,y*1.7-t))-.5)*1.5*smoothstep(0.,.8,y)+(nn(vec2(q.x*3.+sd*31.,y*4.-t*1.7))-.5)*.5*y;
float n=nn(vec2(x*2.3+sd*17.,y*1.9-t*1.2))*.55+nn(vec2(x*5.2+sd*5.,y*3.6-t*2.))*.3+nn(vec2(x*11.+sd*3.,y*7.-t*2.9))*.15;
float body=1.-pow(abs(x),1.5)*(1.1+.5*y);float d=body*(1.05-.62*y)-smoothstep(.0,1.,n*(.62+1.05*y));d*=smoothstep(1.,.78,abs(q.x))*smoothstep(1.,.8,y);float a=smoothstep(.0,.24,d);if(a<.01)discard;float T_=clamp(d*1.25+.16*(1.-y)-.06,0.,1.);
vec3 c=mix(vec3(.42,.035,.004),vec3(1.35,.27,.02),smoothstep(.04,.30,T_));c=mix(c,vec3(2.2,.86,.13),smoothstep(.28,.62,T_));c=mix(c,vec3(2.7,1.75,.62),smoothstep(.62,.98,T_));c=mix(c,vec3(.12,.16,.36),smoothstep(.09,.0,y)*.4);float k=a*uK*smoothstep(.02,.24,y-.20*q.x*q.x+(nn(vec2(q.x*4.+sd*23.,t*.7))-.5)*.16);gl_FragColor=lit(c*k*.72,k*(.62-.25*T_));}`), 24);
    /* the grass under it: singed at the edge, black inside, with embers that breathe */
    const dg = drape(1.7, 12, 48), floor = add(dg, mat({ uK: val(0), uR: val(.7) }, GV, `varying vec2 p;uniform float uK,uR;void main(){float r=length(p),n=nn(p*3.1)*.6+nn(p*8.)*.4;float ring=1.-abs(r-uR)/.36;float m=ring+(n-.5)*1.1;float a=smoothstep(.12,.75,m)*uK;if(a<.01){discard;}float f=nn(p*46.),e=smoothstep(.72,.92,nn(p*21.+vec2(uT*.09,0.)))*smoothstep(.45,.95,m)*(.45+.55*nn(p*5.+uT*.8));vec3 b=mix(vec3(.075,.058,.022),vec3(.012,.010,.009),smoothstep(.2,.8,m))*(.6+.8*f);gl_FragColor=lit(b*a+vec3(1.9,.34,.03)*e*a,a*.86);}`, off), 17);
    let show = 0, lv = 1, level = 0, seen = 0, acc = 0, cold = 0, dead = 9, boom = 0, puff = 0; const c = new V3(), wd = new T.Vector2(), roar = v => { K.open(); clip('fire-whoosh', v, { rate: .9 + .2 * Math.random() }) || (K.air('lowpass', 240, 620, .55, v, { atk: .32, q: .4 }), K.air('lowpass', 620, 170, 1.5, v * .8, { at: .4, atk: .12, q: .4 }), K.air('bandpass', 1400, 700, .9, v * .16, { at: .2, atk: .25, q: .5 })); }, crackle = (v, d) => { clip('fire-crackle', v, { d, atk: .6, rel: 1.4, rate: .95 + .1 * Math.random() }) || (K.air('lowpass', 260, 210, d, v * .8, { atk: d * .3, q: .4 }), crack(v, d)); }, crack = (v, d) => { for (let i = 0, q = .1; q < d; i++) { q += -Math.log(1 - Math.random()) * .16; const f = 900 + 3200 * Math.random(); K.air('bandpass', f, f * .7, .012 + .035 * Math.random() ** 2, v * (.3 + 1.2 * Math.random() ** 3), { at: q, atk: .001, q: 1.2 }); } };
    const streak = a => { let n = 0; for (let i = a.length - 1; i >= 0 && a[i] >= 82; i--) n++; return n; }, rank = n => n >= 5 ? 3 : n >= 3 ? 2 : n >= 2 ? 1 : 0;
    /* it goes up as a leaning column, a little behind the player, so they stay in sight */
    const smoke = (n, big = 1) => { const f = new V3(c.x - cam.position.x, 0, c.z - cam.position.z).normalize(); K.grit(n, c.x + f.x * .3, c.y, c.z + f.z * .3, (r, a, q) => { const R = .45 + .35 * Math.random(), b = .20 + .16 * r; return { x: Math.cos(a) * R, z: Math.sin(a) * R, y: .05, vx: Math.cos(a) * .08 + wd.x * (.5 + .4 * r), vz: Math.sin(a) * .08 + wd.y * (.5 + .4 * r), vy: .55 + .75 * r, life: 1.8 + r * 2, size: (.12 + .16 * q) * big, kind: 1, c: [b, b * .98, b * .96, .26 + .16 * q], g: .02, drag: .35, wait: q * 1.1 }; }); };
    const hide = () => { fire.visible = floor.visible = false; };
    return {
      get level() { return level; },
      frame(dt, t, s) {
        const G = s.G, good = api.on() && (G.mode === 'play' || G.mode === 'train'), a = G.swings || [], n = good ? streak(a) : 0, now = rank(n); if (s.busy) { hide(); return; }
        c.copy(s.man.position); if (s.phase === 'address' || !this.key) { const key = `${c.x.toFixed(2)},${c.z.toFixed(2)}`; if (key !== this.key) { this.key = key; dg.lay(c.x, c.z); if (level) { K.open(); crackle(.05 + .03 * level, 5); } } const w = G.wind; if (w) wd.set(w.x, w.z).multiplyScalar(.28).clampLength(0, 1.3); }
        if (now !== level) {
          if (now > level) { boom = 1; roar(.2 + .09 * now); crackle(.05 + .03 * now, 4); }
          else if (a.length > seen || !good) { if (good && s.man.visible) { dead = 0; smoke(calm() ? 16 : 42); K.open(); for (const [f, v] of [[5200, .16], [2400, .12]]) K.air('highpass', f, f * .4, 1.6, v, { atk: .03 }); cold = 1.4; } }
          if (now) lv = Math.max(lv * (level ? 1 : 0), 1); level = now;
        } seen = a.length; dead += dt; boom = Math.max(0, boom - dt * .9); if (level) lv = ease(lv, level, dt, .7, .5);
        const vis = s.man.visible && good; show = level && vis ? ease(show, 1, dt, .6, .4) : vis ? ease(show, 0, dt, 1, .28) : 0; fire.visible = floor.visible = show > .004; if (s.phase === 'address' && cold > 0) { cold -= dt; if (Math.random() < dt * 8) smoke(1, .7); } if (!fire.visible) return;
        const putt = G.club && G.club.putt ? .75 : 1, soft = calm() ? .55 : 1; shade(.035 * lv * show * soft * putt); u(fire).uW.value.copy(wd); fire.position.copy(c); u(fire).uK.value = show * putt; u(fire).uL.value = lv * soft + boom * .7; const R = .58 + .06 * lv; u(fire).uR.value = R; u(floor).uR.value = R; u(floor).uK.value = Math.min(1, show * 1.2);
        const d = Math.hypot(cam.position.x - c.x, cam.position.z - c.z) || 1, fl = 1 + (calm() ? 0 : .10 * Math.sin(t * 9.1) * Math.sin(t * 3.7) + .06 * Math.sin(t * 6.3 + 1)); lamp(c.x + (cam.position.x - c.x) / d * .95, c.y + 1.05, c.z + (cam.position.z - c.z) / d * .95, (2 + 1.9 * lv) * show * fl * soft, 1, .42, .12);
        acc += dt * lv * 4 * soft * show; const m = acc | 0; acc -= m; if (m) K.grit(m, c.x, c.y, c.z, (r, b, q) => ({ x: Math.cos(b) * (.5 + .3 * r), z: Math.sin(b) * (.5 + .3 * r), y: .1 + q * .25, vx: (r - .5) * .5 + wd.x * .9, vz: (q - .5) * .5 + wd.y * .9, vy: .7 + 1.5 * q, life: .9 + r * 1.5, size: .004 + .005 * q, kind: 2, c: q > .6 ? [3, 1.05, .12] : [1.8, .34, .03], g: .25, drag: .7 }));
        puff += dt * (.8 + lv) * soft * show; if (puff > 1) { puff -= 1; smoke(1, .6 + .15 * lv); }
      }, stop() { level = show = cold = 0; hide(); }
    };
  });

  /* ---------- the ball is nearly there ---------- */
  Moments.part('close', (K, api) => {
    const { T, V3, mat, add, val, u, ss, mix, calm, cam, small } = K, { drape, GV, off, ease, shade, high } = share(K), full = new T.PlaneGeometry(2, 2);
    /* a long lens: the corners fall off gently, and the light holds on the ball */
    const { clip } = K, edge = add(full, mat({ uK: val(0), uP: val(0), uAs: val(1), uX: val(new T.Vector2(.5, .5)) }, 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', 'varying vec2 v;uniform float uK,uP,uAs;uniform vec2 uX;void main(){vec2 p=(v-mix(vec2(.5),uX,.5))*vec2(max(uAs*.8,1.),1.);float r=length(p);float s=smoothstep(.22-.02*uP,.95,r);gl_FragColor=vec4(mix(vec3(1.),vec3(.26,.27,.30),s*uK),1.);}', { depthTest: false, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor }), 41);
    /* the line it has rolled: dew brushed off the grass */
    const TN = 48, tg = new T.BufferGeometry(), tp = new Float32Array(TN * 6), tu = new Float32Array(TN * 4), ix = []; for (let i = 0; i < TN - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); tg.setIndex(ix); tg.setAttribute('position', new T.BufferAttribute(tp, 3)); tg.setAttribute('aU', new T.BufferAttribute(tu, 2));
    const line = add(tg, mat({ uK: val(0) }, 'attribute vec2 aU;varying vec2 q;void main(){q=aU;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', 'varying vec2 q;uniform float uK;void main(){float x=abs(q.y),f=1.-q.x;float a=smoothstep(1.,.35,x)*(.45+.55*nn(vec2(q.x*60.,q.y*2.)))*f*uK;gl_FragColor=lit(vec3(.05,.085,.028)*a,a*.38);}', off), 18);
    let k = 0, on = false, used = null, ball = null, pts = [], len = 0, hb = 0, beatT = 0, hold = 0, side = 1, dir = new V3(), end = null; const eye = new V3(), at = new V3(), e0 = new V3(), a0 = new V3(), part = { pace: 1 };
    const heart = v => { if (clip('heartbeat', v * .7, { rate: .95 + .1 * Math.random() })) return; for (const [at, k] of [[0, 1], [.2, .7]]) { K.osc('sine', 62 + 6 * Math.random(), 36, .17, .55 * v * k, { at, slide: .1, atk: .012 }); K.air('lowpass', 150, 60, .13, .5 * v * k, { at, atk: .012, q: .7 }); } };
    /* the crowd: many breaths, no two alike, that fall away together */
    const gasp = () => { if (clip('crowd-gasp', .6)) return; for (let i = 0; i < 7; i++) { const at = Math.random() * .14, f = 420 + 240 * Math.random(), v = .10 + .08 * Math.random(); K.air('bandpass', f, f * .62, .8 + .5 * Math.random(), v, { at, atk: .09 + .08 * Math.random(), q: 5 }); K.air('bandpass', f * 2.1, f * 1.5, .7 + .4 * Math.random(), v * .5, { at, atk: .1, q: 6 }); } };
    let pole = null; const thin = v => { if (pole) pole.scale.set(v, 1, v); if (v === 1) pole = null; }, hide = () => { edge.visible = line.visible = false; thin(1); };      // the pin is slimmed so it can't hide the ball
    part.stop = () => { k = 0; on = false; part.pace = 1; used = null; hide(); };
    part.frame = (dt, t, s) => {
      const G = s.G, b = s.live, pin = s.scene3 && s.scene3.pin; if (s.busy || !pin || G.mode !== 'play' || !api.on()) { if (k || on) part.stop(); return; } const putt = G.club && G.club.putt;
      if (!b && (on || k)) { part.stop(); return; }      // handed over to the next player
      if (b && b !== ball) { ball = b; pts = []; }
      if (s.phase === 'flight' && putt && b && !b.done) {
        const p0 = pts[pts.length - 1]; if (!p0 || Math.hypot(b.x - p0.x, b.z - p0.z) > .05) { pts.push({ x: b.x, z: b.z }); if (pts.length > 400) pts.shift(); }
        const dx = pin.x - b.x, dz = pin.z - b.z, d = Math.hypot(dx, dz), v = Math.hypot(b.vx, b.vz) || 1e-6, along = (dx * b.vx + dz * b.vz) / v, miss = Math.abs(dx * b.vz - dz * b.vx) / v, reach = v * v / 1.24;
        if (!on && used !== b && d < 1.5 && d > .25 && along > 0 && miss < .3 && reach > d - .4 && v * v - 1.24 * d < 6.5 && G.from && Math.hypot(G.from.x - pin.x, G.from.z - pin.z) > 1.9) {
          on = true; used = b; hold = 0; len = 0; end = null; beatT = 0; dir.set(b.vx / v, 0, b.vz / v); side = s.left ? -1 : 1; e0.copy(cam.position); a0.set(b.x, b.y, b.z); K.open(); K.air('lowpass', 320, 120, 1.2, .16, { atk: .5 }); }
      }
      if (on) {
        len += dt; if (b.done && !end) { end = b.done; hold = 0; const q = Math.hypot(b.x - pin.x, b.z - pin.z); if (end !== 'cup') { gasp(); if (q < 1.2) K.words(b.lip ? 'Lipped Out' : 'So Close', `${Math.max(1, Math.round((q - .054) * 100))} cm from the hole`, '#ffe0b8', 1.5), high(...(s.left ? [] : ['far'])); } else clip('crowd-cheer', .35, { at: .1 }); }
        if (!b.done && b.vx * (pin.x - b.x) + b.vz * (pin.z - b.z) < 0 && !part.past) { part.past = true; } if (end) hold += dt; if (hold > (end === 'cup' ? .62 : 1.35) || s.phase === 'address' || len > 9) { on = false; part.past = false; }
      }
      k = ease(k, on ? 1 : 0, dt, .45, .3); if (k <= 0) { part.pace = 1; hide(); return; } const e = ss(0, 1, k), d = Math.hypot(b.x - pin.x, b.z - pin.z);
      part.pace = on && !end ? mix(1, len > 5.5 ? 1 : calm() ? .5 : mix(.24, .42, ss(.2, 1.5, d)), e) : 1;
      /* two soft beats, a little quicker as it gets close */
      const wait = mix(.62, .95, ss(.1, 1.3, d)); if (!end && (beatT -= dt) <= 0) { beatT = wait; hb = 1; heart(mix(1, .6, ss(.1, 1.4, d))); } hb = Math.max(0, hb - dt * 2.3); const pulse = calm() ? .5 : ss(0, 1, hb);
      /* from the far side of the cup, almost on the grass, looking back up the line at the ball and the player */
      const far = cam.aspect < 1 ? 1.35 : 1, back = (.8 + .1 * ss(0, 4, len)) * far, sx = side * mix(.42, .26, ss(0, 4, len)); eye.set(pin.x + dir.x * back - dir.z * sx, 0, pin.z + dir.z * back + dir.x * sx); eye.y = Math.max(K.height(eye.x, eye.z) + .2, pin.y + .27); at.set(mix(pin.x, b.x, .45), 0, mix(pin.z, b.z, .45)); at.y = Math.max(pin.y, K.height(at.x, at.z)) + .16 * far; if (end && end !== 'cup') { at.x = mix(at.x, b.x, .3); at.z = mix(at.z, b.z, .3); }
      if (on || end) { cam.position.lerpVectors(e0, eye, e); if (k < 1 && !on) cam.position.copy(eye); cam.lookAt(at); }
      const bd = cam.position.distanceTo(s.ballM.position), r = Math.max(1, bd * .42); s.ballM.scale.setScalar(r); s.ballM.position.y = (end === 'cup' ? pin.y - .1 : b.y) + .0214 * r; if (end === 'cup' && hold > .12) s.ballM.visible = false; else s.ballM.visible = true;
      s.man.visible = true; s.man.userData.set(-32, s.left);
      shade(.10 * e); pole = s.scene3.flag.children[0]; thin(mix(1, .4, e)); edge.visible = true; u(edge).uK.value = e; u(edge).uP.value = pulse; u(edge).uAs.value = cam.aspect; const P = at.clone().project(cam); u(edge).uX.value.set(P.x * .5 + .5, P.y * .5 + .5);
      const L = [{ x: b.x, z: b.z }]; for (let i = pts.length - 1; i >= 0 && L.length < TN; i--) L.push(pts[i]); line.visible = L.length > 2; for (let i = 0; i < TN; i++) { const q = L[Math.min(i, L.length - 1)], n = L[Math.min(i + 1, L.length - 1)], m = L[Math.max(0, Math.min(i, L.length - 1) - 1)]; let x = m.x - n.x, z = m.z - n.z; const l = Math.hypot(x, z) || 1, w = .022; x /= l; z /= l; const f = i / (TN - 1); tp.set([q.x - z * w, K.height(q.x - z * w, q.z + x * w) + .008, q.z + x * w, q.x + z * w, K.height(q.x + z * w, q.z - x * w) + .008, q.z - x * w], i * 6); tu.set([f, 1, f, -1], i * 4); } tg.attributes.position.needsUpdate = tg.attributes.aU.needsUpdate = true; u(line).uK.value = e * .8;
    }; return part;
  });
}
