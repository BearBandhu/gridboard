// What the player keeps for good, whatever happens to a journey: every look they have ever held, and what bosses gave up. One list for both modes,
// in this browser and in the player's own space on the page's database. It also holds the outfit each class was last dressed in.
(function (root) {
  const KEY = 'gridvault', O = OUTFIT, blank = () => ({ v: 1, own: {}, sets: {}, cls: {}, race: {}, mog: {} }), read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, obj = x => x && typeof x === 'object' ? x : {};
  // Takes in another copy. Nothing that was won is ever lost by it.
  const merge = (A, B) => { for (const s of ['own', 'sets', 'cls', 'race']) for (const k in obj(B && B[s])) A[s][k] = 1; for (const k in obj(B && B.mog)) A.mog[k] ||= B.mog[k]; return A; };
  let V = merge(blank(), read()), doc = null, busy = false, again = false;
  async function push() { if (!doc) return; if (busy) { again = true; return; } busy = true; try { do { again = false; await doc.set(JSON.parse(JSON.stringify(V))); } while (again); } catch (e) { console.warn('Collection kept on this device only.', e && e.code); } busy = false; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(V)); } catch { } push(); };
  // Notes every item a journey holds.
  function see(J) { if (!J || J.draft) return; let n = 0; for (const i of [...J.bag || [], ...Object.values(J.heroes || {}).flatMap(h => Object.values(h.gear || {}))]) if (O.ITEMS[i] && !V.own[i]) V.own[i] = n = 1; if (n) save(); }
  // A boss is beaten. Says what it gave: {id, set, cls, race}, each only when it is new. Null when that boss gives nothing.
  function spoil(id) { const S = O.SPOILS[id]; if (!S) return null; const R = { id }; let n = 0; for (const [k, at] of [['set', 'sets'], ['cls', 'cls'], ['race', 'race']]) if (S[k] && !V[at][S[k]]) { V[at][S[k]] = n = 1; R[k] = S[k]; } if (n) save(); return R; }
  const open = (what, k) => !O.LOCKED[what].includes(k) || !!V[what][k];
  // Who has to be beaten for it, in words.
  const how = (what, k) => { const w = Object.keys(O.SPOILS).filter(i => O.SPOILS[i][what] === k), a = w.filter(i => !O.SPOILS[i].camp).map(i => O.SPOILS[i].who), b = w.filter(i => O.SPOILS[i].camp).map(i => O.SPOILS[i].who); return `Beat ${[a.length && a.join(' or '), ''].filter(Boolean).join(', or ')}.`; };
  // Every look that could be laid over what is worn on a slot.
  const looks = (slot, id) => [...Object.keys(O.LOOKS).filter(l => V.sets[O.LOOKS[l].set]), ...Object.keys(O.ITEMS).filter(i => V.own[i] && i !== id)].filter(l => O.covers(l, id, slot));
  async function link(db, id, then) { try { const my = db.doc('data/users/' + id + '/vault'), s = await my.get(); if (s.metadata && s.metadata.fromCache) return; const was = JSON.stringify(V), R = s.exists ? s.data() : null; merge(V, R); doc = my; if (JSON.stringify(V) !== was) { try { localStorage.setItem(KEY, JSON.stringify(V)); } catch { } then && then(); } if (JSON.stringify(merge(blank(), R)) !== JSON.stringify(V)) push(); } catch (e) { console.warn('Collection kept on this device only.', e && e.code); } }
  root.VAULT = { see, spoil, open, how, looks, link, save, get V() { return V; }, has: s => !!V.sets[s], get any() { return Object.keys(V.sets).length > 0; } };
})(window);
