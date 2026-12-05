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
  await shot('zustand-a-toast-undo', 'a/finance/app/phone/list', async (q) => { await q.click('[data-fk="booking:4"]'); await wait(q, 700); await q.click('[data-action="hide"]'); await wait(q, 650); });
  await shot('zustand-a-aktualisieren', 'a/finance/app/phone/home', async (q) => { await q.click('[data-action="refresh"]'); await wait(q, 300); });
  await shot('zustand-a-gepruft', 'a/finance/app/phone/home/booking:1', async (q) => { await q.click('.cs-footer .cs-btn'); await wait(q, 900); });
  await shot('zustand-a-detail-gescrollt', 'a/cook/app/phone/home/recipe:r1', async (q) => { await q.evaluate(() => { document.querySelector('.cs-page.is-top [data-scroll]').scrollTop = 420; }); await wait(q, 300); });
  await shot('zustand-c-grosser-titel-eingeklappt', 'c/finance/app/phone/list', async (q) => { await q.evaluate(() => { document.querySelector('.cs-page.is-top [data-scroll]').scrollTop = 300; }); await wait(q, 300); });
  await shot('zustand-a-chips-filter', 'a/paper/app/phone/list', async (q) => { await q.click('[data-fk="chip:Versicherung"]'); await wait(q, 200); });
  await shot('zustand-a-suche-leer', 'a/omni/app/phone/mail', async (q) => { await q.fill('[data-search]', 'xyz'); await wait(q, 200); });
  await shot('zustand-a-fokus-tastatur', 'a/finance/app/phone/home', async (q) => { for (let i = 0; i < 12; i++) await q.keyboard.press('Tab'); await wait(q, 100); });
  await shot('zustand-a-merkmale-offen', 'a/finance/app/phone/home', async (q) => { await q.click('#mkNotesBtn'); await wait(q, 100); });
  await shot('zustand-a-bausteine-laden', 'a/finance/kit/phone/home', async (q) => { await q.evaluate(() => document.querySelector('[data-action="kit-skeleton"]').scrollIntoView({ block: 'center' })); await q.click('[data-action="kit-skeleton"]'); await wait(q, 600); });
  /* Runde 3 */
  for (const t of ['a', 'b', 'c']) for (const app of ['finance', 'paper', 'omni']) await shot(`r3-${t}-${app}-vorschlaege`, `${t}/${app}/app/phone/home/suggest:${app}`);
  await shot('r3-a-finance-vorschlag-uebernommen', 'a/finance/app/phone/home/suggest:finance', async (q) => { await q.click('[data-fk="btn:sg-ok:fin4"]'); await wait(q, 700); });
  await shot('r3-a-paper-bestaetigung-zahlung', 'a/paper/app/phone/home/suggest:paper', async (q) => { await q.click('[data-fk="btn:sg-ok:ps3"]'); await wait(q, 700); });
  await shot('r3-a-paper-bestaetigung-wartet', 'a/paper/app/phone/home/suggest:paper', async (q) => { await q.click('[data-fk="btn:sg-ok:ps3"]'); await wait(q, 700); await q.click('[data-action="confirm-ok"]'); await wait(q, 150); });
  await shot('r3-a-omni-bestaetigung-antwort', 'a/omni/app/phone/home/suggest:omni', async (q) => { await q.click('[data-fk="btn:sg-ok:os3"]'); await wait(q, 700); });
  await shot('r3-a-paper-ordner-auswahl', 'a/paper/app/phone/home/doc:p2/folder:p2');
  const press = async (q, fk) => { const r = await q.evaluate((k) => { const e = document.querySelector(`.cs-page.is-top [data-fk="${k}"]`).getBoundingClientRect(); return { x: e.left + e.width / 2, y: e.top + e.height / 2 }; }, fk); await q.mouse.move(r.x, r.y); await q.mouse.down(); await wait(q, 650); await q.mouse.up(); await wait(q, 450); };
  await shot('r3-a-finance-kontextmenue', 'a/finance/app/phone/list', (q) => press(q, 'booking:2'));
  await shot('r3-b-omni-kontextmenue', 'b/omni/app/phone/mail', (q) => press(q, 'mail:m2'));
  await shot('r3-a-finance-ausgeblendet-toast', 'a/finance/app/phone/list', async (q) => { await press(q, 'booking:2'); await q.click('.cs-menu__item--danger'); await wait(q, 700); });
  await shot('r3-a-paper-suche-zuletzt', 'a/paper/app/phone/list', async (q) => { await q.click('.cs-page.is-top [data-search]'); await wait(q, 300); });
  await shot('r3-a-paper-suche-keine-treffer', 'a/paper/app/phone/list', async (q) => { await q.click('.cs-page.is-top [data-search]'); await q.fill('.cs-page.is-top [data-search]', 'Zahnarzt'); await wait(q, 300); });
  await shot('r3-a-paper-eingang-kapsel', 'a/paper/app/phone/home');
  await shot('r3-a-omni-aufgaben-kapsel', 'a/omni/app/phone/tasks');
  await shot('r3-a-finance-gescrollt-haarlinie', 'a/finance/app/phone/home', async (q) => { await q.evaluate(() => { document.querySelector('.cs-page.is-top [data-scroll]').scrollTop = 200; }); await wait(q, 300); });
  await shot('r3-a-finance-speichern-wartet', 'a/finance/app/phone/list/booking:3', async (q) => { await q.click('.cs-page.is-top .cs-footer .cs-btn'); await wait(q, 150); });
  for (const sec of ['App-Icon', 'Bewegung', 'Textgröße und Kontrast']) await shot(`r3-a-bausteine-${sec.split(' ')[0].toLowerCase().replace('ß', 'ss').replace('ö', 'oe').replace('-', '')}`, 'a/paper/kit/phone/home', async (q) => { await q.evaluate((t) => [...document.querySelectorAll('h2')].find((h) => h.textContent.trim().startsWith(t))?.scrollIntoView({ block: 'start' }), sec); await wait(q, 300); });
  await shot('r3-a-finance-textgroesse-plus2', 'a/finance/kit/phone/home', async (q) => { await q.evaluate(() => document.querySelector('[data-action="kit-text"]').click()); await q.goto(`${URL}#a/finance/app/phone/home`); await wait(q, 400); });
  await shot('r3-a-finance-detail-textgroesse-plus2', 'a/finance/app/phone/home/booking:1', async (q) => { await q.evaluate(() => { const st = document.createElement('style'); st.textContent = 'html{font-size:19px!important}'; document.head.append(st); }); await wait(q, 300); });
  await phone.close();
  const hc = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, contrast: 'more' });
  p = await hc.newPage();
  for (const t of ['a', 'b', 'c']) await shot(`r3-kontrast-${t}-paper-liste`, `${t}/paper/app/phone/list`);
  await shot('r3-kontrast-a-finance-home', 'a/finance/app/phone/home');
  await hc.close();
  const tiny = await b.newContext({ viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  p = await tiny.newPage();
  for (const t of ['a', 'b', 'c']) await shot(`320-${t}-finance-home`, `${t}/finance/app/phone/home`);
  await shot('320-a-paper-eingang', 'a/paper/app/phone/home');
  await shot('320-a-omni-vorschlaege', 'a/omni/app/phone/home/suggest:omni');
  await shot('320-a-paper-detail', 'a/paper/app/phone/home/doc:p2');
  await tiny.close();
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
  await shot('webkit-iphone15-a-paper-vorschlaege', 'a/paper/app/phone/home/suggest:paper');
  await shot('webkit-iphone15-a-omni-bestaetigung', 'a/omni/app/phone/home/suggest:omni', async (q) => { await q.click('[data-fk="btn:sg-ok:os3"]'); await wait(q, 700); });
  await wk.close();
  server.close();
  console.log('Screenshots:', OUT);
})();
