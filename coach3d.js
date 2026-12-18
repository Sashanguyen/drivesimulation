// Drive with AI Coach – the 3D coach: head build, customisation and face animation
// (blinks, eye movement, eyebrows, lip sync, head nods and grumpy reactions).
// The full app can swap makeHead() for a licensed rigged character with facial
// blendshapes; animate() keeps the same inputs (talking, mood, reactions).
window.Coach3D = (function () {
  const PI = Math.PI;
  const MC = {};
  function mat(kind, o) {
    const k = kind + JSON.stringify(o);
    if (!MC[k]) MC[k] = kind === 'phys' ? new THREE.MeshPhysicalMaterial(o) : kind === 'basic' ? new THREE.MeshBasicMaterial(o) : new THREE.MeshStandardMaterial(o);
    return MC[k];
  }
  const col = c => new THREE.Color(c).convertSRGBToLinear();

  // hair strand texture (shared)
  let HAIRTX = null;
  function hairTex() {
    if (HAIRTX) return HAIRTX;
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#bdbdbd'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1400; i++) { const v = 150 + Math.random() * 105 | 0; x.strokeStyle = `rgba(${v},${v},${v},.55)`; x.lineWidth = 0.6 + Math.random() * 1.2; const sx = Math.random() * 256; x.beginPath(); x.moveTo(sx, 0); x.bezierCurveTo(sx + 6, 80, sx - 6, 170, sx + Math.random() * 8 - 4, 256); x.stroke(); }
    HAIRTX = new THREE.CanvasTexture(c); HAIRTX.wrapS = HAIRTX.wrapT = THREE.RepeatWrapping; HAIRTX.repeat.set(3, 2); HAIRTX.encoding = THREE.sRGBEncoding;
    return HAIRTX;
  }

  const EYE_X = 0.32, EYE_Y = 0.112, EYE_Z = -0.70, EYE_R = 0.15;
  const gauss = (d2, w) => Math.exp(-d2 / w);

  // Skull: a deformed sphere with jaw taper, eye sockets and a brow ridge. Vertex colours add blush and shading.
  function skullGeo(c) {
    const g = new THREE.SphereGeometry(1, 64, 44), p = g.attributes.position, n = p.count;
    const colors = new Float32Array(n * 3);
    const skin = col(c.skin), blush = col(c.skin).multiply(col('#ff9c8c')), shade = col(c.skin).multiplyScalar(0.62), stub = col(c.hairC).lerp(col(c.skin), 0.35);
    const tmp = new THREE.Color();
    for (let i = 0; i < n; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      x *= 0.88;
      if (y < 0.15) { const f = (0.15 - y) / 1.15; x *= 1 - 0.30 * f * f; if (z > 0) z *= 1 - 0.22 * f; }
      if (z < 0) {
        for (const ex of [-EYE_X, EYE_X]) z += 0.11 * gauss((x - ex) ** 2 + (y - 0.1) ** 2, 0.025);
        z -= 0.035 * gauss((y - 0.29) ** 2, 0.008) * Math.max(0, 1 - x * x / 0.45);
        if (y < -0.5) z -= 0.04 * Math.min(1, (-0.5 - y) / 0.35) * Math.max(0, 1 - x * x / 0.2);
        const ch = gauss((Math.abs(x) - 0.5) ** 2 + (y + 0.08) ** 2, 0.03); z -= 0.03 * ch;
      }
      y *= 1.12; if (z < 0) z *= 0.97;
      p.setXYZ(i, x, y, z);
      // colour
      tmp.copy(skin);
      if (z < 0) {
        const bl = gauss((Math.abs(x) - 0.46) ** 2 + (y + 0.2) ** 2, 0.03) * 0.35;
        tmp.lerp(blush, bl);
        const sh = gauss((Math.abs(x) - EYE_X) ** 2 + (y - 0.15) ** 2, 0.018) * 0.32;
        tmp.lerp(shade, sh);
        if (c.beard !== 'none') {
          const jaw = y < -0.28 ? Math.min(1, (-0.28 - y) / 0.25) : 0;
          const lipGap = gauss(x * x / 0.3 + (y + 0.56) ** 2, 0.004);
          const k = jaw * (1 - lipGap * 0.8) * (c.beard === 'beard' ? 0.75 : 0.42);
          tmp.lerp(stub, k);
        }
      }
      colors.set([tmp.r, tmp.g, tmp.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    g.userData.base = Float32Array.from(p.array);
    return g;
  }

  function sph(r, m, x, y, z, sx, sy, sz, par) {
    const o = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), m); o.position.set(x, y, z); o.scale.set(sx || 1, sy || 1, sz || 1); par.add(o); return o;
  }

  function lipCurve(pts) { return new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2]))); }

  function makeHead(c, opt) {
    opt = opt || {};
    const root = new THREE.Group();     // positioned by caller
    const nod = new THREE.Group(); root.add(nod);  // animated nods / shakes
    const skinM = mat('phys', { color: 0xffffff, vertexColors: true, roughness: 0.62, clearcoat: 0.04, clearcoatRoughness: 0.7 });
    const skinFlat = mat('phys', { color: col(c.skin), roughness: 0.64, clearcoat: 0.03 });
    const hairM = mat('std', { color: col(c.hairC), map: hairTex(), roughness: 0.48, metalness: 0.05 });
    const geo = skullGeo(c);
    const skull = new THREE.Mesh(geo, skinM); nod.add(skull);

    // ears
    for (const s of [-1, 1]) { const e = sph(0.18, skinFlat, s * 0.84, 0.02, 0.06, 0.42, 1.15, 0.72, nod); e.rotation.y = s * 0.35; }
    // nose
    const nb = sph(0.1, skinFlat, 0, -0.07, -0.87, 0.62, 2.0, 0.85, nod); nb.rotation.x = -0.22;
    sph(0.095, skinFlat, 0, -0.27, -0.965, 1, 0.9, 1, nod);
    for (const s of [-1, 1]) sph(0.065, skinFlat, s * 0.085, -0.3, -0.9, 1, 0.8, 1, nod);

    // eyes
    const eyes = [];
    const whiteM = mat('phys', { color: 0xf4efe8, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 });
    const irisC = col(c.eye);
    const limbM = mat('std', { color: irisC.clone().multiplyScalar(0.35), roughness: 0.3 });
    const irisM = mat('phys', { color: irisC, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.03 });
    const pupM = mat('basic', { color: 0x050505 });
    const hiM = mat('basic', { color: 0xffffff });
    const lashM = mat('std', { color: col(c.hairC).multiplyScalar(0.35).lerp(col('#120d0a'), 0.6), roughness: 0.6 });
    for (const s of [-1, 1]) {
      const base = new THREE.Group(); base.position.set(s * EYE_X, EYE_Y, EYE_Z); nod.add(base);
      const ball = new THREE.Group(); base.add(ball);
      ball.add(new THREE.Mesh(new THREE.SphereGeometry(EYE_R, 28, 20), whiteM));
      const cap = (r, th, m) => { const gg = new THREE.SphereGeometry(r, 28, 6, 0, 2 * PI, 0, th); gg.rotateX(-PI / 2); const mm = new THREE.Mesh(gg, m); ball.add(mm); return mm; };
      cap(EYE_R * 1.004, 0.52, limbM); cap(EYE_R * 1.008, 0.45, irisM); cap(EYE_R * 1.012, 0.19, pupM);
      const hi = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), hiM); hi.position.set(-0.035, 0.04, -EYE_R * 0.99); ball.add(hi);
      const lidR = EYE_R * 1.07;
      const up = new THREE.Group(); base.add(up);
      up.add(new THREE.Mesh(new THREE.SphereGeometry(lidR, 28, 14, 0, 2 * PI, 0, PI / 2), skinFlat));
      const lash = new THREE.Mesh(new THREE.TorusGeometry(lidR, 0.013, 6, 40), lashM); lash.rotation.x = PI / 2; up.add(lash);
      const lo = new THREE.Group(); base.add(lo);
      lo.add(new THREE.Mesh(new THREE.SphereGeometry(lidR * 0.995, 28, 14, 0, 2 * PI, PI / 2, PI / 2), skinFlat));
      eyes.push({ ball, up, lo });
    }

    // brows
    const browM = mat('std', { color: col(c.hairC).multiplyScalar(0.8), roughness: 0.7 });
    const brows = [];
    for (const s of [-1, 1]) {
      const g = new THREE.Group(); g.position.set(s * 0.31, 0.37, -0.875); nod.add(g);
      const pts = [[-0.17, -0.012, -0.025], [-0.05, 0.022, -0.012], [0.08, 0.026, 0.015], [0.17, -0.005, 0.07]].map(p => [p[0] * s, p[1], p[2]]);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(lipCurve(pts), 20, 0.034, 8, false), browM); tube.scale.y = 0.72; g.add(tube);
      g.userData.s = s; brows.push(g);
    }

    // mouth
    const mouth = new THREE.Group(); mouth.position.set(0, -0.56, -0.835); nod.add(mouth);
    const lipC = col(c.skin).lerp(col('#a3434a'), 0.42);
    const lipM = mat('phys', { color: lipC, roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.3 });
    const W = 0.25;
    const upG = new THREE.TubeGeometry(lipCurve([[-W, 0, 0.07], [-0.12, 0.018, -0.004], [-0.04, 0.03, -0.03], [0, 0.02, -0.036], [0.04, 0.03, -0.03], [0.12, 0.018, -0.004], [W, 0, 0.07]]), 48, 0.03, 10, false);
    const loG = new THREE.TubeGeometry(lipCurve([[-W * 0.93, 0, 0.06], [-0.1, -0.012, -0.012], [0, -0.016, -0.036], [0.1, -0.012, -0.012], [W * 0.93, 0, 0.06]]), 48, 0.04, 10, false);
    for (const g of [upG, loG]) g.userData.base = Float32Array.from(g.attributes.position.array);
    const upL = new THREE.Mesh(upG, lipM); upL.position.y = 0.03; upL.scale.y = 0.85; mouth.add(upL);
    const loL = new THREE.Mesh(loG, lipM); loL.position.y = -0.034; loL.scale.y = 0.85; mouth.add(loL);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(1, 28), mat('basic', { color: 0x2a0c0e, side: THREE.DoubleSide })); inner.position.set(0, 0, -0.012); inner.scale.set(0.19, 0.006, 1); mouth.add(inner);
    const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.04, 0.01), mat('std', { color: 0xf3efe6, roughness: 0.3 })); teeth.position.set(0, 0.014, -0.02); mouth.add(teeth);
    if (c.beard === 'beard') {
      const mg = new THREE.TubeGeometry(lipCurve([[-0.25, -0.06, 0.05], [-0.12, 0.012, -0.03], [0, 0.03, -0.06], [0.12, 0.012, -0.03], [0.25, -0.06, 0.05]]), 30, 0.04, 8, false);
      const mo = new THREE.Mesh(mg, hairM); mo.position.y = 0.1; mo.scale.y = 0.7; mouth.add(mo);
    }

    // neck + shoulders
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 1.1, 28), skinFlat); neck.position.set(0, -1.15, 0.1); nod.add(neck);
    if (opt.bust) {
      const topM = mat('phys', { color: col(c.top), roughness: 0.75, sheen: col(c.top).lerp(col('#ffffff'), 0.4) });
      const t = sph(1, topM, 0, -2.28, 0.22, 1.75, 0.98, 0.9, root);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.085, 10, 32), mat('std', { color: col(c.top).multiplyScalar(0.7), roughness: 0.8 }));
      collar.rotation.x = PI / 2 - 0.25; collar.position.set(0, -1.42, 0.12); collar.scale.set(1, 0.9, 1); root.add(collar);
      void t;
    }

    // hair
    const hair = new THREE.Group(); nod.add(hair);
    const cap = (tl, tilt, r) => { const g = new THREE.SphereGeometry(r || 1.07, 56, 28, 0, 2 * PI, 0, tl); const m = new THREE.Mesh(g, hairM); m.scale.set(0.92, 1.14, 1.04); m.rotation.x = tilt; hair.add(m); return m; };
    if (c.hair === 'short') {
      cap(1.45, 0.45);
      sph(1, hairM, 0, 0.72, 0.05, 0.9, 0.48, 0.98, hair);
      const q = sph(1, hairM, 0.12, 0.86, -0.5, 0.68, 0.3, 0.45, hair); q.rotation.z = 0.25; q.rotation.x = 0.3;
    } else if (c.hair === 'long') {
      cap(1.5, 0.42);
      sph(1.08, hairM, 0, -0.5, 0.42, 0.98, 1.45, 0.7, hair);
      for (const s of [-1, 1]) { const l = sph(1, hairM, s * 0.84, -0.42, -0.1, 0.2, 0.95, 0.34, hair); l.rotation.z = -s * 0.08; }
      const f = sph(1, hairM, -0.22, 0.78, -0.58, 0.75, 0.3, 0.48, hair); f.rotation.z = -0.32; f.rotation.x = 0.35;
    } else if (c.hair === 'bun') {
      cap(1.4, 0.62);
      sph(0.4, hairM, 0, 1.12, 0.38, 1, 1, 1, hair);
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 24), mat('std', { color: 0xe9b824, roughness: 0.5 })); tie.position.set(0, 0.92, 0.3); tie.rotation.x = -0.6; hair.add(tie);
    } else if (c.hair === 'curly') {
      cap(1.42, 0.45);
      let k = 0; for (let i = 0; i < 160 && k < 70; i++) {
        const u = Math.random() * 2 - 1, a = Math.random() * 2 * PI, r = Math.sqrt(1 - u * u);
        const x = r * Math.cos(a), y = u, z = r * Math.sin(a);
        if (y < 0.18 && !(z > 0.3 && y > -0.3)) continue; if (z < -0.55 && y < 0.62) continue;
        sph(0.2 + Math.random() * 0.07, hairM, x * 0.98, y * 1.12 + 0.04, z * 1.02, 1, 1, 1, hair); k++;
      }
    } else if (c.hair === 'bald') {
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.08, 8, 36, PI), hairM); t.rotation.x = PI / 2; t.position.y = 0.12; t.scale.set(0.99, 1.16, 1.4); hair.add(t);
    }

    // glasses
    if (c.glasses) {
      const fm = mat('std', { color: 0x141414, roughness: 0.3, metalness: 0.4 });
      const lm = mat('phys', { color: 0xdfe8ef, roughness: 0.02, transparent: true, opacity: 0.12, clearcoat: 1, depthWrite: false });
      for (const s of [-1, 1]) {
        const f = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.02, 10, 40), fm); f.scale.set(1.15, 0.82, 1); f.position.set(s * 0.33, 0.1, -0.97); nod.add(f);
        const l = new THREE.Mesh(new THREE.CircleGeometry(0.175, 32), lm); l.scale.set(1.15, 0.82, 1); l.position.set(s * 0.33, 0.1, -0.968); l.rotation.y = PI; nod.add(l);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.03, 0.95), fm); arm.position.set(s * 0.6, 0.12, -0.5); arm.rotation.y = -s * 0.24; nod.add(arm);
      }
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.025, 0.025), fm); br.position.set(0, 0.14, -0.99); nod.add(br);
    }

    root.traverse(o => { if (o.isMesh) { o.castShadow = !!opt.shadow; } });
    root.userData = {
      nod, skull, eyes, brows, upL, loL, inner, teeth,
      A: { nb: 0, bt: -9, ng: 0, gx: 0, gy: 0, cx: 0, cy: 0, open: 0, tk: 0, bump: 0, anger: 0.45, raise: 0, raise1: 0, smile: -0.3, lid: 0.35, shake: 0, roll: -9, jaw: 0, nodP: Math.random() * 9 }
    };
    return root;
  }

  const MOODS = {
    grumpy: { anger: 0.45, raise: 0, raise1: 0, smile: -0.3, lid: 0.38 },
    angry: { anger: 1, raise: 0, raise1: 0, smile: -0.75, lid: 0.18 },
    smug: { anger: 0.05, raise: 0.1, raise1: 0.9, smile: 0.4, lid: 0.45 },
    shock: { anger: -0.2, raise: 0.8, raise1: 0, smile: -0.2, lid: 0 }
  };

  // react: 'roll' (eye roll), 'shake' (head shake), 'bump' (stress a syllable)
  function react(h, kind) {
    const A = h.userData.A, s = performance.now() / 1000;
    if (kind === 'roll') A.roll = s; else if (kind === 'shake') A.shake = 1; else if (kind === 'bump') A.bump = Math.min(1, A.bump + 0.5);
  }

  function deformLip(g, open, smile, upper) {
    const b = g.userData.base, p = g.attributes.position, a = p.array;
    for (let i = 0; i < p.count; i++) {
      const x = b[i * 3], y = b[i * 3 + 1], z = b[i * 3 + 2], t = Math.max(-1, Math.min(1, x / 0.25)), c = 1 - t * t;
      let dy = smile * 0.055 * t * t * t * t;
      dy += upper ? open * 0.018 * c : -open * 0.12 * Math.pow(Math.max(c, 0), 0.6);
      a[i * 3] = x * (1 - open * 0.08 + smile * 0.04); a[i * 3 + 1] = y + dy; a[i * 3 + 2] = z;
    }
    p.needsUpdate = true;
  }
  function deformJaw(g, open) {
    const b = g.userData.base, p = g.attributes.position, a = p.array;
    for (let i = 0; i < p.count; i++) {
      const y = b[i * 3 + 1], z = b[i * 3 + 2];
      if (y > -0.6 || z > 0.35) { a[i * 3 + 1] = y; continue; }
      const w = Math.min(1, (-0.6 - y) / 0.3) * Math.min(1, (0.35 - z) / 0.5);
      a[i * 3 + 1] = y - open * 0.075 * w;
    }
    p.needsUpdate = true;
  }

  // st: {talk:bool, mood:'grumpy'|'angry'|'smug'|'shock', look:{x,y}|null}
  function animate(h, now, dt, st) {
    const U = h.userData, A = U.A, s = now / 1000, k = x => Math.min(1, dt * x);
    // blink
    if (s > A.nb) { A.bt = s; A.nb = s + 1.8 + Math.random() * 3.4; if (Math.random() < 0.15) A.nb = s + 0.25; }
    const bp = (s - A.bt) / 0.17, blink = bp > 0 && bp < 1 ? Math.sin(bp * PI) : 0;
    // gaze
    if (s > A.ng) { A.ng = s + 0.5 + Math.random() * 2; if (st.talk || Math.random() < 0.5) { A.gx = (Math.random() - 0.5) * 0.08; A.gy = (Math.random() - 0.5) * 0.05; } else { A.gx = (Math.random() - 0.5) * 0.7; A.gy = (Math.random() - 0.5) * 0.35; } }
    let gx = A.gx, gy = A.gy;
    if (st.look) { gx = st.look.x; gy = st.look.y; }
    const rp = (s - A.roll) / 1.1;
    if (rp > 0 && rp < 1) { const a = rp * PI; gx = Math.cos(a) * 0.45; gy = 0.45 * Math.sin(a); }
    A.cx += (gx - A.cx) * k(16); A.cy += (gy - A.cy) * k(16);
    for (const e of U.eyes) { e.ball.rotation.y = -A.cx; e.ball.rotation.x = A.cy; }
    // mood
    const M = MOODS[st.mood] || MOODS.grumpy;
    for (const key in M) A[key] += (M[key] - A[key]) * k(6);
    // talking + jaw
    A.tk += ((st.talk ? 1 : 0) - A.tk) * k(10);
    const syl = Math.abs(Math.sin(s * 10.5 + Math.sin(s * 2.1) * 2)) * 0.7 + Math.abs(Math.sin(s * 4.3 + 1)) * 0.3;
    const ot = A.tk * (0.1 + 0.72 * syl) + A.bump; A.bump *= Math.exp(-dt * 7);
    A.open += (Math.min(1, ot) - A.open) * k(22);
    deformLip(U.upL.geometry, A.open, A.smile, true);
    deformLip(U.loL.geometry, A.open, A.smile, false);
    U.inner.scale.y = 0.006 + A.open * 0.075; U.inner.position.y = -A.open * 0.045;
    U.teeth.visible = A.open > 0.08;
    if (Math.abs(A.open - A.jaw) > 0.004) { A.jaw = A.open; deformJaw(U.skull.geometry, A.open); }
    // lids (rotation = angle of the lid edge on the eyeball)
    const lo = -0.88 + A.anger * 0.18 + Math.max(0, A.smile) * 0.25, loB = lo + (-0.3 - lo) * blink * 0.35;
    const upOpen = 0.78 - A.lid * 0.55 + Math.max(0, A.raise) * 0.1 - (rp > 0 && rp < 1 ? -0.25 : 0);
    const up = upOpen + (loB - 0.07 - upOpen) * blink;
    for (const e of U.eyes) { e.up.rotation.x = up; e.lo.rotation.x = loB; }
    // brows
    U.brows.forEach((b, i) => {
      const s1 = b.userData.s; const one = i === 1 ? A.raise1 : 0;
      b.rotation.z = s1 * (-A.anger * 0.32 + one * 0.12);
      b.position.y = 0.37 + A.raise * 0.06 + one * 0.08 - Math.max(0, A.anger) * 0.025 + (rp > 0 && rp < 1 ? 0.03 : 0);
    });
    // head motion
    A.shake *= Math.exp(-dt * 2.6);
    const n = U.nod;
    n.rotation.x = 0.035 * Math.sin(s * 0.8 + A.nodP) + A.tk * 0.045 * Math.sin(s * 3.1) - (rp > 0 && rp < 1 ? 0.06 * Math.sin(rp * PI) : 0);
    n.rotation.z = 0.045 * Math.sin(s * 0.53 + A.nodP) + (rp > 0 && rp < 1 ? 0.08 * Math.sin(rp * PI) : 0);
    n.rotation.y = 0.04 * Math.sin(s * 0.41 + A.nodP) + A.shake * 0.18 * Math.sin(s * 15);
  }

  // Portrait: one small renderer copied into every visible avatar canvas.
  function Portrait() {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    r.setPixelRatio(1); r.setSize(360, 360, false);
    r.toneMapping = THREE.ACESFilmicToneMapping; r.outputEncoding = THREE.sRGBEncoding; r.toneMappingExposure = 1.05;
    const sc = new THREE.Scene();
    sc.add(new THREE.HemisphereLight(0xfff3e2, 0x3a3128, 0.5));
    const key = new THREE.DirectionalLight(0xfff0dc, 1.7); key.position.set(-3, 4, -5); sc.add(key);
    const fill = new THREE.DirectionalLight(0xd6e4ff, 0.7); fill.position.set(4, 0.5, -4); sc.add(fill);
    const rim = new THREE.DirectionalLight(0xffd98a, 1.4); rim.position.set(2.5, 3, 5); sc.add(rim);
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
    const gr = x.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#fff6de'); gr.addColorStop(0.5, '#c9b88f'); gr.addColorStop(1, '#2a241c'); x.fillStyle = gr; x.fillRect(0, 0, 256, 128);
    const et = new THREE.CanvasTexture(c); et.mapping = THREE.EquirectangularReflectionMapping; et.encoding = THREE.sRGBEncoding;
    const pm = new THREE.PMREMGenerator(r); sc.environment = pm.fromEquirectangular(et).texture; et.dispose();
    const cam = new THREE.PerspectiveCamera(25, 1, 0.1, 50); cam.position.set(0, 0.05, -8.4); cam.lookAt(0, -0.42, 0);
    let head = null;
    return {
      setLook(cfg) { if (head) { sc.remove(head); head.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); } head = makeHead(cfg, { bust: true }); sc.add(head); },
      head: () => head,
      render(now, dt, st, targets) {
        if (!head || !targets.length) return;
        animate(head, now, dt, st);
        r.render(sc, cam);
        for (const cv of targets) { const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(r.domElement, 0, 0, cv.width, cv.height); }
      }
    };
  }

  return { makeHead, animate, react, Portrait };
})();
