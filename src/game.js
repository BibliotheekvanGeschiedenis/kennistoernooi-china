'use strict';
/* =================== Basis =================== */
const APP_PREFIX = 'ktchina1842-v1-';
const VERSION = '1.4';
const app = document.getElementById('app');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const now = () => performance.now();
const rnd = n => Math.floor(Math.random() * n);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const CATS = {P:'Persoon', G:'Gebeurtenis', B:'Begrip', J:'Jaartal', K:'Kenmerkend aspect'};
const WEAPONS = {bomb:'Bom', tnt:'TNT', gun:'Machinegeweer'};
function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem('ktc_' + k)); localStorage.setItem('ktc_' + k, JSON.stringify(v)); } catch (e) { return null; } }
function toast(msg, ms) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), ms || 2500); }
function heartsHtml(l, tot) { let s = ''; for (let i = 0; i < tot; i++) s += i < l ? '♥' : '<span class="lost">♥</span>'; return s; }

/* =================== Nakijken =================== */
function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[‘’'`´]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
const STOP = new Set(['de','het','een','van','der','den','the','in','op','t']);
function akey(s) { return norm(s).split(' ').filter(w => w && !STOP.has(w)).join(''); }
function lev(a, b) {
  if (a === b) return 0; if (!a.length) return b.length; if (!b.length) return a.length;
  let p = Array.from({length: b.length + 1}, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
  return p[b.length];
}
function checkAnswer(input, q) {
  const k = akey(input); if (!k) return false;
  if (q.a.every(v => /^\d{4}$/.test(v))) { const ys = [...new Set(String(input).match(/\d{4}/g) || [])]; return ys.length === 1 && q.a.includes(ys[0]); }
  for (const v of q.a) {
    const kv = akey(v); if (!kv) continue;
    if (kv.length <= 3) { if (k === kv || norm(input).split(' ').includes(norm(v))) return true; continue; }
    const tol = kv.length >= 9 ? 2 : (kv.length >= 5 ? 1 : 0);
    if (lev(k, kv) <= tol) return true;
    if (k.includes(kv) && (q.m === 'c' || k.length <= kv.length + 12)) return true;
    if (q.m === 'c') { // ruime controle: ook met spelfout binnen de zin
      for (let i = 0; i + kv.length - 1 <= k.length; i++) if (lev(k.substr(i, kv.length), kv) <= tol) return true;
    }
  }
  return false;
}

/* =================== Geluid =================== */
const SND = {
  ctx: null, on: store('sound') !== false,
  init() { if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
  tone(f, d, type, vol, t0) { if (!this.on || !this.ctx) return; const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + (t0 || 0); o.type = type || 'square'; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(vol || .08, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + .02); },
  noise(d, vol, t0, freq) { if (!this.on || !this.ctx) return; const c = this.ctx, n = Math.floor(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2); const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq || 900; const g = c.createGain(); g.gain.value = vol || .5; s.connect(f).connect(g).connect(c.destination); s.start(c.currentTime + (t0 || 0)); },
  tick(fast) { this.tone(fast ? 1250 : 880, .05, 'square', .05); },
  good() { this.tone(660, .1, 'square', .07); this.tone(990, .16, 'square', .07, .09); },
  bad() { this.tone(140, .22, 'sawtooth', .07); },
  boom(w) { if (w === 'gun') { for (let i = 0; i < 9; i++) this.noise(.07, .45, i * .085, 2600); } else { this.noise(1.2, .9, 0, 700); this.tone(70, .6, 'sine', .3); } },
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, .22, 'square', .07, i * .14)); },
  go() { this.tone(520, .08, 'square', .06); }
};
document.addEventListener('pointerdown', () => SND.init(), {capture: true});
document.addEventListener('keydown', () => SND.init(), {capture: true});

/* =================== Pixelkunst: avatars & wapens =================== */
const SHIRTS = ['#d9542b','#3667ad','#4f8a32','#c08f14','#8e44ad','#c0392b','#2f7d74','#e0e0e0','#333344','#e46aa8'];
const AVATARS = [
  {id:'bouwer',  n:'Bouwer',       skin:'#e0ac7e', hair:'#5a3a1e', hs:'short', top:'hardhat', topC:'#f2c230', eye:'#3b6fd1', shirt:0, pants:'#33447f'},
  {id:'ridder',  n:'Ridder',       skin:'#e0ac7e', top:'knight', topC:'#9aa3ad', shirt:1, pants:'#7d858f', arm:'#9aa3ad'},
  {id:'keizerin',n:'Keizerin',     skin:'#f0c8a0', hair:'#111111', hs:'long', top:'crown', topC:'#f2c230', eye:'#2a1a10', shirt:5, pants:'#8a6a10', mouth:'#c0392b'},
  {id:'robot',   n:'Robot',        face:'robot', skin:'#9aa3ad', eye:'#ff3030', shirt:9, pants:'#5d6570', arm:'#9aa3ad'},
  {id:'panda',   n:'Panda',        face:'panda', skin:'#f4f4f4', shirt:8, pants:'#222222', arm:'#222222'},
  {id:'ninja',   n:'Ninja',        face:'ninja', skin:'#d8a070', eye:'#222', shirt:8, pants:'#1a1a22', arm:'#1a1a22'},
  {id:'piraat',  n:'Piraat',       skin:'#d79a6a', hair:'#4a2a12', hs:'none', beard:1, top:'bandana', topC:'#c0392b', eye:'#2a1a10', patch:1, shirt:7, pants:'#3a2a1a'},
  {id:'astro',   n:'Astronaut',    face:'astro', skin:'#eeeeee', shirt:7, pants:'#dddddd', arm:'#eeeeee'},
  {id:'prof',    n:'Wetenschapper',skin:'#f0c8a0', hair:'#bbbbbb', hs:'short', glasses:1, eye:'#3b6fd1', shirt:7, pants:'#333344'},
  {id:'boer',    n:'Boer',         skin:'#d79a6a', hair:'#7a4a1a', hs:'short', top:'straw', topC:'#e3c565', eye:'#2a1a10', shirt:2, pants:'#33447f'},
  {id:'kok',     n:'Kok',          skin:'#f0c8a0', hair:'#3a2a1a', hs:'short', top:'chef', topC:'#ffffff', stache:1, eye:'#3b6fd1', shirt:7, pants:'#333344'},
  {id:'vos',     n:'Vos',          face:'fox', skin:'#e07b2a', shirt:3, pants:'#5a3a1e', arm:'#e07b2a'},
  {id:'draak',   n:'Draak',        face:'dragon', skin:'#3e9a4a', shirt:6, pants:'#2c6e35', arm:'#3e9a4a'},
  {id:'sporter', n:'Sporter',      skin:'#a8714a', hair:'#f0d060', hs:'short', top:'band', topC:'#e04545', eye:'#2a1a10', shirt:5, pants:'#eeeeee'},
  {id:'kunst',   n:'Kunstenaar',   skin:'#f0c8a0', hair:'#111111', hs:'short', top:'beret', topC:'#8e44ad', stache:1, eye:'#2a1a10', shirt:1, pants:'#222222'},
  {id:'spook',   n:'Spook',        face:'ghost', skin:'#f4f4ff', shirt:7, pants:'#e8e8f4', arm:'#f4f4ff'}
];
function shade(hex, f) { let hx = hex.slice(1); if (hx.length === 3) hx = hx.replace(/./g, c => c + c); const n = parseInt(hx, 16); let r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255; r = Math.max(0, Math.min(255, Math.round(r * f))); g = Math.max(0, Math.min(255, Math.round(g * f))); b = Math.max(0, Math.min(255, Math.round(b * f))); return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1); }
const avCache = {};
function avatarURL(code) {
  if (avCache[code]) return avCache[code];
  const [ai, si] = String(code || '0-0').split('-').map(Number);
  const A = AVATARS[ai] || AVATARS[0]; const shirt = SHIRTS[isNaN(si) ? A.shirt : si] || SHIRTS[A.shirt];
  const W = 12, H = 22, S = 8, cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S; const g = cv.getContext('2d');
  const grid = {};
  const P = (x, y, c) => { grid[x + ',' + y] = c; };
  const F = (x, y, c) => P(x + 2, y + 2, c); // head coords 0..7
  const skin = A.skin, dark = shade(skin, .78);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) F(x, y, skin);
  const eyes = (c, wh) => { F(1, 4, wh || '#ffffff'); F(2, 4, c); F(5, 4, c); F(6, 4, wh || '#ffffff'); };
  if (!A.face) {
    if (A.hs === 'short') { for (let x = 0; x < 8; x++) { F(x, 0, A.hair); F(x, 1, A.hair); } F(0, 2, A.hair); F(7, 2, A.hair); F(0, 3, A.hair); F(7, 3, A.hair); }
    if (A.hs === 'long') { for (let x = 0; x < 8; x++) { F(x, 0, A.hair); F(x, 1, A.hair); } for (let y = 2; y < 8; y++) { F(0, y, A.hair); F(7, y, A.hair); } P(1, 9, A.hair); P(10, 9, A.hair); P(1, 10, A.hair); P(10, 10, A.hair); }
    eyes(A.eye);
    F(3, 5, dark); F(4, 5, dark);
    F(2, 6, A.mouth || shade(skin, .6)); F(3, 6, A.mouth || shade(skin, .55)); F(4, 6, A.mouth || shade(skin, .55)); F(5, 6, A.mouth || shade(skin, .6));
    if (A.beard) { for (let y = 5; y < 8; y++) for (let x = 0; x < 8; x++) F(x, y, A.hair); F(3, 6, '#2a1208'); F(4, 6, '#2a1208'); }
    if (A.stache) { F(2, 5, A.hair); F(3, 5, A.hair); F(4, 5, A.hair); F(5, 5, A.hair); }
    if (A.glasses) { for (const x of [0, 3, 4, 7]) F(x, 4, '#222'); F(1, 4, '#bfe3ff'); F(2, 4, A.eye); F(5, 4, A.eye); F(6, 4, '#bfe3ff'); for (let x = 0; x < 8; x++) F(x, 3, x === 0 || x === 7 ? A.hair : (x < 4 ? '#222' : '#222')); }
    if (A.patch) { F(5, 4, '#111111'); F(6, 4, '#111111'); F(5, 3, '#111111'); F(6, 3, '#111111'); F(4, 3, '#111111'); F(7, 3, '#111111'); }
    const t = A.topC;
    if (A.top === 'hardhat') { for (let x = -1; x < 9; x++) F(x, 1, shade(t, .85)); for (let x = 0; x < 8; x++) { F(x, 0, t); F(x, -1, t); } F(3, -1, '#fff3a0'); }
    if (A.top === 'knight') { for (let y = -1; y < 8; y++) for (let x = 0; x < 8; x++) F(x, y, y < 0 && (x < 2 || x > 5) ? null : t); for (let x = 1; x < 7; x++) F(x, 4, '#111'); F(2, 4, '#555'); F(5, 4, '#555'); for (let y = 5; y < 8; y++) F(3, y, shade(t, .7)); F(4, -2, '#c0392b'); F(3, -2, '#c0392b'); }
    if (A.top === 'crown') { for (let x = 0; x < 8; x++) F(x, -1, t); for (const x of [0, 2, 3, 5, 7]) F(x, -2, t); F(3, -1, '#e04545'); F(5, -1, '#3d7bd9'); }
    if (A.top === 'bandana') { for (let x = 0; x < 8; x++) { F(x, 0, t); F(x, 1, t); } F(2, 0, '#fff'); F(5, 1, '#fff'); F(8, 2, t); F(9, 3, t); F(8, 3, t); }
    if (A.top === 'straw') { for (let x = -1; x < 9; x++) F(x, 1, shade(t, .9)); for (let x = 1; x < 7; x++) { F(x, 0, t); F(x, -1, t); } for (let x = 1; x < 7; x++) F(x, 0, '#8a5a2a'); }
    if (A.top === 'chef') { for (let y = -2; y < 1; y++) for (let x = 0; x < 8; x++) F(x, y, y === 0 ? '#dddddd' : t); }
    if (A.top === 'band') { for (let x = 0; x < 8; x++) F(x, 2, t); }
    if (A.top === 'beret') { for (let x = -1; x < 8; x++) F(x, 0, t); for (let x = 0; x < 7; x++) F(x, -1, t); F(3, -2, t); }
  } else if (A.face === 'robot') {
    for (let y = 0; y < 8; y++) { F(0, y, dark); F(7, y, dark); }
    F(1, 3, '#222'); F(2, 3, '#222'); F(5, 3, '#222'); F(6, 3, '#222'); F(1, 4, '#222'); F(2, 4, A.eye); F(5, 4, A.eye); F(6, 4, '#222');
    for (let x = 1; x < 7; x++) F(x, 6, x % 2 ? '#333' : '#777');
    F(3, -1, '#777'); F(4, -1, '#777'); F(3, -2, '#ff3030'); F(4, -2, '#ff3030');
  } else if (A.face === 'panda') {
    for (const [x, y] of [[1,3],[2,3],[1,4],[1,5],[2,5],[5,3],[6,3],[6,4],[5,5],[6,5]]) F(x, y, '#222');
    F(2, 4, '#fff'); F(5, 4, '#fff'); F(3, 5, '#222'); F(4, 5, '#222'); F(3, 6, '#555'); F(4, 6, '#555');
    for (const [x, y] of [[0,-1],[1,-1],[6,-1],[7,-1],[0,0],[7,0]]) F(x, y, '#222');
  } else if (A.face === 'ninja') {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) F(x, y, '#1a1a22');
    for (let x = 1; x < 7; x++) F(x, 4, skin); eyes('#222', '#fff'); for (let x = 0; x < 8; x++) F(x, 2, '#c0392b'); F(8, 2, '#c0392b'); F(9, 3, '#c0392b');
  } else if (A.face === 'astro') {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) F(x, y, '#eeeeee');
    for (let y = 2; y < 7; y++) for (let x = 1; x < 7; x++) F(x, y, '#1d3a6e'); F(2, 3, '#8fc3ff'); F(3, 3, '#8fc3ff'); F(2, 4, '#8fc3ff'); F(7, 1, '#e04545');
  } else if (A.face === 'fox') {
    for (let y = 5; y < 8; y++) for (let x = 1; x < 7; x++) F(x, y, '#ffffff'); F(1, 4, '#ffffff'); F(6, 4, '#ffffff');
    eyes('#222', '#ffd07a'); F(3, 5, '#222'); F(4, 5, '#222');
    for (const [x, y] of [[0,-1],[1,-1],[6,-1],[7,-1],[0,-2],[7,-2]]) F(x, y, skin); F(1, -1, '#222'); F(6, -1, '#222');
  } else if (A.face === 'dragon') {
    eyes('#111', '#ffd23a'); F(2, 6, '#1d4a24'); F(5, 6, '#1d4a24'); for (let x = 1; x < 7; x++) F(x, 7, '#e8d06a');
    F(1, -1, '#efe6c8'); F(6, -1, '#efe6c8'); F(1, -2, '#efe6c8'); F(6, -2, '#efe6c8'); for (let x = 2; x < 6; x++) F(x, 0, '#2c6e35');
  } else if (A.face === 'ghost') {
    for (const [x, y] of [[1,3],[2,3],[1,4],[2,4],[5,3],[6,3],[5,4],[6,4],[3,6],[4,6]]) F(x, y, '#222'); F(2, 3, '#555'); F(6, 3, '#555');
  }
  // lichaam
  const arm = A.arm || shirt;
  for (let y = 10; y < 16; y++) { for (let x = 2; x < 10; x++) P(x, y, shirt); P(0, y, y < 13 ? arm : (A.arm ? arm : skin)); P(1, y, y < 13 ? arm : (A.arm ? arm : skin)); P(10, y, y < 13 ? arm : (A.arm ? arm : skin)); P(11, y, y < 13 ? arm : (A.arm ? arm : skin)); }
  if (A.id === 'panda') for (let y = 10; y < 16; y++) for (let x = 3; x < 9; x++) P(x, y, '#f4f4f4');
  if (A.id === 'draak') for (let y = 11; y < 16; y++) for (let x = 4; x < 8; x++) P(x, y, '#e8d06a');
  if (A.id === 'ridder') { for (let y = 10; y < 16; y++) { P(2, y, '#9aa3ad'); P(9, y, '#9aa3ad'); } P(5, 11, '#f2c230'); P(6, 11, '#f2c230'); P(5, 12, '#f2c230'); P(6, 12, '#f2c230'); }
  if (A.id === 'piraat') for (let y = 10; y < 16; y += 2) for (let x = 2; x < 10; x++) P(x, y, '#c0392b');
  if (A.id === 'kunst') for (let y = 11; y < 16; y += 2) for (let x = 2; x < 10; x++) P(x, y, '#f0f0f0');
  if (A.id === 'prof') { for (let y = 10; y < 16; y++) { P(5, y, '#3667ad'); P(6, y, '#3667ad'); } }
  if (A.id === 'boer') { for (let y = 13; y < 16; y++) for (let x = 3; x < 9; x++) P(x, y, A.pants); P(3, 11, A.pants); P(8, 11, A.pants); P(3, 12, A.pants); P(8, 12, A.pants); }
  if (A.id === 'ninja') for (let x = 2; x < 10; x++) P(x, 14, '#c0392b');
  for (let y = 16; y < 22; y++) for (let x = 2; x < 10; x++) P(x, y, x === 5 || x === 6 ? (A.id === 'spook' ? A.pants : (y > 16 ? null : A.pants)) : (y === 21 ? shade(A.pants, .45) : A.pants));
  if (A.id === 'spook') for (let x = 2; x < 10; x++) if (x % 2) P(x, 21, null);
  // tekenen met lichte textuur
  for (const k in grid) { const c = grid[k]; if (!c) continue; const [x, y] = k.split(',').map(Number); const h = ((x * 73856093) ^ (y * 19349663) ^ (ai * 83492791)) >>> 0; const f = .93 + (h % 13) / 100; g.fillStyle = shade(c, x >= 8 && y >= 10 ? f * .88 : f); g.fillRect(x * S, y * S, S, S); }
  return avCache[code] = cv.toDataURL();
}
function gridURL(rows, pal, S) {
  S = S || 6; const w = rows[0].length, hh = rows.length, cv = document.createElement('canvas'); cv.width = w * S; cv.height = hh * S; const g = cv.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x * S, y * S, S, S); } }));
  return cv.toDataURL();
}
const WIMG = {};
function weaponURL(w) {
  if (WIMG[w]) return WIMG[w];
  if (w === 'tnt') return WIMG[w] = gridURL(['......f.......','.....f........','.ccc.ccc.ccc..','.rrrdrrrdrrrd.','.rrrdrrrdrrrd.','.rLrdrLrdrLrd.','.kkkkkkkkkkkk.','.kyykyykyykyk.','.kkkkkkkkkkkk.','.rrrdrrrdrrrd.','.rLrdrLrdrLrd.','.rrrdrrrdrrrd.','.rrrdrrrdrrrd.','.ccc.ccc.ccc..'], {r:'#d23b2b', d:'#8a1f16', L:'#ee6a5a', c:'#f0d6a0', k:'#2a2a30', y:'#f2c230', f:'#6b4a2a'});
  if (w === 'gun') return WIMG[w] = gridURL(['......kkkk..........','..wwwgggggggggggggGo','.wwwwgGGGGGGGGGGGGgo','wwwwwgggggggggggg...','www...gg.k..........','ww....gg.kk.........','......ggg...........','.......gg...........'], {w:'#7a4a22', g:'#7d858f', G:'#3a3f47', k:'#222', o:'#f2a030'});
  return WIMG[w] = gridURL(['......ff....','.....f..f...','........f...','....kkkk....','...bbbbbb...','..bbbbbbbb..','.bbwwbbbbbb.','.bwwbbbbbbb.','.bbbbbbbbbb.','.bbbbbbbbbb.','..bbbbbbbb..','...bbbbbb...'], {f:'#8a6a3a', k:'#555a66', b:'#22242c', w:'#7a8090'});
}

