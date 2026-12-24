// Партия и комната. Все считают одну и ту же партию у себя, по сети ходят только действия.
// Ведущий ставит действия в общий порядок. Пропал ведущий — его роль берёт следующий.
(function (root) {
  const { World } = root.WorldCore, HZ = 20;
  const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };
  const rid = n => Array.from({ length: n }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join('');
  let cid; try { cid = sessionStorage.getItem('fortuna-cid') || localStorage.getItem('fortuna-cid') || rid(10); sessionStorage.setItem('fortuna-cid', cid); localStorage.setItem('fortuna-cid', cid); } catch (e) { cid = rid(10); }
  const hash = (h, e) => { const s = JSON.stringify(e); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

  // ---------- Партия: мир плюс журнал действий ----------
  class Session {
    constructor(pool, cfg, o) {
      this.pool = pool; this.cfg = cfg; this.online = !!(o && o.online); this.term = o && o.term || 0; this.host = !this.online || !!(o && o.host); this.gid = o && o.gid || ''; this.me = cfg.seats.findIndex(s => s.cid === cid); this.reset(); this.sent = Date.now(); this.q = []; this.paused = false; this.acc = 0; this.hor = 0; this.lost = 0; this.seen = {}; this.saveT = 0; this.stall = 0;
      if (o && o.log) { for (const e of o.log) this.push(e); this.goal = o.n || 0; }
    }
    reset() { this.w = new World(this.pool, this.cfg); this.log = []; this.li = 0; this.h = 2166136261; this.goal = 0; }
    // опоздавшее действие: пересчитываем партию с начала по журналу
    rewind() { const n = this.w.n; this.w = new World(this.pool, this.cfg); this.li = 0; this.goal = n; }
    push(e) { this.log.push(e); this.h = hash(this.h, e); }
    // действие игрока: у ведущего сразу в журнал, у остальных в очередь до подтверждения
    send(...c) { if (this.me < 0) return; const n = this.sent = Math.max(Date.now(), this.sent + 1); if (this.host) this.push([this.w.n, this.me, n, c]); else { this.q.push([n, c]); if (this.net) this.net.dirty = true; } }
    done(i) { let m = 0; for (let k = this.log.length - 1; k >= 0 && k > this.log.length - 400; k--) if (this.log[k][1] === i && this.log[k][2] > m) m = this.log[k][2]; return m; }
    one(onStep) { const w = this.w; while (this.li < this.log.length && this.log[this.li][0] <= w.n) { const e = this.log[this.li++]; w.cmd(e[1], e[3]); } if (onStep) onStep(0, w); w.step(); if (onStep) onStep(1, w); }
    get behind() { return this.catch ? Math.max(0, this.goal - this.w.n) : 0; }
    // вызывается каждый кадр; возвращает долю шага для плавной картинки
    frame(dt, onStep) {
      let w = this.w; if (this.ff) { const t = performance.now(); while (performance.now() - t < 26 && this.w.phase !== 'over') this.one(null); if (this.w.phase === 'over') this.ff = false; this.goal = this.w.n; return 1; }
      if (this.goal - w.n > 60) { this.catch = true; const t = performance.now(); while (w.n < this.goal && performance.now() - t < 28) this.one(null); return 1; } if (this.catch) { this.catch = false; if (this.onCaught) this.onCaught(); }
      if (this.host) { if (this.paused) return this.acc; this.acc += dt * HZ * (Session.speed || 1); if (this.acc > HZ * 20) this.acc = HZ * 20; let k = 0; while (this.acc >= 1 && k++ < 400) { this.acc--; this.one(onStep); } this.goal = w.n; }
      else { const lag = this.hor - w.n, v = lag > 26 ? 2.2 : lag > 12 ? 1.18 : lag < 4 ? .88 : 1; this.acc = Math.min(3 * (Session.speed || 1), this.acc + dt * HZ * v * (Session.speed || 1)); while (this.acc >= 1 && w.n < this.hor) { this.acc--; this.one(onStep); } if (this.acc >= 1) { this.acc = 1; this.stall += dt; } else this.stall = 0; this.goal = Math.max(this.goal, w.n); }
      this.saveT += dt; if (this.saveT > 3) { this.saveT = 0; this.save(); } return Math.min(1, this.acc);
    }
    save() { if (this.w.phase === 'over') store('fortuna-game', null); else store('fortuna-game', { v: 12, cid, cfg: this.cfg, log: this.log, n: this.w.n, online: this.online, host: this.host, term: this.term, gid: this.gid, at: Date.now() }); }
  }

  // ---------- Комната ----------
  const Net = {
    room: null, peers: [], s: null, gid: '', me: {}, listeners: [], state: 'off', cid, pubT: 0, dirty: true,
    async init() { try { this.state = 'wait'; this.emit(); const c = root.claude; this.room = c && c.use ? await c.use('room') : null; } catch (e) { this.room = null; } if (!this.room) { this.state = 'none'; return this.emit(); }
      this.state = 'on'; this.room.onPeers(ch => { this.peers = ch.peers.filter(p => p.kind !== 'agent' && p.presence && p.presence.id); this.sync(); this.emit(); }, () => { this.state = 'none'; this.emit(); }); this.room.onConnection(ok => { this.state = ok ? 'on' : 'wait'; if (ok) this.dirty = true; this.emit(); }, () => { }); this.dirty = true; setInterval(() => this.beat(), 60); this.emit(); },
    on(f) { this.listeners.push(f); }, emit() { for (const f of this.listeners) f(); },
    others() { const m = new Map(); for (const p of this.peers) { if (p.sameTab || p.presence.id === cid) continue; const q = m.get(p.presence.id); if (!q || p.updatedAt > q.updatedAt) m.set(p.presence.id, p); } return [...m.values()].map(p => p.presence); },
    rooms() { return this.others().filter(p => p.lob && p.g === p.lob.g).map(p => ({ g: p.g, name: p.nm, host: p, n: 1 + this.others().filter(q => q.g === p.g && q !== p).length })); },
    running() { return this.others().filter(p => p.h && p.h.cfg).map(p => ({ g: p.g, name: p.nm, h: p.h, mine: p.h.cfg.seats.some(s => s.cid === cid) })); },
    members() { return this.others().filter(p => p.g === this.gid); },
    profile(o) { this.me = { ...this.me, ...o }; this.dirty = true; },
    create() { this.gid = rid(6); this.lob = { g: this.gid, bots: 0 }; this.dirty = true; this.emit(); return this.gid; },
    join(g) { this.gid = g; this.lob = null; this.dirty = true; this.emit(); },
    leave() { this.gid = ''; this.lob = null; if (this.s) { this.s.net = null; this.s = null; } this.dirty = true; this.emit(); },
    begin(pool, cfg) { this.lob = null; const s = new Session(pool, cfg, { online: true, host: true, term: 1, gid: this.gid }); this.attach(s); return s; },
    attach(s) { this.s = s; s.net = this; this.gid = s.gid; this.hostSeen = performance.now(); this.dirty = true; },
    // ведущий собирает действия остальных; игроки забирают журнал
    sync() {
      const s = this.s; if (!s) return; const now = performance.now(), ps = this.members();
      const hs = ps.filter(p => p.h && p.h.cfg).sort((a, b) => b.h.t - a.h.t || (a.id < b.id ? -1 : 1))[0];
      if (s.host) {
        if (hs && (hs.h.t > s.term || hs.h.t === s.term && hs.id < cid)) { s.host = false; s.term = hs.h.t; s.reset(); s.hor = 0; this.dirty = true; }
        else { for (const p of ps) { const i = s.cfg.seats.findIndex(q => q.cid === p.id); if (i < 0) continue; s.seen[i] = now; let d = s.done(i); for (const [n, c] of p.q || []) if (n > d) { s.push([s.w.n, i, n, c]); d = n; this.dirty = true; } } return; }
      }
      if (!hs) return; this.hostSeen = now; const h = hs.h; if (h.t > s.term) s.term = h.t; else if (h.t < s.term) return;
      for (const [b, l] of [[h.b, h.l], [h.b2, h.l2]]) if (l && b <= s.log.length) for (let k = s.log.length - b; k < l.length; k++) { const late = l[k][0] < s.w.n; s.push(l[k]); this.dirty = true; if (late) s.rewind(); }
      if (s.log.length > h.n || s.log.length === h.n && s.h !== h.x) { s.reset(); s.hor = 0; this.dirty = true; return; }
      const full = s.log.length === h.n; s.hor = full ? h.T : s.log.length ? s.log[s.log.length - 1][0] : 0; if (h.T - s.w.n > 90) s.goal = Math.max(s.goal, s.hor); s.full = full; const d = s.done(s.me); if (s.q.length && s.q[0][0] <= d) { s.q = s.q.filter(q => q[0] > d); this.dirty = true; }
    },
    beat() {
      const now = performance.now(), s = this.s; if (!this.room) return;
      if (s && s.host) {
        s.cfg.seats.forEach((q, i) => { if (i === s.me || !q.cid || s.catch) return; const w = s.w.seats[i], away = now - (s.seen[i] || (s.seen[i] = now)) > 14000; if (away !== w.bot && w.real && s['aw' + i] !== away) { s['aw' + i] = away; s.push([s.w.n, i, 0, ['bot', away ? 1 : 0]]); } });
        if (now - this.pubT > 125) this.publish(now);
      } else if (s) {
        // ведущий пропал: первый по местам из тех, кто на связи, продолжает партию
        if (now - this.hostSeen > 9000 && this.state === 'on' && !s.catch) { const here = new Set(this.members().map(p => p.id)), first = s.cfg.seats.find(q => q.cid && (q.cid === cid || here.has(q.cid))); if (first && first.cid === cid) { s.host = true; s.term++; s.seen = {}; while (s.w.n < s.hor + 30) s.one(null); for (const [n, c] of s.q) s.push([s.w.n, s.me, n, c]); s.q = []; this.dirty = true; this.emit(); } }
        if (this.dirty && now - this.pubT > 90) this.publish(now);
      } else if (this.dirty && now - this.pubT > 90) this.publish(now);
    },
    publish(now) {
      this.pubT = now; this.dirty = false; const s = this.s, p = { id: cid, g: this.gid || null, nm: this.me.nm || 'Игрок', kit: this.me.kit || 'red', form: this.me.form || '4-3-3', style: this.me.style || 'balance', lob: this.lob || null, q: null, a: null, h: null };
      if (s && !s.host) { p.a = s.log.length; p.q = s.q.slice(0, 12); }
      if (s && s.host) {
        const N = s.log.length, ps = this.members().filter(q => s.cfg.seats.some(z => z.cid === q.id)), ac = ps.map(q => Math.min(N, q.a || 0)), near = ac.filter(a => a >= N - 60), far = ac.filter(a => a < N - 60), cut = (b, max) => { const l = []; let z = 2; for (let k = b; k < N; k++) { z += JSON.stringify(s.log[k]).length + 1; if (z > max) break; l.push(s.log[k]); } return l; };
        const b = near.length ? Math.min(...near) : N, l = cut(b, far.length ? 1100 : 2000), h = { t: s.term, T: s.w.n, n: N, x: s.h, b, l, cfg: s.cfg }; if (far.length) { h.b2 = Math.min(...far); h.l2 = cut(h.b2, 1100); } p.h = h;
      }
      this.room.presence(p).catch(() => { this.dirty = true; });
    },
  };
  root.Net = Net; root.Session = Session; root.Store = store;
})(window);
