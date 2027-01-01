// The 3D stage: camera, lights, miniatures, effects and the tumbling d20.
(function () {
  const T = THREE, $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const R = new T.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.autoClear = false;
  const scene = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 160), sun = new T.DirectionalLight('#fff', 3), amb = new T.HemisphereLight('#fff', '#888', 1.5);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 80 }); sun.shadow.normalBias = .035; sun.shadow.bias = -.0004; sun.shadow.radius = 2; const SUN = [-17, 23, 13], fill = new T.DirectionalLight('#fff', .55); scene.add(sun, sun.target, amb, fill); // fill follows the camera so minis never go dark
  // Two ways to show the same scene: the smooth painted picture, and the pixel look, drawn small and enlarged. PX: screen pixels per drawn pixel.
  const ISO = Math.PI / 4, tones = CLAY.tone(), paint = CLAY.easel(false, tones); let pixel = false, PX = 1;
  const view = { pitch: .6155, az: ISO, zoom: 1, x: 0, z: 0, spin: false }, goal = { az: ISO, zoom: 1, x: 0, z: 0 };
  // Near the edge of a board, look a little further in.
  const pull = (v, half) => { const m = Math.max(0, half - 6.5), a = Math.abs(v); return a <= m ? v : Math.sign(v) * (m + (a - m) * .42); }, inset = () => { goal.x = pull(goal.x, board.X); goal.z = pull(goal.z, board.Z); };
  let board = null, speed = 1, lastTouch = 0, W = 1, H = 1, padT = 60, padB = 220, softB = 220, ticked = null;
  const minis = new Map(), tags = $('tags'), tw = new Set(), clock = { t: 0 };

  // ---- backdrop gradient ----
  const sky = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: CLAY.air, vertexShader: 'void main(){gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: CLAY.SKY + 'void main(){gl_FragColor=vec4(skyAt(gl_FragCoord.xy/uRes),.5);}' }));
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  // ---- tweens ----
  const tween = (ms, fn, ease = k => k * k * (3 - 2 * k)) => new Promise(done => { tw.add({ t: 0, ms: Math.max(1, ms / speed), fn, ease, done }); });
  const wait = ms => tween(ms, () => { });

  // ---- drifting air and spell sparks ----
  const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(.4, '#fffc'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new T.CanvasTexture(c); })();
  let air = null; const N = 420, sp = { pos: new Float32Array(N * 3), col: new Float32Array(N * 3), size: new Float32Array(N), v: [], life: new Float32Array(N), i: 0 };
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp.pos, 3)); sg.setAttribute('color', new T.BufferAttribute(sp.col, 3)); sg.setAttribute('size', new T.BufferAttribute(sp.size, 1)); for (let i = 0; i < N; i++) sp.v.push([0, 0, 0, 0, 0]);
  const sparks = new T.Points(sg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { m: { value: dotTex }, px: { value: 1 } }, vertexShader: 'attribute float size;attribute vec3 color;varying vec3 c;uniform float px;void main(){c=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=size*px;}', fragmentShader: 'varying vec3 c;uniform sampler2D m;void main(){gl_FragColor=vec4(c,.85);\n#include <colorspace_fragment>\n}' })); sparks.frustumCulled = false; scene.add(sparks);
  const cc = new T.Color();
  function spark(p, color, n = 14, o = {}) { cc.set(color); for (let k = 0; k < n; k++) { const i = sp.i = (sp.i + 1) % N, a = Math.random() * 6.28, r = (o.r ?? .2) * Math.sqrt(Math.random()), v = o.v ?? 1.6; sp.pos.set([p.x + Math.cos(a) * r, p.y + Math.random() * (o.h ?? .3), p.z + Math.sin(a) * r], i * 3); sp.col.set([cc.r, cc.g, cc.b], i * 3); sp.v[i] = [Math.cos(a) * v * Math.random(), (o.up ?? 1.8) * (.4 + Math.random()), Math.sin(a) * v * Math.random(), o.g ?? 3, (o.s ?? .3) * (.5 + Math.random())]; sp.life[i] = 1; } }

  // Spells: how they gather, fly and land is in vfx.js.
  const vfx = VFX(T, { scene, tween, wait, calm, eye: () => cam.getWorldDirection(new T.Vector3()) }), lit = { sun: 3, amb: 1.5 };

  // The dead stay on the board (corpse.js).
  const fallen = CORPSE(T, { scene, vfx, tween, wait, calm, board: () => board, play: k => SFX.play(k) });

  // ---- d20 ----
  const dScene = new T.Scene(), dCam = new T.PerspectiveCamera(30, 1, .1, 50); dCam.position.z = 9; const dl = new T.DirectionalLight('#fff', 3); dl.position.set(-3, 5, 6); dScene.add(dl, new T.HemisphereLight('#fff', '#7a4a5a', 1.6));
  const FACE = [], dice = [];
  function makeDie() {
    const g = new T.IcosahedronGeometry(1, 0), p = g.attributes.position, uv = g.attributes.uv, S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'), cs = S / 5; x.fillStyle = '#a3182f'; x.fillRect(0, 0, S, S); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff4e6';
    const mid = [], num = []; for (let f = 0; f < 20; f++) mid.push(new T.Vector3().add(new T.Vector3().fromBufferAttribute(p, f * 3)).add(new T.Vector3().fromBufferAttribute(p, f * 3 + 1)).add(new T.Vector3().fromBufferAttribute(p, f * 3 + 2)).normalize());
    const order = [20, 8, 14, 2, 17, 5, 11, 18, 15, 12]; let k = 0; for (let f = 0; f < 20; f++) if (!num[f]) { const o = mid.findIndex(m => m.dot(mid[f]) < -.99); num[f] = order[k++]; num[o] = 21 - num[f]; }
    for (let f = 0; f < 20; f++) { const cx = (f % 5 + .5) * cs, cy = ((f / 5 | 0) + .5) * cs, r = cs * .5; x.strokeStyle = '#e8576a'; x.lineWidth = 7; x.beginPath(); for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * 2.0944, X = cx + Math.cos(a) * r, Y = cy - Math.sin(a) * r; uv.setXY(f * 3 + i, X / S, 1 - Y / S); i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.closePath(); x.stroke(); x.font = `600 ${cs * .4}px Jost,sans-serif`; x.fillText(num[f] + (num[f] === 6 || num[f] === 9 ? '.' : ''), cx, cy + cs * .03);
      const up = new T.Vector3().fromBufferAttribute(p, f * 3).sub(mid[f].clone().multiplyScalar(.795)).normalize(), rt = up.clone().cross(mid[f]).normalize(); FACE[num[f]] = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(rt, up, mid[f])).invert(); }
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; g.computeVertexNormals(); const mat = new T.MeshStandardMaterial({ map: t, flatShading: true, roughness: .28, metalness: .05 });
    for (let i = 0; i < 3; i++) { const m = new T.Mesh(g, mat.clone()); m.visible = false; dScene.add(m); dice.push(m); }
  }
  async function roll(v, pick) {
    const n = v.length, spin = v.map(() => new T.Vector3(3 + Math.random() * 3, 4 + Math.random() * 4, Math.random() * 3)), q = new T.Quaternion(), e = new T.Euler();
    v.forEach((_, i) => { dice[i].visible = true; dice[i].material.opacity = 1; dice[i].material.color.set('#fff'); });
    await tween(760, k => v.forEach((x, i) => { const d = dice[i], r = (1 - k) ** 2, X = n > 2 ? (i - 1) * 2.1 : n > 1 ? (i ? 1.12 : -1.12) : 0; d.position.set(X + (i ? 1 : -1) * r * 2.2, Math.abs(Math.cos(k * 9)) * r * 1.6 - r * 3.4 * (k < .12 ? 1 - k / .12 : 0), 0); e.set(spin[i].x * r * 2, spin[i].y * r * 2, spin[i].z * r * 2); d.quaternion.setFromEuler(e).multiply(FACE[x]); d.scale.setScalar(n > 1 ? .92 : 1.08); }), k => k);
    for (let i = 0; i < n; i++) if (v[i] !== pick) { dice[i].material.color.set('#6b4a55'); tween(160, k => dice[i].scale.setScalar(.92 - .2 * k)); }
  }
  const clearDice = () => dice.forEach(d => { d.visible = false; });

  // ---- minis ----
  const RIM = { hero: '#3fe0b8', foe: '#ff5a48', npc: '#ffd974', other: '#ffd974' };
  const formOf = u => u.D && u.D.shape ? 'be_' + u.D.shape : u.kind;
  function add(u) {
    const m = MINIS.mini(formOf(u), RIM[u.side], board.theme.earth, MINIS.worn[u.kind] || u.D && u.D.wear); m.position.copy(board.pos(u.tile)); m.rotation.y = u.face ?? (u.side === 'hero' ? Math.PI : 0); scene.add(m);
    const t = document.createElement('div'); t.className = 'tag ' + u.side; t.innerHTML = '<i><b></b></i><span></span>'; tags.append(t);
    minis.set(u.id, { m, tag: t, u, h: m.userData.top, bob: 0, ph: Math.random() * 6 }); if (u.small) { m.scale.multiplyScalar(u.small); minis.get(u.id).h *= u.small; } if (u.side === 'hero' && u.hp <= 0) lay(minis.get(u.id), 1); mark(u); warm(u); if (u.bound && G_type() === 'free') cage(u);
  }
  // A cage around a captive, and the treasure chest. Both are props the board does not know about.
  const props = {}, G_type = () => GAME.G.S && GAME.G.S.q && GAME.G.S.q.type;
  const prop = (k, g, t) => { drop(k); const m = new T.Mesh(MINIS.bake(g, 0, 1.4, 1), CLAY.paint({ scale: .8, amp: .32, relief: 1.1, tile: .42 })); m.castShadow = m.receiveShadow = true; m.position.copy(board.pos(t)); scene.add(m); props[k] = m; return m; }, drop = k => { const m = props[k]; if (!m) return; scene.remove(m); m.geometry.dispose(); m.material.dispose(); delete props[k]; };
  function cage(u) { const h = MINIS.h, C = MINIS.COLORS, g = new T.Group(); for (let i = 0; i < 10; i++) { const a = i * .6283; g.add(h.cyl(.035, .035, 2.5, C.DARK, [Math.cos(a) * .86, 1.25, Math.sin(a) * .86], null, 6)); } g.add(h.cyl(.94, .94, .1, C.WOOD, [0, .05, 0], null, 10), h.ring(.88, .05, C.DARK, [0, 1.3, 0], [1.57, 0, 0]), h.cyl(.95, .95, .12, C.WOOD, [0, 2.52, 0], null, 10), h.ring(.14, .035, C.DARK, [0, 2.7, 0])); prop('cage', g, u.tile); }
  function chest(t, open, key = 'chest') { if (t == null) return drop(key); const h = MINIS.h, C = MINIS.COLORS, g = new T.Group(), lid = h.G([0, .5, -.32], open ? [-1.75, 0, 0] : null, null, h.at(h.cyl(.32, .32, 1.02, '#8f5a30', [0, .02, .32], [0, 0, 1.57], 14), null, null, null), h.box(.1, .2, .68, C.GOLD, [-.36, .2, .32]), h.box(.1, .2, .68, C.GOLD, [.36, .2, .32])); g.add(h.box(1.04, .5, .66, '#7a4a2a', [0, .27, 0]), h.box(.1, .54, .7, C.GOLD, [-.36, .27, 0]), h.box(.1, .54, .7, C.GOLD, [.36, .27, 0]), lid); if (open) for (let i = 0; i < 12; i++) g.add(h.ball(.09, C.GOLD, [((i * 37) % 80 - 40) / 100, .5 + (i % 3) * .03, ((i * 23) % 40 - 20) / 100], [1, .5, 1])); else g.add(h.box(.16, .2, .08, C.GOLD, [0, .48, .34])); prop(key, g, t).rotation.y = .5; }
  // Traps the party has found: what can still go off, what has gone off, and nothing where one was made safe. Seen from far, so big and plain.
  const TRAP = {
    pit: (h, C, d) => d ? [h.cyl(.78, .78, .04, '#17120f', [0, .03, 0], null, 10), ...[0, 1, 2, 3, 4, 5].map(i => h.cone(.08, .5, C.BONE, [Math.cos(i * 1.047) * (i % 2 ? .45 : .22), .18, Math.sin(i * 1.047) * (i % 2 ? .45 : .22)], null, 5))] : [h.cyl(.8, .8, .03, '#1c1612', [0, .03, 0], null, 10), ...[-2, -1, 0, 1, 2].map(i => h.box(1.4 - Math.abs(i) * .22, .05, .2, i % 2 ? '#8f6540' : '#7a5434', [0, .07, i * .27], [0, i * .05, 0]))],
    dart: (h, C, d) => [h.box(1.15, .08, 1.15, d ? '#4c4844' : '#8b857c', [0, d ? .02 : .06, 0], [0, .4, 0]), ...[[-.28, -.2], [.28, -.2], [0, .28]].map(([x, z]) => h.cyl(.12, .12, .05, d ? '#17120f' : '#a6e052', [x, d ? .06 : .11, z], null, 8))],
    fire: (h, C, d) => [h.cyl(.72, .78, .07, '#3a3230', [0, .04, 0], null, 8), h.cyl(.5, .5, .04, d ? '#17120f' : '#ff7a1c', [0, .08, 0], null, 8), ...[-1, 0, 1].map(i => h.box(1.1, .06, .08, '#2a2422', [0, .12, i * .28]))],
    net: (h, C, d) => d ? [h.ring(.5, .04, '#cbb98c', [.2, .05, .1], [1.57, 0, 0])] : [h.ring(.7, .05, '#e0cd9c', [0, .06, 0], [1.57, 0, 0]), ...[-1, 0, 1].flatMap(i => [h.box(1.3 - Math.abs(i) * .3, .04, .05, '#cbb98c', [0, .06, i * .34]), h.box(.05, .04, 1.3 - Math.abs(i) * .3, '#cbb98c', [i * .34, .06, 0])])],
    rune: (h, C, d) => [h.cyl(.76, .8, .06, '#5a5668', [0, .04, 0], null, 8), h.ring(.52, .05, d ? '#3a3644' : '#8fb4ff', [0, .09, 0], [1.57, 0, 0]), h.box(.75, .05, .09, d ? '#3a3644' : '#8fb4ff', [0, .09, 0], [0, .7, 0]), h.box(.75, .05, .09, d ? '#3a3644' : '#8fb4ff', [0, .09, 0], [0, -.7, 0])],
    bell: (h, C, d) => [h.limb([-.5, 0, 0], [-.5, .9, 0], .05, .05, C.WOOD), h.limb([.5, 0, 0], [.5, .9, 0], .05, .05, C.WOOD), h.limb([-.55, .9, 0], [.55, .9, 0], .04, .04, C.WOOD), h.cone(.2, .34, d ? '#6a5a3a' : C.GOLD, [0, .66, 0], null, 8), h.box(1.3, .03, .04, '#e0cd9c', [0, .12, .35])]
  }, set = {};
  function traps(L) { for (const t of L || []) { const k = 'trap' + t.t, w = !t.seen || t.done === 2 ? '' : t.k + (t.done ? 1 : 0); if (props[k] ? set[k] === w : !w) continue; set[k] = w; if (!w) { drop(k); continue; } const g = new T.Group(); g.add(...TRAP[t.k](MINIS.h, MINIS.COLORS, !!t.done)); prop(k, g, t.t); if (!t.done) spark(board.pos(t.t), '#ffd35a', 14, { r: .6, v: .4, up: 1.2, g: 1, s: .28 }); } }
  // Lights up the far edge of a road board when somebody has to reach it.
  const edge = list => sheet('edge', list, '#ffd35a', .6), ZONE = { web: '#f2f2ff', spike: '#5f8f3a', vine: '#4f9a3c', moon: '#bcd4ff' }, zones = L => { for (const k in ZONE) sheet('zone_' + k, L.filter(z => z.k === k).flatMap(z => z.tiles), ZONE[k], .42); };
  function sheet(name, list, color, opacity) { if (!list || !list.length) return drop(name); const P = [], I = []; for (const t of list) { const p = board.pos(t), s = P.length / 3; P.push(p.x, p.y + .3, p.z); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; P.push(p.x + Math.cos(a) * .94, p.y + .3, p.z + Math.sin(a) * .94); I.push(s, s + 1 + (i + 1) % 6, s + 1 + i); } } drop(name); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false, side: T.DoubleSide })); m.renderOrder = 2; scene.add(m); props[name] = m; }
  function lay(e, k) { e.m.rotation.z = -1.45 * k; e.m.position.y = board.pos(e.u.tile).y + .5 * k; }
  function mark(u) { const e = minis.get(u.id); if (!e) return; const c = u.cond, L = u.dead ? ['Dead'] : u.bound ? [G_type() === 'free' ? 'Captive' : 'Watching'] : u.calm ? ['Unaware'] : u.hp <= 0 ? [u.stable ? 'Stable' : 'Down'] : [c.para && 'Paralysed', c.sleep && 'Asleep', c.turn && 'Turned', c.web && 'Held', c.daze && 'Dazed', c.blind && 'Blinded', c.slow && 'Slowed', c.tired && 'Worn out', c.bane && 'Baned', c.fire && 'Burning', c.iced && 'Frozen', c.wet && 'Wet', c.prone && 'Prone', u.key && 'Has the key', c.hidden && 'Hidden', c.rage && 'Raging', c.reck && 'Reckless', c.dodge && 'Dodging', c.haste && 'Hasted', c.sanct && 'Sanctuary', c.guided && 'Marked', u.boss && (GAME.G.S && GAME.G.S.g && GAME.G.S.g.type === 'runner' ? 'Has your bag' : 'Leader'), u.key2 && 'Protect'].filter(Boolean); e.tag.querySelector('b').style.width = 100 * u.hp / u.max + '%'; const s = e.tag.querySelector('span'); s.textContent = L[0] || ''; s.hidden = !L.length; e.m.material.transparent = !!c.hidden; e.m.material.opacity = c.hidden ? .5 : 1; }
  const head = (u, f = .6) => { const e = minis.get(u.id), p = e.m.position.clone(); p.y += e.h * f; return p; };
  const turnTo = (m, p) => { const a = Math.atan2(p.x - m.position.x, p.z - m.position.z), s = m.rotation.y, d = Math.atan2(Math.sin(a - s), Math.cos(a - s)); return tween(120, k => { m.rotation.y = s + d * k; }); };
  // Walks a miniature along a list of hexes with a small waddle. Resolves true on arrival, false when it was sent elsewhere.
  function stroll(u, ids, v = 4.8, o = {}) { const e = minis.get(u.id); if (!e) return Promise.resolve(false); if (e.walk) { e.walk.done(false); e.walk = null; } ids = ids.filter((t, i) => i || t !== u.tile || ids.length === 1); if (!ids.length) return Promise.resolve(true); return new Promise(done => { e.walk = { L: ids.slice(), v, o, done, y: e.m.position.y, d: 0 }; u.tile = ids[0]; }); }
  function pace(e, dt) {
    const w = e.walk, m = e.m; let go = w.v * dt * speed; e.foot = (e.foot || 0) + dt * speed * w.v * 2.1;
    while (go > 0 && w.L.length) {
      const b = board.pos(w.L[0]), dx = b.x - m.position.x, dz = b.z - m.position.z, d = Math.hypot(dx, dz); if (!w.d) w.d = d || 1; if (d > .01) { const a = Math.atan2(dx, dz), q = Math.atan2(Math.sin(a - m.rotation.y), Math.cos(a - m.rotation.y)); m.rotation.y += q * Math.min(1, dt * speed * 13); }
      if (d <= go) { m.position.x = b.x; m.position.z = b.z; go -= d; w.y = b.y; w.d = 0; const t = w.L.shift(); if (w.L.length) e.u.tile = w.L[0]; if (w.o.sound) SFX.play('step'); if (w.o.on) w.o.on(t); }
      else { m.position.x += dx / d * go; m.position.z += dz / d * go; go = 0; w.now = w.y + (b.y - w.y) * (1 - Math.max(0, d - go) / w.d); }
    }
    m.position.y = (w.L.length ? w.now ?? w.y : w.y) + (calm ? 0 : Math.abs(Math.sin(e.foot)) * .13); m.rotation.z = calm ? 0 : Math.sin(e.foot) * .085; if (!w.L.length) { m.position.y = w.y; m.rotation.z = 0; e.walk = null; w.done(true); }
  }
  // Small signs of life: everyone breathes, the wounded stoop and breathe hard, and whoever is speaking bounces.
  function alive(e) { if (e.walk || e.gone || e.u.hp <= 0) return; const t = clock.t, s = e.m.scale; if (e.talk) { s.y = s.x * (1 + Math.abs(Math.sin(t * 9 + e.ph)) * .075 - .02); e.m.rotation.z = Math.sin(t * 7 + e.ph) * .045; e.was = 1; } else { const w = Math.max(0, .6 - e.u.hp / e.u.max) / .6; s.y = s.x * (1 - .05 * w + Math.sin(t * (2.3 + (w > .3 ? 2.6 : 0)) + e.ph) * (.013 + .02 * w)); if (e.was) { e.was = 0; e.m.rotation.z = 0; } } }
  const ringM = new T.Mesh(new T.RingGeometry(.86, 1.02, 40), new T.MeshBasicMaterial({ color: '#ffe08a', transparent: true, depthWrite: false, toneMapped: false })); ringM.rotation.x = -Math.PI / 2; ringM.visible = false; ringM.renderOrder = 4; scene.add(ringM); let active = null;

  // Loose pieces the story moves about, and marks for traps the party has found.
  const place = (k, name, t, sc = 1) => { if (t == null) return drop(k); const g = new T.Group(), o = LANDMARKS[name](0); o.scale.multiplyScalar(sc); g.add(o); prop(k, g, t); };
  // ---- board ----
  // Someone on the board looks different from now on. They stay where they are and keep doing what they do.
  function redress(kind) { for (const e of minis.values()) if (e.u.kind === kind && formOf(e.u) === kind) { const u = e.u, n = MINIS.mini(kind, RIM[u.side] || RIM.foe, board.theme.earth, MINIS.worn[u.kind] || u.D && u.D.wear); e.m.geometry = e.m.children[0].geometry = n.geometry; e.m.userData.top = n.userData.top; n.material.dispose(); } }
  const remove = id => { fallen.drop(id); const e = minis.get(id); if (!e) return; if (e.walk) e.walk.done(false); scene.remove(e.m); e.m.material.dispose(); e.tag.remove(); minis.delete(id); };
  const clear = () => { fallen.clear(); view.track = null; for (const e of minis.values()) { if (e.walk) e.walk.done(false); scene.remove(e.m); e.m.material.dispose(); e.tag.remove(); } minis.clear(); toMake.length = 0; making = null; MINIS.idle(); for (const k in props) drop(k); active = null; ringM.visible = false; };
  function setBoard(i) {
    CLAY.air.uSeen.value.w = 0; view.pitch = .6155; CARDS.shared.cH.value = 1; CARDS.see.uThin.value = 0;
    if (board) { scene.remove(board.group); board.free(); } clear();
    board = SCENERY.build(i); const th = board.theme; scene.add(board.group); { const q = CLAY.air, gray = (c, k) => { const l = c.r * .3 + c.g * .55 + c.b * .15; return c.lerp(new T.Color(l, l, l), k); }; gray(q.uFogA.value.set(th.sky[0]), .5).multiplyScalar(.95); gray(q.uFogB.value.set(th.sky[1]), .5).multiplyScalar(.95); q.uRim.value.set(th.amb[0]).multiplyScalar(.4); q.uEdge.value.set(board.X, board.Z, 7.5, 0); tones.hi.value.set(th.hi || '#f8f1dc'); tones.lo.value.set(th.lo || (th.dark ? '#343c46' : '#3a4140')); } sun.color.set(th.sun[0]); sun.intensity = th.sun[1] * 1.45; amb.color.set(th.amb[0]); amb.groundColor.set(th.amb[1]); amb.intensity = th.amb[2] * .8; lit.sun = sun.intensity; lit.amb = amb.intensity; vfx.clear(); pend = going = blast = mood = null; nat = arm = null; toMake.length = 0;
    if (air) { scene.remove(air); air.geometry.dispose(); air.material.dispose(); } const n = Math.round(th.air[1] * 2 * board.X * board.Z / 217.5), p = new Float32Array(n * 3); for (let k = 0; k < n; k++) p.set([(Math.random() - .5) * 2 * board.X, Math.random() * 8, (Math.random() - .5) * 2 * board.Z], k * 3); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); air = new T.Points(g, new T.PointsMaterial({ color: th.air[0], size: 2, sizeAttenuation: false, transparent: true, depthWrite: false, opacity: .55 })); air.frustumCulled = false; scene.add(air);
    document.documentElement.style.setProperty('--head', th.dark ? '#fff1ee' : '#1c2016');
  }
  // ---- camera ----
  const wide = () => view.fit ? view.fit : 19.5;
  function size() {
    W = innerWidth; H = innerHeight; R.setSize(W, H, false); const p = R.getPixelRatio(); PX = pixel ? 2 : 1 / p; const w = Math.ceil(W / PX), h = Math.ceil(H / PX); CLAY.air.uDot.value = pixel ? 1 : Math.round(2 * p); CARDS.shared.uWide.value = pixel ? 2 : 1; CLAY.air.uRes.value.set(w, h);
    if (pixel) { rt.setSize(w, h); dt.setSize(w, h); paint.size(4, 4); die.size(4, 4); } else { rt.setSize(4, 4); dt.setSize(4, 4); paint.size(w, h); const q = Math.min(p, 1.5); die.size(W * q, H * q); }
  }
  const die = CLAY.easel(true);
  // ---- pixel pass: draw small, then outline, band the colours and enlarge ----
  const mk = () => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter }), rt = mk(), dt = mk(); rt.samples = 4; rt.depthTexture = new T.DepthTexture(4, 4); rt.depthTexture.type = T.UnsignedIntType;
  const post = new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, uniforms: { ...tones, c: { value: rt.texture }, z: { value: rt.depthTexture }, k: { value: 1 }, far: { value: 160 }, die: { value: 0 }, lim: { value: 1 } }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `
    uniform sampler2D c,z;uniform float k,far,die,lim;${CLAY.GRADE}
    float D(ivec2 p){return texelFetch(z,clamp(p,ivec2(0),textureSize(z,0)-1),0).r*far;}
    float A(ivec2 p){return step(.75,texelFetch(c,clamp(p,ivec2(0),textureSize(c,0)-1),0).a);}
    float bayer(ivec2 p){int x=p.x&3,y=p.y&3;int v=((x^y)&1)*8+((y&1))*4+(((x^y)>>1)&1)*2+((y>>1)&1);return (float(v)+.5)/16.-.5;}
    void main(){ivec2 p=ivec2(gl_FragCoord.xy/k);vec4 t=texelFetch(c,p,0);if(die>.5&&t.a<.5)discard;vec3 q=t.rgb;
      if(die<.5&&t.a>.75){ivec2 X=ivec2(1,0),Y=ivec2(0,1);float d=D(p),l=D(p-X),r=D(p+X),u=D(p+Y),b=D(p-Y);
        if(d<far*.9){float e=max(max((l-d)*A(p-X),(r-d)*A(p+X)),max((u-d)*A(p+Y),(b-d)*A(p-Y)));float s=min(l+r-2.*d,u+b-2.*d);
        float o=smoothstep(.42*lim,.6*lim,min(e,max(l+r-2.*d,u+b-2.*d)));q*=1.-.26*o-.4*smoothstep(1.1,1.7,e);
        float ridge=max(l+r-2.*d,u+b-2.*d);if(o<.1&&ridge>.07*lim&&ridge<.4*lim&&A(p-X)*A(p+X)*A(p+Y)*A(p-Y)>.5)q*=1.28;}}
      q=pow(max(grade(q),0.),vec3(1./2.2));float L=max(max(q.r,q.g),q.b)+1e-4,n=15.,B=(floor(L*n+.5+bayer(p)*.55))/n;q*=B/L;
      gl_FragColor=vec4(q,1.);}` });
  const pScene = new T.Scene(), pCam = new T.Camera(), quad = new T.Mesh(new T.PlaneGeometry(2, 2), post); quad.frustumCulled = false; pScene.add(quad);
  function blit(target, die) { post.uniforms.c.value = target.texture; post.uniforms.die.value = die; post.uniforms.k.value = PX * R.getPixelRatio(); post.uniforms.lim.value = Math.max(.7, view.upx * PX / .1); R.render(pScene, pCam); }
  function frameCam() {
    CLAY.air.uTime.value = calm ? 0 : clock.t; const col = Math.min(W, 520), upx = wide() / col / view.zoom, off = (softB - padT) / 2 * upx, w = Math.ceil(W / PX) * PX * upx / 2, h = Math.ceil(H / PX) * PX * upx / 2; cam.left = -w; cam.right = w; cam.top = h - off; cam.bottom = -h - off; cam.updateProjectionMatrix();
    const c = Math.cos(view.pitch) * 60; cam.position.set(view.x + Math.sin(view.az) * c, Math.sin(view.pitch) * 60, view.z + Math.cos(view.az) * c); cam.lookAt(view.x, 0, view.z); if (vfx.shake) { cam.position.x += Math.sin(clock.t * 91) * vfx.shake * .5; cam.position.y += Math.sin(clock.t * 73) * vfx.shake * .6; } cam.updateMatrixWorld(); fill.position.set(Math.sin(view.az) * 10, 3, Math.cos(view.az) * 10); sparks.material.uniforms.px.value = .55 / upx / PX; if (air) air.material.size = pixel ? 1.6 : 2 / PX; view.upx = upx;
    // Who the trees make way for: heroes first.
    { const q = CARDS.see, L = [...minis.values()].filter(e => !e.gone && !e.dark && e.u.hp > 0).sort((a, b) => (a.u.side !== 'hero') - (b.u.side !== 'hero')); q.uSee.value.forEach((v, i) => L[i] ? v.copy(L[i].m.position).setY(L[i].m.position.y + L[i].h * .5) : v.set(0, -99, 0)); q.uEye.value.set(Math.sin(view.az) * Math.cos(view.pitch), Math.sin(view.pitch), Math.cos(view.az) * Math.cos(view.pitch)); }
    // The sun follows the camera, in steps of whole shadow pixels, so that a large map keeps sharp shadows.
    { const s = 44 / 2048 * 24, x = Math.round(view.x / s) * s, z = Math.round(view.z / s) * s; sun.position.set(x + SUN[0], SUN[1], z + SUN[2]); sun.target.position.set(x, 0, z); }
    // Snap to whole art pixels so the picture does not shimmer while panning.
    if (!pixel) return; const e = cam.matrixWorld.elements, u = upx * PX, r = new T.Vector3(e[0], e[1], e[2]), q = new T.Vector3(e[4], e[5], e[6]), a = cam.position.dot(r), b = cam.position.dot(q); cam.position.addScaledVector(r, Math.round(a / u) * u - a).addScaledVector(q, Math.round(b / u) * u - b); cam.updateMatrixWorld();
  }
  const proj = p => { const v = p.clone().project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H }; };
  const focus = (t, z) => { if (view.whole || performance.now() - lastTouch < 2500) return; const p = board.pos(t); goal.x = p.x; goal.z = p.z; if (z) goal.zoom = z; };
  // Centre a set of hexes and zoom out just enough to show them all.
  const frame = (ids, max = 1.12) => { if (view.whole) return; const c = Math.cos(goal.az), s = Math.sin(goal.az), sp = Math.sin(view.pitch); let a = 1e9, b = -1e9, d = 1e9, e = -1e9; for (const i of ids) { const p = board.pos(i), x = p.x * c - p.z * s, y = p.x * s + p.z * c; a = Math.min(a, x); b = Math.max(b, x); d = Math.min(d, y); e = Math.max(e, y); } const u = wide() / Math.min(W, 520), mx = (a + b) / 2, my = (d + e) / 2, zw = Math.min(W, 520) * u / (b - a + 4), zh = (H - padT - padB) * u / ((e - d) * sp + 4.5); goal.zoom = Math.max(.32, Math.min(max, zw, zh)); goal.x = mx * c + my * s; goal.z = -mx * s + my * c; clampPan(); };
  const whole = on => { view.whole = on; lastTouch = 0; if (on) Object.assign(goal, { x: 0, z: 0, zoom: .45 * 14.75 / Math.max(board.X, board.Z) }); };
  const clampPan = () => { goal.x = Math.max(.75 - board.X, Math.min(board.X - .75, goal.x)); goal.z = Math.max(.75 - board.Z, Math.min(board.Z - .75, goal.z)); goal.zoom = Math.max(.26, Math.min(2.6, goal.zoom)); };
  // Gestures: one finger rotates, two fingers pan and zoom, a tap selects.
  const pts = new Map(); let moved = 0, tapFn = null, many = false; const cvs = R.domElement;
  const pan = (dx, dy) => { const u = view.upx, s = Math.sin(view.az), c = Math.cos(view.az), f = dy * u / Math.sin(view.pitch); goal.x -= dx * u * c + f * s; goal.z -= -dx * u * s + f * c; };
  cvs.addEventListener('pointerdown', e => { try { cvs.setPointerCapture(e.pointerId); } catch { } pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 1) { moved = 0; many = false; } else many = true; });
  cvs.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; moved += Math.hypot(dx, dy); if (moved > 8) { lastTouch = performance.now(); view.spin = false; }
    if (pts.size === 2) { const o = [...pts.entries()].find(q => q[0] !== e.pointerId)[1], a = Math.hypot(p.x - o.x, p.y - o.y), b = Math.hypot(e.clientX - o.x, e.clientY - o.y); if (a > 10) goal.zoom *= b / a; pan(dx / 2, dy / 2); clampPan(); view.zoom = goal.zoom; view.x = goal.x; view.z = goal.z; }
    else if (moved > 8) { if (e.shiftKey || e.buttons === 2) { pan(dx, dy); clampPan(); } else { goal.az -= dx * .0085; view.az = goal.az; } } p.x = e.clientX; p.y = e.clientY;
  });
  const lift = e => { const had = pts.delete(e.pointerId); if (had && e.type === 'pointerup' && moved <= 8 && !many && tapFn) tapFn(e.clientX, e.clientY); };
  cvs.addEventListener('pointerup', lift); cvs.addEventListener('pointercancel', lift); cvs.addEventListener('contextmenu', e => e.preventDefault());
  cvs.addEventListener('wheel', e => { e.preventDefault(); goal.zoom *= Math.exp(-e.deltaY * .0012); clampPan(); lastTouch = performance.now(); }, { passive: false });
  addEventListener('resize', size);
  // What was tapped: nearest mini (if allowed) or nearest hex.
  function hit(x, y, ids, unitsFirst) {
    let best = null, bd = 1e9; const hexpx = 1 / view.upx;
    if (unitsFirst) for (const e of minis.values()) { if (e.gone || e.dark || !e.u.name || (ids && !ids.includes(e.u.tile))) continue; for (const f of [.1, .5, .85]) { const p = proj(head(e.u, f)), d = Math.hypot(p.x - x, p.y - y); if (d < bd && d < Math.max(26, hexpx * .8)) { bd = d; best = e.u.tile; } } } if (best != null) return best;
    for (const t of board.tiles) { if (ids && !ids.includes(t.id)) continue; const p = proj(board.pos(t.id)), d = Math.hypot(p.x - x, (p.y - y) * 1.3); if (d < bd && d < hexpx * 1.15 + 6) { bd = d; best = t.id; } } return best;
  }
  // The house under a tap, if its roof is on.
  const ray = new T.Raycaster(), bx = new T.Box3(), hp = new T.Vector3(); function houseAt(x, y) { if (!board.homes.length) return -1; ray.setFromCamera(new T.Vector2(x / W * 2 - 1, 1 - y / H * 2), cam); let b = -1, bd = 1e9; board.homes.forEach((o, i) => { if (!o.out3 || board.opened === i) return; bx.min.set(o.x - o.hx - .2, 0, o.z - o.hz - .2); bx.max.set(o.x + o.hx + .2, o.top - 1.2, o.z + o.hz + .2); const p = ray.ray.intersectBox(bx, hp); if (p && p.distanceTo(ray.ray.origin) < bd) { bd = p.distanceTo(ray.ray.origin); b = i; } }); return b; }
  // Look closely at one spot while a scene plays.
  const look = (t, z = 1) => { lastTouch = 0; view.track = null; view.whole = false; const p = board.pos(t); goal.x = p.x; goal.z = p.z; goal.zoom = z; };
  // ---- grid ----
  // The roof of a house comes off while somebody in view is inside, while a hex in it can be chosen, or while it stands between the camera and whoever acts. The Campaign's towns do this themselves (game.js).
  const roofRay = new T.Ray(); let roofT = 0; function roofs(now) { const F = board && board.frame; if (!F || !now && ++roofT % 8) return; const L = new Set(board.grid.want ? F.lit : []); for (const e of minis.values()) { if (!e.m.visible || e.gone) continue; const i = F.home(e.u.tile); if (i !== undefined) L.add(i); if (e.u.id === active) { roofRay.origin.copy(e.m.position).y += .7; cam.getWorldDirection(roofRay.direction).negate(); for (const k of F.hides(roofRay)) L.add(k); } } F.open(L); if (!(GAME.G && GAME.G.S)) F.greet([...minis.values()].filter(e => e.m.visible).map(e => e.m.position)); }
  function grid(fn) { if (board.frame) board.frame.lit.clear(); const g = board.grid, h0 = CARDS.shared.cH.value, h1 = fn ? .1 : 1; if (h0 !== h1 && !!fn !== !!g.want) tween(180, k => { CARDS.shared.cH.value = h0 + (h1 - h0) * k; CARDS.see.uThin.value = (1 - CARDS.shared.cH.value) / .9; }); if (!fn) { if (g.visible) tween(160, k => { if (!g.want) g.material.opacity = 1 - k; }).then(() => { if (!g.want) g.visible = false; }); g.want = false; return; } for (const t of board.tiles) { const s = fn(t.id) || {}; board.paint(t.id, s.line || '#ffffff', s.la ?? .3, s.fill, s.fa ?? 0); } board.commit(); if (!g.want) { g.want = true; g.visible = true; const o = g.material.opacity = 0; tween(180, k => { if (g.want) g.material.opacity = o + (1 - o) * k; }); } }

  // ---- popups ----
  const pops = []; function pop(u, text, cls = '') { const d = document.createElement('div'); d.className = 'pop ' + cls; const b = document.createElement('b'); b.textContent = text; b.style.animationDuration = 1.15 / Math.sqrt(speed) + 's'; d.append(b); tags.append(d); const e = { d, p: head(u, .8), t: 1.15 / Math.sqrt(speed) }; e.p.y += pops.filter(q => q.u === u.id && q.t > .7).length * .5; e.u = u.id; pops.push(e); }

  // ---- effects used by the rules engine ----
  const TINT = { fire: '#ff8a2a', radiant: '#ffe58a', force: '#8fb4ff', thunder: '#b9a4ff', poison: '#a6e052', slashing: '#ffd9cf', piercing: '#ffd9cf', bludgeoning: '#ffd9cf', necrotic: '#a6e052', cold: '#7fe6ff', lightning: '#9fd4ff', acid: '#b6e34a', heal: '#66e6c4' };
  const shot = (k) => { const h = MINIS.h, C = MINIS.COLORS, g = { arrow: () => h.G(null, [1.57, 0, 0], null, h.cyl(.018, .018, .6, C.WOOD), h.cone(.05, .12, C.STEEL, [0, .34, 0]), h.cone(.05, .1, '#fff1ee', [0, -.28, 0])), spear: () => h.G(null, [1.57, 0, 0], null, h.cyl(.03, .03, 1.1, C.WOOD), h.cone(.06, .22, C.STEEL, [0, .62, 0])), axe: () => h.G(null, null, null, h.cyl(.03, .03, .5, C.WOOD), h.box(.05, .24, .2, C.STEEL, [0, .16, .1])), boulder: () => h.ball(.38, '#83837d'), stone: () => h.ball(.075, '#83837d'), web: () => h.ball(.17, '#f4f4ff') }[k]; return g ? new T.Mesh(MINIS.bake(g(), 0, 1, 1), CLAY.paint({ amp: .3 })) : null; };
  // o: {from, miss, star}. A shot that misses, or a natural 20 that goes right through, sticks in the ground behind.
  async function fly(a, b, kind, color, arc = .8, ms = 330, o3 = {}) {
    const p = o3.from || head(a, .62), q = head(b, .5), ahead = q.clone().sub(p).setY(0).normalize(), tone = o3.star || 'steel'; if (o3.miss) { q.add(new T.Vector3(-ahead.z, 0, ahead.x).multiplyScalar(.55)).addScaledVector(ahead, 1.1); q.y = board.pos(b.tile).y + .16; } const m = shot(kind), d = p.distanceTo(q), o = new T.Vector3(), n = new T.Vector3(); if (m) scene.add(m); const at = (k, v) => v.lerpVectors(p, q, k).setY(p.y + (q.y - p.y) * k + Math.sin(k * Math.PI) * arc * Math.min(1, d / 6));
    await tween(ms * (.5 + d / 10), k => { at(k, o); if (m) { m.position.copy(o); at(Math.min(1, k + .02), n); if (kind === 'axe') { m.rotation.set(k * 18, Math.atan2(q.x - p.x, q.z - p.z), 0, 'YXZ'); } else if (k < .97) m.lookAt(n); if (kind !== 'boulder' && kind !== 'web' || o3.star) vfx.trail(o, n.clone().sub(o).normalize(), tone, !!o3.star); if (o3.star && kind !== 'boulder' && k > (o3.n || 0) + .22) { o3.n = k; vfx.hoop(o, n.clone().sub(o).normalize(), tone, .42); } } else spark(o, color, 5, { v: .5, up: .3, g: .2, s: .55, r: .06, h: .05 }); }, k => k);
    const end = () => { if (m) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } }; if (!m || !(o3.miss || o3.star) || !['arrow', 'spear', 'axe'].includes(kind)) return end();
    if (o3.miss) { spark(q, '#cbb8a8', 9, { v: 1, up: 1 }); const x = m.rotation.x; tween(260, k => { m.rotation.x = x + Math.sin(k * 26) * .1 * (1 - k); }); setTimeout(end, 1100 / speed); }
    else { const s = m.position.clone(), e = s.clone().addScaledVector(ahead, 2.3); e.y = board.pos(b.tile).y + .12; m.scale.setScalar(1.15); tween(150, k => m.position.lerpVectors(s, e, k), k => k).then(() => { if (Math.abs(e.x) > board.X || Math.abs(e.z) > board.Z) end(); else setTimeout(end, 1300 / speed); }); }
  }
  // ---- the two pictures of an action ----
  // Whoever does something takes up a stance while the die rolls and swaps to its end when it lands (MOVES in people.js). act: hit, fist, throw, cast, call, rally, guard or hide. s: 0 before, 1 after.
  // Creatures on four legs have no such pictures; they rear up and lunge as a whole.
  const able = u => { try { return !!MINIS.stood(formOf(u), gearOf(u)).userData.joints; } catch { return false; } };
  function pose(e, act, s, stab) {
    if (!e || e.gone || !e.u || e.u.hp <= 0) return false; let g; try { if (!able(e.u)) return false; g = MINIS.aimed(formOf(e.u), gearOf(e.u), stab ? { act, s, stab } : { act, s }); } catch (x) { console.error(x); } if (!g || !g.userData.aim) return false;
    if (e.aim && e.aim.t !== 'act') lower(e); if (!e.aim) e.aim = { t: 'act', base: e.m.geometry, n: 0 }; const a = e.aim; a.act = act; a.i = s; a.stab = stab; a.n++; e.m.geometry = e.m.children[0].geometry = g; return true;
  }
  // From the stance to its end, which is held for a moment. act: another end than the one begun.
  function finish(e, act, ms = 520) { const a = e && e.aim; if (!a || a.t !== 'act' || a.i) return !!(a && a.t === 'act'); if (pose(e, act || a.act, 1, a.stab)) relax(e, ms); return true; }
  const relax = (e, ms) => { const a = e.aim, n = a.n; wait(ms).then(() => { if (e.aim === a && a.n === n) lower(e); }); };
  // Back to where they stand, at once: before anything else happens to them.
  function rest(e) { if (!e) return; if (e.back) { e.m.position.copy(e.back.home); e.m.rotation.x = 0; e.back = null; } if (e.aim && !e.loose && !e.lunge && !e.spell) lower(e); }
  // An action without dice: both pictures in a row.
  async function act(u, k) { const e = minis.get(u.id); if (!e || e.walk || !able(u)) return; if (!(e.aim && e.aim.t === 'act' && e.aim.i === 0)) { rest(e); if (pose(e, k, 0)) await wait(300); } finish(e, k, 620); }
  const actOf = w => w.type === 'fist' ? 'fist' : 'hit', stabs = w => w.dt === 'piercing' && /spear|pike|dagger|rapier|gore|spine/i.test(w.n || '');
  // What is called out when somebody does a thing that has no blow and no spell.
  const SAYS = { Rage: 'rally', Reckless: 'rally', 'Action surge': 'rally', 'Slot regained': 'rally', Dash: 'rally', Dodge: 'guard', Disengage: 'guard', 'Nimble escape': 'guard', 'Taking cover': 'guard', Hidden: 'hide' };
  // ---- taking aim ----
  // An archer's figure is made again with the bow up, once for each stage of the draw, and swapped in like the frames of a clay film.
  const AIMS = t => [{ t, pull: 0 }, { t, pull: .5 }, { t, pull: 1 }, { t, pull: 1, off: 1 }], bowOf = w => w.proj !== 'arrow' ? null : /crossbow/i.test(w.n) ? 'xbow' : 'bow', gearOf = u => MINIS.worn[u.kind] || u.D && u.D.wear || {};
  function stance(e, i) { const A = AIMS(e.aim.t)[i]; let g; try { g = MINIS.aimed(e.u.kind, gearOf(e.u), A); } catch { } if (!g || !g.userData.aim) return; e.aim.i = i; e.m.geometry = e.m.children[0].geometry = g; e.m.rotation.y = e.aim.yaw - Math.atan2(g.userData.aim.dir[0], g.userData.aim.dir[2]); }
  const tipOf = e => { const a = e.aim && e.aim.t !== 'act' && e.m.geometry.userData.aim; if (a) return new T.Vector3(...a.tip).multiply(e.m.scale).applyQuaternion(e.m.quaternion).add(e.m.position); if (e.thrown) return e.thrown.position.clone(); return head(e.u, .62); };
  function lower(e) { const a = e.aim; if (!a) return; e.aim = null; e.m.geometry = e.m.children[0].geometry = a.base; if (a.t !== 'act' && e.u.hp > 0) { const s = e.m.rotation.y, d = Math.atan2(Math.sin(a.yaw - s), Math.cos(a.yaw - s)); tween(120, k => { e.m.rotation.y = s + d * k; }); } }
  // Draws the bow, or lifts what will be thrown, and holds it until the die has settled.
  function ready(u, w) {
    const e = minis.get(u.id), t = bowOf(w); if (e.aim) lower(e); if (e.tense) e.tense.release();
    if (t) { e.aim = { t, base: e.m.geometry, yaw: e.m.rotation.y }; stance(e, 0); const me = e.aim; SFX.play(t === 'xbow' ? 'crank' : 'draw'); tween(620, k => { if (e.aim !== me || me.i === 3) return; const i = k < .3 ? 0 : k < .72 ? 1 : 2; if (i !== me.i) stance(e, i); e.m.rotation.x = -.05 * k; }); }
    else { const up = pose(e, 'throw', 0), m = e.thrown = shot(w.proj); if (m) { scene.add(m); const f = () => { if (e.thrown !== m) return vfx.follow.delete(f); const y = e.m.rotation.y, side = w.proj === 'boulder' ? 0 : -.34, a = e.aim && e.m.geometry.userData.aim; if (a) { m.position.set(a.tip[0], a.tip[1], a.tip[2] + (w.proj === 'spear' ? .12 : 0)).multiply(e.m.scale).applyQuaternion(e.m.quaternion).add(e.m.position); m.position.y += (w.proj === 'boulder' ? .42 : .07) + Math.sin(clock.t * 9) * .012; } else m.position.copy(head(u, w.proj === 'boulder' ? 1.08 : .92)).add(new T.Vector3(Math.cos(y) * side - Math.sin(y) * .12, Math.sin(clock.t * 9) * .012, -Math.sin(y) * side - Math.cos(y) * .12)); m.rotation.set(w.proj === 'axe' ? -.5 : -.14, y, 0, 'YXZ'); }; f(); vfx.follow.add(f); } tween(260, k => { if (e.loose) e.m.rotation.x = (up ? -.06 : -.2) * k; }); }
    e.tense = vfx.tense(() => tipOf(e));
  }
  // Lets go. Gives the place it leaves from.
  function unleash(u) { const e = minis.get(u.id), p = tipOf(e); if (e.tense) { e.tense.release(); e.tense = null; } if (e.thrown) { const m = e.thrown; e.thrown = null; scene.remove(m); m.geometry.dispose(); m.material.dispose(); }
    if (finish(e)) { tween(240, k => { if (u.hp > 0) e.m.rotation.x = .12 * Math.sin(k * Math.PI); }); return p; }
    if (e.aim) { const me = e.aim; stance(e, 3); tween(200, k => { e.m.rotation.x = (me.t === 'xbow' ? -.16 : -.07) * (1 - k); }); wait(420).then(() => { if (e.aim === me) lower(e); }); } else tween(300, k => { if (u.hp > 0) e.m.rotation.x = k < .3 ? -.2 + .5 * k / .3 : .3 * (1 - (k - .3) / .7); }, k => k); return p; }
  // The figures an archer will need, made one at a time while nothing moves, so that the first shot does not stutter.
  const toMake = []; let making = null;
  function warm(u) {
    const L = u.D && u.D.acts || (DATA.FOES[u.kind] || {}).atk || [], w = L.find(w => bowOf(w)), put = a => toMake.push([u, a]), both = (act, stab) => { for (const s of [0, 1]) put(stab ? { act, s, stab } : { act, s }); }; if (!able(u)) return;
    const blow = L.find(w => w.melee && !isSpell(w) && (w.k === 'atk' || !u.D)); if (blow) both(actOf(blow), stabs(blow)); if (w) for (const a of AIMS(bowOf(w))) put(a); if (L.some(w => w.proj && !bowOf(w) && !isSpell(w))) both('throw'); if (L.some(w => isSpell(w) || w.slot || w.cantrip) || (DATA.FOES[u.kind] || {}).spells) both('cast');
    if (u.side === 'foe') put({ slack: 1 });
  }
  // A few milliseconds of it in every pause between pictures. Whoever's turn it is comes first.
  setInterval(() => { if (held || document.hidden) return; const t = performance.now(), ms = tw.size || vfx.busy ? 3 : 8; try { while (performance.now() - t < ms) { if (!making) { if (!toMake.length) return; let i = toMake.findIndex(([u]) => u.id === active); if (i < 0) i = 0; const [u, a] = toMake.splice(i, 1)[0]; if (!minis.has(u.id) || minis.get(u.id).u !== u) continue; making = MINIS.slowly(formOf(u), gearOf(u), a); } if (making.next().done) making = null; } } catch { making = null; } }, 24);
  const flash = (m, c = '#ffffff', n = .8) => tween(200, k => { m.material.emissive.set(c); m.material.emissiveIntensity = n * (1 - k); });
  // ---- spells ----
  // A spell gathers in the caster's hand while the dice roll and goes off once they have settled: `pend` is what waits for that. Every effect that shows a result lets it go first.
  const PROJ = { fire: 'fire', holy: 'radiant', force: 'force', grave: 'necrotic', mind: 'psychic' }, HARMS = ['psychic', 'fire', 'cold', 'lightning', 'acid', 'poison', 'radiant', 'force', 'thunder', 'necrotic'], GOOD = { bless: 'radiant', aid: 'radiant', hope: 'radiant', turn: 'radiant', revive: 'radiant', spare: 'heal', rest: 'heal', heal: 'heal', mass: 'heal', preserve: 'heal', hex: 'curse', bane: 'curse', tele: 'mist' }, EFF = { faith: 'radiant', sanct: 'radiant', guard: 'radiant', stride: 'nature', bark: 'nature', haste: 'force', blur: 'mist', life: 'necrotic' };
  const isSpell = w => w.proj in PROJ || !w.wpn && !!w.melee && !!(w.cantrip || w.slot), kindOf = a => a.look || GOOD[a.k] || EFF[a.eff] || (a.zone === 'spike' ? 'nature' : a.pool && a.eff === 'sleep' ? 'mist' : a.spirit ? 'radiant' : HARMS.includes(a.dt) ? a.dt : PROJ[a.proj] || 'force'), CRY = { fire: 'fire', cold: 'ice', lightning: 'zap', thunder: 'boom', radiant: 'holy' };
  // Rays are not thrown: they burn from the hand to the target in one line.
  const isRay = w => isSpell(w) && !w.melee && (w.k === 'rays' || /\b(ray|beam|blast)\b/i.test(w.n || ''));
  // How heavy a weapon falls: a greatsword or an ogre's club shakes more than a dagger.
  const heft = (a, w) => w.proj === 'arrow' ? .8 : (/great|maul|halberd|glaive|pike|slam|club|boulder|rock/i.test(w.n || '') || (DATA.FOES[a.kind] || {}).big ? 1.5 : /dagger|dart|off-hand|knife|sling/i.test(w.n || '') ? .75 : 1);
  let pend = null, going = null, blast = null, mood = null;
  // A natural 20 (or whatever roll scores a critical hit): who rolled it, with what, and the colour of its light. hush: how long time nearly stands still.
  let nat = null, arm = null, hush = 0;
  const HOW = w => isSpell(w) ? 'spell' : w.proj === 'arrow' ? bowOf(w) === 'xbow' ? 'bolt' : 'arrow' : ['boulder', 'stone'].includes(w.proj) || w.dt === 'bludgeoning' ? 'crush' : w.proj !== 'axe' && w.dt === 'piercing' ? 'thrust' : 'slash';
  // The moment between the die and the blow: what is held blazes up.
  async function blaze(a) { if (!nat || nat.a !== a.id || nat.lit) return; nat.lit = true; const e = minis.get(a.id); SFX.play('nat20'); if (e.spell) e.spell.surge(nat.tone); else if (e.tense) e.tense.surge(nat.tone); else { const t = vfx.tense(() => palm(e), nat.tone); t.surge(nat.tone); wait(330).then(() => t.release()); } await wait(270); }
  const flush = async () => { if (pend) { const f = pend; pend = null; going = f(); } if (going) { const g = going; await g; if (going === g) going = null; } };
  const palm = e => { const h = e.m.geometry.userData.palm || [0, .9, .4]; return new T.Vector3(...h).multiply(e.m.scale).applyQuaternion(e.m.quaternion).add(e.m.position); }, chestOf = t => head(t, .5), power = a => Math.min(3, 1 + (a.slot || 0) * .55);
  // end: how the gesture ends, cast (thrown forward) or call (arms to the sky).
  function gather(u, kind, pow, end = 'cast') { const e = minis.get(u.id); if (e.spell) { e.spell.release(); e.spell = null; } rest(e); e.end = end; const up = pose(e, 'cast', 0); e.spell = vfx.begin(kind, () => palm(e), () => e.m.position.clone(), pow); SFX.play('charge'); tween(260, k => { if (e.spell) e.m.rotation.x = (up ? -.04 : -.11) * k; }); }
  // Lets go of what the caster holds; gives the place it leaves from.
  function letGo(u) { const e = minis.get(u.id); if (!e.spell) return palm(e); const up = finish(e, e.end), p = e.spell.release(); e.spell = null; if (!e.lunge && !e.back) tween(300, k => { if (u.hp > 0 && !e.back) e.m.rotation.x = up ? .1 * Math.sin(k * Math.PI) : k < .3 ? -.11 + .31 * k / .3 : .2 * (1 - (k - .3) / .7); }, k => k); return p; }
  const loose = async (a, t, w, ms, miss) => { const top = nat && nat.a === a.id && !miss ? nat.tone : null;
    if (!isSpell(w)) { const bow = bowOf(w), from = unleash(a); SFX.play(bow ? 'twang' : 'shoot'); if (top && bow) { const d = chestOf(t).sub(from).normalize(); vfx.hoop(from, d, top, bow === 'xbow' ? .9 : .65, 280, 'ring'); } return fly(a, t, w.proj, '#fff', bow === 'xbow' ? .12 : bow ? .42 : .8, ms || (bow ? top ? 170 : 230 : 330), { from, miss, star: top }); }
    const p = letGo(a), k = kindOf(w), q = chestOf(t); if (w.spirit) { SFX.play('magic'); await vfx.hammer(k, board.pos(t.tile), minis.get(t.id).h); return; }
    if (miss) { const d = q.clone().sub(p).setY(0).normalize(); q.add(new T.Vector3(-d.z, 0, d.x).multiplyScalar(.75)).addScaledVector(d, .9); q.y = board.pos(t.tile).y + .12; } if (isRay(w)) { if (miss) { const d = q.clone().sub(p).normalize(); q.addScaledVector(d, 1.6); } SFX.play('beam'); await vfx.laser(k, p, q, { star: top }); } else { SFX.play(CRY[k] || 'magic'); await vfx.shoot(k, p, q, { ms: ms || 400, star: top }); } if (miss) vfx.hit(k, q, q.clone()); };
  // ---- timed blocks ----
  // A ring closes on the hero as the blow comes in. One tap (or space) as it meets the inner ring blocks half; dead on time blocks three quarters.
  // Times are real time, whatever the game speed. `auto` lets the tests answer.
  const guard = {
    mode: 'on', auto: null, taught: 3, on: false, count: 0,
    async run(L, a, w) {
      if (guard.mode === 'off') return 0; const slow = guard.mode === 'slow' ? 1.6 : 1, teach = guard.taught > 0, A = minis.get(a.id), big = !!(DATA.FOES[a.kind] || {}).big;
      const D = (teach ? 1250 : big ? 980 : 700 + Math.random() * 240) * slow, OK = 190 * slow, DEAD = 80 * slow, LATE = 130 * slow, all = D + LATE; let now = 0, at = null, struck = false;
      const d = document.createElement('div'); d.className = 'guard'; d.innerHTML = L.map(() => '<div class="gr"><i class="in"></i><i class="out"></i></div>').join('') + `<p>${L.length > 1 ? 'Brace!' : 'Block!'}${teach ? '<small>Tap as the ring closes</small>' : ''}</p>`; document.body.append(d); const rings = [...d.querySelectorAll('.gr')], word = d.querySelector('p');
      const press = e => { if (e.type === 'keydown' && ![' ', 'Enter'].includes(e.key)) return; e.preventDefault(); e.stopPropagation(); if (at != null || now < D * .12) return; at = now; d.classList.add(Math.abs(at - D) <= DEAD ? 'dead' : Math.abs(at - D) <= OK ? 'ok' : 'bad'); }, eat = e => { e.preventDefault(); e.stopPropagation(); };
      const evs = [['pointerdown', press], ['keydown', press], ['pointerup', eat], ['click', eat]]; for (const [k, f] of evs) addEventListener(k, f, { capture: true, passive: false }); guard.on = true; guard.count++;
      const base = A && A.lunge ? A.m.position.clone() : null, dir = A && A.lunge, lead = w && w.melee ? 90 : A && A.loose ? 300 : 0;
      const plan = guard.auto ? guard.auto(D) : null;
      await tween(all * speed, k => {
        now = k * all; if (plan != null && at == null && now >= plan) press({ type: 'auto', preventDefault() { }, stopPropagation() { } });
        const q = Math.min(1.12, now / D), s = Math.max(.86, 1 + (1 - q) * 2.1);
        L.forEach((t, i) => { const p = proj(head(t, .42)), r = Math.max(26, .95 / view.upx); rings[i].style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; rings[i].style.setProperty('--r', r.toFixed(1) + 'px'); rings[i].lastChild.style.transform = `translate(-50%,-50%) scale(${s.toFixed(3)})`; if (!i) word.style.transform = `translate(${p.x.toFixed(1)}px,${(p.y + r * 1.25).toFixed(1)}px)`; });
        if (base && !struck) { A.m.position.copy(base).addScaledVector(dir, -.16 * Math.min(1, q)); A.m.position.x += Math.sin(now * .05) * .012; }
        if (lead && !struck && now >= D - lead) { struck = true; if (A.loose) { const v = A.loose; A.loose = null; loose(a, L[0], v, lead * speed / (.5 + G_len(a, L[0]) / 10)); } else fx.contact(a, L[0]); }
      }, k => k);
      for (const [k, f] of evs) removeEventListener(k, f, { capture: true }); guard.on = false; const off = at == null ? 1e9 : Math.abs(at - D), g = off <= DEAD ? 2 : off <= OK ? 1 : 0;
      if (at != null && teach) { guard.taught--; if (guard.learnt) guard.learnt(guard.taught); } setTimeout(() => d.remove(), 160); d.classList.add('done');
      for (const t of L) { if (g) { spark(head(t, .5), g === 2 ? '#ffe08a' : '#cfe8ff', g === 2 ? 34 : 16, { v: 2.4, up: 1.6, s: .34 }); pop(t, g === 2 ? 'Perfect block' : 'Blocked', 'guarded'); } else if (at != null) pop(t, at < D ? 'Too soon' : 'Too late', 'late'); }
      if (g) SFX.play(g === 2 ? 'perfect' : 'block'); return g;
    }
  };
  const G_len = (a, b) => head(a, .62).distanceTo(head(b, .5));
  const G_far = (a, b) => board.pos(a).distanceTo(board.pos(b)) > 5;
  const FELT = { Saved: 1, Resisted: 1, Immune: 1, Alert: 1, Quarry: 1, 'Uncanny dodge': 1, 'On fire': 1, Doused: 1, Hiss: 1, Conducts: 1, Shattered: 1, Thawed: 1, Frozen: 1, Slips: 1, Shocked: 1, Free: 1, Slowed: 1, Prone: 1 }; // what is not the spell itself taking hold
  // ---- jumps, moving ground and breaking things (ground.js, terrain.js) ----
  // A jump: crouch, fly, land. Higher over anything in between, and hands first onto a ledge.
  async function bound(u, e, a, b) { const m = e.m, s = m.scale.x, far = Math.hypot(b.x - a.x, b.z - a.z), up = Math.max(0, b.y - a.y), ms = 300 + far * 55 + Math.abs(b.y - a.y) * 50; await tween(130, k => { m.scale.y = s * (1 - .16 * k); m.rotation.x = .12 * k; }); SFX.play('miss'); dust(a, 6, .5); await tween(ms, k => { m.position.lerpVectors(a, b, k); const h = .55 + far * .16 + up * .35; m.position.y = (b.y >= a.y ? a.y + (b.y - a.y) * Math.min(1, k * 1.35) : a.y + (b.y - a.y) * k * k) + Math.sin(k * Math.PI) * h; m.scale.y = s * (1 + .1 * Math.sin(k * Math.PI)); m.rotation.x = .12 - .5 * Math.sin(k * Math.PI) * (k < .5 ? .5 : -.4); }, k => k); m.position.copy(b); m.rotation.x = 0; SFX.play('step'); const drop = a.y - b.y; dust(b, 8 + drop * 4, .6 + drop * .2); if (drop > 2.5) vfx.rumble(.12); await tween(150, k => { m.scale.y = s * (1 - .18 * Math.sin(k * Math.PI)); }); m.scale.y = s; mark(u); }
  const EARTH = ['#c9b796', '#8f7a5c', '#6a5842'].map(c => new T.Color(c)), dust = (p, n, v = 1, c) => { const C = c ? [new T.Color(c).multiplyScalar(1.15), new T.Color(c).multiplyScalar(.7)] : null; if (calm) n *= .5; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = .2 + Math.random() * .6, z = .05 + Math.random() * .12; vfx.emit({ p: new T.Vector3(p.x + Math.sin(a) * r, p.y + .1, p.z + Math.cos(a) * r), v: new T.Vector3(Math.sin(a) * v * (.6 + Math.random()), v * (.5 + Math.random() * 1.4), Math.cos(a) * v * (.6 + Math.random())), g: 4.5, s: [z, z * (.8 + Math.random() * .8), z], life: .5 + Math.random() * .5, spin: 6, c: C || [EARTH[i % 2], EARTH[2]] }); } };
  const popAt = (p, text, cls = '') => { const d = document.createElement('div'); d.className = 'pop ' + cls; const b = document.createElement('b'); b.textContent = text; b.style.animationDuration = 1.15 / Math.sqrt(speed) + 's'; d.append(b); tags.append(d); pops.push({ d, p: p.clone().setY(p.y + 1.5), t: 1.15 / Math.sqrt(speed) }); };
  // Everyone and everything lying about stands on the ground as it is now. fallen.loose: [{obj, tile, dy}], the dead (corpse.js).
  // What is struck when it is not a creature: found by id like a figure, but never drawn or listed.
  let target1 = null; minis.get = id => id === -99 ? target1 : Map.prototype.get.call(minis, id);
  const settle = () => { for (const e of minis.values()) if (!e.walk && e.m.visible) e.m.position.y = board.pos(e.u.tile).y + (e.u.hp <= 0 && !e.gone ? .5 : 0); for (const o of fallen.loose) o.obj.position.y = board.pos(o.tile).y + (o.dy || 0); };
  const fx = {
    // list: [{t, d}], hexes and how many steps they moved.
    async land(list, S) { await flush(); const L = list.map(x => x.t), P0 = L.map(t => board.pos(t)); frame(L); await wait(120); for (const t of L) { const l = S.land[t]; board.ground.set(t, l.h, l.c); } for (const r of S.traps || []) if (L.includes(r.t)) drop('trap' + r.t); const go = board.ground.morph(L), up = list.some(x => x.d > 0); SFX.play('boom'); vfx.rumble(.1 + Math.min(.16, L.length * .03)); let n = 0; await tween(calm ? 260 : 680, k => { go(k); settle(); if (k > n) { n += .22; for (const p of L) { const q = board.pos(p); dust(q, up ? 5 : 4, up ? 1.1 : .6); } } }, k => k < 1 ? 1 - (1 - k) ** 2.4 : 1); settle(); zones(S.zones || []); focus(L[0]); await wait(140); },
    async smash(u, t, w) { const E = minis.get(u.id), G0 = GAME.G, hit = G0 && G0.facing && board.frame && G0.facing(u.tile, t), at = hit && hit.hit ? board.frame.place(hit.pid, 0) : board.pos(t), q = at.clone().setY(at.y + .8), dummy = { id: -99, tile: t, hp: 1, max: 1, cond: {}, name: '', kind: '' }, o = new T.Object3D(); o.position.copy(at); o.visible = false; await flush(); target1 = { m: o, u: dummy, h: 1.5, gone: true }; try { await fx.swing(u, dummy, w); if (w.proj || isSpell(w)) await wait(300); await flush(); if (E.lunge || E.loose) await fx.contact(u, dummy); await flush(); } finally { target1 = null; arm = null; } const d = q.clone().sub(E.m.position).setY(0).normalize(); if (!isSpell(w)) vfx.strike(HOW(w), q, at, d, heft(u, w)); else vfx.hit(kindOf(w), q, at); SFX.play('thud'); if (!calm) hush = .07; },
    async crack(s, t, left) { const F = s.pid != null && board.frame; if (s.pid != null && !F) return; const p = F ? F.place(s.pid, .4) : board.pos(t), col = F ? F.colour(s.pid) : board.ground.tint(s), j = F ? F.jolt(s.pid) : board.ground.jolt(s); dust(p.clone().setY(p.y + .5), 9, 1.3, col); SFX.play('thud'); popAt(p, left > .66 ? 'Chipped' : left > .33 ? 'Cracked' : 'About to go'); await tween(260, j); if (left <= .67) F ? F.scar(s.pid, left) : board.ground.scar(s, left); await wait(120); },
    async wreck(s, way, dt, S) { await flush(); frame([...s.tiles, ...way]); await wait(140); const col = board.ground.tint(s), f = board.ground.fell(s, way), big = s.tiles.length; SFX.play(f.over ? 'door' : 'boom'); for (const p of f.spots) dust(p.clone().setY(p.y + .6), f.over ? 8 : 20, 1.8, col); if (!f.over) vfx.rumble(.14 + Math.min(.2, big * .05)); let hit = false; await tween(f.over ? 900 : 950, k => { f.run(k); if (f.over && k > .62 && !hit) { hit = true; SFX.play('boom'); vfx.rumble(.2); for (const p of f.end) dust(p, 16, 1.7, s.k === 'tree' ? '#7f9a4a' : col); } }, k => k); UI.refresh(); },
    // A door, one piece of a house, and a whole one (homes.js, frame.js).
    async door(p) { const f = board.frame && board.frame.door(p.id); if (!f) return; SFX.play('door'); await tween(260, f); },
    async part(p, by, S, dir) { await flush(); const F = board.frame, big = p.k !== 'door' && p.k !== 'post'; if (!F) return; roofs(1); frame(p.tiles); await wait(120); const at = F.place(p.id, .9), col = F.colour(p.id), f = F.part(p.id, dir); if (p.k === 'roof' || p.k === 'floor') settle(); SFX.play(p.k === 'door' || p.k === 'post' ? 'door' : 'boom'); dust(at, big ? 20 : 9, big ? 1.7 : 1.1, col); vfx.rumble(big ? .14 : .06); await tween(calm ? 300 : 800, f.run, k => k); if (p.k === 'roof') dust(at.clone().setY(at.y - 2), 12, 1.5, col); UI.refresh(); },
    async raze(H, left, S) { await flush(); const F = board.frame; if (!F) return; roofs(1); frame(H.tiles); await wait(160); const f = F.raze(H.id, left); settle(); SFX.play('boom'); vfx.rumble(.34); for (const t of H.tiles) dust(board.pos(t).setY(board.pos(t).y + .8), 12, 2, F.homes[H.id].H.wall); await tween(calm ? 400 : 1150, f.run, k => k); SFX.play('boom'); UI.refresh(); },
    async step(u, from, to) { const e = minis.get(u.id); rest(e); const a = e.m.position.clone(), b = board.pos(to); focus(to); turnTo(e.m, b); const big = Math.abs(b.y - a.y), side = e.side = -(e.side || 1); if (big > 1.3 || Math.hypot(b.x - a.x, b.z - a.z) > 2.2) return bound(u, e, a, b); SFX.play('step'); await tween(175, k => { e.m.position.lerpVectors(a, b, k); e.m.position.y = a.y + (b.y - a.y) * k + Math.sin(k * Math.PI) * (.38 + big * .4); e.m.rotation.z = Math.sin(k * Math.PI) * .1 * side; }); e.m.rotation.z = 0; mark(u); },
    async swing(a, t, w) {
      await flush(); mood = nat = null; arm = { a: a.id, w, u: a, fresh: true }; const A = minis.get(a.id), B = minis.get(t.id); rest(A); const s = A.m.position.clone(), d = B.m.position.clone().sub(s); if (d.length() > 5) { frame([a.tile, t.tile]); await wait(180); } if (A.aim) lower(A); await turnTo(A.m, B.m.position); if (isSpell(w) || w.proj || !w.melee) pend = () => fx.contact(a, t);
      if (isSpell(w)) { gather(a, kindOf(w), power(w)); if (!w.melee) { A.loose = w; await wait(240); return; } } else if (w.proj || !w.melee) { A.loose = w; ready(a, w); await wait(200); return; }
      const up = isSpell(w) ? !!A.aim : pose(A, actOf(w), 0, stabs(w)); d.y = 0; d.normalize(); A.lunge = d; await tween(190, k => { A.m.position.copy(s).addScaledVector(d, -.22 * k); A.m.rotation.x = (up ? -.06 : -.25) * k; });
    },
    async contact(a, t, miss) { const A = minis.get(a.id); if (!miss && A && (A.loose || A.lunge)) await blaze(a); if (A && A.loose) { const w = A.loose; A.loose = null; await loose(a, t, w, undefined, miss); return; } if (!A || !A.lunge) return; const d = A.lunge, h = board.pos(a.tile), s = A.m.position.clone(), q = h.clone().addScaledVector(d, nat && nat.a === a.id && !miss ? .86 : .62); A.lunge = null; const up = !!A.aim && A.aim.t === 'act', r0 = up ? -.06 : -.25, r1 = up ? .1 : .35, me = A.back = { home: h }; if (up && !A.spell) finish(A, null, 1500); await tween(90, k => { A.m.position.lerpVectors(s, q, k); A.m.rotation.x = r0 + (r1 - r0) * k; }, k => k); if (A.spell) letGo(a);
      // The end of the blow is held, then they step back.
      wait(up ? 420 : 0).then(() => { if (A.back !== me) return; if (A.aim) lower(A); return tween(260, k => { if (A.back === me && a.hp > 0) { A.m.position.lerpVectors(q, h, k); A.m.rotation.x = r1 * (1 - k); } }); }).then(() => { if (A.back === me) A.back = null; }); },
    async miss(a, t, w) { pend = nat = null; if (arm) arm.fresh = false; await fx.contact(a, t, true); const B = minis.get(t.id); rest(B); SFX.play('miss'); pop(t, 'Miss'); const h = B.m.position.clone(), d = h.clone().sub(minis.get(a.id).m.position).setY(0).normalize(), s = new T.Vector3(-d.z, 0, d.x); await tween(260, k => { if (t.hp > 0) B.m.position.copy(h).addScaledVector(s, Math.sin(k * 3.14) * .32); }); await wait(180); },
    async dmg(t, n, dt, crit) { if (fx.last) { const l = fx.last; fx.last = null; await fx.contact(l, t); } const B = minis.get(t.id); rest(B); const top = crit && nat && arm && arm.a === nat.a ? nat : null, blow = arm && arm.fresh && !isSpell(arm.w) && arm.a !== t.id, from = (top || blow) && minis.get(arm.a), push = !from || from === B ? 0 : top ? .42 : blow ? .2 * heft(arm.u, arm.w) : 0; if (arm) arm.fresh = false; nat = null; mark(t); if (push) { const d = B.m.position.clone().sub(from.m.position).setY(0).normalize(), h0 = B.m.position.clone(); if (top) vfx.critical(HOW(arm.w), chestOf(t), board.pos(t.tile), d, top.tone, kindOf(arm.w)); else { vfx.strike(HOW(arm.w), chestOf(t), board.pos(t.tile), d, heft(arm.u, arm.w)); SFX.play('thud'); } if (!calm) hush = top ? .17 : .06 + .03 * heft(arm.u, arm.w); tween(top ? 420 : 260, k => { if (t.hp > 0) B.m.position.set(h0.x + d.x * push * Math.sin(Math.min(1, k * 1.0) * Math.PI) * (1 - k * .4), B.m.position.y, h0.z + d.z * push * Math.sin(k * Math.PI) * (1 - k * .4)); }); } SFX.play(crit ? 'crit' : dt === 'fire' ? 'fire' : 'hit'); pop(t, n ? n + (crit ? '!' : '') : 'No harm', n ? crit ? 'crit' : 'dmg' : 'heal'); if (HARMS.includes(dt)) vfx.hit(dt, chestOf(t), board.pos(t.tile), crit); else spark(head(t, .5), TINT[dt] || '#fff', crit ? 34 : 18, { v: 2.6, s: .34 }); flash(B.m, TINT[dt]); const h = B.m.position.clone(); await tween(top ? 440 : push ? 280 : 240, k => { if (!push) B.m.position.x = h.x + Math.sin(k * 22) * .09 * (1 - k); }); B.m.position.copy(h); UI.refresh(); await wait(200); },
    async heal(t, n) { if (t.id === active && t.side === 'hero' && !minis.get(t.id).aim) await act(t, 'rally'); mark(t); SFX.play('heal'); pop(t, '+' + n, 'heal'); vfx.settle('heal', board.pos(t.tile), minis.get(t.id).h); flash(minis.get(t.id).m, TINT.heal, .7); UI.refresh(); await wait(420); },
    zones,
    async revive(u) { remove(u.id); add(u); const e = minis.get(u.id); SFX.play('holy'); vfx.column('radiant', board.pos(u.tile), .6, 700); const z = e.m.rotation.z; if (z) await tween(320, k => lay(e, 1 - k)); e.m.rotation.z = 0; e.m.position.copy(board.pos(u.tile)); pop(u, 'Alive!', 'heal'); UI.refresh(); await wait(420); },
    async pop(u, t) { if (!minis.has(u.id)) return; { const F = DATA.FOES[u.kind] || {}, k = Object.hasOwn(SAYS, t) ? SAYS[t] : F.call && F.call.w === t ? 'rally' : t === 'Animate dead' ? 'call' : null; if (k && u.hp > 0) await act(u, k); else if (t === 'Spotted') rest(minis.get(u.id)); } mark(u); pop(u, t); if (t === 'Shield') vfx.ward('force', head(u, .5), minis.get(u.id).h * .62); else if (mood && clock.t < mood.till && !(t in FELT ? FELT[t] : 0)) { if (mood.good) vfx.settle(mood.kind, board.pos(u.tile), minis.get(u.id).h); else vfx.hit(mood.kind, head(u, .5), board.pos(u.tile)); } UI.refresh(); await wait(340); },
    async down(t) { const e = minis.get(t.id); rest(e); mark(t); SFX.play('fall'); pop(t, 'Down'); await tween(320, k => lay(e, k), k => k * k); spark(board.pos(t.tile), '#cbb8a8', 12, { v: 1.4, up: .6 }); await wait(300); },
    async rise(t) { const e = minis.get(t.id); mark(t); if (Math.abs(e.m.rotation.z) > .1) { const z = e.m.rotation.z; await tween(320, k => { lay(e, 1 - k); }); } e.m.rotation.z = 0; e.m.position.copy(board.pos(t.tile)); },
    async die(t) { const e = minis.get(t.id); rest(e); if (e.aim) lower(e); e.gone = true; e.tag.hidden = true; await fallen.fall(t, e.m); e.m.visible = false; UI.refresh(); },
    // rolls: dice follow, so the spell is held until they have settled.
    async cast(u, a, tile, rolls) {
      const e = minis.get(u.id), kind = kindOf(a), far = tile !== u.tile; if (far && G_far(u.tile, tile)) { frame([u.tile, tile]); await wait(180); } if (far) await turnTo(e.m, board.pos(tile)); gather(u, kind, power(a), far || ['cone', 'burst', 'line', 'save', 'hex'].includes(a.k) ? 'cast' : 'call'); await wait(rolls ? 300 : 620); mood = null;
      if (['cone', 'burst', 'line'].includes(a.k)) { blast = { u, a, tile, rolls }; return; }
      const go = async () => {
        const p = letGo(u), g = board.pos(tile), t = [...minis.values()].find(x => !x.gone && x.u.tile === tile), q = t ? chestOf(t.u) : g.clone().setY(g.y + .7), good = a.k === 'pow' ? a.aim ? a.aim === 'ally' : !/unholy|faithless|presence|arms/.test(a.p) : !['save', 'hex', 'bane', 'turn'].includes(a.k); SFX.play(CRY[kind] || 'magic'); mood = { kind, good, till: clock.t + 6 };
        if (a.k === 'save' && kind === 'radiant') await vfx.column(kind, g); else if (a.k === 'save') await vfx.shoot(kind, p, q, { arc: 1.3 }); else if (a.k === 'hex') await vfx.shoot(kind, p, q, { arc: 1.2, ms: 420 }); else { vfx.wave(e.m.position, kind, far ? 1.2 : a.k === 'self' ? 1.4 : 3.4, 560); if (far) await vfx.shoot(kind, p, q, { arc: 1.1, small: 1 }); if (a.k === 'self') { vfx.settle(kind, g, e.h); mood = null; } await wait(120); }
      };
      if (rolls) pend = go; else await go();
    },
    async missile(a, t, n) { await flush(); frame([a.tile, t.tile]); await turnTo(minis.get(a.id).m, minis.get(t.id).m.position); gather(a, 'force', 1 + n * .15); await wait(620); const p = letGo(a), q = chestOf(t), L = []; for (let i = 0; i < n; i++) { SFX.play('magic'); L.push(vfx.shoot('force', p, q, { ms: 420, arc: .5 + (i % 3) * .5, side: (i % 2 ? 1 : -1) * (.5 + (i >> 1) * .45), small: 1 }).then(() => vfx.hit('force', q, board.pos(t.tile)))); await wait(95); } await Promise.all(L); },
    async area(A, dt, from) {
      const b = blast; blast = null; const kind = b ? kindOf(b.a) : HARMS.includes(dt) ? dt : 'force', go = async () => {
        const c = board.pos(from), spots = A.map(i => board.pos(i)), cry = () => SFX.play(kind === 'fire' ? 'fire' : CRY[kind] || (b && b.a.raw ? 'magic' : 'boom')), p = b ? letGo(b.u) : null; if (b) mood = { kind, good: false, till: clock.t + 6 };
        if (b && b.a.k === 'line') { let far = spots[0] || c, d = 0; for (const s of spots) if (s.distanceTo(c) > d) { d = s.distanceTo(c); far = s; } cry(); await vfx.line(kind, p, far.clone().setY(far.y + .7), spots); await wait(120); return; }
        if (b && b.a.k === 'burst' && from !== b.u.tile) { SFX.play('magic'); await vfx.shoot(kind, p, c.clone().setY(c.y + .25), { arc: 1.8, ms: 430 }); } cry(); if (kind === 'fire') SFX.play('boom'); await vfx.area(kind, spots, c, A.includes(from));
      }; if (b && b.rolls) pend = go; else { await flush(); await go(); }
    },
    async tele(u, f, to) { await flush(); const e = minis.get(u.id); rest(e); gather(u, 'mist', 1.6); await wait(420); letGo(u); vfx.settle('mist', board.pos(f), e.h); SFX.play('magic'); const s = e.m.scale.x; await tween(180, k => e.m.scale.setScalar(s * (1 - k * .98))); e.m.position.copy(board.pos(to)); vfx.settle('mist', board.pos(to), e.h); vfx.wave(board.pos(to), 'mist', 1.3); focus(to); await tween(200, k => e.m.scale.setScalar(s * (.02 + .98 * k))); mark(u); },
    // A druid takes another shape, or their own again: they shrink into leaves and light, and something else grows out.
    async shape(u) { await flush(); const e = minis.get(u.id); if (!e) return; const yaw = e.m.rotation.y, at = board.pos(u.tile), s = e.m.scale.x; SFX.play('magic'); vfx.settle('nature', at, e.h); await tween(220, k => e.m.scale.setScalar(s * (1 - k * .97))); remove(u.id); add(u); const n = minis.get(u.id), z = n.m.scale.x; n.m.rotation.y = yaw; if (active === u.id) mark(u); vfx.wave(at, 'nature', 1.4); await tween(260, k => n.m.scale.setScalar(z * (.03 + .97 * k))); n.m.scale.setScalar(z); UI.refresh(); await wait(160); },
    async free(u) { frame([u.tile]); const m = props.cage; SFX.play('miss'); if (m) { const y = m.position.y; await tween(420, k => { m.position.y = y - 2.9 * k; }, k => k * k); drop('cage'); } mark(u); pop(u, 'Free!', 'heal'); spark(head(u, .3), TINT.heal, 26, { v: 1, up: 2, g: .5 }); UI.refresh(); await wait(420); },
    async gone(u) { const e = minis.get(u.id); if (!e) return; frame([u.tile]); await wait(260); pop(u, 'Dragged away'); SFX.play('lose'); drop('cage'); e.gone = true; e.tag.hidden = true; await tween(420, k => { e.m.position.y -= .06 * k; e.m.scale.multiplyScalar(1 - .06 * k); }); e.m.visible = false; UI.refresh(); await wait(420); },
    async flee(L) { frame(L.map(u => u.tile)); SFX.play('step'); await Promise.all(L.map(async u => { const e = minis.get(u.id); if (!e) return; pop(u, 'Flees'); e.tag.hidden = true; const a = e.m.position.clone(), l = Math.hypot(a.x, a.z) || 1, b = new T.Vector3(a.x + a.x / l * 3, a.y, a.z + a.z / l * 3 - 1); await turnTo(e.m, b); await tween(620, k => { e.m.position.lerpVectors(a, b, k); e.m.position.y = a.y + Math.abs(Math.sin(k * 12)) * .3; if (k > .6) e.m.scale.multiplyScalar(.94); }, k => k); e.gone = true; e.m.visible = false; })); },
    async away(u) { const e = minis.get(u.id); pop(u, 'Got away'); SFX.play('lose'); e.tag.hidden = true; const z = e.m.position.z; await tween(420, k => { e.m.position.z = z - 2 * k; e.m.scale.multiplyScalar(1 - .06 * k); }); e.gone = true; e.m.visible = false; UI.refresh(); await wait(300); },
    traps, async trap(t, K, L) { frame([t.t]); traps(L); SFX.play(K.bell ? 'win' : K.dt === 'fire' ? 'fire' : K.dt === 'thunder' ? 'boom' : 'hit'); const c = board.pos(t.t); if (K.area) await vfx.area(K.dt, [c, ...board.tiles.filter(o => { const p = board.pos(o.id); return o.id !== t.t && Math.hypot(p.x - c.x, p.z - c.z) < 1.9; }).map(o => board.pos(o.id))], c, true); else { spark(c, K.dt === 'poison' ? '#a6e052' : '#cbb8a8', 26, { v: 1.8, up: 2.2, r: .5 }); await wait(260); } },
    async open(t) { chest(t, 1, props['chest' + t] ? 'chest' + t : 'chest'); SFX.play('win'); const p = board.pos(t); p.y += .6; spark(p, '#ffd24a', 40, { v: 1.2, up: 2.6, g: 2.4, s: .4 }); UI.chest(); await wait(500); },
    async leave(u) { const e = minis.get(u.id); if (!e) return; SFX.play('heal'); pop(u, 'Away!', 'heal'); spark(head(u, .3), TINT.heal, 26, { v: 1, up: 2, g: .5 }); e.gone = true; e.tag.hidden = true; const s = e.m.scale.x; await tween(420, k => { e.m.position.z -= .05; e.m.scale.setScalar(s * (1 - k * .98)); }); e.m.visible = false; UI.refresh(); await wait(160); },
    async spawn(u) { add(u); const e = minis.get(u.id), y = e.m.position.y; e.m.position.y = y - 2; frame([u.tile]); SFX.play('boom'); spark(board.pos(u.tile), '#cfe8ea', 34, { v: 1.6, up: 2.6, r: .7, s: .4 }); await tween(480, k => { e.m.position.y = y - 2 * (1 - k); }); UI.refresh(); await wait(200); },
    async hex(u, t) { await flush(); await turnTo(minis.get(u.id).m, minis.get(t.id).m.position); gather(u, 'curse', 1.8); await wait(300); mood = null; pend = async () => { const p = letGo(u); SFX.play('magic'); await vfx.shoot('curse', p, chestOf(t), { arc: 1.4, ms: 420 }); mood = { kind: 'curse', good: false, till: clock.t + 6 }; }; },
    async turn(u) { active = u.hp > 0 ? u.id : null; for (const e of minis.values()) if (!e.gone) mark(e.u); focus(u.tile, 1.12); UI.turn(u); await wait(u.side === 'foe' ? 420 : 200); },
    toss: roll, clearDice, // several players against each other (rogue/online.js)
    async roll(r) { if (r.vs === 'AC') fx.last = r.u; else if (r.u && r.u.id === active && !pend && !going && minis.has(r.u.id)) { const e = minis.get(r.u.id), k = /: Stealth$/.test(r.label || '') ? 'hide' : /: Strength$/.test(r.label || '') ? 'rally' : null; if (k && !e.aim && pose(e, k, 0)) relax(e, 2600); } await UI.roll(r, roll, wait); clearDice(); if (r.vs === 'AC') nat = r.crit ? { a: r.u.id, tone: r.u.side === 'foe' ? 'blood' : 'gold' } : null; },
    async guard(L, a, w) { if (guard.mode !== 'off') await blaze(a); return guard.run(L, a, w); }, log(t) { UI.log(t); }, ask: (...a) => UI.ask(...a)
  };

  for (const k of ['step', 'dmg', 'heal', 'revive', 'pop', 'down', 'rise', 'die', 'flee', 'leave', 'spawn', 'turn', 'cast', 'free', 'gone', 'open']) { const f = fx[k]; fx[k] = async (...a) => { if ((pend || going) && a[1] !== 'Shield') await flush(); return f(...a); }; }

  // ---- portraits, drawn from the real minis. All but the player's own character come ready-made in portraits.js ----
  function portraits(only, wear = {}, look = null) {
    const r = new T.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true }), s = new T.Scene(), l = new T.DirectionalLight('#ffe9cc', 4.2), e = CLAY.easel(true), out = {}; l.position.set(-4, 5, 5); s.add(l, new T.HemisphereLight('#c9d2d6', '#6a5a4a', 1.6)); r.setPixelRatio(1); r.autoClear = false;
    for (const k of only || MINIS.KINDS) { const m = MINIS.mini(k, RIM.foe, '#6b5a50', wear, look, PEOPLE.LOOK[k] ? 1.2 : 1.5); m.scale.setScalar(1); for (const x of m.children) x.visible = false; m.rotation.y = -.35; s.add(m); const [y, h, x] = MINIS.FRAME[k], shot = (cx, cy, hh, w, t) => { r.setSize(w, t); e.size(w * 2, t * 2); const c = new T.OrthographicCamera(cx - hh * w / t, cx + hh * w / t, hh, -hh, .1, 30); c.position.set(0, cy + .9, 9); c.lookAt(0, cy, 0); e.draw(r, s, c); return r.domElement.toDataURL('image/webp', .86); }; out[k] = shot(x, y, h * 1.05, 132, 150); if (PEOPLE.LOOK[k]) { const top = m.geometry.boundingBox.max.y; out[k + '_full'] = shot(0, Math.max(.98, top / 2 - .04), Math.max(1.16, top / 2 + .1), 198, 225); } s.remove(m); m.material.dispose(); }
    e.end(); r.dispose(); r.forceContextLoss(); return out;
  }
  const HERO = window.HERO.BASE;

  // ---- loop ----
  let slow = 16, drawn = null, last = performance.now(), odd = 0, held = false;
  function tick(dt) {
    if (hush > 0) { hush -= dt; dt *= .1; } // the blow lands, and time holds its breath
    clock.t += dt; for (const w of [...tw]) { w.t += dt * 1000; const k = Math.min(1, w.t / w.ms); w.fn(w.ease(k)); if (k >= 1) { tw.delete(w); w.done(); } }
    for (const e of [...minis.values()]) if (e.walk) pace(e, dt); if (!calm) for (const e of minis.values()) alive(e);
    if (view.track != null && minis.has(view.track)) { const e = minis.get(view.track); if (e.walk || performance.now() - lastTouch > 2500) { goal.x = e.m.position.x; goal.z = e.m.position.z; inset(); } } softB += (padB - softB) * (calm ? 1 : 1 - Math.exp(-dt * 9)); if (ticked) ticked(dt);
    if (view.spin && !calm) goal.az += dt * .13; const s = 1 - Math.exp(-dt * 7); view.az += (goal.az - view.az) * (calm ? 1 : s); for (const k of ['x', 'z', 'zoom']) view[k] += (goal[k] - view[k]) * (calm ? 1 : s);
    if (air && !calm) { const p = air.geometry.attributes.position, v = board.theme.air[2]; for (let i = 0; i < p.count; i++) { let y = p.getY(i) + v * dt * (.6 + (i % 7) * .12); if (y > 8) y = 0; if (y < 0) y = 8; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(clock.t * .7 + i) * dt * .25); } p.needsUpdate = true; }
    for (let i = 0; i < N; i++) if (sp.life[i] > 0) { const v = sp.v[i]; sp.life[i] -= dt * 1.7; v[1] -= v[3] * dt; for (let k = 0; k < 3; k++) sp.pos[i * 3 + k] += v[k] * dt; sp.size[i] = Math.max(0, v[4] * Math.min(1, sp.life[i] * 1.6)); } else sp.size[i] = 0; for (const k of ['position', 'color', 'size']) sg.attributes[k].needsUpdate = true;
    vfx.tick(dt * speed); { const k = vfx.dim; sun.intensity = lit.sun * (1 - .42 * k); amb.intensity = lit.amb * (1 - .3 * k); } // the light goes low while power gathers
    if (active != null && minis.has(active)) { const e = minis.get(active); ringM.visible = !e.gone && !e.dark; ringM.position.copy(e.m.position); ringM.position.y = board.pos(e.u.tile).y + .06; ringM.scale.setScalar(1 + Math.sin(clock.t * 4) * .04); } else ringM.visible = false; roofs();
  }
  function draw() {
    frameCam(); if (pixel) { R.setRenderTarget(rt); R.clear(); R.render(scene, cam); R.setRenderTarget(null); R.clear(); blit(rt, 0); } else paint.draw(R, scene, cam);
    for (const e of minis.values()) if (!e.gone) { const p = head(e.u, 0); p.y += e.u.hp > 0 ? e.h + .12 : .9; const q = proj(p); e.tag.style.transform = `translate(${q.x.toFixed(1)}px,${(q.y - 8).toFixed(1)}px)`; }
    if (drawn) drawn(); if (dice[0].visible) { const b = $('dspace').getBoundingClientRect(), w = Math.min(W, 300), h = b.height * 1.2; dCam.position.z = 5.1; const o = -(b.top + b.height / 2 - H / 2); dCam.aspect = W / H; dCam.setViewOffset(W, H, W / 2 - (b.left + b.width / 2), o, W, H); dCam.fov = 2 * Math.atan(Math.tan(15 * Math.PI / 180) * H / h) * 180 / Math.PI; dCam.updateProjectionMatrix(); if (!pixel) die.draw(R, dScene, dCam, 1); else { R.setRenderTarget(dt); R.setClearColor(0, 0); R.clear(); R.render(dScene, dCam); R.setRenderTarget(null); blit(dt, 1); } }
  }
  function loop(now) { requestAnimationFrame(loop); if (held) return; const dt = Math.min(.05, (now - last) / 1000); odd++; const still = !tw.size && !vfx.busy && !pts.size && !view.spin && Math.abs(goal.az - view.az) + Math.abs(goal.x - view.x) + Math.abs(goal.zoom - view.zoom) < .002; if (still && odd % 2) return; const gap = now - last; last = now; step(dt);
    // On a slow machine the smooth picture gives up some sharpness.
    if (!still && gap < 400) { slow += (gap - slow) * .05; if (slow > 34 && !pixel && R.getPixelRatio() > .75) { R.setPixelRatio(Math.max(.75, R.getPixelRatio() - .5)); slow = 16; size(); } } }
  // Cloth follows whoever wears it, and the wind. For the eye only: nothing in the rules knows of it.
  const blow = [0, 0, 0]; function sway(dt) { if (CLOTH.calm) return; const w = CARDS.shared.uWind.value; for (const e of minis.values()) if (!e.gone && e.m.visible) { const p = e.m.position; blow[0] = w.x; blow[1] = w.y; blow[2] = e.u.hp > 0 ? w.z * CARDS.gust(p.x, p.z) : 0; CLOTH.step(e.m, dt, blow); } }
  function step(dt) { tick(dt); sway(dt); draw(); for (let i = pops.length; i--;) { const e = pops[i]; e.t -= dt; if (e.t <= 0) { e.d.remove(); pops.splice(i, 1); } else { const p = proj(e.p); e.d.style.transform = `translate(${p.x | 0}px,${p.y | 0}px)`; } } }

  window.STAGE = {
    settle, relay(G) { if (board.frame && (G.S.gone || G.S.ajar || G.S.wear)) board.frame.restore(G.S); if (G.S.land || G.S.wear) board.ground.restore(G); },
    tickOnly: tick, guard,
    body: fallen.lie, get loose() { return fallen.loose; }, get gore() { return fallen.gore; }, set gore(v) { fallen.gore = v; },
    remove, stroll, turn(u, t) { const e = minis.get(u.id); if (e && !e.walk) turnTo(e.m, typeof t === 'number' ? board.pos(t) : t); }, talking(id) { for (const e of minis.values()) e.talk = e.u.id === id; }, emote: (u, t) => { if (minis.has(u.id)) pop(u, t, 'crit'); }, puff(t, c = '#ffe08a') { spark(board.pos(t), c, 12, { r: .7, v: .5, up: 1.1, g: 1, s: .26 }); }, onTick(f) { ticked = f; }, track(id) { view.track = id; lastTouch = 0; }, snap() { view.x = goal.x; view.z = goal.z; view.zoom = goal.zoom; softB = padB; },
    setBoard, clear, inset, houseAt, open: i => board.open(i), face(az = ISO, p) { view.spin = false; goal.az = view.az = az; if (p) view.pitch = p; }, add, unput: remove, place, chest, traps, thing(k, f, t) { const g = new T.Group(); g.add(...f(MINIS.h, MINIS.COLORS)); return prop('it' + k, g, t); }, edge, frame, whole, look, head, padsGet: () => [padT, padB], onDraw(f) { drawn = f; }, mark, fx, vfx, grid, hit, focus, portraits, redress, step, proj, wait, tween, view, goal, minis,
    get board() { return board; }, scene, get casting() { return !!(pend || going || nat && nat.lit); }, get pixel() { return pixel; }, set pixel(v) { if (pixel === !!v) return; pixel = !!v; size(); }, set speed(v) { speed = v; }, set held(v) { held = v; }, onTap(f) { tapFn = f; }, active(id) { active = id; },
    turnBy(d) { lastTouch = 0; view.spin = false; const q = Math.PI / 2; goal.az = Math.round((goal.az - ISO) / q + d) * q + ISO; }, pads(t, b) { padT = t; padB = b; }, home(fit) { view.track = null; view.fit = fit === true ? 43 * board.X / 14.75 : fit; view.whole = false; Object.assign(goal, { x: 0, z: 0, zoom: 1 }); if (fit) { view.spin = true; } else { view.spin = false; goal.az = ISO; view.az = ((view.az - ISO + Math.PI) % 6.2832 + 6.2832) % 6.2832 - Math.PI + ISO; } },
    start() { size(); makeDie(); requestAnimationFrame(loop); }
  };
})();
