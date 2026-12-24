// Из какой части FIFA берём игроков. Создатель комнаты выбирает, у остальных нужная база грузится сама.
(function (root) {
  const V = 6; // поднять вместе с ?v= в index.html, если изменились базы
  // day — «сегодня» той части: от него считается возраст; gold — последний год «Золотого мяча», который тогда уже вручили
  const LIST = {
    27: { n: 'FC 27', s: '2026/27', d: 'Мбаппе 91, Холанд 91, Ямаль 90', f: 'players.json' },
    15: { n: 'FIFA 15', s: '2014/15', d: 'Месси 93, Роналду 92, Робен 90', f: 'players15.json', day: '2014-10-01', gold: 2014 },
  };
  const id = e => LIST[e] ? String(e) : '27', done = {}, wait = {};
  function load(e) { e = id(e); const q = LIST[e]; return wait[e] = wait[e] || fetch(q.f + '?v=' + V).then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => done[e] = Squads.parse(j, { era: e, gold: q.gold })).catch(x => { delete wait[e]; throw x; }); }
  root.Eras = { LIST, ORDER: ['27', '15'], id, get: e => LIST[id(e)], load, ready: e => done[id(e)] || null };
})(window);
