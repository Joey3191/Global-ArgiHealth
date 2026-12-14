// 《银色的地方》实拍版 — real photographs of Perak, slow camera moves, the same words.
// Photos: Wikimedia Commons, by the photographers named in shots.js (see CREDITS.md).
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
function fadeWin(t, a, b, fi = .5, fo = .5) { return sstep(a, a + fi, t) * (1 - sstep(b - fo, b, t)); }

const OFF = NARR_OFFSET;
const TMP = mk(W, H);
let VIG, GRAIN = [];
const IMG = {};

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
// z is zoom over "cover" fit; (fx, fy) is the point of the photo (0..1) held at frame centre.
function drawShot(g, sh, u) {
  const im = IMG[sh.img]; if (!im) return;
  const iw = im.width, ih = im.height;
  const e = sh.ease === 'lin' ? u : easeIO(u) * .35 + u * .65;
  const z = lerp(sh.k0.z, sh.k1.z, e), fx = lerp(sh.k0.fx, sh.k1.fx, e), fy = lerp(sh.k0.fy, sh.k1.fy, e);
  const s = Math.max(W / iw, H / ih) * z;
  const dw = iw * s, dh = ih * s;
  let dx = W / 2 - fx * dw, dy = H / 2 - fy * dh;
  dx = Math.min(0, Math.max(W - dw, dx)); dy = Math.min(0, Math.max(H - dh, dy));
  g.imageSmoothingQuality = 'high';
  g.drawImage(im, dx, dy, dw, dh);
}

function subtitle(g, t) {
  LINES.forEach((ln, i) => {
    if (i === 14) return; // shown large on screen instead
    const a = fadeWin(t, ln.s + OFF - .08, ln.e + OFF + .55, .3, .35);
    if (a > 0) txt(g, ln.zh, W / 2, H - BAR / 2 + 15, { font: '500 40px "LXGW WenKai"', color: '#efe8da', alpha: a, ls: 3 });
  });
}

function placeLabel(g, t) {
  for (const s of SCENES) {
    if (!s.place) continue;
    const a = fadeWin(t, s.s + .5, s.e - .15, .7, .5); if (a <= 0) continue;
    const x = 110, y = BAR + 84; const dx = (1 - easeOut((t - s.s - .5) / 1)) * -14;
    g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(240,232,215,.85)'; g.fillRect(x - 22 + dx, y - 40, 3, 74); g.restore();
    txt(g, s.place[0], x + dx, y, { font: '500 36px "LXGW WenKai"', color: '#f6f0e4', align: 'left', alpha: a, ls: 4, shadow: 18, shadowColor: 'rgba(0,0,0,.8)' });
    txt(g, s.place[1], x + dx, y + 32, { font: '600 18px "Cormorant Garamond"', color: '#e6dcc8', align: 'left', alpha: a * .9, ls: 7, shadow: 12, shadowColor: 'rgba(0,0,0,.8)' });
  }
}

// who took the photograph on screen, top-right in the bar
function photoCredit(g, t) {
  for (const sh of SHOTS) {
    if (!sh.by) continue;
    const a = fadeWin(t, sh.s + .4, sh.e - .2, .5, .4) * (1 - sstep(82.6, 83.4, t)); if (a <= 0) continue;
    txt(g, `${sh.note}　·　摄影 ${sh.by} · ${sh.lic}`, W - 60, BAR / 2 + 8, { font: '500 20px "LXGW WenKai"', color: '#aaa499', align: 'right', alpha: a * .9, ls: 1 });
  }
}

