// «Хоррор 3D» — правила и боты, без графики. Координаты в клетках школы.
(function (root) {
  const W = 33, H = 23, CELL = 1.6;
  const G = Array.from({ length: H }, () => Array(W).fill(1)); // 0 пол, 1 стена, 2 парта/мебель
  const carve = (x1, y1, x2, y2) => { for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) G[y][x] = 0; };
  const ROOMS = [
    { n: 'Кабинет химии', r: [1, 1, 7, 8] }, { n: 'Библиотека', r: [9, 1, 15, 8] }, { n: 'Кабинет 7«Б»', r: [17, 1, 23, 8] }, { n: 'Спортзал', r: [25, 1, 31, 8] },
    { n: 'Коридор', r: [1, 10, 31, 11] },
    { n: 'Столовая', r: [1, 13, 9, 21] }, { n: 'Туалет', r: [11, 13, 13, 21] }, { n: 'Учительская', r: [15, 13, 19, 21] }, { n: 'Кабинет 5«А»', r: [21, 13, 25, 21] }, { n: 'Щитовая', r: [27, 13, 31, 21] }
  ];
  for (const q of ROOMS) carve(...q.r);
  const DOORS = [[3, 9], [6, 9], [12, 9], [20, 9], [28, 9], [8, 4], [16, 3], [24, 6], [5, 12], [12, 12], [17, 12], [23, 12], [29, 12], [10, 18], [14, 15], [20, 17], [26, 19]];
  for (const [x, y] of DOORS) G[y][x] = 0;
  const desks = (x1, y1, x2, y2, sx, sy) => { for (let y = y1; y <= y2; y += sy) for (let x = x1; x <= x2; x += sx) G[y][x] = 2; };
  desks(2, 3, 6, 7, 2, 2); desks(18, 3, 22, 7, 2, 2); desks(22, 15, 24, 19, 2, 2);
  desks(10, 3, 10, 6, 1, 1); desks(12, 3, 12, 6, 1, 1); desks(14, 3, 14, 6, 1, 1); // стеллажи
  desks(3, 15, 7, 19, 2, 2); desks(17, 16, 17, 18, 1, 1); desks(29, 16, 29, 18, 1, 2);

  // шкафчики: клетка и сторона стены (dx, dy), к которой они прижаты
  const LOCKERS = [[2, 10, 0, -1], [10, 11, 0, 1], [15, 10, 0, -1], [21, 11, 0, 1], [30, 10, 0, -1], [1, 1, -1, 0], [15, 8, 1, 0], [23, 1, 1, 0], [31, 8, 1, 0], [1, 21, -1, 0], [11, 21, 0, 1], [19, 13, 1, 0], [21, 21, 0, 1]];
  const SPOTS = [[1, 8], [7, 1], [4, 4], [9, 1], [11, 8], [15, 1], [17, 8], [21, 2], [25, 1], [31, 1], [28, 5], [1, 13], [9, 21], [13, 17], [15, 21], [19, 20], [25, 13], [23, 18], [7, 13]];
  const PANEL = [30.5, 13.7], EXIT = [1.2, 11], SPAWN = [4, 10.6], LAIR = [27.5, 17.5];
  const SPEED = { walk: 1.9, run: 2.9, crawl: .55, monster: 2.35, dash: 3.9, botMon: 1.75 };
  const LIMIT = 12 * 60;

  const solid = (x, y) => { const i = Math.floor(x), j = Math.floor(y); return i < 0 || j < 0 || i >= W || j >= H || G[j][i] > 0; };
  const wall = (x, y) => { const i = Math.floor(x), j = Math.floor(y); return i < 0 || j < 0 || i >= W || j >= H || G[j][i] === 1; };
  const R = .24;
  const free = (x, y) => !solid(x - R, y - R) && !solid(x + R, y - R) && !solid(x - R, y + R) && !solid(x + R, y + R);
  function slide(p, dx, dy) {
    const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / .2) || 1;
    for (let i = 0; i < n; i++) { if (free(p.x + dx / n, p.y)) p.x += dx / n; if (free(p.x, p.y + dy / n)) p.y += dy / n; }
  }
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function los(a, b) { const d = dist(a, b), n = Math.ceil(d / .25); for (let i = 1; i < n; i++) { const t = i / n; if (wall(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) return false; } return true; }
  function field(tx, ty) { // расстояния от цели по клеткам
    const d = new Int16Array(W * H).fill(-1), q = [Math.floor(ty) * W + Math.floor(tx)]; d[q[0]] = 0;
    for (let h = 0; h < q.length; h++) { const c = q[h]; for (const k of [c - 1, c + 1, c - W, c + W]) if (k >= 0 && k < W * H && d[k] < 0 && !G[k / W | 0][k % W]) { d[k] = d[c] + 1; q.push(k); } }
    return d;
  }
  function step(p, tx, ty, v, dt) { // шаг бота к точке
    let gx = tx, gy = ty;
    const ci = Math.floor(p.x), cj = Math.floor(p.y);
    if (ci !== Math.floor(tx) || cj !== Math.floor(ty)) {
      const d = field(tx, ty), here = d[cj * W + ci]; let best = here < 0 ? 1e9 : here;
      for (const [i, j] of [[ci - 1, cj], [ci + 1, cj], [ci, cj - 1], [ci, cj + 1]]) { const k = d[j * W + i]; if (k >= 0 && k < best) { best = k; gx = i + .5; gy = j + .5; } }
      // не срезать углы: сначала выровняться по центру клетки
      if (gx !== tx && Math.abs(gx - ci - .5) > 0 && Math.abs(p.y - cj - .5) > .27) { gx = ci + .5; gy = cj + .5; }
      else if (gy !== ty && Math.abs(gy - cj - .5) > 0 && Math.abs(p.x - ci - .5) > .27) { gx = ci + .5; gy = cj + .5; }
    }
    const dx = gx - p.x, dy = gy - p.y, l = Math.hypot(dx, dy);
    if (l < .03) return false;
    const s = Math.min(l, v * dt); slide(p, dx / l * s, dy / l * s); p.yaw = Math.atan2(dx, dy); p.mv = v > 2.4 ? 2 : 1; return true;
  }

  const rnd = a => a[Math.floor(Math.random() * a.length)];
  function create(list) { // list: [{id, name, bot, monster}]
    const spots = SPOTS.slice().sort(() => Math.random() - .5);
    const surv = list.filter(p => !p.monster).length, need = surv >= 4 ? 4 : surv === 3 ? 3 : 2;
    const small = surv <= 2; // мало учеников: Завуч медленнее, учеников схватить труднее
    let k = 0;
    return {
      t: 0, need, small, head: small ? 30 : 15, slow: small ? .88 : 1, done: 0, open: false, over: '', ev: [], en: 0,
      fuses: spots.slice(0, need + 2).map(([x, y]) => ({ x: x + .5, y: y + .5, st: 0 })), // 0 лежит, 1 несут, 2 вставлен
      p: list.map(q => {
        const s = q.monster ? LAIR : [SPAWN[0] + (k % 3) * .7, SPAWN[1] + (k++ > 2 ? -.8 : 0)];
        return { id: q.id, name: q.name, bot: !!q.bot, mon: !!q.monster, x: s[0], y: s[1], yaw: Math.PI / 2, mv: 0, light: true,
          st: 'ok', hp: small ? 3 : 2, safe: 0, stun: 0, bleed: 0, rev: 0, carry: -1, hide: -1, tp: 0, acd: q.monster ? 8 : 0, scd: 10, dcd: 5, dash: 0, sense: 0, prog: 0, seen: {} };
      })
    };
  }
  const event = (S, e, id) => { S.ev.push([++S.en, e, id || '']); if (S.ev.length > 8) S.ev.shift(); };
  function dropFuse(S, p) { if (p.carry < 0) return; const f = S.fuses[p.carry]; f.st = 0; f.x = p.x; f.y = p.y; p.carry = -1; }
  function unhide(p) { if (p.hide < 0) return; const [x, y] = LOCKERS[p.hide]; p.x = x + .5; p.y = y + .5; p.hide = -1; p.tp++; }
  function down(S, v) {
    dropFuse(S, v); unhide(v); v.hp--; v.rev = 0;
    if (v.hp < 0) { v.st = 'dead'; event(S, 'dead', v.id); } else { v.st = 'down'; v.bleed = 60; v.self = S.small; event(S, 'down', v.id); }
  }
  const lockerAt = p => LOCKERS.findIndex(([x, y, dx, dy]) => Math.hypot(x + .5 + dx * .4 - p.x, y + .5 + dy * .4 - p.y) < .8);

  // что сделает кнопка действия у этого игрока
  function prompt(S, p) {
    if (p.mon) { const i = lockerAt(p); return i >= 0 ? { k: 'search', t: 'Обыскать шкафчик', i } : null; }
    if (p.st !== 'ok') return null;
    if (p.hide >= 0) return { k: 'out', t: 'Выйти из шкафчика' };
    const m = S.p.find(q => !q.mon && q.st === 'down' && dist(p, q) < 1);
    if (m) return { k: 'rev', t: 'Держать: поднять ' + m.name, m };
    if (p.carry >= 0 && Math.hypot(PANEL[0] - p.x, PANEL[1] - p.y) < 1.2) return { k: 'put', t: 'Держать: вставить предохранитель' };
    if (p.carry < 0) { const i = S.fuses.findIndex(f => !f.st && Math.hypot(f.x - p.x, f.y - p.y) < .9); if (i >= 0) return { k: 'take', t: 'Взять предохранитель', i }; }
    const i = lockerAt(p); if (i >= 0 && !S.p.some(q => q.hide === i)) return { k: 'hide', t: 'Спрятаться', i };
    return null;
  }
  // press — нажали, hold — держат
  function act(S, p, press, hold, dt) {
    const a = prompt(S, p);
    if (!a || !(press || hold)) { p.prog = 0; return; }
    if (a.k === 'rev') { if (hold) { a.m.rev += dt / 4; p.prog = a.m.rev; if (a.m.rev >= 1) { a.m.st = 'ok'; a.m.rev = 0; a.m.safe = 5; p.prog = 0; event(S, 'up', a.m.id); } } return; }
    if (a.k === 'put') { if (!hold) { p.prog = 0; return; } p.prog += dt / 3; if (p.prog >= 1) { p.prog = 0; S.fuses[p.carry].st = 2; p.carry = -1; S.done++; event(S, 'fuse', p.id); if (S.done >= S.need) { S.open = true; event(S, 'open'); } } return; }
    if (!press) return;
    if (a.k === 'take') { p.carry = a.i; S.fuses[a.i].st = 1; event(S, 'take', p.id); }
    else if (a.k === 'hide') { p.hide = a.i; const [x, y, dx, dy] = LOCKERS[a.i]; p.x = x + .5 + dx * .3; p.y = y + .5 + dy * .3; p.yaw = Math.atan2(-dx, -dy); p.tp++; event(S, 'locker', p.id); }
    else if (a.k === 'out') { unhide(p); event(S, 'locker', p.id); }
    else if (a.k === 'search' && p.acd <= 0) { p.acd = 2; event(S, 'locker', p.id); const v = S.p.find(q => q.hide === a.i); if (v) caught(S, p, v); }
  }
  function attack(S, m) {
    if (!m.mon || m.acd > 0 || m.stun > 0) return;
    m.acd = 2.6; event(S, 'swing', m.id);
    const v = S.p.filter(q => !q.mon && q.st === 'ok' && q.safe <= 0 && q.hide < 0 && dist(m, q) < 1.15 && los(m, q))
      .find(q => { const a = Math.atan2(q.x - m.x, q.y - m.y) - m.yaw; return Math.cos(a) > .35 || dist(m, q) < .6; });
    if (v) caught(S, m, v);
  }
  // после захвата Завуч замирает: у своих есть время убежать или помочь
  function caught(S, m, v) { m.stun = S.small ? 7 : 4; m.acd = m.stun + .5; m.dash = 0; down(S, v); }
  function sense(S, m) { if (!m.mon || m.scd > 0) return; m.scd = 20; m.sense = 3; event(S, 'sense', m.id); }
  function dash(S, m) { if (!m.mon || m.dcd > 0 || m.stun > 0) return; m.dcd = 10; m.dash = 1.3; event(S, 'dash', m.id); }

  function botSurvivor(S, p, m, dt, B) {
    p.mv = 0;
    if (p.st === 'dead' || p.st === 'out') return;
    if (p.st === 'down') { const h = S.p.find(q => !q.mon && q.st === 'ok'); if (h && dist(p, h) > 1) step(p, h.x, h.y, SPEED.crawl, dt); return; }
    const near = m && dist(p, m) < 6 && los(p, m);
    if (near) B.fear = 2.5;
    if (p.hide >= 0) { B.wait -= dt; if (B.wait <= 0 && (!m || dist(p, m) > 5)) act(S, p, true, false, dt); return; }
    if (B.fear > 0 && m) {
      B.fear -= dt;
      const i = lockerAt(p);
      if (i >= 0 && !los(p, m) && Math.random() < dt) { B.wait = 6; const a = prompt(S, p); if (a && a.k === 'hide') { act(S, p, true, false, dt); return; } }
      if (!B.run || B.rt <= 0 || Math.hypot(B.run[0] - p.x, B.run[1] - p.y) < .5) {
        const df = field(m.x, m.y), mf = field(p.x, p.y); let best = -1e9;
        for (const [x, y] of SPOTS) { const k = y * W + x, sc = df[k] - mf[k] * .6 + Math.random() * 3; if (sc > best) { best = sc; B.run = [x + .5, y + .5]; } }
        B.rt = 2;
      }
      B.rt -= dt; step(p, B.run[0], B.run[1], near ? SPEED.run * .93 : SPEED.walk, dt); return;
    }
    const hurt = S.p.find(q => !q.mon && q.st === 'down' && q.id !== p.id);
    if (hurt) { if (dist(p, hurt) < .9) act(S, p, false, true, dt); else step(p, hurt.x, hurt.y, SPEED.run * .9, dt); return; }
    let goal = null;
    if (S.open) goal = EXIT;
    else if (p.carry >= 0) goal = PANEL;
    else { const fs = S.fuses.filter(f => !f.st); if (fs.length) { const f = fs.reduce((a, b) => dist(p, a) < dist(p, b) ? a : b); goal = [f.x, f.y]; } else goal = PANEL; }
    const a = prompt(S, p);
    if (a && a.k === 'take') { B.look = (B.look || 0) + dt; if (B.look > 1.5) { act(S, p, true, false, dt); B.look = 0; } return; }
    if (a && a.k === 'put') { act(S, p, false, true, dt); return; }
    step(p, goal[0], goal[1], SPEED.walk * .85, dt);
  }
  function botMonster(S, m, dt, B) {
    m.mv = 0;
    if (m.stun > 0) return;
    const live = S.p.filter(q => !q.mon && q.st === 'ok');
    let prey = null;
    for (const q of live) { if (q.hide >= 0) continue; const range = q.mv === 2 ? 8 : q.light ? 6 : 3; if (dist(m, q) < range && los(m, q) && (!prey || dist(m, q) < dist(m, prey))) prey = q; }
    if (m.scd <= 0 && !prey && Math.random() < dt / 30) { sense(S, m); const t = live.filter(q => q.hide < 0); if (t.length) { const q = rnd(t); B.last = [q.x, q.y]; } }
    if (prey) { B.last = [prey.x, prey.y]; B.chase = prey.id; }
    if (prey) {
      if (dist(m, prey) < 1) { m.yaw = Math.atan2(prey.x - m.x, prey.y - m.y); attack(S, m); }
      if (dist(m, prey) > 3 && m.dcd <= 0 && Math.random() < dt / 3) dash(S, m);
      if (m.acd > 1.4) return;
      if (m.acd < 1.4) step(m, prey.x, prey.y, (m.dash > 0 ? SPEED.dash * .85 : SPEED.botMon) * S.slow, dt);
      return;
    }
    if (B.last) {
      if (Math.hypot(B.last[0] - m.x, B.last[1] - m.y) < .7) {
        const i = lockerAt(m); if (i >= 0 && Math.random() < .35) act(S, m, true, false, dt);
        B.last = null;
      } else if (!step(m, B.last[0], B.last[1], SPEED.botMon * S.slow, dt)) B.last = null;
      return;
    }
    const pts = S.fuses.filter(f => !f.st).map(f => [f.x, f.y]).concat([PANEL, [rnd(SPOTS)[0] + .5, rnd(SPOTS)[1] + .5], [16, 10.5]]);
    B.last = rnd(pts);
  }

  const bots = {};
  function tick(S, dt) {
    if (S.over) return;
    S.t += dt;
    const m = S.p.find(q => q.mon);
    for (const p of S.p) {
      if (p.mon) { p.acd = Math.max(0, p.acd - dt); p.scd = Math.max(0, p.scd - dt); p.dcd = Math.max(0, p.dcd - dt); p.dash = Math.max(0, p.dash - dt); p.sense = Math.max(0, p.sense - dt); p.stun = Math.max(0, p.stun - dt); }
      else p.safe = Math.max(0, p.safe - dt);
      if (p.bot && p.st !== 'out') { const B = bots[p.id] || (bots[p.id] = {}); if (p.mon) { if (S.t > S.head) botMonster(S, p, dt, B); } else botSurvivor(S, p, m, dt, B); }
      if (p.mon) continue;
      if (p.st === 'down') { if (!S.p.some(q => !q.mon && q.st === 'ok' && q.prog > 0 && dist(p, q) < 1)) { p.bleed -= dt; p.rev = Math.max(0, p.rev - dt / 4); } if (p.self) { p.rev += dt / 8; if (p.rev >= 1) { p.st = 'ok'; p.rev = 0; p.safe = 6; event(S, 'up', p.id); } }
        if (p.st === 'down' && p.bleed <= 0) { p.st = 'dead'; event(S, 'dead', p.id); } }
      if (p.st === 'ok' && S.open && p.x < 1.9 && p.y > 9.8 && p.y < 12.2) { p.st = 'out'; dropFuse(S, p); event(S, 'escape', p.id); }
    }
    const s = S.p.filter(q => !q.mon), out = s.filter(q => q.st === 'out').length;
    // все на ногах ушли или упали — партия окончена (упавших поднять некому)
    if (!s.some(q => q.st === 'ok' || (q.st === 'down' && q.self)) || S.t > LIMIT) S.over = out * 2 >= s.length ? 'surv' : 'mon';
    if (S.over) event(S, 'over');
  }

  const Sim = { W, H, CELL, G, ROOMS, DOORS, LOCKERS, SPOTS, PANEL, EXIT, SPAWN, LAIR, SPEED, LIMIT, solid, free, slide, los, dist, field, create, tick, act, prompt, attack, sense, dash, resetBots: () => { for (const k in bots) delete bots[k]; } };
  if (typeof module !== 'undefined') module.exports = Sim; else root.Sim = Sim;
})(this);
