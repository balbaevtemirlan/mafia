// Светящееся колесо: металл, лампы, размытие, искры, приближение к развязке
(function (root) {
  const A = Math.PI * 2, BASE = DraftCore.SECTORS, SPIN = DraftCore.SPIN;
  const COL = { three: '#ff2e5f', legend: '#fff0fb', gold: '#ffd75e', league: '#2f6bff', bag: '#5b4a8a', u25: '#13c8a8', steal: '#ff4fd0', club: '#ff7a2f', any: '#9a45ff', o30: '#ffcf3f', foe: '#7a1230', turn: '#1fb6ff', nation: '#2de08a', life: '#ff2e5f', boost: '#ffe11f' };
  const text = id => ['legend', 'gold', 'o30', 'u25', 'nation', 'boost'].includes(id) ? '#0b0918' : '#fff', mix = Avatar.mix;
  let face = null, size = 0, list = null, tick = 0, flap = 0, done = null, va = 0, prev = 0, hb = 0;
  function build(px, S) {
    const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'), R = px / 2 * .86; x.translate(px / 2, px / 2); let a = -A / 4;
    for (const s of S) {
      const b = a + s.w / 100 * A, m = (a + b) / 2, big = s.w > 8, col = COL[s.id]; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R * .9, a, b); x.closePath(); const g = x.createRadialGradient(0, 0, R * .12, 0, 0, R * .9);
      if (s.id === 'legend') { g.addColorStop(0, '#7a2d9a'); g.addColorStop(.45, '#ff9fe0'); g.addColorStop(.8, '#ffffff'); g.addColorStop(1, '#ffe9a0'); } else if (s.id === 'gold') { g.addColorStop(0, '#1b0f4a'); g.addColorStop(.35, '#c98a12'); g.addColorStop(.7, '#ffe27a'); g.addColorStop(1, '#fffbe0'); } else { g.addColorStop(0, mix(col, '#0b0918', .82)); g.addColorStop(.62, mix(col, '#0b0918', .28)); g.addColorStop(.93, col); g.addColorStop(1, mix(col, '#ffffff', .35)); } x.fillStyle = g; x.fill();
      x.save(); x.rotate(m); x.textBaseline = 'middle'; x.fillStyle = text(s.id); x.shadowColor = text(s.id) === '#fff' ? '#000' : 'transparent'; x.shadowBlur = R * .02; x.font = big ? `700 ${R * .088}px Tektur,"Exo 2",sans-serif` : `700 ${R * (s.w < 2 ? .048 : s.w < 3 ? .058 : .066)}px "Exo 2",sans-serif`; if (Math.cos(m) < 0) { x.rotate(Math.PI); x.textAlign = 'left'; x.fillText(s.n, -R * .86, 0); } else { x.textAlign = 'right'; x.fillText(s.n, R * .86, 0); } x.restore(); a = b;
    }
    a = -A / 4; for (const s of S) { x.strokeStyle = '#ffe9a0'; x.lineWidth = R * .013; x.beginPath(); x.moveTo(Math.cos(a) * R * .16, Math.sin(a) * R * .16); x.lineTo(Math.cos(a) * R * .9, Math.sin(a) * R * .9); x.stroke(); a += s.w / 100 * A; } return c;
  }
  const center = cv => { const b = cv.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.width / 2 * .86, px: b.left + b.width / 2, py: b.top + b.height * .09 }; };
  // win — индекс выпавшего сектора, когда колесо остановилось
  function draw(cv, d, dt) {
    const S = d.wheel || BASE;
    const box = cv.parentElement.parentElement.clientWidth, css = Math.min(box, 560, Math.max(290, innerHeight * .6)), dp = Math.min(2, devicePixelRatio || 1), px = Math.round(css * dp); if (cv.width !== px || !face || size !== px || list !== S) { cv.width = cv.height = px; cv.style.width = cv.style.height = css + 'px'; face = build(px, S); size = px; list = S; }
    const now = performance.now() / 1000, spin = d.phase === 'spin'; let a = d.angle; if (spin) { const k = 1 - Math.max(0, d.left) / SPIN, e = 1 - Math.pow(1 - k, 3.6); a = d.from + (d.to - d.from) * e; } else if (d.phase === 'ready') a += Math.sin(now * 1.7) * .014;
    va += (Math.abs(a - prev) / Math.max(dt, .001) - va) * .35; prev = a; const stop = d.phase === 'param', col = stop ? COL[d.sec.id] : '#ff2e5f';
    const x = cv.getContext('2d'), C = px / 2, R = C * .86; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, px, px); x.translate(C, C);
    // ореол
    x.globalCompositeOperation = 'lighter'; const hal = x.createRadialGradient(0, 0, R * .8, 0, 0, C); const p = Math.min(1, va / 9) * .5 + .35 + Math.sin(now * (stop ? 11 : 2.4)) * .13, hc = [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16)).join(','); hal.addColorStop(0, `rgba(${hc},${p})`); hal.addColorStop(1, `rgba(${hc},0)`); x.fillStyle = hal; x.beginPath(); x.arc(0, 0, C, 0, A); x.fill(); x.globalCompositeOperation = 'source-over';
    // диск с размытием от скорости
    x.fillStyle = '#0b0918'; x.beginPath(); x.arc(0, 0, R * .92, 0, A); x.fill(); const bl = va > 3 ? 5 : va > 1.2 ? 3 : 1, da = Math.min(.26, va * .013); for (let i = 0; i < bl; i++) { x.save(); x.rotate(a - i * da); x.globalAlpha = i ? .42 / i : 1; x.drawImage(face, -C, -C); x.restore(); } x.globalAlpha = 1;
    // победивший сектор горит, остальные гаснут
    if (stop) { let s0 = -A / 4 + a; for (const s of S) { const s1 = s0 + s.w / 100 * A; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R * .9, s0, s1); x.closePath(); if (s.id !== d.sec.id) { x.fillStyle = 'rgba(8,6,20,.68)'; x.fill(); } else { x.fillStyle = `rgba(255,255,255,${.16 + .16 * Math.sin(now * 12)})`; x.fill(); x.lineWidth = R * .022; x.strokeStyle = '#fff'; x.shadowColor = col; x.shadowBlur = R * .12; x.stroke(); x.shadowBlur = 0; } s0 = s1; } }
    // стеклянный блик
    const gl = x.createLinearGradient(-R * .5, -R, R * .3, R * .5); gl.addColorStop(0, 'rgba(255,255,255,.26)'); gl.addColorStop(.42, 'rgba(255,255,255,.03)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gl; x.beginPath(); x.arc(0, 0, R * .9, 0, A); x.fill();
    // металлический обод
    const con = x.createConicGradient(a * .25, 0, 0); ['#fff7d1', '#a8741d', '#ffe08a', '#6e4610', '#fff2b8', '#b07a20', '#ffe9a0', '#7a5014', '#fff7d1'].forEach((q, i) => con.addColorStop(i / 8, q)); x.strokeStyle = con; x.lineWidth = R * .1; x.beginPath(); x.arc(0, 0, R * .95, 0, A); x.stroke(); x.strokeStyle = '#2a1908'; x.lineWidth = R * .012; for (const q of [.9, 1]) { x.beginPath(); x.arc(0, 0, R * q, 0, A); x.stroke(); }
    // лампы бегут быстрее вместе с колесом
    const n = 32, run = Math.floor(now * (spin ? 6 + va * 1.6 : stop ? 9 : 3)); for (let i = 0; i < n; i++) { const g = a * .0 + i / n * A, on = stop ? run % 2 === i % 2 : spin ? (i + run) % 4 < 2 : (i + run) % 3 === 0, X = Math.cos(g) * R * .95, Y = Math.sin(g) * R * .95; if (on) { x.globalCompositeOperation = 'lighter'; const q = x.createRadialGradient(X, Y, 0, X, Y, R * .085); q.addColorStop(0, `rgba(${stop ? hc : '255,214,120'},.95)`); q.addColorStop(1, `rgba(${stop ? hc : '255,150,60'},0)`); x.fillStyle = q; x.fillRect(X - R * .09, Y - R * .09, R * .18, R * .18); x.globalCompositeOperation = 'source-over'; } x.fillStyle = on ? '#fff' : '#5a3a12'; x.beginPath(); x.arc(X, Y, R * .02, 0, A); x.fill(); }
    // ступица-мяч
    x.fillStyle = con; x.beginPath(); x.arc(0, 0, R * .2, 0, A); x.fill(); const bg = x.createRadialGradient(-R * .05, -R * .06, 0, 0, 0, R * .165); bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, '#a9b3d6'); x.fillStyle = bg; x.beginPath(); x.arc(0, 0, R * .16, 0, A); x.fill(); x.save(); x.rotate(a); x.fillStyle = '#0b0918'; const pent = (cx, cy, r, o) => { x.beginPath(); for (let i = 0; i < 5; i++) { const g = o + i / 5 * A; x.lineTo(cx + Math.cos(g) * r, cy + Math.sin(g) * r); } x.fill(); }; pent(0, 0, R * .062, 0); for (let i = 0; i < 5; i++) { const g = i / 5 * A; pent(Math.cos(g) * R * .13, Math.sin(g) * R * .13, R * .034, g + Math.PI); } x.restore();
    // щелчки, искры
    const peg = Math.floor(a / (A / 32)); if (spin && peg !== tick) { tick = peg; flap = 1; Sound.tick(); const q = center(cv); if (va > .5 || Math.random() < .6) FX.spark(q.px, q.py + q.r * .07, '#ffcf3f', 1); } flap = Math.max(0, flap - dt * 9);
    // стрелка
    x.save(); x.translate(0, -R * 1.06); x.rotate(-flap * .4); x.shadowColor = col; x.shadowBlur = R * .1; const pg = x.createLinearGradient(-R * .08, 0, R * .08, 0); pg.addColorStop(0, '#ffffff'); pg.addColorStop(.5, '#ffd7e2'); pg.addColorStop(1, col); x.fillStyle = pg; x.beginPath(); x.moveTo(-R * .085, 0); x.quadraticCurveTo(0, -R * .07, R * .085, 0); x.lineTo(0, R * .25); x.closePath(); x.fill(); x.shadowBlur = 0; x.strokeStyle = '#0b0918'; x.lineWidth = R * .014; x.stroke(); x.fillStyle = col; x.beginPath(); x.arc(0, R * .03, R * .03, 0, A); x.fill(); x.stroke(); x.restore();
    // приближение камеры и сердцебиение перед остановкой
    const w = cv.parentElement; w.classList.toggle('zoom', spin && d.left < 1.9); w.classList.toggle('back', !spin); if (spin && d.left < 2) { hb -= dt; if (hb <= 0) { hb = .62; Sound.heart(); } } else hb = 0;
  }
  function land(cv, d) { const q = center(cv), c = COL[d.sec.id], top = d.sec.id === 'gold', big = top || d.sec.id === 'legend'; FX.tint(c === '#fff0fb' ? '#ff9fe0' : c); FX.flash(c, big ? .85 : .4, big ? .7 : .35); FX.ring(q.x, q.y, c, q.r * 2.2); FX.ring(q.x, q.y, '#ffffff', q.r * 1.5, .55); FX.burst(q.px, q.py, c, big ? 200 : 90, 760); FX.rays(q.x, q.y, c, big ? 5 : 1.9); Tune.drop(big); if (big) FX.rain(top ? ['#ffd75e', '#fffbe0', '#7b5cff'] : ['#ffcf3f', '#ff9fe0', '#ffffff'], top ? 420 : 260); if (top) for (let i = 1; i < 5; i++) setTimeout(() => { FX.ring(q.x, q.y, i % 2 ? '#7b5cff' : '#ffd75e', q.r * (1.6 + i * .4), .9); FX.burst(q.x + (i % 2 ? 1 : -1) * q.r * .7, q.y - q.r * .4, '#ffd75e', 90, 620); }, i * 320); }
  document.fonts && document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', () => { face = null; });
  root.Wheel = { draw, land, COL, text, center };
})(window);
