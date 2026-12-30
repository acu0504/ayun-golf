/* What the ball and the club do to the ground (impacts), and the coloured line the ball draws in the air (trail). */
Moments.part('impacts', (K, api) => {
  const T = K.T, { mat, add, val, u, small, grit, clamp, ss } = K, R = Math.random;
  /* three ways for the ground to answer, one per shot. 0: a crown of water, a sheet of sand. 1: straight up, a tall jet. 2: low and wide, an open flower. FO, UP, SP scale how far, how high and how broad the bits fly */
  let look = 0; const FO = [1, .42, 1.25], UP = [1, 1.38, .60], SP = [1, .62, 1.75];
  /* the sheet of water thrown up round the ball: a crown with a ragged edge, thin as glass */
  const crown = add(new T.CylinderGeometry(1, 1, 1, small ? 40 : 72, small ? 8 : 12, true).translate(0, .5, 0), mat({ uA0: val(0), uK: val(1), uLk: val(0) }, `uniform float uA0,uK,uLk;varying vec2 q;varying vec3 nV,wV;varying float ed;void main(){q=uv;float a=uv.x*6.28318,l=uA0;vec2 c=vec2(cos(a),sin(a));
float tooth=nn(c*4.5+uK*7.)*.6+pow(nn(c*11.+uK*3.),2.)*.8;float rise=sin(3.14159*pow(clamp(l,0.,1.),.62));float H=rise*(.28+.85*tooth);float R=.16+.72*sqrt(l);float y=uv.y;vec3 p=vec3(c.x,0.,c.y)*(R*(1.+.95*y*y*(.35+l))+.05*nn(c*7.+y*3.)*y);p.y=y*H-.03;
if(uLk>1.5){float pt=pow(.5+.5*cos(a*7.+uK*9.),1.6);R=.20+1.75*pow(l,.6);p=vec3(c.x,0.,c.y)*(R*(.72+.62*y*(.35+.65*pt)*(.5+l))+.04*nn(c*9.+y*3.));p.y=y*rise*(.20+1.05*pt+.22*nn(c*13.+uK))*(1.-.30*y*l)-.03;}
else if(uLk>.5){float up=sin(3.14159*pow(clamp(l,0.,1.),.70)),w=nn(vec2(a*1.6+uK,y*5.-l*7.))-.5;R=.40*pow(1.-y,3.5)*(.5+l)+.085*(1.-.55*y)*(1.+.5*w)+.07*smoothstep(.72,.93,y)*(.4+l);p=vec3(c.x,0.,c.y)*R+vec3(.09*w*y,0.,.07*sin(y*7.+uK*3.)*y);p.y=y*up*(3.1+.35*nn(c*3.+uK*5.))-.03;}
ed=y;vec4 m=modelViewMatrix*vec4(p,1.);nV=normalize(normalMatrix*normalize(vec3(c.x,-.45,c.y)));wV=normalize(m.xyz);gl_Position=projectionMatrix*m;}`,
    `uniform float uA0,uK;varying vec2 q;varying vec3 nV,wV;varying float ed;void main(){float f=1.-abs(dot(normalize(nV),wV));vec2 c=vec2(cos(q.x*6.28318),sin(q.x*6.28318));float st=nn(vec2(c.x*9.+c.y*5.,ed*3.6-uA0*3.)+uK)*.6+nn(vec2(c.y*22.-c.x*12.,ed*8.-uA0*5.))*.4;
float thin=smoothstep(.95,.25,ed*(.55+uA0*.9)+(st-.5)*.9);float a=(.18+.5*f*f+.55*smoothstep(.52,.75,st)+.35*smoothstep(.7,1.,ed))*thin*smoothstep(1.,.62,uA0)*smoothstep(0.,.16,ed)*smoothstep(1.,.72,ed);vec3 k=mix(vec3(.16,.24,.26),vec3(.86,.94,.96),clamp(f*f*.7+smoothstep(.45,.8,st)*.8,0.,1.));a*=.72;gl_FragColor=lit(k*a,a*.92);}`), 18);
  /* ripples: rings that run out over the water, each with a bright side and a dark side */
  const rip = [0, 1, 2].map(() => add(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mat({ uG: val(0), uS: val(8), uP: val(1) }, 'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    `varying vec2 q;uniform float uG,uS,uP;void main(){vec2 p=q*uS;float r=length(p);if(r>uS)discard;p+=(vec2(nn(p*1.3),nn(p*1.3+9.))-.5)*.16;r=length(p);float F=1.25*uG,w=0.;float inn=max(0.,F*.25-.5);float env=smoothstep(F+.35,F-.15,r)*smoothstep(inn-.3,inn+.7,r)*exp(-max(0.,F-r)*.42);float ph=(r-F)*(10.-min(5.,uG*1.4));w=sin(ph)*env;float s=cos(ph)*env;vec2 d=r>.01?p/r:vec2(0.);float side=dot(d,normalize(vec2(-.74,-.67)));float hi=max(0.,s*(.55+.45*side)),lo=max(0.,-s);float k=uP*exp(-uG*.42)*smoothstep(uS,uS*.7,r);float fo=nn(p*7.)*.55+nn(p*17.+4.)*.45,ring=exp(-pow((r-.12-min(.55,uG*.9))*4.5,2.))+.8*exp(-r*r*9.);float foam=smoothstep(.62-.3*ring,.85-.25*ring,fo)*min(1.,ring*1.3)*smoothstep(1.1,.05,uG)*.5;
vec3 c=vec3(.95,1.,1.)*(pow(hi,1.4)*.62*k+foam*uP);gl_FragColor=lit(c,clamp(lo*.8*k+foam*.6+hi*.25*k,0.,.9));}`, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), 17));
  let cur = null, bounced = 0, wasV = 0, spT = 9, ripT = [99, 99, 99], ri = 0, rings = [], jet = 0, sp = { x: 0, y: 0, z: 0, k: 1 }, flown = false;
  const ray = new T.Raycaster(), down = new T.Vector3(0, -1, 0); ray.layers.enable(1);
  function sheet(sc, x, z) { ray.set(new T.Vector3(x, 400, z), down); const l = []; for (const m of sc.group.children) if (m.isMesh && !m.isInstancedMesh && m.material.uniforms && m.material.uniforms.uSun && m.geometry.type === 'ShapeGeometry') l.push(m); const h = ray.intersectObjects(l, false)[0]; return h ? h.point.y : K.height(x, z) + 1; }
  const ripple = (x, y, z, size, p) => { const i = ri++ % 3, m = rip[i]; m.position.set(x, y + .015, z); m.scale.set(size, 1, size); u(m).uS.value = size; u(m).uP.value = p; ripT[i] = 0; };

  /* everything thrown up is carried a little by the wind of the hole */
  let wx = 0, wz = 0; const wind = s => { const w = s.G.wind; wx = w ? w.x * .16 : 0; wz = w ? w.z * .16 : 0; };
  const water = (x, y, z, v, dx, dz) => {
    const k = clamp(v / 24, .45, 1.15), q0 = k ** .5; sp = { x, y, z, k }; spT = 0; jet = 1; crown.position.set(x, y, z); u(crown).uK.value = R() * 5; ripple(x, y, z, 8, .8); rings = look === 2 ? [[.16, .7], [.42, .55]] : [[.6, .5]]; u(crown).uLk.value = look;
    const jt = look === 1, fl = look === 2, tn = R() * 6.283;
    const W = (q, a = .8) => [.50 + .42 * q, .58 + .38 * q, .62 + .36 * q, a];
    /* the crown breaks up into drops: many tiny, a few heavy, thrown out low and falling back within half a second */
    grit(200, x, y, z, (r, a, s) => { let o = .10 + .12 * s, up = (1.2 + 3.2 * r * r) * q0, f = .5 + 1.3 * s; if (jt) { o *= .45; up = (1.6 + 5.6 * r) * q0; f = .12 + .55 * s * s; } else if (fl) { a = tn + (Math.floor(s * 7) + (R() + R() - 1) * .34) * .8976; up = (.9 + 2.1 * r) * q0; f = 1.5 + 2.1 * R(); } return { x: Math.cos(a) * o, z: Math.sin(a) * o, vx: Math.cos(a) * f + dx * .5, vz: Math.sin(a) * f + dz * .5, vy: up, life: 2 * up / 9.8 + .05, size: .006 + .019 * R() ** 4, kind: 0, c: W(s), floor: y, drag: .5, wait: .05 * R() }; });
    /* spray so fine that it hangs and drifts */
    grit(9, x, y, z, (r, a, s) => ({ x: Math.cos(a) * .15, z: Math.sin(a) * .15, y: .1 + .2 * s, vx: Math.cos(a) * .5 * s + wx, vz: Math.sin(a) * .5 * s + wz, vy: (.6 + 1.6 * r) * k, life: .7 + .6 * r, size: .14 + .2 * s, kind: 1, c: [.8, .88, .9, .15], g: -1.6, drag: 1.6, wait: .05 * R() }));
  };
  /* the hole in the water closes and pushes one thin column up, which breaks into beads */
  const column = () => grit(look === 1 ? 90 : 60, sp.x, sp.y, sp.z, (r, a, s) => { const up = (1.6 + 3.5 * Math.sqrt(r)) * sp.k ** .5 * [1, 1.35, .7][look]; return { x: Math.cos(a) * .03, z: Math.sin(a) * .03, vx: Math.cos(a) * .07 * s, vz: Math.sin(a) * .07 * s, vy: up, life: 2 * up / 9.8, size: .011 + .02 * s * (1 - .5 * r), kind: 0, c: [.66, .76, .8, .85], floor: sp.y, drag: .12, wait: .05 * R() }; });

  /* sand: a thin sheet of grains that leaves low and forward and falls in an arc, and the fine dust the wind takes */
  const sand = (x, y, z, dx, dz, k, spread) => { const F = FO[look], U = UP[look]; spread = Math.min(6.2, spread * SP[look]);
    const S = (b, a = 1) => [.80 * b, .655 * b, .455 * b, a], n = Math.round(900 * Math.min(1.2, k)), ro = Math.sqrt(k);
    const way = (e, f) => [(dx * Math.cos(e) - dz * Math.sin(e)) * f, (dz * Math.cos(e) + dx * Math.sin(e)) * f];
    grit(n, x, y + .02, z, (r, a, s) => {      // the middle of the sheet goes fastest, the edges fold over
      const e = (r + R() - 1) * .5 * spread, mid = 1 - Math.abs(e / spread) * 1.3, l = .45 + .55 * s, f = (1.5 + 3.6 * mid) * l * ro + R() * .5, up = (1.5 + 3.4 * mid) * (.35 + .65 * l) * ro * (.75 + .5 * R()) * U, [vx, vz] = way(e, f * F);
      return { x: Math.cos(a) * .07, z: Math.sin(a) * .07, vx: vx + wx * .5, vz: vz + wz * .5, vy: up, life: .45 + up / 4.6, size: .004 + .008 * R() ** 3, kind: 2, c: S(.62 + .6 * R()), floor: y, drag: .9 }; });
    grit(Math.round(44 * k), x, y + .05, z, (r, a, s) => { const [vx, vz] = way((s - .5) * spread, (.5 + 3.2 * r) * ro * F); return { vx: vx + wx, vz: vz + wz, vy: (1 + 2.6 * R()) * ro * U, life: .6 + .5 * r, size: (.08 + .13 * s) * ro, kind: 1, c: S(1.02, .42), g: -4.4, drag: 1.5, floor: y + .06 }; });
    grit(Math.round(12 * k), x, y + .08, z, (r, a, s) => { const [vx, vz] = way((s - .5) * spread * .7, (.5 + 1.8 * r) * ro * F); return { vx: vx + wx * 2, vz: vz + wz * 2, vy: (.35 + .5 * R()) * (look === 1 ? 2.6 : 1), life: 1.3 + 1.2 * r, size: .24 + .26 * s, kind: 1, c: S(1.12, .11), g: .03, drag: 1.5, floor: y + .1, wait: .06 * R() }; });
  };
  /* turf: a thin divot that flips away in one piece, torn blades and crumbs of soil */
  const turf = (x, y, z, dx, dz, k, spread, soil = 1) => {
    spread = Math.min(6.2, spread * SP[look]); const U = UP[look], ro = Math.sqrt(k), go = (s, f0, f1) => { const e = (s + R() - 1) * .5 * spread, f = (f0 + f1 * R()) * ro * FO[look]; return [(dx * Math.cos(e) - dz * Math.sin(e)) * f, (dz * Math.cos(e) + dx * Math.sin(e)) * f]; };
    grit(Math.round(150 * k), x, y + .02, z, (r, a, s) => { const [vx, vz] = go(s, .6, 3.6), up = (.9 + 3 * R()) * ro * U, t = R(); return { x: Math.cos(a) * .06, z: Math.sin(a) * .06, vx: vx + wx, vz: vz + wz, vy: up, life: .6 + up / 4.4, size: (.012 + .02 * R() ** 2) * [1, .85, 1.45][look], kind: 3, c: t < .8 ? [.07 + .10 * t, .16 + .14 * t, .025 + .03 * t] : [.30, .27, .11], floor: y + .01, drag: 1.7 }; });
    if (soil) grit(Math.round(210 * k * soil), x, y + .02, z, (r, a, s) => { const [vx, vz] = go(s, .8, 4.2), up = (.8 + 2.9 * R()) * ro * U, b = .6 + .6 * R(); return { vx, vz, vy: up, life: .4 + up / 4.8, size: (.006 + .015 * R() ** 3) * [1, 1.5, .85][look], kind: 2, c: [.17 * b, .105 * b, .055 * b], floor: y, drag: .6 }; });
  };
  /* the divot itself and the scar it leaves: lit and shaded like the ground it came from */
  const pg = new T.SphereGeometry(1, 14, 8), sc = new T.Color(); { const p = pg.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), n = Math.sin(X * 9 + Z * 7) * .5 + Math.sin(Z * 17 - X * 5) * .5, q = 1 + .16 * n; p.setXYZ(i, X * .062 * q, Y > 0 ? .006 + .006 * n * Y : Y * .010 * (1 + .5 * n), Z * .034 * q); const t = Y > .05, b = .75 + .35 * n; c.set(t ? [.24 * b, .48 * b, .10 * b] : [.34 * b, .22 * b, .12 * b], i * 3); } pg.setAttribute('color', new T.BufferAttribute(c, 3)); pg.computeVertexNormals(); }
  const plug = new T.Mesh(pg, new T.MeshLambertMaterial({ vertexColors: true })); plug.visible = false; plug.castShadow = true; plug.frustumCulled = false; K.root.add(plug);
  const scar = add(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mat({ uK: val(1), uSd: val(0) }, 'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', 'varying vec2 q;uniform float uK,uSd;void main(){float r=length(q*vec2(1.,1.+.35*q.y))+(nn(q*5.+uSd)-.5)*.42+(nn(q*15.+uSd)-.5)*.3;float a=smoothstep(.80,.62,r)*uK;if(a<.01)discard;float n=nn(q*vec2(9.,26.)+uSd);gl_FragColor=lit(mix(vec3(.052,.032,.016),vec3(.13,.082,.045),n)*(.55+.6*smoothstep(-.6,.7,q.x))*a,a*.92);}', { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), 16);
  const fly = { on: 0, t: 0, v: [0, 0, 0], w: [0, 0, 0], rest: 0 };
  const divot = (s, x, y, z, dx, dz, k) => { const g = s.scene3, a = Math.atan2(dx, dz), e = (R() - .5) * .3, f = (2.6 + 2.2 * R()) * Math.sqrt(k); plug.position.set(x, y + .03, z); plug.rotation.set(0, a + Math.PI / 2, 0); plug.scale.setScalar(.75 + .45 * k); plug.visible = true; Object.assign(fly, { on: 1, t: 0, rest: 0, g, v: [(dx * Math.cos(e) - dz * Math.sin(e)) * f, (1.7 + 1.2 * R()) * Math.sqrt(k) * [1, 1.3, .75][look], (dz * Math.cos(e) + dx * Math.sin(e)) * f], w: [(R() - .5) * 6, (R() - .5) * 8, -7 - 6 * R()] });
    scar.position.set(x + dx * .07, y + .012, z + dz * .07); const h1 = g.height(x + dx * .3, z + dz * .3) - g.height(x - dx * .2, z - dz * .2); scar.rotation.set(-Math.atan2(h1, .5), a, 0, 'YXZ'); scar.scale.set(.042 + .02 * k, 1, .10 + .05 * k); u(scar).uSd.value = R() * 40; u(scar).uK.value = 1; scar.visible = true; };
  const tumble = dt => { fly.t += dt; if (!fly.rest) { const v = fly.v; v[1] -= 9.8 * dt; const d = Math.exp(-.35 * dt); v[0] *= d; v[2] *= d; plug.position.x += v[0] * dt; plug.position.y += v[1] * dt; plug.position.z += v[2] * dt; plug.rotation.x += fly.w[0] * dt; plug.rotation.y += fly.w[1] * dt; plug.rotation.z += fly.w[2] * dt; const h = fly.g.height(plug.position.x, plug.position.z) + .012; if (plug.position.y < h && v[1] < 0) { plug.position.y = h; if (v[1] < -1.6) { v[1] *= -.18; v[0] *= .35; v[2] *= .35; fly.w = fly.w.map(q => q * .4); } else { fly.rest = 1; plug.rotation.x = R() < .5 ? .08 : Math.PI - .06; plug.rotation.z = .05; } } } if (fly.t > 14) { u(scar).uK.value = Math.max(0, 1 - (fly.t - 14)); if (fly.t > 15) clear(); } }, clear = () => { fly.on = 0; plug.visible = scar.visible = false; };

  function hit(s, b, v, first) {      // the ball comes down
    const x = b.x, z = b.z, l = Math.hypot(b.vx, b.vz) || 1, dx = b.vx / l, dz = b.vz / l, f = s.scene3.surface(x, z), y = s.scene3.height(x, z), k = clamp(v / 22, .12, 1.1);
    wind(s); if (f === 3) sand(x, y, z, dx, dz, .16 + .42 * k, 3.6); else if (f === 2) turf(x, y, z, dx, dz, .16 * k + (first ? .05 : 0), 5, .25); else if (f !== 4) turf(x, y, z, dx, dz, (first ? .42 : .2) * k + .03, 3.4, f === 0 ? .5 : .9);
  }
  function strike(s) {                // the club goes through the ground
    const g = s.G, c = g.club, b = g.from; if (!c || c.putt || !b) return; const dx = Math.sin(g.aim), dz = -Math.cos(g.aim), y = s.scene3.height(b.x, b.z), f = g.teed ? 5 : s.scene3.surface(b.x, b.z), fat = /fat/i.test(g.contact || ''), thin = /thin|top/i.test(g.contact || ''), p = clamp((s.last && s.last.pw || .7), .25, 1.05), x = b.x + dx * .04, z = b.z + dz * .04;
    wind(s); if (f === 3) sand(x, y, z, dx, dz, thin ? .4 : (.62 + .5 * p) * (fat ? 1.15 : 1), 1.5); else if (f === 5) { if (c.id === 'D') turf(x, y, z, dx, dz, .1, 1.6, 0); else turf(x, y, z, dx, dz, .6 * p, 1.1); } else if (f !== 4 && f !== 2) { const q = thin ? .15 : (.5 + .6 * p) * (fat ? 1.35 : 1); turf(x, y, z, dx, dz, q, 1, f === 0 ? .8 : 1); if (!thin) divot(s, x, y, z, dx, dz, q); }
  }

  return {
    water, sand, turf, set look(i) { look = i; },
    stop() { crown.visible = false; rip.forEach(m => m.visible = false); spT = 9; ripT.fill(99); rings = []; cur = null; clear(); },
    frame(dt, t, s) {
      if (!s.scene3) return; const b = s.live, on = api.on();
      if (b && b !== cur && s.phase === 'flight') { cur = b; look = K.look('impacts', 3); bounced = 0; wasV = 0; flown = !!b.air; clear(); if (on) strike(s); }
      if (b && b === cur) {
        if ((b.bounced || 0) > bounced && bounced < 3) { bounced = b.bounced; if (on && flown) hit(s, b, Math.max(2, -wasV), bounced === 1); }
        if (b.done === 'water') { cur = null; if (on) { const l = Math.hypot(b.vx, b.vz) || 1, v = Math.max(5, Math.hypot(wasV, l)); wind(s); water(b.x, sheet(s.scene3, b.x, b.z), b.z, v, b.vx / l, b.vz / l); } }
        wasV = b.vy;
      }
      if (fly.on) { if (fly.g !== s.scene3 || !on) clear(); else tumble(dt); } if (spT < 4) { spT += dt; if (jet && spT > .24) { jet = 0; column(); } while (rings.length && spT > rings[0][0]) ripple(sp.x, sp.y, sp.z, 9, rings.shift()[1]); }
      const l = spT / [.62, .92, .74][look]; crown.visible = l < 1; if (l < 1) { u(crown).uA0.value = l; const q = .50 + .2 * sp.k; crown.scale.set(q, q * 1.15, q); }
      rip.forEach((m, i) => { if (ripT[i] < 7) { ripT[i] += dt; u(m).uG.value = ripT[i]; m.visible = true; } else m.visible = false; });
    }
  };
});

/* The ball's path as a thin line, like the tracer of a broadcast, that fades with age. The colour is the message and never changes; only what the line is made of does: 0 a clean line, 1 a ribbon of coloured smoke, 2 two threads wound round each other with sparks on them, 3 for the month's best three: the coloured line between two bands of gold (the champion), silver or bronze, with stars in it that rain from the ball. Gold: struck pure. Blue: a slice. Red: a hook. White: everything between. */
Moments.part('trail', (K, api) => {
  const T = K.T, V3 = K.V3, { mat, add, val, u, small, clamp } = K, N = small ? 150 : 260;
  const INK = { gold: [[1.02, .66, .20], [1.25, .98, .55]], slice: [[.16, .40, .86], [.45, .74, 1.15]], hook: [[.92, .20, .14], [1.15, .52, .42]], plain: [[.80, .82, .82], [1.05, 1.05, 1.05]] };
  const g = new T.BufferGeometry(), pos = new Float32Array(N * 6), uvs = new Float32Array(N * 6), ix = []; for (let i = 0; i < N - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); g.setIndex(ix); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aU', new T.BufferAttribute(uvs, 3));
  const m = add(g, mat({ uK: val(0), uBody: val(new V3()), uCore: val(new V3()), uL: val(1), uHd: val(0), uLk: val(0), uMt: val(new V3()), uN: val(0) }, 'attribute vec3 aU;varying vec3 q;varying float nr;void main(){q=aU;vec4 m=modelViewMatrix*vec4(position,1.);nr=smoothstep(3.,10.,-m.z);gl_Position=projectionMatrix*m;}',
    `varying vec3 q;varying float nr;uniform float uK,uL,uHd,uLk,uN;uniform vec3 uBody,uCore,uMt;void main(){vec3 au=vec3(0.);float x=abs(q.y),s=q.z;float tail=smoothstep(0.,min(14.,uL*.3),s),head=1.-smoothstep(uL-uHd-2.,uL-uHd,s)*step(.01,uHd);float old=smoothstep(uL,0.,s),w=.42*(.55+.45*tail);float fw=fwidth(q.y)+.001;float body=1.-smoothstep(w-max(fw,.16),w+max(fw,.16),x),halo=pow(max(0.,1.-x),3.)*.10;

float k=uK*nr*tail*head*mix(.80,.22,old);float hot=body*(1.-old)*.6;
if(uLk>2.5){float ag=smoothstep(uL,max(0.,uL-60.),s),e=max(fw,.05),y0=mix(.34,.62,ag)+.10*sin(s*.32-uN*2.4),d=abs(x-y0),rail=1.-smoothstep(.055-e*.6,.055+e,d);body=(1.-smoothstep(.11-e*.6,.11+e,x))*.95;halo=pow(max(0.,1.-x/.5),2.)*.18;
float wave=.62+.38*sin(s*.42-uN*7.),veil=smoothstep(y0,.15,x)*step(x,y0)*.16*(1.-ag*.6);float sl=s*.40-uN*.35,id=floor(sl),g=h1(id*4.3),yy=(h1(id*7.9)-.5)*1.1,gt=pow(.5+.5*sin(uN*(2.+3.*g)+g*40.),3.);vec2 v=vec2((fract(sl)-.5)*2.4,(q.y-yy)*2.2);float r=length(v),st=max(smoothstep(.10,.0,abs(v.x))*smoothstep(.75,.0,abs(v.y)),smoothstep(.10,.0,abs(v.y))*smoothstep(.75,.0,abs(v.x)))+smoothstep(.24,.0,r);st*=gt*step(.18,g)*smoothstep(.8,.3,fwidth(sl));
au=uMt*(rail*wave+exp(-d*d*30.)*.34+pow(1.-min(x,1.),2.)*.20*(1.-ag*.7)+veil)+(uMt*1.1+vec3(.8))*st;hot=mix(hot,.5,.4);k*=1.18;}
else if(uLk>1.5){float fs=fwidth(s*.85),y0=.60*cos(s*.85)*smoothstep(1.2,.3,fs),d1=abs(q.y-y0),d2=abs(q.y+y0),e=max(fw,.06),th=.135;float front=smoothstep(-.45,.45,sin(s*.85)),a1=1.-smoothstep(th-e,th+e,d1),a2=1.-smoothstep(th-e,th+e,d2);body=max(a1*(.55+.45*front),a2*(1.-.45*front));halo=(exp(-d1*d1*22.)+exp(-d2*d2*22.))*.13;float sl=s*1.6,id=floor(sl),g=h1(id*3.7),yy=(h1(id*5.1)-.5)*1.5,gt=pow(.5+.5*sin(uN*(3.+3.*g)+g*40.),6.);vec2 v=vec2((fract(sl)-.5)*.9,(q.y-yy)*1.5);float sp=smoothstep(.42,.02,length(v))*step(.45,g)*gt*smoothstep(.9,.35,fwidth(sl));k*=1.12;hot=max(a1*front,a2*(1.-front))*.22+sp;body=max(body,sp);}
else if(uLk>.5){float ag=smoothstep(uL,max(0.,uL-42.),s),n=nn(vec2(s*.8-uN*.5,q.y*1.8+3.))*.6+nn(vec2(s*2.3+uN*.4,q.y*3.6-uN*.4))*.4,wd=mix(.26,.92,ag),yy=q.y+(nn(vec2(s*.55,uN*.3))-.5)*.95*ag;float f=max(0.,1.-abs(yy)/wd);body=f*smoothstep(.34,.80,n*.95+f*.36)*mix(1.,.85,ag);halo=0.;hot=smoothstep(.5,.85,n)*.35;k*=1.15;}
gl_FragColor=lit((mix(uBody,uCore,hot)*(body+halo)+au)*k,min(1.,body*.94+halo+dot(au,vec3(.28)))*k);}`), 18);
  const METAL = [, [1.30, .86, .24], [.86, 1.0, 1.22], [1.25, .52, .22]], RAIN = [, [1.6, 1.0, .3], [1.15, 1.3, 1.5], [1.6, .75, .35]]; let won = 0, cur = null, pts = [], fade = 0, rain = 0, kind = 'plain', fire = false, len = 0, look = 0; const B = new V3(), C = new V3(), cam = K.cam;
  /* how the ball really bends, in degrees the spin is tilted, read off the shot itself. + is away from the player */
  function read(s) {
    const b = s.live, r = s.last || {}, bend = Math.asin(clamp(-(b.ay || 0), -1, 1)) * 57.3 * (s.left ? -1 : 1), bad = s.G.contact; if (bend > 7) return 'slice'; if (bend < -10) return 'hook'; return !bad && r.score >= 82 ? 'gold' : 'plain';
  }
  return {
    get kind() { return kind; }, ink: INK,
    stop() { m.visible = false; cur = null; pts = []; fade = 0; },
    frame(dt, t, s) {
      const b = s.live, on = api.on(); if (s.line && on) s.line.visible = false; if (!on) { m.visible = false; return; }
      if (b && b !== cur && s.phase === 'flight') { cur = b; pts = []; len = 0; if (s.G.club.putt) { fade = 0; } else { kind = read(s); fade = 1; { const w = K.ult.worn(), l = K.look('trail', 3); won = +(w ? w.star : api.star) || 0; if (!METAL[won]) won = 0; look = won ? 3 : l; u(m).uLk.value = look; if (won) u(m).uMt.value.set(...METAL[won]); } const f = s.G.from; pts.push([f.x, s.scene3.height(f.x, f.z) + .04, f.z, 0]); const c = INK[kind]; u(m).uBody.value.set(...c[0]); u(m).uCore.value.set(...c[1]); const r = s.last || {}; fire = r.score >= 82 && !s.G.contact && s.G.club.carry * (r.pw || 0) > 90; } }
      if (s.phase === 'address' || s.phase === 'wait' && !b || s.busy) fade = Math.max(0, fade - dt * 3); else if (s.phase === 'wait') fade = Math.max(0, fade - dt * .35);
      if (!pts.length || fade <= 0) { m.visible = false; return; }
      if (b && b === cur && !b.done) { const l = pts[pts.length - 1], d = Math.hypot(b.x - l[0], b.y - l[1], b.z - l[2]); if (d > .5) { len = l[3] + d; pts.push([b.x, b.y + .03, b.z, len]); if (pts.length > N) { const keep = pts.filter((p, i) => i % 2 === 0 || i === pts.length - 1 || i > pts.length - 12); pts = keep; } } }
      if (look === 3 && b && b === cur && !b.done && b.air !== false && (rain -= dt) < 0) { rain = .035 * won; const z = clamp(cam.position.distanceTo(B.set(b.x, b.y, b.z)) * .0035, .012, .5); K.grit(2, b.x, b.y, b.z, (r, a, q) => ({ vx: (b.vx || 0) * .12 + Math.cos(a) * z * 9 * r, vz: (b.vz || 0) * .12 + Math.sin(a) * z * 9 * r, vy: (b.vy || 0) * .1 + z * 5 * q, life: .7 + .8 * q, size: z * (.7 + r), g: -2.4, drag: .9, kind: 4, c: r < .3 ? [1.7, 1.5, 1.05] : RAIN[won] })); }
      const n = pts.length; if (n < 2) { m.visible = false; return; }
      for (let i = 0; i < N; i++) { const k = Math.min(i, n - 1), p = pts[k], a = pts[Math.max(0, k - 1)], e = pts[Math.min(n - 1, k + 1)]; B.set(e[0] - a[0], e[1] - a[1], e[2] - a[2]); C.set(p[0], p[1], p[2]).sub(cam.position); const w = clamp(C.length() * .0072, .03, 1.4) * [1, 3.6, 2.3, 3.4][look]; C.cross(B); const l = C.length() || 1, j = i * 6; C.multiplyScalar(w / l); pos[j] = p[0] + C.x; pos[j + 1] = p[1] + C.y; pos[j + 2] = p[2] + C.z; pos[j + 3] = p[0] - C.x; pos[j + 4] = p[1] - C.y; pos[j + 5] = p[2] - C.z; uvs[j] = k; uvs[j + 1] = 1; uvs[j + 2] = p[3]; uvs[j + 3] = k; uvs[j + 4] = -1; uvs[j + 5] = p[3]; }
      g.attributes.position.needsUpdate = g.attributes.aU.needsUpdate = true; u(m).uN.value += dt; u(m).uL.value = len; u(m).uHd.value = fire && s.phase === 'flight' && b && !b.landed ? 9 : 0; u(m).uK.value = fade; m.visible = true;
    }
  };
});
