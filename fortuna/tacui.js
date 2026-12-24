// Тактическая доска: стиль, настройки, роли и живой вид расстановки
(function (root) {
  const T = Tactics, E = Engine, { esc, POS, face } = UI; let c = null, tab = 'style', ball = true, sel = -1;
  // ctx: {xi, formation, plan, kit, foe: {plan, name}, live, energy, change(plan), formations(name)}
  const slots = () => E.FORMATIONS[c.formation], team = () => slots().map(([role], i) => ({ p: c.xi[i], role }));
  const roleOf = i => { const ro = slots()[i][0], q = c.plan.roles[i], s = T.rolesFor(ro); return s[q] ? q : c.xi[i] ? T.bestRole(c.xi[i], ro) : Object.keys(s)[0]; };
  function spots() {
    const P = T.compile(c.plan); return slots().map(([ro, dp, wd], i) => { const R = T.rolesFor(ro)[roleOf(i)]; if (ro === 'GK') return [ball ? 8 + R.ox * .6 : 4 + R.dx * .6, 34]; const out = wd < .45 ? -1 : wd > .55 ? 1 : 0;
      return ball ? [Math.max(12, 33 + P.line + dp * (43 + P.len) + R.ox * .9), 34 + (wd - .5) * 68 * P.wid + out * R.oy] : [Math.max(8, 27 + P.line * .9 + dp * (30 + P.len * .5) + R.dx), 34 + (wd - .5) * 68 * P.dwid]; });
  }
  function board() { const s = spots(), P = T.compile(c.plan), ln = ball ? 33 + P.line : 27 + P.line * .9; return `${UI.FULL}<div class="dl" style="top:${100 - ln / 105 * 100 + 4}%"></div>${s.map(([x, y], i) => { const p = c.xi[i]; return `<button class="pl ${p && p.gold ? 'ballon' : p && p.legend ? 'legend' : ''}" data-i="${i}" aria-pressed="${sel === i}" style="left:${Math.min(91, Math.max(9, y / 68 * 100))}%;top:${Math.min(95, Math.max(6, 100 - x / 105 * 100))}%">${p ? face(p, c.kit, 110) : ''}<b>${p ? esc(p.short) : POS[slots()[i][0]]}</b></button>`; }).join('')}`; }
  // советы помощника
  function tips() {
    const o = c.plan.o, a = team().filter(q => q.p), out = []; if (a.length < 11) return ''; const av = (g, k) => { const l = a.filter(q => g.includes(q.role)); return l.length ? Math.round(l.reduce((s, q) => s + q.p[k], 0) / l.length) : 0; }, ALL = ['CB', 'LB', 'RB', 'CDM', 'CM', 'CAM', 'LM', 'RM', 'LW', 'RW', 'ST'], sta = av(ALL, 'sta'), cbp = av(['CB'], 'pac'), hea = av(['ST'], 'hea'), pas = av(ALL, 'pas');
    const best = Object.keys(T.STYLES).map(k => [T.suit(a, k), k]).sort((x, y) => y[0] - x[0])[0]; if (T.suit(a, c.plan.style) < best[0] - 12) out.push([0, `Твоему составу больше подходит «${T.STYLES[best[1]].n}», ${best[0]}%.`]);
    if (o.press > 2 && sta < 77) out.push([1, `Прессинг тяжёлый, а выносливость в среднем ${sta}. К 70-й минуте понадобятся замены.`]); if (o.line > 2 && cbp < 74) out.push([1, `Линия высокая, а скорость центральных защитников ${cbp}. Забросы за спину будут опасны.`]);
    if (o.cross === 2 && hea < 74) out.push([1, `Навесы часто, но форвард играет головой на ${hea}.`]); if (o.pass === 0 && pas < 75) out.push([1, `Для короткого паса средний пас ${pas} маловат, будут потери.`]); if (o.tackle === 2) out.push([1, 'Жёсткий отбор: жди карточек и пенальти.']);
    if (c.foe) { const f = c.foe.plan.o; if (f.line > 2) out.push([0, `«${c.foe.name}» держит высокую линию: быстрые выпады за спину зайдут.`]); else if (f.line < 2) out.push([0, `«${c.foe.name}» садится низко: поможет ширина и удары издали.`]); if (f.press > 2) out.push([0, `«${c.foe.name}» сильно прессингует: короткий пас техничными или длинный мимо прессинга.`]); if (f.dwidth === 0) out.push([0, `«${c.foe.name}» закрывает центр: иди флангами.`]); }
    return out.slice(0, 4).map(([w, t]) => `<p class="${w ? 'w' : ''}">${esc(t)}</p>`).join('');
  }
  const styleTiles = (xi, cur) => Object.entries(T.STYLES).map(([k, s]) => { const f = xi ? T.suit(xi, k) : 0; return `<button data-style="${k}" class="${xi && f < 55 ? 'low' : ''}" aria-pressed="${k === cur}">${s.n}${xi ? `<small>подходит на ${f}%</small>` : ''}</button>`; }).join('');
  function pane() {
    if (tab === 'style') return `<div class="tiles">${styleTiles(team(), c.plan.style)}</div><p>${T.STYLES[c.plan.style].d}${changed() ? ' Настройки изменены тобой.' : ''}</p>${c.formations ? `<div class="grp">Схема</div><div class="row" id="forms">${Object.keys(E.FORMATIONS).map(f => `<button data-form="${f}" aria-pressed="${f === c.formation}">${f}</button>`).join('')}</div>` : ''}<div class="tips">${tips()}</div>`;
    if (tab === 'opts') { let g = ''; return Object.entries(T.OPTS).map(([k, q]) => `${q.g !== g ? `<div class="grp">${g = q.g}</div>` : ''}<div class="opt"><div>${q.n}</div><div class="seg" role="group" aria-label="${q.n}">${q.v.map((v, i) => `<button data-o="${k}" data-v="${i}" aria-pressed="${c.plan.o[k] === i}">${v}</button>`).join('')}</div><span>${q.h}</span></div>`).join(''); }
    if (sel < 0) return '<p>Нажми на игрока на поле и выбери ему роль. Процент показывает, как роль меняет его игру.</p><div class="rl">' + slots().map(([ro], i) => { const R = T.rolesFor(ro)[roleOf(i)]; return `<button data-i="${i}"><b>${POS[ro]} ${c.xi[i] ? esc(c.xi[i].short) : ''}</b><span>${R.n}</span></button>`; }).join('') + '</div>';
    const ro = slots()[sel][0], p = c.xi[sel], cur = roleOf(sel); return `<div class="top"><b>${p ? esc(p.name) : ''}, ${POS[ro]}</b><button data-i="-1">Все игроки</button></div><div class="rl">${Object.entries(T.rolesFor(ro)).map(([k, R]) => { const f = p ? Math.round((T.roleFit(p, ro, k) - 1) * 100) : 0; return `<button data-role="${k}" aria-pressed="${k === cur}"><b>${R.n}</b><span>${R.d}</span><em>${f > 0 ? '+' : ''}${f}%</em></button>`; }).join('')}</div>`;
  }
  const changed = () => { const b = T.make(c.plan.style).o; return Object.keys(b).some(k => b[k] !== c.plan.o[k]); };
  function html(fresh) {
    const bx = document.querySelector('#veil .box'), y = !fresh && bx ? bx.scrollTop : 0;
    c.show(`<div class="top"><h2>Тактика</h2><button class="x" data-tclose aria-label="Закрыть">×</button></div>${c.live ? '<p>Матч идёт, изменения работают сразу.</p>' : ''}<div class="tac"><div class="pane"><div class="tabs"><button data-ball="1" aria-pressed="${ball}">С мячом</button><button data-ball="0" aria-pressed="${!ball}">Без мяча</button></div><div class="turf" id="tboard">${board()}</div></div><div class="pane"><div class="tabs"><button data-tab="style" aria-pressed="${tab === 'style'}">Стиль</button><button data-tab="opts" aria-pressed="${tab === 'opts'}">Настройки</button><button data-tab="roles" aria-pressed="${tab === 'roles'}">Роли</button></div>${pane()}</div></div>`); document.querySelector('#veil .box').scrollTop = y;
  }
  function open(ctx) { c = ctx; sel = -1; html(true); }
  function click(b) {
    const d = b.dataset; if (!c) return false; if ('tclose' in d) { const k = c; c = null; k.close(); return true; }
    if (d.ball) ball = d.ball === '1'; else if (d.tab) { tab = d.tab; sel = -1; } else if (d.i) { sel = +d.i; tab = 'roles'; } else if (d.form) { c.formations(d.form); sel = -1; } else if (d.style) { c.plan = T.make(d.style, null, c.plan.roles); c.change(c.plan); } else if (d.o) { c.plan = { ...c.plan, o: { ...c.plan.o, [d.o]: +d.v } }; c.change(c.plan); if (['line', 'press', 'dwidth', 'lose', 'tackle'].includes(d.o)) ball = false; else ball = true; } else if (d.role) { c.plan = { ...c.plan, roles: { ...c.plan.roles, [sel]: d.role } }; c.change(c.plan); } else return false;
    Sound.blip(520, .07, .05); html(); return true;
  }
  root.TacUI = { redraw: () => c && html(), open, click, styleTiles, get on() { return !!c; }, drop() { c = null; }, sync(f) { if (c) Object.assign(c, f); } };
})(window);
