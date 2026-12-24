// «Хоррор 3D» — меню, комнаты, 3D от первого лица, управление и звук.
import * as THREE from 'three';
import { GLTFLoader } from '../d3/lib/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from '../d3/lib/jsm/utils/SkeletonUtils.js';
import { MeshoptDecoder } from '../d3/lib/jsm/libs/meshopt_decoder.module.js';

const Sim = window.Sim, C = Sim.CELL;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const get = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
const put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const rid = n => Array.from({ length: n }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.random() * 31 | 0]).join('');
const mobile = matchMedia('(pointer:coarse)').matches;
let cid; try { cid = sessionStorage.getItem('horror-cid') || rid(10); sessionStorage.setItem('horror-cid', cid); } catch (e) { cid = rid(10); }

/* ---------- звук ---------- */
let ac, master, noiseBuf;
function audio() {
  if (ac) { ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = .8; master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // гул пустой школы
    for (const [f, v] of [[41, .09], [43.5, .07], [87, .02]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = f; g.gain.value = v; const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 160; o.connect(l).connect(g).connect(master); o.start(); }
  } catch (e) { ac = null; }
}
function tone(f, d, v, type, at, to, pan) {
  if (!ac) return;
  const t = ac.currentTime + (at || 0), o = ac.createOscillator(), g = ac.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(Math.max(.002, v), t + .015); g.gain.exponentialRampToValueAtTime(.001, t + d);
  let out = o.connect(g); if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; out = out.connect(p); }
  out.connect(master); o.start(t); o.stop(t + d + .05);
}
function noise(d, v, freq, pan) {
  if (!ac || v < .003) return;
  const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = freq; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
  let out = s.connect(f).connect(g); if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; out = out.connect(p); }
  out.connect(master); s.start(t, Math.random() * .5); s.stop(t + d);
}
const bell = () => { for (let i = 0; i < 16; i++) { tone(880, .12, .05, 'square', i * .07); tone(1320, .1, .025, 'square', i * .07); } };

/* ---------- сеть ---------- */
let room = null, peers = [], online = false;
const me = { id: cid, nm: get('horror-name') };
let gid = '', lob = null, want = false, screen = 'menu';
let S = null, host = false, term = 0, seq = 0, hostSeen = 0, solo = false;
const others = () => { const m = new Map(); for (const p of peers) { const d = p.presence; if (p.sameTab || d.id === cid) continue; const q = m.get(d.id); if (!q || p.updatedAt > q.at) m.set(d.id, { ...d, at: p.updatedAt }); } return [...m.values()]; };
const members = () => others().filter(p => p.g === gid);
async function connect() {
  room = await window.claude.use('room');
  room.onPeers(ch => { peers = ch.peers.filter(p => p.presence && p.presence.id); sync(); });
  room.onConnection(ok => { online = ok; if (screen !== 'game') render(); });
}
const input = { x: 0, y: 0, yaw: 0, mv: 0, light: true, tp: 0, hold: false, use: 0, atk: 0, sns: 0, dsh: 0 };
function publish() {
  if (!room || solo) return;
  const d = { id: cid, nm: me.nm || 'Игрок', g: gid, want, in: input };
  if (lob && screen === 'lobby') d.lob = lob;
  if (host && S) d.h = { t: term, n: ++seq, S };
  room.presence(d).catch(() => {});
}
function sync() {
  if (screen === 'game' && !solo && S) {
    const hs = members().filter(p => p.h && p.h.S).sort((a, b) => b.h.t - a.h.t || (a.id < b.id ? -1 : 1))[0];
    if (!hs) return;
    if (host) { if (hs.h.t > term || (hs.h.t === term && hs.id < cid)) { host = false; term = hs.h.t; seq = 0; } else return; }
    if (hs.h.t < term || (hs.h.t === term && hs.h.n <= seq)) return;
    term = hs.h.t; seq = hs.h.n; S = hs.h.S; hostSeen = performance.now(); return;
  }
  if (screen === 'lobby' || screen === 'menu') {
    const hs = others().find(p => p.h && p.h.S && !p.h.S.over && p.h.S.p.some(q => q.id === cid) && (screen === 'menu' ? false : p.g === gid));
    if (hs) { S = hs.h.S; term = hs.h.t; seq = hs.h.n; host = false; hostSeen = performance.now(); startGame(); return; }
    render();
  }
}

