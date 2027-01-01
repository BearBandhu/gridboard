// The making kit: every solid is a block, a post or a cut lump with worn edges, baked into one mesh each. Figures come from people.js.
// Figures face +z. Their right (weapon) hand is on -x.
(function () {
  const T = THREE, { blockGeo, postGeo, lumpGeo } = CLAY, { min, max, abs, round, hypot } = Math;
  // ---- shape helpers: each returns a Mesh or Group to add ----
  // How a stone or a lump of clay looks depends only on its size and place, so a board is the same every time it is built.
  const pickOf = (r, p) => abs(round(r * 97 + (p ? p[0] * 31 + p[1] * 17 + p[2] * 53 : 0))) % 6, lumps = new Map(), lump = (r, seed, soft) => { const k = [round(r * 100), seed, soft].join(); let g = lumps.get(k); if (!g) lumps.set(k, g = lumpGeo(1, seed, soft).clone().scale(r, r, r)); return g; };
  const flatten = g => { const f = g.toNonIndexed(); f.computeVertexNormals(); return f; };
  const mesh = (g, c) => { const m = new T.Mesh(g.type === 'DodecahedronGeometry' ? lump(g.parameters.radius * 1.02, pickOf(g.parameters.radius), .25) : g); m.userData.c = c; if (g.type === 'DodecahedronGeometry') m.userData.shape = 'lump'; return m; };
  const at = (o, p, r, s) => { if (p) o.position.set(...p); if (r) o.rotation.set(...r); if (s) typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s); return o; };
  const ball = (r, c, p, s, rot) => { const m = mesh(lump(r, pickOf(r, p), r < .1 ? .3 : .6), c); m.userData.shape = 'lump'; return at(m, p, rot, s); };
  const cyl = (a, b, h, c, p, r, n = 8) => at(mesh(postGeo(b, a, h, max(a, b) > .8 ? min(n, 14) : min(n, max(a, b) < .09 ? 4 : 8)), c), p, r);
  const cone = (r, h, c, p, rot, n = 6) => at(mesh(postGeo(r, r * .14, h, r > .8 ? min(n, 8) : min(n, 6)), c), p, rot);
  const box = (x, y, z, c, p, r) => at(mesh(blockGeo(x / 2, y / 2, z / 2), c), p, r);
  const ring = (r, t, c, p, rot) => at(mesh(flatten(new T.TorusGeometry(r, t * 1.15, 4, 10)), c), p, rot);
  const turn = (pts, c, p, r, n = 14) => at(mesh(flatten(new T.LatheGeometry(pts.map(q => new T.Vector2(...q)), max(...pts.map(q => q[0])) > 1.2 ? 12 : min(n, 9))), c), p, r);
  const flat = (pts, d, c, p, r) => { const s = new T.Shape(pts.map(q => new T.Vector2(...q))), g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: d * .4, bevelThickness: d * .4, bevelSegments: 1, curveSegments: 3 }); g.translate(0, 0, -d / 2); return at(mesh(g, c), p, r); };
  // A squared limb that tapers from a to b; it runs on a little at each end, so that joined ones close up.
  const UP = new T.Vector3(0, 1, 0), limb = (a, b, r1, r2, c) => { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), x = min(r1, r2) * .5, m = mesh(blockGeo(r1 * .93, L / 2 + x, r1 * .93, max(.15, r2 / r1)), c); m.userData.shape = 'limb'; m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.quaternion.setFromUnitVectors(UP, d.normalize()); return m; };
  const chain = (ps, r1, r2, c) => { const g = new T.Group(), n = ps.length - 1; for (let i = 0; i < n; i++) g.add(limb(ps[i], ps[i + 1], r1 + (r2 - r1) * i / n, r1 + (r2 - r1) * (i + 1) / n, c)); return g; };
  const G = (p, r, s, ...k) => { const g = at(new T.Group(), p, r, s); g.add(...k); return g; };
  const STEEL = '#8b8f92', DARK = '#3d3d40', GOLD = '#b8914a', WOOD = '#6e543a', LEATH = '#5b4433', BONE = '#cfc4a8';
  // Equipment shows on the figure: enchanted weapons change colour, and a protective cloak turns silver-blue.
  // What gives its own light: these colours are left bright.
  const GLOW = new Set(['#a6e052', '#7fe6ff', '#ffc86a', '#ffa53a', '#ffe07a', '#7ff0ff', '#ff7a1c', '#ffc23a', '#fff0a0', '#ffb02e', '#ffe27a', '#ffe36b', '#ff4433', '#ff6a3a', '#ff5a4a', '#ffd24a']);
  // Merge a group into one geometry, painting vertex colours: worn edges, a slightly different clay for every piece, darker undersides.
  // What a piece of scenery is made of, told by its colour, and which way its grain runs: along its longest side.
  const KIN = {}, kin = c => { let k = KIN[c]; if (k) return k; const h = hue2.set(c).getHSL({}, T.SRGBColorSpace), d = h.h * 360; k = GLOW.has(c) ? 'clay' : c === STEEL || c === GOLD || c === DARK ? 'metal' : c === LEATH ? 'leather' : c === BONE ? 'bone' : h.s < .2 && h.l < .8 && h.l > .16 || h.s < .3 && h.l > .42 && h.l < .66 && d > 20 && d < 60 ? 'stone' : d > 12 && d < 48 && h.l < .5 && h.s < .62 ? 'wood' : d >= 34 && d < 62 && h.l < .68 && h.s < .6 ? 'straw' : 'clay'; return KIN[c] = k; }, hue2 = new T.Color();
  // Branches are wood however grey they are, and round brown lumps are stones or full sacks rather than planks.
  const shaped = (k, u) => u.shape === 'limb' ? k === 'stone' || k === 'straw' ? 'wood' : k : u.shape === 'lump' ? k === 'wood' ? 'stone' : k === 'straw' ? 'cloth' : k : k;
  const ext = new T.Vector3(), scl = new T.Vector3(), pos = new T.Vector3(), rot = new T.Quaternion(), own4 = new T.Quaternion(), ext4 = new T.Quaternion(), GRAIN = [new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -Math.PI / 2), new T.Quaternion(), new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI / 2)];
  // Roof slabs say themselves which way is down (userData.g).
  const DOWN = [1, -1].map(s => new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), s * Math.PI / 2)), tiled = (m, s) => { m.userData.m = 'slate'; m.userData.g = s; return m; };
  const rocky = m => { m.userData.m = 'stone'; return m; };
  const grain = (m, g) => { if (!g.boundingBox) g.computeBoundingBox(); g.boundingBox.getSize(ext); m.matrixWorld.decompose(pos, rot, scl); const x = ext.x * abs(scl.x), y = ext.y * abs(scl.y), z = ext.z * abs(scl.z); const u = m.userData.g; return rot.clone().multiply(u ? DOWN[u > 0 ? 0 : 1] : GRAIN[y >= x * .8 && y >= z * .8 ? 1 : x > z ? 0 : 2]); };
  function bake(root, y0 = 0, y1 = 1.6) {
    root.updateMatrixWorld(true); const L = []; let n = 0, q = 0; root.traverse(m => { if (m.isMesh) { L.push(m); n += m.geometry.attributes.position.count; q += (m.geometry.index || m.geometry.attributes.position).count; } });
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), I = new Uint32Array(q), Q4 = new Int16Array(n * 4), K4 = new Float32Array(n), v = new T.Vector3(), nm = new T.Matrix3(), hue = new T.Color(); let o = 0, w = 0, num = 0;
    for (const m of L) {
      const g = m.geometry, p = g.attributes.position, nn = g.attributes.normal, wear = g.attributes.wear, tint = g.attributes.tint, glow = GLOW.has(m.userData.c); const aq = g.attributes.aQ, am = g.attributes.aM, mk = RELIEF.ID[m.userData.m || shaped(kin(m.userData.c), m.userData)]; own4.copy(grain(m, g)); nm.getNormalMatrix(m.matrixWorld); const flip = m.matrixWorld.determinant() < 0; hue.set(m.userData.c); num++;
      let r = hue.r, e = hue.g, b = hue.b; if (!glow) { const l = r * .3 + e * .55 + b * .15, j = .93 + ((num * 37) % 15) / 100; r = (r + (l - r) * .24) * j; e = (e + (l - e) * .24) * j; b = (b + (l - b) * .24) * j; }
      for (let i = 0; i < p.count; i++) {
        const t = (o + i) * 3; v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); P[t] = v.x; P[t + 1] = v.y; P[t + 2] = v.z; const y = v.y; v.fromBufferAttribute(nn, i).applyMatrix3(nm).normalize(); N[t] = v.x; N[t + 1] = v.y; N[t + 2] = v.z;
        if (tint) { r = tint.getX(i); e = tint.getY(i); b = tint.getZ(i); }
        { let u = own4; if (aq) { u = ext4.set(aq.getX(i), aq.getY(i), aq.getZ(i), aq.getW(i)).premultiply(rot); } const f = (o + i) * 4; Q4[f] = u.x * 32767; Q4[f + 1] = u.y * 32767; Q4[f + 2] = u.z * 32767; Q4[f + 3] = u.w * 32767; K4[o + i] = am ? am.getX(i) : mk; }
        const k = glow ? 1.9 : (.86 + .14 * v.y) * (.8 + .2 * min(1, max(0, (y - y0) / (y1 - y0)))) * (wear ? wear.getX(i) : 1); C[t] = r * k; C[t + 1] = e * k; C[t + 2] = b * k;
      }
      const x = g.index && g.index.array, c = x ? x.length : p.count; for (let i = 0; i < c; i += 3) { const a = x ? x[i] : i, u = x ? x[i + 1] : i + 1, d = x ? x[i + 2] : i + 2; I[w++] = o + a; I[w++] = o + (flip ? d : u); I[w++] = o + (flip ? u : d); } o += p.count;
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('aQ', new T.BufferAttribute(Q4, 4, true)); g.setAttribute('aM', new T.BufferAttribute(K4, 1)); g.setIndex(new T.BufferAttribute(I, 1)); return g;
  }
  // ---- figures ----
  const SIZE = 1.3, FRAME = {};
  // The sculpted figure is made once for each kind, gear and look. fine: the size of the smallest detail; 2 on the board, 1.3 for close-ups.
  const figures = {}, ghosts = {};
  const figure = (...a) => { const g = figured(...a); let r; do r = g.next(); while (!r.done); return r.value; };
  function* figured(kind, gear = {}, look, fine = 2, aim = null) {
    if (!look) look = (own.find(o => o.kind === kind) || {}).look; const hero = !!PEOPLE.LOOK[kind], cls = look && PEOPLE.LOOK[look.as] ? look.as : kind, wear = hero ? gear && gear._ ? gear : worn[kind] || OUTFIT.shown(null, cls, look ? look.race : PEOPLE.LOOK[kind].race, look || PEOPLE.LOOK[kind]) : null, key = [kind, wear ? JSON.stringify(wear) : '', fine, look ? JSON.stringify(look) : '', aim ? [aim.act || aim.t, aim.s ?? aim.pull, aim.off ? 'off' : '', aim.slack ? 'slack' : '', aim.stab ? 'stab' : ''].join('/') : ''].join(); if (figures[key]) { if (!aim) FRAME[kind] = figures[key].userData.frame; return figures[key]; }
    const p = PEOPLE.make(kind, look, { wear, aim: aim && !aim.slack ? aim : null, slack: aim && aim.slack });
    yield; const g = yield* FORGE.steps([p.L, p.G], .05 * fine * (p.big ? 1.3 : 1)); if (figures[key]) { g.dispose(); return figures[key]; } // somebody could not wait for it
    g.setAttribute('color', g.attributes.tint); g.deleteAttribute('tint'); g.scale(p.scale, p.scale, p.scale); if (g.userData.cloth) g.userData.cloth = g.userData.cloth.map(c => CLOTH.scaled(c, p.scale)); g.computeBoundingBox(); g.userData.head = p.head[1] * p.scale; g.userData.hx = p.head[0] * p.scale; g.userData.hz = p.head[2] * p.scale; { const j = p.p, h = j && j.hR && (/wizard|druid|warlock|sorcerer|monk|bard|mindwright|tinker/.test(cls) && !(wear && wear.off && wear.off !== 'lute') ? j.hL : j.hR); g.userData.palm = (h ? [h[0], h[1] + .17, h[2] + .1] : [p.head[0], p.head[1] * .92, p.head[2] + .4]).map(v => v * p.scale); } // where a spell gathers
    { const j = p.p; if (j && j.hip && j.hR) { g.userData.joints = {}; for (const k in j) g.userData.joints[k] = j[k].map(v => v * p.scale); } } if (aim && aim.slack) return figures[key] = g;
    if (aim && aim.act) { const j = p.p, q = p.act; if (j && q) { const k = p.scale, h = j['h' + q.hand], d = q.lead && Math.hypot(...q.lead), at = h.map((v, i) => q.lead ? v + q.lead[i] / d * .62 : v + (aim.s ? [0, .02, .16] : [0, .17, .05])[i]); g.userData.act = 1; g.userData.palm = at.map(v => v * k); g.userData.aim = { dir: [0, 0, 1], tip: h.map(v => v * k) }; } g.computeBoundingBox(); return figures[key] = g; }
    if (aim) { const j = p.p, k = p.scale, s = aim.t === 'xbow', D = s ? [0, 0, 1] : j.hL.map((v, i) => v - j.hR[i]), l = Math.hypot(...D), d = D.map(v => v / l), o = s ? j.hL.map((v, i) => (v + j.hR[i]) / 2 + [0, .096, .05][i]) : j.hR; g.userData.aim = { dir: d, tip: o.map((v, i) => (v + d[i] * (s ? .43 : .6)) * k) }; g.computeBoundingBox(); return figures[key] = g; }
    measure(kind, p); g.userData.frame = FRAME[kind]; return figures[key] = g;
  }
  // Where a portrait looks, and how high its name tag hangs.
  function measure(kind, p) { FRAME[kind] = [p.head[1] * p.scale - .03 * p.face, .3 * p.scale * p.face, (p.head[0] * .94 - p.head[2] * .343) * p.scale]; }
  const RINGS = { '#3fe0b8': '#6fb0a0', '#ff5a48': '#b8604e', '#ffd974': '#c9ac6a' };
  function mini(kind, rim, earth, gear = {}, look, fine = 2) {
    const hang = { value: CLAY.still }, geo = figure(kind, gear, look, fine), m = new T.Mesh(geo, CLAY.paint({ scale: 1.1, amp: .22, relief: 1, cloth: hang })); CLOTH.dress(m, hang); m.scale.setScalar(SIZE); m.castShadow = m.receiveShadow = true; m.renderOrder = 2; m.userData.top = max(geo.userData.head + .14, min(geo.boundingBox.max.y, geo.userData.head + .55)) * SIZE + .12;
    // Seen through walls and roofs as a checkered silhouette. Drawn before the figures, so it only shows behind scenery.
    const ghost = u => Object.assign(new T.MeshBasicMaterial({ color: RINGS[rim] || rim, depthFunc: T.GreaterDepth, depthWrite: false }), { customProgramCacheKey: () => u ? 'ghostcloth' : 'ghost', onBeforeCompile: s => { s.uniforms.gs = CLAY.air.uDot; if (u) { s.uniforms.uCloth = u; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + CLAY.CLOTH).replace('#include <begin_vertex>', '#include <begin_vertex>\n{vec3 cN=vec3(0.,1.,0.);hang(transformed,cN);}'); } s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float gs;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(mod(floor(gl_FragCoord.x/gs)+floor(gl_FragCoord.y/gs),2.)<.5)discard;'); } });
    const gm = geo.userData.cloth ? ghost(hang) : ghosts[rim] ||= ghost(); if (gm !== ghosts[rim]) m.material.addEventListener('dispose', () => gm.dispose());
    const x = new T.Mesh(geo, gm); x.renderOrder = 1; m.add(x);
    // A thin worn ring on the ground says whose side they are on.
    const r = footRing(PEOPLE_BIG(kind) ? .78 : .56), q = new T.Mesh(r, foot(rim)); q.position.y = .035; q.renderOrder = 1; q.receiveShadow = true; m.add(q); return m;
  }
  const PEOPLE_BIG = k => !!(DATA.FOES[k] && DATA.FOES[k].big) || /^be_(brown|dire|polar)/.test(k), rings = {}, feet = {}, foot = c => feet[c] ||= new T.MeshLambertMaterial({ color: RINGS[c] || c, side: T.DoubleSide, transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const footRing = r => { if (rings[r]) return rings[r]; const P = [], I = [], n = 30; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, w = .024 + .014 * Math.sin(i * 2.7) * Math.sin(i * 1.3); for (const q of [r - w, r + w]) P.push(Math.sin(a) * q, 0, Math.cos(a) * q); if (i < n) { const t = i * 2; I.push(t, t + 1, t + 2, t + 2, t + 1, t + 3); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return rings[r] = g; };
  let worn = {}; // what each hero of this journey has on: {kind: OUTFIT.shown}
  let own = []; // the heroes the player has made or changed: [{kind, look}]
  window.MINIS = { mini, warm: k => figure(k),
    // The same figure taking aim. aim: {t: 'bow' or 'xbow', pull, off}; its userData.aim says where the arrowhead is and which way it points.
    aimed: (kind, gear, aim) => figure(kind, gear, undefined, 2, aim),
    // The same, a little at a time: call next() until it is done.
    slowly: (kind, gear, aim) => figured(kind, gear, undefined, 2, aim),
    // The same figure gone limp, with empty hands.
    slack: (kind, gear) => figure(kind, gear, undefined, 2, { slack: 1 }), stood: (kind, gear) => figure(kind, gear), get own() { return own; }, set own(v) { own = v; }, get worn() { return worn; }, set worn(v) { worn = v; },
    // Lets go of what everybody but the heroes did in the last battle.
    idle() { for (const k in figures) if (figures[k].userData.act && !PEOPLE.LOOK[k.split(',')[0]]) { figures[k].dispose(); delete figures[k]; } },
    // Lets go of every figure of a hero but the one in these clothes.
    prune(kind, wear) { const s = JSON.stringify(wear); for (const k in figures) if (k.startsWith(kind + ',') && !k.includes(s)) { figures[k].dispose(); delete figures[k]; } }, // Lets go of figures that were only tried on.
    forget(look) { const s = JSON.stringify(look); for (const k in figures) if (k.includes(s)) { figures[k].dispose(); delete figures[k]; } }, bake, FRAME, SIZE, KINDS: PEOPLE.KINDS, h: { ball, cyl, cone, box, ring, turn, flat, limb, chain, G, at, mesh, tiled, rocky }, COLORS: { WOOD, STEEL, GOLD, BONE, DARK, LEATH } };
})();
