// How somebody died. The rules note it on the fallen (u.slain), so that the body looks the same after a reload and on every screen of a shared battle; corpse.js draws it.
// slain: {dt: kind of harm, how: slash, crush, thrust or arrow for weapons, crit, over: far more than was needed, ice: frozen stiff, fire: was burning, a: which way the blow went, s: a number that decides the rest}
(function (root) {
  const P = root.RULES.Game.prototype, blows = new WeakMap(), BY = { slashing: 'slash', bludgeoning: 'crush', piercing: 'thrust' };
  const wrap = (k, f) => { const was = P[k]; if (was) P[k] = function (...a) { return f.call(this, was.bind(this), ...a); }; };
  // What is in the attacker's hand while an attack runs. Attacks can sit inside one another.
  for (const k of ['attack', 'strike']) wrap(k, async function (go, a, t, w, ...x) { const had = this.held; this.held = { a, w }; try { return await go(a, t, w, ...x); } finally { this.held = had; } });
  wrap('hurt', function (go, t, n, dt, o = {}) { const h = this.held; if (!t.dead) blows.set(t, { n, hp: t.hp, dt, o, w: h && o.by && h.a === o.by ? h.w : null }); return go(t, n, dt, o); });
  wrap('die', function (go, t) {
    const b = blows.get(t) || { n: 0, hp: 0, dt: '', o: {} }, { o, w } = b, c = t.cond || {}, by = o.by && o.by !== t ? o.by : null, how = BY[b.dt] && (w && w.proj === 'arrow' ? 'arrow' : BY[b.dt]), s = (Math.imul(t.id + 7, 2654435761) ^ Math.imul((t.tile || 0) + 3, 40503) ^ Math.imul((this.S.round || 1) * 31 + b.n, 97531)) >>> 0;
    t.slain = { dt: b.dt, s }; if (how) t.slain.how = how; if (o.crit) t.slain.crit = 1; if (b.n >= b.hp + t.max / 2) t.slain.over = 1; if (c.iced) t.slain.ice = 1; if (c.fire) t.slain.fire = 1; if (by && this.tiles && by.tile !== t.tile) t.slain.a = Math.round((Math.atan2(this.tiles[t.tile].x - this.tiles[by.tile].x, this.tiles[t.tile].z - this.tiles[by.tile].z)) * 100) / 100;
    blows.delete(t); return go(t);
  });
})(typeof window === 'undefined' ? globalThis : window);
