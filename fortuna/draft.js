// Логика драфта без графики. Один экземпляр на комнату: его ведёт хост, остальные только шлют выбор.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, E = node ? require('./engine.js') : root.Engine, CO = node ? require('./coaches.js') : root.Coaches;
  // Сектора колеса: вес в процентах, порядок по кругу
  const SECTORS = [
    { id: 'three', w: 15.5, n: '1 из 3', t: 'Каждому свои три игрока, берёшь одного' }, { id: 'legend', w: 6, n: 'Легенда', t: 'Редкая удача! Три случайные легенды, берёшь одну' },
    { id: 'gold', w: 1.5, n: 'Золотой мяч', t: 'Космос! Два обладателя «Золотого мяча», берёшь одного' },
    { id: 'league', w: 14, n: 'Лига', t: 'Пять случайных игроков этой лиги, берёшь одного' }, { id: 'bag', w: 4, n: 'Кот в мешке', t: 'Видно только рейтинг и позицию' },
    { id: 'u25', w: 11, n: 'До 25 лет', t: 'Пять случайных игроков младше 25, берёшь одного' }, { id: 'steal', w: 2, n: 'Кража', t: 'По очереди меняем своего на чужого, потом крутим ещё раз' },
    { id: 'club', w: 12, n: 'Клуб', t: 'Каждому свой клуб и пять случайных игроков из него' }, { id: 'any', w: 5, n: 'Любой', t: 'Любой игрок на твой вкус' },
    { id: 'o30', w: 11, n: 'Старше 30', t: 'Пять случайных игроков старше 30, берёшь одного' }, { id: 'foe', w: 2, n: 'Выбор врага', t: 'Ты выбираешь соседу, а сосед выбирает другому' },
    { id: 'turn', w: 11, n: 'По очереди', t: 'Игроков столько же, сколько вас. Очередь случайная' }, { id: 'nation', w: 5, n: 'Сборная', t: 'Пять случайных игроков этой страны, берёшь одного' }];
  // HAND — каждому свои случайные карты: [сколько, нижний рейтинг]; «Любой» — общий список, кто первый взял
  const HAND = { three: [3, 78], bag: [3, 76], foe: [3, 78], league: [5, 76], u25: [5, 75], nation: [5, 74], club: [5, 70], o30: [5, 76], legend: [3, 0], gold: [2, 0] };
  const NATION = { Spain: 'Испания', France: 'Франция', England: 'Англия', Germany: 'Германия', Italy: 'Италия', Brazil: 'Бразилия', Holland: 'Нидерланды', Portugal: 'Португалия', Argentina: 'Аргентина', Belgium: 'Бельгия', Morocco: 'Марокко', Denmark: 'Дания', Senegal: 'Сенегал', Switzerland: 'Швейцария', Croatia: 'Хорватия', Austria: 'Австрия', "Côte d'Ivoire": "Кот-д'Ивуар", Nigeria: 'Нигерия', Sweden: 'Швеция', Uruguay: 'Уругвай', Japan: 'Япония', Norway: 'Норвегия', Turkey: 'Турция', Serbia: 'Сербия', Colombia: 'Колумбия', Poland: 'Польша' };
  const LEAGUES = ['АПЛ', 'Ла Лига', 'Серия A', 'Бундеслига', 'Лига 1'], NATURAL = .94, PICK = 60, SPIN = 5, REEL = 4.6, HIRE = 40;

  // переставить игроков под новую схему с наименьшей потерей
  function arrange(f, slots) {
    const F = E.FORMATIONS[f], out = Array(11).fill(null), pl = slots.filter(Boolean), pairs = []; for (const p of pl) for (let k = 0; k < 11; k++) if ((k === 0) === (p.pos === 'GK')) pairs.push([E.fit(p, F[k][0]) + p.ovr / 3000 - k / 1e6, p, k]);
    pairs.sort((a, b) => b[0] - a[0]); const u = new Set(); for (const [, p, k] of pairs) if (!u.has(p) && !out[k]) { u.add(p); out[k] = p; } return out;
  }

  class Draft {
    // seats: [{name, kit, formation, tactic, bot, level}], today: дата для возраста
    constructor(pool, seats, seed, today) { // today: 'ГГГГ-ММ-ДД', одинаковая у всех
      this.pool = pool; this.by = new Map(pool.map(p => [p.id, p])); this.r = E.rng(seed); this.used = new Set(); this.rev = 0; this.round = 1; this.angle = 0; this.spinner = Math.floor(this.r() * seats.length);
      const cut = y => (+today.slice(0, 4) - y) + today.slice(4); this.c25 = cut(25); this.c31 = cut(31);
      this.seats = seats.map((s, i) => ({ ...s, i, slots: Array(11).fill(null), bench: [], opts: null, got: null, wait: 0, forSeat: i, par: null }));
      this.clubs = Object.entries(pool.reduce((a, p) => { if (LEAGUES.includes(p.league)) a[p.club] = (a[p.club] || 0) + 1; return a; }, {})).filter(q => q[1] >= 15).map(q => q[0]); this.deals();
    }
    role(s, k) { return E.FORMATIONS[s.formation][k][0]; }
    open(s) { return s.slots.map((p, k) => p ? -1 : k).filter(k => k >= 0); }
    // лучшая свободная позиция для игрока; min — порог совместимости
    place(s, p, min) { let b = null; for (const k of this.open(s)) { const ro = this.role(s, k); if ((ro === 'GK') !== (p.pos === 'GK')) continue; const f = E.fit(p, ro); if (f >= (min == null ? NATURAL : min) && (!b || f > b.f)) b = { slot: k, f, role: ro }; } return b; }
    match(p, sec, par) {
      if (this.used.has(p.id)) return false; if (sec === 'gold' || p.gold) return sec === 'gold' && !!p.gold; if (sec === 'legend') return p.legend; if (p.legend) return false;
      return sec === 'league' ? p.league === par : sec === 'club' ? p.club === par : sec === 'nation' ? p.nation === par : sec === 'u25' ? (p.yo != null ? p.yo < 25 : p.born > this.c25) : sec === 'o30' ? (p.yo != null ? p.yo > 30 : p.born <= this.c31) : true;
    }
    list(s, sec, par) { return this.pool.filter(p => this.match(p, sec || this.sec.id, sec ? par : this.par) && this.place(s, p)); }
    // две версии одного человека в партии вместе не бывают
    mark(p) { this.used.add(p.id); for (const k of p.kin || []) this.used.add(k); }
    one(a) { return a[Math.floor(this.r() * a.length)]; }

    // ---------- Тренеры: до первого игрока каждому трое разных стилей, берёшь одного ----------
    deals() {
      const l = CO.LIST.map(c => [this.r(), c]).sort((a, b) => a[0] - b[0]).map(q => q[1]); this.phase = 'cspin'; this.left = REEL; this.sec = null; this.turnOf = -1;
      for (const s of this.seats) { s.coach = null; s.hire = []; for (let k = 0; k < l.length && s.hire.length < 3; k++) if (!s.hire.some(c => c.style === l[k].style)) s.hire.push(...l.splice(k--, 1)); s.wait = 3 + this.r() * 9; } this.rev++;
    }
    coach(i, id) { const s = this.seats[i], c = s.hire.find(q => q.id === id); if (this.phase !== 'coach' || s.coach || !c) return false; s.coach = c; this.rev++; if (this.seats.every(q => q.coach)) { this.phase = 'cshow'; this.left = 5.5; } return true; }
    hireTick(dt) {
      this.left -= dt; if (this.phase === 'cspin') { if (this.left <= 0) { this.phase = 'coach'; this.left = HIRE; this.rev++; } return; }
      if (this.phase === 'cshow') { if (this.left <= 0) this.ready(); return; }
      const hum = this.seats.some(s => !s.bot && !s.coach); for (const s of this.seats) { if (s.coach) continue; if (s.bot) s.wait -= dt * (hum ? 1 : 9); if (this.left <= 0 || s.bot && s.wait <= 0) this.coach(s.i, this.one(s.hire).id); }
    }

    ready() { this.phase = 'ready'; this.left = this.seats[this.spinner].bot ? 1.6 : 12; this.sec = null; this.par = null; this.turnOf = -1; for (const s of this.seats) { s.opts = null; s.got = null; s.forSeat = s.i; } this.rev++; }
    // Сначала решаем, что выпадет, и проверяем, что всем хватит игроков. Потом крутим колесо.
    spin(i) {
      if (this.phase !== 'ready' || i !== this.spinner) return false; let sec, t, par = null, ok = false;
      for (let g = 0; g < 60 && !ok; g++) { t = this.r() * 100; let a = 0; sec = SECTORS.find(s => (a += s.w) > t); par = null; ok = this.prep(sec.id, q => par = q); }
      if (!ok) { sec = SECTORS[0]; t = 1 + this.r() * 13; this.prep('three', () => { }); }
      this.sec = sec; this.par = par; const A = Math.PI * 2, to = -t / 100 * A; let end = to; while (end < this.angle + A * 5) end += A; this.from = this.angle; this.to = end; this.phase = 'spin'; this.left = SPIN; this.rev++; return true;
    }
    // раздать каждому n разных карт; clubs — у каждого свой клуб
    deal(id, par) {
      const S = this.seats, [n, lo] = HAND[id], taken = new Set(); this.hands = [];
      for (let i = 0; i < S.length; i++) {
        const s = id === 'foe' ? S[(i + 1) % S.length] : S[i]; let h = [];
        for (let g = 0; g < (id === 'club' ? 26 : 1) && h.length < n; g++) {
          const pr = id === 'club' ? this.one(this.clubs) : par, c = this.pool.filter(p => p.ovr >= lo && !taken.has(p.id) && this.match(p, id, pr) && this.place(s, p)); h = [];
          if (c.length >= n) for (let q = 0; q < 200 && h.length < n; q++) { const p = this.one(c); if (!h.includes(p)) h.push(p); } S[i].par = id === 'club' ? pr : null;
        }
        if (h.length < n) return false; for (const p of h) taken.add(p.id); this.hands.push(h);
      }
      return true;
    }
    prep(id, set) {
      const S = this.seats, n = S.length;
      if (id === 'steal') return this.round >= 4 && !this.stole && n > 1;
      if (id === 'gold' && S.some(s => s.slots.some(p => p && p.gold))) return false;
      if (id === 'any') return S.every(s => this.list(s, id, null).length >= n);
      if (id === 'league' || id === 'nation') { const src = id === 'league' ? LEAGUES : Object.keys(NATION); for (let g = 0; g < 12; g++) { const par = this.one(src); if (this.deal(id, par)) { set(par); return true; } } return false; }
      if (id === 'turn') {
        if (!S.every(s => this.open(s).some(k => this.role(s, k) !== 'GK'))) return false; const c = []; for (let g = 0; g < 90; g++) { const p = this.one(this.pool); if (!p.legend && !p.gold && p.pos !== 'GK' && p.ovr >= 79 && !this.used.has(p.id) && !c.includes(p)) c.push(p); } if (c.length < n) return false;
        this.cards = c.map(p => [S.filter(s => this.place(s, p)).length + this.r() * .8, p]).sort((a, b) => b[0] - a[0]).slice(0, n).map(q => q[1]); return true;
      }
      return this.deal(id, null);
    }
    begin() {
      const id = this.sec.id, S = this.seats; this.phase = 'pick'; this.left = PICK;
      if (id === 'steal' || id === 'turn') { this.order = S.map(s => [this.r(), s.i]).sort((a, b) => a[0] - b[0]).map(q => q[1]); this.turnOf = -1; this.next(); }
      else for (const s of S) { s.wait = 4 + this.r() * 15; if (HAND[id]) { s.opts = this.hands[s.i]; if (id === 'foe') s.forSeat = (s.i + 1) % S.length; } } this.rev++;
    }
    next() { const k = this.turnOf < 0 ? 0 : this.order.indexOf(this.turnOf) + 1; if (k >= this.order.length) return this.close(); this.turnOf = this.order[k]; this.left = PICK; const s = this.seats[this.turnOf]; s.wait = 1.7 + this.r() * 1.6; if (this.sec.id === 'turn') s.opts = this.cards.filter(p => !this.used.has(p.id)); this.rev++; }
    canPick(i) { const s = this.seats[i]; return this.phase === 'pick' && !s.done && (this.turnOf < 0 || this.turnOf === i); }
    options(i) { const s = this.seats[i]; if (this.phase !== 'pick' || this.sec.id === 'steal') return []; return s.opts ? s.opts.filter(p => !this.used.has(p.id)) : this.list(s); }
    pick(i, id, slot) {
      const s = this.seats[i], p = this.by.get(id); if (!this.canPick(i) || this.sec.id === 'steal' || !p || this.used.has(id)) return false;
      if (s.opts ? !s.opts.includes(p) : !this.match(p, this.sec.id, this.par)) return false; const to = this.seats[s.forSeat], pl = this.place(to, p) || this.place(to, p, 0); if (!pl) return false;
      if (slot != null && s.forSeat === i && this.can(to, p, slot) && !to.slots[slot]) pl.slot = slot; to.slots[pl.slot] = p; to.got = { p, slot: pl.slot, by: i }; this.mark(p); s.done = true; this.rev++; if (this.turnOf >= 0) this.next(); else if (this.seats.every(q => q.done)) this.close(); return true;
    }
    // можно ли поставить: в ворота только вратаря, вратаря только в ворота
    can(s, p, slot) { return slot >= 0 && slot < 11 && (slot === 0) === (p.pos === 'GK'); }
    move(i, a, b) { const s = this.seats[i], x = s.slots[a], y = s.slots[b]; if (a === b || !x || !this.can(s, x, b) || y && !this.can(s, y, a)) return false; s.slots[b] = x; s.slots[a] = y || null; if (s.got && s.got.slot === a) s.got.slot = b; else if (s.got && s.got.slot === b) s.got.slot = a; this.rev++; return true; }
    form(i, f) { const s = this.seats[i]; if (!E.FORMATIONS[f] || s.formation === f) return false; s.formation = f; s.slots = arrange(f, s.slots); if (s.got) s.got.slot = s.slots.indexOf(s.got.p); this.rev++; return true; }
    // обмены, доступные игроку i: чужой против самого слабого подходящего своего
    swaps(i) { const me = this.seats[i], o = []; for (const s of this.seats) if (s !== me) s.slots.forEach((q, k) => { if (!q || q.gold) return; let b = null; me.slots.forEach((p, j) => { if (p && !p.gold && E.fit(q, this.role(me, j)) >= NATURAL && E.fit(p, this.role(s, k)) >= NATURAL && (!b || p.ovr < me.slots[b.j].ovr)) b = { j }; }); if (b && me.slots[b.j].ovr < q.ovr) o.push({ seat: s.i, k, j: b.j, take: q, give: me.slots[b.j] }); }); return o.sort((a, b) => b.take.ovr - b.give.ovr - a.take.ovr + a.give.ovr); }
    swap(i, w) { const s = this.seats[i]; if (!this.canPick(i) || this.sec.id !== 'steal') return false; if (w) { const v = this.swaps(i).find(q => q.take.id === w.take.id && q.give.id === w.give.id); if (!v) return false; this.seats[v.seat].slots[v.k] = v.give; s.slots[v.j] = v.take; s.got = { p: v.take, slot: v.j, from: v.seat, give: v.give }; } s.done = true; this.rev++; this.next(); return true; }
    botMove(s) {
      if (this.sec.id === 'steal') { const w = this.swaps(s.i); return this.swap(s.i, this.r() < .6 ? w[0] : null); }
      const to = this.seats[s.forSeat], val = p => { const q = this.place(to, p) || this.place(to, p, 0); return q ? p.ovr * q.f : 0; }, o = this.options(s.i).sort((a, b) => val(b) - val(a)); if (!o.length) return; if (s.forSeat !== s.i) return this.pick(s.i, o[o.length - 1].id);
      const few = o.length <= 5, k = s.level === 'hard' ? 0 : few ? (this.r() < (s.level === 'even' ? .8 : .4) ? 0 : Math.floor(this.r() * o.length)) : Math.floor(this.r() * Math.min(o.length, s.level === 'even' ? 6 : 26)); return this.pick(s.i, o[k].id);
    }
    close() { this.phase = 'reveal'; this.left = 3.2; this.turnOf = -1; this.rev++; }
    after() {
      for (const s of this.seats) { s.done = false; s.opts = null; } this.angle = this.to; this.spinner = (this.spinner + 1) % this.seats.length; if (this.sec.id === 'steal') this.stole = true; else { this.round++; this.stole = false; }
      if (this.round > 11) { this.packs(); this.phase = 'pack'; this.left = 0; this.rev++; } else this.ready();
    }
    packs() { for (const s of this.seats) s.bench = [['GK'], ['CB'], ['CB'], ['LB'], ['RB'], ['CDM'], ['CM', 'CAM'], ['CM', 'CAM'], ['LM', 'LW'], ['RM', 'RW'], ['ST'], ['ST']].map(rs => { const p = this.one(this.pool.filter(q => !q.legend && !this.used.has(q.id) && q.ovr >= 65 && q.ovr <= 75 && rs.includes(q.pos))); this.mark(p); return p; }); }
    tick(dt) {
      if (this.phase === 'pack') return; if (this.phase[0] === 'c') return this.hireTick(dt); this.left -= dt;
      if (this.phase === 'ready') { if (this.left <= 0) this.spin(this.spinner); }
      else if (this.phase === 'spin') { if (this.left <= 0) { this.phase = 'param'; this.left = this.par ? 3 : 2; this.angle = this.to; this.rev++; } }
      else if (this.phase === 'param') { if (this.left <= 0) this.begin(); }
      else if (this.phase === 'pick') {
        const hum = this.seats.some(s => !s.bot && !s.done), one = this.turnOf >= 0;
        for (const s of this.seats) { if (this.phase !== 'pick') return; if (s.done || one && this.turnOf !== s.i) continue; if (s.bot) { s.wait -= dt * (hum || one ? 1 : 9); if (s.wait <= 0 || this.left <= 0) { this.botMove(s); if (one) return; } } else if (this.left <= 0) { if (this.sec.id === 'steal') this.swap(s.i, null); else { const lv = s.level; s.level = 'hard'; this.botMove(s); s.level = lv; } if (one) return; } }
      } else if (this.phase === 'reveal' && this.left <= 0) this.after();
    }
    avg(s) { const a = s.slots.filter(Boolean); return a.length ? Math.round(a.reduce((q, p) => q + p.ovr, 0) / a.length) : 0; }
  }
  const api = { Draft, HAND, arrange, LEAGUES, SECTORS, NATION, SPIN, PICK, REEL }; if (node) module.exports = api; else root.DraftCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
