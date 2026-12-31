// The character maker: a figure that turns on its base, and everything about it that can be changed. Its class decides which hero's story it lives.
(function () {
  const F = PEOPLE, B = HERO.BASE, C = CLASSES, RULE = window.CAMP || window.QUEST, T = THREE, el = document.getElementById('maker'), $ = s => el.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const NAMES = { human: 'Aldis Marrow,Corin Vale,Teodra Finch,Osric Penn,Wilmot Thorne,Isaura Quill,Bennet Roe,Maud Harrow', elf: 'Aelis Thornmere,Caerin Dusk,Liriel Voss,Thalen Moor,Isenne Fallow,Orin Silverleaf', woodelf: 'Fenna Alderbough,Ruvan Mosswick,Ithil Reedsong,Tamsin Farrow,Corren Greenmantle,Sylva Thornwood', drow: 'Zaress Vael,Ilphar Duskmere,Vierna Sorn,Nyx Umbral,Drazen Velk,Quessa Nightbloom', goblin: 'Nib Mossfoot,Skrat Tinpot,Greta Snaggle,Wick Mudlark,Pip Rattlebone,Zug Candlewax', dwarf: 'Brokk Ironwell,Dagna Coalhand,Torvin Slate,Marda Deepforge,Runa Kettle,Odrin Flint', halfling: 'Tansy Burrows,Milo Thistledown,Perrin Applegate,Nell Butterworth,Corly Tealeaf', gnome: 'Fizz Copperwick,Nim Tinkerfoot,Wrenna Sprocket,Boddy Nackle', halforc: 'Grusha Stonejaw,Karg Redmoor,Ulla Marsh,Thokk Barrow,Shura Broadhand', tiefling: 'Vesper Ash,Mordai Cinder,Kallista Rue,Zeth Ember,Orianna Sable', halfelf: 'Lorien Marsh,Tavish Fairwater,Elia Crane,Joss Silverbrook,Merrin Vane,Cael Hartwood', dragonborn: 'Arjhan Coalscale,Kriva Ashfall,Rhogar Brasswing,Sora Flintclaw,Balasar Vex,Nala Goldthroat' };
  const pick = L => L[Math.random() * L.length | 0], HAIRY = k => F.LOOK[k];
  const OWN = { fighter: 'he', cleric: 'she', rogue: 'he', wizard: 'she', barbarian: 'she', ranger: 'they', paladin: 'she', druid: 'he', warlock: 'they', monk: 'he', bard: 'he', sorcerer: 'she' };
  // Every class on offer.
  const ALL = Object.fromEntries(Object.entries({ ...B, ...C.BASE }).map(([k, v]) => [k, { ...v }])), slot = c => B[c] ? c : C.STORY[c], PATHS = { paladin: ['Your Sacred Oath', 'devotion', 'ancients', 'vengeance'], druid: ['Your Druid Circle', 'land', 'moon'], warlock: ['Your patron', 'fiend', 'fey'] };
  let S = null, tab = 'class', V = null;
  // What the figure on the stand wears: the hero's own things while they are on the way, or what their class starts with.
  const worn = () => S.o.edit && MINIS.worn[S.kind] || OUTFIT.shown(null, S.cls, S.look.race, S.look);
  // A class or people still to be earned: shown with a lock, and a tap says how.
  const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z"/></svg>', held = (w, k) => w === 'cls' && S && S.o.taken && S.o.taken(k), shutd = (w, k) => VAULT.open(w, k) && !held(w, k) ? '' : 'shutd', why = w => S.why && S.why[0] === w ? `<p class="why" role="status">${LOCK}<span>${w === 'cls' ? ALL[S.why[1]].cls : F.RACES[S.why[1]].n}. ${held(...S.why) ? esc(held(...S.why)) + ' plays one already. Everyone at the table needs a class of their own.' : VAULT.how(...S.why)}</span></p>` : '';
  // ---------- the stand ----------
  function stand() {
    const cv = $('canvas'), R = new T.WebGLRenderer({ canvas: cv, antialias: false, alpha: true }), ea = CLAY.easel(true), s = new T.Scene(), c = new T.OrthographicCamera(-1, 1, 1, -1, .1, 30), l = new T.DirectionalLight('#ffe9cc', 4.2), b = new T.DirectionalLight('#9fb8d8', 1.2); l.position.set(-3, 6, 6); b.position.set(4, 3, -5); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); Object.assign(l.shadow.camera, { left: -1.4, right: 1.4, top: 2.2, bottom: -1.2, near: 1, far: 16 }); l.shadow.normalBias = .02; R.autoClear = false; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; s.add(l, b, new T.HemisphereLight('#c9d2d6', '#6a5a4a', 1.5));
    const v = { m: null, az: -.35, spin: true, y: .95, h: 1.2, on: true, last: 0, ids: [], drag: null }; let W = 0, H = 0;
    const loop = t => { if (!v.on) return; v.raf = requestAnimationFrame(loop); const dt = Math.min(.05, (t - v.last) / 1000); v.last = t; draw(dt); };
    function draw(dt) {
      const r = cv.parentNode.getBoundingClientRect(); if (r.width !== W || r.height !== H) { W = r.width; H = r.height; const q = Math.min(2, devicePixelRatio || 1), w = Math.max(2, W * q | 0), t = Math.max(2, H * q | 0); R.setPixelRatio(1); R.setSize(w, t, false); ea.size(w, t); }
      const close = tab === 'face' || tab === 'hair', p = v.m && v.m.userData.head, tall = v.tall || 2.1, ty = close && p ? p : Math.max(.98, tall / 2 - .06), th = close ? .4 : Math.max(1.2, tall / 2 + .14), k = calm ? 1 : 1 - Math.exp(-dt * 8); v.y += (ty - v.y) * k; v.h += (th - v.h) * k; if (v.spin && !v.drag && !calm) v.az += dt * (close || tab === 'pose' ? .0 : .35); if ((close || tab === 'pose') && v.spin && !v.drag) { const a = Math.atan2(Math.sin(v.az + .3), Math.cos(v.az + .3)); v.az -= a * k * .6; }
      const h = Math.max(v.h, v.h * (H / Math.max(1, W)) * .82), top = v.top || 0; c.left = -h * W / H; c.right = h * W / H; c.top = h; c.bottom = -h; c.position.set(0, v.y + 1.6, 8); c.lookAt(0, v.y, 0); c.updateProjectionMatrix(); if (v.m) v.m.rotation.y = v.az; ea.draw(R, s, c);
    }
    cv.onpointerdown = e => { v.drag = e.clientX; v.spin = false; try { cv.setPointerCapture(e.pointerId); } catch { } }; cv.onpointermove = e => { if (v.drag != null) { v.az += (e.clientX - v.drag) * .011; v.drag = e.clientX; } }; cv.onpointerup = cv.onpointercancel = () => { v.drag = null; };
    v.put = fine => { const m = MINIS.mini(S.kind, '#3fe0b8', '#6b5a50', worn(), S.look, fine); m.scale.setScalar(1); for (const x of m.children) x.visible = false; m.userData.head = m.geometry.userData.head; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); v.tall = m.geometry.boundingBox.max.y; const old = v.m; if (old) { s.remove(old); old.material.dispose(); } s.add(v.m = m); };
    v.draw = draw; v.end = () => { v.on = false; cancelAnimationFrame(v.raf); if (v.m) v.m.material.dispose(); ea.end(); R.dispose(); R.forceContextLoss(); }; v.raf = requestAnimationFrame(loop); return v;
  }
  // A rough figure at once, a fine one as soon as the player pauses.
  let t1 = 0, tried = new Map(); const LIMIT = 6;
  function remodel() { const k = JSON.stringify(S.look); V.put(2); clearTimeout(t1); t1 = setTimeout(() => { if (V && JSON.stringify(S.look) === k) V.put(1.3); }, 320); tried.delete(k); tried.set(k, { ...S.look }); for (const [q, l] of tried) { if (tried.size <= LIMIT) break; tried.delete(q); MINIS.forget(l); } }

  // ---------- what can be changed ----------
  const chips = (f, L, now) => `<div class="chips">${L.map(([v, n, x]) => `<button data-f="${f}" data-v="${v}" class="${String(v) === String(now) ? 'in' : ''} ${x || ''}" aria-pressed="${String(v) === String(now)}">${n}</button>`).join('')}</div>`;
  const dots = (f, L, now, n) => `<div class="dots1">${L.map((v, i) => `<button data-f="${f}" data-v="${v}" class="${v === now ? 'in' : ''}" aria-pressed="${v === now}" aria-label="${n} ${i + 1}" style="--c:${v}"></button>`).join('')}</div>`;
  const row = (n, h) => `<div class="fld"><h3>${n}</h3>${h}</div>`, opts = o => Object.entries(o), nth = L => L.map((x, i) => [i, x.n]), has = (L, c) => L.includes(c) ? L : [c, ...L];
  const PAGES = {
    class: () => `<div class="team nine">${Object.keys(ALL).map(k => `<button data-f="kind" data-v="${k}" class="${k === S.cls ? 'in' : ''} ${shutd('cls', k)}" aria-pressed="${k === S.cls}"><img src="${window.PICS[k]}" alt="">${shutd('cls', k) && LOCK}${ALL[k].cls}</button>`).join('')}</div>${why('cls')}<p>${ALL[S.cls].blurb}</p>${window.CAMP && PATHS[S.cls] ? row(PATHS[S.cls][0], chips('path', PATHS[S.cls].slice(1).map(i => [i, C.PATH[i].n]), S.path)) + `<p>${C.PATH[S.path].d}</p>` : PATHS[S.cls] ? `<p class="soft">${{ paladin: 'You swear your Sacred Oath at level 3.', druid: 'You join a Druid Circle at level 2.', warlock: 'You choose your patron as you set out.' }[S.cls]}</p>` : ''}<p class="soft">${S.o.about ? S.o.about(S.kind) : `Your class decides your story. You live the one written for ${B[S.kind].name}, who will not turn up as a companion this time.`}</p>`,
    body: () => { const l = S.look, R = F.RACES[l.race]; return row('People', chips('race', opts(F.RACES).map(([k, r]) => [k, (shutd('race', k) && LOCK) + r.n, shutd('race', k)]), l.race) + why('race')) + (S.v ? `<ul class="tick traits">${C.FOLK[l.race].t.map(t => `<li>${t}</li>`).join('')}</ul><p class="soft">Your people change your scores and give you these traits. Build, height and figure are looks only.</p>` : '<p class="soft">This hero was made before peoples had rules, so this only changes how they look.</p>') + row('Skin', dots('skin', has(R.skins, l.skin), l.skin, 'Skin')) + row('Build', chips('build', nth(F.BUILDS), l.build)) + row('Height', chips('tall', [[0, 'Short'], [1, 'Middling'], [2, 'Tall']], l.tall)) + row('Figure', chips('form', [[0, 'Masculine'], [1, 'Feminine']], l.form)); },
    face: () => { const l = S.look; return row('Face', chips('face', nth(F.FACES), l.face)) + row('Beard', chips('beard', opts(F.BEARDS), l.beard)) + row('Markings', chips('mark', opts(F.MARKN), l.mark)); },
    hair: () => { const l = S.look; return row('Hair', chips('hair', opts(F.HAIRS), l.hair)) + row('Hair colour', dots('hairc', has(F.HAIRC, l.hairc), l.hairc, 'Hair colour')) + (S.o.edit ? '' : row('On your head', chips('hat', opts(F.HATN), l.hat))); },
    clothes: () => { const l = S.look; return row('Main colour', dots('main', has(F.DYES, l.main), l.main, 'Main colour')) + row('Second colour', dots('trim', has([...F.DYES, '#a38243'], l.trim), l.trim, 'Second colour')) + (S.o.edit ? '<p class="soft">Cloaks and headgear are real things. Put them on or take them off on the hero\'s page, under Equipment.</p>' : row('Cloak', chips('cape', [[1, 'Worn'], [0, 'Left at home']], l.cape))) + (S.o.edit ? '' : row('On your head', chips('hat', opts(F.HATN), l.hat))); },
    pose: () => row('How you stand', chips('pose', opts(F.POSES).filter(([k]) => k !== 'shoot' || worn().bow && /bow/.test(worn().bow)).map(([k, p]) => [k, p.n]), F.POSES[S.look.pose] ? S.look.pose : 'ready')) + '<p class="soft">Your miniature stands this way on every board, with whatever weapon you carry.</p>'
  };
  const TABS = { class: 'Class', body: 'Body', face: 'Face', hair: 'Hair', clothes: 'Clothes', pose: 'Pose' };
  function page(keepAt) { const P = $('.opts'), y = P.scrollTop; P.innerHTML = PAGES[tab](); P.scrollTop = keepAt ? y : 0; for (const b of el.querySelectorAll('.tabs button')) { const on = b.dataset.tab === tab; b.classList.toggle('in', on); b.setAttribute('aria-selected', on); } const n = $('#mkname'); n.placeholder = S.hint; for (const b of el.querySelectorAll('.pro button')) { const on = b.dataset.pro === S.pro; b.classList.toggle('in', on); b.setAttribute('aria-pressed', on); } }
  function set(f, v) {
    const l = S.look, L = F.LOOK, w = { kind: 'cls', race: 'race' }[f]; S.why = null; if (w && (!VAULT.open(w, v) || held(w, v))) { S.why = [w, v]; return page(1); } if (f === 'path') S.path = v; else if (f === 'kind') { const old = L[S.cls], now = L[v]; for (const k of ['main', 'trim', 'hat', 'cape']) if (l[k] === old[k]) l[k] = now[k]; if (!S.touched) S.look = { ...now }; S.cls = v; S.kind = slot(v); S.path = PATHS[v] && PATHS[v][1]; if (S.cls !== S.kind) S.look.as = v; else delete S.look.as; }
    else { S.touched = 1; l[f] = /^\d+$/.test(v) ? +v : v; if (f === 'race') { const s = F.RACES[v].skins; if (!s.includes(l.skin)) l.skin = s[1]; } } if (f === 'race' || f === 'kind') S.hint = pick(NAMES[S.look.race].split(','));
    remodel(); page(1);
  }
  function chance() {
    const r = pick(Object.keys(F.RACES).filter(k => VAULT.open('race', k))), form = Math.random() < .5 ? 1 : 0, two = [pick(F.DYES), pick([...F.DYES, '#a38243'])], old = !form && Math.random() < .6; S.touched = 1; const as = S.look.as; if (two[0] === two[1]) two[1] = '#a38243';
    S.look = { race: r, form, build: Math.random() * F.BUILDS.length | 0, tall: Math.random() * 3 | 0, face: Math.random() * F.FACES.length | 0, skin: pick(F.RACES[r].skins), hair: pick(Object.keys(F.HAIRS)), hairc: pick(r === 'tiefling' || Math.random() < .15 ? F.HAIRC : r === 'drow' ? ['#e6e2da', '#d8d0bf', '#8d8a84'] : F.HAIRC.slice(0, 9)), beard: old || r === 'dwarf' && !form ? pick(Object.keys(F.BEARDS)) : 'none', mark: Math.random() < .4 ? pick(Object.keys(F.MARKN)) : 'none', hat: Math.random() < .5 ? 'none' : pick(Object.keys(F.HATN)), main: two[0], trim: two[1], cape: Math.random() < .7 ? 1 : 0, pose: pick(Object.keys(F.POSES)), ...(as && { as }) };
    S.hint = pick(NAMES[r].split(',')); $('#mkname').value = ''; S.why = null; remodel(); page(1);
  }
  function check() { const v = $('#mkname').value.trim().replace(/\s+/g, ' '), ok = !v || RULE.NAME.test(v); $('.warn').hidden = ok; $('#mkname').setAttribute('aria-invalid', !ok); return ok && (v || S.hint); }

  // o: {kind, last: what was made before, back(kind), done(me), go: the last button, about(kind): what the class page says, edit: change a hero who is already on the way, whose class stays}
  function open(o) {
    const m = RULE.mine(o.last, o.last && o.last.kind) && (o.edit || (o.last = { ...o.last, new1: 1 })) ? o.last : o.edit ? { new1: 1, kind: o.kind, name: B[o.kind].name, pro: OWN[o.kind], look: F.LOOK[o.kind] } : null, cls = m && m.cls || o.cls || o.kind, kind = slot(cls); S = { o, kind, cls, path: PATHS[cls] && (m && m.path || PATHS[cls][1]), v: m && !m.new1 && m.v !== 2 ? 0 : 2, look: { ...F.LOOK[cls], ...(m && F.RACES[m.look.race] ? m.look : {}), ...(cls !== kind && { as: cls }) }, touched: !!m, pro: m ? m.pro : 'they', hint: '' }; S.hint = pick(NAMES[S.look.race].split(',')); tab = o.edit ? 'body' : 'class'; tried = new Map();
    el.innerHTML = `<div class="mkview"><canvas aria-label="Your character. Drag to turn it."></canvas><button class="ico mkback" data-mk="back" aria-label="Back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><button class="btn slim mkdice" data-mk="chance">Surprise me</button></div>
      <div class="mkside"><div class="mkname"><input id="mkname" maxlength="24" autocomplete="off" spellcheck="false" enterkeyhint="done" aria-label="Name" value="${m ? esc(m.name) : ''}"><div class="pro" role="group" aria-label="Pronouns">${['she', 'he', 'they'].map(p => `<button data-pro="${p}">${p}</button>`).join('')}</div></div><p class="warn" hidden>Use letters, spaces, hyphens and apostrophes, starting with a letter.</p>
      <div class="tabs" role="tablist">${Object.entries(TABS).filter(([k]) => !(o.edit && k === 'class')).map(([k, n]) => `<button role="tab" data-tab="${k}">${n}</button>`).join('')}</div><div class="opts"></div><button class="btn go" data-mk="done">${o.go || 'Begin the story'}</button></div>`;
    el.hidden = false; V = stand(); page(); remodel(); $('#mkname').oninput = check; $('.mkback').focus({ preventScroll: true });
  }
  function shut() { clearTimeout(t1); V.end(); V = null; el.hidden = true; el.innerHTML = ''; for (const l of tried.values()) MINIS.forget(l); }
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !S) return; SFX.play('tap'); const d = b.dataset;
    if (d.tab) { tab = d.tab; if (['face', 'hair', 'pose'].includes(tab)) V.spin = true; page(); } else if (d.pro) { S.pro = d.pro; page(1); } else if (d.f) { const k = `[data-f="${d.f}"][data-v="${d.v}"]`; set(d.f, d.v); const n = $(k); if (n) n.focus({ preventScroll: true }); }
    else if (d.mk === 'chance') chance(); else if (d.mk === 'back') { shut(); S.o.back(S.cls); } else if (d.mk === 'done') { const name = check(); if (!name) return $('#mkname').focus(); const me = { kind: S.kind, name, race: F.RACES[S.look.race].n, pro: S.pro, look: S.look, ...(S.v && { v: 2 }), ...(S.cls !== S.kind && { cls: S.cls }), ...(window.CAMP && S.path && { path: S.path }) }; shut(); S.o.done(me); }
  });
  // Typing a name must not steer the board behind it.
  el.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { shut(); S.o.back(S.cls); } if (e.key === 'Enter' && e.target.id === 'mkname') e.target.blur(); });
  // Everyone the player has made or changed: the hero they set out with and those who joined. Sets how they look on the board and gives back all portraits.
  const shots = {}, all = J => J ? [J.me, ...Object.values(J.made || {})].filter(Boolean) : [];
  // What each hero has on goes to MINIS.worn, so every figure of them is dressed the same, and a portrait is drawn again whenever that changes.
  const std = {}, KEEP = 30; let before = {};
  function dress(J) {
    const L = all(J).map(m => ({ kind: m.kind, look: m.look })), key = m => m.kind + JSON.stringify(m.look), was = MINIS.own, now = L.map(key), P = { ...window.PICS }; MINIS.own = L; for (const m of was) if (!now.includes(key(m))) MINIS.forget(m.look);
    const worn = MINIS.worn = J ? Object.fromEntries(Object.keys(J.heroes).filter(k => B[k]).map(k => [k, RULE.sheet(J, k).wear])) : {};
    for (const k of new Set([...Object.keys(worn), ...L.map(m => m.kind)])) {
      const m = L.find(m => m.kind === k), w = worn[k] && JSON.stringify(worn[k]); if (w && before[k] !== w) { if (before[k]) { STAGE.redress(k); MINIS.prune(k, worn[k]); } before[k] = w; } if (!m && w === (std[k] ||= JSON.stringify(OUTFIT.shown(null, k, F.LOOK[k].race, F.LOOK[k])))) continue;
      const id = (m ? key(m) : k) + w, s = shots[id] || STAGE.portraits([k]); delete shots[id]; Object.assign(P, shots[id] = s);
    }
    const ids = Object.keys(shots); for (const i of ids.slice(0, Math.max(0, ids.length - KEEP))) delete shots[i]; return P;
  }
  // Changes a hero who is on the way, all but the class. done runs once it is saved in J.
  function edit(J, k, done) {
    open({ kind: k, last: RULE.made(J, k), edit: 1, go: 'Save', back() { }, done: me => { if (k === J.lead) J.me = me; else (J.made ||= {})[k] = me; done(me); STAGE.redress(k); } });
  }
  window.MAKER = { open, edit, dress, all, get on() { return !el.hidden; }, get V() { return V; }, get S() { return S; } };
})();
