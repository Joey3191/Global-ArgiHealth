// 《霹雳》长片 — the whole state of Perak in real photographs, narrated, in one language per page.
// Data (lines, shots, places, cues, strings) comes from long_<lang>.js, made by tools/build_long.py.
// Photos: Wikimedia Commons, by the photographers named in the data (see CREDITS_LONG.md).
const W = 1920, H = 1080, BAR = 100;
const main = document.getElementById('c');
const M = main.getContext('2d');
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeIO = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
function txt(g, s, x, y, o = {}) {
  const { font, color = '#fff', align = 'center', alpha = 1, ls = 0, shadow = 0, shadowColor = 'rgba(0,0,0,.65)', blur = 0 } = o;
  if (alpha <= 0.003) return;
  g.save(); g.globalAlpha = clamp(alpha); g.font = font; g.textAlign = align; g.textBaseline = 'alphabetic'; g.letterSpacing = ls + 'px';
  if (shadow) { g.shadowColor = shadowColor; g.shadowBlur = shadow; }
  if (blur > .3) g.filter = `blur(${blur}px)`;
  const xx = align === 'center' ? x + ls / 2 : x;
  g.fillStyle = color; g.fillText(s, xx, y); g.restore();
}
const textW = (g, s, font, ls) => { g.save(); g.font = font; g.letterSpacing = ls + 'px'; const w = g.measureText(s).width; g.restore(); return w; };
function fadeWin(t, a, b, fi = .5, fo = .5) { return sstep(a, a + fi, t) * (1 - sstep(b - fo, b, t)); }

const XF = 1.1;
const TMP = mk(W, H);
let VIG, GRAIN = [];
const IMG = {};
const ZH = LANG === 'zh';
const FONT = '"LXGW WenKai", "Noto Serif SC"';

function buildPost() {
  VIG = mk(W, H); const g = VIG.getContext('2d');
  const gr = g.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, H * 1.1);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const r = rng(999);
  for (let k = 0; k < 6; k++) {
    const c = mk(512, 512), cg = c.getContext('2d'); const id = cg.createImageData(512, 512);
    for (let i = 0; i < 512 * 512; i++) { const v = 128 + (r() + r() + r() - 1.5) * 90; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; }
    cg.putImageData(id, 0, 0); GRAIN.push(c);
  }
}

// One photograph with a slow move: k0 -> k1, each {z, fx, fy}.
// A photograph as wide as the picture area (between the black bars) fills it, with a gentle move.
// A narrower one is shown whole, never cut: centred on a blurred, darkened copy of itself.
const BLUR = new Map();
function drawShot(g, sh, u) {
  // Whole photo, never cropped: fit inside the picture area on a blurred backdrop, with a gentle push-in/out and drift.
  const im = sh.vid ? VCACHE.get(sh.cur) : IMG[sh.img]; if (!im) return;
  const iw = im.width, ih = im.height, VH = H - 2 * BAR;
  const e = easeIO(u) * .35 + u * .65;
  const z = lerp(sh.k0.z, sh.k1.z, e), drift = (lerp(sh.k0.fx, sh.k1.fx, e) - (sh.k0.fx + sh.k1.fx) / 2) * 800;
  g.imageSmoothingQuality = 'high';
  if ((sh.vid || sh.fill) && !sh.fit) { // moving footage (and 16:9 photo crops) fill the whole width: fill the whole width, the bars trim top and bottom; the clip carries its own camera move
    const s = Math.max(W / iw, VH / ih) * (1 + (z - 1.03) * .5), dw = iw * s, dh = ih * s;
    g.drawImage(im, lerp(0, W - dw, lerp(sh.k0.fx, sh.k1.fx, e)), lerp(BAR, BAR + VH - dh, sh.fy ?? lerp(sh.k0.fy, sh.k1.fy, e)), dw, dh); return;
  }
  const bg = BLUR.get(im);
  if (bg) { const bs = Math.max(W / bg.width, H / bg.height) * 1.08; g.drawImage(bg, W / 2 - bg.width * bs / 2, H / 2 - bg.height * bs / 2, bg.width * bs, bg.height * bs); }
  const s = Math.min(Math.min(VH / ih, W / iw) * Math.min(1, .92 + (z - 1) * .55), sh.maxup || 1e9); // small pictures are not blown up past maxup
  const dw = iw * s, dh = ih * s, slack = Math.max(0, (W - dw) / 2);
  const dx = W / 2 - dw / 2 + Math.max(-slack, Math.min(slack, drift)), dy = BAR + VH / 2 - dh / 2;
  g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 40; g.drawImage(im, dx, dy, dw, dh); g.restore();
}

