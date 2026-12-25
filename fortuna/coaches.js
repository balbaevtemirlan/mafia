// Настоящие тренеры: каждый усиливает свой стиль игры и приносит личную особенность
(function (root) {
  // что даёт родной стиль: m — навыки, f — множители команды (подобраны прогоном матчей, чтобы стили были равны)
  const STYLE = {
    balance: { t: 'Все играют чуть лучше', c: '#cfdcf5', m: { all: 1.012 }, f: {} },
    tiki: { t: 'Точнее пас и дриблинг', c: '#52c0ff', m: { pas: 1.05, lpa: 1.04, dri: 1.04 }, f: {} },
    gegen: { t: 'Чаще отбирают и быстрее бегут', c: '#ff3b63', m: { def: 1.03, pac: 1.03 }, f: { tk: .015 } },
    vertical: { t: 'Острее пас вперёд и удар', c: '#b07bff', m: { pas: 1.04, fin: 1.04, dri: 1.03 }, f: {} },
    wings: { t: 'Опаснее навесы и игра головой', c: '#ffe14d', m: { cro: 1.06, hea: 1.05, pac: 1.02 }, f: {} },
    counter: { t: 'Чаще и быстрее убегают в контратаку', c: '#23f0dc', m: { pac: 1.03, lpa: 1.05, fin: 1.02 }, f: { brk: 1.35 } },
    route: { t: 'Сильнее в воздухе и в борьбе', c: '#ff9d5c', m: { hea: 1.06, phy: 1.05, lpa: 1.05 }, f: {} },
    catenaccio: { t: 'Крепче защита', c: '#5aa9ff', m: { def: 1.04, phy: 1.03 }, f: {} },
    bus: { t: 'Пробить оборону ещё труднее', c: '#9aa7c7', m: { def: 1.03, gk: 1.03 }, f: {} },
    allin: { t: 'Больше опасных ударов', c: '#ff7a2f', m: { fin: 1.04, lng: 1.05 }, f: {} },
  };
  const TUNE = /*TUNE*/{ tiki: .01, gegen: .045, wings: .02, counter: -.01, route: .03, catenaccio: .02, bus: .07, allin: .05 }/*END*/; for (const k in TUNE) { STYLE[k].f.own = Math.exp(TUNE[k]); STYLE[k].f.leak = Math.exp(-TUNE[k]); }
  // личные особенности: работают при любом стиле. on — когда, ev — объявляем ли в матче
  const PERK = {
    late: { t: 'После 75-й минуты команда быстрее и бьёт точнее', on: q => q.min >= 75, m: { pac: 1.07, fin: 1.08, com: 1.06 }, f: { own: 1.5 }, ev: 1 },
    early: { t: 'Первые 25 минут команда сметает соперника', on: q => q.min < 25, m: { all: 1.03 }, f: { own: 1.12 } },
    lead: { t: 'Ведёт в счёте и почти не даёт моментов', on: q => q.diff > 0, m: { def: 1.04 }, f: { leak: .7 }, ev: 1 },
    trail: { t: 'Проигрывает и бросается отыгрываться', on: q => q.diff < 0, m: { fin: 1.05 }, f: { own: 1.4 }, ev: 1 },
    draw: { t: 'При ничьей атакует опаснее', on: q => q.diff === 0, m: {}, f: { own: 1.18 } },
    burn: { t: 'Команда устаёт заметно медленнее', m: {}, f: { burn: .76 } },
    young: { t: 'Игроки до 23 лет играют сильнее', who: p => p.yg, m: { all: 1.055 }, f: {} },
    old: { t: 'Игроки старше 30 играют сильнее', who: p => p.vt, m: { all: 1.04 }, f: {} },
    stars: { t: 'Игроки с рейтингом 87 и выше играют ещё сильнее', who: p => p.ovr >= 87, m: { all: 1.035 }, f: {} },
    gk: { t: 'Вратарь играет надёжнее', m: { gk: 1.05 }, f: {} },
    pens: { t: 'В серии пенальти бьют точнее, а вратарь тащит чаще', on: q => q.pens, m: { pen: 1.18, com: 1.18, gk: 1.15 }, f: {}, ev: 1 },
    air: { t: 'Навесы и угловые опаснее', m: { cro: 1.1, hea: 1.1 }, f: {} },
    pass: { t: 'Пасы доходят чаще', m: { pas: 1.045, lpa: 1.045 }, f: {} },
    press: { t: 'Отбирают мяч чаще', m: {}, f: { tk: .04 } },
    calm: { t: 'Меньше фолов и карточек, крепче защита', m: { def: 1.03 }, f: { foul: .7, yel: .6 } },
    under: { t: 'Против более сильного состава все прибавляют', on: q => q.weak, m: { all: 1.013 }, f: {} },
    cup: { t: 'На последней жизни команда играет сильнее', on: q => q.low, m: { all: 1.015 }, f: {} },
  };
  // имя | фамилия | страна | стиль | особенность | как её зовут | из жизни | кожа волосы причёска борода очки(g) кепка(cap) | одежда цвет
  const ROWS = `
Carlo Ancelotti|Анчелотти|Italy|balance|stars|Доверие звёздам|Пять Лиг чемпионов как тренер|2 g side 0|suit #1c2340
Zinedine Zidane|Зидан|France|balance|cup|Король финалов|Три Лиги чемпионов подряд|3 k bald 1|suit #15161f
Vicente del Bosque|дель Боске|Spain|balance|pass|Спокойный пас|Чемпион мира 2010 и Европы 2012|2 g bald 4|suit #2a3350
Lionel Scaloni|Скалони|Argentina|balance|pens|Нервы из стали|Чемпион мира 2022 после серии пенальти|2 d short 1|track #2f4f86
Joachim Löw|Лёв|Germany|balance|draw|Терпение мастера|Чемпион мира 2014|2 k curtain 0|roll #1a1a24
Pep Guardiola|Гвардиола|Spain|tiki|pass|Позиционная игра|Требл с «Барселоной» и «Манчестер Сити»|2 g bald 1|roll #3a3d49
Johan Cruyff|Кройф|Holland|tiki|draw|Тотальный футбол|Создал «команду мечты» в «Барселоне»|1 g wavy 0|suit #7a5b34
Luis Enrique|Луис Энрике|Spain|tiki|young|Вера в молодых|Лига чемпионов с «Барселоной» и ПСЖ|2 k short 1|track #22252e
Xavi Hernández|Хави|Spain|tiki|calm|Мяч у нас|Чемпион Испании 2023 с «Барселоной»|2 k short 1|suit #1d1d29
Mikel Arteta|Артета|Spain|tiki|air|Мастер стандартов|Сделал угловые главным оружием «Арсенала»|2 k side 0|roll #17171f
Luis Aragonés|Арагонес|Spain|tiki|old|Мудрость|Чемпион Европы 2008|2 w side 0 g|track #a3182b
Jürgen Klopp|Клопп|Germany|gegen|trail|Монстры духа|Отыграл 0:3 у «Барселоны» в 2019-м|1 b short 2 g cap|track #14161c
Ralf Rangnick|Рангник|Germany|gegen|young|Школа прессинга|Его называют крёстным отцом гегенпрессинга|1 g short 0 g|suit #20222c
Hansi Flick|Флик|Germany|gegen|early|С первой секунды|Требл 2020 года и 8:2 в четвертьфинале|1 g side 0|roll #23262f
Marcelo Bielsa|Бьелса|Argentina|gegen|burn|Беги, пока можешь|Учитель целого поколения тренеров|2 g side 0 g|track #5b6170
Arrigo Sacchi|Сакки|Italy|gegen|press|Одиннадцать как один|Два Кубка чемпионов подряд с «Миланом»|2 g bald 0 g|suit #33406b
Valeriy Lobanovskyi|Лобановский|Ukraine|gegen|burn|Нагрузки|Дважды взял Кубок кубков с киевским «Динамо»|1 l side 0|suit #3a3a46
Thomas Tuchel|Тухель|Germany|vertical|lead|Замок в финале|Лига чемпионов 2021 с «Челси»|1 l short 1|track #1e2330
Julian Nagelsmann|Нагельсманн|Germany|vertical|young|Ровесник игроков|Возглавил клуб бундеслиги в 28 лет|1 b side 1|suit #4a4038
Roberto De Zerbi|Де Дзерби|Italy|vertical|pass|Выход из-под прессинга|Вывел «Брайтон» в еврокубки впервые в истории|2 d short 1|track #1a1c22
Luciano Spalletti|Спаллетти|Italy|vertical|draw|Дерзость|Чемпион Италии 2023 с «Наполи»|2 k bald 1|track #1d3c66
Arsène Wenger|Венгер|France|vertical|calm|Непобедимые|Сезон без единого поражения в АПЛ|1 g side 0|suit #7a1626
Arne Slot|Слот|Holland|vertical|burn|Холодная голова|Чемпион Англии 2025 в первый же сезон|1 b bald 1|roll #2a2c33
Alex Ferguson|Фергюсон|Scotland|wings|late|Ферги-тайм|Два гола в добавленное время финала 1999 года|1 w side 0|suit #1b1b26
Louis van Gaal|ван Гал|Holland|wings|young|Смелые дебюты|Лига чемпионов 1995 с юным «Аяксом»|1 g short 0|suit #26304a
Antonio Conte|Конте|Italy|wings|burn|Страдать и бежать|Чемпион с «Ювентусом», «Челси», «Интером» и «Наполи»|2 d side 0|suit #14141d
Jupp Heynckes|Хайнкес|Germany|wings|old|Последний танец|Требл с «Баварией» в 2013-м|1 g side 0|suit #6b1524
Guus Hiddink|Хиддинк|Holland|wings|under|Чудо-команда|Полуфинал чемпионата мира 2002 с Южной Кореей|1 g side 4|suit #2f2f3b
José Mourinho|Моуринью|Portugal|counter|lead|Матч закрыт|Требл с «Интером» в 2010-м|2 g short 1|suit #2b2e3a
Claudio Ranieri|Раньери|Italy|counter|under|Дилли-динг|Чемпион Англии 2016 с «Лестером»|2 g side 0 g|suit #1f3a7a
Unai Emery|Эмери|Spain|counter|cup|Кубковый человек|Четыре Лиги Европы|2 k quiff 0|suit #26222e
Didier Deschamps|Дешам|France|counter|calm|Без лишнего риска|Чемпион мира и как игрок, и как тренер|2 g short 0|suit #1a2247
Ottmar Hitzfeld|Хитцфельд|Germany|counter|pens|Финал 2001 года|Лига чемпионов с двумя разными клубами|1 g side 0|suit #4a4f5e
Fernando Santos|Фернанду Сантуш|Portugal|counter|draw|Ничья устраивает|Чемпион Европы 2016|2 g side 0 g|suit #23232e
Sam Allardyce|Эллардайс|England|route|air|Биг Сэм|Много лет спасал клубы АПЛ от вылета|1 g short 0|suit #22283a
Tony Pulis|Пьюлис|Wales|route|calm|Железный порядок|При нём «Сток» боялись из-за дальних аутов|1 g short 0 cap|track #20222a
Sean Dyche|Дайч|England|route|gk|Бернли-стиль|Вывел скромный «Бернли» в еврокубки|1 r buzz 3|suit #1c1c26
Jack Charlton|Джек Чарльтон|England|route|under|Ирландская сказка|Четвертьфинал чемпионата мира 1990 с Ирландией|1 g bald 0 cap|track #1c6b3a
Diego Simeone|Симеоне|Argentina|catenaccio|lead|Чолизм|Дважды прервал власть «Барсы» и «Реала»|2 k side 1|suit #0e0e14
Helenio Herrera|Эленио Эррера|Argentina|catenaccio|press|Дисциплина|Два Кубка чемпионов с «Интером»|2 k side 0|suit #1d2a4d
Giovanni Trapattoni|Трапаттони|Italy|catenaccio|gk|Старая школа|Чемпион Италии, Германии, Португалии и Австрии|2 g side 0|suit #2d3550
Marcello Lippi|Липпи|Italy|catenaccio|pens|Берлинская ночь|Чемпион мира 2006 после серии пенальти|2 w side 0 g|suit #1b2a55
Fabio Capello|Капелло|Italy|catenaccio|old|Железный сержант|Разгромил «Барселону» 4:0 в финале 1994 года|2 g side 0 g|suit #23252f
Massimiliano Allegri|Аллегри|Italy|catenaccio|draw|Победа на полноса|Пять чемпионств подряд с «Ювентусом»|2 g short 0|suit #101018
Otto Rehhagel|Рехагель|Germany|bus|air|Греческое чудо|Чемпион Европы 2004 с Грецией|1 g side 0|track #1f4aa0
Rafael Benítez|Бенитес|Spain|bus|trail|Стамбул|Отыграл 0:3 в финале 2005 года|2 k short 3 g|suit #23232e
Héctor Cúper|Купер|Argentina|bus|gk|Стена|Два финала Лиги чемпионов с «Валенсией»|2 g side 0|suit #2a2a35
Roy Hodgson|Ходжсон|England|bus|calm|Две линии по четыре|Финал Лиги Европы с «Фулхэмом»|1 w side 0|suit #30384e
Gian Piero Gasperini|Гасперини|Italy|allin|press|Игрок в игрока|Лига Европы 2024 с «Аталантой»|2 g side 0|track #16233f
Zdeněk Zeman|Земан|Czech Republic|allin|early|Только вперёд|Его «Фоджа» забивала всем подряд|1 g wavy 0|track #3c3c48
Ange Postecoglou|Постекоглу|Australia|allin|trail|Ни шагу назад|Лига Европы 2025 с «Тоттенхэмом»|2 g short 2|suit #1a1e2e
Kevin Keegan|Киган|England|allin|stars|Развлекатели|Его «Ньюкасл» чуть не взял титул одной атакой|1 g wavy 0|suit #20202b
Telê Santana|Теле Сантана|Brazil|allin|draw|Красота важнее|Сборная Бразилии 1982 года|3 k side 0|track #1c8a4b`;
  const LIST = ROWS.trim().split('\n').map((l, i) => {
    const [name, short, nation, style, perk, title, life, look, wear] = l.split('|'), [s, c, h, b, ...x] = look.split(' '), [w, a] = wear.split(' ');
    return { id: 990001 + i, name, short, nation, style, perk, title, life, coach: true, pos: 'ST', kit: { id: 'co' + w + a, a, b: ['#c41f4c', '#2f6bff', '#d9a520', '#5a3bd0', '#16a37a'][i % 5], wear: w }, look: { s: +s, c, h, b: +b, x: x.includes('cap') ? 'cap' : '', g: x.includes('g') ? 1 : 0, f: i % 3, e: +s < 2 && i % 2 ? 1 : 0 } };
  }), BY = new Map(LIST.map(c => [c.id, c]));
  // стиль считается родным, пока тренер не перекроил его больше чем на четыре настройки
  function on(plan, c, TX) { if (!plan || !c || plan.style !== c.style) return false; const o = { ...TX.BASE, ...TX.STYLES[c.style].o }; let n = 0; for (const k in o) if (plan.o[k] !== o[k]) n++; return n <= 4; }
  const api = { LIST, BY, STYLE, PERK, on }; if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Coaches = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
