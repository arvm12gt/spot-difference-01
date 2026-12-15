// Twin Worlds — 12 hand-built scenes, 9 differences each (108 total).
// A scene is a procedural backdrop plus a cast of vector elements. The right
// panel replays the same cast with nine mutations applied:
//   vanish  the element is gone          recolor  a new colour
//   move    shifted by [dx, dy]         grow     scaled (or shrunk below 1)
//   flip    mirrored                     twin     an extra copy appears
// Backdrop scatter is seeded per scene, so both panels match pixel for pixel
// everywhere a difference does not say otherwise.

import { mulberry32, circ, ell, rr, tri, seg, star, drawElement } from './elements.js';

export const PANEL_W = 500;
export const PANEL_H = 470;

function sky(g, top, bottom) {
  const grad = g.createLinearGradient(0, 0, 0, PANEL_H);
  grad.addColorStop(0, top); grad.addColorStop(1, bottom);
  g.fillStyle = grad; g.fillRect(0, 0, PANEL_W, PANEL_H);
}
function scatter(g, seed, n, y0, y1, rMin, rMax, colors, alpha = 1) {
  const rnd = mulberry32(seed);
  g.save(); g.globalAlpha = alpha;
  for (let i = 0; i < n; i++)
    circ(g, rnd() * PANEL_W, y0 + rnd() * (y1 - y0), rMin + rnd() * (rMax - rMin),
         colors[(rnd() * colors.length) | 0]);
  g.restore();
}
function hill(g, y, amp, color, seed) {
  const rnd = mulberry32(seed);
  g.beginPath(); g.moveTo(0, PANEL_H);
  for (let x = 0; x <= PANEL_W; x += 25)
    g.lineTo(x, y + Math.sin(x * 0.014 + seed) * amp + rnd() * amp * 0.5);
  g.lineTo(PANEL_W, PANEL_H); g.closePath();
  g.fillStyle = color; g.fill();
}
function waves(g, y0, color, t) {
  g.save(); g.strokeStyle = color; g.lineWidth = 3; g.lineCap = 'round';
  for (let row = 0; row < 5; row++) {
    const y = y0 + row * 34;
    for (let x = 8; x < PANEL_W; x += 52) {
      const ph = Math.sin(t * 1.4 + x * 0.05 + row) * 3;
      g.beginPath(); g.arc(x + (row % 2) * 24, y + ph, 13, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
    }
  }
  g.restore();
}
function skyline(g, baseY, color, seed, lit) {
  const rnd = mulberry32(seed);
  let x = -6;
  while (x < PANEL_W) {
    const w = 34 + rnd() * 44, h = 70 + rnd() * 150;
    rr(g, x, baseY - h, w, h, 2, color);
    if (lit) {
      const wr = mulberry32(seed + x * 7);
      for (let wy = baseY - h + 12; wy < baseY - 14; wy += 18)
        for (let wx = x + 7; wx < x + w - 9; wx += 15)
          if (wr() > 0.45) rr(g, wx, wy, 7, 9, 1, wr() > 0.25 ? '#ffe9a8' : '#9ad1ff');
    }
    x += w + 4 + rnd() * 10;
  }
}
function pines(g, y, color, seed, n = 9, s = 74) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const x = 18 + (i / (n - 1)) * (PANEL_W - 36) + (rnd() - 0.5) * 22;
    const h = s * (0.75 + rnd() * 0.55);
    tri(g, x, y - h, x - h * 0.3, y, x + h * 0.3, y, color);
    tri(g, x, y - h * 0.72, x - h * 0.38, y + 4, x + h * 0.38, y + 4, color);
  }
}
function bunting(g, y, seed) {
  const cols = ['#ef476f', '#ffd166', '#06d6a0', '#4cc9f0', '#f72585', '#ffb703'];
  for (let row = 0; row < 2; row++) {
    const yy = y + row * 44;
    g.beginPath(); g.moveTo(-4, yy);
    g.quadraticCurveTo(PANEL_W / 2, yy + 42, PANEL_W + 4, yy);
    g.lineWidth = 2.5; g.strokeStyle = '#ffffff88'; g.stroke();
    for (let i = 0; i < 13; i++) {
      const px = 16 + i * 39, py = yy + Math.sin((i / 12) * Math.PI) * 20;
      tri(g, px - 10, py, px + 10, py, px, py + 20, cols[(i + row * 3 + seed) % cols.length]);
    }
  }
}

