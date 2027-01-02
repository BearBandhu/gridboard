// Surface relief. Every material has a small tiling height map, made here once; its normal map and the shade in its hollows are worked out from the heights.
// All of them sit in one layered texture: red and green are the slope, blue the height, alpha how deep a spot lies below what is around it.
(function () {
  const { sin, cos, abs, max, min, floor, sqrt, hypot, PI } = Math, N = 256, TAU = PI * 2, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const h2 = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  // Smooth noise that repeats every p by q cells. x and y run from 0 to 1.
  const noise = (x, y, p, q = p, s = 0) => { x *= p; y *= q; const i = floor(x), j = floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = i % p, b = (i + 1) % p, c = j % q, d = (j + 1) % q, A = h2(a, c, s), B = h2(b, c, s), C = h2(a, d, s), D = h2(b, d, s); return A + (B - A) * u + (C - A) * v + (A - B - C + D) * u * v; };
  const fbm = (x, y, p, q = p, s = 0) => noise(x, y, p, q, s) * .55 + noise(x, y, p * 2, q * 2, s + 1) * .3 + noise(x, y, p * 4, q * 4, s + 2) * .15;
  // Cells: distance to the nearest point, to the second nearest, and the number of the nearest cell.
  const out = [0, 0, 0], cells = (x, y, p, q = p, s = 0, j = .8) => { x *= p; y *= q; const i = floor(x), k = floor(y); let a = 9, b = 9, id = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const X = (i + u + p) % p, Y = (k + v + q) % q, r = h2(X, Y, s), d = hypot(i + u + .5 + (r - .5) * j - x, k + v + .5 + (h2(X, Y, s + 9) - .5) * j - y); if (d < a) { b = a; a = d; id = r; } else if (d < b) b = d; } out[0] = a; out[1] = b; out[2] = id; return out; };
  const line = (x, w) => { x = abs(x - floor(x) - .5) * 2; return ss(1 - w, 1, x); }; // 1 along a seam at whole numbers
  // Each: [what it is, how many repeats to a metre, strength of the slope, shade in the hollows, roughness, height at (x, y)]. y runs along the grain. `deep`: metres from lowest to highest.
  const KINDS = [
    ['clay', 1.7, .8, .3, .92, .012, (x, y) => { const c = cells(x, y, 5, 5, 3); return fbm(x, y, 4, 4, 1) * .6 + ss(0, .5, c[1] - c[0]) * .25 + noise(x, y, 32, 32, 5) * .15; }],
    ['cloth', 1.9, .62, .4, .95, .02, (x, y) => { const w = noise(x, y, 3, 2, 7) - .5, f = .5 + .5 * sin(TAU * (3 * x + w * .9)), g = .5 + .5 * sin(TAU * (5 * x + 1 * y + w * 1.4)), a = x * 64, b = y * 64, up = (floor(a) + floor(b)) & 1, t = up ? sin(PI * (a - floor(a))) : sin(PI * (b - floor(b))); return f * f * .48 + g * .22 + noise(x, y, 6, 4, 8) * .2 + t * .09; }],
    ['skin', 2.2, .4, .16, .78, .01, (x, y) => { const c = cells(x, y, 24, 24, 11); return fbm(x, y, 4, 3, 12) * .84 + min(1, c[0] * 1.3) * .06 + noise(x, y, 48, 48, 14) * .1; }],
    ['hair', 3, .8, .62, .6, .008, (x, y) => { const w = (noise(x, y, 5, 2, 20) - .5) * .05, u = x + w, k = u - floor(u), n = noise(k, y, 26, 1, 21), a = noise(k, y, 64, 2, 22), b = noise(k, y, 118, 3, 23), gap = ss(.0, .16, abs(noise(k, y, 34, 1, 24) - .5)); return n * .24 + a * .3 + b * .2 + gap * .26; }],
    ['leather', 3.4, .6, .36, .72, .008, (x, y) => { const c = cells(x, y, 22, 22, 30), d = ss(.02, .34, c[1] - c[0]); const f = abs(noise(x, y, 5, 4, 31) - .5), k = ss(0, .05, f); return d * .2 + fbm(x, y, 4, 4, 33) * .5 + k * .3; }],
    ['metal', 2.2, .75, .3, .42, .008, (x, y) => { const c = cells(x, y, 10, 10, 40); const d = min(1, c[0] * 1.2); return d * d * .5 + noise(x, y, 5, 5, 41) * .3 + (1 - ss(0, .03, abs(noise(x, y, 14, 3, 43) - .5))) * -.12 + .2; }],
    ['wood', 1.6, 1, .5, .88, .016, (x, y) => { const w = (noise(x, y, 3, 2, 50) - .5) * .22, u = x + w, k = u - floor(u), g = .5 + .5 * sin(TAU * (9 * u + 1.2 * sin(TAU * (y + .3 * x)) * .4)), f = noise(k, y, 56, 3, 51), crack = ss(.0, .05, abs(noise(k, y, 12, 2, 52) - .42)); return g * .36 + f * .3 + crack * .34; }],
    ['stone', .75, .9, .5, .96, .04, (x, y) => { const c = cells(x, y, 5, 5, 60, 1), tilt = c[2], e = ss(0, .14, c[1] - c[0]), d = noise(x, y, 7, 7, 61), cr = ss(0, .03, abs(fbm(x, y, 3, 3, 62) - .5)); return tilt * .22 + e * .16 + d * .22 + cr * .2 + noise(x, y, 40, 40, 64) * .12 + noise(x, y, 90, 90, 65) * .08; }],
    ['scale', 3.1, .55, .4, .66, .013, (x, y) => { const n = 10; let h = 0; for (let r = -1; r < 2; r++) { const j = floor(y * n) + r, o = ((j % 2) + 2) % 2 * .5, a = x * n + o, i = floor(a), u = a - i - .5, v = y * n - j, q = hypot(u * 1.05, v - .9) ; if (q < .98) h = max(h, (.45 + .55 * v * .7) * sqrt(max(0, 1 - q * q * .9)) * (.85 + .15 * h2((i + 2 * n) % n, (j + 2 * n) % n, 70))); } return h * .85 + noise(x, y, 5, 5, 71) * .15; }],
    ['fur', 2.8, 1, .6, .95, .016, (x, y) => { const s = (noise(x, y, 5, 4, 80) - .5) * .12, u = x + s, k = u - floor(u); return noise(k, y, 44, 9, 81) * .42 + noise(k, y, 88, 16, 82) * .22 + noise(k, y, 9, 5, 83) * .36; }],
    ['bone', 2.4, .5, .4, .75, .009, (x, y) => { const w = (noise(x, y, 4, 2, 90) - .5) * .1, k = x + w - floor(x + w); return noise(k, y, 26, 3, 91) * .35 + fbm(x, y, 5, 3, 92) * .4 + ss(0, .04, abs(noise(x, y, 8, 5, 93) - .5)) * .25; }],
    // Rows of linked rings.
    ['mail', 3.1, .85, .6, .5, .01, (x, y) => { const n = 16; let h = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const R = floor(y * n) + j, o = ((R % 2) + 2) % 2 * .5, C = floor(x * n + o) + i, u = x * n + o - C - .5, v = y * n - R - .5, q = abs(hypot(u, v * .85) - .46); h = max(h, sqrt(max(0, 1 - q * q / .034)) * (.72 + .28 * sin(u * 3 + (R & 1 ? 1.6 : -1.6)))); } return h * .9 + noise(x, y, 4, 4, 95) * .1; }],
    ['straw', 1.5, 1, .6, .97, .03, (x, y) => { const s = (noise(x, y, 6, 3, 100) - .5) * .1, k = x + s - floor(x + s), row = y * 4 - floor(y * 4); return noise(k, y, 60, 4, 101) * .4 + noise(k, y, 24, 3, 102) * .25 + ss(0, 1, row) * .35; }],
    // Overlapping slates; y runs down the roof.
    ['slate', 1.2, .9, .5, .85, .03, (x, y) => { const n = 6, r = floor(y * n), v = y * n - r, a = x * 5 + (r % 2) * .5, i = floor(a), u = a - i, id = h2((i + 5) % 5, r, 110), gap = ss(0, .07, min(u, 1 - u)); return (.3 + .45 * v + .2 * id + (u - .5) * (id - .5) * .3) * (.35 + .65 * gap) * ss(1.02, .95, v) + noise(x, y, 40, 30, 111) * .08; }],
    // Armour: beaten flat, with the soft marks of the hand and a few scratches.
    ['plate', 1.5, .42, .2, .4, .008, (x, y) => { const c = cells(x, y, 5, 5, 120), d = min(1, c[0] * 1.15); return d * d * .34 + fbm(x, y, 3, 3, 121) * .5 + ss(0, .03, abs(noise(x, y, 11, 3, 123) - .5)) * .08 + noise(x, y, 60, 60, 124) * .06; }]
  ], ID = {}; KINDS.forEach((k, i) => { ID[k[0]] = i; });
  let made = null;
  function tex() {
    if (made) return made; const D = KINDS.length, data = new Uint8Array(N * N * 4 * D), H = new Float32Array(N * N), B1 = new Float32Array(N * N), B2 = new Float32Array(N * N), W = N - 1;
    KINDS.forEach(([, per, , , , deep, f], d) => {
      let lo = 9, hi = -9; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const h = f((x + .5) / N, (y + .5) / N); H[y * N + x] = h; if (h < lo) lo = h; if (h > hi) hi = h; } const q = 1 / (hi - lo || 1); for (let i = 0; i < H.length; i++) H[i] = (H[i] - lo) * q;
      // Blurred heights, for telling a hollow from a rise.
      const R = 7, n = 2 * R + 1; for (let y = 0; y < N; y++) { let s = 0; for (let k = -R; k <= R; k++) s += H[y * N + (k & W)]; for (let x = 0; x < N; x++) { B1[y * N + x] = s / n; s += H[y * N + (x + R + 1 & W)] - H[y * N + (x - R & W)]; } } for (let x = 0; x < N; x++) { let s = 0; for (let k = -R; k <= R; k++) s += B1[(k & W) * N + x]; for (let y = 0; y < N; y++) { B2[y * N + x] = s / n; s += B1[(y + R + 1 & W) * N + x] - B1[(y - R & W) * N + x]; } }
      const k = deep * per * N / 2; // height step over two texels, as a true slope
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, a = (x + 1) & W, b = (x - 1) & W, u = (y + 1) & W, v = (y - 1) & W, dx = (H[y * N + a] - H[y * N + b]) * k, dy = (H[u * N + x] - H[v * N + x]) * k, o = (d * N * N + i) * 4; data[o] = 127.5 + 127.5 * cl(dx / 2, -1, 1); data[o + 1] = 127.5 + 127.5 * cl(dy / 2, -1, 1); data[o + 2] = H[i] * 255; data[o + 3] = 255 * cl(.5 + (H[i] - B2[i]) * 1.1); }
    });
    const t = new THREE.DataArrayTexture(data, N, N, D); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return made = t;
  }
  const P = KINDS.map(k => new THREE.Vector4(k[1], k[2], k[3], k[4]));
  // For a shader: aQ turns the grain of a piece into the piece itself, aM is its material. Both stay the same all over a triangle.
  const VERT = 'attribute vec4 aQ;attribute float aM;flat varying vec4 vQ;flat varying float vM;', FRAG = `precision highp sampler2DArray;uniform sampler2DArray uRel;uniform vec4 uKind[${KINDS.length}];uniform float uRelief,uTile;flat varying vec4 vQ;flat varying float vM;
    vec3 qrot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
    // The same for hair that carries its own strand coordinates: x across the lock, y along it, in metres.
    vec4 strand(vec2 s,out float tall){vec4 K=uKind[int(vM+.5)];vec4 a=texture(uRel,vec3(s*vec2(4.2,1.15),floor(vM+.5)));tall=a.z;return vec4((a.x-.5)*4.*K.y,(a.y-.5)*K.y,0.,(a.w-.5)*2.*K.z);}
    // xyz: slope of the surface in the piece's own space, w: hollow or rise.
    vec4 relief(vec3 p,vec3 n,out float tall){vec4 K=uKind[int(vM+.5)];float L=floor(vM+.5);p*=K.x*uTile;vec3 w=pow(abs(n),vec3(8.));w/=w.x+w.y+w.z;
      vec4 a=texture(uRel,vec3(p.zy,L)),b=texture(uRel,vec3(p.xz+.37,L)),c=texture(uRel,vec3(p.xy+.61,L));vec2 A=(a.xy-.5)*4.,B=(b.xy-.5)*4.,C=(c.xy-.5)*4.;tall=a.z*w.x+b.z*w.y+c.z*w.z;
      return vec4((vec3(0.,A.y,A.x)*w.x+vec3(B.x,0.,B.y)*w.y+vec3(C.x,C.y,0.)*w.z)*K.y,(a.w*w.x+b.w*w.y+c.w*w.z-.5)*2.*K.z);}`;
  window.RELIEF = { ID, KINDS, tex, P, VERT, FRAG };
})();
