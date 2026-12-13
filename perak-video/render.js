'use strict';
// 《银色的地方》— every frame of this film is drawn here, procedurally, on a 2D canvas.
// renderFrame(t) is pure: the same t always gives the same picture.

const W = 1920, H = 1080, BAR = 100;
const main = document.getElementById('c');
const M = main.getContext('2d');

// ---------------------------------------------------------------- utilities
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeIO = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
const TAU = Math.PI * 2;
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
function hex(h) { if (Array.isArray(h)) return h; const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function col(h, a = 1) { const [r, g, b] = hex(h); return `rgba(${r | 0},${g | 0},${b | 0},${a})`; }
function mixc(a, b, t) { const A = hex(a), B = hex(b); return A.map((v, i) => lerp(v, B[i], clamp(t))); }
function noise1(seed) { const r = rng(seed); const N = 1024; const v = new Float32Array(N); for (let i = 0; i < N; i++) v[i] = r(); return x => { const i = Math.floor(x), f = x - i; const a = v[((i % N) + N) % N], b = v[(((i + 1) % N) + N) % N]; const u = f * f * (3 - 2 * f); return a + (b - a) * u; }; }
function fbm1(seed, oct = 4) { const ns = []; for (let o = 0; o < oct; o++) ns.push(noise1(seed * 7 + o * 131)); return x => { let s = 0, a = 1, f = 1, n = 0; for (let o = 0; o < oct; o++) { s += a * ns[o](x * f); n += a; a *= .5; f *= 2.03; } return s / n; }; }
function vgrad(g, y0, y1, stops) { const gr = g.createLinearGradient(0, y0, 0, y1); for (const [o, c] of stops) gr.addColorStop(o, c); return gr; }
function hgrad(g, x0, x1, stops) { const gr = g.createLinearGradient(x0, 0, x1, 0); for (const [o, c] of stops) gr.addColorStop(o, c); return gr; }
function fillSky(g, stops, y0 = 0, y1 = H) { g.fillStyle = vgrad(g, y0, y1, stops); g.fillRect(-10, -10, W + 20, H + 20); }
function glow(g, x, y, r, c, a = 1, comp = 'lighter') {
  if (a <= 0.001) return;
  g.save(); g.globalCompositeOperation = comp;
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, col(c, a)); gr.addColorStop(.25, col(c, a * .45)); gr.addColorStop(.6, col(c, a * .12)); gr.addColorStop(1, col(c, 0));
  g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore();
}
function ellipse(g, x, y, rx, ry, rot = 0) { g.beginPath(); g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot, 0, TAU); }
function blurCopy(src, px) { const c = mk(src.width, src.height), g = c.getContext('2d'); g.filter = `blur(${px}px)`; g.drawImage(src, 0, 0); return c; }

// soft noise texture for fog, mist and steam
function cloudTex(seed, w, h, cells, alphaPow = 1.6) {
  const c = mk(w, h), g = c.getContext('2d'); const r = rng(seed);
  for (let o = 0; o < 4; o++) {
    const cw = Math.max(2, Math.round(cells * Math.pow(2, o))), ch = Math.max(2, Math.round(cw * h / w));
    const s = mk(cw, ch), sg = s.getContext('2d'); const id = sg.createImageData(cw, ch);
    for (let i = 0; i < cw * ch; i++) { id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = 255; id.data[i * 4 + 3] = Math.pow(r(), alphaPow) * 255; }
    sg.putImageData(id, 0, 0);
    g.globalAlpha = 0.55 / (o + 1); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.filter = `blur(${(w / cw) * 0.5}px)`; g.drawImage(s, 0, 0, w, h);
  }
  return c;
}
// horizontal band of fog, tinted
function fogBand(seed, w, h, tint) {
  const tex = cloudTex(seed, w, h, 22);
  const c = mk(w, h), g = c.getContext('2d');
  g.fillStyle = tint; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(tex, 0, 0);
  g.fillStyle = vgrad(g, 0, h, [[0, 'rgba(0,0,0,0)'], [.45, 'rgba(0,0,0,1)'], [.6, 'rgba(0,0,0,1)'], [1, 'rgba(0,0,0,0)']]);
  g.fillRect(0, 0, w, h);
  // keep it soft at the band core too
  g.globalCompositeOperation = 'source-over';
  return c;
}
function drawFog(g, fog, y, offset, a) {
  if (a <= 0) return;
  const fw = fog.width; let x = -(((offset % fw) + fw) % fw);
  g.save(); g.globalAlpha = a;
  for (; x < W + 40; x += fw) g.drawImage(fog, x, y);
  g.restore();
}

// ---------------------------------------------------------------- shared elements
// limestone karst towers, the signature skyline of the Kinta Valley
function karst(o) {
  const { seed, w = 2600, base, n, hMin, hMax, wMin, wMax, top, bottom, tex = 0, rim = null, green = 0 } = o;
  const c = mk(w, H), g = c.getContext('2d'); const r = rng(seed); const nz = fbm1(seed + 3, 5);
  const tw = [];
  for (let i = 0; i < n; i++) tw.push({ cx: (i + .5 + (r() - .5) * .9) * w / n, hh: lerp(hMin, hMax, r()), ww: lerp(wMin, wMax, r()), p: lerp(1.7, 2.8, r()), sk: (r() - .5) * .6 });
  const ys = new Float32Array(w + 1); let minY = H;
  for (let x = 0; x <= w; x++) {
    let y = base - nz(x * .003) * 40;
    for (const t of tw) {
      let u = (x - t.cx) / t.ww; u = u < 0 ? u * (1 + t.sk) : u * (1 - t.sk);
      if (Math.abs(u) < 1) { const prof = Math.pow(1 - Math.pow(Math.abs(u), t.p), 1 / t.p); const yy = base - t.hh * prof * (0.9 + 0.2 * nz(x * .02 + t.cx)); if (yy < y) y = yy; }
    }
    y += (nz(x * .06 + 99) - .5) * 10 + (nz(x * .5 + 7) - .5) * 3;
    ys[x] = y; if (y < minY) minY = y;
  }
  g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= w; x++) g.lineTo(x, ys[x]); g.lineTo(w, H); g.closePath();
  g.fillStyle = vgrad(g, minY, base + 80, [[0, top], [1, bottom]]); g.fill();
  if (tex > 0 || green > 0) {
    g.save(); g.clip();
    for (let i = 0; i < w * .1 * tex; i++) { // faint vertical streaks on limestone
      const x = r() * w | 0, y0 = ys[x] + 10 + r() * 80, len = 15 + r() * 110;
      g.strokeStyle = r() < .5 ? `rgba(255,255,255,${.015 + r() * .03})` : `rgba(0,0,0,${.025 + r() * .045})`;
      g.lineWidth = 1 + r() * 2.5; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + (r() - .5) * 5, y0 + len); g.stroke();
    }
    const fc = mixc(bottom, '#22342a', .55);
    for (let x = 0; x < w; x += 2) { // jungle clinging to the tops and ledges
      if (r() > green) continue;
      const y = ys[x] + 1 + Math.pow(r(), 3) * 55; const rr = 1.5 + r() * 4.5;
      g.fillStyle = col(mixc(fc, bottom, r() * .5), .25 + r() * .35); ellipse(g, x, y, rr * 1.4, rr); g.fill();
    }
    g.restore();
  }
  if (rim) { g.strokeStyle = rim; g.lineWidth = 1.6; g.beginPath(); for (let x = 0; x <= w; x++) { if (x === 0) g.moveTo(x, ys[x]); else g.lineTo(x, ys[x]); } g.stroke(); }
  return { c, ys, w };
}

// a gentle horizon ridge (rounded hills, tree lines)
function ridge(o) {
  const { seed, w = 2600, base, amp, freq = .004, top, bottom, bumps = 0, bumpR = 10 } = o;
  const c = mk(w, H), g = c.getContext('2d'); const nz = fbm1(seed, 5); const r = rng(seed + 1);
  const ys = new Float32Array(w + 1);
  for (let x = 0; x <= w; x++) ys[x] = base - nz(x * freq) * amp;
  g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= w; x++) g.lineTo(x, ys[x]); g.lineTo(w, H); g.closePath();
  g.fillStyle = vgrad(g, base - amp, base + 60, [[0, top], [1, bottom]]); g.fill();
  if (bumps) { g.fillStyle = top; for (let i = 0; i < bumps; i++) { const x = r() * w | 0; const rr = bumpR * (.5 + r()); ellipse(g, x, ys[x] + rr * .4, rr, rr * .8); g.fill(); } }
  return { c, ys };
}

// "the light": the small glow that travels through the whole film
function orb(g, x, y, s = 1, a = 1, warm = .5, t = 0) {
  if (a <= 0.01) return;
  const c = mixc('#dfe9f5', '#ffd48f', warm);
  glow(g, x, y, 150 * s, c, .22 * a);
  glow(g, x, y, 46 * s, c, .55 * a);
  glow(g, x, y, 12 * s, '#ffffff', .95 * a);
  g.save(); g.globalCompositeOperation = 'lighter'; g.translate(x, y); g.rotate(t * .25);
  for (let k = 0; k < 2; k++) {
    g.rotate(Math.PI / 2 * k + Math.PI / 4 * (k));
    const L = (70 + 10 * Math.sin(t * 3)) * s;
    const gr = g.createLinearGradient(-L, 0, L, 0);
    gr.addColorStop(0, col(c, 0)); gr.addColorStop(.5, col('#ffffff', .55 * a)); gr.addColorStop(1, col(c, 0));
    g.fillStyle = gr; g.fillRect(-L, -1, 2 * L, 2);
  }
  g.restore();
}

function bird(g, x, y, s, phase, c = '#1d2530') { // swiftlet / small bird
  const f = Math.sin(phase); g.save(); g.translate(x, y); g.scale(s, s);
  g.strokeStyle = c; g.lineWidth = 2.2 / s * s; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-14, -6 * f - 2); g.quadraticCurveTo(-6, -4 * f - 4, 0, 0); g.quadraticCurveTo(6, -4 * f - 4, 14, -6 * f - 2); g.stroke();
  g.restore();
}

function hornbill(g, x, y, s, phase, c = '#120c10', dir = -1) {
  g.save(); g.translate(x, y); g.scale(s * dir, s); g.fillStyle = c;
  // body
  ellipse(g, 0, 0, 46, 15, -.05); g.fill();
  // tail
  g.beginPath(); g.moveTo(-36, -4); g.lineTo(-104, -10); g.lineTo(-106, 6); g.lineTo(-36, 8); g.closePath(); g.fill();
  // neck + head
  g.beginPath(); g.moveTo(30, -8); g.quadraticCurveTo(52, -18, 64, -14); g.lineTo(66, -2); g.quadraticCurveTo(50, 2, 34, 8); g.closePath(); g.fill();
  // bill with casque
  g.beginPath(); g.moveTo(62, -14); g.quadraticCurveTo(92, -12, 112, 2); g.quadraticCurveTo(90, -2, 64, -2); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(60, -15); g.quadraticCurveTo(76, -30, 98, -14); g.quadraticCurveTo(80, -16, 62, -12); g.closePath(); g.fill();
  // wings (broad, slow beats)
  const f = Math.sin(phase);
  for (const side of [1, -.6]) {
    g.beginPath(); g.moveTo(-14, -4); g.quadraticCurveTo(0, -60 * f * side - 10, 18 + 10 * side, -110 * f * side - (side < 0 ? 0 : 6)); g.quadraticCurveTo(26, -40 * f * side, 22, -2); g.closePath();
    g.globalAlpha = side > 0 ? 1 : .85; g.fill();
  }
  g.restore();
}

function palm(g, bx, by, h, lean, s, sway, c) { // coconut palm silhouette
  g.save(); g.fillStyle = c; g.strokeStyle = c;
  const tx = bx + lean * h, ty = by - h;
  g.lineCap = 'round';
  // trunk as tapered curve
  const steps = 30;
  for (let i = 0; i < steps; i++) {
    const u0 = i / steps, u1 = (i + 1) / steps;
    const x0 = bx + lean * h * Math.pow(u0, 1.6) + sway * u0 * u0 * 8, y0 = by - h * u0;
    const x1 = bx + lean * h * Math.pow(u1, 1.6) + sway * u1 * u1 * 8, y1 = by - h * u1;
    g.lineWidth = lerp(22, 11, u0) * s; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  }
  const cx = tx + sway * 8, cy = ty;
  for (let k = 0; k < 11; k++) {
    const a = -Math.PI / 2 + (k / 10 - .5) * Math.PI * 1.9 + Math.sin(sway * .8 + k) * .05;
    const L = (150 + (k % 3) * 25) * s; const droop = .55 + .25 * Math.abs(Math.cos(a));
    const ex = cx + Math.cos(a) * L, ey = cy + Math.sin(a) * L * .55 + L * droop * .6;
    const mx = cx + Math.cos(a) * L * .5, my = cy + Math.sin(a) * L * .45 - 20 * s;
    g.lineWidth = 4 * s; g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
    // leaflets
    for (let j = 1; j < 16; j++) {
      const u = j / 16; const px = (1 - u) * (1 - u) * cx + 2 * (1 - u) * u * mx + u * u * ex; const py = (1 - u) * (1 - u) * cy + 2 * (1 - u) * u * my + u * u * ey;
      const ll = (38 - 24 * u) * s;
      g.lineWidth = 2.2 * s;
      g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a + 1.9) * ll * .5, py + ll); g.moveTo(px, py); g.lineTo(px + Math.cos(a - 1.9) * ll * .5, py + ll * .9); g.stroke();
    }
  }
  g.restore();
}

// water: mirror what is above y=hz into the rows below, with ripples
const TMP = mk(W, H);
function reflect(g, hz, lt, o = {}) {
  const { amp = 1, alpha = .6, squash = .92, step = 2, speed = 1, fade = 520 } = o;
  const tg = TMP.getContext('2d'); tg.clearRect(0, 0, W, H); tg.drawImage(g.canvas, 0, 0);
  g.save();
  for (let y = hz; y < H; y += step) {
    const d = y - hz; const sy = hz - d * squash - step; if (sy < 0) break;
    const dx = (Math.sin(y * .09 + lt * 2.3 * speed) * (1 + d * .03) + Math.sin(y * .031 - lt * 1.4 * speed) * 2.2) * amp;
    g.globalAlpha = alpha * (1 - .6 * clamp(d / fade));
    g.drawImage(TMP, 0, sy, W, step, dx, y, W, step);
  }
  g.restore();
}

