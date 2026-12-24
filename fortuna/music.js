// Фоновая музыка собирается на лету: синтезаторы, бас, ударные. Чужих записей нет.
// mode: menu — спокойный вайб, spin — нарастание, pick — бит, match — тихо под трибуны
(function (root) {
  const BPM = 106, S16 = 60 / BPM / 4, N = m => 440 * Math.pow(2, (m - 69) / 12);
  const CH = [[53, 56, 60, 63], [49, 53, 56, 60], [56, 60, 63, 67], [51, 55, 58, 62]], ROOT = [29, 25, 32, 27];   // Fm9 – Db – Ab – Eb
  const ARP = [0, 2, 3, 1, 2, 0, 3, 2, 1, 3, 2, 0, 3, 1, 2, 3], BASS = [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0], LEAD = [[72, 0], [75, 3], [77, 6], [80, 10], [79, 14], [75, 18], [72, 22], [70, 27], [68, 32], [72, 36], [75, 40], [79, 46], [77, 50], [75, 54], [70, 58]];
  // тема матча: ре минор, своя мелодия
  const MS16 = 60 / 128 / 4, MR = [38, 38, 34, 34, 41, 41, 36, 33], MC = [[62, 65, 69, 74], [62, 65, 69, 74], [58, 62, 65, 70], [58, 62, 65, 70], [60, 65, 69, 72], [60, 65, 69, 72], [60, 64, 67, 72], [57, 61, 64, 69]];
  const MEL = [[69, 0, 6], [67, 6, 2], [65, 8, 4], [67, 12, 4], [69, 16, 12], [65, 32, 6], [67, 38, 2], [70, 40, 8], [69, 48, 6], [65, 54, 8], [72, 64, 6], [70, 70, 2], [69, 72, 4], [67, 76, 4], [69, 80, 12], [67, 96, 4], [69, 100, 4], [72, 104, 6], [73, 112, 6], [69, 118, 8]];
  const MIX = { menu: { pad: .8, arp: .55, bass: .55, drum: .5, hat: .4, lead: .35, cut: 1700, out: 1.4 }, spin: { pad: 1, arp: 1, bass: .8, drum: .9, hat: 1, lead: 0, cut: 5200, out: 1.4 }, pick: { pad: .6, arp: .7, bass: .9, drum: .85, hat: .7, lead: 0, cut: 2500, out: 1.3 }, match: { pad: .5, arp: .5, bass: .7, drum: .8, hat: .3, lead: .3, clap: .5, choir: .35, cut: 2600, out: 1.05 }, off: { out: 0 } };
  class Music {
    constructor(ac, dest) {
      this.ac = ac; const g = v => { const n = ac.createGain(); n.gain.value = v; return n; }; this.out = g(0); this.comp = ac.createDynamicsCompressor(); this.comp.threshold.value = -16; this.comp.ratio.value = 5; this.out.connect(this.comp).connect(dest || ac.destination);
      this.duck = g(1); this.duck.connect(this.out); this.lp = ac.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 1500; this.lp.Q.value = 1.4; this.lp.connect(this.duck);
      this.b = { pad: g(0), arp: g(0), bass: g(0), drum: g(0), hat: g(0), lead: g(0), clap: g(0), choir: g(0) }; this.b.pad.connect(this.lp); this.b.arp.connect(this.lp); this.b.bass.connect(this.duck); this.b.drum.connect(this.out); this.b.hat.connect(this.out); this.b.lead.connect(this.lp); this.b.clap.connect(this.out); this.heat = 0; this.lift = 0;
      const cf = [[620, 5, .9], [1080, 7, .55], [2650, 9, .18]]; for (const [f, q, v] of cf) { const n = ac.createBiquadFilter(), gg = g(v); n.type = 'bandpass'; n.frequency.value = f; n.Q.value = q; this.b.choir.connect(n).connect(gg).connect(this.duck); }
      const d = ac.createDelay(1), fb = g(.38), w = g(.4); d.delayTime.value = S16 * 3; this.b.arp.connect(d); this.b.lead.connect(d); d.connect(fb).connect(d); d.connect(w).connect(this.duck);
      const n = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), x = n.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; this.nz = n; this.step = 0; this.next = 0; this.mode = 'off'; this.set('menu', true);
    }
    set(m, now) { if (this.mode === m) return; if (m === 'match' || this.mode === 'match') this.step = 0; this.mode = m; const x = MIX[m], t = this.ac.currentTime, k = now ? .05 : m === 'spin' ? .5 : .7; for (const q in this.b) if (x[q] != null) this.b[q].gain.setTargetAtTime(x[q], t, k); this.out.gain.setTargetAtTime(x.out, t, m === 'off' ? .15 : k); if (x.cut) this.lp.frequency.setTargetAtTime(x.cut, t, m === 'spin' ? 1.6 : .6); }
    osc(type, f, t, len, vol, bus, det, att) { const a = this.ac, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det || 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + (att || .005)); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(bus); o.start(t); o.stop(t + len + .02); return o; }
    noise(t, len, vol, freq, type, bus) { const a = this.ac, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = this.nz; f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(f).connect(g).connect(bus); s.start(t, Math.random() * .5); s.stop(t + len + .02); }
    // ---------- Матч: стадионная тема, 128 ударов в минуту. Чем горячее момент, тем больше слоёв ----------
    hot(v, late) { this.heat += (v - this.heat) * .06; this.lift = late; if (this.mode !== 'match') return; const t = this.ac.currentTime, h = Math.min(1, this.heat + late * .35); if (t - (this.ht || 0) < .2) return; this.ht = t; const b = this.b, s = (k, x) => b[k].gain.setTargetAtTime(x, t, .35); s('arp', .32 + h * .75); s('hat', .1 + h * .75); s('clap', .25 + h * .85); s('choir', h > .3 ? .35 + h * .95 : .12); s('lead', .2 + h * .5); s('drum', .68 + h * .35); this.lp.frequency.setTargetAtTime(1500 + h * 4200, t, .4); }
    match(i, t) {
      const s = i % 16, bar = Math.floor(i / 16), c = bar % 8, B = this.b, R = MR[c], ch = MC[c], h = Math.min(1, this.heat + this.lift * .35), S = MS16;
      // струнное остинато
      const o = [0, 0, 2, 0, 1, 0, 2, 1, 0, 0, 2, 0, 1, 2, 3, 1][s]; this.osc('sawtooth', N(ch[o] + (h > .55 && s % 4 === 3 ? 12 : 0)), t, .13, .06, B.arp, -6); this.osc('sawtooth', N(ch[o]), t, .13, .05, B.arp, 7);
      // бас и низкая медь
      if ([1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0][s]) { this.osc('sawtooth', N(R), t, .2, .13, B.bass); this.osc('sine', N(R), t, .24, .26, B.bass); }
      if (s === 0 || s === 6 && c % 2) for (const n of [ch[0] - 12, ch[1] - 12, ch[2] - 12]) for (const d of [-7, 6]) this.osc('sawtooth', N(n), t, s ? .5 : 1.1, .05, B.pad, d, .03);
      // топот и барабаны трибун
      const boom = (f, v, l) => { const k = this.osc('sine', f, t, l, v, B.drum); k.frequency.setValueAtTime(f, t); k.frequency.exponentialRampToValueAtTime(f * .32, t + .13); };
      if (s % 4 === 0) { boom(138, .6, .28); this.noise(t, .07, .12, 240, 'lowpass', B.drum); this.duck.gain.setValueAtTime(.55, t); this.duck.gain.linearRampToValueAtTime(1, t + .2); }
      if ([3, 10, 11].includes(s) || c === 7 && s > 11) boom(c === 7 && s > 11 ? 230 - (s - 12) * 28 : 196, .34, .2);
      // хлопки: два, три, четыре — как на трибуне
      const cl = [[4, 12], [4, 12, 14], [4, 12], [4, 7, 8, 10, 12]][c % 4]; if (cl.includes(s)) for (const d of [0, .011, .023]) this.noise(t + d, .09, .3, 1500 + d * 9000, 'bandpass', B.clap);
      if (s % 2 === 0 || h > .6) this.noise(t, .035, s % 4 === 2 ? .15 : .07, 9000, 'highpass', B.hat);
      // хор и мелодия
      for (const [n, at, l] of MEL) if (at === i % 128) { for (const d of [-14, -4, 5, 13]) { const q = this.osc('sawtooth', N(n), t, l * S * 1.15, .055, B.choir, d, .07); q.frequency.setValueAtTime(N(n) * .97, t); q.frequency.exponentialRampToValueAtTime(N(n), t + .09); } this.osc('square', N(n), t, l * S * .9, .035, B.lead, 0, .03); this.osc('sawtooth', N(n - 12), t, l * S * .9, .05, B.lead, 5, .03); }
    }
    play(i, t) {
      if (this.mode === 'match') return this.match(i, t);
      const s = i % 16, bar = Math.floor(i / 16), c = bar % 4, ch = CH[c], B = this.b, spin = this.mode === 'spin';
      if (s === 0) for (const n of ch) for (const d of [-9, 8]) this.osc('sawtooth', N(n), t, S16 * 17, .035, B.pad, d, .25);
      this.osc('square', N(ch[ARP[s]] + (s % 8 > 5 ? 24 : 12)), t, .2, .05, B.arp, 0);
      if (BASS[s]) { this.osc('sawtooth', N(ROOT[c] + 12), t, .26, .1, B.bass); this.osc('sine', N(ROOT[c] + 12), t, .34, .3, B.bass); }
      if (s === 0 || s === 6 && bar % 2 || s === 8 || spin && s % 4 === 0) { const o = this.osc('sine', 150, t, .3, .62, B.drum); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .11); this.duck.gain.setValueAtTime(.42, t); this.duck.gain.linearRampToValueAtTime(1, t + .24); }
      if (s === 4 || s === 12) { this.noise(t, .19, .3, 1700, 'bandpass', B.drum); this.osc('triangle', 190, t, .1, .13, B.drum); }
      if (s % 2 === 0 || spin || s === 15) this.noise(t, s === 14 ? .16 : .045, s % 4 === 2 ? .13 : .07, 8200, 'highpass', B.hat);
      const p = i % 128; if (p < 64) for (const [n, at] of LEAD) if (at === p) { this.osc('triangle', N(n), t, .55, .1, B.lead, 0, .02); this.osc('sawtooth', N(n), t, .4, .018, B.lead, 7, .02); }
    }
    run(until) { if (!this.next || this.next < this.ac.currentTime - .5) this.next = this.ac.currentTime + .06; while (this.next < until) { this.play(this.step++, this.next + (this.mode === 'match' || this.step % 2 ? 0 : S16 * .12)); this.next += this.mode === 'match' ? MS16 : S16; } }
    start() { if (!this.iv) this.iv = setInterval(() => { if (this.ac.state === 'running' && this.mode !== 'off') this.run(this.ac.currentTime + (document.hidden ? 1.4 : .25)); }, 90); }
    riser(len) { const a = this.ac, t = a.currentTime, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = this.nz; s.loop = true; f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(7000, t + len); g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(.11, t + len); g.gain.linearRampToValueAtTime(0, t + len + .06); s.connect(f).connect(g).connect(this.comp); s.start(t); s.stop(t + len + .1); }
    drop(big) { const t = this.ac.currentTime, o = this.osc('sine', 95, t, 1.1, .7, this.comp); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(28, t + .9); this.noise(t, .9, .22, 3000, 'lowpass', this.comp); if (big) [65, 68, 72, 77, 80, 84].forEach((n, i) => this.osc('sawtooth', N(n), t + i * .06, 1.5, .06, this.lp, i * 3)); }
  }
  let m = null, vol = null, want = 'menu'; const lv = () => root.Opt ? Opt.gain('music') : 1;
  root.Tune = { Music, start(ac) { if (!m && ac) { vol = ac.createGain(); vol.gain.value = lv(); vol.connect(ac.destination); m = new Music(ac, vol); m.start(); if (!lv()) m.set('off'); else { m.mode = ''; m.set(want); } } }, mode(k) { want = k; if (m && lv()) m.set(k); }, volume() { if (!m) return; vol.gain.setTargetAtTime(lv(), vol.context.currentTime, .04); m.set(lv() ? want : 'off'); }, heat: (v, l) => m && lv() && m.hot(v, l || 0), riser: l => m && lv() && m.riser(l), drop: b => m && lv() && m.drop(b) };
})(typeof window !== 'undefined' ? window : globalThis);
