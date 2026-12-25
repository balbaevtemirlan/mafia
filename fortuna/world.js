// Вся партия целиком: драфт, матчи парами, 3 жизни, трансферный рынок после матча, финал.
// Никакой графики и никаких случайностей снаружи: одинаковые команды дают одинаковую партию у всех.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, E = node ? require('./engine.js') : root.Engine, X = node ? require('./tactics.js') : root.Tactics, D = node ? require('./draft.js') : root.DraftCore, DT = 1 / 20;
  // трансферный рынок: 10 футболистов по очереди, шаг цены 1 монета
  const COINS = { start: 10, win: 5, lose: 2 }, LOTS = 10, LIGHT = [1.7, 2.6, 4.6, 7], GOLD = .03, lvl = p => p.gold ? 3 : p.legend || p.ovr >= 86 ? 2 : p.ovr >= 82 ? 1 : 0;
  const TIME = { first: 80, prep: 55, half: 45, extra: 20, table: 14, pack: 40, dark: 3.4, bid: 30, more: 10, sold: 3, end: 7 }, BENCH = 15;
  const SK = ['pac', 'pas', 'dri', 'def', 'phy', 'lpa', 'fin', 'lng', 'cro', 'hea', 'sta', 'agg', 'com', 'pen', 'fka', 'gk'];

  class World {
    // cfg: {seed, today, hp, seats: [{cid, name, kit, form, style, bot, level}]}
    constructor(pool, cfg) {
      this.pool = pool; this.cfg = cfg; this.r = E.rng(cfg.seed ^ 0x5bd1e995); this.n = 0; this.rev = 0; this.phase = 'draft'; this.left = 0; this.round = 0; this.games = []; this.history = []; this.emo = []; this.met = {}; this.ghosted = {}; this.tot = {}; this.buys = {};
      this.draft = new D.Draft(pool, cfg.seats.map(s => ({ name: s.name, formation: s.form, bot: s.bot, level: s.level || 'even' })), cfg.seed, cfg.today); this.by = this.draft.by;
      this.seats = cfg.seats.map((s, i) => ({ i, cid: s.cid, name: s.name, kit: s.kit, level: s.level || 'even', bot: !!s.bot, real: !s.bot, formation: s.form, plan: X.make(s.style || 'balance'), hp: cfg.hp || 3, alive: true, xi: [], bench: [], cond: {}, boost: {}, ready: false, won: 0, lost: 0, gf: 0, ga: 0, place: 0, coins: COINS.start }));
    }
    alive() { return this.seats.filter(s => s.alive); }
    one(a) { return a[Math.floor(this.r() * a.length)]; }
    cond(s, id) { return s.cond[id] || { e: 100, out: 0 }; }
    ovr(s, p) { return p.ovr + (s.boost[p.id] || 0); }
    val(s, p, role) { const c = this.cond(s, p.id); return c.out ? 0 : this.ovr(s, p) * E.fit(p, role) * (.8 + .2 * Math.min(1, c.e / 85)); }
    avg(s) { const a = s.xi.filter(Boolean); return a.length ? Math.round(a.reduce((q, p) => q + this.ovr(s, p), 0) / a.length) : 0; }
    game(i) { return this.games.find(g => g.a === i || g.b === i) || null; }
    side(g, i) { return g.a === i ? 0 : 1; }

    // ---------- Команды: массив [что, ...данные] ----------
    cmd(i, c) {
      const s = this.seats[i], op = c && c[0]; if (!s) return; this.rev++;
      if (op === 'bot') { s.bot = !!c[1]; this.draft.seats[i].bot = s.bot; for (const g of this.games) if (g.a === i || g.b === i && !g.ghost) g.m.teams[this.side(g, i)].bot = s.bot; return; }
      if (op === 'emo') { this.emo.push({ i, k: c[1] | 0, n: this.n }); if (this.emo.length > 30) this.emo.shift(); return; }
      if (this.phase === 'draft') {
        const d = this.draft; if (op === 'spin') d.spin(i); else if (op === 'coach') d.coach(i, c[1]); else if (op === 'pick') d.pick(i, c[1], c[2] == null ? null : c[2]); else if (op === 'swap') d.swap(i, c[1] ? { take: { id: c[1] }, give: { id: c[2] } } : null); else if (op === 'move') d.move(i, c[1], c[2]); else if (op === 'form') { if (d.form(i, c[1])) s.formation = c[1]; } else if (op === 'ready' && d.phase === 'pack') s.ready = true; return;
      }
      if (op === 'ready') { if (this.phase === 'prep' || this.phase === 'table') s.ready = true; else if (this.phase === 'play') { const g = this.game(i); if (g && g.m.waitHalf) g.ready[this.side(g, i)] = true; else if (g && g.m.inj) g.m.injGo(this.side(g, i)); else if (g && g.m.soPick) g.m.soGo(this.side(g, i)); } return; }
      if (this.phase === 'play') return this.live(i, s, op, c);
      if (!s.alive) return;
      if (op === 'plan') s.plan = X.dec(c[1]);
      else if (op === 'form') { if (E.FORMATIONS[c[1]] && c[1] !== s.formation) { s.formation = c[1]; s.xi = D.arrange(c[1], s.xi); s.plan = { ...s.plan, roles: {} }; } }
      else if (op === 'move') { const [, a, b] = c, x = s.xi[a], y = s.xi[b]; if (x && y && a && b) { s.xi[a] = y; s.xi[b] = x; } }
      else if (op === 'line') { const [, a, b] = c, x = s.xi[a], y = s.bench[b]; if (x && y && (a === 0) === (y.pos === 'GK')) { s.xi[a] = y; s.bench[b] = x; } }
      else if (op === 'auto') this.best(s);
      else if (this.phase === 'market') { if (op === 'bid') this.bid(s, c[1], c[2]); else if (op === 'pass') this.pass(s, c[1]); }
    }
    live(i, s, op, c) {
      const g = this.game(i); if (!g || g.m.over) return; const t = this.side(g, i), m = g.m, T = m.teams[t], pl = k => T.pl.find(o => o.p.id === k), bn = k => T.bench.find(o => o.p.id === k);
      if (op === 'order') m.setOrder(t, X.ORDERS[c[1]] ? c[1] : null); else if (op === 'plan') { s.plan = X.dec(c[1]); m.setPlan(t, s.plan); } else if (op === 'form') { if (E.FORMATIONS[c[1]]) m.setFormation(t, c[1]); }
      else if (op === 'move') m.swapPos(t, c[1], c[2]); else if (op === 'sub') { const a = pl(c[1]), b = bn(c[2]); if (a && b) m.sub(t, a, b); } else if (op === 'card') c[1] ? m.card(t, c[1], c[2]) : m.skipCard(t, c[2]); else if (op === 'var') m.askVar(t);
      else if (op === 'zone') { if (m.pen && 'LCR'.includes(c[1]) && c[2] === m.pen.left0) m.pen.t === t ? m.penShoot(c[1]) : m.penDive(c[1]); } else if (op === 'so') m.soOrder(t, c[1]); else if (op === 'taker') { const o = pl(c[1]); if (o && m.pen) m.penTaker(o); }
      else if (op === 'talk' && m.waitHalf === 'half' && !g.talk[t]) { g.talk[t] = 1; const v = +c[1]; m.motivate(t, v === 99 ? (m.r() < .58 ? .05 : -.035) : Math.max(-4, Math.min(7, v || 0)) / 100); } else if (op === 'scold' && m.waitHalf === 'half' && !g.talk[t]) { const o = pl(c[1]); if (o) { g.talk[t] = 1; m.scold(o, m.r()); } }
    }

    // ---------- Шаг: 1/20 секунды ----------
    step() {
      this.n++; const h = this.seats.filter(s => s.alive && !s.bot);
      if (this.phase === 'draft') { const d = this.draft; d.tick(DT); if (d.phase === 'pack') { if (!this.packed) { this.packed = true; this.left = TIME.pack; this.rev++; } this.left -= DT; if (this.left <= 0 || h.length && h.every(s => s.ready)) this.take(); } return; }
      if (this.phase === 'prep') { this.left -= DT; if (this.left <= 0 || h.every(s => s.ready) && this.left > 4) { if (this.left > 4 && h.length) { this.left = 4; this.rev++; } else if (this.left <= 0 || !h.length) this.kick(); } return; }
      if (this.phase === 'play') {
        // остались только матчи ботов: досматриваем их быстрее
        const real = g => !g.m.over && (!this.seats[g.a].bot || !g.ghost && !this.seats[g.b].bot), fast = !this.games.some(real) && this.games.some(g => !g.m.over); let all = true; for (let q = fast ? 9 : 1; q--;) { all = true; for (const g of this.games) {
          const m = g.m; if (m.over) { g.end = (g.end || 0) + DT; if (g.end < 5) all = false; continue; } all = false;
          if (m.waitHalf) { if (g.hl == null) { g.hl = m.waitHalf === 'extra' ? TIME.extra : TIME.half; g.ready = [false, false]; this.rev++; } g.hl -= DT; const ok = q => m.teams[q].bot || g.ready[q]; if (g.hl <= 0 || ok(0) && ok(1) && g.hl < (m.waitHalf === 'extra' ? TIME.extra : TIME.half) - 2.5) { g.hl = null; m.resume(); this.rev++; } continue; }
          const p0 = m.pen; m.step(); if (m.pen && m.pen !== p0) m.pen.left0 = this.pn = (this.pn || 0) + 1;
        } if (all) break; } if (all) this.settle(); return;
      }
      if (this.phase === 'table') { this.left -= DT; if (this.left <= 0 || h.length && h.every(s => s.ready) && this.left < TIME.table - 3) this.market(); return; }
      // людей не осталось — боты торгуются быстрее
      if (this.phase === 'market') for (let q = h.length ? 1 : 6; q-- && this.phase === 'market';) this.trade();
    }
    take() {
      for (const s of this.seats) { const d = this.draft.seats[s.i]; s.xi = d.slots.slice(); s.bench = d.bench.slice(); s.formation = d.formation; s.ready = false; s.coach = d.coach; const st = s.coach.style; if (s.bot) { const xi = E.FORMATIONS[s.formation].map(([role], k) => ({ p: s.xi[k], role })), b = X.bestStyle(xi, this.r); s.plan = X.make(X.suit(xi, st) + 22 >= X.suit(xi, b) ? st : b); } else s.plan = X.make(st); } this.used = this.draft.used; this.prep();
    }
    // лучший состав из доступных
    best(s) {
      const F = E.FORMATIONS[s.formation], all = [...s.xi, ...s.bench].filter(Boolean), pairs = []; for (const p of all) for (let k = 0; k < 11; k++) if ((k === 0) === (p.pos === 'GK')) pairs.push([this.val(s, p, F[k][0]) - k / 1e4, p, k]);
      pairs.sort((a, b) => b[0] - a[0]); const u = new Set(), xi = Array(11).fill(null); for (const [, p, k] of pairs) if (!u.has(p) && !xi[k]) { u.add(p); xi[k] = p; } if (xi.every(Boolean)) { s.xi = xi; s.bench = all.filter(p => !u.has(p)); }
    }
    // травмированных и удалённых заменяем сами, если тренер забыл
    fix(s) { const F = E.FORMATIONS[s.formation]; s.xi.forEach((p, k) => { if (!this.cond(s, p.id).out) return; const c = s.bench.map((q, j) => [(k === 0) === (q.pos === 'GK') ? this.val(s, q, F[k][0]) : 0, j]).sort((a, b) => b[0] - a[0])[0]; if (c && c[0] > 0) { const q = s.bench[c[1]]; s.bench[c[1]] = p; s.xi[k] = q; } }); }

    // ---------- Пары: первая случайная, дальше по очереди с теми, с кем ещё не играл ----------
    pair() {
      const ids = this.alive().map(s => s.i), key = (a, b) => a < b ? a + '-' + b : b + '-' + a; let best = null;
      for (let g = 0; g < 60; g++) { const q = ids.map(i => [this.r(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]), odd = q.length % 2 ? q.pop() : null, pr = []; let c = odd == null ? 0 : (this.ghosted[odd] || 0) * 3; for (let i = 0; i < q.length; i += 2) { pr.push([q[i], q[i + 1]]); c += (this.met[key(q[i], q[i + 1])] || 0) * 2; } if (!best || c < best.c - 1e-9) best = { c, pr, odd }; }
      for (const [a, b] of best.pr) this.met[key(a, b)] = (this.met[key(a, b)] || 0) + 1; const out = best.pr.map(([a, b]) => ({ a, b, ghost: false }));
      if (best.odd != null) { this.ghosted[best.odd] = (this.ghosted[best.odd] || 0) + 1; out.push({ a: best.odd, b: this.one(ids.filter(i => i !== best.odd)), ghost: true }); } return out;
    }
    prep() { this.round++; this.phase = 'prep'; this.left = this.round === 1 ? TIME.first : TIME.prep; this.games = []; this.next = this.pair(); for (const s of this.seats) { s.ready = false; if (s.alive && s.bot) this.best(s); } this.rev++; }
    foe(i) { const q = (this.next || []).find(g => g.a === i || g.b === i && !g.ghost); return q ? { i: q.a === i ? q.b : q.a, ghost: q.ghost } : null; }
    age(p) { if (p.yo != null) return p.yo; if (!p.born) return 0; const t = this.cfg.today; return t.slice(0, 4) - p.born.slice(0, 4) - (p.born.slice(4) > t.slice(4) ? 1 : 0); }
    squad(s) { const f = p => { const b = s.boost[p.id] || 0, a = this.age(p), o = Object.assign({}, p, { energy: this.cond(s, p.id).e, ovr: p.ovr + b, yg: a > 0 && a <= 23, vt: a > 30 }); if (b) for (const k of SK) o[k] = Math.min(99, o[k] + b); return o; }; return { name: s.name, coach: s.coach, low: s.hp === 1, av: this.avg(s), formation: s.formation, plan: s.plan, xi: s.xi.map(f), bench: s.bench.filter(p => !this.cond(s, p.id).out).map(f) }; }
    kick() {
      for (const s of this.alive()) this.fix(s);
      this.games = this.next.map(q => { const a = this.seats[q.a], b = this.seats[q.b], B = this.squad(b); if (q.ghost) B.name = 'Призрак: ' + b.name; const m = new E.Match([{ ...this.squad(a), bot: a.bot }, { ...B, bot: q.ghost || b.bot }], Math.floor(this.r() * 2147483647)); return { ...q, m, ready: [false, false], talk: [0, 0], hl: null, end: 0 }; });
      for (const s of this.seats) s.ready = false; this.phase = 'play'; this.rev++;
    }
    settle() {
      const res = []; for (const g of this.games) {
        const m = g.m, w = m.winner; res.push({ a: g.a, b: g.b, ghost: g.ghost, score: m.score.slice(), pens: m.pens ? m.pens.g.slice() : null, w });
        for (const t of [0, 1]) { if (t && g.ghost) continue; const s = this.seats[t ? g.b : g.a], T = m.teams[t], won = w === t; s.gf += m.score[t]; s.ga += m.score[1 - t]; s.last = won ? 'w' : 'l'; s.coins += won ? COINS.win : COINS.lose; if (won) s.won++; else { s.lost++; s.hp--; }
          this.count(m, t, s);
          for (const id in s.cond) if (s.cond[id].out) s.cond[id].out--; const on = new Set(); for (const o of [...T.pl, ...T.used]) { on.add(o.p.id); if (!s.cond[o.p.id]) s.cond[o.p.id] = { e: 100, out: 0 }; const c = s.cond[o.p.id]; c.e = Math.round(Math.min(100, o.e + 40)); if (o.why) c.out = 1; } for (const id in s.cond) if (!on.has(+id)) s.cond[id].e = 100; }
      }
      const dead = this.seats.filter(s => s.alive && s.hp <= 0), n = this.alive().length; for (const s of dead) { s.alive = false; s.place = n - dead.length + 1; } this.history.push(res); this.res = res; for (const s of this.seats) s.ready = false; this.rev++;
      if (this.alive().length <= 1) { const c = this.alive()[0]; if (c) c.place = 1; this.champ = c ? c.i : -1; this.phase = 'over'; } else { this.phase = 'table'; this.left = TIME.table; }
    }

    // ---------- Статистика за всю партию и номинации ----------
    count(m, t, s) {
      const T = m.teams[t], ga = m.score[1 - t]; for (const o of new Set([...T.pl, ...T.used])) {
        const k = s.i + '-' + o.p.id, z = this.tot[k] = this.tot[k] || { id: o.p.id, i: s.i, m: 0, g: 0, a: 0, sv: 0, tk: 0, sh: 0, yel: 0, red: 0, cs: 0, ga: 0, rt: 0, def: 0, gk: 0 };
        z.m++; z.g += o.g; z.a += o.a; z.sv += o.sv; z.tk += o.tk; z.sh += o.sh; z.yel += Math.min(2, o.yel || 0); if (o.why === 'red') z.red++; z.rt += m.rate(o); if (o.role === 'GK') z.gk++; if (['CB', 'LB', 'RB'].includes(o.role)) z.def++; if (o.role === 'GK' || z.def) { z.ga += ga; if (!ga) z.cs++; }
      }
    }
    // девять наград: победитель первым, за ним номинанты
    prizes() {
      const all = Object.values(this.tot).map(z => ({ ...z, p: this.by.get(z.id), avg: z.rt / z.m, pts: z.rt - 6 * z.m, price: this.buys[z.i + '-' + z.id] })).filter(z => z.p), top = Math.max(1, ...all.map(z => z.m)), need = Math.max(1, Math.ceil(top / 2)), out = [];
      const add = (id, ok, ...by) => { const l = all.filter(ok).sort((a, b) => { for (const f of by) { const d = f(b) - f(a); if (Math.abs(d) > 1e-9) return d; } return a.id - b.id || a.i - b.i; }); if (l.length) out.push({ id, l: l.slice(0, 3) }); };
      add('find', z => z.p.ovr <= 77 && z.pts > 0 && !z.p.gold && !z.p.legend, z => z.pts);
      add('buy', z => z.price != null && z.pts > 0, z => z.pts / Math.sqrt(z.price + 1));
      add('rough', z => z.yel + z.red * 2 > 1, z => z.yel + z.red * 2, z => z.red, z => -z.m);
      add('wall', z => z.def * 2 >= z.m && z.tk > 0, z => z.tk, z => z.avg);
      add('glove', z => z.gk >= need, z => z.avg, z => z.sv);
      add('assist', z => z.a > 0, z => z.a, z => z.g, z => -z.m);
      add('boot', z => z.g > 0, z => z.g, z => z.a, z => -z.m);
      const st = this.seats.filter(s => s.coach).sort((a, b) => (a.place || 99) - (b.place || 99) || b.won - a.won).slice(0, 3); if (st.length) out.push({ id: 'coach', l: st.map(s => ({ id: s.coach.id, i: s.i, p: s.coach, won: s.won, lost: s.lost, gf: s.gf, ga: s.ga })) });
      add('mvp', z => z.pts > 0, z => z.pts, z => z.g + z.a); return out;
    }

    // ---------- Рынок: силуэт выходит на сцену, включается свет, начинаются торги ----------
    free(p) { return !this.used.has(p.id); }
    market() {
      const G = p => p.pos === 'GK' ? 0 : ['CB', 'LB', 'RB', 'LWB', 'RWB'].includes(p.pos) ? 1 : ['ST', 'CF', 'LW', 'RW'].includes(p.pos) ? 3 : 2, n = [0, 0, 0, 0], cap = [1, 4, 4, 4], lots = [], plan = [0, 0, 0, 0, 0, 1, 1, 1, 2, this.r() < .45 ? 2 : 1], all = this.pool.filter(p => !p.gold && this.free(p) && p.ovr >= 77);
      for (const v of plan) { const leg = v === 2 && this.r() < .2; let c = null; for (const f of [p => lvl(p) === v && !!p.legend === leg, p => lvl(p) === v, p => !p.legend]) { const q = all.filter(p => f(p) && !lots.includes(p) && n[G(p)] < cap[G(p)]); if (q.length) { c = this.one(q); break; } } if (c) { lots.push(c); n[G(c)]++; } }
      const mix = lots.map(p => [this.r(), p]).sort((a, b) => a[0] - b[0]).map(x => x[1]); 
      // обладатель «Золотого мяча» выходит последним: видно с начала рынка, можно копить монеты
      const gl = this.pool.filter(p => p.gold && this.free(p)), g = this.r() < GOLD && gl.length && this.alive().some(s => !this.golden(s)) ? this.one(gl) : null; if (g) mix[mix.length - 1] = g;
      this.phase = 'market'; for (const s of this.seats) s.ready = false; this.mk = { k: -1, lots: mix, st: 'dark', price: 0, by: -1, out: [], lim: {}, act: {}, log: [] }; this.lot();
    }
    golden(s) { return s.xi.some(p => p && p.gold) || s.bench.some(p => p.gold); }
    lot() { const q = this.mk; q.k++; q.price = 0; q.by = -1; q.out = []; q.lim = {}; q.act = {}; this.rev++; if (q.k >= q.lots.length || !this.alive().some(s => s.coins > 0)) { q.st = 'end'; this.left = TIME.end; return; } q.st = 'dark'; this.left = TIME.dark; }
    // кто ещё может перебить цену
    rivals() { const q = this.mk; return this.alive().filter(s => s.i !== q.by && !q.out.includes(s.i)); }
    broke() { const q = this.mk, p = q.lots[q.k]; for (const s of this.alive()) if (s.i !== q.by && (s.coins <= q.price || p.gold && this.golden(s)) && !q.out.includes(s.i)) q.out.push(s.i); }
    bid(s, price, k) { const q = this.mk; if (q.st !== 'bid' || k !== q.k || price !== q.price + 1 || s.coins < price || q.by === s.i || q.out.includes(s.i)) return; q.price = price; q.by = s.i; this.left = Math.max(this.left, TIME.more); this.broke(); for (const i in q.act) q.act[i] = .9 + this.r() * 1.9; this.rev++; }
    pass(s, k) { const q = this.mk; if (q.st !== 'bid' || k !== q.k || q.by === s.i || q.out.includes(s.i)) return; q.out.push(s.i); this.rev++; }
    // насколько футболист усилит основу: [прибавка, слот]
    gain(s, p) { const F = E.FORMATIONS[s.formation]; let b = [-99, -1]; s.xi.forEach((x, k) => { if (!x || (k === 0) !== (p.pos === 'GK')) return; const g = p.ovr * E.fit(p, F[k][0]) - x.ovr * E.fit(x, F[k][0]); if (g > b[0]) b = [g, k]; }); return b; }
    // если впереди обладатель «Золотого мяча», боты придерживают монеты
    limit(s, p) { const l = this.mk.lots, save = !p.gold && l[l.length - 1].gold && !this.golden(s) ? .4 : 1, g = this.gain(s, p)[0], v = lvl(p), z = save * (s.level === 'easy' ? .7 : s.level === 'hard' ? 1.12 : 1); if (g < .5) return this.r() < .3 && s.bench.some(b => b.ovr < p.ovr - 3) ? 1 + (this.r() < .4 ? 1 : 0) : 0; return Math.min(Math.round((1 + g * 1.05 + v * 2) * z * (.7 + this.r() * .6)), v >= 2 && save === 1 ? s.coins : Math.ceil(s.coins * .7 * save)); }
    trade() {
      const q = this.mk; this.left -= DT; const p = q.lots[q.k];
      if (q.st === 'end') { if (this.left <= 0) this.prep(); return; }
      if (q.st === 'dark') { if (this.left <= 0) { q.st = 'light'; this.left = LIGHT[lvl(p)]; this.rev++; } return; }
      if (q.st === 'light') { if (this.left <= 0) { q.st = 'bid'; this.left = TIME.bid; this.broke(); this.rev++; } return; }
      if (q.st === 'sold') { if (this.left <= 0) this.lot(); return; }
      for (const s of this.alive()) if (s.bot && s.i !== q.by && !q.out.includes(s.i)) { if (q.act[s.i] == null) { q.act[s.i] = 1.2 + this.r() * 2.6; q.lim[s.i] = this.limit(s, p); } if ((q.act[s.i] -= DT) <= 0) { if (q.lim[s.i] > q.price) this.bid(s, q.price + 1, q.k); else this.pass(s, q.k); } }
      if (this.left > 0 && this.rivals().length) return;
      if (q.by >= 0) { const s = this.seats[q.by]; s.coins -= q.price; this.buys[s.i + '-' + p.id] = q.price; q.gone = this.join(s, p); } else q.gone = null; q.log.push({ id: p.id, i: q.by, price: q.price }); q.st = 'sold'; this.left = TIME.sold; this.rev++;
    }
    // новичок садится на скамейку; если мест нет, уходит самый слабый
    join(s, p) { this.draft.mark(p); s.bench.push(p); if (s.bench.length <= BENCH) return null; const gk = s.bench.filter(b => b.pos === 'GK').length, w = s.bench.filter(b => b !== p && (b.pos !== 'GK' || gk > 1)).sort((a, b) => a.ovr - b.ovr)[0]; s.bench.splice(s.bench.indexOf(w), 1); this.used.delete(w.id); for (const k of w.kin || []) this.used.delete(k); return w.id; }
  }
  const api = { World, COINS, LOTS, LIGHT, TIME, BENCH, lvl }; if (node) module.exports = api; else root.WorldCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
