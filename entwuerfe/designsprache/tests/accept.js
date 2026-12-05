#!/usr/bin/env node
/* Abnahme des Entwurfs mit Playwright.
   Alle Richtungen × Apps × Ansichten (Tabs, Bausteine, Detailseiten) bei 390×844, 375×667, 1440×900 (iPhone- und
   Desktop-Rahmen) in Chromium und in WebKit mit devices['iPhone 15'].
   Dazu 320×568, Textgröße +2 (Wurzel 19 px) und Mehr Kontrast (prefers-contrast: more).
   Prüft: Überlauf und abgeschnittene Werte, Tap-Ziele (≥44, Desktop ≥24), Console, axe (wcag2a/aa, 21aa, 22aa),
   Tastatur (Durchlauf mit sichtbarem Fokus, Sheet-Falle, Push-/Pop-Fokus) und Interaktionen.
   Aufruf: node tests/accept.js [--quick]
   Module: playwright (global oder lokal), axe-core (AXE_DIR oder lokal). */
'use strict';
const path = require('path');
const fs = require('fs');
const load = (names) => { for (const n of names) { try { return require(n); } catch { /* weiter */ } } throw new Error('Modul fehlt: ' + names[0]); };
const globalDir = (() => { try { return require('child_process').execSync('npm root -g', { encoding: 'utf8' }).trim(); } catch { return ''; } })();
const pw = load(['playwright', path.join(globalDir, 'playwright')]);
const axePath = (() => { for (const d of [process.env.AXE_DIR, path.join(__dirname, 'node_modules/axe-core'), path.join(globalDir, 'axe-core')].filter(Boolean)) { const f = path.join(d, 'axe.min.js'); if (fs.existsSync(f)) return f; } throw new Error('axe-core fehlt (AXE_DIR setzen)'); })();
const AXE = fs.readFileSync(axePath, 'utf8');
/* Über HTTP ausliefern: WebKit meldet bei file:// eigene Zugriffsfehler in der Console */
const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
let URL = '';
const QUICK = process.argv.includes('--quick');

