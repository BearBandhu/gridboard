// The map of an adventure: which stops can be tapped, which way is lit, and how the view follows. The clay country itself is built in land.js; the rules are in venture.js.
(function () {
  const V = VENTURE, el = document.createElement('div'), top = document.createElement('div'); el.id = 'chart'; el.hidden = true; el.setAttribute('aria-label', 'Map of the adventure'); top.id = 'marks'; top.hidden = true; top.setAttribute('aria-hidden', 'true'); document.getElementById('app').before(el, top);
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, PITCH = .86, HEAD = 330;
  // Line icons, on the same grid as the rest of the game's.
  const ICON = {
    fight: 'M4 4l12 12M20 4L8 16M4 4h3M4 4v3M20 4h-3M20 4v3M6 13l5 5M18 13l-5 5M8.5 15.5L5 19M15.5 15.5L19 19',
    hard: 'M12 4c-4.4 0-7 2.8-7 6.4 0 2.3 1 3.9 2.5 4.9V18h9v-2.700c1.500-1 2.500-2.600 2.500-4.900C19 6.800 16.400 4 12 4zM9.200 9.300v2.200M14.800 9.300v2.200M10.500 18v2.500M13.500 18v2.500M12 13v1.500',
    dungeon: 'M5 21V11a7 7 0 0 1 14 0v10M3 21h18M9 21V6M15 21V6M12 21V4M5 12h14M5 17h14',
    ruin: 'M3 21h18M5 21V7M9 21V7M4 7h6M4 4.500h5M15 21v-8M19 21v-6M14 13l2-1.500 1 1.500M18 15l1.500-1.500.500 1.500M12 21l-1-3',
    // what goes on in the world: a war, a sickness, a summoning, and what people say
    war: 'M6 21V3M6 4h7l-2 2.500 2 2.500H6M18 21V3M18 11h-7l2 2.500-2 2.500h7M3 21h18', plague: 'M6 19V10a6 6 0 0 1 12 0v9M3.500 19h17M12 8v7M9.500 10.500h5M3.500 21.500h17', rite: 'M9 21v-9h6v9M7 21h10M12 12v-2M12 10c-2-1.500-2-3.500 0-6.500 2 3 2 5 0 6.500M4 21v-5M20 21v-5M4 14v-1.500M20 14v-1.500', rumour: 'M4 5h16v11h-9l-4 4v-4H4zM10 9a2 2 0 1 1 2.800 1.800c-.6.3-.8.600-.8 1.200M12 13.800h.1',
    mind: 'M12 3.500c-3.200 0-5 2.400-5 5.500 0 4-1 6-2.500 7.500h15C18 15 17 13 17 9c0-3.100-1.800-5.500-5-5.500zM12 3.500V2M9 20h6M4 4l16 17',
    fort: 'M4 21V6h3v2h2.500V6h5v2H17V6h3v15zM10 21v-5a2 2 0 0 1 4 0v5M12 6V2l4 1.500L12 5M7 12h.1M17 12h.1',
    event: 'M8.500 8.500a3.500 3.500 0 1 1 5.200 3.100c-1.200.7-1.700 1.400-1.700 2.900M12 18.500h.1',
    camp: 'M12 5L4 19h16zM12 5l-1.200-2M12 5l1.200-2M12 11l-3 8M12 11l3 8M2.500 19h19',
    shop: 'M8 9c-3 2.500-4 5-4 7.500C4 19.500 6 21 12 21s8-1.500 8-4.500c0-2.500-1-5-4-7.500M8 9h8M8 9L6.500 4.500c2 1 3.500-1 5.500 0s3.500 1 5.500 0L16 9M12 12.500v5M14 13.500c-2.500-1.500-4 0-2 1.500s1.500 3-2 1.500',
    town: 'M3 21h18M4 21v-8l4-4 4 4v8M12 21V8l4-4 4 4v13M7 21v-4h2v4M15 10h2M15 14h2M15.500 21v-3h1.500v3'
  };
  const NAME = { fight: 'Fight', hard: 'Hard fight', dungeon: 'Dungeon', ruin: 'Ruin', fort: 'Fortress', event: 'Unknown', camp: 'Campsite', shop: 'Merchant', town: 'Town', boss: 'The lair', war: 'The war', plague: 'The grey sleep', rite: 'The candle-bearers', mind: 'The Hush' }, OF = { crown: 'war', vael: 'war', sick: 'plague', cult: 'rite', mind: 'mind' };
  const sort = n => n.w ? OF[n.host] || 'war' : n.t === 'raid' ? n.b : n.t, icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
  let o = null, J = null, sel = null, busy = false, pad = 0, G = null, marks = [];

  // ---------- from the country to the screen and back ----------
  // The camera looks along the road without turning, so a stop keeps its place on a long page that scrolls, and the view is moved to match.
  const wideS = () => innerWidth >= 900, side = () => wideS() ? 227 : 0, zoom = () => Math.min(1, (innerWidth - 2 * side()) / 2 * 19.5 / Math.min(innerWidth, 520) / G.half), upx = () => 19.5 / Math.min(innerWidth, 520) / zoom(), k = () => Math.sin(PITCH) / upx(), lair = () => G.pos[G.lair][1], X = p => innerWidth / 2 - side() + p[0] / upx(), Y = (p, h = 0) => HEAD + (p[1] - lair()) * k() - h * Math.cos(PITCH) / upx(), spot = id => id == null ? G.home : G.pos[id];
  function follow() { const v = STAGE.view, g = STAGE.goal; g.x = v.x = side() * upx(); g.z = v.z = lair() + (el.scrollTop + innerHeight / 2 - HEAD) / k(); g.zoom = v.zoom = zoom(); v.track = null; }
  let roll = 0; el.addEventListener('scroll', () => { if (el.hidden) return; follow(); if (!roll) { roll = 1; STAGE.wait(200).then(() => { roll = 0; }); } }, { passive: true }); // the short wait keeps the stage drawing every frame
  // The small signs under the models go along with the picture, not with the page, so that the two never drift apart.
  function track() { if (el.hidden || !G) return; const v = new THREE.Vector3(); for (const m of marks) { const q = STAGE.proj(v.set(m.p[0], m.y, m.p[1])); m.d.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`; m.d.style.visibility = q.y < -60 || q.y > innerHeight + 60 ? 'hidden' : ''; } }

  // ---------- stops and paths ----------
  const seen = () => { const u = J.run, S = new Set(u.at == null ? [] : [u.at]), Q = u.at == null ? u.map.filter(n => n.r === 0).map(n => n.id) : [...V.node(J).to]; while (Q.length) { const i = Q.pop(); if (S.has(i)) continue; S.add(i); Q.push(...u.map.find(n => n.id === i).to); } return S; };
  // The way from where the party stands to a stop further up, if there is one.
  function way(id) { const u = J.run, from = {}, Q = u.at == null ? u.map.filter(n => n.r === 0).map(n => (from[n.id] = 's', n.id)) : [u.at]; while (Q.length) { const i = Q.shift(); if (i === id) break; for (const t of u.map.find(n => n.id === i).to) if (!(t in from)) { from[t] = i; Q.push(t); } } const L = []; let i = id; while (i in from) { L.push(from[i] + '-' + i); i = from[i]; } return L; }
  function draw() {
    const u = J.run, open = V.open(J), S = seen(), trod = u.path.map((n, i) => (i ? u.path[i - 1] : 's') + '-' + n), hot = sel != null ? way(sel) : [], B = V.big(J), stops = {}, paths = {};
    for (const [a, b] of LAND.edges(J)) { const e = a + '-' + b; paths[e] = trod.includes(e) ? 'trod' : hot.includes(e) ? 'hot' : open.includes(b) && (a === u.at || a === 's' && u.at == null) ? 'open' : S.has(b) && (S.has(a) || a === 's' && u.at == null) ? '' : 'gone'; }
    for (const n of u.map) stops[n.id] = n.id === u.at ? 'here' : u.path.includes(n.id) ? 'was' : open.includes(n.id) ? 'open' : S.has(n.id) ? '' : 'gone';
    LAND.light(J, stops, paths, sel);
    const box = el.querySelector('.sheet'), kindOf = n => (sort(n) === n.b ? 'raid' : n.t), look = n => `${kindOf(n)} ${stops[n.id]} ${sel === n.id ? 'sel' : ''} ${n.w ? n.w.quest ? 'world quest' : 'world' : ''}`;
    box.innerHTML = u.map.map(n => { const p = spot(n.id), s = stops[n.id]; return `<button class="stop ${look(n)}" data-n="${n.id}" style="left:${X(p).toFixed(1)}px;top:${Y(p, G.y(p) + (n.t === 'boss' ? 1.9 : .5)).toFixed(1)}px" aria-label="${NAME[sort(n)]}, ${n.name}${n.rum != null ? ', there is a rumour about it' : ''}${u.path.includes(n.id) ? ', visited' : s === 'open' ? ', you can go here now' : s === 'gone' ? ', out of reach' : ''}" aria-pressed="${sel === n.id}"></button>`; }).join('');
    top.innerHTML = u.map.map(n => n.t === 'boss' ? `<div class="mk lair"><h2>${B.name}</h2><p>${B.title}</p></div>` : `<div class="mk ${look(n)}">${icon(sort(n))}${n.rum != null && stops[n.id] !== 'gone' ? `<i>${icon('rumour')}</i>` : ''}${n.w && n.w.quest && stops[n.id] !== 'gone' ? `<b>${n.name}</b>` : ''}</div>`).join(''); marks = u.map.map((n, i) => { const p = spot(n.id), boss = n.t === 'boss'; return { d: top.children[i], p: [p[0], p[1] + (boss ? -7.4 : 1.75)], y: G.y(p) + (boss ? 6 : 0) }; }); track();
  }
  // Keeps the party and what lies just ahead in view above the panel.
  function keep() { if (el.hidden) return; const u = J.run, room = innerHeight - (wideS() ? 0 : pad), y = p => Y(p) - el.scrollTop, me = y(spot(u.at)), it = sel != null ? y(spot(sel)) : null; let d = 0; if (it != null) { const hi = sel === G.lair ? 330 : 120; if (it < hi) d = it - hi; else if (it > room - 60) d = it - room + 60; if (me - d > room - 50 && it - (me - room + 50) > hi) d = me - room + 50; } else if (me > room - 50) d = me - room + 50; if (Math.abs(d) > 2) el.scrollBy({ top: d, behavior: calm ? 'auto' : 'smooth' }); }
  function scroll(smooth, id) { const p = spot(id != null ? id : J.run.at), room = innerHeight - pad; el.scrollTo({ top: Math.max(0, Y(p) + 46 - (id != null ? room * .5 : room * .86)), behavior: smooth && !calm ? 'smooth' : 'auto' }); follow(); }
  function pads(b) { pad = b; const s = el.querySelector('.sheet'); if (s) s.style.marginBottom = (wideS() ? 40 : b + 14) + 'px'; STAGE.pads(0, 0); STAGE.snap(); follow(); }
  function show(j, opts) {
    J = j; o = opts; const fresh = el.hidden; document.body.classList.add('charting'); el.hidden = top.hidden = false; LAND.show(J); G = LAND.geo; if (!el.firstChild) el.innerHTML = '<div class="sheet"></div>'; el.firstChild.style.height = Y(G.home) + 74 + 'px';
    if (sel != null && !J.run.map.some(n => n.id === sel)) sel = null; busy = false; draw(); pads(pad); return fresh;
  }
  function hide() { if (el.hidden) return; el.hidden = top.hidden = true; sel = null; document.body.classList.remove('charting'); STAGE.home(false); }
  // The party walks to a stop. Gives back a promise.
  function walk(id, a = 0, b = 1) { if (window.ONLINE) ONLINE.walked(id, a, b); busy = true; const e = (J.run.at == null ? 's' : J.run.at) + '-' + id, p = LAND.geo.paths[e]; if (!p) { busy = false; return Promise.resolve(); } return LAND.walk(J, id, calm ? 1 : (o.fast ? 800 : 1700) * (b - a), o.step, a, b).then(() => { busy = false; }); }
  el.addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (busy || !o) return; const id = b ? +b.dataset.n : null; if (id === sel) { if (id != null && o.again) o.again(id); return; } sel = id; draw(); o.pick(id); const n = id != null && el.querySelector(`[data-n="${id}"]`); if (n) n.focus({ preventScroll: true }); });
  let t1 = 0; addEventListener('resize', () => { clearTimeout(t1); t1 = setTimeout(() => { if (!el.hidden && J && !busy) { show(J, o); o.sized && o.sized(); } }, 120); });
  window.CHART = { show, hide, walk, scroll, keep, pads, draw, track, ICON, NAME, sort, icon, get on() { return !el.hidden; }, get sel() { return sel; }, set sel(v) { sel = v; } };
})();