// ---------------------------------------------------------------- overlays
function overlayTitle(g, t) {
  const a0 = OFF + LINES[1].s - .15, a1 = 12.15;
  const a = fadeWin(t, a0, a1, 1.0, .9);
  if (a <= 0) return;
  const rise = (1 - easeOut((t - a0) / 1.6)) * 26;
  g.fillStyle = `rgba(10,14,20,${.38 * a})`; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = a; g.font = '900 300px "Noto Serif SC"'; g.textAlign = 'center';
  const sw = ((t - a0) / 2.2) % 1;
  const gr = g.createLinearGradient(760, 250, 1160, 560);
  gr.addColorStop(0, '#a7b0ba'); gr.addColorStop(clamp(sw - .12), '#d3d9df'); gr.addColorStop(clamp(sw), '#ffffff'); gr.addColorStop(clamp(sw + .12), '#d3d9df'); gr.addColorStop(1, '#98a2ad');
  g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 40 * a;
  if (t - a0 < 1.2) g.filter = `blur(${(1 - (t - a0) / 1.2) * 10}px)`;
  g.fillStyle = gr; g.fillText('银', W / 2, 540 + rise); g.restore();
  txt(g, 'PERAK', W / 2, 650 + rise, { font: '600 54px "Cormorant Garamond"', color: '#eef2f6', alpha: a * sstep(a0 + .5, a0 + 1.4, t), ls: 30, shadow: 20 });
  txt(g, '马来语 · 银', W / 2, 715 + rise, { font: '500 30px "LXGW WenKai"', color: '#d9dee4', alpha: a * sstep(a0 + 1, a0 + 1.9, t), ls: 10, shadow: 16 });
}

function overlayDahMakan(g, t) {
  const st = SCENES.find(s => s.id === 'street');
  const t14 = OFF + LINES[14].s, t15 = OFF + LINES[15].s;
  const dim = fadeWin(t, t14 - .4, st.e + .3, .5, .6);
  if (dim <= 0) return;
  g.fillStyle = `rgba(8,6,10,${.66 * dim})`; g.fillRect(0, 0, W, H);
  const big = fadeWin(t, t14 - .05, t15 + .2, .35, .45);
  if (big > 0) { const sc = 1 + .04 * (t - t14); g.save(); g.translate(W / 2, 560); g.scale(sc, sc); txt(g, '吃饱了吗？', 0, 0, { font: '500 150px "LXGW WenKai"', color: '#fff1d6', alpha: big, shadow: 50, shadowColor: 'rgba(255,170,90,.55)', ls: 8 }); g.restore(); }
  const end = st.e + .2;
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
}

function overlayEnd(g, t) {
  const t0 = 83.0;
  const a = sstep(t0 - .5, t0 + 1.5, t) * (1 - sstep(END_CARD_OUT - .8, END_CARD_OUT, t));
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
  txt(g, 'PERAK · MALAYSIA', W / 2, 590, { font: '600 40px "Cormorant Garamond"', color: '#efe6d6', alpha: a * sstep(t0 + .8, t0 + 2, t), ls: 18 });
  txt(g, '山是银色的，人情是暖的。', W / 2, 690, { font: '500 50px "LXGW WenKai"', color: '#fff3dd', alpha: a * sstep(t0 + 1.8, t0 + 3, t), ls: 6, shadow: 20 });
  txt(g, 'Jom ke Perak!', W / 2, 800, { font: 'italic 500 76px "Cormorant Garamond"', color: '#f0c97a', alpha: a * sstep(t0 + 3, t0 + 4.2, t), ls: 2, shadow: 26, shadowColor: 'rgba(255,170,80,.5)' });
  brandEnd(g, t, a);
}

