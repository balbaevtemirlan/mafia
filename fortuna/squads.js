// Загрузка базы и быстрый набор составов
(function (root) {
  const E = typeof module !== 'undefined' && module.exports ? require('./engine.js') : root.Engine;
  const G = typeof module !== 'undefined' && module.exports ? require('./golden.js') : root.Golden;
  const KEYS = ['pac', 'pas', 'dri', 'def', 'phy', 'lpa', 'fin', 'lng', 'cro', 'hea', 'sta', 'agg', 'com', 'pen', 'fka', 'gk'];
  // строка players.json: id, имя, фамилия, рейтинг, позиция, доп. позиции, дата рождения, клуб, лига, страна, 6 статов карточки, 16 навыков
  const one = r => { const p = { id: r[0], name: r[1], short: r[2], ovr: r[3], pos: r[4], alt: r[5], born: r[6], club: r[7], league: r[8], nation: r[9], face: r[10], legend: r[8] === 'Легенды' }; KEYS.forEach((k, i) => p[k] = r[11][i]); return p; };
  // золотые карточки идут следом; kin связывает их с другими версиями того же человека
  const parse = (rows, o) => { o = o || {}; const l = rows.map(one); for (const g of G.rows) { if (o.gold && +g.gold.y > o.gold) continue; const p = one(g.row), b = l.find(q => q.name === p.name); p.gold = g.gold; if (b) { p.kin = [b.id]; b.kin = [p.id]; } l.push(p); } if (o.era) for (const p of l) p.era = o.era; return l; };
  // состав: 11 под схему в коридоре рейтинга и 7 запасных послабее
  function quick(pool, formation, o) {
    const r = o.r, used = o.used || new Set(), f = E.FORMATIONS[formation], take = (fn) => { const c = pool.filter(p => !p.gold && !used.has(p.id) && fn(p)); const p = c[Math.floor(r() * c.length)]; if (p) used.add(p.id); return p; };
    const xi = f.map(([role]) => take(p => !p.legend && p.ovr >= o.lo && p.ovr <= o.hi && p.pos === role) || take(p => !p.legend && p.ovr >= o.lo - 3 && p.ovr <= o.hi && E.fit(p, role) >= .94) || take(p => p.pos === role));
    if (o.legend) { const i = 1 + Math.floor(r() * 10), l = take(p => p.legend && p.pos === f[i][0]); if (l) { used.delete(xi[i].id); xi[i] = l; } }
    const bench = [['GK'], ['CB'], ['LB', 'RB'], ['CDM', 'CM'], ['CM', 'CAM'], ['LM', 'RM', 'LW', 'RW'], ['ST']].map(rs => take(p => p.ovr >= 70 && p.ovr <= 75 && rs.includes(p.pos)));
    return { xi, bench };
  }
  const api = { parse, quick, KEYS }; if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Squads = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
