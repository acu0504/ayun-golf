/* What the ball and the club do to the ground (impacts), and the coloured line the ball draws in the air (trail). */
Moments.part('impacts', (K, api) => {
  const T = K.T, { mat, add, val, u, small, grit, clamp, ss } = K, R = Math.random;
  /* the sheet of water thrown up round the ball: a crown with a ragged edge, thin as glass */
  const crown = add(new T.CylinderGeometry(1, 1, 1, small ? 48 : 96, small ? 10 : 18, true).translate(0, .5, 0), mat({ uA0: val(0), uK: val(1) }, `uniform float uA0,uK;varying vec2 q;varying vec3 nV,wV;varying float ed;void main(){q=uv;float a=uv.x*6.28318,l=uA0;vec2 c=vec2(cos(a),sin(a));
float tooth=nn(c*3.2+uK*7.)*.75+pow(nn(c*7.+uK*3.),2.)*.75;float rise=sin(3.14159*pow(clamp(l,0.,1.),.62));float H=rise*(.28+.85*tooth);float R=.16+.72*sqrt(l);float y=uv.y;vec3 p=vec3(c.x,0.,c.y)*(R*(1.+.95*y*y*(.35+l))+.05*nn(c*7.+y*3.)*y);p.y=y*H-.03;ed=y;vec4 m=modelViewMatrix*vec4(p,1.);nV=normalize(normalMatrix*normalize(vec3(c.x,-.45,c.y)));wV=normalize(m.xyz);gl_Position=projectionMatrix*m;}`,
    `uniform float uA0,uK;varying vec2 q;varying vec3 nV,wV;varying float ed;void main(){float f=1.-abs(dot(normalize(nV),wV));vec2 c=vec2(cos(q.x*6.28318),sin(q.x*6.28318));float st=nn(vec2(c.x*9.+c.y*5.,ed*3.6-uA0*3.)+uK)*.6+nn(vec2(c.y*22.-c.x*12.,ed*8.-uA0*5.))*.4;
float thin=smoothstep(.95,.25,ed*(.55+uA0*.9)+(st-.5)*.9);float a=(.18+.5*f*f+.55*smoothstep(.52,.75,st)+.35*smoothstep(.7,1.,ed))*thin*smoothstep(1.,.62,uA0)*smoothstep(0.,.16,ed)*smoothstep(1.,.72,ed);vec3 k=mix(vec3(.24,.34,.38),vec3(1.25,1.3,1.3),clamp(f*f*.7+smoothstep(.45,.8,st)*.8,0.,1.));gl_FragColor=lit(k*a,a*.92);}`), 18);
  /* ripples: rings that run out over the water, each with a bright side and a dark side */
  const rip = [0, 1, 2].map(() => add(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mat({ uG: val(0), uS: val(8), uP: val(1) }, 'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    `varying vec2 q;uniform float uG,uS,uP;void main(){vec2 p=q*uS;float r=length(p);if(r>uS)discard;p+=(vec2(nn(p*1.3),nn(p*1.3+9.))-.5)*.16;r=length(p);float F=1.7*uG,w=0.;float inn=max(0.,F*.25-.5);float env=smoothstep(F+.35,F-.15,r)*smoothstep(inn-.3,inn+.7,r)*exp(-max(0.,F-r)*.42);float ph=(r-F)*(6.5-min(3.4,uG*.8));w=sin(ph)*env;float s=cos(ph)*env;vec2 d=r>.01?p/r:vec2(0.);float side=dot(d,normalize(vec2(-.74,-.67)));float hi=max(0.,s*(.55+.45*side)),lo=max(0.,-s);float k=uP*exp(-uG*.42)*smoothstep(uS,uS*.7,r);float fo=nn(p*7.)*.55+nn(p*17.+4.)*.45,ring=exp(-pow((r-.25-min(1.1,uG*1.6))*2.6,2.))+.8*exp(-r*r*2.5);float foam=smoothstep(.62-.3*ring,.85-.25*ring,fo)*min(1.,ring*1.3)*smoothstep(3.2,.2,uG)*.85;
vec3 c=vec3(.95,1.,1.)*(pow(hi,1.4)*1.15*k+foam*uP);gl_FragColor=lit(c,clamp(lo*.8*k+foam*.6+hi*.25*k,0.,.9));}`, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), 17));
  let cur = null, bounced = 0, wasV = 0, spT = 9, ripT = [99, 99, 99], ri = 0, rings = [], jet = 0, sp = { x: 0, y: 0, z: 0, k: 1 }, flown = false;
  const ray = new T.Raycaster(), down = new T.Vector3(0, -1, 0);
  function sheet(sc, x, z) { ray.set(new T.Vector3(x, 400, z), down); const l = []; for (const m of sc.group.children) if (m.isMesh && !m.isInstancedMesh && m.material.uniforms && m.material.uniforms.uSun && m.geometry.type === 'ShapeGeometry') l.push(m); const h = ray.intersectObjects(l, false)[0]; return h ? h.point.y : K.height(x, z) + 1; }
  const ripple = (x, y, z, size, p) => { const i = ri++ % 3, m = rip[i]; m.position.set(x, y + .015, z); m.scale.set(size, 1, size); u(m).uS.value = size; u(m).uP.value = p; ripT[i] = 0; };

  const water = (x, y, z, v, dx, dz) => {
    const k = clamp(v / 24, .45, 1.15); sp = { x, y, z, k }; spT = 0; jet = 1; crown.position.set(x, y, z); u(crown).uK.value = R() * 5; ripple(x, y, z, 11, 1); rings = [[.55, .7], [1.05, .5]];
    const W = (q, a = .95) => [.72 + .5 * q, .82 + .42 * q, .88 + .36 * q, a];
    grit(340, x, y, z, (r, a, s) => { const o = .2 + .25 * s, up = (2.4 + 3.6 * r) * k ** .5; return { x: Math.cos(a) * o, z: Math.sin(a) * o, vx: Math.cos(a) * (1 + 2.8 * s) + dx * .5, vz: Math.sin(a) * (1 + 2.8 * s) + dz * .5, vy: up, life: 2 * up / 9.8 + .06, size: .014 + .04 * R() ** 3, kind: 0, c: W(s), floor: y, drag: .25 }; });
    grit(150, x, y, z, (r, a, s) => { const up = (3.6 + 4.2 * r) * k ** .5; return { vx: Math.cos(a) * .55 * s + dx * .25, vz: Math.sin(a) * .55 * s + dz * .25, vy: up, life: 2 * up / 9.8, size: .022 + .05 * R() ** 2, kind: 0, c: W(s), floor: y, drag: .2, wait: .03 + .16 * R() }; });
    grit(26, x, y, z, (r, a, s) => ({ x: Math.cos(a) * .2, z: Math.sin(a) * .2, vx: Math.cos(a) * .9 * s + dx * .2, vz: Math.sin(a) * .9 * s + dz * .2, vy: (1.2 + 4 * r) * k, life: .5 + .5 * r, size: .22 + .3 * s, kind: 1, c: [.95, 1.02, 1.05, .3], g: -5, drag: 1.2, wait: .04 * R() }));
  };
  const column = () => grit(80, sp.x, sp.y, sp.z, (r, a, s) => { const up = (3 + 2.6 * r) * sp.k ** .5; return { vx: Math.cos(a) * .16 * s, vz: Math.sin(a) * .16 * s, vy: up, life: 2 * up / 9.8, size: .02 + .03 * s, kind: 0, c: [.85, .94, 1, .95], floor: sp.y, drag: .1, wait: .1 * R() }; });

  /* sand: a sheet of grains that leaves low and forward, with dust hanging behind it. f = forward speed, up = height */
  const sand = (x, y, z, dx, dz, k, spread) => {
    const S = (b, a = 1) => [1.02 * b, .84 * b, .57 * b, a], n = Math.round(950 * Math.min(1.2, k)), jets = []; for (let i = 0; i < 13; i++) jets.push([(R() - .5) * spread, .55 + .6 * R(), R()]);
    const way = (e, f) => [(dx * Math.cos(e) - dz * Math.sin(e)) * f, (dz * Math.cos(e) + dx * Math.sin(e)) * f];
    grit(Math.round(30 * k), x, y + .05, z, (r, a, s) => { const [vx, vz] = way((s - .5) * spread * .8, (.6 + 3.4 * r) * k); return { vx, vz, vy: (.6 + 2.6 * R()) * k, life: .8 + .9 * r, size: (.14 + .24 * s) * Math.sqrt(k), kind: 1, c: S(.95, .3), g: -2.6, drag: 1.9, floor: y + .1 }; });
    grit(n, x, y + .02, z, (r, a, s) => {      // most of it leaves in fingers, the rest fills in between
      const j = jets[s * 13 | 0], own = R() < .3, e = own ? (R() - .5) * spread : j[0] + (R() - .5) * .16, q = .35 + .75 * r, f = (own ? 1 + 4 * R() : (1.4 + 3.4 * j[2]) * q) * k, up = (own ? 1 + 3.6 * R() : (3 + 3 * j[1]) * q) * k, [vx, vz] = way(e, f), b = .62 + .62 * R();
      return { x: Math.cos(a) * .1, z: Math.sin(a) * .1, vx, vz, vy: up, life: .5 + up / 5, size: .007 + .016 * R() ** 2.2, kind: R() < .45 ? 0 : 2, c: S(b), floor: y, drag: .5 }; });
  };
  /* turf: blades, crumbs of soil and one or two clods with grass still on them */
  const turf = (x, y, z, dx, dz, k, spread, soil = 1) => {
    const go = (s, r, f0, f1) => { const e = (s - .5) * spread, f = (f0 + f1 * r) * Math.sqrt(k); return [(dx * Math.cos(e) - dz * Math.sin(e)) * f, (dz * Math.cos(e) + dx * Math.sin(e)) * f]; };
    grit(Math.round(420 * k), x, y + .02, z, (r, a, s) => { const [vx, vz] = go(s, r, .5, 3.6), up = (1.2 + 3.9 * R()) * Math.sqrt(k), t = R(); return { x: Math.cos(a) * .08, z: Math.sin(a) * .08, vx, vz, vy: up, life: .55 + up / 5, size: .016 + .026 * R() ** 2, kind: 3, c: t < .85 ? [.1 + .16 * t, .27 + .22 * t, .03 + .04 * t] : [.5, .46, .16], floor: y + .01, drag: 1.1 }; });
    if (soil) {
      grit(Math.round(260 * k * soil), x, y + .02, z, (r, a, s) => { const [vx, vz] = go(s, r, .8, 4), up = (1.1 + 3.4 * R()) * Math.sqrt(k), b = .6 + .5 * R(); return { vx, vz, vy: up, life: .5 + up / 5, size: .007 + .016 * R() ** 2, kind: 2, c: [.17 * b, .1 * b, .05 * b], floor: y, drag: .45 }; });
      grit(Math.round(16 * k * soil), x, y + .03, z, (r, a, s) => { const [vx, vz] = go(s, r, 1.8, 2.6), up = (2 + 2 * R()) * Math.sqrt(k), g = R() < .5; return { vx, vz, vy: up, life: .6 + up / 5, size: .018 + .024 * R(), kind: 2, c: g ? [.09, .18, .03] : [.12, .07, .035], floor: y, drag: .3 }; });
      grit(Math.round(6 * k * soil), x, y + .05, z, (r, a, s) => { const [vx, vz] = go(s, r, .4, 1.6); return { vx, vz, vy: .8 + R(), life: .6 + .4 * r, size: .16 + .16 * s, kind: 1, c: [.4, .34, .2, .12], g: -1, drag: 2.2 }; });
    }
  };

  function hit(s, b, v, first) {      // the ball comes down
    const x = b.x, z = b.z, l = Math.hypot(b.vx, b.vz) || 1, dx = b.vx / l, dz = b.vz / l, f = s.scene3.surface(x, z), y = s.scene3.height(x, z), k = clamp(v / 22, .12, 1.1);
    if (f === 3) sand(x, y, z, dx, dz, .35 + .75 * k, 3.6); else if (f === 2) turf(x, y, z, dx, dz, .16 * k + (first ? .05 : 0), 5, .25); else if (f !== 4) turf(x, y, z, dx, dz, (first ? .75 : .4) * k + .06, 3.4, f === 0 ? .5 : .9);
  }
  function strike(s) {                // the club goes through the ground
    const g = s.G, c = g.club, b = g.from; if (!c || c.putt || !b) return; const dx = Math.sin(g.aim), dz = -Math.cos(g.aim), y = s.scene3.height(b.x, b.z), f = g.teed ? 5 : s.scene3.surface(b.x, b.z), fat = /fat/i.test(g.contact || ''), thin = /thin|top/i.test(g.contact || ''), p = clamp((s.last && s.last.pw || .7), .25, 1.05), x = b.x + dx * .04, z = b.z + dz * .04;
    if (f === 3) sand(x, y, z, dx, dz, thin ? .4 : (.62 + .5 * p) * (fat ? 1.15 : 1), 1.5); else if (f === 5) { if (c.id === 'D') turf(x, y, z, dx, dz, .1, 1.6, 0); else turf(x, y, z, dx, dz, .6 * p, 1.1); } else if (f !== 4 && f !== 2) turf(x, y, z, dx, dz, thin ? .15 : (.5 + .6 * p) * (fat ? 1.35 : 1), 1.2, f === 0 ? .8 : 1);
  }

  return {
    water, sand, turf,
    stop() { crown.visible = false; rip.forEach(m => m.visible = false); spT = 9; ripT.fill(99); rings = []; cur = null; },
    frame(dt, t, s) {
      if (!s.scene3) return; const b = s.live, on = api.on();
      if (b && b !== cur && s.phase === 'flight') { cur = b; bounced = 0; wasV = 0; flown = !!b.air; if (on) strike(s); }
      if (b && b === cur) {
        if ((b.bounced || 0) > bounced && bounced < 3) { bounced = b.bounced; if (on && flown) hit(s, b, Math.max(2, -wasV), bounced === 1); }
        if (b.done === 'water') { cur = null; if (on) { const l = Math.hypot(b.vx, b.vz) || 1, v = Math.max(5, Math.hypot(wasV, l)); water(b.x, sheet(s.scene3, b.x, b.z), b.z, v, b.vx / l, b.vz / l); } }
        wasV = b.vy;
      }
      if (spT < 4) { spT += dt; if (jet && spT > .3) { jet = 0; column(); } while (rings.length && spT > rings[0][0]) ripple(sp.x, sp.y, sp.z, 9, rings.shift()[1]); }
      const l = spT / .95; crown.visible = l < 1; if (l < 1) { u(crown).uA0.value = l; const q = 1.1 + .45 * sp.k; crown.scale.set(q * .95, q * 1.35, q * .95); }
      rip.forEach((m, i) => { if (ripT[i] < 7) { ripT[i] += dt; u(m).uG.value = ripT[i]; m.visible = true; } else m.visible = false; });
    }
  };
});

/* The ball's path as a ribbon of light. Gold: struck pure. Blue: a slice. Red: a hook. White: everything between. */
Moments.part('trail', (K, api) => {
  const T = K.T, V3 = K.V3, { mat, add, val, u, small, clamp } = K, N = small ? 150 : 260;
  const INK = { gold: [[2.1, 1.02, .03], [3.4, 2.2, .45]], slice: [[.01, .2, 1.9], [.25, 1.3, 3.6]], hook: [[1.9, .02, .02], [3.2, .4, .25]], plain: [[.95, .95, .92], [2.2, 2.2, 2.1]] };
  const g = new T.BufferGeometry(), pos = new Float32Array(N * 6), uvs = new Float32Array(N * 6), ix = []; for (let i = 0; i < N - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); g.setIndex(ix); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aU', new T.BufferAttribute(uvs, 3));
  const m = add(g, mat({ uK: val(0), uBody: val(new V3()), uCore: val(new V3()), uL: val(1), uHd: val(0) }, 'attribute vec3 aU;varying vec3 q;varying float nr;void main(){q=aU;vec4 m=modelViewMatrix*vec4(position,1.);nr=smoothstep(3.,10.,-m.z);gl_Position=projectionMatrix*m;}',
    `varying vec3 q;varying float nr;uniform float uK,uL,uHd;uniform vec3 uBody,uCore;void main(){float x=abs(q.y),s=q.z;float tail=smoothstep(0.,min(14.,uL*.3),s),head=1.-smoothstep(uL-uHd-2.,uL-uHd,s)*step(.01,uHd);float w=.40*(.35+.65*tail);
float fw=fwidth(q.y)+.001;float body=1.-smoothstep(w-fw,w+fw,x),core=smoothstep(w*.5,w*.05,x),halo=pow(max(0.,1.-x),2.6)*.42;float run=.78+.42*pow(nn(vec2(s*.55-uT*7.,3.)),2.)*1.6;
float k=uK*nr*(.3+.7*tail)*head;vec3 c=(uBody*body*.85+uCore*core*run*.55+uBody*halo*.55)*k;gl_FragColor=lit(c,(body*.88+halo*.35*(1.-body))*k);}`), 18);
  let cur = null, pts = [], fade = 0, kind = 'plain', fire = false, len = 0; const B = new V3(), C = new V3(), cam = K.cam;
  /* how the ball really bends, in degrees the spin is tilted, read off the shot itself. + is away from the player */
  function read(s) {
    const b = s.live, r = s.last || {}, bend = Math.asin(clamp(-(b.ay || 0), -1, 1)) * 57.3 * (s.left ? -1 : 1), bad = s.G.contact; if (bend > 7) return 'slice'; if (bend < -10) return 'hook'; return !bad && r.score >= 82 ? 'gold' : 'plain';
  }
  return {
    get kind() { return kind; }, ink: INK,
    stop() { m.visible = false; cur = null; pts = []; fade = 0; },
    frame(dt, t, s) {
      const b = s.live, on = api.on(); if (s.line && on) s.line.visible = false; if (!on) { m.visible = false; return; }
      if (b && b !== cur && s.phase === 'flight') { cur = b; pts = []; len = 0; if (s.G.club.putt) { fade = 0; } else { kind = read(s); fade = 1; const f = s.G.from; pts.push([f.x, s.scene3.height(f.x, f.z) + .04, f.z, 0]); const c = INK[kind]; u(m).uBody.value.set(...c[0]); u(m).uCore.value.set(...c[1]); const r = s.last || {}; fire = r.score >= 82 && !s.G.contact && s.G.club.carry * (r.pw || 0) > 90; } }
      if (s.phase === 'address' || s.phase === 'wait' && !b || s.busy) fade = Math.max(0, fade - dt * 3); else if (s.phase === 'wait') fade = Math.max(0, fade - dt * .35);
      if (!pts.length || fade <= 0) { m.visible = false; return; }
      if (b && b === cur && !b.done) { const l = pts[pts.length - 1], d = Math.hypot(b.x - l[0], b.y - l[1], b.z - l[2]); if (d > .5) { len = l[3] + d; pts.push([b.x, b.y + .03, b.z, len]); if (pts.length > N) { const keep = pts.filter((p, i) => i % 2 === 0 || i === pts.length - 1 || i > pts.length - 12); pts = keep; } } }
      const n = pts.length; if (n < 2) { m.visible = false; return; }
      for (let i = 0; i < N; i++) { const k = Math.min(i, n - 1), p = pts[k], a = pts[Math.max(0, k - 1)], e = pts[Math.min(n - 1, k + 1)]; B.set(e[0] - a[0], e[1] - a[1], e[2] - a[2]); C.set(p[0], p[1], p[2]).sub(cam.position); const w = clamp(C.length() * .022, .07, 4); C.cross(B); const l = C.length() || 1, j = i * 6; C.multiplyScalar(w / l); pos[j] = p[0] + C.x; pos[j + 1] = p[1] + C.y; pos[j + 2] = p[2] + C.z; pos[j + 3] = p[0] - C.x; pos[j + 4] = p[1] - C.y; pos[j + 5] = p[2] - C.z; uvs[j] = k; uvs[j + 1] = 1; uvs[j + 2] = p[3]; uvs[j + 3] = k; uvs[j + 4] = -1; uvs[j + 5] = p[3]; }
      g.attributes.position.needsUpdate = g.attributes.aU.needsUpdate = true; u(m).uL.value = len; u(m).uHd.value = fire && s.phase === 'flight' && b && !b.landed ? 9 : 0; u(m).uK.value = fade; m.visible = true;
    }
  };
});