const THEMES = ['a', 'b', 'c'];
const APPS = ['finance', 'paper', 'omni', 'cook', 'read'];
const VIEWS = {
  finance: ['app/{d}/home', 'app/{d}/list', 'app/{d}/goals', 'kit/{d}/home', 'app/{d}/home/booking:1', 'app/{d}/home/booking:1/cat:1', 'app/{d}/home/account:depot', 'app/{d}/goals/goal:g2', 'app/{d}/home/booking:1/receipt:1', 'app/{d}/home/profil', 'app/{d}/home/suggest:finance'],
  paper: ['app/{d}/home', 'app/{d}/list', 'app/{d}/due', 'kit/{d}/home', 'app/{d}/home/doc:p1', 'app/{d}/home/doc:p5', 'app/{d}/home/kind:Rechnung', 'app/{d}/home/suggest:paper', 'app/{d}/home/doc:p2/folder:p2'],
  omni: ['app/{d}/home', 'app/{d}/tasks', 'app/{d}/mail', 'kit/{d}/home', 'app/{d}/mail/mail:m2', 'app/{d}/mail/mail:m3', 'app/{d}/home/suggest:omni'],
  cook: ['app/{d}/home', 'app/{d}/list', 'app/{d}/shop', 'kit/{d}/home', 'app/{d}/home/recipe:r1'],
  read: ['app/{d}/home', 'app/{d}/list', 'app/{d}/sources', 'kit/{d}/home', 'app/{d}/home/article:a1', 'app/{d}/sources/source:wissen'],
};
const CONFIGS = [
  { name: 'chromium 390×844', browser: 'chromium', ctx: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, device: 'phone', min: 44, interact: true },
  { name: 'chromium 375×667', browser: 'chromium', ctx: { viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, device: 'phone', min: 44 },
  { name: 'chromium 1440 iPhone-Rahmen', browser: 'chromium', ctx: { viewport: { width: 1440, height: 900 } }, device: 'phone', min: 44 },
  { name: 'chromium 1440 Desktop', browser: 'chromium', ctx: { viewport: { width: 1440, height: 900 } }, device: 'desktop', min: 24, keyboard: true },
  { name: 'webkit iPhone 15', browser: 'webkit', ctx: 'iPhone 15', device: 'phone', min: 44, interact: true },
  { name: 'chromium 320×568', browser: 'chromium', ctx: { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, device: 'phone', min: 44 },
  { name: 'chromium 390 Textgröße +2', browser: 'chromium', ctx: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, device: 'phone', min: 44, text19: true },
  { name: 'chromium 390 Mehr Kontrast', browser: 'chromium', ctx: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, contrast: 'more' }, device: 'phone', min: 44, themes: ['a', 'b', 'c'] },
];

const findings = [];
const add = (cfg, where, msg) => findings.push(`[${cfg}] ${where}: ${msg}`);

/* ---------- Prüfungen im Browser ---------- */
function pageChecks(min) {
  const out = [];
  /* iOS: nur hell (Safari 27.3 färbt sonst automatisch dunkel), keine durchscheinende Statusleiste */
  if (!/^(only light|light only)$/.test(getComputedStyle(document.documentElement).colorScheme)) out.push(`color-scheme ist „${getComputedStyle(document.documentElement).colorScheme}“ statt „only light“`);
  if (document.querySelector('meta[name="color-scheme"]')?.content !== 'only light') out.push('meta color-scheme nicht „only light“');
  if (document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"][content="black-translucent"]')) out.push('black-translucent gesetzt');
  const vis = (el) => {
    if (el.closest('[inert], [hidden], [aria-hidden="true"]')) return false;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`Seite breiter als Fenster (${document.documentElement.scrollWidth} > ${innerWidth})`);
  document.querySelectorAll('.cs-scroll').forEach((s) => { if (vis(s) && s.scrollWidth > s.clientWidth + 1) out.push(`Scrollbereich läuft seitlich über (${s.scrollWidth} > ${s.clientWidth})`); });
  const app = document.getElementById('app').getBoundingClientRect();
  document.querySelectorAll('.cs-page.is-top .cs-content > *, .cs-page.is-top .cs-sticky, .cs-tabbar, .cs-page.is-top .cs-topbar__inner').forEach((el) => {
    if (!vis(el)) return;
    const r = el.getBoundingClientRect();
    if (r.right > app.right + 1 || r.left < app.left - 1) out.push(`${el.className.split(' ')[0]} ragt aus der App (${Math.round(r.left)}–${Math.round(r.right)})`);
  });
  /* Werte dürfen nie abgeschnitten sein */
  document.querySelectorAll('.cs-row__value, .cs-row__meta, .cs-stat__value, .cs-kv__value, .cs-hero__amount, .cs-tab__label, .cs-chip__pill, .cs-btn span, .cs-back span, .cs-section__side, .cs-dayhead__sum, .cs-legend__value, .mk-dir span:not(.mk-rec), .mk-cur span').forEach((el) => {
    if (!vis(el) || el.classList.contains('cs-sr') || el.getBoundingClientRect().width <= 1) return; /* visuell versteckt (sr-only) */
    const cs = getComputedStyle(el), clips = cs.overflowX !== 'visible' || cs.overflowY !== 'visible' || cs.textOverflow === 'ellipsis' || cs.webkitLineClamp !== 'none';
    if (clips && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 2)) out.push(`abgeschnitten: „${el.textContent.trim().slice(0, 40)}“ (${el.className || el.tagName})`);
  });
  /* Tap-Ziele */
  document.querySelectorAll('a[href], button, input, [role="checkbox"], [tabindex="0"]').forEach((el) => {
    if (!vis(el) || el.classList.contains('mk-skip')) return;
    const target = el.closest('label') || (el.classList.contains('cs-kv__btn') ? el.closest('.cs-kv__row') : el); /* kv: ::after deckt die ganze Zeile */
    const r = target.getBoundingClientRect();
    if (r.width < min - 0.5 || r.height < min - 0.5) out.push(`Tap-Ziel ${Math.round(r.width)}×${Math.round(r.height)} < ${min}: ${(el.getAttribute('aria-label') || el.textContent || el.className).trim().slice(0, 40)}`);
  });
  /* Toast schluckt keine Taps, wenn unsichtbar */
  const t = document.querySelector('.cs-toast');
  if (t && !t.classList.contains('is-on')) {
    const r = document.querySelector('.cs-toast-layer').getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + 10);
    if (hit && hit.closest('.cs-toast')) out.push('unsichtbarer Toast nimmt Taps an');
  }
  /* Sheet geschlossen: nicht erreichbar */
  document.querySelectorAll('.cs-sheet-layer, .cs-menu-layer').forEach((L) => { if (!L.hidden) out.push(`geschlossene Ebene nicht hidden (${L.className})`); });
  /* Kopf: Haarlinie erst beim Scrollen */
  const tb = document.querySelector('.cs-page.is-top:not(.is-scrolled) .cs-topbar');
  if (tb && getComputedStyle(tb).boxShadow !== 'none' && !tb.closest('.cs-page--large')) out.push('Kopf-Haarlinie ohne Scrollen');
  /* Aktiver Tab: gefülltes Symbol, keine Pille */
  const at = document.querySelector('.cs-tab[aria-current="page"] .cs-i');
  if (at && getComputedStyle(at).fill === 'none') out.push('aktiver Tab ohne gefülltes Symbol');
  /* Genau eine sichtbare h1 */
  const h1 = [...document.querySelectorAll('#app h1')].filter((h) => !h.closest('[inert], [hidden]'));
  if (h1.length !== 1) out.push(`${h1.length} erreichbare h1`);
  /* Doppelte Safe Area: Kopf darf bei sichtbarer Leiste nicht zusätzlich gepolstert sein */
  if (innerWidth < 760) {
    const top = document.querySelector('.cs-page.is-top .cs-topbar');
    if (top && parseFloat(getComputedStyle(top).paddingTop) > 0) out.push('Kopfleiste trägt Safe-Area-Polster unter der Entwurfs-Leiste');
  }
  return out;
}

