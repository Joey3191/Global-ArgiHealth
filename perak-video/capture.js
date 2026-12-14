// Usage:
//   node capture.js stills <outDir> t1 t2 ...        -> PNG stills at the given times
//   node capture.js frames <outDir> <from> <to>       -> JPEG frames [from, to) at FPS
//   PAGE=real.html node capture.js ...                -> the same, for the photo version
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png' };
const PAGE = process.env.PAGE || 'index.html'; // real.html for the photo version

function serve() {
  return new Promise(res => {
    const srv = http.createServer((req, rsp) => {
      const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
      if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { rsp.writeHead(404); return rsp.end(); }
      rsp.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(rsp);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}

(async () => {
  const [mode, outDir, ...rest] = process.argv.slice(2);
  fs.mkdirSync(outDir, { recursive: true });
  const srv = await serve();
  const port = srv.address().port;
  const browser = await chromium.launch({ args: ['--no-proxy-server', '--force-color-profile=srgb'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.error('PAGE ERROR', e.message));
  await page.goto(`http://127.0.0.1:${port}/${PAGE}`);
  await page.waitForFunction(() => window.READY === true || window.BOOT_ERROR, null, { timeout: 180000 });
  const err = await page.evaluate(() => window.BOOT_ERROR);
  if (err) { console.error(err); process.exit(1); }
  const shot = async (t, file, type) => {
    await page.evaluate(t => window.renderFrame(t), t);
    await page.screenshot({ path: file, type, ...(type === 'jpeg' ? { quality: 94 } : {}), clip: { x: 0, y: 0, width: 1920, height: 1080 } });
  };
  if (mode === 'stills') {
    for (const ts of rest) { const t = parseFloat(ts); await shot(t, path.join(outDir, `t${t.toFixed(2).padStart(6, '0')}.png`), 'png'); }
  } else {
    const fps = 30; const [a, b] = rest.map(Number);
    const t0 = Date.now();
    for (let f = a; f < b; f++) {
      await shot(f / fps, path.join(outDir, `f${String(f).padStart(5, '0')}.jpg`), 'jpeg');
      if ((f - a) % 150 === 0) console.log(`frame ${f} (${((Date.now() - t0) / Math.max(1, f - a + 1)).toFixed(0)} ms/frame)`);
    }
  }
  await browser.close(); srv.close();
})();
