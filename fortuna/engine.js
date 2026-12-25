// Движок матча. Без графики: одинаково работает в браузере и в Node.
// Поле 105 x 68 м. Команда 0 атакует вправо (+x), команда 1 — влево.
// Один тайм = 120 секунд живого времени = 45 минут матча.
(function (root) {
  const TX = typeof module !== 'undefined' && module.exports ? require('./tactics.js') : root.Tactics;
  const DM = typeof module !== 'undefined' && module.exports ? require('./dm.js') : root.DM;
  const DK = typeof module !== 'undefined' && module.exports ? require('./deck.js') : root.Deck, CO = typeof module !== 'undefined' && module.exports ? require('./coaches.js') : root.Coaches;
  const L = 105, W = 68, DT = 1 / 20;
  const SOT = 40, INJ = 60, HURT = 2.4; // минута на замену травмированного, до неё — сама травма
  const HALF = 120, EXTRA = 60;

  // ---------- Схемы: [роль, глубина 0..1, ширина 0..1] ----------
  const FORMATIONS = {
    '4-3-3': [['GK', 0, .5], ['LB', .1, .1], ['CB', 0, .36], ['CB', 0, .64], ['RB', .1, .9], ['CM', .45, .26], ['CDM', .3, .5], ['CM', .45, .74], ['LW', .9, .12], ['ST', 1, .5], ['RW', .9, .88]],
    '4-3-3 с ЦАП': [['GK', 0, .5], ['LB', .1, .1], ['CB', 0, .36], ['CB', 0, .64], ['RB', .1, .9], ['CM', .4, .3], ['CM', .4, .7], ['CAM', .66, .5], ['LW', .9, .12], ['ST', 1, .5], ['RW', .9, .88]],
    '4-3-3 в линию': [['GK', 0, .5], ['LB', .1, .1], ['CB', 0, .36], ['CB', 0, .64], ['RB', .1, .9], ['CM', .42, .26], ['CM', .4, .5], ['CM', .42, .74], ['LW', .9, .12], ['ST', 1, .5], ['RW', .9, .88]],
    '4-3-3 два ЦОП': [['GK', 0, .5], ['LB', .1, .1], ['CB', 0, .36], ['CB', 0, .64], ['RB', .1, .9], ['CDM', .29, .34], ['CM', .48, .5], ['CDM', .29, .66], ['LW', .9, .12], ['ST', 1, .5], ['RW', .9, .88]],
    '4-3-3 ложная 9': [['GK', 0, .5], ['LB', .1, .1], ['CB', 0, .36], ['CB', 0, .64], ['RB', .1, .9], ['CM', .45, .26], ['CDM', .3, .5], ['CM', .45, .74], ['LW', .92, .14], ['CAM', .8, .5], ['RW', .92, .86]],
    '4-4-2': [['GK', 0, .5], ['LB', .08, .1], ['CB', 0, .36], ['CB', 0, .64], ['RB', .08, .9], ['LM', .55, .1], ['CM', .4, .37], ['CM', .4, .63], ['RM', .55, .9], ['ST', 1, .38], ['ST', 1, .62]],
    '4-4-2 два ЦОП': [['GK', 0, .5], ['LB', .1, .1], ['CB', 0, .36], ['CB', 0, .64], ['RB', .1, .9], ['LM', .55, .1], ['CDM', .31, .37], ['CDM', .31, .63], ['RM', .55, .9], ['ST', 1, .38], ['ST', 1, .62]],
    '4-4-1-1': [['GK', 0, .5], ['LB', .1, .1], ['CB', 0, .36], ['CB', 0, .64], ['RB', .1, .9], ['LM', .55, .1], ['CM', .4, .37], ['CM', .4, .63], ['RM', .55, .9], ['CAM', .78, .5], ['ST', 1, .5]],
    '4-2-3-1': [['GK', 0, .5], ['LB', .1, .1], ['CB', 0, .36], ['CB', 0, .64], ['RB', .1, .9], ['CDM', .3, .36], ['CDM', .3, .64], ['LM', .72, .12], ['CAM', .68, .5], ['RM', .72, .88], ['ST', 1, .5]],
    '4-2-3-1 узкая': [['GK', 0, .5], ['LB', .1, .1], ['CB', 0, .36], ['CB', 0, .64], ['RB', .1, .9], ['CDM', .3, .36], ['CDM', .3, .64], ['CAM', .7, .26], ['CAM', .68, .5], ['CAM', .7, .74], ['ST', 1, .5]],
    '4-2-2-2': [['GK', 0, .5], ['LB', .1, .1], ['CB', 0, .36], ['CB', 0, .64], ['RB', .1, .9], ['CDM', .3, .36], ['CDM', .3, .64], ['CAM', .68, .22], ['CAM', .68, .78], ['ST', 1, .38], ['ST', 1, .62]],
    '4-2-1-3': [['GK', 0, .5], ['LB', .1, .1], ['CB', 0, .36], ['CB', 0, .64], ['RB', .1, .9], ['CDM', .31, .35], ['CDM', .31, .65], ['CAM', .64, .5], ['LW', .9, .12], ['ST', 1, .5], ['RW', .9, .88]],
    '4-2-4': [['GK', 0, .5], ['LB', .1, .1], ['CB', 0, .36], ['CB', 0, .64], ['RB', .1, .9], ['CM', .36, .37], ['CM', .36, .63], ['LW', .88, .1], ['ST', 1, .38], ['ST', 1, .62], ['RW', .88, .9]],
    '4-1-4-1': [['GK', 0, .5], ['LB', .1, .1], ['CB', 0, .36], ['CB', 0, .64], ['RB', .1, .9], ['CDM', .26, .5], ['LM', .62, .1], ['CM', .5, .37], ['CM', .5, .63], ['RM', .62, .9], ['ST', 1, .5]],
    '4-1-3-2': [['GK', 0, .5], ['LB', .1, .1], ['CB', 0, .36], ['CB', 0, .64], ['RB', .1, .9], ['CDM', .27, .5], ['LM', .58, .1], ['CM', .54, .5], ['RM', .58, .9], ['ST', 1, .38], ['ST', 1, .62]],
    '4-1-2-1-2': [['GK', 0, .5], ['LB', .14, .09], ['CB', 0, .36], ['CB', 0, .64], ['RB', .14, .91], ['CDM', .26, .5], ['CM', .46, .27], ['CM', .46, .73], ['CAM', .7, .5], ['ST', 1, .37], ['ST', 1, .63]],
    '4-1-2-1-2 широкая': [['GK', 0, .5], ['LB', .1, .1], ['CB', 0, .36], ['CB', 0, .64], ['RB', .1, .9], ['CDM', .27, .5], ['LM', .52, .11], ['RM', .52, .89], ['CAM', .7, .5], ['ST', 1, .38], ['ST', 1, .62]],
    '4-3-1-2': [['GK', 0, .5], ['LB', .1, .1], ['CB', 0, .36], ['CB', 0, .64], ['RB', .1, .9], ['CM', .4, .24], ['CM', .36, .5], ['CM', .4, .76], ['CAM', .7, .5], ['ST', 1, .38], ['ST', 1, .62]],
    '4-3-2-1': [['GK', 0, .5], ['LB', .14, .09], ['CB', 0, .36], ['CB', 0, .64], ['RB', .14, .91], ['CM', .4, .26], ['CDM', .28, .5], ['CM', .4, .74], ['CAM', .74, .34], ['CAM', .74, .66], ['ST', 1, .5]],
    '4-3-2-1 в линию': [['GK', 0, .5], ['LB', .1, .1], ['CB', 0, .36], ['CB', 0, .64], ['RB', .1, .9], ['CM', .4, .24], ['CM', .37, .5], ['CM', .4, .76], ['CAM', .76, .32], ['CAM', .76, .68], ['ST', 1, .5]],
    '4-5-1': [['GK', 0, .5], ['LB', .08, .1], ['CB', 0, .36], ['CB', 0, .64], ['RB', .08, .9], ['LM', .56, .08], ['CM', .42, .3], ['CDM', .28, .5], ['CM', .42, .7], ['RM', .56, .92], ['ST', 1, .5]],
    '4-5-1 в линию': [['GK', 0, .5], ['LB', .1, .1], ['CB', 0, .36], ['CB', 0, .64], ['RB', .1, .9], ['LM', .56, .08], ['CM', .42, .3], ['CM', .4, .5], ['CM', .42, .7], ['RM', .56, .92], ['ST', 1, .5]],
    '4-5-1 два ЦАП': [['GK', 0, .5], ['LB', .1, .1], ['CB', 0, .36], ['CB', 0, .64], ['RB', .1, .9], ['LM', .58, .08], ['CAM', .66, .33], ['CM', .36, .5], ['CAM', .66, .67], ['RM', .58, .92], ['ST', 1, .5]],
    '3-5-2': [['GK', 0, .5], ['CB', 0, .24], ['CB', 0, .5], ['CB', 0, .76], ['LM', .5, .07], ['CM', .42, .32], ['CDM', .28, .5], ['CM', .42, .68], ['RM', .5, .93], ['ST', 1, .38], ['ST', 1, .62]],
    '3-5-2 с ЦАП': [['GK', 0, .5], ['CB', 0, .24], ['CB', 0, .5], ['CB', 0, .76], ['LM', .5, .07], ['CDM', .3, .36], ['CDM', .3, .64], ['RM', .5, .93], ['CAM', .68, .5], ['ST', 1, .38], ['ST', 1, .62]],
    '3-5-1-1': [['GK', 0, .5], ['CB', 0, .24], ['CB', 0, .5], ['CB', 0, .76], ['LM', .5, .07], ['CM', .42, .32], ['CDM', .28, .5], ['CM', .42, .68], ['RM', .5, .93], ['CAM', .8, .5], ['ST', 1, .5]],
    '3-4-3': [['GK', 0, .5], ['CB', 0, .24], ['CB', 0, .5], ['CB', 0, .76], ['LM', .45, .08], ['CM', .38, .38], ['CM', .38, .62], ['RM', .45, .92], ['LW', .92, .16], ['ST', 1, .5], ['RW', .92, .84]],
    '3-4-3 ромб': [['GK', 0, .5], ['CB', 0, .24], ['CB', 0, .5], ['CB', 0, .76], ['CDM', .28, .5], ['LM', .46, .1], ['RM', .46, .9], ['CAM', .66, .5], ['LW', .92, .16], ['ST', 1, .5], ['RW', .92, .84]],
    '3-4-2-1': [['GK', 0, .5], ['CB', 0, .24], ['CB', 0, .5], ['CB', 0, .76], ['LM', .42, .07], ['CM', .36, .38], ['CM', .36, .62], ['RM', .42, .93], ['CAM', .76, .33], ['CAM', .76, .67], ['ST', 1, .5]],
    '3-4-1-2': [['GK', 0, .5], ['CB', 0, .24], ['CB', 0, .5], ['CB', 0, .76], ['LM', .48, .07], ['CM', .38, .37], ['CM', .38, .63], ['RM', .48, .93], ['CAM', .7, .5], ['ST', 1, .38], ['ST', 1, .62]],
    '3-1-4-2': [['GK', 0, .5], ['CB', 0, .24], ['CB', 0, .5], ['CB', 0, .76], ['CDM', .24, .5], ['LM', .54, .07], ['CM', .48, .35], ['CM', .48, .65], ['RM', .54, .93], ['ST', 1, .38], ['ST', 1, .62]],
    '5-3-2': [['GK', 0, .5], ['LB', .14, .06], ['CB', 0, .28], ['CB', 0, .5], ['CB', 0, .72], ['RB', .14, .94], ['CM', .45, .26], ['CDM', .32, .5], ['CM', .45, .74], ['ST', 1, .38], ['ST', 1, .62]],
    '5-3-2 в линию': [['GK', 0, .5], ['LB', .14, .06], ['CB', 0, .28], ['CB', 0, .5], ['CB', 0, .72], ['RB', .14, .94], ['CM', .44, .26], ['CM', .4, .5], ['CM', .44, .74], ['ST', 1, .38], ['ST', 1, .62]],
    '5-4-1': [['GK', 0, .5], ['LB', .12, .06], ['CB', 0, .28], ['CB', 0, .5], ['CB', 0, .72], ['RB', .12, .94], ['LM', .58, .14], ['CM', .42, .38], ['CM', .42, .62], ['RM', .58, .86], ['ST', 1, .5]],
    '5-2-1-2': [['GK', 0, .5], ['LB', .14, .06], ['CB', 0, .28], ['CB', 0, .5], ['CB', 0, .72], ['RB', .14, .94], ['CM', .38, .36], ['CM', .38, .64], ['CAM', .68, .5], ['ST', 1, .38], ['ST', 1, .62]],
    '5-2-3': [['GK', 0, .5], ['LB', .14, .06], ['CB', 0, .28], ['CB', 0, .5], ['CB', 0, .72], ['RB', .14, .94], ['CM', .4, .36], ['CM', .4, .64], ['LW', .9, .14], ['ST', 1, .5], ['RW', .9, .86]],
  };

  // поправка на схему: [свои моменты, чужие моменты]
  const FADJ = {"3-1-4-2":[-0.071,0.071],"3-4-2-1":[-0.08,0.08],"3-4-3":[-0.086,0.086],"3-5-2":[0.054,-0.054],"4-1-2-1-2":[-0.178,0.178],"4-1-4-1":[0.065,-0.065],"4-2-3-1":[-0.019,0.019],"4-2-4":[-0.026,0.026],"4-3-2-1":[-0.141,0.141],"4-3-3":[-0.034,0.034],"4-4-2":[0.147,-0.147],"4-5-1":[0.203,-0.203],"5-3-2":[-0.006,0.006],"5-4-1":[0.173,-0.173],"4-3-3 с ЦАП":[-0.031,0.031],"4-3-3 в линию":[0.03,-0.03],"4-3-3 два ЦОП":[-0.046,0.046],"4-3-3 ложная 9":[-0.009,0.009],"4-4-2 два ЦОП":[0.179,-0.179],"4-4-1-1":[0.11,-0.11],"4-2-3-1 узкая":[-0.11,0.11],"4-2-2-2":[-0.013,0.013],"4-2-1-3":[-0.048,0.048],"4-1-3-2":[0.055,-0.055],"4-1-2-1-2 широкая":[-0.044,0.044],"4-3-1-2":[-0.14,0.14],"4-3-2-1 в линию":[-0.152,0.152],"4-5-1 в линию":[0.171,-0.171],"4-5-1 два ЦАП":[0.059,-0.059],"3-5-2 с ЦАП":[-0.102,0.102],"3-5-1-1":[-0.065,0.065],"3-4-1-2":[-0.152,0.152],"3-4-3 ромб":[-0.077,0.077],"5-3-2 в линию":[-0.019,0.019],"5-2-1-2":[-0.16,0.16],"5-2-3":[-0.041,0.041]};
  // ---------- Совместимость позиций ----------
  const NEAR = {
    GK: {}, CB: { CDM: .9, LB: .86, RB: .86 }, LB: { LM: .9, RB: .88, CB: .86, LW: .82 }, RB: { RM: .9, LB: .88, CB: .86, RW: .82 },
    CDM: { CM: .96, CB: .88, CAM: .84 }, CM: { CDM: .95, CAM: .95, LM: .88, RM: .88 }, CAM: { CM: .94, ST: .9, LW: .9, RW: .9, LM: .9, RM: .9 },
    LM: { LW: .97, RM: .93, LB: .85, CAM: .9, CM: .86 }, RM: { RW: .97, LM: .93, RB: .85, CAM: .9, CM: .86 },
    LW: { LM: .97, RW: .95, ST: .91, CAM: .9 }, RW: { RM: .97, LW: .95, ST: .91, CAM: .9 }, ST: { LW: .9, RW: .9, CAM: .91 },
  };
  function fit(p, role) {
    if (p.pos === role) return 1;
    if (role === 'GK' || p.pos === 'GK') return .35;
    if (p.alt && p.alt.includes(role)) return .985;
    let best = .75;
    for (const q of [p.pos, ...(p.alt || [])]) best = Math.max(best, (NEAR[q] && NEAR[q][role]) || .75);
    return best;
  }

  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const hyp = DM.hypot;

  const FM = { own: 1, leak: 1, foul: 1, yel: 1, burn: 1, brk: 1, tk: 0 };
  const ADD = ['line', 'len', 'n', 'press', 'safe'];
  const T2 = (m, t) => m.teams[t].duels < 3 && !m.auto && m.human(t);

  class Match {
    // teams: [{name, xi:[11 игроков по порядку слотов], bench:[...], formation, tactic, bot}]
    constructor(teams, seed) {
      this.r = rng(seed || 1);
      this.t = 0; this.real = 0; this.phase = 'first'; this.period = 0; this.stop = 0; this.events = []; this.score = [0, 0]; this.pens = null; this.pen = null; this.inj = null; this.soPick = null;
      this.L = L; this.W = W; this.added = 0; this.waitHalf = false; this.over = false; this.clockHold = 0; this.play = 0; this.nextDeal = DK.EACH; this.pick = null;
      this.teams = teams.map((d, i) => {
        const f = FORMATIONS[d.formation];
        const T = { i, name: d.name, bot: !!d.bot, formation: d.formation, plan: d.plan || TX.make('balance'), order: null, tacticCd: 0, lost: 0, subs: 0, used: [], st: { eg: 0, shots: 0, on: 0, xg: 0, pass: 0, passOk: 0, fouls: 0, off: 0, corners: 0, yel: 0, red: 0, poss: 0, inj: 0 }, brk: 0, mor: 1, cards: [], fx: [], mo: [], bh: {}, fm: { ...FM }, hand: null, hn: 0, pickIn: 0, xs: 0, lock: 0, varUsed: false, duels: 0, coach: d.coach || null, low: !!d.low, av: d.av || 0, ck: '', cf: null, con: false, pon: false };
        T.P = TX.compile(T.plan); T.pl = d.xi.map((p, k) => this.mk(p, i, k, f[k][0]));
        T.bench = d.bench.map(p => this.mk(p, i, -1, p.pos));
        return T;
      });
      for (const T of this.teams) this.roles(T); this.coachT = 0; this.coaches();
      this.ball = { x: L / 2, y: W / 2, z: 0, c: null, fly: null };
      this.kickoff(this.r() < .5 ? 0 : 1, true);
    }
    mk(p, team, slot, role) {
      return { p, team, slot, role, R: TX.rolesFor(role)[TX.bestRole(p, role)], rid: '', rf: 1, f: slot < 0 ? 1 : fit(p, role), x: 0, y: 0, vx: 0, vy: 0, e: p.energy == null ? 100 : p.energy, yel: 0, off: false, why: '', mor: 1, stun: 0, cd: 0, ph: this.r() * 6.28, bs: 1, solo: 0, g: 0, a: 0, sh: 0, sv: 0, tk: 0, ps: 0, pk: 0, mins: 0 };
    }
    // эффективный навык с учётом позиции, усталости и настроя
    s(o, k) { return o.p[k] * o.f * o.rf * (.8 + .2 * Math.min(1, o.e / 85)) * o.mor * this.teams[o.team].mor * (o.bm ? (o.bm.all || 1) * (o.bm[k] || 1) : 1) * (o.cm ? (o.cm.all || 1) * (o.cm[k] || 1) : 1); }
    ev(type, team, pl, x) { const e = Object.assign({ type, team, pl, t: this.minute(), at: this.real }, x); this.events.push(e); return e; }
    minute() {
      if (this.phase === 'extra') return 90 + Math.min(15, this.t / EXTRA * 15);
      return (this.phase === 'first' ? 0 : 45) + this.t / HALF * 45;
    }
    act(t) { return this.teams[t].pl.filter(o => !o.off); }
    lx(t, x) { return t ? L - x : x; }
    ly(t, y) { return t ? W - y : y; }
    T(t) { return this.teams[t].P; }
    keeper(t) { return this.act(t).find(o => o.role === 'GK') || this.act(t)[0]; }

    // ---------- Команды тренера ----------
    // план целиком: стиль, настройки, роли; указание действует поверх плана, пока его не снимут
    // карты меняют не только навыки, но и поведение: линию, прессинг, ширину, навесы
    comp(T) { const P = TX.compile(T.plan, T.order), b = T.bh; for (const k in b) { if (ADD.includes(k)) P[k] += b[k]; else P[k] *= b[k]; } if (b.n) P.n2 = 1; T.P = P; }
    setPlan(t, plan) { const T = this.teams[t]; const z = p => p.style + JSON.stringify(p.o) + JSON.stringify(p.roles), same = z(T.plan) === z(plan); T.plan = plan; this.comp(T); this.roles(T); if (!same) this.ev('plan', t, null, { k: plan.style }); }
    // кого тренер назначил на стандарт; ушёл с поля — решает помощник
    spOf(t, k) { const T = this.teams[t], id = T.plan.sp && T.plan.sp[k]; return id && T.pl.find(o => o.p.id === id && !o.off && o.role !== 'GK') || null; }
    // тренер: родной стиль действует, пока его держат, особенность — когда пришло её время
    coaches() {
      for (const T of this.teams) {
        const c = T.coach; if (!c) continue; const S = CO.STYLE[c.style], K = CO.PERK[c.perk], q = { min: this.minute(), diff: this.score[T.i] - this.score[1 - T.i], pens: this.phase === 'pens', low: T.low, weak: this.teams[1 - T.i].av > T.av };
        const a = CO.on(T.plan, c, TX), b = !K.on || !!K.on(q), n = T.pl.length + T.used.length, key = `${a}${b}${n}`; if (key === T.ck) continue; const was = T.pon, first = !T.ck; T.ck = key; T.con = a; T.pon = b;
        const f = {}; for (const z of [a && S.f, b && K.f]) for (const k in z || {}) f[k] = k === 'tk' ? (f.tk || 0) + z.tk : (f[k] || 1) * z[k]; T.cf = f;
        for (const o of [...T.pl, ...T.bench]) { const m = {}; for (const z of [a && S.m, b && (!K.who || K.who(o.p)) && K.m]) for (const k in z || {}) m[k] = (m[k] || 1) * z[k]; o.cm = m; }
        this.refx(T); if (b && !was && !first && K.ev) this.ev('coach', T.i, null, { k: c.id });
      }
    }
    setOrder(t, k) { const T = this.teams[t]; if (T.order === k || T.lock > 0) return false; T.order = k; this.comp(T); this.ev('order', t, null, { k }); return true; }
    roles(T) { for (const o of T.pl) { if (o.slot < 0) continue; const set = TX.rolesFor(o.role), id = set[T.plan.roles[o.slot]] ? T.plan.roles[o.slot] : TX.bestRole(o.p, o.role); o.rid = id; o.R = set[id]; o.rf = TX.roleFit(o.p, o.role, id); } }
    maxSubs(t) { return (this.phase === 'extra' || this.waitHalf === 'extra' ? 6 : 5) + (t == null ? 0 : this.teams[t].xs); }
    setFormation(t, name) {
      const f = FORMATIONS[name], T = this.teams[t]; if (!f || T.formation === name) return false;
      T.formation = name; T.plan = { ...T.plan, roles: {} };
      // раздаём слоты так, чтобы потери по позициям были наименьшими
      const pl = T.pl.filter(o => !o.off || this.inj && this.inj.o === o), slots = f.map((s, i) => i);
      const pairs = []; for (const o of pl) for (const i of slots) pairs.push([fit(o.p, f[i][0]) + o.p.ovr / 2000 - (i === 0 ? 0 : i / 1e5), o, i]);
      pairs.sort((a, b) => b[0] - a[0]); const uo = new Set(), us = new Set();
      const gk = pl.find(o => o.p.pos === 'GK') || pl.find(o => o.role === 'GK'); if (gk) { uo.add(gk); us.add(0); this.put(gk, 0, f); }
      for (const [, o, i] of pairs) { if (uo.has(o) || us.has(i)) continue; uo.add(o); us.add(i); this.put(o, i, f); }
      this.roles(T); this.refx(T); this.ev('formation', t, null, { k: name }); return true;
    }
    // двое на поле меняются местами, замена не тратится
    swapPos(t, a, b) {
      const T = this.teams[t], x = T.pl.find(o => o.slot === a && !o.off), y = T.pl.find(o => o.slot === b && !o.off); if (this.over || !x || !y || x === y || x.role === 'GK' || y.role === 'GK') return false;
      const f = FORMATIONS[T.formation]; this.put(x, b, f); this.put(y, a, f); this.roles(T); this.refx(T); this.ev('swap', t, x, { on: y }); return true;
    }
    put(o, i, f) { o.slot = i; o.role = f[i][0]; o.f = fit(o.p, o.role); }
    sub(t, outO, inO) {
      const T = this.teams[t];
      if (T.subs >= this.maxSubs(t) || !T.bench.includes(inO) || inO.off || outO.why === 'red' || !T.pl.includes(outO)) return false;
      const f = FORMATIONS[T.formation];
      T.bench.splice(T.bench.indexOf(inO), 1); T.pl[T.pl.indexOf(outO)] = inO; T.used.push(outO); T.subs++;
      this.put(inO, outO.slot, f); this.roles(T); inO.x = outO.x; inO.y = outO.y; inO.off = false; inO.came = true; outO.sub = true; for (const x of T.fx) if (x.star === outO) x.star = inO; if (outO.star > 0) { inO.star = outO.star; outO.star = 0; } this.refx(T);
      if (this.ball.c === outO) this.ball.c = inO;
      const fl = this.ball.fly; if (fl) { if (fl.to === outO) fl.to = inO; if (fl.by === outO) fl.by = inO; }
      if (this.pen && this.pen.taker === outO) this.pen.taker = inO;
      this.ev('sub', t, inO, { out: outO }); return true;
    }
    motivate(t, v) { const T = this.teams[t]; T.mor = clamp(1 + v, .94, 1.08); this.ev('talk', t, null, { v }); }
    scold(o, r) { // характер: горячие чаще заводятся, спокойные чаще теряются
      const good = r < .3 + (o.p.agg - 50) / 160 + (o.p.com - 70) / 200; o.mor = good ? 1.08 : .93; this.ev('scold', o.team, o, { good }); return good;
    }

    // ---------- Запрос VAR: один раз за матч, сразу после пропущенного гола ----------
    askVar(t) {
      const T = this.teams[t], g = this.cele; if (this.over || this.waitHalf || T.varUsed || !g || g.t === t || this.var || !g.can) return false; T.varUsed = true;
      this.var = { t: g.t, o: g.o, assist: g.assist, kind: ['off', 'hand', 'foul'][Math.floor(this.r() * 3)], left: 5.5, ok: this.r() >= .3, back: true, by: t, m: this.r() }; this.ev('var', g.t, g.o, { kind: this.var.kind, ask: t }); return true;
    }
    // ---------- Колода: каждые 30 секунд пауза, у каждого тренера 15 секунд на одну карту из трёх ----------
    deal() {
      for (const T of this.teams) { const l = this.act(T.i).filter(o => o.role !== 'GK'), q = { en: l.reduce((z, o) => z + o.e, 0) / Math.max(1, l.length), diff: this.score[T.i] - this.score[1 - T.i], subs: this.maxSubs(T.i) - T.subs, bench: T.bench.length, foeOrder: !!this.teams[1 - T.i].order }; T.hand = DK.deal(this.r, T.cards, q); T.hn++; T.pickIn = 1.8 + this.r() * 4; }
      this.nextDeal = this.play + DK.EACH; this.pick = { left: DK.CHOOSE, got: [null, null], show: 0 }; this.ev('deal', -1);
    }
    // игра стоит, пока оба не выбрали или не вышло время; потом коротко показываем обе карты
    pickStep(dt) {
      const p = this.pick; if (p.show > 0) { if ((p.show -= dt) <= 0) this.pick = null; return; } p.left -= dt; for (const T of this.teams) if (T.hand && (this.auto || T.bot && (T.pickIn -= dt) <= 0)) this.botCard(T);
      if (p.left > 0 && this.teams.some(T => T.hand)) return; for (const T of this.teams) T.hand = null; if (this.auto || !p.got[0] && !p.got[1]) this.pick = null; else p.show = DK.SHOW;
    }
    skipCard(t, n) { const T = this.teams[t]; if (!T.hand || n !== T.hn) return false; T.hand = null; return true; }
    card(t, id, n) {
      const T = this.teams[t], c = DK.C[id]; if (this.over || this.waitHalf || !c || !T.hand || !T.hand.includes(id) || n !== T.hn) return false; T.hand = null; T.cards.push(id); if (this.pick) this.pick.got[t] = id;
      const R = c.on === 'foe' ? this.teams[1 - t] : T, live = this.act(R.i), star = c.who === 'best' ? live.filter(q => q.role !== 'GK').sort((a, b) => b.p.ovr * b.f - a.p.ovr * a.f)[0] : null, w = c.now || {};
      if (w.en) { let l = live; if (w.tired) l = l.filter(o => o.role !== 'GK').sort((a, b) => a.e - b.e).slice(0, w.tired); for (const o of l) o.e = clamp(o.e + w.en, 5, 100); } if (w.sub) T.xs++; if (w.lock) { this.setOrder(R.i, null); R.lock = w.lock; }
      if (c.mo) T.mo.push({ id, by: t, n: c.cnt, left: c.w || 1e6, d: c.w || 0 }); else if (c.d) { const d = this.old && id === 'ballon' ? 38 : c.d; R.fx.push({ id, by: t, left: d, d, m: c.m, star }); if (c.star && star) star.star = d; this.refx(R); }
      this.ev('card', t, star, { k: id, foe: c.on === 'foe' }); return true;
    }
    // карта-момент: ждёт своего случая и срабатывает один раз (или n раз)
    mom(t, k) { return this.teams[t].mo.find(x => DK.C[x.id].mo === k); }
    fire(t, x, o) { const T = this.teams[t]; x.n--; this.hit = { t, id: x.id, at: this.real }; if (x.n <= 0) T.mo = T.mo.filter(z => z !== x); this.ev('mom', t, o, { k: x.id, n: x.n }); }
    // какая карта помогла забить: сработавший момент или самая редкая из атакующих
    helped(t) {
      const h = this.hit; if (h && h.t === t && this.real - h.at < 9 && !['save', 'line'].includes(DK.C[h.id].mo)) return h.id;
      const l = [...this.teams[t].fx, ...this.teams[1 - t].fx].filter(x => x.by === t && !x.bk && !['wall', 'gk', 'energy', 'ref', 'book'].includes(DK.C[x.id].v) && !(DK.C[x.id].v === 'shield')).sort((a, b) => DK.C[b.id].r - DK.C[a.id].r); return l.length ? l[0].id : null;
    }
    // пересчёт действующих карт в множители игроков, команды и поведение
    refx(T) {
      T.fm = { ...FM }; T.bh = {}; for (const o of T.pl) { o.bm = null; o.bs = 1; }
      for (const x of T.fx) {
        const c = DK.C[x.id], q = x.bk ? c.back : c, f = q.f || {}, b = q.b || {}, who = x.bk ? 'all' : c.who; for (const k in f) T.fm[k] = k === 'tk' ? T.fm.tk + f.tk : T.fm[k] * f[k]; for (const k in b) T.bh[k] = ADD.includes(k) ? (T.bh[k] || 0) + b[k] : (T.bh[k] || 1) * b[k];
        for (const [w, m] of [[who, q.m], x.bk ? [] : c.also || []]) if (m) for (const o of T.pl) if (DK.hits(w, o, x.star)) { const z = o.bm = o.bm || {}; for (const k in m) z[k] = (z[k] || 1) * m[k]; }
        if (q.sp) for (const o of T.pl) if (DK.hits(who, o, x.star)) o.bs *= q.sp;
      }
      for (const o of T.pl) { o.bs = clamp(o.bs, .7, 1.45); if (o.bm) for (const k in o.bm) o.bm[k] = clamp(o.bm[k], .6, 1.45); } if (T.cf) for (const k in T.cf) T.fm[k] = k === 'tk' ? T.fm.tk + T.cf.tk : T.fm[k] * T.cf[k]; this.comp(T);
    }
    // время карт: риск после пользы оборачивается расплатой, несыгравший момент сгорает
    fxTick(T, dt) {
      if (T.fx.length) { let z = 0; for (const x of T.fx.slice()) if ((x.left -= dt) <= 0) { z = 1; const b = !x.bk && DK.C[x.id].back; if (b) { T.fx.push({ id: x.id, by: x.by, left: b.d, d: b.d, bk: true }); if (b.en) for (const o of this.act(T.i)) o.e = clamp(o.e + b.en, 5, 100); this.ev('back', T.i, null, { k: x.id }); } } if (z) { T.fx = T.fx.filter(x => x.left > 0); this.refx(T); } }
      if (T.mo.length && T.mo.some(x => (x.left -= dt) <= 0)) T.mo = T.mo.filter(x => x.left > 0);
    }
    // бот выбирает по редкости и по счёту
    botCard(T) { const d = this.score[T.i] - this.score[1 - T.i]; let b = null, bv = -1; for (const id of T.hand) { const c = DK.C[id], df = c.f && c.f.leak < 1 || c.who === 'gk' && !c.on || c.who === 'def' && !c.on || c.mo === 'save' || c.mo === 'line'; const v = [1, 1.7, 2.6, 4][c.r] * (.6 + this.r() * .8) * (df ? (d > 0 ? 1.4 : d < 0 ? .7 : 1) : (d < 0 ? 1.25 : 1)); if (v > bv) { bv = v; b = id; } } if (b) this.card(T.i, b, T.hn); }

    // ---------- Стандарты ----------
    kickoff(t, first) {
      this.ball = { x: L / 2, y: W / 2, z: 0, c: null, fly: null };
      if (first) for (const T of this.teams) for (const o of T.pl) { const h = this.home(o, 1 - o.team === t ? false : false, L / 2, W / 2); o.x = h[0]; o.y = h[1]; if ((o.team ? o.x < L / 2 : o.x > L / 2)) o.x = L / 2 + (o.team ? 1.5 : -1.5); }
      const c = this.act(t).filter(o => o.role !== 'GK').sort((a, b) => FORMATIONS[this.teams[t].formation][b.slot][1] - FORMATIONS[this.teams[t].formation][a.slot][1])[0];
      this.dead = { kind: 'kickoff', t, o: c, x: L / 2, y: W / 2, left: 1.4 };
    }
    setDead(kind, t, o, x, y, left, extra) { this.ball.c = null; this.ball.fly = null; this.ball.x = clamp(x, 0, L); this.ball.y = clamp(y, 0, W); this.ball.z = 0; this.dead = Object.assign({ kind, t, o, x: this.ball.x, y: this.ball.y, left }, extra); this.teams[1 - t].brk = 0; }
    near(t, x, y, skipGk) { let b = null, bd = 1e9; for (const o of this.teams[t].pl) { if (o.off || (skipGk && o.role === 'GK')) continue; const d = hyp(o.x - x, o.y - y); if (d < bd) { bd = d; b = o; } } return [b, bd]; }

    // ---------- Куда бежать ----------
    home(o, poss, bx, by) {
      const f = FORMATIONS[this.teams[o.team].formation][o.slot], tc = this.T(o.team), lbx = this.lx(o.team, bx), lby = this.ly(o.team, by);
      if (f[0] === 'GK') { const out = (poss ? clamp(lbx * .16, 3, 15) + o.R.ox * lbx / 105 : clamp(lbx * .1, 1.5, 9) + o.R.dx * lbx / 105); return [this.lx(o.team, out), this.ly(o.team, W / 2 + (lby - W / 2) * .12)]; }
      let line, len, wid, sh;
      if (poss) { line = clamp(lbx * .72 - 10 + tc.line, 13, 60); len = 43 + tc.len; wid = tc.wid; sh = .12; }
      else { line = clamp(lbx * .74 - 5 + tc.line * .9, 7, 54); len = 30 + tc.len * .5; wid = tc.dwid; sh = .34; }
      const out = f[2] < .45 ? -1 : f[2] > .55 ? 1 : 0; let x = line + f[1] * len + (poss ? o.R.ox * clamp((lbx - 15) / 45, .25, 1) : o.R.dx), y = W / 2 + (f[2] - .5) * W * wid + (lby - W / 2) * sh + (poss ? out * o.R.oy : 0);
      x += DM.sin(this.real * .7 + o.ph) * 1.6; y += DM.cos(this.real * .55 + o.ph * 2) * 1.8;
      return [this.lx(o.team, clamp(x, 2, 101)), this.ly(o.team, clamp(y, 2, W - 2))];
    }
    offLine(t) { // линия офсайда для атакующей команды t, в её координатах
      const xs = this.act(1 - t).map(o => this.lx(t, o.x)).sort((a, b) => b - a); return Math.max(xs[1] || L, L / 2, this.lx(t, this.ball.x));
    }
    move(dt) {
      const b = this.ball, holder = b.c, fl = b.fly, poss = holder ? holder.team : fl ? fl.team : this.dead ? this.dead.t : -1;
      const off = [this.offLine(0), this.offLine(1)];
      for (const T of this.teams) {
        const t = T.i, mine = poss === t, tc = T.P;
        let chase = [];
        if (!mine && holder && !this.dead) chase = this.act(t).filter(o => o.role !== 'GK' && !o.stun).map(o => [hyp(o.x - b.x, o.y - b.y), o]).sort((a, c) => a[0] - c[0]).slice(0, T.lost > 0 && tc.cp ? 3 : tc.n).filter((q, i) => i === 0 || q[0] < (T.lost > 0 && tc.cp ? 16 : tc.press) && (T.lost > 0 || tc.n2 >= 1 || DM.sin(this.real * .9 + q[1].ph) > 1 - 2 * tc.n2)).map(q => q[1]);
        const [close] = !holder && !fl && !this.dead ? this.near(t, b.x, b.y) : [null];
        for (const o of T.pl) {
          if (o.off) continue;
          let tx, ty, sp = .62;
          if (this.dead && this.dead.o === o) { tx = this.dead.x; ty = this.dead.y; sp = 1.5; }
          else if (this.dead && this.dead.spots && this.dead.spots.has(o)) { [tx, ty] = this.dead.spots.get(o); sp = 1.25; }
          else if (o === holder) { [tx, ty] = this.drib(o); sp = o.solo > 0 ? 1.12 : .78; }
          else if (fl && fl.to === o) { tx = fl.x1; ty = fl.y1; sp = fl.end === 'thru' ? 1.9 : 1.1; }
          else if (fl && fl.by === o) { tx = fl.x1; ty = fl.y1; sp = 1.1; }
          else if (o === close) { tx = b.x; ty = b.y; sp = 1; }
          else if (chase.includes(o)) { const gx = t ? L : 0; const d = hyp(o.x - b.x, o.y - b.y); tx = b.x + (gx - b.x) * .02; ty = b.y; sp = d < tc.press ? 1 : .8; }
          else {
            [tx, ty] = this.home(o, mine, b.x, b.y);
            if (mine && o.role !== 'GK' && !this.dead) {
              const cap = off[t] - .9 + (DM.sin(this.real * 1.3 + o.ph * 5) > .8 - o.R.run ? 3.4 : 0); let lx = this.lx(t, tx); if (T.brk > 0 && FORMATIONS[T.formation][o.slot][1] > .4) { lx += 14; sp = 1; } tx = this.lx(t, Math.min(lx, cap));
            } else if (!mine && o.role !== 'GK') { // держим ближайшего соперника
              let m = null, md = 9; for (const q of this.teams[1 - t].pl) { if (q.off || q.role === 'GK') continue; const d = hyp(q.x - tx, q.y - ty); if (d < md) { md = d; m = q; } }
              if (m) { tx = tx * .5 + (m.x + (t ? 1.6 : -1.6)) * .5; ty = ty * .5 + m.y * .5; }
              if (hyp(tx - o.x, ty - o.y) > 7) sp = .88;
            }
            const dd = hyp(tx - o.x, ty - o.y); if (dd > 12) sp = Math.max(sp, .92);
          }
          if (o.stun > 0) { o.stun = Math.max(0, o.stun - dt); sp *= .25; }
          if (o.cd > 0) o.cd -= dt; if (o.solo > 0) o.solo -= dt;
          const mx = (5.6 + 4.6 * clamp((this.s(o, 'pac') - 45) / 50, 0, 1.1)) * 1.3 * sp * o.bs;
          const dx = tx - o.x, dy = ty - o.y, d = hyp(dx, dy) || 1, want = Math.min(mx, d * 3.2);
          const k = Math.min(1, dt * 6); o.vx += (dx / d * want - o.vx) * k; o.vy += (dy / d * want - o.vy) * k;
          o.x = clamp(o.x + o.vx * dt, .3, L - .3); o.y = clamp(o.y + o.vy * dt, .3, W - .3);
          if (!this.dead && !this.clockHold) { o.mins += dt; const role = o.role === 'GK' ? .25 : 1; o.e = Math.max(5, o.e - dt * .275 * role * tc.e * o.R.en * T.fm.burn * (1.75 - o.p.sta / 100) * (.75 + .5 * hyp(o.vx, o.vy) / 9)); }
        }
      }
      // мягко расталкиваем фигурки
      const all = [...this.act(0), ...this.act(1)];
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i], c = all[j], dx = c.x - a.x, dy = c.y - a.y, d = hyp(dx, dy); if (d < 1.7 && d > .01) { const p = (1.7 - d) * .25; a.x -= dx / d * p; a.y -= dy / d * p; c.x += dx / d * p; c.y += dy / d * p; } }
    }
    drib(o) {
      const t = o.team, gx = t ? 0 : L, lx = this.lx(t, o.x); let tx = o.x + (t ? -9 : 9), ty = o.y;
      if (o.role === 'GK') return [o.x + (t ? -2 : 2), o.y];
      if (lx > 72) { const wide = Math.abs(o.y - W / 2) > 17; ty = wide && lx < 92 ? o.y : W / 2 + (o.y - W / 2) * .6; if (lx > 90) { tx = gx + (t ? 8 : -8); } }
      const [n, d] = this.near(1 - t, o.x + (t ? -2 : 2), o.y); if (n && d < 5) ty += (o.y >= n.y ? 1 : -1) * (5 - d) * 1.3;
      return [clamp(tx, 3, L - 3), clamp(ty, 2, W - 2)];
    }

    // ---------- Удары ----------
    xg(t, x, y) { const lx = this.lx(t, x), dx = Math.max(.5, L - lx), dy = Math.abs(y - W / 2), d = hyp(dx, dy); return .78 * DM.exp(-d / 8.6) * DM.pow(Math.max(.12, dx / d), 1.3); }
    shoot(o, kind, mul) {
      const t = o.team, T = this.teams[t], gk = this.keeper(1 - t), head = kind === 'head', fk = kind === 'fk';
      const d = hyp((t ? 0 : L) - o.x, W / 2 - o.y); let q = this.xg(t, this.ball.x, this.ball.y) * (mul || 1);
      const [, nd] = this.near(1 - t, o.x, o.y, true); if (!fk && !head) q *= .6 + .4 * Math.min(1, nd / 3.2);
      q *= (T.brk > 0 ? 2.4 : 2.15) * this.T(t).own * this.T(1 - t).open * DM.exp(FADJ[T.formation][0] + FADJ[this.teams[1 - t].formation][1]) * (Math.abs(this.ball.y - W / 2) < 11 ? this.T(1 - t).qdef : 1) * T.fm.own * this.teams[1 - t].fm.leak;
      if (fk) q = .075 * (mul || 1);
      const sk = head ? this.s(o, 'hea') : fk ? this.s(o, 'fka') : d > 19 ? this.s(o, 'lng') : this.s(o, 'fin');
      const pg = clamp(q * DM.exp((sk - 76) / 30) * DM.exp(-(this.s(gk, 'gk') - 79) / 26), .004, .85);
      T.st.shots++; T.st.xg += q; T.st.eg += pg; o.sh++;
      const r = this.r(); let res; const blk = fk ? .22 : head ? .06 : clamp(.3 - nd * .035, .04, .26);
      const on = clamp(.26 + (sk - 70) / 260, .12, .42);
      if (r < pg) res = 'goal'; else { const u = (r - pg) / (1 - pg); res = u < blk ? 'block' : u < blk + on ? 'save' : u < blk + on + .035 ? 'post' : 'wide'; }
      // карты соперника: вратарь тащит или защитник выбивает с линии
      const sv = this.mom(1 - t, 'save'); let clr = null; if (sv && (res === 'goal' || res === 'save')) { if (res === 'goal') T.st.eg -= pg; res = 'save'; this.fire(1 - t, sv, gk); } else if (res === 'goal' && this.mom(1 - t, 'line')) { clr = this.act(1 - t).filter(z => z.role !== 'GK').sort((a, b) => hyp(a.x - (t ? 0 : L), a.y - W / 2) - hyp(b.x - (t ? 0 : L), b.y - W / 2))[0]; if (clr) { res = 'block'; T.st.eg -= pg; this.fire(1 - t, this.mom(1 - t, 'line'), clr); } else res = 'goal'; }
      if (res === 'goal' || res === 'save') T.st.on++;
      const gx = t ? 0 : L, side = this.r() < .5 ? -1 : 1; let x1 = gx, y1, z1;
      if (res === 'goal') { y1 = W / 2 + side * (1 + this.r() * 2.3); x1 = gx + (t ? -1.4 : 1.4); z1 = this.r() * 2.05; }
      else if (res === 'save') { y1 = W / 2 + side * this.r() * 3; x1 = gx + (t ? 1.2 : -1.2); z1 = this.r() * 1.9; }
      else if (res === 'post') { if (this.r() < .38) { y1 = W / 2 + side * this.r() * 2.8; z1 = 2.44; } else { y1 = W / 2 + side * 3.66; z1 = .3 + this.r() * 1.7; } }
      else if (res === 'wide') { const over = this.r() < .36; y1 = W / 2 + side * (over ? this.r() * 3.4 : 4.4 + this.r() * 5); x1 = gx + (t ? -2.5 : 2.5); z1 = over ? 3.1 + this.r() * 2.6 : this.r() * 2.6; }
      else if (clr) { y1 = W / 2 + side * (1 + this.r() * 2); x1 = gx + (t ? .9 : -.9); z1 = .6; }
      else { x1 = o.x + (gx - o.x) * .22; y1 = o.y + (W / 2 - o.y) * .22; z1 = .3; }
      this.ev('shot', t, o, { res, q, kind: kind || 'shot', gk, d, clr });
      const sp = head ? 24 : 36; this.fly({ kind: 'shot', team: t, from: o, x1, y1, z1, dur: Math.max(.16, hyp(x1 - this.ball.x, y1 - this.ball.y) / sp), res, gk, side, clr, arc: head ? .5 : .3, assist: this.assist && this.assist.team === t && this.assist !== o ? this.assist : null });
    }
    fly(f) { f.x0 = this.ball.x; f.y0 = this.ball.y; f.z0 = this.ball.z || 0; f.z1 = f.z1 || 0; f.t = 0; f.arc = f.arc || 0; this.ball.c = null; this.ball.fly = f; }
    goal(t, o, assist, pen) {
      if (!pen && this.r() < .14) { const u = this.r(); this.ball.fly = null; this.dead = null; this.var = { t, o, assist, kind: u < .55 ? 'off' : u < .8 ? 'hand' : 'foul', left: 5.5, ok: this.r() < .5, m: this.r(), k: this.helped(t) }; this.ev('var', t, o, { kind: this.var.kind }); return; }
      this.score[t]++; if (o) { o.g++; } if (assist) assist.a++;
      this.ev('goal', t, o, { assist, score: [...this.score], k: this.helped(t) }); this.clockHold = 5; this.cele = { t, o, assist, left: 5, can: !pen }; this.nextKick = 1 - t; this.ball.fly = null; this.dead = null;
    }

    varStep(dt) {
      const v = this.var; v.left -= dt; for (const T of this.teams) for (const o of T.pl) { o.vx *= .9; o.vy *= .9; } if (v.left > 0) return; this.var = null; this.ev('varend', v.t, v.o, { ok: v.ok, kind: v.kind });
      if (v.kind === 'pen') { if (v.ok) return this.startPen(v.t); return this.setDead('goalkick', 1 - v.t, this.keeper(1 - v.t), this.lx(v.t, 100), W / 2, 1.2); }
      if (v.back) { if (v.ok) return; this.score[v.t]--; if (v.o) v.o.g--; if (v.assist) v.assist.a--; for (let i = this.events.length - 1; i >= 0; i--) if (this.events[i].type === 'goal') { this.events[i].no = true; break; } this.clockHold = 0; this.cele = null; }
      else if (v.ok) { this.score[v.t]++; v.o.g++; if (v.assist) v.assist.a++; this.ev('goal', v.t, v.o, { assist: v.assist, score: [...this.score], k: v.k }); this.clockHold = 5; this.cele = { t: v.t, o: v.o, left: 5 }; this.nextKick = 1 - v.t; return; }
      this.setDead('free', 1 - v.t, this.keeper(1 - v.t), this.lx(v.t, 98), W / 2 + (v.m - .5) * 12, 1.4);
    }
    // момент, где решают люди: зона удара против зоны прыжка
    human(t) { return !this.teams[t].bot || !this.teams[1 - t].bot; }
    duel(o, kind) { const t = o.team; this.teams[t].duels++; this.ball.fly = null; this.dead = null; this.ball.c = null; this.pen = { t, taker: o, list: [o], gk: this.keeper(1 - t), dir: null, dive: null, left: 5, kind, so: false, done: 0, x: this.ball.x, y: this.ball.y, assist: this.assist && this.assist.team === t && this.assist !== o ? this.assist : null }; this.ev('duel', t, o, { kind }); }

    // ---------- Решение игрока с мячом ----------
    give(o) { if (this.ball.c && this.ball.c.team !== o.team || this.last && this.last.team !== o.team) { this.teams[1 - o.team].brk = 0; const lx = this.lx(o.team, o.x), tc = this.T(o.team), opp = this.T(1 - o.team); this.assist = null; const p = tc.bp * clamp(1 + opp.line / 11, .4, 2) * opp.drop * this.teams[o.team].fm.brk; this.teams[1 - o.team].lost = 4; if (lx < 66 && this.r() < p) this.teams[o.team].brk = 4.2; else if (this.fb === o) this.teams[o.team].brk = 2.4; this.fb = null; } this.ball.c = o; this.ball.fly = null; this.ball.z = 0; this.last = o; const tc = this.T(o.team); o.think = (.26 + this.r() * .55) / tc.tempo * (this.teams[o.team].brk > 0 ? .7 : 1); this.onBall(o); }
    // карты-моменты, которые ждут, когда мяч получит свой игрок
    onBall(o) {
      const t = o.team, lx = this.lx(t, o.x); if (o.role === 'GK' || !this.teams[t].mo.length) return;
      const one = lx > 24 && this.mom(t, 'one'); if (one) { const m = this.act(t).filter(z => z !== o && z.role !== 'GK').sort((a, b) => this.fwd(b) - this.fwd(a))[0]; if (m) { this.fire(t, one, m); this.assistNext = o; const x1 = this.lx(t, 87), y1 = W / 2 + clamp((m.y - W / 2) * .35, -7, 7); return this.fly({ kind: 'pass', team: t, from: o, to: m, x1, y1, dur: 1.25, arc: 3, end: 'thru' }); } }
      const so = lx > 47 && lx < 86 && o.role !== 'CB' && this.mom(t, 'solo'); if (so) { this.fire(t, so, o); o.solo = 5; o.safe = 0; }
    }
    fwd(o) { return FORMATIONS[this.teams[o.team].formation][o.slot][1] * 40 + this.s(o, 'pac') * .5 + this.s(o, 'fin') * .5; }
    decide(o) {
      const t = o.team, T = this.teams[t], tc = this.T(t), lx = this.lx(t, o.x), dy = Math.abs(o.y - W / 2), q = this.xg(t, o.x, o.y), d = hyp(L - lx, dy);
      const [, nd] = this.near(1 - t, o.x, o.y);
      if (o.solo > 0) { if (d > 18) { o.think = .2; return; } o.solo = 0; return this.shoot(o, null, .75); }
      const bl = o.role !== 'GK' && d > 17 && d < 31 && this.mom(t, 'blast'); if (bl) { this.fire(t, bl, o); return this.shoot(o, null, 2.6); }
      const fk = o.role !== 'GK' && lx > 68 && lx < 90 && dy < 21 && this.mom(t, 'fk'); if (fk) { const [e] = this.near(1 - t, o.x, o.y, true); this.fire(t, fk, o); if (e) { this.teams[1 - t].st.fouls++; this.ev('foul', e.team, e, { on: o, box: false, card: null }); } return this.freeKick(t, o, true); }
      if (o.role !== 'GK' && d < 31) { const late = this.t > HALF * .8 && this.phase !== 'first' && this.score[t] < this.score[1 - t] ? 1.25 : 1; const p = clamp(DM.pow(q * 5.2, 1.1) * tc.shoot * o.R.sh * late * (.75 + (this.s(o, d > 19 ? 'lng' : 'fin') - 60) / 90), 0, .93); if (this.r() < p) { if (q > .2 && dy < 13 && T.duels < 2 && !this.auto && this.human(t) && this.r() < .6) return this.duel(o, 'one'); return this.shoot(o); } }
      if (lx > 78 && dy > 14 && (this.mom(t, 'head') || lx > 80 && dy > 15 && this.r() < tc.cross * o.R.cr)) return this.cross(o);
      // варианты паса
      const off = this.offLine(t), opp = this.act(1 - t), th = (x, y) => DM.pow(x / L, 1.9) * (1 - .4 * Math.abs(y - W / 2) / 34); const cur = th(lx, o.y);
      let sum = 0; const opts = [];
      for (const m of this.act(t)) {
        if (m === o) continue; const mx = this.lx(t, m.x), ds = hyp(m.x - o.x, m.y - o.y); if (ds < 5 || ds > 46) continue; if (m.role === 'GK' && lx > 45) continue;
        let op = 20; for (const e of opp) op = Math.min(op, hyp(e.x - m.x, e.y - m.y)); let lane = 0; const ux = (m.x - o.x) / ds, uy = (m.y - o.y) / ds;
        for (const e of opp) { const a = (e.x - o.x) * ux + (e.y - o.y) * uy; if (a > 2 && a < ds - 2 && Math.abs((e.x - o.x) * uy - (e.y - o.y) * ux) < 1.6) lane++; }
        const isOff = mx > off + .4 && mx > L / 2, sk = clamp(((ds > 27 ? this.s(o, 'lpa') : this.s(o, 'pas')) - 45) / 50, 0, 1.1);
        let p = .865 + .15 * sk + tc.safe - Math.max(0, ds - 12) * (.0098 - .0045 * sk) - (nd < 2.5 ? .05 : 0) - Math.max(0, 4 - op) * .042 - lane * .085; if (T.brk > 0) p += .03; p = clamp(p, .12, .985);
        const g = (th(mx, m.y) - cur) * 5.2 * tc.fwd * (T.brk > 0 ? 1.5 : 1) + (p - .8) * (tc.safe > .02 ? 7 : 5) + Math.min(op, 7) * .07 - (isOff ? 1.3 : 0) - (m.role === 'GK' ? 1.1 : 0) + m.R.at + (m.star > 0 ? .8 : 0) + (ds - 18) / 10 * (tc.dist + o.R.lp * .1) * 3 + (tc.side ? tc.side * (this.ly(t, m.y) - this.ly(t, o.y)) / 34 * .8 : 0) + (tc.mid ? (dy - Math.abs(m.y - W / 2)) / 34 * .7 : 0);
        const w = DM.exp(g * 1.7); sum += w; opts.push([w, m, p, isOff, ds, mx]);
      }
      const keep = DM.exp(((nd > 4 ? .55 : -.2) + (this.s(o, 'dri') - 72) / 45 + (T.brk > 0 ? .5 : 0)) * 1.2) * (lx > 30 ? 1.3 : .5) * o.R.db; // повести мяч самому
      if (o.role !== 'GK' && this.r() * (sum + keep) < keep || !opts.length) { o.think = .45 + this.r() * .5; return; }
      let z = this.r() * sum, pick = opts[0]; for (const c of opts) { z -= c[0]; if (z <= 0) { pick = c; break; } }
      this.pass(o, pick);
    }
    pass(o, [, m, p, isOff, ds, mx]) {
      const t = o.team, T = this.teams[t]; T.st.pass++; o.ps++; const lead = isOff || mx > 60 ? 3.5 : 1.5, x1 = clamp(m.x + (t ? -lead : lead), 1, L - 1), y1 = clamp(m.y + m.vy * .3, 1, W - 1), long = ds > 27;
      const dur = Math.max(.2, hyp(x1 - o.x, y1 - o.y) / (long ? 30 : 27)), base = { kind: 'pass', team: t, from: o, dur, arc: long ? 3.2 : 0 };
      if (isOff) { this.fly({ ...base, to: m, x1, y1, end: 'off' }); return; }
      const st = this.lx(1 - t, x1) < 62 && this.mom(1 - t, 'steal'), sure = !st && this.mom(t, 'passes'); if (sure) { sure.n--; if (sure.n <= 0) T.mo = T.mo.filter(z => z !== sure); }
      if (!st && (sure || this.r() < p)) { T.st.passOk++; o.pk++; this.assistNext = o; this.fly({ ...base, to: m, x1, y1, end: 'ok' }); return; }
      const u = st ? 0 : this.r();
      if (u < .7) { let b = null, bd = 1e9; for (const e of this.act(1 - t)) { const k = clamp(((e.x - o.x) * (x1 - o.x) + (e.y - o.y) * (y1 - o.y)) / (ds * ds + .1), .25, 1); const d = hyp(e.x - (o.x + (x1 - o.x) * k), e.y - (o.y + (y1 - o.y) * k)); if (d < bd) { bd = d; b = [e, k]; } } const [e, k] = b; if (st) { this.fire(1 - t, st, e); this.fb = e; } const ix = (e.x + o.x + (x1 - o.x) * k) / 2, iy = (e.y + o.y + (y1 - o.y) * k) / 2; this.fly({ ...base, by: e, x1: ix, y1: iy, dur: Math.max(.2, dur * k), end: 'int' }); }
      else if (u < .88 && Math.min(y1, W - y1) < 22) { const s = y1 < W / 2 ? 0 : W; this.fly({ ...base, x1, y1: s, end: 'out' }); }
      else this.fly({ ...base, x1: x1 + (this.r() - .5) * 8, y1: clamp(y1 + (this.r() - .5) * 8, 1, W - 1), end: 'loose' });
    }
    boxMen(t) { return this.act(t).filter(o => o.role !== 'GK' && this.lx(t, o.x) > 80 && Math.abs(o.y - W / 2) < 20); }
    cross(o, corner) {
      const t = o.team, men = (corner ? this.act(t).filter(m => m.role !== 'GK' && m !== o).sort((a, b) => this.s(b, 'hea') - this.s(a, 'hea')).slice(0, 5) : this.boxMen(t).filter(m => m !== o));
      if (!men.length) { o.think = .5; if (this.r() < .5) return; const [b] = this.near(1 - t, o.x, W / 2); return this.fly({ kind: 'pass', team: t, from: o, by: b, x1: b.x, y1: b.y, dur: .7, arc: 4, end: 'int' }); }
      const hd = this.mom(t, 'head'), m = hd ? men.slice().sort((a, b) => this.s(b, 'hea') - this.s(a, 'hea'))[0] : men[Math.floor(this.r() * men.length)], lx = 95 + this.r() * 5, x1 = this.lx(t, lx), y1 = W / 2 + (this.r() - .5) * 11; this.teams[t].st.pass++;
      const [e] = this.near(1 - t, x1, y1, true), gk = this.keeper(1 - t), p = clamp((corner ? .27 : .30) + (this.s(o, 'cro') - 72) / 170 + (this.s(m, 'hea') - this.s(e, 'def')) / 190 + (corner ? 0 : this.T(1 - t).cdef), .1, .58), r = hd ? 0 : this.r(); if (hd) this.fire(t, hd, m);
      if (r < p) { this.teams[t].st.passOk++; this.assistNext = o; this.fly({ kind: 'pass', team: t, from: o, to: m, x1, y1, dur: .75, arc: 4.5, z1: 1.6, end: 'head', mul: hd ? .95 : .52 }); }
      else if (r < p + .2) this.fly({ kind: 'pass', team: t, from: o, by: gk, x1: this.lx(t, 101), y1, dur: .8, arc: 5, end: 'int', claim: true });
      else if (r < p + .34 && !corner) this.fly({ kind: 'pass', team: t, from: o, x1, y1: y1 + (o.y < W / 2 ? 1 : -1) * 3, by: e, dur: .7, arc: 3, end: 'corner' });
      else this.fly({ kind: 'pass', team: t, from: o, by: e, x1, y1, dur: .75, arc: 4.5, z1: 1, end: 'int' });
    }
    arrive(f) {
      const b = this.ball, t = f.team; b.x = f.x1; b.y = f.y1; b.z = 0; b.fly = null;
      if (f.kind === 'shot') return this.shotEnd(f);
      if (f.end === 'off') { this.teams[t].st.off++; this.ev('offside', t, f.to); const [o] = this.near(1 - t, b.x, b.y); return this.setDead('free', 1 - t, o, b.x, b.y, 1.2); }
      if (f.end === 'ok') { this.assist = this.assistNext; if (f.to.off) return; return this.give(f.to); }
      if (f.end === 'head') { this.assist = this.assistNext; f.to.x += (b.x - f.to.x) * .8; f.to.y += (b.y - f.to.y) * .8; this.last = f.to; b.z = 1.6; return this.shoot(f.to, 'head', f.mul); }
      if (f.end === 'thru') { const m = f.to; if (m.off) return; this.assist = f.from; m.x = b.x; m.y = b.y; this.ball.c = m; this.last = m; m.think = .4; m.safe = .5; this.teams[t].brk = 4; if (!this.auto && this.human(t)) { this.teams[t].duels--; return this.duel(m, 'one'); } return this.shoot(m, null, 2.6); }
      if (f.end === 'int') { if (f.by.off) return; f.by.tk++; if (f.claim) this.ev('claim', 1 - t, f.by); return this.give(f.by); }
      if (f.end === 'corner') { return this.corner(t, b.y); }
      if (f.end === 'out') { const [o] = this.near(1 - t, b.x, b.y, true); return this.setDead('throw', 1 - t, o, b.x, b.y, .9); }
    }
    corner(t, y) {
      this.teams[t].st.corners++; const o = this.spOf(t, 'cor') || this.act(t).filter(m => m.role !== 'GK').sort((a, b) => this.s(b, 'cro') - this.s(a, 'cro'))[0], cx = this.lx(t, 104.6), cy = y < W / 2 ? .4 : W - .4, spots = new Map();
      const att = this.act(t).filter(m => m.role !== 'GK' && m !== o).sort((a, b) => this.s(b, 'hea') - this.s(a, 'hea')); att.slice(0, 5).forEach((m, i) => spots.set(m, [this.lx(t, 92 + this.r() * 7), W / 2 + (i - 2) * 3.6]));
      const df = this.act(1 - t).filter(m => m.role !== 'GK').sort((a, b) => this.s(b, 'def') - this.s(a, 'def')); df.slice(0, 8).forEach((m, i) => spots.set(m, [this.lx(t, 95 + (i % 3) * 3), W / 2 + (i - 3.5) * 2.7]));
      this.ev('corner', t, o); this.setDead('corner', t, o, cx, cy, 2, { spots });
    }
    shotEnd(f) {
      const t = f.team, o = f.from, gk = f.gk, b = this.ball;
      if (f.res === 'goal') return this.goal(t, o, f.assist);
      if (f.res === 'save') { gk.sv++; const r = this.r(); if (r < .42) return this.give(gk); if (r < .84) return this.corner(t, b.y); return this.rebound(t, .7); }
      if (f.res === 'post') return this.rebound(t, .5);
      if (f.clr) { f.clr.x = f.x1; f.clr.y = clamp(f.y1, 1, W - 1); f.clr.tk++; if (this.r() < .4) return this.corner(t, b.y); return this.give(f.clr); }
      if (f.res === 'block') { if (this.lx(t, f.x0) > 86 && this.r() < .05) { this.var = { t, o, kind: 'pen', left: 5.5, ok: this.r() < .55, m: this.r() }; this.ev('var', t, o, { kind: 'pen' }); return; } const r = this.r(); if (r < .5) return this.corner(t, b.y); if (r < .84) { const [e] = this.near(1 - t, b.x, b.y, true); return this.give(e); } return this.rebound(t, .4); }
      return this.setDead('goalkick', 1 - t, gk, this.lx(t, 100), W / 2, 1.3);
    }
    rebound(t, atk) { const b = this.ball; b.x = this.lx(t, 90 + this.r() * 7); b.y = clamp(b.y + (this.r() - .5) * 14, 14, W - 14); const [a, da] = this.near(t, b.x, b.y, true), [d, dd] = this.near(1 - t, b.x, b.y, true); this.give(this.r() * da * (1 - atk * .4) < this.r() * dd ? a : d); }

    // ---------- Борьба ----------
    tackle(dt) {
      const o = this.ball.c; if (!o || o.role === 'GK' || o.safe > 0) return; const t = o.team;
      for (const e of this.teams[1 - t].pl) {
        if (e.off || e.stun || e.cd > 0 || e.role === 'GK' || hyp(e.x - o.x, e.y - o.y) > 2.1) continue; const tc = this.T(1 - t);
        if (this.r() > dt * 1.75 * (tc.n > 1 ? 1.12 : 1) * e.R.tk) continue; e.cd = .9;
        if (o.solo > 0) { e.stun = 1; this.ev('beat', t, o, { from: e }); return; }
        const D = this.s(e, 'def') * .7 + this.s(e, 'phy') * .3, A = this.s(o, 'dri') * .65 + this.s(o, 'phy') * .2 + this.s(o, 'pac') * .15; const win = clamp(.4 + (D - A) / 85 + tc.tk + this.teams[1 - t].fm.tk, .12, .74), foul = tc.foul * e.R.foul * this.teams[1 - t].fm.foul * clamp(.105 + (e.p.agg - 65) / 480 + (e.e < 45 ? .035 : 0) + (tc.n > 1 ? .02 : 0), .04, .24), r = this.r();
        if (r < foul) return this.foul(e, o); if (r < foul + win) { e.tk++; this.ev('tackle', e.team, e, { from: o }); if (this.r() < .16 && Math.min(o.y, W - o.y) < 9) { const s = o.y < W / 2 ? 0 : W; const [q] = this.near(t, o.x, s, true); return this.setDead('throw', t, q, o.x, s, .8); } o.stun = .5; return this.give(e); }
        e.stun = .75; this.ev('beat', t, o, { from: e }); return;
      }
    }
    foul(e, o) {
      const t = o.team, T = this.teams[e.team], lx = this.lx(t, o.x), box = lx > L - 16.5 && Math.abs(o.y - W / 2) < 20.2; if (box && this.r() < .68) { e.cd = 1.2; return; } // в штрафной защитники осторожнее
      T.st.fouls++; const last = lx > 72 && this.act(e.team).filter(q => q.role !== 'GK' && this.lx(t, q.x) > lx + 1).length === 0, r = this.r(); let card = null;
      const py = .25 + (e.p.agg - 65) / 400 + (box ? .1 : 0) + (this.teams[t].brk > 0 ? .15 : 0) + (this.T(e.team).foul > 1 ? .08 : 0), pr = .006 + (last ? .16 : 0);
      if (r < pr) card = 'red'; else if (r < pr + py * T.fm.yel * (e.yel ? .5 : 1)) card = 'yellow';
      this.ev('foul', e.team, e, { on: o, box, card });
      if (card === 'yellow') { e.yel++; T.st.yel++; this.ev('yellow', e.team, e, { second: e.yel > 1 }); if (e.yel > 1) card = 'red2'; }
      if (card === 'red' || card === 'red2') { T.st.red++; e.off = true; e.why = 'red'; this.ev('red', e.team, e, { second: card === 'red2' }); if (e.role === 'GK') this.fixGk(e.team); }
      if (this.r() < .019 + (100 - o.e) / 3500 && !o.off) this.injure(o);
      const taker = o.off ? this.near(t, o.x, o.y, true)[0] : o;
      if (box) return this.startPen(t);
      const d = hyp(L - lx, o.y - W / 2); if (d < 29 && this.r() < .72) return this.freeKick(t, o);
      this.setDead('free', t, taker, o.x, o.y, card ? 2 : 1.1);
    }
    freeKick(t, o, sure) {
      const fk = this.spOf(t, 'fk') || this.act(t).filter(m => m.role !== 'GK').sort((a, b) => this.s(b, 'fka') - this.s(a, 'fka'))[0], gx = t ? 0 : L, spots = new Map(), wall = this.act(1 - t).filter(m => m.role !== 'GK').slice(0, 4), wd = hyp(gx - o.x, W / 2 - o.y) || 1, ca = (gx - o.x) / wd, sa = (W / 2 - o.y) / wd; wall.forEach((m, i) => spots.set(m, [o.x + ca * 9 - sa * (i - 1.5) * 1.6, o.y + sa * 9 + ca * (i - 1.5) * 1.6])); this.ev('fk', t, fk); return this.setDead('fk', t, fk, o.x, o.y, 2.2, { spots, sure });
    }
    injure(o) { this.teams[o.team].st.inj++; o.off = true; o.why = 'inj'; this.ev('injury', o.team, o); if (!this.canFix(o)) { if (o.role === 'GK') this.fixGk(o.team); } else if (this.auto) this.sub(o.team, o, this.bestIn(o)); else this.inj = { t: o.team, o, left: INJ, age: 0, out: null, botIn: HURT + 1.2 + this.r() * 1.8 }; }
    // ---------- Травма: игра стоит, пока тренер не сделает замену, но не дольше минуты ----------
    canFix(o) { const T = this.teams[o.team]; return T.pl.includes(o) && T.subs < this.maxSubs(T.i) && T.bench.some(q => !q.off); }
    bestIn(o) { const g = q => (q.p.pos === 'GK') === (o.role === 'GK') ? 1000 : 0; return this.teams[o.team].bench.filter(q => !q.off).sort((a, b) => g(b) - g(a) || b.p.ovr * fit(b.p, o.role) - a.p.ovr * fit(a.p, o.role))[0]; }
    // тренер закончил с заменами и схемой: играем дальше
    injGo(t) { const q = this.inj; if (q && q.t === t && q.out == null && q.age >= HURT) q.go = true; }
    injStep(dt) {
      const q = this.inj, T = this.teams[q.t];
      if (q.out != null) { if ((q.out -= dt) <= 0) { this.inj = null; if (q.o.role === 'GK' && T.pl.includes(q.o)) this.fixGk(q.t); } return; }
      q.age += dt; if (q.age > HURT) q.left -= dt; if (T.bot ? q.age < q.botIn : !q.go && q.left > 0) return; q.out = T.bot ? 1.4 : .8;
      if (this.canFix(q.o)) { this.sub(q.t, q.o, this.bestIn(q.o)); if (!T.bot && !q.go) this.events[this.events.length - 1].late = true; }
    }
    fixGk(t) { const T = this.teams[t], b = T.bench.find(q => q.p.pos === 'GK'); if (b && T.subs < this.maxSubs(t)) { const out = T.pl.find(q => q.off && q.role === 'GK'); if (out && out.why === 'inj') return this.sub(t, out, b); const vic = this.act(t).filter(q => q.role !== 'GK').sort((a, c) => a.p.ovr - c.p.ovr)[0]; if (vic) { this.sub(t, vic, b); this.put(b, 0, FORMATIONS[T.formation]); return; } } const w = this.act(t).sort((a, c) => a.p.ovr - c.p.ovr)[0]; if (w) this.put(w, 0, FORMATIONS[T.formation]); }

    // ---------- Пенальти ----------
    startPen(t, so) {
      this.ball.c = null; this.ball.fly = null; this.dead = null; const list = this.act(t).filter(o => o.role !== 'GK').sort((a, b) => this.pk(b) - this.pk(a)); let taker = this.spOf(t, 'pen') || list[0];
      if (so) { const all = this.soList(t); taker = all[so.k % all.length]; }
      this.pen = { t, taker, list, gk: this.keeper(1 - t), dir: null, dive: null, left: 7, so: !!so, done: 0 }; this.ball.x = t ? 11 : L - 11; this.ball.y = W / 2; this.ball.z = 0; this.ev('pen', t, taker, { so: !!so });
    }
    pk(o) { return this.noSo ? this.s(o, 'pen') : this.s(o, 'pen') * .75 + this.s(o, 'com') * .25; }
    penTaker(o) { if (this.pen && !this.pen.dir && !this.pen.so && o.team === this.pen.t && !o.off && !this.pen.kind) this.pen.taker = o; }
    penShoot(d) { if (this.pen && !this.pen.dir) this.pen.dir = d; }
    penDive(d) { if (this.pen && !this.pen.dive) this.pen.dive = d; }
    penChance(taker, gk, same, kind) { if (kind === 'one') { const k = (this.s(taker, 'fin') * .7 + this.s(taker, 'com') * .3 - 78) / 100, g = (this.s(gk, 'gk') - 80) / 100; return same ? clamp(.2 + k * .5 - g * .6, .08, .45) : clamp(.7 + k * .6 - g * .4, .45, .9); } if (kind === 'fk') { const k = (this.s(taker, 'fka') - 74) / 100, g = (this.s(gk, 'gk') - 80) / 100; return same ? .03 : clamp(.19 + k * .6 - g * .3, .07, .42); } const k = (this.s(taker, 'pen') * .75 + this.s(taker, 'com') * .25 - 78) / 100, g = (this.s(gk, 'gk') - 80) / 100; return same ? clamp(.45 + k * .55 - g * .7, .2, .72) : clamp(.93 + k * .22, .82, .98); }
    penStep(dt) {
      const p = this.pen, any = () => ['L', 'C', 'R'][this.r() < .42 ? 0 : this.r() < .3 ? 1 : 2], hw = p.kind ? 3.6 : 5.5; p.left -= dt;
      for (const T of this.teams) for (const o of T.pl) { if (o.off || p.kind && o !== p.gk) { o.vx = o.vy = 0; continue; } let tx, ty; if (p.kind) { tx = p.t ? 2.4 : L - 2.4; ty = W / 2 + (p.y - W / 2) * .15; } else if (o === p.taker) { tx = p.t ? 14.5 : L - 14.5; ty = W / 2 - 1.5; } else if (o === p.gk) { tx = p.t ? .8 : L - .8; ty = W / 2; } else if (!p.so && o.role === 'GK') { tx = p.t ? L - 9 : 9; ty = W / 2; } else { const i = o.slot, s = p.so ? L / 2 + (o.team ? 5 : -5) : (p.t ? 21 : L - 21) + (i % 2) * (p.t ? 2.5 : -2.5); tx = s; ty = W / 2 + (i - 5) * 3 * (p.so ? 1 : 1.3) + (o.team ? 1 : 0); } o.vx = (tx - o.x) * 2; o.vy = (ty - o.y) * 2; o.x += o.vx * dt; o.y += o.vy * dt; }
      if (p.res) { p.done -= dt; const k = clamp(1 - (p.done - 1.9) / .4, 0, 1), sx = p.t ? -1 : 1, off = { L: -2.7, C: 0, R: 2.7 }; const gy = W / 2 + off[p.dir] * sx * (p.res === 'wide' ? 1.9 : 1); const x0 = p.kind ? p.x : p.t ? 11 : L - 11, y0 = p.kind ? p.y : W / 2; this.ball.x = x0 + ((p.t ? -1 : L + 1) - x0) * k * (p.res === 'save' ? .9 : 1); this.ball.y = y0 + (gy - y0) * k; this.ball.z = k; p.gk.y = W / 2 + off[p.dive] * sx * k; if (p.done <= 0) this.penEnd(); return; }
      if (p.left <= 0 || this.teams[p.t].bot && p.left < hw || this.auto) { if (!p.dir && (p.left <= 0 || this.teams[p.t].bot || this.auto)) p.dir = any(); }
      if (p.left <= 0 || this.teams[1 - p.t].bot && p.left < hw || this.auto) { if (!p.dive && (p.left <= 0 || this.teams[1 - p.t].bot || this.auto)) p.dive = any(); }
      if (p.dir && p.dive) { const same = p.dir === p.dive, c = this.penChance(p.taker, p.gk, same, p.kind) * (p.sure ? 1.5 : 1); p.res = this.r() < c ? 'goal' : same ? 'save' : 'wide'; const sv = p.kind && p.res === 'goal' && this.mom(1 - p.t, 'save'); if (sv) { p.res = 'save'; p.dive = p.dir; this.fire(1 - p.t, sv, p.gk); } p.done = 2.3; }
    }
    penEnd() {
      const p = this.pen, t = p.t; this.pen = null; if (p.so) { this.ev(p.res === 'goal' ? 'sogoal' : 'somiss', t, p.taker, { res: p.res, gk: p.gk }); this.soNext(t, p.res === 'goal'); return; }
      const T = this.teams[t]; T.st.shots++; T.st.xg += p.kind === 'one' ? .45 : p.kind ? .09 : .77; p.taker.sh++; if (p.res !== 'wide') T.st.on++;
      if (p.res === 'goal') this.goal(t, p.taker, p.assist || null, true); else { this.ev('penmiss', t, p.taker, { res: p.res, gk: p.gk, kind: p.kind }); if (p.res === 'save') { p.gk.sv++; this.corner(t, W / 2 + 5); } else this.setDead('goalkick', 1 - t, p.gk, this.lx(t, 100), W / 2, 1.2); }
    }
    startShootout() { this.phase = 'pens'; this.pens = { g: [0, 0], n: [0, 0], log: [[], []], first: this.r() < .5 ? 0 : 1 }; this.ev('shootout', -1); if (this.auto || this.noSo) return this.startPen(this.pens.first, { k: 0 }); this.ball.c = null; this.ball.fly = null; this.dead = null; for (const T of this.teams) for (const o of T.pl) o.vx = o.vy = 0; this.soPick = { left: SOT, age: 0, ok: [false, false] }; }
    // очередь на серию: сначала как расставил тренер, остальные по навыку
    soList(t) { const T = this.teams[t], l = this.act(t).slice().sort((a, b) => this.pk(b) - this.pk(a)), q = (T.so || []).map(id => l.find(o => o.p.id === id)).filter(Boolean); return [...q, ...l.filter(o => !q.includes(o))]; }
    soOrder(t, ids) { if (this.soPick && !this.soPick.ok[t] && Array.isArray(ids)) this.teams[t].so = [...new Set(ids.map(Number))].slice(0, 11); }
    soGo(t) { if (this.soPick) this.soPick.ok[t] = true; }
    soStep(dt) { const q = this.soPick; q.age += dt; q.left -= dt; if (q.left > 0 && !this.teams.every((T, i) => q.ok[i] || T.bot && q.age > 2.5)) return; this.soPick = null; this.startPen(this.pens.first, { k: 0 }); }
    soNext(t, ok) {
      const P = this.pens; P.n[t]++; P.log[t].push(ok); if (ok) P.g[t]++; const left = i => Math.max(0, 5 - P.n[i]);
      const dec = (P.n[0] <= 5 && P.n[1] <= 5) ? (P.g[0] > P.g[1] + left(1) || P.g[1] > P.g[0] + left(0)) : P.n[0] === P.n[1] && P.g[0] !== P.g[1];
      if (dec) { this.finish(P.g[0] > P.g[1] ? 0 : 1); return; } const nx = 1 - t; this.startPen(nx, { k: P.n[nx] });
    }
    finish(w) { this.over = true; this.phase = 'end'; this.winner = w; this.ev('end', w); }

    // ---------- Бот-тренер ----------
    bot(T) {
      const t = T.i, diff = this.score[t] - this.score[1 - t], m = this.minute(), avg = this.act(t).reduce((s, o) => s + o.e, 0) / Math.max(1, this.act(t).length);
      for (const o of T.pl.slice()) { const hurt = o.off && o.why === 'inj', tired = !o.off && o.role !== 'GK' && m > 55 && (o.e < 62 || o.yel && o.e < 70); if ((hurt || tired) && T.subs < this.maxSubs(t)) { const c = T.bench.filter(q => (q.p.pos === 'GK') === (o.role === 'GK')).sort((a, b) => b.p.ovr * fit(b.p, o.role) - a.p.ovr * fit(a.p, o.role))[0]; if (c && (hurt || c.p.ovr * fit(c.p, o.role) > o.p.ovr * (.72 + o.e / 400))) { this.sub(t, o, c); break; } } }
      T.tacticCd = 9 + this.r() * 8; let k = T.order; const men = this.act(t).length - this.act(1 - t).length;
      if (men < 0) k = diff < 0 && m > 70 ? 'attack' : 'counter'; else if (diff < 0 && m > 62) k = avg > 60 && this.r() < .45 ? 'press' : 'attack'; else if (diff > 1 && m > 75) k = 'bus'; else if (diff > 0 && m > 66) k = this.r() < .5 ? 'counter' : 'hold'; else if (avg < 50) k = 'hold';
      else if (this.r() < .3) { const o = this.T(1 - t).o; k = this.r() < .4 ? null : o.line > 2 && o.mood > 2 ? 'counter' : o.press > 2 ? 'hold' : o.line < 2 ? 'press' : null; }
      this.setOrder(t, k);
    }

    // ---------- Главный шаг ----------
    step() {
      const dt = DT; if (this.over || this.waitHalf) return; this.real += dt; const b = this.ball;
      if ((this.coachT -= dt) <= 0) { this.coachT = .5; this.coaches(); }
      if (this.inj) return this.injStep(dt); if (this.pick) return this.pickStep(dt); if (this.soPick) return this.soStep(dt); if (this.pen) return this.penStep(dt); if (this.var) return this.varStep(dt);
      if (this.clockHold > 0) { this.clockHold -= dt; const c = this.cele; if (c && c.o) { const cx = c.t ? 8 : L - 8, cy = c.o.y < W / 2 ? 6 : W - 6; for (const o of this.act(c.t)) { if (o.role === 'GK') continue; const a = o.slot * .9, tx = o === c.o ? cx : cx + DM.cos(a) * 4, ty = o === c.o ? cy : cy + DM.sin(a) * 4; const dx = tx - o.x, dy = ty - o.y, d = hyp(dx, dy) || 1, v = Math.min(11, d * 3); o.vx = dx / d * v; o.vy = dy / d * v; o.x = clamp(o.x + o.vx * dt, 1, L - 1); o.y = clamp(o.y + o.vy * dt, 1, W - 1); } } if (this.clockHold <= 0) { this.clockHold = 0; this.cele = null; if (this.score[0] + this.score[1]) this.kickoff(this.nextKick, true); } return; }
      this.t += dt; this.play += dt; const len = this.phase === 'extra' ? EXTRA : HALF;
      // раздаём в спокойный момент: не во время удара, стандарта или атаки и не под самый свисток
      if (this.play >= this.nextDeal && this.t > 1 && len - this.t > 5) { const hot = b.fly && b.fly.kind === 'shot' || this.dead && this.dead.kind !== 'throw' && this.dead.kind !== 'goalkick' || b.c && this.lx(b.c.team, b.c.x) > 72; if (!hot || this.play > this.nextDeal + 5 && !(b.fly && b.fly.kind === 'shot')) return this.deal(); }
      const pt = b.c ? b.c.team : b.fly ? b.fly.team : -1; if (pt >= 0) this.teams[pt].st.poss += dt;
      for (const T of this.teams) { if (T.lock > 0) T.lock -= dt; this.fxTick(T, dt); for (const o of T.pl) if (o.star > 0) o.star -= dt; if (T.brk > 0) T.brk -= dt; if (T.lost > 0) T.lost -= dt; if (T.bot) { T.tacticCd -= dt; if (T.tacticCd <= 0) this.bot(T); } }
      if (this.r() < dt * .00055) { const all = [...this.act(0), ...this.act(1)].filter(o => o.role !== 'GK' && o !== b.c && !(b.fly && (b.fly.to === o || b.fly.by === o)) && !(this.dead && this.dead.o === o)); const o = all[Math.floor(this.r() * all.length)]; if (o) this.injure(o); }
      this.move(dt);
      if (this.dead) {
        const d = this.dead; d.left -= dt; if (d.o.off) d.o = this.near(d.t, d.x, d.y, d.kind !== 'goalkick')[0]; if (d.left <= 0) { const o = d.o; o.x = clamp(d.x, .3, L - .3); o.y = clamp(d.y, .3, W - .3); this.dead = null; b.x = d.x; b.y = d.y; this.assist = null; this.last = o; if (d.kind === 'corner') this.cross(o, true); else if (d.kind === 'fk') { if (d.sure && !this.auto && this.human(d.t)) { this.teams[d.t].duels--; this.duel(o, 'fk'); this.pen.sure = true; } else if (T2(this, d.t)) this.duel(o, 'fk'); else this.shoot(o, 'fk', d.sure ? 2.6 : 1); } else { this.give(o); o.safe = .8; o.think = .15; this.teams[d.t].brk = 0; } }
      } else if (b.fly) {
        const f = b.fly; f.t += dt; const k = Math.min(1, f.t / f.dur); b.x = f.x0 + (f.x1 - f.x0) * k; b.y = f.y0 + (f.y1 - f.y0) * k; b.z = f.z0 + (f.z1 - f.z0) * k + f.arc * 4 * k * (1 - k);
        if (f.kind === 'shot' && f.res !== 'block') { const g = f.gk, ty = f.res === 'save' ? f.y1 : W / 2 + f.side * 2; g.y += (ty - g.y) * Math.min(1, dt * (f.res === 'save' ? 11 : 4)); } if (f.clr) { const z = f.clr, a = Math.min(1, dt * 14); z.x += (f.x1 - z.x) * a; z.y += (f.y1 - z.y) * a; } if (k >= 1) this.arrive(f);
      } else if (b.c) { const o = b.c; if (o.off) { b.c = null; } else { const v = hyp(o.vx, o.vy) || 1; b.x = o.x + o.vx / v * .9; b.y = o.y + o.vy / v * .9; if (o.safe > 0) o.safe -= dt; this.tackle(dt); if (b.c === o) { o.think -= dt; if (o.think <= 0) this.decide(o); } } }
      else { const [a, da] = this.near(0, b.x, b.y), [c, dc] = this.near(1, b.x, b.y); if (Math.min(da, dc) < 1.6) this.give(da < dc ? a : c); }
      if (this.act(0).length < 7 || this.act(1).length < 7) return this.finish(this.act(0).length < 7 ? 1 : 0);
      // конец тайма: не свистим посреди опасной атаки
      if (this.t >= len) { const hot = b.fly && b.fly.kind === 'shot' || this.dead && (this.dead.kind === 'corner' || this.dead.kind === 'fk') || b.c && this.lx(b.c.team, b.c.x) > 74; if ((!hot || this.t > len + 7) && !this.pen && !this.clockHold && !this.var) this.whistle(); }
    }
    whistle() {
      if (this.phase === 'first') { this.waitHalf = 'half'; this.ev('half', -1); }
      else if (this.score[0] !== this.score[1]) this.finish(this.score[0] > this.score[1] ? 0 : 1);
      else if (this.phase === 'second') { this.waitHalf = 'extra'; this.ev('toextra', -1); }
      else this.startShootout();
    }
    resume() {
      const h = this.waitHalf; this.waitHalf = false; this.t = 0; this.phase = h === 'half' ? 'second' : 'extra'; for (const T of this.teams) for (const o of T.pl) o.e = Math.min(100, o.e + (h === 'half' ? 9 : 4));
      this.dead = null; this.cele = null; this.kickoff(this.r() < .5 ? 0 : 1, true);
    }
    // оценка игрока за матч, 4..10
    rate(o) { const w = this.winner === o.team ? .3 : -.2, ga = this.score[1 - o.team]; let v = 6.3 + o.g * 1.1 + o.a * .7 + o.sh * .07 + o.tk * .11 + (o.pk / Math.max(6, o.ps) - .8) * 2.2 + w - (o.yel ? .4 : 0) - (o.why === 'red' ? 1.5 : 0); if (o.role === 'GK') v = 6.4 + o.sv * .35 - ga * .35 + w; else if (['CB', 'LB', 'RB'].includes(o.role)) v += ga === 0 ? .7 : -ga * .15; return clamp(v, 4, 10); }
    // прогон без графики
    run() { this.auto = true; let n = 0; while (!this.over && n++ < 40000) { if (this.waitHalf) this.resume(); this.step(); } return this; }
  }
  const api = { Match, FORMATIONS, fit, rng, L, W, DT, HALF, EXTRA, INJ, HURT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
