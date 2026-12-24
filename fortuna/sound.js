// Звук синтезируется на лету: трибуны, свисток, удар, рёв после гола
(function (root) {
  let ac = null, crowd = null, noise = null, FXG = null, CRG = null;
  function start() {
    if (ac) { ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); FXG = ac.createGain(); CRG = ac.createGain(); const lim = ac.createDynamicsCompressor(); lim.threshold.value = -6; lim.ratio.value = 8; FXG.connect(lim); CRG.connect(lim); lim.connect(ac.destination); volume(true);
    noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); const d = noise.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * .93 + (Math.random() * 2 - 1) * .07; d[i] = l * 4; }
    const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = .5; crowd = ac.createGain(); crowd.gain.value = 0; s.connect(f).connect(crowd).connect(CRG); s.start(); if (window.Tune) Tune.start(ac);
  }
  const ok = () => ac;
  function volume(now) { if (!ac) return; for (const [n, k] of [[FXG, 'fx'], [CRG, 'crowd']]) now ? n.gain.value = Opt.gain(k) : n.gain.setTargetAtTime(Opt.gain(k), ac.currentTime, .03); }
  // напряжение 0..1: трибуны гудят громче у чужих ворот
  function mood(v) { if (crowd) crowd.gain.setTargetAtTime(.05 + v * .2, ac.currentTime, .35); }
  function whistle(n) { if (!ok()) return; for (let i = 0; i < (n || 1); i++) { const t = ac.currentTime + i * .38, g = ac.createGain(), o = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(); o.type = 'square'; o.frequency.value = 2350; m.frequency.value = 38; mg.gain.value = 160; m.connect(mg).connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.045, t + .02); g.gain.setValueAtTime(.045, t + (i === n - 1 && n > 1 ? .6 : .2)); g.gain.linearRampToValueAtTime(0, t + (i === n - 1 && n > 1 ? .75 : .28)); o.connect(g).connect(FXG); o.start(t); m.start(t); o.stop(t + .8); m.stop(t + .8); } }
  function kick(p) { if (!ok()) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(52, t + .1); g.gain.setValueAtTime(p || .12, t); g.gain.exponentialRampToValueAtTime(.001, t + .14); o.connect(g).connect(FXG); o.start(t); o.stop(t + .15); }
  function burst(freq, len, vol, bus) { if (!ok()) return; const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .7; g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(vol, t + .14); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f).connect(g).connect(bus || CRG); s.start(t); s.stop(t + len); }
  // короткие синтез-эффекты интерфейса
  function blip(f, len, vol, type) { if (!ok()) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + len); g.gain.setValueAtTime(vol || .08, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(FXG); o.start(t); o.stop(t + len); }
  const whoosh = () => burst(1900, .32, .16, FXG), heart = () => { kick(.5); setTimeout(() => kick(.3), 160); };
  function goal(mine) { burst(mine ? 880 : 480, mine ? 4.6 : 2.4, mine ? .8 : .4); if (mine && ok()) [523, 659, 784, 1047].forEach((q, i) => { const t = ac.currentTime + .1 + i * .11, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = q; g.gain.setValueAtTime(.13, t); g.gain.exponentialRampToValueAtTime(.001, t + .5); o.connect(g).connect(FXG); o.start(t); o.stop(t + .5); }); }
  function tick() { if (!ok()) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(1500, t); o.frequency.exponentialRampToValueAtTime(700, t + .03); g.gain.setValueAtTime(.09, t); g.gain.exponentialRampToValueAtTime(.001, t + .045); o.connect(g).connect(FXG); o.start(t); o.stop(t + .05); }
  const ooh = () => burst(400, 1.3, .4);
  root.Sound = { start, mood, whistle, kick, goal, ooh, tick, blip, whoosh, heart, volume };
})(window);
