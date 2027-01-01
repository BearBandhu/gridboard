// The battle screen as things in the world. Health is a ring on the ground at a figure's feet, spell slots are lights that circle a caster,
// conditions are small objects over a head, and words come on paper beside whoever they are about. Used by both games; reads GAME and STAGE, changes neither.
(function () {
  const T = THREE, S = STAGE, $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, body = document.body;
  const obj = n => `<i class="obj o-${n}"></i>`, game = () => window.GAME, live = () => { const g = game(); return g && g.G.S && !$('order').hidden ? g.G : null; };

  // ---------- buttons ----------
  // Icons sit side by side on a circle around the hero, starting from the upper left: a few make a cone there, many close the circle.
  // FAR: how far from the hero they stand. A narrow phone squeezes the circle sideways, so that the names still fit.
  // A list opens out of the icon that was tapped. Names stand on the outside, so the icons can stay close together.
  const RAD = Math.PI / 180, GAP = 50, FAR = 115, from = {}; let tapped = null;
  const lines = t => { if (t.length < 10 || t.includes('<')) return t; const c = t.length / 2; let at = -1; for (let i = t.indexOf(' '); i > 0; i = t.indexOf(' ', i + 1)) if (at < 0 || Math.abs(i - c) < Math.abs(at - c)) at = i; return at < 0 ? t : t.slice(0, at) + ' <br>' + t.slice(at + 1); };
  function fan(el, list, o, svg) {
    const n = list.length, r = o.rx || Math.max(Math.min(FAR, innerWidth / 2 - 92), GAP * .47 / Math.sin(Math.PI / n)), ry = o.ry || Math.max(FAR, r), step = o.step || Math.min(360 / n, 2 * Math.asin(GAP / 2 / r) / RAD), a0 = o.a0 ?? -135 - step * (n - 1) / 2, home = list.some(b => b.k === 'end'), A = list.map((_, i) => a0 + i * step);
    const old = home || o.tile != null || o.rx ? null : from[tapped]; if (o.tile == null && !o.rx) list.forEach((b, i) => { from[b.k + (b.data || '')] = A[i]; });
    el.innerHTML = list.map((b, i) => { const c = Math.cos(A[i] * RAD), s = Math.sin(A[i] * RAD), side = o.rx ? 'below' : Math.abs(c) >= .5 ? c < 0 ? 'left' : 'right' : (s < 0 ? 'above' : 'below') + (Math.abs(c) < .12 ? '' : c < 0 ? ' lean-l' : ' lean-r'); return `<button class="rb ${side} ${b.go ? 'go' : ''} ${b.hot ? 'hot' : ''} ${b.out ? 'out' : ''}" style="left:${(c * r).toFixed(1)}px;top:${(s * ry).toFixed(1)}px" data-do="${b.k}" ${b.data || ''} ${b.off ? 'aria-disabled="true"' : ''}>${svg(b.icon)}${b.badge ? `<em aria-label="level ${b.badge} slot">${b.badge}</em>` : ''}<span>${lines(b.name)}${b.note ? `<small>${b.note}</small>` : ''}</span></button>`; }).join('');
    if (old != null && !calm) [...el.children].forEach((e, i) => { const K = [], full = list[i].off || list[i].out ? .2 : 1; for (let k = 0; k <= 8; k++) { const q = 1 - (1 - k / 8) ** 3, a = (old + (A[i] - old) * q) * RAD, t = A[i] * RAD; K.push({ translate: `${((Math.cos(a) - Math.cos(t)) * r).toFixed(1)}px ${((Math.sin(a) - Math.sin(t)) * ry).toFixed(1)}px`, opacity: full * Math.min(1, .3 + q) }); } e.animate(K, { duration: 300 }); });
    Object.assign(o, { rx: r, ry });
  }
  $('ring').addEventListener('click', e => { const b = e.target.closest('.rb'); if (b) { const t = b.dataset.t; tapped = b.dataset.do + (t ? `data-t="${t}"` : ''); } }, true);
  // Where an action is listed. now: it depends on what stands beside the hero, so it gets its own button on the first ring.
  const kind = a => window.GROUND && GROUND.kind(a) || (['open', 'rescue', 'free', 'douse', 'disarm'].includes(a.k) ? 'now' : ['pot', 'darts', 'staff', 'pearl', 'flask'].includes(a.id) ? 'use' : a.k === 'pow' || a.slot || a.cantrip || ['turn', 'preserve'].includes(a.k) ? 'spell' : ['dash', 'disengage', 'dodge', 'hide', 'search'].includes(a.k) ? 'step' : 'hit');
  const KINDS = [['hit', 'Attacks', 'M5 4l11 11M19 4L8 15M4 15l5 5M20 15l-5 5M6.5 17.5L4 20M17.5 17.5L20 20'], ['spell', 'Spells', 'M11 4l1.8 5.2L18 11l-5.2 1.8L11 18l-1.8-5.2L4 11l5.2-1.8zM18.5 15v5M16 17.5h5'], ['step', 'Movement', 'M5 6l6 6-6 6M13 6l6 6-6 6'], ['use', 'Consumables', 'M10 3h4M11 3v6l-5 8a3 3 0 0 0 3 4h6a3 3 0 0 0 3-4l-5-8V3M8 15h8']];
  const inKind = (a, t) => a.left !== 0 && !(a.sit && a.why) && kind(a) === t && (a.t !== 'bon' || a.id === 'pot'), beside = (G, u) => G.S.units.filter(x => x.side === u.side && x !== u && x.hp <= 0 && !x.dead && !x.bound && !x.safe && G.dist(x.tile, u.tile) === 1).map(x => x.tile);
  // The kinds of action, as buttons. A kind the hero has nothing in is left out. Movement stands on the first ring instead: walking does not need an action.
  const kinds = O => KINDS.filter(k => k[0] !== 'step').map(([t, name, icon]) => [t, name, icon, O.filter(a => inKind(a, t))]).filter(k => k[3].length).map(([t, name, icon, L]) => ({ k: 'list', data: `data-t="${t}"`, icon, name, note: L.some(a => !a.why) ? '' : 'none now', out: !L.some(a => !a.why) }));
  // What the place offers: a chest, a captive, flames, a web, a fallen friend within reach.
  function around(G, u, O, I) {
    const L = O.filter(a => kind(a) === 'now').map(a => ({ k: 'use', data: `data-id="${a.id}"`, icon: I[a.id], name: a.n, off: a.why, hot: 1 })), can = id => O.find(a => a.id === id && !a.why), h = beside(G, u).length && (can('staff') || can('pot') || can('cure')), back = can('revive');
    if (h) L.push({ k: 'use', data: `data-id="${h.id}" data-up="1"`, icon: I.pres, name: 'Revive', note: h.id === 'pot' ? 'potion' : h.id === 'staff' ? 'staff' : 'spell', hot: 1 }); if (back) L.push({ k: 'use', data: 'data-id="revive"', icon: I.revive || I.pres, name: back.n, badge: back.slot, hot: 1 }); return L;
  }
  // The buttons along the edge keep their places in the page and only change their looks.
  function furnish() { $('book').innerHTML = obj('book'); $('whole').innerHTML = obj('map'); $('rotr').innerHTML = obj('compass') + '<i class="needle"></i>'; }

  // Icons of the paladin, druid and warlock, for either game's list. I: the icons the game has already.
  const icons = I => { if (window.GROUND) Object.assign(I, GROUND.ICON); const old = {'inflict': 'M7 11V6a1.5 1.5 0 0 1 3 0v4V4a1.5 1.5 0 0 1 3 0v6V5a1.5 1.5 0 0 1 3 0v9c0 4-2 7-5 7-4 0-6-4-7-8', 'sleep': 'M5 6h7l-7 8h7M14 12h5l-5 6h5', 'faith': 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z', 'command': 'M4 5h16v11H10l-5 4v-4H4zM12 8v5M9.5 10.5h5', 'chill': 'M7 21v-8a2 2 0 0 1 4 0V5a1.6 1.6 0 0 1 3.2 0v7a1.7 1.7 0 0 1 3.4 0v4c0 3-2 5-5 5z', 'holdp': 'M12 3v18M4 7l16 10M20 7L4 17', 'bark': 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z', 'sanct': 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM12 8v8M8 12h8', 'rest': 'M12 20C5 15 3 12 3 9a4 4 0 0 1 9-2 4 4 0 0 1 9 2c0 3-2 6-9 11z', 'thund': 'M5 12h2M9 8a6 6 0 0 1 0 8M13 5a10 10 0 0 1 0 14M17 3a14 14 0 0 1 0 18', 'scorch': 'M3 8l14-4M3 12h16M3 16l14 4', 'aid': 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 8v8M8 12h8', 'bane': 'M12 21l-2.6-6-6.4-.5 5-4.2L6.4 4 12 7.5 17.6 4 16 10.3l5 4.2-6.4.5z', 'ray': 'M12 3v18M4 7.5l16 9M20 7.5l-16 9', 'guard': 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 3a9 9 0 0 1 9 9M12 21a9 9 0 0 1-9-9', 'blur': 'M3 12c4-7 14-7 18 0-4 7-14 7-18 0M5 20L19 4', 'stride': 'M5 6l6 6-6 6M13 6l6 6-6 6', 'spare': 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 8v8M8 12h8'}; for (const k in old) I[k] ||= old[k]; const own = { shock: 'M13 3L6 13h5l-1 8 8-11h-5z', monk: 'M7 21l3-7 4-3 4 2M10 14l-4-3 1-5M14 5a2 2 0 1 0 .1 0', flurry: 'M3 7h9M9 4l3 3-3 3M9 14h9M15 11l3 3-3 3M4 20h7', patient: 'M12 3a9 9 0 1 0 9 9M12 7v5l4 2', wind2: 'M3 8h10a3 3 0 1 0-3-3M3 13h16M3 18h9a2 2 0 1 1-2 2', wholeb: 'M12 20C5 15 3 12 3 9a4 4 0 0 1 9-2 4 4 0 0 1 9 2c0 3-2 6-9 11z', inspire: 'M9 18a3 2.500 0 1 1-2-2.500V5l12-2v11a3 2.500 0 1 1-2-2.500V7L9 9', mock: 'M4 5h16v11H10l-5 4v-4H4zM9 9v.1M15 9v.1M9 13c2-2 4-2 6 0', font1: 'M12 3v12M8 7l4-4 4 4M5 20h14', font2: 'M9 3v12M5 7l4-4 4 4M16 9v8M13 12l3-3 3 3M4 21h16', quicken: 'M13 3L6 13h5l-1 8 8-11h-5zM3 6h3M3 10h1', careful: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM8 12l3 3 5-6', breath: 'M3 10h5l4-4v12l-4-4H3zM15 9c2 1 2 5 0 6M18 6c4 3 4 9 0 12', circlet: 'M3 9c3 8 15 8 18 0M12 12l2 3-2 3-2-3z', knife: 'M4 20L14 10M12 6l6-3-3 6zM14 10l-2-4', sacred: 'M12 2v13M8 12h8M12 15v6M5 5l2 2M19 5l-2 2M3 10h2M19 10h2', wrath: 'M5 21c8-2 3-8 8-10s2-7 6-8M8 17l-4-2M12 12l-5-2M13 11l5 2M16 6l-4-2', abjure: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M8 10l3 2M16 10l-3 2M9 16c2-2 4-2 6 0', qstaff: 'M6 21L16 5M16 5a2.500 2.500 0 1 1 3 2', shil: 'M6 21L16 7M16 7c-1-3 1-5 4-5 0 3-1 5-4 5M12 12c-3 0-4-2-4-4 3 0 4 1 4 4', whip: 'M4 20c0-8 12-2 12-9 0-5-8-4-7 0M16 11l4-3M12 14l3 3M8 15l-3-3', paw: 'M12 12c-3 0-5 3-5 5.500S9 20 12 20s5 0 5-2.500S15 12 12 12M6 9.500v1M10 6v1.500M14 6v1.500M18 9.500v1', claw: 'M6 4c0 6 0 10-2 16M12 4c0 6 0 10-2 16M18 4c0 6 0 10-2 16', unshape: 'M12 10a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7M5 21c0-5 3-7 7-7s7 2 7 7', bite: 'M4 6c5 3 11 3 16 0M4 18c5-3 11-3 16 0M7 7l1.500 4L10 8M14 8l1.500 3L17 7M8 17l1.500-3 1.500 2.500M13 16.500l1.500-2.500L16 17', blast: 'M3 12h11M3 8h7M3 16h7M14 6l7 6-7 6z', vigor: 'M12 20C5 15 3 12 3 9a4 4 0 0 1 9-2 4 4 0 0 1 9 2c0 3-2 6-9 11zM12 9v6M9 12h6', presence: 'M2 12c4-7 16-7 20 0-4 7-16 7-20 0M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6', hero: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM12 8l1.200 2.800 3 .2-2.300 2 .8 3-2.700-1.700L9.300 16l.8-3-2.300-2 3-.2z', glow: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10M12 1v2M12 21v2M1 12h2M21 12h2M4 4l1.500 1.500M18.500 18.500L20 20M20 4l-1.500 1.500M5.500 18.500L4 20', moon: 'M16 3a9 9 0 1 0 5 13A8 8 0 0 1 16 3z', storm: 'M6 11a4 4 0 0 1 1-8 5 5 0 0 1 9 1 3.500 3.500 0 0 1 1 7M12 9l-3 5h4l-2 7 6-9h-4l2-3', hexc: 'M12 3a8 8 0 0 0-5 14v4h10v-4a8 8 0 0 0-5-14M9 11v1.500M15 11v1.500M12 15v1', agath: 'M12 3v18M4 7.500l16 9M20 7.500l-16 9M9 4l3 3 3-3M9 20l3-3 3 3', arms: 'M12 21c0-8-8-5-8-12M12 21c0-9 0-9-3-17M12 21c0-9 1-9 4-17M12 21c0-8 8-5 8-12', vamp: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11zM9 14a3 3 0 0 0 3 3', hypno: 'M12 12a2 2 0 1 1 2 2c-4 1-7-2-6-5 1-4 7-5 10-2 4 4 2 11-4 12-6 1-11-3-11-9', cata: 'M3 19h18M6 19l9-10M15 9l3-2M7 12a3 3 0 1 1 .1 0M13 15v4', sick: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11zM9 12l2 2M11 12l-2 2M13 12l2 2M15 12l-2 2M10 18c1-1 3-1 4 0', acidar: 'M4 20L17 7M17 7h-5M17 7v5M5 13c1.500 2 2 2.800 2 3.600a2 2 0 0 1-4 0M19 14c1.500 2 2 2.800 2 3.600a2 2 0 0 1-4 0', brand: 'M12 2v12M8.500 11h7M12 14v3M7 21c-2-3 1-4 0-7M17 21c2-3-1-4 0-7', fling: 'M4 12h9M4 7h5M4 17h5M15 9l3-3 3 3v5l-3 3-3-3z', sliver: 'M3 12l12-3-3 3 9 0-12 4 3-4zM5 5l2 2M19 19l-2-2', whis: 'M4 9c0-4 7-5 7 0 0 3-3 3-3 6a2 2 0 0 1-4 0M14 8c2 2 2 6 0 8M17 5c4 4 4 10 0 14', marm: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM8 8l4 2 4-2M12 10v8', lash: 'M4 20c0-7 9-3 9-9 0-4-6-3-5 1M16 4l4 4M20 4l-4 4M17 12h4', mspike: 'M12 3a7 7 0 0 0-4 13v4h8v-4a7 7 0 0 0-4-13M12 6v8M10 8l2-2 2 2', crush: 'M12 2v9M8 8l4 4 4-4M4 15h16M6 19h12M3 11l2 2M21 11l-2 2', fort: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM9 15c-2-5 8-5 6 0M12 7v2', cfire: 'M4 16h9l3-5H7zM6 16v4M11 16v4M17 10c3-1 2-4 4-5-1 4 1 6-1 8', cbolt: 'M4 16h9l3-5H7zM6 16v4M11 16v4M17 9l5-3M19 5l3 1-1 3', cward: 'M4 17h9l3-5H7zM6 17v4M11 17v4M8 8a7 7 0 0 1 12 6', fcfire: 'M3 12h5l6-6v12l-6-6M16 9c3-1 3 1 5 0M16 12h5M16 15c3 1 3-1 5 0', fcbolt: 'M2 12h13M11 8l4 4-4 4M18 6v12M21 9v6', fcward: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M5 19a10 10 0 0 1 0-14M19 5a10 10 0 0 1 0 14', elixir: 'M10 3h4M11 3v6l-5 8a3 3 0 0 0 3 4h6a3 3 0 0 0 3-4l-5-8V3M8 15h8', gaunt: 'M6 13V7a1.500 1.500 0 0 1 3 0V5a1.500 1.500 0 0 1 3 0v1a1.500 1.500 0 0 1 3 0v2a1.500 1.500 0 0 1 3 0v7a5 5 0 0 1-5 5h-3c-3 0-4-3-4-7M6 16h12', launch: 'M3 10h8v5H3zM11 11h3v3h-3M20 5l-4 7h4l-3 7', field: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM5 12h14M12 4v16', toss: 'M5 19L15 9M13 5l6 6M20 14a8 8 0 0 1-9 7M11 21l3-2M11 21l1-3', propel: 'M4 12a3 3 0 1 0 .1 0M10 12h11M17 8l4 4-4 4M10 7h4M10 17h4', reel: 'M20 12a3 3 0 1 0 .1 0M3 12h12M7 8l-4 4 4 4M10 7h4M10 17h4', warp: 'M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5M12 11a1 1 0 1 0 1 1M17 3l4 4M21 3l-4 4', wshat: 'M12 12l-8-8M12 12l8-8M12 12l-8 8M12 12l8 8M8 5v3H5M16 5v3h3M8 19v-3H5M16 19v-3h3', amode: 'M12 4a7 7 0 0 0-5 12v4h9v-4a7 7 0 0 0-4-12M9 13l3-6v4h3l-3 5', dmode: 'M12 3a8 8 0 0 0-5 14v4h10v-4a8 8 0 0 0-5-14M8.500 9l3.500-1.500L15.500 9c0 4-1.500 6-3.500 7-2-1-3.500-3-3.500-7', bblade: 'M4 20c1-9 6-14 16-16-2 10-7 15-16 16zM8 16l6-6', fmaul: 'M5 20l7-9M9 6a4 4 0 0 1 7-1 4 4 0 0 1 3 7 4 4 0 0 1-7 1 4 4 0 0 1-3-7', visc: 'M3 14c3-5 7-5 9-1M12 13h3M17 9v.1M19 13v.1M17 17v.1M21 10v.1M21 16v.1', tent: 'M7 3c-3 6 3 9-1 17M12 3c-2 6 3 10 0 18M17 3c3 6-3 9 1 17', mblast: 'M3 12a4 4 0 0 1 5-4v8a4 4 0 0 1-5-4M11 8c2 2 2 6 0 8M14 6c3 3 3 9 0 12M17 4c4 4 4 12 0 16', smith: 'M5 21l8-10M9 5l9 7 2-3-3-2-1-3-4-2z' }; Object.assign(I, own, { be_wolf: own.paw, be_dire: own.paw, be_bear: own.claw, be_brown: own.claw, be_polar: own.claw, claws: own.claw }); const like = { rime: 'ray', grease: 'acid', douse1: 'acid', sleet: 'ray', cloud: 'spray', flask: 'ball', lay: 'cure', unholy: 'pres', faithless: 'pres', vow: 'mark', jav: 'bow', pflame: 'flame', moonheal: 'cure', natrec: 'pearl', pact: 'act', dag: 'act', favor: 'bless', pfe: 'dodge', mweap: 'sacred', ensnare: 'wrath', entangle: 'wrath', dread: 'abjure', brew: 'elixir' }; for (const k in like) I[k] = I[like[k]]; };

  // ---------- shapes on the ground ----------
  const N = 60, EDGE = { hero: '#10203f', foe: '#17141b', npc: '#ffd35a', other: '#ffd35a' }, mats = {}, scene = () => S.scene;
  const mat = (c, o = 1) => mats[c + o] ||= new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(c[1] > '3' ? 1.7 : 1), transparent: true, opacity: o, depthWrite: false, toneMapped: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  // Health: foes red, your side blue. Far past full colour, or the colour grading dulls it.
  const deep = (k, r, g, b) => mats[k] ||= (m => (m.color.setRGB(r, g, b), m))(mat('#ffffff').clone()), health = u => u.side === 'foe' ? deep('blood', 5.5, .1, .06) : deep('blue', .06, .95, 7);
  // The soft light around a blue ring: brightest under the ring, gone at both sides.
  const glowM = () => mats.glow ||= new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  function halo(r) { const P = [], K = [], I = [], g = new T.BufferGeometry(); for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2; [[-.24, 0], [0, 1], [.34, 0]].forEach(([d, v]) => { P.push(Math.sin(a) * (r + d), 0, Math.cos(a) * (r + d)); K.push(.03 * v, .3 * v, 1.1 * v); }); if (i < N) { const t = i * 3; I.push(t, t + 1, t + 3, t + 3, t + 1, t + 4, t + 1, t + 2, t + 4, t + 4, t + 2, t + 5); } } g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.setIndex(I); const x = new T.Mesh(g, glowM()); x.renderOrder = 3; x.frustumCulled = false; return x; }
  // A worn band around the feet. What is left of someone's health is lit; the rest is a dark groove.
  const bands = {}; function band(r, w) { const k = r + ',' + w; if (bands[k]) return bands[k]; const P = [], I = []; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, q = w * (1 + .16 * Math.sin(i * 2.7) * Math.sin(i * 1.3)); for (const x of [r - q, r + q]) P.push(Math.sin(a) * x, 0, Math.cos(a) * x); if (i < N) { const t = i * 2; I.push(t, t + 1, t + 2, t + 2, t + 1, t + 3); } } return bands[k] = { p: new T.Float32BufferAttribute(P, 3), i: new T.Uint16BufferAttribute(I, 1) }; }
  const strip = (r, w, m) => { const b = band(r, w), g = new T.BufferGeometry(); g.setAttribute('position', b.p); g.setIndex(b.i); const x = new T.Mesh(g, m); x.renderOrder = 3; x.frustumCulled = false; return x; };
  const info = new Map();
  function dress(e) {
    const r = (DATA.FOES[e.u.kind] || {}).big || e.u.D && e.u.D.shape && e.u.D.big ? .86 : .62, g = new T.Group(), back = strip(r, .088, mat('#1c161b', .85)), edge = strip(r + .115, .03, mat(EDGE[e.u.side] || EDGE.other, .95)), lit = strip(r, .075, health(e.u)), glow = halo(r), hurt = strip(r, .07, mat('#fff3d8', .95)); g.position.y = .05; g.add(edge, back, glow, hurt, lit); e.m.add(g); if (e.m.children[1]) e.m.children[1].visible = false;
    const n = document.createElement('u'); e.tag.prepend(n); return { m: e.m, g, edge, back, glow, lit, hurt, num: n, shown: e.u.hp / e.u.max, slow: e.u.hp / e.u.max, till: 0, word: null, toks: {}, hp: e.u.hp };
  }

  // ---------- objects over a head ----------
  const h = MINIS.h, glow = c => ({ c }), solids = {};
  const build = {
    crown: () => h.G(null, null, null, h.cyl(.24, .22, .14, '#ffc23a', [0, 0, 0], null, 8), ...[0, 1, 2, 3, 4].map(i => h.cone(.075, .2, '#ffc23a', [Math.cos(i * 1.257) * .19, .15, Math.sin(i * 1.257) * .19], null, 4))),
    key: () => h.G([0, .1, 0], [0, 0, .5], null, h.ring(.12, .035, '#ffc23a', [0, .2, 0]), h.box(.06, .36, .06, '#ffc23a', [0, -.06, 0]), h.box(.16, .05, .06, '#ffc23a', [.08, -.2, 0]), h.box(.12, .05, .06, '#ffc23a', [.07, -.1, 0])),
    sack: () => h.G(null, null, null, h.ball(.2, h && '#8a6a44', [0, 0, 0], [1, 1.1, 1]), h.cone(.12, .16, '#8a6a44', [0, .24, 0], [3.14, 0, 0])),
    heart: () => h.G([0, .06, 0], [0, 0, .785], null, h.box(.24, .24, .12, '#ff6a3a'), h.cyl(.12, .12, .12, '#ff6a3a', [-.12, 0, 0], [1.57, 0, 0], 8), h.cyl(.12, .12, .12, '#ff6a3a', [0, .12, 0], [1.57, 0, 0], 8)),
    shield: () => h.G(null, null, null, h.flat([[-.17, .2], [.17, .2], [.17, -.04], [0, -.24], [-.17, -.04]], .05, '#7ff0ff')),
    mark: () => h.G(null, null, null, h.cone(.16, .3, '#ff4433', [0, 0, 0], [3.14, 0, 0], 4)),
    zed: () => h.G(null, null, null, h.box(.2, .05, .05, '#7ff0ff', [0, .1, 0]), h.box(.24, .05, .05, '#7ff0ff', [0, 0, 0], [0, 0, .8]), h.box(.2, .05, .05, '#7ff0ff', [0, -.1, 0])),
    star: () => h.G(null, null, null, h.box(.13, .13, .13, '#ffd24a', null, [.6, .78, 0])),
    halo: () => h.G(null, null, null, h.ring(.26, .03, '#fff0a0', null, [1.57, 0, 0])),
    flame: () => h.G(null, null, null, h.cone(.12, .42, '#ff7a1c', [0, .2, 0], null, 5), h.cone(.07, .24, '#ffe27a', [0, .16, .06], null, 5)),
    cord: () => h.G(null, null, null, h.ring(.5, .035, '#e8e8f0', [0, 0, 0], [1.4, 0, 0]), h.ring(.47, .035, '#e8e8f0', [0, .3, 0], [1.75, .2, 0])),
    chain: () => h.G(null, null, null, h.ring(.5, .04, '#a6e052', [0, 0, 0], [1.4, 0, 0])),
    drop: () => h.G(null, null, null, h.ball(.07, '#ff4433'))
  };
  const BIG = { star: 1.5, shield: 1.5, halo: 1.25 }, solid = k => solids[k] ||= { g: MINIS.bake(build[k](), -1, 1), m: CLAY.paint({ scale: .8, amp: .15, relief: .6 }) };
  // way: how it moves. over: turns above the head; orbit: n of them circle; rise: they float up; feet: they flicker at the feet; wrap: around the body.
  const SHOW = [
    [u => u.boss && !(live().S.g && live().S.g.type === 'runner'), 'crown', 'over'], [u => u.boss && live().S.g && live().S.g.type === 'runner', 'sack', 'over'], [u => u.key, 'key', 'over'], [u => u.key2, 'heart', 'over'],
    [(u, c) => c.guided || Object.values(live().S.units).some(x => (x.mark === u.id || x.hexed === u.id || x.vow === u.id) && x.hp > 0), 'mark', 'over'], [(u, c) => c.bless || c.hope || c.sacred || c.favor || c.hero, 'halo', 'over'],
    [(u, c) => c.dodge || c.sanct || c.faith || c.bark || c.shield || c.pfe || u.temp > 0 && u.cold, 'shield', 'orbit', 1], [(u, c) => c.para || c.daze || c.turn || c.blind || c.slow || c.bane || c.rout || c.fear || c.glow || c.hypno === 1, 'star', 'orbit', 3], [(u, c) => c.sleep || c.hypno === 2, 'zed', 'rise', 3], [(u, c) => c.rage || c.reck, 'drop', 'rise', 4],
    [(u, c) => c.fire, 'flame', 'feet', 4], [(u, c) => c.web, 'cord', 'wrap'], [(u, c) => c.para || c.slow || c.root, 'chain', 'wrap']
  ];
  function tokens(e, o) {
    const u = e.u, c = u.cond || {}, on = u.hp > 0 && !u.dead && !e.gone && !e.dark, want = {}; let row = 0; for (const [f, k, way, n = 1] of SHOW) if (on && f(u, c)) want[k] = [way, n];
    for (const k in o.toks) if (!want[k]) { scene().remove(o.toks[k]); delete o.toks[k]; }
    const t = calm ? 1 : performance.now() / 1000, p = e.m.position, top = e.h, L = Object.keys(want).filter(k => want[k][0] === 'over');
    for (const k in want) {
      let g = o.toks[k]; const [way, n] = want[k]; if (!g) { const s = solid(k); g = o.toks[k] = new T.Group(); for (let i = 0; i < n; i++) g.add(new T.Mesh(s.g, s.m)); scene().add(g); }
      g.position.copy(p); g.rotation.y = S.view.az;
      g.children.forEach((m, i) => {
        const q = i / n; if (way === 'over') { m.position.set((L.indexOf(k) - (L.length - 1) / 2) * .55, top + .3 + Math.sin(t * 2 + e.ph) * .05, 0); m.rotation.y = Math.sin(t * 1.4 + e.ph) * .5; }
        else if (way === 'orbit') { const a = t * (n > 1 ? 2.4 : 1.5) + q * 6.283, r = n > 1 ? .4 : .75; m.position.set(Math.cos(a) * r, n > 1 ? top + .02 : top * .5, Math.sin(a) * r); m.rotation.y = 1.57 - a; }
        else if (way === 'rise') { const f = calm ? q : (t * .45 + q) % 1; m.position.set(Math.sin(f * 5 + i * 2) * .22 + .15, top * (k === 'drop' ? .55 : .9) + f * .8, 0); m.scale.setScalar(Math.sin(f * 3.14) * (k === 'drop' ? 1.3 : 1.2 + f * .6) + .01); }
        else if (way === 'feet') { const a = q * 6.283 + e.ph; m.position.set(Math.cos(a) * .42, .05, Math.sin(a) * .42); m.scale.set(1.4, 1.2 + .4 * Math.sin(t * 11 + i * 2), 1.4); }
        else m.position.y = top * (k === 'chain' ? .3 : .28); if (way === 'over' || way === 'orbit') m.scale.setScalar(BIG[k] || 1.35);
      });
    }
  }

  // ---------- lights for spell slots ----------
  const motes = new T.Group(); let moteFor = ''; const moteG = new T.OctahedronGeometry(1, 0), moteM = [new T.MeshBasicMaterial({ color: new T.Color('#ffc940').multiplyScalar(2.4), toneMapped: false }), new T.MeshBasicMaterial({ color: '#fff1b8', toneMapped: false }), new T.MeshBasicMaterial({ color: '#4d4338', toneMapped: false, transparent: true, opacity: .55 })];
  function lights(G, e, on) {
    const u = e && e.u, key = on && u && u.slots ? u.id + ':' + u.slots.join() : ''; if (key !== moteFor) { moteFor = key; motes.clear(); if (key) { const full = RULES.def(u).slots; full.forEach((n, l) => { for (let i = 0; i < n; i++) { const m = new T.Mesh(moteG, i < u.slots[l] ? moteM[0] : moteM[2]); m.userData = { l, i, n, on: i < u.slots[l] }; m.scale.setScalar((.075 + l * .025) * (i < u.slots[l] ? 1 : .55)); motes.add(m); } }); } }
    if (!key) return; if (motes.parent !== scene()) scene().add(motes); const t = calm ? 0 : performance.now() / 1000; motes.position.copy(e.m.position);
    for (const m of motes.children) { const { l, i, n } = m.userData, a = (l % 2 ? -1 : 1) * t * .7 + i / n * 6.283 + l, r = .78 - l * .13; m.position.set(Math.cos(a) * r, e.h * (.52 + l * .3) + Math.sin(t * 2 + i * 1.7 + l) * .05, Math.sin(a) * r); m.rotation.y = t * 2; }
  }

  // ---------- footprints along a planned walk ----------
  const steps = new T.Group(), sole = (() => { const s = new T.Shape(); s.absellipse(0, .1, .085, .14, 0, Math.PI * 2); const g = new T.ShapeGeometry(s, 8), q = new T.Shape(); q.absellipse(0, -.13, .065, .075, 0, Math.PI * 2); const k = new T.ShapeGeometry(q, 8), P = [...g.toNonIndexed().attributes.position.array, ...k.toNonIndexed().attributes.position.array], o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.rotateX(Math.PI / 2); o.rotateY(0); return o; })(); let stepKey = '', scared = new Set();
  function prints(G) {
    const A = game().aim, u = G.S.i >= 0 && G.cur, key = A && A.R && A.t != null ? u.id + ':' + u.tile + ':' + A.t : ''; if (key === stepKey) return; stepKey = key; steps.clear(); scared = new Set(); if (!key) return;
    if (steps.parent !== scene()) scene().add(steps); const p = G.path(A.R, A.t); scared = new Set(G.threats(u, p).filter(f => !SIGHT.dark(f)).map(f => f.id)); const L = [u.tile, ...p.filter(t => t !== u.tile)].map(t => S.board.pos(t)); let side = 1;
    for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], d = Math.atan2(b.x - a.x, b.z - a.z); for (const k of [.3, .55, .8]) { const m = new T.Mesh(sole, mat('#2b2018', .85)); side = -side; m.position.set(a.x + (b.x - a.x) * k + Math.cos(d) * .15 * side, (k < .5 ? a.y : b.y) + .32, a.z + (b.z - a.z) * k - Math.sin(d) * .15 * side); m.rotation.y = d; m.renderOrder = 5; steps.add(m); } }
  }

  // ---------- paper ----------
  // A note belongs to a hex or, with none, to whoever is acting. It takes the side where it hides least.
  const cap = $('cap'); let at = null, way = 'over', size = [0, 0];
  function note(html, t = null) { at = t; way = ''; cap.hidden = !html; cap.innerHTML = html; const b = cap.querySelector('.ico'); if (b) b.insertAdjacentHTML('afterbegin', obj('stone2')); if (html) { size = [cap.offsetWidth, cap.offsetHeight]; } }
  function placeNote(G) {
    if (cap.hidden) return; const [pt] = S.padsGet(), W = innerWidth, H = innerHeight, [w, h] = size, A = game().aim, u = G && G.S.i >= 0 && G.cur, t = at ?? (u ? u.tile : null), who = t != null && G ? [...S.minis.values()].find(e => e.u.tile === t && !e.gone && !e.dark && e.u.hp > 0) : null; let x = W / 2, y0 = H * .4, y1 = y0, dock = t == null || !!cap.querySelector('.low');
    if (!dock) { const p = S.board.pos(t), a = S.proj(p); x = a.x; y1 = a.y; y0 = who ? S.proj(S.head(who.u, 1)).y : a.y - 14; if (asked) y0 -= 24; dock = x < -40 || x > W + 40 || y1 < 0 || y0 > H; }
    const lo = 10, top = pt + ($('goal').hidden ? 6 : 44), low = H - 74, cx = Math.max(lo + w / 2, Math.min(W - lo - w / 2, x)), set = $('ring').hidden || at == null ? 24 : 96;
    const Y = { over: y0 - 16 - h, under: y1 + set, far: low - h }, cost = k => { const y = k === 'far' ? Y.far : Math.max(top, Math.min(low - h, Y[k])); let c = Math.abs(y - Y[k]) / 30 + (k === 'far' ? 1.6 : k === 'under' ? .3 : 0) + (k === way ? -1.2 : 0); if (A && A.ok) for (const o of A.ok) { if (o === t) continue; const q = S.proj(S.board.pos(o)); if (Math.abs(q.x - cx) < w / 2 + 8 && q.y > y - 4 && q.y - 34 < y + h) c += G.who(o) ? 1.5 : .12; } if (who && k !== 'far' && y < y1 && y + h > y0) c += 4; return c; };
    const k = dock ? 'far' : ['over', 'under', 'far'].map(k => [cost(k), k]).sort((a, b) => a[0] - b[0])[0][1]; if (k !== way) { way = k; cap.className = k; }
    const X = k === 'far' ? W / 2 : cx, yy = k === 'far' ? Y.far : Math.max(top, Math.min(low - h, Y[k])); cap.style.transform = `translate(${(X - w / 2).toFixed(1)}px,${yy.toFixed(1)}px)`; cap.style.setProperty('--tx', Math.max(20, Math.min(w - 20, x - X + w / 2)).toFixed(0) + 'px');
  }

  // ---------- a question in the middle of a blow ----------
  // Smite, Shield and the like. The hero says it in a bubble and the two answers are action icons beside them. Keyed by the word on the yes button.
  const SAY = {
    'Smite': ['That one went home! Shall I smite?', 'M12 2v14M8.5 12.5h7M12 16v5M5 5l2.5 2M19 5l-2.5 2M3 11h3M18 11h3'], 'Cast Shield': ['This one is going to land! Shield?', 'dodge'], 'Say it': ['Shall I put them off with a few words?', 'word'],
    'Stun': ['I see an opening! Shall I stun them?', 'bless'], 'Burn them': ['That hurt! Shall I burn them for it?', 'fire'], 'Vanish': ['Too close! Shall I vanish?', 'step'],
    'Insinuate': ['They are about to shake it off. A little doubt?', 'mspike'], 'Hurt them': ['They resisted. Shall it hurt anyway?', 'sliver'], 'Push': ['That was softer than I meant. Push harder?', 'amode'], 'Push back': ['Shall I hand that one back?', 'propel'], 'Take it in': ['I can keep some of that. Shall I?', 'dmode']
  }; let asked = null;
  const escape = t => String(t).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
  function answer(v) { if (!asked) return false; const f = asked; asked = null; f(v); return true; }
  function ask(u, q, d, w, { ring, cap: bubble, I }) {
    answer(false); return new Promise(res => {
      const [say, icon] = SAY[w.yes] || [q, w.icon || 'ok'], facts = SAY[w.yes] ? (q.replace(/[^.!?]*\?\s*$/, '') + ' ' + d).trim() : d, slot = (/level (\d) slot/.exec(d) || [])[1], p = S.proj(S.head(u, .42)), [pt] = S.padsGet();
      if (p.x < 60 || p.x > innerWidth - 60 || p.y < pt + 130 || p.y > innerHeight - 160) S.focus(u.tile, S.goal.zoom);
      asked = v => { ring([]); bubble(''); res(v); }; bubble(`<div class="asks"><b>${escape(u.name)}</b><p>${escape(say)}</p><small>${escape(facts)}</small></div>`, u.tile);
      ring([{ k: 'no', icon: I.x, name: w.no }, { k: 'yes', icon: I[icon] || icon, name: w.yes, badge: slot || 0, go: 1 }], { u, a0: -200 }); $('live').textContent = `${u.name}: ${say} ${facts}`; SFX.play('tap');
    });
  }

  // ---------- the die ----------
  let thrower = null; const dice = $('dice');
  function placeDie() { if (!thrower || dice.className !== 'on' || !S.minis.has(thrower.id)) return; const p = S.proj(S.head(thrower, 1)), h = dice.offsetHeight, [pt] = S.padsGet(), W = innerWidth, x = Math.max(112, Math.min(W - 112, p.x)); let y = p.y - h - 14; if (y < pt + 6) y = Math.min(innerHeight - h - 20, S.proj(S.head(thrower, 0)).y + 26); dice.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }

  // ---------- every frame ----------
  let was = false, set = false, glint = 0, last = performance.now();
  function draw() {
    if (!set) { set = true; furnish(); } const G = live(), now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now; if (!!G !== was) { was = !!G; body.classList.toggle('fight', was); if (!G) { dice.style.transform = ''; thrower = null; } }
    { const n = $('rotr').querySelector('.needle'); if (n) n.style.transform = `scaleY(.8) rotate(${(S.view.az - Math.PI / 4).toFixed(3)}rad)`; }
    for (const [id, o] of info) { const e = S.minis.get(id); if (!G || !e || e.m !== o.m) { for (const k in o.toks) scene().remove(o.toks[k]); for (const x of [o.edge, o.back, o.glow, o.lit, o.hurt]) x.geometry.dispose(); o.g.removeFromParent(); info.delete(id); } }
    if (!G) { asked = null; if (motes.parent) motes.removeFromParent(); if (steps.parent) steps.removeFromParent(); moteFor = stepKey = ''; steps.clear(); placeNote(null); return; }
    const g = game(), mode = g.mode, A = g.aim, cur = G.S.i >= 0 && G.cur; prints(G); body.classList.toggle('nums', !!g.opt.nums);
    for (const [id, e] of S.minis) {
      let o = info.get(id); if (!o) info.set(id, o = dress(e)); const u = e.u, hp = S.casting ? o.hp : u.hp, f = Math.max(0, hp / u.max), pulse = scared.has(id) ? .5 + .5 * Math.sin(now / 110) : 0;
      if (o.hp !== hp) { o.hp = hp; o.till = now + 2200; } o.shown = f; o.slow += (f - o.slow) * (f > o.slow ? 1 : 1 - Math.exp(-dt * 3.2));
      const k = Math.ceil(o.shown * N) * 6, q = Math.max(k, Math.ceil(o.slow * N) * 6); o.lit.geometry.setDrawRange(0, k); o.hurt.geometry.setDrawRange(k, q - k); o.g.visible = !e.gone && !u.bound; o.g.rotation.y = S.view.az - e.m.rotation.y; o.g.scale.setScalar(1 + pulse * .16);
      o.lit.material = u.calm ? mat('#a79f98') : pulse > .5 ? mat('#ffe08a') : health(u); o.glow.visible = u.side !== 'foe' && !u.calm; o.glow.geometry.setDrawRange(0, k * 2);
      const s = e.tag.querySelector('span'), w = s.hidden ? '' : s.textContent; if (w !== o.word) { if (o.word !== null && w) o.till = now + 2600; o.word = w; }
      // Numbers and words: for whoever acts, for those who can be chosen, for the chosen one, and for a moment after a change.
      const chosen = A && A.a && A.ok && (A.t != null ? A.t === u.tile : A.ok.includes(u.tile)), show = !e.gone && !e.dark && !u.bound && (u === cur && (mode === 'idle' || mode === 'list' || u.side !== 'hero') || chosen || now < o.till || u.hp <= 0 && u.side === 'hero' || mode === 'over' && 0);
      const txt = u === cur && u.side !== 'hero' ? u.name : hp + '/' + u.max; if (o.num.textContent !== txt) o.num.textContent = txt; e.tag.classList.toggle('show', !!show); e.tag.classList.toggle('low', f < .34);
      if (show || g.opt.nums) { const p = S.proj(S.board.pos(u.tile).clone().setX(e.m.position.x).setZ(e.m.position.z)); e.tag.style.transform = `translate(${p.x.toFixed(1)}px,${(p.y + .5 / S.view.upx).toFixed(1)}px)`; }
      tokens(e, o);
    }
    lights(G, cur && S.minis.get(cur.id), cur && cur.side === 'hero' && cur.hp > 0 && mode !== 'over' && !(A && A.a && !A.a.slot)); if (G.S.chest === 1 && G.been[G.box] && (glint -= dt) < 0) { glint = .9; S.puff(G.box, '#ffe08a'); } if (G.S.boxes && (glint -= dt) < 0) { glint = .9; for (const b of G.S.boxes) if (!b.o && G.been[b.t]) S.puff(b.t, '#ffe08a'); }
    placeNote(G); placeDie();
  }
  window.TABLE = { ask, answer, icons, fan, kind, inKind, kinds, around, beside, note, draw, obj, throws(u) { thrower = u && u.id != null ? u : null; placeDie(); } };
})();
