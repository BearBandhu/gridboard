// Cloth. Skirts, coats, robes and capes are sheets of flat planes that hang on the body and swing when it moves or the wind blows.
// While a figure is made, `drape` lets a skirt down from the belt: it slides over thighs, knees and boots, so nothing under it can come through. Later `step` moves the sheets of each miniature.
// A sheet is a grid of points: {C, R: columns and rows, P: where they rest, pin: how many rows are held fast, wrap: closed all round, IN, OUT: how far each point may go toward the body and away from it, slow: how heavy}.
(function () {
  const { add, sub, dot, len, unit, cross, lerp } = CLAY, { abs, max, min, hypot, sin, cos, atan2, PI, sqrt, floor, round, exp } = Math, clamp = SCULPT.clamp, TAU = PI * 2;
  // ---------- hanging ----------
  // legs: [[a, b, radius], ...]; at: the middle of the belt; rx, rz: its half width and depth; long: how far the cloth reaches down; floor: what it may not go below. Gives a place for every angle and every length along the cloth.
  function drape({ legs, at, rx, rz, long, ground = .03, way: ways = [.42, .15], gap = .024 }) {
    const C = 32, S = 24, ds = long / S, col = [], near = (x, y, z) => { let d = 9; for (const [a, b, r] of legs) { const vx = b[0] - a[0], vy = b[1] - a[1], vz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * vx + py * vy + pz * vz) / (vx * vx + vy * vy + vz * vz), 0, 1); d = min(d, hypot(px - vx * t, py - vy * t, pz - vz * t) - r); } return d; };
    for (let c = 0; c < C; c++) { const a = c / C * TAU, u = sin(a), v = cos(a), P = [[1 / hypot(u / rx, v / rz), at[1]]]; let [r, y] = P[0];
      for (let i = 0; i < S; i++) { const lay = clamp((ds * i) / .05, 0, 1), way = i * ds < .1 ? ways[0] : ways[1]; let done = 0, bn = -9, bp = null; for (let f = way; f < 2.9; f += .12) { const R = r + sin(f) * ds, Y = max(ground + .008 * (c & 1), y - cos(f) * ds); if (i > S * .8 && Y <= ground + .01 && f > 1.6) break; const q = near(at[0] + u * R, Y, at[2] + v * R); if (q > gap * lay) { r = R; y = Y; done = 1; break; } if (q > bn) { bn = q; bp = [R, Y]; } } if (!done && bp) [r, y] = bp; P.push([r, y]); } col.push(P); }
    // Drawn tight between what it lies on, as cloth is.
    for (let q = 0; q < 3; q++) for (let i = 1; i <= S; i++) { const old = col.map(P => P[i].slice()); for (let c = 0; c < C; c++) { const l = old[(c + C - 1) % C], n = old[(c + 1) % C], k = 2 * l[0] * n[0] * cos(TAU / C) / (l[0] + n[0]) * .985; if (k > old[c][0]) { col[c][i][1] = max(old[c][1], (old[c][1] + (l[1] + n[1]) / 2) / 2); col[c][i][0] = k; } } }
    const spot = (a, s, out = 0) => { const x = ((a / TAU % 1) + 1) % 1 * C, c = floor(x), f = x - c, t = clamp(s / long, 0, 1) * S, i = min(S - 1, floor(t)), g = t - i, p = q => { const A = col[(c + q) % C]; return [A[i][0] + (A[i + 1][0] - A[i][0]) * g, A[i][1] + (A[i + 1][1] - A[i][1]) * g]; }, [r0, y0] = p(0), [r1, y1] = p(1), R = r0 + (r1 - r0) * f + out; return [at[0] + sin(a) * R, y0 + (y1 - y0) * f, at[2] + cos(a) * R]; };
    return { spot, near, at, long, reach: (a, y) => { let best = 0, d = 9; for (let i = 0; i <= S; i++) { const p = spot(a, long * i / S), e = abs(p[1] - y); if (e < d) { d = e; best = i; } } const p = spot(a, long * best / S); return hypot(p[0] - at[0], p[2] - at[2]); } };
  }
  // The grid behind a skirt. mail hangs heavier than linen; caped: a cape lies over its back.
  function ring(D, { mail = 0, caped = 0 } = {}) {
    const C = 17, R = 6, P = [], IN = [], OUT = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const a = c / 16 * TAU, p = D.spot(a, D.long * r / (R - 1), .006), v = r / (R - 1); P.push(p); IN.push(clamp(D.near(...p) - .022, .003, .05) * v); OUT.push((caped && cos(a) < -.25 ? .02 : .3) * v); }
    return finish({ C, R, P, pin: 1, wrap: 1, IN, OUT, slow: mail ? 1.5 : 1 });
  }
  // The grid behind a cape, from its own rows of points.
  function sheet(rows, pin) { const C = rows[0].length, R = rows.length, P = rows.flat().map(p => p.slice()), IN = [], OUT = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const v = clamp((r - pin + 1) / (R - pin), 0, 1); IN.push(.008 * v); OUT.push(.6 * v); } return finish({ C, R, P, pin, wrap: 0, IN, OUT, slow: 1.05, mid: 1 }); }
  // The grid behind hanging hair, from rows of guide points; its faces look away from `from`. near: how far a place is from the body. slow: how heavy; out: how far it may swing.
  function mane(rows, from, near, { slow = .95, out = .3, caped = 0 } = {}) { const C = rows[0].length, R = rows.length, P = rows.flat().map(p => p.slice()), IN = [], OUT = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const v = r / (R - 1); IN.push(clamp(near(P[r * C + c]) - .012, .003, .05) * v); OUT.push((caped && P[r * C + c][2] < from[2] - .05 ? .07 : out) * v); } return finish({ C, R, P, pin: 1, wrap: 0, IN, OUT, slow, from }); }
  // The direction each point of a sheet faces: outward, away from the body.
  const facing = (g, P, out) => { const { C, R, wrap } = g; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const l = wrap && c === 0 ? C - 2 : max(0, c - 1), n = wrap && c === C - 1 ? 1 : min(C - 1, c + 1), a = (r * C + l) * 3, b = (r * C + n) * 3, u = (max(0, r - 1) * C + c) * 3, d = (min(R - 1, r + 1) * C + c) * 3, x1 = P[b] - P[a], y1 = P[b + 1] - P[a + 1], z1 = P[b + 2] - P[a + 2], x2 = P[u] - P[d], y2 = P[u + 1] - P[d + 1], z2 = P[u + 2] - P[d + 2]; let x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2; const q = (g.turn || 1) / (hypot(x, y, z) || 1), i = (r * C + c) * 3; out[i] = x * q; out[i + 1] = y * q; out[i + 2] = z * q; } };
  function finish(g) { g.P = new Float32Array(g.P.flat()); g.N = new Float32Array(g.P.length); facing(g, g.P, g.N); // a cape lies behind its wearer: turn its faces to the back
    if (!g.wrap) { let s = 0; for (let i = g.pin * g.C * 3; i < g.N.length; i += 3) s += g.from ? -(g.N[i] * (g.P[i] - g.from[0]) + g.N[i + 1] * (g.P[i + 1] - g.from[1]) * .3 + g.N[i + 2] * (g.P[i + 2] - g.from[2])) : g.N[i + 2]; if (s > 0) { g.turn = -1; g.N = g.N.map(v => -v); } } return g; }
  const scaled = (g, k) => measure({ ...g, P: g.P.map(v => v * k), IN: g.IN.map(v => v * k), OUT: g.OUT.map(v => v * k), k });
  function measure(g) { const { C, R, P } = g, d = (i, j) => hypot(P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2]); g.down = new Float32Array(C * R); g.side = new Float32Array(C * R); g.pull = new Float32Array(C * R); g.far = new Float32Array(C * R); for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const i = r * C + c; if (r) g.down[i] = d(i, i - C); if (c < C - 1) g.side[i] = d(i, i + 1); } for (let c = 0; c < C; c++) { let l = 0; for (let r = g.pin; r < R; r++) { l += g.down[r * C + c]; g.pull[r * C + c] = 15 / max(.12, l) * g.slow; g.far[r * C + c] = l * (g.wrap ? .5 : .62); } } return g; }
  // Where on a sheet a point of the figure sits: [column, row], and the direction the sheet faces there.
  function seat(g, x, y, z) {
    const { C, R, P } = g; let best = 1e9, U = 0, V = 0; const p = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
    for (let r = 0; r < R - 1; r++) for (let c = 0; c < C - 1; c++) { const i = r * C + c, ax = P[i * 3] - x, ay = P[i * 3 + 1] - y, az = P[i * 3 + 2] - z; if (ax * ax + ay * ay + az * az > (g.wide ||= wide(g))) continue;
      const a = p(i), b = p(i + 1), e = p(i + C), f = p(i + C + 1), q = [x, y, z]; let u = .5, v = .5; for (let k = 0; k < 3; k++) { const A = lerp(a, b, u), B = lerp(e, f, u), E = lerp(a, e, v), F = lerp(b, f, v), dv = sub(B, A), du = sub(F, E), o = sub(q, lerp(A, B, v)), uu = dot(du, du), vv = dot(dv, dv), uv = dot(du, dv), w = uu * vv - uv * uv || 1e-9, ou = dot(o, du), ov = dot(o, dv); u = clamp(u + (ou * vv - ov * uv) / w, 0, 1); v = clamp(v + (ov * uu - ou * uv) / w, 0, 1); }
      const o = sub(q, lerp(lerp(a, b, u), lerp(e, f, u), v)), D = dot(o, o); if (D < best) { best = D; U = c + u; V = r + v; } }
    const c = min(C - 2, floor(U)), r = min(R - 2, floor(V)), u = U - c, v = V - r, n = i => [g.N[i * 3], g.N[i * 3 + 1], g.N[i * 3 + 2]], i = r * C + c; return [U, V, unit(lerp(lerp(n(i), n(i + 1), u), lerp(n(i + C), n(i + C + 1), u), v))];
  }
  const place = (g, [u, v]) => { const i = (min(g.R - 1, round(v)) * g.C + min(g.C - 1, round(u))) * 3; return [u, v, [g.N[i], g.N[i + 1], g.N[i + 2]]]; };
  // Swings no further than the things carried over it: a quiver, a sheath, an arm.
  function room(g, L) { if (g.roomy) return; g.roomy = 1; for (let i = g.pin * g.C; i < g.C * g.R; i++) { const x = g.P[i * 3], y = g.P[i * 3 + 1], z = g.P[i * 3 + 2], a = g.N[i * 3], b = g.N[i * 3 + 1], c = g.N[i * 3 + 2]; for (const l of L) { if (!l.d || hypot(l.x - x, l.y - y, l.z - z) > l.r + g.OUT[i]) continue; let t = .004; if (l.d(x + a * t, y + b * t, z + c * t) < .002) continue; for (let k = 0; k < 14 && t < g.OUT[i]; k++) { const d = l.d(x + a * t, y + b * t, z + c * t); if (d < .034) break; t += max(.01, (d - .02) * .8); } if (t < g.OUT[i]) g.OUT[i] = max(.004, t - .012); } } }
  const wide = g => { let m = 0; for (let r = 0; r < g.R - 1; r++) for (let c = 0; c < g.C - 1; c++) { const i = (r * g.C + c) * 3, j = ((r + 1) * g.C + c + 1) * 3; m = max(m, hypot(g.P[i] - g.P[j], g.P[i + 1] - g.P[j + 1], g.P[i + 2] - g.P[j + 2])); } return (m + .16) ** 2; };

  // ---------- moving ----------
  // One small picture for each miniature holds how far every point of its sheets is from where it rests, and how its direction has turned. The shader in clay.js reads it.
  const W = 20, H = 96, calm = matchMedia('(prefers-reduced-motion:reduce)').matches, inv = new THREE.Matrix4(), rel = new THREE.Matrix4(), dir = new THREE.Vector3();
  function dress(m, uni) {
    let tex = null; m.userData.cloth = { uni, geo: null, S: null, was: new THREE.Matrix4(), fresh: 1, still: 0, wait: 0 }; const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); depth.customProgramCacheKey = () => 'clothshade';
    depth.onBeforeCompile = s => { s.uniforms.uCloth = uni; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + CLAY.CLOTH).replace('#include <begin_vertex>', '#include <begin_vertex>\n{vec3 cN=normal;hang(transformed,cN);}'); };
    m.customDepthMaterial = depth; m.material.addEventListener('dispose', () => { depth.dispose(); if (tex) tex.dispose(); uni.value = CLAY.still; m.userData.cloth.geo = null; tex = null; }); m.userData.cloth.tex = () => tex ||= Object.assign(new THREE.DataTexture(new Float32Array(W * H * 4), W, H, THREE.RGBAFormat, THREE.FloatType), { needsUpdate: true });
  }
  // m: a miniature. dt: seconds. wind: null, or [x, z, strength] at its place.
  function step(m, dt, wind) {
    const c = m.userData.cloth; if (!c || calm || dt <= 0) return; const L = m.geometry.userData.cloth; m.updateMatrix(); m.updateWorldMatrix(true, false); const M = m.matrixWorld;
    if (c.geo !== m.geometry) { c.geo = m.geometry; const old = c.S; c.S = L ? L.map((g, k) => { const n = g.C * g.R * 3, o = old && old[k]; return o && o.D.length === n ? o : { D: new Float32Array(n), V: new Float32Array(n), O: new Float32Array(n), Q: new Float32Array(n), N: new Float32Array(n) }; }) : null; c.still = 0; if (!L) c.uni.value = CLAY.still; }
    if (!L) return; if (c.fresh) { c.was.copy(M); c.fresh = 0; }
    inv.copy(M).invert(); rel.multiplyMatrices(inv, c.was); const e = rel.elements, moved = abs(e[0] - 1) + abs(e[2]) + abs(e[5] - 1) + abs(e[1]) + abs(e[12]) + abs(e[13]) + abs(e[14]); c.was.copy(M); const jump = hypot(e[12], e[13], e[14]) > .9;
    // Cloth keeps only part of where it was: the air carries it along. Hops shake it less than steps and turns do.
    for (let i = 0; i < 12; i++) if (i % 4 < 3) { const one = i % 5 ? 0 : 1; e[i] = one + (e[i] - one) * .55; } e[12] *= .34; e[13] *= .12; e[14] *= .34;
    let ax = 0, ay = 0, az = 0; if (wind && wind[2] > 0) { dir.set(wind[0], .06, wind[1]).transformDirection(inv); const k = wind[2] * 2.1; ax = dir.x * k; ay = dir.y * k; az = dir.z * k; } else if (moved < 2e-3 && c.still > 40) return;
    let most = 0; c.t = (c.t || Math.random() * 9) + dt; const n = dt > .024 ? 2 : 1, h = min(dt, .066) / n, t = c.t;
    L.forEach((g, k) => { const S = c.S[k], { D, V } = S, { P, N, C, R, pin } = g, cnt = C * R;
      if (moved > 1e-5) for (let i = 0; i < cnt * 3; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (jump) { V[i] = V[i + 1] = V[i + 2] = 0; continue; } const X = x + D[i], Y = y + D[i + 1], Z = z + D[i + 2]; D[i] = e[0] * X + e[4] * Y + e[8] * Z + e[12] - x; D[i + 1] = e[1] * X + e[5] * Y + e[9] * Z + e[13] - y; D[i + 2] = e[2] * X + e[6] * Y + e[10] * Z + e[14] - z; const a = V[i], b = V[i + 1], d = V[i + 2]; V[i] = e[0] * a + e[4] * b + e[8] * d; V[i + 1] = e[1] * a + e[5] * b + e[9] * d; V[i + 2] = e[2] * a + e[6] * b + e[10] * d; }
      const last = g.wrap ? C - 1 : C;
      for (let q = 0; q < n; q++) {
        for (let r = 0; r < pin; r++) for (let a = r * C * 3; a < (r + 1) * C * 3; a++) D[a] = V[a] = 0;
        for (let r = pin; r < R; r++) for (let s = 0; s < last; s++) { const j = r * C + s, i = j * 3, w = g.pull[j], nx = N[i], ny = N[i + 1], nz = N[i + 2];
          // The rest shape pulls it back, the air holds it, and the wind presses on whatever faces it.
          const face = .35 + .65 * abs(ax * nx + ay * ny + az * nz) / (hypot(ax, ay, az) || 1), rip = 1 + .55 * sin(t * 5.3 + s * .9 - r * 1.1) + .3 * sin(t * 8.7 + s * 1.7), f = face * rip / g.slow, cr = 2.6 + .5 * w ** .5, kx = V[i], ky = V[i + 1], kz = V[i + 2];
          S.O[i] = D[i]; S.O[i + 1] = D[i + 1]; S.O[i + 2] = D[i + 2];
          V[i] = (kx + (ax * f * 2.4 - w * D[i]) * h) / (1 + cr * h); V[i + 1] = (ky + (ay * f * 2.4 - w * D[i + 1]) * h) / (1 + cr * h); V[i + 2] = (kz + (az * f * 2.4 - w * D[i + 2]) * h) / (1 + cr * h);
          D[i] += V[i] * h; D[i + 1] += V[i + 1] * h; D[i + 2] += V[i + 2] * h; }
        // It does not stretch: each point hangs on the one above it, and a little on its neighbours. Then it is kept off the body.
        for (let r = pin; r < R; r++) for (let s = 0; s < last; s++) { const j = r * C + s, i = j * 3, u = i - C * 3;
          for (const [o, want, soft] of [[(r * C + (s + 1 < last ? s + 1 : g.wrap ? 0 : s)) * 3, g.side[j], .22]]) { if (o === i || !want) continue; const x = P[i] + D[i] - P[o] - D[o], y = P[i + 1] + D[i + 1] - P[o + 1] - D[o + 1], z = P[i + 2] + D[i + 2] - P[o + 2] - D[o + 2], l = hypot(x, y, z) || 1, k2 = (want - l) / l * soft; D[i] += x * k2; D[i + 1] += y * k2; D[i + 2] += z * k2; D[o] -= x * k2; D[o + 1] -= y * k2; D[o + 2] -= z * k2; }
          { const x = P[i] + D[i] - P[u] - D[u], y = P[i + 1] + D[i + 1] - P[u + 1] - D[u + 1], z = P[i + 2] + D[i + 2] - P[u + 2] - D[u + 2], l = hypot(x, y, z) || 1, k2 = (g.down[j] - l) / l * .9; D[i] += x * k2; D[i + 1] += y * k2; D[i + 2] += z * k2; }
          { const l = hypot(D[i], D[i + 1], D[i + 2]), f = g.far[j]; if (l > f * .5) { const q = f * (1 - .5 * exp(1 - l / (f * .5))) / l; D[i] *= q; D[i + 1] *= q; D[i + 2] *= q; } }
          const nx = N[i], ny = N[i + 1], nz = N[i + 2], a = D[i] * nx + D[i + 1] * ny + D[i + 2] * nz, b = clamp(a, -g.IN[j], g.OUT[j]) - a; if (b) { D[i] += nx * b; D[i + 1] += ny * b; D[i + 2] += nz * b; } const low = .02 * (g.k || 1) - P[i + 1] - D[i + 1]; if (low > 0) D[i + 1] += low; }
        for (let i = pin * C * 3; i < cnt * 3; i++) { const v = clamp((D[i] - S.O[i]) / h, -9, 9); V[i] = v; const a = abs(D[i]) + abs(v) * .1; if (a > most) most = a; }
      }
      if (g.wrap) for (let r = 0; r < R; r++) for (let a = 0; a < 3; a++) D[(r * C + C - 1) * 3 + a] = D[r * C * 3 + a]; });
    c.still = most < .003 ? c.still + 1 : 0; const tex = c.tex(), T = tex.image.data; let row = 0; c.uni.value = tex; if (c.still > 40) T.fill(0); else L.forEach((g, k) => { const S = c.S[k], { C, R } = g; for (let i = 0; i < C * R * 3; i++) S.Q[i] = g.P[i] + S.D[i]; facing(g, S.Q, S.N); for (let r = 0; r < R; r++) for (let s = 0; s < C; s++) { const i = (r * C + s) * 3, a = ((row + r) * W + s) * 4, b = a + 48 * W * 4; for (let q = 0; q < 3; q++) { T[a + q] = S.D[i + q]; T[b + q] = S.N[i + q] - g.N[i + q]; } } row += R; }); tex.needsUpdate = true;
  }
  window.CLOTH = { drape, ring, sheet, mane, seat, place, room, scaled, dress, step, calm };
})();
