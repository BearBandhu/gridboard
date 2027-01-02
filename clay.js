// The squared clay vocabulary: every form is a plank or a block with chamfered edges, pressed together while soft.
(function () {
  const { form, mesh, clamp } = SCULPT, { abs, max, min, sqrt, hypot, sin, cos, floor } = Math;
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), lerp = (a, b, k) => add(a, sub(b, a), k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = v => hypot(...v), unit = v => { const l = len(v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // Three axes: along a direction, and across it as close to `side` as possible.
  const frame = (dir, side = [1, 0, 0]) => { const Y = unit(dir); let X = sub(side, Y.map(v => v * dot(side, Y))); if (len(X) < .05) X = sub([0, 0, 1], Y.map(v => v * Y[2])); X = unit(X); return [X, Y, cross(X, Y)]; };
  // A tapering plank from a to b. s1, s2: [half width, half depth] at each end. side: where its width points. ch: how much of the corner is left (1 is square). belly: swelling in the middle.
  function plank(a, b, s1, s2 = s1, o = {}) {
    { const D = unit(sub(b, a)), x = o.ext ?? min(min(max(s1[0], s2[0]), max(s1[1], s2[1])) * .45, .012); a = add(a, D, -x); b = add(b, D, x); } // so that joined planks close up
    const d = sub(b, a), L = len(d), [X, Y, Z] = frame(d, o.side), [x0, y0, z0] = a, e = o.e ?? .006, ch = o.ch ?? .8, B = o.belly || 0, [w1, d1] = s1, w2 = s2[0], d2 = s2[1], m = lerp(a, b, .5);
    const pl = { a, b, s1, s2, X, Y, Z, L, ch, B };
    return form((x, y, z) => {
      x -= x0; y -= y0; z -= z0; const s = x * Y[0] + y * Y[1] + z * Y[2], t = clamp(s / L, 0, 1), k = 1 + B * 4 * t * (1 - t), w = (w1 + (w2 - w1) * t) * k, h = (d1 + (d2 - d1) * t) * k, u = abs(x * X[0] + y * X[1] + z * X[2]), v = abs(x * Z[0] + y * Z[1] + z * Z[2]);
      const p = u - w + e, q = v - h + e, r = abs(s - L / 2) - L / 2 + e, P = max(p, 0), Q = max(q, 0), R = max(r, 0); return max(sqrt(P * P + Q * Q + R * R) + min(max(p, q, r), 0) - e, (u + v - (w + h) * ch) * .7071, (r + e + min(w, h) * (ch - 1) * .8 + max(p, q) + e) * .7071);
    }, m, L / 2 + hypot(max(w1, w2), max(d1, d2)) * (1 + B), { t: min(max(w1, w2), max(d1, d2)), k: o.k ?? .006, pl, ...o });
  }
  // A chamfered block around a middle point, turned by Euler angles.
  function block(p, h, rot, o = {}) { const E = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...(rot || [0, 0, 0]))).elements, Y = [E[4], E[5], E[6]]; return plank(add(p, Y, -h[1]), add(p, Y, h[1]), [h[0], h[2]], o.top ? [h[0] * o.top, h[2] * o.top] : [h[0], h[2]], { side: [E[0], E[1], E[2]], ...o }); }
  // A stone: a lump with flat cuts taken off it. h: half sizes; lean: how far its top slides; strata: upright layers, as in split slate.
  function boulder(seed, h, o = {}) {
    let s = seed * 7919 + 13; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, N = [], lean = o.lean || [0, 0]; for (let i = 0; i < 40; i++) rnd();
    for (let i = 0; i < (o.cuts || 15); i++) { const y = rnd() * 1.7 - .6, a = i * 2.4 + rnd() * .8, q = sqrt(max(0, 1 - min(1, y * y))); const n = unit([cos(a) * q, y, sin(a) * q]); N.push([...n, .74 + rnd() * .26]); }
    const m = min(...h); return form((x, y, z) => { const t = y / h[1] * .5 + .5; x -= lean[0] * t; z -= lean[1] * t; const X = x / h[0], Y = y / h[1], Z = z / h[2]; let d = -9; for (const n of N) { const v = X * n[0] + Y * n[1] + Z * n[2] - n[3]; if (v > d) d = v; } if (o.strata) { const f = (x * 1.1 + y * .3 + z * .8) * o.strata, q = f - floor(f); d += .1 * (q < .85 ? q : (1 - q) * 5.67) + .04 * (floor(f) & 1); } return d * m * .8; }, [lean[0] / 2, 0, lean[1] / 2], hypot(...h) * 1.05 + hypot(...lean), { k: .02, t: m, ...o });
  }
  // Faint thumb marks, so that no plane is perfectly flat.
  const thumbs = (a = .0028, f = 1) => (x, y, z) => a * (sin(x * 31 * f + 2 * sin(y * 17 * f)) * sin(y * 27 * f + 2.1 * sin(z * 19 * f)) + .6 * sin(z * 41 * f + x * 13 * f + y * 23 * f));
  const make = (L, res, o) => mesh(L.flat(9).filter(Boolean), res, { many: 1, edge: .55, wobble: thumbs(), ...o });

  // ---------- the surface ----------
  // One tiling picture of brush strokes: red is value, green a finer grain. Everything in the scene is painted with it.
  const strokes = (() => {
    const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }); let s = 99; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; x.fillStyle = '#808080'; x.fillRect(0, 0, n, n); x.lineCap = 'butt';
    for (let i = 0; i < 1500; i++) { const X = rnd() * n, Y = rnd() * n, l = 10 + rnd() * 46 * (1 - i / 1900), a = (rnd() - .5) * 2.6, v = 128 + (rnd() - .5) * 170 | 0; x.strokeStyle = `rgba(${v},${v},${v},.2)`; x.lineWidth = 3 + rnd() * 16 * (1 - i / 1800); for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { x.beginPath(); x.moveTo(X + ox, Y + oy); x.lineTo(X + ox + Math.cos(a) * l, Y + oy + Math.sin(a) * l); x.stroke(); } }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  })();
  // What every surface knows about the air: the backdrop's two colours, where the board ends, the time.
  const air = { uFogA: { value: new THREE.Color() }, uFogB: { value: new THREE.Color() }, uEdge: { value: new THREE.Vector4(1e3, 1e3, 7, 0) }, uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uStroke: { value: strokes }, uRim: { value: new THREE.Color() }, uDot: { value: 2 }, uSight: { value: new THREE.DataTexture(new Uint8Array(4), 1, 1) }, uSeen: { value: new THREE.Vector4(0, 0, 1, 0) } }; // uSight: what the party sees (sight.js). uSeen: its scale, how far the latest change has come, on or off
  // Past the edge of a board the land dissolves into the backdrop, which is worked out from the place on the screen.
  const SKY = `uniform vec3 uFogA,uFogB;uniform vec2 uRes;uniform sampler2D uStroke;
    vec3 skyAt(vec2 u){float d=length((u-vec2(.5,.52))*vec2(.9,1.25));vec3 c=mix(uFogB,uFogA,smoothstep(0.,.75,d));return c*(1.+(texture2D(uStroke,u*vec2(.9,1.3)).r-.5)*.12);}`;
  const FOG = SKY + `
    uniform vec3 uRim;uniform vec4 uEdge;uniform float uTime;varying vec3 vW;varying vec3 vO;float hz=0.;
    uniform sampler2D uSight;uniform vec4 uSeen;
    vec3 dusk(vec3 c,vec3 w){if(uSeen.w<.5)return c;vec4 s=texture2D(uSight,w.xz*uSeen.xy+.5);float v=mix(s.r,s.g,uSeen.z),b=mix(s.b,s.a,uSeen.z);vec3 d=mix(c,vec3(dot(c,vec3(.3,.55,.15))),.6)*vec3(.3,.36,.5);return mix(d*mix(.2,1.,b),c,v);}
    vec3 haze(vec3 c,vec3 w){c=dusk(c,w);float o=length(max(abs(w.xz)-uEdge.xy,0.)),n=texture2D(uStroke,w.xz*.03+uTime*.003).r-.5;float f=smoothstep(.2,uEdge.z,o+n*3.*smoothstep(0.,2.,o));hz=f;return f<.001?c:mix(c,skyAt(gl_FragCoord.xy/uRes),f);}`;
  // Cloth that hangs on a figure (cloth.js): aC says where on its sheet a corner sits (column, row) and whether it is an outer or an inner face. uCloth holds how far each point of the sheet is from its rest, and below that how it has turned.
  const still = Object.assign(new THREE.DataTexture(new Float32Array(4), 1, 1, THREE.RGBAFormat, THREE.FloatType), { needsUpdate: true }), CLOTH = `attribute vec3 aC;uniform sampler2D uCloth;
    vec3 weave(vec2 p,int o){ivec2 c=ivec2(floor(p));vec2 f=p-vec2(c);c.y+=o;return mix(mix(texelFetch(uCloth,c,0).xyz,texelFetch(uCloth,c+ivec2(1,0),0).xyz,f.x),mix(texelFetch(uCloth,c+ivec2(0,1),0).xyz,texelFetch(uCloth,c+ivec2(1,1),0).xyz,f.x),f.y);}
    void hang(inout vec3 p,inout vec3 n){if(aC.z==0.||textureSize(uCloth,0).x<2)return;p+=weave(aC.xy,0);n=normalize(n+aC.z*weave(aC.xy,48));}`;
  // o: scale (size of strokes), amp (their strength), moss (colour on upward faces), bump; relief: strength of the materials' height and normal maps (see relief.js), for meshes that carry aQ and aM; tile: above 1 makes their pattern finer
  function paint(o = {}) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.rough ?? .92, metalness: 0, side: o.side ?? THREE.FrontSide, flatShading: !!o.flat }); if (o.color) m.color.set(o.color);
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, air, { uS: { value: o.scale ?? .55 }, uAmp: { value: o.amp ?? .55 }, uMoss: { value: new THREE.Color(o.moss || '#000') }, uMossK: { value: o.moss ? o.mossK ?? 1 : 0 }, uBump: { value: o.bump ?? .5 } }); const rel = o.relief; if (rel) Object.assign(s.uniforms, { uCloth: o.cloth || { value: still }, uRel: { value: RELIEF.tex() }, uKind: { value: RELIEF.P }, uRelief: { value: rel }, uTile: { value: o.tile || 1 } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying vec3 vO;varying vec3 vN;uniform float uTime;' + (rel ? 'attribute vec2 aS;varying vec2 vS;' + RELIEF.VERT + CLOTH : ''))
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvN=normal;' + (rel ? 'vQ=normalize(aQ);vM=aM;vS=aS;vec3 cP=position;hang(cP,objectNormal);' : ''))
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;' + (rel ? 'transformed=cP;' : '') + (o.sway ? 'float sw=pow(clamp((' + o.sway + '-position.y)/' + o.sway + ',0.,1.),1.3);transformed.z+=sw*(.05*sin(uTime*1.3+position.x*5.)+.03*sin(uTime*2.1+position.y*4.));' : ''))
        .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wP=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwP=instanceMatrix*wP;\n#endif\nvW=(modelMatrix*wP).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vN;uniform float uS,uAmp,uMossK,uBump;uniform vec3 uMoss;' + (rel ? 'varying vec2 vS;' + RELIEF.FRAG + 'uniform mat3 normalMatrix;' : '') + FOG + `
        float str(vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(6.));w/=w.x+w.y+w.z;return texture2D(uStroke,p.zy*uS).r*w.x+texture2D(uStroke,p.xz*uS).r*w.y+texture2D(uStroke,p.xy*uS).r*w.z;}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 oN=normalize(vN);float br=str(vO,oN),b2=${rel ? 'br' : 'str(vO*2.7+3.1,oN)'};float bv=(br-.5)*1.5+(b2-.5)*.7;
          ${rel ? 'vec4 qi=vec4(-vQ.xyz,vQ.w);float tall;vec4 rl=vS.x>1.?strand(vS,tall):relief(qrot(qi,vO),qrot(qi,oN),tall);diffuseColor.rgb*=max(.2,1.+rl.w*uRelief);' : ''}
          diffuseColor.rgb*=1.+uAmp*bv;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*mix(vec3(.86,.96,1.12),vec3(1.12,1.02,.86),clamp(br*1.6-.3,0.,1.)),uAmp);
          if(uMossK>0.){vec3 wn=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz);float mk=smoothstep(.55,.82,wn.y+bv*.35)*uMossK;diffuseColor.rgb=mix(diffuseColor.rgb,uMoss*(1.+bv*.7),mk);}`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>' + (rel ? '\nroughnessFactor=clamp(uKind[int(vM+.5)].w-(tall-.5)*.2,.2,1.);' : ''))
        .replace('#include <normal_fragment_maps>', rel ? `#include <normal_fragment_maps>
          {vec3 g=normalMatrix*qrot(vQ,rl.xyz);normal=normalize(normal-uRelief*(g-normal*dot(g,normal)));}` : `#include <normal_fragment_maps>
          {vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);float h=(br*.7+b2*.3)*uBump*.05/uS;vec3 r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);normal=normalize(max(abs(det),1e-9)*normal-g);}`)
        .replace('#include <opaque_fragment>', (rel ? `
          #if NUM_DIR_LIGHTS > 0
          // Hair shines in a band across its strands.
          if(vS.x>1.){vec3 st=normalize(normalMatrix*qrot(vQ,vec3(rl.x*.35,1.,0.))),hv=normalize(directionalLights[0].direction+normalize(vViewPosition));float sh=dot(st,hv)+(tall-.5)*.5;float lit=dot(reflectedLight.directDiffuse,vec3(.33))/(dot(diffuseColor.rgb,vec3(.33))+.02);outgoingLight+=(diffuseColor.rgb*.8+.03)*lit*pow(max(0.,1.-sh*sh),14.)*.7*smoothstep(-.1,.5,dot(normal,hv));}
          #endif
