// Twin Worlds — a spot-the-difference campaign.
// 12 scenes · 108 differences · combo timer · hint cooldown · hearts ·
// scene atlas with unlocks · star ratings · achievements · local rivals ·
// a daily-seed challenge. Mouse + keyboard, offline, no assets: every pixel
// is drawn by elements.js / scenes.js at runtime.

import { SCENES, PANEL_W, PANEL_H, drawScene, diffTargets } from './scenes.js';
import { circ, ell, rr, seg, star, heart } from './elements.js';

const W = 1280, H = 720;
const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const PANEL_L = { x: 20, y: 84 }, PANEL_R = { x: 532, y: 84 };
const SIDE = { x: 1044, y: 84, w: 216, h: 470 };
const DIFFS = {
  easy:   { label: 'EASY',   time: 1.45, hearts: 5, hints: 4, mult: 1,   radius: 1.25 },
  normal: { label: 'NORMAL', time: 1.0,  hearts: 3, hints: 3, mult: 1.5, radius: 1.0 },
  hard:   { label: 'HARD',   time: 0.68, hearts: 2, hints: 2, mult: 2.2, radius: 0.82 },
};
const RIVALS = [
  ['MIRA', 6920], ['JUN', 6410], ['PIXEL', 5980], ['NOOR', 5520], ['OTTO', 5010],
];
const ACHIEVEMENTS = [
  ['first', 'First Find', 'Spot any difference'],
  ['combo4', 'Combo x4', 'Chain 4 finds fast'],
  ['flawless', 'Flawless', 'Clear with no mistakes'],
  ['speed', 'Speedster', 'Clear in under 75s'],
  ['hintless', 'Eagle Eye', 'Clear without a hint'],
  ['half', 'Halfway', 'Clear 6 scenes'],
  ['daily', 'Daily Done', 'Finish a daily seed'],
  ['all', 'Collector', 'Clear all 12 scenes'],
];

// ---------- persistent campaign ----------
const SAVE_KEY = 'twin-worlds-v1';
let save = { unlocked: 1, stars: {}, best: {}, achievements: [] };
try {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw) save = { ...save, ...JSON.parse(raw) };
} catch { /* private mode: play session-only */ }
function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* ignore */ }
}

// ---------- daily seed ----------
const now = new Date();
const dailySeed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
const dailyScene = dailySeed % SCENES.length;

// ---------- game state ----------
const S = {
  mode: 'play',            // play | atlas | help | complete | over
  scene: 0, difficulty: 'normal', daily: false,
  found: new Set(), score: 0, combo: 0, maxCombo: 0, comboT: 0,
  timeLeft: 0, timeTotal: 0, elapsed: 0,
  hearts: 3, heartsMax: 3, mistakes: 0, clicks: 0,
  hints: 3, hintsUsed: 0, hintCd: 0, hintMark: null,
  toast: null, particles: [], wrongMarks: [], shake: 0,
  hover: null, muted: false, shot: null, t: 0, lastFindAt: -99,
  result: null,
};
let buttons = [];
const thumbs = new Map();

function scene() { return SCENES[S.scene]; }
function targets() { return diffTargets(scene()); }
function remaining() { return scene().diffs.length - S.found.size; }
function clearedCount() { return Object.keys(save.stars).length; }
function totalStars() { return Object.values(save.stars).reduce((a, b) => a + b, 0); }

function startScene(index, opts = {}) {
  S.scene = Math.max(0, Math.min(SCENES.length - 1, index));
  const d = DIFFS[S.difficulty];
  S.mode = 'play';
  S.daily = !!opts.daily;
  S.found = new Set();
  S.score = 0; S.combo = 0; S.maxCombo = 0; S.comboT = 0;
  S.timeTotal = Math.round(scene().time * d.time);
  S.timeLeft = S.timeTotal; S.elapsed = 0;
  S.hearts = S.heartsMax = d.hearts;
  S.mistakes = 0; S.clicks = 0;
  S.hints = d.hints; S.hintsUsed = 0; S.hintCd = 0; S.hintMark = null;
  S.toast = null; S.particles = []; S.wrongMarks = []; S.result = null;
  S.lastFindAt = -99;
  announce(`${scene().name}. Find ${scene().diffs.length} differences.`);
}

function announce(msg) { if (statusEl) statusEl.textContent = msg; }

function unlock(id) {
  if (!save.achievements.includes(id)) {
    save.achievements.push(id); persist();
    const a = ACHIEVEMENTS.find((x) => x[0] === id);
    if (a) S.toast = { text: `ACHIEVEMENT · ${a[1]}`, sub: a[2], until: S.t + 3.2, color: '#ffd166' };
  }
}

// ---------- sound (WebAudio, no assets) ----------
let audio = null;
function beep(freq, dur = 0.12, type = 'sine', gain = 0.06, slide = 0) {
  if (S.muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), gn = audio.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), audio.currentTime + dur);
    gn.gain.setValueAtTime(gain, audio.currentTime);
    gn.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    o.connect(gn).connect(audio.destination);
    o.start(); o.stop(audio.currentTime + dur);
  } catch { /* audio unavailable */ }
}
const sfx = {
  find: (combo) => { beep(660 + combo * 70, 0.14, 'sine', 0.07); beep(990 + combo * 70, 0.18, 'triangle', 0.05); },
  wrong: () => beep(180, 0.22, 'sawtooth', 0.045, -70),
  hint: () => beep(880, 0.2, 'triangle', 0.05, 320),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.24, 'triangle', 0.07), i * 110)),
  lose: () => [392, 330, 262].forEach((f, i) => setTimeout(() => beep(f, 0.26, 'triangle', 0.06), i * 140)),
  click: () => beep(520, 0.06, 'sine', 0.03),
};

// ---------- gameplay ----------
function panelAt(x, y) {
  for (const [side, p] of [['left', PANEL_L], ['right', PANEL_R]]) {
    if (x >= p.x && x < p.x + PANEL_W && y >= p.y && y < p.y + PANEL_H)
      return { side, px: x - p.x, py: y - p.y };
  }
  return null;
}

