// Свет, частицы, вспышки. Два холста: фон за страницей и слой эффектов поверх.
(function (root) {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let bg, bc, fx, fc, W, H, last = 0, P = [], R = [], F = null, on = true, tint = [255, 46, 95], goalT = [255, 46, 95], T = 0, raysOn = null, frame = 0;
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), rnd = (a, b) => a + Math.random() * (b - a);
  const dust = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), r: rnd(.8, 3.4), v: rnd(.004, .02), a: rnd(.1, .5), p: rnd(0, 6) }));
  function size() { W = innerWidth; H = innerHeight; bg.width = W / 2; bg.height = H / 2; const d = Math.min(1.5, devicePixelRatio || 1); fx.width = W * d; fx.height = H * d; fc.setTransform(d, 0, 0, d, 0, 0); }
  function init() { bg = document.createElement('canvas'); bg.id = 'bg'; fx = document.createElement('canvas'); fx.id = 'fx'; document.body.prepend(bg); document.body.append(fx); bc = bg.getContext('2d'); fc = fx.getContext('2d'); size(); addEventListener('resize', size); requestAnimationFrame(loop); }
  function back(dt) {
    const c = bc, w = bg.width, h = bg.height; for (let i = 0; i < 3; i++) tint[i] += (goalT[i] - tint[i]) * Math.min(1, dt * 2.2); const t = tint.map(Math.round).join(',');
    c.globalCompositeOperation = 'source-over'; let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0b0918'); g.addColorStop(.6, '#120e28'); g.addColorStop(1, '#0a1a1c'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'lighter'; g = c.createRadialGradient(w * .5, h * .42, 0, w * .5, h * .42, Math.max(w, h) * .62); g.addColorStop(0, `rgba(${t},.26)`); g.addColorStop(1, `rgba(${t},0)`); c.fillStyle = g; c.fillRect(0, 0, w, h);
    // прожекторы
    [[.04, 1], [.3, .6], [.7, -.6], [.96, -1]].forEach(([x, s], i) => { const a = s * .42 + Math.sin(T * (.23 + i * .05) + i * 2) * .3, L = h * 1.25, X = w * x, col = i % 2 ? t : '190,205,255'; c.save(); c.translate(X, -6); c.rotate(-a); const q = c.createLinearGradient(0, 0, 0, L); q.addColorStop(0, `rgba(${col},.3)`); q.addColorStop(1, `rgba(${col},0)`); c.fillStyle = q; c.beginPath(); c.moveTo(-3, 0); c.lineTo(3, 0); c.lineTo(L * .13, L); c.lineTo(-L * .13, L); c.fill(); c.restore(); });
    // трава в перспективе
    const y0 = h * .8; c.strokeStyle = `rgba(35,229,150,.13)`; c.lineWidth = 1; c.beginPath(); for (let i = -9; i <= 9; i++) { c.moveTo(w / 2 + i * w * .045, y0); c.lineTo(w / 2 + i * w * .2, h); } for (let i = 0; i < 6; i++) { const y = y0 + (h - y0) * Math.pow((i + (T * .12) % 1) / 6, 2); c.moveTo(0, y); c.lineTo(w, y); } c.stroke();
    for (const d of dust) { d.y -= d.v * dt; if (d.y < -.02) { d.y = 1.02; d.x = Math.random(); } c.fillStyle = `rgba(${d.r > 2.4 ? t : '255,240,200'},${d.a * (.6 + .4 * Math.sin(T * 1.4 + d.p))})`; c.beginPath(); c.arc((d.x + Math.sin(T * .3 + d.p) * .012) * w, d.y * h, d.r * .8, 0, 7); c.fill(); }
  }
  function loop(t) {
    requestAnimationFrame(loop); const dt = Math.min(.05, (t - (last || t)) / 1000); last = t; T += calm ? 0 : dt; if (on && ++frame % 2 === 0) back(dt * 2);
    if (!P.length && !R.length && !F && !raysOn) { if (loop.dirty) { fc.clearRect(0, 0, W, H); loop.dirty = false; } return; } loop.dirty = true; const c = fc; c.clearRect(0, 0, W, H); c.globalCompositeOperation = 'lighter';
    if (raysOn) { raysOn.t += dt; const q = raysOn, a = Math.min(1, q.t * 3) * Math.min(1, Math.max(0, q.life - q.t) * 2); if (q.t > q.life) raysOn = null; else { c.save(); c.translate(q.x, q.y); c.rotate(q.t * .5); const L = Math.max(W, H); for (let i = 0; i < 14; i++) { c.rotate(Math.PI / 7); const g = c.createLinearGradient(0, 0, L * .7, 0); g.addColorStop(0, `rgba(${q.c},${.3 * a})`); g.addColorStop(1, `rgba(${q.c},0)`); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(L * .7, -L * .06); c.lineTo(L * .7, L * .06); c.fill(); } c.restore(); } }
    for (const r of R) { r.t += dt; const k = r.t / r.life; if (k >= 1) continue; const e = 1 - Math.pow(1 - k, 3); c.strokeStyle = `rgba(${r.c},${(1 - k) * .9})`; c.lineWidth = 16 * (1 - k) + 1; c.beginPath(); c.arc(r.x, r.y, r.r * e, 0, 7); c.stroke(); } R = R.filter(r => r.t < r.life);
    for (const p of P) { p.t += dt; const k = p.t / p.life; if (k >= 1) continue; p.vy += p.g * dt; p.vx *= 1 - p.f * dt; p.vy *= 1 - p.f * dt; p.x += p.vx * dt; p.y += p.vy * dt; const a = k < .7 ? 1 : (1 - k) / .3; if (p.k === 'c') { c.globalCompositeOperation = 'source-over'; c.save(); c.translate(p.x, p.y); c.rotate(p.a += p.w * dt); c.scale(1, Math.cos(p.a * 1.6)); c.globalAlpha = a; c.fillStyle = `rgb(${p.c})`; c.fillRect(-p.s, -p.s * .6, p.s * 2, p.s * 1.2); c.restore(); c.globalAlpha = 1; c.globalCompositeOperation = 'lighter'; } else { c.strokeStyle = `rgba(${p.c},${a})`; c.lineWidth = p.s; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .03, p.y - p.vy * .03); c.stroke(); } } P = P.filter(p => p.t < p.life && p.y < H + 60);
    if (F) { F.t += dt; const k = F.t / F.life; if (k >= 1) F = null; else { c.globalCompositeOperation = 'source-over'; c.fillStyle = `rgba(${F.c},${F.a * (1 - k)})`; c.fillRect(0, 0, W, H); } } c.globalCompositeOperation = 'source-over'; if (P.length > 900) P.splice(0, P.length - 900);
  }
  const api = {
    init, tint: c => { goalT = rgb(c); }, set back(v) { on = v; if (bg) bg.style.display = v ? '' : 'none'; },
    burst(x, y, col, n, pow) { if (calm) return; const c = rgb(col).join(','); for (let i = 0; i < (n || 60); i++) { const a = Math.random() * 6.28, v = rnd(.2, 1) * (pow || 620); P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 420, f: 1.6, s: rnd(1.4, 4), c: Math.random() < .3 ? '255,255,255' : c, t: 0, life: rnd(.5, 1.3) }); } },
    spark(x, y, col, dir) { if (calm) return; const c = rgb(col).join(','); for (let i = 0; i < 4; i++) P.push({ x, y, vx: dir * rnd(60, 340), vy: rnd(-240, 40), g: 760, f: .5, s: rnd(1, 2.4), c: Math.random() < .5 ? '255,236,170' : c, t: 0, life: rnd(.25, .65) }); },
    ring(x, y, col, r, life) { if (!calm) R.push({ x, y, c: rgb(col).join(','), r: r || 420, t: 0, life: life || .8 }); },
    flash(col, a, life) { if (!calm) F = { c: rgb(col).join(','), a: a || .4, t: 0, life: life || .35 }; },
    rays(x, y, col, life) { if (!calm) raysOn = { x, y, c: rgb(col).join(','), t: 0, life: life || 2.4 }; },
    rain(cols, n) { if (calm) return; for (let i = 0; i < (n || 160); i++) P.push({ k: 'c', x: Math.random() * W, y: -Math.random() * H * .6 - 10, vx: rnd(-40, 40), vy: rnd(120, 320), g: 40, f: 0, s: rnd(2.5, 5.5), a: rnd(0, 6), w: rnd(-7, 7), c: rgb(cols[i % cols.length]).join(','), t: 0, life: 5 }); },
    at(el) { const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; },
  };
  root.FX = api;
})(window);