// subtitles in the bottom bar; a line too wide for one row is split in two
const SUB_MAX = 1250;
function splitLine(g, s, font, ls) {
  if (textW(g, s, font, ls) <= SUB_MAX) return [s];
  const words = ZH ? [...s] : s.split(' '), sep = ZH ? '' : ' ';
  let best = null;
  const CLOSE = '，。、；：！？”’」）…—,.;:!?)', OPEN = '“‘「（(';
  for (let i = 1; i < words.length; i++) {
    if (CLOSE.includes(words[i][0]) || OPEN.includes(words[i - 1].slice(-1))) continue; // no row starts with a stop, none ends with an open quote
    const a = words.slice(0, i).join(sep), b = words.slice(i).join(sep);
    // even rows, and a clear preference for breaking just after a comma or a stop
    const d = Math.abs(textW(g, a, font, ls) - textW(g, b, font, ls)) - (CLOSE.includes(words[i - 1].slice(-1)) ? 160 : 0);
    if (!best || d < best.d) best = { a, b, d };
  }
  return [best.a, best.b];
}
const SPLIT = new Map();
function subtitle(g, t) {
  for (const ln of LINES) {
    if (ln.big) continue; // shown large on screen instead
    const a = fadeWin(t, ln.s - .08, ln.e + .5, .25, .3);
    if (a <= 0) continue;
    const f1 = ZH ? `500 40px ${FONT}` : `500 38px ${FONT}`, f2 = ZH ? `500 34px ${FONT}` : `500 33px ${FONT}`;
    if (!SPLIT.has(ln.text)) SPLIT.set(ln.text, splitLine(g, ln.text, f1, ZH ? 3 : 1));
    const rows = SPLIT.get(ln.text);
    if (rows.length === 1) txt(g, rows[0], W / 2, H - BAR / 2 + 14, { font: f1, color: '#efe8da', alpha: a, ls: ZH ? 3 : 1 });
    else rows.forEach((r, i) => txt(g, r, W / 2, H - BAR / 2 - 8 + i * 40, { font: f2, color: '#efe8da', alpha: a, ls: ZH ? 2 : 1 }));
  }
}

function placeLabel(g, t) {
  for (const p of PLACES) {
    const a = fadeWin(t, p.s + .4, p.e - .1, .7, .5); if (a <= 0) continue;
    const x = 110, y = BAR + 84; const dx = (1 - easeOut((t - p.s - .4) / 1)) * -14;
    g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(240,232,215,.85)'; g.fillRect(x - 22 + dx, y - 40, 3, 74); g.restore();
    txt(g, p.label, x + dx, y, { font: `500 36px ${FONT}`, color: '#f6f0e4', align: 'left', alpha: a, ls: ZH ? 4 : 1, shadow: 18, shadowColor: 'rgba(0,0,0,.8)' });
    txt(g, p.en, x + dx, y + 32, { font: '600 18px "Cormorant Garamond"', color: '#e6dcc8', align: 'left', alpha: a * .9, ls: 7, shadow: 12, shadowColor: 'rgba(0,0,0,.8)' });
  }
}

// what the photograph on screen shows (place, and the year for old ones), top-right in the bar
function photoNote(g, t) {
  const hide = (1 - sstep(CUES.end - .4, CUES.end + .4, t)) * (HOOKS.length ? sstep(HOOKS[HOOKS.length - 1].e + .2, HOOKS[HOOKS.length - 1].e + .8, t) : 1);
  for (const sh of SHOTS) {
    if (!sh.note) continue;
    const a = fadeWin(t, sh.s + .3, sh.e - .15, .45, .35) * hide; if (a <= 0) continue;
    txt(g, sh.note, W - 60, BAR / 2 + 8, { font: `500 22px ${FONT}`, color: '#aaa499', align: 'right', alpha: a * .9, ls: ZH ? 3 : 1 });
  }
}

// ---------------------------------------------------------------- overlays
function overlayTitle(g, t) {
  const [a0, a1] = CUES.title;
  const a = fadeWin(t, a0, a1, 1.0, .9);
  if (a <= 0) return;
  const rise = (1 - easeOut((t - a0) / 1.6)) * 26;
  g.fillStyle = `rgba(10,14,20,${.38 * a})`; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = a; g.font = ZH ? '900 300px "Noto Serif SC"' : '600 230px "Cormorant Garamond"'; g.textAlign = 'center';
  if (!ZH) g.letterSpacing = '24px';
  const sw = ((t - a0) / 2.2) % 1;
  const gr = g.createLinearGradient(560, 250, 1360, 560);
  gr.addColorStop(0, '#a7b0ba'); gr.addColorStop(clamp(sw - .12), '#d3d9df'); gr.addColorStop(clamp(sw), '#ffffff'); gr.addColorStop(clamp(sw + .12), '#d3d9df'); gr.addColorStop(1, '#98a2ad');
  g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 40 * a;
  if (t - a0 < 1.2) g.filter = `blur(${(1 - (t - a0) / 1.2) * 10}px)`;
  g.fillStyle = gr; g.fillText(STR.titleBig, W / 2 + (ZH ? 0 : 12), (ZH ? 540 : 520) + rise); g.restore();
  txt(g, STR.titleSub1, W / 2, 650 + rise, { font: `600 54px "Cormorant Garamond", ${FONT}`, color: '#eef2f6', alpha: a * sstep(a0 + .5, a0 + 1.4, t), ls: ZH ? 30 : 14, shadow: 20 });
  txt(g, STR.titleSub2, W / 2, 715 + rise, { font: `500 30px ${FONT}`, color: '#d9dee4', alpha: a * sstep(a0 + 1, a0 + 1.9, t), ls: ZH ? 10 : 3, shadow: 16 });
}

