// Twin Worlds — procedural element painters.
// Every object in all 12 scenes is drawn from these little vector painters:
// no image assets, no network, identical on both panels except where a
// difference mutation (vanish / recolor / move / grow / flip / twin) applies.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function circ(g, x, y, r, fill) {
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
}
export function ell(g, x, y, rx, ry, fill, rot = 0) {
  g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
}
export function rr(g, x, y, w, h, r, fill) {
  g.beginPath(); g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
}
export function tri(g, x1, y1, x2, y2, x3, y3, fill) {
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
}
export function seg(g, x1, y1, x2, y2, w, stroke) {
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2);
  g.lineWidth = w; g.strokeStyle = stroke; g.lineCap = 'round'; g.stroke();
}
export function star(g, x, y, r, fill, rot = -Math.PI / 2) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.45 : r, a = rot + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? g.lineTo(px, py) : g.moveTo(px, py);
  }
  g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); }
}
export function heart(g, x, y, s, fill) {
  g.beginPath();
  g.moveTo(x, y + s * 0.9);
  g.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.7, y - s * 1.2, x, y - s * 0.35);
  g.bezierCurveTo(x + s * 0.7, y - s * 1.2, x + s * 1.5, y - s * 0.1, x, y + s * 0.9);
  if (fill) { g.fillStyle = fill; g.fill(); }
}