/* ---------- меню ---------- */
let soloRole = 'surv', soloBots = 3, shown = '';
const HOW = `<div class="card"><h2>Как играть</h2><p class="muted">Ночь, школа заперта. <b>Ученики</b> ищут предохранители, вставляют их в щит в щитовой и бегут через главный выход. Упавшего можно поднять, в шкафчике можно спрятаться.<br><br>Один игрок — <b>Завуч</b>. Он ловит учеников, чует их сквозь стены и обыскивает шкафчики. Бег и фонарик выдают вас. Лучше в наушниках.</p></div>`;
function render() {
  if (screen === 'game') return;
  let h = `<h1>ПОСЛЕДНИЙ ЗВОНОК</h1><p class="muted">Хоррор 3D · один из вас — Завуч</p>`;
  if (screen === 'menu') {
    const rooms = others().filter(p => p.lob && p.g === p.lob.g);
    const mine = others().find(p => p.h && p.h.S && !p.h.S.over && p.h.S.p.some(q => q.id === cid));
    if (mine) h += `<div class="card"><button class="main" data-a="back" data-g="${esc(mine.g)}" style="width:100%">Вернуться в партию</button></div>`;
    h += `<div class="card"><input id="name" maxlength="14" placeholder="Ваше имя" value="${esc(me.nm)}"></div>
    <div class="card"><h2>С друзьями</h2>${online ? `<button class="main" data-a="create" style="width:100%">Создать комнату</button><div class="list">${rooms.map(p => `<div><span>Комната: ${esc(p.nm)}</span><button data-a="join" data-g="${esc(p.g)}">Войти</button></div>`).join('')}</div>` : `<p class="muted">Подключаюсь к серверу… Если не выходит, играйте с ботами.</p>`}</div>
    <div class="card"><h2>Одному, с ботами</h2><div class="row"><button data-a="role" data-v="surv" class="${soloRole === 'surv' ? 'on' : ''}">Я ученик</button><button data-a="role" data-v="mon" class="${soloRole === 'mon' ? 'on' : ''}">Я Завуч</button></div>
    <p class="muted" style="margin:8px 0 4px">Учеников всего</p><div class="row">${[1, 2, 3, 4, 5].map(n => `<button data-a="bots" data-v="${n}" class="${soloBots === n ? 'on' : ''}">${n}</button>`).join('')}</div>
    <button data-a="solo" class="main" style="width:100%;margin-top:8px">Начать</button></div>${HOW}<p style="margin-top:12px;text-align:center"><a href="../">← На главную</a></p>`;
  } else {
    const m = members();
    const creator = lob || (m.find(p => p.lob) || {}).lob;
    h += `<div class="card"><h2>Комната</h2><div class="list">${[{ id: cid, nm: me.nm || 'Игрок', want }, ...m].map(p => `<div><span>${esc(p.nm)}${p.id === cid ? ' (вы)' : ''}</span><span class="muted">${p.want ? 'хочет быть Завучем' : ''}</span></div>`).join('')}</div>
    <button data-a="want" class="${want ? 'on' : ''}" style="width:100%;margin-top:8px">${want ? '✓ Хочу быть Завучем' : 'Хочу быть Завучем'}</button></div>`;
    if (lob) h += `<div class="card"><h2>Боты-ученики</h2><div class="row">${[0, 1, 2, 3, 4].map(n => `<button data-a="lbots" data-v="${n}" class="${lob.bots === n ? 'on' : ''}">${n}</button>`).join('')}</div>
      <p class="muted" style="margin-top:8px">Если желающих в Завучи нет, выберется случайный игрок. Если вы один, Завучем будет бот.</p><button data-a="start" class="main" style="width:100%;margin-top:8px">Начать</button></div>`;
    else h += `<div class="card muted">${creator ? 'Ждём, пока создатель комнаты начнёт…' : 'Связь с создателем комнаты потеряна. Выйдите и зайдите заново.'}</div>`;
    h += HOW + `<button data-a="leave" style="width:100%;margin-top:10px">Выйти из комнаты</button>`;
  }
  if (h !== shown && !(document.activeElement && document.activeElement.id === 'name')) { shown = h; $('app').innerHTML = h; }
}
$('app').addEventListener('input', e => { if (e.target.id === 'name') { me.nm = e.target.value.trim(); put('horror-name', me.nm); } });
$('app').addEventListener('focusout', () => setTimeout(render, 50));
$('app').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a, v = b.dataset.v;
  audio(); if (document.activeElement && document.activeElement.id === 'name') document.activeElement.blur();
  if (a === 'role') soloRole = v; if (a === 'bots') soloBots = +v;
  if (a === 'create') { gid = rid(6); lob = { g: gid, bots: 0 }; screen = 'lobby'; }
  if (a === 'join') { gid = b.dataset.g; lob = null; screen = 'lobby'; }
  if (a === 'back') { gid = b.dataset.g; lob = null; screen = 'lobby'; sync(); return; }
  if (a === 'leave') { gid = ''; lob = null; want = false; screen = 'menu'; }
  if (a === 'want') want = !want;
  if (a === 'lbots') lob.bots = +v;
  if (a === 'solo') begin(true);
  if (a === 'start') begin(false);
  render(); publish();
});

const NAMES = ['Айдар', 'Даша', 'Ерлан', 'Мадина', 'Тимур', 'Камила'];
function begin(alone) {
  let list;
  const bot = i => ({ id: 'bot' + i, name: NAMES[i % NAMES.length] + ' (бот)', bot: true });
  if (alone) {
    const mine = { id: cid, name: me.nm || 'Вы', monster: soloRole === 'mon' };
    list = [mine]; const n = soloRole === 'mon' ? soloBots : soloBots - 1;
    for (let i = 0; i < n; i++) list.push(bot(i));
    if (soloRole === 'surv') list.push({ id: 'botm', name: 'Завуч', bot: true, monster: true });
  } else {
    const humans = [{ id: cid, nm: me.nm || 'Игрок', want }, ...members()].slice(0, 7);
    const wish = humans.filter(p => p.want), pool = wish.length ? wish : humans;
    const mon = humans.length > 1 ? pool[Math.random() * pool.length | 0].id : null;
    list = humans.map(p => ({ id: p.id, name: p.nm, monster: p.id === mon }));
    for (let i = 0; i < lob.bots; i++) list.push(bot(i));
    if (!mon) { if (list.length < 2) list.push(bot(0)); list.push({ id: 'botm', name: 'Завуч', bot: true, monster: true }); }
  }
  Sim.resetBots(); S = Sim.create(list); solo = alone; host = true; term = 1; seq = 0;
  startGame();
}