function overlayDahMakan(g, t) {
  const { q, rows: tr, end } = CUES.dm;
  const dim = fadeWin(t, q - .4, end + .3, .5, .6);
  if (dim <= 0) return;
  g.fillStyle = `rgba(8,6,10,${.66 * dim})`; g.fillRect(0, 0, W, H);
  const big = fadeWin(t, q - .05, tr + .2, .35, .45);
  if (big > 0) { const sc = 1 + .04 * (t - q); g.save(); g.translate(W / 2, 560); g.scale(sc, sc); txt(g, STR.dmBig, 0, 0, { font: ZH ? `500 150px ${FONT}` : 'italic 500 170px "Cormorant Garamond"', color: '#fff1d6', alpha: big, shadow: 50, shadowColor: 'rgba(255,170,90,.55)', ls: ZH ? 8 : 2 }); g.restore(); }
  const R = {
    zh: { s: '吃饱了吗？', f: `500 96px ${FONT}`, lab: ZH ? '华语' : 'Bahasa Cina', lf: `500 30px ${FONT}` },
    ms: { s: 'Dah makan?', f: 'italic 500 104px "Cormorant Garamond"', lab: 'Bahasa Melayu', lf: '600 28px "Cormorant Garamond"' },
    ta: { s: 'சாப்பிட்டீங்களா?', f: '600 72px "Noto Serif Tamil"', lab: 'தமிழ்', lf: '600 26px "Noto Serif Tamil"' },
  };
  const order = ZH ? ['zh', 'ms', 'ta'] : ['ms', 'zh', 'ta'];
  order.forEach((k, i) => {
    const rw = R[k], at = tr + .02 + i * .68, y = 350 + i * 170;
    const a = fadeWin(t, at, end + .2, .45, .6); if (a <= 0) return;
    const dy = (1 - easeOut((t - at) / .8)) * 22;
    txt(g, rw.s, W / 2, y + dy, { font: rw.f, color: '#fff1d6', alpha: a, shadow: 36, shadowColor: 'rgba(255,170,90,.45)', ls: 2 });
    txt(g, rw.lab, W / 2, y + 56 + dy, { font: rw.lf, color: '#e9c98f', alpha: a * .9, ls: 6 });
  });
}

function overlayEnd(g, t) {
  const t0 = CUES.end;
  const a = sstep(t0 - .5, t0 + 1.5, t); // holds to the last frame
  if (a <= 0) return;
  const tg = TMP.getContext('2d'); tg.clearRect(0, 0, W, H); tg.drawImage(main, 0, 0);
  // the fireworks stay sharp and bright behind the card: only a soft shade behind the words, and a light one overall
  g.fillStyle = `rgba(14,10,8,${.22 * a})`; g.fillRect(0, 0, W, H);
  const sh_ = g.createRadialGradient(W / 2, 560, 80, W / 2, 560, 760);
  sh_.addColorStop(0, `rgba(10,7,5,${.62 * a})`); sh_.addColorStop(.55, `rgba(10,7,5,${.35 * a})`); sh_.addColorStop(1, 'rgba(10,7,5,0)');
  g.fillStyle = sh_; g.fillRect(0, 0, W, H);
  const k = clamp((t - t0) / 2.2);
  g.save(); g.globalAlpha = a; g.font = ZH ? '900 210px "Noto Serif SC"' : '600 190px "Cormorant Garamond"'; g.textAlign = 'center'; g.letterSpacing = ZH ? '40px' : '30px';
  const sw = ((t - t0) / 3) % 1;
  const gr = g.createLinearGradient(640, 300, 1280, 560);
  gr.addColorStop(0, '#b9a07a'); gr.addColorStop(clamp(sw - .15), '#e7d7bb'); gr.addColorStop(clamp(sw), '#fffaf0'); gr.addColorStop(clamp(sw + .15), '#e2d2b4'); gr.addColorStop(1, '#c9cfd6');
  g.shadowColor = 'rgba(255,220,170,.45)'; g.shadowBlur = 50;
  if (k < 1) g.filter = `blur(${(1 - easeOut(k)) * 12}px)`;
  g.fillStyle = gr; g.fillText(STR.endBig, W / 2 + (ZH ? 20 : 15), (ZH ? 500 : 480) + (1 - easeOut(k)) * 20); g.restore();
  txt(g, STR.endSub, W / 2, 590, { font: '600 40px "Cormorant Garamond"', color: '#efe6d6', alpha: a * sstep(t0 + .8, t0 + 2, t), ls: 18 });
  txt(g, STR.endLine, W / 2, 690, { font: `500 ${ZH ? 50 : 46}px ${FONT}`, color: '#fff3dd', alpha: a * sstep(t0 + 1.8, t0 + 3, t), ls: ZH ? 6 : 2, shadow: 20 });
  txt(g, 'Jom ke Perak!', W / 2, 800, { font: 'italic 500 76px "Cormorant Garamond"', color: '#f0c97a', alpha: a * sstep(t0 + 3, t0 + 4.2, t), ls: 2, shadow: 26, shadowColor: 'rgba(255,170,80,.5)' });
  brandEnd(g, t, a);
}