function burst(px, py, color) {
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2, sp = 46 + (i % 5) * 22;
    S.particles.push({
      x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 26,
      life: 0.75, max: 0.75, color, r: 2 + (i % 3),
    });
  }
}

function clickPanel(hit) {
  if (S.mode !== 'play') return;
  S.clicks++;
  const d = DIFFS[S.difficulty];
  let best = null, bestDist = 1e9;
  for (const t of targets()) {
    if (S.found.has(t.i)) continue;
    for (const p of t.points) {
      const dist = Math.hypot(hit.px - p.x, hit.py - p.y);
      if (dist < t.r * d.radius && dist < bestDist) { best = t; bestDist = dist; }
    }
  }
  if (best) {
    S.found.add(best.i);
    const chained = S.t - S.lastFindAt <= 8;
    S.combo = chained ? S.combo + 1 : 1;
    S.maxCombo = Math.max(S.maxCombo, S.combo);
    S.comboT = 8; S.lastFindAt = S.t;
    const gained = Math.round(100 * S.combo * d.mult);
    S.score += gained;
    if (S.hintMark && S.hintMark.i === best.i) S.hintMark = null;
    for (const p of [PANEL_L, PANEL_R])
      burst(p.x + best.points[0].x, p.y + best.points[0].y, '#ffd166');
    S.toast = {
      text: `+${gained}${S.combo > 1 ? `  COMBO x${S.combo}` : ''}`,
      sub: remaining() ? `${remaining()} difference${remaining() === 1 ? '' : 's'} to go` : 'Scene complete!',
      until: S.t + 1.9, color: '#06d6a0',
    };
    sfx.find(S.combo);
    unlock('first');
    if (S.combo >= 4) unlock('combo4');
    announce(`Found. ${remaining()} remaining.`);
    if (remaining() === 0) completeScene();
  } else {
    S.mistakes++;
    S.combo = 0; S.comboT = 0;
    S.hearts = Math.max(0, S.hearts - 1);
    S.timeLeft = Math.max(0, S.timeLeft - 5);
    S.score = Math.max(0, S.score - 50);
    S.shake = 0.32;
    S.wrongMarks.push({ x: hit.px, y: hit.py, side: hit.side, until: S.t + 0.9 });
    S.toast = { text: 'NOT A DIFFERENCE', sub: '-5s · -50 pts · one heart', until: S.t + 1.6, color: '#ef476f' };
    sfx.wrong();
    announce(`Wrong. ${S.hearts} hearts left.`);
    if (S.hearts <= 0 || S.timeLeft <= 0) gameOver();
  }
}

function useHint() {
  if (S.mode !== 'play' || S.hints <= 0 || S.hintCd > 0) return;
  const open = targets().filter((t) => !S.found.has(t.i));
  if (!open.length) return;
  const pick = open[(Math.random() * open.length) | 0];
  S.hints--; S.hintsUsed++; S.hintCd = 15;
  S.hintMark = { i: pick.i, x: pick.points[0].x, y: pick.points[0].y, until: S.t + 3 };
  S.score = Math.max(0, S.score - 150);
  S.toast = { text: 'HINT REVEALED', sub: '-150 pts · next hint in 15s', until: S.t + 1.8, color: '#4cc9f0' };
  sfx.hint();
}

function rating() {
  const acc = S.clicks ? (S.clicks - S.mistakes) / S.clicks : 1;
  const par = S.timeTotal * 0.55;
  let pts = acc * 55 + Math.max(0, Math.min(30, (1 - S.elapsed / (par * 2)) * 30))
    + (S.mistakes === 0 ? 10 : 0) + (S.hintsUsed === 0 ? 5 : 0);
  if (pts >= 86) return { grade: 'S', stars: 3, acc };
  if (pts >= 68) return { grade: 'A', stars: 3, acc };
  if (pts >= 48) return { grade: 'B', stars: 2, acc };
  return { grade: 'C', stars: 1, acc };
}

function completeScene() {
  const timeBonus = Math.round(S.timeLeft) * 5;
  S.score += timeBonus;
  const r = rating();
  S.result = { ...r, timeBonus, finalScore: S.score };
  const id = scene().id;
  save.stars[id] = Math.max(save.stars[id] || 0, r.stars);
  save.best[id] = Math.max(save.best[id] || 0, S.score);
  save.unlocked = Math.max(save.unlocked, Math.min(SCENES.length, S.scene + 2));
  persist();
  if (S.mistakes === 0) unlock('flawless');
  if (S.elapsed < 75) unlock('speed');
  if (S.hintsUsed === 0) unlock('hintless');
  if (clearedCount() >= 6) unlock('half');
  if (clearedCount() >= 12) unlock('all');
  if (S.daily) unlock('daily');
  S.mode = 'complete';
  sfx.win();
  announce(`Scene complete. Rating ${r.grade}, score ${S.score}.`);
}

function gameOver() {
  S.mode = 'over';
  S.result = { finalScore: S.score };
  sfx.lose();
  announce('Out of time or hearts. Try again.');
}