/* ---------- сцена ---------- */
let renderer, scene, cam, torch, hemi, ready = null;
const WH = 3.2;
function tex(w, h, draw, rx, ry) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rx) t.repeat.set(rx, ry); return t; }
const speck = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * a})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } };
const lam = o => new THREE.MeshLambertMaterial(o);
const phong = o => new THREE.MeshPhongMaterial({ shininess: 14, specular: '#222', ...o });
// одинаковые по материалу коробки рисуются одним вызовом: телефону так легче
const batches = new Map(), unit = new THREE.BoxGeometry(1, 1, 1);
function box(w, h, d, mat, x, y, z) { let b = batches.get(mat); if (!b) batches.set(mat, b = []); b.push(new THREE.Matrix4().makeScale(w, h, d).setPosition(x, y, z)); }
function flush() { for (const [mat, list] of batches) { const m = new THREE.InstancedMesh(unit, mat, list.length); list.forEach((t, i) => m.setMatrixAt(i, t)); scene.add(m); } batches.clear(); }
function sign(text, w, h, bg, fg, size) { return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex(512, Math.round(512 * h / w), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.font = `700 ${size}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = text.split('\n'); L.forEach((l, i) => g.fillText(l, W / 2, H / 2 + (i - (L.length - 1) / 2) * size * 1.25)); }), color: '#999' })); }

let fuseMeshes = [], panelLamps = [], doorMats, exitSign, redLights = [], lamps = [];
function buildSchool() {
  const wallT = tex(256, 512, (g, w, h) => {
    g.fillStyle = '#b9b4a4'; g.fillRect(0, 0, w, h); g.fillStyle = '#3f5c4e'; g.fillRect(0, h * .55, w, h); g.fillStyle = '#2b2f2c'; g.fillRect(0, h * .55, w, 6); g.fillRect(0, h - 16, w, 16); speck(g, w, h, 2500, .22);
    for (let i = 0; i < 7; i++) { const x = Math.random() * w, y = Math.random() * h * .5, gr = g.createLinearGradient(0, y, 0, y + 140); gr.addColorStop(0, 'rgba(60,45,30,.3)'); gr.addColorStop(1, 'rgba(60,45,30,0)'); g.fillStyle = gr; g.fillRect(x, y, 3 + Math.random() * 14, 140); }
  });
  const cells = [];
  for (let y = 0; y < Sim.H; y++) for (let x = 0; x < Sim.W; x++) if (Sim.G[y][x] === 1 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => Sim.G[y + b] && Sim.G[y + b][x + a] !== undefined && Sim.G[y + b][x + a] !== 1)) cells.push([x, y]);
  const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(C, WH, C), lam({ map: wallT }), cells.length), m4 = new THREE.Matrix4();
  cells.forEach(([x, y], i) => walls.setMatrixAt(i, m4.makeTranslation((x + .5) * C, WH / 2, (y + .5) * C))); scene.add(walls);
  const floorT = {
    lino: tex(256, 256, (g, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#6d6a5c' : '#57544a'; g.fillRect(x * 64, y * 64, 64, 64); } speck(g, w, h, 1800, .3); }),
    wood: tex(256, 256, (g, w, h) => { for (let y = 0; y < 256; y += 32) for (let x = (y / 32 % 2) * 64 - 64; x < 256; x += 128) { g.fillStyle = `hsl(28,40%,${22 + Math.random() * 9}%)`; g.fillRect(x + 1, y + 1, 126, 30); } speck(g, w, h, 900, .3); }),
    tile: tex(256, 256, (g, w, h) => { g.fillStyle = '#8b9396'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4a5052'; g.lineWidth = 3; for (let i = 0; i <= 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } speck(g, w, h, 1200, .3); })
  };
  const floor = (x1, y1, x2, y2, t, h) => { const w = (x2 - x1 + 1) * C, d = (y2 - y1 + 1) * C, map = t.clone(); map.repeat.set(w / 2.4, d / 2.4); map.needsUpdate = true; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), phong({ map })); m.rotation.x = -Math.PI / 2; m.position.set(x1 * C + w / 2, h || 0, y1 * C + d / 2); scene.add(m); };
  floor(0, 0, Sim.W - 1, Sim.H - 1, floorT.lino, -.01);
  for (const q of Sim.ROOMS) floor(...q.r, /Спортзал|Учительская|Библиотека/.test(q.n) ? floorT.wood : /Туалет|Столовая|Щитовая/.test(q.n) ? floorT.tile : floorT.lino, 0);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(Sim.W * C, Sim.H * C), lam({ color: '#4b4a46' })); ceil.rotation.x = Math.PI / 2; ceil.position.set(Sim.W * C / 2, WH, Sim.H * C / 2); scene.add(ceil);
  // мебель
  const top = lam({ color: '#6b4c31' }), leg = lam({ color: '#23262a' });
  const books = tex(128, 256, (g, w, h) => { g.fillStyle = '#2b1d12'; g.fillRect(0, 0, w, h); for (let y = 8; y < h; y += 50) for (let x = 4; x < w - 6;) { const b = 6 + Math.random() * 10; g.fillStyle = `hsl(${Math.random() * 360},30%,${22 + Math.random() * 22}%)`; g.fillRect(x, y + Math.random() * 8, b - 1, 40); x += b; } });
  const shelf = lam({ map: books });
  for (let y = 0; y < Sim.H; y++) for (let x = 0; x < Sim.W; x++) if (Sim.G[y][x] === 2) {
    const cx = (x + .5) * C, cz = (y + .5) * C;
    if (y <= 6 && x >= 10 && x <= 14) box(C * .9, 2.2, C, shelf, cx, 1.1, cz);
    else { box(C * .86, .07, C * .66, top, cx, .78, cz); box(.07, .76, C * .6, leg, cx - C * .38, .38, cz); box(.07, .76, C * .6, leg, cx + C * .38, .38, cz); box(C * .5, .06, .4, top, cx, .47, cz + .62); box(C * .5, .45, .05, leg, cx, .7, cz + .82); }
  }
  // шкафчики
  const lt = tex(128, 256, (g, w, h) => { g.fillStyle = '#4c6a76'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1d2b31'; g.lineWidth = 5; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#101a1e'; for (let i = 0; i < 6; i++) g.fillRect(28, 28 + i * 12, 72, 5); g.fillRect(96, 130, 10, 26); speck(g, w, h, 900, .35); });
  for (const [x, y, dx, dy] of Sim.LOCKERS) box(dx ? .55 : 1.05, 2.25, dx ? 1.05 : .55, phong({ map: lt }), (x + .5 + dx * .33) * C, 1.12, (y + .5 + dy * .33) * C);
  // доски, окна, таблички
  const place = (m, x, y, z, ry) => { m.position.set(x, y, z); m.rotation.y = ry || 0; scene.add(m); };
  const board = t => sign(t, 4.2, 1.5, '#16342a', '#cfd8cc', 44);
  place(board('25 декабря\nКонтрольная работа'), 4.5 * C, 1.6, C + .02);
  place(board('Тема урока:\nтишина'), 20.5 * C, 1.6, C + .02);
  place(board('Кто остался\nпосле звонка?'), 23.5 * C, 1.6, 13 * C + .02);
  for (const q of Sim.ROOMS) { const [x1, y1, x2] = q.r; if (q.n === 'Коридор') continue; const d = Sim.DOORS.filter(([x, y]) => x >= x1 && x <= x2 && (y === 9 || y === 12) && (y === 9) === (y1 < 9))[0]; if (d) place(sign(q.n, 1.5, .34, '#1b1f24', '#d8d2c4', 60), (d[0] + .5) * C, 2.6, (d[1] + (d[1] === 9 ? 1 : 0)) * C + (d[1] === 9 ? .03 : -.03), d[1] === 9 ? 0 : Math.PI); }
  const win = () => new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.4), new THREE.MeshBasicMaterial({ map: tex(128, 150, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#24406a'); gr.addColorStop(1, '#0e1a30'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#dfe8ff'; for (let i = 0; i < 40; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 2); g.fillStyle = '#0a0a0a'; g.fillRect(w / 2 - 4, 0, 8, h); g.fillRect(0, h / 2 - 4, w, 8); g.lineWidth = 12; g.strokeStyle = '#0a0a0a'; g.strokeRect(0, 0, w, h); }) }));
  for (const x of [2.5, 6.5, 11.5, 13.5, 19.5, 27.5, 29.5]) place(win(), x * C, 1.9, C + .015);
  for (const x of [3.5, 7.5, 17.5, 23.5]) place(win(), x * C, 1.9, 22 * C - .015, Math.PI);
  // щит с предохранителями
  const px = Sim.PANEL[0] * C, pz = 13 * C + .14;
  box(1.3, 1.1, .24, phong({ color: '#77602a' }), px, 1.35, pz);
  place(sign('⚡ ЩИТ', 1, .28, '#d8b52c', '#141414', 90), px, 2.1, 13 * C + .03);
  panelLamps = [0, 1, 2, 3].map(i => { const m = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), new THREE.MeshBasicMaterial({ color: '#440b0b' })); m.position.set(px - .42 + i * .28, 1.55, pz + .14); scene.add(m); return m; });
  // главный выход
  doorMats = phong({ color: '#5a2b24' });
  for (const z of [10.5, 11.5]) { box(.14, 2.5, C * .94, doorMats, C + .07, 1.25, z * C); box(.1, .08, .5, leg, C + .18, 1.1, z * C); }
  exitSign = sign('ШЫҒУ · ВЫХОД', 1.8, .4, '#3b0a0a', '#ff6a5a', 56); place(exitSign, C + .06, 2.82, 11 * C, Math.PI / 2);
  // дежурный свет
  for (const [x, y, c] of [[2, 11, '#ff2a1a'], [16, 10.6, '#ff2a1a'], [30, 11, '#ff5a2a'], [29, 17, '#ffb040'], [12, 4, '#3a6cff'], [6, 17, '#3a6cff'], [28, 4, '#3a6cff']]) {
    lamps.push({ x: x * C, z: y * C, c });
    box(.3, .08, .3, new THREE.MeshBasicMaterial({ color: c }), x * C, WH - .05, y * C);
  }
  // настоящих источников мало: каждый кадр они переезжают к ближайшим лампам
  for (let i = 0; i < (mobile ? 3 : 5); i++) { const l = new THREE.PointLight('#000', 7, 13, 1.6); scene.add(l); redLights.push(l); }
  flush();
}
const fuseGeo = new THREE.CylinderGeometry(.09, .09, .34, 10);
function fuseMesh() { const g = new THREE.Group(); const m = new THREE.Mesh(fuseGeo, new THREE.MeshBasicMaterial({ color: '#ffd23a' })); m.rotation.z = Math.PI / 2; g.add(m); const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow('#ffc940'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.set(.9, .9, 1); g.add(halo); scene.add(g); return g; }
const glows = {};
function glow(c) { return glows[c] || (glows[c] = tex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, c); r.addColorStop(.25, c + '88'); r.addColorStop(1, c + '00'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); })); }

const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const MODELS = ['Casual_Male', 'Casual_Female', 'Casual2_Male', 'Casual2_Female', 'Casual3_Male', 'Casual3_Female'];
const gltf = {}; let loaded = false;
function initScene() {
  if (ready) return ready;
  renderer = new THREE.WebGLRenderer({ antialias: !mobile, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.1 : 1.4)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  $('view').appendChild(renderer.domElement);
  scene = new THREE.Scene(); scene.background = new THREE.Color('#030405'); scene.fog = new THREE.FogExp2('#030405', .075);
  cam = new THREE.PerspectiveCamera(72, 1, .08, 80); cam.rotation.order = 'YXZ'; scene.add(cam);
  hemi = new THREE.HemisphereLight('#8494b8', '#1c1712', .42); scene.add(hemi);
  torch = new THREE.SpotLight('#fff0d0', 60, 22, .5, .5, 1.3); torch.position.set(.18, -.15, 0); torch.target.position.set(0, -.1, -4); cam.add(torch, torch.target);
  buildSchool(); resize(); addEventListener('resize', resize);
  ready = Promise.all(MODELS.map(n => new Promise((res, rej) => loader.load('../d3/m/' + n + '.glb', g => { gltf[n] = g; res(); }, undefined, rej))));
  ready.then(() => { loaded = true; });
  ready.catch(() => { ready = null; say('Не загрузились модели. Обновите страницу.', 10); });
  return ready;
}
function resize() { if (!renderer) return; renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 82 : 70; cam.updateProjectionMatrix(); }

function zavuch() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const dress = lam({ color: '#17121a' }), skin = lam({ color: '#a9b0a0' }), hair = lam({ color: '#0b090a' }), red = new THREE.MeshBasicMaterial({ color: '#ff2a18', fog: false });
  const add = (geo, mat, x, y, z, to) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); (to || body).add(m); return m; };
  add(new THREE.CylinderGeometry(.16, .46, 1.45, 10), dress, 0, .73, 0);
  add(new THREE.CylinderGeometry(.27, .17, .7, 8), dress, 0, 1.78, 0);
  add(new THREE.CylinderGeometry(.05, .06, .22, 8), skin, 0, 2.22, .02);
  add(new THREE.SphereGeometry(.19, 16, 14), skin, 0, 2.42, .05).scale.set(.9, 1.2, .95);
  add(new THREE.SphereGeometry(.2, 16, 14, 0, Math.PI * 2, 0, Math.PI * .5), hair, 0, 2.5, .02);
  add(new THREE.SphereGeometry(.13, 12, 10), hair, 0, 2.7, -.1);
  for (const x of [-.07, .07]) { add(new THREE.TorusGeometry(.055, .009, 6, 16), hair, x, 2.45, .235); add(new THREE.SphereGeometry(.022, 8, 8), red, x, 2.45, .23); const e = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow('#ff1a10'), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); e.scale.set(.17, .17, 1); e.position.set(x, 2.45, .26); body.add(e); }
  add(new THREE.BoxGeometry(.12, .025, .02), hair, 0, 2.31, .22);
  const arms = [-1, 1].map(k => { const a = new THREE.Group(); a.position.set(k * .29, 2.02, 0); body.add(a); add(new THREE.CylinderGeometry(.055, .04, 1.25, 8), dress, 0, -.6, 0, a); add(new THREE.SphereGeometry(.07, 8, 8), skin, 0, -1.25, 0, a); for (let f = -1; f <= 1; f++) add(new THREE.ConeGeometry(.018, .26, 5), skin, f * .045, -1.42, 0, a).rotation.x = Math.PI; a.rotation.z = k * .1; return a; });
  add(new THREE.BoxGeometry(.05, .9, .015), lam({ color: '#9a7a35' }), 0, -1.55, .04, arms[1]);
  let w = 0, reach = 0;
  const anim = (dt, mv, swing) => { w += dt * (mv === 2 ? 11 : mv ? 6 : 1.4); reach = Math.max(0, reach - dt * 2); if (swing) reach = 1;
    const a = mv === 2 ? .7 : mv ? .35 : .04; arms.forEach((m, i) => { m.rotation.x = Math.sin(w + i * Math.PI) * a - (mv === 2 ? 1.1 : .12) - reach * 1.4; });
    body.rotation.x = mv === 2 ? .22 : .06; body.position.y = Math.abs(Math.sin(w)) * (mv ? .05 : .012); };
  return { root, anim };
}
let actors = {};
function actor(p, i) {
  const mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow('#ff3020'), transparent: true, depthTest: false, depthWrite: false, fog: false })); mark.scale.set(1.1, 1.1, 1); mark.position.y = 1; mark.visible = false;
  if (p.mon) { const z = zavuch(); z.root.add(mark); scene.add(z.root); return { root: z.root, anim: z.anim, mark, lb: null, x: p.x, y: p.y, step: 0, fresh: true }; }
  const g = gltf[MODELS[i % 6]];
  const o = SkeletonUtils.clone(g.scene), root = new THREE.Group(); root.add(o);
  o.traverse(m => { if (m.isMesh) { m.frustumCulled = false; m.material = m.material.clone(); m.material.metalness = 0; m.material.roughness = .9; } });
  const mixer = new THREE.AnimationMixer(o), acts = {}; for (const c of g.animations) acts[c.name] = mixer.clipAction(c);
  acts.Idle.play(); mixer.update(0); o.updateMatrixWorld(true);
  const bb = new THREE.Box3(); o.traverse(m => { if (m.isSkinnedMesh) { m.computeBoundingBox(); bb.union(m.boundingBox.clone().applyMatrix4(m.matrixWorld)); } });
  const H = 1.75, s = H / ((bb.max.y - bb.min.y) || 1); o.scale.multiplyScalar(s); o.position.y = -bb.min.y * s;
  const lb = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(256, 64, g2 => { g2.font = '600 30px system-ui,sans-serif'; g2.textAlign = 'center'; g2.fillStyle = '#000'; g2.fillText(p.name, 130, 42); g2.fillStyle = '#e8e4dc'; g2.fillText(p.name, 128, 40); }), transparent: true, depthWrite: false }));
  lb.scale.set(1.3, .325, 1); lb.position.y = 2.05; root.add(lb, mark);
  scene.add(root);
  let cur = acts.Idle, curN = 'Idle';
  const play = n => { if (curN === n || !acts[n]) return; const a = acts[n]; a.reset(); a.setLoop(n === 'Death' ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = n === 'Death'; a.fadeIn(.2).play(); cur.fadeOut(.2); cur = a; curN = n; };
  return { root, anim: (dt, mv, swing, st) => { play(st === 'down' || st === 'dead' ? 'Death' : mv === 2 ? 'Run' : mv ? 'Walk' : 'Idle'); mixer.update(dt); }, lb, mark, x: p.x, y: p.y, step: 0, fresh: true };
}

/* ---------- управление ---------- */
const keys = {}; let yaw = 0, pitch = 0, stick = null, look = null, runBtn = false, useBtn = false, stamina = 1, tired = false;
const playing = () => screen === 'game' && S && !S.over;
const my = () => S && S.p.find(p => p.id === cid);
function press() { input.use++; }
function toggleLight() { input.light = !input.light; tone(input.light ? 900 : 600, .05, .06, 'square'); }
addEventListener('keydown', e => {
  if (!playing() || e.repeat) return; const k = e.code; keys[k] = true;
  const m = my(); if (!m) return;
  if (k === 'KeyE') press();
  if (m.mon) { if (k === 'KeyQ') input.sns++; if (k === 'Space') input.dsh++; } else if (k === 'KeyF') toggleLight();
  if (k === 'Space') e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; useBtn = false; stick = null; look = null; $('stick').hidden = true; });
const view = $('view');
view.addEventListener('pointerdown', e => {
  audio(); if (!playing() || e.pointerType !== 'mouse') return;
  if (document.pointerLockElement !== view) { try { const r = view.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (x) {} look = { id: 'mouse', x: e.clientX, y: e.clientY }; } else if (my() && my().mon) input.atk++;
});
const turn = (dx, dy, k) => { yaw -= dx * k; pitch = Math.max(-1.2, Math.min(1.2, pitch - dy * k)); };
addEventListener('pointermove', e => {
  if (document.pointerLockElement === view) { turn(e.movementX, e.movementY, .0024); return; }
  if (e.pointerType === 'mouse' && look && look.id === 'mouse') { turn(e.clientX - look.x, e.clientY - look.y, .004); look.x = e.clientX; look.y = e.clientY; }
});
addEventListener('pointerup', e => { if (e.pointerType === 'mouse' && look && look.id === 'mouse') look = null; });
// Пальцы: при каждом касании сверяемся со списком тех, что реально на экране.
// Телефон иногда не присылает «палец убран», и джойстик из-за этого залипал.
function dropStick() { stick = null; $('stick').hidden = true; }
function fingers(e) {
  const down = [...e.touches].map(t => t.identifier);
  if (stick && !down.includes(stick.id)) dropStick();
  if (look && look.id !== 'mouse' && !down.includes(look.id)) look = null;
}
view.addEventListener('touchstart', e => {
  e.preventDefault(); audio(); fingers(e); if (!playing()) return;
  for (const t of e.changedTouches) {
    if (t.clientX < innerWidth * .45) { // новый палец слева всегда берёт джойстик себе
      stick = { id: t.identifier, x: t.clientX, y: t.clientY, dx: 0, dy: 0 }; const s = $('stick'); s.hidden = false; s.style.left = t.clientX + 'px'; s.style.top = t.clientY + 'px'; s.firstChild.style.transform = '';
    } else look = { id: t.identifier, x: t.clientX, y: t.clientY };
  }
}, { passive: false });
view.addEventListener('touchmove', e => {
  e.preventDefault(); fingers(e);
  for (const t of e.changedTouches) {
    if (stick && t.identifier === stick.id) { const dx = t.clientX - stick.x, dy = t.clientY - stick.y, l = Math.hypot(dx, dy), k = l > 50 ? 50 / l : 1; stick.dx = dx * k / 50; stick.dy = dy * k / 50; $('stick').firstChild.style.transform = `translate(${dx * k}px,${dy * k}px)`; }
    if (look && t.identifier === look.id) { turn(t.clientX - look.x, t.clientY - look.y, .0065); look.x = t.clientX; look.y = t.clientY; }
  }
}, { passive: false });
for (const ev of ['touchend', 'touchcancel']) addEventListener(ev, fingers);
document.addEventListener('visibilitychange', () => { dropStick(); look = null; useBtn = false; for (const k in keys) keys[k] = false; });
view.addEventListener('contextmenu', e => e.preventDefault());
function buildPad(mon) {
  const pad = $('pad'); pad.hidden = !mobile; $('keys').hidden = mobile;
  $('keys').textContent = mon ? 'WASD — идти · мышь — смотреть · клик — схватить · Q — чутьё · Пробел — рывок · E — обыскать' : 'WASD — идти · мышь — смотреть · Shift — бежать · E — действие (можно держать) · F — фонарик';
  pad.innerHTML = (mon ? [['sns', 'Чутьё'], ['dsh', 'Рывок'], ['use', 'Обыск'], ['atk', 'СХВАТИТЬ']] : [['light', 'Фонарь'], ['run', 'Бег'], ['none', ''], ['use', 'ДЕЙСТВИЕ']]).map(([a, t]) => `<button data-p="${a}" style="${a === 'none' ? 'visibility:hidden' : ''}">${t}</button>`).join('');
  runBtn = false;
}
$('pad').addEventListener('pointerdown', e => {
  const b = e.target.closest('button'); if (!b || !playing()) return; e.preventDefault(); audio(); const a = b.dataset.p;
  if (a === 'use') { press(); useBtn = true; } if (a === 'atk') input.atk++; if (a === 'sns') input.sns++; if (a === 'dsh') input.dsh++; if (a === 'light') toggleLight();
  if (a === 'run') { runBtn = !runBtn; b.classList.toggle('on', runBtn); }
});
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => { useBtn = false; });
$('quit').onclick = () => leaveGame();

/* ---------- ход партии ---------- */
let seenEv = 0, msgT = 0, last = { use: 0, atk: 0, sns: 0, dsh: 0 }, seenIn = {}, lastSim = 0, pubT = 0;
function say(t, sec) { $('msg').textContent = t; $('msg').style.opacity = 1; msgT = sec || 2.6; }
function startGame() {
  dropStick(); look = null;
  screen = 'game'; shown = ''; $('menu').hidden = true; $('end').hidden = true; $('view').hidden = false; $('hud').hidden = false;
  if (document.activeElement) document.activeElement.blur();
  for (const id in actors) scene.remove(actors[id].root); actors = {};
  for (const f of fuseMeshes) scene.remove(f); fuseMeshes = [];
  const m = my(); input.x = m.x; input.y = m.y; input.tp = m.tp; input.hold = false; input.light = true; input.mv = 0;
  yaw = m.mon ? 0 : -Math.PI / 2; pitch = 0; stamina = 1; tired = false; seenEv = S.en; seenIn = {}; lastSim = performance.now(); hostSeen = lastSim;
  say('Загружаю школу…', 30);
  initScene(); buildPad(m.mon);
  ready.then(() => { if (screen !== 'game') return; bell(); say(m.mon ? 'Вы — Завуч. Никто не должен уйти.' : 'Найдите предохранители и включите выход', 5); });
}
function leaveGame() {
  screen = 'menu'; S = null; host = false; solo = false; gid = ''; lob = null; want = false; shown = '';
  if (document.exitPointerLock) document.exitPointerLock();
  $('menu').hidden = false; $('end').hidden = true; $('view').hidden = true; $('hud').hidden = true; render(); publish();
}

function move(dt) {
  const m = my(); if (!m) return;
  if (m.tp !== input.tp) { input.tp = m.tp; input.x = m.x; input.y = m.y; }
  let f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), r = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  if (stick) { f = -stick.dy; r = stick.dx; }
  const len = Math.hypot(f, r), can = m.st === 'ok' || m.st === 'down', free = m.hide < 0;
  const wantRun = (keys.ShiftLeft || keys.ShiftRight || runBtn) && len > .1 && m.st === 'ok' && !m.mon;
  if (tired && stamina > .35) tired = false;
  const run = wantRun && !tired;
  stamina = Math.max(0, Math.min(1, stamina + dt * (run ? -.2 : .12))); if (!stamina) tired = true;
  input.mv = 0;
  if (can && free && len > .12 && !(m.mon && (S.t < S.head / 2 || m.stun > 0))) {
    const v = (m.mon ? (m.dash > 0 ? Sim.SPEED.dash : Sim.SPEED.monster) * S.slow : m.st === 'down' ? Sim.SPEED.crawl : run ? Sim.SPEED.run : Sim.SPEED.walk) * dt / Math.max(1, len);
    const sn = Math.sin(yaw), cs = Math.cos(yaw);
    const p = { x: input.x, y: input.y }; Sim.slide(p, (-sn * f + cs * r) * v, (-cs * f - sn * r) * v); input.x = p.x; input.y = p.y; input.mv = run || (m.mon && m.dash > 0) ? 2 : 1;
  }
  input.yaw = Math.atan2(-Math.sin(yaw), -Math.cos(yaw));
  input.hold = !!(keys.KeyE || useBtn);
}

function hostStep(dt) {
  const feed = members();
  for (const p of S.p) {
    if (p.bot) continue;
    const d = p.id === cid ? input : (feed.find(q => q.id === p.id) || {}).in;
    if (!d) { p.mv = 0; continue; }
    if (d.tp === p.tp && p.hide < 0 && (p.st === 'ok' || p.st === 'down') && Sim.free(d.x, d.y)) { p.x = d.x; p.y = d.y; }
    p.yaw = d.yaw; p.mv = d.mv; p.light = d.light;
    const was = seenIn[p.id] || (seenIn[p.id] = { use: d.use, atk: d.atk, sns: d.sns, dsh: d.dsh, ...(p.id === cid ? last : {}) });
    Sim.act(S, p, d.use > was.use, d.hold, dt);
    if (d.atk > was.atk) Sim.attack(S, p);
    if (d.sns > was.sns) Sim.sense(S, p);
    if (d.dsh > was.dsh) Sim.dash(S, p);
    Object.assign(was, { use: d.use, atk: d.atk, sns: d.sns, dsh: d.dsh });
    if (p.id === cid) Object.assign(last, was);
  }
  Sim.tick(S, dt);
}

// симуляция и сеть идут по таймеру, чтобы партия не вставала, когда вкладка ведущего в фоне
setInterval(() => {
  const now = performance.now();
  if (screen === 'game' && S) {
    let dt = Math.min(2, (now - lastSim) / 1000); lastSim = now;
    if (host) { while (dt > 0) { const h = Math.min(.05, dt); hostStep(h); dt -= h; } }
    else if (now - hostSeen > 6000 && !S.over) {
      // ведущий пропал: роль берёт игрок с наименьшим id
      if (members().filter(p => S.p.some(q => q.id === p.id) && now - p.at < 5000).every(p => p.id > cid)) { host = true; term++; seq = 0; seenIn = {}; last = { use: input.use, atk: input.atk, sns: input.sns, dsh: input.dsh }; }
    }
  }
  if ((pubT += 1) % 2 === 0 && (screen === 'game' || pubT % 20 === 0)) publish();
}, 40);

function events() {
  const m = my();
  for (const [n, e, id] of S.ev) {
    if (n <= seenEv) continue; seenEv = n;
    const p = S.p.find(q => q.id === id), who = p ? p.name : '';
    const near = p && m ? Math.max(0, 1 - Sim.dist(p, m) / 14) : 0;
    if (e === 'down') { say(id === cid ? 'Вас схватили! Ждите помощи' : who + ': упал(а)', 3); tone(220, .9, .25, 'sawtooth', 0, 45); noise(.5, .35, 900); }
    if (e === 'dead') { say(id === cid ? 'Вы выбыли. Смотрите за остальными' : who + ': выбыл(а)', 3); tone(70, 1.6, .35, 'sawtooth', 0, 30); }
    if (e === 'up') say(who + ': снова на ногах');
    if (e === 'take') { if (id === cid) say('Предохранитель у вас. Несите в щитовую'); tone(660, .15, .08); tone(990, .2, .08, 'sine', .1); }
    if (e === 'fuse') { say(`Предохранитель в щите: ${S.done}/${S.need}`); tone(60, 1, .3, 'square', 0, 120); noise(.3, .25, 2500); }
    if (e === 'open') { say('Питание есть! Бегите к главному выходу', 5); bell(); }
    if (e === 'escape') { say(who + ': выбрался(лась)!'); tone(520, .4, .1); tone(780, .6, .1, 'sine', .2); }
    if (e === 'swing') noise(.25, .3 * near, 1800);
    if (e === 'locker') noise(.2, .45 * near, 700);
    if (e === 'sense') { tone(90, 1.8, m && m.mon ? .12 : .2, 'sawtooth', 0, 240); if (m && !m.mon) say('Завуч принюхивается…'); }
    if (e === 'dash') tone(130, 1, .3 * near, 'sawtooth', 0, 60);
  }
}

let beat = 0, growl = 4;
function ambience(dt, m, mon) {
  if (!mon || m.mon) { if ((growl -= dt) < 0) { growl = 6 + Math.random() * 9; noise(.5, .08, 250, Math.random() * 2 - 1); tone(1400 + Math.random() * 600, .5, .008, 'triangle', .1, 900, Math.random() * 2 - 1); } return; }
  const d = Sim.dist(m, mon);
  if ((beat -= dt) < 0) { const k = Math.max(0, 1 - d / 11); beat = 1.15 - k * .75; if (k > 0 && m.st !== 'out') { tone(58, .14, .5 * k); tone(52, .14, .35 * k, 'sine', .16); } }
  if ((growl -= dt) < 0) { growl = 2.5 + Math.random() * 3; if (d < 12) tone(75 + Math.random() * 30, 1.1, .2 * (1 - d / 12), 'sawtooth', 0, 45, panOf(mon)); }
}
const panOf = o => ((o.x - input.x) * Math.cos(yaw) - (o.y - input.y) * Math.sin(yaw)) / (Math.hypot(o.x - input.x, o.y - input.y) || 1);

function hud(m, subj, dt) {
  const live = S.p.filter(p => !p.mon);
  $('goal').textContent = (S.open ? '🟢 Выход открыт — бегите!' : `⚡ Предохранители ${S.done}/${S.need}`) + ' · ' + Math.max(0, Math.ceil((Sim.LIMIT - S.t) / 60)) + ' мин';
  $('team').textContent = live.map(p => ({ ok: '🙂', down: '🆘', dead: '💀', out: '🏃' }[p.st]) + ' ' + p.name.replace(' (бот)', '')).join('  ');
  let pr = '';
  const a = m.st === 'ok' ? Sim.prompt(S, m) : null;
  if (m.mon && (m.stun > 0 || S.t < S.head / 2)) pr = `Подождите ${Math.ceil(m.stun > 0 ? m.stun : S.head / 2 - S.t)} с`;
  else if (m.mon) pr = [a ? (mobile ? '' : '[E] ') + a.t : '', m.scd > 0 ? '' : mobile ? '' : '[Q] чутьё', m.dcd > 0 ? '' : mobile ? '' : '[Пробел] рывок'].filter(Boolean).join(' · ');
  else if (a) pr = (mobile ? '' : '[E] ') + a.t; else if (m.st === 'down') pr = `Вы ранены: ${Math.ceil(m.bleed)} с. Ползите к своим`; else if (m.st !== 'ok' && subj) pr = 'Вы смотрите за: ' + subj.name; else if (m.safe > 0) pr = 'Вы вырвались! Бегите'; else if (m.carry >= 0) pr = 'Несите предохранитель в щитовую';
  $('prompt').firstChild.textContent = pr;
  $('bar').hidden = !(m.prog > 0); $('bar').firstChild.style.width = Math.min(100, (m.prog || 0) * 100) + '%';
  $('stam').hidden = m.mon || m.st !== 'ok'; $('stam').firstChild.style.width = stamina * 100 + '%';
  $('cross').hidden = m.st !== 'ok';
  $('fx').className = m.hide >= 0 ? 'slits' : m.mon ? 'mon' : '';
  $('fx').style.boxShadow = m.st === 'down' ? 'inset 0 0 25vmin 6vmin #7a0000' : m.st === 'ok' && m.hp < 2 && !m.mon ? `inset 0 0 14vmin ${m.hp < 1 ? 4 : 1}vmin #5a000099` : 'none';
  if (mobile) for (const b of $('pad').children) { const p = b.dataset.p; if (p === 'sns') b.textContent = m.scd > 0 ? Math.ceil(m.scd) : 'Чутьё'; if (p === 'dsh') b.textContent = m.dcd > 0 ? Math.ceil(m.dcd) : 'Рывок'; }
  if (msgT > 0 && (msgT -= dt) <= 0) $('msg').style.opacity = 0;
  if (S.over && $('end').hidden) {
    const win = (S.over === 'mon') === m.mon;
    if (document.exitPointerLock) document.exitPointerLock();
    $('end').hidden = false;
    $('end').innerHTML = `<div class="card" style="max-width:360px;width:100%"><h1>${win ? 'ПОБЕДА' : 'ПОРАЖЕНИЕ'}</h1><p style="margin:10px 0">${S.over === 'mon' ? 'Школа осталась за Завучем.' : 'Ученики вырвались из школы.'}</p><p class="muted">Выбрались: ${live.filter(p => p.st === 'out').length} из ${live.length}</p><button class="main" style="width:100%;margin-top:12px">В меню</button></div>`;
    $('end').querySelector('button').onclick = leaveGame;
    if (win) bell(); else tone(110, 2, .3, 'sawtooth', 0, 35);
  }
}

let prev = performance.now(), clockT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - prev) / 1000); prev = now; clockT += dt;
  if (screen !== 'game' || !S || !renderer || !loaded) return;
  const m = my(); if (!m) return;
  if (!S.over) move(dt);
  events();
  const mon = S.p.find(p => p.mon);
  // чьими глазами смотрим
  const subj = m.st === 'dead' || m.st === 'out' ? S.p.find(p => !p.mon && p.st === 'ok') || S.p.find(p => !p.mon && p.st === 'down') || mon : m;
  let n = 0;
  for (const p of S.p) {
    const a = actors[p.id] || (actors[p.id] = actor(p, n)); n++;
    const k = a.fresh || Math.hypot(p.x - a.x, p.y - a.y) > 3 ? 1 : Math.min(1, dt * 12); a.fresh = false;
    a.x += (p.x - a.x) * k; a.y += (p.y - a.y) * k;
    a.root.position.set(a.x * C, 0, a.y * C); a.root.rotation.y = p.yaw;
    a.root.visible = p !== subj && p.st !== 'out' && p.hide < 0;
    a.anim(dt, p.mv, p.mon && p.acd > (a.acd || 0) + .5, p.st); a.acd = p.acd;
    a.mark.visible = m.mon && m.sense > 0 && !p.mon && (p.st === 'ok' || p.st === 'down') && p.hide < 0;
    if (a.lb) a.lb.visible = !m.mon && p.st !== 'dead';
    // шаги
    if (p.mv && p.id !== subj.id && (a.step -= dt) < 0) { a.step = p.mv === 2 ? .3 : .5; const v = Math.max(0, 1 - Sim.dist(p, m) / 9); noise(.09, v * v * (p.mon ? .9 : .25), p.mon ? 220 : 600, panOf(p)); }
    else if (p.mv && p.id === cid && (a.step -= dt) < 0) { a.step = p.mv === 2 ? .3 : .5; noise(.07, .06, 500); }
  }
  S.fuses.forEach((f, i) => { const g = fuseMeshes[i] || (fuseMeshes[i] = fuseMesh()); g.visible = !f.st; g.position.set(f.x * C, (Sim.solid(f.x, f.y) ? .95 : .35) + Math.sin(clockT * 2 + i) * .05, f.y * C); g.rotation.y = clockT; });
  panelLamps.forEach((l, i) => { l.visible = i < S.need; l.material.color.set(i < S.done ? '#3dff6a' : '#6b1010'); });
  doorMats.color.set(S.open ? '#2c6b3a' : '#5a2b24'); exitSign.material.color.set(S.open ? '#66ff88' : '#999999');
  const near = lamps.slice().sort((a, b) => Math.hypot(a.x - cam.position.x, a.z - cam.position.z) - Math.hypot(b.x - cam.position.x, b.z - cam.position.z));
  redLights.forEach((l, i) => { const q = near[i]; l.position.set(q.x, 2.8, q.z); l.color.set(q.c); l.intensity = 7 * (Math.sin(clockT * 9 + q.x) + Math.sin(clockT * 23 + q.z) > 1.55 ? .15 : 1); });
  const mine = subj === m;
  const x = mine ? input.x : actors[subj.id].x, y = mine ? input.y : actors[subj.id].y;
  const h = subj.st === 'down' || subj.st === 'dead' ? .4 : subj.mon ? 2.25 : subj.hide >= 0 ? 1.5 : 1.55;
  const bob = subj.mv && subj.st === 'ok' ? Math.sin(clockT * (subj.mv === 2 ? 13 : 9)) * .035 : 0;
  cam.position.set(x * C, h + bob, y * C);
  if (mine) cam.rotation.set(pitch, yaw, 0); else cam.rotation.set(0, subj.yaw + Math.PI, 0);
  // свет: у Завуча своё красное ночное зрение, у учеников фонарь
  if (subj.mon) { torch.color.set('#ff6a50'); torch.intensity = 22; torch.angle = .95; hemi.intensity = 1.1; hemi.color.set('#c07068'); }
  else { const near = mon ? Math.max(0, 1 - Sim.dist(subj, mon) / 6) : 0; torch.color.set('#fff0d0'); torch.angle = .5; hemi.intensity = .42; hemi.color.set('#8494b8');
    torch.intensity = (mine ? input.light : subj.light) && subj.hide < 0 ? 60 * (Math.random() < near * .25 ? .15 : 1) : 0; }
  ambience(dt, m, mon);
  hud(m, subj, dt);
  renderer.render(scene, cam);
}
requestAnimationFrame(frame);
render(); connect();
window.__horror = { state: () => S, input, look: (a, b) => { yaw = a; pitch = b || 0; }, isHost: () => host, id: cid };
