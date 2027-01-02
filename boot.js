window.HUSH = 1; // people.js draws the Hushkin
// The first screen: play alone or together. The scripts of the game are loaded after the choice.
{
  const $ = id => document.getElementById(id), DRAW = ['sculpt.js', 'relief.js', 'clay.js', 'forge.js', 'body.js', 'cloth.js', 'heads.js', 'hair.js', 'armour.js', 'people.js'], SCENE = ['landmarks.js', 'cards.js', 'houses.js', 'terrain.js', 'frame.js', 'scenery.js'];
  const MODES = {
    roguelike: { save: 'gridboard.run', at: J => J.run && !J.run.over ? `On the road, stop ${J.run.path.length} of ${J.run.rows + 1}` : '', css: ['rogue/style.css', 'rogue/chart.css', 'rogue/online.css'], js: ['rogue/data.js', 'rogue/layouts.js', 'rogue/raids.js', 'rogue/spells.js', 'classes.js', 'gear.js', 'rogue/heroes.js', 'rogue/rules.js', 'slain.js', 'powers.js', 'elements.js', 'ground.js', 'homes.js', 'rogue/road.js', 'rogue/venture.js', 'rogue/world.js', 'rogue/hush.js', 'rogue/shares.js', ...DRAW, 'rogue/foes.js', 'rogue/strangers.js', 'rogue/hush-art.js', 'minis.js', ...SCENE, 'rogue/boards.js', 'rogue/mods.js', 'vfx.js', 'corpse.js', 'stage.js', 'wind.js', 'table.js', 'surface.js', 'portraits.js', 'rogue/portraits.js', 'vault.js', 'wardrobe.js', 'maker.js', 'sight.js', 'rogue/stealth.js', 'rogue/land.js', 'rogue/chart.js', 'rogue/net.js', 'rogue/tavern.js', 'rogue/online.js', 'rogue/tour.js', 'rogue/game.js'] }
  };
  // The tab remembers the mode, so a reload or a new version of the page comes back to the same game.
  const tab = { get() { try { return sessionStorage.getItem('gridboard.mode'); } catch { return null; } }, set(v) { try { v ? sessionStorage.setItem('gridboard.mode', v) : sessionStorage.removeItem('gridboard.mode'); } catch { } } };
  const saved = m => { try { const J = JSON.parse(localStorage.getItem(m.save)); return J ? m.at(J) : ''; } catch { return ''; } };
  function load(k) {
    const m = MODES[k]; tab.set(k); $('modes').hidden = true; $('app').hidden = false; document.body.dataset.mode = k; if (k === 'workshop') { $('name').textContent = 'Workshop'; $('loading').textContent = 'Opening the workshop…'; } if (k === 'roguelike') { $('name').textContent = 'Gridboard'; $('loading').textContent = 'Setting up the board…'; }
    for (const c of m.css || []) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = c; document.head.append(l); }
    let bad = false; for (const src of ['https://cdn.jsdelivr.net/npm/three@0.159.0/build/three.min.js', ...m.js]) { const s = document.createElement('script'); s.src = src; s.async = false; s.onerror = () => { if (bad) return; bad = true; const l = $('loading'); if (l) l.textContent = 'Part of the game did not load. Check your connection and reload the page.'; }; document.body.append(s); }
  }
  // Leaving a mode starts the page afresh: both games save as they go.
  window.MODE = { leave(to) { let t = null; try { t = sessionStorage.getItem('gridboard.trial'); sessionStorage.removeItem('gridboard.trial'); } catch { } tab.set(to || (t ? 'workshop' : null)); location.reload(); } }; // whoever was trying out their own work goes back to it
  $('home').onclick = () => window.MODE.leave();
  // Playing together: a link with #table=CODE goes straight to that table. Browsers can only reach each other from a page of its own, not from inside claude.ai.
  const web = !window.claude && /^http/.test(location.protocol) && 'RTCPeerConnection' in window, link = web && /^#table=\w+/.test(location.hash);
  { const b = $('together'); if (b) { b.hidden = !web; b.onclick = () => { try { sessionStorage.setItem('gridboard.door', 1); } catch { } load('roguelike'); }; } }
  for (const b of document.querySelectorAll('[data-mode]')) { const k = b.dataset.mode, t = saved(MODES[k]); b.querySelector('small').textContent = t; b.onclick = () => load(k); }
  const k = link ? 'roguelike' : tab.get(); if (MODES[k]) load(k); else $('modes').hidden = false;
}