// ---------- drawing helpers ----------
function text(str, x, y, size, color = '#ffffff', align = 'left', weight = 700) {
  g.font = `${weight} ${size}px "Segoe UI", system-ui, Arial, sans-serif`;
  g.textAlign = align; g.textBaseline = 'middle';
  g.fillStyle = color; g.fillText(str, x, y);
}
function card(x, y, w, h, fill = '#ffffff14', stroke = '#ffffff26') {
  rr(g, x, y, w, h, 12, fill);
  g.beginPath(); g.roundRect(x, y, w, h, 12);
  g.lineWidth = 1; g.strokeStyle = stroke; g.stroke();
}
function bar(x, y, w, h, frac, color, bg = '#ffffff22') {
  rr(g, x, y, w, h, h / 2, bg);
  if (frac > 0) rr(g, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2, color);
}
function chip(x, y, label, color) {
  g.font = '800 11px "Segoe UI", system-ui, Arial, sans-serif';
  const w = g.measureText(label).width + 18;
  rr(g, x, y, w, 22, 11, color);
  text(label, x + w / 2, y + 11.5, 11, '#16122e', 'center', 800);
  return w;
}
function button(x, y, w, h, label, action, opts = {}) {
  const hover = S.hover && S.hover.x >= x && S.hover.x < x + w && S.hover.y >= y && S.hover.y < y + h;
  const fill = opts.disabled ? '#ffffff14' : opts.primary ? (hover ? '#ffd166' : '#ffb703')
    : hover ? '#ffffff30' : '#ffffff1c';
  rr(g, x, y, w, h, opts.r ?? 10, fill);
  g.beginPath(); g.roundRect(x, y, w, h, opts.r ?? 10);
  g.lineWidth = 1; g.strokeStyle = opts.primary ? '#ffd166' : '#ffffff33'; g.stroke();
  text(label, x + w / 2, y + h / 2 + 0.5, opts.size ?? 13,
       opts.disabled ? '#ffffff66' : opts.primary ? '#16122e' : '#ffffff', 'center', 800);
  if (!opts.disabled) buttons.push({ x, y, w, h, action });
  return hover;
}
function fmtTime(sec) {
  sec = Math.max(0, Math.ceil(sec));
  return `${String((sec / 60) | 0).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}
function thumb(index) {
  if (!thumbs.has(index)) {
    const c = document.createElement('canvas');
    c.width = PANEL_W; c.height = PANEL_H;
    drawScene(c.getContext('2d'), SCENES[index], 'left', 1.6);
    thumbs.set(index, c);
  }
  return thumbs.get(index);
}

// ---------- frame sections ----------
function drawBackground() {
  const grad = g.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#1d1748'); grad.addColorStop(0.55, '#241a5e'); grad.addColorStop(1, '#150f38');
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  // faint twin-ring motif
  g.save(); g.globalAlpha = 0.1; g.lineWidth = 26;
  g.strokeStyle = '#4cc9f0'; g.beginPath(); g.arc(1150, 60, 150, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = '#f72585'; g.beginPath(); g.arc(90, 700, 170, 0, Math.PI * 2); g.stroke();
  g.restore();
}

function drawHeader() {
  // logo: two overlapping rings, one gold one pink
  g.lineWidth = 5;
  g.strokeStyle = '#ffd166'; g.beginPath(); g.arc(38, 36, 15, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = '#f72585'; g.beginPath(); g.arc(58, 36, 15, 0, Math.PI * 2); g.stroke();
  circ(g, 48, 36, 4, '#ffffff');
  text('TWIN WORLDS', 86, 27, 25, '#ffffff', 'left', 900);
  text('12 SCENES · 108 DIFFERENCES · COMBO TIMER', 87, 51, 11, '#b9b3e8', 'left', 700);

  // centre: current scene
  const cx = 526;
  text(`LEVEL ${S.scene + 1} / 12`, cx, 20, 11, '#ffd166', 'center', 800);
  text(scene().name.toUpperCase(), cx, 41, 21, '#ffffff', 'center', 900);
  text(scene().sub, cx, 60, 11.5, '#b9b3e8', 'center', 600);

  // right: difficulty + daily seed + sound
  chip(1044, 14, DIFFS[S.difficulty].label + (S.daily ? ' · DAILY' : ''), S.daily ? '#06d6a0' : '#ffd166');
  text(`SEED #${dailySeed}`, 1044, 52, 11, '#b9b3e8', 'left', 700);
  button(1162, 12, 44, 30, S.muted ? 'MUTE' : 'SOUND', () => { S.muted = !S.muted; }, { size: 10 });
  button(1212, 12, 48, 30, 'ATLAS', () => { S.mode = 'atlas'; sfx.click(); }, { size: 11 });
  // campaign stars under the buttons
  for (let i = 0; i < 3; i++)
    star(g, 1174 + i * 26, 58, 9, i < Math.round(totalStars() / 12) ? '#ffd166' : '#ffffff33');
  text(`${totalStars()}/36`, 1256, 58, 11, '#ffd166', 'right', 800);
}

function drawPanel(p, side, label) {
  const shakeX = S.shake > 0 ? Math.sin(S.t * 70) * 5 * S.shake : 0;
  g.save();
  g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 22; g.shadowOffsetY = 8;
  rr(g, p.x + shakeX, p.y, PANEL_W, PANEL_H, 14, '#000000');
  g.restore();
  g.save();
  g.beginPath(); g.roundRect(p.x + shakeX, p.y, PANEL_W, PANEL_H, 14); g.clip();
  g.translate(p.x + shakeX, p.y);
  drawScene(g, scene(), side, S.t);
  // found markers on both twins
  for (const t of targets()) {
    if (!S.found.has(t.i)) continue;
    for (const pt of t.points) {
      g.beginPath(); g.arc(pt.x, pt.y, 30, 0, Math.PI * 2);
      g.lineWidth = 4; g.strokeStyle = '#06d6a0'; g.stroke();
      g.beginPath(); g.arc(pt.x, pt.y, 35, 0, Math.PI * 2);
      g.lineWidth = 2; g.strokeStyle = '#ffffffcc'; g.stroke();
      circ(g, pt.x + 24, pt.y - 24, 11, '#06d6a0');
      seg(g, pt.x + 18, pt.y - 24, pt.x + 22.5, pt.y - 19.5, 3, '#ffffff');
      seg(g, pt.x + 22.5, pt.y - 19.5, pt.x + 30, pt.y - 29, 3, '#ffffff');
    }
  }
  // hint pulse
  if (S.hintMark && S.t < S.hintMark.until) {
    const r = 34 + Math.sin(S.t * 7) * 7;
    g.beginPath(); g.arc(S.hintMark.x, S.hintMark.y, r, 0, Math.PI * 2);
    g.lineWidth = 4; g.strokeStyle = '#4cc9f0'; g.stroke();
    g.beginPath(); g.arc(S.hintMark.x, S.hintMark.y, r + 9, 0, Math.PI * 2);
    g.lineWidth = 2; g.strokeStyle = '#4cc9f088'; g.stroke();
  }
  // wrong marks
  for (const m of S.wrongMarks) {
    if (m.side !== side) continue;
    const a = Math.max(0, m.until - S.t);
    g.save(); g.globalAlpha = Math.min(1, a * 1.6);
    circ(g, m.x, m.y, 24, '#ef476f33');
    seg(g, m.x - 11, m.y - 11, m.x + 11, m.y + 11, 5, '#ef476f');
    seg(g, m.x + 11, m.y - 11, m.x - 11, m.y + 11, 5, '#ef476f');
    g.restore();
  }
  g.restore();
  // frame + label chip
  g.beginPath(); g.roundRect(p.x + shakeX, p.y, PANEL_W, PANEL_H, 14);
  g.lineWidth = 2; g.strokeStyle = side === 'left' ? '#ffd16688' : '#f7258588'; g.stroke();
  chip(p.x + 12, p.y + 12, label, side === 'left' ? '#ffd166' : '#f72585');
  if (side === 'right')
    chip(p.x + PANEL_W - 92, p.y + 12, `${remaining()} LEFT`, remaining() ? '#ffffff' : '#06d6a0');
}

