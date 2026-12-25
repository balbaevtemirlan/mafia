// «Посмотреть игроков»: все карточки игры — пять частей, легенды и «Золотой мяч»
(function (root) {
  const $ = i => document.getElementById(i), { esc, POS, card, find, natn } = UI, STEP = 24;
  const F0 = { set: 'all', pos: '', league: '', nation: '', sort: 'top', q: '' }, SORT = { top: 'Сначала сильные', low: 'Сначала слабые', young: 'Сначала молодые', old: 'Сначала возрастные', name: 'По имени' };
  let F = { ...F0 }, on = false, D = null, wait = null, list = [], n = 0, scroll = 0, tm = 0, kit = null;
  const SETS = [['all', 'Все'], ['gold', 'Золотой мяч'], ['legend', 'Легенды'], ['coach', 'Тренеры'], ...Eras.PARTS.map(e => [e, Eras.LIST[e].n])];
  const inSet = p => F.set === 'all' || F.set !== 'coach' && (F.set === 'gold' ? !!p.gold : F.set === 'legend' ? p.legend : p.tag === Eras.LIST[F.set].n);
  // внешность считаем так же, как в партии по этой части: иначе портрет в каталоге и в игре разный
  function prime() { Looks.fresh(); Avatar.forget(); for (const g of D.parts) { Looks.learn(g.pool); for (const p of g.pool) Looks.look(p); } }
  function load() { return wait = wait || Eras.every().then(d => { D = d; D.by = new Map(d.all.map(p => [p.id, p])); D.who = new Map(); for (const p of d.all) { const k = p.name, l = D.who.get(k); l ? l.push(p) : D.who.set(k, [p]); } }).catch(e => { wait = null; throw e; }); }
  // та же фамилия и имя у разных людей бывает, поэтому обычных игроков сверяем ещё и по номеру
  const kin = p => { const l = D.who.get(p.name) || [], top = l.filter(q => q.pid).sort((a, b) => b.ovr - a.ovr)[0], id = p.pid || top && top.pid; return D.all.filter(q => q.pid ? q.pid === id : q.name === p.name && (!p.pid || top && top.pid === p.pid)); };
  const opts = (a, cur) => a.map(([v, t]) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(t)}</option>`).join('');
  function bar() {
    $('alSet').innerHTML = SETS.map(([v, t]) => `<button data-v="${v}" aria-pressed="${F.set === v}">${t}</button>`).join('');
    $('alPos').innerHTML = [['', 'Все'], ...Object.entries(POS)].map(([v, t]) => `<button data-v="${v}" aria-pressed="${F.pos === v}">${t}</button>`).join('');
    const some = D ? D.all.filter(inSet) : [], uniq = f => [...new Set(some.map(f))], star = F.set === 'gold' || F.set === 'coach' || F.set === 'legend', Lg = [...DraftCore.LEAGUES, 'МЛС', 'Саудовская лига', 'Другая лига'], na = uniq(p => p.nation).map(v => [v, natn(v)]).sort((a, b) => a[1].localeCompare(b[1], 'ru')), lg = uniq(p => p.league).filter(l => Lg.includes(l)).sort((a, b) => Lg.indexOf(a) - Lg.indexOf(b)).map(v => [v, v]);
    if (star || D && !lg.some(l => l[0] === F.league)) F.league = ''; if (D && !na.some(l => l[0] === F.nation)) F.nation = '';
    $('alLg').innerHTML = opts([['', 'Все лиги'], ...lg], F.league); $('alLg').hidden = star; $('alNa').innerHTML = opts([['', 'Все страны'], ...na], F.nation); $('alSort').innerHTML = opts(Object.entries(SORT), F.sort);
  }
  function show() {
    if (!on || !D) return; const co = F.set === 'coach'; $('album').classList.toggle('coaches', co); if (co) { const q = F.q.trim(), l = q ? find(Coaches.LIST.map(c => ({ ...c, club: c.name, ovr: 0 })), q, '').map(c => Coaches.BY.get(c.id)) : Coaches.LIST; list = []; n = 0; $('alN').textContent = l.length; $('alList').innerHTML = l.map(c => CoachUI.card(c, { tag: 'div' })).join('') || '<p>Никого не нашлось.</p>'; return; } const y = p => { const a = UI.age(p); return a === '' ? null : a; }, k = F.sort;
    list = find(D.all.filter(p => inSet(p) && (!F.league || p.league === F.league) && (!F.nation || p.nation === F.nation)), F.q, F.pos);
    if (k === 'low') list.sort((a, b) => a.ovr - b.ovr); else if (k === 'name') list.sort((a, b) => a.short.localeCompare(b.short)); else if (k !== 'top') { list = list.filter(p => !p.gold && !p.legend && y(p) != null); list.sort((a, b) => k === 'young' ? y(a) - y(b) : y(b) - y(a)); }
    $('alN').textContent = list.length.toLocaleString('ru'); n = 0; $('alList').innerHTML = list.length ? '' : '<p>Никого не нашлось. Поменяй фильтры или поиск.</p>'; more();
  }
  function more() { if (!on || n >= list.length) return; const h = list.slice(n, n + STEP).map(p => card(p, kit, { tag: 'button', attrs: `data-id="${p.id}"`, stats: 1 })).join(''); n += STEP; $('alList').insertAdjacentHTML('beforeend', h); requestAnimationFrame(near); }
  const near = () => { if (on && n < list.length && $('alEnd').getBoundingClientRect().top < innerHeight + 700) more(); };
  function start() { $('alList').innerHTML = '<p>Загружаю карточки</p>'; $('alN').textContent = ''; load().then(() => { if (!on) return; prime(); App.know(D.all); bar(); show(); }, () => { if (on) $('alList').innerHTML = '<p>Карточки не загрузились. Проверь интернет.</p><button data-again>Попробовать ещё раз</button>'; }); }
  function open(k) { if (on) return; on = true; kit = k; scroll = scrollY; $('home').hidden = true; $('album').hidden = false; scrollTo(0, 0); history.pushState({ album: 1 }, ''); bar(); start(); }
  function close(home) { if (!on) return; on = false; $('album').hidden = true; $('alList').innerHTML = ''; Looks.fresh(); Avatar.forget(); App.veil(''); if (home) { $('home').hidden = false; scrollTo(0, scroll); } }
  // остальные версии того же футболиста: показываем под карточкой
  function versions(p) { if (!on || !D) return ''; const l = kin(p); return l.length < 2 ? '' : `<div class="vers"><b>Все версии</b><div>${l.map(q => `<button data-ver="${q.id}" aria-pressed="${q === p}"><em>${q.ovr}</em>${q.gold ? 'Золотой мяч' : q.legend ? 'Легенда' : q.tag}</button>`).join('')}</div></div>`; }
  function edited(id) { if (!on) return; prime(); for (const q of kin(D.by.get(id))) { const i = $('alList').querySelector(`[data-id="${q.id}"] img`); if (i) i.src = Avatar.url(q, kit, 280); } }
  $('alSet').onclick = $('alPos').onclick = e => { const b = e.target.closest('button'); if (!b) return; const box = b.parentNode, x = box.scrollLeft; F[box.id === 'alSet' ? 'set' : 'pos'] = b.dataset.v; bar(); box.scrollLeft = x; show(); };
  $('alLg').onchange = e => { F.league = e.target.value; show(); }; $('alNa').onchange = e => { F.nation = e.target.value; show(); }; $('alSort').onchange = e => { F.sort = e.target.value; show(); };
  $('alQ').oninput = e => { F.q = e.target.value; clearTimeout(tm); tm = setTimeout(show, 220); };
  $('alList').onclick = e => { const b = e.target.closest('button'); if (!b || !b.dataset.id && !('again' in b.dataset)) return; if ('again' in b.dataset) return start(); App.info(+b.dataset.id); };
  $('alBack').onclick = () => { if (history.state && history.state.album) history.back(); else close(true); };
  addEventListener('popstate', () => close(true)); addEventListener('scroll', near, { passive: true }); addEventListener('resize', near);
  root.Album = { open, close, versions, edited, get on() { return on; } };
})(window);
