// Как тренер выглядит на экранах: карточка, плашка, подробности, сообщение в матче
(function (root) {
  const { esc, natn } = UI, { STYLE, PERK, BY } = Coaches, SN = k => Tactics.STYLES[k].n, url = (c, s) => Avatar.url(c, c.kit, s || 160);
  function card(c, o) { o = o || {}; const t = o.tag || 'button', s = STYLE[c.style]; return `<${t} class="cc ${o.cls || ''}" style="--c:${s.c};--i:${o.i || 0}" ${o.attrs || ''}><div class="kccph"><img src="${url(c, 280)}" alt=""></div><div class="kccin"><b>${esc(c.short)}</b><small>${esc(natn(c.nation))}. ${esc(c.life)}</small><p class="kccst"><em>${SN(c.style)}</em>${s.t}</p><p class="kccpk"><em>${esc(c.title)}</em>${PERK[c.perk].t}</p></div></${t}>`; }
  // on: undefined — не показываем, работает ли стиль
  function strip(c, on, small) { return `<button class="cos ${on === false ? 'off' : ''} ${small ? 'sml' : ''}" data-who="${c.id}" style="--c:${STYLE[c.style].c}"><img src="${url(c, 100)}" alt=""><span><b>${esc(c.short)}</b><small>${SN(c.style)}${on == null ? '' : on ? ': усиление работает' : ': усиление не работает'}</small></span></button>`; }
  function info(id) { const c = BY.get(id); if (!c) return; App.veil(`<div class="top"><h2>${esc(c.name)}</h2><button class="x" data-x aria-label="Закрыть">×</button></div><div class="ccs one">${card(c, { tag: 'div' })}</div><p>Стиль работает, пока в тактике выбран «${SN(c.style)}» и ты поменял в нём не больше четырёх настроек. «${esc(c.title)}» работает при любой тактике.</p>`); }
  let tm = 0; function toast(c, team) { const el = document.getElementById('hitc'); el.style.setProperty('--c', STYLE[c.style].c); el.innerHTML = `<img src="${url(c, 100)}" alt=""><div><b>${esc(c.title)}</b><span>${esc(c.short)}, ${esc(team)}</span></div>`; el.hidden = true; void el.offsetWidth; el.hidden = false; clearTimeout(tm); tm = setTimeout(() => el.hidden = true, 3000); Sound.whoosh(); Sound.ooh(); }
  root.CoachUI = { card, strip, info, toast, url };
})(window);