// closing card: every photographer, by name
function overlayCredits(g, t) {
  const a = sstep(END_CARD_OUT - .4, END_CARD_OUT + .6, t);
  if (a <= 0) return;
  g.fillStyle = `rgba(10,9,8,${a})`; g.fillRect(0, 0, W, H);
  txt(g, '片中照片均为实拍 · 感谢以下摄影师', W / 2, 205, { font: '500 40px "LXGW WenKai"', color: '#efe6d6', alpha: a, ls: 6 });
  txt(g, 'All photographs are real, by these photographers, via Wikimedia Commons', W / 2, 250, { font: 'italic 500 26px "Cormorant Garamond"', color: '#bfb6a6', alpha: a, ls: 1 });
  const seen = new Map();
  for (const sh of SHOTS) if (sh.by) { const k = sh.by + ' — ' + sh.lic; if (!seen.has(k)) seen.set(k, sh.title); }
  const items = [...seen.keys()];
  const cols = items.length > 10 ? 2 : 1, per = Math.ceil(items.length / cols);
  const lh = Math.min(44, 560 / per);
  items.forEach((s, i) => {
    const c = Math.floor(i / per), r = i % per;
    const x = cols === 1 ? W / 2 : (c === 0 ? W / 2 - 40 : W / 2 + 40);
    txt(g, s, x, 330 + r * lh, { font: `500 ${Math.round(lh * .62)}px "LXGW WenKai"`, color: '#dcd4c4', align: cols === 1 ? 'center' : (c === 0 ? 'right' : 'left'), alpha: a });
  });
  if (BRAND) {
    txt(g, `出品：${BRAND.name}`, W / 2, H - BAR - (BRAND.line ? 112 : 82), { font: '500 30px "LXGW WenKai"', color: '#e6dccb', alpha: a, ls: 4 });
    if (BRAND.line) txt(g, BRAND.line, W / 2, H - BAR - 74, { font: '500 26px "LXGW WenKai"', color: '#ecc964', alpha: a * .95, ls: 2 });
  }
  txt(g, '文字与剪辑：Claude · 配乐：程序合成', W / 2, H - BAR - 40, { font: '500 24px "LXGW WenKai"', color: '#8f887c', alpha: a, ls: 3 });
}