function drawSidebar() {
  const { x, y, w } = SIDE;
  let cy = y;
  const gap = 6;
  // 1 · differences counter with pips
  card(x, cy, w, 58);
  text('DIFFERENCES', x + 14, cy + 13, 11, '#b9b3e8', 'left', 800);
  text(`${S.found.size}`, x + 14, cy + 35, 25, '#ffffff', 'left', 900);
  text(`/ ${scene().diffs.length} found`, x + 48, cy + 37, 13, '#b9b3e8', 'left', 700);
  text(`${remaining()} left`, x + w - 14, cy + 35, 13, remaining() ? '#ffd166' : '#06d6a0', 'right', 800);
  for (let i = 0; i < scene().diffs.length; i++)
    circ(g, x + 20 + i * 21, cy + 50, 5, i < S.found.size ? '#06d6a0' : '#ffffff2e');
  cy += 58 + gap;
  // 2 · timer
  card(x, cy, w, 48);
  text('TIME LEFT', x + 14, cy + 14, 11, '#b9b3e8', 'left', 800);
  const urgent = S.timeLeft < 20 && S.mode === 'play';
  text(fmtTime(S.timeLeft), x + w - 14, cy + 18, 22, urgent ? '#ef476f' : '#ffffff', 'right', 900);
  bar(x + 14, cy + 34, w - 28, 8, S.timeLeft / S.timeTotal, urgent ? '#ef476f' : '#4cc9f0');
  cy += 48 + gap;
  // 3 · score + combo
  card(x, cy, w, 58);
  text('SCORE', x + 14, cy + 13, 11, '#b9b3e8', 'left', 800);
  text(S.score.toLocaleString('en-US'), x + 14, cy + 33, 23, '#ffd166', 'left', 900);
  if (S.combo > 1) {
    chip(x + w - 86, cy + 7, `COMBO x${S.combo}`, '#fb8500');
    bar(x + w - 86, cy + 33, 72, 7, S.comboT / 8, '#fb8500');
  } else {
    text('combo idle', x + w - 14, cy + 19, 11, '#ffffff66', 'right', 700);
  }
  text(`best ${Math.max(save.best[scene().id] || 0, S.score).toLocaleString('en-US')}`, x + 14, cy + 50, 11, '#b9b3e8', 'left', 700);
  text(`max combo x${Math.max(1, S.maxCombo)}`, x + w - 14, cy + 50, 11, '#b9b3e8', 'right', 700);
  cy += 58 + gap;
  // 4 · hearts + accuracy
  card(x, cy, w, 44);
  text('HEARTS', x + 14, cy + 13, 11, '#b9b3e8', 'left', 800);
  for (let i = 0; i < S.heartsMax; i++)
    heart(g, x + 30 + i * 30, cy + 31, 10, i < S.hearts ? '#ef476f' : '#ffffff2e');
  const acc = S.clicks ? Math.round(((S.clicks - S.mistakes) / S.clicks) * 100) : 100;
  text(`${acc}%`, x + w - 14, cy + 20, 19, '#ffffff', 'right', 900);
  text('accuracy', x + w - 14, cy + 36, 10, '#b9b3e8', 'right', 700);
  cy += 44 + gap;
  // 5 · hint with cooldown
  const hintReady = S.hints > 0 && S.hintCd <= 0 && S.mode === 'play';
  button(x, cy, w, 44,
    S.hints <= 0 ? 'NO HINTS LEFT' : S.hintCd > 0 ? `HINT IN ${Math.ceil(S.hintCd)}s` : `HINT  (${S.hints} left)`,
    useHint, { primary: hintReady, disabled: !hintReady, size: 15 });
  if (S.hintCd > 0) bar(x + 14, cy + 36, w - 28, 5, 1 - S.hintCd / 15, '#16122e88', '#ffffff33');
  cy += 44 + gap;
  // 6 · campaign progress
  card(x, cy, w, 50);
  text('CAMPAIGN', x + 14, cy + 14, 11, '#b9b3e8', 'left', 800);
  text(`${clearedCount()}/12 scenes`, x + w - 14, cy + 14, 11, '#ffffff', 'right', 800);
  bar(x + 14, cy + 27, w - 28, 8, clearedCount() / 12, '#06d6a0');
  text(`${totalStars()} stars · ${save.achievements.length}/${ACHIEVEMENTS.length} badges`,
       x + 14, cy + 42, 10.5, '#b9b3e8', 'left', 700);
  cy += 50 + gap;
  // 7 · achievements row
  card(x, cy, w, 44);
  text('BADGES', x + 14, cy + 13, 11, '#b9b3e8', 'left', 800);
  ACHIEVEMENTS.forEach(([id], i) => {
    const bx = x + 22 + i * 25, by = cy + 31, on = save.achievements.includes(id);
    circ(g, bx, by, 10, on ? '#ffd166' : '#ffffff1c');
    star(g, bx, by, 6, on ? '#16122e' : '#ffffff44');
  });
  cy += 44 + gap;
  // 8 · local rivals leaderboard (top window, always including YOU)
  const lh = SIDE.y + SIDE.h - cy;
  card(x, cy, w, lh);
  text('LOCAL RIVALS', x + 14, cy + 14, 11, '#b9b3e8', 'left', 800);
  const sorted = [...RIVALS, ['YOU', S.score]].sort((a, b) => b[1] - a[1])
    .map(([name, pts], i) => [name, pts, i + 1]);
  const youAt = sorted.findIndex(([n]) => n === 'YOU');
  const rows = youAt < 4 ? sorted.slice(0, 4) : [...sorted.slice(0, 3), sorted[youAt]];
  rows.forEach(([name, pts, rank], i) => {
    const ry = cy + 30 + i * 14;
    if (ry > cy + lh - 8) return;
    const you = name === 'YOU';
    if (you) rr(g, x + 8, ry - 8, w - 16, 16, 8, '#ffd16633');
    text(`${rank}. ${name}`, x + 14, ry, 11.5, you ? '#ffd166' : '#e6e2ff', 'left', you ? 900 : 700);
    text(pts.toLocaleString('en-US'), x + w - 14, ry, 11.5, you ? '#ffd166' : '#b9b3e8', 'right', 800);
  });
}

