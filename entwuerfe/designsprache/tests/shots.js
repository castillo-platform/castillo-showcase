#!/usr/bin/env node
/* Screenshots für die Durchsicht: node tests/shots.js <zielordner> */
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
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
const TABS = { finance: ['home', 'list', 'goals'], paper: ['home', 'list', 'due'], omni: ['home', 'tasks', 'mail'], cook: ['home', 'list', 'shop'], read: ['home', 'list', 'sources'] };
const DETAIL = { finance: 'home/booking:1', paper: 'home/doc:p1', omni: 'mail/mail:m2', cook: 'home/recipe:r1', read: 'home/article:a1' };
const wait = (p, ms) => p.waitForTimeout(ms);

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const URL = `http://127.0.0.1:${server.address().port}/entwuerfe/designsprache/index.html`;
  const b = await pw.chromium.launch();
  const phone = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  let p = await phone.newPage();
  const shot = async (name, hash, fn) => { await p.goto('about:blank'); await p.goto(`${URL}#${hash}`); await wait(p, 350); if (fn) await fn(p); await p.screenshot({ path: path.join(OUT, name + '.png') }); };
  for (const t of ['a', 'b', 'c']) for (const app of Object.keys(TABS)) {
    for (const tab of TABS[app]) await shot(`${t}-${app}-${tab}`, `${t}/${app}/app/phone/${tab}`);
    await shot(`${t}-${app}-detail`, `${t}/${app}/app/phone/${DETAIL[app]}`);
    await shot(`${t}-${app}-bausteine`, `${t}/${app}/kit/phone/home`);
  }
  /* Zustände */
  await shot('zustand-a-sheet-50', 'a/finance/app/phone/home', async (q) => { await q.click('[data-action="more"]'); await wait(q, 700); });
  await shot('zustand-a-sheet-92', 'a/finance/app/phone/home', async (q) => {
    await q.click('[data-action="more"]'); await wait(q, 700);
    const g = await q.evaluate(() => { const r = document.querySelector('.cs-sheet__grab').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 10 }; });
    await q.mouse.move(g.x, g.y); await q.mouse.down(); for (let i = 1; i <= 10; i++) await q.mouse.move(g.x, g.y - i * 40); await q.mouse.up(); await wait(q, 700);
  });
  await shot('zustand-a-wischen-halb', 'a/finance/app/phone/list/booking:3', async (q) => {
    const r = await q.evaluate(() => { const x = document.querySelector('.cs-viewport').getBoundingClientRect(); return { x: x.left, y: x.top + x.height / 2, w: x.width }; });
    await q.mouse.move(r.x + 5, r.y); await q.mouse.down(); for (let i = 1; i <= 6; i++) { await q.mouse.move(r.x + 5 + i * r.w * 0.065, r.y); await wait(q, 16); }
  });
  await shot('zustand-a-toast-undo', 'a/finance/app/phone/list', async (q) => { await q.click('[data-fk="booking:4"]'); await wait(q, 550); await q.click('[data-action="hide"]'); await wait(q, 650); });
  await shot('zustand-a-aktualisieren', 'a/finance/app/phone/home', async (q) => { await q.click('[data-action="refresh"]'); await wait(q, 300); });
  await shot('zustand-a-gepruft', 'a/finance/app/phone/home/booking:1', async (q) => { await q.click('.cs-footer .cs-btn'); await wait(q, 900); });
  await shot('zustand-a-detail-gescrollt', 'a/cook/app/phone/home/recipe:r1', async (q) => { await q.evaluate(() => { document.querySelector('.cs-page.is-top [data-scroll]').scrollTop = 420; }); await wait(q, 300); });
  await shot('zustand-c-grosser-titel-eingeklappt', 'c/finance/app/phone/list', async (q) => { await q.evaluate(() => { document.querySelector('.cs-page.is-top [data-scroll]').scrollTop = 300; }); await wait(q, 300); });
  await shot('zustand-a-chips-filter', 'a/paper/app/phone/list', async (q) => { await q.click('[data-fk="chip:Versicherung"]'); await wait(q, 200); });
  await shot('zustand-a-suche-leer', 'a/omni/app/phone/mail', async (q) => { await q.fill('[data-search]', 'xyz'); await wait(q, 200); });
  await shot('zustand-a-fokus-tastatur', 'a/finance/app/phone/home', async (q) => { for (let i = 0; i < 12; i++) await q.keyboard.press('Tab'); await wait(q, 100); });
  await shot('zustand-a-merkmale-offen', 'a/finance/app/phone/home', async (q) => { await q.click('#mkNotesBtn'); await wait(q, 100); });
  await shot('zustand-a-bausteine-laden', 'a/finance/kit/phone/home', async (q) => { await q.evaluate(() => document.querySelector('[data-action="kit-skeleton"]').scrollIntoView({ block: 'center' })); await q.click('[data-action="kit-skeleton"]'); await wait(q, 600); });
  await phone.close();
  /* 375×667 */
  const small = await b.newContext({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  p = await small.newPage();
  for (const t of ['a', 'b', 'c']) await shot(`375-${t}-finance-home`, `${t}/finance/app/phone/home`);
  await shot('375-a-paper-detail', 'a/paper/app/phone/home/doc:p2');
  await small.close();
  /* Desktop */
  const desk = await b.newContext({ viewport: { width: 1440, height: 900 } });
  p = await desk.newPage();
  for (const t of ['a', 'b', 'c']) {
    await shot(`1440-${t}-finance-desktop`, `${t}/finance/app/desktop/home`);
    await shot(`1440-${t}-paper-desktop-liste`, `${t}/paper/app/desktop/list`);
    await shot(`1440-${t}-bausteine-desktop`, `${t}/omni/kit/desktop/home`);
  }
  await shot('1440-a-finance-iphone-rahmen', 'a/finance/app/phone/home');
  await shot('1440-a-cook-desktop-detail', 'a/cook/app/desktop/home/recipe:r2');
  await desk.close();
  await b.close();
  /* WebKit iPhone 15 */
  const wk = await pw.webkit.launch();
  const wctx = await wk.newContext(pw.devices['iPhone 15']);
  p = await wctx.newPage();
  await shot('webkit-iphone15-a-finance-home', 'a/finance/app/phone/home');
  await shot('webkit-iphone15-b-cook-home', 'b/cook/app/phone/home');
  await shot('webkit-iphone15-c-omni-mail', 'c/omni/app/phone/mail');
  await shot('webkit-iphone15-a-paper-detail', 'a/paper/app/phone/home/doc:p1');
  await wk.close();
  server.close();
  console.log('Screenshots:', OUT);
})();