// ---------------------------------------------------------------- brand (brand.js)
let LOGO = null, LOGO_OPAQUE = false, ICON = null;
function drawImgMark(g, im, opaque, cx, cy, h, a, shadow) {
  if (!im || a <= 0) return 0;
  const w = im.width / im.height * h;
  g.save(); g.globalAlpha = clamp(a);
  if (opaque) { // a logo on its own background: a card with rounded corners and a soft shadow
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
const textW = (g, s, font, ls) => { g.save(); g.font = font; g.letterSpacing = ls + 'px'; const w = g.measureText(s).width; g.restore(); return w; };
function brandLayer(g, t) {
  if (!BRAND) return;
  // opening: "xx 出品" before the first line is heard
  const o = fadeWin(t, .5, 3.0, .6, .5);
  if (o > 0) {
    g.fillStyle = `rgba(0,0,0,${.5 * o})`; g.fillRect(0, 0, W, H);
    if (LOGO && BRAND.logoHasName) { // the logo already carries the name
      drawLogo(g, W / 2, 500 - (1 - easeOut(clamp((t - .5) / 1.2))) * 10, 330, o);
      txt(g, '出品', W / 2, 738, { font: '500 34px "LXGW WenKai"', color: '#efe8da', alpha: o * .95, ls: 18, shadow: 14 });
    } else {
      drawLogo(g, W / 2, 470, LOGO ? 150 : 0, o);
      txt(g, BRAND.name, W / 2, LOGO ? 610 : 540, { font: '500 52px "LXGW WenKai"', color: '#f4efe6', alpha: o, ls: 6, shadow: 20 });
      txt(g, '出品', W / 2, LOGO ? 668 : 600, { font: '500 30px "LXGW WenKai"', color: '#d9d2c4', alpha: o * .9, ls: 16, shadow: 14 });
    }
  }
  // the whole film: a mark in the bottom-right of the frame, so a shared copy still says who made it
  const m = sstep(3.0, 4.0, t) * (1 - sstep(END_CARD_OUT - .8, END_CARD_OUT, t)) * (1 - fadeWin(t, 82.8, END_CARD_OUT, .6, .1));
  if (m > 0) {
    const x = W - 56, nm = BRAND.short || BRAND.name;
    const f1 = '600 28px "LXGW WenKai"', f2 = '500 22px "LXGW WenKai"';
    const tw = Math.max(textW(g, nm, f1, 3), BRAND.tel ? textW(g, BRAND.tel, f2, 2) : 0);
    const two = !!BRAND.tel, y1 = two ? H - BAR / 2 - 6 : H - BAR / 2 + 10;
    txt(g, nm, x, y1, { font: f1, color: '#ecc964', align: 'right', alpha: m * .92, ls: 3, shadow: 8 });
    if (two) txt(g, BRAND.tel, x, y1 + 30, { font: f2, color: '#ddd6c8', align: 'right', alpha: m * .85, ls: 2 });
    const mk_ = ICON || LOGO;
    if (mk_) drawImgMark(g, mk_, mk_ === LOGO && LOGO_OPAQUE, x - tw - 16 - (mk_.width / mk_.height * 66) / 2, H - BAR / 2, 66, m * .95);
  }
}
function brandEnd(g, t, a) { // under the end card
  if (!BRAND || a <= 0) return;
  const t0 = 83.0, b = a * sstep(t0 + 4.2, t0 + 5.4, t);
  if (b <= 0) return;
  const named = LOGO && BRAND.logoHasName; // the logo already says who: just "出品" beside it
  const lh = named ? 140 : 64, lw = LOGO ? LOGO.width / LOGO.height * lh : 0, gap = lw ? 34 : 0;
  const f1 = named ? '500 40px "LXGW WenKai"' : '500 34px "LXGW WenKai"', f2 = '500 27px "LXGW WenKai"', l1 = named ? '出品' : BRAND.name + ' 出品';
  const tw = Math.max(textW(g, l1, f1, 4), BRAND.line ? textW(g, BRAND.line, f2, 2) : 0);
  const x0 = W / 2 - (lw + gap + tw) / 2, cy = named ? 908 : 905;
  if (LOGO) drawLogo(g, x0 + lw / 2, cy, lh, b);
  const tx = x0 + lw + gap;
  txt(g, l1, tx, BRAND.line ? cy - 8 : cy + 12, { font: f1, color: '#efe6d6', align: 'left', alpha: b, ls: 4, shadow: 14 });
  if (BRAND.line) txt(g, BRAND.line, tx, cy + 40, { font: f2, color: '#ecc964', align: 'left', alpha: b * .95, ls: 2, shadow: 12 });
}

// ---------------------------------------------------------------- compositor
function renderFrame(t) {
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
  overlayTitle(M, t);
  overlayDahMakan(M, t);
  M.fillStyle = '#000'; M.fillRect(0, 0, W, BAR); M.fillRect(0, H - BAR, W, BAR);
  placeLabel(M, t);
  photoCredit(M, t);
  if (t < END_CARD_OUT) subtitle(M, t);
  overlayEnd(M, t);
  overlayCredits(M, t);
  brandLayer(M, t);
  const fade = Math.max(1 - sstep(0, 1.6, t), sstep(TOTAL - 1.2, TOTAL - .05, t));
  if (fade > 0) { M.fillStyle = `rgba(0,0,0,${fade})`; M.fillRect(0, 0, W, H); }
}

function loadImg(src) { return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('image ' + src)); im.src = src; }); }

async function boot() {
  const all = LINES.map(l => l.zh).join('') + '银霹雳马来语近打谷锡矿旧地怡保旧街场石灰岩洞庙太平湖皇城江沙邦咯岛皇家贝伦雨林吃饱了吗华语山是银色的人情是暖片中照片均为实拍感谢以下摄影师文字与剪辑配乐程序合成摄影·—' + SHOTS.map(s => (s.by || '') + (s.note || '') + s.lic).join('') + (BRAND ? BRAND.name + (BRAND.short || '') + (BRAND.tel || '') + (BRAND.line || '') + '出品：联络' : '');
  await Promise.all([
    document.fonts.load('500 40px "LXGW WenKai"', all),
    document.fonts.load('900 100px "Noto Serif SC"', '银霹雳'),
    document.fonts.load('600 40px "Cormorant Garamond"', 'PERAK MALAYSIA KINTA VALLEY IPOH TAIPING'),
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
  for (let i = 0; i < srcs.length; i++) { await ims[i].decode().catch(() => {}); IMG[srcs[i]] = ims[i]; }
  window.READY = true;
}
window.renderFrame = renderFrame;
boot().catch(e => { window.BOOT_ERROR = String(e && e.stack || e); });