async function axe(page) {
  if (!(await page.evaluate(() => !!window.axe))) await page.addScriptTag({ content: AXE });
  return page.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }, resultTypes: ['violations'] });
    return r.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
  });
}

/* ---------- Tastatur und Interaktion ---------- */
async function focusInfo(page) {
  return page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return { none: true };
    const cs = getComputedStyle(el);
    let ring = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0;
    if (!ring && el.classList.contains('cs-chip')) ring = getComputedStyle(el.querySelector('.cs-chip__pill')).outlineStyle !== 'none';
    if (!ring && el.classList.contains('cs-kv__btn')) ring = getComputedStyle(el, '::after').outlineStyle !== 'none';
    if (!ring && el.matches('[data-search]')) ring = getComputedStyle(el.closest('label'), '::before').boxShadow !== 'none';
    if (!ring && el.matches('.cs-field input, .cs-field textarea')) ring = cs.boxShadow !== 'none';
    if (!ring && el.matches('h1[tabindex="-1"], .cs-viewport, .cs-sheet')) ring = true; /* programmatischer Fokus */
    const r = el.getBoundingClientRect();
    return { tag: el.tagName, fk: el.getAttribute('data-fk'), text: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30), inert: !!el.closest('[inert]'), hidden: r.width === 0 || r.height === 0 || getComputedStyle(el).visibility === 'hidden', ring, inSheet: !!el.closest('.cs-sheet') };
  });
}
const wait = (p, ms) => p.waitForTimeout(ms);

async function keyboardRun(page, cfg, theme) {
  await page.goto('about:blank'); await page.goto(`${URL}#${theme}/finance/app/${cfg.device}/list`); await wait(page, 300);
  for (let i = 0; i < 45; i++) {
    await page.keyboard.press('Tab');
    const f = await focusInfo(page);
    if (f.none) continue;
    if (f.inert) add(cfg.name, `${theme} Tab ${i}`, `Fokus in inertem Bereich (${f.text})`);
    if (f.hidden) add(cfg.name, `${theme} Tab ${i}`, `Fokus auf unsichtbarem Element (${f.tag} ${f.text})`);
    if (!f.ring) add(cfg.name, `${theme} Tab ${i}`, `kein sichtbarer Fokusring (${f.tag} ${f.text})`);
  }
}

