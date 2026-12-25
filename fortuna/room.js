// «Вечер игр»: комнаты через релей сайта вместо комнаты Claude.
// Каждая открытая страница занимает своё место fortuna-N на релее и сама подключается ко всем остальным,
// поэтому главного телефона нет: кто бы ни вышел, у остальных связь остаётся.
(function (root) {
  let URL_ = 'wss://139-185-40-26.sslip.io/relay'; try { URL_ = localStorage.getItem('maf.relay') || URL_; } catch (e) { }
  const N = 16, PFX = 'fortuna-v7-', rnd = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  // чужие данные: без разметки и без огромных чисел
  const clean = (v, d) => typeof v === 'string' ? v.slice(0, 4000).replace(/[<>]/g, '').replace(/"/g, '”') : typeof v === 'number' ? (isFinite(v) ? v : 0) : Array.isArray(v) ? (d > 8 ? [] : v.slice(0, 5000).map(x => clean(x, d + 1))) : v && typeof v === 'object' ? (d > 8 ? null : Object.fromEntries(Object.entries(v).filter(([k]) => /^\w{1,24}$/.test(k) && k !== '__proto__').map(([k, x]) => [k, clean(x, d + 1)]))) : v === true || v === null ? v : false;
  const good = p => { if (!p || typeof p !== 'object' || typeof p.id !== 'string' || !/^\w{4,20}$/.test(p.id)) return null; p = clean(p, 0); if (p.lob) { if (typeof p.lob !== 'object') p.lob = null; else { p.lob.era = String(p.lob.era).slice(0, 4); p.lob.bots = Math.max(0, Math.min(5, p.lob.bots | 0)); } } if (p.h && !(p.h.cfg && Array.isArray(p.h.cfg.seats) && p.h.cfg.seats.length <= 6)) p.h = null; return p; };

  // сокет, который сам переподключается
  function link(onOpen, onMsg, onLost) {
    let ws = null, rx = 0, up = false, wait = 800;
    const dial = () => { let me; try { me = ws = new WebSocket(URL_); } catch (e) { return setTimeout(dial, 5000); } rx = Date.now();
      me.onopen = () => { if (me !== ws) return; up = true; wait = 800; rx = Date.now(); onOpen(); };
      me.onmessage = e => { if (me !== ws) return; rx = Date.now(); let m; try { m = JSON.parse(e.data); } catch (x) { return; } onMsg(m); };
      me.onclose = () => { if (me === ws) lost(); }; me.onerror = () => { }; };
    const lost = () => { const o = ws; ws = null; up = false; try { o && o.close(); } catch (e) { } onLost(); setTimeout(dial, wait); wait = Math.min(8000, wait * 1.6); };
    setInterval(() => { if (!ws) return; if (Date.now() - rx > 13000) return lost(); if (up) api.tx({ op: 'ping' }); }, 4000);
    const api = { tx(o) { if (!up || ws.readyState !== 1) return false; ws.send(JSON.stringify(o)); return true; }, get up() { return up; } }; dial(); return api;
  }

  function Room() {
    let slot = -1, tried = 0, reg = false, last = null, peersF = null, connF = null, okWas = null; const readers = new Set(), out = new Map(), peers = new Map();
    const state = () => { const ok = reg && B.up; if (ok !== okWas) { okWas = ok; if (connF) connF(ok); } };
    const tell = () => { if (peersF) peersF({ peers: [...peers.values()] }); };
    const claim = () => { reg = false; slot = tried < N ? tried : Math.floor(Math.random() * N); tried++; A.tx({ op: 'reg', id: PFX + slot }); };
    // A: моё место, отсюда рассылаю своё состояние
    const A = link(() => { tried = 0; claim(); }, m => {
      if (m.op === 'open') { reg = true; state(); if (B.up) probe(); }
      else if (m.op === 'err' && m.type === 'unavailable-id') setTimeout(() => { if (A.up && !reg) claim(); }, tried < N ? 20 + Math.random() * 60 : 2500);
      else if (m.op === 'cin') { readers.add(m.cid); if (last) A.tx({ op: 'd', cid: m.cid, d: { p: last } }); }
      else if (m.op === 'cx') readers.delete(m.cid);
    }, () => { reg = false; slot = -1; readers.clear(); state(); });
    // B: слушаю места остальных
    const B = link(() => { out.clear(); state(); probe(); }, m => {
      const o = m.cid && out.get(m.cid); if (!o) return;
      if (m.op === 'copen') { o.open = true; if (o.slot === slot) { B.tx({ op: 'cx', cid: m.cid }); out.delete(m.cid); } }
      else if (m.op === 'd') { if (o.slot === slot) return; const p = good(m.d && m.d.p); if (p) { peers.set(m.cid, { presence: p, kind: 'viewer', sameTab: false, updatedAt: performance.now() }); tell(); } }
      else if (m.op === 'cx' || m.op === 'err') { out.delete(m.cid); if (peers.delete(m.cid)) tell(); }
    }, () => { out.clear(); peers.clear(); tell(); state(); });
    function probe() { if (!B.up || !reg) return; const busy = new Set([...out.values()].map(o => o.slot)); for (let i = 0; i < N; i++) if (i !== slot && !busy.has(i)) { const cid = rnd(); if (B.tx({ op: 'conn', id: PFX + i, cid })) out.set(cid, { slot: i, open: false }); } }
    setInterval(probe, 2500);
    return {
      presence(p) { last = p; if (!reg) return Promise.reject(new Error('offline')); for (const c of readers) A.tx({ op: 'd', cid: c, d: { p } }); return Promise.resolve(); },
      onPeers(f) { peersF = f; tell(); }, onConnection(f) { connF = f; okWas = null; state(); },
    };
  }
  let room; root.claude = { use: n => Promise.resolve(n === 'room' ? room || (room = Room()) : null) };
})(window);