// ---------------------------------------------------------------- cold open: one photograph per beat, a place name on each
function hookLayer(g, t) {
  if (!HOOKS.length || t > HOOKS[HOOKS.length - 1].e + .3) return;
  const end = HOOKS[HOOKS.length - 1].e;
  g.fillStyle = `rgba(0,0,0,${.22 * (1 - sstep(end - .1, end + .3, t))})`; g.fillRect(0, 0, W, H);
  const h = HOOKS.find(x => t >= x.s && t < x.e); if (!h) return;
  const u = (t - h.s) / (h.e - h.s);
  const a = sstep(0, .1, u) * (1 - sstep(.86, 1, u));
  const sc = 1.14 - .14 * easeOut(u / .4);
  g.save(); g.translate(W / 2, H / 2 + 50); g.scale(sc, sc);
  txt(g, h.label, 0, 0, { font: ZH ? '900 156px "Noto Serif SC"' : '600 150px "Cormorant Garamond"', color: '#ffffff', alpha: a, ls: ZH ? 34 : 18, shadow: 46, shadowColor: 'rgba(0,0,0,.75)' });
  g.restore();
}

// ---------------------------------------------------------------- maps (map_perak.js)
function mapPath(g, proj, ring) { g.beginPath(); ring.forEach(([lo, la], i) => { const [x, y] = proj(lo, la); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); }
function ringLen(proj, ring) { let L = 0; for (let i = 1; i < ring.length; i++) { const [a, b] = proj(...ring[i - 1]), [c, d] = proj(...ring[i]); L += Math.hypot(c - a, d - b); } return L; }
function drawStates(g, proj, o) {
  for (const [name, rings] of Object.entries(MAP.states)) {
    if (name === 'Perak') continue;
    for (const r of rings) { mapPath(g, proj, r); g.fillStyle = o.nFill; g.fill(); g.strokeStyle = o.nStroke; g.lineWidth = o.nw; g.stroke(); }
  }
  for (const r of MAP.states.Perak) {
    mapPath(g, proj, r); g.fillStyle = o.pFill; g.fill();
    g.save(); g.strokeStyle = o.pStroke; g.lineWidth = o.pw; g.shadowColor = o.glow || 'transparent'; g.shadowBlur = o.glowB || 0;
    if (o.reveal !== undefined && o.reveal < 1) { const L = ringLen(proj, r); g.setLineDash([L * o.reveal, L]); }
    g.stroke(); g.restore();
  }
}
function riverPath(g, proj, k) {
  const pts = MAP.river.map(p => proj(...p)); let L = 0; const seg = [];
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
  let left = L * k; g.beginPath(); g.moveTo(...pts[0]);
  for (let i = 1; i < pts.length && left > 0; i++) {
    const f = Math.min(1, left / seg[i - 1]);
    g.lineTo(lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)); left -= seg[i - 1];
  }
}
// line 2, "rainforest in the north, the sea to the west, limestone hills in the middle, and the long Perak River"
function overlayMap(g, t) {
  const C = CUES.map; if (!C) return 0;
  const a = fadeWin(t, C.s, C.e, .7, .7); if (a <= 0) return 0;
  g.fillStyle = `rgba(5,9,15,${.8 * a})`; g.fillRect(0, 0, W, H);
  const S = 350, cx = W / 2 + 40, cy = H / 2 + 10, lo0 = 101.08, la0 = 4.78;
  const proj = (lo, la) => [cx + (lo - lo0) * S, cy - (la - la0) * S];
  g.save(); g.globalAlpha = a;
  const rev = easeIO((t - C.s) / 1.4);
  drawStates(g, proj, { nFill: 'rgba(255,255,255,.035)', nStroke: 'rgba(220,228,236,.16)', nw: 1.2, pFill: `rgba(190,202,214,${.12 * rev})`, pStroke: '#e8edf2', pw: 3, glow: 'rgba(200,220,255,.55)', glowB: 18, reveal: rev });
  txt(g, 'PERAK', proj(102.3, 4.32)[0], proj(102.3, 4.32)[1], { font: '600 40px "Cormorant Garamond"', color: '#dfe5ec', alpha: .8 * rev, ls: 16 });
  txt(g, ZH ? '马六甲海峡' : 'Selat Melaka', proj(99.95, 3.85)[0], proj(99.95, 3.85)[1], { font: `italic 500 26px ${ZH ? FONT : '"Cormorant Garamond"'}`, color: '#8fb3cf', alpha: .7 * rev, ls: ZH ? 8 : 3 });
  for (const w of C.words) {
    const k = sstep(w.t, w.t + .6, t); if (k <= 0) continue;
    const pop = 1 + .25 * (1 - easeOut((t - w.t) / .5));
    let x, y, col;
    if (w.key === 'north') { [x, y] = proj(101.33, 5.56); col = '#8fd39a';
      for (let i = 0; i < 14; i++) { const [tx, ty] = proj(101.0 + (i % 5) * .13 + (i > 9 ? .06 : 0), 5.42 + Math.floor(i / 5) * .12); g.save(); g.globalAlpha = a * k * .85; g.fillStyle = '#5fae72'; g.beginPath(); g.moveTo(tx, ty - 16); g.lineTo(tx - 9, ty + 6); g.lineTo(tx + 9, ty + 6); g.fill(); g.restore(); } }
    else if (w.key === 'west') { [x, y] = proj(100.05, 4.62); col = '#86c2ea';
      g.save(); g.globalAlpha = a * k * .8; g.strokeStyle = '#86c2ea'; g.lineWidth = 2.5;
      for (let i = 0; i < 3; i++) { g.beginPath(); for (let j = 0; j <= 40; j++) { const xx = x - 80 + j * 4, yy = y + 26 + i * 14 + Math.sin(j * .5 + t * 3 + i) * 4; j ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); } g.restore(); }
    else if (w.key === 'centre') { [x, y] = proj(101.2, 4.5); col = '#e8dcc4';
      g.save(); g.globalAlpha = a * k; g.fillStyle = '#cfc4ae';
      [[-34, 0, 26], [0, -8, 34], [34, 2, 22]].forEach(([dx, dy, s]) => { g.beginPath(); g.moveTo(x + dx, y + dy - 60 - s); g.lineTo(x + dx - s * .8, y + dy - 50); g.lineTo(x + dx + s * .8, y + dy - 50); g.fill(); }); g.restore(); }
    else { const rk = sstep(w.t - .2, w.t + 1.6, t); g.save(); g.globalAlpha = a; g.strokeStyle = '#5fb2f0'; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = 'rgba(90,170,255,.8)'; g.shadowBlur = 14; riverPath(g, proj, rk); g.stroke(); g.restore();
      [x, y] = proj(ZH ? 100.62 : 100.5, 5.04); col = '#8cc8f5'; }
    g.save(); g.translate(x, y); g.scale(pop, pop);
    txt(g, w.label, 0, 0, { font: ZH ? `700 46px ${FONT}` : `700 38px ${FONT}`, color: col, alpha: a * k, ls: ZH ? 6 : 1, shadow: 18, shadowColor: 'rgba(0,0,0,.9)' });
    g.restore();
  }
  g.restore();
  return a;
}
// the small route map, top right, through the whole tour
function miniMap(g, t) {
  if (!TOUR.length) return;
  const t0 = TOUR[0].s + .4, t1 = TOUR[TOUR.length - 1].e;
  const a = fadeWin(t, t0, t1, .9, .9); if (a <= 0) return;
  const S = 112, x1 = W - 70, y0 = BAR + 34, lo0 = 100.32, lo1 = 101.82, la1 = 5.92;
  const ox = x1 - (lo1 - lo0) * S;
  const proj = (lo, la) => [ox + (lo - lo0) * S, y0 + (la1 - la) * S];
  g.save(); g.globalAlpha = a;
  g.fillStyle = 'rgba(6,8,12,.42)'; g.beginPath(); g.roundRect(ox - 22, y0 - 18, (lo1 - lo0) * S + 44, (la1 - 3.62) * S + 56, 14); g.fill();
  g.save(); g.beginPath(); g.roundRect(ox - 22, y0 - 18, (lo1 - lo0) * S + 44, (la1 - 3.62) * S + 56, 14); g.clip();
  drawStates(g, proj, { nFill: 'rgba(255,255,255,.03)', nStroke: 'rgba(230,230,230,.14)', nw: 1, pFill: 'rgba(240,232,215,.10)', pStroke: 'rgba(240,232,215,.75)', pw: 1.6 });
  g.save(); g.strokeStyle = 'rgba(110,180,240,.55)'; g.lineWidth = 2; riverPath(g, proj, 1); g.stroke(); g.restore();
  g.restore();
  // where we are, and how we got here
  let cur = 0; for (let i = 0; i < TOUR.length; i++) if (t >= TOUR[i].s) cur = i;
  const P = TOUR.map(p => proj(p.lon, p.lat));
  const mv = cur > 0 ? easeIO((t - TOUR[cur].s) / 1.3) : 1;
  const here = cur > 0 ? [lerp(P[cur - 1][0], P[cur][0], mv), lerp(P[cur - 1][1], P[cur][1], mv)] : P[0];
  g.save(); g.setLineDash([3, 5]); g.strokeStyle = 'rgba(236,201,100,.35)'; g.lineWidth = 1.5; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); g.restore();
  g.save(); g.strokeStyle = '#ecc964'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(...P[0]); for (let i = 1; i < cur; i++) g.lineTo(...P[i]); g.lineTo(...here); g.stroke(); g.restore();
  for (let i = 0; i <= cur; i++) { g.fillStyle = i < cur ? 'rgba(236,201,100,.8)' : '#ecc964'; g.beginPath(); g.arc(...P[i], 3, 0, 7); g.fill(); }
  const pulse = (t * 1.4) % 1;
  g.strokeStyle = `rgba(255,220,130,${.8 * (1 - pulse)})`; g.lineWidth = 2; g.beginPath(); g.arc(...here, 5 + pulse * 14, 0, 7); g.stroke();
  g.fillStyle = '#fff4d0'; g.shadowColor = 'rgba(255,200,90,.9)'; g.shadowBlur = 12; g.beginPath(); g.arc(...here, 5.5, 0, 7); g.fill(); g.shadowBlur = 0;
  txt(g, 'PERAK', ox + (lo1 - lo0) * S / 2, y0 + (la1 - 3.62) * S + 26, { font: '600 18px "Cormorant Garamond"', color: '#d9d0bd', alpha: .85, ls: 8 });
  g.restore();
}

