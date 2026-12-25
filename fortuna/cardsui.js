// Карты матча на экране: выбор на весь экран, показ сыгранных, действующие карты
(function (root) {
  const $ = i => document.getElementById(i), { C, RAR } = Deck, I = {
    boot: '<path d="M3 6h6l2 4 6 2c2.500.8 4 2 4 4.500V18H3zM6 18v2.500M11 18v2.500M17 18v2.500"/>', pass: '<circle cx="5" cy="18" r="2.500"/><path d="M8 16C10 9 14 7 20 7M16 3l4 4-4 4"/>', glove: '<path d="M6 21v-5L4 11V7.500a1.500 1.500 0 0 1 3 0V5a1.500 1.500 0 0 1 3 0V4a1.500 1.500 0 0 1 3 0v1a1.500 1.500 0 0 1 3 0v5l2-1.500a1.500 1.500 0 0 1 2 2.200L16 16v5zM6 17.500h10"/>', drop: '<path d="M12 3c4 5 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 2-6 6-11zM9 14.500a3 3 0 0 0 3 3"/>', shield: '<path d="M12 3l8 3v6c0 5-3.500 8-8 9.500C7.500 20 4 17 4 12V6zM8.500 12l2.500 2.500 4.500-5"/>', dribble: '<circle cx="18" cy="18" r="3"/><path d="M3 5c6 0 2 6 7 6s2 6 5 7"/>', cross: '<path d="M3 20C5 8 13 4 20 9M20 4v5h-5M3 20h18"/>', target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.500"/><path d="M12 1.500v4M12 18.500v4M1.500 12h4M18.500 12h4"/>', power: '<path d="M4 9v6M7 6v12M17 6v12M20 9v6M7 12h10"/>', lungs: '<path d="M12 3v8M12 9c-2 0-3-2.500-5-2.500S3 12 3 17s5 4 7 2V11M12 9c2 0 3-2.500 5-2.500S21 12 21 17s-5 4-7 2V11"/>', brain: '<path d="M9 21h6M10 18h4M8.500 15.500a6.500 6.500 0 1 1 7 0c-.8.5-1 1.500-1 2.500h-5c0-1-.2-2-1-2.500z"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6.500V12l4 2.500"/>', crowd: '<circle cx="12" cy="7" r="3"/><circle cx="5" cy="10" r="2.200"/><circle cx="19" cy="10" r="2.200"/><path d="M6.500 20v-3a5.500 5.500 0 0 1 11 0v3M2 19v-2a3 3 0 0 1 3-3M22 19v-2a3 3 0 0 0-3-3"/>', rain: '<path d="M7 13a4.500 4.500 0 0 1 .5-9 5.500 5.500 0 0 1 10 2A3.700 3.700 0 0 1 17 13zM8 16l-1.500 4M13 16l-1.500 4M18 16l-1.500 4"/>', whistle: '<circle cx="9" cy="14" r="6"/><path d="M9 8h12v4h-6M9 3v2M4.500 4.500l1.200 1.700M13.500 4.500l-1.200 1.700"/>', ball: '<circle cx="12" cy="12" r="9"/><path d="M12 7.500l4.300 3.100-1.600 5h-5.400l-1.600-5zM12 3v4.500M16.300 10.600l4.400-1.600M14.700 15.600l2.700 3.700M9.300 15.600l-2.700 3.700M7.700 10.600 3.300 9"/>', wall: '<path d="M3 5h18v14H3zM3 9.700h18M3 14.300h18M9 5v4.700M15 5v4.700M12 9.700v4.600M6 9.700v4.600M18 9.700v4.600M9 14.300V19M15 14.300V19"/>', cards: '<rect x="4" y="6" width="9" height="14" rx="1.500" transform="rotate(-10 8 13)"/><path d="M13 4.500l5.500 1a1.500 1.500 0 0 1 1.200 1.800L17.500 19"/>', star: '<path d="M12 2.500l2.900 6.200 6.600.8-4.900 4.600 1.300 6.700L12 17.400l-5.900 3.400 1.300-6.700L2.500 9.500l6.600-.8z"/>', subs: '<path d="M7 20V5M3 9l4-4.500L11 9M17 4v15M13 15l4 4.500 4-4.500"/>', bolt: '<path d="M13.500 2 4.500 14H11l-1 8 9.500-12.500H13z"/>' };
  const icon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k] || I.ball}</svg>`;
  let cur = null, st = '', chips = '', mine = null, sent = 0, left = [], timers = [];
  const el = () => $('deal'), later = (f, t) => timers.push(setTimeout(f, t));
  function reset() { cur = null; st = ''; chips = ''; mine = null; sent = 0; for (const t of timers) clearTimeout(t); timers = []; el().hidden = true; el().innerHTML = ''; $('chips').innerHTML = ''; }
  const inner = c => `<em>${RAR[c.r].n}</em><span class="ic0">${icon(c.i)}</span><b>${c.n}</b><p>${c.t}</p><small class="${c.bad ? 'bad' : c.risk ? 'rk' : c.mo ? 'mo' : ''}">${Deck.kind(c)}: ${Deck.long(c)}</small>`;
  const BACK = '<svg viewBox="0 0 60 60" fill="none" stroke="currentColor" stroke-width="2.200" aria-hidden="true"><circle cx="30" cy="30" r="21"/><path d="M30 19.500l10 7.300-3.800 11.700H23.800L20 26.800zM30 9v10.500M40 26.800l10.300-3.300M36.200 38.500l6.200 8.600M23.800 38.500l-6.200 8.600M20 26.800 9.700 23.500"/></svg>';
  const one = (id, i) => { const c = C[id]; return `<button class="cw" data-card="${id}" style="--c:${RAR[c.r].c};--i:${i}" aria-label="${RAR[c.r].n} карта ${c.n}. ${c.t}"><span class="cin"><span class="bk">${BACK}</span><span class="ck r${c.r}">${inner(c)}</span></span></button>`; };
  const show = (id, who) => { const c = id && C[id]; return `<div class="sh ${c && c.r === 3 ? 'lg' : ''}"><strong>${UI.esc(who)}</strong>${c ? `<div class="ck r${c.r}" style="--c:${RAR[c.r].c}">${inner(c)}</div>` : '<div class="ck none"><b>Пропустил</b></div>'}</div>`; };
  const glow = (b, k, r) => { const [x, y] = FX.at(b); FX.burst(x, y, k, [16, 40, 80, 170][r], [300, 420, 560, 950][r]); if (r) FX.ring(x, y, k, [0, 180, 280, 520][r]); if (r > 1) FX.rays(x, y, k, r === 3 ? 3 : 1.4); };

  function draw(m, mt, live, paused) {
    const p = m.pick, box = el(), foe = m.teams[1 - mt], T = m.teams[mt];
    if (live && p) {
      if (p !== cur) { cur = p; st = ''; mine = null; sent = 0; }
      const s = p.show > 0 ? 'show' : 'pick'; if (s !== st) { st = s; s === 'pick' ? hand(T, foe) : both(p, mt, foe); }
      if (s === 'pick') {
        const n = Math.max(0, Math.ceil(p.left)), q = $('dlT'); if (q && q.textContent !== String(n)) { q.textContent = n; q.classList.toggle('hot', n <= 5); if (n <= 5 && n && T.hand && !paused) Sound.tick(); } const br = $('dlB'); if (br) br.style.width = Math.max(0, p.left / Deck.CHOOSE * 100) + '%';
        if (mine != null && T.hand && performance.now() - sent > 3000) { mine = null; for (const b of box.querySelectorAll('.on,.off')) b.classList.remove('on', 'off'); }
        const t = !T.hand || mine != null ? (foe.hand ? `${foe.name} ещё выбирает` : 'Открываем') : foe.hand ? `${foe.name} тоже выбирает` : `${foe.name} уже выбрал`, z = $('dlS'); if (z && z.textContent !== t) z.textContent = t; const k = box.querySelector('[data-skip]'); if (k && k.disabled !== (!T.hand || mine != null)) k.disabled = !T.hand || mine != null;
      }
    } else if (!box.hidden) { box.hidden = true; box.innerHTML = ''; cur = null; st = ''; for (const t of timers) clearTimeout(t); timers = []; }
    const cb = $('cdt'); if (cb) { const s = `Карты: ${Math.max(0, Math.ceil(m.nextDeal - m.play))} с`; if (cb.textContent !== s) cb.textContent = s; }
    // действующие карты: мои слева, соперника справа
    const all = m.teams.flatMap(z => [...z.fx, ...z.mo]), ck = all.map(x => x.by + x.id + (x.bk || '') + (x.n || '')).join(); if (ck !== chips) { chips = ck; $('chips').innerHTML = [mt, 1 - mt].map(t => `<div>${all.filter(x => x.by === t).map(x => { const c = C[x.id]; return `<span class="ch r${c.r} ${x.bk ? 'bk' : ''} ${c.mo ? 'wt' : ''}" style="--c:${x.bk ? '#8d8a99' : RAR[c.r].c}" title="${c.t}">${icon(c.i)}<b>${x.bk ? 'Расплата: ' : ''}${c.n}${x.n > 1 ? `, ещё ${x.n}` : ''}</b><u></u></span>`; }).join('')}</div>`).join(''); left = [mt, 1 - mt].flatMap(t => all.filter(x => x.by === t)); }
    const us = $('chips').querySelectorAll('u'); left.forEach((x, i) => { if (us[i]) us[i].style.width = x.d ? Math.max(0, x.left / x.d * 100) + '%' : '100%'; });
  }
  // три карты рубашкой вверх, переворачиваются по очереди
  function hand(T, foe) {
    const box = el(), h = T.hand || [], top = h.length ? Math.max(...h.map(id => C[id].r)) : 0; box.style.setProperty('--tp', RAR[top].c); box.className = 't' + top; box.innerHTML = `<div class="dh"><div><h2>Выбери карту</h2><p id="dlS"></p></div><div class="tm" id="dlT"></div></div><div class="tb0"><u id="dlB"></u></div><div class="d3">${h.map(one).join('')}</div><button data-skip>Пропустить</button>`; box.hidden = false; Sound.whistle(1); later(() => Sound.whoosh(), 120);
    h.forEach((id, i) => later(() => { const b = box.querySelectorAll('.cw')[i]; if (!b) return; const r = C[id].r; glow(b, RAR[r].c, r); Sound.blip(360 + r * 170, .2 + r * .08, .07); if (r === 3) { FX.flash('#fff3c4', .45, .45); Sound.goal(true); Tune.drop(true); } else if (r === 2) Sound.ooh(); }, 620 + i * 260)); const f = box.querySelector('.cw'); if (f) f.focus({ preventScroll: true });
  }
  // обе карты лицом: что сыграл ты и что соперник
  function both(p, mt, foe) {
    const box = el(), a = p.got[mt], b = p.got[1 - mt], r = Math.max(a ? C[a].r : 0, b ? C[b].r : 0); box.style.setProperty('--tp', RAR[r].c); box.className = 't' + r; box.innerHTML = `<div class="d2">${show(a, 'Ты')}${show(b, foe.name)}</div>`; box.hidden = false; Sound.kick(.7); Sound.whoosh();
    later(() => { [a, b].forEach((id, i) => { const q = box.querySelectorAll('.sh .ck')[i]; if (id && q) glow(q, RAR[C[id].r].c, C[id].r); }); if (r === 3) { FX.flash('#fff3c4', .5, .5); Tune.drop(!!a && C[a].r === 3); a && C[a].r === 3 ? Sound.goal(true) : Sound.ooh(); } }, 260);
  }
  function click(b, d, m, mt) {
    const T = m.teams[mt]; if (!m.pick || !T.hand || mine != null) return; if (!d.card && !('skip' in d)) return; mine = d.card || ''; sent = performance.now(); App.send('card', d.card || 0, T.hn); for (const x of el().querySelectorAll('.cw')) x.classList.add(x === b ? 'on' : 'off');
    if (d.card) { const r = C[d.card].r; glow(b, RAR[r].c, Math.min(2, r)); Sound.kick(.4 + r * .12); Sound.blip(330 + r * 90, .35, .08, 'sawtooth'); } else Sound.blip(240, .14, .06);
  }
  root.CardsUI = { reset, draw, click, icon, inner };
})(window);