const BACKDROPS = {
  harbor(g, sc, t) {
    sky(g, '#7ec8e3', '#fde9c8');
    hill(g, 238, 16, '#8fb8a8', 11); hill(g, 262, 12, '#6fa287', 23);
    const sea = g.createLinearGradient(0, 272, 0, PANEL_H);
    sea.addColorStop(0, '#2a9d8f'); sea.addColorStop(1, '#16697a');
    g.fillStyle = sea; g.fillRect(0, 272, PANEL_W, PANEL_H - 272);
    waves(g, 300, '#ffffff55', t);
    rr(g, 0, 428, PANEL_W, 42, 0, '#a9713f');
    for (let x = 6; x < PANEL_W; x += 46) seg(g, x, 428, x, 470, 3, '#8a5a33');
    seg(g, 0, 430, PANEL_W, 430, 4, '#c98d54');
    scatter(g, sc.seed, 26, 286, 420, 1.2, 2.6, ['#ffffff'], 0.7);
  },
  market(g, sc, t) {
    sky(g, '#2b1055', '#7597de');
    scatter(g, sc.seed, 70, 8, 190, 0.8, 2, ['#ffffff', '#ffe9a8'], 0.85);
    skyline(g, 330, '#241243', 31, true);
    g.fillStyle = '#3d2c5e'; g.fillRect(0, 330, PANEL_W, PANEL_H - 330);
    for (let x = 0; x < PANEL_W; x += 62) seg(g, x, 470, x + 90, 330, 2, '#ffffff14');
    seg(g, 0, 386, PANEL_W, 386, 2, '#ffffff14'); seg(g, 0, 432, PANEL_W, 432, 2, '#ffffff14');
    bunting(g, 26, 2);
    scatter(g, sc.seed + 5, 30, 340, 462, 1, 2.2, ['#ffd166', '#ef476f', '#4cc9f0'], 0.5);
  },
  forest(g, sc, t) {
    sky(g, '#0b2a4a', '#1d5c63');
    scatter(g, sc.seed, 90, 6, 230, 0.8, 2.1, ['#ffffff', '#cfe8ff'], 0.9);
    hill(g, 268, 20, '#123f36', 41);
    pines(g, 322, '#0e3329', 43, 10, 96);
    hill(g, 356, 14, '#17503c', 47);
    g.fillStyle = '#1d6147'; g.fillRect(0, 404, PANEL_W, 66);
    scatter(g, sc.seed + 9, 46, 360, 464, 1.4, 3, ['#a7f3d0', '#ffd166'], 0.75);
    for (let i = 0; i < 14; i++) {
      const rnd = mulberry32(sc.seed + i * 13);
      const fx = rnd() * PANEL_W, fy = 300 + rnd() * 140 + Math.sin(t * 2 + i) * 4;
      circ(g, fx, fy, 2.4, '#ffe66d'); circ(g, fx, fy, 5.5, '#ffe66d33');
    }
  },
  desert(g, sc, t) {
    sky(g, '#ffd29d', '#fff3d6');
    hill(g, 252, 26, '#f2c078', 53);
    hill(g, 316, 22, '#eaa85c', 59);
    hill(g, 392, 16, '#dd8f45', 61);
    scatter(g, sc.seed, 60, 300, 464, 1, 2.4, ['#fff3d6', '#c97b35'], 0.65);
    ell(g, 368, 424, 104, 26, '#3ec6c6'); ell(g, 368, 418, 88, 19, '#7fe0dd');
    waves(g, 408, '#ffffff66', t);
  },
  snow(g, sc, t) {
    sky(g, '#27407a', '#7ea8d8');
    scatter(g, sc.seed, 80, 6, 240, 0.8, 2, ['#ffffff'], 0.8);
    hill(g, 262, 18, '#bcd6f2', 67);
    pines(g, 330, '#2c5f5d', 71, 9, 84);
    hill(g, 368, 12, '#e8f2fd', 73);
    g.fillStyle = '#f4f9ff'; g.fillRect(0, 414, PANEL_W, 56);
    scatter(g, sc.seed + 3, 110, 10, 464, 1, 2.8, ['#ffffff'], 0.9);
    ell(g, 250, 448, 150, 15, '#dbeafe');
  },
  reef(g, sc, t) {
    const grad = g.createLinearGradient(0, 0, 0, PANEL_H);
    grad.addColorStop(0, '#1b7f9e'); grad.addColorStop(0.6, '#11618c'); grad.addColorStop(1, '#0a3d66');
    g.fillStyle = grad; g.fillRect(0, 0, PANEL_W, PANEL_H);
    g.save(); g.globalAlpha = 0.13; g.fillStyle = '#cfffff';
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.moveTo(30 + i * 105, 0); g.lineTo(80 + i * 105, 0);
      g.lineTo(30 + i * 105, PANEL_H); g.lineTo(-30 + i * 105, PANEL_H);
      g.closePath(); g.fill();
    }
    g.restore();
    hill(g, 408, 14, '#e8d8a8', 79);
    scatter(g, sc.seed, 70, 20, 440, 1, 3.2, ['#ffffff'], 0.5);
    scatter(g, sc.seed + 7, 40, 414, 464, 1.6, 4, ['#ef476f', '#ffd166', '#06d6a0', '#f4a261'], 0.9);
    for (let i = 0; i < 16; i++) {
      const rnd = mulberry32(sc.seed + 100 + i);
      const x = 14 + rnd() * 472, h = 34 + rnd() * 62;
      g.beginPath(); g.moveTo(x, 470);
      g.quadraticCurveTo(x + Math.sin(t + i) * 7, 470 - h * 0.6, x + Math.sin(t * 1.3 + i) * 10, 470 - h);
      g.lineWidth = 6; g.strokeStyle = i % 2 ? '#1f9d74' : '#2bb673'; g.lineCap = 'round'; g.stroke();
    }
  },
  space(g, sc, t) {
    sky(g, '#070722', '#1b1055');
    const rnd = mulberry32(sc.seed);
    for (let i = 0; i < 7; i++) {
      const x = rnd() * PANEL_W, y = rnd() * 380, r = 46 + rnd() * 80;
      const ng = g.createRadialGradient(x, y, 0, x, y, r);
      const col = ['#7b2ff7', '#f72585', '#4361ee', '#06d6a0'][i % 4];
      ng.addColorStop(0, col + '3d'); ng.addColorStop(1, col + '00');
      g.fillStyle = ng; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    scatter(g, sc.seed + 1, 150, 4, 466, 0.7, 2.1, ['#ffffff', '#cfe8ff', '#ffe9a8'], 0.95);
    hill(g, 430, 12, '#2a2a72', 83);
    scatter(g, sc.seed + 2, 26, 428, 464, 2, 6, ['#1a1a4e', '#3d3d99'], 0.9);
  },
  park(g, sc, t) {
    sky(g, '#f7b267', '#fdebd3');
    hill(g, 252, 18, '#c97b4a', 89);
    hill(g, 322, 14, '#a85f38', 97);
    g.fillStyle = '#8a5a33'; g.fillRect(0, 398, PANEL_W, 72);
    g.beginPath(); g.moveTo(196, 470); g.lineTo(238, 398); g.lineTo(292, 398); g.lineTo(348, 470);
    g.closePath(); g.fillStyle = '#e8c39a'; g.fill();
    scatter(g, sc.seed, 90, 330, 464, 2, 4.6, ['#ef6f3c', '#f7b267', '#d1495b', '#ffd166'], 0.9);
    scatter(g, sc.seed + 4, 34, 60, 330, 1.6, 3.4, ['#ef6f3c', '#ffd166'], 0.8);
  },
  city(g, sc, t) {
    sky(g, '#3a4a6b', '#8fa3c4');
    skyline(g, 372, '#2c3852', 101, true);
    skyline(g, 398, '#1f2940', 103, true);
    g.fillStyle = '#232c42'; g.fillRect(0, 398, PANEL_W, 72);
    seg(g, 0, 436, PANEL_W, 436, 3, '#ffd16688');
    for (let x = 12; x < PANEL_W; x += 56) seg(g, x, 454, x + 30, 454, 4, '#ffffff66');
    const rnd = mulberry32(sc.seed);
    g.save(); g.strokeStyle = '#cfe8ff99'; g.lineWidth = 1.6; g.lineCap = 'round';
    for (let i = 0; i < 90; i++) {
      const x = rnd() * PANEL_W, y = (rnd() * PANEL_H + t * 260) % PANEL_H;
      seg(g, x, y, x - 4, y + 13, 1.6, '#cfe8ff88');
    }
    g.restore();
    scatter(g, sc.seed + 6, 20, 404, 462, 3, 8, ['#9ad1ff'], 0.35);
  },
  farm(g, sc, t) {
    sky(g, '#8fd0f2', '#fdf3d8');
    hill(g, 256, 16, '#7fb069', 107);
    hill(g, 330, 12, '#5f9e52', 109);
    g.fillStyle = '#e9c46a'; g.fillRect(0, 398, PANEL_W, 72);
    for (let x = -40; x < PANEL_W + 40; x += 34) seg(g, x, 470, x + 60, 398, 3, '#d9a441');
    for (let x = 8; x < PANEL_W; x += 44) {
      rr(g, x, 372, 7, 34, 2, '#a9713f');
    }
    seg(g, 0, 382, PANEL_W, 382, 5, '#c98d54');
    seg(g, 0, 396, PANEL_W, 396, 5, '#c98d54');
    scatter(g, sc.seed, 40, 340, 464, 1.6, 3.4, ['#ffffff', '#ffd166', '#ef476f'], 0.85);
  },
  garden(g, sc, t) {
    sky(g, '#fbd9e2', '#fff5ec');
    hill(g, 258, 16, '#a8c3a0', 113);
    // distant sakura tree line along the far hill
    const rnd = mulberry32(129);
    for (let i = 0; i < 11; i++) {
      const x = 16 + i * 47 + rnd() * 14, y = 252 + Math.sin(i * 1.7) * 10;
      seg(g, x, y + 26, x, y + 4, 4, '#7a5a44');
      circ(g, x, y - 8, 17 + rnd() * 7, i % 2 ? '#f7a8bc' : '#fbc2d0');
      circ(g, x - 13, y + 1, 12, '#fbc2d0');
      circ(g, x + 13, y + 1, 12, '#f7a8bc');
    }
    hill(g, 330, 12, '#7fae7a', 127);
    g.fillStyle = '#5f9e6e'; g.fillRect(0, 386, PANEL_W, 84);
    ell(g, 250, 436, 196, 34, '#7fd1d9'); ell(g, 250, 430, 172, 27, '#a8e6ea');
    waves(g, 420, '#ffffff77', t);
    scatter(g, sc.seed, 150, 24, 410, 1.8, 4.4, ['#ff9fb2', '#ffb7c5', '#ffd6e0', '#ffffff'], 0.95);
    scatter(g, sc.seed + 8, 36, 392, 464, 1.6, 3.2, ['#ef476f', '#ffd166', '#ffffff'], 0.9);
  },
  carnival(g, sc, t) {
    sky(g, '#160b36', '#4a1d6b');
    scatter(g, sc.seed, 90, 6, 260, 0.8, 2, ['#ffffff', '#ffe9a8'], 0.9);
    skyline(g, 396, '#22104a', 131, true);
    g.fillStyle = '#2e1660'; g.fillRect(0, 396, PANEL_W, 74);
    bunting(g, 18, 4);
    scatter(g, sc.seed + 11, 46, 404, 464, 1.4, 3, ['#ffd166', '#ef476f', '#4cc9f0', '#06d6a0'], 0.8);
    for (let i = 0; i < 3; i++) {
      const fx = 84 + i * 168, fy = 74 + (i % 2) * 36;
      for (let k = 0; k < 12; k++) {
        const a = (k * Math.PI) / 6, r = 26 + Math.sin(t * 2 + i) * 3;
        seg(g, fx, fy, fx + Math.cos(a) * r, fy + Math.sin(a) * r, 2,
            ['#ffd166', '#ef476f', '#4cc9f0'][i]);
        circ(g, fx + Math.cos(a) * r, fy + Math.sin(a) * r, 2.2, '#ffffff');
      }
    }
  },
};