function steam(g, x, y, lt, n, scale = 1, a = .14, seed = 1) {
  g.save(); g.globalCompositeOperation = 'screen'; g.lineCap = 'round';
  for (let k = 0; k < n; k++) {
    const ph = seed * 1.7 + k * 2.1;
    for (let pass = 0; pass < 3; pass++) {
      g.beginPath();
      for (let i = 0; i <= 26; i++) {
        const u = i / 26; const yy = y - u * 230 * scale;
        const xx = x + (k - (n - 1) / 2) * 16 * scale + Math.sin(u * 5.2 + lt * 1.6 + ph) * 22 * u * scale + Math.sin(u * 11 - lt * 2.3 + ph) * 6 * u * scale;
        if (i === 0) g.moveTo(xx, yy); else g.lineTo(xx, yy);
      }
      g.strokeStyle = `rgba(255,250,240,${a * [0.25, 0.4, 0.8][pass] * (0.75 + 0.25 * Math.sin(lt * 1.3 + ph))})`;
      g.lineWidth = [26, 14, 5][pass] * scale; g.stroke();
    }
  }
  g.restore();
}

// ---------------------------------------------------------------- text
function txt(g, s, x, y, o = {}) {
  const { font, color = '#fff', align = 'center', alpha = 1, ls = 0, shadow = 0, shadowColor = 'rgba(0,0,0,.65)', blur = 0, stroke = null } = o;
  if (alpha <= 0.003) return;
  g.save(); g.globalAlpha = clamp(alpha); g.font = font; g.textAlign = align; g.textBaseline = 'alphabetic'; g.letterSpacing = ls + 'px';
  if (shadow) { g.shadowColor = shadowColor; g.shadowBlur = shadow; }
  if (blur > .3) g.filter = `blur(${blur}px)`;
  const xx = align === 'center' ? x + ls / 2 : x;
  if (stroke) { g.strokeStyle = stroke[0]; g.lineWidth = stroke[1]; g.strokeText(s, xx, y); }
  g.fillStyle = color; g.fillText(s, xx, y); g.restore();
}
function fadeWin(t, a, b, fi = .5, fo = .5) { return sstep(a, a + fi, t) * (1 - sstep(b - fo, b, t)); }

// ================================================================ SCENES
const SC = {};

// 1 · DAWN over the karst towers -----------------------------------------
SC.dawn = {
  init() {
    this.L = [
      { k: karst({ seed: 11, base: 600, n: 10, hMin: 80, hMax: 200, wMin: 110, wMax: 200, top: '#c9d1d8', bottom: '#bcc5ce' }), par: .12, fog: 545, fa: .6 },
      { k: karst({ seed: 23, base: 665, n: 9, hMin: 130, hMax: 290, wMin: 120, wMax: 220, top: '#a9b4bf', bottom: '#97a3b0', tex: .3, green: .25 }), par: .25, fog: 610, fa: .55 },
      { k: karst({ seed: 37, base: 760, n: 7, hMin: 200, hMax: 390, wMin: 150, wMax: 250, top: '#808d9c', bottom: '#6a7787', tex: .6, green: .45, rim: 'rgba(245,232,212,.28)' }), par: .45, fog: 700, fa: .5 },
      { k: karst({ seed: 41, base: 890, n: 6, hMin: 250, hMax: 470, wMin: 170, wMax: 290, top: '#56626f', bottom: '#3a4552', tex: 1, green: .7, rim: 'rgba(255,232,205,.32)' }), par: .7, fog: 830, fa: .42 },
      { k: karst({ seed: 53, w: 2800, base: 1130, n: 7, hMin: 140, hMax: 330, wMin: 200, wMax: 340, top: '#1f2731', bottom: '#12171d', tex: 1, green: 1 }), par: 1, fog: null },
    ];
    this.fog = fogBand(71, 2600, 300, '#eef2f5');
    const r = rng(5);
    this.glints = Array.from({ length: 90 }, () => ({ x: r() * W, y: 380 + r() * 520, p: r() * TAU, s: .4 + r() * .9, v: 6 + r() * 14 }));
    this.birds = Array.from({ length: 7 }, (_, i) => ({ x0: -200 - r() * 600, y0: 260 + r() * 220, v: 70 + r() * 50, s: .5 + r() * .5, p: r() * TAU, f: 9 + r() * 4 }));
  },
  cam(lt, D) { return { z: 1.0 + .06 * easeIO(lt / D), x: -20 * easeIO(lt / D), y: 10 * easeIO(lt / D) }; },
  draw(g, lt, D) {
    const sun = sstep(0, 11, lt);
    fillSky(g, [[0, '#28333f'], [.42, '#6a7889'], [.72, '#c1c8cf'], [.9, '#eee6d8'], [1, '#f7e7cf']], 0, 700);
    glow(g, 1320, lerp(640, 560, sun), 900, '#ffcf98', .18 + .22 * sun);
    glow(g, 1320, lerp(640, 560, sun), 300, '#fff3df', .25 + .25 * sun);
    this.L.forEach((l, i) => {
      g.drawImage(l.k.c, -180 - lt * 16 * l.par, 0);
      if (l.fog) drawFog(g, this.fog, l.fog - 150, lt * 22 * (1.2 - l.par) + i * 517, l.fa);
    });
    // sun rays
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 6; k++) {
      const a = 2.3 + k * .16 + Math.sin(lt * .2 + k) * .02; const L = 1600;
      const gr = g.createLinearGradient(1320, 580, 1320 + Math.cos(a) * L, 580 + Math.sin(a) * L);
      gr.addColorStop(0, `rgba(255,236,210,${.06 * sun})`); gr.addColorStop(1, 'rgba(255,236,210,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(1320, 580); g.lineTo(1320 + Math.cos(a - .025) * L, 580 + Math.sin(a - .025) * L); g.lineTo(1320 + Math.cos(a + .025) * L, 580 + Math.sin(a + .025) * L); g.closePath(); g.fill();
    }
    g.restore();
    // silver glints drifting in the mist
    for (const p of this.glints) {
      const tw = Math.pow(.5 + .5 * Math.sin(lt * 2.2 * p.s + p.p), 3);
      const y = p.y - lt * p.v, x = p.x + Math.sin(lt * .5 + p.p) * 20;
      glow(g, x, y, 10 * p.s + 4, '#f2f6ff', .5 * tw * sstep(.5, 3, lt));
    }
    for (const b of this.birds) { const x = b.x0 + lt * b.v; bird(g, x, b.y0 + Math.sin(lt * .8 + b.p) * 18, b.s, lt * b.f + b.p, '#2a3340'); }
  },
  overlay(g, lt, D, t) {
    // the word that names the land
    const a0 = OFF + LINES[1].s - .15, a1 = 12.15;
    const a = fadeWin(t, a0, a1, 1.0, .9);
    if (a > 0) {
      const rise = (1 - easeOut((t - a0) / 1.6)) * 26;
      g.save();
      g.fillStyle = `rgba(10,14,20,${.25 * a})`; g.fillRect(0, 0, W, H);
      g.restore();
      // glyph with a moving silver sheen
      g.save(); g.globalAlpha = a; g.font = '900 300px "Noto Serif SC"'; g.textAlign = 'center';
      const sw = ((t - a0) / 2.2) % 1;
      const gr = g.createLinearGradient(760, 250, 1160, 560);
      gr.addColorStop(0, '#9aa4ae'); gr.addColorStop(clamp(sw - .12), '#c9d0d7'); gr.addColorStop(clamp(sw), '#ffffff'); gr.addColorStop(clamp(sw + .12), '#c9d0d7'); gr.addColorStop(1, '#8c96a1');
      g.shadowColor = 'rgba(220,235,255,.55)'; g.shadowBlur = 40 * a;
      if (t - a0 < 1.2) g.filter = `blur(${(1 - (t - a0) / 1.2) * 10}px)`;
      g.fillStyle = gr; g.fillText('银', W / 2, 560 + rise); g.restore();
      txt(g, 'PERAK', W / 2, 660 + rise * .6, { font: '600 58px "Cormorant Garamond"', color: '#eef2f6', alpha: a * sstep(a0 + .5, a0 + 1.5, t), ls: 30, shadow: 18 });
      txt(g, '马来语 · 银', W / 2, 718 + rise * .5, { font: '500 30px "LXGW WenKai"', color: '#d6dde4', alpha: a * sstep(a0 + .9, a0 + 1.9, t), ls: 10, shadow: 12 });
    }
  },
};

// 2 · TIN: a dredge resting on a mining pond ------------------------------
SC.tin = {
  init() {
    this.hz = 660;
    this.L = [
      karst({ seed: 61, base: this.hz + 4, n: 9, hMin: 90, hMax: 230, wMin: 120, wMax: 220, top: '#aab4be', bottom: '#a1acb7' }),
      karst({ seed: 67, base: this.hz + 4, n: 6, hMin: 140, hMax: 330, wMin: 160, wMax: 260, top: '#7d8a98', bottom: '#6f7c8a', tex: .4, green: .35, rim: 'rgba(240,235,220,.15)' }),
    ];
    this.fog = fogBand(73, 2600, 240, '#eef0f0');
    this.dredge = this.drawDredge();
    const r = rng(9);
    this.gl = Array.from({ length: 340 }, () => ({ x: r() * W, y: this.hz + 6 + Math.pow(r(), 1.4) * (H - this.hz), p: r() * TAU, s: r(), L: 6 + r() * 34 }));
    this.motes = Array.from({ length: 40 }, () => ({ x: 700 + r() * 700, y: this.hz - r() * 300, p: r() * TAU, v: 8 + r() * 16 }));
  },
  drawDredge() {
    const c = mk(W, H), g = c.getContext('2d'); const hz = this.hz; const r = rng(4);
    const dark = '#272c33', dark2 = '#20242a';
    g.fillStyle = dark; g.strokeStyle = dark; g.lineJoin = 'round';
    // stacker (tailings conveyor) at the back
    const truss = (x0, y0, x1, y1, th, n) => {
      const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L * th, ny = dx / L * th;
      g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.moveTo(x0 + nx, y0 + ny); g.lineTo(x1 + nx, y1 + ny); g.stroke();
      g.lineWidth = 2; g.beginPath();
      for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n; g.moveTo(x0 + dx * u0, y0 + dy * u0); g.lineTo(x0 + dx * u1 + nx, y0 + dy * u1 + ny); g.lineTo(x0 + dx * u1, y0 + dy * u1); }
      g.stroke();
    };
    truss(650, hz - 230, 300, hz - 80, 22, 18);
    g.lineWidth = 2; g.beginPath(); g.moveTo(720, hz - 380); g.lineTo(470, hz - 150); g.moveTo(720, hz - 380); g.lineTo(300, hz - 80); g.stroke();
    // hull
    g.beginPath(); g.moveTo(560, hz - 36); g.lineTo(1300, hz - 36); g.lineTo(1325, hz + 10); g.lineTo(540, hz + 10); g.closePath(); g.fill();
    // decks
    const box = (x, y, w, h) => { g.fillRect(x, y, w, h); };
    box(600, hz - 196, 650, 162); box(585, hz - 204, 680, 10);
    box(665, hz - 290, 500, 96); box(650, hz - 298, 530, 10);
    box(745, hz - 360, 310, 72); box(732, hz - 368, 336, 9);
    box(860, hz - 410, 90, 50);
    // gantry at the bow
    g.lineWidth = 9; g.beginPath(); g.moveTo(1150, hz - 296); g.lineTo(1185, hz - 500); g.moveTo(1235, hz - 296); g.lineTo(1255, hz - 500); g.stroke();
    g.lineWidth = 7; g.beginPath(); g.moveTo(1175, hz - 505); g.lineTo(1265, hz - 505); g.stroke();
    g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i < 6; i++) { const y0 = hz - 300 - i * 34; g.moveTo(1152 + i * 6, y0); g.lineTo(1250 - i * 3, y0 - 34); g.moveTo(1240 - i * 3, y0); g.lineTo(1158 + i * 6, y0 - 34); } g.stroke();
    // bucket ladder sloping into the pond
    const lx0 = 1170, ly0 = hz - 320, lx1 = 1660, ly1 = hz + 40;
    truss(lx0, ly0, lx1, ly1, 30, 22);
    g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 40; i++) { const u = i / 40; const x = lerp(lx0, lx1, u), y = lerp(ly0, ly1, u) - 30; g.rect(x - 7, y - 10, 14, 10); } g.fill();
    g.lineWidth = 2; g.beginPath(); g.moveTo(1220, hz - 505); g.lineTo(1450, hz - 165); g.moveTo(1240, hz - 505); g.lineTo(1560, hz - 80); g.stroke();
    // railings
    g.lineWidth = 1.5; g.beginPath();
    for (const [x0, x1, y] of [[590, 1262, hz - 222], [655, 1178, hz - 314], [737, 1064, hz - 384]]) { g.moveTo(x0, y); g.lineTo(x1, y); for (let x = x0; x <= x1; x += 18) { g.moveTo(x, y); g.lineTo(x, y + 16); } }
    g.stroke();
    // corrugation hints
    g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 1;
    g.beginPath(); for (let x = 604; x < 1248; x += 7) { g.moveTo(x, hz - 192); g.lineTo(x, hz - 40); } g.stroke();
    // rim light from the sky
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = hgrad(g, 500, 1700, [[0, 'rgba(180,190,205,.18)'], [.6, 'rgba(0,0,0,0)'], [1, 'rgba(255,220,180,.16)']]); g.fillRect(0, 0, W, H);
    g.fillStyle = vgrad(g, hz - 520, hz, [[0, 'rgba(200,210,225,.10)'], [1, 'rgba(0,0,0,.15)']]); g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over';
    // windows (lit dynamically)
    this.win = [];
    for (let x = 628; x < 1228; x += 44) this.win.push([x, hz - 168, 22, 30, r()]);
    for (let x = 690; x < 1140; x += 44) this.win.push([x, hz - 268, 20, 26, r()]);
    for (let x = 770; x < 1040; x += 44) this.win.push([x, hz - 344, 18, 22, r()]);
    g.fillStyle = dark2; for (const w of this.win) g.fillRect(w[0], w[1], w[2], w[3]);
    return c;
  },
  cam(lt, D) { return { z: 1.02 + .05 * easeIO(lt / D), x: 30 - 50 * easeIO(lt / D), y: 0 }; },
  draw(g, lt, D, t) {
    const hz = this.hz;
    const quiet = sstep(OFF + LINES[3].s - this.s0 + .2, OFF + LINES[3].s - this.s0 + 2.2, lt); // "矿场安静了"
    fillSky(g, [[0, '#1f2935'], [.5, '#6f7d8c'], [.85, '#cfd2cf'], [1, '#e9e2d3']], 0, hz);
    glow(g, 1480, hz - 140, 700, '#ffd7a6', .22 - .1 * quiet);
    g.drawImage(this.L[0].c, -200 - lt * 4, 0);
    drawFog(g, this.fog, hz - 170, lt * 18, .45);
    g.drawImage(this.L[1].c, -320 - lt * 8, 0);
    drawFog(g, this.fog, hz - 130, lt * 26 + 800, .5);
    g.drawImage(this.dredge, 0, 0);
    // window lights fade out when the mine falls quiet
    for (const w of this.win) {
      const on = (1 - quiet) * (.55 + .45 * Math.sin(lt * 3 + w[4] * 20)) * (w[4] > .35 ? 1 : 0);
      if (on > .02) { g.fillStyle = `rgba(255,205,130,${.85 * on})`; g.fillRect(w[0], w[1], w[2], w[3]); glow(g, w[0] + w[2] / 2, w[1] + w[3] / 2, 30, '#ffc880', .25 * on); }
    }
    drawFog(g, this.fog, hz - 110, lt * 30 + 300, .35);
    // pond
    g.fillStyle = vgrad(g, hz, H, [[0, '#9aa3aa'], [1, '#2d353e']]); g.fillRect(0, hz, W, H - hz);
    reflect(g, hz, lt, { amp: .9, alpha: .78, speed: .8 });
    g.fillStyle = vgrad(g, hz, H, [[0, 'rgba(40,52,64,.05)'], [1, 'rgba(18,24,32,.55)']]); g.fillRect(0, hz, W, H - hz);
    // silver light on the water — strongest when "照得发亮"
    const shine = (.25 + .9 * sstep(.3, 3.2, lt)) * (1 - .75 * quiet);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const p of this.gl) {
      const f = Math.pow(.5 + .5 * Math.sin(lt * (2 + p.s * 3) + p.p), 4) * shine; if (f < .02) continue;
      const d = (p.y - hz) / (H - hz);
      g.fillStyle = `rgba(235,242,250,${.7 * f})`; g.fillRect(p.x + Math.sin(lt + p.p) * 6, p.y, p.L * (.4 + d), 1.5 + d * 2);
    }
    g.restore();
    for (const m of this.motes) { const y = m.y - lt * m.v; glow(g, m.x + Math.sin(lt + m.p) * 14, y, 10, '#e8eef6', .35 * shine * Math.pow(.5 + .5 * Math.sin(lt * 2 + m.p), 2)); }
    // dusk of the old mine
    g.fillStyle = `rgba(12,16,22,${.28 * quiet})`; g.fillRect(0, 0, W, H);
    // the light that stayed
    const ta = OFF + LINES[3].s - this.s0 + 2.4; // "可那道光"
    const u = clamp((lt - ta) / 1.6), v = clamp((lt - ta - 1.8) / (D - ta - 1.4));
    const ox = lerp(lerp(1010, 1060, easeOut(u)), 1560, easeIO(v)), oy = lerp(lerp(hz + 30, hz - 150, easeOut(u)), 300, easeIO(v));
    const oa = sstep(ta - .2, ta + .8, lt);
    if (oa > 0) { orb(g, ox, oy, .8 + .3 * u, oa, .3, lt); glow(g, ox, hz + (hz - oy) * .9, 60, '#e9f0ff', .25 * oa * (1 - v)); }
  },
};

