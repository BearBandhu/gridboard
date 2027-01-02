// Heads. A head is one closed skin: the face is a single flat plane from chin to brow that rolls over the forehead into the crown.
// Hair grows out of that same shape, a second skin laid over it down to a hairline, so nothing can gape between the two. Sizes are in heads.
(function () {
  const { abs, max, min, hypot, atan2 } = Math, { unit, cross, sub, add } = CLAY, TOP = .15;
  // From chin to crown: height, front, half width of the flat face, half width of the head, back.
  const LEVELS = [[-.134, .083, .033, .039, .018], [-.12, .102, .045, .053, .0], [-.085, .107, .053, .066, -.03], [-.04, .1075, .058, .075, -.074], [.01, .107, .062, .08, -.097], [.06, .105, .065, .082, -.104], [.092, .1, .064, .08, -.102], [.118, .084, .056, .071, -.092], [.137, .058, .044, .057, -.073], [TOP, .022, .028, .036, -.046]];
  // The shape of one head. jaw: how wide it is below, chin: how far it hangs.
  function shape(jaw = 1, chin = 0) {
    const L = LEVELS.map(([y, f, a, b, r]) => { const k = min(1, max(0, (.05 - y) / .15)), w = 1 + (jaw - 1) * k; return [y - chin * min(1, max(0, (-.02 - y) / .1)), f, a * w, b * w, r]; }), low = L[0][0];
    const at = y => { y = min(TOP, max(low, y)); let i = 0; while (i < L.length - 2 && y > L[i + 1][0]) i++; const P = L[max(0, i - 1)], A = L[i], B = L[i + 1], Q = L[min(L.length - 1, i + 2)], h = B[0] - A[0], t = (y - A[0]) / h; return A.map((a, j) => { if (!j) return y; const b = B[j], m0 = i ? (b - P[j]) / (B[0] - P[0]) * h : b - a, m1 = i < L.length - 2 ? (Q[j] - a) / (Q[0] - A[0]) * h : b - a, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * b + (t3 - t2) * m1; }); };
    // Half of a level seen from above, from the middle of the face round to the middle of the back. fine: columns across half the face.
    const half = (y, fine = 2) => { const [, F, a, b, B] = at(y), zs = F - min(.042, (F - B) * .36), zb = B + min(.045, (F - B) * .36), w = b * .62, s = min(1, b / .06), e = .006 * s, L = []; for (let i = 0; i <= fine; i++) L.push([(a - e) * i / fine, F]); L.push([a + e * .5, F - e], [b - e, zs + e], [b, zs - e], [b, (zs + zb) / 2], [b - e * .2, zb + e], [b - e * 1.3, zb - e], [w + e, B + e], [w - e, B], [0, B]); return L; };
    // How far a point is from the skin, roughly; less than nothing inside.
    const dist = (x, y, z) => { const [, F, a, b, B] = at(y), u = abs(x); let d = max(z - F, B - z, u - b); const cut = (x1, z1, x2, z2) => { const nx = abs(z2 - z1), nz = abs(x2 - x1), l = hypot(nx, nz) || 1; return [nx / l, nz / l]; }; { const [nx, nz] = cut(a, F, b, F - min(.042, (F - B) * .36)); d = max(d, (u - a) * nx + (z - F) * nz); } { const e = min(.045, (F - B) * .36), [nx, nz] = cut(b, B + e, b * .62, B); d = max(d, (u - b) * nx - (z - B - e) * nz); } return max(d * .85, y - TOP, low - y) + .003; };
    return { half, dist, low };
  }
  // Rows of points into one skin, closed below and above. Normals lean toward the larger faces, so planes stay flat and only the edges turn.
  function skin(rows, capLow, capTop, q, wear) {
    const P = [], I = [], n = rows[0].length, m = rows.length, id = (i, j) => i * n + (j + n) % n; for (const r of rows) for (const p of r) P.push(p); const tri = (a, b, c) => I.push(a, b, c);
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { tri(id(i, j), id(i, j + 1), id(i + 1, j + 1)); tri(id(i, j), id(i + 1, j + 1), id(i + 1, j)); }
    const end = (i, up, mid) => { const c = P.push(mid) - 1; for (let j = 0; j < n; j++) up ? tri(id(i, j), id(i, j + 1), c) : tri(id(i, j + 1), id(i, j), c); }; if (capLow) end(0, 0, capLow); if (capTop) end(m - 1, 1, capTop);
    const N = P.map(() => [0, 0, 0]); for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]], x = cross(sub(P[b], P[a]), sub(P[c], P[a])); for (const k of [a, b, c]) { N[k][0] += x[0]; N[k][1] += x[1]; N[k][2] += x[2]; } }
    return { P: P.map((p, i) => [...p, ...unit(N[i]), wear ? wear(i / n | 0) : 0]), I, q };
  }
  const ringOf = h => [...h, ...h.slice(1, -1).reverse().map(([x, z]) => [-x, z])]; // all the way round, from the middle of the face over its left side
  // Places a head-sized lump: H is the middle of the head, s its size.
  const lumpAt = (H, s, d, geo, o) => ({ d: (x, y, z) => d((x - H[0]) / s, (y - H[1]) / s, (z - H[2]) / s) * s, x: H[0], y: H[1], z: H[2], r: .2 * s, t: .05, k: 0, op: 0, geo: close => { const M = geo(close); for (const p of M.P) { p[0] = p[0] * s + H[0]; p[1] = p[1] * s + H[1]; p[2] = p[2] * s + H[2]; } return M; }, ...o });
  function skull(F, H, s, o) {
    return lumpAt(H, s, F.dist, close => { const fine = close ? 11 : 2, ys = []; if (close) for (let i = 0; i <= 42; i++) ys.push(F.low + (TOP - F.low) * i / 42); else for (const [y] of LEVELS) ys.push(y); if (!close) { ys[0] = F.low; ys.splice(1, 1, F.low + .014); ys.splice(9, 0, .128); ys.splice(8, 0, .105); ys.sort((a, b) => a - b); }
      const R = ys.map(y => ringOf(F.half(y, fine)).map(([x, z]) => [x, y, z])), [, , z0] = [0, 0, .045]; return skin(R, [0, F.low - .003, z0], [0, TOP + .003, -.012], [0, 0, 0, 1]); }, { m: 'skin', ...o });
  }
  // Hairlines: how far down the hair grows at each place from the middle of the brow round to the nape. The places are those of `half`.
  const LINES = { full: [.098, .098, .096, .09, .062, .012, .016, -.03, -.075, -.095, -.1, -.1], high: [.112, .114, .118, .112, .075, .02, .024, -.02, -.06, -.082, -.088, -.088], peak: [.09, .1, .108, .1, .066, .01, .016, -.03, -.075, -.095, -.1, -.1], low: [.084, .084, .082, .076, .05, -.02, -.0, -.045, -.085, -.1, -.104, -.104] };
  // How far down the hair grows at a place seen from above.
  const edge = (F, name) => { const L = LINES[name], ref = F.half(.05).map(([x, z]) => atan2(x, z)); return (x, z) => { const a = atan2(abs(x), z); let i = 0; while (i < ref.length - 2 && a > ref[i + 1]) i++; const t = min(1, max(0, (a - ref[i]) / (ref[i + 1] - ref[i] || 1))); return L[i] + (L[i + 1] - L[i]) * t; }; };
  // thick: of the hair, or a function of (place 0..11, height 0..1); lie: which way the strands run.
  function hair(F, H, s, { line = 'full', thick = .016, lie = [0, .5, .86], drop = 0 } = {}, o) {
    const L = LINES[line].map((y, i) => y - (i > 6 ? drop : 0)), full = [...L, ...L.slice(1, -1).reverse()], n = full.length, T = typeof thick === 'function' ? thick : () => thick, ref = F.half(.05).map(([x, z]) => atan2(x, z)), line1 = (x, z) => { const a = atan2(abs(x), z); let i = 0; while (i < ref.length - 2 && a > ref[i + 1]) i++; const t = min(1, max(0, (a - ref[i]) / (ref[i + 1] - ref[i] || 1))); return L[i] + (L[i + 1] - L[i]) * t; };
    return lumpAt(H, s, (x, y, z) => max(F.dist(x, y, z) - .007, line1(x, z) + .008 - y), () => {
      const spot = (y, j) => { const [x, z] = ringOf(F.half(y))[j]; return [x, y, z]; }, out = (y, j) => { const e = .004, a = spot(min(TOP, y + e), j), b = spot(y - e, j), c = spot(y, (j + 1) % n), d = spot(y, (j + n - 1) % n); return unit(cross(sub(c, d), sub(a, b))); }, place = j => j < 12 ? j : 22 - j, rows = [], V = [-1, 0, .07, .2, .36, .52, .68, .82, .93, 1];
      for (const v of V) rows.push(full.map((h, j) => { const y = h + (TOP - h) * max(0, v), t = T(place(j), max(0, v), j); return add(spot(y, j), out(y, j), v < 0 ? -.006 : v === 0 ? t * .62 : t); }));
      const X = unit(cross(lie, [1, 0, 0])), q = FORGE.quat([1, 0, 0], unit(lie), unit(cross([1, 0, 0], unit(lie)))); return skin(rows, null, [0, TOP + T(0, 1, 0) + .002, -.012], q, r => r === 1 ? 1 : 0);
    }, { m: 'hair', ...o });
  }
  window.HEADS = { shape, skull, hair, line: edge, TOP };
})();
