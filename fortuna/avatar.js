// Портреты рисуются кодом: оттенок кожи, форма лица, волосы, борода, форма клуба. Фотографий нет.
(function (root) {
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, k) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); }, INK = '#1c1433';
  // лицо, тень, блик, губы
  const SKIN = [null, ['#ffdfc9', '#eab597', '#fff0e2', '#d98a7c'], ['#f5c8a3', '#d79a72', '#ffe0c4', '#c77865'], ['#dca577', '#b57a4f', '#efc094', '#a85f4b'], ['#b57a50', '#8c5633', '#cd9468', '#8a4a3a'], ['#87553a', '#613823', '#a06d4d', '#6c3429'], ['#5e3a29', '#402419', '#79503b', '#4b221c']];
  const HAIR = { k: ['#18141d', '#3b3444'], d: ['#38241a', '#5d4030'], b: ['#6d4526', '#93663c'], l: ['#d7a64c', '#f0cd7f'], r: ['#ae5128', '#d57c48'], g: ['#8f8e99', '#bcbbc6'], w: ['#eadcae', '#fff6d6'] };
  const lookOf = p => root.Looks.look(p);
  function tones(l) { const s = SKIN[l.s] || SKIN[2], h = HAIR[l.c] || HAIR.d; return { face: s[0], shade: s[1], light: s[2], lip: s[3], hair: h[0], hi: h[1], beard: l.c === 'l' || l.c === 'r' ? mix(h[0], '#5a3a1c', .3) : l.c === 'w' ? '#18141d' : h[0], brow: l.c === 'w' ? '#2b2126' : l.c === 'l' ? '#8d6a35' : h[0] }; }
  const el = (c, x, y, rx, ry, r) => { c.beginPath(); c.ellipse(x, y, rx, ry, r || 0, 0, 7); c.fill(); };
  const BACK = { long: 1, wavy: 1, bigcurls: 1 };

  // голова: центр (0,0), полуширина 1, полувысота 1.2
  function head(c, L, T, small) {
    const h = L.h, jaw = [.62, .76, .54][L.f || 0], chin = [1.24, 1.2, 1.32][L.f || 0]; c.fillStyle = T.hair;
    if (h === 'long') { c.beginPath(); c.moveTo(-1.1, -.5); c.bezierCurveTo(-1.5, .6, -1.5, 1.4, -1.2, 1.85); c.lineTo(1.2, 1.85); c.bezierCurveTo(1.5, 1.4, 1.5, .6, 1.1, -.5); c.fill(); }
    if (h === 'tail') { c.beginPath(); c.moveTo(.7, -.6); c.bezierCurveTo(1.7, -.3, 1.75, .9, 1.35, 1.9); c.bezierCurveTo(1.1, 1.6, 1, 1, .7, .8); c.fill(); }
    if (h === 'bun') el(c, .05, -1.6, .45, .38); if (h === 'afro') el(c, 0, -.5, 1.6, 1.4);
    if (h === 'bigcurls') for (const [x, y, r] of [[-1.15, -.6, .5], [-1.35, .05, .46], [-1.32, .65, .42], [-1.1, 1.15, .36], [1.15, -.6, .5], [1.35, .05, .46], [1.32, .65, .42], [1.1, 1.15, .36], [-.6, -1.2, .52], [.1, -1.36, .52], [.75, -1.12, .48]]) el(c, x, y, r, r);
    if (h === 'dreads') for (const [x, y] of [[-1.1, .1], [-1.3, .28], [1.1, .1], [1.3, .28], [-.93, .3], [.93, .3]]) el(c, x, y, .19, .85, x * .12);
    if (h === 'wavy') { c.beginPath(); c.moveTo(-1.05, -.7); c.bezierCurveTo(-1.42, -.1, -1.32, .5, -1.05, .8); c.lineTo(1.05, .8); c.bezierCurveTo(1.32, .5, 1.42, -.1, 1.05, -.7); c.fill(); }
    if (!BACK[h]) { c.fillStyle = T.shade; el(c, -1.01, .08, .19, .29); el(c, 1.01, .08, .19, .29); c.fillStyle = T.face; el(c, -1.03, .06, .11, .19); }
    const face = () => { c.beginPath(); c.moveTo(-1, -.35); c.bezierCurveTo(-1.02, -1.55, 1.02, -1.55, 1, -.35); c.bezierCurveTo(1.01, .4, jaw + .1, chin - .08, 0, chin); c.bezierCurveTo(-jaw - .1, chin - .08, -1.01, .4, -1, -.35); c.closePath(); };
    c.fillStyle = T.face; face(); c.fill(); c.save(); face(); c.clip();
    c.fillStyle = T.shade; c.globalAlpha = .75; c.beginPath(); c.moveTo(.45, -1.6); c.bezierCurveTo(.95, -.6, .62, .3, .3, 1.45); c.lineTo(1.4, 1.45); c.lineTo(1.4, -1.6); c.fill(); c.globalAlpha = .8; c.fillStyle = T.light; el(c, -.36, -.48, .46, .2, -.25); el(c, -.5, .3, .2, .13, .3); c.globalAlpha = 1;
    // борода
    c.fillStyle = T.beard; const low = (y, a) => { c.globalAlpha = a; c.beginPath(); c.moveTo(-1.1, y); c.quadraticCurveTo(-.78, .52, -.47, .42); c.quadraticCurveTo(0, .24, .47, .42); c.quadraticCurveTo(.78, .52, 1.1, y); c.lineTo(1.1, 1.5); c.lineTo(-1.1, 1.5); c.fill(); c.globalAlpha = 1; };
    if (L.b === 1) low(.2, .24); if (L.b === 2) { low(-.12, .93); c.fillStyle = T.face; el(c, 0, .69, .29, .13); } if (L.b === 3) { el(c, 0, 1.06, .3, .28); el(c, 0, .47, .34, .07); } if (L.b === 4) el(c, 0, .46, .4, .1);
    // линия волос
    c.fillStyle = T.hair; const cap = (y, dip, a) => { c.globalAlpha = a || 1; c.beginPath(); c.moveTo(-1.2, .05); c.quadraticCurveTo(-.88, -.2, -.82, y); c.quadraticCurveTo(0, y + dip, .82, y); c.quadraticCurveTo(.88, -.2, 1.2, .05); c.lineTo(1.4, -1.7); c.lineTo(-1.4, -1.7); c.fill(); c.globalAlpha = 1; };
    if (h === 'buzz') cap(-.7, -.1, .82); else if (h === 'triangle') { c.beginPath(); c.moveTo(-.5, -1.4); c.lineTo(.5, -1.4); c.lineTo(0, -.62); c.fill(); } else if (h === 'bald') { c.globalAlpha = .55; c.fillStyle = '#fff'; el(c, -.3, -1, .3, .12, -.4); c.globalAlpha = 1; }
    else if (h === 'fade' || h === 'twists' || h === 'highcurl') { cap(-.62, -.05, .42); c.beginPath(); c.moveTo(-.88, -.62); c.quadraticCurveTo(0, -.78, .88, -.62); c.lineTo(1.1, -1.7); c.lineTo(-1.1, -1.7); c.fill(); }
    else if (h === 'braids') { cap(-.66, -.12); c.strokeStyle = T.shade; c.lineWidth = .06; for (const x of [-.62, -.32, 0, .32, .62]) { c.beginPath(); c.moveTo(x, -.76); c.quadraticCurveTo(x * .95, -1.1, x * .7, -1.5); c.stroke(); } }
    else if (h === 'mohawk') cap(-.7, -.1, .4); else if (h === 'crop') { cap(-.5, .02); for (const x of [-.6, -.3, 0, .3, .6]) { c.beginPath(); c.moveTo(x - .18, -.55); c.lineTo(x + .02, -.36); c.lineTo(x + .2, -.55); c.fill(); } }
    else if (h === 'curtain') { c.beginPath(); c.moveTo(-1.2, .2); c.bezierCurveTo(-.95, -.1, -.75, -.55, -.02, -1.02); c.bezierCurveTo(.75, -.55, .95, -.1, 1.2, .2); c.lineTo(1.4, -1.7); c.lineTo(-1.4, -1.7); c.fill(); }
    else cap(h === 'side' ? -.55 : -.6, h === 'bun' || h === 'tail' ? -.22 : -.05);
    c.restore();
    // объём
    c.fillStyle = T.hair; const vol = { short: .14, side: .16, quiff: .12, spiky: .1, curly: .14, wavy: .2, long: .16, tail: .06, bun: .05, dreads: .16, blond: .1, crop: .13, curtain: .22, fade: .1, buzz: .03 }[h];
    if (vol) { c.globalAlpha = h === 'buzz' ? .82 : 1; c.beginPath(); c.moveTo(h === 'fade' ? -.96 : -1.05, h === 'fade' ? -.5 : -.2); c.bezierCurveTo(-1.18 - vol, -1.55 - vol, 1.18 + vol, -1.55 - vol, h === 'fade' ? .96 : 1.05, h === 'fade' ? -.5 : -.2); c.lineTo(.86, -.6); c.quadraticCurveTo(0, -.95, -.86, -.6); c.fill(); c.globalAlpha = 1; }
    if (h === 'side') { c.beginPath(); c.moveTo(-.78, -.92); c.bezierCurveTo(-.5, -1.85, .95, -1.75, 1.1, -.72); c.bezierCurveTo(.6, -.5, -.1, -.6, -.78, -.92); c.fill(); }
    if (h === 'quiff') { c.beginPath(); c.moveTo(-.85, -.7); c.bezierCurveTo(-1.05, -1.75, .1, -1.98, .85, -1.48); c.bezierCurveTo(1.1, -1.2, 1, -.8, .85, -.62); c.bezierCurveTo(.3, -1, -.3, -.95, -.85, -.7); c.fill(); }
    if (h === 'spiky' || h === 'blond') for (const x of [-.7, -.35, 0, .35, .7]) { c.beginPath(); c.moveTo(x - .24, -1); c.lineTo(x * 1.25, -1.68 + Math.abs(x) * .35); c.lineTo(x + .24, -1); c.fill(); }
    if (h === 'curly' || h === 'highcurl') { const u = h === 'highcurl' ? -.16 : 0; for (const [x, y, r] of h === 'curly' ? [[-.94, -.7, .3], [-.64, -1.1, .34], [-.16, -1.28, .36], [.34, -1.24, .35], [.76, -.96, .32], [.98, -.6, .26]] : [[-.74, -1, .3], [-.42, -1.3, .33], [0, -1.42, .34], [.42, -1.3, .33], [.74, -1, .3], [-.2, -1.05, .36], [.25, -1.05, .36]]) el(c, x, y + u * .4, r, r); c.fillStyle = T.hi; for (const [x, y] of [[-.55, -1.2], [-.08, -1.4], [.42, -1.32], [-.8, -.85]]) el(c, x, y + u, .1, .07, -.4); }
    if (h === 'twists') for (const [x, a] of [[-.78, -.5], [-.48, -.28], [-.16, -.08], [.16, .08], [.48, .28], [.78, .5]]) el(c, x, -1.2 + Math.abs(x) * .28, .16, .34, a);
    if (h === 'mohawk') { c.beginPath(); c.moveTo(-.28, -.7); c.lineTo(-.26, -1.68); c.quadraticCurveTo(0, -1.86, .26, -1.68); c.lineTo(.28, -.7); c.fill(); }
    if (h === 'dreads') for (const x of [-.75, -.4, 0, .4, .75]) el(c, x, -1.05 + Math.abs(x) * .3, .2, .36, x * .5);
    // блики на волосах
    if (['side', 'quiff', 'short', 'crop', 'wavy', 'curtain', 'long', 'tail', 'bun', 'spiky'].includes(h)) { c.strokeStyle = T.hi; c.lineWidth = .08; c.lineCap = 'round'; c.beginPath(); const y = h === 'quiff' ? -1.42 : -1.2; c.moveTo(-.62, y + .2); c.quadraticCurveTo(-.3, y - .14, .15, y - .1); if (!small) { c.moveTo(-.4, y + .24); c.quadraticCurveTo(-.05, y + .02, .4, y + .08); } c.stroke(); }
    if (L.x === 'band') { c.strokeStyle = '#fff'; c.lineWidth = .17; c.beginPath(); c.moveTo(-1.02, -.5); c.quadraticCurveTo(0, -.86, 1.02, -.5); c.stroke(); }
    if (L.x === 'helmet') { c.fillStyle = '#20242f'; c.beginPath(); c.moveTo(-1.16, .3); c.bezierCurveTo(-1.45, -1.9, 1.45, -1.9, 1.16, .3); c.lineTo(.86, .2); c.quadraticCurveTo(.95, -.75, 0, -.72); c.quadraticCurveTo(-.95, -.75, -.86, .2); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = .09; c.beginPath(); c.moveTo(-.7, -1.02); c.quadraticCurveTo(0, -1.4, .7, -1.02); c.stroke(); }
    if (L.x === 'cap') { c.fillStyle = '#2a2633'; c.beginPath(); c.moveTo(-1.12, -.55); c.bezierCurveTo(-1.35, -1.85, 1.35, -1.85, 1.12, -.55); c.quadraticCurveTo(0, -.85, -1.12, -.55); c.fill(); el(c, 0, -.56, .98, .16); }
    // черты лица
    c.lineCap = 'round'; if (small) { c.fillStyle = '#17121c'; el(c, -.36, 0, .13, .15); el(c, .36, 0, .13, .15); return; }
    c.fillStyle = '#fff'; el(c, -.38, -.02, .19, .115); el(c, .38, -.02, .19, .115); c.fillStyle = L.e ? '#4a83b5' : L.s <= 2 ? '#6b4a2e' : '#2b1a12'; el(c, -.36, -.02, .1, .1); el(c, .4, -.02, .1, .1); c.fillStyle = '#100c14'; el(c, -.36, -.02, .05, .05); el(c, .4, -.02, .05, .05); c.fillStyle = '#fff'; el(c, -.4, -.06, .025, .025); el(c, .36, -.06, .025, .025);
    c.strokeStyle = mix(T.shade, '#1a1014', .45); c.lineWidth = .05; c.beginPath(); c.moveTo(-.58, -.04); c.quadraticCurveTo(-.38, -.18, -.18, -.04); c.moveTo(.18, -.04); c.quadraticCurveTo(.38, -.18, .58, -.04); c.stroke();
    c.strokeStyle = T.brow; c.lineWidth = .12; c.beginPath(); c.moveTo(-.6, -.27); c.quadraticCurveTo(-.4, -.4, -.17, -.29); c.moveTo(.17, -.29); c.quadraticCurveTo(.4, -.4, .6, -.27); c.stroke();
    c.strokeStyle = T.shade; c.lineWidth = .09; c.beginPath(); c.moveTo(.07, -.05); c.quadraticCurveTo(.2, .25, .15, .31); c.quadraticCurveTo(0, .39, -.15, .3); c.stroke();
    if (L.g) { c.strokeStyle = '#1b1822'; c.lineWidth = .075; for (const x of [-.39, .39]) { c.fillStyle = 'rgba(200,225,255,.16)'; c.beginPath(); c.roundRect(x - .29, -.2, .58, .4, .15); c.fill(); c.stroke(); } c.beginPath(); c.moveTo(-.1, -.05); c.quadraticCurveTo(0, -.11, .1, -.05); c.moveTo(-.68, -.06); c.lineTo(-1, -.12); c.moveTo(.68, -.06); c.lineTo(1, -.12); c.stroke(); }
    c.strokeStyle = T.lip; c.lineWidth = .1; c.beginPath(); c.moveTo(-.25, .66); c.quadraticCurveTo(0, .75, .25, .65); c.stroke();
  }
  // одежда тренера
  function wear(c, k) {
    c.fillStyle = k.a; c.fillRect(-3, 1, 6, 4); const poly = (col, ...p) => { c.fillStyle = col; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); }, dk = mix(k.a, '#05040a', .45), lt = mix(k.a, '#ffffff', .16);
    if (k.wear === 'suit') { poly('#f4f2fa', [-.75, 1.2], [.75, 1.2], [0, 3.7]); poly(k.b, [-.16, 1.72], [.16, 1.72], [.24, 3], [0, 3.5], [-.24, 3]); poly(mix(k.b, '#05040a', .3), [-.2, 1.62], [.2, 1.62], [.13, 1.95], [-.13, 1.95]); poly(lt, [-.62, 1.2], [-1.25, 1.75], [-.95, 2.2], [-1.1, 2.4], [0, 3.8]); poly(lt, [.62, 1.2], [1.25, 1.75], [.95, 2.2], [1.1, 2.4], [0, 3.8]); }
    else if (k.wear === 'roll') { c.fillStyle = dk; c.beginPath(); c.ellipse(0, 1.5, .78, .34, 0, 0, 7); c.fill(); c.fillStyle = lt; c.beginPath(); c.ellipse(0, 1.36, .74, .26, 0, 0, 7); c.fill(); }
    else { poly('#f4f2fa', [-2.5, 2.1], [-2.2, 1.75], [-1.5, 4.2], [-1.85, 4.2]); poly('#f4f2fa', [2.5, 2.1], [2.2, 1.75], [1.5, 4.2], [1.85, 4.2]); poly(lt, [-.7, 1.2], [.7, 1.2], [.35, 2.05], [-.35, 2.05]); c.strokeStyle = '#e9e6f5'; c.lineWidth = .07; c.beginPath(); c.moveTo(0, 1.9); c.lineTo(0, 4.2); c.stroke(); }
  }
  function shirt(c, kit, gk) {
    const body = () => { c.beginPath(); c.moveTo(-.52, 1.32); c.bezierCurveTo(-1.3, 1.5, -2.2, 1.6, -2.45, 2.6); c.lineTo(-2.6, 4.2); c.lineTo(2.6, 4.2); c.lineTo(2.45, 2.6); c.bezierCurveTo(2.2, 1.6, 1.3, 1.5, .52, 1.32); c.quadraticCurveTo(0, 2.05, -.52, 1.32); c.closePath(); };
    c.save(); body(); c.clip(); if (kit.wear) wear(c, kit); else Kits.paint(c, kit, gk, 2.6, 1.2, 4.2); const g = c.createLinearGradient(-2, 1, 2.4, 4); g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(10,6,24,.34)'); c.fillStyle = g; c.fillRect(-3, 1, 6, 4); c.strokeStyle = 'rgba(10,6,24,.22)'; c.lineWidth = .06; c.beginPath(); c.moveTo(-1.62, 2.3); c.quadraticCurveTo(-1.45, 3.2, -1.55, 4.2); c.moveTo(1.62, 2.3); c.quadraticCurveTo(1.45, 3.2, 1.55, 4.2); c.stroke(); c.restore();
    if (kit.wear) return; c.strokeStyle = gk ? '#1c1433' : kit.t; c.lineWidth = .17; c.lineCap = 'round'; c.beginPath(); c.moveTo(-.56, 1.33); c.quadraticCurveTo(0, 2.08, .56, 1.33); c.stroke();
  }
  // портрет по пояс в квадрат s×s
  function bust(c, p, kit, s) {
    const L = lookOf(p), T = tones(L); c.save(); c.translate(s / 2, s * .44); const k = s * .205; c.scale(k, k);
    c.fillStyle = T.shade; c.beginPath(); c.moveTo(-.55, .7); c.lineTo(-.6, 1.45); c.quadraticCurveTo(0, 2.1, .6, 1.45); c.lineTo(.55, .7); c.fill(); c.fillStyle = T.face; c.beginPath(); c.moveTo(-.55, 1); c.lineTo(-.6, 1.45); c.quadraticCurveTo(-.25, 1.85, .05, 1.72); c.quadraticCurveTo(-.3, 1.4, -.3, 1.1); c.fill();
    shirt(c, kit, p.pos === 'GK'); head(c, L, T, false); c.restore();
  }
  const cache = new Map();
  function url(p, kit, s) { const key = p.id + kit.id + s; if (cache.has(key)) return cache.get(key); const c = document.createElement('canvas'); c.width = c.height = s; bust(c.getContext('2d'), p, kit, s); const u = c.toDataURL(); if (cache.size > 900) cache.clear(); cache.set(key, u); return u; }
  root.Avatar = { wear, bust, head, url, tones, lookOf, mix, INK, SKIN, HAIR, forget: () => cache.clear() };
})(window);