// ---------------------------------------------------------------- the line's key fact, large
function callouts(g, t) {
  for (const c of CALLS) {
    const a = fadeWin(t, c.s, c.e, .35, .5); if (a <= 0) continue;
    const k = easeOut((t - c.s) / .8), x = 112, y = H - BAR - 128, dy = (1 - k) * 18;
    const n = [...c.big].length, cjk = /[一-鿿]/.test(c.big);
    const size = cjk ? (n > 5 ? 86 : 104) : (n > 14 ? 70 : n > 8 ? 86 : 112);
    const f = `900 ${size}px "Noto Serif SC"`; // its Latin has lining figures: 100+ reads as a number
    g.save(); g.globalAlpha = a; g.font = f; g.textAlign = 'left'; g.letterSpacing = cjk ? '6px' : '1px';
    const wB = g.measureText(c.big).width;
    const gr = g.createLinearGradient(x, y - size, x + wB, y);
    const sw = ((t - c.s) / 2.4) % 1;
    gr.addColorStop(0, '#c9a24c'); gr.addColorStop(clamp(sw - .15), '#f1d78f'); gr.addColorStop(clamp(sw), '#fff6dc'); gr.addColorStop(clamp(sw + .15), '#efd38a'); gr.addColorStop(1, '#c79c45');
    g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 30; g.fillStyle = gr; g.fillText(c.big, x, y + dy);
    g.restore();
    g.save(); g.globalAlpha = a; g.fillStyle = '#ecc964'; g.fillRect(x + 2, y + 22 + dy, Math.min(wB, 260) * k, 4); g.restore();
    txt(g, c.small, x + 2, y + 66 + dy, { font: `500 ${ZH ? 34 : 32}px ${FONT}`, color: '#f6eedd', align: 'left', alpha: a, ls: ZH ? 5 : 2, shadow: 18, shadowColor: 'rgba(0,0,0,.85)' });
  }
}