function drawBottom() {
  const y = 566;
  card(20, y, 1012, 138);
  text('SCENE ATLAS', 38, y + 20, 12, '#ffd166', 'left', 900);
  text('clear a scene to unlock the next · click a card to play it', 150, y + 20, 11.5, '#b9b3e8', 'left', 600);
  text(`${clearedCount()} / 12 cleared`, 1014, y + 20, 11.5, '#ffffff', 'right', 800);
  SCENES.forEach((sc, i) => {
    const cx = 36 + i * 81.5, cw = 74, chh = 88, cyy = y + 36;
    const locked = i + 1 > save.unlocked;
    const current = i === S.scene;
    g.save();
    g.beginPath(); g.roundRect(cx, cyy, cw, chh, 9); g.clip();
    if (locked) {
      g.fillStyle = '#2a2456'; g.fillRect(cx, cyy, cw, chh);
    } else {
      g.drawImage(thumb(i), cx, cyy - 8, cw, cw * (PANEL_H / PANEL_W));
      const shade = g.createLinearGradient(0, cyy + chh - 34, 0, cyy + chh);
      shade.addColorStop(0, '#00000000'); shade.addColorStop(1, '#000000b8');
      g.fillStyle = shade; g.fillRect(cx, cyy, cw, chh);
    }
    g.restore();
    g.beginPath(); g.roundRect(cx, cyy, cw, chh, 9);
    g.lineWidth = current ? 3 : 1;
    g.strokeStyle = current ? '#ffd166' : '#ffffff33'; g.stroke();
    if (locked) {
      circ(g, cx + cw / 2, cyy + 34, 13, '#ffffff22');
      rr(g, cx + cw / 2 - 8, cyy + 32, 16, 13, 3, '#b9b3e8');
      g.beginPath(); g.arc(cx + cw / 2, cyy + 32, 7, Math.PI, 0);
      g.lineWidth = 3.5; g.strokeStyle = '#b9b3e8'; g.stroke();
      text(`${i + 1}`, cx + cw / 2, cyy + 66, 13, '#b9b3e8', 'center', 900);
    } else {
      text(`${i + 1}`, cx + 12, cyy + 14, 13, '#ffffff', 'center', 900);
      const st = save.stars[sc.id] || 0;
      for (let k = 0; k < 3; k++)
        star(g, cx + cw / 2 - 16 + k * 16, cyy + chh - 13, 7, k < st ? '#ffd166' : '#ffffff55');
      if (i === dailyScene) chip(cx + cw - 44, cyy + 6, 'DAILY', '#06d6a0');
      buttons.push({ x: cx, y: cyy, w: cw, h: chh, action: () => { startScene(i); sfx.click(); } });
    }
  });

  // right column: difficulty + daily + help
  const x = SIDE.x, w = SIDE.w;
  card(x, y, w, 138);
  text('DIFFICULTY', x + 14, y + 20, 11, '#b9b3e8', 'left', 800);
  ['easy', 'normal', 'hard'].forEach((key, i) => {
    const bx = x + 12 + i * 66;
    button(bx, y + 32, 62, 30, DIFFS[key].label,
      () => { S.difficulty = key; startScene(S.scene, { daily: S.daily }); sfx.click(); },
      { primary: S.difficulty === key, size: 10.5 });
  });
  button(x + 12, y + 70, w - 24, 32, `DAILY CHALLENGE · ${SCENES[dailyScene].name}`,
    () => { startScene(dailyScene, { daily: true }); sfx.click(); },
    { primary: S.daily, size: 11 });
  button(x + 12, y + 108, 92, 22, 'HOW TO PLAY', () => { S.mode = 'help'; sfx.click(); }, { size: 10 });
  button(x + 112, y + 108, 92, 22, 'RESTART (R)', () => { startScene(S.scene, { daily: S.daily }); sfx.click(); }, { size: 10 });
}

