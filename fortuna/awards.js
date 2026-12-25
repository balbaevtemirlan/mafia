// Церемония после партии: девять номинаций, сначала номинанты, потом победитель выходит на сцену с наградой
(function (root) {
  const $ = i => document.getElementById(i), { esc, face, POS } = UI, GOLD = '#ffcf3f', calm = matchMedia('(prefers-reduced-motion:reduce)').matches, NOM = 3.4, WIN = 6.2;
  const Z = z => z.p.coach ? z.p.kit : App.kit(z.i), w = () => App.w, me = () => App.me, K = i => App.kit(i), rnd = (a, b) => a + Math.random() * (b - a), cl = v => Math.max(0, Math.min(1, v)), ease = t => 1 - Math.pow(1 - t, 3);
  const pl = (n, a, b, c) => { const x = n % 10, y = n % 100; return `${n} ${x === 1 && y !== 11 ? a : x > 1 && x < 5 && (y < 12 || y > 14) ? b : c}`; }, G = n => pl(n, 'гол', 'гола', 'голов'), A = n => pl(n, 'передача', 'передачи', 'передач'), M = n => pl(n, 'матч', 'матча', 'матчей'), R = z => 'оценка ' + z.avg.toFixed(1).replace('.', ',');
  const duo = z => [z.g && G(z.g), z.a && A(z.a)].filter(Boolean).join(', ');
  // n — название, s — чем взял, t — короткая подпись под номинантами, c — цвет света
  const KIND = {
    find: { n: 'Открытие турнира', d: 'Скромный рейтинг, большая игра', c: '#23e5d0', s: z => [`рейтинг всего ${z.p.ovr}`, R(z), duo(z)] },
    buy: { n: 'Покупка турнира', d: 'Лучшее вложение на трансферном рынке', c: '#2de08a', s: z => [`куплен за ${pl(z.price, 'монету', 'монеты', 'монет')}`, R(z), duo(z)] },
    rough: { n: 'Грубиян турнира', d: 'Судьи запомнили его надолго', c: '#ff2e5f', s: z => [[z.yel && pl(z.yel, 'жёлтая', 'жёлтые', 'жёлтых'), z.red && pl(z.red, 'удаление', 'удаления', 'удалений')].filter(Boolean).join(', '), M(z.m)] },
    wall: { n: 'Защитник турнира', d: 'Мимо него не проходят', c: '#5aa9ff', s: z => [pl(z.tk, 'отбор', 'отбора', 'отборов'), z.cs && pl(z.cs, 'матч без пропущенных', 'матча без пропущенных', 'матчей без пропущенных')] },
    glove: { n: 'Золотая перчатка', d: 'Лучший вратарь турнира', c: '#b9ff52', s: z => [R(z), pl(z.sv, 'сейв', 'сейва', 'сейвов'), z.cs ? pl(z.cs, 'матч без пропущенных', 'матча без пропущенных', 'матчей без пропущенных') : `пропустил ${z.ga}`] },
    assist: { n: 'Ассистент турнира', d: 'Отдаёт так, что остаётся только забить', c: '#b07bff', s: z => [A(z.a), z.g && G(z.g), M(z.m)] },
    boot: { n: 'Золотая бутса', d: 'Лучший бомбардир турнира', c: '#ff9d2f', s: z => [G(z.g), z.a && A(z.a), M(z.m)] },
    coach: { n: 'Тренер турнира', d: 'Довёл команду до титула', c: '#23f0dc', s: z => [`${pl(z.won, 'победа', 'победы', 'побед')}, ${pl(z.lost, 'поражение', 'поражения', 'поражений')}`, `мячи ${z.gf}:${z.ga}`, Tactics.STYLES[z.p.style].n] },
    mvp: { n: 'Игрок турнира', d: 'Главная награда вечера', c: '#ffcf3f', s: z => [duo(z) || (z.sv ? pl(z.sv, 'сейв', 'сейва', 'сейвов') : pl(z.tk, 'отбор', 'отбора', 'отборов')), R(z), M(z.m)] },
  };
  // награды: всё на золотой подставке, рисунок свой
  const base = '<path d="M34 104h52l6 12H28z" fill="url(#agd)" stroke="#4a2c02" stroke-width="2"/><rect x="44" y="94" width="32" height="11" rx="3" fill="url(#ag)" stroke="#4a2c02" stroke-width="2"/>', ART = {
    boot: '<path d="M22 32c8 4 18 4 27-3l7 20c12 9 27 11 38 17 6 4 7 12 3 17H30c-6 0-9-4-9-10z" fill="url(#ag)" stroke="#4a2c02" stroke-width="2.5" stroke-linejoin="round"/><path d="m55 46 9-5M61 51l9-5M68 56l8-5M23 70c20 6 48 7 75 5" fill="none" stroke="#4a2c02" stroke-width="2.5" stroke-linecap="round"/><path d="M28 84v8M42 84v8M70 84v8M86 84v8" stroke="url(#ag)" stroke-width="6" stroke-linecap="round"/>',
    glove: '<path d="M38 90V62L25 48c-5-6 3-13 9-8l8 8-3-28c-1-8 10-9 11-1l3 20 1-25c0-8 11-8 11 0l1 25 5-21c2-8 12-5 11 2l-5 25 6-8c5-6 13 0 9 7L80 68v22z" fill="url(#ag)" stroke="#4a2c02" stroke-width="2.5" stroke-linejoin="round"/><path d="M38 78h42M48 56c8-4 18-4 26 0" fill="none" stroke="#4a2c02" stroke-width="2.5"/>',
    assist: '<circle cx="56" cy="50" r="30" fill="url(#ag)" stroke="#4a2c02" stroke-width="2.5"/><path d="m56 36 13 9-5 15H48l-5-15zM56 36V21M69 45l15-4M64 60l9 14M48 60l-9 14M43 45l-15-4" fill="none" stroke="#4a2c02" stroke-width="2.5" stroke-linejoin="round"/><path d="M72 78c14-4 22-16 22-30m-9 8 9-10 9 11" fill="none" stroke="#fff3b8" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>',
    wall: '<path d="M60 14 92 25v26c0 21-14 34-32 42-18-8-32-21-32-42V25z" fill="url(#ag)" stroke="#4a2c02" stroke-width="2.5" stroke-linejoin="round"/><path d="M36 38h48M34 54h52M40 70h40M52 24v14M70 38v16M50 54v16M66 70v14" stroke="#4a2c02" stroke-width="2.5"/>',
    find: '<path d="m60 12 11 25 27 3-20 18 6 27-24-14-24 14 6-27-20-18 27-3z" fill="url(#ag)" stroke="#4a2c02" stroke-width="2.5" stroke-linejoin="round"/><path d="M60 32v26M49 45l11 13 11-13" fill="none" stroke="#fff3b8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" transform="rotate(180 60 47)"/>',
    buy: '<ellipse cx="60" cy="82" rx="30" ry="10" fill="url(#agd)" stroke="#4a2c02" stroke-width="2.5"/><ellipse cx="60" cy="72" rx="30" ry="10" fill="url(#ag)" stroke="#4a2c02" stroke-width="2.5"/><circle cx="60" cy="40" r="26" fill="url(#ag)" stroke="#4a2c02" stroke-width="2.5"/><circle cx="60" cy="40" r="19" fill="none" stroke="#4a2c02" stroke-width="2"/><path d="m60 27 4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#4a2c02"/>',
    rough: '<rect x="30" y="26" width="34" height="52" rx="5" fill="#ffd23c" stroke="#4a2c02" stroke-width="2.5" transform="rotate(-14 47 52)"/><rect x="56" y="24" width="34" height="54" rx="5" fill="#ff2e4a" stroke="#4a0212" stroke-width="2.5" transform="rotate(12 73 51)"/><path d="m63 26 5 8" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/>',
    coach: '<rect x="26" y="20" width="68" height="58" rx="7" fill="url(#ag)" stroke="#4a2c02" stroke-width="2.5"/><rect x="48" y="13" width="24" height="13" rx="4" fill="url(#agd)" stroke="#4a2c02" stroke-width="2.5"/><circle cx="42" cy="62" r="6" fill="none" stroke="#4a2c02" stroke-width="3"/><path d="m72 38 10 10m0-10L72 48M50 57c10-3 10-15 20-13m-34-6 8 8m0-8-8 8" fill="none" stroke="#4a2c02" stroke-width="3" stroke-linecap="round"/><path d="M55 78h10v16H55z" fill="url(#agd)" stroke="#4a2c02" stroke-width="2"/>',
    mvp: '<path d="M36 18h48v24c0 18-10 30-24 32-14-2-24-14-24-32z" fill="url(#ag)" stroke="#4a2c02" stroke-width="2.5"/><path d="M36 26H22c0 18 6 26 17 28M84 26h14c0 18-6 26-17 28" fill="none" stroke="url(#ag)" stroke-width="6"/><path d="M53 74h14v20H53z" fill="url(#agd)" stroke="#4a2c02" stroke-width="2.5"/><path d="m60 26 5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#4a2c02"/>',
  };
  const art = id => `<svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="ag" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbe0"/><stop offset=".4" stop-color="#ffd75e"/><stop offset="1" stop-color="#b87a10"/></linearGradient><linearGradient id="agd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c98a12"/><stop offset="1" stop-color="#6b4204"/></linearGradient></defs>${ART[id]}${base}</svg>`;
  let L = null, done = null, k = -1, t = 0, won = false, on = false, cv = null, c, wd = 0, hg = 0, dpr = 1, bg = null, fig = null, P = [], T = 0, tk = 0;

  function reset() { on = false; L = null; k = -1; fig = null; bg = null; P = []; $('hub').classList.remove('awon'); }
  function open(end) {
    done = end; L = w().prizes(); if (!L.length) return finish(); on = true; k = -1; P = []; $('lives').hidden = true; $('hub').classList.add('awon'); $('hbTitle').textContent = 'Церемония награждения'; FX.back = true; Tune.mode('pick'); bg = null;
    $('hb').innerHTML = `<div class="aw"><section class="awh"><canvas id="awc"></canvas><div id="awt"></div><div id="awn"></div><div id="awp"></div></section><div class="awf"><button data-awskip>Сразу к итогам</button><button class="go" data-awnext>Дальше</button></div></div>`; cv = $('awc'); c = cv.getContext('2d'); size(); next();
  }
  function finish() { on = false; fig = null; $('hub').classList.remove('awon'); done(); }
  function next() {
    k++; if (k >= L.length) return finish(); t = 0; won = false; fig = null; tk = 0; const q = L[k], I = KIND[q.id], n = nominees(q); FX.tint(I.c); cv.closest('.awh').style.setProperty('--c', I.c);
    $('awp').innerHTML = ''; $('awt').innerHTML = `<small>Номинация ${k + 1} из ${L.length}</small><h2>${I.n}</h2><p>${I.d}</p><div class="awi">${art(q.id)}</div>`; $('awt').className = 'in';
    $('awn').innerHTML = `<b>Номинанты</b><div>${n.map((z, i) => `<div class="nm1" style="--i:${i};--k:${K(z.i).a}">${face(z.p, Z(z), 200)}<b>${esc(z.p.short)}</b><span>${esc(App.nm(z.i))}</span><small>${esc(I.s(z).filter(Boolean)[0])}</small></div>`).join('')}</div>`; $('awn').hidden = false; Sound.whoosh();
  }
  // порядок номинантов не должен выдавать победителя
  const nominees = q => q.l.slice().sort((a, b) => a.p.short.localeCompare(b.p.short));
  function reveal() {
    won = true; t = NOM; const q = L[k], z = q.l[0], I = KIND[q.id], mine = z.i === me(), big = q.id === 'mvp' || q.id === 'boot'; $('awn').hidden = true; $('awt').className = 'win';
    $('awp').innerHTML = `<div class="hit"><b>${esc(z.p.name)}</b><span class="awo"><i class="ks">${Kits.svg(K(z.i))}</i>${mine ? (z.p.coach ? 'Твой тренер!' : 'Твой игрок!') : esc(App.nm(z.i))}${z.p.tag ? `<u>${z.p.tag}</u>` : ''}</span><div class="aws">${I.s(z).filter(Boolean).map(x => `<span>${esc(x)}</span>`).join('')}</div></div>`;
    const b = cv.getBoundingClientRect(), x = b.left + wd / 2, y = b.top + floor() - FH() * .6; FX.flash('#ffffff', .6, .45); FX.ring(x, y, I.c, 420, 1); FX.burst(x, y, I.c, big ? 200 : 110, 800); FX.burst(x, y, GOLD, 80, 620); FX.rays(x, y, I.c, big ? 5 : 3); FX.rain([K(z.i).a, K(z.i).b, GOLD, '#ffffff'], mine ? 260 : big ? 200 : 110); Sound.kick(.8); if (q.id === 'rough') { Sound.whistle(2); Sound.ooh(); } else if (big) Sound.fanfare(); else Sound.goal(mine); if (big) Tune.drop(true);
  }
  const floor = () => hg * (hg > wd ? .71 : .73), FH = () => Math.min(hg * (hg > wd ? .4 : .45), wd * .62);
  function size() { const b = cv.getBoundingClientRect(); if (b.width === wd && b.height === hg && bg) return; wd = b.width; hg = b.height; dpr = Math.min(1.75, devicePixelRatio || 1); cv.width = wd * dpr; cv.height = hg * dpr; bg = hall(); fig = null; }
  // зал: арка со звёздами, лестница, красная дорожка, силуэты гостей
  function hall() {
    const o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; const x = o.getContext('2d'), F = floor(), cx = wd / 2; x.scale(dpr, dpr); let g = x.createLinearGradient(0, 0, 0, hg); g.addColorStop(0, '#07040f'); g.addColorStop(.7, '#1d0f33'); g.addColorStop(1, '#0a0615'); x.fillStyle = g; x.fillRect(0, 0, wd, hg);
    const Rm = Math.min(wd * .62, hg * .66); for (let i = 0; i < 5; i++) { const R = Rm * (1 - i * .13); x.beginPath(); x.arc(cx, F, R, Math.PI, 0); x.closePath(); x.fillStyle = ['#2a1240', '#35174e', '#25103a', '#311548', '#1d0c2e'][i]; x.fill(); x.strokeStyle = i % 2 ? '#7a5210' : '#e0a92e'; x.lineWidth = i % 2 ? 1.5 : 3; x.beginPath(); x.arc(cx, F, R, Math.PI, 0); x.stroke(); if (!(i % 2)) for (let a = 1, n = Math.round(R / 13); a < n; a++) { const q = Math.PI + Math.PI * a / n; x.fillStyle = '#ffeeb8'; x.beginPath(); x.arc(cx + Math.cos(q) * R, F + Math.sin(q) * R, 2.2, 0, 7); x.fill(); } }
    g = x.createLinearGradient(0, F, 0, hg); g.addColorStop(0, '#2c1a4a'); g.addColorStop(1, '#0c0718'); x.fillStyle = g; x.fillRect(0, F, wd, hg - F); x.fillStyle = GOLD; x.fillRect(0, F, wd, 2);
    const S = Math.min(wd * .34, 230), h = Math.max(7, hg * .018); for (let i = 0; i < 4; i++) { const a = S * (1 + i * .22), y = F + i * h; x.fillStyle = i % 2 ? '#3d2664' : '#4b3079'; x.fillRect(cx - a, y, a * 2, h); x.fillStyle = '#e0a92e'; x.fillRect(cx - a, y, a * 2, 1.5); x.fillStyle = i % 2 ? '#a3173f' : '#c41f4c'; x.fillRect(cx - S * .5 * (1 + i * .1), y, S * (1 + i * .1), h); }
    g = x.createLinearGradient(0, F + h * 4, 0, hg); g.addColorStop(0, '#c41f4c'); g.addColorStop(1, '#4a0c26'); x.fillStyle = g; x.beginPath(); x.moveTo(cx - S * .65, F + h * 4); x.lineTo(cx + S * .65, F + h * 4); x.lineTo(cx + S * 1.3, hg); x.lineTo(cx - S * 1.3, hg); x.fill();
    for (let r = 0; r < 2; r++) for (let i = 0, n = Math.round(wd / 34); i <= n; i++) { const q = wd / n, X = (i + (r ? .5 : 0)) * q, Y = hg - (1 - r) * 20 + 6, s = 13 + r * 3; x.fillStyle = r ? '#05030b' : '#0d0819'; x.beginPath(); x.arc(X, Y - s, s * .62, 0, 7); x.ellipse(X, Y + s * .5, s * 1.05, s, 0, 0, 7); x.fill(); }
    return o;
  }
  function lamp(x, tx, ty, cc, a, r) { const g = c.createLinearGradient(x, 0, tx, ty); g.addColorStop(0, cc + Math.round(cl(a) * 255).toString(16).padStart(2, '0')); g.addColorStop(1, cc + '00'); c.fillStyle = g; c.beginPath(); c.moveTo(x - 4, 0); c.lineTo(x + 4, 0); c.lineTo(tx + r, ty); c.lineTo(tx - r, ty); c.fill(); }
  function make(z) { const H = FH(), W = H * 1.3, o = document.createElement('canvas'); o.width = W * dpr; o.height = H * 1.45 * dpr; const x = o.getContext('2d'); x.scale(dpr, dpr); Figure.man(x, z.p, Z(z), W / 2, H * 1.4, H, 0, { l: [-1.35, 0], r: [1.35, 0], L: [-3, -6.3], R: [3, -6.3], dir: 1 }); return { o, H, W }; }
  function draw(dt) {
    if (!on) return; if (!cv.isConnected) return; T += dt; t += dt; size(); const q = L[k], I = KIND[q.id], F = floor(), cx = wd / 2;
    if (!won) { const n = Math.floor(ease(cl(t / NOM)) * 6 + cl((t - NOM * .55) / (NOM * .45)) * 16); if (n !== tk) { tk = n; Sound.tick(); } if (t >= NOM) reveal(); } else if (t > NOM + WIN + (k === L.length - 1 ? 2 : 0)) return next();
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.drawImage(bg, 0, 0, wd, hg); c.globalCompositeOperation = 'lighter'; const H = FH(), a = won ? cl((t - NOM) * 4) : 0;
    if (!won) for (let i = 0; i < 4; i++) lamp(wd * (.08 + i * .28), wd * (.5 + Math.sin(T * 2.1 + i * 1.7) * .46), F + 20, i % 2 ? '#ffffff' : I.c, .34, 46);
    else {
      lamp(cx, cx, F + hg * .06, '#ffffff', .6 * a, H * .5); for (const s of [-1, 1]) { lamp(cx + s * wd * .36, cx + s * Math.sin(T * 1.1) * wd * .1, F, I.c, .55 * a, H * .24); lamp(cx + s * wd * .2, cx - s * Math.cos(T * .8) * wd * .16, F, GOLD, .28 * a, H * .15); }
      c.save(); c.translate(cx, F - H * .62); c.rotate(T * .3); for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); const g = c.createLinearGradient(0, 0, H * 1.5, 0); g.addColorStop(0, I.c + '55'); g.addColorStop(1, I.c + '00'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(H * 1.5, -H * .12); c.lineTo(H * 1.5, H * .12); c.fill(); } c.restore();
      if (!calm && Math.random() < .5) P.push({ x: cx + rnd(-1, 1) * H * .8, y: F, vx: rnd(-10, 10), vy: -rnd(40, 130), r: rnd(1, 2.8), l: rnd(1, 2), t: 0, c: Math.random() < .5 ? GOLD : I.c });
    }
    c.globalCompositeOperation = 'source-over';
    if (won) { fig = fig || make(q.l[0]); const u = ease(cl((t - NOM) / .55)), hop = Math.abs(Math.sin((t - NOM) * 4.2)) * H * .035 * (t - NOM < 3 ? 1 : .35); c.fillStyle = 'rgba(5,3,14,.5)'; c.beginPath(); c.ellipse(cx, F + 4, H * .28, H * .045, 0, 0, 7); c.fill(); c.globalAlpha = u; c.shadowColor = I.c; c.shadowBlur = 26 * dpr; c.drawImage(fig.o, cx - fig.W / 2, F + 4 - H * 1.4 + (1 - u) * H * .3 - hop, fig.W, H * 1.45); c.shadowBlur = 0; c.globalAlpha = 1; }
    c.globalCompositeOperation = 'lighter'; for (const z of P) { z.t += dt; z.x += z.vx * dt; z.y += z.vy * dt; c.globalAlpha = Math.max(0, 1 - z.t / z.l); c.fillStyle = z.c; c.beginPath(); c.arc(z.x, z.y, z.r, 0, 7); c.fill(); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; P = P.filter(z => z.t < z.l);
  }
  function click(d) { if ('awskip' in d) { finish(); return true; } if ('awnext' in d) { if (on) won ? next() : reveal(); return true; } if ('awagain' in d) { open(done); return true; } return false; }
  // список наград на экране итогов
  function recap() { return L && L.length ? `<div class="awr"><h3>Награды турнира</h3><div>${L.slice().reverse().map(q => { const z = q.l[0], I = KIND[q.id]; return `<div class="${z.i === me() ? 'me' : ''}">${art(q.id)}<span><small>${I.n}</small><b>${esc(z.p.short)}</b><u>${esc(App.nm(z.i))}, ${esc(I.s(z).filter(Boolean)[0])}</u></span>${face(z.p, Z(z), 100)}</div>`; }).join('')}</div><button data-awagain>Показать церемонию ещё раз</button></div>` : ''; }
  root.Awards = { open, draw, click, recap, reset, get on() { return on; } };
})(window);