// ---------------------------------------------------------------- brand (brand.js)
let LOGO = null, LOGO_OPAQUE = false, ICON = null;
function drawImgMark(g, im, opaque, cx, cy, h, a, shadow) {
  if (!im || a <= 0) return 0;
  const w = im.width / im.height * h;
  g.save(); g.globalAlpha = clamp(a);
  if (opaque) {
    const r = Math.min(16, h * .08);
    g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = h * .18; g.shadowOffsetY = h * .03;
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(cx - w / 2, cy - h / 2, w, h, r); g.fill(); g.restore();
    g.beginPath(); g.roundRect(cx - w / 2, cy - h / 2, w, h, r); g.clip();
  }
  else if (shadow) { g.shadowColor = 'rgba(0,0,0,.65)'; g.shadowBlur = h * .07; g.shadowOffsetY = h * .012; }
  g.imageSmoothingQuality = 'high'; g.drawImage(im, cx - w / 2, cy - h / 2, w, h); g.restore();
  return w;
}
const drawLogo = (g, cx, cy, h, a) => drawImgMark(g, LOGO, LOGO_OPAQUE, cx, cy, h, a, true);
function brandOpening(g, t) {
  if (!BRAND) return;
  const [b0, b1] = CUES.brand || [.5, 3.0];
  const o = fadeWin(t, b0, b1, .45, .5);
  if (o <= 0) return;
  g.fillStyle = `rgba(0,0,0,${.5 * o})`; g.fillRect(0, 0, W, H);
  drawLogo(g, W / 2, 500 - (1 - easeOut(clamp((t - b0) / 1.2))) * 10, 330, o);
  txt(g, STR.presents, W / 2, 738, { font: `500 34px ${FONT}`, color: '#efe8da', alpha: o * .95, ls: ZH ? 18 : 6, shadow: 14 });
}
// the corner mark: the same place and size from the first frame to the last
function brandMark(g) {
  if (!BRAND) return;
  const x = W - 56, nm = BRAND.short || BRAND.name;
  const f1 = `600 28px ${FONT}`, f2 = `500 22px ${FONT}`;
  const tw = Math.max(textW(g, nm, f1, 3), BRAND.tel ? textW(g, BRAND.tel, f2, 2) : 0);
  const two = !!BRAND.tel, y1 = two ? H - BAR / 2 - 6 : H - BAR / 2 + 10;
  txt(g, nm, x, y1, { font: f1, color: '#ecc964', align: 'right', alpha: .92, ls: 3, shadow: 8 });
  if (two) txt(g, BRAND.tel, x, y1 + 30, { font: f2, color: '#ddd6c8', align: 'right', alpha: .85, ls: 2 });
  const im = ICON || LOGO;
  if (im) drawImgMark(g, im, im === LOGO && LOGO_OPAQUE, x - tw - 16 - (im.width / im.height * 66) / 2, H - BAR / 2, 66, .95);
}
function brandEnd(g, t, a) {
  if (!BRAND || a <= 0) return;
  const t0 = CUES.end, b = a * sstep(t0 + 4.2, t0 + 5.4, t);
  if (b <= 0) return;
  const named = LOGO && BRAND.logoHasName;
  const lh = named ? 140 : 64, lw = LOGO ? LOGO.width / LOGO.height * lh : 0, gap = lw ? 34 : 0;
  const f1 = `500 ${named ? 40 : 34}px ${FONT}`, f2 = `500 27px ${FONT}`, l1 = named ? STR.endBy : BRAND.name + ' ' + STR.endBy;
  const line = BRAND.contact ? STR.contact + BRAND.contact : '';
  const tw = Math.max(textW(g, l1, f1, 4), line ? textW(g, line, f2, 2) : 0);
  const x0 = W / 2 - (lw + gap + tw) / 2, cy = 908;
  if (LOGO) drawLogo(g, x0 + lw / 2, cy, lh, b);
  const tx = x0 + lw + gap;
  txt(g, l1, tx, line ? cy - 8 : cy + 12, { font: f1, color: '#efe6d6', align: 'left', alpha: b, ls: ZH ? 4 : 2, shadow: 14 });
  if (line) txt(g, line, tx, cy + 40, { font: f2, color: '#ecc964', align: 'left', alpha: b * .95, ls: 2, shadow: 12 });
}