function drawToast() {
  if (!S.toast || S.t > S.toast.until) return;
  const a = Math.min(1, (S.toast.until - S.t) * 2.2);
  g.save(); g.globalAlpha = a;
  const cx = 526, cy = 128;
  g.font = '900 26px "Segoe UI", system-ui, Arial, sans-serif';
  const w = Math.max(g.measureText(S.toast.text).width, 190) + 56;
  rr(g, cx - w / 2, cy - 30, w, 62, 16, '#16122ee6');
  g.beginPath(); g.roundRect(cx - w / 2, cy - 30, w, 62, 16);
  g.lineWidth = 2; g.strokeStyle = S.toast.color; g.stroke();
  text(S.toast.text, cx, cy - 8, 25, S.toast.color, 'center', 900);
  text(S.toast.sub, cx, cy + 17, 12.5, '#e6e2ff', 'center', 700);
  g.restore();
}

function drawParticles(dt) {
  S.particles = S.particles.filter((p) => p.life > 0);
  for (const p of S.particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 130 * dt;
    g.save(); g.globalAlpha = Math.max(0, p.life / p.max);
    star(g, p.x, p.y, p.r + 2, p.color);
    g.restore();
  }
}

function drawHover() {
  if (!S.hover || S.mode !== 'play') return;
  const hit = panelAt(S.hover.x, S.hover.y);
  if (!hit) return;
  // magnifier ring on the hovered panel, ghost ring on its twin
  for (const p of [PANEL_L, PANEL_R]) {
    const mine = (hit.side === 'left') === (p === PANEL_L);
    g.beginPath(); g.arc(p.x + hit.px, p.y + hit.py, 26, 0, Math.PI * 2);
    g.lineWidth = mine ? 3 : 2;
    g.strokeStyle = mine ? '#ffffff' : '#ffffff66'; g.stroke();
    if (mine) {
      seg(g, p.x + hit.px + 18, p.y + hit.py + 18, p.x + hit.px + 34, p.y + hit.py + 34, 6, '#ffffff');
      circ(g, p.x + hit.px, p.y + hit.py, 2.5, '#ffffff');
    }
  }
}

// ---------- overlays ----------
function dim() { g.fillStyle = 'rgba(10,7,32,.72)'; g.fillRect(0, 0, W, H); }

function drawComplete() {
  dim();
  const x = 330, y = 92, w = 620, h = 536;
  card(x, y, w, h, '#241a5ef2', '#ffd16666');
  const r = S.result;
  text('SCENE COMPLETE', x + w / 2, y + 42, 15, '#06d6a0', 'center', 900);
  text(scene().name, x + w / 2, y + 76, 34, '#ffffff', 'center', 900);
  // grade medallion
  circ(g, x + 130, y + 176, 62, '#ffd166');
  circ(g, x + 130, y + 176, 52, '#ffb703');
  text(r.grade, x + 130, y + 178, 64, '#16122e', 'center', 900);
  text('RATING', x + 130, y + 256, 12, '#b9b3e8', 'center', 800);
  for (let i = 0; i < 3; i++)
    star(g, x + 88 + i * 42, y + 292, 17, i < r.stars ? '#ffd166' : '#ffffff2e');
  // stats grid
  const stats = [
    ['FINAL SCORE', r.finalScore.toLocaleString('en-US')],
    ['TIME BONUS', `+${r.timeBonus.toLocaleString('en-US')}`],
    ['CLEAR TIME', fmtTime(S.elapsed)],
    ['ACCURACY', `${Math.round(r.acc * 100)}%`],
    ['MAX COMBO', `x${Math.max(1, S.maxCombo)}`],
    ['MISTAKES / HINTS', `${S.mistakes} / ${S.hintsUsed}`],
  ];
  stats.forEach(([label, value], i) => {
    const sx = x + 250 + (i % 2) * 178, sy = y + 128 + ((i / 2) | 0) * 72;
    card(sx, sy, 164, 60, '#ffffff10');
    text(label, sx + 14, sy + 17, 10.5, '#b9b3e8', 'left', 800);
    text(value, sx + 14, sy + 41, 23, '#ffffff', 'left', 900);
  });
  // rivals with your new score slotted in
  text('LOCAL RIVALS', x + 250, y + 352, 11, '#b9b3e8', 'left', 800);
  const rows = [...RIVALS, ['YOU', r.finalScore]].sort((a, b) => b[1] - a[1]).slice(0, 5);
  rows.forEach(([name, pts], i) => {
    const ry = y + 374 + i * 20, you = name === 'YOU';
    if (you) rr(g, x + 242, ry - 10, 350, 20, 10, '#ffd16633');
    text(`${i + 1}. ${name}`, x + 256, ry, 13, you ? '#ffd166' : '#e6e2ff', 'left', you ? 900 : 700);
    text(pts.toLocaleString('en-US'), x + 578, ry, 13, you ? '#ffd166' : '#b9b3e8', 'right', 800);
  });
  const hasNext = S.scene + 1 < SCENES.length;
  button(x + 40, y + h - 64, 180, 44, hasNext ? 'NEXT SCENE →' : 'ATLAS',
    () => { if (hasNext) startScene(S.scene + 1); else S.mode = 'atlas'; sfx.click(); },
    { primary: true, size: 15 });
  button(x + 236, y + h - 64, 150, 44, 'REPLAY',
    () => { startScene(S.scene, { daily: S.daily }); sfx.click(); }, { size: 14 });
  button(x + 402, y + h - 64, 178, 44, 'SCENE ATLAS',
    () => { S.mode = 'atlas'; sfx.click(); }, { size: 14 });
}

