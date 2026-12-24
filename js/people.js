/* Real-looking golfers: scanned people (Microsoft Rocketbox, MIT) posed by a golf swing worked out from the angle of your own swing. */
const People = (() => {
  const T = THREE, D = Math.PI / 180, V = (x, y, z) => new T.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), UP = V(0, 1, 0), X = V(1, 0, 0), Z = V(0, 0, 1);
  const frame = (y, z) => { const a = y.clone().normalize(), c = z.clone().addScaledVector(a, -z.dot(a)).normalize(), b = a.clone().cross(c); return new T.Matrix4().makeBasis(b, a, c); };   // columns: side, along, across
  const turn = (y0, z0, y1, z1) => new T.Quaternion().setFromRotationMatrix(frame(y1, z1).multiply(frame(y0, z0).transpose()));
  const euler = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x * D, y * D, z * D, 'YXZ'));
  const axis = (v, a) => new T.Quaternion().setFromAxisAngle(v, a * D);

  /* the file: a header, then the skin of the person. Pictures sit beside it */
  function read(buf) {
    const n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); let o = 4 + n; const take = (A, c) => { const a = new A(buf, o, c); o += Math.ceil(c * A.BYTES_PER_ELEMENT / 4) * 4; return a; };
    const g = new T.BufferGeometry(), uv = take(Float32Array, h.v * 2), we = take(Uint16Array, h.v * 4), ix = take(Uint16Array, h.i), q = take(Uint16Array, h.v * 3), nn = take(Int8Array, h.v * 3), jo = take(Uint8Array, h.v * 4), p = new Float32Array(h.v * 3); for (let i = 0; i < p.length; i++) { const b = h.bb[i % 3]; p[i] = b[0] + q[i] / 65535 * (b[1] - b[0]); }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nn, 3, true)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new T.BufferAttribute(jo, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(we, 4, true)); g.setIndex(new T.BufferAttribute(ix, 1));
    return { h, g };
  }

  /* ---- the swing. Everything is for a right-hander facing +z with the target at +x; left-handers are the mirror image ----
     th: angle of the club round the swing, 0 at the ball, up to about 230 at the top, down to -150 at the finish
     pelvis and chest: tilt forward, turn, lean to the side. hip: where the middle of the hips goes. hold: the middle of the grip
     club: direction of the shaft. face: where the face looks. feet: heel lift of the back and the front foot */
  const KEYS = [
    { th: -150, pt: 4, py: 88, pr: 0, ct: 12, cy: 112, cr: 3, hx: .13, hy: -.02, hz: .015, G: [.26, 1.56, -.02], d: [-.75, -.35, -.55], f: [-.35, .9, -.2], head: [6, 70, 0], back: 62, front: 0, roll: 12, lead: .55 },
    { th: -118, pt: 8, py: 72, pr: 2, ct: 22, cy: 84, cr: 10, hx: .11, hy: -.03, hz: 0, G: [.42, 1.4, .3], d: [.1, .95, -.32], f: [-.72, .2, .4], head: [26, 42, -8], back: 44, front: 0, roll: 8, lead: .82 },
    { th: -80, pt: 14, py: 56, pr: 3, ct: 30, cy: 50, cr: 14, hx: .085, hy: -.045, hz: -.03, G: [.52, 1.0, .46], d: [.95, .26, .12], f: [-.25, .45, .75], head: [40, 14, -10], back: 26, front: 0, roll: 5, lead: .97 },
    { th: -40, pt: 18, py: 45, pr: 3, ct: 34, cy: 26, cr: 13, hx: .07, hy: -.05, hz: -.05, G: [.27, .82, .46], d: [.64, -.66, .42], f: [.62, .5, .15], head: [46, 0, -8], back: 12, front: 0, roll: 2, lead: 1 },
    { th: 0, pt: 20, py: 0, pr: 0, ct: 35, cy: 0, cr: 5, hx: 0, hy: -.055, hz: -.075, G: [.035, .78, .4], d: null, f: [1, 0, 0], head: [50, 0, 0], back: 0, front: 0, roll: 0, lead: 1 },
    { th: 45, pt: 20, py: -12, pr: 0, ct: 35, cy: -26, cr: 1, hx: -.01, hy: -.055, hz: -.07, G: [-.24, .84, .44], d: [-.69, -.62, .4], f: [.72, -.55, .4], head: [50, 0, 0], back: 0, front: 0, roll: 0, lead: 1 },
    { th: 90, pt: 20, py: -24, pr: 0, ct: 35, cy: -52, cr: -2, hx: -.02, hy: -.052, hz: -.065, G: [-.44, 1.0, .36], d: [-.97, .16, -.02], f: [.1, -.75, .6], head: [49, 2, 0], back: 0, front: 4, roll: 0, lead: 1 },
    { th: 150, pt: 19, py: -36, pr: 0, ct: 34, cy: -76, cr: -4, hx: -.03, hy: -.05, hz: -.055, G: [-.46, 1.32, .14], d: [-.34, .93, -.2], f: [-.5, -.3, .8], head: [47, 4, 0], back: 0, front: 10, roll: 0, lead: 1 },
    { th: 230, pt: 18, py: -46, pr: 0, ct: 33, cy: -94, cr: -5, hx: -.03, hy: -.05, hz: -.05, G: [-.27, 1.55, -.09], d: [.86, .46, .02], f: [-.36, .62, .6], head: [45, 6, 0], back: 0, front: 16, roll: 0, lead: .97 },
    { th: 270, pt: 18, py: -50, pr: 0, ct: 32, cy: -100, cr: -5, hx: -.03, hy: -.05, hz: -.05, G: [-.2, 1.57, -.12], d: [.98, .02, .14], f: [-.05, .82, .5], head: [44, 8, 0], back: 0, front: 20, roll: 0, lead: .95 }
  ];
  /* length of the shaft below the hands, how far in front of the feet the ball sits, and where the hands hang, by kind of club */
  const CLUB = { wood: [.99, .93, .8, .34], hybrid: [.86, .82, .78, .33], iron: [.79, .72, .765, .32], wedge: [.735, .64, .75, .31], putter: [.72, .5, .77, .27] };
  const kind = (id, putt) => putt ? 'putter' : /^(d|\dw)/i.test(id) ? 'wood' : /^\dh/i.test(id) ? 'hybrid' : /^(pw|gw|sw|lw|aw|w)/i.test(id) ? 'wedge' : 'iron';

  /* a soft edge of sky on cloth and skin, and of sun when it stands behind: dark clothes keep their shape against dark trees */
  const RIM = k => `{float rf=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.6);vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec3 rl=vec3(.30,.36,.44)*(.35+.65*clamp(dot(normal,up)*.5+.5,0.,1.));
#if NUM_DIR_LIGHTS > 0
float bk=clamp(dot(-normalize(vViewPosition),directionalLights[0].direction)*.5+.6,0.,1.);rl+=directionalLights[0].color*.17*bk*clamp(dot(normal,directionalLights[0].direction)+.35,0.,1.);
#endif
outgoingLight+=rl*rf*${k.toFixed(2)}*(.22+diffuseColor.rgb);}
`;
  function make(data, clubs) {
    const { h, g, maps, scarf } = data, man = new T.Group(), body = new T.Group(); man.add(body);
    /* cloth is stored grey; the kit dyes it. The mask says where: red is the shirt (or the scarf), green the trousers, blue the trim */
    const kit = { shirt: { value: new T.Color('#1a1b1e') }, legs: { value: new T.Color('#26272b') }, trim: { value: new T.Color('#c9a04a') }, scarf: { value: new T.Color('#c4a25a') } };
    const M = (n, o = {}) => { const m = new T.MeshStandardMaterial(Object.assign({ map: maps[n + '_color'], normalMap: maps[n + '_normal'] || null, roughnessMap: maps[n + '_roughness'] || null, roughness: maps[n + '_roughness'] ? 1 : n === 'head' ? .68 : .84, metalness: 0, envMapIntensity: .4 }, o)), dye = maps[n + '_mask'];
      if (dye) { m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { dyeMap: { value: dye }, k0: n === 'head' ? kit.scarf : kit.shirt, k1: kit.legs, k2: kit.trim }); sh.fragmentShader = 'uniform sampler2D dyeMap;uniform vec3 k0,k1,k2;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n{vec3 q=texture2D(dyeMap,vMapUv).rgb;float w=min(1.,q.r+q.g+q.b);if(w>.02){vec3 k=(k0*q.r+k1*q.g+k2*q.b)/max(.02,q.r+q.g+q.b);diffuseColor.rgb=mix(diffuseColor.rgb,k*pow(diffuseColor.g/.42,1.35),w);}}').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n{vec3 q=texture2D(dyeMap,vMapUv).rgb;float w=1.-.72*min(1.,q.r+q.g+q.b);material.specularColor*=w;material.specularF90*=w;}').replace('#include <opaque_fragment>', RIM(.9) + '#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'dye'; } else { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', RIM(.45) + '#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'rim'; } return m; };
    const mats = h.g.map(([n]) => n === 'opacity' ? M(n, { alphaTest: .38, side: T.DoubleSide, roughness: .72, alphaToCoverage: true }) : M(n)), fringe = scarf && mats[h.g.findIndex(q => q[0] === 'opacity')];
    if (!g.groups.length) {                       // the front hand wears a white glove: its triangles get their own material
      const j = g.attributes.skinIndex, w = g.attributes.skinWeight, isL = h.bones.map(b => /^L (Hand|Finger)/.test(b.n)), on = i => { let q = 0; for (let k = 0; k < 4; k++) if (isL[j.array[i * 4 + k]]) q += w.array[i * 4 + k]; return q > 32000; }, ix = g.index.array;
      h.g.forEach(([n, s, c], i) => { if (n !== 'body') return g.addGroup(s, c, i); const a = [], b = []; for (let q = s; q < s + c; q += 3) (on(ix[q]) && on(ix[q + 1]) && on(ix[q + 2]) ? b : a).push(ix[q], ix[q + 1], ix[q + 2]); ix.set(a, s); ix.set(b, s + a.length); g.addGroup(s, a.length, i); g.addGroup(s + a.length, b.length, h.g.length); });
    }
    mats.push(new T.MeshStandardMaterial({ color: '#f1f0ec', roughness: .62, normalMap: maps.body_normal, normalScale: new T.Vector2(.5, .5), envMapIntensity: .4 }));
    const bones = h.bones.map(b => { const o = new T.Bone(); o.name = b.n; o.position.fromArray(b.t); o.quaternion.fromArray(b.q); return o; }); h.bones.forEach((b, i) => b.p >= 0 && bones[b.p].add(bones[i])); body.add(bones[0]);
    const skin = new T.SkinnedMesh(g, mats); skin.frustumCulled = false; skin.castShadow = skin.receiveShadow = true; body.add(skin); body.updateMatrixWorld(true);
    skin.bind(new T.Skeleton(bones), new T.Matrix4());
    const B = n => bones[h.bones.findIndex(b => b.n === n)], at = n => B(n).getWorldPosition(new T.Vector3()), rest = new Map(bones.map(b => [b, b.getWorldQuaternion(new T.Quaternion())]));
    const R = {}, need = 'Pelvis,Spine,Spine1,Spine2,Neck,Head'.split(','); for (const s of ['L', 'R']) for (const n of ['Thigh', 'Calf', 'Foot', 'Toe0', 'Clavicle', 'UpperArm', 'Forearm', 'Hand']) need.push(s + ' ' + n); for (const n of need) R[n] = at(n);
    const len = (a, b) => R[a].distanceTo(R[b]), pel0 = R.Pelvis.clone();
    // turn a bone so that, from standing upright, it has rotated by q in the golfer's own space
    const wq = new Map(), wp = new Map(), tq = new T.Quaternion(), tv = new T.Vector3();
    const put = (n, q) => { const b = B(n), w = q.clone().multiply(rest.get(b)); wq.set(b, w); const p = wq.get(b.parent) || rest.get(b.parent) || tq.identity(); b.quaternion.copy(p).invert().multiply(w); };
    const spot = n => { const b = B(n), p = b.parent, pp = wp.get(p); const o = tv.copy(b.position).applyQuaternion(wq.get(p)).add(pp).clone(); wp.set(b, o); return o; };
    const limb2 = (a, b, l1, l2, pole) => {      // where the knee or elbow goes
      const d = b.clone().sub(a), L = clamp(d.length(), .05, (l1 + l2) * .9995); d.normalize(); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); return { mid: a.clone().addScaledVector(d, x).addScaledVector(p, y), end: a.clone().addScaledVector(d, L), p };
    };
    // fingers closed round the grip
    const curl = (s, k) => { const sg = 1; for (let f = 0; f < 5; f++) for (let j = 0; j < 3; j++) { const b = B(`${s} Finger${f}${j || ''}`); if (!b) continue; const r = b.userData.r || (b.userData.r = b.quaternion.clone()); const a = f ? [58, 78, 48][j] : [16, 28, 26][j]; b.quaternion.copy(r).multiply(axis(Z, sg * a * k)); if (!f && !j) b.quaternion.multiply(axis(X, s === 'L' ? 18 : -18)).multiply(axis(UP, s === 'L' ? 14 : -14)); } };
    curl('L', 1); curl('R', 1);

    if (!scarf) {                                 // a cap that fits the head it goes on, with the TrueArc ring on the front
      const p = g.attributes.position, hp = R.Head, seen = new Set(); let top = -9, w = 0, zf = -9, zb = 9; const hi = h.g.find(q => q[0] === 'head'), ix = g.index.array; for (let i = hi[1]; i < hi[1] + hi[2]; i++) seen.add(ix[i]);
      for (const i of seen) top = Math.max(top, p.getY(i)); for (const i of seen) { const y = p.getY(i), z = p.getZ(i); if (y > top - .1 && y < top - .045) { w = Math.max(w, Math.abs(p.getX(i))); zf = Math.max(zf, z); zb = Math.min(zb, z); } } zb = Math.max(zb, zf - .215);
      const cap = new T.Group(), rx = w + .008, rz = (zf - zb) / 2 + .007, cy = top - .07, ry = .086, cz = (zf + zb) / 2, dome = new T.SphereGeometry(1, 48, 20, 0, 6.2832, 0, 1.62), q = dome.attributes.position, twill = new T.MeshStandardMaterial({ roughness: .86, side: T.DoubleSide, envMapIntensity: .4 }), gold = new T.MeshStandardMaterial({ roughness: .5, metalness: .15 }); twill.color = kit.cap = new T.Color('#17181b'); gold.color = kit.trim.value;
      for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), a = Math.atan2(z, x), sq = 1 + .045 * (1 - y) * Math.max(0, y); q.setXYZ(i, x * rx * sq * (1 - .006 * Math.pow(Math.abs(Math.cos(a * 3)), 24)), y * ry + (y > .3 && z > 0 ? .006 * z : 0), z * rz * sq); } dome.computeVertexNormals();
      const brim = new T.PlaneGeometry(1, 1, 28, 8), b = brim.attributes.position; for (let i = 0; i < b.count; i++) { const a = b.getX(i) * 2.35, f = b.getY(i) + .5, sx = Math.sin(a), cs = Math.cos(a), out = .064 * Math.pow(Math.max(0, cs), .6) * f; b.setXYZ(i, sx * (rx + out * .32), -.002 - f * .016 - .02 * sx * sx * (.35 + f), cs * rz + out); } brim.computeVertexNormals();
      const add = (geo, m) => { const o = new T.Mesh(geo, m); o.castShadow = true; cap.add(o); return o; }; add(dome, twill); add(brim, twill); add(new T.SphereGeometry(.006, 10, 6).scale(1, .5, 1), twill).position.y = ry;
      const mark = new T.Group(); cap.add(mark); mark.position.set(0, ry * .5, rz * .885 + .002); mark.rotation.x = -.5; const ring = new T.Mesh(new T.TorusGeometry(.0135, .0021, 6, 36, 4.9).rotateZ(-.35).scale(1, 1, .5), gold), dot = new T.Mesh(new T.SphereGeometry(.0034, 10, 8), gold); dot.position.set(.008, -.0145, 0); mark.add(ring, dot); const lip = add(new T.TorusGeometry(1, .012, 5, 60).rotateX(Math.PI / 2).scale(rx * 1.002, .12, rz * 1.002), gold); lip.position.y = .001; lip.castShadow = false;
      const hb = B('Head'); cap.position.set(0, cy, cz); cap.rotation.x = .06; cap.updateMatrix(); const mm = hb.matrixWorld.clone().invert().multiply(cap.matrix); mm.decompose(cap.position, cap.quaternion, cap.scale); hb.add(cap);
    }

    /* clubs, hung from the hands. Local: the grip's end is up, the shaft runs down -y, the face looks along +x */
    const club = new T.Group(); body.add(club); const heads = Clubs(club);
    let kd = 'wood', shaft = CLUB.wood[0], state = { th: 0, left: false }, breath = 0;
    const lerpKey = th => { let i = 0; while (i < KEYS.length - 2 && th > KEYS[i + 1].th) i++; const a = KEYS[i], b = KEYS[i + 1], p = KEYS[Math.max(0, i - 1)], n = KEYS[Math.min(KEYS.length - 1, i + 2)], t = clamp((th - a.th) / (b.th - a.th), 0, 1); 
      const cr = (p0, p1, p2, p3) => { const m1 = (p2 - p0) / (b.th - p.th || 1) * (b.th - a.th), m2 = (p3 - p1) / (n.th - a.th || 1) * (b.th - a.th), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p1 + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2 + (t3 - t2) * m2; };
      const o = {}; for (const k of ['pt', 'py', 'pr', 'ct', 'cy', 'cr', 'hx', 'hy', 'hz', 'back', 'front', 'roll', 'lead']) o[k] = cr(p[k], a[k], b[k], n[k]); o.head = a.head.map((_, j) => cr(p.head[j], a.head[j], b.head[j], n.head[j])); return Object.assign(o, { a, b, t, p, n, mix: cr }); };
    function pose(th, left) {
      const C = CLUB[kd], putt = kd === 'putter', K = lerpKey(putt ? 0 : clamp(th, -150, 270)), rock = putt ? clamp(th, -70, 90) * .34 : 0, H = 1.8;
      const bend = kd === 'wood' ? 0 : kd === 'putter' ? 7 : kd === 'wedge' ? 5 : 3;        // shorter clubs need a deeper bow
      const br = Math.sin(breath * 1.5) * .5;
      const pt = K.pt + bend * .5, ct = K.ct + bend + br * .5;
      const qp = axis(X, pt).multiply(axis(UP, K.py)).multiply(axis(Z, K.pr)), qc = axis(X, ct).multiply(axis(Z, putt ? 3 - rock * .8 : 0)).multiply(axis(UP, K.cy)); qc.premultiply(axis(Z, putt ? 0 : K.cr));
      const hips = pel0.clone().add(V(K.hx, K.hy - (putt ? .0 : 0), K.hz - bend * .003));
      wq.clear(); wp.clear(); const root = B('root'); wq.set(root, rest.get(root)); wp.set(root, V(0, 0, 0)); const pb = B('Pelvis'); wp.set(pb, hips); pb.position.copy(hips).applyQuaternion(tq.copy(rest.get(root)).invert()); put('Pelvis', qp);
      const S = [['Spine', .3], ['Spine1', .65], ['Spine2', 1]]; for (const [n, k] of S) { spot(n); put(n, qp.clone().slerp(qc, k)); }
      const qh = axis(UP, K.head[1]).multiply(axis(X, K.head[0] + bend)).multiply(axis(Z, K.head[2])); spot('Neck'); put('Neck', qc.clone().slerp(qh, .22)); spot('Head'); put('Head', qh);
      // legs
      for (const s of ['L', 'R']) {
        const m = s === 'L' ? 1 : -1, lift = s === 'L' ? K.front : K.back, wide = putt ? .145 : kd === 'wood' ? .24 : kd === 'wedge' ? .17 : .2, hip = spot(s + ' Thigh'), yaw = m * (s === 'L' ? 22 : 12) + (s === 'R' ? Math.max(0, lift - 10) * .62 : 0);
        const toe0 = R[s + ' Toe0'], foot0 = R[s + ' Foot'], ball0 = V(m * wide + (toe0.x - foot0.x), toe0.y, .0 + (toe0.z - foot0.z) - .02), qf = axis(UP, yaw).multiply(axis(X, lift)).multiply(axis(Z, s === 'L' ? -K.roll : 0)), ank = ball0.clone().add(foot0.clone().sub(toe0).applyQuaternion(qf));
        const l1 = len(s + ' Thigh', s + ' Calf'), l2 = len(s + ' Calf', s + ' Foot'), kn = V(Math.sin(yaw * D) + m * .12, 0, 1.0).add(V(Math.sin(K.py * D) * .6, 0, 0)), J = limb2(hip, ank, l1, l2, kn), k0 = R[s + ' Calf'], h0 = R[s + ' Thigh'], f0 = foot0;
        put(s + ' Thigh', turn(k0.clone().sub(h0), Z, J.mid.clone().sub(hip), J.p)); spot(s + ' Calf'); put(s + ' Calf', turn(f0.clone().sub(k0), Z, J.end.clone().sub(J.mid), J.p)); spot(s + ' Foot'); put(s + ' Foot', qf); spot(s + ' Toe0'); put(s + ' Toe0', axis(UP, yaw).multiply(axis(Z, s === 'L' ? -K.roll : 0)));
      }
      // the club: where the hands are, where the shaft and the face point
      const G0 = V(putt ? .0 : KEYS[4].G[0], C[2], C[3]), head0 = V(putt ? .02 : kd === 'wood' ? .09 : .02, 0, C[1]).add(V(0, .02, 0)), d0 = head0.clone().sub(G0).normalize();
      let G, dir, face; 
      if (putt) { const piv = V(0, 1.36, .2), q = axis(d0.clone().cross(X).normalize(), 0).multiply(axis(V(0, piv.y - .02, piv.z - head0.z).normalize(), 0)); const n = V(0, head0.z - piv.z, piv.y).normalize(), q2 = axis(n, -rock); G = G0.clone().sub(piv).applyQuaternion(q2).add(piv); dir = d0.clone().applyQuaternion(q2); face = X.clone().applyQuaternion(q2); }
      else {
        const kq = k => { const d = k.d ? V(...k.d).normalize() : d0.clone(); return turn(V(0, -1, 0), X, d, V(...k.f)); }, sft = V(0, C[2] - KEYS[4].G[1], C[3] - KEYS[4].G[2]), q = kq(K.a).slerp(kq(K.b), K.t);
        G = V(...[0, 1, 2].map(j => K.mix(K.p.G[j], K.a.G[j], K.b.G[j], K.n.G[j]))).addScaledVector(sft, clamp(1 - Math.abs(th) / 100, 0, 1)); dir = V(0, -1, 0).applyQuaternion(q); face = X.clone().applyQuaternion(q);
      }
      // hands on the grip. The front hand sits nearer the end
      const hand = (s, along) => { const lead = s === 'L', shaftL = V(.62, -.05, lead ? -1 : 1).normalize(), palm = V(0, 1, 0), want = face.clone().multiplyScalar(lead ? -1 : 1), roll = axis(dir, lead ? 24 : 14); want.applyQuaternion(roll);
        const b = B(s + ' Hand'), w = turn(shaftL, palm, dir, want), off = V(lead ? .088 : .09, .03, lead ? .004 : -.004).applyQuaternion(w); return { w, wrist: G.clone().addScaledVector(dir, along).sub(off) }; };
      // chest is set, so the shoulders are known. Straighten the front arm by moving the whole club
      for (const s of ['L', 'R']) { spot(s + ' Clavicle'); }
      let HL = hand('L', -.045), HR = hand('R', .045);
      const shrug = (s, H) => { const c = wp.get(B(s + ' Clavicle')), a0 = R[s + ' UpperArm'].clone().sub(R[s + ' Clavicle']).applyQuaternion(qc), to = H.wrist.clone().sub(c).normalize(), k = clamp(1 - to.dot(a0.clone().normalize()), 0, 2) * .16, q = new T.Quaternion().setFromUnitVectors(a0.clone().normalize(), a0.clone().normalize().lerp(to, k).normalize()); put(s + ' Clavicle', q.multiply(qc)); return spot(s + ' UpperArm'); };
      let sL = shrug('L', HL), sR = shrug('R', HR); const a1 = len('L UpperArm', 'L Forearm'), a2 = len('L Forearm', 'L Hand'), full = (a1 + a2) * (putt ? .93 : .992), k = putt ? 0 : clamp(K.lead, 0, 1);
      if (k > 0) { const d = HL.wrist.clone().sub(sL), l = d.length(), m = d.multiplyScalar((full * (k > .9 ? 1 : .86 + k * .14) - l) / l * clamp((k - .4) * 2, 0, 1)); G.add(m); HL.wrist.add(m); HR.wrist.add(m); }
      { const d = HR.wrist.clone().sub(sR), l = d.length(); if (l > full) { const m = d.multiplyScalar((full - l) / l * .5); G.add(m); HL.wrist.add(m); HR.wrist.add(m); } }
      for (const [s, H, sh] of [['L', HL, sL], ['R', HR, sR]]) {
        const m = s === 'L' ? 1 : -1, back = clamp(th / 200, 0, 1), thru = clamp(-th / 150, 0, 1);
        const pole = s === 'L' ? V(.75, -.55, -.35).lerp(V(.35, -.9, .15), thru) : V(-.7, -.65, -.3).lerp(V(-.2, -.95, -.35), back);
        const J = limb2(sh, H.wrist, a1, a2, pole.applyQuaternion(axis(UP, K.cy * .45))), u0 = R[s + ' UpperArm'], e0 = R[s + ' Forearm'], w0 = R[s + ' Hand'], bk = V(0, 0, -1);
        put(s + ' UpperArm', turn(e0.clone().sub(u0), bk, J.mid.clone().sub(sh), J.p)); spot(s + ' Forearm'); let qf = turn(w0.clone().sub(e0), bk, J.end.clone().sub(J.mid), J.p);
        const hb = B(s + ' Hand'), want = H.w.clone(), rel = want.clone().multiply(rest.get(hb).clone().invert()).premultiply(qf.clone().invert()), ax = w0.clone().sub(e0).normalize(), tw = 2 * Math.atan2(V(rel.x, rel.y, rel.z).dot(ax), rel.w); let twist = ((tw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; qf.multiply(new T.Quaternion().setFromAxisAngle(ax, twist * .62));
        put(s + ' Forearm', qf); spot(s + ' Hand'); wq.set(hb, want); hb.quaternion.copy(wq.get(hb.parent)).invert().multiply(want);
      }
      club.quaternion.copy(turn(V(0, -1, 0), X, dir, face)); club.position.copy(G); club.scale.setScalar(1);
      body.scale.x = left ? -1 : 1; state = { th, left };
    }
    man.userData = {
      set(th, left) { pose(th, left); }, club(id, putt) { const k = kind(id || 'd', putt); if (k !== kd) { kd = k; shaft = CLUB[k][0]; } heads(kd, id); pose(state.th, state.left); }, reach: () => CLUB[kd][1] + (kd === 'putter' ? .035 : .05), idle(t) { breath = t; if (Math.abs(state.th) < .5) pose(state.th, state.left); },
      kit(o) { kit.shirt.value.set(o.shirt); kit.legs.value.set(o.legs); kit.trim.value.set(o.trim); kit.scarf.value.set(o.scarf); if (kit.cap) kit.cap.set(o.cap); if (fringe) fringe.color.set(o.scarf); }, bones, skin, club3: club
    };
    man.userData.club('d'); man.userData.set(0, false); return man;
  }

  function Clubs(parent) {
    const std = (c, r, m) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), steel = std('#cfd3d6', .22, 1), rubber = std('#17191a', .92, 0), black = std('#0b0c0e', .18, .35), satin = std('#aeb3b6', .36, 1), white = std('#f4f4f2', .5, 0), all = {}, shafts = {};
    const mk = (geo, m, p) => { const o = new T.Mesh(geo, m); o.castShadow = true; p.add(o); return o; };
    for (const k in CLUB) { const L = CLUB[k][0], g = new T.Group(); parent.add(g); all[k] = g; const top = .115;
      mk(new T.CylinderGeometry(.0136, .0098, .27, 14).translate(0, top - .135, 0), rubber, g); mk(new T.SphereGeometry(.0137, 12, 6, 0, 6.3, 0, 1.57).scale(1, .35, 1).translate(0, top, 0), rubber, g);
      mk(new T.CylinderGeometry(.0072, .0046, L - .14, 10).translate(0, -.14 - (L - .14) / 2, 0), k === 'wood' || k === 'hybrid' ? std('#26282b', .35, .3) : steel, g);
      const hd = new T.Group(); hd.position.y = -L; g.add(hd); const up = CLUB[k], lie = Math.atan2(up[2], up[1] - up[3]); hd.rotation.x = Math.PI / 2 - lie;      // the sole sits flat when the shaft is at its address angle
      if (k === 'wood' || k === 'hybrid') { const s = k === 'wood' ? 1 : .62, sh = new T.SphereGeometry(1, 40, 24), p = sh.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const fr = x > 0 ? 1 : 0; x = fr ? Math.min(x, .5) * .9 : x * 1.02; y = y < 0 ? y * .55 : y * (fr ? .9 : .8 - x * -.05); z *= 1 - .12 * Math.max(0, -x); p.setXYZ(i, x * .056 * s, y * .033 * s + .006 * s, z * .06 * s); } sh.computeVertexNormals(); const o = mk(sh, black, hd); o.position.set(-.006 * s, .012 * s, .052 * s); const f = mk(new T.CircleGeometry(1, 28).scale(.047 * s, .021 * s, 1).rotateY(Math.PI / 2), satin, hd); f.position.set(.0206 * s, .018 * s, .052 * s); mk(new T.CylinderGeometry(.0065, .009, .05, 12).translate(0, .024, 0), black, hd); }
      else if (k === 'putter') { const o = mk(new T.BoxGeometry(.024, .024, .105), satin, hd); o.position.set(0, .012, .035); const b = mk(new T.BoxGeometry(.03, .012, .07), std('#8f9498', .3, 1), hd); b.position.set(-.026, .006, .035); const l = mk(new T.BoxGeometry(.05, .0015, .003), white, hd); l.position.set(-.014, .0245, .035); }
      else { const loft = k === 'wedge' ? 54 : 34, s = new T.Shape(); s.moveTo(-.004, 0); s.lineTo(.066, .0); s.quadraticCurveTo(.086, .004, .087, .03); s.quadraticCurveTo(.088, .058, .076, .06); s.lineTo(.006, .03); s.quadraticCurveTo(-.006, .022, -.004, 0); const e = new T.ExtrudeGeometry(s, { depth: .007, bevelEnabled: true, bevelThickness: .0022, bevelSize: .002, bevelSegments: 2, curveSegments: 10 }); e.rotateY(-Math.PI / 2).translate(.004, 0, 0); const o = mk(e, satin, hd); o.rotation.z = loft * D * .9; o.position.y = .002; const w = mk(new T.BoxGeometry(.02, .012, .075), satin, hd); w.position.set(-.004, .006, .042); mk(new T.CylinderGeometry(.0066, .0066, .06, 12).translate(0, .03, 0), steel, hd); }
    }
    return k => { for (const q in all) all[q].visible = q === k; };
  }
  /* the files of one golfer in the size that suits the device */
  const WHO = { man: 'Man', woman: 'Woman', hijab: 'Hijab' }, ready = {};
  const SIZE = { light: [1024, 512, 0, 512], standard: [2048, 1024, 1, 1024], ultra: [2048, 2048, 1, 1024] };
  async function load(who) {
    if (ready[who]) return ready[who]; const [c, n, r, a] = SIZE[Real.level], P = 'people/' + who + '_', maps = {}, col = { flipY: false, colorSpace: T.SRGBColorSpace }, raw = { flipY: false }, get = async (k, f, o) => { maps[k] = await Real.texture(P + f, o); };
    const jobs = [Real.bytes(P.slice(0, -1) + '.bin')]; for (const q of ['body', 'head']) { jobs.push(get(q + '_color', `${q}_c${c}`, col), get(q + '_normal', `${q}_n${n}`, raw)); if (r) jobs.push(get(q + '_roughness', q + '_r', raw)); }
    jobs.push(get('body_mask', 'body_m', raw)); if (who === 'hijab') jobs.push(get('head_mask', 'head_m', raw)); if (who !== 'man') jobs.push(get('opacity_color', 'opacity_c' + a, col));
    const [buf] = await Promise.all(jobs), man = make({ ...read(buf), maps, scarf: who === 'hijab' }); man.userData.free = () => { delete ready[who]; for (const k in maps) maps[k].dispose(); man.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }; return ready[who] = man;
  }
  return { read, make, load, WHO, CLUB, KEYS };
})();
