// Growing things: thin blades of grass and leaf, and the wind that moves them. The foot of every blade has exactly the colour of the ground it stands in.
(function () {
  const T = THREE, { air, FOG } = CLAY, shared = { cH: { value: 1 }, uWide: { value: 1 }, uWind: { value: new T.Vector3(.86, .5, 1) } }, SEE = 16, see = { uSee: { value: Array.from({ length: SEE }, () => new T.Vector3(0, -99, 0)) }, uEye: { value: new T.Vector3(0, 1, 0) }, uThin: { value: 0 } };
  // What the ground looks like at a spot, brushwork and paving included. Shared by the ground and by the foot of every blade.
  // c: its clay, k: how far it is paved, uPat: the pattern of open ground and of paving (0 none, 1 cracks, 2 slabs, 3 cobbles).
  const SOIL = `uniform vec2 uPat;
    float h2(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
    vec2 slab(vec2 p,vec2 s,float g){float r=floor(p.y/s.y);p.x+=h2(vec2(r,3.))*s.x;vec2 i=vec2(floor(p.x/s.x),r),f=p-i*s;float w=h2(i+7.)*.0;vec2 e=min(f,s-f);float d=min(e.x,e.y)+w;return vec2(smoothstep(g*.4,g*1.5,d),h2(i));}
    vec3 pattern(vec2 p,vec3 c,float n){vec2 q=p+(texture2D(uStroke,p*.13).rg-.5)*.34;float s=texture2D(uStroke,p*.4).r;
      if(n<.5)return c;if(n<1.5){float a=abs(texture2D(uStroke,p*.045+.37).r-.5),b=abs(texture2D(uStroke,p.yx*.1+.11).r-.5);return c*(1.-.34*smoothstep(.022,.004,a)-.26*smoothstep(.016,.003,b));}
      vec2 k=n<2.5?slab(q,vec2(1.75,1.2),.05):slab(q,vec2(.62,.42),.045);return c*mix(.52,.88+.26*k.y+(s-.5)*.2,k.x);}
    vec3 soil(vec2 p,vec3 c,float k){float a=texture2D(uStroke,p*.24).r,b=texture2D(uStroke,(p*2.7+3.1)*.24).r,l=texture2D(uStroke,p*.07).r-.5;c*=1.+.5*((a-.5)*1.5+(b-.5)*.7)+l*.5;c=mix(c,c*mix(vec3(.86,.96,1.12),vec3(1.12,1.02,.86),clamp(a*1.6-.3,0.,1.)),.5);
      return pattern(p,c,k>.5?uPat.y:uPat.x);}`;
  // The wind: uWind is its direction and its strength. Gusts cross the board in waves; gust() says how hard it blows at a spot, 0 to 1. The sound follows the same waves (wind.js).
  const WIND = `uniform vec3 uWind;
    float gust(vec2 p){float a=dot(p,uWind.xy),b=dot(p,vec2(-uWind.y,uWind.x));float g=.5+.5*sin(a*.24-uTime*.95+2.+1.3*sin(uTime*.21)+1.1*sin(b*.19+uTime*.13));return .1+.9*g*g*(.65+.35*sin(uTime*.31+b*.08));}`;
  const gust = (x, z) => { const [u, v] = shared.uWind.value.toArray(), t = air.uTime.value, a = x * u + z * v, b = z * u - x * v, g = .5 + .5 * Math.sin(a * .24 - t * .95 + 2 + 1.3 * Math.sin(t * .21) + 1.1 * Math.sin(b * .19 + t * .13)); return .1 + .9 * g * g * (.65 + .35 * Math.sin(t * .31 + b * .08)); };
  // blades: [x, y, z, height, lean direction, lean, chance, r, g, b, nx, ny, nz]
  const tuft = new Float32Array([-.5, 0, 0, .5, 0, 0, -.38, .5, 0, .38, .5, 0, 0, 1, 0]);
  function grass(blades, tip, uPat) {
    const L = blades.length, g = new T.InstancedBufferGeometry(), A = new Float32Array(L * 4), B = new Float32Array(L * 3), C = new Float32Array(L * 3), N = new Float32Array(L * 3); g.setAttribute('position', new T.BufferAttribute(tuft, 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
    blades.forEach((b, i) => { A.set([b[0], b[1], b[2], b[3]], i * 4); B.set([b[4], b[5], b[6]], i * 3); C.set([b[7], b[8], b[9]], i * 3); N.set([b[10], b[11], b[12]], i * 3); }); for (const [k, a, n] of [['i1', A, 4], ['i2', B, 3], ['i3', C, 3], ['i4', N, 3]]) g.setAttribute(k, new T.InstancedBufferAttribute(a, n)); g.instanceCount = L;
    const m = new T.MeshStandardMaterial({ roughness: .92, side: T.DoubleSide }); m.customProgramCacheKey = () => 'grass'; m.onBeforeCompile = s => {
      Object.assign(s.uniforms, air, shared, { uPat, uTip: { value: tip } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 i1;attribute vec3 i2,i3,i4;varying vec3 vW,vO,vK,vR;varying float vT,vS,vG;uniform float uTime,cH,uWide;' + WIND).replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(i4+vec3(cos(i2.x),0.,sin(i2.x))*.25*position.y);')
        .replace('#include <begin_vertex>', `float t=position.y,H=i1.w*cH;vG=gust(i1.xz)*uWind.z;vec3 R=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));float w=(.044+.026*i2.z)*uWide;vec2 ln=vec2(cos(i2.x),sin(i2.x))*i2.y*H*t*t+vec2(.09,.05)*t*t*(sin(uTime*1.2+i1.x*.7+i1.z*.4)+.5*sin(uTime*2.3+i1.x*2.))*H*1.2+uWind.xy*t*t*H*vG*(.55+.16*sin(uTime*5.+i1.x*3.+i1.z*2.));vec3 transformed=i1.xyz+R*position.x*w*(1.-t*.5)+vec3(ln.x,t*H*(1.-.25*i2.y-.14*t*vG),ln.y);vW=transformed;vO=transformed;vT=t;vS=i2.z;vK=i3;vR=i1.xyz;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vT,vS,vG;varying vec3 vK,vR;uniform vec3 uTip;' + FOG + SOIL).replace('#include <color_fragment>', 'vec3 rt0=soil(vR.xz,vK,0.);diffuseColor.rgb=mix(rt0,mix(uTip*1.2,rt0*1.3,vS*.55)*(.86+.3*vS),smoothstep(.15,1.,vT)*.85)*(1.+.22*vG*vT);').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
        .replace('#include <opaque_fragment>', '{float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);outgoingLight+=uRim*rim*(.25+diffuseColor.rgb)*smoothstep(-.2,.9,normal.y);outgoingLight=haze(outgoingLight,vW);}\n#include <opaque_fragment>').replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a=.5;');
    };
    const q = new T.Mesh(g, m); q.frustumCulled = false; q.receiveShadow = true; return q;
  }
  // The ground itself. Its mesh carries colour and `pave`.
  function ground(geo, uPat) {
    const m = CLAY.paint({ scale: .24, amp: .5, bump: .6 }), own = m.onBeforeCompile; m.customProgramCacheKey = () => 'ground';
    m.onBeforeCompile = s => { own(s); s.uniforms.uPat = uPat; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float pave;varying float vPave;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPave=pave;'); s.fragmentShader = s.fragmentShader.replace('float str(vec3 p', 'varying float vPave;' + SOIL + 'float str(vec3 p').replace('#include <color_fragment>', 'diffuseColor.rgb=soil(vW.xz,vColor.rgb,vPave);\nfloat br=texture2D(uStroke,vW.xz*uS).r,b2=texture2D(uStroke,(vW.xz*2.7+3.1)*uS).r,bv=(br-.5)*1.5+(b2-.5)*.7;').replace(/vec3 oN=normalize\(vN\)[^]*?uAmp\);/, ''); };
    const q = new T.Mesh(geo, m); q.receiveShadow = q.castShadow = true; return q;
  }
  // Water: flat strokes, darker where it is deep, and pale along the bank. Its mesh carries `depth`.
  // hot: how much light it gives off itself, for lava.
  function water(geo, [a, b, o], still, hot) {
    const m = CLAY.paint({ scale: .2, amp: 0, bump: .35, rough: .5 }), own = m.onBeforeCompile; m.vertexColors = false; m.transparent = true; m.depthWrite = false; Object.assign(m, { blending: T.CustomBlending, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }); m.customProgramCacheKey = () => 'water' + still + !!hot;
    m.onBeforeCompile = s => { own(s); Object.assign(s.uniforms, { uWat: { value: new T.Color(a) }, uWat2: { value: new T.Color(b) }, uOp: { value: o } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float depth;varying float vD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD=depth;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vD;uniform vec3 uWat,uWat2;uniform float uOp;').replace('#include <color_fragment>', `float t1=texture2D(uStroke,vW.xz*vec2(.16,.07)+vec2(0.,uTime*.012)).r,t2=texture2D(uStroke,vW.xz*vec2(.34,.13)-vec2(uTime*.004,-uTime*.02)).r,wv=t1*.6+t2*.4;
        diffuseColor.rgb=mix(uWat,uWat2,smoothstep(.52,.68,wv)*.6);float ed=smoothstep(.1,.0,vD+(t2-.5)*.14);diffuseColor.rgb=mix(diffuseColor.rgb,uWat2*1.2,ed*.6);diffuseColor.a=smoothstep(-.02,.03,vD)*mix(.62,uOp,smoothstep(.02,.22,vD));` + (hot ? 'diffuseColor.a=smoothstep(-.02,.03,vD);' : '')); if (hot) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.8;diffuseColor.rgb*=.2;'); };
    const q = new T.Mesh(geo, m); q.receiveShadow = true; return q;
  }
  // Leaves: flat blades like the grass, each turned to face the eye. What is asked for:
  // a clump {p, n, c, w, h}: leaves that cover a patch of w by h; needle: narrow ones that hang; heart: the dark inside of a crown;
  // or one blade {p, n, c, d: where it points, L: its length, W: its width}. up: how high it hangs, for the wind.
  const leafS = new Float32Array([-.16, 0, 0, .16, 0, 0, -.5, .42, 0, .5, .42, 0, 0, 1, 0]);
  const LEAF = `float t=position.y;vec3 D=i2.xyz,V=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);float gs=gust(i1.xz)*uWind.z,sd=i5.x;
    vec3 sw=vec3(uWind.x,0.,uWind.y)*(gs*.75+.12*sin(uTime*1.1+i1.x*.6+i1.z*.5))*min(.16,i5.y*.045)*min(1.,uWind.z+.3);
    vec3 fl=(vec3(uWind.x,-.25,uWind.y)*gs*(.32+.2*sin(uTime*6.+sd*40.))+vec3(.05,.04,-.05)*sin(uTime*1.7+sd*30.+i1.x))*t*t*i1.w;
    vec3 C=D*t*i1.w-vec3(0.,1.,0.)*t*t*i1.w*i5.z,S=cross(D,V)+(fract(vec3(sd*7.3,sd*13.7,sd*29.1))-.5)*.5;S/=max(length(S),.001);vec3 transformed=i1.xyz+C+S*position.x*i2.w+fl+sw;`;
  const HEAD = 'attribute vec4 i1,i2;attribute vec3 i3,i4,i5;uniform float uTime;' + WIND;
  // A crown opens up, in a fine checker, in front of the figures in uSee. While a choice is being made (uThin) it does so all over, to show the hexes behind it.
  function leafy() {
    const m = new T.MeshStandardMaterial({ roughness: .9, side: T.DoubleSide }); m.customProgramCacheKey = () => 'leaves'; m.onBeforeCompile = s => {
      Object.assign(s.uniforms, air, shared, see); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vO,vK;varying float vT,vS,vG;' + HEAD).replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(i4+(fract(vec3(i5.x*17.,i5.x*31.,i5.x*47.))-.5)*.5);').replace('#include <begin_vertex>', LEAF + 'vW=transformed;vO=transformed;vT=t;vS=sd;vK=i3;vG=gs;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vT,vS,vG;varying vec3 vK;uniform vec3 uSee[${SEE}],uEye;uniform float uThin,uDot;` + FOG).replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      {float o=uThin*.5;for(int i=0;i<${SEE};i++){vec3 d=vW-uSee[i];float t=dot(d,uEye);if(t>.2)o=max(o,1.25-.75*length(d-uEye*t));}
      vec2 q=mod(floor(gl_FragCoord.xy/uDot),2.);float k=q.x==q.y?(q.x<.5?.2:.45):(q.x<.5?.7:.95);if(o>k)discard;}`)
        .replace('#include <color_fragment>', 'diffuseColor.rgb=vK*mix(.62,1.12+.2*vS,smoothstep(0.,.9,vT))*mix(vec3(.94,1.,1.06),vec3(1.1,1.03,.84),vS)*(1.+.16*vG*vT);').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
        .replace('#include <opaque_fragment>', '{float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);outgoingLight+=uRim*rim*(.25+diffuseColor.rgb)*smoothstep(-.2,.9,normal.y);outgoingLight=haze(outgoingLight,vW);}\n#include <opaque_fragment>').replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a=.5;'); };
    return m;
  }
  function shade() { const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); m.customProgramCacheKey = () => 'leafshade'; m.onBeforeCompile = s => { Object.assign(s.uniforms, { uTime: air.uTime, uWind: shared.uWind }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <begin_vertex>', LEAF); }; return m; }
  function leaves(list) {
    let sd = 7; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647, A = [], B = [], C = [], N = [], E = [], n = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3(), d = new T.Vector3();
    let who = -1; const own = [], put = (p, L, D, W, c, m, up, sag) => { own.push(who); A.push(p.x, p.y, p.z, L); B.push(D.x, D.y, D.z, W); C.push(c.r, c.g, c.b); N.push(m.x, m.y, m.z); E.push(r(), Math.max(0, up || 0), sag); }, p = new T.Vector3();
    for (const l of list) {
      who = l.at ?? -1; n.set(...(l.n || [0, 1, 0])).normalize(); p.set(...l.p);
      if (l.d) { put(p, l.L, d.set(...l.d).normalize(), l.W, l.c, n, l.up, l.sag || 0); continue; }
      if (l.heart) { for (let i = 0; i < 7; i++) { const y = i > 4 ? (i - 5.5) * 2 : 0; d.set(y ? .1 : Math.cos(i * 1.257), y, y ? 0 : Math.sin(i * 1.257)).normalize(); put(v.copy(p).addScaledVector(d, -l.w * .3), y ? l.h * .85 : l.w * .95, d, l.w * .8, l.c, d, l.up, 0); } continue; }
      u.set(n.z, 0, -n.x); if (u.lengthSq() < .01) u.set(1, 0, 0); u.normalize(); v.crossVectors(n, u); const k = l.w > .6 ? 10 : l.w > .3 ? 6 : 3;
      for (let i = 0; i < k; i++) { const a = i * 2.4 + r(), q = Math.sqrt((i + .5) / k) * .55, x = Math.cos(a) * q, y = Math.sin(a) * q, L = l.h * (l.needle ? .85 : .62) * (.7 + r() * .6); d.copy(n).multiplyScalar(l.needle ? .8 : .55).addScaledVector(u, x * 1.3 + (r() - .5) * .5).addScaledVector(v, y * 1.3 + (r() - .5) * .5); if (l.needle) d.y -= .75; d.normalize();
        const at = p.clone().addScaledVector(u, x * l.w).addScaledVector(v, y * l.h).addScaledVector(n, -.12 * l.w); put(at, L, d, L * (l.needle ? .24 : .38), l.c, n, l.up, l.needle ? .12 : .18); }
    }
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(leafS, 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]); for (const [k, a, w] of [['i1', A, 4], ['i2', B, 4], ['i3', C, 3], ['i4', N, 3], ['i5', E, 3]]) g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(a), w)); g.instanceCount = A.length / 4;
    const m = new T.Mesh(g, leafy()); m.customDepthMaterial = shade(); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.own = own; return m; // own: the hex each blade belongs to
  }
  // Takes the leaves of everything inside o, where it stands, over into `list`.
  function gather(o, list) {
    o.updateMatrixWorld(true); const v = new T.Vector3(), q = new T.Quaternion(), s = new T.Vector3(), b = new T.Vector3(), foot = o.getWorldPosition(new T.Vector3()).y;
    o.traverse(m => { const L = m.userData.leaves; if (!L) return; m.matrixWorld.decompose(b, q, s); const k = Math.cbrt(Math.abs(s.x * s.y * s.z)); for (const l of L) { const p = v.set(...l.p).applyMatrix4(m.matrixWorld).toArray(), e = { ...l, p, n: v.set(...(l.n || [0, 1, 0])).applyQuaternion(q).toArray(), up: p[1] - foot }; if (l.d) { e.d = v.set(...l.d).applyQuaternion(q).toArray(); e.L = l.L * k; e.W = l.W * k; } else { e.w = l.w * k; e.h = l.h * k; } list.push(e); } });
  }
  // What the wind carries: a few pale streaks that curl as they pass, and loose leaves (or snow) in colour `leaf`. X, Z: half the size of the board.
  const veil = { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
  const START = `float h1(float n){return fract(sin(n*91.17)*4373.13);}
    vec2 from(float n){vec2 r=vec2(h1(n),h1(n+3.7))*2.-1.;return r*uHalf-uWind.xy*9.;}`;
  function breeze(X, Z, force, leaf) {
    const g = new T.Group(), half = { value: new T.Vector2(X, Z) }, uni = { uTime: air.uTime, uWind: shared.uWind, uHalf: half }, area = X * Z / 130, many = (geo, n) => { const q = new T.InstancedBufferGeometry(); q.setAttribute('position', geo.attributes.position); q.setIndex(geo.index); q.setAttribute('id', new T.InstancedBufferAttribute(new Float32Array(n).map((_, i) => i + 1), 1)); q.instanceCount = n; return q; };
    const strip = new T.PlaneGeometry(1, 1, 40, 1), n = Math.round(Math.min(14, 3 + 3 * area) * Math.min(1.2, force));
    const m = new T.ShaderMaterial({ ...veil, uniforms: uni, vertexShader: `attribute float id;uniform float uTime;uniform vec3 uWind;uniform vec2 uHalf;varying float vA;${START}
      vec3 way(float u,vec2 o,float n){vec2 P=vec2(-uWind.y,uWind.x);float q0=.4+.2*h1(n+5.),q=smoothstep(q0,q0+.3,u)*6.2832,c=.5+.35*h1(n+8.);vec2 p=o+uWind.xy*(u*19.-sin(q)*c*1.5)+P*(sin(u*7.+n)*.55);return vec3(p.x,1.5+h1(n+1.)*2.6+.3*sin(u*8.+n*2.)+(1.-cos(q))*c,p.y);}
      void main(){float s=position.x+.5,k=uTime/(5.5+2.5*h1(id))+h1(id+2.),c=floor(k),n=id*7.+c*3.1;k-=c;vec2 o=from(n);float u=k*1.42-(1.-s)*.42;vec3 p=way(u,o,n),d=normalize(way(u+.01,o,n)-p),V=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);vec3 S=normalize(cross(d,V)+1e-4);
        float w=sin(3.1416*s)*smoothstep(0.,.2,k)*smoothstep(1.,.75,k);vA=w*step(.35,h1(n+9.));gl_Position=projectionMatrix*viewMatrix*vec4(p+S*position.y*.085*w,1.);}`, fragmentShader: 'varying float vA;void main(){if(vA<.01)discard;gl_FragColor=vec4(vec3(1.,1.,.95),vA*.42);}' });
    const add = q => { q.frustumCulled = false; q.renderOrder = 4; g.add(q); }; add(new T.Mesh(many(strip, n), m));
    if (leaf) { const L = new T.BufferGeometry(); L.setAttribute('position', new T.BufferAttribute(leafS, 3)); L.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
      add(new T.Mesh(many(L, Math.round(Math.min(40, 6 + 9 * area))), new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...uni, uC: { value: new T.Color(leaf) } }, vertexShader: `attribute float id;uniform float uTime;uniform vec3 uWind;uniform vec2 uHalf;varying float vL;${START}
        void main(){float k=uTime/(9.+6.*h1(id+4.))+h1(id+6.),c=floor(k),n=id*5.+c*2.3;k-=c;vec2 o=from(n)+uWind.xy*(k*15.+.7*sin(k*17.+n));float a=uTime*(1.6+h1(n)*1.4)+n,b=uTime*2.1+n*3.;vec3 X=vec3(cos(a),sin(b)*.6,sin(a)),Y=normalize(vec3(-sin(a)*.6,cos(b),cos(a)*.6));vec3 p=vec3(o.x,.12+(1.-k)*(2.2+2.*h1(n+1.))+.3*sin(k*23.+n),o.y)+(X*position.x*.13+Y*(position.y-.5)*.22)*smoothstep(0.,.08,k)*smoothstep(1.,.93,k);vL=.75+.35*abs(sin(b));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: 'uniform vec3 uC;varying float vL;void main(){gl_FragColor=vec4(uC*vL,.5);}' }))); }
    return g;
  }
  // How hard it blows in each place; none under a roof or below ground.
  const FORCE = [[/cave|gut|iron|tavern|crypt|forge|warrens|dungeon/, 0], [/pass|roost|hill/, 1.35], [/arena|maze|fort/, .75]], force = th => (FORCE.find(f => f[0].test(th)) || [0, 1])[1];
  window.CARDS = { grass, ground, water, leaves, gather, breeze, gust, force, shared, see };
})();
