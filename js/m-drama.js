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
    const { T, V3, mat, add, val, u, dim, dome, S, sun, scene, cam, HDR, ss, calm } = K, { drape, GV, off, lamp, ease, shade, high } = share(K), cone = new T.CylinderGeometry(.16, 1, 1, 40, 1, true).translate(0, .5, 0);
    const beam = () => add(cone, mat({ uK: val(0), uH: val(16), uTn: val(new V3(1, .82, .5)) }, 'varying vec3 nV,wV,w;varying float h;void main(){h=position.y;vec4 m=modelMatrix*vec4(position,1.);w=m.xyz;vec4 v=viewMatrix*m;nV=normalMatrix*normal;wV=v.xyz;gl_Position=projectionMatrix*v;}',
      'varying vec3 nV,wV,w;varying float h;uniform float uK,uH;uniform vec3 uTn;void main(){float f=abs(dot(normalize(nV),normalize(wV)));float e=pow(f,2.2);float n=.62+.6*nn(vec2(w.x*.9+w.z*.7+uT*.15,w.y*.5-uT*.22));float near=smoothstep(1.2,3.5,-wV.z);gl_FragColor=lit(uTn*e*n*uK*near*(.2+.7*h*h)*smoothstep(0.,.03,h),0.);}'), 30);
    const pool = r => { const g = drape(r * 1.35, 10, 44), m = add(g, mat({ uK: val(0), uR: val(r) }, GV, HDR ? 'varying vec2 p;uniform float uK,uR;void main(){float r=length(p)/uR;float s=smoothstep(1.12,.82,r)*(1.-.25*r*r);gl_FragColor=vec4(mix(vec3(1.),vec3(5.6,4.9,3.9),s*uK),1.);}' : 'varying vec2 p;uniform float uK,uR;void main(){float r=length(p)/uR;gl_FragColor=lit(vec3(.35,.28,.16)*smoothstep(1.1,.7,r)*uK,0.);}', Object.assign(HDR ? { blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor } : {}, off)), 22); return { g, m }; };
    const beams = [beam(), beam()], pools = [pool(1.25), pool(.95)]; let k = 0, on = false, beat = 0, n = 0, told = null, bolt = 3, fl = 0, mine = false, sunWas = 0, roll = 0; const at = [new V3(), new V3()];
    /* the sun goes in only while the picture is drawn, so nothing else ever sees it changed */
    const b0 = scene.onBeforeRender, a0 = scene.onAfterRender; scene.onBeforeRender = function (...a) { b0.apply(this, a); if (k > 0) { sunWas = sun.intensity; sun.intensity = sunWas * (1 - .8 * k); } }; scene.onAfterRender = function (...a) { if (k > 0) sun.intensity = sunWas; a0.apply(this, a); };
    const hide = () => { for (const m of [...beams, pools[0].m, pools[1].m]) m.visible = false; if (mine) { dim.visible = dome.visible = false; mine = false; } };
    return {
      get k() { return k; },
      frame(dt, t, s) {
        shade(0); const G = s.G, last = G.mode === 'play' && G.route && G.hole === G.route.length - 1, putt = G.club && G.club.putt, want = api.on() && !s.busy && last && putt && (s.phase === 'address' || s.phase === 'flight' || s.phase === 'wait' && s.live && s.live.done !== 'cup' && on);
        if (s.busy) { if (k) { k = 0; on = false; for (const m of [...beams, pools[0].m, pools[1].m]) m.visible = false; mine = false; } return; }      // an ultimate move owns the sky now
        if (want && !on) { on = true; beat = .4; n = 0; bolt = 1.75; K.paint('birdie'); K.open(); if (told !== G.scores.length + ':' + G.me + ':' + G.hole) { told = G.scores.length + ':' + G.me + ':' + G.hole; S.rumble(2.4, .5); K.air('lowpass', 500, 90, 2.6, .4, { atk: .5 }); this.title = .9; } }
        if (!want && on) { on = false; this.title = 0; if (!s.busy) K.hush(.5); }
        k = ease(k, want ? 1 : 0, dt, 1.7, .55); if (k <= 0) { if (mine) hide(); return; } const e = ss(0, 1, k);
        if (this.title > 0 && (this.title -= dt) <= 0) { K.words('Final Putt Showdown', G.scores.length ? (v => v === 0 ? 'Level par. This one decides it' : v < 0 ? `${-v} under. Bring it home` : `${v} over. Finish strong`)(G.scores.reduce((a, q) => a + q.n - q.par, 0) + G.strokes + 1 - s.scene3.hole.par) : 'Last hole', '#ffd98a', 2.6); high(); S.blade(.24); S.drum(.9, 0, .8); }
        if (on && (beat -= dt) <= 0) { const w = s.phase === 'flight' ? .55 : 1.35; beat = w; S.drum(n % 4 ? .5 : .8, 0, n % 4 ? .92 : .78); if (n % 4 === 3) S.drum(.42, w * .5, 1.05); n++; }
        if (s.phase === 'address' && G.ball) at[0].set(s.man.position.x * .62 + G.ball.x * .38, 0, s.man.position.z * .62 + G.ball.z * .38); if (s.phase === 'flight' && s.live) { roll = Math.min(1, roll + dt * 1.6); at[0].x += (s.live.x - at[0].x) * Math.min(1, dt * 7); at[0].z += (s.live.z - at[0].z) * Math.min(1, dt * 7); } else if (s.phase === 'address') roll = Math.max(0, roll - dt * 2); const p = s.scene3.pin; at[1].set(p.x, 0, p.z); at[0].y = K.height(at[0].x, at[0].z); at[1].y = p.y;
        shade(.55 * e); mine = true; dim.visible = true; u(dim).uK.value = (calm() ? .6 : .93) * e; dome.visible = true; dome.position.copy(cam.position); const D = u(dome).uD.value.set(p.x - cam.position.x, 0, p.z - cam.position.z).normalize(); D.y = .42; D.normalize(); u(dome).uK.value = e; fl = Math.max(0, fl - dt * 2.4); u(dome).uF.value = fl;
        if (on) bolt -= dt; if (!calm() && k > .9 && bolt <= 0) { bolt = 4.5 + Math.random() * 4; const a = Math.atan2(D.x, -D.z) + (Math.random() - .5) * .9, q = 420, x = p.x + Math.sin(a) * q, z = p.z - Math.cos(a) * q; K.strike(x, p.y - 10, z, 330, 5, 40, 20); fl = .5; K.air('lowpass', 260, 50, 2.8, .4, { at: 1.1, atk: .12 }); }
        beams.forEach((m, i) => { const c = at[i], r = i ? .95 : 1.25 - .62 * roll, h = 17, up = ss(i ? .55 : .3, i ? .95 : .7, k); m.visible = up > .003; m.position.copy(c).y -= .15; m.scale.set(r, h, r); m.rotation.set(0, 0, 0); m.rotation.z = (i ? -.1 : .1); u(m).uK.value = up * (calm() ? .7 : 1) * (i ? .72 : .34 + .5 * roll); const g = pools[i]; g.m.visible = up > .003; u(g.m).uK.value = up; u(g.m).uR.value = r; if (!g.c || g.c.distanceTo(c) > .01 || g.h !== s.scene3) { g.c = c.clone(); g.h = s.scene3; g.g.lay(c.x, c.z); } });
        const tc = cam.position, f = Math.hypot(tc.x - at[0].x, tc.z - at[0].z) || 1; lamp(at[0].x + (tc.x - at[0].x) / f * 1.1, at[0].y + 3.1, at[0].z + (tc.z - at[0].z) / f * 1.1, 62 * ss(.3, .7, k), 1, .8, .5);
        if (Math.random() < dt * 14 * e) { const c = at[Math.random() < .6 ? 0 : 1]; K.grit(1, c.x, c.y, c.z, (r, a, q) => ({ x: Math.cos(a) * r, z: Math.sin(a) * r, y: .3 + q * 3, vx: (q - .5) * .2, vz: (r - .5) * .2, vy: .08, life: 2.5, size: .006 + .006 * q, kind: 4, c: [2.4, 1.8, 1], g: 0, drag: .2 })); }
      }, stop() { k = 0; on = false; this.title = 0; told = null; hide(); }
    };
  });

  /* ---------- good swings in a row ---------- */
  Moments.part('aura', (K, api) => {
    const { T, V3, mat, add, val, u, S, ss, mix, calm, small, cam } = K, { drape, GV, off, lamp, ease, shade } = share(K);
    const hot = { uA: val(new V3(.8, .012, .01)), uB: val(new V3(2.5, .24, .012)), uC: val(new V3(6.5, 3.9, .5)) };
    /* tongues of flame standing in a ring, each one a leaf shape that curls, splits and lets go of its tip */
    const N = small ? 34 : 64, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(2, 1, 1, 1).translate(0, .5, 0); g.setAttribute('position', q.attributes.position); g.setIndex(q.index); g.instanceCount = N; const I = new Float32Array(N * 4); for (let i = 0; i < N; i++) I.set([i * 2.39996, Math.sqrt((i + .5) / N), Math.random(), Math.random()], i * 4); g.setAttribute('aI', new T.InstancedBufferAttribute(I, 4));
    const fire = add(g, mat({ ...hot, uK: val(0), uL: val(1), uR: val(.8) }, `attribute vec4 aI;uniform float uL,uR,uK;varying vec2 q;varying float sd,bk;void main(){q=position.xy;sd=aI.z;float a=aI.x+uT*.35*(aI.w>.5?1.:-1.),R=uR*(.55+.5*aI.y);vec3 c=(modelMatrix*vec4(cos(a)*R,0.,sin(a)*R,1.)).xyz,o=(modelMatrix*vec4(0.,0.,0.,1.)).xyz,l=o-cameraPosition;l.y=0.;l=normalize(l);bk=dot(normalize(c-o),l)*.5+.5;vec3 r=normalize(cross(l,vec3(0.,1.,0.)));
float H=(.45+.74*uL)*(.55+.75*aI.w)*mix(.36,1.,bk)*uK,W=(.15+.075*uL)*(.8+.5*aI.z);float y=position.y;vec3 w=c+r*(position.x*W+sin(y*4.-uT*5.+aI.x)*.06*y*uL-dot(c-o,r)*.35*y)+vec3(0.,y*H-.03,0.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      `varying vec2 q;varying float sd,bk;uniform float uL,uK;void main(){float y=q.y,x=q.x;x+=(nn(vec2(y*3.-uT*2.6+sd*31.,sd*9.))-.5)*.9*y;float w=.92*pow(max(y,.001),.28)*pow(max(0.,1.-y),.75);float d=w-abs(x);float cut=fbm(vec2(x*2.2+sd*20.,y*2.4-uT*2.4));d-=max(0.,cut-.42+.22*y)*1.5;float e=smoothstep(0.,.07,d);float h=clamp(d*1.55+(.45-y)*.35,0.,1.);
vec3 c=heat(.15+h*.68)*e;float k=(.26+.34*bk)*uK*smoothstep(0.,.05,y);gl_FragColor=lit(c*k,e*k*.95);}`), 24);
    /* light running through the grass: a woven star that turns, and cracks of fire once it is at full rage */
    const dg = drape(2.6, 14, 64), floor = add(dg, mat({ ...hot, uK: val(0), uL: val(1), uG: val(0) }, GV, `varying vec2 p;uniform float uK,uL,uG;float ln(float d,float w){float e=fwidth(d)+.0005;return 1.-smoothstep(w,w+e*1.5,abs(d));}void main(){float r=length(p),R=1.05+.32*uL;vec2 v=p/R;float a=uT*.25,c=cos(a),s=sin(a);v=mat2(c,-s,s,c)*v;vec2 e=abs(v);float sq=max(e.x,e.y),di=(e.x+e.y)*.7071,l=0.;l=max(l,ln(r/R-.97,.012));l=max(l,ln(min(sq,di)-.66,.012)*step(1.5,uL));l=max(l,ln(max(sq,di)-.62,.007)*step(1.5,uL));float b=atan(v.y,v.x),z=abs(fract(b*24./6.28318)-.5)*2.;float bd=(r/R-.8)/.16;if(bd>0.&&bd<1.&&uL>2.5)l=max(l,ln((bd-z)*.16,.01));
float fl=.6+.7*nn(p*3.+uT);vec2 g=p*2.2+nn(p*3.)*.6,gi=floor(g),gf=fract(g);float m1=9.,m2=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(float(x),float(y)),k=o+h2(gi+o)-gf;float d=dot(k,k);if(d<m1){m2=m1;m1=d;}else if(d<m2)m2=d;}float cr=(1.-smoothstep(.0,.13,sqrt(m2)-sqrt(m1)))*smoothstep(1.,.35,r/R/1.3)*smoothstep(2.2,3.,uL);
vec3 o=uB*l*.55*fl+uC*l*.05+uB*cr*.8*fl+uB*exp(-r*r*(2.2-.45*uL))*.09*uL;gl_FragColor=lit(o*uK,(l*.6+cr*.7+.12*uL*exp(-r*r))*uK);}`, off), 23);
    let show = 0, lv = 1, level = 0, seen = 0, acc = 0, cold = 0, dead = 9, boom = 0; const c = new V3();
    const streak = a => { let n = 0; for (let i = a.length - 1; i >= 0 && a[i] >= 82; i--) n++; return n; }, rank = n => n >= 5 ? 3 : n >= 3 ? 2 : n >= 2 ? 1 : 0;
    /* it goes up as a leaning column, a little behind the player, so they stay in sight */
    const smoke = (n, big = 1) => { const f = new V3(c.x - cam.position.x, 0, c.z - cam.position.z).normalize(); K.grit(n, c.x + f.x * .45, c.y, c.z + f.z * .45, (r, a, q) => { const h = q * q * 2.6 * big, w = .3 + h * .16; return { x: Math.cos(a) * w * r - f.z * h * .16, z: Math.sin(a) * w * r + f.x * h * .16, y: .1 + h, vx: Math.cos(a) * .3 - f.z * .35, vz: Math.sin(a) * .3 + f.x * .35, vy: .8 + .9 * r, life: 1.3 + r * 1.6, size: (.14 + .2 * r + .07 * h) * big, kind: 1, c: r < .55 ? [.035, .032, .034, .7] : [.12, .11, .11, .55], g: .1, drag: .7, wait: q * .3 }; }); };
    const hide = () => { fire.visible = floor.visible = false; };
    return {
      get level() { return level; },
      frame(dt, t, s) {
        const G = s.G, good = api.on() && (G.mode === 'play' || G.mode === 'train'), a = G.swings || [], n = good ? streak(a) : 0, now = rank(n); if (s.busy) { hide(); return; }
        c.copy(s.man.position); if (s.phase === 'address' || !this.key) { const key = `${c.x.toFixed(2)},${c.z.toFixed(2)}`; if (key !== this.key) { this.key = key; dg.lay(c.x, c.z); } }
        if (now !== level) {
          if (now > level) { boom = 1; K.open(); S.charge(.5, .16 + .06 * now, 0); K.air('lowpass', 700, 260, 1.2, .24 + .08 * now, { atk: .1 }); }
          else if (a.length > seen || !good) { if (good && s.man.visible) { dead = 0; smoke(calm() ? 50 : 150); K.grit(60, c.x, c.y, c.z, (r, b, q) => ({ x: Math.cos(b) * .5 * r, z: Math.sin(b) * .5 * r, y: q * 1.7, vx: Math.cos(b) * 1.2, vz: Math.sin(b) * 1.2, vy: .6 * r, life: .9 + r, size: .008 + .01 * q, kind: 2, c: [2.8, .4, .03], floor: c.y })); K.open(); K.air('highpass', 5200, 1300, 1.5, .5, { atk: .02 }); K.osc('sine', 190, 42, .7, .4); cold = 1.4; } }
          if (now) lv = Math.max(lv * (level ? 1 : 0), 1); level = now;
        } seen = a.length; dead += dt; boom = Math.max(0, boom - dt * 1.2); if (level) lv = ease(lv, level, dt, .7, .5);
        const vis = s.man.visible && good; show = level && vis ? ease(show, 1, dt, .6, .4) : vis ? ease(show, 0, dt, 1, .28) : 0; fire.visible = floor.visible = show > .004; if (s.phase === 'address' && cold > 0) { cold -= dt; if (Math.random() < dt * 16) smoke(1, .7); } if (!fire.visible) return;
        const putt = G.club && G.club.putt ? .75 : 1, soft = calm() ? .55 : 1; shade(.24 * lv * show * soft * putt); fire.position.copy(c); u(fire).uK.value = show * putt; u(fire).uL.value = lv * soft + boom * .5; u(fire).uR.value = .6 + .1 * lv; u(floor).uK.value = show * soft * (1 + boom); u(floor).uL.value = lv;
        const d = Math.hypot(cam.position.x - c.x, cam.position.z - c.z) || 1, fl = 1 + (calm() ? 0 : .09 * Math.sin(t * 13) + .06 * Math.sin(t * 7.3)); lamp(c.x + (cam.position.x - c.x) / d * .95, c.y + .55, c.z + (cam.position.z - c.z) / d * .95, (4 + 6 * lv) * show * fl * soft, 1, .3, .06);
        acc += dt * lv * lv * 9 * soft * show; const m = acc | 0; acc -= m; if (m) K.grit(m, c.x, c.y, c.z, (r, b, q) => ({ x: Math.cos(b) * (.35 + .7 * r), z: Math.sin(b) * (.35 + .7 * r), y: q * .5, vx: Math.cos(b + 1.4) * .5, vz: Math.sin(b + 1.4) * .5, vy: .8 + 1.7 * q, life: .8 + r * 1.2, size: .008 + .011 * q, kind: 2, c: q > .7 ? [4, 1.5, .16] : [2.6, .34, .03], g: .9, drag: .5 }));
      }, stop() { level = show = cold = 0; hide(); }
    };
  });

  /* ---------- the ball is nearly there ---------- */
  Moments.part('close', (K, api) => {
    const { T, V3, mat, add, val, u, ss, mix, calm, cam, small } = K, { drape, GV, off, ease, shade, high } = share(K), full = new T.PlaneGeometry(2, 2);
    const edge = add(full, mat({ uK: val(0), uP: val(0), uAs: val(1), uX: val(new T.Vector2(.5, .5)) }, 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', 'varying vec2 v;uniform float uK,uP,uAs;uniform vec2 uX;void main(){vec2 p=(v-mix(vec2(.5),uX,.35))*vec2(uAs,1.);float r=length(p)/length(vec2(uAs,1.)*.5),a=atan(p.y,p.x);float n=.75*nn(vec2(a*7.+40.,uT*.6))+.35*nn(vec2(a*23.+90.,uT));float tall=step(uAs,1.);if(tall>.5){vec2 z=abs(v-.5)*2.;r=length(pow(z,vec2(4.,7.)))*.62+.32;}float s=smoothstep(.56-.08*uP,1.1,r+(n-.55)*.2);s=smoothstep(0.,.8,s);vec3 c=vec3(.5,.004,.01)*(.3+.7*uP)*s*(1.-.62*s);gl_FragColor=lit(c*uK,s*.97*uK);}', { depthTest: false }), 41);
    /* the path it has rolled, and the rim of the cup, picked out in light */
    const TN = 48, tg = new T.BufferGeometry(), tp = new Float32Array(TN * 6), tu = new Float32Array(TN * 4), ix = []; for (let i = 0; i < TN - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); tg.setIndex(ix); tg.setAttribute('position', new T.BufferAttribute(tp, 3)); tg.setAttribute('aU', new T.BufferAttribute(tu, 2));
    const line = add(tg, mat({ uK: val(0) }, 'attribute vec2 aU;varying vec2 q;void main(){q=aU;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', 'varying vec2 q;uniform float uK;void main(){float x=abs(q.y),f=pow(1.-q.x,1.4);gl_FragColor=lit((vec3(4.2,.5,.16)*exp(-x*x*5.)*(1.-x)+vec3(5.,3.6,2.2)*smoothstep(.3,.05,x)*.7)*f*uK,0.);}', off), 24);
    const rg = drape(.42, 14, 48), rim = add(rg, mat({ uK: val(0), uP: val(0) }, GV, 'varying vec2 p;uniform float uK,uP;void main(){float r=length(p);float w=.14+.16*(1.-uP);float o=exp(-pow((r-.122)/.011,2.))*1.+exp(-pow((r-w)/.016,2.))*.55*uP+exp(-r*r*30.)*.12*smoothstep(.1,.125,r);gl_FragColor=lit(vec3(5.,2.1,.5)*o*uK,0.);}', off), 24);
    let k = 0, on = false, used = null, ball = null, pts = [], len = 0, hb = 0, beatT = 0, hold = 0, side = 1, dir = new V3(), end = null; const eye = new V3(), at = new V3(), e0 = new V3(), a0 = new V3(), part = { pace: 1 };
    const heart = v => { K.osc('sine', 74, 38, .2, .85 * v, { slide: .12 }); K.osc('triangle', 58, 34, .16, .4 * v); K.osc('sine', 64, 34, .24, .6 * v, { at: .19, slide: .14 }); };
    /* the crowd: breath drawn in for a miss, let go in a murmur */
    const gasp = () => { K.air('bandpass', 700, 1900, .42, .5, { q: 1.1, atk: .3 }); K.air('bandpass', 1500, 2700, .36, .26, { q: 2, atk: .26 }); for (const [f, c] of [[233, 0], [277, .03], [196, .05], [311, .02]]) K.osc('sawtooth', f, f * .72, .95, .07, { at: .42 + c, atk: .09, lp: [1150, 420], q: 2 }); K.air('bandpass', 640, 380, 1.1, .22, { at: .42, atk: .1, q: .9 }); };
    let pole = null; const thin = v => { if (pole) pole.scale.set(v, 1, v); if (v === 1) pole = null; }, hide = () => { edge.visible = line.visible = rim.visible = false; thin(1); };      // the pin is slimmed so it can't hide the ball
    part.stop = () => { k = 0; on = false; part.pace = 1; used = null; hide(); };
    part.frame = (dt, t, s) => {
      const G = s.G, b = s.live, pin = s.scene3 && s.scene3.pin; if (s.busy || !pin || G.mode !== 'play' || !api.on()) { if (k || on) part.stop(); return; } const putt = G.club && G.club.putt;
      if (!b && (on || k)) { part.stop(); return; }      // handed over to the next player
      if (b && b !== ball) { ball = b; pts = []; }
      if (s.phase === 'flight' && putt && b && !b.done) {
        const p0 = pts[pts.length - 1]; if (!p0 || Math.hypot(b.x - p0.x, b.z - p0.z) > .05) { pts.push({ x: b.x, z: b.z }); if (pts.length > 400) pts.shift(); }
        const dx = pin.x - b.x, dz = pin.z - b.z, d = Math.hypot(dx, dz), v = Math.hypot(b.vx, b.vz) || 1e-6, along = (dx * b.vx + dz * b.vz) / v, miss = Math.abs(dx * b.vz - dz * b.vx) / v, reach = v * v / 1.24;
        if (!on && used !== b && d < 1.5 && d > .25 && along > 0 && miss < .3 && reach > d - .4 && v * v - 1.24 * d < 6.5 && G.from && Math.hypot(G.from.x - pin.x, G.from.z - pin.z) > 1.9) {
          on = true; used = b; hold = 0; len = 0; end = null; beatT = 0; dir.set(b.vx / v, 0, b.vz / v); side = s.left ? -1 : 1; e0.copy(cam.position); a0.set(b.x, b.y, b.z); K.open(); K.air('lowpass', 900, 120, 1, .3, { atk: .3 }); }
      }
      if (on) {
        len += dt; if (b.done && !end) { end = b.done; hold = 0; const q = Math.hypot(b.x - pin.x, b.z - pin.z); if (end !== 'cup') { gasp(); if (q < 1.2) K.words(b.lip ? 'Lipped Out' : 'So Close', `${Math.max(1, Math.round((q - .054) * 100))} cm from the hole`, '#ff9c8c', 1.5), high(...(s.left ? [] : ['far'])); } else K.S.drum(.8, 0, .85); }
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
      shade(.8 * e); pole = s.scene3.flag.children[0]; thin(mix(1, .4, e)); edge.visible = true; u(edge).uK.value = e; u(edge).uP.value = pulse; u(edge).uAs.value = cam.aspect; const P = at.clone().project(cam); u(edge).uX.value.set(P.x * .5 + .5, P.y * .5 + .5);
      if (rg.at !== used) { rg.at = used; rg.lay(pin.x, pin.z); } rim.visible = true; u(rim).uK.value = e * (.5 + .5 * pulse); u(rim).uP.value = pulse;
      const L = [{ x: b.x, z: b.z }]; for (let i = pts.length - 1; i >= 0 && L.length < TN; i--) L.push(pts[i]); line.visible = L.length > 2; for (let i = 0; i < TN; i++) { const q = L[Math.min(i, L.length - 1)], n = L[Math.min(i + 1, L.length - 1)], m = L[Math.max(0, Math.min(i, L.length - 1) - 1)]; let x = m.x - n.x, z = m.z - n.z; const l = Math.hypot(x, z) || 1, w = .032; x /= l; z /= l; const f = i / (TN - 1); tp.set([q.x - z * w, K.height(q.x - z * w, q.z + x * w) + .008, q.z + x * w, q.x + z * w, K.height(q.x + z * w, q.z - x * w) + .008, q.z - x * w], i * 6); tu.set([f, 1, f, -1], i * 4); } tg.attributes.position.needsUpdate = tg.attributes.aU.needsUpdate = true; u(line).uK.value = e * .8;
    }; return part;
  });
}
