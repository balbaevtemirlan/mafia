// Экран драфта: общее колесо, выбор, своя расстановка, схема, пак замен. Все действия идут через App.send
(function (root) {
  const { NATION, LEAGUES, SPIN } = DraftCore, E = Engine, $ = i => document.getElementById(i), { esc, POS, face, natn, card, pitch } = UI;
  let d, seen = '', cur = null, flt = '', q = '', shown = [], cv, opened, sel = -1, tab = 'xi', board = '', pend = 0, rip = 0;
  const me = () => App.me, S = () => d.seats[App.me], K = i => App.kit(i), nm = i => App.nm(i);
  function reset() { ch = ''; cc = null; d = null; seen = ''; cur = null; opened = false; sel = -1; tab = 'xi'; board = ''; pend = 0; }

  function draw(dt) {
    const w = App.w; if (d !== w.draft) { reset(); d = w.draft; } const s = S(), key = d.phase + d.round + (d.sec ? d.sec.id : '') + d.turnOf + (d.phase === 'pick' ? s.done : '') + opened + (d.phase === 'pack' ? w.seats[me()].ready : '');
    if (d.phase[0] === 'c') return hire(dt); if (key !== seen) { const wasPick = seen.startsWith('pick') && d.phase === 'pick' && d.turnOf < 0; seen = key; pend = 0; if (!wasPick || s.done) { cur = null; stage(); if (d.phase !== 'spin' && innerWidth < 860) scrollTo(0, 0); } }
    if ((draw.rev !== d.rev || draw.d !== d) && !UI.down) { draw.rev = d.rev; draw.d = d; table(); if (d.phase === 'pick' && d.canPick(me())) lists(); } mine();
    if (cv && cv.isConnected) Wheel.draw(cv, d, dt); const T = $('drTime'), pk = d.phase === 'pick' || d.phase === 'pack' && w.packed, n = Math.max(0, Math.ceil(d.phase === 'pack' ? w.left : d.left)); T.style.visibility = pk ? '' : 'hidden'; if (pk && T.textContent !== String(n)) { T.textContent = n; T.classList.toggle('hot', n <= 10); if (n <= 5 && d.canPick(me())) Sound.tick(); }
    const rl = $('reel'); if (rl && par()) { if (d.left > 1.6) { const L = d.sec.id === 'league' ? LEAGUES : d.sec.id === 'club' ? d.clubs : Object.values(NATION); rl.textContent = L[Math.floor(performance.now() / 70) % L.length]; } else if (rl.dataset.f !== '1') { rl.dataset.f = '1'; rl.textContent = parName(); rl.classList.add('hit'); Sound.kick(.4); Sound.ooh(); const [x, y] = FX.at(rl); FX.burst(x, y, Wheel.COL[d.sec.id], 70, 520); FX.ring(x, y, Wheel.COL[d.sec.id], 300); } }
    if (pend && performance.now() - pend > 6000) { pend = 0; go(); }
  }
  // ---------- Тренер: три барабана, потом выбор ----------
  let ch = '', cc = null, land = 0;
  function hire() {
    const s = S(), el = $('stage'), k = d.phase + (s.coach ? s.coach.id : '') + (cc || ''), L = Coaches.LIST; if (draw.rev !== d.rev || draw.d !== d) { draw.rev = d.rev; draw.d = d; table(); } mine();
    const T = $('drTime'), pk = d.phase === 'coach', n = Math.max(0, Math.ceil(d.left)); T.style.visibility = pk ? '' : 'hidden'; if (pk && T.textContent !== String(n)) { T.textContent = n; T.classList.toggle('hot', n <= 10); if (n <= 5 && !s.coach) Sound.tick(); }
    if (d.phase === 'cspin') {
      if (ch !== k) { ch = k; cc = null; land = 0; cv = null; seen = 'c'; FX.tint('#ffcf3f'); Tune.mode('spin'); Tune.riser(DraftCore.REEL - .3); el.innerHTML = `<div class="ptop"><h2>Сначала тренер</h2><p>Трое готовы возглавить твою команду</p></div><div class="reels">${s.hire.map((c, i) => `<div class="reel3" id="cr${i}"><img alt=""><b></b></div>`).join('')}</div>`; }
      const t = DraftCore.REEL - d.left; s.hire.forEach((c, i) => { const b = $('cr' + i), stop = t > 1.5 + i * .95, x = stop ? c : L[Math.floor(performance.now() / 75 + i * 17) % L.length]; if (!b || b.dataset.k === String(x.id) + stop) return; b.dataset.k = String(x.id) + stop; b.firstChild.src = CoachUI.url(x, 200); b.lastChild.textContent = x.short; if (stop && !b.classList.contains('on')) { b.classList.add('on', 'hit'); b.style.setProperty('--c', Coaches.STYLE[c.style].c); const [px, py] = FX.at(b); FX.ring(px, py, Coaches.STYLE[c.style].c, 220); FX.burst(px, py, Coaches.STYLE[c.style].c, 50, 420); Sound.kick(.5); if (++land === 3) Sound.ooh(); } }); return;
    }
    if (ch === k) return; const nw = !ch.startsWith(d.phase); ch = k;
    if (d.phase === 'coach') {
      Tune.mode('pick'); if (s.coach) { el.innerHTML = `<div class="ptop"><h2>Твой тренер</h2></div><div class="ccs one">${CoachUI.card(s.coach, { tag: 'div', cls: 'mine1' })}</div><p>Ждём остальных</p>`; return; }
      el.innerHTML = `<div class="ptop"><h2>Кого берёшь?</h2><p>Тренер усиливает свой стиль на все матчи партии</p></div><div class="ccs ${nw ? 'deal' : ''}">${s.hire.map((c, i) => CoachUI.card(c, { attrs: `data-coach="${c.id}" aria-pressed="${cc === c.id}"`, i })).join('')}</div><div class="take"><button class="go" id="hireb" ${cc ? '' : 'disabled'}>${cc ? `Нанять: ${esc(Coaches.BY.get(cc).short)}` : 'Выбери тренера'}</button></div>`; return;
    }
    el.innerHTML = `<div class="ptop"><h2>Тренеры на местах</h2><p>Теперь собираем составы</p></div><div class="ccm">${d.seats.map((t, i) => `<div class="${t.i === me() ? 'me' : ''}" style="--i:${i};--c:${Coaches.STYLE[t.coach.style].c}"><img src="${CoachUI.url(t.coach, 160)}" alt=""><span><small>${esc(nm(t.i))}</small><b>${esc(t.coach.short)}</b><u>${Tactics.STYLES[t.coach.style].n}</u></span></div>`).join('')}</div>`; Sound.whoosh();
  }
  const par = () => d.sec && (d.sec.id === 'club' ? S().par : d.par), parName = () => { const p = par(); return p ? (d.sec.id === 'nation' ? natn(p) : p) : ''; };
  function table() { $('seats').innerHTML = d.seats.map(s => { const hr = d.phase[0] === 'c', n = s.slots.filter(Boolean).length, pk = d.phase === 'pick', w = hr ? (s.coach ? s.coach.short : 'ищет тренера') : pk ? (s.done ? 'готово' : d.turnOf >= 0 ? (d.turnOf === s.i ? 'думает' : 'ждёт') : 'думает') : d.phase === 'ready' && d.spinner === s.i ? 'крутит' : d.phase === 'pack' && App.w.seats[s.i].ready ? 'готово' : `${n} из 11`; return `<button data-seat="${s.i}" class="${s.done || d.phase === 'pack' && App.w.seats[s.i].ready ? 'ok' : ''} ${pk && !s.done && (d.turnOf < 0 || d.turnOf === s.i) || d.phase === 'ready' && d.spinner === s.i ? 'act' : ''}"><i style="background:${K(s.i).a}"></i><b>${esc(nm(s.i))}</b><span>${w}</span><em>${d.avg(s) || '–'}</em></button>`; }).join(''); $('drRound').textContent = d.phase[0] === 'c' ? 'Выбор тренера' : d.phase === 'pack' ? 'Состав собран' : `Круг ${Math.min(11, d.round)} из 11`; }

  // ---------- Моя расстановка: ставим, двигаем, меняем схему ----------
  const placing = () => cur != null && d.phase === 'pick' && d.canPick(me()) && d.sec.id !== 'steal' && d.sec.id !== 'foe' ? d.by.get(cur) : null;
  function mine() {
    const s = S(), key = [d.rev, cur, sel, tab, pend ? 1 : 0].join(); if (key === board || UI.down) return; board = key; if (sel >= 0 && !s.slots[sel]) sel = -1; const p = placing(), av = d.avg(s); $('drAvg').innerHTML = av ? `рейтинг <em>${av}</em>` : '';
    for (const b of $('mtabs').children) b.setAttribute('aria-pressed', b.dataset.mt === tab); $('mineX').hidden = tab !== 'xi'; $('mineF').hidden = tab !== 'form';
    if (tab === 'form') { const pl = s.slots.filter(Boolean); $('mineF').innerHTML = UI.forms(s.formation, 'form', { big: 1, sub: f => { const a = f === s.formation ? s.slots : DraftCore.arrange(f, s.slots), ok = a.filter((x, i) => x && E.fit(x, E.FORMATIONS[f][i][0]) >= .94).length; return pl.length ? `на месте ${ok} из ${pl.length}` : 'поле пустое'; } }); return; }
    const can = p ? i => !s.slots[i] && d.can(s, p, i) ? tip(p, d.role(s, i)) : null : sel >= 0 ? i => { const x = s.slots[sel], y = s.slots[i]; return i !== sel && d.can(s, x, i) && (!y || d.can(s, y, sel)) ? tip(x, d.role(s, i)) : null; } : null;
    $('drTurf').innerHTML = pitch(s.formation, s.slots, K(me()), { fresh: s.got && d.phase !== 'ready' ? s.got.slot : -1, can, sel }); $('mineX').classList.toggle('placing', !!p); $('drCoach').innerHTML = s.coach ? CoachUI.strip(s.coach) : '';
    $('mhint').innerHTML = p ? `Куда поставить: <b>${d.sec.id === 'bag' ? 'кот в мешке' : esc(p.short)}</b>? Нажми на позицию` : sel >= 0 ? `<b>${esc(s.slots[sel].short)}</b>: нажми, куда переставить <button data-info="${s.slots[sel].id}">Карточка</button>` : s.slots.some(Boolean) ? 'Нажми на игрока, чтобы переставить' : 'Выбранного игрока ставишь сам';
  }
  const tip = (p, ro) => { const f = E.fit(p, ro); return { v: Math.round(p.ovr * f), c: f >= .94 ? 'g' : f >= .85 ? 'y' : 'r' }; };

  function stage() {
    const s = S(), el = $('stage'), sec = d.sec;
    if (d.phase === 'ready' || d.phase === 'spin') {
      if (!$('whl') || !cv || !cv.isConnected) { el.innerHTML = '<div id="whl"><canvas></canvas></div><div id="under"></div>'; cv = el.querySelector('canvas'); FX.tint('#ff2e5f'); }
      if (d.phase === 'spin') { Tune.mode('spin'); Tune.riser(Math.max(.3, d.left - .1)); Sound.whoosh(); } else Tune.mode('menu');
      $('under').innerHTML = d.phase === 'spin' ? '<p>Колесо одно на всех. Что выпадет?</p>' : d.spinner === me() ? '<button class="go" data-spin>Крутить!</button>' : `<p>Крутит ${esc(nm(d.spinner))}</p>`; return;
    }
    if (d.phase === 'param') { if (!$('under')) { el.innerHTML = '<div id="whl"><canvas></canvas></div><div id="under"></div>'; cv = el.querySelector('canvas'); } $('under').innerHTML = `<h2 class="hit">${sec.n}</h2>${par() ? '<div id="reel"></div>' : ''}<p>${sec.t}</p>`; $('under').style.setProperty('--sc', Wheel.COL[sec.id]); $('under').style.setProperty('--st', Wheel.text(sec.id)); if (cv && cv.width > 300) Wheel.land(cv, d); if (sec.id === 'gold') Sound.fanfare(); else if (sec.id === 'legend') Sound.goal(true); else Sound.ooh(); return; }
    if (d.phase === 'pick') {
      Tune.mode('pick'); tab = 'xi'; sel = -1;
      const my = d.canPick(me()), ttl = `<div class="ptop"><h2>${sec.n}${par() ? ': ' + esc(parName()) : ''}</h2><p>${sec.id === 'foe' ? `Ты выбираешь игрока для «${esc(d.seats[s.forSeat].name)}»` : sec.t}</p></div>`;
      if (sec.id === 'turn') { el.innerHTML = ttl + `<p class="line">${d.order.map(i => `<span class="${i === d.turnOf ? 'now' : d.seats[i].done ? 'was' : ''}">${esc(nm(i))}</span>`).join('')}</p><div class="cards deal" id="opts"></div>${bar(my)}`; lists(); return; }
      if (!my) { el.innerHTML = ttl + `<div class="waitbox">${s.got ? card(s.got.p, K(me()), { stats: 1, pos: d.role(s, s.got.slot) }) + '<h2>Теперь твой</h2>' : ''}<p>${d.turnOf >= 0 ? 'Сейчас решает ' + esc(nm(d.turnOf)) : 'Ждём остальных'}</p></div>`; return; }
      flt = ''; q = ''; const wide = !s.opts && sec.id !== 'steal';
      el.innerHTML = ttl + (wide ? `<div class="find"><input id="drFind" placeholder="Найти игрока" aria-label="Найти игрока" autocomplete="off"><div id="drPos" class="posr"></div></div>` : '') + `<div class="${wide || sec.id === 'steal' ? 'rows' : 'cards deal'}" id="opts"></div>` + bar(true); lists(); return;
    }
    if (d.phase === 'reveal') { el.innerHTML = `<div class="ptop"><h2>Кто кого забрал</h2></div><div class="cards deal sm">${d.seats.map(t => t.got ? card(t.got.p, K(t.i), { i: t.i, who: nm(t.i), pos: d.role(t, t.got.slot), cls: t.i === me() ? 'me' : '', foot: t.got.give ? `<small>вместо ${esc(t.got.give.short)}</small>` : '' }) : `<div class="fc" style="--i:${t.i}"><small class="who">${esc(nm(t.i))}</small><small>Без обмена</small></div>`).join('')}</div>`; Sound.whoosh(); if (s.got) { const g = UI.GLOW[UI.tier(s.got.p)], o = s.got.p.ovr, lg = s.got.p.legend || s.got.p.gold; FX.tint(g === '#ff9fe0' ? '#ff5dd0' : g); setTimeout(() => { const q = $('stage').querySelector('.me'); if (q) { const [x, y] = FX.at(q); FX.ring(x, y, g, 260); FX.burst(x, y, g, o >= 86 ? 120 : 40, 560); if (o >= 88 || lg) FX.rays(x, y, g, 2); } }, 720 + s.i * 130); } return; }
    if (d.phase === 'pack') {
      if (!opened) { Tune.mode('spin'); FX.tint('#ff7a2f'); el.innerHTML = `<div class="ptop"><h2>Вот вам пак. Откройте его</h2><p>Внутри 12 запасных: середнячки и слабачки.</p></div><button id="pack" aria-label="Открыть пак"><svg viewBox="0 0 220 300" aria-hidden="true"><path d="M8 26 21 12 34 26 47 12 60 26 73 12 86 26 99 12 112 26 125 12 138 26 151 12 164 26 177 12 190 26 203 12 212 24V276L203 288 190 274 177 288 164 274 151 288 138 274 125 288 112 274 99 288 86 274 73 288 60 274 47 288 34 274 21 288 8 276Z" fill="#ff2e5f" stroke="#0b0918" stroke-width="6" stroke-linejoin="round"/><path d="M11 200 209 90V170L11 280Z" fill="#ffd23c"/><path d="M150 30h40v240h-40z" fill="#fff" opacity=".16"/><circle cx="110" cy="138" r="52" fill="#fff" stroke="#1c1433" stroke-width="6"/><path d="m110 116 21 15-8 25H97l-8-25z" fill="#1c1433"/><path d="M110 116V88M131 131l27-9M123 156l16 22M97 156l-16 22M89 131l-27-9" stroke="#1c1433" stroke-width="6"/><text x="110" y="236" text-anchor="middle" font-family="Tektur,sans-serif" font-weight="700" font-size="25" fill="#1c1433">СКАМЕЙКА</text></svg></button>`; return; }
      Tune.mode('menu'); const rd = App.w.seats[me()].ready; el.innerHTML = `<div class="ptop"><h2>Твоя скамейка</h2></div><div class="cards ${rd ? '' : 'deal'} sm">${s.bench.map((p, i) => card(p, K(me()), { tag: 'button', attrs: `data-info="${p.id}"`, i: i * .8 })).join('')}</div>${rd ? '<p>Ждём остальных</p>' : '<button class="go" data-ready>К первому матчу</button>'}`;
    }
  }
  const bar = my => my ? '<div class="take"><button class="go" id="take" disabled>Выбери игрока</button><button id="skip" hidden>Никого не трогать</button></div>' : '';
  function lists() {
    const s = S(), box = $('opts'), sec = d.sec; if (!box || d.phase !== 'pick') return; const my = d.canPick(me()), to = d.seats[s.forSeat], k = K(s.forSeat);
    if (cur != null && d.used.has(cur)) { cur = null; pend = 0; note('Этого игрока только что забрали!'); }
    if (sec.id === 'steal') { shown = d.swaps(me()).slice(0, 40); $('skip').hidden = false; box.innerHTML = shown.map((w, i) => `<button class="rw" data-w="${i}" aria-pressed="${cur === i}">${face(w.take, K(w.seat), 90)}<em>${w.take.ovr}</em><span><b>${esc(w.take.short)}</b><br>за ${esc(w.give.short)} (${w.give.ovr}), у «${esc(d.seats[w.seat].name)}»</span><small>${POS[w.take.pos]}</small></button>`).join('') || '<p>Выгодных обменов нет.</p>'; go(); return; }
    const hid = sec.id === 'bag', all = sec.id === 'turn' ? d.cards : !my ? [] : s.opts ? d.options(me()) : d.pool.filter(p => d.match(p, sec.id, d.par) && d.place(s, p, 0));
    if (box.classList.contains('cards')) { shown = all.slice().sort((a, b) => d.used.has(a.id) - d.used.has(b.id)); const nw = box.dataset.k; box.innerHTML = shown.map((p, i) => { const gone = d.used.has(p.id), pl = d.place(to, p) || d.place(to, p, 0); return card(p, k, { tag: 'button', attrs: `data-id="${p.id}" aria-pressed="${cur === p.id}" ${gone || !my || !pl ? 'disabled' : ''}`, i, hide: hid, stats: 1, cls: gone ? 'gone' : '', foot: gone ? '' : !pl ? '<small class="bad">места нет</small>' : pl.f < .94 ? `<small class="bad">только ${POS[pl.role]}, ${Math.round(p.ovr * pl.f)}</small>` : '' }); }).join(''); if (nw) box.classList.remove('deal'); else { box.dataset.k = 1; Sound.whoosh(); } }
    else { const ro = [...new Set(d.open(s).map(i => d.role(s, i)))]; if (flt && !ro.includes(flt)) flt = ''; $('drPos').innerHTML = ['', ...ro].map(r => `<button data-r="${r}" aria-pressed="${r === flt}">${r ? POS[r] : 'Все'}</button>`).join(''); const y = box.scrollTop; box.innerHTML = UI.rows(UI.find(all, q, flt), k, cur); box.scrollTop = y; }
    if (my) go();
  }
  const note = t => { const b = $('take'); if (b) { b.textContent = t; b.classList.add('lost'); setTimeout(() => { b.classList.remove('lost'); if (d && d.phase === 'pick' && d.canPick(me())) go(); }, 1400); } };
  const best = p => { const s = S(), k = flt ? d.open(s).find(i => d.role(s, i) === flt) : null; if (k != null) return { slot: k, role: flt, f: E.fit(p, flt) }; return d.place(s, p) || d.place(s, p, 0); };
  function go() {
    const b = $('take'); if (!b || b.classList.contains('lost')) return; if (pend) { b.disabled = true; b.textContent = 'Отправляю'; return; } b.disabled = cur == null; if (cur == null) { b.textContent = d.sec.id === 'steal' ? 'Выбери обмен' : 'Выбери игрока'; return; } if (d.sec.id === 'steal') { b.textContent = `Забрать: ${shown[cur].take.short}`; return; }
    const p = d.by.get(cur); if (d.sec.id === 'foe') { b.textContent = `Отдать: ${p.short}`; return; } const pl = best(p); b.textContent = `Поставить: ${POS[pl.role]}, ${Math.round(p.ovr * pl.f)}`;
  }
  function take(slot, el) { const id = cur, p = d.by.get(id); if (!p || pend) return; const [x, y] = FX.at(el); App.send('pick', id, slot == null ? null : slot); if (App.S.host) cur = null; else { pend = performance.now(); go(); } Sound.kick(.5); Sound.blip(440, .25, .08, 'sawtooth'); FX.burst(x, y, UI.GLOW[UI.tier(p)], 90, 640); FX.ring(x, y, '#23e5d0', 340); }

  $('draft').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !d) return; const s = b.dataset, my = S();
    if (s.coach) { cc = cc === +s.coach ? null : +s.coach; Sound.blip(660, .08, .06); return; } if (b.id === 'hireb') { if (!cc) return; const c = Coaches.BY.get(cc), col = Coaches.STYLE[c.style].c, [x, y] = FX.at(b); App.send('coach', cc); b.disabled = true; Sound.start(); Sound.kick(.6); Sound.goal(true); FX.burst(x, y, col, 130, 700); FX.rays(x, y, col, 2); FX.rain([col, '#ffcf3f', '#ffffff'], 70); return; }
    if (s.who) return CoachUI.info(+s.who); if ('spin' in s) { Sound.start(); b.disabled = true; App.send('spin'); } else if (s.seat) App.showSeat(+s.seat); else if (s.info) App.info(+s.info); else if (s.mt) { tab = s.mt; sel = -1; } else if (s.form) { App.send('form', s.form); Sound.blip(520, .1, .06); tab = 'form'; }
    else if (s.slot != null) { const i = +s.slot, p = placing(); if (p) { if (!my.slots[i] && d.can(my, p, i)) take(i, b); else Sound.blip(200, .1, .05); } else if (sel >= 0) { const x = my.slots[sel]; if (i !== sel && x && d.can(my, x, i) && (!my.slots[i] || d.can(my, my.slots[i], sel))) { App.send('move', sel, i); Sound.blip(560, .1, .06); } sel = -1; } else if (my.slots[i]) sel = i; }
    else if (s.id) { cur = cur === +s.id ? null : +s.id; sel = -1; Sound.blip(660, .08, .06); lists(); if (cur != null && placing() && innerWidth < 861) $('mine').scrollIntoView({ behavior: 'smooth', block: 'end' }); } else if (s.w) { cur = +s.w; lists(); } else if ('r' in s) { flt = s.r; lists(); }
    else if (b.id === 'take') { if (d.sec.id === 'steal') { const w = shown[cur]; App.send('swap', w.take.id, w.give.id); cur = null; } else take(d.sec.id === 'foe' ? null : best(d.by.get(cur)).slot, b); } else if (b.id === 'skip') App.send('swap', 0);
    else if (b.id === 'pack') { if (rip) return; rip = 1; b.classList.add('rip'); Sound.start(); Sound.whoosh(); const [x, y] = FX.at(b); FX.rays(x, y, '#ffcf3f', 2.2); setTimeout(() => { rip = 0; opened = true; FX.flash('#ffffff', .8, .5); FX.burst(x, y, '#ffcf3f', 220, 900); FX.ring(x, y, '#ff2e5f', 600); Tune.drop(true); }, 560); } else if ('ready' in s) App.send('ready');
  });
  $('draft').addEventListener('input', e => { if (e.target.id === 'drFind') { q = e.target.value; lists(); } });
  root.DraftUI = { draw, reset };
})(window);