/* =================== Duel-engine (draait op host of lokaal) =================== */
class Duel {
  constructor(o) {
    this.id = o.id; this.label = o.label || ''; this.players = o.players; // [{pid,name,av}]
    this.secs = o.settings.secs; this.maxLives = o.settings.lives; this.weapon = o.settings.weapon;
    this.lives = [this.maxLives, this.maxLives]; this.holder = rnd(2); this.phase = 'countdown'; this.phaseEnd = now() + 3200;
    this.deadline = 0; this.q = null; this.usedQ = new Set(); this.usedA = new Set(); this.lastWrong = ''; this.reveal = ''; this.winner = -1;
    this.ev = 'start'; this.seq = 0; this.onChange = o.onChange || (() => {}); this.seen = o.seen || [new Set(), new Set()]; this.final = !!o.final;
    this.stats = [{ok: 0, bad: 0}, {ok: 0, bad: 0}]; this.lastOk = '';
    this.emit('start');
  }
  pick() {
    const seen = this.seen[this.holder];
    const pools = [i => !this.usedQ.has(i) && !this.usedA.has(akey(QUESTIONS[i].a[0])) && !seen.has(i), i => !this.usedQ.has(i) && !this.usedA.has(akey(QUESTIONS[i].a[0])), i => !this.usedQ.has(i), () => true];
    let cand = [];
    for (const f of pools) { cand = QUESTIONS.map((_, i) => i).filter(f); if (cand.length) break; }
    if (this.usedQ.size >= QUESTIONS.length) { this.usedQ.clear(); this.usedA.clear(); }
    const i = cand[rnd(cand.length)]; this.usedQ.add(i); this.usedA.add(akey(QUESTIONS[i].a[0])); seen.add(i); this.q = QUESTIONS[i]; this.qi = i;
  }
  emit(ev) { this.ev = ev; this.seq++; this.onChange(this, ev); }
  turnMs() { // basistijd + extra tijd voor lange antwoorden en lange vragen
    const L = akey(this.q.a[0]).length, Q = this.q.q.length;
    return Math.round((this.secs + Math.min(8, Math.max(0, L - 5) * 0.4) + Math.min(3, Math.max(0, Q - 60) * 0.05)) * 1000);
  }
  newTurn(t, ev) { this.pick(); this.phase = 'play'; this.turnTotal = this.turnMs(); this.deadline = t + this.turnTotal; this.lastWrong = ''; this.reveal = ''; this.emit(ev); }
  tick(t) {
    if (this.phase === 'countdown' && t >= this.phaseEnd) this.newTurn(t, 'go');
    else if (this.phase === 'play' && t >= this.deadline) { this.lives[this.holder]--; this.phase = 'boom'; this.reveal = this.q.a[0]; this.phaseEnd = t + 3000; this.emit('boom'); }
    else if (this.phase === 'boom' && t >= this.phaseEnd) {
      if (this.lives[this.holder] <= 0) { this.phase = 'over'; this.winner = 1 - this.holder; this.emit('over'); }
      else { this.holder = 1 - this.holder; this.phase = 'countdown'; this.phaseEnd = t + 1600; this.q = null; this.emit('countdown'); }
    }
  }
  answer(idx, text) {
    if (this.phase !== 'play' || idx !== this.holder) return;
    text = String(text || '').slice(0, 80); if (!text.trim()) return;
    if (checkAnswer(text, this.q)) { this.stats[idx].ok++; this.lastOk = text; this.holder = 1 - this.holder; this.newTurn(now(), 'correct'); }
    else { this.stats[idx].bad++; this.lastWrong = text; this.emit('wrong'); }
  }
  skip(idx) { if (this.phase !== 'play' || idx !== this.holder) return; const before = this.turnTotal; this.pick(); this.turnTotal = this.turnMs(); this.deadline += Math.max(0, this.turnTotal - before); this.lastWrong = ''; this.emit('skip'); }
  forfeit(idx) { if (this.phase === 'over') return; this.winner = 1 - idx; this.lives[idx] = 0; this.phase = 'over'; this.emit('over'); }
  view() {
    const t = now();
    return {id: this.id, label: this.label, weapon: this.weapon, players: this.players.map(p => ({name: p.name, av: p.av})), lives: this.lives.slice(), maxLives: this.maxLives,
      holder: this.holder, phase: this.phase, q: this.q ? this.q.q : '', cat: this.q ? CATS[this.q.c] : '', tLeft: Math.max(0, Math.round((this.phase === 'play' ? this.deadline : this.phaseEnd) - t)),
      tTotal: this.turnTotal || this.secs * 1000, lastWrong: this.lastWrong, lastOk: this.ev === 'correct' ? this.lastOk : '', reveal: this.reveal, winner: this.winner, ev: this.ev, seq: this.seq};
  }
}
const ACTIVE_DUELS = new Set();
setInterval(() => { const t = now(); for (const d of ACTIVE_DUELS) { d.tick(t); if (d.phase === 'over') ACTIVE_DUELS.delete(d); } }, 50);