// Each painter draws centred on (0,0) in a box roughly s wide, s tall.
const PAINTERS = {
  sun(g, s, c) {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      seg(g, Math.cos(a) * s * 0.34, Math.sin(a) * s * 0.34,
             Math.cos(a) * s * 0.5, Math.sin(a) * s * 0.5, s * 0.07, c);
    }
    circ(g, 0, 0, s * 0.3, c); circ(g, 0, 0, s * 0.21, '#fff3b0');
  },
  moon(g, s, c) {
    // crescent via even-odd fill, so the cut-out shows the sky behind it
    g.beginPath();
    g.arc(0, 0, s * 0.34, 0, Math.PI * 2);
    g.arc(s * 0.17, -s * 0.1, s * 0.29, 0, Math.PI * 2);
    g.fillStyle = c; g.fill('evenodd');
    star(g, s * 0.42, s * 0.3, s * 0.1, c);
  },
  cloud(g, s, c) {
    ell(g, -s * 0.22, s * 0.08, s * 0.3, s * 0.18, c);
    ell(g, s * 0.05, -s * 0.06, s * 0.34, s * 0.24, c);
    ell(g, s * 0.3, s * 0.1, s * 0.26, s * 0.15, c);
    rr(g, -s * 0.48, s * 0.02, s * 0.96, s * 0.2, s * 0.1, c);
  },
  star(g, s, c) { star(g, 0, 0, s * 0.42, c); star(g, 0, 0, s * 0.2, '#ffffff88'); },
  bird(g, s, c) {
    g.beginPath(); g.arc(-s * 0.2, 0, s * 0.22, Math.PI * 1.08, Math.PI * 1.95);
    g.arc(s * 0.2, 0, s * 0.22, Math.PI * 1.05, Math.PI * 1.92);
    g.lineWidth = s * 0.07; g.strokeStyle = c; g.lineCap = 'round'; g.stroke();
  },
  pine(g, s, c) {
    rr(g, -s * 0.05, s * 0.28, s * 0.1, s * 0.22, 2, '#7a4a2b');
    tri(g, 0, -s * 0.52, -s * 0.34, s * 0.02, s * 0.34, s * 0.02, c);
    tri(g, 0, -s * 0.3, -s * 0.42, s * 0.34, s * 0.42, s * 0.34, c);
    circ(g, -s * 0.14, s * 0.12, s * 0.045, '#ffd166');
    circ(g, s * 0.16, s * 0.24, s * 0.045, '#ef476f');
  },
  tree(g, s, c) {
    rr(g, -s * 0.05, s * 0.1, s * 0.1, s * 0.4, 3, '#7a4a2b');
    circ(g, -s * 0.24, -s * 0.12, s * 0.26, c);
    circ(g, s * 0.24, -s * 0.12, s * 0.26, c);
    circ(g, 0, -s * 0.34, s * 0.3, c);
    circ(g, -s * 0.16, -s * 0.2, s * 0.05, '#ef476f');
    circ(g, s * 0.2, -s * 0.34, s * 0.05, '#ffd166');
    circ(g, s * 0.05, -s * 0.05, s * 0.05, '#ef476f');
  },
  sakura(g, s, c) {
    seg(g, 0, s * 0.5, -s * 0.06, -s * 0.05, s * 0.11, '#5b3a29');
    seg(g, -s * 0.04, s * 0.12, -s * 0.34, -s * 0.18, s * 0.07, '#5b3a29');
    seg(g, -s * 0.02, s * 0.02, s * 0.36, -s * 0.22, s * 0.07, '#5b3a29');
    for (const [x, y, r] of [[-0.34, -0.24, 0.26], [0.36, -0.28, 0.27], [0, -0.42, 0.3], [-0.12, -0.16, 0.24], [0.16, -0.12, 0.22]])
      circ(g, x * s, y * s, r * s, c);
    circ(g, -s * 0.3, -s * 0.3, s * 0.07, '#fff0f5');
    circ(g, s * 0.28, -s * 0.4, s * 0.06, '#fff0f5');
  },
  palm(g, s, c) {
    g.beginPath(); g.moveTo(0, s * 0.5); g.quadraticCurveTo(s * 0.16, 0, s * 0.1, -s * 0.34);
    g.lineWidth = s * 0.09; g.strokeStyle = '#8a5a33'; g.lineCap = 'round'; g.stroke();
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * (0.08 + i * 0.17);
      g.beginPath(); g.moveTo(s * 0.1, -s * 0.34);
      g.quadraticCurveTo(s * 0.1 + Math.cos(a) * s * 0.34, -s * 0.34 - Math.sin(a) * s * 0.3,
                         s * 0.1 + Math.cos(a) * s * 0.52, -s * 0.34 - Math.sin(a) * s * 0.3 + s * 0.22);
      g.lineWidth = s * 0.055; g.strokeStyle = c; g.stroke();
    }
    circ(g, s * 0.02, -s * 0.28, s * 0.06, '#6b4423');
    circ(g, s * 0.18, -s * 0.26, s * 0.06, '#6b4423');
  },
  cactus(g, s, c) {
    rr(g, -s * 0.13, -s * 0.5, s * 0.26, s, s * 0.13, c);
    rr(g, -s * 0.42, -s * 0.24, s * 0.16, s * 0.34, s * 0.08, c);
    rr(g, -s * 0.42, s * 0.02, s * 0.32, s * 0.14, s * 0.07, c);
    rr(g, s * 0.26, -s * 0.36, s * 0.16, s * 0.4, s * 0.08, c);
    rr(g, s * 0.1, -s * 0.1, s * 0.32, s * 0.14, s * 0.07, c);
    circ(g, 0, -s * 0.54, s * 0.09, '#ef476f');
    circ(g, 0, -s * 0.54, s * 0.04, '#ffd166');
  },
  flower(g, s, c) {
    seg(g, 0, s * 0.5, 0, -s * 0.05, s * 0.06, '#2e9e5b');
    ell(g, -s * 0.16, s * 0.24, s * 0.17, s * 0.07, '#2e9e5b', -0.6);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ell(g, Math.cos(a) * s * 0.2, -s * 0.22 + Math.sin(a) * s * 0.2, s * 0.15, s * 0.1, c, a);
    }
    circ(g, 0, -s * 0.22, s * 0.11, '#ffd166');
  },
  sunflower(g, s, c) {
    seg(g, 0, s * 0.52, 0, -s * 0.02, s * 0.06, '#2e7d46');
    ell(g, s * 0.18, s * 0.26, s * 0.19, s * 0.08, '#2e7d46', 0.55);
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      ell(g, Math.cos(a) * s * 0.27, -s * 0.24 + Math.sin(a) * s * 0.27, s * 0.16, s * 0.08, c, a);
    }
    circ(g, 0, -s * 0.24, s * 0.19, '#6b4423');
    circ(g, -s * 0.06, -s * 0.3, s * 0.03, '#8a5a33');
    circ(g, s * 0.07, -s * 0.18, s * 0.03, '#8a5a33');
  },
  mushroom(g, s, c) {
    rr(g, -s * 0.13, -s * 0.02, s * 0.26, s * 0.4, s * 0.09, '#fff1d6');
    g.beginPath(); g.arc(0, 0, s * 0.46, Math.PI, 0); g.closePath();
    g.fillStyle = c; g.fill();
    circ(g, -s * 0.2, -s * 0.2, s * 0.08, '#ffffff');
    circ(g, s * 0.16, -s * 0.3, s * 0.06, '#ffffff');
    circ(g, s * 0.3, -s * 0.1, s * 0.05, '#ffffff');
  },
  house(g, s, c) {
    rr(g, -s * 0.36, -s * 0.08, s * 0.72, s * 0.56, 3, '#fff4e0');
    tri(g, -s * 0.46, -s * 0.06, 0, -s * 0.48, s * 0.46, -s * 0.06, c);
    rr(g, -s * 0.09, s * 0.12, s * 0.18, s * 0.36, 3, '#7a4a2b');
    circ(g, s * 0.045, s * 0.3, s * 0.025, '#ffd166');
    rr(g, -s * 0.3, s * 0.04, s * 0.16, s * 0.16, 2, '#ffe9a8');
    rr(g, s * 0.15, s * 0.04, s * 0.16, s * 0.16, 2, '#ffe9a8');
    rr(g, s * 0.2, -s * 0.44, s * 0.11, s * 0.24, 2, '#b08968');
  },
  lamp(g, s, c) {
    seg(g, 0, s * 0.5, 0, -s * 0.3, s * 0.07, '#33415c');
    seg(g, -s * 0.16, s * 0.5, s * 0.16, s * 0.5, s * 0.07, '#33415c');
    circ(g, 0, -s * 0.38, s * 0.2, c + '55');
    circ(g, 0, -s * 0.38, s * 0.13, c);
    tri(g, -s * 0.17, -s * 0.46, 0, -s * 0.6, s * 0.17, -s * 0.46, '#33415c');
  },
  lantern(g, s, c) {
    seg(g, 0, -s * 0.62, 0, -s * 0.34, s * 0.04, '#5b3a29');
    ell(g, 0, 0, s * 0.3, s * 0.36, c);
    ell(g, 0, 0, s * 0.17, s * 0.36, '#ffffff33');
    rr(g, -s * 0.14, -s * 0.42, s * 0.28, s * 0.09, 2, '#8a5a33');
    rr(g, -s * 0.14, s * 0.33, s * 0.28, s * 0.09, 2, '#8a5a33');
    seg(g, 0, s * 0.42, 0, s * 0.62, s * 0.045, '#ffd166');
    circ(g, 0, s * 0.66, s * 0.05, '#ef476f');
  },
  car(g, s, c) {
    rr(g, -s * 0.5, -s * 0.02, s, s * 0.3, s * 0.1, c);
    g.beginPath();
    g.moveTo(-s * 0.32, -s * 0.02); g.lineTo(-s * 0.18, -s * 0.3);
    g.lineTo(s * 0.2, -s * 0.3); g.lineTo(s * 0.36, -s * 0.02); g.closePath();
    g.fillStyle = c; g.fill();
    rr(g, -s * 0.16, -s * 0.26, s * 0.15, s * 0.2, 2, '#cfe8ff');
    rr(g, s * 0.03, -s * 0.26, s * 0.15, s * 0.2, 2, '#cfe8ff');
    circ(g, -s * 0.3, s * 0.28, s * 0.13, '#22223b'); circ(g, -s * 0.3, s * 0.28, s * 0.06, '#c9ced6');
    circ(g, s * 0.3, s * 0.28, s * 0.13, '#22223b'); circ(g, s * 0.3, s * 0.28, s * 0.06, '#c9ced6');
    circ(g, s * 0.46, s * 0.1, s * 0.05, '#ffe9a8');
  },
  boat(g, s, c) {
    seg(g, 0, -s * 0.52, 0, s * 0.18, s * 0.05, '#7a4a2b');
    tri(g, s * 0.04, -s * 0.5, s * 0.04, s * 0.1, s * 0.4, s * 0.1, '#ffffff');
    tri(g, -s * 0.04, -s * 0.42, -s * 0.04, s * 0.1, -s * 0.32, s * 0.1, c);
    g.beginPath();
    g.moveTo(-s * 0.48, s * 0.16); g.lineTo(s * 0.48, s * 0.16);
    g.lineTo(s * 0.32, s * 0.42); g.lineTo(-s * 0.32, s * 0.42); g.closePath();
    g.fillStyle = c; g.fill();
    tri(g, 0, -s * 0.52, s * 0.2, -s * 0.44, 0, -s * 0.36, '#ef476f');
  },
  lighthouse(g, s, c) {
    g.beginPath();
    g.moveTo(-s * 0.2, s * 0.52); g.lineTo(-s * 0.13, -s * 0.3);
    g.lineTo(s * 0.13, -s * 0.3); g.lineTo(s * 0.2, s * 0.52); g.closePath();
    g.fillStyle = '#ffffff'; g.fill();
    g.save(); g.clip();
    rr(g, -s * 0.22, -s * 0.12, s * 0.44, s * 0.17, 0, c);
    rr(g, -s * 0.22, s * 0.22, s * 0.44, s * 0.17, 0, c);
    g.restore();
    rr(g, -s * 0.16, -s * 0.46, s * 0.32, s * 0.17, 2, '#33415c');
    circ(g, 0, -s * 0.375, s * 0.07, '#ffe9a8');
    tri(g, -s * 0.2, -s * 0.46, 0, -s * 0.62, s * 0.2, -s * 0.46, c);
    rr(g, -s * 0.06, s * 0.3, s * 0.12, s * 0.22, s * 0.05, '#33415c');
  },
  balloon(g, s, c) {
    ell(g, 0, -s * 0.18, s * 0.3, s * 0.36, c);
    ell(g, -s * 0.11, -s * 0.3, s * 0.1, s * 0.16, '#ffffff66');
    tri(g, -s * 0.06, s * 0.16, s * 0.06, s * 0.16, 0, s * 0.26, c);
    g.beginPath(); g.moveTo(0, s * 0.26);
    g.bezierCurveTo(s * 0.14, s * 0.38, -s * 0.14, s * 0.46, 0, s * 0.62);
    g.lineWidth = s * 0.03; g.strokeStyle = '#5b3a29'; g.stroke();
  },
  kite(g, s, c) {
    tri(g, 0, -s * 0.5, s * 0.34, -s * 0.05, 0, s * 0.42, c);
    tri(g, 0, -s * 0.5, -s * 0.34, -s * 0.05, 0, s * 0.42, '#ffd166');
    seg(g, -s * 0.34, -s * 0.05, s * 0.34, -s * 0.05, s * 0.03, '#ffffff88');
    g.beginPath(); g.moveTo(0, s * 0.42);
    g.bezierCurveTo(s * 0.2, s * 0.58, -s * 0.16, s * 0.7, s * 0.04, s * 0.9);
    g.lineWidth = s * 0.03; g.strokeStyle = '#5b3a29'; g.stroke();
    tri(g, s * 0.1, s * 0.56, s * 0.24, s * 0.62, s * 0.08, s * 0.68, '#ef476f');
    tri(g, -s * 0.14, s * 0.72, s * 0.0, s * 0.78, -s * 0.16, s * 0.84, '#06d6a0');
  },
  umbrella(g, s, c) {
    g.beginPath(); g.arc(0, s * 0.05, s * 0.48, Math.PI, 0); g.closePath();
    g.fillStyle = c; g.fill();
    g.beginPath(); g.moveTo(0, -s * 0.43); g.lineTo(-s * 0.16, s * 0.05); g.lineTo(s * 0.16, s * 0.05);
    g.closePath(); g.fillStyle = '#ffffff55'; g.fill();
    seg(g, 0, -s * 0.5, 0, -s * 0.42, s * 0.04, '#33415c');
    g.beginPath(); g.moveTo(0, s * 0.05); g.lineTo(0, s * 0.42);
    g.arc(-s * 0.09, s * 0.42, s * 0.09, 0, Math.PI);
    g.lineWidth = s * 0.05; g.strokeStyle = '#33415c'; g.stroke();
  },
  snowman(g, s, c) {
    circ(g, 0, s * 0.26, s * 0.3, '#ffffff');
    circ(g, 0, -s * 0.18, s * 0.21, '#ffffff');
    circ(g, -s * 0.07, -s * 0.24, s * 0.028, '#22223b');
    circ(g, s * 0.07, -s * 0.24, s * 0.028, '#22223b');
    tri(g, 0, -s * 0.17, s * 0.24, -s * 0.12, 0, -s * 0.1, '#fb8500');
    rr(g, -s * 0.2, -s * 0.06, s * 0.4, s * 0.11, s * 0.05, c);
    rr(g, s * 0.08, s * 0.02, s * 0.12, s * 0.26, s * 0.05, c);
    circ(g, 0, s * 0.18, s * 0.035, '#22223b');
    circ(g, 0, s * 0.32, s * 0.035, '#22223b');
    seg(g, -s * 0.26, s * 0.14, -s * 0.48, -s * 0.06, s * 0.045, '#7a4a2b');
    seg(g, s * 0.26, s * 0.14, s * 0.48, -s * 0.1, s * 0.045, '#7a4a2b');
  },
  pumpkin(g, s, c) {
    ell(g, 0, s * 0.08, s * 0.42, s * 0.34, c);
    ell(g, 0, s * 0.08, s * 0.24, s * 0.34, '#00000018');
    ell(g, 0, s * 0.08, s * 0.42, s * 0.34, '#00000000');
    rr(g, -s * 0.05, -s * 0.36, s * 0.1, s * 0.16, 3, '#2e7d46');
    tri(g, -s * 0.2, -s * 0.02, -s * 0.08, -s * 0.02, -s * 0.14, s * 0.1, '#3b2314');
    tri(g, s * 0.08, -s * 0.02, s * 0.2, -s * 0.02, s * 0.14, s * 0.1, '#3b2314');
    g.beginPath(); g.arc(0, s * 0.12, s * 0.18, 0.25, Math.PI - 0.25);
    g.lineWidth = s * 0.05; g.strokeStyle = '#3b2314'; g.stroke();
  },
  fish(g, s, c) {
    ell(g, -s * 0.05, 0, s * 0.36, s * 0.22, c);
    tri(g, s * 0.24, 0, s * 0.52, -s * 0.26, s * 0.52, s * 0.26, c);
    tri(g, -s * 0.05, -s * 0.18, s * 0.12, -s * 0.36, s * 0.16, -s * 0.14, c);
    ell(g, -s * 0.02, s * 0.05, s * 0.13, s * 0.08, '#ffffff66', 0.5);
    circ(g, -s * 0.26, -s * 0.05, s * 0.055, '#ffffff');
    circ(g, -s * 0.27, -s * 0.05, s * 0.03, '#14213d');
    g.beginPath(); g.arc(-s * 0.34, s * 0.06, s * 0.07, -0.6, 1.2);
    g.lineWidth = s * 0.03; g.strokeStyle = '#14213d'; g.stroke();
  },
  turtle(g, s, c) {
    ell(g, 0, s * 0.05, s * 0.42, s * 0.3, c);
    ell(g, 0, s * 0.02, s * 0.3, s * 0.21, '#ffffff33');
    circ(g, -s * 0.12, -s * 0.04, s * 0.09, '#00000022');
    circ(g, s * 0.14, s * 0.1, s * 0.09, '#00000022');
    circ(g, s * 0.5, -s * 0.08, s * 0.13, '#8ac926');
    circ(g, s * 0.54, -s * 0.12, s * 0.03, '#14213d');
    ell(g, -s * 0.34, s * 0.32, s * 0.16, s * 0.08, '#8ac926', 0.6);
    ell(g, s * 0.34, s * 0.32, s * 0.16, s * 0.08, '#8ac926', -0.6);
  },
  coral(g, s, c) {
    g.lineCap = 'round';
    const branch = (x, y, a, len, w) => {
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      seg(g, x, y, x2, y2, w, c); circ(g, x2, y2, w * 0.62, c);
      if (len > s * 0.16) { branch(x2, y2, a - 0.55, len * 0.68, w * 0.72); branch(x2, y2, a + 0.5, len * 0.62, w * 0.72); }
    };
    branch(0, s * 0.5, -Math.PI / 2, s * 0.42, s * 0.13);
    branch(-s * 0.2, s * 0.5, -Math.PI / 2 - 0.4, s * 0.3, s * 0.1);
    branch(s * 0.2, s * 0.5, -Math.PI / 2 + 0.4, s * 0.3, s * 0.1);
  },
  rocket(g, s, c) {
    ell(g, 0, -s * 0.08, s * 0.2, s * 0.42, '#f1faee');
    tri(g, -s * 0.2, -s * 0.28, 0, -s * 0.56, s * 0.2, -s * 0.28, c);
    circ(g, 0, -s * 0.14, s * 0.1, '#457b9d');
    circ(g, 0, -s * 0.14, s * 0.07, '#a8dadc');
    tri(g, -s * 0.18, s * 0.08, -s * 0.42, s * 0.4, -s * 0.16, s * 0.34, c);
    tri(g, s * 0.18, s * 0.08, s * 0.42, s * 0.4, s * 0.16, s * 0.34, c);
    tri(g, -s * 0.11, s * 0.36, 0, s * 0.66, s * 0.11, s * 0.36, '#fb8500');
    tri(g, -s * 0.06, s * 0.36, 0, s * 0.56, s * 0.06, s * 0.36, '#ffd166');
  },
  planet(g, s, c) {
    circ(g, 0, 0, s * 0.32, c);
    circ(g, -s * 0.12, -s * 0.1, s * 0.09, '#ffffff44');
    circ(g, s * 0.14, s * 0.12, s * 0.07, '#00000022');
    circ(g, s * 0.05, -s * 0.2, s * 0.05, '#00000022');
    g.beginPath(); g.ellipse(0, s * 0.05, s * 0.54, s * 0.15, -0.32, 0, Math.PI * 2);
    g.lineWidth = s * 0.07; g.strokeStyle = '#ffd166'; g.stroke();
  },
  satellite(g, s, c) {
    rr(g, -s * 0.14, -s * 0.14, s * 0.28, s * 0.28, 3, c);
    rr(g, -s * 0.58, -s * 0.13, s * 0.36, s * 0.26, 2, '#457b9d');
    rr(g, s * 0.22, -s * 0.13, s * 0.36, s * 0.26, 2, '#457b9d');
    seg(g, -s * 0.4, -s * 0.13, -s * 0.4, s * 0.13, s * 0.025, '#a8dadc');
    seg(g, s * 0.4, -s * 0.13, s * 0.4, s * 0.13, s * 0.025, '#a8dadc');
    seg(g, 0, s * 0.14, s * 0.16, s * 0.36, s * 0.04, '#c9ced6');
    circ(g, s * 0.19, s * 0.4, s * 0.06, '#ef476f');
    circ(g, 0, 0, s * 0.06, '#ffe9a8');
  },
  tent(g, s, c) {
    tri(g, -s * 0.52, s * 0.42, 0, -s * 0.44, s * 0.52, s * 0.42, c);
    tri(g, -s * 0.2, s * 0.42, 0, -s * 0.14, s * 0.2, s * 0.42, '#3b2314');
    tri(g, 0, -s * 0.14, s * 0.2, s * 0.42, s * 0.06, s * 0.42, '#ffd166');
    seg(g, 0, -s * 0.44, 0, -s * 0.6, s * 0.04, '#7a4a2b');
    tri(g, 0, -s * 0.6, s * 0.24, -s * 0.53, 0, -s * 0.46, '#ef476f');
  },
  campfire(g, s, c) {
    seg(g, -s * 0.34, s * 0.4, s * 0.3, s * 0.24, s * 0.11, '#7a4a2b');
    seg(g, s * 0.34, s * 0.4, -s * 0.3, s * 0.24, s * 0.11, '#5b3a29');
    tri(g, -s * 0.2, s * 0.3, 0, -s * 0.44, s * 0.2, s * 0.3, c);
    tri(g, -s * 0.12, s * 0.3, s * 0.04, -s * 0.2, s * 0.14, s * 0.3, '#ffd166');
    circ(g, -s * 0.3, -s * 0.3, s * 0.04, '#ffd166');
    circ(g, s * 0.26, -s * 0.42, s * 0.035, '#fb8500');
    circ(g, s * 0.05, -s * 0.56, s * 0.03, '#ffd166');
  },
  owl(g, s, c) {
    ell(g, 0, s * 0.05, s * 0.3, s * 0.4, c);
    ell(g, 0, s * 0.18, s * 0.19, s * 0.26, '#fff1d6');
    tri(g, -s * 0.28, -s * 0.26, -s * 0.12, -s * 0.44, -s * 0.05, -s * 0.24, c);
    tri(g, s * 0.28, -s * 0.26, s * 0.12, -s * 0.44, s * 0.05, -s * 0.24, c);
    circ(g, -s * 0.12, -s * 0.12, s * 0.11, '#ffffff');
    circ(g, s * 0.12, -s * 0.12, s * 0.11, '#ffffff');
    circ(g, -s * 0.12, -s * 0.12, s * 0.055, '#14213d');
    circ(g, s * 0.12, -s * 0.12, s * 0.055, '#14213d');
    tri(g, -s * 0.05, s * 0.0, s * 0.05, s * 0.0, 0, s * 0.1, '#fb8500');
  },
  torii(g, s, c) {
    rr(g, -s * 0.34, -s * 0.1, s * 0.11, s * 0.62, 2, c);
    rr(g, s * 0.23, -s * 0.1, s * 0.11, s * 0.62, 2, c);
    g.beginPath();
    g.moveTo(-s * 0.56, -s * 0.34); g.quadraticCurveTo(0, -s * 0.5, s * 0.56, -s * 0.34);
    g.lineTo(s * 0.5, -s * 0.2); g.quadraticCurveTo(0, -s * 0.34, -s * 0.5, -s * 0.2);
    g.closePath(); g.fillStyle = c; g.fill();
    rr(g, -s * 0.44, -s * 0.04, s * 0.88, s * 0.09, 2, c);
    rr(g, -s * 0.045, -s * 0.3, s * 0.09, s * 0.26, 2, c);
  },
  ferris(g, s, c, t) {
    seg(g, 0, 0, -s * 0.3, s * 0.56, s * 0.05, '#c9ced6');
    seg(g, 0, 0, s * 0.3, s * 0.56, s * 0.05, '#c9ced6');
    g.beginPath(); g.arc(0, 0, s * 0.46, 0, Math.PI * 2);
    g.lineWidth = s * 0.035; g.strokeStyle = c; g.stroke();
    const cols = ['#ef476f', '#ffd166', '#06d6a0', '#4cc9f0', '#f72585', '#ffb703', '#80ed99', '#b388ff'];
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + (t || 0) * 0.12;
      const x = Math.cos(a) * s * 0.46, y = Math.sin(a) * s * 0.46;
      seg(g, 0, 0, x, y, s * 0.02, '#ffffff77');
      rr(g, x - s * 0.075, y - s * 0.02, s * 0.15, s * 0.13, s * 0.04, cols[i]);
      circ(g, x, y - s * 0.05, s * 0.028, '#ffe9a8');
    }
    circ(g, 0, 0, s * 0.07, '#ffe9a8');
  },
  windmill(g, s, c, t) {
    g.beginPath();
    g.moveTo(-s * 0.2, s * 0.52); g.lineTo(-s * 0.11, -s * 0.18);
    g.lineTo(s * 0.11, -s * 0.18); g.lineTo(s * 0.2, s * 0.52); g.closePath();
    g.fillStyle = '#fff4e0'; g.fill();
    tri(g, -s * 0.16, -s * 0.18, 0, -s * 0.36, s * 0.16, -s * 0.18, c);
    rr(g, -s * 0.06, s * 0.26, s * 0.12, s * 0.26, s * 0.05, '#7a4a2b');
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.5 + (t || 0) * 0.25;
      const x = Math.cos(a) * s * 0.42, y = -s * 0.2 + Math.sin(a) * s * 0.42;
      seg(g, 0, -s * 0.2, x, y, s * 0.035, '#8a5a33');
      ell(g, x, y, s * 0.13, s * 0.06, '#ffffff', a + Math.PI / 2);
    }
    circ(g, 0, -s * 0.2, s * 0.05, c);
  },
  stall(g, s, c) {
    rr(g, -s * 0.42, s * 0.02, s * 0.84, s * 0.44, 3, '#8a5a33');
    rr(g, -s * 0.42, s * 0.02, s * 0.84, s * 0.1, 2, '#a9713f');
    for (let i = 0; i < 5; i++)
      rr(g, -s * 0.5 + i * s * 0.2, -s * 0.42, s * 0.2, s * 0.3, 2, i % 2 ? '#ffffff' : c);
    for (let i = 0; i < 5; i++)
      circ(g, -s * 0.4 + i * s * 0.2, -s * 0.12, s * 0.1, i % 2 ? '#ffffff' : c);
    seg(g, -s * 0.44, -s * 0.12, -s * 0.44, s * 0.46, s * 0.045, '#5b3a29');
    seg(g, s * 0.44, -s * 0.12, s * 0.44, s * 0.46, s * 0.045, '#5b3a29');
    circ(g, -s * 0.26, -s * 0.02, s * 0.07, '#ef476f');
    circ(g, -s * 0.08, -s * 0.02, s * 0.07, '#ffd166');
    circ(g, s * 0.1, -s * 0.02, s * 0.07, '#06d6a0');
    circ(g, s * 0.28, -s * 0.02, s * 0.07, '#4cc9f0');
  },
  bench(g, s, c) {
    rr(g, -s * 0.48, -s * 0.3, s * 0.96, s * 0.1, 3, c);
    rr(g, -s * 0.48, -s * 0.12, s * 0.96, s * 0.1, 3, c);
    rr(g, -s * 0.5, s * 0.08, s, s * 0.11, 3, c);
    rr(g, -s * 0.42, s * 0.19, s * 0.09, s * 0.3, 2, '#33415c');
    rr(g, s * 0.33, s * 0.19, s * 0.09, s * 0.3, 2, '#33415c');
  },
  cat(g, s, c) {
    ell(g, 0, s * 0.18, s * 0.3, s * 0.26, c);
    circ(g, -s * 0.2, -s * 0.14, s * 0.19, c);
    tri(g, -s * 0.36, -s * 0.26, -s * 0.33, -s * 0.46, -s * 0.18, -s * 0.32, c);
    tri(g, -s * 0.16, -s * 0.32, -s * 0.05, -s * 0.46, -s * 0.02, -s * 0.24, c);
    circ(g, -s * 0.27, -s * 0.16, s * 0.03, '#14213d');
    circ(g, -s * 0.13, -s * 0.16, s * 0.03, '#14213d');
    tri(g, -s * 0.23, -s * 0.08, -s * 0.17, -s * 0.08, -s * 0.2, -s * 0.03, '#ef476f');
    g.beginPath(); g.moveTo(s * 0.28, s * 0.3);
    g.quadraticCurveTo(s * 0.56, s * 0.24, s * 0.5, -s * 0.12);
    g.lineWidth = s * 0.09; g.strokeStyle = c; g.lineCap = 'round'; g.stroke();
    ell(g, -s * 0.16, s * 0.44, s * 0.13, s * 0.06, c);
    ell(g, s * 0.16, s * 0.44, s * 0.13, s * 0.06, c);
  },
  butterfly(g, s, c) {
    ell(g, -s * 0.24, -s * 0.14, s * 0.26, s * 0.17, c, -0.6);
    ell(g, s * 0.24, -s * 0.14, s * 0.26, s * 0.17, c, 0.6);
    ell(g, -s * 0.2, s * 0.16, s * 0.2, s * 0.13, c, 0.5);
    ell(g, s * 0.2, s * 0.16, s * 0.2, s * 0.13, c, -0.5);
    ell(g, 0, 0, s * 0.06, s * 0.3, '#33324a');
    circ(g, -s * 0.26, -s * 0.16, s * 0.05, '#ffffffaa');
    circ(g, s * 0.26, -s * 0.16, s * 0.05, '#ffffffaa');
    seg(g, 0, -s * 0.28, -s * 0.18, -s * 0.46, s * 0.03, '#33324a');
    seg(g, 0, -s * 0.28, s * 0.18, -s * 0.46, s * 0.03, '#33324a');
  },
  gift(g, s, c) {
    rr(g, -s * 0.36, -s * 0.12, s * 0.72, s * 0.56, 3, c);
    rr(g, -s * 0.42, -s * 0.28, s * 0.84, s * 0.18, 3, c);
    rr(g, -s * 0.07, -s * 0.28, s * 0.14, s * 0.72, 2, '#ffd166');
    ell(g, -s * 0.16, -s * 0.4, s * 0.16, s * 0.09, '#ffd166', -0.5);
    ell(g, s * 0.16, -s * 0.4, s * 0.16, s * 0.09, '#ffd166', 0.5);
  },
  flag(g, s, c) {
    seg(g, -s * 0.3, s * 0.52, -s * 0.3, -s * 0.52, s * 0.05, '#8a5a33');
    g.beginPath();
    g.moveTo(-s * 0.3, -s * 0.52);
    g.quadraticCurveTo(s * 0.05, -s * 0.42, s * 0.44, -s * 0.5);
    g.lineTo(s * 0.44, -s * 0.16);
    g.quadraticCurveTo(s * 0.05, -s * 0.08, -s * 0.3, -s * 0.18);
    g.closePath(); g.fillStyle = c; g.fill();
    star(g, s * 0.06, -s * 0.32, s * 0.1, '#ffffff');
  },
  sign(g, s, c) {
    rr(g, -s * 0.05, -s * 0.05, s * 0.1, s * 0.56, 2, '#7a4a2b');
    rr(g, -s * 0.44, -s * 0.46, s * 0.88, s * 0.42, s * 0.08, c);
    rr(g, -s * 0.36, -s * 0.38, s * 0.72, s * 0.26, s * 0.05, '#fff8e6');
    circ(g, -s * 0.18, -s * 0.25, s * 0.06, '#ef476f');
    seg(g, -s * 0.04, -s * 0.25, s * 0.26, -s * 0.25, s * 0.05, '#33415c');
  },
  anchor(g, s, c) {
    circ(g, 0, -s * 0.42, s * 0.11, '#00000000');
    g.beginPath(); g.arc(0, -s * 0.42, s * 0.11, 0, Math.PI * 2);
    g.lineWidth = s * 0.06; g.strokeStyle = c; g.stroke();
    seg(g, 0, -s * 0.31, 0, s * 0.42, s * 0.08, c);
    seg(g, -s * 0.26, -s * 0.18, s * 0.26, -s * 0.18, s * 0.07, c);
    g.beginPath(); g.arc(0, s * 0.05, s * 0.38, 0.35, Math.PI - 0.35);
    g.lineWidth = s * 0.08; g.strokeStyle = c; g.stroke();
    tri(g, -s * 0.44, s * 0.16, -s * 0.28, s * 0.3, -s * 0.24, s * 0.08, c);
    tri(g, s * 0.44, s * 0.16, s * 0.28, s * 0.3, s * 0.24, s * 0.08, c);
  },
  treasure(g, s, c) {
    rr(g, -s * 0.44, -s * 0.05, s * 0.88, s * 0.46, 4, '#8a5a33');
    g.beginPath(); g.arc(0, -s * 0.05, s * 0.44, Math.PI, 0); g.closePath();
    g.fillStyle = c; g.fill();
    rr(g, -s * 0.07, -s * 0.44, s * 0.14, s * 0.85, 2, '#ffd166');
    rr(g, -s * 0.09, -s * 0.12, s * 0.18, s * 0.22, 3, '#ffd166');
    circ(g, 0, -s * 0.02, s * 0.045, '#7a4a2b');
    circ(g, -s * 0.3, s * 0.46, s * 0.07, '#ffd166');
    circ(g, s * 0.32, s * 0.48, s * 0.06, '#ffd166');
    star(g, s * 0.18, s * 0.44, s * 0.07, '#fff3b0');
  },
  comet(g, s, c) {
    for (let i = 0; i < 3; i++)
      seg(g, s * 0.18, -s * 0.05 + i * s * 0.11, -s * 0.52, -s * 0.34 + i * s * 0.2, s * (0.07 - i * 0.015), c + 'aa');
    circ(g, s * 0.26, 0, s * 0.19, c);
    circ(g, s * 0.26, 0, s * 0.12, '#ffffff');
  },
  snowflake(g, s, c) {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      seg(g, 0, 0, Math.cos(a) * s * 0.44, Math.sin(a) * s * 0.44, s * 0.06, c);
      const bx = Math.cos(a) * s * 0.28, by = Math.sin(a) * s * 0.28;
      seg(g, bx, by, bx + Math.cos(a - 0.7) * s * 0.16, by + Math.sin(a - 0.7) * s * 0.16, s * 0.045, c);
      seg(g, bx, by, bx + Math.cos(a + 0.7) * s * 0.16, by + Math.sin(a + 0.7) * s * 0.16, s * 0.045, c);
    }
    circ(g, 0, 0, s * 0.08, c);
  },
  bubble(g, s, c) {
    circ(g, 0, 0, s * 0.4, c + '33');
    g.beginPath(); g.arc(0, 0, s * 0.4, 0, Math.PI * 2);
    g.lineWidth = s * 0.045; g.strokeStyle = c + 'cc'; g.stroke();
    ell(g, -s * 0.15, -s * 0.17, s * 0.11, s * 0.06, '#ffffffcc', -0.7);
  },
  leaf(g, s, c) {
    g.beginPath();
    g.moveTo(0, -s * 0.48);
    g.quadraticCurveTo(s * 0.44, -s * 0.1, 0, s * 0.42);
    g.quadraticCurveTo(-s * 0.44, -s * 0.1, 0, -s * 0.48);
    g.fillStyle = c; g.fill();
    seg(g, 0, -s * 0.42, 0, s * 0.55, s * 0.04, '#7a4a2b');
  },
  heart(g, s, c) { heart(g, 0, 0, s * 0.42, c); heart(g, -s * 0.13, -s * 0.16, s * 0.12, '#ffffff66'); },
  gem(g, s, c) {
    tri(g, -s * 0.4, -s * 0.16, s * 0.4, -s * 0.16, 0, s * 0.46, c);
    tri(g, -s * 0.4, -s * 0.16, -s * 0.18, -s * 0.4, s * 0.18, -s * 0.4, c);
    tri(g, s * 0.4, -s * 0.16, s * 0.18, -s * 0.4, -s * 0.18, -s * 0.4, '#ffffff55');
    tri(g, -s * 0.18, -s * 0.16, s * 0.18, -s * 0.16, 0, s * 0.46, '#ffffff33');
  },
};

export const ELEMENT_KINDS = Object.keys(PAINTERS);

// el: {kind, x, y, s, c, f} — f = -1 mirrors horizontally.
export function drawElement(g, el, t = 0) {
  const painter = PAINTERS[el.kind];
  if (!painter) return;
  g.save();
  g.translate(el.x, el.y);
  if (el.f) g.scale(-1, 1);
  if (el.rot) g.rotate(el.rot);
  painter(g, el.s, el.c || '#ffd166', t);
  g.restore();
}
