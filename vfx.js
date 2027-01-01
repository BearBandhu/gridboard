// Spell effects: power gathers at the caster's hand, lets go, flies and strikes. Everything is cut from flat planes, like the figures.
// Shards are one instanced mesh; they shrink away instead of fading. Rings, beams and glows are a few plain meshes that fade.
window.VFX = function (T, { scene, tween, wait, calm, eye }) {
  const { PI, sin, cos, min, max, random, hypot } = Math, V3 = T.Vector3, UP = new V3(0, 1, 0), rnd = (a = 1, b = -a) => b + (a - b) * random(), TAU = PI * 2;
  // For each kind of magic: its heart, its body, its edge and its glow.
  const KIND = {
    fire: ['#fff0b4', '#ff9a24', '#e2431a', '#ff7a1e'], cold: ['#f4fdff', '#8fdcff', '#3f97dd', '#7fd6ff'], lightning: ['#ffffff', '#b4dcff', '#5f7dff', '#8fb8ff'], acid: ['#f2ffae', '#b4e633', '#5c9a1c', '#a8e032'], poison: ['#dcf7a0', '#7fbf36', '#47752a', '#86c53a'],
    radiant: ['#fffbe2', '#ffd45e', '#e2992a', '#ffd870'], force: ['#f3ecff', '#a992ff', '#6049dc', '#9a86ff'], thunder: ['#f4f0ff', '#b7a6f2', '#6a5aa8', '#a797ff'], necrotic: ['#eeffb8', '#93e03c', '#2c1c40', '#8fe03a'], heal: ['#f0fff6', '#62e8b6', '#24a884', '#5ff0c0'], psychic: ['#ffe6fb', '#f07ad8', '#7a2f9a', '#ee72d6'], curse: ['#f4d2ff', '#b063e0', '#562a80', '#b46af0'], nature: ['#f0ffc8', '#9ed052', '#4f7f30', '#a4d65a'], mist: ['#ffffff', '#d3c6f7', '#9684d4', '#c9b4ff'],
    steel: ['#fffdf4', '#f1e4c2', '#a8946a', '#ffe9b4'], gold: ['#fffce6', '#ffd24a', '#e88a1c', '#ffc23e'], blood: ['#fff0e4', '#ff6242', '#96202a', '#ff4a34']
  }, HUE = {}; for (const k in KIND) HUE[k] = KIND[k].map(c => new T.Color(c)); HUE.smoke = ['#8b7f76', '#5d534d', '#3f3835', '#000'].map(c => new T.Color(c)); HUE.earth = ['#c9b796', '#8f7a5c', '#6a5842', '#000'].map(c => new T.Color(c));
  const hue = k => HUE[k] || HUE.force, any = L => L[random() * L.length | 0];

  // ---- shards ----
  // Each face of a shard has its own brightness, so it reads as cut planes without any light on it.
  const faceted = g => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, C = new Float32Array(n * 3), p = g.attributes.position; for (let i = 0; i < n; i += 3) { const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, s = .8 + .2 * max(-1, min(1, y * 1.6)) + (i / 3 * 7 % 5) * .055; C.fill(s, i * 3, i * 3 + 9); } g.setAttribute('color', new T.BufferAttribute(C, 3)); return g; };
  const N = 700, shards = new T.InstancedMesh(faceted(new T.OctahedronGeometry(1, 0)), new T.MeshBasicMaterial({ vertexColors: true }), N), live = []; shards.instanceColor = new T.InstancedBufferAttribute(new Float32Array(N * 3).fill(1), 3); shards.frustumCulled = false; shards.count = 0; shards.visible = false; shards.renderOrder = 3; scene.add(shards);
  // p: place, v: speed, g: fall, s: [thin, long, thin], life in seconds, c: from this colour to that one, dir: which way it points ('v' follows its speed), fn: moves it by hand, until: lives as long as this is false.
  function emit(o) { if (live.length >= N) live.shift(); const s = { t: 0, g: 0, drag: 0, life: .5, spin: 0, grow: .12, ...o, p: o.p.clone(), v: o.v ? o.v.clone() : new V3(), q: new T.Quaternion(), ax: new V3(rnd(), rnd(), rnd()).normalize() }; if (s.dir && s.dir !== 'v') s.q.setFromUnitVectors(UP, s.dir.clone().normalize()); else if (!s.dir) s.q.setFromAxisAngle(s.ax, random() * 6); live.push(s); return s; }
  const around = (r, y = 0) => { const a = random() * TAU; return new V3(sin(a) * r, y, cos(a) * r); }, ball = r => new V3(rnd(), rnd(), rnd()).normalize().multiplyScalar(r);

  // ---- rings, beams, glows ----
  const flat = (r0, r1, n = 12) => { const P = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, q = (r, t) => [sin(t) * r, 0, cos(t) * r]; P.push(...q(r0, a), ...q(r1, a), ...q(r1, b), ...q(r0, a), ...q(r1, b), ...q(r0, b)); } return P; }, geo = P => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); return g; };
  const bar = (a, b, w) => { const d = [b[0] - a[0], b[1] - a[1]], l = hypot(...d), n = [-d[1] / l * w, d[0] / l * w], q = (p, s) => [p[0] + n[0] * s, 0, p[1] + n[1] * s]; return [...q(a, 1), ...q(b, 1), ...q(b, -1), ...q(a, 1), ...q(b, -1), ...q(a, -1)]; }, at = (r, a) => [sin(a) * r, cos(a) * r];
  const GEO = {
    ring: geo(flat(.86, 1)), thin: geo(flat(.95, 1)),
    // The circle under a caster: two rims, a star of bars between them and marks outside.
    rune: geo([...flat(.93, 1), ...flat(.6, .64), ...[0, 1, 2, 3, 4, 5].flatMap(i => bar(at(.93, i * TAU / 6), at(.93, (i + 2) * TAU / 6), .018)), ...[0, 1, 2, 3, 4, 5].flatMap(i => bar(at(1.06, (i + .5) * TAU / 6), at(1.17, (i + .5) * TAU / 6), .045))]),
    ico: faceted(new T.IcosahedronGeometry(1, 0)), dome: faceted(new T.IcosahedronGeometry(1, 1)),
    blade: geo((() => { const P = [], n = 14, q = (r, a) => [sin(a) * r, 0, cos(a) * r], w = i => .3 * Math.max(0, 1 - ((i / n - .62) / .62) ** 2) * (i === n ? 0 : 1); for (let i = 0; i < n; i++) { const a = -1.25 + i / n * 2.1, b = -1.25 + (i + 1) / n * 2.1; P.push(...q(1 - w(i), a), ...q(1, a), ...q(1, b), ...q(1 - w(i), a), ...q(1, b), ...q(1 - w(i + 1), b)); } return P; })()),
    beam: (() => { const g = new T.CylinderGeometry(1, 1, 1, 7, 1, true).toNonIndexed(), p = g.attributes.position, C = []; for (let i = 0; i < p.count; i++) { const k = p.getY(i) > 0 ? .1 : 1; C.push(k, k, k); } g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.translate(0, .5, 0); return g; })(), glow: new T.PlaneGeometry(2, 2), tube: (() => { const g = new T.CylinderGeometry(1, 1, 1, 6, 1, true); g.translate(0, .5, 0); return g; })()
  };
  const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#ffffff66'); g.addColorStop(1, '#ffffff00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const things = new Set();
  function thing(kind, color, o = {}) { const glow = kind === 'glow', add = glow || kind === 'beam' || o.add, M = { color, transparent: true, depthWrite: false, depthTest: !glow, opacity: o.a ?? 1, blending: add ? T.AdditiveBlending : T.NormalBlending }, m = glow ? new T.Sprite(new T.SpriteMaterial({ ...M, map: soft })) : new T.Mesh(GEO[kind], new T.MeshBasicMaterial({ ...M, side: kind === 'ico' || kind === 'dome' ? T.FrontSide : T.DoubleSide, vertexColors: !!GEO[kind].attributes.color })); m.renderOrder = o.order ?? 4; if (o.p) m.position.copy(o.p); if (o.s) m.scale.setScalar(o.s); m.frustumCulled = false; scene.add(m); things.add(m); return m; }
  const drop = m => { if (things.delete(m)) { scene.remove(m); m.material.dispose(); } };
  // A thing that lives for a while: f(k, thing) every frame.
  const play = (m, ms, f) => tween(ms, k => f(k, m), k => k).then(() => drop(m)), out = k => 1 - (1 - k) ** 3;
  const flashAt = (p, kind, r = 1, ms = 260) => play(thing('glow', hue(kind)[3], { p }), ms, (k, m) => { m.scale.setScalar(r * (.5 + out(k) * .9) * 2); m.material.opacity = (1 - k) * .9; });
  const wave = (g, kind, r = 1.2, ms = 420, shape = 'ring', c = 1) => play(thing(shape, hue(kind)[c], { p: g.clone().setY(g.y + .1) }), ms, (k, m) => { const s = .15 + r * out(k); m.scale.set(s, 1, s); m.rotation.y = k * .6; m.material.opacity = (1 - k * k) * .85; });

  // ---- lightning: a broken line, drawn anew every few frames ----
  function crack(p, q, kind, w = .05, life = .06) { const n = max(3, min(16, p.distanceTo(q) / .55 | 0)), H = hue(kind), L = [p.clone()], j = min(.42, p.distanceTo(q) * .11); for (let i = 1; i < n; i++) L.push(p.clone().lerp(q, i / n).add(ball(j * random()))); L.push(q.clone()); for (let i = 0; i < n; i++) { const d = L[i + 1].clone().sub(L[i]), l = d.length(); emit({ p: L[i].clone().lerp(L[i + 1], .5), dir: d, s: [w, l * .56, w], life, grow: 0, hold: 1, c: [H[0], H[1]] }); } return L; }
  async function bolt(p, q, kind, ms = 300, w = .06) { let last = -1; await tween(ms, k => { const i = k * ms / 42 | 0; if (i === last) return; last = i; const L = crack(p, q, kind, w * (1.1 - k * .5)); for (let n = 0; n < 2; n++) { const a = any(L); crack(a, a.clone().add(ball(.55)), kind, w * .5, .05); } }, k => k); }

  // ---- gathering ----
  let dim = 0, dimTo = 0, shake = 0; const charges = new Set();
  // hand, foot: functions that give the places now. power: 1 for a cantrip, up to about 3.
  function begin(kind, hand, foot, power = 1) {
    const H = hue(kind), c = { kind, t: 0, hand, foot, power, on: true, owed: 0, zap: 0 }, dark = kind === 'necrotic' || kind === 'curse' || kind === 'psychic', p = hand();
    c.core = thing('ico', H[dark ? 2 : 0], { p, s: .01, order: 5 }); c.shell = thing('ico', H[1], { p, s: .01, a: .5, order: 6 }); c.glow = thing('glow', H[3], { p, s: .01, a: .8 }); c.rune = thing('rune', H[1], { p: foot().setY(foot().y + .09), s: .01, a: .95, order: 1 }); c.disc = thing('glow', H[3], { p, a: 0 });
    // Shards that circle the heart for as long as it holds.
    const n = 3 + Math.round(power * 2); for (let i = 0; i < n; i++) emit({ p, s: [.03, .09, .03], c: [H[0], H[1]], until: () => !c.on, fn: s => { const a = i / n * TAU + c.t * (4 + c.t * 1.5), r = c.size * 2.1 + .08, h = c.hand(); s.p.set(h.x + sin(a) * r, h.y + sin(a * 2 + i) * r * .45, h.z + cos(a) * r); s.q.setFromUnitVectors(UP, new V3(cos(a), .25, -sin(a)).normalize()); } });
    c.size = 0; charges.add(c);
    c.surge = tone => { c.hot = 1; flashAt(c.hand(), tone, 1.3, 340); play(thing('rune', hue(tone)[1], { p: foot().setY(foot().y + .1), order: 1 }), 420, (k, m) => { const s = max(.01, c.rs * (1.9 - .8 * out(k))); m.scale.set(s, 1, s); m.rotation.y = -k * 2.4; m.material.opacity = .95 * (1 - k * k); }); for (let i = 0; i < 22; i++) { const d = ball(rnd(1.5, .9)), K = hue(tone); emit({ p: c.hand().add(d), life: rnd(.34, .2), grow: .1, s: [.026, .13, .026], c: [K[1], K[0]], dir: 'v', fn: (s, k) => { const q = c.hand().addScaledVector(d, (1 - k) ** 1.5); s.v.copy(q).sub(s.p); s.p.copy(q); } }); } };
    c.release = () => { const h = c.hand(); if (!c.on) return h; c.on = false; charges.delete(c); for (const k of ['core', 'shell']) play(c[k], 110, (q, m) => m.scale.setScalar(max(.001, c.size * (1 + q) * (1 - q)))); play(c.glow, 180, (q, m) => { m.scale.setScalar(c.size * (6 + q * 5)); m.material.opacity = .9 * (1 - q); }); play(c.rune, 300, (q, m) => { const s = c.rs * (1 + out(q) * .5); m.scale.set(s, 1, s); m.material.opacity = 1 - q; }); drop(c.disc); if (!charges.size) dimTo = 0; for (let i = 0; i < 10; i++) emit({ p: h, v: ball(rnd(2.6, 1.2)), s: [.03, .1, .03], dir: 'v', life: .24, c: [H[0], H[2]] }); return h; };
    return c;
  }
  function gather(c, dt) {
    c.t += dt; const H = hue(c.kind), g = 1 - Math.exp(-c.t * 2), h = c.hand(), f = c.foot(), big = .13 + .06 * c.power, beat = 1 + sin(c.t * 13) * .09 * g; if (c.hot) c.hot = max(0, c.hot - dt * .9); c.size = big * g * beat * (1 + .85 * out(c.hot || 0));
    c.core.position.copy(h); c.core.scale.setScalar(max(.001, c.size)); c.core.rotation.set(c.t * 2.1, c.t * 3.3, 0); c.shell.position.copy(h); c.shell.scale.setScalar(max(.001, c.size * 1.55 / beat)); c.shell.rotation.set(-c.t * 1.7, -c.t * 2.2, 1); c.glow.position.copy(h); c.glow.scale.setScalar(max(.001, c.size * 9)); c.glow.material.opacity = .55 + .3 * g;
    const o = out(min(1, c.t / .45)); c.rs = (.86 + .13 * c.power) * o; c.rune.position.set(f.x, f.y + .09, f.z); c.rune.scale.set(max(.001, c.rs), 1, max(.001, c.rs)); c.rune.rotation.y = c.t * 1.1; c.rune.material.opacity = .72 + .23 * sin(c.t * 9);
    // Motes drawn in from all round, faster and thicker as it fills.
    c.owed += dt * (14 + 26 * g * c.power) * (calm ? .4 : 1); while (c.owed > 1) { c.owed--; const r = rnd(1.35, .75), a0 = random() * TAU, y0 = rnd(.75, -.55), w = rnd(3.4, 2), z = rnd(.026, .014); emit({ p: h, life: rnd(.62, .4), grow: .2, s: [z, z * 3.4, z], c: [H[2], H[0]], dir: 'v', fn: (s, k) => { const q = (1 - k * k), a = a0 + k * w, b = c.hand(), x = b.x + sin(a) * r * q, y = b.y + y0 * q, l = b.z + cos(a) * r * q; s.v.set(x - s.p.x, y - s.p.y, l - s.p.z); s.p.set(x, y, l); } }); }
    if (random() < dt * 11 * c.power) { const p = f.clone().add(around(c.rs * rnd(1.05, .5), .1)); emit({ p, v: new V3(0, rnd(1.3, .6), 0), g: -.7, s: [.022, .06, .022], life: .8, dir: 'v', c: [H[1], H[1]] }); }
    if (c.kind === 'fire' && random() < dt * 34) emit({ p: h.clone().add(ball(c.size * .7)), v: new V3(rnd(.2), rnd(1.6, .8), rnd(.2)), s: [.045, .12, .045], dir: 'v', life: .34, c: [H[1], H[2]] });
    if ((c.kind === 'lightning' || c.kind === 'thunder') && (c.zap -= dt) < 0) { c.zap = rnd(.12, .05); crack(h, h.clone().add(ball(c.size * 3 + .15)), c.kind, .018, .06); }
    if ((c.kind === 'cold' || c.kind === 'poison' || c.kind === 'acid') && random() < dt * 14) emit({ p: h.clone().add(ball(c.size)), v: new V3(rnd(.15), -.5, rnd(.15)), g: c.kind === 'cold' ? .3 : 4, s: [.022, .045, .022], life: .5, c: [H[0], H[1]] });
    dimTo = max(dimTo, min(1, .5 + c.power * .2));
  }

  // ---- in flight ----
  // Every kind has its own head and tail. o: ms, arc (height), side (swerve), small.
  async function shoot(kind, p, q, o = {}) {
    const H = hue(kind), d = p.distanceTo(q), arc = (o.arc ?? .35) * min(1, d / 5), sideV = new V3(q.z - p.z, 0, p.x - q.x).normalize().multiplyScalar(o.side || 0), z = o.small ? .62 : o.star ? 1.45 : 1, place = k => p.clone().lerp(q, k).addScaledVector(sideV, sin(k * PI)).setY(p.y + (q.y - p.y) * k + sin(k * PI) * arc), at = p.clone(), dir = new V3(0, 0, 1); let on = true, k0 = 0;
    const part = (s, back, c, spin = 0) => emit({ p, s: s.map(v => v * z), c, until: () => !on, fn: e => { e.p.copy(at).addScaledVector(dir, -back * z); e.q.setFromUnitVectors(UP, dir); if (spin) e.q.multiply(new T.Quaternion().setFromAxisAngle(UP, e.t * spin)); } });
    if (kind === 'lightning') { if (o.star) await Promise.all([bolt(p, q, kind, 320, .1), bolt(p, q, o.star, 320, .045), bolt(p, q, kind, 320, .04)]); else await bolt(p, q, kind, 260, .055); return; }
    if (o.star) for (let i = 0; i < 3; i++) emit({ p, s: [.05, .2, .05], c: [hue(o.star)[0], hue(o.star)[1]], dir: 'v', until: () => !on, fn: e => { const a = e.t * 17 + i * TAU / 3, n = new V3(-dir.z, 0, dir.x).normalize(), b = at.clone().addScaledVector(n, cos(a) * .38).add(UP.clone().multiplyScalar(sin(a) * .38)); e.v.copy(b).sub(e.p); e.p.copy(b); trail(b, dir, o.star, 0); } });
    if (kind === 'cold') { part([.085, .42, .085], 0, [H[0], H[1]], 9); part([.13, .2, .13], .26, [H[1], H[1]], -7); }
    else if (kind === 'radiant') { part([.07, .5, .07], 0, [H[0], H[0]], 12); part([.24, .05, .24], .1, [H[1], H[1]], 12); }
    else if (kind === 'force' || kind === 'curse' || kind === 'psychic' || kind === 'mist') { part([.075, .26, .075], 0, [H[0], H[1]], 10); part([.13, .1, .13], .16, [H[1], H[2]], -10); }
    else if (kind === 'acid' || kind === 'poison') { part([.17, .2, .17], 0, [H[1], H[1]], 6); part([.1, .12, .1], .22, [H[0], H[0]], 6); }
    else if (kind === 'necrotic') { part([.17, .22, .17], 0, [H[2], H[2]], 7); part([.09, .4, .09], .2, [H[1], H[1]], -7); }
    else { part([.16, .26, .16], 0, [H[0], H[0]], 8); part([.22, .4, .22], .2, [H[1], H[1]], -8); part([.13, .55, .13], .46, [H[2], H[2]], 5); }
    const g = thing('glow', H[3], { p, s: .9 * z, a: .75 }), ms = o.total || (o.ms || 330) * (.5 + d / 10);
    await tween(ms, k => { const n = place(k), l = place(min(1, k + .03)); at.copy(n); dir.copy(l).sub(n); if (dir.lengthSq() < 1e-8) dir.copy(q).sub(p); dir.normalize(); g.position.copy(at);
      for (let i = max(1, (k - k0) * d / .16 | 0); i-- > 0;) { const b = place(k0 + (k - k0) * random()), v = ball(.35).addScaledVector(dir, -.5), t = rnd(.05, .025) * z; emit({ p: b.add(ball(.06 * z)), v, g: kind === 'fire' ? -1.4 : kind === 'acid' || kind === 'poison' ? 5 : .4, s: [t, t * 2.4, t], life: rnd(.5, .22), dir: 'v', c: [H[random() < .4 ? 0 : 1], H[2]] }); if (kind === 'fire' && random() < .18) emit({ p: b, v: new V3(0, .6, 0), s: [.07, .07, .07], life: .55, c: [HUE.smoke[0], HUE.smoke[1]] }); } k0 = k; }, k => k);
    on = false; drop(g);
  }

  // A ray: it is there at once from hand to target, burns for a moment and thins away. Ends when it has struck, while it still burns.
  async function laser(kind, p, q, o = {}) {
    const H = hue(kind), v = q.clone().sub(p), L = v.length(), dir = v.clone().normalize(), z = o.star ? 1.75 : 1, ms = o.star ? 640 : 480, a = new V3(-dir.z, 0, dir.x).normalize(), b = a.clone().cross(dir), T0 = [['tube', H[3], .19, .38, 1], ['tube', H[1], .088, .85, 1], ['tube', H[0], .042, 1, 0]].map(([k, c, w, al, add], i) => { const m = thing(k, c, { p, a: al, add, order: 5 + i }); m.quaternion.setFromUnitVectors(UP, dir); m.scale.set(.001, .001, .001); return [m, w, al]; });
    const g0 = thing('glow', H[3], { p, s: .01, order: 8 }), g1 = thing('glow', H[3], { p: q, s: .01, a: 0, order: 8 }); let zap = 0, t0 = 0; pulse = max(pulse, .9); jolt(.05 * z); hoop(p.clone().addScaledVector(dir, .12), dir, kind, .5 * z, 240, 'ring'); if (o.star) for (const [i, c] of [[.3, .8], [.6, .65]]) hoop(p.clone().addScaledVector(v, i), dir, o.star, c, 420);
    const on = p => p.clone().addScaledVector(dir, L * random());
    tween(ms, k => { const far = min(1, k / .1), w = z * (k < .1 ? 2 - k * 10 : k > .62 ? (1 - (k - .62) / .38) ** 1.3 : 1 + .16 * sin(k * 95)), dt = (k - t0) * ms / 1000; t0 = k;
      for (const [m, r, al] of T0) { m.scale.set(max(.001, r * w), L * far, max(.001, r * w)); m.material.opacity = al * min(1, w + .2); } g0.scale.setScalar(max(.001, .62 * w)); g0.material.opacity = min(1, .9 * w); g1.scale.setScalar(max(.001, far < 1 ? .01 : .95 * w)); g1.material.opacity = far < 1 ? 0 : min(1, .95 * w); if (k > .8) return;
      // Slivers that race along it, wound round it.
      for (let i = 0; i < (calm ? 1 : 3); i++) { const s0 = random() * .5, a0 = random() * TAU, r = rnd(.2, .11) * z, c = o.star && i === 0 ? hue(o.star) : H; emit({ p, life: rnd(.26, .16), grow: .15, s: [.018, .11, .018], c: [c[0], c[1]], dir: 'v', fn: (s, k) => { const n = a0 + k * 9, x = p.clone().addScaledVector(v, min(1, s0 + k * .6)).addScaledVector(a, cos(n) * r).addScaledVector(b, sin(n) * r); s.v.copy(x).sub(s.p); s.p.copy(x); } }); }
      if (far === 1) for (let i = 0; i < 2; i++) { const t = rnd(.045, .02) * z; emit({ p: q, v: ball(rnd(3.4, 1.4)).addScaledVector(dir, -1.8), g: kind === 'fire' ? -1 : 5, drag: 1.5, s: [t, t * 3, t], dir: 'v', life: rnd(.4, .2), c: [H[random() < .4 ? 0 : 1], H[2]] }); }
      if (kind === 'cold' && random() < .7) { const t = rnd(.04, .02); emit({ p: on(p).add(ball(.1)), v: new V3(rnd(.15), -.25, rnd(.15)), g: 1.2, s: [t, t * 2.2, t], life: rnd(.9, .5), c: [H[0], H[1]] }); } else if (kind === 'fire' && random() < .7) { const t = rnd(.06, .03); emit({ p: on(p), v: new V3(rnd(.3), rnd(1.3, .5), rnd(.3)), s: [t, t * 2.6, t], dir: 'v', life: rnd(.5, .3), c: [H[1], H[2]] }); }
      else if ((zap -= dt) < 0 && kind !== 'cold' && kind !== 'fire') { zap = .05; crack(p, q, kind, .02 * z, .06); }
    }, k => k).then(() => { for (const [m] of T0) drop(m); drop(g0); drop(g1); });
    await wait(150);
  }

  // ---- drawing a bow, winding up a throw ----
  // tip: gives where the arrowhead is now. Air is drawn in to it and it begins to glint; surge() makes it blaze.
  const follow = new Set();
  function tense(tip, tone = 'steel') {
    let H = hue(tone), t = 0, owed = 0, hot = 0; const o = thing('glow', H[3], { p: tip(), s: .01, a: 0, order: 6 }), f = dt => { t += dt; const g = min(1, t / .8), p = tip(); o.position.copy(p); o.scale.setScalar(max(.001, (.1 + .2 * g) * (1 + .15 * sin(t * 15)) * (1 + hot * 2.6))); o.material.opacity = min(1, .25 + .5 * g + hot);
      owed += dt * (7 + 20 * g) * (calm ? .4 : 1) * (1 + hot * 2); while (owed > 1) { owed--; const d = ball(rnd(.8, .45)), z = rnd(.017, .009); emit({ p: p.clone().add(d), life: rnd(.42, .26), grow: .2, s: [z, z * 7, z], c: [H[1], H[0]], dir: 'v', fn: (s, k) => { const q = tip().addScaledVector(d, (1 - k) ** 1.6); s.v.copy(q).sub(s.p); s.p.copy(q); } }); } hot = max(0, hot - dt * 1.6); };
    follow.add(f); return { surge(k) { H = hue(k); o.material.color.copy(H[3]); hot = 1; flashAt(tip(), k, .8, 300); }, release() { if (follow.delete(f)) drop(o); } };
  }
  // What a thing in the air leaves behind it. big: a natural 20.
  function trail(p, dir, tone, big, dt = 1) { const H = hue(tone), z = big ? .034 : .014, l = big ? .3 : .2; emit({ p: p.clone().addScaledVector(dir, -.3), dir, s: [z, l, z], life: big ? .34 : .2, grow: 0, c: [H[0], H[big ? 1 : 2]] }); if (big) for (let i = 0; i < 2; i++) emit({ p: p.clone().add(ball(.07)), v: ball(.7).addScaledVector(dir, -1), s: [.022, .07, .022], dir: 'v', life: rnd(.45, .25), c: [H[0], H[2]] }); }
  // A ring that stands across the way something flies.
  const hoop = (p, dir, tone, r, ms = 260, shape = 'thin') => play(thing(shape, hue(tone)[1], { p, order: 5 }), ms, (k, m) => { m.quaternion.setFromUnitVectors(UP, dir); m.scale.setScalar(.06 + r * out(k)); m.material.opacity = .95 * (1 - k * k); });

  // ---- a natural 20 ----
  let pulse = 0;
  // Long rays that burst out of one point.
  const star = (p, tone, n, r) => { const H = hue(tone), a0 = random() * 6; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, d = new V3(sin(a), cos(a) * .9, cos(a * 2 + 1) * .5).normalize(), l = r * rnd(1, .55); emit({ p, dir: d, s: [.035, l * .5, .035], life: rnd(.4, .28), grow: .18, c: [H[0], H[i % 2 ? 1 : 2]], fn: (s, k) => { s.p.copy(p).addScaledVector(d, .12 + l * (.35 + .75 * out(k))); } }); } };
  // The path of a blade: a crescent that sweeps past. roll: how it leans.
  const cut = (p, dir, tone, r, roll, ms = 300) => { const seen = a => Math.abs(UP.clone().applyAxisAngle(dir, a).dot(eye())); if (seen(-roll) > seen(roll)) roll = -roll; /* leaning so that the camera sees its face, not its edge */ const m = thing('blade', hue(tone)[0], { p, order: 6 }), e = thing('blade', hue(tone)[1], { p, order: 5 }), side = new V3(dir.z, 0, -dir.x), q0 = new T.Quaternion().setFromAxisAngle(dir, roll).multiply(new T.Quaternion().setFromUnitVectors(new V3(0, 0, 1), dir)), sp = new T.Quaternion(); for (const [x, z] of [[m, 1], [e, 1.22]]) play(x, ms, (k, o) => { const b = out(min(1, k * 1.5)); o.quaternion.copy(q0).multiply(sp.setFromAxisAngle(UP, 1.5 - 2.7 * b)); o.scale.setScalar(r * z * (.75 + .3 * b)); o.material.opacity = (k < .45 ? 1 : (1 - k) / .55) * (z === 1 ? 1 : .8); }); for (let i = 0; i < 12; i++) { const a = rnd(1.1), v = dir.clone().multiplyScalar(cos(a)).addScaledVector(side, -sin(a)).applyAxisAngle(dir, roll); emit({ p: p.clone().addScaledVector(v, r * .7), v: v.multiplyScalar(rnd(4, 2)), drag: 3, s: [.024, .1, .024], dir: 'v', life: rnd(.5, .25), c: [hue(tone)[0], hue(tone)[2]] }); } };
  // Broken ground: dark clefts that run out from under somebody, lit from below.
  const cleft = (g, tone, r) => { const H = hue(tone), n = 7, a0 = random() * 6; for (let i = 0; i < n; i++) { let a = a0 + i / n * TAU + rnd(.2), p = g.clone().setY(g.y + .07), l = r * rnd(.42, .28); for (let j = 0; j < 3; j++) { const d = new V3(sin(a), 0, cos(a)), q = p.clone().addScaledVector(d, l), w = .062 * (1 - j * .28); for (const [c, z, y] of [[HUE.smoke[2], 1.5, 0], [H[1], .6, .015]]) emit({ p: p.clone().lerp(q, .5).setY(p.y + y), dir: d, s: [w * z, l * .58, .012], life: 1.15, grow: .03 + j * .05, hold: .55, c: [c, c] }); p = q; a += rnd(.7); l *= .8; } } };
  // style: slash, crush, thrust, arrow, bolt or spell. p: the middle of the body, g: the ground, dir: where the blow was going, tone: gold for a hero, blood for a foe.
  function critical(style, p, g, dir, tone, kind) {
    pulse = 1; jolt(.3); flashAt(p, tone, 1.7, 380); star(p, tone, 11, 1.25); wave(g, tone, 1.7, 520); wave(g, tone, 1.15, 420, 'thin', 0); const H = hue(tone), away = (n, v, w = .35) => { for (let i = 0; i < n; i++) emit({ p: p.clone().add(ball(.08)), v: dir.clone().add(ball(w)).normalize().multiplyScalar(rnd(v, v * .4)), g: 3, drag: 1.5, s: [.028, .12, .028], dir: 'v', life: rnd(.65, .3), c: [H[any([0, 1])], H[2]] }); };
    if (style === 'slash') { cut(p, dir, tone, 1.05, .6); wait(110).then(() => cut(p, dir, tone, 1.2, PI - .65, 340)); away(12, 5, .8); }
    else if (style === 'crush') { cleft(g, tone, 1.9); chunks(g, 26, .8); smoke(g, 12, .9); wave(g, tone, 2.3, 620); }
    else if (style === 'spell') { const K = hue(kind); wave(g, kind, 2.1, 640, 'rune'); hit(kind, p, g, 1); play(thing('beam', K[3], { p: g }), 620, (k, m) => { const w = .55 * (k < .2 ? k / .2 : 1 - (k - .2) / .8); m.scale.set(max(.001, w), 6, max(.001, w)); m.rotation.y = k * 3; m.material.opacity = .85 * (1 - k); }); for (let i = 0; i < 34; i++) { const a0 = i / 34 * TAU * 3, y0 = i / 34 * 1.5; emit({ p: g, life: rnd(.95, .6), s: [.04, .13, .04], dir: 'v', c: [K[0], K[i % 3 ? 1 : 2]], fn: (s, k) => { const a = a0 + k * 5, r = .3 + 1.5 * out(k); s.v.set(g.x + sin(a) * r - s.p.x, g.y + y0 + k * .9 - s.p.y, g.z + cos(a) * r - s.p.z); s.p.set(g.x + sin(a) * r, g.y + y0 + k * .9, g.z + cos(a) * r); } }); } }
    else { const far = style === 'thrust' ? 1.3 : 2.4; for (let i = 0; i < 9; i++) trail(p.clone().addScaledVector(dir, i / 8 * far), dir, tone, i < 7); hoop(p.clone().addScaledVector(dir, -.35), dir, tone, .5, 260); hoop(p.clone().addScaledVector(dir, .15), dir, tone, style === 'bolt' ? 1.35 : .85, 340, 'ring'); wait(60).then(() => hoop(p.clone().addScaledVector(dir, .7), dir, tone, .6, 300)); away(style === 'bolt' ? 26 : 18, 7); if (style === 'bolt') { chunks(g, 14, .5); smoke(p.clone().setY(g.y), 6, .5); flashAt(p, tone, 1.2, 300); } }
  }

  // An ordinary blow that lands. force: about 1, more for heavy weapons.
  function strike(style, p, g, dir, force = 1) {
    const from = p.clone().addScaledVector(dir, -.22), H = HUE.steel; jolt(.085 * force); flashAt(from, 'steel', .62 * force, 170); star(from, 'steel', 6, .62 * force);
    for (let i = 0; i < 9 * force; i++) emit({ p: from, v: dir.clone().multiplyScalar(1.1).add(ball(.9)).normalize().multiplyScalar(rnd(5, 2) * force), g: 7, drag: 1.5, s: [.018, .085, .018], dir: 'v', life: rnd(.4, .2), c: [H[any([0, 1])], H[2]] });
    if (style === 'slash') cut(p, dir, 'steel', .82 * Math.sqrt(force), random() < .5 ? .55 : PI - .55, 210); else if (style === 'crush') { chunks(g, 9 * force, .4); smoke(g, 4, .4); wave(g, 'earth', .95 * force, 340); } else hoop(from, dir, 'steel', (style === 'thrust' ? .42 : .6) * force, 220, 'ring');
    if (force > 1.2) { wave(g, 'earth', .9 * force, 360); chunks(g, 7, .5); }
  }

  // ---- landing ----
  const spray = (p, kind, n, o = {}) => { const H = hue(kind); for (let i = 0; i < n; i++) { const v = ball(rnd(o.v || 3, (o.v || 3) * .35)); if (v.y < 0) v.y *= -.6; v.y += o.up || 0; const t = rnd(o.s || .055, .02); emit({ p: p.clone().add(ball(o.r || .08)), v, g: o.g ?? 6, drag: 1.4, s: [t, t * 2.6, t], dir: 'v', life: rnd(.6, .28), c: [H[random() < .4 ? 0 : 1], H[2]] }); } };
  const flames = (g, n, r, h = 1) => { const H = HUE.fire; for (let i = 0; i < n; i++) { const p = g.clone().add(around(r * Math.sqrt(random()), .05)), t = rnd(.15, .07) * h; emit({ p, v: new V3(rnd(.2), rnd(1.9, .9) * h, rnd(.2)), s: [t, t * 3, t], dir: UP, life: rnd(.55, .3), grow: .3, c: [any([H[0], H[1], H[1]]), H[2]] }); } };
  const smoke = (g, n, r, kind = 'smoke') => { const H = hue(kind); for (let i = 0; i < n; i++) { const t = rnd(.17, .08); emit({ p: g.clone().add(around(r * random(), .2)), v: new V3(rnd(.35), rnd(1.1, .5), rnd(.35)), drag: .8, s: [t, t, t], spin: rnd(2), life: rnd(1, .6), grow: .35, c: [H[any([0, 1])], H[2]] }); } };
  // Things that stand up out of the ground for a moment: ice, thorns.
  const spikes = (g, kind, n, r, h) => { const H = hue(kind); for (let i = 0; i < n; i++) { const o = around(r * (.35 + .65 * random())), l = h * rnd(1, .5), d = new V3(o.x * .55, 1, o.z * .55); emit({ p: g.clone().add(o), dir: d, s: [l * .2, l, l * .2], life: rnd(.95, .7), grow: .1, hold: .7, c: [H[any([0, 1, 1])], H[1]] }); } };
  const chunks = (g, n, r) => { for (let i = 0; i < n; i++) { const t = rnd(.075, .03); emit({ p: g.clone().add(around(r * random(), .05)), v: new V3(rnd(.8), rnd(3.4, 1.6), rnd(.8)), g: 9, spin: rnd(9), s: [t, t * 1.3, t], life: rnd(.7, .45), c: [any(HUE.earth.slice(0, 3)), HUE.earth[1]] }); } };
  const jolt = v => { if (!calm) shake = max(shake, v); };
  // A blow of this kind on someone. p: the middle of the body, g: the ground below, big: for a critical hit.
  function hit(kind, p, g, big = 0) {
    const n = big ? 1.7 : 1, H = hue(kind); flashAt(p, kind, .95 * n); if (big) jolt(.12);
    if (kind === 'fire') { spray(p, kind, 14 * n, { up: 1 }); flames(g, 9 * n, .42); smoke(p, 4, .3); }
    else if (kind === 'cold') { spray(p, kind, 16 * n); spikes(g, kind, 6 * n, .55, .42); wave(g, kind, .9); }
    else if (kind === 'lightning') { for (let i = 0; i < 4 * n; i++) { const e = g.clone().add(around(rnd(1.1, .5), .05)); bolt(p, e, kind, 200, .026); } spray(p, kind, 14 * n, { v: 4 }); }
    else if (kind === 'acid' || kind === 'poison') { spray(p, kind, 18 * n, { up: 1.4, s: .07, g: 8 }); smoke(g, 6, .4, kind); wave(g, kind, .75, 600, 'ring', 2); }
    else if (kind === 'radiant') { wave(g, kind, 1.1); for (let i = 0; i < 12 * n; i++) emit({ p: g.clone().add(around(rnd(.55, .15), .1)), v: new V3(0, rnd(2.6, 1), 0), drag: 1, s: [.028, .1, .028], dir: UP, life: rnd(.8, .4), c: [H[0], H[1]] }); spray(p, kind, 8 * n); }
    else if (kind === 'necrotic' || kind === 'curse' || kind === 'psychic') { for (let i = 0; i < 18 * n; i++) { const o = ball(rnd(1, .55)), a = rnd(3, 1.5); emit({ p: p.clone().add(o), life: rnd(.55, .3), s: [.045, .14, .045], dir: 'v', c: [H[1], H[2]], fn: (s, k) => { const q = o.clone().applyAxisAngle(UP, a * k).multiplyScalar(1 - k * .92).add(p); s.v.copy(q).sub(s.p); s.p.copy(q); } }); } smoke(p, 3, .2, kind); }
    else if (kind === 'thunder') { wave(g, kind, 1.3, 360); wave(g, kind, .8, 520, 'thin', 0); chunks(g, 7 * n, .5); spray(p, kind, 8 * n); }
    else { spray(p, kind, 16 * n, { v: 3.4, g: 2 }); wave(g, kind, .85, 320, 'thin'); }
  }
  // Light from above on one place.
  async function column(kind, g, r = .5, ms = 520) { const H = hue(kind), b = thing('beam', H[3], { p: g, a: 0 }), c = thing('beam', H[0], { p: g, a: 0 }); wave(g, kind, r * 2.4, ms, 'rune'); let hitIt = false; const all = tween(ms, k => { const w = k < .3 ? .15 + k / .3 * .85 : 1 - (k - .3) / .7, a = k < .22 ? k / .22 : 1 - (k - .22) / .78; b.scale.set(r * w, 7, r * w); c.scale.set(r * .45 * w, 7, r * .45 * w); b.material.opacity = a * .75; c.material.opacity = a; b.rotation.y = k * 2; c.rotation.y = -k * 3; if (random() < .8) emit({ p: g.clone().add(around(r * random(), 4.2)), v: new V3(0, -11, 0), s: [.03, .3, .03], dir: UP, life: .36, c: [H[0], H[1]] }); if (!hitIt && k > .28) { hitIt = true; flashAt(g.clone().setY(g.y + .4), kind, 1.1); } }, k => k).then(() => { drop(b); drop(c); }); await wait(ms * .34); return all; }
  // One space of an area.
  function erupt(kind, g) {
    if (kind === 'fire') { flames(g, 6, .85, 1.25); if (random() < .5) smoke(g, 1, .5); } else if (kind === 'cold') spikes(g, kind, 3, .6, .45); else if (kind === 'nature') spikes(g, kind, 5, .7, .32); else if (kind === 'thunder') { chunks(g, 4, .6); if (random() < .4) wave(g, kind, .8, 340, 'thin'); }
    else if (kind === 'lightning') spray(g.clone().setY(g.y + .3), kind, 5, { v: 3 }); else if (kind === 'acid' || kind === 'poison') { smoke(g, 2, .5, kind); spray(g, kind, 3, { up: 1.5 }); }
    else { const H = hue(kind); for (let i = 0; i < 5; i++) emit({ p: g.clone().add(around(.7 * random(), .08)), v: new V3(rnd(.2), rnd(1.4, .5), rnd(.2)), s: [.03, .075, .03], spin: 3, life: rnd(.9, .5), c: [H[0], H[1]] }); }
  }
  // A ball of it that swells from the middle.
  function dome(kind, g, r, ms = 460) { const H = hue(kind), p = g.clone().setY(g.y + .15); flashAt(p.clone().setY(p.y + .5), kind, r * 1.3, 420); wave(g, kind, r * 1.12, ms * 1.1); for (const [c, s, a] of kind === 'fire' ? [[2, .8, .5], [1, .62, .7], [0, .38, .95]] : [[1, 1, .4], [0, .7, .45]]) play(thing('dome', H[c], { p, s: .01, a }), ms, (k, m) => { const q = r * s * out(min(1, k * 1.25)); m.scale.set(q, q * .8, q); m.rotation.y = k * (c + 1) * .5; m.material.opacity = a * (k < .25 ? 1 : (1 - (k - .25) / .75) ** 1.4); }); spray(p, kind, 26, { v: 3 + r, up: 1.5, s: .09 }); if (kind === 'fire' || kind === 'thunder') { smoke(p, 9, r * .6); chunks(g, 12, r * .5); jolt(.22); } }
  // Tiles by their distance from where it starts, so that it rolls outward. swell: a round burst, else a cone or a line.
  async function area(kind, spots, from, swell) { const L = spots.map(p => [p, p.distanceTo(from)]).sort((a, b) => a[1] - b[1]), far = L.length ? L[L.length - 1][1] : 1; if (swell) dome(kind, from, far + .7); let l = 0; for (const [p, d] of L) { if (d > l + .9) { l = d; await wait(48); } erupt(kind, p); if (!swell && kind !== 'nature') { const v = p.clone().sub(from).setY(0).normalize().multiplyScalar(rnd(6, 3)).setY(rnd(1.2, .2)), H = hue(kind), t = rnd(.12, .06); emit({ p: p.clone().add(new V3(rnd(.4), rnd(.9, .3), rnd(.4))), v, drag: 3, s: [t, t * 3.2, t], dir: 'v', life: .4, c: [H[any([0, 1])], H[2]] }); } } await wait(200); }
  async function line(kind, p, q, spots) { jolt(.18); flashAt(p, kind, 1.1); for (const s of spots) erupt(kind, s); await Promise.all([bolt(p, q, kind, 420, .1), bolt(p, q, kind, 420, .05), bolt(p, q, 'force', 380, .035)]); }
  // Good magic settling on someone: a circle at the feet and light that winds up round them.
  function settle(kind, g, h = 1.7) { const H = hue(kind); play(thing('rune', H[1], { p: g.clone().setY(g.y + .1), order: 1 }), 760, (k, m) => { const s = .95 * out(min(1, k * 2)); m.scale.set(s, 1, s); m.rotation.y = k * 1.6; m.material.opacity = k < .5 ? .9 : 1.8 * (1 - k); }); flashAt(g.clone().setY(g.y + h * .5), kind, .9, 520); for (let i = 0; i < 22; i++) { const a0 = i / 22 * TAU * 2, w = rnd(5, 3.4), r = rnd(.68, .46), y0 = i / 22 * .5; emit({ p: g, life: rnd(1, .6), grow: .15, s: [.03, .085, .03], c: [H[0], H[1]], dir: 'v', fn: (s, k) => { const a = a0 + k * w, y = g.y + y0 + k * h, q = r * (1 - k * .55); s.v.set(g.x + sin(a) * q - s.p.x, y - s.p.y, g.z + cos(a) * q - s.p.z); s.p.set(g.x + sin(a) * q, y, g.z + cos(a) * q); } }); } }
  // A shell of planes that shows for a moment round somebody.
  const ward = (kind, p, r = .95) => play(thing('dome', hue(kind)[1], { p, s: r, a: .5 }), 520, (k, m) => { m.scale.setScalar(r * (.8 + out(k) * .25)); m.rotation.y = k; m.material.opacity = .55 * (1 - k); });
  // A maul of light that comes down on somebody.
  async function hammer(kind, g, h = 1.7) { const H = hue(kind), c = g.clone().setY(g.y + h + .55), tip = new V3(); let a = -1.1, on = true; const part = (l, s, col, side) => emit({ p: c, s, c: col, until: () => !on, fn: e => { e.p.set(c.x + sin(a) * l, c.y + cos(a) * l, c.z); if (side) e.q.setFromUnitVectors(UP, new V3(cos(a), -sin(a), 0)); else e.q.setFromUnitVectors(UP, new V3(sin(a), cos(a), 0)); if (side) tip.copy(e.p); } }); part(.32, [.05, .55, .05], [H[1], H[1]]); part(.82, [.2, .36, .2], [H[0], H[0]], 1); const o = thing('glow', H[3], { p: c, s: 1.6, a: 0 }); await tween(260, k => { a = -.5 - k * .5; o.material.opacity = k * .8; o.position.copy(tip); }); await tween(130, k => { a = -1 + k * 3.1; o.position.copy(tip); }, k => k * k); on = false; drop(o); jolt(.1); }

  // ---- every frame ----
  const M4 = new T.Matrix4(), S = new V3(), Q = new T.Quaternion(), col = new T.Color(), nv = new V3();
  function tick(dt) {
    for (const c of charges) gather(c, dt); for (const f of [...follow]) f(dt); pulse = max(0, pulse - dt * 2.2); dim += (max(dimTo, pulse) - dim) * min(1, dt * 7); if (dim < .002 && !dimTo && !pulse) dim = 0; shake = max(0, shake - dt * .8);
    let n = 0; for (let i = 0; i < live.length; i++) { const s = live[i]; s.t += dt; const k = s.until ? 0 : s.t / s.life; if (s.until ? s.until() : k >= 1) continue; live[n++] = s;
      if (s.fn) s.fn(s, k, dt); else { s.v.y -= s.g * dt; if (s.drag) s.v.multiplyScalar(max(0, 1 - s.drag * dt)); s.p.addScaledVector(s.v, dt); } if (s.dir === 'v' && s.v.lengthSq() > 1e-9) s.q.setFromUnitVectors(UP, nv.copy(s.v).normalize()); else if (s.spin) s.q.multiply(Q.setFromAxisAngle(s.ax, s.spin * dt)); }
    live.length = n; n = 0; for (const s of live) { const k = s.until ? 0 : s.t / s.life, h = s.hold || 0, z = (s.grow ? min(1, (s.until ? s.t / .12 : k / s.grow)) : 1) * (s.until || k < h ? 1 : max(0, 1 - ((k - h) / (1 - h || 1)) ** 2)); S.set(s.s[0], s.s[1], s.s[2]).multiplyScalar(max(1e-4, z)); shards.setMatrixAt(n, M4.compose(s.p, s.q, S)); shards.setColorAt(n++, col.copy(s.c[0]).lerp(s.c[1], k)); }
    shards.count = n; shards.visible = n > 0; if (n) { shards.instanceMatrix.needsUpdate = true; shards.instanceColor.needsUpdate = true; }
  }
  // ---- the dead (corpse.js) ----
  // Blood, or whatever runs in them: a fan of drops the way the blow went.
  const gush = (p, dir, color, n, lit) => { const a = new T.Color(color), b = a.clone().multiplyScalar(lit ? .6 : .45); for (let i = 0; i < (calm ? n >> 1 : n); i++) { const t = rnd(.06, .022); emit({ p: p.clone().add(ball(.12)), v: dir.clone().multiplyScalar(rnd(3.2, .6)).add(ball(1)).setY(rnd(3.4, .8)), g: 9, drag: .6, s: [t, t * 2.4, t], dir: 'v', life: rnd(.75, .4), c: [a, b] }); } };
  const dust = (g, r) => { const H = HUE.earth; for (let i = 0; i < 9; i++) { const o = around(r * rnd(1, .6), .08), t = rnd(.1, .05); emit({ p: g.clone().add(o), v: o.clone().setY(.5).multiplyScalar(1.3), drag: 2, s: [t, t * .7, t], spin: rnd(2), life: rnd(.6, .35), grow: .3, c: [H[0], H[1]] }); } };
  // Wisps for a while over a place that place() gives; null ends it.
  const smoulder = (place, kind, secs) => { let t = 0, owed = 0; const f = dt => { t += dt; const p = place(); if (!p || t > secs) return follow.delete(f); owed += dt * 7 * (1 - t / secs); while (owed > 1) { owed--; smoke(p, 1, .55, kind); } }; follow.add(f); };
  function clear() { live.length = 0; charges.clear(); follow.clear(); pulse = 0; for (const m of [...things]) drop(m); dim = dimTo = shake = 0; }
  return { emit, rumble(n) { shake = max(shake, n); }, gush, dust, smoulder, begin, shoot, laser, strike, tense, trail, hoop, critical, follow, hit, column, area, line, settle, ward, hammer, wave, tick, clear, KIND, get dim() { return dim; }, get shake() { return shake; }, get busy() { return live.length > 0 || charges.size > 0 || follow.size > 0 || pulse > 0; } };
};