async function interactions(page, cfg, theme) {
  const where = (s) => `${theme} ${s}`;
  const go = async (h) => { await page.goto('about:blank'); await page.goto(`${URL}#${theme}/${h}`); await wait(page, 300); };
  const route = () => page.evaluate(() => location.hash.split('/').slice(5).join('/'));

  /* Push-Fokus und Pop-Fokus */
  await go('finance/app/phone/list');
  const fk = await page.evaluate(() => { const a = document.querySelector('.cs-page.is-top .cs-results a.cs-row'); return a.getAttribute('data-fk'); });
  await page.click(`.cs-page.is-top [data-fk="${fk}"]`); await wait(page, 700);
  let f = await focusInfo(page);
  if (f.tag !== 'H1') add(cfg.name, where('Push'), `Fokus nach Push auf ${f.tag} statt h1`);
  if (!(await route())) add(cfg.name, where('Push'), 'Route nicht im Hash');
  const title = await page.title();
  if (!/Markthalle|Bäckerei|Tankstelle/.test(title)) add(cfg.name, where('Push'), `document.title nicht gesetzt (${title})`);
  await page.keyboard.press('Escape'); await wait(page, 700);
  f = await focusInfo(page);
  if (f.fk !== fk) add(cfg.name, where('Pop'), `Fokus nach Zurück auf ${f.fk} statt ${fk}`);
  if (await route()) add(cfg.name, where('Pop'), 'Route nach Zurück noch im Hash');

  /* Browser-Zurück (History) */
  await page.click(`.cs-page.is-top [data-fk="${fk}"]`); await wait(page, 700);
  await page.goBack(); await wait(page, 750);
  if (await route()) add(cfg.name, where('History'), 'Browser-Zurück poppt nicht');
  if ((await page.$$('.cs-viewport > .cs-page')).length !== 1) add(cfg.name, where('History'), 'Seite nach Browser-Zurück nicht entfernt');

  /* Doppel-Push gesperrt */
  await page.evaluate((k) => { const a = document.querySelector(`.cs-page.is-top [data-fk="${k}"]`); a.click(); a.click(); }, fk); await wait(page, 750);
  if ((await route()).split('/').length !== 1) add(cfg.name, where('Doppel-Push'), `Stapel ${await route()}`);

  /* Rand-Wischen */
  const vp = await page.evaluate(() => { const r = document.querySelector('.cs-viewport').getBoundingClientRect(); return { x: r.left, y: r.top + r.height / 2, w: r.width }; });
  await page.mouse.move(vp.x + 5, vp.y); await page.mouse.down();
  for (let i = 1; i <= 8; i++) { await page.mouse.move(vp.x + 5 + i * vp.w * 0.08, vp.y); await wait(page, 16); }
  const mid = await page.evaluate(() => getComputedStyle(document.querySelector('.cs-page.is-top')).transform);
  if (mid === 'none') add(cfg.name, where('Wischen'), 'Seite folgt dem Finger nicht');
  await page.mouse.up(); await wait(page, 750);
  if (await route()) add(cfg.name, where('Wischen'), 'Wischen über 50 % poppt nicht');

  /* Zweiter Tab-Tap: zur Wurzel */
  await page.click(`.cs-page.is-top [data-fk="${fk}"]`); await wait(page, 700);
  await page.click('.cs-tab[aria-current="page"]'); await wait(page, 750);
  if (await route()) add(cfg.name, where('Tab-Tap'), 'aktiver Tab poppt nicht zur Wurzel');

  /* Chip-Filter: Leiste bleibt angeheftet */
  await page.evaluate(() => { document.querySelector('.cs-page.is-top [data-scroll]').scrollTop = 500; }); await wait(page, 150);
  await page.click('.cs-page.is-top [data-fk="chip:new"]'); await wait(page, 200);
  const pinned = await page.evaluate(() => { const sc = document.querySelector('.cs-page.is-top [data-scroll]'); const st = sc.querySelector('.cs-sticky'); return Math.abs(st.getBoundingClientRect().top - (sc.getBoundingClientRect().top + parseFloat(getComputedStyle(st).top))) < 2; });
  if (!pinned) add(cfg.name, where('Chips'), 'Leiste nach Filtern nicht mehr angeheftet');
  await page.click('.cs-page.is-top [data-fk="chip:new"]'); await wait(page, 150);

  /* Ausblenden mit Rückgängig (Cmd/Ctrl+Z) */
  await page.evaluate(() => { document.querySelector('.cs-page.is-top [data-scroll]').scrollTop = 0; });
  await page.click('.cs-page.is-top [data-fk="booking:3"]'); await wait(page, 700);
  await page.click('.cs-page.is-top [data-action="hide"]'); await wait(page, 1000);
  const hidden = await page.evaluate(() => document.querySelector('.cs-page.is-top li[data-id="booking:3"]')?.hidden);
  if (!hidden) add(cfg.name, where('Ausblenden'), 'Zeile nicht eingeklappt');
  if (!(await page.evaluate(() => document.querySelector('.cs-toast').classList.contains('is-on')))) add(cfg.name, where('Ausblenden'), 'kein Toast');
  await page.keyboard.press('Control+z'); await wait(page, 400);
  if (await page.evaluate(() => document.querySelector('.cs-page.is-top li[data-id="booking:3"]')?.hidden)) add(cfg.name, where('Undo'), 'Strg+Z stellt Zeile nicht wieder her');

  /* Geprüft: Primärknopf wird sekundär, Pille trägt den Zustand */
  await page.click('.cs-page.is-top [data-fk="booking:1"]'); await wait(page, 700);
  await page.click('.cs-page.is-top .cs-footer .cs-btn'); await wait(page, 120);
  if (!(await page.evaluate(() => document.querySelector('.cs-page.is-top .cs-footer .cs-btn').getAttribute('aria-busy') === 'true'))) add(cfg.name, where('Busy'), 'Knopf ohne aria-busy');
  await wait(page, 800);
  const after = await page.evaluate(() => ({ cls: document.querySelector('.cs-page.is-top .cs-footer .cs-btn').className, pill: document.querySelector('.cs-page.is-top .cs-status')?.textContent }));
  if (!/secondary/.test(after.cls) || after.pill !== 'Geprüft') add(cfg.name, where('Geprüft'), JSON.stringify(after));

  /* Kontextmenü: Gedrückt halten öffnet, keine Navigation, Fokus im Menü, Esc zurück auf die Zeile */
  await go('finance/app/phone/list');
  const rr = await page.evaluate(() => { const e = document.querySelector('.cs-page.is-top [data-fk="booking:2"]').getBoundingClientRect(); return { x: e.left + e.width / 2, y: e.top + e.height / 2 }; });
  await page.mouse.move(rr.x, rr.y); await page.mouse.down(); await wait(page, 650); await page.mouse.up(); await wait(page, 400);
  const mn = await page.evaluate(() => ({ open: !document.querySelector('.cs-menu-layer').hidden, inMenu: !!document.activeElement.closest('.cs-menu'), route: location.hash.split('/').slice(5).join('/'), danger: [...document.querySelectorAll('.cs-menu__item')].at(-1)?.classList.contains('cs-menu__item--danger') }));
  if (!mn.open || !mn.inMenu) add(cfg.name, where('Kontextmenü'), `öffnet nicht oder Fokus fehlt ${JSON.stringify(mn)}`);
  if (mn.route) add(cfg.name, where('Kontextmenü'), 'Gedrückt halten navigiert');
  if (!mn.danger) add(cfg.name, where('Kontextmenü'), 'destruktiver Eintrag nicht unten/rot');
  (await axe(page)).forEach((v) => add(cfg.name, where('Kontextmenü offen'), 'axe ' + v));
  await page.keyboard.press('Escape'); await wait(page, 400);
  f = await focusInfo(page);
  if (f.fk !== 'booking:2') add(cfg.name, where('Kontextmenü'), `Fokus nach Esc auf ${f.fk}`);
  await page.focus('.cs-page.is-top [data-fk="booking:2"]'); await page.keyboard.press('Shift+F10'); await wait(page, 300);
  if (await page.evaluate(() => document.querySelector('.cs-menu-layer').hidden)) add(cfg.name, where('Kontextmenü'), 'Shift+F10 öffnet nicht');
  await page.keyboard.press('End'); await page.keyboard.press('Enter'); await wait(page, 700);
  if (!(await page.evaluate(() => document.querySelector('.cs-page.is-top li[data-id="booking:2"]')?.hidden))) add(cfg.name, where('Kontextmenü'), 'Ausblenden klappt Zeile nicht ein');
  if ((await page.evaluate(() => document.querySelector('.cs-toast .cs-toast__action').textContent)) !== 'Widerrufen') add(cfg.name, where('Toast'), 'Aktion heißt nicht Widerrufen');
  f = await focusInfo(page);
  if (f.hidden || f.none) add(cfg.name, where('Kontextmenü'), 'Fokus nach Ausblenden verloren');

  /* Wartezustand: Label wechselt */
  await go('finance/app/phone/list/booking:3');
  await page.click('.cs-page.is-top .cs-footer .cs-btn'); await wait(page, 120);
  if (!/Wird gespeichert/.test(await page.textContent('.cs-page.is-top .cs-footer .cs-btn'))) add(cfg.name, where('Busy'), 'Label „Wird gespeichert …“ fehlt');
  await wait(page, 800);

  /* Vorschläge: Übernehmen klappt ein, Toast, Strg+Z stellt wieder her; Alle übernehmen */
  await go('finance/app/phone/home/suggest:finance');
  const nSg = () => page.evaluate(() => document.querySelectorAll('.cs-page.is-top .cs-group--suggest > li:not([hidden])').length);
  await page.click('[data-fk="btn:sg-ok:fin4"]'); await wait(page, 650);
  if ((await nSg()) !== 2) add(cfg.name, where('Vorschlag'), `nach Übernehmen ${await nSg()} statt 2`);
  f = await focusInfo(page);
  if (f.none || f.hidden) add(cfg.name, where('Vorschlag'), 'Fokus nach Übernehmen verloren');
  await page.keyboard.press('Control+z'); await wait(page, 300);
  if ((await nSg()) !== 3) add(cfg.name, where('Vorschlag'), 'Widerrufen stellt nicht wieder her');
  await page.click('[data-fk="btn:sg-all"]'); await wait(page, 400);
  if (!(await page.$('.cs-page.is-top .cs-empty'))) add(cfg.name, where('Vorschlag'), 'Alle übernehmen ohne Leerzustand');
  /* Geld: Bestätigungs-Sheet mit Falle, Abbrechen gibt Fokus zurück */
  await go('paper/app/phone/home/suggest:paper');
  await page.click('[data-fk="btn:sg-ok:ps3"]'); await wait(page, 650);
  f = await focusInfo(page);
  if (!f.inSheet) add(cfg.name, where('Bestätigen'), 'Fokus nicht im Sheet');
  for (let i = 0; i < 10; i++) { await page.keyboard.press('Tab'); f = await focusInfo(page); if (!f.inSheet) { add(cfg.name, where('Bestätigen'), `Fokus verlässt Sheet nach ${i + 1}× Tab`); break; } }
  (await axe(page)).forEach((v) => add(cfg.name, where('Bestätigen offen'), 'axe ' + v));
  await page.click('[data-fk="btn:confirm-cancel"]'); await wait(page, 650);
  f = await focusInfo(page);
  if (f.fk !== 'btn:sg-ok:ps3') add(cfg.name, where('Bestätigen'), `Fokus nach Abbrechen auf ${f.fk}`);
  if (!(await page.evaluate(() => document.querySelector('.cs-sheet-layer[data-kind="confirm"]').hidden))) add(cfg.name, where('Bestätigen'), 'Sheet nach Abbrechen nicht hidden');

  /* Suche in Paper: Zuletzt gesucht, Keine Treffer mit Suchbegriff, Abbrechen */
  await go('paper/app/phone/list');
  await page.click('.cs-page.is-top [data-search]'); await wait(page, 250);
  const sm = await page.evaluate(() => ({ recent: [...document.querySelectorAll('.cs-page.is-top .cs-results h2')].some((h) => h.textContent === 'Zuletzt gesucht'), cancel: !document.querySelector('.cs-search__cancel').hidden }));
  if (!sm.recent || !sm.cancel) add(cfg.name, where('Suche'), JSON.stringify(sm));
  await page.fill('.cs-page.is-top [data-search]', 'qwz'); await wait(page, 200);
  if (!/„qwz“/.test(await page.evaluate(() => document.querySelector('.cs-page.is-top .cs-empty__title')?.textContent || ''))) add(cfg.name, where('Suche'), 'Keine-Treffer ohne Suchbegriff');
  await page.click('.cs-page.is-top [data-action="search-cancel"]'); await wait(page, 200);
  if (await page.evaluate(() => document.querySelector('.cs-page.is-top [data-search]').value)) add(cfg.name, where('Suche'), 'Abbrechen leert nicht');


  /* Sheet: Falle, Esc, Fokus zurück */
  await go('finance/app/phone/home');
  await page.focus('.cs-tab[data-action="more"]'); await page.keyboard.press('Enter'); await wait(page, 750);
  f = await focusInfo(page);
  if (!f.inSheet) add(cfg.name, where('Sheet'), 'Fokus nicht im Sheet');
  if (!(await page.evaluate(() => document.querySelector('.cs-shell').inert && document.getElementById('mk').inert))) add(cfg.name, where('Sheet'), 'Hintergrund nicht inert');
  if ((await page.getAttribute('.cs-tab[data-action="more"]', 'aria-expanded')) !== 'true') add(cfg.name, where('Sheet'), 'aria-expanded nicht true');
  for (let i = 0; i < 16; i++) { await page.keyboard.press('Tab'); f = await focusInfo(page); if (!f.inSheet) { add(cfg.name, where('Sheet'), `Fokus verlässt Sheet nach ${i + 1}× Tab`); break; } }
  for (let i = 0; i < 4; i++) { await page.keyboard.press('Shift+Tab'); f = await focusInfo(page); if (!f.inSheet) { add(cfg.name, where('Sheet'), 'Fokus verlässt Sheet mit Shift+Tab'); break; } }
  const axeSheet = await axe(page);
  axeSheet.forEach((v) => add(cfg.name, where('Sheet offen'), 'axe ' + v));
  await page.keyboard.press('Escape'); await wait(page, 650);
  f = await focusInfo(page);
  if (f.fk !== 'tab:more') add(cfg.name, where('Sheet'), `Fokus nach Esc auf ${f.fk}`);
  if (!(await page.evaluate(() => document.querySelector('.cs-sheet-layer').hidden))) add(cfg.name, where('Sheet'), 'Sheet nach Esc nicht hidden');

  /* Sheet ziehen: hoch auf 92 %, runter schliesst */
  await page.click('.cs-tab[data-action="more"]'); await wait(page, 650);
  const g = await page.evaluate(() => { const r = document.querySelector('.cs-sheet__grab').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.mouse.move(g.x, g.y); await page.mouse.down();
  for (let i = 1; i <= 10; i++) { await page.mouse.move(g.x, g.y - i * 40); await wait(page, 16); }
  await page.mouse.up(); await wait(page, 650);
  const y1 = await page.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector('.cs-sheet')).transform).m42);
  if (Math.abs(y1) > 2) add(cfg.name, where('Sheet ziehen'), `rastet nicht bei 92 % (y ${Math.round(y1)})`);
  const g2 = await page.evaluate(() => { const r = document.querySelector('.cs-sheet__grab').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.mouse.move(g2.x, g2.y); await page.mouse.down();
  for (let i = 1; i <= 12; i++) { await page.mouse.move(g2.x, g2.y + i * 60); await wait(page, 16); }
  await page.mouse.up(); await wait(page, 700);
  if (!(await page.evaluate(() => document.querySelector('.cs-sheet-layer').hidden))) add(cfg.name, where('Sheet ziehen'), 'Ziehen nach unten schliesst nicht');

  /* Aufgabe abhaken (Checkbox-Rolle) per Tastatur */
  await go('omni/app/phone/home');
  await page.focus('[data-action="task"]'); await page.keyboard.press('Space'); await wait(page, 100);
  if ((await page.getAttribute('[data-action="task"]', 'aria-checked')) !== 'true') add(cfg.name, where('Checkbox'), 'Leertaste schaltet nicht');
}

/* iOS-Randgeste: System zeigt den Übergang (hasUAVisualTransition) → keine eigene Animation; als installierte App keine eigene Randgeste */
async function systemBack(browser, cfg) {
  const opts = typeof cfg.ctx === 'string' ? pw.devices[cfg.ctx] : cfg.ctx;
  let ctx = await browser.newContext(opts);
  let page = await ctx.newPage();
  await page.goto(`${URL}#a/finance/app/phone/list`); await wait(page, 300);
  await page.click('.cs-page.is-top a.cs-row'); await wait(page, 800);
  await page.evaluate(() => { Object.defineProperty(PopStateEvent.prototype, 'hasUAVisualTransition', { configurable: true, get: () => true }); history.back(); });
  await wait(page, 60);
  const r = await page.evaluate(() => ({ pages: document.querySelectorAll('.cs-page').length, dur: getComputedStyle(document.querySelector('.cs-page.is-top')).transitionDuration }));
  if (r.pages !== 1) add(cfg.name, 'Systemgeste', `eigene Zurück-Animation läuft trotz hasUAVisualTransition (${r.pages} Seiten nach 60 ms)`);
  await ctx.close();
  ctx = await browser.newContext(opts);
  await ctx.addInitScript(() => { const mm = window.matchMedia.bind(window); window.matchMedia = (q) => (/display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {} } : mm(q)); });
  page = await ctx.newPage();
  await page.goto(`${URL}#a/finance/app/phone/list`); await wait(page, 300);
  await page.click('.cs-page.is-top a.cs-row'); await wait(page, 800);
  const vp = await page.evaluate(() => { const r = document.querySelector('.cs-viewport').getBoundingClientRect(); return { x: r.left + 6, y: r.top + r.height / 2, w: r.width }; });
  await page.mouse.move(vp.x, vp.y); await page.mouse.down();
  for (let i = 1; i <= 12; i++) { await page.mouse.move(vp.x + i * vp.w * 0.06, vp.y); await wait(page, 16); }
  await page.mouse.up(); await wait(page, 800);
  if ((await page.evaluate(() => document.querySelectorAll('.cs-page').length)) !== 2) add(cfg.name, 'Systemgeste', 'eigene Randgeste aktiv, obwohl als App installiert (standalone)');
  await ctx.close();
}

