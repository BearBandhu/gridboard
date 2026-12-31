// The wire between the browsers of one table. Everything above it (online.js) only knows host, join, send and close, so another kind of connection can take its place.
// Browsers talk to each other directly (WebRTC, through PeerJS, kept in net/). A free public service introduces them by the table's code and then steps back; it never sees the game.
// window.NET_OPTS replaces the service, for tests or for a server of one's own.
(function () {
  const PRE = 'clayboards-', BEAT = 4000, DEAD = 14000, can = !window.claude && /^http/.test(location.protocol) && 'RTCPeerConnection' in window;
  let lib = null; const load = () => lib ||= new Promise((ok, no) => { if (window.Peer) return ok(); const s = document.createElement('script'); s.src = 'net/peerjs.min.js'; s.onload = ok; s.onerror = () => { lib = null; no(Error('lib')); }; document.head.append(s); });
  const wait = ms => new Promise(r => setTimeout(r, ms)), open = id => new Promise((ok, no) => { const P = new Peer(id, { debug: 0, ...(window.NET_OPTS || {}) }), t = setTimeout(() => { P.destroy(); no(Error('server')); }, 15000); P.once('open', () => { clearTimeout(t); ok(P); }); P.once('error', e => { clearTimeout(t); P.destroy(); no(Error(e.type === 'unavailable-id' ? 'taken' : 'server')); }); });
  // One line to one other browser: whole messages, in order, and a beat so that a dead line is noticed.
  function line(c, on) {
    let seen = Date.now(), over = false; const end = () => { if (over) return; over = true; clearInterval(t); try { c.close(); } catch { } on.close(); }, t = setInterval(() => { if (Date.now() - seen > DEAD) return end(); try { c.send('~'); } catch { } }, BEAT);
    c.on('data', d => { seen = Date.now(); if (typeof d !== 'string' || d === '~' || d.length > 3e6) return; let o; try { o = JSON.parse(d); } catch { return; } if (o && typeof o === 'object' && !over) on.data(o); }); c.on('close', end); c.on('error', end); c.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') end(); });
    return { send(o) { if (!over) try { c.send(typeof o === 'string' ? o : JSON.stringify(o)); } catch { } }, close: end, get late() { return Date.now() - seen; } };
  }
  const keep = P => { P.on('disconnected', () => { if (!P.destroyed) setTimeout(() => { if (!P.destroyed && P.disconnected) try { P.reconnect(); } catch { } }, 2500); }); P.on('error', () => { }); return P; };
  // Opens a table. on: {open(id, line), data(id, o), close(id)}. again: it was open before, so its code may take a minute to come free.
  async function host(code, on, again) {
    await load(); let P; for (let i = 0; ; i++) { try { P = keep(await open(PRE + code)); break; } catch (e) { if (!again || e.message !== 'taken' || i > 20) throw e; await wait(4000); } } let n = 0;
    P.on('connection', c => { const id = ++n; c.on('open', () => { const l = line(c, { data: o => on.data(id, o), close: () => on.close(id) }); on.open(id, l); }); }); addEventListener('pagehide', () => P.destroy()); return { close: () => P.destroy() };
  }
  // Sits down at one. on: {data(o), close()}.
  async function join(code, on) {
    await load(); const P = keep(await open(undefined));
    return new Promise((ok, no) => { const c = P.connect(PRE + code, { reliable: true }), t = setTimeout(() => bad('blocked'), 20000), bad = w => { clearTimeout(t); P.destroy(); no(Error(w)); }; P.on('error', e => { if (e.type === 'peer-unavailable') bad('nobody'); }); c.on('open', () => { clearTimeout(t); const l = line(c, { data: on.data, close: () => { P.destroy(); on.close(); } }); addEventListener('pagehide', () => P.destroy()); ok(l); }); });
  }
  window.NET = { can, host, join };
})();
