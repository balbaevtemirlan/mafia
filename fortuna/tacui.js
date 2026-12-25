// Тактическая доска: стиль, настройки, роли и живой вид расстановки
(function (root) {
  const T = Tactics, E = Engine, { esc, POS, face } = UI; let c = null, tab = 'fast', ball = true, sel = -1, kick = null, last = '', mv = [], mvT = 0;
  const TABS = [['fast', 'Главное'], ['ball', 'С мячом'], ['def', 'Без мяча'], ['roles', 'Игроки']], SETS = { fast: ['mood', 'tempo', 'line', 'press'], ball: ['pass', 'width', 'side', 'cross', 'shots', 'win'], def: ['dwidth', 'tackle', 'lose'] }, HEAT = ['#5aa9ff', '#23e5d0', '#2de08a', '#ffcf3f', '#ff6a3c'], ORD = { side: [0, 2, 3, 1] };
  // ctx: {xi, formation, plan, kit, foe: {plan, name}, live, energy, change(plan), formations(name)}
  // стандарты: что за удар, какой навык решает
  const KICK = { pen: ['Пенальти', p => Math.round(p.pen * .75 + p.com * .25), 'Кто бьёт пенальти?'], fk: ['Штрафные', p => p.fka, 'Кто бьёт опасные штрафные?'], cor: ['Угловые', p => p.cro, 'Кто подаёт угловые?'] };
  const men = k => slots().map(([ro], i) => [c.xi[i], ro]).filter(([p, ro]) => p && ro !== 'GK').sort((a, b) => KICK[k][1](b[0]) - KICK[k][1](a[0])), named = k => { const id = c.plan.sp && c.plan.sp[k]; return id ? men(k).find(([p]) => p.id === id) : null; };
  function kicks() { return `<div class="grp">Кто исполняет</div><div class="kks">${Object.entries(KICK).map(([k, [n, s]]) => { const q = named(k), p = (q || men(k)[0] || [])[0]; return `<button data-kick="${k}"><small>${n}</small><b>${p ? esc(p.short) : ''}</b><span>${q ? 'назначил ты' : 'выбрал помощник'}</span><em>${p ? s(p) : ''}</em></button>`; }).join('')}</div>`; }
  function kickers() { const [n, s, q] = KICK[kick], l = men(kick), cur = named(kick); return `<div class="top"><b class="who1">${q}</b><button data-kx>Назад</button></div><div class="rl kk"><button data-kp="0" aria-pressed="${!cur}"><b>Решит помощник</b><span>${l[0] ? `Сейчас это ${esc(l[0][0].short)}` : ''}</span></button>${l.map(([p, ro]) => `<button data-kp="${p.id}" aria-pressed="${!!cur && cur[0] === p}"><b>${esc(p.short)}</b><span>${POS[ro]}</span><em>${s(p)}</em></button>`).join('')}</div>`; }
  const slots = () => E.FORMATIONS[c.formation], team = () => slots().map(([role], i) => ({ p: c.xi[i], role }));
  const roleOf = i => { const ro = slots()[i][0], q = c.plan.roles[i], s = T.rolesFor(ro); return s[q] ? q : c.xi[i] ? T.bestRole(c.xi[i], ro) : Object.keys(s)[0]; };
  function spots() {
    const P = T.compile(c.plan); return slots().map(([ro, dp, wd], i) => { const R = T.rolesFor(ro)[roleOf(i)]; if (ro === 'GK') return [ball ? 8 + R.ox * .6 : 4 + R.dx * .6, 34]; const out = wd < .45 ? -1 : wd > .55 ? 1 : 0;
      return ball ? [Math.max(12, 33 + P.line + dp * (43 + P.len) + R.ox * .9), 34 + (wd - .5) * 68 * P.wid + out * R.oy] : [Math.max(8, 27 + P.line * .9 + dp * (30 + P.len * .5) + R.dx), 34 + (wd - .5) * 68 * P.dwid]; });
  }
  const at = (q, r) => Math.round(q.ovr * E.fit(q, r)), free = i => i > 0 && c.xi[i], hot = i => mv.includes(i) && performance.now() - mvT < 800 ? 'mvd' : '';
  function board() { const s = spots(), P = T.compile(c.plan), ln = ball ? 33 + P.line : 27 + P.line * .9; return `${UI.FULL}<div class="dl" style="top:${100 - ln / 105 * 100 + 4}%"></div>${s.map(([x, y], i) => { const p = c.xi[i]; return `<button class="pl ${p && p.gold ? 'ballon' : p && p.legend ? 'legend' : ''} ${hot(i)}" data-i="${i}" aria-pressed="${sel === i}" style="left:${Math.min(91, Math.max(9, y / 68 * 100))}%;top:${Math.min(95, Math.max(6, 100 - x / 105 * 100))}%">${p ? face(p, c.kit, 110) : ''}${free(sel) && i !== sel && free(i) ? `<i>${at(c.xi[sel], slots()[i][0])}</i>` : ''}<b>${p ? esc(p.short) : POS[slots()[i][0]]}</b></button>`; }).join('')}`; }
  // советы помощника
  function tips() {
    const o = c.plan.o, a = team().filter(q => q.p), out = []; if (a.length < 11) return ''; const av = (g, k) => { const l = a.filter(q => g.includes(q.role)); return l.length ? Math.round(l.reduce((s, q) => s + q.p[k], 0) / l.length) : 0; }, ALL = ['CB', 'LB', 'RB', 'CDM', 'CM', 'CAM', 'LM', 'RM', 'LW', 'RW', 'ST'], sta = av(ALL, 'sta'), cbp = av(['CB'], 'pac'), hea = av(a.some(q => q.role === 'ST') ? ['ST'] : ['CAM'], 'hea'), pas = av(ALL, 'pas');
    if (c.coach && !Coaches.on(c.plan, c.coach, T)) out.push([1, c.plan.style === c.coach.style ? `Настройки слишком далеко ушли от стиля «${T.STYLES[c.coach.style].n}», усиление тренера не работает.` : `${c.coach.short} усиливает стиль «${T.STYLES[c.coach.style].n}», сейчас усиление не работает.`]);
    const best = Object.keys(T.STYLES).map(k => [T.suit(a, k), k]).sort((x, y) => y[0] - x[0])[0]; if (T.suit(a, c.plan.style) < best[0] - 12) out.push([0, `Твоему составу больше подходит «${T.STYLES[best[1]].n}», ${best[0]}%.`]);
    if (o.press > 2 && sta < 77) out.push([1, `Прессинг тяжёлый, а выносливость в среднем ${sta}. К 70-й минуте понадобятся замены.`]); if (o.line > 2 && cbp < 74) out.push([1, `Линия высокая, а скорость центральных защитников ${cbp}. Забросы за спину будут опасны.`]);
    if (o.cross === 2 && hea < 74) out.push([1, `Навесы часто, но форвард играет головой на ${hea}.`]); if (o.pass === 0 && pas < 75) out.push([1, `Для короткого паса средний пас ${pas} маловат, будут потери.`]); if (o.tackle === 2) out.push([1, 'Жёсткий отбор: жди карточек и пенальти.']);
    if (c.foe) { const f = c.foe.plan.o; if (f.line > 2) out.push([0, `«${c.foe.name}» держит высокую линию: быстрые выпады за спину зайдут.`]); else if (f.line < 2) out.push([0, `«${c.foe.name}» садится низко: поможет ширина и удары издали.`]); if (f.press > 2) out.push([0, `«${c.foe.name}» сильно прессингует: короткий пас техничными или длинный мимо прессинга.`]); if (f.dwidth === 0) out.push([0, `«${c.foe.name}» закрывает центр: иди флангами.`]); }
    return out.slice(0, c.live ? 2 : 4).map(([w, t]) => `<p class="${w ? 'w' : ''}">${esc(t)}</p>`).join('');
  }
  const styleTiles = (xi, cur) => Object.entries(T.STYLES).map(([k, s]) => { const f = xi ? T.suit(xi, k) : 0; const co = c && c.coach && c.coach.style === k; return `<button data-style="${k}" class="${co ? 'cot' : ''} ${xi && f < 55 ? 'low' : ''}" aria-pressed="${k === cur}">${co ? `<img src="${CoachUI.url(c.coach, 60)}" alt="стиль тренера">` : ''}${s.n}${xi ? `<small aria-label="подходит на ${f}%">${f}%</small>` : ''}</button>`; }).join('');
  // пять ступеней — шкала с цветом, три-четыре варианта — кнопки
  function opt(k) {
    const q = T.OPTS[k], v = c.plan.o[k], btn = (i, x) => `<button data-o="${k}" data-v="${i}" aria-pressed="${v === i}" ${x}`;
    return q.v.length === 5 ? `<div class="lv" style="--c:${HEAT[v]}"><div class="lt"><b>${q.n}</b><strong>${q.v[v]}</strong></div><div class="bars" role="group" aria-label="${q.n}">${q.v.map((t, i) => btn(i, `class="${i <= v ? 'on' : ''}" aria-label="${t}" title="${t}"></button>`)).join('')}</div><div class="le"><span>${q.v[0]}</span><span>${q.v[4]}</span></div></div>`
      : `<div class="lv"><div class="lt"><b>${q.n}</b></div><div class="seg" role="group" aria-label="${q.n}">${(ORD[k] || q.v.map((_, i) => i)).map(i => btn(i, `>${q.v[i]}</button>`)).join('')}</div></div>`;
  }
  function hint() { const q = T.OPTS[last], y = T.STYLES[c.plan.style]; return q ? `<b>${q.n}: ${q.v[c.plan.o[last]].toLowerCase()}.</b> ${q.h}` : last === 'style' ? `<b>${y.n}.</b> ${y.d}` : 'Нажми на настройку, и тут будет, что она меняет.'; }
  function pane() {
    if (tab === 'fast') return `<div class="lvs">${SETS.fast.map(opt).join('')}</div><div class="grp">Готовый стиль<small>${changed() ? 'ты его подправил' : 'и на сколько он подходит составу'}</small></div><div class="tiles">${styleTiles(team(), c.plan.style)}</div>${c.formations ? `<div class="grp">Схема</div>${UI.forms(c.formation, 'form')}` : ''}${c.live ? `<div class="tips">${tips()}</div>` : ''}`;
    if (SETS[tab]) return `<div class="lvs">${SETS[tab].map(opt).join('')}</div>`;
    if (kick) return kickers();
    // весь состав одним списком: нажал на одного, нажал на другого, и они поменялись. У выбранного тут же его роли
    const p = free(sel) && c.xi[sel], r1 = sel >= 0 ? slots()[sel][0] : '';
    return kicks() + `<div class="grp">Игроки<small>${p ? `с кем поменять: ${esc(p.short)}?` : 'нажми на двоих, и они поменяются'}</small></div><div class="rl all">` + slots().map(([ro], i) => {
      const q = c.xi[i], R = T.rolesFor(ro)[roleOf(i)], me = i === sel, sw = p && q && !me && i > 0;
      return `<button data-i="${i}" aria-pressed="${me}" class="${hot(i)}"><small>${POS[ro]}</small><b>${q ? esc(q.short) : ''}</b><span>${sw ? `${esc(p.short)} тут ${at(p, ro)}, а он в ${POS[r1]} ${at(q, r1)}` : R.n}</span></button>${me ? `<div class="rls" role="group" aria-label="Роль">${Object.entries(T.rolesFor(ro)).map(([k, Q]) => { const f = q ? Math.round((T.roleFit(q, ro, k) - 1) * 100) : 0; return `<button data-role="${k}" aria-pressed="${k === roleOf(i)}">${Q.n}<em>${f > 0 ? '+' : ''}${f}%</em></button>`; }).join('')}</div>` : ''}`; }).join('') + '</div>';
  }
  const changed = () => { const b = T.make(c.plan.style).o; return Object.keys(b).some(k => b[k] !== c.plan.o[k]); };
  const tabs = () => TABS.map(([k, n]) => `<button data-tab="${k}" aria-pressed="${tab === k}">${n}</button>`).join(''), scr = () => document.querySelector(c.live ? '#tacp .body' : '#veil .box');
  function html(fresh) {
    const bx = scr(), y = !fresh && bx ? bx.scrollTop : 0, a = document.activeElement, d = a && a.closest('#tacp,#veil') ? { ...a.dataset } : null, x = '<button class="x" data-tclose aria-label="Закрыть тактику">×</button>', h = `<div class="hintb ${tab === 'roles' ? 'on' : ''}" aria-live="polite">${tab === 'roles' ? (kick ? 'Цифра показывает, насколько хорошо он это делает. Уйдёт с поля, и решит помощник.' : sel < 0 ? 'Нажми на двух игроков, и они поменяются местами. Замена не тратится.' : (R => `<b>${R.n}.</b> ${R.d}`)(T.rolesFor(slots()[sel][0])[roleOf(sel)])) : hint()}</div>`;
    c.show(c.live ? `<div class="tp"><div class="tabs t4">${tabs()}${x}</div><div class="body">${pane()}</div>${h}</div>`
      : `<div class="top"><h2>Тактика</h2>${x}</div><div class="tac"><div class="pane"><div class="turf" id="tboard">${board()}</div><p class="cap">${free(sel) ? `Теперь нажми, с кем поменять: ${esc(c.xi[sel].short)}. Цифра показывает, какой он на том месте.` : tab === 'roles' && !kick ? 'Нажми на двух игроков, и они поменяются местами.' : `Так команда стоит ${ball ? 'с мячом' : 'без мяча'}`}</p><div class="tips">${tips()}</div></div><div class="pane"><div class="tabs">${tabs()}</div>${h}${pane()}</div></div>`);
    const b2 = scr(); if (b2) b2.scrollTop = y; if (d) { const k = Object.entries(d), z = k.length && document.querySelector((c.live ? '#tacp ' : '#veil ') + k.map(([n, v]) => `[data-${n}="${CSS.escape(v)}"]`).join('')); if (z) z.focus({ preventScroll: true }); }
  }
  function open(ctx) { c = ctx; sel = -1; kick = null; last = ''; ball = tab !== 'def'; html(true); }
  function click(b) {
    const d = b.dataset; if (!c) return false; let fresh = false; if ('tclose' in d) { const k = c; c = null; k.close(); return true; }
    const go = i => { const a = sel, x = c.xi.slice(); [x[a], x[i]] = [x[i], x[a]]; c.xi = x; mv = [a, i]; mvT = performance.now(); sel = -1; c.swap(a, i); Sound.whoosh(); };
    if (d.kick) { kick = d.kick; fresh = true; } else if ('kx' in d) { kick = null; fresh = true; } else if (d.kp != null) { const sp = { ...(c.plan.sp || {}) }; if (+d.kp) sp[kick] = +d.kp; else delete sp[kick]; c.plan = { ...c.plan, sp }; c.change(c.plan); kick = null; fresh = true; }
    else if (d.tab) { tab = d.tab; kick = null; sel = -1; last = ''; ball = tab !== 'def'; fresh = true; } else if (d.i) { const i = +d.i; if (tab !== 'roles' || kick) { tab = 'roles'; kick = null; ball = true; sel = -1; } if (sel === i) sel = -1; else if (free(sel) && free(i)) go(i); else sel = i; } else if (d.form) { c.formations(d.form); sel = -1; } else if (d.style) { c.plan = T.make(d.style, null, c.plan.roles, c.plan.sp); last = 'style'; c.change(c.plan); } else if (d.o) { c.plan = { ...c.plan, o: { ...c.plan.o, [d.o]: +d.v } }; last = d.o; c.change(c.plan); ball = !['line', 'press', 'dwidth', 'lose', 'tackle'].includes(d.o); } else if (d.role) { c.plan = { ...c.plan, roles: { ...c.plan.roles, [sel]: d.role } }; c.change(c.plan); } else return false;
    Sound.blip(520, .07, .05); html(fresh); return true;
  }
  root.TacUI = { redraw: () => c && html(), open, click, styleTiles, get on() { return !!c; }, drop() { c = null; }, sync(f) { if (c) Object.assign(c, f); } };
})(window);
