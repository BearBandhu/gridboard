// Line of sight. The player sees what the party sees: every hero looks one way, in a cone, until something tall is in the way. Used by both games.
// G.sight turns it on; without it (tests, simulations) the rules treat every foe as seen. Foes carry: seen (in view now), met (seen before), spot (where last seen), shown (gave itself away, until its next turn).
// Heroes and foes carry `face`, an angle as in Object3D.rotation.y. S.been: the hexes looked at so far.
(function (root) {
  const FAR = 12, HALF = Math.PI / 3 + .01, NEAR = 1; // how many hexes far, half the width of the cone, and how close someone is noticed from any side
  const P = root.RULES.Game.prototype, bend = a => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), foe = u => u.side === 'foe';
  P.angle = function (a, b) { const A = this.tiles[a], B = this.tiles[b]; return Math.atan2(B.x - A.x, B.z - A.z); };
  // The hexes in plain view from one hex, whichever way one looks. Only the ground matters, so it is worked out once.
  P.open = function (t) { if (this.seenOf !== this.tiles) { this.seenOf = this.tiles; this.plain = {}; } return this.plain[t] ||= Uint8Array.from(this.tiles, T => +(this.dist(t, T.id) <= NEAR || this.dist(t, T.id) <= FAR && this.cover(t, T.id) < 9)); };
  // Who lends the party their eyes, and whether they only notice what is right beside them.
  P.eyes = function () { return this.S.units.filter(u => u.side === 'hero' && !u.dead && !u.safe).map(u => ({ u, dim: u.hp <= 0 || !!u.bound || !!u.cond.blind || !!u.cond.sleep })); };
  P.spots = function (u, t, face = u.face, dim) { const d = this.dist(u.tile, t); return d <= NEAR || !dim && !!this.open(u.tile)[t] && bend(this.angle(u.tile, t) - face) <= HALF; };
  // Can this figure see that hex? For foes as well as heroes, drawing nothing: the same cone, reach and cover. A figure with no `face` yet looks the way it stands on the board.
  P.sees = function (u, t) { const c = u.cond || {}; return !u.dead && u.hp > 0 && !u.bound && this.spots(u, t, u.face ?? (foe(u) ? 0 : Math.PI), !!(c.blind || c.sleep)); };
  // The way to look that shows the most ground, and above all foes, not yet covered by the others.
  P.scan = function (u, had) { let best = 0, bs = -1; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; let s = 0; for (const T of this.tiles) if (!had[T.id] && this.spots(u, T.id, a)) s += T.solid ? .3 : 1; for (const f of this.S.units) if (foe(f) && !f.dead && !had[f.tile] && this.spots(u, f.tile, a)) s += 30; if (s > bs + .5) { bs = s; best = a; } } return best; };
  // Works out what is in view. Returns the foes that nobody had seen before.
  P.watch = function () {
    const S = this.S, n = this.tiles.length, E = this.eyes(), had = new Uint8Array(n), fresh = []; if (!this.been || this.been.length !== n || this.beenOf !== S) { this.beenOf = S; this.been = Uint8Array.from({ length: n }, (_, i) => +(S.been || '')[i] || 0); }
    for (const { u, dim } of E) { if (u.face == null) u.face = this.scan(u, had); for (let t = 0; t < n; t++) if (!had[t] && this.spots(u, t, u.face, dim)) had[t] = this.been[t] = 1; } this.view = had; S.been = this.been.join('');
    for (const f of S.units) if (foe(f)) { f.seen = !f.dead && !!(had[f.tile] || f.shown); if (f.seen) { if (!f.met) { f.met = 1; fresh.push(f); } f.spot = f.tile; } else if (f.dead || f.spot != null && had[f.spot]) f.spot = null; }
    return fresh;
  };
  // ---------- a walk that finds something ----------
  // The first sight of a foe or a trap pauses a walk, and so does being seen: the player says whether to go on. this.trip: what every hex of this walk costs. this.fresh and this.found: foes and traps not talked about yet.
  const list = L => L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] : L[0], bar = (g, t, u) => { const w = g.who(t, u); return w && foe(w) && w.hp > 0 && w.seen ? w : null; };
  // Another way to the same place with what is left of the movement, now that more is known. Null if there is none.
  P.detour = function (u, path, i) { const W = this.trip, goal = path[path.length - 1], x = path[i]; if (!W || !W.R[goal] || !W.R[x]) return null; const R = this.reach(u, u.res.move + W.R[goal].cost - W.R[x].cost); return R[goal] && R[goal].stop && goal !== x ? { R, goal, more: W.R[x].cost + R[goal].cost - W.R[goal].cost } : null; };
  P.turnoff = function (u, path, i, D) { u.res.move -= D.more; this.trip = { R: D.R }; return [...path.slice(0, i + 1), ...this.path(D.R, D.goal).slice(1)]; };
  // Nobody stops on top of a friend: back to the last free hex.
  P.short = async function (u, path, i) { u.t.halt = 1; let k = i; while (k > 0 && this.who(path[k], u)) k--; if (k < i) { u.tile = path[k]; await this.fx.step(u, path[i], path[k]); } return false; };
  // Someone bars the next hex, who was not in view when the walk was planned. Returns the path to follow, or false to stop here.
  P.balk = async function (u, path, i) {
    if (foe(u) || u.npc) return path; const w = this.who(path[i], u); if (!w || !foe(w) || w.hp <= 0) return path; const D = w.seen ? this.detour(u, path, i - 1) : null;
    if (D && (this.who(path[i - 1], u) || await this.fx.ask(u, `${w.name} is in the way! Shall I go round?`, 'If you stop here, you keep the rest of your movement.', { yes: 'Go round', no: 'Stop here', icon: 'move' }))) return this.turnoff(u, path, i - 1, D); return this.short(u, path, i - 1);
  };
  // After each step. Returns the path to follow, or false to stop here.
  P.pause = async function (u, path, i) {
    if (foe(u) || u.npc || this.S.over || !this.up(u)) return path; const F = (this.fresh || []).filter(f => !f.dead), T = this.found || [], eyed = u.t.eyed, done = () => { this.fresh = this.found = 0; u.t.eyed = 0; }; if (!F.length && !T.length && !eyed) return path; if (i === path.length - 1) { done(); return path; }
    const fly = (u.D || {}).fly, bad = this.traps && !fly ? this.traps(1).map(t => t.t) : [], rest = path.slice(i + 1), trap = rest.some(t => bad.includes(t)), who = rest.map(t => bar(this, t, u)).find(Boolean), D = trap || who ? this.detour(u, path, i) : null;
    if (this.who(path[i], u)) { const n = rest.findIndex(t => !this.who(t, u)); if (!rest.slice(0, n + 1).some(t => bad.includes(t))) return path; if (D) return this.turnoff(u, path, i, D); done(); return this.short(u, path, i); } // on a friend's hex: ask on the next free one
    done(); const say = [F.length && (F.length > 3 ? `${F.length} foes in sight!` : `${list(F.map(f => f.name))} in sight!`), T.length && (T.length > 1 ? `${T.length} traps!` : `A trap: ${root.RAIDS.TRAPS[T[0].k].n.toLowerCase()}!`), eyed && 'I have been seen!'].filter(Boolean).join(' '), it = trap && who ? `the trap and ${who.name}` : trap ? 'the trap' : who && who.name;
    const how = D ? `The way on now goes round ${it}. ` : trap ? 'There is no way round the trap with the movement you have left, so going on sets it off. ' : who ? `${who.name} is in the way, so you would stop beside it. ` : '';
    if (!await this.fx.ask(u, `${say} Shall I keep going?`, how + 'If you stop here, you keep the rest of your movement.', { yes: 'Keep moving', no: 'Stop here', icon: 'move' })) { u.t.halt = 1; return false; } return D ? this.turnoff(u, path, i, D) : path;
  };

  // ---------- on screen ----------
  let G = null, S3 = null, map = null, marks = [], turnNo = 0; const air = () => CLAY.air, RES = 5;
  // One picture of the board from above: what is in view (brightest where the acting hero looks) and what has been looked at, before and after the latest change.
  function raster() {
    const X = S3.board.X + 1, Z = S3.board.Z + 1, w = Math.ceil(2 * X * RES), h = Math.ceil(2 * Z * RES), of = new Int16Array(w * h), last = G.tiles[G.tiles.length - 1], H = last.row + 1, W = last.col + 1, x = i => (i + .5) / w * 2 * X - X, z = j => (j + .5) / h * 2 * Z - Z;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let b = 0, bd = 1e9; const r0 = Math.max(0, Math.min(H - 1, Math.round(z(j) / 1.5 + (H - 1) / 2))), c0 = Math.round(x(i) / Math.sqrt(3) + W / 2 - .5); for (let r = Math.max(0, r0 - 1); r <= Math.min(H - 1, r0 + 1); r++) for (let c = Math.max(0, Math.min(W - 1, c0 - 1)); c <= Math.min(W - 1, Math.max(0, c0 + 1)); c++) { const T = G.tiles[r * W + c], d = (T.x - x(i)) ** 2 + (T.z - z(j)) ** 2; if (d < bd) { bd = d; b = T.id; } } of[j * w + i] = b; }
    const data = new Uint8Array(w * h * 4), tex = new THREE.DataTexture(data, w, h); tex.minFilter = tex.magFilter = THREE.LinearFilter; if (map) map.tex.dispose(); map = { w, h, of, x, z, data, tex, for: S3.board, now: new Float32Array(w * h * 2), new: false };
    air().uSight.value = tex; air().uSeen.value.set(.5 / X, .5 / Z, 1, 1);
  }
  const soft = (A, w, h) => { const B = new Float32Array(A.length); for (let k = 0; k < 2; k++) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = j * w + i; B[o] = (A[o - (i > 0)] + A[o] * 2 + A[o + (i < w - 1)]) / 4; } for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = j * w + i; A[o] = (B[o - (j > 0 ? w : 0)] + B[o] * 2 + B[o + (j < h - 1 ? w : 0)]) / 4; } } return A; };
  function shade(quick) {
    const first = !map || map.for !== S3.board; if (first) raster(); const { w, h, of, data } = map, V = new Float32Array(w * h), K = new Float32Array(w * h), own = G.S.i >= 0 && G.cur.side === 'hero' && !G.cur.npc && G.cur.hp > 0 ? G.cur : null, E = G.eyes().map(({ u, dim }) => ({ k: !own || u === own ? 1 : .72, T: G.tiles[u.tile], t: u.tile, dim, a: u.face, open: G.open(u.tile) })), far = FAR * Math.sqrt(3);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = j * w + i, t = of[o]; K[o] = G.been[t]; if (G.view[t] === 0 && !E.some(e => e.open[t])) continue; const x = map.x(i), z = map.z(j); for (const e of E) { const dx = x - e.T.x, dz = z - e.T.z, d = Math.hypot(dx, dz); if (d < 2.4 && G.dist(e.t, t) <= NEAR || !e.dim && e.open[t] && d < far && bend(Math.atan2(dx, dz) - e.a) <= HALF) V[o] = Math.max(V[o], e.k); } }
    soft(V, w, h); soft(K, w, h); const U = air().uSeen.value, k = first ? 1 : U.z;
    for (let o = 0; o < w * h; o++) { const q = o * 4, a = first ? V[o] * 255 : data[q] + (data[q + 1] - data[q]) * k, b = first ? K[o] * 255 : data[q + 2] + (data[q + 3] - data[q + 2]) * k; data[q] = a; data[q + 1] = V[o] * 255; data[q + 2] = b; data[q + 3] = K[o] * 255; }
    map.tex.needsUpdate = true; const my = ++turnNo; if (quick || first) U.z = 1; else { U.z = 0; S3.tween(240, k => { if (my === turnNo) U.z = k; }); }
  }
  // Where a foe was last seen: a pale question mark over the hex.
  const ask = (() => { let m; return () => { if (!m) { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); x.font = '600 84px Jost,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 9; x.strokeStyle = '#17121b'; x.fillStyle = '#ffd9cf'; x.strokeText('?', 48, 52); x.fillText('?', 48, 52); m = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false, depthWrite: false, toneMapped: false }); } return m; }; })();
  function recall() { for (const s of marks) s.removeFromParent(); marks = []; for (const f of G.S.units) if (foe(f) && !f.seen && !f.dead && f.spot != null) { const s = new THREE.Sprite(ask()), p = S3.board.pos(f.spot); s.position.set(p.x, p.y + .9, p.z); s.scale.setScalar(1.1); s.renderOrder = 6; S3.scene.add(s); marks.push(s); } }
  // Shows and hides the figures. late: someone who is still walking out of view.
  function dress(late) { for (const e of S3.minis.values()) { if (e.gone || !foe(e.u) || e.u === late) continue; const dark = !e.u.seen; if (e.dark === dark) continue; e.dark = dark; e.m.visible = !dark; e.tag.hidden = dark; } recall(); }
  function look(o = {}) { if (!G.S || !G.sight) return []; const N = G.watch(); shade(o.quick); dress(o.late); if (N.length && !o.quiet) { G.fresh = [...(G.fresh || []), ...N]; for (const f of N) S3.emote(f, 'In sight'); if (root.UI) UI.refresh(); } return N; }
  const show = u => { if (u && foe(u) && !u.shown && !u.dead) { u.shown = 1; if (!u.seen) look({ quiet: 1 }); } }, dark = u => foe(u) && !u.seen, turnTo = (u, t) => { if (t === u.tile) return; u.face = G.angle(u.tile, t); if (!foe(u)) look(); };

  // What the rules ask to be shown passes through here first, so that nothing out of view gives itself away.
  const after = k => async (...a) => { const r = await S3.fx[k](...a); look(); return r; }, near = k => async (u, ...a) => { if (!dark(u)) return S3.fx[k](u, ...a); };
  const mine = {
    async step(u, from, to) {
      if (!foe(u)) { u.face = G.angle(from, to); look(); return S3.fx.step(u, from, to); }
      const was = u.seen; u.face = G.angle(from, to); look({ late: was ? u : null, quiet: was }); if (!was && !u.seen) { const m = S3.minis.get(u.id).m; m.position.copy(S3.board.pos(to)); m.rotation.y = u.face; return; } await S3.fx.step(u, from, to); dress();
    },
    async turn(u) { if (foe(u) && u.shown) { u.shown = 0; look({ quiet: 1 }); } else if (!foe(u)) look(); if (!dark(u)) return S3.fx.turn(u); S3.active(null); UI.turn(u); await S3.wait(140); },
    async swing(a, t, w) { show(a); show(t); turnTo(a, t.tile); return S3.fx.swing(a, t, w); }, async missile(a, t, n) { show(t); turnTo(a, t.tile); return S3.fx.missile(a, t, n); }, async hex(a, t) { show(a); turnTo(a, t.tile); return S3.fx.hex(a, t); },
    async cast(u, a, tile, rolls) { show(u); turnTo(u, tile); return S3.fx.cast(u, a, tile, rolls); }, async roll(r) { show(r.u); return S3.fx.roll(r); }, async dmg(t, ...a) { show(t); return S3.fx.dmg(t, ...a); }, async away(u) { show(u); return S3.fx.away(u); },
    pop: near('pop'), heal: near('heal'), async spawn(u) { u.seen = !!G.view[u.tile]; if (u.seen || !foe(u)) await S3.fx.spawn(u); else S3.add(u); look(); },
    tele: after('tele'), down: after('down'), rise: after('rise'), revive: after('revive'), die: after('die'), free: after('free'), leave: after('leave'), land: after('land'), wreck: after('wreck'), part: after('part'), raze: after('raze'), door: after('door')
  };
  root.SIGHT = {
    // Puts the screen between the rules and the stage.
    join(game, stage) { G = game; S3 = stage; G.sight = 1; G.fx = new Proxy(S3.fx, { get: (o, k) => mine[k] || o[k] }); },
    begin() { G.fresh = 0; G.been = null; look({ quick: 1, quiet: 1 }); G.fresh = 0; for (const e of S3.minis.values()) if (e.u.side === 'hero' && e.u.face != null) e.m.rotation.y = e.u.face; },
    end() { air().uSeen.value.w = 0; map = null; for (const s of marks) s.removeFromParent(); marks = []; for (const e of S3.minis.values()) if (e.dark && !e.gone) { e.dark = false; e.m.visible = true; e.tag.hidden = false; } },
    // The hero whose turn it is looks another way. It costs nothing.
    face(u, t) { if (t === u.tile) return false; S3.turn(u, t); u.face = G.angle(u.tile, t); look(); G.fresh = 0; return true; },
    known: u => !foe(u) || !G.sight || u.met, dark, look, FAR, HALF
  };
})(typeof window === 'undefined' ? globalThis : window);