// 3 · KOPI: Ipoh white coffee in an old kopitiam --------------------------
SC.kopi = {
  init() {
    const r = rng(21);
    // outside, seen through the arches: a bright street of pastel shophouses
    const out = mk(W, H), o = out.getContext('2d');
    o.fillStyle = vgrad(o, 0, H, [[0, '#fff8e6'], [.6, '#f6e8cc'], [1, '#e3d2b4']]); o.fillRect(0, 0, W, H);
    const fac = ['#a9c8b6', '#efe0bd', '#f2d39a', '#bcd0d8', '#e8c3b0', '#cfdcb6'];
    for (let i = 0; i < 9; i++) {
      const x = i * 230 - 40, w = 230; o.fillStyle = fac[i % fac.length]; o.fillRect(x, 140, w, 560);
      o.fillStyle = 'rgba(255,255,255,.35)'; o.fillRect(x, 140, w, 18);
      for (let k = 0; k < 2; k++) { const wx = x + 40 + k * 90; o.fillStyle = 'rgba(90,110,100,.35)'; o.fillRect(wx, 250, 60, 130); o.strokeStyle = 'rgba(255,255,255,.5)'; o.lineWidth = 3; for (let s = 0; s < 6; s++) { o.beginPath(); o.moveTo(wx, 260 + s * 20); o.lineTo(wx + 60, 260 + s * 20); o.stroke(); } }
      o.fillStyle = 'rgba(120,100,80,.25)'; o.fillRect(x + 20, 470, w - 40, 230);
    }
    o.fillStyle = 'rgba(255,248,230,.55)'; o.fillRect(0, 0, W, H);
    const outB = blurCopy(out, 5);
    // interior wall with three arches
    const bg = mk(W, H), g = bg.getContext('2d');
    g.drawImage(outB, 0, 0);
    const wall = mk(W, H), w = wall.getContext('2d');
    w.fillStyle = vgrad(w, 0, H, [[0, '#2d221b'], [.25, '#7a6550'], [.7, '#a38b6c'], [1, '#5a4737']]); w.fillRect(0, 0, W, H);
    w.globalCompositeOperation = 'destination-out';
    for (const cx of [330, 960, 1590]) { w.beginPath(); w.moveTo(cx - 230, 780); w.lineTo(cx - 230, 380); w.arc(cx, 380, 230, Math.PI, 0); w.lineTo(cx + 230, 780); w.closePath(); w.fill(); }
    w.globalCompositeOperation = 'source-over';
    // pillar shading and mouldings
    for (const px of [645, 1275]) { w.fillStyle = hgrad(w, px - 85, px + 85, [[0, 'rgba(255,240,215,.25)'], [.5, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.25)']]); w.fillRect(px - 85, 150, 170, 640); }
    w.fillStyle = 'rgba(30,20,14,.6)'; w.fillRect(0, 120, W, 26); w.fillRect(0, 0, W, 60);
    for (let x = 0; x < W; x += 160) { w.fillStyle = 'rgba(25,18,12,.7)'; w.fillRect(x, 0, 40, 130); }
    // red signboard on the pillar
    w.fillStyle = '#7d1c18'; w.fillRect(1240, 300, 70, 300); w.strokeStyle = '#c9a35c'; w.lineWidth = 3; w.strokeRect(1246, 306, 58, 288);
    w.fillStyle = '#e2bf72'; w.font = '600 46px "Noto Serif SC"'; w.textAlign = 'center';
    ['白', '咖', '啡'].forEach((ch, i) => w.fillText(ch, 1275, 370 + i * 80));
    g.drawImage(blurCopy(wall, 2.5), 0, 0);
    // floor
    g.fillStyle = vgrad(g, 780, H, [[0, '#6b5644'], [1, '#2e241c']]); g.fillRect(0, 780, W, H - 780);
    this.bg = bg;
    // marble table top
    const tb = mk(W, H), tg = tb.getContext('2d');
    ellipse(tg, 960, 1060, 1020, 330); tg.fillStyle = vgrad(tg, 730, 1080, [[0, '#f4f1ec'], [1, '#cfc9bf']]); tg.fill();
    tg.save(); tg.clip();
    for (let i = 0; i < 60; i++) { // marble veins
      tg.strokeStyle = `rgba(120,120,128,${.05 + r() * .12})`; tg.lineWidth = .6 + r() * 2.2;
      let x = r() * W, y = 730 + r() * 350; tg.beginPath(); tg.moveTo(x, y);
      for (let k = 0; k < 8; k++) { x += (r() - .3) * 120; y += (r() - .5) * 30; tg.lineTo(x, y); } tg.stroke();
    }
    tg.fillStyle = hgrad(tg, 0, W, [[0, 'rgba(0,0,0,.12)'], [.55, 'rgba(255,250,235,.0)'], [1, 'rgba(255,235,200,.16)']]); tg.fillRect(0, 700, W, 400);
    tg.restore();
    this.table = tb;
    // bean sprouts plate (soft, a little out of focus)
    const pl = mk(W, H), pg = pl.getContext('2d');
    const px = 1470, py = 905;
    ellipse(pg, px + 20, py + 26, 330, 92); pg.fillStyle = 'rgba(60,45,35,.25)'; pg.fill();
    ellipse(pg, px, py, 320, 88); pg.fillStyle = '#f7f6f2'; pg.fill();
    ellipse(pg, px, py, 300, 80); pg.strokeStyle = '#5b7db0'; pg.lineWidth = 4; pg.stroke();
    ellipse(pg, px, py + 4, 250, 62); pg.fillStyle = '#ecebe6'; pg.fill();
    for (let i = 0; i < 520; i++) { // fat, short Ipoh bean sprouts
      const a = r() * TAU, rr = Math.sqrt(r());
      const x = px + Math.cos(a) * rr * 215, y = py - 10 + Math.sin(a) * rr * 48 - (1 - rr) * 26;
      const ang = (r() - .5) * 1.4 + (r() < .5 ? 0 : Math.PI), L = 26 + r() * 28;
      const ex = x + Math.cos(ang) * L, ey = y + Math.sin(ang) * L * .45;
      pg.lineCap = 'round';
      pg.strokeStyle = 'rgba(150,140,115,.55)'; pg.lineWidth = 8.5; pg.beginPath(); pg.moveTo(x, y + 1.5); pg.quadraticCurveTo((x + ex) / 2, (y + ey) / 2 + 6, ex, ey + 1.5); pg.stroke();
      pg.strokeStyle = `rgb(${245 + r() * 10},${240 + r() * 12},${222 + r() * 18})`; pg.lineWidth = 6.5; pg.beginPath(); pg.moveTo(x, y); pg.quadraticCurveTo((x + ex) / 2, (y + ey) / 2 + 6, ex, ey); pg.stroke();
      if (r() < .5) { pg.fillStyle = '#d9cf8d'; ellipse(pg, x, y, 4.5, 3.5); pg.fill(); }
    }
    for (let i = 0; i < 40; i++) { pg.fillStyle = `rgba(110,60,25,${.15 + r() * .2})`; ellipse(pg, px + (r() - .5) * 380, py - 20 + (r() - .5) * 70, 10 + r() * 30, 3 + r() * 7); pg.fill(); }
    for (let i = 0; i < 50; i++) { pg.fillStyle = r() < .7 ? '#5f9a3e' : '#8bbf5a'; ellipse(pg, px + (r() - .5) * 360, py - 22 + (r() - .5) * 64, 3 + r() * 4, 2 + r() * 2); pg.fill(); }
    for (let i = 0; i < 160; i++) { pg.fillStyle = 'rgba(60,55,50,.6)'; pg.fillRect(px + (r() - .5) * 380, py - 22 + (r() - .5) * 70, 1.5, 1.5); }
    // poached chicken on a second plate, further back
    ellipse(pg, 1850, 790, 240, 60); pg.fillStyle = '#f3f2ee'; pg.fill(); ellipse(pg, 1850, 790, 225, 54); pg.strokeStyle = '#5b7db0'; pg.lineWidth = 3; pg.stroke();
    for (let i = 0; i < 9; i++) { const x = 1700 + i * 30, y = 770 + Math.sin(i) * 6; pg.fillStyle = vgrad(pg, y - 18, y + 18, [[0, '#f7efd9'], [1, '#dcc89e']]); ellipse(pg, x, y, 30, 15, -.3); pg.fill(); pg.fillStyle = 'rgba(150,90,40,.25)'; ellipse(pg, x + 4, y + 6, 22, 7, -.3); pg.fill(); }
    for (let i = 0; i < 20; i++) { pg.fillStyle = '#5f9a3e'; ellipse(pg, 1700 + r() * 280, 760 + r() * 30, 4, 2.5); pg.fill(); }
    this.plate = blurCopy(pl, 2.2);
    this.cup = this.drawCup(900, 760, 1);
    const bs = mk(W, H), b = bs.getContext('2d'); const bx = 300, by = 400;
    const sil = '#4b3b2f';
    b.fillStyle = sil; b.strokeStyle = sil; b.lineCap = 'round'; b.lineJoin = 'round';
    ellipse(b, bx, by, 27, 33); b.fill();                                   // head
    b.fillRect(bx - 11, by + 24, 22, 26);                                    // neck
    b.beginPath(); b.moveTo(bx - 74, by + 62); b.quadraticCurveTo(bx, by + 40, bx + 74, by + 62); // shoulders
    b.lineTo(bx + 60, by + 250); b.quadraticCurveTo(bx, by + 262, bx - 60, by + 250); b.closePath(); b.fill();
    b.fillStyle = '#d9d2c4'; b.beginPath(); b.moveTo(bx - 44, by + 66); b.quadraticCurveTo(bx, by + 92, bx + 44, by + 66); b.lineTo(bx + 52, by + 240); b.quadraticCurveTo(bx, by + 252, bx - 52, by + 240); b.closePath(); b.globalAlpha = .55; b.fill(); b.globalAlpha = 1; // white singlet
    b.fillStyle = '#3b3e46'; b.fillRect(bx - 58, by + 240, 116, 90);        // shorts
    b.fillStyle = sil; b.fillRect(bx - 46, by + 320, 30, 120); b.fillRect(bx + 16, by + 320, 30, 120); // legs
    b.lineWidth = 24; b.beginPath(); b.moveTo(bx - 66, by + 72); b.quadraticCurveTo(bx - 86, by + 160, bx - 72, by + 230); b.stroke(); // left arm
    b.beginPath(); b.moveTo(bx + 66, by + 72); b.quadraticCurveTo(bx + 92, by + 150, bx + 120, by + 176); b.stroke(); // right arm bent
    b.fillStyle = '#e9e4da'; b.globalAlpha = .7; b.fillRect(bx + 104, by + 168, 40, 70); b.globalAlpha = 1; // a towel over his arm
    // warm rim light from the street behind him
    b.globalCompositeOperation = 'source-atop'; b.fillStyle = hgrad(b, bx - 90, bx + 260, [[0, 'rgba(255,214,150,.45)'], [.25, 'rgba(255,214,150,0)'], [.8, 'rgba(255,214,150,0)'], [1, 'rgba(255,214,150,.3)']]); b.fillRect(0, 0, W, H);
    this.boss = blurCopy(bs, 2.5);
    const rr2 = rng(23);
    this.dust = Array.from({ length: 120 }, () => ({ x: r() * W, y: 150 + r() * 700, p: r() * TAU, s: .5 + r(), v: 4 + r() * 8 }));
  },
  drawCup(cx, rimY, s) { // thick kopitiam cup and saucer (no coffee yet)
    const c = mk(W, H), g = c.getContext('2d');
    const rx = 112 * s, ry = 30 * s, h = 150 * s, bx = 82 * s;
    ellipse(g, cx - 30 * s, rimY + h + 46 * s, 210 * s, 50 * s); g.fillStyle = 'rgba(70,50,35,.28)'; g.fill();
    ellipse(g, cx, rimY + h + 30 * s, 175 * s, 48 * s); g.fillStyle = vgrad(g, rimY + h, rimY + h + 70 * s, [[0, '#ffffff'], [1, '#d8d3ca']]); g.fill();
    ellipse(g, cx, rimY + h + 26 * s, 150 * s, 38 * s); g.strokeStyle = 'rgba(47,107,79,.8)'; g.lineWidth = 3 * s; g.stroke();
    ellipse(g, cx, rimY + h + 24 * s, 95 * s, 22 * s); g.fillStyle = 'rgba(0,0,0,.08)'; g.fill();
    // handle
    g.strokeStyle = '#e8e4dc'; g.lineWidth = 18 * s; g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx + rx - 6 * s, rimY + 40 * s); g.bezierCurveTo(cx + rx + 60 * s, rimY + 30 * s, cx + rx + 60 * s, rimY + 110 * s, cx + rx - 14 * s, rimY + 112 * s); g.stroke();
    g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 4 * s; g.stroke();
    // body
    g.beginPath(); g.moveTo(cx - rx, rimY); g.bezierCurveTo(cx - rx, rimY + h * .6, cx - bx - 6 * s, rimY + h * .9, cx - bx, rimY + h);
    g.ellipse(cx, rimY + h, bx, 20 * s, 0, Math.PI, 0, true);
    g.bezierCurveTo(cx + bx + 6 * s, rimY + h * .9, cx + rx, rimY + h * .6, cx + rx, rimY);
    g.ellipse(cx, rimY, rx, ry, 0, 0, Math.PI, false); g.closePath();
    g.fillStyle = hgrad(g, cx - rx, cx + rx, [[0, '#cfcac1'], [.3, '#f7f5f0'], [.62, '#ffffff'], [.85, '#fffaf0'], [1, '#d9d2c6']]); g.fill();
    // green band
    g.save(); g.clip(); g.strokeStyle = 'rgba(47,107,79,.9)'; g.lineWidth = 7 * s; ellipse(g, cx, rimY + 22 * s, rx, ry); g.stroke(); g.restore();
    // rim
    ellipse(g, cx, rimY, rx, ry); g.fillStyle = '#f2efe8'; g.fill();
    ellipse(g, cx, rimY + 2 * s, rx - 8 * s, ry - 6 * s); g.fillStyle = '#e3ddd3'; g.fill();
    this.cupGeom = { cx, rimY, rx, ry, s };
    return c;
  },
  coffee(g, lt, level, glowA) { // the white coffee surface
    const { cx, rimY, rx, ry, s } = this.cupGeom;
    const y = rimY + 2 * s + (1 - level) * 30 * s;
    const rrx = (rx - 10 * s) * (1 - (1 - level) * .12), rry = (ry - 7 * s) * (1 - (1 - level) * .12);
    g.save(); ellipse(g, cx, rimY + 2 * s, rx - 8 * s, ry - 6 * s); g.clip();
    ellipse(g, cx, y, rrx, rry);
    const gr = g.createRadialGradient(cx - 20 * s, y - 4 * s, 4, cx, y, rrx);
    gr.addColorStop(0, '#e8c9a0'); gr.addColorStop(.55, '#c99a6a'); gr.addColorStop(1, '#8a5a35');
    g.fillStyle = gr; g.fill();
    // foam ring that slowly turns
    g.strokeStyle = 'rgba(250,235,210,.55)'; g.lineWidth = 3 * s;
    for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(cx + Math.sin(lt * .6 + k) * 6 * s, y, rrx * (.35 + k * .18), rry * (.35 + k * .18), 0, lt * .4 + k, lt * .4 + k + 2.2); g.stroke(); }
    g.restore();
    if (glowA > 0) glow(g, cx, y, 120 * s, '#ffe2b0', .35 * glowA);
  },
  cam(lt, D) { return { z: 1.0 + .07 * easeIO(lt / D), x: 40 * easeIO(lt / D), y: -30 * easeIO(lt / D) }; },
  draw(g, lt, D) {
    g.drawImage(this.bg, 0, 0);
    // morning sun pouring through the arches
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const cx of [330, 960, 1590]) {
      const gr = g.createLinearGradient(cx + 200, 200, cx - 300, 1000);
      gr.addColorStop(0, 'rgba(255,226,170,.20)'); gr.addColorStop(1, 'rgba(255,226,170,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(cx - 200, 260); g.lineTo(cx + 230, 300); g.lineTo(cx - 80, 1080); g.lineTo(cx - 560, 1080); g.closePath(); g.fill();
    }
    g.restore();
    for (const d of this.dust) { const y = d.y + Math.sin(lt * .4 + d.p) * 20 - lt * d.v * .3, x = d.x + lt * d.v; glow(g, ((x % W) + W) % W, y, 5 * d.s + 2, '#fff1d6', .35 * Math.pow(.5 + .5 * Math.sin(lt * 1.5 + d.p), 2)); }
    // the boss, backlit in the left arch, waits with his kettle
    const nod = OFF + LINES[5].s - this.s0;
    const k = sstep(nod, nod + .6, lt) * (1 - sstep(nod + 1.4, nod + 2.2, lt));
    g.drawImage(this.boss, -20 * (1 - sstep(0, 3, lt)), k * 6);
    // ceiling fan
    g.save(); g.translate(960, 70); g.fillStyle = '#1c1511'; g.fillRect(-4, -70, 8, 60); ellipse(g, 0, 0, 26, 12); g.fill();
    for (let i = 0; i < 3; i++) { const a = lt * 2.4 + i * TAU / 3; const ex = Math.cos(a) * 260, ey = Math.sin(a) * 26; g.beginPath(); g.moveTo(Math.cos(a + .25) * 20, Math.sin(a + .25) * 4); g.lineTo(ex + Math.cos(a + 1.57) * 26, ey + Math.sin(a + 1.57) * 4); g.lineTo(ex - Math.cos(a + 1.57) * 26, ey - Math.sin(a + 1.57) * 4); g.lineTo(Math.cos(a - .25) * 20, Math.sin(a - .25) * 4); g.closePath(); g.fillStyle = 'rgba(28,21,17,.85)'; g.fill(); }
    g.restore();
    g.drawImage(this.table, 0, 0);
    g.drawImage(this.plate, 0, 0);
    // pour from a long-spouted kopitiam kettle
    const p0 = .2, p1 = 3.4;
    const kin = sstep(p0 - .2, p0 + .5, lt) * (1 - sstep(p1, p1 + .8, lt));
    const pour = sstep(p0 + .5, p0 + .8, lt) * (1 - sstep(p1 - .3, p1, lt));
    const level = .35 + .65 * sstep(p0 + .6, p1, lt);
    g.drawImage(this.cup, 0, 0);
    this.coffee(g, lt, level, sstep(1.6, 2.6, lt) * .9);
    const { cx, rimY, s } = this.cupGeom;
    const spX = cx + 40, spY = lerp(-120, 300, kin);
    if (pour > 0) {
      g.save(); g.lineCap = 'round';
      for (const [wdt, c] of [[16, 'rgba(150,100,60,.9)'], [9, 'rgba(225,190,150,.9)'], [3, 'rgba(255,240,220,.7)']]) {
        g.strokeStyle = c; g.lineWidth = wdt * pour; g.beginPath(); g.moveTo(spX, spY);
        for (let i = 1; i <= 20; i++) { const u = i / 20; g.lineTo(lerp(spX, cx + 6, u) + Math.sin(u * 9 + lt * 14) * 2.5 * u, lerp(spY, rimY + 8, u)); }
        g.stroke();
      }
      g.restore();
      glow(g, cx + 6, rimY + 6, 50, '#fff0d8', .3 * pour);
    }
    if (kin > 0) { // a long-spouted kopitiam kettle, held high
      g.save(); g.lineCap = 'round';
      const kx = spX + 300, ky = spY - 250;
      for (const [lw, c] of [[15, '#6c6862'], [9, '#bdb8ae'], [3, '#f2efe8']]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(spX - 2, spY - 4); g.quadraticCurveTo(spX + 90, spY - 150, kx - 60, ky + 70); g.stroke(); }
      g.fillStyle = hgrad(g, kx - 110, kx + 120, [[0, '#57534d'], [.35, '#c9c4ba'], [.55, '#eeeae2'], [1, '#55514b']]);
      g.beginPath(); g.moveTo(kx - 70, ky - 120); g.lineTo(kx + 70, ky - 120); g.lineTo(kx + 110, ky + 90); g.quadraticCurveTo(kx, ky + 115, kx - 110, ky + 90); g.closePath(); g.fill();
      g.strokeStyle = '#4b4741'; g.lineWidth = 12; g.beginPath(); g.moveTo(kx + 60, ky - 90); g.quadraticCurveTo(kx + 190, ky - 60, kx + 96, ky + 60); g.stroke();
      g.restore();
    }
    steam(g, cx, rimY - 4, lt, 3, 1.1 * s, .16 * sstep(2.2, 3.6, lt), 3);
    // the light follows the pour into the cup
    const ou = clamp(lt / 2.1);
    const ox = lerp(1500, cx + 8, easeIO(ou)), oy = lerp(260, rimY + 4, easeIO(ou));
    orb(g, ox, oy, .75 - .35 * ou, 1 - sstep(1.9, 2.4, lt), .6, lt);
  },
};

// 4 · CAVE TEMPLE in the limestone -----------------------------------------
SC.cave = {
  init() {
    const r = rng(31); const nz = fbm1(77, 5);
    const rock = mk(W, H), g = rock.getContext('2d');
    g.fillStyle = '#1a130e'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${60 + r() * 40},${45 + r() * 30},${30 + r() * 20},${.025 + r() * .05})`; ellipse(g, r() * W, r() * H, 20 + r() * 90, 10 + r() * 40, r() * 3); g.fill(); }
    g.strokeStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 60; i++) { let x = r() * W, y = r() * H; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - .5) * 60; y += r() * 40; g.lineTo(x, y); } g.stroke(); }
    // opening at the top, through which daylight falls
    const ox = 1060, oy = 210;
    const hole = new Path2D(); for (let i = 0; i <= 200; i++) { const a = i / 200 * TAU; const rr = 1 + (nz(i * .08) - .5) * .5; const x = ox + Math.cos(a) * 430 * rr, y = oy + Math.sin(a) * 205 * rr; if (i === 0) hole.moveTo(x, y); else hole.lineTo(x, y); }
    const lit = mk(W, H), lg = lit.getContext('2d');
    lg.fillStyle = vgrad(lg, 0, 440, [[0, '#fffbea'], [.55, '#f3f0d0'], [1, '#b8d090']]); lg.fillRect(0, 0, W, H);
    for (let i = 0; i < 120; i++) { lg.fillStyle = `rgba(${90 + r() * 60},${140 + r() * 50},${70 + r() * 40},${.35 + r() * .3})`; ellipse(lg, ox + (r() - .5) * 760, 280 + r() * 180, 20 + r() * 50, 14 + r() * 30); lg.fill(); }
    this.outside = blurCopy(lit, 6);
    g.globalCompositeOperation = 'destination-out'; g.filter = 'blur(10px)'; g.fill(hole); g.filter = 'none'; g.globalCompositeOperation = 'source-over';
    // warm rim on the cave mouth
    g.save(); g.globalCompositeOperation = 'source-atop'; const rg = g.createRadialGradient(ox, oy, 150, ox, oy, 560); rg.addColorStop(0, 'rgba(255,210,140,.55)'); rg.addColorStop(1, 'rgba(255,210,140,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H); g.restore();
    // stalactites
    g.fillStyle = '#20170f';
    for (let i = 0; i < 46; i++) { const x = r() * W, L = 30 + Math.pow(r(), 2) * 230, wdt = 10 + r() * 26; const y0 = r() * 30; if (Math.abs(x - ox) < 500) continue; g.beginPath(); g.moveTo(x - wdt, y0); g.quadraticCurveTo(x - wdt * .2, y0 + L * .6, x, y0 + L); g.quadraticCurveTo(x + wdt * .2, y0 + L * .6, x + wdt, y0); g.closePath(); g.fill(); }
    // floor and back wall darkness
    g.fillStyle = vgrad(g, 600, H, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.6)']]); g.fillRect(0, 600, W, H);
    this.rock = rock; this.ox = ox; this.oy = oy;
    // censer
    const cs = mk(W, H), cg = cs.getContext('2d');
    cg.fillStyle = 'rgba(0,0,0,.4)'; ellipse(cg, 960, 1012, 330, 50); cg.fill();
    cg.fillStyle = hgrad(cg, 700, 1220, [[0, '#2d1d10'], [.4, '#8a6230'], [.6, '#b88a45'], [1, '#2a1a0d']]);
    cg.beginPath(); cg.moveTo(720, 830); cg.quadraticCurveTo(730, 990, 960, 1000); cg.quadraticCurveTo(1190, 990, 1200, 830); cg.closePath(); cg.fill();
    ellipse(cg, 960, 830, 240, 40); cg.fillStyle = '#4a3018'; cg.fill(); ellipse(cg, 960, 826, 222, 32); cg.fillStyle = '#7a7266'; cg.fill();
    cg.fillStyle = '#2d1d10'; for (const lx of [790, 960, 1130]) { cg.fillRect(lx - 14, 985, 28, 40); }
    for (const hx of [700, 1220]) { ellipse(cg, hx, 850, 30, 18); cg.lineWidth = 10; cg.strokeStyle = '#6b4a24'; cg.stroke(); }
    this.censer = cs;
    this.sticks = Array.from({ length: 13 }, (_, i) => ({ x: 860 + i * 16 + (r() - .5) * 8, top: 600 + r() * 70, lean: (r() - .5) * .12 }));
    this.dust = Array.from({ length: 110 }, () => ({ u: r(), v: r(), p: r() * TAU, s: .5 + r() }));
  },
  cam(lt, D) { return { z: 1.03 + .05 * easeIO(lt / D), x: 0, y: 20 - 40 * easeIO(lt / D) }; },
  lantern(g, x, y, sway, s, lt, ph) {
    g.save(); g.translate(x, y); g.rotate(Math.sin(lt * 1.1 + ph) * sway);
    g.strokeStyle = '#2a1a10'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -200); g.lineTo(0, 0); g.stroke();
    g.scale(s, s);
    glow(g, 0, 70, 220, '#ff6a3a', .35);
    ellipse(g, 0, 70, 62, 72); g.fillStyle = hgrad(g, -62, 62, [[0, '#6e0f0c'], [.45, '#e0342a'], [.6, '#f2553c'], [1, '#5a0b09']]); g.fill();
    g.strokeStyle = 'rgba(60,8,6,.5)'; g.lineWidth = 2; for (let k = -2; k <= 2; k++) { g.beginPath(); g.ellipse(0, 70, Math.abs(k) * 14 + 4, 72, 0, 0, TAU); g.stroke(); }
    g.fillStyle = '#c99a3a'; g.fillRect(-26, -4, 52, 10); g.fillRect(-26, 136, 52, 10);
    g.strokeStyle = '#c0281f'; g.lineWidth = 3; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(k * 4, 146); g.lineTo(k * 5 + Math.sin(lt * 2 + k) * 2, 210); g.stroke(); }
    g.restore();
  },
  draw(g, lt, D) {
    g.drawImage(this.outside, 0, 0);
    // shaft of daylight
    g.save(); g.globalCompositeOperation = 'lighter';
    const gr = g.createLinearGradient(this.ox, this.oy, 960, 900);
    gr.addColorStop(0, 'rgba(255,230,170,.0)'); gr.addColorStop(.15, 'rgba(255,230,170,.0)'); gr.addColorStop(.3, 'rgba(255,225,160,.22)'); gr.addColorStop(1, 'rgba(255,215,150,.05)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(this.ox - 300, this.oy + 60); g.lineTo(this.ox + 260, this.oy + 60); g.lineTo(1180, 1000); g.lineTo(700, 1000); g.closePath(); g.fill();
    g.restore();
    g.drawImage(this.rock, 0, 0);
    // beam again on top of rock, softer
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .55; g.fillStyle = gr; g.beginPath(); g.moveTo(this.ox - 300, this.oy + 60); g.lineTo(this.ox + 260, this.oy + 60); g.lineTo(1180, 1000); g.lineTo(700, 1000); g.closePath(); g.fill(); g.restore();
    for (const d of this.dust) { const v = (d.v + lt * .03 * d.s) % 1; const y = lerp(this.oy + 120, 980, v); const halfw = lerp(280, 240, v); const x = lerp(this.ox - 20, 940, v) + (d.u - .5) * 2 * halfw + Math.sin(lt + d.p) * 10; glow(g, x, y, 4 + 4 * d.s, '#ffe9be', .5 * Math.pow(.5 + .5 * Math.sin(lt * 2 + d.p), 2)); }
    this.lantern(g, 360, 210, .05, 1.0, lt, 0); this.lantern(g, 1620, 170, .04, .9, lt, 1.3); this.lantern(g, 1450, 300, .06, .7, lt, 2.1); this.lantern(g, 560, 320, .05, .62, lt, .7);
    g.drawImage(this.censer, 0, 0);
    // incense sticks
    for (const s of this.sticks) {
      g.strokeStyle = '#7a2a18'; g.lineWidth = 4; g.beginPath(); g.moveTo(s.x, 826); g.lineTo(s.x + s.lean * 230, s.top); g.stroke();
      glow(g, s.x + s.lean * 230, s.top, 14, '#ff8a3a', .7 + .3 * Math.sin(lt * 5 + s.x));
    }
    // smoke rising into the light
    g.save(); g.globalCompositeOperation = 'screen'; g.lineCap = 'round';
    this.sticks.forEach((s, i) => {
      if (i % 2) return;
      const x0 = s.x + s.lean * 230, y0 = s.top;
      for (let pass = 0; pass < 3; pass++) {
        g.beginPath();
        for (let k = 0; k <= 40; k++) { const u = k / 40; const y = y0 - u * 520; const x = x0 + Math.sin(u * 6 + lt * 1.2 + i) * 40 * u + Math.sin(u * 13 - lt * 1.9 + i) * 10 * u + u * u * 90; if (k === 0) g.moveTo(x, y); else g.lineTo(x, y); }
        g.strokeStyle = `rgba(235,230,220,${[.05, .07, .14][pass]})`; g.lineWidth = [30, 14, 3][pass]; g.stroke();
      }
    });
    g.restore();
    // the light rises with the smoke, toward the opening
    const u = easeIO(clamp((lt + .3) / (D + .2)));
    orb(g, lerp(990, this.ox + 60, u) + Math.sin(lt * 1.7) * 18, lerp(640, this.oy + 90, u), .7, 1, .55, lt);
  },
};

// 5 · RAIN on Taiping lake --------------------------------------------------
SC.rain = {
  init() {
    this.hz = 610; const r = rng(41);
    this.hills = [ridge({ seed: 5, base: this.hz - 40, amp: 260, freq: .0016, top: '#8b9c9b', bottom: '#93a3a1' }), ridge({ seed: 9, base: this.hz, amp: 60, freq: .01, top: '#4e605b', bottom: '#56685f', bumps: 260, bumpR: 16 })];
    this.fog = fogBand(81, 2600, 260, '#dfe7e5');
    // the great rain trees leaning over the water
    const tc = mk(W, H), g = tc.getContext('2d');
    const leaves = [];
    const branch = (x, y, a, L, th, d) => {
      const bend = (r() - .5) * .5 + (d > 2 ? .18 : 0) * Math.sign(Math.cos(a));
      const ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L; const mx = x + Math.cos(a - bend) * L * .55, my = y + Math.sin(a - bend) * L * .55;
      const steps = 10;
      for (let i = 0; i < steps; i++) { const u0 = i / steps, u1 = (i + 1) / steps; const p = u => [(1 - u) * (1 - u) * x + 2 * (1 - u) * u * mx + u * u * ex, (1 - u) * (1 - u) * y + 2 * (1 - u) * u * my + u * u * ey]; const [x0, y0] = p(u0), [x1, y1] = p(u1); g.strokeStyle = '#2b2a25'; g.lineCap = 'round'; g.lineWidth = lerp(th, th * .62, u0); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
      if (d >= 5 || L < 40) { leaves.push([ex, ey, 1]); return; }
      if (d >= 3) leaves.push([mx, my, .6]);
      const n = d < 2 ? 3 : 2;
      for (let k = 0; k < n; k++) { let na = a + (k - (n - 1) / 2) * (.45 + r() * .35) + (r() - .5) * .2; na += .12 * d * (Math.cos(na) > 0 ? 1 : -1) * .5; branch(ex, ey, na, L * (.7 + r() * .15), th * .62, d + 1); }
    };
    branch(190, 900, -1.05, 260, 72, 0);
    branch(1640, 640, -1.75, 120, 30, 1);
    // canopy: broad umbrella of small leaf clusters
    for (const [x, y, w] of leaves) {
      const n = Math.round(18 * w);
      for (let i = 0; i < n; i++) { const a = r() * TAU, rr = Math.sqrt(r()) * 70 * w; const lx = x + Math.cos(a) * rr * 1.5, ly = y + Math.sin(a) * rr * .55 - 10; const s = 14 + r() * 22; const sh = .8 + r() * .4; g.fillStyle = `rgb(${32 * sh},${50 * sh},${40 * sh})`; ellipse(g, lx, ly, s, s * .7); g.fill(); }
    }
    for (const [x, y, w] of leaves) { for (let i = 0; i < 5 * w; i++) { g.fillStyle = `rgba(110,140,115,${.18 + r() * .15})`; ellipse(g, x + (r() - .5) * 120 * w, y - 20 - r() * 30, 10 + r() * 14, 6 + r() * 8); g.fill(); } }
    this.trees = tc;
    // hanging twigs that will sway
    this.twigs = leaves.filter(l => l[1] > 380 && l[0] > 500 && l[0] < 1500).slice(0, 26).map(l => ({ x: l[0], y: l[1], L: 40 + r() * 120, p: r() * TAU }));
    // the near bank
    const bk = mk(W, H), bg = bk.getContext('2d'); const nz = fbm1(3, 4);
    bg.beginPath(); bg.moveTo(0, H); for (let x = 0; x <= 760; x += 4) bg.lineTo(x, 820 + Math.pow(x / 760, 2) * 300 - nz(x * .02) * 30); bg.lineTo(0, H); bg.closePath(); bg.fillStyle = '#1d2620'; bg.fill();
    for (let i = 0; i < 900; i++) { const x = r() * 700, y = 820 + Math.pow(x / 760, 2) * 300 - 20 + r() * 40; bg.strokeStyle = `rgba(${40 + r() * 30},${60 + r() * 30},${45 + r() * 20},.7)`; bg.lineWidth = 2; bg.beginPath(); bg.moveTo(x, y + 20); bg.lineTo(x + (r() - .5) * 10, y - 10 - r() * 20); bg.stroke(); }
    this.bank = bk;
    this.drops = Array.from({ length: 1400 }, () => ({ x: r() * (W + 400), y: r() * H, z: r() }));
    this.rings = Array.from({ length: 90 }, () => ({ x: r() * W, y: this.hz + 10 + Math.pow(r(), .8) * (H - this.hz - 10), p: r(), T: .7 + r() * .8 }));
  },
  cam(lt, D) { return { z: 1.0 + .06 * easeIO(lt / D), x: -40 * easeIO(lt / D), y: 0 }; },
  draw(g, lt, D) {
    const hz = this.hz;
    fillSky(g, [[0, '#4f5f63'], [.6, '#90a1a0'], [1, '#c3cfcb']], 0, hz);
    g.drawImage(this.hills[0].c, -100 - lt * 3, 0);
    drawFog(g, this.fog, hz - 230, lt * 15, .55);
    g.drawImage(this.hills[1].c, -200 - lt * 6, 0);
    drawFog(g, this.fog, hz - 150, lt * 25 + 400, .4);
    g.drawImage(this.trees, 0, 0);
    // twigs dipping toward the water
    g.strokeStyle = 'rgba(40,52,42,.9)'; g.lineWidth = 2.2; g.lineCap = 'round';
    for (const tw of this.twigs) { const sw = Math.sin(lt * .9 + tw.p) * 10; g.beginPath(); g.moveTo(tw.x, tw.y); g.quadraticCurveTo(tw.x + sw * .5, tw.y + tw.L * .5, tw.x + sw, tw.y + tw.L); g.stroke(); g.fillStyle = 'rgba(45,66,52,.9)'; ellipse(g, tw.x + sw, tw.y + tw.L, 9, 5); g.fill(); }
    // lake
    g.fillStyle = vgrad(g, hz, H, [[0, '#8fa19f'], [1, '#334340']]); g.fillRect(0, hz, W, H - hz);
    reflect(g, hz, lt, { amp: 1.6, alpha: .7, speed: 1.4, squash: .95 });
    g.fillStyle = vgrad(g, hz, H, [[0, 'rgba(60,80,78,.1)'], [1, 'rgba(20,30,30,.5)']]); g.fillRect(0, hz, W, H - hz);
    // rings where the rain lands
    g.save(); g.lineWidth = 1.4;
    for (const rg of this.rings) { const ph = ((lt / rg.T + rg.p) % 1); const d = (rg.y - hz) / (H - hz); const R = ph * (16 + 40 * d); g.strokeStyle = `rgba(225,235,232,${.45 * (1 - ph)})`; ellipse(g, rg.x, rg.y, R, R * (.18 + .2 * d)); g.stroke(); }
    g.restore();
    g.drawImage(this.bank, 0, 0);
    // the light whispers between a branch tip and its reflection
    const a = sstep(.2, 1.4, lt);
    const ox = 1180 + Math.sin(lt * .7) * 40, oy = hz - 30 + Math.sin(lt * 1.3) * 18;
    orb(g, ox, oy, .7, a, .35, lt); glow(g, ox, hz + (hz - oy) + 10, 70, '#eaf3ff', .35 * a);
    // rain
    g.save(); g.lineCap = 'round';
    for (const layer of [[0, .45, 1.0, .12], [.45, .8, 1.5, .18], [.8, 1.01, 2.2, .26]]) {
      g.beginPath(); g.strokeStyle = `rgba(225,235,235,${layer[3]})`; g.lineWidth = layer[2];
      for (const d of this.drops) { if (d.z < layer[0] || d.z >= layer[1]) continue; const v = 900 + d.z * 1500, L = 18 + d.z * 46; const y = ((d.y + lt * v) % (H + 100)) - 50; const x = ((d.x - lt * v * .12) % (W + 400) + W + 400) % (W + 400) - 200; g.moveTo(x, y); g.lineTo(x - L * .12, y + L); }
      g.stroke();
    }
    g.restore();
    g.fillStyle = 'rgba(40,70,70,.08)'; g.fillRect(0, 0, W, H);
  },
};

// 6 · DUSK on the golden dome of Kuala Kangsar ------------------------------
SC.dome = {
  init() {
    this.hz = 735; const r = rng(51);
    this.tree = ridge({ seed: 17, base: this.hz, amp: 70, freq: .006, top: '#2a2135', bottom: '#2c2235', bumps: 420, bumpR: 18 });
    // long thin clouds lit from below
    const cl = mk(W, H), c = cl.getContext('2d');
    for (let i = 0; i < 16; i++) { const y = 160 + r() * 360, x = r() * W, w = 300 + r() * 700, h = 6 + r() * 16; c.fillStyle = `rgba(255,${150 + r() * 60},${120 + r() * 40},${.25 + r() * .3})`; ellipse(c, x, y, w / 2, h); c.fill(); }
    this.clouds = blurCopy(cl, 6);
    this.mosque = this.drawMosque();
    this.birds = Array.from({ length: 9 }, () => ({ x0: 1900 + r() * 400, y0: 240 + r() * 200, v: 60 + r() * 50, s: .45 + r() * .3, p: r() * TAU }));
  },
  onion(g, cx, base, w, h) {
    g.beginPath(); g.moveTo(cx - w * .42, base);
    g.bezierCurveTo(cx - w * .62, base - h * .28, cx - w * .58, base - h * .62, cx - w * .14, base - h * .84);
    g.quadraticCurveTo(cx - w * .03, base - h * .92, cx, base - h);
    g.quadraticCurveTo(cx + w * .03, base - h * .92, cx + w * .14, base - h * .84);
    g.bezierCurveTo(cx + w * .58, base - h * .62, cx + w * .62, base - h * .28, cx + w * .42, base);
    g.closePath();
  },
  gold(g, cx, w) { return hgrad(g, cx - w * .6, cx + w * .6, [[0, '#6e4512'], [.35, '#c48d2c'], [.7, '#ffd772'], [.85, '#fff0b8'], [1, '#b07a22']]); },
  drawMosque() {
    const c = mk(W, H), g = c.getContext('2d'); const gy = this.hz - 4; const cx = 960;
    const body = hgrad(g, 600, 1320, [[0, '#8f7b93'], [.5, '#d9c4c0'], [1, '#f4d9bd']]);
    const minaret = (x, s, top) => {
      const w = 30 * s; g.fillStyle = body; g.fillRect(x - w / 2, top + 60 * s, w, gy - top - 60 * s);
      for (const by of [top + 150 * s, top + 260 * s]) { g.fillRect(x - w * .9, by, w * 1.8, 10 * s); g.fillStyle = 'rgba(120,60,70,.5)'; g.fillRect(x - w / 2, by + 14 * s, w, 8 * s); g.fillStyle = body; }
      g.fillRect(x - w * .75, top + 52 * s, w * 1.5, 14 * s);
      this.onion(g, x, top + 56 * s, 52 * s, 62 * s); g.fillStyle = this.gold(g, x, 52 * s); g.fill();
      g.strokeStyle = '#e8c062'; g.lineWidth = 2.5 * s; g.beginPath(); g.moveTo(x, top - 6 * s); g.lineTo(x, top - 34 * s); g.stroke(); g.fillStyle = '#ffdc7a'; ellipse(g, x, top - 14 * s, 4 * s, 4 * s); g.fill();
    };
    minaret(790, .82, 330); minaret(1130, .82, 330);
    // main hall
    g.fillStyle = body; g.fillRect(700, 560, 520, gy - 560); g.fillRect(686, 548, 548, 16);
    g.fillStyle = 'rgba(70,40,70,.55)';
    for (let i = 0; i < 7; i++) { const x = 728 + i * 68; g.beginPath(); g.moveTo(x, gy - 6); g.lineTo(x, 620); g.quadraticCurveTo(x + 22, 586, x + 44, 620); g.lineTo(x + 44, gy - 6); g.closePath(); g.fill(); }
    // drum
    g.fillStyle = body; g.fillRect(852, 470, 216, 82); g.fillRect(842, 462, 236, 12);
    g.fillStyle = 'rgba(70,40,70,.5)'; for (let i = 0; i < 5; i++) { const x = 868 + i * 40; g.beginPath(); g.moveTo(x, 540); g.lineTo(x, 494); g.quadraticCurveTo(x + 12, 476, x + 24, 494); g.lineTo(x + 24, 540); g.closePath(); g.fill(); }
    // great dome
    this.onion(g, cx, 466, 300, 250); g.fillStyle = this.gold(g, cx, 300); g.fill();
    g.save(); g.clip(); g.strokeStyle = 'rgba(110,70,20,.25)'; g.lineWidth = 2; for (let k = -4; k <= 4; k++) { g.beginPath(); g.ellipse(cx, 466, Math.abs(k) * 32 + 2, 250, 0, Math.PI, TAU); g.stroke(); } g.restore();
    g.strokeStyle = '#e8c062'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, 216); g.lineTo(cx, 168); g.stroke(); g.fillStyle = '#ffdc7a'; ellipse(g, cx, 196, 6, 6); g.fill(); ellipse(g, cx, 178, 4, 4); g.fill();
    // small corner domes
    for (const x of [730, 1190]) { g.fillStyle = body; g.fillRect(x - 26, 520, 52, 40); this.onion(g, x, 522, 64, 70); g.fillStyle = this.gold(g, x, 64); g.fill(); }
    minaret(640, 1.08, 250); minaret(1280, 1.08, 250);
    this.finial = [cx, 168];
    return c;
  },
  cam(lt, D) { return { z: 1.04 + .06 * easeIO(lt / D), x: 0, y: 20 * easeIO(lt / D) }; },
  draw(g, lt, D) {
    const hz = this.hz;
    fillSky(g, [[0, '#1f1834'], [.35, '#5a3a62'], [.62, '#c0637a'], [.82, '#f0a35e'], [1, '#ffd892']], 0, hz);
    glow(g, 1560, hz + 20, 900, '#ffb066', .35);
    g.drawImage(this.clouds, -lt * 8, 0);
    g.drawImage(this.tree.c, -300, 0);
    g.drawImage(this.mosque, 0, 0);
    // the dome catches the dusk
    const catchA = sstep(.6, 3.2, lt);
    g.save(); this.onion(g, 960, 466, 300, 250); g.clip(); glow(g, 1040, 330, 220, '#fff2c0', .35 + .4 * catchA); g.restore();
    glow(g, 960, 340, 420, '#ffcf70', .12 + .2 * catchA);
    // river
    g.fillStyle = vgrad(g, hz, H, [[0, '#d98b5a'], [1, '#2a1f33']]); g.fillRect(0, hz, W, H - hz);
    reflect(g, hz, lt, { amp: 1.2, alpha: .7, speed: .8 });
    g.fillStyle = vgrad(g, hz, H, [[0, 'rgba(40,20,50,.05)'], [1, 'rgba(20,10,28,.55)']]); g.fillRect(0, hz, W, H - hz);
    for (const b of this.birds) bird(g, b.x0 - lt * b.v, b.y0 + Math.sin(lt + b.p) * 12, b.s, lt * 9 + b.p, '#2a1c2a');
    palm(g, 120, H + 20, 560, .25, 1.1, Math.sin(lt * .8), '#170f1a');
    palm(g, 1820, H + 40, 640, -.22, 1.2, Math.sin(lt * .7 + 1), '#170f1a');
    palm(g, 1640, H + 60, 420, -.1, .85, Math.sin(lt * .9 + 2), '#1c1320');
    // the light settles on the finial
    const u = easeIO(clamp(lt / 2.6)); const [fx, fy] = this.finial;
    orb(g, lerp(320, fx, u), lerp(180, fy - 8, u) - Math.sin(u * Math.PI) * 60, .7 + .25 * sstep(2.4, 3.2, lt), 1, .8, lt);
  },
};

// 7 · SUNSET over Pangkor -------------------------------------------------
SC.sea = {
  init() {
    this.hz = 640; const r = rng(61);
    this.isl = ridge({ seed: 23, base: this.hz + 2, amp: 70, freq: .004, top: '#3b2340', bottom: '#3b2340', bumps: 200, bumpR: 8 });
    this.rows = Array.from({ length: Math.ceil((H - this.hz) / 3) }, (_, i) => Array.from({ length: 4 }, () => ({ o: r() - .5, p: r() * TAU, L: .3 + r() })));
    this.boats = [{ x: 1250, y: this.hz + 70, s: 1, v: -14 }, { x: 640, y: this.hz + 34, s: .6, v: -9 }, { x: 1580, y: this.hz + 20, s: .42, v: -6 }];
  },
  boat(g, x, y, s, lt) {
    g.save(); g.translate(x, y + Math.sin(lt * 1.6 + x) * 3 * s); g.rotate(Math.sin(lt * 1.2 + x) * .02); g.scale(s, s); g.fillStyle = '#1b1020';
    g.beginPath(); g.moveTo(-150, -10); g.quadraticCurveTo(-120, 22, -40, 26); g.lineTo(110, 24); g.quadraticCurveTo(160, 6, 176, -30); g.lineTo(140, -12); g.closePath(); g.fill();
    g.fillRect(-60, -52, 90, 46); g.fillRect(-70, -58, 110, 8);
    g.fillRect(40, -150, 5, 140); g.beginPath(); g.moveTo(45, -146); g.lineTo(80, -136); g.lineTo(45, -126); g.fill();
    g.strokeStyle = '#1b1020'; g.lineWidth = 2; g.beginPath(); g.moveTo(42, -140); g.lineTo(-140, -12); g.moveTo(42, -140); g.lineTo(150, -20); g.stroke();
    g.restore();
  },
  cam(lt, D) { return { z: 1.02 + .05 * easeIO(lt / D), x: 20 * easeIO(lt / D), y: 0 }; },
  draw(g, lt, D) {
    const hz = this.hz; const sunY = lerp(hz - 150, hz - 30, easeIO(lt / D)); const sx = 1000;
    fillSky(g, [[0, '#2a1d3d'], [.4, '#8c3f63'], [.7, '#e76f51'], [.9, '#f9b46b'], [1, '#ffe0a3']], 0, hz);
    glow(g, sx, sunY, 1000, '#ff9a55', .4);
    glow(g, sx, sunY, 260, '#ffe8b0', .7);
    g.save(); ellipse(g, sx, sunY, 74, 74); g.fillStyle = '#fff4d6'; g.fill(); g.restore();
    g.drawImage(this.isl.c, -500 - lt * 4, 0);
    g.fillStyle = '#ffd59a'; g.fillRect(0, hz - 1, W, 2);
    // sea and the road of light
    g.fillStyle = vgrad(g, hz, H, [[0, '#c56a5a'], [.35, '#6b3a55'], [1, '#1d1428']]); g.fillRect(0, hz, W, H - hz);
    g.save(); g.globalCompositeOperation = 'lighter';
    this.rows.forEach((row, i) => {
      const y = hz + 3 + i * 3, d = (y - hz) / (H - hz); const spread = 60 + d * 520;
      for (const s of row) { const f = Math.pow(.5 + .5 * Math.sin(lt * 3.2 + s.p + i * .3), 3); const x = sx + s.o * spread * 2 + Math.sin(lt * .8 + s.p) * 10; const L = (14 + 70 * d) * s.L; g.fillStyle = `rgba(255,${200 + 40 * (1 - d)},${150 + 60 * (1 - d)},${.75 * f * (1 - .5 * d)})`; g.fillRect(x - L / 2, y, L, 1.5 + d * 2.5); }
    });
    g.restore();
    for (const b of this.boats) { const x = b.x + lt * b.v * 6; this.boat(g, x, b.y, b.s, lt); g.save(); g.globalAlpha = .3; g.translate(0, 2 * b.y + 40 * b.s); g.scale(1, -1); this.boat(g, x, b.y, b.s, lt); g.restore(); }
    // a hornbill crosses the sky
    const hu = (lt - .4) / 4.2; if (hu > 0 && hu < 1.2) hornbill(g, lerp(2050, -250, hu), 300 + Math.sin(hu * 5) * 20, .85, lt * 4.2, '#1a0f1c', -1);
    palm(g, 160, H + 30, 640, .32, 1.25, Math.sin(lt * .9), '#140b16');
    palm(g, 330, H + 80, 480, .5, .95, Math.sin(lt * .8 + 1.4), '#160d18');
    // the light rides the sea back toward the land
    const u = clamp(lt / D);
    orb(g, lerp(sx + 30, sx - 520, easeIO(u)), lerp(hz + 40, hz - 220, easeIO(u)), .6, sstep(0, .8, lt), .9, lt);
  },
};

// 8 · ROYAL BELUM, the ancient rainforest -----------------------------------
SC.forest = {
  init() {
    const r = rng(71);
    const crowns = (seed, base, amp, R, n, c0, c1, hi) => {
      const c = mk(2600, H), g = c.getContext('2d'); const rr = rng(seed); const nz = fbm1(seed, 4);
      g.fillStyle = c0; g.fillRect(0, base + 60, 2600, H);
      for (let i = 0; i < n; i++) {
        const x = rr() * 2600, y = base - nz(x * .004) * amp + rr() * 30, rad = R * (.6 + rr() * .8);
        g.fillStyle = c0; ellipse(g, x, y + rad * .7, rad * 1.05, rad * 1.1); g.fill();
        for (let k = 0; k < 18; k++) { const a = Math.PI + rr() * Math.PI, d = rr() * rad * .75; const up = -Math.sin(a) * (d / rad); g.fillStyle = col(mixc(c0, c1, .15 + .85 * up * rr())); ellipse(g, x + Math.cos(a) * d * 1.25, y + Math.sin(a) * d * .6, rad * (.28 + rr() * .22), rad * (.24 + rr() * .18)); g.fill(); }
      }
      return c;
    };
    this.L = [
      { c: crowns(3, 470, 120, 60, 120, '#a3b8a2', '#b8cbb3', null), par: .1, fogA: .5, fy: 380 },
      { c: crowns(7, 590, 110, 80, 90, '#6f9174', '#86a787', 'rgba(225,240,200,.18)'), par: .25, fogA: .45, fy: 500 },
      { c: crowns(11, 720, 90, 105, 70, '#3f6248', '#557a58', 'rgba(210,235,180,.18)'), par: .45, fogA: .35, fy: 640 },
      { c: crowns(13, 880, 80, 140, 46, '#1f3a26', '#2c4d31', 'rgba(180,215,150,.14)'), par: .7, fogA: .25, fy: 800 },
    ];
    // emergent giants rising above the canopy
    const em = mk(2600, H), eg = em.getContext('2d');
    for (const [x, top, base, s] of [[620, 250, 640, 1], [1500, 300, 700, 1.2], [2150, 220, 600, .9]]) {
      eg.strokeStyle = '#6d8576'; eg.lineWidth = 10 * s; eg.beginPath(); eg.moveTo(x, base); eg.lineTo(x + 6, top); eg.stroke();
      for (let k = 0; k < 14; k++) { eg.fillStyle = k % 2 ? '#7b9585' : '#6c8676'; ellipse(eg, x + (r() - .5) * 220 * s, top - r() * 40 * s, (40 + r() * 50) * s, (16 + r() * 16) * s); eg.fill(); }
    }
    this.em = em;
    const sh = mk(W, H), sg = sh.getContext('2d');
    for (let k = 0; k < 6; k++) {
      const x0 = 120 + k * 190 + (r() - .5) * 60; const wdt = 40 + r() * 70;
      const gr = sg.createLinearGradient(x0, 0, x0 + 600, 1080); gr.addColorStop(0, 'rgba(255,246,205,.13)'); gr.addColorStop(1, 'rgba(255,246,205,0)');
      sg.fillStyle = gr; sg.beginPath(); sg.moveTo(x0, 0); sg.lineTo(x0 + wdt, 0); sg.lineTo(x0 + wdt + 640, H); sg.lineTo(x0 + 560, H); sg.closePath(); sg.fill();
    }
    this.shafts = blurCopy(sh, 18);
    this.fog = fogBand(91, 2600, 280, '#e6efe8');
    // foreground fern & leaf silhouettes
    const fg = mk(W, H), f = fg.getContext('2d'); f.fillStyle = '#0c1610';
    const frond = (x, y, a, L, s) => { f.save(); f.translate(x, y); f.rotate(a); f.lineWidth = 3 * s; f.strokeStyle = '#0c1610'; f.beginPath(); f.moveTo(0, 0); f.quadraticCurveTo(L * .5, -L * .2, L, L * .1); f.stroke(); for (let i = 1; i < 26; i++) { const u = i / 26; const px = u * L, py = -L * .2 * 4 * u * (1 - u) * .5 + u * u * L * .1; const ll = (60 - 45 * u) * s; f.beginPath(); f.ellipse(px, py - ll * .4, ll * .16, ll * .5, -.3, 0, TAU); f.fill(); f.beginPath(); f.ellipse(px, py + ll * .4, ll * .16, ll * .5, .3, 0, TAU); f.fill(); } f.restore(); };
    frond(-40, 1100, -1.0, 520, 1.1); frond(-60, 980, -.5, 460, 1); frond(60, 1120, -1.4, 420, .9);
    frond(1960, 1100, Math.PI + 1.0, 520, 1.1); frond(1980, 960, Math.PI + .55, 480, 1); frond(1860, 1120, Math.PI + 1.35, 400, .9);
    this.fg = fg;
    this.motes = Array.from({ length: 70 }, () => ({ x: r() * W, y: r() * H, p: r() * TAU, s: .5 + r() }));
  },
  cam(lt, D) { return { z: 1.0 + .06 * easeIO(lt / D), x: -30 * easeIO(lt / D), y: -10 * easeIO(lt / D) }; },
  draw(g, lt, D) {
    fillSky(g, [[0, '#a7bba6'], [.5, '#dfe6cf'], [1, '#f4f0d8']], 0, 700);
    glow(g, 400, 120, 900, '#fff6dc', .45);
    this.L.forEach((l, i) => {
      g.drawImage(l.c, -200 - lt * 20 * l.par, 0);
      drawFog(g, this.fog, l.fy - 120, lt * 20 * (1.1 - l.par) + i * 600, l.fogA);
    });
    // shafts of morning light through the canopy
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .8 + .2 * Math.sin(lt * .7); g.drawImage(this.shafts, Math.sin(lt * .2) * 20, 0); g.restore();
    for (const m of this.motes) glow(g, m.x + Math.sin(lt * .6 + m.p) * 30, m.y - lt * 10 * m.s, 6 * m.s + 2, '#f4ffd8', .4 * Math.pow(.5 + .5 * Math.sin(lt * 1.7 + m.p), 3));
    const hu = (lt - .3) / 4.6; if (hu > 0 && hu < 1.2) hornbill(g, lerp(-200, 2100, hu), 360 - hu * 80 + Math.sin(hu * 6) * 14, .6, lt * 4, '#1e2a22', 1);
    g.drawImage(this.fg, 0, 0);
    const u = clamp(lt / D);
    orb(g, lerp(1380, 900, easeIO(u)), lerp(420, 640, easeIO(u)) + Math.sin(lt * 2) * 10, .6, 1, .4, lt);
  },
};

// 9 · NIGHT STREET: windows light up, someone asks if you've eaten ---------
SC.street = {
  init() {
    const r = rng(81);
    this.units = [];
    const fac = ['#55706b', '#8a7a5c', '#6e5f7a', '#7d6452', '#5c7186', '#87695f', '#6b7a5a'];
    const signs = ['老街茶室', 'KEDAI KOPI', '同乐饭店', 'RESTORAN', '安记', '面家', 'ROTI · TEH'];
    const bg = mk(W, H), g = bg.getContext('2d');
    const top = 300, gy = 930, uw = 300, x0 = -90;
    for (let i = 0; i < 8; i++) {
      const x = x0 + i * uw; const c = fac[i % fac.length];
      // parapet & facade
      g.fillStyle = c; g.fillRect(x, top, uw, gy - top);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, top, uw, 16);
      g.fillStyle = c; g.beginPath(); g.moveTo(x + 30, top); g.quadraticCurveTo(x + uw / 2, top - 70 - (i % 3) * 14, x + uw - 30, top); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x + 8, top + 20, 14, gy - top - 20); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + uw - 22, top + 20, 14, gy - top - 20);
      // upper windows (lit later)
      const wins = [];
      for (let k = 0; k < 3; k++) { const wx = x + 48 + k * 76, wy = top + 70, ww = 52, wh = 130; g.fillStyle = '#1b2030'; g.fillRect(wx, wy, ww, wh); wins.push([wx, wy, ww, wh, r()]); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(wx - 6, wy - 10, ww + 12, 8); }
      g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x, top + 250, uw, 18);
      // five-foot way arch
      const ax = x + 40, aw = uw - 80, ay = 560;
      g.fillStyle = '#20160f'; g.beginPath(); g.moveTo(ax, gy); g.lineTo(ax, ay + 60); g.quadraticCurveTo(ax + aw / 2, ay - 20, ax + aw, ay + 60); g.lineTo(ax + aw, gy); g.closePath(); g.fill();
      this.units.push({ x, uw, wins, arch: [ax, aw, ay], sign: signs[i % signs.length], c });
    }
    g.fillStyle = '#0d0e14'; g.fillRect(0, gy, W, H - gy);
    this.bg = bg; this.top = top; this.gy = gy;
    this.people = Array.from({ length: 9 }, (_, i) => ({ x: 120 + i * 210 + r() * 60, s: .8 + r() * .3, p: r() * TAU, cup: r() < .5 }));
    this.stars = Array.from({ length: 120 }, () => ({ x: r() * W, y: r() * 260, p: r() * TAU, s: r() }));
  },
  cam(lt, D) { return { z: 1.0 + .1 * easeIO(lt / D), x: 0, y: 30 * easeIO(lt / D) }; },
  draw(g, lt, D, t) {
    fillSky(g, [[0, '#070b16'], [.7, '#16203a'], [1, '#2b2f48']], 0, 420);
    for (const s of this.stars) glow(g, s.x, s.y, 3 + 3 * s.s, '#dfe8ff', .5 * (.5 + .5 * Math.sin(lt * 2 + s.p)));
    glow(g, 1640, 120, 160, '#e9efff', .25); ellipse(g, 1640, 120, 34, 34); g.fillStyle = '#f2f1e6'; g.fill(); ellipse(g, 1654, 112, 30, 30); g.fillStyle = '#0f1424'; g.fill();
    g.drawImage(this.bg, 0, 0);
    // arches glow from the kopitiams inside
    const L12 = OFF + LINES[12].s - this.s0;
    this.units.forEach((u, i) => {
      const [ax, aw, ay] = u.arch;
      g.save(); g.beginPath(); g.moveTo(ax, this.gy); g.lineTo(ax, ay + 60); g.quadraticCurveTo(ax + aw / 2, ay - 20, ax + aw, ay + 60); g.lineTo(ax + aw, this.gy); g.closePath(); g.clip();
      g.fillStyle = vgrad(g, ay, this.gy, [[0, '#ffcf88'], [1, '#e48a3c']]); g.globalAlpha = .85; g.fillRect(ax, ay - 40, aw, this.gy - ay + 40);
      g.globalAlpha = 1; g.fillStyle = 'rgba(80,40,20,.5)'; g.fillRect(ax + 20, ay + 120, aw - 40, 8); g.fillRect(ax + 30, ay + 70, 40, 50); g.fillRect(ax + aw - 80, ay + 80, 50, 40);
      g.restore();
      glow(g, ax + aw / 2, ay + 200, 260, '#ffb060', .22);
      // signboard
      g.fillStyle = '#1a1210'; g.fillRect(u.x + 50, 482, u.uw - 100, 54); g.strokeStyle = '#b38b4a'; g.lineWidth = 2; g.strokeRect(u.x + 54, 486, u.uw - 108, 46);
      txt(g, u.sign, u.x + u.uw / 2, 522, { font: /[A-Z]/.test(u.sign) ? '600 26px "Cormorant Garamond"' : '500 30px "LXGW WenKai"', color: '#e9c98a', ls: /[A-Z]/.test(u.sign) ? 4 : 6, alpha: .95 });
      // windows light up one by one: every home is here
      u.wins.forEach((w, k) => {
        const on = sstep(L12 + .2 + (i * 3 + k) * .11 + w[4] * .4, L12 + .8 + (i * 3 + k) * .11 + w[4] * .4, lt);
        if (on <= 0) return;
        g.fillStyle = `rgba(255,${190 + w[4] * 40},${110 + w[4] * 40},${.9 * on})`; g.fillRect(w[0], w[1], w[2], w[3]);
        g.strokeStyle = 'rgba(60,30,15,.8)'; g.lineWidth = 3; g.beginPath(); g.moveTo(w[0] + w[2] / 2, w[1]); g.lineTo(w[0] + w[2] / 2, w[1] + w[3]); g.moveTo(w[0], w[1] + w[3] * .45); g.lineTo(w[0] + w[2], w[1] + w[3] * .45); g.stroke();
        glow(g, w[0] + w[2] / 2, w[1] + w[3] / 2, 90, '#ffbf70', .3 * on);
      });
      // lantern
      const lx = u.x + u.uw / 2, ly = 590 + Math.sin(lt * 1.2 + i) * 3;
      glow(g, lx, ly, 70, '#ff5a3a', .45); ellipse(g, lx, ly, 20, 24); g.fillStyle = '#d23a2a'; g.fill(); g.fillStyle = '#c99a3a'; g.fillRect(lx - 9, ly - 26, 18, 4); g.fillRect(lx - 9, ly + 22, 18, 4);
    });
    // string lights across the street
    g.save();
    for (const [y0, sag, ph] of [[230, 70, 0], [270, 50, 1.3]]) {
      g.strokeStyle = 'rgba(20,20,25,.8)'; g.lineWidth = 2; g.beginPath(); for (let x = -20; x <= W + 20; x += 20) { const u = x / W; const y = y0 + sag * 4 * u * (1 - u); if (x < 0) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke();
      for (let x = 20; x < W; x += 64) { const u = x / W; const y = y0 + sag * 4 * u * (1 - u) + 8; const f = .75 + .25 * Math.sin(lt * 3 + x * .1 + ph); glow(g, x, y, 34, '#ffd28a', .55 * f); ellipse(g, x, y, 4, 5); g.fillStyle = '#fff1cf'; g.fill(); }
    }
    g.restore();
    // people at the tables, silhouettes against the warm light
    for (const p of this.people) {
      const bx = p.x, by = this.gy + 10; const bob = Math.sin(lt * 1.3 + p.p) * 3;
      g.fillStyle = '#0b0a0d';
      ellipse(g, bx, by - 40, 70 * p.s, 16 * p.s); g.fill(); g.fillRect(bx - 6, by - 40, 12, 60);
      const hx = bx + 70 * p.s * (p.p > 3 ? 1 : -1), hy = by - 110 * p.s + bob;
      ellipse(g, hx, hy, 20 * p.s, 23 * p.s); g.fill();
      g.beginPath(); g.moveTo(hx - 34 * p.s, by - 30); g.quadraticCurveTo(hx - 40 * p.s, hy + 30 * p.s, hx, hy + 22 * p.s); g.quadraticCurveTo(hx + 40 * p.s, hy + 30 * p.s, hx + 34 * p.s, by - 30); g.closePath(); g.fill();
      if (p.cup) { const lift = sstep(.3, .6, (Math.sin(lt * .7 + p.p) + 1) / 2); g.fillRect(bx + (hx > bx ? -30 : 20) * p.s, by - 58 - lift * 30, 14 * p.s, 18 * p.s); }
    }
    g.fillStyle = vgrad(g, this.gy - 40, H, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.6)']]); g.fillRect(0, this.gy - 40, W, H);
    // the light comes home to the street
    const u = clamp(lt / 3);
    orb(g, lerp(820, 960, easeIO(u)), lerp(700, 640, easeIO(u)), .55, 1 - sstep(6, 8, lt), .8, lt);
  },
  overlay(g, lt, D, t) {
    const t14 = OFF + LINES[14].s, t15 = OFF + LINES[15].s;
    const dim = fadeWin(t, t14 - .4, this.s0 + D + .3, .5, .6);
    if (dim > 0) { g.fillStyle = `rgba(8,6,10,${.58 * dim})`; g.fillRect(0, 0, W, H); }
    // "吃饱了吗？" — then the same care in three languages
    const big = fadeWin(t, t14 - .05, t15 + .2, .35, .45);
    if (big > 0) { const sc = 1 + .04 * (t - t14); g.save(); g.translate(W / 2, 560); g.scale(sc, sc); txt(g, '吃饱了吗？', 0, 0, { font: '500 150px "LXGW WenKai"', color: '#fff1d6', alpha: big, shadow: 50, shadowColor: 'rgba(255,170,90,.55)', ls: 8 }); g.restore(); }
    const end = this.s0 + D + .2;
    const rows = [
      { s: '吃饱了吗？', f: '500 96px "LXGW WenKai"', lab: '华语', at: t15 + .02, y: 350 },
      { s: 'Dah makan?', f: 'italic 500 104px "Cormorant Garamond"', lab: 'Bahasa Melayu', at: t15 + .68, y: 520 },
      { s: 'சாப்பிட்டீங்களா?', f: '600 72px "Noto Serif Tamil"', lab: 'தமிழ்', at: t15 + 1.38, y: 690 },
    ];
    for (const rw of rows) {
      const a = fadeWin(t, rw.at, end, .45, .6); if (a <= 0) continue;
      const dy = (1 - easeOut((t - rw.at) / .8)) * 22;
      txt(g, rw.s, W / 2, rw.y + dy, { font: rw.f, color: '#fff1d6', alpha: a, shadow: 36, shadowColor: 'rgba(255,170,90,.45)', ls: 2 });
      txt(g, rw.lab, W / 2, rw.y + 56 + dy, { font: rw.lab === 'தமிழ்' ? '600 26px "Noto Serif Tamil"' : (rw.lab === '华语' ? '500 30px "LXGW WenKai"' : '600 28px "Cormorant Garamond"'), color: '#e9c98f', alpha: a * .9, ls: 6 });
    }
  },
};

// 10 · A SEAT KEPT FOR YOU, at dawn ----------------------------------------
SC.seat = {
  init() {
    const r = rng(91);
    this.hills = [
      karst({ seed: 101, base: 590, n: 9, hMin: 90, hMax: 210, wMin: 110, wMax: 200, top: '#d4d0cb', bottom: '#c8c4bf' }),
      karst({ seed: 103, base: 630, n: 7, hMin: 140, hMax: 300, wMin: 130, wMax: 230, top: '#a9aab0', bottom: '#999ca3', tex: .15, green: .2, rim: 'rgba(255,230,190,.3)' }),
    ];
    this.fog = fogBand(111, 2600, 240, '#f6efe4');
    // the kopitiam frame we look out from
    const fr = mk(W, H), g = fr.getContext('2d');
    g.fillStyle = vgrad(g, 0, H, [[0, '#2a201a'], [1, '#4a3a2d']]); g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'destination-out';
    g.beginPath(); g.moveTo(400, 790); g.lineTo(400, 470); g.ellipse(960, 470, 560, 330, 0, Math.PI, TAU); g.lineTo(1520, 790); g.closePath(); g.fill();
    g.globalCompositeOperation = 'source-over';
    for (const px of [310, 1610]) { g.fillStyle = hgrad(g, px - 90, px + 90, [[0, '#3b2e24'], [.5, '#8b7357'], [1, '#2e241c']]); g.fillRect(px - 90, 0, 180, 800); }
    g.fillStyle = 'rgba(20,14,10,.55)'; g.fillRect(0, 0, W, 70);
    g.fillStyle = vgrad(g, 790, H, [[0, '#7a6450'], [1, '#2a2019']]); g.fillRect(0, 790, W, H - 790);
    // floor tiles, a little Peranakan pattern
    g.save(); g.globalAlpha = .18; for (let y = 800; y < H; y += 36) for (let x = 0; x < W; x += 36) { g.fillStyle = ((x + y) / 36) % 2 ? '#2f5a6a' : '#e7d8b8'; g.fillRect(x + (y % 72 ? 18 : 0), y, 30, 30); } g.restore();
    this.frame = fr;
    const os = mk(W, H), o = os.getContext('2d');
    o.fillStyle = vgrad(o, 640, 800, [[0, '#e2cfb0'], [1, '#b49a78']]); o.fillRect(0, 650, W, 160);
    for (let i = 0; i < 11; i++) { const x = i * 190 - 60; o.fillStyle = ['#cfdccb', '#f0dfc2', '#ecd0b2', '#cdd8de'][i % 4]; o.fillRect(x, 560, 186, 110); o.fillStyle = 'rgba(255,255,255,.35)'; o.fillRect(x, 560, 186, 8); o.fillStyle = 'rgba(120,100,80,.25)'; o.fillRect(x + 30, 590, 40, 50); o.fillRect(x + 110, 590, 40, 50); }
    this.street = blurCopy(os, 4);
    const bm = mk(W, H), b = bm.getContext('2d');
    const bgr = b.createLinearGradient(1300, 300, 800, 1000); bgr.addColorStop(0, 'rgba(255,222,165,.20)'); bgr.addColorStop(1, 'rgba(255,222,165,0)');
    b.fillStyle = bgr; b.beginPath(); b.moveTo(900, 200); b.lineTo(1500, 260); b.lineTo(1350, 1080); b.lineTo(380, 1080); b.closePath(); b.fill();
    this.beam = blurCopy(bm, 40);
    // the table: one cup half finished, one fresh cup, and an empty stool pulled out
    const tb = mk(W, H), t = tb.getContext('2d');
    ellipse(t, 960, 1000, 560, 80); t.fillStyle = 'rgba(0,0,0,.35)'; t.fill();
    t.fillStyle = '#2b211a'; t.fillRect(940, 860, 40, 160);
    ellipse(t, 960, 845, 520, 110); t.fillStyle = vgrad(t, 735, 955, [[0, '#f5f2ec'], [1, '#d2ccc2']]); t.fill();
    t.save(); t.clip(); for (let i = 0; i < 30; i++) { t.strokeStyle = `rgba(120,120,128,${.06 + r() * .12})`; t.lineWidth = .6 + r() * 1.6; let x = 440 + r() * 1040, y = 740 + r() * 200; t.beginPath(); t.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - .3) * 80; y += (r() - .5) * 20; t.lineTo(x, y); } t.stroke(); } t.restore();
    ellipse(t, 960, 851, 520, 112); t.strokeStyle = 'rgba(60,45,35,.35)'; t.lineWidth = 4; t.stroke();
    // folded newspaper
    t.save(); t.translate(600, 830); t.rotate(-.12); t.fillStyle = '#e9e4d6'; t.fillRect(-90, -30, 180, 60); t.fillStyle = 'rgba(60,60,60,.35)'; for (let k = 0; k < 7; k++) t.fillRect(-80, -22 + k * 7, 70 + (k % 3) * 20, 3); t.fillRect(10, -22, 70, 26); t.restore();
    this.table = tb;
    this.cupA = SC.kopi.drawCup.call(this, 760, 760, .62); this.geoA = this.cupGeom;
    this.cupB = SC.kopi.drawCup.call(this, 1130, 770, .66); this.geoB = this.cupGeom;
    // stool
    const st = mk(W, H), s = st.getContext('2d'); const sx = 1650, sy = 900;
    ellipse(s, sx + 20, 1075, 170, 22); s.fillStyle = 'rgba(0,0,0,.35)'; s.fill();
    s.fillStyle = '#3a2618'; for (const [x0, x1] of [[sx - 105, sx - 140], [sx + 105, sx + 140], [sx - 40, sx - 48], [sx + 40, sx + 48]]) { s.beginPath(); s.moveTo(x0 - 11, sy + 10); s.lineTo(x0 + 11, sy + 10); s.lineTo(x1 + 9, 1080); s.lineTo(x1 - 9, 1080); s.closePath(); s.fill(); }
    s.fillStyle = '#4a2f1c'; s.fillRect(sx - 150, sy - 4, 300, 30); ellipse(s, sx, sy + 26, 150, 30); s.fill();
    ellipse(s, sx, sy - 4, 150, 32); s.fillStyle = vgrad(s, sy - 36, sy + 28, [[0, '#a8743f'], [1, '#6e4626']]); s.fill();
    s.strokeStyle = 'rgba(255,222,170,.3)'; s.lineWidth = 2; for (const k of [.85, .6, .35]) { ellipse(s, sx, sy - 4, 150 * k, 32 * k); s.stroke(); }
    this.stool = st;
  },
  cam(lt, D) { const u = easeIO(clamp((lt - 2) / 9)); return { z: 1.0 + .16 * u, x: -110 * u, y: -60 * u }; },
  draw(g, lt, D, t) {
    const sun = sstep(0, 8, lt);
    fillSky(g, [[0, '#56617a'], [.45, '#b6b1b0'], [.8, '#f1d6b2'], [1, '#ffe7c4']], 0, 640);
    glow(g, 1180, lerp(560, 470, sun), 900, '#ffcf8f', .35 + .25 * sun);
    glow(g, 1180, lerp(560, 470, sun), 220, '#fff5de', .6);
    g.drawImage(this.hills[0].c, -300 - lt * 4, 0);
    drawFog(g, this.fog, 440, lt * 16, .5);
    g.drawImage(this.hills[1].c, -400 - lt * 7, 0);
    drawFog(g, this.fog, 520, lt * 24 + 500, .45);
    // the street outside at dawn
    g.fillStyle = vgrad(g, 600, 780, [[0, '#d9c3a2'], [1, '#a88e6e']]); g.fillRect(0, 640, W, 160);
    g.drawImage(this.street, 0, 0);
    glow(g, 1180, 520, 500, '#fff1d8', .25 * sun);
    g.drawImage(this.frame, 0, 0);
    g.save(); g.globalCompositeOperation = 'lighter'; g.drawImage(this.beam, 0, 0); g.restore();
    g.drawImage(this.table, 0, 0);
    g.drawImage(this.stool, 0, 0);
    g.drawImage(this.cupA, 0, 0); this.cupGeom = this.geoA; SC.kopi.coffee.call(this, g, lt, .45, 0);
    g.drawImage(this.cupB, 0, 0); this.cupGeom = this.geoB; SC.kopi.coffee.call(this, g, lt, 1, sstep(4.5, 6.5, lt) * .8);
    steam(g, this.geoB.cx, this.geoB.rimY - 4, lt, 3, .75, .2, 7);
    // the light comes to rest in your cup
    const tRest = OFF + LINES[17].s - this.s0 + 1.4;
    const u = easeIO(clamp((lt - .5) / (tRest - .5)));
    const ox = lerp(1500, this.geoB.cx, u) + Math.sin(lt * 1.3) * 20 * (1 - u), oy = lerp(380, this.geoB.rimY + 4, u) - Math.sin(u * Math.PI) * 80;
    orb(g, ox, oy, lerp(.7, .45, u), 1 - .6 * sstep(tRest, tRest + 1.2, lt), .7, lt);
  },
  overlay(g, lt, D, t) {
    const t0 = 83.0;
    const a = sstep(t0 - .5, t0 + 1.5, t);
    if (a <= 0) return;
    const tg = TMP.getContext('2d'); tg.clearRect(0, 0, W, H); tg.drawImage(main, 0, 0);
    g.save(); g.globalAlpha = a; g.filter = `blur(${10 * a}px)`; g.drawImage(TMP, 0, 0); g.restore();
    g.fillStyle = `rgba(14,10,8,${.58 * a})`; g.fillRect(0, 0, W, H);
    const k = clamp((t - t0) / 2.2);
    g.save(); g.globalAlpha = a; g.font = '900 210px "Noto Serif SC"'; g.textAlign = 'center'; g.letterSpacing = '40px';
    const sw = ((t - t0) / 3) % 1;
    const gr = g.createLinearGradient(640, 300, 1280, 560);
    gr.addColorStop(0, '#b9a07a'); gr.addColorStop(clamp(sw - .15), '#e7d7bb'); gr.addColorStop(clamp(sw), '#fffaf0'); gr.addColorStop(clamp(sw + .15), '#e2d2b4'); gr.addColorStop(1, '#c9cfd6');
    g.shadowColor = 'rgba(255,220,170,.45)'; g.shadowBlur = 50;
    if (k < 1) g.filter = `blur(${(1 - easeOut(k)) * 12}px)`;
    g.fillStyle = gr; g.fillText('霹雳', W / 2 + 20, 500 + (1 - easeOut(k)) * 20); g.restore();
    txt(g, 'PERAK · MALAYSIA', W / 2, 590, { font: '600 40px "Cormorant Garamond"', color: '#efe6d6', alpha: sstep(t0 + .8, t0 + 2, t), ls: 18 });
    txt(g, '山是银色的，人情是暖的。', W / 2, 690, { font: '500 50px "LXGW WenKai"', color: '#fff3dd', alpha: sstep(t0 + 1.8, t0 + 3, t), ls: 6, shadow: 20 });
    txt(g, 'Jom ke Perak!', W / 2, 800, { font: 'italic 500 76px "Cormorant Garamond"', color: '#f0c97a', alpha: sstep(t0 + 3, t0 + 4.2, t), ls: 2, shadow: 26, shadowColor: 'rgba(255,170,80,.5)' });
  },
};

// ================================================================ compositor
const OFF = NARR_OFFSET;
const SB = [mk(W, H), mk(W, H)];
let VIG, GRAIN = [];

function buildPost() {
  VIG = mk(W, H); const g = VIG.getContext('2d');
  const gr = g.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * 1.05);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.62)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const r = rng(999);
  for (let k = 0; k < 6; k++) {
    const c = mk(512, 512), cg = c.getContext('2d'); const id = cg.createImageData(512, 512);
    for (let i = 0; i < 512 * 512; i++) { const v = 128 + (r() + r() + r() - 1.5) * 90; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; }
    cg.putImageData(id, 0, 0); GRAIN.push(c);
  }
}

function subtitle(g, t) {
  LINES.forEach((ln, i) => {
    if (i === 14) return; // shown large on screen instead
    const a = fadeWin(t, ln.s + OFF - .08, ln.e + OFF + .35, .22, .25);
    if (a > 0) txt(g, ln.zh, W / 2, H - BAR / 2 + 15, { font: '500 40px "LXGW WenKai"', color: '#efe8da', alpha: a, ls: 3 });
  });
}

function placeLabel(g, t) {
  for (const s of SCENES) {
    if (!s.place) continue;
    const a = fadeWin(t, s.s + .5, s.e - .15, .7, .5); if (a <= 0) continue;
    const x = 110, y = BAR + 84; const dx = (1 - easeOut((t - s.s - .5) / 1)) * -14;
    g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(240,232,215,.8)'; g.fillRect(x - 22 + dx, y - 40, 3, 74); g.restore();
    txt(g, s.place[0], x + dx, y, { font: '500 36px "LXGW WenKai"', color: '#f6f0e4', align: 'left', alpha: a, ls: 4, shadow: 16 });
    txt(g, s.place[1], x + dx, y + 32, { font: '600 18px "Cormorant Garamond"', color: '#e6dcc8', align: 'left', alpha: a * .9, ls: 7, shadow: 10 });
  }
}

function renderFrame(t) {
  M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1; M.globalCompositeOperation = 'source-over'; M.filter = 'none';
  M.fillStyle = '#000'; M.fillRect(0, 0, W, H);
  const act = [];
  SCENES.forEach((s, i) => { const a0 = s.s - (i ? XF / 2 : 0), a1 = s.e + (i < SCENES.length - 1 ? XF / 2 : 1); if (t >= a0 && t < a1) act.push(i); });
  act.forEach((i, k) => {
    const s = SCENES[i], sc = SC[s.id], D = s.e - s.s, lt = t - s.s;
    const buf = SB[k % 2], g = buf.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none';
    g.clearRect(0, 0, W, H);
    sc.draw(g, lt, D, t);
    const alpha = i === 0 ? 1 : sstep(s.s - XF / 2, s.s + XF / 2, t);
    const cam = sc.cam ? sc.cam(lt, D) : { z: 1 + .05 * easeIO(lt / D), x: 0, y: 0 };
    M.save(); M.globalAlpha = alpha; M.imageSmoothingQuality = 'high';
    M.translate(W / 2 + cam.x, H / 2 + cam.y); M.scale(cam.z, cam.z); M.drawImage(buf, -W / 2, -H / 2);
    M.restore();
    if (sc.overlay) { M.save(); M.globalAlpha = 1; sc.overlay(M, lt, D, t); M.restore(); }
  });
  // post: vignette, grain
  M.drawImage(VIG, 0, 0);
  const gi = Math.floor(t * FPS) % GRAIN.length;
  M.save(); M.globalCompositeOperation = 'overlay'; M.globalAlpha = .09;
  const pat = M.createPattern(GRAIN[gi], 'repeat'); const ox = (Math.floor(t * FPS) * 137) % 512, oy = (Math.floor(t * FPS) * 251) % 512;
  M.translate(-ox, -oy); M.fillStyle = pat; M.fillRect(0, 0, W + 512, H + 512); M.restore();
  // letterbox
  M.fillStyle = '#000'; M.fillRect(0, 0, W, BAR); M.fillRect(0, H - BAR, W, BAR);
  placeLabel(M, t);
  subtitle(M, t);
  // fade in / out
  const fade = Math.max(1 - sstep(0, 1.6, t), sstep(DURATION - 1.4, DURATION - .05, t));
  if (fade > 0) { M.fillStyle = `rgba(0,0,0,${fade})`; M.fillRect(0, 0, W, H); }
}

async function boot() {
  const all = LINES.map(l => l.zh).join('') + '银霹雳马来语近打谷锡矿旧地怡保旧街场石灰岩洞庙太平湖皇城江沙邦咯岛皇家贝伦雨林吃饱了吗华语山是银色的人情是暖白咖啡老街茶室同乐饭店安记面家';
  await Promise.all([
    document.fonts.load('500 40px "LXGW WenKai"', all),
    document.fonts.load('900 100px "Noto Serif SC"', '银霹雳'),
    document.fonts.load('600 46px "Noto Serif SC"', '白咖啡'),
    document.fonts.load('600 40px "Cormorant Garamond"', 'PERAK MALAYSIA KEDAI KOPI RESTORAN ROTI TEH'),
    document.fonts.load('italic 500 76px "Cormorant Garamond"', 'Jom ke Perak! Dah makan?'),
    document.fonts.load('600 72px "Noto Serif Tamil"', 'சாப்பிட்டீங்களா? தமிழ்'),
  ]);
  await document.fonts.ready;
  buildPost();
  for (const s of SCENES) { SC[s.id].s0 = s.s; SC[s.id].init(); }
  window.READY = true;
}
window.renderFrame = renderFrame;
boot().catch(e => { window.BOOT_ERROR = String(e && e.stack || e); });