// Tuple shorthand: [kind, x, y, size, colour, flip?]
const el = (rows) => rows.map(([kind, x, y, s, c, f]) => ({ kind, x, y, s, c, f: f || 0 }));

export const SCENES = [
  {
    id: 'harbor', name: 'Harbor Dawn', sub: 'Sails, gulls & a sleepy pier cat',
    seed: 1201, backdrop: 'harbor', time: 150, accent: '#118ab2',
    elements: el([
      ['sun', 424, 68, 66, '#ffb703'], ['cloud', 92, 58, 84, '#ffffff'],
      ['cloud', 258, 42, 62, '#ffe5ec'], ['bird', 152, 112, 38, '#33415c'],
      ['bird', 332, 96, 30, '#33415c'], ['lighthouse', 64, 222, 128, '#ef476f'],
      ['boat', 196, 332, 112, '#118ab2'], ['boat', 366, 362, 92, '#ef476f', 1],
      ['boat', 288, 288, 62, '#e9c46a'], ['anchor', 448, 408, 54, '#5a6b8a'],
      ['lamp', 122, 262, 66, '#ffd166'], ['lamp', 456, 262, 66, '#ffd166'],
      ['flag', 208, 212, 58, '#06d6a0'], ['fish', 302, 408, 56, '#4cc9f0'],
      ['fish', 118, 414, 44, '#fb8500', 1], ['balloon', 398, 152, 54, '#f72585'],
      ['cloud', 42, 146, 56, '#ffffff'], ['bird', 232, 142, 26, '#5a6b8a'],
      ['gift', 82, 424, 48, '#06d6a0'], ['cat', 162, 432, 48, '#f4a261'],
      ['sign', 252, 426, 56, '#118ab2'], ['bubble', 342, 428, 30, '#a8dadc'],
      ['bubble', 388, 402, 22, '#a8dadc'], ['flower', 34, 446, 38, '#ef476f'],
      ['flower', 476, 446, 38, '#ffd166'], ['kite', 306, 66, 56, '#06d6a0'],
      ['star', 168, 66, 30, '#ffd166'], ['heart', 452, 176, 34, '#ef476f'],
    ]),
    diffs: [
      [0, 'grow', 1.38], [1, 'vanish'], [6, 'recolor', '#7b2ff7'],
      [15, 'move', [-52, 30]], [13, 'flip'], [9, 'grow', 0.58],
      [19, 'twin', [54, -4]], [12, 'vanish'], [7, 'move', [40, -20]],
    ],
  },
  {
    id: 'market', name: 'Neon Night Market', sub: 'Lanterns, stalls & street snacks',
    seed: 2202, backdrop: 'market', time: 150, accent: '#f72585',
    elements: el([
      ['moon', 446, 64, 58, '#ffe9a8'], ['lantern', 66, 128, 62, '#ef476f'],
      ['lantern', 150, 108, 54, '#ffd166'], ['lantern', 238, 126, 62, '#06d6a0'],
      ['lantern', 326, 106, 54, '#4cc9f0'], ['lantern', 412, 130, 58, '#f72585'],
      ['stall', 104, 318, 132, '#ef476f'], ['stall', 262, 330, 142, '#118ab2'],
      ['stall', 418, 318, 126, '#ffb703'], ['cat', 186, 428, 52, '#c9ced6'],
      ['sign', 330, 232, 64, '#f72585'], ['sign', 66, 238, 56, '#06d6a0'],
      ['gift', 452, 428, 52, '#7b2ff7'], ['balloon', 196, 196, 50, '#ffd166'],
      ['star', 96, 196, 34, '#ffd166'], ['heart', 398, 216, 38, '#ef476f'],
      ['lamp', 28, 392, 70, '#ffd166'], ['lamp', 476, 392, 70, '#ffd166'],
      ['flower', 252, 442, 42, '#ef476f'], ['mushroom', 320, 440, 46, '#ef476f'],
      ['gem', 130, 446, 42, '#4cc9f0'], ['butterfly', 282, 182, 46, '#b388ff'],
      ['flag', 452, 300, 54, '#06d6a0'], ['bird', 150, 66, 34, '#cfe8ff'],
    ]),
    diffs: [
      [1, 'recolor', '#4cc9f0'], [3, 'vanish'], [6, 'recolor', '#06d6a0'],
      [9, 'flip'], [13, 'move', [46, -28]], [0, 'grow', 1.4],
      [12, 'twin', [-58, 0]], [15, 'vanish'], [21, 'move', [-44, 34]],
    ],
  },
  {
    id: 'forest', name: 'Pine Forest Camp', sub: 'Campfire, owl & fireflies',
    seed: 3203, backdrop: 'forest', time: 160, accent: '#2bb673',
    elements: el([
      ['moon', 66, 66, 62, '#f4f1de'], ['star', 180, 52, 36, '#ffd166'],
      ['star', 300, 78, 28, '#ffffff'], ['star', 424, 48, 40, '#ffd166'],
      ['pine', 52, 300, 130, '#14532d'], ['pine', 448, 296, 138, '#14532d'],
      ['pine', 140, 330, 104, '#1b6a43'], ['pine', 364, 334, 108, '#1b6a43'],
      ['tent', 150, 410, 118, '#fb8500'], ['campfire', 262, 428, 84, '#fb8500'],
      ['owl', 356, 238, 62, '#a9713f'], ['mushroom', 66, 434, 52, '#ef476f'],
      ['mushroom', 438, 440, 44, '#7b2ff7'], ['lantern', 330, 398, 56, '#ffd166'],
      ['cat', 196, 448, 44, '#8d6e63'], ['flower', 96, 452, 38, '#ffd166'],
      ['flower', 404, 456, 36, '#ef476f'], ['butterfly', 238, 210, 44, '#4cc9f0'],
      ['bird', 330, 128, 36, '#cfe8ff'], ['cloud', 252, 56, 70, '#ffffff33'],
      ['gift', 452, 372, 44, '#06d6a0'], ['sign', 52, 382, 52, '#2bb673'],
      ['heart', 150, 150, 34, '#ef476f'], ['gem', 300, 452, 38, '#06d6a0'],
    ]),
    diffs: [
      [0, 'grow', 0.62], [8, 'recolor', '#118ab2'], [10, 'flip'],
      [3, 'vanish'], [13, 'move', [-48, -30]], [11, 'twin', [52, 6]],
      [17, 'recolor', '#f72585'], [19, 'vanish'], [9, 'grow', 1.42],
    ],
  },
  {
    id: 'desert', name: 'Desert Oasis', sub: 'Dunes, palms & a hidden spring',
    seed: 4204, backdrop: 'desert', time: 150, accent: '#e07a2f',
    elements: el([
      ['sun', 76, 72, 76, '#ff9e00'], ['cloud', 240, 58, 78, '#ffffff'],
      ['cloud', 412, 88, 64, '#fff3d6'], ['bird', 180, 122, 36, '#8a5a33'],
      ['bird', 322, 140, 28, '#8a5a33'], ['palm', 330, 352, 132, '#1f9d74'],
      ['palm', 428, 368, 108, '#2bb673', 1], ['cactus', 84, 366, 104, '#1f9d74'],
      ['cactus', 176, 404, 76, '#2bb673'], ['tent', 238, 386, 104, '#c75146'],
      ['flower', 286, 446, 40, '#ef476f'], ['flower', 448, 452, 36, '#ffd166'],
      ['butterfly', 150, 220, 48, '#f72585'], ['balloon', 448, 180, 56, '#118ab2'],
      ['sign', 52, 448, 54, '#e07a2f'], ['gift', 140, 452, 46, '#7b2ff7'],
      ['cat', 238, 452, 46, '#e9c46a'], ['gem', 356, 452, 40, '#06d6a0'],
      ['star', 356, 52, 32, '#ffb703'], ['heart', 96, 176, 36, '#ef476f'],
      ['kite', 262, 150, 58, '#06d6a0'], ['mushroom', 30, 330, 44, '#fb8500'],
      ['lantern', 196, 300, 52, '#ffd166'], ['flag', 238, 300, 54, '#ef476f'],
    ]),
    diffs: [
      [0, 'recolor', '#ef476f'], [5, 'flip'], [7, 'grow', 1.4],
      [2, 'vanish'], [13, 'move', [-54, 36]], [9, 'recolor', '#118ab2'],
      [16, 'twin', [56, -2]], [20, 'vanish'], [12, 'move', [44, -34]],
    ],
  },
  {
    id: 'snow', name: 'Snow Village', sub: 'Cottages, scarves & first snow',
    seed: 5205, backdrop: 'snow', time: 160, accent: '#4cc9f0',
    elements: el([
      ['moon', 438, 62, 60, '#f4f1de'], ['star', 96, 56, 34, '#ffd166'],
      ['star', 226, 44, 28, '#ffffff'], ['cloud', 160, 104, 76, '#ffffff'],
      ['cloud', 340, 92, 66, '#e8f2fd'], ['house', 104, 336, 126, '#c75146'],
      ['house', 396, 330, 118, '#4361ee'], ['house', 252, 356, 104, '#2a9d8f'],
      ['snowman', 180, 424, 92, '#ef476f'], ['snowman', 340, 432, 72, '#118ab2'],
      ['pine', 36, 330, 112, '#14532d'], ['pine', 468, 322, 118, '#14532d'],
      ['lamp', 196, 330, 68, '#ffd166'], ['lamp', 306, 326, 68, '#ffd166'],
      ['cat', 78, 446, 46, '#5a6b8a'], ['gift', 452, 442, 50, '#ef476f'],
      ['snowflake', 60, 170, 52, '#ffffff'], ['snowflake', 300, 168, 44, '#ffffff'],
      ['snowflake', 452, 190, 40, '#ffffff'], ['bird', 210, 150, 34, '#33415c'],
      ['heart', 252, 220, 36, '#ef476f'], ['sign', 140, 452, 52, '#4361ee'],
      ['flower', 404, 456, 36, '#f72585'], ['lantern', 252, 286, 50, '#ffd166'],
    ]),
    diffs: [
      [8, 'recolor', '#06d6a0'], [5, 'recolor', '#7b2ff7'], [16, 'vanish'],
      [0, 'grow', 1.42], [14, 'flip'], [15, 'twin', [-56, 2]],
      [3, 'move', [48, -24]], [20, 'vanish'], [12, 'grow', 0.6],
    ],
  },
  {
    id: 'reef', name: 'Coral Reef', sub: 'Turtles, treasure & bubble trails',
    seed: 6206, backdrop: 'reef', time: 160, accent: '#06d6a0',
    elements: el([
      ['turtle', 128, 150, 118, '#2a9d8f'], ['fish', 330, 110, 84, '#fb8500'],
      ['fish', 432, 196, 66, '#ef476f', 1], ['fish', 238, 216, 58, '#ffd166'],
      ['fish', 84, 272, 64, '#4cc9f0', 1], ['coral', 62, 414, 118, '#ef476f'],
      ['coral', 448, 408, 128, '#fb8500'], ['coral', 250, 438, 92, '#f72585'],
      ['treasure', 356, 424, 96, '#c75146'], ['bubble', 196, 96, 44, '#a8dadc'],
      ['bubble', 226, 150, 30, '#a8dadc'], ['bubble', 408, 300, 38, '#a8dadc'],
      ['star', 150, 442, 52, '#ffb703'], ['gem', 300, 330, 46, '#06d6a0'],
      ['heart', 452, 84, 40, '#ef476f'], ['mushroom', 168, 330, 56, '#7b2ff7'],
      ['flower', 96, 448, 42, '#f72585'], ['anchor', 452, 336, 58, '#5a6b8a'],
      ['cat', 250, 120, 52, '#f4a261'], ['butterfly', 356, 262, 50, '#4cc9f0'],
      ['lantern', 56, 120, 54, '#ffd166'], ['gift', 180, 452, 48, '#118ab2'],
      ['bubble', 320, 380, 26, '#a8dadc'], ['fish', 452, 130, 48, '#06d6a0'],
    ]),
    diffs: [
      [0, 'flip'], [1, 'recolor', '#7b2ff7'], [8, 'grow', 1.4],
      [10, 'vanish'], [4, 'move', [52, -30]], [12, 'twin', [58, -6]],
      [14, 'vanish'], [6, 'recolor', '#06d6a0'], [18, 'move', [-48, 40]],
    ],
  },
  {
    id: 'space', name: 'Orbital Station', sub: 'Rockets, rings & deep-space mail',
    seed: 7207, backdrop: 'space', time: 170, accent: '#7b2ff7',
    elements: el([
      ['planet', 112, 128, 138, '#f72585'], ['planet', 414, 96, 92, '#4361ee'],
      ['rocket', 300, 250, 128, '#ef476f'], ['satellite', 92, 300, 104, '#ffd166'],
      ['satellite', 428, 268, 88, '#06d6a0'], ['moon', 250, 84, 56, '#f4f1de'],
      ['comet', 392, 180, 84, '#4cc9f0'], ['star', 196, 180, 40, '#ffd166'],
      ['star', 462, 356, 44, '#ffd166'], ['star', 52, 410, 38, '#ffffff'],
      ['cat', 180, 420, 58, '#c9ced6'], ['gift', 330, 432, 54, '#06d6a0'],
      ['heart', 250, 356, 42, '#ef476f'], ['gem', 120, 446, 46, '#4cc9f0'],
      ['flag', 420, 424, 62, '#ef476f'], ['lantern', 250, 452, 50, '#ffd166'],
      ['bubble', 356, 140, 36, '#a8dadc'], ['bird', 150, 250, 40, '#cfe8ff'],
      ['balloon', 52, 196, 52, '#ffb703'], ['sign', 452, 446, 52, '#7b2ff7'],
      ['flower', 300, 452, 40, '#f72585'], ['mushroom', 196, 330, 50, '#ef476f'],
      ['butterfly', 386, 340, 48, '#b388ff'], ['anchor', 84, 356, 50, '#8d99ae'],
    ]),
    diffs: [
      [2, 'recolor', '#118ab2'], [0, 'grow', 0.68], [6, 'flip'],
      [7, 'vanish'], [3, 'move', [44, -38]], [11, 'twin', [-58, 0]],
      [5, 'recolor', '#ffd166'], [18, 'vanish'], [10, 'flip'],
    ],
  },
  {
    id: 'park', name: 'Autumn Park', sub: 'Kites, pumpkins & falling leaves',
    seed: 8208, backdrop: 'park', time: 150, accent: '#ef6f3c',
    elements: el([
      ['sun', 70, 68, 68, '#ff9e00'], ['cloud', 250, 56, 80, '#ffffff'],
      ['cloud', 420, 96, 62, '#ffe5ec'], ['tree', 78, 320, 150, '#ef6f3c'],
      ['tree', 428, 312, 142, '#d1495b'], ['tree', 180, 348, 110, '#f7b267'],
      ['kite', 318, 130, 84, '#118ab2'], ['bench', 252, 420, 118, '#8a5a33'],
      ['pumpkin', 120, 438, 72, '#fb8500'], ['pumpkin', 396, 442, 60, '#e07a2f'],
      ['cat', 330, 448, 50, '#5a4632'], ['lamp', 160, 356, 72, '#ffd166'],
      ['lamp', 352, 352, 72, '#ffd166'], ['bird', 170, 128, 38, '#5b3a29'],
      ['bird', 452, 180, 30, '#5b3a29'], ['balloon', 96, 190, 54, '#ef476f'],
      ['leaf', 238, 210, 52, '#ef6f3c'], ['leaf', 402, 250, 44, '#ffd166'],
      ['flower', 52, 452, 40, '#d1495b'], ['mushroom', 452, 452, 46, '#c75146'],
      ['gift', 196, 452, 48, '#2a9d8f'], ['butterfly', 150, 250, 46, '#f72585'],
      ['sign', 310, 330, 54, '#ef6f3c'], ['heart', 252, 150, 36, '#ef476f'],
    ]),
    diffs: [
      [6, 'recolor', '#ef476f'], [3, 'recolor', '#2a9d8f'], [16, 'vanish'],
      [0, 'grow', 1.4], [10, 'flip'], [9, 'twin', [-60, 4]],
      [15, 'move', [50, -32]], [23, 'vanish'], [8, 'grow', 0.62],
    ],
  },
  {
    id: 'city', name: 'Rainy City', sub: 'Umbrellas, taxis & neon puddles',
    seed: 9209, backdrop: 'city', time: 160, accent: '#4361ee',
    elements: el([
      ['moon', 64, 62, 56, '#f4f1de'], ['cloud', 200, 64, 92, '#5a6b8a'],
      ['cloud', 392, 52, 84, '#6b7ea6'], ['car', 140, 420, 128, '#ffd166'],
      ['car', 378, 428, 116, '#ef476f', 1], ['lamp', 52, 330, 84, '#ffd166'],
      ['lamp', 452, 330, 84, '#ffd166'], ['lamp', 252, 318, 76, '#9ad1ff'],
      ['umbrella', 118, 300, 92, '#ef476f'], ['umbrella', 330, 292, 84, '#118ab2'],
      ['cat', 252, 442, 52, '#33415c'], ['sign', 452, 222, 66, '#f72585'],
      ['sign', 56, 216, 60, '#06d6a0'], ['heart', 252, 196, 44, '#ef476f'],
      ['star', 150, 150, 36, '#ffd166'], ['balloon', 420, 140, 54, '#06d6a0'],
      ['gift', 196, 452, 48, '#7b2ff7'], ['flower', 316, 456, 38, '#f72585'],
      ['bird', 310, 128, 36, '#cfe8ff'], ['butterfly', 180, 232, 46, '#4cc9f0'],
      ['gem', 452, 452, 42, '#4cc9f0'], ['lantern', 252, 262, 52, '#ffd166'],
      ['flag', 128, 196, 56, '#ffd166'], ['mushroom', 52, 452, 44, '#4361ee'],
    ]),
    diffs: [
      [3, 'recolor', '#06d6a0'], [8, 'recolor', '#ffd166'], [14, 'vanish'],
      [0, 'grow', 1.42], [10, 'flip'], [16, 'twin', [58, -2]],
      [15, 'move', [-52, 34]], [13, 'vanish'], [5, 'grow', 0.6],
    ],
  },
  {
    id: 'farm', name: 'Farm Morning', sub: 'Windmill, sunflowers & fresh eggs',
    seed: 10210, backdrop: 'farm', time: 150, accent: '#5f9e52',
    elements: el([
      ['sun', 438, 66, 70, '#ffb703'], ['cloud', 110, 60, 82, '#ffffff'],
      ['cloud', 282, 46, 64, '#fff3d6'], ['windmill', 96, 300, 150, '#c75146'],
      ['house', 356, 330, 132, '#c75146'], ['tree', 226, 330, 118, '#2e7d46'],
      ['sunflower', 52, 432, 72, '#ffb703'], ['sunflower', 150, 448, 60, '#ffcf3f'],
      ['sunflower', 452, 440, 66, '#ffb703'], ['cat', 262, 446, 52, '#f4a261'],
      ['bird', 190, 120, 38, '#33415c'], ['bird', 340, 104, 30, '#33415c'],
      ['kite', 250, 160, 72, '#ef476f'], ['balloon', 452, 168, 52, '#118ab2'],
      ['flower', 330, 452, 42, '#ef476f'], ['flower', 196, 456, 38, '#f72585'],
      ['gift', 404, 452, 48, '#06d6a0'], ['sign', 160, 340, 56, '#5f9e52'],
      ['butterfly', 120, 210, 48, '#b388ff'], ['heart', 356, 196, 38, '#ef476f'],
      ['lamp', 452, 330, 68, '#ffd166'], ['mushroom', 292, 448, 46, '#ef476f'],
      ['flag', 356, 252, 54, '#ffd166'], ['star', 60, 150, 34, '#ffb703'],
    ]),
    diffs: [
      [4, 'recolor', '#4361ee'], [6, 'grow', 1.42], [18, 'recolor', '#06d6a0'],
      [2, 'vanish'], [9, 'flip'], [16, 'twin', [-58, 0]],
      [13, 'move', [-48, 38]], [19, 'vanish'], [12, 'move', [46, -30]],
    ],
  },
  {
    id: 'garden', name: 'Sakura Garden', sub: 'Torii gate, koi pond & petals',
    seed: 11211, backdrop: 'garden', time: 170, accent: '#ef6f9c',
    elements: el([
      ['sun', 66, 64, 62, '#ffb703'], ['cloud', 250, 52, 78, '#ffffff'],
      ['cloud', 424, 84, 62, '#ffe5ec'], ['torii', 250, 318, 168, '#d1495b'],
      ['sakura', 84, 322, 152, '#ffb7c5'], ['sakura', 422, 316, 146, '#ff9fb2'],
      ['lantern', 156, 380, 68, '#ffd166'], ['lantern', 348, 380, 68, '#ffd166'],
      ['fish', 168, 438, 62, '#fb8500'], ['fish', 336, 446, 54, '#ef476f', 1],
      ['cat', 250, 452, 50, '#fff1d6'], ['bird', 150, 128, 38, '#5b3a29'],
      ['bird', 356, 118, 30, '#5b3a29'], ['butterfly', 200, 196, 50, '#f72585'],
      ['butterfly', 316, 216, 42, '#7b2ff7'], ['flower', 52, 448, 44, '#ef476f'],
      ['flower', 452, 448, 44, '#ffd166'], ['heart', 250, 150, 40, '#ef476f'],
      ['gift', 110, 452, 48, '#06d6a0'], ['gem', 396, 452, 42, '#4cc9f0'],
      ['balloon', 452, 176, 52, '#118ab2'], ['sign', 66, 240, 56, '#d1495b'],
      ['mushroom', 438, 240, 48, '#ef476f'], ['star', 160, 66, 32, '#ffd166'],
    ]),
    diffs: [
      [3, 'recolor', '#4361ee'], [4, 'recolor', '#b388ff'], [17, 'vanish'],
      [0, 'grow', 1.4], [10, 'flip'], [18, 'twin', [58, -4]],
      [20, 'move', [-50, 30]], [23, 'vanish'], [8, 'flip'],
    ],
  },
  {
    id: 'carnival', name: 'Carnival Night', sub: 'Ferris wheel, fireworks & prizes',
    seed: 12212, backdrop: 'carnival', time: 180, accent: '#f72585',
    elements: el([
      ['ferris', 128, 268, 196, '#4cc9f0'], ['moon', 452, 60, 56, '#f4f1de'],
      ['tent', 356, 368, 140, '#ef476f'], ['stall', 104, 420, 112, '#7b2ff7'],
      ['balloon', 262, 150, 62, '#ef476f'], ['balloon', 316, 196, 52, '#ffd166'],
      ['balloon', 452, 176, 56, '#06d6a0'], ['lantern', 238, 300, 58, '#ffd166'],
      ['lantern', 452, 300, 58, '#f72585'], ['cat', 252, 446, 52, '#c9ced6'],
      ['gift', 330, 448, 54, '#118ab2'], ['gift', 452, 446, 50, '#ef476f'],
      ['star', 196, 84, 40, '#ffd166'], ['heart', 356, 110, 42, '#ef476f'],
      ['flag', 356, 262, 58, '#ffd166'], ['sign', 262, 380, 60, '#f72585'],
      ['butterfly', 180, 196, 48, '#b388ff'], ['flower', 52, 452, 42, '#f72585'],
      ['mushroom', 196, 452, 46, '#06d6a0'], ['gem', 404, 452, 44, '#4cc9f0'],
      ['bird', 110, 110, 36, '#cfe8ff'], ['kite', 410, 240, 60, '#ffd166'],
      ['lamp', 28, 380, 72, '#ffd166'], ['snowflake', 300, 66, 44, '#ffffff'],
    ]),
    diffs: [
      [2, 'recolor', '#118ab2'], [4, 'recolor', '#06d6a0'], [12, 'vanish'],
      [1, 'grow', 1.42], [9, 'flip'], [10, 'twin', [-60, 0]],
      [6, 'move', [-48, 40]], [13, 'vanish'], [0, 'grow', 0.8],
    ],
  },
];

