// The sculpting engine. `edge` lightens worn edges. A shape is a list of soft clay lumps that melt into one another; mesh() turns the whole list into one closed skin.
// Every part made here (a body, a shirt, a cape, a head of hair) is a single seamless mesh. No drawing here.
(function () {
  const { sqrt, abs, min, max, hypot, floor, ceil } = Math, clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  // ---- lumps ----
  // Each lump: d(x, y, z) is the distance to its surface, (x, y, z, r) a ball around it, k how softly it melts into what came before,
  // op 0 adds, 1 carves away, 2 keeps only what is inside, 3 only paints. c is a colour of its own.
  const lump = (d, x, y, z, r, o) => ({ d, x, y, z, r, k: .03, op: 0, ...o });
  const ball = (p, r, o) => { const [a, b, c] = p; return lump((x, y, z) => sqrt((x - a) * (x - a) + (y - b) * (y - b) + (z - c) * (z - c)) - r, a, b, c, r, { t: r, ...o }); };
  // Rotation as three axes, from Euler angles in the order x, y, z.
  const axes = r => { if (!r) return null; const e = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)).elements; return [e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10]]; };
  const egg = (p, s, rot, o) => {
    const [a, b, c] = p, [u, v, w] = s, R = axes(rot), iu = 1 / u, iv = 1 / v, iw = 1 / w;
    return lump((x, y, z) => { x -= a; y -= b; z -= c; if (R) { const X = x * R[0] + y * R[1] + z * R[2], Y = x * R[3] + y * R[4] + z * R[5]; z = x * R[6] + y * R[7] + z * R[8]; x = X; y = Y; } const X = x * iu, Y = y * iv, Z = z * iw, k0 = sqrt(X * X + Y * Y + Z * Z), X1 = X * iu, Y1 = Y * iv, Z1 = Z * iw, k1 = sqrt(X1 * X1 + Y1 * Y1 + Z1 * Z1); return k1 < 1e-6 ? -min(u, v, w) : k0 * (k0 - 1) / k1; }, a, b, c, max(u, v, w), { t: min(u, v, w), ...o });
  };
  // A tapering limb between two points.
  const limb = (p, q, r1, r2, o) => {
    const [a, b, c] = p, bx = q[0] - a, by = q[1] - b, bz = q[2] - c, l2 = bx * bx + by * by + bz * bz || 1e-9, L = sqrt(l2), rr = r1 - r2;
    return lump((x, y, z) => { const px = x - a, py = y - b, pz = z - c, h = clamp((px * bx + py * by + pz * bz) / l2, 0, 1), X = px - bx * h, Y = py - by * h, Z = pz - bz * h; return sqrt(X * X + Y * Y + Z * Z) - (r1 - rr * h); }, a + bx / 2, b + by / 2, c + bz / 2, L / 2 + max(r1, r2), { t: max(r2, r1 * .5), ...o });
  };
  // A muscle: an egg laid along the line between two points. s: thickness across, and front to back.
  const muscle = (p, q, r, o = {}) => { const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), L = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return egg([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], [r, L / 2, r * (o.flat || 1)], [e.x, e.y, e.z], o); };
  const slab = (p, s, rot, o = {}) => {
    const [a, b, c] = p, e = o.round ?? .012, u = s[0] - e, v = s[1] - e, w = s[2] - e, R = axes(rot);
    return lump((x, y, z) => { x -= a; y -= b; z -= c; if (R) { const X = x * R[0] + y * R[1] + z * R[2], Y = x * R[3] + y * R[4] + z * R[5]; z = x * R[6] + y * R[7] + z * R[8]; x = X; y = Y; } x = abs(x) - u; y = abs(y) - v; z = abs(z) - w; const X = max(x, 0), Y = max(y, 0), Z = max(z, 0); return sqrt(X * X + Y * Y + Z * Z) + min(max(x, y, z), 0) - e; }, a, b, c, hypot(...s), { t: min(...s), ...o });
  };
  const hoop = (p, r, t, rot, o) => { const [a, b, c] = p, R = axes(rot); return lump((x, y, z) => { x -= a; y -= b; z -= c; if (R) { const X = x * R[0] + y * R[1] + z * R[2], Y = x * R[3] + y * R[4] + z * R[5]; z = x * R[6] + y * R[7] + z * R[8]; x = X; y = Y; } const q = sqrt(x * x + z * z) - r; return sqrt(q * q + y * y) - t; }, a, b, c, r + t, { t, ...o }); };
  // Anything else: d, a ball that holds it.
  const form = (d, p, r, o) => lump(d, p[0], p[1], p[2], r, o);
  const path = (P, r1, r2, o) => P.slice(1).map((q, i) => limb(P[i], q, r1 + (r2 - r1) * i / (P.length - 1), r1 + (r2 - r1) * (i + 1) / (P.length - 1), o));
  const mix = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k / 4; };
  const run = (L, x, y, z) => { let d = 9; for (let i = 0; i < L.length; i++) { const s = L[i], o = s.op; if (o === 3) continue; const e = s.d(x, y, z) - (s.g || 0); d = o === 0 ? (s.k ? mix(d, e, s.k) : min(d, e)) : o === 1 ? (s.k ? -mix(-d, e, s.k) : max(d, -e)) : (s.k ? -mix(-d, -e, s.k) : max(d, e)); } return d; };
  // The same lumps, a little fatter: how clothes are cut from the body underneath.
  const fatter = (L, g, k) => L.map(s => s.op === 3 ? null : ({ ...s, g: (s.g || 0) + (s.op === 1 ? -g : g), k: k ?? s.k, c: undefined })).filter(Boolean);

  // ---- from clay to mesh ----
  const B = 4; let val = new Float32Array(0), idx = new Int32Array(0);
  // Works in blocks: far from any surface it only needs one sample, and near one it only asks the lumps close by.
  function mesh(L, res = .015, o = {}) {
    // Coarse meshes fatten whatever would be too thin to see.
    const thin = res * .72; L = L.filter(Boolean).map(s => s.op === 0 && s.t + (s.g || 0) < thin ? { ...s, g: thin - s.t } : s); const quick = o.quick; if (quick) L = L.filter(s => !s.tiny); const wob = o.wobble, slack = wob ? .02 : 0; let x0 = 9, y0 = 9, z0 = 9, x1 = -9, y1 = -9, z1 = -9;
    for (const s of L) if (s.op === 0) { const r = s.r + (s.g || 0); x0 = min(x0, s.x - r); y0 = min(y0, s.y - r); z0 = min(z0, s.z - r); x1 = max(x1, s.x + r); y1 = max(y1, s.y + r); z1 = max(z1, s.z + r); }
    // What only keeps an inside also limits the box.
    if (o.box) { x0 = max(x0, o.box[0]); y0 = max(y0, o.box[1]); z0 = max(z0, o.box[2]); x1 = min(x1, o.box[3]); y1 = min(y1, o.box[4]); z1 = min(z1, o.box[5]); }
    const m = res * 1.5 + slack; x0 -= m; y0 -= m; z0 -= m; const bx = ceil((x1 + m - x0) / res / B), by = ceil((y1 + m - y0) / res / B), bz = ceil((z1 + m - z0) / res / B), nx = bx * B + 1, ny = by * B + 1, nz = bz * B + 1, N = nx * ny * nz, sx = 1, sy = nx, sz = nx * ny;
    if (val.length < N) { val = new Float32Array(N); idx = new Int32Array(N); } val.fill(9, 0, N); idx.fill(-1, 0, N); const leaf = [];
    const cull = (L, x, y, z, h) => { let top = 9; const D = L.map(s => { if (s.op === 3) return 9; const e = s.d(x, y, z) - (s.g || 0); if (s.op === 0) top = min(top, e); return e; }); return L.filter((s, i) => s.op === 2 || (s.op === 0 ? min(D[i], hypot(s.x - x, s.y - y, s.z - z) - s.r - (s.g || 0) + .02) < max(top, 0) * 1.0 + h * 2.3 + s.k * 1.1 : s.op === 1 ? D[i] < h * 1.4 + s.k * 1.1 : hypot(s.x - x, s.y - y, s.z - z) < s.r + h + .05)); };
    const visit = (L, i, j, k, w, h, d) => {
      const x = x0 + (i + w / 2) * B * res, y = y0 + (j + h / 2) * B * res, z = z0 + (k + d / 2) * B * res, R = hypot(w, h, d) / 2 * B * res, M = cull(L, x, y, z, R); if (!M.some(s => s.op === 0)) return; const v = run(M, x, y, z);
      if (abs(v) > R * 1.45 + .012 + slack) { if (v < 0) for (let c = k * B; c <= (k + d) * B; c++) for (let b = j * B; b <= (j + h) * B; b++) { const t = b * sy + c * sz; val.fill(-9, t + i * B, t + (i + w) * B + 1); } return; }
      if (w * h * d === 1) return leaf.push([i, j, k, M]); const a = [[i, w]], b = [[j, h]], c = [[k, d]], cut = q => { const [p, n] = q[0]; if (n > 1) { const e = n >> 1; q.splice(0, 1, [p, e], [p + e, n - e]); } }; cut(a); cut(b); cut(c); for (const [p, n] of a) for (const [q, u] of b) for (const [r, e] of c) visit(M, p, q, r, n, u, e);
    };
    visit(L, 0, 0, 0, bx, by, bz);
    const at = (M, x, y, z) => run(M, x, y, z) + (wob ? wob(x, y, z) : 0);
    for (const [i, j, k, M] of leaf) for (let c = 0; c <= B; c++) for (let b = 0; b <= B; b++) for (let a = 0; a <= B; a++) { const X = i * B + a, Y = j * B + b, Z = k * B + c; val[X + Y * sy + Z * sz] = at(M, x0 + X * res, y0 + Y * res, z0 + Z * res); }
    // One point in every small cube that the surface passes through, then faces between neighbours.
    const P = [], NN = [], C = [], I = [], own = []; const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], cv = new Float32Array(8), base = new THREE.Color(o.c || '#fff'), col = new Map(), cc = c => { let v = col.get(c); if (!v) col.set(c, v = new THREE.Color(c)); return v; }; let n = 0;
    for (const lf of leaf) { const [i, j, k] = lf; for (let c = 0; c < B; c++) for (let b = 0; b < B; b++) for (let a = 0; a < B; a++) {
      const X = i * B + a, Y = j * B + b, Z = k * B + c, t = X + Y * sy + Z * sz; let s = 0; for (let q = 0; q < 8; q++) { const v = cv[q] = val[t + (q & 1) + (q & 2 ? sy : 0) + (q & 4 ? sz : 0)]; if (v < 0) s++; } if (!s || s === 8) { idx[t] = -1; continue; }
      let x = 0, y = 0, z = 0, m = 0; for (const [p, q] of E) { const u = cv[p], v = cv[q]; if (u < 0 === v < 0) continue; const f = u / (u - v); x += (p & 1) + ((q & 1) - (p & 1)) * f; y += (p >> 1 & 1) + ((q >> 1 & 1) - (p >> 1 & 1)) * f; z += (p >> 2) + ((q >> 2) - (p >> 2)) * f; m++; }
      idx[t] = n++; own.push(lf[3]); P.push(x0 + (X + x / m) * res, y0 + (Y + y / m) * res, z0 + (Z + z / m) * res); } }
    const tri = (a, b, c) => { if (a >= 0 && b >= 0 && c >= 0) I.push(a, b, c); };
    for (const [i, j, k] of leaf) for (let c = 0; c < B; c++) for (let b = 0; b < B; b++) for (let a = 0; a < B; a++) {
      const X = i * B + a, Y = j * B + b, Z = k * B + c, t = X + Y * sy + Z * sz; if (idx[t] < 0 && val[t] >= 0 === val[t + 1] >= 0) { /* still may own an edge below */ } const v = val[t] < 0;
      const quad = (u, w) => { const A = idx[t - u - w], q = idx[t - w], C1 = idx[t], D = idx[t - u]; return [A, q, C1, D]; };
      if (Y && Z && v !== val[t + sx] < 0) { const [p, q, r, s] = quad(sy, sz); v ? (tri(p, q, r), tri(p, r, s)) : (tri(p, r, q), tri(p, s, r)); }
      if (X && Z && v !== val[t + sy] < 0) { const [p, q, r, s] = quad(sz, sx); v ? (tri(p, q, r), tri(p, r, s)) : (tri(p, r, q), tri(p, s, r)); }
      if (X && Y && v !== val[t + sz] < 0) { const [p, q, r, s] = quad(sx, sy); v ? (tri(p, q, r), tri(p, r, s)) : (tri(p, r, q), tri(p, s, r)); }
    }
    // Slide each point onto the true surface, and take light, shade and paint from the clay itself.
    const e = res * .5; for (let i = 0; i < n; i++) {
      const M = own[i]; let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a, b, c, l; for (let q = 0; q < (quick ? 1 : 2); q++) { const p = at(M, x + e, y - e, z - e), u = at(M, x - e, y - e, z + e), v = at(M, x - e, y + e, z - e), w = at(M, x + e, y + e, z + e); a = p - u - v + w; b = v + w - p - u; c = u + w - p - v; l = sqrt(a * a + b * b + c * c) || 1; if (!q) { const s = clamp((p + u + v + w) * e / l, -res * .7, res * .7); x -= a / l * s; y -= b / l * s; z -= c / l * s; } }
      a /= l; b /= l; c /= l; P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; NN.push(a, b, c);
      let h = base, w = 1; const o1 = clamp(at(M, x + a * .03, y + b * .03, z + c * .03) / .03, 0, 1), o2 = quick ? .8 + .2 * o1 : clamp(run(M, x + a * .08, y + b * .08, z + c * .08) / .08, 0, 1); w = (.62 + .38 * o1) * (.72 + .28 * o2); let r = h.r, g = h.g, u = h.b;
      if (o.paint !== 0) { let near = 1e9, own1 = null; for (const s of M) if (s.op === 0 && o.many) { const d = s.d(x, y, z) - (s.g || 0); if (d < near) { near = d; own1 = s.c; } } if (own1) { const q = cc(own1); r = q.r; g = q.g; u = q.b; } for (const s of M) if (s.op === 3) { const t = clamp(-s.d(x, y, z) / (s.soft || .008) + .5, 0, 1) * (s.a ?? 1), q = cc(s.c); r += (q.r - r) * t; g += (q.g - g) * t; u += (q.b - u) * t; } }
      if (o.edge) { const t = clamp(1 + at(M, x - a * .028, y - b * .028, z - c * .028) / .028, 0, 1), q = 1 + o.edge * t * t; r = min(1, r * q + .02 * t * o.edge); g = min(1, g * q + .018 * t * o.edge); u = min(1, u * q + .014 * t * o.edge); }
      C.push(r * w, g * w, u * w);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); g.setAttribute('tint', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const q = new THREE.Mesh(g); q.userData.c = o.c || '#fff'; if (o.name) q.name = o.name; return q;
  }
  window.SCULPT = { lump, ball, egg, limb, muscle, slab, hoop, form, path, fatter, run, mix, mesh, clamp };
})();