async function reducedMotion(browser, cfg) {
  const ctx = await browser.newContext({ ...(typeof cfg.ctx === 'string' ? pw.devices[cfg.ctx] : cfg.ctx), reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(`${URL}#a/finance/app/phone/list`); await wait(page, 300);
  await page.click('.cs-page.is-top a.cs-row'); await wait(page, 80);
  const d = await page.evaluate(() => { const cs = getComputedStyle(document.querySelector('.cs-page.is-top')); return { dur: cs.transitionDuration, tr: cs.transform }; });
  if (d.dur.split(',').some((x) => parseFloat(x) > 0.15)) add(cfg.name, 'Reduced Motion', `Übergang ${d.dur}`);
  if (d.tr !== 'none' && !/matrix\(1, 0, 0, 1, 0, 0\)/.test(d.tr)) add(cfg.name, 'Reduced Motion', `Push verschiebt noch (${d.tr})`);
  await ctx.close();
}

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  URL = `http://127.0.0.1:${server.address().port}/entwuerfe/designsprache/index.html`;
  const t0 = Date.now();
  let checked = 0;
  for (const cfg of CONFIGS) {
    const browser = await pw[cfg.browser].launch();
    const ctxOpts = typeof cfg.ctx === 'string' ? pw.devices[cfg.ctx] : cfg.ctx;
    const ctx = await browser.newContext(ctxOpts);
    if (cfg.text19) await ctx.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = 'html{font-size:19px!important}'; document.head.append(st); }));
    const page = await ctx.newPage();
    const errs = [];
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errs.push(m.text()); });
    page.on('pageerror', (e) => errs.push(String(e)));
    const themes = QUICK ? ['a'] : cfg.themes || THEMES;
    for (const theme of themes) for (const app of APPS) for (const v of VIEWS[app]) {
      const hash = `${theme}/${app}/${v.replace('{d}', cfg.device)}`;
      await page.goto('about:blank');
      await page.goto(`${URL}#${hash}`);
      await wait(page, 250);
      const issues = await page.evaluate(pageChecks, cfg.min);
      issues.forEach((i) => add(cfg.name, hash, i));
      (await axe(page)).forEach((v2) => add(cfg.name, hash, 'axe ' + v2));
      errs.splice(0).forEach((e) => add(cfg.name, hash, 'Console: ' + e));
      checked++;
    }
    if (cfg.interact) for (const theme of themes) { await interactions(page, cfg, theme); errs.splice(0).forEach((e) => add(cfg.name, 'Interaktion', 'Console: ' + e)); }
    if (cfg.interact || cfg.keyboard) for (const theme of themes) await keyboardRun(page, cfg, theme);
    if (cfg.interact) { await reducedMotion(browser, cfg); await systemBack(browser, cfg); }
    await browser.close();
    console.log(`${cfg.name}: fertig`);
  }
  server.close();
  const uniq = [...new Set(findings)];
  console.log(`\nAbnahme: ${checked} Ansichten in ${CONFIGS.length} Konfigurationen, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  if (uniq.length) { console.log(`${uniq.length} Fund(e):`); uniq.forEach((f) => console.log('- ' + f)); process.exit(1); }
  console.log('keine Funde');
})().catch((e) => { console.error(e); process.exit(2); });
