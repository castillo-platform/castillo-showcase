#!/usr/bin/env node
/* Erzeugt alle Bilder der Vergleichsseite und der Prototypen (kein Test): node tools/assets.js [teil] [--jobs=N]
   - <richtung>/icon-180.png, icon-192.png, icon-512.png (Home-Bildschirm)
   - <richtung>/startup-1206x2622.png, startup-1320x2868.png (Startbild iPhone 17/18 Pro und Pro Max)
   - img/hero-<richtung>.jpg und img/hero-niiku.jpg (Paper-Eingang, iPhone-Breite)
   - img/detail-<richtung>.png (Titel, Zeile, Knopf bei 2×)
   - img/m/<sicht>-<richtung>-<app>[-zurueckhaltend|-kraeftig].jpg (statische Matrix je Farbstufe, Live-iframe erst auf Tippen) */
'use strict';
const path = require('path');
const fs = require('fs');
const http = require('http');
const load = (names) => { for (const n of names) { try { return require(n); } catch { /* weiter */ } } throw new Error('Modul fehlt: ' + names[0]); };
const globalDir = (() => { try { return require('child_process').execSync('npm root -g', { encoding: 'utf8' }).trim(); } catch { return ''; } })();
const pw = load(['playwright', path.join(globalDir, 'playwright')]);
const DIR = path.resolve(__dirname, '..');
const ROOT = path.resolve(DIR, '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (f.startsWith(ROOT) && fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
const DIRS = [{ k: 'a', page: '#f4f5f7', font: 'Inter' }, { k: 'b', page: '#ece5d8', font: 'Bricolage Grotesque' }, { k: 'c', page: '#ffffff', font: 'Geist' }];
const ACC = ['#d54220', '#1f53b8', '#f2ab19'];
const VIEWS = {
  start: { paper: 'paper/home', finance: 'finance/home', omni: 'omni/home' },
  list: { paper: 'paper/list', finance: 'finance/list', omni: 'omni/mail' },
  detail: { paper: 'paper/home/doc:p2', finance: 'finance/list/booking:1', omni: 'omni/mail/mail:m2' },
  sheet: { paper: 'paper/home', finance: 'finance/home', omni: 'omni/home' },
  suggest: { paper: 'paper/home/suggest:paper', finance: 'finance/home/suggest:finance', omni: 'omni/home/suggest:omni' },
};
const ONLY = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : ''; /* optional: icons | heroes | details | matrix | startup */
const JOBS = Math.max(1, Number((process.argv.find((a) => a.startsWith('--jobs=')) || '').slice(7)) || Math.min(12, Math.floor(require('os').cpus().length / 2)));
const want = (x) => !ONLY || ONLY === x;

(async () => {
  const t0 = Date.now();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const BASE = `http://127.0.0.1:${server.address().port}/entwuerfe/designsprache/`;
  const b = await pw.chromium.launch();
  const iconHtml = (d, size) => `<!doctype html><html><head><link rel="stylesheet" href="${BASE}fonts.css"><style>
      html,body{margin:0;width:${size}px;height:${size}px;background:${d.page}}
      .i{width:${size}px;height:${size}px;display:grid;place-items:center;align-content:center;gap:${size * 0.055}px}
      b{font:700 ${size * 0.51}px/1 '${d.font}',Inter,sans-serif;letter-spacing:-0.04em;color:#16181d}
      .d{display:flex;gap:${size * 0.043}px} .d i{width:${size * 0.09}px;height:${size * 0.09}px;border-radius:${size * 0.027}px;display:block}
    </style></head><body><div class="i"><b>${d.k.toUpperCase()}</b><div class="d">${ACC.map((c) => `<i style="background:${c}"></i>`).join('')}</div></div></body></html>`;
  if (want('icons')) {
    for (const d of DIRS) for (const s of [512, 192, 180]) {
      const p = await b.newPage({ viewport: { width: s, height: s } });
      await p.setContent(iconHtml(d, s)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(100);
      fs.writeFileSync(path.join(DIR, d.k, `icon-${s}.png`), await p.screenshot());
      await p.close();
    }
  }
  if (want('startup')) {
    for (const d of DIRS) for (const [w, h] of [[402, 874], [440, 956]]) {
      const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 3 });
      await p.setContent(`<!doctype html><html><head><link rel="stylesheet" href="${BASE}fonts.css"><style>html,body{margin:0;height:100%;background:${d.page}}body{display:grid;place-items:center}b{font:700 96px/1 '${d.font}',Inter,sans-serif;letter-spacing:-0.04em;color:#16181d}</style></head><body><b>${d.k.toUpperCase()}</b></body></html>`);
      await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(100);
      fs.writeFileSync(path.join(DIR, d.k, `startup-${w * 3}x${h * 3}.png`), await p.screenshot());
      await p.close();
    }
  }
  const phone = async (dpr) => b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: dpr, isMobile: true, hasTouch: true });
  if (want('heroes')) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 600 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const h = await ctx.newPage();
    for (const [name, url] of [...DIRS.map((d) => [d.k, `${d.k}/index.html#paper/home`]), ['niiku', 'a/index.html?brand=niiku#paper/home']]) {
      await h.goto('about:blank'); await h.goto(BASE + url); await h.evaluate(() => document.fonts.ready); await h.waitForTimeout(500);
      await h.screenshot({ path: path.join(DIR, 'img', `hero-${name}.jpg`), type: 'jpeg', quality: 80 });
    }
    await ctx.close();
  }
  if (want('details')) {
    /* Drei Ausschnitte je Richtung bei 2×: Titel (Paper-Eingang), erste Zeile „Fällig“, Hauptknopf (Vorschläge) */
    const ctx = await phone(2); const p = await ctx.newPage();
    const clip = async (url, sel, w, center) => {
      await p.goto('about:blank'); await p.goto(BASE + url); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(450);
      await p.evaluate((x) => document.querySelector(x).scrollIntoView({ block: 'center' }), sel); await p.waitForTimeout(150);
      const r = await p.evaluate((x) => { const e = document.querySelector(x).getBoundingClientRect(); return { x: e.left, y: e.top, width: e.width, height: e.height }; }, sel);
      const cw = Math.min(w, r.width + 8), cx = center ? r.x + r.width / 2 - cw / 2 : Math.max(0, r.x - 4);
      return (await p.screenshot({ clip: { x: cx, y: Math.max(0, r.y - 4), width: cw, height: r.height + 8 } })).toString('base64');
    };
    for (const d of DIRS) {
      const title = await clip(`${d.k}/index.html#paper/home`, d.k === 'b' ? '.cs-page.is-top .cs-topbar__title' : '.cs-page.is-top .cs-largetitle h1', 190);
      const row = await clip(`${d.k}/index.html#paper/home`, '.cs-page.is-top .cs-group .cs-row--thumb', 360);
      const knopf = await clip(`${d.k}/index.html#paper/home/suggest:paper`, '.cs-page.is-top .cs-suggest__actions', 360);
      /* Ausschnitte in Gerätepixeln (2×) nebeneinander setzen: die Seite zeigt sie vergrößert */
      const q = await b.newPage({ viewport: { width: 760, height: 520 } });
      await q.setContent(`<html><body style="margin:0;background:${d.page};width:760px;height:520px;padding:16px;box-sizing:border-box;display:grid;align-content:start;gap:14px;justify-items:start;overflow:hidden">
        <img src="data:image/png;base64,${title}"><img src="data:image/png;base64,${row}"><img src="data:image/png;base64,${knopf}"></body></html>`);
      await q.waitForTimeout(100);
      fs.writeFileSync(path.join(DIR, 'img', `detail-${d.k}.png`), await q.screenshot());
      await q.close();
    }
    await ctx.close();
  }
  if (want('matrix')) {
    fs.mkdirSync(path.join(DIR, 'img', 'm'), { recursive: true });
    /* je Farbstufe: ausgewogen ohne Zusatz, die anderen mit -zurueckhaltend / -kraeftig; JOBS Seiten parallel */
    const items = [];
    for (const farbe of ['ausgewogen', 'zurueckhaltend', 'kraeftig']) for (const [view, routes] of Object.entries(VIEWS)) for (const d of DIRS) for (const [app, r] of Object.entries(routes)) items.push({ farbe, view, d, app, r });
    let next = 0;
    await Promise.all(Array.from({ length: JOBS }, async () => {
      const ctx = await phone(1.25); const p = await ctx.newPage();
      while (next < items.length) {
        const { farbe, view, d, app, r } = items[next++];
        const q = [view === 'sheet' ? 'open=more' : '', farbe === 'ausgewogen' ? '' : `farbe=${farbe}`].filter(Boolean).join('&');
        await p.goto('about:blank'); await p.goto(`${BASE}${d.k}/index.html${q ? `?${q}` : ''}#${r}`);
        await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(view === 'sheet' ? 1000 : 450);
        await p.screenshot({ path: path.join(DIR, 'img', 'm', `${view}-${d.k}-${app}${farbe === 'ausgewogen' ? '' : `-${farbe}`}.jpg`), type: 'jpeg', quality: 66 });
      }
      await ctx.close();
    }));
  }
  await b.close(); server.close();
  console.log(`Bilder erzeugt, ${Math.round((Date.now() - t0) / 1000)} s (${JOBS} parallel)`);
})();
