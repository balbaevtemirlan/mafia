// «Колония: Стратегия» — правила партии без интерфейса.
// Всё состояние лежит в одном объекте, случайность идёт из S.seed: позже это пригодится для комнат.
(function (root) {
'use strict';

const RES = ['food', 'water', 'wood', 'stone', 'money'];
const TERRAIN = {
  pasture: { n: 'Пастбище', def: 0, base: { food: 2 }, prod: { n: 'Загон', i: '🐎', give: 'food' } },
  steppe:  { n: 'Степь',    def: 0, base: { food: 1 }, prod: { n: 'Пашня', i: '🌾', give: 'food' } },
  lake:    { n: 'Озеро',    def: 0, base: { water: 3 }, prod: { n: 'Рыбный стан', i: '🐟', give: 'food' } },
  grove:   { n: 'Роща',     def: .15, base: { wood: 2 }, prod: { n: 'Делянка', i: '🪓', give: 'wood' } },
  hills:   { n: 'Горы',     def: .3, base: { stone: 2 }, prod: { n: 'Каменоломня', i: '⛏', give: 'stone' } }
};
const BUILDINGS = {
  prod:     { n: 'Хозяйство', i: '🌾', cost: { wood: 3, money: 2 }, d: '+2 ресурса этой клетки за уровень' },
  well:     { n: 'Колодец',   i: '💧', cost: { wood: 2, stone: 2 }, d: '+2 воды за уровень' },
  market:   { n: 'Базар',     i: '⚖️', cost: { wood: 3, stone: 2 }, d: '+2 тенге за уровень и выгоднее обмен' },
  barracks: { n: 'Казармы',   i: '⚔️', cost: { wood: 3, stone: 3 }, d: 'Здесь можно нанимать войско. Уровень 2 — лучники, 3 — конница' },
  tower:    { n: 'Вышка',     i: '🗼', cost: { wood: 4, stone: 1 }, d: 'Раньше предупреждает о набеге хана, +10% защиты за уровень' },
  fort:     { n: 'Стены',     i: '🧱', cost: { stone: 5, money: 2 }, d: '+25% защиты за уровень' }
};
const ROADS = ['Нет дороги', 'Тропа', 'Караванный путь', 'Тракт'];
const UNITS = {
  inf: { n: 'Пехота',  i: '🗡', atk: 3, def: 3, cost: { food: 2, money: 2 }, lvl: 1, carry: 2 },
  arc: { n: 'Лучники', i: '🏹', atk: 2, def: 4, cost: { food: 2, wood: 2, money: 2 }, lvl: 2, carry: 1 },
  cav: { n: 'Конница', i: '🏇', atk: 4, def: 2, cost: { food: 3, water: 2, money: 3 }, lvl: 3, carry: 4 }
};
const PLAYERS = [
  { n: 'Вы', c: '#7ccf6a' }, { n: 'Род Арыстана', c: '#e0a24a' }, { n: 'Род Бурибая', c: '#5fa8e0' },
  { n: 'Род Сары', c: '#d96a8f' }, { n: 'Род Кайрата', c: '#a98be0' }, { n: 'Род Айганым', c: '#e0665a' }
];
const DIRS = [[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
const SIDES = ['с востока', 'с северо-востока', 'с северо-запада', 'с запада', 'с юго-запада', 'с юго-востока'];

function rnd(S) { // mulberry32
  let t = S.seed = (S.seed + 0x6D2B79F5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (S, a) => a[Math.floor(rnd(S) * a.length)];
const shuffle = (S, a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(S) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const key = (q, r) => q + ',' + r;
const dist = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.r - b.r) + Math.abs(a.q + a.r - b.q - b.r)) / 2;
const neighbors = (S, h) => DIRS.map(d => S.map[key(h.q + d[0], h.r + d[1])]).filter(Boolean);
const hexes = S => Object.values(S.map);
const owned = (S, p) => hexes(S).filter(h => h.o === p);
const army = h => h.u.inf + h.u.arc + h.u.cav;
const armyOf = (S, p) => owned(S, p).reduce((s, h) => s + army(h), 0);
const canPay = (P, c) => Object.keys(c).every(k => P.res[k] >= c[k]);
const pay = (P, c) => { for (const k in c) P.res[k] -= c[k]; };

function newGame(opt) {
  const n = Math.max(2, Math.min(6, opt.players || 4));
  const R = n <= 3 ? 3 : 4;
  const S = { v: 2, fog: opt.fog !== false, seed: (opt.seed ?? Date.now()) | 0, R, turn: 1, map: {}, p: [], end: opt.end || { type: 'turns', val: 30 },
    started: opt.now || 0, orders: [], log: [], raid: null, nextRaid: 6, over: null };
  const bag = ['pasture','pasture','pasture','steppe','steppe','steppe','lake','grove','grove','hills','hills'];
  for (let q = -R; q <= R; q++) for (let r = Math.max(-R, -q - R); r <= Math.min(R, -q + R); r++)
    S.map[key(q, r)] = { q, r, t: pick(S, bag), o: -1, b: null, l: 0, road: 0, u: { inf: 0, arc: 0, cav: 0 } };
  const corners = DIRS.map(d => [d[0] * (R - 1), d[1] * (R - 1)]);
  const spots = { 2: [0,3], 3: [0,2,4], 4: [0,1,3,4], 5: [0,1,2,3,4], 6: [0,1,2,3,4,5] }[n];
  spots.forEach((c, i) => {
    const h = S.map[key(...corners[c])];
    S.p.push({ n: PLAYERS[i].n, c: PLAYERS[i].c, bot: i > 0, cap: key(h.q, h.r), hero: { k: key(h.q, h.r), by: null }, res: { food: 8, water: 8, wood: 8, stone: 5, money: 8 } });
    Object.assign(h, { t: 'steppe', o: i, b: 'barracks', l: 1 });
    h.u.inf = 2;
    // две соседние клетки с водой и едой, чтобы старт был честным
    const near = shuffle(S, neighbors(S, h).filter(x => x.o === -1));
    ['lake', 'pasture'].forEach((t, k) => { if (near[k]) Object.assign(near[k], { t, o: i }); });
    if (near[2] && near[2].o === -1) near[2].t = 'grove';
    if (near[3] && near[3].o === -1) near[3].t = 'hills';
  });
  log(S, 'Степь открыта. Займите земли и переживите набеги.');
  return S;
}

function log(S, text, who) { S.log.unshift({ t: S.turn, text, who: who || null }); if (S.log.length > 60) S.log.pop(); }

function income(S, p) {
  const inc = { food: 0, water: 0, wood: 0, stone: 0, money: 2 };
  for (const h of owned(S, p)) {
    const T = TERRAIN[h.t];
    for (const k in T.base) inc[k] += T.base[k];
    if (h.b === 'prod') inc[T.prod.give] += 2 * h.l;
    if (h.b === 'well') inc.water += 2 * h.l;
    if (h.b === 'market') inc.money += 2 * h.l;
    inc.money += h.road * .5;
  }
  inc.money = Math.floor(inc.money);
  const eat = Math.ceil(armyOf(S, p) / 2);
  return { gain: inc, eat };
}

function buildCost(h, type) {
  const lvl = h.b === type ? h.l + 1 : 1;
  const c = {};
  for (const k in BUILDINGS[type].cost) c[k] = BUILDINGS[type].cost[k] * lvl;
  return c;
}
function build(S, p, k, type) {
  const h = S.map[k], P = S.p[p];
  if (!h || h.o !== p || !BUILDINGS[type]) return false;
  if (h.b && h.b !== type && k === P.cap) return false; // казармы стойбища не сносятся
  if (h.b === type && h.l >= 3) return false;
  const c = buildCost(h, type);
  if (!canPay(P, c)) return false;
  pay(P, c);
  h.l = h.b === type ? h.l + 1 : 1;
  h.b = type;
  return true;
}
const roadCost = h => ({ stone: 2 * (h.road + 1), money: h.road + 1 });
function road(S, p, k) {
  const h = S.map[k], P = S.p[p];
  if (!h || h.o !== p || h.road >= 3 || !canPay(P, roadCost(h))) return false;
  pay(P, roadCost(h)); h.road++; return true;
}
function recruit(S, p, k, type) {
  const h = S.map[k], P = S.p[p], U = UNITS[type];
  if (!h || h.o !== p || h.b !== 'barracks' || !U || h.l < U.lvl || !canPay(P, U.cost)) return false;
  pay(P, U.cost); h.u[type]++; return true;
}
function marketRate(S, p) {
  const best = Math.max(0, ...owned(S, p).filter(h => h.b === 'market').map(h => h.l));
  return best >= 2 ? 2 : 3;
}
function trade(S, p, give, take) {
  const P = S.p[p], rate = marketRate(S, p);
  if (give === take || !RES.includes(give) || !RES.includes(take) || P.res[give] < rate) return false;
  P.res[give] -= rate; P.res[take]++; return true;
}

// С тракта и караванного пути войско достаёт на 2 клетки, иначе только до соседней.
// Отряд из одной конницы идёт на 2 клетки; вместе с пешими движется с их скоростью.
function targets(S, k, u) {
  const h = S.map[k], riders = u && u.cav > 0 && !u.inf && !u.arc, range = riders || h.road >= 2 ? 2 : 1;
  return hexes(S).filter(x => x !== h && dist(h, x) <= range);
}
function queued(S, k) { // войска, уже получившие приказ с этой клетки
  const q = { inf: 0, arc: 0, cav: 0 };
  for (const o of S.orders) if (o.from === k) for (const t in q) q[t] += o.u[t];
  return q;
}
function order(S, p, from, to, u, hero) {
  const h = S.map[from];
  if (!h || h.o !== p) return false;
  const q = queued(S, from), send = {};
  for (const t in UNITS) send[t] = Math.max(0, Math.min(u[t] | 0, h.u[t] - q[t]));
  if (!army({ u: send }) || !targets(S, from, send).some(x => key(x.q, x.r) === to)) return false;
  S.orders.push({ p, from, to, u: send, hero: !!hero && heroAt(S, p, h) && !S.orders.some(o => o.p === p && o.hero) });
  return true;
}

const power = (u, f) => Object.keys(UNITS).reduce((s, t) => s + u[t] * UNITS[t][f], 0);
const RANSOM = 12;
const HERO = v => (v + 4) * 1.2; // батыр: +4 к силе и ещё пятая часть сверху
const heroAt = (S, p, h) => p >= 0 && S.p[p].hero.k === key(h.q, h.r);
function capture(S, p, by) {
  S.p[p].hero = { k: null, by };
  log(S, `Батыр (${S.p[p].n}) попал в плен ${by === 'khan' ? 'к хану' : '(' + S.p[by].n + ')'}.`, by === 'khan' ? [p] : [p, by]);
}
function ransom(S, p) {
  const P = S.p[p], by = P.hero.by;
  if (by === null || P.res.money < RANSOM) return false;
  P.res.money -= RANSOM;
  if (by !== 'khan') S.p[by].res.money += RANSOM;
  P.hero = { k: P.cap, by: null };
  return true;
}
const tributeCost = S => 6 + Math.floor(S.turn / 3);
// Откупившегося орда обходит: его клетки из целей заменяются соседскими.
function tribute(S, p) {
  const r = S.raid, P = S.p[p], c = tributeCost(S);
  if (!r || r.paid.includes(p) || P.res.money < c) return false;
  P.res.money -= c; r.paid.push(p);
  const lost = r.targets.filter(k => S.map[k].o === p);
  r.targets = r.targets.filter(k => !lost.includes(k));
  const pool = shuffle(S, hexes(S).filter(h => h.o >= 0 && !r.paid.includes(h.o) && !r.targets.includes(key(h.q, h.r))));
  r.targets.push(...pool.slice(0, lost.length).map(h => key(h.q, h.r)));
  return true;
}
// Что видит игрок: свои клетки и соседние, вокруг вышки и батыра дальше.
function vision(S, p) {
  const seen = new Set(), look = (h, n) => { for (const x of hexes(S)) if (dist(h, x) <= n) seen.add(key(x.q, x.r)); };
  for (const h of owned(S, p)) look(h, h.b === 'tower' ? 1 + Math.min(2, h.l) : 1);
  if (S.p[p].hero.k) look(S.map[S.p[p].hero.k], 2);
  return seen;
}
function defence(S, h) {
  let m = 1 + TERRAIN[h.t].def;
  if (h.b === 'fort') m += .25 * h.l;
  if (h.b === 'tower') m += .1 * h.l;
  if (h.o >= 0 && S.p[h.o].cap === key(h.q, h.r)) m += .5;
  const base = power(h.u, 'def');
  return (heroAt(S, h.o, h) ? HERO(base) : base) * m;
}
function lose(S, u, share) { // убирает долю войска, случайных воинов
  let n = Math.round(army({ u }) * share);
  while (n-- > 0 && army({ u })) {
    const pool = [];
    for (const t in UNITS) for (let i = 0; i < u[t]; i++) pool.push(t);
    u[pick(S, pool)]--;
  }
}
function loot(S, from, to, limit) {
  let taken = 0;
  while (taken < limit) {
    const have = RES.filter(k => from.res[k] > 0);
    if (!have.length) break;
    const k = pick(S, have); from.res[k]--; if (to) to.res[k]++; taken++;
  }
  return taken;
}
const add = (a, b) => { for (const t in UNITS) a[t] += b[t]; };

const mark = (S, h, by, res, o) => (S.marks = S.marks || []).push({ k: key(h.q, h.r), by, res, o });
function fight(S, p, h, u, hero) {
  const o0 = h.o, r = battle(S, p, h, u, hero);
  mark(S, h, p, r.res, o0);
  return r;
}
function battle(S, p, h, u, hero) {
  const P = S.p[p], o = h.o, D = o >= 0 ? S.p[o] : null;
  const where = TERRAIN[h.t].n.toLowerCase();
  const def = defence(S, h) * (.85 + rnd(S) * .3);
  const atk = (hero ? HERO(power(u, 'atk')) : power(u, 'atk')) * (.85 + rnd(S) * .3);
  const carry = () => Object.keys(UNITS).reduce((s, t) => s + u[t] * UNITS[t].carry, 0);
  const capital = D && D.cap === key(h.q, h.r);
  const ratio = def ? atk / def : 99;
  if (ratio >= 1.15) {
    lose(S, u, def ? Math.min(.6, .4 / ratio) : 0);
    lose(S, h.u, .6);
    if (capital) { // стойбище не захватывается: игрок не выбывает
      const got = loot(S, D, P, carry() + 3);
      log(S, `${P.n}: прорыв в стойбище (${D.n}), добыча ${got}. Стойбище устояло.`, [p, o]);
      return { res: 'loot', back: u };
    }
    if (heroAt(S, o, h)) capture(S, o, p);
    if (hero) S.p[p].hero.k = key(h.q, h.r);
    if (D) { // выжившие защитники отступают в стойбище
      add(S.map[D.cap].u, h.u);
      loot(S, D, P, 2);
      log(S, `${P.n}: захвачена клетка «${where}» (${D.n}).`, [p, o]);
    }
    h.o = p; h.u = u; h.l = Math.max(h.b ? 1 : 0, h.l - 1);
    return { res: 'take' };
  }
  if (ratio >= .5) {
    lose(S, u, ratio >= .75 ? .35 : .45);
    lose(S, h.u, ratio >= .75 ? .35 : .15);
    const got = D ? loot(S, D, P, Math.ceil(carry() * (ratio >= .75 ? 1 : .5))) : 0;
    log(S, D ? `${D.n}: земля удержана (${where}), но ${P.n} уносит добычу: ${got}.` : `${P.n}: клетку занять не удалось.`, [p, o]);
    return { res: 'loot', back: u };
  }
  lose(S, u, .6);
  if (hero && D) capture(S, p, o);
  log(S, D ? `${D.n}: атака отбита (${P.n}).` : `${P.n}: отряд отступил.`, [p, o]);
  return { res: 'held', back: u };
}

function resolveOrders(S) {
  // сначала все отряды выходят со своих клеток, потом приказы выполняются в случайном порядке
  const moving = [];
  for (const o of S.orders) {
    const h = S.map[o.from];
    if (h.o !== o.p) continue;
    const u = {};
    for (const t in UNITS) { u[t] = Math.min(o.u[t], h.u[t]); h.u[t] -= u[t]; }
    const hero = o.hero && heroAt(S, o.p, h);
    if (!army({ u })) continue;
    if (hero) S.p[o.p].hero.k = null; // в пути
    moving.push({ ...o, u, hero });
  }
  S.orders = [];
  const home = o => S.map[o.from].o === o.p ? S.map[o.from] : S.map[S.p[o.p].cap];
  const moves = moving.filter(o => S.map[o.to].o === o.p);
  const arrive = (o, h) => { add(h.u, o.u); if (o.hero) S.p[o.p].hero.k = key(h.q, h.r); };
  for (const o of moves) arrive(o, S.map[o.to]);
  for (const o of shuffle(S, moving.filter(o => !moves.includes(o)))) {
    const h = S.map[o.to];
    if (h.o === o.p) { arrive(o, h); continue; }
    const r = fight(S, o.p, h, o.u, o.hero);
    if (r.back) { const b = home(o); add(b.u, r.back); if (o.hero && S.p[o.p].hero.by === null) S.p[o.p].hero.k = key(b.q, b.r); }
  }
  // батыр, чью клетку захватили, пока он там стоял, уже в плену; на всякий случай возвращаем заблудившихся
  S.p.forEach(P => { const h = P.hero.k && S.map[P.hero.k]; if (P.hero.by === null && (!h || S.p[h.o] !== P)) P.hero.k = P.cap; });
}

// ---------- набеги хана ----------
function planRaid(S) {
  const side = Math.floor(rnd(S) * 6), d = DIRS[side];
  const score = h => h.q * (2 * d[0] + d[1]) + h.r * (d[0] + 2 * d[1]); // чем больше, тем ближе к краю, откуда идут
  const pool = hexes(S).filter(h => h.o >= 0).sort((a, b) => score(b) - score(a));
  const count = Math.min(pool.length, 2 + Math.floor(S.turn / 8) + Math.floor(S.p.length / 2));
  const t = shuffle(S, pool.slice(0, count * 2)).slice(0, count).map(h => key(h.q, h.r));
  S.raid = { in: 3, side, targets: t, power: 6 + Math.floor(S.turn * .6), paid: [] };
  S.p.forEach((P, p) => { // боты решают сразу, чтобы игрок видел, куда повернула орда
    if (P.bot && P.res.money >= tributeCost(S) + 4 && S.raid.targets.some(k => S.map[k].o === p) && rnd(S) < .5) tribute(S, p);
  });
}
function raidSight(S, p) { // за сколько ходов игрок видит набег и видит ли цели
  const lvl = Math.max(0, ...owned(S, p).filter(h => h.b === 'tower').map(h => h.l));
  return { turns: Math.min(3, 1 + lvl), exact: lvl > 0, lvl };
}
function runRaid(S) {
  const r = S.raid;
  log(S, `Набег хана ${SIDES[r.side]}!`, 'raid');
  for (const k of r.targets) {
    const h = S.map[k];
    if (h.o < 0) continue;
    const P = S.p[h.o], def = defence(S, h) * (.85 + rnd(S) * .3), where = TERRAIN[h.t].n.toLowerCase();
    if (def >= r.power) {
      lose(S, h.u, .2);
      P.res.money += 3;
      log(S, `${P.n}: набег отбит (${where}), трофеи 3 тенге.`, [h.o]);
      mark(S, h, 'khan', 'held', h.o);
      continue;
    }
    lose(S, h.u, .5);
    loot(S, P, null, 4);
    if (h.l > 0 && k !== P.cap) { h.l--; if (!h.l) h.b = null; } else if (h.road) h.road--;
    const empty = !army(h) && k !== P.cap;
    log(S, `${P.n}: клетка «${where}» разорена${empty ? ' и потеряна' : ''}.`, [h.o]);
    mark(S, h, 'khan', empty ? 'take' : 'loot', h.o);
    if (empty) { if (heroAt(S, h.o, h)) capture(S, h.o, 'khan'); h.o = -1; }
  }
  S.raid = null;
  S.nextRaid = S.turn + 4 + Math.floor(rnd(S) * 3);
}

function upkeep(S) {
  S.p.forEach((P, p) => {
    const { gain, eat } = income(S, p);
    for (const k of RES) P.res[k] += gain[k];
    for (const k of ['food', 'water']) {
      P.res[k] -= eat;
      if (P.res[k] < 0) {
        const gone = Math.ceil(-P.res[k] / 2);
        P.res[k] = 0;
        for (let i = 0; i < gone; i++) {
          const h = pick(S, owned(S, p).filter(army));
          if (h) lose(S, h.u, 1 / army(h));
        }
        log(S, `${P.n}: ${k === 'food' ? 'голод' : 'жажда'}, часть войска разбежалась.`, [p]);
      }
    }
  });
}

// ---------- боты ----------
function botTurn(S, p) {
  const P = S.p[p], mine = () => owned(S, p);
  for (const k of ['food', 'water', 'wood', 'stone']) // меняет излишки на то, чего не хватает
    if (P.res[k] < 3) { const g = RES.filter(x => x !== k && P.res[x] > 10)[0]; if (g) trade(S, p, g, k); }
  if (P.res.money >= RANSOM + 3) ransom(S, p);
  const inc = income(S, p);
  const cap = S.map[P.cap];
  const room = () => armyOf(S, p) < Math.min(2 * Math.min(inc.gain.food, inc.gain.water), 4 + mine().length);
  if (cap.l < 2 && S.turn > 6) build(S, p, P.cap, 'barracks');
  for (let i = 0; i < 3 && room(); i++) {
    const t = cap.l >= 3 && rnd(S) < .4 ? 'cav' : cap.l >= 2 && rnd(S) < .5 ? 'arc' : 'inf';
    if (!recruit(S, p, P.cap, t)) break;
  }
  const free = shuffle(S, mine().filter(h => !h.b));
  if (free.length) {
    const h = free[0];
    const type = inc.gain.water <= inc.eat + 1 && h.t !== 'lake' ? 'well' : pick(S, ['prod', 'prod', 'prod', 'market', 'tower', 'fort']);
    build(S, p, key(h.q, h.r), type);
  } else if (rnd(S) < .5) {
    const h = pick(S, mine().filter(x => x.b && x.l < 3));
    if (h) build(S, p, key(h.q, h.r), h.b);
  }
  const claimed = new Set();
  for (const h of shuffle(S, mine())) {
    const k = key(h.q, h.r), isCap = k === P.cap;
    const u = { ...h.u };
    if (isCap) lose(S, u, Math.min(1, 1 / Math.max(1, army(h)))); // одного оставляет дома (не теряя его: это копия)
    if (!army({ u })) continue;
    const t = targets(S, k, u).filter(x => x.o !== p && !claimed.has(key(x.q, x.r)));
    const empty = t.filter(x => x.o === -1);
    if (empty.length) {
      const x = pick(S, empty), one = { inf: 0, arc: 0, cav: 0 };
      one[u.inf ? 'inf' : u.arc ? 'arc' : 'cav'] = 1;
      if (targets(S, k, one).includes(x) && order(S, p, k, key(x.q, x.r), one)) claimed.add(key(x.q, x.r));
      continue;
    }
    const weak = t.filter(x => power(u, 'atk') > defence(S, x) * 1.3 && S.turn > 5);
    if (weak.length) { const x = pick(S, weak); order(S, p, k, key(x.q, x.r), u, army({ u }) >= 3); continue; }
    // нет цели рядом: подтянуться ближе к границе
    const enemy = hexes(S).filter(x => x.o !== p);
    const near = x => Math.min(...enemy.map(e => dist(x, e)));
    const step = targets(S, k, u).filter(x => x.o === p && near(x) < near(h));
    if (step.length && !isCap) { const x = pick(S, step); order(S, p, k, key(x.q, x.r), u); }
  }
}

function standings(S) {
  return S.p.map((P, p) => ({ p, n: P.n, c: P.c, land: owned(S, p).length, army: armyOf(S, p),
    wealth: RES.reduce((s, k) => s + P.res[k], 0) }))
    .sort((a, b) => b.land - a.land || b.army - a.army || b.wealth - a.wealth);
}
function checkEnd(S, now) {
  const e = S.end, top = standings(S)[0];
  const done = e.type === 'turns' ? S.turn > e.val : e.type === 'goal' ? top.land >= e.val :
    e.type === 'time' ? now - S.started >= e.val * 60000 : false;
  if (done) finish(S);
}
function finish(S) { const w = standings(S)[0]; S.over = w.p; log(S, `Партия окончена. Побеждает: ${w.n}.`, 'raid'); }

function endTurn(S, now) {
  if (S.over !== null) return;
  S.marks = [];
  S.p.forEach((P, p) => { if (P.bot) botTurn(S, p); });
  resolveOrders(S);
  if (S.raid && --S.raid.in <= 0) runRaid(S);
  upkeep(S);
  S.turn++;
  if (!S.raid && S.turn >= S.nextRaid - 3) planRaid(S);
  checkEnd(S, now || 0);
}

const api = { RANSOM, ransom, tribute, tributeCost, vision, heroAt, DIRS, RES, TERRAIN, BUILDINGS, ROADS, UNITS, PLAYERS, SIDES, key, dist, army, armyOf, owned, hexes, targets, queued,
  newGame, income, buildCost, build, roadCost, road, recruit, trade, marketRate, order, defence, power, raidSight,
  standings, endTurn, finish, canPay };
if (typeof module !== 'undefined') module.exports = api; else root.Colony = api;
})(this);