/* =================== Duel-weergave =================== */
class DuelView {
  // mode: 'player' (eigen laptop), 'local' (twee spelers één laptop), 'spec' (kijker/bord)
  constructor(root, o) {
    this.o = o; this.mode = o.mode; this.v = null; this.lastSeq = -1; this.lastSec = -1; this.sound = o.sound !== false;
    const el = this.el = document.createElement('div'); el.className = 'duel' + (o.big ? ' big' : '');
    el.innerHTML = `<div class="dlabel"></div><div class="arena"><div class="pl p0"><div class="hearts"></div><img class="av pix" alt=""><div class="nm"></div></div><div class="weapon"><img class="pix" alt=""></div><div class="pl p1"><div class="hearts"></div><img class="av pix" alt=""><div class="nm"></div></div></div>
      <div class="qbox"><div class="cat"></div><div class="q"></div><div class="wrong"></div></div>
      <div class="timer"><div class="bar"></div><span class="secs"></span></div>
      <div class="inrow ${this.mode === 'spec' ? 'hidden' : ''}"><input class="ans" autocomplete="off" spellcheck="false" maxlength="80" placeholder="Typ je antwoord en druk op Enter"><button class="btn ok">OK</button><button class="btn g pass" title="Nieuwe vraag; de tijd loopt door">Pas</button></div>
      <div class="status"></div><div class="overlay hidden"></div>`;
    root.appendChild(el);
    this.$ = s => el.querySelector(s);
    this.inp = this.$('.ans');
    const submit = () => { const t = this.inp.value; if (!t.trim()) return; this.o.onAnswer && this.o.onAnswer(t, this.v ? this.v.holder : 0); };
    this.inp.addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
    this.$('.ok').onclick = submit;
    this.$('.pass').onclick = () => { this.o.onSkip && this.o.onSkip(this.v ? this.v.holder : 0); this.inp.focus(); };
    this.raf = requestAnimationFrame(() => this.frame());
  }
  destroy() { cancelAnimationFrame(this.raf); this.el.remove(); this.dead = true; }
  canType(v) { return v.phase === 'play' && (this.mode === 'local' || (this.mode === 'player' && v.you === v.holder)); }
  update(v) {
    const prev = this.v; this.v = v; v.recv = now();
    const $ = this.$;
    $('.dlabel').textContent = v.label || '';
    for (let i = 0; i < 2; i++) {
      const pl = $('.p' + i), p = v.players[i];
      const img = pl.querySelector('img'); const src = avatarURL(p.av); if (img.getAttribute('src') !== src) img.src = src;
      pl.querySelector('.nm').textContent = p.name + (this.mode === 'player' && v.you === i ? ' (jij)' : '');
      pl.querySelector('.hearts').innerHTML = heartsHtml(v.lives[i], v.maxLives);
      pl.classList.toggle('hold', v.holder === i && v.phase !== 'over');
    }
    const w = $('.weapon'); const wi = w.querySelector('img'); const wsrc = weaponURL(v.weapon); if (wi.getAttribute('src') !== wsrc) wi.src = wsrc;
    w.classList.toggle('gun', v.weapon === 'gun');
    if (v.weapon === 'gun') { w.style.left = '50%'; w.classList.toggle('flip', v.holder === 0); }
    else { w.style.left = v.holder === 0 ? '30%' : '70%'; w.classList.remove('flip'); }
    w.style.visibility = v.phase === 'boom' && v.weapon !== 'gun' ? 'hidden' : 'visible';
    $('.cat').textContent = v.q ? v.cat : '';
    { const qt = v.phase === 'play' || v.phase === 'boom' ? v.q : ''; const qh = esc(qt).replace(/_{3,}/g, '<span class="blank">?</span>'); if ($('.q').dataset.h !== qh) { $('.q').innerHTML = qh; $('.q').dataset.h = qh; } }
    $('.wrong').textContent = v.lastWrong ? '✗ ' + v.lastWrong : (v.lastOk ? '' : '');
    const can = this.canType(v);
    this.inp.disabled = !can; this.$('.ok').disabled = !can; this.$('.pass').disabled = !can;
    const holderName = v.players[v.holder].name;
    let st = '';
    if (v.phase === 'play') st = this.mode === 'player' ? (v.you === v.holder ? '💣 Jij hebt de ' + WEAPONS[v.weapon].toLowerCase() + '! Snel antwoorden.' : 'Wacht… ' + holderName + ' moet antwoorden.') : 'Beurt: ' + holderName;
    $('.status').textContent = st;
    // gebeurtenissen (één keer per seq)
    if (v.seq !== this.lastSeq) {
      const first = this.lastSeq === -1; this.lastSeq = v.seq;
      if (!first || v.ev === 'start') this.event(v, prev);
      if (can && ['go','correct','skip','start','countdown'].includes(v.ev)) { this.inp.value = ''; }
      if (can) setTimeout(() => { if (!this.inp.disabled) this.inp.focus(); }, 30);
    }
    this.overlay(v);
  }
  event(v, prev) {
    const snd = this.sound;
    if (v.ev === 'correct') { if (snd) SND.good(); this.flash(1 - v.holder, '#5fbf4a'); }
    if (v.ev === 'wrong') { if (snd) SND.bad(); if (this.canType(v)) { this.inp.classList.remove('shake'); void this.inp.offsetWidth; this.inp.classList.add('shake'); this.inp.select(); } }
    if (v.ev === 'go') { if (snd) SND.go(); }
    if (v.ev === 'boom') { if (snd) SND.boom(v.weapon); this.explode(v.holder, v.weapon); }
    if (v.ev === 'over') { if (snd) SND.win(); }
  }
  flash(i, col) { const pl = this.$('.p' + i); pl.animate([{filter: 'drop-shadow(0 0 0 ' + col + ')'}, {filter: 'drop-shadow(0 0 14px ' + col + ')'}, {filter: 'none'}], {duration: 500}); }
  explode(i, weapon) {
    const ar = this.$('.arena'), pl = this.$('.p' + i), r = ar.getBoundingClientRect(), pr = pl.getBoundingClientRect();
    const cx = pr.left - r.left + pr.width / 2, cy = pr.top - r.top + pr.height / 2;
    pl.classList.remove('hit'); void pl.offsetWidth; pl.classList.add('hit');
    if (weapon === 'gun') {
      const wr = this.$('.weapon').getBoundingClientRect(); const gx = (i === 0 ? wr.left : wr.right) - r.left, gy = wr.top - r.top + wr.height * .3;
      for (let k = 0; k < 9; k++) {
        const b = document.createElement('div'); b.className = 'fxp'; b.style.cssText = `left:${gx}px;top:${gy}px;width:14px;height:5px;background:#ffd23a;box-shadow:0 0 6px #ff8a00`; ar.appendChild(b);
        b.animate([{transform: 'translate(0,0)', opacity: 1}, {transform: `translate(${cx - gx}px,${cy - gy + (Math.random() * 40 - 20)}px)`, opacity: 1}], {duration: 160, delay: k * 85, fill: 'both'}).onfinish = () => b.remove();
      }
      setTimeout(() => this.burst(ar, cx, cy, 14, ['#ffd23a', '#ffffff', '#ff8a00']), 300);
    } else {
      this.burst(ar, cx, cy, 46, ['#ffd23a', '#ff8a00', '#e04545', '#555', '#fff']);
      this.el.classList.remove('shakeall'); void this.el.offsetWidth; this.el.classList.add('shakeall');
    }
  }
  burst(ar, cx, cy, n, cols) {
    for (let k = 0; k < n; k++) {
      const p = document.createElement('div'); p.className = 'fxp'; const s = 8 + rnd(14); p.style.cssText = `left:${cx}px;top:${cy}px;width:${s}px;height:${s}px;background:${cols[rnd(cols.length)]}`; ar.appendChild(p);
      const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 140;
      p.animate([{transform: 'translate(-50%,-50%)', opacity: 1}, {transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px))`, opacity: 0}], {duration: 700 + rnd(500), easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'forwards'}).onfinish = () => p.remove();
    }
  }
  overlay(v) {
    const ov = this.$('.overlay'); let html = '';
    if (v.phase === 'countdown') { const s = Math.max(1, Math.ceil((v.tLeft - (now() - v.recv)) / 1000)); html = `<div class="medtxt">${v.ev === 'start' ? esc(v.players[0].name) + ' vs ' + esc(v.players[1].name) : 'Volgende ronde'}</div><div class="bigtxt">${s}</div><div class="medtxt">${esc(v.players[v.holder].name)} begint met de ${esc(WEAPONS[v.weapon].toLowerCase())}</div>`; }
    else if (v.phase === 'boom') html = `<div class="bigtxt">${v.weapon === 'gun' ? 'RATATAT!' : 'BOEM!'}</div><div class="medtxt">${esc(v.players[v.holder].name)} verliest een leven</div><div class="medtxt" style="color:#9fe28b">Goed antwoord: ${esc(v.reveal)}</div>`;
    else if (v.phase === 'over') { const wn = v.players[v.winner]; const me = this.mode === 'player' ? (v.you === v.winner ? 'Je hebt gewonnen! 🏆' : 'Helaas, je hebt verloren.') : ''; html = `<img class="pix" src="${avatarURL(wn.av)}" style="height:120px"><div class="bigtxt">${esc(wn.name)} wint!</div><div class="medtxt">${me}</div>`; }
    ov.classList.toggle('hidden', !html);
    if (html && ov.dataset.h !== html) { ov.innerHTML = html; ov.dataset.h = html; }
  }
  frame() {
    if (this.dead) return; this.raf = requestAnimationFrame(() => this.frame());
    const v = this.v; if (!v) return;
    const left = Math.max(0, v.tLeft - (now() - v.recv));
    const bar = this.$('.bar'), secs = this.$('.secs'), w = this.$('.weapon');
    if (v.phase === 'play') {
      const f = left / v.tTotal; bar.style.width = (f * 100) + '%'; bar.style.background = f > .5 ? '#5fbf4a' : (f > .25 ? '#f2c230' : '#e04545');
      const s = Math.ceil(left / 1000); secs.textContent = s + ' s';
      if (s !== this.lastSec && s > 0) { this.lastSec = s; if (this.sound) SND.tick(s <= 3); }
      w.classList.toggle('danger', s <= 3);
      if (!w.querySelector('.spark') && v.weapon !== 'gun') { const sp = document.createElement('div'); sp.className = 'spark'; sp.style.cssText = v.weapon === 'tnt' ? 'left:44%;top:-6px' : 'left:58%;top:-6px'; w.appendChild(sp); }
    } else {
      bar.style.width = v.phase === 'over' ? '0' : '100%'; bar.style.background = '#5d6075'; secs.textContent = ''; this.lastSec = -1; w.classList.remove('danger');
      const sp = w.querySelector('.spark'); if (sp) sp.remove();
      if (v.phase === 'countdown') this.overlay(v);
    }
  }
}

/* =================== Verbindingslaag (PeerJS, met testmodus) =================== */
function makePeer(id) {
  const opts = {debug: 1};
  return id ? new Peer(id, opts) : new Peer(opts);
}
// Testmodus zonder internet: open bestand met #mock in meerdere tabbladen van dezelfde browser.
if (location.hash.includes('mock')) {
  const bc = new BroadcastChannel('ktc-mock'); const peers = {}; const pending = {};
  class MEm { constructor() { this.h = {}; } on(e, f) { (this.h[e] = this.h[e] || []).push(f); return this; } fire(e, ...a) { (this.h[e] || []).forEach(f => f(...a)); } }
  class MConn extends MEm { constructor(peer, other, cid) { super(); this.peer = other; this.cid = cid; this.me = peer; this.open = false; } send(d) { bc.postMessage({k: 'data', to: this.peer, cid: this.cid, d: JSON.parse(JSON.stringify(d))}); } close() { if (!this.open) return; this.open = false; bc.postMessage({k: 'close', to: this.peer, cid: this.cid}); this.fire('close'); } }
  class MPeer extends MEm {
    constructor(id) { super(); if (typeof id === 'object') id = null; this.id = id || 'm' + Math.random().toString(36).slice(2, 10); this.conns = {}; this.disconnected = false; pending[this.id] = this;
      setTimeout(() => { bc.postMessage({k: 'who', id: this.id}); setTimeout(() => { delete pending[this.id]; if (this.taken || peers[this.id]) this.fire('error', {type: 'unavailable-id'}); else { peers[this.id] = this; this.fire('open', this.id); } }, 150); }, 30); }
    connect(other) { const cid = Math.random().toString(36).slice(2); const c = new MConn(this, other, cid); this.conns[cid] = c; bc.postMessage({k: 'conn', to: other, from: this.id, cid}); c._t = setTimeout(() => { if (!c.open) this.fire('error', {type: 'peer-unavailable', message: 'Could not connect to peer ' + other}); }, 1500); return c; }
    destroy() { Object.values(this.conns).forEach(c => c.close()); delete peers[this.id]; this.destroyed = true; }
    reconnect() {}
  }
  bc.onmessage = e => { const m = e.data;
    if (m.k === 'who') { if (peers[m.id]) bc.postMessage({k: 'taken', id: m.id}); return; }
    if (m.k === 'taken') { if (pending[m.id]) pending[m.id].taken = true; return; }
    const p = peers[m.to]; if (!p) return;
    if (m.k === 'conn') { const c = new MConn(p, m.from, m.cid); p.conns[m.cid] = c; c.open = true; bc.postMessage({k: 'ack', to: m.from, cid: m.cid}); p.fire('connection', c); setTimeout(() => c.fire('open'), 10); }
    if (m.k === 'ack') { const c = p.conns[m.cid]; if (c) { c.open = true; clearTimeout(c._t); c.fire('open'); } }
    if (m.k === 'data') { const c = p.conns[m.cid]; if (c && c.open) c.fire('data', m.d); }
    if (m.k === 'close') { const c = p.conns[m.cid]; if (c && c.open) { c.open = false; c.fire('close'); } }
  };
  window.Peer = MPeer; window.__MOCK = true;
}
function waitFor(em, ok, bad, ms) { return new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('timeout')), ms); em.on(ok, x => { clearTimeout(t); res(x); }); if (bad) em.on(bad, e => { clearTimeout(t); rej(e); }); }); }

/* =================== Relay-route: MQTT via WebSocket (fallback als PeerJS niet werkt) =================== */
const NO_PEERJS = location.hash.includes('nopeer');
const RELAY_BROKERS = (() => {
  const m = location.hash.match(/relay=([^&]+)/); if (m) return decodeURIComponent(m[1]).split(',').map(url => ({url}));
  if (location.hash.includes('mock')) return [];
  return [
    {url: 'wss://public.cloud.shiftr.io', user: 'public', pass: 'public', name: 'shiftr.io'},
    {url: 'wss://broker.emqx.io:8084/mqtt', name: 'EMQX'},
    {url: 'wss://broker.hivemq.com:8884/mqtt', name: 'HiveMQ'},
    {url: 'wss://test.mosquitto.org:8081/mqtt', name: 'Mosquitto'}];
})();
const TOPIC = 'ktchina1842/v1/';
const _te = new TextEncoder(), _td = new TextDecoder();
const mStr = s => { const b = _te.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
function mPkt(type, body) { const len = []; let n = body.length; do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; len.push(d); } while (n > 0); const out = new Uint8Array(1 + len.length + body.length); out[0] = type; out.set(len, 1); out.set(body, 1 + len.length); return out; }
class Em { constructor() { this.h = {}; } on(e, f) { (this.h[e] = this.h[e] || []).push(f); return this; } fire(e, ...a) { (this.h[e] || []).slice().forEach(f => { try { f(...a); } catch (x) { console.error(x); } }); } }
class Mqtt extends Em {
  constructor(b) { super(); this.b = b; this.open = false; this.buf = new Uint8Array(0); this.pid = 1; }
  connect(timeout) {
    return new Promise((res, rej) => {
      let done = false; const fin = (ok, e) => { if (done) return; done = true; clearTimeout(t); if (ok) res(this); else { this.close(); rej(e); } };
      const t = setTimeout(() => fin(false, new Error('timeout')), timeout || 8000);
      let ws; try { ws = new WebSocket(this.b.url, ['mqtt']); } catch (e) { return fin(false, e); }
      this.ws = ws; ws.binaryType = 'arraybuffer';
      ws.onopen = () => {
        const cid = 'ktc' + Math.random().toString(36).slice(2, 14); const u = this.b.user, p = this.b.pass;
        const body = [...mStr('MQTT'), 4, 0x02 | (u ? 0x80 : 0) | (p ? 0x40 : 0), 0, 30, ...mStr(cid), ...(u ? mStr(u) : []), ...(p ? mStr(p) : [])];
        ws.send(mPkt(0x10, body));
      };
      ws.onerror = () => fin(false, new Error('websocket'));
      ws.onclose = () => { const was = this.open; this.open = false; clearInterval(this.ka); fin(false, new Error('closed')); if (was) this.fire('close'); };
      ws.onmessage = ev => this.recv(new Uint8Array(ev.data), fin);
    });
  }
  recv(chunk, fin) {
    const b = new Uint8Array(this.buf.length + chunk.length); b.set(this.buf); b.set(chunk, this.buf.length); this.buf = b;
    for (;;) {
      const buf = this.buf; if (buf.length < 2) return;
      let len = 0, mult = 1, i = 1, byte; do { if (i >= buf.length) return; byte = buf[i++]; len += (byte & 127) * mult; mult *= 128; } while (byte & 128);
      if (buf.length < i + len) return;
      const type = buf[0], pkt = buf.slice(i, i + len); this.buf = buf.slice(i + len);
      const kind = type >> 4;
      if (kind === 2) { if (pkt[1] === 0) { this.open = true; this.ka = setInterval(() => this.raw(new Uint8Array([0xC0, 0])), 20000); fin(true); } else fin(false, new Error('connack ' + pkt[1])); }
      else if (kind === 3) {
        const qos = (type >> 1) & 3, tl = (pkt[0] << 8) | pkt[1], topic = _td.decode(pkt.slice(2, 2 + tl)); let msg = null;
        try { msg = JSON.parse(_td.decode(pkt.slice(2 + tl + (qos ? 2 : 0)))); } catch (e) {}
        if (msg) this.fire('msg', topic, msg);
      }
    }
  }
  raw(a) { try { if (this.ws && this.ws.readyState === 1) this.ws.send(a); } catch (e) {} }
  subscribe(topic) { const id = this.pid++ & 0xffff || 1; this.raw(mPkt(0x82, [id >> 8, id & 255, ...mStr(topic), 0])); }
  publish(topic, obj) { const p = _te.encode(JSON.stringify(obj)); const t = mStr(topic); const body = new Uint8Array(t.length + p.length); body.set(t); body.set(p, t.length); this.raw(mPkt(0x30, body)); }
  close() { this.raw(new Uint8Array([0xE0, 0])); try { this.ws && this.ws.close(); } catch (e) {} }
}
class RelayConn extends Em {
  constructor(peer, other, cid, broker) { super(); this.me = peer; this.peer = other; this.cid = cid; this.broker = broker; this.open = false; this.seen = now(); }
  start() { this.open = true; this.seen = now(); this.hb = setInterval(() => { if (now() - this.seen > 16000) this.drop(); else this.pub({k: 'hb', cid: this.cid}); }, 5000); }
  pub(m) { if (this.broker && this.broker.open) this.broker.publish(TOPIC + this.peer, m); }
  send(d) { if (this.open) this.pub({k: 'data', cid: this.cid, d}); }
  drop() { if (!this.open) return; this.open = false; clearInterval(this.hb); delete this.me.conns[this.cid]; this.fire('close'); }
  close() { if (this.open) this.pub({k: 'close', cid: this.cid}); this.drop(); }
}
class RelayPeer extends Em {
  constructor(id) {
    super(); this.id = id || 'r' + Math.random().toString(36).slice(2, 12); this.conns = {}; this.brokers = []; this.open = false; this.disconnected = true; this.tried = 0;
    this.ready = Promise.all(RELAY_BROKERS.map(b => this.connectBroker(b))).then(() => { if (!this.brokers.length && !this.destroyed) this.fire('error', {type: 'network', message: 'Geen relay-server bereikbaar'}); return this.brokers.length; });
  }
  connectBroker(b) {
    return new Mqtt(b).connect(9000).then(m => {
      if (this.destroyed) { m.close(); return; }
      this.brokers.push(m); m.subscribe(TOPIC + this.id); m.on('msg', (t, msg) => this.recv(m, msg));
      m.on('close', () => { this.brokers = this.brokers.filter(x => x !== m); Object.values(this.conns).forEach(c => { if (c.broker === m) c.drop(); }); if (!this.destroyed) setTimeout(() => this.connectBroker(b), 4000); });
      if (!this.open) { this.open = true; this.disconnected = false; this.fire('open', this.id); }
    }).catch(() => {});
  }
  recv(m, msg) {
    const c = this.conns[msg.cid];
    if (msg.k === 'conn') { if (c || !msg.from) return; const n = new RelayConn(this, String(msg.from), msg.cid, m); this.conns[msg.cid] = n; n.start(); m.publish(TOPIC + msg.from, {k: 'ack', cid: msg.cid}); this.fire('connection', n); setTimeout(() => n.fire('open'), 5); return; }
    if (!c) return;
    if (msg.k === 'ack') { if (!c.open) { c.broker = m; clearTimeout(c._t); c.start(); c.fire('open'); } return; }
    if (c.broker !== m) return;
    c.seen = now();
    if (msg.k === 'data') { if (c.open) c.fire('data', msg.d); }
    else if (msg.k === 'close') c.drop();
  }
  connect(other) {
    const cid = Math.random().toString(36).slice(2, 12); const c = new RelayConn(this, other, cid, null); this.conns[cid] = c;
    const go = () => this.brokers.forEach(m => m.publish(TOPIC + other, {k: 'conn', from: this.id, cid}));
    if (this.open) go(); else this.on('open', go);
    c._t = setTimeout(() => { if (!c.open) { delete this.conns[cid]; c.fire('error', {type: 'peer-unavailable'}); this.fire('error', {type: 'peer-unavailable', message: 'relay'}); } }, 9000);
    return c;
  }
  reconnect() {}
  destroy() { this.destroyed = true; Object.values(this.conns).forEach(c => c.close()); this.brokers.forEach(m => m.close()); this.brokers = []; this.open = false; }
}

async function connectionTest(out, code) {
  out.innerHTML = '';
  const line = (txt, cls) => { const d = document.createElement('div'); d.className = cls || ''; d.innerHTML = txt; out.appendChild(d); return d; };
  const set = (l, cls, txt) => { l.className = cls; l.innerHTML = txt; };
  const peers = []; let pjOk = false, directOk = false, relayOk = false;
  try {
    const rtc = !!(window.RTCPeerConnection || window.webkitRTCPeerConnection);
    line(rtc ? '✅ Browser ondersteunt WebRTC' : '⚠️ Deze browser ondersteunt geen WebRTC; alleen de relay-route kan werken.', rtc ? 'ok' : 'warn');
    // Route 1: PeerJS
    const l1 = line('⏳ Route 1: PeerJS-server (0.peerjs.com)…');
    const l3 = line('⏳ Route 2: relay-servers (WebSocket)…');
    const relay = new RelayPeer(); peers.push(relay);
    const pjTask = (async () => {
      if (NO_PEERJS || typeof Peer === 'undefined' || !rtc) { set(l1, 'warn', '⚠️ Route 1 (PeerJS) niet beschikbaar in deze browser'); return; }
      const p1 = makePeer(); peers.push(p1);
      try { await waitFor(p1, 'open', 'error', 20000); pjOk = true; }
      catch (e) { set(l1, 'bad', '❌ Route 1: PeerJS-server reageert niet' + (e && e.type ? ' (' + esc(e.type) + ')' : ' binnen 20 s') + '. De gratis server is soms traag of wordt door het netwerk geblokkeerd.'); return; }
      set(l1, 'warn', '⏳ Route 1: server bereikt, directe verbinding testen…');
      const p2 = makePeer(); peers.push(p2);
      try {
        await waitFor(p2, 'open', 'error', 15000); p2.on('connection', c => c.on('data', d => c.send(d)));
        const c = p1.connect(p2.id, {reliable: true}); await waitFor(c, 'open', 'error', 12000); const t0 = now(); c.send({echo: 1}); await waitFor(c, 'data', null, 6000);
        directOk = true; set(l1, 'ok', '✅ Route 1 (PeerJS, direct) werkt (' + Math.round(now() - t0) + ' ms)');
      } catch (e) { set(l1, 'bad', '❌ Route 1: PeerJS-server bereikbaar, maar een firewall blokkeert de directe verbinding (WebRTC).'); }
    })();
    const relayTask = (async () => {
      const n = await relay.ready; relayOk = n > 0;
      set(l3, relayOk ? 'ok' : 'bad', relayOk ? '✅ Route 2 (relay) werkt: ' + n + ' van ' + RELAY_BROKERS.length + ' servers bereikbaar' : '❌ Route 2: geen relay-server bereikbaar (WebSockets geblokkeerd?)');
    })();
    await Promise.all([pjTask, relayTask]);
    if (code) {
      const l = line('⏳ Docentlaptop met code ' + esc(code) + ' zoeken…');
      const tryHost = (peer, label) => new Promise(res => {
        if (!peer) return res(null);
        const c = peer.connect(APP_PREFIX + code, {reliable: true}); let t0;
        const to = setTimeout(() => res(null), 12000);
        c.on('open', () => { t0 = now(); c.send({t: 'ping', ts: t0}); });
        c.on('data', d => { if (d && d.t === 'pong') { clearTimeout(to); res(label + ', ' + Math.round(now() - t0) + ' ms'); setTimeout(() => { try { c.close(); } catch (e) {} }, 100); } });
        c.on('error', () => { clearTimeout(to); res(null); });
      });
      const pjPeer = directOk ? peers[1] : null;
      const rs = (await Promise.all([tryHost(pjPeer, 'route 1'), relayOk ? tryHost(relay, 'route 2') : null])).filter(Boolean);
      if (rs.length) set(l, 'ok', '✅ Docentlaptop bereikbaar (' + rs.join(' · ') + ')');
      else { set(l, 'bad', '❌ Geen docentlaptop gevonden met code ' + esc(code) + '. Klopt de code en staat het toernooi aan?'); return false; }
    } else line('ℹ️ Vul de toernooicode in om ook de verbinding met de docentlaptop te testen.', 'mut');
    if (directOk || relayOk) { line('<b>Je kunt meedoen' + (directOk ? '' : ' via de relay-route') + '.</b>', 'ok'); return true; }
    if (FRAMED) line('<b>Dit komt waarschijnlijk door het voorbeeldvenster.</b> Download het bestand en open het in Chrome of Edge.', 'warn');
    line('<b>Geen enkele route werkt op dit netwerk.</b> Probeer een hotspot van een telefoon, of speel lokaal op één laptop.', 'bad'); return false;
  } catch (e) { line('❌ Fout: ' + esc(e.message || e.type || e), 'bad'); return false; }
  finally { setTimeout(() => peers.forEach(p => { try { p.destroy(); } catch (e) {} }), 400); }
}

/* =================== Schermen: start =================== */
const FRAMED = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
const FRAME_WARN = `<div class="panel" style="border-color:#c08f14;background:#4a3a10"><h2 style="margin:0 0 6px">⚠️ Je opent het spel in een voorbeeldvenster</h2><p style="margin:0">Voorbeeldvensters (zoals in Teams of Claude) blokkeren de internetverbinding, dus samen spelen werkt hier niet. <b>Download het bestand</b> en open het in <b>Chrome of Edge</b> (dubbelklik op het gedownloade bestand). Lokaal oefenen op één laptop werkt wel.</p></div>`;
// Docentmodus: alleen zichtbaar via de docentlink (?docent=SLEUTEL). Hier staat alleen de SHA-256-hash van de sleutel.
const TEACHER_HASH = '0974576ce034cbbca7f3f7f9ffccea45fb62940b0871d909637a5bff4ff60b18';
let IS_TEACHER = store('teacher') === true;
async function checkTeacher() {
  const m = (location.search + '&' + location.hash).match(/docent=([a-z0-9]+)/i); if (!m) return;
  try {
    const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(m[1]));
    const hex = [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
    if (hex === TEACHER_HASH) { IS_TEACHER = true; store('teacher', true); }
  } catch (e) {}
}
function settingsDefaults() { return Object.assign({weapon: 'bomb', secs: 10, lives: 3, finale: 'koth'}, store('settings') || {}); }
let CUR = null; // huidige modus
function clearScreen() { document.body.classList.remove('board'); if (CUR && CUR.destroy) CUR.destroy(); CUR = null; app.innerHTML = ''; }
function footer() { return `<div class="foot">Kennistoernooi China 1842–2001 · vwo 6 geschiedenis · Vragen gebaseerd op: College voor Toetsen en Examens (CvTE), <i>Syllabus centraal examen geschiedenis vwo</i>, historische context ‘China, 1842–2001’. · Verbinding via PeerJS (MIT-licentie). · v${VERSION}</div>`; }
function startScreen() {
  clearScreen();
  app.innerHTML = (FRAMED ? FRAME_WARN : '') + `<div style="text-align:center;margin-top:10px"><div class="row" style="justify-content:center"><img class="pix" src="${avatarURL('2-5')}" style="height:110px"><img class="pix" src="${weaponURL('bomb')}" style="height:60px;align-self:center"><img class="pix" src="${avatarURL('8-7')}" style="height:110px"></div>
    <h1>Kennistoernooi China 1842–2001</h1><p class="sub">Geef de bom door door snel het goede antwoord te typen. Te laat? Dan ontploft hij bij jou!</p></div>
    <div class="grid2">
      <div class="panel"><h2>🎓 Leerling</h2><p>Kies een avatar, vul de toernooicode in en daag je buur uit.</p><button class="btn big" id="bStu">Meedoen</button></div>
      ${IS_TEACHER ? `<div class="panel"><h2>🖥️ Docent (host)</h2><p>Start het toernooi op de docentlaptop. Deze laptop regelt alle duels en toont de finale op het smartboard.</p><div class="row"><button class="btn big y" id="bHost">Toernooi starten</button><button class="btn b" id="bEdit">✏️ Vragen bewerken</button></div><p style="margin-bottom:0"><a href="#" id="bHideT" class="mut" style="font-size:13px">Docentknop op dit apparaat verbergen</a></p></div>` : ''}
      <div class="panel"><h2>🤝 Oefenen op één laptop</h2><p>Twee spelers achter één laptop, zonder netwerk. Handig om te oefenen of als het netwerk niet meewerkt.</p><button class="btn b" id="bLocal">Lokaal duel</button></div>
      <div class="panel"><h2>📡 Test verbinding</h2><p>Controleer of deze laptop via het netwerk kan spelen.</p><div class="row"><input id="tCode" placeholder="Toernooicode (optioneel)" maxlength="6" style="width:230px;text-transform:uppercase"><button class="btn g" id="bTest">Test verbinding</button></div><div class="tests" id="tOut" style="margin-top:8px"></div></div>
    </div>${footer()}`;
  document.getElementById('bStu').onclick = studentSetup;
  if (IS_TEACHER) { document.getElementById('bHost').onclick = hostStart; document.getElementById('bEdit').onclick = showQuestions; document.getElementById('bHideT').onclick = e => { e.preventDefault(); IS_TEACHER = false; store('teacher', false); startScreen(); }; }
  document.getElementById('bLocal').onclick = localSetup;
  document.getElementById('bTest').onclick = () => connectionTest(document.getElementById('tOut'), document.getElementById('tCode').value.trim().toUpperCase());
}
function avatarPicker(root, initial, onChange) {
  let [ai, si] = String(initial || '0-0').split('-').map(Number); if (isNaN(si)) si = AVATARS[ai].shirt;
  const render = () => {
    root.innerHTML = `<div class="avgrid">${AVATARS.map((a, i) => `<div class="avopt ${i === ai ? 'on' : ''}" data-i="${i}"><img class="pix" src="${avatarURL(i + '-' + (i === ai ? si : a.shirt))}"><div>${esc(a.n)}</div></div>`).join('')}</div>
      <div style="margin-top:8px"><label>Kleur shirt:</label><div class="swatches" style="margin-top:4px">${SHIRTS.map((c, i) => `<div class="sw ${i === si ? 'on' : ''}" data-s="${i}" style="background:${c}"></div>`).join('')}</div></div>`;
    root.querySelectorAll('.avopt').forEach(e => e.onclick = () => { ai = +e.dataset.i; si = AVATARS[ai].shirt; render(); onChange(ai + '-' + si); });
    root.querySelectorAll('.sw').forEach(e => e.onclick = () => { si = +e.dataset.s; render(); onChange(ai + '-' + si); });
  };
  render(); onChange(ai + '-' + si);
}
function choiceHtml(name, opts, val) { return `<div class="choice" data-name="${name}">${opts.map(([v, l]) => `<button data-v="${v}" class="${String(v) === String(val) ? 'on' : ''}">${l}</button>`).join('')}</div>`; }
function bindChoices(root, obj, onChange) { root.querySelectorAll('.choice').forEach(c => c.querySelectorAll('button').forEach(b => b.onclick = () => { c.querySelectorAll('button').forEach(x => x.classList.remove('on')); b.classList.add('on'); const n = c.dataset.name; obj[n] = isNaN(+b.dataset.v) ? b.dataset.v : +b.dataset.v; onChange && onChange(n); })); }
function settingsHtml(s, withFinale) {
  return `<div style="display:grid;gap:10px">
    <div><label>Wapen</label>${choiceHtml('weapon', [['bomb', '💣 Bom'], ['tnt', '🧨 TNT'], ['gun', '🔫 Machinegeweer']], s.weapon)}</div>
    <div><label>Seconden per beurt</label> <span class="mut" style="font-size:14px">(+ automatisch extra tijd bij lange antwoorden, tot 8 s)</span>${choiceHtml('secs', [[5, '5'], [8, '8'], [10, '10'], [12, '12'], [15, '15'], [20, '20'], [30, '30']], s.secs)}</div>
    <div><label>Aantal levens</label>${choiceHtml('lives', [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']], s.lives)}</div>
    ${withFinale ? `<div><label>Finale</label>${choiceHtml('finale', [['koth', '👑 Koning van de heuvel'], ['ko', '🏆 Knock-out met vrijloting']], s.finale)}</div>` : ''}</div>`;
}

/* =================== Lokaal duel =================== */
function localSetup() {
  clearScreen();
  const s = settingsDefaults(); const P = [{name: store('name') || 'Speler 1', av: store('av') || '0-0'}, {name: 'Speler 2', av: '11-3'}];
  app.innerHTML = `<h1>Lokaal duel</h1><p class="sub">Twee spelers, één laptop. Wie de bom heeft, typt het antwoord.</p>
    <div class="grid2"><div class="panel"><h3>Speler 1</h3><input id="n0" maxlength="16" value="${esc(P[0].name)}"><div id="a0" style="margin-top:8px"></div></div>
    <div class="panel"><h3>Speler 2</h3><input id="n1" maxlength="16" value="${esc(P[1].name)}"><div id="a1" style="margin-top:8px"></div></div></div>
    <div class="panel">${settingsHtml(s, false)}</div><div class="row"><button class="btn big" id="go">Start duel</button><button class="btn g" id="back">Terug</button></div>${footer()}`;
  avatarPicker(document.getElementById('a0'), P[0].av, v => P[0].av = v);
  avatarPicker(document.getElementById('a1'), P[1].av, v => P[1].av = v);
  bindChoices(app, s);
  document.getElementById('back').onclick = startScreen;
  document.getElementById('go').onclick = () => { P[0].name = document.getElementById('n0').value.trim() || 'Speler 1'; P[1].name = document.getElementById('n1').value.trim() || 'Speler 2'; localPlay(P, s); };
}
function localPlay(P, s) {
  clearScreen();
  app.innerHTML = `<div class="row" style="justify-content:space-between"><h2>Lokaal duel</h2><div class="row"><button class="btn sm g" id="snd">${SND.on ? '🔊' : '🔇'}</button><button class="btn sm g" id="stop">Stoppen</button></div></div><div id="dv"></div><div id="after" class="row" style="margin-top:10px"></div>`;
  let duel;
  const dv = new DuelView(document.getElementById('dv'), {mode: 'local', onAnswer: (t, h) => duel.answer(h, t), onSkip: h => duel.skip(h)});
  duel = new Duel({id: 'local', label: 'Oefenduel', players: P, settings: s, onChange: d => { dv.update(d.view()); if (d.phase === 'over') showAfter(); }});
  ACTIVE_DUELS.add(duel);
  CUR = {destroy() { ACTIVE_DUELS.delete(duel); dv.destroy(); }};
  function showAfter() { const a = document.getElementById('after'); a.innerHTML = `<button class="btn" id="again">Nog een keer</button><button class="btn g" id="menu">Menu</button>`; document.getElementById('again').onclick = () => localPlay(P, s); document.getElementById('menu').onclick = startScreen; }
  document.getElementById('stop').onclick = localSetup;
  document.getElementById('snd').onclick = e => { SND.on = !SND.on; store('sound', SND.on); e.target.textContent = SND.on ? '🔊' : '🔇'; };
}

/* =================== Leerling (client) =================== */
function getPid() { let p = store('pid'); if (!p) { p = 'p' + Math.random().toString(36).slice(2, 12); store('pid', p); } return p; }
function studentSetup() {
  clearScreen();
  const me = {name: store('name') || '', av: store('av') || '0-0', code: store('lastcode') || ''};
  app.innerHTML = `<h1>Meedoen aan het toernooi</h1>
    <div class="grid2"><div class="panel"><label>Je naam</label><br><input id="nm" maxlength="16" value="${esc(me.name)}" placeholder="Voornaam"><br><br>
      <label>Toernooicode (staat op het bord)</label><br><input id="cd" maxlength="6" value="${esc(me.code)}" style="text-transform:uppercase;width:180px" class="code"><br><br>
      <div class="row"><button class="btn big" id="go">Verbinden</button><button class="btn g" id="test">Test verbinding</button><button class="btn g" id="back">Terug</button></div>
      <div class="tests" id="tOut" style="margin-top:8px"></div></div>
    <div class="panel"><h3>Kies je avatar</h3><div id="ap"></div></div></div>${footer()}`;
  avatarPicker(document.getElementById('ap'), me.av, v => me.av = v);
  const code = () => document.getElementById('cd').value.trim().toUpperCase();
  document.getElementById('back').onclick = startScreen;
  document.getElementById('test').onclick = () => connectionTest(document.getElementById('tOut'), code());
  document.getElementById('go').onclick = () => {
    me.name = document.getElementById('nm').value.trim(); me.code = code();
    if (!me.name) { toast('Vul je naam in'); return; } if (me.code.length < 4) { toast('Vul de toernooicode in'); return; }
    store('name', me.name); store('av', me.av); store('lastcode', me.code);
    studentConnect(me);
  };
}
function studentConnect(me) {
  clearScreen();
  const C = {me, pid: getPid(), peer: null, relay: null, attempt: 0, conn: null, status: null, inDuel: false, dv: null, spec: null, retries: 0, closed: false};
  CUR = {destroy() { C.closed = true; if (C.dv) C.dv.destroy(); if (C.spec) C.spec.destroy(); try { C.peer && C.peer.destroy(); } catch (e) {} try { C.relay && C.relay.destroy(); } catch (e) {} }};
  app.innerHTML = `<div class="row" style="justify-content:space-between"><div class="row"><img class="pix" src="${avatarURL(me.av)}" style="height:56px"><div><b>${esc(me.name)}</b><br><span class="mut">Toernooi <span class="code">${esc(me.code)}</span></span></div></div><div class="row"><span id="net" class="mut">Verbinden…</span><button class="btn sm g" id="snd">${SND.on ? '🔊' : '🔇'}</button><button class="btn sm g" id="leave">Verlaten</button></div></div><div id="main" style="margin-top:10px"></div>`;
  const main = document.getElementById('main'), net = document.getElementById('net');
  document.getElementById('snd').onclick = e => { SND.on = !SND.on; store('sound', SND.on); e.target.textContent = SND.on ? '🔊' : '🔇'; };
  document.getElementById('leave').onclick = () => { if (confirm('Toernooi verlaten?')) studentSetup(); };
  const send = d => { if (C.conn && C.conn.open) C.conn.send(d); };
  main.innerHTML = `<div class="panel"><h2>Verbinden met de docentlaptop…</h2><p class="mut">Lukt dit niet? Controleer de code of gebruik "Test verbinding".</p></div>`;
  function openConn() {
    if (C.closed) return;
    const attempt = ++C.attempt; let won = false, unavailable = 0;
    const tryVia = (peer, label) => {
      if (!peer) return;
      const go = () => {
        if (won || attempt !== C.attempt || C.closed) return;
        const c = peer.connect(APP_PREFIX + me.code, {reliable: true});
        c.on('open', () => { if (won || attempt !== C.attempt || C.closed) { try { c.close(); } catch (e) {} return; } won = true; bind(c, label); });
        c.on('error', () => { if (++unavailable >= C.routes && !won && attempt === C.attempt) fail('Geen toernooi gevonden met code ' + me.code + '. Klopt de code en staat de docentlaptop aan?'); });
      };
      if (peer.open) go(); else peer.on('open', go);
    };
    tryVia(C.peer, 'route 1'); tryVia(C.relay, 'route 2');
    setTimeout(() => { if (!won && attempt === C.attempt) fail('Geen antwoord van de docentlaptop.'); }, 25000);
  }
  function bind(c, label) {
    C.conn = c; C.retries = 0; net.innerHTML = '<span class="ok">● verbonden (' + label + ')</span>';
    c.on('data', onData);
    c.on('close', () => { if (C.closed || C.conn !== c) return; net.innerHTML = '<span class="bad">● verbinding verbroken, opnieuw…</span>'; setTimeout(retry, 2000); });
    send({t: 'hello', pid: C.pid, name: me.name, av: me.av, v: VERSION});
  }
  function retry() { if (C.closed) return; C.retries++; if (C.peer && C.peer.disconnected) try { C.peer.reconnect(); } catch (e) {} openConn(); }
  function fail(msg) {
    if (C.closed) return;
    if (C.status) { net.innerHTML = '<span class="bad">● ' + esc(msg) + ' Opnieuw proberen…</span>'; setTimeout(retry, 3000); return; }
    C.attempt++;
    main.innerHTML = (FRAMED ? FRAME_WARN : '') + `<div class="panel"><h2 class="bad">Verbinden mislukt</h2><p>${esc(msg)}</p><div class="row"><button class="btn" id="again">Opnieuw</button><button class="btn g" id="test">Test verbinding</button><button class="btn g" id="back">Terug</button></div><div class="tests" id="tOut"></div></div>`;
    document.getElementById('again').onclick = () => studentConnect(me);
    document.getElementById('back').onclick = studentSetup;
    document.getElementById('test').onclick = () => connectionTest(document.getElementById('tOut'), me.code);
  }
  C.routes = 0;
  if (!NO_PEERJS && typeof Peer !== 'undefined') { try { C.peer = makePeer(); C.routes++; } catch (e) { C.peer = null; } }
  if (C.peer) { C.peer.on('error', () => {}); C.peer.on('disconnected', () => { if (!C.closed) setTimeout(() => { try { C.peer.reconnect(); } catch (e) {} }, 1500); }); }
  if (RELAY_BROKERS.length) { C.relay = new RelayPeer(); C.routes++; C.relay.on('error', () => {}); }
  if (!C.routes) { fail('Geen verbindingsroute beschikbaar in deze browser.'); return; }
  openConn();

  function onData(d) {
    if (!d || !d.t) return;
    if (d.t === 'ping') { send({t: 'pong', ts: d.ts}); return; }
    if (d.t === 'err') { toast(d.msg, 3500); return; }
    if (d.t === 'me') { C.status = d; if (!d.inDuel) { C.inDuel = false; if (C.dv) { C.dv.destroy(); C.dv = null; } } renderLobby(); return; }
    if (d.t === 'duel') {
      if (!C.dv || C.dv.v && C.dv.v.id !== d.v.id) { if (C.dv) C.dv.destroy(); main.innerHTML = ''; if (C.spec) C.spec.destroy(); C.spec = null; C.dv = new DuelView(main, {mode: 'player', onAnswer: t => send({t: 'ans', text: t}), onSkip: () => send({t: 'skip'})}); }
      C.inDuel = true; d.v.you = d.you; C.dv.update(d.v); return;
    }
    if (d.t === 'spec') { C.specV = d.v; if (!C.inDuel) { const box = document.getElementById('specbox'); if (box) { if (!C.spec || C.spec.v && C.spec.v.id !== d.v.id) { if (C.spec) C.spec.destroy(); box.innerHTML = '<h3>📺 Live: ' + esc(d.v.label || 'duel') + '</h3>'; C.spec = new DuelView(box, {mode: 'spec', sound: false}); } d.v.you = -1; C.spec.update(d.v); } } return; }
    if (d.t === 'nospec') { C.specV = null; if (C.spec) { C.spec.destroy(); C.spec = null; } const box = document.getElementById('specbox'); if (box) box.innerHTML = ''; return; }
    if (d.t === 'champion') { celebrate(d.name, d.av); return; }
  }
  function renderLobby() {
    if (C.inDuel) return;
    const s = C.status; if (C.spec) { C.spec.destroy(); C.spec = null; }
    let body = '';
    const sets = s.settings ? `<p class="mut">Instellingen: ${esc(WEAPONS[s.settings.weapon])} · ${s.settings.secs} s per beurt · ${s.settings.lives} ${s.settings.lives === 1 ? 'leven' : 'levens'}</p>` : '';
    if (s.status === 'active' && (s.round === 1 || s.round === 2)) {
      const hint = s.round === 1 ? 'Speel tegen je <b>buurman of buurvrouw</b>.' : 'Speel tegen degene <b>voor of achter je</b>.';
      if (s.code) body = `<div class="panel" style="text-align:center"><h2>Jouw duelcode</h2><div class="code bigcode">${esc(s.code)}</div><p>Laat je tegenstander deze code invullen bij “Doe mee met een code”.</p><button class="btn g" id="cancel">Annuleren</button></div>`;
      else body = `<div class="panel"><p>${hint}</p><div class="grid2"><div><h3>Maak een duel</h3><button class="btn big" id="create">Maak duel</button></div><div><h3>Doe mee met een code</h3><div class="row"><input id="jc" maxlength="3" inputmode="numeric" class="code" style="width:120px;font-size:28px" placeholder="123"><button class="btn b" id="join">Doe mee</button></div></div></div></div>`;
    } else if (s.status === 'won' || s.status === 'bye') body = `<div class="panel" style="text-align:center"><h2 class="ok">${s.status === 'bye' ? 'Je gaat door (vrijloting)!' : 'Gewonnen! Je gaat door.'}</h2><p>Wacht tot de docent de volgende ronde start.</p></div>`;
    else if (s.status === 'final') body = `<div class="panel" style="text-align:center"><h2 style="color:var(--acc)">👑 Je staat in de finale!</h2><p>Houd deze laptop open. Je duel begint automatisch als je aan de beurt bent. Volg het smartboard.</p></div>`;
    else if (s.status === 'out') body = `<div class="panel" style="text-align:center"><h2>Je bent uitgeschakeld</h2><p>Goed gespeeld! Volg de rest van het toernooi op het smartboard of hieronder.</p></div>`;
    else body = `<div class="panel"><h2>Wachten…</h2><p>Wacht op de docent.</p></div>`;
    main.innerHTML = `<div class="panel"><h2>${esc(s.roundName || '')}</h2>${sets}${s.msg ? '<p class="warn">' + esc(s.msg) + '</p>' : ''}</div>${body}<div id="specbox"></div>`;
    const q = id => document.getElementById(id);
    if (q('create')) q('create').onclick = () => send({t: 'create'});
    if (q('cancel')) q('cancel').onclick = () => send({t: 'cancel'});
    if (q('join')) { const go = () => { const v = q('jc').value.trim(); if (v) send({t: 'join', code: v}); }; q('join').onclick = go; q('jc').onkeydown = e => { if (e.key === 'Enter') go(); }; }
    if (C.specV) onData({t: 'spec', v: C.specV});
  }
}
function celebrate(name, av) {
  const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="panel champ"><img class="pix" src="${avatarURL(av)}"><h1>🏆 ${esc(name)} is de kampioen!</h1><p>Kennistoernooi China 1842–2001</p><button class="btn">Sluiten</button></div>`;
  m.querySelector('button').onclick = () => m.remove(); document.body.appendChild(m); SND.win();
  const cols = ['#f2c230', '#e04545', '#5fbf4a', '#3d7bd9', '#e46aa8', '#fff'];
  for (let i = 0; i < 90; i++) { const c = document.createElement('div'); c.className = 'confetti'; c.style.left = Math.random() * 100 + 'vw'; c.style.background = cols[rnd(cols.length)]; document.body.appendChild(c); c.animate([{transform: 'translateY(0) rotate(0)'}, {transform: `translateY(${window.innerHeight + 40}px) rotate(${rnd(720)}deg)`}], {duration: 2500 + rnd(2500), delay: rnd(1500), easing: 'linear'}).onfinish = () => c.remove(); }
}

/* =================== Docent (host) =================== */
const ROUND_NAMES = {1: 'Ronde 1 – duel tegen je buur', 2: 'Ronde 2 – duel voor/achter je', 3: 'Finale op het smartboard'};
function hostStart() {
  clearScreen();
  const H = {peer: null, code: '', players: new Map(), duels: new Map(), codes: new Map(), round: 1, settings: settingsDefaults(), featured: null, F: null, results: [], tab: 'over', closed: false, boardDV: null};
  window.__H = H;
  CUR = {destroy() { H.closed = true; window.onbeforeunload = null; clearInterval(H.pingT); try { H.peer && H.peer.destroy(); } catch (e) {} try { H.relay && H.relay.destroy(); } catch (e) {} if (H.boardDV) H.boardDV.destroy(); }};
  const genCode = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 4; i++) s += A[rnd(A.length)]; return s; };
  app.innerHTML = `<div class="panel"><h2>Toernooi starten…</h2><p class="mut">Verbinden via route 1 (PeerJS) en route 2 (relay). Dit kan tot 20 seconden duren.</p><p id="netst" class="mut"></p></div>`;
  function openPeer(tries) {
    H.code = store('hostcode') && tries === 0 ? store('hostcode') : genCode();
    H.net = {pj: 'wait', relay: 'wait'};
    const myTry = H.try = tries;
    const onConn = conn => {
      conn.on('data', d => hostData(conn, d));
      conn.on('close', () => { const pl = conn._pid && H.players.get(conn._pid); if (pl && pl.conn === conn) { pl.online = false; refresh(); } });
      conn.on('error', () => {});
    };
    const ready = () => { if (H.try !== myTry || H.closed) return; store('hostcode', H.code); if (!H.ui) hostUI(); else netStatus(); };
    const check = () => { netStatus(); if (!H.ui && H.try === myTry && ['fail', 'slow', 'off'].includes(H.net.pj) && ['fail', 'off'].includes(H.net.relay)) hostFail('Geen van beide verbindingsroutes werkt op dit netwerk: de PeerJS-server reageert niet en de relay-servers zijn niet bereikbaar.'); };
    // Route 1: PeerJS
    if (!NO_PEERJS && typeof Peer !== 'undefined') {
      let p = null; try { p = makePeer(APP_PREFIX + H.code); } catch (e) { H.net.pj = 'fail'; }
      if (p) {
        H.peer = p;
        p.on('open', () => { H.net.pj = 'ok'; ready(); });
        p.on('error', e => {
          if (e.type === 'unavailable-id') {
            if (!H.ui && tries < 5) { try { p.destroy(); } catch (x) {} try { H.relay && H.relay.destroy(); } catch (x) {} openPeer(tries + 1); }
            else { H.net.pj = 'fail'; check(); }
          } else if (['network', 'server-error', 'socket-error', 'browser-incompatible', 'ssl-unavailable'].includes(e.type)) { if (H.net.pj !== 'ok') { H.net.pj = 'fail'; check(); } }
        });
        p.on('disconnected', () => { if (!H.closed) setTimeout(() => { try { p.reconnect(); } catch (x) {} }, 1500); });
        p.on('connection', onConn);
        setTimeout(() => { if (H.net.pj === 'wait' && H.try === myTry) { H.net.pj = 'slow'; check(); } }, 20000);
      }
    } else H.net.pj = 'off';
    // Route 2: relay
    if (RELAY_BROKERS.length) {
      const r = H.relay = new RelayPeer(APP_PREFIX + H.code);
      r.on('open', () => { H.net.relay = 'ok'; ready(); });
      r.on('connection', onConn);
      r.ready.then(n => { if (H.try !== myTry) return; if (!n) H.net.relay = 'fail'; check(); });
    } else H.net.relay = 'off';
    check();
  }
  function netStatus() {
    const el = document.getElementById('netst'); if (!el || !H.net) return;
    const pj = {ok: '✅', wait: '⏳', slow: '⏳ traag', fail: '❌', off: '—'}[H.net.pj];
    const rn = H.relay ? H.relay.brokers.length : 0;
    el.innerHTML = 'Route 1 (PeerJS): ' + pj + ' · Route 2 (relay): ' + (H.net.relay === 'ok' ? '✅ ' + rn + '/' + RELAY_BROKERS.length : ({wait: '⏳', fail: '❌', off: '—'}[H.net.relay] || '❌'));
    const hb = document.getElementById('hNet'); if (hb) hb.innerHTML = el.innerHTML;
  }
  function hostFail(msg) {
    app.innerHTML = (FRAMED ? FRAME_WARN : '') + `<div class="panel"><h2 class="bad">Toernooi starten mislukt</h2><p>${esc(msg)}</p><p>Je kunt nog wel <b>lokaal oefenen</b> op één laptop.</p><div class="row"><button class="btn" id="again">Opnieuw</button><button class="btn g" id="test">Test verbinding</button><button class="btn g" id="back">Terug</button></div><div class="tests" id="tOut"></div></div>`;
    document.getElementById('again').onclick = hostStart; document.getElementById('back').onclick = startScreen;
    document.getElementById('test').onclick = () => connectionTest(document.getElementById('tOut'));
  }
  openPeer(0);
  const send = (p, d) => { if (p && p.conn && p.conn.open) try { p.conn.send(d); } catch (e) {} };
  const online = () => [...H.players.values()].filter(p => p.online);
  function sendMe(p, msg) {
    send(p, {t: 'me', status: p.status, round: H.round, roundName: ROUND_NAMES[H.round], code: p.code || null, inDuel: !!p.duelId, settings: H.settings, msg: msg || ''});
  }
  function hostData(conn, d) {
    if (!d || typeof d !== 'object') return;
    if (d.t === 'ping') { try { conn.send({t: 'pong', ts: d.ts}); } catch (e) {} return; }
    if (d.t === 'hello') {
      const pid = String(d.pid || '').slice(0, 40) || 'x' + rnd(1e9); let name = String(d.name || 'Speler').trim().slice(0, 16) || 'Speler';
      let p = H.players.get(pid);
      if (!p) {
        let base = name, n = 2; while ([...H.players.values()].some(o => o.name.toLowerCase() === name.toLowerCase())) name = base.slice(0, 13) + ' ' + n++;
        p = {pid, name, av: String(d.av || '0-0').slice(0, 8), status: H.round === 3 ? 'out' : 'active', duelId: null, code: null, seen: new Set(), ping: null, joined: Date.now()};
        H.players.set(pid, p);
      } else { p.av = String(d.av || p.av).slice(0, 8); }
      if (p.conn && p.conn !== conn) try { p.conn.close(); } catch (e) {}
      p.conn = conn; conn._pid = pid; p.online = true;
      sendMe(p);
      if (p.duelId && H.duels.get(p.duelId)) { const du = H.duels.get(p.duelId); send(p, {t: 'duel', v: du.view(), you: du.players.findIndex(x => x.pid === pid)}); }
      else if (H.featured && H.duels.get(H.featured)) send(p, {t: 'spec', v: H.duels.get(H.featured).view()});
      if (H.F && H.F.champion) { const c = H.players.get(H.F.champion); if (c) send(p, {t: 'champion', name: c.name, av: c.av}); }
      refresh(); return;
    }
    const p = conn._pid && H.players.get(conn._pid); if (!p || p.kicked) return;
    if (d.t === 'pong') { p.ping = Math.round(now() - d.ts); return; }
    if (d.t === 'create') {
      if (H.round > 2) return send(p, {t: 'err', msg: 'De finale wordt door de docent gestart.'});
      if (p.status !== 'active') return send(p, {t: 'err', msg: 'Je speelt deze ronde niet (meer).'});
      if (p.duelId) return;
      if (!p.code) { let c; do { c = String(100 + rnd(900)); } while (H.codes.has(c)); p.code = c; H.codes.set(c, p.pid); }
      sendMe(p); refresh(); return;
    }
    if (d.t === 'cancel') { if (p.code) { H.codes.delete(p.code); p.code = null; } sendMe(p); refresh(); return; }
    if (d.t === 'join') {
      const c = String(d.code || '').trim(); const oid = H.codes.get(c); const o = oid && H.players.get(oid);
      if (H.round > 2) return send(p, {t: 'err', msg: 'De finale wordt door de docent gestart.'});
      if (p.status !== 'active') return send(p, {t: 'err', msg: 'Je speelt deze ronde niet (meer).'});
      if (!o) return send(p, {t: 'err', msg: 'Code ' + c + ' bestaat niet (meer).'});
      if (o.pid === p.pid) return send(p, {t: 'err', msg: 'Dat is je eigen code. Geef hem aan je tegenstander.'});
      if (o.duelId || o.status !== 'active') return send(p, {t: 'err', msg: 'Die speler is al bezig.'});
      H.codes.delete(c); o.code = null; if (p.code) { H.codes.delete(p.code); p.code = null; }
      startDuel([o, p], 'Ronde ' + H.round, false); return;
    }
    if (d.t === 'ans' || d.t === 'skip') {
      const du = p.duelId && H.duels.get(p.duelId); if (!du) return; const idx = du.players.findIndex(x => x.pid === p.pid);
      if (d.t === 'ans') du.answer(idx, d.text); else du.skip(idx); return;
    }
  }
  let dSeq = 0;
  function startDuel(ps, label, final) {
    const id = 'd' + (++dSeq);
    const du = new Duel({id, label, players: ps.map(p => ({pid: p.pid, name: p.name, av: p.av})), settings: H.settings, seen: ps.map(p => p.seen), final, onChange: duelChanged});
    ps.forEach(p => { p.duelId = id; p.code && H.codes.delete(p.code); p.code = null; });
    H.duels.set(id, du); ACTIVE_DUELS.add(du);
    if (final) H.featured = id;
    du.players.forEach((x, i) => { const p = H.players.get(x.pid); sendMe(p); send(p, {t: 'duel', v: du.view(), you: i}); });
    duelChanged(du, 'start'); refresh(); return du;
  }
  function duelChanged(du, ev) {
    if (!H.duels.has(du.id)) return;
    const v = du.view();
    du.players.forEach((x, i) => send(H.players.get(x.pid), {t: 'duel', v, you: i}));
    if (H.featured === du.id) {
      const inDuel = new Set(du.players.map(x => x.pid));
      online().forEach(p => { if (!inDuel.has(p.pid) && !p.duelId) send(p, {t: 'spec', v}); });
      if (H.boardDV) { v.you = -1; H.boardDV.update(v); }
    }
    if (ev === 'over') setTimeout(() => duelOver(du), 4500);
    if (ev === 'start' || ev === 'over' || ev === 'boom') refresh();
    else refreshSoon();
  }
  function duelOver(du) {
    if (!H.duels.has(du.id)) return;
    const w = H.players.get(du.players[du.winner].pid), l = H.players.get(du.players[1 - du.winner].pid);
    H.results.push({label: du.label, w: w && w.name, l: l && l.name, lives: du.lives.slice()});
    H.duels.delete(du.id);
    [w, l].forEach(p => { if (p) p.duelId = null; });
    if (du.final) finalResult(du, w, l);
    else { if (w && w.status === 'active') w.status = 'won'; if (l && l.status === 'active') l.status = 'out'; }
    [w, l].forEach(p => p && sendMe(p));
    if (H.featured === du.id && !du.final) { H.featured = null; online().forEach(p => !p.duelId && send(p, {t: 'nospec'})); if (H.tab === 'board') { render(); return; } }
    refresh();
  }
  function stopDuel(id) {
    const du = H.duels.get(id); if (!du) return; ACTIVE_DUELS.delete(du); H.duels.delete(id);
    du.players.forEach(x => { const p = H.players.get(x.pid); if (p) { p.duelId = null; sendMe(p, 'Het duel is door de docent gestopt.'); } });
    if (du.final && H.F) { H.F.current = null; }
    if (H.featured === id) { H.featured = null; online().forEach(p => !p.duelId && send(p, {t: 'nospec'})); }
    refresh();
  }
  function feature(id) {
    H.featured = id; const du = H.duels.get(id); if (!du) return;
    const v = du.view(); const inDuel = new Set(du.players.map(x => x.pid));
    online().forEach(p => { if (!inDuel.has(p.pid) && !p.duelId) send(p, {t: 'spec', v}); });
    H.tab = 'board'; render();
  }
  // ---- rondes ----
  function setRound(r) {
    const live = [...H.duels.values()].filter(d => !d.final);
    if (live.length) { alert('Er lopen nog ' + live.length + ' duel(s). Wacht tot ze klaar zijn of stop ze eerst.'); return false; }
    H.codes.clear(); H.players.forEach(p => p.code = null);
    if (r === 2) { const notPlayed = [...H.players.values()].filter(p => p.status === 'active').length; if (notPlayed && !confirm(notPlayed + ' speler(s) hebben nog geen duel gewonnen of verloren. Zij gaan ook door naar ronde 2. Doorgaan?')) return false; H.players.forEach(p => { if (p.status === 'won' || p.status === 'bye') p.status = 'active'; }); }
    H.round = r; H.players.forEach(p => sendMe(p)); refresh(); return true;
  }
  function startFinal() {
    const live = [...H.duels.values()]; if (live.length) { alert('Er lopen nog duels. Wacht tot ze klaar zijn of stop ze.'); return; }
    const q = [...H.players.values()].filter(p => ['active', 'won', 'bye', 'final'].includes(p.status));
    if (q.length < 2) { alert('Er zijn minstens 2 finalisten nodig. Markeer spelers met “Door”.'); return; }
    if (!confirm('Finale starten met ' + q.length + ' spelers (' + (H.settings.finale === 'ko' ? 'knock-out met vrijloting' : 'koning van de heuvel') + ')?')) return;
    H.codes.clear(); H.players.forEach(p => { p.code = null; if (!q.includes(p)) p.status = 'out'; });
    q.forEach(p => p.status = 'final');
    const order = shuffle(q.map(p => p.pid));
    H.F = {mode: H.settings.finale, players: order, current: null, next: null, champion: null, rounds: [], king: null, queue: [], history: []};
    if (H.F.mode === 'koth') { H.F.king = order[0]; H.F.queue = order.slice(1); } else H.F.rounds.push(koRound(order, []));
    H.round = 3; planNext(); H.players.forEach(p => sendMe(p)); H.tab = 'board'; render();
  }
  function koRound(pids, prevByes) {
    const ms = []; let list = pids.slice();
    if (list.length % 2) { const cand = list.filter(p => !prevByes.includes(p)); const b = (cand.length ? cand : list)[rnd((cand.length ? cand : list).length)]; list = list.filter(p => p !== b); ms.push({a: b, b: null, bye: true, winner: b}); }
    for (let i = 0; i < list.length; i += 2) ms.push({a: list[i], b: list[i + 1], winner: null});
    return ms;
  }
  function planNext() {
    const F = H.F; F.next = null;
    if (F.mode === 'koth') { if (!F.queue.length) F.champion = F.king; else F.next = {a: F.king, b: F.queue[0]}; }
    else {
      const R = F.rounds[F.rounds.length - 1]; const open = R.find(m => !m.winner);
      if (open) F.next = open;
      else { const ws = R.map(m => m.winner); if (ws.length === 1) F.champion = ws[0]; else { const byes = F.rounds.flat().filter(m => m.bye).map(m => m.a); F.rounds.push(koRound(ws, byes)); return planNext(); } }
    }
    if (F.champion) { const c = H.players.get(F.champion); if (c) { H.players.forEach(p => send(p, {t: 'champion', name: c.name, av: c.av})); setTimeout(() => celebrate(c.name, c.av), 300); } }
  }
  function startMatch() {
    const F = H.F; if (!F || !F.next || F.current) return;
    const m = F.next, a = H.players.get(m.a), b = H.players.get(m.b);
    let label = 'Finale';
    if (F.mode === 'koth') label = '👑 Koning van de heuvel – uitdager ' + (F.history.length + 1) + ' van ' + (F.players.length - 1);
    else { const n = F.rounds.length, tot = F.rounds[n - 1].filter(x => !x.bye).length; label = '🏆 Knock-out ' + (tot === 1 && F.rounds[n - 1].length === 1 ? '– FINALE' : 'ronde ' + n); }
    F.current = m; m.duelId = startDuel([a, b], label, true).id; render();
  }
  function finalResult(du, w, l) {
    const F = H.F; if (!F) return; const m = F.current; F.current = null; if (!m) return;
    m.winner = w.pid;
    if (F.mode === 'koth') { F.history.push({a: m.a, b: m.b, w: w.pid}); F.queue.shift(); F.king = w.pid; }
    l.status = 'out'; planNext(); render();
  }
  function forceWin(pid) { // docent kent winst toe (bijv. speler offline)
    const F = H.F; if (!F || !F.next || F.current) return; const m = F.next; const w = H.players.get(pid), l = H.players.get(m.a === pid ? m.b : m.a);
    F.current = m; finalResult(null, w, l); if (l) sendMe(l); H.results.push({label: 'Finale (toegekend)', w: w.name, l: l && l.name});
  }
  // ---- UI ----
  let rT = null; function refreshSoon() { if (!rT) rT = setTimeout(() => { rT = null; refresh(); }, 300); }
  function refresh() { if (H.closed || !H.ui) return; if (H.tab === 'over') renderOverview(); else renderBoardSide(); updateCounts(); }
  function hostUI() {
    H.ui = true; window.onbeforeunload = () => 'Het toernooi stopt als je deze pagina sluit.';
    H.pingT = setInterval(() => { online().forEach(p => send(p, {t: 'ping', ts: now()})); netStatus(); }, 4000);
    render();
  }
  function render() {
    if (H.closed) return;
    if (H.boardDV) { H.boardDV.destroy(); H.boardDV = null; }
    document.body.classList.toggle('board', H.tab === 'board');
    app.innerHTML = `<div class="row" style="justify-content:space-between"><div><h1 style="margin:0">Kennistoernooi China 1842–2001</h1><div class="mut">${esc(ROUND_NAMES[H.round])} · <span id="cnt"></span></div><div class="mut" style="font-size:13px" id="netst"></div></div>
      <div style="text-align:right"><div class="mut">Toernooicode</div><div class="code bigcode" style="font-size:52px;line-height:1">${esc(H.code)}</div></div></div>
      <div class="tabs" style="margin-top:8px"><button class="btn ${H.tab === 'over' ? 'y' : 'g'}" id="tOver">Overzicht</button><button class="btn ${H.tab === 'board' ? 'y' : 'g'}" id="tBoard">Smartboard</button>
      <button class="btn g" id="tTest">Test verbinding</button><button class="btn g" id="tQ">✏️ Vragen bewerken</button><button class="btn g" id="tSnd">${SND.on ? '🔊' : '🔇'}</button><button class="btn g" id="tFull">⛶ Volledig scherm</button><button class="btn r" id="tEnd">Stoppen</button></div>
      <div id="hb"></div>${footer()}`;
    const q = id => document.getElementById(id);
    q('tOver').onclick = () => { H.tab = 'over'; render(); };
    q('tBoard').onclick = () => { H.tab = 'board'; render(); };
    q('tTest').onclick = hostTest; q('tQ').onclick = showQuestions;
    q('tSnd').onclick = e => { SND.on = !SND.on; store('sound', SND.on); e.target.textContent = SND.on ? '🔊' : '🔇'; };
    q('tFull').onclick = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); else document.exitFullscreen(); };
    q('tEnd').onclick = () => { if (confirm('Toernooi echt stoppen? Alle spelers raken de verbinding kwijt.')) startScreen(); };
    if (H.tab === 'over') renderOverviewShell(); else renderBoard();
    updateCounts(); netStatus();
  }
  function updateCounts() { const c = document.getElementById('cnt'); if (!c) return; const ps = [...H.players.values()]; c.textContent = ps.filter(p => p.online).length + ' verbonden · ' + ps.filter(p => p.status !== 'out').length + ' nog in het toernooi · ' + H.duels.size + ' duel(s) bezig'; }
  function renderOverviewShell() {
    const hb = document.getElementById('hb');
    hb.innerHTML = `<div class="grid2"><div class="panel"><h2>⚙️ Instellingen</h2>${settingsHtml(H.settings, true)}<p class="mut" style="font-size:14px">Wijzigingen gelden voor nieuwe duels.</p></div>
      <div class="panel"><h2>🏁 Rondes</h2><p><b>Nu:</b> ${esc(ROUND_NAMES[H.round])}</p>
      <ol class="mut" style="padding-left:20px;margin:6px 0 10px"><li>Leerlingen gaan naar het bestand, kiezen <b>Meedoen</b> en vullen code <b class="code" style="letter-spacing:2px">${esc(H.code)}</b> in.</li><li>Eén leerling klikt <b>Maak duel</b>, de buur vult de duelcode in.</li><li>Winnaars gaan door; verliezers kijken mee.</li></ol>
      <div class="row"><button class="btn b" id="r1" ${H.round === 1 ? 'disabled' : ''}>Ronde 1</button><button class="btn b" id="r2" ${H.round === 2 ? 'disabled' : ''}>Start ronde 2</button><button class="btn y" id="rF">Start finale</button></div>
      <p class="mut" style="font-size:14px">Oneven aantal of iemand afwezig? Geef een speler “Door” (vrijloting) of zet hem “Uit”.</p></div></div>
      <div class="panel"><h2>⚔️ Duels</h2><div id="duels"></div></div>
      <div class="panel"><h2>👥 Spelers</h2><div id="players" class="plist"></div></div>
      <div class="panel"><h2>📜 Uitslagen</h2><div id="res"></div></div>`;
    bindChoices(hb, H.settings, () => { store('settings', H.settings); H.players.forEach(p => !p.duelId && sendMe(p)); });
    document.getElementById('r1').onclick = () => { if (confirm('Terug naar ronde 1?')) setRound(1) && render(); };
    document.getElementById('r2').onclick = () => { setRound(2) && render(); };
    document.getElementById('rF').onclick = startFinal;
    renderOverview();
  }
  const ST = {active: ['t-active', 'speelt'], won: ['t-won', 'door ✔'], bye: ['t-bye', 'door (vrijloting)'], out: ['t-out', 'uit'], final: ['t-final', 'finalist']};
  function renderOverview() {
    const dEl = document.getElementById('duels'), pEl = document.getElementById('players'), rEl = document.getElementById('res'); if (!dEl) return;
    const ds = [...H.duels.values()];
    dEl.innerHTML = ds.length ? ds.map(d => `<div class="duelrow"><b>${esc(d.label)}</b> <img class="pix" src="${avatarURL(d.players[0].av)}" style="height:34px"> ${esc(d.players[0].name)} <span class="hearts">${heartsHtml(d.lives[0], d.maxLives)}</span> <b>vs</b> <span class="hearts">${heartsHtml(d.lives[1], d.maxLives)}</span> ${esc(d.players[1].name)} <img class="pix" src="${avatarURL(d.players[1].av)}" style="height:34px">
      <span class="mut">${d.phase === 'over' ? 'klaar' : ''}</span><span style="flex:1"></span><button class="btn sm b" data-f="${d.id}">Toon op bord</button><button class="btn sm r" data-s="${d.id}">Stop</button></div>`).join('') : '<p class="mut">Nog geen duels bezig.</p>';
    dEl.querySelectorAll('[data-f]').forEach(b => b.onclick = () => feature(b.dataset.f));
    dEl.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { if (confirm('Dit duel stoppen (geen winnaar)?')) stopDuel(b.dataset.s); });
    const order = {final: 0, active: 1, won: 2, bye: 3, out: 4};
    const ps = [...H.players.values()].sort((a, b) => order[a.status] - order[b.status] || a.name.localeCompare(b.name));
    pEl.innerHTML = ps.length ? ps.map(p => `<div class="pcard ${p.status === 'out' ? 'out' : ''} ${p.online ? '' : 'off'}"><img class="pix" src="${avatarURL(p.av)}"><div style="flex:1"><div class="nm">${esc(p.name)}</div>
      <div class="st"><span class="tag ${ST[p.status][0]}">${p.duelId ? 'in duel' : (p.code ? 'code ' + p.code : ST[p.status][1])}</span> <span class="mut">${p.online && p.ping != null ? p.ping + ' ms' : ''}</span></div>
      <div class="row" style="gap:4px;margin-top:4px">${H.round < 3 && !p.duelId ? `<button class="btn sm" data-b="${p.pid}">Door</button><button class="btn sm g" data-o="${p.pid}">Uit</button>` : ''}<button class="btn sm r" data-k="${p.pid}" title="Verwijderen">✕</button></div></div></div>`).join('') : '<p class="mut">Nog niemand verbonden. Laat leerlingen code <b>' + esc(H.code) + '</b> invullen.</p>';
    pEl.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const p = H.players.get(b.dataset.b); p.status = p.status === 'out' ? 'active' : 'bye'; if (p.code) { H.codes.delete(p.code); p.code = null; } sendMe(p); refresh(); });
    pEl.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { const p = H.players.get(b.dataset.o); p.status = 'out'; if (p.code) { H.codes.delete(p.code); p.code = null; } sendMe(p); refresh(); });
    pEl.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const p = H.players.get(b.dataset.k); if (!confirm(p.name + ' verwijderen?')) return; if (p.duelId) stopDuel(p.duelId); p.kicked = true; send(p, {t: 'err', msg: 'Je bent door de docent verwijderd.'}); setTimeout(() => { try { p.conn && p.conn.close(); } catch (e) {} }, 300); H.players.delete(p.pid); refresh(); });
    rEl.innerHTML = H.results.length ? '<table>' + H.results.slice().reverse().map(r => `<tr><td>${esc(r.label)}</td><td class="ok">🏆 ${esc(r.w)}</td><td class="mut">versloeg ${esc(r.l)}</td></tr>`).join('') + '</table>' : '<p class="mut">Nog geen uitslagen.</p>';
  }
  function nameOf(pid) { const p = pid && H.players.get(pid); return p ? p.name : '—'; }
  function renderBoard() {
    if (H.boardDV) { H.boardDV.destroy(); H.boardDV = null; }
    const hb = document.getElementById('hb');
    hb.innerHTML = `<div class="boardgrid"><div id="bmain"></div><div class="panel sched" id="bside"></div></div>`;
    const bm = document.getElementById('bmain');
    const du = H.featured && H.duels.get(H.featured);
    if (du) { H.boardDV = new DuelView(bm, {mode: 'spec', big: true}); const v = du.view(); v.you = -1; H.boardDV.update(v); }
    else if (H.F && H.F.champion) { const c = H.players.get(H.F.champion); bm.innerHTML = `<div class="panel champ"><img class="pix" src="${avatarURL(c.av)}"><h1 style="font-size:46px">🏆 ${esc(c.name)}</h1><h2>Kampioen China 1842–2001!</h2></div>`; }
    else bm.innerHTML = `<div class="panel" style="text-align:center;padding:40px"><h1>${H.round === 3 ? 'Finale' : 'Meedoen?'}</h1><p style="font-size:24px">${H.round === 3 ? 'Het volgende duel begint zo.' : 'Open het spel, kies <b>Meedoen</b> en vul in:'}</p><div class="code" style="font-size:110px">${esc(H.code)}</div></div>`;
    renderBoardSide();
  }
  function renderBoardSide() {
    const s = document.getElementById('bside'); if (!s) return;
    // bord opnieuw opbouwen als het getoonde duel wisselt
    const du = H.featured && H.duels.get(H.featured);
    if ((du && (!H.boardDV || !H.boardDV.v || H.boardDV.v.id !== du.id)) || (!du && H.boardDV && H.boardDV.v && H.boardDV.v.phase !== 'over')) { renderBoard(); return; }
    const F = H.F; let html = '';
    if (!F) {
      const ds = [...H.duels.values()];
      html = `<h2>Live duels</h2>${ds.length ? ds.map(d => `<div class="m ${d.id === H.featured ? 'cur' : ''}">${esc(d.players[0].name)} vs ${esc(d.players[1].name)} <button class="btn sm b" data-f="${d.id}">Toon</button></div>`).join('') : '<p class="mut">Geen duels bezig.</p>'}
        <p class="mut">De finale start je via Overzicht → Start finale.</p>`;
    } else {
      html = `<h2>${F.mode === 'koth' ? '👑 Koning van de heuvel' : '🏆 Knock-out'}</h2>`;
      if (F.mode === 'koth') {
        const k = H.players.get(F.king);
        html += `<div class="m cur" style="text-align:center"><div class="mut">Koning</div><img class="pix" src="${avatarURL(k.av)}" style="height:70px"><div><b>👑 ${esc(k.name)}</b></div></div>`;
        html += `<h3>Uitdagers</h3>` + (F.queue.length ? F.queue.map((p, i) => `<div class="m ${i === 0 && F.current ? 'cur' : ''}">${i + 1}. ${esc(nameOf(p))}</div>`).join('') : '<p class="mut">Geen uitdagers meer.</p>');
        if (F.history.length) html += `<h3>Gespeeld</h3>` + F.history.map(h => `<div class="m">${esc(nameOf(h.a))} vs ${esc(nameOf(h.b))} → <span class="w">${esc(nameOf(h.w))}</span></div>`).join('');
      } else {
        F.rounds.forEach((R, ri) => { html += `<h3>Ronde ${ri + 1}</h3>` + R.map(m => m.bye ? `<div class="m">${esc(nameOf(m.a))} – <i>vrijloting</i></div>` : `<div class="m ${F.current === m ? 'cur' : ''}">${esc(nameOf(m.a))} vs ${esc(nameOf(m.b))}${m.winner ? ' → <span class="w">' + esc(nameOf(m.winner)) + '</span>' : ''}</div>`).join(''); });
      }
      if (F.champion) html += `<h2 class="ok">🏆 ${esc(nameOf(F.champion))} wint!</h2>`;
      else if (F.current) { const cd = H.duels.get(F.current.duelId); html += `<p class="mut">Duel bezig…</p>${cd ? `<button class="btn sm r" id="fA">Opgave ${esc(nameOf(F.current.a))}</button> <button class="btn sm r" id="fB">Opgave ${esc(nameOf(F.current.b))}</button>` : ''}`; }
      else if (F.next) {
        const a = H.players.get(F.next.a), b = H.players.get(F.next.b);
        html += `<div class="panel" style="margin-top:10px"><h3>Volgende duel</h3><p><b>${esc(a.name)}</b>${a.online ? '' : ' <span class="bad">(offline)</span>'} vs <b>${esc(b.name)}</b>${b.online ? '' : ' <span class="bad">(offline)</span>'}</p><button class="btn big y" id="fGo">▶ Start duel</button>
        <p class="mut" style="font-size:13px;margin-bottom:0">Speler afwezig? Ken winst toe: <button class="btn sm g" id="fWa">${esc(a.name)}</button> <button class="btn sm g" id="fWb">${esc(b.name)}</button></p></div>`;
      }
    }
    s.innerHTML = html;
    s.querySelectorAll('[data-f]').forEach(b => b.onclick = () => feature(b.dataset.f));
    const q = id => document.getElementById(id);
    if (q('fGo')) q('fGo').onclick = startMatch;
    if (q('fWa')) q('fWa').onclick = () => confirm('Winst toekennen aan ' + nameOf(F.next.a) + '?') && forceWin(F.next.a);
    if (q('fWb')) q('fWb').onclick = () => confirm('Winst toekennen aan ' + nameOf(F.next.b) + '?') && forceWin(F.next.b);
    if (q('fA')) q('fA').onclick = () => { const cd = H.duels.get(F.current.duelId); if (cd && confirm('Opgave registreren?')) cd.forfeit(0); };
    if (q('fB')) q('fB').onclick = () => { const cd = H.duels.get(F.current.duelId); if (cd && confirm('Opgave registreren?')) cd.forfeit(1); };
  }
  function hostTest() {
    const m = document.createElement('div'); m.className = 'modal';
    const ps = [...H.players.values()];
    m.innerHTML = `<div class="panel"><h2>📡 Test verbinding</h2><div class="tests" id="hOut"></div><h3 style="margin-top:14px">Leerlingen</h3>${ps.length ? '<table>' + ps.map(p => `<tr><td>${esc(p.name)}</td><td class="${p.online ? 'ok' : 'bad'}">${p.online ? '● online' : '● offline'}</td><td>${p.online && p.ping != null ? p.ping + ' ms' : ''}</td></tr>`).join('') + '</table>' : '<p class="mut">Nog geen leerlingen verbonden.</p>'}<br><button class="btn" id="cl">Sluiten</button></div>`;
    document.body.appendChild(m); m.querySelector('#cl').onclick = () => m.remove();
    const out = m.querySelector('#hOut');
    const up = (H.peer && H.peer.open && !H.peer.disconnected) || (H.relay && H.relay.brokers.length);
    const l = document.createElement('div'); l.className = up ? 'ok' : 'bad'; l.innerHTML = (up ? '✅ Toernooi ' + esc(H.code) + ' is online.' : '❌ Docentlaptop is de verbinding kwijt (wordt opnieuw geprobeerd).') + '<br><span id="hNet"></span>';
    const tOut = document.createElement('div'); out.appendChild(l); out.appendChild(tOut); netStatus(); connectionTest(tOut, H.code);
  }
}
function showQuestions() {
  let list = QUESTIONS.map(x => Object.assign({}, x, {a: x.a.slice()})); let dirty = false;
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div class="panel" style="max-width:1100px"><div class="row" style="justify-content:space-between"><h2 style="margin:0">✏️ Vragen bewerken (<span id="qn"></span>)</h2>
    <div class="row" style="gap:6px"><button class="btn" id="qSave">💾 Opslaan</button><button class="btn g" id="qClose">Sluiten</button></div></div>
    <p class="mut" style="margin:6px 0">Eerste antwoord = het antwoord dat getoond wordt; extra varianten scheid je met komma's. Kleine spelfouten worden automatisch goed gerekend, jaartallen moeten exact kloppen. Zet <b>____</b> (vier liggende streepjes) in een vraag voor een opvallend invulgat. Wijzigingen worden op <b>deze laptop</b> bewaard en gelden voor alle duels die deze laptop host.</p>
    <div class="row" style="gap:6px;margin-bottom:8px"><button class="btn b sm" id="qAdd">＋ Nieuwe vraag</button><input id="qFind" placeholder="Zoeken…" style="font-size:15px;padding:5px 8px;width:200px"><select id="qCat" style="font-size:15px;padding:5px"><option value="">Alle soorten</option>${Object.entries(CATS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
      <span style="flex:1"></span><button class="btn g sm" id="qExp">⬇ Exporteren</button><button class="btn g sm" id="qImp">⬆ Importeren</button><button class="btn r sm" id="qReset">Standaardlijst herstellen</button><input type="file" id="qFile" accept=".json,application/json" class="hidden"></div>
    <div id="qRows"></div></div>`;
  document.body.appendChild(m);
  const $ = s => m.querySelector(s);
  const ed = 'font-size:15px;padding:5px 7px;border-width:3px;width:100%';
  function rows() {
    $('#qn').textContent = list.length + ' vragen';
    const f = norm($('#qFind').value), c = $('#qCat').value;
    $('#qRows').innerHTML = list.map((q, i) => {
      const show = (!c || q.c === c) && (!f || norm(q.q + ' ' + q.a.join(' ')).includes(f));
      return `<div class="duelrow" data-i="${i}" style="${show ? '' : 'display:none'};align-items:flex-start;gap:6px">
        <div style="width:34px;padding-top:6px" class="mut">${i + 1}</div>
        <select data-k="c" style="font-size:14px;padding:4px;border-width:3px">${Object.entries(CATS).map(([k, v]) => `<option value="${k}" ${q.c === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <div style="flex:3;min-width:220px"><textarea data-k="q" rows="2" style="${ed};font-family:inherit;resize:vertical;background:#111320;color:#fff;border:3px solid var(--edge)">${esc(q.q)}</textarea></div>
        <div style="flex:2;min-width:180px"><input data-k="a" value="${esc(q.a.join(', '))}" style="${ed}" placeholder="goed antwoord, variant, variant">
          <div class="row" style="gap:6px;margin-top:4px"><label style="font-weight:normal;font-size:13px"><input type="checkbox" data-k="m" ${q.m === 'c' ? 'checked' : ''}> ruim nakijken</label><input data-t placeholder="test een antwoord" style="font-size:13px;padding:3px 6px;border-width:3px;width:140px"><span data-r style="font-size:14px"></span></div></div>
        <button class="btn r sm" data-del title="Verwijderen">🗑</button></div>`;
    }).join('');
    $('#qRows').querySelectorAll('.duelrow').forEach(row => {
      const i = +row.dataset.i, q = list[i];
      row.querySelectorAll('[data-k]').forEach(el => el.oninput = el.onchange = () => {
        dirty = true; const k = el.dataset.k;
        if (k === 'a') q.a = el.value.split(',').map(s => s.trim()).filter(Boolean);
        else if (k === 'm') { if (el.checked) q.m = 'c'; else delete q.m; }
        else q[k] = el.value;
      });
      const t = row.querySelector('[data-t]'), r = row.querySelector('[data-r]');
      t.oninput = () => { if (!t.value.trim() || !q.a.length) { r.textContent = ''; return; } const ok = checkAnswer(t.value, q); r.textContent = ok ? '✅ goed' : '❌ fout'; r.className = ok ? 'ok' : 'bad'; };
      row.querySelector('[data-del]').onclick = () => { if (!confirm('Deze vraag verwijderen?\n\n' + q.q)) return; list.splice(i, 1); dirty = true; rows(); };
    });
  }
  rows();
  $('#qFind').oninput = rows; $('#qCat').onchange = rows;
  $('#qAdd').onclick = () => { list.unshift({c: $('#qCat').value || 'G', q: '', a: []}); $('#qFind').value = ''; dirty = true; rows(); const t = $('#qRows textarea'); t && t.focus(); };
  $('#qSave').onclick = () => {
    const clean = list.map(q => ({c: q.c, q: String(q.q || '').trim(), a: q.a.map(s => s.trim()).filter(Boolean), ...(q.m === 'c' ? {m: 'c'} : {})}));
    const bad = clean.findIndex(q => !q.q || !q.a.length);
    if (bad >= 0) { alert('Vraag ' + (bad + 1) + ' mist een vraagtekst of een goed antwoord.'); return; }
    if (clean.length < 10) { alert('Gebruik minstens 10 vragen.'); return; }
    QUESTIONS = clean; list = clean.map(x => Object.assign({}, x, {a: x.a.slice()})); dirty = false;
    try { localStorage.setItem('ktc_questions', JSON.stringify(clean)); toast('Opgeslagen: ' + clean.length + ' vragen'); } catch (e) { toast('Opslaan in deze browser lukt niet; gebruik Exporteren.'); }
    rows();
  };
  $('#qClose').onclick = () => { if (dirty && !confirm('Er zijn niet-opgeslagen wijzigingen. Toch sluiten?')) return; m.remove(); };
  $('#qExp').onclick = () => { const b = new Blob([JSON.stringify(list, null, 1)], {type: 'application/json'}); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'vragen-kennistoernooi-china.json'; document.body.appendChild(a); a.click(); a.remove(); };
  $('#qImp').onclick = () => $('#qFile').click();
  $('#qFile').onchange = () => { const f = $('#qFile').files[0]; if (!f) return; f.text().then(txt => { try { const q = JSON.parse(txt); if (!Array.isArray(q) || !q.every(x => x && typeof x.q === 'string' && Array.isArray(x.a))) throw 0; list = q.map(x => ({c: CATS[x.c] ? x.c : 'G', q: x.q, a: x.a.map(String), ...(x.m === 'c' ? {m: 'c'} : {})})); dirty = true; rows(); toast(list.length + ' vragen geïmporteerd. Klik Opslaan om ze te gebruiken.', 3500); } catch (e) { alert('Dit bestand is geen geldige vragenlijst.'); } }); };
  $('#qReset').onclick = () => { if (!confirm('Alle wijzigingen weggooien en de standaardlijst (' + DEFAULT_QUESTIONS.length + ' vragen) terugzetten?')) return; list = DEFAULT_QUESTIONS.map(x => Object.assign({}, x, {a: x.a.slice()})); dirty = true; rows(); toast('Standaardlijst teruggezet. Klik Opslaan.'); };
}

checkTeacher().then(() => { if (location.hash.includes('host') && IS_TEACHER) hostStart(); else startScreen(); });