function drawOver() {
  dim();
  const x = 390, y = 190, w = 500, h = 330;
  card(x, y, w, h, '#241a5ef2', '#ef476f66');
  text(S.hearts <= 0 ? 'OUT OF HEARTS' : 'TIME UP', x + w / 2, y + 58, 36, '#ef476f', 'center', 900);
  text(`${scene().name} — ${S.found.size} of ${scene().diffs.length} differences found`,
       x + w / 2, y + 100, 16, '#e6e2ff', 'center', 700);
  text(`score ${S.score.toLocaleString('en-US')} · ${remaining()} still hiding`,
       x + w / 2, y + 130, 14, '#b9b3e8', 'center', 700);
  for (let i = 0; i < scene().diffs.length; i++)
    circ(g, x + w / 2 - 80 + i * 20, y + 172, 7, i < S.found.size ? '#06d6a0' : '#ef476f66');
  button(x + 60, y + 216, 180, 46, 'TRY AGAIN', () => { startScene(S.scene, { daily: S.daily }); sfx.click(); },
    { primary: true, size: 15 });
  button(x + 260, y + 216, 180, 46, 'SCENE ATLAS', () => { S.mode = 'atlas'; sfx.click(); }, { size: 14 });
  text('tip: chain finds within 8s to build your combo', x + w / 2, y + 298, 12.5, '#b9b3e8', 'center', 600);
}

function drawAtlas() {
  dim();
  const x = 60, y = 44, w = 1160, h = 632;
  card(x, y, w, h, '#1d1748f5', '#ffffff33');
  text('SCENE ATLAS', x + 36, y + 38, 30, '#ffffff', 'left', 900);
  text(`12 scenes · 108 differences · ${clearedCount()} cleared · ${totalStars()}/36 stars`,
       x + 36, y + 68, 14, '#b9b3e8', 'left', 700);
  chip(x + w - 330, y + 22, `DAILY #${dailySeed} · ${SCENES[dailyScene].name.toUpperCase()}`, '#06d6a0');
  button(x + w - 110, y + 52, 74, 32, 'CLOSE', () => { S.mode = 'play'; sfx.click(); }, { size: 12 });
  SCENES.forEach((sc, i) => {
    const col = i % 4, row = (i / 4) | 0;
    const cx = x + 36 + col * 278, cy = y + 96 + row * 176, cw = 262, chh = 162;
    const locked = i + 1 > save.unlocked;
    g.save();
    g.beginPath(); g.roundRect(cx, cy, cw, chh, 12); g.clip();
    if (locked) {
      g.fillStyle = '#2a2456'; g.fillRect(cx, cy, cw, chh);
    } else {
      g.drawImage(thumb(i), cx, cy - 42, cw, cw * (PANEL_H / PANEL_W));
      const shade = g.createLinearGradient(0, cy + chh - 62, 0, cy + chh);
      shade.addColorStop(0, '#00000000'); shade.addColorStop(1, '#000000cc');
      g.fillStyle = shade; g.fillRect(cx, cy, cw, chh);
    }
    g.restore();
    g.beginPath(); g.roundRect(cx, cy, cw, chh, 12);
    g.lineWidth = i === S.scene ? 3 : 1;
    g.strokeStyle = i === S.scene ? '#ffd166' : '#ffffff2e'; g.stroke();
    if (locked) {
      circ(g, cx + cw / 2, cy + 62, 24, '#ffffff1c');
      rr(g, cx + cw / 2 - 13, cy + 60, 26, 20, 4, '#b9b3e8');
      g.beginPath(); g.arc(cx + cw / 2, cy + 60, 11, Math.PI, 0);
      g.lineWidth = 5; g.strokeStyle = '#b9b3e8'; g.stroke();
      text(`SCENE ${i + 1}`, cx + cw / 2, cy + 112, 15, '#b9b3e8', 'center', 900);
      text('clear the previous scene', cx + cw / 2, cy + 136, 12, '#ffffff88', 'center', 600);
    } else {
      text(`${i + 1}. ${sc.name}`, cx + 14, cy + chh - 38, 16, '#ffffff', 'left', 900);
      text(`${sc.diffs.length} differences · best ${(save.best[sc.id] || 0).toLocaleString('en-US')}`,
           cx + 14, cy + chh - 16, 11.5, '#e6e2ff', 'left', 700);
      const st = save.stars[sc.id] || 0;
      for (let k = 0; k < 3; k++)
        star(g, cx + cw - 58 + k * 22, cy + chh - 26, 9, k < st ? '#ffd166' : '#ffffff44');
      if (i === dailyScene) chip(cx + cw - 72, cy + 10, 'DAILY', '#06d6a0');
      buttons.push({ x: cx, y: cy, w: cw, h: chh, action: () => { startScene(i); sfx.click(); } });
    }
  });
}

function drawHelp() {
  dim();
  const x = 340, y = 110, w = 600, h = 500;
  card(x, y, w, h, '#241a5ef5', '#ffffff33');
  text('HOW TO PLAY', x + w / 2, y + 46, 30, '#ffffff', 'center', 900);
  const lines = [
    ['Find 9 differences', 'Each scene hides nine changes in the right twin: things vanish, change colour, move, grow, mirror — or gain a twin. Click either picture.'],
    ['Combo timer', 'Chain finds within 8 seconds: each chained find multiplies its points. Wrong clicks cost 5s, 50 pts and a heart.'],
    ['Hints', 'A hint rings one hiding difference for -150 pts, then cools down for 15 seconds.'],
    ['Campaign', 'Clear scenes to unlock the next, earn up to 3 stars each, and chase the local rivals. The daily seed picks one scene for everyone.'],
    ['Keys', 'H hint · R restart · A atlas · D daily · M mute · ←/→ change scene · Esc close'],
  ];
  lines.forEach(([head, body], i) => {
    const ly = y + 96 + i * 72;
    circ(g, x + 44, ly + 4, 15, '#ffd166');
    text(String(i + 1), x + 44, ly + 5, 15, '#16122e', 'center', 900);
    text(head, x + 74, ly, 17, '#ffffff', 'left', 900);
    // simple word wrap
    const words = body.split(' ');
    let line = '', row = 0;
    g.font = '600 13.5px "Segoe UI", system-ui, Arial, sans-serif';
    for (const word of words) {
      if (g.measureText(line + word).width > w - 130) {
        text(line, x + 74, ly + 24 + row * 19, 13.5, '#c9c3f2', 'left', 600);
        line = ''; row++;
      }
      line += word + ' ';
    }
    text(line, x + 74, ly + 24 + row * 19, 13.5, '#c9c3f2', 'left', 600);
  });
  button(x + w / 2 - 90, y + h - 62, 180, 42, 'PLAY', () => { S.mode = 'play'; sfx.click(); },
    { primary: true, size: 15 });
}