// ---------------------------------------------------------------- compositor
// moving footage: each video shot shows the frame for this moment, loaded (and graded) on demand
const VCACHE = new Map();
async function prepVideo(t) {
  const need = new Set();
  for (const sh of SHOTS) {
    if (!sh.vid) continue;
    const xf = sh.xf ?? XF;
    if (t < sh.s - xf / 2 || t >= sh.e + xf / 2) continue;
    const fi = Math.max(1, Math.min(sh.nf, 1 + Math.floor((t - (sh.s - xf / 2)) * FPS * sh.rate + 1e-6)));
    const src = sh.vid + 'f' + String(fi).padStart(4, '0') + '.jpg'; sh.cur = src; need.add(src);
    if (!VCACHE.has(src)) { const im = await loadImg(src); await im.decode().catch(() => {}); VCACHE.set(src, graded(im, !sh.fit)); }
  }
  for (const [k, c] of [...VCACHE]) if (!need.has(k)) { BLUR.delete(c); VCACHE.delete(k); }
}

async function renderFrame(t) {
  await prepVideo(t);
  M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1; M.globalCompositeOperation = 'source-over'; M.filter = 'none';
  M.fillStyle = '#000'; M.fillRect(0, 0, W, H);
  for (const sh of SHOTS) {
    const xf = sh.xf ?? XF;
    if (t < sh.s - xf / 2 || t >= sh.e + xf / 2) continue;
    const a = sh.s <= 0 ? 1 : sstep(sh.s - xf / 2, sh.s + xf / 2, t);
    const u = clamp((t - (sh.s - xf / 2)) / (sh.e - sh.s + xf));
    M.save(); M.globalAlpha = a; drawShot(M, sh, u); M.restore();
  }
  M.drawImage(VIG, 0, 0);
  const gi = Math.floor(t * FPS) % GRAIN.length;
  M.save(); M.globalCompositeOperation = 'overlay'; M.globalAlpha = .05;
  const pat = M.createPattern(GRAIN[gi], 'repeat'); const ox = (Math.floor(t * FPS) * 137) % 512, oy = (Math.floor(t * FPS) * 251) % 512;
  M.translate(-ox, -oy); M.fillStyle = pat; M.fillRect(0, 0, W + 512, H + 512); M.restore();
  hookLayer(M, t);
  overlayTitle(M, t);
  overlayMap(M, t);
  overlayDahMakan(M, t);
  M.fillStyle = '#000'; M.fillRect(0, 0, W, BAR); M.fillRect(0, H - BAR, W, BAR);
  placeLabel(M, t);
  miniMap(M, t);
  callouts(M, t);
  photoNote(M, t);
  if (t < END_CARD_OUT) subtitle(M, t);
  overlayEnd(M, t);
  brandOpening(M, t);
  const fade = Math.max(1 - sstep(0, HOOKS.length ? .35 : 1.6, t), sstep(TOTAL - 1.2, TOTAL - .05, t));
  if (fade > 0) { M.fillStyle = `rgba(0,0,0,${fade})`; M.fillRect(0, 0, W, H); }
  brandMark(M); // over everything, so every frame carries it
}

