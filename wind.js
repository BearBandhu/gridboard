// The sound of the wind: soft noise that swells with the same gusts that bend the grass (gust in cards.js), and a rustle where there are leaves. Silent indoors, below ground and with Sound off.
window.WIND = (() => {
  let c = null, out, low, body, high, leaf, ready = false; const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  function build(ctx) {
    c = ctx; const n = c.sampleRate * 7, b = c.createBuffer(2, n, c.sampleRate);
    // Brown noise, faded into itself at the ends so that the loop has no click.
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch), f = c.sampleRate; let v = 0; const e = new Float32Array(n + f); for (let i = 0; i < n + f; i++) { v = v * .985 + (Math.random() * 2 - 1) * .13; e[i] = v; } for (let i = 0; i < n; i++) { const k = i < f ? i / f : 1; d[i] = e[i] * Math.sqrt(k) + (i < f ? e[n + i] * Math.sqrt(1 - k) : 0); } }
    const s = c.createBufferSource(); s.buffer = b; s.loop = true; const filter = (type, f, q) => { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; }, gain = v => { const g = c.createGain(); g.gain.value = v; return g; };
    out = gain(0); low = filter('lowpass', 320, .4); body = filter('bandpass', 420, 1.6); high = filter('highpass', 2600, .3); const whistle = gain(1.5); leaf = gain(0);
    s.connect(low).connect(out); s.connect(body).connect(whistle).connect(out); s.connect(high).connect(leaf).connect(out); out.connect(c.destination); s.start();
  }
  function beat() {
    if (!ready) return; const B = window.STAGE && STAGE.board, blow = B && !document.hidden ? B.wind || 0 : 0; let ctx = c;
    if (blow && !(ctx = SFX.on()) && !c) return; if (!ctx) { if (c) out.gain.setTargetAtTime(0, c.currentTime, .25); return; } if (!c) build(ctx);
    // With reduced motion the picture stands still, but the wind may still breathe.
    const t = c.currentTime, V = STAGE.view, g = calm ? .35 + .25 * Math.sin(t * .5) + .15 * Math.sin(t * .23) : CARDS.gust(V.x, V.z);
    out.gain.setTargetAtTime(blow * (.03 + .095 * g), t, blow ? .7 : .4); body.frequency.setTargetAtTime(330 + 420 * g * blow, t, .9); low.frequency.setTargetAtTime(240 + 260 * g, t, .8); leaf.gain.setTargetAtTime(B.leafy ? 7 * g : 2 * g, t, .5);
  }
  setInterval(beat, 300); addEventListener('pointerdown', () => { ready = true; }, true); document.addEventListener('visibilitychange', beat);
  return { build(x) { build(x); return { out, low, body, leaf }; }, get level() { return c ? out.gain.value : 0; }, beat };
})();
