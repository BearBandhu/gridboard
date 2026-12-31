// The screens of an adventure: setting out, the map, camps, merchants, towns, what a battle won, and the end. game.js hands over its tools as g and calls in here; the rules are in venture.js.
window.TOUR = g => {
  const V = VENTURE, { BASE, ITEMS, MAX, XP } = HERO, { FOES, BOARDS } = DATA, { S3, I, svg, esc, put, sheet, store, opt, keep, hero1, G } = g, card = document.getElementById('card'), panel = document.getElementById('panel');
  Object.assign(I, { search: 'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13M15.500 15.500L21 21M10.500 8v2.500l2 1.500', disarm: 'M6 4l7.500 9M18 4l-7.500 9M8 14.500a3 3 0 1 0 0 6 3 3 0 0 0 0-6M16 14.500a3 3 0 1 0 0 6 3 3 0 0 0 0-6' });
  const COIN = 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 8v8M14.500 9.500c-3-2-6 1.500-2.500 2.500s2.500 4.500-2.500 2.500', STAR = I.bless, SKULL = CHART.ICON.hard, LOOK = 'M4 6h16v12H4zM4 7l8 6 8-6', pic = k => g.PIC()[k] || '', J = () => g.J, u = () => g.J.run;
  const FIREI = { rest: 'M4 18V8M4 14h16v4M20 14c0-3-2-4-5-4H9v4M6.500 11.500h.1', train: I.act, scout: I.hide, brew: I.pot }, HELPI = { bed: FIREI.rest, dress: I.cure, bless: I.bless, sword: I.act, word: I.word };
  const felled = () => store.get('felled') || {}, big = () => V.big(J());
  const shutB = B => !!B.lock && !VAULT.marked(B.lock); // a foe nobody can reach yet
  let step = 'who', foe = 0, last = null, stage = '', cast = [], open1 = null, onMove = 0, late = 0;

  // ---------- a scene in the round ----------
  // people: [kind, side, [row, column], what a tap opens]. Built anew only when the place changes.
  function scene(key, id, plan, people, o = {}) {
    CHART.hide(); const bi = V.board(id), new1 = stage !== key + plan; if (new1) { const B = DATA.use(bi, plan); G.S = null; G.load(bi); S3.setBoard(bi); stage = key + plan; S3.home(false); (o.props || []).forEach(([f, at], i) => S3.thing('p' + i, f, at[0] * B.W + at[1])); } else for (const i of [...S3.minis.keys()]) S3.unput(i);
    const W = BOARDS[bi].W; cast = people.map(([kind, side, at, tap], i) => { const t = at[0] * W + at[1]; S3.add({ id: i, kind, side, tile: t, hp: 1, max: 1, cond: {}, ...(o.face && o.face[i] != null ? { face: o.face[i] } : {}), ...(side === 'hero' ? { D: QUEST.sheet(J(), kind) } : {}) }); S3.minis.get(i).tag.hidden = true; return { t, tap }; });
    S3.frame(o.show ? o.show.map(([r, c]) => r * W + c) : cast.map(c => c.t), o.zoom || 1.15); return new1;
  }
  const kit = () => SCENERY.kit;
  function tap(x, y) { const L = cast.filter(c => c.tap), t = S3.hit(x, y, L.map(c => c.t), true), c = L.find(c => c.t === t); if (c) { g.SFX.play('tap'); c.tap(); } }

  // ---------- setting out ----------
  function draft() { const looks = store.get('looks') || {}, made = {}; for (const k in looks) if (BASE[k] && QUEST.mine(looks[k], k)) made[k] = looks[k]; const D = { ...QUEST.fresh('fighter'), lead: '', made, draft: 1, heroes: Object.fromEntries(Object.keys(BASE).map(k => [k, QUEST.fresh1(k, made[k])])) }; D.party = (Array.isArray(opt.trio) ? opt.trio.filter(k => BASE[k] && VAULT.open('cls', k)).slice(0, 3) : []); if (!D.party.length) D.party = ['fighter']; return D; }
  // What beating a boss brings, said before the choice.
  const gives = id => { const S = OUTFIT.SPOILS[id] || {}, L = [S.set && !VAULT.has(S.set) && OUTFIT.SETS[S.set].n, S.cls && !VAULT.open('cls', S.cls) && `the ${BASE[S.cls].cls.toLowerCase()} class`, S.race && !VAULT.open('race', S.race) && `${PEOPLE.RACES[S.race].n.toLowerCase()} heroes`].filter(Boolean); return L.length ? `<p class="lv">First win gives: ${L.join(' and ')}.</p>` : ''; };
  let shut1 = ''; // the locked class that was asked about
  function embark() {
    g.mode = 'embark'; if (!J() || !J().draft) { g.J = draft(); g.embody(); step = 'who'; last = J().party[0]; } const D = J(), P = D.party; panel.classList.remove('paper');
    if (step === 'who') {
      const SP = [[5, 4], [4, 6], [6, 6]]; scene('camp', 'camp', 1, P.map((k, i) => [k, 'hero', SP[i], () => { last = k; embark(); }]), { face: [1.57, -.5, -2.6], show: [[4, 4], [6, 6], [5, 5]], zoom: 1.5 }); const h = BASE[last], d = QUEST.sheet(D, last), old = store.get('journey');
      put(`<h2>Who sets out?</h2><p class="soft">Choose one, two or three. The more you are, the more you will meet.</p>
      <div class="team three nine">${Object.keys(BASE).map(k => `<button data-do="tpick" data-k="${k}" class="${P.includes(k) ? 'in' : ''} ${VAULT.open('cls', k) ? '' : 'shutd'}" aria-pressed="${P.includes(k)}"><img src="${pic(k)}" alt="">${VAULT.open('cls', k) ? '' : svg(I.lock)}${BASE[k].cls}${P.includes(k) ? `<i>${P.indexOf(k) + 1}</i>` : ''}</button>`).join('')}</div>
      <p><b>${esc(h.name)}</b>, ${esc(h.race.toLowerCase())} ${h.cls.toLowerCase()}. ${h.blurb} <span class="soft">${d.hp} hit points, armour class ${d.ac}.</span></p>${shut1 ? `<p class="why" role="status">${svg(I.lock)}<span>${BASE[shut1].cls}. ${VAULT.how('cls', shut1)}</span></p>` : ''}
      <div class="${VAULT.any ? 'three3' : 'two'}"><button class="btn" data-do="tlook" data-k="${last}">Change ${esc(hero1(last))}</button>${VAULT.any ? `<button class="btn" data-do="tmog" data-k="${last}">Transmog</button>` : ''}<button class="btn go" data-do="tfoe">Choose your foe</button></div>
      ${ONLINE.can ? '<button class="btn" data-do="online">Play together with friends</button>' : ''}${window.NINE_BOARDS ? `<button class="soft" style="min-height:36px" data-do="kind">${old && old.xp >= 0 ? `Continue the nine boards, ${old.won.length} won` : 'Play the nine boards instead'}</button>` : ''}`);
    } else {
      const B = V.BIG[foe], plan = 0, n = felled()[B.id] || 0; shut = shutB(B); scene('lair' + B.id, B.lair, plan, [[B.kind, 'foe', B.at[plan]]], { zoom: 1.3 });
      put(`<div class="pick"><button class="ico" data-do="tturn" data-d="-1" aria-label="The foe before">${svg(I.l)}</button><div><h2>${B.name}</h2><p class="lv">${B.title}</p></div><button class="ico" data-do="tturn" data-d="1" aria-label="The next foe">${svg(I.r)}</button></div>
      <div class="dots" role="img" aria-label="Foe ${foe + 1} of ${V.BIG.length}">${V.BIG.map((b, i) => `<i class="${felled()[b.id] ? 'won' : ''} ${i === foe ? 'on' : ''}"></i>`).join('')}</div>
      <p>${B.t}</p>${shut ? `<p class="why">${svg(I.lock)}<span>Nobody knows the way there yet. ${B.how1}</span></p>` : `<p class="soft">${B.how}</p>${gives(B.id)}`}
      <p><span class="skulls" role="img" aria-label="Danger ${B.toll} of 4">${[1, 2, 3, 4].map(i => `<svg viewBox="0 0 24 24" class="${i <= B.toll ? '' : 'no'}"><path d="${SKULL}"/></svg>`).join('')}</span> <span class="soft">On the way: ${B.hosts.map(h => V.HOSTS[h].n.toLowerCase()).join(', ')}.</span>${n ? ` <span class="felled">Beaten ${n === 1 ? 'once' : n + ' times'}.</span>` : ''}</p>
      <div class="two"><button class="btn" data-do="tback">Back</button><button class="btn go" data-do="tgo" ${shut ? 'disabled' : ''}>Set out</button></div>`);
    }
  }
  function setOut() {
    if (shutB(V.BIG[foe])) return;
    const D = J(), P = D.party; opt.trio = P.slice(); keep(); D.lead = P[0]; for (const k of Object.keys(D.heroes)) if (!P.includes(k)) { delete D.heroes[k]; delete D.made[k]; } if (D.made[D.lead]) { D.me = D.made[D.lead]; delete D.made[D.lead]; } delete D.draft; V.begin(D, V.BIG[foe].id); stage = ''; g.embody(); g.SFX.play('win'); g.keepJ(); g.title();
  }

  // ---------- the map ----------
  const live = () => u().jobs.filter(j => !j.done && !j.lost);
  function band() { const st = V.state(J()); return `<div class="band2">${J().party.map(k => { const s = st[k], f = s.hp / s.max; return `<button class="hp1 ${f < .4 ? 'low' : ''}" style="--hp:${100 * f}%" data-do="hero" data-k="${k}" aria-label="${esc(hero1(k))}, ${s.hp} of ${s.max} hit points"><img src="${pic(k)}" alt="">${QUEST.todo(J(), k).length ? '<u></u>' : ''}</button>`; }).join('')}<div class="own"><span aria-label="Level ${g.lv()}">${svg(STAR)}${g.lv()}</span><span aria-label="${J().gold} gold">${svg(COIN)}${J().gold}</span><span aria-label="${J().pots} potions">${svg(I.pot)}${J().pots}</span></div></div>`; }
  const WHAT = {
    fight: n => `${V.HOSTS[n.host].n} on open ground.`, hard: n => `${V.HOSTS[n.host].n}, dug in and led by someone worse. Win, and you choose one of three rewards.`,
    raid: n => `${V.HOSTS[n.host].n} hold it, room by room, with a master at the end. There will be traps, and they do not care who steps on them. There are chests inside, and you choose one of three rewards after.`,
    event: () => 'Nobody can tell you what happens here. It may help, it may cost you, and it may come to blows.', camp: () => 'Dry ground and firewood. You have time for one thing: sleep, train, scout ahead or brew potions.', shop: n => ({ pedlar: 'Sells a little of everything, and gossip.', arms: 'Sells weapons and armour.', curios: 'Sells boots and charms.' })[n.who], town: () => 'An inn, three shops, and people who need something done.'
  };
  function note(n) {
    const k = CHART.sort(n), y = n.w ? null : V.prize(J(), n), B = big(), here = u().path.includes(n.id), open = V.open(J()).includes(n.id), F = n.t === 'boss' ? [B.kind] : n.host ? V.HOSTS[n.host].face : [];
    return `<div class="spot"><div><p class="sort">${n.t === 'boss' ? 'Your foe waits here' : CHART.NAME[k]}</p><h2>${esc(n.name[0].toUpperCase() + n.name.slice(1))}</h2></div><p>${n.t === 'boss' ? B.how : n.w ? WORLD.what(J(), n) : WHAT[n.t](n)}</p>${n.t === 'boss' ? lairNote(B) : ''}${here ? '' : gossip(n)}
    ${F.length ? `<div class="faces">${F.map(f => `<img src="${pic(f)}" alt="${FOES[f].name}">`).join('')}</div>` : ''}${['fight', 'hard', 'raid', 'boss'].includes(n.t) && !n.w && !here ? g.watch(V.watchful(n)) : ''}${y && y.xp ? `<p class="pays"><span>${svg(STAR)}about ${y.xp} XP</span><span>${svg(COIN)}about ${y.gold}</span>${n.t === 'fight' ? '' : `<span>${svg(I.open)}${n.t === 'raid' ? 'chests and a reward' : 'a reward'}</span>`}</p>` : ''}${here ? '<p class="soft">You have been here.</p>' : open ? '' : `<p class="soft">${aloof(n)}</p>`}</div>`;
  }
  // What is going on in the world: at the lair, and what people say about a stop.
  const lairNote = B => { const w = u().w; return `${B.was ? `<p class="soft">${esc(B.was)} held this place when you set out.</p>` : ''}${w && w.aid ? `<p class="lv">${esc(w.aid.t)}</p>` : ''}`; }, rumourAt = n => n.rum != null && u().w && u().w.R.find(r => r.id === n.rum), gossip = n => { const r = rumourAt(n); return r ? `<p class="gossip">${svg(CHART.ICON.rumour)}<span><b>A rumour.</b> ${esc(r.t)}</span></p>` : ''; };
  const WHO = { start: 'the innkeeper where you slept before you set out', shop: 'the merchant', town: 'someone in town', foe: 'a foe who did not know you were listening', letter: 'someone you met on the road' }, STATE = { heard: 'Nobody knows if it is true. Go there and find out.', true: 'It was true.', false: 'It was false.', cold: 'It had been true, but it was over when you came.', past: 'You never went to look.' };
  function news() {
    const X = WORLD.report(J()), row = r => `<li class="${r.st}">${svg(CHART.ICON.rumour)}<span class="grow">${esc(r.t)}<small>From ${WHO[r.from]}. ${STATE[r.st]}</small></span>${r.st === 'heard' && g.mode === 'chart' ? `<button class="btn slim" data-do="tshow" data-i="${r.at}" aria-label="Show ${esc(r.place)} on the map">Show</button>` : ''}</li>`, L = X.R.slice().reverse(), log = X.log.filter((l, i) => X.log.findIndex(m => m.t === l.t) === i);
    sheet(`<h2>News of the world</h2>${X.known ? `<div class="world">${svg(CHART.ICON[X.icon])}<div><b>${X.n}</b><p>${esc(X.now)}</p></div></div>${X.side ? `<p class="lv">You have taken the side of ${WORLD.SIDE[X.side].n}.</p>` : ''}` : '<p>As far as you know, the world is quiet. Merchants and people in towns hear things first, and foes talk when they think that nobody is listening.</p>'}
    ${L.length ? `<h3>Rumours</h3><ul class="jobs rumours">${L.map(row).join('')}</ul>` : ''}${log.length ? `<h3>What you know</h3><ul class="news">${log.map(l => `<li>${esc(l.t)}</li>`).join('')}</ul>` : ''}<button class="btn go" data-do="close">Done</button>`);
  }
  // Read out once, back on the map.
  function tidings() { const w = u().w, t = w && w.tell && w.tell[0]; if (!t || ONLINE.knows(t)) return false; sheet(`${t.k && pic(t.k) ? `<img class="bigface" src="${pic(t.k)}" alt="">` : ''}<h2 style="text-align:center">${esc(t.h)}</h2>${t.t.split('\n\n').map(p => `<p>${esc(p)}</p>`).join('')}<button class="btn go" data-do="theard">Go on</button>`); card.dataset.lock = 1; g.SFX.play('step'); return true; }
  const aloof = n => { const at = V.node(J()), reach = id => { const S = new Set(at ? at.to : u().map.filter(m => m.r === 0).map(m => m.id)), Q = [...S]; while (Q.length) for (const t of V.node(J(), Q.pop()).to) if (!S.has(t)) { S.add(t); Q.push(t); } return S.has(id); }; return reach(n.id) ? `${n.r - (at ? at.r : -1)} stops from here. The golden stones show a way.` : 'No path from here leads there.'; };
  const chartOpts = () => ({ pic, fast: opt.fast, pick: () => { g.SFX.play('tap'); chart1(); }, again: () => ONLINE.takes('tmove') || act.tmove(), step: () => g.SFX.play('step'), sized: chart1 });
  function chart(first) {
    g.mode = 'chart'; stage = ''; G.S = null; if (CHART.show(J(), chartOpts()) || first) { chart1(); CHART.scroll(false); } else chart1();
  }
  function chart1() {
    const w = u().now, s = g.saved, n = CHART.sel != null ? V.node(J(), CHART.sel) : null, at = V.node(J()), open = V.open(J()), b = g.boons(), L = live().length; panel.classList.add('paper'); let body, go;
    if (s || w) { body = `<div class="spot"><h2>${esc(at.name[0].toUpperCase() + at.name.slice(1))}</h2>${s || J().road && J().road.on ? '' : g.watch(V.watchful(at))}<p>${s ? 'The battle here is not over.' : 'They have not seen you yet.'}</p></div>`; go = `<button class="btn go grow" data-do="${s ? 'resume' : 'tfight'}">${s ? 'Back to the battle' : 'Go in'}</button>`; }
    else if (n) { body = note(n); go = `<button class="btn go grow" data-do="tmove" ${open.includes(n.id) ? '' : 'disabled'}>${n.t === 'boss' ? 'To the lair' : 'Go here'}</button>`; }
    else body = `<p>${u().at == null ? `The road to ${esc(big().place)} starts here. Tap a stop to see what waits there.` : open.length > 1 ? `${['', 'One way', 'Two ways', 'Three ways'][open.length] || 'Many ways'} on from here. Tap a stop to see what waits there.` : 'One way on from here. Tap it to see what waits there.'}</p>`;
    put(`${band()}${b ? `<p class="lv">${b}</p>` : ''}${body}<div class="row four"><button class="btn ${go ? '' : 'grow'}" data-do="party">Party</button><button class="btn ${go ? '' : 'grow'}" data-do="tjobs">Jobs${L ? ' ' + L : ''}</button><button class="btn ${go ? '' : 'grow'}" data-do="tnews">News${u().w && u().w.R.some(r => r.st === 'heard') ? ' ' + u().w.R.filter(r => r.st === 'heard').length : ''}</button>${go || ''}</div>`); CHART.pads(panel.offsetHeight); CHART.keep();
  }
  async function move() {
    const id = CHART.sel; if (id == null || g.mode !== 'chart' || !V.open(J()).includes(id)) return; if (!ONLINE.on && g.growth()) { onMove = 1; return; } if (V.wayside(J(), id)) return halfway(id); const my = g.next(), way = CHART.walk(id); g.mode = 'busy'; V.go(J(), id); g.keepJ(); put(band() + `<p>${esc(V.node(J()).name)}.</p>`); CHART.pads(panel.offsetHeight); await way; if (my !== g.run) return; CHART.sel = null; arrive();
  }
  // Something comes up between two stops. The party stops halfway, and walks the rest when it is over.
  async function halfway(id) { const my = g.next(), way = CHART.walk(id, 0, .52); g.mode = 'busy'; g.keepJ(); put(band() + '<p>There is somebody on the road.</p>'); CHART.pads(panel.offsetHeight); await way; if (my !== g.run) return; CHART.sel = null; stage = ''; CHART.hide(); panel.classList.remove('paper'); g.roadScene(); }
  // After an encounter: on to where the party was going, or to what is left to do at the stop. Gives false when there is nothing more.
  function resume() {
    const R = u(), id = R.bound; if (id == null) { if (!R.now || !R.now.then) return false; V.leave(J()); g.keepJ(); stage = ''; arrive(); return true; }
    delete R.bound; if (g.saved || !V.open(J()).includes(id)) return false; onward(id); return true;
  }
  async function onward(id) { panel.classList.add('paper'); stage = ''; G.S = null; CHART.show(J(), chartOpts()); CHART.scroll(false); const my = g.next(), way = CHART.walk(id, .52, 1); g.mode = 'busy'; V.go(J(), id); g.keepJ(); put(band() + `<p>${esc(V.node(J()).name)}.</p>`); CHART.pads(panel.offsetHeight); await way; if (my !== g.run) return; CHART.sel = null; if (ONLINE.on || !g.growth()) arrive(); else late = 1; }
  function arrive() { const w = u().now; if (['fight', 'hard', 'raid', 'boss'].includes(w.t)) return fight(); if (w.t === 'event' && !w.quiet) { CHART.hide(); panel.classList.remove('paper'); return g.roadScene(); } stop(); }
  function fight() { const { bi, M } = V.muster(J()); CHART.hide(); panel.classList.remove('paper'); stage = ''; g.battle(bi, M); }

  // ---------- camps, merchants and towns ----------
  const NEWS = w => w.news.length ? `<ul class="news">${w.news.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '';
  function stop() {
    const due = errands(); if (due) setTimeout(() => { if (g.mode === 'stop') sheet(`<h2>An errand is done</h2>${due}<button class="btn go" data-do="close">Done</button>`); }, 0);
    const w = u().now, n = V.node(J()), P = J().party; g.mode = 'stop'; panel.classList.remove('paper');
    if (w.t === 'camp') {
      const SP = [[5, 4], [4, 6], [6, 6]]; scene('camp', 'camp', 1, P.map((k, i) => [k, 'hero', SP[i], () => g.heroSheet(k)]).concat((w.folk || []).map((f, i) => [f.who, 'other', [[6, 3], [3, 4]][i], () => folk(i)])), { face: [1.57, -.5, -2.6].slice(0, P.length).concat(.9), show: [[4, 4], [6, 6], [5, 5]], zoom: 1.35 }); const Fc = w.folk || [], sits = Fc.map((f, i) => `<button data-do="tfolk" data-i="${i}"><img src="${pic(f.who)}" alt=""><span class="grow"><b>Somebody is sitting at your fire</b><small>${f.taken ? 'You have taken this on' : 'It has a scarf on, and it would like a word'}</small></span>${f.taken ? '' : '<span class="new">Job</span>'}</button>`).join('');
      return put(`<h2>${esc(n.name)}</h2>${band()}${w.did ? `<p>${esc(w.say)}</p>${sits ? `<div class="who3">${sits}</div>` : ''}<div class="two"><button class="btn" data-do="party">Party</button><button class="btn go" data-do="tleave">Break camp</button></div>` : `<p>The fire is lit. There is time for one thing before it gets light.</p><div class="who3">${sits}${Object.entries(V.FIRE).map(([k, F]) => { const off = F.off && F.off(J()); return `<button data-do="tcamp" data-k="${k}" ${off ? 'disabled' : ''}>${svg(FIREI[k])}<span class="grow"><b>${F.n}</b><small>${off || F.d}</small></span></button>`; }).join('')}</div>`}`);
    }
    if (w.quiet) { scene('quiet', 'track', 0, P.map((k, i) => [k, 'hero', [[7, 5], [8, 4], [8, 6]][i]]), { show: [[5, 4], [8, 5]] }); return put(`<h2>${esc(n.name)}</h2><p>Nothing happens. It is so quiet that you find ${w.found === 'pot' ? 'a healing potion in the grass, unbroken' : `a purse in the grass with ${w.gold} gold in it`}, and nobody comes looking for it.</p><button class="btn go" data-do="tleave">Go on</button>`); }
    const F = w.folk || [], row = (k, t, d, x) => `<button data-do="${x}"><img src="${pic(k)}" alt=""><span class="grow"><b>${t}</b><small>${d}</small></span>`;
    if (w.t === 'shop') scene('shop' + n.who, 'track', 0, [[w.shops[0].kind, 'other', [5, 5], () => shop(0)], ...P.map((k, i) => [k, 'hero', [[7, 5], [8, 4], [8, 6]][i], () => g.heroSheet(k)])], { props: [[() => [kit().stall(1)], [4, 4]], [() => [kit().crates()], [5, 7]]], show: [[4, 4], [8, 6]], zoom: 1.35 });
    else { const SP = [[8, 4], [5, 6], [6, 11], [9, 10]], FP = [[9, 6], [8, 9]]; scene('town', 'market', 0, [...w.shops.map((s, i) => [s.kind, 'other', SP[i], () => shop(i)]), ...F.map((f, i) => [f.who, 'other', FP[i], () => folk(i)]), ...P.map((k, i) => [k, 'hero', [[10, 7], [10, 8], [11, 8]][i], () => g.heroSheet(k)])], { props: [[() => [kit().stall(0)], [7, 3]], [() => [kit().stall(1)], [4, 5]], [() => [kit().crates()], [5, 11]]], show: [[4, 5], [11, 9]], zoom: 1 }); }
    const sells = s => [s.items.length && [...new Set(s.items.map(i => ({ weapon: 'weapons', off: 'shields and wands', bow: 'bows', armour: 'armour', head: 'headgear', hands: 'gloves', back: 'cloaks', boots: 'boots', charm: 'charms' })[ITEMS[i].slot]))].join(', '), s.pots && 'healing potions', ...s.help.map(h => V.HELP[h].n.toLowerCase())].filter(Boolean).join(', ') || 'Sold out';
    if (w.t === 'shop') return put(`<h2>${esc(n.name)}</h2>${band()}${NEWS(w)}<p>${esc(w.shops[0].say)}</p>${word()}<button class="btn" data-do="tshop" data-i="0">See what is for sale</button><div class="two"><button class="btn" data-do="party">Party</button><button class="btn go" data-do="tleave">Back to the road</button></div>`);
    put(`<h2>${esc(n.name)}</h2>${band()}${NEWS(w)}<div class="who3 long">${w.shops.map((s, i) => row(s.kind, s.n, cap1(sells(s)), `tshop" data-i="${i}`) + '</button>').join('')}${F.map((f, i) => row(f.who, f.t, f.taken ? 'You have taken this on' : f.ask, `tfolk" data-i="${i}`) + (f.taken ? '' : '<span class="new">Job</span>') + '</button>').join('')}${word().replace(/^<div[^>]*>|<\/div>$/g, '')}</div><div class="two"><button class="btn" data-do="party">Party</button><button class="btn go" data-do="tleave">Back to the road</button></div>`);
  }
  // Somebody at this stop has heard something.
  const word = () => { const w = u().now, k = w.word; if (!k || k === 'ask' && !WORLD.canHear(J())) return ''; const who = w.t === 'town' ? 'maid' : w.shops[0].kind; return `<div class="who3 ask"><button data-do="tword"><img src="${pic(who)}" alt=""><span class="grow"><b>${k === 'ask' ? 'Ask what they have heard' : 'The rumour you heard'}</b><small>${k === 'ask' ? 'It may be true, and it may not' : 'Marked on your map'}</small></span>${k === 'ask' ? '<span class="new">Rumour</span>' : ''}</button></div>`; };
  function heard() { const w = u().now, r = w.word === 'ask' ? V.rumour(J()) : u().w.R.find(r => r.id === w.word), who = w.t === 'town' ? 'maid' : w.shops[0].kind; g.keepJ(); if (!r) { stop(); return; } sheet(`<div class="row"><img class="face full" src="${pic(who)}" alt=""><div class="grow"><h2>A rumour</h2></div></div><p class="speech">"${esc(r.t)}"</p><p class="soft">People say all sorts of things. ${esc(cap1(V.node(J(), r.at).name))} is marked on your map. The only way to know is to go there.</p><button class="btn go" data-do="close">Done</button>`); }
  const cap1 = t => t[0].toUpperCase() + t.slice(1);
  function shop(i) {
    const s = u().now.shops[i], same = card.dataset.at === 'shop' && !document.getElementById('sheet').hidden, y = card.scrollTop, D = J(); open1 = i;
    const line = (id, ic, n, d, c, off, who = '') => `<li class="item">${svg(ic)}<span class="grow"><b>${n}</b><small>${off || d}</small></span>${who}<button class="btn slim" data-do="tbuy" data-i="${id}" aria-label="Buy ${n} for ${c} gold" ${D.gold < c || off ? 'disabled' : ''}>${c}</button></li>`;
    const L = [...s.help.map(h => { const H = V.HELP[h]; return line(h, HELPI[h], H.n, H.d, H.c(D), H.off(D)); }), ...(s.pots ? [line('potion', I.pot, 'Healing potion', `Restores 2d4+2. You carry ${D.pots}, and there ${s.pots === 1 ? 'is one' : 'are ' + s.pots} here.`, V.POT)] : []), ...s.items.map(k => line(k, g.W.icon(k), ITEMS[k].n, ITEMS[k].d, ITEMS[k].cost, '', g.wearers(k)))], buys = V.SHOPS[s.id] ? V.SHOPS[s.id].slots.length : 1;
    sheet(`<div class="row"><img class="face" src="${pic(s.kind)}" alt=""><h2 class="grow">${s.n}</h2><b class="lv">${D.gold} gold</b></div><p>${esc(s.say)}</p><ul class="items">${L.join('') || '<li class="item">Nothing left.</li>'}</ul>${buys && D.bag.length ? `<h3>Sell from your bag</h3><ul class="items">${D.bag.map(k => `<li class="item">${svg(g.W.icon(k))}<span class="grow"><b>${ITEMS[k].n}</b><small>${ITEMS[k].d}</small></span><button class="btn slim" data-do="tsell" data-i="${k}" aria-label="Sell ${ITEMS[k].n} for ${ITEMS[k].cost >> 1} gold">+${ITEMS[k].cost >> 1}</button></li>`).join('')}</ul>` : ''}<div class="two"><button class="btn" data-do="party">Party</button><button class="btn go" data-do="close">Done</button></div>`); card.dataset.at = 'shop'; if (same) card.scrollTop = y;
  }
  function folk(i) { const f = u().now.folk[i], full = live().length >= 3; sheet(`<div class="row"><img class="face full" src="${pic(f.who)}" alt=""><div class="grow"><h2>${esc(f.t)}</h2></div></div><p>${esc(f.say)}</p><p><b>${esc(f.ask)}</b></p><p class="lv">${Math.round(gapAt(f.pay) / 5) * 5 ? `About ${Math.round(gapAt(f.pay) / 5) * 5} XP and ` : ''}${f.pay.gold} gold${f.pay.item ? ', and something out of the family chest' : ''}.</p>${f.taken ? '<p class="soft">You have taken this on.</p><button class="btn go" data-do="close">Done</button>' : `${full ? '<p class="soft">Three jobs at a time is all anyone will trust you with.</p>' : ''}<div class="two"><button class="btn" data-do="close">Not now</button><button class="btn go" data-do="ttake" data-i="${i}" ${full ? 'disabled' : ''}>Take the job</button></div>`}`); }
  const gapAt = p => { const l = Math.min(4, Math.floor(Math.min(5, 1 + p.d * .4))); return (XP[l] - XP[l - 1]) * p.f; };
  const JI = { hunt: SKULL, deliver: LOOK, escort: I.party, relic: I.bell || I.free, clean: I.dodge, sprung: CHART.ICON.dungeon };
  const jobRow = j => `<li>${svg(JI[j.k])}<span class="grow"><b>${esc(j.t)}</b><small>${j.done ? 'Done' : j.lost ? 'Failed' : esc(j.ask) + (j.k === 'hunt' ? ` ${j.had} so far.` : '')}</small></span><span class="lv">${j.done || j.lost ? '' : j.pay.gold + ' gold'}</span></li>`;
  function jobs() { const L = u().jobs; sheet(`<h2>Jobs</h2>${L.length ? `<ul class="jobs">${[...live(), ...L.filter(j => j.done || j.lost)].map(jobRow).join('')}</ul>` : '<p>Nobody has asked you for anything yet. People in towns will.</p>'}<button class="btn go" data-do="close">Done</button>`); }

  // ---------- the party between battles ----------
  function party() {
    const D = J(), st = V.state(D), s = g.saved, can = !!V.healer(D);
    sheet(`<div class="row"><h2 class="grow">Your party</h2><b class="lv">${D.gold} gold, ${D.pots} potion${D.pots === 1 ? '' : 's'}</b></div>${g.xpBar()}${D.party.map(k => { const d = QUEST.sheet(D, k), v = st[k], hurt = v.hp < v.max; return `<div class="vit"><div class="row"><button class="item grow" data-do="hero" data-k="${k}"><img class="face sm" src="${pic(k)}" alt=""><span class="grow"><b>${esc(d.name)}</b><small>${d.cls}, armour class ${d.ac}${v.full ? `. Spell slots <span class="pips" aria-label="${v.slots.join(' and ')} left">${v.full.map((n, i) => '●'.repeat(v.slots[i]) + '○'.repeat(n - v.slots[i])).join(' ')}</span>` : ''}${QUEST.todo(D, k).length ? '<br><span style="color:var(--gold)">Has a choice to make</span>' : ''}</small></span></button>${s || !hurt ? '' : `<button class="btn slim" data-do="tdrink" data-k="${k}" ${D.pots ? '' : 'disabled'}>Potion</button>${can ? `<button class="btn slim" data-do="tcure" data-k="${k}">Cure</button>` : ''}`}</div><div class="bar"><b style="width:${100 * v.hp / v.max}%"></b><span>${v.hp} / ${v.max} hit points</span></div></div>`; }).join('')}
    ${s ? '<p class="soft">Nothing can be changed until this battle ends.</p>' : '<p class="soft">Health and spell slots carry over from battle to battle. Tap a hero to change what they wear.</p>'}
    <h3>Bag</h3>${D.bag.length ? `<ul class="items">${D.bag.map(i => `<li class="item">${svg(g.W.icon(i))}<span class="grow"><b>${ITEMS[i].n}</b><small>${ITEMS[i].d}</small></span>${g.wearers(i)}</li>`).join('')}</ul>` : '<p class="soft">Empty.</p>'}<button class="btn go" data-do="closeup">Done</button>`);
  }

  // ---------- after a battle, and the end ----------
  function ended() {
    const S = G.S, r = V.settle(J(), S); ONLINE.quiet = 1; won(r); ONLINE.quiet = 0; ONLINE.ended(r); }
  // What the battle brought, for whoever is looking.
  function won(r) {
    const S = G.S, B = big(); let extra = r.win && r.last ? (VAULT.mark('elder') ? `<p class="lv">A new foe can be hunted: ${esc(V.BIG.find(b => b.lock === 'elder').name.replace(/^The /, 'the '))}. You will find it where you choose your foe.</p>` : '') + gift(VAULT.spoil(r.last)) : ''; extra += errands(); if (r.win && r.t === 'boss') { const f = felled(); f[B.id] = (f[B.id] || 0) + 1; store.set('felled', f); u().prize = VAULT.spoil(B.id); } g.keepJ(); g.SFX.play(r.win ? 'win' : 'lose'); card.dataset.lock = 1; if (u().over) return over(extra);
    const L = [r.found, r.item && ITEMS[r.item].n, ...r.chests].filter(Boolean);
    sheet(`<h2>Victory</h2><p>${esc(cap1(V.node(J()).name))} is quiet again after ${S.round} round${S.round > 1 ? 's' : ''}. ${r.xp ? r.xp + ' XP and ' : ''}${r.gold} gold.${r.fell.length ? ` ${r.fell.map(k => esc(hero1(k))).join(' and ')} fell, and ${r.fell.length > 1 ? 'get' : 'gets'} up again, badly hurt.` : ''}</p>${g.xpBar()}
    ${L.length ? `<p><b>Found:</b> ${L.map(esc).join(', ')}.</p>` : ''}${r.news.length ? `<ul class="news">${r.news.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}${r.heard ? `<p class="gossip">${svg(CHART.ICON.rumour)}<span><b>Overheard.</b> Before it began, one of them was saying: "${esc(r.heard.t)}" It is marked on your map.</span></p>` : ''}${r.now > r.was ? g.risen(r.was, r.now) : ''}
    ${extra}${J().pick ? `<h3>Choose one reward</h3><ul class="items">${J().pick.map(g.pickRow).join('')}</ul>` : '<button class="btn go" data-do="onward">Continue</button>'}`);
  }
  const epilogue = () => { const X = u().w && WORLD.report(J()); if (X && X.known && !X.end && u().w.st === 3 && u().w.ev === 'mind') return `<p class="soft">${esc(X.n)}: ${esc(X.now)}</p>`; return X && X.known && X.end && X.end !== 'cold' ? `<p class="soft">${esc(X.n)}: ${esc(X.now)}</p>` : ''; };
  // A reward as a card. Nothing when it is not new.
  const gift = r => r && (r.set || r.cls && BASE[r.cls] || r.race && PEOPLE.RACES[r.race]) ? g.W.prize(r, ONLINE.own || J().party[0]) : '';
  // Errands for the Hushkin that are done go into the player's own collection, once each.
  function errands() {
    let n = 0; for (const j of u().jobs) if (j.keep && j.done && VAULT.mark('q:' + j.keep)) n++; if (!n) return ''; const had = VAULT.list('q:').length, all = WORLD.NEED;
    return `<p class="lv">${had >= all ? 'The Hushkin has run out of errands.' : `The Hushkin is pleased, as far as anyone can tell. That is ${had} of ${all} errands.`}</p>${had >= all ? gift(VAULT.spoil('keeper')) : ''}`;
  }
  function over(extra = '') {
    const R = u(), B = big(), won = R.over === 'won', n = V.node(J()), by = won ? '' : R.over === 'left' ? 'You turn back, and the road goes on without you.' : n.t === 'boss' ? `${B.name} is still there in the morning. You are not.` : `It ends at ${n.name.replace(/^The /, 'the ')}, ${n.r >= R.rows ? 'in sight' : `${R.rows - n.r} stop${R.rows - n.r === 1 ? '' : 's'} short`} of ${B.name.replace(/^The /, 'the ')}.`; card.dataset.lock = 1; g.mode = 'over';
    sheet(`<img class="bigface ${won ? '' : 'lost'}" src="${pic(B.kind)}" alt=""><h2 style="text-align:center">${won ? `${B.name} is beaten` : 'The adventure ends here'}</h2><p>${won ? B.won : by}</p>${epilogue()}${extra}${won && OUTFIT.SPOILS[B.id] ? g.W.prize(R.prize || { id: B.id }, ONLINE.own || J().party[0]) : ''}<div class="tally"><div><b>${R.path.length}</b>stops</div><div><b>${R.kills}</b>foes beaten</div><div><b>${R.jobs.filter(j => j.done).length}</b>jobs done</div><div><b>${R.sprung}</b>caught in traps</div></div><div class="row" style="justify-content:center">${J().party.map(k => `<img class="face" src="${pic(k)}" alt="${esc(hero1(k))}">`).join('')}<p class="grow">Level ${g.lv()}, with ${J().gold} gold.</p></div><button class="btn go" data-do="tnew">${ONLINE.on ? 'Back to the tavern' : 'New adventure'}</button>`);
  }
  // ---------- which screen now ----------
  function show() {
    if (ONLINE.lobby) return ONLINE.show();
    const D = J(), R = D && D.run; if (!R || R.over && R.seen) { stage = ''; if (R) g.J = null; return embark(); } if (R.w === undefined) WORLD.state(D); if (R.over) { G.S = null; CHART.show(D, { pic, pick() { } }); CHART.scroll(false); panel.hidden = true; return over(); }
    if (g.saved) return chart(1); if (R.now && R.now.done) V.leave(D);
    if (D.road && D.road.on) { panel.classList.remove('paper'); CHART.hide(); return g.roadScene(); } delete R.bound; if (R.now && R.now.t === 'event' && !R.now.quiet) V.leave(D); if (R.now && !['fight', 'hard', 'raid', 'boss'].includes(R.now.t)) { if (!ONLINE.on || g.mode !== 'stop') stage = ''; stop(); return more(); } chart(); if (R.at != null || J().pick) more();
  }
  const more = () => { if (ONLINE.on && (!document.getElementById('sheet').hidden || R1())) return; if (J().pick) { card.dataset.lock = 1; return sheet(`<h2>Choose one reward</h2><ul class="items">${J().pick.map(g.pickRow).join('')}</ul>`); } if (!g.growth() && g.mode === 'chart' && !g.saved && !(u() && u().now)) tidings(); };
  // Online, the way into a battle comes from the leader at once, so nothing else is asked first.
  const R1 = () => { const w = u() && u().now; return !!w && ['fight', 'hard', 'raid', 'boss'].includes(w.t) && !J().pick; };
  const act = {
    tnews: () => news(), tshow: b => { const id = +b.dataset.i; g.close(); CHART.sel = id; CHART.draw(); chart1(); CHART.scroll(true, id); }, tword: () => heard(), theard: () => { ONLINE.told(u().w.tell[0]); if (!ONLINE.guest) { u().w.tell.shift(); g.keepJ(); } delete card.dataset.lock; g.close(); if (g.mode === 'chart') tidings(); },
    tmog: b => g.W.looks(b.dataset.k, () => { delete card.dataset.lock; g.close(); }), tpick: b => { const k = b.dataset.k; if (!VAULT.open('cls', k)) { shut1 = k; return embark(); } shut1 = ''; const P = J().party, i = P.indexOf(k); if (i >= 0 && last !== k) last = k; else if (i >= 0) { if (P.length > 1) { P.splice(i, 1); last = P[P.length - 1]; } } else { if (P.length === 3) P.pop(); P.push(k); last = k; } embark(); const n = panel.querySelector(`[data-k=${k}]`); n && n.focus({ preventScroll: true }); },
    tlook: b => MAKER.edit(J(), b.dataset.k, me => { store.set('looks', { ...store.get('looks'), [me.kind]: me }); g.embody(); stage = ''; embark(); }), tfoe: () => { step = 'foe'; const f = felled(), i = V.BIG.findIndex(b => !f[b.id] && !shutB(b)); foe = i < 0 ? 0 : i; embark(); }, tback: () => { step = 'who'; embark(); }, tturn: b => { foe = (foe + +b.dataset.d + V.BIG.length) % V.BIG.length; embark(); }, tgo: setOut,
    tmove: () => move(), tfight: () => fight(), tjobs: () => jobs(), tcamp: b => { if (V.camp(J(), b.dataset.k)) { g.SFX.play('heal'); g.keepJ(); stop(); g.growth(); } }, tleave: () => { V.leave(J()); g.keepJ(); stage = ''; g.title(); }, tshop: b => shop(+b.dataset.i), tfolk: b => folk(+b.dataset.i),
    tbuy: b => { if (V.buy(J(), u().now.shops[open1], b.dataset.i)) { g.SFX.play('heal'); g.keepJ(); } shop(open1); }, tsell: b => { QUEST.sell(J(), b.dataset.i); V.state(J()); g.keepJ(); shop(open1); }, ttake: b => { V.take(J(), u().now.folk[+b.dataset.i]); g.SFX.play('heal'); g.keepJ(); g.close(); },
    tdrink: b => { if (V.drink(J(), b.dataset.k)) g.SFX.play('heal'); g.keepJ(); party(); }, tcure: b => { if (V.cure(J(), b.dataset.k)) g.SFX.play('holy'); g.keepJ(); party(); }, tnew: () => { u().seen = 1; g.keepJ(); g.lockEnd(); stage = ''; g.title(); },
    tquit: () => { u().over = 'left'; g.saved = null; g.keepJ(); g.lockEnd(); g.title(); }
  };
  // Somebody else's screen showed the party walking: the same here.
  async function walkIn(id, a, b) { const my = g.next(); panel.classList.add('paper'); stage = ''; G.S = null; g.mode = 'busy'; CHART.show(J(), chartOpts()); CHART.sel = null; CHART.scroll(false); put(band() + `<p>${b < 1 ? 'There is somebody on the road.' : esc(V.node(J(), id).name) + '.'}</p>`); CHART.pads(panel.offsetHeight); await CHART.walk(id, a, b); return my === g.run; }
  return { shop: (i = open1) => shop(i), get at() { return open1; }, heard, stop, fight, walkIn, won, over, act, show, party, ended, tap, home: ['embark', 'chart', 'stop'], resume, refresh() { if (late && g.mode === 'busy') { late = 0; return arrive(); } if (g.mode === 'embark') embark(); else if (g.mode === 'chart') { if (onMove) { onMove = 0; return void move(); } chart1(); } else if (g.mode === 'stop') stop(); }, reset() { stage = ''; CHART.hide(); panel.classList.remove('paper'); } };
};
