// Меню настроек: громкость, полный экран, вид поля. Хранится только на этом устройстве
(function (root) {
  const D = { music: 80, crowd: 80, fx: 80, view: 'auto' }; let o = { ...D }, back = null, paused = false, el, note = '';
  try { const s = JSON.parse(localStorage.getItem('fortuna-opt')); if (s) o = { ...D, ...s }; else if (localStorage.getItem('fortuna-music') === '0') o.music = 0; } catch (e) { }
  for (const k of ['music', 'crowd', 'fx']) o[k] = Math.max(0, Math.min(100, Number(o[k]) || 0)); if (!['auto', 'hor', 'ver'].includes(o.view)) o.view = 'auto';
  const gain = k => Math.pow(o[k] / 80, 1.6), save = () => { try { localStorage.setItem('fortuna-opt', JSON.stringify(o)); } catch (e) { } };
  // «авто» выбирает вид по форме экрана
  const vertical = (w, h) => o.view === 'auto' ? w < h : o.view === 'ver';
  root.Opt = { gain, vertical, get view() { return o.view; } };

  const d = document, full = () => d.fullscreenElement || d.webkitFullscreenElement, can = () => !!(d.fullscreenEnabled || d.webkitFullscreenEnabled);
  async function toggle() {
    note = ''; try { if (full()) await (d.exitFullscreen || d.webkitExitFullscreen).call(d); else { const r = d.documentElement; await (r.requestFullscreen || r.webkitRequestFullscreen).call(r); turn(); } } catch (e) { note = 'Браузер не разрешил полный экран на этой странице.'; } html();
  }
  // на телефоне в полном экране поворачиваем картинку под выбранный вид, если браузер разрешает
  function turn() { const s = screen.orientation; if (!s || !s.lock || !full()) return; try { const p = o.view === 'auto' ? s.unlock() : s.lock(o.view === 'hor' ? 'landscape' : 'portrait'); p && p.catch && p.catch(() => { }); } catch (e) { } }

  const NM = { music: 'Музыка', crowd: 'Трибуны', fx: 'Свисток, удары, кнопки' }, V = [['auto', 'Авто', '<rect x="7" y="4" width="17" height="26" rx="2"/><rect x="20" y="15" width="26" height="17" rx="2" fill="#17132e"/>'], ['hor', 'Горизонтально', '<rect x="6" y="6" width="40" height="26" rx="2"/><path d="M26 6v26M6 13h6v12H6M46 13h-6v12h6"/><circle cx="26" cy="19" r="4.500"/>'], ['ver', 'Вертикально', '<rect x="14" y="1" width="24" height="36" rx="2"/><path d="M14 19h24M20 1v5h12V1M20 37v-5h12v5"/><circle cx="26" cy="19" r="4.500"/>']];
  const pc = v => v ? v + '%' : 'выкл.';
  function html() {
    if (el.hidden) return; const silent = !o.music && !o.crowd && !o.fx, ok = can();
    el.innerHTML = `<div class="box" role="dialog" aria-modal="true" aria-label="Настройки"><div class="top"><h2>Настройки</h2><button class="x" data-ox aria-label="Закрыть">×</button></div>
<section><h3>Звук</h3>${Object.entries(NM).map(([k, n]) => `<label class="vol"><span>${n}</span><input type="range" min="0" max="100" step="5" value="${o[k]}" data-ov="${k}" style="--v:${o[k]}%"><output>${pc(o[k])}</output></label>`).join('')}<button data-omute aria-pressed="${silent}">${silent ? 'Включить звук' : 'Выключить весь звук'}</button></section>
<section><h3>Вид поля в матче</h3><div class="seg">${V.map(([k, n, s]) => `<button data-oview="${k}" aria-pressed="${o.view === k}"><svg viewBox="0 0 52 38" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${s}</svg>${n}</button>`).join('')}</div><p>${{ auto: 'Поле само встаёт по форме экрана.', hor: 'Ворота слева и справа.', ver: 'Ворота сверху и снизу.' }[o.view]}</p></section>
<section><h3>Экран</h3><button data-ofull ${ok ? '' : 'disabled'} aria-pressed="${!!full()}">${full() ? 'Выйти из полного экрана' : 'Во весь экран'}</button>${note || !ok ? `<p>${note || 'Здесь браузер не поддерживает полный экран.'}</p>` : ''}</section>
${App.S && App.S.online ? '<p>Партия с друзьями не останавливается, пока открыто меню.</p>' : paused ? '<p>Игра на паузе, пока открыто меню.</p>' : ''}<button class="go" data-ox>Готово</button></div>`;
  }
  function open() { back = d.activeElement; note = ''; const S = App.S; paused = !!(S && !S.online && !S.paused); if (paused) S.paused = true; el.hidden = false; html(); el.querySelector('.x').focus(); }
  function close() { if (el.hidden) return; el.hidden = true; if (paused && App.S) App.S.paused = false; paused = false; if (back && back.isConnected) back.focus(); }
  const apply = () => { save(); if (root.Sound) Sound.volume(); if (root.Tune) Tune.volume(); };

  function init() {
    el = d.getElementById('set'); const I = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.700"/><circle cx="8" cy="17" r="2.700"/></svg>'; for (const b of d.querySelectorAll('[data-set]')) { b.innerHTML = I; b.setAttribute('aria-label', 'Настройки'); }
    d.addEventListener('click', e => { if (e.target.closest('[data-set]')) { Sound.start(); open(); } });
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) { if (e.target === el) close(); return; } const x = b.dataset; if ('ox' in x) return close(); if ('ofull' in x) return void toggle();
      if ('omute' in x) { if (o.music || o.crowd || o.fx) { o.was = [o.music, o.crowd, o.fx]; o.music = o.crowd = o.fx = 0; } else { const w = o.was && o.was.some(Boolean) ? o.was : [80, 80, 80]; [o.music, o.crowd, o.fx] = w; } apply(); html(); el.querySelector('[data-omute]').focus(); }
      else if (x.oview) { o.view = x.oview; save(); turn(); Play.resize(); Sound.blip(560, .1, .06); html(); el.querySelector(`[data-oview=${o.view}]`).focus(); }
    });
    el.addEventListener('input', e => { const k = e.target.dataset.ov; if (!k) return; o[k] = +e.target.value; e.target.style.setProperty('--v', o[k] + '%'); e.target.nextElementSibling.textContent = pc(o[k]); apply(); });
    // отпустил ползунок — слышно, как теперь звучит
    el.addEventListener('change', e => { const k = e.target.dataset.ov; if (k === 'crowd') Sound.ooh(); else if (k === 'fx') { Sound.whistle(1); Sound.kick(.3); } const m = el.querySelector('[data-omute]'), s = !o.music && !o.crowd && !o.fx; m.textContent = s ? 'Включить звук' : 'Выключить весь звук'; m.setAttribute('aria-pressed', s); });
    addEventListener('keydown', e => { if (el.hidden) return; if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); } else if (e.key === 'Tab') { const f = [...el.querySelectorAll('button:not(:disabled),input')], i = f.indexOf(d.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } }, true);
    for (const q of ['fullscreenchange', 'webkitfullscreenchange']) d.addEventListener(q, () => { html(); setTimeout(() => Play.resize(), 120); });
  }
  root.Settings = { init, open, close };
})(window);
