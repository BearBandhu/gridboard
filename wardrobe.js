// What a hero wears, on screen: the nine slots, what fits them, the transmog, and what a boss left behind. Shared by both modes.
// c: {J, rule: CAMP or QUEST, sheet, svg, I, esc, pic(k), name(k), who(k): class name, locked(): in a battle, changed(): after anything is put on, back(k)}
(function () {
  const O = OUTFIT, { ITEMS, SLOTS, NAME, EMPTY, LOOKS, SETS } = O;
  const P = {
    armour: 'M8 4l-5 3 2 5 2-1v9h10v-9l2 1 2-5-5-3c-1 3-7 3-8 0z', head: 'M5 19v-7a7 7 0 0 1 14 0v7h-4v-6H9v6zM12 5v5', hands: 'M8 20v-5l-3-4 2-1.500 2 2V5h2v5h1V4h2v6h1V5h2v8l-2 3v4z', back: 'M12 3c-2 0-3 1.500-3 3.500C6 9 5 14 4 20h16c-1-6-2-11-5-13.500C15 4.500 14 3 12 3zM9 6.500c2 2 4 2 6 0M12 8v12', shield: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM12 3v18M4 10h16', wand: 'M5 20L16 9M17 4v3M20 7h-3M19 11v.1M13 4v.1',
    sword: 'M19 4l-10 10M5 13l6 6M8 16l-4 4', great: 'M20 3L9 14M4 12l8 8M8 16l-5 5M18 7l-9 9', axe: 'M6 20L15 7M12 5c3-2 6-1 8 2-1 3-4 4-7 3z', mace: 'M5 20l8-9M12 8a4 4 0 1 1 5 4 4 4 0 0 1-5-4M15 3v2M20 8h-2', staff: 'M6 21L16 6M15 5a2.500 2.500 0 1 1 4 2', bow: 'M7 4c9 1 12 8 11 16M7 4l11 16M4 19L15 9M11 8h4v4', jav: 'M4 20L19 5M19 5h-5M19 5v5M4 12l8-8', lute: 'M8 20a4 4 0 1 1 3-7l8-9 2 2-9 8c1 3-1 6-4 6zM8 16v.1'
  };
  const sort = i => { const I = ITEMS[i], t = I && I.w && I.w.t; return !I ? 'armour' : t ? { greatsword: 'great', greataxe: 'axe', handaxe: 'axe', warhammer: 'mace', mace: 'mace', qstaff: 'staff', shortbow: 'bow', longbow: 'bow', javelins: 'jav', axes: 'axe', knives: 'jav' }[t] || 'sword' : I.slot === 'off' ? I.shield ? 'shield' : I.v.k === 'lute' ? 'lute' : 'wand' : I.slot; };
  window.WARDROBE = c => {
    const { sheet, svg, I, esc } = c, D = { ...P, boots: I.boots, charm: I.charm }, icon = i => D[sort(i)], sicon = (s, i) => i ? icon(i) : { weapon: P.sword, off: P.shield, bow: P.bow }[s] || D[s], can = (k, i) => HERO.can(k, i), H = k => c.J.heroes[k], first = k => esc(c.name(k));
    const fits = (k, s) => [...new Set((window.SHARES ? SHARES.bag(c.J, k) : c.J.bag).filter(i => ITEMS[i].slot === s && can(k, i)))], mog = k => H(k).mog || {}, lookName = (l, s) => l === 'none' ? 'Nothing' : (LOOKS[l] || ITEMS[l]).n, face = k => `<img class="face full big" src="${c.pic(k + '_full')}" alt="${first(k)}, as they look now">`;
    // The numbers that matter in an attack, for telling two weapons apart.
    const blow = (d, s) => { const a = d.acts.filter(a => a.k === 'atk'), x = s === 'bow' ? a.find(a => a.wpn && !a.melee) : s === 'off' ? a.find(a => a.off) : a.find(a => a.wpn && a.melee && !a.off); return x ? `${x.hit >= 0 ? '+' : '−'}${Math.abs(x.hit)}, ${x.dmg}${x.extra ? ' + ' + x.extra : ''}` : 'no attack'; };
    // What would change if it were put on.
    function diff(k, s, i) {
      const J2 = { heroes: { [k]: { ...H(k), gear: { ...H(k).gear } } }, bag: i ? [i] : [] }; O.equip(J2, k, s, i, HERO.can); const L = c.lv(), a = HERO.build(k, L, H(k)), b = HERO.build(k, L, J2.heroes[k]), R = []; for (const [f, n, q] of [['ac', 'AC', 1], ['hp', 'HP', 1], ['spd', 'ft', 5]]) if (a[f] !== b[f]) R.push(`${b[f] > a[f] ? '+' : '−'}${Math.abs(b[f] - a[f]) * q} ${n}`);
      if (['weapon', 'off', 'bow', 'hands'].includes(s)) for (const w of s === 'hands' ? ['weapon', 'bow'] : [s]) if (blow(a, w) !== blow(b, w)) R.push(blow(b, w)); const off = J2.bag.filter(x => x !== H(k).gear[s] && x !== i).map(x => ITEMS[x].n); return (R.length ? ` <span class="lv">${R.join(', ')}</span>` : '') + (off.length ? ` <span class="soft">Puts away ${off.join(' and ').toLowerCase()}.</span>` : '');
    }
    // The equipment part of a hero's page.
    function list(k) {
      const g = H(k).gear, m = mog(k), lock = c.locked(k) ? 'disabled' : '';
      return `<div class="row gearh"><h3 class="grow">Equipment</h3><button class="btn slim sw ${m.on ? 'go' : ''}" data-do="mogon" data-k="${k}" aria-pressed="${!!m.on}" ${lock}>Transmog ${m.on ? 'on' : 'off'}</button><button class="btn slim" data-do="mog" data-k="${k}" ${lock}>Looks</button></div>
      <ul class="items gear">${SLOTS.map(s => { const i = g[s], q = m.on && m[s] && O.covers(m[s], i, s) ? m[s] : null; return `<li><button class="item" data-do="slot" data-k="${k}" data-s="${s}" ${lock}>${svg(sicon(s, i))}<span class="grow"><em>${NAME[s]}</em><b class="${i ? '' : 'soft'}">${i ? ITEMS[i].n : EMPTY[s]}</b>${i ? `<small>${ITEMS[i].d}</small>` : ''}${q ? `<small class="lv">Shown as ${lookName(q).toLowerCase()}</small>` : ''}</span>${fits(k, s).some(x => ITEMS[x].tier || !i) ? '<u aria-label="something in the bag fits"></u>' : ''}</button></li>`; }).join('')}</ul>${lock ? `<p class="soft">${c.why ? esc(c.why(k)) : 'Gear is set until this battle ends.'}</p>` : ''}`;
    }
    function slot(k, s) {
      const i = H(k).gear[s], L = fits(k, s);
      sheet(`<div class="row">${face(k)}<div class="grow"><h2>${NAME[s]}</h2><p>${i ? `<b>${ITEMS[i].n}</b>. ${ITEMS[i].d}` : `${EMPTY[s]}.`}</p></div></div>${L.length ? `<h3>In the bag</h3><ul class="items">${L.map(i => `<li><button class="item" data-do="wear" data-k="${k}" data-i="${i}">${svg(icon(i))}<span class="grow"><b>${ITEMS[i].n}</b><small>${ITEMS[i].d}${diff(k, s, i)}</small></span></button></li>`).join('')}</ul>` : '<p class="soft">Nothing in the bag fits here.</p>'}<div class="two">${i ? `<button class="btn" data-do="strip" data-k="${k}" data-s="${s}">Take off</button>` : ''}<button class="btn go" data-do="hero" data-k="${k}">Back</button></div>`);
    }
    // ---------- transmog ----------
    const sets = () => Object.keys(SETS).filter(s => VAULT.has(s)), whole = (k, s) => Object.keys(SETS[s].p).every(p => p === 'weapon' && !H(k).gear.weapon || mog(k)[p] === s + '.' + p);
    function looks(k, from) {
      if (from !== undefined) back = from; const m = mog(k), g = H(k).gear, S = sets();
      sheet(`<div class="row">${face(k)}<div class="grow"><h2>Transmog</h2><p>Changes how ${first(k)} looks. What they really wear keeps its numbers.</p><button class="btn slim sw ${m.on ? 'go' : ''}" data-do="mogon" data-k="${k}" data-at="mog" aria-pressed="${!!m.on}">Transmog ${m.on ? 'on' : 'off'}</button></div></div>
      <h3>Outfits</h3>${S.length ? `<ul class="items">${S.map(s => { const on = m.on && whole(k, s); return `<li><button class="item" data-do="mogset" data-k="${k}" data-i="${s}" aria-pressed="${on}">${svg(D.armour)}<span class="grow"><b>${SETS[s].n}</b><small>From ${SETS[s].of}</small></span><span class="${on ? 'lv' : 'soft'}">${on ? 'Worn' : 'Wear all'}</span></button></li>`; }).join('')}</ul>` : ''}<p class="soft">${S.length === Object.keys(SETS).length ? 'You have every outfit there is.' : `${S.length} of ${Object.keys(SETS).length} found. Bosses leave them behind.`}</p>
      <h3>Piece by piece</h3><ul class="items">${SLOTS.filter(s => s !== 'charm').map(s => { const q = m[s], ok = q && O.covers(q, g[s], s), n = VAULT.looks(s, g[s]).length + (O.covers('none', g[s], s) && g[s] ? 1 : 0); return `<li><button class="item" data-do="mogslot" data-k="${k}" data-s="${s}" ${n ? '' : 'disabled'}>${svg(sicon(s, g[s]))}<span class="grow"><em>${NAME[s]}</em><b class="${ok ? '' : 'soft'}">${ok ? lookName(q) : 'As worn'}</b></span><span class="soft">${n ? n + (n === 1 ? ' look' : ' looks') : 'None yet'}</span></button></li>`; }).join('')}</ul>
      <div class="two"><button class="btn" data-do="mogoff" data-k="${k}">Clear all</button><button class="btn go" data-do="${back ? 'mogback' : 'hero'}" data-k="${k}">Done</button></div>`);
    }
    let back = 0;
    function pick(k, s) {
      const m = mog(k), g = H(k).gear, L = VAULT.looks(s, g[s]), row = (l, n, d) => `<li><button class="item" data-do="mogpick" data-k="${k}" data-s="${s}" data-i="${l}" aria-pressed="${(m[s] || '') === l}">${svg(l && ITEMS[l] ? icon(l) : sicon(s, g[s]))}<span class="grow"><b>${n}</b><small>${d}</small></span>${(m[s] || '') === l ? '<span class="lv">Shown</span>' : ''}</button></li>`;
      sheet(`<div class="row">${face(k)}<div class="grow"><h2>${NAME[s]}</h2><p>${g[s] ? `Really wearing ${ITEMS[g[s]].n.toLowerCase()}.` : `${EMPTY[s]}.`}</p>${/weapon|off|bow/.test(s) ? '<p class="soft">A weapon can take the look of others of its own sort, or a finish.</p>' : ''}</div></div><ul class="items">${row('', 'As worn', 'No transmog here')}${g[s] && O.covers('none', g[s], s) ? row('none', 'Nothing', 'Worn, but out of sight') : ''}${L.map(l => row(l, lookName(l), LOOKS[l] ? `From ${SETS[LOOKS[l].set].of}`  : VAULT.V.own[l] ? 'You have owned one' : 'Plain, and open to everyone')).join('')}</ul><button class="btn go" data-do="mog" data-k="${k}">Back</button>`);
    }
    const put = (k, m) => { H(k).mog = m; VAULT.V.mog[c.cls(k)] = m; VAULT.save(); c.changed(k); };
    // Heroes take up the outfit their class wore last.
    const dress = J => { if (J) for (const k in J.heroes) { if (window.ONLINE && ONLINE.on) break; const h = J.heroes[k], m = VAULT.V.mog[c.cls(k)]; if (!h.mog && m) { h.mog = JSON.parse(JSON.stringify(m)); if (!O.fine(h)) delete h.mog; } } };
    const outfit = (k, s) => ({ ...mog(k), on: 1, ...Object.fromEntries(Object.keys(SETS[s].p).map(p => [p, s + '.' + p])) });
    // ---------- what a boss left ----------
    // r: what VAULT.spoil said, k: who to show it on.
    const pics = {};
    function prize(r, k) {
      if (!r) return ''; const S = O.SPOILS[r.id], out = [], shot = (id, f) => { try { return pics[id] ||= f(); } catch (e) { return ''; } }, box = (src, t, h, p, b = '') => `<div class="row join prize"><img class="face full" src="${src}" alt=""><div class="grow"><p class="lv">${t}</p><h3>${h}</h3><p>${p}</p>${b}</div></div>`;
      if (r.set) { const s = r.set, w = O.shown({ gear: H(k).gear, mog: outfit(k, s) }, c.cls(k)); out.push(box(shot(s + k + JSON.stringify(w), () => STAGE.portraits([k], w)[k + '_full']), 'New outfit', SETS[s].n, `${Object.values(SETS[s].p).map(p => p[0]).join(', ')}. Anyone can wear it, over whatever they have on.`, `<button class="btn slim" data-do="prizewear" data-k="${k}" data-i="${s}">Wear it on ${first(k)}</button>`)); }
      if (r.cls) { const B = CLASSES.BASE[r.cls]; out.push(box(window.PICS[r.cls + '_full'] || window.PICS[r.cls], 'New class', B.cls, `${S.t} ${B.blurb}`)); }
      if (r.race) { const R = PEOPLE.RACES[r.race], L = { ...PEOPLE.LOOK[['dragonborn', 'hushkinfolk'].includes(r.race) ? 'fighter' : 'ranger'], race: r.race, skin: R.skins[1], ...(['dragonborn', 'hushkinfolk'].includes(r.race) ? { hair: 'bald', beard: 'none' } : {}) }, kk = ['dragonborn', 'hushkinfolk'].includes(r.race) ? 'fighter' : 'ranger'; out.push(box(shot(r.race, () => STAGE.portraits([kk], O.shown(null, kk, r.race, L), L)[kk + '_full']), 'New people', R.n, `${S.t} Pick them when you create a hero.`)); }
      return out.join('') || `<p class="soft">You already have everything ${S.who.replace(/^The /, 'the ')} leaves behind.</p>`;
    }
    const act = {
      slot: b => slot(b.dataset.k, b.dataset.s), mog: b => looks(b.dataset.k), mogslot: b => pick(b.dataset.k, b.dataset.s), mogback: () => { const f = back; back = 0; f(); },
      mogon: b => { const k = b.dataset.k, m = mog(k); put(k, { ...m, on: m.on ? 0 : 1 }); if (b.dataset.at) looks(k); else if (!m.on && !Object.keys(m).some(s => s !== 'on')) looks(k); else c.hero(k); }, mogset: b => { const { k, i } = b.dataset, m = mog(k); put(k, m.on && whole(k, i) ? { on: 1 } : outfit(k, i)); looks(k); },
      mogoff: b => { put(b.dataset.k, { on: mog(b.dataset.k).on ? 1 : 0 }); looks(b.dataset.k); }, mogpick: b => { const { k, s, i } = b.dataset, m = { ...mog(k), on: 1 }; if (i) m[s] = i; else delete m[s]; put(k, m); pick(k, s); },
      prizewear: b => { const { k, i } = b.dataset; put(k, outfit(k, i)); b.disabled = true; b.textContent = 'Worn'; }
    };
    return { list, slot, looks, prize, dress, act, icon, sicon };
  };
})();