// ---------- main loop ----------
let lastTs = 0;
function frame(ts) {
  const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  if (!S.shot) {
    S.t += dt;
    if (S.mode === 'play') {
      S.elapsed += dt;
      S.timeLeft -= dt;
      if (S.comboT > 0) { S.comboT -= dt; if (S.comboT <= 0) S.combo = 0; }
      if (S.hintCd > 0) S.hintCd -= dt;
      if (S.shake > 0) S.shake -= dt;
      if (S.timeLeft <= 0) { S.timeLeft = 0; gameOver(); }
    }
  }
  buttons = [];
  drawBackground();
  drawHeader();
  drawPanel(PANEL_L, 'left', 'ORIGINAL');
  drawPanel(PANEL_R, 'right', 'TWIN');
  drawSidebar();
  drawBottom();
  drawParticles(S.shot ? 0 : dt);
  drawHover();
  drawToast();
  if (S.mode === 'complete') drawComplete();
  else if (S.mode === 'over') drawOver();
  else if (S.mode === 'atlas') drawAtlas();
  else if (S.mode === 'help') drawHelp();
  requestAnimationFrame(frame);
}

// ---------- input ----------
function toGame(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) * (W / rect.width),
    y: (ev.clientY - rect.top) * (H / rect.height),
  };
}
canvas.addEventListener('pointermove', (ev) => { S.hover = toGame(ev); });
canvas.addEventListener('pointerleave', () => { S.hover = null; });
canvas.addEventListener('pointerdown', (ev) => {
  const p = toGame(ev);
  S.hover = p;
  // topmost button wins (later registrations draw on top)
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (p.x >= b.x && p.x < b.x + b.w && p.y >= b.y && p.y < b.y + b.h) { b.action(); return; }
  }
  const hit = panelAt(p.x, p.y);
  if (hit) clickPanel(hit);
});
window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === 'h') useHint();
  else if (k === 'r') startScene(S.scene, { daily: S.daily });
  else if (k === 'a') S.mode = S.mode === 'atlas' ? 'play' : 'atlas';
  else if (k === 'd') startScene(dailyScene, { daily: true });
  else if (k === 'm') S.muted = !S.muted;
  else if (k === 'escape') S.mode = 'play';
  else if (k === 'arrowright' && S.scene + 2 <= save.unlocked) startScene(S.scene + 1);
  else if (k === 'arrowleft' && S.scene > 0) startScene(S.scene - 1);
  else if (k === 'n' && S.mode === 'complete' && S.scene + 1 < SCENES.length) startScene(S.scene + 1);
});

// fit the 1280x720 stage into the window, keeping aspect
function fit() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', fit);
fit();

// ---------- screenshot staging (?shot=poster|reef|complete|atlas) ----------
// Real game states, staged deterministically so screenshots are honest renders.
function stageShot(name) {
  S.shot = name; S.t = 2.4;
  save.unlocked = 12;
  const starPlan = [3, 3, 2, 3, 3, 2, 3, 2, 3, 2, 0, 0];
  const bestPlan = [6120, 5980, 4410, 5875, 6800, 4290, 6340, 4620, 6015, 4480, 0, 0];
  SCENES.forEach((sc, i) => {
    if (starPlan[i]) save.stars[sc.id] = starPlan[i];
    if (bestPlan[i]) save.best[sc.id] = bestPlan[i];
  });
  save.achievements = ['first', 'combo4', 'flawless', 'speed', 'hintless', 'half'];
  if (name === 'poster') {
    startScene(10);                       // Sakura Garden
    S.found = new Set([0, 1, 3, 5, 8]);   // torii, sakura, sun, gift twin, fish — 4 still hiding
    S.score = 4850; S.combo = 4; S.maxCombo = 4; S.comboT = 5.6;
    S.timeLeft = 83; S.elapsed = 87; S.hearts = 2; S.mistakes = 1; S.clicks = 6;
    S.hints = 1; S.hintsUsed = 1; S.hintCd = 9;
    S.toast = { text: '+600  COMBO x4', sub: '4 differences to go', until: 99, color: '#06d6a0' };
    const t = targets()[6];               // magnifier hovering the moved balloon
    S.hover = { x: PANEL_R.x + t.points[1].x, y: PANEL_R.y + t.points[1].y };
  } else if (name === 'reef') {
    startScene(5);                        // Coral Reef
    S.found = new Set([1, 2, 7]);         // fish recolor, treasure grow, coral recolor
    S.score = 2100; S.combo = 2; S.maxCombo = 3; S.comboT = 6.4;
    S.timeLeft = 104; S.elapsed = 56; S.clicks = 3;
    S.toast = { text: '+300  COMBO x2', sub: '6 differences to go', until: 99, color: '#06d6a0' };
    const t = targets()[5];
    S.hintMark = { i: t.i, x: t.points[0].x, y: t.points[0].y, until: 99 };
  } else if (name === 'complete') {
    startScene(4);                        // Snow Village, just cleared
    S.found = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    S.score = 6340; S.maxCombo = 5; S.elapsed = 68; S.clicks = 9; S.mistakes = 0;
    S.timeLeft = 92;
    S.result = { grade: 'S', stars: 3, acc: 1, timeBonus: 460, finalScore: 6800 };
    S.score = 6800;
    S.mode = 'complete';
  } else if (name === 'atlas') {
    startScene(10);
    S.found = new Set([0, 1, 3]);
    S.score = 2400; S.timeLeft = 121; S.elapsed = 49; S.clicks = 3;
    S.mode = 'atlas';
  }
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) stageShot(shot);
else startScene(Math.min(save.unlocked - 1, SCENES.length - 1));
requestAnimationFrame(frame);