` : '') + `{vec3 V=normalize(vViewPosition);float rim=pow(1.-clamp(dot(normal,V),0.,1.),3.);outgoingLight+=uRim*rim*(.25+diffuseColor.rgb)*smoothstep(-.2,.9,normal.y);outgoingLight=haze(outgoingLight,vW);}
          #include <opaque_fragment>
          #ifdef OPAQUE
          if(hz>.3)gl_FragColor.a=.5;
          #endif`);
    }; m.customProgramCacheKey = () => 'clay' + (o.sway || '') + (o.relief ? 'relief' : ''); return m;
  }
  // ---------- quick solids for scenery ----------
  // Any convex shape with its edges planed off. The flat sides keep their own light, so each edge turns softly, and the planed edges are paler, as if worn.
  // V: corners, F: sides as lists of corners, b: how much is planed off.
  function solid(V, F, b, wear = 1.3) {
    const C = V.reduce((a, v) => add(a, v, 1 / V.length), [0, 0, 0]), P = [], N = [], K = [], I = [], at = [], put = (p, n, k) => { P.push(...p); N.push(...n); K.push(k); return P.length / 3 - 1; };
    const tri = (a, b, c) => { const p = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], A = p(a), n = cross(sub(p(b), A), sub(p(c), A)); dot(n, sub(A, C)) < 0 ? I.push(a, c, b) : I.push(a, b, c); };
    const nor = F.map(f => { let n = unit(cross(sub(V[f[1]], V[f[0]]), sub(V[f[2]], V[f[0]]))); if (dot(n, sub(V[f[0]], C)) < 0) n = n.map(v => -v); return n; });
    F.forEach((f, q) => { const m = at[q] = new Map(), L = f.map((v, i) => { const a = sub(V[f[(i + 1) % f.length]], V[v]), c = sub(V[f[(i + f.length - 1) % f.length]], V[v]), la = len(a), lc = len(c), u = unit(a), w = unit(c), s = max(.3, len(cross(u, w))), t = min(b / s, la * .42, lc * .42); m.set(v, add(add(V[v], u, t), w, t)); return put(m.get(v), nor[q], 1); }); for (let i = 1; i < L.length - 1; i++) tri(L[0], L[i], L[i + 1]); });
    const edge = new Map(), round = V.map(() => []); F.forEach((f, q) => f.forEach((v, i) => { const w = f[(i + 1) % f.length], k = v < w ? v + ',' + w : w + ',' + v; edge.has(k) ? edge.get(k).push(q) : edge.set(k, [q]); round[v].push(q); }));
    const id = at.map((m, q) => { const o = new Map(); for (const [v, p] of m) o.set(v, put(p, nor[q], wear)); return o; });
    for (const [k, [q, r]] of edge) { if (r === undefined) continue; const [v, w] = k.split(',').map(Number), a = id[q].get(v), c = id[r].get(v), d = id[r].get(w), e = id[q].get(w); tri(a, c, d); tri(a, d, e); }
    round.forEach((L, v) => { if (L.length < 3) return; const o = unit(sub(V[v], C)), [X, , Z] = frame(o), S = L.map(q => [q, sub(at[q].get(v), V[v])]).sort((a, b) => Math.atan2(dot(a[1], Z), dot(a[1], X)) - Math.atan2(dot(b[1], Z), dot(b[1], X))); for (let i = 1; i < S.length - 1; i++) tri(id[S[0][0]].get(v), id[S[i][0]].get(v), id[S[i + 1][0]].get(v)); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('wear', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); return g;
  }
  const kept = new Map(), keep = (k, f) => { let g = kept.get(k); if (!g) kept.set(k, g = f()); return g; }, R3 = v => Math.round(v * 200) / 200;
  let hs = 1; const wob = () => { hs = hs * 16807 % 2147483647; return hs / 2147483647 - .5; };
  // A block with half sizes x, y, z; top: how much narrower it is above. Corners sit a hair out of true.
  const blockGeo = (x, y, z, top = 1, b) => { const m = min(x, y, z); b ??= min(.045, m * .42); return keep('b' + [x, y, z, top, b].map(R3), () => { const j = min(.012, m * .12), V = []; for (const [a, c, d] of [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], [-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]]) { const t = c > 0 ? top : 1; V.push([a * x * t + wob() * j, c * y + wob() * j * .5, d * z * t + wob() * j]); } return solid(V, [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], b); }); };
  // A post with n sides, r1 below and r2 above.
  const postGeo = (r1, r2, h, n = 8) => keep('p' + [r1, r2, h, n].map(R3), () => { const V = [], F = [[], []], q = PI2 / n; r1 = max(r1, .004); r2 = max(r2, r1 * .12, .004); for (const [i, r] of [[0, r1], [1, r2]]) for (let k = 0; k < n; k++) { const a = (k + .5) * q, w = 1 + wob() * .05; V.push([sin(a) * r * w, (i - .5) * h, cos(a) * r * w]); F[i].push(i * n + k); } for (let k = 0; k < n; k++) F.push([k, (k + 1) % n, n + (k + 1) % n, n + k]); return solid(V, F, min(.045, min(r1, r2 * 1.6, h / 2) * .3)); }), PI2 = Math.PI * 2;
  // A lump cut from planes: the sides of a box, its edges and corners, each shaved by a different amount. round: 0 is nearly a box, 1 nearly a ball.
  const lumpGeo = (r, seed = 0, round = .5) => keep('l' + [r, seed, round].map(R3), () => {
    let s = seed * 7919 + 17; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, N = []; for (let i = 0; i < 9; i++) rnd(); for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) { const k = abs(x) + abs(y) + abs(z); if (!k || k === 3 && round < .3) continue; const n = unit([x + (rnd() - .5) * .3, y + (rnd() - .5) * .3, z + (rnd() - .5) * .3]); if (k > 1 && rnd() > .62 + round * .4) continue; N.push([n, r * ((k === 1 ? .86 : k === 2 ? 1.12 - round * .2 : 1.26 - round * .3) + (rnd() - .5) * .16)]); }
    const V = [], F = N.map(() => []); for (let a = 0; a < N.length; a++) for (let b = a + 1; b < N.length; b++) for (let c = b + 1; c < N.length; c++) { const [p, u] = N[a], [q, v] = N[b], [t, w] = N[c], qt = cross(q, t), D = dot(p, qt); if (abs(D) < .04) continue; const o = add(add(qt.map(x => x * u), cross(t, p), v), cross(p, q), w).map(x => x / D); if (N.some(([n, d]) => dot(n, o) > d + 1e-5)) continue; const i = V.push(o) - 1; F[a].push(i); F[b].push(i); F[c].push(i); }
    const G = []; F.forEach((f, i) => { if (f.length < 3) return; const [X, , Z] = frame(N[i][0]), m = f.reduce((a, v) => add(a, V[v], 1 / f.length), [0, 0, 0]); G.push(f.map(v => { const d = sub(V[v], m); return [Math.atan2(dot(d, Z), dot(d, X)), v]; }).sort((a, b) => a[0] - b[0]).map(a => a[1])); }); return solid(V, G, r * .09, 1.16);
  });
  // ---------- the last pass ----------
  // A painter's filter, then the grade: a soft shoulder, muted colour, warm lights and cool darks.
  const GRADE = `uniform float sat,expo;uniform vec3 hi,lo;
    vec3 grade(vec3 x){x=x*expo;x=x*(1.+x/9.)/(1.+x*.82)*1.22;float l=dot(x,vec3(.25,.65,.1));x=mix(vec3(l),x,sat);x=mix(x*mix(lo*2.6+.35,vec3(1.),smoothstep(0.,.32,l)),x*hi*1.06,smoothstep(.2,.9,l));return x;}`;
  const tone = () => ({ sat: { value: .74 }, expo: { value: 1.55 }, hi: { value: new THREE.Color('#f8f1dc') }, lo: { value: new THREE.Color('#3a4140') } });
  // Draws a scene smoothly and grades it. clear: keep what is empty see-through (for portraits, the creator and the die).
  function easel(clear, tones = tone()) {
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: (window.devicePixelRatio || 1) >= 2 ? 2 : 4 }), m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: !!clear, premultipliedAlpha: true, uniforms: { ...tones, c: { value: rt.texture }, px: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D c;uniform vec2 px;${GRADE}
      void main(){vec4 raw=texture2D(c,u);vec3 best=raw.rgb;float bv=1e9;
        for(int q=0;q<4;q++){vec2 o=vec2(q<2?-1.:0.,q==0||q==2?-1.:0.);vec3 m=vec3(0.),s=vec3(0.);for(int i=0;i<4;i++){vec3 t=min(texture2D(c,u+(o+vec2(float(i&1),float(i>>1)))*px*1.25).rgb,vec3(8.));m+=t;s+=t*t;}m*=.25;s=abs(s*.25-m*m);float v=s.r+s.g+s.b;if(v<bv){bv=v;best=m;}}
        vec3 x=mix(raw.rgb,best,${clear ? '.0' : '.5'});${clear ? 'if(raw.a<.004)discard;x=pow(max(grade(x/raw.a),0.),vec3(1./2.2))*raw.a;' : 'x=grade(x);vec2 d=u-.5;x*=1.-dot(d,d)*.45;x=pow(max(x,0.),vec3(1./2.2));x+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)-.5)*.014;'}
        gl_FragColor=vec4(x,${clear ? 'raw.a' : '1.'});}` }); if (clear) Object.assign(m, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    const s = new THREE.Scene(), cam = new THREE.Camera(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q);
    return { rt, tones, size(w, h) { rt.setSize(max(1, floor(w)), max(1, floor(h))); m.uniforms.px.value.set(1 / rt.width, 1 / rt.height); }, draw(R, scene, view, keep) { R.setRenderTarget(rt); if (clear) R.setClearColor(0, 0); R.clear(); R.render(scene, view); R.setRenderTarget(null); if (!keep) R.clear(); R.render(s, cam); }, end() { rt.dispose(); m.dispose(); q.geometry.dispose(); } };
  }
  window.CLAY = { easel, GRADE, tone, solid, blockGeo, postGeo, lumpGeo, strokes, SKY, add, sub, lerp, dot, len, unit, cross, frame, plank, block, boulder, make, paint, air, still, CLOTH, FOG, thumbs };
})();
