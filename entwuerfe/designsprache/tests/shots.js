#!/usr/bin/env node
/* Screenshots Runde 6 für die Durchsicht: node tests/shots.js <zielordner>
   Prototypen a/, b/, c/ je App und Sicht, Zustände (Wischen, Stempel, Sheets, Kalender), 402/440 mit Display-Ecken,
   Farbstufen (zurückhaltend, ausgewogen, kräftig), niiku-Marke, Querformat mit Kamera-Insel, Desktop, WebKit, Vergleichsseite und je Sicht ein Vergleichsbogen 3×3 (Zeilen Richtungen, Spalten Apps). */
'use strict';
const path = require('path');
const fs = require('fs');
const http = require('http');
const load = (names) => { for (const n of names) { try { return require(n); } catch { /* weiter */ } } throw new Error('Modul fehlt: ' + names[0]); };
const globalDir = (() => { try { return require('child_process').execSync('npm root -g', { encoding: 'utf8' }).trim(); } catch { return ''; } })();
const pw = load(['playwright', path.join(globalDir, 'playwright')]);
const OUT = process.argv[2] || path.join(__dirname, 'shots');
fs.mkdirSync(OUT, { recursive: true });
const ROOT = path.resolve(__dirname, '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/__sheet') { res.writeHead(200, { 'Content-Type': TYPES['.html'] }); return res.end(SHEET_HTML); }
  let f = u.startsWith('/__out/') ? path.join(OUT, u.slice(7)) : path.join(ROOT, u);
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
let SHEET_HTML = '';
const wait = (p, ms) => p.waitForTimeout(ms);
const DIRS = { a: 'A Ruhig', b: 'B Warm', c: 'C Präzise', d: 'D Glas', e: 'E Energy', f: 'F Kombi' };
const APPS = { paper: 'Paper', finance: 'Finance', omni: 'Omni' };
/* Sichten für die Vergleichsbögen (wie die Matrix der Vergleichsseite) */
const SHEETS = {
  start: { title: 'Start', route: { paper: 'home', finance: 'home', omni: 'home' } },
  liste: { title: 'Liste', route: { paper: 'list', finance: 'list', omni: 'mail' } },
  detail: { title: 'Detail', route: { paper: 'home/doc:p2', finance: 'list/booking:1', omni: 'mail/mail:m2' } },
  sheet: { title: 'Sheet „Mehr“', route: { paper: 'home', finance: 'home', omni: 'home' }, more: true },
  vorschlag: { title: 'KI-Vorschlag', route: { paper: 'home/suggest:paper', finance: 'home/suggest:finance', omni: 'home/suggest:omni' } },
};
/* Weitere Sichten je App */
const VIEWS = {
  paper: { fristen: 'due', 'ordner-vorschlag': 'home/doc:p2/folder:p2', art: 'home/kind:Rechnung', 'detail-p1': 'home/doc:p1' },
  finance: { depot: 'home/account:depot', ziele: 'goals', ziel: 'goals/goal:g2', profil: 'home/profil' },
  omni: { aufgaben: 'tasks', kalender: 'home/day:heute' },
};
/* Display-Ecken als Maske (Radius 62) und Safe Area wie am iPhone */
const CORNERS = `:root{--cs-frame-top:62px;--cs-frame-bottom:34px}
#shotCorners{position:fixed;inset:0;border-radius:62px;box-shadow:0 0 0 200px #000;pointer-events:none;z-index:99999}
#shotCorners::after{content:'';position:absolute;inset:8px;border-radius:54px;outline:1px dashed rgb(255 0 0 / .5)}`;

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const BASE = `http://127.0.0.1:${server.address().port}/entwuerfe/designsprache/`;
  const errs = [];
  const watch = (pg) => { pg.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errs.push(m.text()); }); pg.on('pageerror', (e) => errs.push(String(e))); };
  let p;
  /* Parallel: shot() sammelt Aufträge mit ihrem Gerät (CUR); runJobs() arbeitet sie mit JOBS Seiten gleichzeitig ab,
     je Arbeiter und Gerät ein eigener Browser-Kontext. */
  const JOBS = Math.max(1, Number((process.argv.find((a) => a.startsWith('--jobs=')) || '').slice(7)) || Math.min(12, Math.floor(require('os').cpus().length / 2)));
  const engines = {};
  const engine = (t) => (engines[t] ||= pw[t].launch());
  let CUR = null; const jobs = [];
  const shot = (name, url, fn, opts = {}) => { jobs.push({ dev: CUR, name, url, fn, opts }); };
  const runJobs = async () => {
    const list = jobs.splice(0); let next = 0;
    const worker = async () => {
      const pages = new Map();
      while (next < list.length) {
        const j = list[next++];
        const key = j.dev.type + JSON.stringify(j.dev.opts);
        if (!pages.has(key)) { const c = await (await engine(j.dev.type)).newContext(j.dev.opts); const pg = await c.newPage(); watch(pg); pages.set(key, pg); }
        const q = pages.get(key);
        await q.goto('about:blank'); await q.goto(BASE + j.url); await wait(q, j.url.includes('open=more') ? 900 : 400);
        if (j.opts.corners) { await q.addStyleTag({ content: CORNERS }); await q.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<div id="shotCorners"></div>')); await wait(q, 150); }
        if (j.fn) await j.fn(q);
        await q.screenshot({ path: path.join(OUT, j.name + '.png'), fullPage: !!j.opts.full });
      }
      for (const q of pages.values()) await q.context().close();
    };
    await Promise.all(Array.from({ length: Math.min(JOBS, list.length) }, worker));
  };
  const proto = (d, app, route, q = '') => `${d}/index.html${q}#${app}/${route}`;
  const pos = async (q, fk) => q.evaluate((k) => { const e = document.querySelector(`.cs-page.is-top [data-fk="${k}"]`).getBoundingClientRect(); return { x: e.left + e.width / 2, y: e.top + e.height / 2 }; }, fk);

  const b = await engine('chromium');
  CUR = { type: 'chromium', opts: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
  /* Grundsichten für die Bögen und je App */
  for (const d of Object.keys(DIRS)) for (const app of Object.keys(APPS)) {
    for (const [k, v] of Object.entries(SHEETS)) await shot(`${d}-${app}-${k}`, proto(d, app, v.route[app], v.more ? '?open=more' : ''));
    for (const [k, r] of Object.entries(VIEWS[app])) await shot(`${d}-${app}-${k}`, proto(d, app, r));
  }
  /* Zustände */
  for (const d of Object.keys(DIRS)) {
    await shot(`${d}-paper-ablegen-stempel`, proto(d, 'paper', 'home/doc:p2'), async (q) => { await q.click('[data-fk="btn:file-doc"]'); await wait(q, 420); });
    await shot(`${d}-paper-ablegen-danach`, proto(d, 'paper', 'home/doc:p2'), async (q) => { await q.click('[data-fk="btn:file-doc"]'); await wait(q, 2600); });
    await shot(`${d}-omni-wischen-links`, proto(d, 'omni', 'tasks'), async (q) => { const r = await pos(q, 'task:t2'); await q.mouse.move(r.x, r.y); await q.mouse.down(); for (let i = 1; i <= 8; i++) { await q.mouse.move(r.x - i * 22, r.y); await wait(q, 16); } await q.mouse.up(); await wait(q, 500); });
    await shot(`${d}-omni-wischen-rechts`, proto(d, 'omni', 'tasks'), async (q) => { const r = await pos(q, 'task:t2'); await q.mouse.move(r.x, r.y); await q.mouse.down(); for (let i = 1; i <= 6; i++) { await q.mouse.move(r.x + i * 16, r.y); await wait(q, 16); } });
    await shot(`${d}-finance-kategorie-sheet`, proto(d, 'finance', 'list/booking:1'), async (q) => { await q.click('.cs-page.is-top [data-action="cat-sheet"]'); await wait(q, 900); });
    await shot(`${d}-paper-zahlung-bestaetigen`, proto(d, 'paper', 'home/suggest:paper'), async (q) => { await q.click('[data-fk="btn:sg-ok:ps3"]'); await wait(q, 900); });
  }
  await shot('a-omni-kontextmenue', proto('a', 'omni', 'tasks'), async (q) => { const r = await pos(q, 'task:t3'); await q.mouse.move(r.x, r.y); await q.mouse.down(); await wait(q, 650); await q.mouse.up(); await wait(q, 450); });
  await shot('a-omni-toast-geloescht', proto('a', 'omni', 'tasks'), async (q) => { const r = await pos(q, 'task:t6'); await q.mouse.move(r.x, r.y); await q.mouse.down(); for (let i = 1; i <= 10; i++) { await q.mouse.move(r.x - i * 30, r.y); await wait(q, 16); } await q.mouse.up(); await wait(q, 600); });
  await shot('a-paper-suche-leer', proto('a', 'paper', 'list'), async (q) => { await q.click('.cs-page.is-top [data-search]'); await q.fill('.cs-page.is-top [data-search]', 'Gartenbau'); await wait(q, 300); });
  await shot('a-paper-filter', proto('a', 'paper', 'list'), async (q) => { await q.click('.cs-page.is-top [data-fk="chip:Versicherung"]'); await wait(q, 300); });
  await shot('a-finance-laden', proto('a', 'finance', 'home'), async (q) => { await q.click('.cs-page.is-top [data-action="refresh"]'); await wait(q, 250); });
  await shot('a-paper-sheet-ganz', proto('a', 'paper', 'home', '?open=more'), async (q) => { await q.evaluate(() => { const L = document.querySelector('.cs-sheet-layer[data-kind="more"]'); L.scrollTo({ top: L.scrollHeight }); }); await wait(q, 700); });
  await shot('c-finance-grosser-titel-eingeklappt', proto('c', 'finance', 'list'), async (q) => { await q.evaluate(() => scrollTo(0, 300)); await wait(q, 300); });
  await shot('a-paper-liste-gescrollt', proto('a', 'paper', 'list'), async (q) => { await q.evaluate(() => scrollTo(0, 400)); await wait(q, 300); });
  /* Runde 6: Farbstufen je App; Richtung A in allen Bogen-Sichten, B und C mit Start */
  const FARBEN = { zurueckhaltend: 'zurückhaltend', ausgewogen: 'ausgewogen', kraeftig: 'kräftig' };
  for (const f of Object.keys(FARBEN)) for (const d of Object.keys(DIRS)) for (const app of Object.keys(APPS))
    for (const [k, v] of Object.entries(SHEETS)) if (d === 'a' || k === 'start') await shot(`farbe-${f}-${d}-${app}-${k}`, proto(d, app, v.route[app], `?farbe=${f}${v.more ? '&open=more' : ''}`));
  /* Runde 5: Marke niiku, Löschen abgesetzt, Omni nach Löschen */
  for (const d of Object.keys(DIRS)) await shot(`niiku-${d}-paper-home`, proto(d, 'paper', 'home', '?brand=niiku'));
  await shot('niiku-a-paper-sheet', proto('a', 'paper', 'home', '?brand=niiku&open=more'));
  for (const d of Object.keys(DIRS)) await shot(`${d}-paper-detail-ende`, proto(d, 'paper', 'home/doc:p1'), async (q) => { await q.evaluate(() => scrollTo(0, document.body.scrollHeight)); await wait(q, 300); });
  await shot('a-omni-nach-loeschen', proto('a', 'omni', 'tasks'), async (q) => { await q.click('.cs-page.is-top [data-fk="task:t7"]', { button: 'right' }); await wait(q, 400); await q.keyboard.press('End'); await q.keyboard.press('Enter'); await wait(q, 900); });
  /* Entwurf mit Vollbild-Knopf */
  await shot('kit-entwurf-vollbild-knopf', 'kit/index.html#a/paper/app/phone/home/doc:p2');

  /* Display-Ecken: 402×874 und 440×956 mit Maske */
  for (const [w, h] of [[402, 874], [440, 956]]) {
    CUR = { type: 'chromium', opts: { viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
    for (const d of Object.keys(DIRS)) {
      await shot(`ecken-${w}-${d}-paper-home`, proto(d, 'paper', 'home'), null, { corners: true });
      await shot(`ecken-${w}-${d}-finance-vorschlag`, proto(d, 'finance', 'home/suggest:finance'), null, { corners: true });
      await shot(`ecken-${w}-${d}-omni-sheet`, proto(d, 'omni', 'home', '?open=more'), null, { corners: true });
    }
    await shot(`ecken-${w}-a-toast`, proto('a', 'omni', 'tasks'), async (q) => { const r = await pos(q, 'task:t6'); await q.mouse.move(r.x, r.y); await q.mouse.down(); for (let i = 1; i <= 10; i++) { await q.mouse.move(r.x - i * 32, r.y); await wait(q, 16); } await q.mouse.up(); await wait(q, 600); }, { corners: true });
  }
  /* Querformat: Kamera-Insel links (59 px) */
  for (const [w, h, side] of [[844, 390, 'left'], [932, 430, 'right']]) {
    CUR = { type: 'chromium', opts: { viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
    for (const d of Object.keys(DIRS)) await shot(`quer-${w}-${d}-paper-home`, proto(d, 'paper', 'home'), async (q) => {
      await q.addStyleTag({ content: `:root{--cs-frame-${side}:59px;--cs-frame-bottom:21px} #shotIsland{position:fixed;top:0;bottom:0;${side}:0;width:59px;background:rgb(255 0 0 / .12);pointer-events:none;z-index:99999}` });
      await q.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<div id="shotIsland"></div>')); await wait(q, 200);
    });
  }
  /* 320 */
  CUR = { type: 'chromium', opts: { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
  for (const d of Object.keys(DIRS)) await shot(`320-${d}-finance-home`, proto(d, 'finance', 'home'));
  await shot('320-a-omni-kalender', proto('a', 'omni', 'home/day:heute'));
  /* Desktop */
  CUR = { type: 'chromium', opts: { viewport: { width: 1440, height: 900 } } };
  for (const d of Object.keys(DIRS)) {
    await shot(`1440-${d}-paper-detail`, proto(d, 'paper', 'home/doc:p2'));
    await shot(`1440-${d}-finance-home`, proto(d, 'finance', 'home'));
    await shot(`1440-${d}-omni-kalender`, proto(d, 'omni', 'home/day:heute'));
  }
  await shot('vergleich-desktop', 'index.html', async (q) => { await wait(q, 1200); }, { full: true });
  await shot('vergleich-desktop-detail', 'index.html', async (q) => { await q.click('[data-view="detail"]'); await wait(q, 1500); await q.evaluate(() => document.querySelector('.vg-matrix').scrollIntoView()); await wait(q, 300); });
  CUR = { type: 'chromium', opts: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
  await shot('vergleich-iphone', 'index.html', async (q) => { await wait(q, 1200); }, { full: true });
  await shot('vergleich-iphone-matrix-live', 'index.html', async (q) => { await q.click('[data-view="detail"]'); await wait(q, 400); await q.click('.vg-snap__item:first-child .vg-shot'); await wait(q, 1500); await q.evaluate(() => document.querySelector('.vg-matrix').scrollIntoView()); await wait(q, 300); });

  /* WebKit iPhone 15 */
  CUR = { type: 'webkit', opts: pw.devices['iPhone 15'] };
  await shot('webkit-iphone15-a-paper-home', proto('a', 'paper', 'home'));
  await shot('webkit-iphone15-b-paper-detail', proto('b', 'paper', 'home/doc:p2'));
  await shot('webkit-iphone15-c-finance-home', proto('c', 'finance', 'home'));
  await shot('webkit-iphone15-a-omni-sheet', proto('a', 'omni', 'home', '?open=more'));
  await shot('webkit-iphone15-a-finance-vorschlag', proto('a', 'finance', 'home/suggest:finance'));
  const t0 = Date.now();
  await runJobs();
  console.log(`${Math.round((Date.now() - t0) / 1000)} s Aufnahmen (${JOBS} parallel)`);

  /* Vergleichsbögen 3×3: Zeilen frei (Richtungen, Sichten oder Farbstufen), Spalten Apps */
  const bogen = async (file, title, rows) => {
    SHEET_HTML = `<!doctype html><meta charset="utf-8"><style>
      body{margin:0;padding:32px;background:#e9eaee;font:600 18px/1.3 system-ui,sans-serif;color:#16181d}
      h1{font-size:26px;margin:0 0 20px} table{border-collapse:separate;border-spacing:20px 14px;margin:-14px -20px}
      th{text-align:left;font-size:18px} td img{display:block;width:312px;height:675px;border-radius:28px;box-shadow:0 0 0 1px rgb(0 0 0 / .12)}
      th[scope=row]{vertical-align:middle;padding-right:8px;white-space:nowrap}</style>
      <h1>${title}</h1><table><tr><td></td>${Object.values(APPS).map((a) => `<th scope="col">${a}</th>`).join('')}</tr>
      ${rows.map(([label, img]) => `<tr><th scope="row">${label}</th>${Object.keys(APPS).map((a) => `<td><img src="/__out/${img(a)}.png"></td>`).join('')}</tr>`).join('')}</table>`;
    const ctx = await b.newContext({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1 });
    p = await ctx.newPage();
    await p.goto(`http://127.0.0.1:${server.address().port}/__sheet`); await wait(p, 400);
    await p.screenshot({ path: path.join(OUT, `${file}.png`), fullPage: true });
    await ctx.close();
  };
  for (const [k, v] of Object.entries(SHEETS)) await bogen(`vergleichsbogen-${k}`, `Vergleich · ${v.title}`, Object.entries(DIRS).map(([d, n]) => [n, (a) => `${d}-${a}-${k}`]));
  /* je Farbstufe: Richtung A, Zeilen Start, Liste, Detail, Vorschlag; dazu je Richtung die drei Stufen am Start */
  for (const [f, fn] of Object.entries(FARBEN)) await bogen(`vergleichsbogen-start-${f}`, `Farbe ${fn} · Richtung A`, ['start', 'liste', 'detail', 'vorschlag'].map((k) => [SHEETS[k].title, (a) => `farbe-${f}-a-${a}-${k}`]));
  for (const [d, n] of Object.entries(DIRS)) await bogen(`vergleichsbogen-farbstufen-${d}`, `Farbstufen · ${n} · Start`, Object.entries(FARBEN).map(([f, fn]) => [fn, (a) => `farbe-${f}-${d}-${a}-start`]));
  for (const e of Object.values(engines)) await (await e).close();
  server.close();
  console.log('Screenshots:', OUT, '· Console:', errs.length ? errs.slice(0, 8) : 'leer');
})();