export const TOTAL_DIFFS = SCENES.reduce((n, s) => n + s.diffs.length, 0);

// The right panel's cast: base elements with the nine mutations applied.
export function mutatedCast(scene) {
  const cast = scene.elements.map((e) => ({ ...e }));
  const extras = [];
  for (const [idx, type, param] of scene.diffs) {
    const e = cast[idx];
    if (!e) continue;
    if (type === 'vanish') e.hidden = true;
    else if (type === 'recolor') e.c = param;
    else if (type === 'move') { e.x += param[0]; e.y += param[1]; }
    else if (type === 'grow') e.s = Math.round(e.s * param);
    else if (type === 'flip') e.f = e.f ? 0 : 1;
    else if (type === 'twin') extras.push({ ...e, x: e.x + param[0], y: e.y + param[1] });
  }
  return cast.concat(extras);
}

// Click targets for each difference, in panel coordinates. A moved element
// counts at both its old and new home; a twin counts at the extra copy.
export function diffTargets(scene) {
  return scene.diffs.map(([idx, type, param], i) => {
    const e = scene.elements[idx];
    const points = [{ x: e.x, y: e.y }];
    if (type === 'move') points.push({ x: e.x + param[0], y: e.y + param[1] });
    if (type === 'twin') points[0] = { x: e.x + param[0], y: e.y + param[1] };
    return { i, type, points, r: Math.max(30, e.s * 0.52) };
  });
}

export function drawScene(g, scene, side, t) {
  g.save();
  g.beginPath(); g.rect(0, 0, PANEL_W, PANEL_H); g.clip();
  BACKDROPS[scene.backdrop](g, scene, t);
  const cast = side === 'right' ? mutatedCast(scene) : scene.elements;
  // Paint back-to-front by vertical position so foreground overlaps read well,
  // but keep the authored order for near-equal rows (stable sort).
  const order = cast.map((e, i) => [e, i]).sort((a, b) => (a[0].y - b[0].y) || (a[1] - b[1]));
  for (const [e] of order) {
    if (e.hidden) continue;
    // soft contact shadow for grounded objects
    if (e.y > 250 && e.kind !== 'fish' && e.kind !== 'bubble') {
      ell(g, e.x, e.y + e.s * 0.52, e.s * 0.34, e.s * 0.07, '#00000022');
    }
    drawElement(g, e, t);
  }
  g.restore();
}
