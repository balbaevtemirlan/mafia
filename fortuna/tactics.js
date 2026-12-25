// Тактика: стили, тонкие настройки, роли игроков, указания по ходу матча.
// compile(plan) превращает план тренера в числа, которые понимает движок.
(function (root) {
  const DM = typeof module !== 'undefined' && module.exports ? require('./dm.js') : root.DM;
  // ---------- Настройки: [ключ, название, варианты, подсказка] ----------
  const OPTS = {
    mood: { g: 'Общее', n: 'Настрой', v: ['Оборона', 'Осторожно', 'Баланс', 'Атака', 'Навал'], h: 'Сколько людей идёт вперёд. Чем смелее, тем больше моментов у обоих.' },
    tempo: { g: 'С мячом', n: 'Темп', v: ['Медленный', 'Спокойный', 'Обычный', 'Быстрый', 'Бешеный'], h: 'Быстро играть опаснее, но пас чаще идёт в брак и силы уходят.' },
    pass: { g: 'С мячом', n: 'Пас', v: ['Короткий', 'Смешанный', 'Длинный'], h: 'Короткому нужны техничные игроки, длинному нужны рослые и быстрые впереди.' },
    width: { g: 'С мячом', n: 'Ширина атаки', v: ['Узко', 'Обычно', 'Широко'], h: 'Широко растягивает защиту, узко держит много людей у мяча.' },
    side: { g: 'С мячом', n: 'Куда идём', v: ['Слева', 'Везде', 'По центру', 'Справа'], h: 'Направляй атаки туда, где у тебя сильный игрок или у соперника слабый.' },
    cross: { g: 'С мячом', n: 'Навесы', v: ['Редко', 'Обычно', 'Часто'], h: 'Имеют смысл, если в штрафной есть кому играть головой.' },
    shots: { g: 'С мячом', n: 'Удары', v: ['До верного', 'Обычно', 'Издали'], h: 'Бить чаще или выводить на стопроцентный момент.' },
    line: { g: 'Без мяча', n: 'Линия обороны', v: ['У своих ворот', 'Низко', 'Средне', 'Высоко', 'Очень высоко'], h: 'Высокая линия душит соперника, но за спиной остаётся место.' },
    press: { g: 'Без мяча', n: 'Прессинг', v: ['Ждём', 'Слабый', 'Средний', 'Сильный', 'Удушение'], h: 'Сильный прессинг отнимает мяч высоко и съедает выносливость.' },
    dwidth: { g: 'Без мяча', n: 'Плотность', v: ['Закрыть центр', 'Обычно', 'Закрыть фланги'], h: 'Центр меньше пропускает издали и в касание, фланги гасят навесы.' },
    tackle: { g: 'Без мяча', n: 'Отбор', v: ['Аккуратно', 'Обычно', 'Жёстко'], h: 'Жёстко отбирают чаще, но растут фолы, карточки и пенальти.' },
    win: { g: 'Переходы', n: 'Отобрали мяч', v: ['Придержать', 'По ситуации', 'Контратака'], h: 'Контратака ловит раскрытых соперников, пауза даёт отдышаться.' },
    lose: { g: 'Переходы', n: 'Потеряли мяч', v: ['Откат назад', 'По ситуации', 'Сразу прессинг'], h: 'Накрыть сразу или быстро вернуться в строй.' },
  };
  const BASE = { mood: 2, tempo: 2, pass: 1, width: 1, side: 1, cross: 1, shots: 1, line: 2, press: 2, dwidth: 1, tackle: 1, win: 1, lose: 1 };

  // ---------- Стили: готовые наборы. need — какие навыки решают, по группам игроков ----------
  const STYLES = {
    balance: { n: 'Баланс', d: 'Без перекосов. Хорошая точка старта.', o: {}, need: [] },
    tiki: { n: 'Тики-така', d: 'Короткий пас, терпение, отбор сразу после потери.', o: { tempo: 1, pass: 0, width: 1, cross: 0, shots: 0, line: 3, press: 3, win: 0, lose: 2 }, need: [['mid', 'pas'], ['mid', 'dri'], ['def', 'pas']] },
    gegen: { n: 'Гегенпресс', d: 'Душим соперника у его ворот. Нужны лёгкие и скамейка.', o: { mood: 3, tempo: 4, line: 3, press: 4, win: 2, lose: 2 }, need: [['all', 'sta'], ['att', 'pac'], ['mid', 'phy']] },
    vertical: { n: 'Вертикаль', d: 'Быстро через центр, в касание и вперёд.', o: { mood: 3, tempo: 3, pass: 0, width: 0, side: 2, cross: 0, line: 3, press: 3 }, need: [['mid', 'pas'], ['att', 'dri'], ['att', 'fin']] },
    wings: { n: 'Игра флангами', d: 'Широко, проходы по краям, навесы в штрафную.', o: { mood: 3, width: 2, cross: 2, tempo: 3 }, need: [['wide', 'cro'], ['wide', 'pac'], ['st', 'hea']] },
    counter: { n: 'Контратака', d: 'Отдаём мяч, ждём ошибку и убегаем.', o: { mood: 1, tempo: 4, pass: 2, line: 1, press: 1, win: 2, lose: 0 }, need: [['att', 'pac'], ['att', 'fin'], ['mid', 'lpa']] },
    route: { n: 'Длинный мяч', d: 'Заброс на рослого форварда и борьба за подбор.', o: { tempo: 3, pass: 2, cross: 2, line: 1, shots: 2, tackle: 2 }, need: [['st', 'hea'], ['st', 'phy'], ['def', 'lpa']] },
    catenaccio: { n: 'Катеначчо', d: 'Плотная оборона и редкие острые выпады.', o: { mood: 1, line: 1, press: 2, dwidth: 0, tackle: 2, win: 2, lose: 0, shots: 0 }, need: [['def', 'def'], ['def', 'phy'], ['att', 'pac']] },
    bus: { n: 'Автобус', d: 'Все у своих ворот. Удержать счёт любой ценой.', o: { mood: 0, tempo: 0, line: 0, press: 0, dwidth: 0, win: 0, lose: 0, cross: 0 }, need: [['def', 'def'], ['gk', 'gk'], ['def', 'hea']] },
    allin: { n: 'Навал', d: 'Все вперёд. Или забьём, или пропустим.', o: { mood: 4, tempo: 4, width: 2, cross: 2, shots: 2, line: 4, press: 3 }, need: [['att', 'fin'], ['mid', 'lng'], ['wide', 'cro']] },
  };
  // ---------- Быстрые указания поверх плана ----------
  const ORDERS = {
    attack: { n: 'Вперёд!', o: { mood: 4, tempo: 3, line: 3 } }, press: { n: 'Прессинг', o: { press: 4, line: 3, lose: 2 } },
    hold: { n: 'Катать мяч', o: { tempo: 0, pass: 0, shots: 0, win: 0, mood: 1 } }, counter: { n: 'Контратака', o: { mood: 1, line: 1, tempo: 4, pass: 2, win: 2, lose: 0 } }, bus: { n: 'Автобус', o: { mood: 0, line: 0, press: 0, dwidth: 0, lose: 0, win: 0 } },
  };

  // ---------- Роли. ox/dx — сдвиг вперёд с мячом и без, oy — к бровке, остальное множители ----------
  const R = (n, d, keys, m) => Object.assign({ n, d, keys, ox: 0, dx: 0, oy: 0, sh: 1, cr: 1, db: 1, at: 0, tk: 1, en: 1, run: 0, lp: 0, foul: 1 }, m);
  const ROLES = {
    GK: { gk: R('Вратарь', 'Держит линию ворот', ['gk'], {}), sweeper: R('Чистильщик', 'Выходит далеко, гасит забросы за спину', ['pac', 'gk'], { ox: 7, dx: 5 }), builder: R('Играющий вратарь', 'Начинает атаки точным вводом', ['pas', 'lpa'], { ox: 3, at: .5, lp: .4 }) },
    CB: { stay: R('Защитник', 'Надёжно и без риска', ['def', 'hea'], { db: .7 }), stopper: R('Стоппер', 'Выдвигается и встречает рано', ['phy', 'def', 'agg'], { dx: 4, tk: 1.35, foul: 1.2 }), libero: R('Играющий защитник', 'Выносит мяч и режет линии пасом', ['pas', 'dri', 'lpa'], { ox: 6, at: .3, lp: .35, db: 1.3 }) },
    FB: { back: R('Крайний защитник', 'Сначала оборона, потом фланг', ['def', 'phy'], { dx: -1 }), wing: R('Латераль', 'Бегает всю бровку и навешивает', ['cro', 'pac', 'sta'], { ox: 15, oy: 2, cr: 1.4, en: 1.12, run: .2 }), inverted: R('Инвертированный', 'Смещается в центр и помогает с пасом', ['pas', 'dri'], { ox: 9, oy: -13, at: .25, cr: .5 }) },
    CDM: { anchor: R('Опорник', 'Щит перед защитой', ['def', 'phy'], { dx: -2, ox: -3, db: .7 }), hunter: R('Разрушитель', 'Охотится за мячом по всему центру', ['agg', 'def', 'sta'], { dx: 4, tk: 1.4, en: 1.1, foul: 1.25 }), regista: R('Дирижёр', 'Вся игра идёт через него', ['pas', 'lpa', 'com'], { at: .7, lp: .35, tk: .85 }) },
    CM: { b2b: R('Бокс-ту-бокс', 'Успевает в обе штрафные', ['sta', 'phy', 'pas'], { ox: 5, en: 1.12, run: .15 }), maestro: R('Плеймейкер', 'Просит мяч и ищет передачу', ['pas', 'dri', 'com'], { at: .6, lp: .25, tk: .85 }), runner: R('Атакующий хавбек', 'Врывается в штрафную без мяча', ['fin', 'lng', 'dri'], { ox: 12, sh: 1.2, run: .3, dx: 2 }), holder: R('Сдерживающий', 'Остаётся и страхует', ['def', 'phy'], { ox: -6, dx: -3, tk: 1.15 }) },
    CAM: { ten: R('Десятка', 'Последний пас между линиями', ['pas', 'dri', 'com'], { at: .6, ox: -2 }), shadow: R('Теневой форвард', 'Открывается за спину как нападающий', ['fin', 'pac'], { ox: 9, sh: 1.25, run: .35 }), artist: R('Свободный художник', 'Берёт мяч и идёт в обводку', ['dri', 'lng'], { db: 1.6, sh: 1.1, at: .3 }) },
    WM: { winger: R('Вингер', 'Держит бровку, обыгрывает и подаёт', ['pac', 'cro', 'dri'], { oy: 4, cr: 1.5, db: 1.3 }), inside: R('Инсайд', 'Режет в центр под удар', ['fin', 'dri', 'lng'], { oy: -10, ox: 5, sh: 1.3, cr: .4, run: .2 }), creator: R('Фланговый плеймейкер', 'Смещается и раздаёт', ['pas', 'dri'], { oy: -7, at: .5, ox: -3 }), worker: R('Трудяга', 'Помогает защите на всём фланге', ['sta', 'def', 'phy'], { dx: -8, ox: -3, tk: 1.25, en: 1.05 }) },
    ST: { poacher: R('Забивной', 'Живёт в штрафной, ждёт момент', ['fin', 'com'], { ox: 5, sh: 1.25, run: .3, db: .7 }), target: R('Столб', 'Принимает длинный мяч, играет головой', ['hea', 'phy'], { at: .3, ox: 1, db: .8 }), false9: R('Ложная девятка', 'Опускается и создаёт', ['pas', 'dri'], { ox: -13, at: .5 }), hunter9: R('Прессингующий', 'Первым накрывает защитников', ['sta', 'agg', 'pac'], { dx: 6, tk: 1.4, en: 1.12 }) },
  };
  const GROUP = { GK: 'GK', CB: 'CB', LB: 'FB', RB: 'FB', CDM: 'CDM', CM: 'CM', CAM: 'CAM', LM: 'WM', RM: 'WM', LW: 'WM', RW: 'WM', ST: 'ST' };
  const rolesFor = ro => ROLES[GROUP[ro]];
  // насколько роль ложится на навыки игрока: 0.95..1.05
  function roleFit(p, ro, id) { const k = rolesFor(ro)[id].keys, a = k.reduce((s, q) => s + p[q], 0) / k.length; return Math.max(.95, Math.min(1.05, 1 + (a - p.ovr + 2) / 190)); }
  function bestRole(p, ro) { let b = null; for (const id in rolesFor(ro)) { const f = roleFit(p, ro, id); if (!b || f > b[1] + .0001) b = [id, f]; } return b[0]; }

  // Поправки качества моментов: подобраны прогоном тысяч матчей, чтобы ни один вариант не был выигрышным сам по себе
  const ADJ = /*ADJ*/{"mood":[[0.33,0.154,-0.021,-0.163,-0.299],[-0.77,-0.358,0.051,0.381,0.697]],"tempo":[[-0.033,-0.035,-0.005,0.022,0.05],[0.077,0.081,0.01,-0.051,-0.117]],"pass":[[-0.055,0.0,0.054],[0.127,-0.001,-0.126]],"width":[[-0.044,0.009,0.035],[0.103,-0.021,-0.082]],"side":[[0.012,-0.007,-0.023,0.019],[-0.028,0.018,0.055,-0.044]],"cross":[[0.003,-0.009,0.007],[-0.007,0.022,-0.015]],"shots":[[0.005,0.005,-0.009],[-0.01,-0.012,0.022]],"line":[[0.248,0.135,0.025,-0.134,-0.275],[-0.579,-0.316,-0.057,0.312,0.64]],"press":[[-0.027,-0.019,0.007,-0.012,0.05],[0.062,0.043,-0.016,0.027,-0.115]],"dwidth":[[-0.083,0.004,0.079],[0.194,-0.009,-0.184]],"tackle":[[0.047,-0.006,-0.041],[-0.109,0.015,0.095]],"win":[[0.02,0.024,-0.044],[-0.048,-0.056,0.104]],"lose":[[-0.025,0.017,0.008],[0.058,-0.039,-0.018]]}/*END*/;
  const adj = (k, i, s) => (ADJ[k] && ADJ[k][s][i]) || 0;

  // sp — назначенные бьющие по id игрока: pen пенальти, fk штрафные, cor угловые. Пусто — решает помощник
  function make(style, over, roles, sp) { return { style, o: { ...BASE, ...STYLES[style].o, ...(over || {}) }, roles: roles || {}, sp: sp || {} }; }
  function compile(plan, order) {
    const o = order ? { ...plan.o, ...ORDERS[order].o } : plan.o, m = o.mood - 2, t = o.tempo - 2, l = o.line - 2, p = o.press - 2; let a = 0, b = 0; for (const k in OPTS) { a += adj(k, o[k], 0); b += adj(k, o[k], 1); }
    // смелость сразу и в настрое, и в линии стоит дороже, терпеливый короткий пас награждается
    const z = (.12 * m + .08 * l - (o.pass === 0 && o.tempo < 2 ? .12 : 0) + .09 * Math.max(0, m) * Math.max(0, l) - (o.win === 2 && l < 0 && o.pass === 2 ? .15 : 0)) / 1.1; a -= .4 * z; b += .6 * z;
    return {
      o, own: DM.exp(a), open: DM.exp(b), line: 1.6 * m + 2.6 * l, fwd: 1 + .12 * m + [-.12, 0, .16][o.pass], len: 2 * m, tempo: 1 + .075 * t, safe: -.009 * t + [.022, 0, -.012][o.pass] + [.012, 0, 0][o.win],
      e: (1 + .03 * t + .015 * m) * [.88, .94, 1, 1.11, 1.24][o.press] * [.95, 1, 1.05][o.lose], press: 13 + (p > 0 ? 6.5 : 2.5) * p, n: p > 0 ? 2 : 1, n2: [0, 0, 0, .55, 1][o.press], shoot: (1 + .06 * m) * [.74, 1, 1.3][o.shots], wid: [.8, .93, 1.02][o.width], dwid: [.58, .68, .79][o.dwidth], dist: [-.13, 0, .15][o.pass],
      side: [-1, 0, 0, 1][o.side], mid: o.side === 2 ? 1 : 0, cross: [.2, .42, .66][o.cross], cdef: [.045, 0, -.045][o.dwidth], qdef: [.93, 1, 1.07][o.dwidth], tk: [-.04, 0, .045][o.tackle], foul: [.6, 1, 1.55][o.tackle], bp: [.06, .16, .44][o.win], cp: o.lose === 2, drop: o.lose === 0 ? .72 : 1,
    };
  }
  // подходит ли стиль составу: 0..100. xi — [{p, role}]
  const PARTS = { all: () => true, gk: r => r === 'GK', def: r => ['CB', 'LB', 'RB'].includes(r), mid: r => ['CDM', 'CM', 'CAM'].includes(r), wide: r => ['LB', 'RB', 'LM', 'RM', 'LW', 'RW'].includes(r), att: r => ['ST', 'LW', 'RW', 'CAM', 'LM', 'RM'].includes(r), st: r => r === 'ST' };
  const NORM = { pas: 76, dri: 76, sta: 77, pac: 78, phy: 74, fin: 75, cro: 74, hea: 74, lpa: 72, def: 79, gk: 82, lng: 72 };
  function suit(xi, style) { const n = STYLES[style].need; if (!n.length) return 70; let s = 0; for (const [g, k] of n) { let a = xi.filter(q => q.p && PARTS[g](q.role)); if (g === 'st' && !a.length) a = xi.filter(q => q.p && q.role === 'CAM'); s += a.length ? a.reduce((v, q) => v + q.p[k], 0) / a.length - NORM[k] : -8; } return Math.max(20, Math.min(99, Math.round(66 + s / n.length * 4))); }
  function bestStyle(xi, r) { const a = Object.keys(STYLES).filter(k => !['bus', 'allin'].includes(k)).map(k => [suit(xi, k) + r() * 14, k]).sort((x, y) => y[0] - x[0]); return a[0][1]; }

  // короткая запись плана для пересылки по сети
  const SPK = ['pen', 'fk', 'cor'], KEYS = Object.keys(OPTS), enc = p => `${p.style}|${KEYS.map(k => p.o[k]).join('')}|${Object.entries(p.roles).map(q => q.join(':')).join(',')}${p.sp && SPK.some(k => p.sp[k]) ? '|' + SPK.map(k => p.sp[k] || '').join('.') : ''}`;
  function dec(s) { const [st, o, ro, sp] = String(s).split('|'); if (!STYLES[st]) return make('balance'); const p = make(st); KEYS.forEach((k, i) => { const v = +(o || '')[i]; if (OPTS[k].v[v]) p.o[k] = v; }); for (const q of (ro || '').split(',')) { const [k, v] = q.split(':'); if (v) p.roles[k] = v; } (sp || '').split('.').forEach((v, i) => { if (SPK[i] && +v) p.sp[SPK[i]] = +v; }); return p; }

  const api = { enc, dec, OPTS, BASE, STYLES, ORDERS, ROLES, GROUP, rolesFor, roleFit, bestRole, make, compile, suit, bestStyle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Tactics = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
