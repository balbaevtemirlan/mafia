// Из какой части FIFA берём игроков. Создатель комнаты выбирает, у остальных нужная база грузится сама.
(function (root) {
  const V = 7; // поднять вместе с ?v= в index.html, если изменились базы
  // day — «сегодня» той части: от него считается возраст; gold — последний год «Золотого мяча», который тогда уже вручили
  const LIST = {
    27: { n: 'FC 27', s: 'Сезон 2026/27', d: 'Мбаппе 91, Холанд 91, Ямаль 90', f: 'players.json' },
    24: { n: 'FC 24', s: 'Сезон 2023/24', d: 'Де Брюйне 91, Мбаппе 91, Месси 90', f: 'players24.json', day: '2023-10-01', gold: 2022 },
    21: { n: 'FIFA 21', s: 'Сезон 2020/21', d: 'Месси 93, Роналду 92, Левандовски 91', f: 'players21.json', day: '2020-10-10', gold: 2019 },
    18: { n: 'FIFA 18', s: 'Сезон 2017/18', d: 'Роналду 94, Месси 93, Неймар 92', f: 'players18.json', day: '2017-10-01', gold: 2016 },
    15: { n: 'FIFA 15', s: 'Сезон 2014/15', d: 'Месси 93, Роналду 92, Робен 90', f: 'players15.json', day: '2014-10-01', gold: 2014 },
    mix: { n: 'Микс эпох', s: 'Пять частей сразу', d: 'Робен-2014 против Ямаля-2026', day: '2026-12-25' },
  };
  const PARTS = ['27', '24', '21', '18', '15'], id = e => LIST[e] ? String(e) : '27', raw = {}, done = {}, wait = {};
  const file = e => raw[e] = raw[e] || fetch(LIST[e].f + '?v=' + V).then(r => { if (!r.ok) throw 0; return r.json(); }).catch(x => { delete raw[e]; throw x; });
  // все части в одной базе: у каждого человека несколько версий, но в партии бывает только одна
  function blend(rows) {
    const out = [], who = new Map(), add = p => { const k = who.get(p.pid); k ? k.push(p) : who.set(p.pid, [p]); out.push(p); };
    PARTS.forEach((e, i) => {
      const day = LIST[e].day || LIST.mix.day, Y = +day.slice(0, 4), md = day.slice(4);
      for (const p of Squads.parse(rows[i], { era: e, gold: e === '27' ? 0 : 1 })) {
        p.kin = null; if (p.legend || p.gold) { if (e === '27' || e === '15' && p.id > 900100) out.push(p); continue; } if (e !== '27' && p.ovr < 75) continue;
        p.pid = p.id; p.id += i * 1000000; p.tag = LIST[e].n; p.yo = Y - p.born.slice(0, 4) - (p.born.slice(4) > md ? 1 : 0); add(p);
      }
    });
    // легенда и золотая карточка — это тоже версии того же человека
    const best = new Map(), leg = new Map(); for (const p of out) if (p.pid) { const b = best.get(p.name); if (!b || b.ovr < p.ovr) best.set(p.name, p); }
    for (const p of out) if (!p.pid) { const b = best.get(p.name); if (b) who.get(b.pid).push(p); else { const l = leg.get(p.name); l ? l.push(p) : leg.set(p.name, [p]); } }
    for (const g of [...who.values(), ...leg.values()]) if (g.length > 1) for (const p of g) p.kin = g.filter(q => q !== p).map(q => q.id); return out;
  }
  // каталог: вообще все карточки, легенды и «Золотой мяч» по одному разу; parts нужны для внешности
  function every() {
    return Promise.all(PARTS.map(file)).then(rows => { const all = [], seen = new Set(), parts = PARTS.map((e, i) => {
      const day = LIST[e].day || LIST.mix.day, Y = +day.slice(0, 4), md = day.slice(4), pool = Squads.parse(rows[i], { era: e, gold: LIST[e].gold });
      for (const p of pool) { p.kin = null; if (p.legend || p.gold) { if (seen.has(p.id)) continue; seen.add(p.id); } else { p.pid = p.id; p.id += i * 1000000; p.tag = LIST[e].n; p.yo = Y - p.born.slice(0, 4) - (p.born.slice(4) > md ? 1 : 0); } all.push(p); } return { e, pool }; }); return { all, parts }; });
  }
  function load(e) { e = id(e); const q = LIST[e]; return wait[e] = wait[e] || (e === 'mix' ? Promise.all(PARTS.map(file)).then(blend) : file(e).then(j => Squads.parse(j, { era: e, gold: q.gold }))).then(l => done[e] = l).catch(x => { delete wait[e]; throw x; }); }
  root.Eras = { LIST, PARTS, ORDER: [...PARTS, 'mix'], id, blend, every, get: e => LIST[id(e)], load, ready: e => done[id(e)] || null };
})(typeof window !== 'undefined' ? window : globalThis);
