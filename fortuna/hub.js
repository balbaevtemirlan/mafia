// Между матчами: соперник и состав, итоги круга с жизнями и монетами, рынок (market.js), финал
(function (root) {
  const E = Engine, X = Tactics, { TIME, COINS } = WorldCore, $ = i => document.getElementById(i), { esc, POS, face, card, pitch, hearts } = UI;
  let seen = '', a = -1, sig = '', shownFoe = '';
  const w = () => App.w, me = () => App.me, K = i => App.kit(i), nm = i => App.nm(i);
  function reset() { Awards.reset(); seen = sig = shownFoe = ''; a = -1; }
  const xiOf = s => E.FORMATIONS[s.formation].map(([role], i) => ({ p: s.xi[i], role }));

  function draw(dt) {
    const W = w(), s = W.seats[me()], key = W.phase + W.round; if (key !== seen) { seen = key; a = -1; sig = ''; skeleton(); scrollTo(0, 0); }
    const v = String(Math.max(0, Math.ceil(W.left))), T = $('hbTime'), tm = W.phase === 'prep' || W.phase === 'table' || W.phase === 'market' && W.mk.st === 'bid'; T.style.visibility = tm ? '' : 'hidden'; if (T.textContent !== v) { T.textContent = v; T.classList.toggle('hot', +v <= 8); if (tm && +v <= 4 && +v > 0) Sound.tick(); }
    if (W.phase === 'market') return Market.draw(dt); if (W.phase === 'over') return Awards.draw(dt); const g = W.rev + '|' + a; if (g !== sig && !UI.down) { sig = g; lives(); if (W.phase === 'prep') prep(); else if (W.phase === 'table') table(); } if (W.phase === 'prep') foe();
  }
  function lives() { const W = w(); $('lives').innerHTML = W.seats.map(s => `<button data-seat="${s.i}" class="${s.alive ? '' : 'dead'} ${s.ready ? 'ok' : ''}"><i class="ks">${Kits.svg(K(s.i))}</i><b>${esc(nm(s.i))}</b>${s.alive ? `<span class="lc">${hearts(s.hp, W.cfg.hp)}${Market.coin(s.coins)}</span>` : `<span class="pl0">${s.place} место</span>`}<em>${W.avg(s) || '–'}</em></button>`).join(''); }
  function skeleton() {
    const W = w(), s = W.seats[me()]; FX.back = true; Tune.mode(W.phase === 'market' ? 'pick' : 'menu'); $('lives').hidden = W.phase === 'market'; $('hub').classList.toggle('mkon', W.phase === 'market');
    $('hbTitle').textContent = W.phase === 'prep' ? `Матч ${W.round}` : W.phase === 'table' ? `Итоги матча ${W.round}` : W.phase === 'market' ? 'Трансферный рынок' : 'Финал';
    if (W.phase === 'prep') { FX.tint('#2f6bff'); $('hb').innerHTML = s.alive ? `<div class="prep"><section id="pfoe" class="pan"></section><section><div class="turf"><div id="pturf"></div></div><p id="phint"></p></section><section class="pan"><div id="pco"></div><h3>Скамейка</h3><div id="pben"></div></section></div><div class="foot" id="pfoot"></div>` : `<div class="pan ctr"><h2>Ты выбыл, теперь ты зритель</h2><div id="pairs"></div><button data-ff ${App.S.online ? 'hidden' : ''}>Досчитать партию до конца</button></div>`; }
    if (W.phase === 'table') { FX.tint('#ff7a2f'); table(true); }
    if (W.phase === 'market') Market.open();
    if (W.phase === 'over') Awards.open(over);
  }

  // ---------- Перед матчем ----------
  function foe() {
    const W = w(), f = W.foe(me()), el = $('pfoe'); if (!el || !f) return; const roll = W.left > (W.round === 1 ? TIME.first : TIME.prep) - 2.8, o = W.seats[f.i];
    if (roll) { const l = W.seats.filter(s => s.i !== me() && s.alive); el.innerHTML = `<h3>Соперник</h3><div class="reel2">${esc(l[Math.floor(performance.now() / 90) % l.length].name)}</div>`; shownFoe = ''; return; }
    const key = f.i + '|' + o.formation + o.plan.style + W.round; if (shownFoe === key) return; const first = !shownFoe; shownFoe = key;
    const met = W.history.flat().filter(r => !r.ghost && (r.a === me() && r.b === f.i || r.b === me() && r.a === f.i)).map(r => r.a === me() ? r.score.join(':') : [r.score[1], r.score[0]].join(':'));
    el.innerHTML = `<h3>${f.ghost ? 'Без пары: играешь с призраком' : 'Соперник'}</h3><div class="foe ${first ? 'hit' : ''}"><i class="ks">${Kits.svg(K(f.i))}</i><div><b>${esc(o.name)}</b><span>${UI.fname(o.formation)}, ${X.STYLES[o.plan.style].n.toLowerCase()}</span>${f.ghost ? '' : hearts(o.hp, W.cfg.hp)}</div><em>${W.avg(o)}</em></div><p>${f.ghost ? 'Это копия его команды под управлением бота. Жизнь можно потерять, как обычно.' : met.length ? 'Вы уже играли: ' + met.join(', ') : 'Раньше не встречались.'}</p>${CoachUI.strip(o.coach, Coaches.on(o.plan, o.coach, X))}<button data-seat="${f.i}">Посмотреть состав</button>`;
    if (first) { Sound.kick(.5); Sound.ooh(); const [x, y] = FX.at(el); FX.ring(x, y, K(f.i).a, 360); FX.burst(x, y, K(f.i).a, 60, 520); }
  }
  function prep() {
    const W = w(), s = W.seats[me()]; if (!s.alive) { $('pairs').innerHTML = W.next.map(g => `<p class="res"><b>${esc(nm(g.a))}</b><em>–</em><b>${esc(g.ghost ? 'призрак ' + nm(g.b) : nm(g.b))}</b></p>`).join(''); return; }
    const F = E.FORMATIONS[s.formation], val = (p, i) => { const f = E.fit(p, F[i][0]); return { v: Math.round(W.ovr(s, p) * f), c: f >= .94 ? 'g' : f >= .85 ? 'y' : 'r' }; }, sb = a >= 100 ? s.bench[a - 100] : null; if (a >= 100 && !sb) a = -1;
    const can = sb ? i => (i === 0) === (sb.pos === 'GK') ? val(sb, i) : null : a >= 0 ? i => i !== a && a && i ? val(s.xi[a], i) : null : null;
    $('pturf').innerHTML = pitch(s.formation, s.xi, K(me()), { sel: a < 100 ? a : -1, can, up: p => s.boost[p.id] || 0, e: p => W.cond(s, p.id) });
    $('pben').innerHTML = s.bench.map((p, j) => [a >= 0 && a < 100 ? (a === 0) === (p.pos === 'GK') ? val(p, a).v : 0 : W.ovr(s, p), p, j]).sort((x, y) => y[0] - x[0]).map(([v, p, j]) => { const c = W.cond(s, p.id); return `<button class="li ${c.out ? 'bad' : ''}" data-b="${j}" aria-pressed="${a === 100 + j}" ${a >= 0 && a < 100 && !v ? 'disabled' : ''}><small>${POS[p.pos]}</small>${face(p, K(me()), 80)}<span>${esc(p.short)}<u style="--e:${c.e}%;--c:${UI.ecol(c.e)}"></u></span><em>${v || W.ovr(s, p)}${c.out ? '<br><small>пропустит</small>' : ''}</em></button>`; }).join('');
    const bad = s.xi.filter(p => W.cond(s, p.id).out); $('phint').innerHTML = sb ? `<b>${esc(sb.short)}</b>: нажми, кого заменить` : a >= 0 ? `<b>${esc(s.xi[a].short)}</b>: нажми на замену или на место <button data-info="${s.xi[a].id}">Карточка</button>` : bad.length ? `<span class="wr">Не может играть: ${bad.map(p => esc(p.short)).join(', ')}. Замени, иначе заменит помощник</span>` : 'Полоска под игроком показывает силы. Нажми на игрока, чтобы заменить или переставить';
    $('pco').innerHTML = CoachUI.strip(s.coach, Coaches.on(s.plan, s.coach, X)); $('pfoot').innerHTML = `<button data-tac>Тактика: ${X.STYLES[s.plan.style].n}, ${X.suit(xiOf(s), s.plan.style)}%</button><button data-forms>Схема: ${UI.fname(s.formation)}</button><button data-best>Лучший состав</button><button class="go" data-ready ${s.ready ? 'disabled' : ''}>${s.ready ? 'Ждём остальных' : 'К матчу'}</button>`;
  }

  // ---------- Итоги круга ----------
  function table(first) {
    const W = w(), s = W.seats[me()]; const mine = W.res.find(r => r.a === me() || r.b === me() && !r.ghost), won = mine && (mine.a === me() ? mine.w === 0 : mine.w === 1);
    $('hb').innerHTML = `<div class="pan ctr">${mine ? `<h2 class="${first ? 'hit' : ''}">${won ? 'Победа!' : s.alive ? 'Минус жизнь' : 'Жизни кончились. Ты выбыл'}</h2>${s.alive || won ? `<div class="bigh ${won ? '' : 'lost'}">${hearts(s.hp, W.cfg.hp)}</div>${s.alive ? `<p class="cn">Премия ${Market.coin('+' + (won ? COINS.win : COINS.lose))} и теперь у тебя ${Market.coin(s.coins)}</p>` : ''}` : `<p>Твоё место: ${s.place}. Можно досмотреть, как играют остальные.</p>`}` : '<h2>Результаты</h2>'}<div>${W.res.map(r => `<p class="res"><b class="${r.w ? '' : 'w'}">${esc(nm(r.a))}</b><em>${r.score.join(':')}${r.pens ? `<small>пен. ${r.pens.join(':')}</small>` : ''}</em><b class="${r.w ? 'w' : ''}">${esc(r.ghost ? 'призрак ' + nm(r.b) : nm(r.b))}</b></p>`).join('')}</div>${s.alive ? `<button class="go" data-ready ${s.ready ? 'disabled' : ''}>${s.ready ? 'Ждём остальных' : 'На трансферный рынок'}</button>` : `<button data-ff ${App.S.online ? 'hidden' : ''}>Досчитать партию до конца</button>`}</div>`;
    if (first && mine) { if (won) { Sound.goal(true); FX.rain([K(me()).a, '#ffcf3f', '#ffffff'], 120); } else Sound.heart(); }
  }

  // ---------- Финал ----------
  function over() {
    $('lives').hidden = false; $('hbTitle').textContent = 'Финал'; const W = w(), c = W.seats[W.champ], me1 = W.champ === me(), l = W.seats.slice().sort((x, y) => (x.place || 99) - (y.place || 99) || y.won - x.won); FX.tint('#ffcf3f'); const best = c.xi.filter(Boolean).slice().sort((x, y) => W.ovr(c, y) - W.ovr(c, x)).slice(0, 3);
    $('hb').innerHTML = `<div class="pan ctr"><h2 class="hit">${me1 ? 'Ты чемпион!' : `Чемпион: ${esc(c.name)}`}</h2><div class="cards sm">${best.map((p, i) => card(p, K(c.i), { i, up: c.boost[p.id] || 0 })).join('')}</div>${CoachUI.strip(c.coach)}<div class="fin">${l.map(s => `<div class="${s.i === me() ? 'me' : ''}"><em>${s.place}</em><i class="ks">${Kits.svg(K(s.i))}</i><b>${esc(nm(s.i))}</b><span>побед ${s.won}, поражений ${s.lost}, мячи ${s.gf}:${s.ga}</span></div>`).join('')}</div>${Awards.recap()}<button class="go" data-home>На главную</button></div>`;
    Sound.goal(me1); Tune.drop(true); FX.rain([K(c.i).a, K(c.i).b, '#ffcf3f', '#ffffff'], 260); FX.rays(innerWidth / 2, innerHeight * .35, '#ffcf3f', 6);
  }

  $('hub').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !App.S) return; const d = b.dataset, W = w(), s = W.seats[me()]; Sound.start();
    if (d.who) return CoachUI.info(+d.who); if (d.seat) return App.showSeat(+d.seat); if (d.info) return App.info(+d.info, s.boost); if (Awards.click(d)) return; if ('home' in d) return App.exit(true); if (W.phase === 'market' && Market.click(b, d)) return; if ('ff' in d) { b.disabled = true; b.textContent = 'Считаю матчи'; App.S.ff = true; return; }
    if ('ready' in d) { App.send('ready'); a = -1; Sound.blip(520, .15, .08); } else if ('tac' in d) App.tactics(); else if ('forms' in d) App.forms(); else if ('best' in d) { a = -1; App.send('auto'); Sound.blip(520, .1, .06); }
    else if (d.slot != null || d.b != null) { const i = d.b != null ? 100 + +d.b : +d.slot; Sound.blip(600, .07, .05); if (a < 0) a = i; else if (a === i) a = -1; else if (a >= 100 && i >= 100) a = i; else if (a >= 100 || i >= 100) { const x = Math.min(a, i), y = Math.max(a, i) - 100; if ((x === 0) === (s.bench[y].pos === 'GK')) App.send('line', x, y); a = -1; } else { if (a && i) App.send('move', a, i); a = -1; } }
  });
  root.Hub = { draw, reset };
})(window);
