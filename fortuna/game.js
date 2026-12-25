// Старт, комната, главный цикл. Всё состояние партии живёт в App.S (Session), экраны только рисуют его.
{
  const $ = i => document.getElementById(i), E = Engine, X = Tactics, { esc, POS, ecol } = UI; FX.init();
  const LV = { easy: 'Новички', even: 'Опытные', hard: 'Беспощадные' }, FOES = ['Дворовые Львы', 'Степные Волки', 'Ночной Экспресс', 'Медный Всадник', 'Кометы', 'Буря Столицы', 'Южный Ветер'], ALLK = Object.keys(E.FORMATIONS);
  const S = { team: 'Моя команда', kit: Kits.LIST[Math.floor(Math.random() * 16)].id, form: '4-3-3', style: 'balance', lvl: 'even', bots: 4, era: '27' }; Object.assign(S, Store('fortuna-setup') || {}); if (!X.STYLES[S.style]) S.style = 'balance'; if (!E.FORMATIONS[S.form]) S.form = '4-3-3'; if (!Kits.LIST.some(k => k.id === S.kit)) S.kit = 'madrid'; S.bots = Math.max(1, Math.min(5, S.bots | 0 || 4));
  S.era = Eras.id(S.era);
  const save = () => { Store('fortuna-setup', S); Net.profile({ nm: S.team, kit: S.kit, form: S.form, style: S.style }); };
  let pool = [], byId = {}, joining = false, broken = false, last = 0, shown = '', emoN = 0, wantHost = 0;
  const veil = h => { $('veil').innerHTML = h ? `<div class="box" role="dialog" aria-modal="true">${h}</div>` : ''; $('veil').hidden = !h; };

  const App = window.App = {
    S: null, get w() { return this.S && this.S.w; }, get me() { return this.S.me; }, kit(i) { return Kits.get(this.w.seats[i].kit); }, nm(i) { return i === this.me ? 'Ты' : this.w.seats[i].name; }, veil, wide(h) { veil(h); $('veil').querySelector('.box').classList.add('wide'); },
    send(...c) { if (this.S) this.S.send(...c); },
    showSeat(i) { const s = this.w.seats[i], d = this.w.phase === 'draft', q = d ? this.w.draft.seats[i] : s, xi = d ? q.slots : s.xi; veil(`<div class="top"><h2>${esc(s.name)}</h2><button class="x" data-x aria-label="Закрыть">×</button></div><div class="turf small"><div>${UI.pitch(q.formation, xi, this.kit(i), { up: p => s.boost[p.id] || 0 })}</div></div>${q.coach ? CoachUI.strip(q.coach) : ''}${q.bench.length ? `<p><b>Скамейка:</b> ${q.bench.map(p => `${esc(p.short)} ${this.w.ovr(s, p)}`).join(', ')}</p>` : ''}`); },
    info(id) {
      const p = byId[id], k = this.S ? this.kit(this.me) : Kits.get(S.kit), up = this.S && this.w.seats[this.me].boost[id] || 0, n = p.pos === 'GK' ? ['Прыжок', 'Руки', 'Ввод мяча', 'Реакция', 'Скорость', 'Позиция'] : ['Скорость', 'Удар', 'Пас', 'Дриблинг', 'Защита', 'Физика'], L = Looks.look(p), H = { k: '#18141d', d: '#38241a', b: '#6d4526', l: '#d7a64c', r: '#ae5128', g: '#8f8e99', w: '#eadcae' };
      veil(`<div class="top"><h2>${esc(p.name)}</h2><button class="x" data-x aria-label="Закрыть">×</button></div><div class="info">${UI.card(p, k, { up })}<div><b>${[p.pos, ...p.alt].map(q => POS[q] || q).join(', ')}</b><br>${esc(p.legend ? 'Легенда, ' + UI.natn(p.nation) : `${p.tag ? p.tag + ': ' : ''}${p.club}, ${UI.natn(p.nation)}${p.gold ? (p.gold.n > 1 ? `, всего наград: ${p.gold.n}` : '') : `, возраст ${UI.age(p)}`}`)}<dl>${n.map((q, i) => `<dt>${q}</dt><dd class="b" style="--e:${p.face[i]}%;--c:${ecol(p.face[i] - 10)}"></dd><dd>${p.face[i]}</dd>`).join('')}</dl></div></div>${Album.versions(p)}<details id="lk"><summary>Не похож? Поправь портрет</summary><div class="lk"><span>Кожа</span><div>${[1, 2, 3, 4, 5, 6].map(i => `<button data-lk="s:${i}" aria-label="Оттенок ${i}" aria-pressed="${L.s === i}" style="background:${Avatar.SKIN[i][0]}"></button>`).join('')}</div><span>Волосы</span><div>${Looks.COLORS.map(q => `<button data-lk="c:${q}" aria-label="Цвет волос" aria-pressed="${L.c === q}" style="background:${H[q]}"></button>`).join('')}</div><span>Борода</span><div class="tx">${['Нет', 'Щетина', 'Борода', 'Эспаньолка', 'Усы'].map((q, i) => `<button data-lk="b:${i}" aria-pressed="${L.b === i}">${q}</button>`).join('')}</div><span>Причёска</span><div class="hs">${Looks.HAIRS.map((q, i) => `<button data-lk="h:${q}" aria-label="Причёска ${i + 1}" aria-pressed="${L.h === q}"><canvas width="88" height="88" data-hs="${q}"></canvas></button>`).join('')}</div></div></details>`); App.infoId = id;
      for (const c of document.querySelectorAll('[data-hs]')) { const x = c.getContext('2d'); x.translate(44, 52); x.scale(23, 23); Avatar.head(x, { ...L, h: c.dataset.hs }, Avatar.tones(L), false); }
    },
    know(l) { byId = {}; for (const p of l) byId[p.id] = p; },
    tactics() { const upd = () => { const f = () => { if (TacUI.on && App.S) { const z = App.w.seats[App.me]; TacUI.sync({ xi: z.xi, formation: z.formation, plan: z.plan }); TacUI.redraw(); } }; for (const t of App.S.host ? [90, 850] : [500, 1300]) setTimeout(f, t); }, w = this.w, s = w.seats[this.me], f = w.foe(this.me), o = f && w.seats[f.i], vw = () => ({ xi: s.xi, formation: s.formation, plan: s.plan, coach: s.coach }); TacUI.open({ ...vw(), kit: this.kit(this.me), foe: o && { name: o.name, plan: o.plan }, show: this.wide, change: p => App.send('plan', X.enc(p)), formations: f => { App.send('form', f); upd(); }, swap: (a, b) => { App.send('move', a, b); upd(); }, close: () => veil('') }); },
    forms() { const s = this.w.seats[this.me]; veil(`<div class="top"><h2>Схема</h2><button class="x" data-x aria-label="Закрыть">×</button></div>${UI.forms(s.formation, 'pform', { big: 1, sub: f => { const a = f === s.formation ? s.xi : DraftCore.arrange(f, s.xi); return `на месте ${a.filter((p, i) => p && E.fit(p, E.FORMATIONS[f][i][0]) >= .94).length} из 11`; } })}`); },
    bubble(i, t) { const p = document.createElement('p'); p.innerHTML = `<b>${esc(this.nm(i))}</b> ${esc(t)}`; p.style.setProperty('--c', this.kit(i).a); $('emos').append(p); Sound.blip(740, .09, .05); setTimeout(() => p.remove(), 3600); },
    exit(over) { const o = this.S && this.S.online; if (this.S && !over && this.w.phase !== 'over') this.S.save(); if (o) Net.leave(); this.S = null; Play.reset(); Hub.reset(); DraftUI.reset(); TacUI.drop(); veil(''); shown = ''; for (const k of ['draft', 'hub', 'game', 'pen']) $(k).hidden = true; $('home').hidden = false; FX.back = true; FX.tint('#ff2e5f'); Tune.mode('menu'); Sound.mood(0); setup(); },
  };

  // ================= Старт =================
  const opts = (box, list, cur, fn, cls) => { $(box).innerHTML = list.map(([v, h, l]) => `<button data-v="${v}" aria-pressed="${String(v) === String(cur)}" ${l ? `aria-label="${esc(l)}" title="${esc(l)}"` : ''} ${cls ? `class="${cls}"` : ''}>${h}</button>`).join(''); $(box).onclick = e => { const b = e.target.closest('button'); if (b) { fn(b.dataset.v); save(); setup(); } }; };
  // часть FIFA: в комнате решает ведущий
  const lead = () => Net.gid && !Net.lob ? Net.members().find(p => p.lob) : null, curEra = () => { const h = lead(); return Eras.id(h ? h.lob.era : S.era); };
  let eraH = '';
  function eras() {
    const e = curEra(), g = !!Net.gid && !Net.lob; pool = Eras.ready(e) || []; if (!pool.length && !broken) Eras.load(e).then(() => { if (!App.S) setup(); }, () => { broken = true; setup(); setTimeout(() => { broken = false; if (!App.S) setup(); }, 5000); });
    const h = e + g; if (h === eraH) return; eraH = h; $('eras').innerHTML = Eras.ORDER.map(k => { const q = Eras.LIST[k]; return `<button data-era="${k}" aria-pressed="${k === e}" ${g && k !== e ? 'disabled' : ''}><b>${q.n}</b><small>${q.s}</small><span>${q.d}</span></button>`; }).join(''); $('eraN').textContent = g ? 'выбирает ведущий' : '';
  }
  $('eras').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; S.era = b.dataset.era; if (Net.lob) { Net.lob.era = S.era; Net.dirty = true; } save(); setup(); };
  function setup() {
    kits(); $('forms').innerHTML = UI.forms(S.form, 'v'); $('forms').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { S.form = b.dataset.v; save(); setup(); } }; $('tacs').innerHTML = TacUI.styleTiles(null, S.style); $('tacs').onclick = e => { const b = e.target.closest('button'); if (b) { S.style = b.dataset.style; save(); setup(); } }; opts('lvls', Object.entries(LV), S.lvl, v => S.lvl = v); opts('nb', [1, 2, 3, 4, 5].map(i => [i, i]), S.bots, v => S.bots = +v);
    $('tacNote').textContent = X.STYLES[S.style].d; if (document.activeElement !== $('team')) $('team').value = S.team; $('xi').innerHTML = UI.pitch(S.form, null, Kits.get(S.kit)); room(); resumeBtn();
  }
  // форма: в комнате занятую взять нельзя
  let kitH = '', kitMsg = '', kit0 = null;
  const taken = g => { const t = new Map(); if (g) for (const p of Net.others()) if (p.g === g && p.kit) t.set(Kits.get(p.kit).id, String(p.nm || 'Игрок').slice(0, 18)); return t; };
  const spare = t => { const mine = Kits.get(S.kit), u = [...t.keys()].map(Kits.get); return Kits.LIST.filter(k => !t.has(k.id)).map(k => [Math.min(...u.map(z => Kits.far(k, z))) > 60 ? 0 : 1000, Kits.far(k, mine), k]).sort((a, b) => a[0] + a[1] - b[0] - b[1])[0][2]; };
  function swapKit(t) { const old = Kits.get(S.kit), n = spare(t); if (kit0 == null) kit0 = S.kit; kitMsg = `Форму «${old.n}» уже взял игрок «${t.get(old.id)}». Тебе досталась «${n.n}», можешь выбрать другую.`; S.kit = n.id; save(); setup(); }
  // взяли одновременно: остаётся у ведущего, а между гостями у того, чей номер раньше
  function guardKit() { if (!Net.gid || App.S || Net.lob) return; const p = Net.members().find(q => q.kit && Kits.get(q.kit).id === S.kit && (q.lob || q.id < Net.cid)); if (p) swapKit(taken(Net.gid)); }
  function kits() {
    const t = taken(Net.gid), h = S.kit + '|' + kitMsg + '|' + [...t].join(); $('kitN').textContent = Kits.get(S.kit).n; if (h === kitH) return; kitH = h; $('kitMsg').textContent = kitMsg; $('kitMsg').hidden = !kitMsg;
    $('kits').innerHTML = Kits.GROUPS.map(([g, l]) => `<h4>${g}</h4>` + l.map(k => { const w = t.get(k.id), l = w ? `${k.n}, занята: ${w}` : k.n; return `<button data-v="${k.id}" class="kit ${w && k.id !== S.kit ? 'busy' : ''}" aria-pressed="${k.id === S.kit}" aria-label="${esc(l)}" title="${esc(l)}">${Kits.svg(k)}${w && k.id !== S.kit ? `<small>${esc(w)}</small>` : ''}</button>`; }).join('')).join('');
  }
  $('kits').onclick = e => { const b = e.target.closest('button'); if (!b) return; const id = b.dataset.v, w = taken(Net.gid).get(id); if (w && id !== S.kit) { kitMsg = `Форма «${Kits.get(id).n}» занята: её взял игрок «${w}».`; Sound.start(); Sound.blip(200, .12, .06); return kits(); } S.kit = id; kit0 = null; kitMsg = ''; save(); setup(); };
  const online = () => Net.running().find(r => r.mine);
  function resumeBtn() { const j = Store('fortuna-game'), on = online(), ok = pool.length && !Net.gid && (on || j && j.v === 14 && j.cid === Net.cid && (!j.online || Net.state === 'on')); $('old').hidden = !ok; const ot = on ? 'Вернуться в партию с друзьями' : j && j.online ? 'Продолжить партию с друзьями' : 'Продолжить партию'; if ($('old').textContent !== ot) $('old').textContent = ot; }
  // комната
  let roomH = null;
  function room() {
    eras(); const el = { set innerHTML(h) { if (roomH !== h) { roomH = h; $('room').innerHTML = h; } } }, st = Net.state, by = Net.members ? Net.members() : []; const go = $('go'); let gt = 'Играть с ботами', dis = !pool.length;
    if (Net.gid) {
      const host = !!Net.lob, hs = by.find(p => p.lob), n = 1 + by.length, bots = host ? Net.lob.bots : hs ? hs.lob.bots : 0, all = [{ nm: S.team + ' (ты)', kit: S.kit }, ...by.map(p => ({ nm: p.nm, kit: p.kit, h: p.lob }))];
      el.innerHTML = `<div class="mem">${all.map(p => `<div><i class="ks">${Kits.svg(Kits.get(p.kit))}</i><b>${esc(p.nm)}</b>${p.h ? '<small>ведущий</small>' : ''}</div>`).join('')}${Array.from({ length: bots }, () => '<div><i class="ks">?</i><b>Бот</b></div>').join('')}</div>${host ? `<div class="row stp"><span>Добавить ботов</span><button data-bt="-1" ${bots ? '' : 'disabled'} aria-label="Меньше">−</button><em>${bots}</em><button data-bt="1" ${n + bots < 6 ? '' : 'disabled'} aria-label="Больше">+</button></div>` : hs ? '<p>Ведущий начнёт, когда все соберутся.</p>' : '<p>Ведущий вышел. Создай свою комнату.</p>'}<button data-lv>Выйти из комнаты</button>`;
      gt = host ? (n + bots < 2 ? 'Ждём друзей или добавь бота' : `Начать партию: ${n + bots} за столом`) : 'Ждём ведущего'; dis = dis || !host || n + bots < 2;
    } else if (st === 'on') { const rs = Net.rooms(), rn = Net.running().filter(r => !r.mine); el.innerHTML = `${rs.map(r => `<div class="rm"><b>Комната «${esc(r.name)}»</b><span>${Eras.get(r.host.lob.era).n}, игроков: ${r.n}</span><button class="go" data-jn="${esc(r.g)}">Войти</button></div>`).join('')}${rn.map(r => `<p>Партия «${esc(r.name)}» уже идёт, дождись следующей.</p>`).join('')}<button data-cr>Создать комнату</button><p>Пусть друзья откроют эту же страницу на «Вечере игр»: комната появится у них сама. Всего за столом до 6 команд.</p>`; }
    else el.innerHTML = st === 'wait' ? '<p>Подключаюсь к комнате</p>' : '<p>Комната сейчас недоступна. Проверь интернет и обнови страницу. С ботами можно играть и так.</p>';
    $('solo').hidden = !!Net.gid; go.disabled = dis; const tx = pool.length ? gt : broken ? 'База не загрузилась, пробую снова' : 'Загружаю игроков'; if (go.textContent !== tx) go.textContent = tx;
  }
  $('room').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; Sound.start(); if ('cr' in d) { Net.create(); Net.lob.era = S.era; } else if (d.jn) { const t = taken(d.jn); if (t.has(S.kit)) swapKit(t); Net.join(d.jn); } else if ('lv' in d) { Net.leave(); kitMsg = ''; if (kit0 != null) { S.kit = kit0; kit0 = null; save(); } } else if (d.bt) { Net.lob.bots = Math.max(0, Net.lob.bots + +d.bt); Net.dirty = true; } setup(); };
  const today = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
  function table(hum, bots) {
    const seed = Math.floor(Math.random() * 1e9), r = E.rng(seed), mix = a => a.map(x => [r(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]), taken = hum.map(h => h.kit), ks = mix(Kits.LIST.filter(k => !taken.includes(k.id) && hum.every(h => Kits.far(k, Kits.get(h.kit)) > 60))), ns = mix(FOES.filter(n => !hum.some(h => h.name === n)));
    const seats = [...hum, ...Array.from({ length: bots }, (_, i) => ({ cid: '', name: ns[i], kit: (ks[i] || Kits.LIST[i + 9]).id, form: ALLK[Math.floor(r() * ALLK.length)], style: 'balance', bot: true, level: S.lvl }))]; return { seed, era: S.era, today: Eras.get(S.era).day || today(), hp: 3, seats };
  }
  const meSeat = () => ({ cid: Net.cid, name: S.team, kit: S.kit, form: S.form, style: S.style });
  function enter(s) { Album.close(); App.S = s; App.pool = s.pool; byId = {}; for (const p of s.pool) byId[p.id] = p; UI.day = s.cfg.today; Looks.fresh(); Looks.learn(s.pool); Avatar.forget(); $('home').hidden = true; shown = ''; emoN = s.w.n; Play.reset(); Hub.reset(); DraftUI.reset(); Sound.start(); scrollTo(0, 0); last = performance.now(); window.__s = s; }
  $('all').onclick = () => { Sound.start(); Album.open(Kits.get(S.kit)); };
  $('go').onclick = () => {
    Sound.start(); if (!Net.gid) { Store('fortuna-game', null); return enter(new Session(pool, table([meSeat()], S.bots))); } if (!Net.lob) return; const seen = new Set([S.team]), nn = n => { n = String(n || 'Игрок').slice(0, 18); while (seen.has(n)) n += '*'; seen.add(n); return n; };
    const h = Net.members().filter(p => typeof p.id === 'string').sort((a, b) => a.id < b.id ? -1 : 1).slice(0, 5).map(p => ({ cid: p.id, name: nn(p.nm), kit: Kits.get(p.kit).id, form: E.FORMATIONS[p.form] ? p.form : '4-3-3', style: X.STYLES[p.style] ? p.style : 'balance' })), hum = [meSeat(), ...h]; hum.forEach((q, i) => { const o = hum.slice(0, i); if (o.some(z => z.kit === q.kit)) { const f = Kits.LIST.filter(k => !hum.some(z => z.kit === k.id)).sort((a, b) => Math.min(...o.map(z => Kits.far(b, Kits.get(z.kit)))) - Math.min(...o.map(z => Kits.far(a, Kits.get(z.kit)))))[0]; q.kit = f.id; } });
    enter(Net.begin(pool, table(hum, Math.min(Net.lob.bots, 6 - 1 - h.length))));
  };
  function follow(r) {
    const db = Eras.ready(r.h.cfg.era); if (!db) { if (joining) return; joining = true; const end = () => { joining = false; const q = !App.S && Net.running().find(z => z.g === r.g && z.mine); if (q) follow(q); }; Eras.load(r.h.cfg.era).then(end, () => setTimeout(end, 2000)); return; }
    const s = new Session(db, r.h.cfg, { online: true, host: false, term: r.h.t, gid: r.g }); Net.attach(s); enter(s); Net.sync(); }
  $('old').onclick = () => { const on = online(); if (on) return follow(on); const j = Store('fortuna-game'); if (!j) return setup(); const db = Eras.ready(j.cfg.era); if (!db) { if (!joining) { joining = true; Eras.load(j.cfg.era).then(() => { joining = false; if (!App.S) $('old').click(); }, () => { joining = false; }); } return; } if (j.online) { const s = new Session(db, j.cfg, { online: true, host: true, term: j.term + 1, gid: j.gid, log: j.log, n: j.n }); Net.attach(s); return enter(s); } enter(new Session(db, j.cfg, { log: j.log, n: j.n })); };
  $('team').oninput = e => { S.team = e.target.value.trim() || 'Моя команда'; save(); };
  Net.on(() => { if (App.S) return net(); if (Net.gid && pool.length) { const r = Net.running().find(q => q.g === Net.gid && q.mine); if (r) return follow(r); } guardKit(); kits(); room(); resumeBtn(); });

  // ================= Главный цикл =================
  const onStep = (k, w) => { if (w.phase === 'play' && Play.m) k ? Play.post() : Play.pre(); };
  function route(dt, fr) {
    const w = App.w, p = w.phase === 'draft' ? 'draft' : w.phase === 'play' ? 'game' : 'hub', S = App.S; $('late').hidden = !S.catch && !S.ff; if (S.catch || S.ff) { $('late').textContent = S.ff ? `Досчитываю партию: матч ${w.round}` : `Догоняю партию: ${Math.round(w.n / Math.max(1, S.goal) * 100)}%`; if (S.catch) return; }
    const key = p + w.phase + w.round; if (key !== shown) { const m0 = shown; shown = key; for (const k of ['draft', 'hub', 'game']) $(k).hidden = k !== p; TacUI.drop(); veil(''); if (p !== 'game') { Play.reset(); Sound.mood(0); FX.back = true; } if (m0) $('late').hidden = true; }
    if (p === 'draft') DraftUI.draw(dt); else if (p === 'hub') Hub.draw(dt); else Play.draw(dt, fr); for (const e of w.emo) if (e.n > emoN) { emoN = e.n; App.bubble(e.i, Play.TALK[e.k] || ''); }
  }
  function loop(now) { requestAnimationFrame(loop); const real = Math.max(0, (now - last) / 1000); last = now; const s = App.S; if (!s) return; const fr = s.frame(Math.min(real, s.online ? 20 : .25), onStep); route(Math.min(.1, real), fr); }
  // вкладка в фоне: в комнате партия не должна вставать
  setInterval(() => { const n = performance.now(); if (document.hidden && App.S && App.S.online) { const d = (n - last) / 1000; last = n; if (d > 0) App.S.frame(Math.min(20, d), null); } }, 250);
  function net() { const s = App.S; if (!s || !s.online) { $('nets').hidden = true; return; } const t = Net.state !== 'on' ? 'Нет связи с комнатой, жду' : ''; $('nets').textContent = t; $('nets').hidden = !t; }
  setInterval(() => { const s = App.S; if (!s || !s.online) { $('nets').hidden = true; return; } net(); if (Net.state === 'on') { const q = s.stall > 1.2; $('nets').hidden = !q; if (q) $('nets').textContent = 'Жду ведущего'; } }, 500);

  // ================= Окна и общие кнопки =================
  $('veil').addEventListener('click', e => {
    const b = e.target.closest('button'), d = b && b.dataset; if (b && TacUI.on && TacUI.click(b)) return;
    if (!b) { if (e.target !== $('veil') || TacUI.on) return; if (Play.m) { if (!Play.m.waitHalf) Play.dialog(null); return; } return veil(''); }
    if (d.who) return CoachUI.info(+d.who); if (d.ver) return App.info(+d.ver); if (d.lk) { const [k, v] = d.lk.split(':'); Looks.edit(byId[App.infoId], { [k]: /[sb]/.test(k) ? +v : v }); Avatar.forget(); Album.edited(App.infoId); App.info(App.infoId); $('lk').open = true; return; } if (d.pform) { App.send('form', d.pform); return veil(''); } if ('leave' in d) return App.exit(); if (Play.m && Play.dialog(b, d)) return; if ('x' in d) veil('');
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-exit],[data-emo],[data-em]'); if (!b) { $('emo').hidden = true; return; } const d = b.dataset;
    if ('exit' in d) veil(`<h2>Выйти из партии?</h2><p>${App.S.online ? 'За тебя поиграет бот. Вернуться можно с главного экрана, пока партия идёт.' : 'Партия сохранится, продолжишь с главного экрана.'}</p><div class="start in"><button data-x>Остаться</button><button class="go" data-leave>Выйти</button></div>`);
    else if ('emo' in d) { const el = $('emo'); el.innerHTML = Play.TALK.map((t, i) => `<button data-em="${i}">${t}</button>`).join(''); el.hidden = !el.hidden; } else { App.send('emo', +d.em); $('emo').hidden = true; }
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && $('veil').hidden && !$('tacp').hidden) { const x = $('tacp').querySelector('[data-x],[data-tclose]'); if (x) x.click(); return; } if (e.key === 'Escape' && !$('veil').hidden && $('veil').querySelector('[data-x],[data-tclose]')) $('veil').querySelector('[data-x],[data-tclose]').click(); });
  if (window.ResizeObserver) new ResizeObserver(() => requestAnimationFrame(() => Play.resize())).observe($('pitch')); // кнопки появились или исчезли: поле подстраивается
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => Play.resize(), 80); });
  addEventListener('pagehide', () => { if (App.S) App.S.save(); });

  Settings.init();
  const boot = d => {
    if (d && d.S) Object.assign(S, d.S); save(); setup(); Net.init(); Play.init(window.claude); requestAnimationFrame(loop);
  };
  const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ S })); hot && hot.ready ? hot.ready(boot) : boot((hot && hot.data) || {});
}