// one film grade over every photograph, so phone pictures, old prints and archive scans read as one film
const GRADE = 'contrast(1.06) saturate(.9) sepia(.08) brightness(.98)';
function graded(im, noBlur) {
  const c = mk(im.width, im.height), g = c.getContext('2d'); g.filter = GRADE; g.drawImage(im, 0, 0);
  if (!noBlur) {          // the blurred backdrop behind every photograph (shown whole)
    const b = mk(320, 320 * im.height / im.width), bg = b.getContext('2d');
    bg.filter = 'blur(10px) brightness(.42) saturate(.85)'; bg.drawImage(c, -16, -16, b.width + 32, b.height + 32); BLUR.set(c, b);
  }
  return c;
}

function loadImg(src) { return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('image ' + src)); im.src = src; }); }

async function boot() {
  const all = LINES.map(l => l.text).join('') + PLACES.map(p => p.label).join('') + Object.values(STR).join('') + '吃饱了吗？华语Bahasa Cina' +
    SHOTS.map(s => (s.by || '') + (s.note || '') + s.lic).join('') + HOOKS.map(h => h.label).join('') + CALLS.map(c => c.big + c.small).join('') + (CUES.map ? CUES.map.words.map(w => w.label).join('') : '') + '马六甲海峡' + (BRAND ? BRAND.name + (BRAND.short || '') + (BRAND.tel || '') + (BRAND.contact || '') : '');
  await Promise.all([
    document.fonts.load(`500 40px "LXGW WenKai"`, all),
    document.fonts.load('900 100px "Noto Serif SC"', '银霹雳' + all),
    document.fonts.load('700 46px "LXGW WenKai"', all),
    document.fonts.load('600 40px "Cormorant Garamond"', 'PERAK MALAYSIA KINTA VALLEY IPOH TAIPING SILVER'),
    document.fonts.load('italic 500 76px "Cormorant Garamond"', 'Jom ke Perak! Dah makan? All photographs'),
    document.fonts.load('600 72px "Noto Serif Tamil"', 'சாப்பிட்டீங்களா? தமிழ்'),
  ]);
  await document.fonts.ready;
  buildPost();
  if (BRAND && BRAND.logo) {
    LOGO = await loadImg(BRAND.logo); await LOGO.decode().catch(() => {});
    const c = mk(LOGO.width, LOGO.height), cg = c.getContext('2d'); cg.drawImage(LOGO, 0, 0);
    LOGO_OPAQUE = cg.getImageData(0, 0, 1, 1).data[3] > 250 && cg.getImageData(LOGO.width - 1, LOGO.height - 1, 1, 1).data[3] > 250;
  }
  if (BRAND && BRAND.icon) { ICON = await loadImg(BRAND.icon); await ICON.decode().catch(() => {}); }
  const srcs = [...new Set(SHOTS.map(s => s.img))];
  const ims = await Promise.all(srcs.map(loadImg));
  for (let i = 0; i < srcs.length; i++) { await ims[i].decode().catch(() => {}); IMG[srcs[i]] = graded(ims[i]); }
  window.READY = true;
}
window.renderFrame = renderFrame;
boot().catch(e => { window.BOOT_ERROR = String(e && e.stack || e); });
