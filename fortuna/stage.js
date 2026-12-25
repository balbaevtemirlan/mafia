// Отрисовка поля, трибун, фигурок и пенальти
(function (root) {
  const { L, W } = Engine, A = Avatar, INK = A.INK, M = 8.6;
  const lerp = (a, b, k) => a + (b - a) * k;
  const ADS = ['ФОРТУНА ФК', 'КРУТИ КОЛЕСО', 'ТРИ ЖИЗНИ', 'НОЧНАЯ ЛИГА', 'СУДЬЯ НА МЫЛО', 'ОВЕРТАЙМ-КАФЕ'], ADC = ['#ff2e5f', '#2f6bff', '#ffcf3f', '#f4f1ff', '#13c8a8', '#ff7a2f'];

  class Stage {
    constructor(cv, match, kits) { this.cv = cv; this.c = cv.getContext('2d'); this.m = match; this.kits = kits; this.spr = new Map(); this.conf = []; this.trail = []; this.jump = 0; this.shake = 0; this.time = 0; this.resize(); }
    resize() {
      const box = this.cv.parentElement.getBoundingClientRect(), w = Math.max(280, box.width), h = Math.max(150, box.height), ver = Opt.vertical(w, h); this.ver = ver;
      const bw = ver ? W + 2 * M : L + 2 * M, bh = ver ? L + 2 * M : W + 2 * M, s = Math.min(w / bw, h / bh), d = Math.min(2, devicePixelRatio || 1);
      this.s = s; this.d = d; this.w = Math.round(bw * s); this.h = Math.round(bh * s); this.cv.width = this.w * d; this.cv.height = this.h * d; this.cv.style.width = this.w + 'px'; this.cv.style.height = this.h + 'px';
      this.fig = Math.max(ver ? 29 : 25, 4.7 * s); this.free = (w - this.w) / 2; this.spr.clear(); this.bg = [this.ground(0), this.ground(1)];
    }
    P(x, y) { const s = this.s; return this.ver ? [(M + y) * s, (M + L - x) * s] : [(M + x) * s, (M + y) * s]; }
    field(c) { const k = this.s * this.d, o = M * k; if (this.ver) c.setTransform(0, -k, k, 0, o, o + L * k); else c.setTransform(k, 0, 0, k, o, o); }
    ground(fr) {
      const cv = document.createElement('canvas'); cv.width = this.cv.width; cv.height = this.cv.height; const c = cv.getContext('2d'), r = Engine.rng(77); this.field(c);
      c.fillStyle = '#0d0a1f'; c.fillRect(-M - 1, -M - 1, L + 2 * M + 2, W + 2 * M + 2);
      // трибуны: ряды и болельщики в цветах команд
      const dk = q => A.mix(q, '#0d0a1f', .42), cols = [dk(this.kits[0].a), dk(this.kits[1].a)];
      for (let ring = 0; ring < 5; ring++) {
        const o = 3.6 + ring * 1.08; c.strokeStyle = ring % 2 ? '#17122f' : '#120e26'; c.lineWidth = 1.08; c.strokeRect(-o, -o, L + 2 * o, W + 2 * o);
        const per = 2 * (L + 2 * o + W + 2 * o); for (let q = 0; q < per; q += 1.02) {
          if (r() < .1) { r(); r(); r(); continue; } let x, y, z = q; if (z < L + 2 * o) { x = -o + z; y = -o; } else if ((z -= L + 2 * o) < W + 2 * o) { x = L + o; y = -o + z; } else if ((z -= W + 2 * o) < L + 2 * o) { x = L + o - z; y = W + o; } else { z -= L + 2 * o; x = -o; y = W + o - z; }
          const side = x < L / 2 ? 0 : 1, u = r(), v = r(), jig = (r() - .5) * .3 + (fr ? (u < .5 ? .34 : -.34) : 0); c.fillStyle = u < .62 ? cols[side] : u < .72 ? '#6d5a2a' : u < .9 ? '#4b4475' : '#8d86b8'; c.beginPath(); c.arc(x + (this.ver ? jig : 0), y + (this.ver ? 0 : jig), .4 + v * .1, 0, 7); c.fill();
        }
      }
      // щиты
      const strip = (x, y, w, h, rot) => { const n = Math.round(w / 17.5), sw = w / n; c.save(); c.translate(x, y); c.rotate(rot); for (let i = 0; i < n; i++) { const k = ((i + Math.round(x + y)) % 6 + 6) % 6, col = ADC[k]; c.fillStyle = col; c.fillRect(i * sw, 0, sw + .05, h); c.fillStyle = ['#ffcf3f', '#f4f1ff', '#13c8a8'].includes(col) ? INK : '#fff'; c.font = '700 1.2px Tektur, "Exo 2", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.translate(i * sw + sw / 2, h / 2 + .06); c.scale(1, 1); c.fillText(ADS[k], 0, 0); c.restore(); } c.restore(); };
      strip(-2.9, -3.05, L + 5.8, 1.5, 0); strip(-2.9, W + 1.55, L + 5.8, 1.5, 0); strip(-1.55, -1.6, W + 3.2, 1.4, Math.PI / 2); strip(L + 1.55, W + 1.6, W + 3.2, 1.4, -Math.PI / 2);
      // газон
      c.shadowColor = '#7dffb0'; c.shadowBlur = 26; c.fillStyle = '#127a48'; c.fillRect(-1.55, -1.55, L + 3.1, W + 3.1);
      c.shadowBlur = 0; for (let i = 0; i < 14; i++) { c.fillStyle = i % 2 ? '#117a49' : '#0d683d'; c.fillRect(i * 7.5, 0, 7.55, W); }
      c.globalAlpha = .1; c.fillStyle = '#fff6a8'; for (let i = 0; i < 7; i += 2) c.fillRect(0, i * W / 7, L, W / 7); c.globalAlpha = 1;
      // четыре прожектора заливают газон, края уходят в темноту
      c.globalCompositeOperation = 'lighter'; for (const [x, y] of [[14, 8], [L - 14, 8], [14, W - 8], [L - 14, W - 8], [L / 2, W / 2]]) { const g = c.createRadialGradient(x, y, 0, x, y, 40); g.addColorStop(0, 'rgba(190,255,190,.17)'); g.addColorStop(1, 'rgba(120,255,190,0)'); c.fillStyle = g; c.fillRect(-1.5, -1.5, L + 3, W + 3); } c.globalCompositeOperation = 'source-over';
      const g = c.createRadialGradient(L / 2, W / 2, 22, L / 2, W / 2, 70); g.addColorStop(0, 'rgba(8,6,30,0)'); g.addColorStop(1, 'rgba(8,6,30,.7)'); c.fillStyle = g; c.fillRect(-1.55, -1.55, L + 3.1, W + 3.1);
      // разметка
      c.strokeStyle = 'rgba(255,255,255,.92)'; c.lineWidth = .28; c.strokeRect(0, 0, L, W); c.beginPath(); c.moveTo(L / 2, 0); c.lineTo(L / 2, W); c.stroke(); c.beginPath(); c.arc(L / 2, W / 2, 9.15, 0, 7); c.stroke();
      c.fillStyle = '#fff'; for (const x of [L / 2, 11, L - 11]) { c.beginPath(); c.arc(x, W / 2, .4, 0, 7); c.fill(); }
      for (const t of [0, 1]) { const X = v => t ? L - v : v, bx = (d, h) => { c.beginPath(); c.moveTo(X(0), W / 2 - h); c.lineTo(X(d), W / 2 - h); c.lineTo(X(d), W / 2 + h); c.lineTo(X(0), W / 2 + h); c.stroke(); }; bx(16.5, 20.16); bx(5.5, 9.16); c.beginPath(); const a = .927; t ? c.arc(L - 11, W / 2, 9.15, Math.PI - a, Math.PI + a) : c.arc(11, W / 2, 9.15, -a, a); c.stroke();
        for (const y of [0, W]) { c.beginPath(); c.arc(X(0), y, 1, t ? (y ? Math.PI : Math.PI / 2) : (y ? -Math.PI / 2 : 0), t ? (y ? Math.PI * 1.5 : Math.PI) : (y ? 0 : Math.PI / 2)); c.stroke(); }
        // ворота с сеткой
        const gx = t ? L : -2.4; c.fillStyle = 'rgba(28,20,51,.32)'; c.fillRect(gx, W / 2 - 3.8, 2.4, 7.6); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = .08; for (let i = 0; i <= 12; i++) { c.beginPath(); c.moveTo(gx, W / 2 - 3.8 + i * .633); c.lineTo(gx + 2.4, W / 2 - 3.8 + i * .633); c.stroke(); } for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(gx + i * .6, W / 2 - 3.8); c.lineTo(gx + i * .6, W / 2 + 3.8); c.stroke(); } c.strokeStyle = '#fff'; c.lineWidth = .4; c.strokeRect(gx, W / 2 - 3.8, 2.4, 7.6); c.lineWidth = .28; c.strokeStyle = 'rgba(255,255,255,.92)'; }
      return cv;
    }
    sprite(o) {
      const key = o.p.id + '-' + o.team; let s = this.spr.get(key); if (s) return s; const d = this.d, H = this.fig, cv = document.createElement('canvas'); cv.width = Math.ceil(H * 1.1 * d); cv.height = Math.ceil(H * 1.05 * d); const c = cv.getContext('2d'), k = H * d / 5.6, kit = this.kits[o.team], gk = o.p.pos === 'GK', T = A.tones(A.lookOf(o.p)); c.translate(cv.width / 2, k * 2.05); c.scale(k, k);
      const line = () => { c.lineJoin = 'round'; };
      line(); c.fillStyle = INK; c.beginPath(); c.roundRect(-1.62, 1.02, 3.24, 2.5, .9); c.fill();
      c.save(); c.beginPath(); c.roundRect(-1.44, 1.16, 2.88, 2.2, .75); c.clip(); Kits.paint(c, kit, gk, 1.5, 1.1, 3.5); c.fillStyle = 'rgba(28,20,51,.18)'; c.fillRect(.55, 1, 2, 3); c.restore();
      c.save(); c.scale(1.08, 1.08); c.shadowColor = INK; A.head(c, A.lookOf(o.p), T, true); c.restore(); this.spr.set(key, cv); return cv;
    }
    // вспышки телефонов и камер на трибунах
    lights(c, d, dt) {
      this.fl = this.fl || []; const hot = this.jump > 0; if (Math.random() < dt * (hot ? 90 : 9)) { const q = Math.random() * 2 * (L + W), o = 4 + Math.random() * 4; let x, y; if (q < L) { x = q; y = -o; } else if (q < 2 * L) { x = q - L; y = W + o; } else if (q < 2 * L + W) { x = -o; y = q - 2 * L; } else { x = L + o; y = q - 2 * L - W; } this.fl.push([...this.P(x, y), 1]); }
      c.setTransform(d, 0, 0, d, 0, 0); c.globalCompositeOperation = 'lighter'; for (const f of this.fl) { f[2] -= dt * 5; const R = 15 * Math.max(0, f[2]), g = c.createRadialGradient(f[0], f[1], 0, f[0], f[1], R + .1); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(160,190,255,0)'); c.fillStyle = g; c.fillRect(f[0] - R, f[1] - R, 2 * R, 2 * R); } this.fl = this.fl.filter(f => f[2] > 0); c.globalCompositeOperation = 'source-over';
    }
    at(o) { const r = this.cv.getBoundingClientRect(), [x, y] = this.P(o.x, o.y); return [r.left + x, r.top + y - this.fig * .4]; }
    boom(t, o) { const col = [this.kits[t].a, this.kits[t].b, '#ffd23c', '#ffffff', '#ff5d8f', '#29d3ff']; this.jump = 5.5; this.shake = .5; for (let i = 0; i < 190; i++) this.conf.push({ x: Math.random() * this.w, y: -Math.random() * this.h * .7, vx: (Math.random() - .5) * 60, vy: 90 + Math.random() * 150, a: Math.random() * 6, w: (Math.random() - .5) * 12, c: col[i % 6], z: 3 + Math.random() * 5 }); }
    draw(k, dt, mine) {
      const c = this.c, m = this.m, d = this.d, s = this.s, H = this.fig; this.time += dt; if (this.jump > 0) this.jump -= dt; if (this.shake > 0) this.shake -= dt;
      c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.bg[this.jump > 0 ? Math.floor(this.time * 7) % 2 : Math.floor(this.time * 1.1) % 2], 0, 0);
      this.lights(c, d, dt); const sh = this.shake > 0 ? Math.sin(this.time * 70) * 5 * this.shake : 0; c.setTransform(d, 0, 0, d, sh * d, 0);
      const b = m.ball, holder = b.c, all = [], J = m.inj && m.teams[m.inj.t].pl.includes(m.inj.o) ? m.inj.o : null; for (const T of m.teams) for (const o of T.pl) if (!o.off) { const x = lerp(o.px == null ? o.x : o.px, o.x, k), y = lerp(o.py == null ? o.y : o.py, o.y, k), [X, Y] = this.P(x, y); all.push({ o, X, Y }); }
      let bx = lerp(b.px == null ? b.x : b.px, b.x, k), by = lerp(b.py == null ? b.y : b.py, b.y, k); const bz = b.z || 0, [BX, BY] = this.P(bx, by);
      // следы удара
      if (b.fly && b.fly.kind === 'shot') this.trail.push([BX, BY - bz * s, 1]); for (const q of this.trail) q[2] -= dt * 3; this.trail = this.trail.filter(q => q[2] > 0); for (const [x, y, a] of this.trail) { c.globalAlpha = a * .7; c.fillStyle = a > .6 ? '#fff' : '#ff7a2f'; c.beginPath(); c.arc(x, y, s * .8 * a + 1, 0, 7); c.fill(); } c.globalAlpha = 1;
      // тени и кольца
      c.fillStyle = 'rgba(16,30,60,.32)'; for (const { X, Y } of all) { c.beginPath(); c.ellipse(X + H * .09, Y + H * .03, H * .31, H * .12, 0, 0, 7); c.fill(); }
      for (const { o, X, Y } of all) if (o.p.gold) { const u = .5 + .5 * Math.sin(this.time * 4), g = c.createRadialGradient(X, Y - H * .3, 1, X, Y - H * .3, H * .75); g.addColorStop(0, `rgba(255,215,94,${.42 + u * .2})`); g.addColorStop(1, 'rgba(255,190,40,0)'); c.fillStyle = g; c.fillRect(X - H, Y - H * 1.2, H * 2, H * 1.8); c.lineWidth = 2; c.strokeStyle = '#ffd75e'; c.beginPath(); c.ellipse(X, Y, H * (.34 + u * .05), H * (.16 + u * .02), 0, 0, 7); c.stroke(); }
      const hot = holder || (b.fly && b.fly.to); const hp = all.find(q => q.o === hot); if (hp) { c.lineWidth = 2.4; c.strokeStyle = holder ? '#23e5d0' : 'rgba(35,229,208,.5)'; c.beginPath(); c.ellipse(hp.X, hp.Y, H * .4, H * .19, 0, 0, 7); c.stroke(); }
      CardFX.under(this, c, all);
      // травмированный лежит на газоне, вокруг пульсирует красное кольцо
      if (J) { const [X, Y] = this.P(J.x, J.y), z = this.time * 1.3 % 1; for (const k of [z, (z + .5) % 1]) { c.globalAlpha = 1 - k; c.strokeStyle = '#ff2e5f'; c.lineWidth = 3; c.beginPath(); c.ellipse(X, Y, H * (.4 + k * .9), H * (.2 + k * .45), 0, 0, 7); c.stroke(); } c.globalAlpha = 1; all.push({ hurt: J, X, Y }); }
      all.push({ ball: 1, X: BX, Y: BY + 1 }); all.sort((p, q) => p.Y - q.Y);
      for (const q of all) {
        if (q.ball) { const R = Math.max(3.6, s * .52); c.fillStyle = 'rgba(16,30,60,.35)'; c.beginPath(); c.ellipse(BX + bz * s * .3 + 1, BY + 2, R, R * .5, 0, 0, 7); c.fill(); const y = BY - R * .5 - bz * s * .95; c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.arc(BX, y, R, 0, 7); c.fill(); c.stroke(); c.fillStyle = INK; const a = (bx + by) * .9; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(BX + Math.cos(a + i * 2.1) * R * .55, y + Math.sin(a + i * 2.1) * R * .55, R * .24, 0, 7); c.fill(); } continue; }
        if (q.hurt) { const o = q.hurt, im = this.sprite(o), w = im.width / d, h = im.height / d, kit = this.kits[o.team], X = q.X, Y = q.Y; c.lineCap = 'round'; for (const g of [0, 1]) { c.strokeStyle = INK; c.lineWidth = H * .15; c.beginPath(); c.moveTo(X + H * .2, Y - H * (.08 + g * .13)); c.lineTo(X + H * .42, Y - H * (g ? .3 : .06)); c.stroke(); c.strokeStyle = kit.a; c.lineWidth = H * .09; c.stroke(); } c.save(); c.translate(X + H * .22, Y - H * .12); c.rotate(-1.45 + Math.sin(this.time * 9) * .05); c.drawImage(im, -w / 2, -h * .97, w, h); c.restore();
          const y = Y - H * 1.05 - Math.abs(Math.sin(this.time * 3)) * H * .1, R = Math.max(9, H * .2); c.fillStyle = '#fff'; c.beginPath(); c.arc(X, y, R, 0, 7); c.fill(); c.fillStyle = '#ff2e5f'; c.fillRect(X - R * .62, y - R * .2, R * 1.24, R * .4); c.fillRect(X - R * .2, y - R * .62, R * .4, R * 1.24); continue; }
        const { o, X, Y } = q, sp = m.inj ? 0 : Math.hypot(o.vx, o.vy), kit = this.kits[o.team], ph = this.time * (5 + sp * 1.5) + o.ph, run = Math.min(1, sp / 5), cele = m.cele && m.cele.t === o.team && o.role !== 'GK', hop = cele ? Math.abs(Math.sin(this.time * 7 + o.ph)) * H * .28 : Math.abs(Math.sin(ph)) * run * H * .05;
        // ноги
        for (const g of [-1, 1]) { const sw = Math.sin(ph + (g > 0 ? Math.PI : 0)) * run * H * .11, lx = X + g * H * .105, vx = (this.ver ? o.vy : o.vx) >= 0 ? 1 : -1; c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = H * .15; c.beginPath(); c.moveTo(lx, Y - H * .22 - hop); c.lineTo(lx + sw * vx, Y - hop * .8); c.stroke(); c.strokeStyle = o.p.pos === 'GK' ? kit.g : Kits.lum(kit.b) < .12 && kit.p !== 'trim' ? kit.a : kit.p === 'trim' ? kit.a : kit.b; c.lineWidth = H * .09; c.beginPath(); c.moveTo(lx, Y - H * .22 - hop); c.lineTo(lx + sw * vx, Y - H * .03 - hop * .8); c.stroke(); }
        const im = this.sprite(o), w = im.width / d, h = im.height / d; c.save(); c.translate(X, Y - H * .12 - hop); c.rotate((o.stun > 0 && !m.dead ? .35 : 0) + Math.sin(ph) * run * .05); c.drawImage(im, -w / 2, -h * .97, w, h); c.restore();
        if (o.yel) { c.fillStyle = '#ffd23c'; c.strokeStyle = INK; c.lineWidth = 1; c.beginPath(); c.rect(X + H * .24, Y - H * .98, H * .13, H * .18); c.fill(); c.stroke(); }
      }
      CardFX.over(this, c, all);
      // подписи поверх всех
      c.textAlign = 'center'; c.textBaseline = 'middle'; const lab = (o, X, Y, big) => { const f = big ? 13 : 10.5; c.font = `600 ${f}px "Exo 2", sans-serif`; const n = o.p.short, w = c.measureText(n).width; if (big) { c.fillStyle = INK; c.beginPath(); c.roundRect(X - w / 2 - 6, Y + 5, w + 12, 18, 9); c.fill(); c.fillStyle = '#fff'; c.fillText(n, X, Y + 14.5); } else { c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = 'rgba(6,24,18,.75)'; c.strokeText(n, X, Y + 9); c.fillStyle = '#fff'; c.fillText(n, X, Y + 9); } };
      if (!m.pen) for (const { o, X, Y } of all) if (o && o !== hot) { if (s > 6.3) lab(o, X, Y); if (o.team === mine && o.e < 55) { const w = H * .5; c.fillStyle = INK; c.fillRect(X - w / 2 - 1, Y - H * 1.13, w + 2, 5); c.fillStyle = o.e < 35 ? '#ff3b4e' : '#ffd23c'; c.fillRect(X - w / 2, Y - H * 1.13 + 1, w * o.e / 100, 3); } } if (hp) lab(hp.o, hp.X, hp.Y, true); if (J) { const [X, Y] = this.P(J.x, J.y); lab(J, X, Y + 4, true); }
      // конфетти
      if (this.conf.length) { for (const q of this.conf) { q.x += q.vx * dt + Math.sin(this.time * 3 + q.a) * .6; q.y += q.vy * dt; q.a += q.w * dt; c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.scale(1, Math.cos(q.a * 1.7)); c.fillStyle = q.c; c.fillRect(-q.z / 2, -q.z / 2, q.z, q.z * .65); c.restore(); } this.conf = this.conf.filter(q => q.y < this.h + 10); }
    }
  }

  // ---------- Пенальти: вид из-за спины бьющего ----------
  class PenView {
    constructor(cv, kits) { this.cv = cv; this.c = cv.getContext('2d'); this.kits = kits; this.time = 0; }
    // зона ворот в пикселях CSS, чтобы положить сверху кнопки
    rect() { const w = this.w, h = this.h, gw = Math.min(w * .82, h * 1.5), gh = gw * .36; return { x: (w - gw) / 2, y: h * (h > w ? .3 : .17), w: gw, h: gh }; }
    resize() { const b = this.cv.parentElement.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); this.w = b.width; this.h = b.height; this.d = d; this.cv.width = b.width * d; this.cv.height = b.height * d; this.cv.style.width = b.width + 'px'; this.cv.style.height = b.height + 'px'; }
    draw(p, dt) {
      this.time += dt; const c = this.c, w = this.w, h = this.h, g = this.rect(), base = g.y + g.h; c.setTransform(this.d, 0, 0, this.d, 0, 0);
      c.fillStyle = '#0d0a1f'; c.fillRect(0, 0, w, base); const r = Engine.rng(5), hop = p.res ? 9 : 2; for (let y = 6; y < base - 14; y += 13) for (let x = (y % 2) * 6; x < w; x += 13) { const u = r(); c.fillStyle = u < .4 ? A.mix(this.kits[0].a, '#0d0a1f', .4) : u < .8 ? A.mix(this.kits[1].a, '#0d0a1f', .4) : u < .93 ? '#4b4475' : '#fff'; c.beginPath(); c.arc(x + 4, y + Math.sin(this.time * hop + u * 40) * 2, 5, 0, 7); c.fill(); }
      c.fillStyle = 'rgba(28,20,51,.35)'; c.fillRect(0, 0, w, base); c.fillStyle = '#ff2e5f'; c.fillRect(0, base - 22, w, 22); c.fillStyle = '#fff'; c.font = '700 12px "Exo 2", sans-serif'; c.textBaseline = 'middle'; for (let x = 20; x < w; x += 190) c.fillText('ФОРТУНА ФК', x, base - 10);
      for (let i = 0; i < 6; i++) { const y0 = base + (h - base) * Math.pow(i / 6, 1.5), y1 = base + (h - base) * Math.pow((i + 1) / 6, 1.5); c.fillStyle = i % 2 ? '#17945a' : '#117d4b'; c.fillRect(0, y0, w, y1 - y0 + 1); }
      c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, base); c.lineTo(w, base); c.stroke();
      c.fillStyle = 'rgba(28,20,51,.4)'; c.fillRect(g.x, g.y, g.w, g.h); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1; for (let x = 0; x <= g.w; x += g.w / 26) { c.beginPath(); c.moveTo(g.x + x, g.y); c.lineTo(g.x + x, base); c.stroke(); } for (let y = 0; y <= g.h; y += g.w / 26) { c.beginPath(); c.moveTo(g.x, g.y + y); c.lineTo(g.x + g.w, g.y + y); c.stroke(); }
      c.strokeStyle = '#fff'; c.lineWidth = Math.max(5, g.w * .014); c.beginPath(); c.moveTo(g.x, base); c.lineTo(g.x, g.y); c.lineTo(g.x + g.w, g.y); c.lineTo(g.x + g.w, base); c.stroke();
      c.globalCompositeOperation = 'lighter'; for (const q of [-1, 1]) { const X = w / 2 + q * w * .46, gg = c.createLinearGradient(X, 0, w / 2, h); gg.addColorStop(0, 'rgba(210,225,255,.4)'); gg.addColorStop(1, 'rgba(210,225,255,0)'); c.fillStyle = gg; c.beginPath(); c.moveTo(X - 8, 0); c.lineTo(X + 8, 0); c.lineTo(w / 2 + q * w * .02 + w * .2, h); c.lineTo(w / 2 + q * w * .02 - w * .2, h); c.fill(); } c.globalCompositeOperation = 'source-over';
      const k = p.res ? Math.min(1, Math.max(0, (2.3 - p.done) / .42)) : 0, off = { L: -1, C: 0, R: 1 }, kit = this.kits[1 - p.t], D = p.dive ? off[p.dive] : 0, sway = p.res ? 0 : Math.sin(this.time * 4) * g.w * .03;
      // вратарь
      const H = g.h * 1.02, kx = w / 2 + sway + D * g.w * .33 * k, ky = base - Math.sin(k * Math.PI) * g.h * .12 - Math.abs(D) * k * g.h * .12; c.fillStyle = 'rgba(16,30,60,.35)'; c.beginPath(); c.ellipse(kx, base + 5, H * .33, H * .06, 0, 0, 7); c.fill();
      keeper(c, p.gk.p, kit, kx, ky, H, D * k * 1.1, p.res ? 1 : .35 + Math.sin(this.time * 4) * .1);
      // мяч
      const F = p.dir ? off[p.dir] : 0, x0 = w / 2, y0 = Math.min(h * .86, base + w * .6), miss = p.res === 'wide', tx = p.res === 'save' ? w / 2 + D * g.w * .4 : w / 2 + F * g.w * (miss ? .62 : .37), ty = p.res === 'save' ? base - g.h * (D ? .42 : .6) : miss && !F ? g.y - g.h * .5 : base - g.h * (F ? .55 : .7), bx = x0 + (tx - x0) * k, by = y0 + (ty - y0) * k - Math.sin(k * Math.PI) * h * .05, R = Math.max(8, h * .035) * (1 - k * .45);
      c.fillStyle = 'rgba(16,30,60,.35)'; c.beginPath(); c.ellipse(bx + 3, y0 + (base - y0) * k + R * .9, R, R * .35, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(bx, by, R, 0, 7); c.fill(); c.stroke(); c.fillStyle = INK; for (let i = 0; i < 4; i++) { const a = i * 1.57 + k * 14; c.beginPath(); c.arc(bx + Math.cos(a) * R * .58, by + Math.sin(a) * R * .58, R * .2, 0, 7); c.fill(); }
    }
  }
  // вратарь лицом к зрителю: x, y — ступни, H — рост, rot — наклон в прыжке, up — руки вверх 0..1
  function keeper(c, p, kit, x, y, H, rot, up) {
    c.save(); c.translate(x, y); c.rotate(rot); const u = H / 7.4; c.scale(u, u); c.lineCap = 'round'; for (const q of [-1, 1]) { c.strokeStyle = INK; c.lineWidth = .8; c.beginPath(); c.moveTo(q * .55, -1.9); c.lineTo(q * .85, -.1); c.stroke(); c.strokeStyle = kit.g; c.lineWidth = .62; c.beginPath(); c.moveTo(q * 1.3, -3.9); c.lineTo(q * 2.4, -3.6 - up * 2.2); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(q * 2.45, -3.8 - up * 2.3, .52, 0, 7); c.fill(); }
    c.fillStyle = kit.g; c.beginPath(); c.roundRect(-1.4, -4.4, 2.8, 2.9, .7); c.fill(); c.fillStyle = 'rgba(28,20,51,.18)'; c.fillRect(.5, -4.3, .9, 2.7); c.translate(0, -5.5); c.scale(.95, .95); A.head(c, A.lookOf(p), A.tones(A.lookOf(p)), false); c.restore();
  }
  // полевой игрок крупно: руки и ноги заданы точками
  function man(c, p, kit, x, y, H, rot, q) {
    const gk = p.pos === 'GK', T = A.tones(A.lookOf(p)), u = H / 7.4; c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(u, u); c.lineCap = 'round'; c.lineJoin = 'round';
    const limb = (a, b, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }, mid = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    for (const [a, b] of [[[-.6, -1.9], q.l], [[.6, -1.9], q.r]]) { limb(a, b, T.face, .62); limb(mid(a, b, .52), b, gk ? kit.g : kit.a, .7); limb(b, [b[0] + (q.dir || 1) * .5, b[1]], '#17121f', .55); limb(a, mid(a, b, .3), Kits.lum(kit.b) > .9 ? '#fff' : kit.b, .95); }
    for (const [a, b] of [[[-1.25, -3.85], q.L], [[1.25, -3.85], q.R]]) { limb(a, b, T.face, .5); limb(a, mid(a, b, .38), gk ? kit.g : kit.a, .72); }
    c.save(); c.beginPath(); c.roundRect(-1.4, -4.5, 2.8, 3, .7); c.clip(); if (kit.wear) { c.save(); c.translate(0, -6.2); c.scale(.62, 1); A.wear(c, kit); c.restore(); } else Kits.paint(c, kit, gk, 1.45, -4.5, -1.5); c.fillStyle = 'rgba(28,20,51,.18)'; c.fillRect(.5, -4.5, 1, 3); c.restore(); c.translate(0, -5.6); c.scale(.95, .95); A.head(c, A.lookOf(p), T, false); c.restore();
  }
  root.Figure = { keeper, man }; root.Stage = Stage; root.PenView = PenView;
})(window);
