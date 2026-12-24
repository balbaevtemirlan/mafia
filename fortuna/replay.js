// Экран повтора над полем: удары глазами бьющего, офсайдные линии, рука и фол в VAR
(function (root) {
  const { L, W } = Engine, HW = 3.66, HT = 2.44, lerp = (a, b, k) => a + (b - a) * k, cl = v => v < 0 ? 0 : v > 1 ? 1 : v, ease = k => k * k * (3 - 2 * k);
  class Replay {
    constructor(box) { this.box = box; this.cv = box.querySelector('canvas'); this.c = this.cv.getContext('2d'); this.h = box.querySelector('.pt'); this.lab = box.querySelector('.pv'); this.m = null; this.s = null; this.time = 0; }
    bind(m, kits, stage) { this.m = m; this.kits = kits; this.stage = stage; this.s = null; this.last = null; this.pass = null; this.v = null; this.box.hidden = true; }
    // после каждого шага матча: ловим начало удара и запоминаем расстановку в момент паса
    snap() {
      const m = this.m, f = m.ball.fly; if (f && f !== this.last) { this.last = f; if (f.kind === 'shot') this.shot(f); else if (f.to) this.pass = { to: f.to, t: f.team, bx: f.x0, pl: this.freeze() }; }
      if (m.var && m.var !== this.v) { this.v = m.var; this.check(m.var); } if (!m.var) this.v = null;
    }
    freeze() { return this.m.teams.flatMap(T => T.pl.filter(o => !o.off).map(o => ({ o, x: o.x, y: o.y }))); }
    side(t) { return this.stage.ver ? (t ? 'top' : 'low') : 'top'; }
    open(s, title) { this.s = s; s.t = 0; this.h.innerHTML = title; this.lab.hidden = true; this.lab.className = 'pv'; this.box.hidden = false; const fr = this.stage.free, sd = fr > 210; this.box.classList.toggle('side', sd); this.box.style.setProperty('--fr', Math.min(420, fr - 18) + 'px'); this.box.classList.toggle('low', !sd && this.stage.ver && s.team === 0); this.box.classList.toggle('var', s.k !== 'shot'); const b = this.cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); this.w = b.width || 300; this.hh = b.height || 170; this.cv.width = this.w * d; this.cv.height = this.hh * d; this.d = d; }
    say(t, cls) { if (this.lab.textContent !== t || this.lab.hidden) { this.lab.textContent = t; this.lab.className = 'pv ' + (cls || ''); this.lab.hidden = false; } }
    shot(f) {
      const t = f.team, sg = t ? -1 : 1, y = v => (v - W / 2) * sg, r = Math.random(); if (this.v) return;
      const s = { k: 'shot', f, team: t, y0: y(f.y0), y1: y(f.y1), z1: f.z1, side: Math.sign(y(f.y1)) || 1, dist: Math.round(Math.hypot((t ? 0 : L) - f.x0, W / 2 - f.y0)), live: true, wrong: r < .34 };
      this.open(s, `<b>${UI.esc(f.from.p.short)}</b> бьёт, ${s.dist} м`);
    }
    check(v) { this.open({ k: v.kind === 'off' ? 'off' : v.kind === 'foul' ? 'foul' : 'hand', team: v.t, v, snap: this.pass && this.pass.t === v.t ? this.pass : null, all: this.freeze() }, `<i>VAR</i> ${{ off: 'Был ли офсайд?', hand: 'Была ли рука?', foul: 'Был ли фол в атаке?', pen: 'Рука в штрафной?' }[v.kind]}`); Sound.blip(880, .3, .06, 'sine'); }
    offside(e) { if (this.v || this.s && this.s.k !== 'shot' || !this.pass || this.pass.to !== e.pl) return; this.open({ k: 'off', team: e.team, snap: this.pass, real: true, o: e.pl, life: 2.7 }, '<b>Офсайд</b>'); }
    foul(e) { if (this.v || this.s && this.s.k !== 'shot') return; this.open({ k: 'foul', team: 1 - e.team, def: e.pl, o: e.on, real: true, life: 2.6 }, `<b>Фол</b> ${UI.esc(e.pl.p.short)}`); }
    draw(dt) {
      const s = this.s; if (!s) return; s.t += dt; this.time += dt; const c = this.c; c.setTransform(this.d, 0, 0, this.d, 0, 0); c.clearRect(0, 0, this.w, this.hh);
      if (s.k === 'shot') this.dShot(s, dt); else { if (s.v && this.m.var !== s.v) { s.gone = (s.gone || 0) + dt; if (s.gone > .7) return this.close(); } if (s.life && s.t > s.life) return this.close(); s.k === 'off' ? this.dOff(s) : this.dClose(s); }
    }
    close() { this.s = null; this.box.hidden = true; }

    // ---------- Удар: вид на ворота ----------
    dShot(s, dt) {
      const f = s.f; if (s.live && f.t >= f.dur - .001 || s.live && this.m.ball.fly !== f) { s.live = false; s.a = 0; } if (!s.live) s.a += dt;
      let k, after; if (s.live) { k = cl(f.t / f.dur); after = 0; } else if (s.a < .75) { k = 1; after = s.a / .75; } else if (s.a < 2.75) { const q = (s.a - .75) / 1.5; k = cl(q); after = cl((s.a - 2.25) / .5); if (!s.rep) { s.rep = true; this.lab.hidden = true; this.h.innerHTML = '<i>Повтор</i> ' + this.h.innerHTML; } } else { k = 1; after = 1; if (s.a > 3.7) return this.close(); }
      const c = this.c, w = this.w, h = this.hh, m = w / 14.6, base = h * .66, X = y => w / 2 + y * m, Y = z => base - z * m, kt = this.kits[s.team], kg = this.kits[1 - s.team];
      c.fillStyle = '#0d0a1f'; c.fillRect(0, 0, w, base); const r = Engine.rng(9); for (let y = 4; y < base - 8; y += 7) for (let x = y % 2 * 3; x < w; x += 7) { const u = r(); c.fillStyle = u < .45 ? Avatar.mix(kt.a, '#0d0a1f', .5) : u < .8 ? Avatar.mix(kg.a, '#0d0a1f', .5) : '#3d3763'; c.fillRect(x, y + Math.sin(this.time * 3 + u * 40), 4, 4); }
      const g = c.createLinearGradient(0, base, 0, h); g.addColorStop(0, '#0f7446'); g.addColorStop(1, '#17a061'); c.fillStyle = g; c.fillRect(0, base, w, h - base); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, base); c.lineTo(w, base); c.moveTo(X(-9.2), base); c.lineTo(X(-11.4), h * .84); c.lineTo(X(11.4), h * .84); c.lineTo(X(9.2), base); c.stroke();
      // ворота
      const hit = k >= 1, bar = f.res === 'post' && Math.abs(s.z1 - HT) < .01; c.fillStyle = 'rgba(12,8,30,.5)'; c.fillRect(X(-HW), Y(HT), HW * 2 * m, HT * m); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = .7; const bul = f.res === 'goal' && hit ? Math.sin(cl(after * 1.6) * Math.PI) * 5 : 0;
      for (let i = 0; i <= 22; i++) { const y = -HW + i / 22 * HW * 2, d = Math.max(0, 1 - Math.abs(y - s.y1) / 1.6) * bul * s.side; c.beginPath(); c.moveTo(X(y), Y(HT)); c.quadraticCurveTo(X(y) + d, Y(HT / 2) + bul * .4, X(y), base); c.stroke(); } for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(X(-HW), Y(i / 8 * HT)); c.lineTo(X(HW), Y(i / 8 * HT)); c.stroke(); }
      // вратарь
      const D = f.res === 'goal' ? (s.wrong ? -s.side : s.side) : f.res === 'save' ? (Math.abs(s.y1) < .7 ? 0 : s.side) : f.res === 'wide' && Math.abs(s.y1) > 5 ? 0 : s.side, kk = ease(cl((k - .28) / .72)), reach = f.res === 'save' ? Math.max(0, Math.abs(s.y1) - 1.75) : f.res === 'goal' ? Math.min(1.1, Math.max(0, Math.abs(s.y1) - 2.4)) : 1.1, kx = X(D * reach * kk + Math.sin(this.time * 5) * .06), jump = Math.sin(kk * Math.PI * .6) * (f.res === 'save' ? Math.max(0, s.z1 - .5) : .35);
      const gk = () => { c.fillStyle = 'rgba(8,20,30,.4)'; c.beginPath(); c.ellipse(kx, base + 3, m * .7, m * .14, 0, 0, 7); c.fill(); Figure.keeper(c, f.gk.p, kg, kx, base - jump * m + 2, m * 1.95, D * kk * (f.res === 'save' ? Math.min(1.35, .5 + Math.abs(s.y1) * .3) : 1.15), .25 + kk * .75); };
      // мяч
      const x0 = w / 2 + Math.max(-5.4, Math.min(5.4, s.y0 * .45)) * m, y0 = h * .97, q = f.res === 'block' ? k * .3 : k, e = 1 - Math.pow(1 - q, 1.5); let bx = lerp(x0, X(s.y1), e), by = lerp(y0, Y(s.z1), e) - Math.sin(q * Math.PI) * m * .5, R = lerp(m * .62, m * .2, e);
      if (hit && after) { const a = ease(after); if (f.res === 'goal') by = lerp(by, base - R, a * a); else if (f.res === 'post') { bx += -s.side * a * m * (bar ? .4 : 2.2); by = lerp(by, bar ? base + m * .9 : base + m * .5, a); R *= 1 + a * .5; } else if (f.res === 'save' && s.z1 > .9) { bx += s.side * a * m * 1.3; by -= Math.sin(a * 2) * m * .5; } else if (f.res === 'wide') { bx += s.side * a * m * 1.4; by -= a * m * .3; R *= 1 - a * .4; } else if (f.res === 'block') { bx += s.side * a * m * 4; by -= Math.sin(a * 2.4) * m * 2; } }
      const inNet = f.res === 'goal' && hit; const ball = () => { c.fillStyle = 'rgba(8,20,30,.35)'; c.beginPath(); c.ellipse(bx + 2, Math.max(by + R, lerp(h * .985, base, e)), R, R * .3, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.strokeStyle = '#1c1433'; c.lineWidth = 1.3; c.beginPath(); c.arc(bx, by, R, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#1c1433'; for (let i = 0; i < 3; i++) { const a = i * 2.1 + e * 12; c.beginPath(); c.arc(bx + Math.cos(a) * R * .55, by + Math.sin(a) * R * .55, R * .24, 0, 7); c.fill(); } };
      const path = () => { c.setLineDash([3, 5]); c.strokeStyle = 'rgba(255,207,63,.95)'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 20; i++) { const z = q * i / 20, u = 1 - Math.pow(1 - z, 1.5); c.lineTo(lerp(x0, X(s.y1), u), lerp(y0, Y(s.z1), u) - Math.sin(z * Math.PI) * m * .5); } c.stroke(); c.setLineDash([]); };
      if (inNet) ball(); const frame = () => { const fl = f.res === 'post' && hit && after < .8 ? '#ff2e5f' : '#fff'; c.strokeStyle = '#fff'; c.lineWidth = Math.max(3, m * .16); c.lineJoin = 'round'; c.beginPath(); c.moveTo(X(-HW), base); c.lineTo(X(-HW), Y(HT)); c.lineTo(X(HW), Y(HT)); c.lineTo(X(HW), base); c.stroke(); if (fl !== '#fff') { c.strokeStyle = fl; c.lineWidth += 2; c.beginPath(); if (bar) { c.moveTo(X(-HW), Y(HT)); c.lineTo(X(HW), Y(HT)); } else { c.moveTo(X(s.side * HW), base); c.lineTo(X(s.side * HW), Y(HT)); } c.stroke(); } };
      frame(); gk(); if (f.res === 'block') { const d = this.m.near(1 - s.team, f.x1, f.y1, true)[0]; if (d) Figure.man(c, (s.d = s.d || d).p, kg, Math.max(w * .2, Math.min(w * .8, lerp(x0, X(s.y1), .5))), h * .93, m * 3.6, 0, { l: [-1.6, 0], r: [1.4, -.2], L: [-2.2, -2.6], R: [2.2, -2.6] }); } path(); if (!inNet) ball();
      if (hit && (s.a < .75 || s.a > 2.25)) this.say(f.res === 'goal' ? 'Гол!' : f.res === 'save' ? 'Сэйв!' : f.res === 'post' ? (bar ? 'Перекладина!' : 'Штанга!') : f.res === 'block' ? 'Блок!' : Math.abs(s.y1) < 3.7 ? 'Выше ворот' : 'Мимо', f.res === 'goal' ? 'ok' : f.res === 'post' ? 'hot' : '');
    }

    // ---------- Офсайд: вид сверху, две линии и сантиметры ----------
    scene(s) {
      if (s.sc) return s.sc; const t = s.team, lx = x => t ? L - x : x, ly = y => t ? W - y : y, src = (s.snap ? s.snap.pl : s.all) || this.freeze(), who = s.o || s.v.o, def = src.filter(q => q.o.team !== t).map(q => lx(q.x)).sort((a, b) => b - a), line = Math.max(def[1] || 88, L / 2);
      const pts = src.map(q => ({ o: q.o, x: lx(q.x), y: ly(q.y) })); let a = pts.find(q => q.o === who); if (!a) { a = { o: who, x: line, y: W / 2 }; pts.push(a); } const mg = s.real ? Math.max(.3, a.x - line) : .06 + s.v.m * .5; if (!s.real) a.x = line + (s.v.ok ? -mg : mg); for (const q of pts) if (q !== a && q.o.team === t && q.x > line - .5) q.x = line - 1.5 - Math.random() * 3; const near = pts.find(q => q.o.team !== t && Math.abs(q.x - line) < .01) || pts[0];
      return s.sc = { pts, a, line, mg, near };
    }
    dOff(s) {
      const c = this.c, w = this.w, h = this.hh, q = this.scene(s), T = s.real ? s.t * 1.7 : s.t, z = lerp(w / 44, w / 20, ease(cl(T / 1.3))), cx = q.line + 1.5, cy = lerp((q.a.y + q.near.y) / 2, q.a.y, .5), X = x => w / 2 + (x - cx) * z, Y = y => h * .52 + (y - cy) * z;
      for (let i = 0; i < 14; i++) { c.fillStyle = i % 2 ? '#138350' : '#0f6e42'; c.fillRect(X(i * 7.5), 0, 7.6 * z, h); } c.fillStyle = '#0d0a1f'; c.fillRect(X(L), 0, w, h); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2; c.strokeRect(X(L - 16.5), Y(W / 2 - 20.16), 16.5 * z, 40.32 * z); c.strokeRect(X(L - 5.5), Y(W / 2 - 9.16), 5.5 * z, 18.32 * z); c.beginPath(); c.moveTo(X(L), 0); c.lineTo(X(L), h); c.stroke();
      const H = Math.max(30, z * 2.6); for (const p of q.pts.slice().sort((a, b) => a.y - b.y)) { const x = X(p.x), y = Y(p.y); if (x < -40 || x > w + 40 || y < -20 || y > h + 60) continue; const im = this.stage.sprite(p.o), iw = im.width / im.height * H * 1.05; c.fillStyle = 'rgba(8,20,30,.4)'; c.beginPath(); c.ellipse(x, y, H * .3, H * .11, 0, 0, 7); c.fill(); c.drawImage(im, x - iw / 2, y - H * 1.02, iw, H * 1.05); }
      const ln = (x, col, k) => { if (k <= 0) return; c.strokeStyle = col; c.lineWidth = 2.5; c.shadowColor = col; c.shadowBlur = 8; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h * cl(k)); c.stroke(); c.shadowBlur = 0; }; ln(X(q.line), '#3fa2ff', (T - 1.3) / .7); ln(X(q.a.x), '#ff2e5f', (T - 2) / .7);
      const over = q.a.x > q.line, cm = q.mg >= 1 ? q.mg.toFixed(1).replace('.', ',') + ' м' : Math.round(q.mg * 100) + ' см', done = s.real ? T > 2.7 : s.v.left < 1.7; if (done) this.say(over ? `Офсайд, ${cm}` : `Чисто, ${cm} до линии`, over ? 'bad' : 'ok'); else if (T > 2) this.say(`${Math.floor(Math.random() * 60)} см`, 'roll');
    }

    // ---------- Рука и фол: крупный план, кадр ходит туда-сюда ----------
    dClose(s) {
      const c = this.c, w = this.w, h = this.hh, t = s.team, v = s.v, done = s.real ? s.t > 1.5 : v.left < 1.7, foul = s.k === 'foul', bad = s.real ? true : v.kind === 'pen' ? v.ok : !v.ok, sw = done ? 1 : .84 * Math.abs(((s.t * (s.real ? .75 : .52)) % 2) - 1), base = h * .9, H = h * .78;
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#15102e'); g.addColorStop(.55, '#0f5c39'); g.addColorStop(1, '#159157'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, h * .7); c.lineTo(w, h * .7); c.stroke();
      const pick = (tm, no) => this.m.act(tm).filter(o => o.role !== 'GK' && o !== no).sort((a, b) => Math.hypot(a.x - this.m.ball.x, a.y - this.m.ball.y) - Math.hypot(b.x - this.m.ball.x, b.y - this.m.ball.y))[0]; let px, py;
      const ball = (x, y, R) => { c.fillStyle = '#fff'; c.strokeStyle = '#1c1433'; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#1c1433'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x + Math.cos(i * 2.1 + sw * 5) * R * .55, y + Math.sin(i * 2.1 + sw * 5) * R * .55, R * .24, 0, 7); c.fill(); } };
      if (foul) { // нападающий бежит, соперник рядом; для проверки фола в атаке роли обратные
        const A = s.real ? s.o : (s.d = s.d || pick(1 - t)), B = s.real ? s.def : v.o, ka = this.kits[A.team], kb = this.kits[B.team], ax = w * .6, fall = done && bad ? .5 : sw * .1, bx = lerp(w * .16, w * (bad ? .47 : .36), sw); Figure.man(c, A.p, ka, ax, base, H, fall, { l: [-1.5 - sw * .5, -.3 + sw * -.5], r: [1.3, 0], L: [-2.3, -3.4 - fall * 2], R: [2.3, -4.2 - fall * 2], dir: 1 }); ball(w * .75 + sw * w * .05, base - 7, H * .065); Figure.man(c, B.p, kb, bx, base + 3, H * .97, .22 + sw * .3, { l: [-.9, .1], r: [2.5, -.55], L: [-2.4, -4.4], R: [1.7, -2.7], dir: 1 }); px = bad ? ax - H * .2 : lerp(bx + H * .4, ax - H * .2, .5); py = base - H * .11;
      } else { const o = v.kind === 'pen' ? (s.d = s.d || pick(1 - t)) : v.o, k = this.kits[o.team], x = w * .42, hx = x + H * .34, hy = base - H * .62; Figure.man(c, o.p, k, x, base, H, -.05, { l: [-1.1, 0], r: [1.2, 0], L: [-1.9, -2.2], R: [2.55, -4.6], dir: 1 }); const ex = bad ? hx + H * .04 : x + H * .24, ey = bad ? hy : base - H * .42; ball(lerp(w * 1.02, ex, sw), lerp(h * .12, ey, sw), H * .075); px = ex; py = ey; }
      const R = H * (done ? .17 : .24 + Math.sin(this.time * 5) * .02), col = done ? (bad ? '#ff2e5f' : '#2de08a') : '#ffcf3f'; c.strokeStyle = col; c.lineWidth = 3; c.shadowColor = col; c.shadowBlur = 10; c.beginPath(); c.arc(px, py, R, 0, 7); c.stroke(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + (done ? 0 : this.time); c.beginPath(); c.moveTo(px + Math.cos(a) * R * 1.05, py + Math.sin(a) * R * 1.05); c.lineTo(px + Math.cos(a) * R * 1.35, py + Math.sin(a) * R * 1.35); c.stroke(); } c.shadowBlur = 0;
      if (done) this.say(foul ? (bad ? 'Фол был' : 'Чисто сыграно') : bad ? 'Рука!' : 'Руки нет', bad ? 'bad' : 'ok'); else if (!s.real) this.say('Смотрим повтор', 'roll');
    }
  }
  root.Replay = Replay;
})(window);
